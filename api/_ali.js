// 알리익스프레스 공개 검색(ko.aliexpress.com) 응답을 키덜트드롭 상품 형태로 정규화합니다.
// - 서버(api/ali.js)가 쓰는 순수 함수 모음: 네트워크 없이 HTML/JSON 문자열만 다룹니다.
// - 알리에는 레고·피규어 호환/비정품(조립 블록, MOC, 넨도로이드 카피 등)이 섞여 있어
//   키덜트드롭 정책(비정품·호환품 제외)에 따라 해당 키워드가 제목에 있으면 전부 버립니다.

// 호환/비정품·피규어류 차단 (알리 제목은 한국어/영어가 섞여 나옵니다)
export const ALI_BLOCK_RE =
  /(레고|lego|블[록럭]|브릭|brick|building\s*block|building\s*set|\bmoc\b|미피|minifig|호환|compatible|프라모델|건담|gundam|gunpla|넨도|nendoroid|\bfigure\b|피규어|짝퉁|가품|replica|bootleg|복제|카피\s*제품|copy\s*version|모조)/i;

// 같은 상품을 여러 판매자가 올린 중복·잡음
const ALI_NOISE_RE = /(쿠폰|coupon|무료\s*배송|free\s*shipping|사은품|gift\s*card|랜덤|random)/i;

// 검색어에서 의미 없는 낱말
const QUERY_STOP = new Set(
  "레고 lego 정품 새상품 새제품 미개봉 풀박 풀박스 박스 세트 set 판매 구매 최저가 무료배송 배송 포함 국내 해외 정식 공식 한정 한정판 특가 할인 이벤트 추천 인기 상품 제품 모델 호환".split(
    " "
  )
);

function norm(s) {
  return String(s == null ? "" : s)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function squash(s) {
  return norm(s).replace(/[^0-9a-z가-힣]+/g, "");
}

/** 상품 제목에서 알리 검색어를 만듭니다. (숫자 모델명·브랜드 위주 3~4토큰) */
export function aliQueryFromTitle(title) {
  const raw = String(title || "")
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .replace(/™|®/g, " ")
    .replace(/[·|/]/g, " ");
  const tokens = raw
    .split(/\s+/)
    .map((t) => t.replace(/^[^0-9a-zA-Z가-힣]+|[^0-9a-zA-Z가-힣]+$/g, ""))
    .filter(Boolean)
    .filter((t) => !QUERY_STOP.has(t.toLowerCase()))
    .filter((t) => t.length >= 2 || /^\d{3,}$/.test(t));
  const picked = [];
  for (const t of tokens) {
    if (picked.length >= 4) break;
    if (!picked.some((p) => squash(p) === squash(t))) picked.push(t);
  }
  return picked.join(" ").slice(0, 60) || String(title || "").slice(0, 30);
}

/** 알리 제목이 호환/비정품·피규어류인지 */
export function isAliBlocked(title) {
  const t = norm(title);
  if (!t) return true;
  if (ALI_BLOCK_RE.test(t)) return true;
  if (ALI_NOISE_RE.test(t)) return true;
  return false;
}

/** 카테고리별 알리 노출 허용 여부 — 호환·비정품 위험이 낮은 생활/PC기어만 노출합니다. */
export const ALI_ALLOWED_CATS = new Set(["pc", "decor", "tablet", "tv", "game", "card"]);
const ALI_CAT_HINT = {
  pc: /그래픽카드|지포스|rtx|라데온|gtx|cpu|라이젠|인텔|메인보드|\b램\b|ddr|ssd|nvme|파워|키보드|마우스|모니터|케이블|허브|쿨러|컴퓨터/i,
  decor: /모니터암|모니터\s*거치대|데스크\s*매트|데스크\s*패드|데스크\s*조명|진열장|수납|정리함|스탠드|받침대|거치대/i,
  tablet: /아이패드|ipad|갤럭시\s*탭|태블릿|tablet/i,
  tv: /\btv\b|티비|올레드|oled|스탠바이미|프로젝터/i,
  game: /닌텐도|스위치|플스|플레이스테이션|ps[45]|xbox|조이콘|프로콘|듀얼센스|게임패드|컨트롤러/i,
  card: /포켓몬|유희왕|원피스|파니니|탑스|topps|\btcg\b|트레이딩\s*카드|부스터|슬리브|카드\s*케이스/i
};

/** 이 상품에 알리 '해외직구 참고가'를 붙여도 되는지 (카테고리 + 제목 기준) */
export function aliAllowedForItem(cat, title) {
  const t = norm(title);
  if (!t) return false;
  if (isAliBlocked(t)) return false; // 레고·피규어·호환품은 어떤 경우에도 제외
  if (ALI_ALLOWED_CATS.has(String(cat || ""))) return true;
  return Object.keys(ALI_CAT_HINT).some((k) => ALI_CAT_HINT[k].test(t));
}

/** 알리 검색 HTML 에서 itemList.content 배열을 꺼냅니다. */
export function parseAliSearchHtml(html) {
  const src = String(html || "");
  const at = src.indexOf('"itemList":{"content":[');
  if (at < 0) return [];
  const start = src.indexOf("[", at);
  if (start < 0) return [];
  const end = matchBracket(src, start);
  if (end < 0) return [];
  let arr;
  try {
    arr = JSON.parse(src.slice(start, end + 1));
  } catch {
    return [];
  }
  return Array.isArray(arr) ? arr : [];
}

// 문자열 안에서 대괄호 짝을 찾습니다(문자열 리터럴·이스케이프 고려).
function matchBracket(s, start) {
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "[") depth++;
    else if (ch === "]") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** 알리 원본 항목 → {id,title,price,orig,discount,thumb,sales,rating} */
export function normalizeAliItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.productId || "").replace(/[^0-9]/g, "");
  const title = String((raw.title && raw.title.displayTitle) || "").replace(/\s+/g, " ").trim();
  const prices = (raw.prices && raw.prices.salePrice) || {};
  const price = Number(prices.minPrice) || 0;
  const orig = Number((raw.prices && raw.prices.originalPrice && raw.prices.originalPrice.minPrice) || 0) || 0;
  const currency = String(prices.currencyCode || "");
  let img = String((raw.image && raw.image.imgUrl) || "");
  if (img.startsWith("//")) img = "https:" + img;
  if (!id || !title || !price || !(currency === "KRW" || price >= 500)) return null;
  const log = (raw.trace && raw.trace.utLogMap) || {};
  const tradeDesc = String((raw.trade && raw.trade.tradeDesc) || "");
  const descNum = Number((tradeDesc.match(/([\d.]+)\s*(천|만)?\+?/i) || [])[1] || 0);
  const descScale = /만/.test(tradeDesc) ? 10000 : /천/.test(tradeDesc) ? 1000 : 1;
  const sales = Number(log.real_trade_count) || Math.round(descNum * descScale) || 0;
  const rating = Number((raw.evaluation && raw.evaluation.starRating) || log.star_rating) || 0;
  return {
    id,
    title,
    price: Math.round(price),
    orig: orig >= price ? Math.round(orig) : 0,
    discount: Number(prices.discount) || 0,
    thumb: img,
    currency: currency || "KRW",
    sales: sales > 0 ? sales : 0,
    rating: rating > 0 ? Math.round(rating * 10) / 10 : 0
  };
}

function tokensOf(text) {
  return norm(text)
    .split(/[^0-9a-z가-힣]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 || /^\d{3,}$/.test(t))
    .filter((t) => !QUERY_STOP.has(t));
}

/** 검색어 관련도 — 토큰이 하나도 안 겹치는 항목은 버립니다. */
export function aliRelevant(title, query) {
  const qt = tokensOf(query);
  if (!qt.length) return true;
  const target = squash(title);
  let hit = 0;
  for (const t of qt) if (target.includes(squash(t))) hit++;
  if (!hit) return false;
  if (qt.length === 1) return true;
  return hit / qt.length >= 0.5;
}

/** 원본 배열 → 필터·정렬된 상품 목록 */
/** 같은 이름(다른 판매자) 상품은 가장 싼 것만 남깁니다. */
export function dedupeAliItems(items, limit) {
  const seen = new Set();
  const out = [];
  for (const it of Array.isArray(items) ? items : []) {
    const key = squash(String(it && it.title) || "").slice(0, 60);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(it);
  }
  return out.slice(0, Math.max(1, Math.min(Number(limit) || 3, 8)));
}

export function filterAliItems(rawItems, query, limit) {
  const out = [];
  const seen = new Set();
  for (const raw of Array.isArray(rawItems) ? rawItems : []) {
    const item = normalizeAliItem(raw);
    if (!item) continue;
    if (item.currency !== "KRW") continue;
    if (item.price < 1000 || item.price > 5000000) continue;
    if (isAliBlocked(item.title)) continue;
    if (query && !aliRelevant(item.title, query)) continue;
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  out.sort((a, b) => a.price - b.price);
  return dedupeAliItems(out, limit);
}

// 상품 카테고리 → 알리 검색 키워드 (같은 상품 매칭이 없을 때 쓰는 '같은 카테고리 인기' 조회)
export const ALI_CAT_QUERY = {
  pc: "기계식 키보드",
  decor: "모니터암",
  tablet: "아이패드 케이스",
  tv: "TV 벽걸이 브래킷",
  game: "닌텐도 스위치 케이스",
  card: "포켓몬 카드 슬리브"
};

/** 상품 종류를 보고 알리 조회 키워드를 고릅니다. (제목 키워드가 더 구체적이면 그쪽 우선) */
export function aliCategoryFor(title, cat) {
  const t = norm(title);
  if (/키보드/.test(t)) return "pc";
  if (/마우스/.test(t)) return "pc";
  if (/모니터\s*암|모니터\s*거치대/.test(t)) return "decor";
  if (/데스크\s*(매트|패드)|마우스\s*패드/.test(t)) return "decor";
  if (/아이패드|ipad|태블릿|갤럭시\s*탭/.test(t)) return "tablet";
  if (/\btv\b|티비|프로젝터/.test(t)) return "tv";
  if (/닌텐도|스위치|플스|플레이스테이션|ps[45]|xbox|게임패드|컨트롤러/.test(t)) return "game";
  if (/슬리브|카드\s*케이스|부스터|tcg/.test(t)) return "card";
  if (/그래픽카드|rtx|지포스|ssd|nvme|허브|케이블|충전기|쿨러/.test(t)) return "pc";
  if (ALI_ALLOWED_CATS.has(String(cat || ""))) return String(cat);
  for (const k of Object.keys(ALI_CAT_HINT)) if (ALI_CAT_HINT[k].test(t)) return k;
  return "";
}
