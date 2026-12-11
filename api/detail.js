import { toAffiliateUrl, merchantSlugForName, toCoupangUrl, toAliExpressUrl } from "./_affiliate.js";
import { harden, methodAllowed, publicError } from "./_security.js";

// 상품 상세(몰별 최저가) — 2026-12-08 재작성
//
// ① 업스트림 타임아웃 3.2초 → 5.5초, 실패 시 300ms 뒤 1회 자동 재시도
// ② 성공 응답을 Cache API(caches.default)에 25분 보관 — 같은 SKU 재요청은 0.05초대
// ③ 업스트림이 잠시 실패해도 최대 6시간 전에 받아 둔 '직전 성공 응답'을 그대로 내려보내
//    화면에 먹통 에러가 뜨지 않게 함(없으면 200 + degraded, 프론트가 대표 판매처 1곳을 보여 줌)
// ④ 가격비교 카탈로그(price.enuri.com/catalog) → 막히면 mobile.enuri.com/catalog 폴백
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const UPSTREAM_TIMEOUT_MS = 5500; // 요청 1회 예산(기존 3.2초)
const RETRY_DELAY_MS = 300; // 실패 후 재시도 간격
const TOTAL_BUDGET_MS = 9500; // 한 요청 전체 예산(클라이언트 9초 abort 보다 살짝 안쪽)
const DETAIL_FRESH_MS = 25 * 60 * 1000; // 이 안의 캐시는 즉시 응답
const DETAIL_KEEP_MS = 6 * 60 * 60 * 1000; // 실패 시 폴백으로 쓸 수 있는 최대 나이

const TRACKING_PARAMS = [
  "ckwhere",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "entryPoint",
  "dp_infw_cd",
  "ch_no",
  "ch_dtl_no",
  "appPopYn",
  "lcd",
  "sub-id",
  "service-code"
];

function stripTracking(u) {
  TRACKING_PARAMS.forEach((k) => u.searchParams.delete(k));
  return u.toString();
}

// ── 상세 캐시 (Cache API) ───────────────────────────────────────────
// 엣지 캐시(functions/api/[[path]].js)와 별개로, SKU 단위의 '마지막 성공 응답'을 보관합니다.
// outer 캐시 키와 섞이지 않도록 /__kd-detail/<sku> 라는 전용 경로를 키로 씁니다.
function cacheKeyFor(sku) {
  return new Request(`https://kidultdrop.com/__kd-detail/${sku}`, { method: "GET" });
}

async function detailCacheRead(sku) {
  try {
    if (typeof caches === "undefined" || !caches.default) return null;
    const hit = await caches.default.match(cacheKeyFor(sku));
    if (!hit) return null;
    const at = Number(hit.headers.get("x-kd-at")) || 0;
    if (!at || Date.now() - at > DETAIL_KEEP_MS) return null;
    const body = await hit.text();
    if (!body) return null;
    return { payload: JSON.parse(body), ageMs: Date.now() - at };
  } catch {
    return null;
  }
}

async function detailCacheWrite(sku, payload, waitUntil) {
  try {
    if (typeof caches === "undefined" || !caches.default) return;
    const body = JSON.stringify(payload);
    if (body.length > 400 * 1024) return; // 너무 큰 응답은 캐시하지 않습니다.
    const put = caches.default.put(
      cacheKeyFor(sku),
      new Response(body, {
        headers: {
          "content-type": "application/json; charset=utf-8",
          // 실제 신선도는 x-kd-at 으로 판단하고, 캐시 자체는 폴백용으로 오래 보관합니다.
          "cache-control": `public, max-age=${Math.floor(DETAIL_KEEP_MS / 1000)}`,
          "x-kd-at": String(Date.now())
        }
      })
    );
    if (waitUntil) waitUntil(put);
    else await put;
  } catch {
    /* 캐시 저장 실패는 응답에 영향 없음 */
  }
}

// ── 업스트림 ────────────────────────────────────────────────────────
function catalogUrls(sku) {
  return [
    `https://price.enuri.com/catalog/${sku}`,
    `https://mobile.enuri.com/catalog/${sku}`
  ];
}

async function fetchOnce(url, budgetMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Math.max(800, Math.min(UPSTREAM_TIMEOUT_MS, budgetMs)));
  try {
    const resp = await fetch(url, {
      headers: {
        "User-Agent": UA,
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Upgrade-Insecure-Requests": "1"
      },
      signal: ctrl.signal
    });
    if (!resp.ok) return { ok: false, status: resp.status, html: "" };
    return { ok: true, status: resp.status, html: await resp.text() };
  } catch (err) {
    return { ok: false, status: 0, html: "", error: String((err && err.name) || "fetch_failed") };
  } finally {
    clearTimeout(timer);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 상품번호(모델번호) → 에누리 카탈로그 ID 해석 ──────────────────────
// /api/detail 의 sku 는 원래 에누리 내부 카탈로그 ID(8~11자리)입니다. 그런데 사용자·검색
// 딥링크에서는 레고 세트번호 같은 상품 모델번호(75447·76345 등 5~7자리)가 그대로 들어옵니다.
// 그 값으로 catalog/{번호} 를 부르면 에누리에 그런 카탈로그가 없어 404 → 몰 목록이 통째로
// 비었습니다(2026-12-09 제보: sku=75447·76345 가 upstream_unavailable).
// 404 일 때만 에누리 검색으로 같은 번호의 상품을 찾아 그 카탈로그 ID 로 다시 조회합니다.
const SEARCH_CATALOG_URL = (num) => `https://price.enuri.com/search?keyword=${encodeURIComponent(num)}`;
// 모델번호로 볼 수 있는 길이. 에누리 카탈로그 ID 는 8자리 이상이라 겹치지 않습니다.
const MODEL_NUMBER_MAX_LEN = 7;

// 에누리 검색 HTML 의 schema.org ItemList(ld+json)에서 [{sku, name}] 만 뽑습니다.
function searchSkus(html) {
  const body = firstLdJsonBody(html);
  if (!body) return [];
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    return [];
  }
  const els = Array.isArray(parsed && parsed.itemListElement) ? parsed.itemListElement : [];
  const out = [];
  for (const entry of els) {
    const it = (entry && entry.item) || {};
    const id = String(it.sku || "").replace(/[^0-9]/g, "");
    if (!id) continue;
    out.push({ sku: id, name: String(it.name || "") });
  }
  return out;
}

// 검색 결과에서 요청한 번호의 상품 후보를 순서대로 뽑습니다.
// ① 번호가 앞뒤로 다른 숫자·영문에 붙지 않은(=독립된) 상품만 후보로 둡니다.
//    'DCWA75447I2'·'16075447'·'754474' 같은 코드 일부는 여기서 걸러집니다.
// ② 그중 "(75447)" 처럼 번호가 괄호로 정식 표기된 상품(에누리 카탈로그 대표 상품)을 먼저,
//    다음은 제목에 브랜드(레고 등)가 붙은 상품을 봅니다. 브랜드도 괄호도 없는 행(사업자 코드가
//    우연히 같은 숫자를 가진 옷·잡화)은 엉뚱한 상품이라 해석 대상에서 뺍니다.
// ③ 에누리 판매처 상품번호(10자리 이상)는 /catalog 페이지가 아예 없으므로(항상 404) 먼저 시도하지 않습니다.
const BRAND_HINT_RE = /레고|lego|반다이|bandai|타카라토미|굿스마일|코토부키야|메가하우스/i;
const CATALOG_ID_MAX_LEN = 9; // 카탈로그 번호는 7~9자리, 판매처 상품번호는 11자리 관측(2026-12-09 실측)
function rankModelSkus(num, cands, limit) {
  const token = new RegExp("(^|[^0-9A-Za-z])" + num + "([^0-9A-Za-z]|$)");
  const parens = new RegExp("[(\\[]\\s*" + num + "\\s*[)\\]]");
  const strict = cands.filter((c) => token.test(c.name));
  const tiers = [
    strict.filter((c) => parens.test(c.name)),
    strict.filter((c) => BRAND_HINT_RE.test(c.name))
  ];
  const out = [];
  const seen = new Set();
  for (const list of tiers) {
    for (const c of list) {
      if (seen.has(c.sku) || c.sku.length > CATALOG_ID_MAX_LEN) continue;
      seen.add(c.sku);
      out.push(c.sku);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

// 카탈로그 상세 페이지의 상품명(ld+json name)에 요청한 번호가 들어 있는지 확인합니다.
// 해석이 틀렸을 때(다른 상품의 카탈로그로 연결) 엉뚱한 몰 목록을 보여 주지 않기 위한 안전장치입니다.
function catalogNameHas(html, num) {
  const ld = ldProduct(html);
  const name = String((ld && ld.name) || "");
  if (!name) return false;
  const token = new RegExp("(^|[^0-9A-Za-z])" + num + "([^0-9A-Za-z]|$)");
  return token.test(name);
}

async function resolveModelSkus(num, attempts, left) {
  const url = SEARCH_CATALOG_URL(num);
  const r = await fetchOnce(url, Math.min(left(), 5000));
  const log = {
    stage: "model-search",
    url: `https://price.enuri.com/search?keyword=${num}`,
    try: 1,
    status: r.status,
    error: r.error || ""
  };
  attempts.push(log);
  if (!r.ok || !r.html) return [];
  const cands = searchSkus(r.html);
  log.candidates = cands.length;
  const list = rankModelSkus(num, cands, 3);
  if (list.length) log.resolveTo = list[0];
  return list;
}

// 카탈로그 HTML 을 가져옵니다. 실패하면 300ms 뒤 한 번 더, 그래도 안 되면 보조 도메인으로.
// 404(카탈로그 없음)면 상품 모델번호로 보고 search→ID 해석을 한 번 거친 뒤 그 ID 로 다시 부릅니다.
// attempts 는 ?debug=1 일 때만 응답에 실어 원인 파악에 씁니다.
async function fetchCatalog(sku, attempts, meta) {
  const startedAt = Date.now();
  const left = () => TOTAL_BUDGET_MS - (Date.now() - startedAt);

  const tryId = async (id) => {
    for (const url of catalogUrls(id)) {
      for (let tryNo = 1; tryNo <= 2; tryNo++) {
        if (left() < 1200) return "";
        const r = await fetchOnce(url, left());
        attempts.push({ url, try: tryNo, status: r.status, ms: Date.now() - startedAt, error: r.error || "" });
        if (r.ok && r.html) return r.html;
        // 404 는 이 SKU 에 카탈로그 페이지가 없다는 뜻이라 같은 주소를 반복하지 않습니다.
        if (r.status === 404) break;
        if (tryNo === 1) {
          if (left() < RETRY_DELAY_MS + 1500) break;
          await sleep(RETRY_DELAY_MS);
        }
      }
    }
    return "";
  };

  const direct = await tryId(sku);
  if (direct) return direct;

  // 404 로 끝났고 상품 모델번호 길이라면, 에누리 검색으로 카탈로그 번호를 찾아 다시 조회합니다.
  // 후보는 3개까지 시도하되, 카탈로그 상품명에 그 번호가 있을 때만 채택합니다(오매칭 방지).
  const sawCatalog404 = attempts.some((a) => !a.stage && a.status === 404);
  if (!sawCatalog404 || String(sku).length > MODEL_NUMBER_MAX_LEN || left() < 3000) return "";
  const candidates = await resolveModelSkus(sku, attempts, left);
  for (const id of candidates) {
    if (left() < 2500) break;
    const html = await tryId(id);
    if (!html) continue;
    if (!catalogNameHas(html, sku)) {
      attempts.push({ stage: "model-verify", url: `https://price.enuri.com/catalog/${id}`, try: 1, status: 200, rejected: "name_mismatch" });
      continue;
    }
    if (meta) meta.catalogSku = id;
    return html;
  }
  return "";
}

// 에누리 bridgePageLink 는 쇼핑몰 이동 페이지(HTML)를 돌려주고, 실제 목적지는
// location.href = "..." 로 들어 있습니다. 승인된 링크프라이스 머천트라면 그 목적지 상품
// URL을 꺼내 링크프라이스 딥링크로 감쌉니다. 실패하면 에누리 링크를 그대로 둡니다.
async function resolveBridgeTarget(bridgeUrl, timeoutMs = 1500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(bridgeUrl, {
      headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9" },
      signal: ctrl.signal
    });
    if (!resp.ok) return "";
    const html = await resp.text();
    const m = html.match(/location\.(?:href|replace)\s*[=(]\s*["']([^"']+)["']/i);
    if (!m) return "";
    return m[1].replace(/&amp;/g, "&").trim();
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

// 목적지 URL을 "쇼핑몰의 실제 상품 URL"로 정리한다. 정리할 수 없으면 "".
function toMerchantProductUrl(target) {
  let u;
  try {
    u = new URL(target);
  } catch {
    return "";
  }
  const host = u.hostname.toLowerCase();

  // G마켓/옥션 게이트 → 상품번호로 상품 상세 URL 복원
  if (host === "link.gmarket.co.kr" && u.pathname.includes("/gate/pcs")) {
    const itemNo = u.searchParams.get("item-no");
    return itemNo ? `https://item.gmarket.co.kr/Item?goodscode=${itemNo}` : "";
  }
  if (host === "link.auction.co.kr" && u.pathname.includes("/gate/pcs")) {
    const itemNo = u.searchParams.get("item-no");
    return itemNo ? `https://itempage3.auction.co.kr/DetailView.aspx?itemno=${itemNo}` : "";
  }
  // 하이마트 등 ipfront 게이트 → url 파라미터의 실제 목적지
  if (u.pathname.includes("ipfront.jsp")) {
    const inner = u.searchParams.get("url");
    return inner ? toMerchantProductUrl(inner) : "";
  }
  // 그 밖의 제휴 게이트/추적 도메인은 그대로 두는 편이 안전하다
  if (host.startsWith("link.") || /anrdoezrs|tkqlhce|kqzyfj|evyy\.net/.test(host)) return "";

  return stripTracking(u);
}

function median(nums) {
  const a = nums.filter((n) => n > 0).sort((x, y) => x - y);
  if (!a.length) return 0;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
}

// 카탈로그 HTML 은 400KB 안팁에 ld+json 스크립트가 하나 들어 있고, 그 본문에 상품 설명이 있습니다.
// 문서 전문을 정규식으로 훑지 않고 indexOf 로 스크립트 본문만 잘라냅니다.
function firstLdJsonBody(html) {
  const s = String(html || "");
  let at = s.indexOf("application/ld+json");
  while (at >= 0) {
    const open = s.lastIndexOf("<script", at);
    if (open >= 0 && open > s.lastIndexOf(">", at)) {
      const tagEnd = s.indexOf(">", at);
      const close = tagEnd > 0 ? s.indexOf("</script", tagEnd) : -1;
      if (tagEnd > 0 && close > tagEnd) return s.slice(tagEnd + 1, close);
    }
    at = s.indexOf("application/ld+json", at + 1);
  }
  return "";
}

function descriptionOf(html) {
  // 1MB 문서 전문을 정규식으로 훑지 않고, ld+json 스크립트 본문만 잘라 옵니다.
  const ld = ldProduct(html);
  return ld && ld.description ? String(ld.description) : "";
}

// 카탈로그 페이지의 schema.org Product(ld+json)를 그대로 읽습니다(설명·상품명 검증 공용).
function ldProduct(html) {
  const ldMatch = firstLdJsonBody(html);
  if (!ldMatch) return null;
  try {
    return JSON.parse(ldMatch);
  } catch {
    return null;
  }
}

// 카탈로그 HTML 은 상품·몰 메타데이터가 전부 한 덩어리(JSON 문자열)로 들어 있습니다.
// 앞뒤 헤더·푸터를 잘라내고 제안 목록 구간만 정규화하도록 구간을 계산합니다.
const OFFER_REGION_FROM = "shopName";
const OFFER_REGION_TO = "bridgePageLink";

// 판매처별 상품명(priceFilter 블록의 productName)을 plno 로 모읍니다.
// 에누리의 판매처 목록에는 상품명이 따로 없어, 판매처가 '다른 구성'을 팔 때(스위치2 2인용 패키지 ↔ 동키콩 바난자)
// 화면에서 확인할 방법이 없었습니다. 상품명을 mall 에 실어 두면 클라이언트가 그대로 보여 줄 수 있습니다.
function parseOfferNames(html) {
  const map = new Map();
  const s = String(html || "").replace(/\\"/g, '"');
  const re = /"plno":(\d+),"price":\d+,"priceText":"[^"]*","mobilePrice":\d+,"productName":"([^"]*)"/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const name = m[2].replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).trim();
    if (name && !map.has(m[1])) map.set(m[1], name);
  }
  return map;
}

// 판매처별 (몰, 가격, 배송, 이동링크). 카드할인 전용(cardLowest) 행은 실제 상품가가 아니라 제외합니다.
function parseOffers(html, names) {
  const map = new Map();
  const full = String(html || "");
  const first = full.indexOf(OFFER_REGION_FROM);
  if (first < 0) return [];
  // 판매처 목록은 한 구간에 모여 있고(앞뒤는 헤더·다른 섹션), 그 바깥에는 "shopName" 키가 없습니다.
  // 구간 밖까지 이스케이프를 풀면 400KB 문자열을 두 번 더 만듭니다.
  const lastLink = full.lastIndexOf(OFFER_REGION_TO);
  // 마지막 판매처 링크 뒤(값·남은 필드)까지 넉넉히 포함합니다. 그 뒤는 판매처 목록이 아닌 다른 섹션입니다.
  const end = lastLink > first ? Math.min(full.length, lastLink + 2500) : full.length;
  const region = full.slice(Math.max(0, first - 200), end);
  const normalized = region.replace(/\\"/g, '"');
  const unescaped = normalized.indexOf("\\u0026") >= 0 ? normalized.replace(/\\u0026/g, "&") : normalized;
  const offerRe =
    /"shopName":"([^"]+)","deliveryText":"([^"]*)","plno":"([^"]*)","price":(\d+)([\s\S]{0,900}?)"bridgePageLink":"(https:\/\/www\.enuri\.com\/move\/Redirect\.jsp[^"]+)"/g;
  let m;
  while ((m = offerRe.exec(unescaped)) !== null) {
    const mallName = m[1].trim();
    const delivery = m[2].trim();
    const price = parseInt(m[4], 10);
    const mid = m[5] || "";
    const url = m[6].trim();
    if (!mallName || !price || !url) continue;
    if (/"type":"cardLowest"/.test(mid)) continue;
    const prev = map.get(mallName);
    const productName = (names && names.get(m[3])) || "";
    if (!prev || price < prev.price) {
      map.set(mallName, { name: mallName, price, delivery, url, isDirect: true, productName });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.price - b.price);
}

async function buildMalls(sortedAll) {
  // 최저가의 1.5배, 중앙값의 1.4배를 넘는 매물은 단종·웃돈 호가로 보고 제외합니다.
  // 반대로 최저가의 절반도 안 되는 행(다른 상품·부품)은 같은 상품 목록에 둘 이유가 없어 뺍니다(2026-12-12 QA).
  const lowest = sortedAll.length ? sortedAll[0].price : 0;
  const med = median(sortedAll.map((m) => m.price));
  const sane = sortedAll.filter(
    (m) => m.price <= lowest * 1.5 && (!med || m.price <= med * 1.4) && (!lowest || m.price >= lowest * 0.45)
  );
  const rawMalls = (sane.length ? sane : sortedAll.slice(0, 1)).slice(0, 15);
  return Promise.all(
    rawMalls.map(async (mall) => {
      const slug = merchantSlugForName(mall.name);
      const isCoupang = /쿠팡|coupang/i.test(String(mall.name || ""));
      const isAliExpress = /알리|aliexpress/i.test(String(mall.name || ""));
      // ⚠ 제휴 수익 누수 차단(2026-12-08): 승인 여부와 상관없이 브리지를 실제 상품 URL로 풀어 직결합니다.
      const bridgeTarget = await resolveBridgeTarget(mall.url);
      const productUrl = bridgeTarget ? toMerchantProductUrl(bridgeTarget) : "";
      if (!productUrl) return mall;
      if (isAliExpress) {
        const aliUrl = toAliExpressUrl(productUrl);
        if (!aliUrl || aliUrl === productUrl) return { ...mall, url: productUrl, productUrl, affiliate: "direct" };
        return { ...mall, url: aliUrl, productUrl, affiliate: "aliexpress" };
      }
      if (isCoupang) {
        const coupangUrl = toCoupangUrl(productUrl);
        if (!coupangUrl || coupangUrl === productUrl) return { ...mall, url: productUrl, productUrl, affiliate: "direct" };
        return { ...mall, url: coupangUrl, productUrl, affiliate: "coupang" };
      }
      if (!slug) return { ...mall, url: productUrl, productUrl, affiliate: "direct" };
      const affiliateUrl = toAffiliateUrl(mall.name, productUrl);
      if (!affiliateUrl || affiliateUrl === productUrl) return { ...mall, url: productUrl, productUrl, affiliate: "direct" };
      // 애드픽 대상 몰은 /go 리다이렉트를 거칩니다(클릭 시점에 커미션 링크 생성).
      return { ...mall, url: affiliateUrl, productUrl, affiliate: affiliateUrl.startsWith("/go?") ? "adpick" : "linkprice" };
    })
  );
}

function sendDetail(res, payload, state) {
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=1800");
  res.setHeader("x-kd-detail", state);
  return res.status(200).json(payload);
}

export default async function handler(req, res) {
  harden(res);
  if (!methodAllowed(req, res, ["GET"])) return;

  const sku = String(req.query?.sku || "").replace(/[^0-9]/g, "").slice(0, 12);
  if (!sku) return res.status(400).json({ ok: false, error: "missing_sku", malls: [] });

  const debug = ["1", "true", "yes"].includes(String(req.query?.debug || "").toLowerCase());
  const waitUntil = typeof req.waitUntil === "function" ? req.waitUntil : null;
  const attempts = [];

  try {
    // 1) 최근 성공 캐시(25분) — 업스트림을 부르지 않고 즉시 응답합니다.
    const cached = await detailCacheRead(sku);
    if (cached && cached.ageMs < DETAIL_FRESH_MS) {
      const out = { ...cached.payload, cached: true, ageSec: Math.round(cached.ageMs / 1000) };
      if (debug) out.attempts = [];
      return sendDetail(res, out, "HIT");
    }

    // 2) 업스트림 조회(5.5초 + 1회 재시도 + 보조 도메인, 404면 상품번호→카탈로그 ID 해석 후 재조회)
    const meta = {};
    const html = await fetchCatalog(sku, attempts, meta);
    if (html) {
      const catalogSku = meta.catalogSku || sku;
      const description = descriptionOf(html);
      const names = parseOfferNames(html);
      const sortedAll = parseOffers(html, names);
      const malls = await buildMalls(sortedAll);
      const ld = ldProduct(html);
      const catalogName = ld && ld.name ? String(ld.name).replace(/\s+/g, " ").trim().slice(0, 140) : "";
      const payload = {
        ok: true,
        sku,
        name: catalogName,
        description,
        malls,
        offerCount: sortedAll.length,
        // 목록 카드와 같은 기준(배송비 제외 판매처 최저가)을 내려줘 화면 숫자가 서로 다른 재료로 계산되지 않게 합니다.
        lowest: sortedAll.length ? sortedAll[0].price : 0,
        updatedAt: new Date().toISOString(),
        sourceUrl: `https://price.enuri.com/catalog/${catalogSku}`
      };
      // 요청이 상품번호(레고 세트번호 등)였고 카탈로그 ID 로 해석해서 받은 경우에만 표기합니다.
      if (catalogSku !== sku) payload.catalogSku = catalogSku;
      if (malls.length) await detailCacheWrite(sku, payload, waitUntil);
      const out = { ...payload, cached: false };
      if (debug) out.attempts = attempts;
      return sendDetail(res, out, "MISS");
    }

    // 3) 업스트림 실패 — 직전 성공 응답(최대 6시간)이 있으면 그대로 보여 줍니다.
    if (cached) {
      const out = { ...cached.payload, cached: true, stale: true, ageSec: Math.round(cached.ageMs / 1000) };
      if (debug) out.attempts = attempts;
      return sendDetail(res, out, "STALE");
    }

    // 4) 캐시도 없으면 200 + degraded — 프론트가 '대표 판매처 1곳'으로 부드럽게 내려갑니다.
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("x-kd-degraded", "1");
    res.setHeader("x-kd-detail", "MISS");
    return res.status(200).json({
      ok: false,
      degraded: true,
      sku,
      error: "upstream_unavailable",
      malls: [],
      attempts: debug ? attempts : undefined
    });
  } catch (err) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("x-kd-degraded", "1");
    return res.status(200).json({
      ok: false,
      degraded: true,
      sku,
      error: publicError(err),
      malls: []
    });
  }
}
