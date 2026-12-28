import { DEFAULT_PHONE } from "../../lib/default-phone";
type L = { ja: string; en: string; ko: string; zh: string; "zh-TW": string };
type Row = { label: L; value: L };

const t = (ja: string, en: string, ko: string, zh: string, tw: string): L => ({ ja, en, ko, zh, "zh-TW": tw });
const r = (label: L, value: L): Row => ({ label, value });

/** Two extra facts per article, shown in the icon menu and the detail block. */
export const exampleExtras: Record<string, [Row, Row]> = {
  "ancillary-revenue-guide-placements": [
    r(t("支払い", "Payment", "결제", "付款", "付款"), t("部屋付け、またはフロントで現金", "Charge to the room, or cash at the desk", "객실 후불 또는 프런트 현금", "可挂房账，或在前台付现金", "可掛房賬，或在櫃檯付現金")),
    r(t("アレルギー", "Allergies", "알레르기", "过敏", "過敏"), t("注文時に内線6へお伝えください", "Tell extension 6 when you order", "주문 시 내선 6번으로 알려 주세요", "点单时请拨分机6告知", "點單時請撥分機6告知")),
  ],
  "boutique-hotel-tone-guide": [
    r(t("ご予約", "Reservation", "예약", "预约", "預約"), t("前日までに客室電話から内線4へ。ご希望の時間と人数をお知らせください。", "Dial 4 by the day before with your preferred time and party size.", "전날까지 내선 4번으로 원하는 시간과 인원수를 알려 주세요.", "请提前一天拨内线4告知时间和人数。", "請提前一天撥分機 4 告知時間和人數。")),
    r(t("服装", "Dress", "복장", "着装", "著裝"), t("水着や部屋着のままはご遠慮ください", "Swimwear and sleepwear are not suitable", "수영복·잠옷 차림은 삼가 주세요", "请勿穿着泳衣或睡衣入座", "請勿穿著泳衣或睡衣入座")),
  ],
  "breakfast-guide-block-design": [
    r(t("空いている時間帯", "Quieter hours", "여유로운 시간대", "客流较少的时段", "人潮較少的時段"), t("7:00〜7:45がおすすめです。8時台はお待ちいただく場合があります。", "Try 7:00–7:45. There may be a wait between 8:00 and 9:00.", "7:00~7:45를 추천합니다. 8시대에는 대기하실 수 있습니다.", "建议7:00至7:45用餐，8点至9点可能需要等位。", "建議 7:00 至 7:45 用餐，8 點至 9 點可能需要候位。")),
    r(t("アレルギー", "Allergies", "알레르기", "过敏", "過敏"), t("お食事前に入口のスタッフにお申し出ください。事前のご相談は内線9へ。", "Speak to the host before dining or dial 9 in advance.", "식사 전 입구 직원에게 알려 주세요. 사전 문의는 내선 9번입니다.", "请在用餐前告知入口处的工作人员，也可提前拨内线9咨询。", "請在用餐前告知入口處的服務人員，也可事先撥分機 9 詢問。")),
  ],
  "business-hotel-guide-minimum": [
    r(t("パスワード", "Password", "비밀번호", "密码", "密碼"), t("客室カードの裏面に記載", "Printed on the back of your room card", "객실 카드 뒷면에 기재", "印在房卡背面", "印在房卡背面")),
    r(t("領収書", "Receipt", "영수증", "收据", "收據"), t("精算機のボタン、または朝のフロント", "Kiosk button, or the morning desk", "정산기 버튼 또는 아침 프런트", "自助机按钮，或早晨前台", "自助機按鈕，或早晨櫃檯")),
  ],
  "canva-vs-guide-platform": [
    r(t("紙に残すもの", "Keep on paper", "종이에 남길 정보", "留在纸上的信息", "留在紙上的資訊"), t("席番号と館内の見取り図", "Table numbers and the floor sketch", "좌석 번호와 관내 약도", "座位号和馆内简图", "座位號和館內簡圖")),
    r(t("Webで直すもの", "Update on the web", "웹에서 고칠 정보", "在网页上改的信息", "在網頁上改的資訊"), t("本日の貸切と臨時休業", "Today’s private hire and closures", "오늘의 대관과 임시 휴업", "今日的包场和临时停业", "今日的包場和臨時停業")),
  ],
  "checkin-congestion-guide-fix": [
    r(t("お荷物", "Luggage", "짐", "行李", "行李"), t("列の外の台に置いてからお並びください", "Leave bags on the side table, then join the line", "줄 밖 선반에 두고 줄서 주세요", "请先把行李放在队列旁的台子上", "請先把行李放在佇列旁的臺子上")),
    r(t("待ち時間", "Wait", "대기", "等候", "等候"), t("18時台は15分ほどかかる場合があります", "Around 18:00 the wait can be 15 minutes", "18시대는 15분 정도 걸릴 수 있습니다", "18点左右可能需等候约15分钟", "18點左右可能需等候約15分鐘")),
  ],
  "checkin-guide-page-build": [
    r(t("必要なもの", "What to bring", "준비물", "所需物品", "所需物品"), t("予約名と本人確認の書類", "The booking name and an ID", "예약자명과 신분증", "预订姓名和身份证件", "預訂姓名和身份證件")),
    r(t("エレベーター", "Elevator", "엘리베이터", "电梯", "電梯"), t("カードをかざすと客室階が開きます", "Tap your card to unlock guest floors", "카드를 대면 객실 층이 열립니다", "刷卡后客房楼层才会开放", "刷卡後客房樓層才會開放")),
  ],
  "checkin-qr-placement-hotel": [
    r(t("夜の入口", "Night door", "야간 출입구", "夜间入口", "夜間入口"), t("22時以降は正面玄関の右扉", "After 22:00 use the right-hand main door", "22시 이후는 정문 오른쪽", "22点后请走正门右侧", "22點後請走正門右側")),
    r(t("フロント", "Front desk", "프런트", "前台", "櫃檯"), t("道に迷ったら内線9", "If you get lost, dial 9", "길을 잃으면 내선 9번", "迷路请拨分机9", "迷路請撥分機9")),
  ],
  "checkout-guide-reduce-calls": [
    r(t("延泊", "Late checkout", "레이트 체크아웃", "延迟退房", "延遲退房"), t("1時間1,000円。10時までに内線9", "1,000 yen per hour. Call 9 by 10:00", "1시간 1,000엔. 10시까지 내선 9번", "每小时1000日元。请在10点前拨分机9", "每小時1000日元。請在10點前撥分機9")),
    r(t("荷物", "Luggage", "짐", "行李", "行李"), t("当日18時まで1階でお預かりします", "Stored on 1F until 18:00 today", "당일 18시까지 1층에서 보관", "当天可在一楼寄存至18点", "當天可在一樓寄存至18點")),
  ],
  "city-hotel-inbound-guide": [
    r(t("所要時間", "Journey", "소요 시간", "所需时间", "所需時間"), t("空港まで約50分。満席の便は次のバスへ", "About 50 minutes. If full, take the next bus", "공항까지 약 50분. 만석이면 다음 버스", "到机场约50分钟。满员请乘下一班", "到機場約50分鐘。滿員請乘下一班")),
    r(t("切符", "Tickets", "표", "车票", "車票"), t("乗車時に係員へ。事前購入は不要", "Pay the attendant on board. No advance ticket", "승차 시 직원에게. 사전 구매 불필요", "上车付给工作人员，无需提前买票", "上車付給工作人員，無需提前買票")),
  ],
  "digital-hotel-floor-map": [
    r(t("2階", "2F", "2층", "二楼", "二樓"), t("朝食会場と自動販売機", "Breakfast room and vending machines", "조식 장소와 자판기", "早餐餐厅和自动售货机", "早餐餐廳和自動售貨機")),
    r(t("夜間", "At night", "야간", "夜间", "夜間"), t("地下の浴場入口は23時に施錠", "The basement bath door locks at 23:00", "지하 욕장 입구는 23시에 잠급니다", "地下浴场入口23点上锁", "地下浴場入口23點上鎖")),
  ],
  "fireworks-event-stay-guide": [
    r(t("帰館", "Return", "귀관", "返回", "返回"), t("終了後は駅前が混みます。徒歩約15分", "The station is crowded after. About a 15-minute walk", "종료 후 역 앞은 혼잡. 도보 약 15분", "结束后车站拥挤。步行约15分钟", "結束後車站擁擠。步行約15分鐘")),
    r(t("お子さま", "Children", "어린이", "儿童", "兒童"), t("音が苦手な方は中庭側のお部屋をご相談ください", "Ask for a courtyard room if noise is a concern", "소리가 걱정되면 안뜰 쪽 객실을 문의", "怕吵请咨询中庭侧客房", "怕吵請諮詢中庭側客房")),
  ],
  "guest-info-bilingual-ops-routine": [
    r(t("そろえる語", "Match the wording", "맞출 표현", "要对齐的说法", "要對齊的說法"), t("「最終入場」は Last entry と対にします", "Pair 最終入場 with “Last entry”", "「최종 입장」은 Last entry와 짝", "「最终入场」对应 Last entry", "「最終入場」對應 Last entry")),
    r(t("公開前", "Before publishing", "공개 전", "发布前", "釋出前"), t("英語画面で時刻が9:00のままか確認", "On the English screen, confirm the time still says 9:00", "영어 화면에서 9:00인지 확인", "在英文画面确认时间仍是9:00", "在英文畫面確認時間仍是9:00")),
  ],
  "guest-info-clear-writing": [
    r(t("預けられないもの", "Not accepted", "맡길 수 없는 물건", "不能寄存的物品", "不能寄存的物品"), t("貴重品と生ものはフロントでお断りします", "Valuables and fresh food are declined", "귀중품과 신선식품은 거절합니다", "贵重物品和生鲜恕不寄存", "貴重物品和生鮮恕不寄存")),
    r(t("営業", "Hours", "운영", "时间", "時間"), t("預かりは9時から18時まで", "Storage is 9:00–18:00", "보관은 9시부터 18시", "寄存时间为9点至18点", "寄存時間為9點至18點")),
  ],
  "guest-info-collaboration-safeguards": [
    r(t("掲示期間", "Display period", "게시 기간", "展示期限", "展示期限"), t("開始日と終了日を原稿に書きます", "Write the start and end dates in the draft", "시작일과 종료일을 원고에 적습니다", "在稿件里写开始日和结束日", "在稿件裡寫開始日和結束日")),
    r(t("公開", "Publish", "공개", "发布", "釋出"), t("確認担当の承認後にのみ公開", "Publish only after the reviewer approves", "확인 담당 승인 후에만 공개", "确认人批准后才发布", "確認人批准後才釋出")),
  ],
  "guest-info-content-items": [
    r(t("大浴場", "Public bath", "대욕장", "大浴场", "大浴場"), t("15:00〜23:00。タオルは客室から", "15:00–23:00. Bring a towel from your room", "15:00–23:00. 타월은 객실에서", "15:00–23:00。请从客房带毛巾", "15:00–23:00。請從客房帶毛巾")),
    r(t("緊急", "Emergency", "긴급", "紧急", "緊急"), t("体調不良はまず内線9。救急は119", "If you feel unwell, dial 9 first. Emergency: 119", "몸이 불편하면 먼저 내선 9. 응급은 119", "身体不适先拨分机9。急救119", "身體不適先撥分機9。急救119")),
  ],
  "guest-info-emergency-notice-kit": [
    r(t("代わりの経路", "Alternate route", "대체 경로", "替代路线", "替代路線"), t("東館のエレベーターをご利用ください", "Please use the east-wing elevators", "동관 엘리베이터를 이용해 주세요", "请使用东馆电梯", "請使用東館電梯")),
    r(t("対象外", "Not affected", "영향 없음", "不受影响", "不受影響"), t("客室階の廊下と非常階段は通常どおり", "Corridors and fire stairs are unchanged", "객실 복도와 비상계단은 평소와 같습니다", "客房走廊和消防楼梯照常", "客房走廊和消防樓梯照常")),
  ],
  "guest-info-inquiry-driven-improvement": [
    r(t("枚数", "How many", "수량", "数量", "數量"), t("お一人2枚まで。追加は翌朝", "Two per person. More from tomorrow morning", "1인 2장까지. 추가는 다음날 아침", "每人两张。加领请等明早", "每人兩張。加領請等明早")),
    r(t("時間", "Hours", "시간", "时间", "時間"), t("リネンコーナーは7時から21時", "The linen nook is open 7:00–21:00", "린넨 코너는 7시부터 21시", "布草角7点至21点开放", "布草角7點至21點開放")),
  ],
  "guest-info-kpi-triage-guide": [
    r(t("先に直す案内", "Fix first", "먼저 고칠 안내", "优先修改", "優先修改"), t("説明時間が長い駐車場からページを分割", "Split the parking page first — it takes the longest to explain", "설명이 긴 주차장부터 페이지를 나눔", "先拆分解释最久的停车场页面", "先拆分解釋最久的停車場頁面")),
    r(t("計測", "Count", "집계", "统计", "統計"), t("1件あたりの分数を掛けて優先順位にします", "Multiply minutes per call to rank the work", "건당 시간을 곱해 우선순위를 정함", "用单次分钟数相乘来排优先级", "用單次分鐘數相乘來排優先順序")),
  ],
  "guest-info-mobile-ux": [
    r(t("パスワード", "Password", "비밀번호", "密码", "密碼"), t("welcome2026（英小文字）", "welcome2026 (lowercase)", "welcome2026（영문 소문자）", "welcome2026（英文小写）", "welcome2026（英文小寫）")),
    r(t("つながらないとき", "If it fails", "연결 안 되면", "连不上时", "連不上時"), t("機内モードを一度切ってから再接続", "Toggle airplane mode, then reconnect", "비행기 모드를 껐다 켜고 다시 연결", "开关一次飞行模式后再连", "開關一次飛航模式後再連")),
  ],
  "guest-info-month-end-rollforward": [
    r(t("外すもの", "Remove", "뺄 항목", "要撤下的内容", "要撤下的內容"), t("終了した紅葉案内と期限切れクーポン", "The ended foliage note and expired coupons", "끝난 단풍 안내와 만료 쿠폰", "已结束的红叶通知和过期优惠券", "已結束的紅葉通知和過期優惠券")),
    r(t("担当", "Owner", "담당", "负责人", "負責人"), t("月末営業日の遅番が確認して残します", "The late shift on the last open day checks and signs off", "월말 영업일 늦번이 확인하고 남김", "月末营业日的晚班确认并交接", "月末營業日的晚班確認並交接")),
  ],
  "guest-info-multi-property-standard": [
    r(t("朝食", "Breakfast", "조식", "早餐", "早餐"), t("本館2階。別館からの移動は屋根付き通路", "Main building 2F. Covered walkway from the annex", "본관 2층. 별관에서는 지붕 통로", "本馆二楼。别馆走有顶连廊", "本館二樓。別館走有頂連廊")),
    r(t("連絡先", "Contact", "연락처", "联系方式", "聯絡方式"), t("この館のフロントは内線21", "This building’s desk is extension 21", "이 관의 프런트는 내선 21", "本馆前台是分机21", "本館櫃檯是分機21")),
  ],
  "guest-info-multilingual-basics": [
    r(t("営業時間", "Hours", "운영 시간", "营业时间", "營業時間"), t("7:00〜9:30", "7:00–9:30", "7:00~9:30", "7:00至9:30", "7:00 至 9:30")),
    r(t("ご入場の際に", "At the entrance", "입장 시", "入场时", "入場時"), t("入口で朝食券をお渡しください。", "Hand your breakfast voucher to the host.", "입구에서 조식권을 제출해 주세요.", "请在入口处出示早餐券。", "請在入口處出示早餐券。")),
  ],
  "guest-info-proactive-complaint-guardrails": [
    r(t("音の目安", "Noise", "소음", "噪音", "噪音"), t("会話ができる程度。ドリル音はありません", "Conversation-level. No drilling", "대화가 가능한 정도. 드릴 소리는 없음", "大约是交谈的音量。没有钻孔声", "大約是交談的音量。沒有鑽孔聲")),
    r(t("部屋の変更", "Room change", "객실 변경", "换房", "換房"), t("空室があれば中庭の反対側へ。前日17時まで", "If available, the far side of the courtyard. By 17:00 the day before", "공실이 있으면 안뜰 반대편. 전날 17시까지", "有空房可换到中庭另一侧。请于前一天17点前", "有空房可換到中庭另一側。請於前一天17點前")),
  ],
  "guest-info-safe-live-editing": [
    r(t("控える数字", "Write down", "적어 둘 숫자", "先记下的数字", "先記下的數字"), t("変更前の開店と最終入場", "The old opening time and last entry", "변경 전 개점과 입장 마감", "修改前的开门时间和最晚入场", "修改前的開門時間和最晚入場")),
    r(t("照合", "Check", "대조", "核对", "核對"), t("公開後、客室のQRをログインせずに開く", "After publishing, open the room QR signed out", "공개 후 객실 QR을 로그인 없이 열기", "发布后，不登录打开客房二维码", "釋出後，不登入開啟客房QR Code")),
  ],
  "guest-info-seasonal-content-swap": [
    r(t("終了日", "Last day", "종료일", "结束日", "結束日"), t("11月30日の日没で公開終了", "Viewing ends at sunset on 30 November", "11월 30일 일몰에 종료", "11月30日日落结束", "11月30日日落結束")),
    r(t("ライトアップ", "Lighting", "라이트업", "灯光", "燈光"), t("金土は17時から21時。雨天は中止", "Fri–Sat 17:00–21:00. Cancelled in rain", "금·토 17–21시. 우천 중지", "周五周六17点至21点。雨天取消", "週五週六17點至21點。雨天取消")),
  ],
  "guest-info-template-branching": [
    r(t("送迎", "Shuttle", "셔틀", "班车", "班車"), t("別館発は7:20と7:50。本館玄関に到着", "Annex departures 7:20 and 7:50, arriving at the main entrance", "별관 출발 7:20, 7:50. 본관 현관 도착", "别馆7:20和7:50发车，到本馆门口", "別館7:20和7:50發車，到本館門口")),
    r(t("共通のまま", "Shared", "공통", "共用", "共用"), t("チェックアウト11時とWi-Fi名は両館同じ", "11:00 checkout and the Wi-Fi name are the same in both buildings", "체크아웃 11시와 Wi-Fi 이름은 양쪽 동일", "11点退房和Wi-Fi名称两馆相同", "11點退房和Wi-Fi名稱兩館相同")),
  ],
  "guest-info-update-governance": [
    r(t("休む日", "Days off", "쉬는 날", "休息日", "休息日"), t("担当不在でも遅番が臨時休業を載せられます", "The late shift can post a closure if the owner is off", "담당이 쉬어도 늦번이 임시 휴업을 올릴 수 있음", "负责人休息时，晚班也可以发布临时停业", "負責人休息時，晚班也可以釋出臨時停業")),
    r(t("承認が要るもの", "Needs approval", "승인이 필요한 것", "需要批准的内容", "需要批准的內容"), t("料金とアレルギー表示", "Prices and allergy notes", "요금과 알레르기 표시", "价格和过敏原说明", "價格和過敏原說明")),
  ],
  "guest-satisfaction-guide-touchpoints": [
    r(t("大浴場", "Public bath", "대욕장", "大浴场", "大浴場"), t("20時台は混雑が予想されます", "Usually busy from 8 to 9 pm", "오후 8시부터 9시까지 혼잡할 수 있습니다", "预计晚上8点至9点较拥挤", "預計晚上8點至9點較擁擠")),
    r(t("おすすめの入浴時間", "Quieter bathing", "추천 입욕 시간", "建议入浴时间", "建議入浴時間"), t("16時台は比較的空いています", "Try 4 to 5 pm", "오후 4시부터 5시까지 비교적 한산합니다", "下午4点至5点人较少", "下午4點至5點人較少")),
  ],
  "guide-update-drift-prevention": [
    r(t("紙", "Paper", "종이", "纸质", "紙質"), t("入口掲示の朝食時間も同じ時刻に差し替え", "Replace the door sign with the same breakfast time", "입구 게시의 조식 시간도 같은 시각으로 교체", "入口告示的早餐时间也换成同一时刻", "入口告示的早餐時間也換成同一時刻")),
    r(t("口頭", "Spoken", "구두", "口头", "口頭"), t("早番の申し送りノートに新しい最終入場を一行", "One line in the morning handover: the new last entry", "아침 인수인계 노트에 새 입장 마감을 한 줄", "在早班交接本上写一行新的最晚入场", "在早班交接本上寫一行新的最晚入場")),
  ],
  "happy-hour-digital-notice": [
    r(t("対象外", "Not included", "제외", "不含", "不含"), t("ボトルと食事メニューは通常料金", "Bottles and the food menu stay at full price", "보틀과 식사 메뉴는 정상가", "整瓶酒和餐食按原价", "整瓶酒和餐食按原價")),
    r(t("席", "Seating", "좌석", "座位", "座位"), t("ロビーラウンジのみ。客室への提供はありません", "Lobby lounge only. Not served in rooms", "로비 라운지만. 객실 제공 없음", "仅大堂酒廊。不送客房", "僅大堂酒廊。不送客房")),
  ],
  "hotel-chatbot-vs-guide-page": [
    r(t("このページで足りること", "Answered here", "이 페이지로 충분한 것", "本页能解决的", "本頁能解決的"), t("場所・時刻・料金の定型", "Place, time, and set prices", "장소·시간·정해진 요금", "地点、时间、固定价格", "地點、時間、固定價格")),
    r(t("人に聞くこと", "Ask a person", "사람에게 물을 것", "要问人的事", "要問人的事"), t("アレルギーの個別対応と当日の空室", "Individual allergies and today’s vacancies", "알레르기 개별 대응과 당일 공실", "过敏的个别安排和当天空房", "過敏的個別安排和當天空房")),
  ],
  "hotel-digital-signage-vs-qr": [
    r(t("モニターに出す字", "On the screen", "모니터에 넣을 글", "屏幕上的字", "螢幕上的字"), t("時刻と会場名だけを大きく", "Only the time and room name, in large type", "시간과 장소 이름만 크게", "只把时间和场地名称写大", "只把時間和場地名稱寫大")),
    r(t("QRの先", "Behind the QR", "QR 너머", "二维码后面", "QR Code後面"), t("座席表と雨天時の会場変更", "The seating chart and the rain venue", "좌석표와 우천 시 장소 변경", "座位表和雨天改到的场地", "座位表和雨天改到的場地")),
  ],
  "hotel-dx-getting-started": [
    r(t("最初の1枚", "First page", "첫 페이지", "第一页", "第一頁"), t("Wi-Fi・朝食・チェックアウトの3つだけ", "Only Wi-Fi, breakfast, and checkout", "Wi-Fi·조식·체크아웃 세 가지만", "只放Wi-Fi、早餐、退房三件", "只放Wi-Fi、早餐、退房三件")),
    r(t("更新する人", "Who updates", "수정하는 사람", "谁来更新", "誰來更新"), t("早番が営業時間、遅番が臨時のお知らせ", "Morning shift: hours. Late shift: sudden notices", "아침번은 영업시간, 늦번은 임시 안내", "早班改营业时间，晚班发临时通知", "早班改營業時間，晚班發臨時通知")),
  ],
  "hotel-guide-app-vs-qr-web": [
    r(t("登録", "Sign-up", "가입", "注册", "註冊"), t("館内案内の閲覧に会員登録は不要", "No membership is required to read the guide", "관내 안내를 보는 데 회원 가입은 불필요", "查看馆内指南不需要注册会员", "檢視館內指南不需要註冊會員")),
    r(t("アプリが向く機能", "Better in an app", "앱이 나은 기능", "更适合放在App里的功能", "更適合放在App裡的功能"), t("来館後のポイントと次回予約", "Points and the next booking, after the stay", "퇴실 후 포인트와 다음 예약", "离店后的积分和下次预订", "離店後的積分和下次預訂")),
  ],
  "hotel-guide-outsourcing-vs-saas": [
    r(t("当日中に直すもの", "Same-day edits", "당일 수정", "当天要改的", "當天要改的"), t("臨時休業とエレベーター停止", "Sudden closures and a stopped elevator", "임시 휴업과 엘리베이터 정지", "临时停业和电梯停运", "臨時停業和電梯停運")),
    r(t("外注のまま", "Leave with the studio", "외주에 맡길 것", "仍交给制作方", "仍交給製作方"), t("季節の写真と館内図の描き直し", "Seasonal photos and redrawn floor plans", "계절 사진과 관내도 다시 그리기", "季节照片和馆内图重绘", "季節照片和館內圖重繪")),
  ],
  "hotel-guide-pdf-vs-web": [
    r(t("乗り場", "Pickup point", "타는 곳", "上车地点", "上車地點"), t("1階正面玄関前。出発5分前までにお越しください。", "Meet outside the main entrance on 1F five minutes before departure.", "출발 5분 전까지 1층 정문 앞으로 와 주세요.", "请提前5分钟到一楼正门外候车。", "請提前 5 分鐘到一樓正門外候車。")),
    r(t("所要時間", "Travel time", "소요 시간", "车程", "車程"), t("駅東口まで約15分", "About 15 minutes to the east exit", "역 동쪽 출구까지 약 15분", "到车站东口约15分钟", "到車站東口約 15 分鐘")),
  ],
  "hotel-guide-scenarios-by-property": [
    r(t("ビジネス", "Business hotel", "비즈니스", "商务酒店", "商務飯店"), t("先頭は精算と領収書", "Lead with payment and receipts", "맨 앞은 정산과 영수증", "开头放结账和收据", "開頭放結賬和收據")),
    r(t("リゾート", "Resort", "리조트", "度假酒店", "度假飯店"), t("先頭は体験の集合場所", "Lead with where activities meet", "맨 앞은 체험 집합 장소", "开头放体验的集合地点", "開頭放體驗的集合地點")),
  ],
  "hotel-guide-template-picks": [
    r(t("民泊で足すブロック", "Add for a rental", "민박에 더할 블록", "民宿要加的区块", "民宿要加的區塊"), t("ゴミの曜日と近所への静音", "Trash days and quiet hours for neighbors", "쓰레기 요일과 이웃을 위한 정숙", "垃圾日和对邻居的安静时间", "垃圾日和對鄰居的安靜時間")),
    r(t("旅館で足すブロック", "Add for a ryokan", "료칸에 더할 블록", "旅馆要加的区块", "旅館要加的區塊"), t("夕食の席と湯の男女入替", "Dinner seating and the bath rotation", "저녁 좌석과 욕장 남녀 교대", "晚餐座位和浴场男女轮换", "晚餐座位和浴場男女輪換")),
  ],
  "hotel-information-smartphone": [
    r(t("チェックアウト", "Check-out", "체크아웃", "退房", "退房"), t("11時までに1階フロントへ鍵をお返しください。", "Return your key to reception on 1F by 11:00.", "11시까지 1층 프런트에 키를 반납해 주세요.", "请于11点前将房卡交还一楼前台。", "請於 11 點前將房卡交還一樓櫃檯。")),
    r(t("客室の案内カード", "Room guide card", "객실 안내 카드", "客房指南卡", "客房指南卡"), t("内線番号は電話横のカードでも確認できます", "Find extension numbers on the card beside the phone", "전화기 옆 카드에서도 내선 번호를 확인할 수 있습니다", "也可在电话旁的卡片上查看分机号码", "也可在電話旁的卡片上檢視分機號碼")),
  ],
  "hotel-paper-qr-hybrid-guide": [
    r(t("通信できないとき", "Without a signal", "통신이 안 될 때", "没有信号时", "沒有訊號時"), t("冊子の最終ページに内線とWi-Fi名", "The booklet’s last page has extensions and the Wi-Fi name", "책자 마지막에 내선과 Wi-Fi 이름", "册子最后一页有分机和Wi-Fi名称", "冊子最後一頁有分機和Wi-Fi名稱")),
    r(t("QRで見るもの", "On the QR page", "QR로 보는 것", "通过二维码看的内容", "通過QR Code看的內容"), t("本日の浴場混雑と臨時休業", "Today’s bath crowding and any closure", "오늘 욕장 혼잡과 임시 휴업", "今天浴场拥挤情况和临时停业", "今天浴場擁擠情況和臨時停業")),
  ],
  "hotel-paperless-guide-path": [
    r(t("最初の1フロア", "First floor", "첫 층", "先试的楼层", "先試的樓層"), t("質問が多い3階だけ紙を減らす", "Reduce paper only on floor 3, where questions are frequent", "질문이 많은 3층만 종이를 줄임", "只在问询多的三楼减少纸张", "只在問詢多的三樓減少紙張")),
    r(t("全室の条件", "Before every room", "전 객실 조건", "铺到全部客房的条件", "鋪到全部客房的條件"), t("1週間、朝食の電話が半分になったら", "After one week, if breakfast calls drop by half", "1주일간 조식 전화가 절반이 되면", "一周后，如果早餐来电减少一半", "一週後，如果早餐來電減少一半")),
  ],
  "hotel-qr-guide": [
    r(t("パスワード", "Password", "비밀번호", "密码", "密碼"), t("客室カードと同じ stay2026", "stay2026, same as the room card", "객실 카드와 같은 stay2026", "与房卡相同：stay2026", "與房卡相同：stay2026")),
    r(t("チェックアウト", "Check-out", "체크아웃", "退房", "退房"), t("11時。延長は1時間1,000円", "11:00. Late checkout is 1,000 yen per hour", "11시. 연장은 1시간 1,000엔", "11点。延迟每小时1000日元", "11點。延遲每小時1000日元")),
  ],
  "hotel-restaurant-inroom-guide": [
    r(t("ご注文方法", "How to order", "주문 방법", "订餐方式", "訂餐方式"), t("お部屋番号、料理名、数量をお伝えください。", "Tell us your room number, dish and quantity.", "객실 번호와 메뉴, 수량을 알려 주세요.", "请告知房号、菜名和数量。", "請告知房號、餐點和數量。")),
    r(t("料金の目安", "Price guide", "요금 안내", "价格参考", "價格參考"), t("麺類900円から。部屋付け可", "Noodles from 900 yen. Charge to the room", "면류 900엔부터. 객실 후불 가능", "面食900日元起。可挂房账", "麵食900日元起。可掛房賬")),
  ],
  "housekeeping-digital-handoff": [
    r(t("ゲストに見せる文", "What guests see", "게스트에게 보이는 문장", "给客人看的句子", "給客人看的句子"), t("タオルの追加は2階、7時〜21時", "Extra towels on 2F, 7:00–21:00", "추가 타월은 2층, 7시–21시", "加毛巾在二楼，7点至21点", "加毛巾在二樓，7點至21點")),
    r(t("スタッフだけの欄", "Staff only", "직원 전용", "仅员工", "僅員工"), t("部屋別の依頼は清掃表に残し、案内ページには出さない", "Room requests stay on the housekeeping sheet, not the guest page", "객실별 요청은 청소표에만, 안내 페이지에는 올리지 않음", "按房间的请求只留在清扫表，不放上指南页", "按房間的請求只留在清掃表，不放上指南頁")),
  ],
  "how-to-create-hotel-guide": [
    r(t("Wi-Fi", "Wi-Fi", "Wi-Fi", "Wi-Fi", "Wi-Fi"), t("ネットワーク名 Stay-Guest／パスワードは客室カード", "Network Stay-Guest. Password on the room card", "네트워크 Stay-Guest／비밀번호는 객실 카드", "网络名 Stay-Guest。密码在房卡上", "網路名 Stay-Guest。密碼在房卡上")),
    r(t("チェックアウト", "Check-out", "체크아웃", "退房", "退房"), t("11時までに1階。荷物は18時まで預かります", "1F by 11:00. Luggage stored until 18:00", "11시까지 1층. 짐은 18시까지 보관", "11点前到一楼。行李可寄存到18点", "11點前到一樓。行李可寄存到18點")),
  ],
  "in-room-tablet-vs-smartphone-qr": [
    r(t("タブレットに固定", "Fixed on the tablet", "태블릿에 고정", "固定在平板上", "固定在平板上"), t("館内図とチャンネル一覧", "The floor plan and the channel list", "관내도와 채널 목록", "馆内图和电视频道表", "館內圖和電影片道表")),
    r(t("スマホに持たせる", "On the guest’s phone", "스마트폰에 담는 것", "放在客人手机上", "放在客人手機上"), t("帰館の道と本日の送迎", "The way back and today’s shuttle", "귀관 길과 오늘 셔틀", "回酒店的路和今天的班车", "回飯店的路和今天的班車")),
  ],
  "inbound-complaint-guide-fix": [
    r(t("単位", "Unit", "단위", "计费单位", "計費單位"), t("1時間ごと、1室ごと。人数では加算しません", "Per hour, per room. Not per person", "1시간당, 1객실당. 인원으로 더하지 않음", "按小时、按房间。不按人数加收", "按小時、按房間。不按人數加收")),
    r(t("支払い", "Payment", "결제", "付款", "付款"), t("クレジットカード可。現金は1階フロント", "Cards accepted. Cash at the 1F desk", "신용카드 가능. 현금은 1층 프런트", "可用信用卡。现金请到一楼前台", "可用信用卡。現金請到一樓櫃檯")),
  ],
  "inbound-efficiency-guide-flow": [
    r(t("写真", "Photo", "사진", "照片", "照片"), t("東口の青い看板をページ上にも掲載", "The blue east-exit sign is also on this page", "동쪽 출구의 파란 간판을 페이지에도 게재", "东口的蓝色指示牌也放在本页", "東口的藍色指示牌也放在本頁")),
    r(t("所要", "Time", "소요", "时间", "時間"), t("徒歩5分。雨の日は正面のタクシー乗り場", "Five minutes on foot. In rain, use the taxi stand out front", "도보 5분. 비 오는 날은 정면 택시 승강장", "步行5分钟。下雨请用正门出租车候车点", "步行5分鐘。下雨請用正門計程車候車點")),
  ],
  "infomii-block-editor": [
    r(t("入室方法", "Access", "입장 방법", "进入方式", "入場方式"), t("入口のセンサーにルームキーをかざしてください。", "Hold your room key up to the reader at the door.", "입구 센서에 객실 키를 대 주세요.", "请在入口处刷房卡。", "請在入口處感應房卡。")),
    r(t("お帰りの際に", "Before you leave", "나가실 때", "离开时", "離開時"), t("カップは出口横の返却棚にお戻しください。", "Return cups to the shelf by the exit.", "컵은 출구 옆 반납대에 놓아 주세요.", "请将杯子放回出口旁的回收架。", "請將杯子放回出口旁的回收架。")),
  ],
  "infomii-features-overview": [
    r(t("在庫", "Stock", "재고", "库存", "庫存"), t("アイロンは2台。使用中はお待ちいただくことがあります", "Two irons. You may need to wait", "다리미 2대. 사용 중이면 기다리실 수 있습니다", "熨斗两台。使用中可能需要等候", "熨斗兩臺。使用中可能需要等候")),
    r(t("返却", "Return", "반납", "归还", "歸還"), t("充電器はチェックアウト時にフロントへ", "Return chargers to the desk at checkout", "충전기는 체크아웃 때 프런트로", "充电器请在退房时交还前台", "充電器請在退房時交還櫃檯")),
  ],
  "infomii-pricing-plans": [
    r(t("ページ数", "Pages", "페이지 수", "页面数", "頁面數"), t("客室案内と朝食と採用を分けるなら3ページ", "Three pages if room guide, breakfast, and hiring are separate", "객실 안내·조식·채용을 나누면 3페이지", "客房指南、早餐和招聘分开的话是3页", "客房指南、早餐和招聘分開的話是3頁")),
    r(t("人数", "People", "인원", "人数", "人數"), t("早番と支配人の2人で更新するならチーム機能", "Two editors, morning shift and manager, need the team tools", "아침번과 지배인 2명이면 팀 기능", "早班和经理两人更新就需要团队功能", "早班和經理兩人更新就需要團隊功能")),
  ],
  "initial-setup-first-guide-page": [
    r(t("必須3項目", "Three required lines", "필수 3항목", "必填三项", "必填三項"), t("館名、フロント電話、チェックアウト時刻", "Property name, desk phone, checkout time", "시설명, 프런트 전화, 체크아웃 시각", "馆名、前台电话、退房时间", "館名、櫃檯電話、退房時間")),
    r(t("公開前の確認", "Before you publish", "공개 전 확인", "发布前确认", "釋出前確認"), t("ログインしていないスマホでQRを読む", "Read the QR on a phone that is signed out", "로그인하지 않은 스마트폰으로 QR을 읽기", "用未登录的手机读取二维码", "用未登入的手機讀取QR Code")),
  ],
  "inquiry-reduction-playbook": [
    r(t("傘", "Umbrellas", "우산", "雨伞", "雨傘"), t("1室1本。返却は玄関のカサ立て", "One per room. Return it to the stand by the door", "1실 1개. 반납은 현관 우산꽂이", "每间一把。请放回门口伞架", "每間一把。請放回門口傘架")),
    r(t("発送", "Shipping", "발송", "寄送", "寄送"), t("伝票はフロント。集荷は16時", "Forms at the desk. Pickup is at 16:00", "전표는 프런트. 집하는 16시", "运单在前台。16点揽收", "運單在櫃檯。16點攬收")),
  ],
  "large-bath-house-rules-guide": [
    r(t("入浴時間", "Bath hours", "입욕 시간", "入浴时间", "入浴時間"), t("15:00〜23:00、朝は6:00〜9:30", "15:00–23:00, and 6:00–9:30 in the morning", "15:00–23:00, 아침 6:00–9:30", "15:00–23:00，早晨6:00–9:30", "15:00–23:00，早晨6:00–9:30")),
    r(t("入れ替え", "Rotation", "교대", "轮换", "輪換"), t("奇数日は朝、男性が庭園側", "On odd dates, men use the garden side in the morning", "홀수일은 아침 남성이 정원 쪽", "奇数日早晨，男性使用庭园侧", "奇數日早晨，男性使用庭園側")),
  ],
  "line-official-vs-qr-hotel-guide": [
    r(t("LINEに書くこと", "Put in LINE", "LINE에 적을 것", "写在LINE里的", "寫在LINE裡的"), t("明日だけの変更。古いトークは流れます", "Tomorrow’s change only. Older chats scroll away", "내일만의 변경. 오래된 톡은 흘러감", "只发明天的变更。旧消息会被刷走", "只發明天的變更。舊訊息會被刷走")),
    r(t("QRに残すこと", "Keep on the QR page", "QR에 남길 것", "留在二维码页的", "留在QR Code頁的"), t("いま有効な出発時刻。ページを開けば最新", "The departure time that is valid now. Opening the page shows the latest", "지금 유효한 출발 시각. 페이지를 열면 최신", "当前有效的出发时间。打开页面就是最新", "當前有效的出發時間。開啟頁面就是最新")),
  ],
  "minpaku-qr-guest-guide": [
    r(t("ゴミ", "Trash", "쓰레기", "垃圾", "垃圾"), t("燃えるゴミは火曜と金曜の朝8時まで", "Burnable trash by 8:00 on Tuesday and Friday mornings", "타는 쓰레기는 화·금 아침 8시까지", "可燃垃圾请在周二和周五早8点前", "可燃垃圾請在週二和週五早8點前")),
    r(t("静音", "Quiet hours", "정숙", "安静", "安靜"), t("22時以降は屋外での会話をお控えください", "After 22:00, please don’t talk outside", "22시 이후 야외 대화는 삼가 주세요", "22点后请不要在室外交谈", "22點後請不要在室外交談")),
  ],
  "multilingual-qr-placement": [
    r(t("切り替え", "Switch", "전환", "切换", "切換"), t("右上の Language。ページを開き直す必要はありません", "Language at the top right. You don’t need to reload", "오른쪽 위 Language. 페이지를 다시 열 필요 없음", "右上角 Language。不必重新打开页面", "右上角 Language。不必重新開啟頁面")),
    r(t("読めないとき", "If you can’t read it", "읽기 어려우면", "看不懂时", "看不懂時"), t("内線9。言語が違ってもスタッフが対応します", "Dial 9. Staff can help in another language", "내선 9. 언어가 달라도 직원이 대응합니다", "拨分机9。语言不同也可以找员工", "撥分機9。語言不同也可以找員工")),
  ],
  "notion-google-sites-hotel-guide": [
    r(t("ゲストに出ないもの", "Hidden from guests", "게스트에게 안 보이는 것", "不给客人看的", "不給客人看的"), t("仕入れ値とスタッフの個人連絡先", "Costs and staff personal numbers", "매입가와 직원 개인 연락처", "进货价和员工私人电话", "進貨價和員工私人電話")),
    r(t("ゲストに出すもの", "Shown to guests", "게스트에게 보이는 것", "给客人看的", "給客人看的"), t("確定した営業時間と行き方だけ", "Only confirmed hours and directions", "확정된 영업시간과 길만", "只有确定的营业时间和路线", "只有確定的營業時間和路線")),
  ],
  "obon-hotel-guide-checklist": [
    r(t("代わりの時間", "A quieter time", "한산한 시간", "较空的时间", "較空的時間"), t("浴場は16時台、朝食は7時前", "The bath around 16:00, breakfast before 7:00", "욕장은 16시대, 조식은 7시 전", "浴场16点左右，早餐7点前", "浴場16點左右，早餐7點前")),
    r(t("対象日", "Dates", "대상일", "适用日期", "適用日期"), t("8月13日〜16日。前後は通常どおり", "13–16 August. Other days are as usual", "8월 13–16일. 그 전후는 평소와 같음", "8月13日至16日。前后照常", "8月13日至16日。前後照常")),
  ],
  "operations-manual-qr-standard": [
    r(t("見る人", "Who can open it", "볼 수 있는 사람", "谁能打开", "誰能開啟"), t("スタッフ用QRは事務室の内側だけに貼る", "The staff QR stays inside the office", "직원용 QR은 사무실 안쪽에만 부착", "员工二维码只贴在办公室内侧", "員工QR Code只貼在辦公室內側")),
    r(t("更新", "Updates", "수정", "更新", "更新"), t("手順が変わった週の月曜に責任者が差し替え", "The lead replaces it on Monday when steps change", "절차가 바뀐 주 월요일에 책임자가 교체", "步骤变更的那周，周一由负责人更换", "步驟變更的那週，週一由負責人更換")),
  ],
  "overnight-trouble-contact-guide": [
    r(t("客室から", "From the room", "객실에서", "从客房", "從客房"), t("内線9。外線は0のあと番号", "Extension 9. For an outside line, press 0 then the number", "내선 9. 외선은 0 다음에 번호", "分机9。外线先按0再拨号码", "分機9。外線先按0再撥號碼")),
    r(t("建物の外から", "From outside", "건물 밖에서", "从楼外", "從樓外"), t(`フロント直通：${DEFAULT_PHONE}（22時以降も対応）`, `Front desk: ${DEFAULT_PHONE} (also available after 22:00)`, `프런트 직통: ${DEFAULT_PHONE} (22시 이후에도 연결 가능)`, `前台直线：${DEFAULT_PHONE}（22点后也可拨打）`, `櫃檯專線：${DEFAULT_PHONE}（22 點後也可撥打）`)),
  ],
  "phone-inquiry-mismatch-audit": [
    r(t("抜けていた条件", "The missing condition", "빠졌던 조건", "漏掉的条件", "漏掉的條件"), t("10時は閉店。席に着けるのは9時半まで", "10:00 is closing. You can be seated until 9:30", "10시는 마감. 착석은 9시 30분까지", "10点是结束。9点半前才能入座", "10點是結束。9點半前才能入座")),
    r(t("直す場所", "Where to fix it", "고칠 곳", "要改的地方", "要改的地方"), t("電話台本とWebの両方に最終入場を書く", "Put last entry in both the phone script and the web page", "전화 대본과 웹 양쪽에 입장 마감을 적기", "电话稿和网页都写上最晚入场", "電話稿和網頁都寫上最晚入場")),
  ],
  "qr-content-landing-design": [
    r(t("Wi-Fi", "Wi-Fi", "Wi-Fi", "Wi-Fi", "Wi-Fi"), t("Stay-Guest（パスワードは客室カードに記載）", "Stay-Guest · Password on your room card", "Stay-Guest · 비밀번호는 객실 카드에 있습니다", "Stay-Guest · 密码见房卡", "Stay-Guest · 密碼見房卡")),
    r(t("チェックアウト", "Check-out", "체크아웃", "退房", "退房"), t("11時までに1階フロントへ", "By 11:00 at the 1F front desk", "11시까지 1층 프런트에서", "请于11点前到一楼前台办理", "請於11點前到一樓櫃檯辦理")),
  ],
  "repeat-guest-loyalty-messaging": [
    r(t("前回との違い", "Since your last stay", "지난 숙박과 다른 점", "和上次不同的地方", "和上次不同的地方"), t("ラウンジの開店が7時になりました", "The lounge now opens at 7:00", "라운지 개점이 7시로 바뀌었습니다", "酒廊改为7点开门", "酒廊改為7點開門")),
    r(t("そのままのもの", "Unchanged", "그대로인 것", "没有变的", "沒有變的"), t("チェックアウトは11時のままです", "Checkout is still 11:00", "체크아웃은 11시 그대로입니다", "退房仍是11点", "退房仍是11點")),
  ],
  "resort-hotel-activity-guide": [
    r(t("持ち物", "What to bring", "준비물", "携带物品", "攜帶物品"), t("濡れてもよい服装、タオル、マリンシューズ", "Clothes that can get wet, a towel, and water shoes", "젖어도 되는 옷, 타월, 마린 슈즈", "可湿的衣服、毛巾、溯溪鞋", "可溼的衣服、毛巾、溯溪鞋")),
    r(t("中止", "Cancellation", "중지", "取消", "取消"), t("波が高い日は9時にビーチハウスで判断。料金は返金", "If the waves are high, we decide at 9:00 at the beach house. The fee is refunded", "파도가 높은 날은 9시에 비치하우스에서 판단. 요금은 환불", "浪大的日子9点在海滩小屋决定。费用退还", "浪大的日子9點在海灘小屋決定。費用退還")),
  ],
  "ryokan-onsen-guide-blocks": [
    r(t("タオル", "Towels", "타월", "毛巾", "毛巾"), t("浴場にはありません。客室のタオルをお持ちください", "None at the bath. Bring the towels from your room", "욕장에는 없습니다. 객실 타월을 지참", "浴场不提供。请带客房的毛巾", "浴場不提供。請帶客房的毛巾")),
    r(t("貸切", "Private use", "전세", "包场", "包場"), t("空いていれば40分2,200円。内線7", "40 minutes for 2,200 yen when free. Extension 7", "비어 있으면 40분 2,200엔. 내선 7", "空闲时可包场40分钟2200日元。分机7", "空閒時可包場40分鐘2200日元。分機7")),
  ],
  "self-checkin-hotel-guide": [
    r(t("番号が通らないとき", "If the code fails", "번호가 안 되면", "号码无法通过时", "號碼無法通過時"), t("予約メールの6桁。ハイフンは入れません", "The 6 digits in the booking email. No hyphen", "예약 메일의 6자리. 하이픈은 넣지 않음", "预订邮件里的6位数字。不要输入连字符", "預訂郵件裡的6位數字。不要輸入連字元")),
    r(t("それでも出ないとき", "If the key still doesn’t come out", "그래도 안 나오면", "钥匙还是不出来时", "鑰匙還是不出來時"), t("画面右の通話ボタン。夜間もつながります", "The call button on the right of the screen. It works at night", "화면 오른쪽 통화 버튼. 야간에도 연결", "屏幕右侧的通话按钮。夜间也能接通", "螢幕右側的通話按鈕。夜間也能接通")),
  ],
  "staff-guide-adoption-barriers": [
    r(t("開く場所", "Where to open it", "여는 곳", "在哪里打开", "在哪裡開啟"), t("事務室の掲示。客室のQRとは別のページです", "The office notice. A different page from the room QR", "사무실 게시. 객실 QR과는 다른 페이지", "办公室告示。和客房二维码不是同一页", "辦公室告示。和客房QR Code不是同一頁")),
    r(t("朝礼で読む一行", "One line at briefing", "조회에서 읽을 한 줄", "晨会上读的一行", "晨會上讀的一行"), t("本日の変更は最終入場9:30だけ", "Today’s only change: last entry 9:30", "오늘 변경은 입장 마감 9:30뿐", "今天的变更只有最晚入场9:30", "今天的變更只有最晚入場9:30")),
  ],
  "staff-training-guide-shortcut": [
    r(t("質問の例", "A practice question", "질문 예", "练习问题", "練習問題"), t("「朝食はどこですか」と聞かれたら2階と開始時刻を答える", "If asked where breakfast is, say 2F and the start time", "「조식은 어디인가요」에는 2층과 시작 시각을 답함", "被问「早餐在哪」时，回答二楼和开始时间", "被問「早餐在哪」時，回答二樓和開始時間")),
    r(t("見ながら説明する", "Explain while showing", "보여 주며 설명", "边看边说明", "邊看邊說明"), t("ゲストと同じ画面を開き、写真の順に指でたどる", "Open the guest’s screen and follow the photos with a finger", "게스트와 같은 화면을 열고 사진 순서로 손가락으로 따라감", "打开和客人相同的画面，按照片顺序用手指走一遍", "開啟和客人相同的畫面，按照片順序用手指走一遍")),
  ],
  "summer-family-hotel-guide": [
    r(t("対象年齢", "Ages", "대상 연령", "适用年龄", "適用年齡"), t("子ども用プールは小学生まで。幼児は保護者同伴", "The children’s pool is for elementary age and under. Toddlers with a guardian", "어린이 풀은 초등학생까지. 유아는 보호자 동반", "儿童泳池至小学生。幼儿需监护人陪同", "兒童泳池至小學生。幼兒需監護人陪同")),
    r(t("持参", "Bring", "지참", "自带", "自帶"), t("水着とタオル。浮き輪の持込は不可", "Swimwear and a towel. Outside rings are not allowed", "수영복과 타월. 외부 튜브는 반입 불가", "泳衣和毛巾。不能自带泳圈", "泳衣和毛巾。不能自帶泳圈")),
  ],
  "typhoon-hotel-guest-notice": [
    r(t("代わりに使える場所", "Still open", "대신 이용", "仍可使用的地方", "仍可使用的地方"), t("室内ジムは通常どおり6:00〜22:00", "The indoor gym is open as usual, 6:00–22:00", "실내 짐은 평소처럼 6:00–22:00", "室内健身房照常6:00–22:00", "室內健身房照常6:00–22:00")),
    r(t("更新", "Next update", "다음 안내", "下次更新", "下次更新"), t("明朝8時。このページの先頭に時刻を出します", "8:00 tomorrow morning. The time will show at the top of this page", "내일 아침 8시. 이 페이지 맨 위에 시각을 표시", "明早8点。时间会显示在本页最上方", "明早8點。時間會顯示在本頁最上方")),
  ],
  "understaffed-front-guide-split": [
    r(t("受付で伝える", "Say at the desk", "접수에서 말할 것", "在前台口头说的", "在櫃檯口頭說的"), t("部屋番号とエレベーターのカードの使い方だけ", "Only the room number and how to tap the elevator card", "방 번호와 엘리베이터 카드 사용법만", "只说房号和电梯刷卡方法", "只說房號和電梯刷卡方法")),
    r(t("QRに回す", "Leave on the QR page", "QR로 돌릴 것", "放到二维码页的", "放到QR Code頁的"), t("朝食、貸出品、チェックアウトの手順", "Breakfast, loan items, and checkout steps", "조식, 대여품, 체크아웃 절차", "早餐、借用品、退房步骤", "早餐、借用品、退房步驟")),
  ],
  "unmanned-hotel-self-guide": [
    r(t("名前が違うとき", "If the name doesn’t match", "이름이 다를 때", "姓名不一致时", "姓名不一致時"), t("予約者の姓をローマ字ではなく日本語で入力", "Enter the guest’s family name in Japanese, not romaji", "예약자 성을 로마자가 아닌 일본어로 입력", "预订人的姓请用日文输入，不要用罗马字", "預訂人的姓請用日文輸入，不要用羅馬字")),
    r(t("通話", "The call button", "통화", "通话", "通話"), t("端末の右。夜も当番につながります", "On the right of the kiosk. It reaches the night attendant", "기기 오른쪽. 밤에도 당직으로 연결", "在机器右侧。夜间也会接到值班人员", "在機器右側。夜間也會接到值班人員")),
  ],
  "wifi-qr-guide-setup": [
    r(t("パスワード", "Password", "비밀번호", "密码", "密碼"), t("guest-wifi-2026。大文字小文字を区別します", "guest-wifi-2026. Case sensitive", "guest-wifi-2026. 대소문자를 구분합니다", "guest-wifi-2026。区分大小写", "guest-wifi-2026。區分大小寫")),
    r(t("フロントへのお問い合わせ", "Contact reception", "프런트 문의", "联系前台", "聯絡櫃檯"), t("客室電話から内線9へ。お部屋番号をお知らせください。", "Dial 9 from your room phone and give your room number.", "객실 전화로 내선 9번을 누르고 객실 번호를 알려 주세요.", "请用客房电话拨内线9并告知房号。", "請用客房電話撥分機 9 並告知房號。")),
  ],
};

export function extraRowsFor(slug: string): Row[] {
  return exampleExtras[slug] ? [...exampleExtras[slug]] : [];
}
