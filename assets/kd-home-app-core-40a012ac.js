
const SUBCATS = {
  lego: [
    "전체", "스타워즈", "테크닉", "아이콘", "아이디어스", "아키텍처",
    "스피드 챔피언", "닌자고", "해리포터", "반지의 제왕", "포켓몬", "원피스", "아트",
    "마블", "DC/배트맨", "슈퍼마리오", "마인크래프트", "시티", "크리에이터", "미니피규어"
  ],
  // 2026-12-09: 상단 카테고리 바를 줄이기 위해 TV·태블릿을 '전자·PC' 안의 소분류로 묶었습니다.
  pc: [
    "전체", "TV", "태블릿", "모니터", "키보드", "자석축 키보드", "마우스", "그래픽카드", "CPU", "메인보드", "램", "SSD",
    "파워", "쿨러", "케이스", "헤드셋", "노트북"
  ],
  tablet: [
    "전체", "게이밍 태블릿", "아이패드 프로/에어", "아이패드 미니", "갤럭시 탭", "펜슬/액세서리"
  ],
  tv: [
    "전체", "OLED TV", "게이밍 TV", "이동식/스탠바이미", "4K 가성비 TV", "사운드바"
  ],
  game: [
    "전체", "닌텐도 스위치", "플레이스테이션", "엑스박스",
    "조이콘/프로콘", "스팀덱/UMPC", "듀얼센스"
  ],
  figure: [
    "전체", "건담", "애니", "미소녀", "마블/DC", "조이드", "자동차", "아크릴 진열장"
  ],
  card: [
    "전체", "포켓몬", "유희왕", "원피스", "스포츠카드", "슬리브·용품"
  ],
  decor: [
    "전체", "모니터암·거치대", "데스크 조명", "데스크매트·정리", "스피커·오디오"
  ],
  gacha: [
    "전체", "캡슐토이", "가샤폰", "이치방쿠지", "팝마트", "랜덤피규어"
  ],
  doll: [
    "전체", "젤리캣", "실바니안", "치이카와", "산리오", "봉제인형"
  ],
  book: [
    "전체", "원피스", "주술회전", "귀멸의 칼날", "진격의 거인", "슬램덩크",
    "드래곤볼", "체인소맨", "나루토"
  ]
};

// 피규어 3단계: 중분류(애니/미소녀) 아래 작품별 소분류
const SUBCATS_L3 = {
  // 전자·PC 안으로 묶인 TV·태블릿의 3단 소분류
  "pc|TV": ["전체", "OLED TV", "게이밍 TV", "이동식/스탠바이미", "4K 가성비 TV", "사운드바"],
  "pc|태블릿": ["전체", "게이밍 태블릿", "아이패드 프로/에어", "아이패드 미니", "갤럭시 탭", "펜슬/액세서리"],
  "figure|애니": [
    "전체", "진격의 거인", "귀멸의 칼날", "주술회전", "원피스", "체인소맨", "나루토",
    "드래곤볼", "블리치", "나의 히어로 아카데미아", "하이큐", "스파이 패밀리",
    "에반게리온", "장송의 프리렌", "단다단", "헌터x헌터"
  ],
  // 여성 모드 '피규어/인형 → 애니캐릭터' 작품별 소분류
  "figure|애니캐릭터": [
    "전체", "하이큐", "주술회전", "귀멸의 칼날", "은혼", "블루록", "스파이패밀리",
    "지브리", "명탐정 코난", "최애의 아이", "문호 스트레이독스"
  ],
  // 게임 3단: 기기별 → 본체/실물 게임 소프트(게임칩·CD)만 나눕니다.
  "game|닌텐도 스위치": ["전체", "스위치 2", "OLED·라이트", "게임 칩"],
  "game|플레이스테이션": ["전체", "PS5 본체", "게임 CD"],
  "game|엑스박스": ["전체", "콘솔 본체", "게임 타이틀"],
  "figure|미소녀": [
    "전체", "봇치 더 록", "5등분의 신부", "최애의 아이", "하츠네 미쿠", "블루 아카이브",
    "원신", "붕괴: 스타레일", "니케", "리제로", "홀로라이브", "우마무스메",
    "러브라이브", "소드 아트 온라인", "유루캠"
  ],
  // 건프라/프라모델 등급 — 실제 구매가 몰리는 단위가 등급명입니다(EG 8,400원·HG 1.5만·MGSD 10.8만).
  "figure|건담": ["전체", "EG", "HG", "RG", "MG", "MGSD", "PG", "SD/BB", "국산 밀리터리"],
  // 팝마트는 '라부부'가 아니라 개별 IP로 검색됩니다(공식몰 인기 상위 = 스컬판다·히로노·디무·몰리).
  "figure|팝마트": ["전체", "스컬판다", "히로노", "디무", "몰리", "트윙클트윙클", "쿠보"]
};

const CAT_SVG = {
  lego: `<svg viewBox="0 0 40 40" fill="none"><rect x="6" y="15" width="28" height="17" rx="3" fill="#ef4444" fill-opacity="0.22" stroke="#f87171" stroke-width="2.1"/><rect x="11" y="10" width="7" height="5" rx="1.5" fill="#f87171" fill-opacity="0.45" stroke="#f87171" stroke-width="2.1"/><rect x="22" y="10" width="7" height="5" rx="1.5" fill="#f87171" fill-opacity="0.45" stroke="#f87171" stroke-width="2.1"/></svg>`,
  pc: `<svg viewBox="0 0 40 40" fill="none"><rect x="6" y="8" width="28" height="19" rx="3" fill="#3b82f6" fill-opacity="0.18" stroke="#60a5fa" stroke-width="2.1"/><path d="M16 27v5m8-5v5m-11 0h14" stroke="#60a5fa" stroke-width="2.1" stroke-linecap="round"/></svg>`,
  tablet: `<svg viewBox="0 0 40 40" fill="none"><rect x="9" y="6" width="22" height="28" rx="3.5" fill="#10b981" fill-opacity="0.16" stroke="#34d399" stroke-width="2.1"/><circle cx="20" cy="30.5" r="1.2" fill="#34d399"/></svg>`,
  tv: `<svg viewBox="0 0 40 40" fill="none"><rect x="5" y="9" width="30" height="18" rx="2.5" fill="#8b5cf6" fill-opacity="0.18" stroke="#a78bfa" stroke-width="2.1"/><path d="M14 31h12M20 27v4" stroke="#a78bfa" stroke-width="2.1" stroke-linecap="round"/></svg>`,
  game: `<svg viewBox="0 0 40 40" fill="none"><rect x="6" y="12" width="28" height="16" rx="7" fill="#f43f5e" fill-opacity="0.18" stroke="#fb7185" stroke-width="2.1"/><path d="M13 17v6m-3-3h6" stroke="#fb7185" stroke-width="2.1" stroke-linecap="round"/><circle cx="25.5" cy="18.5" r="1.3" fill="#fb7185"/><circle cx="28.5" cy="21.5" r="1.3" fill="#fb7185"/></svg>`,
  decor: `<svg viewBox="0 0 40 40" fill="none"><rect x="7" y="7" width="26" height="26" rx="2.5" fill="#0ea5e9" fill-opacity="0.14" stroke="#38bdf8" stroke-width="2.1"/><path d="M7 17h26M7 26h26M17 7v26" stroke="#38bdf8" stroke-width="2.1" stroke-opacity="0.8"/><rect x="10" y="20" width="4" height="4" rx="1" fill="#38bdf8" fill-opacity="0.55"/><rect x="21" y="10" width="4" height="4" rx="1" fill="#38bdf8" fill-opacity="0.55"/></svg>`,
  figure: `<svg viewBox="0 0 40 40" fill="none"><circle cx="20" cy="12" r="4.5" fill="#f59e0b" fill-opacity="0.22" stroke="#fbbf24" stroke-width="2.1"/><path d="M12 31l2-11h12l2 11H12z" fill="#f59e0b" fill-opacity="0.15" stroke="#fbbf24" stroke-width="2.1" stroke-linejoin="round"/></svg>`,
  card: `<svg viewBox="0 0 40 40" fill="none"><rect x="12" y="7" width="18" height="24" rx="2.6" fill="#ef4444" fill-opacity="0.12" stroke="#ef4444" stroke-width="2.1" transform="rotate(8 21 19)"/><rect x="8" y="10" width="18" height="24" rx="2.6" fill="#ef4444" fill-opacity="0.2" stroke="#ef4444" stroke-width="2.1"/><path d="M12.5 16h9M12.5 20h9M12.5 24h5" stroke="#ef4444" stroke-width="2.1" stroke-linecap="round"/></svg>`
};

const ITEMS = [
  {
    id: "75453", cat: "lego", sub: "스타워즈", catLabel: "레고 · 스타워즈", code: "75453", tag: "2026 신작",
    title: "레고 75453 스타워즈 오프월드 샌드크롤러 & 머드혼",
    release: "2026.05", summary: "1,683pcs · 스타워즈 오프월드 · 14세+",
    specs: [["출시", "2026년 (14세+)"], ["부품 수", "1,683 피스"], ["구성", "샌드크롤러 + 머드혼 피규어"], ["특징", "오프월드 시리즈 대형 모델"]],
    now: 256410, orig: 299900, low: 256410, high: 284460, avg: 266910,
    hot: true,
    history: [299900, 289530, 281840, 274920, 268460, 262310, 256410],
    thumbUrl: "img/75453.jpg",
    malls: [{ name: "쿠팡", price: 256410, url: "https://www.coupang.com/vp/products/9658360919?lptag=AF9289787" }, { name: "엘로의 브릭", price: 257910, url: "https://search.shopping.naver.com/search/all?query=%EB%A0%88%EA%B3%A0%2075453" }, { name: "롯데ON", price: 257910, url: "https://www.lotteon.com/search/search/search.ecn?render=search&platform=pc&q=%EB%A0%88%EA%B3%A0%2075453" }, { name: "레고 공식몰", price: 269900, url: "https://www.lego.com/ko-kr/search?q=%EB%A0%88%EA%B3%A0%2075453" }, { name: "G마켓", price: 274870, url: "https://browse.gmarket.co.kr/search?keyword=%EB%A0%88%EA%B3%A0%2075453" }, { name: "11번가", price: 284460, url: "https://search.11st.co.kr/Search.tmall?kwd=%EB%A0%88%EA%B3%A0%2075453" }],
    url: "https://www.coupang.com/vp/products/9658360919?lptag=AF9289787"
  },
  {
    id: "76924", cat: "lego", sub: "스피드 챔피언", catLabel: "레고 · 스피드 챔피언", code: "76924", tag: "베스트",
    title: "레고 76924 스피드 챔피언 메르세데스-AMG G 63 & SL 63",
    release: "2024.06", summary: "808pcs · 더블 팩 · 드라이버 2명",
    specs: [["출시", "2024년 (10세+)"], ["부품 수", "808 피스"], ["구성", "G 63 + SL 63 2대"], ["특징", "8스터드 와이드 · 미니피규어 2"]],
    now: 48000, orig: 48930, low: 48000, high: 48930, avg: 48480,
    hot: true,
    history: [48930, 48710, 48540, 48400, 48260, 48130, 48000],
    thumbUrl: "img/76924.jpg",
    malls: [{ name: "장난감팔아요", price: 48000, url: "https://search.shopping.naver.com/search/all?query=%EB%A0%88%EA%B3%A0%2076924" }, { name: "쿠팡", price: 48080, url: "https://www.coupang.com/np/search?q=%EB%A0%88%EA%B3%A0%2076924&lptag=AF9289787" }, { name: "LF스퀘어몰", price: 48900, url: "https://search.shopping.naver.com/search/all?query=%EB%A0%88%EA%B3%A0%2076924" }, { name: "롯데마트제타", price: 48930, url: "https://search.shopping.naver.com/search/all?query=%EB%A0%88%EA%B3%A0%2076924" }],
    url: "https://www.coupang.com/np/search?q=%EB%A0%88%EA%B3%A0%2076924&lptag=AF9289787"
  },
  {
    id: "21256", cat: "lego", sub: "마인크래프트", catLabel: "레고 · 마인크래프트", code: "21256", tag: "단종 인기",
    title: "레고 21256 마인크래프트 개구리 집",
    release: "2024.01", summary: "400pcs · 8세+ · 개구리 3마리",
    specs: [["출시", "2024년 (8세+)"], ["부품 수", "400 피스"], ["구성", "개구리 집 + 캐릭터 피규어"], ["특징", "개폐형 지붕 · 내부 디테일"]],
    now: 132900, orig: 167900, low: 132900, high: 167900, avg: 150150,
    hot: true,
    history: [167900, 159550, 153370, 147800, 142600, 137650, 132900],
    thumbUrl: "img/21256.jpg",
    malls: [{ name: "ohbrick", price: 132900, url: "https://search.shopping.naver.com/search/all?query=%EB%A0%88%EA%B3%A0%2021256" }, { name: "어썸몰", price: 139900, url: "https://search.shopping.naver.com/search/all?query=%EB%A0%88%EA%B3%A0%2021256" }, { name: "미스봉닷컴", price: 146900, url: "https://search.shopping.naver.com/search/all?query=%EB%A0%88%EA%B3%A0%2021256" }, { name: "G마켓", price: 163150, url: "https://browse.gmarket.co.kr/search?keyword=%EB%A0%88%EA%B3%A0%2021256" }, { name: "쿠팡", price: 167900, url: "https://www.coupang.com/np/search?q=%EB%A0%88%EA%B3%A0%2021256&lptag=AF9289787" }],
    url: "https://www.coupang.com/np/search?q=%EB%A0%88%EA%B3%A0%2021256&lptag=AF9289787"
  },
  {
    id: "71821", cat: "lego", sub: "닌자고", catLabel: "레고 · 닌자고", code: "71821", tag: "대형 메카",
    title: "레고 71821 닌자고 콜의 타이탄 드래곤 로봇",
    release: "2024.06", summary: "1,055pcs · 12세+ · 가동 관절",
    specs: [["출시", "2024년 (12세+)"], ["부품 수", "1,055 피스"], ["크기", "높이 약 39cm 대형 메카"], ["특징", "콜 미니피규어 · 대형 검"]],
    now: 146910, orig: 167000, low: 146910, high: 167000, avg: 160480,
    hot: false,
    history: [167000, 162210, 158660, 155460, 152480, 149640, 146910],
    thumbUrl: "img/71821.jpg",
    malls: [{ name: "11번가", price: 146910, url: "https://search.11st.co.kr/Search.tmall?kwd=%EB%A0%88%EA%B3%A0%2071821" }, { name: "I AM FAMER", price: 162000, url: "https://search.shopping.naver.com/search/all?query=%EB%A0%88%EA%B3%A0%2071821" }, { name: "브릭리저브", price: 166000, url: "https://search.shopping.naver.com/search/all?query=%EB%A0%88%EA%B3%A0%2071821" }, { name: "장난감삼촌", price: 167000, url: "https://search.shopping.naver.com/search/all?query=%EB%A0%88%EA%B3%A0%2071821" }],
    url: "https://www.coupang.com/np/search?q=%EB%A0%88%EA%B3%A0%2071821&lptag=AF9289787"
  },
  {
    id: "pc-oled27", cat: "pc", sub: "모니터", catLabel: "컴퓨터 · 모니터", code: "27GX790A", tag: "480Hz OLED",
    title: "LG 울트라기어 27GX790A 27인치 QHD OLED 480Hz",
    release: "2025.03", summary: "27형 QHD OLED · 480Hz · 0.03ms",
    specs: [["출시", "2025년"], ["패널/해상도", "27인치 OLED · QHD(2560×1440)"], ["주사율/응답", "480Hz · 0.03ms(GTG)"], ["단자", "DisplayPort 2.1 · HDMI 2.1"]],
    now: 1089690, orig: 1290000, low: 1089690, high: 1090000, avg: 1089840,
    hot: true,
    history: [1290000, 1242230, 1206820, 1174950, 1145180, 1116880, 1089690],
    thumbUrl: "img/pc-oled27.jpg",
    malls: [{ name: "G마켓", price: 1089690, url: "https://browse.gmarket.co.kr/search?keyword=LG%20%EC%9A%B8%ED%8A%B8%EB%9D%BC%EA%B8%B0%EC%96%B4%2027GX790A" }, { name: "옥션", price: 1089690, url: "https://browse.auction.co.kr/search?keyword=LG%20%EC%9A%B8%ED%8A%B8%EB%9D%BC%EA%B8%B0%EC%96%B4%2027GX790A" }, { name: "모니터전문", price: 1090000, url: "https://search.shopping.naver.com/search/all?query=LG%20%EC%9A%B8%ED%8A%B8%EB%9D%BC%EA%B8%B0%EC%96%B4%2027GX790A" }, { name: "컴퓨존", price: 1090000, url: "https://www.compuzone.co.kr/search/search.htm?searchWord=LG%20%EC%9A%B8%ED%8A%B8%EB%9D%BC%EA%B8%B0%EC%96%B4%2027GX790A" }],
    url: "https://browse.gmarket.co.kr/search?keyword=LG%20%EC%9A%B8%ED%8A%B8%EB%9D%BC%EA%B8%B0%EC%96%B4%2027GX790A"
  },
  {
    id: "pc-rtx", cat: "pc", sub: "그래픽카드", catLabel: "컴퓨터 · 그래픽카드", code: "5060 Ti", tag: "16GB GDDR7",
    title: "컬러풀 지포스 RTX 5060 Ti GAMING DUO D7 16GB",
    release: "2025.04", summary: "GDDR7 16GB · 128-bit · 3팬",
    specs: [["출시", "2025년"], ["메모리", "GDDR7 16GB (128-bit)"], ["쿠다코어", "4,608개"], ["전력", "TDP 180W · 8핀"]],
    now: 1226900, orig: 1249000, low: 1226900, high: 1249000, avg: 1233560,
    hot: false,
    history: [1249000, 1243730, 1239820, 1236310, 1233020, 1229900, 1226900],
    thumbUrl: "img/pc-rtx.jpg",
    malls: [{ name: "11번가", price: 1226900, url: "https://search.11st.co.kr/Search.tmall?kwd=%EC%BB%AC%EB%9F%AC%ED%92%80%20RTX%205060%20Ti%2016GB" }, { name: "G마켓", price: 1226910, url: "https://browse.gmarket.co.kr/search?keyword=%EC%BB%AC%EB%9F%AC%ED%92%80%20RTX%205060%20Ti%2016GB" }, { name: "옥션", price: 1226910, url: "https://browse.auction.co.kr/search?keyword=%EC%BB%AC%EB%9F%AC%ED%92%80%20RTX%205060%20Ti%2016GB" }, { name: "베이스캠프", price: 1238090, url: "https://search.shopping.naver.com/search/all?query=%EC%BB%AC%EB%9F%AC%ED%92%80%20RTX%205060%20Ti%2016GB" }, { name: "JGI", price: 1249000, url: "https://search.shopping.naver.com/search/all?query=%EC%BB%AC%EB%9F%AC%ED%92%80%20RTX%205060%20Ti%2016GB" }],
    url: "https://search.11st.co.kr/Search.tmall?kwd=%EC%BB%AC%EB%9F%AC%ED%92%80%20RTX%205060%20Ti%2016GB"
  },
  {
    id: "pc-ram", cat: "pc", sub: "램", catLabel: "컴퓨터 · 램", code: "DDR5", tag: "가격 급등",
    title: "삼성전자 DDR5 PC5-44800 32GB 데스크탑 램",
    release: "2023.09", summary: "DDR5 · 5,600MHz · 32GB",
    specs: [["용량/규격", "32GB · DDR5 UDIMM(288핀)"], ["동작 속도", "5,600MHz (PC5-44800)"], ["전압/타이밍", "1.1V · CL46"], ["비고", "2026년 메모리 가격 급등으로 시세 높음"]],
    now: 791830, orig: 795000, low: 791830, high: 795000, avg: 792500,
    hot: true,
    history: [795000, 794240, 793680, 793180, 792710, 792260, 791830],
    thumbUrl: "img/pc-ram.jpg",
    malls: [{ name: "G마켓", price: 791830, url: "https://browse.gmarket.co.kr/search?keyword=%EC%82%BC%EC%84%B1%20DDR5%205600%2032GB" }, { name: "옥션", price: 791830, url: "https://browse.auction.co.kr/search?keyword=%EC%82%BC%EC%84%B1%20DDR5%205600%2032GB" }, { name: "csnexus", price: 791840, url: "https://search.shopping.naver.com/search/all?query=%EC%82%BC%EC%84%B1%20DDR5%205600%2032GB" }, { name: "한걸음", price: 792000, url: "https://search.shopping.naver.com/search/all?query=%EC%82%BC%EC%84%B1%20DDR5%205600%2032GB" }, { name: "모두의놀이터", price: 795000, url: "https://search.shopping.naver.com/search/all?query=%EC%82%BC%EC%84%B1%20DDR5%205600%2032GB" }],
    url: "https://browse.gmarket.co.kr/search?keyword=%EC%82%BC%EC%84%B1%20DDR5%205600%2032GB"
  },
  {
    id: "pc-kb", cat: "pc", sub: "키보드", catLabel: "컴퓨터 · 키보드", code: "RAPID", tag: "래피드트리거",
    title: "로지텍 G PRO X TKL RAPID 래피드트리거 키보드",
    release: "2024.11", summary: "텐키리스 · 마그네틱 아날로그 스위치",
    specs: [["출시", "2024년 11월"], ["스위치", "마그네틱 아날로그 (래피드트리거)"], ["배열", "텐키리스(87키) 유선"], ["특징", "0.1mm 단위 입력 지점 조절"]],
    now: 199000, orig: 259000, low: 199000, high: 259000, avg: 236580,
    hot: true,
    history: [259000, 244690, 234090, 224540, 215620, 207140, 199000],
    thumbUrl: "img/pc-kb.jpg",
    malls: [{ name: "쿠팡", price: 199000, url: "https://www.coupang.com/np/search?q=%EB%A1%9C%EC%A7%80%ED%85%8D%20G%20PRO%20X%20TKL%20RAPID&lptag=AF9289787" }, { name: "옥션", price: 225000, url: "https://browse.auction.co.kr/search?keyword=%EB%A1%9C%EC%A7%80%ED%85%8D%20G%20PRO%20X%20TKL%20RAPID" }, { name: "더블유컨셉", price: 240900, url: "https://search.shopping.naver.com/search/all?query=%EB%A1%9C%EC%A7%80%ED%85%8D%20G%20PRO%20X%20TKL%20RAPID" }, { name: "G마켓", price: 259000, url: "https://browse.gmarket.co.kr/search?keyword=%EB%A1%9C%EC%A7%80%ED%85%8D%20G%20PRO%20X%20TKL%20RAPID" }, { name: "롯데ON", price: 259000, url: "https://www.lotteon.com/search/search/search.ecn?render=search&platform=pc&q=%EB%A1%9C%EC%A7%80%ED%85%8D%20G%20PRO%20X%20TKL%20RAPID" }],
    url: "https://www.coupang.com/np/search?q=%EB%A1%9C%EC%A7%80%ED%85%8D%20G%20PRO%20X%20TKL%20RAPID&lptag=AF9289787"
  },
  {
    id: "tab-y700", cat: "tablet", sub: "게이밍 태블릿", catLabel: "태블릿 · 게이밍 태블릿", code: "Y700 3", tag: "게이밍",
    title: "레노버 리전 탭 Y700 3세대 256GB (스냅드래곤 8 Gen 3)",
    release: "2024.10", summary: "8.8인치 165Hz · 12GB · 6,550mAh",
    specs: [["출시", "2024년 (3세대)"], ["칩셋", "스냅드래곤 8 Gen 3"], ["화면", "8.8인치 2.5K(2560×1600) · 165Hz"], ["메모리/배터리", "12GB · 256GB · 6,550mAh"]],
    now: 659000, orig: 659000, low: 659000, high: 659000, avg: 659000,
    hot: true,
    history: [659000, 659000, 659000, 659000, 659000, 659000, 659000],
    thumbUrl: "img/tab-y700.jpg",
    malls: [{ name: "쿠팡", price: 659000, url: "https://www.coupang.com/np/search?q=%EB%A0%88%EB%85%B8%EB%B2%84%20%EB%A6%AC%EC%A0%84%20%ED%83%AD%20Y700&lptag=AF9289787" }],
    url: "https://www.coupang.com/np/search?q=%EB%A0%88%EB%85%B8%EB%B2%84%20%EB%A6%AC%EC%A0%84%20%ED%83%AD%20Y700&lptag=AF9289787"
  },
  {
    id: "tab-mini7", cat: "tablet", sub: "아이패드 미니", catLabel: "태블릿 · 아이패드 미니", code: "MINI 7", tag: "Apple",
    title: "Apple 아이패드 미니 7세대 Wi-Fi 128GB (A17 Pro)",
    release: "2024.10", summary: "8.3인치 · A17 Pro · 애플펜슬 프로",
    specs: [["출시", "2024년 10월"], ["칩셋", "Apple A17 Pro"], ["화면", "8.3인치 Liquid Retina (60Hz)"], ["무게/펜슬", "293g · 애플펜슬 프로 지원"]],
    now: 914590, orig: 955500, low: 914590, high: 955500, avg: 936840,
    hot: true,
    history: [955500, 945740, 938510, 932000, 925920, 920140, 914590],
    thumbUrl: "img/tab-mini7.jpg",
    malls: [{ name: "11번가", price: 914590, url: "https://search.11st.co.kr/Search.tmall?kwd=%EC%95%84%EC%9D%B4%ED%8C%A8%EB%93%9C%20%EB%AF%B8%EB%8B%88%207%EC%84%B8%EB%8C%80%20128GB" }, { name: "롯데ON", price: 914590, url: "https://www.lotteon.com/search/search/search.ecn?render=search&platform=pc&q=%EC%95%84%EC%9D%B4%ED%8C%A8%EB%93%9C%20%EB%AF%B8%EB%8B%88%207%EC%84%B8%EB%8C%80%20128GB" }, { name: "I AM FAMER", price: 944000, url: "https://search.shopping.naver.com/search/all?query=%EC%95%84%EC%9D%B4%ED%8C%A8%EB%93%9C%20%EB%AF%B8%EB%8B%88%207%EC%84%B8%EB%8C%80%20128GB" }, { name: "G마켓", price: 955500, url: "https://browse.gmarket.co.kr/search?keyword=%EC%95%84%EC%9D%B4%ED%8C%A8%EB%93%9C%20%EB%AF%B8%EB%8B%88%207%EC%84%B8%EB%8C%80%20128GB" }, { name: "옥션", price: 955500, url: "https://browse.auction.co.kr/search?keyword=%EC%95%84%EC%9D%B4%ED%8C%A8%EB%93%9C%20%EB%AF%B8%EB%8B%88%207%EC%84%B8%EB%8C%80%20128GB" }],
    url: "https://search.11st.co.kr/Search.tmall?kwd=%EC%95%84%EC%9D%B4%ED%8C%A8%EB%93%9C%20%EB%AF%B8%EB%8B%88%207%EC%84%B8%EB%8C%80%20128GB"
  },
  {
    id: "tv-oled48", cat: "tv", sub: "OLED TV", catLabel: "TV · OLED TV", code: "48C5", tag: "144Hz OLED",
    title: "LG 올레드 evo 48C5 48인치 4K 144Hz (2025)",
    release: "2025.03", summary: "48형 4K OLED · 144Hz · HDMI 2.1 ×4",
    specs: [["출시", "2025년 (48C5)"], ["패널/해상도", "48인치 OLED evo · 4K UHD"], ["게이밍", "144Hz VRR · G-Sync/FreeSync"], ["단자", "HDMI 2.1 4포트"]],
    now: 1386310, orig: 1416560, low: 1386310, high: 1416560, avg: 1401140,
    hot: true,
    history: [1416560, 1409350, 1404000, 1399190, 1394690, 1390420, 1386310],
    thumbUrl: "img/tv-oled48.jpg",
    malls: [{ name: "11번가", price: 1386310, url: "https://search.11st.co.kr/Search.tmall?kwd=LG%20%EC%98%AC%EB%A0%88%EB%93%9C%2048C5" }, { name: "하이마트", price: 1390000, url: "https://www.e-himart.co.kr/app/search/totalSearch?query=LG%20%EC%98%AC%EB%A0%88%EB%93%9C%2048C5" }, { name: "SSG", price: 1411680, url: "https://www.ssg.com/search.ssg?query=LG%20%EC%98%AC%EB%A0%88%EB%93%9C%2048C5" }, { name: "G마켓", price: 1416560, url: "https://browse.gmarket.co.kr/search?keyword=LG%20%EC%98%AC%EB%A0%88%EB%93%9C%2048C5" }],
    url: "https://search.11st.co.kr/Search.tmall?kwd=LG%20%EC%98%AC%EB%A0%88%EB%93%9C%2048C5"
  },
  {
    id: "tv-stanbyme2", cat: "tv", sub: "이동식/스탠바이미", catLabel: "TV · 이동식", code: "27LX6T", tag: "2025 신형",
    title: "LG 스탠바이미 2 27LX6TKGA (27인치 QHD 터치 이동식)",
    release: "2025.02", summary: "27형 QHD · 무선 4시간 · webOS",
    specs: [["출시", "2025년"], ["화면", "27인치 QHD(2560×1440) 터치"], ["배터리", "내장 · 최대 4시간 무선 재생"], ["무게", "스탠드 포함 15.2kg"]],
    now: 942160, orig: 957700, low: 942160, high: 954000, avg: 945130,
    hot: false,
    history: [957700, 953990, 951250, 948770, 946460, 944270, 942160],
    thumbUrl: "img/tv-stanbyme2.jpg",
    malls: [{ name: "G마켓", price: 942160, url: "https://browse.gmarket.co.kr/search?keyword=LG%20%EC%8A%A4%ED%83%A0%EB%B0%94%EC%9D%B4%EB%AF%B8%202%2027LX6TKGA" }, { name: "옥션", price: 942160, url: "https://browse.auction.co.kr/search?keyword=LG%20%EC%8A%A4%ED%83%A0%EB%B0%94%EC%9D%B4%EB%AF%B8%202%2027LX6TKGA" }, { name: "11번가", price: 942210, url: "https://search.11st.co.kr/Search.tmall?kwd=LG%20%EC%8A%A4%ED%83%A0%EB%B0%94%EC%9D%B4%EB%AF%B8%202%2027LX6TKGA" }, { name: "내일드림가전", price: 954000, url: "https://search.shopping.naver.com/search/all?query=LG%20%EC%8A%A4%ED%83%A0%EB%B0%94%EC%9D%B4%EB%AF%B8%202%2027LX6TKGA" }],
    url: "https://browse.gmarket.co.kr/search?keyword=LG%20%EC%8A%A4%ED%83%A0%EB%B0%94%EC%9D%B4%EB%AF%B8%202%2027LX6TKGA"
  },
  {
    id: "sw2-za", cat: "game", sub: "닌텐도 스위치", sub3: "게임 칩", catLabel: "게임 · 게임 칩", code: "Z-A", tag: "스위치2",
    title: "포켓몬스터 레전드 Z-A (닌텐도 스위치 2 에디션)",
    release: "2025.10", summary: "미르시티 배경 · 실시간 액션 배틀",
    specs: [["출시", "2025년 10월"], ["플랫폼", "닌텐도 스위치 2"], ["장르", "액션 RPG (한국어 지원)"], ["리뷰", "4.95 / 2,606건"]],
    now: 54090, orig: 56340, low: 54090, high: 56340, avg: 55520,
    hot: true,
    history: [56340, 55800, 55410, 55050, 54710, 54400, 54090],
    thumbUrl: "img/sw2-za.jpg",
    malls: [{ name: "옥션", price: 54090, url: "https://browse.auction.co.kr/search?keyword=%ED%8F%AC%EC%BC%93%EB%AA%AC%20%EB%A0%88%EC%A0%84%EB%93%9C%20Z-A%20%EC%8A%A4%EC%9C%84%EC%B9%982" }, { name: "G마켓", price: 55710, url: "https://browse.gmarket.co.kr/search?keyword=%ED%8F%AC%EC%BC%93%EB%AA%AC%20%EB%A0%88%EC%A0%84%EB%93%9C%20Z-A%20%EC%8A%A4%EC%9C%84%EC%B9%982" }, { name: "쿠팡", price: 55720, url: "https://www.coupang.com/np/search?q=%ED%8F%AC%EC%BC%93%EB%AA%AC%20%EB%A0%88%EC%A0%84%EB%93%9C%20Z-A%20%EC%8A%A4%EC%9C%84%EC%B9%982&lptag=AF9289787" }, { name: "11번가", price: 55760, url: "https://search.11st.co.kr/Search.tmall?kwd=%ED%8F%AC%EC%BC%93%EB%AA%AC%20%EB%A0%88%EC%A0%84%EB%93%9C%20Z-A%20%EC%8A%A4%EC%9C%84%EC%B9%982" }, { name: "롯데ON", price: 56340, url: "https://www.lotteon.com/search/search/search.ecn?render=search&platform=pc&q=%ED%8F%AC%EC%BC%93%EB%AA%AC%20%EB%A0%88%EC%A0%84%EB%93%9C%20Z-A%20%EC%8A%A4%EC%9C%84%EC%B9%982" }],
    url: "https://www.coupang.com/np/search?q=%ED%8F%AC%EC%BC%93%EB%AA%AC%20%EB%A0%88%EC%A0%84%EB%93%9C%20Z-A%20%EC%8A%A4%EC%9C%84%EC%B9%982&lptag=AF9289787"
  },
  {
    id: "ps5-slim", cat: "game", sub: "플레이스테이션", catLabel: "게임 · 플레이스테이션", code: "PS5", tag: "디지털",
    title: "플레이스테이션5 슬림 디지털 에디션 1TB",
    release: "2023.12", summary: "1TB SSD · 4K 120Hz · 슬림",
    specs: [["출시", "2023년 12월 (슬림)"], ["저장장치", "1TB NVMe SSD"], ["성능", "4K 최대 120Hz · 레이트레이싱"], ["구성", "본체 + 듀얼센스 1개"]],
    now: 1064890, orig: 1167000, low: 1064890, high: 1105130, avg: 1085010,
    hot: false,
    history: [1167000, 1142650, 1124600, 1108350, 1093180, 1078750, 1064890],
    thumbUrl: "img/ps5-slim.jpg",
    malls: [{ name: "롯데ON", price: 1064890, url: "https://www.lotteon.com/search/search/search.ecn?render=search&platform=pc&q=PS5%20%EC%8A%AC%EB%A6%BC%20%EB%94%94%EC%A7%80%ED%84%B8%20%EC%97%90%EB%94%94%EC%85%98" }, { name: "산바이노", price: 1064900, url: "https://search.shopping.naver.com/search/all?query=PS5%20%EC%8A%AC%EB%A6%BC%20%EB%94%94%EC%A7%80%ED%84%B8%20%EC%97%90%EB%94%94%EC%85%98" }, { name: "G마켓", price: 1105130, url: "https://browse.gmarket.co.kr/search?keyword=PS5%20%EC%8A%AC%EB%A6%BC%20%EB%94%94%EC%A7%80%ED%84%B8%20%EC%97%90%EB%94%94%EC%85%98" }, { name: "옥션", price: 1105130, url: "https://browse.auction.co.kr/search?keyword=PS5%20%EC%8A%AC%EB%A6%BC%20%EB%94%94%EC%A7%80%ED%84%B8%20%EC%97%90%EB%94%94%EC%85%98" }],
    url: "https://www.lotteon.com/search/search/search.ecn?render=search&platform=pc&q=PS5%20%EC%8A%AC%EB%A6%BC%20%EB%94%94%EC%A7%80%ED%84%B8%20%EC%97%90%EB%94%94%EC%85%98"
  },
  {
    id: "fig-shf", cat: "figure", sub: "스타워즈", catLabel: "피규어 · 반다이", code: "SHF", tag: "스타워즈",
    title: "반다이 S.H.Figuarts 다스 베이더 (어 뉴 호프)",
    release: "2024.04", summary: "약 170mm · 천 망토 · 광선검 파츠",
    specs: [["출시", "2024년 (재판)"], ["크기", "전고 약 170mm (PVC/ABS)"], ["구성", "교체 손 · 광선검 · 천 망토"], ["제조사", "반다이 스피리츠"]],
    now: 81100, orig: 96200, low: 81100, high: 90400, avg: 86900,
    hot: false,
    history: [96200, 92600, 89930, 87530, 85280, 83150, 81100],
    thumbUrl: "img/fig-shf.jpg",
    malls: [{ name: "콩쿠르", price: 81100, url: "https://search.shopping.naver.com/search/all?query=SHF%20%EB%8B%A4%EC%8A%A4%20%EB%B2%A0%EC%9D%B4%EB%8D%94" }, { name: "쿠팡", price: 85810, url: "https://www.coupang.com/np/search?q=SHF%20%EB%8B%A4%EC%8A%A4%20%EB%B2%A0%EC%9D%B4%EB%8D%94&lptag=AF9289787" }, { name: "글로버디", price: 90300, url: "https://search.shopping.naver.com/search/all?query=SHF%20%EB%8B%A4%EC%8A%A4%20%EB%B2%A0%EC%9D%B4%EB%8D%94" }, { name: "디 레빗 스토어", price: 90400, url: "https://search.shopping.naver.com/search/all?query=SHF%20%EB%8B%A4%EC%8A%A4%20%EB%B2%A0%EC%9D%B4%EB%8D%94" }],
    url: "https://www.coupang.com/np/search?q=SHF%20%EB%8B%A4%EC%8A%A4%20%EB%B2%A0%EC%9D%B4%EB%8D%94&lptag=AF9289787"
  },
  {
    id: "fig-rg-nu", cat: "figure", sub: "건담", catLabel: "피규어 · 건프라", code: "RG SAZABI", tag: "명작 킷",
    title: "반다이 RG 1/144 사자비 (역습의 샤아)",
    release: "2013.12", summary: "1/144 스케일 · RG · 대형 명작 킷",
    specs: [["출시", "2013년 12월"], ["등급/비율", "RG · 1/144"], ["구성", "빔 샷 라이플·빔 토마호크·핀 판넬"], ["특징", "가동성·디테일 최상급"]],
    now: 50000, orig: 57600, low: 50000, high: 56160, avg: 53920,
    hot: true,
    history: [57600, 55790, 54440, 53230, 52110, 51030, 50000],
    thumbUrl: "img/fig-rg-nu.jpg",
    malls: [{ name: "컬렉티킷", price: 50000, url: "https://search.shopping.naver.com/search/all?query=RG%20%EC%82%AC%EC%9E%90%EB%B9%84" }, { name: "11번가", price: 54150, url: "https://search.11st.co.kr/Search.tmall?kwd=RG%20%EC%82%AC%EC%9E%90%EB%B9%84" }, { name: "쿠팡", price: 55380, url: "https://www.coupang.com/np/search?q=RG%20%EC%82%AC%EC%9E%90%EB%B9%84&lptag=AF9289787" }, { name: "롯데ON", price: 56160, url: "https://www.lotteon.com/search/search/search.ecn?render=search&platform=pc&q=RG%20%EC%82%AC%EC%9E%90%EB%B9%84" }],
    url: "https://www.coupang.com/np/search?q=RG%20%EC%82%AC%EC%9E%90%EB%B9%84&lptag=AF9289787"
  },
];

let activeCat = "hot";
let activeSub = "전체";
let activeSub3 = "전체";
let activeMinBudget = 0;
let activeMaxBudget = 0;
let openCharts = {};
let compareIds = [];

function fmt(n) { return (Number(n) || 0).toLocaleString("ko-KR") + "원"; }
// 핫딜 카드 가격이 카드 폭보다 길어지면 말줄임표로 잘리므로, 자릿수에 따라 글자를 줄입니다(2026-12-09).
//  7자 이하(95,910원)는 기본 12.5px · 8~9자(122,040원) 11px · 10자 이상(1,068,710원) 10px
function priceSizeClass(n) {
  const len = fmt(n).length;
  if (len >= 10) return "now-xlong";
  if (len >= 8) return "now-long";
  return "";
}

// ---- 인라인 SVG 아이콘 세트 (이모지 대신 사용) ----
const ICONS = {
  home: '<path d="M3.6 10.4 12 3.6l8.4 6.8V19a1.4 1.4 0 0 1-1.4 1.4h-4.3v-6.2H9.3v6.2H5A1.4 1.4 0 0 1 3.6 19z"/>',
  heart: '<path d="M12 20.2C10 18.7 4.4 14.9 4.4 10.5A4.1 4.1 0 0 1 12 7.9a4.1 4.1 0 0 1 7.6 2.6c0 4.4-5.6 8.2-7.6 9.7z"/>',
  cart: '<path d="M3 4.5h2.2l2 9.6a1.8 1.8 0 0 0 1.8 1.4h7.6a1.8 1.8 0 0 0 1.8-1.4l1.4-6.3H6"/><circle cx="9.6" cy="19.4" r="1.3"/><circle cx="17" cy="19.4" r="1.3"/>',
  user: '<circle cx="12" cy="8.2" r="3.6"/><path d="M4.8 20c1.1-3.4 3.9-5.2 7.2-5.2s6.1 1.8 7.2 5.2"/>',
  swap: '<path d="M4 8.2h13.2"/><path d="M14 4.6l3.6 3.6-3.6 3.6"/><path d="M20 15.8H6.8"/><path d="M10 12.2l-3.6 3.6L10 19.4"/>',
  flame: '<path d="M12 3.4c2.9 3.7 5.9 5.4 5.9 9.2a5.9 5.9 0 0 1-11.8 0c0-2.2 1-3.7 2.4-5.1"/><path d="M12 20.3c-1.6-1.1-2.6-2.3-2.6-3.9 0-1.2.7-2.1 1.6-3 .4 1.3 1 1.8 1.6 2.6.5-1 .8-1.6.9-2.6.9.9 1.7 1.9 1.7 3.1 0 1.6-1 2.7-2.6 3.8z"/>',
  // '오늘의 핫딜' 옆 불꽃 — 15px에서도 뭉개지지 않는 단순한 실루엣(2026-12-09).
  sparkFlameSolid: '<path d="M13.2 2.4c.2 2.6 1.1 4.4 2.6 6 1.7 1.8 3 3.4 3 5.6a6.3 6.3 0 0 1-12.6 0c0-2 1-3.6 2.4-5 .1 1.3.6 2.2 1.4 2.9-.3-3.6.8-6.6 3.2-9.5z"/>',
  star: '<path d="M12 3.8l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.9l5.8-.8z"/>',
  wallet: '<path d="M3.5 8.2A2.2 2.2 0 0 1 5.7 6h12.1a2 2 0 0 1 2 2v1.2"/><path d="M3.5 8.2V18a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-2.4"/><path d="M20.5 11.6h-3.9a2.2 2.2 0 0 0 0 4.4h3.9z"/>',
  bell: '<path d="M6.4 9.4a5.6 5.6 0 0 1 11.2 0c0 4.4 1.8 5.6 1.8 5.6H4.6s1.8-1.2 1.8-5.6z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
  trend: '<path d="M3.5 16.8l4.9-4.9 3.4 3.4 7.7-7.7"/><path d="M14.4 7.2h5.1v5.1"/>',
  sun: '<circle cx="12" cy="12" r="3.7"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  moon: '<path d="M20 14.6A8.6 8.6 0 0 1 9.4 4 8.6 8.6 0 1 0 20 14.6z"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  check: '<path d="M5 12.6l4.4 4.4L19 7.4"/>',
  plus: '<path d="M12 5.2v13.6M5.2 12h13.6"/>',
  arrowRight: '<path d="M4.8 12h13"/><path d="M12.6 6.6 18 12l-5.4 5.4"/>',
  arrowUpRight: '<path d="M7 17 17 7"/><path d="M9.2 7H17v7.8"/>',
  target: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.2"/>',
  scale: '<path d="M12 3.4v17.2M5.4 7.2h13.2M7.2 7.2 4.4 13h5.6zM16.8 7.2 14 13h5.6z"/><path d="M4.4 13a2.8 2.8 0 0 0 5.6 0M14 13a2.8 2.8 0 0 0 5.6 0"/>',
  trash: '<path d="M4.8 7.2h14.4"/><path d="M9.4 7.2V5.4h5.2v1.8"/><path d="M6.9 7.2l.9 12h8.4l.9-12"/>',
  search: '<circle cx="11" cy="11" r="6.4"/><path d="M15.7 15.7 20 20"/>',
  chevron: '<path d="M6.4 9.6 12 15.2l5.6-5.6"/>',
  trophy: '<path d="M8.2 4.4h7.6v3.9a3.8 3.8 0 0 1-7.6 0z"/><path d="M8.2 5.6H5.4v1.6a2.8 2.8 0 0 0 2.9 2.8"/><path d="M15.8 5.6h2.8v1.6a2.8 2.8 0 0 1-2.9 2.8"/><path d="M12 12.1v4.3"/><path d="M8.9 19.6h6.2"/>',
  store: '<path d="M4.4 9.2h15.2l-1-4.4H5.4z"/><path d="M5.6 9.2V19a1 1 0 0 0 1 1h10.8a1 1 0 0 0 1-1V9.2"/><path d="M9.6 20v-5.6h4.8V20"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4.4V9h-4.6"/>',
  // 순환 화살표(가는 선) — 활성 솔리드와 좌표·반경이 완전히 같아 클릭 시 1px도 튀지 않습니다.
  recycle: '<path d="M5.42 9.61A7 7 0 0 1 15.71 6.06"/><path d="M18.58 14.39A7 7 0 0 1 8.29 17.94"/><path d="M18.58 3.84L18.63 8.79L13.69 8.56"/><path d="M5.42 20.16L5.37 15.21L10.31 15.44"/>',
  pin: '<path d="M12 21.2s6.5-6.4 6.5-11.2a6.5 6.5 0 1 0-13 0C5.5 14.8 12 21.2 12 21.2z"/><circle cx="12" cy="9.8" r="2.4"/>',
  /* 중고 탭: 순환 화살표 대신 '주고받기' 두 화살 — 네이버처럼 한눈에 읽히는 단순 심볼 */
  swapSolid: '<g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.6 8.2h13.6"/><path d="M19.9 15.8H6.3"/></g><g fill="currentColor" stroke="none"><path d="M14.4 3.6 19.4 8.2 14.4 12.8z"/><path d="M9.6 12.2 4.6 15.8 9.6 19.4z"/></g>',
  calendar: '<rect x="3.6" y="5.2" width="16.8" height="15.2" rx="2.6"/><path d="M3.6 9.8h16.8"/><path d="M8 3.4v3.4M16 3.4v3.4"/><path d="M7.6 13.2h2.2M12 13.2h2.2M16.2 13.2h.2M7.6 17h2.2M12 17h2.2"/>',
  gamepad: '<rect x="2" y="5.6" width="20" height="12.8" rx="6.4"/><path d="M7.6 9.6v4M5.6 11.6h4"/><circle cx="16" cy="10.4" r="1.2"/><circle cx="18.4" cy="12.8" r="1.2"/>',
  ribbon: '<path d="M10.9 9.3C8.4 6.9 5.6 6 4.2 7.4c-1.4 1.5-.4 4.1 1.7 4.8 1.6.6 3.6.1 5-1.7"/><path d="M13.1 9.3c2.5-2.4 5.3-3.3 6.7-1.9 1.4 1.5.4 4.1-1.7 4.8-1.6.6-3.6.1-5-1.7"/><circle cx="12" cy="8.6" r="1.5"/><path d="M11.2 10 8.6 19.6l3-1.3"/><path d="M12.8 10l2.6 9.6-3-1.3"/>',
  mail: '<rect x="3.4" y="5.4" width="17.2" height="13.2" rx="2"/><path d="m4.2 7 7.8 5.6L19.8 7"/>',
  doc: '<path d="M6.4 3.6h7l4.2 4.2v12.6H6.4z"/><path d="M13 3.8v4.4h4.4"/><path d="M9.2 12.4h5.6M9.2 15.8h5.6"/>',
  tag: '<path d="M4.4 12.6 12.6 4.4H20v7.4l-8.2 8.2z"/><circle cx="16.4" cy="7.6" r="1.2"/>',
  box: '<path d="M12 3.2 20 7.7v8.6L12 20.8 4 16.3V7.7z"/><path d="M4 7.7 12 12l8-4.3"/><path d="M12 12v8.8"/>',
  card: '<rect x="7.4" y="4.6" width="9.2" height="14.8" rx="1.6" transform="rotate(-8 12 12)"/><rect x="8.6" y="5.6" width="9.2" height="14.8" rx="1.6"/><path d="M11 10.4h4.6M11 13.4h4.6"/>',
  bulb: '<path d="M9.3 17.2h5.4"/><path d="M10.3 20.2h3.4"/><path d="M12 3.2a6.1 6.1 0 0 1 3.7 10.9c-.5.4-.8.9-.8 1.5h-5.8c0-.6-.3-1.1-.8-1.5A6.1 6.1 0 0 1 12 3.2z"/>',
  clipboard: '<rect x="6" y="4.6" width="12" height="15.8" rx="2"/><path d="M9.4 4.6V3.2h5.2v1.4"/><path d="M9.4 10h5.2M9.4 13.6h5.2"/>',
  share: '<circle cx="17.4" cy="5.8" r="2.6"/><circle cx="6.6" cy="12" r="2.6"/><circle cx="17.4" cy="18.2" r="2.6"/><path d="M8.9 10.8 15.1 7M8.9 13.2l6.2 3.8"/>',
  /* 2026-12-18 UI v2 — 하단 탭 7칸: 네이버처럼 굵고 단순한 단색 심볼 */
  gallery: '<rect x="3.2" y="4.4" width="17.6" height="15.2" rx="3.4"/><circle cx="8.6" cy="9.7" r="1.7"/><path d="M3.9 17.1l5.4-5.2a2.2 2.2 0 0 1 3.1 0l4.4 4.3M14.2 14.6l1.9-1.8a2.2 2.2 0 0 1 3.1 0l1.7 1.6"/>',
  gallerySolid: '<path fill-rule="evenodd" d="M6.4 3.6h11.2a3.6 3.6 0 0 1 3.6 3.6v9.6a3.6 3.6 0 0 1-3.6 3.6H6.4a3.6 3.6 0 0 1-3.6-3.6V7.2a3.6 3.6 0 0 1 3.6-3.6zm2 3.2a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2zM3.6 17.4l5.2-5a2.4 2.4 0 0 1 3.4 0l4.2 4.1 1.6-1.5a2.4 2.4 0 0 1 3.2-.1v2.9a2.5 2.5 0 0 1-2.5 2.5H6.3a2.6 2.6 0 0 1-2.7-2.5z"/>',
  sliders: '<path d="M3.8 7.4h8.6M17.4 7.4h2.8M3.8 16.6h2.9M11.5 16.6h8.7"/><circle cx="15.2" cy="7.4" r="2.2"/><circle cx="8.2" cy="16.6" r="2.2"/>',
  slidersSolid: '<g fill="currentColor" stroke="none"><circle cx="15.2" cy="7.4" r="3"/><circle cx="8.2" cy="16.6" r="3"/></g><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M3.8 7.4h8.4M18.2 7.4h2M3.8 16.6h1.4M11.2 16.6h9"/></g>',
  download: '<path d="M12 4v10.4"/><path d="M8 11l4 4 4-4"/><path d="M4.8 18.6h14.4"/>',
  /* 네이버 스타일 하단 탭: 선택된 탭은 꽉 채운 솔리드 Glyph */
  homeSolid: '<path d="M12 2.9 21.1 9.9v8.9a2.1 2.1 0 0 1-2.1 2.1h-4.4v-6.2H9.4v6.2H5a2.1 2.1 0 0 1-2.1-2.1V9.9z"/>',
  // 꽉 찬 원 안에 순환 화살표를 뚫어 만든 솔리드(다른 솔리드 탭과 대비가 확실)
  // 순환 화살표(굵은 선 + 채운 화살촉) — 바깥 원 없이 화살표 두 개만으로 채운 솔리드
  recycleSolid: '<g fill="none" stroke="currentColor" stroke-width="2.85" stroke-linecap="round"><path d="M5.42 9.61A7 7 0 0 1 15.71 6.06"/><path d="M18.58 14.39A7 7 0 0 1 8.29 17.94"/></g><g fill="currentColor" stroke="none"><path d="M18.63 8.79L18.58 3.84L13.69 8.56Z"/><path d="M5.37 15.21L5.42 20.16L10.31 15.44Z"/></g>',
  pinSolid: '<path fill-rule="evenodd" d="M12 2.6a7.1 7.1 0 0 0-7.1 7.1C4.9 15.3 12 21.6 12 21.6s7.1-6.3 7.1-11.9A7.1 7.1 0 0 0 12 2.6zm0 9.8a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6z"/>',
  calendarSolid: '<path fill-rule="evenodd" d="M7.8 2.8a1.05 1.05 0 0 1 1.05 1.05v.75h6.3v-.75a1.05 1.05 0 1 1 2.1 0v.85h.35A2.6 2.6 0 0 1 20.2 7.3v1.2H3.8V7.3A2.6 2.6 0 0 1 6.4 4.7h.35v-.85A1.05 1.05 0 0 1 7.8 2.8zM3.8 10.1h16.4v7.6a2.6 2.6 0 0 1-2.6 2.6H6.4a2.6 2.6 0 0 1-2.6-2.6zm3.4 2.8h2.3v2.3H7.2zm4.4 0h2.3v2.3h-2.3zm4.4 0h1.6v2.3h-1.6zM7.2 16.3h2.3v2.3H7.2zm4.4 0h2.3v2.3h-2.3z"/>',
  cartSolid: '<path d="M2.9 3.3c.55 0 1.02.4 1.1.95l.28 1.5h13.6c.72 0 1.26.68 1.1 1.38l-1.35 6.2a2.4 2.4 0 0 1-2.34 1.88H9.2a2.4 2.4 0 0 1-2.35-1.9L4.7 5.85H2.9a1.1 1.1 0 0 1 0-2.2zM9.4 18.1a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zm7.8 0a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5z"/>',
  userSolid: '<circle cx="12" cy="7.9" r="4.1"/><path d="M11.9 13.9c-4.15 0-7.4 2.4-8.15 5.75-.18.82.47 1.55 1.3 1.55h13.7c.84 0 1.49-.73 1.31-1.55-.75-3.35-4-5.75-8.16-5.75z"/>'
};
function icon(name, size, opts) {
  const filled = String(opts || "").indexOf("fill") >= 0 || /Solid$/.test(String(name));
  const s = size || 20;
  return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="' + (filled ? "currentColor" : "none") +
    '" stroke="' + (filled ? "none" : "currentColor") + '" stroke-width="' + (filled ? 0 : 2.1) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || "") + '</svg>';
}
function hydrateIcons(root) {
  const scope = root || document;
  scope.querySelectorAll("[data-icon]").forEach(el => {
    const name = el.getAttribute("data-icon");
    const size = Number(el.getAttribute("data-size")) || 20;
    el.innerHTML = icon(name, size, el.getAttribute("data-fill") || "");
    el.removeAttribute("data-icon");
  });
}


function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
// 외부에서 온 URL(상품·몰·중고 매물·제보 링크)을 href/src 에 넣기 전에 http(s) 인지 확인합니다.
// javascript:·data: 같은 스킴이 앵커에 들어가 클릭 시 실행되는 것을 막습니다.
function safeUrl(u) {
  const s = String(u == null ? "" : u).trim();
  if (!s) return "";
  try {
    const p = new URL(s, location.href);
    if (p.protocol === "http:" || p.protocol === "https:") return p.href;
  } catch (e) {}
  return "";
}
function jsq(s) { return String(s == null ? "" : s).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/</g, "\\x3C"); }

// ---- 상품 아이디 해석 / 스냅샷 캐시 (ITEMS + LIVE_ITEMS + localStorage 메타) ----
const META_PREFIX = "kd_item_meta_";
const META_FIELDS = ["id", "cat", "sub", "catLabel", "code", "tag", "badges", "title", "release", "summary", "specs", "now", "orig", "low", "high", "avg", "history", "thumbUrl", "img", "url", "sourceUrl", "malls"];

function metaKey(id) { return META_PREFIX + id; }

function snapshotItem(it) {
  if (!it || !it.id) return null;
  const snap = {};
  META_FIELDS.forEach(k => { if (it[k] !== undefined) snap[k] = it[k]; });
  if (!snap.thumbUrl && snap.img) snap.thumbUrl = snap.img;
  return snap;
}

function rememberItem(it) {
  const snap = snapshotItem(it);
  if (!snap) return;
  try { localStorage.setItem(metaKey(snap.id), JSON.stringify(snap)); } catch {}
}

function getMetaItem(id) {
  try {
    const raw = localStorage.getItem(metaKey(id));
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || !obj.id) return null;
    if (!obj.thumbUrl && obj.img) obj.thumbUrl = obj.img;
    return obj;
  } catch { return null; }
}

function metaItems() {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(META_PREFIX)) continue;
      const it = getMetaItem(k.slice(META_PREFIX.length));
      if (it) out.push(it);
    }
  } catch {}
  return out;
}

// ITEMS + LIVE_ITEMS + 찜/장바구니 스냅샷을 아이디 기준으로 중복 없이 합친다.
function allItems() {
  const map = new Map();
  const add = it => { if (it && it.id && !map.has(it.id)) map.set(it.id, it); };
  ITEMS.forEach(add);
  LIVE_ITEMS.forEach(add);
  metaItems().forEach(add);
  return Array.from(map.values());
}

function isFaved(id) { return localStorage.getItem("kd_fav_" + id) === "1"; }
function isInCart(id) { return localStorage.getItem("kd_cart_" + id) === "1"; }
function targetOf(id) { return Number(localStorage.getItem("kd_target_" + id) || 0) || 0; }

function countLocal(prefix) {
  let n = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix) && localStorage.getItem(k) === "1") n++;
    }
  } catch {}
  return n;
}

// ---- 잡다한 부속품 필터 ----
const ACCESSORY_WORDS = ["보호필름", "필름", "케이스", "스티커", "거치대", "케이블", "파우치", "스트랩", "키캡", "커버", "클리너", "마우스패드", "장패드", "젠더", "브라켓", "홀더", "먼지필터", "나사", "교체용", "호환품", "리필", "소모품", "니퍼", "커터칼", "먹선펜", "서페이서", "사포", "접착제", "도색", "에어브러시", "데칼", "슬리브"];
// 남자 키덜트 구매 전환이 높은 키워드에 상단 가산점
const HOT_KEYWORDS = [
  { re: /스타워즈|스타\s*워즈/i, w: 30 },
  { re: /테크닉/i, w: 24 },
  // 그래픽카드는 가격비교에 물량이 워낙 많아 가중치를 낮춥니다(상단 독점 방지).
  { re: /rtx\s*50\d0|rtx\s*40\d0|rtx\s*5080|rtx\s*5070|rtx\s*4070|지포스|그래픽카드/i, w: 8 },
  // 데스크테리어는 물량이 적어 상단에 섞이도록 가산합니다.
  { re: /모니터암|데스크\s*매트|데스크\s*패드|데스크\s*조명|장식장|진열장|케이블\s*정리/i, w: 18 },
  { re: /스위치\s*2|switch\s*2/i, w: 26 },
  { re: /ps5|플레이스테이션\s*5|플스\s*5/i, w: 20 },
  { re: /핫토이/i, w: 24 },
  { re: /건프라|건담|프라모델|반다이|\brg\b|\bmg\b/i, w: 22 },
  // 조이드(코토부키야·타카라토미) 정품 프라모델 — 골프 T-ZOID 는 isGolfNoise 가 먼저 걸러 냅니다.
  { re: /조이드|zoids|코토부키야|타카라토미/i, w: 20 },
  // 카드 슬리브·탑로더·덱케이스 (카드 탭 '슬리브·용품')
  { re: /카드\s*슬리브|포카\s*슬리브|탑로더|탑\s*로더|덱케이스|덱\s*케이스|드래곤\s*쉴드|카드\s*바인더/i, w: 14 },
  { re: /원피스|드래곤볼|루피|귀멸|나루토|마블|아이언맨/i, w: 16 },
  { re: /y700|게이밍\s*태블릿|리전\s*탭|legion\s*y/i, w: 18 },
  { re: /올레드|oled/i, w: 14 },
  { re: /레고/i, w: 12 },
  { re: /듀얼센스|아이패드\s*프로|울트라기어|스탠바이미/i, w: 9 },
  // 2026-12-08 리서치(notes_trend_research.md) — 지금 실제로 결제되는 남성 키덜트 상품
  { re: /42213|브롱코/i, w: 34 },
  { re: /77256|타임머신/i, w: 34 },
  { re: /75639|고잉\s*메리호/i, w: 34 },
  { re: /10316|리븐델|반지의\s*제왕/i, w: 36 },
  { re: /21333|별이\s*빛나는\s*밤|반\s*고흐/i, w: 32 },
  { re: /11377|미나스\s*티리스|바라두드/i, w: 30 },
  { re: /mgsd|크샤트리아/i, w: 36 },
  { re: /아크릴\s*(?:진열장|케이스|장식장)|피규어\s*진열장|계단형/i, w: 26 },
  { re: /자석축|래피드\s*트리거|\bF108\b|독거미|aula/i, w: 20 },
  { re: /G\s*PRO\s*X2|VXE\s*R1|슈퍼\s*스트라이크/i, w: 16 },
  // 2026-12-09 네이버·쿠팡 남자 키덜트 인기 상품 정찰(사용자 지시) — 지금 실제로 결제되는 대세 품목 가산
  { re: /스피드\s*챔피언|speed\s*champions?|77256|77254|77243|타임머신|레드불\s*(?:F1|레이싱)/i, w: 30 },
  { re: /레고\s*원피스|lego\s*one\s*piece|75639|고잉\s*메리호/i, w: 30 },
  { re: /레고\s*포켓몬|lego\s*pok[eé]mon|72151|72168/i, w: 28 },
  { re: /닌자고|ninjago|71866|71860|15\s*주년/i, w: 24 },
  { re: /mgsd|지쿠악스|gquuuuuux|발바토스|캘리번|레제|그란디스타/i, w: 26 }
];
const LOW_VALUE_RE = /보호필름|필름|케이스|스티커|거치대|케이블|파우치|스트랩|키캡|니퍼|도색|사포|접착제|먼지|리필|커버|클리너|마우스패드|장패드|소모품|교체용/i;
// 남성 키덜트 취향이 아닌 아이돌·저연령 팬덤 굿즈는 인기순에서 강하게 후순위로 보냅니다.
const FANDOM_DOWN_RE = /BTS|방탄|타이니탄|티니탄|아이돌|티니핑|하츄핑|산리오|카카오프렌즈|라인프렌즈|레고\s*[®™]?\s*프렌즈|lego\s*[®™]?\s*friends|뽀로로|핑크퐁|헬로키티|마이멜로디|쿠로미|시나모롤|포차코|잔망루피|벨리곰|춘식이|망그러진곰|최고심|몰랑|브레드이발소|치이카와|먼작귀|미니특공대|제트캅|터닝메카드|헬로카봇|또봇|옥토넛|타요|에네스코|enesco|로메로\s*브리토|britton|디즈니\s*스노우볼|도자기\s*인형|인테리어\s*피규어|미키\s*마우스\s*(?:인형|피규어|오브제|장식품?|스노우볼|도자기)|동물의\s*숲\s*에디션|동숲\s*에디션|micro\s*sd|마이크로\s*sd|microsd/i;
const KEYIDULT_BOOST_RE = /원신|붕괴|스타레일|블루\s*아카이브|니케|봇치|귀멸|주술회전|진격의\s*거인|메탈\s*빌드|메탈빌드|핫토이|레고\s*스타워즈|RTX|올레드|스위치\s*2/i;
// ── 여성 키덜트 모드(Beta) ─────────────────────────────────────
// 기본은 지금의 남성 취향 큐레이션입니다. 베타에서만 토글이 생기고,
// 켜면 액센트가 로즈로 바뀌며 산리오·치이카와·실바니안 같은 캐릭터 굿즈가 상위로 옵니다.
let FEMALE_MODE = false;
const FEM_KEY_RE = /산리오|치이카와|실바니안|젤리캣|케어베어|care\s*bears?|몬치치|지브리|보태니컬|디즈니|큐포스켓|동물의\s*숲|동물의숲|커비|가나디|가챠|가샤폰|팝마트|라부부|크라이베이비|넨도로이드|키링|백참|헬로키티|마이멜로디|쿠로미|시나모롤|포차코|폼폼푸린|미피|봉제|인형|프린세스|공주|큐티|파스텔|리락쿠마|다마고치|쿠지|아크릴\s*스탠드|레고\s*플라워|레고\s*아이콘\s*보태니컬|포켓몬|pok[eé]mon|피카츄|이부이|티니핑|로지텍|오로라|MX\s*Keys|AULA|렉슨|G715|G705|포카드|포토카드|파샤코레|웨하스|하이큐|귀멸|주술회전|프리렌|은혼|블루록|문호\s*스트레이독스|도쿄\s*리벤저스|명탐정\s*코난|사카모토\s*데이즈|진격의\s*거인|헌터\s*[xX×]\s*헌터|나츠메|앙스타|앙상블\s*스타|프로세카|프로젝트\s*세카이|카드캡터|세일러문|스파이\s*패밀리/i;
// 여성 모드에서 걸러 낼 남성향 피규어·프라모델 라인. 캐릭터명(다스베이더·스톰트루퍼)과
// 제조사(반다이)는 '스타워즈'·'건담' 없이 제목만 적히는 일이 많아 따로 넣습니다.
// '반다이'는 치이카와·산리오 가챠도 만들기 때문에 단독으로 막으면 여성 탭이 비어 버립니다.
// 그래서 반다이는 로봇·프라모델·스타워즈 계열과 붙은 때만 남성 라인으로 봅니다.
const FEM_MALE_RE = /건담|건프라|프라모델|핫토이|반다이\s*(?:건담|건프라|프라모델|다스베이더|스톰트루퍼|제다이|스타워즈|액션|로봇|메카)|다스베이더|스톰트루퍼|클론\s*트루퍼|제다이|만달로리안|스타워즈|그래픽카드|지포스|rtx\s*\d|라데온|기계식|워해머|밀리터리|드론|SSD|CPU|메인보드|테크닉|스피드\s*챔피언|플스|ps5|\bddr[45]\b|데스크탑\s*램|모니터|키보드|마블|어벤져스|아이언맨|스파이더맨|배트맨|조커|토르|헐크|타노스|데드풀|울버린|(?<![A-Za-z])DC(?![A-Za-z])|에반게리온|트랜스포머|드래곤볼|원피스|나루토|블리치|가면라이더|울트라맨|닌자고|베이블레이드|카봇|또봇|공룡|파워레인저/i;
// 여성 모드 목록에서 빼는 노이즈 — TV·PC부품·스포츠 카드·생필품/의류.
// 단, 사용자가 '컴퓨터' 탭을 직접 고른 경우에는 PC부품을 막지 않습니다.
const FEM_HW_NOISE_RE = /올레드|OLED|QLED|나노셀|텔레비전|\bTV\b|TV\s*(?:거치|스탠드|받침)|그래픽카드|지포스|\bRTX\b|\bGTX\b|라데온|라이젠|인텔\s*코어|메인보드|파워서플라이|파워\s*서플라이|모니터암|모니터\s*받침|데스크탑\s*본체|컴퓨터\s*본체|게이밍\s*노트북|G\s*PRO|래피드\s*트리거/i;
const FEM_SPORT_CARD_RE = /\bNBA\b|파니니|panini|\bMLB\b|\bKBO\b|\bEPL\b|프리미어\s*리그|탑스|topps|프리즘|유희왕|yu-?gi-?oh|\bOCG\b|매직\s*더\s*개더링|\bMTG\b|디지몬|원피스\s*카드|스포츠\s*카드|농구\s*카드|야구\s*카드|축구\s*카드/i;
const FEM_DAILY_NOISE_RE = /휴지|화장지|롤티슈|물티슈|키친타올|티슈|\d+\s*롤|세제|섬유유연제|기저귀|생리대|샴푸|바디워시|치약|마스크|양말|팬티|속옷|잠옷|의류|후드티|맨투맨|티셔츠|수건|타월|르꼬끄|골드라벨|프리미엄\s*레드|뽑아쓰는|차량용|목쿠션|배기\s*팬츠|팬츠|레깅스|운동화|스니커즈|샌들|슬리퍼|크록스|클로그|부츠|장화|콰트로포르테|서스펜션|스윙\s*암|브레이크\s*패드|엔진오일|머플러|타이어|범퍼|사이드미러|자동차\s*부품|정품\s*부품/i;
// 휴지·생필품 '세트'는 상품명에 휴지·티슈가 없어도(예: 마이티슈 '헬로키티 큐티세트') 여성 모드에서 차단합니다.
const FEM_BASIC_GOODS_RE = /큐티\s*세트|프리미엄\s*세트|마이티슈|모나리자|깨끗한나라|크리넥스|잘풀리는집|미용\s*티슈|곽\s*티슈|롤\s*휴지|3\s*겹|천연\s*펄프|엠보싱|화장지|키친\s*타올|두루마리|아이티씨|핑크리본|블루세트|핑크세트|그린세트|퍼플세트|골드세트|실버세트|롤휴지|물티슈|곽티슈/i;
// 번역투 중국 직구 잡화·의류 — 여성 최저가·인기순 상단에서 크게 감점합니다(제외는 하지 않음).
const FEM_TRANSLATION_JUNK_RE = /장갑|카와이|만화\s*애니메이션|플러시\s*장갑|크로스백|백팩|슬리퍼|양말|잠옷|파자마|모자|우산|에코백|필통|수첩/i;
// 학용품(샤프·볼펜·플래너)과 16EA·30개입 같은 도매 묶음은 캐릭터가 붙어도 피규어·가챠·굿즈가 아니라 여성 목록·AD에서 뺍니다.
const FEM_STATIONERY_NOISE_RE = /샤프|볼펜|만년필|필통|필기구|학용품|문구\s*세트|사무용품|플래너|다이어리|공책|노트(?!\s*북)|색연필|크레파스|형광펜|지우개|수정테이프|스티커\s*북|미술\s*용품|연필/i;
// 수납·정리·진열 잡화 — 여성 홈·목록 상단에 올리지 않습니다(2026-12-09 사용자 지시: 웰컴 상단 '회전 투명 아크릴 정리함·주얼리 진열장').
const FEM_STORAGE_JUNK_RE = /정리함|수납함|수납\s*박스|수납\s*장|진열장|진열대|주얼리\s*(?:정리|진열|보관|케이스)|디스플레이\s*(?:박스|케이스|장)|쇼케이스|보관함|서랍\s*정리|책상\s*정리|회전\s*(?:투명\s*)?(?:정리|진열)/i;
const FEM_BULK_RE = /(?:^|[^0-9])\d{2,}\s*(?:EA|ea|개입|입|매|장|팩|봉|박스)/;
// 여성 '최저가' 홈 상단: 게임 타이틀·본체·TCG 박스는 각자의 탭에서 보여 주고 홈에서는 뺍니다.
const FEM_HOME_NOISE_RE = /닌텐도\s*스위치|스위치\s*2\s*에디션|게임\s*타이틀|플레이스테이션|\bps5\b|엑스박스|xbox|\bTCG\b|트레이딩\s*카드|부스터\s*(?:박스|팩)|스칼렛|바이올렛|카드\s*(?:팩|박스)/i;
// 캐릭터 브랜드라도 '세트'만 있고 굿즈 형태가 전혀 없으면 생활용품(휴지 등)으로 봅니다.
const FEM_GOODS_KEEP_RE = /인형|피규어|키링|키홀더|마스코트|봉제|가챠|쿠지|레고|블록|파우치|무드등|케이스|텀블러|접시|가방|스티커|아크릴/i;
// ── 캐릭터 탭 낚시·패션 잡화 노이즈 (2026-12-08 사용자 지시) ─────────────
// ① '가나디'처럼 캐릭터명에 반려동물·견종 단어만 끼워 넣어 검색에 걸리게 만든 비브랜드 스팸
//    (현관매트·화장실매트·말티즈 쿠션·닥스훈트 가죽 차키링 등).
//    정식 브랜드·콜라보(스파오·모란카노·롯데제과·보다나·로이체·나안아·듀아아)는 반려동물 단어가 붙어도 그대로 둡니다.
const NOISE_CHAR_RE = /가나디|ganadi|치이카와|ちいかわ|산리오|시나모롤|쿠로미|마이멜로디|포차코|헬로키티|젤리캣|라부부|크라이베이비|몬치치|실바니안|미피|리락쿠마|먼작귀|하치와레|한교동|디즈니|포켓몬|피카츄|키즈키즈/i;
const PET_STRONG_RE = /댕댕이|댕댕|멍뭉이|반려동물|반려견|반려묘|애견|냥이|말티즈|닥스훈트|포메라니안|푸들|시바견|웰시코기|바둑이|치와와|비숑|스피츠|진돗개|시츄|요크셔테리어|골든리트리버|래브라도|푸피|puppy|doggy/i;
const PET_WEAK_RE = /강아지|고양이|펫샵|애완견|애완동물|\bpets?\b/i;
const PET_SUPPLY_RE = /매트|방석|계단|하우스|하네스|목줄|리드줄|배변|패드|사료|간식|츄르|캣타워|스크래처|이동장|켄넬|노즈워크|산책|미끄럼방지|쿠션|베개|바디필로우|플러시|자동차|차량|대시보드|내비게이션/i;
const COLLAB_BRAND_RE = /스파오|SPPG|SPRLG|SPFZ|모란카노|롯데제과|보다나|로이체|나안아|듀아아/i;
// 정식 라이선스 제품 신호(제조사·캐릭터 브랜드) — 반려동물 단어·유아 완구 단어가 섞여도 정품 굿즈라면 그대로 둡니다.
const LICENSE_BRAND_RE = /산리오|헬로키티|마이멜로디|쿠로미|시나모롤|포차코|폼폼푸린|한교동|키즈키즈|산엑스|세키구치|반다이|타카라토미|굿스마일|반프레스토|팝마트|디즈니|disney|미키|미니마우스|픽사|토이스토리|포켓몬|피카츄|치이카와|먼작귀|하치와레|젤리캣|미피|리락쿠마|몬치치|라부부|크라이베이비|실바니안/i;
const KEYRING_WORD_RE = /키링|키홀더|키\s*홀더|키체인|백참|가방고리|가방\s*고리|열쇠고리|열쇠\s*고리|키지갑|키\s*지갑|키케이스|키\s*케이스/i;
function isPetBaitNoise(title) {
  const t = String(title || "");
  if (!t || !NOISE_CHAR_RE.test(t)) return false;
  if (COLLAB_BRAND_RE.test(t) || LICENSE_BRAND_RE.test(t)) return false;
  if (PET_STRONG_RE.test(t)) return true;
  return PET_WEAK_RE.test(t) && (PET_SUPPLY_RE.test(t) || KEYRING_WORD_RE.test(t));
}
// ② 명품·패션 키링/백참, 자동차 스마트키 케이스처럼 키덜트 캐릭터와 무관한 잡화.
//    캐릭터·정식 콜라보 키링은 브랜드 단어가 섞여도 그대로 둡니다.
const FASHION_CHARM_BRAND_RE = /루이비통|프라다|버버리|구찌|보테가베네타|샤넬|에르메스|미우미우|셀린느|디올|발망|헤지스|폴스미스|생로랑|니나스파리|라일리|코치|마이클코어스|몽블랑|페라가모|발렌시아가|지방시|톰브라운|막스마라|에트로|베르사체|네파|아디다스|나이키|노스페이스|컨버스|뉴발란스|디스커버리|챔피언|타미힐피거|지오다노|유니클로|스콰즈|엘케이트/i;
const AUTO_ACCESSORY_RE = /스마트키|차키|자동차|차량|키케이스|키\s*케이스|키지갑|키\s*지갑|대시보드|핸들/i;
const FASHION_FORM_RE = /소가죽|천연가죽|인조가죽|가죽|레더|폭스퍼|폭스\s*퍼|퍼\s*키링|밍크|진주|리본\s*키링|쁘띠|스카프/i;
function isFashionCharmNoise(title) {
  const t = String(title || "");
  if (!t || !KEYRING_WORD_RE.test(t)) return false;
  if (NOISE_CHAR_RE.test(t) || COLLAB_BRAND_RE.test(t) || LICENSE_BRAND_RE.test(t)) return false;
  if (FASHION_CHARM_BRAND_RE.test(t)) return true;
  if (AUTO_ACCESSORY_RE.test(t)) return true;
  return FASHION_FORM_RE.test(t);
}
// ③ 유아·아동 완구와 애착인형 (뽀로로·콩순이·티니핑·핑크퐁·위시캣·손인형 등).
//    젤리캣·미피처럼 키덜트가 실제로 사는 캐릭터 브랜드는 '애착인형'이라는 단어가 있어도 남깁니다.
const INFANT_TOY_RE = /티니핑|하츄핑|뽀로로|핑크퐁|아기상어|콩순이|위시캣|엉덩이탐정|꼬마버스|타요|터닝메카드|헬로카봇|또봇|옥토넛|미니특공대|브레드이발소|슈퍼윙스|누리토이즈|매직캐슬|손가락인형|손인형|애착인형|퍼피구조대|포우패트롤|paw\s*patrol|로블록스|rob[l]?ox/i;
function isInfantToyNoise(title) {
  const t = String(title || "");
  if (!t || !INFANT_TOY_RE.test(t)) return false;
  return !(NOISE_CHAR_RE.test(t) || COLLAB_BRAND_RE.test(t) || LICENSE_BRAND_RE.test(t));
}
// ④ 캐릭터 이름만 붙은 매트·러그 같은 생활잡화(가나디 발매트·현관매트).
const CHAR_HOME_NOISE_RE = /발매트|현관매트|화장실매트|주방매트|욕실매트|러그|카페트|발판|욕실화/i;
function isCharHomeNoise(title) {
  const t = String(title || "");
  if (!t || !NOISE_CHAR_RE.test(t) || !CHAR_HOME_NOISE_RE.test(t)) return false;
  return !(COLLAB_BRAND_RE.test(t) || LICENSE_BRAND_RE.test(t));
}
function isKidultNoiseTitle(title) {
  return isPetBaitNoise(title) || isFashionCharmNoise(title) || isInfantToyNoise(title) || isCharHomeNoise(title) || isKeywordSpamTitle(title);
}
// 캐릭터 이름을 열 개씩 붙여 노출만 노리는 키워드 도배·아동용 잡화 상품(2026-12-09 지시).
function isKeywordSpamTitle(title) {
  const t = String(title || "");
  if (!t) return false;
  if (/키움하우스|유아\s*장난감|어린이\s*장난감|아동\s*장난감|펜토미노|원목\s*퍼즐/i.test(t)) return true;
  const toks = ["루피", "나미", "쵸퍼", "조로", "우소프", "에이스", "프랭키", "브룩", "로빈", "피카츄", "리자몽", "탄지로", "네즈코", "젠이츠", "이노스케", "고죠", "스쿠나", "메구미"];
  let n = 0;
  for (const x of toks) if (t.indexOf(x) >= 0) n += 1;
  return n >= 5;
}
// 화장품·뷰티는 키덜트 상품이 아니므로 광고·상품 목록 어디에도 넣지 않습니다.
const COSMETIC_NOISE_RE = /핸드크림|립밤|립스틱|립글로스|립\s*케어|바디워시|바디로션|로션|샴푸|컨디셔너|선크림|선스프레이|선케어|클렌징|화장품|마스크팩|에센스|세럼|토너|향수|퍼퓸|핸드워시|비누|치약|네일|매니큐어|아이섀도|파운데이션|쿠션\s*팩트|미스트|보습크림|수분크림|아이크림|앰플|클렌저|바디크림|헤어\s*에센스|트리트먼트|멀티\s*컬러\s*파우더|파우더|팩트|블러셔|컨실러|아이브로우|아이라이너/i;
// 여성 모드 광고는 여성 굿즈(캐릭터 인형·가챠·쿠지·키링 등)만 노출합니다.
const FEM_AD_GOODS_RE = /치이카와|산리오|시나모롤|쿠로미|마이멜로디|헬로키티|포차코|폼폼푸린|실바니안|라부부|젤리캣|케어베어|care\s*bears?|팝마트|크라이베이비|가챠|가샤폰|쿠지|인형|봉제|키링|키홀더|마스코트|미피|디즈니|지브리|블루록|넨도로이드|아크릴\s*스탠드|포토카드|파샤코레|웨하스|다마고치|티니핑|몬치치|카드캡터|세일러문/i;
// '데코·코디·세트'처럼 넓은 단어는 생필품 맥락(휴지·티슈·롤·펄프·겹)에서만 막습니다 — 데스크테리어 '데코' 상품은 살립니다.
const FEM_BASIC_CTX_RE = /휴지|티슈|곽|롤|펄프|겹|엠보싱|생필품|주방|욕실|화장실/i;
// 생필품이어도 캐릭터 굿즈 형태(티슈케이스·케이스·홀더·무드등 등)면 여성 모드에 남깁니다.
const FEM_NOISE_KEEP_RE = /케이스|커버|홀더|디스펜서|장식|소품|피규어|인형|키링|키홀더|스티커|무드등|미니어처|굿즈|오브제/i;
// 여성 모드 레고 탭: 남성 취향 라인은 빼고 보태니컬·디즈니·프렌즈·동물의 숲·포켓몬·해리포터·인테리어 위주로.
const FEM_LEGO_NOISE_RE = /스타워즈|star\s*wars|테크닉|technic|스피드\s*챔피언|speed\s*champions?|마블|marvel|어벤져스|아이언맨|스파이더맨|배트맨|batman|(?<![A-Za-z])DC(?![A-Za-z])|닌자고|ninjago|경찰|police|소방|fire\s*(?:brigade|truck|engine)|몬스터잼|monster\s*jam|포뮬러|formula|\bF1\b|만달로리언|스톰트루퍼|밀리터리|군대/i;
// 여성 모드 레고 탭이 남기는 라인(제목에 이 키워드가 있으면 남성 라인과 겹쳐도 유지).
const FEM_LEGO_KEEP_RE = /보태니컬|botanical|플라워|꽃|장미|난초|분재|다육|튤립|해바라기|디즈니|disney|프린세스|공주|겨울왕국|엘사|스티치|미키|미니마우스|인어공주|라푼젤|프렌즈|friends|동물의\s*숲|동숲|animal\s*crossing|포켓몬|pok[eé]mon|피카츄|이부이|해리\s*포터|호그와트|harry|인테리어|아이콘|아이디어|아트|아키텍쳐|architecture|모듈러|빌딩/i;
// 여성 모드 단독으로 보여 줄 노이즈인지 판정합니다(컴퓨터 탭을 직접 고르면 PC부품은 통과).
function femNoiseTitle(title, cat) {
  const t = String(title || "");
  if (!t) return false;
  // 캐릭터 낚시(반려동물·견종 스팸) · 명품/패션 백참 · 유아 완구는 어느 탭에서도 뺀다.
  if (isKidultNoiseTitle(t)) return true;
  // 게이밍 주변기기(G PRO·래피드트리거)는 '컴퓨터' 탭에서만 보입니다.
  if (cat !== "pc" && /(?:^|\s)G\s*PRO|래피드\s*트리거|게이밍\s*(?:키보드|마우스|헤드셋)/i.test(t)) return true;
  if (cat !== "pc" && FEM_HW_NOISE_RE.test(t) && !(FEM_KEY_RE.test(t) || /파스텔|감성|무드|큐트|러블리/i.test(t))) return true;
  if (FEM_SPORT_CARD_RE.test(t)) return true;
  if (FEM_DAILY_NOISE_RE.test(t) && !FEM_NOISE_KEEP_RE.test(t)) return true;
  // 휴지·생필품 세트(마이티슈 큐티세트·프리미엄 세트·헬로키티 핑크리본 블루세트 등)는 휴지·티슈 단어가 없어도 차단합니다.
  if (FEM_BASIC_GOODS_RE.test(t) && !FEM_NOISE_KEEP_RE.test(t)) return true;
  // 헬로키티·산리오 브랜드라도 '세트'만 있고 인형·피규어·키링·가챠 등 굿즈 형태가 없으면 생활용품으로 차단합니다.
  if (/(헬로키티|산리오|마이멜로디|쿠로미|시나모롤|포차코)/i.test(t) && /세트/.test(t) && !FEM_GOODS_KEEP_RE.test(t)) return true;
  if (/데코|코디/i.test(t) && FEM_BASIC_CTX_RE.test(t) && !FEM_NOISE_KEEP_RE.test(t)) return true;
  // 학용품·필기구 (예: '펜텔 치이카와 에너겔 샤프', '[필박스] ... 볼펜 학용품 30EA')
  if (FEM_STATIONERY_NOISE_RE.test(t)) return true;
  // 16EA·30개입 같은 도매 묶음(카드 슬리브의 '100매'는 카드 용품이라 예외)
  if (cat !== "card" && !/카드|카드게임|슬리브|탑로더|프로텍터|덱케이스|포토카드|\bTCG\b/i.test(t) && FEM_BULK_RE.test(t)) return true;
  // 수납·정리·진열 잡화('회전 투명 아크릴 정리함·주얼리 진열장')는 수집형 굿즈가 아닙니다(2026-12-09).
  // '인형키링·피규어 보관함'처럼 캐릭터·굿즈 단어가 붙어 있어도 전열·수납 용품이면 뺍니다.
  // (카드·포토카드 보관 용품만 카드 탭 정상 상품이라 예외)
  if (FEM_STORAGE_JUNK_RE.test(t) && !/카드\s*보관|포토카드|슬리브|탑로더|콜렉트\s*북|앨범|바인더/i.test(t)) return true;
  // 번역이 깨진 제목(‘'’처럼 따옴표가 비었거나 '…의'로 끊긴 제목)은 화면에 띄우지 않습니다(2026-12-09).
  if (isBrokenTitle(t)) return true;
  return false;
}
// 여성 모드 레고 탭에서 남성 취향 세트를 걸러 냅니다.
function femLegoNoise(title) {
  const t = String(title || "");
  if (!FEM_LEGO_NOISE_RE.test(t)) return false;
  return !FEM_LEGO_KEEP_RE.test(t);
}
// 여성 모드 인기순·핫딜 상단을 채우는 킬러 아이템(치이카와·산리오·블루록·젤리캣·실바니안·팝마트·레고 플라워).
const FEM_FEATURED_RE = /치이카와|ちいかわ|하치와레|우사기|모몬가|쿠리만쥬|젤리캣|케어베어|care\s*bears?|산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|실바니안|팝마트|라부부|크라이베이비|블루록|blue\s*lock|하이큐|넨도로이드|룩업|레고\s*(?:보태니컬|플라워|꽃다발|디즈니)|가챠|캡슐/i;
// 여성 인기순 상단 1~20위를 채우는 '수집형 굿즈' 핵심 키워드 — 인형·마스코트·키링·피규어·가챠·쿠지·레고·미니어처.
const FEM_CORE_GOODS_RE = /인형|마스코트|키링|키홀더|피규어|가챠|가샤|쿠지|레고|미니어처|봉제|백참|누이|아크릴\s*스탠드|클리어\s*파일|쿠션/i;
// 여성 '오늘의 핫딜' TOP5 티어 — 가방에 달거나 방에 두는 킬러템 순서
const FEM_HOT_TIERS = [
  /치이카와|ちいかわ|하치와레|우사기|모몬가|쿠리만쥬/i,
  /젤리캣/i,
  /산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디/i,
  /실바니안/i,
  /블루록|blue\s*lock|하이큐|넨도로이드|룩업|레고\s*(?:보태니컬|플라워|꽃다발)/i
];
// 여성 모드 목록 필터 한 곳 — 노이즈와 남성 취향 라인을 빼고 캐릭터·포켓몬·감성 아이템만 남깁니다.
// '컴퓨터' 탭을 직접 고르면 PC부품·노트북·모니터도 그대로 보여 줍니다.
function femBlockedItem(it, cat) {
  if (!FEMALE_MODE) return false;
  const t = String((it && it.title) || "");
  if (femNoiseTitle(t, cat)) return true;
  // 2026-12-10 사용자 지시(IMG_5321): 여성 모드에도 순수 아동용 완구(인형뽑기기계·역할놀이 등)는 올리지 않습니다.
  // 정식 IP 굿즈(치이카와·산리오·실바니안 등 피규어·키링·인형·가챠)는 isToddlerToy 안에서 걸러지지 않습니다.
  if (isToddlerToy(it)) return true;
  if (isCopyModelItem(it)) return true;
  if (cat === "lego" && femLegoNoise(t)) return true;
  // 카드 탭에서는 포켓몬·산리오뿐 아니라 원피스·유희왕·포토카드 같은 실제 카드 상품도 보여 줍니다.
  const cardGoods = cat === "card" && /카드|카드게임|\bTCG\b|부스터|포토|파샤코레|웨하스|슬리브|탑로더|콜렉트북|프로텍터|덱\s*케이스/i.test(t);
  if (cat !== "pc" && !FEM_KEY_RE.test(t) && !cardGoods && (FEM_MALE_RE.test(t) || (it && it.cat === "pc"))) return true;
  // 여성 모드 '최저가'·'전체' 피드는 여성 취향 키워드가 있는 상품만 남깁니다(남성 카탈로그 혼입 방지).
  if ((cat === "hot" || cat === "all") && !FEM_KEY_RE.test(t)) return true;
  // 여성 모드 카드 탭은 포켓몬·산리오 등 캐릭터 카드 위주로만 보여 줍니다(카드 슬리브·탑로더 같은 카드 용품은 예외).
  if (cat === "card" && CARD_ACC_NOISE_RE.test(t)) return true;
  // 2026-12-08: 카드 탭에는 '카드 신호'가 있는 상품만 — 팝마트 피규어·스피커가 카드 탭에 섞이던 문제.
  if (cat === "card" && !/카드|포토|파샤코레|웨하스|TCG|부스터|트레이딩|슬리브|탑로더|콜렉트북|바인더|앨범|아트박스|로모카드|스티커|시트/i.test(t)) return true;
  if (cat === "card" && !FEM_KEY_RE.test(t) && !CARD_ACC_OK_RE.test(t) && !cardGoods) return true;
  // 여성 '최저가' 홈 상단은 캐릭터 굿즈 위주로 — 게임 타이틀·본체·TCG 박스는 홈에서 뺍니다.
  if ((cat === "hot" || cat === "all") && FEM_HOME_NOISE_RE.test(t) && !/인형|피규어|키링|마스코트|가챠|봉제|쿠지/i.test(t)) return true;
  return false;
}
// 만화책 탭: 책·만화책·코믹스·단행본·전권 상품만 남기고 피규어·가챠·완구는 뺍니다.
const BOOK_OK_RE = /만화|코믹|단행본|전권|세트|도서|소설|북|책|권/;
// 악세서리·잡화(목걸이·팔찌·모자·가방 등)는 카드·피규어·레고·만화책 탭에 넣지 않습니다.
// (열쇠고리·키링·아크릴 스탠드처럼 덕질 소품으로 보는 물건은 막지 않습니다. 직접 검색은 허용.)
const ACCESSORY_NOISE_RE = /목걸이|팔찌|반지(?!\s*의\s*제왕)|귀걸이|발찌|초커|펜던트|커플링|볼캡|모자|양말|슬리퍼|가방|백팩|에코백|파우치|지갑|우산/i;
const BOOK_NOISE_RE = /피규어|가챠|가샤|프라모델|건프라|건담|인형|완구|레고|블럭|아크릴|키링|스탠드|포토카드|카드\s*(?:게임|팩|슬리브|프로텍터)|슬리브|티셔츠|후드|가방|머그|쿠션|문구|노트|다이어리|eBook|e-?book|전자\s*책|전자책|리디북스|리디\s*셀렉트|크레마|밀리의\s*서재|오디오북|오디오\s*북|웹소설|직소\s*퍼즐|퍼즐|일러스트\s*도감|도감|작법|드로잉|컬러링|스티커\s*북|\[고화질|\[Mr\.\s*스릴러\]|무삭제판|대여|목걸이|팔찌|반지(?!\s*의\s*제왕)|귀걸이|발찌|초커|펜던트|커플링|볼캡|모자|양말|슬리퍼|가방|백팩|에코백|파우치|지갑|우산|장갑|텀블러|보온\s*컵|목도리|머플러|방한/i;
// 같은 '만화' 글자가 들어가도 책이 아닌 캐릭터 잡화(칫솔컵·쿠키틀·그릇·러그·스티커 등)는 만화책 탭에서 뺍니다(2026-12-09).
const BOOK_GOODS_RE = /칫솔|치약|컵|그릇|접시|쿠키|베이킹|얼음틀|러그|카페트|매트|스티커|자석|파우치|케이스|인형|키링|봉제|쿠션|피규어|아크릴|다이어리|폰케이스|머그|정리함|정리대|거치대|볼펜|형광펜|액자|포스터|달력|캘린더|우산|에코백|식기|화분|장갑|목도리|머플러|방한|텀블러|보온/i;
// 아동·학습만화와 교양서는 만화책 탭에서 뺍니다(일본 만화 단행본 위주). ※ 한국 웹툰·로판(외모지상주의·격기3반·이번 생은 가주가 등)은 허용합니다.
// 2026-12-10: 아동용 게임 코믹스(겜툰 스페셜솔져·좀비고등학교)도 만화책 탭에서 뺍니다.
const BOOK_KIDS_RE = /겜툰|스페셜솔져|좀비\s*고등학교|학습\s*만화|마법천자문|메이플\s*스토리|흔한\s*남매|설민석|에그박사|why\s*[?？]?\s*|\bwhy\b|과학\s*만화|수학\s*만화|역사\s*만화|한국사\s*만화|위인\s*전집|전래\s*동화|명작\s*동화|유아|아동|초등|어린이|그림책|동화책|학습지|문제집|참고서|수험서|자격증|토익|토플|영어\s*교재|영어\s*원서|용선생|그리스\s*로마\s*신화|로마\s*신화|신화\s*\d+|세계사|한국사|고전\s*만화|자두야|쿠키런|브레드이발소|캐치!?\s*티니핑|알사탕|푸바오|삼국지|초한지|만화\s*백과|백과|성경\s*만화|만화\s*성경|고전|수호지|서유기|경제\s*만화|논술|인물\s*만화|만화로\s*보는|교과서/i;
function isBookItem(it) {
  const t = String((it && it.title) || "");
  if (!t) return false;
  if (BOOK_NOISE_RE.test(t)) return false;
  if (BOOK_GOODS_RE.test(t)) return false;
  if (BOOK_KIDS_RE.test(t)) return false;
  return BOOK_OK_RE.test(t);
}
// 성인 키덜트 실수요가 높은 만화 작품 — 만화책 탭 인기순 상단을 이 작품들로 채웁니다(2026-12-10).
const BOOK_HIT_RE = /원피스|주술회전|귀멸의\s*괁날|귀칼|진격의\s*거인|슬램덩크|체인소\s*맨|체인소맨|드래곤볼|드래곤\s*볼|나루토|하이큐|단다단|블루록|최애의\s*아이|스파이\s*패밀리|명탐정\s*코난|베르세르크|죠죠|은혼|원펀맨|도쿄\s*리벤저스|헌터\s*헌터|나츠메|세일러문|카드캡터/i;
// 인형·가챠 탭에 섞여 드는 의류·잡화·가전은 걸러 냅니다(몬치치 콜라보 옷·가방 등).
const FEM_APPAREL_RE = /내의|티셔츠|맨투맨|후드|니트|원피스|셔츠|팬츠|자켓|코트|가디건|슬리브|가방|백팩|비치백|런치백|파우치|지갑|양말|모자|신발|핸디팬|선풍기|넥쿨러|쿨러|가습기|공기청정|화장품|립밤|립스틱|립\s*앤|치크|크림|로션|샴푸|향수|우산|텀블러|머그|카드\s*포켓|폰케이스|이불|침구|타월|수건|헤어롤|캐리어|장패드/i;
// 2030 여성 실구매 트렌드(인형·백참·가챠·데스크테리어·포켓몬) 기반 시드.
// 최저가 첫 화면: 산리오 정품 굿즈 · 치이카와 · 실바니안 · 젤리캣 · 지브리 · 레고 보태니컬/디즈니 · 포켓몬
const FEMALE_PRIORITY_SEEDS = ["치이카와", "산리오", "블루록", "치이카와 인형", "치이카와 가챠", "산리오 가챠", "실바니안", "포켓몬", "레고 보태니컬", "젤리캣", "팝마트", "라부부"];
// 이어서 채우는 시드 — 치이카와 캐릭터·산리오·블루록·백참/가챠 라인과 감성 데스크 주변기기.
const FEMALE_REST_SEEDS = ["치이카와 키링", "치이카와 마스코트", "하치와레 인형", "우사기 인형", "모몬가 인형", "쿠리만쥬", "치이카와 피규어", "시나모롤", "쿠로미", "헬로키티", "블루록 피규어", "블루록 만화책", "미피", "이치방쿠지", "레고 디즈니"];
// 여성 키덜트 모드에서 중고 탭이 기본으로 조회하는 검색어(캐릭터 인형·백참 위주)
const FEMALE_USED_QUERIES = ["젤리캣", "라부부", "크라이베이비", "팝마트", "치이카와", "산리오", "시나모롤", "몬치치", "미피", "실바니안", "지브리", "가챠 피규어", "이치방쿠지", "레고 보태니컬"];
// 여성 모드 전용 카테고리 시드 — 가챠·인형·피규어·데스크테리어·컴퓨터 탭이 비지 않도록 채워 둡니다.
const FEMALE_CAT_BASE = {
  gacha: "팝마트",
  doll: "젤리캣",
  figure: "넨도로이드",
  decor: "무드등",
  lego: "레고 보태니컬",
  pc: "로지텍 오로라",
  card: "포켓몬 카드",
  book: "만화 단행본"
};
const FEMALE_CAT_MULTI = {
  gacha: ["치이카와 가챠", "산리오 가챠", "하치와레", "모몬가", "팝마트", "라부부", "크라이베이비", "캡슐토이", "가샤폰", "가챠 피규어", "이치방쿠지", "쿠지 피규어"],
  doll: ["치이카와 인형", "하치와레 인형", "우사기 인형", "모몬가 인형", "쿠리만쥬", "젤리캣", "실바니안 패밀리", "몬치치", "시나모롤 인형", "쿠로미 인형", "포차코 인형", "미피 인형", "봉제인형", "백참"],
  figure: ["치이카와 피규어", "하치와레 피규어", "산리오 피규어", "블루록 피규어", "실바니안", "지브리 피규어", "넨도로이드", "가나디", "케어베어", "젤리캣", "팝마트", "라부부", "크라이베이비", "몬치치", "미피 인형", "봉제인형", "키링"],
  decor: ["무드등", "파스텔 마우스패드", "파스텔 모니터 받침대", "산리오 데스크", "데스크매트", "로지텍 오로라"],
  lego: ["레고 보태니컬", "레고 디즈니", "레고 프렌즈", "레고 동물의 숲", "레고 포켓몬", "레고 해리포터", "레고 아이디어", "레고 아트"],
  pc: ["로지텍 오로라", "MX Keys Mini", "G715", "G705", "로지텍 리프트", "AULA F75", "렉슨 미나", "화이트 키보드", "파스텔 마우스"],
  game: ["닌텐도 스위치", "동물의 숲", "별의 커비", "포켓몬 스칼렛", "포켓몬 게임"],
  card: ["포켓몬 카드", "원피스 카드", "애니 포토카드", "하이큐 포토카드", "블루록 포토카드", "포토카드", "탑로더", "콜렉트북", "포카 슬리브", "파샤코레", "반다이 웨하스", "산리오 포토카드", "치이카와 카드"],
  book: ["치이카와 만화", "블루록 만화책", "하이큐 만화책", "산리오 만화", "만화 전집", "학습만화", "코믹스 만화책", "카드캡터 체리 만화"]
};
// 여성 모드 '피규어/인형' 탭 — 피규어와 인형을 하나로 합친 하위 칩(요청된 순서)
const FEMALE_SUBCATS = {
  lego: ["전체", "보태니컬", "디즈니", "프렌즈", "동물의 숲", "포켓몬", "해리포터", "인테리어"],
  gacha: ["전체", "캡슐토이", "가샤폰", "이치방쿠지", "팝마트", "랜덤피규어"],
  figure: ["전체", "치이카와", "실바니안", "애니캐릭터", "산리오", "케어베어", "젤리캣", "팝마트", "라부부", "크라이베이비", "몬치치", "미피", "봉제인형", "키링"],
  card: ["전체", "포토카드", "탑로더", "콜렉트북", "슬리브", "파샤코레·웨하스", "포켓몬", "원피스", "산리오", "치이카와"],
  book: ["전체", "하이큐", "은혼", "주술회전", "귀멸의 칼날", "블루록", "스파이패밀리", "명탐정 코난", "최애의 아이", "나츠메 우인장"],
  pc: ["전체", "TV", "태블릿", "키보드", "마우스", "노트북", "모니터", "액세서리"]
};
// 팝마트 지금 매출 축은 라부부가 아니라 개별 IP(스컬판다·히로노·디무·몰리)입니다 — 2026-12-08.
const FEM_POPMART_MATCH = {
  "스컬판다": /스컬판다|skullpanda/i,
  "히로노": /히로노|hirono|小野/i,
  "디무": /디무|dimoo/i,
  "몰리": /몰리|molly(?!\s*커피)/i,
  "트윙클트윙클": /트윙클|twinkle/i,
  "쿠보": /쿠보|kubo/i
};
const FEM_POPMART_QUERY = {
  "스컬판다": "스컬판다",
  "히로노": "히로노",
  "디무": "디무",
  "몰리": "몰리",
  "트윙클트윙클": "트윙클트윙클",
  "쿠보": "쿠보"
};
// 여성 모드 '애니캐릭터' 작품별 소분류 매처
const FEM_ANIME_MATCH = {
  "하이큐": /하이큐|히나타|카게야마|쿠로오/i,
  "주술회전": /주술회전|고죠|이타도리|메구미|스쿠나/i,
  "귀멸의 칼날": /귀멸|탄지로|네즈코|젠이츠|렌고쿠|무잔/i,
  "은혼": /은혼|긴토키|가구라/i,
  "블루록": /블루록|blue\s*lock|이사기|바치라|린/i,
  "스파이패밀리": /스파이\s*패밀리|아냐|로이드|요르|본드/i,
  "지브리": /지브리|ghibli|토토로|하울|치히로|마녀\s*배달부|모노노케/i,
  "명탐정 코난": /명탐정\s*코난|코난|신이치|란\b|괴도\s*키드/i,
  "최애의 아이": /최애의\s*아이|아쿠아|루비|아카네|가나/i,
  "문호 스트레이독스": /문호\s*스트레이독스|다자이|주식|아쿠타가와/i
};
// 여성 모드에서 작품별 소분류로 좁혀 볼 때 쓰는 조회어
const FEM_ANIME_QUERY = {
  "하이큐": "하이큐 피규어",
  "주술회전": "주술회전 피규어",
  "귀멸의 칼날": "귀멸의 칼날 피규어",
  "은혼": "은혼 피규어",
  "블루록": "블루록 피규어",
  "스파이패밀리": "스파이패밀리 피규어",
  "지브리": "지브리 피규어",
  "명탐정 코난": "명탐정 코난 피규어",
  "최애의 아이": "최애의 아이 피규어",
  "문호 스트레이독스": "문호 스트레이독스 피규어"
};
// '피규어/인형' 탭 하위 칩 매처 — 피규어·인형 양쪽 제목을 함께 받습니다.
const FEM_PF_SUB_MATCH = {
  "치이카와": /치이카와|ちいかわ|하치와레|우사기|모몬가|쿠리만쥬|몬몬가/i,
  "실바니안": /실바니안|sylvanian/i,
  "애니캐릭터": /지브리|ghibli|토토로|넨도로이드|nendoroid|룩업|look\s*up|q\s*posket|큐포스켓|하츠네|미쿠|봇치|최애의\s*아이|프리렌|주술회전|귀멸|원신|블루\s*아카이브|스파이\s*패밀리|아냐|하이큐|카드캡터|사쿠라|세일러문|은혼|블루록|문호\s*스트레이독스|도쿄\s*리벤저스|명탐정\s*코난|사카모토\s*데이즈|진격의\s*거인|헌터\s*[xX×]\s*헌터|나츠메|은우|앙상블\s*스타|앙스타|아이돌마스터|프로젝트\s*세카이|프로세카|애니\s*(?:피규어|굿즈)/i,
  "산리오": /산리오|시나모롤|쿠로미|마이멜로디|포차코|헬로키티|폼폼푸린|리락쿠마/i,
  "가나디": /가나디|ganadi|ghandi/i,
  "케어베어": /케어베어|케어\s*베어|care\s*bears?/i,
  "젤리캣": /젤리캣|jellycat/i,
  "팝마트": /팝마트|pop\s*mart/i,
  "라부부": /라부부|labubu/i,
  "크라이베이비": /크라이베이비|cry\s*baby/i,
  "몬치치": /몬치치|monchhichi/i,
  "미피": /미피|miffy/i,
  "봉제인형": /봉제|인형|쿠션|플러시/i,
  "키링": /키링|키홀더|백참|아크릴\s*스탠드/i
};
// 여성 모드 레고 하위 칩별 조회어
const FEMALE_LEGO_SUB_QUERY = {
  "보태니컬": ["레고 보태니컬", "레고 플라워", "레고 장미 꽃다발"],
  "디즈니": ["레고 디즈니", "레고 겨울왕국", "레고 스티치"],
  "프렌즈": ["레고 프렌즈"],
  "동물의 숲": ["레고 동물의 숲"],
  "포켓몬": ["레고 포켓몬"],
  "해리포터": ["레고 해리포터", "레고 호그와트"],
  "인테리어": ["레고 아이콘", "레고 아트", "레고 아이디어"]
};
// 여성 모드에서도 남길 키워드(몬치치·팝마트 등 새 캐릭터 라인 포함)
const FEMALE_SUB_QUERY = {
  "decor|데스크매트·정리": ["파스텔 마우스패드", "데스크매트", "산리오 데스크"],
  "decor|데스크 조명": ["무드등", "파스텔 무드등"],
  "decor|모니터암·거치대": ["모니터 받침대", "파스텔 모니터 받침대"],
  "decor|스피커·오디오": ["미니 스피커", "산리오 스피커"],
  "gacha|캡슐토이": ["가챠", "캡슐토이", "가샤폰", "산리오 가챠", "치이카와 가챠", "포켓몬 가챠"],
  "gacha|랜덤피규어": ["팝마트 라부부", "블라인드 박스", "크라이베이비"],
  "gacha|이치방쿠지": ["이치방쿠지", "쿠지 피규어"],
  "figure|치이카와": ["치이카와 인형", "치이카와 키링", "치이카와 마스코트", "치이카와 피규어", "하치와레 인형", "우사기 인형", "모몬가 인형", "쿠리만쥬", "치이카와 굿즈"],
  "figure|실바니안": ["실바니안", "실바니안 패밀리"],
  "figure|애니캐릭터": ["넨도로이드", "룩업 피규어", "Q posket", "지브리 피규어", "스파이패밀리 아냐", "장송의 프리렌 피규어", "하이큐 피규어", "은혼 피규어", "주술회전 피규어", "귀멸의 칼날 피규어", "블루록 피규어", "문호 스트레이독스", "도쿄 리벤저스 피규어", "명탐정 코난 피규어", "사카모토 데이즈", "진격의 거인 피규어", "헌터헌터 피규어", "최애의 아이 피규어", "나츠메 우인장", "앙스타 굿즈", "프로세카 굿즈", "하츠네 미쿠 피규어", "카드캡터 사쿠라", "세일러문 피규어"],
  "figure|산리오": ["산리오 피규어", "시나모롤 인형", "쿠로미 인형"],
  "figure|가나디": ["가나디 인형", "가나디 키링", "가나디"],
  "figure|케어베어": ["케어베어", "케어베어 인형", "케어베어 피규어", "케어베어 굿즈", "Care Bears"],
  "figure|젤리캣": ["젤리캣"],
  "figure|팝마트": ["팝마트"],
  "figure|라부부": ["라부부"],
  "figure|크라이베이비": ["크라이베이비", "크라이베이비 인형", "CRYBABY", "크라이베이비 피규어"],
  "figure|몬치치": ["몬치치"],
  "figure|미피": ["미피"],
  "figure|봉제인형": ["치이카와 봉제인형", "산리오 봉제인형", "젤리캣 인형", "몬치치 인형", "미피 봉제인형", "리락쿠마 봉제인형", "가나디 인형", "디즈니 봉제인형"],
  "figure|키링": ["치이카와 키링", "산리오 인형 키링", "라부부 키링", "몬치치 키링", "가나디 키링", "미피 키링", "크라이베이비 키링", "리락쿠마 키링"],
  "card|포켓몬": ["포켓몬 카드", "포켓몬 카드 151", "포켓몬 TCG", "포켓몬 카드 박스"],
  "card|원피스": ["원피스 카드", "원피스 카드게임", "원피스 TCG", "원피스 부스터"],
  "card|산리오": ["산리오 카드", "시나모롤 카드", "산리오 포토카드"],
  "card|치이카와": ["치이카와 카드", "치이카와 포토카드"],
  "card|포토카드": ["애니 포토카드", "하이큐 포토카드", "주술회전 포토카드", "귀멸의 칼날 포토카드", "블루록 포토카드", "문호 스트레이독스 포토카드", "도쿄 리벤저스 포토카드", "명탐정 코난 포토카드", "사카모토 데이즈 포토카드", "진격의 거인 포토카드", "헌터헌터 포토카드", "스파이패밀리 포토카드", "최애의 아이 포토카드", "나츠메 우인장 포토카드", "앙스타 포토카드", "프로세카 포토카드", "하츠네 미쿠 포토카드", "카드캡터 사쿠라 카드", "세일러문 카드", "지브리 카드"],
  "card|탑로더": ["탑로더", "35pt 탑로더", "포토카드 탑로더", "탑로더 슬리브", "탑로더 100매"],
  "card|콜렉트북": ["콜렉트북", "포토카드 콜렉트북", "포카 바인더", "포토카드 앨범", "콜렉트북 4포켓"],
  "card|슬리브": ["포토카드 슬리브", "카드 슬리브", "포카 슬리브", "하드 슬리브"],
  "card|파샤코레·웨하스": ["파샤코레", "파샤코레 박스", "파샤코레 앙스타", "파샤코레 블루록", "반다이 웨하스", "웨하스 카드", "치이카와 웨하스", "산리오 웨하스"],
  "card|슬리브·용품": ["카드 슬리브", "포카 슬리브", "탑로더", "카드 프로텍터", "드래곤쉴드", "덱케이스"],
  "doll|봉제인형": ["몬치치 인형", "봉제인형", "시나모롤 인형"],
  "book|전권·세트": ["만화 전권", "만화책 세트"],
  "book|단행본": ["만화 단행본", "코믹스"]
};
// 2026-12-27: 시드 순서를 KST 날짜 기준으로 매일 조금씩 회전(같은 날은 새로고침해도 동일).
function homePrioritySeeds() {
  return kdDayRotate(FEMALE_MODE ? FEMALE_PRIORITY_SEEDS : PRIORITY_SEEDS, FEMALE_MODE ? "fem-priority" : "prio");
}
function homeRestSeeds() {
  return kdDayRotate(FEMALE_MODE ? FEMALE_REST_SEEDS : REST_SEEDS, FEMALE_MODE ? "fem-rest" : "rest");
}
// 아이돌·유아 팬덤 굿즈는 인기순뿐 아니라 목록에서도 제외합니다.
// 스포츠카드(수집 수요가 좁은 Panini·Topps·NBA/NFL 등) — 기본 홈 피드에서 뒤로 보냅니다.
const KD_SPORTS_CARD_RE = /panini|파니니|topps|탑스|upper\s*deck|어퍼덱|nba|nfl|mlb|nhl|hoops|prizm|mosaic|optic|select\s*box|sports\s*card|스포츠\s*카드|야구\s*카드|농구\s*카드|축구\s*카드|KBO\s*카드|K리그\s*카드/i;

const FANDOM_BLOCK_RE = /BTS|방탄|타이니탄|티니탄|티니핑|하츄핑|산리오|카카오프렌즈|라인프렌즈|레고\s*[®™]?\s*프렌즈|lego\s*[®™]?\s*friends|뽀로로|핑크퐁|헬로키티|마이멜로디|쿠로미|시나모롤|포차코|잔망루피|벨리곰|춘식이|망그러진곰|최고심|몰랑|브레드이발소|치이카와|먼작귀|미니특공대|제트캅|터닝메카드|헬로카봇|또봇|옥토넛|타요|에네스코|enesco|로메로\s*브리토|britton|디즈니\s*스노우볼|도자기\s*인형|인테리어\s*피규어|미키\s*마우스\s*(?:인형|피규어|오브제|장식품?|스노우볼|도자기)/i;

// 실제 상품 사진이 있는지 — 사진 없는 상품은 첫 화면에서 빈 사이트처럼 보이므로 후순위로 보냅니다.
// (_noimg: 사진 URL은 있지만 실제 로딩에 실패한 상품. kdImgFail 이 표시합니다.)
// 몰이 내려주는 'No image' 빈 그림(하프클럽·에누리 등의 noimg.gif)은 사진이 없는 것으로 봅니다.
const NO_IMAGE_URL_RE = /no[\s_-]?image|noimg|img[\s_-]?none|default[\s_-]?(?:img|image)|(?:^|[\/_.-])none\.(?:gif|jpe?g|png|webp)|blank\.(?:gif|png)|spacer\.gif|placeholder[\s_-]?img/i;
function isNoImageUrl(u) {
  const s = String(u == null ? "" : u).trim();
  if (!s) return false;
  return NO_IMAGE_URL_RE.test(s);
}
function hasRealImage(it) {
  if (!it || it._noimg) return false;
  const u = String(it.thumbUrl || it.img || "").trim();
  if (!u) return false;
  if (isNoImageUrl(u)) return false;
  return true;
}

// 썸네일 경량화: 네이버 쇼핑/CDN 이미지는 ?type=f400 으로 400px급만 받아 로딩을 크게 줄입니다.
// (실패하는 도메인이 있으면 여기 목록에서 빼면 됩니다. 경로는 그대로 두고 쿼리만 바꿉니다.)
const IMG_RESIZE_HOST_RE = /(?:^|\.)(?:pstatic\.net|phinf\.naver\.com)$/i;
// 이미 자체 CDN에서 300~500px 썸네일을 내려주고 응답이 빠른 대형몰·CDN.
// 실측(2026-12-08, kidultdrop.com): 이 호스트들은 /api/img 프록시 평균 3.0초 vs 직접 로드 평균 0.3초였습니다.
// 여기 있는 호스트는 프록시를 거치지 않고 브라우저가 직접 받습니다(https 원본만 — http는 혼합 콘텐츠 차단).
// 느리거나 깨지는 호스트가 보이면 이 목록에서 빼면 다시 프록시로 갑니다.
const IMG_DIRECT_HOST_RE = /(?:^|\.)(?:pstatic\.net|coupangcdn\.com|enuri\.info|enuri\.com|imweb\.me|esmplus\.com|gmarket\.co\.kr|gmarket\.com|auction\.co\.kr|lotteon\.com|lottemart\.com|ssgcdn\.com|11st\.co\.kr|011st\.com|cloudfront\.net|amazonaws\.com|media-amazon\.com|ssl-images-amazon\.com|shopify\.com|shopifycdn\.com|lego\.com|amiami\.com|cafe24cdn\.net|nhncommerce\.com|aliexpress-media\.com|1kuji\.com|bunjang\.co\.kr)$/i;
function isDirectImgHost(host) {
  const h = String(host || "").toLowerCase();
  return IMG_DIRECT_HOST_RE.test(h) || /(?:^|\.)bandai[\w-]*\.(?:co\.jp|com|kr|net)$/i.test(h);
}
function optImgUrl(u) {
  const s = String(u == null ? "" : u).trim();
  if (!s) return s;
  try {
    const url = new URL(s, location.href);
    // 네이버 CDN은 쿼리만 type=f400 으로 바꿔 400px급을 직접 받습니다(프록시 불필요).
    if (IMG_RESIZE_HOST_RE.test(url.hostname)) {
      const t = url.searchParams.get("type");
      if (!t) { url.searchParams.set("type", "f400"); return url.toString(); }
      // '500_500' 처럼 두 축을 같이 쓰는 표기는 파일마다 만들어 둔 크기가 달라서,
      // f400 으로 바꾸면 404가 나는 최근 업로드분이 있습니다(2026-12-10 실측: f500_500만 존재).
      // 이런 표기는 원본 크기를 그대로 써서 사진이 깨지지 않게 합니다.
      const m = String(t).match(/^f(\d{2,4})$/i);
      if (m && Number(m[1]) > 400) { url.searchParams.set("type", "f400"); return url.toString(); }
      return s;
    }
    if (!/^https?:$/.test(url.protocol) || url.origin === location.origin) return s;
    if (/^\/api\/img/.test(url.pathname)) return s;
    // 에누리 'data/images/service/big' 구경로 사진은 원본이 404인 상품이 섞여 있습니다(2026-12-18 실측).
    // /api/img 프록시가 카탈로그 대표사진으로 되살려 주므로 이 경로만 프록시로 보냅니다(콘솔 404 방지).
    if (/(?:^|\.)enuri\.info$/i.test(url.hostname) && /\/data\/images\/service\//i.test(url.pathname)) {
      return "/api/img?url=" + encodeURIComponent(url.toString());
    }
    // 빠른 대형 CDN은 https면 원본 그대로 직접 로드(가장 빠른 경로).
    if (url.protocol === "https:" && isDirectImgHost(url.hostname)) return s;
    // 그 밖의 개인 전문몰·http 원본만 /api/img 경량 프록시로 받습니다.
    return "/api/img?url=" + encodeURIComponent(url.toString());
  } catch (e) { return s; }
}

// 사진 로딩 실패: 아이콘 자리표시자만 남기고 카드를 목록 뒤로 보냅니다.
function markNoImg(id) {
  const it = allItems().find(x => x.id === id);
  if (it) it._noimg = true;
}

// 썸네일 페이드: 로드가 끝난 이미지만 opacity 0 → 1 (.loaded)
function kdImgLoad(img) {
  try {
    if (!img || !img.classList) return;
    // 이미 브라우저 캐시에서 바로 뜬 사진이면 페이드 없이 0ms에 표시합니다.
    if (img.complete && img.naturalWidth > 0) {
      img.classList.add("instant");
      img.classList.remove("loaded");
      return;
    }
    img.classList.add("loaded");
  } catch (e) {}
}
// ── 같은 상품 병합 키 ────────────────────────────────────────────────
// 판매처 대괄호 태그([온누리북스]·[무료배송]·[국내정품] 등), 홍보 수식어, 띄어쓰기·특수문자만 지웁니다.
// 모델번호(75375)·용량(256GB)·권수(1-23권)·유선/무선 같은 스펙 글자·숫자는 그대로 남겨
// 서로 다른 상품이 한 카드로 합쳐지지 않게 합니다.
const KD_TAG_PROMO_RE = /정품|공식|국내|무료|당일|최저가|특가|세일|할인|새상품|새제품|미개봉|미사용|신품|리퍼|직송|발송|배송|사은품|이벤트|쿠폰|한정\s*수량|재고|판매처|업체/;
const KD_FILLER_RE = /(?:정품|정식품|정식|공식|국내정품|국내발송|국내|당일발송|당일|무료배송|무료|업체직송|사은품|최저가|특가|할인|세일|새상품|새제품|미개봉|미사용|신품|리퍼)/g;
function kdMergeNorm(it) {
  let t = String((it && it.title) || "");
  if (!t) return "";
  // 0) 이 상품을 파는 몰 이름(예: 온누리북스·아이북스)이 제목 앞뒤에 붙어 있으면 지웁니다.
  try {
    const names = Array.isArray(it.malls) ? it.malls.map(m => String((m && m.name) || "").trim()).filter(Boolean) : [];
    const extra = String(it.source || it.tag || "").trim();
    if (extra && extra.length <= 16) names.push(extra);
    names.forEach(function (nm) {
      if (!nm || nm.length < 2) return;
      const esc = nm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      t = t.replace(new RegExp("[\\[(（【]?\\s*" + esc + "\\s*[\\])）】]?", "g"), " ");
    });
  } catch (e0) {}
  // 1) 맨 앞 판매처 태그([온누리북스]·(주)아이북스 등) — 숫자가 든 태그는 모델 표기라 남깁니다.
  let prev = null;
  while (prev !== t) {
    prev = t;
    t = t.replace(/^\s*[[(（【]([^\])）】]{1,24})[\])）】]\s*/, function (m, b) {
      const body = String(b || "").trim();
      if (!body || /\d/.test(body)) return m;
      if (/레고|건담|피규어|카드|세트|박스|만화|프라모델/.test(body)) return m;
      return "";
    });
  }
  // 2) 제목 중간의 홍보 태그([무료배송]·[국내정품]·[당일발송] 등)만 제거
  t = t.replace(/[[(（【]([^\])）】]{1,24})[\])）】]/g, function (m, b) {
    const body = String(b || "").trim();
    if (!body) return " ";
    if (/\d/.test(body)) return m;
    if (KD_TAG_PROMO_RE.test(body)) return " ";
    return m;
  });
  // 3) 홍보 수식어 제거
  t = t.replace(KD_FILLER_RE, " ");
  // 4) 책은 판형·구성 수식어를 지워도 권수·작품명은 그대로 남깁니다.
  t = t.replace(/라이트\s*노블|라이트노벨/g, "라노벨");
  if (/만화|코믹|단행본|라노벨|노벨|전권|전집/.test(t)) {
    t = t.replace(/코믹스|코믹|단행본|만화\s*책|만화책|만화|합본|완결|전권|전집|박스\s*세트|박스|세트|스티커|브로마이드|한정판|초판/g, " ");
    t = t.replace(/(^|\s)책(?=\s|$)/g, " ");
  }
  return t.replace(/\s+/g, " ").trim();
}
// 같은 상품인지 판단하는 최종 키: 판매처·수식어·띄어쓰기·특수문자를 모두 지운 문자열.
function kdMergeKey(it) {
  const n = kdMergeNorm(it);
  if (!n) return "";
  return n.toLowerCase().replace(/[\s\-_·ㆍ.,:;/\\'"~!@#$%^&*+=|<>?]+/g, "").slice(0, 90);
}
// 병합 판단용 토큰: 숫자(모델·권수·용량)와 글자를 나눠 담습니다.
function kdKeyParts(it) {
  const k = kdMergeKey(it);
  const norm = kdMergeNorm(it).toLowerCase();
  // 단어 단위로 나눠(띄어쓰기 유지) 토큰을 만들고, 숫자는 따로 모읍니다.
  const toks = [];
  (norm.match(/[0-9]+|[a-z가-힣]+/g) || []).forEach(function (w) { toks.push(w); });
  const nums = Array.from(new Set(toks.filter(function (t) { return /^[0-9]+$/.test(t); }))).sort(function (a, b) { return Number(a) - Number(b); }).join(",");
  return { k: k, set: new Set(toks), nums: nums };
}
// 모델번호(4~6자리)가 같고 브랜드·시리즈 앞부분이 거의 같은 상품은 같은 물건입니다.
// 예) '레고 오프월드 샌드크롤러와 머드혼 (75453)' / '레고 오프월드 샌드크롤러 (75453) (14세 이상)'
// 처럼 꼬리 수식어만 달라 병합 키가 갈라져, 같은 상품이 서로 다른 가격으로 2~3번 보이던 문제.
function kdSharedModelNum(a, b) {
  const na = String((a && a.nums) || "").split(",").filter(Boolean);
  const nb = String((b && b.nums) || "").split(",").filter(Boolean);
  for (let i = 0; i < na.length; i++) {
    const n = na[i];
    if (n.length >= 4 && n.length <= 6 && nb.indexOf(n) >= 0) return n;
  }
  return "";
}
function kdCommonPrefixLen(a, b) {
  const x = String(a || ""), y = String(b || "");
  let i = 0; const n = Math.min(x.length, y.length);
  while (i < n && x[i] === y[i]) i++;
  return i;
}
function kdSameModelProduct(ga, pb) {
  const shared = kdSharedModelNum(ga, pb);
  if (!shared) return false;
  // 2026-12-12 4차 QA: 4자리 숫자(GPU 칩 '5070')만 같아도 묶어 버려 'RTX 5070 Ti 16GB' 카드가
  // 'RTX 5070 12GB' 가격(1,037,520원)을 달고 나오는 문제가 있었습니다.
  // 숫자(용량·쿨러 수 등)가 전부 같을 때만 같은 물건으로 보고, 5~6자리(레고 세트번호)는 기존처럼 봅니다.
  if (shared.length <= 4 && String(ga.nums || "") !== String(pb.nums || "")) return false;
  // 브랜드·시리즈명이 8자 이상 겹쳐야 합니다(다른 브랜드의 같은 숫자 상품은 합치지 않음).
  return kdCommonPrefixLen(ga.key, pb.k) >= 8;
}
// 판매처만 다른 같은 상품: 몰 목록을 합쳐 상세에서 가격 비교가 되게 합니다.
function kdMergeMalls(into, from) {
  try {
    if (!into.malls || !Array.isArray(into.malls)) into.malls = [];
    const has = new Set(into.malls.map(m => String((m && m.name) || "")));
    (Array.isArray(from.malls) ? from.malls : []).forEach(m => {
      if (!m || !m.name || !m.url || !(Number(m.price) > 0)) return;
      const name = String(m.name);
      if (has.has(name)) return;
      has.add(name);
      into.malls.push(m);
    });
    if (typeof syncItemNow === "function") syncItemNow(into);
  } catch (e) {}
}

// 곧 보일 상위 카드 썸네일을 미리 브라우저 이미지 캐시에 올려, 탭·소분류를 바꿔도 사진이 즉시 뜨게 합니다.
var kdThumbPrefetched = {};
function kdPrefetchThumbs(items, max) {
  try {
    var n = Math.min(Number(max) || 10, (items || []).length);
    for (var i = 0; i < n; i++) {
      var it = items[i];
      var raw = String((it && (it.thumbUrl || it.img)) || "").trim();
      if (!raw || isNoImageUrl(raw)) continue;
      var src = optImgUrl(raw);
      if (!src || kdThumbPrefetched[src]) continue;
      kdThumbPrefetched[src] = 1;
      var im = new Image();
      im.decoding = "async";
      im.fetchPriority = "low";
      im.src = src;
    }
  } catch (e) {}
}
// ===================== 판매처 URL 보충 (2026-12-10) =====================
// 에누리 카탈로그에서 온 실시간 상품은 판매처 목록이 비어 있어 쿠팡 '검색'으로만 나갔고,
// 카드 가격(48,500원)과 검색 결과 가격(22,900원)이 달라 사용자가 혼란을 겪었습니다.
// 화면에 그려진 카드부터 /api/detail(에누리 카탈로그의 실제 판매처 목록)을 받아
// 진짜 판매처 상품 페이지로 바꿔 줍니다. 실패하면 카드·상세 모두 '검색'으로 표기합니다.
var kdSellerTried = {};
var kdSellerQueue = [];
var kdSellerBusy = 0;
// 2026-12-10 로딩 최적화: 첫 렌더와 경합하지 않게 동시 2건·최대 16건만, 첫 화면이 그려진 뒤 1200ms 뒤에 시작합니다.
var KD_SELLER_CAP = 16;
var KD_SELLER_CONC = 2;
var KD_SELLER_DELAY = 1200;
var kdSellerTimer = 0;
var kdSellerArmed = 0;
var kdSellerCalls = 0;
// 상단 카드의 판매처가 새로 확인되면 올라가는 버전. 필터·정렬 결과 캐시 키에 넣어 그때 다시 세우게 합니다.
var KD_SELLER_VER = 0;
function kdCardCtaRefresh(it) {
  try {
    var cards = document.querySelectorAll(".prod-card[data-item-id]");
    for (var i = 0; i < cards.length; i++) {
      var el = cards[i];
      if (el.getAttribute("data-item-id") !== String(it.id)) continue;
      var a = el.querySelector(".card-go");
      if (!a) continue;
      var buy = dropBuyTarget(it);
      if (!/^https?:/i.test(buy.url || "")) continue;
      a.setAttribute("href", safeUrl(buy.url));
      a.setAttribute("data-track-mall", buy.mall || (buy.search ? "쿠팡 검색" : "최저가"));
      a.setAttribute("data-cta", buy.search ? "card_search" : "card_buy");
      a.setAttribute("aria-label", String(it.title) + (buy.search ? " 쿠팡에서 검색하기" : " 최저가로 바로 사러가기"));
      a.innerHTML = (buy.search ? "검색" : "최저가") + (typeof icon === "function" ? icon("arrowRight", 10) : "");
      if (!buy.search) { var ref = el.querySelector(".card-price .price-ref"); if (ref) ref.remove(); }
    }
  } catch (e) {}
}
// 상단 1~8위 상품의 판매처가 알아냈을 때: 목록을 한 번 다시 그려 1~6위 규칙(검색 폴백·카테고리)과
// 홈 상단 고정이 바로 잡히게 합니다. (심사 결과가 늦게 와서 '검색 →' 카드가 남던 문제 — 2026-12-10)
function kdTopHeadRefreshIfNeeded(it) {
  try {
    var list = window.__kdFiltered || [];
    for (var i = 0; i < Math.min(8, list.length); i++) {
      if (list[i] && String(list[i].id) === String(it && it.id)) {
        KD_SELLER_VER += 1;
        if (typeof scheduleRender === "function") scheduleRender();
        return;
      }
    }
  } catch (e) {}
}
// 판매처 조회가 업스트림 일시 장애(degraded)로 빈손이면 5초 뒤 한 번만 다시 조회합니다.
// (한 번 실패한 상품이 '검색 →'로 상단에 굳어 있던 문제 — 2026-12-10)
var kdSellerRetried = {};
function kdSellerDegradedRetry(it) {
  try {
    var id = String((it && it.id) || "");
    if (!id || kdSellerRetried[id]) return false;
    kdSellerRetried[id] = 1;
    setTimeout(function () {
      try { delete kdSellerTried[id]; } catch (eD) {}
      kdSellerQueue.push(it);
      kdPumpSellerQueue();
    }, 5000);
    return true;
  } catch (e) { return false; }
}
function kdPumpSellerQueue() {
  while (kdSellerBusy < KD_SELLER_CONC && kdSellerQueue.length) {
    var it = kdSellerQueue.shift();
    if (!it || kdHasRealMall(it)) { continue; }
    kdSellerBusy++;
    kdSellerCalls++;
    (function (item) {
      var ctl = null;
      var timer = null;
      var done = function () { if (timer) { try { clearTimeout(timer); } catch (eT) {} } kdSellerBusy--; kdPumpSellerQueue(); };
      try {
        if (window.AbortController) { ctl = new AbortController(); timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 12000); }
      } catch (eCtl) {}
      var sku = String(item.id || "").replace(/^live-/, "");
      fetch("/api/detail?sku=" + encodeURIComponent(sku), { headers: { Accept: "application/json" }, signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r && r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || !d.ok) return;
          var malls = Array.isArray(d.malls) ? d.malls : [];
          var good = malls.filter(function (m) { return m && m.url && Number(m.price) > 0 && !kdIsSearchUrl(m.url); });
          // 업스트림이 잠시 실패한 응답(degraded)은 '판매처 없음'으로 단정하지 않습니다.
          if (!good.length) {
            if (!d.degraded) { item.noSeller = true; kdTopHeadRefreshIfNeeded(item); }
            else kdSellerDegradedRetry(item);
            return;
          }
          item.malls = malls;
          try { syncItemNow(item); } catch (eS) {}
          try { kdPatchCardPrices([item]); } catch (eP) {}
          kdCardCtaRefresh(item);
          kdTopHeadRefreshIfNeeded(item);
        })
        .catch(function () {})
        .then(done, done);
    })(it);
  }
}
function kdPrefetchSellerMalls(items, max) {
  try {
    var list = Array.isArray(items) ? items : [];
    var n = Math.min(Number(max) || 10, list.length);
    for (var i = 0; i < n; i++) {
      var it = list[i];
      if (!it || !it.id) continue;
      if (kdHasRealMall(it) || it.noSeller) continue;
      // 에누리 실시간 상품(live-SKU)만 판매처 카탈로그를 조회합니다.
      if (String(it.id).indexOf("live-") !== 0) continue;
      if (kdSellerTried[it.id]) continue;
      if (kdSellerCalls > KD_SELLER_CAP) return;
      // 에누리 집계 최저가만 있던 상품임을 표시 — 확인된 판매처 가격을 우선하게 합니다.
      if (!Array.isArray(it.malls) || !it.malls.length) it.searchOnly = true;
      kdSellerTried[it.id] = 1;
      kdSellerQueue.push(it);
    }
    // 첫 화면 렌더 직후에 바로 쏘지 않고, 1,200ms 쉬었다가(그동안 렌더·이미지가 먼저) 조용히 시작합니다.
    if (!kdSellerQueue.length) return;
    if (!kdSellerArmed) {
      kdSellerArmed = 1;
      kdSellerTimer = setTimeout(function () { kdSellerTimer = 0; kdPumpSellerQueue(); }, KD_SELLER_DELAY);
    } else if (!kdSellerTimer) {
      kdPumpSellerQueue();
    }
  } catch (e) {}
}

// 캐시된 이미지는 onload 가 이미 지나갔을 수 있어, 그린 직후 한 번 훑어 줍니다.
function kdImgSweep(root) {
  try {
    const box = root || document.getElementById("list");
    if (!box) return;
    box.querySelectorAll(".prod-card .card-img img").forEach(img => {
      if (img.complete && img.naturalWidth > 0) kdImgLoad(img);
    });
  } catch (e) {}
}

function kdImgFail(img) {  try {
    // /api/img 경량 프록시가 502·타임아웃으로 비면 원본 이미지 URL로 딱 한 번만 다시 시도합니다.
    // (data-fb를 지우므로 같은 이미지가 또 실패하면 아래 아이콘 타일 폴백으로 내려가 무한 재시도가 없습니다.)
    const fb = img.getAttribute("data-fb") || "";
    if (fb) {
      img.removeAttribute("data-fb");
      if (fb !== img.getAttribute("src")) {
        img.classList.remove("loaded");
        img.setAttribute("src", fb);
        return;
      }
    }
    const pid = img.getAttribute("data-pid") || "";
    const box = img.closest(".card-img") || img.parentElement;
    const card = img.closest(".prod-card");
    if (box) box.classList.add("noimg");
    img.remove();
    if (pid) markNoImg(pid);
    // 사진이 끝까지 안 뜨는 상품은 빈 아이콘 카드로 남기지 않고 목록에서 감춥니다(2026-12-08).
    // 단, 검색 중인 화면에서는 사용자가 찾은 상품이므로 감추지 않고 아이콘 타일로 남깁니다.
    // (사진 서버가 404를 주는 상품 - 예: 레고 75453 - 이 검색에서 통째로 사라지던 문제)
    const qNow = String((document.getElementById("q") || {}).value || "").trim();
    if (card && !qNow) card.classList.add("kd-noimg-card");
    // 사진 서버(에누리 big/ 경로 등)가 404를 주면, 같은 모델번호의 다른 판매처 사진으로 한 번만 바꿔 끼웁니다.
    if (pid) kdSwapAltThumb(pid);
  } catch (e) {}
}
// 사진이 죽은 상품의 카드에 같은 모델번호 상품의 살아 있는 사진을 입힙니다(상품은 바꾸지 않음).
const KD_ALT_THUMB_TRIED = new Set();
function kdSwapAltThumb(itemId) {
  try {
    const id = String(itemId || "");
    if (!id || KD_ALT_THUMB_TRIED.has(id)) return;
    KD_ALT_THUMB_TRIED.add(id);
    const it = (typeof findItem === "function") ? findItem(id) : null;
    const title = String((it && it.title) || "");
    const tok = (title.match(/\(([0-9A-Za-z][0-9A-Za-z\-]{2,})\)/) || [])[1] || "";
    if (!tok) return;
    const brand = (title.match(/^[^\s]{1,12}/) || [""])[0];
    const q = (brand + " " + tok).trim();
    fetch("/api/search?q=" + encodeURIComponent(q) + "&page=1")
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        const list = (d && Array.isArray(d.items)) ? d.items : [];
        const cur = String((it && (it.thumbUrl || it.img)) || "");
        const cands = [];
        for (const c of list.slice(0, 12)) {
          if (!c || String(c.title || "").indexOf("(" + tok + ")") < 0) continue;
          const u = String(c.thumbUrl || c.img || "").trim();
          if (!u || isNoImageUrl(u) || u === cur) continue;
          cands.push(u);
        }
        // 실제로 로드되는 사진만 씁니다(다음 후보로 넘어가며 확인).
        const apply = (u) => {
          const card = document.querySelector('#list .prod-card[data-item-id="' + id.replace(/"/g, '') + '"]');
          if (!card) return;
          const box = card.querySelector(".card-img");
          if (!box) return;
          card.classList.remove("kd-noimg-card");
          box.classList.remove("noimg");
          let im = box.querySelector("img");
          if (!im) { im = document.createElement("img"); im.loading = "lazy"; im.decoding = "async"; im.alt = ""; box.appendChild(im); }
          im.onerror = function () { try { im.remove(); box.classList.add("noimg"); } catch (e2) {} };
          im.onload = function () { try { im.classList.add("loaded"); } catch (e2) {} };
          im.src = optImgUrl(u);
          try { if (im.complete && im.naturalWidth > 0) im.classList.add("loaded"); } catch (e2) {}
          if (it) { it.thumbUrl = u; it._noimg = false; }
        };
        const tryFrom = (i) => {
          if (i >= cands.length) return;
          const probe = new Image();
          probe.onload = () => apply(cands[i]);
          probe.onerror = () => tryFrom(i + 1);
          probe.src = optImgUrl(cands[i]);
        };
        tryFrom(0);
      })
      .catch(() => {});
  } catch (e) {}
}

// 3~10만원대 꿀딜 가중치: 전환이 빠른 생활권 가격대를 상위에 섞고,
// 500만원대 초고가 TV·장비만 상단을 도배하지 않게 한다.
const KIDULT_SWEET_LO = 30000;
const KIDULT_SWEET_HI = 100000;
// 홈 인기순에서 우대하는 체감 가격대(3만~15만 원)
const KIDULT_HOME_HI = 150000;
// 인기순 상위 풀 크기
const POP_SHUFFLE_POOL = 30;
// ── 2026-12-27 사용자 지시: 인기순 일일 시드 로테이션(KST 날짜 기준 결정적 회전) ──
// 같은 날짜 안에서는 새로고침해도 순서가 같고, 날짜가 바뀌면 시드 순서와 상단 편차가 조금씩 바뀝니다.
function kdDayStrNow() {
  try {
    var ov = (typeof window !== "undefined" && window.__kdDayOverride) ? String(window.__kdDayOverride) : "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(ov)) return ov;
    return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  } catch (e) { return "2026-01-01"; }
}
function kdDayNum(day) {
  var t = Date.parse(String(day || "") + "T00:00:00Z");
  return isFinite(t) ? Math.floor(t / 86400000) : 0;
}
function kdDayHash(str) {
  var s = String(str || ""), h = 2166136261 >>> 0;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function kdDayRotate(list, tag) {
  try {
    if (!Array.isArray(list) || list.length < 2) return Array.isArray(list) ? list.slice() : [];
    var day = kdDayStrNow();
    var arr = list.slice();
    // 날짜 일수만큼 한 칸씩 회전 — 매일 첫 시드가 다음 순서로 넘어갑니다.
    var k = ((kdDayNum(day) % arr.length) + arr.length) % arr.length;
    if (k) arr = arr.slice(k).concat(arr.slice(0, k));
    // 같은 날 안에서는 고정인 결정적 셔플(날짜가 바뀌면 조합이 달라짐).
    for (var j = arr.length - 1; j > 0; j--) {
      var r = Math.floor(kdDayHash(day + "|" + tag + "|" + j) * (j + 1));
      var tmp = arr[j]; arr[j] = arr[r]; arr[r] = tmp;
    }
    return arr;
  } catch (e) { return list; }
}
// ±4점 안의 아주 작은 일일 편차(핵심 가중치 20~260을 해치지 않음). 같은 날엔 고정.
function kdDayTie(it) {
  try {
    var id = String((it && (it.id || it.title)) || "");
    if (!id) return 0;
    return (kdDayHash(kdDayStrNow() + "|tie|" + id) * 2 - 1) * 4;
  } catch (e) { return 0; }
}
function popShuffleKey(it) {
  if (it._shuf === undefined) it._shuf = kdDayHash(kdDayStrNow() + "|shuf|" + String((it && (it.id || it.title)) || ""));
  return it._shuf;
}
function isSweetPrice(now) { const v = Number(now) || 0; return v >= KIDULT_SWEET_LO && v <= KIDULT_SWEET_HI; }
function priceBandBonus(now) {
  const v = Number(now) || 0;
  if (!v) return 0;
  if (v >= KIDULT_SWEET_LO && v <= KIDULT_HOME_HI) return 46;
  if (v > KIDULT_HOME_HI && v <= 300000) return 18;
  if (v < 15000) return -12;
  if (v >= 2000000) return -34;
  if (v >= 1000000) return -16;
  return 0;
}

// 남성 모드 인기순 기준: 키덜트 사용자가 실제로 찾는 핵심 IP·브랜드 (없는 일반 장식 소품은 상단 배제)
const KIDULT_CORE_IP_RE = /건담|건프라|반다이|핫토이|피그마|SHF|넨도로이드|원피스|드래곤볼|귀멸|주술회전|진격의\s*거인|나루토|블리치|체인소맨|마블|아이언맨|스파이더맨|배트맨|스타워즈|에반게리온|블루\s*아카이브|니케|원신|붕괴|레고|닌텐도|스위치|플스|ps5|포켓몬|유희왕|메탈빌드|메탈\s*빌드|초합금/i;

// 게임 IP 피규어(원신·붕괴·젠레스·블루 아카이브·니케) — 핵심 IP 피규어(+26)와 별도로 +28을 주고 중복 합산은 막습니다.
const KD_GAME_IP_RE = /원신|붕괴|스타레일|젠레스|존\s*제로|zenless|블루\s*아카이브|blue\s*archive|니케|nikke|명조|명일방주|아르케아/i;

// ── 가격 오류·바가지 필터 (2026-12-09 사용자 지시) ──
// [해외] 업자가 정가를 부풀려 '거짓 할인'으로 상단에 올리는 카드 박스와, 단품 미끼가·0원 상품을 걸러 냅니다.
const KD_CARD_PACK_RE = /포켓몬\s*카드|포켓몬카드|포켓몬\s*(?:tcg|트레이딩)|pokemon\s*(?:card|tcg)|유희왕|yu-?gi-?oh|원피스\s*카드|원피스카드|one[\s-]*piece\s*card|카드게임|부스터|확장팩|하이클래스|테라스탈/i;
const KD_CARD_ACC_RE = /슬리브|탑로더|탑\s*로더|바인더|플레이\s*매트|플레이매트|덱\s*케이스|덱케이스|보호\s*캡|카드\s*케이스|소매/i;
const KD_OVERSEAS_RE = /\[?\s*해외\s*\]?|해외\s*직구|구매\s*대행|병행\s*수입|직수입|해외\s*배송|해외구매/i;
// 카드 박스·팩인데 [해외]이거나 정가를 부풀린 매물 → 목록·인기순·AD에서 제외
function isBagaziCard(it) {
  if (!it) return false;
  const t = String(it.title || "");
  if (!KD_CARD_PACK_RE.test(t)) return false;
  if (KD_CARD_ACC_RE.test(t)) return false;   // 슬리브·탑로더·플레이매트는 카드 박스가 아님
  const now = Number(it.now) || 0, orig = Number(it.orig) || 0;
  const ov = KD_OVERSEAS_RE.test(t);
  const packOnly = /낱팩|1\s*팩|한\s*팩|single\s*pack|\bpack\b/i.test(t) && !/박스|box/i.test(t);
  if (ov && now >= 60000) return true;                              // 해외 업자 카드 박스는 6만 원대부터 바가지
  if (ov && packOnly && now >= 15000) return true;                  // 해외 낱팩이 1만 5천 원을 넘으면 바가지
  if (ov && orig > now * 1.5 && orig - now >= 30000) return true;   // 정가를 부풀린 거짓 할인
  if (now >= 180000) return true;                                   // 18만 원을 넘는 카드 박스는 업자 뻥튀기
  return false;
}
// 2026-12-09: TV·태블릿을 '전자·PC' 한 탭으로 묶으면서, 세부 카테고리(tv/tablet)도
// 전자·PC 목록에 포함되게 매칭합니다(상품 고유 cat은 그대로 둡니다).
function kdInCat(it, cat) {
  if (!it) return false;
  if (cat === "pc") return it.cat === "pc" || it.cat === "tablet" || it.cat === "tv";
  return it.cat === cat;
}

// 2026-12-09: 정상가보다 터무니없이 싼(3만 5천 원 미만) 중국산 가품 의심 카드 박스.
// 예: '360장 포켓몬 카드 36팩 21,150원' — AD·추천·목록 상단에 올리지 않습니다.
// 360장·36팩은 국내 정품 박스 규격이 아니므로 3.5만 원 미만이면 가품으로 봅니다.
const KD_CARD_FAKE_QTY_RE = /360\s*(?:장|개입|개|팩)|36\s*(?:팩|pack)/i;
// 국내 30팩 정품 박스도 3만원대 할인이 흔해서, 해외·영어판·프록시 표기가 있거나 2만원 미만일 때만 가품으로 봅니다.
const KD_CARD_30PACK_RE = /30\s*(?:팩|pack)/i;
function isFakeCheapCardBox(it) {
  if (!it) return false;
  const t = String(it.title || "");
  if (!KD_CARD_PACK_RE.test(t)) return false;
  if (KD_CARD_ACC_RE.test(t)) return false;
  const now = Number(it.now) || 0, orig = Number(it.orig) || 0;
  if (!(now > 0) || now >= 35000) return false;
  const overseas = KD_OVERSEAS_RE.test(t) || /영어판|english|프록시|proxy|중국|짝퉁|카피/i.test(t);
  if (KD_CARD_FAKE_QTY_RE.test(t)) return true;
  if (KD_CARD_30PACK_RE.test(t) && (overseas || now < 20000)) return true;
  // 팩 수가 안 적혀 있어도 해외 '박스' 카드가 정가의 40% 미만이면 가품 의심으로 봅니다.
  if (overseas && /박스|box/i.test(t) && orig > 0 && now < orig * 0.4) return true;
  return false;
}

// 2026-12-09 사용자 지시(IMG_5268): 3~6세 유아·어린이 완구는 키덜트 컬렉션이 아니므로
// 남성 홈·피규어 상단에서 뺍니다(예: 포켓몬스터 체인징 피규어2 가랏피카추 · 데이비드토이).
// '손오공'은 드래곤볼 캐릭터와 이름이 같아 완구 회사 표기(손오공 완구·토이·주식회사)만 거릅니다.
const KD_TODDLER_TOY_RE = /체인징\s*피규어|변신\s*피규어|데이비드토이|영실업|미미월드|오로라월드|유아\s*완구|어린이\s*장난감|(?:3|4|5|6)\s*세\s*이상|블록놀이|손오공\s*(?:완구|토이|미디어|주식회사)|(?:\(주\)|주식회사)\s*손오공/i;
// 키덜트 정식 컬렉션은 완구·연령 표기가 섞여 있어도 그대로 남깁니다.
// 2026-12-10: 여성 모드에도 적용하면서 치이카와·산리오·실바니안 같은 정식 IP 굿즈가
//   '장난감·유아' 표기 때문에 잘못 빠지지 않도록 IP·굿즈 형태를 남기는 목록에 더했습니다.
const KD_KIDULT_KEEP_RE = /포켓몬\s*카드|포켓프라|스케일\s*월드|가챠|가샤폰|넨도로이드|반다이|메가하우스|건담|건프라|피그마|SHF|핫토이|메탈\s*빌드|초합금|드래곤볼|원피스\s*카드|유희왕|레고|LEGO|치이카와|ちいかわ|하치와레|우사기|먼작귀|모몬가|산리오|시나모롤|쿠로미|헬로키티|마이멜로디|포차코|폼폼푸린|실바니안|젤리캣|스누피|디즈니|지브리|키링|마스코트|봉제\s*인형|피규어|아크릴\s*스탠드|쿠지/i;
// ① 상품 자체가 아동용 완구·놀이기구인 것 — 캐릭터가 붙어 있어도 키덜트 굿즈가 아니므로 뺍니다.
//    (예: '미니 인형뽑기기계 가챠 대형 장난감 마이멜로디…')
const KD_KIDS_TOY_TYPE_RE = /인형\s*뽑기|뽑기\s*기계|대형\s*장난감|역할\s*놀이|소꿉\s*놀이|화장대\s*놀이|병원\s*놀이|주방\s*놀이|모래\s*놀이|물\s*놀이|비눗방울|풍선|어린이집|돌\s*선물|유아\s*(?:용|완구|장난감|교구|침대|매트)|아동\s*(?:용|완구)|어린이\s*(?:용|완구)|키즈\s*완구|장난감\s*세트|원목\s*장난감|놀이\s*교구|체인징\s*피규어|가랏\s*피카츄|변신\s*(?:피규어|완구)|작동\s*완구|몬콜레/i;
function isToddlerToy(it) {
  const t = String((it && it.title) || "");
  if (!t) return false;
  if (KD_KIDS_TOY_TYPE_RE.test(t)) return true;
  if (!KD_TODDLER_TOY_RE.test(t)) return false;
  return !KD_KIDULT_KEEP_RE.test(t);
}

// ── 2026-12-09 사용자 지시: 남자 목록·핫딜 오매칭 정리 ─────────────────
// ① 실바니안·젤리캣·산리오처럼 여성 키덜트 전용 IP는 남자 피규어·목록·핫딜에 올리지 않습니다.
//    레고 정품(보태니컬·디즈니 등)은 남자도 사므로 레고가 붙은 상품은 통과시킵니다.
const KD_FEMALE_ONLY_IP_RE = /실바니안|sylvanian|젤리캣|jellycat|몬치치|라부부|크라이베이비|치이카와|ちいかわ|하치와레|먼작귀|산리오|시나모롤|쿠로미|마이멜로디|헬로키티|포차코|폼폼푸린|팝마트|pop\s*mart|스컬판다|skullpanda|히로노|hirono|디무|dimoo|몰리|molly|트윙클|twinkle|쿠보|kubo/i;
function isFemaleOnlyIp(it) {
  const t = String((it && it.title) || "");
  if (!t || !KD_FEMALE_ONLY_IP_RE.test(t)) return false;
  if (/레고|lego/i.test(t)) return false;
  return true;
}
// ② 중국 카피 프라모델(다반/DABAN)·비정품 호환 블록(라푸유·나노블럭·호환블록)은 정품 목록에서 뺍니다.
//    '다반사'는 일상어라 '다반' 뒤에 '사'가 오면 걸리지 않게 합니다.
const KD_COPY_MODEL_RE = /다반(?!사)|daban|라푸유|나노\s*블[록럭]|호환\s*블[록럭]|호환\s*레고|중국\s*카피|카피\s*프라모델/i;
function isCopyModelItem(it) {
  const t = String((it && it.title) || "");
  return !!t && KD_COPY_MODEL_RE.test(t);
}
// ③ 번역이 깨진 제목(따옴표가 비어 있거나 주어 없이 '…의'로 끊긴 제목)은 화면 상단에서 뺍니다.
//    예: '귀여운 카툰 캐릭터 ‘’의 병행 세계에서 더욱 강해진 우사기’ 인형'
const KD_BROKEN_TITLE_RE = /[''""‘’“”]{2,}|(?:^|\s)[‘’'"](?:\s*의|\s*\.{2,})|(?:^|\s)의\s*(?:\.{2,}|…)/;
function isBrokenTitle(t) { return KD_BROKEN_TITLE_RE.test(String(t || "")); }

// AD에 쓰면 안 되는 값: 키링·가챠·캡슐·마스코트·스티커·낱장 단품이 10만 원을 넘는 매물
const KD_CHEAP_GOODS_RE = /키링|키체인|키홀더|가챠|가샤|캡슐|마스코트|스티커|낱장|단품|아크릴|뱃지|캔뱃지|브로마이드|포토카드|폰케이스|케이스/i;
function isBadAdItem(c) {
  if (!c) return true;
  const t = String(c.title || "");
  const now = Number(c.now) || 0;
  const orig = Number(c.orig) || 0;
  if (!(now > 0)) return true;
  if (isBagaziCard(c)) return true;
  if (isFakeCheapCardBox(c)) return true;   // 가품 의심 초저가 카드 박스는 AD 금지
  if (!FEMALE_MODE && isToddlerToy(c)) return true;   // 남성 모드 AD에 유아·어린이 완구 금지
  if (FEMALE_MODE && isToddlerToy(c)) return true;    // 여성 모드 AD에도 순수 아동용 완구 금지(2026-12-10)
  if (KD_CHEAP_GOODS_RE.test(t) && now >= 100000) return true;
  if (/카드/i.test(t) && now >= 180000) return true;
  // 부품·소모품이 터무니없이 비싼 매물(램·SSD·보조배터리 등)은 AD로 쓰지 않습니다.
  if (/(\bram\b|램|메모리|ssd|보조\s*배터리|micro\s*sd|sd\s*카드|충전기|케이블)/i.test(t) && now >= 150000) return true;
  // 40만 원이 넘는 고가 상품은 할인율이 확실할 때만(15% 이상) 광고로 보여 줍니다.
  if (now >= 400000) {
    const pct = orig > now ? Math.round((1 - now / orig) * 100) : 0;
    if (pct < 15) return true;
  }
  return false;
}
// 구형 사무용 그래픽카드·DDR3 메모리 (핫딜 영역에서도 제외 — 2026-12-09)
const KD_OLD_GPU_RE = /GT\s*(?:610|710|730|1030)|GTX\s*(?:750|950|960|1050)|RX\s*(?:550|560)|\bDDR3\b/i;

// 인기 점수는 정렬·배지·띠배너에서 반복 호출됩니다. 상품 객체별로 마지막 계산값을 기억해 두고,
// 가격·제목·판매처 수처럼 점수에 영향을 주는 값이 바뀌였을 때만 다시 계산합니다(2026-12-09 탭 전환 렉).
const _popRankMemo = new WeakMap();
function popRank(it) {
  if (!it || typeof it !== "object") return popRankCalc(it);
  let sig;
  try {
    sig = (Number(it.now) || 0) + "|" + (Number(it.orig) || 0) + "|" + (Number(it.refMedian) || 0) + "|" + String(it.title || "").length + "|" +
      (Array.isArray(it.malls) ? it.malls.length + ":" + (Number(it.malls[0] && it.malls[0].price) || 0) : 0) + "|" + String(it.tag || "").length + "|" +
      (it.hot ? 1 : 0) + "|" + String(it.cat || "") + "|" + (FEMALE_MODE ? 1 : 0) + "|" +
      String(it.summary || "").length + "|" + (it._jitter === undefined ? 0 : 1);
  } catch (eSig) { return popRankCalc(it); }
  const hit = _popRankMemo.get(it);
  if (hit && hit.sig === sig) return hit.v;
  const v = popRankCalc(it);
  try { _popRankMemo.set(it, { sig: sig, v: v }); } catch (eSet) {}
  return v;
}
function popRankCalc(it) {
  const now = Number(it.now) || 0;
  const deal = discountInfo(it);
  const origNum = Number(it.orig) || 0;
  // [해외] 업자가 정가를 부풀린 '거짓 할인'은 할인 가산점을 주지 않습니다(2026-12-09).
  const fakeDisc = origNum > 0 && now > 0 && origNum > now * 1.9 && (origNum - now) >= 80000;
  const disc = fakeDisc ? 0 : deal.pct;
  const title = String(it.title || "");
  let boost = 0;
  for (const rule of HOT_KEYWORDS) if (rule.re.test(title)) boost += rule.w;
  const hasRealMall = kdHasRealMall(it);
  // 실제 판매처 수만 인기도로 인정합니다(에누리 '26곳 비교' 같은 집계 수는 판매처 수가 아님 — 2026-12-10).
  const mallN = hasRealMall
    ? (Array.isArray(it.malls) ? it.malls.filter(m => m && Number(m.price) > 0 && !kdIsSearchUrl(m.url)).length || 1 : 1)
    : 1;
  const revM = String(it.summary || "").match(/리뷰\s*([\d,]+)/);
  const revN = revM ? Number(revM[1].replace(/,/g, "")) || 0 : 0;
  // 인기도 기본점(키워드·판매처 수·리뷰)
  let base = 0;
  base += Math.min(boost, 46) * 2.0;
  // 2026-12-08: 실제로 많이 팔리고 여러 판매처가 검증한 상품이 위로 오도록 비중을 올렸습니다.
  base += Math.min(mallN, 250) * 0.5;
  base += Math.log10(Math.min(revN, 20000) + 1) * 62;
  // 실제 할인 메리트를 곱셈으로 결합: 인기 있으면서 지금 싸게 풀린 상품이 위로.
  const dealMult = 1 + (Math.min(disc, 45) / 45) * 0.85;
  let score = base * dealMult;
  score += disc * 1.8;
  if (disc >= 3) score += 18;
  else score -= 55; // 할인 배지가 없는 정가 상품은 인기순에서도 위로 오지 않게
  // 체감되는 할인(15~45%)에 가산 — 정가를 부풀린 50%+ 할인은 가산하지 않습니다.
  if (disc >= 15 && disc <= 45) score += 26;
  else if (disc >= 10) score += 12;
  else if (disc >= 3) score += 4;
  // 그래픽카드는 물량이 많아 같은 점수라도 상단을 도배하지 않게 살짝 눌러 줍니다.
  if (/그래픽카드|지포스|geforce|라데온|rtx\s*\d{4}/i.test(title)) score -= 24;
  // 데스크매트·장패드는 물량이 많아 인기순 최상단을 차지하기 쉬워 충분히 내립니다(2026-12-09 지시).
  if (/데스크\s*매트|장패드|마우스\s*패드|데스크\s*패드/i.test(title)) score -= 34;
  // 구형 사무용 그래픽카드(GT710·GT730·GT1030·GTX750·GTX1050 등)·DDR3 카드는 홈 상단에 올리지 않습니다.
  if (KD_OLD_GPU_RE.test(title)) score -= 120;
  // 해외 카드 박스 바가지·정가 뻥튀기 매물은 어떤 정렬에서도 위로 오지 않게 크게 감점합니다.
  if (isBagaziCard(it)) score -= 320;
  // 가품 의심 초저가 카드 박스도 추천·인기순 상단에서 배제합니다.
  if (isFakeCheapCardBox(it)) score -= 300;
  // 3~6세 유아·어린이 완구는 남성 홈·피규어 인기순에서 크게 내립니다.
  // 2026-12-10: 여성 모드도 같은 기준으로 내립니다(치이카와·산리오 같은 정식 IP 굿즈는 통과).
  if (isToddlerToy(it)) score -= (FEMALE_MODE ? 380 : 150);
  // 2026-12-09 사용자 지시: 여성 전용 IP(실바니안 등)·중국 카피 프라모델(다반)·비정품 호환 블록은
  // 남자 홈·피규어·핫딜 상단에 올리지 않습니다.
  if (!FEMALE_MODE && isFemaleOnlyIp(it)) score -= 200;
  if (isCopyModelItem(it)) score -= 220;
  // 수납·정리·진열 잡화는 여성 홈·목록·핫들에서도 크게 내립니다(두 겹으로 막기 — 2026-12-09).
  if (FEMALE_MODE && FEM_STORAGE_JUNK_RE.test(title) && !/카드\s*보관|포토카드|슬리브|탑로더/i.test(title)) score -= 320;
  // 번역이 깨진 제목(따옴표가 비었거나 '…의'로 끊긴 제목)은 어느 모드에서도 상단에 올리지 않습니다.
  if (isBrokenTitle(title)) score -= (FEMALE_MODE ? 400 : 140);
  if (now >= 900000 && disc < 10) score -= 40;
  else if (now >= 500000 && disc < 6) score -= 45;
  score += priceBandBonus(now);
  // 2026-12-10: 실제 판매처 상품 페이지가 있는 상품을 기본 정렬에서 확실히 앞에 둡니다.
  // (검색으로만 떨어지는 상품이 최상단에 섞이지 않도록 360점 격차 부여)
  if (hasRealMall) score += 120;
  else score -= 240;
  // 판매처 조회까지 해봤는데 실제 판매처가 없던 상품은 더 뒤로(2026-12-10).
  if (it.noSeller) score -= 200;
  if (it.cat === "lego" && /(스타워즈|테크닉|UCS)/i.test(title)) score += 12;
  if (FEMALE_MODE && /레고|건담|건프라|프라모델|핫토이|마블|스타워즈|그래픽카드|지포스|모니터|기계식|게이밍/i.test(title)) score += 14;
  if (KEYIDULT_BOOST_RE.test(title)) score += 16;
  if (FEMALE_MODE && FEM_KEY_RE.test(title)) score += 90;
  // 여성 모드에서는 가챠·캡슐토이·블라인드박스(산리오 가챠·팝마트 라부부·크라이베이비 등)를 가장 위로.
  if (FEMALE_MODE && /가챠|가샤|캡슐\s*토이|캡슐토이|블라인드|라부부|크라이베이비|팝마트|이치방\s*쿠지|랜덤\s*피규어/i.test(title)) score += 110;
  // 피규어/인형 탭 노출 순서: 치이카와 → 실바니안 → 애니캐릭터(지브리·넨도로이드 등).
  if (FEMALE_MODE && /치이카와|ちいかわ|하치와레|모몬가|산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|블루록|blue\s*lock/i.test(title)) score += 120;
  // 2026-12-10 사용자 지시: 치이카와·먼작귀·하치와레·우사기는 여성 기본 화면에서 한 단계 더 위로.
  if (FEMALE_MODE && /치이카와|ちいかわ|하치와레|우사기|먼작귀|모몬가|모몽가|쿠리만쥬/i.test(title)) score += 160;
  // 2026-12-08 리서치: 팝마트는 라부부가 아니라 스컬판다·히로노·디무·몰리로 팔린다.
  // 2026-12-09 사용자 확정: 팝마트는 실바니안 아래로 내립니다(+120 → +70).
  if (FEMALE_MODE && /스컬판다|히로노|디무|몰리|트윙클|쿠보|skullpanda|hirono|dimoo/i.test(title)) score += 70;
  // 포토카드 용품(탑로더·콜렉트북·파샤코레·웨하스)은 반복 구매가 많은 층입니다.
  if (FEMALE_MODE && /탑로더|탑\s*로더|콜렉트\s*북|콜렉트북|파샤코레|웨하스/i.test(title)) score += 80;
  // 인기순 최상단: 산리오(헬로키티·쿠로미·시나모롤·포차코 등)와 먼작귀(치이카와) 굿즈를 가장 먼저 — 썸네일이 실제로 있는 상품만.
  if (FEMALE_MODE && hasRealImage(it) && /산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|폼폼푸린|리락쿠마|치이카와|ちいかわ|하치와레|우사기|모몬가|모몽가|쿠리만쥬|먼작귀/i.test(title)) score += 260;
  // '진짜 귀여운 굿즈'(마스코트·키링·털인형·백참)를 위로, 다마고치·전자기기·가챠 머신은 아래로.
  if (FEMALE_MODE) {
    const plush = /마스코트|키링|키홀더|인형|누이|털인형|백참|봉제|쿠션|스트랩|피규어/i.test(title);
    if (plush) score += 70;
    if (plush && now >= 8000 && now <= 35000) score += 45;
    if (/다마고치|가챠\s*머신|랜덤\s*박스|블라인드\s*박스|게임기|태블릿|노트북|전자사전/i.test(title)) score -= 90;
  }
  // 여성 모드 상단이 치이카와 가챠로만 차지 않게, 실바니안·젤리캣·지브리/애니 인형도 함께 올립니다(2026-12-09 사용자 지시).
  // (예전에는 위 if 블록 때문에 이 else if가 아예 실행되지 않았습니다.)
  if (FEMALE_MODE && /실바니안|sylvanian/i.test(title)) score += 85;
  if (FEMALE_MODE && /젤리캣|jellycat/i.test(title)) score += 80;
  if (FEMALE_MODE && /지브리|ghibli|토토로|넨도로이드|nendoroid|룩업|q\s*posket|큐포스켓|하츠네|미쿠|봇치|최애의\s*아이|프리렌|주술회전|귀멸|원신|블루\s*아카이브|스파이\s*패밀리|하이큐|카드캡터|세일러문|은혼|블루록|문호\s*스트레이독스|도쿄\s*리벤저스|명탐정\s*코난|사카모토\s*데이즈|진격의\s*거인|헌터\s*[xX×]\s*헌터|나츠메|앙스타|앙상블\s*스타|프로세카|프로젝트\s*세카이/i.test(title)) score += 65;
  // ── 남성 모드(기본 홈) 키덜트 실수요 가산 — 2026-12-09 사용자 확정 순서 ──
  if (!FEMALE_MODE) {
    // 레고 55 > 포켓몬 카드 48 > 건프라·핫토이 45 > 게임 IP 28 > 핵심 IP 피규어 26
    // > 스위치2·플스 24 > 원피스 카드 22 > 유희왕 20 — 한 상품에 한 번만 적용(중복 합산 없음)
    let mb = 0;
    if (/레고|lego/i.test(title) && /테크닉|technic|스타워즈|star\s*wars|아이콘|icon|아이디어스|ideas|닌자고|ninjago|크리에이터\s*엑스퍼트|creator\s*expert|보태니컬|botanical|마인크래프트|minecraft/i.test(title)) mb = 64;
    else if (/포켓몬\s*카드|포켓몬카드|pokemon\s*(?:card|tcg)|테라스탈|하이클래스|리자몽|뮤츠/i.test(title)) mb = 48;
    else if (/건프라|건담|gunpla|gundam|반다이|bandai|핫토이|hot\s*toys|메탈\s*빌드|메탈빌드|metal\s*build|사이드쇼|sideshow/i.test(title)) mb = 52;
    else if (KD_GAME_IP_RE.test(title)) mb = 28;
    else if (/피규어|인형|오브제|소품|장식|스노우볼|도자기|트로피/.test(title) && KIDULT_CORE_IP_RE.test(title)) mb = 26;
    else if (/스위치\s*2|switch\s*2|플스\s*5|플스5|ps5|플레이스테이션\s*5/i.test(title)) mb = 24;
    else if (/원피스\s*카드|원피스카드|one[\s-]*piece\s*card/i.test(title)) mb = 22;
    else if (/유희왕|yu-?gi-?oh/i.test(title)) mb = 20;
    score += mb;
    // 2026-12-10 사용자 지시: 레고와 건담·건프라는 한 단계 더 위로(한 브랜드만 도배되지 않을 만큼만).
    if (/레고|lego/i.test(title)) score += 12;
    else if (/건담|건프라|반다이|gunpla|gundam/i.test(title)) score += 10;
    // PC 주변기기(마우스·키보드·패드·헤드셋)는 홈 상단을 도배하지 않을 만큼만 살짝 내립니다(2026-12-10 사용자 지시).
    if (/마우스|키보드|키캡|헤드셋|헤드폰|이어폰|마우스\s*패드|장패드|스피커|사운드바|웹캠|마이크|공유기|USB\s*허브/i.test(title)) score -= 36;
    // 스포츠카드·태블릿/노트북·일반 가전은 기본 홈 상단에서 내립니다(해당 탭에서 그대로 노출).
    if (KD_SPORTS_CARD_RE.test(title)) score -= 160;
    if (/태블릿|tablet|아이패드|ipad|갤럭시\s*탭|노트북|laptop|그램|gram|올레드|oled|qled|4k\s*tv|모니터|냉장고|세탁기|건조기|청소기|공기청정기|전자레인지|에어프라이어|정수기|비데|무선\s*이어폰|이어버드|헤드폰|사운드바|프로젝터/i.test(title)) score -= 60;
  }
  if (FEMALE_MODE && FEM_MALE_RE.test(title)) score -= 150;
  if (!FEMALE_MODE && FANDOM_DOWN_RE.test(title)) score -= 150;
  if (LOW_VALUE_RE.test(title)) score -= 90;
  // 남성 모드: 백화점 인형·도자기 장식 소품처럼 핵심 키덜트 IP가 없고 할인도 없는 일반 피규어·인형은 홈 상단에 올리지 않습니다.
  // (핵심 IP 피규어 +26은 위 남성 가산 체인에서 이미 계산됨 — 중복 합산 금지)
  if (!FEMALE_MODE && /피규어|인형|오브제|소품|장식|스노우볼|도자기|트로피/.test(title)) {
    if (!KIDULT_CORE_IP_RE.test(title) && disc < 3) score -= 85;
  }
  // 남성 모드: 저장매체·스포츠 카드·콘솔 에디션 같은 액세서리/번들이 홈 상단을 차지하지 않게 감점.
  if (!FEMALE_MODE) {
    if (/농구\s*카드|nba\s*카드|스포츠\s*카드/.test(title)) score -= 70;
    // microSD·SD카드·USB 메모리 같은 저장매체는 남성 홈 기본 피드 상단을 차지하지 않게 크게 내립니다.
    // (전자·PC 탭 저장장치 목록·검색에서는 그대로 보입니다 — 2026-12-09 지시: -180 이상)
    if (/micro\s*sd|마이크로\s*sd|sd\s*카드|usb\s*메모리|메모리\s*카드/i.test(title)) score -= 260;
    // 데스크테리어는 모니터암이 전체 목록을 도배하지 않게(조명·매트·스피커가 함께 보이도록) 살짝 눌러 줍니다.
    if (it.cat === "decor" && /모니터암|모니터\s*거치대/.test(title)) score -= 34;
  }
  // 사진이 없어 아이콘 자리표시자가 뜨는 상품은 인기순에서도 뒤로 밀어냅니다.
  // 여성 모드에서는 이미지 없는·깨진 카드가 상단 20칸에 절대 끼지 않도록 사실상 배제(-999)합니다.
  if (!hasRealImage(it)) score -= (FEMALE_MODE ? 999 : 220);
  // 번역투 중국 직구 잠화·의류(장갑·카와이·크로스백·파자마 등)는 여성 최저가·인기순 상단에서 크게 감점합니다.
  if (FEMALE_MODE && FEM_TRANSLATION_JUNK_RE.test(title)) score -= 500;
  // 인기순: 해외 직구·구매대행·예약 발매·키워드 도배 상품은 상단에서 뒤로 보냅니다.
  if (/해외\s*직구|구매\s*대행|병행\s*수입|\b해외\b|예약\s*발매|예약\s*판매|직수입|병행수입/i.test(title)) score -= 70;
  // 2026-12-10: 여성 홈에서는 [해외] 구매대행 선상품을 더 뒤로 — 단, 치이카와·산리오 같은 정식 IP 굿즈는 그대로 둡니다.
  if (FEMALE_MODE && /해외\s*직구|구매\s*대행|병행\s*수입|\[해외\]|예약\s*발매/i.test(title) && !FEM_KEY_RE.test(title)) score -= 90;
  const brN = (title.match(/\[[^\]]{1,20}\]/g) || []).length;
  if (brN >= 3) score -= 22 * Math.min(3, brN - 2);
  // 공식·정품·국내배송·빠른발송은 가점(남/여 공통). 해외 표기가 있으면 제외합니다.
  if (/공식|정품|국내\s*배송|당일\s*발송|오늘\s*출발/i.test(title) && !/해외|직구|구매\s*대행/i.test(title)) score += 22;
  if (now > 0 && now < 8000) score -= 40;
  // 2026-12-27: 새로고침마다 Math.random 으로 흔들던 잡음을 KST 날짜 해시(±4)로 고정 —
  // 같은 날엔 같은 순서, 날짜가 바뀌면 상단 라인업이 조금씩 달라집니다.
  score += kdDayTie(it);
  return score;
}

// 실시간 상품을 제목·브랜드 키워드로 실제 카테고리/하위 카테고리에 배정한다.
function subOfCat(cat, t) {
  if (cat === "card") {
    // 카드 용품(슬리브·탑로더·덱케이스·바인더)은 작품 카드보다 먼저 전용 소분류로 보냅니다.
    if (/슬리브|탑로더|탑\s*로더|드래곤\s*쉴드|덱케이스|덱\s*케이스|카드\s*바인더/.test(t)) return "슬리브·용품";
    if (/유희왕|yu-?gi-?oh|블랙\s*매지션|푸른\s*눈의\s*백룡|엑조디아/.test(t)) return "유희왕";
    if (/포켓몬|pokemon|피카츄|리자몽|뮤츠|이브이|꼬부기|파이리|잠만보|테라스탈/.test(t)) return "포켓몬";
    if (/원피스|one\s*piece|루피|샹크스/.test(t)) return "원피스";
    if (/파니니|panini|탑스|topps|\bnba\b|\bmlb\b|\bnfl\b|축구\s*카드|야구\s*카드|스포츠\s*카드|호날루|메시|르브론|오타니/.test(t)) return "스포츠카드";
    return "전체";
  }
  if (cat === "lego") {
    if (/스타워즈|star\s*wars/.test(t)) return "스타워즈";
    if (/테크닉|technic/.test(t)) return "테크닉";
    if (/닌자고|ninjago/.test(t)) return "닌자고";
    if (/마인크래프트|minecraft/.test(t)) return "마인크래프트";
    if (/해리\s*포터|호그와트|harry/.test(t)) return "해리포터";
    if (/스피드\s*챔피언|speed\s*champions/.test(t)) return "스피드 챔피언";
    if (/아키텍[처쳐]|architecture|\b210(?:28|34|42|44|51|54|56|58|60|61|62|63)\b/.test(t)) return "아키텍처";
    if (/아이디어스|ideas/.test(t)) return "아이디어스";
    if (/아이콘|icons|크리에이터\s*익스퍼트/.test(t)) return "아이콘";
    if (/마블|어벤져스|아이언맨|캡틴\s*아메리카|스파이더/.test(t)) return "마블";
    if (/배트맨|dc\b/.test(t)) return "DC/배트맨";
    if (/마리오|mario/.test(t)) return "슈퍼마리오";
    if (/시티|city/.test(t)) return "시티";
    if (/크리에이터|creator/.test(t)) return "크리에이터";
    if (/미니피규어|minifigure/.test(t)) return "미니피규어";
    return "전체";
  }
  if (cat === "pc") {
    if (/그래픽카드|지포스|rtx|라데온|geforce/.test(t)) return "그래픽카드";
    if (/cpu|라이젠|ryzen|인텔|코어\s*i[3579]/.test(t)) return "CPU";
    if (/메인보드|마더보드|(?:^|[^가-힣])보드(?![가-힣])|b650|b760|b860|z790|z890|x670|x870|a620|h610/.test(t)) return "메인보드";
    if (/램|ddr[45]|메모리/.test(t)) return "램";
    if (/ssd|nvme|하드|hdd/.test(t)) return "SSD";
    if (/파워|psu|정격/.test(t)) return "파워";
    if (/쿨러|수랭|aio/.test(t)) return "쿨러";
    if (/모니터|울트라기어|ultragear|odyssey|오디세이|크로스오버|crossover|벤큐|benq|알파스캔|와이드뷰|빅빔|매직스테이지|모니터암|\b(ips|va|tn|oled)\b[^]{0,40}\b(qhd|fhd|uhd|4k|\d{2,3}\s*hz)\b/.test(t)) return "모니터";
    if (/키보드/.test(t)) return "키보드";
    if (/마우스/.test(t)) return "마우스";
    if (/헤드셋|이어폰|헤드폰/.test(t)) return "헤드셋";
    if (/노트북|그램|gram/.test(t)) return "노트북";
    if (/케이스/.test(t)) return "케이스";
    return "전체";
  }
  if (cat === "tablet") {
    if (/y700|리전\s*탭|legion\s*y|게이밍\s*태블릿/.test(t)) return "게이밍 태블릿";
    if (/아이패드\s*미니|ipad\s*mini/.test(t)) return "아이패드 미니";
    if (/아이패드|ipad/.test(t)) return "아이패드 프로/에어";
    if (/갤럭시\s*탭|galaxy\s*tab/.test(t)) return "갤럭시 탭";
    if (/펜슬|pencil/.test(t)) return "펜슬/액세서리";
    return "전체";
  }
  if (cat === "tv") {
    if (/스탠바이미|stanbyME|이동식/.test(t)) return "이동식/스탠바이미";
    if (/사운드바|soundbar/.test(t)) return "사운드바";
    if (/올레드|oled/.test(t)) return "OLED TV";
    if (/4k|uhd/.test(t)) return "4K 가성비 TV";
    return "전체";
  }
  if (cat === "game") {
    if (/스위치\s*2|switch\s*2/.test(t)) return "스위치 2";
    if (/닌텐도|스위치|switch|마리오|젤다|포켓몬|커비|스플래툰|동물의\s*숲/.test(t)) return "닌텐도 스위치";
    if (/조이콘|프로콘|joy/.test(t)) return "조이콘/프로콘";
    if (/듀얼센스|dualsense/.test(t)) return "듀얼센스";
    if (/ps5|플레이스테이션|플스/.test(t)) return "플레이스테이션";
    if (/xbox|엑스박스/.test(t)) return "엑스박스";
    if (/스팀덱|steam\s*deck|umpc/.test(t)) return "스팀덱/UMPC";
    return "";
  }
  if (cat === "figure") {
    if (/조이드|zoids|코토부키야/i.test(t)) return "조이드";
    if (/건프라|프라모델|건담|gundam|\b(?:rg|mg|hg|pg)\b/.test(t)) return "건담";
    if (/스타워즈|star\s*wars|다스\s*베이더|만달로리안|스톰트루퍼|클론\s*트루퍼|제다이|요다|카일로\s*렌|보바\s*펫|한\s*솔로|블랙\s*시리즈/.test(t)) return "스타워즈";
    if (/마블|어벤져스|아이언맨|스파이더|캡틴\s*아메리카|토르|로키|닥터\s*스트레인지|핫토이|hot\s*toys|울버린|데드풀|디씨|dc\s*코믹스|\bdc\b|배트맨|슈퍼맨|원더우먼|조커|할리\s*퀸|아쿠아맨|플래시|저스티스/.test(t)) return "마블/DC";
    if (/토미카|미니카|다이캐스트|모형차|자동차\s*피규어|1\s*[:/]\s*1[824](?![0-9])|diecast|부라고|마이스토|오토아트|아이오닉|포르쉐|람보르기니|페라리|벤츠/.test(t)) return "자동차";
    if (/봇치|5등분|오등분|최애의|미쿠|블루\s*아카이브|리제로|미소녀/.test(t)) return "미소녀";
    if (/장식장|진열장|아크릴\s*케이스|쇼케이스|보관함/.test(t)) return "장식장·케이스";
    if (/진격|귀멸|주술|원피스|체인소|나루토|드래곤볼|세일러문|디지몬|프리큐어|원펀맨|하이큐|도쿄\s*리벤저스|애니/.test(t)) return "애니";
    if (/포켓몬|pokemon|닌텐도|마리오/.test(t)) return "애니";
    return "전체";
  }
  if (cat === "book") {
    if (/전권|완결|전집|세트|박스/.test(t)) return "전권·세트";
    return "단행본";
  }
  if (cat === "decor") {
    if (/모니터암|모니터\s*거치대|듀얼\s*모니터|거치대/.test(t)) return "모니터암·거치대";
    if (/조명|스탠드|램프|무드등|LED/.test(t)) return "데스크 조명";
    if (/데스크매트|데스크\s*패드|매트|정리함|케이블/.test(t)) return "데스크매트·정리";
    if (/스피커|사운드바|오디오|앰프/.test(t)) return "스피커·오디오";
    return "전체";
  }
  return "전체";
}

function classifyLive(x) {
  const t = `${x.title || ""} ${x.catLabel || ""}`.toLowerCase();
  // 만화책(단행본·전권·코믹스)은 다른 카테고리보다 먼저 잡습니다.
  if (/만화책|단행본|코믹스|전권|완전판|신장재편판|코믹\s*북/.test(t)) return { cat: "book", sub: subOfCat("book", t), confident: true };
  // 여성 키덜트 모드: 산리오·치이카와 같은 캐릭터 굿즈를 피규어/캐릭터로 받아 줍니다.
  if (FEMALE_MODE && FEM_KEY_RE.test(t)) return { cat: "figure", sub: "캐릭터", confident: true };
  // 진열·장식 용품은 레고/피규어 상품이 아니라 피규어 탭의 장식장으로 보냅니다.
  if (/피규어\s*장|피규어\s*장식장|레고\s*진열장|레고\s*장식장|아크릴\s*케이스|쇼케이스/.test(t)) {
    return { cat: "figure", sub: "장식장·케이스", confident: true };
  }
  // 데스크테리어: 모니터암·데스크 조명·매트처럼 다른 카테고리 키워드와 겹치지 않는 것만 먼저 잡습니다.
  if (/모니터암|모니터\s*거치대|데스크\s*매트|데스크\s*패드|데스크\s*조명|케이블\s*정리|데스크\s*정리/.test(t)) {
    return { cat: "decor", sub: subOfCat("decor", t), confident: true };
  }
  // 레고는 '레고' 또는 'lego'가 제목·브랜드에 명시된 경우에만 레고로 분류합니다.
  if (/레고|lego/.test(t)) {
    return { cat: "lego", sub: subOfCat("lego", t), confident: true };
  }
  if (/아이패드|ipad|갤럭시\s*탭|galaxy\s*tab|태블릿|tablet|샤오신패드|y700|리전\s*탭/.test(t)) {
    return { cat: "tablet", sub: subOfCat("tablet", t), confident: true };
  }
  // 트레이딩 카드(포켓몬·유희왕·원피스·스포츠)는 피규어/게임과 따로 분류합니다.
  // 카드 용품(슬리브·탑로더·덱케이스·바인더)도 카드 탭의 '슬리브·용품'으로 모읍니다.
  if (/카드\s*슬리브|포카\s*슬리브|탑로더|탑\s*로더|드래곤\s*쉴드|덱케이스|덱\s*케이스|카드\s*바인더/.test(t)) {
    return { cat: "card", sub: "슬리브·용품", confident: true };
  }
  if (/포켓몬\s*카드|포켓몬\s*TCG|유희왕|원피스\s*카드|원피스\s*TCG|파니니|탑스\s*카드|\btopps\b|스포츠\s*카드|트레이딩\s*카드|부스터\s*박스|부스터\s*팩|\bTCG\b|카드게임|\bPSA\s*\d/.test(t)) {
    return { cat: "card", sub: subOfCat("card", t), confident: true };
  }
  if (/닌텐도\s*스위치|switch|스위치\s*2|ps5|플레이스테이션|플스[45]|xbox|스팀덱|steam\s*deck|듀얼센스|조이콘|프로콘|게임\s*타이틀|한글판/.test(t)) {
    return { cat: "game", sub: subOfCat("game", t), confident: true };
  }
  if (/피규어|프라모델|건프라|건담|핫토이|넨도로이드|피그마|아트토이|베어브릭|반다이|가면라이더|shf|피규어라이즈/.test(t)) {
    return { cat: "figure", sub: subOfCat("figure", t), confident: true };
  }
  if (/그래픽카드|지포스|rtx|라데온|geforce|\bcpu\b|라이젠|ryzen|메인보드|\bddr[45]\b|\bssd\b|nvme|모니터|울트라기어|ultragear|odyssey|오디세이|크로스오버|알파스캔|벤큐|benq|키보드|마우스|헤드셋|쿨러|파워서플라이|노트북|기계식|키캡|적축|청축|갈축|무접점|핫스왑|텐키리스|풀배열|\baula\b/.test(t)) {
    return { cat: "pc", sub: subOfCat("pc", t), confident: true };
  }
  if (/올레드|oled|qled|\btv\b|티비|스탠바이미|사운드바|프로젝터/.test(t)) {
    return { cat: "tv", sub: subOfCat("tv", t), confident: true };
  }
  return { cat: "", sub: "", confident: false };
}

// 하위 카테고리 이름에 해당하는 핵심 키워드 (탭에서 실제 상품만 남기기 위한 이중 검증)
const SUB_MATCH = {
  "lego|스타워즈": /스타워즈|star\s*wars/i,
  "lego|테크닉": /테크닉|technic/i,
  "lego|닌자고": /닌자고|ninjago/i,
  "lego|마인크래프트": /마인크래프트|minecraft/i,
  "lego|아이콘": /아이콘|icons/i,
  "lego|아이디어스": /아이디어스|ideas/i,
  "lego|아키텍처": /아키텍[처쳐]|architecture|\b210(?:28|34|42|44|51|54|56|58|60|61|62|63)\b/i,
  "lego|스피드 챔피언": /스피드\s*챔피언|speed\s*champions/i,
  "lego|해리포터": /해리\s*포터|호그와트|harry/i,
  "lego|마블": /마블|어벤져스|아이언맨|캡틴|스파이더/i,
  "lego|DC/배트맨": /배트맨|batman|\bdc\b/i,
  "lego|슈퍼마리오": /마리오|mario/i,
  "lego|시티": /시티|\bcity\b/i,
  "lego|크리에이터": /크리에이터|creator/i,
  "lego|미니피규어": /미니피규어|minifigure/i,
  "lego|보태니컬": /보태니컬|botanical|플라워|꽃|장미|난초|분재|다육|튤립|해바라기/i,
  "lego|디즈니": /디즈니|disney|공주|프린세스|겨울왕국|엘사|스티치|미키|미니마우스|인어공주|라푼젤|신데렐라|백설공주/i,
  "lego|프렌즈": /프렌즈|friends/i,
  "lego|동물의 숲": /동물의\s*숲|동숲|animal\s*crossing/i,
  "lego|포켓몬": /포켓몬|pok[eé]mon|피카츄|이부이|꼬부기|파이리|잠만보|뮤츠|리자몽/i,
  "lego|인테리어": /인테리어|아이콘|아이디어|아트|아키텍처|architecture|모듈러|빌딩/i,
  "lego|반지의 제왕": /반지의\s*제왕|리븐델|바라두드|미나스\s*티리스|로한|lorien|로리엔/i,
  "lego|원피스": /원피스|one\s*piece|고잉\s*메리호|밀짚모자|루피/i,
  "lego|아트": /아트|반\s*고흐|고흐|클림트|모네|명화|별이\s*빛나는\s*밤|키스\b/i,
  "pc|자석축 키보드": /자석축|래피드\s*트리거|마그네톡스|홀\s*이펙트|홀\s*이펙트\s*키보드|AULA\s*F87|AULA\s*F108|NX87HE|커세어\s*빵가드|뱅가드\s*pro/i,
  "pc|액세서리": /액세서리|케이스|파우치|거치대|받침|허브|케이블/i,
  "book|원피스": /원피스|one\s*piece/i,
  "book|주술회전": /주술회전|고죠/i,
  "book|귀멸의 칼날": /귀멸/i,
  "book|진격의 거인": /진격의\s*거인/i,
  "book|슬램덩크": /슬램덩크/i,
  "book|드래곤볼": /드래곤볼|드래곤\s*볼/i,
  "book|체인소맨": /체인소\s*맨|체인소맨/i,
  "book|나루토": /나루토/i,
  "book|하이큐": /하이큐/i,
  "book|은혼": /은혼/i,
  "book|블루록": /블루록|blue\s*lock/i,
  "book|스파이패밀리": /스파이\s*패밀리/i,
  "book|명탐정 코난": /명탐정\s*코난|코난/i,
  "book|최애의 아이": /최애의\s*아이/i,
  "book|나츠메 우인장": /나츠메/i,
  "gacha|캡슐토이": /가챠|가샤|캡슐/i,
  "gacha|가샤폰": /가샤폰|가샤|캡슐/i,
  "gacha|이치방쿠지": /이치방\s*쿠지|제일복권|쿠지/i,
  "gacha|랜덤피규어": /랜덤|블라인드|미스터리|서프라이즈/i,
  "gacha|팝마트": /팝마트|pop\s*mart|라부부|크라이베이비/i,
  "figure|애니": /진격의\s*거인|진격의거인|귀멸의\s*칼날|귀멸의칼날|주술회전|원피스|체인소\s*맨|체인소맨|나루토|드래곤볼|블리치|나의\s*히어로|히로아카|하이큐|스파이\s*패밀리|스파이패밀리|에반게리온|장송의\s*프리렌|프리렌|단다단|헌터\s*[xX×]\s*헌터|세일러문|디지몬|프리큐어|원펀맨|도쿄\s*리벤저스|강철의\s*연금술사|애니\s*피규어/i,
  "figure|미소녀": /봇치|5등분|오등분|최애의\s*아이|최애의아이|하츠네\s*미쿠|하츠네미쿠|블루\s*아카이브|블루아카이브|원신|겐신|붕괴|스타레일|니케|리제로|Re:?\s*Zero|홀로라이브|호로라이브|우마무스메|러브\s*라이브|러브라이브|소드\s*아트\s*온라인|유루캠|미소녀|넨도로이드|버추얼\s*싱어/i,
  "figure|마블/DC": /마블|어벤져스|아이언맨|스파이더|캡틴\s*아메리카|토르|로키|닥터\s*스트레인지|블랙\s*위도우|호크아이|핫토이|핫토이즈|울버린|데드풀|타노스|디씨|DC\s*코믹스|\bDC\b|배트맨|슈퍼맨|원더우먼|조커|할리\s*퀸|아쿠아맨|플래시|저스티스/i,
  "figure|스타워즈": /스타워즈|star\s*wars|다스\s*베이더|만달로리안|스톰트루퍼|클론\s*트루퍼|제다이|요다|카일로\s*렌|보바\s*펫|한\s*솔로|블랙\s*시리즈/i,
  "figure|건담": /건담|건프라|프라모델|gunpla|gundam|메탈\s*로봇혼|하이\s*그레이드|마스터\s*그레이드|퍼펙트\s*그레이드|리얼\s*그레이드|(?:^|[^a-z])(?:rg|mg|hg|pg|eg|mgsd)(?![a-z])/i,
  "figure|아크릴 진열장": /장식장|진열장|아크릴\s*(?:케이스|장식장|쇼케이스)|쇼케이스|계단형|보관함|유리장|피규어\s*장|디스플레이\s*박스/i,
  "figure|조이드": /조이드|zoids|코토부키야|타카라토미|\bHMM\b/i,
  "figure|자동차": /토미카|미니카|다이캐스트|모형차|자동차\s*피규어|1\s*[:/]\s*1[824](?![0-9])|1\s*[:/]\s*64(?![0-9])|diecast|부라고|마이스토|오토아트|아이오닉|포르쉐|람보르기니|페라리|벤츠|BMW|테슬라/i,
  "figure|장식장·케이스": /장식장|진열장|아크릴|쇼케이스|보관함|유리장|피규어\s*장/i,
  "card|포켓몬": /포켓몬|pokemon|피카추|리자몽|뮤츠|이브이|꼬부기|파이리|테라스탈|잠만보/i,
  "card|유희왕": /유희왕|yu-?gi-?oh|블랙\s*매지션|푸른\s*눈의\s*백룡|엑조디아|스타터\s*덱/i,
  "card|원피스": /원피스|one\s*piece|루피|샹크스/i,
  "card|스포츠카드": /파니니|panini|탑스|topps|\bnba\b|\bmlb\b|\bnfl\b|축구\s*카드|야구\s*카드|스포츠\s*카드|호날루|메시|르브론|오타니/i,
  "card|산리오": /산리오|시나모롤|쿠로미|마이멜로디|포차코|헬로키티|폼폼푸린/i,
  "card|치이카와": /치이카와|ちいかわ/i,
  "card|포토카드": /포토카드|photocard/i,
  // 파샤코레와 웨하스는 둘 다 '반다이 식완 카드'라 하나로 묶었습니다(2026-12-08 요칭).
  "card|파샤코레·웨하스": /파샤|ぱしゃこれ|pashacore|에모카|웨하스|wafer/i,
  "card|탑로더": /탑로더|탑\s*로더|toploader|35pt/i,
  "card|콜렉트북": /콜렉트북|콜렉트\s*북|collect\s*book|포카\s*바인더|포토카드\s*앨범|포카\s*앨범|4포켓/i,
  "card|슬리브": /슬리브|sleeve|하드\s*슬리브/i,
  // 카드 용품만: 러그·매트리스·완구·생활용품은 제외(예: '플레이 매트'로 딸려온 러그).
  "card|슬리브·용품": /^(?!.*(?:러그|매트리스|요가|주방|욕실|장난감|완구|인형|하우스|방석|카페트|타일|자급제|갤럭시|아이폰|휴대폰|스마트폰|노트북|태블릿|모니터|이어폰)).*(?:슬리브|탑로더|탑\s*로더|드래곤\s*쉴드|덱케이스|덱\s*케이스|카드\s*바인더|카드\s*용품|포카\s*슬리브|카드\s*프로텍터|프로텍터|플레이\s*매트)/i,
  "decor|모니터암·거치대": /모니터암|모니터\s*거치대|듀얼\s*모니터|거치대|모니터\s*스탠드/i,
  "decor|데스크 조명": /조명|스탠드|램프|무드등|LED/i,
  "decor|데스크매트·정리": /데스크매트|데스크\s*패드|매트|정리함|케이블\s*정리|수납/i,
  "decor|스피커·오디오": /스피커|사운드바|오디오|앰프|헤드폰|이어폰/i,
  "game|닌텐도 스위치": /닌텐도|스위치|switch/i,
  "game|스위치 2": /스위치\s*2|switch\s*2/i,
  "game|조이콘/프로콘": /조이콘|프로콘|joy/i,
  "game|플레이스테이션": /ps5|플레이스테이션|플스/i,
  "game|듀얼센스": /듀얼센스|dualsense/i,
  "game|엑스박스": /xbox|엑스박스/i,
  "game|스팀덱/UMPC": /스팀덱|steam\s*deck|umpc/i,
  "tablet|게이밍 태블릿": /y700|리전\s*탭|legion\s*y|게이밍\s*태블릿/i,
  "tablet|아이패드 프로/에어": /아이패드\s*(?:프로|에어|프로\s*\d|에어\s*\d|\d+세대)|ipad\s*(?:pro|air)|(?:아이패드|ipad)(?![^]*?(?:미니|mini))/i,
  "tablet|아이패드 미니": /아이패드\s*미니|ipad\s*mini/i,
  "tablet|갤럭시 탭": /갤럭시\s*탭|galaxy\s*tab/i,
  "tablet|펜슬/액세서리": /펜슬|pencil/i,
  "tv|OLED TV": /올레드|oled/i,
  "tv|게이밍 TV": /게이밍|144hz|120hz/i,
  "tv|이동식/스탠바이미": /스탠바이미|이동식/i,
  "tv|4K 가성비 TV": /4k|uhd/i,
  "tv|사운드바": /사운드바|soundbar/i,
  "book|전권·세트": /전권|완결|전집|세트|박스|만화/i,
  "book|단행본": /만화|단행본|코믹스|코믹/i,
  // 2026-12-12 2차 QA: 부품 이름이 제목에 실제로 있어야 그 부품 칩에 넣습니다.
  // ('보드'가 '키보드'에, '쿨러'가 '쿨러마스터 파워'에 걸려 다른 부품이 새던 오탐 차단)
  "pc|그래픽카드": /그래픽\s*카드|지포스|geforce|라데온|radeon|\brtx\s*\d{3,4}|\bgtx\s*\d{3,4}|\brx\s*\d{4}/i,
  "pc|CPU": /(?:^|[^가-힣])cpu(?![가-힣])|라이젠|ryzen|인텔\s*코어|코어\s*i[3579]|\bi[3579][-\s]?\d{4,5}|스레드리퍼|제온|울트라\s*[579]\s*\d{3}/i,
  "pc|메인보드": /메인보드|마더보드|mainboard|(?:^|[^가-힣A-Z])(?:B650|B760|B860|X670|X870|Z790|Z890|A620|H610|H770|A520|B550)(?:[^0-9]|$)/i,
  "pc|램": /(?:^|[^가-힣])램(?:[^가-힣]|$)|ddr[45]|데스크탑\s*메모리|노트북\s*메모리|메모리\s*모듈/i,
  "pc|SSD": /ssd|nvme/i,
  "pc|파워": /파워\s*(?:서플라이|서플렛)?|power\s*supply|\bpsu\b|정격\s*\d{3,4}\s*w|80\s*plus/i,
  "pc|쿨러": /쿨러|cooler|수랭|aio|히트싱크|공랭|쿨링\s*팬|케이스\s*팬/i,
  "pc|케이스": /(?:^|[^가-힣])케이스(?![가-힣])|미니\s*타워|미들\s*타워|빅\s*타워|강화유리|어항\s*케이스|컴퓨터\s*케이스|\b(?:atx|itx|matx)\b/i,
  "pc|모니터": /모니터|울트라기어|ultragear|odyssey|오디세이|크로스오버|crossover|벤큐|benq|알파스캔|와이드뷰|빅빔|매직스테이지|\b(ips|va|tn|oled)\b[^]{0,40}\b(qhd|fhd|uhd|4k|\d{2,3}\s*hz)\b/i,
  "pc|키보드": /키보드|키캡|스위치|pcb|보강판|하우징|스테빌|윤활|plate|keycap|switch|키트/i,
  "pc|마우스": /마우스/i,
  "pc|헤드셋": /헤드셋|헤드폰/i,
  "pc|노트북": /노트북|laptop|그램|gram/i
};

// ── 2026-12-12 2차 QA: 하위 칩 오염 차단 (카테고리 필터가 다른 상품을 보여 주던 문제) ──
// 원인: 전문몰 검색이 검색어를 무시하고 자기 카탈로그 전체를 돌려주면, 클라이언트가 그 결과를
//       '방금 누른 하위 분류'로 믿고 붙였습니다(그래픽카드 칩에 키보드 스위치·PCB).
// 해결: 하위 분류마다 '제목에 그 부품/작품의 근거가 있는지'를 확인하고, 없으면 버립니다.
//       ok = 제목에 있어야 하는 근거, no = 같은 낱말이 들어 있어도 다른 물건인 경우(부속품·의류 등).
const KD_PART_ACC_RE = /지지대|보조\s*쿨러|방열\s*패드|써멀|서멀|구리스|브라켓|소켓\s*가이드|연장\s*케이블|케이블|컨버터|아답터|어댑터|워터블록|수직\s*장착|장착\s*킷|교체\s*키트|클리너|청소|마우스\s*피트|마우스\s*스케이트|그립\s*테이프|이어패드|이어\s*쿠션/i;
const KD_APPAREL_RE = /롱\s*슬리브|숏\s*슬리브|반\s*소매|긴\s*소매|반팔|긴팔|티셔츠|맨투맨|후드|재킷|자켓|(?:^|[^가-힣])코트|팬츠|바지|유니폼|저지|모자|볼캡|양말|가방|에코백|파우치|지갑|버튼\s*핀|뱃지|배지|스티커|포스터|머그|우산|슬리퍼|의류|수영복/i;
const KD_NON_LEGO_RE = /KEEPPLEY|키플리|키플레이|나노\s*블[록럭]|LOZ|옥스포드|옥스퍼드|메가\s*블[록럭]|메가블럭|호환\s*블록|호환\s*레고|중국\s*블록|GS25/i;
const SUB_EVIDENCE = {
  "pc|그래픽카드": { no: KD_PART_ACC_RE },
  "pc|CPU": { no: new RegExp(KD_PART_ACC_RE.source + "|쿨러|팬|쿨링|방열|메인보드|보드|조립\\s*pc|본체|노트북|워터|뚜따|홀더|holder|ihs|드라마|협찬|소품", "i") },
  "pc|메인보드": { no: /키보드|노트북|그래픽\s*카드|브라켓|쿨러|케이스/i },
  "pc|램": { no: /그래픽|ssd|sd\s*카드|마이크로|usb|외장|카메라|메인보드/i },
  "pc|SSD": { no: /외장|케이스|방열|브라켓|\b독\b|허브|sd\s*카드|usb\s*메모리|메모리\s*카드/i },
  "pc|파워": { no: /케이블|커넥터|어댑터|아답터|분배|쿨러만/i },
  "pc|쿨러": { no: /파워서플라이|파워\s*서플라이|\bpsu\b|정격|80\s*plus|보조\s*쿨러|방열\s*패드|가이드|브라켓/i },
  // PC 케이스는 '강화유리/타워/ATX' 같은 케이스 신호가 있어야 합니다(피규어 진열장·태블릿 케이스 차단).
  "pc|케이스": { ok: /강화\s*유리|미니\s*타워|미들\s*타워|빅\s*타워|어항|컴퓨터\s*케이스|\bpc\s*케이스|시스템\s*케이스|\b(?:atx|itx|matx)\b/i, no: /진열|보관|아크릴|디스플레이|피규어|폰\s*케이스|휴대폰|아이폰|에어팟|이어폰|파우치|하드\s*케이스|3p|수납|필름|스킨|키보드|태블릿|갤럭시|플립|티슈/i },
  "pc|마우스": { no: KD_PART_ACC_RE },
  "pc|헤드셋": { no: /거치대|스탠드|이어패드|쿠션|케이스|헤드셋\s*걸이/i },
  "pc|모니터": { no: /모니터\s*암|모니터\s*거치|거치대|받침|스탠드|노트북|이어폰|이어버드|모니터링|스피커|헤드셋/i },
  "pc|노트북": { no: /거치대|거치|받침|모니터암|마우스|키보드|가방|파우치|잠금|자물쇠|멀티부스트|하드베이|어댑터|충전기|배터리|메모리|\bssd\b|\b램\b/i },
  // 데스크테리어: '스탠드'가 모니터암·스탠딩 데스크에 걸려 조명 칩이 오염되던 문제
  "decor|모니터암·거치대": { ok: /모니터\s*암|모니터\s*거치|모니터\s*스탠드|듀얼\s*모니터|거치대|모니터\s*받침|마운트/i, no: /모션\s*데스크|스탠딩\s*데스크|책상/i },
  "decor|데스크 조명": { ok: /조명|스탠드|램프|무드등|led|라이트/i, no: /모니터\s*암|모니터\s*거치|거치대|모니터\s*스탠드|모션\s*데스크|스탠딩|책상|데스커|데스크\s*매트|장패드|도어|서랍/i },
  "decor|데스크매트·정리": { ok: /매트|장패드|데스크\s*패드|정리|수납|케이블|트레이|받침/i, no: /모션\s*데스크|스탠딩|책상|데스커|책장|서랍|의자|모니터\s*암/i },
  "decor|스피커·오디오": { ok: /스피커|사운드바|오디오|앰프|헤드폰|이어폰|dac/i, no: /모션\s*데스크|스탠딩|책상|데스커|모니터\s*암|거치대/i },
  // 카드: '슬리브'가 '롱슬리브(의류)'에 걸려 포켓몬센터 옷이 카드 용품으로 올라오던 문제
  "card|슬리브·용품": { ok: /(?:^|[^가-힣])슬리브|포카\s*슬리브|카드\s*슬리브|하드\s*슬리브|소프트\s*슬리브|탑\s*로더|탑로더|드래곤\s*쉴드|덱\s*케이스|덱케이스|카드\s*바인더|포카\s*바인더|콜렉트\s*북|콜렉트북|포토카드\s*앨범|에모카|플레이\s*매트|카드\s*케이스/i, no: KD_APPAREL_RE },
  "card|스포츠카드": { no: /보드게임|모노폴리|monopoly|퍼즐|보드\s*게임/i },
  // 레고: 게임·LED 키트·아크릴 케이스·비레고 블록은 세트가 아닙니다
  "lego|반지의 제왕": { no: /\bPS[345V]\b|PSVITA|플레이스테이션|닌텐도|게임|소프트|led|조명|아크릴|케이스|진열|장식장|보관함|디스플레이/i },
  "lego|아이디어스": { no: /게임|\bPS[345V]\b|PSVITA|led|조명|아크릴|케이스|진열|장식장/i },
  "lego|포켓몬": { no: /인형|봉제|쿠션|키링|가챠|피규어\s*$|굿즈/i },
  // 도료·공구·데칼 같은 프라모델 작업용품은 피규어가 아닙니다.
  "figure|건담": { no: /도료|물감|붓|에어브러시|트레이|접시|니퍼|퍼티|서페잍서|프라이머|데칼|마스킹|핑셋|핀셋|공구|작업\s*매트/i },
};
function subTitleEvidence(cat, sub, sub3, title) {
  if (!cat || !sub || sub === "전체") return null;
  const t = String(title || "");
  if (!t) return false;
  // 레고 탭의 어떤 하위 칩이든 '레고가 아닌 블록·게임·굿즈'는 세트가 아닙니다.
  if (cat === "lego") {
    if (KD_NON_LEGO_RE.test(t)) return false;
    if (typeof isLegoTitle === "function" && !isLegoTitle(t)) return false;
  }
  if (cat === "figure") {
    // 조이드(HMM)를 '프라모델'이라는 낱말 때문에 건담으로 받지 않습니다.
    if (sub === "건담" && /조이드|zoids|ゾイド|코토부키야\s*HMM/i.test(t)) return false;
  }
  const ev = SUB_EVIDENCE[cat + "|" + sub];
  if (!ev) {
    // 기존 오탐 제외 목록(SUB_EXCLUDE)도 하위 칩 판정에 같이 씁니다.
    try {
      const ex = SUB_EXCLUDE[cat + "|" + sub];
      if (ex && ex.test(t)) return false;
    } catch (eEx) {}
    return null;
  }
  if (ev.ok && !ev.ok.test(t)) return false;
  if (ev.no && ev.no.test(t)) return false;
  return true;
}

// 자모(ㅁㄴㅇㄹ)·기호만으로 된 테스트용 상품명은 화면·검색에서 뺍니다(2026-12-12 2차 QA).
// 완성형 한글(가-힣)이 하나도 없이 자모만 있으면 뜻이 없는 타자라 테스트 상품·오타로 봅니다.
function kdHasJamoOnlyText(s) {
  return /[ㄱ-ㅎㅏ-ㅣ]/.test(s) && !/[가-힣]/.test(s);
}
function isTestNoiseTitle(title) {
  const s = String(title || "").replace(/\s+/g, " ").trim();
  if (!s) return true;
  if (kdHasJamoOnlyText(s)) return true;
  if (/^(?:test|테스트)\s*(?:상품|product|item)?\s*\d*$/i.test(s)) return true;
  return false;
}
function isMashQuery(q) {
  const s = String(q || "").replace(/\s+/g, "").trim();
  if (!s) return true;
  return kdHasJamoOnlyText(s);
}
const GAME_MATCH3 = {
  "스위치 2": /스위치\s*2|switch\s*2|스위치2/i,
  "OLED·라이트": /oled|라이트|light|lite/i
};
// 실물 게임 소프트(패키지·게임칩·카트리지·디스크)에서 빼야 하는 기기·주변기기.
// 사용자 기준: 게임 타이틀 안에는 오직 게임 칩/CD만. 본체·패드·케이스·아미보·기프트카드·코드 모두 제외.
const GAME_HW_NOISE_RE = /본체|콘솔|번들|세트\s*구성|조이콘|프로콘|듀얼센스|컨트롤러|무선\s*패드|게임\s*패드|패드\b|충전|거치|스탠드|독\b|미니독|케이스|파우치|보호\s*필름|필름|스킨|커버|헤드셋|이어폰|마이크|아미보|amiibo|기프트\s*카드|상품권|다운로드\s*코드|디지털\s*코드|구독\s*권|멤버십|게임\s*패스|게임패스|리모컨|키캡|액세서리|악세사리|조이스틱|스로틀|핸들|레이싱\s*휠|충전\s*독|수납|보관함/i;
const GAME_SOFT_OK_RE = /게임|소프트|타이틀|한글판|패키지|칩|카트리지|디스크|CD|블루레이|에디션|컬렉션|DLC|정발|일판|북미판|예약/i;
// 기종별 실물 소프트 필터(제목에 기종이 없어도 검색어 맥락으로 판단).
const GAME_SOFT_MATCH3 = {
  "게임 칩": (t) => GAME_SOFT_OK_RE.test(t) && !/플레이스테이션|\bps[45]\b|플스|xbox|엑스박스|스팀덱/i.test(t),
  "게임 CD": (t) => GAME_SOFT_OK_RE.test(t) && !/닌텐도|스위치|switch|xbox|엑스박스|스팀덱/i.test(t),
  "게임 타이틀": (t) => GAME_SOFT_OK_RE.test(t) && !/닌텐도|스위치|switch|플레이스테이션|\bps5\b|플스/i.test(t)
};
const GAME_HW_ONLY_RE = /본체|콘솔|슬림|디지털\s*에디션|블루레이\s*(?:드라이브|에디션)|1TB|512GB|825GB/i;
// 여성 모드 '피규어/인형'의 캐릭터·봉제인형·키링 하위 칩에서는 상품명에 봉제·키링·아크릴 같은
// 단어가 들어가는 것이 정상입니다(그 단어가 곧 상품). 그래서 FIGURE_NOISE_RE(부속품·굿즈 차단)를
// 이 하위 칩에서는 적용하지 않습니다. 2026-12-08
function figureSubOwnsTitleWords() {
  // '아크릴 진열장'은 케이스·보관함이 곧 상품이라 부속품 단어 차단을 적용하지 않습니다.
  if (activeCat === "figure" && (activeSub === "아크릴 진열장" || activeSub === "장식장·케이스")) return true;
  return !!(FEMALE_MODE && activeCat === "figure" && activeSub && activeSub !== "전체" && FEM_PF_SUB_MATCH[activeSub]);
}
// 캐릭터·IP 하위 칩(치이카와·몬치치·미피·팝마트 IP 등)에서 '굿즈 형태'가 있어야 보여 줍니다.
// (몬치치 런치백·미피 캐리어·몰리 사료·쿠보 가위 같은 잠화 차단 — 2026-12-08)
const FIGURE_GOODS_FORM_RE = /인형|키링|키홀더|피규어|봉제|마스코트|쿠션|플러시|플러쉬|누이|아크릴|스탠드|가챠|캡슐|쿠지|블라인드|미니어처|백찬|스트랩|굿즈|피겨|스퀴시|피규어\s*세트|랜덤\s*박스|토이/i;
const POPMART_BAD_RE = /사료|간식|렌치|가위|헤어|네크리스|목걸이|반지|머그|셔츠|캐리어|애견|반려견|반려묘/i;
const FEM_GOODS_REQUIRED = new Set(["몬치치", "미피", "스컬판다", "히로노", "디무", "몰리", "트윙클트윙클", "쿠보"]);

// 2026-12-08 전수 오탐 감사: '블리치' 헤어제품·'하이큐' 도로안전용품·'아냐' 부츠처럼
// 낱말 일부만 겹치는 잡화가 피규어 탭에 올라왔습니다. 피규어 탭은 '피규어/프라모델 신호'가 있는 상품만 보여 줍니다.
const FIGURE_PRODUCT_RE = /피규어|피겨|프라모델|프라\b|건프라|건담|넨도로이드|넨도|figma|figuarts|피겨아츠|룩업|look\s*up|큐포스켓|q\s*posket|스케일|1\s*\/\s*\d{2,3}|조립|모형|미니어처|다이캐스트|토미카|가샤|캡슐|봉제|인형|마스코트|키링|플러시|누이|아크릴\s*스탠드|텐토|소프비|이치방쿠지|제일복권|쿠지|반프레스토|메가하우스|코토부키야|반다이|굿스마일|타카라토미|해즈브로|비스트킹덤|핫토이|블라이스|오시웍스|피코도|palverse|아도케네트|adokenette/i;
const GAME_SOFT_NOISE_RE = /한글판|정식\s*발매|게임\s*소프트|얼티밋\s*에디션|디럭스\s*에디션|스탠다드\s*에디션|시즌\s*패스/i;
// 피규어 탭에 '조립'·'1/144' 같은 낱말만 걸려 들어오는 도로안전·생활용품
const NON_FIGURE_OBJECT_RE = /도로|유도봉|반사경|전선|차량\s*용|안전용품|차량진입|주차|볼라드|콘\s*혼|파라솔|텐트|우산|가위|주방|욕실|화장품|샴푸|사료|간식/i;
function isFigureProductTitle(title, sub) {
  const t = String(title || "");
  if (sub === "아크릴 진열장" || sub === "장식장·케이스") {
    if (!/아크릴|쇼케이스|진열장|피규어\s*장(?![가-힣])|레고\s*장(?![가-힣])|디스플레이\s*박스|계단형/i.test(t)) return false;
    if (/벽난로|거실장|주방|수납장|책장|옷장|와인장|수석장|신발장|냉장고|화장대|사무용|서랍/i.test(t)) return false;
    // 진열장이 아니라 '진열장에 넣을 피규어'인 상품(예: 쇼케이스 시리즈 피규어)은 뺍니다.
    if (/피규어\s*$|피규어\s+[A-Z]\d|피규어\s*\(/.test(t) && !/진열장|장식장|아크릴\s*케이스/i.test(t)) return false;
    return true;
  }
  if (NON_FIGURE_OBJECT_RE.test(t) && !/피규어|프라모델|건프라|넨도로이드|룩업|figuarts/i.test(t)) return false;
  if (!FIGURE_PRODUCT_RE.test(t)) return false;
  if (GAME_SOFT_NOISE_RE.test(t) && !/피규어|프라모델|건프라|넨도로이드/i.test(t)) return false;
  return true;
}

const CARD_ACC_OK_RE = /카드\s*슬리브|포카\s*슬리브|슬리브|탑로더|탑\s*로더|드래곤\s*쉴드|덱케이스|덱\s*케이스|카드\s*바인더|바인더|플레이\s*매트|컬렉션\s*파일|카드\s*보관|카드\s*케이스|콜렉트\s*북|콜렉트북|포카\s*앨범|포토카드\s*앨범|에모카/i;
const SPORT_CARD_NOISE_RE = /유니폼|저지|축구화|축구공|머플러|응원\s*(?:도구|용품|봉)|사인볼|사인\s*볼|액자|포스터|티셔츠|모자|양말/i;

function matchesSub(it, cat, sub, sub3) {
  if (!sub || sub === "전체") return true;
  // 전자·PC 소분류로 묶인 TV·태블릿 — 실제 상품 카테고리(tv/tablet) 기준으로 3단까지 매칭합니다.
  if (cat === "pc" && (sub === "TV" || sub === "태블릿")) {
    const subCat = sub === "TV" ? "tv" : "tablet";
    if (it.cat !== subCat) return false;
    if (!sub3 || sub3 === "전체") return true;
    return matchesSub(it, subCat, sub3, "");
  }
  // ── 전수 오탐 감사(2026-12-08): 낱말 일부만 겹친 잠화·가전·게임 소프트를 각 탭에서 걸러 냅니다.
  const tt = String(it.title || "");
  // 2026-12-12 2차 QA: 하위 칩마다 '제목에 그 부품/작품의 근거'를 요구합니다.
  // (몰 카탈로그가 검색어를 무시해도 다른 부품이 섞이지 않게 — 그래픽카드 칩의 키보드 스위치 등)
  if (subTitleEvidence(cat, sub, sub3, tt) === false) return false;
  if (cat === "card" && (sub === "탑로더" || sub === "콜렉트북" || sub === "슬리브" || sub === "슬리브·용품")) {
    if (!CARD_ACC_OK_RE.test(tt)) return false;
    if (/자급제|갤럭시|아이폰|휴대폰|스마트폰|노트북|태블릿|모니터|이어폰|스마트워치/i.test(tt)) return false;
  }
  if (cat === "card" && sub === "스포츠카드") {
    if (SPORT_CARD_NOISE_RE.test(tt)) return false;
    if (!/파니니|panini|topps|톱스|트레이딩|NBA|MLB|NFL|호날두|메시|르브론|오타니|카드\s*(?:팩|박스|세트)/i.test(tt)) return false;
    if (/FC\s*\d|킥오프|닌텐도|플스|PS[45]|\bEA\b|KONAMI|게임\s*타이틀|온라인\s*게임/i.test(tt)) return false;
  }
  if (cat === "game") {
    if (sub === "스팀덱/UMPC") {
      if (!/스팀\s*데크|steam\s*deck|umpc|rog\s*ally|리전\s*고|onexplayer|gpd\s*win|아야\s*네오/i.test(tt)) return false;
      if (/독\b|도킹|허브|케이스|그립|스탠드|거치/i.test(tt) && !/스팀\s*데크\s*(?:oled|본체)|umpc\s*본체/i.test(tt)) return false;
    }
    if (sub === "엑스박스" && /플레이스테이션|플스|\bPS[45]\b|닌텐도|스위치/i.test(tt)) return false;
    if (sub === "플레이스테이션" && /닌텐도|스위치|\bXBOX\b|엑스박스/i.test(tt)) return false;
    if (sub === "닌텐도 스위치" && /플레이스테이션|플스|\bPS[45]\b|\bXBOX\b|엑스박스/i.test(tt)) return false;
  }
  if (cat === "pc" && sub === "마우스" && /미키\s*마우스|마우스\s*(?:인형|키링|패드|커버|그립|스케이트)/i.test(tt)) return false;
  if (cat === "pc" && sub === "액세서리" && !/케이스|파우치|거치대|받침|허브|케이블|키캡|마우스\s*패드|장패드|팜레스트|스탠드|보강판|슬리브|쿨러|방진|먼지/i.test(tt)) return false;
  if (cat === "pc" && sub === "액세서리" && /주얼리|브로치|반지|목걸이|귀걸이|헤어/i.test(tt)) return false;
  if (cat === "card" && /스피커|턴테이블|이어폰|헤드폰|주얼리|브로치|머그|가위|렌지|사료|캐리어/i.test(tt)) return false;
  if (/냉장고|세탁기|건조기|공기청정기|가습기|선풍기|에어컨|전기밥솥|청소기/i.test(tt) && !/데스크|모니터|피규어/i.test(sub)) return false;
  if (cat === "game" && sub3 && sub3 !== "전체") {
    const t3 = String(it.title || "");
    // 소프트 탭: 기기·주변기기는 무조건 제외하고 실물 게임만 남깁니다.
    if (GAME_SOFT_MATCH3[sub3]) {
      if (GAME_HW_NOISE_RE.test(t3)) return false;
      // 본체 번들(마리오 카트 월드 세트·스칼렛 바이올렛 에디션 등)은 20만원 이상이라 소프트에서 뺍니다.
      if ((Number(it.now) || 0) >= 200000) return false;
      return GAME_SOFT_MATCH3[sub3](t3);
    }
    // 본체 탭: 본체 기기만.
    if (sub3 === "PS5 본체" || sub3 === "콘솔 본체") {
      if (!GAME_HW_ONLY_RE.test(t3)) return false;
      return !/게임\s*(칩|CD|타이틀)|소프트웨어|패키지\s*게임/i.test(t3);
    }
    const re3 = GAME_MATCH3[sub3];
    if (re3) return re3.test(t3);
  }
  // 태블릿: '아이패드 프로/에어'와 '아이패드 미니'를 완전히 분리합니다(미니가 프로/에어에 섞이지 않게).
  if (cat === "tablet") {
    const tt = String(it.title || "");
    const miniTab = /아이패드\s*미니|ipad\s*mini|미니\s*\d|mini\s*\d/i.test(tt);
    if (sub === "아이패드 미니") return miniTab;
    if (sub === "아이패드 프로/에어") return /아이패드|ipad/i.test(tt) && !miniTab;
  }
  // '캡슐토이' 하위 칩에는 이치방쿠지·제일복권이 섞이지 않게 — 실제 가챠·가샤폰·캡슐토이만.
  if (cat === "gacha" && sub === "캡슐토이") {
    const gt = String(it.title || "");
    return /가챠|가샤|캡슐/i.test(gt) && !/이치방\s*쿠지|제일복권/i.test(gt);
  }
  // 여성 모드 '피규어/인형' 탭: 피규어·인형 하위 칩을 한 탭에서 함께 매칭합니다.
  if (FEMALE_MODE && cat === "figure" && sub === "애니캐릭터" && sub3 && sub3 !== "전체") {
    const are = FEM_ANIME_MATCH[sub3];
    if (are) return are.test(String(it.title || ""));
  }
  // 팝마트 하위 칩은 개별 IP(스컬판다·히로노·디무·몰리)로 좁혀 봅니다.
  if (FEMALE_MODE && cat === "figure" && sub === "팝마트" && sub3 && sub3 !== "전체") {
    const pre = FEM_POPMART_MATCH[sub3];
    if (!pre || !pre.test(tt) || POPMART_BAD_RE.test(tt)) return false;
    return FIGURE_GOODS_FORM_RE.test(tt) || /팝마트|pop\s*mart/i.test(tt);
  }
  if (FEMALE_MODE && cat === "figure" && FEM_PF_SUB_MATCH[sub]) {
    if (!FEM_PF_SUB_MATCH[sub].test(tt) || POPMART_BAD_RE.test(tt)) return false;
    if (FEM_GOODS_REQUIRED.has(sub)) return FIGURE_GOODS_FORM_RE.test(tt) || /팝마트|pop\s*mart/i.test(tt);
    return true;
  }
  if (cat === "card" && sub === "스포츠카드") {
    const st = String(it.title || "");
    if (SPORT_CARD_NOISE_RE.test(st)) return false;
  }
  if (cat === "figure") return matchFigureSub(it.title, sub, sub3, it.sub);
  const re = SUB_MATCH[cat + "|" + sub];
  const title = String(it.title || "");
  // 2026-12-12 2차 QA: 제목에 근거(SUB_MATCH)가 있는 하위 칩은 제목으로만 판정합니다.
  // 예전에는 분류기가 붙인 하위 분류가 같으면 무조건 통과시켜('it.sub === sub'),
  // 검색어를 무시하는 몰 카탈로그가 그 칩의 상품으로 둔갑했습니다.
  if (re) return re.test(title);
  if (it.sub === sub) return true;
  const token = String(sub).split("/")[0].trim();
  return token ? title.includes(token) : false;
}

// 피규어 작품별 엄격 매칭: 제목에 해당 작품/캐릭터가 실제로 있어야 노출한다.
const FIGURE_MATCH3 = {
  "진격의 거인": /진격의\s*거인|진격의거인|리바이|에렌|미카사|조사병단/i,
  "귀멸의 칼날": /귀멸의\s*칼날|귀멸의칼날|탄지로|네즈코|젠이츠|이노스케|렌고쿠|무잔/i,
  주술회전: /주술회전|고죠|이타도리|메구미|노바라|스쿠나|후시구로/i,
  원피스: /원피스|루피|조로|나미|상디|쵸파|에이스|니코\s*로빈/i,
  체인소맨: /체인소\s*맨|체인소맨|마키마|덴지|파워|포치타|아키/i,
  나루토: /나루토|카카시|사스케|사쿠라|이타치|마이트\s*가이/i,
  드래곤볼: /드래곤볼|손\s*오공|베지터|프리더|부우|피콜로/i,
  블리치: /블리치|이치고|루키아|젠파치|우루오라|이시다/i,
  "나의 히어로 아카데미아": /나의\s*히어로|히로아카|데쿠|바쿠고|토도로키|우라라카/i,
  하이큐: /하이큐|히나타|카게야마|쿠로오|보쿠토/i,
  "스파이 패밀리": /스파이\s*패밀리|스파이패밀리|아냐|요르|로이드|본드/i,
  에반게리온: /에반게리온|에바\b|아스카|레이\b|신지|미사토/i,
  "장송의 프리렌": /장송의\s*프리렌|프리렌|페른|슈타르크|히멜/i,
  단다단: /단다단|오카룽|모모\s*아야세|아이라|짜쿠/i,
  "헌터x헌터": /헌터\s*[xX×]\s*헌터|곤\s*프릭스|킬루아|히소카|쿠라피카/i,
  "봇치 더 록": /봇치|고토\s*히토리|키타\s*이쿠요|야마다\s*료|이지치\s*니지카|히로이\s*키쿠리|결속밴드/i,
  "5등분의 신부": /5등분|오등분|나카노|이치카|니노|요츠바|이츠키/i,
  "최애의 아이": /최애의\s*아이|최애의아이|아쿠아|루비|호시노|아카네|가나/i,
  "하츠네 미쿠": /하츠네\s*미쿠|하츠네미쿠|버추얼\s*싱어|보컬로이드|피아프로/i,
  "블루 아카이브": /블루\s*아카이브|블루아카이브|아리스|시오리|호시노|유우카|미카/i,
  원신: /원신|겐신|genshin|벤티|라이덴|후타오|나히다/i,
  "붕괴: 스타레일": /붕괴|스타레일|호요버스|아낙사|카프카|제레/i,
  니케: /니케|NIKKE|승리의\s*여신|바이퍼|라피|아니스/i,
  리제로: /리제로|Re:?\s*Zero|에밀리아|스바루|베아트리스|렘(?!\s*블랑)|라무/i,
  홀로라이브: /홀로라이브|호로라이브|hololive|미오|스이세이|후부키/i,
  우마무스메: /우마무스메|우마\s*무스메|프리티\s*더비|스테이\s*골드|스페셜\s*위크/i,
  러브라이브: /러브\s*라이브|러브라이브|니지가사키|아유무|호노카/i,
  "소드 아트 온라인": /소드\s*아트\s*온라인|\bSAO\b|아스나|키리토|리파/i,
  유루캠: /유루캠|유루\s*캠프|시마\s*린|나데시코|치아키/i,
  // 건프라 등급 — 실제 구매 단위가 등급명입니다(EG 8,400원 · HG 1.5만 · MGSD 10.8만).
  EG: /(?:^|[^A-Za-z])EG(?:[^A-Za-z]|$)|엔트리\s*그레이드/i,
  HG: /(?:^|[^A-Za-z])HG(?:[^A-Za-z]|$)|하이\s*그레이드/i,
  RG: /(?:^|[^A-Za-z])RG(?:[^A-Za-z]|$)|리얼\s*그레이드/i,
  MG: /(?:^|[^A-Za-z])MG(?:[^A-Za-z]|$)|마스터\s*그레이드/i,
  MGSD: /MGSD/i,
  PG: /(?:^|[^A-Za-z])PG(?:[^A-Za-z]|$)|퍼펙트\s*그레이드/i,
  "SD/BB": /(?:^|[^A-Za-z])SD(?:[^A-Za-z]|$)|BB\s*전사|SD\s*건담/i,
  "국산 밀리터리": /아카데미|KF-?21|F-?35|F-?15|M1A1|에이브람스|포니\s*2|아반라/i
};

function matchFigureSub(title, sub, sub3, itemSub) {
  const t = String(title || "");
  if (!isFigureProductTitle(t, sub)) return false;
  if (sub === "전체") return FIGURE_BASE_RE.test(t);
  if (sub3 && sub3 !== "전체") {
    const re3 = FIGURE_MATCH3[sub3];
    if (re3) return re3.test(t);
  }
  // 2026-12-12 2차 QA: 조이드(HMM)는 '프라모델'이 들어가도 건담이 아닙니다.
  if (sub === "건담" && /조이드|zoids|ゾイド|코토부키야\s*HMM/i.test(t)) return false;
  if (sub === "애니" || sub === "미소녀") {
    const base = SUB_MATCH["figure|" + sub];
    if (!base || !base.test(t)) return false;
    if (sub === "애니") {
      return !/봇치|5등분|오등분|최애의|하츠네|블루\s*아카이브|원신|붕괴|스타레일|니케|리제로|홀로라이브|우마무스메|러브\s*라이브|소드\s*아트|유루캠|미소녀/.test(t);
    }
    return !/진격의\s*거인|귀멸|주술회전|원피스|체인소|나루토|드래곤볼|블리치|나의\s*히어로|하이큐|스파이\s*패밀리|에반게리온|프리렌|단다단|헌터/.test(t) && !/세일러\s*문|sailor\s*moon|美少女戦士/i.test(t);
  }
  if (sub === "자동차" || sub === "조이드" || sub === "건담" || sub === "애니" || sub === "미소녀" || sub === "마블/DC" || sub === "스타워즈" || sub === "장식장·케이스" || sub === "아크릴 진열장") {
    // 제목 근거를 먼저 봅니다 — 예전에는 분류기가 붙인 하위 분류(itemSub)가 같으면
    // 무조건 통과해서 건담이 '자동차' 칩에 올라왔습니다(2026-12-12 2차 QA).
  } else if (itemSub === sub) return true;
  // 여성 모드 전용 하위 칩(치이카와·산리오·젤리캣·팝마트 등)은 SUB_MATCH에 없어,
  // 예전에는 여기서 전부 false가 되어 당근·중고나라 매물이 0건으로 사라졌습니다.
  const re = SUB_MATCH["figure|" + sub] || FEM_PF_SUB_MATCH[sub];
  if (re) return re.test(t);
  return itemSub === sub;
}

// 상단 구간에서 한 브랜드/카테고리만 몰리지 않도록 라운드로빈으로 섞습니다.
function diversifyTop(list, band) {
  const n = Math.min(list.length, band || 24);
  if (n < 6) return list;
  const head = list.slice(0, n * 2);
  const tail = list.slice(n * 2);
  const buckets = new Map();
  head.forEach(it => {
    const key = it.cat || "etc";
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(it);
  });
  const out = [];
  let progressed = true;
  while (out.length < n && progressed) {
    progressed = false;
    for (const arr of buckets.values()) {
      if (out.length >= n) break;
      const next = arr.shift();
      if (next) { out.push(next); progressed = true; }
    }
  }
  const used = new Set(out.map(x => x.id));
  return out.concat(head.filter(x => !used.has(x.id))).concat(tail);
}

// ── 홈 인기순 카테고리 다양화 ──────────────────────────────────────
// 그래픽카드·TV처럼 물량이 많은 품목이 상단 20칸을 독점하던 문제를 막습니다.
// 상위 풀(POP_SHUFFLE_POOL)을 '카테고리 라운드로빈 + 중분류 상한 + 3연속 금지'로 다시 뽑고,
// 그 풀 안에서만 순서를 섞습니다.
const HOME_DIVERSE_GROUPS = ["lego", "figure", "game", "pc", "decor", "card"];
function homeCatOf(it) {
  const c = String((it && it.cat) || "");
  if (!c || c === "tablet" || c === "tv") return "etc";
  return c;
}
function homeSubOf(it) {
  const raw = String((it && (it.sub || it.catLabel)) || "").split("·")[0].trim();
  return raw || homeCatOf(it);
}
function homeDiverseTop(list, limit) {
  const total = Math.min(Math.max(0, limit || POP_SHUFFLE_POOL), list.length);
  if (total < 6) return list;
  const out = [];
  const picked = new Set();
  const catN = new Map();
  const subN = new Map();
  let runCat = "";
  let runN = 0;
  const baseCat = Math.max(2, Math.ceil(total / HOME_DIVERSE_GROUPS.length));
  const canTake = (it, relaxed) => {
    if (!it || picked.has(it.id)) return false;
    const c = homeCatOf(it);
    const s = homeSubOf(it);
    if ((catN.get(c) || 0) >= baseCat + (relaxed ? 1 : 0)) return false;
    if ((subN.get(c + "|" + s) || 0) >= 2 + (relaxed ? 1 : 0)) return false;
    if (c === runCat && runN >= 2) return false;
    return true;
  };
  const take = (it) => {
    out.push(it);
    picked.add(it.id);
    const c = homeCatOf(it);
    const s = homeSubOf(it);
    catN.set(c, (catN.get(c) || 0) + 1);
    subN.set(c + "|" + s, (subN.get(c + "|" + s) || 0) + 1);
    if (c === runCat) runN += 1;
    else { runCat = c; runN = 1; }
  };
  // 1) 여섯 카테고리(레고·피규어·게임·PC·데스크테리어·카드)를 번갈아 한 칸씩 채웁니다.
  const byGroup = new Map();
  for (const it of list) {
    const g = homeCatOf(it);
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g).push(it);
  }
  let progressed = true;
  while (out.length < total && progressed) {
    progressed = false;
    for (const g of HOME_DIVERSE_GROUPS.concat(["etc"])) {
      if (out.length >= total) break;
      const q = byGroup.get(g);
      if (!q || !q.length) continue;
      for (let i = 0; i < q.length; i++) {
        if (!canTake(q[i], false)) continue;
        take(q[i]);
        q.splice(i, 1);
        progressed = true;
        break;
      }
    }
  }
  // 2) 상한을 한 칸씩 풀어 남은 자리를 채웁니다(카테고리 상품이 모자랄 때 대비).
  for (const it of list) {
    if (out.length >= total) break;
    if (canTake(it, true)) take(it);
  }
  // 3) 그래도 남으면 점수 순서대로.
  for (const it of list) {
    if (out.length >= total) break;
    if (!picked.has(it.id)) { out.push(it); picked.add(it.id); }
  }
  return out.concat(list.filter(x => !picked.has(x.id)));
}
// 같은 카테고리가 세 번 연속 나오지 않게 자리만 바꿉니다(묶음은 유지 → 새로고침마다 조금씩 달라짐).
function shuffleHomeTop(pool) {
  const arr = pool.slice();
  // 2026-12-27: Math.random → KST 날짜 해시(같은 날엔 새로고침해도 같은 순서, 날짜가 바뀌면 달라짐).
  const kdShufDay = kdDayStrNow();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(kdDayHash(kdShufDay + "|homeshuf|" + i + "|" + String((arr[i] && (arr[i].id || arr[i].title)) || "")) * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  for (let i = 2; i < arr.length; i++) {
    const a = homeCatOf(arr[i - 2]), b = homeCatOf(arr[i - 1]), c = homeCatOf(arr[i]);
    if (a !== b || b !== c) continue;
    const k = arr.findIndex((x, idx) => idx > i && homeCatOf(x) !== b);
    if (k > i) { const t = arr[i]; arr[i] = arr[k]; arr[k] = t; }
  }
  return ensureGroupSpread(arr, 20);
}
// 2026-12-09 사용자 지시: 남자 홈 1~20위가 레고·게임으로만 차고 피규어·카드가 20위 밖으로 밀리지 않게,
// 대표 상품을 1~2칸씩만 자연스럽게 끌어올립니다(순서만 바꾸므로 상품이 사라지지는 않습니다).
function ensureMaleHomeMix(arr, win) {
  const limit = Math.min(win || 20, arr.length);
  if (!Array.isArray(arr) || limit < 8) return arr;
  const scan = Math.min(arr.length, Math.max(40, limit * 3));
  const countIn = (cat) => {
    let n = 0;
    for (let i = 0; i < limit; i++) if (homeCatOf(arr[i]) === cat) n += 1;
    return n;
  };
  for (const [cat, want] of [["card", 2], ["figure", 2]]) {
    let have = countIn(cat);
    while (have < want) {
      let pickIdx = -1, pickBonus = -1;
      for (let i = limit; i < scan; i++) {
        const x = arr[i];
        if (!x || homeCatOf(x) !== cat) continue;
        const t = String(x.title || "");
        const bonus = cat === "card"
          ? (/포켓몬\s*카드|포켓몬카드|원피스\s*카드|유희왕/i.test(t) ? 2 : 0)
          : (/핫토이|넨도로이드|피그마|SHF|건프라|건담|메가하우스|반프레스토|초합금/i.test(t) ? 2 : 0);
        if (bonus > pickBonus) { pickBonus = bonus; pickIdx = i; }
        if (bonus === 2) break;
      }
      if (pickIdx < 0) break;
      const cnt = {};
      for (let i = 0; i < limit; i++) { const c = homeCatOf(arr[i]); cnt[c] = (cnt[c] || 0) + 1; }
      let swap = -1;
      for (let i = limit - 1; i >= Math.floor(limit / 2); i--) {
        const c = homeCatOf(arr[i]);
        if (c === cat || (cnt[c] || 0) < 3) continue;
        swap = i; break;
      }
      if (swap < 0) break;
      const tmp = arr[swap]; arr[swap] = arr[pickIdx]; arr[pickIdx] = tmp;
      have += 1;
    }
  }
  return arr;
}

// 상위 20칸 안에 풀에 있는 카테고리가 빠짐없이 한 번씩은 보이게 자리를 바꿉니다.
// (데스크테리어·카드처럼 물량이 적은 카테고리가 섞기에서 밀려나지 않도록)
function ensureGroupSpread(arr, win) {
  const limit = Math.min(win, arr.length);
  const poolSize = Math.min(POP_SHUFFLE_POOL, arr.length);
  const inHead = new Set();
  for (let i = 0; i < limit; i++) inHead.add(homeCatOf(arr[i]));
  const inPool = new Set();
  for (let i = 0; i < poolSize; i++) inPool.add(homeCatOf(arr[i]));
  for (const g of inPool) {
    if (inHead.has(g)) continue;
    const j = arr.findIndex((x, idx) => idx >= limit && idx < poolSize && homeCatOf(x) === g);
    if (j < 0) continue;
    for (let i = limit - 1; i >= 0; i--) {
      const c = homeCatOf(arr[i]);
      let same = 0;
      for (let k = 0; k < limit; k++) if (homeCatOf(arr[k]) === c) same++;
      if (same < 2) continue;
      const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      inHead.add(g);
      break;
    }
  }
  return arr;
}

// ── 대분류 '전체' 소분류 분산 (2026-12-09 사용자 지시) ──────────────────
// 예전에는 컴퓨터>전체 상단이 RTX 그래픽카드로, 데스크테리어>전체 상단이 모니터암으로
// 20칸을 도배했습니다. 소분류마다 목표 비중(w)을 정해 두고 라운드로빈으로 채워
// 모니터·키보드·마우스 / 조명·매트·진열장이 함께 보이게 합니다.
const CAT_DIVERSE_GROUPS = {
  pc: [
    { key: "그래픽카드", w: 3, subs: ["그래픽카드"], re: /그래픽카드|지포스|geforce|라데온|radeon|\brtx\b|\bgtx\b/i },
    { key: "모니터", w: 3, subs: ["모니터"], re: /모니터|울트라기어|ultragear|오디세이|odyssey|알파스캔|크로스오버|crossover|벤큐|benq|\d{2,3}\s*hz/i },
    { key: "키보드", w: 2, subs: ["키보드", "자석축 키보드"], re: /키보드|기계식|자석축|래피드\s*트리거|키캡|적축|청축|갈축|핫스왑|텐키리스|aula|독거미/i },
    { key: "마우스", w: 2, subs: ["마우스"], re: /마우스/i },
    { key: "헤드셋", w: 1, subs: ["헤드셋"], re: /헤드셋|헤드폰|이어폰/i },
    { key: "부품", w: 2, subs: ["CPU", "메인보드", "램", "SSD", "파워", "쿨러", "케이스"], re: /\bcpu\b|라이젠|ryzen|인텔|코어\s*i[3579]|메인보드|ddr[45]|\bssd\b|nvme|파워\s*서플라이|\bpsu\b|쿨러|수랭|케이스/i },
    { key: "노트북", w: 1, subs: ["노트북"], re: /노트북|그램|\bgram\b/i }
  ],
  decor: [
    { key: "모니터암", w: 3, subs: ["모니터암·거치대"], re: /모니터암|모니터\s*암|모니터\s*(거치대|받침|스탠드)|듀얼\s*모니터|거치대/i },
    { key: "조명", w: 3, subs: ["데스크 조명"], re: /조명|라이트\s*바|라이트바|무드등|램프|스탠드|led/i },
    { key: "데스크매트", w: 1.5, subs: ["데스크매트·정리"], re: /데스크\s*매트|장패드|데스크\s*패드|매트|패드/i },
    { key: "진열장", w: 2, subs: ["아크릴 진열장"], re: /아크릴\s*(진열|장|선반|케이스|쇼케이스)|진열장|장식장|선반|쇼케이스|보관함/i },
    { key: "스피커", w: 1.5, subs: ["스피커·오디오"], re: /스피커|사운드바|오디오|앰프/i }
  ]
};
function kdDiverseTopByGroups(list, groups, span) {
  if (!groups || !Array.isArray(list) || list.length < 8) return list;
  const spanN = Math.min(Math.max(8, Number(span) || 20), list.length);
  // 그래픽카드만 20~30개가 인기순 상단을 차지하면 앞 20칸 안에서는 섞을 재료가 없습니다.
  // 그래서 후보 풀을 넉넉히(최대 200칸) 보고, 그 안에서 소분류 비율대로 골라 올립니다.
  // 후보 풀에서 밀린 상품은 원래 인기순 그대로 뒤에 붙으므로 상품이 사라지지는 않습니다.
  const poolN = Math.min(list.length, Math.max(spanN * 6, 200));
  const pool = list.slice(0, poolN);
  const tail = list.slice(poolN);
  const buckets = new Map();
  groups.forEach(g => buckets.set(g.key, []));
  const etc = [];
  for (const it of pool) {
    const t = String((it && it.title) || "");
    const s = String((it && it.sub) || "");
    const g = groups.find(gr => gr.subs && gr.subs.indexOf(s) >= 0) ||
              groups.find(gr => gr.re.test(t));
    if (g) buckets.get(g.key).push(it);
    else etc.push(it);
  }
  // 한 품목만 남을 만큼 카탈로그가 좁으면 섞지 않습니다.
  let kinds = 0;
  buckets.forEach(b => { if (b.length) kinds += 1; });
  if (kinds < 2) return list;
  const picked = new Set();
  const out = [];
  const used = new Map();
  while (out.length < spanN) {
    let best = null, bestScore = Infinity;
    for (const g of groups) {
      const b = buckets.get(g.key);
      if (!b || !b.length) continue;
      const sc = (used.get(g.key) || 0) / g.w;
      if (sc < bestScore - 1e-9) { bestScore = sc; best = g; }
    }
    if (!best) break;
    const it = buckets.get(best.key).shift();
    out.push(it);
    picked.add(it);
    used.set(best.key, (used.get(best.key) || 0) + 1);
  }
  // 분류 안 된 상품·남은 풀은 원래 인기순 그대로 뒤에 붙입니다(상품을 잃지 않게).
  for (const it of etc) if (!picked.has(it) && out.length < spanN) { out.push(it); picked.add(it); }
  for (const it of pool) if (!picked.has(it)) out.push(it);
  return out.concat(tail);
}
function kdDiverseTopBySub(list, cat, span) {
  const groups = CAT_DIVERSE_GROUPS[cat];
  if (!groups) return list;
  return kdDiverseTopByGroups(list, groups, span);
}
// 여성 모드 홈 상단: 치이카와·산리오 1티어 우세는 두되, 실바니안·젤리캣·인형이 함께 섞이게 합니다(2026-12-09 지시).
const FEM_DIVERSE_GROUPS = [
  { key: "치이카와", w: 3.2, subs: [], re: /치이카와|ちいかわ|하치와레|모몬가|모몽가|쿠리만쥬|먼작귀/i },
  { key: "산리오", w: 2.4, subs: [], re: /산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|폼폼푸린|리락쿠마|배드바츠마루/i },
  { key: "실바니안", w: 1.8, subs: [], re: /실바니안|sylvanian/i },
  { key: "젤리캣", w: 1.5, subs: [], re: /젤리캣|jellycat/i },
  { key: "인형·봉제", w: 1.8, subs: [], re: /인형|봉제|누이|마스코트|털인형|쿠션|백참/i },
  { key: "팝마트", w: 1.0, subs: [], re: /팝마트|스컬판다|히로노|디무|몰리|라부부|크라이베이비/i }
];

// 여러 판매처 가격의 중앙값을 기준가로 삼아 단종·품절 웃돈 호가를 제거합니다.
function medianOf(arr) {
  if (!arr.length) return 0;
  const a = [...arr].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
}

// 판매처 최고가가 최저가의 1.5배를 넘으면 단종·웃돈 호가로 보고 버린다.
function safePriceFields(it) {
  const now = Number(it.now) || 0;
  let low = Number(it.low) || now;
  if (!low) low = now;
  let high = Number(it.high) || low;
  let avg = Number(it.avg) || 0;
  const cap = low * 2.0;
  if (high > cap) high = low;
  if (!avg || avg > cap || avg < low) avg = Math.round((low + high) / 2);
  return { low, high: Math.max(high, low), avg };
}

function priceStats(it) {
  const now = Number(it.now) || 0;
  const safe = safePriceFields(it);
  const low = safe.low;
  const high = safe.high;
  const avg = safe.avg;
  const raw = [];
  if (Array.isArray(it.malls)) {
    for (const m of it.malls) {
      const p = Number(m && m.price) || 0;
      if (p > 0) {
        // 2026-12-31: 상세의 지금 값(now)은 배송비 포함 실구매가(syncItemNow)인데
        // 중앙값만 상품가로 계산해 '고가 수준'과 '+24%'가 서로 어긋났습니다. 같은 총액 기준으로 통일합니다.
        let fee = 0;
        try { fee = (typeof mallFee === "function") ? (Number(mallFee(m.delivery, m.name)) || 0) : 0; } catch (eFee) { fee = 0; }
        raw.push(p + fee);
      }
    }
  }
  let prices = raw.filter(Boolean);
  let source = "malls";
  const distinct = new Set(prices.map(p => Math.round(p / 100))).size;
  if (prices.length < 2 || distinct < 2) {
    prices = [low, high, avg].filter(p => p > 0);
    source = "range";
  }
  if (!prices.length) prices = [now];
  prices.sort((a, b) => a - b);
  const n = prices.length;
  let working = prices.slice();
  if (n >= 5) {
    const q1 = working[Math.floor((n - 1) * 0.25)];
    const q3 = working[Math.floor((n - 1) * 0.75)];
    const iqr = q3 - q1;
    const upper = iqr > 0 ? q3 + iqr * 1.5 : q3 * 1.2;
    working = working.filter(p => p <= upper);
  }
  let excluded = n - working.length;
  if (working.length >= 4) {
    const med0 = medianOf(working);
    const kept = working.filter(p => p <= med0 * 1.8);
    excluded += working.length - kept.length;
    working = kept;
  }
  const median = source === "malls" ? (medianOf(working) || now) : now;
  return { median, low: prices[0], high: prices[n - 1], count: n, excluded, source };
}

// 카드 겉면 할인율: 판매처 중앙값·정가 중 '믿을 만한' 기준으로 잡히는 가장 큰 할인을 씁니다.
// 단종·웃돈 매물의 10배 호가(최고가)를 기준으로 삼아 할인율이 부풀려지던 문제를 보정했습니다.
// ── 가격 정합성 가드 (2026-12-12 QA 버그 1) ──────────────────────────
// 옛 스냅샷·상세 동기화·외부 응답 어느 경로로 들어와도 '정가를 넘는 평균·어제가'가 화면에
// 나오지 않게 now ≤ avg·history·orig 를 한 곳에서 맞춥니다.
// (스위치2 2인용 패키지: 정가 701,310원인 카드에 '몰 평균보다 418,569원 쌈'·‘어제보다 526,599원 내림')
function kdSanePrices(it) {
  if (!it) return it;
  const now = Number(it.now) || 0;
  if (!(now > 0)) return it;
  let orig = Number(it.orig) || 0;
  // 정가는 최저가의 2배까지만 인정합니다(할인 50% 상한과 같은 기준).
  if (orig > 0 && orig > now * 2) orig = 0;
  if (orig > 0 && orig < now) orig = now;
  const avg = Number(it.avg) || 0;
  it.orig = orig;
  it.avg = avg > 0 ? Math.max(now, Math.min(avg, orig || now)) : 0;
  const low = Number(it.low) || now;
  it.low = low > 0 ? Math.min(low, now) : now;
  const high = Number(it.high) || 0;
  it.high = high > 0 ? Math.max(it.low, Math.min(high, orig || high)) : orig || now;
  if (Array.isArray(it.history) && it.history.length) {
    it.history = it.history.map(v => {
      const n = Number(v) || 0;
      if (!n) return now;
      return Math.min(Math.max(n, now), orig || n);
    });
  }
  return it;
}
window.kdSanePrices = kdSanePrices;

// ── 2026-12-27: 정가(orig) 복구 — orig==now(에누리 단일가)여도 '%' 배지를 되살립니다 ──
// ① 보유 시드(AFF_EXTRA·ITEMS)의 정가 ② 같은 품번 그룹(LIVE_ITEMS)의 공식몰·백화점가·높은 판매가
// 최저가의 1.7배(약 41% 할인)를 넘는 값은 뻥튀기로 보고 쓰지 않습니다.
const KD_ORIG_MAX_MULT = 1.7;
const KD_ORIG_MIN_MULT = 1.02;
const KD_ORIG_OVERSEAS_RE = /\[해외\]|해외\s*(직구|구매|배송|병행|수입)|직구|병행\s*수입|해외배송/i;
const KD_ORIG_OFFICIAL_RE = /백화점|공식몰|공식\s*판매|공식판매|레고코리아|정식\s*발매|면세점|공식\s*스토어/i;
function kdOrigSkuCodes(text) {
  const out = [];
  const t = String(text || "");
  let m;
  const paren = /[\(\[]\s*([0-9]{4,6})\s*[\)\]]/g;
  while ((m = paren.exec(t))) out.push(m[1]);
  if (!out.length) {
    const re = /(^|[^0-9a-z])([0-9]{4,6})([^0-9a-z]|$)/gi;
    while ((m = re.exec(t))) out.push(m[2]);
  }
  return Array.from(new Set(out));
}
function kdOrigCore(text) {
  return String(text || "").toLowerCase()
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[0-9]+/g, " ")
    .replace(/[^0-9a-z가-힣]+/g, "");
}
function kdOrigBigrams(s) {
  const set = new Set();
  for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2));
  return set;
}
function kdOrigSameTitle(a, b) {
  const ca = kdOrigCore(a), cb = kdOrigCore(b);
  if (!ca || !cb) return false;
  if (ca.includes(cb) || cb.includes(ca)) return true;
  const ba = kdOrigBigrams(ca), bb = kdOrigBigrams(cb);
  if (!ba.size || !bb.size) return false;
  let inter = 0;
  for (const g of ba) if (bb.has(g)) inter++;
  const union = ba.size + bb.size - inter;
  return union > 0 && inter / union >= 0.45;
}
function kdOrigMedian(nums) {
  const a = nums.filter((n) => Number.isFinite(n) && n > 0).sort((x, y) => x - y);
  if (!a.length) return 0;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
}
let KD_SEED_ORIG_MAP = null;
function kdSeedOrigMap() {
  if (KD_SEED_ORIG_MAP) return KD_SEED_ORIG_MAP;
  const map = new Map();
  const put = (sku, orig) => {
    const o = Number(orig) || 0;
    if (!sku || !(o > 0)) return;
    if (o > (map.get(sku) || 0)) map.set(sku, o);
  };
  try {
    for (const a of (typeof AFF_EXTRA !== "undefined" ? AFF_EXTRA : [])) {
      if (!a) continue;
      const o = Number(a.o) || 0, p = Number(a.p) || 0;
      if (!(o > p && p > 0)) continue;
      for (const kw of (Array.isArray(a.k) ? a.k : [])) {
        const s = String(kw || "").trim();
        if (/^[0-9]{4,6}$/.test(s)) put(s, o);
      }
      for (const c of kdOrigSkuCodes(a.t || "")) put(c, o);
    }
    for (const it of (typeof ITEMS !== "undefined" ? ITEMS : [])) {
      if (!it) continue;
      const o = Number(it.orig) || 0, now = Number(it.now) || 0;
      if (!(o > now && now > 0)) continue;
      const code = String(it.code || "").replace(/[^0-9a-z]/gi, "");
      if (/^[0-9]{4,6}$/.test(code)) put(code, o);
      for (const c of kdOrigSkuCodes(it.title || "")) put(c, o);
    }
  } catch (e) {}
  KD_SEED_ORIG_MAP = map;
  return map;
}
// orig <= now 일 때만: ① 시드 정가 → ② 같은 품번 그룹의 공식몰·백화점가 → ③ 같은 상품의 높은 판매가(중앙값)
const KD_ORIG_FB_MEMO = new WeakMap();
function kdOrigFallback(it, now) {
  if (!it || !(now > 0)) return 0;
  let plen = 0;
  try { plen = Array.isArray(LIVE_ITEMS) ? LIVE_ITEMS.length : 0; } catch (ePl) { plen = 0; }
  const memo = KD_ORIG_FB_MEMO.get(it);
  if (memo && memo.now === now && memo.len === plen) return memo.v;
  const done = (v) => { try { KD_ORIG_FB_MEMO.set(it, { now: now, len: plen, v: v }); } catch (eMemo) {} return v; };
  // 해외(병행·직구) 매물과 공식몰·백화점 매물은 자체 가격이 기준이므로 보완하지 않습니다.
  if (KD_ORIG_OVERSEAS_RE.test(it.title || "") || KD_ORIG_OFFICIAL_RE.test(it.title || "")) return done(0);
  const codes = kdOrigSkuCodes(it.title || "");
  if (!codes.length) return done(0);
  const cap = now * KD_ORIG_MAX_MULT;
  const smap = kdSeedOrigMap();
  for (const c of codes) {
    const o = smap.get(c) || 0;
    if (o > now * KD_ORIG_MIN_MULT && o <= cap) return done(o);
  }
  let pool = [];
  try { pool = Array.isArray(LIVE_ITEMS) ? LIVE_ITEMS : []; } catch (e) { pool = []; }
  const official = [], others = [];
  for (let i = 0; i < pool.length; i++) {
    const o = pool[i];
    if (!o || o === it) continue;
    const p = Number(o.now) || 0;
    if (!(p > now * KD_ORIG_MIN_MULT) || p > cap) continue;
    const t = String(o.title || "");
    if (KD_ORIG_OVERSEAS_RE.test(t)) continue;
    let hit = false;
    for (let j = 0; j < codes.length; j++) if (t.indexOf(codes[j]) >= 0) { hit = true; break; }
    if (!hit || !kdOrigSameTitle(it.title, t)) continue;
    if (KD_ORIG_OFFICIAL_RE.test(t)) official.push(p); else others.push(p);
  }
  const cand = kdOrigMedian(official) || kdOrigMedian(others);
  return done(cand > now && cand <= cap ? cand : 0);
}
// 검색 결과를 합친 뒤 orig==now 상품에 정가를 보완합니다(같은 품번 그룹·보유 시드).
function kdApplyOrigFallback(list) {
  if (!Array.isArray(list)) return 0;
  let n = 0;
  for (const it of list) {
    if (!it) continue;
    const now = Number(it.now) || 0;
    if (!(now > 0)) continue;
    if (Number(it.orig) > now * KD_ORIG_MIN_MULT) continue;
    const fb = kdOrigFallback(it, now);
    if (fb > now) { it.orig = fb; it.origFrom = "group"; n++; }
  }
  return n;
}
window.kdApplyOrigFallback = kdApplyOrigFallback;

function discountInfo(it) {
  const now = Number(it.now) || 0;
  if (!now) return { pct: 0, ref: 0, base: "", stats: null };
  const stats = priceStats(it);
  const median = Number(stats.median) || 0;
  const refMed = Number(it.refMedian) || 0;
  let best = { pct: 0, ref: 0, base: "" };
  const take = (pct, ref, base, maxPct) => {
    if (!Number.isFinite(pct) || pct < 3 || pct > maxPct) return;
    if (pct > best.pct) best = { pct, ref, base };
  };
  // 1) 상세에서 확인한 실제 판매처 3곳 이상의 중앙값
  if (stats.source === "malls" && stats.count >= 3 && median > now * 1.02) {
    take(Math.round((1 - now / median) * 100), median, "median", 60);
  }
  // 2) 가격비교처 판매처 목록으로 계산한 중앙값 (/api/refs)
  if (refMed > now * 1.02) {
    take(Math.round((1 - now / refMed) * 100), refMed, "ref", 60);
  }
  // 3) 정가·최고가: 최저가의 2배 안쪽일 때만 '정가'로 인정합니다(30~50%대 정상 할인 노출).
  //    다만 판매처 중앙값이 확인되면 그 1.6배를 넘는 값은 '1개 몰 웃돈 호가'로 보고 걸러 냅니다.
  //    (최고가로 만든 평균가도 같이 부풀려지므로 평균가 기준은 쓰지 않습니다.)
  let orig = Number(it.orig) || 0;
  // 2026-12-27: 정가가 최저가와 같거나 작으면(에누리 단일가 등) 시드·같은 품번 그룹에서 정가를 보완합니다.
  if (!(orig > now * KD_ORIG_MIN_MULT)) {
    const fb = kdOrigFallback(it, now);
    if (fb > orig) orig = fb;
  }
  const origOk = orig > now && orig <= now * 2.0 && (!refMed || orig <= refMed * 1.6);
  if (origOk) {
    take(Math.round((1 - now / orig) * 100), orig, "orig", 50);
  }
  return { pct: best.pct, ref: best.ref, base: best.base, stats };
}

// 피규어 탭에서 함께 섞여 들어오는 의류·게임·카드·굿즈류
// '마스코트'의 '코트'가 아우터로 오인되어 인형·마스코트 매물이 전부 사라지던 문제 — 마스코트는 제외합니다.
const FIGURE_NOISE_RE = /\bTEE\b|티셔츠|후드|맨투맨|트러커|자켓|재킷|(?:^|[^가-힣])코트|팬츠|바지|스웨트|가방|모자|양말|쿠션|봉제|아크릴|스티커|포스터|키링|우산|머그|\bPS[45]\b|PSVITA|닌텐도|스위치|switch|nintendo|게임\s*타이틀|게임\s*칩|게임칩|소프트|부스터팩|UNION\s*ARENA|\bTCG\b|퍼즐|블루레이|DVD|코에이\s*테크모|XBOX|엑스박스|플레이스테이션|히노카미|혈풍담|카트리지|디스크\s*게임|단행본|전권|만화책|코믹스|박스\s*세트|목걸이|팔찌|반지(?!\s*의\s*제왕)|귀걸이|발찌|초커|펜던트|커플링|볼캡|모자|슬리퍼|에코백|파우치|지갑/i;

// 레고 탭에 섞여 들어온 카드(포켓몬·파니니·PSA 등) 판별 — 몰 이름에 '레고'가 들어가도(보레고)
// 상품이 카드면 레고 탭에서 뺍니다. 레고 탭 상품은 제목에 레고/블록/세트번호가 있어야 합니다.
const CARD_TITLE_RE = /포켓몬\s*카드|파니니|panini|\bpsa\b|유희왕|원피스\s*카드|탑로더|탑\s*로더|슬리브|스포츠\s*카드|\btcg\b|부스터|카드게임|부스터팩|콘텐더스|옵틱|프리즘|스타디움\s*클럽/i;
// '보레고'(리셀샵)·'오레고'처럼 '레고'가 다른 낱말 안에 들어간 경우 — 레고가 아닙니다(2026-12-08 제보).
// 보레고는 카드 탭에서만 카드 상품으로 허용하고, 레고 탭에서는 운동화·CD·의류까지 섞여 들어옵니다.
const LEGO_FAKE_BRAND_RE = /보레고|오레고|어레고/i;
const NOT_LEGO_ITEM_RE = /나이키|아디다스|조던|뉴발란스|컨버스|호카|아식스|운동화|스니커즈|신발|슬리퍼|샌들|크록스|샌달|(?:^|[^가-힣A-Za-z])CD(?:[^가-힣A-Za-z]|$)|음반|LP\s*음반|핸드\s*사인|사인\s*포토|포토\s*카드\s*사인|유니폼|저지|티셔츠|후드|맨투맨|가방|모자|양말|향수|화장품|립밤|다이어리|문구/i;
function isLegoTitle(title, mallName) {
  const t = String(title || "");
  if (!t) return false;
  if (LEGO_FAKE_BRAND_RE.test(t)) return false;
  // 비정품 호환·카피 블록(라푸유·나노블럭·다반 등)은 정품 레고 목록에 넣지 않습니다(2026-12-09).
  if (KD_COPY_MODEL_RE.test(t)) return false;
  if (mallName && LEGO_FAKE_BRAND_RE.test(String(mallName))) return false;
  const hasLego = /레고|lego/i.test(t.replace(LEGO_FAKE_BRAND_RE, ""));
  if (!hasLego) return false;
  if (NOT_LEGO_ITEM_RE.test(t)) return false;
  if (CARD_TITLE_RE.test(t) && !hasLego) return false;
  return /레고|lego|블록|brick|\b(?:10|21|40|60|70|75|76)\d{3}\b/i.test(t);
}
// 레고 탭 아이템의 판매처 이름(스크래퍼 결과는 catLabel·release 에 몰 이름이 들어갑니다).
function itemMallName(it) {
  if (!it) return "";
  const first = Array.isArray(it.malls) && it.malls[0] ? String(it.malls[0].name || "") : "";
  return first || String(it.release || "") || String(it.catLabel || "").split(" · ")[0] || "";
}

// 트레이딩 카드 탭에서 걸러 낼 부속품·굿즈 (슬리브·앨범·의류 등 카드 자체가 아닌 것)
const CARD_NOISE_RE = /슬리브|실드|앨범|바인더|탑로더|탑\s*로더|플레이\s*매트|덱\s*케이스|보호\s*(필름|캡)|스탠드|거치대|파우치|키링|인형|봉제|티셔츠|후드|맨투맨|가방|모자|양말|쿠션|아크릴\s*(스탠드|키링|피규어)|스티커|포스터|머그|우산|지갑|보관함|카드\s*케이스|컬렉션\s*파일|파일\s*세트|도색|니퍼|퍼티|퍼즐|피규어|이치방\s*쿠지|제일복권|쿠지\s*피규어/i;
// 카드 탭에서도 정상 상품으로 남기는 카드 용품(슬리브·탑로더·덱케이스·바인더) — CARD_NOISE_RE 의 예외
// 식품 '웨하스'와 수집용 '반다이 웨하스(카드)'를 구분하기 — 일반 과자만 걸렀니다(2026-12-08).
function isWaferSnackNoise(title) {
  const t = String(title || "");
  if (!/웨하스/i.test(t)) return false;
  if (/반다이|bandai|카드|스티커|シール|수집|컬렉션|랜덤|캐릭터|피규어|식완|쇼쿠간|한정/i.test(t)) return false;
  return true;
}
// 스포츠 카드 탭에서 유니폼·응원용품 같은 카드 아닌 물건을 걸러 냅니다.
// 카드 용품 검색어에 걸린 상품인지(슬리브 예외 통과 판단)
const CARD_ACC_KEY_RE = /카드\s*슬리브|포카\s*슬리브|탑로더|탑\s*로더|덱실드|드래곤\s*쉴드|카드\s*바인더|덱케이스|덱\s*케이스|카드\s*용품/i;
// '탑로더' 같은 말이 우연히 들어간 가방·카메라 가방·의류는 카드 용품이 아닙니다(로우프로 탑로더 백 등).
const CARD_ACC_NOISE_RE = /홀스터|가방|백팩|크로스백|탑로더\s*백|탑\s*로더\s*백|로우프로|lowepro|시모다|카메라\s*가방|숏슬리브|반팔|긴팔|티셔츠|오피스존|오피스\s*디포|\bA4\b|3공|D\s*링|디\s*링|리포트\s*바인더|리포트\s*파일|파일철|클리어\s*파일|서류|문서\s*보관|도큐먼트|제도판|도면/i;
// 동음이의어 오탐: 골프채(미즈노·T-ZOID 등)와 조이드 프라모델, 아이언맨을 섞지 않습니다.
const GOLF_NOISE_RE = /미즈노|mizuno|T[\s-]?ZOID|골프|골프채|페어웨이\s*우드|페이웨이\s*우드|유틸리티\s*우드|웨지|피칭\s*웨지|(?:^|[^가-힣])아이언(?:[^맨]|$)|(?:^|[^가-힣])드라이버(?:[^가-힣]|$)|(?:^|[^가-힣])퍼터(?:[^가-힣]|$)/i;
function isGolfNoise(title) {
  const t = String(title || "");
  if (!t) return false;
  if (!GOLF_NOISE_RE.test(t)) return false;
  // 아이언맨·골프 없는 '조이드' 정품 프라모델은 살립니다.
  if (/아이언\s*맨|iron\s*man/i.test(t) && !/골프|퍼터|페어웨이|드라이버/i.test(t)) return false;
  if (/조이드|zoids/i.test(t) && !/T[\s-]?ZOID|골프/i.test(t)) return false;
  // 닌텐도·스위치·조이콘용 '마리오 골프' 같은 게임·게임용품은 골프채가 아닙니다.
  if (/닌텐도|스위치|조이콘|joy-?con|마리오\s*골프|mario\s*golf/i.test(t) && !/페이웨이|페어웨이|퍼터|미즈노/i.test(t)) return false;
  return true;
}

function isKnockoffTitle(title) {
  const t = String(title || "");
  // 중국 카피 프라모델(다반/DABAN)·비정품 호환 블록 — '다반사'는 일상어라 제외합니다(2026-12-09).
  if (/다반(?!사)|daban|라푸유|나노\s*블[록럭]/i.test(t)) return true;
  if (/레핀|가품|비정품|짝퉁|중국\s*레고|중국산\s*레고|레고\s*호환|호환\s*레고|호환\s*블[록럭]|블[록럭]\s*호환|호환\s*미피|미피\s*호환|호환\s*피규어|호환품|카피\s*제품|레고\s*밀리터리/.test(t)) return true;
  if (/호환|커스텀|자체\s*제작|자체제작/.test(t) && /레고|블[록럭]|미피|피규어|건담|프라모델|프라\b/.test(t)) return true;
  return false;
}

function isBaitPrice(p) {
  const n = Number(p) || 0;
  if (n < 3000) return true;
  if (n > 50000000) return true;
  const s = String(Math.round(n));
  if (/^(\d)\1+$/.test(s)) return true;
  return ["1234", "12345", "123456", "9999", "99999", "999999", "9999999", "99999999"].includes(s);
}

// 중고 매물에서 본체가 아닌 케이스·부속·부품·박스만·고장품을 걸러냅니다.
function isUsedNoise(title) {
  const t = String(title || "");
  // 2026-12-09 사용자 지시: 시나모룰 키즈폰처럼 캐릭터명이 붙은 중고 휴대폰은 키덜트 상품이 아닙니다.
  // (태블릿은 '전자·PC' 카테고리에서 정상 상품이라 여기서 막지 않습니다.)
  if (/키즈폰|스마트폰|핸드폰|휴대폰|휴대전화|공기계|유심|USIM|eSIM|알뜰폰|통신사\s*(?:폰|기기)|폰\s*기기/i.test(t)) return true;
  return /케이스|커버|파우치|키링|키홀더|스트랩|보호필름|필름|실리콘|철가루|한쪽|왼쪽|오른쪽|빈박스|공박스|박스만|박스\s*단품|설명서|본체만|충전\s*본체|충전기만|부품용|부품\s*용|고장|불량|먹통|액정만|보드만|잔여|잔량|미개봉\s*박스|정품박스|케이블|젠더|어댑터|거치대|스탠드만|리모컨|사용감|낱개|단품\s*선택|가방|백팩|미니백|쿨러|방열판|백플레이트|브라켓|지지대|수직\s*마운트|그래픽카드\s*팬|글카\s*팬|전용\s*액자|액자|쿨링\s*팬|그래픽\s*카드\s*팬|화면\s*(?:이|가)?\s*(?:안|불)\s*(?:나|켜|들|옴|오)|화면\s*깨|액정\s*깨|액정\s*나가|파손|깨짐|깨진|박살|작동\s*(?:안|불)|전원\s*(?:안|불)|부팅\s*(?:안|불)|수리\s*(?:필요|해서|한|된)|미작동|침수|물\s*먹|도색|망가|고장품|하자\s*있|부품\s*판매|보드\s*만|기판\s*만|치마|스커트|벨트|가디건|니트|블라우스|셔츠|맨투맨|후드\s*티|청바지|바지|자켓|재킷|패딩|(?:^|[^가-힣])코트|운동화|스니커즈|구두|부츠|샌들|슬리퍼|크로스백|토트백|숄더백|지갑|목걸이|귀걸이|팔찌|안경|선글라스|비니|목도리|스카프|장갑|양말|원피스\s*(?:드레스|미니|롱)|빈티지\s*(?:치마|원피스|벨트|가방)/.test(t);
}

// 구함글(구매합니다·삽니다·구합니다 등)은 판매 매물이 아니므로 중고 목록에서 제외합니다.
// 2026-12-12 QA(항목 10): '(구매) rtx5080…'·'[구매]…'·'구매함'·'구매:'·'구매 원합니다'처럼
// 괄호·접두 표기로만 구매 의사를 밝힌 글도 판매 매물이 아니므로 함께 뺍니다.
// ('12월구매'·'구매 후 미개봉'처럼 상태를 설명하는 '구매'는 막지 않습니다.)
const WANTED_POST_RE = /구매\s*(?:합니다|해요|원해요|원함|희망|구함|글|함)|삽니다|삽니당|삼니다|구합니다|구해요|구함|매입|[([{]\s*(?:구매|매입|삽니다|삼니다)\s*[)\]}]|구매\s*[:：]|구매\s*(?:원|희망)/;
function isWantedPost(title) {
  return WANTED_POST_RE.test(String(title || ""));
}

// 사기 신고글·피해 호소글은 중고 시세·원문 매칭 대상이 아닙니다(2026-12-12 QA 항목 9·10).
// ("사기꾼입니다"·"사기입니다"·"피해자"·"먹튀"·"신고합니다" 등 — '피해 없음' 같은 상태 설명은 통과)
const SCAM_POST_RE = /사기\s*꾼|사기(?:입니다|네요|당했|당함|피해|글|신고|주의|조심)|피해\s*(?:자|사례|입|당|봤|주의)|먹튀|신고합니다|거래\s*주의|판매자\s*주의/;
function isScamPost(title) {
  return SCAM_POST_RE.test(String(title || ""));
}

// 카테고리별 추가 노이즈(에어팟은 "본체"가 충전 케이스 단품을 뜻하는 경우가 많음)
const USED_CAT_EXTRA_NOISE = {
  apple: /본체|왼쪽|오른쪽|한쪽|케이스|미니백|가방|파우치|철가루|실리콘|이어팁|이어\s*팁/i,
  game: /본체만|패드만|독만|조이콘만|게임팩만|박스만/i,
  tablet: /케이스|필름|보호필름|펜슬만|키보드만/i,
  pc: /본체만|케이스|쿨러만|팬만|브라켓|케이블/i,
  figure: FIGURE_NOISE_RE,
  card: CARD_NOISE_RE
};

function isJunkAccessory(it, opts) {
  if (!it) return true;
  const now = Number(it.now) || 0;
  const title = String(it.title || "");
  if (!title.trim() || now <= 0) return true;
  // 옷·수영복·패션 잡화는 카드·피규어·만화책 어느 탭에도 넣지 않습니다(원피스/막스마라/아레나 수영복 오탐).
  if (isApparelNoise(title)) return true;
  // 캐릭터 낚시·패션 잡화·유아 완구 노이즈 (2026-12-08).
  if (isKidultNoiseTitle(title)) return true;
  // 화장품·뷰티(핸드크림·샴푸·파우더 등)는 키덜트 상품이 아니므로 어느 탭에도 넣지 않습니다.
  if (COSMETIC_NOISE_RE.test(title)) return true;
  // 골프채·조이드 동음이의어 오탐(미즈노 아이언·T-ZOID 드라이버 등)은 어느 탭에도 넣지 않습니다.
  if (isGolfNoise(title)) return true;
  if (isKnockoffTitle(title)) return true;
  // 직접 검색어(opts.free)로 찾을 때는 남성 모드의 팬덤 차단도 우회합니다(예: '산리오' 검색 0건 방지).
  if (!FEMALE_MODE && !(opts && opts.free) && FANDOM_BLOCK_RE.test(title)) return true;
  // 직접 검색어를 넣은 경우(opts.free)에는 여성 모드 취향 필터를 우회합니다(모델번호 검색 0건 방지).
  if (FEMALE_MODE && !(opts && opts.free) && femNoiseTitle(title, activeCat === "pc" ? "pc" : "live")) return true;
  // 목걸이·팔찌·모자·가방 같은 악세서리·잡화는 어떤 카테고리 탭에도 넣지 않습니다(직접 검색은 그대로 노출).
  if (!(opts && opts.free) && ACCESSORY_NOISE_RE.test(title)) return true;
  // 카드 탭 오탐: 카드가 아닌 굿즈(키링·피규어·이치방쿠지 등)는 카드 목록에 넣지 않습니다. 카드 슬리브·탑로더·바인더는 예외.
  const catHint = String(activeCat || "");
  const freeSearch = !!(opts && opts.free);
  if (!freeSearch && (catHint === "card" || String(it.cat || "") === "card") && CARD_ACC_NOISE_RE.test(title)) return true;
  if (!freeSearch && (catHint === "card" || String(it.cat || "") === "card") && CARD_NOISE_RE.test(title) && !CARD_ACC_OK_RE.test(title)) return true;
  // 카드 용품·식완 카드 칩에서는 2~3천원대가 정상 상품입니다(탑로더 25매·반다이 웨하스).
  // 1원 미끼가격만 걸러 내고, 5천원 미만 차단·부속품 휴리스틱은 적용하지 않습니다.
  if (String(activeCat || "") === "card" && /^(탑로더|콜렉트북|슬리브|슬리브·용품|파샤코레·웨하스)$/.test(String(activeSub || ""))) {
    return now < 1000 || now > 50000000;
  }
  if (isBaitPrice(now)) return true;
  // 직접 검색한 결과는 5천원 미만 소품도 그대로 보여 줍니다(키링·스티커 등).
  if (now < 5000 && !(opts && opts.free)) return true;
  // 공구·도색·소모품은 가격과 무관하게 제외합니다.
  if (/니퍼|커터|먹선|서페이서|사포|접착제|에어브러|에어브러시|도색|데칼|리필|소모품|교체용|보호필름|클리너|퍼티/.test(title)) return true;
  // 사용자가 직접 검색한 결과는 '부속품 단어 + 낮은 가격' 휴리스틱으로 지우지 않습니다.
  // (예: 남성 모드에서 '산리오'를 검색했을 때 키링·스티커가 전부 걸러져 0건이 되던 문제)
  if (opts && opts.free) return false;
  // 카드 슬리브·탑로더·덱케이스처럼 '케이스'가 들어간 카드 용품은 부속품이 아니라 상품입니다(카드 탭·카드 용품 키워드일 때만 예외).
  if ((String(activeCat || "") === "card" || CARD_ACC_KEY_RE.test(title)) && CARD_ACC_OK_RE.test(title)) return false;
  // 레고·피규어·게임 타이틀은 부속품 워드가 제목에 있어도 상품일 확률이 높아 가격 기준으로만 거른다.
  const cat = String(it.cat || "live");
  // '아크릴 진열장' 탭에서는 케이스·보관함·거치대가 곧 상품입니다(8천~3만원대 진열장이 이 카테고리 1위).
  if (activeCat === "figure" && (activeSub === "아크릴 진열장" || activeSub === "장식장·케이스")) return false;
  // 데스크테리어 탭도 '모니터암·거치대·아크릴 진열장·데스크매트'처럼 부속품 단어가 곧 상품입니다.
  if (activeCat === "decor") return false;
  const accessoryCat = cat === "live" || cat === "pc" || cat === "tablet" || cat === "tv" || cat === "figure" || cat === "game";
  if (!accessoryCat) return false;
  const hitWord = ACCESSORY_WORDS.some(w => title.includes(w));
  if (!hitWord) return false;
  // 본품으로 보이는 신호(대용량·본체 등)가 있고 가격이 높으면 살린다.
  if (now >= 30000) return false;
  return true;
}

const CAT_ICON_FALLBACK = { lego: "lego", pc: "pc", tablet: "tablet", tv: "tv", game: "game", figure: "figure", card: "card", book: "doc", gacha: "box", doll: "box" };
function iconCat(it) {
  if (CAT_SVG[it.cat]) return it.cat;
  const t = String(it.title || "").toLowerCase();
  if (/레고|브릭|lego/.test(t)) return "lego";
  if (/모니터암|데스크\s*매트|데스크\s*패드|데스크\s*조명|장식장|진열장|아크릴\s*케이스|스피커|사운드바|거치대/.test(t)) return "decor";
  if (/포켓몬\s*카드|유희왕|원피스\s*카드|파니니|탑스|topps|\bTCG\b|트레이딩\s*카드|부스터\s*박스/.test(t)) return "card";
  if (/닌텐도|스위치|ps5|플레이스테이션|플스|xbox|스팀덱|게임/.test(t)) return "game";
  if (/그래픽카드|지포스|rtx|라데온|cpu|라이젠|인텔|램|ddr|ssd|nvme|모니터|키보드|마우스|헤드셋|메인보드|파워|쿨러|노트북|컴퓨터/.test(t)) return "pc";
  if (/태블릿|아이패드|아이패드|갤럭시탭|갤럭시 탭|ipad/.test(t)) return "tablet";
  if (/tv|티비|올레드|oled|스탠바이미|사운드바|프로젝터/.test(t)) return "tv";
  return "figure";
}

function thumbBlock(it, cls) {
  const icon = CAT_SVG[iconCat(it)] || CAT_SVG.lego;
  const src = optImgUrl(it.thumbUrl || it.img || "");
  return `<div class="${cls}">${icon}${src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()" />` : ""}</div>`;
}

function cardThumb(it, idx) {
  const icon = CAT_SVG[iconCat(it)] || CAT_SVG.lego;
  const raw = String(it.thumbUrl || it.img || "").trim();
  // 몰의 'No image' 빈 그림은 사진이 아닙니다 — 카테고리 아이콘 타일로 보여 줍니다.
  const src = raw && !isNoImageUrl(raw) ? optImgUrl(raw) : "";
  // 폴백: 프록시로 받은 사진이 502면 원본을, 직접 받은 사진이 깨지면(핫링크 403 등) /api/img를 딱 1회 시도합니다.
  const fb = !src ? ""
    : /^\/api\/img\?/.test(src) ? raw
    : (/^https?:\/\//i.test(src) ? "/api/img?url=" + encodeURIComponent(src) : "");
  // 첫 8장은 즉시 로딩(첫 화면), 그 뒤 카드는 스크롤할 때 받아옵니다.
  const eager = Number(idx) < 8;
  return `${icon}${src ? `<img src="${esc(src)}" alt="" data-pid="${esc(it.id)}" data-fb="${esc(fb)}" loading="${eager ? "eager" : "lazy"}" decoding="async" referrerpolicy="no-referrer" fetchpriority="${eager ? "high" : "low"}" onload="kdImgLoad(this)" onerror="kdImgFail(this)" />` : ""}`;
}

// 배송비 문구를 해석합니다.
// 예전 구현은 /무료|없음|0원/ 로 검사해서 "3,000원"·"3,500원"처럼 0원으로 끝나는
// 유료배송 금액까지 무료로 읽었습니다(그래서 모든 몰이 '무료배송'으로 보였습니다).
// 2026-12-08: 판매처별 배송비가 달라 enuri의 '무료배송' 한 줄만으로 0원이라 단정할 수 없는 몰.
// (예: CJ온스타일 레고 31134 — 사이트엔 '무료배송'이나 실제로는 5만원 미만 배송비 4,000원)
const KD_SHIP_DOUBT_RE = /CJ온스타일|cjonstyle|CJmall/i;

function parseDelivery(text, mallName) {
  const raw = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
  if (!raw) return { known: false, fee: 0, free: false, conditional: false, feeUnknown: true, text: "" };
  const conditional = /이상|부터|조건|구매\s*시|미만/.test(raw);
  // '50,000원 이상 무료' / '5만원 이상 무료' 의 기준금액
  let threshold = 0;
  const t1 = raw.match(/([\d,]+)\s*원\s*(?:이상|부터)/);
  const t2 = raw.match(/(\d+)\s*만\s*원\s*(?:이상|부터)/);
  if (t2) threshold = (Number(t2[1]) || 0) * 10000;
  else if (t1) threshold = Number(String(t1[1]).replace(/,/g, "")) || 0;
  if (/무료|없음|서비스/.test(raw)) {
    if (!conditional) {
      // 판매처별 배송비 상이 몰은 '무료'라고 단정하지 않고 확인 필요로 남깁니다.
      const doubtful = KD_SHIP_DOUBT_RE.test(String(mallName || ""));
      if (doubtful) return { known: true, fee: 0, free: false, conditional: true, feeUnknown: true, text: raw, threshold: 0 };
      return { known: true, fee: 0, free: true, conditional: false, feeUnknown: false, text: raw, threshold: 0 };
    }
    // 조건부 무료: 같은 줄에 실제 배송비가 적혀 있으면 그 금액을 씁니다(예: '4,000원, 5만원 이상 무료').
    const rest = raw.replace(/([\d,]+)\s*원\s*(?:이상|부터)/g, " ").replace(/(\d+)\s*만\s*원\s*(?:이상|부터)/g, " ");
    const feeM = rest.match(/([\d,]+)\s*원/);
    const fee = feeM ? Number(feeM[1].replace(/,/g, "")) || 0 : 0;
    return { known: true, fee, free: false, conditional: true, feeUnknown: !feeM, text: raw, threshold };
  }
  const m = raw.match(/([\d,]+)\s*원/);
  if (m) {
    const fee = Number(m[1].replace(/,/g, "")) || 0;
    return { known: true, fee, free: fee === 0, conditional, feeUnknown: false, text: raw, threshold };
  }
  if (/착불|별도|미정/.test(raw)) return { known: true, fee: 0, free: false, conditional: false, feeUnknown: true, text: raw, threshold };
  return { known: false, fee: 0, free: false, conditional: false, feeUnknown: true, text: raw, threshold };
}

function mallFee(text, mallName) {
  const d = parseDelivery(text, mallName);
  return d.known ? d.fee : 0;
}

// 배송비가 '확정'된 판매처인지(0원 무료 포함). 조건부·판매처별 상이는 false.
function shipKnown(delivery, mallName) {
  const d = parseDelivery(delivery, mallName);
  return !!d.known && !d.feeUnknown;
}

// 몰 목록에 표시할 배송 문구. 모르는 값은 '무료배송'이라고 단정하지 않습니다.
function mallShipLabel(delivery, mallName) {
  const d = parseDelivery(delivery, mallName);
  if (!d.known) return "배송비 미확인";
  if (d.fee > 0) return /^배송비/.test(d.text) ? d.text : `배송비 ${d.text}`;
  if (d.feeUnknown) return d.threshold ? `조건부 무료(${d.threshold.toLocaleString("ko-KR")}원 이상)` : "배송비 판매처 확인";
  if (d.conditional) return "조건부 무료";
  if (d.free) return "무료배송";
  if (/착불/.test(d.text)) return "착불";
  return "배송비 별도";
}

function getBuySignal(it) {
  const now = Number(it.now) || 0;
  const safe = safePriceFields(it);
  // 배송비 포함 실구매가로 맞춘 now가 기존 상품가 범위 밖으로 나가지 않게 같은 기준으로 맞춥니다.
  const low = Math.min(Number(safe.low) || now, now || Number(safe.low) || 0);
  const high = Math.max(Number(safe.high) || now, now);
  // 판매처 최저~최고 범위에서 지금 가격이 어디쯤인지로 판단 (실측 판매처 가격 기준)
  if (high > low) {
    const pos = (now - low) / (high - low);
    if (pos <= 0.08) return { cls: "sig-buy", label: "최저가" };
    if (pos <= 0.4) return { cls: "sig-ok", label: "최저가 근접" };
    return { cls: "sig-wait", label: "고가 수준" };
  }
  const malls = (it.malls && it.malls.length) ? it.malls : [{ price: now }, { price: Number(it.avg) || now }];
  const avg = malls.reduce((s, m) => s + m.price, 0) / malls.length;
  const gap = avg > 0 ? (avg - now) / avg : 0;
  if (gap >= 0.08) return { cls: "sig-buy", label: "지금 구매" };
  if (gap >= 0.02) return { cls: "sig-ok", label: "적정가" };
  return { cls: "sig-wait", label: "몰별 차이 적음" };
}

// ---- 링크프라이스 제휴 딥링크 (사이트 코드 A100711201 / 키덜트드롭) ----
// 형식 검증(2026-12-06, ac.linkprice.net 딥링크 변환기 + curl 302 확인):
//   https://lpweb.kr/click.php?m={머천트}&a=A100711201&l=9999&l_cd1=3&l_cd2=0&tu={encodeURIComponent(목적지 URL)}
// 승인 완료된 머천트만 감싸고, 미승인(11번가·SSG·네이버·레고·애플·에누리 등)은 원본 그대로 두며,
// 쿠팡 파트너스와 알리익스프레스 어필리에이트는 각자의 추적 형식으로 먼저 변환한다.
const LP_SITE_CODE = "A100711201";
const LP_HOSTS = ["lpweb.kr", "click.linkprice.com", "linkmoa.kr", "lase.kr", "bestmore.net", "newtip.net"];
const LP_MERCHANTS = [
  // 2026-12-08: api/_affiliate.js의 승인 47곳과 1:1로 맞췄습니다(클라이언트 폴백도 같은 랩 대상).
  // slug·hosts를 여기서 바꾸면 서버(/api/detail·/api/search)와 목록이 어긋나므로 두 파일을 함께 수정하세요.
  { slug: "gmarket", hosts: ["gmarket.co.kr"] },
  { slug: "auction", hosts: ["auction.co.kr"] },
  // 2026-12-10: 11번가는 링크프라이스 승인 몰입니다(lpweb 게이트 302 실측).
  // 11번가 직결 링크가 그대로 나가면 수수료가 0원이 되므로 랩 대상에 넣었습니다.
  { slug: "11st", hosts: ["11st.co.kr"] },
  { slug: "lotteon", hosts: ["lotteon.com"] },
  { slug: "himart", hosts: ["e-himart.co.kr", "himart.co.kr"] },
  { slug: "hmall", hosts: ["hmall.com"] },
  { slug: "emart", hosts: ["emart.ssg.com"] },
  { slug: "woori", hosts: ["lotteimall.com", "lottehomeshopping.com"] },
  { slug: "lenovo", hosts: ["lenovo.com"] },
  { slug: "refurlab", hosts: ["refurlab.com", "refurlab.co.kr"] },
  { slug: "cappstory", hosts: ["appstory.co.kr"] },
  { slug: "woot", hosts: ["woot.com"] },
  { slug: "marshall", hosts: ["marshallheadphones.com", "marshall.com"] },
  { slug: "fanatical", hosts: ["fanatical.com"] },
  { slug: "yes24", hosts: ["yes24.com"] },
  { slug: "kbbook", hosts: ["kyobobook.co.kr"] },
  { slug: "halfclub1", hosts: ["halfclub.com"] },
  { slug: "cjbrand", hosts: ["cjthemarket.com", "cjmarket.com"] },
  { slug: "ypbooks", hosts: ["ypbooks.co.kr"] },
  { slug: "nsseshop", hosts: ["nsmall.com"] },
  { slug: "gongyoung", hosts: ["gongyoungshop.kr"] },
  { slug: "thirtymall", hosts: ["thirtymall.com"] },
  { slug: "newper", hosts: ["newpermarket.com", "newper.co.kr"] },
  { slug: "eyoumall", hosts: ["eyoumall.co.kr"] },
  { slug: "shockzkr", hosts: ["shokz.co.kr", "shokz.com"] },
  { slug: "stockx", hosts: ["stockx.com"] },
  { slug: "clubclio", hosts: ["clubclio.co.kr"] },
  { slug: "naturerep", hosts: ["naturerepublic.com"] },
  { slug: "boribori", hosts: ["boribori.co.kr"] },
  { slug: "wconcept", hosts: ["wconcept.co.kr"] },
  { slug: "posty", hosts: ["posty.kr"] },
  { slug: "arket", hosts: ["arket.com"] },
  { slug: "smk", hosts: ["shoemarker.co.kr"] },
  { slug: "hfashion", hosts: ["hfashionmall.com"] },
  { slug: "farfetch", hosts: ["farfetch.com"] },
  { slug: "hbx", hosts: ["hbx.com"] },
  { slug: "benetton1", hosts: ["benetton.com"] },
  { slug: "shein", hosts: ["shein.com"] },
  { slug: "jestina", hosts: ["jestina.co.kr"] },
  { slug: "joseph", hosts: ["joseph-fashion.com"] },
  { slug: "antonioli", hosts: ["antonioli.eu"] },
  { slug: "stories", hosts: ["stories.com"] },
  { slug: "ashford1", hosts: ["ashford.com"] },
  { slug: "charlesnk", hosts: ["charleskeith.com"] },
  { slug: "finishline", hosts: ["finishline.com"] },
  { slug: "operandi", hosts: ["modaoperandi.com"] },
  { slug: "babybjorn", hosts: ["babybjorn.kr", "babybjorn.com"] },
  { slug: "072com", hosts: ["072.com", "ttang.com"] },
];

// ── 애드픽 BIZ (2026-12-11 매체 승인) ──────────────────────────────
// 애드픽 계정 링크(bitl.bz)는 몰 홈으로만 가서, 상품 딥링크는 서버 /go 리다이렉트가
// 클릭 시점에 /link API로 만들어 302합니다. 표·기준은 api/_affiliate.js 의 ADPICK_MALLS 와
// 같아야 합니다(두 파일을 함께 수정).
const ADPICK_MALLS = [
  { key: "emart", hosts: ["emart.ssg.com"], lp: "emart", lpRate: 1.0, adRate: 1.6, mobileLp: false },
  { key: "11st", hosts: ["11st.co.kr"], lp: "11st", lpRate: 1.05, adRate: 2.1, mobileLp: true },
  { key: "ssg", hosts: ["ssg.com"], lp: "", lpRate: 0, adRate: 1.6, mobileLp: false },
  { key: "himart", hosts: ["e-himart.co.kr", "himart.co.kr"], lp: "himart", lpRate: 1.26, adRate: 1.0, mobileLp: false },
  { key: "gsshop", hosts: ["gsshop.com"], lp: "", lpRate: 0, adRate: 1.28, mobileLp: false },
  { key: "yes24", hosts: ["yes24.com"], lp: "yes24", lpRate: 2.1, adRate: 3.3, mobileLp: true },
  { key: "boribori", hosts: ["boribori.co.kr"], lp: "boribori", lpRate: 2.1, adRate: 3.0, mobileLp: false },
  { key: "eyoumall", hosts: ["eyoumall.co.kr"], lp: "eyoumall", lpRate: 2.8, adRate: 2.8, mobileLp: false },
  { key: "cappstory", hosts: ["appstory.co.kr"], lp: "cappstory", lpRate: 1.4, adRate: 1.12, mobileLp: false }
];
function adpickMallOfHost(host) {
  host = String(host || "").toLowerCase().replace(/^www\./, "");
  if (!host) return null;
  return ADPICK_MALLS.find(function (m) {
    return m.hosts.some(function (h) { return host === h || host.endsWith("." + h); });
  }) || null;
}
function toGoUrl(url) { return "/go?u=" + encodeURIComponent(String(url || "")); }

// 쿠팡 파트너스 (AF9289787): 상품은 공식 랜딩 URL로, 검색·기획전은 lptag 보장
const COUPANG_PARTNER_ID = "AF9289787";
const COUPANG_TRACK_HOST = "link.coupang.com";

// 알리익스프레스 어필리에이트 포털 (계정 ae199474 · 추적 ID kidultdrop)
// 2026-12-06 실측(포털에서 만든 https://s.click.aliexpress.com/e/_c2zaIRGd):
//   https://s.click.aliexpress.com/deep_link.htm?aff_short_key=_c2zaIRGd&dl_target_url={목적지}
//   -> 302 https://www.aliexpress.com/item/{id}.html?aff_fsk=_c2zaIRGd&aff_platform=portals-tool
//      &sk=_c2zaIRGd&aff_trace_key={trace}-{ms}-{seq}-_c2zaIRGd
// 추적 ID마다 short key가 다르다: kidultdrop=_c2zaIRGd, default=_c4mizgeN.
const ALI_SHORT_KEY = "_c2zaIRGd";
const ALI_HOSTS = ["aliexpress.com", "aliexpress.us"];
const ALI_TRACK_HOSTS = ["s.click.aliexpress.com", "s.click.aliexpress.us", "star.aliexpress.com"];
const ALI_TRACKED = /[?&](aff_trace_key|aff_fcid|aff_short_key|aff_fsk|aff_platform)=/i;

function toAliExpressUrl(url) {
  if (!/^https?:\/\//i.test(url)) return url;
  const host = lpHostOf(url);
  if (!host) return url;
  if (ALI_TRACK_HOSTS.some(h => lpHostMatch(host, h))) return url;
  if (!ALI_HOSTS.some(h => lpHostMatch(host, h))) return url;
  if (ALI_TRACKED.test(url)) return url;
  return "https://s.click.aliexpress.com/deep_link.htm?aff_short_key=" + ALI_SHORT_KEY + "&dl_target_url=" + encodeURIComponent(url);
}

function toCoupangUrl(url) {
  if (!/^https?:\/\//i.test(url)) return url;
  const host = lpHostOf(url);
  if (!host || host === COUPANG_TRACK_HOST) return url;
  if (!lpHostMatch(host, "coupang.com")) return url;
  let u;
  try { u = new URL(url); } catch { return url; }
  const product = u.pathname.match(/\/vp\/products\/(\d+)/);
  if (product) {
    let out = "https://" + COUPANG_TRACK_HOST + "/re/AFFSDP?lptag=" + COUPANG_PARTNER_ID + "&pageKey=" + product[1];
    const itemId = u.searchParams.get("itemId");
    if (itemId && /^\d+$/.test(itemId)) out += "&itemId=" + itemId;
    return out;
  }
  if (!u.searchParams.get("lptag")) u.searchParams.set("lptag", COUPANG_PARTNER_ID);
  return u.toString();
}

function lpHostOf(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    return u.hostname.toLowerCase().replace(/^www\./, "");
  } catch { return ""; }
}

function lpHostMatch(host, allowed) {
  return host === allowed || host.endsWith("." + allowed);
}

// 하이마트는 링크프라이스 클릭 게이트(lpweb)가 모바일에서 ipfront.jsp(앱 실행) 화면으로 보내
// 흰 화면·로고만 뜨고 상품이 안 열립니다. 모바일 웹 상품 페이지(m.e-himart)로 바로 엽니다.
function himartMobileUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    if (!/(^|\.)himart\.co\.kr$/.test(host) && !/(^|\.)e-himart\.co\.kr$/.test(host)) return url;
    if (/ipfront\.jsp/i.test(u.pathname)) {
      const inner = u.searchParams.get("url");
      return inner ? himartMobileUrl(inner) : url;
    }
    const goodsNo = u.searchParams.get("goodsNo");
    if (/\/app\/goods\/goodsDetail/.test(u.pathname) && goodsNo) {
      return "https://m.e-himart.co.kr/app/goods/goodsDetail?goodsNo=" + encodeURIComponent(goodsNo);
    }
    return "https://m.e-himart.co.kr" + u.pathname + (u.search || "");
  } catch (e) { return url; }
}

// 모바일에서 링크프라이스 게이트가 앱 실행 화면·오류를 돌려주는 몰은 상품 URL로 직접 보냅니다.
// (himart·emart 앱 강제 / cappstory alert / halfclub·boribori 403 / eyoumall 타임아웃 — 2026-12-07 실측)
// 2026-12-22: 예전에는 기기 구분 없이 이 표를 막아 하프클럽(halfclub1)이 PC에서도 직링크(0원)로 나갔습니다.
// 이제 모바일 UA일 때만 적용해 PC에서는 lpweb 제휴 링크로 나갑니다.
const LP_MOBILE_UNSAFE = {"himart": 1, "emart": 1, "cappstory": 1, "halfclub1": 1, "boribori": 1, "eyoumall": 1};
function kdIsMobile() {
  try { return /iPhone|iPad|iPod|Android|Mobile|Windows Phone|IEMobile/i.test(navigator.userAgent || ""); } catch (e) { return false; }
}
// 이미 lpweb 제휴 링크(서버 응답 등)로 들어온 모바일-불안전 몰 링크를 게이트 없이 tu 상품 주소로 풉니다.
function lpMobileUnsafeUnwrap(url) {
  if (!kdIsMobile()) return "";
  const mm = /[?&]m=([a-z0-9_]+)/i.exec(String(url || ""));
  if (!mm || !LP_MOBILE_UNSAFE[mm[1]]) return "";
  try { const tu = new URL(url).searchParams.get("tu"); return tu || ""; } catch (e) { return ""; }
}

function toAffiliateUrl(mallName, rawUrl) {
  const name = typeof mallName === "string" ? mallName : "";
  let url = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!url && /^https?:\/\//i.test(name)) url = name.trim();
  if (!url || !/^https?:\/\//i.test(url)) return rawUrl || url || "";
  const host = lpHostOf(url);
  if (!host) return url;
  // 에누리·다나와(경쟁 가격비교 사이트)로는 어떤 경로로도 절대 내보내지 않습니다.
  if (lpHostMatch(host, "enuri.com") || lpHostMatch(host, "enuri.info") || lpHostMatch(host, "danawa.com")) return "";
  // 11번가 내부 이동 링크(connect/Gateway)는 상품 주소로 정리해 게이트 중첩을 막습니다.
  if (/(^|\.)11st\.co\.kr$/i.test(host) && /^\/connect\//i.test(String(url).replace(/^https?:\/\/[^/]+/i, ""))) {
    try { const _p = new URL(url).searchParams.get("prdNo"); if (_p) url = "https://www.11st.co.kr/products/" + _p; } catch (e) {}
  }
  const coupang = toCoupangUrl(url);
  if (coupang !== url) return coupang;
  const aliexpress = toAliExpressUrl(url);
  if (aliexpress !== url) return aliexpress;
  if (url.includes("a=" + LP_SITE_CODE) || LP_HOSTS.some(h => lpHostMatch(host, h))) {
    if (/[?&]m=himart(?:&|$)/.test(url)) {
      try { const tu = new URL(url).searchParams.get("tu"); if (tu) return himartMobileUrl(tu); } catch (e) {}
    }
    const unsafeTu = lpMobileUnsafeUnwrap(url);
    if (unsafeTu) return unsafeTu;
    return url;
  }
  // 애드픽 대상 몰은 /go 로 보내 클릭 시점에 커미션 링크를 만듭니다.
  if (adpickMallOfHost(host)) return toGoUrl(url);
  const merchant = LP_MERCHANTS.find(m => m.hosts.some(h => lpHostMatch(host, h)));
  if (!merchant) return url;
  // 하이마트는 모바일 앱 강제 게이트를 피해 모바일 웹 상품 페이지로 직접 엽니다(제보 onebite 2026-12-07).
  if (merchant.slug === "himart") return himartMobileUrl(url);
  if (kdIsMobile() && LP_MOBILE_UNSAFE[merchant.slug]) return url;
  return "https://lpweb.kr/click.php?m=" + merchant.slug + "&a=" + LP_SITE_CODE + "&l=9999&l_cd1=3&l_cd2=0&tu=" + encodeURIComponent(url);
}

function affiliateMallList(list) {
  return (Array.isArray(list) ? list : [])
    .filter(m => m && m.url && !/enuri\.com|enuri\.info|danawa\.com/i.test(String(m.url)))
    .map(m => ({ ...m, url: toAffiliateUrl(m.name, m.url) }));
}

// 쿠팡·네이버·G마켓 등의 '검색 결과'로 나가는 링크인지.
// 검색 결과는 같은 상품이 아닐 수 있어 카드 가격과 실제 판매가가 어긋납니다.
// (2026-12-10 제보: 48,500원 카드의 '최저가 바로 사러가기'가 쿠팡 검색 22,900원 상품으로 떨어짐)
function kdIsSearchUrl(u) {
  const s = String(u || "");
  if (!s) return false;
  if (/coupang\.com\/np\/search/i.test(s)) return true;
  if (/search\.shopping\.naver\.com|search\.naver\.com\/search|m\.search\.naver\.com/i.test(s)) return true;
  if (/browse\.(?:gmarket|auction)\.co\.kr\/search|search\.11st\.co\.kr|ssg\.com\/search|search\.ecn|search\.ssg/i.test(s)) return true;
  return false;
}
// 실제로 살 수 있는 판매처 상품 페이지가 붙은 상품인지(검색 링크·경쟁 가격비교 사이트 제외).
function kdHasRealMall(it) {
  const list = Array.isArray(it && it.malls) ? it.malls : [];
  return list.some(m => m && Number(m.price) > 0 && /^https?:/i.test(String((m && m.url) || "")) &&
    !kdIsSearchUrl(m.url) && !/enuri\.(?:com|info)|danawa\.com/i.test(String(m.url)));
}
// 판매처를 확인하지 못한 상품의 검색어: 셀러가 붙인 대괄호·판매 문구·수식어를 걷어냅니다.
// ── 제휴 출구 (2026-12-12) ─────────────────────────────────────────
// 개인몰만 있는 상품·중고 화면·검색 0건 화면에서 쿠팡·11번가로 바로 넘어가는 한 줄을 만듭니다.
// 모든 링크는 toAffiliateUrl 을 거쳐 쿠팡 AF9289787 · 11번가 lpweb(A100711201) 형식을 유지합니다.
function kdAffSearchLinks(query) {
  const q = String(query || "").replace(/\s+/g, " ").trim();
  if (!q) return null;
  const coupang = toAffiliateUrl("쿠팡", "https://www.coupang.com/np/search?q=" + encodeURIComponent(q));
  const eleven = toAffiliateUrl("11번가", "https://search.11st.co.kr/Search.tmall?kwd=" + encodeURIComponent(q));
  return { q: q, coupang: coupang, eleven: eleven };
}
function kdMallIsAffiliate(m) {
  if (!m) return false;
  // 우리 /go 리다이렉트(애드픽)도 수수료가 발생하는 링크입니다.
  if (/^(?:https?:\/\/[^/]+)?\/go\?u=/.test(String(m.url || ""))) return true;
  const host = lpHostOf(m.url || "");
  if (host) {
    if (lpHostMatch(host, "coupang.com") || lpHostMatch(host, COUPANG_TRACK_HOST)) return true;
    if (ALI_HOSTS.some(h => lpHostMatch(host, h))) return true;
    if (LP_HOSTS.some(h => lpHostMatch(host, h))) return true;
    if (LP_MERCHANTS.some(x => x.hosts.some(h => lpHostMatch(host, h)))) return true;
  }
  return /^(쿠팡|11번가|G마켓|지마켓|옥션|롯데온|롯데ON|SSG|쓱닷컴|이마트|하이마트|위메프|티몬|무신사|크림|KREAM|아마존|알리익스프레스|테무|큐텐|Qoo10)$/i
    .test(String(m.name || "").trim());
}
function kdMallsHaveAffiliate(list) {
  return (Array.isArray(list) ? list : []).some(kdMallIsAffiliate);
}
function kdAffAnchor(url, mall, label, product, cta) {
  if (!url) return "";
  return `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener sponsored"` +
    ` data-track-product="${esc(String(product || "").slice(0, 120))}"` +
    ` data-track-mall="${esc(mall)}" data-cta="${esc(cta)}">` +
    `<span>${esc(label)}</span><span class="kd-aff-go" aria-hidden="true">›</span></a>`;
}
// 2026-12-31: 수수료 0원 구역(지도 팝업·중고 상세·키덜트존 상세)에 붙이는 담백한 AD 1줄.
// '광고 영역은 AD로 표시' 원칙대로 배지+문구+실제 제휴 링크(쿠팡·11번가)만 둡니다.
// 2026-12-31 5라운드 — 소모품 AD 1줄도 현재 모드(남/여)에 따라 상품·검색어를 완전히 바꿉니다.
//  male: 아크릴 피규어·레고·건프라 진열장 / 정밀 핀셋·니퍼·에어블로워 / TCG 슬리브·탑로더·자석 케이스
//  female: 투명 인형 키링 파우치 / 콜렉트북·포카 바인더 / 데코 스티커·탑로더 / 아크릴 키링 보관함
const KD_CONSUMABLE_AD_VARIANTS = {
  used: {
    male: { q: "TCG 슬리브 탑로더 자석 케이스", t: "카드 보관용 슬리브·탑로더·자석 케이스" },
    female: { q: "포토카드 슬리브 탑로더 OPP", t: "보관·포장용 슬리브·탑로더·OPP" }
  },
  map: {
    male: { q: "아크릴 피규어 진열장 레고 건프라 장식장", t: "피규어·레고·건프라 진열장" },
    female: { q: "가챠 투명 파우치 아크릴 키링 보관함", t: "뽑은 가챠 보관할 투명 파우치·아크릴 키링 보관함" }
  },
  gal: {
    male: { q: "피규어 먼지 제거 에어블로워 정밀 핀셋 니퍼", t: "피규어·건프라 먼지 제거 에어블로워·핀셋·니퍼" },
    female: { q: "인형 키링 투명 파우치 포카 바인더 콜렉트북", t: "인형 키링 파우치·포카 바인더·콜렉트북" }
  }
};
function kdConsumableAdSpec(slot) {
  const v = KD_CONSUMABLE_AD_VARIANTS[slot];
  if (!v) return null;
  const fem = !!(window.kdFemaleMode && window.kdFemaleMode());
  return { fem: fem, q: (fem ? v.female : v.male).q, t: (fem ? v.female : v.male).t };
}
function kdConsumableAdHtml(slot, cta) {
  try {
    const spec = kdConsumableAdSpec(slot);
    if (!spec) return "";
    const query = spec.q, text = spec.t;
    const L = kdAffSearchLinks(query);
    if (!L) return "";
    return `<div class="kd-adline" data-ad="consumable" data-slot="${esc(slot)}" data-mode="${spec.fem ? "female" : "male"}">` +
      `<span class="kd-adline-badge">AD</span>` +
      `<span class="kd-adline-text">${esc(text)}</span>` +
      `<a class="kd-adline-link" href="${esc(safeUrl(L.coupang))}" target="_blank" rel="noopener sponsored" data-track-product="${esc(query)}" data-track-mall="쿠팡" data-cta="${esc((cta || "consumable") + "_coupang")}">쿠팡</a>` +
      `<a class="kd-adline-link" href="${esc(safeUrl(L.eleven))}" target="_blank" rel="noopener sponsored" data-track-product="${esc(query)}" data-track-mall="11번가" data-cta="${esc((cta || "consumable") + "_11st")}">11번가</a>` +
      `</div>`;
  } catch (e) { return ""; }
}
// 상세 시트: 제휴 몰(쿠팡·11번가·G마켓 등)이 0건인 개인몰·시세 상품에만 한 줄을 붙입니다.
function kdRenderDetailAffExit(it, malls) {
  const box = document.getElementById("detailAffExit");
  if (!box) return;
  // 검색으로만 나가는 몰은 '제휴 몰'로 치지 않습니다(그 상품은 아래 출구가 유일한 대안).
  const direct = (Array.isArray(malls) ? malls : []).filter(m => m && m.url && !kdIsSearchUrl(m.url));
  if (!it || (direct.length && kdMallsHaveAffiliate(direct))) {
    box.hidden = true; box.innerHTML = ""; return;
  }
  const L = kdAffSearchLinks(kdCleanSearchQuery(it.title || ""));
  if (!L) { box.hidden = true; box.innerHTML = ""; return; }
  // 상세의 큰 버튼이 이미 같은 곳으로 나가면 그 링크는 빼고 다른 하나만 남깁니다(중복 방지).
  const buy = dropBuyTarget(it);
  const buyHost = lpHostOf((buy && buy.url) || "");
  const skipCoupang = !!buyHost && (lpHostMatch(buyHost, "coupang.com") || lpHostMatch(buyHost, COUPANG_TRACK_HOST));
  const skipEleven = !!buyHost && lpHostMatch(buyHost, "11st.co.kr");
  const links = [];
  if (!skipCoupang) links.push(kdAffAnchor(L.coupang, "쿠팡", "쿠팡에서 보기", it.title, "detail_aff_coupang"));
  if (!skipEleven) links.push(kdAffAnchor(L.eleven, "11번가", "11번가에서 보기", it.title, "detail_aff_11st"));
  if (!links.length) { box.hidden = true; box.innerHTML = ""; return; }
  box.innerHTML = `<div class="kd-aff kd-aff-split">${links.join("")}</div>`;
  box.hidden = false;
}
// 검색 0건 화면: 죽은 화면 대신 쿠팡·11번가 검색으로 바로 넘깁니다.
function kdAffZeroHtml(q) {
  const L = kdAffSearchLinks(q);
  if (!L) return "";
  const shown = L.q.length > 16 ? L.q.slice(0, 16).trim() + "…" : L.q;
  return `<div class="kd-aff kd-aff-stack">` +
    kdAffAnchor(L.coupang, "쿠팡", `쿠팡에서 ‘${shown}’ 찾기`, L.q, "zero_aff_coupang") +
    kdAffAnchor(L.eleven, "11번가", `11번가에서 ‘${shown}’ 찾기`, L.q, "zero_aff_11st") +
  `</div>`;
}
function kdCleanSearchQuery(title) {
  let t = String(title || "");
  t = t.replace(/[\[(【]\s*(?:해외|국내|중고|정품|병행|병행수입|무료배송|당일발송|당일출고|오늘출발|빠른배송|즉시발송|예약|핫딜|특가|할인|최저가|공식|정식|쿠팡|네이버|G마켓|옥션|11번가|롯데온|SSG)\s*[\])】]/gi, " ");
  t = t.replace(/(무료배송|당일발송|당일출고|오늘출발|즉시발송|정품보장|병행수입|해외직구|구매대행)/g, " ");
  // 2026-12-12 제보: '칩만 드리는 중고' 같은 셄러 수식어가 쿠팡 검색창까지 따라가 엉동한 상품이 떴습니다.
  t = t.replace(/(?:칩|카드|본품|본체|박스|구성품|키트|홀더|케이스)\s*만\s*(?:드리는|주는|보내는|나누는|빼는|파는)\s*중고/gi, " ");
  t = t.replace(/(?:^|\s)(?:중고|미개봉|미사용|미박|MISB|새상품|새제품|풀박|풀박스|반품|교환|급처|판매중|판매완료|판매|팝니다|삽니다|구합니다|구해요|일괄판매|일괄|묶음판매|직거래|택포)(?=\s|$)/gi, " ");
  t = t.replace(/\s+/g, " ").trim();
  if (t.length > 60) t = t.slice(0, 60).trim();
  return t || String(title || "").slice(0, 60).trim();
}
// 실제 직행 판매처(검색 링크 제외) 수 — 상세 배지가 '1곳 비교'로 오해되지 않게 씁니다.
function kdDirectMallCount(it) {
  return getMallList(it).filter(m => m && m.url && !kdIsSearchUrl(m.url)).length;
}
function getMallList(it) {
  if (it.malls && it.malls.length) return affiliateMallList(it.malls);
  // 2026-12-10: 판매처를 모를 때 8개 몰과 추정 가격을 지어내지 않습니다.
  // (지어낸 가격은 실제 판매가와 달랐고, 네이버 검색 링크는 수익도 없었습니다.)
  // 확인된 단일 구매 목적지만 한 줄로 돌려줍니다.
  const raw = String(it.url || it.sourceUrl || "");
  if (!/^https?:/i.test(raw)) return [];
  const url = toAffiliateUrl("", raw);
  if (!url) return [];
  const name = kdIsSearchUrl(url) ? "쿠팡 검색" : (it.mall || "최저가");
  return [{ name: name, price: Number(it.now) || 0, url: url, delivery: it.delivery || "" }];
}

// 핫딜 줄에서 썸네일이 깨진 상품은 후보에서 빼고 다음 상품으로 다시 채웁니다.
const KD_BAD_HOT = new Set();
let kdHotRerenderAt = 0;
function kdHotThumbFail(img) {
  try {
    const id = String(img.getAttribute("data-pid") || "");
    // 첫 썸네일이 404면 같은 상품의 판매처 사진으로 한 번 갈아 끼우고, 그것도 실패하면 기본 그림으로 바꿉니다.
    const alt = String(img.getAttribute("data-alt") || "");
    if (alt && img.getAttribute("data-alt-tried") !== "1") {
      img.setAttribute("data-alt-tried", "1");
      img.setAttribute("src", alt);
      return;
    }
    // 2026-12-09: 에누리 신규 카탈로그 사진처럼 원본이 404면 /api/img 프록시가 카탈로그 대표사진으로 되살려 줍니다.
    if (typeof window.kdImgHealStep === "function" && window.kdImgHealStep(img)) return;
    const card = img.closest(".top3-card");
    const thumb = img.closest(".thumb");
    if (id) KD_BAD_HOT.add(id);
    // 사진이 끝까지 안 뜨면 브라우저의 '?' 깨진 박스를 남기지 않고 기본 카테고리 그림으로 바꿉니다(2026-12-09).
    if (thumb) {
      const cat = String((card && card.getAttribute("data-cat")) || img.getAttribute("data-cat") || "");
      const svg = (typeof CAT_SVG === "object" && CAT_SVG && (CAT_SVG[cat] || CAT_SVG.lego)) || "";
      thumb.classList.add("thumb-fallback");
      thumb.innerHTML = '<span class="thumb-fb" aria-hidden="true">' + svg + "</span>";
    } else {
      img.style.display = "none";
    }
    // 고정 제휴 카드는 카드를 숨기지 않고(대체 그림만) 둡니다.
    if (card && card.classList.contains("nc")) return;
    if (card) card.style.display = "none";
    // 2026-12-09: 깨진 사진이 캐시된 목록에서 다시 그려지면 오류→재렌더가 끝없이 반복되며 화면이 멈켰습니다.
    // 다시 그리기는 1.2초에 한 번만, 그것도 새로 깨진 상품이 생겼을 때만 합니다.
    const now = Date.now();
    if (now - kdHotRerenderAt > 1200 && typeof renderTop3 === "function") {
      kdHotRerenderAt = now;
      setTimeout(renderTop3, 120);
    }
  } catch (e) {}
}
function makeThumb(it, sm = false) {
  if (it.thumbUrl) {
    // referrerpolicy 누락 시 일부 몰 CDN이 빈 응답(하얀 박스)을 돌려줍니다 — 2026-12-09
    // 썸네일이 404면 판매처 사진(data-alt)으로 한 번 바꿔 달고, 그것도 실패하면 카드를 빼고 다음 후보로 채웁니다.
    let altThumb = "";
    try {
      const malls = Array.isArray(it.malls) ? it.malls : [];
      for (const m of malls) {
        const u = String((m && (m.thumb || m.img)) || "");
        if (/^https?:/i.test(u) && u !== it.thumbUrl) { altThumb = u; break; }
      }
    } catch (eAlt) {}
    return `<div class="thumb ${sm ? 'sm' : ''}"><img src="${esc(it.thumbUrl)}" alt="${esc(it.title)}" data-pid="${esc(it.id)}"${altThumb ? ` data-alt="${esc(altThumb)}"` : ""} loading="${sm ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer" ${sm ? 'width="44" height="44"' : ""} onerror="kdHotThumbFail(this)" /></div>`;
  }
  return `
    <div class="thumb ${sm ? 'sm' : ''}">
      ${CAT_SVG[it.cat] || CAT_SVG.lego}
      <span class="thumb-code">${it.code}</span>
    </div>
  `;
}

let toastTimer;
function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  // 상세 시트·매장 동선 카드가 열려 있으면 토스트를 그 위(화면 위쪽)로 올려 버튼을 가리지 않게 합니다.
  try {
    const sheetOpen = !!document.querySelector("#detailModal.open, #usedDetailModal.open, #cmpModal.open, #budgetModal.open, #kdMapDetail:not([hidden])");
    el.classList.toggle("high", sheetOpen);
  } catch (e) {}
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("show");
    // 사라진 뒤에도 글자가 DOM에 남아 화면 낭독기·검사 도구에 잠상처럼 잡히지 않게 비웁니다.
    toastTimer = setTimeout(() => { if (!el.classList.contains("show")) el.textContent = ""; }, 320);
  }, 1800);
}

const CHART_DATES = ["정가", "D-25", "D-20", "D-15", "D-10", "D-5", "오늘"];

function makeAreaChart(pts, uid) {
  const w = 280, h = 84, pad = 8;
  const min = Math.min(...pts) * 0.96;
  const max = Math.max(...pts) * 1.02;
  const span = max - min || 1;
  const coords = pts.map((v, i) => {
    const x = pad + (i * (w - pad * 2)) / (pts.length - 1);
    const y = h - pad - ((v - min) / span) * (h - pad * 2);
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });
  const line = coords.map(c => c.join(",")).join(" ");
  const area = `${pad},${h} ${line} ${w - pad},${h}`;
  const last = coords[coords.length - 1];
  const ptsAttr = encodeURIComponent(JSON.stringify(pts));
  const coordsAttr = encodeURIComponent(JSON.stringify(coords));
  return `
    <div class="chart-box" data-uid="${uid}" data-pts="${ptsAttr}" data-coords="${coordsAttr}">
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="84" style="display:block;overflow:visible">
        <defs>
          <linearGradient id="g-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--green)" stop-opacity="0.3" />
            <stop offset="100%" stop-color="var(--green)" stop-opacity="0.0" />
          </linearGradient>
        </defs>
        <polygon points="${area}" fill="url(#g-${uid})" />
        <polyline fill="none" stroke="var(--green)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${line}" />
        <line class="scrub-line" x1="${last[0]}" y1="2" x2="${last[0]}" y2="${h - 2}" stroke="var(--text)" stroke-opacity="0.32" stroke-width="2.1" stroke-dasharray="3 3" />
        <circle class="scrub-dot" cx="${last[0]}" cy="${last[1]}" r="4.5" fill="var(--green)" stroke="var(--surface)" stroke-width="2.1" />
      </svg>
    </div>
  `;
}

function scrubAt(box, clientX) {
  const rect = box.getBoundingClientRect();
  if (!rect.width) return;
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const pts = JSON.parse(decodeURIComponent(box.dataset.pts));
  const coords = JSON.parse(decodeURIComponent(box.dataset.coords));
  const idx = Math.min(pts.length - 1, Math.max(0, Math.round(ratio * (pts.length - 1))));
  const [cx, cy] = coords[idx];
  const line = box.querySelector(".scrub-line");
  const dot = box.querySelector(".scrub-dot");
  if (line) { line.setAttribute("x1", cx); line.setAttribute("x2", cx); }
  if (dot) { dot.setAttribute("cx", cx); dot.setAttribute("cy", cy); }
  const head = box.previousElementSibling;
  if (head) {
    const labelEl = head.querySelector(".scrub-date");
    const priceEl = head.querySelector(".scrub-price");
    if (labelEl) labelEl.textContent = `정가 → 최저가(추정) · ${CHART_DATES[idx] || ""}`;
    if (priceEl) priceEl.textContent = fmt(pts[idx]);
  }
}

document.addEventListener("pointerdown", e => {
  const box = e.target.closest(".chart-box");
  if (!box) return;
  box.setPointerCapture?.(e.pointerId);
  box.dataset.dragging = "1";
  scrubAt(box, e.clientX);
});
document.addEventListener("pointermove", e => {
  const box = e.target.closest(".chart-box") || document.querySelector('.chart-box[data-dragging="1"]');
  if (!box || box.dataset.dragging !== "1") return;
  scrubAt(box, e.clientX);
});
document.addEventListener("pointerup", () => {
  document.querySelectorAll('.chart-box[data-dragging="1"]').forEach(b => delete b.dataset.dragging);
});
document.addEventListener("pointercancel", () => {
  document.querySelectorAll('.chart-box[data-dragging="1"]').forEach(b => delete b.dataset.dragging);
});

// ---- 오늘 가격 빠진 상품: 1~5위 레일 ----
// 네이버 쇼핑 커넥트 참여 상품이 확정되면 아래 표에 상품 id → 커넥트 딜링크만 넣으면
// 상단 카드·목표가 알림함·상세가 모두 그 링크를 우선 사용합니다.
// (비어 있으면 지금처럼 배송비 포함 최저가 몰의 제휴 딜링크로 자동 대체됩니다.)
const TODAY_DROPS_LIMIT = 5;
const NAVER_CONNECT_LINKS = {
  // 예) "75453": { link: "https://...", productId: "", mall: "네이버" },
};

// ---- 네이버 쇼핑 커넥트·쿠팡 파트너스 제휴 상품 (오늘 가격 빠진 상품 1~5위) ----
// 발급된 제휴 링크를 그대로 넣으면 카드·순위·클릭 추적이 함께 연결됩니다.
// 상품이 바뀌면 이 배열만 교체하세요. (비어 있으면 자동 선정 상품으로 돌아갑니다)
// 썸네일은 상품마다 다른 원격 URL을 씁니다(같은 파일명을 재사용하면 서비스 워커 캐시에
// 전날 사진이 남습니다). KST_DAY 키는 다른 곳에서 쓰므로 남겨 둡니다.
//
// 2026-12-24(목) 목요일 강제 순환: 남성 1~5위 중 3개(1·4·5위)를 브랜드커넥트에서 새로 발급한 상품으로 교체했습니다.
// 리뷰 30건↑·평점 4.5↑ 또는 공식 브랜드 스토어 기준을 직접 확인했습니다.
//  · 1위 지클릭커 마그네온 8K 래피드트리거 자석축 GRT87 문스톤그레이 레이저자몽 37g(지클릭커 공식스토어) 69,800원 · 4.89·55 · 수수료 10% · 신규
//  · 2위 VAKIT 기라도가 지휘관기 사양(메가하우스 공식 스토어) 64,000원 · 5.0·17 · 수수료 5% · 유지(공식 스토어·건담)
//  · 3위 포켓몬카드 테라스탈 페스타 ex 1팩(챠밍포) 7,000원 · 4.77·92 · 수수료 10% · 유지
//  · 4위 글로리어스 MODEL O 2 무선 게이밍 마우스 화이트(글로리어스 코리아) 98,300원(29%) · 4.9·90 · 수수료 23% · 신규
//  · 5위 레이저코리아 Barracuda X Plus 무선 게이밍 헤드셋 블랙(레이저코리아 스토어) 99,900원(37%) · 4.95·113 · 수수료 5% · 신규
//  · 2026-12-26(토) 일일 점검: 4위 글로리어스 MODEL O 2 할인 종료(98,300원 → 139,000원) → 정가 그대로 139,000원(할인 없음)·리뷰 91로 가격 정정.
//  · 1~2위 중 2위가 건담(VAKIT)이고, 키보드(1위)·건담(2위)·카드(3위)·마우스(4위)·헤드셋(5위)로 마우스·키보드가 연달아 오지 않게 했습니다.
const KST_DAY = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
