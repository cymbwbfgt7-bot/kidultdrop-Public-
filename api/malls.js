// 신규 국내 전문몰 67곳 연동 (2026-12-06 발굴·검증: work/mallprobe/REPORT_EXTRA.md, REPORT_CARDS.md)
// - 플랫폼 공통 파서 5종(고도몰·메이크샵·아임웹·퍼스트몰·영카트) + 특화 파서(팰콘샵·미르TCG·알라딘·교보문고·청혜도서·쇼피파이)
// - 2026-12-07 추가: 쿠지·가챠·인형 전문몰 9곳(와쿠루·애니웨이·헬로수미코·쿠루마루·테디아일랜드·
//   토이트론·토이랜드·명품인형토탈샵·애니메이트) — 검증 기록 work/kujiprobe/REPORT.md
// - 2026-12-07 2차: 만화책(알라딘·교보문고·코믹존·오하요79·청혜도서), 캐릭터 인형(매니어리틀·익명상점·덕질),
//   보드게임(게임아카이브·보드게임즈·데블다이스), TCG(리안TCG) — 검증 기록 work/brickdrop/.scratch
// - 2026-12-07 5차(신규 9곳): 카페24 모바일 카드가 서버 HTML로 내려오는 몰을 더 찾았습니다 —
//   피규어프렌즈(중고 피규어)·겜우리·호비랜드푸치(미소녀), 브릭몬스터(레고 부품), 미니카샵·민닉트(다이캐스트),
//   덱오덱오·보레고(포켓몬 카드), 게임터치몰(콘솔 게임).
// - 2026-12-07 4차(재도전 + 신규 17곳): 카페24 JS 챌린지로 막혔던 몰을 **모바일 UA + m.도메인**으로 뚫었습니다
//   (cafe24m 파서: 샐러드마켓·키니나루·토이마루·매니아하우스·래빗츠·팝업몬스터·히어로타임·레인몰·TCG박스·
//    보드엠·행복한바오밥·로터스프로그·MTS게임즈·글모아·브릭스타). 그 밖에 건담몰·건담시티(메이크샵 EUC-KR),
//   제닉스(고도몰)를 추가했습니다. 검증 기록 work/brickdrop/.scratch/probe4
// - 2026-12-07 3차(전 카테고리 재발굴): 게임투바이(게임 타이틀·고도몰)·보드게임몰(고도몰)·공간27(보드게임·아임웹)·
//   루나랩(모니터암·아임웹)·몬스타기어(커스텀 키보드·아임웹)·쿠지사(이치방쿠지·제일복권) — 검증 기록 work/mallprobe2/REPORT.md
//   ※ 쿠지사는 카탈로그가 검색어를 무시해 제목 필터(filterKw)로 거르고, 가격은 카드의 '1회 N원'(한 장 가격)입니다.
//     상세(/box/…)는 서버 HTML에 가격이 없고 클라이언트에서 그려져 목록가와의 기계적 교차검증은 불가했습니다.
// - 검색 의도에 맞는 관련 몰 최대 12곳만 선별 호출 (Promise.allSettled 병렬 + 몰별 타임아웃 + 120초 캐시)
// - 상품 카드 목록 HTML만 파싱합니다. 상세 페이지는 부르지 않습니다.

import { decodeText } from "./_decode.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
// 카페24 몰은 데스크톱 UA에 JS 챌린지(veritas-hub.cafe24.com)를 걸어 서버 HTML을 주지 않습니다.
// 모바일 UA로는 같은 공개 상품 목록을 m.도메인의 서버 HTML로 그대로 내려줍니다.
const MOBILE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

// ── 아임웹 우회 릴레이 ─────────────────────────────────────
// 아임웹 호스팅 몰(오브릭·루나랩·몬스타기어·스웨그키·쿠루마루·공간27 등)은 Cloudflare Workers
// egress IP에 HTTP 429(요청 과다)를 돌려줍니다. 같은 저장소의 Vercel 배포는 같은 URL에서 200을
// 받으므로, Workers에서만 Vercel의 /api/relay(api/relay.js)를 거쳐 HTML을 받아옵니다.
// Vercel 자신은 이 경로를 타지 않아 재귀 호출이 없습니다.
const RELAY_BASE = "https://kidultdrop-kr-lake.vercel.app/api/relay";
// Workers 전용 글로벌(WebSocketPair)이 있으면 Cloudflare 런타임입니다. Node(Vercel)에는 없습니다.
// (navigator.userAgent 도 'Cloudflare-Workers'지만, 런타임 설정에 따라 비어 있을 수 있어 둘 다 봅니다.)
const IS_CLOUDFLARE = (() => {
  try {
    if (typeof WebSocketPair !== "undefined") return true;
  } catch (_) {
    /* 접근 불가한 런타임은 아래 검사로 넘어갑니다. */
  }
  try {
    if (typeof navigator !== "undefined" && /Cloudflare-Workers/i.test(String(navigator.userAgent || ""))) return true;
  } catch (_) {
    /* 무시 */
  }
  return typeof process === "undefined" && typeof caches !== "undefined";
})();

// 판매처 배송비 정책 (2026-12-12 QA 버그 12)
// 목록 HTML 에 배송비가 없어 '배송비 미확인'으로 실구매가가 과소 표시되던 몰.
// 실제로 확인된 정책만 적습니다(지어내지 않음). 문구는 클라이언트 parseDelivery 가 해석해
// '배송비 3,500원' + '70,000원 이상 무료'로 나뉘어 표시됩니다.
const MALL_SHIP = {
  // 브릭카트: 5,000~70,000원 구간 3,500원 (2026-12-12 QA 실측)
  brickcart: "배송비 3,500원 (70,000원 이상 무료)"
};
function shipTextFor(mallKey) {
  return MALL_SHIP[mallKey] || "";
}

const MALL_TIMEOUT_MS = 2500;
// 몰 서버는 대부분 국내에 있어 배포 리전(버지니아)에서 왕복하는 동안 지연이 붙습니다.
// 1.5초에 맞추면 절반 가까운 몰이 매번 누락돼, 기본 2.5초·지연 몰 3.0초, 개별 예외도 최대 3.3초까지만 허용합니다.
// (2026-12-07: 3.5초 예외 10곳을 3.2초로 조여, 냉간 검색 응답의 꼬리를 0.3초 줄였습니다.)
// 모든 몰은 Promise.allSettled 로 병렬 호출되므로 전체 응답 시간은 '가장 느린 한 곳'이 됩니다.
const SLOW_TIMEOUT_MS = 3000;
// 아임웹은 Vercel 릴레이를 한 번 거치므로 왕복이 한 번 더 붙습니다. 전체 응답이 3.2초를 넘지 않게 3.0초까지만 기다립니다.
const IMWEB_TIMEOUT_MS = 3000;
const MEM_TTL = 120000;

export const MALLS = [
  // ── 레고·브릭 ──────────────────────────────────────────────
  { key: "ohbrick", slow: 1, label: "오브릭", base: "https://ohbrick.com", plat: "imweb", group: "lego", enc: "utf-8", tail: "레고", cat: "lego", min: 3000 },
  { key: "brick79", label: "브릭79", base: "https://brick79.com", plat: "godo", group: "lego", enc: "utf-8", tail: "레고", cat: "lego", min: 3000 },
  { key: "bricksharp", slow: 1, timeout: 3300, label: "브릭샾", base: "https://bricksharp.co.kr", plat: "makeshop", group: "lego", enc: "euc-kr", tail: "레고", cat: "lego", min: 3000 },
  { key: "bricktogether", slow: 1, label: "브릭투게더", base: "https://bricktogether.co.kr", plat: "godo", group: "lego", enc: "utf-8", tail: "레고", cat: "lego", min: 3000 },
  { key: "tubenstud", label: "튜브앤스터드", base: "https://tubenstud.com", plat: "godo", group: "lego", enc: "utf-8", tail: "레고", cat: "lego", min: 3000 },
  { key: "brickcart", label: "브릭카트", base: "https://brickcart.co.kr", plat: "godo", group: "lego", enc: "utf-8", tail: "레고", cat: "lego", min: 3000 },
  // 2026-12-07 4차: 브릭스타(레고 부품·미니피규어 단품, 카페24 모바일 카드)
  { key: "brickstar", slow: 1, label: "브릭스타", base: "https://brickstar.co.kr", plat: "cafe24m", mobile: 1, group: "lego", enc: "utf-8", tail: "레고 부품·피규어", cat: "lego", min: 500 },
  // 2026-12-07 5차: 브릭몬스터(레고 부품·미니피규어 단품, 카페24 모바일 카드). 부품은 300원대부터 있습니다.
  { key: "brickmonster", slow: 1, label: "브릭몬스터", base: "https://brickmonster.co.kr", plat: "cafe24m", mobile: 1, group: "lego", enc: "utf-8", tail: "레고 부품·미니피규어", cat: "lego", min: 300 },

  // ── 피규어·프라모델 ────────────────────────────────────────
  // 2026-12-07 4차: 건담시티(메이크샵 EUC-KR), 토이마루·매니아하우스·래빗츠·히어로타임·팝업몬스터(카페24 모바일).
  // (건담몰 gundamall.com은 search.js의 전용 수집기가 이미 담당합니다.)
  // selectMalls가 그룹 앞쪽부터 고르므로, 실응답이 확인된 몰을 앞에 둡니다.
  // 5차에서 피규어 몰이 14곳으로 늘어 건담시티(중복도 높고 결과 수가 적음)를 묶 끝으로 옮겼습니다.
  // 2026-12-07 5차: 피규어프렌즈(중고·신품 피규어 전문, 카페24 모바일 카드)·호비랜드푸치(미소녀 피규어)·겜우리(피규어·게임)
  // 검색어에 따라 orderFigureMalls가 이 셋을 앞으로 끌어올립니다.
  { key: "figurefriends", slow: 1, label: "피규어프렌즈", base: "https://figurefriends.co.kr", plat: "cafe24m", mobile: 1, group: "figure", enc: "utf-8", tail: "중고 피규어", cat: "figure", min: 3000, tags: ["중고"] },
  { key: "hobbylandpuch", slow: 1, label: "호비랜드푸치", base: "https://hobbylandpuch.com", plat: "cafe24m", mobile: 1, group: "figure", enc: "utf-8", tail: "미소녀 피규어", cat: "figure", min: 3000, tags: ["미소녀"] },
  { key: "gamewoori", slow: 1, label: "겜우리", base: "https://gamewoori.com", plat: "cafe24m", mobile: 1, group: "figure", enc: "utf-8", tail: "피규어", cat: "figure", min: 3000 },
  { key: "hobbyyama", slow: 1, label: "하비야마", base: "https://hobbyyama.com", plat: "gnuboard", group: "figure", enc: "utf-8", tail: "피규어", cat: "figure", min: 3000 },
  { key: "minimania", label: "미니마니아", base: "https://minimania.co.kr", plat: "makeshop", group: "figure", enc: "utf-8", tail: "피규어", cat: "figure", min: 3000 },
  { key: "rabbits", slow: 1, timeout: 3200, label: "래빗츠컴퍼니", base: "https://rabbits.kr", plat: "cafe24m", mobile: 1, group: "figure", enc: "utf-8", tail: "피규어", cat: "figure", min: 3000 },
  { key: "toymaru", slow: 1, timeout: 3200, label: "토이마루", base: "https://toymaru.com", plat: "cafe24m", mobile: 1, group: "figure", enc: "utf-8", tail: "피규어·식완", cat: "figure", min: 3000 },
  { key: "maniahouse", slow: 1, timeout: 3200, label: "매니아하우스", base: "https://maniahouse.co.kr", plat: "cafe24m", mobile: 1, group: "figure", enc: "utf-8", tail: "피규어", cat: "figure", min: 3000 },
  { key: "herotime", slow: 1, timeout: 3200, label: "히어로타임", base: "https://herotime.co.kr", plat: "cafe24m", mobile: 1, group: "figure", enc: "utf-8", tail: "피규어", cat: "figure", min: 3000 },
  { key: "popmon", slow: 1, label: "팝업몬스터", base: "https://popmon.co.kr", plat: "cafe24m", mobile: 1, group: "figure", enc: "utf-8", tail: "피규어", cat: "figure", min: 3000 },
  { key: "figuregallery", slow: 1, label: "피규어갤러리", base: "https://figuregallery.co.kr", plat: "makeshop", group: "figure", enc: "euc-kr", tail: "피규어", cat: "figure", min: 3000 },
  { key: "pigure", label: "피규어샵", base: "https://pigure.co.kr", plat: "godo", group: "figure", enc: "utf-8", tail: "피규어", cat: "figure", min: 3000 },
  { key: "gundamcity", slow: 1, label: "건담시티", base: "https://gundamcity.co.kr", plat: "makeshop", group: "figure", enc: "euc-kr", tail: "건담·피규어", cat: "figure", min: 3000, tags: ["건담"] },

  // ── 취미(프라모델·RC·드론) ─────────────────────────────────
  { key: "kidulthobby", slow: 1, label: "타미야몰", base: "https://kidult-hobby.co.kr", plat: "godo", group: "hobby", enc: "utf-8", tail: "프라모델·RC", cat: "figure", min: 3000 },
  { key: "hobbyzon", label: "하비존", base: "https://hobbyzon.com", plat: "firstmall", group: "hobby", enc: "utf-8", tail: "프라모델·취미", cat: "figure", min: 3000 },
  { key: "rcchamp", label: "알씨챔프", base: "https://rcchamp.co.kr", plat: "godo", group: "hobby", enc: "utf-8", tail: "프라모델·RC", cat: "figure", min: 3000 },
  { key: "falconshop", assetBase: "https://falconshop.co.kr/shop/goods/", label: "팰콘샵", base: "https://falconshop.co.kr", plat: "falcon", group: "hobby", enc: "euc-kr", tail: "드론·RC", cat: "figure", min: 3000 },

  // ── 다이캐스트·미니카 ──────────────────────────────────────
  { key: "dreamwheels", slow: 1, label: "드림휠즈", base: "https://dreamwheels.co.kr", plat: "makeshop", group: "diecast", enc: "euc-kr", tail: "다이캐스트·피규어", cat: "figure", min: 3000 },
  { key: "twoeggcar", label: "투에그카", base: "https://twoeggcar.com", plat: "makeshop", group: "diecast", enc: "euc-kr", tail: "다이캐스트·피규어", cat: "figure", min: 3000 },
  { key: "jigamaree", slow: 1, label: "지그마리", base: "https://jigamaree.co.kr", plat: "makeshop", group: "diecast", enc: "euc-kr", tail: "다이캐스트·피규어", cat: "figure", min: 3000 },
  { key: "pinomall", label: "피노몰", base: "http://pinomall.com", plat: "godo", group: "diecast", enc: "utf-8", tail: "다이캐스트·피규어", cat: "figure", min: 3000 },
  { key: "toyfan", slow: 1, timeout: 3200, label: "토이팬", base: "http://toyfan.co.kr", plat: "makeshop", group: "diecast", enc: "euc-kr", tail: "다이캐스트·피규어", cat: "figure", min: 3000 },
  // 2026-12-07 5차: 미니카샵(미니카·부품)·민닉트(1:18 다이캐스트) — 카페24 모바일 카드
  { key: "minicarshop", slow: 1, timeout: 3200, label: "미니카샵", base: "https://minicarshop.co.kr", plat: "cafe24m", mobile: 1, group: "diecast", enc: "utf-8", tail: "미니카", cat: "figure", min: 500 },
  { key: "minict", slow: 1, label: "민닉트", base: "https://minict.com", plat: "cafe24m", mobile: 1, group: "diecast", enc: "utf-8", tail: "다이캐스트·미니카", cat: "figure", min: 5000 },

  // ── 아크릴 케이스·장식장 ───────────────────────────────────
  { key: "acrylmall", label: "아크릴몰", base: "https://acrylmall.com", plat: "godo", group: "case", enc: "utf-8", tail: "아크릴 케이스", cat: "figure", min: 3000 },
  { key: "3pcase", label: "3P케이스", base: "https://3pcase.co.kr", plat: "makeshop", group: "case", enc: "euc-kr", tail: "아크릴 케이스", cat: "figure", min: 3000 },
  { key: "joysign", label: "조이사인", base: "https://joysign.co.kr", plat: "godo", group: "case", enc: "utf-8", tail: "아크릴 케이스", cat: "figure", min: 3000 },

  // ── 커스텀 키보드 ──────────────────────────────────────────
  { key: "swagkey", slow: 1, label: "스웨그키", base: "https://swagkey.kr", plat: "imweb", group: "keyboard", enc: "utf-8", tail: "커스텀 키보드", cat: "pc", min: 3000 },
  { key: "txkeyboard", label: "TX키보드", base: "https://txkeyboard.com", plat: "imweb", group: "keyboard", enc: "utf-8", tail: "커스텀 키보드", cat: "pc", min: 3000 },
  { key: "klcplayground", label: "KLC 플레이그라운드", base: "https://klc-playground.co.kr", plat: "imweb", direct: 1, group: "keyboard", enc: "utf-8", tail: "커스텀 키보드", cat: "pc", min: 3000 },

  // ── 데스크테리어·모니터암 ──────────────────────────────────
  { key: "camelmountmall", label: "카멜마운트", base: "https://camelmountmall.com", plat: "godo", group: "desk", enc: "utf-8", tail: "모니터암", cat: "decor", min: 3000 },
  { key: "nsan", slow: 1, timeout: 3200, label: "엔산마운트", base: "https://nsan.co.kr", plat: "godo", group: "desk", enc: "utf-8", tail: "모니터암", cat: "decor", min: 3000 },
  // 2026-12-07 3차 발굴: 루나랩(모니터암·데스크 자사몰, 아임웹 SSR 카드)
  { key: "lunalab", slow: 1, label: "루나랩", base: "https://lunalab.co.kr", plat: "imweb", group: "desk", enc: "utf-8", tail: "모니터암", cat: "decor", min: 3000 },

  // ── 게이밍기어 ─────────────────────────────────────────────
  { key: "ypgaminggear", label: "와이피게이밍기어", base: "https://ypgaminggear.com", plat: "godo", group: "gear", enc: "utf-8", tail: "게이밍기어", cat: "pc", min: 3000 },
  // 2026-12-07 4차: 제닉스크리에이티브(게이밍 의자·책상·키보드·마우스 자사몰, 고도몰)
  { key: "xenics", label: "제닉스", base: "https://xenics.co.kr", plat: "godo", group: "gear", enc: "utf-8", tail: "게이밍기어", cat: "pc", min: 3000 },
  // 2026-12-07 3차 발굴: 몬스타기어(커스텀 키보드·키캡·주변기기 자사몰, 아임웹 SSR 카드)
  { key: "monstargear", slow: 1, label: "몬스타기어", base: "https://monstargear.co.kr", plat: "imweb", group: "keyboard", enc: "utf-8", tail: "커스텀 키보드", cat: "pc", min: 3000 },

  // ── 게임·콘솔 타이틀 ───────────────────────────────────────
  { key: "gamemol", label: "게임몰", base: "https://gamemol.co.kr", plat: "godo", group: "game", enc: "utf-8", tail: "게임 타이틀", cat: "game", min: 3000 },
  { key: "ps4you", label: "플스포유", base: "https://ps4you.co.kr", plat: "godo", group: "game", enc: "utf-8", tail: "게임 타이틀", cat: "game", min: 3000 },
  // 2026-12-07 3차 발굴: 게임투바이(플레이스테이션 인증판매점, 고도몰)
  { key: "game2buy", slow: 1, label: "게임투바이", base: "https://www.game2buy.co.kr", plat: "godo", group: "game", enc: "utf-8", tail: "게임 타이틀", cat: "game", min: 3000 },
  // 2026-12-07 5차: 게임터치몰(닌텐도 스위치·콘솔 게임, 카페24 모바일 카드)
  { key: "gametouchmall", slow: 1, label: "게임터치몰", base: "https://gametouchmall.com", plat: "cafe24m", mobile: 1, group: "game", enc: "utf-8", tail: "게임 타이틀", cat: "game", min: 3000 },

  // ── 트레이딩 카드(TCG) ─────────────────────────────────────
  { key: "cardmania2021", label: "카드매니아", base: "https://cardmania2021.com", plat: "godo", group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["포켓몬", "유희왕"] },
  { key: "hobbygamemall", label: "하비게임몰", base: "https://hobbygamemall.com", plat: "godo", group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["포켓몬", "원피스", "유희왕"] },
  { key: "pokehit", slow: 1, timeout: 3200, label: "포케히트", base: "https://pokehit.co.kr", plat: "imweb", direct: 1, group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["포켓몬", "원피스"] },
  { key: "raredroptcg", label: "레어드랍", base: "https://raredroptcg.co.kr", plat: "imweb", group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["원피스", "포켓몬"] },
  { key: "adorenaline", label: "아드레날린코리아", base: "https://adorenaline.me", plat: "imweb", group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["포켓몬", "유희왕"] },
  { key: "mirtcg", slow: 1, label: "미르TCG", base: "https://mirtcg.com", plat: "next", group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["포켓몬", "원피스", "유희왕"] },
  { key: "hobbykorea", label: "하비코리아", base: "https://hobbykorea.com", plat: "imweb", group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["스포츠카드"] },
  { key: "hobbykoreaglobal", label: "하비코리아 글로벌", base: "https://hobbykoreaglobal.com", plat: "imweb", group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["스포츠카드"] },

  // ── 쿠지·가챠 (여성 키덜트) ────────────────────────────────
  // 2026-12-07 발굴·검증(work/kujiprobe): 상품 카드가 서버 HTML에 그대로 있어야만 넣었습니다.
  { key: "wakuru", label: "와쿠루", base: "https://wakuru.app", plat: "wakuru", group: "gacha", enc: "utf-8", tail: "가챠·쿠지", cat: "gacha", min: 500 },
  { key: "aniway", slow: 1, label: "애니웨이", base: "https://aniway.kr", plat: "aniway", group: "gacha", enc: "utf-8", tail: "쿠지·굿즈", cat: "gacha", min: 500 },
  { key: "hellosumiko", pages: 3, label: "헬로수미코", base: "https://www.hellosumiko.com", plat: "godo", group: "gacha", enc: "utf-8", tail: "캡슐토이", cat: "gacha", min: 500 },
  // 2026-12-07 3차 발굴: 쿠지사(국내 이치방쿠지·제일복권 온라인 전문몰).
  // 목록이 검색어를 무시하는 카탈로그(/products, 333종)라 제목으로 검색어를 걸러 씁니다(filterKw).
  { key: "kujisa", slow: 1, label: "쿠지사", base: "https://kujisa.com", plat: "kujisa", group: "gacha", enc: "utf-8", tail: "이치방쿠지·제일복권", cat: "gacha", min: 500, filterKw: 1 },
  // 2026-12-07 4차: 레인몰(캡슐토이·가챠 전문, 산리오·프리렌·메지루시 다수 / 카페24 모바일 카드)
  { key: "rainmall", slow: 1, timeout: 3200, pages: 2, label: "레인몰", base: "https://rainmall.co.kr", plat: "cafe24m", mobile: 1, group: "gacha", enc: "utf-8", tail: "캡슐토이·가챠", cat: "gacha", min: 500 },

  // ── 인형·봉제 ──────────────────────────────────────────────
  // 2026-12-07 4차: 샐러드마켓(산리오·가챠·일본문구 최대급), 키니나루(산리오 문구) / 카페24 모바일 카드
  { key: "saladmarket", slow: 1, label: "샐러드마켓", base: "https://saladmarket.co.kr", plat: "cafe24m", mobile: 1, group: "doll", enc: "utf-8", tail: "산리오·캐릭터 굿즈", cat: "doll", min: 500 },
  { key: "kininaru", slow: 1, label: "키니나루", base: "https://kininaru.co.kr", plat: "cafe24m", mobile: 1, group: "doll", enc: "utf-8", tail: "산리오 문구", cat: "doll", min: 500 },
  { key: "curumaru", slow: 1, pages: 3, label: "쿠루마루", base: "https://curumaru.store", plat: "imweb", group: "doll", enc: "utf-8", tail: "치이카와 인형", cat: "doll", min: 1000 },
  { key: "teddyisland", label: "테디아일랜드", base: "https://teddyisland.co.kr", plat: "imweb", group: "doll", enc: "utf-8", tail: "봉제인형", cat: "doll", min: 1000 },
  { key: "toytron", slow: 1, label: "토이트론", base: "https://www.toytronmall.co.kr", plat: "godo", group: "doll", enc: "utf-8", tail: "실바니안·인형", cat: "doll", min: 1000, resultsOnly: 1 },
  { key: "gotoyland", label: "토이랜드", base: "http://gotoyland.co.kr", plat: "makeshop", group: "doll", enc: "utf-8", tail: "캐릭터 인형", cat: "doll", min: 1000 },
  { key: "dollstore", label: "명품인형토탈샵", base: "https://www.dollstore.co.kr", plat: "makeshop_table", group: "doll", enc: "utf-8", tail: "봉제인형", cat: "doll", min: 1000 },

  // ── 캐릭터 굿즈(애니메이트·덕질) ───────────────────────────
  { key: "animate", slow: 1, label: "애니메이트", base: "https://www.animate-onlineshop.co.kr", plat: "godo", group: "character", enc: "utf-8", tail: "캐릭터 굿즈", cat: "figure", min: 1000, resultsOnly: 1, secure: 1 },
  // 2026-12-07 2차 발굴(고도몰): 굿즈·인형옷·응원 키트. 상품 카드가 서버 HTML에 그대로 있습니다.
  { key: "duckzill", label: "덕질", base: "https://shop.duckzill.com", plat: "godo", group: "character", enc: "utf-8", tail: "캐릭터 굿즈", cat: "figure", min: 1000 },

  // ── 인형·봉제(2차) ────────────────────────────────────────
  // 매니어리틀(마블·스타워즈·산리오 봉제인형/키링, 아임웹), 익명상점(자체 캐릭터 인형/키링, 고도몰)
  { key: "manyalittle", label: "매니어리틀", base: "https://manyalittle.co.kr", plat: "imweb", group: "doll", enc: "utf-8", tail: "캐릭터 인형", cat: "doll", min: 1000 },
  { key: "ikmyeong", label: "익명상점", base: "https://www.ikmyeongshop.com", plat: "godo", group: "doll", enc: "utf-8", tail: "캐릭터 인형", cat: "doll", min: 1000 },

  // ── 만화책·서점 (cat=book) ────────────────────────────────
  // 회원 요청으로 신설한 '만화책' 탭용. 목록 HTML에 제목·가격·직링크가 그대로 있는 곳만 넣었습니다.
  // 교보문고는 상품 이미지가 JS로 지연 로딩돼(서버 HTML에 URL 없음) 이미지 없이 카드만 만듭니다(noImg).
  { key: "aladin", pages: 2, label: "알라딘", base: "https://www.aladin.co.kr", plat: "aladin", group: "book", enc: "utf-8", tail: "만화책", cat: "book", min: 1000 },
  { key: "kyobo", slow: 1, timeout: 3200, label: "교보문고", base: "https://search.kyobobook.co.kr", plat: "kyobo", group: "book", enc: "utf-8", tail: "만화책", cat: "book", min: 1000, noImg: 1 },
  { key: "comiczone", pages: 2, label: "코믹존", base: "https://comiczone.co.kr", plat: "godo", group: "book", enc: "utf-8", tail: "만화책", cat: "book", min: 1000 },
  { key: "ohayo79", pages: 2, label: "오하요79", base: "https://www.ohayo79.co.kr", plat: "godo", group: "book", enc: "utf-8", tail: "만화책", cat: "book", min: 1000 },
  { key: "chbook", pages: 2, label: "청혜도서", base: "https://chbook.kr", plat: "chbook", group: "book", enc: "utf-8", tail: "중고만화", cat: "book", min: 500 },
  { key: "bookland", slow: 1, label: "만화북랜드", base: "https://www.booklandkorea.co.kr", plat: "bookland", group: "book", enc: "utf-8", tail: "중고만화", cat: "book", min: 500 },
  // 2026-12-07 4차: 글모아 중고서점(중고만화·희귀절판, 카페24 모바일 카드)
  { key: "glmoabook", slow: 1, timeout: 3200, label: "글모아", base: "https://glmoabook.com", plat: "cafe24m", mobile: 1, group: "book", enc: "utf-8", tail: "중고만화", cat: "book", min: 500 },

  // ── 보드게임 ──────────────────────────────────────────────
  { key: "gamearc", label: "게임아카이브", base: "https://www.gamearc.co.kr", plat: "godo", group: "board", enc: "utf-8", tail: "보드게임", cat: "game", min: 3000 },
  { key: "boardgamez", label: "보드게임즈", base: "https://www.boardgamez.co.kr", plat: "godo", group: "board", enc: "utf-8", tail: "보드게임", cat: "game", min: 3000 },
  { key: "devildice", label: "데블다이스", base: "https://www.devildice.co.kr", plat: "godo", group: "board", enc: "utf-8", tail: "보드게임", cat: "game", min: 3000 },
  // 2026-12-07 3차 발굴: 보드게임몰(고도몰·http만 응답) · 공간27(아임웹 보드게임·교구몰)
  { key: "boardgamemall", slow: 1, label: "보드게임몰", base: "http://www.boardgamemall.co.kr", plat: "godo", group: "board", enc: "utf-8", tail: "보드게임", cat: "game", min: 3000 },
  { key: "gonggan27", slow: 1, label: "공간27", base: "https://www.gonggan27.com", plat: "imweb", group: "board", enc: "utf-8", tail: "보드게임", cat: "game", min: 3000 },
  // 2026-12-07 4차: 보드엠(국내 대표 보드게임몰)·행복한바오밥·로터스프로그·MTS게임즈(이상 카페24 모바일),
  // 팝콘에듀(고도몰·교구 겸 보드게임, 응답이 느려 slow 4.5초)
  { key: "boardm", slow: 1, label: "보드엠", base: "https://boardm.co.kr", plat: "cafe24m", mobile: 1, group: "board", enc: "utf-8", tail: "보드게임", cat: "game", min: 3000 },
  { key: "happybaobab", slow: 1, label: "행복한바오밥", base: "https://happybaobab.com", plat: "cafe24m", mobile: 1, group: "board", enc: "utf-8", tail: "보드게임", cat: "game", min: 3000 },
  { key: "lotusfroggames", slow: 1, label: "로터스프로그", base: "https://lotusfroggames.co.kr", plat: "cafe24m", mobile: 1, group: "board", enc: "utf-8", tail: "보드게임", cat: "game", min: 3000 },
  { key: "mtsgames", slow: 1, label: "MTS게임즈", base: "https://mtsgames.kr", plat: "cafe24m", mobile: 1, group: "board", enc: "utf-8", tail: "보드게임", cat: "game", min: 3000 },
  // 팝콘에듀(고도몰)는 서버 응답이 5초를 넘어 매번 타임아웃(0건)이면서 보드게임 조회 전체를 4.5초로 끌어올려 제외했습니다.

  // ── 트레이딩 카드(쇼피파이) ─────────────────────────────────
  { key: "riantcg", slow: 1, label: "리안TCG", base: "https://riantcg.com", plat: "shopify", group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["포켓몬", "원피스", "드래곤볼"] },
  // 2026-12-07 4차: TCG박스(포켓몬·유희왕·원피스 카드 전문, 카페24 모바일 카드)
  { key: "tcgbox", slow: 1, label: "TCG박스", base: "https://tcgbox.co.kr", plat: "cafe24m", mobile: 1, group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["포켓몬", "유희왕", "원피스"] },
  // 2026-12-07 5차: 덱오덱오(포켓몬 카드 수집품)·보레고(포켓몬 카드 정품 박스) — 카페24 모바일 카드
  { key: "deckodecko", slow: 1, label: "덱오덱오", base: "https://deckodecko.com", plat: "cafe24m", mobile: 1, group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["포켓몬", "유희왕", "원피스"] },
  { key: "borrego", slow: 1, label: "보레고", base: "https://borrego.co.kr", plat: "cafe24m", mobile: 1, group: "card", enc: "utf-8", tail: "트레이딩 카드", cat: "card", min: 3000, tags: ["포켓몬"] }
];

const BY_KEY = new Map(MALLS.map((m) => [m.key, m]));

// ── 공통 유틸 ───────────────────────────────────────────────
// 카드 창(수 KB)을 통째로 clean() 하는 호출이 많아, 없는 문자는 정규식 패스를 아예 건너뜁니다.
// (태그·엔티티·nbsp 가 없으면 걸러낼 것도 없습니다. 순서·결과는 예전과 같습니다.)
// Intl(ko-KR)은 첫 호출에서 ICU 로케일 데이터를 만들어 8~14ms 를 씁니다(콜드 아이솔레이트 1회).
// 세 자리 콤마는 아래 수동 함수로 같은 결과를 훨씬 싸게 냅니다.
function won(n) {
  const v = Number(n);
  // 가격은 항상 정수라 아래 정수 경로로 처리합니다. 혹시 소수·NaN·-0 이 들어오면 예전과 똑같이 Intl 로 넘깁니다.
  if (!Number.isFinite(v) || Math.round(v) !== v || Object.is(v, -0)) return v.toLocaleString("ko-KR");
  let s = String(v);
  let out = "";
  while (s.length > 3) { out = "," + s.slice(-3) + out; s = s.slice(0, -3); }
  return s + out;
}

function clean(s) {
  let t = String(s == null ? "" : s);
  if (t.indexOf("<") >= 0) {
    t = t.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]*>/g, " ");
  }
  if (t.indexOf("&") >= 0) {
    t = t
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ");
  }
  if (t.indexOf("\u00a0") >= 0) t = t.replace(/\u00a0/g, " ");
  return t.replace(/\s+/g, " ").trim();
}
function num(s) {
  return Number(String(s || "").replace(/[^\d]/g, "")) || 0;
}
const PRICE_WON_RE = /([\d][\d,]{2,})\s*원/;
const PRICE_WON_SIGN_RE = /₩\s*([\d,]{3,})/;
function absUrl(base, u) {
  const s = String(u || "").trim();
  if (!s) return "";
  try {
    // URL 생성자로 상대경로(../ 포함)와 프로토콜 상대경로를 한 번에 정규화합니다.
    return new URL(s, base.endsWith("/") ? base : base + "/").href;
  } catch (_) {
    if (/^https?:\/\//i.test(s)) return s;
    if (s.startsWith("//")) return "https:" + s;
    return base.replace(/\/$/, "") + (s.startsWith("/") ? s : "/" + s);
  }
}
function priceOf(txt) {
  const raw = String(txt == null ? "" : txt);
  // 태그가 전혀 없는 흔한 텍스트는 clean() 을 거치지 않고 바로 찾습니다(같은 결과).
  if (raw.indexOf("<") < 0 && raw.indexOf("&") < 0) {
    const q = PRICE_WON_RE.exec(raw) || PRICE_WON_SIGN_RE.exec(raw);
    return q ? num(q[1]) : 0;
  }
  const t = clean(raw);
  const m = t.match(/([\d][\d,]{2,})\s*원/) || t.match(/₩\s*([\d,]{3,})/);
  return m ? num(m[1]) : 0;
}
function lastPriceOf(txt) {
  const t = clean(txt);
  const all = [...t.matchAll(/([\d][\d,]{2,})\s*원/g)];
  return all.length ? num(all[all.length - 1][1]) : 0;
}
// 취소선(정가)을 걷어내고 '실제 판매가'를 집습니다(2026-12-10 오매칭 전수 점검).
// 메이크샵 스킨은 <strike>65,000원</strike> 45,000원 처럼 정가를 앞·뒤 어느 쪽에 둘 수 있어,
// 취소선·정가 블록을 지운 뒤 첫 금액을 쓰고, 없으면 마지막 금액으로 폴백합니다.
function salePriceOf(txt) {
  let t = String(txt == null ? "" : txt);
  t = t.replace(/<(del|s|strike)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ");
  t = t.replace(
    /<(span|b|strong|em|p|div)\b[^>]*class\s*=\s*["'][^"']*(?:line-?through|origin|before[_-]?price|regular|strike|old[_-]?price)[^"']*["'][^>]*>[\s\S]*?<\/\1\s*>/gi,
    " "
  );
  const v = priceOf(t);
  if (v) return v;
  return lastPriceOf(txt) || 0;
}

// ── 품절 상품 0건 차단 (2026-12-07 사용자 제보 IMG_5160) ──────────
// 전문몰 목록 스킨은 품절 상품도 제목·가격이 멀쩡한 카드로 그대로 내려보내고,
// 아이콘(alt="품절")·버튼 클래스로만 표시합니다. 그래서 '목록엔 보이는데 들어가면 품절'이 됩니다.
// 카드 블록 안에 품절 신호가 하나라도 있으면 그 상품은 아예 만들지 않습니다.
const SOLD_OUT_RE =
  /품절|일시\s*품절|재고\s*없음|재고없음|판매\s*종료|판매종료|판매\s*중지|예약\s*마감|예약마감|절판|구매\s*불가|매진(?!\s*임박)|sold[\s_-]*out|out[\s_-]*of[\s_-]*stock|icon_soldout|btn_soldout|btn_add_soldout|btn_restock_box|is-soldout|soldout/i;
// 제목 자체에 품절 표기가 붙은 상품([품절]·(품절)·SOLD OUT)
const SOLD_OUT_TITLE_RE =
  /[[(（【]\s*(?:일시\s*)?(?:품절|판매\s*종료|재고\s*없음|sold\s*out|soldout)\s*[\])）】]|^\s*(?:sold\s*out|품절)\s*[\])\]）】]?\s*[:\-]/i;
function soldOutSeg(seg) {
  const raw = String(seg == null ? "" : seg);
  // 빠른 탈출구: 원문에 품절 신호가 아예 없으면(카드 대부분) 아래 값비싼 정규화(주석·스크립트·
  // displaynone·class 값 4단계 replace)를 건너뜁니다. 정규화는 글자를 '지우기만' 하므로,
  // 원문에 없던 신호가 정규화 뒤에 생길 수는 없습니다(결과 동일).
  if (!SOLD_OUT_RE.test(raw)) return false;
  const s = raw
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    // displaynone 블록은 재고가 있을 때도 스킨에 늘 깔려 있는 숨김 문구라 신호로 쓰지 않습니다.
    .replace(/<(\w+)([^>]*\bdisplaynone\b[^>]*)>[\s\S]*?<\/\1>/gi, " ")
    // class="soldout" 같은 랩퍼 클래스는 재고와 무관하게 항상 붙는 스킨이 있어(샐러드마켓 등)
    // 클래스값은 버리고, 실제 보이는 문구·아이콘 주소·alt만 남깁니다.
    .replace(/\bclass\s*=\s*(["'])([^"']*)\1/gi, (m, q, v) =>
      `class=${q}${v.replace(/sold[\s_-]*out|icon_soldout|is-soldout/gi, "x")}${q}`
    );
  return SOLD_OUT_RE.test(s);
}

// 고도몰 계열은 <li class="item_soldout">·item_icon_box의 icon_soldout.gif 처럼 품절 표시가
// 상품 링크 '앞'에 붙습니다. 링크 기준 창으로 보면 앞 표시를 놓치거나 옆 카드 것으로 오인하므로,
// 링크를 감싸는 <li>/<tr> 블록을 카드 경계로 삼습니다.
function cardBlock(src, i, maxLen) {
  const li = src.lastIndexOf("<li", i);
  const tr = src.lastIndexOf("<tr", i);
  const open = Math.max(li, tr);
  const fallback = { start: i, end: i + maxLen };
  if (open < 0 || i - open > 1200) return fallback;
  const tagEnd = src.indexOf(">", open);
  if (tagEnd < 0 || tagEnd > i) return fallback;
  const openTag = src.slice(open, open + 3).toLowerCase();
  let end = src.indexOf(openTag === "<li" ? "</li>" : "</tr>", i);
  if (end < 0 || end - open > maxLen + 1200) end = Math.min(src.length, i + maxLen);
  return { start: open, end: Math.min(end + 5, open + maxLen + 1200) };
}

const ICON_IMG = /goods_icon|\/data\/icon\/|\/icon\/|prod_icons|icon_|logo|btn_|blank\.|noimage|spacer|pixel|banner|warehouse|preview/i;
function normImg(base, u) {
  let s = String(u || "").trim();
  const nx = s.match(/[?&]url=([^&]+)/);
  if (/\/_next\/image/.test(s) && nx) {
    try {
      s = decodeURIComponent(nx[1]);
    } catch (_) {
      /* URL 디코딩 실패 시 원본을 그대로 씁니다. */
    }
  }
  if (!s || ICON_IMG.test(s)) return "";
  const ok =
    /\.(jpe?g|png|webp|gif|bmp)(\?|$)/i.test(s) ||
    /\/(image|images|thumb|main|add\d|list|goods)\//i.test(s);
  return ok ? absUrl(base, s) : "";
}
// 상품 카드의 이미지는 제목 앞에 오는 경우가 대부분이라 제목 직전 이미지를 우선합니다.
// 고도몰 일부 스킨은 지연 로딩이라 src가 1x1 placeholder이고 data-original에 실제 주소가 있습니다.
// 정규식을 미리 컴파인해 둡니다. (예전에는 이미지 태그 하나마다 new RegExp 5번을 만들었습니다.)
const IMG_ATTR_RES = ["data-original", "data-src", "data-lazy", "data-echo", "src"].map((attr) =>
  new RegExp(`${attr}\\s*=\\s*["']([^"']+)["']`, "i")
);
const IMG_SRCSET_RE = /srcset\s*=\s*["']([^"']+)["']/i;

function imgUrls(tag) {
  const out = [];
  for (const re of IMG_ATTR_RES) {
    const m = tag.match(re);
    if (m) out.push(m[1]);
  }
  const ss = tag.match(IMG_SRCSET_RE);
  if (ss) {
    const first = ss[1].split(",")[0].trim().split(/\s+/)[0];
    if (first) out.push(first);
  }
  return out;
}
// 제목 앞쪽 구간을 뒤에서부터 훑어 쓸 만한 이미지를 찾습니다. (matchAll 배열 생성 제거)
function imgBefore(html, from, to, base) {
  const seg = html.slice(Math.max(0, from - 1000), to);
  let at = seg.lastIndexOf("<img");
  while (at >= 0) {
    const next = seg.charAt(at + 4);
    const isImgTag = next === ">" || next === "/" || next === " " || next === "\n" || next === "\t" || next === "\r" || next === "";
    const end = isImgTag ? seg.indexOf(">", at) : -1;
    if (end > at) {
      for (const u of imgUrls(seg.slice(at, end + 1))) {
        const ok = normImg(base, u);
        if (ok) return ok;
      }
    }
    if (at === 0) break;
    at = seg.lastIndexOf("<img", at - 1);
  }
  return "";
}
function imgAfter(html, from, base) {
  const seg = html.slice(from, from + 1200);
  for (const t of seg.matchAll(/<img\b[^>]*>/gi)) {
    for (const u of imgUrls(t[0])) {
      const ok = normImg(base, u);
      if (ok) return ok;
    }
  }
  return "";
}

const BAD_TITLE =
  /^(신상품|인기상품|품절|상품이미지|상품 섬네일|미리보기|마일리지|예약상품|예약판매|best|new|이미지|no image|sold ?out|관심상품 등록 전|관심상품|장바구니|새창보기|옵션보기|좋아요 등록 전)$/i;

// 다음 상품 링크가 나오면 거기서 창을 끊어, 이웃 상품의 제목·가격이 섞이지 않게 합니다.
function windowEnd(occ, k, maxLen) {
  const uid = occ[k].uid;
  const start = occ[k].i;
  for (let n = k + 1; n < occ.length; n++) {
    if (occ[n].uid !== uid) return Math.min(occ[n].i, start + maxLen);
  }
  return start + maxLen;
}

function cardTitle(win, res) {
  for (const r of res) {
    const t = win.match(r);
    if (!t) continue;
    let c = clean(t[1]);
    // 제목 안에 리뷰 수(<span class=brstar>…0)가 섞여 들어오는 메이크샵 스킨은 끝의 숫자를 덜어냅니다.
    if (/brstar|review_cnt|review/i.test(t[1])) c = c.replace(/\s+\d+$/, "").trim();
    if (c.length > 2 && !BAD_TITLE.test(c) && !/^(품절|sold ?out)$/i.test(c)) return { title: c, at: t.index };
  }
  return null;
}

// ── 플랫폼별 파서 ───────────────────────────────────────────
// 검색 결과가 0건일 때도 머리말의 '추천상품' 박스가 상품 카드처럼 보이는 스킨이 있습니다.
// resultsOnly 몰은 결과 목록 컨테이너 뒤쪽만 파싱해 엉뚱한 추천 상품이 섞이지 않게 합니다.
function resultBody(html) {
  const i = String(html).indexOf("goods_list_cont");
  return i > 0 ? html.slice(i) : html;
}

// 고도몰(NHN커머스) — goodsNo= 링크. 스킨이 여러 가지라 제목/가격만 클래스로 찾습니다.
function parseGodomall(html, base, asset, mall) {
  const out = [];
  const seen = new Set();
  const src = mall && mall.resultsOnly ? resultBody(html) : html;
  const re = /goods_view\.php\?goodsNo=(\d+)/g;
  let m;
  const occ = [];
  while ((m = re.exec(src))) occ.push({ uid: m[1], i: m.index });
  for (let k = 0; k < occ.length; k++) {
    const { uid, i } = occ[k];
    if (seen.has(uid)) continue;
    const block = cardBlock(src, i, windowEnd(occ, k, 4400));
    const win = src.slice(block.start, block.end);
    // 품절 아이콘·배지(li.item_soldout, icon_soldout.gif 등)가 있으면 그 상품은 빼버립니다.
    if (soldOutSeg(win)) continue;
    const hit = cardTitle(win, [
      /<strong class=["']item_name["'][^>]*>([\s\S]{0,220}?)<\/strong>/i,
      /<div class=["']goodsnm["'][^>]*>([\s\S]{0,260}?)<\/div>/i,
      /<div class=["']txt["'][^>]*>[\s\S]{0,240}?<a[^>]*>\s*<strong[^>]*>([\s\S]{0,280}?)<\/strong>/i,
      /class=["'][^"']*nde-c-goods__title[^"']*["'][^>]*>\s*<a[^>]*>([\s\S]{0,260}?)<\/a>/i
    ]);
    if (!hit) continue;
    const after = win.slice(hit.at);
    let price = 0;
    for (const r of [
      /class=["']item_price["'][^>]*>([\s\S]{0,260}?)<\/strong>/i,
      /class=["']cost["'][^>]*>([\s\S]{0,180}?)<\/span>/i,
      /data-goods-price=["']([\d.]+)["']/i,
      /class=["'][^"']*nde-c-goods__price-sale[^"']*["'][^>]*>([\s\S]{0,120}?)<\/span>/i
    ]) {
      const p = after.match(r);
      if (p) {
        const v = priceOf(p[1]);
        if (v) {
          price = v;
          break;
        }
      }
    }
    if (!price) price = priceOf(after);
    if (!price) continue;
    const img = imgBefore(src, block.start, block.start + hit.at, asset) || imgAfter(src, block.start, asset);
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title: hit.title, price, img, url: `${base}/goods/goods_view.php?goodsNo=${uid}` });
  }
  return out;
}

// 메이크샵 — shopdetail.html?branduid= 링크. 구형/신형 스킨 제목·가격 클래스가 다릅니다.
function parseMakeshop(html, base, asset) {
  const out = [];
  const seen = new Set();
  const re = /shopdetail\.html\?branduid=(\d+)/g;
  let m;
  const occ = [];
  while ((m = re.exec(html))) occ.push({ uid: m[1], i: m.index });
  for (let k = 0; k < occ.length; k++) {
    const { uid, i } = occ[k];
    if (seen.has(uid)) continue;
    const win = html.slice(i, windowEnd(occ, k, 3200));
    if (soldOutSeg(win)) continue;
    const hit = cardTitle(win, [
      /class=["']?brandbrandname["']?[^>]*>([\s\S]{0,340}?)(?:<span class=["']?braddname|<\/font>|<\/a>)/i,
      /class=["']prod_name["'][^>]*>\s*<a[^>]*>([\s\S]{0,260}?)<\/a>/i,
      /class=["'][^"']*\b(?:prd-name|p_name)\b[^"']*["'][^>]*>\s*<a[^>]*>([\s\S]{0,260}?)<\/a>/i,
      /class=["'][^"']*\bprd-name\b[^"']*["'][^>]*>[\s\S]{0,600}?<\/p>\s*([^<>]{2,230}?)\s*<\/p>/i,
      /class=["'][^"']*\bprd-name\b[^"']*["'][^>]*>([\s\S]{0,500}?)<\/p>/i,
      /class=["']dsc["'][^>]*>([\s\S]{0,260}?)<\/li>/i
    ]);
    if (!hit) continue;
    const after = win.slice(hit.at);
    let price = 0;
    let p = after.match(/class=["']mk_price["'][^>]*>([\s\S]{0,90}?)(?:<\/span>|<\/b>)/i);
    if (p) price = salePriceOf(p[1]);
    if (!price) {
      p = after.match(/class=["'][^"']*\b(?:prd-price|p_price)\b[^"']*["'][^>]*>([\s\S]{0,260}?)<\/(?:li|p|div)>/i);
      if (p) price = salePriceOf(p[1]);
    }
    if (!price) {
      p = after.match(/class=["']prod_price["'][^>]*>([\s\S]{0,260}?)<\/div>/i);
      if (p) price = salePriceOf(p[1]);
    }
    if (!price) {
      p = after.match(/class=["']price["'][^>]*>([\s\S]{0,260}?)<\/(?:li|span)>/i);
      if (p) price = salePriceOf(p[1]);
    }
    if (!price) price = salePriceOf(after);
    if (!price) continue;
    const img = imgBefore(html, i, i + hit.at, asset) || imgAfter(html, i, asset);
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title: hit.title, price, img, url: `${base}/shop/shopdetail.html?branduid=${uid}` });
  }
  return out;
}

// 아임웹 — ?idx= 링크. 상세 주소가 카테고리 경로(/1655/?idx=…)라 링크 href를 그대로 씁니다.
const IMWEB_EMPTY = /sw2-empty-title["'][^>]*>\s*검색어와\s*일치하는\s*결과를\s*찾지\s*못/;
function parseImweb(html, base, asset) {
  // 검색 결과가 없을 때 추천 상품 목록을 대신 보여 주는 스킨이 있어, 그 경우엔 결과 없음으로 처리합니다.
  // 2026-12-10 수정: 검색 폼 안에 숨겨진 '결과 없음' 템플릿(sw2-empty)을 늘 포함하는 스킨(루나랩 등)은
  // 실제 상품 카드가 함께 있는데도 0건이 되었습니다. 상품 카드가 하나도 없을 때만 결과 없음으로 봅니다.
  if (IMWEB_EMPTY.test(html) && !/sw2-card-name|\bitem-detail\b|class=["'][^"']*prod_name/i.test(html)) return [];
  const out = [];
  const seen = new Set();
  const re = /href=["']([^"']*?\?idx=(\d+)[^"']*)["']/g;
  let m;
  const occ = [];
  while ((m = re.exec(html))) occ.push({ uid: m[2], i: m.index, href: m[1] });
  for (const { uid, i, href } of occ) {
    if (seen.has(uid)) continue;
    const win = html.slice(i, i + 2200);
    if (soldOutSeg(win)) continue;
    const hit = cardTitle(win, [
      /class=["']sw2-card-name["'][^>]*>([\s\S]{0,260}?)<\/a>/i,
      /class=["'][^"']*\btext-bold\b[^"']*["'][^>]*>([\s\S]{0,260}?)<\/div>/i,
      /<h2[^>]*>([\s\S]{0,260}?)<\/h2>/i
    ]);
    if (!hit) continue;
    const after = win.slice(hit.at);
    let price = 0;
    for (const r of [
      /class=["']sw2-card-pay["'][^>]*>([\s\S]{0,60}?)<\/span>/i,
      /class=["'][^"']*prod_pay[^"']*["'][^>]*>([\s\S]{0,60}?)<\/span>/i,
      /class=["'][^"']*\bpay\b[^"']*["'][^>]*>([\s\S]{0,120}?)<\/p>/i,
      /class=["']sale_price["'][^>]*>([\s\S]{0,90}?)<\/p>/i
    ]) {
      const p = after.match(r);
      if (p) {
        const v = priceOf(p[1]);
        if (v) {
          price = v;
          break;
        }
      }
    }
    if (!price) price = priceOf(after);
    if (!price) continue;
    const img = imgBefore(html, i, i + hit.at, asset) || imgAfter(html, i, asset);
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title: hit.title, price, img, url: absUrl(base, href) });
  }
  return out;
}

// 영카트(그누보드) — 하비야마. /shop/item.php?it_id=
function parseGnuboard(html, base, asset) {
  const out = [];
  const seen = new Set();
  const re = /shop\/item\.php\?it_id=(\d+)/g;
  let m;
  const occ = [];
  while ((m = re.exec(html))) occ.push({ uid: m[1], i: m.index });
  for (const { uid, i } of occ) {
    if (seen.has(uid)) continue;
    const win = html.slice(i, i + 2200);
    if (soldOutSeg(win)) continue;
    const hit = cardTitle(win, [/class=["']product-name["'][^>]*>\s*<a[^>]*>([\s\S]{0,260}?)<\/a>/i]);
    if (!hit) continue;
    const after = win.slice(hit.at);
    let price = 0;
    const p = after.match(/class=["']title-price["'][^>]*>\s*<span>\s*([\d,]{3,12})\s*원/i);
    if (p) price = num(p[1]);
    if (!price) {
      const q = after.match(/class=["']title-price["'][^>]*>([\s\S]{0,140}?)<\/span>/i);
      if (q) price = priceOf(q[1]);
    }
    if (!price) price = priceOf(after);
    if (!price) continue;
    const img = imgBefore(html, i, i + hit.at, asset) || imgAfter(html, i, asset);
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title: hit.title, price, img, url: `${base}/shop/item.php?it_id=${uid}` });
  }
  return out;
}

// 퍼스트몰 — 하비존. /goods/view?no=
function parseFirstmall(html, base, asset) {
  const out = [];
  const seen = new Set();
  const re = /goods\/view\?no=(\d+)/g;
  let m;
  const occ = [];
  while ((m = re.exec(html))) occ.push({ uid: m[1], i: m.index });
  for (const { uid, i } of occ) {
    if (seen.has(uid)) continue;
    const win = html.slice(i, i + 2200);
    if (soldOutSeg(win)) continue;
    const hit = cardTitle(win, [
      /href=["'][^"']*goods\/view\?no=\d+["'][^>]*>\s*<span[^>]*>([\s\S]{0,260}?)<\/span>/i
    ]);
    if (!hit) continue;
    const after = win.slice(hit.at);
    let price = 0;
    const p = after.match(/<span[^>]*>\s*([\d,]{3,12})\s*원\s*<\/span>/i);
    if (p) price = num(p[1]);
    if (!price) price = priceOf(after);
    if (!price) continue;
    const img = imgBefore(html, i, i + hit.at, asset) || imgAfter(html, i, asset);
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title: hit.title, price, img, url: `${base}/goods/view?no=${uid}` });
  }
  return out;
}

// 팰콘샵 — 자체몰(이카운트 호스팅, EUC-KR). 검색 URL에 searched=Y&skey=all 필수.
function parseFalcon(html, base, asset) {
  const out = [];
  const seen = new Set();
  const re = /goods_view\.php\?goodsno=(\d+)/g;
  let m;
  const occ = [];
  while ((m = re.exec(html))) occ.push({ uid: m[1], i: m.index });
  for (const { uid, i } of occ) {
    if (seen.has(uid)) continue;
    const win = html.slice(i, i + 2400);
    if (soldOutSeg(win)) continue;
    const hit = cardTitle(win, [/class=["']goods-name-text["'][^>]*>([\s\S]{0,300}?)<\/span>/i]);
    if (!hit) continue;
    const after = win.slice(hit.at);
    let price = 0;
    const p = after.match(/<b[^>]*class=["']txt-price["'][^>]*>([\d,]{3,12})원/i);
    if (p) price = num(p[1]);
    if (!price) price = priceOf(after); // <del>/<strike> 정가 다음에 오는 판매가
    if (!price) continue;
    const img = imgBefore(html, i, i + hit.at, asset) || imgAfter(html, i, asset);
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title: hit.title, price, img, url: `${base}/shop/goods/goods_view.php?goodsno=${uid}` });
  }
  return out;
}

// 미르TCG — Next.js SSR 상품 카드(/ko/products/slug, ₩ 가격, next/image 프록시)
function parseNextCard(html, base, asset) {
  const out = [];
  const seen = new Set();
  const re = /\/ko\/products\/([a-z0-9][a-z0-9-]{2,})/g;
  let m;
  const occ = [];
  while ((m = re.exec(html))) occ.push({ uid: m[1], i: m.index });
  for (const { uid, i } of occ) {
    if (seen.has(uid)) continue;
    const win = html.slice(i, i + 2200);
    if (soldOutSeg(win)) continue;
    const hit = cardTitle(win, [
      /<h2[^>]*>([\s\S]{0,400}?)<\/h2>/i,
      /alt=["']([^"']{3,300})["']/i
    ]);
    if (!hit) continue;
    const after = win.slice(hit.at);
    const p = after.match(/₩\s*([\d,]{3,})/);
    if (!p) continue;
    const price = num(p[1]);
    if (!price) continue;
    const img = imgBefore(html, i, i + hit.at, asset) || imgAfter(html, i, asset);
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title: hit.title, price, img, url: `${base}/ko/products/${uid}` });
  }
  return out;
}

// 와쿠루 — 온라인 가챠·쿠지(SvelteKit SSR). /series/{uuid} 카드에 이름·1회 가격이 그대로 있습니다.
function parseWakuru(html, base, asset) {
  const out = [];
  const seen = new Set();
  const parts = String(html).split('<div class="box-card');
  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i].slice(0, 2600);
    // 품절·오픈예정 카드도 목록에 그대로 실려 오므로 품절 신호가 있으면 건너뜁니다.
    if (soldOutSeg(chunk)) continue;
    const hrefM = chunk.match(/href="(\/series\/([0-9a-f-]{8,})[^"]*)"/i);
    if (!hrefM) continue;
    const uid = hrefM[2];
    if (seen.has(uid)) continue;
    const nameM = chunk.match(/<p class="name[^"]*"[^>]*>([\s\S]{0,220}?)<\/p>/i);
    const priceM = chunk.match(/<p class="price[^"]*"[^>]*>([\s\S]{0,40}?)<\/p>/i);
    const imgM = chunk.match(/<img[^>]+src="([^"]+)"/i);
    const title = clean(nameM ? nameM[1] : chunk.match(/<img[^>]+alt="([^"]+)"/i)?.[1] || "");
    const price = priceOf(priceM ? priceM[1] : "");
    if (!title || !price) continue;
    const img = normImg(asset, imgM ? imgM[1] : "");
    if (!img) continue;
    seen.add(uid);
    out.push({
      uid,
      title,
      price,
      img,
      url: `${base}/series/${uid}`,
      soldout: /품절/.test(chunk) ? "품절" : "",
      reserve: /오픈\s*예정|OPEN/i.test(chunk) && !/판매\s*중/.test(chunk) ? "예약" : ""
    });
  }
  return out;
}

// 애니웨이 — 쿠지·가챠·굿즈(Next.js SSR). <article> 카드에 /goods/... 직링크와 가격이 있습니다.
function parseAniway(html, base, asset) {
  const out = [];
  const seen = new Set();
  const parts = String(html).split('<article class="group relative min-w-0');
  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i].slice(0, 4200);
    if (soldOutSeg(chunk)) continue;
    const hrefM = chunk.match(/href="(\/goods\/([^"?]+))/);
    if (!hrefM) continue;
    const uid = hrefM[2];
    if (seen.has(uid)) continue;
    const nameM =
      chunk.match(/<p class="font-semibold text-slate-950[^"]*"[^>]*>([\s\S]{0,320}?)<\/p>/i) ||
      chunk.match(/<img[^>]+alt="([^"]{2,200})"/i);
    const priceM =
      chunk.match(/<p class="[^"]*text-base font-black[^"]*"[^>]*>\s*([\d,]{3,})\s*원\s*<\/p>/i) ||
      chunk.match(/([\d,]{3,})\s*원/);
    const imgM = chunk.match(/<img[^>]+src="([^"]+)"/i);
    const title = clean(nameM ? nameM[1] : "");
    const price = priceM ? num(priceM[1]) : 0;
    if (!title || !price) continue;
    const img = normImg(asset, imgM ? imgM[1] : "");
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title, price, img, url: `${base}/goods/${uid}`, soldout: /품절/.test(chunk) ? "품절" : "" });
  }
  return out;
}

// 명품인형토탈샵 — 메이크샵 구형 테이블 스킨(제목은 <font color="#333333">, 판매가는 첫 금액).
// 기본 parseMakeshop은 prd-name/brandbrandname 클래스를 찾기 때문에 이 스킨을 읽지 못합니다.
function parseMakeshopTable(html, base, asset) {
  const out = [];
  const seen = new Set();
  const re = /shopdetail\.html\?branduid=(\d+)/g;
  let m;
  const occ = [];
  while ((m = re.exec(html))) occ.push({ uid: m[1], i: m.index });
  for (let k = 0; k < occ.length; k++) {
    const { uid, i } = occ[k];
    if (seen.has(uid)) continue;
    const win = html.slice(i, windowEnd(occ, k, 2600));
    if (soldOutSeg(win)) continue;
    const nameM = win.match(/<font color=["']#333333["'][^>]*>([\s\S]{0,240}?)<\/font>/i);
    const title = clean(nameM ? nameM[1] : "");
    if (!title || title.length < 3) continue;
    const after = win.slice(nameM.index || 0);
    // 판매가는 <b><font color="#FF6600"> 블록 안에 있고, 그 사이에 공백·줄바꿈이 많아 여유를 둡니다.
    // (블록이 없으면 적립금 같은 다른 금액을 집을 수 있어 그 행은 건너뜁니다.)
    const priceM = after.match(/<font color=["']#FF6600["'][^>]*>([\s\S]{0,300}?)<\/font>/i);
    const price = priceM ? priceOf(priceM[1]) : 0;
    if (!price) continue;
    const img = imgBefore(html, i, i + 600, asset) || imgAfter(html, i, asset);
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title, price, img, url: `${base}/shop/shopdetail.html?branduid=${uid}` });
  }
  return out;
}

// 알라딘 — 통합검색 결과(신간+중고). 제목 class="bo3", 판매가 class="ss_p2" > <em>15,300원</em>.
function parseAladin(html, base, asset) {
  const out = [];
  const seen = new Set();
  const re = /wproduct\.aspx\?ItemId=(\d+)/g;
  let m;
  const occ = [];
  while ((m = re.exec(html))) occ.push({ uid: m[1], i: m.index });
  for (let k = 0; k < occ.length; k++) {
    const { uid, i } = occ[k];
    if (seen.has(uid)) continue;
    seen.add(uid);
    const win = html.slice(i, windowEnd(occ, k, 3200));
    if (soldOutSeg(win)) continue;
    const t = win.match(/class=["']bo3["'][^>]*>([\s\S]{0,300}?)<\/a>/i);
    const title = clean(t ? t[1] : "");
    if (!title || title.length < 2) continue;
    // 판매가(할인가)가 있으면 그 값을, 없으면 정가를 씁니다.
    let price = 0;
    const p = win.match(/class=["']ss_p2["'][^>]*>\s*<em>\s*([\d,]+)\s*원/i);
    if (p) price = num(p[1]);
    if (!price) price = priceOf(win);
    if (!price) continue;
    const img = imgBefore(html, i, i + 900, asset) || imgAfter(html, i, asset);
    out.push({ uid, title, price, img, url: `https://www.aladin.co.kr/shop/wproduct.aspx?ItemId=${uid}` });
  }
  return out;
}

// 교보문고 — 검색결과 <li class="prod_item">. 제목 id="cmdtName_<PID>", 판매가 class="price" > <span class="val">.
// 상품 이미지는 JS 지연 로딩이라 서버 HTML에 URL이 없습니다(noImg 몰).
function parseKyobo(html, base, asset) {
  const out = [];
  const seen = new Set();
  const starts = [];
  const re = /<li class="prod_item"/g;
  let m;
  while ((m = re.exec(html))) starts.push(m.index);
  for (let k = 0; k < starts.length; k++) {
    const i = starts[k];
    const win = html.slice(i, starts[k + 1] || Math.min(html.length, i + 12000));
    if (soldOutSeg(win)) continue;
    const t = win.match(/id="cmdtName_(\w+)"[^>]*>([\s\S]{0,260}?)<\/span>/);
    if (!t) continue;
    const uid = t[1];
    if (seen.has(uid)) continue;
    const title = clean(t[2]);
    if (!title || title.length < 2) continue;
    const p = win.match(/class="price">\s*<span class="val">([\d,]+)<\/span>/);
    let price = p ? num(p[1]) : 0;
    if (!price) price = priceOf(win);
    if (!price) continue;
    seen.add(uid);
    out.push({ uid, title, price, img: "", url: `https://product.kyobobook.co.kr/detail/${uid}` });
  }
  return out;
}

// 청혜도서(중고만화 전문, 영카트 구형 스킨) — 상품 링크는 shop/item.php?it_id=, 제목 div.sct_txt, 가격 div.sct_cost.
function parseChbook(html, base, asset) {
  const out = [];
  const seen = new Set();
  const re = /shop\/item\.php\?it_id=(\d+)/g;
  let m;
  const occ = [];
  while ((m = re.exec(html))) occ.push({ uid: m[1], i: m.index });
  for (let k = 0; k < occ.length; k++) {
    const { uid, i } = occ[k];
    if (seen.has(uid)) continue;
    const win = html.slice(i, windowEnd(occ, k, 2600));
    if (soldOutSeg(win)) continue;
    const t = win.match(/class=["']sct_txt["'][^>]*>[\s\S]{0,80}?<a[^>]*>([\s\S]{0,260}?)<\/a>/i);
    const title = clean(t ? t[1] : "");
    if (!title || title.length < 2) continue;
    const p = win.match(/class=["']sct_cost["'][^>]*>([\s\S]{0,120}?)<\/div>/i);
    const price = p ? priceOf(p[1]) : 0;
    if (!price) continue;
    const img = imgBefore(html, i, i + 400, asset) || imgAfter(html, i, asset);
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title, price, img, url: `https://chbook.kr/shop/item.php?it_id=${uid}` });
  }
  return out;
}

// 쇼피파이 — /products/{handle} 카드. 가격은 ₩190,000 표기.
function parseShopify(html, base, asset) {
  const out = [];
  const seen = new Set();
  const re = /href=["']([^"']*?\/products\/([^"'?#/]+)[^"']*)["']/g;
  let m;
  const occ = [];
  while ((m = re.exec(html))) occ.push({ uid: m[2], i: m.index, href: m[1] });
  for (let k = 0; k < occ.length; k++) {
    const { uid, i, href } = occ[k];
    if (seen.has(uid)) continue;
    const win = html.slice(i, k + 1 < occ.length ? Math.min(occ[k + 1].i, i + 6000) : Math.min(html.length, i + 6000));
    if (soldOutSeg(win)) continue;
    let title = "";
    for (const r of [
      /class="resource-card__title[^"]*"[^>]*>([\s\S]{0,300}?)<\/p>/i,
      /class="visually-hidden"[^>]*>\s*([^<>]{2,240}?)\s*<\/span>/i,
      /class="[^"]*product-card__title[^"]*"[^>]*>([\s\S]{0,300}?)</i,
      /alt="([^"]{2,200})"/i
    ]) {
      const t = win.match(r);
      if (t) {
        const c = clean(t[1]);
        if (c.length > 2 && !BAD_TITLE.test(c)) {
          title = c;
          break;
        }
      }
    }
    if (!title) continue;
    let price = 0;
    const wonPrices = [...win.matchAll(/₩\s*([\d,]{3,})/g)].map((x) => num(x[1])).filter((v) => v >= 500);
    if (wonPrices.length) price = wonPrices[0];
    if (!price) {
      const p = win.match(/"price"\s*:\s*"?(\d{4,})/);
      if (p) price = num(p[1]) > 1000000 ? Math.round(num(p[1]) / 100) : num(p[1]);
    }
    if (!price) continue;
    const img = imgBefore(html, i, i + 800, asset) || imgAfter(html, i, asset);
    seen.add(uid);
    out.push({ uid, title, price, img, url: absUrl(base, href) });
  }
  return out;
}
// 만화북랜드(중고만화, EZ몰) — 상세 링크 ./mall.php3?query=view&no=, 제목은 앵커 안쪽, 판매가는 '판매가 <FONT><B>6,000원'.
function parseBookland(html, base, asset) {
  const out = [];
  const seen = new Set();
  const anchors = [];
  const re = /<A\s+HREF=['"]\.\/mall\.php3\?query=view&no=(\d+)['"][^>]*>([\s\S]*?)<\/A>/gi;
  let m;
  while ((m = re.exec(html))) anchors.push({ uid: m[1], i: m.index, inner: m[2] });
  for (let k = 0; k < anchors.length; k++) {
    const { uid, i, inner } = anchors[k];
    const title = clean(inner);
    if (title.length < 2 || seen.has(uid)) continue;
    const win = html.slice(i, k + 1 < anchors.length ? Math.min(anchors[k + 1].i, i + 6000) : Math.min(html.length, i + 6000));
    if (soldOutSeg(win)) continue;
    const p = win.match(/판매가[\s\S]{0,300}?([\d,]{2,})\s*원/);
    const price = p ? num(p[1]) : 0;
    if (!price) continue;
    // 상품 사진은 제목 앵커 앞쪽(upload/bookland/…)에 있습니다.
    let img = "";
    const seg = html.slice(Math.max(0, i - 3000), i);
    const imgs = [...seg.matchAll(/<img[^>]+src=['"]([^'"]+)['"]/gi)];
    for (let n = imgs.length - 1; n >= 0; n--) {
      const u = normImg(asset, imgs[n][1]);
      if (u && /upload\/bookland/.test(u)) {
        img = u;
        break;
      }
    }
    if (!img) continue;
    seen.add(uid);
    out.push({ uid, title, price, img, url: `${base}/blshop/ez/mall.php3?query=view&no=${uid}` });
  }
  return out;
}

// 쿠지사 — 국내 이치방쿠지(제일복권) 온라인 전문몰. 자체 SSR 카탈로그(/products)에
// 작품명·1회 가격이 그대로 있습니다: <a class="kuji-card is-live" href="/box/S257"> …
//   <strong>작품명</strong> … <b>1회 5,000원 · 경품 10종</b>
// 검색어를 서버가 무시하므로(항상 333종), 제목 필터는 fetchMall에서 filterKw로 걸립니다.
function parseKujisa(html, base, asset) {
  const out = [];
  const seen = new Set();
  const re = /<a class="kuji-card([^"]*)" href="(\/box\/[A-Za-z0-9]+)">([\s\S]{0,1400}?)<\/a>/g;
  let m;
  while ((m = re.exec(String(html)))) {
    const flag = m[1] || "";
    const path = m[2];
    const uid = path.replace("/box/", "");
    if (seen.has(uid)) continue;
    const chunk = m[3];
    if (/soldout|is-end|is-closed|매진|품절/.test(flag + chunk)) continue;
    const t = chunk.match(/<strong>([\s\S]{0,180}?)<\/strong>/);
    const title = clean(t ? t[1] : "");
    // '1회 5,000원 · 경품 10종' → 1회(한 장) 가격을 판매가로 씁니다.
    const p = chunk.match(/1회\s*([\d,]{3,})\s*원/);
    const price = p ? num(p[1]) : 0;
    const imgM = chunk.match(/<img[^>]+src="([^"]+)"/i);
    const img = normImg(asset, imgM ? imgM[1] : "");
    if (!title || !price || !img) continue;
    seen.add(uid);
    out.push({
      uid,
      title,
      price,
      img,
      url: `${base}${path}`,
      soldout: /soldout|is-end|is-closed|매진/.test(flag + chunk) ? "품절" : ""
    });
  }
  return out;
}

// 카페24 — 상품 카드는 상세 링크(/product/슬러그/1234/...)를 경계로 삼아 읽습니다.
// 스킨마다 제목·가격이 <p class="name">·<li class="price"> 또는 <strong class="name">·<li class="price">
// 또는 <p class="proName">·<li rel="판매가"> 로 달라, 네 가지를 모두 받습니다.
// 데스크톱 UA는 JS 챌린지(veritas-hub)에 막혀 302 되므로 mall.mobile=1 로 모바일 UA를 씁니다.
const CAFE24_HREF_RE =
  /href=["']([^"']*?(?:product\/detail\.html\?product_no=|\/product\/)(\d+)[^"']*)["']/g;
// 카드 근처(2.5KB)에서 같은 상품 번호의 링크를 찾습니다. (상품마다 new RegExp 로 컴파인하던 것을 정적 정규식으로)
function findCafe24Href(near, uid) {
  CAFE24_HREF_RE.lastIndex = 0;
  let m;
  while ((m = CAFE24_HREF_RE.exec(near))) {
    if (m[2] === uid) return m[1];
  }
  return "";
}
function parseCafe24m(html, base, asset) {
  const src = String(html);
  const occ = [];
  // 2026-12-10: anchorBoxId_<uid>가 카페24 상품 카드 <li>의 정확한 시작점입니다.
  // 기존처럼 /product/<slug>/<uid>/ 링크를 먼저 잡으면 썸네일(/product/detail.html?product_no=...) 뒤쪽의
  // 상품명 링크를 경계로 삼아 다음 카드 가격·이미지와 1칸씩 어긋나는 오매칭이 발생했습니다.
  {
    const re = /id=["']anchorBoxId_(\d+)["']/g;
    const seenPos = new Set();
    let m;
    while ((m = re.exec(src))) {
      if (seenPos.has(m[1])) continue;
      seenPos.add(m[1]);
      occ.push({ uid: m[1], i: m.index });
    }
  }
  // 민닉트(minict) 등 anchorBoxId_가 없는 스킨은 상세 주소(/product/detail.html?product_no=…) 우선
  if (!occ.length) {
    const re = /href=["']([^"']*product\/detail\.html[^"']*[?&]product_no=(\d+)[^"']*)["']/g;
    const seenPos = new Set();
    let m;
    while ((m = re.exec(src))) {
      if (seenPos.has(m[2])) continue;
      seenPos.add(m[2]);
      occ.push({ uid: m[2], i: m.index, href: m[1] });
    }
  }
  if (!occ.length) {
    const re = /href=["']([^"']*\/product\/[^"'?#]*?\/(\d+)\/[^"']*)["']/g;
    const seenPos = new Set();
    let m;
    while ((m = re.exec(src))) {
      if (seenPos.has(m[2])) continue;
      seenPos.add(m[2]);
      occ.push({ uid: m[2], i: m.index, href: m[1] });
    }
  }
  const out = [];
  const seen = new Set();
  for (let k = 0; k < occ.length; k++) {
    const { uid, i } = occ[k];
    if (seen.has(uid)) continue;
    let win = src.slice(i, windowEnd(occ, k, 7000));
    // </li> 닫힘 태그가 있으면 그 앞에서 끊어 인접 카드 침범을 원천 차단합니다.
    // 2026-12-10 수정: 카드 안에 이미지 목록(<ul><li>)을 먼저 두는 스킨(브릭스타 등)은
    // 첫 </li>가 가격보다 앞이라 그대로 끊으면 제목·가격을 통째로 잃습니다.
    // 가격이 나온 뒤의 첫 </li>일 때만 끊습니다.
    const liClose = win.search(/<\/li\s*>/i);
    if (liClose > 0) {
      const priceAt = win.search(/\d[\d,]{2,}\s*원/);
      if (priceAt < 0 || liClose > priceAt) win = win.slice(0, liClose + 5);
    }
    // 품절 카드는 제목·가격이 멀쩡하게 내려오고 아이콘(alt="품절", ico_product_soldout.gif)으로만
    // 표시됩니다(2026-12-07 IMG_5160: 호비랜드푸치 토도아오이). 그래서 카드 안에 품절 신호가 있으면 뺍니다.
    if (soldOutSeg(win)) continue;
    // '상품명 :', '판매가 :' 처럼 숨김 라벨을 제목에 섞지 않습니다.
    if (win.indexOf("displaynone") >= 0) {
      win = win.replace(/<(span|strong|em)[^>]*displaynone[^>]*>[\s\S]*?<\/\1>/gi, " ");
    }
    if (win.indexOf("title") >= 0) {
      win = win.replace(/<strong[^>]*class=["'][^"']*\btitle\b[^"']*["'][^>]*>[\s\S]{0,120}?<\/strong>/gi, " ");
    }
    const hit = cardTitle(win, [
      /<(?:p|strong|div|span) class=["'](?:name|proName)[^"']*["'][^>]*>([\s\S]{0,400}?)<\/(?:p|strong|div|span)>/i,
      /class=["'][^"']*\bprd-name\b[^"']*["'][^>]*>([\s\S]{0,300}?)<\//i,
      /name=["']anchorBoxName_\d+["'][^>]*>[\s\S]{0,2400}?alt=["']([^"']{3,240})["']/i,
      /alt=["']([^"']{8,240})["']/i
    ]);
    if (!hit) continue;
    let price = 0;
    for (const r of [
      /<li[^>]*rel=["']판매가["'][^>]*>([\s\S]{0,320}?)<\/li>/i,
      /<li[^>]*class=["'][^"']*\bprice\b[^"']*["'][^>]*>([\s\S]{0,80}?)<\/li>/i,
      /data-price=["']\^?([\d,]+)["']/i,
      /<p class=["']price[^"']*["'][^>]*>([\s\S]{0,90}?)<\/p>/i,
      /<span class=["']price[^"']*["'][^>]*>([\s\S]{0,90}?)<\/span>/i
    ]) {
      const p = win.match(r);
      if (!p) continue;
      const v = priceOf(p[1]);
      if (v) {
        price = v;
        break;
      }
    }
    if (!price) {
      // 마지막 수단: 카드 안의 첫 'N원'(배송비·적립금 같은 작은 금액은 min 필터가 걸러 냅니다).
      const all = [...win.matchAll(/([\d][\d,]{2,})\s*원/g)].map((x) => num(x[1])).filter((v) => v >= 300);
      if (all.length) price = all[0];
    }
    if (!price) continue;
    let img = "";
    for (const t of win.matchAll(/<img\b[^>]*>/gi)) {
      if (/likePrdIcon|ec-product-listwishicon|ec-admin-icon|ico_product_/i.test(t[0])) continue;
      for (const u of imgUrls(t[0])) {
        const ok = normImg(asset, u);
        if (ok) {
          img = ok;
          break;
        }
      }
      if (img) break;
    }
    if (!img) continue;
    // 숨김 라벨('상품명 :', '판매가 :')이 제목 앞에 남는 스킨을 정리합니다.
    const title = hit.title
      .replace(/^[\s:：·]+/, "")
      .replace(/^(?:상품명|판매가)\s*[:：]?\s*/, "")
      .replace(/\s*(?:제품|구성)?\s*이미지\s*$/, "")
      .trim();
    if (!title) continue;
    seen.add(uid);
    // anchorBoxId 기반으로 잡은 스킨은 href가 없어, 카드(win) 안에서 같은 상품 번호의 링크를 찾아 붙입니다.
    let href = occ[k].href || "";
    if (!href) href = findCafe24Href(win, uid);
    // 2026-12-12 4차 QA: href를 못 찾았을 때 예전에는 `${base}/product/${uid}` 를 썼는데,
    // 그 주소는 카페24에서 404입니다(호비랜드푸치 product/21641 → 404, detail.html?product_no=21641 → 200).
    // 카페24 정식 상품 주소로 내보내 상품 링크가 죽지 않게 합니다.
    const url = href ? absUrl(base, href) : `${base}/product/detail.html?product_no=${uid}`;
    out.push({ uid, title, price, img, url });
  }
  return out;
}

const PARSERS = {
  godo: parseGodomall,
  makeshop: parseMakeshop,
  imweb: parseImweb,
  gnuboard: parseGnuboard,
  firstmall: parseFirstmall,
  falcon: parseFalcon,
  next: parseNextCard,
  wakuru: parseWakuru,
  aniway: parseAniway,
  makeshop_table: parseMakeshopTable,
  aladin: parseAladin,
  kyobo: parseKyobo,
  chbook: parseChbook,
  bookland: parseBookland,
  shopify: parseShopify,
  kujisa: parseKujisa,
  cafe24m: parseCafe24m
};

function searchUrl(mall, q, page) {
  const e = encodeURIComponent(q);
  const pg = Number(page) > 1 ? `&page=${Number(page)}` : "";
  switch (mall.plat) {
    case "godo":
      return `${mall.base}/goods/goods_search.php?keyword=${e}${pg}`;
    case "makeshop":
    case "makeshop_table":
      return `${mall.base}/shop/shopbrand.html?search=${e}${pg}`;
    case "imweb":
      return `${mall.base}/search?keyword=${e}${pg}`;
    case "gnuboard":
      return `${mall.base}/shop/search.php?q=${e}${pg}`;
    case "firstmall":
      return `${mall.base}/goods/search?search_text=${e}`;
    case "falcon":
      return `${mall.base}/shop/goods/goods_search.php?sword=${e}&searched=Y&skey=all`;
    case "next":
      return `${mall.base}/ko/search?q=${e}`;
    case "wakuru":
      return `${mall.base}/search?q=${e}${pg}`;
    case "aniway":
      return `${mall.base}/search?keyword=${e}`;
    case "aladin":
      return `${mall.base}/search/wsearchresult.aspx?SearchTarget=All&SearchWord=${e}${pg}`;
    case "kyobo":
      return `${mall.base}/search?keyword=${e}`;
    case "chbook":
      return `${mall.base}/shop/search.php?sca=it_name&q=${e}${pg}`;
    case "bookland":
      return `${mall.base}/blshop/ez/mall.php3?query=search&keyword=${e}`;
    case "shopify":
      return `${mall.base}/search?q=${e}&type=product`;
    case "kujisa":
      // 쿠지사는 검색 파라미터가 없어 전체 카탈로그를 받고 제목으로 걸러 씁니다.
      return `${mall.base}/products`;
    case "cafe24m":
      // 카페24 모바일 검색(모바일 UA). 데스크톱 검색은 JS 챌린지로 302 됩니다.
      return `${mall.base}/product/search.html?keyword=${e}${pg}`;
    default:
      return `${mall.base}/search?keyword=${e}`;
  }
}

async function fetchText(url, timeoutMs, enc, ua) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": ua || UA, "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
      redirect: "follow",
      signal: ctrl.signal
    });
    if (!r.ok) throw new Error(`upstream_${r.status}`);
    const buf = await r.arrayBuffer();
    const encoding = !enc || enc === "utf-8" ? "utf-8" : "euc-kr";
    // Cloudflare Workers의 TextDecoder는 UTF-8만 지원하므로 EUC-KR 표 기반 폴백을 씁니다.
    return decodeText(buf, encoding);
  } finally {
    clearTimeout(timer);
  }
}

// 몰별 120초 인메모리 캐시 (실패는 60초만 기억해 같은 인스턴스에서 반복 호출을 막습니다)
const MEM = new Map();
function cacheGet(key) {
  const hit = MEM.get(key);
  if (!hit) return null;
  if (Date.now() - hit.t > hit.ttl) {
    MEM.delete(key);
    return null;
  }
  return hit.items;
}
function cacheSet(key, items) {
  if (MEM.size > 800) MEM.clear();
  MEM.set(key, { t: Date.now(), items, ttl: MEM_TTL });
}

function mallItem(mall, o) {
  const title = o.title;
  const badges = [];
  if (/^\s*\[?(?:일본판|북미판|해외)\]?/.test(title)) badges.push("해외");
  else if (/^\s*\[?(?:예약|예약판매|출시예정)/.test(title)) badges.push("예약");
  if (o.reserve === "예약") badges.push("예약");
  if (/품절|sold ?out/i.test(o.soldout || "")) badges.push("품절");
  return {
    id: `mn-${mall.key}-${o.uid}`,
    cat: mall.cat,
    sub: "",
    // 카테고리 라벨에 업종 단어를 넣어 앱의 자동 분류(classifyLive)가 만화책·인형으로 인식하게 합니다.
    catLabel: `${mall.label} · ${mall.tail}`,
    code: String(o.uid).slice(-6),
    tag: "",
    badges: Array.from(new Set(badges)).slice(0, 2),
    title,
    thumbUrl: o.img || "",
    release: mall.label,
    summary: `${mall.label} 실시간 판매가`,
    specs: [
      ["판매처", mall.label],
      ["가격", `${won(o.price)}원`],
      ["상품 페이지", o.url]
    ],
    now: o.price,
    orig: o.price,
    low: o.price,
    high: o.price,
    avg: o.price,
    hot: false,
    history: [o.price, o.price, o.price],
    url: o.url,
    delivery: o.delivery || shipTextFor(mall.key),
    malls: [{ name: mall.label, price: o.price, url: o.url, delivery: o.delivery || shipTextFor(mall.key) }],
    source: mall.key
  };
}

// 아임웹 몰은 Workers에서 Vercel 릴레이를 먼저 시도합니다. 릴레이는 콜드 스타트가 붙으면 2~3초가 걸리므로
// 3.1초까지 기다리고(전체 응답 상한 3.2초 안), 릴레이가 빨리 실패했을 때만 남은 시간으로 직접 붙습니다.
// 릴레이 응답은 상태 코드와 본문을 함께 받아, 실패 원인(릴레이 자체 제한/업스트림 429)을 sources에 남깁니다.
async function fetchRelay(url, timeoutMs, enc) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
      redirect: "follow",
      signal: ctrl.signal
    });
    const buf = await r.arrayBuffer();
    const text = decodeText(buf, !enc || enc === "utf-8" ? "utf-8" : "euc-kr");
    if (!r.ok) {
      let code = "";
      try {
        code = (JSON.parse(text) || {}).error || "";
      } catch (_) {
        /* JSON이 아닌 오류 본문은 그대로 둡니다. */
      }
      throw new Error(`relay_${r.status}${code ? "_" + code : ""}`);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

// 릴레이를 쓸 수 없는 상태(400·404·429 반복)면 10분 동안 건너뜁니다. 그 사이에는 직접 호출로 갑니다.
const RELAY_OFF_UNTIL = { t: 0 };

async function fetchMallHtml(mall, url, timeoutMs, warm) {
  if (mall.plat === "imweb" && IS_CLOUDFLARE) {
    // 2026-12-18: Cloudflare 런타임에서 아임웹 15몰을 Vercel 릴레이 없이 직접 fetch 실측 —
    // pokehit·klcplayground 2곳만 200(카드 21개)으로 정상 응답했습니다(나머지 13곳 429).
    // → 이 2곳(direct: 1)은 Cloudflare에서 직접 가져오고, 13곳만 Vercel 릴레이(6시간 엣지 캐시)를 씁니다.
    if (mall.direct) {
      const directStarted = Date.now();
      try {
        return await fetchText(url, Math.min(timeoutMs, 2200), mall.enc);
      } catch (dirErr) {
        // 워머는 릴레이를 타지 않습니다(실패하면 기존 스냅샷의 같은 몰 상품을 합쳐 유지).
        if (warm) throw dirErr;
        const left = timeoutMs - (Date.now() - directStarted);
        if (left < 600 || Date.now() <= RELAY_OFF_UNTIL.t) throw dirErr;
        return fetchViaRelay(mall, url, left);
      }
    }
    // 워머(warm=1)는 Vercel /api/relay를 절대 호출하지 않습니다(스냅샷은 기존 상품을 합쳐 보존).
    if (warm) throw new Error("warm_skip_relay");
    if (Date.now() > RELAY_OFF_UNTIL.t) return fetchViaRelay(mall, url, timeoutMs);
  }
  return fetchText(url, timeoutMs, mall.enc, mall.mobile ? MOBILE_UA : null);
}

// 아임웹 몰은 Workers에서 Vercel 릴레이를 먼저 시도합니다. 릴레이는 콜드 스타트가 붙으면 2~3초가 걸리므로
// 3.1초까지 기다리고(전체 응답 상한 3.2초 안), 릴레이가 빨리 실패했을 때만 남은 시간으로 직접 붙습니다.
// 릴레이 응답은 상태 코드와 본문을 함께 받아, 실패 원인(릴레이 자체 제한/업스트림 429)을 sources에 남깁니다.
async function fetchViaRelay(mall, url, timeoutMs) {
  const started = Date.now();
  const relayUrl = `${RELAY_BASE}?u=${encodeURIComponent(url)}`;
  const relayMs = Math.min(2600, timeoutMs);
  try {
    return await fetchRelay(relayUrl, relayMs, mall.enc);
  } catch (err) {
    const msg = String((err && err.message) || err);
    // 릴레이 자체가 꺼져 있는 경우(배포 전·보호 설정)는 잠시 건너뛰고 바로 직접 호출합니다.
    if (/^relay_(400|401|403|404|405)/.test(msg)) RELAY_OFF_UNTIL.t = Date.now() + 10 * 60 * 1000;
    const left = timeoutMs - (Date.now() - started);
    // 429·5xx는 일시적일 수 있어 한 번만 다시 시도합니다.
    if (/(_429|_5\d\d|upstream_429)/.test(msg) && left > 1400) {
      await new Promise((r) => setTimeout(r, 120));
      try {
        return await fetchRelay(relayUrl, Math.min(left - 200, relayMs), mall.enc);
      } catch (err2) {
        /* 두 번째 실패는 아래 직접 호출 폴백으로 넘깁니다. */
      }
    }
    const left2 = timeoutMs - (Date.now() - started);
    if (left2 < 800) throw err;
    try {
      return await fetchText(url, left2, mall.enc);
    } catch (dirErr) {
      throw new Error(`${msg}|direct_${String((dirErr && dirErr.message) || dirErr)}`);
    }
  }
}

// ── 검색어 근거 있을 때만 몰 결과를 믿기 (2026-12-12 2차 QA) ──────────────
// 전문몰(임웹 등)이 검색어를 무시하고 자기 카탈로그 전체를 돌려주면, 앱이 그 결과를
// 방금 누른 하위 분류의 상품으로 믿어 오염이 생겼습니다(그래픽카드 칩의 키보드 스위치,
// 데스크매트 칩의 스탠딩 데스크). 제목에 검색어 근거(같은 말 · 같은 품목의 동의어)가
// 하나도 없으면 '이 몰은 검색어를 무시했다'로 보고 결과를 버립니다.
const KW_GENERIC = /^(?:레고|lego|피규어|프라모델|건프라|카드|tcg|가챠|캡슐토이|뽑기|인형|봉제인형|굿즈|커스텀|정품|세트|신상|추천|최저가|가성비|국내|해외|무료배송)$/i;
const KW_SYNONYMS = [
  [/그래픽\s*카드|지포스|라데온/i, /지포스|geforce|\brtx\s*\d{3,4}|라데온|radeon|\brx\s*\d{4}/i],
  [/\b램\b|메모리/i, /ddr[45]|메모리\s*모듈/i],
  [/ssd/i, /nvme|m\.2\s*(?:ssd|nvme)?/i],
  [/cpu/i, /라이젠|ryzen|인텔\s*코어|코어\s*i[3579]|스레드리퍼|제온/i],
  [/파워/i, /\bpsu\b|서플라이|정격\s*\d{3,4}\s*w|80\s*plus/i],
  [/쿨러/i, /cooler|수랭|aio|히트싱크|공랭/i],
  [/키보드/i, /키캡|스위치|pcb|보강판|하우징|plate|keycap/i],
  [/모니터/i, /울트라기어|odyssey|오디세이|qhd|uhd|fhd|ips/i],
  [/조명/i, /무드등|램프|스탠드|led|라이트/i],
  [/데스크\s*매트|장패드/i, /매트|장패드|데스크\s*패드/i],
  [/스피커|오디오/i, /스피커|사운드바|앰프|오디오/i],
  [/피규어/i, /피규어|프라모델|넨도로이드|반프레스토|건담/i],
  [/포켓몬/i, /포켓몬|피카츄|뮤츠|리자몽|이브이/i],
  [/원피스/i, /원피스|루피|밀짚모자/i]
];
function escapeRe(s) {
  return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function keywordEvidenceRe(q) {
  const raw = String(q || "").trim();
  if (!raw) return null;
  const tokens = raw.split(/[\s,·+/]+/).map((t) => t.trim()).filter((t) => t.length >= 2 && !KW_GENERIC.test(t));
  const parts = tokens.map(escapeRe);
  for (const [k, r] of KW_SYNONYMS) {
    if (!k.test(raw)) continue;
    const src = r.source.replace(/^\^?|\$$/g, "");
    if (src) parts.push(src);
  }
  if (!parts.length) return null;
  try { return new RegExp(parts.join("|"), "i"); } catch (e) { return null; }
}

async function fetchMall(mall, keyword, page, warm) {
  const pg = Number(page) > 1 ? Number(page) : 1;
  const ck = `${mall.key}|${keyword}|${pg}`;
  const cached = cacheGet(ck);
  if (cached) return cached;
  try {
    const timeoutMs =
      mall.timeout ||
      (mall.plat === "imweb" ? IMWEB_TIMEOUT_MS : mall.slow ? SLOW_TIMEOUT_MS : MALL_TIMEOUT_MS);
    const html = await fetchMallHtml(mall, searchUrl(mall, keyword, pg), timeoutMs, warm);
    const raw = PARSERS[mall.plat](html, mall.base, mall.assetBase || mall.base, mall) || [];
    // 검색어를 무시하는 몰(쿠지사 등)은 제목에 검색어가 들어간 상품만 남깁니다.
    // '쿠지·가챠·캡슐토이' 같은 분류어만 들어온 경우에는 카탈로그 전체가 답이라 거르지 않습니다.
    const kwTokens = mall.filterKw
      ? String(keyword || "")
          .replace(/쿠지|이치방쿠지|제일복권|가챠|가샤폰|캡슐\s*토이|캡슐토이|인형|키링|마스코트|굿즈|피규어/g, " ")
          .split(/[\s,·]+/)
          .filter((t) => t.length >= 2)
      : [];
    const items = raw
      .filter((x) => x.title && x.price >= (mall.min || 0) && (x.img || mall.noImg))
      // 제목에 [품절]·SOLD OUT이 붙은 상품, 파서가 품절로 표시한 상품도 제외합니다.
      .filter((x) => !SOLD_OUT_TITLE_RE.test(String(x.title || "")))
      .filter((x) => !/품절|sold[\s_-]*out|soldout/i.test(String(x.soldout || "")))
      .filter(
        (x) =>
          !mall.filterKw ||
          !kwTokens.length ||
          kwTokens.some((t) => String(x.title).toLowerCase().includes(t.toLowerCase()))
      )
      .slice(0, 40)
      .map((x) => mallItem(mall, mall.secure && /^http:\/\//.test(x.img) ? { ...x, img: x.img.replace(/^http:/, "https:") } : x));
    // 검색어를 무시한 몰의 카탈로그 전체가 섞이지 않게 — 제목에 근거가 하나도 없으면 결과를 버립니다.
    const evRe = keywordEvidenceRe(keyword);
    const kept = evRe && items.length > 3 && !items.some((x) => evRe.test(String(x.title || ""))) ? [] : items;
    if (kept !== items) {
      cacheSet(ck, kept);
      return kept;
    }
    cacheSet(ck, kept);
  } catch (err) {
    // 실패는 캐시하지 않습니다. 일시적 지연으로 빈 결과가 캐시되면
    // CDN 캐시(300초)까지 묶여 몇 분간 그 몰이 사라지기 때문입니다.
    throw err;
  }
}

// ── 검색 의도 → 관련 몰 선별 ────────────────────────────────
const GROUPS = {
  lego: MALLS.filter((m) => m.group === "lego"),
  figure: MALLS.filter((m) => m.group === "figure"),
  hobby: MALLS.filter((m) => m.group === "hobby"),
  diecast: MALLS.filter((m) => m.group === "diecast"),
  case: MALLS.filter((m) => m.group === "case"),
  keyboard: MALLS.filter((m) => m.group === "keyboard"),
  desk: MALLS.filter((m) => m.group === "desk"),
  gear: MALLS.filter((m) => m.group === "gear"),
  game: MALLS.filter((m) => m.group === "game"),
  card: MALLS.filter((m) => m.group === "card"),
  gacha: MALLS.filter((m) => m.group === "gacha"),
  doll: MALLS.filter((m) => m.group === "doll"),
  character: MALLS.filter((m) => m.group === "character"),
  book: MALLS.filter((m) => m.group === "book"),
  board: MALLS.filter((m) => m.group === "board")
};

const RE = {
  // 레고 테마명은 레고 전문몰 검색에 그대로 잘 먹습니다.
  lego: /레고|lego|브릭|brick|미피|미니피규어|스타워즈|해리\s*포터|닌자고|테크닉|아이콘|아이디어스|스피드\s*챔피언|마인크래프트|슈퍼\s*마리오|배트맨/i,
  card: /포켓몬|유희왕|원피스\s*카드|파니니|탑스|topps|트레이딩\s*카드|\bTCG\b|부스터|카드\s*게임|스포츠\s*카드/i,
  figure: /피규어|프라모델|프라\b|건프라|건담|넨도로이드|피그마|핫토이|반다이|반프레스토|초합금|아트토이|로봇혼|피규어라이즈|가면라이더|원피스|나루토|주술|귀멸|진격|체인소|최애|미쿠|원신|블루\s*아카이브|스타워즈|마블|어벤져스|배트맨|디씨|해리\s*포터|반지의\s*제왕|드래곤볼|스파이더맨|트랜스포머|니케|리제로|홀로라이브|우마무스메|프리렌|조이드|zoids?|ゾイド/i,
  hobby: /프라모델|RC|드론|타미야|미니\s*4WD|취미|하비/i,
  diecast: /다이캐스트|미니카|토미카|모형차|자동차|1\s*[:/]\s*(?:18|24|43|64)|스카이라인|포르쉐|람보르기니|페라리|벤츠|BMW|제네시스|아이오닉/i,
  case: /아크릴|케이스|장식장|진열장|피규어\s*장|쇼케이스|보관함/i,
  keyboard: /키보드|키캡|스테빌|보강판|하우징|스위치\s*팩|축\s*교체|윤활/i,
  desk: /모니터\s*암|모니터암|모니터\s*거치대|데스크\s*매트|데스크\s*패드|데스크\s*조명|케이블\s*정리/i,
  gear: /마우스|마우스피트|게이밍|헤드셋|이어폰|패드|의자/i,
  game: /게임|타이틀|PS5|PS4|플스|플레이스테이션|닌텐도|스위치|스팀|한글판|XBOX/i,
  // 쿠지·가챠·인형은 "모르는 몰"이 아니라 여성 키덜트 탭의 주력 키워드입니다.
  gacha: /가챠|가샤|캡슐\s*토이|캡슐토이|쿠지|이치방|제일복권|랜덤\s*(?:피규어|박스)|블라인드\s*박스|뽑기/i,
  doll: /인형|봉제|누이|젤리캣|실바니안|치이카와|먼작귀|몬치치|산리오|헬로키티|마이멜로디|쿠로미|시나모롤|포차코|폼폼푸린|한교동|커비|디즈니|미피|동물의\s*숲|마스코트|키링/i,
  character: /굿즈|캐릭터|애니|아크릴|스탠드\s*피규어|넨도로이드/i,
  // 만화책 탭 — 서적 키워드가 들어오면 서점 전문몰을 부릅니다.
  book: /만화책|만화\s*책|만화|코믹스?|코믹\s*북|단행본|전권|완결판|신장재편판|웹툰|라이트\s*노벨|그래픽\s*노블|コミック|漫画|comic|manga/i,
  // 보드게임 — 게임 탭/카드 탭에서 보드게임을 찾을 때만 보드게임 전문몰을 부릅니다.
  board: /보드\s*게임|보드게임|카드\s*게임|카드게임|파티\s*게임|전략\s*게임|추리\s*게임|확장팩|보드엠|딕싯|스플렌더|카탄|젬블로/i
};

function groupOrder(q, cat) {
  const t = String(q || "");
  const order = [];
  const push = (g) => {
    if (g && !order.includes(g)) order.push(g);
  };
  switch (cat) {
    case "lego":
      push("lego");
      break;
    case "figure":
      if (RE.diecast.test(t)) push("diecast");
      push("figure");
      // 프라모델·건담·RC 계열 검색에서만 하비 몰(타미야몰·하비존·알씨챔프·팰콘샵)을 더 부릅니다.
      // '피규어'만 검색했을 때 하비 몰이 자리를 차지해 피규어 전문몰이 잘리는 일을 막습니다.
      if (RE.hobby.test(t) || /건담|건프라|프라모델/.test(t)) push("hobby");
      if (RE.character.test(t)) push("character");
      break;
    case "gacha":
      push("gacha");
      if (RE.doll.test(t)) push("doll");
      break;
    case "doll":
      if (RE.gacha.test(t)) push("gacha");
      push("doll");
      if (RE.character.test(t)) push("character");
      break;
    case "book":
      // 만화책 탭은 서점·중고만화 전문몰만 부릅니다(피규어·레고 몰 제외).
      push("book");
      break;
    case "card":
      push("card");
      break;   
    case "game":
      // '보드게임'은 보드게임 전문몰만, 콘솔 타이틀은 게임몰만 부릅니다.
      if (RE.board.test(t)) {
        push("board");
        if (/PS5|PS4|플스|플레이스테이션|닌텐도|스위치|XBOX|한글판|게임\s*타이틀/i.test(t)) push("game");
      } else {
        push("game");
      }
      break;
    case "pc":
      if (RE.keyboard.test(t)) push("keyboard");
      if (RE.gear.test(t)) push("gear");
      if (RE.desk.test(t)) push("desk");
      if (RE.case.test(t)) push("case");
      // 2026-12-12 2차 QA: '그래픽카드·CPU·램·SSD·파워' 같은 부품 검색에 키보드·기어·데스크 몰까지
      // 부르면 그 몰들이 검색어를 무시한 카탈로그 전체(키보드 스위치·PCB)를 돌려주어
      // 그래픽카드 칩에 키보드 부품이 뜨던 원인이 됐습니다. 부품은 에누리 조회만으로 충분합니다.
      break;
    case "decor":
      if (RE.case.test(t)) push("case");
      if (RE.keyboard.test(t)) push("keyboard");
      push("desk");
      break;
    case "tablet":
    case "tv":
      break;
    default:
      break;
  }
  // 앱에서 카테고리를 이미 고른 경우(레고·피규어·카드 등)에는 그 분야 몰만 부릅니다.
  const fixedCat = ["lego", "figure", "card", "pc", "decor", "game", "gacha", "doll", "book"].includes(cat);
  if (!fixedCat) {
    if (RE.card.test(t)) push("card");
    if (RE.lego.test(t)) push("lego");
    if (RE.gacha.test(t)) push("gacha");
    if (RE.doll.test(t)) push("doll");
    if (RE.book.test(t)) push("book");
    if (RE.board.test(t)) push("board");
    if (RE.case.test(t)) push("case");
    if (RE.keyboard.test(t)) push("keyboard");
    if (RE.desk.test(t)) push("desk");
    if (RE.gear.test(t)) push("gear");
    if (RE.diecast.test(t)) push("diecast");
    if (RE.figure.test(t)) push("figure");
    if (RE.character.test(t)) push("character");
    if (RE.hobby.test(t)) push("hobby");
    if (RE.game.test(t)) push("game");
  }
  return order;
}

// 카드 탭은 세부 키워드에 맞는 몰을 앞세웁니다 (예: 파니니·탑스 → 스포츠카드 총판 2곳).
function orderCardMalls(q) {
  const t = String(q || "");
  const sports = /파니니|탑스|topps|스포츠|NBA|MLB|NFL|UFC|F1|축구|야구/i.test(t);
  const one = /원피스/i.test(t);
  const ygo = /유희왕/i.test(t);
  const list = GROUPS.card.slice();
  const score = (m) => {
    if (sports) return /스포츠카드/.test((m.tags || []).join(" ")) ? 2 : 0;
    if (one) return (m.tags || []).includes("원피스") ? 2 : 0;
    if (ygo) return (m.tags || []).includes("유희왕") ? 2 : 0;
    return (m.tags || []).includes("포켓몬") ? 2 : 0;
  };
  return list.sort((a, b) => score(b) - score(a));
}

// 피규어 몰은 검색어에 따라 순서를 바꿉니다 (중고 → 피규어프렌즈, 미소녀 → 호비랜드푸치, 건담 → 건담몰 먼저).
function orderFigureMalls(q) {
  const t = String(q || "");
  const score = (m) => {
    if ((m.tags || []).includes("중고") && /중고/.test(t)) return 4;
    if ((m.tags || []).includes("미소녀") && /미소녀|성인|누드|스케일|바니|버니|수영복|유카타|메이드/.test(t)) return 4;
    if ((m.tags || []).includes("건담") && /건담|건프라|프라모델/.test(t)) return 3;
    return 0;
  };
  return GROUPS.figure.slice().sort((a, b) => score(b) - score(a));
}

// 그룹을 번갈아 뽑아 한쪽 분야에 몰리지 않게 최대 13곳을 고릅니다.
// (2026-12-07: 8곳 → 12곳 → 13곳. 5차에서 피규어 몰이 늘어 한 칸 더 두었습니다. 병렬 호출이라 응답 시간은 그대로입니다.)
export function selectMalls(q, cat) {
  const order = groupOrder(q, cat);
  if (!order.length) return [];
  const pools = order.map((g) =>
    g === "card" ? orderCardMalls(q) : g === "figure" ? orderFigureMalls(q) : (GROUPS[g] || []).slice()
  );
  const picked = [];
  const seen = new Set();
  const LIMIT = 13;
  for (let round = 0; round < LIMIT && picked.length < LIMIT; round++) {
    let added = false;
    for (const pool of pools) {
      if (picked.length >= LIMIT) break;
      const m = pool[round];
      if (!m || seen.has(m.key)) continue;
      seen.add(m.key);
      picked.push(m);
      added = true;
    }
    if (!added) break;
  }
  return picked;
}

// 검색어 정규화: 전문몰은 수식어가 붙으면 적중률이 떨어져 카테고리 단어를 덜어냅니다.
// (예: '포켓몬 카드' → '포켓몬', '커스텀 키보드' → '키보드', '아크릴 케이스' → '케이스')
function mallKeyword(mall, q) {
  let t = String(q || "");
  if (mall.group === "card") t = t.replace(/트레이딩|카드\s*게임|카드|TCG/gi, " ");
  else if (mall.group === "figure") t = t.replace(/피규어|프라모델|건프라|넨도로이드|프라(?=\s|$)/g, " ");
  else if (mall.group === "keyboard") t = t.replace(/커스텀/g, " ");
  else if (mall.group === "case") t = t.replace(/아크릴/g, " ");
  else if (mall.group === "gacha") {
    const raw = t;
    const kuji = /쿠지|이치방|제일복권/.test(raw);
    t = t.replace(/가챠|가샤폰|캡슐\s*토이|캡슐토이|이치방\s*쿠지|이치방|제일복권|쿠지/g, " ");
    t = t.replace(/\s+/g, " ").trim();
    // '캡슐토이'만 적힌 검색은 몰에도 '캡슐토이'로 물어야 상품이 나옵니다(가챠로 바꾸면 6건만).
    // 단 쿠지 전문몰(와쿠루·애니웨이)은 '가챠'로 물어야 목록이 나옵니다.
    if (t.length < 2) {
      if (kuji) return "쿠지";
      return mall.key === "wakuru" || mall.key === "aniway" ? "가챠" : "캡슐토이";
    }
  }
  // 인형몰은 '산리오 인형' 같은 두 단어 검색을 거의 못 찾아 캐릭터명만 넘깁니다.
  else if (mall.group === "doll") t = t.replace(/봉제\s*인형|봉제|쿠션\s*인형|인형|굿즈/g, " ");
  else if (mall.group === "character") t = t.replace(/굿즈|캐릭터/g, " ");
  else if (mall.group === "book") {
    // 만화책몰은 '만화책/단행본/코믹스' 같은 분류어를 덜어내고 작품명만 넘깁니다.
    // (알라딘·교보는 '만화 book'으로, 코믹존·오하요79·청혜도서는 '만화'로 물어야 상품이 나옵니다.)
    t = t.replace(/만화\s*책|만화책|코믹\s*북|코믹북|코믹스|단행본|전권|완결판|신장편집판|웹툰|라이트\s*노벨|그래픽\s*노블|책|세트|전집/g, " ");
    t = t.replace(/\s+/g, " ").trim();
    if (t.length < 2) return mall.plat === "aladin" ? "만화 단행본" : "만화";
  } else if (mall.group === "board") t = t.replace(/보드\s*게임|보드게임|카드\s*게임|카드게임|파티\s*게임/g, " ");
  t = t.replace(/\s+/g, " ").trim();
  return t.length >= 2 ? t : String(q || "").trim();
}

// 한 몰에 여러 키워드(작품명 + 캐릭터명·넨도로이드)를 동시에 던져 결과를 합칩니다.
// jobCap: 이 몰에 허용된 최대 요청 수. Cloudflare Workers 서브리퀘스트 한도(무료 50)를 넘지 않도록
// searchMalls가 전체 예산을 몰 수로 나눠 넘깁니다.
async function collectMallKeywords(mall, keywords, jobCap, warm) {
  const list = Array.from(new Set((keywords || []).map((k) => String(k || "").trim()).filter(Boolean)));
  // 결과가 많은 몰(치이카와 전문몰·가챠몰·서점)은 여러 페이지까지 받되, 키워드를 먼저 다 돌고
  // (별칭 커버리지 우선) 그 다음 페이지로 넓힙니다.
  // 아임웹 몰은 Vercel 릴레이를 거치므로 1페이지까지만 받아 동시 요청을 줄입니다(36건 → 18건 수준).
  const maxPages = mall.plat === "imweb" ? 1 : 3;
  const pages = Math.max(1, Math.min(maxPages, Number(mall.pages) || 1));
  const MAX_JOBS = Math.max(1, Math.min(8, Number(jobCap) || 8));
  const jobs = [];
  for (let p = 1; p <= pages && jobs.length < MAX_JOBS; p++) {
    for (const kw of list) {
      if (jobs.length >= MAX_JOBS) break;
      jobs.push(fetchMall(mall, kw, p, warm));
    }
  }
  const settled = await Promise.allSettled(jobs);
  const out = [];
  const seen = new Set();
  let okCount = 0;
  let firstError = null;
  for (const r of settled) {
    if (r.status !== "fulfilled") {
      // 한 요청이라도 성공하면 결과를 살리되, 전부 실패하면 sources에 ok:false로 드러냅니다.
      // (지금까지는 실패가 'ok:true, count:0'으로 보여 차단·타임아웃을 구분할 수 없었습니다.)
      if (!firstError) firstError = r.reason;
      continue;
    }
    okCount += 1;
    if (!Array.isArray(r.value)) continue;
    for (const it of r.value) {
      if (!it || seen.has(it.id)) continue;
      seen.add(it.id);
      out.push(it);
    }
  }
  if (!okCount && firstError) throw firstError;
  return out;
}

// ── 진입점 ──────────────────────────────────────────────────
// 캐릭터 검색은 같은 작품의 다른 이름(하치와레·우사기·모몽가…)으로도 몰을 조회해 결과를 넓힙니다.
// (치이카와 인형몰은 이름 별로 상품이 나뉘여 있어 한 키워드만 던지면 20건에서 끊깁니다.)
const CHAR_ALIAS = [
  // 치이카와는 국내 정식 명칭 '먼작귀'로 등록된 물량이 많아 두 이름을 함께 물어봅니다.
  [/치이카와|먼작귀|ちいかわ/i, ["먼작귀", "하치와레", "우사기", "모몽가"]],
  [/산리오/i, ["헬로키티", "시나모롤", "마이멜로디"]],
  [/젤리캣|jellycat/i, ["jellycat"]],
  [/포켓몬|피카츄/i, ["피카츄"]],
  [/스누피|피너츠/i, ["스누피"]],
  [/원피스/i, ["루피"]],
  [/주술회전/i, ["고죠"]],
  [/귀멸/i, ["탄지로"]],
  [/프리렌/i, ["프리렌"]],
  [/하이큐/i, ["히나타"]],
  // 쿠지·이치방쿠지의 국내 정식 명칭은 '제일복권'입니다(캐릭터명이 없을 때만 적용).
  [/이치방\s*쿠지|이치방쿠지|이치방|제일복권|쿠지/i, ["제일복권", "이치방쿠지"]]
];

function aliasKeywords(mall, q) {
  if (!["doll", "gacha", "character", "figure"].includes(mall.group)) return [];
  const t = String(q || "");
  const hit = CHAR_ALIAS.find(([re]) => re.test(t));
  if (!hit) return [];
  // 피규어몰은 몰 수가 많아 이름 확장을 하나로 줄입니다(요청 수·지연 관리).
  if (mall.group === "figure") return hit[1].slice(0, 1);
  // 쿠지·가챠몰은 '제일복권' 한 이름만 더 물어도 충분합니다(페이지 수와 곱해져 요청이 늘어남).
  if (mall.group === "gacha") return hit[1].slice(0, 1);
  // 몰이 늘어 서브리퀘스트 한도(무료 50)에 가까워져, 캐릭터 별칭은 2개까지만 더 물어봅니다.
  return hit[1].slice(0, 2);
}

// q: 사용자 검색어, cat: 앱의 활성 카테고리, page: 1일 때만 전문몰을 호출합니다.
// warm: 캐시 워머(kidultdrop-cache-warmer)의 ?warm=1 요청이면 true — Vercel 릴레이를 타는 아임웹 몰은
//       건너뛰고(스냅샷은 functions/api/[[path]].js 가 직전 스냅샷의 같은 몰 상품을 합쳐 보존),
//       Cloudflare에서 직접 되는 몰(direct: 1)만 새로 가져옵니다.
export async function searchMalls({ q, cat, page, warm }) {
  const isWarm = warm === true || /^(1|true|yes)$/i.test(String(warm || ""));
  const pickedAll = selectMalls(q, cat);
  const sources = {};
  const results = {};
  if (!pickedAll.length) return { items: [], sources };
  // 1페이지에서만 전문몰을 호출합니다(2페이지부터는 같은 목록이라 중복 호출을 막습니다).
  if (page !== 1) return { items: [], sources };
  const picked = isWarm ? pickedAll.filter((m) => !(m.plat === "imweb" && !m.direct)) : pickedAll;
  if (isWarm) {
    for (const m of pickedAll) {
      if (m.plat === "imweb" && !m.direct) sources[m.key] = { ok: true, skipped: "warm", count: 0, mall: m.label };
    }
  }

  const perMall = new Map(
    picked.map((m) => {
      const base = mallKeyword(m, q);
      const keys = [base].concat(aliasKeywords(m, q).map((a) => mallKeyword(m, a)));
      // 페이지를 여러 장 받는 몰은 키워드를 2개로 줄입니다(요청 수 = 키워드 × 페이지).
      // 아임웹 몰은 Vercel 릴레이를 거치므로 왕복이 길어, 키워드 2개로 제한해 3.1초 안에 들어오게 합니다.
      const cap = (Number(m.pages) || 1) > 1 ? 3 : m.plat === "imweb" ? 2 : 4;
      return [m.key, Array.from(new Set(keys.filter(Boolean))).slice(0, cap)];
    })
  );
  // 몰 요청 예산: 전체 38건을 몰 수로 나눕니다. 13곳이면 2건씩, 9곳이면 4건씩.
  // (에누리·기타 수집기 몫까지 더해 무료 Workers 서브리퀘스트 한도 50 안에 들어옵니다.)
  const mallBudget = picked.length ? Math.max(2, Math.min(8, Math.floor(38 / picked.length))) : 2;
  await Promise.allSettled(
    picked.map(async (mall) => {
      try {
        const items = await collectMallKeywords(mall, perMall.get(mall.key) || [q], mallBudget, isWarm);
        results[mall.key] = items;
        sources[mall.key] = { ok: true, count: items.length, mall: mall.label };
      } catch (err) {
        results[mall.key] = [];
        sources[mall.key] = {
          ok: false,
          count: 0,
          mall: mall.label,
          error: String((err && err.message) || err).slice(0, 100)
        };
      }
    })
  );

  // 선택한 몰 순서를 유지해 카드 노출 순서를 안정화합니다.
  const items = [];
  for (const mall of picked) {
    const list = results[mall.key];
    if (Array.isArray(list)) for (const x of list) items.push(x);
  }
  return { items, sources };
}
