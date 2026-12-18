import { photos } from "./photos";

type Topic = {
  layout: "story" | "steps" | "desk" | "compare";
  title: string;
  rows: { label: string; value: string }[];
  tip: string;
};
const topics: Record<string, Topic> = {
  "ancillary-revenue-guide-placements": {
    layout: "story",
    title: "お部屋で楽しむ甘味",
    rows: [
      { label: "デザート", value: "季節のタルト 800円" },
      { label: "受付", value: "20時まで内線6" },
    ],
    tip: "料金と頼み方を写真に添え、食後に選べる一品を紹介します。",
  },
  "boutique-hotel-tone-guide": {
    layout: "story",
    title: "中庭のティーサロン",
    rows: [
      { label: "午後のお茶", value: "14時から17時" },
      { label: "お席", value: "中庭を望む窓際へ" },
    ],
    tip: "館内の雰囲気に合わせ、短い招待の言葉を添えます。",
  },
  "breakfast-guide-block-design": {
    layout: "story",
    title: "朝食ビュッフェ",
    rows: [
      { label: "会場", value: "2階 ダイニング" },
      { label: "営業時間", value: "7:00〜10:00（最終入場9:30）" },
    ],
    tip: "最終入場と閉店の違いが一目で分かるようにします。",
  },
  "business-hotel-guide-minimum": {
    layout: "desk",
    title: "出張中のクイックガイド",
    rows: [
      { label: "Wi-Fi", value: "Business-Guest" },
      { label: "早朝出発", value: "朝6時から精算可能" },
    ],
    tip: "夜の接続と翌朝の精算を一画面にまとめます。",
  },
  "canva-vs-guide-platform": {
    layout: "compare",
    title: "印刷物から開く営業案内",
    rows: [
      { label: "通常営業", value: "11時〜21時" },
      { label: "本日の変更", value: "貸切のため17時閉店" },
    ],
    tip: "紙には写真を残し、日々変わる情報だけをWebで更新します。",
  },
  "checkin-congestion-guide-fix": {
    layout: "steps",
    title: "受付待ちの間に",
    rows: [
      { label: "予約を確認", value: "予約番号をご用意ください" },
      { label: "列に並ぶ", value: "代表者のみカウンターへ" },
    ],
    tip: "列に並ぶ前に済ませられる準備を先に見せます。",
  },
  "checkin-guide-page-build": {
    layout: "steps",
    title: "ご到着からお部屋まで",
    rows: [
      { label: "受付", value: "1階でお名前をお伝えください" },
      { label: "入室", value: "カードをドアにかざします" },
    ],
    tip: "鍵を受け取った後の動きまで順番に示します。",
  },
  "checkin-qr-placement-hotel": {
    layout: "desk",
    title: "フロント横のQR案内",
    rows: [
      { label: "エレベーター", value: "受付の右手" },
      { label: "客室フロア", value: "カードをかざして階を選択" },
    ],
    tip: "受付を離れた直後の移動に必要な情報を置きます。",
  },
  "checkout-guide-reduce-calls": {
    layout: "steps",
    title: "お帰りの手続き",
    rows: [
      { label: "精算", value: "11時までに1階の精算機へ" },
      { label: "鍵の返却", value: "出口横の返却箱へ" },
    ],
    tip: "精算と返却の場所を別々に示します。",
  },
  "city-hotel-inbound-guide": {
    layout: "desk",
    title: "Airport Transfer",
    rows: [
      { label: "Bus stop", value: "Main entrance, 1F" },
      { label: "Payment", value: "Credit cards accepted" },
    ],
    tip: "空港行きの乗り場と支払い方法を英語で並べます。",
  },
  "digital-hotel-floor-map": {
    layout: "desk",
    title: "フロアガイド",
    rows: [
      { label: "地下1階", value: "大浴場・休憩室" },
      { label: "1階", value: "フロント・夜間出入口" },
    ],
    tip: "階数を左に揃え、夜間に通れる入口も記します。",
  },
  "fireworks-event-stay-guide": {
    layout: "story",
    title: "花火大会当日のご案内",
    rows: [
      { label: "ご到着", value: "17時以降は駅側入口へ" },
      { label: "打ち上げ", value: "19時から約30分間は音が響きます" },
    ],
    tip: "交通への影響と音が聞こえる時間を分けます。",
  },
  "guest-info-bilingual-ops-routine": {
    layout: "steps",
    title: "英語版の更新手順",
    rows: [
      { label: "原文を確認", value: "朝食の最終入場を9時に変更" },
      { label: "英語で確認", value: "Last entry 9:00 の表記を確認" },
    ],
    tip: "時刻と意味を原文と照らし合わせます。",
  },
  "guest-info-clear-writing": {
    layout: "steps",
    title: "荷物のお預け方法",
    rows: [
      { label: "預ける", value: "1階でスタッフにお声がけください" },
      { label: "受け取る", value: "当日中に引換券をお持ちください" },
    ],
    tip: "一つの文で一つの行動を伝えます。",
  },
  "guest-info-collaboration-safeguards": {
    layout: "steps",
    title: "お知らせの承認手順",
    rows: [
      { label: "作成担当", value: "原稿と掲示期間を登録" },
      { label: "確認担当", value: "プレビューで日時を照合" },
    ],
    tip: "チーム内で誰がどこまで確認するかを明記します。",
  },
  "guest-info-content-items": {
    layout: "desk",
    title: "ご滞在の基本情報",
    rows: [
      { label: "朝食", value: "2階 7:00〜9:30" },
      { label: "チェックアウト", value: "11時までにフロントへ" },
    ],
    tip: "場所と時間を一組にして情報の抜けを確認します。",
  },
  "guest-info-emergency-notice-kit": {
    layout: "desk",
    title: "臨時のお知らせ",
    rows: [
      { label: "対象設備", value: "西館エレベーター" },
      { label: "運転再開", value: "確認後にこちらでお知らせします" },
    ],
    tip: "対象と次の更新方法を分けた告知例です。",
  },
  "guest-info-inquiry-driven-improvement": {
    layout: "steps",
    title: "追加タオルの受け取り",
    rows: [
      { label: "場所", value: "2階リネンコーナーへ" },
      { label: "在庫切れの場合", value: "内線9へお知らせください" },
    ],
    tip: "繰り返し届く質問に、次の行動まで添えます。",
  },
  "guest-info-kpi-triage-guide": {
    layout: "desk",
    title: "問い合わせの週次集計",
    rows: [
      { label: "朝食会場", value: "12件・説明に計24分" },
      { label: "駐車場", value: "4件・説明に計20分" },
    ],
    tip: "架空の集計例で件数と対応時間を並べます。",
  },
  "guest-info-mobile-ux": {
    layout: "desk",
    title: "客室でよく使う情報",
    rows: [
      { label: "接続先", value: "Guest-Room" },
      { label: "フロント", value: "内線9" },
    ],
    tip: "スマホで探しやすいように項目名を短くします。",
  },
  "guest-info-month-end-rollforward": {
    layout: "steps",
    title: "月末の引き継ぎ",
    rows: [
      { label: "月末営業日", value: "終了したイベントを外す" },
      { label: "翌月初日", value: "翌月の朝食時間を確認" },
    ],
    tip: "月をまたぐ作業に担当日を添えます。",
  },
  "guest-info-multi-property-standard": {
    layout: "desk",
    title: "京都駅前館の施設情報",
    rows: [
      { label: "施設名", value: "京都駅前館・本館" },
      { label: "荷物預かり", value: "本館1階のみ" },
    ],
    tip: "拠点ごとに異なる項目の位置を揃えます。",
  },
  "guest-info-multilingual-basics": {
    layout: "desk",
    title: "朝食のご案内 / Breakfast",
    rows: [
      { label: "会場 / Venue", value: "2F Restaurant" },
      { label: "最終入場 / Last entry", value: "9:00 AM" },
    ],
    tip: "言語が変わっても同じ順番で場所と時間を確認できます。",
  },
  "guest-info-proactive-complaint-guardrails": {
    layout: "story",
    title: "客室周辺の工事予定",
    rows: [
      { label: "作業時間", value: "平日 10:00〜15:00" },
      { label: "対象", value: "中庭側の客室に音が届きます" },
    ],
    tip: "予約前に知りたい影響範囲を具体的に書きます。",
  },
  "guest-info-safe-live-editing": {
    layout: "steps",
    title: "営業時間の修正手順",
    rows: [
      { label: "変更前", value: "現在の案内を控える" },
      { label: "変更後", value: "客室のQRから表示を照合" },
    ],
    tip: "編集前後の確認を一つの手順にまとめます。",
  },
  "guest-info-seasonal-content-swap": {
    layout: "story",
    title: "紅葉の庭園公開",
    rows: [
      { label: "期間", value: "11月1日〜30日" },
      { label: "見学", value: "日没まで・中庭入口から" },
    ],
    tip: "季節限定の情報には掲載の終了日を添えます。",
  },
  "guest-info-template-branching": {
    layout: "compare",
    title: "別館の案内テンプレート",
    rows: [
      { label: "全館共通", value: "チェックアウトは11時" },
      { label: "別館のみ", value: "朝食は本館への送迎あり" },
    ],
    tip: "共通情報と施設固有の補足を分けます。",
  },
  "guest-info-update-governance": {
    layout: "desk",
    title: "案内の更新当番",
    rows: [
      { label: "毎朝", value: "早番が営業時間を確認" },
      { label: "変更時", value: "責任者が原稿を承認" },
    ],
    tip: "定例作業と変更時の判断を分けます。",
  },
  "guest-satisfaction-guide-touchpoints": {
    layout: "desk",
    title: "館内の混雑予想",
    rows: [
      { label: "朝食会場", value: "8時台は混雑が予想されます" },
      { label: "おすすめの朝食時間", value: "7時台は比較的空いています" },
    ],
    tip: "混みやすい時間帯と、代わりに選べる時間帯を並べます。",
  },
  "guide-update-drift-prevention": {
    layout: "steps",
    title: "朝食時間の変更確認",
    rows: [
      { label: "表示を揃える", value: "Webと入口の掲示を修正" },
      { label: "引き継ぐ", value: "遅番にも新しい時間を共有" },
    ],
    tip: "紙と口頭の更新漏れを防ぎます。",
  },
  "happy-hour-digital-notice": {
    layout: "story",
    title: "夕暮れのハッピーアワー",
    rows: [
      { label: "対象時間", value: "17:00〜18:30" },
      { label: "対象商品", value: "本日のカクテル 600円" },
    ],
    tip: "注文できる時間と対象商品をセットで伝えます。",
  },
  "hotel-chatbot-vs-guide-page": {
    layout: "compare",
    title: "お問い合わせ窓口",
    rows: [
      { label: "よくある質問", value: "朝食は2階で7時から" },
      { label: "個別のご相談", value: "チャットでスタッフへ" },
    ],
    tip: "定型の回答と個別相談の入口を分けます。",
  },
  "hotel-digital-signage-vs-qr": {
    layout: "compare",
    title: "ロビーのイベント案内",
    rows: [
      { label: "館内モニター", value: "今夜19時 ミニコンサート" },
      { label: "QRの先", value: "会場は2階・開場18時半" },
    ],
    tip: "遠くから読む見出しと手元で読む詳細を分けます。",
  },
  "hotel-dx-getting-started": {
    layout: "steps",
    title: "フロントの案内をデジタル化",
    rows: [
      { label: "到着時", value: "受付で卓上QRをご紹介" },
      { label: "滞在中", value: "客室から同じ案内を開く" },
    ],
    tip: "最初に現場で試す二つの接点を示します。",
  },
  "hotel-guide-app-vs-qr-web": {
    layout: "compare",
    title: "滞在中に使うサービス",
    rows: [
      { label: "Web案内", value: "登録不要で館内マップを閲覧" },
      { label: "会員アプリ", value: "ポイント履歴を確認" },
    ],
    tip: "登録の必要性を比べて選べるようにします。",
  },
  "hotel-guide-outsourcing-vs-saas": {
    layout: "compare",
    title: "更新範囲の切り分け",
    rows: [
      { label: "制作会社", value: "館内写真の撮影と差し替え" },
      { label: "現場担当", value: "営業時間の変更と確認" },
    ],
    tip: "外注と自社の役割を作業単位で整理します。",
  },
  "hotel-guide-pdf-vs-web": {
    layout: "compare",
    title: "送迎バス時刻表",
    rows: [
      { label: "保存版PDF", value: "通常ダイヤは毎時30分発" },
      { label: "本日のWeb案内", value: "16時発は増便あり" },
    ],
    tip: "当日変更を固定の時刻表から切り分けます。",
  },
  "hotel-guide-scenarios-by-property": {
    layout: "compare",
    title: "滞在目的で選ぶ案内",
    rows: [
      { label: "駅前ホテル", value: "早朝精算と駅への道順" },
      { label: "温泉旅館", value: "夕食会場と湯めぐり" },
    ],
    tip: "施設の特徴に合わせて冒頭に置く情報を選びます。",
  },
  "hotel-guide-template-picks": {
    layout: "compare",
    title: "宿のタイプ別に選ぶ項目",
    rows: [
      { label: "民泊", value: "入室手順とごみの出し方" },
      { label: "リゾート", value: "体験予約と送迎時刻" },
    ],
    tip: "同じひな型から施設ごとに項目を絞ります。",
  },
  "hotel-information-smartphone": {
    layout: "steps",
    title: "スマホで開く客室案内",
    rows: [
      { label: "館内を探す", value: "施設名から営業時間を確認" },
      { label: "困ったとき", value: "客室電話から内線9へ" },
    ],
    tip: "紙の目次を、短い行動のまとまりに置き換えます。",
  },
  "hotel-paper-qr-hybrid-guide": {
    layout: "compare",
    title: "紙とQRの読み分け",
    rows: [
      { label: "客室の冊子", value: "館内図と施設の紹介" },
      { label: "スマホで確認", value: "当日の営業状況と混雑情報" },
    ],
    tip: "紙のまま残す情報と日々変わる情報を分けます。",
  },
  "hotel-paperless-guide-path": {
    layout: "steps",
    title: "紙の案内からの移行",
    rows: [
      { label: "試験運用", value: "1フロアで紙とQRを併用" },
      { label: "切り替え", value: "質問を集計してから全室に展開" },
    ],
    tip: "試す範囲と次の段階を決めておきます。",
  },
  "hotel-qr-guide": {
    layout: "desk",
    title: "客室QRから開く館内案内",
    rows: [
      { label: "Wi-Fi", value: "接続先は Stay-Guest" },
      { label: "朝食会場", value: "2階・朝7時から" },
    ],
    tip: "客室で読み取った直後に必要な接続先と朝食をまとめます。",
  },
  "hotel-restaurant-inroom-guide": {
    layout: "story",
    title: "お部屋でのお食事",
    rows: [
      { label: "受付", value: "17時〜21時・内線6" },
      { label: "お届け", value: "注文から約30分" },
    ],
    tip: "注文の締切と届くまでの時間を区別します。",
  },
  "housekeeping-digital-handoff": {
    layout: "steps",
    title: "清掃の引き継ぎ",
    rows: [
      { label: "清掃終了", value: "部屋番号と完了時刻を記入" },
      { label: "最終確認", value: "点検担当が備品を確認" },
    ],
    tip: "清掃と点検を別々の工程で示します。",
  },
  "how-to-create-hotel-guide": {
    layout: "story",
    title: "はじめての館内案内",
    rows: [
      { label: "チェックイン", value: "15時から本館1階で受付" },
      { label: "朝食", value: "翌朝7時から庭園側レストランへ" },
    ],
    tip: "初めて訪れる方の行動に沿って施設を紹介します。",
  },
  "in-room-tablet-vs-smartphone-qr": {
    layout: "compare",
    title: "客室と外出先での使い分け",
    rows: [
      { label: "客室タブレット", value: "大画面で館内マップを確認" },
      { label: "スマホ", value: "外出先で帰館ルートを確認" },
    ],
    tip: "端末ごとの使う場所を比べます。",
  },
  "inbound-complaint-guide-fix": {
    layout: "desk",
    title: "追加料金のご案内",
    rows: [
      { label: "Late checkout", value: "1,000 JPY per hour" },
      { label: "Reservation", value: "Call reception by 10 AM" },
    ],
    tip: "追加料金の単位と申込期限を英語で示します。",
  },
  "inbound-efficiency-guide-flow": {
    layout: "steps",
    title: "How to reach the station",
    rows: [
      { label: "Exit", value: "Use the east gate" },
      { label: "Walk", value: "Follow the blue signs for 5 minutes" },
    ],
    tip: "現地のサインと同じ色と言葉で道順を伝えます。",
  },
  "infomii-block-editor": {
    layout: "story",
    title: "ブロックで作る施設紹介",
    rows: [
      { label: "ラウンジ", value: "1階・宿泊者専用" },
      { label: "コーヒー", value: "朝8時から無料で提供" },
    ],
    tip: "施設の写真に、使える人とサービスの条件を添えます。",
  },
  "infomii-features-overview": {
    layout: "desk",
    title: "滞在中の便利なサービス",
    rows: [
      { label: "貸出品", value: "充電器・アイロンは内線9へ" },
      { label: "宅配受付", value: "1階で18時まで" },
    ],
    tip: "利用条件をまとめたページを館内のQRから案内できます。",
  },
  "infomii-pricing-plans": {
    layout: "compare",
    title: "プラン選びの事前確認",
    rows: [
      { label: "公開範囲", value: "案内を何ページに分けるか" },
      { label: "編集体制", value: "何人で更新を担当するか" },
    ],
    tip: "プランを比較する前に、施設側の条件を整理する例です。",
  },
  "initial-setup-first-guide-page": {
    layout: "steps",
    title: "初めての公開チェック",
    rows: [
      { label: "基本情報", value: "館名と連絡先を入力" },
      { label: "表示の確認", value: "スマホでプレビューを開く" },
    ],
    tip: "必要な情報から始め、公開前に読みやすさを確認します。",
  },
  "inquiry-reduction-playbook": {
    layout: "desk",
    title: "フロントへのよくある質問",
    rows: [
      { label: "傘の貸出", value: "正面玄関で受付" },
      { label: "荷物の発送", value: "フロントで伝票をお渡しします" },
    ],
    tip: "電話でよく聞かれる質問を館内の言葉でまとめます。",
  },
  "large-bath-house-rules-guide": {
    layout: "steps",
    title: "大浴場のご利用方法",
    rows: [
      { label: "ご入浴の前に", value: "客室のタオルをお持ちください" },
      { label: "浴室では", value: "タオルは湯船の外に置いてください" },
    ],
    tip: "準備と現地でのお願いを順番に分けます。",
  },
  "line-official-vs-qr-hotel-guide": {
    layout: "compare",
    title: "メッセージと常設案内",
    rows: [
      { label: "LINEでお知らせ", value: "明日の送迎時刻を変更しました" },
      { label: "館内QRで確認", value: "最新の出発は朝8時です" },
    ],
    tip: "通知と常に確認したい情報の役割を分けます。",
  },
  "minpaku-qr-guest-guide": {
    layout: "steps",
    title: "貸切宿への入り方",
    rows: [
      { label: "鍵を取り出す", value: "予約メールの番号でキーボックスを開く" },
      { label: "退出時", value: "鍵を戻してダイヤルを回す" },
    ],
    tip: "暗証番号を掲載せず、個別の案内を参照してもらいます。",
  },
  "multilingual-qr-placement": {
    layout: "desk",
    title: "Welcome Guide",
    rows: [
      { label: "Language", value: "Choose your language at the top" },
      { label: "Reception", value: "Dial 9 for assistance" },
    ],
    tip: "QRを開いた人に言語の切り替え場所を伝えます。",
  },
  "notion-google-sites-hotel-guide": {
    layout: "compare",
    title: "案内ページの公開範囲",
    rows: [
      { label: "スタッフ用", value: "当日の引き継ぎを共有" },
      { label: "ゲスト用", value: "確定した営業時間のみ掲載" },
    ],
    tip: "内部メモと公開する情報を分けて整理します。",
  },
  "obon-hotel-guide-checklist": {
    layout: "desk",
    title: "お盆期間の混雑予想",
    rows: [
      { label: "大浴場", value: "20時〜21時は混雑見込み" },
      { label: "朝食", value: "7時台は比較的空いています" },
    ],
    tip: "混雑する場所と代わりの時間を案内します。",
  },
  "operations-manual-qr-standard": {
    layout: "steps",
    title: "早番の業務マニュアル",
    rows: [
      { label: "開館前", value: "入口の掲示物を確認" },
      { label: "開館後", value: "客室QRから本日の情報を点検" },
    ],
    tip: "作業場所で必要になる手順をまとめます。",
  },
  "overnight-trouble-contact-guide": {
    layout: "desk",
    title: "夜間のお問い合わせ",
    rows: [
      { label: "22時以降", value: "客室電話から内線9へ" },
      { label: "鍵のトラブル", value: "正面玄関の呼び出しボタンへ" },
    ],
    tip: "客室内と館外で異なる連絡方法を載せます。",
  },
  "phone-inquiry-mismatch-audit": {
    layout: "compare",
    title: "電話案内の照合メモ",
    rows: [
      { label: "口頭での説明", value: "朝食は10時まで" },
      { label: "実際の受付", value: "最終入場9時半・閉店10時" },
    ],
    tip: "説明から抜けていた条件を見比べます。",
  },
  "qr-content-landing-design": {
    layout: "story",
    title: "QRを開いた最初の画面",
    rows: [
      { label: "お食事", value: "朝食は庭園側の2階へ" },
      { label: "お風呂", value: "大浴場は地下1階へ" },
    ],
    tip: "Wi-Fiの接続先を先に見せ、食事・入浴・チェックアウトの順で案内します。",
  },
  "repeat-guest-loyalty-messaging": {
    layout: "story",
    title: "おかえりなさい",
    rows: [
      { label: "今月の変更", value: "ラウンジを朝7時から開放" },
      { label: "新サービス", value: "中庭での朝食を始めました" },
    ],
    tip: "再訪した方が前回との違いを見つけやすくします。",
  },
  "resort-hotel-activity-guide": {
    layout: "story",
    title: "海辺のカヤック体験",
    rows: [
      { label: "受付", value: "前日17時までにツアーデスクへ" },
      { label: "集合", value: "翌朝9時にビーチハウス前" },
    ],
    tip: "予約期限と当日の集合を分けて案内します。",
  },
  "ryokan-onsen-guide-blocks": {
    layout: "story",
    title: "庭園露天風呂",
    rows: [
      { label: "朝の湯", value: "6時〜10時" },
      { label: "夕の湯", value: "15時〜23時" },
    ],
    tip: "湯船の雰囲気と朝夕の利用時間を一緒に伝えます。",
  },
  "self-checkin-hotel-guide": {
    layout: "steps",
    title: "自動受付機の使い方",
    rows: [
      { label: "受付番号を入力", value: "予約メールの番号を入力" },
      { label: "カードを受け取る", value: "発行口の鍵をお取りください" },
    ],
    tip: "端末の前で迷いやすい操作を二つに分けます。",
  },
  "staff-guide-adoption-barriers": {
    layout: "steps",
    title: "勤務開始時の案内確認",
    rows: [
      { label: "QRを開く", value: "スタッフ用の掲示板から読み取る" },
      { label: "更新点を共有", value: "朝礼で変更点を一つ読み上げる" },
    ],
    tip: "普段の仕事に確認の時間を組み込みます。",
  },
  "staff-training-guide-shortcut": {
    layout: "steps",
    title: "新人研修の実習",
    rows: [
      { label: "ゲスト役", value: "朝食会場までの道順を質問" },
      { label: "スタッフ役", value: "写真を見せて行き方を説明" },
    ],
    tip: "案内を接客練習の教材として使う例です。",
  },
  "summer-family-hotel-guide": {
    layout: "story",
    title: "夏休みのファミリー案内",
    rows: [
      { label: "子ども用プール", value: "10時〜16時・保護者同伴" },
      { label: "貸出品", value: "浮き輪はプール受付へ" },
    ],
    tip: "家族で出発する前に必要な条件をまとめます。",
  },
  "typhoon-hotel-guest-notice": {
    layout: "desk",
    title: "大雨による営業変更",
    rows: [
      { label: "屋外プール", value: "本日は営業を休止します" },
      { label: "次回のお知らせ", value: "明朝8時に営業状況を更新" },
    ],
    tip: "変更対象と次回の更新時刻をひと目で伝えます。",
  },
  "understaffed-front-guide-split": {
    layout: "compare",
    title: "受付で伝えること",
    rows: [
      { label: "口頭でご案内", value: "鍵のお渡しと部屋の場所" },
      { label: "客室QRで確認", value: "朝食の時間・貸出品一覧" },
    ],
    tip: "受付の説明を短くするために情報を分担します。",
  },
  "unmanned-hotel-self-guide": {
    layout: "steps",
    title: "無人受付でお困りのとき",
    rows: [
      { label: "予約照合", value: "予約時のお名前を確認" },
      { label: "解決しない場合", value: "端末右側の通話ボタンを押す" },
    ],
    tip: "自己解決できない場合の連絡手段を最後に添えます。",
  },
  "wifi-qr-guide-setup": {
    layout: "steps",
    title: "客室Wi-Fiのつなぎ方",
    rows: [
      { label: "ネットワークを選択", value: "Guest-WiFi を選びます" },
      { label: "接続できないとき", value: "客室電話で内線9へ" },
    ],
    tip: "接続先と困ったときの問い合わせ先を同じ画面に置きます。",
  },
};

export function topicFor(slug: string) {
  return topics[slug] ?? topics["how-to-create-hotel-guide"];
}
export function thumbnail(slug: string) {
  return photos[slug] ?? "/blog/guide.webp";
}
