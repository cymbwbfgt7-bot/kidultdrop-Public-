// LinkPrice affiliate deep-link helper (site code A100711201 / 키덜트드롭)
// Deep link format verified against ac.linkprice.net 딥링크 변환기 on 2026-12-06:
//   https://lpweb.kr/click.php?m={merchant}&a=A100711201&l=9999&l_cd1=3&l_cd2=0&tu={encodeURIComponent(targetUrl)}
// 302 verified with curl -> merchant affiliate gate -> target URL.
// Only merchants whose partnership is approved are wrapped. Everything else (11번가, SSG,
// 네이버, 레고코리아, Apple, 에누리 등) is returned untouched.
// 쿠팡 파트너스와 알리익스프레스 어필리에이트는 각자의 추적 형식으로 먼저 변환합니다.

export const LINKPRICE_SITE_CODE = "A100711201";
const LINKPRICE_HOSTS = ["lpweb.kr", "click.linkprice.com", "linkmoa.kr", "lase.kr", "bestmore.net", "newtip.net"];

// ── 애드픽 BIZ (ADPICK, 2026-12-11 매체 승인) ────────────────────────────────
// 애드픽 계정 전용 링크(bitl.bz/xxxx)는 몰 '홈'으로만 가서 상품 딥링크가 안 됩니다.
// 상품 페이지로 보내면서 수수료를 받으려면 서버에서 /link API 로 커미션 링크를 만들어야 하고,
// 그 변환은 functions/go.js 가 "클릭 시점"에 합니다(분당 60회 제한·렌더 지연 회피).
//
// 여기 표는 2026-12-11 실측 비교입니다.
//   lpRate  : 링크프라이스 머천트 목록의 '최대 %' (ac.linkprice.net/merchants/cps)
//   adRate  : 애드픽 콘솔 제휴몰 목록 커미션
//   mobileLp: 링크프라이스 게이트가 모바일에서 상품을 열어 주는지(실측). false 면 모바일은
//             지금까지 추적 없이 직결(0원)이었으므로 애드픽으로 돌립니다.
// 데스크톱은 요율이 높은 쪽, 모바일은 게이트가 살아 있는 쪽을 우선합니다.
export const ADPICK_MALLS = [
  // emart.ssg.com 이 ssg.com 의 하위 호스트라 반드시 먼저 둡니다.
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

function adpickHostMatch(host, allowed) {
  return host === allowed || host.endsWith("." + allowed);
}

/** 애드픽으로 링크를 만드는 몰인지 — 호스트로 찾습니다(없으면 null) */
export function adpickMallForHost(hostname) {
  const host = String(hostname || "")
    .toLowerCase()
    .replace(/^www\./, "");
  if (!host) return null;
  return ADPICK_MALLS.find((m) => m.hosts.some((h) => adpickHostMatch(host, h))) || null;
}

/**
 * 이 기기에서 어느 제휴사로 보낼지 고릅니다.
 * - 링크프라이스가 없는 몰 → 애드픽
 * - 모바일에서 링크프라이스 게이트가 막히는 몰 → 애드픽(지금은 직결 0원이던 자리)
 * - 그 외 → 요율이 높은 쪽
 */
export function adpickPlan(mall, isMobile) {
  if (!mall) return { provider: "direct" };
  if (!mall.lp) return { provider: "adpick" };
  if (isMobile && !mall.mobileLp) return { provider: "adpick" };
  return { provider: (mall.lpRate || 0) >= (mall.adRate || 0) ? "lp" : "adpick" };
}

/** 링크프라이스 클릭 게이트 URL (go.js 폴백에서 사용) */
export function linkpriceGate(slug, targetUrl) {
  return (
    "https://lpweb.kr/click.php?m=" +
    slug +
    "&a=" +
    LINKPRICE_SITE_CODE +
    "&l=9999&l_cd1=3&l_cd2=0&tu=" +
    encodeURIComponent(String(targetUrl || ""))
  );
}

/** 애드픽 대상 몰의 상품 URL → 우리 /go 리다이렉트 주소(상대 경로) */
export function toGoUrl(targetUrl) {
  return "/go?u=" + encodeURIComponent(String(targetUrl || ""));
}

// 쿠팡 파트너스 (파트너스 ID AF9289787)
// 상품 페이지는 파트너스 공식 '랜딩 URL'(link.coupang.com/re/AFFSDP?lptag=..&pageKey=..)로 바꿉니다.
// 2026-12-06 실측: https://link.coupang.com/re/AFFSDP?lptag=AF9289787&pageKey=9658360919
//   -> 302 https://www.coupang.com/vp/products/9658360919?...&lptag=AF9289787&pageType=PRODUCT...
// 상품 ID가 없는 검색·카테고리 URL은 추적 코드 lptag만 확실히 붙입니다.
export const COUPANG_PARTNER_ID = "AF9289787";
const COUPANG_TRACK_HOST = "link.coupang.com";

// 알리익스프레스 어필리에이트 포털 (계정 ae199474, 파트너 pid 6047990119)
// 추적 ID(kidultdrop)는 포털 Link Generator에서 확인하고, 그 추적 ID 전용 aff_short_key를 씁니다.
// 2026-12-06 실측(포털에서 생성한 https://s.click.aliexpress.com/e/_c2zaIRGd):
//   https://s.click.aliexpress.com/deep_link.htm?aff_short_key=_c2zaIRGd&dl_target_url={encodeURIComponent(목적지)}
//   -> 302 https://www.aliexpress.com/item/{id}.html?...&aff_fsk=_c2zaIRGd&aff_platform=portals-tool
//      &sk=_c2zaIRGd&aff_trace_key={trace}-{ms}-{seq}-_c2zaIRGd  (상품·검색·스토어 URL 모두 목적지 그대로 유지)
// 추적 ID마다 short key가 다릅니다: kidultdrop=_c2zaIRGd, default=_c4mizgeN.
export const ALIEXPRESS_SHORT_KEY = "_c2zaIRGd";
const ALIEXPRESS_HOSTS = ["aliexpress.com", "aliexpress.us"];
const ALIEXPRESS_TRACK_HOSTS = ["s.click.aliexpress.com", "s.click.aliexpress.us", "star.aliexpress.com"];
const ALIEXPRESS_TRACKED = /[?&](aff_trace_key|aff_fcid|aff_short_key|aff_fsk|aff_platform)=/i;

// approved merchants -> linkprice merchant slug (+ 상호/쇼핑몰 이름 별칭)
const MERCHANTS = [
  { slug: "gmarket", hosts: ["gmarket.co.kr"], names: ["g마켓", "지마켓", "gmarket"] },
  { slug: "auction", hosts: ["auction.co.kr"], names: ["옥션", "auction"] },
  // 2026-12-10: 11번가는 링크프라이스 승인 몰(lpweb m=11st 302 실측). 직결로 나가면 수수료 0원이었습니다.
  { slug: "11st", hosts: ["11st.co.kr"], names: ["11번가", "11st"] },
  { slug: "lotteon", hosts: ["lotteon.com"], names: ["롯데on", "롯데온", "lotteon"] },
  { slug: "himart", hosts: ["e-himart.co.kr", "himart.co.kr"], names: ["하이마트", "himart"] },
  { slug: "hmall", hosts: ["hmall.com"], names: ["hmall", "h몰", "현대hmall", "현대백화점"] },
  { slug: "emart", hosts: ["emart.ssg.com"], names: ["이마트몰", "이마트인터넷쇼핑몰", "emart"] },
  { slug: "woori", hosts: ["lotteimall.com", "lottehomeshopping.com"], names: ["롯데홈쇼핑", "우리홈쇼핑"] },
  { slug: "lenovo", hosts: ["lenovo.com"], names: ["레노버", "레노버코리아", "lenovo"] },
  { slug: "refurlab", hosts: ["refurlab.com", "refurlab.co.kr"], names: ["리퍼연구소", "refurlab"] },
  { slug: "cappstory", hosts: ["appstory.co.kr"], names: ["앱스토리몰", "cappstory"] },
  { slug: "woot", hosts: ["woot.com"], names: ["woot"] },
  { slug: "marshall", hosts: ["marshallheadphones.com", "marshall.com"], names: ["마샬", "marshall"] },
  { slug: "fanatical", hosts: ["fanatical.com"], names: ["파나티컬", "fanatical"] },
  { slug: "yes24", hosts: ["yes24.com"], names: ["예스이십사", "예스24", "yes24"] },
  { slug: "kbbook", hosts: ["kyobobook.co.kr"], names: ["인터넷교보문고", "교보문고", "kbbook"] },
  { slug: "halfclub1", hosts: ["halfclub.com"], names: ["하프클럽", "halfclub"] },
  { slug: "cjbrand", hosts: ["cjthemarket.com", "cjmarket.com"], names: ["cj더마켓", "cj the market"] },
  // 2026-12-07 전수 재확인 후 추가 (승인완료 · 딥링크 302 실측)
  { slug: "ypbooks", hosts: ["ypbooks.co.kr"], names: ["영풍문고", "인터넷영풍문고", "ypbooks"] },
  { slug: "nsseshop", hosts: ["nsmall.com"], names: ["ns홈쇼핑", "nsseshop"] },
  { slug: "gongyoung", hosts: ["gongyoungshop.kr"], names: ["공영홈쇼핑", "gongyoung"] },
  { slug: "thirtymall", hosts: ["thirtymall.com"], names: ["떠리몰", "thirtymall"] },
  { slug: "newper", hosts: ["newpermarket.com", "newper.co.kr"], names: ["뉴퍼마켓", "newper"] },
  { slug: "eyoumall", hosts: ["eyoumall.co.kr"], names: ["이유몰", "eyoumall"] },
  { slug: "shockzkr", hosts: ["shokz.co.kr", "shokz.com"], names: ["샥즈", "샥즈코리아", "shokz"] },
  { slug: "stockx", hosts: ["stockx.com"], names: ["스탁엑스", "stockx"] },
  { slug: "clubclio", hosts: ["clubclio.co.kr"], names: ["클럽클리오", "클리오", "clubclio"] },
  { slug: "naturerep", hosts: ["naturerepublic.com"], names: ["네이처리퍼블릭", "naturerepublic"] },
  { slug: "boribori", hosts: ["boribori.co.kr"], names: ["보리보리", "boribori"] },
  // 2026-12-08 승인 47곳 전수 매핑 — 남아 있던 19곳을 추가했습니다.
  // (사이트 취급 카테고리에 거의 등장하지 않는 패션·뷰티·해외 몰이지만, 승인된 몰은 전부 자동 랩되게 합니다.)
  { slug: "wconcept", hosts: ["wconcept.co.kr"], names: ["더블유컨셉", "w컨셉", "wconcept"] },
  { slug: "posty", hosts: ["posty.kr"], names: ["포스티", "posty"] },
  { slug: "arket", hosts: ["arket.com"], names: ["아르켓", "arket"] },
  { slug: "smk", hosts: ["shoemarker.co.kr"], names: ["슈마커", "shoemarker", "smk"] },
  { slug: "hfashion", hosts: ["hfashionmall.com"], names: ["h패션몰", "hfashion", "h패션"] },
  { slug: "farfetch", hosts: ["farfetch.com"], names: ["파페치", "farfetch"] },
  { slug: "hbx", hosts: ["hbx.com"], names: ["hbx"] },
  { slug: "benetton1", hosts: ["benetton.com"], names: ["베네통", "benetton"] },
  { slug: "shein", hosts: ["shein.com"], names: ["쉬인", "shein"] },
  { slug: "jestina", hosts: ["jestina.co.kr"], names: ["제이에스티나", "jestina"] },
  { slug: "joseph", hosts: ["joseph-fashion.com"], names: ["조셉", "joseph"] },
  { slug: "antonioli", hosts: ["antonioli.eu"], names: ["안토니올리", "antonioli"] },
  { slug: "stories", hosts: ["stories.com"], names: ["앤아더스토리즈", "&otherstories", "stories"] },
  { slug: "ashford1", hosts: ["ashford.com"], names: ["애쉬포드", "ashford"] },
  { slug: "charlesnk", hosts: ["charleskeith.com"], names: ["찰스앤키스", "charleskeith", "charles&keith"] },
  { slug: "finishline", hosts: ["finishline.com"], names: ["피니쉬라인", "finishline"] },
  { slug: "operandi", hosts: ["modaoperandi.com"], names: ["모다오페란디", "modaoperandi", "operandi"] },
  { slug: "babybjorn", hosts: ["babybjorn.kr", "babybjorn.com"], names: ["베이비비욘", "베이비뵨", "babybjorn"] },
  { slug: "072com", hosts: ["072.com", "ttang.com"], names: ["땡처리닷컴", "땡처리", "072com"] }
];

// new URL() 은 한 번에 수 µs~십수 µs 입니다. 응답 조립에서 같은 주소를 4~5번 파싱하므로
// (isEnuriUrl → toAffiliateUrl → isAlreadyAffiliate → slugForUrl) 작은 메모로 접습니다.
// 결과는 주소 문자열만으로 결정되므로 캐시해도 값은 같습니다.
const HOST_MEM = new Map();
const HOST_MEM_MAX = 2000;
function parseHost(url) {
  const key = typeof url === "string" ? url : String(url);
  const hit = HOST_MEM.get(key);
  if (hit !== undefined) return hit;
  let host = "";
  try {
    const u = new URL(key);
    if (u.protocol === "http:" || u.protocol === "https:") host = u.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    host = "";
  }
  if (HOST_MEM.size >= HOST_MEM_MAX) HOST_MEM.clear();
  HOST_MEM.set(key, host);
  return host;
}

function hostMatches(host, allowed) {
  return host === allowed || host.endsWith("." + allowed);
}

function slugForUrl(url) {
  const host = parseHost(url);
  if (!host) return "";
  const found = MERCHANTS.find((m) => m.hosts.some((h) => hostMatches(host, h)));
  return found ? found.slug : "";
}

// 11번가의 'connect/Gateway.tmall?prdNo=...' 주소는 11번가 내부 이동 링크라
// 제휴 게이트를 한 번 더 거치면 주소가 중첩됩니다. 상품 주소(/products/{prdNo})로 정리합니다.
function unwrap11st(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!/(^|\.)11st\.co\.kr$/i.test(u.hostname)) return rawUrl;
    const prdNo = u.searchParams.get("prdNo");
    if (prdNo && /^\/connect\//i.test(u.pathname)) return "https://www.11st.co.kr/products/" + prdNo;
  } catch {
    /* 원본 유지 */
  }
  return rawUrl;
}

function normName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[\s()\[\]{}·.,'"`_-]/g, "");
}

// 별칭 정규화(normName)는 모듈 로드 때 한 번만 계산해 둡니다.
// (예전에는 호출마다 MERCHANTS 50여 곳의 별칭을 다시 정규화했습니다.)
// 같은 별칭이 여러 몰에 있으면 앞선 몰이 이기는 예전 find() 순서와 같게 만듭니다.
const NAME_INDEX = (() => {
  const m = new Map();
  for (const mer of MERCHANTS) {
    for (const alias of mer.names) {
      const k = normName(alias);
      if (k && !m.has(k)) m.set(k, mer.slug);
    }
  }
  return m;
})();

/** 쇼핑몰 이름으로 승인된 링크프라이스 머천트 slug 찾기 (없으면 "") */
export function merchantSlugForName(name) {
  const n = normName(name);
  if (!n) return "";
  return NAME_INDEX.get(n) || "";
}

/** 호스트로 승인된 링크프라이스 머천트 slug 찾기 (없으면 "") — 2026-12-27 /go 리다이렉트가 사용 */
export function linkpriceMallForHost(hostname) {
  const host = String(hostname || "")
    .toLowerCase()
    .replace(/^www\./, "");
  if (!host) return "";
  const found = MERCHANTS.find((m) => m.hosts.some((h) => hostMatches(host, h)));
  return found ? found.slug : "";
}

function isAlreadyAffiliate(url) {
  const host = parseHost(url);
  if (!host) return false;
  return LINKPRICE_HOSTS.some((h) => hostMatches(host, h));
}

/** 이 URL이 이미 제휴(수수료 발생) 링크인지 — 링크프라이스 게이트·쿠팡 파트너스·알리 어필리에이트·네이버 커넥트 */
export function isAffiliateUrl(url) {
  const s = typeof url === "string" ? url.trim() : "";
  if (!/^https?:\/\//i.test(s)) return false;
  const host = parseHost(s);
  if (!host) return false;
  if (LINKPRICE_HOSTS.some((h) => hostMatches(host, h))) return true;
  if (hostMatches(host, "naver.me") || hostMatches(host, "brandconnect.naver.com")) return true;
  if (host === COUPANG_TRACK_HOST) return true;
  if (hostMatches(host, "coupang.com") && /[?&]lptag=/.test(s)) return true;
  if (ALIEXPRESS_TRACK_HOSTS.some((h) => hostMatches(host, h))) return true;
  if (ALIEXPRESS_HOSTS.some((h) => hostMatches(host, h)) && ALIEXPRESS_TRACKED.test(s)) return true;
  return false;
}

/** 에누리(가격비교) 링크인지 — 수수료가 0원이라 기본 구매 동선에 두면 안 되는 주소입니다. */
export function isEnuriUrl(url) {
  const host = parseHost(typeof url === "string" ? url.trim() : "");
  return !!host && (host === "enuri.com" || host.endsWith(".enuri.com"));
}

/**
 * 쿠팡 URL에 파트너스 추적을 붙입니다. 쿠팡이 아니면 원본 그대로 돌려줍니다.
 * - 상품(/vp/products/{id}): link.coupang.com 공식 랜딩 URL로 변환
 * - 검색·기획전 등 나머지: lptag(AF9289787) 파라미터 보장
 */
export function toCoupangUrl(rawUrl) {
  let url = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!/^https?:\/\//i.test(url)) return rawUrl || url || "";
  const host = parseHost(url);
  if (!host) return url;
  if (host === COUPANG_TRACK_HOST) return url;
  if (!hostMatches(host, "coupang.com")) return url;
  let u;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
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

/**
 * 알리익스프레스 URL을 어필리에이트 추적 딥링크로 바꿉니다.
 * 상품·검색·스토어 페이지를 모두 받고, 이미 추적 파라미터가 붙은 링크는 그대로 둡니다.
 */
export function toAliExpressUrl(rawUrl) {
  let url = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!/^https?:\/\//i.test(url)) return rawUrl || url || "";
  const host = parseHost(url);
  if (!host) return url;
  if (ALIEXPRESS_TRACK_HOSTS.some((h) => hostMatches(host, h))) return url;
  if (!ALIEXPRESS_HOSTS.some((h) => hostMatches(host, h))) return url;
  if (ALIEXPRESS_TRACKED.test(url)) return url;
  return (
    "https://s.click.aliexpress.com/deep_link.htm?aff_short_key=" +
    ALIEXPRESS_SHORT_KEY +
    "&dl_target_url=" +
    encodeURIComponent(url)
  );
}

/**
 * 하이마트는 링크프라이스 클릭 게이트(lpweb)가 모바일 UA에서 ipfront.jsp(앱 강제 실행)로 넘겨
 * 흰 화면·로고만 뜨고 상품이 열리지 않습니다(2026-12-07 제보). 세션 추적이 끊기더라도
 * 상품이 열리는 것을 우선해 모바일 웹(m.e-himart) 상품 URL로 바로 보냅니다.
 */
export function himartMobileUrl(rawUrl) {
  let url = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!/^https?:\/\//i.test(url)) return url;
  let u;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  const host = u.hostname.toLowerCase();
  if (!/(^|\.)himart\.co\.kr$/.test(host)) return url;
  if (/ipfront\.jsp/i.test(u.pathname)) {
    const inner = u.searchParams.get("url");
    return inner ? himartMobileUrl(inner) : url;
  }
  const goodsNo = u.searchParams.get("goodsNo");
  if (/\/app\/goods\/goodsDetail/.test(u.pathname) && goodsNo) {
    return "https://m.e-himart.co.kr/app/goods/goodsDetail?goodsNo=" + encodeURIComponent(goodsNo);
  }
  return "https://m.e-himart.co.kr" + u.pathname + (u.search || "");
}

// 모바일(UA: iPhone/Android)에서 링크프라이스 게이트 자체가 앱 실행 화면 또는 오류를 돌려주는 머천트.
// 상품이 열리는 것을 우선해 모바일에서는 게이트를 거치지 않고 상품 URL로 직접 보냅니다(이 몰들은 추적 없음).
//   - himart: ipfront.jsp 앱 강제 딥링크(흰 화면)
//   - emart: appLinkOpenUrl.ssg "앱 로딩 중" 화면
//   - cappstory: lpfront.php alert('연결할 수 없습니다')
//   - halfclub1·boribori: gate 403
//   - eyoumall: 게이트 타임아웃
// 2026-12-22: 예전에는 기기 구분 없이 이 목록을 막아, 하프클럽(halfclub1)이 PC에서도 직링크(수수료 0원)로
// 나갔습니다. 이제 isMobile 일 때만 적용합니다. API 응답은 엣지 캐시를 기기 간 공유하므로 기본값은
// 비모바일(PC)이고, 모바일 클라이언트(index.html toAffiliateUrl)가 lpweb 링크를 tu 상품 주소로 풉니다.
const LP_MOBILE_UNSAFE = new Set(["himart", "emart", "cappstory", "halfclub1", "boribori", "eyoumall"]);
const MOBILE_UA_RE = /iPhone|iPad|iPod|Android|Mobile|Windows Phone|IEMobile/i;

/** 요청 UA가 모바일인지 (함수 인자로 받은 UA 기준) */
export function isMobileUserAgent(ua) {
  return MOBILE_UA_RE.test(String(ua || ""));
}

/**
 * Wrap a merchant URL with the LinkPrice tracking deep link.
 * Accepts (mallName, rawUrl) or a single url string as the first argument.
 * isMobile(기본 false)가 true일 때만 모바일에서 게이트가 막히는 몰(halfclub1 등)을 직링크로 둡니다.
 * Returns the original URL when the merchant is not approved or the value is not a URL.
 */
export function toAffiliateUrl(mallName, rawUrl, isMobile = false) {
  const name = typeof mallName === "string" ? mallName : "";
  let url = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!url && /^https?:\/\//i.test(name)) url = name.trim();
  if (!url || !/^https?:\/\//i.test(url)) return rawUrl || url || "";
  url = unwrap11st(url);
  const coupang = toCoupangUrl(url);
  if (coupang !== url) return coupang;
  const aliexpress = toAliExpressUrl(url);
  if (aliexpress !== url) return aliexpress;
  // 다른 사이트 코드가 붙은 링크프라이스 게이트 링크(예: 에누리 피드의 a=A100035949)는 우리 수수료가 아닙니다.
  // 게이트를 벗겨 원래 상품 주소로 되돌린 뒤 우리 코드로 다시 감쌉니다(2026-12-22).
  if (isAlreadyAffiliate(url)) {
    const lpHost = parseHost(url);
    const lpGate = LINKPRICE_HOSTS.some((h) => hostMatches(lpHost, h));
    if (lpGate && !url.includes(`a=${LINKPRICE_SITE_CODE}`)) {
      try {
        const tu = new URL(url).searchParams.get("tu");
        const tuHost = tu ? parseHost(tu) : "";
        if (tu && tu !== url && tuHost && !LINKPRICE_HOSTS.some((h) => hostMatches(tuHost, h))) {
          return toAffiliateUrl(mallName, tu, isMobile);
        }
      } catch {
        /* 아래에서 원본 유지 */
      }
    }
  }
  if (url.includes(`a=${LINKPRICE_SITE_CODE}`) || isAlreadyAffiliate(url)) {
    // 이미 하이마트 딥링크면 모바일 웹 상품 페이지로 바로 엽니다.
    if (/[?&]m=himart(?:&|$)/.test(url)) {
      try {
        const tu = new URL(url).searchParams.get("tu");
        if (tu) return himartMobileUrl(tu);
      } catch {
        /* 아래에서 원본 유지 */
      }
    }
    // 모바일에서 게이트가 막히는 몰의 lpweb 링크는 게이트를 벗겨 상품 주소로 직접 엽니다(하프클럽 등).
    if (isMobile) {
      const mm = /[?&]m=([a-z0-9_]+)/i.exec(url);
      if (mm && LP_MOBILE_UNSAFE.has(mm[1])) {
        try {
          const tu = new URL(url).searchParams.get("tu");
          if (tu) return tu;
        } catch {
          /* 아래에서 원본 유지 */
        }
      }
    }
    return url;
  }
  // 11번가 '검색' 주소(Search.tmall)는 애드픽 링크로 감싸면 모바일에서 m.11st 홈으로 떨어지며
  // 검색어가 사라집니다(2026-12-12 QA 버그 10 — utm 이 '??????_MO_AP'로 깨져 도착).
  // 검색 주소는 링크프라이스 게이트로 직접 감싸 kwd 를 그대로 살립니다(수수료 동일).
  if (/^https?:\/\/[^/]*11st\.co\.kr\//i.test(url) && /\/Search\.tmall|\/search\//i.test(url)) {
    return linkpriceGate("11st", url);
  }
  // 애드픽 대상 몰은 클릭 시점(/go)에 커미션 링크를 만듭니다.
  const adpickMall = adpickMallForHost(parseHost(url));
  if (adpickMall) return toGoUrl(url);
  const slug = slugForUrl(url);
  if (!slug) return url;
  // 하이마트는 모바일 앱 강제 게이트를 피해 모바일 웹 상품 페이지로 직접 엽니다.
  if (slug === "himart") return himartMobileUrl(url);
  // 게이트 자체가 모바일에서 막히는 몰은 모바일에서만 상품 URL로 직접 보냅니다(PC는 lpweb 제휴 링크).
  if (isMobile && LP_MOBILE_UNSAFE.has(slug)) return url;
  return (
    "https://lpweb.kr/click.php?m=" +
    slug +
    "&a=" +
    LINKPRICE_SITE_CODE +
    "&l=9999&l_cd1=3&l_cd2=0&tu=" +
    encodeURIComponent(url)
  );
}
