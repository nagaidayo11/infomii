# Infomii セットアップ手順

ログインと「ページを作成」を動かすための最小手順です。**管理者・招待コードは不要**で、初回ログイン時に自動で1施設（hotel）が作成され、その施設に所属します。

---

## 1. 環境変数の設定

プロジェクトルートに `.env.local` を作成し、Supabase の値を設定します。

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 値の取得方法

1. [Supabase](https://supabase.com) にログインし、プロジェクトを作成（または既存プロジェクトを開く）。
2. 左メニュー **Settings** → **API** を開く。
3. **Project URL** を `NEXT_PUBLIC_SUPABASE_URL` にコピー。
4. **Project API keys** の **anon public** を `NEXT_PUBLIC_SUPABASE_ANON_KEY` にコピー。

設定後、開発サーバーを再起動してください。

```bash
npm run dev
```

---

## 2. Supabase にテーブルを作る

Supabase ダッシュボードの **SQL Editor** で、次のいずれかを実行します。

### 方法 A: 一式をまとめて実行（推奨）

リポジトリの `**supabase/schema.sql`** の内容をそのまま SQL Editor に貼り付けて実行します。  
これで以下が作成されます。

- `hotels` … 施設
- `hotel_memberships` … ユーザーと施設の紐付け
- `subscriptions` … プラン（無料枠など）
- `ensure_hotel_subscription` … 初回用のサブスク作成関数
- `pages` / `cards` … カードエディタ用
- `informations` などその他

### 方法 B: 最小限だけ作りたい場合

「ページを作成」とログインだけ動かす最小構成は次のとおりです。

```sql
-- 1) 施設
create table if not exists public.hotels (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'マイ施設',
  owner_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 2) ユーザーと施設の紐付け（1ユーザー1施設）
create table if not exists public.hotel_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3) プラン用（無料枠など）
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null unique references public.hotels(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  status text not null default 'active' check (status in ('trialing', 'active', 'past_due', 'canceled')),
  max_published_pages integer not null default 3 check (max_published_pages >= 0),
  stripe_customer_id text,
  stripe_subscription_id text,
  stripe_price_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4) 初回ログイン時にサブスクを作る関数
create or replace function public.ensure_hotel_subscription(target_hotel_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare sub_id uuid;
begin
  if target_hotel_id is null then raise exception 'missing_hotel_id'; end if;
  select id into sub_id from public.subscriptions where hotel_id = target_hotel_id limit 1;
  if sub_id is not null then return sub_id; end if;
  insert into public.subscriptions (hotel_id, plan, status, max_published_pages)
  values (target_hotel_id, 'free', 'active', 1) returning id into sub_id;
  return sub_id;
end; $$;
revoke all on function public.ensure_hotel_subscription(uuid) from public;
grant execute on function public.ensure_hotel_subscription(uuid) to authenticated;

-- 5) RLS 有効化
alter table public.hotels enable row level security;
alter table public.hotel_memberships enable row level security;
alter table public.subscriptions enable row level security;

-- 6) ポリシー（ログインユーザーが自分の施設だけ見られるようにする）
create policy "authenticated create own hotels" on public.hotels for insert to authenticated with check (owner_user_id = auth.uid());
create policy "authenticated read own hotels" on public.hotels for select to authenticated
  using (exists (select 1 from public.hotel_memberships m where m.hotel_id = hotels.id and m.user_id = auth.uid()));
create policy "authenticated update own hotels" on public.hotels for update to authenticated
  using (exists (select 1 from public.hotel_memberships m where m.hotel_id = hotels.id and m.user_id = auth.uid()));

create policy "authenticated read own memberships" on public.hotel_memberships for select to authenticated using (user_id = auth.uid());
create policy "authenticated insert first membership from owned hotel" on public.hotel_memberships for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.hotels h where h.id = hotel_memberships.hotel_id and h.owner_user_id = auth.uid()));
create policy "authenticated update own memberships" on public.hotel_memberships for update to authenticated using (user_id = auth.uid());
create policy "authenticated delete own memberships" on public.hotel_memberships for delete to authenticated using (user_id = auth.uid());

create policy "authenticated read own subscriptions" on public.subscriptions for select to authenticated
  using (exists (select 1 from public.hotel_memberships m where m.hotel_id = subscriptions.hotel_id and m.user_id = auth.uid()));
create policy "authenticated create own subscriptions" on public.subscriptions for insert to authenticated
  with check (exists (select 1 from public.hotel_memberships m where m.hotel_id = subscriptions.hotel_id and m.user_id = auth.uid()));
create policy "authenticated update own subscriptions" on public.subscriptions for update to authenticated
  using (exists (select 1 from public.hotel_memberships m where m.hotel_id = subscriptions.hotel_id and m.user_id = auth.uid()));
```

さらに **カードエディタの「ページを作成」** を使う場合は、`pages` と `cards` も必要です。

```sql
-- ページ（カードエディタ用）
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  title text not null,
  slug text not null,
  created_at timestamptz not null default now(),
  unique(hotel_id, slug)
);
alter table public.pages enable row level security;
create policy "authenticated pages own hotel" on public.pages for all to authenticated
  using (hotel_id = (select hotel_id from public.hotel_memberships where user_id = auth.uid() limit 1))
  with check (hotel_id = (select hotel_id from public.hotel_memberships where user_id = auth.uid() limit 1));

-- カード（各ページのブロック）
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  type text not null,
  content jsonb not null default '{}'::jsonb,
  "order" int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.cards enable row level security;
create policy "authenticated cards via pages" on public.cards for all to authenticated
  using (exists (select 1 from public.pages p join public.hotel_memberships m on m.hotel_id = p.hotel_id where p.id = cards.page_id and m.user_id = auth.uid()))
  with check (exists (select 1 from public.pages p join public.hotel_memberships m on m.hotel_id = p.hotel_id where p.id = cards.page_id and m.user_id = auth.uid()));
```

---

## 3.0 認証メールを日本語にする（Supabase）

デフォルトの Supabase メール（英語・送信者名 "Supabase Auth"）は **Supabase ダッシュボード側のテンプレート** で変更します。アプリのコードだけでは件名・本文は変わりません。

### 方法 A — スクリプトで一括適用（推奨）

1. [Account → Access Tokens](https://supabase.com/dashboard/account/tokens) で Personal Access Token を作成
2. `.env.local` に追加:

```bash
SUPABASE_ACCESS_TOKEN=sbp_...
```

3. 実行:

```bash
npm run supabase:email-templates-ja
```

テンプレート本文は `scripts/supabase-email-templates-ja.mjs` にあります（件名例: `【Infomii】メールアドレスの確認`）。

### 方法 B — ダッシュボードで手動

**Authentication → Email Templates → Confirm signup** などで、上記ファイルの HTML をコピー＆ペースト。

### 送信者名を「Infomii」にしたい場合

**Authentication → SMTP Settings** で Resend / SendGrid 等のカスタム SMTP を設定し、送信者を `Infomii <noreply@infomii.com>` のように指定してください（テンプレート日本語化とは別設定）。

---

## 3. 動作の流れ

1. **環境変数**
  `.env.local` に `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY` を設定する。
2. **Supabase**
  上記のとおりテーブル・関数・RLS を作成する。
3. **ログイン**
  `/login` では、招待コードだけで施設に参加する（**「招待コードでログイン」**）か、メールとパスワードで新規登録・ログインするかを選べます。招待コードのみの導線を使う場合は、下記「3.2 Anonymous サインイン」の設定が必要です。Google ログインを使う場合は「3.1 Google OAuth 設定」を先に完了する。
4. **初回ログイン時**
  アプリ側で「このユーザーに紐づく施設がない」と判定されると、`bootstrap_user_workspace`（`supabase/migrations/20260608000000_bootstrap_user_workspace.sql`）により自動で  
  - 施設（`hotels`）が1件作成され、  
  - その施設とユーザーの紐付け（`hotel_memberships`）が1件作成され、  
  - プロフィール（`profiles`）が未作成なら1件作成され、  
  - その施設用のサブスク（`subscriptions`）が `ensure_hotel_subscription` で1件作成されます。  
   **招待コードや管理者の操作は不要**です。本番 Supabase には当該 migration を適用してください。
5. **ページを作成**
  ダッシュボードの「ページを作成」を押すと、上記で作られた施設に紐づく `pages` が1件作成され、エディタ（`/editor/[id]`）に遷移します。

---

## 3.1 Google OAuth 設定（Google ログインを使う場合）

`/login` の「Googleでログイン」を有効化するために、Google Cloud と Supabase の両方で設定します。

1. **Google Cloud Console**
   - OAuth 同意画面を作成（テスト中はテストユーザーを追加）
   - OAuth 2.0 クライアント ID（Web アプリ）を作成
   - 承認済みリダイレクト URI に Supabase の Callback URL を登録（通常: `https://<project-ref>.supabase.co/auth/v1/callback`）
2. **Supabase ダッシュボード**
   - **Authentication → Providers → Google** を有効化
   - Google Cloud で作成した Client ID / Client Secret を入力
3. **Redirect URLs**
   - **Authentication → URL Configuration** で以下を追加（`www` / 非 `www` 両方推奨）
   - `https://www.infomii.com/**`
   - `https://infomii.com/**`
   - `http://localhost:3000/**`（開発）
   - メール確認・OAuth・パスワード再設定は **`/auth/callback`** 経由（`emailRedirectTo` / `redirectTo` と一致させる）
   - 例: `https://www.infomii.com/auth/callback`, `https://infomii.com/auth/callback`
   - ネイティブ: `infomii://**`（将来のディープリンク用）

注意:
- 新規登録はメール専用運用です。Google はログイン導線として扱います。
- 同一メールは 1 ユーザー方針のため、アカウント統合ポリシー（Manual linking など）を Supabase 側で確認してください。
- 設定画面の Google 連携は再認証（現在のパスワード入力）後にのみ開始されます。ログイン済みユーザーのみ利用できます。

## 3.1.1 Sign in with Apple（iOS アプリ審査・推奨）

App Store 提出時は **Google ログインと併用する場合、Sign in with Apple が必須** です。Web / アプリのログイン画面に「Appleでサインイン」を実装済みです。

1. **Apple Developer**
   - App ID（`com.infomii.app`）で Sign in with Apple を有効化
   - Services ID を作成（例: `com.infomii.app.auth`）
   - Key（Sign in with Apple）を作成し `.p8` をダウンロード
2. **Supabase ダッシュボード** → **Authentication** → **Providers** → **Apple**
   - Services ID、Team ID、Key ID、Secret（`.p8` から生成）を設定
3. **Redirect URLs**（Authentication → URL Configuration）に `https://www.infomii.com/auth/callback` と `https://infomii.com/auth/callback`（または `/**` ワイルドカード）を含める

詳細チェックリスト: [docs/APP_STORE_REVIEW.md](./APP_STORE_REVIEW.md)

本番の Universal Links 用に **環境変数 `APPLE_TEAM_ID`**（Apple Developer の 10 文字 Team ID）を Vercel に設定してください。審査用アカウントは `npm run app-store:seed-review`（要 `APP_STORE_REVIEW_PASSWORD`）で作成できます。

## 3.2 Anonymous サインイン（招待コードのみでログインを使う場合）

`/login` の「招待コードでログイン」は、Supabase の匿名認証でセッションを発行し、その後 `redeem_hotel_invite` を呼び出して施設に紐づけます。次を有効にしてください。

1. **Supabase ダッシュボード** → **Authentication** → **Providers** → **Anonymous** を有効化する。

匿名ユーザーは施設参加後、通常のダッシュボード利用と同じセッションで動作します。メールとパスワードは不要です（招待コード欄にコードを入れて「このコードでログイン」）。

---

## 4. トラブルシューティング


| 症状                 | 確認すること                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| ログインできない           | Supabase の **Authentication** → **Providers** で Email が有効か。**Settings** → **API** の URL/anon key が `.env.local` と一致しているか。 |
| Googleログインが失敗する     | Supabase の **Authentication** → **Providers** で Google が有効か。Google Cloud の Client ID/Secret が一致しているか。Redirect URLs が `/login` を含んでいるか。 |
| 招待コードのみでログインできない | **Authentication** → **Providers** で **Anonymous** が有効か。招待コードの形式・有効期限・施設のメンバー上限（1施設あたり最大10名、オーナー含む）に達していないか。 |
| 「施設が選択されていません」     | 上記 2 のテーブルとポリシーがすべて実行されているか。RLS のポリシー名が重複していないか。                                                                          |
| 「Supabase設定が未完了です」 | `.env.local` がルートにあり、`NEXT_PUBLIC_` の typo がないか。`npm run dev` をやり直したか。                                                    |


セットアップ後も問題がある場合は、ブラウザの開発者ツールのコンソールやネットワークタブでエラー内容を確認してください。

---

## 5. App シェル UI / モーション改善

ネイティブアプリ（Expo WebView）の押下感・トグル・画面遷移を磨くときは、実装指示プロンプト集を参照してください。

- **ドキュメント:** `docs/APP_SHELL_UI_MOTION_PROMPTS.md`
- **内容:** マスターシステムプロンプト、Phase A–F、画面別クイックプロンプト
- **QA:** `docs/APP_SHELL_QA_CHECKLIST.md`（Expo Go 手動確認）

---

## 6. テンプレート一覧サムネ（プレビュー画像）の運用

`/templates` のテンプレートカードは **外部URLを使わず**、`public/` 配下のローカル画像のみを参照します。

- **画像ファイル**: `public/templates/previews/<category>/<slug>.jpg`
- **対応表（ホテル/B2B）**: `public/templates/previews/manifest.json`
- **対応表（BtoC）**: `public/templates/previews/manifest-btoc.json`（正本: `scripts/btoc-preview-prompt-data.mjs`）
  - 各テンプレの `previewPath`（保存先）と、画像生成用の英語 `prompt` が入っています

### 画像は「一回だけ」生成して差し替える

**BtoC（旅行・推し活・飲食など）:** `.env.local` に `OPENAI_API_KEY` を設定し、`npm run templates:previews:btoc:manifest` のあと `npm run templates:previews:btoc:openai` を実行すると、`manifest-btoc.json` の `entries[].prompt` と `previewPath` に従って `public/templates/previews/{travel,oshi,personal,food,lightbiz}/*.jpg` が上書きされます。

**ホテル向け:** `npm run templates:previews:openai`（`manifest.json` 参照）。

いずれも生成はワンショット運用で、アプリ実行時には行いません。

1. `public/templates/previews/manifest.json` の `entries[].prompt` を外部画像生成ツールに投入し、**ホテル外観が主役**の画像を生成する（料理・皿・ドリンク等は禁止）。
2. 生成した JPG を `entries[].previewPath` の場所へ **上書き保存**する。
3. 環境ごとに一度だけ、DB を最新に揃えるため `GET /api/seed-templates?sync=1` を実行する（`preview_image` が `/templates/previews/...` に統一されます）。

### 公開件数が実態より多い場合（孤児 informations の応急修正）

`pages` を削除した後に、同じ `slug` の `informations` が `published` のまま残ると、公開件数表示だけ増え続ける場合があります。  
Supabase SQL Editor で対象施設の `HOTEL_ID` を指定して実行してください。

```sql
-- 1) pages に存在しない published informations を確認
select i.id, i.slug, i.status, i.updated_at
from informations i
left join pages p
  on p.hotel_id = i.hotel_id
 and p.slug = i.slug
where i.hotel_id = 'HOTEL_ID'
  and i.status = 'published'
  and p.id is null
order by i.updated_at desc;

-- 2) 応急修正（削除ではなく draft 化）
update informations i
set status = 'draft', unpublish_at = now()
where i.hotel_id = 'HOTEL_ID'
  and i.status = 'published'
  and not exists (
    select 1
    from pages p
    where p.hotel_id = i.hotel_id
      and p.slug = i.slug
  );
```

---

## 7. テンプレート品質監査（S基準）

テンプレート内容（カード構成・必須情報）を機械監査するスクリプトを追加しています。

- 実行: `npm run templates:quality:audit`
- 入力元: `src/app/api/seed-templates/handler.ts` の `SEED_TEMPLATES`
- 出力:
  - `docs/template-quality-report.json`
  - `docs/template-quality-report.md`

評価ルールと運用手順は以下を参照してください。

- `docs/TEMPLATE_QUALITY_SCORECARD.md`
- `docs/TEMPLATE_BLOCK_ORDER_GUIDE.md`

---

## 8. モバイルアプリ（Expo SDK 54 + WebView）

ネイティブ UI は最小限で、**Web アプリ（Phase 1 の `client=app` シェル）** を WebView で表示します。**Expo Go**（App Store 版）と互換です。

```bash
cd apps/mobile
cp .env.example .env
npm install
npx expo start -c   # QR を Expo Go でスキャン
```

- 本番 Web: `EXPO_PUBLIC_WEB_ORIGIN=https://www.infomii.com`（デフォルト）
- ローカル検証: ルートで **`npm run dev:lan`**（`npm run dev` は 127.0.0.1 のみで実機から届かない）。Expo 開発時は `.env` 不要でも LAN IP に自動切替可。
- ブラウザだけ: `http://127.0.0.1:3000/dashboard?client=app`
- 詳細: [`apps/mobile/README.md`](../apps/mobile/README.md)

認証は WebView 内 Cookie。Supabase の Redirect URL に本番ドメイン（例: `https://www.infomii.com/**`）を登録してください。

