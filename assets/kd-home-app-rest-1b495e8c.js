
// ── 제휴 링크 자동 매칭 (2026-12-07 발급: 네이버 쇼핑 커넥트 8 + 쿠팡 파트너스 25, 2026-12-09 점검) ──
// 출처: work/brickdrop/work_aff_extra.json · 수수료 네이버 5~14% · 쿠팡 3%.
// 상품명이나 검색어가 k(matchKeywords)와 '엄격하게' 맞을 때만 그 제휴 링크를 씁니다.
//  · 모델번호·영숫자 토큰(75345·G102·RG19)은 앞뒤 글자를 확인해 G102 ↔ G102IC 오매칭을 막습니다.
//  · 한글 키워드는 띄어쓰기·특수문자를 지운 뒤 통째로 들어 있을 때만 맞습니다.
// 2026-12-09 리뷰 전수 점검: 네이버 8종은 상품 페이지에서 평점·리뷰를 직접 확인했습니다.
//  · 먼작귀 2027 캘린더 4.98·1,031 / 치이카와 타월 4.97·384 / 띠부씰앨범 4.9·1,362
//  · LED 산리오 하트봉 4.92·830 / 넨도로이드 레제 4.98·934 / 포켓몬카드 앨범 4.85·1,808
//  · 뺀 것: 포켓몬 배틀파트너즈 1박스(챠밍포) — 실조회 리뷰 8건·평점 4.88로 10건 미만이라 교체.
//  · 쿠팡 25종은 이 자동화 환경에서 쿠팡이 접속을 막아(Access Denied) 2026-12-07 수집값 기준입니다.
const AFF_EXTRA = [
  {n:"nc",c:"figure",m:"덕질메이트",t:"먼작귀 치이카와 데스크 캘린더 2027년 달력 탁상용 캐릭터 나가노 굿즈",p:9000,o:9000,l:"https://naver.me/xnO7OOt7",r:1,i:"https://shop-phinf.pstatic.net/20261014_288/1791915631835zuIDK_JPEG/11909189857799534_1399244357.jpg?type=f500_500",k:["먼작귀 2027 데스크 캘린더", "치이카와 2027 캘린더", "먼작귀 캘린더", "치이카와 캘린더", "먼작귀 탁상 달력"]}, 
  {n:"nc",c:"figure",m:"덕질메이트",t:"먼작귀 치이카와 타월 수건 단품 1P 세면 자카드 페이스 타올 굿즈 핑크",p:13800,o:15800,l:"https://naver.me/GUT4T0Mj",r:2,i:"https://shop-phinf.pstatic.net/20241012_91/1728731020786QBAnS_PNG/76395938760561036_1455184711.png?type=f500_500",k:["먼작귀 타월", "치이카와 타월", "먼작귀 수건"]},
  {n:"nc",c:"card",m:"잇템잡화점",t:"띠부씰앨범 포켓몬 띠부씰 크보 스티커 도감 바인더 북 산리오 치이카와",p:13900,o:20000,l:"https://naver.me/FfsIs8ze",r:3,i:"https://shop-phinf.pstatic.net/20250508_209/1746699156568YA3Xy_JPEG/1283211733407308_407918272.jpg?type=f500_500",k:["띠부씰앨범", "띠부띠부씰 북", "띠부씰 바인더"]},
  {n:"nc",c:"figure",m:"주주봉봉샵",t:"LED 산리오 하트봉 인형꽃다발 학예회 발표회 재롱잔치 졸업식 입학식 응원봉 시나모롤 핑크",p:17900,o:25000,l:"https://naver.me/IIDLDgqy",r:4,i:"https://shop-phinf.pstatic.net/20261101_169/1793515627903KR8iY_JPEG/19008958026293579_713915376.jpg?type=f500_500",k:["LED 산리오 하트봉", "시나모롤 인형꽃다발", "산리오 하트봉", "시나모롤 응원봉", "산리오 응원봉"]}, 
  {n:"nc",c:"figure",m:"굿스마일컴퍼니 by PW",t:"넨도로이드 레제 l 체인소맨",p:82000,o:82000,l:"https://naver.me/5IfWfkQL",r:5,i:"https://shop-phinf.pstatic.net/20250926_234/1758852842195cvvuE_JPEG/92985733319323193_888946105.jpg?type=f500_500",k:["넨도로이드 레제", "체인소맨 레제 넨도"]},
  {n:"nc",c:"figure",m:"오로라월드",t:"[N배송] 산리오 마이멜로디 쿠로미 한정판 인형 키링 스트랩 봉제 50주년 기념",p:5500,o:22900,l:"https://naver.me/xcg89rr6",r:6,i:"https://shop-phinf.pstatic.net/20261102_189/1793598509259iNd57_JPEG/127731329369056475_1461073551.jpg?type=f500_500",k:["산리오 마이멜로디 쿠로미 한정판 인형 키링 스트랩 봉제 50주년 기념", "산리오 키링", "산리오 인형 키링", "마이멜로디 키링", "쿠로미 키링"]}, 
  {n:"nc",c:"card",m:"잇템잡화점",t:"포켓몬카드 앨범 도감 바인더 보관함 슬리브 원피스카드",p:11700,o:15000,l:"https://naver.me/5CCMCLqE",r:7,i:"https://shop-phinf.pstatic.net/20230407_88/16808518010630WgKg_JPEG/81987696705613879_2051640138.jpg?type=f500_500",k:["포켓몬카드 앨범", "카드 바인더 보관함", "포켓몬 카드 도감"]},
  {n:"nc",c:"card",m:"데일리케이 공식몰",t:"데일리케이 PSA 등급 카드 케이스 포켓몬 원피스 스포츠 CGC CCG",p:10400,o:15000,l:"https://naver.me/FEgLgmK8",r:8,i:"https://shop-phinf.pstatic.net/20260805_17/1785898732077Uav8c_JPEG/101407622871880685_1814800861.jpg?type=f500_500",k:["PSA 카드 케이스", "등급 카드 케이스", "데일리케이 카드케이스"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 스타워즈 501 클론 트루퍼TM 배틀 팩 75345, 혼합색상, 1개",p:26400,o:26400,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=7129459193",r:9,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/8189/838612db63a90c4929c3f038cb2c899b1d292dead6b5667748ae5cfea20d.jpg",k:["75345", "클론 트루퍼 배틀 팩", "501 클론 트루퍼"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 스타워즈 자바 헛 궁전 경비 드로이드와의 대결 75451, 1개",p:67070,o:78900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=9658360832",r:10,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/retail/images/2026/07/20/14/3/039c303d-c08f-4b01-a22f-0d6e4ec13036.png",k:["75451", "자바 헛 궁전", "자바 헛"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 스타워즈 75389 다크 팔콘, 혼합색상, 1개",p:186220,o:239900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=8715247989",r:11,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/retail/images/64394656232549-7fcba223-1ba0-4a67-a6bc-0eee8e83ac87.jpg",k:["75389", "다크 팔콘"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 스타워즈 75437 코브 밴스의 스피더, 1개",p:38310,o:38310,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=9442283079",r:12,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/retail/images/2228998303282025-d6f3a097-1617-4871-b648-645908741647.JPG",k:["75437", "코브 밴스 스피더", "코브 밴스"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 테크닉 42221 나사 아르테미스 우주 발사 시스템 로켓, 1개",p:81110,o:81110,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=9246747779",r:13,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/658f/614351428bffa3696b2575f301f2cef537f15a19ca6503a2a032c2632b0b.jpg",k:["42221", "아르테미스 우주 발사", "나사 로켓 레고"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 테크닉 BMW M4 GT3 EVO 레이스카 레고 42226, 1개",p:70120,o:89900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=9393872359",r:14,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/retail/images/2026/02/23/15/4/a3811577-9989-4b3a-aebd-55fbacbb1afc.png",k:["42226", "BMW M4 GT3", "M4 GT3 EVO"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 테크닉 1966 포드 GT40 MKII 레이스카 42223, 혼합색상, 1개",p:87900,o:109900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=9244364379",r:15,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/retail/images/2025/12/15/14/7/45af3d6a-e798-4ebf-953e-bdd1d759338b.jpg",k:["42223", "포드 GT40", "GT40 MKII"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 테크닉 42212 페라리 FXX K, 혼합색상, 1개",p:61630,o:123270,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=8898202048",r:16,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/282d/8a5d127b860ae4509ae97d5b433f7b68f74f158188efd72726f58d339dd5.jpg",k:["42212", "페라리 FXX K", "FXX K"]},
  {n:"cp",c:"figure",m:"쿠팡",t:"반다이 1/144 RG 뉴 건담, 1개",p:62990,o:62990,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=332471139",r:17,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/d39e/17cae6a0bc8e6fe25abdee8ca2ddd761902a5ed1ac37727e2d28a3ea654d.jpg",k:["RG 뉴 건담", "뉴 건담 RG", "RG 1/144 뉴건담"]},
  {n:"cp",c:"figure",m:"쿠팡",t:"반다이 RG 1/144 스트라이크 프리덤, 혼합, 건담, 1개",p:43900,o:45500,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=136208",r:18,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/9a26/dee13ddddc69c9b2a6c228740915e84ac6d894a2a5e4418b88de29b753ee.jpg",k:["RG 스트라이크 프리덤", "스트라이크 프리덤 RG"]},
  {n:"cp",c:"figure",m:"쿠팡",t:"건담 RG19 GUNDAM ASTRAY RED FRAME 200634, 1개",p:33500,o:36400,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=285528563",r:19,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/1b6d/59555d2e89f3a6748d8d27dc30ba1aff7d3b510959ce113d99d42f73606b.jpg",k:["RG 아스트레이 레드프레임", "아스트레이 레드 프레임", "RG19"]},
  {n:"cp",c:"figure",m:"쿠팡",t:"반다이 RG 018 더블오 라이저, 1개",p:45000,o:48000,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=44854340",r:20,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/dc9d/b2a5a70ecb0a0a677baa26ab0d39a9dd24b5a7235b59e58c81843e370a1b.jpg",k:["더블오 라이저", "RG 018", "00 라이저"]},
  {n:"cp",c:"figure",m:"쿠팡",t:"반다이 RG 1/144 20 윙 건담 EW 프라모델, 1개",p:36300,o:36300,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=44854334",r:21,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/bccd/b91266a2ffe6fafc585afe5e391817178f68ed051f48c1c8e2ff7df51bde.jpg",k:["RG 윙 건담 EW", "윙 건담 EW", "RG 윙"]},
  {n:"cp",c:"figure",m:"쿠팡",t:"건담 반다이 RG Ver.2.0, 1개",p:82000,o:82000,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=8295165790",r:22,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/59b3/eae46df018b6270d5437646c9f936601caa25321811f2924d5945ce13dbd.png",k:["RG 건담 Ver.2.0", "RG 1/144 RX-78-2", "RG 건담 2.0"]},
  {n:"cp",c:"tech",m:"쿠팡",t:"로지텍 2세대 LIGHTSYNC 게이밍 유선마우스, G102, 블랙",p:16420,o:28900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=9595729489",r:23,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/7da3/e94584078d66e031dba9868da058edaaeb177e613a102fc41e2069540135.jpg",k:["로지텍 G102", "G102 2세대", "G102"]},
  {n:"cp",c:"tech",m:"쿠팡",t:"로지텍 G102IC 2세대 LIGHTSYNC 게이밍 유선마우스, MU0056, 블랙",p:23500,o:23500,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=6011227725",r:24,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/1025_amir_coupang_oct_80k/243b/566c5e1c6edc04f8a07a96374c7d03275399cb239fbdc3201a3677c73562.jpg",k:["G102IC", "로지텍 G102 IC"]},
  {n:"cp",c:"tech",m:"쿠팡",t:"로지텍 LIGHTSPEED 무선 게이밍 마우스, M-R0071, 블랙",p:34900,o:34900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=7410127605",r:25,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/7c32/09c8c3908f136d65bb8de1b6ab10cb638aaae747e3df67c1f8cf27b9ef36.jpg",k:["로지텍 G304", "LIGHTSPEED M-R0071", "무선 게이밍 마우스 G304"]},
  {n:"cp",c:"tech",m:"쿠팡",t:"레이저 DeathAdder Essential 유선마우스, RZ01-0385, Black",p:23390,o:23390,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=6126155781",r:26,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/ea05/03a7edda0b0984521435dd4e2f4537114443c1cabd5db17136ff3db04cb6.jpg",k:["데스애더 에센셜", "DeathAdder Essential", "레이저 데스에더"]},
  {n:"cp",c:"tech",m:"쿠팡",t:"레이저 Cobra 유선 마우스, RZ01-0465, 블랙",p:38600,o:69000,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=7415892250",r:27,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/1025_amir_coupang_oct_80k/8c59/867fc7469ab4da1f2b8be26701a0c7c43d8d024b13bcccd0a8bd2033e1e9.jpg",k:["레이저 코브라", "Razer Cobra", "코브라 마우스"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 보태니컬 10349 봄날의 햇살, 혼합색상, 1개",p:25310,o:31900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=8774004710",r:28,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/retail/images/133300318466256-15a45779-d219-466b-b2f1-78c2468876b5.jpg",k:["10349", "봄날의 햇살", "레고 보태니컬 봄날"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 프렌즈 42652 우정 트리하우스, 1개, 혼합색상",p:79900,o:99900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=8505567245",r:29,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/52db/9dae3b1520e06702f3ed0cbeb1ddf41b05f0e50284ce8c56497c3231e706.jpg",k:["42652", "우정 트리하우스", "레고 프렌즈 트리하우스"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 디즈니 클래식 스티치 43249, 1개, 혼합 색상",p:80190,o:94900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=7887031894",r:30,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/retail/images/2024/02/09/13/6/b6db201c-2459-4bcc-b743-36e6e37b9c60.png",k:["43249", "클래식 스티치", "레고 스티치"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 포켓몬 이브이 72151, 1개",p:63220,o:63220,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=9417394233",r:31,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/vendor_inventory/e93e/2d5c8b2a53c99d372434073bfe1c8f1a5e8fa7019d152d330cda8d3347b7.jpg",k:["72151", "레고 이브이", "포켓몬 이브이 레고"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 닌자고 71866 15주년 기념 캐릭터, 1개, 혼합색상",p:38430,o:54900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=9246129695",r:32,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/retail/images/2025/12/16/10/3/c012651c-75a9-48b7-a945-2a5fab2b30d8.jpg",k:["71866", "닌자고 15주년", "레고 닌자고 캐릭터"]},
  {n:"cp",c:"lego",m:"쿠팡",t:"레고 스피드챔피언 백 투 더 퓨처 타임머신 77256, 1개",p:32810,o:43900,l:"https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=9243700777",r:33,i:"https://thumbnail.coupangcdn.com/thumbnails/remote/500x500ex/image/retail/images/2025/12/15/9/9/09a946be-4f0e-4e44-92ed-4b350c8f423f.jpg",k:["77256", "백 투 더 퓨처 타임머신", "레고 타임머신"]}
];
function kdAffNorm(s) {
  return String(s == null ? "" : s).toLowerCase()
    .replace(/[\s\-_.,·:;'"()\[\]{}\/\\+~!?@#$%^&*=|<>]/g, "");
}
function kdAffEsc(t) { return String(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function kdAffTokenHit(text, tok) {
  try { return new RegExp("(^|[^0-9a-z])" + kdAffEsc(tok) + "([^0-9a-z]|$)", "i").test(text); } catch (e) { return false; }
}
const AFF_EXTRA_RULES = AFF_EXTRA.map(function (a) {
  const kws = [];
  (Array.isArray(a.k) ? a.k : []).forEach(function (raw) {
    const s = String(raw || "").trim();
    const norm = kdAffNorm(s);
    if (norm.length < 3) return;
    const toks = s.toLowerCase().split(/[^0-9a-z\/.]+/i).filter(function (t) {
      return t && t.length >= 3 && /[0-9]/.test(t) && /^[0-9a-z\/.]+$/i.test(t);
    });
    // 낱말 단위(띄어쓰기 무시) 검사용 — 모델번호·1/144 같은 표기는 위 toks가 맡고, 여기서는 뺍니다.
    const words = s.toLowerCase().split(/\s+/).filter(function (w) { return w && !/[\/.]/.test(w); })
      .map(function (w) { return w.replace(/[^0-9a-z가-힣]/g, ""); })
      .filter(function (w) { return w.length >= 2; });
    kws.push({ norm: norm, len: norm.length, toks: toks, words: words });
  });
  return { a: a, kws: kws };
});
// 상품명·검색어 → 제휴 상품(가장 구체적으로 맞은 키워드 우선). 맞는 것이 없으면 null.
// 1) 키워드가 띄어쓰기만 빼고 그대로 들어 있으면 매칭.
// 2) 낱말이 흩어져 있어도 키워드의 낱말이 전부 들어 있으면 매칭
//    (예: '먼작귀 캘린더' ↔ '먼작귀 치이카와 데스크 캘린더 2027년').
// 같은 제목을 다시 매칭하지 않도록 결과를 제목별로 캐시합니다.
const AFF_MATCH_CACHE = new Map();
function affExtraFind(text) {
  const s = String(text == null ? "" : text);
  if (s.length < 2) return null;
  if (AFF_MATCH_CACHE.has(s)) return AFF_MATCH_CACHE.get(s);
  const norm = kdAffNorm(s), low = s.toLowerCase();
  let best = null, bestScore = 0;
  for (let i = 0; i < AFF_EXTRA_RULES.length; i++) {
    const r = AFF_EXTRA_RULES[i];
    for (let j = 0; j < r.kws.length; j++) {
      const kw = r.kws[j];
      let score = 0;
      if (norm.indexOf(kw.norm) >= 0) {
        let ok = true;
        for (let t = 0; t < kw.toks.length; t++) {
          if (!kdAffTokenHit(low, kw.toks[t])) { ok = false; break; }
        }
        if (ok) score = 1000 + kw.len;
      }
      if (!score && kw.words.length >= 2 && kw.len >= 6) {
        let n = 0, sum = 0;
        for (let w = 0; w < kw.words.length; w++) {
          const wd = kw.words[w];
          const inText = /^[0-9a-z]+$/.test(wd) ? kdAffTokenHit(low, wd) : norm.indexOf(wd) >= 0;
          if (!inText) { n = 0; break; }
          n += 1; sum += wd.length;
        }
        // 낱말이 흩어져 있어도 모두 들어 있으면 매칭. 단 낱말이 셋 이상이거나 3자 이상 낱말이 있어야 합니다
        // ('RG 건담 2.0'처럼 짧은 낱말 둘만으로 다른 건담에 붙는 오매칭 방지).
        if (n === kw.words.length && (n >= 3 || sum >= 7)) score = n * 10 + sum;
      }
      if (score > bestScore) { best = r.a; bestScore = score; }
    }
  }
  if (AFF_MATCH_CACHE.size > 600) AFF_MATCH_CACHE.clear();
  AFF_MATCH_CACHE.set(s, best);
  return best;
}
// 매칭된 제휴 상품이 지금 화면의 최저가와 같거나 조금 더 쌀 때만 CTA를 제휴 링크로 돌립니다.
// (표시가보다 비싼 몰로 보내면 '최저가' 표기가 거짓이 되므로 최대 3%·1,000원 안에서만 바꿉니다.)
const AFF_EXTRA_MAX_UP_WON = 1000;
function affExtraBuyTarget(it) {
  if (it && it.affItem) return affExtraTargetOf(it.affItem, it);
  const m = affExtraFind(it && it.title);
  if (!m) return null;
  const now = Number(it.now) || 0;
  const p = Number(m.p) || 0;
  if (now > 0 && p > 0 && p > now + Math.min(AFF_EXTRA_MAX_UP_WON, now * 0.03)) return null;
  // 표시가보다 훨씬 싼 제휴 상품은 다른 상품일 가능성이 큽니다(오매칭 차단 — 2026-12-09).
  //  예: '나사 아르테미스 우주 발사(10341)' 106만원 매물에 '42221 나사 로켓' 8만원 상품이 붙던 문제.
  if (now > 0 && p > 0 && p < now * 0.6) return null;
  return affExtraTargetOf(m, it);
}
function affExtraTargetOf(m, it) {
  if (!m) return null;
  const naver = m.n === "nc";
  return {
    url: m.l, mall: m.m || (naver ? "네이버" : "쿠팡"), naver: naver,
    aff: naver ? "naver_connect" : "coupang", total: Number(m.p) || (Number(it && it.now) || 0), affItem: m
  };
}
// 검색어가 matchKeywords와 맞을 때 목록 위에 띄우는 '제휴 최저가' 한 줄.
function kdAffStripHtml(m) {
  if (!m) return "";
  const p = Number(m.p) || 0, o = Number(m.o) || 0;
  const pct = o > p && p > 0 ? Math.round((1 - p / o) * 100) : 0;
  const store = m.n === "nc" ? "네이버 쇼핑 커넥트" : "쿠팡 파트너스";
  const raw = String(m.i || "");
  const src = raw ? optImgUrl(raw) : "";
  const fb = src && /^\/api\/img\?/.test(src) ? raw : "";
  return `<a href="${esc(safeUrl(m.l))}" target="_blank" rel="noopener sponsored"
    data-track-product="${esc(m.t)}" data-track-mall="${esc(m.m || store)}" data-cta="aff_match"
    style="display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:9px 11px;border:1px solid var(--line);border-radius:14px;background:var(--surface);text-decoration:none;color:var(--text);">
    ${src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-pid="affx-${esc(String(m.r || 0))}" data-fb="${esc(fb)}" onerror="kdImgFail(this)" style="width:46px;height:46px;flex:0 0 auto;border-radius:10px;object-fit:cover;background:var(--surface-2);" />` : ""}
    <span style="display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;">
      <span style="font-size:10.5px;font-weight:800;color:var(--accent);">제휴 최저가 · ${esc(store)}</span>
      <span style="font-size:12.5px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.t)}</span>
    </span>
    <span style="display:flex;flex-direction:column;align-items:flex-end;flex:0 0 auto;gap:1px;">
      ${pct > 0 ? `<span style="font-size:10.5px;font-weight:800;color:var(--accent);">${pct}%</span>` : ""}
      <strong style="font-size:13px;">${fmt(p)}</strong>
    </span>
  </a>`;
}
function kdRenderAffStrip(q) {
  const wrap = document.getElementById("affMatchWrap");
  if (!wrap) return;
  const m = q ? affExtraFind(q) : null;
  if (!m) { wrap.hidden = true; wrap.innerHTML = ""; return; }
  // 목록 안에 같은 상품 카드가 이미 있으면(그 카드가 제휴 링크로 연결됩니다) 중복 노출하지 않습니다.
  const dup = (window.__kdFiltered || []).slice(0, 40).some(function (x) { return x && affExtraFind(x.title) === m; });
  if (dup) { wrap.hidden = true; wrap.innerHTML = ""; return; }
  wrap.innerHTML = kdAffStripHtml(m);
  wrap.hidden = false;
}

function connectLinkOf(id) {
  const v = NAVER_CONNECT_LINKS[String(id)];
  if (!v) return "";
  const link = typeof v === "string" ? v : (v.link || v.url || "");
  return /^https?:\/\//i.test(link) ? link : "";
}
// 카드·알림함·상세가 함께 쓰는 '지금 사러 갈 곳' — 네이버 커넥트 > 배송비 포함 최저가 몰 제휘 링크
// 핫딜은 수익화되는 제휴 링크로만 나가야 합니다(2026-12-09 사용자 지시).
// 제휴로 바꿀 수 있는 판매처(쿠팡·링크프라이스 승인 47곳·알리·이베이·아마존·네이버 커넥트)가
// 하나라도 있는 상품인지 빠르게 판단합니다.
function kdHasAffiliateMall(it) {
  try {
    if (!it) return false;
    if (typeof connectLinkOf === "function" && connectLinkOf(it.id)) return true;
    if (typeof affExtraBuyTarget === "function" && affExtraBuyTarget(it)) return true;
    const malls = Array.isArray(it.malls) ? it.malls : [];
    for (const m of malls) {
      const u = String((m && m.url) || "");
      if (!u) continue;
      // 2026-12-12: 네이버 쇼핑 커넥트 단축링크(naver.me)도 수익이 붙는 제휴 출구입니다.
      // (지금까지 몰 이름·호스트로만 판별해서 제휴 핫딜이 '일반 상품'으로 분류됐습니다)
      if (/naver\.me\/|brandconnect\.naver\.com/i.test(u)) return true;
      if (/coupang\.com|lotteon\.com|gmarket\.co\.kr|auction\.co\.kr|11st\.co\.kr|aliexpress|ebay\.com|amazon\.|ssg\.com|hmall\.com|e-himart/i.test(u)) return true;
      const host = lpHostOf(u);
      if (!host) continue;
      if (LP_HOSTS.some(h => lpHostMatch(host, h))) return true;
      if (LP_MERCHANTS.some(mm => mm.hosts.some(h => lpHostMatch(host, h)))) return true;
    }
    // 카드 전문몰은 카드 스토어 제휴 링크로 나갑니다.
    if (it.cat === "card" && it.sourceUrl && /card|tcg|shop/i.test(String(it.sourceUrl))) return true;
  } catch (e) {}
  return false;
}

// ── 제휴 네트워크 분류 (2026-12-10 사용자 지시: 1~2위 네이버 / 3~4위 쿠팡 / 5~6위 링크프라이스) ──
// 상품이 어느 제휴망으로 나가는지 돌려줍니다: 'naver' | 'coupang' | 'lp' | "".
var kdAffNetCache = {};
// 네이버 쇼핑 커넥트 제휴 링크인지 — 커넥트 단축 링크(naver.me)만 실제 수수료가 붙습니다.
// (스마트스토어·브랜드스토어·네이버쇼핑 검색은 수수료 0원이라 제휴 슬롯 대상이 아닙니다.)
function isNaverConnectUrl(url) {
  var host = lpHostOf(url);
  if (!host) return false;
  if (host === "naver.me" || host.endsWith(".naver.me")) return true;
  return /(?:^|[?&])(?:aff|nc)_?(?:id|key)=/i.test(String(url || "")) && /naver\.com/i.test(host);
}
function kdAffNetwork(it) {
  try {
    if (!it) return "";
    var id = String(it.id || "");
    if (kdAffNetCache[id] !== undefined) return kdAffNetCache[id];
    var net = "";
    // 링크(판매처)를 먼저 봅니다 — '오늘의 핫딜' 데이터에는 id가 nc- 여도 실제 링크가
    // 쿠팡 직링크인 상품(예: 레고 42226)이 있어, id 접두사만으로 네이버라고 단정하면 안 됩니다.
    {
      var urls = [];
      try { var bt = dropBuyTarget(it) || {}; if (bt.url) urls.push(String(bt.url)); } catch (eB) {}
      var malls = Array.isArray(it.malls) ? it.malls : [];
      for (var i = 0; i < malls.length; i++) if (malls[i] && malls[i].url) urls.push(String(malls[i].url));
      if (it.url) urls.push(String(it.url));
      for (var u = 0; u < urls.length && !net; u++) {
        var s = urls[u];
        if (/coupang\.com/i.test(s)) { if (!/coupang\.com\/np\/search/i.test(s)) net = "coupang"; }
        // 2026-12-12 4차 QA(수익 누수): 네이버 '쇼핑 커넥트' 제휴만 'naver' 로 인정합니다.
        // 예전에는 smartstore.naver.com · search.shopping.naver.com · brand.naver.com 까지 네이버 제휴로 잡아서
        // 수수료 0원인 일반 스마트스토어(브릭샾 등)가 1~2위 제휴 슬롯을 차지했습니다.
        else if (isNaverConnectUrl(s)) net = "naver";
        else if (/lpweb\.kr|linkprice/i.test(s)) net = "lp";
        else {
          var host = lpHostOf(s);
          if (host && (LP_HOSTS.some(function (h) { return lpHostMatch(host, h); }) ||
              LP_MERCHANTS.some(function (m) { return m.hosts.some(function (h) { return lpHostMatch(host, h); }); }))) net = "lp";
          // 2026-12-12 4차 QA: 애드픽으로 보내는 9개 몰(11번가·SSG·이마트몰·GS샵·예스24·보리보리·이유몰·하이마트·앱스토리)도
          // /go 를 거쳐 커미션 링크로 나가므로 링크프라이스와 같은 '제휴' 슬롯으로 봅니다.
          else if (host && adpickMallOfHost(host)) net = "lp";
        }
      }
    }
    // 제휴 링크가 어디에도 안 잡혔고 판매처 URL 자체가 없을 때만 id 접두사로 보정합니다.
    // (스마트스토어 직링크가 붙은 nc- 상품을 네이버 제휴로 오인하지 않도록)
    if (!net && !urls.length && /^(nc-|aff-)/.test(id)) net = "naver";
    kdAffNetCache[id] = net;
    return net;
  } catch (e) { return ""; }
}
// 기본 인기순 상위 슬롯 보정: 1~2위 네이버, 3~4위 쿠팡, 5~6위 링크프라이스 제휴 상품을 최소 1개씩.
// 이미 그 구간에 있으면 그대로 두고, 없을 때만 가장 앞선 같은 제휴 상품을 그 구간으로 옮깁니다.
function kdApplyAffiliateSlots(list) {
  try {
    if (!Array.isArray(list) || list.length < 3) return list;
    kdAffNetCache = {};   // 렌더링 때마다 판매처 정보가 늘어날 수 있어 새로 계산합니다(한 번의 렌더 안에서만 재사용).
    var slots = [
      { net: "naver", from: 0, to: 1, fallback: ["coupang", "lp"] },
      { net: "coupang", from: 2, to: 3, fallback: ["naver", "lp"] },
      { net: "lp", from: 4, to: 5, fallback: ["coupang", "naver"] }
    ];
    var placed = {};
    function netAt(arr, i) { return kdAffNetwork(arr[i]); }
    for (var s = 0; s < slots.length; s++) {
      var sl = slots[s];
      if (sl.from >= list.length) continue;
      var hi = Math.min(sl.to, list.length - 1);
      var found = false;
      for (var i = sl.from; i <= hi; i++) { if (netAt(list, i) === sl.net) { placed[list[i].id] = 1; found = true; break; } }
      if (found) continue;
      var cand = -1;
      var scan = Math.min(list.length, 400);
      var tryNets = [sl.net].concat(sl.fallback || []);
      for (var n = 0; n < tryNets.length && cand < 0; n++) {
        for (var j = 0; j < scan; j++) {
          if (!list[j] || placed[list[j].id]) continue;
          if (netAt(list, j) !== tryNets[n]) continue;
          cand = j; break;
        }
      }
      if (cand < 0) continue;
      var item = list.splice(cand, 1)[0];
      var target = Math.min(sl.to, list.length);
      list.splice(target, 0, item);
      placed[item.id] = 1;
    }
  } catch (e) {}
  return list;
}

// ── 상단 1~6위 배치 규칙 (2026-12-10 사용자 지시 · IMG_5351) ─────────────────
// ① 기본 인기순 상단 1~6위에는 '검색 →'(실제 판매처 상품 페이지 없이 쿠팡·에누리 검색으로만
//    나가는 폴백) 상품을 두지 않습니다. (예전에는 2위가 '시세 / 검색 →' 폴백으로 남았습니다.)
// ② 남성 홈: 1위는 레고 또는 건담(figure), 2위는 1위와 다른 카테고리.
// ③ 여성 홈: 1·2위는 치이카와·산리오 우선, 둘 다 실제 제휴/판매처 상품.
//   2026-12-18 사용자 지시(IMG_5574): 그중 최소 한 칸은 반드시 치이카와/먼작귀 상품으로.
// ④ 제휴망 슬롯 규칙(1~2위 네이버 / 3~4위 쿠팡 / 5~6위 링크프라이스 최소 1개씩)은 그대로 유지합니다.
var KD_MALE_HEAD_FIG_RE = /건담|건프라|프라모델|gunpla|gundam/i;
var KD_FEM_HEAD_RE = /치이카와|ちいかわ|먼작귀|하치와레|우사기|모몬가|쿠리만쥬|산리오|시나모롤|쿠로미|마이멜로디|헬로키티|포차코|폼폼푸린|한교동|키티/i;
// 치이카와/먼작귀 계열만 잡습니다(위 KD_FEM_HEAD_RE는 산리오·키티까지 포함해 1·2위가 키티·라부부로만 채워졌습니다).
var KD_CHIIKAWA_RE = /치이카와|ちいかわ|먼작귀|하치와레|모몬가|모몽가|쿠리만쥬|chiikawa/i;
function kdMaleHeadItem(it) {
  var c = String((it && it.cat) || "");
  if (c === "lego") return true;
  if (c === "figure" && KD_MALE_HEAD_FIG_RE.test(String((it && it.title) || ""))) return true;
  return false;
}
// 실제로 살 수 있는 판매처 상품 페이지(또는 제휴 링크)가 붙지 않은 '검색 폴백' 상품인지.
// 카드가 그리는 '지금 사러 갈 곳'(dropBuyTarget)이 검색 결과로만 나가면 폴백으로 봅니다 —
// 배치와 화면 표시가 서로 어긋나지 않게 같은 판단을 씁니다.
var KD_SO_CACHE = Object.create(null);
function kdSearchOnlyReset() { KD_SO_CACHE = Object.create(null); }
function kdSearchOnlyCalc(it) {
  if (!it) return true;
  if (it.noSeller) return true;
  // 카드가 그릴 때와 같은 가격(syncItemNow)을 먼저 맞춰야 배치와 CTA가 어긋나지 않습니다.
  try { if (typeof syncItemNow === "function") syncItemNow(it); } catch (eS) {}
  var buy = dropBuyTarget(it) || {};
  var u = String(buy.url || "");
  if (!/^https?:/i.test(u)) return true;
  if (buy.search) return true;
  if (kdIsSearchUrl(u)) return true;
  if (/enuri\.(?:com|info)|danawa\.com/i.test(u)) return true;
  return false;
}
function kdSearchOnlyItem(it) {
  try {
    var id = String((it && it.id) || "");
    if (id && KD_SO_CACHE[id] !== undefined) return KD_SO_CACHE[id];
    var v = kdSearchOnlyCalc(it);
    if (id) KD_SO_CACHE[id] = v;
    return v;
  } catch (e) { return false; }
}
// 상단 1~6위가 규칙을 다 지켰는지(검색 폴백 없음 + 1·2위 규칙). 홈 상단 고정을 잡아도 되는 상태인지 판단합니다.
// 판매처를 확인하지 못한 상품(카드에 '검색'으로 보이는 상태)이 남아 있으면 고정하지 않습니다 —
// 판매처가 확인되면 kdTopHeadRefreshIfNeeded로 한 번 더 그리고, 그때 6위가 모두 실판매처면 고정합니다.
function kdTopBandPinnable(list, isHome) {
  try {
    if (!Array.isArray(list) || list.length < 6) return false;
    for (var i = 0; i < 6; i++) if (kdSearchOnlyItem(list[i])) return false;
    if (isHome && !FEMALE_MODE) {
      if (!kdMaleHeadItem(list[0])) return false;
      if (String((list[0] && list[0].cat) || "") === String((list[1] && list[1].cat) || "")) return false;
      // 2026-12-27 사용자 지시: 1~6위 안에 레고 1 + 건담(건프라) 1 + 피규어 1 각각 포함.
      // 피규어(figure)는 건담 1칸 + 일반 피규어 1칸까지 두 번 나올 수 있고, 나머지 카테고리는 중복 불가.
      var hasLego = false, hasGun = false, hasFig = false, figN = 0;
      var seenCats = Object.create(null);
      for (var j = 0; j < 6; j++) {
        var it = list[j];
        var c = String((it && it.cat) || "");
        var tt = String((it && it.title) || "");
        if (c === "lego" && !kdTopSlotJunk(it)) hasLego = true;
        if (c === "figure") {
          figN += 1;
          if (KD_MALE_HEAD_FIG_RE.test(tt)) hasGun = true; else hasFig = true;
          continue;
        }
        if (c) {
          if (seenCats[c]) return false;
          seenCats[c] = 1;
        }
      }
      if (figN > 2 || !(hasLego && hasGun && hasFig)) return false;
    }
    if (isHome && FEMALE_MODE) {
      if (!KD_CHIIKAWA_RE.test(String((list[0] && list[0].title) || ""))) return false;
      if (!KD_FEM_HEAD_RE.test(String((list[1] && list[1].title) || ""))) return false;
    }
    return true;
  } catch (e) { return false; }
}
// 상단 1~6위를 규칙에 맞게 다시 세우고, 나머지는 원래 순위를 그대로 이어 붙입니다(상품이 사라지지 않음).
//
// ── 2026-12-12 4차 QA: 1~6위 제휴 슬롯은 '잘 나가는 주력 상품'만 ─────────────────
// 사용자 지적: '레고' 인기순 1등이 브릭샾 미니피규어 단품(8096 클론파일럿, 30,000원)이었다.
// 그래서 상단 슬롯에서는 ① 단품·부속품·키링/스티커 같은 잡화 ② 단품/커스텀 셀러(브릭샾 등) 상품
// ③ 정식 세트번호가 없는 레고 낱개 ④ 만원 미만 초저가를 빼고 고릅니다.
// (미니피규어 소분류를 직접 눌렀을 때는 단품이 정상 상품이므로 거르지 않습니다.)
var KD_TOPJUNK_RE = /미니피규어|미니피겨|minifigure|피규어\s*단품|단품|낱개|부품|부속|키링|키홀더|키캡|스티커|슬리브|탑로더|아크릴|클리어\s*파일|발매트|설명서|데칼|디스플레이|진열|거치대|보관함|보호필름|마그넷|뱃지|엽서|홀더/i;
var KD_SINGLE_SELLER_RE = /브릭샾|브릭샵|브릭위즈|브릭몰|미니피규어\s*샵|피규어샵|커스텀|brick\s*shop/i;
var KD_SETNO_RE = /\b[1-8]\d{4}\b/;
// 2026-12-12 4차 QA(사용자 승인): 홈 첫 화면 상단은 레고·피규어·건담·게임·그래픽카드·모니터·게이밍 기어 위주로.
// 램·파워·메인보드·쿨러·CPU·케이스 같은 '단품 조립 부품'은 홈 1~10위에서 밀어냅니다.
// (전자·PC 카테고리나 램/메인보드 같은 소분류를 직접 누르면 그때는 그대로 상단에 나옵니다.)
var KD_PC_PART_RE = /(?:^|[^가-힣])(?:그래픽카드|지포스|geforce|라데온|radeon|rtx\s?\d{4}|rx\s?\d{4}|ddr[45]|d램|램|메모리|파워|정격|psu|메인보드|마더보드|b650|b760|b850|b860|z790|z890|x670|x870|a620|h610|쿨러|수랭|aio|cpu|라이젠|ryzen|인텔|코어\s*i[3579]|케이스|ssd|nvme|hdd|하드\s*디스크)(?:[^가-힣]|$)/i;
function kdHomeCatNow() {
  var c = String(activeCat || "");
  return c === "hot" || c === "all";
}
function kdIsPcPartItem(it) {
  try {
    var t = String((it && it.title) || "");
    if (!t) return false;
    if (/모니터|마우스|키보드|헤드셋|헤드폰|스피커|사운드바|노트북|태블릿|이어폰|마우스패드|장패드|웹캠|마이크/i.test(t)) return false;
    return KD_PC_PART_RE.test(t);
  } catch (e) { return false; }
}
// 홈 1~10위에서 PC 조립 단품(글카·램·CPU·보드·파워·쿨러·케이스·SSD)을 뒤로 내립니다.
// 같은 줄에서 두 번 부릅니다(정렬 직후 / 중복·상단 정리 직후) — 중복 제거로 순서가 다시 당겨지기 때문입니다.
function kdDemotePcParts(list, topN) {
  try {
    if (!Array.isArray(list) || list.length <= (topN || 10)) return list;
    if (!(activeCat === "hot" || activeCat === "all")) return list;
    var N = Math.min(topN || 10, list.length);
    for (var pi = 0; pi < N; pi++) {
      if (!list[pi] || !kdIsPcPartItem(list[pi])) continue;
      for (var pj = N; pj < Math.min(pi + 121, list.length); pj++) {
        if (!list[pj] || kdIsPcPartItem(list[pj])) continue;
        var tmp = list[pi]; list[pi] = list[pj]; list[pj] = tmp;
        break;
      }
    }
  } catch (e) {}
  return list;
}
function kdTopSlotJunk(it) {
  try {
    if (!it) return true;
    var t = String(it.title || "");
    var sub = String(activeSub || "");
    // 단품·미니피규어를 보려고 그 소분류를 직접 고른 화면에서는 거르지 않습니다.
    if (sub && /미니피규어|단품|부품|낱개/.test(sub)) return false;
    if (!t.trim()) return true;
    if (KD_TOPJUNK_RE.test(t)) return true;
    var mall = String(itemMallName(it) || "");
    if (KD_SINGLE_SELLER_RE.test(mall) || KD_SINGLE_SELLER_RE.test(t)) return true;
    var now = Number(it.now) || 0;
    if (now > 0 && now < 10000) return true;
    // 레고는 정식 박스 세트(75xxx·42xxx·10xxx …)만 상단에 올립니다. 세트번호가 없으면 낱개·부품입니다.
    var cat = String(it.cat || activeCat || "");
    if (cat === "lego" && !KD_SETNO_RE.test(t)) return true;
    // 홈 상단: 조립 단품 부품은 소분류를 직접 고른 게 아니면 뒤로 보냅니다.
    if (kdHomeCatNow() && !(sub && /램|메모리|파워|메인보드|쿨러|CPU|케이스|SSD/i.test(sub)) && kdIsPcPartItem(it)) return true;
    return false;
  } catch (e) { return false; }
}
// 2026-12-27 사용자 지시: 남성 홈 인기순 1~6위 안에 레고 1 + 건담(건프라) 1 + 피규어 1을 각각 넣으면서
// 기존 제휴 슬롯 규칙(1~2위 네이버 1 · 3~4위 쿠팡 1 · 5~6위 링크프라이스·애드픽 1)을 함께 지킵니다.
// 나머지 3칸은 가능한 한 제휴망이 없는 순수 인기 상품을 먼저 씁니다.
function kdHomeTopCatOk(items) {
  var seen = Object.create(null);
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (!it) continue;
    var c = String(it.cat || "");
    if (!c) continue;
    var isG = c === "figure" && KD_MALE_HEAD_FIG_RE.test(String(it.title || ""));
    var key = c === "figure" ? (isG ? "figure:gun" : "figure:fig") : c;
    if (seen[key]) return false;
    seen[key] = 1;
  }
  return true;
}
function kdPlanMaleHomeTop6(list) {
  try {
    if (!Array.isArray(list) || list.length < 12) return null;
    var SCAN = Math.min(list.length, 200);
    var pool = [];
    for (var i = 0; i < SCAN; i++) {
      var it = list[i];
      if (!it || !it.id) continue;
      if (kdSearchOnlyItem(it)) continue;
      if (kdTopSlotJunk(it)) continue;
      pool.push(it);
    }
    if (pool.length < 9) return null;
    function tOf(x) { return String((x && x.title) || ""); }
    function cOf(x) { return String((x && x.cat) || ""); }
    var idxOf = new Map();
    pool.forEach(function (x, k) { idxOf.set(x, k); });
    var isGun = function (x) { return cOf(x) === "figure" && KD_MALE_HEAD_FIG_RE.test(tOf(x)); };
    var isFig = function (x) { return cOf(x) === "figure" && !KD_MALE_HEAD_FIG_RE.test(tOf(x)); };
    var isLgo = function (x) { return cOf(x) === "lego"; };
    var legos = pool.filter(isLgo).slice(0, 4);
    var guns = pool.filter(isGun).slice(0, 4);
    var figs = pool.filter(isFig).slice(0, 4);
    if (!legos.length || !guns.length || !figs.length) return null;
    var pairNets = ["naver", "coupang", "lp"];
    var affCand = {};
    pairNets.forEach(function (n) { affCand[n] = pool.filter(function (x) { return kdAffNetwork(x) === n; }).slice(0, 10); });
    var pureCand = pool.filter(function (x) { return kdAffNetwork(x) === ""; }).slice(0, 30);
    var anyCand = pool.slice(0, 40);
    var best = null, bestScore = Infinity;
    var triples = [];
    for (var a = 0; a < 6; a++) for (var b = 0; b < 6; b++) for (var c = 0; c < 6; c++) {
      if (a !== b && b !== c && a !== c) triples.push([a, b, c]);
    }
    for (var li = 0; li < legos.length; li++) {
      for (var gi = 0; gi < guns.length; gi++) {
        for (var fi = 0; fi < figs.length; fi++) {
          var spec = [legos[li], guns[gi], figs[fi]];
          for (var ti = 0; ti < triples.length; ti++) {
            var tr = triples[ti];
            // 1번 자리(0)는 레고 또는 건담만 — 필수 3종이 0번에 오지 않으면 건너뜁니다.
            if (tr[0] !== 0 && tr[1] !== 0) continue;
            var filled = [null, null, null, null, null, null];
            filled[tr[0]] = spec[0]; filled[tr[1]] = spec[1]; filled[tr[2]] = spec[2];
            var usedIds = Object.create(null);
            usedIds[spec[0].id] = 1; usedIds[spec[1].id] = 1; usedIds[spec[2].id] = 1;
            var okAll = true, affExtraN = 0;
            for (var p = 0; p < 3 && okAll; p++) {
              var s0 = p * 2, s1 = p * 2 + 1;
              var needNet = pairNets[p];
              var covered = (filled[s0] && kdAffNetwork(filled[s0]) === needNet) || (filled[s1] && kdAffNetwork(filled[s1]) === needNet);
              var free = [];
              if (!filled[s0]) free.push(s0);
              if (!filled[s1]) free.push(s1);
              if (!covered) {
                if (!free.length) { okAll = false; break; }
                var aff = null;
                for (var k = 0; k < affCand[needNet].length; k++) {
                  var ca = affCand[needNet][k];
                  if (usedIds[ca.id]) continue;
                  var t1 = filled.slice(); t1[free[0]] = ca;
                  if (!kdHomeTopCatOk(t1.filter(Boolean))) continue;
                  aff = ca; break;
                }
                if (!aff) { okAll = false; break; }
                filled[free[0]] = aff; usedIds[aff.id] = 1; free.shift();
              }
              for (var fz = 0; fz < free.length; fz++) {
                var pick = null, pickExtra = 0;
                var listsTry = [pureCand, anyCand];
                for (var lt = 0; lt < listsTry.length && !pick; lt++) {
                  for (var m = 0; m < listsTry[lt].length; m++) {
                    var cc = listsTry[lt][m];
                    if (usedIds[cc.id]) continue;
                    var t2 = filled.slice(); t2[free[fz]] = cc;
                    if (!kdHomeTopCatOk(t2.filter(Boolean))) continue;
                    pick = cc; pickExtra = (lt === 1 && kdAffNetwork(cc)) ? 6 : 0; break;
                  }
                }
                if (!pick) { okAll = false; break; }
                filled[free[fz]] = pick; usedIds[pick.id] = 1; affExtraN += pickExtra;
              }
            }
            if (!okAll) continue;
            if (filled.some(function (x) { return !x; })) continue;
            // 1위는 레고/건담, 1·2위 카테고리 다름
            if (!kdMaleHeadItem(filled[0])) continue;
            if (cOf(filled[0]) === cOf(filled[1])) continue;
            if (!kdHomeTopCatOk(filled)) continue;
            var score = affExtraN;
            for (var s = 0; s < 6; s++) score += (idxOf.has(filled[s]) ? idxOf.get(filled[s]) : 80) * (6 - s);
            if (score < bestScore) { bestScore = score; best = filled; }
          }
        }
      }
    }
    return best;
  } catch (e) { return null; }
}
function kdShapeHomeTop(list, isHome) {
  try {
    if (!Array.isArray(list) || list.length < 8) return list;
    kdAffNetCache = {};
    kdSearchOnlyReset();
    var SCAN = Math.min(list.length, 200);
    var NEAR = 12;
    var used = Object.create(null);
    var fem = !!FEMALE_MODE;
    // 2026-12-27 사용자 지시: 남성 홈 1~6위 = 레고 1 + 건담(건프라) 1 + 피규어 1 + 제휴 슬롯(1~2 네이버 · 3~4 쿠팡 · 5~6 링크프라이스/애드픽).
    if (isHome && !fem) {
      var plannedTop = kdPlanMaleHomeTop6(list);
      if (plannedTop && plannedTop.length === 6) {
        var pset = Object.create(null);
        for (var pi2 = 0; pi2 < 6; pi2++) pset[plannedTop[pi2].id] = 1;
        var pRest = [];
        for (var ri2 = 0; ri2 < list.length; ri2++) {
          var rx = list[ri2];
          if (rx && !pset[rx.id]) pRest.push(rx);
        }
        return plannedTop.concat(pRest);
      }
    }
    function catOf(it) { return String((it && it.cat) || ""); }
    function titleOf(it) { return String((it && it.title) || ""); }
    function netOf(it) { return kdAffNetwork(it); }
    function ok(it) { return !!it && !!it.id && !used[it.id] && !kdSearchOnlyItem(it); }
    function takeIn(pred, hi, allowJunk) {
      var end = Math.min(SCAN, hi || SCAN);
      for (var i = 0; i < end; i++) {
        var it = list[i];
        if (!ok(it)) continue;
        if (!allowJunk && kdTopSlotJunk(it)) continue;
        if (pred && !pred(it)) continue;
        used[it.id] = 1;
        return it;
      }
      return null;
    }
    // 상단 슬롯은 '단품·부속품·초저가 잡화'를 먼저 피하고, 그런 상품밖에 없을 때만 허용합니다.
    function takeInTop(pred, hi) { return takeIn(pred, hi, false) || takeIn(pred, hi, true); }
    // 제휴망 우선순위대로: 가까운 순위에서 먼저 찾고, 없으면 목록 전체에서 찾습니다.
    function takeNet(nets, pred, hi, allowJunk) {
      var near = hi || NEAR;
      for (var n = 0; n < nets.length; n++) {
        var r = takeIn(function (it) { return netOf(it) === nets[n] && (!pred || pred(it)); }, near, allowJunk);
        if (r) return r;
      }
      for (var m = 0; m < nets.length; m++) {
        var r2 = takeIn(function (it) { return netOf(it) === nets[m] && (!pred || pred(it)); }, SCAN, allowJunk);
        if (r2) return r2;
      }
      return null;
    }
    function takeNetTop(nets, pred) {
      return takeNet(nets, pred, NEAR, false) || takeNet(nets, pred, SCAN, false) || takeNet(nets, pred, SCAN, true);
    }
    function takeAny() { return takeInTop(null, NEAR) || takeInTop(null, SCAN); }
    // ── 치이카와/먼작귀 1칸 (2026-12-18 사용자 지시 · IMG_5574) ─────────────────
    // 여성 홈 1·2위 중 최소 한 칸은 치이카와 상품으로 채웁니다. 지금 치이카와 상품 120건 중 119건이
    // 쿠팡 '검색 →' 폴백(실제 판매처 페이지 없음)이라 1~6위에 올릴 수 없어서, 실사진 + 실판매처 제휴
    // 링크가 붙은 상품만 씁니다. 치이카와 굿즈는 키링·만원 미만 상품도 그 자체가 상품이라 여기서만 허용합니다.
    var railTopIds = Object.create(null);
    try {
      if (fem && typeof FEM_HOT_AFFILIATE !== "undefined" && Array.isArray(FEM_HOT_AFFILIATE)) {
        var railN = Math.max(5, Number(typeof TODAY_DROPS_LIMIT === "number" ? TODAY_DROPS_LIMIT : 5) || 5);
        for (var ri = 0; ri < Math.min(railN, FEM_HOT_AFFILIATE.length); ri++) {
          var rd = FEM_HOT_AFFILIATE[ri];
          // '오늘의 핫딜' 줄에 이미 보이는 상품은 그리드 1·2위에 한 번 더 올리지 않습니다(같은 카드가 두 번 보임).
          if (rd && rd.id) railTopIds[String(rd.id)] = 1;
        }
      }
    } catch (eRail) {}
    function isChiikawa(it) { return !!it && KD_CHIIKAWA_RE.test(titleOf(it)); }
    function chiikawaSane(it) {
      if (!ok(it) || !hasRealImage(it)) return false;
      var n = Number(it.now) || 0;
      return n >= 1000 && n <= 300000;
    }
    function takeChiikawa() {
      // ① 여성 제휴 상품(FEM_HOT_AFFILIATE) 중 치이카와 — 링크·가격·리뷰를 확인해 넣은 상품이라 먼저 봅니다.
      //    ('오늘의 핫딜' TOP5에 이미 보이는 상품은 빼고, 리뷰가 가장 많은 것을 골라요.)
      var best = null, bestRev = -1;
      try {
        var pool = (fem && typeof FEM_HOT_AFFILIATE !== "undefined" && Array.isArray(FEM_HOT_AFFILIATE)) ? FEM_HOT_AFFILIATE : [];
        for (var pi = 0; pi < pool.length; pi++) {
          var d = pool[pi];
          if (!d || !d.id || railTopIds[String(d.id)] || !isChiikawa(d)) continue;
          var rev = Number(d.reviews) || 0;
          if (best && rev <= bestRev) continue;
          for (var li2 = 0; li2 < list.length; li2++) {
            var cand = list[li2];
            if (!cand || String(cand.id) !== String(d.id)) continue;
            if (chiikawaSane(cand)) { best = cand; bestRev = rev; }
            break;
          }
        }
      } catch (eP) {}
      if (best) return best;
      // ② 제휴 목록 밖이라도 실판매처 링크 + 실사진이 붙은 치이카와가 있으면 씁니다(검색 폴백은 제외).
      try {
        var okChi = function (it) { return isChiikawa(it) && chiikawaSane(it) && !!netOf(it); };
        return takeIn(okChi, NEAR, true) || takeIn(okChi, SCAN, true);
      } catch (eChi) { return null; }
    }
    // 제휴 슬롯(1~2 네이버 / 3~4 쿠팡 / 5~6 링크프라이스·애드픽)에는 수수료가 붙는 상품만 넣습니다.
    var ALL_AFF = ["naver", "coupang", "lp"];
    function takeAnyAff() { return takeNetTop(ALL_AFF) || takeAny(); }
    var head = [];
    var catCount = Object.create(null);
    function markPick(it) {
      if (!it) return null;
      head.push(it);
      var c = catOf(it);
      if (c) catCount[c] = (catCount[c] || 0) + 1;
      return it;
    }
    function freshCat(it) {
      var c = catOf(it);
      return !c || !catCount[c];
    }
    function takeAnyAffFresh(pred) {
      var fPred = function (it) { return freshCat(it) && (!pred || pred(it)); };
      var r = takeNetTop(ALL_AFF, fPred) || takeInTop(fPred, NEAR) || takeInTop(fPred, SCAN);
      if (r) return r;
      var lastC = head.length ? catOf(head[head.length - 1]) : "";
      var noConsec = function (it) { return (!lastC || catOf(it) !== lastC) && (!pred || pred(it)); };
      return takeNetTop(ALL_AFF, noConsec) || takeInTop(noConsec, NEAR) || takeInTop(noConsec, SCAN) || takeAnyAff();
    }
    var isLegoBox = function (it) { return catOf(it) === "lego" && !kdTopSlotJunk(it); };
    var hasLegoBox = false;
    if (isHome && !fem) {
      for (var li = 0; li < SCAN; li++) {
        var lx = list[li];
        if (ok(lx) && isLegoBox(lx)) { hasLegoBox = true; break; }
      }
    }
    // 1위 — 남성 홈은 건담/프라모델(레고 박스가 따로 있으면 레고는 3~4위에 배치), 여성 홈은 치이카와·산리오, 카테고리 탭은 원래 1위 상품.
    var p1 = null;
    if (isHome && !fem) {
      var isGunplaHead = function (it) { return catOf(it) === "figure" && kdMaleHeadItem(it); };
      if (hasLegoBox) p1 = takeInTop(isGunplaHead, NEAR) || takeInTop(isGunplaHead, SCAN);
      if (!p1) p1 = takeInTop(kdMaleHeadItem, NEAR) || takeInTop(kdMaleHeadItem, SCAN);
    } else if (isHome && fem) {
      // 2026-12-27 사용자 지시: 여성 홈 인기순 1위 = 치이카와 고정, 2위 = 산리오 고정.
      p1 = takeChiikawa() || takeInTop(isChiikawa, NEAR) || takeInTop(isChiikawa, SCAN)
        || takeInTop(function (it) { return KD_FEM_HEAD_RE.test(titleOf(it)); }, NEAR)
        || takeInTop(function (it) { return KD_FEM_HEAD_RE.test(titleOf(it)); }, SCAN)
        || takeInTop(function (it) { return typeof FEM_FEATURED_RE === "object" && FEM_FEATURED_RE.test(titleOf(it)); }, NEAR);
      if (p1 && p1.id) used[p1.id] = 1;
    }
    if (!p1) p1 = takeAnyAff();
    markPick(p1);
    // 2위 — 남성 홈은 1위와 다른 카테고리(레고는 3~4위용으로 비워둠), 여성 홈은 치이카와·산리오.
    var p2 = null;
    if (p1) {
      if (isHome && fem) {
        var isSanrioHead = function (it) {
          var tt = titleOf(it);
          if (/라부부|labubu/i.test(tt)) return false;
          return /산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|폼폼푸린|한교동|키티/i.test(tt) && !KD_CHIIKAWA_RE.test(tt);
        };
        // 1위가 치이카와가 아니면 2위를 치이카와/먼작귀로 채웁니다(1·2위 중 한 칸은 치이카와).
        if (!isChiikawa(p1)) p2 = takeChiikawa();
        // 2026-12-27: 2위는 산리오(치이카와 제외) 고정. 목록이 커서(500+) 상위 200개 밖에 있을 수 있어 전체를 훑습니다.
        if (!p2) p2 = takeInTop(isSanrioHead, NEAR) || takeInTop(isSanrioHead, SCAN);
        if (!p2) {
          var sanAllowJunk = [false, true];
          for (var sp = 0; sp < sanAllowJunk.length && !p2; sp++) {
            for (var si = 0; si < list.length; si++) {
              var sx = list[si];
              if (!sx || !sx.id || used[sx.id] || kdSearchOnlyItem(sx)) continue;
              if (!sanAllowJunk[sp] && kdTopSlotJunk(sx)) continue;
              if (!isSanrioHead(sx)) continue;
              used[sx.id] = 1; p2 = sx; break;
            }
          }
        }
        if (!p2) {
          p2 = takeNetTop(["naver"], function (it) { return KD_FEM_HEAD_RE.test(titleOf(it)); })
            || takeInTop(function (it) { return KD_FEM_HEAD_RE.test(titleOf(it)); }, NEAR)
            || takeInTop(function (it) { return KD_FEM_HEAD_RE.test(titleOf(it)); }, SCAN);
          if (!p2 && netOf(p1) !== "naver") p2 = takeNetTop(ALL_AFF);
        }
      } else if (isHome) {
        var p2Pred = function (it) { return freshCat(it) && (!hasLegoBox || catOf(it) !== "lego"); };
        if (netOf(p1) === "naver") p2 = takeNetTop(ALL_AFF, p2Pred) || takeInTop(p2Pred, NEAR) || takeInTop(p2Pred, SCAN);
        else p2 = takeNetTop(["naver"], p2Pred) || takeNetTop(ALL_AFF, p2Pred) || takeInTop(p2Pred, NEAR) || takeInTop(p2Pred, SCAN);
        if (!p2) p2 = takeAnyAffFresh();
      } else {
        if (netOf(p1) === "naver") p2 = takeAnyAff();
        else p2 = takeNetTop(["naver", "coupang", "lp"]);
      }
      if (!p2) p2 = isHome ? takeAnyAffFresh() : takeAnyAff();
      markPick(p2);
    }
    // 3~4위 — 쿠팡 우선 + 남성 홈은 3~4위 안에 정품 레고 박스 세트 1개 필수, 1~6위 카테고리 중복 금지.
    var p3 = null;
    var p4 = null;
    if (isHome && !fem) {
      p3 = takeNetTop(["coupang"], function (it) { return freshCat(it); })
        || takeAnyAffFresh(function (it) { return !hasLegoBox || catOf(it) !== "lego"; });
      markPick(p3);
      if (p3 && catOf(p3) === "lego") {
        p4 = (netOf(p3) === "coupang" ? null : takeNetTop(["coupang"], freshCat)) || takeAnyAffFresh();
      } else {
        p4 = takeNetTop(["coupang", "lp", "naver"], function (it) { return freshCat(it) && isLegoBox(it); })
          || takeIn(function (it) { return freshCat(it) && isLegoBox(it); }, SCAN, false)
          || takeNetTop(["coupang", "lp", "naver"], isLegoBox)
          || takeIn(isLegoBox, SCAN, false)
          || takeAnyAffFresh();
      }
      markPick(p4);
      // 5~6위 — 링크프라이스·애드픽 우선 + 이미 나온 카테고리(PC·모니터암 등) 중복 금지.
      var p5 = takeNetTop(["lp"], freshCat) || takeAnyAffFresh();
      markPick(p5);
      var p6 = (p5 && netOf(p5) === "lp") ? takeAnyAffFresh() : (takeNetTop(["lp", "coupang", "naver"], freshCat) || takeAnyAffFresh());
      markPick(p6);
    } else {
      p3 = takeNetTop(["coupang"]) || takeAnyAff();
      markPick(p3);
      p4 = (p3 && netOf(p3) === "coupang") ? takeAnyAff() : (takeNetTop(["coupang", "naver", "lp"]) || takeAnyAff());
      markPick(p4);
      // 5~6위 — 링크프라이스·애드픽 1개(없으면 쿠팡·네이버).
      var p5b = takeNetTop(["lp"]) || takeAnyAff();
      markPick(p5b);
      var p6b = (p5b && netOf(p5b) === "lp") ? takeAnyAff() : (takeNetTop(["lp", "coupang", "naver"]) || takeAnyAff());
      markPick(p6b);
    }
    if (!head.length) return list;
    var rest = [];
    for (var i = 0; i < list.length; i++) { if (list[i] && !used[list[i].id]) rest.push(list[i]); }
    return head.concat(rest);
  } catch (e) { return list; }
}
// '오늘의 핫딜' 줄에만 있던 네이버 쇼핑 커넥트 제휴 상품을 일반 피드 풀에도 넣습니다(중복 id 제외).
function kdAffiliateDropItems() {
  var out = [];
  try {
    var list = (FEMALE_MODE && typeof FEM_HOT_AFFILIATE !== "undefined" && FEM_HOT_AFFILIATE.length)
      ? FEM_HOT_AFFILIATE
      : (typeof NAVER_CONNECT_DROPS !== "undefined" ? NAVER_CONNECT_DROPS : []);
    for (var i = 0; i < list.length; i++) {
      var ad = list[i];
      if (!ad || !ad.id || !ad.title || !(Number(ad.now) > 0)) continue;
      // 2027-01-02 버그2: /api/detail 로 확인한 실제 판매처 목록(__kdV)이 있으면 그 최저 총액·최저 몰을 씁니다.
      var av = (typeof kdAffVGet === "function") ? kdAffVGet(ad) : null;
      var aNow = av ? av.total : Number(ad.now);
      var aMall = av ? av.mall : (ad.mall || "네이버");
      var aUrl = av ? av.url : ad.link;
      out.push({
        id: ad.id, cat: ad.cat, sub: "",
        catLabel: "제휴 · " + aMall,
        title: ad.title, now: aNow, orig: Number(ad.orig) || Number(ad.now),
        low: av ? Math.min(av.low, aNow) : Number(ad.now), high: Math.max(Number(ad.orig) || Number(ad.now), aNow), avg: av ? Math.round((Math.min(av.low, aNow) + Math.max(Number(ad.orig) || aNow, aNow)) / 2) : (Number(ad.orig) || Number(ad.now)),
        hot: false, badges: [],
        thumbUrl: ad.thumb || "", release: aMall, summary: av ? ("제휴 · " + aMall) : "네이버 쇼핑 커넥트 제휴 상품",
        specs: [["판매처", aMall], ["가격", fmt(aNow) + "원"]],
        malls: av ? av.malls : [{ name: ad.mall || "네이버", price: Number(ad.now), url: ad.link, delivery: "무료배송" }],
        url: aUrl, source: aMall, affDrop: !av, affVerified: !!av,
        reviews: Number(ad.reviews) > 0 ? Number(ad.reviews) : undefined
      });
    }
  } catch (e) {}
  return out;
}
function kdMergeAffiliateDrops(arr, cat, sub, sub3) {
  try {
    if (!Array.isArray(arr)) return arr;
    var have = {};
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id) have[String(arr[i].id)] = 1;
    var drops = kdAffiliateDropItems();
    for (var j = 0; j < drops.length; j++) {
      var it = drops[j];
      if (have[it.id]) continue;
      // 2026-12-12: 여성 모드의 '피규어/인형' 탭은 cat=figure 이고, 인형 상품은 cat=doll 로 들어옵니다(칩은 하나로 합쳐짐).
      var catOk = String(it.cat) === String(cat);
      if (!catOk && FEMALE_MODE && String(cat) === "figure" && String(it.cat) === "doll") catOk = true;
      if (cat !== "hot" && cat !== "all" && !catOk) continue;
      if (!hasRealImage(it)) continue;
      // 2026-12-12 3차 QA(버그 1): 예산 필터를 켠 상태에서는 제휴 상품도 같은 예산 기준을 지킵니다.
      // (필터·정렬이 끝난 뒤 병합돼 5만↓ 화면에 49만원 SSD·15만원 마우스가 남던 문제)
      var dNow = Number(it.now) || 0;
      if (activeMaxBudget > 0 && (!dNow || dNow > activeMaxBudget)) continue;
      if (activeMinBudget > 0 && dNow < activeMinBudget) continue;
      if (sub && sub !== "전체") {
        var okSub = false;
        try { okSub = matchesSub(it, cat, sub, sub3); } catch (eS) { okSub = false; }
        // 2026-12-12 2차 QA: 제목에 하위 분류 낱말이 들어 있다는 이유만으로 넣던 예외를 없앴습니다.
        // ("마우스피트"가 '마우스' 칩에 들어오던 경로)
        if (okSub) {
          try { if (subTitleEvidence(cat, sub, sub3, String(it.title || "")) === false) okSub = false; } catch (eS2) {}
        }
        if (!okSub) continue;
      }
      arr.push(it); have[it.id] = 1;
    }
  } catch (e) {}
  return arr;
}

// 핫딜은 '진짜 핫딜'만 — 제휴가 붙고 실제 할인이 있는 상품(2026-12-09 사용자 지시).
// 1순위 네이버·쿠팡, 2순위 링크프라이스(47곳)·알리·이베이 등 다른 제휴몰.
function kdNaverCoupangDeal(it) {
  try {
    if (!it) return false;
    if (typeof connectLinkOf === "function" && connectLinkOf(it.id)) return true;
    const malls = Array.isArray(it.malls) ? it.malls : [];
    for (const m of malls) {
      const u = String((m && m.url) || "");
      const nm = String((m && m.name) || "");
      if (/coupang\.com/i.test(u) || /쿠팡/i.test(nm)) return true;
      // 2026-12-12: 네이버 쇼핑 커넥트(naver.me)는 네이버 1순위 제휴로 칩니다(카테고리 핫딜 1~2위 노출).
      if (/naver\.me\/|brandconnect\.naver\.com/i.test(u)) return true;
      if (/search\.shopping\.naver\.com|brand\.naver\.com|smartstore\.naver\.com/i.test(u) && /네이버/i.test(nm)) return true;
    }
    if (/쿠팡|네이버/.test(String(it.source || "") + "|" + String(it.catLabel || ""))) return true;
  } catch (e) {}
  return false;
}
function kdRealDeal(it) {
  try {
    if (!it || !(Number(it.now) > 0)) return false;
    if (isBagaziCard(it) || isFakeCheapCardBox(it)) return false;
    if (/품절|sold[\s_-]*out/i.test(String(it.title || ""))) return false;
    if (isBrokenTitle(it.title)) return false;
    return discountInfo(it).pct >= 5;
  } catch (e) { return false; }
}
// 3 = 네이버·쿠팡 제휴 진짜 핫딜, 2 = 다른 제휴몰 진짜 핫딜, 0 = 핫딜 자격 없음
function kdDealRank(it) {
  if (!kdHasAffiliateMall(it) || !kdRealDeal(it)) return 0;
  return kdNaverCoupangDeal(it) ? 3 : 2;
}

// 레고 탭 상단 줄은 정품 레고 박스 세트만 — 테이블·책상·호환 블록은 세트가 아닙니다(2026-12-12 4차 QA).
function kdLegoTableNoise(t) {
  return /테이블|책상|블록놀이|호환|원목|수납장|진열장|매트|거치대/i.test(String(t || ""));
}
// 정품 레고 세트를 앞에, 그중에서도 쿠팡·링크프라이스·애드픽 '상품 페이지'로 바로 갈 수 있는 상품을 더 앞에.
function kdLegoRailRank(it) {
  const t = String((it && it.title) || "");
  if (!/레고|lego/i.test(t)) return 0;
  if (kdLegoTableNoise(t)) return 0;
  let bu = "";
  try { bu = String((dropBuyTarget(it) || {}).url || ""); } catch (eL) { bu = ""; }
  const searchExit = !bu || kdIsSearchUrl(bu) || /enuri\.com/i.test(bu);
  if (!searchExit) return 3;                                   // 확인된 판매처 상품 페이지(제휴)
  try { if (kdHasAffiliateMall(it)) return 2; } catch (eL2) {}
  return 1;
}

function dropBuyTarget(it) {
  const item = it || {};
  // '오늘의 핫딜' 고정 제휴 카드는 발급받은 제휴 링크가 정답입니다.
  // (자동 매칭이 같은 이름의 다른 상품을 잡아 다른 몰로 보내던 문제 — 2026-12-10)
  if (item.affDrop && !item.affVerified && Array.isArray(item.malls) && item.malls[0] && item.malls[0].url) {
    const m0 = item.malls[0];
    return { url: m0.url, mall: m0.name || "네이버", naver: /naver\.me|naver\.com/i.test(String(m0.url)), total: Number(item.now) || 0 };
  }
  const naver = connectLinkOf(item.id);
  if (naver) return { url: naver, mall: "네이버", naver: true, total: Number(item.now) || 0 };
  const malls = Array.isArray(item.malls) ? item.malls.filter(m => m && m.url && Number(m.price) > 0 && !kdIsSearchUrl(m.url) && !/enuri\.com|enuri\.info|danawa\.com/i.test(String(m.url))) : [];
  const rawBest = malls.length ? mallSortByTotal(malls)[0] : null;
  // 판매처 URL도 제휴 래퍼를 거쳐 내보냅니다(제휴가 붙는 몰이면 lpweb 링크로).
  const best = rawBest ? Object.assign({}, rawBest, { url: toAffiliateUrl(rawBest.name, rawBest.url) }) : null;
  const bestTotal = best ? (Number(best.price) || 0) + mallFee(best.delivery, best.name) : 0;
  // 33종 제휴 상품(work_aff_extra.json): 몰별 최저가가 확인됐는데 제휴 카드가 더 비싸면
  // '최저가 바로 사러가기'가 다른 몰(쿠팡 등)로 가로채지 않게 실제 최저가 몰로 보냅니다(2026-12-22 QA).
  const affx = affExtraBuyTarget(item);
  if (affx && (!best || (Number(affx.total) || 0) <= bestTotal)) return affx;
  const t = cardBuyTarget(item);
  return {
    url: t && t.url ? t.url : ((best && best.url) || toAffiliateUrl("", item.url || "")),
    mall: (t && t.name) || (best && best.name) || "",
    naver: false,
    // 판매처 상품 페이지 없이 쿠팡 검색으로만 나가는 경우 — 화면 문구를 '검색'으로 바꿉니다.
    search: !!(t && t.search),
    total: best ? bestTotal : (Number(item.now) || 0)
  };
}

// 오늘 가격 빠진 상품 선정: 할인폭 + 가격대 + 카테고리 가중으로 점수를 매기고,
// 3~10만원대 꿀딜(레고·키보드·마우스·카드·피규어)이 최소 3개까지는 섞이게 한다.
const TOPDROP_MID_CATS = { lego: 1, figure: 1, card: 1, pc: 1 };
function todayDropScore(it) {
  const now = Number(it.now) || 0;
  const pct = discountInfo(it).pct;
  let s = Math.min(pct, 60) * 1.5;
  s += priceBandBonus(now);
  if (TOPDROP_MID_CATS[it.cat]) s += 8;
  if (it.hot) s += 6;
  // 제휴 링크로 나갈 수 있는 상품을 먼저 — 모든 핫딜은 제휴 (2026-12-09 사용자 지시).
  if (kdHasAffiliateMall(it)) s += 34;
  if (kdDealRank(it) >= 3) s += 26;   // 네이버·쿠팡 1순위
  // 2026-12-10: 실제 판매처 상품 페이지가 있는 상품을 핫딜에서도 먼저.
  if (kdHasRealMall(it)) s += 30;
  else s -= 25;
  // 여성 모드에서는 가챠·캐릭터 인형·산리오 라인이 오늘의 핫딜 상단에 오도록.
  if (FEMALE_MODE && /가챠|가샤|캡슐|블라인드|라부부|크라이베이비|팝마트|치이카와|산리오|실바니안|젤리캣|지브리|포켓몬|블루록/i.test(String(it.title || ""))) s += 28;
  if (FEMALE_MODE && /치이카와|하치와레|산리오|시나모롤|쿠로미|포차코|헬로키티|블루록|blue\s*lock/i.test(String(it.title || ""))) s += 30;
  // 2026-12-10 사용자 지시: 오늘의 핫딜에서도 치이카와·먼작귀·하치와레·우사기를 더 위로.
  if (FEMALE_MODE && /치이카와|ちいかわ|하치와레|우사기|먼작귀|모몬가|모몽가|쿠리만쥬/i.test(String(it.title || ""))) s += 34;
  s += Math.min(Math.max(popRank(it), 0), 90) * 0.18;
  return s;
}
function pickTodayDrops(limit, list) {
  const n = Math.max(1, Number(limit) || 5);
  let src = (Array.isArray(list) && list.length ? list : ITEMS)
    .filter(it => it && it.id && Number(it.now) > 0 && !isBagaziCard(it) && !isFakeCheapCardBox(it))
    .filter(it => !isToddlerToy(it))
    // 판매처 상품 페이지가 없다고 확인된 상품은 핫딜에 올리지 않습니다(2026-12-10).
    .filter(it => !it.noSeller)
    // 남자 '오늘의 핫딜'에 여성 전용 IP·카피 프라모델·개진 제목이 오지 않게(2026-12-09).
    .filter(it => FEMALE_MODE || !(isFemaleOnlyIp(it) || isCopyModelItem(it) || isBrokenTitle(it.title)));
  // 진짜 핫딜(제휴+실제 할인)을 앞세우고, 자리가 모자랄 때만 제휴 상품 → 일반 상품 순으로 채웁니다.
  // (비제휴·정가 상품이 제휴 상품보다 위에 오지 않게 — 2026-12-09)
  const affAny = src.filter(it => kdHasAffiliateMall(it));
  if (affAny.length >= n) src = affAny;
  // 2026-12-10: 실제 판매처 상품 페이지가 붙은 상품을 먼저 — 쿠팡 검색으로만 떨어지는 상품은 자리가 남을 때만.
  const realMallAny = src.filter(it => kdHasRealMall(it));
  if (realMallAny.length >= n) src = realMallAny;
  // 여성 모드 핫딜: 스포츠카드·가전·남성 취향 상품은 빼고, 여성 키워드 상품을 우선 채웁니다.
  if (FEMALE_MODE) {
    const clean = src.filter(it => {
      const t = String(it.title || "");
      if (femNoiseTitle(t, "drop")) return false;
      if (FEM_TRANSLATION_JUNK_RE.test(t)) return false;
      if (FEM_MALE_RE.test(t) && !FEM_KEY_RE.test(t)) return false;
      return true;
    });
    const keyed = clean.filter(it => FEM_KEY_RE.test(String(it.title || "")));
    src = keyed.length >= 3 ? keyed : clean;
  }
  // 여성 모드 핫딜: 티어(치이카와 → 젤리캣 → 산리오 → 실바니안 → 블루록/하이큐/레고 꽃다발) 순서로 고정.
  if (FEMALE_MODE) {
    const rowsAll = src.map(it => ({ it, now: Number(it.now) || 0, score: todayDropScore(it), aff: kdHasAffiliateMall(it) ? 1 : 0, rank: kdDealRank(it) }))
      .sort((a, b) => (b.rank - a.rank) || (b.aff - a.aff) || (b.score - a.score));
    const pickedF = [];
    FEM_HOT_TIERS.forEach(re => {
      const hit = rowsAll.find(r => pickedF.indexOf(r) === -1 && re.test(String(r.it.title || "")));
      if (hit) pickedF.push(hit);
    });
    for (const r of rowsAll) {
      if (pickedF.length >= n) break;
      if (pickedF.indexOf(r) === -1) pickedF.push(r);
    }
    return pickedF.slice(0, n).map(r => r.it);
  }
  const rows = src
    .map(it => ({ it, now: Number(it.now) || 0, score: todayDropScore(it), aff: kdHasAffiliateMall(it) ? 1 : 0, rank: kdDealRank(it) }))
    // 네이버·쿠팡 제휴 진짜 핫딜 → 다른 제휴몰 → 점수 순(2026-12-09).
    .sort((a, b) => (b.rank - a.rank) || (b.aff - a.aff) || (b.score - a.score));
  const picked = [];
  // 1) 3~10만원대 꿀딜을 먼저 최대 3개 확보
  rows.filter(r => isSweetPrice(r.now)).slice(0, Math.min(3, n)).forEach(r => picked.push(r));
  // 2) 남은 자리는 점수 순으로 채움
  for (const r of rows) {
    if (picked.length >= n) break;
    if (picked.indexOf(r) === -1) picked.push(r);
  }
  return picked.sort((a, b) => b.score - a.score).slice(0, n).map(r => r.it);
}

// 2026-12-27 사용자 지시: 홈/전체(최저가) 탭 오늘의 핫딜 1번 자리는 무조건 레고.
function kdIsLegoDrop(d) {
  try {
    var t = String((d && d.title) || "");
    if (!t) return false;
    if (String((d && d.cat) || "") === "lego") return !kdLegoTableNoise(t);
    return /레고|lego/i.test(t) && !kdLegoTableNoise(t);
  } catch (e) { return false; }
}
function kdPinLegoFirst(list) {
  var arr = Array.isArray(list) ? list.slice() : [];
  if (arr.length < 2) return arr;
  for (var i = 0; i < arr.length; i++) {
    if (kdIsLegoDrop(arr[i])) {
      if (i > 0) arr.unshift(arr.splice(i, 1)[0]);
      break;
    }
  }
  return arr;
}
// 2026-12-27 사용자 지시: 여성 홈 오늘의 핫딜 1번 치이카와 · 2번 산리오 고정.
function kdPinFemHotOrder(list) {
  var arr = Array.isArray(list) ? list.slice() : [];
  if (arr.length < 2) return arr;
  var iC = -1;
  for (var i = 0; i < arr.length; i++) {
    if (KD_CHIIKAWA_RE.test(String((arr[i] && arr[i].title) || ""))) { iC = i; break; }
  }
  if (iC > 0) arr.unshift(arr.splice(iC, 1)[0]);
  var sanRe = /산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|폼폼푸린|한교동|키티/i;
  var iS = -1;
  for (var j = 1; j < arr.length; j++) {
    var tt = String((arr[j] && arr[j].title) || "");
    if (/라부부|labubu/i.test(tt)) continue;
    if (sanRe.test(tt) && !KD_CHIIKAWA_RE.test(tt)) { iS = j; break; }
  }
  if (iS > 1) arr.splice(1, 0, arr.splice(iS, 1)[0]);
  return arr;
}
// 2026-12-27 사용자 지시: '오늘의 핫딜'에 나온 상품은 아래 최저가 인기순 목록에서 뺍니다(중복 노출 방지).
// id · 제휴 링크 · 상품명 정규화 · 모델번호/세트번호 토큰으로 같은 상품을 판정합니다.
function kdHotDealNorm(s) {
  return String(s == null ? "" : s).toLowerCase()
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/[\s\-_.,·:;'"()\[\]{}\/\\+~!?@#$%^&*=|<>]/g, "");
}
function kdHotDealModelToks(s) {
  var t = String(s || "").toLowerCase();
  var out = [], m, re = /[0-9a-z]{3,}/g;
  while ((m = re.exec(t))) {
    var tok = m[0];
    if (/^\d+$/.test(tok)) {
      // 연도(2027 등)는 모델번호로 보지 않습니다.
      if (tok.length >= 4 && tok.length <= 6 && !(tok.length === 4 && +tok >= 1900 && +tok <= 2100)) out.push(tok);
    } else if (/\d/.test(tok) && tok.length >= 4) out.push(tok);
  }
  return out;
}
function kdHomeHotDealList() {
  try {
    if (typeof activeCat !== "undefined" && !(activeCat === "hot" || activeCat === "all")) return [];
    var isFem = (typeof FEMALE_MODE !== "undefined" && FEMALE_MODE);
    var list = isFem
      ? (typeof FEM_HOT_AFFILIATE !== "undefined" ? FEM_HOT_AFFILIATE : [])
      : (typeof NAVER_CONNECT_DROPS !== "undefined" ? NAVER_CONNECT_DROPS : []);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (!d || !d.id) continue;
      if (KD_BAD_HOT.has(d.id) || isFakeCheapCardBox(d) || isTestNoiseTitle(d.title)) continue;
      if (!isFem && isFemaleOnlyIp(d)) continue;
      if (typeof activeMaxBudget !== "undefined" && activeMaxBudget > 0 && Number(d.now) > activeMaxBudget) continue;
      if (typeof activeMinBudget !== "undefined" && activeMinBudget > 0 && Number(d.now) < activeMinBudget) continue;
      out.push(d);
    }
    out = isFem ? kdPinFemHotOrder(out) : kdPinLegoFirst(out);
    return out.slice(0, TODAY_DROPS_LIMIT);
  } catch (e) { return []; }
}
function kdIsHotDealDup(it, drops) {
  try {
    if (!it || !drops || !drops.length) return false;
    var id = String(it.id || "");
    var title = String(it.title || "");
    var nt = kdHotDealNorm(title);
    var lowTitle = title.toLowerCase();
    var urls = [];
    if (it.url) urls.push(String(it.url));
    if (Array.isArray(it.malls)) for (var mi = 0; mi < it.malls.length; mi++) if (it.malls[mi] && it.malls[mi].url) urls.push(String(it.malls[mi].url));
    try { var bt = dropBuyTarget(it); if (bt && bt.url) urls.push(String(bt.url)); } catch (eB) {}
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      if (!d) continue;
      if (d.id && String(d.id) === id) return true;
      var dl = String(d.link || "");
      if (dl) {
        var cm = dl.match(/naver\.me\/([A-Za-z0-9]+)/);
        for (var u = 0; u < urls.length; u++) {
          var su = String(urls[u] || "");
          if (!su) continue;
          if (su === dl) return true;
          if (cm && cm[1] && su.indexOf(cm[1]) >= 0) return true;
        }
      }
      var dt = kdHotDealNorm(d.title);
      if (!nt || !dt) continue;
      if (nt === dt) return true;
      // 한쪽 제목이 다른 쪽을 통째로 품고 있으면 같은 상품(예: '... 블랙' 생략).
      if (dt.length >= 12 && nt.length >= 12 && (nt.indexOf(dt) >= 0 || dt.indexOf(nt) >= 0)) return true;
      // 모델번호·시리즈 토큰(예: 42226 · GRT87)이 상대 제목에 그대로 있으면 같은 상품.
      var toks = kdHotDealModelToks(d.title);
      for (var t = 0; t < toks.length; t++) {
        var tk = toks[t];
        if (tk.length < 4) continue;
        if (new RegExp("(^|[^0-9a-z])" + tk + "([^0-9a-z]|$)").test(lowTitle)) return true;
      }
    }
  } catch (e) {}
  return false;
}
function ncDropCardHtml(d, idx) {
  const now = Number(d.now) || 0;
  const orig = Number(d.orig) || 0;
  const pct = orig > now ? Math.round((1 - now / orig) * 100) : 0;
  const mall = d.mall || "네이버 쇼핑커넥트";
  // 2027-01-02: 핫딜 카드 가격이 배송비 포함 총액이면(예: 76352 11번가 151,210+3,500=154,710)
  // 그리드 카드(shipPoint)와 같은 '배송비 N원 포함' 표기를 몰 이름 아래 한 줄로 붙입니다.
  let ship = "";
  try {
    if (d.delivery) {
      const sd = parseDelivery(d.delivery, mall);
      if (sd && sd.known && !sd.feeUnknown && sd.fee > 0) ship = "배송비 " + fmt(sd.fee) + " 포함";
    }
  } catch (eSH) {}
  return `
    <a class="top3-card nc${ship ? " has-ship" : ""}" href="${esc(safeUrl(d.link))}" target="_blank" rel="noopener sponsored"
      data-cta="today_drop" data-track-product="${esc(d.title)}" data-track-mall="${esc(mall)}"
      aria-label="${esc(d.title)} — ${esc(mall)}${ship ? " · " + esc(ship) : ""} 제휴 최저가로 이동">
      <div class="thumb sm"><img src="${esc(d.thumb)}" alt="${esc(d.title)}" data-pid="${esc(d.id)}" data-cat="${esc(d.cat || "")}" loading="${idx < 2 ? "eager" : "lazy"}" fetchpriority="${idx < 2 ? "high" : "low"}" decoding="async" width="44" height="44" referrerpolicy="no-referrer" onerror="kdHotThumbFail(this)" /></div>
      <div class="top3-meta">
        <div class="top3-name">${esc(d.title)}</div>
        <div class="top3-price">
          ${pct > 0 ? `<span class="top3-pct">${pct}%</span>` : `<span class="top3-pct top3-pct-none">시세</span>`}
          <span class="top3-now ${priceSizeClass(now)}">${fmt(now)}</span>
        </div>
        <div class="top3-foot">
          <span class="top3-mall">${esc(mall)}</span>${ship ? `\n          <span class="top3-ship">${esc(ship)}</span>` : ""}
        </div>
      </div>
    </a>`;
}

function renderTop3() {
  const rail = document.getElementById("top3Rail");
  if (!rail) return;
  const note = document.getElementById("todayDropsNote");
  const hint = document.getElementById("todayDropsHint");
  // 2026-12-12 2차 QA: 하위 칩을 고르면 핫딜 줄도 그 분류에 맞는 상품만 보여 주고,
  // 맞는 상품이 없으면 줄을 통째로 숨깁니다(마인크래프트를 골랐는데 테크닉·스타워즈가 뜨던 문제).
  const subOn = !!(activeSub && activeSub !== "전체");
  const railInView = (d) => {
    if (!d) return false;
    if (!subOn || activeCat === "hot" || activeCat === "all" || activeCat === "fav") return true;
    if (activeCat === "figure" && d.cat === "doll") return matchFigureSub(String(d.title || ""), activeSub, activeSub3, d.sub);
    if (d.cat && d.cat !== activeCat) return false;
    try { return matchesSub({ title: d.title, cat: d.cat, catLabel: d.catLabel, sub: d.sub }, activeCat, activeSub, activeSub3); } catch (eR) { return false; }
  };
  const inBudget = (it) => {
    const p = Number(it && it.now) || 0;
    if (!p) return true;
    if (activeMinBudget > 0 && p < activeMinBudget) return false;
    if (activeMaxBudget > 0 && p > activeMaxBudget) return false;
    return true;
  };
  const showRail = (on) => {
    const sec = rail.closest ? rail.closest(".top3-sec") : null;
    if (!sec) return;
    // 2026-12-16 사용자 제보: 캘린더(또는 중고・지도・찜) 화면에서 남↔여 모드를 바꾸면
    // 홈 전용 '오늘의 핫딜' 줄이 위에 튀어나왔습니다. 이 줄은 최저가 홈에서만 보입니다.
    const homeOnly = !usedMode && !window.__kdMapMode && !window.__kdCalMode && activeCat !== "fav";
    sec.style.display = (on && homeOnly) ? "" : "none";
  };
  // 2026-12-12 2차 QA: 카테고리 탭에는 이미 '카테고리 핫딜' 줄(renderCatDrops)이 따로 있습니다.
  // 이 줄이 하위 칩까지 걸러 그리므로, 카테고리 탭에서는 그쪽에 맡기고 표시 여부만 맞춥니다.
  const isCatTab = !usedMode && !window.__kdMapMode && !window.__kdCalMode && !!SUBCATS[activeCat] && activeCat !== "fav";
  if (isCatTab && typeof window.kdRefreshTopDrop === "function") {
    if (hint) hint.hidden = true;
    try { window.kdRefreshTopDrop(); } catch (eRD) {}
    const nCards = rail.querySelectorAll(".top3-card").length;
    showRail(nCards > 0);
    return;
  }
  // 1~5위: 네이버 쇼핑 커넥트 제휴 상품이 있으면 그 상품이 순위대로 나갑니다.
  // (여성 키덜트 모드에서는 남성 취향 제휴 상품을 빼고, 그 모드에 맞는 실시간 상품으로 채웁니다.)
  if (NAVER_CONNECT_DROPS.length && !FEMALE_MODE) {
    const dropsAll = NAVER_CONNECT_DROPS.filter(d => d && !KD_BAD_HOT.has(d.id) && !isFakeCheapCardBox(d) && !isFemaleOnlyIp(d) && !isTestNoiseTitle(d.title)).filter(railInView).filter(inBudget);
    // 2026-12-27 사용자 지시: 홈/전체(최저가) 탭 1번 자리(첫 번째)는 무조건 레고.
    // 카테고리 탭(레고·피규어·카드…)에서는 이 고정을 쓰지 않고 해당 카테고리 핫딜만 보여 줍니다.
    const homeView = (activeCat === "hot" || activeCat === "all");
    const drops = (homeView ? kdPinLegoFirst(dropsAll) : dropsAll).slice(0, TODAY_DROPS_LIMIT);
    if (!drops.length) { rail.innerHTML = ""; showRail(false); if (note) note.hidden = true; if (hint) hint.hidden = true; return; }
    showRail(true);
    rail.innerHTML = drops.map(ncDropCardHtml).join("");
    try { rail.scrollLeft = 0; } catch (eRL0) {}   // 2026-12-31 5라운드: 이전에 옆으로 넘긴 스크롤이 남아 1번(레고)이 가려지지 않게
    if (hint) { hint.textContent = "TOP " + drops.length; hint.hidden = false; }
    if (note) note.hidden = false;
    return;
  }
  if (note) note.hidden = true;
  // 여성 모드에서는 네이버 쇼핑 커넥트 제휴 5종을 그대로 1~5순위로 보여 줍니다.
  // 2026-12-12: 홈 오늘의 핫딜은 모드와 상관없이 TOP5 한도(TODAY_DROPS_LIMIT)를 지키고,
  // 나머지 여성 제휴 상품은 인형·가챠 탭과 전체 풀에서만 쓰입니다.
  if (FEMALE_MODE && FEM_HOT_AFFILIATE.length) {
    // 2026-12-27 사용자 지시: 여성 홈 오늘의 핫딜 1위 치이카와 · 2위 산리오 고정.
    const femDrops = kdPinFemHotOrder(FEM_HOT_AFFILIATE.filter(railInView).filter(inBudget)).slice(0, TODAY_DROPS_LIMIT);
    if (!femDrops.length) { rail.innerHTML = ""; showRail(false); if (hint) hint.hidden = true; return; }
    showRail(true);
    rail.innerHTML = femDrops.map(ncDropCardHtml).join("");
    try { rail.scrollLeft = 0; } catch (eRL1) {}
    // 카드 수가 6장이면 제목 옆 표기도 TOP 6으로 맞춥니다(2026-12-09 치이카와 추가).
    if (hint) { hint.textContent = "TOP " + femDrops.length; hint.hidden = false; }
    return;
  }
  const hotBase = allItems().filter(it => it && !KD_BAD_HOT.has(it.id) && /^https:\/\//i.test(String(it.thumbUrl || "")) && !isTestNoiseTitle(it.title));
  const top = pickTodayDrops(TODAY_DROPS_LIMIT, hotBase.length ? hotBase : null).filter(railInView).filter(inBudget);
  if (!top.length) { rail.innerHTML = ""; showRail(false); if (hint) hint.hidden = true; return; }
  showRail(true);
  if (hint) { hint.textContent = "TOP " + top.length; hint.hidden = false; }
  rail.innerHTML = top.map((it, idx) => {
    // 2026-12-22 QA: 핫딜 가격이 상세 몰별 목록과 다른 값(집계 시점 가격)으로 보이지 않게 같은 기준으로 맞춥니다.
    try { syncItemNow(it); } catch (eSNT) {}
    const pct = discountInfo(it).pct;
    const buy = dropBuyTarget(it);
    const mall = buy.naver ? "네이버" : (buy.mall || "최저가");
    const hasGo = /^https?:/i.test(buy.url || "");
    return `
      <div class="top3-card" role="button" tabindex="0" data-rank="${idx + 1}" data-item-id="${esc(it.id)}" data-naver-connect="${buy.naver ? 1 : 0}"
        onclick="openDetail('${jsq(it.id)}')" onkeydown="if(event.key==='Enter'){openDetail('${jsq(it.id)}')}">
        ${makeThumb(it, true)}
        <div class="top3-meta">
          <div class="top3-name">${esc(it.title)}</div>
          <div class="top3-price">
            ${pct > 0 ? `<span class="top3-pct">${pct}%</span>` : `<span class="top3-pct top3-pct-none">시세</span>`}
            <span class="top3-now ${priceSizeClass(it.now)}">${fmt(it.now)}</span>
          </div>
          <div class="top3-foot">
            <span class="top3-mall">${esc(mall)}</span>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

// 2026-12-12 2차 QA: 핫딜 줄의 표시 여부는 '내용'이 결정하게 합니다.
// (카테고리 핫딜 줄은 다른 렌더러가 채우기 때문에, 한쪽이 숨기면 내용이 있어도 안 보이던 문제)
// 카테고리 핫딜 줄에는 제휴 상품도 섞여 오므로, 하위 칩이 걸려 있으면 그 분류가 아닌 카드는 지우고
// 남은 카드로 1~5위를 다시 매깁니다(피규어 '자동차' 탭에 건담 카드가 남는 문제).
function kdFilterCatRail(rail) {
  if (!rail) return;
  if (!activeSub || activeSub === "전체") return;
  const cards = Array.from(rail.querySelectorAll(".top3-card"));
  let removed = 0;
  for (const card of cards) {
    if (!card.classList.contains("top3-card")) continue;
    const nameEl = card.querySelector(".top3-name");
    const t = String((nameEl ? nameEl.textContent : card.textContent) || "").trim();
    let ok = false;
    try { ok = matchesSub({ title: t, cat: activeCat, sub: "" }, activeCat, activeSub, activeSub3); } catch (e) { ok = true; }
    if (!ok) { card.remove(); removed += 1; }
  }
  if (!removed) return;
  Array.from(rail.querySelectorAll(".top3-card")).forEach((c, i) => {
    const r = c.querySelector(".top3-rank");
    if (r) r.textContent = String(i + 1);
  });
}
(function kdWatchTopRail() {
  const rail = document.getElementById("top3Rail");
  if (!rail || rail.__kdWatch) return;
  rail.__kdWatch = 1;
  const sync = () => {
    try {
      if (usedMode || window.__kdMapMode || window.__kdCalMode) return;
      if (activeCat === "fav") return;
      const sec = rail.closest ? rail.closest(".top3-sec") : null;
      if (!sec) return;
      kdFilterCatRail(rail);
      const has = !!rail.querySelector(".top3-card");
      if (has && sec.style.display === "none") sec.style.display = "";
      if (!has && sec.style.display !== "none") sec.style.display = "none";
    } catch (e) {}
  };
  try { new MutationObserver(sync).observe(rail, { childList: true, subtree: true }); } catch (e) {}
  sync();
})();
const USED_PLATFORMS = {
  daangn: { name: "당근", full: "당근마켓", cls: "plat-daangn" },
  joongna: { name: "중고나라", full: "중고나라", cls: "plat-joongna" },
  bunjang: { name: "번개장터", full: "번개장터", cls: "plat-bunjang" }
};
const CHIP_LABEL = { hot: "최저가", lego: "레고", pc: "전자·PC", figure: "피규어", card: "카드", tablet: "태블릿", decor: "데스크테리어", tv: "TV", game: "게임", gacha: "가챠", doll: "인형", book: "만화책" };
const USED_CAT_TITLE_RE = {
  lego: /레고|lego/i,
  pc: /그래픽카드|지포스|rtx|라데온|gtx|cpu|라이젠|인텔|메인보드|\b램\b|ddr|ssd|nvme|파워|쿨러|컴퓨터|본체/i,
  tablet: /아이패드|ipad|갤럭시\s*탭|태블릿|tablet|y700/i,
  decor: /모니터암|모니터\s*거치대|데스크\s*매트|데스크\s*패드|데스크\s*조명|장식장|진열장|아크릴|스피커|사운드바/i,
  tv: /\bTV\b|티비|올레드|oled|스탠바이미|사운드바|프로젝터/i,
  game: /닌텐도|스위치|플스|플레이스테이션|ps[45]|xbox|조이콘|프로콘|듀얼센스|게임팩|타이틀/i,
  card: /포켓몬|유희왕|원피스|파니니|탑스|topps|\bTCG\b|트레이딩\s*카드|스포츠\s*카드|부스터|카드게임/i,
  gacha: /가챠|가샤|캡슐\s*토이|캡슐토이|이치방\s*쿠지|쿠지|랜덤\s*피규어|블라인드\s*박스|피규어\s*랜덤/i,
  doll: /인형|봉제|젤리캣|실바니안|몬치치|치이카와|산리오|폼폼푸린|쿠로미|시나모롤|헬로키티|바디필로우|쿠션\s*인형/i,
  book: /만화|단행본|코믹스|전권|완전판|신장재편판|코믹|세트\s*만화/i
};
const FIGURE_BASE_RE = /피규어|프라모델|건프라|건담|넨도로이드|반프레스토|피그마|핫토이|코토부키야|메가하우스|미니피규어|스타워즈|베이더|마블|배트맨|스톰트루퍼|만달로리안/i;
let usedMode = false;
let usedPlatform = "all";
let usedLabel = "전체";
let usedSortMode = "reco";
let USED_ITEMS = [];
let USED_SOURCES = {};
let USED_LOADING = false;
let USED_ERROR = "";
let usedCmpIds = [];
let usedToken = 0;
let USED_RENDERED = [];
let USED_BY_UID = {};
const USED_EXTRA = new Map();        // 검색어 → { at, items } : 상품별 3사 보강 조회 캐시
const USED_EXTRA_STATE = new Map();  // 검색어 → { status, promise }
let usedEnrichSeq = 0;
let usedResortDone = false;
let usedLoadAt = 0;
let usedDetailEntry = null;
let USED_QUERY = ""; // 지금 화면에 보이는 자유 검색어(""). 카테고리 목록일 때는 빈 문자열

function usedApiBase() {
  return "";
}

function renderUsedBar() {
  const kwBox = document.getElementById("usedKeywords");
  if (kwBox) kwBox.innerHTML = "";
  const st = document.getElementById("usedStatus");
  if (st) {
    // 2026-12-11: 플랫폼 한 곳이 늦거나(fast=1 의 당근 queued) 0건이어도 '응답이 없어…' 같은
    // 오류 문구를 띄우지 않습니다. 방문자가 '고장 난 사이트'로 오해해 이탈하던 문제.
    // 문구는 3사 전체가 실패한 경우(USED_ERROR)에만 최소한으로 남깁니다.
    st.innerHTML = USED_ERROR ? esc(USED_ERROR) : "";
    st.classList.toggle("show", !!st.innerHTML);
  }
  const plats = document.getElementById("usedPlats");
  if (plats) plats.querySelectorAll(".used-plat").forEach(b => b.classList.toggle("active", b.dataset.plat === usedPlatform));
  const pills = document.getElementById("usedSortPills");
  if (pills) pills.querySelectorAll(".sort-pill").forEach(b => b.classList.toggle("active", b.dataset.usort === usedSortMode));
  kdRenderUsedAffLine();
}

// 중고 목록 위 한 줄: 지금 보고 있는 중고 찾기어로 새 상품 최저가를 바로 확인할 수 있게 합니다.
function kdUsedAffQuery() {
  const q = String(USED_QUERY || "").trim();
  if (q) return q;
  const sub3 = (activeSub3 && activeSub3 !== "전체") ? activeSub3 : "";
  if (sub3) return sub3;
  const sub = (activeSub && activeSub !== "전체") ? activeSub : "";
  if (sub) return sub;
  const cat = CHIP_LABEL[activeCat] || "";
  if (cat && cat !== "최저가") return cat;
  // 검색어도 카테고리도 없을 때는 지금 목록 1번째 매물의 상품명으로 찾습니다(빈 값이면 숨김).
  const first = (USED_RENDERED && USED_RENDERED[0] && USED_RENDERED[0].rep) ? USED_RENDERED[0].rep.title : "";
  return first ? kdCleanSearchQuery(first) : "";
}
function kdRenderUsedAffLine() {
  // 2026-12-12 사용자 지시(IMG_5373): 목록 맨 위의 「새 상품 최저가도 보기」 줄은
  // 어느 상품으로 보내는지 알 수 없어 뺐습니다. 같은 줄은 이제 각 중고 카드의
  // '3사 시세' 박스 바로 아래에 그 카드 상품명으로 붙습니다(kdUsedCardAffHtml).
  const box = document.getElementById("usedAffLine");
  if (box) { box.hidden = true; box.innerHTML = ""; }
}
// 중고 카드 안: 3사 시세 박스 아래에 그 상품명으로 가는 새 상품 최저가 한 줄.
function kdUsedCardAffHtml(entry) {
  try {
    const x = entry && entry.rep;
    if (!x || !x.title) return "";
    const q = kdCleanSearchQuery(String(x.title));
    const L = kdAffSearchLinks(q);
    if (!L) return "";
    return `<div class="kd-aff kd-aff-card">` +
      `<span class="kd-aff-t">새 상품 최저가도 보기</span>` +
      kdAffAnchor(L.coupang, "쿠팡", "쿠팡", q, "used_card_aff_coupang") +
      kdAffAnchor(L.eleven, "11번가", "11번가", q, "used_card_aff_11st") +
      `</div>`;
  } catch (e) { return ""; }
}

function usedSummaryHtml() {
  return "";
}


/* ---- 동일 상품(모델번호·핵심 이름) 3사 자동 매칭 ---- */
const USED_STOP_TOKENS = new Set(
  "레고 스타워즈 판매 판매합니다 팝니다 삽니다 구합니다 구해요 미개봉 새상품 새제품 미조립 새것 정품 중고 일괄 일괄판매 급처 가격인하 인하 단종 한정 한정판 풀박 풀박스 풀셋 박스 구성 세트 제품 모음 모두 대량 묶음 직거래 택포 무료배송 배송 가능 문의 상태 좋음 깨끗 사용감 있음 없음 개봉 정리 처분 판매중 판매완료 서울 경기 인천 부산 대구 광주 대전 울산 세종 강원 충북 충남 전북 전남 경북 경남 제주 올드 빈티지 구형 신형 정식 국내 해외 당일 오늘 어제 미사용 사용 보관 소장 컬렉션 컬렉 새".split(" ")
);
const USED_PARTIAL_RE = /\+|일괄|묶음|모두|시리즈|대량|낱개|부품|벌크|박스만|설명서|분해|헬멧버전|\d+\s?종/;

function usedTokens(title) {
  const cleaned = String(title || "").toLowerCase().replace(/[^가-힣a-z0-9]+/g, " ").trim();
  const out = new Set();
  if (!cleaned) return out;
  for (let w of cleaned.split(" ")) {
    if (!w || w.length < 2 || /^\d+$/.test(w)) continue;
    w = w.replace(/(와|과|를|을|은|는|이|가|의|에|으로|로)$/, "");
    if (w.length < 2 || USED_STOP_TOKENS.has(w)) continue;
    out.add(w);
  }
  return out;
}

function usedGpuInfo(title) {
  let src = String(title || "").toUpperCase();
  if (!/RTX|GTX|RX|라데온|지포스|RADEON|GEFORCE|그래픽/.test(src)) return null;
  // 2026-12-12 QA(항목 10): '롤 PC i5-6600, 8GB, RX460'을 RX 6600과 같은 상품으로 묶었습니다.
  // CPU 모델번호(i5-6600·라이젠 5 5600 등)는 그래픽 칩이 아니므로 먼저 지우고 찾습니다.
  src = src
    .replace(/\bI[3579]\s?-?\s?\d{4,5}[A-Z]{0,2}\b/g, " ")
    .replace(/\b(?:RYZEN|라이젠)\s?[3579]?\s?-?\s?\d{4}[A-Z]{0,2}\b/g, " ")
    .replace(/\b(?:CPU|APU)\s?-?\s?\d{4,5}[A-Z]{0,2}\b/g, " ");
  const m = src.match(/(RTX|GTX|RX|HD|R9|R7)?\s?-?\s?(\d{3,4})\s?((?:TI|SUPER|XT|XTX|S)(?:\s?(?:TI|SUPER))?)?/);
  if (!m) return null;
  const fam = (m[1] || "").replace(/\s+/g, "");
  const suf = (m[3] || "").replace(/\s+/g, "");
  const chip = m[2] + suf;
  if (!chip || chip.length < 3) return null;
  // '8기가'처럼 한글로 적은 VRAM 표기도 같은 카드인지 판단에 씁니다(2026-12-12 3차 QA: RX570 8기가 ↔ 4G 혼합).
  const v = src.match(/(\d{1,2})\s?(GB|G|기가)/);
  const vram = v ? Number(v[1]) : 0;
  return {
    chip,
    fam,
    vram,
    key: chip + (vram ? "-" + vram + "G" : ""),
    label: `${fam} ${m[2]}${suf ? " " + suf : ""}`.replace(/\s+/g, " ").trim()
  };
}

// 그래픽카드 제조사·라인 이름 — 서로 다른 카드(ROG 아스트랄 ↔ AORUS)를 같은 시세로 묶지 않습니다.
function usedGpuBrands(title) {
  const t = String(title || "").toUpperCase();
  const out = new Set();
  const map = [
    [/ROG|아수스|ASUS|TUF|STRIX|스트릭스|ASTRAL|아스트랄/, "asus"],
    [/MSI|엠에스아이|SUPRIM|슈프림|뱅가드|VANGUARD|GAMING\s?TRIO|게이밍\s?트리오/, "msi"],
    [/기가바이트|GIGABYTE|AORUS|어로스/, "gigabyte"],
    [/EVGA/, "evga"], [/ZOTAC|조텍/, "zotac"], [/PALIT|팰릿/, "palit"],
    [/이엠텍|EMTEK/, "emtek"], [/갤럭시|GALAX/, "galax"], [/사파이어|SAPPHIRE/, "sapphire"],
    [/파워컬러|POWERCOLOR/, "powercolor"], [/컬러풀|COLORFUL/, "colorful"], [/XFX/, "xfx"],
    [/게인워드|GAINWARD/, "gainward"], [/PNY/, "pny"], [/MANLI|맨리/, "manli"],
    // 2026-12-12 3차 QA: 브랜드 목록에 없어서 다른 제조사 카드가 같은 시세로 묶이던 것 보강
    // (ASUS ROG STRIX ↔ HIS 처럼 한쪽만 브랜드가 적힌 매물까지 구분).
    [/\bHIS\b/, "his"], [/ASROCK|애즈락/, "asrock"], [/INNO3D|이노3D|이노삼디/, "inno3d"],
    [/IGAME/, "igame"], [/LEADTEK|리드텍/, "leadtek"],
    [/파운더스|FOUNDERS|FE\b/, "founders"]
  ];
  for (const [re, key] of map) if (re.test(t)) out.add(key);
  return out;
}

// 제목에서 모델 번호(레고 번호·제품 코드)를 뽑아냅니다. 띄어쓰기·하이픈이 달라도 같은 번호로 봅니다.
function usedModelInfo(title) {
  const up = String(title || "").toUpperCase();
  const gpu = usedGpuInfo(title);
  const info = { gpu, nums: new Set(), codes: new Set() };
  if (gpu) return info;
  for (const m of up.matchAll(/(^|[^0-9A-Z.])(\d{4,5})(?![0-9.])/g)) {
    const n = m[2];
    const num = Number(n);
    if (num >= 1900 && num <= 2035) continue;
    const at = (m.index || 0) + m[1].length + n.length;
    const tail = up.slice(at, at + 6);
    if (/^\s?(GB|TB|MM|CM|KG|ML|MAH|W|V|원|개|명|종|기|년|월|일)/.test(tail)) continue;
    info.nums.add(n);
  }
  for (const m of up.matchAll(/(^|[^A-Z0-9])([A-Z]{1,4})[\s-]?(\d{1,4})([A-Z]{0,2})(?![A-Z0-9])/g)) {
    const brand = m[2], num = m[3], suf = m[4] || "";
    if (/^(NIB|NEW|SET|THE|AND|FOR|GB|TB|MM|CM|KG|ML|MAH|W|V|BOX|FULL|MISB|RAM|SSD|CPU|GPU|RGB|FAN|OC|UCS|LEGO)$/.test(brand)) continue;
    if (brand.length + num.length < 3) continue;
    info.codes.add(brand + num + suf);
  }
  return info;
}

function usedModelKeys(title) {
  const info = usedModelInfo(title);
  if (info.gpu) return [info.gpu.key];
  if (info.nums.size) return Array.from(info.nums).sort();
  return Array.from(info.codes).sort();
}

// 건프라 등급(PG·MGEX·MG·RG·HG·EG·SD·메가사이즈)이 다르면 같은 상품이 아닙니다.
// (2026-12-10 제보: '반다이 HG RX-78-2 건담'에 MG·EG·SD 매물이 한 묶음으로 붙어
//  10,000~32,000원까지 벌어짐 — 등급이 다른 프라모델은 서로 다른 상품입니다.)
const USED_GUNPLA_GRADE_RE = /(?:^|[^A-Z0-9])(PG|MGEX|MG|RG|HG|EG|SD)(?![A-Z0-9])/;
const USED_SD_CARD_RE = /SD\s*(?:카드|메모리|HC|XC)|마이크로\s*SD|MICRO\s*SD/i;
const USED_GRADE_MEMO = new Map();
let __usedGlobalRef = { arr: null, ref: 0 };
function usedGunplaGrade(title) {
  // 2026-12-12 탭 전환 렉: 같은 제목으로 묶음 계산 중 수없이 불리는 함수라 결과를 기억합니다(4x 스로틀 42ms → 거의 0).
  const memoKey = String(title || "");
  const memoHit = USED_GRADE_MEMO.get(memoKey);
  if (memoHit !== undefined) return memoHit;
  const gradeOut = (function (title2) {
  const t = String(title2 || "").toUpperCase();
  if (!t) return "";
  // '메가사이즈(MEGA SIZE)'는 MG 와 다른 1/48 등급입니다.
  if (/메가\s*사이즈|MEGA\s*SIZE/.test(t)) return "MEGA";
  let m = t.match(USED_GUNPLA_GRADE_RE);
  if (!m) return "";
  // SD카드·SD메모리는 건프라 등급 SD 가 아니므로, 그 표기를 지우고 다시 찾습니다.
  if (m[1] === "SD" && USED_SD_CARD_RE.test(t)) {
    m = t.replace(/SD(?=\s*(?:카드|메모리|HC|XC))|MICRO\s*SD/g, "").match(USED_GUNPLA_GRADE_RE);
    return m ? m[1] : "";
  }
  return m[1];
  })(title);
  if (USED_GRADE_MEMO.size > 5000) USED_GRADE_MEMO.clear();
  USED_GRADE_MEMO.set(memoKey, gradeOut);
  return gradeOut;
}

function usedTokensOf(x) {
  if (!x._tk) x._tk = usedTokens(x.title);
  return x._tk;
}
function usedModelsOf(x) {
  if (!x._mk) x._mk = usedModelKeys(x.title);
  return x._mk;
}

function usedSimilarTokens(a, b) {
  if (!a || !b || a.size < 2 || b.size < 2) return false;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  if (inter < 2) return false;
  // 낱말 수가 같으면 사실상 같은 이름, 아니면 80% 이상 겹칠 때만 같은 상품으로 봅니다.
  // (2026-12-09: '낮잠베개'와 '인형'처럼 일부만 겹치는 매물이 섞이지 않게 기준을 올렸습니다.)
  if (inter === a.size && inter === b.size) return true;
  return inter / (a.size + b.size - inter) >= 0.72;
}

// 품목·형태만 가리키는 일반 단어 — 이것만 겹치는 매물은 같은 상품으로 보지 않습니다.
const USED_GENERIC_TOKENS = new Set(["인형", "피규어", "레고", "카드", "가방", "쿠션", "베개", "방석", "키링", "만화", "모자", "신발",
  "컵", "가챠", "캐릭터", "프라모델", "건담", "태블릿", "스마트폰", "휴대폰", "봉제", "마스코트", "블록", "블럭", "케이스", "파우치",
  "옷", "잠옷", "슬리브", "탑로더", "포토카드", "피규어", "아크릴", "키홀더", "스트랩", "미개봉", "정품", "한정판", "세트"]);

// 품목(형태) 축 — 서로 다른 품목이면 이름이 비슷해도 같은 상품 시세로 묶지 않습니다.
const USED_FORM_GROUPS = [
  ["pillow", /베개|낮잠베개|쿠션|방석|바디\s*필로우|필로우/i],
  ["plush", /인형|봉제|플러시|누이|마스코트|털인형|애착인형|솜인형|버디/i],
  ["figure", /피규어|넨도로이드|피그마|핫토이|메탈\s*빌드|아트토이|미니피규어|룩업/i],
  ["plamo", /프라모델|건프라|건담|도색|니퍼|조립/i],
  ["bag", /가방|백팩|크로스백|에코백|토트백|숄더백|파우치|클러치|런치백|보조가방/i],
  ["keyring", /키링|키홀더|키체인|백참|가방고리/i],
  ["case", /케이스|커버|보호필름|필름|홀더|아크릴\s*스탠드/i],
  ["clothes", /옷|잠옷|파자마|원피스|셔츠|후드|맨투맨|니트|자켓|코트|팬츠|스커트|레깅스|양말|속옷/i],
  ["sticker", /스티커|포스터|엽서|브로마이드|클리어\s*파일/i],
  ["card", /카드|슬리브|탑로더|콜렉트북|포토카드|파샤코레|웨하스|부스터/i],
  ["lego", /레고|블록|블럭|브릭/i],
  ["book", /만화|단행본|코믹스|전권|서적|라이트\s*노벨/i],
  ["hat", /모자|볼캡|비니|버킷햇/i],
  ["shoes", /신발|스니커즈|슬리퍼|샌들|부츠/i],
  ["cup", /머그|텀블러|컵|보틀/i],
  ["gacha", /가챠|가샤|캡슐|쿠지|블라인드/i],
  ["tech", /키보드|마우스|헤드셋|모니터|그래픽카드|스위치|플스|ps5|아이패드|태블릿|스마트폰|휴대폰/i]
];
const _usedFormMemo = new WeakMap();
function usedFormsOf(x) {
  const o = (x && typeof x === "object") ? x : null;
  if (o && _usedFormMemo.has(o)) return _usedFormMemo.get(o);
  const t = String((o && o.title) || x || "");
  const set = new Set();
  for (const [key, re] of USED_FORM_GROUPS) if (re.test(t)) set.add(key);
  if (o) { try { _usedFormMemo.set(o, set); } catch (e) {} }
  return set;
}
// 한쪽에만 붙은 '품목'이 있으면 다른 물건으로 봅니다(레고 vs 레고카드, 인형 vs 인형키링 처럼).
const USED_FORM_STRICT = ["pillow", "card", "sticker", "book", "bag", "keyring", "clothes", "cup", "shoes", "hat", "case", "tech", "gacha"];
// 둘 다 품목 표기가 있을 때만 비교합니다. 하나라도 없으면 기존 규칙에 맡깁니다.
function usedSameForm(ax, bx) {
  const a = usedFormsOf(ax), b = usedFormsOf(bx);
  if (!a.size || !b.size) return true;
  let inter = false;
  for (const k of a) if (b.has(k)) { inter = true; break; }
  if (!inter) return false;
  for (const k of USED_FORM_STRICT) if (a.has(k) !== b.has(k)) return false;
  return true;
}

// 제목에 키덜트 상품임을 알리는 낱말이 있는지 (숫자만 넣은 검색의 잡음 차단용)
const USED_KIDULT_SIGNAL_RE = new RegExp(
  [
    FIGURE_BASE_RE.source,
    USED_CAT_TITLE_RE.lego.source,
    USED_CAT_TITLE_RE.pc.source,
    USED_CAT_TITLE_RE.tablet.source,
    USED_CAT_TITLE_RE.decor.source,
    USED_CAT_TITLE_RE.tv.source,
    USED_CAT_TITLE_RE.game.source,
    // 카드 카테고리는 '원피스(옷)' 같은 동음어가 많아 신호에서 뺍니다.
    "포켓몬|유희왕|파니니|topps|tcg|트레이딩\\s*카드|부스터",
    "플레이모빌|브릭|블록|장난감|완구|키덜트|미니피규어|레고|반다이"
  ].join("|"),
  "i"
);

// 자유 검색어에 붙는 최소 조건. '3026'처럼 숫자만 넣었을 때 티셔츠·가방·동전·지게차처럼
// 모델번호만 같은 다른 물건이 섞이는 것을 막습니다. (카테고리 탭을 고른 경우 그 카테고리도 요구)
function usedFreeQueryGate(query) {
  const q = String(query || "").trim();
  if (!q) return null;
  const numeric = /^[\d,]+(번)?$/.test(q.replace(/\s+/g, ""));
  const wantCat = activeCat && activeCat !== "hot" && CHIP_LABEL[activeCat] ? activeCat : "";
  if (!numeric && !wantCat) return null;
  const catRe = wantCat && wantCat !== "figure" ? USED_CAT_TITLE_RE[wantCat] : null;
  return (title) => {
    const t = String(title || "");
    if (!t) return false;
    if (numeric && !USED_KIDULT_SIGNAL_RE.test(t)) return false;
    if (wantCat === "figure" && !FIGURE_BASE_RE.test(t)) return false;
    if (catRe && !catRe.test(t)) return false;
    return true;
  };
}

function usedMedian(list) {
  if (!list || !list.length) return 0;
  const s = [...list].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

function buildUsedGroups(items) {
  const modelBuckets = new Map();
  const setBuckets = new Map();
  for (const x of items) {
    usedTokensOf(x);
    const keys = usedModelsOf(x);
    if (!keys.length) continue;
    // 건프라 등급이 다르면 모델번호(RX78 등)가 같아도 같은 상품 묶음이 아닙니다.
    const grade = usedGunplaGrade(x.title);
    const bucket = keys.length === 1 ? modelBuckets : setBuckets;
    const key = (keys.length === 1 ? "m:" + keys[0] : "s:" + keys.slice().sort().join("+")) + (grade ? "@" + grade : "");
    if (!bucket.has(key)) bucket.set(key, []);
    bucket.get(key).push(x);
  }
  const groups = [];
  const taken = new Set();
  const pushGroup = (key, label, list) => {
    const arr = list.slice().sort((a, b) => a.price - b.price);
    // 구성품·벌크만 파는 매물이 지나치게 싸면 다른 상품으로 보고 비교에서 뺀다.
    while (arr.length >= 2 && USED_PARTIAL_RE.test(arr[0].title) && arr[0].price <= arr[1].price * 0.6) arr.shift();
    if (arr.length < 2) return;
    // 숫자만 같은 다른 상품(티셔츠 3026 / 넨도로이드 3026 / 선글라스 RB3026)을 한 그룹으로 묶지 않습니다.
    if (key.charAt(0) === "m" && /^\d+$/.test(key.slice(2))) {
      if (arr[arr.length - 1].price > arr[0].price * 3) return;
      const shared = [...usedTokensOf(arr[0])].some(t => arr.every(x => usedTokensOf(x).has(t)));
      if (!shared) return;
    }
    // 여러 모델을 한 번에 파는 묶음 매물은 가격대가 크게 벌어지면 비교하지 않는다.
    if (key.charAt(0) === "s" && arr[arr.length - 1].price > arr[0].price * 2.5) return;
    if (new Set(arr.map(x => x.platform)).size < 2) return;
    if (arr.some(x => taken.has(x.id))) return;
    // 대표 매물은 정상 매물 중 가장 싼 것으로 — 하자·고장 매물이 '3사 최저가' 얼굴이 되지 않게 합니다.
    const repItem = arr.find(x => !usedDefectItem(x.title)) || arr[0];
    groups.push({ key, label, kind: key.charAt(0) === "m" ? "model" : "set", items: arr, rep: repItem, price: repItem.price });
    arr.forEach(x => taken.add(x.id));
  };
  for (const [bk, list] of modelBuckets) {
    if (list.length < 2) continue;
    const k = bk.replace(/@[A-Z]+$/, "");
    // 숫자 모델키는 같은 종류(레고/피규어/그래픽카드…)끼리만 묶습니다.
    if (/^m:\d+$/.test(k)) {
      const byCls = new Map();
      for (const x of list) {
        const c = usedClass(x);
        if (!byCls.has(c)) byCls.set(c, []);
        byCls.get(c).push(x);
      }
      for (const [, sub] of byCls) if (sub.length >= 2) pushGroup(k, k.slice(2), sub);
      continue;
    }
    pushGroup(k, k.slice(2), list);
  }
  for (const [bk, list] of setBuckets) if (list.length >= 2) {
    const k = bk.replace(/@[A-Z]+$/, "");
    const keys = k.slice(2).split("+");
    const clean = keys.filter(a => !keys.some(b => b !== a && b.includes(a)));
    pushGroup(k, clean.join(" · "), list);
  }

  // 모델번호가 없어도 이름이 사실상 같은 매물
  const rest = items.filter(x => !taken.has(x.id) && !usedModelsOf(x).length && usedTokensOf(x).size >= 2);
  const nameGroups = [];
  for (const x of rest) {
    let g = null;
    for (const cand of nameGroups) {
      if (cand.items.some(o => usedGunplaGrade(o.title) === usedGunplaGrade(x.title) && usedSimilarTokens(usedTokensOf(o), usedTokensOf(x)) && Math.max(o.price, x.price) <= Math.min(o.price, x.price) * 5)) {
        g = cand;
        break;
      }
    }
    if (!g) { g = { items: [] }; nameGroups.push(g); }
    g.items.push(x);
  }
  for (const g of nameGroups) {
    if (g.items.length < 2) continue;
    if (new Set(g.items.map(x => x.platform)).size < 2) continue;
    if (g.items.some(x => taken.has(x.id))) continue;
    const arr = g.items.slice().sort((a, b) => a.price - b.price);
    // 이름만 같은 다른 상품(예: 서로 다른 게임 칩)이 묶이지 않도록 가격대를 확인한다.
    if (arr[arr.length - 1].price > arr[0].price * 2.5) continue;
    groups.push({ key: "n:" + arr[0].id, label: "", kind: "name", items: arr, rep: arr[0], price: arr[0].price });
    arr.forEach(x => taken.add(x.id));
  }
  return { groups, taken };
}

function usedDealFor(entry, arr) {
  const x = entry.rep;
  let ref = 0;
  let basis = "";
  if (entry.group && entry.group.items.length >= 3) {
    ref = usedMedian(entry.group.items.map(v => v.price));
    basis = "3사 동일 상품";
  }
  if (!ref) {
    const mk = usedModelsOf(x);
    const peers = arr.filter(v => {
      if (v.id === x.id || !v.price) return false;
      // 건프라 등급이 다르면 같은 모델번호라도 비교 대상이 아닙니다.
      if (usedGunplaGrade(v.title) !== usedGunplaGrade(x.title)) return false;
      // 같은 모델번호를 가진 매물끼리만, 너무 벌어진 가격대는 제외하고 비교한다.
      if (Math.max(v.price, x.price) > Math.min(v.price, x.price) * 1.8) return false;
      if (usedClass(v) !== usedClass(x)) return false;
      const vk = usedModelsOf(v);
      if (mk.length || vk.length) return mk.length === vk.length && mk.every(k => vk.includes(k));
      return usedSimilarTokens(usedTokensOf(v), usedTokensOf(x));
    }).map(v => v.price);
    if (peers.length >= 2) { ref = usedMedian(peers); basis = "같은 모델"; }
  }
  if (!ref) {
    // 2026-12-12 탭 전환 렉: 같은 arr로 다시 계산하지 않게 전역 기준값을 한 번만 구합니다.
    if (__usedGlobalRef.arr !== arr) {
      const prices = arr.map(v => Number(v.price) || 0).filter(Boolean);
      let gRef = 0;
      if (prices.length >= 12) {
        const med = usedMedian(prices);
        const mad = usedMedian(prices.map(p => Math.abs(p - med)));
        if (med > 0 && mad / med <= 0.32) gRef = med;
      }
      __usedGlobalRef = { arr: arr, ref: gRef };
    }
    if (__usedGlobalRef.ref) { ref = __usedGlobalRef.ref; basis = "현재 목록"; }
  }
  if (!ref || !x.price) return null;
  const pct = Math.min(95, Math.round((1 - x.price / ref) * 100));
  if (pct < 20) return null;
  return { pct, title: `${basis} 시세 ${fmt(ref)}보다 ${pct}% 저렴` };
}

/* ---- 상품 하나하나의 3사 비교 스트립 ---- */
const USED_QUERY_DROP = new Set(
  "게임 타이틀 칩 본체 박스 매물 상품 제품 판매 구매 정품 국내 해외 당일 오늘 어제 설명서 구성 상태 문의 가능 개봉 미개봉 사용감".split(" ")
);

function usedSearchQuery(rep) {
  const t = String(rep.title || "");
  const g = usedGpuInfo(t);
  if (g) {
    if (/^[A-Z]/.test(g.label)) return g.label;
    const code = t.toUpperCase().match(/[A-Z]{2,4}\s?-?\s?\d{3,4}/);
    return code ? code[0].replace(/\s+/g, "") : g.label;
  }
  const info = usedModelInfo(t);
  if (info.nums.size) return Array.from(info.nums)[0];
  if (info.codes.size) return Array.from(info.codes)[0];
  const toks = Array.from(usedTokensOf(rep)).filter(w => !USED_QUERY_DROP.has(w));
  if (!toks.length) return t.replace(/\s+/g, " ").slice(0, 24);
  return toks.slice(0, 3).join(" ").slice(0, 30);
}

function usedSearchUrl(platform, q) {
  const query = encodeURIComponent(q);
  if (platform === "daangn") return `https://www.daangn.com/kr/buy-sell/s/?search=${query}`;
  if (platform === "joongna") return `https://web.joongna.com/search/${query}`;
  return `https://m.bunjang.co.kr/search/products?q=${query}`;
}

function usedInfoOf(x) {
  if (!x._mi) x._mi = usedModelInfo(x.title);
  return x._mi;
}

// 구성품 일부만·박스만 파는 매물은 완제품 시세와 섞지 않습니다.
const USED_PARTIAL_ONLY_RE = /집만|본체만|일부만|부분만|박스만|설명서만|날개만|몸통만|구성품만|단품\s*구성|일부\s*구성|만\s*있어요|만\s*있습니다/;
function usedPartialOnly(title) {
  return USED_PARTIAL_ONLY_RE.test(String(title || ""));
}

// 2026-12-12 3차 QA(버그 3): 하자·고장·부품용 매물은 정상 매물과 같은 시세로 묶지 않습니다.
// ('ASUS RX 570 하자있음'이 브랜드가 적히지 않아 PowerColor RX570 시세의 최저가 40,000원으로 들어오던 문제)
const USED_DEFECT_RE = /하자|고장|불량|먹통|파손|깨짐|깨진|금\s*감|수리\s*필요|부품용|부품\s*용|작동\s*(?:안|불)|미작동|액정\s*나간/;
function usedDefectItem(title) {
  return USED_DEFECT_RE.test(String(title || ""));
}

// 게임기 본체가 아닌 전용 액세서리 — 본체와 섞으면 '닌텐도 스위치' 가격이 조이콘 가격으로 보입니다.
const USED_CONSOLE_ACC_RE = /조이콘|joy-?con|프로콘|pro\s*controller|충전\s*독|도크|독\s*(?:만|단품)|게임\s*카트리지|게임팩|타이틀\s*칩|카트리지\s*만|링\s*피트|그립|스트랩/i;

// 같은 상품인가? 그래픽카드는 칩셋(+VRAM), 레고·제품은 모델번호, 그 밖엔 핵심 이름으로 판단합니다.
function usedSameProduct(x, rep) {
  if (!x || !rep || !x.price || x.id === rep.id) return false;
  // 건프라 등급이 다르면(HG ↔ MG·RG·PG·EG·SD…) 모델번호가 같아도 다른 상품입니다.
  if (usedGunplaGrade(x.title) !== usedGunplaGrade(rep.title)) return false;
  if (usedPartialOnly(x.title) !== usedPartialOnly(rep.title)) return false;
  // 하자·고장 매물은 정상 매물 시세와 섞지 않습니다(2026-12-12 3차 QA 버그 3).
  if (usedDefectItem(x.title) !== usedDefectItem(rep.title)) return false;
  // 2026-12-09 사용자 지시: 품목(베개·쿠션·키링·가방·옷·카드·피규어 등)이 다르면 같은 상품이 아닙니다.
  // (낮잠베개 vs 인형, 키링 vs 가방처럼 엉뚱한 매물로 연결되던 문제)
  if (!usedSameForm(x, rep)) return false;
  // 2026-12-12 QA(항목 10): 게임기 본체 ↔ 조이콘·프로콘·독 같은 전용 액세서리는 같은 상품이 아닙니다.
  if (USED_CONSOLE_ACC_RE.test(String(x.title || "")) !== USED_CONSOLE_ACC_RE.test(String(rep.title || ""))) return false;
  const a = usedInfoOf(rep);
  const b = usedInfoOf(x);
  const ratio = Math.max(x.price, rep.price) / Math.max(1, Math.min(x.price, rep.price));
  if (a.gpu || b.gpu) {
    if (!a.gpu || !b.gpu) return false;
    if (a.gpu.chip !== b.gpu.chip) return false;
    // 2026-12-12 QA(항목 10): RX와 GTX처럼 계열이 다르면 숫자가 같아도 다른 카드입니다.
    if (a.gpu.fam && b.gpu.fam && a.gpu.fam !== b.gpu.fam) return false;
    // 한쪽에만 VRAM 표기가 있으면 같은 칩셋으로 보고, 둘 다 있으면 용량이 같아야 합니다.
    if (a.gpu.vram && b.gpu.vram && a.gpu.vram !== b.gpu.vram) return false;
    // 2026-12-12 QA(항목 10): ROG 아스트랄과 AORUS처럼 제조사·라인이 갈리면 같은 시세로 묶지 않습니다.
    const ba = usedGpuBrands(rep.title), bb = usedGpuBrands(x.title);
    if (ba.size && bb.size && ![...ba].some(k => bb.has(k))) return false;
    return ratio <= 3.2;
  }
  const numHit = [...a.nums].some(n => b.nums.has(n));
  if (numHit) {
    // 여러 세트를 묶어 파는 매물은 한 세트 시세와 섞지 않습니다.
    if (a.nums.size !== b.nums.size) return false;
    // 숫자만 겹치는 다른 상품(티셔츠·가방·동전 등)은 같은 상품이 아닙니다.
    if (usedClass(rep) !== usedClass(x)) return false;
    const ta = usedTokensOf(rep), tb = usedTokensOf(x);
    if (![...ta].some(t => tb.has(t))) return false;
    // 2026-12-12 QA(항목 10): 같은 세트번호(75156) 안에서도 '파오'와 '보리 록'은 다른 피규어입니다.
    // 브랜드·품목 같은 일반 단어만 겹치고, 양쪽 다 구분되는 이름을 갖고 있는데 서로 다르면 다른 상품입니다.
    const da = usedDistinctTokens(rep), db = usedDistinctTokens(x);
    if (da.size && db.size && ![...da].some(t => db.has(t))) return false;
    return ratio <= 3.2;
  }
  const codeHit = [...a.codes].some(c => b.codes.has(c));
  if (codeHit) return ratio <= 3;
  if (a.nums.size || b.nums.size || a.codes.size || b.codes.size) return false;
  // 이름만 겹칠 때는 '품목 단어'만 같은 매물(예: 젤리캣 인형 vs 산리오 인형)도 다른 상품으로 봅니다.
  const ta = usedTokensOf(rep), tb = usedTokensOf(x);
  let coreHit = 0;
  for (const t of ta) if (tb.has(t) && !USED_GENERIC_TOKENS.has(t)) coreHit++;
  if (!coreHit) return false;
  if (!usedSimilarTokens(ta, tb)) return false;
  // 이름만 겹칠 때는 가격 차이도 더 보수적으로 봅니다(같은 상품인데 가격이 2배 넘게 벌어지는 경우는 드뭄).
  return ratio <= 2.2;
}

// 브랜드·품목을 빼고 '그 상품만을 가리키는' 낱말(캐릭터명·모델명 등)을 골라냅니다.
const USED_BRAND_TOKENS = new Set(
  ("레고 lego 스타워즈 마블 dc 반다이 bandai 건담 건프라 프라모델 피규어 닌텐도 포켓몬 유희왕 원피스 드래곤볼 " +
   "울트라맨 가면라이더 해리포터 디즈니 지브리 산리오 짱구 미니피규어 미피 세트 정품 판매합니다 팝니다 중고 급처 일괄")
    .split(" ")
);
function usedDistinctTokens(x) {
  const out = new Set();
  for (const t of usedTokensOf(x)) {
    if (USED_GENERIC_TOKENS.has(t) || USED_BRAND_TOKENS.has(t)) continue;
    if (/^\d+$/.test(t)) continue;
    out.add(t);
  }
  return out;
}

function usedEntryQuery(entry) {
  if (!entry._q) entry._q = usedSearchQuery(entry.rep);
  return entry._q;
}

function usedPoolFor(entry) {
  const hit = USED_EXTRA.get(usedEntryQuery(entry));
  const extra = hit && hit.items;
  const pool = extra && extra.length ? USED_ITEMS.concat(extra) : USED_ITEMS;
  // 2026-12-12 QA(항목 10): 보강 조회 결과에 섞인 구매글·사기 신고글은 '다른 매물' 비교에서도 빼냅니다.
  return pool.filter(x => x && x.title && !isWantedPost(x.title) && !isScamPost(x.title) && !isUsedNoise(x.title));
}

// 플랫폼별로 같은 상품 매물을 낮은 가격순으로 모읍니다. (본인 플랫폼 매물은 항상 포함)
function usedMatchCandidates(entry) {
  const rep = entry.rep;
  const by = { daangn: [], joongna: [], bunjang: [] };
  for (const x of usedPoolFor(entry)) {
    if (!x || !x.price || !by[x.platform]) continue;
    if (x.id !== rep.id && !usedSameProduct(x, rep)) continue;
    by[x.platform].push(x);
  }
  // 2026-12-10 수정: 대표 매물을 맨 앞으로 끌어올리면 '최저' 칸이 그 매물 가격으로 채워져
  // 같은 목록에 더 싼 행이 있어도(예: 11388 당근 530,000·550,000원) 최저가가 틀렸습니다.
  // 몰별 목록은 가격 오름차순 그대로 두고, 몰별/전체 최저가는 이 목록의 실제 최솟값을 씁니다.
  for (const p of Object.keys(by)) by[p].sort((a, b) => a.price - b.price);
  return by;
}

function usedPlatformPicks(entry) {
  if (entry && entry._picks) return entry._picks;
  const by = usedMatchCandidates(entry);
  const picks = ["daangn", "joongna", "bunjang"].map(p => ({ platform: p, item: by[p][0] || null, list: by[p] }));
  if (entry) entry._picks = picks;
  return picks;
}

function usedPlatformCount(entry) {
  const n = usedPlatformPicks(entry).filter(p => p.item).length;
  entry._cmpN = n;
  return n;
}

// 카드 헤드라인·상세 대표·3사 스트립 최저가가 모두 같은 매물을 가리키도록 한 곳에서 고릅니다.
// (같은 상품으로 묶인 그룹만 플랫폼별 최저를 비교합니다 — 이름만 비슷한 다른 매물은 대표 가격을 덮지 않습니다.)
function usedHeadItem(entry) {
  if (!entry) return null;
  const rep = entry.rep;
  if (!rep || !entry.group || !Array.isArray(entry.group.items) || entry.group.items.length < 2) return rep;
  const picks = usedPlatformPicks(entry);
  const items = [];
  picks.forEach(c => { if (c && c.item && Number(c.item.price) > 0) items.push(c.item); });
  const normal = items.filter(x => !usedDefectItem(x.title));
  const pool = normal.length ? normal : items;
  if (!pool.length) return rep;
  pool.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  return pool[0];
}

// 예약금·미끼 매물 보정: 같은 검색 안에서 시세 중앙값보다 터무니없이 싼 고가 품목은
// 목록에서 빼거나 뒤로 내린다. (예: RTX 5080 10,000원 = 예약금·미끼 매물)
const USED_HIGH_VALUE_RE = /그래픽카드|지포스|rtx|gtx|라데온|라이젠|스레드리퍼|맥북|아이패드|갤럭시\s*탭|스위치|플스|ps5|아이폰|레고|핫토이|건담|피규어|모니터|oled|에어팟|미러리스|카메라/i;
function usedBaitAdjust(list) {
  const items = Array.isArray(list) ? list : [];
  if (items.length < 4) return items;
  // 같은 종류(그래픽카드·레고·게임기…) 안에서 시세를 비교한다.
  const buckets = new Map();
  for (const x of items) {
    const cls = usedClass(x);
    if (!buckets.has(cls)) buckets.set(cls, []);
    buckets.get(cls).push(x);
  }
  const drop = new Set();
  const demote = new Set();
  for (const [, group] of buckets) {
    const prices = group.map(x => Number(x.price) || 0).filter(p => p >= 3000).sort((a, b) => a - b);
    if (prices.length < 3) continue;
    const med = usedMedian(prices);
    if (!med || med < 30000) continue;
    for (const x of group) {
      const p = Number(x.price) || 0;
      if (!USED_HIGH_VALUE_RE.test(String(x.title || ""))) continue;
      if (p < med * 0.08) drop.add(x);           // 예약금·미끼 가격 → 제외
      else if (p < med * 0.22) demote.add(x);    // 의심 → 후순위
    }
  }
  if (!drop.size && !demote.size) return items;
  return items.filter(x => !drop.has(x) && !demote.has(x)).concat(items.filter(x => demote.has(x)));
}

function usedTrimPrices(list) {
  const s = [...list].sort((a, b) => a - b);
  if (s.length < 3) return s;
  const med = usedMedian(s);
  const kept = s.filter(p => p >= med * 0.35 && p <= med * 2.6);
  return kept.length >= 2 ? kept : s;
}

function usedStripFor(entry) {
  const rep = entry.rep;
  const picks = usedPlatformPicks(entry);
  const filled = picks.filter(c => c.item);
  const prices = filled.map(c => c.item.price);
  // 2026-12-12 3차 QA(버그 3): 대표 매물 가격은 항상 비교 범위 안에 있도록 범위에 함께 넣습니다.
  // (대표 95,000원 ↔ 범위 40,000~85,900원처럼 대표가가 범위 밖에 있던 문제)
  if (Number(rep.price) > 0) prices.push(Number(rep.price));
  const min = prices.length ? Math.min(...prices) : 0;
  const max = prices.length ? Math.max(...prices) : 0;
  const many = filled.length >= 2 && min < max;
  // 같은 상품으로 묶인 그룹인지 — 그룹이 아니면 다른 판매처의 '다른 매물'을 비교한 것이라
  // 카드 가격과 헤더 최저가가 어긋나 보입니다(2026-12-10 제보: 10218 180,000원 ↔ 헤더 73,000원).
  const isGroup = !!(entry.group && Array.isArray(entry.group.items) && entry.group.items.length >= 2);
  const q = usedEntryQuery(entry);
  const label = entry.group && entry.group.label ? entry.group.label : "";
  const savePct = many && isGroup ? Math.max(1, Math.round((1 - min / max) * 100)) : 0;
  const cap = isGroup
    ? `${filled.length}곳 비교${many ? ` · ${fmt(min)}~${fmt(max)}` : ""}`
    : (filled.length >= 2 ? `다른 매물 ${filled.length}곳` : `1곳 확인`);
  // '-50%'처럼 할인율로 읽히던 표기는 '몰 간 가격차'로 이름을 바꿉니다(2026-12-12 QA 버그 7).
  return `<div class="used-strip" data-strip="${esc(entry.uid || "")}">
    <div class="used-strip-cap"><b>${esc(label || "3사 시세")}</b><i>${savePct > 0 ? `<em>가격차 ${savePct}%</em> ` : ""}${esc(cap)}</i></div>
    <div class="used-strip-chips">${picks.map(c => {
      const p = USED_PLATFORMS[c.platform];
      if (!c.item) {
        return `<a class="used-chip empty" href="${esc(usedSearchUrl(c.platform, q))}" target="_blank" rel="noopener" title="${esc(p.full)}에서 ‘${esc(q)}’ 검색">
          <span class="used-chip-plat"><span class="used-dot ${p.cls}"></span><span class="used-chip-name">${esc(p.name)}</span></span>
          <span class="used-chip-price">검색 ›</span>
        </a>`;
      }
      const isBest = isGroup && (!many || c.item.price === min);
      const gap = isBest ? 0 : c.item.price - min;
      const chipLabel = isBest
        ? `${p.full} ${fmt(c.item.price)} 최저가, 원문 열기`
        : (isGroup
          ? `${p.full} ${fmt(c.item.price)} 최저가보다 ${fmt(gap)} 높음, 원문 열기`
          : `${p.full} ${fmt(c.item.price)} 다른 매물, 원문 열기`);
      return `<a class="used-chip ${isBest ? "best" : ""}" href="${esc(safeUrl(c.item.url))}" target="_blank" rel="noopener" title="${esc(c.item.title)}" aria-label="${esc(chipLabel)}">
        <span class="used-chip-plat"><span class="used-dot ${p.cls}"></span><span class="used-chip-name">${esc(p.name)}</span>${isBest ? `<em class="used-chip-best">최저</em>` : ""}</span>
        <span class="used-chip-price">${fmt(c.item.price)}</span>
      </a>`;
    }).join("")}</div>
  </div>`;
}

function usedCardHtml(entry, idx) {
  // 카드 플랫폼·가격·썸네일은 아래 3사 스트립의 최저 칩과 같은 단일 소스(usedHeadItem)를 씁니다.
  const x = usedHeadItem(entry) || entry.rep;
  const isGroup = !!(entry.group && Array.isArray(entry.group.items) && entry.group.items.length >= 2);
  const cardPrice = Number(x.price) || 0;
  const isGroupLow = isGroup && cardPrice < (Number(entry.rep && entry.rep.price) || 0);
  const inCmp = usedCmpIds.includes(x.id);
  const thumb = x.thumb
    ? `<img src="${esc(x.thumb)}" alt="" loading="${idx < 4 ? "eager" : "lazy"}" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()" />`
    : "";
  const deal = entry.deal
    ? `<span class="used-deal" title="${esc(entry.deal.title)}">평균보다 -${entry.deal.pct}%</span>`
    : "";
  const p = USED_PLATFORMS[x.platform];
  const meta = [p ? p.full : "중고", x.status || "중고", x.region].filter(Boolean).join(" · ");
  return `<article class="used-row" data-uid="${esc(entry.uid || "")}">
    <div class="used-row-in">
      <a class="used-row-main" href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener" onclick="return kdOpenUsed('${jsq(entry.uid || "")}')">
        <div class="used-row-thumb">${thumb}</div>
        <div class="used-row-body">
          <div class="used-row-title">${esc(x.title)}</div>
          <div class="used-row-meta">${esc(meta)}</div>
          <div class="used-row-price">${fmt(cardPrice)}${isGroupLow ? `<span class="used-row-min">최저</span>` : ""}${deal}</div>
        </div>
      </a>
      <button class="used-row-cmp ${inCmp ? "on" : ""}" type="button" aria-pressed="${inCmp}" title="비교함에 담기" aria-label="비교함에 담기" onclick="toggleUsedCmp('${jsq(x.id)}')">${icon("scale", 14)}<span>${inCmp ? "비교중" : "비교"}</span></button>
    </div>
    ${usedStripFor(entry)}
    ${kdUsedCardAffHtml(entry)}
  </article>`;
}

function usedSkeletonHtml() {
  const note = USED_QUERY ? `‘${esc(USED_QUERY)}’ 중고 매물을 찾고 있어요` : "중고 매물을 찾고 있어요";
  const head = `<div class="skel-note"><span class="skel-dot"></span><span>${note}</span></div>`;
  return head + Array.from({ length: 6 }).map(() =>
    `<article class="used-card skel-card"><div class="skel-img"></div><div style="flex:1;min-width:0;"><div class="skel-line"></div><div class="skel-line short"></div><div class="skel-line tiny"></div></div></article>`
  ).join("");
}

function usedRecoScore(x) {
  const t = String(x.title || "");
  let s = 0;
  if (/rtx|지포스|그래픽카드|라데온|gtx/i.test(t)) s += 48;
  if (/건담|건프라|메탈빌드|프라모델/.test(t)) s += 42;
  if (/핫토이|마블|피규어|넨도로이드|반프레스토/.test(t)) s += 36;
  if (/스위치|플스|ps5|닌텐도|xbox/i.test(t)) s += 34;
  if (/레고/.test(t)) s += 26;
  if (/스타워즈|테크닉|UCS|모듈러|아이콘/.test(t)) s += 12;
  if (FEMALE_MODE) {
    if (FEM_KEY_RE.test(t)) s += 120;
    if (FEM_MALE_RE.test(t)) s -= 60;
    // 인팜·백참·가챠·감성 데스크 주변기기는 중고 탭에서도 먼저 보이게.
    if (/치이카와|하치와레|산리오|시나모롤|쿠로미|포차코|헬로키티|블루록|blue\s*lock/i.test(t)) s += 90;
    if (/라부부|크라이베이비|팝마트|몬치치|미피|백참|치이카와|젤리캣|실바니안|시나모롤|쿠로미|포차코|스티치|커비/i.test(t)) s += 60;
    if (femNoiseTitle(t, activeCat === "pc" ? "pc" : "used")) s -= 240;
  } else if (FANDOM_BLOCK_RE.test(t)) s -= 160;
  s -= Math.min(18, Math.log10((Number(x.price) || 0) + 10) * 3.5);
  return s;
}

function usedClass(x) {
  const t = String(x.title || "");
  if (/rtx|지포스|그래픽카드|라데온|gtx/i.test(t)) return "gpu";
  if (/건담|건프라|메탈빌드|프라모델|핫토이|피규어|넨도로이드|반프레스토|마블|스타워즈/.test(t)) return "figure";
  if (/스위치|플스|ps5|닌텐도|xbox/i.test(t)) return "console";
  if (/레고/.test(t)) return "lego";
  return "etc";
}

// 여성 중고 추천순 1~5번은 항상 여성 취향(치이카와·산리오·실바니안·젤리캣·라부부·팝마트·가챠·레고 보태니컬/프렌즈/동물의숲)으로.
const FEM_USED_TOP_RE = /치이카와|ちいかわ|하치와레|우사기|모몬가|쿠리만쥬|몬몬가|산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|실바니안|젤리캣|라부부|크라이베이비|팝마트|몬치치|미피|가챠|가샤|캡슐|쿠지|레고\s*(?:보태니컬|플라워|프렌즈|동물의\s*숲)/i;
function diversifyEntries(entries) {
  const w = e => ((e._cmpN || 1) >= 3 ? 54 : (e._cmpN || 1) === 2 ? 34 : 0) + (e.group ? 10 : 0);
  const sorted = [...entries].sort((a, b) =>
    ((usedRecoScore(b.rep) + w(b)) - (usedRecoScore(a.rep) + w(a))) || (a.rep.price - b.rep.price)
  );
  if (FEMALE_MODE) {
    const fem = [];
    const rest = [];
    for (const e of sorted) (FEM_USED_TOP_RE.test(String((e.rep && e.rep.title) || "")) ? fem : rest).push(e);
    return fem.concat(rest);
  }
  const buckets = new Map([["lego", []], ["gpu", []], ["figure", []], ["console", []], ["etc", []]]);
  for (const e of sorted) buckets.get(usedClass(e.rep)).push(e);
  const out = [];
  const limit = Math.min(24, sorted.length);
  let progressed = true;
  while (out.length < limit && progressed) {
    progressed = false;
    for (const key of ["lego", "gpu", "figure", "console", "etc"]) {
      const b = buckets.get(key);
      if (b.length && out.length < limit) { out.push(b.shift()); progressed = true; }
    }
  }
  const used = new Set(out);
  return out.concat(sorted.filter(e => !used.has(e)));
}

function renderUsed() {
  if (!usedMode) return;
  document.documentElement.classList.add("used-mode");
  const list = document.getElementById("list");
  if (!list) return;
  list.classList.add("used-list");
  if (typeof kdSyncListChrome === "function") kdSyncListChrome();
  renderUsedBar();
  const metaEl = document.getElementById("listMetaText");
  const moreWrap = document.getElementById("liveMoreWrap");
  if (moreWrap) moreWrap.style.display = "none";
  if (USED_LOADING && !USED_ITEMS.length) {
    if (metaEl) metaEl.innerHTML = `중고 매물 불러오는 중…`;
    list.innerHTML = usedSkeletonHtml();
    return;
  }
  // 같은 데이터·같은 정렬이면 묶음·할인 계산 결과를 재사용합니다(수백 건을 매번 다시 묶지 않게).
  const usedBuildKey = [usedPlatform, usedSortMode, activeCat, activeSub, activeSub3, USED_QUERY || "",
    USED_ITEMS.length, (USED_ITEMS[0] && USED_ITEMS[0].id) || ""].join("|");
  let entries;
  let arr;
  let built;
  const usedBuildCache = window.__usedBuildCache;
  if (usedBuildCache && usedBuildCache.key === usedBuildKey) {
    entries = usedBuildCache.entries;
    arr = usedBuildCache.arr || [];
    built = usedBuildCache.built || { groups: [], taken: new Set() };
    window.__usedEntryCount = entries.length;
  } else {
    arr = usedBaitAdjust(USED_ITEMS.filter(x => usedPlatform === "all" || x.platform === usedPlatform));
    built = buildUsedGroups(arr);
    entries = built.groups.map(g => ({ group: g, rep: g.rep, _cmpN: new Set(g.items.map(x => x.platform)).size }));
    for (const x of arr) if (!built.taken.has(x.id)) entries.push({ group: null, rep: x, _cmpN: 1 });
    if (usedSortMode === "low") entries.sort((a, b) => a.rep.price - b.rep.price);
    else if (usedSortMode === "high") entries.sort((a, b) => b.rep.price - a.rep.price);
    else entries = diversifyEntries(entries);
    // 2026-12-12 탭 전환 렉: 300건 전체에 대하 '평균보다 -n%' 계산은 화면에 보이는
    // 카드만 하도록 아래(visible)로 미뤘습니다. 예전에는 중고 탭을 열 때마다 전체를 훑어
    // 4x 스로틀 기준 0.8초를 메인 스레드에서 보냈습니다.
    let uidSeq = 0;
    for (const e of entries) e.uid = "u" + (uidSeq++);
    try { window.__usedBuildCache = { key: usedBuildKey, entries: entries, arr: arr, built: built }; } catch (eUC) {}
    window.__usedEntryCount = entries.length;
  }
  // 무한 스크롤 판단 기준: 플랫폼 필터까지 끝난 뒤 실제로 그릴 수 있는 매물 수
  window.__usedEntryCount = entries.length;
  if (metaEl) {
    const scope = USED_PLATFORMS[usedPlatform] ? USED_PLATFORMS[usedPlatform].full : "3사";
    if (USED_LOADING) {
      metaEl.innerHTML = USED_QUERY ? `‘${esc(USED_QUERY)}’ 중고 매물 찾는 중…` : "중고 매물 불러오는 중…";
    } else {
      const head = USED_QUERY
        ? `‘${esc(USED_QUERY)}’ 중고 <strong>${arr.length}</strong>개 매물`
        : `중고 <strong>${arr.length}</strong>개 매물`;
      metaEl.innerHTML = `${head}${built.groups.length ? ` · 동일상품 ${built.groups.length}건` : ""} · ${scope} 실시간`;
    }
  }
  const visible = entries.slice(0, displayLimit);
  for (const e of visible) {
    if (e.deal === undefined) { try { e.deal = usedDealFor(e, arr); } catch (eDl) { e.deal = null; } }
  }
  USED_RENDERED = visible;
  USED_BY_UID = {};
  for (const e of visible) USED_BY_UID[e.uid] = e;
  // 무한 스크롤로 뒤에 20개가 붙을 때는 앞쪽 행을 다시 그리지 않고 새 행만 덧붙입니다(사진·스크롤 깜빡임 방지).
  const usedViewKey = [usedPlatform, usedSortMode, activeCat, activeSub, activeSub3, USED_QUERY || ""].join("|");
  // 가격·제목까지 키에 넣어, 값이 실제로 바뀜 때만 다시 그립니다.
  const rowKeys = visible.map(e => String(e.rep.platform || "") + "|" + String(e.rep.id || e.rep.url || e.rep.title || "") + "|" + String(e.rep.price || 0));
  const prevUsedPaint = window.__usedPaint || null;
  const usedAppend = !!prevUsedPaint && prevUsedPaint.view === usedViewKey &&
    prevUsedPaint.keys.length > 0 && prevUsedPaint.keys.length < rowKeys.length &&
    prevUsedPaint.keys.every((k, i) => k === rowKeys[i]);
  // 2026-12-12 탭 전환 렉: 같은 화면·같은 매물·같은 가격이면 innerHTML을 다시 직지 맙니다.
  // (중고를 오를 때마다 20행을 전체 재생성해 "3사 비교" 스트립까지 다시 그리던 비용)
  const sameUsedRows = !!prevUsedPaint && prevUsedPaint.view === usedViewKey &&
    prevUsedPaint.keys.length === rowKeys.length && prevUsedPaint.keys.every((k, i) => k === rowKeys[i]);
  let usedDomSame = false;
  if (sameUsedRows) {
    try {
      const first = list.firstElementChild;
      usedDomSame = !!(first && first.classList && first.classList.contains("used-row")) &&
        !list.querySelector(".skel-card, .empty-box");
    } catch (eDS) { usedDomSame = false; }
  }
  if (usedAppend) {
    const start = prevUsedPaint.keys.length;
    const tmp = document.createElement("div");
    tmp.innerHTML = visible.slice(start).map(usedCardHtml).join("");
    const frag = document.createDocumentFragment();
    while (tmp.firstChild) frag.appendChild(tmp.firstChild);
    list.appendChild(frag);
    kdMarkAppended(list, start);
    kdImgSweep(list);
  } else if (usedDomSame) {
    // 그대로 보여 주기만 합니다(다시 그리지 않음).
  } else {
    list.innerHTML = visible.map(usedCardHtml).join("") || `<div class="empty-box">${USED_ERROR ? "중고 매물을 불러오지 못했습니다.<br/>잠시 후 다시 시도해 주세요." : `‘${esc(usedLabel)}’ 중고 매물이 없습니다.<br/>다른 카테고리나 검색어로 찾아보세요.`}</div>`;
  }
  window.__usedPaint = { view: usedViewKey, keys: rowKeys };
  scheduleUsedEnrich();
  const viewKey = `used|${usedPlatform}|${activeCat}|${activeSub}|${activeSub3}|${usedSortMode}`;
  if (window._viewKey !== viewKey && !usedDomSame) {
    window._viewKey = viewKey;
    list.classList.remove("view-enter");
    void list.offsetWidth;
    list.classList.add("view-enter");
  }
  // 매물이 있으면 하단 센티널을 항상 살려 둡니다(화면에 보여 준 뒤 더 받아올 게 있는지 계속 확인).
  if (arr.length > 0) {
    const more = document.getElementById("liveMoreWrap");
    if (more) more.style.display = "block";
  }
  renderNavBadges();
  renderUsedCmpBar();
  window.__kdUsedReady = !USED_LOADING && !!(visible && visible.length);
  // 1번째 매물이 정해진 뒤 '새 상품 최저가' 줄을 다시 채웁니다(검색어 없이 기본 목록일 때).
  try { kdRenderUsedAffLine(); } catch (eAffU) {}
}

/* ---- 상품별 3사 보강 조회: 보이는 카드부터 조용히 3사 가격을 채웁니다 ---- */
function usedStrongQuery(rep) {
  const info = usedModelInfo(rep.title);
  if (info.gpu || info.nums.size || info.codes.size) return true;
  return usedTokensOf(rep).size >= 3;
}

function scheduleUsedEnrich() {
  clearTimeout(scheduleUsedEnrich._t);
  scheduleUsedEnrich._t = setTimeout(() => { usedEnrichVisible(); }, 350);
}

async function usedFetchExtra(q, force) {
  if (!q) return null;
  const hit = USED_EXTRA.get(q);
  if (!force && hit && Date.now() - hit.at < 6 * 60 * 1000) return hit.items;
  const running = USED_EXTRA_STATE.get(q);
  if (running && running.promise) {
    try { return await running.promise; } catch (e) { return null; }
  }
  const promise = (async () => {
    const r = await fetch(`${usedApiBase()}/api/used?q=${encodeURIComponent(q)}`);
    if (!r.ok) throw new Error("used_" + r.status);
    const data = await r.json();
    const extraNoise = USED_CAT_EXTRA_NOISE[activeCat];
    const items = (data.items || []).filter(x => {
      const t = String(x.title || "");
      const p = Number(x.price) || 0;
      if (!t || !p || !x.platform) return false;
      if (isBaitPrice(p) || isKnockoffTitle(t) || isUsedNoise(t) || isWantedPost(t) || isScamPost(t) || (!FEMALE_MODE && FANDOM_BLOCK_RE.test(t))) return false;
      if (FEMALE_MODE && femNoiseTitle(t, activeCat === "pc" ? "pc" : "used")) return false;
      if (extraNoise && extraNoise.test(t)) return false;
      if (!USED_QUERY && activeCat === "figure" && !figureSubOwnsTitleWords() && FIGURE_NOISE_RE.test(t)) return false;
      if (!USED_QUERY && activeCat === "card" && CARD_NOISE_RE.test(t)) return false;
      return true;
    }).map(x => Object.assign({}, x, {
      id: x.id || `ex-${x.platform}-${String(x.url || "").slice(-24)}`,
      price: Number(x.price) || 0
    }));
    USED_EXTRA.set(q, { at: Date.now(), items });
    return items;
  })();
  USED_EXTRA_STATE.set(q, { promise });
  promise.finally(() => {
    const st = USED_EXTRA_STATE.get(q);
    if (st && st.promise === promise) USED_EXTRA_STATE.delete(q);
  }).catch(() => {});
  try { return await promise; } catch (e) { return null; }
}

function usedPaintEntry(entry) {
  if (!entry || !entry.uid) return;
  const strip = document.querySelector(`#list [data-strip="${entry.uid}"]`);
  if (strip) strip.outerHTML = usedStripFor(entry);
}

async function usedEnrichVisible() {
  if (!usedMode || USED_LOADING) return;
  const targets = USED_RENDERED.filter(e => !e._enriched && e.rep && e.rep.price && usedStrongQuery(e.rep));
  if (!targets.length) return;
  const my = ++usedEnrichSeq;
  const token = usedToken;
  let idx = 0;
  let gained = false;
  const worker = async () => {
    while (idx < targets.length) {
      const e = targets[idx++];
      if (my !== usedEnrichSeq || token !== usedToken || !usedMode) return;
      e._enriched = true;
      const before = usedPlatformCount(e);
      const q = usedEntryQuery(e);
      const items = await usedFetchExtra(q);
      if (my !== usedEnrichSeq || token !== usedToken || !usedMode) return;
      if (items && items.length) {
        usedPaintEntry(e);
        if (usedPlatformCount(e) > before) gained = true;
        if (usedDetailEntry && usedDetailEntry.rep.id === e.rep.id) renderUsedDetail(false);
      }
    }
  };
  const workers = Math.min(4, targets.length);
  await Promise.all(Array.from({ length: workers }, worker));
  if (my !== usedEnrichSeq || token !== usedToken || !usedMode) return;
  if (gained && !usedResortDone && Date.now() - usedLoadAt < 15000 && window.scrollY < 160 && !document.querySelector(".modal-bg.open")) {
    usedResortDone = true;
    renderUsed();
  }
}

/* ---- 중고 상품 3사 시세 상세 모달 ---- */
window.kdOpenUsed = function (uid) {
  const e = USED_BY_UID[uid];
  if (!e) return true;
  openUsedDetail(e);
  return false;
};

function usedDetailStats(entry, picks) {
  // 몰별 '대표 1건'이 아니라 그 몰 목록에 실제로 있는 유효 매물 행 전체로 시세를 계산합니다.
  // (대표 매물 가격이 3사 최저로 올라가 더 싼 행을 무시하던 문제 — 2026-12-10 제보 11388)
  const all = [];
  picks.forEach(c => (c.list || []).forEach(x => { const p = Number(x && x.price) || 0; if (p > 0) all.push(p); }));
  const s = usedTrimPrices(all);
  const now = Number(entry.rep.price) || 0;
  const low = s.length ? Math.min(...s) : now;
  const high = s.length ? Math.max(...s) : now;
  const avg = s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length) : now;
  const total = picks.reduce((n, c) => n + c.list.length, 0);
  return { low, high, avg, n: all.length, cut: all.length - s.length, total };
}

// ── 중고 상세: '동일 상품 신품 최저가' 참고 배지 (2026-12-08) ───────────────────────
// 오매칭이 신뢰를 깨므로 3단 검수를 통과한 경우에만 한 줄을 보여 줍니다.
//  ① 모델번호(4~6자리) 동일 or 핵심 토큰 고도 일치  ② 벌크·부품·파손 매물 제외 + 가격 3배 컷
//  ③ 실제 이미지·유효한 제휴/몰 URL이 있는 신품만
const NEW_REF_STOPWORDS = new Set(["레고", "lego", "피규어", "인형", "정품", "미개봉", "새상품", "판매", "한정", "특가", "세트", "박스", "상품", "제품", "중고", "급처", "가격", "무료배송"]);
const NEW_REF_BLOCK_RE = /벌크|조립\s*(?:만|완료|품)|부품|피규어만|박스만|설명서|파손|정크|가품|호환|짝퉁|레진|도색\s*완료|커스텀|단품만|키링만|비품/i;
const NEW_REF_APPAREL_NOISE_RE = /스카프|머플러|블라우스|원피스|가디건|슬랙스|청바지|운동화|스니커즈|구두|선크림|화장품|립스틱|향수|사료|간식/i;
// '신품 최저가'에 끼면 안 되는 후보: 중고·리퍼 매물, 그리고 본품이 아닌 케이스·진열장·보관함·부속품.
// (레고 42130 ↔ '42130 아크릴 케이스 장식장'이 신품으로 붙던 오매칭)
const NEW_REF_NOISE_RE = /중고|리퍼|리퍼비시|반품|전시품|개봉품|사용감|아크릴\s*(?:케이스|진열|장식)|진열장|장식장|보관함|방진|거치대|보호\s*(?:필름|커버|캡)|케이스만|스티커만|설명서만|피규어만|부품만|포함되지\s*않|미포함|불포함|별매|\bLED\b|램프|발광|라이트\s*(?:업|키트)/i;
// 하드코딩 시드(ITEMS)인지 — 같은 점수면 실시간/제휴 상품을 우선합니다.
function isSeedItem(it) {
  return /^(?:\d{5}|pc-|tab-|tv-|sw2-|ps5-|fig-)/.test(String((it && it.id) || ""));
}function isAdLikeItem(it) {
  // 광고(스폰서) 카드는 '이 제품 신품 최저가'의 후보가 아닙니다.
  if (!it) return true;
  if (it.isAd || it.ad || it.adCard || it.sponsor || it.sponsored || it.isSponsored) return true;
  if (/^(?:ad|ads|sponsor)[-_]/i.test(String(it.id || ""))) return true;
  return false;
}
function newRefTokens(title) {  return String(title || "").split(/[^0-9a-zA-Z가-힣]+/).filter(w => w.length >= 2 && !NEW_REF_STOPWORDS.has(w.toLowerCase()));
}
function findNewOfferForUsed(usedTitle, usedPrice) {
  const t = String(usedTitle || "");
  const up = Number(usedPrice) || 0;
  if (!t || NEW_REF_BLOCK_RE.test(t)) return null;
  const models = (t.match(/\b\d{4,6}\b/g) || []).filter(m => !/^(?:19|20)\d\d$/.test(m));
  const toks = newRefTokens(t);
  if (!models.length && toks.length < 2) return null; // 신호가 부족하면 아예 미노출
  // 모델번호만 같은 다른 상품(예: 'M 1000 RR'의 1000 ↔ 앤커 보조배터리 1000)을 막기 위해
  // 브랜드·제품명 낱말도 최소 1~2개는 겹쳐야 합니다.
  const needShared = Math.min(2, Math.max(1, toks.length - 1));
  let best = null;
  for (const it of allItems().concat(NEW_REF_EXTRA)) {
    if (!it || !it.id || String(it.id).startsWith("used-")) continue;
    if (isAdLikeItem(it)) continue; // 광고(스폰서) 카드는 신품 최저가 후보가 아닙니다.
    const now = Number(it.now) || 0;
    if (now < 1000) continue;
    const nt = String(it.title || "");
    if (!nt || NEW_REF_BLOCK_RE.test(nt) || NEW_REF_APPAREL_NOISE_RE.test(nt)) continue;
    // 중고·리퍼 매물이나 본품이 아닌 케이스·진열장·부속품은 '신품 최저가'가 아닙니다.
    if (NEW_REF_NOISE_RE.test(nt) && !NEW_REF_NOISE_RE.test(t)) continue;
    // ③ 실제 이미지·유효한 구매 URL이 있는 신품만
    if (!hasRealImage(it)) continue;
    const buy = dropBuyTarget(it);
    if (!/^https?:/i.test(String((buy && buy.url) || ""))) continue;
    // ④ 상세로 열 수 없는 항목(잠깐 불러온 외부 후보 등)은 배지를 달지 않습니다 — '보러가기'가 깨지지 않게.
    if (!findItem(it.id) && NEW_REF_EXTRA.indexOf(it) < 0) continue;
    // ② 가격이 3배 이상 벌어지면 다른 상품으로 봅니다.
    if (up > 0 && (now > up * 3 || now * 3 < up)) continue;
    const ntLow = nt.toLowerCase();
    const shared = toks.filter(w => ntLow.indexOf(String(w).toLowerCase()) >= 0).length;
    if (shared < needShared) continue;
    let score = 0;
    if (models.length) {
      // ① 모델번호가 있으면 반드시 독립 경계로 일치해야 하며(A42178 등 차단), 레고 매물은 신품도 레고여야 합니다.
      if (/레고|lego/i.test(t) && !/레고|lego/i.test(nt)) continue;
      const hit = models.some(m => new RegExp("(?:^|[^0-9a-zA-Z])" + m + "(?:[^0-9a-zA-Z]|$)").test(nt));
      if (!hit) continue;
      score = 100 + shared;
    } else {
      const hits = shared;
      // 짧은 제목(3~4낱말)은 사실상 모든 낱말이 겹쳐야 같은 상품입니다
      // (예: '닌텐도 스위치 라이트 옐로우' ↔ 게임 카트리지, 'bmw s1000rr 브레이크 패드' ↔ 레버).
      const needHits = toks.length <= 4 ? toks.length : Math.max(2, Math.ceil(toks.length * 0.7));
      if (hits < needHits) continue;
      // 버전 숫자(피파 19 ↔ 피파 24)가 다르면 다른 상품입니다.
      const verNums = (t.match(/(?:^|[^0-9])(\d{2,3})(?=[^0-9]|$)/g) || []).map(x => String(x).replace(/[^0-9]/g, "")).filter(Boolean);
      if (verNums.length) {
        const verOk = verNums.some(n => new RegExp("(?:^|[^0-9])" + n + "(?:[^0-9]|$)").test(nt));
        if (!verOk) continue;
      }
      score = hits * 10 - Math.abs(nt.length - t.length) * 0.01;
    }
    if (!best || score > best.score || (Math.abs(score - best.score) < 1e-9 && isSeedItem(best.it) && !isSeedItem(it))) best = { it, score, url: buy.url };
  }
  // 2027-01-01 Wave 1 — 4단계 가드(제외어·가격 안전핀 0.35~1.15·검증 URL)를 최종 통과한 후보만 남깁니다.
  if (best && typeof KD_MATCH !== "undefined" && KD_MATCH && KD_MATCH.guard) {
    try {
      var g = KD_MATCH.guard(t, up, {
        title: String(best.it.title || ""),
        total: Number(best.it.now) || 0,
        url: best.url,
        offerCount: best.it.offerCount != null ? Number(best.it.offerCount) : null
      });
      if (!g || !g.ok) best = null;
    } catch (eG) { best = null; }
  }
  return best;
}
function usedNewRefHtml(entry) {
  const match = findNewOfferForUsed(entry && entry.rep && entry.rep.title, entry && entry.rep && entry.rep.price);
  if (!match) return "";
  // 실제로 열 수 없는 상품에는 배지를 달지 않습니다.
  // (배지를 눌렀는데 '상품 정보를 찾을 수 없습니다'가 뜨는 끊긴 연결 방지)
  let openable = false;
  try { openable = !!findItem(match.it.id); } catch (eOp) { openable = false; }
  if (!openable) return "";
  // 배지 금액과 상세 금액이 어깋나지 않게, 카드·상세와 똑같은 기준(배송비 포함 총액)으로 맞춥니다.
  try { syncItemNow(match.it); } catch (eSN) {}
  const np = Number(match.it.now) || 0;
  const up = Number(entry.rep.price) || 0;
  if (!np || !up) return "";
  const diff = np - up;
  const diffTxt = diff > 0 ? `중고보다 ${fmt(diff)} 비싸요` : diff < 0 ? `중고보다 ${fmt(-diff)} 저렴해요` : "같은 가격";
  const bridgeRel = (typeof KD_MATCH !== "undefined" && KD_MATCH && KD_MATCH.relation) ? KD_MATCH.relation(np, up) : (np < up ? "reversal" : "similar");
  if (!bridgeRel) return "";
  const bridgeHead = bridgeRel === "reversal" ? "지금 신품이 더 쌈" : "비슷한 가격 신품 보기";
  return `<div class="used-dt-newref">
    <span class="unr-ico" aria-hidden="true">${icon("bulb", 14)}</span>
    <span class="unr-body"><b>${bridgeHead}</b> · 신품 최저가 <strong>${fmt(np)}</strong> <em>(${diffTxt})</em></span>
    <button class="unr-go" type="button" onclick="event.stopPropagation();closeUsedDetailAndOpen('${jsq(match.it.id)}')">보러가기 ${icon("arrowRight", 12)}</button>
  </div>`;
}
// 중고 매물 제목으로 신품을 한 번 더 찾아 둡니다(모델번호가 있거나 토큰이 2개 이상일 때만).
// 이미 불러온 상품 풀에 없으면 /api/search 로 같은 모델을 조회해 후보에 더합니다(오매칭은 위 3단 검수가 막습니다).
const NEW_REF_EXTRA = [];
let NEW_REF_BUSY = new Set();
async function kdPrimeNewRef(entry) {
  const t = String((entry && entry.rep && entry.rep.title) || "");
  if (!t || NEW_REF_BLOCK_RE.test(t)) return;
  const models = (t.match(/\b\d{4,6}\b/g) || []).filter(m => !/^(?:19|20)\d\d$/.test(m));
  const toks = newRefTokens(t);
  if (!models.length && toks.length < 2) return;
  const base = findNewOfferForUsed(t, entry.rep.price);
  // 실시간 상품으로 이미 찾았으면 더 조회하지 않습니다. 고정 시드(가격이 낡을 수 있음)만 있으면 한 번 더 조회합니다.
  if (base && !isSeedItem(base.it)) return;
  const q = models.length ? (/레고|lego/i.test(t) ? "레고 " + models[0] : models[0]) : toks.slice(0, 3).join(" ");
  if (NEW_REF_BUSY.has(q)) return;
  NEW_REF_BUSY.add(q);
  try {
    const r = await fetch(`/api/search?q=${encodeURIComponent(q)}&page=1`);
    const d = await r.json();
    const items = (d && Array.isArray(d.items)) ? d.items.slice(0, 20) : [];
    for (const it of items) {
      if (!it || !it.id || String(it.id).startsWith("used-")) continue;
      if (isAdLikeItem(it)) continue;
      // 목록을 그릴 때와 같은 정규화를 거쳐야 상세(가격·배지·게이지)가 정상으로 열립니다.
      try { if (!normalizeLiveItem(it, null, { q: q, qRaw: q })) continue; } catch (eN) { continue; }
      if (!NEW_REF_EXTRA.some(x => x.id === it.id)) NEW_REF_EXTRA.push(it);
    }
    while (NEW_REF_EXTRA.length > 80) NEW_REF_EXTRA.shift();
    // 후보에 더한 뒤 다시 매칭 — 찾았으면 열려 있는 중고 상세만 부분 갱신
    const match = findNewOfferForUsed(t, entry.rep.price);
    if (match && usedDetailEntry === entry) {
      const body = document.getElementById("usedDetailBody");
      if (!body) return;
      const old = body.querySelector(".used-dt-newref");
      const html = usedNewRefHtml(entry);
      if (!html) return;
      if (old) {
        if (isSeedItem(match.it)) return; // 시드보다 나쁘면 그대로
        old.outerHTML = html;
      } else {
        const head = body.querySelector(".used-dt-head");
        if (head) head.insertAdjacentHTML("afterend", html);
      }
    }
  } catch (e) {
    /* 조회 실패는 배지 미노출로 끝냅니다 */
  } finally {
    NEW_REF_BUSY.delete(q);
  }
}

window.closeUsedDetailAndOpen = function (id) {  const dt = document.getElementById("usedDetailModal");
  if (dt) dt.classList.remove("open");
  usedDetailEntry = null;
  try { openDetail(id); } catch (e) {}
};

function usedDetailHtml(entry, loading) {
  const rep = usedHeadItem(entry) || entry.rep;
  const isGroup = !!(entry.group && Array.isArray(entry.group.items) && entry.group.items.length >= 2);
  const picks = usedPlatformPicks(entry);
  const st = usedDetailStats(entry, picks);
  const q = usedEntryQuery(entry);
  const p = USED_PLATFORMS[rep.platform] || { name: "중고", full: "중고", cls: "" };
  const inCmp = usedCmpIds.includes(rep.id);
  const fav = isFaved(rep.id);
  const pos = st.high > st.low ? Math.max(2, Math.min(98, ((rep.price - st.low) / (st.high - st.low)) * 100)) : 50;
  const diff = rep.price - st.low;
  const note = st.n < 2
    ? "같은 상품의 다른 플랫폼 매물을 아직 찾지 못했어요. 아래에서 직접 검색해 볼 수 있어요."
    : !isGroup
    ? "같은 검색에서 찾은 다른 매물이에요. 상태·구성에 따라 가격이 달라요."
    : diff <= 0
    ? "이 매물이 <b>3사 최저가</b>예요."
    : `3사 최저가보다 <b>${fmt(diff)}</b> 비싸요 (${Math.round((diff / st.low) * 100)}%↑).`;
  const headNote = loading ? "3사 실시간 조회 중…" : `3사 ${picks.filter(c => c.item).length}곳 · 매물 ${st.total}건`;
  const plats = ["daangn", "joongna", "bunjang"].map(key => {
    const meta = USED_PLATFORMS[key];
    const list = (picks.find(x => x.platform === key) || { list: [] }).list;
    const minPrice = list.length ? Math.min.apply(null, list.map(x => Number(x.price) || 0).filter(p => p > 0)) : 0;
    const rows = list.slice(0, 4).map(it => `<a class="used-dt-item" href="${esc(safeUrl(it.url))}" target="_blank" rel="noopener">
        ${it.thumb ? `<img src="${esc(it.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" />` : ""}
        <span class="used-dt-it"><span class="used-dt-title">${esc(it.title)}</span><span class="used-dt-sub">${esc(it.region || it.status || "중고")}</span></span>
        <b class="used-dt-price">${fmt(it.price)}</b></a>`).join("");
    return `<section class="used-dt-plat">
      <div class="used-dt-phead"><span class="used-dot ${meta.cls}"></span><b>${meta.full}</b><span>${list.length ? `${list.length}건 · 최저 ${fmt(minPrice)}` : "매물 없음"}</span></div>
      ${rows}${list.length > 4 ? `<div class="used-dt-more">외 ${list.length - 4}건</div>` : ""}
      ${list.length ? "" : `<a class="used-dt-search" href="${esc(usedSearchUrl(key, q))}" target="_blank" rel="noopener">${meta.full}에서 ‘${esc(q)}’ 검색 ${icon("arrowUpRight", 12)}</a>`}
    </section>`;
  }).join("");
  return `
    <div class="used-dt-hero">
      ${rep.thumb ? `<img src="${esc(rep.thumb)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()" />` : ""}
      <div class="used-dt-hero-in">
        <div class="used-dt-tags"><span class="used-badge ${p.cls}">${p.name}</span>${rep.status ? `<span class="used-dt-chip">${esc(rep.status)}</span>` : ""}${rep.region ? `<span class="used-dt-chip">${esc(rep.region)}</span>` : ""}</div>
        <h4 class="used-dt-name">${esc(rep.title)}</h4>
        <div class="used-dt-now">${fmt(rep.price)}</div>
      </div>
    </div>
    <div class="gauge-box used-dt-gauge">
      <div class="gauge-lab"><span>${isGroup ? "3사 최저" : "참고 최저"}</span><span>평균</span><span>고점</span></div>
      <div class="gauge-track"><div class="gauge-pin" style="left:${pos}%"></div></div>
      <div class="gauge-vals"><span class="g">${fmt(st.low)}</span><span>${fmt(st.avg)}</span><span class="h">${fmt(st.high)}</span></div>
      <div class="gauge-note">${note}</div>
    </div>
    <div class="used-dt-head"><b>3사 매물</b><span id="usedDtLive">${esc(headNote)}</span></div>
    <button type="button" class="used-dt-cardbtn" onclick="kdSaveUsedCard()" style="width:100%;height:38px;margin:0 0 4px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--text);font-family:inherit;font-size:11.5px;font-weight:750;cursor:pointer;">질문용 요약 카드 저장</button>
    ${usedNewRefHtml(entry)}
    ${plats}
    <div class="used-dt-cta">
      <button class="btn${fav ? " on-cmp" : ""}" type="button" onclick="toggleUsedFav('${jsq(rep.id)}')">${fav ? icon("check", 14) + "<span>찜함</span>" : icon("heart", 14) + "<span>찜</span>"}</button>
      <button class="btn${inCmp ? " on-cmp" : ""}" type="button" onclick="toggleUsedCmp('${jsq(rep.id)}')">${inCmp ? icon("check", 14) + "<span>비교중</span>" : icon("scale", 14) + "<span>비교 담기</span>"}</button>
      <a class="btn-cta" href="${esc(safeUrl(rep.url))}" target="_blank" rel="noopener"><span>이 매물 보러가기</span>${icon("arrowRight", 16)}</a>
    </div>
    ${kdConsumableAdHtml("used", "used_consumable")}`;
}


window.kdSaveUsedCard = function () {
  const entry = window.__kdUsedDetailEntry; if (!entry) return;
  const rep = usedHeadItem(entry) || entry.rep; const st = usedDetailStats(entry, usedPlatformPicks(entry));
  const picks = usedPlatformPicks(entry);
  function med(arr) { const a = arr.filter(x => x > 0).sort((x,y)=>x-y); if (!a.length) return null; const m=Math.floor(a.length/2); return a.length%2?a[m]:Math.round((a[m-1]+a[m])/2); }
  function clip(s,n){ s=String(s||""); return s.length>n?s.slice(0,n-1)+"…":s; }
  const cv=document.createElement("canvas"); cv.width=1080; cv.height=1350; const c=cv.getContext("2d");
  c.fillStyle="#fbf8f2"; c.fillRect(0,0,1080,1350);
  c.fillStyle="#ffd6dd"; c.beginPath(); c.roundRect(60,60,960,1230,52); c.fill();
  c.fillStyle="#fffdf9"; c.strokeStyle="#17181b"; c.lineWidth=4; c.beginPath(); c.roundRect(60,60,960,1230,52); c.fill(); c.stroke();
  c.fillStyle="#17181b"; c.font="900 30px Pretendard, sans-serif"; c.fillText("KIDULT DROP.",100,136);
  c.fillStyle="#d9f36b"; c.beginPath(); c.roundRect(100,166,330,56,28); c.fill(); c.strokeStyle="#17181b"; c.lineWidth=3; c.stroke();
  c.fillStyle="#17181b"; c.font="850 25px Pretendard, sans-serif"; c.fillText("이거 시세 맞아?",120,204);
  c.font="900 56px Pretendard, sans-serif"; c.fillText(clip(rep.title,19),100,308);
  c.fillStyle="#505866"; c.font="700 25px Pretendard, sans-serif"; c.fillText("중고 3사 시세 · " + st.total + "건 표본",100,354);
  c.fillStyle="#f04452"; c.font="950 96px Pretendard, sans-serif"; c.fillText(fmt(st.low),100,492);
  c.fillStyle="#17181b"; c.font="800 26px Pretendard, sans-serif"; c.fillText("참고 최저 ~ "+fmt(st.high)+" · 평균 "+fmt(st.avg),100,540);
  let y=612;
  ["daangn","joongna","bunjang"].forEach(function(key){
    const meta=USED_PLATFORMS[key]; const list=(picks.find(x=>x.platform===key)||{list:[]}).list;
    const prices=list.map(x=>Number(x.price)||0).filter(x=>x>0); const m=med(prices);
    c.fillStyle="#f7f4ee"; c.beginPath(); c.roundRect(100,y,880,128,22); c.fill();
    c.fillStyle="#17181b"; c.font="850 30px Pretendard, sans-serif"; c.fillText(meta.full,128,y+48);
    c.fillStyle="#505866"; c.font="650 23px Pretendard, sans-serif"; c.fillText(list.length ? list.length+"건 · "+fmt(Math.min.apply(null,prices))+" ~ "+fmt(Math.max.apply(null,prices)) : "매물 없음",128,y+87);
    c.fillStyle="#17181b"; c.font="900 34px Pretendard, sans-serif"; c.textAlign="right"; c.fillText(m?fmt(m):"—",948,y+72); c.font="650 20px Pretendard, sans-serif"; c.fillStyle="#7b8490"; c.textAlign="left"; c.fillText("중앙값",790,y+105);
    y+=144;
  });
  c.fillStyle="#f04452"; c.font="800 25px Pretendard, sans-serif"; c.fillText("단톡방에 물어볼 때 이 카드 한 장만",100,1140);
  c.fillStyle="#8a929c"; c.font="650 21px Pretendard, sans-serif"; c.fillText("확인 시점 기준 · kidultdrop.com/used/",100,1220);
  cv.toBlob(function(blob){ if(!blob) return; if(window.kdSaveImage){ window.kdSaveImage({blob:blob, filename:"중고-시세-질문카드.png", title:"중고 3사 시세 · 질문용 요약 카드"}); } else { const a=document.createElement("a"); const u=URL.createObjectURL(blob); a.href=u; a.download="중고-시세-질문카드.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(u);},1500); } try{ if(window.kdTrack) kdTrack("used_card_save",{product:String(rep.title||"").slice(0,80)}); }catch(e){} if(window.showToast) showToast("질문용 요약 카드를 만들었어요"); },"image/png");
};

function renderUsedDetail(loading) {
  const body = document.getElementById("usedDetailBody");
  if (!body || !usedDetailEntry) return;
  window.__kdUsedDetailEntry = usedDetailEntry;
  body.innerHTML = usedDetailHtml(usedDetailEntry, !!loading);
}
// 2026-12-31 5라운드: 중고 상세 모달을 연 채 모드를 바꾸면 소모품 AD 줄만 새 모드 상품으로 교체합니다.
window.kdUsedDetailRefresh = function () {
  try {
    const modal = document.getElementById("usedDetailModal");
    if (!modal || !modal.classList.contains("open") || !usedDetailEntry) return;
    const body = document.getElementById("usedDetailBody");
    const oldAd = body && body.querySelector(".kd-adline");
    if (!oldAd) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = kdConsumableAdHtml("used", "used_consumable");
    if (tmp.firstChild) oldAd.parentNode.replaceChild(tmp.firstChild, oldAd);
  } catch (e) {}
};

async function openUsedDetail(entry) {
  usedDetailEntry = entry;
  const modal = document.getElementById("usedDetailModal");
  if (!modal) return;
  renderUsedDetail(true);
  modal.classList.add("open");
  // 중고 상세도 닫았다 다시 열 때 이전 스크롤 위치가 남지 않게 합니다(2026-12-10).
  try {
    const um = modal.querySelector(".modal");
    if (um) um.scrollTop = 0;
  } catch (eScr) {}
  if (window.kdTrack) { try { kdTrack("used_view", { product: String(entry.rep.title || "").slice(0, 160) }); } catch (e) {} }
  kdPrimeNewRef(entry);
  const q = usedEntryQuery(entry);
  const hit = USED_EXTRA.get(q);
  const res = await usedFetchExtra(q, !hit || Date.now() - hit.at > 60000);
  if (usedDetailEntry !== entry || !modal.classList.contains("open")) return;
  if (res) {
    usedPaintEntry(entry);
    usedPlatformCount(entry);
  }
  renderUsedDetail(false);
}

window.toggleUsedFav = function (id) {
  const key = "kd_fav_" + id;
  const adding = localStorage.getItem(key) !== "1";
  if (adding) {
    const it = USED_ITEMS.find(x => x.id === id) || (usedDetailEntry && usedDetailEntry.rep.id === id ? usedDetailEntry.rep : null);
    if (it) {
      rememberItem(Object.assign({}, it, {
        cat: "used",
        catLabel: "중고 · " + ((USED_PLATFORMS[it.platform] || {}).full || "중고"),
        now: it.price, orig: 0, low: it.price, high: it.price, avg: it.price,
        thumbUrl: it.thumb, sourceUrl: it.url, url: it.url,
        summary: "중고 3사 시세", badges: ["중고"], specs: [], malls: [], history: []
      }));
    }
    localStorage.setItem(key, "1");
    showToast("찜 목록에 저장했습니다");
  } else {
    localStorage.removeItem(key);
    showToast("찜 목록에서 삭제했습니다");
  }
  if (window.sbSyncFav) window.sbSyncFav(id, adding);
  renderNavBadges();
  if (document.getElementById("usedDetailModal").classList.contains("open")) renderUsedDetail(false);
};

function usedModeLabel() {
  if (activeCat === "hot" || !CHIP_LABEL[activeCat]) return "전체";
  let label = CHIP_LABEL[activeCat];
  if (activeSub && activeSub !== "전체") label += " · " + activeSub;
  if (activeSub3 && activeSub3 !== "전체") label += " · " + activeSub3;
  return label;
}

function usedQueryList() {
  if (activeCat === "hot" || !CHIP_LABEL[activeCat]) {
    return FEMALE_MODE ? FEMALE_USED_QUERIES.slice() : ["레고", "그래픽카드", "피규어", "닌텐도 스위치"];
  }
  if (activeSub && activeSub !== "전체") {
    const fq = FEMALE_MODE ? FEMALE_SUB_QUERY[activeCat + "|" + activeSub] : null;
    if (fq && fq.length) return fq.slice();
    const qs = subQueries(activeCat, activeSub, activeSub3);
    if (qs.length) return qs;
  }
  const multi = (FEMALE_MODE && FEMALE_CAT_MULTI[activeCat]) || CAT_MULTI[activeCat];
  if (Array.isArray(multi) && multi.length) return multi.slice();
  return [(FEMALE_MODE && FEMALE_CAT_BASE[activeCat]) || CAT_QUERY_BASE[activeCat] || "레고"];
}

function usedTitleMatch(title) {
  const t = String(title || "");
  // 사용자가 직접 검색한 결과에는 성별·카테고리 필터를 적용하지 않습니다.
  if (USED_QUERY) return true;
  // 여성 키덜트 모드에서는 건담·그래픽카드 같은 남성 취향 매물을 목록에서 뺍니다.
  if (FEMALE_MODE && FEM_MALE_RE.test(t) && !FEM_KEY_RE.test(t)) return false;
  if (activeCat === "hot" || !CHIP_LABEL[activeCat]) return true;
  if (activeCat === "figure") {
    if (activeSub && activeSub !== "전체") return matchFigureSub(t, activeSub, activeSub3, null);
    return FIGURE_BASE_RE.test(t);
  }
  if (activeSub && activeSub !== "전체") {
    const re = SUB_MATCH[activeCat + "|" + activeSub];
    if (re) return re.test(t);
    // 전자·PC로 묶인 TV·태블릿 소분류는 중고 탭에서도 해당 카테고리 기준으로 거릅니다.
    if (activeCat === "pc" && (activeSub === "TV" || activeSub === "태블릿")) {
      const g = activeSub === "TV" ? USED_CAT_TITLE_RE.tv : USED_CAT_TITLE_RE.tablet;
      if (g) return g.test(t);
    }
  }
  const base = USED_CAT_TITLE_RE[activeCat];
  return base ? base.test(t) : true;
}

async function loadUsedForCurrent() {
  usedLabel = usedModeLabel();
  await loadUsedQueries(usedQueryList(), usedLabel, false);
}

async function loadUsedQuery(q, opts) {
  const query = String(q || "").trim();
  if (!query) { showToast("검색어를 입력해 주세요"); return; }
  const force = !!(opts && opts.force);
  // 같은 검색어 결과를 이미 보여 주고 있으면 다시 요청하지 않습니다(엔터는 새로 조회).
  if (!force && query === USED_QUERY) return;
  // 검색 추천 드롭다운이 결과 목록을 가리지 않게 닫습니다.
  closeSearchDrop();
  usedLabel = query;
  try { kdProgStart(); } catch (eP3) {}
  try { await loadUsedQueries([query], query, true); }
  finally { try { kdProgDone(); } catch (eP4) {} }
}

// 자유 검색은 카테고리 필터보다 우선합니다. (카드 탭을 고른 채 '레고'를 검색해 0건이 되던 문제)
function resetUsedCatForSearch() {
  if (activeCat === "hot" && activeSub === "전체" && activeSub3 === "전체") return;
  activeCat = "hot";
  activeSub = "전체";
  activeSub3 = "전체";
  document.querySelectorAll("#chips .chip").forEach(c => c.classList.toggle("active", c.dataset.cat === "hot"));
  try { applyCatUI(); renderSubchips(); } catch (e) {}
}

// 홈에 잠시 머무를 때 중고 기본 쿼리를 미리 받아 둡니다. '당근/HOT 중고'를 누르면 스켈레톤 없이 즉시 표시.
const USED_PREFETCH = new Map();
let USED_PREFETCH_AT = {};
let USED_PREFETCHING = false;
async function kdPrefetchUsed() {
  if (usedMode || USED_PREFETCHING) return;
  const key = FEMALE_MODE ? "f" : "m";
  if (Date.now() - (USED_PREFETCH_AT[key] || 0) < 60000) return;
  USED_PREFETCH_AT[key] = Date.now();
  USED_PREFETCHING = true;
  // 2026-12-31 속도: 첫 화면에서 14개 중고 쿼리를 미리 받지 않고 4개만 예열합니다.
  // 중고 탭을 열 때 loadUsedQueries 가 전체 쿼리를 그대로 불러오므로 결과는 달라지지 않습니다.
  const qs = usedQueryList().slice(0, 4);
  let i = 0;
  async function worker() {
    while (i < qs.length) {
      const q = qs[i++];
      const hit = USED_PREFETCH.get(q);
      if (hit && Date.now() - hit.t < 180000) continue;
      try {
        const r = await fetch(`/api/used?q=${encodeURIComponent(q)}`);
        if (!r.ok) continue;
        const d = await r.json();
        if (d && d.ok !== false && Array.isArray(d.items)) USED_PREFETCH.set(q, { t: Date.now(), data: d });
      } catch (e) {}
    }
  }
  try { await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]); } catch (e) {}
  USED_PREFETCHING = false;
}
window.kdPrefetchUsed = kdPrefetchUsed;
function kdMaybePrefetchUsed(delay) {
  setTimeout(function () {
    try {
      const run = function () { kdPrefetchUsed(); };
      if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 2500 });
      else run();
    } catch (e) {}
  }, typeof delay === "number" ? delay : 900);
}
// 2026-12-10 로딩 최적화: 첫 화면(카드)이 그려진 뒤 1,500ms 유지 시간에 비중요 선로딩을 시작합니다.
// (부트 즉시 /api/used?q=… 14건·/data/stores.json·지도 엔진이 먼저 나가 첫 화면과 대역폭을 다투던 문제)
function kdAfterFirstPaint(fn, delay) {
  var d = Math.max(Number(delay) || 0, 1500);
  var go = function () {
    setTimeout(function () {
      try {
        if (window.requestIdleCallback) window.requestIdleCallback(function () { try { fn(); } catch (e) {} }, { timeout: 2500 });
        else fn();
      } catch (e) {}
    }, d);
  };
  var tries = 0;
  var wait = function () {
    try {
      if ((window.__kdPaint && window.__kdPaint.ids && window.__kdPaint.ids.length) || tries >= 40) { go(); return; }
    } catch (e) { go(); return; }
    tries += 1;
    setTimeout(wait, 200);
  };
  wait();
}
window.kdAfterFirstPaint = kdAfterFirstPaint;
window.kdMaybePrefetchUsed = function (delay) {
  // 2026-12-31 속도: 중고 예열은 첫 화면이 안정된 뒤(6초)로 미룹니다.
  kdAfterFirstPaint(function () { kdPrefetchUsed(); }, typeof delay === "number" ? Math.max(delay, 6000) : 6000);
};

async function loadUsedQueries(queries, label, freeQuery) {
  const qEl = document.getElementById("q");
  if (qEl && !freeQuery) qEl.value = "";
  if (freeQuery) resetUsedCatForSearch();
  USED_QUERY = freeQuery ? String(queries[0] || "") : "";
  // 프리페치해 둔 기본 목록이 있으면 네트워크를 기다리지 않고 바로 그립니다.
  // 일부만 도착했어도 먼저 그려 두고, 나머지는 아래 네트워크 응답이 오는 대로 덮어씁니다.
  if (!freeQuery && queries.length) {
    const hits = queries.map(q => USED_PREFETCH.get(q));
    const fresh = hits.map(h => !!(h && Date.now() - h.t < 180000));
    if (fresh.some(Boolean)) {
      const pre = hits.map((h, i) => fresh[i] ? { ok: true, data: h.data } : null).filter(Boolean);
      ++usedToken; usedEnrichSeq++; usedResortDone = false; usedLoadAt = Date.now();
      USED_ERROR = ""; USED_LOADING = false;
      const built0 = buildUsedResults(pre, queries, false);
      USED_ITEMS = built0.out;
      USED_SOURCES = built0.sources;
      for (const k of Object.keys(USED_SOURCES)) USED_SOURCES[k].count = built0.out.filter(x => x.platform === k).length;
      renderUsed();
      if (fresh.every(Boolean)) { kdMaybePrefetchUsed(4000); return; }
    }
  }
  const my = ++usedToken;
  usedEnrichSeq++;
  usedResortDone = false;
  usedLoadAt = Date.now();
  try { kdResetInfinite(); } catch (eRI2) {}
  USED_LOADING = true;
  USED_ERROR = "";
  // 새 검색어로 다시 찾을 때는 직전 검색의 상품을 남기지 않습니다(3초간 엉뚱한 옛 상품이 보이던 문제).
  // 카테고리 전환은 같은 분류의 상품을 남겨 두어 화면이 튀지 않게 합니다.
  const prevItems = freeQuery ? [] : USED_ITEMS.filter(x =>
    !isBaitPrice(x.price) && !isKnockoffTitle(x.title) && !isUsedNoise(x.title) && !isWantedPost(x.title) && !isScamPost(x.title) &&
    (FEMALE_MODE || !FANDOM_BLOCK_RE.test(x.title)) && usedTitleMatch(x.title)
  );
  USED_ITEMS = prevItems;
  USED_SOURCES = {};
  renderUsed();

  // 3사 용답을 한꺼번에 기다리지 않고, 먼저 도착한 쿼리부터 화면에 반영합니다.
  // 화면이 멈춘 것처럼 보이지 않게 4초가 지나면 스켈레톤을 먼저 걷어내고(소프트 대기),
  // 늦게 오는 응답은 도착하는 대로 뒤에 붙입니다. 요청 자체는 10초에 끊어 서버 지연을 막습니다.
  const SOFT_WAIT_MS = 4000;
  const HARD_TIMEOUT_MS = 10000;
  const results = new Array(queries.length).fill(null);
  let arrived = 0;
  let okCount = 0;
  let lastRenderAt = 0;
  let softDone = false;
  let joinPending = 0; // 당근 합류(only=daangn)를 기다리는 쿼리 수 — 보여 줄 매물이 없을 때만 스켈레톤 유지
  const commit = (force) => {
    if (my !== usedToken || !usedMode) return;
    const built = buildUsedResults(results, queries, freeQuery);
    USED_ITEMS = built.out;
    const sources = built.sources;
    for (const k of Object.keys(sources)) sources[k].count = built.out.filter(x => x.platform === k).length;
    USED_SOURCES = sources;
    USED_LOADING = (!softDone && arrived < queries.length) || (joinPending > 0 && !built.out.length);
    const now = Date.now();
    // 도착이 몰릴 때는 120ms에 한 번만 다시 그립니다(깜박임 방지).
    if (force || now - lastRenderAt > 120) {
      lastRenderAt = now;
      renderUsed();
    }
  };
  const softTimer = setTimeout(() => {
    softDone = true;
    if (my !== usedToken || !usedMode) return;
    USED_LOADING = joinPending > 0 && !USED_ITEMS.length;
    renderUsed();
  }, SOFT_WAIT_MS);

  // 2026-12-11: fast=1 이 당근을 큐에 넘겼을 때 3초를 기다렸다가 전체를 다시 받던 것을 바꿉니다.
  // 서버(api/used.js)는 fast=1 응답을 보낸 뒤에도 dgRefresh(당근 수집)를 계속 돌리고 있고,
  // only=daangn 은 그 in-flight promise 를 그대로 기다렸다가 끝나는 즉시 돌려줍니다.
  // 그래서 응답이 오자마자(80ms 뒤) 당근만 요청해, 중고나라·번개장터를 지우지 않고 당근만 조용히 합류시킵니다.
  const joinDaangn = (q, i, my) => {
    setTimeout(async () => {
      if (my !== usedToken || !usedMode) return;
      joinPending++;
      commit(false);
      let ctrl2 = null;
      let timer2 = null;
      try {
        if (typeof AbortController === "function") {
          ctrl2 = new AbortController();
          timer2 = setTimeout(() => { try { ctrl2.abort(); } catch (e) {} }, 9000);
        }
        const r2 = await fetch(`${usedApiBase()}/api/used?q=${encodeURIComponent(q)}&only=daangn`, ctrl2 ? { signal: ctrl2.signal } : undefined);
        const d2 = await r2.json();
        const dg = d2 && Array.isArray(d2.items) ? d2.items.filter(x => x && x.platform === "daangn") : [];
        // 당근에 매물이 없거나 아직 비어 있으면 아무 문구 없이 그대로 둡니다(오류로 보이지 않게).
        if (!dg.length || my !== usedToken || !usedMode) return;
        const prev = results[i] && results[i].ok ? results[i].data : null;
        const base = prev && Array.isArray(prev.items) ? prev.items : [];
        const keep = base.filter(x => x && x.platform !== "daangn");
        const seen = new Set(keep.map(x => String(x.id || x.url || x.title)));
        const add = [];
        for (const x of dg) {
          const k = String(x.id || x.url || x.title);
          if (seen.has(k)) continue;
          seen.add(k);
          add.push(x);
        }
        const items = keep.concat(add);
        const platforms = Object.assign({}, (prev && prev.platforms) || {});
        platforms.daangn = { ok: true, count: dg.length, via: "joined" };
        results[i] = { ok: true, data: Object.assign({}, prev || {}, { ok: true, query: q, items, count: items.length, platforms }) };
        commit(true);
      } catch (e2) {
        /* 당근 추가 합류 실패는 조용히 넘어갑니다(이미 두 플랫폼 매물은 보이는 상태). */
      } finally {
        if (timer2) clearTimeout(timer2);
        joinPending = Math.max(0, joinPending - 1);
        commit(true);
      }
    }, 80);
  };

  try {
    await Promise.all(queries.map(async (q, i) => {
      let ctrl = null;
      let timer = null;
      try {
        if (typeof AbortController === "function") {
          ctrl = new AbortController();
          timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, HARD_TIMEOUT_MS);
        }
        const r = await fetch(`${usedApiBase()}/api/used?q=${encodeURIComponent(q)}&fast=1`, ctrl ? { signal: ctrl.signal } : undefined);
        const data = await r.json();
        results[i] = { ok: r.ok && data && data.ok !== false, data };
        // 당근이 큐에 걸려(fast) 빠졌으면 기다리지 않고 바로 당근만 받아 조용히 합류시킵니다.
        const queued = !!(data && data.platforms && data.platforms.daangn && data.platforms.daangn.queued);
        if (queued) joinDaangn(q, i, my);
      } catch (e) {
        results[i] = { ok: false, data: null };
      } finally {
        if (timer) clearTimeout(timer);
      }
      arrived++;
      if (results[i] && results[i].ok) okCount++;
      commit(false);
    }));
    if (my !== usedToken || !usedMode) return;
    if (!okCount) {
      // 3사 모두 응답이 없을 때만 직전 목록을 유지하고 안내 문구를 띄웁니다.
      USED_ITEMS = prevItems;
      USED_ERROR = "중고 3사 매물을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
      USED_SOURCES = {};
    } else {
      commit(true);
    }
  } catch (err) {
    if (my === usedToken && usedMode) {
      USED_ERROR = "중고 3사 매물을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
      USED_SOURCES = {};
    }
  } finally {
    clearTimeout(softTimer);
    if (my === usedToken && usedMode) {
      // 당근 합류를 기다리는 중이면(보여 줄 매물 0건) 스켈레톤을 유지해, '매물이 없습니다'가
      // 잠간 번쩍였다가 목록으로 바뀌는 깜박임을 막습니다.
      USED_LOADING = joinPending > 0 && !USED_ITEMS.length;
      renderUsed();
    }
  }
}

// 도착한 응답들(일부만 있어도)을 하나의 목록으로 합칩니다 — 점진 렌더링와 최종 결과가 같은 기준을 쓰도록 분리했습니다.
function buildUsedResults(results, queries, freeQuery) {
  const merged = [];
  const seen = new Set();
  const sources = {};
  for (const res of results) {
    if (!res || !res.ok || !res.data) continue;
    for (const [k, v] of Object.entries(res.data.platforms || {})) {
      if (!sources[k]) sources[k] = { ok: false, count: 0, error: v.error };
      if (v.ok) sources[k].ok = true;
    }
    for (const x of (res.data.items || [])) {
      const key = x.platform + "|" + (x.id || x.url || x.title);
      if (seen.has(key) || (x.id && seen.has(x.id))) continue;
      seen.add(key);
      if (x.id) seen.add(x.id);
      merged.push(x);
    }
  }
  const extraNoise = USED_CAT_EXTRA_NOISE[activeCat];
  const clean = merged.filter((x) => {
    const t = String(x.title || "");
    const p = Number(x.price) || 0;
    // 사용자가 직접 검색어를 넣었을 때는 남/여 모드 필터로 0건이 되지 않게 합니다.
    // (여성 모드에서 '레고 스타워즈'를 검색했는데 남성 키워드라 전부 빠지던 문제)
    if (!t || isBaitPrice(p) || isKnockoffTitle(t) || isUsedNoise(t) || isWantedPost(t) || isScamPost(t) || (!FEMALE_MODE && !freeQuery && FANDOM_BLOCK_RE.test(t))) return false;
    if (!freeQuery && FEMALE_MODE && femNoiseTitle(t, activeCat === "pc" ? "pc" : "used")) return false;
    if (!freeQuery && FEMALE_MODE && FEM_MALE_RE.test(t) && !FEM_KEY_RE.test(t)) return false;
    if (!freeQuery && extraNoise && extraNoise.test(t)) return false;
    if (!freeQuery && activeCat === "figure" && !figureSubOwnsTitleWords() && FIGURE_NOISE_RE.test(t)) return false;
    if (!freeQuery && activeCat === "card" && CARD_NOISE_RE.test(t)) return false;
    if (!freeQuery && !usedTitleMatch(t)) return false;
    return true;
  });
  const gate = freeQuery ? usedFreeQueryGate(queries[0]) : null;
  let picked = gate ? clean.filter(x => gate(x.title)) : clean;
  if (gate && !picked.length) {
    // 키덜트 신호가 붙은 매물이 하나도 없으면, 검색어의 숫자가 제목에 있는 매물만 남깁니다.
    const digits = String(queries[0] || "").replace(/[^\d]/g, "");
    picked = digits ? clean.filter(x => String(x.title || "").replace(/[^\d]/g, "").includes(digits)) : clean;
  }
  picked = usedBaitAdjust(picked);
  const out = [];
  const titles = new Set();
  for (const x of picked) {
    const tk = String(x.title).replace(/\s+/g, "").slice(0, 60);
    if (titles.has(tk)) continue;
    titles.add(tk);
    out.push(Object.assign({}, x, {
      id: x.id || `used-${x.platform || "etc"}-${out.length}`,
      price: Number(x.price) || 0
    }));
  }
  return { out, sources };
}

// 당근 탭은 한 번에 넉넉히(20~40건 이상) 보여 줍니다. 모자라면 아래에서 자동 보강합니다.
let USED_SUPPLEMENT_AT = {};
let USED_SUPPLEMENTING = false;
async function ensureUsedPlatform(p) {
  if (p !== "daangn" || USED_SUPPLEMENTING) return;
  // 직접 검색 중에는 검색어와 무관한 기본 카테고리 매물을 섞지 않습니다.
  if (USED_QUERY) return;
  const qs = usedQueryList().slice(0, 10);
  const key = qs.join("|");
  if (!qs.length) return;
  if (Date.now() - (USED_SUPPLEMENT_AT[key] || 0) < 60000) return;
  USED_SUPPLEMENT_AT[key] = Date.now();
  USED_SUPPLEMENTING = true;
  const my = usedToken;
  const have = new Set(USED_ITEMS.map(x => x.platform + "|" + (x.id || x.url || x.title)));
  let added = 0;
  try {
    for (const q of qs) {
      if (my !== usedToken) break;
      const r = await fetch(`/api/used?q=${encodeURIComponent(q)}`, { headers: { Accept: "application/json" } });
      if (!r.ok) continue;
      const data = await r.json();
      const rows = (data && Array.isArray(data.items)) ? data.items : [];
      for (const x of rows) {
        if (!x || x.platform !== "daangn" || !x.title || !(Number(x.price) > 0)) continue;
        if (isBaitPrice(x.price) || isKnockoffTitle(x.title) || isUsedNoise(x.title) || isWantedPost(x.title) || isScamPost(x.title)) continue;
        const k = x.platform + "|" + (x.id || x.url || x.title);
        if (have.has(k)) continue;
        have.add(k);
        USED_ITEMS.push(Object.assign({}, x, { price: Number(x.price) || 0 }));
        added++;
      }
    }
  } catch (e) {}
  USED_SUPPLEMENTING = false;
  if (my !== usedToken || !usedMode) return;
  if (added) {
    USED_ITEMS = USED_ITEMS.filter(x => !isBaitPrice(x.price) && !isKnockoffTitle(x.title) && !isUsedNoise(x.title) && !isWantedPost(x.title) && !isScamPost(x.title));
    renderUsed();
  }
}

window.filterUsedByPlatform = function (p) {
  if (!USED_PLATFORMS[p]) return;
  usedPlatform = p;
  usedSortMode = "low";
  displayLimit = p === "daangn" ? 40 : 20;
  renderUsed();
  showToast(`${USED_PLATFORMS[p].full} · 낮은가격순으로 봅니다`);
  if (p === "daangn" && USED_ITEMS.filter(x => x.platform === "daangn").length < 40) ensureUsedPlatform("daangn");
};

window.toggleUsedCmp = function (id) {
  const idx = usedCmpIds.indexOf(id);
  if (idx >= 0) usedCmpIds.splice(idx, 1);
  else {
    if (usedCmpIds.length >= 2) usedCmpIds.shift();
    usedCmpIds.push(id);
  }
  renderUsed();
  const dt = document.getElementById("usedDetailModal");
  if (dt && dt.classList.contains("open")) renderUsedDetail(false);
};

function renderUsedCmpBar() {
  const bar = document.getElementById("usedCmpBar");
  if (!bar) return;
  const show = usedMode && usedCmpIds.length > 0;
  bar.hidden = !show;
  if (!show) return;
  const slots = document.getElementById("usedCmpSlots");
  if (slots) slots.innerHTML = [0, 1].map(i => {
    const x = usedCmpIds[i] ? USED_ITEMS.find(v => v.id === usedCmpIds[i]) : null;
    return x
      ? `<button class="used-cmp-slot has" type="button" onclick="toggleUsedCmp('${jsq(x.id)}')"><b>${USED_PLATFORMS[x.platform] ? USED_PLATFORMS[x.platform].name : "중고"}</b><span>${esc(String(x.title).slice(0, 18))}</span></button>`
      : `<span class="used-cmp-slot">매물 ${i + 1} 선택</span>`;
  }).join("");
  const btn = document.getElementById("usedCmpOpen");
  if (btn) {
    btn.disabled = usedCmpIds.length < 2;
    btn.textContent = usedCmpIds.length < 2 ? `1개 더 선택` : "비교하기";
  }
}

function openUsedCmp() {
  const body = document.getElementById("usedCmpBody");
  const modal = document.getElementById("usedCmpModal");
  if (!body || !modal) return;
  const items = usedCmpIds.map(id => USED_ITEMS.find(x => x.id === id)).filter(Boolean);
  if (items.length < 2) { showToast("비교할 매물 2개를 선택해 주세요"); return; }
  const cheaper = items[0].price <= items[1].price ? items[0] : items[1];
  const usedDiff = Math.abs(Number(items[0].price) - Number(items[1].price));
  const usedBanner = usedDiff > 0
    ? `<b>${esc(cheaper.title)}</b>이(가) <b>${fmt(usedDiff)}</b> 더 저렴해요`
    : "두 매물의 가격이 같아요.";
  const row = (label, fn) => `<tr><th>${label}</th>${items.map(x => `<td>${fn(x)}</td>`).join("")}</tr>`;
  body.innerHTML = `
    <div class="cmp-banner">${usedBanner}</div>
    <div class="used-cmp-head">${items.map(x => {
      const p = USED_PLATFORMS[x.platform] || { name: "중고", cls: "plat-joongna" };
      return `<div class="used-cmp-item">
        ${x.thumb ? `<img src="${esc(x.thumb)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()" />` : ""}
        <span class="used-badge ${p.cls}">${p.name}</span>
        <div class="used-cmp-title">${esc(x.title)}</div>
      </div>`;
    }).join("")}</div>
    <table class="used-cmp-table cmp-table">
      ${row("가격", x => `<strong>${fmt(x.price)}</strong>`)}
      ${row("플랫폼", x => esc((USED_PLATFORMS[x.platform] || {}).full || x.platform || "중고"))}
      ${row("지역", x => esc(x.region || "미표시"))}
      ${row("상태", x => esc(x.status || "중고"))}
      ${row("원본", x => `<a class="used-cmp-link" href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">보러가기 ${icon("arrowUpRight", 12)}</a>`)}
    </table>`;
  modal.classList.add("open");
}

(() => {
  const plats = document.getElementById("usedPlats");
  if (plats) plats.addEventListener("click", e => {
    const b = e.target.closest(".used-plat");
    if (!b) return;
    usedPlatform = b.dataset.plat || "all";
    try { if (window.kdTrack) window.kdTrack("chip_click", { cat: "used", sub: String(usedPlatform), mode: window.kdModeName ? window.kdModeName() : "male", tab: "used" }); } catch (e) {}
    // 당근은 한 번에 넉넉히(최대 40건) 보여 주고, 부족하면 자동으로 더 받아 옵니다.
    displayLimit = usedPlatform === "daangn" ? 40 : 20;
    renderUsed();
    if (usedPlatform === "daangn" && USED_ITEMS.filter(x => x.platform === "daangn").length < 40) ensureUsedPlatform("daangn");
  });
  const sort = document.getElementById("usedSortPills");
  if (sort) sort.addEventListener("click", e => {
    const b = e.target.closest(".sort-pill");
    if (!b) return;
    usedSortMode = b.dataset.usort || "reco";
    displayLimit = 20;
    try { if (window.kdTrack) window.kdTrack("sort_click", { sort: String(usedSortMode), mode: window.kdModeName ? window.kdModeName() : "male", tab: "used" }); } catch (e) {}
    renderUsed();
  });
  const open = document.getElementById("usedCmpOpen");
  if (open) open.addEventListener("click", openUsedCmp);
  const close = document.getElementById("usedCmpClose");
  if (close) close.addEventListener("click", () => document.getElementById("usedCmpModal").classList.remove("open"));
  const modal = document.getElementById("usedCmpModal");
  if (modal) modal.addEventListener("click", e => { if (e.target === modal) modal.classList.remove("open"); });
  const dt = document.getElementById("usedDetailModal");
  const dtClose = document.getElementById("usedDetailClose");
  const closeDt = () => { if (dt) dt.classList.remove("open"); usedDetailEntry = null; };
  if (dtClose) dtClose.addEventListener("click", closeDt);
  if (dt) dt.addEventListener("click", e => { if (e.target === dt) closeDt(); });
})();

function renderSubchips() {
  const box = document.getElementById("subchips");
  const box3 = document.getElementById("subsubchips");
  if (!box) return;
  const subs = (FEMALE_MODE && FEMALE_SUBCATS[activeCat]) || SUBCATS[activeCat];
  if (!subs) {
    box.classList.remove("show");
    box.innerHTML = "";
    if (box3) { box3.classList.remove("show"); box3.innerHTML = ""; }
    return;
  }
  box.classList.add("show");
  // 모드·카테고리를 바꾸면서 사라진 하위 탭(예: 남성 '스타워즈' → 여성 레고)에 머무르지 않게 합니다.
  if (!subs.includes(activeSub)) activeSub = "전체";
  box.innerHTML = subs.map(s => `<button class="subchip ${activeSub === s ? 'active' : ''}" data-sub="${s}" type="button">${s}</button>`).join("");
  const l3 = SUBCATS_L3[activeCat + "|" + activeSub];
  if (!box3) return;
  if (!l3) {
    box3.classList.remove("show");
    box3.innerHTML = "";
    return;
  }
  if (!l3.includes(activeSub3)) activeSub3 = "전체";
  box3.classList.add("show");
  box3.innerHTML = l3.map(s =>
    `<button class="subchip l3 ${activeSub3 === s ? 'active' : ''}" data-sub3="${s}" type="button">${s}</button>`
  ).join("");
  const on = box3.querySelector(".subchip.active");
  if (on) requestAnimationFrame(() => on.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" }));
}

function renderNavBadges() {
  const favN = countLocal("kd_fav_");
  const cartN = countLocal("kd_cart_");
  // 2026-12-17 사용자 지시: 찜·장바구니를 헤더 ♡ 하나에 합산해 표시합니다.
  const totalN = favN + cartN;
  const fb = document.getElementById("headFavBadge");
  if (fb) { fb.textContent = totalN > 99 ? "99+" : String(totalN); fb.hidden = totalN === 0; }
  const hf = document.getElementById("headFavBtn");
  if (hf) {
    hf.classList.toggle("on", totalN > 0);
    hf.setAttribute("aria-label", `찜 ${favN} · 장바구니 ${cartN}`);
    hf.title = `찜 ${favN} · 장바구니 ${cartN}`;
  }
  const fsn = document.getElementById("fcsFavN");
  if (fsn) fsn.textContent = String(favN);
  const fcn = document.getElementById("fcsCartN");
  if (fcn) fcn.textContent = String(cartN);
}
function kdInFavView() {
  return !usedMode && activeCat === "fav" && !window.__kdMapMode && !window.__kdCalMode;
}

// ── 장바구니 묶음배송 최저가 ─────────────────────────────────────
// 같은 몰(쿠팡·네이버·G마켓·옥션·11번가·SSG·롯데온·교보·예스24·하이마트)에서
// 여러 상품을 한 번에 사면 배송비가 1회만 나가는 점을 계산해 보여 줍니다.
// 배송비를 모르는 상품은 기본 3,000원(국내 택배 기본요금)으로 계산하고, 화면에 '예상'임을 밝힙니다.
const KD_SHIP_BASE_FEE = 3000;
const KD_MALL_ALIASES = [
  ["쿠팡", /쿠팡/],
  ["네이버", /네이버/],
  ["G마켓", /지마켓|g마켓|gmarket/i],
  ["옥션", /옥션|auction/i],
  ["11번가", /11번가|11st/i],
  ["SSG", /ssg|쓱닷컴|이마트몰/i],
  ["롯데온", /롯데온|lotteon|롯데마트|토이저러스/i],
  ["교보문고", /교보/],
  ["예스24", /예스\s*24|yes24/i],
  ["하이마트", /하이마트/i]
];
function kdMallKey(name) {
  const n = String(name || "");
  for (const pair of KD_MALL_ALIASES) if (pair[1].test(n)) return pair[0];
  return "";
}
// 판매처별 배송비(1건 기준). '무료'는 0원, 금액이 적힌 값은 그 금액,
// 조건부 무료·미확인은 기본 3,000원으로 계산합니다.
function kdShipFeeOf(mall) {
  const d = parseDelivery(mall && mall.delivery, mall && mall.name);
  if (!d.known || d.conditional) return KD_SHIP_BASE_FEE;
  return Math.max(0, Number(d.fee) || 0);
}
// 이 상품을 가장 싸게 사는 총액(상품가+배송비). 상세 화면과 같이 호가 이상치는 빼고 봅니다.
function kdCleanMalls(item) {
  return filterOutlierMalls(Array.isArray(item && item.malls) ? item.malls : []);
}
function kdBestOf(item) {
  const opts = kdCleanMalls(item).filter(m => m && Number(m.price) > 0);
  let best = null;
  opts.forEach(m => {
    const t = Number(m.price) + kdShipFeeOf(m);
    if (!best || t < best.total) best = { total: t, price: Number(m.price) };
  });
  const fallback = Number(item && item.now) || 0;
  return best || { total: fallback, price: fallback };
}
function kdBestTotalOf(item) {
  return kdBestOf(item).total;
}
function kdBundlePlans(items) {
  const groups = new Map();
  (Array.isArray(items) ? items : []).forEach(it => {
    if (!it || !it.id) return;
    kdCleanMalls(it).forEach(m => {
      if (!m || !(Number(m.price) > 0)) return;
      const key = kdMallKey(m.name);
      if (!key) return;
      const g = groups.get(key) || new Map();
      const prev = g.get(it.id);
      if (!prev || Number(m.price) < Number(prev.mall.price)) g.set(it.id, { item: it, mall: m, fee: kdShipFeeOf(m) });
      groups.set(key, g);
    });
  });
  const plans = [];
  groups.forEach((g, key) => {
    if (g.size < 2) return;
    const rows = Array.from(g.values());
    const prodSum = rows.reduce((s, r) => s + Number(r.mall.price || 0), 0);
    const indivShip = rows.reduce((s, r) => s + r.fee, 0);
    const bundleShip = Math.max.apply(null, rows.map(r => r.fee));
    const bundleTotal = prodSum + bundleShip;
    const indivTotal = rows.reduce((s, r) => s + kdBestTotalOf(r.item), 0);
    const indivProd = rows.reduce((s, r) => s + kdBestOf(r.item).price, 0);
    plans.push({
      key: key,
      rows: rows,
      prodSum: prodSum,
      indivShip: indivShip,
      bundleShip: bundleShip,
      bundleTotal: bundleTotal,
      indivTotal: indivTotal,
      indivProd: indivProd,
      shipSave: indivShip - bundleShip,
      net: bundleTotal - indivTotal // 음수면 묶음이 더 쌈
    });
  });
  plans.sort((a, b) => a.net - b.net || b.rows.length - a.rows.length || a.bundleTotal - b.bundleTotal);
  return plans;
}
function kdBundleHtml(items) {
  const list = Array.isArray(items) ? items : [];
  if (list.length < 2) return "";
  const plans = kdBundlePlans(list);
  if (!plans.length) {
    return `<div class="kd-bundle">
      <div class="kd-bundle-head"><span class="kd-bundle-ico">${icon("box", 16)}</span><div class="kd-bundle-head-txt"><strong>묶음배송 최저가</strong><span>같은 몰에서 함께 담으면 배송비가 1회만 나가요</span></div></div>
      <div class="kd-bundle-note">담은 ${list.length}개 상품의 판매처 정보가 아직 모자라 절감액은 계산하지 못했어요. 상품 상세에서 판매처를 한 번 열면 같은 몰 묶음 계산이 여기에 표시됩니다.</div>
    </div>`;
  }
  // 총액이 가장 유리한 몰을 보여 주고(금액이 똑같은 몰은 한 번만), 배송비 절감액은 따로 계산해 함께 적습니다.
  const win = [];
  plans.forEach(p => { if (p.net < 0 && win.length < 2 && !win.some(w => w.net === p.net)) win.push(p); });
  const shown = win.length ? win : plans.slice(0, 1);
  const bestPlan = plans[0];
  const optHtml = shown.map((p, i) => {
    const badge = p.net < 0 ? `-${fmt(-p.net)}` : (p.net === 0 ? "개별 구매와 동일" : `+${fmt(p.net)}`);
    const shipTxt = p.shipSave > 0
      ? `배송비 ${fmt(p.indivShip)} → ${p.bundleShip > 0 ? fmt(p.bundleShip) : "0원"}`
      : `배송비 ${p.bundleShip > 0 ? fmt(p.bundleShip) + " 1회" : "0원"}`;
    const diff = p.prodSum - p.indivProd;
    const sub = `${shipTxt} · 상품 ${fmt(p.prodSum)}${diff ? ` (개별 최저가 대비 ${diff > 0 ? "+" : "-"}${fmt(Math.abs(diff))})` : ""}`; 
    const rowsHtml = p.rows.map(r =>
      `<a class="kd-bundle-item" href="${esc(safeUrl(toAffiliateUrl(r.mall.name, r.mall.url)))}" data-track-product="${esc(r.item.title)}" data-track-mall="${esc(r.mall.name)}" data-cta="bundle_item" target="_blank" rel="noopener sponsored"><span>${esc(r.item.title)}</span><b>${fmt(r.mall.price)}</b></a>`
    ).join("");
    return `<div class="kd-bundle-opt">
      <div class="kd-bundle-line">
        <span class="kd-bundle-mall">${esc(p.key)}<small>${p.rows.length === list.length ? p.rows.length + "개 묶음" : p.rows.length + "/" + list.length + "개 묶음"}</small></span>
        <span class="kd-bundle-save${p.net < 0 ? "" : " flat"}">${badge}</span>
      </div>
      <div class="kd-bundle-sub">${sub}</div>
      <div class="kd-bundle-line" style="margin-top:6px;">
        <button class="kd-bundle-more" type="button" onclick="kdBundleToggle(${i})">${p.rows.length}개 링크 보기 ▾</button>
      </div>
      <div class="kd-bundle-items" id="kdBundleItems${i}">${rowsHtml}</div>
    </div>`;
  }).join("");
  const headNote = bestPlan.net < 0
    ? `${bestPlan.key}에서 ${bestPlan.rows.length}개를 한 번에 사면 배송비 ${fmt(bestPlan.shipSave)}까지 아껴요`
    : (bestPlan.shipSave > 0
      ? `배송비는 최대 ${fmt(bestPlan.shipSave)} 아끼지만 상품가가 더 비싸요`
      : "지금은 상품마다 가장 싼 몰이 달라, 묶어도 배송비 이득이 크지 않아요");
  const footNote = bestPlan.net < 0
    ? "배송비는 판매처 공개 정보 기준 예상치예요. 무료배송 기준·판매자별 정책에 따라 결제 전 금액이 달라질 수 있습니다."
    : "같은 몰에서 한 번에 받으면 택배를 한 번만 받아 편해요. 배송비는 판매처 정책에 따라 달라질 수 있습니다.";
  const others = plans.filter(p => shown.indexOf(p) < 0);
  const otherTxt = others.length
    ? (others.every(p => p.net === bestPlan.net)
      ? `같은 조건으로 ${others.slice(0, 4).map(p => esc(p.key)).join(" · ")}에서도 살 수 있어요`
      : `다른 몰: ${others.slice(0, 4).map(p => `${esc(p.key)}(${p.net < 0 ? "-" + fmt(-p.net) : "+" + fmt(p.net)})`).join(" · ")}`)
    : "";
  return `<div class="kd-bundle">
    <div class="kd-bundle-head"><span class="kd-bundle-ico">${icon("box", 16)}</span><div class="kd-bundle-head-txt"><strong>묶음배송 최저가</strong><span>${headNote}</span></div></div>
    ${optHtml}
    ${otherTxt ? `<div class="kd-bundle-sub">${otherTxt}</div>` : ""}
    <div class="kd-bundle-note">${footNote}</div>
  </div>`;
}
window.kdBundleToggle = function(i) {
  const el = document.getElementById("kdBundleItems" + i);
  if (!el) return;
  const open = el.classList.toggle("open");
  const opt = el.parentElement;
  const btn = opt ? opt.querySelector(".kd-bundle-more") : null;
  if (btn) btn.textContent = open ? "접기 ▴" : el.children.length + "개 링크 보기 ▾";
};

// ── 고단가 상품 카드·간편결제 할인 팁 (30만 원 이상) ─────────────
const KD_CARD_TIP_MIN = 300000;
const KD_CARD_TIP_HINTS = {
  "쿠팡": "쿠페이머니 적립 + 제휴카드 청구할인",
  "네이버": "네이버페이 포인트 적립",
  "G마켓": "스마일페이·카드사 할인",
  "옥션": "스마일페이·카드사 할인",
  "11번가": "카드사 즉시·청구할인",
  "SSG": "SSG머니·카드사 할인",
  "롯데온": "롯데카드·L.POINT 적립",
  "하이마트": "카드사 무이자·즉시할인",
  "교보문고": "카드사 할인·포인트 적립",
  "예스24": "카드사 할인·포인트 적립"
};
function kdCardTipHtml(it) {
  const now = Number(it && it.now) || 0;
  if (!it || now < KD_CARD_TIP_MIN) return "";
  const malls = (Array.isArray(it.malls) && it.malls.length ? it.malls : getMallList(it))
    .filter(m => m && m.url && kdMallKey(m.name));
  const seen = new Set();
  const chips = malls.filter(m => {
    const k = kdMallKey(m.name);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 4).map(m => {
    const key = kdMallKey(m.name);
    return `<a class="kd-cardtip-chip" href="${esc(safeUrl(toAffiliateUrl(m.name, m.url)))}" data-track-product="${esc(it.title)}" data-track-mall="${esc(m.name)}" data-cta="cardtip_mall" target="_blank" rel="noopener sponsored" title="${esc(key + " · " + (KD_CARD_TIP_HINTS[key] || "카드 혜택 확인"))}">${esc(key)} ${fmt(m.price)} ${icon("arrowRight", 11)}</a>`;
  }).join("");
  return `<div class="kd-cardtip">
    <div class="kd-cardtip-head"><span>${icon("card", 15)}</span><span>카드·간편결제 추가 할인 팁</span><span class="kd-cardtip-tag">30만 원 이상</span></div>
    <ul class="kd-cardtip-list">
      <li><b>카드사 즉시·청구할인</b> <em>결제창에서 자동 적용되는 경우가 많아요. 할인 전·후 금액을 꼭 비교하세요.</em></li>
      <li><b>간편결제 적립</b> <em>쿠페이머니·네이버페이·토스페이 등 결제수단별 적립률이 달라요. 실적·한도 조건도 함께 확인하세요.</em></li>
      <li><b>무이자 할부</b> <em>30만 원 이상은 카드사 6~12개월 무이자 행사가 자주 열립니다(대상 카드·기간 확인).</em></li>
    </ul>
    ${chips ? `<div class="kd-cardtip-malls">${chips}</div>` : ""}
    <div class="kd-cardtip-note">혜택은 카드사·판매처·기간별로 달라지고 키덜트드롭이 할인액을 보장하지 않아요. 결제 전 결제창에서 최종 금액을 확인하세요.</div>
  </div>`;
}

function cartItemsAll() {
  return allItems().filter(it => it && it.id && isInCart(it.id));
}

function renderCartUI() {
  const cartItems = cartItemsAll();
  const count = cartItems.length;
  const total = cartItems.reduce((s, it) => s + (Number(it.now) || 0), 0);
  const origTotal = cartItems.reduce((s, it) => s + (Number(it.orig) || Number(it.now) || 0), 0);
  const save = Math.max(0, origTotal - total);

  const bundleEl = document.getElementById("cartBundle");
  if (bundleEl) bundleEl.innerHTML = kdBundleHtml(cartItems);

  const listEl = document.getElementById("cartList");
  if (listEl) {
    listEl.innerHTML = cartItems.map(it => `
      <div class="cart-item">
        <div class="cart-item-meta">
          <div class="cart-item-title">${esc(it.title)}</div>
          <div class="cart-item-price">${fmt(it.now)}${discountInfo(it).base === "orig" ? ` <span style="color:var(--muted);text-decoration:line-through;font-size:11px;">${fmt(it.orig)}</span>` : ""}</div>
        </div>
        <div class="cart-item-acts">
          <a class="cart-link" href="${esc(safeUrl(toAffiliateUrl("", it.sourceUrl || it.url)))}" data-track-product="${esc(it.title)}" data-track-mall="장바구니" data-cta="cart_buy" target="_blank" rel="noopener">구매</a>
          <button class="cart-del" type="button" onclick="toggleCart('${jsq(it.id)}')">삭제</button>
        </div>
      </div>
    `).join("") || `<div class="cart-empty"><span class="ce-ico">${icon("cart", 22)}</span><b>장바구니가 비어 있어요</b><span>상품을 누르고 <b>+ 장바구니</b>를 눌러 담아 보세요</span></div>`;
  }

  const sumEl = document.getElementById("cartSummary");
  if (sumEl) {
    sumEl.innerHTML = count ? `<span>합계 (${count}개)</span><span>${fmt(total)}</span>` : "";
    sumEl.hidden = count === 0;
  }
  const saveEl = document.getElementById("cartSaveNote");
  if (saveEl) saveEl.textContent = count ? `정가 대비 ${fmt(save)} 절약` : "";

  renderNavBadges();
}

function renderCmpBtn() {
  const btn = document.getElementById("cmpHeadBtn");
  if (!btn) return;
  const num = document.getElementById("cmpHeadCount");
  if (num) num.textContent = `${compareIds.length}/2`;
  btn.classList.toggle("has", compareIds.length > 0);
  btn.classList.toggle("show", compareIds.length > 0);
  renderCmpDock();
}

function renderCmpDock() {
  const dock = document.getElementById("cmpDock");
  if (!dock) return;
  const show = !usedMode && compareIds.length > 0;
  dock.hidden = !show;
  if (!show) return;
  const items = compareIds.map(id => findItem(id) || getMetaItem(id)).filter(Boolean);
  const thumbs = items.map(x => `<span class="cmp-dock-thumb">${x.thumbUrl ? `<img src="${esc(x.thumbUrl)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()" />` : icon("box", 17)}</span>`).join("");
  dock.innerHTML = `<div class="cmp-dock-items">${thumbs}${items.length < 2 ? `<span class="cmp-dock-empty">+</span>` : ""}</div>
    <div class="cmp-dock-txt">${items.length < 2 ? `<b>${items.length}/2 담김</b><span>비교할 상품 1개를 더 골라보세요</span>` : `<b>2개 담김</b><span>가격·스펙을 나란히 비교해요</span>`}</div>
    ${items.length === 2 ? `<button class="cmp-dock-cta" type="button" onclick="openCompareModal()">⚖️ 2개 비교하기 →</button>` : ""}
    <button class="cmp-dock-x" type="button" onclick="clearCompare()" aria-label="비교 초기화">×</button>`;
}

let LIVE_ITEMS = [];
let liveBusy = false;
let displayLimit = 20;
let activeReqToken = 0;
let renderTimer = 0;
let renderPending = false;
const RENDER_GAP_MS = 260;
// 실시간 검색 응답이 여러 번 들어와도 프레임마다 DOM 을 다시 만들지 않도록 묶어서 한 번만 그립니다.
function scheduleRender() {
  renderPending = true;
  if (renderTimer) return;
  renderTimer = setTimeout(() => {
    renderTimer = 0;
    if (!renderPending) return;
    renderPending = false;
    requestAnimationFrame(render);
  }, RENDER_GAP_MS);
}
// 네이버 쇼핑 CDN은 파일마다 만들어 두는 크기가 달라서, 최근 업로드분은 ?type=f400 이 404가 납니다.
// (실측 2026-12-10: shop-phinf …jpg?type=f500_500 → 200, 같은 파일 ?type=f400 → 404)
// 핫딜 카드 사진은 /api/img 프록시로 원본 크기를 받아 깨지지 않게 합니다.
function kdDropThumb(u) {
  const s = String(u || "").trim();
  if (!s) return "";
  if (/shop-phinf\.pstatic\.net|phinf\.naver\.com/i.test(s)) return "/api/img?url=" + encodeURIComponent(s);
  return s;
}

// '오늘의 핫딜' 고정 제휴 카드(NAVER_CONNECT_DROPS·FEM_HOT_AFFILIATE)는 목록을 그릴 때만
// 임시 객체로 쓰여 ITEMS/LIVE_ITEMS 에 남지 않습니다. 그래서 핫딜 카드를 누르면
// openDetail 이 상품을 찾지 못해 '상품 정보를 찾을 수 없습니다'가 떴습니다(2026-12-10 제보).
// ID로 같은 모양의 상품을 다시 만들어 상세 모달이 열리게 합니다.
function kdAffiliateDropItem(id) {
  const key = String(id || "");
  if (!key) return null;
  const lists = [];
  try { if (Array.isArray(NAVER_CONNECT_DROPS)) lists.push(NAVER_CONNECT_DROPS); } catch (e) {}
  try { if (typeof FEM_HOT_AFFILIATE !== "undefined" && Array.isArray(FEM_HOT_AFFILIATE)) lists.push(FEM_HOT_AFFILIATE); } catch (e) {}
  for (const list of lists) {
    const d = list.find(x => x && String(x.id) === key);
    if (!d) continue;
    const av = (typeof kdAffVGet === "function") ? kdAffVGet(d) : null;
    const now = av ? Number(av.total) || 0 : Number(d.now) || 0;
    const orig = Number(d.orig) || 0;
    const mall = av ? (av.mall || d.mall || "네이버") : (d.mall || "네이버 쇼핑커넥트");
    const buyUrl = av ? (av.url || d.link || "") : (d.link || "");
    return {
      id: String(d.id), cat: d.cat || "", catLabel: av ? ("제휴 · " + mall) : ((typeof CHIP_LABEL === "object" && CHIP_LABEL[d.cat]) || ""),
      brand: d.brand || "", title: d.title || "", now: now, orig: orig,
      low: av ? Math.min(Number(av.low) || now, now) : now, high: Math.max(orig, now), avg: av ? Math.round((Math.min(Number(av.low) || now, now) + Math.max(orig, now)) / 2) : now, affDrop: !av, affVerified: !!av,
      thumbUrl: kdDropThumb(d.thumb), img: kdDropThumb(d.thumb), url: buyUrl, sourceUrl: buyUrl,
      badges: ["제휴"], summary: av ? ("제휴 · " + mall) : "", specs: [], history: [],
      malls: av ? av.malls : [{ name: mall, price: now, url: d.link || "", delivery: "무료배송" }]
    };
  }
  return null;
}
function findItem(id) {
  const key = String(id);
  // NEW_REF_EXTRA(중고→신품 참고 후보)도 상세로 열 수 있게 같은 목록에 넣습니다.
  let extra = [];
  try { extra = NEW_REF_EXTRA || []; } catch (e) {}
  return ITEMS.find(x => x.id === key) || LIVE_ITEMS.find(x => x.id === key) || extra.find(x => x && x.id === key) || getMetaItem(key) || kdAffiliateDropItem(key) || kdPopRotFind(key);
}

// ── 보기 전환 로딩(스켈레톤) ─────────────────────────────────────
// 탭·소분류를 바꾸면 6~8칸 스켈레톤을 0ms로 먼저 깔고, 첫 데이터가 도착하면
// 자연스럽게 실제 카드로 교체합니다(빈 화면·1~2개만 덜렁 뜨는 현상 방지).
let kdLoadKey = "";
let kdLoadUntil = 0;
let kdLoadTimer = 0;
function kdViewKeyNow() {
  const sEl = document.getElementById("sort");
  return `${activeCat}|${activeSub}|${activeSub3}|${sEl ? sEl.value : ""}`;
}
function kdBeginViewLoad(holdMs) {
  kdLoadKey = kdViewKeyNow();
  const hold = Number(holdMs) || 1600;
  kdLoadUntil = Date.now() + hold;
  try { kdResetInfinite(); } catch (eRI) {}
  try { clearTimeout(kdLoadTimer); } catch (e) {}
  kdLoadTimer = setTimeout(() => {
    if (kdLoadKey === kdViewKeyNow()) { kdLoadKey = ""; try { render(); } catch (e) {} }
  }, hold + 60);
}
// 홈(최저가) 첫 화면 상단 1~8위는 뒤늦게 도착한 시드로 밀어내지 않습니다(Append-Only).
let kdHomePin = { key: "", ids: [] };
function kdResetHomePin() { kdHomePin = { key: "", ids: [] }; }

// '상품 더 보기'·'실시간 최저가 새로고침'은 최저가·중고 목록에서만 보입니다.
function kdSyncListChrome() {
  const liveListTab = !usedMode && !window.__kdMapMode && !window.__kdCalMode && activeCat !== "fav";
  const syncBtn = document.getElementById("promptSyncBtn");
  if (syncBtn) syncBtn.style.display = liveListTab ? "" : "none";
  if (!liveListTab) {
    const more = document.getElementById("liveMoreWrap");
    if (more) more.style.display = "none";
  }
}

// 찜·장바구니에 담긴 상품은 화면에서 본 내용을 스냅샷으로 남겨,
// 다른 모드(남/여)로 바꾸거나 다시 열어도 카드가 그대로 보이게 합니다.
function kdRepairSnapshots() {
  try {
    const need = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const m = k.match(/^kd_(fav|cart)_(.+)$/);
      if (!m) continue;
      if (localStorage.getItem(k) !== "1") continue;
      if (!localStorage.getItem(metaKey(m[2]))) need.push(m[2]);
    }
    need.forEach(id => { const it = findItem(id); if (it) rememberItem(it); });
  } catch (e) {}
  try { if (typeof kdEnsureFavPrices === "function") kdEnsureFavPrices(); } catch (e2) {}
}

function mallSortByTotal(list) {
  // 배송비가 확정된 판매처를 먼저, 조건부·확인 필요 판매처는 뒤로 보냅니다.
  // (배송비 0원으로 단정해 엉뚱한 판매처를 1등으로 올리지 않기 위함 — 2026-12-08)
  const knownOf = (m) => (shipKnown(m && m.delivery, m && m.name) ? 0 : 1);
  // 동일 배송비 포함 총액이면 실전환 검증 제휴사(linkprice·coupang 등)를 앞에 둡니다. 최저가 순서는 그대로.
  const tieOf = (m) => (typeof KD_MATCH !== "undefined" && KD_MATCH && KD_MATCH.tieRank ? KD_MATCH.tieRank(m && m.name) : 0);
  return [...list].sort((a, b) => {
    const ka = knownOf(a), kb = knownOf(b);
    if (ka !== kb) return ka - kb;
    const ta = Number(a.price) + mallFee(a.delivery, a.name);
    const tb = Number(b.price) + mallFee(b.delivery, b.name);
    if (ta !== tb) return ta - tb;
    return tieOf(a) - tieOf(b);
  });
}

function mallRowHtml(m, idx, it) {
  const fee = mallFee(m.delivery, m.name);
  const known = shipKnown(m.delivery, m.name);
  const total = (Number(m.price) || 0) + fee;
  const best = idx === 0 && known;
  const ship = mallShipLabel(m.delivery, m.name);
  // 판매처가 실제로 올린 상품명(에누리 priceList)이 있으면 hover 로 보여 줍니다.
  // (스위치2 2인용 패키지처럼 판매처마다 구성이 다른 상품에서 무엇을 사는지 확인할 수 있게 — 2026-12-12 QA 버그 2)
  const sellerTitle = m.productName ? ` · 판매처 표기: ${m.productName}` : "";
  return `
    <a class="mall-row ${best ? "best" : ""}" href="${esc(safeUrl(toAffiliateUrl(m.name, m.url)))}" data-track-mall="${esc(m.name)}" data-cta="mall_row" title="${esc(String(m.name || "") + sellerTitle)}" target="_blank" rel="noopener">
      <span class="mall-meta">
        <span class="mall-name">${best ? icon("trophy", 13) : ""}${esc(m.name)}</span>
        <span class="mall-ship">${esc(ship)}</span>
      </span>
      <strong>${fmt(total)}${known ? "" : ' <em class="ship-plus">+배송비</em>'}</strong>
    </a>`;
}

function detailMallInitialHtml(it, isLive) {
  if (isLive) return `<div class="mall-skel">몰별 실시간 최저가 불러오는 중…</div>`;
  const list = mallSortByTotal(getMallList(it));
  return list.map((m, i) => mallRowHtml(m, i, it)).join("");
}

function filterOutlierMalls(malls) {
  const clean = (Array.isArray(malls) ? malls : [])
    .map(m => Object.assign({}, m, { price: Number(m && m.price) || 0 }))
    .filter(m => m.price > 0);
  if (!clean.length) return [];
  const low = Math.min(...clean.map(m => m.price));
  const med = medianOf(clean.map(m => m.price));
  const kept = clean.filter(m => m.price <= low * 1.5 && (!med || m.price <= med * 1.4));
  return kept.length ? kept : [clean.find(m => m.price === low)].filter(Boolean);
}

// 상세에서 '중앙값'으로 보여 줄 하나의 값 — 중앙값 기준 박스·게이지 가운데·'대비' 문구가
// 같은 숫자를 쓰도록 한 곳에서 고릅니다(2026-12-12 3차 QA: 레고 71846 123,900 ↔ 124,810).
function kdMedianShown(it, deal) {
  try {
    const s = deal && deal.stats;
    if (s && s.source === "malls" && s.count >= 3 && Number(s.median) > 0) return Number(s.median);
    if (Number(it && it.refMedian) > 0) return Number(it.refMedian);
  } catch (e) {}
  return 0;
}

// 상세 모달의 '할인율 기준' 박스: 어떤 값과 비교했는지 명확히 읽히도록 표시합니다.
function makePriceBandBox(it, deal) {
  const now = Number(it.now) || 0;
  const s = deal && deal.stats;
  let median = 0, count = 0, low = 0, high = 0, excluded = 0, head = "";
  if (s && s.source === "malls" && s.count >= 3) {
    median = Number(s.median) || 0;
    count = s.count; low = s.low; high = s.high; excluded = s.excluded || 0;
    head = "실제 판매처 중앙값 기준";
  } else if (Number(it.refMedian) > 0) {
    median = Number(it.refMedian) || 0;
    count = Number(it.refCount) || 0;
    head = "다수 판매처 중앙값 기준";
  }
  if (!median || !now) return "";
  const diff = Math.round((1 - now / median) * 100);
  // 2026-12-12 2차 QA: 현재가가 중앙값과 60% 넘게 벌어지면 가격 자체가 틀렸을 수 있어
  // '-90%' 같은 숫자를 보여 주지 않습니다.
  const diffHtml = Math.abs(diff) > 60
    ? `<em>기준가 확인 중</em>`
    : diff > 0 ? `<em>중앙값보다 ${diff}% 저렴</em>` : diff < 0 ? `<em class="over">중앙값보다 ${Math.abs(diff)}% 비쌈</em>` : `<em>중앙값과 같음</em>`;
  return `<div class="price-band">
    <div class="price-band-head"><span>${head}</span><span>${count ? `${count}곳` : ""}</span></div>
    <div class="price-band-main"><strong>${fmt(median)}</strong><span>중앙값</span>${diffHtml}</div>
    ${low && high && high > low ? `<div class="price-band-range">실제 가격대(배송비 포함) ${fmt(low)} ~ ${fmt(high)}</div>` : ""}
    ${excluded > 0 ? `<div class="price-band-note">단종·웃돈 매물 ${excluded}곳은 기준가 계산에서 제외했습니다.</div>` : ""}
  </div>`;
}

const DETAIL_CACHE = new Map();
// '배송비 포함 실구매가' 옆 배지는 '포함/별도'를 분명히 적습니다.
function shipNoteHtml(d) {
  const info = d || { known: false, fee: 0, conditional: false };
  const badge = t => `<em style="color:var(--muted);background:var(--surface);">${t}</em>`;
  if (!info.known) return badge("배송비 미확인");
  if (info.fee > 0) return badge(`배송비 ${fmt(info.fee)} 포함`);
  if (info.conditional) return badge("조건부 무료");
  return `<em>무료배송</em>`;
}

// 단독 판매처(쿠팡·네이버·전문몰·직구) 상품: /api/detail에 여러 판매처가 없어도
// '불러오지 못했습니다' 대신 지금 확인된 판매처 1곳을 표로 보여 줍니다.
function renderDetailSingleSeller(it) {
  const headEl = document.getElementById("detailMallHead");
  const listEl = document.getElementById("detailMallList");
  if (!headEl || !listEl || !it) return false;
  const buy = dropBuyTarget(it);
  const buyIsSearch = !!(buy && buy.search) || kdIsSearchUrl(buy && buy.url);
  const name = buy.mall || it.mall || (buyIsSearch ? "쿠팡 검색" : "판매처");
  const price = Number(it.now) || 0;
  const url = buy.url || it.sourceUrl || it.url || "";
  const delivery = it.delivery || it.ship || it.deliveryText || "";
  headEl.textContent = "지금 확인된 최저가 1곳";
  refreshDetailSellerBadge(it, buyIsSearch ? 0 : 1, false);
  const ship = esc(mallShipLabel(delivery, name));
  const row = url
    ? mallRowHtml({ name: name, price: price, url: url, delivery: delivery }, 0)
    : `<div class="mall-row best"><span class="mall-meta"><span class="mall-name">${icon("trophy", 13)}${esc(name)}</span><span class="mall-ship">${ship}</span></span><strong>${fmt(price)}</strong></div>`;
  listEl.innerHTML = row + (buyIsSearch
    ? `<div class="mall-single-note">판매처 상품 페이지를 확인하지 못한 상품이에요. 아래 <b>쿠팡에서 검색하기</b>로 검색 결과를 열어 주세요. 같은 상품이 없거나 가격이 다를 수 있어요.</div>`
    : `<div class="mall-single-note">지금 확인된 최저가 판매처예요. 판매처 목록을 불러오지 못했을 때는 이 한 곳만 보여 드리고, 아래 <b>최저가 바로가기</b>로 바로 이동할 수 있어요.</div>`);
  try { kdRenderDetailAffExit(it, [{ name: name, url: url, price: price, delivery: delivery }]); } catch (eAff1) {}
  return true;
}

window.renderDetailSingleSeller = renderDetailSingleSeller;

// 카드 태그의 '78곳'은 이 상품을 파는 전체 판매처 수입니다. 상세의 몰 목록은 그중 조회된 곳만 나오므로,
// 두 숫자를 함께 적어 '78곳을 다 비교한다'처럼 읽히지 않게 합니다.
function detailSellerTotal(it) {
  const m = String((it && it.tag) || "").match(/([0-9][0-9,]*)\s*곳/);
  return m ? Number(String(m[1]).replace(/,/g, "")) || 0 : 0;
}

function mallHeadText(total, shown) {
  if (!shown) return "";
  return "배송비 포함 총액순";
}
// 상세 헤더의 판매처 배지: '판매처 77곳'만 적으면 77곳을 다 비교한 것처럼 읽힙니다.
// 실제로 가격을 확인한 몰 수를 앞세우고, 전체 판매처 수는 뒤에 붙입니다.
function detailSellerBadgeText(it, shown, loading) {
  const total = detailSellerTotal(it);
  if (loading) return total ? `전체 ${total}곳 중 확인 중` : "판매처 확인 중";
  // 직행 판매처가 0곳(쿠팡 검색으로만 나가는 상품)이면 '1곳 비교'처럼 읽히지 않게 시세 기준으로 적습니다(2026-12-12).
  if (!shown) return "시세 기준";
  if (total > shown) return `전체 ${total}곳 중 ${shown}곳 확인`;
  return `판매처 ${shown}곳 비교`;
}
function refreshDetailSellerBadge(it, shown, loading) {
  const el = document.getElementById("detailSellerBadge");
  if (!el) return;
  const txt = detailSellerBadgeText(it, shown, loading);
  el.textContent = txt;
  el.hidden = !txt;
  // '전체 N곳 중 M곳 확인'만 적으면 나머지 몰이 왜 없는지를 알 수 없습니다.
  // 확인하지 못한 몰 수와 이유(검색 결과로 연결)를 바로 아래에 적어 둡니다(2026-12-12 QA).
  const noteEl = document.getElementById("detailMallNote");
  if (noteEl) {
    const total = detailSellerTotal(it);
    const miss = (!loading && shown > 0 && total > shown) ? (total - shown) : 0;
    noteEl.hidden = !(miss > 0);
    if (miss > 0) {
      noteEl.textContent = "확인하지 못한 " + miss + "곳은 상품 페이지가 없어 일부는 검색 결과로 연결됩니다. 표시 가격은 확인된 몰 기준이에요.";
    }
  }
}

// 2026-12-12 3차 QA(버그 2): 판매처 목록이 늦게 도착해 가격이 바뀌면, 상단 할인율(%)·기준가·
// '중앙값 대비'·중앙값 기준 박스를 '지금 값'으로 다시 계산해 같은 숫자끼리 맞춥니다.
// (Steam Deck OLED: 가격은 1,163,900원으로 갱신됐는데 쿠팡 917,600원 기준 -47%가 남던 문제)
function kdRefreshDetailPrice(it) {
  if (!it) return;
  const now = Number(it.now) || 0;
  if (!now) return;
  const deal = discountInfo(it);
  const pct = deal.pct;
  const hero = document.querySelector("#detailModal .detail-price");
  if (hero) {
    let pctEl = hero.querySelector(".pct");
    if (pct > 0) {
      if (pctEl) pctEl.textContent = "-" + pct + "%";
      else hero.insertAdjacentHTML("afterbegin", `<span class="pct">-${pct}%</span>`);
      // 화면에 적히는 기준가와 할인율의 계산 기준을 반드시 같은 값으로 맞춥니다.
      const base = Number(deal.ref) || Number(it.orig) || 0;
      let origEl = hero.querySelector(".orig-price");
      if (base > now) {
        if (origEl) origEl.textContent = fmt(base);
        else hero.insertAdjacentHTML("beforeend", `<span class="orig-price">${fmt(base)}</span>`);
      } else if (origEl) origEl.remove();
    } else {
      if (pctEl) pctEl.remove();
      const origEl = hero.querySelector(".orig-price");
      if (origEl) origEl.remove();
    }
    const nowEl = document.getElementById("detailNowPrice");
    if (nowEl) nowEl.textContent = fmt(now);
  }
  // '왜 지금 사면 좋을까요' — 중앙값 대비 문구도 같은 기준으로 다시 계산합니다.
  try {
    const g = kdGaugeRange(it);
    const refAvg = kdMedianShown(it, deal);
    const highV = Math.max(Number(it.high) || now, now);
    // 게이지 가운데 값과 같은 중앙값을 씁니다(게이지는 72,960 / 93,400 / 99,680 인데
    // '평균가 대비 평균가 수준'으로 나오던 문제 — 2026-12-17).
    const useRefAvg = g ? g.basis === "malls" : (refAvg > 0 && refAvg < highV);
    const avgV = g ? (Number(g.med) || now) : (useRefAvg ? refAvg : (Number(it.avg) > 0 ? Number(it.avg) : now));
    const gap = Math.round(avgV) - Math.round(now);
    const lbl = document.getElementById("detailAvgLabel");
    if (lbl) lbl.textContent = useRefAvg ? "다수 판매처 중앙값 대비" : "평균가 대비";
    const diffEl = document.getElementById("detailAvgDiff");
    if (diffEl) diffEl.innerHTML = gap > 0 ? `<strong class="diff">${fmt(gap)} 저렴</strong>` : `<strong>${useRefAvg ? "중앙값" : "평균가"} 수준</strong>`;
  } catch (eAvg) {}
  // 중앙값 기준 박스는 값이 바뀌면 통째로 다시 그립니다.
  try {
    const body = document.getElementById("detailBody");
    const band = body ? body.querySelector(".price-band") : null;
    const next = makePriceBandBox(it, deal);
    if (band && next) band.outerHTML = next;
    else if (band && !next) band.remove();
    else if (!band && next && body) {
      const anchor = body.querySelector(".gauge-box") || body.querySelector(".whybuy");
      if (anchor) anchor.insertAdjacentHTML("afterend", next);
    }
  } catch (eBand) {}
}

function renderDetailMalls(malls, it) {
  const headEl = document.getElementById("detailMallHead");
  const listEl = document.getElementById("detailMallList");
  const list = mallSortByTotal(filterOutlierMalls(malls));
  if (!headEl || !listEl || !list.length) return false;
  headEl.textContent = mallHeadText(detailSellerTotal(it), list.length);
  refreshDetailSellerBadge(it, list.length, false);
  listEl.innerHTML = list.map((m, i) => mallRowHtml(m, i, it)).join("");
  const buyBtn = document.getElementById("detailBuyBtn");
  if (buyBtn) {
    // 상세의 '최저가 바로 사러가기'도 목록 카드와 같은 규칙 — 실제 몰 목록의 배송비 포함 최저가 몰로 보내고,
    // 33종 제휴 매칭은 그 가격 이하일 때만 씁니다(2026-12-22 QA: SSG 최저가인데 쿠팡으로 가던 문제).
    const affx = affExtraBuyTarget(it);
    const bestM = list[0];
    const bestMTotal = (Number(bestM.price) || 0) + mallFee(bestM.delivery, bestM.name);
    const useAffx = !!affx && (!bestMTotal || (Number(affx.total) || 0) <= bestMTotal);
    buyBtn.href = useAffx ? affx.url : toAffiliateUrl(bestM.name, bestM.url);
    buyBtn.setAttribute("data-track-mall", useAffx ? (affx.mall || "") : (bestM.name || ""));
    // 실제 판매처 목록이 도착했으면 '쿠팡 검색' 표기를 '최저가 바로 사러가기'로 되돌립니다.
    const lbl = buyBtn.querySelector("span");
    if (lbl) lbl.textContent = "최저가 바로 사러가기";
    const searchNote = document.querySelector("#detailModal .detail-search-note");
    if (searchNote) searchNote.remove();
  }
  // 판매처 목록이 도착했으면 카드·모달 상단가·'배송비 포함 실구매가'도 같은 값으로 맞춥니다.
  // (상세를 열어 확인한 값은 '확정가'로 다시 저장해 이후 모든 화면이 그 금액을 씁니다.)
  if (it) {
    const listPriceBefore = Number(it.now) || 0;
    it.malls = malls;
    syncItemNow(it, true);
    const nowV = Number(it.now) || 0;
    const info = mallPriceInfo(it);
    const best = (info && info.best) || list[0];
    const bestTotal = (Number(best.price) || 0) + mallFee(best.delivery, best.name);
    const prodLow = info ? info.lowPrice : Math.min(...list.map(m => Number(m.price) || 0).filter(Boolean));
    if (nowV) {
      const nowEl = document.getElementById("detailNowPrice");
      if (nowEl) nowEl.textContent = fmt(nowV);
      const lowEl = document.getElementById("detailLowPrice");
      if (lowEl) lowEl.textContent = fmt(prodLow || nowV);
      const totalEl = document.getElementById("detailBestTotal");
      if (totalEl) totalEl.textContent = fmt(bestTotal || nowV);
      updateCardPrice(it);
      // 목표가 -5/-10/-15% 버튼 금액도 새 가격 기준으로 다시 맞춥니다.
      try { refreshTargetChips(it); } catch (eTC) {}
      // 실제 판매처가 확인됐으니 카드의 '시세' 칩·'검색' 문구도 최저가 표기로 바꿉니다(2026-12-10).
      try { if (typeof kdCardCtaRefresh === "function") kdCardCtaRefresh(it); } catch (eCta) {}
      // 카드의 할인 배지·정가·시세 게이지도 상세에서 확인된 실제 최저가로 맞춥니다.
      // 시세 게이지의 최저점은 '지금 확인된 판매처의 배송비 포함 최저 총액'입니다.
      // 상품가만 낮은 몰을 최저점으로 잡으면 목록과 무관한 '최저가보다 N% 높아요'가 나옵니다(2026-12-08).
      let lowTotal = 0;
      try {
        const totals = list.map(m => (Number(m.price) || 0) + mallFee(m.delivery, m.name)).filter(v => v > 0);
        if (totals.length) lowTotal = Math.min.apply(null, totals);
      } catch (eLT) {}
      try { it.low = lowTotal > 0 ? Math.min(lowTotal, nowV || lowTotal) : it.low; } catch (eL) {}
      try { if (typeof kdPatchCardPrices === "function") kdPatchCardPrices([it]); } catch (eP) {}
      try { refreshDetailGauge(it); } catch (eG) {}
      // 2026-12-12 3차 QA(버그 2): 가격이 바뀌었으면 할인율·기준가·중앙값 박스도 같은 값으로 다시 그립니다.
      try { kdRefreshDetailPrice(it); } catch (eRP) {}
      // 확인된 판매처 최저가와 화면 표시가가 크게 벌어질 때(호가·다른 구성 등)는 이유를 적어 둡니다.
      try {
        const lowTotalNow = (function () {
          const totals = list.map(m => (Number(m.price) || 0) + mallFee(m.delivery, m.name)).filter(v => v > 0);
          return totals.length ? Math.min.apply(null, totals) : 0;
        })();
        const shownNow = Number(it.now) || 0;
        const notes = listEl.querySelectorAll(".mall-price-note");
        Array.prototype.forEach.call(notes, n => n.remove());
        if (lowTotalNow > 0 && shownNow > 0 && Math.abs(lowTotalNow - shownNow) > shownNow * 0.05) {
          listEl.insertAdjacentHTML("beforeend", `<div class="mall-single-note mall-price-note">확인된 판매처 최저 <b>${fmt(lowTotalNow)}</b> · 화면 표시가 <b>${fmt(shownNow)}</b>${listPriceBefore && listPriceBefore !== shownNow ? `(검색 시점 ${fmt(listPriceBefore)})` : ""}</div>`);
        }
      } catch (ePN) {}
      // 판매처 목록이 늦게 도착해 가격이 바뀌면 목표가 버튼(-5/-10/-15%)도 새 가격으로 다시 그립니다.
      // (예전에는 구 가격 기준 금액이 남아 있었습니다 — 2026-12-12 QA 버그 1·14)
      try {
        const tb = document.querySelector("#detailModal .target-box");
        if (tb) tb.outerHTML = makeTargetBox(it);
      } catch (eTb) {}
      if (Number(localStorage.getItem("kd_target_" + it.id) || 0) > 0) renderAlertBadge();
    }
    const noteEl = document.getElementById("detailShipNote");
    if (noteEl) noteEl.innerHTML = shipNoteHtml(parseDelivery(best.delivery, best.name));
  }
  try { kdRenderDetailAffExit(it, list); } catch (eAff2) {}
  return true;
}

// ── 시세 게이지(최저점·중앙값·고점) ───────────────────────────────────────
// 2026-12-17: 실시간(에누리) 상품은 검색 응답의 high·avg 가 '최저가의 1.35배' 상한에 걸려
// low=high=avg=현재가로 접혀 오고, 게이지가 그 값을 그대로 써서 세 칸이 모두 현재가로
// 나왔습니다(레고 75324·42138). 확인된 판매처 목록(/api/detail)이 있으면 그 실제 가격대를
// 쓰고, 가격대가 확인되지 않았을 때만 저장된 시세(low/high/avg)로 내려갑니다.
// 값은 바로 아래 '실제 판매처 중앙값 기준' 박스와 같은 재료(판매처 상품가)에서 뽑아,
// 한 화면에 적히는 중앙값·가격대가 서로 다른 숫자로 어긋나지 않게 합니다.
// 비교할 폭이 없으면(판매처 가격이 모두 같거나 한 곳뿐) null 을 돌려 게이지를 그리지 않습니다.
function kdGaugeRange(it) {
  if (!it) return null;
  const now = Number(it.now) || 0;
  const list = filterOutlierMalls(Array.isArray(it.malls) ? it.malls : []);
  if (list.length >= 2) {
    const st = priceStats({ malls: list, now: now });
    if (st && st.source === "malls" && Number(st.high) > Number(st.low)) {
      const low = Number(st.low) || 0;
      const high = Number(st.high) || 0;
      let med = Number(st.median) || 0;
      if (!(med > low && med < high)) med = Math.round((low + high) / 2);
      // '지금이 가장 싼 가격이에요' 문구는 배송비까지 넣은 실제 결제액끼리 비교해야
      // 같은 몰인데 '최저가보다 3% 높아요'로 잘못 나오지 않습니다(상품가 91,520 + 배송 3,000).
      const totals = list.map(m => (Number(m.price) || 0) + (mallFee(m.delivery, m.name) || 0)).filter(v => v > 0);
      return { low: low, med: med, high: high, lowTotal: totals.length ? Math.min.apply(null, totals) : 0, count: Number(st.count) || list.length, basis: "malls" };
    }
    // 확인된 판매처 가격이 모두 같으면 비교할 시세 폭이 없습니다 — 저장된 시세로 미루지 않고 숨깁니다.
    return null;
  }
  const safe = safePriceFields(it);
  const low = Math.min(Number(safe.low) || now, now || Number(safe.low) || 0);
  const high = Math.max(Number(safe.high) || now, now);
  if (!(low > 0) || !(high > low)) return null;
  const avg = Number(safe.avg) || 0;
  const med = avg > low && avg < high ? avg : Math.round((low + high) / 2);
  return { low: low, med: med, high: high, lowTotal: 0, count: 0, basis: "item" };
}

function kdGaugeNoteText(g, now, it) {
  const base = Number(g && (g.lowTotal || g.low)) || 0;
  const n = Number(now) || 0;
  const gapLow = base > 0 && n > 0 ? Math.round(((n - base) / base) * 100) : 0;
  // 2026-12-22 QA: '전체 28곳 중 4곳 확인'일 때 '지금이 가장 싼 가격'이라고 단정하지 않습니다.
  // 확인한 판매처 범위를 문장에 밝히고, 확인하지 못한 몰이 있으면 표현을 낮춥니다.
  const total = it ? detailSellerTotal(it) : 0;
  const cnt = Number(g && g.count) || 0;
  const partial = !!(g && g.basis === "malls" && total > cnt && cnt > 0);
  const scope = partial ? `확인된 ${cnt}곳 중 ` : (g && g.basis === "malls" && cnt > 0 ? `판매처 ${cnt}곳 중 ` : "");
  const tail = partial ? ` 전체 ${total}곳 중 ${cnt}곳만 확인한 가격이에요.` : "";
  if (gapLow <= 2) return partial ? `${scope}<b>가장 싼 가격</b>이에요.${tail}` : `지금이 <b>가장 싼 가격</b>이에요.`;
  if (gapLow <= 10) return `${scope}최저가보다 <b>${gapLow}%</b> 높아요. 조금 더 기다려 볼까요?${tail}`;
  return `${scope}최저가보다 <b>${gapLow}%</b> 비싸요. 목표가를 걸어 두면 알려 드릴게요.${tail}`;
}

// 게이지 마크업은 처음 그릴 때(상세)와 판매처 목록이 늦게 도착했을 때(refreshDetailGauge)가
// 같은 모양이 되도록 한 곳에서 만듭니다.
function kdGaugeHtml(now, g, noteOverride, midLabel, it) {
  if (!g) return "";
  const low = Number(g.low) || 0;
  const high = Number(g.high) || 0;
  const n = Number(now) || 0;
  const pos = high > low ? Math.max(2, Math.min(98, ((n - low) / (high - low)) * 100)) : 50;
  const label = midLabel || (g.basis === "malls" ? "중앙값" : "평균가");
  const note = noteOverride || kdGaugeNoteText(g, now, it);
  return `<div class="gauge-box">
      <div class="gauge-lab"><span>최저점</span><span>${label}</span><span>고점</span></div>
      <div class="gauge-track"><div class="gauge-pin" style="left:${pos}%"></div></div>
      <div class="gauge-vals"><span class="g">${fmt(low)}</span><span>${fmt(g.med)}</span><span class="h">${fmt(high)}</span></div>
      <div class="gauge-note">${note}</div>
    </div>`;
}

// 카드 사진 위 할인 배지(%)도 상세에서 확인된 가격과 같은 기준으로 다시 씁니다.
function kdGaugeCardBadges(it) {
  try {
    const deal = discountInfo(it);
    const pct = deal.pct;
    document.querySelectorAll(".card[data-item-id]").forEach(card => {
      if (card.dataset.itemId !== String(it.id)) return;
      const badge = card.querySelector(".disc-badge");
      if (pct > 0) {
        if (badge) badge.textContent = pct + "%";
        else { const img = card.querySelector(".card-img"); if (img) img.insertAdjacentHTML("afterbegin", `<span class="disc-badge">${pct}%</span>`); }
      } else if (badge) badge.remove();
    });
  } catch (e) {}
}

// 상세에서 실제 최저가가 확인되면 '시세 게이지'의 최저점·위치·문구도 그 값으로 다시 그립니다.
// (카드 가격만 바뀌고 게이지가 예전 최저가를 가리키던 문제 — 2026-12-08)
// 2026-12-17: 상세를 처음 열 때는 판매처 목록이 비어 게이지가 아예 없을 수 있습니다(값이 모두 현재가로
// 접혀 오는 실시간 상품). 목록이 도착해 가격대가 확인되면 그때 게이지를 그리고, 확인된 판매처 가격이
// 모두 같아 비교할 폭이 없으면 세 칸이 같은 숫자로 늘어선 게이지를 보여 주지 않습니다.
function refreshDetailGauge(it) {
  if (!it) return;
  const body = document.getElementById("detailBody");
  if (!body) return;
  const now = Number(it.now) || 0;
  if (!now) return;
  const g = kdGaugeRange(it);
  let box = body.querySelector(".gauge-box");
  if (!g) {
    if (box) box.remove();
    kdGaugeCardBadges(it);
    return;
  }
  if (!box) {
    const anchor = body.querySelector(".whybuy");
    if (anchor) anchor.insertAdjacentHTML("afterend", kdGaugeHtml(now, g, "", "", it));
    box = body.querySelector(".gauge-box");
  }
  if (!box) return;
  const pos = g.high > g.low ? Math.max(2, Math.min(98, ((now - g.low) / (g.high - g.low)) * 100)) : 50;
  const pin = box.querySelector(".gauge-pin");
  if (pin) pin.style.left = pos + "%";
  const vals = box.querySelectorAll(".gauge-vals span");
  if (vals.length >= 3) {
    vals[0].textContent = fmt(g.low);
    vals[1].textContent = fmt(g.med);
    vals[2].textContent = fmt(g.high);
  }
  const lab = box.querySelectorAll(".gauge-lab span");
  if (lab.length >= 2 && g.basis === "malls") lab[1].textContent = "중앙값";
  const note = box.querySelector(".gauge-note");
  if (note) note.innerHTML = kdGaugeNoteText(g, now, it);
  kdGaugeCardBadges(it);
}

// ── 알리익스프레스 해외직구 참고가 ──────────────────────────────
// 가격은 data/ali.json 정적 스냅샷(예약 작업이 하루 1회 갱신)을 먼저 읽고, 파일을 못 읽으면
// Vercel API(/api/ali)로 넘어갑니다. 호환/비정품(레고·피규어 조립 블록, 넨도로이드 카피 등)은
// 어떤 경우에도 노출하지 않습니다. 알리 가격은 상품가만이라 국내 최저가 순위에 넣지 않습니다.
const ALI_BLOCK_TITLE_RE = /(레고|lego|블[록럭]|브릭|brick|building\s*block|\bmoc\b|미피|호환|compatible|프라모델|건담|gunpla|넨도|nendoroid|\bfigure\b|피규어|가품|짝퉁|replica|bootleg)/i;
const ALI_OK_CATS = new Set(["pc", "decor", "tablet", "tv", "game", "card"]);
const ALI_CAT_QUERY = { pc: "기계식 키보드", decor: "모니터암", tablet: "아이패드 케이스", tv: "TV 벽걸이 브래킷", game: "닌텐도 스위치 케이스", card: "포켓몬 카드 슬리브" };
const ALI_OFFER_CACHE = new Map();
let ALI_SNAPSHOT_PROMISE = null;

function aliAllowedFor(cat, title) {
  const t = String(title || "");
  if (!t || ALI_BLOCK_TITLE_RE.test(t)) return false;
  if (ALI_OK_CATS.has(String(cat || ""))) return true;
  return /키보드|마우스|모니터\s*(암|거치대|받침)|데스크\s*(매트|패드|조명)|아이패드|태블릿|갤럭시\s*탭|\btv\b|티비|프로젝터|닌텐도|스위치|플스|게임패드|컨트롤러|슬리브|카드\s*케이스|케이블|허브|충전기/i.test(t);
}

function aliSquash(s) {
  return String(s || "").toLowerCase().replace(/[^0-9a-z가-힣]+/g, "");
}

function aliCategoryOf(cat, title) {
  const t = String(title || "");
  if (/키보드|마우스|케이블|허브|충전기|ssd|rtx|그래픽카드|모니터\s*(암|거치대)/i.test(t)) return /모니터\s*(암|거치대)/i.test(t) ? "decor" : "pc";
  if (/데스크\s*(매트|패드|조명)|정리함|수납|받침대|거치대|스탠드/i.test(t)) return "decor";
  if (/아이패드|ipad|태블릿|갤럭시\s*탭/i.test(t)) return "tablet";
  if (/\btv\b|티비|프로젝터|사운드바/i.test(t)) return "tv";
  if (/닌텐도|스위치|플스|플레이스테이션|ps[45]|xbox|게임패드|컨트롤러|조이콘/i.test(t)) return "game";
  if (/슬리브|카드\s*케이스|부스터|tcg/i.test(t)) return "card";
  return ALI_OK_CATS.has(String(cat || "")) ? String(cat) : "";
}

// 이름이 같은 다른 판매자 상품은 하나만 남깁니다.
function finishAliPick(pool, limit, match) {
  const seen = new Set();
  const out = [];
  for (const it of pool) {
    const k = aliSquash(it.title).slice(0, 60);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(it);
  }
  return { items: out.slice(0, limit), match };
}

// 같은 상품 → 같은 카테고리 인기 순으로 고르고, 이름이 같은 다른 판매자 상품은 하나만 남깁니다.
function aliPick(items, title, keyword, limit) {
  const qt = String(title || "").toLowerCase().split(/[^0-9a-z가-힣]+/).filter((t) => t.length >= 2 || /^\d{3,}$/.test(t));
  let pool = [];
  let match = "product";
  // 브랜드·모델명(영문/숫자)이 최소 하나 있어야 '같은 상품'으로 봅니다.
  // '키보드' 같은 일반명만으로 묶으면 잡화가 섞이므로 그때는 카테고리 인기로 넘어갑니다.
  const distinctive = qt.filter((t) => /[a-z]/i.test(t) || /^\d{3,}$/.test(t));
  if (qt.length && distinctive.length) {
    for (const it of items) {
      const t = aliSquash(it.title);
      if (!distinctive.every((tok) => t.includes(aliSquash(tok)))) continue;
      let hit = 0;
      for (const tok of qt) if (t.includes(aliSquash(tok))) hit++;
      if (qt.length === 1 ? hit > 0 : hit / qt.length >= 0.5) pool.push(it);
    }
  }
  if (!pool.length) {
    match = "category";
    pool = items.filter((it) => keyword && aliSquash(it.kw || "") === aliSquash(keyword));
    // '인기'는 실제 판매량·평점 순으로 고릅니다(가장 싼 잡화가 앞에 오지 않게).
    pool.sort((a, b) => (b.sales || 0) - (a.sales || 0) || (b.rating || 0) - (a.rating || 0));
    pool = pool.slice(0, limit);
    pool.sort((a, b) => a.price - b.price);
    return finishAliPick(pool, limit, match);
  }
  pool = pool.slice().sort((a, b) => a.price - b.price);
  return finishAliPick(pool, limit, match);
}

function aliLoadSnapshot() {
  if (!ALI_SNAPSHOT_PROMISE) {
    ALI_SNAPSHOT_PROMISE = fetch("./data/ali.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d && Array.isArray(d.items) ? d.items : null))
      .catch(() => null);
  }
  return ALI_SNAPSHOT_PROMISE;
}

function aliItemUrl(a) {
  if (a && a.url) return a.url;
  const id = a && a.id ? String(a.id).replace(/[^0-9]/g, "") : "";
  return id ? toAffiliateUrl("", `https://ko.aliexpress.com/item/${id}.html`) : "";
}

function renderAliOffers(data) {
  const wrap = document.getElementById("detailAliWrap");
  const listEl = document.getElementById("detailAliList");
  const headEl = document.getElementById("detailAliHead");
  if (!wrap || !listEl || !headEl || !data) return;
  const items = Array.isArray(data.items) ? data.items : [];
  if (!items.length) {
    const kw = String(data.keyword || "").trim();
    if (!kw) return;
    const q = encodeURIComponent(kw.replace(/\s+/g, "-"));
    listEl.innerHTML = `<a class="ali-row" href="${esc(safeUrl(toAffiliateUrl("", `https://ko.aliexpress.com/w/wholesale-${q}.html`)))}" target="_blank" rel="noopener sponsored" data-track-mall="알리익스프레스" data-cta="ali_row"><span class="ali-meta"><span class="ali-title">알리익스프레스에서 '${esc(kw)}' 찾기</span><span class="ali-sub">해외직구 · 상품가 기준</span></span><strong>${icon("arrowRight", 15)}</strong></a>`;
    wrap.hidden = false;
    return;
  }
  headEl.textContent = data.match === "category" ? "같은 카테고리 인기" : "상품가 기준";
  listEl.innerHTML = items.map((a) => `
    <a class="ali-row" href="${esc(safeUrl(aliItemUrl(a)))}" target="_blank" rel="noopener sponsored" data-track-mall="알리익스프레스" data-cta="ali_row">
      ${a.thumb ? `<img class="ali-thumb" src="${esc(a.thumb)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()" />` : ""}
      <span class="ali-meta">
        <span class="ali-title">${esc(String(a.title || "").slice(0, 72))}</span>
        <span class="ali-sub">${a.sales ? `${Number(a.sales).toLocaleString("ko-KR")}+ 판매` : "해외직구"}${a.rating ? ` · ★${esc(String(a.rating))}` : ""}${a.discount ? ` · ${esc(String(a.discount))}% 할인` : ""}</span>
      </span>
      <span class="ali-price"><strong>${fmt(Number(a.price) || 0)}</strong><em>+국제배송</em></span>
    </a>`).join("");
  wrap.hidden = false;
}

function loadAliOffers(it) {
  const wrap = document.getElementById("detailAliWrap");
  if (!wrap || !it) return;
  wrap.hidden = true;
  const listEl = document.getElementById("detailAliList");
  if (listEl) listEl.innerHTML = "";
  const title = String(it.title || "");
  if (!aliAllowedFor(it.cat, title)) return;
  if (location.protocol !== "http:" && location.protocol !== "https:") return;
  const cat = aliCategoryOf(it.cat, title);
  const keyword = ALI_CAT_QUERY[cat] || "";
  const key = title.slice(0, 120);
  const cached = ALI_OFFER_CACHE.get(key);
  if (cached) { renderAliOffers(cached); return; }

  function apiFallback() {
    const apiBase = "";
    fetch(`${apiBase}/api/ali?q=${encodeURIComponent(title)}&cat=${encodeURIComponent(String(it.cat || ""))}&limit=3`)
      .then((r) => r.json())
      .then((data) => {
        if (!data || !data.ok) return;
        ALI_OFFER_CACHE.set(key, data);
        renderAliOffers(data);
      })
      .catch(() => {});
  }

  aliLoadSnapshot()
    .then((items) => {
      if (!items || !items.length) { apiFallback(); return; }
      const picked = aliPick(items, title, keyword, 3);
      if (!picked.items.length) { apiFallback(); return; }
      const data = { ok: true, items: picked.items, match: picked.match, keyword };
      ALI_OFFER_CACHE.set(key, data);
      renderAliOffers(data);
    })
    .catch(() => apiFallback());
}


// ── 공유 · 한 장 요약 이미지 · 이메일 목표가 알림 ─────────────────
function kdSiteUrl(path) { return "https://kidultdrop.com/" + (path || ""); }

function kdCopyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
  } catch (e) {}
  return new Promise(function (resolve, reject) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error("copy failed"));
    } catch (e2) { reject(e2); }
  });
}

// navigator.share(카톡·문자 공유 시트) — 긴 문구(text) 없이 '제목 + 링크'만 넘깁니다.
// 카톡은 링크 카드(사진·짧은 제목·한 줄)를 미리보기(og)로 직접 그리므로, text 를 같이 넘기면
// 노란 말풍선이 길게 따로 붙습니다. 그래서 text 는 보내지 않고 링크만 넘깁니다(2026-12-08 사용자 지시).
window.kdShare = function (opts) {
  var o = opts || {};
  var url = o.url || kdSiteUrl("");
  var title = String(o.title || "키덜트드롭").slice(0, 60);
  var fallback = function () {
    kdCopyText(url).then(function () {
      showToast("링크를 복사했어요 · 붙여넣기로 공유하시면 카드로 떠요");
    }).catch(function () {
      showToast("공유를 지원하지 않는 브라우저예요. 주소창의 링크를 복사해 주세요");
    });
  };
  if (navigator.share) {
    try {
      // title·url 만 — 따로 붙는 문구 없이 링크 카드 하나만 뜨게 합니다.
      navigator.share({ title: title, url: url }).catch(function (err) {
        // 사용자가 공유 시트를 그냥 닫은 경우에는 토스트를 띄우지 않습니다.
        if (err && (err.name === "AbortError" || err.name === "NotAllowedError")) return;
        fallback();
      });
      return;
    } catch (e) {}
  }
  fallback();
};

// 상세 모달 맨 아래 '함께 많이 보는 최저가' 제휴 AD — 지금 보는 상품의 카테고리(성별 모드 반영)에 맞춥니다.
// 제휴 수수료가 실제로 붙는 링크(쿠팡 파트너스·네이버 쇼핑커넥트·링크프라이스·알리)를 우선합니다.
const KD_EARN_URL_RE = /link\.coupang\.com|coupang\.com\/np\/search|[?&]lptag=|naver\.me\/|lpweb\.kr\/|[?&]a=A100711201|aliexpress/i;
function detailAdHtml(it) {
  try {
    if (typeof adCandidates !== "function" || adSlotHtml()) return "";
    // 후보 풀에 지금 화면의 실시간 상품(allItems)까지 넘깁니다.
    // 고정 시드(ITEMS·네이버 커넥트)에는 여성 굿즈가 거의 없어, 여성 모드에서는 FEM_AD_GOODS_RE 필터를
    // 통과하는 후보가 0건이 되고 AD가 통째로 사라졌습니다(2026-12-08).
    // 여성 필터(FEM_AD_GOODS_RE)는 adCandidates 안에서 그대로 적용되므로 남성 모드 동작은 달라지지 않습니다.
    var adPool = [];
    try { adPool = typeof allItems === "function" ? allItems() : []; } catch (ePoolAd) { adPool = []; }
    var buckets = adCandidates([it && it.id], { cat: (it && it.cat) || activeCat, sub: "전체", sub3: "전체", pool: adPool });
    var ad = null, adFallback = null;
    for (var bi = 0; bi < buckets.length && !ad; bi++) {
      var bucket = buckets[bi] || [];
      for (var bj = 0; bj < bucket.length; bj++) {
        if (!bucket[bj]) continue;
        if (!adFallback) adFallback = bucket[bj];
        if (KD_EARN_URL_RE.test(String(bucket[bj].url || ""))) { ad = bucket[bj]; break; }
      }
    }
    // 수수료 링크가 하나도 없으면 노출 자체를 포기하지 않고 첫 후보를 그대로 씁니다.
    if (!ad) ad = adFallback;
    if (!ad) return "";
    var now = Number(ad.now) || 0;
    var orig = Number(ad.orig) || 0;
    var pct = orig > now ? Math.round((1 - now / orig) * 100) : 0;
    return '<div class="detail-ad-wrap">' +
      '<div class="detail-ad-head"><span class="detail-ad-badge">AD</span><span>함께 많이 보는 최저가</span></div>' +
      '<a class="detail-ad-card" href="' + esc(ad.url) + '" target="_blank" rel="noopener sponsored" data-cta="detail_ad" data-track-mall="AD">' +
        '<span class="detail-ad-thumb">' + (ad.thumb ? '<img src="' + esc(kdAdThumbUrl(ad.thumb)) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="kdAdImgErr(this)" data-cat="' + esc(ad.cat || "") + '" />' : '') + '</span>' +
        '<span class="detail-ad-body">' +
          '<span class="detail-ad-title">' + esc(ad.title) + '</span>' +
          '<span class="detail-ad-price">' + (pct ? '<b>' + pct + '%</b>' : '') + now.toLocaleString('ko-KR') + '원' +
            (orig > now ? ' <s>' + orig.toLocaleString('ko-KR') + '원</s>' : '') + '</span>' +
        '</span>' +
        '<span class="detail-ad-go">보기 ›</span>' +
      '</a>' +
    '</div>';
  } catch (e) { return ""; }
}

// 상세 모달의 가격 요약(최저가·평균가·고점·몰별 TOP3)을 한 번에 계산합니다.
function kdPriceSnapshot(it) {
  var now = Number(it.now) || 0;
  var safe = safePriceFields(it);
  var lowV = Math.min(Number(safe.low) || now, now);
  var highV = Math.max(Number(safe.high) || now, now);
  var avgV = Number(safe.avg) || Math.round((lowV + highV) / 2);
  var info = mallPriceInfo(it);
  if (info && info.best && Number(info.bestTotal) > 0) {
    // 몰 목록이 있으면 '배송비 포함 실구매가'를 지금 최저가로 씁니다(카드·상세와 같은 기준).
    now = Number(info.bestTotal) || now;
  }
  var malls = [];
  try { malls = mallSortByTotal(filterOutlierMalls(getMallList(it))).filter(function (m) { return Number(m.price) > 0; }); } catch (e) {}
  return { now: now, raw: Number(it.now) || 0, lowV: lowV, highV: highV, avgV: avgV, malls: malls.slice(0, 3) };
}

function kdWrapLines(g, text, maxW, maxLines) {
  var chars = String(text || "").replace(/\s+/g, " ").split("");
  var lines = [], cur = "", i = 0;
  for (; i < chars.length; i++) {
    var t = cur + chars[i];
    if (g.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = chars[i];
      if (lines.length >= maxLines) { break; }
    } else {
      cur = t;
    }
  }
  var truncated = i < chars.length - 1;
  if (cur && lines.length < maxLines) lines.push(cur);
  if (truncated && lines.length) {
    var last = lines[lines.length - 1];
    while (last.length > 1 && g.measureText(last + "…").width > maxW) last = last.slice(0, -1);
    lines[lines.length - 1] = last + "…";
  }
  return lines;
}

function kdDownloadBlob(blob, filename) {
  try {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { document.body.removeChild(a); } catch (e) {}
      try { URL.revokeObjectURL(url); } catch (e2) {}
    }, 4000);
    showToast("이미지를 저장했어요");
  } catch (e) {
    showToast("이미지를 저장하지 못했어요");
  }
}

// 상품 상세 → 상품명·최저가/평균가/고점 바·몰별 TOP3·워터마크가 담긴 1장 PNG
window.kdSaveItemImage = function (id) {
  var it = findItem(id);
  if (!it) { showToast("상품 정보를 찾을 수 없습니다"); return; }
  syncItemNow(it);
  var st = kdPriceSnapshot(it);

  var W = 1080, PAD = 76;
  // 앱 화면과 같은 글꼴 계열 — 아이폰은 Apple SD Gothic Neo, 윈도우는 Malgun Gothic으로 떨어집니다.
  var bodyFont = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", "Noto Sans KR", Pretendard, -apple-system, sans-serif';
  var MONO = '"JetBrains Mono", "Noto Sans Mono CJK KR", "DIN Alternate", ui-monospace, monospace';

  // 1) 줄 수를 먼저 재서 캔버스 높이를 내용에 맞춥니다(아래 빈 공간이 생기지 않게).
  var probe = document.createElement("canvas").getContext("2d");
  if (!probe) { showToast("이미지를 만들지 못했어요"); return; }
  probe.font = "800 52px " + bodyFont;
  var lines = kdWrapLines(probe, it.title || "", W - PAD * 2, 3);
  var nLines = Math.max(1, lines.length);
  var nMalls = Math.max(1, st.malls.length);

  var titleTop = 254;
  var priceY = titleTop + (nLines - 1) * 66 + 66;
  var barY = priceY + 196;
  var listY = barY + 140;
  var rowsBottom = listY + 78 + nMalls * 74;
  var H = Math.round(rowsBottom + 236);
  if (H < 1120) H = 1120;

  var cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  var g = cv.getContext("2d");
  if (!g) { showToast("이미지를 만들지 못했어요"); return; }

  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);

  // 브랜드
  g.textAlign = "left";
  g.fillStyle = "#111318";
  g.font = "800 46px " + bodyFont;
  g.fillText("KIDULT DROP", PAD, 132);
  var wmW = g.measureText("KIDULT DROP").width;
  g.fillStyle = "#f04452";
  g.beginPath(); g.arc(PAD + wmW + 16, 116, 8, 0, Math.PI * 2); g.fill();

  g.fillStyle = "#8b8f97";
  g.font = "600 26px " + bodyFont;
  g.textAlign = "right";
  var d = new Date();
  g.fillText(d.getFullYear() + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + ("0" + d.getDate()).slice(-2) + " 기준", W - PAD, 128);
  g.textAlign = "left";

  g.strokeStyle = "#e9eaee"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(PAD, 176); g.lineTo(W - PAD, 176); g.stroke();

  // 상품명 (최대 3줄)
  g.fillStyle = "#111318";
  g.font = "800 52px " + bodyFont;
  var ty = titleTop;
  lines.forEach(function (ln) { g.fillText(ln, PAD, ty); ty += 66; });

  // 지금 최저가
  g.fillStyle = "#8b8f97";
  g.font = "800 28px " + bodyFont;
  g.fillText("지금 최저가 (배송비 포함)", PAD, priceY);
  g.fillStyle = "#111318";
  g.font = "800 98px " + MONO;
  g.fillText(fmt(st.now), PAD - 4, priceY + 106);

  // 최저가 · 평균가 · 고점 바
  var barX0 = PAD, barX1 = W - PAD, barW = barX1 - barX0;
  var lo = st.lowV, hi = st.highV, av = st.avgV;
  if (hi <= lo) hi = lo + Math.max(1000, Math.round(lo * 0.05));
  var xOf = function (v) { return barX0 + Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * barW; };

  g.fillStyle = "#eef0f3";
  g.beginPath();
  if (g.roundRect) g.roundRect(barX0, barY, barW, 14, 7); else g.rect(barX0, barY, barW, 14);
  g.fill();

  var nowX = xOf(st.now);
  var grad = g.createLinearGradient(barX0, 0, Math.max(barX0 + 1, nowX), 0);
  grad.addColorStop(0, "#2fbf71");
  grad.addColorStop(1, "#ff8a3d");
  g.fillStyle = grad;
  g.beginPath();
  if (g.roundRect) g.roundRect(barX0, barY, Math.max(12, nowX - barX0), 14, 7); else g.rect(barX0, barY, Math.max(12, nowX - barX0), 14);
  g.fill();

  // 평균가 눈금
  var avX = xOf(av);
  g.strokeStyle = "#8b8f97"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(avX, barY - 14); g.lineTo(avX, barY + 28); g.stroke();

  // 지금 위치 핀
  g.fillStyle = "#111318";
  g.beginPath(); g.arc(nowX, barY + 7, 13, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#ffffff";
  g.beginPath(); g.arc(nowX, barY + 7, 5, 0, Math.PI * 2); g.fill();

  g.fillStyle = "#5c6169";
  g.font = "700 26px " + MONO;
  g.textAlign = "left";
  g.fillText("최저 " + fmt(lo), barX0, barY + 74);
  g.textAlign = "center";
  g.fillText("평균 " + fmt(av), barX0 + barW / 2, barY + 74);
  g.textAlign = "right";
  g.fillText("고점 " + fmt(hi), barX1, barY + 74);
  g.textAlign = "left";

  // 몰별 최저가 TOP 3
  g.fillStyle = "#111318";
  g.font = "800 30px " + bodyFont;
  g.fillText("몰별 최저가 TOP " + st.malls.length, PAD, listY);
  g.strokeStyle = "#eef0f3"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(PAD, listY + 24); g.lineTo(W - PAD, listY + 24); g.stroke();

  var rowY = listY + 78;
  if (!st.malls.length) {
    g.fillStyle = "#8b8f97"; g.font = "600 28px " + bodyFont;
    g.fillText("판매처 가격을 불러오는 중이에요", PAD, rowY);
  } else {
    st.malls.forEach(function (m, i) {
      g.fillStyle = i === 0 ? "#111318" : "#5c6169";
      g.font = "800 32px " + bodyFont;
      var full = String(m.name || "판매처");
      var nm = full;
      var maxNmW = W - PAD * 2 - 320;
      while (nm.length > 2 && g.measureText(nm).width > maxNmW) nm = nm.slice(0, -1);
      if (nm !== full) nm += "…";
      g.fillText((i + 1) + ". " + nm, PAD, rowY);

      var fee = 0;
      try { fee = mallFee(m.delivery, m.name); } catch (e) {}
      var total = (Number(m.price) || 0) + (fee || 0);
      g.fillStyle = "#111318";
      g.font = "800 34px " + MONO;
      g.textAlign = "right";
      g.fillText(fmt(total), W - PAD, rowY);
      g.textAlign = "left";
      rowY += 74;
    });
  }

  // 워터마크 · 안내
  g.strokeStyle = "#e9eaee"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(PAD, H - 176); g.lineTo(W - PAD, H - 176); g.stroke();
  g.fillStyle = "#111318";
  g.font = "800 40px " + bodyFont;
  g.fillText("kidultdrop.com", PAD, H - 106);
  g.fillStyle = "#8b8f97";
  g.font = "600 24px " + bodyFont;
  g.fillText("국내 최저가 비교 · 오프라인 성지 지도 · 가격은 실시간으로 바뀔 수 있어요", PAD, H - 62);

  var fname = "kidultdrop-" + String(it.id).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) + ".png";
  cv.toBlob(function (blob) {
    if (!blob) { showToast("이미지를 만들지 못했어요"); return; }
    try {
      var file = new File([blob], fname, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: it.title || "키덜트드롭" }).then(function () {
          showToast("이미지를 저장·공유할 수 있어요");
        }).catch(function (err) {
          if (err && (err.name === "AbortError" || err.name === "NotAllowedError")) return;
          kdDownloadBlob(blob, fname);
        });
        return;
      }
    } catch (e3) {}
    kdDownloadBlob(blob, fname);
  }, "image/png");
  try { if (window.kdTrack) kdTrack("image_save", { product: String(it.title || "").slice(0, 120), id: String(id) }); } catch (e) {}
};

function kdAlertEmail() {
  try { return String(localStorage.getItem("kd_alert_email") || ""); } catch (e) { return ""; }
}

// 목표가 이메일 알림 접수 — 로그인 없이도 이메일 + 목표가를 남기면 접수됩니다.
// (로그인 사용자는 기존 Supabase 목표가 알림함에도 같은 목표가가 저장됩니다.)
window.applyTargetMail = async function (id) {
  var it = findItem(id);
  if (!it) return;
  var emailEl = document.getElementById("tMail_" + id);
  var tEl = document.getElementById("tInput_" + id);
  var note = document.getElementById("tMailNote_" + id);
  var btn = document.getElementById("tMailBtn_" + id);
  var email = String((emailEl && emailEl.value) || "").trim();
  var target = Number(String((tEl && tEl.value) || "").replace(/[^0-9]/g, "")) || Number(targetOf(id)) || 0;
  var now = Number(it.now) || 0;
  function say(msg, cls) {
    if (!note) return;
    note.textContent = msg;
    note.className = "target-mail-note" + (cls ? " " + cls : "");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say("이메일 주소를 다시 확인해 주세요.", "err"); return; }
  if (!target) { say("목표가를 먼저 입력해 주세요.", "err"); return; }
  if (now > 0 && target >= now) { say("목표가는 지금 가격(" + fmt(now) + ")보다 낮게 잡아 주세요.", "err"); return; }
  if (btn) { btn.disabled = true; btn.textContent = "신청 중…"; }
  say("신청 중…");
  var title = String(it.title || "");
  var url = kdSiteUrl("?q=" + encodeURIComponent(title.slice(0, 40)));
  var content = [
    "[목표가 알림] " + title,
    "목표가 " + fmt(target) + " / 현재 " + fmt(now),
    "상품ID " + String(id).slice(0, 40),
    url
  ].join("\n").slice(0, 590);
  var ok = false;
  try {
    var r = await fetch("https://zqtiqbtirylxhertjqlg.supabase.co/rest/v1/user_requests", {
      method: "POST",
      headers: {
        "apikey": "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74",
        "Authorization": "Bearer sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74",
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
      },
      body: JSON.stringify({
        category: "기타",
        content: content,
        contact: email.slice(0, 120),
        page_url: (location.origin + location.pathname).slice(0, 480)
      })
    });
    ok = (r.status === 200 || r.status === 201 || r.status === 204);
  } catch (e) { ok = false; }
  if (!ok) {
    if (btn) { btn.disabled = false; btn.textContent = "신청"; }
    say("신청을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.", "err");
    return;
  }
  try { localStorage.setItem("kd_alert_email", email); } catch (e) {}
  // 목표가 자체도 저장해 사이트 알림함(벨)에 뜨게 합니다.
  try { setTarget(id, target); } catch (e) {}
  if (window.sbUser && window.sbSyncAlert) { try { window.sbSyncAlert(id, target); } catch (e) {} }
  try { openDetail(id); } catch (e) {}
  var note2 = document.getElementById("tMailNote_" + id);
  var em2 = document.getElementById("tMail_" + id);
  if (em2) em2.value = email;
  if (note2) {
    note2.textContent = "신청 완료 · " + email + " 로 목표가 " + fmt(target) + " 이하가 되면 알려 드려요.";
    note2.className = "target-mail-note ok";
  }
  showToast("이메일 알림을 신청했습니다");
};


// ── 상세 모달: 해외 직구 1:1 비교 (GET /api/overseas) ───────────────────────
// 비동기(non-blocking)로 붙입니다. cheaper:true 이고 item이 있을 때만 박스를 켜고,
// 대기 중·cheaper:false 에서는 DOM에 아무것도 남기지 않아 기존 모달과 100% 동일합니다.
var KD_OVS_CACHE = new Map();
var KD_OVS_SEQ = 0;
window.kdOvsHelp = function (btn) {
  var n = btn && btn.nextElementSibling;
  if (!n) return;
  var open = n.hasAttribute("hidden");
  if (open) n.removeAttribute("hidden"); else n.setAttribute("hidden", "");
  btn.setAttribute("aria-expanded", open ? "true" : "false");
};
window.kdOvsTrack = function (a) {
  try { if (window.kdTrack) kdTrack("outbound", { source: "overseas", mall: (a && a.getAttribute("data-track-mall")) || "" }); } catch (e) {}
};
function kdOverseasBox(it, domPrice) {
  var box = document.getElementById("detailOverseas");
  if (!box) return;
  var seq = ++KD_OVS_SEQ;                    // 모달을 다시 열면 이전 응답은 버립니다.
  box.className = "";
  box.innerHTML = "";
  var price = Math.round(Number(domPrice) || 0);
  var q = String((it && it.title) || "").replace(/\s+/g, " ").trim().slice(0, 90);
  if (!q || price <= 0) return;
  if (!/^https?:$/.test(location.protocol)) return;   // 로컬 파일로 열면 상대경로 API가 없습니다.

  function paint(data) {
    if (seq !== KD_OVS_SEQ) return;
    var host = document.getElementById("detailOverseas");
    if (!host || !data || !data.ok) return;
    // 2026-12-31: 금액 문턱 미달이어도 eBay가 해외 최저 & 국내보다 싸면 한 줄 링크로 노출합니다.
    if (!data.cheaper || !data.item) {
      var ex = data.ebay;
      if (ex && Number(ex.finalKrw) > 0 && Number(ex.finalKrw) < price) {
        host.innerHTML = `<div class="ovs-hint"><span class="ovs-hint-t">해외 최저</span><a href="${esc(safeUrl(ex.url || ""))}" target="_blank" rel="noopener sponsored" data-track-product="${esc(it.title)}" data-track-mall="${esc(ex.mall || "이베이")}" data-cta="overseas_ebay_hint" onclick="kdOvsTrack(this)">이베이 최저가 ${esc(fmt(ex.finalKrw))} →</a></div>`;
        host.className = "show";
        try { if (window.kdTrack) kdTrack("overseas_box_show", { kind: "ebay_hint", mall: String(ex.mall || "eBay").slice(0, 20) }); } catch (eH) {}
      }
      return;
    }
    var x = data.item;
    var alt = (Array.isArray(data.alternatives) && data.alternatives[0]) || null;
    var chips = ["배대지 없음", x.taxFree ? "관부가세 0원" : "관부가세 포함", x.etaText || "직배송"];
    if (x.shipEstimated) chips.push("배송비 추정");
    // 박스 손상·부품용 매물은 상태를 같이 적습니다(가격만 보고 오해하지 않게 — 2026-12-12 QA 버그 18).
    if (x.damaged) chips.unshift("박스 손상·상태 확인");
    else if (x.condition && !/^new\b/i.test(String(x.condition).trim())) chips.unshift("상태: " + x.condition);
    host.innerHTML =
      `<div class="ovs">` +
        `<div class="ovs-head"><span class="ovs-title">해외 직구하면 <b>${esc(fmt(x.savedKrw))}</b> 더 싸요</span>` +
          `<span class="ovs-badge">${Number(x.savedPct) || 0}% 절약</span></div>` +
        `<div class="ovs-cmp">` +
          `<div class="ovs-cell"><span class="ovs-lab">국내 최저가</span><b class="ovs-price">${esc(fmt(price))}</b><span class="ovs-sub">배송비 포함</span></div>` +
          `<div class="ovs-cell win"><span class="ovs-lab">${esc(x.mall)} 직배송</span><b class="ovs-price">${esc(fmt(x.finalKrw))}</b><span class="ovs-sub">상품 ${esc(fmt(x.priceKrw))} + 배송 ${esc(fmt(x.shippingKrw))} + 관세 ${Number(x.taxKrw) === 0 ? "0원" : esc(fmt(x.taxKrw))}</span></div>` +
        `</div>` +
        `<div class="ovs-chips">${chips.map(function (c) { return `<span class="ovs-chip">${esc(c)}</span>`; }).join("")}</div>` +
        `<a class="ovs-cta" href="${esc(safeUrl(x.url || ""))}" target="_blank" rel="noopener sponsored" data-track-product="${esc(it.title)}" data-track-mall="${esc(x.mall)}" data-cta="overseas_buy" onclick="kdOvsTrack(this)">${esc(x.mall)}에서 ${esc(fmt(x.finalKrw))} 직구 →</a>` +
        (alt ? `<div class="ovs-alt">다른 후보 · ${esc(alt.mall)} <b>${esc(fmt(alt.finalKrw))}</b></div>` : "") +
        `<button class="ovs-help" type="button" onclick="kdOvsHelp(this)" aria-expanded="false">직구 처음이세요?</button>` +
        `<div class="ovs-help-body" hidden>개인통관고유부호(PCCC)가 필요해요. 관세청 <a href="https://unipass.customs.go.kr" target="_blank" rel="noopener">유니패스</a>에서 무료로 발급(보통 1~2일) 받은 뒤 결제할 때 넣으면 돼요. 배대지 없이 그 몰에서 한국까지 바로 보내 줍니다.</div>` +
        `<div class="ovs-note">해외 가격은 조회 시점 환율·재고 기준이에요. 결제 전 ${esc(x.mall)}에서 최종 금액을 확인하세요.</div>` +
      `</div>`;
    host.className = "show";
    try { if (window.kdTrack) kdTrack("overseas_box_show", { kind: "box", mall: String(x.mall || "").slice(0, 20) }); } catch (eH2) {}
  }

  var key = q + "|" + price + "|" + String((it && it.cat) || "");
  if (KD_OVS_CACHE.has(key)) { paint(KD_OVS_CACHE.get(key)); return; }
  var url = "/api/overseas?q=" + encodeURIComponent(q) + "&domPrice=" + encodeURIComponent(price) + "&cat=" + encodeURIComponent((it && it.cat) || "");
  var ctrl = typeof AbortController === "function" ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 9000) : 0;
  fetch(url, ctrl ? { signal: ctrl.signal, headers: { Accept: "application/json" } } : { headers: { Accept: "application/json" } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (timer) clearTimeout(timer);
      if (!data || !data.ok) return;
      KD_OVS_CACHE.set(key, data);
      paint(data);
    })
    .catch(function () { if (timer) clearTimeout(timer); });
}

window.openDetail = function (id) {
  const it = findItem(id);
  if (!it) { showToast("상품 정보를 찾을 수 없습니다"); return; }
  window.__kdDetailId = id; // 헤더의 공유 버튼이 지금 보고 있는 상품을 가리킵니다.
  // 카드와 같은 금액(몰 목록의 배송비 포함 최저 총액)을 상세에서도 쓰도록 먼저 맞춥니다.
  syncItemNow(it);
  rememberItem(it);
  if (window.kdTrack) {
    try { kdTrack("item_view", { product: String(it.title || "").slice(0, 160), id: String(it.id), price: Number(it.now) || 0, cat: String(it.catLabel || "").slice(0, 40) });
    } catch (e) {}
  }
  const isLive = String(id).startsWith("live-");
  const sku = isLive ? String(id).replace(/^live-/, "") : "";
  const deal = discountInfo(it);
  const pct = deal.pct;
  const sig = getBuySignal(it);
  const safe = safePriceFields(it);
  const lowV = Math.min(Number(safe.low) || it.now, it.now);
  const highV = Math.max(Number(safe.high) || it.now, it.now);
  const avgV = Number(safe.avg) || Math.round((lowV + highV) / 2);
  // 시세 게이지의 세 값(최저점·중앙값·고점)은 확인된 판매처 가격대에서 뽑습니다(2026-12-17).
  const gauge = kdGaugeRange(it);
  const avgGap = avgV - Number(it.now || 0);
  const avgDiffHtml = avgGap > 0
    ? `<strong class="diff">${fmt(avgGap)} 저렴</strong>`
    : `<strong>평균가 수준</strong>`;
  // 평균가도 최고가(웃돈 호가)에 끌려 올라가지 않도록, 중앙값을 알면 그 값을 기준으로 씁니다.
  // 확인된 판매처 가격대가 있으면 게이지 가운데 값과 같은 중앙값을 씁니다(2026-12-17).
  const refAvg = kdMedianShown(it, deal);
  const useRefAvg = gauge ? gauge.basis === "malls" : (refAvg > 0 && refAvg < highV);
  const avgV2 = gauge ? Math.round(Number(gauge.med) || 0) : Math.round(useRefAvg ? refAvg : avgV);
  const avgGap2 = avgV2 - Math.round(Number(it.now || 0));
  const avgDiffHtml2 = avgGap2 > 0
    ? `<strong class="diff">${fmt(avgGap2)} 저렴</strong>`
    : `<strong>${useRefAvg ? "중앙값" : "평균가"} 수준</strong>`;
  const mallInfo = mallPriceInfo(it);
  const bestMallList = mallInfo ? mallInfo.list : mallSortByTotal(filterOutlierMalls(getMallList(it)));
  // 판매처가 한 곳뿐이면 비교할 시세가 없으므로 '최저가·시세 게이지' 강조를 숨깁니다(2026-12-08).
  const singleSeller = bestMallList.length === 1;
  const bestMall = (mallInfo ? mallInfo.best : bestMallList[0]) || null;
  const bestTotal = mallInfo ? mallInfo.bestTotal : Number(it.now) || 0;
  // '지금 최저가'는 배송비를 빼고 몰 목록에서 가장 싼 상품가만 가리킵니다.
  const prodLow = mallInfo ? mallInfo.lowPrice : Number(it.now) || 0;
  const shipInfo = parseDelivery(bestMall && bestMall.delivery, bestMall && bestMall.name);
  // 몰 목록을 아직 못 받은 실시간 상품은 '최저가보다 N% 높아요'를 단정하지 않습니다
  // (목록에는 없는 예전 최저가를 기준으로 문구가 나와 상세와 어긋나던 문제 — 2026-12-08).
  const gaugeNoteFinal = isLive && !mallInfo ? "판매처 가격을 확인하고 있어요." : "";
  const shipFee = shipInfo.fee;
  const targetVal = targetOf(it.id);
  const hitTarget = targetVal > 0 && it.now <= targetVal;
  const showChart = !isLive && Array.isArray(it.history) && it.history.length >= 5;
  const chartId = String(it.id).replace(/[^a-zA-Z0-9_-]/g, "");
  const catLine = it.catLabel || "";
  const inCmp = compareIds.includes(it.id);
  const inCart = isInCart(it.id);
  // 구매 버튼 문구: 판매처 상품 페이지가 없고 쿠팡 검색으로만 나가면 '검색'으로 표기합니다(2026-12-10).
  const buyT = dropBuyTarget(it);
  const buyTSearch = !!(buyT && buyT.search) || kdIsSearchUrl(buyT && buyT.url);
  const buyTLabel = buyTSearch ? "쿠팡에서 검색하기" : "최저가 바로 사러가기";

  document.getElementById("detailTitle").textContent = "상품 상세";
  document.getElementById("detailBody").innerHTML = `
    <div class="detail-hero">
      ${thumbBlock(it, "dimg")}
      <div style="min-width:0;flex:1;">
        <div class="detail-tag-row">
          ${(Array.isArray(it.badges) ? it.badges : []).map(b => `<span class="src-badge${b === "해외" ? " overseas" : ""}">${esc(b)}</span>`).join("")}
          <span class="kidult-tag" id="detailSellerBadge"${detailSellerBadgeText(it, isLive ? 0 : kdDirectMallCount(it), isLive) ? "" : " hidden"}>${esc(detailSellerBadgeText(it, isLive ? 0 : kdDirectMallCount(it), isLive))}</span>
          <span class="signal ${hitTarget ? "sig-buy" : sig.cls}">${hitTarget ? "목표가 도달" : sig.label}</span>
        </div>
        <h2 class="detail-title">${esc(it.title)}</h2>
        <div class="detail-price">
          ${pct > 0 ? `<span class="pct">-${pct}%</span>` : ""}
          <span class="now-price" id="detailNowPrice">${fmt(it.now)}</span>
          ${shipFee > 0 ? `<span class="price-basis">배송비 포함</span>` : ""}
          ${pct > 0 && Number(deal.ref || it.orig) > Number(it.now) ? `<span class="orig-price">${fmt(deal.ref || it.orig)}</span>` : ""}
        </div>
        <div class="detail-sub">${esc(catLine)}</div>
      </div>
    </div>

    <div class="whybuy-head">왜 지금 사면 좋을까요?</div>
    <div class="whybuy">
      <div class="whybuy-row"><span>지금 최저가 (상품가)</span><strong id="detailLowPrice">${fmt(prodLow)}</strong></div>
      <div class="whybuy-row"><span id="detailAvgLabel">${useRefAvg ? "다수 판매처 중앙값 대비" : "평균가 대비"}</span><span id="detailAvgDiff">${avgDiffHtml2}</span></div>
      <div class="whybuy-row"><span>배송비 포함 실구매가</span><span style="display:inline-flex;align-items:center;gap:6px;"><strong id="detailBestTotal">${fmt(bestTotal)}</strong><span id="detailShipNote">${shipNoteHtml(shipInfo)}</span></span></div>
    </div>

    ${singleSeller || !gauge ? "" : kdGaugeHtml(it.now, gauge, gaugeNoteFinal, useRefAvg ? "중앙값" : "평균가", it)}

    ${makePriceBandBox(it, deal)}

    ${showChart ? `
    <div>
      <div class="chart-head"><span class="scrub-date">최근 가격 흐름 · 드래그</span><strong class="scrub-price">${fmt(it.now)}</strong></div>
      ${makeAreaChart(it.history, "d-" + chartId)}
    </div>` : ""}

    ${makeTargetBox(it)}

    ${kdCardTipHtml(it)}

    <div class="detail-sec-title"><span class="t-with-ico">${icon("store", 14)}몰별 최저가</span><span>총액순</span></div>
    <div class="aff-note">제휴링크로 구매 시 수수료를 받습니다.</div>
    <div id="detailMallHead" style="font-size:11px;font-weight:700;color:var(--muted);">${isLive ? "판매처 불러오는 중…" : mallHeadText(detailSellerTotal(it), getMallList(it).length)}</div>
    <div class="mall-miss-note" id="detailMallNote" hidden></div>
    <div id="detailMallList" class="mall-list" data-track-product="${esc(it.title)}">${detailMallInitialHtml(it, isLive)}</div>
    <!-- 제휴 몰이 0건인 개인몰·시세 상품에만 나타나는 한 줄 출구(쿠팡·11번가) -->
    <div id="detailAffExit" hidden></div>

    <!-- 해외 직구 비교: /api/overseas 가 cheaper:true 일 때만 나타나고, 그 전에는 DOM에 붙지 않습니다. -->
    <div id="detailOverseas"></div>

    <div id="detailAliWrap" class="ali-wrap" hidden>
      <div class="ali-head"><span class="ali-badge">해외직구 참고가</span><span id="detailAliHead">알리익스프레스</span></div>
      <div id="detailAliList" class="ali-list"></div>
      <div class="ali-note">알리 상품가는 상품가만 표시한 값이며 국제배송비·관세는 별도입니다. 가격은 수시로 바뀌니 결제 전 알리에서 확인하세요. 국내 최저가 순위에는 넣지 않습니다.</div>
    </div>

    ${detailAdHtml(it)}

    <div class="detail-cta">
      <div class="aff-note">제휴링크로 구매 시 수수료를 받습니다.</div>
      <a id="detailBuyBtn" class="btn-cta" href="${esc(safeUrl(buyT.url || toAffiliateUrl("", it.sourceUrl || it.url || "")))}" data-track-product="${esc(it.title)}" data-track-mall="${esc(buyT.mall || buyTLabel)}" data-cta="${buyTSearch ? "detail_search" : "detail_buy"}" target="_blank" rel="noopener sponsored"><span>${buyTLabel}</span></a>
      ${buyTSearch ? `<div class="detail-search-note">확인된 판매처 상품 페이지가 없어 쿠팡 검색 결과로 이동합니다. 검색 결과의 상품·가격은 다를 수 있어요.</div>` : ""}
      <div class="detail-actions">
        <button id="dCmpBtn" class="btn ${inCmp ? "on-cmp" : ""}" type="button" onclick="toggleCompare('${jsq(it.id)}')">${inCmp ? icon("check", 14) + "<span>비교함 담김</span>" : icon("scale", 14) + "<span>비교함 담기</span>"}</button>
        <button id="dCartBtn" class="btn ${inCart ? "btn-cart in" : ""}" type="button" onclick="toggleCart('${jsq(it.id)}')">${inCart ? icon("check", 14) + "<span>장바구니 담김</span>" : icon("cart", 14) + "<span>장바구니</span>"}</button>
      </div>
      <div class="detail-actions detail-share-row">
        <button class="btn" type="button" onclick="kdSaveItemImage('${jsq(it.id)}')">${icon("download", 14)}<span>이미지 저장</span></button>
      </div>
    </div>
  `;
  document.getElementById("detailModal").classList.add("open");
  // 2027-01-02 버그2: 핫딜·인기순 제휴 상품(비실시간)도 /api/detail 실제 판매처 최저 총액으로 맞춥니다.
  if (!isLive) {
    try {
      var affSku = kdAffSkuOf(it);
      if (affSku && !it.affVerified) {
        kdAffVerifySku(affSku, function (v) {
          if (!v) return;
          var cur = null;
          try { cur = findItem(window.__kdDetailId); } catch (eC) { cur = null; }
          if (!cur || String(cur.id) !== String(it.id)) return;
          if (!cur.affVerified) kdAffApplyV(cur, v);
          try { renderDetailMalls(v.malls, cur); } catch (eRM) {}
        });
      }
    } catch (eAffV) {}
  }
  // 제휴 몰이 0건인 개인몰·시세 상품에만 보이는 한 줄 출구.
  // (실시간 상품은 판매처 목록을 받은 뒤 renderDetailMalls/renderDetailSingleSeller가 판단합니다 — 깜박임 방지)
  try { if (!isLive || (Array.isArray(it.malls) && it.malls.length)) kdRenderDetailAffExit(it, getMallList(it)); } catch (eAff0) {}
  // 닫았다 다시 열 때 이전 스크롤 위치가 남지 않게 맨 위부터 보여 줍니다(2026-12-10).
  try {
    const dm = document.querySelector("#detailModal .modal");
    if (dm) dm.scrollTop = 0;
  } catch (eScr) {}
  loadAliOffers(it);
  kdOverseasBox(it, bestTotal || Number(it.now) || 0);

  // 실시간 상품: 카탈로그 번호가 없는 항목(판매처 이동 링크만 있는 상품)은 바로 대표 판매처 1곳으로 그립니다.
  if (isLive && (!/^\d+$/.test(sku) || !location.protocol.startsWith("http"))) {
    renderDetailSingleSeller(it);
    return;
  }
  if (isLive && /^\d+$/.test(sku) && location.protocol.startsWith("http")) {
    const cachedMalls = DETAIL_CACHE.get(sku);
    if (cachedMalls && cachedMalls.length) {
      renderDetailMalls(cachedMalls, it);
      return;
    }
    const apiBase = "";
    // 2026-12-12 4차 QA: 응답이 늦거나 비어 '판매처 불러오는 중…'에서 멈추지 않게,
    // 7초가 지나도 판매처 줄이 안 채워졌으면 지금 확인된 1곳(또는 검색 출구)으로 내려 그립니다.
    let kdDetailSettled = false;
    const kdDetailFallback = () => {
      if (kdDetailSettled) return;
      kdDetailSettled = true;
      const h = document.getElementById("detailMallHead");
      if (!h) return;
      if (h.textContent.indexOf("불러오는 중") < 0 && h.textContent.indexOf("확인 중") < 0) return;
      try { renderDetailSingleSeller(it); } catch (eDF) {}
    };
    const kdDetailTimer = setTimeout(kdDetailFallback, 7000);
    fetch(`${apiBase}/api/detail?sku=${encodeURIComponent(sku)}`)
      .then(r => r.json())
      .then(data => {
        kdDetailSettled = true;
        const headEl = document.getElementById("detailMallHead");
        const listEl = document.getElementById("detailMallList");
        if (!headEl || !listEl) return;
        if (!data || !data.ok || !Array.isArray(data.malls) || !data.malls.length) {
          if (renderDetailSingleSeller(it)) return;
          headEl.textContent = "몰별 최저가";
          listEl.innerHTML = `<div class="mall-skel">실시간 판매처 가격을 불러오지 못했습니다.<br/>아래 <b>최저가 바로가기</b>로 확인해 주세요.</div>`;
          return;
        }
        if (!renderDetailMalls(data.malls, it)) {
          if (renderDetailSingleSeller(it)) return;
          headEl.textContent = "몰별 최저가";
          listEl.innerHTML = `<div class="mall-skel">실시간 판매처 가격을 불러오지 못했습니다.<br/>아래 <b>최저가 바로가기</b>로 확인해 주세요.</div>`;
          return;
        }
        DETAIL_CACHE.set(sku, data.malls);
      })
      .catch(() => {
        kdDetailSettled = true;
        const headEl = document.getElementById("detailMallHead");
        const listEl = document.getElementById("detailMallList");
        if (renderDetailSingleSeller(it)) return;
        if (headEl) headEl.textContent = "몰별 최저가";
        if (listEl) listEl.innerHTML = `<div class="mall-skel">실시간 판매처 가격을 불러오지 못했습니다.<br/>아래 <b>최저가 바로가기</b>로 확인해 주세요.</div>`;
      })
      .finally(() => { try { clearTimeout(kdDetailTimer); } catch (eCT) {} });
  }
  // 실시간이 아닌 상품(시드·핫딜 카드)에 판매처가 하나도 없으면 '몰별 최저가' 밑이 빈 칸으로 남습니다.
  // 그럴 때는 확인된 한 곳(또는 검색 출구)을 그대로 보여 줍니다.
  if (!isLive) {
    try {
      if (!getMallList(it).length) renderDetailSingleSeller(it);
      else {
        const h = document.getElementById("detailMallHead");
        if (h && !String(h.textContent || "").trim()) h.textContent = "배송비 포함 총액순";
      }
    } catch (eSL) {}
  }
};

window.removeCompare = function(id) {
  compareIds = compareIds.filter(x => x !== id);
  render();
  openCompareModal();
};

window.openCompareModal = function() {
  const body = document.getElementById("cmpBody");
  const selected = compareIds.map(id => findItem(id)).filter(Boolean);
  if (selected.length < 2) {
    body.innerHTML = `
      <div class="cmp-banner">비교할 상품을 2개 골라 주세요.</div>
      ${[0, 1].map((idx) => {
        const item = selected[idx];
        return item
          ? `<div class="cart-item"><div class="cart-item-meta"><div class="cart-item-title">${idx === 0 ? "A" : "B"} · ${esc(item.title)}</div><div class="cart-item-price">${fmt(item.now)}</div></div><div class="cart-item-acts"><button class="cart-del" onclick="removeCompare('${jsq(item.id)}')">${icon("close", 12)}<span>취소</span></button></div></div>`
          : `<div class="cart-item" style="opacity:0.6;"><div class="cart-item-meta"><div class="cart-item-title">슬롯 ${idx + 1} · 카드의 <b>비교</b> 버튼으로 담아 주세요</div></div></div>`;
      }).join("")}
      <div style="text-align:center;color:var(--muted);padding:10px 0 4px;font-size:12px;">같은 종류의 상품 2개를 담으면 가격·스펙을 나란히 비교합니다.</div>`;
    document.getElementById("cmpModal").classList.add("open");
    return;
  }
  const [a, b] = selected;
  const pctA = discountInfo(a).pct;
  const pctB = discountInfo(b).pct;
  const cheaper = a.now <= b.now ? a : b;
  const pricier = a.now <= b.now ? b : a;
  const diff = Math.abs(Number(a.now) - Number(b.now));
  const banner = diff > 0
    ? `<b>${esc(cheaper.title)}</b>이(가) <b>${fmt(diff)}</b> 더 저렴해요`
    : "두 상품의 현재 가격이 같아요.";
  const hero = (x, label) => `
    <div class="cmp-hero-card">
      <span class="cmp-hero-label">${label}</span>
      ${x.thumbUrl ? `<img src="${esc(x.thumbUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" />` : `<div style="aspect-ratio:1;border-radius:9px;background:var(--surface);display:flex;align-items:center;justify-content:center;">${CAT_SVG[iconCat(x)] || CAT_SVG.lego}</div>`}
      <div class="cmp-hero-title">${esc(x.title)}</div>
      <div class="cmp-hero-price">${fmt(x.now)}</div>
      <div class="cmp-hero-sub">${esc(String(x.catLabel || "").split(" · ")[0] || "-")}</div>
    </div>`;
  // 실시간 상품은 몰 목록을 상세에서 채우므로, 비교표에는 실제 확인된 판매처 수(offerCount)를 씁니다.
  const mallN = (x) => (Array.isArray(x.malls) && x.malls.length ? x.malls.length : (Number(x.offerCount) > 0 ? Number(x.offerCount) : 1));
  const cleanSpecs = (x) => (Array.isArray(x.specs) ? x.specs : []).filter(row => row && !/https?:/.test(String(row[1] || "")));
  const aSpecs = cleanSpecs(a), bSpecs = cleanSpecs(b);
  const maxRows = Math.min(Math.max(aSpecs.length, bSpecs.length), 4);
  let specRows = "";
  for (let i = 0; i < maxRows; i++) {
    const sa = aSpecs[i] ? `${esc(aSpecs[i][0])}: ${esc(aSpecs[i][1])}` : "-";
    const sb = bSpecs[i] ? `${esc(bSpecs[i][0])}: ${esc(bSpecs[i][1])}` : "-";
    specRows += `<tr><th>${esc((aSpecs[i] || bSpecs[i] || ["스펙", ""])[0])}</th><td>${sa}</td><td>${sb}</td></tr>`;
  }
  const row = (label, fa, fb, winA, winB) => `<tr><th>${label}</th><td class="${winA ? "cmp-win" : ""}">${fa}</td><td class="${winB ? "cmp-win" : ""}">${fb}</td></tr>`;
  body.innerHTML = `
    <div class="cmp-banner">${banner}</div>
    <div class="cmp-hero">${hero(a, "A")}${hero(b, "B")}</div>
    <table class="cmp-table">
      ${row("현재 최저가", fmt(a.now), fmt(b.now), a.now <= b.now, b.now <= a.now)}
      ${row("할인율", pctA > 0 ? `-${pctA}%` : "-", pctB > 0 ? `-${pctB}%` : "-", pctA >= pctB, pctB >= pctA)}
      ${row("판매처", `${mallN(a)}곳`, `${mallN(b)}곳`, mallN(a) >= mallN(b), mallN(b) >= mallN(a))}
      ${row("카테고리", esc(String(a.catLabel || "-").split(" · ")[0]), esc(String(b.catLabel || "-").split(" · ")[0]), false, false)}
      ${specRows}
    </table>
    <div style="display:flex;gap:8px;margin-top:12px;">
      <button class="btn" style="flex:0 0 auto;" onclick="clearCompare()">초기화</button>
      <a class="btn btn-buy" style="flex:1;" href="${esc(safeUrl(toAffiliateUrl("", cheaper.sourceUrl || cheaper.url)))}" data-track-product="${esc(cheaper.title)}" data-track-mall="비교 구매" data-cta="compare_buy" target="_blank" rel="noopener">${esc("더 싼 " + (cheaper.id === a.id ? "A" : "B"))} 상품 구매 ${icon("arrowRight", 15)}</a>
    </div>`;
  document.getElementById("cmpModal").classList.add("open");
};

window.clearCompare = function() {
  compareIds = [];
  document.getElementById("cmpModal").classList.remove("open");
  render();
};

window.canCompare = function(a, b) {
  if (!a || !b) return true;
  const ca = a.cat === "live" ? iconCat(a) : a.cat;
  const cb = b.cat === "live" ? iconCat(b) : b.cat;
  if (ca !== cb) return false;
  if (ca === "pc" && a.cat !== "live" && b.cat !== "live" && a.sub && b.sub && a.sub !== b.sub) return false;
  return true;
};

window.toggleCompare = function(id) {
  const idx = compareIds.indexOf(id);
  if (idx >= 0) {
    compareIds.splice(idx, 1);
  } else {
    // 모드를 바꿔도 비교함 카드가 그대로 보이도록 상품 스냅샷을 남겨 둡니다.
    const adding = findItem(id);
    if (adding) rememberItem(adding);
    if (compareIds.length === 1) {
      const first = findItem(compareIds[0]);
      const next = findItem(id);
      if (!canCompare(first, next)) {
        showToast("같은 종류의 상품끼리만 비교할 수 있어요");
        return;
      }
    }
    if (compareIds.length >= 2) compareIds.shift();
    compareIds.push(id);
  }
  render();
  syncDetailActionBtns(id);
};

// ── 광고 슬롯 ────────────────────────────────────────────────
// 애드센스 승인이 나면 아래 infeedSlot 에 인피드 광고 단위 ID를 넣고 enabled 를 true 로 바꾸면
// 그리드 중간 칸이 제휴 카드 대신 애드센스 인피드 광고로 바뀝니다. (승인 전에는 제휴 카드 노출)
const ADSENSE = { client: "ca-pub-6596478826945070", infeedSlot: "", enabled: false };

function adSlotHtml() {
  if (!ADSENSE.enabled || !ADSENSE.infeedSlot) return "";
  return `<div class="ad-slot" aria-label="광고">
    <ins class="adsbygoogle" style="display:block" data-ad-format="fluid" data-ad-layout-key="-fb+5w+4e-db+86" data-ad-client="${ADSENSE.client}" data-ad-slot="${ADSENSE.infeedSlot}"></ins>
  </div>`;
}

// 인피드 AD: 쿠팡 파트너스 · 네이버 쇼핑 커넥트 제휴 상품을 고른 대분류·소분류·3차 소분류에 맞춰 섞습니다.
// (링크프라이스는 본문 카드에 이미 많이 걸려 있어 AD 풀에서는 제외. 애드센스 승인 시 인피드 광고로 전환)
const AD_CATS = { lego: 1, pc: 1, figure: 1, gacha: 1, game: 1, tablet: 1, decor: 1, card: 1, book: 1 };
// 고른 카테고리의 AD가 모자랄 때 2차로 채우는 연관 카테고리
const AD_CAT_RELATED = {
  lego: ["figure", "gacha", "decor"],
  pc: ["tablet", "game", "decor"],
  figure: ["gacha", "doll", "lego"],
  gacha: ["figure", "doll", "card"],
  game: ["pc", "tablet", "figure"],
  tablet: ["pc", "game", "decor"],
  decor: ["pc", "figure", "lego"],
  card: ["figure", "game", "book"],
  book: ["card", "figure"]
};

function adUrlFor(item) {
  // 2026-12-22 QA: AD '최저가 보기'가 쿠팡 검색 URL로 가던 문제.
  // 검색 URL은 후보에서 빼고, 실제 판매처 상품 페이지 중 배송비 포함 최저가 몰로 보냅니다.
  const bad = u => !u || kdIsSearchUrl(u) || /enuri\.(com|info)|danawa\.com/i.test(String(u));
  const malls = Array.isArray(item.malls) ? item.malls.filter(m => m && m.url && Number(m.price) > 0 && !bad(m.url)) : [];
  if (malls.length) {
    const best = mallSortByTotal(malls)[0];
    if (best && best.url) return toAffiliateUrl(best.name, best.url);
  }
  const raw = String(item.url || item.link || "");
  if (/^https?:/i.test(raw) && !bad(raw)) return toAffiliateUrl("", raw);
  return "";
}

// AD 후보를 우선순위 버킷으로 모읍니다.
// 0: 3차 소분류(작품) 일치 · 1: 소분류 일치 · 2: 같은 대분류 · 3: 연관 대분류 · 4: 그 외
function adCandidates(excludeIds, opts) {
  const o = opts || {};
  const cat = o.cat || activeCat;
  const sub = o.sub !== undefined ? o.sub : activeSub;
  const sub3 = o.sub3 !== undefined ? o.sub3 : activeSub3;
  const used = new Set(excludeIds || []);
  // 2026-12-12 4차 QA: 같은 상품이 '일반 카드 + 광고 카드'로 한 화면에 3번 보이던 문제
  // (람보르기니 시안 조립설명서). 목록에 이미 있는 상품과 제목이 같은 광고는 쓰지 않습니다.
  const usedTitles = new Set((o.excludeTitles || []).filter(Boolean));
  const buckets = [[], [], [], [], []];
  const wide = !cat || cat === "hot" || cat === "all" || cat === "fav";
  const hasSub = !!sub && sub !== "전체";
  const rel = new Set(AD_CAT_RELATED[cat] || []);
  function add(c) {
    if (!c || !c.key || used.has(c.key)) return;
    const title = String(c.title || "");
    // 2026-12-27 사용자 지시: '오늘의 핫딜'에 들어간 상품은 아래 최저가 인기순의 인피드 AD 카드로도 다시 보이면 안 됩니다.
    try {
      var hdEx = kdHomeHotDealList();
      if (hdEx && hdEx.length && kdIsHotDealDup({ id: c.key, title: title, url: c.url }, hdEx)) return;
    } catch (eHdEx) {}
    // 가격 오류·바가지 AD 차단: 0원·[해외] 카드 박스·10만 원 넘는 키링/가챠/단품은 광고로도 쓰지 않습니다(2026-12-09 지시).
    if (isBadAdItem(c)) return;
    // 예산 필터(예: 5만 이하)를 적용했는데 광고 카드만 초과 가격으로 남던 문제(2026-12-12 QA 버그 13).
    // 광고도 일반 카드와 같은 예산 기준을 지킵니다.
    if (!o.ignoreBudget) {
      const pNow = Number(c.now) || 0;
      if (activeMaxBudget > 0 && pNow > activeMaxBudget) return;
      if (activeMinBudget > 0 && pNow < activeMinBudget) return;
    }
    const tKeyAd = kdTitleKey(title);
    if (tKeyAd && usedTitles.has(tKeyAd)) return;   // 목록에 이미 있는 상품은 광고로 반복하지 않음
    if (COSMETIC_NOISE_RE.test(title)) return;   // 화장품·뷰티 광고 제외
    if (FEMALE_MODE && !FEM_AD_GOODS_RE.test(title)) return;   // 여성 모드: 여성 굿즈만
    // 2026-12-31 5라운드: 남성 모드 AD에는 여성 전용 IP(산리오·치이카와·라부부·팝마트…)를 넣지 않습니다.
    if (!FEMALE_MODE && isFemaleOnlyIp(c)) return;
    // 번역투·생활용품(장갑·카와이 플러시 등) AD가 섞이지 않게 합니다.
    if (FEMALE_MODE && FEM_TRANSLATION_JUNK_RE.test(title) && !FEM_GOODS_KEEP_RE.test(title)) return;
    // '굿즈'라는 말이 붙어도 옷·잡화 AD는 여성 화면에 어울리지 않아 뺍니다.
    if (FEMALE_MODE && /티셔츠|후드|맨투맨|장갑|양말|슬리퍼|크로스백|백팩|모자|책가방|가방|무선\s*충전|아이폰|갤럭시|S2[0-9]|케이스/i.test(title)) return;
    if (FEMALE_MODE && femNoiseTitle(title, cat === "pc" ? "pc" : "ad")) return;
    used.add(c.key);
    if (tKeyAd) usedTitles.add(tKeyAd);
    let rank = 4;
    if (!wide) {
      const ccat = c.cat || "";
      if (hasSub) {
        if (sub3 && sub3 !== "전체" && matchesSub({ title: title, sub: c.sub }, cat, sub, sub3)) rank = 0;
        else if (matchesSub({ title: title, sub: c.sub }, cat, sub, "전체")) rank = 1;
      }
      if (rank === 4) {
        if (ccat === cat) rank = 2;
        else if (rel.has(ccat)) rank = 3;
      }
    }
    buckets[rank].push(c);
  }
  NAVER_CONNECT_DROPS.forEach(d => {
    if (!d || !d.id || !/^https?:/i.test(d.link || "")) return;
    add({ key: d.id, title: d.title, now: d.now, orig: d.orig, thumb: kdDropThumb(d.thumb), url: d.link, cat: d.cat });
  });
  ITEMS.forEach(it => {
    if (!it || !it.id || used.has(it.id)) return;
    if (!AD_CATS[it.cat] || !(Number(it.now) > 0)) return;
    const url = adUrlFor(it);
    if (!/coupang\.com/i.test(url)) return;   // 시드 상품은 쿠팡 파트너스 상품만
    add({ key: it.id, title: it.title, now: it.now, orig: it.orig, thumb: it.thumbUrl || it.thumb, url: url, cat: it.cat, sub: it.sub });
  });
  (o.pool || []).forEach(it => {
    if (!it || !it.id || used.has(it.id)) return;
    if (!(Number(it.now) > 0)) return;
    const url = adUrlFor(it);
    if (!url) return;
    add({ key: it.id, title: it.title, now: it.now, orig: it.orig, thumb: it.thumbUrl || it.thumb, url: url, cat: it.cat || cat, sub: it.sub });
  });
  // 같은 버킷 안에서도 합리적 가격대·할인·인기 상품이 먼저 오도록 정렬합니다.
  buckets.forEach(b => b.sort((x, y) => adQualityScore(y) - adQualityScore(x)));
  return buckets;
}

// AD 품질 점수: 5천~12만 원대 실사용 goods + 할인폭 + 인기(popRank)를 함께 봅니다.
// 너무 싼 미끼가·과도한 고가 업자 매물은 뒤로 밀립니다.
function adQualityScore(c) {
  if (!c) return 0;
  const now = Number(c.now) || 0;
  const orig = Number(c.orig) || 0;
  const pct = orig > now && now > 0 ? Math.min(90, Math.round((1 - now / orig) * 100)) : 0;
  let s = 0;
  if (now >= 5000 && now <= 120000) s += 30;
  else if (now > 300000) s -= 30;
  s += Math.min(pct, 60) * 0.8;
  try { s += priceBandBonus(now) * 0.5; } catch (e) {}
  try { s += Math.min(Math.max(popRank(c), 0), 140) * 0.25; } catch (e2) {}
  return s;
}

// 매 렌더(새로고침)마다 다른 상품이 돌아가도록 셔플
function shuffledCopy(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// 목록 길이와 상관없이 요청한 칸 수(count)만큼 AD를 끝까지 채웁니다.
// (예전에는 최대 7칸에서 끊겨서, 스크롤을 내리면 AD가 사라진 것처럼 보였습니다.)
// 후보가 모자라면 섞은 목록을 순환 재사용하되, 바로 앞 칸과 같은 상품이 연달아 나오지 않게 합니다.
function adCardsFor(visibleItems, count, pool, opts) {
  const need = Math.max(0, Number(count) || 0);
  if (!need) return [];
  const ids = (visibleItems || []).map(x => x && x.id).filter(Boolean);
  const titles = (visibleItems || []).map(x => kdTitleKey(x && x.title)).filter(Boolean);
  const buckets = adCandidates(ids, Object.assign({}, opts || {}, { pool: pool || [], excludeTitles: titles }));
  const base = [];
  for (const b of buckets) {
    if (!b.length) continue;
    const s = shuffledCopy(b);
    for (const c of s) base.push(c);
  }
  if (!base.length) return [];
  // 품질 상위 AD는 앞자리를 지키고, 나머지만 섞어서 매번 같은 광고가 반복되어 보이지 않게 합니다.
  const headN = Math.min(base.length, Math.max(2, Math.min(4, need)));
  const out = base.slice(0, headN);
  let bag = shuffledCopy(base.slice(headN));
  const usedTitles = new Set(out.map(x => kdTitleKey(x.title)).filter(Boolean));
  let guard = 0;
  while (out.length < need && guard < need * 8 + 80) {
    guard += 1;
    if (!bag.length) bag = shuffledCopy(base.slice(headN));
    const next = bag.shift();
    if (!next) break;
    const tk = kdTitleKey(next.title);
    if (base.length > 1 && out.length && next.key === out[out.length - 1].key) { bag.push(next); continue; }
    if (usedTitles.has(tk) && usedTitles.size < base.length) continue;   // 같은 상품 반복 금지
    usedTitles.add(tk);
    out.push(next);
  }
  return out.slice(0, need);
}

// AD 카드 사진은 에누리처럼 원본이 자주 죽는 호스트만 프록시(/api/img)로 먼저 받습니다.
// 에누리 신규 카탈로그 사진은 직접 부르면 404라 회색 자리가 한 번 번쩍이는데, 프록시가 곷바로
// 카탈로그 대표사진으로 바꿔 주므로 404 없이 한 번에 떠니다(2026-12-09).
function kdAdThumbUrl(u) {
  const s = String(u || "").trim();
  if (!s) return "";
  if (/^https?:\/\/(?:photo\d*\.enuri\.info|image\.enuri\.info|img\.enuri\.info)\//i.test(s)) {
    return "/api/img?url=" + encodeURIComponent(s);
  }
  return s;
}

function adCardHtml(ad) {
  const slot = adSlotHtml();
  if (slot) return slot;
  if (!ad) return "";
  if (isBadAdItem(ad)) return "";   // 바가지·0원 매물은 카드로도 그리지 않습니다.
  const now = Number(ad.now) || 0;
  const orig = Number(ad.orig) || 0;
  const pct = orig > now ? Math.round((1 - now / orig) * 100) : 0;
  return `<article class="card ad-card" aria-label="광고">
    <div class="card-img ad-img">
      ${ad.thumb ? `<img src="${esc(kdAdThumbUrl(ad.thumb))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="kdAdImgErr(this)" data-cat="${esc(ad.cat || "")}" />` : ""}
      <span class="ad-img-fb" aria-hidden="true">${(CAT_SVG[ad.cat] || CAT_SVG.lego) || ""}</span>
      <span class="ad-badge">AD</span>
    </div>
    <div class="card-body">
      <h3 class="card-title">${esc(ad.title)}</h3>
      <div class="card-price">
        ${pct > 0 ? `<span class="pct">${pct}%</span>` : ""}
        <span class="now">${fmt(now)}</span>
        ${orig > now ? `<span class="orig">${fmt(orig)}</span>` : ""}
      </div>
      <a class="ad-cta" href="${esc(ad.url)}" target="_blank" rel="noopener sponsored" data-track-mall="AD" data-cta="ad_card">최저가 보기 ›</a>
    </div>
  </article>`;
}

// 메인 그리드 AD 카드 사진이 안 뜨면 ① 404·핫링크 차단이면 /api/img 프록시(에누리 사진 되살림)
// ② 그래도 안 되면 카테고리 아이콘 자리로 — 빈 회색 박스를 남기지 않습니다(2026-12-09).
function kdAdImgErr(img) {
  try {
    const src = String(img.getAttribute("src") || "");
    if (img.getAttribute("data-imgstep") !== "1" && /^https?:/i.test(src) && !/\/api\/img/.test(src)) {
      img.setAttribute("data-imgstep", "1");
      img.setAttribute("src", "/api/img?url=" + encodeURIComponent(src));
      return;
    }
    const box = img.closest(".ad-img") || img.closest(".card-img");
    if (box) box.classList.add("img-broken");
    else img.style.display = "none";
  } catch (e) {}
}

// 검색으로 나가는 링크의 검색어를 상품명 기준으로 다시 정리합니다(2026-12-12 제보).
// item.url 에 [오늘출발]·[중고]·'칩만 드리는 중고' 같은 수삭어가 붙은 np/search 링크가 들어 있으면
// 쿠팡 검색창에 그대로 들어가 엉둥한 상품이 떴습니다.
function kdCleanBuySearchUrl(url, title) {
  const s = String(url || "");
  if (!s) return s;
  const q = kdCleanSearchQuery(title || "");
  if (!q) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (/(^|\.)coupang\.com$/.test(host) && /\/np\/search/.test(u.pathname)) {
      return "https://www.coupang.com/np/search?q=" + encodeURIComponent(q) + "&lptag=" + COUPANG_PARTNER_ID;
    }
    if (/(^|\.)11st\.co\.kr$/.test(host) && /\/Search\.tmall/i.test(u.pathname)) {
      return toAffiliateUrl("11번가", "https://search.11st.co.kr/Search.tmall?kwd=" + encodeURIComponent(q));
    }
    if (/(^|\.)search\.shopping\.naver\.com$/.test(host)) {
      return "https://search.shopping.naver.com/search/all?query=" + encodeURIComponent(q);
    }
  } catch (e) {}
  return s;
}

function cardBuyTarget(it) {
  // 검색 결과 링크는 '판매처'가 아니므로 최저가 후보에서 뺍니다(가격 불일치 방지 — 2026-12-10).
  const malls = Array.isArray(it.malls) ? it.malls.filter(m => m && m.url && Number(m.price) > 0 && !kdIsSearchUrl(m.url) && !/enuri\.com|enuri\.info|danawa\.com/i.test(String(m.url))) : [];
  if (malls.length) {
    const best = mallSortByTotal(malls)[0];
    return { url: toAffiliateUrl(best.name, best.url), name: best.name, delivery: best.delivery, search: false };
  }
  const raw = String(it.sourceUrl || it.url || "");
  if (raw && !/enuri\.com|enuri\.info|danawa\.com/i.test(raw)) {
    const u = toAffiliateUrl("", kdCleanBuySearchUrl(raw, it.title));
    return { url: u, name: kdIsSearchUrl(u) ? "쿠팡 검색" : "", delivery: "", search: kdIsSearchUrl(u) };
  }
  // 판매처 상품 페이지를 모르면 쿠팡 검색으로 보냅니다. 이때는 '최저가'가 아니라 '검색'으로 표기합니다.
  const q = encodeURIComponent(kdCleanSearchQuery(it.title));
  return { url: it.title ? ("https://www.coupang.com/np/search?q=" + q + "&lptag=" + COUPANG_PARTNER_ID) : "#", name: "쿠팡 검색", delivery: "", search: true };
}

// 카드 하단 배송 한 줄: 확인된 배송 조건만 표기하고, 모르면 아무 문구도 쓰지 않는다.
// (예전에는 '배송비 미확인'을 회색으로 찍어 신뢰감을 떨어뜨렸다. 미확인·무료·금액 모두 여기서 결정)
function shipPoint(it) {
  const malls = Array.isArray(it.malls) ? it.malls.filter(m => m && Number(m.price) > 0) : [];
  if (!malls.length) return { text: "", kind: "unknown" };
  const best = mallSortByTotal(malls)[0];
  const d = parseDelivery(best.delivery, best.name);
  if (!d.known) return { text: "", kind: "unknown" };
  if (d.feeUnknown) return { text: d.threshold ? `조건부 무료(${d.threshold.toLocaleString("ko-KR")}원 이상)` : "배송비 판매처 확인", kind: "plain" };
  // 카드 가격이 '배송비 포함 총액'임을 알 수 있게 표기합니다.
  if (d.fee > 0) return { text: `배송비 ${d.fee.toLocaleString("ko-KR")}원 포함`, kind: "plain" };
  if (d.conditional) return { text: "조건부 무료", kind: "plain" };
  return { text: "무료배송", kind: "ship" };
}

// 카드·상세 모달·몰 목록이 같은 금액을 보여 주도록 기준을 하나로 모음니다.
// 기준은 실제 몰 목록에서 '상품가 + 배송비'가 가장 싼 총액(배송비 포함 실구매가)입니다.
function mallPriceInfo(it) {
  if (!it || !Array.isArray(it.malls)) return null;
  const list = mallSortByTotal(filterOutlierMalls(it.malls));
  const priced = list.filter(m => Number(m.price) > 0);
  if (priced.length < 2) return null; // 몰이 한 곳뿐이면 시세 기준으로 쓰지 않습니다.
  const best = priced[0];
  const fee = mallFee(best.delivery, best.name);
  return {
    list,
    best,
    fee,
    lowPrice: Math.min(...priced.map(m => Number(m.price) || 0)),
    bestTotal: (Number(best.price) || 0) + fee
  };
}

// 상세에서 확인된 실제 몰 가격(배송비 포함)을 카드 가격에도 맞춥니다.
// (검색 API 가격과 몰 목록 최저가가 달라 카드와 모달이 다른 금액을 보여 주던 문제)
function syncItemNow(it, force) {
  if (!it) return it;
  // 판매처로 확정된 금액이 있으면 검색 집계값·합쳐진 몰 목록보다 먼저 씁니다.
  // (2026-12-12 4차 QA: 첫 그림은 검색 집계값, 잠시 뒤 몰 목록이 합쳐지면 다른 금액으로 바뀌어
  //  '조회할 때마다 가격이 튄다'고 보였습니다. 확정가가 있으면 그 값을 그대로 유지합니다.)
  const pin = force ? 0 : kdPinGet(it);
  if (pin) {
    if (pin !== (Number(it.now) || 0)) {
      it.now = pin;
      if (!(Number(it.low) > 0) || Number(it.low) > pin) it.low = pin;
    }
    return it;
  }
  const info = mallPriceInfo(it);
  if (!info || !info.bestTotal) return it;
  const now = Number(it.now) || 0;
  // 상세에서 확인된 실제 판매처 최저가를 카드에도 그대로 씁니다.
  // 위로 40%·아래로 40%를 넘어서면 단종·다른 상품의 호가일 수 있어 값을 바꾸지 않습니다.
  if (now && (info.bestTotal > now * 1.4 || info.bestTotal < now * 0.6)) {
    // 판매처 상품 페이지가 없던 상품은 에누리 집계 최저가가 실제 판매처 가격과 다를 수 있으므로,
    // 확인된 판매처 가격을 그대로 믿습니다(2026-12-10: 86,310원 표시 → 실제 109,900원 제보).
    if (!it.searchOnly) return it;
  }
  it.now = info.bestTotal;
  if (Number(it.low) > it.now) it.low = it.now;
  kdPinSet(it, it.now);
  return it;
}

// ── 2026-12-12 2차 QA: 목록 중복 제거 · 가격 이상치 보정 ──────────────────
// 판매처 제목 잡티 정리(서버 api/search.js 의 cleanProductTitle 과 같은 규칙)
function kdCutDanglingBracket(t) {
  const stack = [];
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === "[" || c === "(") stack.push(i);
    else if (c === "]" || c === ")") { if (stack.length) stack.pop(); }
  }
  return stack.length ? t.slice(0, stack[0]).trim() : t;
}
function kdCleanTitle(t) {
  let s = String(t == null ? "" : t).replace(/\s+/g, " ").trim();
  if (!s) return s;
  s = s.replace(/^\d{6,}\s+/, "");
  s = kdCutDanglingBracket(s);
  if (/조이드|zoids|코토부키야/i.test(s)) s = s.replace(/\s*Ver\.?\s*건담\s*$/i, "").trim();
  if (/F1\s*W14/i.test(s)) s = s.replace(/42143/g, "42171");
  else if (/데이토나|daytona/i.test(s)) s = s.replace(/42171/g, "42143");
  s = s.replace(/[\s,\-_:/·]+$/, "").trim();
  return s || String(t || "").trim();
}
// 같은 상품이 여러 몰·여러 검색어에서 중복으로 들어와도 목록에는 한 장만 남깁니다.
// 2026-12-12 4차 QA: 판매처 이름표('대원', 'G마켓')와 상품코드('(802867)')만 다른 같은 상품이
// 각각 카드로 남아 '원피스 박스판 EP2 모래의 나라'가 92,200원·267,300원 두 장으로 보였습니다.
const KD_SELLER_TAIL_RE = /\s*(?:대원씨아이|대원|쿠팡|coupang|G마켓|지마켓|옥션|11번가|하이마트|롯데온|SSG|위메프|티몬|네이버|컬처랜드|제이씨현|인텍앤컴퍼니|대원씨티에스|피씨디렉트|이엠텍)\s*$/i;
function kdTitleBase(t) {
  let s = String(t == null ? "" : t).replace(/\[[^\]]*\]/g, " ");
  // 괄호 안이 상품코드·판매 문구면 버리고, 용량·수량처럼 상품을 가르는 값은 남깁니다.
  s = s.replace(/\(([^)]*)\)/g, (m, inner) => {
    const x = String(inner || "").trim();
    if (/^\d{4,}$/.test(x)) return " ";
    if (/^(?:정품|해외|국내|병행|병행수입|무료배송|당일출발|오늘출발|특가|핫딜|당일발송|당일출고|정품보장)$/.test(x)) return " ";
    return " (" + x + ")";
  });
  s = s.replace(/\s+/g, " ").trim();
  // 끝에 붙은 판매처 이름·상품코드는 같은 상품의 다른 매물일 뿐입니다.
  for (let i = 0; i < 2; i++) {
    s = s.replace(/\s*\(?\d{5,}\)?\s*$/, " ").replace(/[\s,\-_:/·]+$/, "").trim();
    s = s.replace(KD_SELLER_TAIL_RE, "").replace(/[\s,\-_:/·]+$/, "").trim();
  }
  return s;
}
function kdTitleKey(t) {
  return kdTitleBase(t).toLowerCase().replace(/[^0-9a-z가-힣]/g, "").slice(0, 56);
}
function kdDedupeList(list) {
  const out = [];
  const at = new Map();
  const keep = (pos, it) => {
    const prev = out[pos];
    const a = Number(prev.now) || 0;
    const b = Number(it.now) || 0;
    const prevMall = Array.isArray(prev.malls) && prev.malls.length;
    const thisMall = Array.isArray(it.malls) && it.malls.length;
    if ((b > 0 && (!a || b < a)) || (b === a && thisMall && !prevMall)) out[pos] = it;
  };
  for (const it of Array.isArray(list) ? list : []) {
    if (!it) continue;
    const k = kdTitleKey(it.title);
    if (!k) { out.push(it); continue; }
    const pos = at.get(k);
    if (pos !== undefined) { keep(pos, it); continue; }
    // 접미사 몇 글자만 다른 같은 상품(…전11권 / …전11권 대원)도 한 장만 남깁니다.
    // 단 숫자(용량·수량·모델번호)가 다르면 다른 상품이므로 합치지 않습니다.
    let merged = -1;
    if (k.length >= 12) {
      const numsOf = (s) => (String(s).match(/\d+/g) || []).join(",");
      const kNums = numsOf(k);
      for (const [pk, ppos] of at) {
        if (pk.length < 12) continue;
        if (k.indexOf(pk) !== 0 && pk.indexOf(k) !== 0) continue;
        if (Math.abs(pk.length - k.length) > 6) continue;
        if (numsOf(pk) !== kNums) continue;
        merged = ppos;
        break;
      }
    }
    if (merged >= 0) { keep(merged, it); continue; }
    at.set(k, out.length);
    out.push(it);
  }
  return out;
}

// ── 2026-12-12 4차 QA: 상품별 '확정가' 저장 ─────────────────────────────
// 같은 상품이 검색(에누리 집계) · 시세 기준 보정(/api/refs) · 상세 판매처 목록에서 서로 다른
// 금액으로 보여 조회할 때마다 가격이 튀었습니다. 판매처로 확인된 값을 한 번 저장해 두고
// 모든 화면이 그 값을 먼저 쓰게 해, 같은 상품은 언제 열어도 같은 금액을 보여 줍니다.
const KD_PIN_KEY = "kd_pin_v1";
const KD_PIN_TTL = 12 * 3600 * 1000;
let KD_PINS = null;
function kdPins() {
  if (KD_PINS) return KD_PINS;
  KD_PINS = {};
  try { KD_PINS = JSON.parse(localStorage.getItem(KD_PIN_KEY) || "{}") || {}; } catch (e) { KD_PINS = {}; }
  return KD_PINS;
}
function kdPinGet(it) {
  const k = kdTitleKey(it && it.title);
  if (!k) return 0;
  const v = kdPins()[k];
  if (!v || !(Number(v.p) > 0)) return 0;
  if (Date.now() - Number(v.t || 0) > KD_PIN_TTL) return 0;
  return Number(v.p) || 0;
}
function kdPinSet(it, price) {
  const k = kdTitleKey(it && it.title);
  const p = Math.round(Number(price) || 0);
  if (!k || !(p > 0)) return;
  const pins = kdPins();
  if (pins[k] && Number(pins[k].p) === p) return;
  pins[k] = { p: p, t: Date.now() };
  try { localStorage.setItem(KD_PIN_KEY, JSON.stringify(pins)); } catch (e) {}
}

// 에누리 집계 최저가가 실제 판매처 중앙값과 너무 동떨어지면(리븐델 10316이 56,960원,
// F1 W14가 47,090원으로 조회마다 오르내림) 확인된 판매처 기준값으로 고칩니다.
function kdRepairPriceFromRef(it, ref) {
  const now = Number(it.now) || 0;
  const low = Number(ref && ref.low) || 0;
  const med = Number(ref && ref.median) || 0;
  const high = Number(ref && ref.high) || 0;
  if (!low || !med) return false;
  // 이미 실제 판매처 목록이 붙은 상품은 그 가격을 그대로 밑습니다.
  if (Array.isArray(it.malls) && it.malls.length) return false;
  if (!(now > 0) || now >= low * 0.6) return false;
  it.now = low;
  it.low = low;
  it.high = Math.max(high || low, low);
  it.avg = med;
  it.orig = Math.max(low, Math.min(Number(it.orig) || 0, it.high));
  it.history = [it.high, med, low];
  it.priceRef = 1; // 시세 기준으로 보정됐다는 표시
  // 보정된 값을 저장해 두면 다음 조회부터는 처음부터 같은 금액으로 그려집니다.
  kdPinSet(it, it.now);
  return true;
}

// 카드 한 장의 가격·배송 문구만 다시 칠합니다(목록 전체를 다시 그리지 않음).
function updateCardPrice(it) {
  if (!it || !it.id) return;
  const price = Number(it.now) || 0;
  const ship = shipPoint(it);
  let changed = false;
  document.querySelectorAll(".card[data-item-id]").forEach(card => {
    if (card.dataset.itemId !== String(it.id)) return;
    const nowEl = card.querySelector(".card-price .now");
    if (nowEl && price && nowEl.textContent !== fmt(price)) { nowEl.textContent = fmt(price); changed = true; }
    const shipEl = card.querySelector(".card-ship");
    if (shipEl && !shipEl.classList.contains("hit")) {
      shipEl.textContent = ship.text;
      shipEl.classList.toggle("dim", !ship.text);
      if (ship.text) shipEl.removeAttribute("aria-hidden");
      else shipEl.setAttribute("aria-hidden", "true");
    }
  });
  // 낮은가격·높은가격순에서 가격이 바뀌면 카드 순서가 어긋납니다 — 한 번 다시 정렬해 그립니다.
  if (changed) {
    const sortEl = document.getElementById("sort");
    const sm = sortEl ? sortEl.value : "";
    if ((sm === "low" || sm === "high") && typeof scheduleRender === "function") scheduleRender();
  }
}

// 카드 위 작은 몰·브랜드 한 줄 (토스·네이버처럼 사진 아래 첫 줄)
function cardBrandOf(it) {
  const label = String(it.catLabel || "").trim();
  const generic = /^(전체 몰|실시간 최저가|찜한 상품|목표가 알림|키덜트)$/;
  if (it.brand && String(it.brand).trim()) return String(it.brand).trim();
  if (label && !generic.test(label)) return label;
  // catLabel 이 '전체 몰' 같은 일반명일 때는 상품명 첫 낱말을 브랜드로 씁니다.
  const first = String(it.title || "").trim().split(/\s+/)[0].replace(/[\[\]()]/g, "");
  if (first && first.length >= 2 && first.length <= 14) return first;
  const tag = String(it.tag || "").trim();
  if (/곳$/.test(tag)) return tag;
  return label || "키덜트";
}

// '오늘 최저' 배지 — 할인율 25% 이상 · 지금이 최저 구간 · 실제 판매처가 확인된 카드에만.
// (검색 링크로만 나가는 '시세' 카드·단일가 상품에는 붙이지 않아 절제를 지킵니다.)
function kdTodayBadge(it, buy) {
  const now = Number(it && it.now) || 0;
  if (!now) return "";
  const b = buy || dropBuyTarget(it);
  if (!b || !/^https?:/i.test(b.url || "") || b.search || kdIsSearchUrl(b.url)) return "";
  const deal = discountInfo(it);
  // 2026-12-12: 할인율 25% 기준을 그대로 쓰면 이 사이트 피드의 절반 이상에 배지가 붙어
  // '오늘 최저'가 의미를 잃었습니다(실측 11/20). 실제로 드문 상품에만 붙도록 40%로 조입니다.
  if (!(deal.pct >= 35)) return "";
  const safe = safePriceFields(it);
  const low = Number(safe.low) || now;
  const avg = Number(safe.avg) || 0;
  if (now > low * 1.02) return "";
  if (!(avg >= now * 1.06)) return "";
  return "오늘 최저";
}

function cardHtml(it, idx) {
  syncItemNow(it);
  const now = Number(it.now) || 0;
  const deal = discountInfo(it);
  const pct = deal.pct;
  const fav = isFaved(it.id);
  const target = targetOf(it.id);
  const hit = target > 0 && now <= target;
  const ship = shipPoint(it);
  const brand = cardBrandOf(it);
  const buy = dropBuyTarget(it);
  const buySearch = !!(buy && buy.search) || kdIsSearchUrl(buy && buy.url);
  const buyMall = buy.naver ? "네이버" : (buy.mall || (buySearch ? "쿠팡 검색" : "최저가"));
  const hasGo = /^(?:https?:\/\/|\/go\?)/i.test(buy.url || "");
  // 2026-12-18 UI v2 (네이버 플러스 스토어 레퍼런스): 카드 정보를 3단으로 정리합니다.
  //   ① 상품명(2줄) ② 할인율 + 판매가 ③ 판매처·배송 한 줄
  //   사진 위에는 찜 버튼 하나만 남기고, '17%' 알약·'비교' 칩·'정가보다 O원 쌈'·'오늘 최저'는 걷어냅니다.
  const metaParts = [];
  if (brand) metaParts.push(brand);
  if (ship.text) metaParts.push(ship.text);
  if (hit) metaParts.push("목표가 달성");
  return `
    <article class="card prod-card${hit ? " target-hit" : ""}" data-item-id="${esc(it.id)}" role="button" tabindex="0" onclick="openDetail('${jsq(it.id)}')" onkeydown="if(event.key==='Enter'){openDetail('${jsq(it.id)}')}">
      <div class="card-img">
        ${cardThumb(it, idx)}
        <button class="card-fav${fav ? " on" : ""}" type="button" aria-label="찜하기" data-fav-id="${esc(it.id)}"
          onclick="event.stopPropagation();toggleFav('${jsq(it.id)}')">${fav ? icon("heart", 16, "fill") : icon("heart", 16)}</button>
      </div>
      <div class="card-body">
        <h3 class="card-title">${esc(it.title)}</h3>
        <div class="card-price">
          ${pct > 0 ? `<span class="pct">${pct}%</span>` : ""}
          <span class="now">${fmt(now)}</span>
          ${buySearch ? `<span class="price-ref">시세</span>` : ""}
        </div>
        <div class="card-meta">
          <span class="card-meta-t">${esc(metaParts.join(" · "))}</span>
          ${hasGo ? `<a class="card-mini" href="${esc(safeUrl(buy.url))}" target="_blank" rel="noopener sponsored"
            data-track-product="${esc(it.title)}" data-track-mall="${esc(buyMall)}" data-cta="${buySearch ? "card_search" : "card_buy"}"
            aria-label="${esc(it.title)} ${buySearch ? "쿠팡에서 검색하기" : "최저가로 바로 사러가기"}"
            onclick="event.stopPropagation()">${buySearch ? "검색" : "최저가"}</a>` : ""}
        </div>
      </div>
    </article>
  `;
}

// 스크롤 중 가격만 갱신됐을 때: 카드 300장을 다시 만들지 않고 숫자만 바꿔 끼웁니다(렉·사진 깜빡임 방지).
function kdPatchCardPrices(items) {
  const list = document.getElementById("list");
  if (!list || !items || !items.length) return 0;
  const byId = new Map();
  for (const el of list.querySelectorAll(".prod-card[data-item-id]")) byId.set(el.getAttribute("data-item-id"), el);
  let changed = 0;
  for (const it of items) {
    const el = byId.get(String(it.id));
    if (!el) continue;
    try { syncItemNow(it); } catch (eSN2) {}
    const nowTxt = fmt(Number(it.now) || 0);
    const nowEl = el.querySelector(".card-price .now");
    if (nowEl && nowEl.textContent !== nowTxt) { nowEl.textContent = nowTxt; changed++; }
    const priceBox = el.querySelector(".card-price");
    const deal = discountInfo(it);
    const pct = deal.pct;
    const pctEl = priceBox ? priceBox.querySelector(".pct") : null;
    if (pct > 0) {
      if (!pctEl && priceBox) { priceBox.insertAdjacentHTML("afterbegin", `<span class="pct">${pct}%</span>`); changed++; }
      else if (pctEl && pctEl.textContent !== pct + "%") { pctEl.textContent = pct + "%"; changed++; }
    } else if (pctEl) { pctEl.remove(); changed++; }
    const origEl = el.querySelector(".card-orig");
    if (origEl) {
      const hasOrig = deal.base === "orig" && Number(it.orig) > Number(it.now);
      const origTxt = hasOrig ? fmt(Number(it.orig) || 0) : "";
      if (origEl.textContent !== origTxt) { origEl.textContent = origTxt; changed++; }
    }
    const target = targetOf(it.id);
    const hit = target > 0 && Number(it.now) <= target;
    if (hit && !el.classList.contains("target-hit")) {
      el.classList.add("target-hit");
      const shipEl = el.querySelector(".card-ship");
      if (shipEl) { shipEl.textContent = "목표가 달성"; shipEl.classList.add("hit"); }
      changed++;
    }
  }
  return changed;
}

function kdLoadingNote() {
  const qEl = document.getElementById("q");
  const qv = qEl ? String(qEl.value || "").trim() : "";
  if (qv) return `‘${qv}’ 최저가를 비교하고 있어요`;
  const sub = activeSub && activeSub !== "전체" ? activeSub : "";
  if (sub) return `${sub} 상품을 불러오고 있어요`;
  return "상품을 불러오고 있어요";
}
function skeletonCards(n = 6, note = "") {
  const head = note ? `<div class="skel-note"><span class="skel-dot"></span><span>${esc(note)}</span></div>` : "";
  const one = `<article class="card skel-card" aria-hidden="true">
    <div class="skel-img"></div>
    <div class="skel-line"></div>
    <div class="skel-line short"></div>
    <div class="skel-line tiny"></div>
  </article>`;
  return head + one.repeat(Math.max(1, n));
}

// ── 할인율 기준: 실제 판매처 중앙값 미리 받아오기 ──────────────────────
// 가격비교처의 '최고가'는 단종·웃돈 호가까지 섞여 할인율을 부풀립니다.
// 화면에 보이는 상품 몇 개만 /api/refs 로 실제 판매처 가격의 중앙값을 받아
// 카드 할인율과 상세 '가격대' 기준으로 씁니다(상품당 한 번만 요청).
const REF_TRIED = new Set();
const REF_CACHE = new Map(); // sku -> {median, count} (한 번 받은 중앙값은 다시 화면에 바로 적용)
const REF_QUOTA = new Map(); // 화면(홈/검색어)별 남은 확인 수
let REF_BUSY = false;
let REF_FAILS = 0;
function primeRefs(items, scope, quota) {
  if (REF_BUSY || REF_FAILS >= 2 || !Array.isArray(items) || !items.length) return;
  const key = scope || "home";
  const left = REF_QUOTA.has(key) ? REF_QUOTA.get(key) : (quota || 6);
  if (left <= 0) return;
  const cap = Math.min(6, left);
  const skus = [];
  for (const it of items) {
    const id = String((it && it.id) || "");
    if (!id.startsWith("live-")) continue;
    const sku = id.slice(5);
    if (!/^\d+$/.test(sku) || REF_TRIED.has(sku) || Number(it.refMedian) > 0) continue;
    skus.push(sku);
    if (skus.length >= cap) break;
  }
  if (!skus.length) return;
  REF_BUSY = true;
  REF_QUOTA.set(key, left - skus.length);
  skus.forEach(s => REF_TRIED.add(s));
  const apiBase = "";
  fetch(`${apiBase}/api/refs?skus=${skus.join(",")}`)
    .then(r => r.json())
    .then(data => {
      if (!data || !data.refs) { REF_FAILS++; return; }
      REF_FAILS = 0;
      let changed = false;
      for (const it of LIVE_ITEMS) {
        const sku = String((it && it.id) || "").slice(5);
        const ref = data.refs[sku];
        const med = Number(ref && ref.median) || 0;
        if (!med) continue;
        REF_CACHE.set(sku, { median: med, low: Number(ref.low) || 0, high: Number(ref.high) || 0, count: Number(ref.count) || 0 });
        // 2026-12-12 2차 QA: 집계 최저가가 실제 판매처 가격과 너무 동떨어지면 바로 고칩니다.
        if (kdRepairPriceFromRef(it, ref)) changed = true;
        if (it.refMedian === med) continue;
        it.refMedian = med;
        it.refCount = Number(ref.count) || 0;
        changed = true;
      }
      if (changed) scheduleRender();
    })
    .catch(() => { REF_FAILS++; })
    .finally(() => { REF_BUSY = false; if (REF_FAILS < 2) scheduleRender(); });
}

// 첫 화면은 앞 10장만 즉시 그리고, 나머지는 프레임을 나눠 뒤에 붙입니다.
// (사파리에서 한 번에 20~40장을 그리면 스크롤이 끊기던 문제 — 보이는 디자인은 그대로)
let kdPaintSeq = 0;
function kdPaintList(list, parts, emptyHtml) {
  const token = ++kdPaintSeq;
  window.__kdPaintBusy = false;
  if (!list) return;
  if (!parts || !parts.length) { list.innerHTML = emptyHtml || ""; return; }
  const HEAD = 10;
  let cut = parts.length, seen = 0;
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].indexOf("<article") === 0) seen += 1;
    if (seen >= HEAD) { cut = i + 1; break; }
  }
  const head = parts.slice(0, cut);
  const tail = parts.slice(cut);
  list.innerHTML = head.join("");
  if (!tail.length) return;
  window.__kdPaintBusy = true;
  let at = 0;
  const step = () => {
    if (token !== kdPaintSeq) return; // 그 사이 새로 그렸으면 이어 붙이지 않습니다.
    const chunk = tail.slice(at, at + 8);
    at += chunk.length;
    if (chunk.length) {
      const tmp = document.createElement("div");
      tmp.innerHTML = chunk.join("");
      while (tmp.firstChild) list.appendChild(tmp.firstChild);
    }
    if (at < tail.length) requestAnimationFrame(step);
    else { window.__kdPaintBusy = false; kdResortDom(); }
  };
  if (window.requestAnimationFrame) requestAnimationFrame(step);
  else step();
}

// 실제 상품 카드가 그려진 목록에 남아 있는 로딩 스켈레톤(안내문+회색 카드)을 걷어냅니다.
// 스켈레톤은 '아직 아무 카드도 없을 때'만 의미가 있으므로, 카드가 있으면 늘 지웁니다.
function kdClearGhostSkeleton(list) {
  if (!list) return false;
  let removed = false;
  try {
    if (list.querySelector(".prod-card")) {
      list.querySelectorAll(":scope > .skel-note, :scope > .skel-card").forEach(function (el) { el.remove(); removed = true; });
    }
  } catch (e) {}
  return removed;
}

// 스켈레톤은 '잠깐'만 — 유예(4초)·대기 중 스켈레톤을 깐 뒤에는 반드시 한 번 다시 그려서
// 카드가 오면 카드로, 아무것도 못 받았으면 안내문으로 바꿉니다(스켈레톤에 멈추는 문제 방지).
let kdSkeletonReleaseTimer = 0;
function kdArmSkeletonRelease(sig) {
  try { clearTimeout(kdSkeletonReleaseTimer); } catch (e) {}
  const left = Math.max(700, 4000 - (Date.now() - (window.__kdViewAt || 0)) + 150);
  kdSkeletonReleaseTimer = setTimeout(function () {
    kdSkeletonReleaseTimer = 0;
    if (String(window.__kdViewSig || "") !== String(sig || "")) return;
    try { render(); } catch (e) {}
  }, left);
}

// 이미 그려 둔 목록 뒤에 새 카드만 이어 붙입니다(전체를 다시 그리지 않아 깜빡임이 없습니다).
function kdMarkAppended(list, startIdx) {
  kdClearGhostSkeleton(list);
  if (!list) return;
  for (let i = Math.max(0, startIdx | 0); i < list.children.length; i++) {
    const el = list.children[i];
    if (el && el.classList && el.classList.contains("prod-card")) el.classList.add("kd-append-in");
  }
}
function kdListAppend(list, parts) {
  if (!list || !parts || !parts.length) return;
  const token = ++kdPaintSeq;
  window.__kdPaintBusy = true;
  // 앞서 0건이라 '결과 없음' 안내나 로딩 스켈레톤이 깔려 있었다면, 상품을 덧붙이기 전에 걷어냅니다.
  // (0건 → 결과 도착 순서에서 안내문·스켈레톤이 상품 목록 위에 그대로 남던 문제)
  kdClearGhostSkeleton(list);
  list.querySelectorAll(":scope > .empty-box").forEach(el => el.remove());
  let at = 0;
  const step = () => {
    if (token !== kdPaintSeq) return;
    const chunk = parts.slice(at, at + 8);
    at += chunk.length;
    if (chunk.length) {
      const start = list.children.length;
      const tmp = document.createElement("div");
      tmp.innerHTML = chunk.join("");
      const frag = document.createDocumentFragment();
      while (tmp.firstChild) frag.appendChild(tmp.firstChild);
      list.appendChild(frag);
      kdMarkAppended(list, start);
    }
    if (at < parts.length) requestAnimationFrame(step);
    else window.__kdPaintBusy = false;
  };
  if (window.requestAnimationFrame) requestAnimationFrame(step);
  else step();
}

function render() {
  // 지도(Beta) 화면이 열려 있으면 상품 목록을 그리지 않습니다. 검색어는 지도 안의 매장 핀·목록 필터로 쓰입니다.
  if (window.__kdMapMode) {
    const qElMap = document.getElementById("q");
    if (window.kdMapSearch) { window.kdMapSearch(qElMap ? qElMap.value : ""); return; }
    if (!qElMap || !qElMap.value.trim()) return;
    if (window.kdCloseMap) window.kdCloseMap();
  }
  const qEl = document.getElementById("q");
  const q = (qEl ? qEl.value : "").trim().toLowerCase();
  const qc = q.replace(/[\s\-_]+/g, "");
  const sortMode = document.getElementById("sort").value;
  const list = document.getElementById("list");
  if (!list) return;

  if (usedMode) { renderUsed(); return; }
  document.documentElement.classList.remove("used-mode");
  list.classList.remove("used-list");
  kdRepairSnapshots();

  // 목록의 원천은 실시간 수집분입니다. 예전 코드에는 레고·PC 하드코딩 시드 16종(ITEMS)이 항상 섮여
  // 고정 가격(예: 레고 75453 256,410원)이 지금 시세(251,530원)와 어긒나게 카드로 남았습니다.
  // 이제 실시간 결과가 하나라도 있으면 시드는 쓰지 않고, 네트워크가 막혔을 때만 화면이 비지 않게 씁니다.
  const pool = activeCat === "fav" ? allItems() : (LIVE_ITEMS.length ? [] : ITEMS);
  // 찜 탭은 보기 모드와 상관없이 담은 상품을 모두 보여 줍니다(모드 필터·예산·검색어 미적용).
  const isFavView = activeCat === "fav";
  // 검색어를 직접 넣은 경우에는 카테고리·하위 탭에 묶지 않고 전체에서 찾습니다.
  // (레고 탭에서 'AULA F87'을 찾으면 0건이 되던 문제)
  // 같은 화면·같은 데이터면 필터·정렬 결과를 재사용합니다(20개 붙일 때마다 1,700개를 다시 거르지 않게).
  const kdFCacheKey = [activeCat, activeSub, activeSub3, sortMode,
    String((document.getElementById("q") || {}).value || "").trim(),
    FEMALE_MODE ? 1 : 0, LIVE_ITEMS.length, ITEMS.length,
    (LIVE_ITEMS[0] && LIVE_ITEMS[0].id) || "", countLocal("kd_fav_"),
    activeMinBudget, activeMaxBudget, KD_SELLER_VER].join("|");
  const kdFCache = window.__kdFilteredCache;
  let filtered = null;
  let hotCnt = 0;
  if (kdFCache && kdFCache.key === kdFCacheKey && kdFCache.list && !usedMode) {
    filtered = kdFCache.list;
    hotCnt = kdFCache.hot || 0;
  } else {
  // 검색어를 넣으면 카테고리·소분류·예산에 묶지 않고 전체에서 찾습니다(2026-12-12 QA 버그 5).
  // 레고 탭 + '건담'·예산 5만↓ 상태에서 검색하면 결과가 0건으로 사라지고 검색어를 직접 지워야 했습니다.
  const searchAll = !!q;
  // 검색어가 바뀌면 예산 필터를 풀어 줍니다. 검색어와 예산이 AND 로 묶여 '5만↓' 상태에서
  // 비싼 상품을 검색하면 0건이 되던 문제(2026-12-12 QA 버그 5). 새 검색은 새 예산으로 시작합니다.
  if (String(window.__kdBudgetQ || "") !== String(q || "")) {
    const prevQ = String(window.__kdBudgetQ || "");
    window.__kdBudgetQ = String(q || "");
    if (q && prevQ !== String(q || "") && (activeMinBudget || activeMaxBudget)) {
      activeMinBudget = 0;
      activeMaxBudget = 0;
    }
  }
  filtered = pool.filter(it => {
    if (!it || !it.id) return false;
    // 2026-12-12 2차 QA: 'ㅁㄴㅇㄹ' 같은 테스트 시드 상품은 어느 화면에도 띄우지 않습니다.
    if (isTestNoiseTitle(it.title)) return false;
    // 사진이 없거나 몰이 준 'No image' 빈 그림인 상품은 목록에 띄우지 않습니다(2026-12-08 사용자 지시).
    // 단, 직접 검색한 결과는 그 상품이 맞으므로 사진이 없어도 카드(아이콘 타일)로 보여 줍니다.
    if (!isFavView && !q && !hasRealImage(it)) return false;
    const now = Number(it.now) || 0;
    if (activeCat === "fav" && !isFaved(it.id)) return false;
    // 가격 오류·바가지: 0원 상품과 [해외] 업자 카드 박스는 목록에서 뺍니다(직접 검색은 예외).
    if (!(now > 0)) return false;
    if (!q && (isBagaziCard(it) || isFakeCheapCardBox(it))) return false;
    // 구형 사무용 GPU·DDR3는 핫딜(할인율) 화면에서도 빠지게 합니다.
    if (!q && sortMode === "hot" && KD_OLD_GPU_RE.test(String(it.title || ""))) return false;
  const matchCat = searchAll ||
      activeCat === "all" ||
      (activeCat === "fav" ? true : activeCat === "hot" ? (!!it.hot || !!q) : activeCat === "figure" && FEMALE_MODE ? (it.cat === "figure" || it.cat === "doll") : kdInCat(it, activeCat));
    if (!q && !isFavView && !FEMALE_MODE && FANDOM_BLOCK_RE.test(String(it.title || ""))) return false;
    // 유아·저연령 어린이 완구는 남성 목록(홈·피규어)에서 뺍니다(2026-12-09 IMG_5268).
    if (!q && !isFavView && !FEMALE_MODE && isToddlerToy(it)) return false;
    // 여성 전용 IP(실바니안 등)·중국 카피 프라모델(다반)·비정품 호환 블록·개진 번역 제목은 남자 목록에서 뺍니다(2026-12-09).
    if (!q && !isFavView && !FEMALE_MODE && (isFemaleOnlyIp(it) || isCopyModelItem(it) || isBrokenTitle(it.title))) return false;
    // 여성 모드: TV·PC부품·스포츠 카드·생필품 노이즈와 남성 취향 라인은 목록에서 빼고
    // 캐릭터·포켓몬·보태니컬·디즈니 쪽만 남깁니다('컴퓨터' 탭은 예외).
    if (!q && !isFavView && FEMALE_MODE && femBlockedItem(it, activeCat)) return false;
    // 카테고리 탭에서만 거르고, 직접 검색어를 넣었을 때는 그대로 보여 줍니다.
    if (!q && activeCat === "book" && !isBookItem(it)) return false;
    // 피규어 탭에는 게임칩·만화책이 절대 섞이지 않게(직접 검색 전에는 전부 차단).
    if (!q && activeCat === "figure" && !figureSubOwnsTitleWords() && FIGURE_NOISE_RE.test(String(it.title || ""))) return false;
    if (!q && activeCat === "lego" && !isLegoTitle(it.title, itemMallName(it))) return false;
    const matchSub = searchAll || !SUBCATS[activeCat] || activeSub === "전체" || matchesSub(it, activeCat, activeSub, activeSub3);
    const hay = `${it.title || ""} ${it.id} ${it.catLabel || ""} ${it.code || ""}`;
    // 'RTX 5090' / 'RTX5090' 은 물론 '레고 75453'처럼 떨어 진 낱말도 모두 포함되면 매칭합니다.
    // 2026-12-12 2차 QA: 자모만 찍은 검색어(ㅁㄴㅇㄹ)는 뜻이 없으므로 결과를 만들지 않습니다.
    const matchQ = isFavView || !q || (isMashQuery(q) ? false : kdHayHit(hay, q, qc));
    const matchMin = isFavView || !activeMinBudget || now >= activeMinBudget;
    const matchMax = isFavView || !activeMaxBudget || now <= activeMaxBudget;
    return matchCat && matchSub && matchQ && matchMin && matchMax;
  });

  const popScore = popRank;
  hotCnt = filtered.filter(x => x.hot).length;
  let combined = [...filtered];
  if (activeCat !== "fav") {
    const qRaw = (document.getElementById("q").value || "").trim().toLowerCase();
    const liveList = LIVE_ITEMS.filter(it => {
      if (isTestNoiseTitle(it.title)) return false;
      if (isJunkAccessory(it, { free: !!qRaw })) return false;
      // 사진 없는 실시간 상품은 피드에서 감추되, 직접 검색한 상품은 보여 줍니다(2026-12-08).
      if (!hasRealImage(it) && !qRaw) return false;
      if (!qRaw && FEMALE_MODE && femBlockedItem(it, activeCat)) return false;
      if (!qRaw && !FEMALE_MODE && isToddlerToy(it)) return false;
      if (!qRaw && !FEMALE_MODE && (isFemaleOnlyIp(it) || isCopyModelItem(it) || isBrokenTitle(it.title))) return false;
      if (!qRaw && activeCat === "book" && !isBookItem(it)) return false;
      if (!qRaw && activeCat === "figure" && !figureSubOwnsTitleWords() && FIGURE_NOISE_RE.test(String(it.title || ""))) return false;
      if (!qRaw && activeCat === "lego" && !isLegoTitle(it.title, itemMallName(it))) return false;
      // 카드 탭에 다른 탭에서 들어온 키링·피규어·쿠지 굿즈가 새지 않게(카드 슬리브·탑로더는 예외).
      if (activeCat === "card" && CARD_ACC_NOISE_RE.test(String(it.title || ""))) return false;
      if (activeCat === "card" && CARD_NOISE_RE.test(String(it.title || "")) && !CARD_ACC_OK_RE.test(String(it.title || ""))) return false;
      if (activeCat === "card" && isWaferSnackNoise(String(it.title || ""))) return false;
      const now = Number(it.now) || 0;
      if (!(now > 0)) return false;
      if (!qRaw && (isBagaziCard(it) || isFakeCheapCardBox(it))) return false;
      if (!qRaw && sortMode === "hot" && KD_OLD_GPU_RE.test(String(it.title || ""))) return false;
      const matchCat = searchAll ||
        activeCat === "all" ||
        (activeCat === "hot" ? (!!it.hot || !!qRaw) : activeCat === "figure" && FEMALE_MODE ? (it.cat === "figure" || it.cat === "doll") : kdInCat(it, activeCat));
      if (!matchCat) return false;
      if (!searchAll && SUBCATS[activeCat] && activeSub !== "전체" && !matchesSub(it, activeCat, activeSub, activeSub3)) return false;
      if (activeMinBudget > 0 && now < activeMinBudget) return false;
      if (activeMaxBudget > 0 && now > activeMaxBudget) return false;
      if (qRaw && !searchQueryHit(it, qRaw, qc, normQuery(qRaw))) return false;
      return true;
    });
    const seenIds = new Set(combined.map(x => x.id));
    for (const x of liveList) {
      if (seenIds.has(x.id)) continue;
      // 모드를 바꾼 직후 남아 있던 실시간 목록(다스베이더·건담 등)이 잠깐 새여 나오지 않게
      // 합치는 순간에도 여성 모드 필터와 잡화 필터를 한 번 더 적용합니다.
      if (isJunkAccessory(x, { free: !!qRaw })) continue;
      if (!qRaw && FEMALE_MODE && femBlockedItem(x, activeCat)) continue;
      if (!qRaw && !FEMALE_MODE && isToddlerToy(x)) continue;
      if (!qRaw && !FEMALE_MODE && (isFemaleOnlyIp(x) || isCopyModelItem(x) || isBrokenTitle(x.title))) continue;
      combined.push(x);
    }
  }
  // 2026-12-10 사용자 지시: 네이버 쇼핑 커넥트 제휴 상품도 각자의 cat·키워드 소분류 피드에 노출.
  // ('오늘의 핫딜' 줄에만 있어 소분류에서는 안 보이던 문제) — 같은 id는 중복으로 넣지 않습니다.
  if (!q && activeCat !== "fav") {
    try { kdMergeAffiliateDrops(combined, activeCat, activeSub, activeSub3); } catch (eADrop) {}
  }
  // 2026-12-12 4차 QA: 검색어와 무관한 상품(다른 게임·헤드셋)이 섮여 나오던 문제.
  // 제목 기준으로 먼저 엄격하게 거르고, 엄격히 거르면 3개 미만이면 느슨하게(한 낱말이라도 맞으면) 다시 겁니다.
  if (q) {
    try {
      const strictQ = kdFilterByQuery(combined, q, false);
      if (strictQ.length >= 3) combined = strictQ;
      else {
        const looseQ = kdFilterByQuery(combined, q, true);
        if (looseQ.length >= 3) combined = looseQ;
      }
    } catch (eQF) {}
  }
  // 검색 중에는 검색어와 정확히 맞는 상품을 먼저 보여 줍니다.
  // (모델번호 검색이 부품·미니피규어에 밀리지 않도록)
  // 2026-12-12 QA 버그 6: 모델번호가 제목에 있고, 부속품(클리어파일·발매트·스티커)이 아니며,
  // 키덜트 업종인 상품일수록 높은 점수를 줍니다. 서버(/api/search)와 같은 기준입니다.
  const KD_ACCESSORY_TITLE_RE = /클리어\s*파일|클리어파일|발매트|매트|러그|스티커|데칼|설명서|매뉴얼|부품|낱개|아크릴|디스플레이\s*박스|진열|장식장|월보드|월\s*마운트|벽걸이|벽\s*마운트|마운트|LED|조명\s*키트|액자|브라켓|키링|키홀더|슬리브|탑로더|보호필름|케이스|커버|거치대|보관함|\b미니피규어\s*단품/i;
  const KD_OFF_DOMAIN_TITLE_RE = /골프|퍼터|로잉\s*머신|로잉머신|헬스|요가|등산|트레킹|낚시|주방|냄비|프라이팬|세탁|청소기|화장품|스킨케어|영양제|건강식품|드레스|블라우스|스커트|수영복|비키니|침대|매트리스|소파|화장대|옷장|책상|반지|목걸이|팔찌|귀걸이|펜던트|로션/i;
  if (q && (sortMode === "default" || sortMode === "pop")) {
    const qLow = String(q).toLowerCase();
    const qToks = qLow.split(/[\s\-_/+,·|()\[\]]+/).map(t => t.replace(/[^0-9a-z가-힣]/g, "")).filter(t => t.length >= 2);
    const relOf = (x) => {
      const t = String(x.title || "").toLowerCase();
      const flat = t.replace(/[\s\-_/+,·|()\[\]]+/g, "");
      if (!flat) return 0;
      let s = (qc && flat.includes(qc)) ? 40 : 0;
      let hit = 0;
      for (const tok of qToks) if (flat.includes(tok)) hit++;
      s += hit * 8;
      for (const tok of qToks) {
        if (!/^\d{3,}$/.test(tok)) continue;
        if (new RegExp("(^|[^0-9])" + tok + "([^0-9]|$)").test(t)) s += 55;
      }
      if (KD_ACCESSORY_TITLE_RE.test(t)) s -= 35;
      if (KD_OFF_DOMAIN_TITLE_RE.test(t) && !KD_OFF_DOMAIN_TITLE_RE.test(qLow)) s -= 30;
      return s;
    };
    combined = combined
      .map((it, i) => ({ it, i, rel: relOf(it), len: String(it.title || "").length }))
      .sort((a, b) => (b.rel - a.rel) || (a.len - b.len) || (a.i - b.i))
      .map((x) => x.it);
  }
  // 2026-12-12 2차 QA: 같은 상품이 여러 몰·여러 검색어에서 중복으로 들어와도 한 장만 남깁니다.
  // (백악왕 21054 ×2, 모나리자 31213 ×2, 나루토 세트 ×5 …)
  combined = kdDedupeList(combined);
  // 2026-12-27 사용자 지시: '오늘의 핫딜'에 들어간 상품은 아래 최저가 인기순 목록에서 빼서 두 번 보이지 않게 합니다.
  if (!q && (activeCat === "hot" || activeCat === "all")) {
    try {
      var kdHDDrops = kdHomeHotDealList();
      if (kdHDDrops.length) combined = combined.filter(function (x) { return !kdIsHotDealDup(x, kdHDDrops); });
    } catch (eHDD) {}
  }
  // 카드에 실제로 찍히는 가격(몰 배송비 포함 총액)으로 먼저 맞춰 둔 뒤에 정렬합니다.
  // 카드를 그리는 순간에 가격을 바꾸면 낮은가격·높은가격 순서와 화면 숫자가 어깋나기 때문입니다.
  for (const it of combined) { try { syncItemNow(it); } catch (eSN) {} }
  if (sortMode === "hot") {
    // 화면 카드에 실제로 표시되는 할인율(discountInfo 의 pct) 기준으로 정렬합니다.
    // 정가 과장 호가로 pct 가 0 인 상품이 위로 올라오면 배지 없는 카드가 먼저 보이므로,
    // 표시값과 정렬 기준을 반드시 일치시킵니다.
    const pctOf = new Map();
    for (const it of combined) pctOf.set(it, discountInfo(it).pct);
    // 인기도(popRank)는 비교할 때마다 다시 계산하면 1,300개 정렬에 100ms 넘게 걸립니다
    // (탭 전환 렉의 주범) — 한 번만 계산해 두고 비교에서는 꺼내 쓰기만 합니다(2026-12-09).
    const popOfHot = new Map();
    for (const it of combined) popOfHot.set(it, popScore(it));
    combined.sort((a, b) => (pctOf.get(b) - pctOf.get(a)) || (popOfHot.get(b) - popOfHot.get(a)));
  } else if (sortMode === "low" || sortMode === "high") {
    combined.sort((a, b) => {
      const nowA = Number(a.now) || 0, nowB = Number(b.now) || 0;
      return sortMode === "low" ? nowA - nowB : nowB - nowA;
    });
  } else {
    const popOf = new Map();
    for (const it of combined) popOf.set(it, popScore(it));
    combined.sort((a, b) => popOf.get(b) - popOf.get(a));
  }
  // 기본·인기순에서만 실물 사진이 있는 상품을 먼저 보여 줍니다.
  // (할인율·낮은가격·높은가격 같은 숫자 정렬은 사진 유무로 순서를 품지 않습니다 — 2026-12-08)
  if ((sortMode === "default" || sortMode === "pop") && !q) {
    // 기본 홈에서는 사진 있는 상품을 먼저, 스포츠카드(Panini·NBA·Topps 등)는 뒤로 보냅니다.
    // (한국 실수요가 높은 포켓몬·원피스·유희왕 카드가 상단에 오도록 — 2026-12-08)
    const rankOf = (it) => {
      if (!hasRealImage(it)) return 0;
      return KD_SPORTS_CARD_RE.test(String(it.title || "")) ? 1 : 2;
    };
    combined = combined
      .map((it, i) => ({ it, i, img: rankOf(it) }))
      .sort((a, b) => (b.img - a.img) || (a.i - b.i))
      .map(x => x.it);
  }
  // 2026-12-12 4차 QA(사용자 승인): 홈 첫 화면 1~10위는 레고·피규어·건담·게임·모니터·게이밍 기어 위주로.
  // PC 조립 단품(그래픽카드·램·CPU·메인보드·파워·쿨러·케이스·SSD)은 홈 1~10위에서 뒤로 내립니다.
  // (전자·PC 카테고리나 그래픽카드/램 같은 소분류를 직접 누르면 그대로 상단에 나옵니다.)
  if (!FEMALE_MODE && (sortMode === "default" || sortMode === "pop") && !q && (activeCat === "hot" || activeCat === "all") && combined.length > 10) {
    kdDemotePcParts(combined, 10);
  }
  // 2026-12-10 사용자 지시: PC 주변기기(마우스·키보드·패드·헤드셋)가 남성 홈 상단 1~2줄에
  // 나란히 몰리지 않게, 같은 줄(2칸)에 두 번째 주변기기가 나오면 뒤쪽의 다른 상품과 자리를 맞바꿉니다.
  if (!FEMALE_MODE && (sortMode === "default" || sortMode === "pop") && !q) {
    try {
      const pcPeriphRe = /마우스|키보드|키캡|헤드셋|헤드폰|이어폰|마우스\s*패드|장패드|스피커|사운드바|웹캠|마이크|공유기/i;
      const rowHasPc = {};
      const topN = Math.min(10, combined.length);
      for (let pi = 0; pi < topN; pi++) {
        const title = String(combined[pi] && combined[pi].title || "");
        if (!pcPeriphRe.test(title)) continue;
        const row = Math.floor(pi / 2);
        if (!rowHasPc[row]) { rowHasPc[row] = 1; continue; }
        for (let pj = pi + 1; pj < Math.min(pi + 21, combined.length); pj++) {
          if (pcPeriphRe.test(String(combined[pj] && combined[pj].title || ""))) continue;
          const tmp = combined[pi]; combined[pi] = combined[pj]; combined[pj] = tmp;
          break;
        }
      }
    } catch (ePc) {}
  }
  // 같은 상품이 여러 소스(정적 목록·실시간·재조회)에서 중복으로 잡히면 한 번만 보여 주고,
  // 판매처만 다른 같은 상품이면 몰 목록을 합쳐 상세의 '몰별 최저가'에서 가격을 비교하게 합니다.
  {
    const byKey = new Map();     // 정규화 키 → 대표 상품
    const groups = [];           // 부분집합 매칭용(토큰 집합)
    const deduped = [];
    for (const x of combined) {
      const p = kdKeyParts(x);
      if (!p.k) { deduped.push(x); continue; }
      let keep = byKey.get(p.k);
      if (!keep) {
        // 판매처명·홍보문구·약칭만 덧붙은 같은 상품(예: '귀칼'·'만화책'·발행사)은
        // 숫자(모델번호·권수·용량)가 완전히 같고 한쪽 토큰이 다른 쪽에 모두 들어 있을 때만 합칩니다.
        for (let gi = 0; gi < groups.length; gi++) {
          const g = groups[gi];
          if (g.nums !== p.nums) continue;
          if (Math.abs(g.set.size - p.set.size) > 3) continue;
          const small = g.set.size <= p.set.size ? g.set : p.set;
          const big = small === g.set ? p.set : g.set;
          if (small.size < 3) continue;
          let all = true;
          for (const t of small) { if (!big.has(t)) { all = false; break; } }
          if (all) { keep = g.item; break; }
        }
        // 그래도 안 묶이면 모델번호가 같은 같은 상품인지 한 번 더 봅니다.
        if (!keep) {
          for (let gi = 0; gi < groups.length; gi++) {
            if (kdSameModelProduct(groups[gi], p)) { keep = groups[gi].item; break; }
          }
        }
      }
      if (keep) {
        kdMergeMalls(keep, x);
        // 같은 상품이 다른 가격으로 중복될 때는 더 싼 값을 대표 카드로 씁니다.
        const kn = Number(keep.now) || 0, xn = Number(x.now) || 0;
        if (xn > 0 && (!kn || xn < kn)) {
          keep.now = xn;
          if (Number(x.orig) > xn) keep.orig = Number(x.orig);
          if (Number(x.low) > 0 && Number(x.low) < xn) keep.low = Number(x.low);
        }
        continue;
      }
      byKey.set(p.k, x);
      groups.push({ item: x, set: p.set, nums: p.nums, key: p.k });
      deduped.push(x);
    }
    combined = deduped;
  }
  // 하위 탭이 비어 보이지 않게: 조건을 통과한 상품이 15개 미만이면 같은 대분류의
  // 실사진 상품으로 채웁니다(부속품·잡화·다른 카테고리는 제외, 검색·찜 탭은 그대로).
  if (!q && activeCat !== "fav" && activeCat !== "hot" && activeCat !== "all" && combined.length < 15) {
    try {
      const have = new Set(combined.map(x => x && x.id).filter(Boolean));
      const poolFill = (LIVE_ITEMS || []).concat(ITEMS || []);
      for (let i = 0; i < poolFill.length && combined.length < 15; i++) {
        const x = poolFill[i];
        if (!x || !x.id || have.has(x.id)) continue;
        if (!hasRealImage(x)) continue;
        // 2026-12-12 3차 QA(버그 1): 빈 탭을 채우는 폴백도 예산 범위를 지킵니다.
        const fNow = Number(x.now) || 0;
        if (activeMaxBudget > 0 && (!fNow || fNow > activeMaxBudget)) continue;
        if (activeMinBudget > 0 && fNow < activeMinBudget) continue;
        if (isJunkAccessory(x)) continue;
        if (FEMALE_MODE && femBlockedItem(x, activeCat)) continue;
        if (activeCat === "book" && !isBookItem(x)) continue;
        const catOk = activeCat === "figure" && FEMALE_MODE ? (x.cat === "figure" || x.cat === "doll") : kdInCat(x, activeCat);
        if (!catOk) continue;
        // 2026-12-12 4차 QA: '미소녀' 탭을 채울 때 제목에 '미소녀'가 들어간 세일러문이 다시 들어오지 않게.
        if (activeCat === "figure" && activeSub === "미소녀" && /세일러\s*문|sailor\s*moon|美少女戦士/i.test(String(x.title || ""))) continue;
        // 하위 탭이 있으면 그 탭에 맞는 상품만 채웁니다(엉뚱한 상품으로 채우지 않음).
        if (activeSub && activeSub !== "전체") {
          const rel = matchesSub(x, activeCat, activeSub, activeSub3) ||
            String(activeSub).split("/").some(tk => tk && String(x.title || "").includes(tk));
          if (!rel) continue;
        }
        if (activeCat === "card" && (activeSub === "슬리브·용품" || activeSub === "탑로더" || activeSub === "콜렉트북" || activeSub === "슬리브") && !CARD_ACC_OK_RE.test(String(x.title || ""))) continue;
        // 카드 탭에서 일반 과자 웨하스는 카드가 아닙니다.
        if (activeCat === "card" && isWaferSnackNoise(String(x.title || ""))) continue;
        have.add(x.id);
        combined.push(x);
      }
    } catch (eFill) {}
  }
  // 인기순(홈·전체)은 상위 풀을 카테고리별로 골고루 뽑은 뒤 그 안에서만 섞습니다.
  // (낮은가격·높은가격·할인율은 숫자 순서를 그대로 유지)
  if ((sortMode === "default" || sortMode === "pop") && (activeCat === "hot" || activeCat === "all") && !q && combined.length > 2) {
    if (FEMALE_MODE) {
      // 여성 인기순: 상단 20칸을 킬러템(치이카와·산리오·블루록·젤리캣·실바니안·팝마트·가챠)으로 먼저 채움.
      // 실사진이 있고 번역투 직구 잡화가 아닌 상품만 앞에 두고, 이미지 없음·잠화는 맨 뒤로 보냅니다.
      const clean = [], dirty = [];
      combined.forEach(x => {
        const t = String(x.title || "");
        (hasRealImage(x) && !FEM_TRANSLATION_JUNK_RE.test(t) ? clean : dirty).push(x);
      });
      // 1~20위는 수집형 굿즈(인형·마스코트·키링·피규어·가챠·쿠지·레고·미니어처)부터,
      // 그다음 캐릭터 굿즈, 그다음 기타 — 이미지 없음·번역투 잡화는 맨 뒤로.
      const core = [], feat = [], rest = [];
      clean.forEach(x => {
        const t = String(x.title || "");
        if (FEM_CORE_GOODS_RE.test(t)) core.push(x);
        else if (FEM_FEATURED_RE.test(t)) feat.push(x);
        else rest.push(x);
      });
      // 인기 점수는 한 번만 계산합니다(정렬 비교마다 popRank 를 다시 돌리면 여성 홈이 느려집니다).
      const popOfFem = new Map();
      combined.forEach(x => popOfFem.set(x, popRank(x)));
      const byPop = (a, b) => popOfFem.get(b) - popOfFem.get(a);
      core.sort(byPop);
      feat.sort(byPop);
      rest.sort(byPop);
      dirty.sort(byPop);
      combined = core.concat(feat).concat(rest).concat(dirty);
    } else {
      const ranked = homeDiverseTop(combined, POP_SHUFFLE_POOL);
      const head = shuffleHomeTop(ranked.slice(0, POP_SHUFFLE_POOL));
      combined = head.concat(ranked.slice(POP_SHUFFLE_POOL));
      // 1~20위에 피규어·포켓몬/원피스 카드 대표 상품이 1~2칸씩 섞이게 미세 조정(2026-12-09).
      try { combined = ensureMaleHomeMix(combined, 20); } catch (eMix) {}
    }
  }
  // ── 홈 상단 고정(Append-Only) ────────────────────────────────
  // 첫 렌더에서 그려진 상단 1~8위는 REST_SEEDS 가 뒤늦게 도착해도 그대로 두고,
  // 새 상품은 아래쪽에만 조용히 덧붙입니다(가격순·할인율에서는 재정렬).
  // ※ 고정할 순서는 제휴 슬롯·상단 규칙까지 적용한 뒤에 잡습니다(아래 kdShapeHomeTop 다음).
  // 스크롤로 더 보는 중에는 이미 보이던 카드 순서를 그대로 두고, 새 상품은 아래에만 붙입니다.
  // (가격·인기 점수가 뒤늦게 갱신되며 카드가 위아래로 튀거나 300장을 다시 그리던 문제 방지)
  try {
    const prevIds = (window.__kdPaint && window.__kdPaint.ids) || null;
    if (prevIds && prevIds.length && (window.scrollY || 0) > 80 && !q && activeCat !== "fav") {
      const ord = new Map();
      prevIds.forEach((id, i) => ord.set(id, i));
      const head = [];
      const tail = [];
      for (const x of combined) (ord.has(x.id) ? head : tail).push(x);
      head.sort((a, b) => ord.get(a.id) - ord.get(b.id));
      combined = head.concat(tail);
    }
  } catch (eOrd) {}
  // 대분류 '전체' 상단은 소분류를 라운드로빈으로 섞습니다(그래픽카드·모니터암 도배 방지 — 2026-12-09).
  // 스크롤을 내린 뒤에 순서를 바꾸면 카드가 튀므로 맨 위에 있을 때만 적용합니다.
  if (!q && (!activeSub || activeSub === "전체") && (!activeSub3 || activeSub3 === "전체") &&
      CAT_DIVERSE_GROUPS[activeCat] && combined.length > 8 &&
      (sortMode === "default" || sortMode === "pop") && (window.scrollY || 0) < 120) {
    try { combined = kdDiverseTopBySub(combined, activeCat, Math.max(12, displayLimit || 20)); } catch (eDiv) {}
  }
  // 여성 모드: 첫 화면 20칸이 치이카와 가챠로만 차지 않게 산리오·실바니안·젤리캣·인형을 섞습니다.
  if (!q && FEMALE_MODE && (activeCat === "all" || activeCat === "hot" || activeCat === "figure") && combined.length > 8 &&
      (sortMode === "default" || sortMode === "pop") && (window.scrollY || 0) < 120) {
    try {
      combined = kdDiverseTopByGroups(combined, FEM_DIVERSE_GROUPS, Math.max(20, displayLimit || 20));
      window.__kdFemDiv = "fig";
    } catch (eDivF) { window.__kdFemDiv = "err"; }
  }
  // 2026-12-10: 판매처 상품 URL이 없는 상품은 실제 상품이 충분할 때만 목록에서 뺍니다.
  try {
    const noS = combined.filter(x => x && x.noSeller);
    if (noS.length && combined.length - noS.length >= 20) combined = combined.filter(x => !x.noSeller);
  } catch (eNS) {}
  filtered = combined;
  // 만화책 탭 인기순: 성인 키덜트 인기작(원피스·주술회전·귀멸의 칼날·진격의 거인·슬램덩크·체인소맨·드래곤볼 등)을
  // 작품별로 한 권씩 돌아가며 상단에 배치합니다. 아동용 게임 코믹스는 위 isBookItem에서 이미 빠집니다(2026-12-10).
  if (!q && activeCat === "book" && (sortMode === "default" || sortMode === "pop")) {
    const hitGroups = new Map(), others = [];
    for (const x of filtered) {
      const t = String((x && x.title) || "");
      if (!BOOK_HIT_RE.test(t)) { others.push(x); continue; }
      const k = kdSeriesKey(x);
      if (!hitGroups.has(k)) hitGroups.set(k, []);
      hitGroups.get(k).push(x);
    }
    if (hitGroups.size) {
      const groups = [...hitGroups.values()].map(g => g.slice(0, 3));
      const head = [];
      for (let round = 0; round < 3; round++) {
        for (const g of groups) if (g[round]) head.push(g[round]);
      }
      const seenHit = new Set(head.map(x => x.id));
      filtered = head.concat(filtered.filter(x => !seenHit.has(x.id)));
    }
  }
  // 만화책 탭: 같은 작품(예: 귀멸의 칼날) 세트가 첫 화면을 독점하지 않게
  // 작품당 최대 3개만 앞에 두고 나머지는 뒤로 보냅니다(목록이 40개 이상일 때만).
  if (!q && activeCat === "book" && filtered.length >= 40) {
    const capCnt = new Map(), headed = [], rest = [];
    for (const x of filtered) {
      const k = kdSeriesKey(x);
      const n = capCnt.get(k) || 0;
      if (n >= 3) { rest.push(x); continue; }
      capCnt.set(k, n + 1); headed.push(x);
    }
    filtered = headed.concat(rest);
  }
  // 2026-12-10 사용자 지시(IMG_5351): 기본 인기순 1~6위는 '검색 →' 폴백 없이,
  // 1·2위 카테고리/캐릭터 규칙과 제휴 슬롯(1~2위 네이버 / 3~4위 쿠팡 / 5~6위 링크프라이스 최소 1개씩)을
  // 함께 지켜 다시 세웁니다.
  // (가격순·할인율순을 직접 누른 경우는 숫자 순서를 해치지 않도록 미적용)
  const homePinOn = !q && (activeCat === "hot" || activeCat === "all") && (sortMode === "default" || sortMode === "pop");
  if (!q && (sortMode === "default" || sortMode === "pop") && activeCat !== "fav") {
    try { filtered = kdShapeHomeTop(filtered, homePinOn); } catch (eShapeTop) {}
  }
  // 2026-12-12 4차 QA: 중복 제거·상단 재정렬로 PC 부품이 1~10위에 다시 끼어드는 경우를 한 번 더 정리합니다.
  if (!q && (sortMode === "default" || sortMode === "pop") && !FEMALE_MODE && (activeCat === "hot" || activeCat === "all")) {
    filtered = kdDemotePcParts(filtered, 10);
  }
  // ── 홈 상단 고정(Append-Only) ────────────────────────────────
  // 위 규칙까지 적용한 '최종 1~8위'를 기준으로 고정합니다(첫 로드 페인트 경합으로 옛 순서가 남지 않게).
  // REST_SEEDS 가 뒤늦게 도착해도 상단은 흔들리지 않고 새 상품은 아래에만 덧붙습니다.
  if (!homePinOn) {
    kdHomePin = { key: "", ids: [] };
  } else if (kdHomePin.key !== "home") {
    // 판매처·제휴 정보가 도착하기 전(SEEDS 단계)의 얇은 목록을 그대로 고정하면 LIVE_ITEMS 도착 시 ID가 빠져
    // 1~6위 규칙이 무너집니다. LIVE_ITEMS가 도착하고 규칙을 다 지킨 1~6위가 만들어졌을 때만 고정합니다.
    if (LIVE_ITEMS.length > 0 && filtered.length >= 20 && kdTopBandPinnable(filtered, true)) {
      kdHomePin.key = "home";
      kdHomePin.ids = filtered.slice(0, 8).map(x => x.id);
    }
  } else if (kdHomePin.ids.length) {
    const byId = new Map(filtered.map(x => [x.id, x]));
    const head = kdHomePin.ids.map(id => byId.get(id)).filter(Boolean);
    if (head.length) {
      const hs = new Set(head.map(x => x.id));
      filtered = head.concat(filtered.filter(x => !hs.has(x.id)));
      // 고정된 1~6위 중 빠진 ID가 있거나 규칙(3~4위 레고, 카테고리 중복 금지, 검색 폴백 없음)이 깨졌으면
      // 규칙으로 다시 세우고, 그 순서를 새 고정 순서로 삼습니다.
      let needRepin = head.length < Math.min(6, kdHomePin.ids.length) || !kdTopBandPinnable(filtered, true);
      if (!needRepin) {
        for (let hi = 0; hi < Math.min(6, filtered.length); hi++) {
          const it = filtered[hi];
          if (it && (it.noSeller || kdSearchOnlyItem(it))) { needRepin = true; break; }
        }
      }
      if (needRepin) {
        filtered = kdShapeHomeTop(filtered, homePinOn);
        kdHomePin.ids = filtered.slice(0, 8).map(x => x.id);
      }
    }
  }
  try { window.__kdFilteredCache = { key: kdFCacheKey, list: filtered, hot: hotCnt }; } catch (eC) {}
  }
  window._lastBaseCount = filtered.length;
  window._lastHotCount = hotCnt;
  // 2027-01-01: 매일 자동 회전 '최저가 인기순' 상위 10선 (data/popular_rotation.json) — 홈 최저가 탭 인기순 상단.
  // 오늘의 핫딜과 중복 0 · 검증된 제휴 상품만 · 남/여 각 10선. 로테이션 파일이 없으면 기존 동작 그대로.
  if (!q && !usedMode && !window.__kdMapMode && !window.__kdCalMode && (activeCat === "hot" || activeCat === "all") && (sortMode === "default" || sortMode === "pop") && (!activeSub || activeSub === "전체") && (!activeSub3 || activeSub3 === "전체")) {
    try { filtered = kdApplyPopularRotation(filtered); } catch (ePopRot) {}
  }
  // 검색어가 제휴 matchKeywords와 정확히 맞으면 목록 위에 '제휴 최저가'를 띄웁니다.
  try { window.__kdFiltered = filtered; if (activeCat !== "fav") kdRenderAffStrip(q); } catch (eAS) {}
  const metaEl = document.getElementById("listMetaText");
  if (metaEl) metaEl.innerHTML = `총 <strong>${filtered.length}</strong>개${activeCat !== "hot" && activeSub !== "전체" && filtered.length > 0 && filtered.length < 8 ? `<span style="color:var(--muted)"> · 이 카테고리는 가격비교 등록 상품이 적어요</span>` : ""}`;

  const bBtn = document.getElementById("budgetOpenBtn");
  if (activeMinBudget || activeMaxBudget) {
    const fShort = n => n >= 10000 ? (n % 10000 === 0 ? (n / 10000) + "만" : (n / 10000).toFixed(1) + "만") : n.toLocaleString();
    const label = activeMinBudget && activeMaxBudget
      ? `${fShort(activeMinBudget)}~${fShort(activeMaxBudget)}`
      : activeMinBudget
      ? `${fShort(activeMinBudget)}↑`
      : `${fShort(activeMaxBudget)}↓`;
    bBtn.innerHTML = `${icon("wallet", 13)}<span>${label}</span>${icon("chevron", 12)}`;
    bBtn.classList.add("active");
  } else {
    bBtn.innerHTML = `${icon("wallet", 13)}<span>예산</span>${icon("chevron", 12)}`;
    bBtn.classList.remove("active");
  }

  // 탭·소분류가 바뀌면 4초 동안은 빈 화면 대신 스켈레톤을 유지합니다(시드 응답 전 0건 깜박임 방지).
  const kdViewSig = `${activeCat}|${activeSub}|${activeSub3}|${q}`;
  if (window.__kdViewSig !== kdViewSig) { window.__kdViewSig = kdViewSig; window.__kdViewAt = Date.now(); }
  const kdInGrace = Date.now() - (window.__kdViewAt || 0) < 4000;
  const visibleItems = filtered.slice(0, displayLimit);
  // 보기 전환 직후: 데이터가 6장 미만이면 스켈레톤만 보여 주다가, 첫 묶음이 오면 교체합니다.
  const holdView = !!kdLoadKey && kdLoadKey === kdViewKeyNow() && Date.now() < kdLoadUntil && !usedMode && activeCat !== "fav";
  // 응답이 15초 넘게 안 오는 요청은 '불러오는 중'으로 치지 않습니다(스켈레톤에 멈추는 문제 방지).
  const kdPendingFresh = KD_PENDING > 0 && Date.now() - (window.__kdPendingSince || Date.now()) < 15000;
  const skelOnly = holdView && visibleItems.length < 6;
  if (skelOnly && metaEl) metaEl.innerHTML = '상품을 불러오는 중…';
  // 할인율·검색 화면에서는 실제 판매처 중앙값을 받아 할인율 기준을 바로잡습니다.
  // 화면(카테고리·정렬·검색어)마다 확인 예산을 따로 둡니다. 예전에는 인기순과 할인율이
  // 'home' 예산을 같이 써서, 할인율 탭을 열 때는 예산이 이미 바닥나 있어
  // 상단 후보의 중앙값 보정이 전혀 돌지 않았습니다.
  if (activeCat !== "fav" && (q || sortMode === "hot" || activeCat === "hot" || activeCat === "all")) {
    const refScope = q ? `q:${normQuery(q)}:${sortMode}` : `${activeCat}:${sortMode}`;
    primeRefs(visibleItems, refScope, q ? 8 : (sortMode === "hot" ? 48 : 24));
  }
  const moreWrapEl = document.getElementById("liveMoreWrap");
  if (moreWrapEl) {
    const liveListTab = !window.__kdMapMode && !window.__kdCalMode && activeCat !== "fav";
    moreWrapEl.style.display = liveListTab && (filtered.length > displayLimit || LIVE_ITEMS.length > 0) ? "block" : "none";
  }
  kdSyncListChrome();
  // 목록 7번째·14번째·21번째… 카드 뒤에 인피드 AD 1칸씩 (스크롤 끝까지 계속, 상품은 렌더마다 랜덤)
  // 이미 그려 둔 앞부분이 그대로면 새로 붙은 뒷부분만 덧붙입니다(전체 innerHTML 재생성 → 깜빡임·끊김 방지).
  let cardParts = [];
  let adCount = 0;
  let splitAt = -1;
  const idsNow = visibleItems.map(x => x.id);
  // 앞쪽 카드가 그대로인지만 따로 봅니다(가격 합계는 카드 수에 따라 달라지므로 prefix 판정에서 제외).
  const paintHead = [activeCat, activeSub, activeSub3, sortMode, q, usedMode ? 1 : 0,
    compareIds.join(","), countLocal("kd_fav_")].join("|");
  const paintKey = [paintHead, visibleItems.reduce((s, x) => s + (Number(x.now) || 0), 0)].join("|");
  const prevPaint = window.__kdPaint || null;
  // 2026-12-10: 화면에 스켈레톤이남아 있는데 '이미 그렸다'고 판단해 건너뛰면 목록이 스켈레톤에
  // 멈춘 채로 남습니다. DOM에 스켈레톤 카드가 보이면 반드시 다시 그립니다.
  const domHasSkel = !skelOnly && !!list.querySelector(".skel-card");
  const sameSet = !!prevPaint && prevPaint.key === paintKey && !domHasSkel;
  const sameHead = !!prevPaint && (!prevPaint.head || prevPaint.head === paintHead);
  // 낮은가격·높은가격은 새 상품·바뀐 가격이 앞쪽에 끼어들 수 있어, 뒤에 덧붙이지 않고 항상 전체를 다시 정렬해 그립니다.
  // 그 외 정렬에서는 앞쪽 카드가 그대로면 새로 붙는 뒷부분만 그립니다(이미 보던 카드·사진 깜빡임 없음).
  // 앞선 그리기가 카드를 하나도 못 그렸다면(스켈레톤만 있던 상태) '앞부분 그대로'가 아닙니다.
  // 그 상태에서 뒤에만 덧붙이면 스켈레톤이 상품 카드 위에 그대로 남아 목록이 멈춘 것처럼 보입니다(2026-12-08 여성 모드 새로고침).
  const isPrefix = sameHead && sortMode !== "low" && sortMode !== "high" && !!prevPaint && prevPaint.ids.length > 0 && prevPaint.ids.length < idsNow.length &&
    prevPaint.ids.every((id, i) => idsNow[i] === id);
  const sameIds = !!prevPaint && prevPaint.ids.length === idsNow.length && prevPaint.ids.every((id, i) => idsNow[i] === id);
  // 2026-12-12 2차 QA: '이미 그린 목록'이라고 판단해 건너뛰기 전에, 화면에 카드가 실제로 있는지 봅니다.
  // 검색 중 목록이 잠깐 비었다가 다시 채워질 때 빈 안내문만 남고 카드가 안 뜨던 문제(42143 등).
  const domHasCards = !!list.querySelector(":scope > .prod-card, .prod-card");
  if (!skelOnly && sameHead && sameIds && !sameSet && !domHasSkel && (idsNow.length === 0 || domHasCards)) {
    try { kdPatchCardPrices(visibleItems); } catch (ePP) {}
    window.__kdPaint = { key: paintKey, head: paintHead, ids: idsNow };
  } else if (skelOnly) {
    cardParts = [skeletonCards(8, kdLoadingNote())];
    adCount = 0;
    splitAt = -1;
  // 정렬(낮은가격·높은가격·할인율) 중에는 인피드 광고를 끼워 넣지 않습니다 — 광고가 가격·할인율 순서를 깨뜨렸습니다(2026-12-22 QA).
  } else if (activeCat !== "fav" && visibleItems.length >= 8 && sortMode !== "low" && sortMode !== "high" && sortMode !== "hot") {
    const adEvery = 7;
    const plan = new Set();
    for (let pos = adEvery; pos <= visibleItems.length; pos += adEvery) plan.add(pos);
    if (!plan.size) plan.add(visibleItems.length);
    // 앞쪽 카드가 그대로면(무한 스크롤로 뒤에 20개가 붙는 경우) 새로 붙는 부분만 만듭니다.
    const fromIdx = isPrefix ? prevPaint.ids.length : 0;
    const tail = fromIdx ? visibleItems.slice(fromIdx) : visibleItems;
    const slotCount = Array.from(plan).filter(p => p > fromIdx).length;
    // 대분류·소분류·3차 소분류에 맞는 제휴 AD를 우선 채우고, 모자라면 연관 카테고리 → 목록의 다른 상품 순으로 보충합니다.
    // 목록에 이미 보이는 상품(제목·id)은 광고 카드로 다시 쓰지 않습니다 — 같은 상품 3연속 노출 방지.
    const ads = adCardsFor(filtered, Math.max(1, slotCount), filtered);
    if (isPrefix) splitAt = 0;
    tail.forEach((it, j) => {
      const idx = fromIdx + j;
      cardParts.push(cardHtml(it, idx));
      if (plan.has(idx + 1) && adCount < ads.length) {
        cardParts.push(adCardHtml(ads[adCount]));
        adCount += 1;
      }
    });
  } else {
    cardParts = visibleItems.map((it, idx) => cardHtml(it, idx));
  }
  if (!skelOnly && !cardParts.length && (liveBusy || kdPendingFresh) && activeCat !== "fav") {
    cardParts = [skeletonCards(8, kdLoadingNote())];
    kdArmSkeletonRelease(kdViewSig);
  }
  // 응답을 기다리는 중(또는 탭 전환 직후 4초)에는 "상품이 없습니다" 대신 스켈레톤을 유지합니다.
  if (!skelOnly && !cardParts.length && kdInGrace && activeCat !== "fav" && !q) {
    cardParts = [skeletonCards(8, kdLoadingNote())];
    kdArmSkeletonRelease(kdViewSig);
  }
  if (!skelOnly && sameSet && sameIds && idsNow.length > 0 && domHasCards && prevPaint.ids.length === idsNow.length && splitAt < 0) {
    // 내용·필터·순서가 그대로면 다시 그리지 않습니다(같은 목록을 반복해서 갈아엎지 않음).
    // ※ 순서만 바뀌었을 때(제휴 슬롯 보정 등)는 아래에서 다시 그립니다 — 2026-12-10.
    // 단, 0건(빈 화면)일 때는 스켈레톤 → 안내문 교체를 위해 항상 다시 그립니다.
  } else if (!skelOnly && sameSet && (window.scrollY || 0) > 120 && !window.__kdPaintBusy) {
    // 사용자가 이미 스크롤을 내린 상태에서 늦게 도착한 상품은 화면 위쪽 순서를 건드리지 않고
    // 아래쪽에만 덧붙입니다(보던 카드가 갑자기 바뀌지 않게).
    const prevIds = new Set(prevPaint ? prevPaint.ids : []);
    const newParts = [];
    visibleItems.forEach((it, idx) => { if (!prevIds.has(it.id)) newParts.push(cardHtml(it, idx)); });
    if (newParts.length) {
      // 한 번에 붙입니다(프레임 분할 중 다른 렌더가 끼어들어 카드가 사라지는 문제 방지).
      try {
        list.querySelectorAll(":scope > .empty-box").forEach(el => el.remove());
        const start = list.children.length;
        const tmp = document.createElement("div");
        tmp.innerHTML = newParts.join("");
        const frag = document.createDocumentFragment();
        while (tmp.firstChild) frag.appendChild(tmp.firstChild);
        list.appendChild(frag);
        kdMarkAppended(list, start);
        kdImgSweep(list);
      } catch (eAp) {}
    }
    window.__kdPaint = { key: paintKey, head: paintHead, ids: idsNow };
  } else if (!skelOnly && isPrefix && splitAt >= 0 && !window.__kdPaintBusy) {
    kdListAppend(list, cardParts.slice(splitAt));
    window.__kdPaint = { key: paintKey, head: paintHead, ids: idsNow };
  } else {
    kdPaintList(list, cardParts, `<div class="empty-box">${
    activeCat === "fav"
      ? "아직 찜한 상품이 없습니다.<br/>카드 오른쪽 <b>하트</b>를 눌러 담아 주세요."
      : q
      ? (window.__kdTransientQuery === String(q || "").trim()
        ? `<b>${esc(String(q || "").trim())}</b> 검색이 잠시 지연됐어요.<br/>잠시 후 다시 검색해 주세요.${kdAffZeroHtml((qEl ? qEl.value : "").trim())}`
        : `‘<b>${esc((qEl ? qEl.value : "").trim())}</b>’ 이건 아직 숨어 있나 봐요 👀<br/>제보해 주면 찾아 놓을게요! <button type="button" onclick="openReqModal()" style="margin-top:8px;padding:7px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--text);font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer;">10초 제보하기 →</button>${kdAffZeroHtml((qEl ? qEl.value : "").trim())}`)
      : !LIVE_ITEMS.length && window.__kdLoadFailedAt && Date.now() - window.__kdLoadFailedAt < 180000
      ? "상품을 불러오지 못했어요.<br/>잠시 후 <b>실시간 최저가 새로고침</b>을 눌러 다시 시도해 주세요."
      : activeSub && activeSub !== "전체"
      ? `${activeSub} 상품이 아직 없어요. 다른 하위 카테고리를 눌러 보세요.`
      : "해당 카테고리에 등록된 상품이 아직 없습니다."
  }</div>`);
    window.__kdPaint = skelOnly ? null : { key: paintKey, head: paintHead, ids: idsNow };
  }
  // 캐시된 썸네일은 onload 가 이미 지나가 있을 수 있어 바로 한 번 훑어 줍니다(즉시 표시).
  kdImgSweep(list);
  // 1~6위 카드에 '검색 →' 폴백이 남았으면 한 번 더 그려 실판매처 상품으로 채웁니다(최대 2회).
  // (판매처 조회 대기 중인 카드는 조회가 끝날 때 kdTopHeadRefreshIfNeeded가 다시 그리고,
  //  이미 판매처가 없거나 제휴 매칭이 도중에 풀린 상품만 여기서 바로잡습니다 — 2026-12-10)
  try {
    if (!q && (sortMode === "default" || sortMode === "pop") && activeCat !== "fav" && !skelOnly) {
      const head6 = [...list.querySelectorAll(":scope > .prod-card")].slice(0, 6);
      const bad = head6.find(c => {
        const a = c.querySelector(".card-go");
        return a && String(a.textContent || "").trim() === "검색";
      });
      if (bad) {
        const badId = String(bad.getAttribute("data-item-id") || "");
        const badIt = (filtered || []).find(x => x && String(x.id) === badId);
        const pending = !!badIt && !badIt.noSeller && !(Array.isArray(badIt.malls) && badIt.malls.length) &&
          !(typeof kdSellerTried === "object" && kdSellerTried[badIt.id]);
        const fixKey = `${activeCat}|${activeSub}|${activeSub3}|${sortMode}`;
        if (!pending) {
          if (!window.__kdTopFix || window.__kdTopFix.key !== fixKey) window.__kdTopFix = { key: fixKey, id: "", n: 0, total: 0 };
          const fx = window.__kdTopFix;
          if (fx.id !== badId) { fx.id = badId; fx.n = 0; }
          if (fx.n < 2 && fx.total < 8) {
            fx.n += 1; fx.total += 1;
            kdSearchOnlyReset();
            setTimeout(() => kdTopHeadRefreshIfNeeded({ id: badId }), 700);
          }
        }
      }
    }
  } catch (eTopFix) {}
  // 검색 중에는 사진이 안 뜨는 카드도 숨기지 않습니다(아이콘 타일로 표시).
  if (q) {
    try { list.querySelectorAll(".prod-card.kd-noimg-card").forEach(el => el.classList.remove("kd-noimg-card")); } catch (eNI) {}
  }
  // 다음에 누를 탭·소분류에서도 사진이 바로 뜨도록 상위 10장 썸네일을 미리 받아 둡니다.
  if (!skelOnly) kdPrefetchThumbs(visibleItems, 10);
  // 판매처 URL이 없는 실시간 상품은 접수받은 판매처 목록으로 바꿔 둡니다(카드 CTA·가격 포함).
  if (!skelOnly) kdPrefetchSellerMalls(visibleItems, 10);
  if (!skelOnly) { try { kdReconcileAffCards(visibleItems, 8); } catch (eAffRec) {} }
  if (!skelOnly && !filtered.length && !liveBusy && KD_PENDING === 0 && activeCat !== "fav" && activeCat !== "hot" && activeCat !== "all" && !q && window.kdReportEmpty) {
    try { window.kdReportEmpty(activeCat, activeSub); } catch (eEmp) {}
  }
  if (ADSENSE.enabled && ADSENSE.infeedSlot) {
    for (let i = 0; i < Math.max(1, adCount); i++) {
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    }
  }
  const viewKey = `${activeCat}|${activeSub}|${activeSub3}|${sortMode}`;
  const wasSkel = !!window._kdSkelShown;
  window._kdSkelShown = skelOnly;
  if (window._viewKey !== viewKey || (wasSkel && !skelOnly)) {
    window._viewKey = viewKey;
    list.classList.remove("view-enter");
    void list.offsetWidth;
    list.classList.add("view-enter");
  }

  renderCartUI();
  renderCmpBtn();
  renderNavBadges();
  renderAlertBadge();
  try { renderFavTracker(); } catch (eFT2) {}
  try { if (window.kdApplyFavCartPane) window.kdApplyFavCartPane(); } catch (eFCP) {}
  const favCountEl = document.getElementById("favCount");
  if (favCountEl) favCountEl.textContent = countLocal("kd_fav_");
  // 가격순 목록은 나중에 도착한 상품·바뀜 가격 때문에 순서가 어깋날 수 있어
  // 화면에 실제로 적힌 가격 기준으로 몇 번 더 맞춥니다(실시간 상품이 들어오는 동안).
  // 안전망: 전환 직후 카드·스켈레톤이 모두 없으면(응답 경합) 한 번 더 그립니다.
  try {
    if (!skelOnly && !list.querySelector(".prod-card") && !list.querySelector(".skel-card") && !list.querySelector(".empty-box") && !liveBusy) {
      if (window.__kdEnsureKey !== paintKey) {
        window.__kdEnsureKey = paintKey;
        setTimeout(function () {
          try { if (window.__kdEnsureKey === paintKey) { window.__kdEnsureKey = ""; render(); } } catch (eEns) {}
        }, 1200);
      }
    }
  } catch (eEns2) {}
  // 탭 재진입 빠른 길(2026-12-12): 이 화면이 실제로 그려졌는지 기록합니다.
  // goHomeTab/goUsedTab이 같은 화면을 다시 누를 때 무거운 재렌더를 건너뛰는 데 씁니다.
  try {
    window.__kdHomeReady = !usedMode && !window.__kdMapMode && !window.__kdCalMode &&
      activeCat !== "fav" && !skelOnly && !!(window.__kdPaint && window.__kdPaint.ids && window.__kdPaint.ids.length);
  } catch (eHR) {}
  setTimeout(kdResortDom, 360);
  setTimeout(kdResortDom, 1100);
  setTimeout(kdResortDom, 2000);
  // 첫 화면이 그려진 뒤 유휴 시간에 다음 페이지를 미리 받아 "상품 더 보기"를 즉시 붙입니다.
  if (!q && !skelOnly && !usedMode && activeCat !== "fav" && (visibleItems.length >= 8 || LIVE_ITEMS.length >= 8)) kdSchedulePrefetchMore(800);
  setTimeout(() => { try { kdImgSweep(list); } catch (eSw) {} }, 320);
}

// 낮은가격·높은가격순일 때, 화면에 찍힌 가격 기준으로 카드 위치를 맞춤니다(광고 카드는 제자리).
function kdResortDom() {
  const sortEl = document.getElementById("sort");
  const sm = sortEl ? sortEl.value : "";
  if (sm !== "low" && sm !== "high") return;
  const list = document.getElementById("list");
  if (!list) return;
  const cards = Array.from(list.children).filter(el => el.classList && el.classList.contains("prod-card"));
  if (cards.length < 2) return;
  const priceOf = el => {
    const n = el.querySelector(".card-price .now");
    return n ? (Number(String(n.textContent).replace(/[^0-9]/g, "")) || 0) : 0;
  };
  const want = cards.slice().sort((a, b) => sm === "low" ? priceOf(a) - priceOf(b) : priceOf(b) - priceOf(a));
  if (want.every((el, i) => el === cards[i])) return;
  // 광고 칸은 제자리에 두고, 상품 칸만 가격순으로 갈아 끼웁니다.
  let k = 0;
  const frag = document.createDocumentFragment();
  Array.from(list.children).forEach(node => {
    const isProd = node.classList && node.classList.contains("prod-card");
    frag.appendChild(isProd ? want[k++] : node);
  });
  list.appendChild(frag);
}

function syncDetailActionBtns(id) {
  const c = document.getElementById("dCmpBtn");
  const k = document.getElementById("dCartBtn");
  if (c) {
    const on = compareIds.includes(id);
    c.className = "btn" + (on ? " on-cmp" : "");
    c.innerHTML = on ? icon("check", 14) + "<span>비교함 담김</span>" : icon("scale", 14) + "<span>비교함 담기</span>";
  }
  if (k) {
    const on = isInCart(id);
    k.className = "btn" + (on ? " btn-cart in" : "");
    k.innerHTML = on ? icon("check", 14) + "<span>장바구니 담김</span>" : icon("cart", 14) + "<span>장바구니</span>";
  }
  const favBtn = document.querySelector('.card-fav[data-fav-id="' + String(id).replace(/"/g, "") + '"]');
  if (favBtn) {
    const on = isFaved(id);
    favBtn.classList.toggle("on", on);
    favBtn.innerHTML = on ? icon("heart", 18, "fill") : icon("heart", 18);
  }
}

window.toggleFav = function(id) {
  const key = "kd_fav_" + id;
  const isAdding = localStorage.getItem(key) !== "1";
  if (isAdding) {
    const it = findItem(id);
    if (it) rememberItem(it);
    // 찜한 순간의 최저가를 함께 기록해 두어 나중에 변동을 알려 줍니다.
    try { if (typeof kdRememberFavPrice === "function") kdRememberFavPrice(id, it ? Number(it.now) : 0); } catch (e) {}
    localStorage.setItem(key, "1");
    showToast("찜 목록에 저장했습니다");
  } else {
    localStorage.removeItem(key);
    try { localStorage.removeItem("kd_favinfo_" + id); } catch (e) {}
    showToast("찜 목록에서 삭제했습니다");
  }
  if (window.sbSyncFav) window.sbSyncFav(id, isAdding);
  render();
  syncDetailActionBtns(id);
  const favBtn = document.querySelector('.card-fav[data-fav-id="' + String(id).replace(/"/g, "") + '"]');
  if (favBtn) {
    favBtn.classList.remove("pop");
    void favBtn.offsetWidth;
    favBtn.classList.add("pop");
    setTimeout(() => favBtn.classList.remove("pop"), 380);
  }
};

window.toggleCart = function(id) {
  const key = "kd_cart_" + id;
  if (localStorage.getItem(key) === "1") {
    localStorage.removeItem(key);
    showToast("장바구니에서 삭제했습니다");
  } else {
    const it = findItem(id);
    if (it) rememberItem(it);
    localStorage.setItem(key, "1");
    showToast("장바구니에 담았습니다");
  }
  render();
  syncDetailActionBtns(id);
  // 장바구니 목록을 보고 있는 중에 담기·삭제해도 바로 바뀌게(2026-12-11 통합 뷰).
  try { const cp = document.getElementById("cartPane"); if (cp && !cp.hidden) renderCartUI(); } catch (eCart) {}
};

function makeTargetBox(it) {
  const targetVal = localStorage.getItem("kd_target_" + it.id) || "";
  const tNum = Number(targetVal);
  const hitTarget = tNum > 0 && it.now <= tNum;
  const p5 = Math.round(it.now * 0.95 / 100) * 100;
  const p10 = Math.round(it.now * 0.90 / 100) * 100;
  const p15 = Math.round(it.now * 0.85 / 100) * 100;

  let diffHtml = `<div class="target-diff">가격을 입력하거나 할인율을 선택하면 목표가로 저장됩니다</div>`;
  if (tNum > 0) {
    if (hitTarget) {
      const under = tNum - it.now;
      diffHtml = `<div class="target-diff ok">${under > 0 ? `목표가보다 ${fmt(under)} 더 저렴해졌습니다.` : `목표가에 도달했습니다.`}</div>`;
    } else {
      const gap = it.now - tNum;
      const gapPct = Math.round((gap / it.now) * 100);
      diffHtml = `<div class="target-diff wait">현재가보다 ${fmt(gap)} (-${gapPct}%) 더 내려가면 도달</div>`;
    }
  }

  return `
    <div class="target-box ${hitTarget ? 'hit' : (tNum > 0 ? 'active' : '')}">
      <div class="target-top">
        <span class="target-lbl ${hitTarget ? 'ok' : ''}">${icon(hitTarget ? "check" : "bell", 13)}<span>${hitTarget ? '목표가 이하 도달' : (tNum > 0 ? '목표가 설정됨' : '목표가 알림')}</span></span>
        <div class="target-input-wrap">
          <input id="tInput_${it.id}" class="target-input" type="text" inputmode="numeric" autocomplete="off" placeholder="${fmt(p10).replace("원", "")}" value="${tNum > 0 ? fmt(tNum).replace("원", "") : ""}" oninput="kdFormatTargetInput(this)" />
          <span class="target-unit">원</span>
          <button class="target-chip" type="button" style="background:var(--accent);color:var(--cta-text);border-color:var(--accent);padding:5px 10px;" onclick="applyTargetInput('${it.id}')">목표가 설정</button>
        </div>
      </div>
      ${diffHtml}
      <div class="target-chips">
        <button class="target-chip" type="button" data-tp="5" onclick="fillTargetInput('${it.id}', ${p5})">-5% (${fmt(p5)})</button>
        <button class="target-chip" type="button" data-tp="10" onclick="fillTargetInput('${it.id}', ${p10})">-10% (${fmt(p10)})</button>
        <button class="target-chip" type="button" data-tp="15" onclick="fillTargetInput('${it.id}', ${p15})">-15% (${fmt(p15)})</button>
        ${tNum > 0 ? `<button class="target-chip clear" type="button" onclick="setTarget('${it.id}', '');openDetail('${it.id}')">해제</button>` : ''}
      </div>
      <div class="target-notice">
        ${icon("bell", 13)}
        <span>목표가 이하로 내려가면 이 기기의 <em>알림함</em>에서 알려 드려요. <em>푸시 알림은 앱 출시 때</em> 함께 열어요.</span>
      </div>
    </div>
  `;
}

window.fillTargetInput = function(id, val) {
  const el = document.getElementById("tInput_" + id);
  if (el) { el.value = Number(val) > 0 ? Number(val).toLocaleString("ko-KR") : ""; el.focus(); }
};

// 목표가 입력란: 숫자만 남기고 천 단위 쉼표를 붙여 보여 줍니다(잘린 '2051700' 대신 '2,051,700').
window.kdFormatTargetInput = function(el) {
  if (!el) return;
  const digits = String(el.value || "").replace(/[^0-9]/g, "").slice(0, 12);
  el.value = digits ? Number(digits).toLocaleString("ko-KR") : "";
};

// 상세를 연 뒤 실시간 최저가가 갱신되면 목표가 -5/-10/-15% 버튼 금액도 새 가격 기준으로 다시 씁니다.
// (직전 가격 기준 금액이 그대로 남아 있던 문제 — 2026-12-12 QA)
function refreshTargetChips(it) {
  const box = document.querySelector("#detailBody .target-box");
  if (!box || !it) return;
  const now = Number(it.now) || 0;
  if (!now) return;
  const rates = { 5: 0.95, 10: 0.90, 15: 0.85 };
  const sid = String(it.id).replace(/'/g, "");
  box.querySelectorAll(".target-chip[data-tp]").forEach(btn => {
    const r = Number(btn.getAttribute("data-tp"));
    if (!rates[r]) return;
    const v = Math.round(now * rates[r] / 100) * 100;
    btn.textContent = "-" + r + "% (" + fmt(v) + ")";
    btn.setAttribute("onclick", "fillTargetInput('" + sid + "', " + v + ")");
  });
  const inp = box.querySelector(".target-input");
  if (inp) inp.placeholder = (Math.round(now * 0.9 / 100) * 100).toLocaleString("ko-KR");
}
window.applyTargetInput = function(id) {
  const el = document.getElementById("tInput_" + id);
  if (!el) return;
  const v = String(el.value || el.placeholder || "").replace(/[^0-9]/g, "");
  if (!v) return;
  setTarget(id, v);
  openDetail(id);
};

// 현재가: 몰 목록의 '배송비 포함 실구매가'를 우선 쓰고, 카드에 보이는 값과 다르면 카드 값을 따른다.
function currentTotalOf(it) {
  if (!it) return 0;
  const now = Number(it.now) || 0;
  const info = mallPriceInfo(it);
  if (info && info.bestTotal > 0) {
    if (!now) return info.bestTotal;
    if (info.bestTotal <= now * 1.2 && info.bestTotal >= now * 0.8) return info.bestTotal;
  }
  return now;
}

function alertEntries() {
  const entries = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith("kd_target_")) continue;
    const id = k.slice(10);
    const val = Number(localStorage.getItem(k) || 0);
    if (!val) continue;
    const it = findItem(id);
    const now = currentTotalOf(it);
    entries.push({ id, val, it, now, hit: !!it && now > 0 && now <= val });
  }
  // 도달한 항목을 위로, 그다음 목표가에 가까운 순서
  entries.sort((a, b) => (b.hit - a.hit) || ((a.now - a.val) - (b.now - b.val)));
  return entries;
}

function renderAlertBadge() {
  const entries = alertEntries();
  const hits = entries.filter(e => e.hit).length;
  const btn = document.getElementById("alertHeadBtn");
  if (btn) {
    btn.innerHTML = `${icon("bell", 17)}<span class="cmp-num" id="alertCount">${hits}</span>`;
    btn.classList.toggle("on", hits > 0);
    btn.setAttribute("aria-label", hits > 0 ? `목표가에 도달한 상품 ${hits}개` : "내 목표가 알림함");
    btn.title = entries.length ? `목표가 알림 ${entries.length}개 · 도달 ${hits}개` : "내 목표가 알림함";
  }
  return entries;
}

function alertRowHtml({ id, val, it, now, hit }) {
  if (!it) {
    return `
      <div class="alert-row">
        <div class="alert-main">
          <div class="alert-text">
            <div class="alert-title">상품 #${esc(id)}</div>
            <div class="alert-line"><span class="gap">목표</span><b>${fmt(val)}</b></div>
          </div>
        </div>
        <div class="alert-acts">
          <button class="alert-rm2" type="button" onclick="setTarget('${jsq(id)}', '')">해제</button>
        </div>
      </div>`;
  }
  const buy = dropBuyTarget(it);
  const mall = buy.naver ? "네이버" : (buy.mall || "최저가");
  const hasGo = /^https?:/i.test(buy.url || "");
  const fillPct = val > 0 ? Math.min(100, Math.round((val / Math.max(now, 1)) * 100)) : 0;
  const line = hit
    ? `<div class="alert-line"><span class="gap">현재</span><b class="now">${fmt(now)}</b><span class="gap">· 목표</span><b>${fmt(val)}</b></div>`
    : `<div class="alert-line"><span class="gap">현재</span><b class="now">${fmt(now)}</b><span class="gap">· 목표</span><b>${fmt(val)}</b><span class="gap">· ${fmt(Math.max(0, now - val))} 남음</span></div>`;
  return `
    <div class="alert-row${hit ? " hit" : ""}" data-item-id="${esc(id)}" data-fill="${fillPct}">
      <div class="alert-main" onclick="document.getElementById('alertModal').classList.remove('open');openDetail('${jsq(id)}')">
        <div class="alert-text">
          <div class="alert-title">${esc(it.title)}</div>
          ${line}
        </div>
        ${hit ? `<span class="alert-hit-chip">도달</span>` : ""}
      </div>
      <div class="alert-acts">
        ${hasGo ? `<a class="alert-buy${hit ? " hot" : ""}" href="${esc(safeUrl(buy.url))}" target="_blank" rel="noopener sponsored"
          data-track-product="${esc(it.title)}" data-track-mall="${esc(mall)}" data-cta="alarm_buy"
          onclick="event.stopPropagation();document.getElementById('alertModal').classList.remove('open')">최저가로 바로 사러가기${icon("arrowRight", 14)}</a>` : `<span class="alert-buy" style="opacity:.5;">최저가 링크 확인 중</span>`}
        <button class="alert-rm2" type="button" onclick="event.stopPropagation();setTarget('${jsq(id)}', '')">해제</button>
      </div>
    </div>`;
}

function renderAlertUI() {
  const entries = renderAlertBadge();
  const listEl = document.getElementById("alertList");
  if (!listEl) return;
  if (!entries.length) {
    listEl.innerHTML = `<div style="text-align:center;color:var(--muted);padding:26px 0;font-size:13px;">설정하신 목표가 알림이 없습니다.<br/>상품 상세에서 -5%, -10% 버튼을 눌러 보세요.</div>`;
    return;
  }
  const hits = entries.filter(e => e.hit).length;
  const sum = `<div class="alert-sum"><span>목표가 알림 <b>${entries.length}</b>개</span><span>${hits ? `도달 <b>${hits}</b>개` : "아직 도달 전"}</span></div>`;
  listEl.innerHTML = sum + entries.map(alertRowHtml).join("");
}

window.setTarget = function(id, val) {
  const key = "kd_target_" + id;
  const clean = String(val || "").replace(/[^0-9]/g, "");
  if (clean) {
    const it = findItem(id);
    if (it) rememberItem(it);
    localStorage.setItem(key, clean);
    showToast(`목표가를 ${fmt(Number(clean))}(으)로 설정했습니다`);
    if (window.sbSyncAlert) window.sbSyncAlert(id, Number(clean));
  } else {
    localStorage.removeItem(key);
    showToast("목표가 알림을 해제했습니다");
  }
  render();
  renderAlertUI();
};

window.toggleChart = function(id) {
  openCharts[id] = !openCharts[id];
  render();
};

function setNavActive(nav) {
  var prevNav = "";
  try {
    var a0 = document.querySelector(".nav-btn.active");
    prevNav = a0 ? (a0.dataset.nav || "") : "";
  } catch (eN0) {}
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.nav === nav));
  if (nav && prevNav && nav !== prevNav) {
    window.__kdPendingSlide = { to: nav, from: prevNav };
    requestAnimationFrame(function () {
      var p = window.__kdPendingSlide;
      window.__kdPendingSlide = null;
      try { if (p && window.kdSlide) window.kdSlide(p.to, p.from); } catch (eSlide) {}
    });
  }
  // 하단 탭 활성 필을 새 탭 위치로 미끄러뜨립니다(캐시된 좌표 → 탭 시 레이아웃 읽기 없음).
  try { if (window.kdNavSync) window.kdNavSync(nav); } catch (e) {}
  // 탭 체류시간: 이전 탭에 머문 초를 남기고 새 탭 시계를 켭니다.
  try { if (window.kdTabEnter) window.kdTabEnter(nav); } catch (e) {}
  // 2026-12-31 2라운드: 최저가 탭의 '신품 최저가 | 중고 3사 시세' 세그먼트 표시를 맞춥니다.
  try { if (window.kdSegSync) window.kdSegSync(nav || ""); } catch (e) {}
}

/* ── 하단 탭 리퀴드 글래스 슬라이딩 알약 (토스증권 · #58908 · #58911) ─────
   · 공용 유리 알약(.nav-ind) 하나가 transform만으로 활성 탭을 따라 미끄러집니다.
   · 탭/드래그 중에는 레이아웃을 읽지 않습니다. 좌표·폭은 로드·회전·폰트 로드 때 한 번만 재서 캐시.
   · 하단바 위를 손가락으로 끌면 알약이 손가락 X를 rAF로 따라오고, 놓으면 가까운 탭으로 붙습니다.
   · 이동은 transform(+미세 scaleX)뿐 — 리플로·리페인트 없는 컴포지터 전용입니다. */
(function () {
  var nav = document.getElementById("bottomNav");
  if (!nav) return;
  var ind = nav.querySelector(".nav-ind");
  if (!ind) return;
  var allBtns = Array.prototype.slice.call(nav.querySelectorAll(".nav-btn"));
  var btns = [];         // 화면에 보이는 탭만(도감은 숨김 상태) — measure에서 한 번만 갱신
  var cache = null;      // { tab: pillX }
  var lefts = [];        // 각 탭 왼쪽 좌표(바 기준)
  var widths = [];       // 각 탭 폭
  var pillW = 44, cellW = 48;
  var curX = 0, anim = null, rafPend = 0;
  var reduce = false;
  try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (eR) {}

  function measure() {
    var nr = nav.getBoundingClientRect();
    btns = allBtns.filter(function (b) { return b.getClientRects().length > 0; });
    var originX = nr.left + nav.clientLeft;
    var cs = null;
    try { cs = getComputedStyle(nav); } catch (eC) { cs = null; }
    var padL = cs ? (parseFloat(cs.paddingLeft) || 0) : 0;
    var padR = cs ? (parseFloat(cs.paddingRight) || 0) : 0;
    var innerW = Math.max(0, nr.width - nav.clientLeft * 2 - padL - padR);
    cellW = innerW / Math.max(btns.length, 1);
    pillW = Math.max(32, cellW);
    ind.style.width = pillW.toFixed(1) + "px";
    // 세로 위치·높이는 CSS(top:5px · bottom:5px · height:auto)가 정합니다.
    // 예전처럼 nav 높이로 top/height를 계산하면 iOS 사파리의 안전영역·툴바 변화 때
    // 알약이 바 아래로 삐져나왔습니다(2026-12-12 사용자 제보 IMG_5374).
    var map = {};
    lefts = []; widths = [];
    for (var i = 0; i < btns.length; i++) {
      var r = btns[i].getBoundingClientRect();
      var l = r.left - originX;
      lefts.push(l); widths.push(r.width);
      map[btns[i].dataset.nav] = l + (r.width - pillW) / 2;
    }
    cache = map;
    // 알약을 켤지(끌지)는 move()·firstPaint()가 정합니다 — 하단 탭이 없는 찜 화면에서
    // 측정만으로 알약이 되살아나지 않게 여기서는 opacity를 건드리지 않습니다(2026-12-12).
  }

  function place(x) {
    curX = x;
    // 손가락으로 끌 때(찜 화면에서 하단바를 긁는 경우)도 알약이 보이게 합니다.
    if (ind.style.opacity !== "1") ind.style.opacity = "1";
    ind.style.transform = "translate3d(" + x.toFixed(2) + "px,0,0)";
  }

  function move(name, animate) {
    if (!cache) measure();
    var x = cache && cache[name];
    // 2026-12-12 사용자 제보(IMG_5417): 찜(헤더 ♡)처럼 하단 탭바에 버튼이 없는 화면으로 가면
    // 활성 알약이 이전 탭(지도 등)에 그대로 남았습니다 → 그 화면에서는 알약을 끄고,
    // 하단 탭으로 돌아오면 다시 켭니다.
    if (!ind) return;
    if (x == null) { ind.style.opacity = "0"; return; }
    ind.style.opacity = "1";
    ind.classList.remove("kd-pill-off");
    var from = curX;
    var dist = x - from;
    if (!animate || reduce || Math.abs(dist) < 0.6 ||
        typeof ind.animate !== "function" || nav.classList.contains("kd-nav-drag")) {
      place(x);
      return;
    }
    // 이동 중 살짝 가로로 늘었다 착 감기는 리퀴드 모션(중간 키프레임만 scaleX)
    var stretch = 1 + Math.min(Math.abs(dist), 240) / 240 * 0.11;
    var mid = from + dist * 0.55;
    if (anim) { try { anim.cancel(); } catch (eA) {} anim = null; }
    place(x);
    try {
      anim = ind.animate([
        { transform: "translate3d(" + from.toFixed(2) + "px,0,0)" },
        { offset: 0.45, transform: "translate3d(" + mid.toFixed(2) + "px,0,0) scaleX(" + stretch.toFixed(3) + ")" },
        { transform: "translate3d(" + x.toFixed(2) + "px,0,0)" }
      ], { duration: 300, easing: "cubic-bezier(0.32,1.18,0.45,1)" });
      anim.onfinish = function () {
        anim = null;
        ind.style.transform = "translate3d(" + x.toFixed(2) + "px,0,0)";
      };
    } catch (eW) { anim = null; }
  }
  window.kdNavSync = function (arg) {
    var name = typeof arg === "string" ? arg : activeName();
    if (name) move(name, true);
  };

  function activeName() {
    var a = nav.querySelector(".nav-btn.active");
    return a ? a.dataset.nav : null;
  }

  // 첫 레이아웃·폰트가 잡힌 다음 한 번만 재서 0에서 미끄러져 들어오지 않게 합니다.
  function firstPaint() {
    cache = null;
    measure();
    var n = activeName();
    if (n) {
      ind.classList.remove("kd-pill-off");
      ind.style.opacity = "1";
      place(cache[n] == null ? 0 : cache[n]);
    } else {
      // 하단 탭이 하나도 활성이 아닌 화면(찜) — 글꼴·회전으로 다시 재도 알약을 켜지 않습니다.
      ind.style.opacity = "0";
    }
  }
  requestAnimationFrame(firstPaint);
  try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { requestAnimationFrame(firstPaint); }); } catch (eF) {}
  var rz = 0;
  window.addEventListener("load", function () { requestAnimationFrame(firstPaint); }, { once: true });
  window.addEventListener("resize", function () {
    clearTimeout(rz);
    rz = setTimeout(firstPaint, 160);
  }, { passive: true });
  window.addEventListener("orientationchange", function () { setTimeout(firstPaint, 260); }, { passive: true });

  /* ── 터치 드래그(스크러빙): 손가락 X를 rAF로 따라가고, 놓으면 가까운 탭으로 착 */
  var drag = null, rafDrag = 0, suppressClick = 0, nearIdx = -1;
  function clearNear() {
    if (nearIdx >= 0 && btns[nearIdx]) btns[nearIdx].classList.remove("kd-nav-near");
    nearIdx = -1;
  }
  function setNear(i) {
    if (i === nearIdx) return;
    clearNear();
    if (btns[i]) { btns[i].classList.add("kd-nav-near"); nearIdx = i; }
  }
  function applyDrag() {
    rafDrag = 0;
    if (!drag || !drag.on) return;
    var nrL = drag.navLeft;
    var x = drag.fingerX - nrL - pillW / 2;
    if (x < drag.minX) x = drag.minX;
    if (x > drag.maxX) x = drag.maxX;
    place(x);
    // 손가락 아래(가장 가까운) 탭을 살짝 강조
    var best = 0, bd = 1e9;
    for (var i = 0; i < lefts.length; i++) {
      var c = lefts[i] + widths[i] / 2;
      var d = Math.abs((drag.lastX - drag.navLeft) - c);
      if (d < bd) { bd = d; best = i; }
    }
    setNear(best);
  }
  function onDown(e) {
    if (!e.isPrimary) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!cache) measure();
    drag = {
      id: e.pointerId, sx: e.clientX, sy: e.clientY,
      navLeft: nav.getBoundingClientRect().left + nav.clientLeft,
      lastX: e.clientX, fingerX: e.clientX, on: false,
      minX: lefts.length ? (lefts[0] + (widths[0] - pillW) / 2) : 0,
      maxX: lefts.length ? (lefts[lefts.length - 1] + (widths[widths.length - 1] - pillW) / 2) : 0
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.on) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.15) { onUp(e); return; } // 세로 스크롤은 페이지에 양보
      drag.on = true;
      if (anim) { try { anim.cancel(); } catch (eA2) {} anim = null; }
      ind.style.transition = "none";
      nav.classList.add("kd-nav-drag");
    }
    drag.lastX = drag.fingerX = e.clientX;
    if (!rafDrag) rafDrag = requestAnimationFrame(applyDrag);
  }
  function onUp(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var wasDrag = drag.on, lx = drag.lastX, nL = drag.navLeft;
    var idx = 0, bd = 1e9;
    for (var i = 0; i < lefts.length; i++) {
      var c = lefts[i] + widths[i] / 2;
      var d = Math.abs((lx - nL) - c);
      if (d < bd) { bd = d; idx = i; }
    }
    drag = null;
    if (rafDrag) { cancelAnimationFrame(rafDrag); rafDrag = 0; }
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    clearNear();
    if (!wasDrag) { nav.classList.remove("kd-nav-drag"); ind.style.transition = ""; return; }
    var target = btns[idx];
    if (!target) { nav.classList.remove("kd-nav-drag"); ind.style.transition = ""; return; }
    // 드래그 클래스를 빼기 전에 알약 표시 상태를 먼저 맞춰 깜빡임을 막습니다.
    ind.classList.remove("kd-pill-off");
    nav.classList.remove("kd-nav-drag");
    ind.style.transition = "";
    move(target.dataset.nav, true);   // 알약을 가까운 탭으로 스르륵 스냅
    // 도구처럼 링크로 이동하는 칸은 드래그로 이동시키지 않습니다(스크롤 중 오작동 방지).
    if (target.tagName === "A") {
      try { var actA = activeName(); if (actA) move(actA, false); } catch (eA0) {}
      suppressClick = Date.now();
      return;
    }
    try { target.click(); } catch (eCl) {}   // 해당 탭으로 실제 전환
    // 로그인처럼 모달만 열고 탭이 바뀌지 않는 칸이면 알약을 원래 활성 탭으로 되돌립니다.
    try {
      var act = activeName();
      if (act && act !== target.dataset.nav) move(act, false);
    } catch (eAct) {}
    suppressClick = Date.now();
  }
  nav.addEventListener("pointerdown", onDown, { passive: true });
  // 드래그 직후 브라우저가 보내는 클릭은 한 번 삼킵니다(탭 오작동 방지).
  nav.addEventListener("click", function (e) {
    if (suppressClick && Date.now() - suppressClick < 420) {
      suppressClick = 0;
      e.preventDefault(); e.stopPropagation();
    }
  }, true);
  // 하단바에서는 길게 눌러도 텍스트 선택·콜아웃이 뜨지 않게(드래그 손맛)
  nav.addEventListener("contextmenu", function (e) { if (Date.now() - suppressClick < 420) e.preventDefault(); });

  /* 탭 전환: 이동 방향에 맞춰 새 화면이 좌/우에서 살짝 들어옵니다(#58549).
     · transform·opacity만 써서 컴포지터에서 돌고, 200ms 뒤 클래스를 지웁니다.
     · 화면이 바뀌는 순간 레이아웃을 읽지 않도록 클래스 토글만 하고, 재시작은 rAF로 합니다. */
  var NAV_ORDER = ["home", "used", "map", "gal", "cal", "cart", "me"];
  window.kdNavOrder = NAV_ORDER;
  window.kdNavIndex = function (name) { return NAV_ORDER.indexOf(name); };
  var slideTimer = {};
  window.kdSlide = function (to, from) {
    var a = NAV_ORDER.indexOf(from), b = NAV_ORDER.indexOf(to);
    if (a < 0 || b < 0 || a === b) return;
    var dir = b > a ? 1 : -1;
    var el = document.querySelector(".kdmap.open, .kdcal.open, #kdGal.open");
    if (!el) {
      var cx = document.getElementById("kdCollex");
      if (cx && cx.classList.contains("open")) el = cx;
    }
    if (!el) el = document.querySelector(".dg-app.open, #collex.open");
    if (!el) el = document.getElementById("list");
    if (!el) return;
    var r = "kd-slide-r", l = "kd-slide-l";
    el.classList.remove(r); el.classList.remove(l);
    clearTimeout(slideTimer[el.id || "list"]);
    requestAnimationFrame(function () {
      el.classList.add(dir > 0 ? r : l);
      slideTimer[el.id || "list"] = setTimeout(function () {
        el.classList.remove(r); el.classList.remove(l);
      }, 240);
    });
  };
  // 기존 호출부(탭 클릭) 호환 — 방향 슬라이드는 setNavActive가 rAF로 넘겨 줍니다.
  window.kdTabIn = function () {};

  /* 화면 좌우 스와이프로 이전/다음 탭 넘기기 (#58549)
     · 56px 이상 + 수평이 수직의 1.6배 이상일 때만.
     · 지도·가로스크롤·시트·입력창 위에서는 시작조차 하지 않습니다(기존 스와이프 버그 재발 방지). */
  (function () {
    var SWIPE_TABS = ["home", "map", "gal", "cal"]; // 2026-12-31 2라운드 5탭(도구는 링크·내 정보는 모달이라 제외)
    var sx = 0, sy = 0, st = 0, live = false, lock = 0, synthetic = false;
    function activeNav() {
      var a = document.querySelector("#bottomNav .nav-btn.active");
      return a ? a.dataset.nav : "home";
    }
    function inSheetOrModal() {
      if (document.querySelector(".modal-bg.open, #dgSheet.open, .dg-sheet, .kdw, #kdGal.open, .kdgal.open")) return true;
      if (document.body.classList.contains("dg-sheet-open")) return true;
      return false;
    }
    function startBlocked(t) {
      if (!t || !t.closest) return true;
      if (t.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']")) return true;
      if (t.closest("#bottomNav, .bottom-nav")) return true;
      if (t.closest("#spot, .kdmap, .maplibregl-map, .maplibregl-canvas, .leaflet-container, canvas")) return true;
      // 가로로 스크롤되는 요소(카테고리 칩바·표·슬라이더) 위에서 시작한 터치는 탭 전환에서 뺍니다.
      var el = t, n = 0;
      while (el && el !== document.body && n++ < 8) {
        var cs = null;
        try { cs = getComputedStyle(el); } catch (e) { cs = null; }
        if (cs && el.scrollWidth > el.clientWidth + 2 && /(auto|scroll)/.test(cs.overflowX)) return true;
        el = el.parentElement;
      }
      return false;
    }
    document.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { live = false; return; }
      var t = e.target;
      var cur = activeNav();
      if (SWIPE_TABS.indexOf(cur) < 0 || inSheetOrModal() || startBlocked(t)) { live = false; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); live = true;
    }, { passive: true, capture: true });
    document.addEventListener("touchmove", function (e) {
      if (!live) return;
      if (e.touches.length !== 1) { live = false; return; }
      var dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      if (Math.abs(dy) > 46 && Math.abs(dy) > Math.abs(dx) * 1.2) live = false; // 세로 스크롤로 판정
    }, { passive: true, capture: true });
    document.addEventListener("touchend", function (e) {
      if (!live) return;
      live = false;
      var t = (e.changedTouches && e.changedTouches[0]);
      if (!t) return;
      var dx = t.clientX - sx, dy = t.clientY - sy;
      var dt = Date.now() - st;
      if (dt > 900) return;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      var cur = activeNav();
      var i = SWIPE_TABS.indexOf(cur);
      if (i < 0) return;
      var next = i + (dx < 0 ? 1 : -1); // 왼손가락으로 밀면 다음 탭
      if (next < 0 || next >= SWIPE_TABS.length) return;
      var btn = document.querySelector("#bottomNav .nav-btn[data-nav='" + SWIPE_TABS[next] + "']");
      if (!btn) return;
      lock = Date.now();
      synthetic = true;
      try { btn.click(); } catch (err) {} finally { synthetic = false; }
    }, { passive: true, capture: true });
    // 스와이프 직후 따라오는 클릭(카드 열림 등)은 한 번 삼킵니다. 우리가 보낸 탭 클릭은 통과.
    document.addEventListener("click", function (e) {
      if (synthetic) return;
      if (Date.now() - lock < 420) {
        lock = 0;
        e.preventDefault(); e.stopPropagation();
      }
    }, true);
  })();
})();

/* iOS Safari 하단 툴바가 fixed 바닥을 덮을 때만 바를 들어올립니다(#58540).
   · 2026-12-12 사용자 지적(IMG_5373): 사파리 주소창·툴바가 접히고 펼쳐질 때마다(20~50px)
     바가 붕 뜼습니다. 이제는 실제로 바닥을 크게 덮을 때(56px↑)만 들어올리고,
     `bottom: calc(12px + env(safe-area-inset-bottom))` 중심으로 안정해서 둘니다.
   · vv.scroll 은 스크로 중 매 프레임 발생해 fixed 바의 스타일을 계속 갈아옎니다(렉 주범) — 듣지 않습니다. */
(function () {
  var nav = document.getElementById("bottomNav");
  var vv = window.visualViewport;
  if (!nav || !vv) return;
  var raf = 0, lastLift = -1, lastKb = null;
  function apply() {
    raf = 0;
    var overlap = Math.max(0, Math.round((window.innerHeight || 0) - vv.height - vv.offsetTop));
    // 키보드(140px↑)는 바를 잠시 숨기고, 그 외에는 실제로 크게 가릴 때만 들어올립니다.
    var kb = overlap > 140;
    var lift = kb ? 0 : (overlap >= 56 ? Math.min(overlap - 44, 52) : 0);
    if (kb !== lastKb) { nav.classList.toggle("kd-nav-kb", kb); lastKb = kb; }
    if (lift !== lastLift) { nav.style.setProperty("--kdnav-lift", lift + "px"); lastLift = lift; }
  }
  function sync() { if (!raf) raf = requestAnimationFrame(apply); }
  vv.addEventListener("resize", sync, { passive: true });
  window.addEventListener("orientationchange", sync, { passive: true });
  sync();
})();

// ── 여성 키덜트 모드 전환 ───────────────────────────────
// 상단 [남성 | 여성] 토글로 전환합니다. 정식 오픈 이후 모든 방문자에게 노출됩니다.
window.kdSetFemaleMode = function (on, opts) {
  FEMALE_MODE = !!on;
  try { document.documentElement.classList.add("kd-mode-anim"); setTimeout(function(){ document.documentElement.classList.remove("kd-mode-anim"); }, 320); } catch (eModeA) {}
  try { document.documentElement.setAttribute("data-mode", FEMALE_MODE ? "female" : "male"); } catch (e) {}
  try { localStorage.setItem("kd_mode", FEMALE_MODE ? "female" : "male"); } catch (e) {}
  // 캘린더 탭을 열어 둔 채 모드를 바꾸면 캘린더 인피드 AD·정렬도 그 자리에서 새 모드로 다시 그립니다.
  // (다시 그리지 않아 남성 모드에 여성 굿즈 AD가 그대로 남던 문제 — 2026-12-08)
  if (window.__kdCalMode) {
    try { kdCalRenderCats(); kdCalRender(); } catch (eCalMode) {}
  }
  // 키덜트존을 열어 둔 채 모드를 바꾸면(상단 토글·갤러리 안 토글 모두) 그 자리에서 바로 다시 정렬합니다.
  try { if (typeof window.kdGalModeChange === "function") window.kdGalModeChange(); } catch (eGalMode) {}
  // 2026-12-31 5라운드: 모드가 바뀌면 열려 있는 캡슐 핫템·중고 상세 소모품 AD도 그 자리에서 새 모드 상품으로 교체합니다.
  try { if (window.kdCapsuleModeChange) window.kdCapsuleModeChange(); } catch (eCapMode) {}
  try { if (window.kdUsedDetailRefresh) window.kdUsedDetailRefresh(); } catch (eUsedAd) {}
  // 모드를 바꾸면 그 모드의 중고 기본 목록을 백그라운드로 미리 받아 둡니다.
  if (!usedMode) { try { window.__kdUsedPrefetchAt = 0; kdMaybePrefetchUsed(350); } catch (ePF) {} }
  // 모드에 따라 숨겨지는 카테고리(여성=TV, 기본=가챠·인형)에 머물러 있지 않게 홈으로 돌립니다.
  // (컴퓨터 탭은 여성 모드에서도 그대로 보입니다 — 여성 모드의 '감성 데스크·화이트 주변기기' 탭)
  var hiddenHere = FEMALE_MODE ? ["tv", "doll"] : ["gacha", "doll"];
  // 여성 모드에서는 '피규어'와 '인형'을 '피규어/인형' 한 탭으로 보여 줍니다.
  try {
    var figChip = document.querySelector('.chips .chip[data-cat="figure"]');
    if (figChip) figChip.textContent = FEMALE_MODE ? "피규어/인형" : "피규어";
  } catch (e4) {}
  if (hiddenHere.indexOf(activeCat) >= 0) {
    activeCat = "hot";
    activeSub = "전체";
    activeSub3 = "전체";
    document.querySelectorAll(".chips .chip").forEach(function (c) { c.classList.toggle("active", c.dataset.cat === "hot"); });
    try { applyCatUI(); renderSubchips(); } catch (e2) {}
  }
  var qPh = document.getElementById("q");
  if (qPh && !usedMode && !window.__kdMapMode) qPh.placeholder = FEMALE_MODE ? "산리오 · 가챠 · 인형 최저가 검색" : "레고 · 컴퓨터 · 피규어 최저가 검색";
  // 검색창을 열어 둔 채 모드를 바꾸면 인기 검색어도 그 자리에서 새 목록으로 바뀝니다.
  try {
    var sd = document.getElementById("searchDrop");
    if (sd && !sd.hidden && typeof renderSearchDrop === "function") renderSearchDrop();
  } catch (eSd) {}
  const btn = document.getElementById("femToggle");
  if (btn) {
    btn.classList.toggle("on", FEMALE_MODE);
    btn.setAttribute("aria-checked", FEMALE_MODE ? "true" : "false");
    const th = btn.querySelector(".fem-thumb");
    if (th) th.style.transform = "";
  }
  if (!opts || !opts.reload) return FEMALE_MODE;
  // 바뀐 큐레이션으로 다시 불러옵니다.
  usedToken++;
  activeReqToken++;
  LIVE_ITEMS = [];
  USED_ITEMS = [];
  displayLimit = 20;
  try { kdResetInfinite(); } catch (eRI0) {}
  kdResetHomePin();
  // 캘린더 탭을 보고 있을 때는 홈 목록을 다시 그리지 않고, 캘린더만 새 모드로 그리고 여기서 끝냅니다.
  // (2026-12-16 사용자 제보: 캘린더에서 남↔여를 바꾸면 홈 전용 '오늘의 핫딜' 줄이 캘린더 위로 튀어나왔습니다)
  if (window.__kdCalMode) {
    activeCat = "hot";
    activeSub = "전체";
    activeSub3 = "전체";
    document.querySelectorAll(".chips .chip").forEach(function (c) { c.classList.toggle("active", c.dataset.cat === "hot"); });
    // 위에서 이미 캘린더를 새 모드로 다시 그렸습니다. 다음에 캘린더를 열 때도 새 모드로 그리게 서명을 비웁니다.
    window.__kdCalSig = null;
    var top3Cal = document.querySelector(".top3-sec"); if (top3Cal) top3Cal.style.display = "none";
    var listCal = document.getElementById("list"); if (listCal) listCal.style.display = "none";
    var moreCal = document.getElementById("liveMoreWrap"); if (moreCal) moreCal.style.display = "none";
    try { if (window.kdRenderHotBand) window.kdRenderHotBand(); } catch (eHBc) {}
    try { if (usedMode) { USED_QUERY = ""; loadUsedForCurrent(); } else { loadHomeMix(); } } catch (eCalMix) {}
    return FEMALE_MODE;
  }
  // 장바구니・찜 화면을 보고 있을 때도 화면을 홈으로 옮기지 않고 그 자리에서 새 모드로 다시 그립니다.
  if (typeof kdInFavView === "function" && kdInFavView()) {
    try { applyCatUI(); renderSubchips(); render(); } catch (eFavRe) {}
    try { if (window.kdApplyFavCartPane) window.kdApplyFavCartPane(); } catch (eFavPane) {}
    try { kdMaybePrefetchUsed(350); } catch (eFavPF) {}
    return FEMALE_MODE;
  }
  // 지도 탭 안에서는 화면을 닫거나 옮기지 않고, 뒤에서 데이터만 새 모드로 준비합니다.
  if (window.__kdMapMode) {
    activeCat = "hot";
    activeSub = "전체";
    activeSub3 = "전체";
    document.querySelectorAll(".chips .chip").forEach(c => c.classList.toggle("active", c.dataset.cat === "hot"));
    if (usedMode) { USED_QUERY = ""; loadUsedForCurrent(); } else { loadHomeMix(); }
    if (qPh && !usedMode) qPh.placeholder = "매장명 · 지역(용산·홍대·서면) · 장르 검색";
    // 지도 탭의 매장 목록 AD(kdm-ad)와 열려 있는 매장 상세의 소모품 AD도 새 모드로 바로 바꿉니다.
    try { if (window.kdMapModeRefresh) window.kdMapModeRefresh(); } catch (eMapAd) {}
    return FEMALE_MODE;
  }
  if (window.kdCloseMap) window.kdCloseMap();
  if (usedMode) {
    USED_QUERY = "";
    loadUsedForCurrent();
  } else {
    activeCat = "hot";
    activeSub = "전체";
    activeSub3 = "전체";
    document.querySelectorAll(".chips .chip").forEach(c => c.classList.toggle("active", c.dataset.cat === "hot"));
    applyCatUI();
    renderSubchips();
    renderTop3();
    render();
    loadHomeMix();
  }
  return FEMALE_MODE;
};
window.kdFemaleMode = function () { return FEMALE_MODE; };

// ── 2026-12-27 P0: 뷰 전용 쿼리 정리 — 새로고침해도 지도·캘린더·키덜트존으로 안 튕기게 ──
// `?tab=map`(또는 ?beta=map·?gal=1·?store=·?zone=·?area=·?route=·?cal=·?used=·?kw=)로 들어온 뒤
// 하단 탭(최저가·중고·찜)이나 카테고리 칩으로 다른 화면으로 이동할 때, 주소에 남은 뷰 쿼리를 지웁니다.
// 검색어(q)·카테고리(cat)·모드(mode)·정렬(sort) 등 화면 내용에 필요한 값은 그대로 남깁니다.
const KD_VIEW_PARAM_KEYS = ["tab", "map", "zone", "area", "region", "store", "route", "cal", "gal", "used", "kw"];
function kdCleanTabSearch() {
  try {
    var sp = new URLSearchParams(location.search || "");
    for (var i = 0; i < KD_VIEW_PARAM_KEYS.length; i++) sp.delete(KD_VIEW_PARAM_KEYS[i]);
    // 예전 지도 딥링크의 ?beta=map — beta 값 안에 map 이 남으면 새로고침 때 다시 지도가 열립니다.
    var beta = sp.get("beta");
    if (beta != null) {
      var kept = String(beta).toLowerCase().split(/[,\+|\s]+/).filter(function (t) { return t && t.indexOf("map") < 0; });
      if (kept.length) sp.set("beta", kept.join(","));
      else sp.delete("beta");
    }
    var qs = sp.toString();
    return qs ? "?" + qs : "";
  } catch (e) { return ""; }
}
function kdCleanViewUrl(hash) {
  try {
    var h = "";
    if (typeof hash === "string") h = hash;
    else {
      h = location.hash || "";
      if (/^#(map|stores|calendar|cal|gallery|gal)$/i.test(h)) h = "";
    }
    history.replaceState(null, "", location.pathname + kdCleanTabSearch() + h);
  } catch (e) {}
}
window.kdCleanTabSearch = kdCleanTabSearch;
window.kdCleanViewUrl = kdCleanViewUrl;

window.goFavTab = function(tab) {
  // 탭을 지정하면 그 세그먼트로, 지정이 없으면 "찜한 상품"으로 엽니다.
  // 이미 통합 뷰 안에 있을 때 헤더 ♡를 누르면 보던 탭을 그대로 두고 위로만 올립니다.
  if (tab === "fav" || tab === "cart") window.__kdFavCartTab = tab;
  else if (!kdInFavView()) window.__kdFavCartTab = "fav";
  if (window.kdCloseMap) window.kdCloseMap();
  if (window.kdCalClose) window.kdCalClose();
  usedMode = false;
  usedToken++;
  kdCleanViewUrl(window.__kdFavCartTab === "cart" ? "#cart" : "#fav");
  activeCat = "fav";
  activeSub = "전체";
  activeSub3 = "전체";
  displayLimit = 200;
  // 찜 탭에 들어오면 검색어를 비워, 보기 모드·검색어와 상관없이 담은 상품을 모두 보여 줍니다.
  const qElFav = document.getElementById("q");
  if (qElFav) { qElFav.value = ""; try { qElFav.blur(); } catch (e) {} }
  liveQuery = "";
  kdLoadKey = "";
  const dropFav = document.getElementById("searchDrop");
  if (dropFav) dropFav.hidden = true;
  document.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
  // 2026-12-11 사용자 지시: 찜은 헤더 ♡(하단 탭 없음), 장바구니는 하단 6번째 탭.
  // 2026-12-12 사용자 제보(IMG_5417): 찜 화면에서도 하단 알약이 이전 탭(지도 등)에 남아 있었습니다.
  //  찜은 하단 탭이 없는 화면이라 활성 탭을 비워 알약을 끄고, 장바구니 뷰만 '장바구니' 탭을 켭니다.
  // 찜·장바구니 통합 뷰에는 하단 탭이 없습니다 — 알약을 끕니다.
  setNavActive("fav");
  applyCatUI();
  renderSubchips();
  render();
  try { if (window.kdApplyFavCartPane) window.kdApplyFavCartPane(); } catch (eFP) {}
  window.scrollTo({ top: 0, behavior: "auto" });
};

// 2026-12-12 QA(항목 26): 찜(#fav) 화면에서 상단 검색창으로 검색하면
// 찜 화면에 머물지 않고 '최저가' 탭의 검색 결과로 넘어갑니다.
window.kdExitFavViewForSearch = function () {
  if (!kdInFavView()) return;
  activeCat = "hot";
  activeSub = "전체";
  activeSub3 = "전체";
  document.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c.dataset.cat === "hot"));
  kdCleanViewUrl("");
  try { applyCatUI(); renderSubchips(); } catch (eAC) {}
  try { if (window.kdApplyFavCartPane) window.kdApplyFavCartPane(); } catch (eFP2) {}
  try { setNavActive("home"); } catch (eNA) {}
};
function kdExitFavViewForSearchNow() {
  try { if (window.kdExitFavViewForSearch) window.kdExitFavViewForSearch(); } catch (e) {}
}

// ── 찜 · 장바구니 통합 뷰 (2026-12-11) ──────────────────────────
//  · 상단 헤더 ♡ 하나로 열리고, 같은 화면 안의 세그먼트 탭으로 찜한 상품 / 장바구니를 전환합니다.
//  · 찜 탭의 시세 트래커·목록과 장바구니 탭의 목록·묶음배송 최저가는 기존 그대로 동작합니다.
window.__kdFavCartTab = window.__kdFavCartTab === "cart" ? "cart" : "fav";
window.kdFavCartTab = function () { return window.__kdFavCartTab; };
window.kdApplyFavCartPane = function () {
  const seg = document.getElementById("favCartSeg");
  const pane = document.getElementById("cartPane");
  const wrap = document.querySelector(".wrap");
  const inView = kdInFavView();
  const tab = window.__kdFavCartTab === "cart" ? "cart" : "fav";
  if (seg) {
    seg.hidden = !inView;
    seg.querySelectorAll(".fcs-btn").forEach(function (b) {
      const on = b.getAttribute("data-fcs") === tab;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
  }
  if (wrap) wrap.classList.toggle("kd-fc-cart", inView && tab === "cart");
  if (wrap) wrap.classList.toggle("kd-fc-view", inView);
  if (pane) {
    const show = inView && tab === "cart";
    if (pane.hidden === show) pane.hidden = !show;
    if (show) { try { renderCartUI(); } catch (eRC) {} }
  }
};
window.kdFavCartSet = function (tab) {
  window.__kdFavCartTab = tab === "cart" ? "cart" : "fav";
  if (!kdInFavView()) { window.goFavTab(window.__kdFavCartTab); return; }
  kdCleanViewUrl(window.__kdFavCartTab === "cart" ? "#cart" : "#fav");
  window.kdApplyFavCartPane();
  window.scrollTo({ top: 0, behavior: "auto" });
};

/* 하단바 탭 전환 헬퍼(2026-12-12): 두 프레임 뒤로 미뤄, 먼저 그려지는 프레임에서
   알약 모션이 부드럽게 시작되고 그 다음에 무거운 목록 생성이 돌게 합니다. */
function kdDeferTabPaint(fn) {
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { try { fn(); } catch (eDP) {} });
  });
}
window.goUsedTab = function(opts) {
  var galEl = document.getElementById("kdGal");
  var galOpen = !!(galEl && !galEl.hidden);
  // 2026-12-12 사용자 제보("하단바에서 다른카테고리로넘어갈때렉"):
  // 이미 중고 화면 그대로면 무거운 3사 묶음·카드 다시 그리기를 건너뜁니다(연타 대응).
  if (!(opts && opts.force) && usedMode && window.__kdView === "used" &&
      !window.__kdMapMode && !window.__kdCalMode && !galOpen &&
      activeCat === "hot" && !USED_QUERY && window.__kdUsedReady) {
    setNavActive("home");
    try { if (window.kdSegSync) window.kdSegSync("home"); } catch (eSG0) {}
    try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e0) {}
    return;
  }
  if (window.kdCloseMap) window.kdCloseMap();
  if (window.kdCalClose) window.kdCalClose();
  // 키덜트존(풀스크린)을 열어 둔 채 중고를 누르면 화면이 그대로 덮여 있던 버그도 같이 잡습니다.
  if (galOpen && window.kdGalClose) { try { window.kdGalClose(); } catch (eG0) {} }
  // 2026-12-31: 최저가 탭에서 검색한 검색어가 있으면 중고 탭으로 넘어가도 그 검색어를 유지합니다.
  // (기존에는 goUsedTab 이 무조건 q·USED_QUERY 를 비워 방금 검색한 결과가 사라졌습니다.)
  const constKeepQ = (!usedMode) ? String(((document.getElementById("q") || {}).value) || "").trim() : "";
  usedMode = true;
  activeReqToken++;
  usedToken++;
  // 검색어 없이 탭을 새로 열면 카테고리 기본 목록부터 보여 줍니다.
  USED_QUERY = constKeepQ;
  usedLabel = constKeepQ;
  const qElTop = document.getElementById("q");
  if (qElTop && !constKeepQ) qElTop.value = "";
  if (constKeepQ) { activeCat = "hot"; activeSub = "전체"; activeSub3 = "전체"; }
  activeCat = "hot";
  activeSub = "전체";
  activeSub3 = "전체";
  displayLimit = 20;
  document.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c.dataset.cat === "hot"));
  setNavActive("home");
  try { if (window.kdSegSync) window.kdSegSync("home"); } catch (eSG1) {}
  kdCleanViewUrl("#used");
  applyCatUI();
  renderSubchips();
  // 카테고리 줄이 오른쪽으로 밀려 있어 '전체'가 안 보이는 일이 없게 맨 앞으로 되돌립니다.
  const chipsScroller = document.getElementById("chips");
  if (chipsScroller) {
    try { chipsScroller.scrollTo({ left: 0, behavior: "auto" }); } catch (e) { chipsScroller.scrollLeft = 0; }
  }
  if (typeof updateChipsHint === "function") updateChipsHint();
  // 2026-12-12 사용자 제보("하단바에서 다른카테고리로넘어갈때렉"):
  // 중고 첫 진입은 3사 묶음·카드 20행 생성이 무거워(4x 스로틀 0.9초) 알약 모션이 통째로 멈췄습니다.
  // 화면 전환(탭 활성·중고 모드)은 지금 하고, 목록 생성만 두 프레임 뒤로 미룹니다.
  try { document.documentElement.classList.add("used-mode"); } catch (eUM) {}
  kdDeferTabPaint(function () {
    if (!usedMode || window.__kdView !== "used" || USED_QUERY !== constKeepQ) return; // 그 사이 다른 탭·검색으로 갔으면 취소
    if (constKeepQ) { displayLimit = 20; loadUsedQuery(constKeepQ, { force: true }); return; }
    render();
    triggerCatLive();
  });
  window.__kdView = "used";
  window.scrollTo({ top: 0, behavior: "auto" });
};

window.goHomeFromLogo = function() {
  // 로고 클릭: 검색어를 지우고 '최저가' 기본 홈으로 돌아갑니다.
  const qEl = document.getElementById("q");
  if (qEl) {
    qEl.value = "";
    try { qEl.blur(); } catch (e) {}
  }
  const drop = document.getElementById("searchDrop");
  if (drop) drop.hidden = true;
  liveQuery = "";
  try { history.replaceState(null, "", location.pathname); } catch (e) {}
  goHomeTab();
};

window.goHomeTab = function(opts) {
  var galEl2 = document.getElementById("kdGal");
  var galOpen2 = !!(galEl2 && !galEl2.hidden);
  // 2026-12-12 사용자 제보(탭 전환 렉): 이미 최저가 화면 그대로면 다시 그리지 않고
  // 스크롤만 맨 위로 올립니다(하단바 연타·재탭이 즉시 반응).
  if (!(opts && opts.force) && !usedMode && window.__kdView === "home" &&
      !window.__kdMapMode && !window.__kdCalMode && !galOpen2 &&
      activeCat === "hot" && window.__kdHomeReady) {
    setNavActive("home");
    try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e1) {}
    return;
  }
  if (window.kdCloseMap) window.kdCloseMap();
  if (window.kdCalClose) window.kdCalClose();
  if (galOpen2 && window.kdGalClose) { try { window.kdGalClose(); } catch (eG1) {} }
  usedMode = false;
  usedToken++;
  // 중고 탭이 #list를 덮어쓴 뒤 돌아오면, '이전 최저가 목록과 id가 같다'는 이유로 재페인트를 건너뛰어
  // 중고 카드가 그대로 남았습니다(2026-12-12 QA). 탭을 실제로 옮길 때는 페인트 캐시를 비웁니다.
  window.__kdPaint = null;
  kdCleanViewUrl("");
  activeCat = "hot";
  activeSub = "전체";
  activeSub3 = "전체";
  displayLimit = 20;
  kdResetHomePin();
  kdBeginViewLoad(900);
  document.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c.dataset.cat === "hot"));
  setNavActive("home");
  applyCatUI();
  renderSubchips();
  render();
  triggerCatLive();
  try { kdMaybePrefetchUsed(700); } catch (ePFh) {}
  window.__kdView = "home";
  window.scrollTo({ top: 0, behavior: "auto" });
};

/* ── 2026-12-31 2라운드: 최저가 탭 안 '신품 최저가 | 중고 3사 시세' 1탭 세그먼트 ── */
window.kdSegSync = function () {
  var seg = document.getElementById("kdSeg");
  if (!seg) return;
  var used = false;
  try { used = !!document.documentElement.classList.contains("used-mode"); } catch (e0) {}
  var want = used ? "used" : "new";
  var btns = seg.querySelectorAll(".kd-seg-b");
  for (var i = 0; i < btns.length; i++) {
    var on = btns[i].getAttribute("data-seg") === want;
    btns[i].classList.toggle("on", on);
    btns[i].setAttribute("aria-selected", on ? "true" : "false");
  }
  seg.setAttribute("data-on", want);
  var ind = seg.querySelector(".kd-seg-ind");
  if (ind) ind.style.transform = "translate3d(" + (want === "used" ? "100%" : "0%") + ",0,0)";
};
(function () {
  var seg = document.getElementById("kdSeg");
  if (!seg) return;
  seg.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest(".kd-seg-b") : null;
    if (!b) return;
    var want = b.getAttribute("data-seg");
    var isUsed = document.documentElement.classList.contains("used-mode");
    if (want === "used" && !isUsed) { try { goUsedTab(); } catch (e1) {} }
    else if (want === "new" && isUsed) { try { goHomeTab(); } catch (e2) {} }
    try { if (window.kdTrack) window.kdTrack("seg_click", { seg: String(want || ""), mode: window.kdModeName ? window.kdModeName() : "male" }); } catch (e3) {}
    try { window.kdSegSync(); } catch (e4) {}
  });
})();

window.openMeModal = function() {
  renderMeBody();
  const m = document.getElementById("meModal");
  if (m) m.classList.add("open");
};

window.renderMeBody = function() {
  const el = document.getElementById("meBody");
  if (!el) return;
  const favN = countLocal("kd_fav_");
  const cartN = countLocal("kd_cart_");
  let alertN = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("kd_target_") && Number(localStorage.getItem(k)) > 0) alertN++;
    }
  } catch {}
  const user = window.sbUser;
  const uname = window.sbUsername || (user && user.user_metadata && user.user_metadata.username) || (user && user.email ? String(user.email).split("@")[0] : "");
  el.innerHTML = `
    <div class="me-card">
      <div class="me-avatar" id="meAvatar" role="button" tabindex="0" onclick="window.kdProfile&&window.kdProfile.open()">${(window.kdProfile ? window.kdProfile.inner() : icon("user", 21))}</div>
      <div style="min-width:0;flex:1;">
        <div class="me-name">${user ? esc(uname || "로그인됨") : "로그인하지 않았습니다"}</div>
        <div class="me-sub">${user ? esc(user.email || "") : "로그인하시면 찜과 목표가 알림이 다른 기기에서도 이어집니다"}</div>
      </div>
      <button type="button" id="meAuthBtn" class="me-auth-btn${user ? "" : " primary"}">${user ? "계정" : "로그인"}</button>
    </div>
    <div class="me-stats">
      <button class="me-stat" type="button" onclick="document.getElementById('meModal').classList.remove('open');goFavTab('fav')"><b>${favN}</b><span>찜</span></button>
      <button class="me-stat" type="button" onclick="document.getElementById('meModal').classList.remove('open');goFavTab('cart')"><b>${cartN}</b><span>장바구니</span></button>
      <button class="me-stat" type="button" onclick="document.getElementById('meModal').classList.remove('open');openAlertModal()"><b>${alertN}</b><span>목표가</span></button>
    </div>
    <button type="button" class="me-partner" onclick="document.getElementById('meModal').classList.remove('open');openAdModal()">
      <span class="me-partner-ico">${icon("store", 16)}</span>
      <span class="me-partner-txt"><b>광고 · 배너 · 입점 문의</b><p>가챠샵·피규어몰·브랜드 사장님 전용</p></span>
      <span class="adp-go">문의하기 ›</span>
    </button>
    <div class="me-list">
      <div class="me-row"><span class="t-with-ico">${icon("user", 15)}프로필 사진</span><button type="button" id="meAvBtn">${(window.kdProfile && window.kdProfile.get()) ? "변경" : "설정"}</button></div>
      <div class="me-row"><span class="t-with-ico">${icon("bulb", 15)}카테고리·몰·개선 요청</span><button type="button" id="meReqBtn">요청하기</button></div>
      ${(window.kdIsAdmin && window.kdIsAdmin()) ? `<div class="me-row"><span class="t-with-ico">${icon("clipboard", 15)}들어온 요구사항 <b class="me-req-new" id="meReqNew" hidden>0</b></span><button type="button" id="meAdminReqBtn">보기</button></div>
      <div class="me-row"><span class="t-with-ico">${icon("trend", 15)}방문 통계 (오늘·어제)</span><button type="button" id="meAdminStatsBtn">보기</button></div>` : ""}
      <div class="me-row"><span class="t-with-ico">${icon("swap", 15)}비교함</span><button type="button" onclick="document.getElementById('meModal').classList.remove('open');openCompareModal()">${compareIds.length}/2 보기</button></div>
      <div class="me-row"><span class="t-with-ico">${icon("bell", 15)}목표가 알림함</span><button type="button" onclick="document.getElementById('meModal').classList.remove('open');openAlertModal()">열기</button></div>
      <div class="me-row me-row-dark"><span class="t-with-ico">${icon("moon", 15)}화면 테마 <em class="me-dark-state">${(document.documentElement.getAttribute("data-theme") === "dark") ? "다크 모드" : "라이트 모드"}</em></span><button type="button" class="me-dark-btn" onclick="window.kdToggleTheme()">전환</button></div>
      <div class="me-row"><span class="t-with-ico">${icon("doc", 15)}이용약관 · 개인정보</span><button type="button" onclick="document.getElementById('meModal').classList.remove('open');openLegalModal('terms')">보기</button></div>
    </div>
    <div class="foot-note" style="text-align:center;padding:0 4px;">찜·장바구니·목표가는 이 기기(브라우저)에 저장됩니다. 로그인하시면 계정에도 함께 저장됩니다.</div>
  `;
  const rqBtn = document.getElementById("meReqBtn");
  if (rqBtn) rqBtn.onclick = () => { document.getElementById("meModal").classList.remove("open"); window.openReqModal(); };
  const avBtn = document.getElementById("meAvBtn");
  if (avBtn) avBtn.onclick = () => { if (window.kdProfile) window.kdProfile.open(); };
  const arBtn = document.getElementById("meAdminReqBtn");
  if (arBtn) arBtn.onclick = () => { document.getElementById("meModal").classList.remove("open"); window.openAdminReqModal(); };
  const asBtn = document.getElementById("meAdminStatsBtn");
  if (asBtn) asBtn.onclick = () => { document.getElementById("meModal").classList.remove("open"); if (window.openKdStats) window.openKdStats(); };
  if (window.kdCountNewRequests) window.kdCountNewRequests();
  const btn = document.getElementById("meAuthBtn");
  if (btn) btn.onclick = () => {
    document.getElementById("meModal").classList.remove("open");
    if (user) window.openAuthModal();
    else window.openAuthModal();
  };
};

window.openCartModal = function() {
  // 장바구니는 이제 별도 모달이 아니라 통합 뷰의 '장바구니' 세그먼트로 엽니다(2026-12-11).
  window.goFavTab("cart");
};

window.openAlertModal = function() {
  renderAlertUI();
  const m = document.getElementById("alertModal");
  if (m) m.classList.add("open");
};

// ═════════════════════════════════════════════════════════════════════════
// ① 신제품 발매 · 재입고 오픈런 캘린더 (2026-12-07 정식 오픈)
// ═════════════════════════════════════════════════════════════════════════
function kdBeta2() { return true; }

// 칩 순서: 전체 → 가챠·쿠지 → 피규어·건프라 → 게임 → 카드 → 레고 (2026-12-07 사용자 지정)
var KD_CAL_CATS = [
  { id: "all", label: "전체", color: "#6b7280" },
  { id: "gacha", label: "가챠·쿠지", color: "#f59e0b" },
  { id: "figure", label: "피규어·건프라", color: "#3b82f6" },
  { id: "game", label: "게임", color: "#10b981" },
  { id: "card", label: "카드", color: "#8b5cf6" },
  { id: "lego", label: "레고", color: "#ef4444" }
];

// 2026-12-07 확인 · 각 브랜드 공식 발표 기준(한국 정가 우선, 일본 발매는 yen 표기).
// d가 "YYYY-MM"이면 발매일이 아직 공개되지 않은 '월중' 일정입니다(가짜 날짜를 만들지 않음).
var KD_CAL_DATA = [];
// 대용량 캘린더 데이터는 /data/calendar.json 으로 분리했습니다(초기 HTML 파싱 경량화).
// ── 캘린더 사전예약(제휴) 1:1 매칭 — 2026-12-07 에누리 가격비교 실측 ──────────
// work_calendar_preorder.json: KD_CAL_DATA 219건 중 35건을 몰 상품과 1:1 대조(별칭 포함 68키).
// p = 그 몰의 실측 판매가(배송비 별도) · u = 링크프라이스 제휴 딥링크(302 실측 완료).
// 매칭된 카드만 '사전예약 바로가기'(제휴)를 보여 주고, 나머지 카드는 버튼 없이 정보만 보여 줍니다.
var KD_CAL_PRE = [];

// 캘린더·사전예약 데이터 비동기 로드(이전에는 index.html 안에 인라인 95KB였습니다).
// 2026-12-31 속도: 첫 화면에서는 226KB calendar.json 을 받지 않고, 캘린더 탭을 열 때 한 번만 불러옵니다.
// (탭을 열기 전에 호출하는 곳은 kdEnsureCalData() 를 부르면 같은 약속을 재사용합니다.)
(function kdLoadCalJson(){
  var _kdCalPromise = null;
  function apply(d){
    if (!d) return;
    if (Array.isArray(d.cal)) KD_CAL_DATA = d.cal;
    if (Array.isArray(d.pre)) KD_CAL_PRE = d.pre;
    try { if (typeof renderCal === "function") renderCal(); } catch (e) {}
    try { if (typeof kdCalRenderUpcoming === "function") kdCalRenderUpcoming(); } catch (e) {}
    // 2026-12-31 2라운드: calendar.json 은 캘린더 탭을 열 때 늦게 도착합니다 — 도착한 그 순간 목록을 다시 그립니다(안 그러면 0건으로 남음).
    try { if (window.__kdCalMode) { window.__kdCalSig = null; if (typeof kdCalRenderCats === "function") kdCalRenderCats(); if (typeof kdCalRender === "function") kdCalRender(); } } catch (eCR) {}
  }
  window.kdEnsureCalData = function (cb) {
    if (!_kdCalPromise) {
      try {
        // 전날 캐시를 그대로 쓰면 당일 발매 카드가 빠진 채로 보이므로, KST 날짜를 쿼리로 붙여 매일 새로 받습니다.
        var _kdCalV = (function () { var t = new Date(Date.now() + 9 * 3600 * 1000); return t.getUTCFullYear() + ("0" + (t.getUTCMonth() + 1)).slice(-2) + ("0" + t.getUTCDate()).slice(-2); })();
        _kdCalPromise = fetch("/data/calendar.json?v=" + _kdCalV, { cache: "no-cache" })
          .then(function(r){ return r.ok ? r.json() : null; })
          .then(apply)
          .catch(function(){ return null; });
      } catch (e) { _kdCalPromise = Promise.resolve(null); }
    }
    if (typeof cb === "function") _kdCalPromise.then(cb);
    return _kdCalPromise;
  };
})();
// 캘린더 카드의 title/search → KD_CAL_PRE 인덱스 (같은 상품의 두 표기를 모두 연결)
var KD_CAL_PRE_MAP = {
    "레고 마블 스카이라인":0, "레고 조커 월아트 만화 표지":1, "조커 월아트 만화 표지":1, "레고 마리오의 토관 점프!":2, "마리오의 토관 점프!":2, "레고 마리오와 레이스":3,
    "마리오와 레이스":3, "레고 마리오의 해변 어드벤처":4, "마리오의 해변 어드벤처":4, "레고 루이지 vs. 쿠파주니어":5, "루이지 vs. 쿠파주니어":5, "레고 요시와 마리오 하우스":6,
    "요시와 마리오 하우스":6, "레고 쿠파의 좌충우돌 레이스":7, "쿠파의 좌충우돌 레이스":7, "레고 파이어마리오와 쿠파 성":8, "파이어마리오와 쿠파 성":8, "레고 파이어루이지와 엉금엉금의 요새 배틀":9,
    "파이어루이지와 엉금엉금의 요새 배틀":9, "레고 Ferrari SF-26 F1® 레이스 카":10, "Ferrari SF-26 F1® 레이스 카":10, "레고 Oracle Red Bull Racing RB22 F1® 레이스 카":11, "Oracle Red Bull Racing RB22 F1® 레이스 카":11, "레고 McLaren Mastercard MCL40 F1® 레이스 카":12,
    "McLaren Mastercard MCL40 F1® 레이스 카":12, "레고 Mercedes-AMG PETRONAS W17 F1® 레이스 카":13, "Mercedes-AMG PETRONAS W17 F1® 레이스 카":13, "레고 Aston Martin Aramco AMR26 F1® 레이스 카":14, "Aston Martin Aramco AMR26 F1® 레이스 카":14, "레고 Atlassian Williams FW48 F1® 레이스 카":15,
    "Atlassian Williams FW48 F1® 레이스 카":15, "레고 Visa Cash App RB VCARB 03 F1® 레이스 카":16, "Visa Cash App RB VCARB 03 F1® 레이스 카":16, "레고 BWT Alpine A526 F1® 레이스 카":17, "BWT Alpine A526 F1® 레이스 카":17, "레고 TGR Haas VF-26 F1® 레이스 카":18,
    "TGR Haas VF-26 F1® 레이스 카":18, "레고 Audi Revolut F1® Team R26 레이스 카":19, "Audi Revolut F1® Team R26 레이스 카":19, "레고 Cadillac MAC-26 F1® 레이스 카":20, "Cadillac MAC-26 F1® 레이스 카":20, "30MP 아리스 (메이드) — 블루 아카이브":21,
    "30MP 아리스 메이드":21, "HG 1/144 건담 헬릭스":22, "HG 건담 헬릭스":22, "30MF 네크로스 메피스트":23, "네크로스 메피스트":23, "30MS 토오사카 린":24,
    "토오사카 린":24, "MGEX 1/100 마이티 스트라이크 프리덤 건담":25, "MGEX 마이티 스트라이크 프리덤 건담":25, "MGSD 더블오라이저":26, "HG 1/100 VF-1J 발키리(이치죠 히카루 기)":27, "1/100 VF-1J 발키리(이치죠 히카루 기)":27,
    "30MM 1/144 bEXM-C33S 볼파노바 커스텀(고기동형)":28, "1/144 bEXM-C33S 볼파노바 커스텀(고기동형)":28, "30MM 1/144 bEXM-40 노바르브(고기동형)":29, "1/144 bEXM-40 노바르브(고기동형)":29, "30MM ARMORED CORE VI 슈나이더 나흐트라이어/40E 듀얼네이처":30, "ARMORED CORE VI 슈나이더 나흐트라이어/40E 듀얼네이처":30,
    "원피스 카드 스타트 덱 사막의 왕녀와 해적들【ST-37】":31, "스타트 덱 사막의 왕녀와 해적들":31, "원피스 카드 스타트 덱 바로크 웍스【ST-38】":32, "스타트 덱 바로크 웍스":32, "원피스 카드 EB-06 EAST BLUE":33, "원피스 카드 EAST BLUE EB-06":33,
    "유희왕 TAG FORCE GX (Nintendo Switch 2)":34, "유희왕 TAG FORCE GX 스위치2":34, "유희왕 TAG FORCE GX":34,
    "레고 Lamborghini Fenomeno 슈퍼 스포츠카":35, "레고 베스핀 결투":36, "레고 시즌 30":37, "포르자 호라이즌 6":38, "갓 오브 워: 라우페이":39,
    "007 퍼스트 라이트":40, "니코 로빈 -에니에스 로비-":41, "페가수스 세이야 (초기 청동성의)":42,
    "30MM 1/144 eEXM-17RE 알트리파인":43, "1/144 eEXM-17RE 알트리파인":43, "S.H.Figuarts 얼티밋 오반 SUPER HERO":44, "얼티밋 오반 SUPER HERO":44,
    "RG 1/144 육전형 건담":45, "RG 육전형 건담":45, "30MM 1/144 EXM-Σ4 바스키로트(이미테이션)":46, "1/144 EXM-Σ4 바스키로트(이미테이션)":46,
    "레고 레이디와 트램프":47, "레고 43324":47, "레고 도깨비 데몬 로봇":48, "레고 71887":48, "레고 주토피아의 주디와 닉":49, "레고 43332":49
};
function kdCalPre(it) {
  if (!it) return null;
  var i = KD_CAL_PRE_MAP[it.title];
  if (i === undefined && it.search) i = KD_CAL_PRE_MAP[it.search];
  if (i === undefined) return null;
  var pre = KD_CAL_PRE[i] || null;
  // 품절·판매 종료된 사전예약 링크는 버튼을 띄우지 않습니다(2026-12-22: G마켓 텐도 아리스 품절).
  if (pre && pre.soldout) return null;
  return pre;
}

// 캘린더의 '오늘'은 항상 한국 시간(KST) 기준입니다.
function kdCalToday() {
  var k = new Date(Date.now() + 9 * 3600 * 1000);
  return new Date(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate());
}
// 2026-12-27: 월중 일정(YYYY-MM)의 표시 마지막 날 — 주차(N주차)·상순/중순/하순 표기가 있으면 그 기간의 끝, 없으면 그 달 말일.
//   1주차 → 7일 · 2주차 → 14일 · 3주차 → 21일 · 4주차 → 28일(또는 말일) · 상순 → 10일 · 중순 → 20일 · 하순/월만 → 말일
function kdCalMonthEnd(p, it) {
  var last = new Date(p.y, p.m, 0).getDate();
  var ap = kdCalApproxWhen(it);
  if (ap && ap.key) {
    if (ap.key === "상순") return new Date(p.y, p.m - 1, 10);
    if (ap.key === "중순") return new Date(p.y, p.m - 1, 20);
    if (ap.key === "하순") return new Date(p.y, p.m - 1, last);
    var wm = /^(\d)주$/.exec(ap.key);
    if (wm) {
      var n = Number(wm[1]);
      return new Date(p.y, p.m - 1, n >= 5 ? last : Math.min(n * 7, last));
    }
  }
  return new Date(p.y, p.m - 1, last);
}
// 발매일(또는 주차·상중하순 기간의 마지막 날)이 오늘(KST)보다 지난 상품은 캘린더에서 뺍니다.
//   → 일자 있는 상품은 발매 당일까지만 남고 다음 날 0시에 사라집니다.
//   → 월중 일정(YYYY-MM)도 주차·상중하순 기간의 마지막 날이 지나면 자동으로 사라집니다(표기가 없으면 그 달 말일까지).
function kdCalUpcoming(it, today) {
  var p = kdCalParse(it && it.d);
  if (!p) return false;
  // 월중 일정(YYYY-MM)은 그 달이 지나기 전까지는 이번 달까지 포함합니다(예전에는 이번 달 월중 일정이 빠졌습니다).
  if (!p.d) {
    if (p.y > today.getFullYear()) return true;
    if (p.y < today.getFullYear() || !(p.m >= today.getMonth() + 1)) return false;
    if (p.m > today.getMonth() + 1) return true;
    // 이번 달 월중 일정: 주차(N주차)·상중하순 기간의 마지막 날이 지났으면 자동 숨김
    return kdCalMonthEnd(p, it) >= today;
  }
  return new Date(p.y, p.m - 1, p.d) >= today;
}
function kdCalParse(d) {
  var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(d || ""));
  if (!m) return null;
  return { y: Number(m[1]), m: Number(m[2]), d: m[3] ? Number(m[3]) : 0 };
}
function kdCalWhen(iso) {
  var p = kdCalParse(iso);
  if (!p) return null;
  return p.d ? new Date(p.y, p.m - 1, p.d) : new Date(p.y, p.m - 1, 1);
}
function kdCalDayDiff(iso) {
  var p = kdCalParse(iso);
  if (!p || !p.d) return null;
  return Math.round((new Date(p.y, p.m - 1, p.d) - kdCalToday()) / 86400000);
}
function kdCalDday(iso) {
  var n = kdCalDayDiff(iso);
  if (n === null) return { text: "월중", cls: "" };
  if (n === 0) return { text: "오늘 발매", cls: "today" };
  if (n > 0) return { text: "D-" + n, cls: n <= 3 ? "soon" : "" };
  return { text: "D+" + (-n), cls: "past" };
}
function kdCalStatus(iso) {
  var n = kdCalDayDiff(iso);
  var p = kdCalParse(iso);
  var td = kdCalToday();
  if (p && !p.d) {
    if (p.y < td.getFullYear() || (p.y === td.getFullYear() && p.m < td.getMonth() + 1)) return { text: "발매됨", cls: "done" };
    if (p.y === td.getFullYear() && p.m === td.getMonth() + 1) return { text: "이번 달 발매", cls: "soon" };
    return { text: "예정", cls: "up" };
  }
  if (n !== null && n < 0) return { text: "발매됨", cls: "done" };
  if (n === 0) return { text: "오늘 발매", cls: "done" };
  return { text: "예정", cls: "up" };
}
function kdCalPrice(it) {
  if (it.priceKrw > 0) return fmt(it.priceKrw);
  if (it.yen) return "¥" + Number(it.yen).toLocaleString("ko-KR");
  return "가격 미정";
}
function kdCalMonthLabel(iso) {
  var p = kdCalParse(iso);
  if (!p) return "";
  return p.y + "년 " + p.m + "월";
}
// 카드 문구 다듬기 ①: 가격이 note에 한 번 더 적힌 경우(예: "¥550 일본 정가 · 1회 ¥550") 숫자만 덜어냅니다.
function kdCalNoteText(it) {
  var note = String(it.note || "").trim();
  if (!note) return "";
  var parts = note.split(/\s*·\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
  var out = [];
  parts.forEach(function (seg) {
    var s = seg;
    if (it.yen) {
      var yen = String(Number(it.yen));
      s = s.replace(new RegExp("¥\\s*" + yen.replace(".", "\\.") + "(?:\\.\\d+)?", "g"), " ");
    }
    var price = kdCalPrice(it);
    if (price && price !== "가격 미정") {
      var safe = price.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      s = s.replace(new RegExp(safe, "g"), " ");
    }
    s = s.replace(/\(\s*\)/g, " ").replace(/\s{2,}/g, " ").replace(/^[\s·,\-]+|[\s·,\-]+$/g, "").trim();
    if (s && out.indexOf(s) < 0) out.push(s);
  });
  return out.join(" · ");
}
// 카드 문구 다듬기 ②: 날짜 칸이 이미 보여주는 "12/10 발매"·"1/ 발매"·"2027년 1월 발매(일자 미정)"는 where에서 덜어냅니다.
function kdCalWhereText(it) {
  var w = String(it.where || "").trim();
  if (!w) return "";
  w = w.replace(/\s*·?\s*\d{1,2}\s*\/\s*(?:\d{1,2}\s*)?발매/g, "");
  // 2026-12-27 (#89528): "12월 4주 발매" 처럼 주차·상중하순이 붙은 월중 표기도 날짜 칸이 보여 주므로 같이 덜어냅니다.
  w = w.replace(/\s*(?:20\d{2}년\s*)?\d{1,2}월\s*(?:\d{1,2}\s*주(?:차)?\s*|(?:상순|중순|하순)\s*)?발매(?:\s*\(?\s*일자\s*미정\s*\)?)?/g, "");
  w = w.replace(/\s*·\s*·\s*/g, " · ").replace(/^\s*·\s*|\s*·\s*$/g, "");
  return w.replace(/\s{2,}/g, " ").trim();
}
// 2026-12-27 (#89528): 일자(d)가 없어 "YYYY-MM" 만 있는 일정이 전부 "일정 미정 / 월중"으로 뜨던 버그.
// where·note(·title)에 "12월 4주 발매"·"상순/중순/하순" 같은 주차 정보가 있으면 그 주차를 돌려줍니다.
//   → { key: "4주", text: "4주차", badge: "예정" }  ·  없으면 null(그때만 "일정 미정 / 월중")
function kdCalApproxWhen(it) {
  if (!it) return null;
  var sAll = String(it.where || "") + " " + String(it.note || "") + " " + String(it.title || "");
  var w = /(\d{1,2})\s*월\s*(\d{1,2})\s*주/.exec(sAll) || /(?:^|[^0-9])(\d{1,2})\s*주(?:차)?\s*(?:발매|출시|예정|판매)/.exec(sAll);
  if (w) {
    var n = Number(w[w.length - 1]);
    if (n >= 1 && n <= 5) return { key: n + "주", text: n + "주차", badge: "예정" };
  }
  var part = /(\d{1,2})\s*월\s*(상순|중순|하순)/.exec(sAll) || /(?:^|[^0-9가-힣])(상순|중순|하순)\s*(?:발매|출시|예정)/.exec(sAll);
  if (part) {
    var p = part[part.length - 1];
    return { key: p, text: p, badge: "예정" };
  }
  return null;
}
window.kdCalApproxWhen = kdCalApproxWhen;
// 이미지가 없거나 로드에 실패하면 컬러 이모지 대신 UI 톤에 맞는 모노톤 선(線) 아이콘으로 대체합니다.
var KD_CAL_ICONS = {
  lego: "<rect x='4.5' y='8' width='15' height='11' rx='2'/><path d='M8 8V6.4a1.4 1.4 0 0 1 2.8 0V8M13.2 8V6.4a1.4 1.4 0 0 1 2.8 0V8'/><path d='M4.5 13h15'/>",
  figure: "<circle cx='12' cy='7.6' r='3.1'/><path d='M6.8 20.5v-2.3a3.1 3.1 0 0 1 3.1-3.1h4.2a3.1 3.1 0 0 1 3.1 3.1v2.3'/><path d='M9.6 5.2 10.4 3.4M14.4 5.2 13.6 3.4'/>",
  gacha: "<rect x='4.5' y='9.8' width='15' height='10' rx='2'/><path d='M3.2 9.8h17.6M12 9.8v10'/><path d='M12 9.8S9.7 4.6 7.7 5.7 9.1 9.8 12 9.8ZM12 9.8s2.3-5.2 4.3-4.1S14.9 9.8 12 9.8Z'/>",
  game: "<rect x='3' y='8.2' width='18' height='9.4' rx='4.7'/><path d='M7.4 11v4.2M5.3 13.1h4.2'/><circle cx='16.4' cy='12' r='.9'/><circle cx='18.3' cy='14.2' r='.9'/>",
  card: "<rect x='4.2' y='6' width='11.6' height='15' rx='2'/><path d='M8 6V4.2a1.8 1.8 0 0 1 1.8-1.8h8a1.8 1.8 0 0 1 1.8 1.8v11a1.8 1.8 0 0 1-1.8 1.8h-2'/>"
};
function kdCalPhSvg(cat) {
  return "<span class='kdc-ph-ico'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.5' " +
    "stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + (KD_CAL_ICONS[cat] || KD_CAL_ICONS.gacha) + "</svg></span>";
}
window.kdCalThumbFail = function (img) {
  var box = img && img.parentNode;
  if (!box) return;
  // 2026-12-31 3라운드: 사진이 없거나 실패한 카드는 텅 빈 회색 박스를 남기지 않고 통째로 숨겨 글자 폭을 넓힙니다.
  box.remove();
};
function kdCalThumb(it) {
  if (it.img) {
    return `<span class="kdc-thumb"><img src="${esc(it.img)}" alt="" data-cat="${esc(it.cat || "")}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="kdCalThumbFail(this)"></span>`;
  }
  return "";
}
function kdCalCardHtml(it) {
  var st = kdCalStatus(it.d);
  var dd = kdCalDday(it.d);
  var p = kdCalParse(it.d);
  var nDiff = kdCalDayDiff(it.d);
  var urgent = nDiff !== null && nDiff >= 0 && nDiff <= 3;
  var past = nDiff !== null && nDiff < 0;
  // 2026-12-31 2라운드: 다꾸 스티커형 카운트다운 — 오늘은 D-DAY, 앞날은 D-N, 날짜 미정은 깔끔한 '미정/주차' 배지.
  var ddText = (nDiff === 0) ? "D-DAY" : dd.text;
  var cat = null;
  for (var i = 0; i < KD_CAL_CATS.length; i++) if (KD_CAL_CATS[i].id === it.cat) cat = KD_CAL_CATS[i];
  var approx = p && !p.d ? kdCalApproxWhen(it) : null;
  // 2026-12-27 (#89528): 일자 없는 월중 일정은 "월중" 대신 주차를 보여 주고(왼쪽 12월 / 4주차 / 예정), 주차 정보가 없을 때만 "월중".
  if (approx) ddText = approx.badge;
  var ddSticker = !!(p && p.d) ? " kdc-sticker" : " kdc-dday-none";
  var dateMain = p ? (p.d ? String(p.m) + "." + String(p.d) : String(p.m) + "월") : "-";
  var dateSub = p && p.d ? ["일", "월", "화", "수", "목", "금", "토"][kdCalWhen(it.d).getDay()] : (approx ? approx.text : "일정 미정");
  // '시리즈 최저가 보기' 버튼은 없앴습니다 — 실제 1:1 사전예약(제휴) 링크가 있는 상품에만 버튼을 띄웁니다.
  var pre = kdCalPre(it);
  var noteText = kdCalNoteText(it);
  var whereText = kdCalWhereText(it);
  // where가 note에 이미 들어 있으면(예: 한국닌텐도 발매 확정 + 한국닌텐도) 한 번만 보여족니다.
  if (whereText && noteText && noteText.toLowerCase().indexOf(whereText.toLowerCase()) >= 0) whereText = "";
  return `<article class="kdc${urgent ? " kdc-urgent" : ""}${past ? " kdc-past" : ""}" data-cal-id="${esc(it.search || it.title)}">` +
    `<div class="kdc-date"><b>${esc(dateMain)}</b><span>${esc(dateSub)}</span><em class="kdc-dday ${dd.cls}${ddSticker}">${esc(ddText)}</em></div>` +
    `<div class="kdc-main">` +
      `<div class="kdc-tags"><span class="kdc-status ${st.cls}">${st.text}</span>` +
        `<span class="kdc-cat"><i style="--c:${cat ? cat.color : "#6b7280"}"></i>${esc(cat ? cat.label : "")}</span>` +
        (it.tag ? `<span class="kdc-tag">${esc(it.tag)}</span>` : "") +
      `</div>` +
      `<h3 class="kdc-title">${esc(it.title)}</h3>` +
      `<div class="kdc-price"><b>${esc(kdCalPrice(it))}</b><span>${esc(noteText)}</span></div>` +
      `<div class="kdc-meta"><span class="kdc-where">${esc(whereText)}</span><button class="kdc-share" type="button" data-cal-share="${esc(it.search || it.title)}" aria-label="발매 일정 공유" title="공유">${icon("share", 14)}</button></div>` +
      (pre ? `<a class="kdc-pre" href="${esc(pre.u)}" target="_blank" rel="noopener sponsored" data-track-product="${esc(it.title)}" data-track-mall="${esc(pre.m)}" data-cta="cal_preorder" aria-label="${esc(pre.m)} 사전예약 제휴 링크 · ${esc(fmt(pre.p))}"><span class="kdc-pre-won"><span class="kdc-pre-mall">${esc(pre.m)}</span><b class="kdc-pre-price">${esc(fmt(pre.p))}</b></span><span class="kdc-pre-go">사전예약 바로가기 →</span></a>` : "") +
    `</div>` + kdCalThumb(it) + `</article>`;
}
// 캘린더 인피드 AD — 캘린더 카드와 같은 모양(날짜 칸 대신 AD 뱃지 + 오른쪽 썸네일).
function kdCalAdCardHtml(ad) {
  if (!ad) return "";
  var now = Number(ad.now) || 0, orig = Number(ad.orig) || 0;
  var pct = orig > now ? Math.round((1 - now / orig) * 100) : 0;
  var thumb = ad.thumb
    ? `<span class="kdc-thumb"><img src="${esc(ad.thumb)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="kdCalThumbFail(this)" data-cat=""></span>`
    : "";
  return `<a class="kdc kdc-ad" href="${esc(ad.url)}" target="_blank" rel="noopener sponsored" aria-label="광고">` +
    `<div class="kdc-ad-top">` +
      `<div class="kdc-main">` +
        `<div class="kdc-tags"><span class="kdc-ad-badge">AD</span><span class="kdc-ad-note">제휴 상품</span></div>` +
        `<h3 class="kdc-title">${esc(ad.title)}</h3>` +
        `<div class="kdc-price"><b>${fmt(now)}</b>${orig > now ? `<span class="kdc-ad-orig">${fmt(orig)}</span>` : ""}${pct > 0 ? `<span class="kdc-ad-pct">${pct}%</span>` : ""}</div>` +
      `</div>` + thumb +
    `</div>` +
    `<span class="kdc-ad-btn">최저가 보기</span>` +
  `</a>`;
}
// 남성 모드 캘린더 AD에서 빼 둘 여성 캐릭터 굿즈(실바니안·산리오·치이카와 등).
const FEM_CAL_MALE_SKIP_RE = /산리오|시나모롤|쿠로미|마이멜로디|헬로키티|포차코|폼폼푸린|치이카와|먼작귀|하치와레|몬치치|실바니안|젤리캣|라부부|팝마트|크라이베이비|티니핑|세일러문|카드캡터/i;
function kdCalAdPool() {
  var fem = !!(window.kdFemaleMode && window.kdFemaleMode());
  var pool = [];
  function pushAd(c) {
    if (!c || !c.key || !c.url) return;
    for (var i = 0; i < pool.length; i++) if (pool[i].key === c.key) return;
    pool.push(c);
  }
  try {
    // 여성 모드 전용 제휴 5종은 여성 모드에서만 씁니다(남성 모드에 실바니안·산리오 AD가 남던 문제).
    if (fem && typeof FEM_HOT_AFFILIATE !== "undefined" && FEM_HOT_AFFILIATE.length) {
      FEM_HOT_AFFILIATE.forEach(function (x) {
        pushAd({ key: "cal-" + x.id, title: x.title, now: x.now, orig: x.orig, thumb: x.thumb, url: x.link });
      });
    }
    if (typeof adCandidates === "function") {
      // 여성 모드: 수수료가 붙는 실시간 여성 굿즈까지 후보로 넣어 같은 AD만 반복되지 않게 합니다.
      // 남성 모드: 지금까지처럼 남성 제휴 상품(레고·건프라·PC 등)만 — 실시간 목록은 섞지 않습니다.
      var livePool = fem && typeof allItems === "function" ? allItems() : [];
      var buckets = adCandidates([], { cat: "all", sub: "전체", sub3: "전체", pool: livePool });
      buckets.forEach(function (b) {
        b.forEach(function (c) {
          if (!c || !c.url) return;
          // 남성 모드에 여성 캐릭터 굿즈가 섞이지 않게 한 번 더 거릅니다(모드 토글 버그, 2026-12-08).
          if (!fem && FEM_CAL_MALE_SKIP_RE.test(String(c.title || ""))) return;
          // 수수료가 안 붙는 일반 몰 상품 페이지는 AD로 내보내지 않습니다(여성 실시간 후보).
          if (fem && !KD_EARN_URL_RE.test(String(c.url))) return;
          pushAd(c);
        });
      });
      // 여성 모드는 제휴 5종 + 실시간 12종까지만(같은 상품이 화면마다 반복되지 않게).
      if (fem && pool.length > 17) pool.length = 17;
    }
  } catch (e) {}
  return pool;
}
function kdCalAds(n) {
  var pool = kdCalAdPool();
  if (!pool.length || n < 1) return [];
  var out = [], bag = shuffledCopy(pool), guard = 0;
  while (out.length < n && guard < n * 6 + 40) {
    guard += 1;
    if (!bag.length) bag = shuffledCopy(pool);
    var next = bag.shift();
    if (!next) break;
    if (pool.length > 1 && out.length && next.key === out[out.length - 1].key) { bag.push(next); continue; }
    out.push(next);
  }
  return out;
}
function kdCalRenderCats() {
  var host = document.getElementById("kdCalCats");
  if (!host) return;
  // 남녀 모드 모두 같은 순서(가챠·쿠지가 앞, 레고가 뒤)로 보여 줍니다.
  var cats = KD_CAL_CATS.slice();
  var cur = window.__kdCalCat || "all";
  host.innerHTML = cats.map(function (c) {
    return `<button type="button" class="kdcal-f${c.id === cur ? " on" : ""}" data-calcat="${c.id}">${esc(c.label)}</button>`;
  }).join("");
}
// 220건 넘는 일정을 한 번에 DOM에 그리면 모바일에서 버벅거리므로,
// 처음엔 40건만 그리고 '더 보기'로 60건씩 이어 붙입니다.
var KD_CAL_PAGE = 40;
var KD_CAL_STEP = 60;
function kdCalAppendHtml(host, html) {
  if (!html) return;
  var tmp = document.createElement("div");
  tmp.innerHTML = html;
  var frag = document.createDocumentFragment();
  while (tmp.firstChild) frag.appendChild(tmp.firstChild);
  host.appendChild(frag);
}
function kdCalPaint(reset) {
  var host = document.getElementById("kdCalList");
  if (!host) return;
  var parts = window.__kdCalParts || [];
  var more = document.getElementById("kdCalMore");
  if (!parts.length) {
    host.innerHTML = `<div class="empty-box" style="padding:28px 0;text-align:center;">해당 카테고리의 발매 일정이 없습니다.</div>`;
    if (more) more.parentNode.style.display = "none";
    return;
  }
  var start = reset ? 0 : (window.__kdCalPartShown || 0);
  var shownCards = reset ? 0 : (window.__kdCalCardShown || 0);
  var allowed = reset ? KD_CAL_PAGE : shownCards + KD_CAL_STEP;
  var html = [], i = start;
  for (; i < parts.length; i++) {
    var p = parts[i];
    if (p.card && shownCards >= allowed) break;
    html.push(p.h);
    if (p.card) shownCards += 1;
  }
  window.__kdCalPartShown = i;
  window.__kdCalCardShown = shownCards;
  var chunk = html.join("");
  if (reset) host.innerHTML = chunk;
  else kdCalAppendHtml(host, chunk);
  if (more) {
    var left = (window.__kdCalTotalCards || 0) - shownCards;
    more.parentNode.style.display = left > 0 ? "block" : "none";
    more.textContent = "발매 일정 더 보기 (" + left + "건)";
  }
}
function kdCalRender() {
  var host = document.getElementById("kdCalList");
  if (!host) return;
  var cat = window.__kdCalCat || "all";
  var fem = !!(window.kdFemaleMode && window.kdFemaleMode());
  // 이미 출시된 상품은 목록·건수에서 제외하고 앞으로 나올 일정만 보여 줍니다.
  var todayKST = kdCalToday();
  var upcoming = KD_CAL_DATA.filter(function (it) { return kdCalUpcoming(it, todayKST); });
  var rows = upcoming.filter(function (it) { return cat === "all" || it.cat === cat; });
  var countEl = document.getElementById("kdCalCount");
  // 2026-12-22 QA: 분류 필터를 고르면 상단 건수도 그 분류의 건수로 바꿉니다(전체 건수와 헷갈리지 않게).
  if (countEl) countEl.textContent = String(cat === "all" ? upcoming.length : rows.length);
  var totalEl = document.getElementById("kdCalTotal");
  // 2026-12-27: 상단 '전체 N건'도 지난 일정(지난 날짜·지난 주차)을 뺀 실제 표시 유효 건수(upcoming)와 일치시킵니다.
  if (totalEl) totalEl.textContent = String(upcoming.length);
  var rangeEl = document.getElementById("kdCalRange");
  if (rangeEl) {
    var months = upcoming.map(function (x) { return String(x.d || "").slice(0, 7); }).filter(Boolean).sort();
    if (months.length) rangeEl.textContent = kdCalMonthLabel(months[0] + "-01") + " ~ " + kdCalMonthLabel(months[months.length - 1] + "-01");
  }
  function keyOf(it) {
    var p = kdCalParse(it.d);
    return p ? p.y + "-" + ("0" + p.m).slice(-2) : "";
  }
  function femRank(it) {
    // 여성 모드에서 같은 날짜 안의 순서만 자연스럽게: 가챠·쿠지 → 산리오/치이카와/실바니안 → 나머지
    var t = String(it.title || "");
    if (it.cat === "gacha") return 0;
    if (/산리오|치이카와|실바니안/.test(t)) return 1;
    if (it.cat === "doll") return 1;
    return 2;
  }
  function sortRows(a, b) {
    var pa = kdCalParse(a.d) || { y: 9999, m: 99, d: 99 };
    var pb = kdCalParse(b.d) || { y: 9999, m: 99, d: 99 };
    if (pa.y !== pb.y) return pa.y - pb.y;
    if (pa.m !== pb.m) return pa.m - pb.m;
    if (pa.d !== pb.d) return (pa.d || 99) - (pb.d || 99);
    if (fem) {
      var ra = femRank(a), rb = femRank(b);
      if (ra !== rb) return ra - rb;
    }
    return String(a.title).localeCompare(String(b.title));
  }
  // 남녀 모드 모두 월별 날짜순으로만 쭉 이어서 보여 줍니다(별도 인기 그룹 없음).
  var all = rows.slice().sort(sortRows);
  var monthKeys = [];
  all.forEach(function (it) { var k = keyOf(it); if (monthKeys.indexOf(k) < 0) monthKeys.push(k); });
  monthKeys.sort();
  // 7건마다 1칸씩 인피드 AD — 필터를 바꿔도 끊기지 않고 끝까지 이어집니다.
  var adSlots = Math.floor(all.length / 7);
  var ads = kdCalAds(adSlots);
  var parts = [], cardIdx = 0, adIdx = 0;
  monthKeys.forEach(function (k) {
    var groupRows = all.filter(function (it) { return keyOf(it) === k; });
    parts.push({ h: `<div class="kdcal-mhead"><b>${esc(kdCalMonthLabel(k + "-01"))}</b><span>${groupRows.length}건</span></div>` });
    groupRows.forEach(function (it) {
      parts.push({ h: kdCalCardHtml(it), card: true });
      cardIdx += 1;
      if (cardIdx % 7 === 0 && ads[adIdx]) {
        parts.push({ h: kdCalAdCardHtml(ads[adIdx]), ad: true });
        adIdx += 1;
      }
    });
  });
  window.__kdCalParts = parts;
  window.__kdCalTotalCards = cardIdx;
  kdCalPaint(true);
}
// 자정(KST)이 지나 날짜가 바뀌면 목록을 다시 그립니다.
// → 당일 발매 카드는 그날 23:59까지 '오늘 발매'로 남고, 다음 날 0시에 캘린더에서 빠집니다.
//   (탭을 켜 둔 채로 날짜가 넘어가도 어제 카드가 '오늘 발매'로 남아 있지 않게)
function kdCalDayKey() {
  var t = kdCalToday();
  return t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2);
}
window.kdCalTick = function () {
  var k = kdCalDayKey();
  var prev = window.__kdCalDayKey || "";
  window.__kdCalDayKey = k;
  if (!prev || prev === k) return;
  if (!window.__kdCalMode) return;   // 다른 탭을 보고 있으면 kdCalOpen()이 어차피 새로 그립니다.
  try { kdCalRenderCats(); kdCalRender(); } catch (e) {}
};
try {
  window.__kdCalDayKey = kdCalDayKey();
  setInterval(function () { try { window.kdCalTick(); } catch (e) {} }, 30000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { try { window.kdCalTick(); } catch (e) {} } });
  window.addEventListener("focus", function () { try { window.kdCalTick(); } catch (e) {} });
} catch (e) {}
// 카드 클릭: 사전예약(제휴) 버튼만 실제 링크로 나가고, 카드 본문을 눌러도 검색으로 이동하지 않습니다.
(function () {
  document.addEventListener("click", function (e) {
    if (!document.getElementById("kdCal")) return;
    // 상품 사진을 누르면 검색으로 넘어가지 않고 그 사진만 크게 띄웁니다.
    var thumb = e.target && e.target.closest ? e.target.closest(".kdc-thumb") : null;
    if (thumb) {
      var card = thumb.closest(".kdc");
      var img = thumb.querySelector("img");
      if (card && !card.classList.contains("kdc-ad") && img && img.getAttribute("src")) {
        e.preventDefault();
        e.stopPropagation();
        var t = card.querySelector(".kdc-title");
        kdCalLightbox(img.getAttribute("src"), t ? t.textContent : "");
      }
      return;
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target && e.target.classList && e.target.classList.contains("kdc")) {
      e.preventDefault();
      var preA = e.target.querySelector("a.kdc-pre");
      if (preA && preA.href) { preA.click(); return; }   // 사전예약 카드는 Enter로도 제휴 링크
    }
  });
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("#kdCalMore") : null;
    if (b) {
      e.preventDefault();
      try { if (window.kdTrack) window.kdTrack("cal_click", { kind: "more", cat: String(window.__kdCalCat || "all"), mode: window.kdModeName ? window.kdModeName() : "male" }); } catch (e) {}
      kdCalPaint(false);
    }
  });
})();
// ── 오픈런 일정 1초 공유 (2026-12-09 beta) ────────────────────────────
// 다가오는 일정 5건을 '날짜 · 상품명'으로 줄 세워 요약 + 링크를 한 번에 보냅니다.
// 휴대폰은 OS 공유 시트(카톡·문자)로, PC·인앱 브라우저는 클립보드 복사로 떨어집니다.
(function () {
  function kdOpenRunSummary() {
    var today = kdCalToday();
    var all = (Array.isArray(KD_CAL_DATA) ? KD_CAL_DATA : []).filter(function (it) { return kdCalUpcoming(it, today); });
    all.sort(function (a, b) {
      var pa = kdCalParse(a.d) || { y: 9999, m: 99, d: 99 };
      var pb = kdCalParse(b.d) || { y: 9999, m: 99, d: 99 };
      return (pa.y - pb.y) || (pa.m - pb.m) || ((pa.d || 99) - (pb.d || 99));
    });
    var pick = all.slice(0, 5);
    if (!pick.length) return null;
    var lines = pick.map(function (it) {
      var p = kdCalParse(it.d) || {};
      var when = p.m ? (p.m + "." + (p.d || "")) : "일정 미정";
      var dd = null;
      try { dd = kdCalDayDiff(it.d); } catch (e) {}
      var tag = dd === 0 ? " · 오늘" : (dd > 0 ? " · D-" + dd : "");
      return "· " + when + tag + " " + String(it.title || "");
    });
    var first = pick[0];
    var key = String(first.search || first.title || "");
    var link = "";
    try {
      link = window.kdShareUrl ? window.kdShareUrl({ cal: key }) : (location.origin + "/?cal=" + encodeURIComponent(key));
    } catch (e) { link = location.origin + "/"; }
    var head = "키덜트드롭 오픈런 일정 " + pick.length + "건";
    if (all.length > pick.length) head += " (외 " + (all.length - pick.length) + "건)";
    return { title: head, text: head + "\n" + lines.join("\n") + "\n\n" + link, url: link };
  }
  function kdShareTextOrCopy(title, text) {
    var copied = function () {
      kdCopyText(text).then(function () {
        showToast("오픈런 일정 요약과 링크를 복사했어요 · 붙여넣기로 공유하세요");
      }).catch(function () {
        showToast("복사에 실패했어요. 캘린더를 열어 두고 화면을 캡처해 주세요");
      });
    };
    var touch = false;
    try { touch = (navigator.maxTouchPoints || 0) > 0 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ""); } catch (e) {}
    if (navigator.share && touch) {
      try {
        navigator.share({ title: title, text: text }).catch(function (err) {
          if (err && (err.name === "AbortError" || err.name === "NotAllowedError")) return;
          copied();
        });
        return;
      } catch (e2) {}
    }
    copied();
  }
  window.kdShareOpenRun = function () {
    var s = null;
    try { s = kdOpenRunSummary(); } catch (e) {}
    if (!s) { try { showToast("아직 예정된 오픈런 일정이 없어요"); } catch (e2) {} return; }
    kdShareTextOrCopy(s.title, s.text);
    try { if (window.kdTrack) window.kdTrack("cal_click", { kind: "share_openrun", cat: String(window.__kdCalCat || "all"), mode: window.kdModeName ? window.kdModeName() : "male" }); } catch (e3) {}
  };
  function wireCalShareAll() {
    var b = document.getElementById("kdCalShareAll");
    if (!b || b.__kdWired) return;
    b.__kdWired = true;
    b.addEventListener("click", function (e) { e.preventDefault(); window.kdShareOpenRun(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wireCalShareAll);
  else wireCalShareAll();
})();

window.kdCalOpen = function () {
  if (!kdBeta2()) return;
  try { if (window.kdEnsureCalData) window.kdEnsureCalData(); } catch (eCalLazy) {}
  if (window.kdCloseMap) window.kdCloseMap();
  window.__kdCalMode = true;
  // 탭을 옮겨 와도 검색창 문구가 지난 탭(중고·지도) 것으로 남지 않게 상품 검색으로 되돌립니다.
  var qCal = document.getElementById("q");
  if (qCal) qCal.placeholder = (window.kdFemaleMode && window.kdFemaleMode()) ? "산리오 · 가챠 · 인형 최저가 검색" : "레고 · 컴퓨터 · 피규어 최저가 검색";
  try { document.documentElement.classList.add("cal-mode"); } catch (e) {}
  var sec = document.getElementById("kdCal"); if (sec) sec.classList.add("open");
  var top3 = document.querySelector(".top3-sec"); if (top3) top3.style.display = "none";
  var list = document.getElementById("list"); if (list) list.style.display = "none";
  var more = document.getElementById("liveMoreWrap"); if (more) more.style.display = "none";
  var meta = document.querySelector(".list-meta"); if (meta) meta.style.display = "none";
  var favHead = document.getElementById("favHead"); if (favHead) favHead.hidden = true;
  var ft = document.getElementById("favTracker"); if (ft) ft.hidden = true;
  // 2026-12-12: 캘린더에서도 찜 카드·띠배너가 남지 않게 한 곳에서 같이 정리합니다.
  try { if (window.kdSyncFavCards) window.kdSyncFavCards(); } catch (eFC3) {}
  try { if (window.kdRenderHotBand) window.kdRenderHotBand(); } catch (eHB3) {}
  try { if (window.kdApplyFavCartPane) window.kdApplyFavCartPane(); } catch (eFCP2) {}
  var usedBar = document.getElementById("usedBar"); if (usedBar) usedBar.hidden = true;
  var sub1 = document.getElementById("subchips"); if (sub1) sub1.style.display = "none";
  var sub2 = document.getElementById("subsubchips"); if (sub2) sub2.style.display = "none";
  Array.prototype.forEach.call(document.querySelectorAll(".chips .chip"), function (c) { c.classList.remove("active"); });
  if (typeof setNavActive === "function") setNavActive("cal");
  if (typeof kdSyncListChrome === "function") kdSyncListChrome();
  // 2026-12-12 탭 전환 렉: 같은 카테고리·같은 날·같은 모드면 471건 HTML을 다시 만들지 않습니다.
  var calSig = [window.__kdCalCat || "all", kdCalToday(),
    (window.kdFemaleMode && window.kdFemaleMode()) ? "f" : "m"].join("|");
  var calHost = document.getElementById("kdCalList");
  if (window.__kdCalSig === calSig && window.__kdCalParts && calHost && calHost.children.length) {
    // 이미 그려 둔 목록 그대로(보던 더 보기 위치도 유지)
  } else {
    kdCalRenderCats();
    kdCalRender();
    window.__kdCalSig = calSig;
  }
  window.__kdView = "cal";
  try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e3) {}
  // 렌더 직후 높이가 바뀌며 iOS Safari가 살짝 남겨 두는 스크롤도 확실히 맨 위로
  setTimeout(function () { try { window.scrollTo(0, 0); } catch (e4) {} }, 80);
};
window.kdCalClose = function () {
  if (!window.__kdCalMode) return;
  window.__kdCalMode = false;
  // 2026-12-27 P0: 캘린더를 닫을 때 ?tab=calendar·#calendar 를 주소에서 지웁니다(새로고침 튕김 방지).
  try { if (window.kdCleanViewUrl) window.kdCleanViewUrl(); } catch (eCC) {}
  try { document.documentElement.classList.remove("cal-mode"); } catch (e) {}
  var sec = document.getElementById("kdCal"); if (sec) sec.classList.remove("open");
  var list = document.getElementById("list"); if (list) list.style.display = "";
  var meta = document.querySelector(".list-meta"); if (meta) meta.style.display = "";
  var usedBar = document.getElementById("usedBar");
  if (usedBar) usedBar.hidden = !document.documentElement.classList.contains("used-mode");
  var sub1 = document.getElementById("subchips"); if (sub1) sub1.style.display = "";
  var sub2 = document.getElementById("subsubchips"); if (sub2) sub2.style.display = "";
  if (typeof kdSyncListChrome === "function") kdSyncListChrome();
  try { if (window.kdSyncFavCards) window.kdSyncFavCards(); } catch (eFC4) {}
  try { if (window.kdRenderHotBand) window.kdRenderHotBand(); } catch (eHB4) {}
};
// 상품 사진 크게 보기 — 카드 이동 없이 사진만 띄우고, 닫기 버튼·바깥 클릭·ESC로 닫습니다.
function kdCalLightbox(src, caption) {
  if (!src) return;
  var box = document.getElementById("kdLightbox");
  if (!box) {
    box = document.createElement("div");
    box.id = "kdLightbox";
    box.className = "kd-lbx";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "상품 사진 크게 보기");
    box.innerHTML = '<button type="button" class="kd-lbx-close" aria-label="닫기">✕</button><img alt="" decoding="async" referrerpolicy="no-referrer"><div class="kd-lbx-cap"></div>';
    document.body.appendChild(box);
    box.addEventListener("click", function (e) {
      if (e.target === box || (e.target.closest && e.target.closest(".kd-lbx-close"))) kdCalLightboxClose();
    });
  }
  var img = box.querySelector("img");
  var cap = box.querySelector(".kd-lbx-cap");
  if (img) img.src = src;
  if (cap) cap.textContent = caption || "";
  box.classList.add("open");
  try { document.documentElement.style.overflow = "hidden"; } catch (e2) {}
}
function kdCalLightboxClose() {
  var box = document.getElementById("kdLightbox");
  if (box) box.classList.remove("open");
  try { document.documentElement.style.overflow = ""; } catch (e2) {}
}
window.kdCalLightbox = kdCalLightbox;
document.addEventListener("keydown", function (e) { if (e.key === "Escape") kdCalLightboxClose(); });

window.kdCalSearch = function (q) {
  var kw = String(q || "").trim();
  if (!kw) return;
  try { if (window.kdTrack) window.kdTrack("cal_click", { kind: "card", q: kw.slice(0, 120), mode: window.kdModeName ? window.kdModeName() : "male" }); } catch (e) {}
  if (typeof kdTrack === "function") { try { kdTrack("search", { q: kw.slice(0, 160), cat: "", sub: "", source: "calendar" }); } catch (e) {} }
  if (window.kdCalClose) window.kdCalClose();
  // 중·소분류로 들어가지 않고 '순수 검색 결과'로만 넘깁니다(직전 카테고리 칩·소분류 초기화).
  try { activeCat = "hot"; activeSub = "전체"; activeSub3 = "전체"; displayLimit = 20; } catch (e0) {}
  try { if (typeof state === "object" && state) { state.cat = "all"; state.sub = "전체"; state.sub3 = "전체"; } } catch (e1) {}
  goHomeTab();
  try {
    activeCat = "hot"; activeSub = "전체"; activeSub3 = "전체"; displayLimit = 20;
    document.querySelectorAll(".chip").forEach(function (c) { c.classList.toggle("active", c.dataset.cat === "hot"); });
    ["subchips", "subsubchips"].forEach(function (id) {
      var box = document.getElementById(id);
      if (box) { box.classList.remove("show"); box.innerHTML = ""; }
    });
  } catch (e2) {}
  var el = document.getElementById("q");
  if (el) el.value = kw;
  try { pushRecentSearch(kw); } catch (e) {}
  try { closeSearchDrop(); } catch (e) {}
  runLiveSearch(kw, 1);
  if (typeof showToast === "function") showToast("‘" + kw + "’ 최저가를 찾고 있어요");
  try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e2) {}
};

// 캘린더 카테고리 필터는 한 번만 위임으로 묶습니다.
document.addEventListener("click", function (e) {
  var f = e.target.closest ? e.target.closest(".kdcal-f") : null;
  if (f) {
    window.__kdCalCat = f.getAttribute("data-calcat") || "all";
    try { if (window.kdTrack) window.kdTrack("cal_click", { kind: "filter", cat: String(window.__kdCalCat), mode: window.kdModeName ? window.kdModeName() : "male" }); } catch (e) {}
    kdCalRenderCats();
    kdCalRender();
  }
});

// ═════════════════════════════════════════════════════════════════════════
// ── 찜 · 컬렉션 시세 트래커 (정식 오픈)
// ═════════════════════════════════════════════════════════════════════════
function kdLowOf(it) {
  try {
    var raw = localStorage.getItem("kd_low_" + it.id);
    if (raw) {
      var o = JSON.parse(raw);
      if (o && Number(o.now) > 0) return { now: Number(o.now), at: Number(o.at) || 0 };
    }
  } catch (e) {}
  return { now: Number(it.now) || 0, at: 0 };
}
function kdFavItems() { return allItems().filter(function (it) { return it && it.id && isFaved(it.id); }); }

// 찜한 순간의 최저가를 기록해 두고, 지금 최저가와 비교해 변동을 보여 줍니다.
function kdFavInfo(id) {
  try {
    var raw = localStorage.getItem("kd_favinfo_" + id);
    if (raw) {
      var o = JSON.parse(raw);
      if (o && Number(o.price) > 0) return { price: Number(o.price), at: Number(o.at) || 0 };
    }
  } catch (e) {}
  return null;
}
function kdRememberFavPrice(id, price) {
  var p = Number(price) || 0;
  if (!id || p <= 0) return null;
  var o = { price: p, at: Date.now() };
  try { localStorage.setItem("kd_favinfo_" + id, JSON.stringify(o)); } catch (e) {}
  return o;
}
// 찜은 했는데 담은 시점 가격이 기록되지 않은 상품은 지금 가격을 기준으로 채워 둡니다.
function kdEnsureFavPrices() {
  kdFavItems().forEach(function (it) {
    if (kdFavInfo(it.id)) return;
    var low = kdLowOf(it);
    kdRememberFavPrice(it.id, low.now || Number(it.now) || 0);
  });
}
function kdFavDeltaParts(it) {
  var info = kdFavInfo(it.id);
  if (!info || !info.price) return null;
  var now = kdLowOf(it).now || Number(it.now) || 0;
  if (!now) return null;
  var d = now - info.price;
  var pct = info.price > 0 ? Math.round((Math.abs(d) / info.price) * 1000) / 10 : 0;
  return { d: d, pct: pct, now: now, base: info.price };
}
function kdFavDeltaHtml(it) {
  var p = kdFavDeltaParts(it);
  if (!p) return "";
  if (!p.d) return `<div class="fav-delta same">담았을 때와 가격 동일</div>`;
  if (p.d < 0) return `<div class="fav-delta down">담았을 때 대비 ▼ ${fmt(Math.abs(p.d))} (${p.pct}%)</div>`;
  return `<div class="fav-delta up">담았을 때 대비 ▲ ${fmt(p.d)} (+${p.pct}%)</div>`;
}
function kdFmtTime(ts) {
  if (!ts) return "";
  var d = new Date(ts);
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}
function renderFavTracker() {
  var box = document.getElementById("favTracker");
  if (!box) return;
  if (!kdFavCardsOn()) { box.hidden = true; return; }
  kdEnsureFavPrices();
  var list = kdFavItems();
  var nowSum = 0, addSum = 0;
  list.forEach(function (it) {
    var low = kdLowOf(it);
    var now = low.now || Number(it.now) || 0;
    var info = kdFavInfo(it.id);
    if (now > 0) nowSum += now;
    addSum += (info && info.price > 0) ? info.price : now;
  });
  var d = nowSum - addSum;
  var pct = addSum > 0 ? Math.round((Math.abs(d) / addSum) * 1000) / 10 : 0;
  var pnl;
  if (!list.length) pnl = `<div class="ft-pnl dim">찜한 상품을 담으면 담은 날 가격과 비교해 드려요</div>`;
  else if (!d) pnl = `<div class="ft-pnl dim">담았을 때와 가격 동일 (실시간 새로고침으로 변동 확인)</div>`;
  else if (d < 0) pnl = `<div class="ft-pnl down">담았을 때보다 ▼ ${fmt(Math.abs(d))} (${pct}%) 빠졌어요</div>`;
  else pnl = `<div class="ft-pnl up">담았을 때보다 ▲ ${fmt(d)} (+${pct}%) 올랐어요</div>`;
  box.innerHTML = `<div class="ft-head"><div class="ft-title">내 찜 시세</div>` +
    `<button type="button" class="ft-refresh" id="ftRefresh">${icon("refresh", 11)}새로고침</button></div>` +
    `<div class="ft-total"><b>${fmt(nowSum)}</b><span>지금 최저가 합계</span></div>` +
    pnl +
    `<div class="ft-stats">` +
      `<div class="ft-stat"><span>담았을 때</span><b>${addSum ? fmt(addSum) : "-"}</b></div>` +
      `<div class="ft-stat"><span>지금</span><b>${fmt(nowSum)}</b></div>` +
      `<div class="ft-stat"><span>찜</span><b>${list.length}개</b></div>` +
    `</div>`;
  box.hidden = false;
  var btn = document.getElementById("ftRefresh");
  if (btn) btn.onclick = function () { kdRefreshFavPrices(); };
}
// 2026-12-12 사용자 제보(IMG_5418): 지도·캘린더·키덜트존으로 넘어가도 '내 찜 시세' 카드와
// '찜한 상품 N개' 머리가 남아 겹쳐 보였습니다. 찜 화면일 때만 보이게 한 곳에서 판단합니다.
function kdFavCardsOn() {
  try {
    if (typeof kdBeta2 === "function" && !kdBeta2()) return false;
    if (activeCat !== "fav" || usedMode) return false;
    if (window.__kdMapMode || window.__kdCalMode) return false;
    if (document.documentElement.classList.contains("gal-mode")) return false;
    return true;
  } catch (e) { return false; }
}
window.kdSyncFavCards = function () {
  try {
    var on = kdFavCardsOn();
    var fh = document.getElementById("favHead");
    if (fh) fh.hidden = !on;
    if (on) { try { renderFavTracker(); } catch (eR) {} return; }
    var ft = document.getElementById("favTracker");
    if (ft) ft.hidden = true;
  } catch (e) {}
};
function kdTitleMatch(a, b) {
  var na = String(a || "").toLowerCase().replace(/[^0-9a-z가-힣]/g, "");
  var nb = String(b || "").toLowerCase().replace(/[^0-9a-z가-힣]/g, "");
  if (!na || !nb) return false;
  if (na.indexOf(nb) >= 0 || nb.indexOf(na) >= 0) return true;
  var q = nb.slice(0, 10);
  return q.length >= 6 && na.indexOf(q) >= 0;
}
window.kdRefreshFavPrices = function () {
  var list = kdFavItems();
  if (!list.length) { showToast("찜한 상품이 없습니다"); return; }
  var btn = document.getElementById("ftRefresh");
  if (btn) { btn.disabled = true; btn.innerHTML = icon("refresh", 11) + "확인 중…"; }
  var queue = list.slice(), ok = 0, done = 0, failed = 0, finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    renderFavTracker();
    showToast(ok ? "찜한 " + ok + "개 상품 최저가를 새로고침했어요" : "최저가를 불러오지 못했어요. 잠시 후 다시 시도해 주세요");
    render();
    var b = document.getElementById("ftRefresh");
    if (b) { b.disabled = false; b.innerHTML = icon("refresh", 11) + "새로고침"; }
  }
  function next() {
    var it = queue.shift();
    if (!it) { finish(); return; }
    var q = String(it.title || "").slice(0, 60);
    fetch("/api/search?q=" + encodeURIComponent(q) + "&page=1")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var best = 0;
        var rows = (d && d.items) || [];
        rows.forEach(function (x) {
          var n = Number(x && x.now) || 0;
          if (!n) return;
          if (!kdTitleMatch(x.title, it.title)) return;
          if (!best || n < best) best = n;
        });
        if (best > 0) {
          try { localStorage.setItem("kd_low_" + it.id, JSON.stringify({ now: best, at: Date.now() })); } catch (e) {}
          ok++;
        } else failed++;
      })
      .catch(function () { failed++; })
      .then(function () { done++; if (done % 3 === 0) renderFavTracker(); next(); });
  }
  for (var i = 0; i < Math.min(3, queue.length); i++) next();
};

// 찜 카드에 '담았을 때 대비' 변동 한 줄을 붙입니다(찜 탭·베타에서만).
var _kdCardHtmlBeforeFav = cardHtml;
cardHtml = function (it, idx) {
  var html = _kdCardHtmlBeforeFav(it, idx);
  if (!kdBeta2() || activeCat !== "fav" || usedMode) return html;
  var badge = kdFavDeltaHtml(it);
  if (!badge) return html;
  return html.replace(/<\/div>\s*<\/article>\s*$/, badge + "</div></article>");
};

/* 2026-12-31 2라운드: 스크롤하면 상단 헤더에 0.5px 헤어라인(반투명 블러는 CSS가 담당) */
(function () {
  var tb = document.querySelector(".topbar");
  if (!tb) return;
  var raf = 0;
  function tick() {
    raf = 0;
    tb.classList.toggle("kd-scrolled", (window.scrollY || window.pageYOffset || 0) > 6);
  }
  window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  tick();
})();

document.getElementById("bottomNav").addEventListener("click", e => {
  const btn = e.target.closest(".nav-btn");
  if (!btn) return;
  const nav = btn.dataset.nav;
  // 탭 전환 직후 보이는 섹션만 부드럽게 떠오르게(동기 작업은 그대로, 모션만 추가)
  try { if (window.kdTabIn) window.kdTabIn(); } catch (e0) {}
  // 2026-12-31 2라운드: 최저가는 '신품 최저가' 탭 하나 — 중고는 세그먼트(신품|중고)로 전환합니다.
  if (nav === "home") return goHomeTab();
  if (nav === "used") return goUsedTab();
  if (nav === "map") {
    if (window.__kdMapMode) { try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e2) {} return; }
    if (window.kdOpenMap) return window.kdOpenMap();
    return;
  }
  if (nav === "cal") {
    if (window.__kdCalMode) { try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e3) {} return; }
    if (window.kdCalOpen) return window.kdCalOpen();
    return;
  }
  if (nav === "collex") { if (window.kdCollexOpen) return window.kdCollexOpen(); return; }
  if (nav === "fav") return goFavTab();
  if (nav === "cart") return openCartModal();
  if (nav === "me") return openMeModal();
});

document.getElementById("chips").addEventListener("click", e => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  if (window.kdCloseMap) window.kdCloseMap();
  activeCat = btn.dataset.cat;
  activeSub = "전체";
  activeSub3 = "전체";
  displayLimit = 20;
  try { if (btn.dataset.cat === "hot") kdResetHomePin(); } catch (eHP) {}
  kdBeginViewLoad();
  kdCleanViewUrl(usedMode ? "#used" : "");
  setNavActive("home"); // 2026-12-31 2라운드: 최저가 탭 하나 안에서 신품|중고 세그먼트로 나눕니다.
  document.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c === btn));
  try { btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" }); } catch (e) {}
  try { if (window.kdTrack) window.kdTrack("chip_click", { cat: String(activeCat || ""), sub: "전체", sub3: "전체", mode: window.kdModeName ? window.kdModeName() : "male", tab: usedMode ? "used" : "home" }); } catch (e) {}
  applyCatUI();
  renderSubchips();
  render();
  triggerCatLive();
});

document.getElementById("subchips").addEventListener("click", e => {
  const btn = e.target.closest(".subchip");
  if (!btn) return;
  activeSub = btn.dataset.sub;
  activeSub3 = "전체";
  displayLimit = 20;
  kdBeginViewLoad();
  document.querySelectorAll("#subchips .subchip").forEach(c => c.classList.toggle("active", c === btn));
  try { btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" }); } catch (e) {}
  try { if (window.kdTrack) window.kdTrack("chip_click", { cat: String(activeCat || ""), sub: String(activeSub || ""), sub3: "전체", mode: window.kdModeName ? window.kdModeName() : "male", tab: usedMode ? "used" : "home" }); } catch (e) {}
  renderSubchips();
  render();
  // 2026-12-12 2차 QA: 하위 칩을 고르면 핫딜 TOP5 줄도 그 분류로 다시 그립니다.
  try { renderTop3(); } catch (eTop) {}
  try { if (window.kdRefreshTopDrop) window.kdRefreshTopDrop(); } catch (eDrop) {}
  triggerCatLive();
});

document.getElementById("subsubchips").addEventListener("click", e => {
  const btn = e.target.closest(".subchip");
  if (!btn) return;
  activeSub3 = btn.dataset.sub3;
  displayLimit = 20;
  kdBeginViewLoad();
  document.querySelectorAll("#subsubchips .subchip").forEach(c => c.classList.toggle("active", c === btn));
  try { btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" }); } catch (e) {}
  try { if (window.kdTrack) window.kdTrack("chip_click", { cat: String(activeCat || ""), sub: String(activeSub || ""), sub3: String(activeSub3 || ""), mode: window.kdModeName ? window.kdModeName() : "male", tab: usedMode ? "used" : "home" }); } catch (e) {}
  render();
  try { renderTop3(); } catch (eTop3) {}
  try { if (window.kdRefreshTopDrop) window.kdRefreshTopDrop(); } catch (eDrop3) {}
  triggerCatLive();
});

// 카테고리 가로 스크롤 힌트: 오른쪽에 더 있을 때만 페이드 + 화살표를 보여 준다.
function updateChipsHint() {
  const el = document.getElementById("chips");
  const wrap = document.getElementById("catScroll");
  if (!el || !wrap) return;
  const remain = el.scrollWidth - el.clientWidth - Math.max(0, el.scrollLeft);
  wrap.classList.toggle("more", remain > 8);
  el.classList.toggle("left-fade", el.scrollLeft > 4);
}
document.getElementById("chips").addEventListener("scroll", updateChipsHint, { passive: true });
// 중분류·소분류 알약 줄도 스크롤 상태에 따라 왼쪽 페이드를 켠다.
["subchips", "subsubchips"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("scroll", () => el.classList.toggle("left-fade", el.scrollLeft > 4), { passive: true });
});
document.getElementById("chipsMore").addEventListener("click", () => {
  const el = document.getElementById("chips");
  el.scrollBy({ left: Math.max(140, Math.round(el.clientWidth * 0.72)), behavior: "smooth" });
});
window.addEventListener("resize", updateChipsHint, { passive: true });
setTimeout(updateChipsHint, 60);
setTimeout(updateChipsHint, 600);

// 카테고리에 따라 상단 UI(TOP3, 정렬 필, 중고 전용 바)를 정리한다.
function applyCatUI() {
  const isUsed = usedMode;
  const isFav = !usedMode && activeCat === "fav";
  const controls = document.querySelector(".controls");
  if (controls) controls.style.display = isFav ? "none" : "";
  const top3 = document.querySelector(".top3-sec");
  // 홈(최저가)에서만 '오늘의 핫딜' 줄을 보입니다 — 지도・캘린더・찜 화면을 보고 있을 때는
  // 모드 전환・재렌더가 일어나도 이 줄을 다시 켜지 않습니다(2026-12-16).
  if (top3) top3.style.display = (!isUsed && !isFav && activeCat === "hot" && !window.__kdMapMode && !window.__kdCalMode) ? "" : "none";
  const pills = document.getElementById("sortPills");
  if (pills) pills.style.display = (isUsed || isFav) ? "none" : "inline-flex";
  // 중고 탭에서는 첫 칩이 '전체' 역할을 합니다 — 라벨을 바꾸고 선택 상태가 화면에 남게 합니다.
  const hotChip = document.querySelector('.chips .chip[data-cat="hot"]');
  if (hotChip) {
    const hotLabel = isUsed ? "전체" : "최저가";
    if (hotChip.textContent !== hotLabel) hotChip.textContent = hotLabel;
    if (isUsed) hotChip.classList.toggle("active", activeCat === "hot");
  }
  const usedPills = document.getElementById("usedSortPills");
  if (usedPills) usedPills.style.display = isUsed ? "inline-flex" : "none";
  const metaBox = document.querySelector(".list-meta");
  if (metaBox) metaBox.classList.toggle("no-sort", isFav);
  const bar = document.getElementById("usedBar");
  if (bar) bar.hidden = !isUsed || !!window.__kdMapMode;
  const favHead = document.getElementById("favHead");
  if (favHead) favHead.hidden = !isFav || !!window.__kdMapMode || !!window.__kdCalMode;
  // 찜 탭에서는 예산 필터가 필요 없어 스탬프를 숨깁니다.
  const budgetWrap = document.getElementById("budgetWrap");
  if (budgetWrap) budgetWrap.style.display = isFav ? "none" : "";
  try { renderFavTracker(); } catch (eFT) {}
  const qEl = document.getElementById("q");
  if (qEl && !window.__kdMapMode) qEl.placeholder = isUsed ? "당근 · 중고나라 · 번개장터 중고 최저가 검색"
    : (FEMALE_MODE ? "산리오 · 가챠 · 인형 최저가 검색" : "레고 · 컴퓨터 · 피규어 최저가 검색");
  const cmpBar = document.getElementById("usedCmpBar");
  if (cmpBar && !isUsed) cmpBar.hidden = true;
  const cmpDock = document.getElementById("cmpDock");
  if (cmpDock && (isUsed || isFav)) cmpDock.hidden = true;
  // 지도·캘린더·중고 탭으로 나가면 찜·장바구니 세그먼트를 같이 걷어 둡니다(2026-12-11).
  try { if (window.kdApplyFavCartPane) window.kdApplyFavCartPane(); } catch (eFCP0) {}
}

const budgetModal = document.getElementById("budgetModal");
const minBInput = document.getElementById("minBudgetInput");
const maxBInput = document.getElementById("maxBudgetInput");
document.getElementById("budgetOpenBtn").addEventListener("click", () => {
  minBInput.value = activeMinBudget || "";
  maxBInput.value = activeMaxBudget || "";
  budgetModal.classList.add("open");
});
document.getElementById("budgetCloseBtn").addEventListener("click", () => budgetModal.classList.remove("open"));
budgetModal.addEventListener("click", e => { if (e.target === budgetModal) budgetModal.classList.remove("open"); });
document.getElementById("budgetPresets").addEventListener("click", e => {
  const btn = e.target.closest(".bpreset");
  if (!btn) return;
  minBInput.value = btn.dataset.min || "";
  maxBInput.value = btn.dataset.max || "";
});
document.getElementById("budgetResetBtn").addEventListener("click", () => {
  activeMinBudget = 0;
  activeMaxBudget = 0;
  minBInput.value = "";
  maxBInput.value = "";
  try { if (window.kdTrack) window.kdTrack("sort_click", { sort: "budget_reset", mode: window.kdModeName ? window.kdModeName() : "male", tab: usedMode ? "used" : "home" }); } catch (e) {}
  budgetModal.classList.remove("open");
  render();
});
document.getElementById("budgetApplyBtn").addEventListener("click", () => {
  activeMinBudget = Math.max(0, Number(minBInput.value) || 0);
  activeMaxBudget = Math.max(0, Number(maxBInput.value) || 0);
  let swappedBudget = false;
  if (activeMinBudget && activeMaxBudget && activeMinBudget > activeMaxBudget) {
    const tmp = activeMinBudget;
    activeMinBudget = activeMaxBudget;
    activeMaxBudget = tmp;
    swappedBudget = true;
  }
  if (swappedBudget) { try { showToast("최소 금액이 최대 금액보다 커서 서로 바꿨습니다"); } catch (eSb) {} }
  try { if (window.kdTrack) window.kdTrack("sort_click", { sort: "budget", min: activeMinBudget, max: activeMaxBudget, mode: window.kdModeName ? window.kdModeName() : "male", tab: usedMode ? "used" : "home" }); } catch (e) {}
  budgetModal.classList.remove("open");
  render();
});

const themeBtn = document.getElementById("themeToggle");
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  if (themeBtn) themeBtn.innerHTML = icon(t === "light" ? "moon" : "sun", 17);
  try { document.documentElement.setAttribute("data-theme-label", t === "dark" ? "다크" : "라이트"); } catch (eTL) {}
  try {
    var tb = document.querySelectorAll(".me-dark-state");
    for (var i = 0; i < tb.length; i++) tb[i].textContent = t === "dark" ? "다크 모드" : "라이트 모드";
  } catch (eTD) {}
}
const savedTheme = localStorage.getItem("kidultdrop_theme") || "light";
applyTheme(savedTheme);
if (themeBtn) themeBtn.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
  localStorage.setItem("kidultdrop_theme", next);
  applyTheme(next);
});
// 2026-12-31 2라운드: 헤더의 다크모드 토글을 '내 정보' 안으로 옮기고, 모달에서 이 함수를 부릅니다.
window.kdToggleTheme = function () {
  const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
  try { localStorage.setItem("kidultdrop_theme", next); } catch (e0) {}
  applyTheme(next);
  try { if (window.kdRenderHotBand) window.kdRenderHotBand(); } catch (e1) {}
  return next;
};

// 찜 · 장바구니 통합 뷰의 세그먼트 탭 전환
(function wireFavCartSeg() {
  const seg = document.getElementById("favCartSeg");
  if (!seg) return;
  seg.addEventListener("click", function (e) {
    const b = e.target && e.target.closest ? e.target.closest(".fcs-btn") : null;
    if (!b) return;
    window.kdFavCartSet(b.getAttribute("data-fcs"));
  });
})();

const detailModal = document.getElementById("detailModal");
document.getElementById("detailCloseBtn").addEventListener("click", () => detailModal.classList.remove("open"));
detailModal.addEventListener("click", e => { if (e.target === detailModal) detailModal.classList.remove("open"); });

const alertModal = document.getElementById("alertModal");
document.getElementById("alertHeadBtn")?.addEventListener("click", () => openAlertModal());
document.getElementById("alertCloseBtn").addEventListener("click", () => alertModal.classList.remove("open"));
alertModal.addEventListener("click", e => { if (e.target === alertModal) alertModal.classList.remove("open"); });

const meModal = document.getElementById("meModal");
document.getElementById("meCloseBtn").addEventListener("click", () => {
  meModal.classList.remove("open");
  // 2026-12-22 QA: 내 정보 창을 닫은 뒤 홈이 스켈레톤에 멈춘 채 남지 않도록, 스켈레톤만 보이면 다시 그립니다.
  try {
    var _ls = document.getElementById("list");
    if (_ls && !_ls.querySelector(".prod-card") && _ls.querySelector(".skel-card") && typeof scheduleRender === "function") { window.__kdPaint = null; scheduleRender(); }
  } catch (eMc) {}
});
meModal.addEventListener("click", e => { if (e.target === meModal) meModal.classList.remove("open"); });

const cmpModal = document.getElementById("cmpModal");
document.getElementById("cmpHeadBtn").addEventListener("click", openCompareModal);
document.getElementById("cmpCloseBtn").addEventListener("click", () => cmpModal.classList.remove("open"));
cmpModal.addEventListener("click", e => { if (e.target === cmpModal) cmpModal.classList.remove("open"); });

let qTimer;
let typedTimer;
let usedTypedTimer;
// 입력하는 동안에도 실제 상품 목록(/api/search)을 같이 조회합니다.
// (예전에는 Enter 를 눌러야만 실시간 결과를 가져와서 숫자·모델명 검색이 0건으로 보였습니다.)
// 중고 탭: 입력하는 동안에도 검색어에 맞는 중고 매물만 다시 불러옵니다.
// (예전에는 usedMode 에서 곧바로 return 해서, 검색어를 입력해도 기본 카테고리 매물이 그대로 남았습니다.)
function scheduleUsedTypedSearch() {
  clearTimeout(usedTypedTimer);
  const v = (document.getElementById("q").value || "").trim();
  if (!v) {
    // 검색어를 지우면 중고 탭의 카테고리 기본 목록으로 돌아갑니다.
    if (USED_QUERY) { USED_QUERY = ""; displayLimit = 20; loadUsedForCurrent(); }
    return;
  }
  if (v.length < 2 && !/\d/.test(v)) return;
  usedTypedTimer = setTimeout(() => {
    const cur = (document.getElementById("q").value || "").trim();
    if (cur !== v) return;
    if (v === USED_QUERY) return;
    displayLimit = 20;
    loadUsedQuery(v);
  }, 420);
}
function scheduleTypedSearch() {
  clearTimeout(typedTimer);
  if (window.__kdMapMode) return; // 지도 탭에서는 매장 핀·목록만 실시간 필터링합니다.
  if (usedMode) { scheduleUsedTypedSearch(); return; }
  const v = (document.getElementById("q").value || "").trim();
  if (!v) {
    // 검색어를 지우면 처음 화면(오늘 가격)으로 돌아갑니다.
    if (liveQuery) { liveQuery = ""; livePage = 1; loadHomeMix(); }
    return;
  }
  if (v.length < 2 && !/\d/.test(v)) return;
  typedTimer = setTimeout(() => {
    const cur = (document.getElementById("q").value || "").trim();
    if (cur !== v) return;
    runLiveSearch(v, 1);
  }, 420);
}
document.getElementById("q").addEventListener("input", () => {
  clearTimeout(qTimer);
  qTimer = setTimeout(render, 80);
  scheduleTypedSearch();
  try { syncQClear(); } catch (e) {}
});
document.getElementById("q").addEventListener("keydown", e => {
  if (e.key === "Enter") {
    e.preventDefault();
    clearTimeout(typedTimer);
    const qEl = document.getElementById("q");
    const v = qEl.value.trim();
    pushRecentSearch(v);
    closeSearchDrop();
    try { qEl.blur(); } catch (eB) {}
    if (window.__kdMapMode) { if (window.kdMapSearch) window.kdMapSearch(v); return; }
    if (usedMode) { displayLimit = 20; loadUsedQuery(v, { force: true }); return; }
    runLiveSearch(v, 1);
  }
});
document.getElementById("searchGoBtn").addEventListener("click", () => {
  const qEl = document.getElementById("q");
  const v = qEl.value.trim();
  pushRecentSearch(v);
  closeSearchDrop();
  try { qEl.blur(); } catch (eB2) {}
  if (window.__kdMapMode) { if (window.kdMapSearch) window.kdMapSearch(v); return; }
  if (usedMode) { displayLimit = 20; loadUsedQuery(v, { force: true }); return; }
  runLiveSearch(v, 1);
});

// ── 검색창 지우기(×) — 입력값이 있을 때만 네이버처럼 [입력][×][돋보기] 구도로 보입니다 ──
function syncQClear() {
  const qEl = document.getElementById("q");
  const clr = document.getElementById("qClear");
  if (!qEl || !clr) return;
  clr.hidden = !String(qEl.value || "").length;
}
(function () {
  const qEl = document.getElementById("q");
  const clr = document.getElementById("qClear");
  if (!qEl || !clr) return;
  clr.addEventListener("click", () => {
    qEl.value = "";
    syncQClear();
    qEl.focus();
    // 지우면 목록도 기본 화면으로 되돌립니다(입력 이벤트와 같은 경로).
    try { qEl.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
  });
  qEl.addEventListener("search", syncQClear);
  syncQClear();
})();

// ── 검색 진행 로딩 바 ──────────────────────────────────────────
// 네이버처럼 왼쪽에서 75%까지 부드럽게 차오르다, 응답이 끝나면 100%까지 채우고 스칠 사라집니다.
let kdProgN = 0, kdProgT1 = 0, kdProgT2 = 0;
function kdProgStart() {
  const el = document.getElementById("kdProg");
  if (!el) return;
  const bar = el.firstElementChild;
  if (!bar) return;
  kdProgN += 1;
  clearTimeout(kdProgT1);
  clearTimeout(kdProgT2);
  el.hidden = false;
  bar.style.transition = "none";
  bar.style.width = "0%";
  void bar.offsetWidth;
  bar.style.transition = "width .95s cubic-bezier(.22,.75,.25,1)";
  el.classList.add("on");
  requestAnimationFrame(() => { bar.style.width = "75%"; });
  // 응답이 오래 걸리면 잠긐 더 차오르다 멈춥니다(끝까지 차지 않게).
  kdProgT1 = setTimeout(() => { bar.style.width = "88%"; }, 1400);
}
function kdProgDone() {
  kdProgN = Math.max(0, kdProgN - 1);
  if (kdProgN > 0) return;
  const el = document.getElementById("kdProg");
  if (!el) return;
  const bar = el.firstElementChild;
  if (!bar) return;
  clearTimeout(kdProgT1);
  bar.style.transition = "width .3s ease-out";
  bar.style.width = "100%";
  kdProgT2 = setTimeout(() => {
    el.classList.remove("on");
    kdProgT2 = setTimeout(() => {
      el.hidden = true;
      bar.style.transition = "none";
      bar.style.width = "0%";
    }, 240);
  }, 260);
}
window.kdProgStart = kdProgStart;
window.kdProgDone = kdProgDone;
document.getElementById("liveMoreBtn").addEventListener("click", () => {
  // 실제 조회는 loadNextInfinite 한 곳에서만 처리합니다(중복 호출·중복 추가 방지).
  try { loadNextInfinite(); } catch (e) {}
});

// ---- 검색 드롭다운: 최근 검색어 + 추천 인기 키워드 ----
const RECENT_KEY = "kd_recent_searches_v1";
const POPULAR_KEYWORDS_MALE = [
  "포켓몬 카드", "레고 스타워즈", "유희왕 카드", "닌텐도 스위치 2", "RTX 5070",
  "귀멸의 칼날 피규어", "봇치 더 록", "건프라 메탈빌드", "LG 올레드 모니터", "핫토이"
];
// 여성 모드에서는 인기 검색어를 완전히 다른 목록으로 보여 줍니다(치이카와·산리오·젤리캣 등 수집형 굿즈).
const POPULAR_KEYWORDS_FEMALE = [
  "치이카와 키링", "산리오 가챠", "실바니안 패밀리", "젤리캣 토끼",
  "라부부", "하이큐 굿즈", "먼작귀 인형", "이치방쿠지"
];
function popularKeywordsNow() {
  const fem = (typeof FEMALE_MODE !== "undefined" && FEMALE_MODE) ||
    (document.documentElement.getAttribute("data-mode") === "female");
  return fem ? POPULAR_KEYWORDS_FEMALE : POPULAR_KEYWORDS_MALE;
}
function getRecentSearches() {
  try {
    const a = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(a) ? a.filter(x => typeof x === "string" && x.trim()).slice(0, 8) : [];
  } catch (e) { return []; }
}
function saveRecentSearches(list) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 8))); } catch (e) {}
}
function pushRecentSearch(q) {
  const v = String(q || "").trim();
  if (!v) return;
  const list = getRecentSearches().filter(x => x !== v);
  list.unshift(v);
  saveRecentSearches(list);
}
function renderSearchDrop() {
  const recent = document.getElementById("sdRecent");
  const rank = document.getElementById("sdRank");
  if (!recent || !rank) return;
  const items = getRecentSearches();
  recent.innerHTML = items.length
    ? items.map(q => `<span class="sd-chip"><button class="sd-txt" type="button" data-q="${esc(q)}">${esc(q)}</button><button class="sd-del" type="button" data-del="${esc(q)}" aria-label="삭제">×</button></span>`).join("")
    : `<span class="sd-empty">최근 검색어가 없습니다.</span>`;
  rank.innerHTML = popularKeywordsNow().map((k, i) =>
    `<li class="${i < 3 ? "top3" : ""}"><span class="num">${i + 1}</span><button type="button" data-q="${esc(k)}">${esc(k)}</button></li>`
  ).join("");
}
function openSearchDrop() {
  renderSearchDrop();
  const d = document.getElementById("searchDrop");
  if (!d) return;
  // 검색창 바로 아래부터 화면 하단까지 채웁니다(뒤 상품 카드가 비치지 않게).
  try {
    const box = document.getElementById("searchBox");
    const r = box ? box.getBoundingClientRect() : null;
    if (r && r.bottom > 0) d.style.setProperty("--sd-top", Math.round(r.bottom + 8) + "px");
  } catch (e) {}
  d.hidden = false;
  requestAnimationFrame(() => d.classList.add("open"));
}
function closeSearchDrop() {
  const d = document.getElementById("searchDrop");
  if (d) d.classList.remove("open");
}
function runDropSearch(q) {
  const v = String(q || "").trim();
  if (!v) return;
  const el = document.getElementById("q");
  if (el) el.value = v;
  pushRecentSearch(v);
  closeSearchDrop();
  if (window.__kdMapMode) { if (window.kdMapSearch) window.kdMapSearch(v); return; }
  displayLimit = 20;
  if (usedMode) loadUsedQuery(v, { force: true });
  else runLiveSearch(v, 1);
}
(() => {
  const el = document.getElementById("q");
  const box = document.getElementById("searchBox");
  const drop = document.getElementById("searchDrop");
  if (!el || !box || !drop) return;
  el.addEventListener("focus", () => { if (!window.__kdMapMode) openSearchDrop(); });
  el.addEventListener("click", () => { if (!window.__kdMapMode) openSearchDrop(); });
  el.addEventListener("keydown", e => { if (e.key === "Escape") closeSearchDrop(); });
  drop.addEventListener("click", e => {
    const del = e.target.closest("[data-del]");
    if (del) {
      const q = del.dataset.del;
      saveRecentSearches(getRecentSearches().filter(x => x !== q));
      renderSearchDrop();
      return;
    }
    if (e.target.closest("#sdClearAll")) {
      saveRecentSearches([]);
      renderSearchDrop();
      return;
    }
    const item = e.target.closest("[data-q]");
    if (item) runDropSearch(item.dataset.q);
  });
  document.addEventListener("click", e => {
    if (!box.contains(e.target)) closeSearchDrop();
  });
  document.addEventListener("pointerdown", e => {
    if (!box.contains(e.target)) closeSearchDrop();
  }, true);
  document.addEventListener("touchstart", e => {
    if (!box.contains(e.target)) closeSearchDrop();
  }, { passive: true, capture: true });
  const closeBtn = document.getElementById("sdClose");
  if (closeBtn) closeBtn.addEventListener("click", () => { closeSearchDrop(); el.blur(); });
})();

// 대분류 '전체'는 아래 CAT_MULTI로 여러 품목을 함께 조회합니다. 여기 값은 단일 조회가
// 필요한 예외 경로에서만 쓰는 대표 검색어입니다(2026-12-09: pc 대표어를 그래픽카드 → 모니터로).
const CAT_QUERY_BASE = {
  lego: "레고",
  pc: "모니터",
  tablet: "태블릿PC",
  tv: "4K 스마트 TV",
  game: "닌텐도 스위치 PS5",
  figure: "피규어 프라모델",
  card: "포켓몬 카드",
  decor: "데스크테리어",
  gacha: "가챠 캡슐토이",
  doll: "봉제인형",
  book: "만화책 세트"
};

// 하위 카테고리 탭이 실제 상품으로 이어지도록 검색어를 따로 매핑한다.
// 배열이면 여러 키워드를 병렬 조회해 합칩니다(하위 탭 상품이 적게 뜨는 문제 방지).
const SUB_QUERY = {
  lego: {
    아이콘: ["레고 아이콘", "LEGO Icons"],
    아이디어스: ["레고 아이디어스", "LEGO Ideas"],
    아키텍처: ["레고 아키텍처", "레고 아키텍쳐", "LEGO Architecture", "레고 21061 노트르담", "레고 21060 히메지"],
    "DC/배트맨": ["레고 배트맨", "레고 DC"],
    미니피규어: ["레고 미니피규어", "레고 피규어"],
    "반지의 제왕": ["레고 반지의 제왕", "레고 리븐델", "레고 10316", "레고 바라두르"],
    포켓몬: ["레고 포켓몬", "레고 레쿠쟈", "레고 피카츄"],
    원피스: ["레고 원피스", "레고 고잉 메리호", "레고 밀짚모자"],
    아트: ["레고 아트", "레고 반 고흐", "레고 클림트"]
  },
  gacha: {
    캡슐토이: ["가챠", "캡슐토이", "가샤폰"],
    이치방쿠지: ["이치방쿠지", "제일복권"],
    랜덤피규어: ["랜덤 피규어", "블라인드 박스"],
    팝마트: ["팝마트", "POP MART"],
    가샤폰: ["가샤폰", "가챠 머신"]
  },
  doll: {
    젤리캣: ["젤리캣", "Jellycat"],
    실바니안: ["실바니안", "Sylvanian Families"],
    치이카와: ["치이카와 인형", "치이카와 봉제"],
    산리오: ["산리오 인형", "시나모롤 인형"],
    봉제인형: ["봉제인형", "애니 인형"]
  },
  book: {
    "원피스": ["원피스 만화책", "원피스 단행본", "원피스 세트"],
    "주술회전": ["주술회전 만화책", "주술회전 단행본", "주술회전 세트"],
    "귀멸의 칼날": ["귀멸의 칼날 만화책", "귀멸의 칼날 단행본", "귀멸의 칼날 세트"],
    "진격의 거인": ["진격의 거인 만화책", "진격의 거인 단행본", "진격의 거인 세트"],
    "슬램덩크": ["슬램덩크 만화책", "슬램덩크 세트"],
    "드래곤볼": ["드래곤볼 만화책", "드래곤볼 단행본", "드래곤볼 세트"],
    "체인소맨": ["체인소맨 만화책", "체인소맨 단행본"],
    "나루토": ["나루토 만화책", "나루토 단행본", "나루토 세트"],
    "하이큐": ["하이큐 만화책", "하이큐 단행본", "하이큐 세트"],
    "은혼": ["은혼 만화책", "은혼 단행본"],
    "블루록": ["블루록 만화책", "블루록 단행본"],
    "스파이패밀리": ["스파이패밀리 만화책", "스파이패밀리 단행본"],
    "명탐정 코난": ["명탐정 코난 만화책", "명탐정 코난 단행본"],
    "최애의 아이": ["최애의 아이 만화책", "최애의 아이 단행본"],
    "나츠메 우인장": ["나츠메 우인장 만화책", "나츠메 우인장 단행본"]
  },
  pc: {
    모니터: ["게이밍 모니터", "QHD 모니터", "4K 모니터"],
    그래픽카드: ["RTX 5070", "RTX 5060 Ti", "그래픽카드"],
    CPU: ["라이젠 CPU", "인텔 CPU"],
    메인보드: ["메인보드 B650", "메인보드 Z790"],
    램: ["DDR5 32GB", "DDR5 16GB"],
    SSD: ["NVMe SSD 1TB", "NVMe SSD 2TB", "SSD 1TB"],
    파워: ["파워서플라이 850W", "파워서플라이 750W"],
    쿨러: ["CPU 쿨러", "수랭 쿨러"],
    케이스: ["컴퓨터 케이스", "미니타워 케이스"],
    키보드: ["기계식 키보드", "무선 키보드"],
    "자석축 키보드": ["자석축 키보드", "래피드트리거 키보드", "AULA F87", "FL-ESPORTS NX87HE", "한성 마그네톡스"],
    마우스: ["게이밍 마우스", "무선 마우스"],
    헤드셋: ["게이밍 헤드셋", "무선 헤드셋"],
    노트북: ["게이밍 노트북", "노트북", "LG 그램"],
    // TV·태블릿은 대분류를 따로 두지 않고 전자·PC 소분류에서 3단으로 이어집니다.
    TV: {
      전체: ["4K TV", "올레드 TV"],
      "OLED TV": ["LG 올레드 TV", "OLED TV"],
      "게이밍 TV": ["게이밍 TV 144Hz", "게이밍 TV", "TV 120Hz"],
      "이동식/스탠바이미": ["스탠바이미", "LG 스탠바이미", "이동식 TV"],
      "4K 가성비 TV": ["4K TV", "UHD TV", "TV"],
      사운드바: ["사운드바", "TV 사운드바"]
    },
    태블릿: {
      전체: ["태블릿PC", "아이패드"],
      "게이밍 태블릿": ["Y700", "리전 Y700", "게이밍 태블릿"],
      "아이패드 프로/에어": ["아이패드 프로", "아이패드 에어", "아이패드 프로 11"],
      "아이패드 미니": ["아이패드 미니", "아이패드 미니 7"],
      "갤럭시 탭": ["갤럭시 탭", "갤럭시 탭 S10"],
      "펜슬/액세서리": ["애플펜슬", "갤럭시 탭 펜"]
    }
  },
  tablet: {
    "게이밍 태블릿": ["Y700", "리전 Y700", "게이밍 태블릿"],
    "아이패드 프로/에어": ["아이패드 프로", "아이패드 에어", "아이패드 프로 11"],
    "아이패드 미니": ["아이패드 미니", "아이패드 미니 7"],
    "갤럭시 탭": ["갤럭시 탭", "갤럭시 탭 S10"],
    "펜슬/액세서리": ["애플펜슬", "갤럭시 탭 펜"]
  },
  tv: {
    "OLED TV": ["LG 올레드 TV", "OLED TV"],
    "게이밍 TV": ["게이밍 TV 144Hz", "게이밍 TV", "TV 120Hz"],
    "이동식/스탠바이미": ["스탠바이미", "LG 스탠바이미", "이동식 TV"],
    "4K 가성비 TV": ["4K TV", "UHD TV", "TV"],
    사운드바: ["사운드바", "TV 사운드바"]
  },
  game: {
    // 기기별 2단 아래 3단: 전체 · (기기) 본체/세대 · 실물 게임 소프트(게임칩·CD)
    "닌텐도 스위치": {
      전체: ["닌텐도 스위치 게임", "스위치 게임 칩", "닌텐도 스위치 본체"],
      "스위치 2": ["닌텐도 스위치 2", "스위치2 본체", "스위치 2 게임"],
      "OLED·라이트": ["닌텐도 스위치 OLED", "스위치 OLED", "닌텐도 스위치 라이트"],
      "게임 칩": ["스위치 게임 칩", "스위치 게임팩", "닌텐도 게임 소프트"]
    },
    "플레이스테이션": {
      전체: ["PS5", "플레이스테이션 5"],
      "PS5 본체": ["PS5 본체", "플레이스테이션5 슬림", "PS5 디지털 에디션"],
      "게임 CD": ["PS5 게임 CD", "플레이스테이션5 게임 타이틀", "PS5 게임 소프트웨어"]
    },
    "엑스박스": {
      전체: ["엑스박스", "XBOX"],
      "콘솔 본체": ["엑스박스 시리즈 X", "Xbox 콘솔", "엑스박스 시리즈 S"],
      "게임 타이틀": ["엑스박스", "XBOX 게임 소프트", "엑스박스 원 게임"]
    },
    "조이콘/프로콘": ["조이콘", "프로콘"],
    "스팀덱/UMPC": ["스팀덱", "UMPC"],
    "듀얼센스": ["듀얼센스", "PS5 컨트롤러"]
  },
  figure: {
    애니: {
      전체: ["애니 피규어", "반프레스토 피규어", "넨도로이드 피규어"],
      "진격의 거인": ["진격의 거인", "진격의거인"],
      "귀멸의 칼날": ["귀멸의 칼날", "귀멸의칼날"],
      주술회전: ["주술회전", "고죠"],
      원피스: ["원피스", "루피"],
      체인소맨: ["체인소맨", "마키마"],
      나루토: ["나루토", "카카시"],
      드래곤볼: ["드래곤볼", "손오공"],
      블리치: ["블리치", "이치고"],
      "나의 히어로 아카데미아": ["나의 히어로 아카데미아", "히로아카"],
      하이큐: ["하이큐", "히나타"],
      "스파이 패밀리": ["아냐", "스파이패밀리"],
      에반게리온: ["에반게리온", "아스카"],
      "장송의 프리렌": ["장송의 프리렌", "프리렌"],
      단다단: ["단다단", "오카룽"],
      "헌터x헌터": ["헌터x헌터", "곤"]
    },
    미소녀: {
      전체: ["미소녀 피규어", "넨도로이드 피규어", "키타가와 마린 피규어", "장송의 프리렌 피규어", "승리의 여신 니케 피규어", "블루아카이브 피규어", "원신 피규어", "붕괴 스타레일 피규어", "젠레스 존 제로 피규어", "니어 오토마타 2B", "홀로라이브 피규어", "무직전생 록시", "리제로 렘", "우마무스메 피규어", "5등분의 신부", "봇치 더 록", "바니걸 피규어", "하츠네 미쿠"],
      "봇치 더 록": ["봇치 더 록", "봇치더락"],
      "5등분의 신부": ["5등분의 신부", "오등분의 신부"],
      "최애의 아이": ["최애의 아이", "최애의아이"],
      "하츠네 미쿠": ["하츠네 미쿠", "보컬로이드"],
      "블루 아카이브": ["블루 아카이브", "블루아카이브"],
      원신: ["원신", "겐신"],
      "붕괴: 스타레일": ["붕괴 스타레일", "스타레일"],
      니케: ["니케", "승리의 여신 니케"],
      리제로: ["리제로", "렘"],
      홀로라이브: ["홀로라이브", "호로라이브"],
      우마무스메: ["우마무스메", "우마무스메 프리티 더비"],
      러브라이브: ["러브라이브", "러브 라이브"],
      "소드 아트 온라인": ["소드 아트 온라인", "아스나"],
      유루캠: ["유루캠", "유루캠프"]
    },
    "마블/DC": ["마블 피규어", "배트맨 피규어", "핫토이"],
    스타워즈: ["스타워즈 피규어", "핫토이 스타워즈", "블랙시리즈"],
    건담: {
      전체: ["건담 프라모델", "건프라", "MG 건담"],
      EG: ["EG 건담", "엔트리 그레이드", "반다이 EG"],
      HG: ["HG 건담", "HG 1/144", "하이 그레이드"],
      RG: ["RG 건담", "RG 1/144", "리얼 그레이드"],
      MG: ["MG 건담", "MG 1/100", "마스터 그레이드"],
      MGSD: ["MGSD", "MGSD 크샤트리아", "MGSD 건담"],
      PG: ["PG 건담", "퍼펙트 그레이드", "PG 1/60"],
      "SD/BB": ["SD 건담", "BB 전사", "SD 건담 월드"],
      "국산 밀리터리": ["아카데미과학", "KF-21 보라매", "F-35A 프라모델", "M1A1 에이브람스"]
    },
    조이드: ["코토부키야 조이드", "타카라토미 조이드", "조이드 프라모델"],
    자동차: ["토미카", "다이캐스트", "미니카"],
    "아크릴 진열장": ["피규어 장식장", "아크릴 피규어 진열장", "계단형 아크릴 케이스", "레고 진열장", "피규어 쇼케이스"],
    "장식장·케이스": ["피규어 장식장", "레고 진열장", "아크릴 케이스"]
  },
  decor: {
    "모니터암·거치대": ["모니터암", "듀얼 모니터암", "모니터 거치대"],
    "데스크 조명": ["데스크 조명", "LED 스탠드", "RGB 데스크 조명"],
    "데스크매트·정리": ["데스크매트", "데스크 정리함", "케이블 정리"],
    "스피커·오디오": ["데스크 스피커", "PC 스피커", "블루투스 스피커"]
  },
  card: {
    포켓몬: ["포켓몬 카드"],
    유희왕: ["유희왕 카드"],
    원피스: ["원피스 카드게임", "원피스 TCG 부스터"],
    스포츠카드: ["파니니 NBA", "탑스 MLB", "파니니 프리즘", "스포츠카드"],
    "슬리브·용품": ["카드 슬리브", "포카 슬리브", "탑로더", "드래곤쉴드", "덱케이스", "카드 프로텍터"],
    탑로더: ["탑로더", "35pt 탑로더", "포토카드 탑로더", "탑로더 슬리브"],
    콜렉트북: ["콜렉트북", "포토카드 콜렉트북", "포카 바인더", "포토카드 앨범"],
    슬리브: ["포토카드 슬리브", "카드 슬리브", "포카 슬리브"],
    "파샤코레·웨하스": ["파샤코레", "파샤코레 박스", "파샤코레 앙스타", "파샤코레 블루록", "반다이 웨하스", "웨하스 카드", "치이카와 웨하스", "산리오 웨하스"]
  }
};

function subQuery(cat, sub, sub3) {
  const list = subQueries(cat, sub, sub3);
  return list[0] || "";
}

// 하위 탭 검색어(문자열 또는 배열)를 항상 배열로 돌려준다.
function subQueries(cat, sub, sub3) {
  if (!sub || sub === "전체") return [];
  const mapped = (SUB_QUERY[cat] || {})[sub];
  if (mapped && !Array.isArray(mapped) && typeof mapped === "object") {
    const inner = mapped[sub3 && sub3 !== "전체" ? sub3 : "전체"];
    if (Array.isArray(inner)) return inner.filter(Boolean);
    if (inner) return [inner];
    return [];
  }
  if (Array.isArray(mapped)) return mapped.filter(Boolean);
  if (mapped) return [mapped];
  if (cat === "lego") return [`레고 ${sub}`];
  return [sub];
}

// 대분류 '전체' 탭은 여러 키워드를 섞어 보여 준다.
// 옷·수영복·패션 잡화 — '원피스'(One Piece) 검색에 여성복 '원피스'가 섞여 드는 오탐을 막기 위한 공통 차단어.
// 브랜드명(막스마라·아레나 수영)도 포함합니다. 맨 '원피스'는 TCG·만화 키워드가 있을 때만 통과시킵니다.
const APPAREL_NOISE_RE = /수영복|비키니|모노키니|래쉬가드|숏슬리브|반소매|긴소매|반팔|긴팔|U\s*백|원피스\s*수영복|롱\s*원피스|미니\s*원피스|카라\s*원피스|셔츠\s*원피스|니트\s*원피스|셔링|쉬폰|린넨|플레어|민소매|블라우스|스커트|슬럭스|청바지|데님\s*팬츠|레깅스|브래지어|속옷|브라\s*팬티|팬티|잠옷|파자마|여성복|아동복|여성의류|의류|막스마라|아레나\s*(?:수영|스포츠|여성)|(?:^|[^가-힣])(?:가디건|자켓|재킷|코트|패딩)(?![가-힣])|운동화|스니커즈|에어맥스|아디다스|뉴발란스|컨버스|슬리퍼|샌들|크록스|백팩|크로스백|토트백|지갑|비니|양말|삭스|벨트|스카프|선글라스/i;
// '원피스' 상품이 TCG·만화·피규어로 확인되는 키워드(있으면 통과)
const ONEPIECE_OK_RE = /원피스\s*(?:카드|TCG|부스터|박스|덱|스타트|피규어|프라모델|만화|단행본|전집)|\b(?:OP|OPK|EB|ST)-?\d{2}\b|루피|조로|나미|상디|쵸파|에이스|샹크스|TCG|트레이딩\s*카드|만화|단행본|코믹스|전집|피규어|넨도로이드/i;
function isApparelNoise(title) {
  const t = String(title || "");
  if (!t) return false;
  // 가나디 정식 브랜드 상품(스파오 파자마·내의 콜라보 등)은 의류라도 키덜트 라인으로 남깁니다(2026-12-08).
  if (/가나디|ganadi/i.test(t)) return false;
  if (APPAREL_NOISE_RE.test(t)) return true;
  // TCG·만화·피규어 키워드가 전혀 없는 단순 '원피스'(드레스) 상품은 키덜트 상품이 아닙니다.
  if (/원피스/.test(t) && !ONEPIECE_OK_RE.test(t)) return true;
  return false;
}
// 대분류 '전체' 탭은 여러 키워드를 섞어 보여 준다.
const CAT_MULTI = {
  // 컴퓨터>전체: 그래픽카드만 도배되지 않게 모니터·키보드·마우스·헤드셋·부품을 함께 조회합니다.
  pc: ["그래픽카드", "모니터", "기계식 키보드", "게이밍 마우스", "게이밍 헤드셋", "SSD", "CPU"],
  tablet: ["태블릿PC", "아이패드"],
  tv: ["4K TV", "올레드 TV"],
  game: ["닌텐도 스위치", "PS5", "엑스박스"],
  figure: ["피규어", "건담 프라모델", "마블 피규어", "조이드"],
  lego: ["레고 스타워즈", "레고 테크닉", "레고 닌자고", "레고 마인크래프트"],
  card: ["포켓몬 카드", "유희왕 카드", "원피스 카드게임", "파니니 카드"],
  // 데스크테리어>전체: 모니터암만 뜨지 않게 조명·매트·진열장·스피커를 함께 조회합니다.
  decor: ["모니터암", "데스크 조명", "데스크매트", "아크릴 진열장", "데스크 스피커"],
  gacha: ["가챠", "캡슐토이", "이치방쿠지", "랜덤피규어"],
  doll: ["젤리캣", "실바니안", "봉제인형", "치이카와 인형"],
  book: ["원피스 만화책", "귀멸의 칼날 만화책", "주술회전 만화책", "슬램덩크 만화책", "드래곤볼 만화책", "나루토 만화책", "진격의 거인 만화책", "체인소맨 만화책", "코믹스 만화책"]
};
// 대분류 '전체'를 여러 검색어로 한 번에 받을 때, 검색어마다 어느 소분류로 받아들일지 정합니다.
// (예: '데스크 조명'으로 찾은 '오아 플라이트'처럼 제목에 '조명'이 없는 상품도 그 소분류로 신뢰하고 받습니다.)
const CAT_MULTI_SUB = {
  pc: {
    "그래픽카드": "그래픽카드", "모니터": "모니터", "기계식 키보드": "키보드",
    "게이밍 마우스": "마우스", "게이밍 헤드셋": "헤드셋", "SSD": "SSD", "CPU": "CPU"
  },
  decor: {
    "모니터암": "모니터암·거치대", "데스크 조명": "데스크 조명", "데스크매트": "데스크매트·정리",
    "아크릴 진열장": "아크릴 진열장", "데스크 스피커": "스피커·오디오"
  }
};

function triggerCatLive() {
  if (usedMode) {
    // 2026-12-12 탭 전환 렉: 중고 탭으로 갈 때 최저가 목록(LIVE_ITEMS)을 비우면
    // 다시 최저가로 돌아올 때 20장을 처음부터 다시 그려야 했습니다(4x 0.47초).
    // 화면에 쓰이지 않는 동안에는 그대로 들고 있다가, 돌아올 때 그대로 재사용합니다.
    loadUsedForCurrent();
    return;
  }
  if (activeCat === "fav") {
    LIVE_ITEMS = []; render();
    return;
  }
  if (activeCat === "hot") {
    loadHomeMix();
    return;
  }
  const hint = { cat: activeCat, sub: activeSub, sub3: activeSub3 };
  prefetchSubs(activeCat);   // 대분류를 열면 상위 소분류 2~3개를 미리 데워 둡니다(클릭 시 즉시 표시).
  const femBase = FEMALE_MODE ? FEMALE_CAT_BASE[activeCat] : "";
  let q = femBase || CAT_QUERY_BASE[activeCat] || "";
  if (!activeSub || activeSub === "전체") {
    const catList = (FEMALE_MODE && FEMALE_CAT_MULTI[activeCat]) || CAT_MULTI[activeCat];
    if (Array.isArray(catList) && catList.length > 1) {
      runLiveMultiSearch(catList, hint);
      return;
    }
  }
  // 여성 모드 레고 하위 칩(보태니컬·디즈니·프렌즈·동물의 숲·포켓몬·해리포터·인테리어)은 전용 조회어로.
  if (FEMALE_MODE && activeCat === "lego" && activeSub && activeSub !== "전체" && FEMALE_LEGO_SUB_QUERY[activeSub]) {
    const fqLego = FEMALE_LEGO_SUB_QUERY[activeSub];
    if (fqLego.length > 1) { runLiveMultiSearch(fqLego, hint); return; }
    if (fqLego[0]) { runLiveSearch(fqLego[0], 1, hint); return; }
  }
  // 여성 모드 '애니캐릭터'의 작품별 소분류를 고르면 그 작품만 조회합니다.
  if (FEMALE_MODE && activeCat === "figure" && activeSub === "애니캐릭터" && activeSub3 && activeSub3 !== "전체") {
    const aq = FEM_ANIME_QUERY[activeSub3] || activeSub3;
    runLiveSearch(aq, 1, hint);
    return;
  }
  // 팝마트 안의 개별 IP(스컬판다·히로노·디무·몰리)는 그 IP 이름으로 조회합니다.
  if (FEMALE_MODE && activeCat === "figure" && activeSub === "팝마트" && activeSub3 && activeSub3 !== "전체") {
    runLiveSearch(FEM_POPMART_QUERY[activeSub3] || activeSub3, 1, hint);
    return;
  }
  // 여성 모드에서는 하위 탭도 여성 취향 키워드로 조회합니다.
  if (FEMALE_MODE && activeSub && activeSub !== "전체" && FEMALE_SUB_QUERY[activeCat + "|" + activeSub]) {
    const fq = FEMALE_SUB_QUERY[activeCat + "|" + activeSub];
    if (fq.length > 1) { runLiveMultiSearch(fq, hint); return; }
    if (fq[0]) { runLiveSearch(fq[0], 1, hint); return; }
  }
  const queries = subQueries(activeCat, activeSub, activeSub3);
  if (queries.length > 1) {
    runLiveMultiSearch(queries, hint);
    return;
  }
  if (activeSub && activeSub !== "전체") {
    q = subQuery(activeCat, activeSub, activeSub3);
  }
  if (q) runLiveSearch(q, 1, hint);
}

let liveQuery = "";
let livePage = 1;

function updateListMeta() {
  const base = window._lastBaseCount || 0;
  const hotCnt = window._lastHotCount || 0;
  const live = activeCat === "fav" ? 0 : LIVE_ITEMS.length;
  const total = base + live;
  document.getElementById("listMetaText").innerHTML = `총 <strong>${total}</strong>개 · 주목 <strong>${hotCnt}</strong>개`;
}


// 실시간 목록에서 잡화·여성 모드 차단 상품을 한 번 더 걸러 냅니다(캐시·이전 모드 잔여 목록 방어).
// 같은 작품(시리즈) 이름만 보고 묶는 키 — 가게 이름·홍보문구를 지운 제목 앞 4글자.
const BOOK_SERIES_RE = /(귀멸의\s*칼날|귀멸의칼날|원피스|주술회전|나루토|드래곤볼|슬램덩크|진격의\s*거인|체인소맨|하이큐|단다단|블루록|최애의\s*아이|스파이패밀리|명탐정\s*코난|도쿄\s*리벤저스|헌터헌터|원펀맨|베르세르크|강철의\s*연금술사|죠죠|은혼|나츠메\s*우인장|카드캡터|세일러문)/;
function kdSeriesKey(x) {
  const t = String((x && x.title) || "");
  // 제목에 작품명이 있으면 그 작품으로 묶습니다(가게 이름이 앞에 붙어도 같은 작품으로).
  const m = t.match(BOOK_SERIES_RE);
  if (m) return m[1].replace(/\s+/g, "");
  try {
    const n = String(kdMergeNorm(x) || t).replace(/[^가-힣A-Za-z0-9]/g, "").toLowerCase();
    return n.slice(0, 4);
  } catch (e) {
    return t.replace(/[^가-힣A-Za-z0-9]/g, "").slice(0, 4);
  }
}
function kdCleanLiveList(list, cat, free) {
  const out = (list || []).filter(x => x && !isJunkAccessory(x, { free: !!free }) && !(FEMALE_MODE && !free && femBlockedItem(x, cat || activeCat)));
  // 만화책 탭은 한 작품(예: 귀멸의 칼날) 세트가 화면을 다 채우지 않게 작품당 최대 3개만 남기고
  // 나머지 작품을 먼저 보여 줍니다(목록 자체는 충분히 많을 때만 — 40개 이상).
  if (!free && (cat || activeCat) === "book" && out.length >= 40) {
    const CAP = 3, cnt = new Map(), kept = [], rest = [];
    for (const x of out) {
      const k = kdSeriesKey(x);
      const n = cnt.get(k) || 0;
      if (n >= CAP) { rest.push(x); continue; }
      cnt.set(k, n + 1); kept.push(x);
    }
    return kept.concat(rest);
  }
  return out;
}
function rehydrateLive(list, hint, ctx) {
  const out = [];
  const seen = new Set();
  for (const raw of (list || [])) {
    const x = Object.assign({}, raw);
    if (!normalizeLiveItem(x, hint, ctx)) continue;
    const tkey = "t:" + String(x.title || "").replace(/\s+/g, "").slice(0, 70);
    if (seen.has(x.id) || seen.has(tkey)) continue;
    seen.add(x.id); seen.add(tkey); out.push(x);
  }
  return out;
}

// 실시간 목록 캐시는 남/여 모드별로 따로 둡니다.
// (모드를 바꿔도 예전 모드의 다스베이더·건담 목록이 그대로 먼저 그려지던 문제)
const LIVE_CACHE = {};
function kdModeKey(k) { return (FEMALE_MODE ? "f:" : "m:") + k; }
function getLiveCache(k0) {
  const k = kdModeKey(k0);
  if (LIVE_CACHE[k]) return LIVE_CACHE[k];
  try {
    const raw = sessionStorage.getItem("kd_lc_" + k);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (Date.now() - obj.ts > 300000) return null;
    LIVE_CACHE[k] = obj.items;
    return obj.items;
  } catch { return null; }
}
function setLiveCache(k0, items) {
  const k = kdModeKey(k0);
  LIVE_CACHE[k] = items;
  try { sessionStorage.setItem("kd_lc_" + k, JSON.stringify({ ts: Date.now(), items })); } catch {}
}

// ---- 소분류 클릭 즉시 반응: /api/search 응답 메모리 캐시(3분) ----
// 같은 소분류를 다시 누르거나 앞뒤 소분류를 오갈 때 네트워크 대기 없이 바로 그립니다.
const API_MEM = new Map();
const API_MEM_TTL = 180000;
const API_MEM_MAX = 240;
function apiMemGet(k) {
  const hit = API_MEM.get(k);
  if (!hit) return null;
  if (Date.now() - hit.t > API_MEM_TTL) { API_MEM.delete(k); return null; }
  return hit.data;
}
function apiMemSet(k, data) {
  if (API_MEM.size >= API_MEM_MAX) API_MEM.clear();
  API_MEM.set(k, { t: Date.now(), data });
}
// /api/search 요청은 한 번에 2개까지만 동시에 보냅니다.
// (여러 소분류·프리페치가 몰리면 워커가 원본몰 응답을 다 받기 전에 빈 결과를 돌려줘 탭이 0건이 되던 문제)
let kdApiActive = 0;
const kdApiHi = [];
const kdApiLo = [];
const KD_API_MAX = 2;
// 화면 전환이 생기면 대기 중인 프리페치(낮은 우선순위)는 버려 새 탭 요청이 바로 나가게 합니다.
// 버린 요청의 약속을 그대로 두면 apiSearchJson 의 KD_PENDING 이 영영 줄지 않아
// '상품을 불러오고 있어요' 스켈레톤이 계속 남으므로, 버린 표시를 돌려주며 정리합니다.
function kdApiDropLow() {
  try {
    while (kdApiLo.length) {
      const job = kdApiLo.shift();
      try { job.resolve({ __kdDropped: true }); } catch (e) {}
    }
  } catch (e) {}
}
function kdApiPump() {
  while (kdApiActive < KD_API_MAX) {
    const job = kdApiHi.length ? kdApiHi.shift() : (kdApiLo.length ? kdApiLo.shift() : null);
    if (!job) return;
    kdApiActive++;
    Promise.resolve()
      .then(job.fn)
      .then(job.resolve, job.reject)
      .finally(() => { kdApiActive--; kdApiPump(); });
  }
}
function kdApiGate(fn, low) {
  return new Promise((resolve, reject) => {
    (low ? kdApiLo : kdApiHi).push({ fn, resolve, reject });
    kdApiPump();
  });
}
let KD_PENDING = 0;
// 진행 중 요청이 언제 시작됐는지 — 응답이 영영 안 오는 요청 하나에 스켈레톤이 멈추지 않도록
// render() 쪽에서 15초 상한을 둡니다.
async function apiSearchJson(q, page, cat, tryN, low) {
  // 진행 중 요청 수 — 0이 되기 전에는 "상품이 없습니다" 빈 화면을 그리지 않습니다.
  if (KD_PENDING === 0) window.__kdPendingSince = Date.now();
  KD_PENDING++;
  try {
    return await kdSearchJsonInner(q, page, cat, tryN, low);
  } finally {
    KD_PENDING = Math.max(0, KD_PENDING - 1);
    if (KD_PENDING === 0) { window.__kdPendingSince = 0; try { scheduleRender(); } catch (e) {} }
  }
}
async function kdSearchJsonInner(q, page, cat, tryN, low) {
  const key = "q=" + String(q || "") + "&p=" + (page || 1) + "&c=" + String(cat || "");
  const hit = apiMemGet(key);
  if (hit) return hit;
  let r = null;
  // 응답이 오지 않는 요청(모바일 네트워크 끊김)은 9초에 끊어 재시도·빈 화면으로 넘어갑니다.
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const tmo = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (eA) {} }, 9000) : 0;
  try {
    r = await kdApiGate(() => fetch(`/api/search?q=${encodeURIComponent(q)}&page=${page || 1}&cat=${encodeURIComponent(cat || "")}`, ctrl ? { signal: ctrl.signal } : undefined), low);
  } catch (e) { r = null; } finally { if (tmo) clearTimeout(tmo); }
  if (r && r.__kdDropped) return null; // 화면 전환으로 버려진 요청 — 재시도하지 않고 끝냅니다.
  const n = Number(tryN) || 0;
  // 시드 타임아웃·빈 응답은 1회 자동 재시도(같은 소분류가 0건으로 굳는 문제 방지).
  if (!r || !r.ok) {
    const throttled = !!r && (r.status === 429 || r.status === 503);
    if (n < (throttled ? 2 : 1)) {
      await new Promise(res => setTimeout(res, throttled ? 900 + n * 900 : 420));
      return apiSearchJson(q, page, cat, n + 1, low);
    }
    return null;
  }
  let data = null;
  try { data = await r.json(); } catch (e2) { data = null; }
  // 서버가 '업스트림이 잠깐 실패해 빈 응답'이라고 알려 오면(transient) 화면에 '없는 상품' 대신
  // 다시 시도 안내를 보여 줍니다(2026-12-12 QA 버그 5).
  try {
    if (data && data.transient) window.__kdTransientQuery = String(q || "");
    else if (window.__kdTransientQuery === String(q || "")) window.__kdTransientQuery = "";
  } catch (eTr) {}
  if (data && Array.isArray(data.items) && data.items.length) { apiMemSet(key, data); return data; }
  // 0건이면 카테고리 필터(cat) 때문에 통째로 비는 경우가 있어(cat=tv·game 등) cat 없이 한 번 더 시도합니다.
  // 결과의 카테고리는 normalizeLiveItem 이 화면의 hint 로 다시 정합니다.
  if (cat && n < 2) {
    await new Promise(res => setTimeout(res, 300));
    const d2 = await apiSearchJson(q, page, "", n + 1, low);
    if (d2 && Array.isArray(d2.items) && d2.items.length) return d2;
  }
  if (n < 1) { await new Promise(res => setTimeout(res, 700)); return apiSearchJson(q, page, cat, n + 1, low); }
  return data;
}

// 대분류를 열면 그 대분류의 **핵심 소분류 3~5개**만 백그라운드에서 미리 데워 둡니다(클릭 시 즉시 표시).
// 2026-12-09 무료 워커 경량화: 예전에는 탭을 열 때마다 소분류 85개를 순차로 크롤해 워커 CPU·요청을
// 크게 썼습니다. 지금은 PREFETCH_TOP_SUBS 의 상위 3~5개만 데우고, 나머지는 그 소분류를 처음 누를 때
// 평소처럼 불러옵니다(결과 목록은 예전과 같고, 미리 데운 범위만 좁혔습니다).
const PREFETCH_TOP_SUBS = {
  pc: ["모니터", "키보드", "자석축 키보드", "마우스", "그래픽카드"],
  tablet: ["아이패드 프로/에어", "갤럭시 탭"],
  tv: ["OLED TV", "4K 가성비 TV"],
  game: ["닌텐도 스위치", "플레이스테이션"],
  figure: ["애니", "미소녀", "조이드"],
  card: ["포켓몬", "유희왕", "슬리브·용품"],
  decor: ["데스크 조명", "데스크매트·정리", "스피커·오디오", "모니터암·거치대"],
  gacha: ["캡슐토이", "이치방쿠지"],
  doll: ["젤리캣", "산리오"],
  book: ["원피스", "주술회전"]
};
const PREFETCH_DONE = {};
// 프리페치 기록은 남·여 모드별로 따로 남깁니다(모드를 바꿔도 그 모드 소분류를 다시 데워 씀).
function prefetchKey(cat) { return (FEMALE_MODE ? "f:" : "m:") + cat; }
function subSearchQueries(cat, sub) {
  if (FEMALE_MODE) {
    if (cat === "lego" && FEMALE_LEGO_SUB_QUERY[sub]) return FEMALE_LEGO_SUB_QUERY[sub];
    const fq = FEMALE_SUB_QUERY[cat + "|" + sub];
    if (fq) return fq;
  }
  return subQueries(cat, sub, "전체");
}
function prefetchSubs(cat) {
  const pkey = prefetchKey(cat);
  if (!cat || cat === "fav" || cat === "hot" || PREFETCH_DONE[pkey]) return;
  const all = (FEMALE_MODE && FEMALE_SUBCATS[cat]) || SUBCATS[cat];
  if (!all || all.length < 2) return;
  const rest = all.filter(s => s && s !== "전체");
  if (!rest.length) return;
  // 상위 소분류 3~5개만 1페이지 1회씩 순차로. (목록에 없는 대분류는 앞쪽 5개)
  const prio = (PREFETCH_TOP_SUBS[cat] || []).filter(s => rest.indexOf(s) >= 0);
  const picks = (prio.length ? prio : rest).slice(0, 5);
  PREFETCH_DONE[pkey] = true;
  let i = 0;
  const next = () => {
    if (i >= picks.length) return;
    // 손님이 지금 보고 있는 화면을 먼저 채우고(워커 몰림으로 빈 응답이 나오지 않게) 그 뒤에 워밍업합니다.
    if (liveBusy || usedMode) { setTimeout(next, 800); return; }
    if (typeof document !== "undefined" && document.hidden) { setTimeout(next, 1500); return; }
    const qs = subSearchQueries(cat, picks[i++]);
    const q = qs && qs.length ? qs[0] : "";
    if (q) apiSearchJson(q, 1, cat, 0, true).catch(() => {});
    setTimeout(next, 900);
  };
  setTimeout(next, 700);
}

// 하위 카테고리 직접 조회(hint)로 들어온 결과에서 걸러 낼 명백한 액세서리/부속품 단어
const HINT_ACCESSORY_WORDS = [
  "케이블", "거치대", "모니터암", "보호필름", "필름", "어댑터", "젠더", "분배기", "허브",
  "스탠드", "받침", "커버", "파우치", "리모컨", "브라켓", "마운트", "충전기", "키스킨", "세정제", "보관함"
];

// 하위 탭에서 특히 걸러 낼 오염 단어 (예: '게임 타이틀' 탭의 본체·콘솔, '반다이/액션'의 SHF 모델명 펌프)
const SUB_EXCLUDE = {
  "gacha|캡슐토이": /이치방\s*쿠지|제일복권/i,
  "game|닌텐도 스위치": /플레이스테이션|\bps5\b|\bps4\b|xbox|엑스박스|스팀덱|steam\s*deck/i,
  "game|플레이스테이션": /닌텐도\s*스위치|스위치\s*2|xbox|엑스박스|스팀덱|steam\s*deck/i,
  "game|엑스박스": /플레이스테이션|\bps5\b|\bps4\b|닌텐도\s*스위치|스위치\s*2|스팀덱|steam\s*deck/i,
  "game|조이콘/프로콘": /플레이스테이션|ps5|xbox|엑스박스|한글판/i,
  "game|듀얼센스": /닌텐도|스위치|xbox|엑스박스|조이콘|한글판/i,
  "game|스팀덱/UMPC": /플레이스테이션|ps5|닌텐도|스위치|xbox|엑스박스|한글판/i,
  "figure|반다이/액션": /펌프|선풍기|손풍기|모터|에어건|드라이기|가습기|충전기|케이블|공기청정/i,
  "figure|마블/DC": /레고|lego|티셔츠|후드|맨투맨|가방|모자|양말|쿠션|봉제|아크릴|스티커|포스터|키링|우산|머그/i,
  "figure|스타워즈": /레고|lego|티셔츠|후드|맨투맨|가방|모자|양말|쿠션|봉제|아크릴|스티커|포스터|키링|우산|머그/i,
  "figure|건담": /레고|lego|티셔츠|후드|맨투맨|가방|모자|양말|쿠션|봉제|아크릴|스티커|포스터|키링|건담\s*카페/i,
  "figure|자동차": /레고|lego|티셔츠|후드|가방|모자|쿠션|봉제|아크릴|스티커|포스터|키링/i,
  "figure|애니": /레고|lego|마블|어벤져스|아이언맨|배트맨|디씨|티셔츠|후드|맨투맨|가방|모자|양말|쿠션|봉제|아크릴|스티커|포스터|키링|우산|머그/i,
  "figure|장식장·케이스": /책상|침대|소파|옷장|신발장|주방|냉장고|휴대폰|핸드폰|태블릿/i,
  "decor|모니터암·거치대": /휴대폰|핸드폰|태블릿|자전거|차량|거실|침대/i,
  "decor|데스크 조명": /침대|소파|욕실|주방|가로등|공원|서랍장|옷장|의자|거실|독서실\s*책상|모션\s*데스크|모션\s*스탠딩|스탠딩\s*책상|스크린\s*데스크|(?:게이밍|컴퓨터)\s*책상|책상\s*(?:세트|일체형|A형|\+)|상판|수납장/i,
  "decor|데스크매트·정리": /욕실|주방|차량|현관|커팅\s*매트|재단\s*매트|도마/i,
  "decor|스피커·오디오": /차량|자동차|욕실|주방/i,
  "card|포켓몬": CARD_NOISE_RE,
  "card|유희왕": CARD_NOISE_RE,
  "card|원피스": CARD_NOISE_RE,
  "card|스포츠카드": CARD_NOISE_RE,
  "figure|미소녀": /레고|lego|마블|배트맨|티셔츠|후드|맨투맨|가방|모자|양말|쿠션|봉제|아크릴|스티커|포스터|키링|우산|머그/i,
  "lego|아이디어스": /가방|듀플로|유아|4세/i,
  "lego|크리에이터": /듀플로|유아|4세/i,
  "figure|아트토이/베어브릭": /무드등|디퓨저|방향제|램프|조명|쿠션|스티커|키링|아크릴|시계|맨투맨|티셔츠|후드|가방|모자|양말|지갑/i,
  "figure|넨도로이드": /무드등|디퓨저|방향제|아크릴|스티커|키링|모자|야구캡|모데로이드|가방|티셔츠|후드|양말|지갑/i,
  "pc|헤드셋": /스피커|사운드바|이어패드|헤드밴드/i,
  "pc|모니터": /모니터암|거치대|스탠드\s*단품|케이블/i
};

// ── 검색어 보정: 별칭·모델번호 확장과 '검색 결과' 판정 ────────────────────
// '독거미'처럼 상품명에 없는 별칭은 실제 모델명으로 한 번 더 찾고,
// 4~6자리 숫자 모델번호는 '레고'를 붙여 한 번 더 찾아 세트 상품을 놓치지 않습니다.
const SEARCH_ALIAS = [
  [/독거미/, ["AULA F87"]],
  [/^아우라|아우라\s*키보드/, ["AULA F87"]],
  [/^풀배열$/, ["AULA F108"]],
  [/^리븐델$/, ["레고 10316"]],
  [/^밀레니엄\s*팔콘$/, ["레고 75375"]],
  // 2026-12-08: 실제로 많이 치는 줄임말·별칭
  [/^먼작귀|먼작귀/, ["치이카와"]],
  [/^포카$|^포카\b/, ["포토카드"]],
  [/^콜북$|콜북/, ["콜렉트북"]],
  [/^탑꾸$|탑꾸/, ["탑로더"]],
  [/^백참$/, ["키링"]],
  [/^갓챠$/, ["가챠"]],
  [/^프라모델$/, ["건프라"]],
  [/^콜렉트북$/, ["콜렉트북 포토카드"]]
];
function normQuery(s) {
  return String(s || "").toLowerCase().replace(/[\s\-_.,/·]+/g, "");
}
// 검색어 매칭: '레고 75453'처럼 낱말이 떨어져 있어도
// (제목: '레고 오프월드 샌드크롤러와 머드혼 (75453)') 모든 낱말이 제목 안에 있으면 맞는 것으로 봅니다.
// 예전에는 질의 전체를 한 덩어리 문자열로만 비교해서 이런 상품이 0건으로 사라졌습니다(2026-12-08 수정).
function kdQueryTokens(s) {
  return String(s || "").toLowerCase().split(/[\s+]+/)
    .map(t => t.replace(/[\s\-_.,/·]+/g, ""))
    .filter(Boolean);
}
function kdHayHit(hay, qRaw, qNorm) {
  const hayLow = String(hay || "").toLowerCase();
  const q = String(qRaw || "").trim();
  if (!q) return true;
  if (hayLow.includes(q)) return true;
  const flat = hayLow.replace(/[\s\-_]+/g, "");
  const qn = qNorm || normQuery(q);
  if (qn && flat.includes(qn)) return true;
  const toks = kdQueryTokens(q);
  if (toks.length < 2) return false;
  for (let i = 0; i < toks.length; i++) if (flat.indexOf(toks[i]) < 0) return false;
  return true;
}

// ── 검색 결과 제목 검증 (2026-12-12 4차 QA) ────────────────────────────────
// '닌텐도 스위치 2'를 찾았는데 콜 오브 듀티·헤드셋·다른 게임이 섮여 나와던 문제.
// 몰 검색이 '관련 상품'을 같이 주므로, 제목에 검색어가 들어 있는 상품만 남깁니다.
// '닌텐도'↔'Nintendo'처럼 한/영 표기가 다른 경우를 위해 짝을 맞춰 봅니다.
const KD_Q_ALIAS = [
  ["닌텐도", "nintendo"], ["스위치", "switch"], ["레고", "lego"], ["포켓몬", "pokemon"],
  ["유희왕", "yugioh"], ["원피스", "onepiece"], ["건담", "gundam"], ["건프루", "gunpla"],
  ["피규어", "figure"], ["넨도로이드", "nendoroid"], ["플레이스테이션", "playstation"],
  ["엑스박스", "xbox"], ["아이패드", "ipad"], ["에어팟", "airpods"], ["갤럭시", "galaxy"],
  ["마우스", "mouse"], ["키보드", "keyboard"], ["헤드셋", "headset"], ["모니터", "monitor"],
  ["노트북", "laptop"], ["그래픽카드", "graphic"], ["스타워즈", "starwars"],
  ["마리오", "mario"], ["젤다", "zelda"], ["포켓몬스터", "pokemon"], ["사운드바", "soundbar"]
];
function kdQTokenHit(flat, tok) {
  if (!tok) return true;
  // 숫자만 있는 낱말(2, 5070)은 다른 숫자의 일부에 걸리지 않게 경계를 봅니다.
  if (/^\d+$/.test(tok)) return new RegExp("(^|[^0-9])" + tok + "([^0-9]|$)").test(flat);
  if (flat.indexOf(tok) >= 0) return true;
  for (let i = 0; i < KD_Q_ALIAS.length; i++) {
    const a = KD_Q_ALIAS[i];
    if (tok === a[0] && flat.indexOf(a[1]) >= 0) return true;
    if (tok === a[1] && flat.indexOf(a[0]) >= 0) return true;
  }
  return false;
}
function kdTitleMatchesQuery(it, q, loose) {
  const qn = String(q || "").toLowerCase().replace(/[\s\-_\/]+/g, "");
  if (!qn) return true;
  const t = String((it && it.title) || "").toLowerCase();
  const flat = t.replace(/[\s\-_\/]+/g, "");
  if (!flat) return false;
  if (flat.indexOf(qn) >= 0) return true;
  const toks = String(q || "").toLowerCase().split(/[\s+\-_\/]+/).filter(tk => tk && tk.length >= (tk.length === 1 ? 0 : 1));
  if (!toks.length) return true;
  let hit = 0;
  for (let i = 0; i < toks.length; i++) if (kdQTokenHit(flat, toks[i])) hit++;
  if (loose) return hit > 0;
  return hit === toks.length;
}
function kdFilterByQuery(list, q, loose) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    if (kdTitleMatchesQuery(list[i], q, loose)) out.push(list[i]);
  }
  return out;
}
function searchQueries(q) {
  const base = String(q || "").trim();
  if (!base) return [];
  const out = [base];
  const low = base.toLowerCase();
  const key = normQuery(base);
  for (const [re, alts] of SEARCH_ALIAS) if (re.test(low)) out.push(...alts);
  // 숫자 모델번호는 레고 세트일 가능성이 높아 '레고'를 붙여 한 번 더 조회합니다.
  if (/^\d{4,6}$/.test(key)) out.push(`레고 ${base}`);
  const seen = new Set();
  return out.filter(x => {
    const k = normQuery(x);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 3);
}
// 검색 결과로 들어온 상품이 '키덜트 상품'인지 보는 최소 신호 (숫자만 넣은 검색의 동음어 차단)
// '네이플스' 안의 '플스'처럼 짧은 낱말이 다른 단어에 섮여 걸리지 않도록 직접 적습니다.
const SEARCH_KIDULT_RE = new RegExp(
  [
    "레고|lego|브릭|블록|미니피규어|프라모델|건프라|건담|조이드|코토부키야|피규어|넨도로이드|피그마|핫토이|반다이|토미카|다이캐스트",
    "그래픽카드|지포스|rtx|라데온|라이젠|메인보드|\\bssd\\b|nvme|키보드|기계식|키캡|마우스|헤드셋|모니터|노트북",
    "닌텐도|스위치\\s*2|플레이스테이션|ps[45]|\\bxbox\\b|듀얼센스|조이콘|게임\\s*타이틀",
    "올레드|oled|qled|스탠바이미|사운드바|프로젝터",
    "태블릿|아이패드|ipad|갤럭시\\s*탭",
    "포켓몬\\s*카드|유희왕|\\btcg\\b|트레이딩\\s*카드|부스터\\s*(박스|팩)",
    "카드\\s*슬리브|포카\\s*슬리브|탑로더|드래곤\\s*쉴드|덱케이스|카드\\s*바인더|카드\\s*용품",
    "장식장|진열장|모니터암|데스크\\s*(매트|패드|조명)|아크릴\\s*케이스"
  ].join("|"),
  "i"
);
// 모델번호만 같을 뿐 키덜트 상품이 아닌 것(가방·신발·의류·주얼리·생필품)
const SEARCH_OFFTOPIC_RE = /가방|백팩|숄더백|토트백|크로스백|에코백|지갑|벨트|구두|단화|스니커즈|운동화|샌들|슬리퍼|\b뮬\b|로퍼|부츠|패딩|자켓|재킷|코트|블라우스|니트|맨투맨|후드|티셔츠|셔츠|팬츠|바지|청바지|속옷|브라|팬티|양말|목걸이|귀걸이|반지(?!의)|팔찌|시계|향수|화장품|립스틱|세럼|앰플|마스크팩|샴푸|세제|휴지|기저귀|분유|사료|간식|원두|생수|정육|반찬|도어락|연습장|볼펜|샤프/i;
// 제목만 보고 카테고리를 추정합니다(확신할 수 없으면 빈 값).
function guessCat(title) {
  const t = String(title || "");
  if (/레고|lego|브릭|블록/i.test(t)) return "lego";
  if (/키보드|기계식|키캡|마우스|헤드셋|모니터|그래픽카드|rtx|ssd|노트북/i.test(t)) return "pc";
  if (/아이패드|ipad|태블릿|갤럭시\s*탭/i.test(t)) return "tablet";
  if (/\btv\b|티비|올레드|oled|사운드바|프로젝터/i.test(t)) return "tv";
  if (/닌텐도|스위치|플레이스테이션|ps5|xbox|게임/i.test(t)) return "game";
  if (/피규어|프라모델|건담|넨도로이드|핫토이|반다이|피그마/i.test(t)) return "figure";
  if (/포켓몬|유희왕|\btcg\b|트레이딩\s*카드/i.test(t)) return "card";
  if (/모니터암|데스크\s*매트|데스크\s*조명|장식장|진열장/i.test(t)) return "decor";
  return "";
}
// 지금 화면의 검색어로 이 상품이 검색 결과에 포함되는지 (별칭·확장 검색 결과 포함)
function searchQueryHit(it, qRaw, qNorm, activeQ) {
  const hay = `${it.title || ""} ${it.code || ""} ${it.catLabel || ""} ${it.sub || ""}`;
  if (kdHayHit(hay, qRaw, qNorm)) return true;
  if (activeQ && it._q && it._q === activeQ) return true;
  return false;
}

function normalizeLiveItem(x, hint, ctx) {
  if (!x || !x.id || !x.title) return false;
  if (!Number(x.now) || Number(x.now) <= 0) return false;
  // 2026-12-12 2차 QA: 판매처 제목 잡티(앞자리 긴 숫자·끊긴 괄호·잘못된 세트번호)를 정리합니다.
  try { x.title = kdCleanTitle(x.title); } catch (eCT) {}
  if (isTestNoiseTitle(x.title)) return false;
  // 몰의 'No image' 빈 그림(noimg.gif 등)은 사진이 아니므로 버리고 카테고리 아이콘 타일로 보여 줍니다.
  if (x.thumbUrl && isNoImageUrl(x.thumbUrl)) { x.thumbUrl = ""; x._noimg = true; }
  if (x.img && isNoImageUrl(x.img)) x.img = "";
  if (x.thumbUrl) x.thumbUrl = optImgUrl(x.thumbUrl);
  const now = Number(x.now) || 0;
  const title = String(x.title || "");
  kdSanePrices(x);
  // 숫자 모델번호 검색은 그 번호가 독립된 낱말로 있는 상품만 보여 줍니다.
  // (AKB75375501 같은 다른 제품 코드에 번호가 묻힌 리모컨·부품을 걸러 냄)
  if (ctx && ctx.q) {
    const qNum = normQuery(ctx.q);
    if (/^\d{4,6}$/.test(qNum) && !new RegExp(`${qNum}([^0-9]|$)`).test(title)) return false;
  }
  const hintCat = hint && hint.cat && hint.cat !== "hot" && hint.cat !== "fav" ? String(hint.cat) : "";
  const hintSub = hint && hint.sub ? String(hint.sub) : "";
  const hintSub3 = hint && hint.sub3 ? String(hint.sub3) : "";
  const trustedHint = !!(hintCat && hintSub && hintSub !== "전체");
  if (trustedHint) {
    // 하위 탭에서 직접 검색한 결과는 그 탭의 상품으로 신뢰한다.
    // 명백한 부속품/액세서리와 명백한 다른 카테고리만 걸러 낸다.
    if (isJunkAccessory(x)) return false;
    const subTokens = hintSub.split("/").map(s => s.trim()).filter(Boolean);
    const wantsAccessory = subTokens.some(t => /액세서리|부속|케이블|거치대/.test(t));
    if (!wantsAccessory) {
      const hitAcc = !CARD_ACC_OK_RE.test(title) && HINT_ACCESSORY_WORDS.some(
        w => title.includes(w) && !subTokens.some(t => t.includes(w) || w.includes(t))
      );
      if (hitAcc && now < 30000) return false;
    }
    if (hintCat === "figure" && !figureSubOwnsTitleWords() && FIGURE_NOISE_RE.test(title)) return false;
    if (hintCat === "card" && CARD_ACC_NOISE_RE.test(title)) return false;
    if (hintCat === "card" && CARD_NOISE_RE.test(title) && !CARD_ACC_OK_RE.test(title)) return false;
    const clsHint = classifyLive(x);
    // 여성 모드의 인형·가챠·데스크테리어 탭: 검색어가 제목에 그대로 있는 상품은
    // 자동 분류가 달라도(예: 젤리캣 → figure) 그 탭에 남겨 둡니다.
    const qRawHint = ctx && ctx.qRaw ? String(ctx.qRaw) : "";
    const titleHitQuery = qRawHint
      ? qRawHint.split(/[\s+]+/).filter(t => t.length >= 2).some(t => title.toLowerCase().indexOf(t.toLowerCase()) >= 0)
      : false;
    if (clsHint.confident && clsHint.cat !== hintCat && !titleHitQuery) return false;
    const excludeRe = SUB_EXCLUDE[hintCat + "|" + hintSub];
    if (excludeRe && excludeRe.test(title)) return false;
    const re3 = hintSub3 && hintSub3 !== "전체" ? FIGURE_MATCH3[hintSub3] : null;
    if (re3 && !re3.test(title)) return false;
    x.cat = hintCat;
    x.sub = hintSub;
    if (hintSub3) x.sub3 = hintSub3;
  } else {
    const cls = classifyLive(x);
    // 여성 모드의 가챠·인형·데스크테리어 탭: 검색어가 제목에 그대로 있으면
    // 자동 분류가 figure/lego여도 그 탭 상품으로 인정합니다(탭이 비지 않게).
    const qRaw0 = ctx && ctx.qRaw ? String(ctx.qRaw) : "";
    const femForce = FEMALE_MODE && !!hintCat && (hintCat === "gacha" || hintCat === "doll" || hintCat === "decor") &&
      !!qRaw0 && qRaw0.split(/[\s+]+/).filter(t => t.length >= 2).some(t => title.toLowerCase().indexOf(t.toLowerCase()) >= 0);
    if (femForce) {
      if (isJunkAccessory(x)) return false;
      if ((hintCat === "gacha" || hintCat === "doll") && FEM_APPAREL_RE.test(title)) return false;
      x.cat = hintCat;
      x.sub = "";
    } else if (!cls.confident) {
      // 사용자가 직접 검색한 결과는 카테고리를 확신할 수 없어도 보여 줍니다.
      // (예: 'AULA F87'처럼 제목에 '키보드' 없이 '기계식'만 있는 상품)
      const q = ctx && ctx.q ? String(ctx.q) : "";
      const hitQuery = q
        ? searchQueryHit(x, String(ctx.qRaw || q).toLowerCase(), normQuery(q), "")
        : false;
      if (!hitQuery) return false;
      // 제목에 검색어가 그대로 있으면 키덜트 신호 사전에 없어도 보여 줍니다(예: '산리오' 인형·키링).
      if (!SEARCH_KIDULT_RE.test(title) && !hitQuery) return false;
      if (SEARCH_OFFTOPIC_RE.test(title)) return false;
      x.cat = guessCat(title);
      x.sub = "";
      if (isJunkAccessory(x, { free: true })) return false;
    } else {
      x.cat = cls.cat;
      x.sub = cls.sub;
      if (cls.cat === "card" && CARD_NOISE_RE.test(title)) return false;
      if (isJunkAccessory(x, { free: !!(ctx && ctx.q) })) return false;
      // 대분류(하위 '전체')로 검색한 결과는 서버에 그 카테고리로 요청한 것이므로
      // 자동 분류가 달라도(포켓몬 카드 → 잡화/피규어 등) 그 탭에 넣어 줍니다.
      // (예전에는 카드·레고 탭에 실시간 상품이 하나도 안 붙었습니다.)
      // 단, 제목이 다른 카테고리 키워드와 확실히 맞으면 그 카테고리를 지켜 줍니다(피규어 탭에 카드가 새지 않게).
      if (hintCat && hintCat !== "hot" && hintCat !== "all" && hintCat !== "fav") {
        const ownRe = USED_CAT_TITLE_RE[hintCat];
        const clsOwn = cls.cat === hintCat || !cls.confident;
        const titleOwn = !ownRe || ownRe.test(title);
        if (clsOwn || titleOwn) { x.cat = hintCat; x.sub = ""; }
      }
    }
  }
  x.isLive = true;
  // 어떤 검색어로 가져온 결과인지 남겨 두어, 별칭 검색(독거미 → AULA F87) 결과도
  // 제목에 검색어가 없어도 같은 검색 화면에서 계속 보이게 합니다.
  if (ctx && ctx.q) x._q = normQuery(ctx.q);
  // 이미 받아 둔 판매처 중앙값이 있으면 바로 적용합니다.
  if (String(x.id || "").startsWith("live-") && REF_CACHE.size) {
    const cachedRef = REF_CACHE.get(String(x.id).slice(5));
    if (cachedRef) {
      x.refMedian = cachedRef.median;
      x.refCount = cachedRef.count;
      // 이미 확인해 둔 판매처 기준값이 있으면 집계 최저가 오류(리븐델 56,960원 등)를 바로 고칩니다.
      try { kdRepairPriceFromRef(x, cachedRef); } catch (eRP) {}
    }
  }
  // 판매처 최고가(high)만 실제 값으로 쓰고, 과장된 호가를 '정가'처럼 보여 주지 않는다.
  if (!Number(x.high) || Number(x.high) < now) x.high = Math.max(Number(x.orig) || 0, now);
  x.orig = Number(x.orig) > now ? Number(x.orig) : now;
  if (!Number(x.low) || Number(x.low) > now) x.low = now;
  if (!Number(x.avg)) x.avg = Math.round((Number(x.low) + Number(x.high)) / 2);
  // 최저가의 1.5배를 넘는 고점·정가는 단종/웃돈 호가로 보고 지표에서 제외합니다.
  if (Number(x.high) > now * 2.0) x.high = now;
  if (Number(x.orig) > now * 2.0) x.orig = now;
  if (Number(x.avg) > now * 1.35 || Number(x.avg) < now) x.avg = Math.round((Number(x.low) + Number(x.high)) / 2);
  if (!Array.isArray(x.history) || x.history.length < 3) x.history = [Number(x.high), Number(x.avg), now];
  // 2026-12-12 2차 QA: 최저가의 2배를 넘는 '어제 가격'은 다른 상품·호가라 표시하지 않습니다
  // ('어제보다 671,050원 내렸어요' 같은 비현실적인 문구 차단)
  x.history = x.history.map(v => { const n = Number(v) || 0; return (n > now * 2 || n <= 0) ? now : n; });
  // 카드 태그 줄이 길어지지 않게 브랜드명과 판매처 수만 남긴다.
  if (x.catLabel) x.catLabel = String(x.catLabel).split(" · ")[0];
  else x.catLabel = "실시간 최저가";
  if (x.tag) {
    const n = String(x.tag).match(/(\d+)/);
    x.tag = n ? `${n[1]}곳` : "";
  }
  // 해외 직구/예약상품은 최저가와 혼동되지 않도록 배지로 따로 표시합니다.
  const BADGE_OK = /^(해외|예약|품절)$/;
  x.badges = (Array.isArray(x.badges) ? x.badges : []).filter(b => BADGE_OK.test(String(b))).slice(0, 2);
  if (!x.badges.length) {
    const bt = String(x.title || "");
    if (/^\s*\[?해외\]/.test(bt)) x.badges.push("해외");
    else if (/^\s*\[?예약/.test(bt)) x.badges.push("예약");
  }
  return true;
}

async function loadHomeMix() {
  const myToken = ++activeReqToken;
  kdApiDropLow();
  const moreWrap = document.getElementById("liveMoreWrap");
  liveQuery = "";
  livePage = 1;
  const homeKey = FEMALE_MODE ? "__home_fem3__" : "__home__";
  const cached = getLiveCache(homeKey);
  if (cached && cached.length) {
    // 2026-12-12 탭 전환 렉: 화면의 목록과 캐시의 id가 이미 같으면 rehydrate(복사·정규화)도 생략합니다.
    const idsSame = LIVE_ITEMS.length === cached.length &&
      LIVE_ITEMS.every((x, i) => x && cached[i] && String(x.id) === String(cached[i].id));
    if (idsSame) { moreWrap.style.display = "block"; return; }
    const nextItems = rehydrateLive(cached);
    const sameLive = LIVE_ITEMS.length === nextItems.length &&
      LIVE_ITEMS.every((x, i) => x && nextItems[i] && String(x.id) === String(nextItems[i].id));
    LIVE_ITEMS = nextItems;
    moreWrap.style.display = "block";
    if (!sameLive) {
      render();
      try { renderTop3(); } catch (e) {}
    }
    return;
  }
  LIVE_ITEMS = [];
  moreWrap.style.display = "none";
  const apiBase = "";
  const seen = new Set();
  let seedFails = 0;
  const fetchSeed = async (k) => {
    try {
      // 시드 응답이 0건·실패면 apiSearchJson 이 1회 자동 재시도합니다.
      const data = await apiSearchJson(k, 1, "");
      if (myToken !== activeReqToken || usedMode) return;
      if (!data || !Array.isArray(data.items)) { seedFails += 1; return; }
      let changed = false;
      for (const x of data.items) {
        if (!normalizeLiveItem(x)) continue;
        const tkey = "t:" + String(x.title || "").replace(/\s+/g, "").slice(0, 70);
        if (seen.has(x.id) || seen.has(tkey)) continue;
        seen.add(x.id); seen.add(tkey); LIVE_ITEMS.push(x); changed = true;
      }
      if (changed) {
        moreWrap.style.display = "block";
        scheduleRender();
      }
    } catch { seedFails += 1; }
  };
  // 1) 첫 화면은 핵심 시드 6개만 먼저 불러 채웁니다(나머지 시드는 스크롤 시 loadNextInfinite 가 이어서 조회).
  // 2026-12-31 속도: 부트에서 12~15개 검색 JSON 을 한꺼번에 받던 것을 6개로 줄여 첫 화면·검색 응답을 지키습니다.
  await Promise.all(homePrioritySeeds().slice(0, 6).map(fetchSeed));
  if (myToken === activeReqToken && LIVE_ITEMS.length) render();
  // 핵심 시드가 통째로 실패했으면(모바일 네트워크 끊김·워커 429·타임아웃) 한 번만 더 시도합니다.
  // 이 재시도가 없으면 화면이 '불러오는 중'에서 그대로 멈춰 보입니다.
  if (myToken === activeReqToken && !usedMode && !LIVE_ITEMS.length && seedFails > 0) {
    await new Promise(res => setTimeout(res, 1200));
    if (myToken !== activeReqToken || usedMode) return;
    seedFails = 0;
    await Promise.all(homePrioritySeeds().map(fetchSeed));
    if (myToken === activeReqToken && LIVE_ITEMS.length) render();
  }
  // 2) 나머지 인기 카테고리는 첫 화면을 막지 않도록 여기서 더 받지 않습니다.
  // 사용자가 아래로 스크롤하면 loadNextInfinite → homeMixPage+1 이 같은 시드로 이어 붙입니다.
  // 도중에 모드 전환·검색으로 교체됐으면 이 응답은 버립니다(다른 모드의 캐시를 덮어쓰지 않게).
  if (myToken !== activeReqToken) return;
  if (LIVE_ITEMS.length) {
    window.__kdLoadFailedAt = 0;
    setLiveCache(homeKey, LIVE_ITEMS);
  } else {
    // 하나도 못 받았으면 '0건'이 아니라 '불러오기 실패'로 남기고 지금 화면을 다시 그립니다.
    try { window.__kdLoadFailedAt = Date.now(); render(); } catch (eFail) {}
  }
  // 실시간 상품이 도착한 뒤 오늘의 핫딜 줄도 그 모드에 맞게 다시 그립니다.
  try { renderTop3(); } catch (e) {}
}

async function runLiveMultiSearch(queries, hint) {
  if (usedMode) return;
  const list = (Array.isArray(queries) ? queries : [queries]).map(q => String(q || "").trim()).filter(Boolean);
  if (!list.length) return;
  if (window.kdTrack) {
    try { kdTrack("cat_seed", { qs: list.slice(0, 8), cat: String((hint && hint.cat) || activeCat || ""), sub: String((hint && hint.sub) || activeSub || ""), source: "category" });
    } catch (e) {}
  }
  const myToken = ++activeReqToken;
  kdApiDropLow();
  const moreWrap = document.getElementById("liveMoreWrap");
  const cacheKey = "multi2:" + list.join("|");
  liveQuery = list[0];
  livePage = 2;
  const cached = getLiveCache(cacheKey);
  if (cached && cached.length) {
    LIVE_ITEMS = kdCleanLiveList(rehydrateLive(cached, hint), (hint && hint.cat) || activeCat);
    moreWrap.style.display = LIVE_ITEMS.length >= 15 ? "block" : "none";
    liveBusy = false;
    kdLoadKey = "";
    render();
    return;
  }
  const keep = hint && hint.cat
    ? kdCleanLiveList(LIVE_ITEMS.filter(x => (hint.sub && hint.sub !== "전체") ? matchesSub(x, hint.cat, hint.sub, hint.sub3) : x.cat === hint.cat), hint.cat)
    : [];
  LIVE_ITEMS = keep;
  moreWrap.style.display = keep.length >= 15 ? "block" : "none";
  liveBusy = !keep.length;
  render();
  const apiBase = "";
  const seen = new Set();
  for (const x of LIVE_ITEMS) {
    if (x && x.id) seen.add(x.id);
    if (x && x.title) seen.add("t:" + String(x.title).replace(/\s+/g, "").slice(0, 70));
  }
  let added = 0;
  let fails = 0;
  // 첫 검색어만 2페이지까지, 나머지 검색어는 1페이지씩(워커·원본몰 몰림 방지).
  const plan = list.map((q, i) => (i === 0 ? [1, 2] : [1]));
  const subMap = (hint && hint.cat && CAT_MULTI_SUB[hint.cat]) || null;
  await Promise.all(
    list.map(async (q, qi) => {
      await Promise.all(
        plan[qi].map(async (pg) => {
          try {
            // 검색어마다 소분류 힌트를 따로 줘서, 제목에 검색어가 그대로 없어도 그 탭 상품으로 받아들입니다.
            const h = (subMap && subMap[q]) ? Object.assign({}, hint, { sub: subMap[q], sub3: "전체" }) : hint;
            const data = await apiSearchJson(q, pg, (h && h.cat) || activeCat || "");
            if (myToken !== activeReqToken || usedMode) return;
            if (!data || !Array.isArray(data.items)) { fails += 1; return; }
            for (const x of data.items) {
              if (!normalizeLiveItem(x, h, { q: q, qRaw: q })) continue;
              const tkey = "t:" + String(x.title || "").replace(/\s+/g, "").slice(0, 70);
              if (seen.has(x.id) || seen.has(tkey)) continue;
              seen.add(x.id); seen.add(tkey); LIVE_ITEMS.push(x); added++;
            }
            scheduleRender();
          } catch {}
        })
      );
    })
  );
  moreWrap.style.display = added >= 15 ? "block" : "none";
  try { kdApplyOrigFallback(LIVE_ITEMS); } catch (eOF0) {}
  if (myToken === activeReqToken) {
    if (LIVE_ITEMS.length) {
      window.__kdLoadFailedAt = 0;
      setLiveCache(cacheKey, LIVE_ITEMS);
    } else if (fails > 0) {
      // 0건이 아니라 '못 불러옴' — 화면에 그렇게 표시합니다.
      try { window.__kdLoadFailedAt = Date.now(); } catch (eLF) {}
    }
  }
  liveBusy = false;
  render();
}

// 헤더 검색창으로 상품을 찾으면 키덜트존·캘린더·지도 화면을 닫고 '최저가' 탭으로 돌아갑니다.
// (키덜트존이 열린 채로 검색하면 결과가 그 뒤에 그려지고, 하단 내비도 키덜트존이 활성으로 남던 문제 — 2026-12-12 QA)
function kdExitOverlaysForSearch() {
  try { if (window.kdGalClose) window.kdGalClose(); } catch (e) {}
  try { if (window.kdCalClose) window.kdCalClose(); } catch (e) {}
  try { if (typeof setNavActive === "function") setNavActive("home"); } catch (e) {}
}

async function runLiveSearch(q, page = 1, hint = null) {
  if (usedMode) return;
  // 카테고리 칩·목록용 호출(hint)이 아닌 '검색창 검색'일 때만 다른 화면을 닫습니다.
  if (page === 1 && !hint) { try { kdExitOverlaysForSearch(); kdExitFavViewForSearchNow(); } catch (eEx) {} }
  if (page === 1 && window.kdTrack) {
    try { kdTrack("search", { q: String(q || "").slice(0, 160), cat: String((hint && hint.cat) || activeCat || ""), sub: String((hint && hint.sub) || activeSub || ""), source: hint ? "category" : "query" });
    } catch (e) {}
  }
  if (page === 1) { kdApiDropLow(); try { kdResetInfinite(); } catch (eRI1) {} }
  const myToken = page === 1 ? ++activeReqToken : activeReqToken;
  const liveHint = hint || null;
  const moreWrap = document.getElementById("liveMoreWrap");
  if (!q) return;
  if (page === 1) { try { kdProgStart(); } catch (eP0) {} }
  liveQuery = q;
  livePage = page;
  if (page === 1) {
    const cached = getLiveCache(q);
    if (cached && cached.length) {
      LIVE_ITEMS = kdCleanLiveList(rehydrateLive(cached, liveHint, { q: q, qRaw: String(q).toLowerCase() }), (liveHint && liveHint.cat) || activeCat, !liveHint);
      livePage = 2;
      moreWrap.style.display = cached.length >= 15 ? "block" : "none";
      liveBusy = false;
      kdLoadKey = "";
      render();
      try { kdProgDone(); } catch (eP1) {}
      return;
    }
    const keep = liveHint && liveHint.cat
      ? kdCleanLiveList(LIVE_ITEMS.filter(x => (liveHint.sub && liveHint.sub !== "전체") ? matchesSub(x, liveHint.cat, liveHint.sub, liveHint.sub3) : x.cat === liveHint.cat), liveHint.cat)
      : [];
    LIVE_ITEMS = keep;
    moreWrap.style.display = keep.length ? "block" : "none";
    liveBusy = !keep.length;
    render();
  }
  try {
    const apiBase = "";
    const pagesToFetch = page === 1 ? [1, 2] : [page];    if (page === 1) livePage = 2;
    const seen = new Set(LIVE_ITEMS.map(x => x.id));
    for (const x of LIVE_ITEMS) if (x && x.title) seen.add("t:" + String(x.title).replace(/\s+/g, "").slice(0, 70));
    let added = 0;
    let fails = 0;
    // 별칭·모델명 확장(독거미 → AULA F87, 10316 → 레고 10316)해서 같이 조회합니다.
    const ctx = { q: q, qRaw: String(q).toLowerCase() };
    const queries = page === 1 ? searchQueries(q) : [q];
    const jobs = [];
    queries.forEach((qq, qi) => {
      for (const pg of (qi === 0 ? pagesToFetch : [1])) jobs.push([qq, pg]);
    });
    await Promise.all(
      jobs.map(async ([qq, pg]) => {
        try {
          const data = await apiSearchJson(qq, pg, (liveHint && liveHint.cat) || activeCat || "");
          if (myToken !== activeReqToken || usedMode) return;
          if (!data || !Array.isArray(data.items)) { fails += 1; return; }
          let changed = false;
          for (const x of data.items) {
            if (!normalizeLiveItem(x, liveHint, ctx)) continue;
            const tkey = "t:" + String(x.title || "").replace(/\s+/g, "").slice(0, 70);
            if (seen.has(x.id) || seen.has(tkey)) continue;
            seen.add(x.id); seen.add(tkey); LIVE_ITEMS.push(x); added++; changed = true;
          }
          if (changed) scheduleRender();
        } catch {}
      })
    );
    moreWrap.style.display = added >= 15 ? "block" : "none";
    try { kdApplyOrigFallback(LIVE_ITEMS); } catch (eOF1) {}
    if (page === 1 && myToken === activeReqToken) {
      if (LIVE_ITEMS.length) {
        window.__kdLoadFailedAt = 0;
        setLiveCache(q, LIVE_ITEMS);
      } else if (fails > 0) {
        try { window.__kdLoadFailedAt = Date.now(); } catch (eLF2) {}
      }
    }
  } catch (err) {} finally {
    if (page === 1 && myToken === activeReqToken) {
      liveBusy = false;
      render();
    }
    if (page === 1) { try { kdProgDone(); } catch (eP2) {} }
  }
}

const sortPillsEl = document.getElementById("sortPills");
if (sortPillsEl) {
  const syncPills = (mode) => {
    sortPillsEl.querySelectorAll(".sort-pill").forEach(b => b.classList.toggle("active", b.dataset.sort === mode));
  };
  syncPills(document.getElementById("sort").value || "pop");
  sortPillsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".sort-pill");
    if (!btn) return;
    document.getElementById("sort").value = btn.dataset.sort;
    syncPills(btn.dataset.sort);
    try { if (window.kdTrack) window.kdTrack("sort_click", { sort: String(btn.dataset.sort || ""), mode: window.kdModeName ? window.kdModeName() : "male", tab: "home" }); } catch (e) {}
    render();
  });
}
document.getElementById("sort").addEventListener("change", () => { render(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
if (location.protocol.startsWith("http")) {
  const psb = document.getElementById("promptSyncBtn");
  if (psb) {
    psb.removeAttribute("href");
    psb.innerHTML = icon("refresh", 15) + "<span>실시간 최저가 새로고침</span>";
    psb.style.cursor = "pointer";
    psb.addEventListener("click", (e) => {
      e.preventDefault();
      kdResetHomePin();
      if (liveQuery) runLiveSearch(liveQuery, 1);
      else triggerCatLive();
      showToast("실시간 최저가를 다시 불러왔습니다");
    });
  }
}

let homeMixPage = 1;
// 2026-12-08: 기본 홈 피드는 키덜트 핵심(레고·피규어·카드·가챠) 위주로 채웁니다.
// RTX·TV·아이패드 같은 일반 가전/PC는 '컴퓨터·태블릿·TV' 탭에서 그대로 보입니다.
const PRIORITY_SEEDS = [
  "레고 스타워즈", "레고 테크닉", "건프라 RG",
  "닌텐도 스위치 2", "PS5", "피규어"
];
const REST_SEEDS = [
  "레고", "핫토이", "원피스 피규어",
  "닌텐도 스위치", "레고 닌자고", "레고 마인크래프트",
  "포켓몬 카드 테라스탈 페스타", "포켓몬 카드 151", "유희왕 카드", "원피스 카드", "가챠 캡슐토이",
  "피규어", "산리오", "레고 아이콘"
];
const homeMixSeeds = PRIORITY_SEEDS.concat(REST_SEEDS);
let loadingMore = false;
let catMorePage = 1;
let usedMorePage = 0;
let usedMoreBusy = false;
// '상품 더 보기'용 다음 페이지 미리 받기 — 눌렀을 때 0.05초에 붙이기 위한 버퍼
let KD_MORE = { key: "", items: [], busy: false, page: 1 };
function kdMoreKey() { return [activeCat, activeSub, activeSub3].join("|"); }
async function kdPrefetchMoreNow() {
  if (usedMode || activeCat === "fav" || document.getElementById("q").value.trim()) return;
  const key = kdMoreKey();
  if (KD_MORE.busy) return;
  if (KD_MORE.key === key && KD_MORE.items.length >= 8) return; // 이미 준비됨
  if (KD_MORE.key !== key) KD_MORE = { key: key, items: [], busy: false, page: 1 };
  const qs = kdMoreQueriesForView().filter(Boolean).slice(0, 3);
  if (!qs.length) return;
  KD_MORE.busy = true;
  KD_MORE.page += 1;
  const page = KD_MORE.page;
  const hint = { cat: activeCat, sub: activeSub, sub3: activeSub3 };
  const have = new Set(LIVE_ITEMS.map(x => x.id));
  for (const x of LIVE_ITEMS) if (x && x.title) have.add("t:" + String(x.title).replace(/\s+/g, "").slice(0, 70));
  try {
    await Promise.all(qs.map(async q => {
      try {
        const d = await apiSearchJson(q, page, activeCat, 0, true);
        if (!d || !Array.isArray(d.items)) return;
        for (const x of d.items) {
          if (!normalizeLiveItem(x, hint, { q, qRaw: q })) continue;
          const tk = "t:" + String(x.title || "").replace(/\s+/g, "").slice(0, 70);
          if (have.has(x.id) || have.has(tk)) continue;
          have.add(x.id); have.add(tk); KD_MORE.items.push(x);
        }
      } catch (e) {}
    }));
  } finally { KD_MORE.busy = false; }
}
function kdSchedulePrefetchMore(delay) {
  try {
    const run = () => { kdPrefetchMoreNow().catch(() => {}); };
    setTimeout(() => {
      if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 2500 });
      else run();
    }, typeof delay === "number" ? delay : 800);
  } catch (e) {}
}
const USED_EXTRA_QUERIES = ["레고", "피규어", "건담 프라모델", "닌텐도 스위치", "포켓몬 카드", "가챠", "키링", "인형", "스타워즈", "원피스"];
function kdMoreQueriesForView() {
  const cat = activeCat, sub = activeSub, sub3 = activeSub3;
  if (!cat || cat === "fav" || cat === "hot") return [];
  if (sub && sub !== "전체") {
    const fem = FEMALE_MODE ? FEMALE_SUB_QUERY[cat + "|" + sub] : null;
    if (fem && fem.length) return fem.slice();
    const qs = subQueries(cat, sub, sub3);
    if (qs.length) return qs.slice();
  }
  const multi = (FEMALE_MODE && FEMALE_CAT_MULTI[cat]) || CAT_MULTI[cat];
  if (Array.isArray(multi) && multi.length) return multi.slice();
  return [(FEMALE_MODE && FEMALE_CAT_BASE[cat]) || CAT_QUERY_BASE[cat] || ""].filter(Boolean);
}
// 카테고리 탭에서 '상품 더 보기': 다음 페이지 + 아직 안 부른 하위 쿼리로 새 상품을 받아 아래에 이어 붙입니다.
async function kdLoadMoreCategory() {
  const cat = activeCat, sub = activeSub, sub3 = activeSub3;
  catMorePage += 1;
  const hint = { cat, sub, sub3 };
  const qs = kdMoreQueriesForView().filter(Boolean).slice(0, 6);
  if (!qs.length) return;
  const seen = new Set(LIVE_ITEMS.map(x => x.id));
  for (const x of LIVE_ITEMS) if (x && x.title) seen.add("t:" + String(x.title).replace(/\s+/g, "").slice(0, 70));
  let added = 0;
  await Promise.all(qs.map(async q => {
    try {
      const d = await apiSearchJson(q, catMorePage, cat);
      if (!d || !Array.isArray(d.items)) return;
      for (const x of d.items) {
        if (!normalizeLiveItem(x, hint, { q, qRaw: q })) continue;
        const tk = "t:" + String(x.title || "").replace(/\s+/g, "").slice(0, 70);
        if (seen.has(x.id) || seen.has(tk)) continue;
        seen.add(x.id); seen.add(tk); LIVE_ITEMS.push(x); added++;
      }
    } catch (e) {}
  }));
  if (added) { try { kdApplyOrigFallback(LIVE_ITEMS); } catch (eOF2) {} render(); }
}
// 중고 탭에서 '상품 더 보기': 아직 안 쓴 검색어로 3사 매물을 더 받아 아래에 붙입니다.
async function kdLoadMoreUsed() {
  if (usedMoreBusy) return 0;
  // 검색어로 찾는 중에는 카테고리용 잡다한 검색어 풀을 돌리지 않습니다
  // (검색 결과에 관계없는 매물이 섞이는 문제). 같은 검색의 3사 매물을 이미 다 보여 준 상태면 그대로 끝냅니다.
  if (USED_QUERY) return 0;
  usedMoreBusy = true;
  let addedTotal = 0;
  try {
    const pool = (FEMALE_MODE ? FEMALE_USED_QUERIES : USED_EXTRA_QUERIES).slice();
    const have = new Set(USED_ITEMS.map(x => x.platform + "|" + (x.id || x.url || x.title)));
    // 한 번에 너무 많이(10개 검색어) 돌리면 다음 스크롤이 오래 기다리므로 3개씩만 시도합니다.
    const tries = Math.min(3, pool.length);
    for (let i = 0; i < tries; i++) {
      const q = pool[(usedMorePage + i) % pool.length];
      usedMorePage++;
      try {
        const r = await fetch(`/api/used?q=${encodeURIComponent(q)}`);
        if (!r.ok) continue;
        const d = await r.json();
        const rows = Array.isArray(d && d.items) ? d.items : [];
        let added = 0;
        for (const x of rows) {
          if (!x || !x.title || !(Number(x.price) > 0)) continue;
          // 지금 보고 있는 카테고리·소분류에 맞는 매물만 붙입니다(엉뚱한 카테고리 유입 차단).
          try { if (!usedTitleMatch(x.title)) continue; } catch (eTM) {}
          const k = String(x.platform || "") + "|" + (x.id || x.url || x.title);
          if (have.has(k)) continue;
          have.add(k);
          USED_ITEMS.push(Object.assign({}, x, { price: Number(x.price) || 0 }));
          added++;
        }
        if (added) { addedTotal += added; renderUsed(); break; }
      } catch (e) {}
    }
  } finally { usedMoreBusy = false; }
  return addedTotal;
}
// 중고 목록의 무한 스크롤 기준: 플랫폼 필터까지 끝난 뒤 실제로 그릴 수 있는 매물 수
let usedMoreEmptyRuns = 0;
function kdUsedTotal() { return Number(window.__usedEntryCount) || 0; }
function kdUsedShown() { return Math.min(kdUsedTotal(), displayLimit); }
// 버퍼가 바닥나기 전에 다음 매물을 조용히 채워 둡니다(스크롤이 끊기지 않게).
let usedPrefetching = false;
async function kdPrefetchUsedMore() {
  if (usedPrefetching || usedMoreBusy || USED_QUERY) return;
  usedPrefetching = true;
  try { await kdLoadMoreUsed(); } catch (e) {} finally { usedPrefetching = false; }
}
// ── 무한 스크롤 ──────────────────────────────────────────────
// '상품 더 보기' 버튼 없이, 목록 하단 센티널이 화면 500px 앞에 닿으면
// 다음 20개를 자동으로 이어 붙입니다. 다 불러온 화면에서는 더 요청하지 않습니다.
var KD_END_KEY = "";
function kdFeedKey() {
  const qEl = document.getElementById("q");
  const q = qEl ? String(qEl.value || "").trim() : "";
  return usedMode
    ? `used|${usedPlatform}|${usedSortMode}|${usedLabel || ""}|${q}`
    : `live|${activeCat}|${activeSub}|${activeSub3}|${q}`;
}
function kdMoreNote(text, kind) {
  const el = document.getElementById("liveMoreNote");
  if (!el) return;
  if (!text) { el.hidden = true; el.innerHTML = ""; return; }
  el.hidden = false;
  el.innerHTML = kind === "spin"
    ? `<span class="live-more-spin" aria-hidden="true"></span><span>${text}</span>`
    : `<span>${text}</span>`;
}
// 목록이 바닥에 닿아 있는데 화면 변화가 없어 Observer가 다시 안 불릴 때, 한 번 더 이어서 시도합니다.
function kdKickIfAtBottom() {
  setTimeout(function () {
    try {
      const s = document.getElementById("liveMoreSentinel");
      if (!s) return;
      const r = s.getBoundingClientRect();
      if (r.top < (window.innerHeight || 0) + 520 && !loadingMore && KD_END_KEY !== kdFeedKey()) loadNextInfinite();
    } catch (e) {}
  }, 450);
}
function kdResetInfinite() {
  KD_END_KEY = "";
  usedMoreEmptyRuns = 0;
  try { kdMoreNote("", 0); } catch (e) {}
}
function kdShownCards() {
  const base = Number(window._lastBaseCount) || (LIVE_ITEMS.length + ITEMS.length);
  return Math.min(base, displayLimit);
}
async function loadNextInfinite() {
  if (activeCat === "fav") return;
  if (loadingMore) return;
  const feedKey = kdFeedKey();
  if (KD_END_KEY === feedKey) return; // 이미 끝까지 봤습니다 — 아래 푸터만 남깁니다.
  if (usedMode) {
    loadingMore = true; // IO가 여러 번 들어와도 한 번만 처리합니다.
    try {
    // 지금 그려 둔(플랫폼 필터까지 통과한) 매물 수를 기준으로 판단합니다.
    // USED_ITEMS 전체 길이가 아니라 '화면에 보여 준 매물'이 남았는지가 기준입니다.
    const shownBefore = kdUsedShown();
    const totalBefore = kdUsedTotal();
    displayLimit += 20;
    renderUsed();
    const shownAfter = kdUsedShown();
    const totalAfter = kdUsedTotal();
    // 아직 화면에 안 보여 준 매물이 남아 있었다 → 방금 20개를 더 그렸으니 실패가 아닙니다.
    if (shownAfter > shownBefore) {
      kdMoreNote("", 0);
      // 버퍼가 거의 바닥이면 다음 스크롤이 즉시 이어지도록 뒤에서 미리 받아 둡니다.
      if (totalAfter > 0 && totalAfter - shownAfter <= 8) kdPrefetchUsedMore();
      return;
    }
    // 보여 준 매물을 다 그렸는데도 다음이 필요합니다 → 백그라운드에서 더 받아 옵니다.
    kdMoreNote("중고 매물을 더 불러오고 있어요…", "spin");
    await kdLoadMoreUsed();
    kdMoreNote("", 0);
    renderUsed();
    // 방금 받은 매물이 지금 탭(플랫폼·카테고리)에 맞아 목록이 늘었으면 계속 갑니다.
    if (kdUsedTotal() > totalAfter || kdUsedShown() > shownAfter) { usedMoreEmptyRuns = 0; return; }
    // 한 번 걸러졌다고 바로 끝내지 않습니다(다른 플랫폼·카테고리만 온 경우가 있음).
    // 연속 2회(검색어 6개) 새 매물이 없을 때만 진짜 끝으로 봅니다.
    usedMoreEmptyRuns += 1;
    if (usedMoreEmptyRuns < 2) { kdKickIfAtBottom(); return; }
    KD_END_KEY = feedKey;
    kdMoreNote("마지막 매물까지 다 봤어요", 0);
    renderUsed();
    } finally { loadingMore = false; }
    return;
  }
  const liveBefore = LIVE_ITEMS.length + ITEMS.length;
  // 이미 받아 둔 다음 페이지가 있으면 즉시 붙입니다(0.05초).
  const keyNow = kdMoreKey();
  if (!document.getElementById("q").value.trim() && KD_MORE.key === keyNow && KD_MORE.items.length) {
    const batch = KD_MORE.items.splice(0, 24);
    const have = new Set(LIVE_ITEMS.map(x => x.id));
    let pushed = 0;
    for (const x of batch) { if (!have.has(x.id)) { LIVE_ITEMS.push(x); have.add(x.id); pushed++; } }
    if (pushed) {
      displayLimit += Math.max(20, pushed);
      render();
      kdSchedulePrefetchMore(300);
      kdMoreNote("", 0);
      return;
    }
  }
  // 이미 받아 둔 상품이 남아 있으면 그중 20개를 더 그립니다.
  if (LIVE_ITEMS.length + ITEMS.length > displayLimit) {
    const shownBefore = kdShownCards();
    displayLimit += 20;
    render();
    if (kdShownCards() <= shownBefore) { KD_END_KEY = feedKey; kdMoreNote("마지막 상품까지 다 봤어요", 0); }
    else kdMoreNote("", 0);
    return;
  }
  loadingMore = true;
  kdMoreNote("상품을 더 불러오고 있어요…", "spin");
  try {
    if (activeCat === "hot" && !document.getElementById("q").value.trim()) {
      homeMixPage++;
      const slice = homePrioritySeeds().concat(homeRestSeeds()).slice(0, 8);
      const seen = new Set(LIVE_ITEMS.map(x => x.id));
      await Promise.all(slice.map(async k => {
        try {
          const d = await apiSearchJson(k, homeMixPage, "");
          if (!d || !Array.isArray(d.items)) return;
          let changed = false;
          for (const x of d.items) {
            if (!normalizeLiveItem(x)) continue;
            const tkey = "t:" + String(x.title || "").replace(/\s+/g, "").slice(0, 70);
            if (seen.has(x.id) || seen.has(tkey)) continue;
            seen.add(x.id); seen.add(tkey); LIVE_ITEMS.push(x); changed = true;
          }
          if (changed) scheduleRender();
        } catch {}
      }));
    } else if (liveQuery) {
      await runLiveSearch(liveQuery, livePage + 1);
    } else {
      await kdLoadMoreCategory();
    }
  } finally {
    loadingMore = false;
    if (LIVE_ITEMS.length + ITEMS.length > liveBefore) kdMoreNote("", 0);
    // 화면에 카드가 한 장도 없는데 '마지막 상품까지 다 봤어요'는 거짓 안내가 됩니다
    // (검색 결과 0건처럼 보이는 원인 — 2026-12-08). 카드가 있을 때만 끝을 알립니다.
    else if (kdShownCards() > 0) { KD_END_KEY = feedKey; kdMoreNote("마지막 상품까지 다 봤어요", 0); }
    else kdMoreNote("", 0);
  }
}

// 목록 하단 센티널이 화면 500px 앞에 들어오면 다음 20개를 자동으로 이어 붙입니다.
if ("IntersectionObserver" in window) {
  const sentinel = document.getElementById("liveMoreSentinel");
  if (sentinel) {
    // 스크롤 중 Observer가 연달아 불려도 프레임당 한 번만 처리합니다(프레임 드롭 방지).
    let kdIoQueued = false;
    const io = new IntersectionObserver(entries => {
      if (!entries.some(en => en.isIntersecting)) return;
      if (kdIoQueued) return;
      kdIoQueued = true;
      const run = () => { kdIoQueued = false; try { loadNextInfinite(); } catch (e) {} };
      if (window.requestAnimationFrame) window.requestAnimationFrame(run);
      else setTimeout(run, 16);
    }, { rootMargin: "500px 0px" });
    io.observe(sentinel);
  }
}

// 예전 베타(?beta=…) 게이트는 본서버로 풀렸습니다. 저장해 둔 여성 모드는 첫 로딩부터 적용합니다.
(function initBetaMode() {
  try { document.documentElement.setAttribute("data-beta", "1"); } catch (e) {}
  let saved = "";
  try { saved = localStorage.getItem("kd_mode") || ""; } catch (e) {}
  // 2026-12-31 여성 키덜트 우선: 저장값이 없는 완전 첫 방문자는 여성 모드로 시작합니다.
  // (되돌리려면 이 한 줄의 female 을 male 로 바꾸면 됩니다.)
  const KD_FIRST_VISIT_MODE = "female";
  if (saved !== "female" && saved !== "male") saved = KD_FIRST_VISIT_MODE;
  // 공유·검수용 링크: ?mode=f → female, ?mode=m → male (female/male 전체 표기도 허용).
  try {
    const mq = String(new URLSearchParams(location.search).get("mode") || "").toLowerCase();
    if (mq === "female" || mq === "f" || mq === "w" || mq === "woman" || mq === "여성") saved = "female";
    else if (mq === "male" || mq === "m" || mq === "man" || mq === "남성") saved = "male";
  } catch (e2) {}
  // 여성 랜딩(/spot/hongdae/·/spot/seongsu/·/cal/gacha/·/zone/)에서 온 홈 진입도 여성 모드로 맞춥니다.
  try {
    const ref = String(document.referrer || "");
    if (!/[?&]mode=/.test(location.search) && /\/(?:spot\/(?:hongdae|seongsu)|cal\/gacha|zone)(?:\/|$)/.test(ref)) saved = "female";
  } catch (eRef) {}
  if (window.kdSetFemaleMode) window.kdSetFemaleMode(saved === "female");
})();

hydrateIcons();
renderTop3();
render();
if (location.hash === "#used") { setTimeout(() => goUsedTab(), 0); }
else if (location.hash === "#fav") { setTimeout(() => goFavTab("fav"), 0); }
else if (location.hash === "#cart") { setTimeout(() => goFavTab("cart"), 0); }
// #gallery·#gal — 키덜트존 바로 열기(공유·검수용). 갤러리 스크립트가 붙은 뒤에 열립니다.
else if (location.hash === "#gallery" || location.hash === "#gal") { setTimeout(function () { if (window.kdGalOpen) window.kdGalOpen(); }, 120); }
renderAlertUI();
// 최저가 SEO 페이지에서 넘어올 때(?q=...&sort=low&sku=123) — 결과가 도착하는 대로 그 상품 상세를 엽니다.
// 목록은 낮은가격순으로 이미 정렬돼 있어, 상세를 닫으면 같은 최저가가 맨 위에 남습니다.
function kdOpenSkuSoon(sku) {
  const want = String(sku || "").trim();
  if (!want) return;
  let n = 0;
  const timer = setInterval(function () {
    n += 1;
    let it = null;
    try { it = window.findItem ? (findItem("live-" + want) || findItem(want)) : null; } catch (e) { it = null; }
    if (it) {
      clearInterval(timer);
      try { if (window.openDetail) window.openDetail(it.id); } catch (e2) {}
      return;
    }
    if (n >= 60) clearInterval(timer); // 15초까지 기다리고 없으면 목록 그대로 둡니다
  }, 250);
}

// ── 2027-01-02 버그2: 제휴·인기순 카드 가격을 /api/detail 실판매처 최저 총액으로 통일 ─────────
// '오늘의 핫딜' 제휴 카드(kdAffiliateDropItems)와 인기순 회전 카드(kdPopRotItem)는 발급 당시
// 한 몰의 가격(예: 76352 G마켓 161,360 · 76924 레고공식몰 58,020)을 그대로 '최저가'처럼 보여 줘
// /api/detail 의 실제 판매처 최저 총액(76352 11번가 151,210+3,500=154,710 · 76924 G마켓 51,170+3,000=54,170)
// 과 어긋났습니다. 레고 품번이 있는 카드는 /api/detail 로 실제 판매처 목록을 받아 최저 총액·최저 몰·
// 제휴 링크를 그 값으로 맞춥니다(그리드·인기순·상세 모달이 같은 값).
var KD_AFF_V_CACHE = {};    // sku -> { malls, total, mall, url, low, high, count } | { fail: 1, at }
var KD_AFF_V_SOURCES = {};  // sku -> { busy, waiters: [] }
var KD_AFF_V_CALLS = 0;
var KD_AFF_V_CAP = 12;

function kdAffSkuOf(it) {
  if (!it) return "";
  var s = String(it.sku || "").replace(/[^0-9]/g, "");
  if (/^\d{4,6}$/.test(s)) return s;
  var t = String(it.title || "");
  if (it.cat !== "lego" && !/레고|lego/i.test(t)) return "";
  var m = t.match(/\((\d{4,6})\)/) || t.match(/(?:^|[^0-9])(\d{5,6})(?:[^0-9]|$)/);
  if (!m && it.cat === "lego") m = t.match(/(?:^|[^0-9])(\d{4})(?:[^0-9]|$)/);
  if (!m) return "";
  var n = m[1];
  if (n.length === 4 && Number(n) >= 1900 && Number(n) <= 2100) return "";
  return n;
}
function kdAffVGet(d) {
  var v = d && d.__kdV;
  return (v && Array.isArray(v.malls) && v.malls.length) ? v : null;
}
function kdAffVerifiedFromMalls(malls) {
  var list = mallSortByTotal(filterOutlierMalls(malls));
  var priced = list.filter(function (m) { return m && Number(m.price) > 0; });
  if (!priced.length) return null;
  var best = priced[0];
  var bestTotal = (Number(best.price) || 0) + mallFee(best.delivery, best.name);
  var totals = priced.map(function (m) { return (Number(m.price) || 0) + mallFee(m.delivery, m.name); });
  return {
    malls: list, total: bestTotal, mall: String(best.name || ""), url: String(best.url || ""),
    low: Math.min.apply(null, totals), high: Math.max.apply(null, totals), count: priced.length
  };
}
function kdAffRelSources(sku) {
  var out = [];
  function scan(arr) {
    if (!Array.isArray(arr)) return;
    for (var i = 0; i < arr.length; i++) {
      var d = arr[i];
      if (d && kdAffSkuOf(d) === sku) out.push(d);
    }
  }
  try { scan(typeof NAVER_CONNECT_DROPS !== "undefined" ? NAVER_CONNECT_DROPS : []); } catch (e1) {}
  try { scan(typeof FEM_HOT_AFFILIATE !== "undefined" ? FEM_HOT_AFFILIATE : []); } catch (e2) {}
  try { var j = window.__kdPopRot; if (j) { scan(j.male); scan(j.female); } } catch (e3) {}
  return out;
}
function kdAffApplyV(it, v) {
  if (!it || !v) return false;
  var before = Number(it.now) || 0;
  it.malls = v.malls;
  it.now = v.total;
  it.low = Math.min(Number(v.low) || v.total, v.total);
  it.high = Math.max(Number(it.orig) || v.total, v.total);
  it.avg = Math.round((it.low + it.high) / 2);
  if (it.catLabel === undefined || /^제휴|^$/.test(String(it.catLabel))) it.catLabel = "제휴 · " + v.mall;
  it.affDrop = false;
  it.affVerified = true;
  it.release = v.mall;
  it.url = v.url;
  it.sourceUrl = v.url;
  it.summary = "제휴 · " + v.mall;
  try { kdPinSet(it, it.now); } catch (eP) {}
  return before !== it.now;
}
function kdAffRefreshCards(sku, v) {
  try {
    var list = Array.isArray(window.__kdFiltered) ? window.__kdFiltered : [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (!it || !it.id) continue;
      if (kdAffSkuOf(it) !== sku) continue;
      kdAffApplyV(it, v);
      var el = document.querySelector('#list .prod-card[data-item-id="' + String(it.id).replace(/"/g, '\\"') + '"]');
      if (el) { try { el.outerHTML = cardHtml(it, i); } catch (eC) {} }
    }
  } catch (e) {}
}
function kdAffVerifySku(sku, cb) {
  sku = String(sku || "");
  if (!sku) { if (cb) cb(null); return; }
  var hit = KD_AFF_V_CACHE[sku];
  if (hit && hit.malls) { if (cb) cb(hit); return; }
  if (hit && hit.fail) { if (cb) cb(null); return; }
  var st = KD_AFF_V_SOURCES[sku] || (KD_AFF_V_SOURCES[sku] = { busy: false, waiters: [] });
  if (cb) st.waiters.push(cb);
  if (st.busy) return;
  if (KD_AFF_V_CALLS >= KD_AFF_V_CAP) { st.waiters = []; if (cb) cb(null); return; }
  st.busy = true; KD_AFF_V_CALLS += 1;
  var done = function (v) {
    st.busy = false;
    if (v) {
      KD_AFF_V_CACHE[sku] = v;
      var srcs = kdAffRelSources(sku);
      for (var i = 0; i < srcs.length; i++) srcs[i].__kdV = v;
      try { kdAffRefreshCards(sku, v); } catch (eR) {}
    } else {
      KD_AFF_V_CACHE[sku] = { fail: 1, at: Date.now() };
    }
    var ws = st.waiters.slice(); st.waiters = [];
    for (var j = 0; j < ws.length; j++) { try { ws[j](v || null); } catch (eW) {} }
  };
  try {
    if (typeof fetch !== "function") { done(null); return; }
    fetch("/api/detail?sku=" + encodeURIComponent(sku), { headers: { Accept: "application/json" } })
      .then(function (r) { return r && r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.malls) || !d.malls.length) { done(null); return; }
        done(kdAffVerifiedFromMalls(d.malls));
      })
      .catch(function () { done(null); });
  } catch (eF) { done(null); }
}
function kdReconcileAffCards(items, max) {
  try {
    if (!Array.isArray(items) || !items.length) return;
    var n = 0, cap = Number(max) || 8;
    for (var i = 0; i < items.length && n < cap; i++) {
      var it = items[i];
      if (!it || !it.id) continue;
      if (String(it.id).indexOf("live-") === 0) continue; // 실시간 상품은 kdPrefetchSellerMalls 가 처리
      if (it.affVerified) continue;
      if (!(it.affDrop || it.popRot)) continue;
      var sku = kdAffSkuOf(it);
      if (!sku) continue;
      var hit = KD_AFF_V_CACHE[sku];
      if (hit && hit.malls) { kdAffApplyV(it, hit); continue; }
      if (hit && hit.fail) continue;
      n += 1;
      kdAffVerifySku(sku, null);
    }
  } catch (e) {}
}

// 카테고리 공유 링크(?cat=pc&sub=모니터)로 바로 열 수 있습니다.
(function bootCategory() {
  let c = "";
  let s = "";
  let qq = "";
  let sortQ = "";
  let skuQ = "";
  try {
    const qp = new URLSearchParams(location.search);
    c = qp.get("cat") || "";
    s = qp.get("sub") || "";
    qq = String(qp.get("q") || "").trim();
    sortQ = String(qp.get("sort") || "").trim().toLowerCase();
    skuQ = String(qp.get("sku") || "").trim();
  } catch {}
  // ?sort=low — 최저가 페이지의 '실시간 최저가 보기'가 낮은가격순으로 열립니다.
  if (["pop", "hot", "low", "high"].includes(sortQ)) {
    const sortEl = document.getElementById("sort");
    if (sortEl) sortEl.value = sortQ;
    document.querySelectorAll("#sortPills .sort-pill").forEach(b => b.classList.toggle("active", b.dataset.sort === sortQ));
  }
  // 공유 링크(?q=상품ID·상품명) — 목록이 아니라 그 상품 상세를 바로 엽니다(공유 스크립트가 처리).
  if (qq) {
    const qEl0 = document.getElementById("q");
    if (qEl0) qEl0.value = qq.slice(0, 60);
    // SEO 최저가 페이지의 딥링크(?q=…&sort=low&sku=…)는 예전처럼 그 sku 상품을 엽니다(공유 스크립트는 q 를 건너뜁니다).
    if (skuQ) {
      runLiveSearch(qq.slice(0, 60), 1);
      kdOpenSkuSoon(skuQ);
      return;
    }
    window.__kdShareQ = qq;
    // 공유 스크립트가 없거나 상품을 못 찾은 경우에만 기존처럼 검색 결과를 띄웁니다.
    setTimeout(function () {
      if (window.__kdShareQ !== qq) return;
      window.__kdShareQ = "";
      runLiveSearch(qq.slice(0, 60), 1);
    }, 1400);
    return;
  }
  const validCats = ["lego", "pc", "tablet", "tv", "game", "figure", "card", "decor", "gacha", "doll", "book"];
  if (c && validCats.includes(c)) {
    activeCat = c;
    activeSub = s && (SUBCATS[c] || []).includes(s) ? s : "전체";
    displayLimit = 20;
    kdBeginViewLoad();
    document.querySelectorAll(".chip").forEach(ch => ch.classList.toggle("active", ch.dataset.cat === c));
    renderSubchips();
    render();
    try { renderTop3(); } catch (eTop0) {}
    triggerCatLive();
    return;
  }
  loadHomeMix();
})();
try { kdMaybePrefetchUsed(1000); } catch (ePF0) {}


// ── 2027-01-01 최저가 인기순 자동 회전 (data/popular_rotation.json) ────────────
// 매일 05:30 KST rotate_popular.py(허용 판매처·품번/시리즈 앵커·리뷰/평점·썸네일·제휴링크 fail-closed)가
// 남/여 상위 10선을 다시 고릅니다. 이 스크립트는 그 결과를 홈 '최저가' 인기순 첫 화면 상단에 적용만 합니다.
// 오늘의 핫딜(NAVER_CONNECT_DROPS · FEM_HOT_AFFILIATE 상위 5)과 겹치는 상품은 넣지 않습니다.
function kdPopRotList() {
  try {
    var j = window.__kdPopRot;
    if (!j) return [];
    var arr = FEMALE_MODE ? j.female : j.male;
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}
function kdPopRotKey(t) {
  return String(t == null ? "" : t).toLowerCase().replace(/\[[^\]]*\]/g, " ").replace(/[\s\-_.,·:;'"()\[\]{}\/\\+~!?@#$%^&*=|<>]/g, "");
}
function kdPopRotItem(d) {
  if (!d || !d.id) return null;
  // 2027-01-02 버그2: /api/detail 로 확인한 실제 판매처 목록(__kdV)이 있으면 카드·모달이 그 최저 총액을 씁니다.
  var v = (typeof kdAffVGet === "function") ? kdAffVGet(d) : null;
  var now = v ? (Number(v.total) || 0) : (Number(d.now) || 0), orig = Number(d.orig) || 0;
  var mall = v ? (v.mall || d.mall || "네이버") : (d.mall || "네이버");
  var buyUrl = v ? (v.url || d.link || "") : (d.link || "");
  var thumb = kdDropThumb(d.thumb || d.thumbUrl || "");
  var lowV = v ? Math.min(Number(v.low) || now, now) : now;
  var highV = Math.max(orig, now);
  return {
    id: String(d.id), cat: d.cat || "", sub: "",
    catLabel: "제휴 · " + mall, brand: d.brand || "", title: d.title || "",
    now: now, orig: orig > now ? orig : now, low: lowV, high: highV, avg: v ? Math.round((lowV + highV) / 2) : (orig > now ? orig : now),
    hot: false, affDrop: !v, affVerified: !!v, popRot: true, badges: [],
    thumbUrl: thumb, img: thumb, url: buyUrl, sourceUrl: buyUrl,
    release: mall, summary: d.reviews ? ("리뷰 " + d.reviews + " · 평점 " + (d.rating || "-")) : mall,
    specs: [["판매처", mall], ["가격", fmt(now) + "원"]], history: [],
    malls: v ? v.malls : [{ name: mall, price: now, url: d.link || "", delivery: "무료배송" }],
    reviews: Number(d.reviews) || undefined
  };
}
function kdPopRotFind(id) {
  var key = String(id || "");
  if (!key) return null;
  var lists = [];
  try { var j = window.__kdPopRot; if (j) { lists.push(j.male || []); lists.push(j.female || []); } } catch (e) {}
  for (var li = 0; li < lists.length; li++) {
    var arr = lists[li];
    for (var i = 0; i < arr.length; i++) if (arr[i] && String(arr[i].id) === key) return kdPopRotItem(arr[i]);
  }
  return null;
}
function kdApplyPopularRotation(list) {
  try {
    if (!Array.isArray(list) || !list.length) return list;
    var arr = kdPopRotList();
    if (!arr.length) return list;
    var hdIds = {}, hdKeys = {};
    try {
      var drops = (typeof kdHomeHotDealList === "function") ? kdHomeHotDealList() : [];
      for (var di = 0; di < drops.length; di++) {
        if (!drops[di]) continue;
        hdIds[String(drops[di].id)] = 1;
        hdKeys[kdPopRotKey(drops[di].title)] = 1;
      }
    } catch (eHD) {}
    var rotIds = {}, rotKeys = {}, head = [];
    for (var i = 0; i < arr.length; i++) {
      var d = arr[i];
      if (!d || !d.id) continue;
      var dk = kdPopRotKey(d.title);
      if (hdIds[String(d.id)] || hdKeys[dk]) continue;
      if (rotIds[String(d.id)] || rotKeys[dk]) continue;
      var it = kdPopRotItem(d);
      if (!it) continue;
      rotIds[String(d.id)] = 1;
      rotKeys[dk] = 1;
      head.push(it);
    }
    if (!head.length) return list;
    var rest = [];
    for (var j = 0; j < list.length; j++) {
      var x = list[j];
      if (!x) continue;
      if (rotIds[String(x.id)]) continue;
      if (rotKeys[kdPopRotKey(x.title)]) continue;
      rest.push(x);
    }
    return head.concat(rest);
  } catch (e) { return list; }
}
(function kdLoadPopularRotation() {
  try {
    if (typeof fetch !== "function") return;
    var kst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
    fetch("/data/popular_rotation.json?d=" + kst, { cache: "no-store" })
      .then(function (r) { return r && r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !Array.isArray(j.male) || !Array.isArray(j.female)) return;
        window.__kdPopRot = j;
        try { kdHomePin = { key: "", ids: [] }; } catch (e0) {}
        try { window.__kdFilteredCache = null; } catch (e1) {}
        try { render(); } catch (e2) {}
      })
      .catch(function () {});
  } catch (e) {}
})();
