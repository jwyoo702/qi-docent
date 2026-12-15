// QI 2.0 — personalised visit (presentation page). Rule-based planning; nothing leaves the page except the narration lens sent with an AI request.
// Flow: preferences → plan → home / tour / piece → (stay 5 s by a piece) → QI notices and asks → length → story in the QI tab → recorded → next stop.
(() => {
'use strict';
const LS = ['ko', 'en', 'ja', 'zh'];
const D = {
  ko: { brand: '큐아이', edit: '취향 바꾸기', skip: '건너뛰기', back: '뒤로',
    setupT: '오늘은 어떤 이야기를\n만나고 싶으세요?', setupS: '고르신 내용에 맞춰 큐아이가 관람 여정을 짜 드려요.',
    secTopic: '관심 주제', secTopicS: '여러 개 고를 수 있어요', topics: ['예술과 미학', '왕과 권력', '일상생활', '제작 기술'],
    secTime: '관람 시간', min: m => `${m}분`, open: '자유', secDepth: '해설 길이', depth: ['쉽고 짧게', '깊이 있게'], secLang: '언어',
    plan: '나만의 여정 만들기', saveBtn: '이대로 저장', planning: '여정을 준비하고 있어요', planSub: n => `${n}점을 전시실 순서대로 골랐어요`,
    tabs: ['홈', '여정', '큐아이', '도감'],
    homeT: '오늘의 여정', left: m => `${m}분 남음`, noLimit: '시간 제한 없음', nextLbl: '다음 작품', hint: '작품 앞에 5초 머물면 큐아이가 먼저 말을 걸어요',
    hereT: n => `지금 ‘${n}’ 앞에 계세요`, hereS: '이야기를 들려드릴까요?', listen: '이야기 듣기',
    progT: '감상한 작품', all: '전체 보기', sugT: '큐아이의 제안', swap: '다른 작품 추천', allDone: '여정의 작품을 모두 감상했어요',
    shortQ: m => `남은 시간이 ${m}분이에요. 핵심 작품만 볼까요?`, shortBtn: '핵심만 보기', keep: '그대로 볼게요', shortDone: n => `남은 시간에 맞춰 ${kn(n)} 점으로 줄였어요.`,
    sugFirst: '고르신 주제에 맞춰 작품을 골랐어요. 첫 작품부터 천천히 보세요.', sugPairT: '이어서 보면 좋은 작품',
    routeT: '여정', endTour: '여정 마치기', hereTag: '지금 여기', doneTag: '감상 완료', nextTag: '다음',
    viewHere: '지금 보고 계신 유물', viewStop: i => `여정 ${i}번째 작품`, viewOff: '여정 밖 작품',
    tipT: '이렇게 감상해 보세요', cmpT: '앞서 본 작품과 이어서', labelT: '전시 설명',
    quiz: '퀴즈', puzzle: '퍼즐', ask: '질문하기', markDone: '감상 완료로 표시', add: '여정에 추가하기',
    recT: '오늘의 관람 기록', statSeen: '감상한 작품', statTime: '관람 시간', statDex: '도감에 모은 유물', unitPc: n => `${n}점`, unitMin: n => `${n}분`,
    recEmpty: '아직 감상한 작품이 없어요.', newTour: '새 여정 시작', cont: '여정 이어서 보기', rec: '추천', langT: '언어',
    planned: n => `오늘은 ${kn(n)} 점을 골랐어요. 첫 작품부터 천천히 둘러보세요.`,
    nextMsg: n => `다음 작품, ‘${n}’ 보러 가실래요?`, nextWhy: r => `여정의 다음 작품이에요. ${r}에 있어요.`,
    room: (n, r) => `${n}실 ${r}`,
    wayT: n => `‘${n}’ 가는 길`, wayNow: r => `지금 계신 곳 · ${r}`, wayDist: (d, m) => `약 ${d}m · 걸어서 ${m}분`, youHere: '현재 위치', entr: '입구', hall: '역사의 길', pre: '선사실',
    approx: '간단한 지도예요. 실제 진열 위치와 조금 다를 수 있어요.', stepsT: '가는 길', wayBig: '길 안내 크게 보기', arrived: '도착했어요', walkOn: '걸어가 볼게요', jump: '바로 이동하기 (3D 시연용)',
    arrivedNote: '도착했어요. 작품 앞에 5초 머물면 큐아이가 먼저 말을 걸어요.',
    cnT: '다음 여정', cnOf: (k, n) => `${n}점 중 ${k}번째`, cnThen: '그다음', cnGo: '길 안내 받기',
    dkQuiz: '퀴즈', dkPuz: '퍼즐', dkNext: n => `다음 · ${n}`,
    nextGo: n => `그럼 여정의 다음 작품, ‘${n}’ 보러 가 볼까요? 지금 계신 곳에서 가는 길을 지도로 알려 드릴게요.`,
    stHall: '역사의 길에서 선사·고대관 입구로 들어가세요.', stOut: '지금 계신 전시실의 가운데 통로로 나오세요.',
    stWalk: (deep, r, d) => `${deep ? '안쪽' : '입구 쪽'}으로 ${r}까지 약 ${d}m 걸어가세요.`,
    stSide: { left: '걸어가는 방향 왼쪽 진열장에 있어요.', right: '걸어가는 방향 오른쪽 진열장에 있어요.', center: '전시실 가운데 진열장에 있어요.' },
    stSame: (k, d) => `같은 전시실 안, ${{ left: '왼쪽', right: '오른쪽', center: '가운데' }[k]} 진열장이에요. 약 ${d}m 떨어져 있어요.`,
    tips: ['형태와 장식을 먼저 보세요. 가장 먼저 눈에 들어오는 선을 따라가 보면 좋아요.', '이 물건을 가졌던 사람의 지위를 짐작할 단서를 찾아보세요.', '이 물건을 쓰던 사람의 하루를 떠올려 보세요.', '표면을 가까이 보세요. 만드는 과정에서 남은 흔적이 있는지 살펴보세요.'] },
  en: { brand: 'QI', edit: 'Edit', skip: 'Skip', back: 'Back',
    setupT: 'What would you like\nto discover today?', setupS: 'QI plans your visit around what you choose.',
    secTopic: 'Interests', secTopicS: 'Choose one or more', topics: ['Art & beauty', 'Royal power', 'Daily life', 'Craft'],
    secTime: 'Visit length', min: m => `${m} min`, open: 'Open', secDepth: 'Story length', depth: ['Short & easy', 'In depth'], secLang: 'Language',
    plan: 'Plan my visit', saveBtn: 'Save', planning: 'Preparing your visit', planSub: n => `${n} pieces, in gallery order`,
    tabs: ['Home', 'Tour', 'QI', 'Dex'],
    homeT: "Today's tour", left: m => `${m} min left`, noLimit: 'No time limit', nextLbl: 'Up next', hint: 'Stay 5 seconds by a piece and QI speaks up first',
    hereT: n => `You're at ‘${n}’`, hereS: 'Shall I tell you about it?', listen: 'Hear the story',
    progT: 'Pieces explored', all: 'See all', sugT: 'QI suggests', swap: 'Suggest another', allDone: "You've seen every piece on your tour",
    shortQ: m => `${m} minutes left. Focus on the highlights?`, shortBtn: 'Highlights only', keep: 'Keep my tour', shortDone: n => `Shortened to ${n} pieces for the time left.`,
    sugFirst: 'Chosen for your interests. Start with the first piece.', sugPairT: 'Goes well together',
    routeT: 'Tour', endTour: 'End tour', hereTag: 'You are here', doneTag: 'Explored', nextTag: 'Next',
    viewHere: "In front of you now", viewStop: i => `Stop ${i} of your tour`, viewOff: 'Not on your tour',
    tipT: 'How to look at it', cmpT: 'Connects with a piece you saw', labelT: 'Museum label',
    quiz: 'Quiz', puzzle: 'Puzzle', ask: 'Ask', markDone: 'Mark as explored', add: 'Add to my tour',
    recT: "Today's visit", statSeen: 'Explored', statTime: 'Time', statDex: 'In your Dex', unitPc: n => `${n}`, unitMin: n => `${n} min`,
    recEmpty: "You haven't explored a piece yet.", newTour: 'Start a new tour', cont: 'Continue the tour', rec: 'For you', langT: 'Language',
    planned: n => `I've picked ${n} pieces for today. Start with the first one.`,
    nextMsg: n => `Next up: ‘${n}’. Shall we go?`, nextWhy: r => `It's the next stop on your tour, in the ${r}.`,
    room: (n, r) => `${n} Gallery ${r}`,
    wayT: n => `Getting to ‘${n}’`, wayNow: r => `You are in ${r}`, wayDist: (d, m) => `About ${d} m · ${m} min walk`, youHere: 'You', entr: 'Entrance', hall: 'the main hall', pre: 'Prehistory',
    approx: 'A simple map — actual case positions may differ slightly.', stepsT: 'Directions', wayBig: 'Open directions', arrived: "I'm here", walkOn: "I'll walk there", jump: 'Jump there (3D demo)',
    arrivedNote: "You're here. Stay by the piece for 5 seconds and QI will speak up.",
    cnT: 'Next on your tour', cnOf: (k, n) => `Stop ${k} of ${n}`, cnThen: 'After that', cnGo: 'Show me the way',
    dkQuiz: 'Quiz', dkPuz: 'Puzzle', dkNext: n => `Next: ${n}`,
    nextGo: n => `Then shall we head to the next piece on your tour, ‘${n}’? Here's the way from where you are.`,
    stHall: 'From the main hall, enter the Prehistory & Ancient History galleries.', stOut: 'Step out to the central aisle of this gallery.',
    stWalk: (deep, r, d) => `Walk ${deep ? 'further in' : 'back toward the entrance'} to ${r}, about ${d} m.`,
    stSide: { left: "It's in a case on your left.", right: "It's in a case on your right.", center: "It's in the case in the middle of the room." },
    stSame: (k, d) => `It's in this gallery, ${{ left: 'on your left', right: 'on your right', center: 'in the middle' }[k]} — about ${d} m away.`,
    tips: ['Look at the shape and decoration first — follow the first line that catches your eye.', 'Look for clues to the status of the person who owned it.', 'Imagine a day in the life of the person who used it.', 'Look closely at the surface for traces of how it was made.'] },
  ja: { brand: 'キューアイ', edit: '変更', skip: 'スキップ', back: '戻る',
    setupT: '今日はどんな物語に\n出会いたいですか？', setupS: '選んだ内容に合わせてキューアイが観覧コースを作ります。',
    secTopic: '興味のあるテーマ', secTopicS: '複数選べます', topics: ['美術と美', '王と権力', '暮らし', '製作技術'],
    secTime: '観覧時間', min: m => `${m}分`, open: '自由', secDepth: '解説の長さ', depth: ['短くやさしく', '詳しく'], secLang: '言語',
    plan: 'コースを作る', saveBtn: '保存', planning: 'コースを準備しています', planSub: n => `展示室の順に${n}点を選びました`,
    tabs: ['ホーム', 'コース', 'キューアイ', '図鑑'],
    homeT: '今日のコース', left: m => `残り${m}分`, noLimit: '時間制限なし', nextLbl: '次の作品', hint: '作品の前に5秒とどまると、キューアイから声をかけます',
    hereT: n => `いま「${n}」の前にいます`, hereS: 'お話ししましょうか？', listen: '解説を聞く',
    progT: '鑑賞した作品', all: 'すべて見る', sugT: 'キューアイのおすすめ', swap: '別の作品', allDone: 'コースの作品をすべて鑑賞しました',
    shortQ: m => `残り${m}分です。見どころだけにしますか？`, shortBtn: '見どころだけ', keep: 'このまま', shortDone: n => `残り時間に合わせて${n}点にしました。`,
    sugFirst: 'テーマに合わせて選びました。最初の作品からどうぞ。', sugPairT: '続けて見たい作品',
    routeT: 'コース', endTour: 'コースを終える', hereTag: 'いまここ', doneTag: '鑑賞済み', nextTag: '次',
    viewHere: 'いま見ている作品', viewStop: i => `コースの${i}番目`, viewOff: 'コース外の作品',
    tipT: 'こんなふうに見てみましょう', cmpT: '前に見た作品とつながり', labelT: '展示解説',
    quiz: 'クイズ', puzzle: 'パズル', ask: '質問する', markDone: '鑑賞済みにする', add: 'コースに追加',
    recT: '今日の観覧記録', statSeen: '鑑賞した作品', statTime: '観覧時間', statDex: '図鑑に集めた作品', unitPc: n => `${n}点`, unitMin: n => `${n}分`,
    recEmpty: 'まだ鑑賞した作品はありません。', newTour: '新しいコース', cont: 'コースを続ける', rec: 'おすすめ', langT: '言語',
    planned: n => `今日は${n}点を選びました。最初の作品からゆっくりどうぞ。`,
    nextMsg: n => `次の作品「${n}」を見に行きませんか？`, nextWhy: r => `コースの次の作品です。${r}にあります。`,
    room: (n, r) => `${n}室 ${r}`,
    wayT: n => `「${n}」への道`, wayNow: r => `現在地 · ${r}`, wayDist: (d, m) => `約${d}m · 徒歩${m}分`, youHere: '現在地', entr: '入口', hall: '歴史の道', pre: '先史室',
    approx: '簡単な地図です。実際の展示位置と少し違う場合があります。', stepsT: '道順', wayBig: '道案内を開く', arrived: '着きました', walkOn: '歩いて行きます', jump: 'すぐ移動 (3Dデモ)',
    arrivedNote: '着きました。作品の前に5秒いると、QIから話しかけます。',
    cnT: '次のコース', cnOf: (k, n) => `${n}点中${k}番目`, cnThen: 'その次', cnGo: '道案内',
    dkQuiz: 'クイズ', dkPuz: 'パズル', dkNext: n => `次・${n}`,
    nextGo: n => `では、コースの次の作品「${n}」を見に行きましょうか？今いる場所からの道を地図でご案内します。`,
    stHall: '歴史の道から先史・古代館の入口へ入ってください。', stOut: 'いまの展示室の中央通路へ出てください。',
    stWalk: (deep, r, d) => `${deep ? '奥' : '入口'}の方へ、${r}まで約${d}m歩いてください。`,
    stSide: { left: '進む方向の左側のケースにあります。', right: '進む方向の右側のケースにあります。', center: '展示室中央のケースにあります。' },
    stSame: (k, d) => `同じ展示室の${{ left: '左側', right: '右側', center: '中央' }[k]}、約${d}m先です。`,
    tips: ['まず形と装飾を見てください。最初に目に入る線をたどってみましょう。', '持ち主の身分を示す手がかりを探してみましょう。', 'これを使った人の一日を想像してみましょう。', '表面を近くで見て、製作の跡を探してみましょう。'] },
  zh: { brand: 'QI', edit: '修改', skip: '跳过', back: '返回',
    setupT: '今天想听\n什么样的故事？', setupS: 'QI会根据你的选择安排参观路线。',
    secTopic: '兴趣主题', secTopicS: '可多选', topics: ['艺术之美', '王权', '日常生活', '制作工艺'],
    secTime: '参观时间', min: m => `${m}分钟`, open: '自由', secDepth: '讲解长度', depth: ['简短易懂', '深入'], secLang: '语言',
    plan: '生成我的路线', saveBtn: '保存', planning: '正在准备路线', planSub: n => `按展厅顺序选了${n}件`,
    tabs: ['主页', '路线', 'QI', '图鉴'],
    homeT: '今日路线', left: m => `剩余${m}分钟`, noLimit: '不限时间', nextLbl: '下一件', hint: '在展品前停留5秒，QI会先跟你打招呼',
    hereT: n => `你正在“${n}”前`, hereS: '要听听它的故事吗？', listen: '听故事',
    progT: '已欣赏', all: '查看全部', sugT: 'QI的建议', swap: '换一件', allDone: '路线上的展品都看完了',
    shortQ: m => `还剩${m}分钟，只看重点展品吧？`, shortBtn: '只看重点', keep: '保持原路线', shortDone: n => `已按剩余时间缩短为${n}件。`,
    sugFirst: '按你的兴趣选好了，从第一件开始慢慢看吧。', sugPairT: '适合接着看',
    routeT: '路线', endTour: '结束路线', hereTag: '当前位置', doneTag: '已欣赏', nextTag: '下一件',
    viewHere: '你眼前的展品', viewStop: i => `路线第${i}件`, viewOff: '路线外的展品',
    tipT: '这样欣赏', cmpT: '与看过的展品相连', labelT: '展品说明',
    quiz: '测验', puzzle: '拼图', ask: '提问', markDone: '标为已欣赏', add: '加入路线',
    recT: '今日参观记录', statSeen: '已欣赏', statTime: '参观时间', statDex: '收入图鉴', unitPc: n => `${n}件`, unitMin: n => `${n}分钟`,
    recEmpty: '还没有欣赏过展品。', newTour: '新路线', cont: '继续路线', rec: '推荐', langT: '语言',
    planned: n => `今天选了${n}件，从第一件开始慢慢看吧。`,
    nextMsg: n => `去看下一件“${n}”吧？`, nextWhy: r => `这是路线的下一件，在${r}。`,
    room: (n, r) => `${n}展厅 ${r}`,
    wayT: n => `去“${n}”的路线`, wayNow: r => `当前位置 · ${r}`, wayDist: (d, m) => `约${d}米 · 步行${m}分钟`, youHere: '当前位置', entr: '入口', hall: '历史之路', pre: '史前展厅',
    approx: '简易地图，实际展柜位置可能略有不同。', stepsT: '路线', wayBig: '查看路线', arrived: '我到了', walkOn: '我走过去', jump: '直接移动（3D演示）',
    arrivedNote: '到了。在展品前停留5秒，QI会主动和你说话。',
    cnT: '下一站', cnOf: (k, n) => `共${n}件 · 第${k}件`, cnThen: '再之后', cnGo: '带我去',
    dkQuiz: '答题', dkPuz: '拼图', dkNext: n => `下一站·${n}`,
    nextGo: n => `那我们去看路线上的下一件“${n}”吧？我用地图告诉你从这里怎么走。`,
    stHall: '从历史之路进入先史·古代馆入口。', stOut: '请先走到本展厅的中央通道。',
    stWalk: (deep, r, d) => `向${deep ? '里面' : '入口方向'}走到${r}，约${d}米。`,
    stSide: { left: '在前进方向左侧的展柜里。', right: '在前进方向右侧的展柜里。', center: '在展厅中央的展柜里。' },
    stSame: (k, d) => `就在本展厅的${{ left: '左侧', right: '右侧', center: '中央' }[k]}，约${d}米。`,
    tips: ['先看形状和装饰，顺着最先吸引你的线条看下去。', '找找能反映主人身份的线索。', '想象一下使用者的一天。', '近看表面，找找制作时留下的痕迹。'] },
};
const jt = k => (D[S.set.lang] || D.en)[k] ?? D.ko[k];
// spoken Korean counts read as words ("여섯 점"), not digits — the voice model can read "6점" as "육 점" (user 2026-12-15)
function kn(n) { return ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두', '열세', '열네', '열다섯', '열여섯', '열일곱', '열여덟', '열아홉', '스무'][n] || String(n); }
// QI's own announcements. The presentation page's speak() now handles the voice itself: pre-recorded lines in QI's voice,
// otherwise it waits for QI's voice and never switches to the browser's robot voice (2026-12-15)
function say(m) { speak(m); }
const LENS = ['form, ornament and visual beauty', 'power, rank and who owned it', 'daily life and how people used it', 'materials and how it was made'];
const GROUPS = [
  'b_flower b_sheep s_glass s_earring g_yeonga b_chimi s_toou baek g_clay',
  'g_crown1 b_crownorn s_belt g_stele s_capcrown b_beads g_shoes s_shoes gogu',
  's_horseman g_stove s_boat b_cauldron g_tripod s_pottery g_sanggo s_toou b_sheep',
  'gogu b_cap g_tile s_earring b_chimi g_crown2 b_beads s_glass b_ossuary'].map(x => x.split(' ').filter(id => exhOf(id)));
const ORDER = ['gogu', 'baek', 'gaya', 'silla'];

/* ---- icons (one stroke style everywhere) ---- */
const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  home: svg('<path d="M3.5 10.5 12 3.8l8.5 6.7V20a.8.8 0 0 1-.8.8H15v-6h-6v6H4.3a.8.8 0 0 1-.8-.8z"/>', 1.9),
  route: svg('<path d="M12 21.2s-7-6-7-11.7a7 7 0 0 1 14 0c0 5.7-7 11.7-7 11.7z"/><circle cx="12" cy="9.5" r="2.6"/>', 1.9),   // map pin (user 2026-12-15)
  qi: svg('<path d="M20.5 11.2c0 4.3-3.8 7.6-8.5 7.6-1 0-2-.1-2.9-.4L4.5 20l1.2-3.6c-1.4-1.4-2.2-3.2-2.2-5.2 0-4.3 3.8-7.7 8.5-7.7s8.5 3.4 8.5 7.7z"/><path d="M8.5 11.3h.01M12 11.3h.01M15.5 11.3h.01" stroke-width="2.6"/>', 1.9),
  dex: svg('<path d="M12 6.2C10 4.8 7.4 4.2 3.5 4.6v14.2c3.9-.4 6.5.2 8.5 1.6 2-1.4 4.6-2 8.5-1.6V4.6c-3.9-.4-6.5.2-8.5 1.6zM12 6.2v14.2"/>', 1.9),
  globe: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5z"/>', 1.8),
  back: svg('<path d="M15 5l-7 7 7 7"/>'), chev: svg('<path d="m9.5 6 6 6-6 6"/>'), check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.6),
  pin: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>', 1.8),
  quiz: svg('<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"/>', 1.9),
  puzzle: svg('<path d="M9 4.5h3.2a1.8 1.8 0 1 1 3.6 0H19v3.8a1.8 1.8 0 1 1 0 3.6V15.5h-3.4a1.8 1.8 0 1 0-3.6 0H9v-3.6a1.8 1.8 0 1 1 0-3.6z" transform="translate(-2.5 2)"/>', 1.8),
  ask: svg('<path d="M20 11c0 3.9-3.6 7-8 7-.9 0-1.8-.1-2.6-.4L5 19.5l1-3.4C4.8 14.8 4 13 4 11c0-3.9 3.6-7 8-7s8 3.1 8 7z"/>', 1.9),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 2),
};

/* ---- state ---- */
const J = { topics: [0], minutes: 60, deep: false, route: [], seen: [], started: 0, ff: 0, page: 'setup', current: '', editing: false, shortAsked: false, ask: null };
const panel = document.createElement('section'); panel.id = 'journey'; panel.hidden = true;
const nav = document.createElement('nav'); nav.id = 'jnav';
const askS = document.createElement('div'); askS.className = 'sheet'; askS.id = 'jask';
const langS = document.createElement('div'); langS.className = 'sheet'; langS.id = 'jlang';
phone.append(panel, nav, askS, langS);

const cleanName = id => L(exhOf(id).name).replace(/\s*[（(][^()（）]*[)）]\s*$/, '');
const nm = id => esc(cleanName(id));
const natOf = id => exhOf(id).nation;
const natName = id => esc(t('nations')[natOf(id)] || '');
const roomOf = id => { const n = natOf(id); return ROOMNO[n] ? jt('room')(t('nations')[n] || '', ROOMNO[n]) : (t('nations')[n] || ''); };
const thumb = id => iconImg(id) || dexImg(id) || '';
const photo = id => (EXHMAP[id] ? EXH_IMG(id) : dexImg(id)) || thumb(id);
const img = (src, cls = '') => src ? `<img class="${cls}" src="${src}" alt="" draggable="false">` : `<span class="${cls}"></span>`;
// museum photos come in every shape and backdrop: fill the frame with a soft blurred copy, the whole photo sharp on top (user 2026-12-15: size didn't fit)
const pic = src => src ? img(src, 'jpic-bg') + img(src, 'jpic') : '';
const av = (cls = '') => `<span class="qiav ${cls}">${QI_SVG}</span>`;
const used = () => Math.floor((Date.now() - J.started) / 60000) + J.ff;
const remain = () => Math.max(0, J.minutes - used());
const left = () => J.route.filter(x => !J.seen.includes(x));
const subject = id => J.topics.find(i => GROUPS[i].includes(id)) ?? J.topics[0];
const roomRank = id => { const k = ORDER.indexOf(natOf(id)); return k < 0 ? 9 : k; };
const byRoom = ids => ids.map((id, i) => [id, i]).sort((a, b) => roomRank(a[0]) - roomRank(b[0]) || a[1] - b[1]).map(x => x[0]);
const pool = () => { const out = []; for (let j = 0; j < 9; j++) J.topics.forEach(i => { const id = GROUPS[i][j]; if (id && !out.includes(id)) out.push(id); }); GROUPS.flat().forEach(id => { if (!out.includes(id)) out.push(id); }); return out; };
const capFor = () => J.minutes ? Math.max(1, Math.floor(remain() / 8)) : Infinity;   // about 8 minutes a piece
const needShort = () => !!(J.minutes && J.started && !J.keep && left().length > capFor());
const here = () => (typeof SIM !== 'undefined' && SIM.here) || null;
const timeTxt = () => J.minutes ? jt('left')(remain()) : jt('noLimit');
const topicTxt = () => J.topics.map(i => jt('topics')[i]).join(' · ');
const B = (act, html, cls = '', extra = '') => `<button type="button" data-act="${act}" class="${cls}" ${extra}>${html}</button>`;

/* ---- way-finding (user 2026-12-15): no dots on the museum floor — a simple map in the app, from where the visitor is.
   Same layout as the 3D gallery (world.js): one wing, rooms in a row along a central aisle (x = 20 m), entered from the main hall. */
const POS = { g_crown1: [8.4, -38], g_crown2: [8.4, -44], g_shoes: [8.4, -50], g_tile: [8.4, -56], g_stove: [31.6, -46], g_sanggo: [31.6, -52], g_yeonga: [31.6, -58], g_clay: [31.6, -62], g_tripod: [14.5, -48], g_stele: [24, -57],
  b_crownorn: [8.4, -77], b_cap: [8.4, -82], b_beads: [8.4, -87], b_flower: [8.4, -92], b_cauldron: [31.6, -80], b_sheep: [31.6, -85], b_ossuary: [15.5, -76], b_chimi: [24, -90],
  s_earring: [13, -128], s_belt: [13, -135], s_glass: [13, -142], s_capcrown: [27, -118], s_shoes: [27, -125], s_horseman: [27, -132], s_boat: [27, -139], s_toou: [27, -146], s_pottery: [20, -151.5],
  gogu: [27, -40], baek: [13, -70], absent: [27, -72], gaya: [27, -104], silla: [14, -120] };   // [x, z] in metres (from world.js)
const RM = [{ no: '101–104', z0: -12, z1: -32 }, { no: '105', key: 'gogu', z0: -32, z1: -64 }, { no: '106', key: 'baek', z0: -64, z1: -96 }, { no: '107', key: 'gaya', z0: -96, z1: -112 }, { no: '108–110', key: 'silla', z0: -112, z1: -152 }];
const W3 = () => !!(window.WORLD_API && WORLD_API.debug);
function posOf(id) {
  try { if (W3()) { const d = WORLD_API.debug(), it = d.ITEMS.find(i => i.id === id); if (it) return [it.x, it.z]; if (d.STN[id]) return [d.STN[id].x, d.STN[id].z]; } } catch (e) {}
  return POS[id] || null;
}
function herePos() {   // 3D: where the visitor really is; presentation: the piece they are standing by (or last met)
  try { if (W3()) { const P = WORLD_API.debug().P; return [P.x, P.z]; } } catch (e) {}
  const id = here() || (J.ask && J.ask.id) || J.current || J.seen.at(-1); return (id && POS[id]) || [0, -4];
}
const roomAt = z => z > -12 ? null : RM.find(r => z <= r.z0 && z > r.z1) || RM[RM.length - 1];
const roomName = r => !r ? jt('hall') : r.key ? jt('room')(t('nations')[r.key] || '', r.no) : jt('pre') + ' ' + r.no;
function wayOf(to) {
  const a = herePos(), b = posOf(to); if (!b) return null;
  const same = a[1] <= -12 && roomAt(a[1]) === roomAt(b[1]);   // same room: walk straight over, no detour via the aisle
  const pts = [a]; if (!same) { if (a[1] > -12) pts.push([a[0], -17], [8, -17]); pts.push([20, Math.min(a[1], -17)], [20, b[1]]); } pts.push(b);
  const P = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > .3);
  let d = 0; for (let i = 1; i < P.length; i++) d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  const ra = roomAt(a[1]), rb = roomAt(b[1]), deep = b[1] < a[1];
  let side = b[0] < 17 ? 'left' : b[0] > 23 ? 'right' : 'center'; if (!deep && side !== 'center') side = side === 'left' ? 'right' : 'left';   // left/right as you walk
  const steps = []; const dm = Math.max(1, Math.round(d));
  if (!ra) steps.push(jt('stHall'));
  if (ra && ra === rb) steps.push(jt('stSame')(side, dm));
  else { if (ra && Math.abs(a[0] - 20) > 3) steps.push(jt('stOut')); steps.push(jt('stWalk')(deep, roomName(rb), dm)); steps.push(jt('stSide')[side]); }
  return { a, b, P, d: dm, min: Math.max(1, Math.round(d / 50)), from: roomName(ra), rb, steps, near: Math.hypot(a[0] - b[0], a[1] - b[1]) < 4.5 };
}
function mapSvg(w, to) {   // the wing seen from above, entrance on the left; walking in = left → right, your left hand = up
  const X = z => (14 + (-10 - z) / 142 * 292).toFixed(1), Y = x => (34 + (Math.max(7, Math.min(33, x)) - 8) / 24 * 92).toFixed(1);
  const top = Y(8), bot = Y(32), mid1 = Y(16), mid2 = Y(24);
  let g = `<rect x="${X(-12)}" y="${top}" width="${(X(-152) - X(-12)).toFixed(1)}" height="${(bot - top).toFixed(1)}" rx="6" fill="#F2F4F6"/>`;
  RM.forEach(r => { if (w.rb === r) g += `<rect x="${X(r.z0)}" y="${top}" width="${(X(r.z1) - X(r.z0)).toFixed(1)}" height="${(bot - top).toFixed(1)}" fill="#E8F3FF"/>`; });
  RM.slice(1).forEach(r => { g += `<path d="M${X(r.z0)} ${top}V${mid1}M${X(r.z0)} ${mid2}V${bot}" stroke="#D1D6DB" stroke-width="1.5"/>`; });   // dividers with a doorway in the middle
  g += `<path d="M${X(-22)} ${top}H${X(-152)}V${bot}H${X(-12)}V${top}" fill="none" stroke="#B0B8C1" stroke-width="1.8" stroke-linejoin="round"/>`;   // walls (gap = entrance from the main hall)
  g += `<text x="${((+X(-12) + +X(-22)) / 2).toFixed(1)}" y="${(top - 8).toFixed(1)}" class="jw-entr">${esc(jt('entr'))}</text>`;
  RM.forEach(r => { const cx = ((+X(r.z0) + +X(r.z1)) / 2).toFixed(1), on = w.rb === r; g += `<text x="${cx}" y="${(+top + 15).toFixed(1)}" class="jw-room${on ? ' on' : ''}">${esc(r.no)}</text>`; if (r.key) g += `<text x="${cx}" y="${(+top + 28).toFixed(1)}" class="jw-room sub${on ? ' on' : ''}">${esc(t('nations')[r.key] || '')}</text>`; });
  const pt = p => p[1] > -12 ? [X(-17), (+top - 14).toFixed(1)] : [X(p[1]), Y(p[0])];
  const line = w.P.map(pt).map(q => q.join(',')).join(' ');
  g += `<polyline points="${line}" fill="none" stroke="#3182F6" stroke-opacity=".22" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><polyline class="jw-route" points="${line}" fill="none" stroke="#3182F6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 6"/>`;
  const [bx, by] = pt(w.b), [ax, ay] = pt(w.a);
  g += `<g transform="translate(${bx} ${by})"><path d="M0 0c-5-6-9-10-9-15a9 9 0 0 1 18 0c0 5-4 9-9 15z" fill="#F04452" stroke="#fff" stroke-width="2"/><circle cx="0" cy="-15" r="3.4" fill="#fff"/></g>`;
  g += `<circle class="jw-pulse" cx="${ax}" cy="${ay}" r="7" fill="#3182F6" opacity=".35"/><circle cx="${ax}" cy="${ay}" r="6.5" fill="#3182F6" stroke="#fff" stroke-width="2.5"/>`;
  return `<svg viewBox="0 0 320 150" role="img" aria-label="${esc(jt('wayT')(cleanName(to)))}">${g}</svg>`;
}
const legend = to => `<div class="jw-leg"><span><i class="me"></i>${esc(jt('youHere'))}</span><span><i class="pin"></i>${nm(to)}</span></div>`;
function pageWay() {
  const to = J.wayTo, w = exhOf(to) && wayOf(to); if (!w) { J.page = 'home'; return pageHome(); }
  const body = `<h1 class="jh1 jway-t">${esc(jt('wayT')(cleanName(to)))}</h1><p class="jmeta jway-meta">${esc(w.near ? jt('arrivedNote') : jt('wayNow')(w.from) + ' · ' + jt('wayDist')(w.d, w.min))}</p>
    <div class="jcard jway"><div class="jway-map">${mapSvg(w, to)}</div>${legend(to)}</div>
    <div class="jcard jsteps"><h3>${esc(jt('stepsT'))}</h3><ol class="jway-steps">${w.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="jway-note">${esc(jt('approx'))}</p></div>
    <button type="button" class="jcard jway-obj" data-act="view:${to}">${img(thumb(to), 'jth')}<span class="jrow-tx"><small>${esc(roomOf(to))}</small><b>${nm(to)}</b></span><span class="jchev">${IC.chev}</span></button>`;
  const foot = W3() ? B('wayback', esc(jt('walkOn')), 'jcta') + B('wayjump', esc(jt('jump')), 'jtextbtn') : B('wayhere', esc(jt('arrived')), 'jcta') + B('wayback', esc(jt('walkOn')), 'jtextbtn');
  return { head: `<header class="jbar">${B('wayback', IC.back, 'jib', `aria-label="${esc(jt('back'))}"`)}<span class="jsp"></span></header>`, body, foot };
}
function openWay(to) {
  if (!exhOf(to)) return; if (!J.started) plan(true);
  if (J.page !== 'way') J.wayBack = panel.hidden ? 'chat' : J.page;
  J.wayTo = to; closeSheets(); hidePush(); J.page = 'way'; panel.hidden = false; setView('agent'); render();
}
function wayBack() { const b = J.wayBack; J.wayTo = null; if (b === 'chat') { J.page = 'home'; panel.hidden = true; setView('agent'); syncNav(); } else go(b && b !== 'way' ? b : 'home'); }
setInterval(() => {   // 3D: the blue dot follows the visitor while the map is open
  if (!W3() || panel.hidden || J.page !== 'way' || !J.wayTo) return; const w = wayOf(J.wayTo); if (!w) return;
  const m = panel.querySelector('.jway-map'), meta = panel.querySelector('.jway-meta'), st = panel.querySelector('.jway-steps');
  if (m) m.innerHTML = mapSvg(w, J.wayTo); if (meta) meta.textContent = w.near ? jt('arrivedNote') : jt('wayNow')(w.from) + ' · ' + jt('wayDist')(w.d, w.min);
  if (st) st.innerHTML = w.steps.map(x => `<li>${esc(x)}</li>`).join('');
}, 700);
function wayCard(to) {   // the same map, small, inside the conversation
  const w = wayOf(to); if (!w) return; const c = mk('div', 'tcard card-way');
  c.innerHTML = `<div class="cw-hd">${img(thumb(to), 'cw-th')}<span><small>${esc(jt('nextLbl'))} · ${esc(roomOf(to))}</small><b>${nm(to)}</b></span></div><div class="jway-map">${mapSvg(w, to)}</div><p class="cw-dist">${esc(jt('wayDist')(w.d, w.min))}</p>`;
  const b = mk('button', 'b48 primary cw-btn'); b.textContent = jt('wayBig'); b.onclick = e => { e.stopPropagation(); unlockAudio(); openWay(to); }; c.appendChild(b); put(c);
}
/* ---- "No thanks" should not end the visit: QI suggests the next piece and shows the way (user 2026-12-15) ---- */
function afterNo(id, said) {
  const nx = J.started ? left().find(x => x !== id) : null; if (!nx) return false;
  const m2 = jt('nextGo')(cleanName(nx)); addMsg('qa', m2); wayCard(nx); speak(said, () => speak(m2)); return true;
}
/* ---- after a piece is done (Dex card), the chat shows the next tour stop at a glance (user 2026-12-15) ---- */
function nextCard(from) {
  if (!J.started) return false; const rest = left().filter(x => x !== from), nx = rest[0]; if (!nx) return false;
  document.querySelectorAll('#msgs .card-next').forEach(x => x.remove());   // only the latest one stays: it is a signpost, not history
  const w = wayOf(nx), k = J.route.indexOf(nx) + 1, then = rest.slice(1, 3), c = mk('div', 'tcard card-next'); c.dataset.next = nx;
  c.innerHTML = `<div class="cn-top"><em class="jtag">${esc(jt('cnT'))}</em><small>${esc(jt('cnOf')(k, J.route.length))}</small></div>`
    + `<div class="cn-main"><span class="cn-im jframe">${pic(photo(nx))}</span><span class="cn-bd"><small>${esc(roomOf(nx))}</small><b>${nm(nx)}</b>${w ? `<span class="cn-dist">${esc(w.near ? jt('arrived') : jt('wayDist')(w.d, w.min))}</span>` : ''}</span></div>`
    + (then.length ? `<div class="cn-then"><small>${esc(jt('cnThen'))}</small>${then.map(x => `<span>${img(thumb(x), 'cn-th')}<i>${nm(x)}</i></span>`).join('')}</div>` : '');
  const row = mk('div', 'cn-acts'), btn = (label, cls, fn) => { const b = mk('button', 'b48 ' + cls); b.textContent = label; b.onclick = e => { e.stopPropagation(); unlockAudio(); fn(); }; row.appendChild(b); };
  btn(jt('cnGo'), 'primary', () => openWay(nx));
  if (W3()) btn(jt('jump'), 'weak', () => { try { WORLD_API.goTo(nx); } catch (x) {} });
  else btn(jt('arrived'), 'weak', () => simGo(nx));   // presentation: arriving = standing by the piece
  c.appendChild(row); put(c); return true;
}
window.journeyNextCard = nextCard;
/* ---- quick-action dock above the chat input: quiz / puzzle for the piece in front of you + the next tour stop, always one tap away
   (user 2026-12-15: "as the chat grows I have to scroll back up to find the next stop, quiz and puzzle") ---- */
const DOCK = mk('div'); DOCK.id = 'qdock'; DOCK.hidden = true; $('#askform').before(DOCK);
const DKI = { quiz: svg('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6"/><path d="M12 17.2h.01"/>', 2), puz: svg('<path d="M10 4h4v2.5a1.5 1.5 0 0 0 3 0V4h3v6h-2.5a1.5 1.5 0 0 0 0 3H20v7h-6v-2.5a1.5 1.5 0 0 0-3 0V20H4v-7h2.5a1.5 1.5 0 0 0 0-3H4V4z"/>', 1.8) };
function dockItems() {
  if (!J.started || !panel.hidden || phone.dataset.view !== 'agent' || $('#onb.on')) return [];
  const id = typeof curId === 'function' ? curId() : null, out = [];
  const busy = (S.quiz && !S.quiz.done && S.quiz.card && S.quiz.card.isConnected) || (S.puz && !S.puz.over && S.puz.card && S.puz.card.isConnected);   // a quiz/puzzle is on screen right now
  const wait = k => DOCK.wait && DOCK.wait.k === k + id && Date.now() - DOCK.wait.t < 20000;   // tapped, the quiz is still being written
  if (id && exhOf(id) && isDexId(id) && !busy) { if (!pcs(id).quiz && !wait('quiz')) out.push(['quiz', id]); if (!pcs(id).puz && !wait('puz')) out.push(['puz', id]); }
  const nx = left().find(x => x !== id); if (nx) out.push(['next', nx, id]);
  return out;
}
function drawDock() {
  const items = dockItems(), key = JSON.stringify(items) + S.set.lang; if (key === DOCK.dataset.k) return; DOCK.dataset.k = key; DOCK.hidden = !items.length; phone.classList.toggle('dock-on', !!items.length);
  DOCK.innerHTML = items.map(([k, x]) => k === 'next' ? `<button type="button" class="dk dk-next" data-dk="next">${img(thumb(x), 'dk-th')}<span>${esc(jt('dkNext')(cleanName(x)))}</span></button>`
    : `<button type="button" class="dk" data-dk="${k}">${DKI[k]}<span>${esc(jt(k === 'quiz' ? 'dkQuiz' : 'dkPuz'))}</span></button>`).join('');
}
DOCK.addEventListener('click', e => {
  const b = e.target.closest('[data-dk]'); if (!b) return; e.stopPropagation(); unlockAudio(); const it = dockItems().find(([k]) => k === b.dataset.dk); if (!it) return;
  document.querySelectorAll('#msgs .chips').forEach(r => r.remove());   // the same choices sitting further up are now stale
  if (it[0] !== 'next') DOCK.wait = { k: it[0] + it[1], t: Date.now() };
  if (it[0] === 'quiz') startQuiz(it[1]); else if (it[0] === 'puz') startPuzzle(it[1]); else nextCard(it[2]);
  DOCK.dataset.k = ''; drawDock(); const m = $('#msgs'); requestAnimationFrame(() => { m.scrollTop = m.scrollHeight; });
});
setInterval(drawDock, 400);
window.journeyAfterNo = afterNo;
window.journeyWay = openWay;
/* ---- the phone gives a small visible buzz when QI speaks up (user 2026-12-15) ---- */
function buzz() { phone.classList.remove('jbuzz'); void phone.offsetWidth; phone.classList.add('jbuzz'); clearTimeout(buzz.t); buzz.t = setTimeout(() => phone.classList.remove('jbuzz'), 900); }

/* ---- narration lens + viewing tip (used by present.html) ---- */
window.qiLensFor = id => J.started && exhOf(id) ? `(Visitor's interest: ${LENS[subject(id)]}.) `   /* story length is chosen per piece (user 2026-12-15) */ : '';
window.journeyTip = id => J.started && exhOf(id) ? jt('tips')[subject(id)] : '';

/* ---- quiet everything that is talking (a new action begins) ---- */
function hush() { S.introTok = (S.introTok || 0) + 1; S.intro = false; S.greetPending = null; vizHalt(); stopSpeak(); hidePush(); }

/* ---- pages ---- */
function header(kind) {
  if (kind === 'brand') return `<header class="jbar">${av('jbrand-av')}<b class="jbrand">${esc(jt('brand'))}</b><span class="jsp"></span>${B('lang', IC.globe, 'jib', `aria-label="${esc(jt('langT'))}"`)}${B('settings', $('#btn-settings')?.innerHTML || '', 'jib', 'aria-label="settings"')}</header>`;
  if (kind === 'back') return `<header class="jbar">${B('back', IC.back, 'jib', `aria-label="${esc(jt('back'))}"`)}<span class="jsp"></span></header>`;
  if (kind === 'setup') return `<header class="jbar">${J.editing ? B('home', IC.back, 'jib', `aria-label="${esc(jt('back'))}"`) : ''}<span class="jsp"></span>${J.editing ? '' : B('quick', esc(jt('skip')), 'jtxt')}</header>`;
  return '<header class="jbar"></header>';
}
function pageSetup() {
  const ch = (act, inner, on, cls = '') => B(act, inner, 'jchoice ' + cls, `aria-pressed="${on}"`);
  const topics = jt('topics').map((n, i) => ch('topic:' + i, img(thumb(GROUPS[i][0])) + `<span>${esc(n)}</span>`, J.topics.includes(i), 'jtopic')).join('');
  const times = [30, 60, 90, 0].map(m => ch('time:' + m, esc(m ? jt('min')(m) : jt('open')), J.minutes === m)).join('');
  const langs = ['한국어', 'English', '日本語', '中文'].map((n, i) => ch('setlang:' + LS[i], n, S.set.lang === LS[i])).join('');
  return { head: header('setup'), body: `<h1 class="jh1">${esc(jt('setupT'))}</h1><p class="jlede">${esc(jt('setupS'))}</p>
    <section class="jsec"><h3>${esc(jt('secTopic'))}<small>${esc(jt('secTopicS'))}</small></h3><div class="jgrid">${topics}</div></section>
    <section class="jsec"><h3>${esc(jt('secTime'))}</h3><div class="jseg">${times}</div></section>
    <section class="jsec"><h3>${esc(jt('secLang'))}</h3><div class="jseg">${langs}</div></section>`,
    foot: B(J.editing ? 'save' : 'plan', esc(jt(J.editing ? 'saveBtn' : 'plan')), 'jcta') };
}
function pagePlan() {
  return { head: header(''), body: `<div class="jplan">${av('jplan-av')}<h2>${esc(jt('planning'))}</h2><p>${esc(topicTxt())}</p><div class="jplan-strip">${J.route.map((id, i) => `<i style="--i:${i}">${img(thumb(id))}</i>`).join('')}</div><small>${esc(jt('planSub')(J.route.length))}</small></div>` };
}
function stopRow(id, i) {   // one step of the tour, as a timeline node
  const done = J.seen.includes(id), next = !done && left()[0] === id, at = here() === id;
  const node = done ? `<i class="jn done">${IC.check}</i>` : `<i class="jn${next ? ' next' : ''}">${i + 1}</i>`;
  const tag = at ? `<em class="jtag here">${esc(jt('hereTag'))}</em>` : next ? `<em class="jtag">${esc(jt('nextTag'))}</em>` : '';
  return B('view:' + id, `${node}${img(thumb(id), 'jth')}<span class="jrow-tx"><small>${esc(roomOf(id))}</small><b>${nm(id)}</b></span>${tag}<span class="jchev">${IC.chev}</span>`, 'jrow' + (done ? ' is-done' : '') + (next ? ' is-next' : ''));
}
function sugCard(up) {
  if (needShort()) return `<div class="jcard jsug warn"><div class="jsug-hd">${av('jsug-av')}<b>${esc(jt('sugT'))}</b></div><p>${esc(jt('shortQ')(remain()))}</p><div class="jrow2">${B('keep', esc(jt('keep')), 'jbtn weak')}${B('short', esc(jt('shortBtn')), 'jbtn soft')}</div></div>`;
  const last = J.seen.at(-1), why = last && up ? relWhy(last, up) : null;
  const body = why ? `<div class="jpair">${img(thumb(last))}<span class="jpair-ar">${IC.arrow}</span>${img(thumb(up))}</div><p>${esc(L(why))}</p>`
    : `<p>${esc(J.seen.length || !up ? jt('tips')[subject(up || J.route[0])] : jt('sugFirst'))}</p>`;
  return `<div class="jcard jsug"><div class="jsug-hd">${av('jsug-av')}<b>${esc(why ? jt('sugPairT') : jt('sugT'))}</b></div>${body}${up ? B('swap', esc(jt('swap')), 'jbtn soft full') : ''}</div>`;
}
function pageHome() {
  const up = left()[0], h = here(), total = J.route.length;
  let body = `<div class="jhead"><h1 class="jh1">${esc(jt('homeT'))}</h1><p class="jmeta">${esc(topicTxt())} · <span class="jtime">${esc(timeTxt())}</span>${B('edit', esc(jt('edit')), 'jlink sm')}</p></div>`;
  if (needShort()) body += sugCard(up);   // running out of time: QI's re-plan comes first
  if (h && !J.seen.includes(h)) body += `<div class="jcard jhere">${av('jhere-av')}<span class="jhere-tx"><b>${esc(jt('hereT')(cleanName(h)))}</b><small>${esc(jt('hereS'))}</small></span>${B('listen:' + h, esc(jt('listen')), 'jbtn primary sm')}</div>`;
  if (up) body += `<button type="button" class="jcard jnext" data-act="view:${up}"><span class="jnext-im jframe">${pic(photo(up))}</span><span class="jnext-bd"><span class="jnext-top"><em class="jtag">${esc(jt('nextLbl'))}</em><small>${J.route.indexOf(up) + 1} / ${total}</small></span><b>${nm(up)}</b><span class="jloc">${IC.pin}${esc(roomOf(up))}</span></span><span class="jnext-hint">${ICON_VIB}${esc(jt('hint'))}</span></button>`;
  else body += `<div class="jcard jalldone">${av('jsug-av')}<b>${esc(jt('allDone'))}</b>${B('record', esc(jt('recT')), 'jbtn soft full')}</div>`;
  body += `<div class="jcard jprog"><div class="jprog-hd"><b>${esc(jt('progT'))} <span>${J.seen.length} / ${total}</span></b>${B('route', esc(jt('all')) + IC.chev, 'jlink')}</div><div class="jstrip">${J.route.map(id => `<button type="button" data-act="view:${id}" class="${J.seen.includes(id) ? 'done' : id === up ? 'next' : ''}">${img(thumb(id))}${J.seen.includes(id) ? `<i>${IC.check}</i>` : ''}</button>`).join('')}</div></div>`;
  if (!needShort()) body += sugCard(up);
  return { head: header('brand'), body, nav: true };
}
function pageRoute() {
  const total = J.route.length, pct = total ? Math.round(J.seen.length / total * 100) : 0;
  const body = `<div class="jhead"><h1 class="jh1">${esc(jt('routeT'))}</h1><p class="jmeta">${esc(topicTxt())} · <span class="jtime">${esc(timeTxt())}</span></p></div>
    <div class="jcard jprog"><div class="jprog-hd"><b>${esc(jt('progT'))} <span>${J.seen.length} / ${total}</span></b></div><div class="jbar-p"><i style="width:${pct}%"></i></div></div>
    <div class="jcard jlist">${J.route.map(stopRow).join('')}</div>${B('record', esc(jt('endTour')), 'jtextbtn')}`;
  return { head: header('brand'), body, nav: true };
}
function pageView() {
  const id = J.current, obj = exhOf(id); if (!obj) { J.page = 'home'; return pageHome(); }
  const inRoute = J.route.includes(id), done = J.seen.includes(id), at = here() === id;
  const st = at ? `<em class="jtag here">${esc(jt('viewHere'))}</em>` : done ? `<em class="jtag done">${IC.check}${esc(jt('doneTag'))}</em>` : inRoute ? `<em class="jtag">${esc(jt('viewStop')(J.route.indexOf(id) + 1))}</em>` : `<em class="jtag gray">${esc(jt('viewOff'))}</em>`;
  const last = J.seen.filter(x => x !== id).at(-1), why = last ? relWhy(last, id) : null;
  let body = `<div class="jphoto jframe">${pic(photo(id))}</div><div class="jtags">${st}<span class="jloc">${IC.pin}${esc(roomOf(id))}</span></div><h1 class="jh1 jtitle">${nm(id)}</h1>
    <div class="jtip">${av('jtip-av')}<span><b>${esc(jt('tipT'))}</b><p>${esc(jt('tips')[subject(id)])}</p></span></div>`;
  if (why) body += `<div class="jtip cmp"><span class="jpair">${img(thumb(last))}<span class="jpair-ar">${IC.arrow}</span>${img(thumb(id))}</span><span><b>${esc(jt('cmpT'))}</b><p>${esc(L(why))}</p></span></div>`;
  body += `<section class="jlabel"><h3>${esc(jt('labelT'))}</h3><p>${esc(L(obj.note))}</p></section>
    <div class="jacts">${B('quiz', IC.quiz + esc(jt('quiz')), 'jact')}${B('puzzle', IC.puzzle + esc(jt('puzzle')), 'jact')}${B('ask', IC.ask + esc(jt('ask')), 'jact')}</div>`;
  const sub = !inRoute ? B('add', esc(jt('add')), 'jtextbtn') : !done ? B('done', esc(jt('markDone')), 'jtextbtn') : '';
  return { head: header('back'), body, foot: B('listen:' + id, esc(jt('listen')), 'jcta') + sub };
}
function pageRecord() {
  const dex = J.seen.filter(x => dexGot(x)).length, mins = Math.max(1, used());
  const body = `<h1 class="jh1">${esc(jt('recT'))}</h1><p class="jmeta">${esc(topicTxt())}</p>
    <div class="jcard jstats"><span><small>${esc(jt('statSeen'))}</small><b>${esc(jt('unitPc')(J.seen.length))}</b></span><span><small>${esc(jt('statTime'))}</small><b>${esc(jt('unitMin')(mins))}</b></span><span><small>${esc(jt('statDex'))}</small><b>${esc(jt('unitPc')(dex))}</b></span></div>
    ${J.seen.length ? `<div class="jcard jlist">${J.seen.map((id, i) => stopRow(id, i)).join('')}</div>` : `<p class="jempty">${esc(jt('recEmpty'))}</p>`}`;
  return { head: header('back'), body, foot: B('new', esc(jt('newTour')), left().length ? 'jcta weak' : 'jcta') + (left().length ? B('home', esc(jt('cont')), 'jtextbtn') : '') };
}
function render() {
  const P = { setup: pageSetup, plan: pagePlan, home: pageHome, route: pageRoute, view: pageView, record: pageRecord, way: pageWay }[J.page] || pageHome;
  const r = P(), keep = panel.dataset.page === J.page ? panel.querySelector('.jmain')?.scrollTop || 0 : 0;
  panel.dataset.page = J.page; panel.classList.toggle('has-nav', !!r.nav);
  panel.innerHTML = r.head + `<main class="jmain">${r.body}</main>` + (r.foot ? `<footer class="jfoot">${r.foot}</footer>` : '');
  panel.querySelector('.jmain').scrollTop = keep; syncNav();
}
function go(page, id) { if (id) J.current = id; if ((page === 'view' || page === 'record') && J.page !== page && J.page !== 'view' && J.page !== 'record') J.prev = J.page; J.page = page; panel.hidden = false; setView('agent'); render(); }
function openTab(tab) {
  if (tab === 'home' || tab === 'route') return go(tab);
  if (tab === 'qi') { panel.hidden = true; setView('agent'); syncNav(); return; }
  if (tab === 'dex') { panel.hidden = true; openDex(); syncNav(); }
}

/* ---- bottom tabs: visible on the journey home/tour, the QI chat and the Dex once a tour exists ---- */
function syncNav() {
  const v = phone.dataset.view, onPanel = !panel.hidden;
  const tab = v === 'dex' ? 'dex' : v === 'agent' ? (onPanel ? (J.page === 'route' ? 'route' : J.page === 'home' ? 'home' : '') : 'qi') : '';
  const show = !!J.started && !$('#onb.on') && (onPanel ? panel.classList.contains('has-nav') : (v === 'agent' || v === 'dex'));
  phone.classList.toggle('jon', !!J.started); phone.classList.toggle('jnav-on', show);
  nav.innerHTML = ['home', 'route', 'qi', 'dex'].map((k, i) => `<button type="button" data-tab="${k}" class="${tab === k ? 'on' : ''}">${IC[k]}<span>${esc(jt('tabs')[i])}</span></button>`).join('');
}
new MutationObserver(syncNav).observe(phone, { attributes: true, attributeFilter: ['data-view'] });
nav.onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; unlockAudio(); closeSheets(); openTab(b.dataset.tab); };

/* ---- planning ---- */
function build() {
  const picks = pool().filter(x => !J.seen.includes(x)).slice(0, J.minutes ? J.minutes / 10 : 7);
  J.route = J.seen.concat(byRoom(picks)); J.started = Date.now(); J.ff = 0; J.shortAsked = false; J.keep = false;
}
function plan(quiet) {
  build(); if (quiet) return go('home');
  go('plan'); setTimeout(() => { if (J.page !== 'plan') return; go('home'); say(jt('planned')(J.route.length)); }, 1500);
}

/* ---- QI notices the visitor staying by a piece: ask → length → story (in the QI tab) ---- */
function askSheet(id, step) {
  const inRoute = J.route.includes(id), pref = S.lenPref || '';   // last choice is softly highlighted; no default (the preferences no longer ask)
  const obj = `<div class="ja-obj">${img(thumb(id))}<span><small>${esc(roomOf(id))}</small><b>${nm(id)}</b></span><em class="jtag${inRoute ? '' : ' gray'}">${esc(inRoute ? jt('viewStop')(J.route.indexOf(id) + 1) : jt('viewOff'))}</em></div>`;
  if (step === 'ask') askS.innerHTML = `<div class="grab"></div><div class="ja-lead">${ICON_VIB}<span>${esc(t('nearLead'))}</span></div>${obj}<h3>${esc(t('qNear'))}</h3><div class="jrow2">${B('ja-no', esc(t('noN')), 'jbtn weak lg')}${B('ja-yes', esc(t('yesN')), 'jbtn primary lg')}</div>`;
  else askS.innerHTML = `<div class="grab"></div>${obj}<h3>${esc(t('lenQ'))}</h3><div class="ja-lens">${[['short', 'lenShort', 'lenShortSub', ICON_BOLT], ['long', 'lenLong', 'lenLongSub', ICON_BOOK]].map(([k, a, b, ic]) =>
    B('ja-len:' + k, `<i>${ic}</i><span><b>${esc(t(a))}</b><small>${esc(t(b))}</small></span>${ICON_CHEV}`, 'ja-len' + (k === pref ? ' pref' : ''))).join('')}</div>`;
  J.ask = { id, step }; openSheet('jask');
}
function meet(id) {   // simulator / way-finding: the visitor has stayed by `id` for 5 s
  if (!exhOf(id)) return;
  if (!J.started) { plan(true); }
  J.current = id; buzz();
  if (panel.hidden && phone.dataset.view === 'agent') { qiIntroduce(id); return; }   // already talking with QI: ask inside the conversation, exactly like QI 1.0
  if (phone.dataset.view !== 'agent') { closeSheets(); setView('agent'); }
  hush(); closeSheets(); if (panel.hidden || !['home', 'route', 'view'].includes(J.page)) go('home'); else render();
  haptic([90, 70, 90], .5); play('soft', .9); qiMoodPoke?.(); askSheet(id, 'ask'); speak(t('qNear'));
}
function startStory(id, mode) {
  closeSheets(); hush(); S.lenPref = mode; try { localStorage.setItem('qi_len', mode); } catch (x) {}
  if (!J.route.includes(id)) J.route.splice(J.seen.length, 0, id);
  J.current = id; panel.hidden = true; setView('agent'); syncNav(); S.focus = id; S.chat = null; exDivider(id); addMsg('me', t(mode === 'short' ? 'lenShort' : 'lenLong')); explainFree(id, mode);
}
askS.onclick = e => {
  const b = e.target.closest('[data-act]'); if (!b || !J.ask) return; e.stopPropagation(); unlockAudio(); const id = J.ask.id, a = b.dataset.act;
  if (a === 'ja-no') {
    closeSheets(); stopSpeak(); const m = t('laterOk'); J.ask = null;
    if (J.started && left().some(x => x !== id)) { panel.hidden = true; J.page = 'home'; setView('agent'); syncNav(); addMsg('me', t('noN')); addMsg('qa', m); afterNo(id, m); return; }
    speak(m); render(); return;
  }
  if (a === 'ja-yes') { stopSpeak(); askSheet(id, 'len'); return; }   // 12-15 (user): the length title is not read out
  if (a.startsWith('ja-len:')) startStory(id, a.split(':')[1]);
};
function langSheet() {
  langS.innerHTML = `<div class="grab"></div><h3>${esc(jt('langT'))}</h3>${['한국어', 'English', '日本語', '中文'].map((n, i) => B('lang:' + LS[i], `<span>${n}</span>${S.set.lang === LS[i] ? IC.check : ''}`, 'jlang-row' + (S.set.lang === LS[i] ? ' on' : ''))).join('')}`;
  openSheet('jlang');
}
langS.onclick = e => { const b = e.target.closest('[data-act]'); if (!b) return; e.stopPropagation(); setLang(b.dataset.act.split(':')[1]); closeSheets(); render(); };

/* ---- taps on the journey screens ---- */
panel.onclick = e => {
  const b = e.target.closest('[data-act]'); if (!b) return; unlockAudio(); const [a, v] = b.dataset.act.split(':'), id = J.current;
  if (a === 'topic') { const i = +v; if (!J.topics.includes(i)) J.topics.push(i); else if (J.topics.length > 1) J.topics = J.topics.filter(x => x !== i); return render(); }
  if (a === 'time') { J.minutes = +v; return render(); }
  if (a === 'setlang') { setLang(v); return render(); }
  if (a === 'plan' || a === 'quick') return plan(false);
  if (a === 'save') { J.editing = false; const keep = J.seen.slice(); J.seen = keep; const ff = J.ff, st = J.started; build(); J.started = st; J.ff = ff; return go('home'); }
  if (a === 'edit') { J.editing = true; return go('setup'); }
  if (a === 'lang') return langSheet();
  if (a === 'settings') return $('#btn-settings')?.click();
  if (a === 'view') return go('view', v);
  if (a === 'listen') { J.current = v; stopSpeak(); askSheet(v, 'len'); return; }
  if (a === 'swap') { const old = left()[0], other = pool().find(x => !J.route.includes(x)); if (other && old) J.route[J.route.indexOf(old)] = other; J.route = J.seen.concat(byRoom(left())); return render(); }
  if (a === 'short') { const n = capFor(); J.route = J.seen.concat(left().slice(0, n)); J.shortAsked = true; render(); return say(jt('shortDone')(J.route.length - J.seen.length)); }
  if (a === 'keep') { J.shortAsked = true; J.keep = true; return render(); }
  if (a === 'add') { J.route.splice(J.seen.length, 0, id); return render(); }
  if (a === 'done') { if (!J.seen.includes(id)) J.seen.push(id); return go('home'); }
  if (a === 'record') return go('record');
  if (a === 'new') { J.seen = []; J.route = []; J.started = 0; J.editing = false; return go('setup'); }
  if (a === 'quiz' || a === 'puzzle' || a === 'ask') {
    hush(); panel.hidden = true; setView('agent'); syncNav(); S.focus = id; S.chat = null; exDivider(id);
    if (a === 'quiz') return startQuiz(id); if (a === 'puzzle') return startPuzzle(id); return $('#askin').focus();
  }
  if (a === 'wayback') return wayBack();
  if (a === 'wayjump') { const to = J.wayTo; wayBack(); try { WORLD_API.goTo(to); } catch (x) {} return; }
  if (a === 'wayhere') { const to = J.wayTo; J.wayTo = null; J.page = 'home'; render(); return simGo(to); }   // presentation: arriving = standing by the piece
  if (a === 'back') return go(J.prev === 'route' ? 'route' : 'home');
  if (a === 'home' || a === 'route') return go(a);
};

/* ---- hooks from present.html ---- */
window.journeyStart = () => { if (J.started) return go(J.page === 'setup' || J.page === 'plan' ? 'home' : J.page); J.page = 'setup'; panel.hidden = false; setView('agent'); render(); };
window.journeyMeet = meet;
window.journeyBusy = () => !panel.hidden && (J.page === 'setup' || J.page === 'plan');   // 3D: don't interrupt while the visitor sets up the visit
window.journeyBack = () => { if (!panel.hidden) render(); };
window.journeyRefresh = () => { if (!panel.hidden) render(); };
window.journeyDwell = () => {};
window.journeyHeard = id => { if (!J.started) return; if (!J.seen.includes(id)) J.seen.push(id); if (!J.route.includes(id)) J.route.splice(J.seen.length - 1, 0, id); };
window.journeyNext = id => J.started ? left().find(x => x !== id) || null : null;
window.journeyPushMsg = (from, to) => J.started && J.route.includes(to) && !J.seen.includes(to) ? jt('nextMsg')(cleanName(to)) : '';
window.journeyWhy = (from, to) => J.started && J.route.includes(to) ? jt('nextWhy')(roomOf(to)) : '';
window.journeyFF = mins => {   // presentation: let time pass, to show QI re-planning before the visitor runs out of time
  if (!J.started) return; J.ff += mins; if (!J.minutes) J.minutes = 60;
  if (needShort() && !J.shortAsked) {
    J.shortAsked = true; haptic([60, 60, 60], .3); play('soft', .8); const m = jt('shortQ')(remain());
    if (!panel.hidden) { go(J.page === 'view' || J.page === 'record' ? J.page : 'home'); say(m); }
    else if (phone.dataset.view === 'agent') { addMsg('qa', m); say(m); chipRow([[jt('shortBtn'), () => { const n = capFor(); J.route = J.seen.concat(left().slice(0, n)); const r = jt('shortDone')(J.route.length - J.seen.length); addMsg('qa', r); say(r); }], [jt('keep'), () => { J.keep = true; }]]); }
  } else if (!panel.hidden) render();
};
if (!$('#onb.on')) window.journeyStart();   // ?onb=0: no onboarding, start with the preferences
setInterval(() => { if (!panel.hidden && J.started) panel.querySelectorAll('.jtime').forEach(n => { n.textContent = timeTxt(); }); }, 15000);
})();
