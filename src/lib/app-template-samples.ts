type SampleBlock = { type: string; content: Record<string, unknown> };

const timeline = (title: string, ...entries: [string, string, string][]): SampleBlock => ({
  type: "dayTimeline",
  content: { title, items: entries.map(([time, title, description]) => ({ time, title, description })) },
});

const checklist = (title: string, ...entries: string[]): SampleBlock => ({
  type: "checklist",
  content: { title, items: entries.map((text) => ({ text, checked: false })) },
});

const info = (title: string, ...entries: [string, string][]): SampleBlock => ({
  type: "info",
  content: { title, layout: "table", rows: entries.map(([label, value]) => ({ label, value, show: true })) },
});

const faq = (title: string, ...entries: [string, string][]): SampleBlock => ({
  type: "faq",
  content: { title, items: entries.map(([q, a]) => ({ q, a })) },
});

const tabs = (title: string, ...entries: [string, string][]): SampleBlock => ({
  type: "tabs_info",
  content: { title, defaultIndex: 0, tabs: entries.map(([label, body]) => ({ label, body })) },
});

const highlight = (title: string, body: string): SampleBlock => ({
  type: "highlight",
  content: { title, body, accent: "amber" },
});

export const appTemplateSamples = {
  "travel-itinerary": timeline("京都 1日目", ["08:15", "東京駅に集合", "新幹線改札の手前で合流。切符は各自で表示。"], ["11:00", "京都駅に到着", "八条口で荷物を預けてから昼食へ。"], ["15:00", "宿にチェックイン", "予約した人の名前をフロントで伝えます。"]),
  "travel-weekend": timeline("箱根の帰りまで", ["08:45", "新宿駅で集合", "小田急線の南口改札前。"], ["12:00", "温泉街で昼食", "混雑時は駅側の店へ変更。"], ["17:00", "箱根湯本を出発", "乗車前にお土産を受け取ります。"]),
  "travel-group": info("沖縄旅行の分担", ["車", "運転担当は免許証を持参。到着後はレンタカー送迎乗り場へ。"], ["宿", "予約担当がチェックイン。合流前に到着時刻を共有。"], ["共通費", "駐車場代と食材代は立替メモに記録。"]),
  "travel-camp-outdoor": checklist("車に積む前のチェック", "車Aにテントとペグを積む", "車Bに保冷箱と食材を積む", "全員分の飲み水を用意する", "到着前に焚き火の可否を確認する"),
  "oshi-live-set": timeline("開演までの待ち合わせ", ["14:00", "会場の最寄り駅に集合", "改札外で合流。電子チケットは各自で表示。"], ["15:00", "物販へ", "購入後はいったん会場入口前に集合。"], ["17:30", "入場", "本人確認書類をすぐ出せるように準備。"]),
  "oshi-fan-meet": checklist("受付で確認すること", "整理番号と集合時刻を表示する", "顔写真付き本人確認書類を用意する", "スタッフの案内で列に並ぶ"),
  "oshi-link-hub": tabs("公式情報の探し方", ["公演", "日程・会場・申込期限は公式サイトで確認。"], ["配信", "アーカイブの終了日時も確認しておく。"], ["グッズ", "通販と会場販売では受付期間が異なります。"]),
  "oshi-offline-meetup": faq("初参加の方へ", ["途中参加できますか？", "可能です。到着予定を幹事へ伝え、店頭で貸切名をお伝えください。"], ["交換品はどこに置きますか？", "入口側の交換テーブルへ。持ち主が分かるメモを添えてください。"]),
  "personal-date-plan": timeline("渋谷からの午後", ["12:00", "ハチ公口で集合", "雨の日は駅構内で待ち合わせ。"], ["14:00", "代官山へ", "雨なら屋内の展示に変更。"], ["18:00", "恵比寿で夕食", "予約名は待ち合わせメッセージで共有。"]),
  "personal-link-collection": info("プロフィール", ["活動", "街歩きのイラストと小さなWebサイトを制作しています。"], ["仕事の相談", "作りたいもの・希望納期・予算の目安を添えてください。"]),
  "personal-event-guide": checklist("勉強会に来る前に", "参加受付メールを持参する", "ノートPCと充電器を持参する", "実習に使う環境を事前に更新する"),
  "personal-wedding-party": timeline("当日のご案内", ["13:30", "受付", "会場入り口でお名前をお伝えください。"], ["14:00", "披露宴", "お席は受付でお渡しする席次表をご確認ください。"]),
  "personal-housewarming": info("新居パーティの集合案内", ["開始", "15:00ごろから。途中参加も歓迎です。"], ["入館", "到着したらインターホンで101を呼び出してください。"], ["持ち物", "飲みたいものがあれば1本。食べ物はこちらで用意します。"]),
  "food-kitchen-car-today": info("本日の販売メニュー", ["定番たこ焼き", "8個 600円。ソースとマヨネーズは別添えできます。"], ["チーズたこ焼き", "750円。売り切れ次第終了です。"], ["アレルギー", "小麦・卵・乳など、原材料は注文前にスタッフへご確認ください。"]),
  "food-truck-weekly": tabs("今週の出店先", ["平日", "ランチ営業。会場ごとの開始時刻は出店表をご確認ください。"], ["週末", "イベント出店。荒天時は営業状況のお知らせをご確認ください。"]),
  "food-festival-stall": info("フェス会場での注文", ["場所", "Bエリア12番。メインステージから東へ約30m。"], ["注文", "列の先頭でメニュー番号をお伝えください。"], ["受取", "会計時に渡す番号を呼ばれたら受取口へ。"]),
  "food-preorder-pickup": checklist("受け取り前に確認", "予約名を確認する", "受取枠の開始時刻を確認する", "保冷バッグを持参する"),
  "food-cafe-popup": highlight("本日のセット", "ドリップコーヒーとスクエアケーキをご用意しています。お席を確保してからカウンターでご注文ください。"),
  "lightbiz-salon": faq("初めてのご来店", ["どのメニューを選ぶか迷っています", "予約時にご希望をお伝えください。来店時のカウンセリングで決められます。"], ["写真は持って行けますか？", "仕上がりの参考写真があれば、スマホの画面でお見せください。"]),
  "lightbiz-fitness-studio": checklist("体験レッスンの持ち物", "動きやすい服", "飲み水とタオル", "予約確認メール", "開始10分前に受付"),
  "lightbiz-classroom": timeline("初回授業の流れ", ["09:45", "受付", "受講票を提示し、配布資料を受け取ります。"], ["10:00", "導入", "講座の進め方と受講環境を確認します。"], ["10:30", "実習", "自分のPCでサンプル課題を進めます。"]),
  "lightbiz-popup-shop": info("商品を見つけてから会計まで", ["在庫", "色違いやサイズ違いはスタッフにお尋ねください。"], ["試着", "ご希望の商品を持って試着受付へ。"], ["会計", "人気のバッグはお一人様2点までです。"]),
  "lightbiz-office-visit": checklist("ビル到着後のチェック", "1階受付で訪問先と予約名を伝える", "来訪証を受け取る", "案内された階へ移動する", "退出時に来訪証を返す"),
  "lightbiz-freelance-portfolio": tabs("相談したい内容から選ぶ", ["LP制作", "公開したい時期と、既存の文章・写真の有無をお知らせください。"], ["ブランド", "想定するお客様と、変えたい印象をお聞かせください。"], ["継続支援", "更新頻度やチームの運用に合わせて支援内容を決めます。"]),
} satisfies Record<string, SampleBlock>;
