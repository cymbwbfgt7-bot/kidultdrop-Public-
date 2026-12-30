// 중고 3사(당근마켓 · 중고나라 · 번개장터) 실시간 검색 결과를 하나의 형태로 정규화합니다.
// - 당근마켓: 공개 검색 HTML 의 schema.org ItemList(JSON-LD)
// - 중고나라: 공개 검색 HTML 의 상품 카드
// - 번개장터: 공개 검색 JSON API (api.bunjang.co.kr/api/search/v8/pw/product/specs/keyword)
// 특정 플랫폼이 응답하지 않으면 가짜 데이터를 만들지 않고 platforms 상태로 정직하게 알립니다.
import { harden, methodAllowed, cleanText, publicError } from "./_security.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// 중고 매물은 올라오고 내려가는 속도가 빨라, 엣지 신선도 90초 + 그 뒤 8분은 옛 응답을 즉시 주면서 갱신합니다.
const USED_CC = "public, s-maxage=90, stale-while-revalidate=480";

function isBaitPrice(p) {
  const n = Number(p) || 0;
  if (n < 3000 || n > 50000000) return true;
  const s = String(Math.round(n));
  if (/^(\d)\1+$/.test(s)) return true;
  return ["1234", "12345", "123456", "9999", "99999", "999999", "9999999", "99999999"].includes(s);
}

function isKnockoff(title) {
  const t = String(title || "");
  if (/레핀|가품|비정품|짝퉁|중국\s*레고|중국산\s*레고|레고\s*호환|호환\s*레고|호환\s*블[록럭]|블[록럭]\s*호환|호환\s*미피|미피\s*호환|호환\s*피규어|호환품|카피\s*제품/.test(t)) return true;
  if (/호환|커스텀|자체\s*제작|자체제작/.test(t) && /레고|블[록럭]|미피|피규어|건담|프라모델|프라\b/.test(t)) return true;
  return false;
}

// ── 검색어 관련성 (2026-12-12 QA 버그 8) ─────────────────────────────────
// '사파이어 290' 검색에 번개장터의 '에어맥스4 파이어레드 290사이즈'(신발)가 섞여 카드의 번개장터
// 링크가 등산화로 갔습니다. 3자리 숫자(신발·의류 사이즈)만으로는 같은 상품이라 볼 수 없으므로,
// 검색어의 '글자 낱말'이 제목에 있을 때만 남기고, 검색어가 숫자뿐일 때만 4자리 이상 숫자로 맞춥니다.
const USED_QUERY_STOP = new Set(
  "레고 피규어 인형 카드 게임 중고 팝니다 판매 구매 정품 세트 상품 제품 삽니다 나눔 교환 무료배송 당일 택포 포함 미개봉 한정판".split(" ")
);
function usedQueryTokens(q) {
  const out = [];
  for (const raw of String(q || "").toLowerCase().split(/[\s\-_/+,·|()\[\]]+/)) {
    const t = raw.replace(/[^0-9a-z가-힣]/g, "");
    if (t.length >= 2 && !USED_QUERY_STOP.has(t)) out.push(t);
  }
  return out;
}
function usedRelevant(title, base, q) {
  const t = String(title || "").toLowerCase();
  if (!t) return false;
  // '사파이어 290'의 ‘사파이어’는 색상명으로도 쓰입니다(나이키 … 사파이어 295mm).
  // 신발·의류 매물은 그것을 찾는 검색어가 아닐 때 시세에서 뻐니다(2026-12-12 QA 버그 8).
  const SHOE_APPAREL = /나이키|아디다스|살로몬|뉴발란스|컨버스|호카|아식스|조던|운동화|스니커즈|등산화|트래킹화|부츠|슬리퍼|샌들|크록스|\d{2,3}\s*mm|사이즈/i;
  if (SHOE_APPAREL.test(t) && !SHOE_APPAREL.test(String(q || ""))) return false;
  const flat = t.replace(/[\s\-_/+,·|()\[\]]+/g, "");
  let strong = 0;
  let numeric = 0;
  for (const tok of base || []) {
    if (/^\d+$/.test(tok)) {
      if (tok.length < 4) continue; // 290·570 같은 3자리는 사이즈·번호와 겹쳐 증거로 쓰지 않습니다.
      numeric++;
      if (new RegExp("(^|[^0-9])" + tok + "([^0-9]|$)").test(t)) return true;
      continue;
    }
    strong++;
    if (flat.includes(tok)) return true;
  }
  // 판단할 낱말이 없는 검색어(예: '290')만 그대로 통과시킵니다.
  return strong === 0 && numeric === 0;
}

// 2026-12-12 QA(항목 9·10): 구매글·사기 신고글은 판매 매물이 아니므로 API 응답에서도 뺍니다.
// (index.html 의 isWantedPost·isScamPost 와 같은 규칙 — 한쪽만 고치면 화면과 API가 어긋납니다.)
const WANTED_POST_RE = /구매\s*(?:합니다|해요|원해요|원함|희망|구함|글|함)|삽니다|삽니당|삼니다|구합니다|구해요|구함|매입|[([{]\s*(?:구매|매입|삽니다|삼니다)\s*[)\]}]|구매\s*[:：]|구매\s*(?:원|희망)/;
const SCAM_POST_RE = /사기\s*꾼|사기(?:입니다|네요|당했|당함|피해|글|신고|주의|조심)|피해\s*(?:자|사례|입|당|봤|주의)|먹튀|신고합니다|거래\s*주의|판매자\s*주의/;
function isWantedOrScam(title) {
  const t = String(title || "");
  return WANTED_POST_RE.test(t) || SCAM_POST_RE.test(t);
}

function isUsedNoise(title) {
  const t = String(title || "");
  return /케이스|커버|파우치|키링|키홀더|스트랩|보호필름|필름|실리콘|철가루|한쪽|왼쪽\s*유닛|오른쪽\s*유닛|빈박스|공박스|박스만|박스\s*단품|설명서|본체만|충전\s*본체|충전기만|부품용|부품\s*용|고장|불량|먹통|액정만|보드만|잔여|잔량|미개봉\s*박스|정품박스|케이블|젠더|어댑터|거치대|스탠드만|리모컨|사용감|낱개|단품\s*선택|쿨러|방열판|백플레이트|브라켓|지지대|수직\s*마운트|그래픽\s*카드\s*팬|글카\s*팬|전용\s*액자|액자|쿨링\s*팬|화면\s*(?:이|가)?\s*(?:안|불)\s*(?:나|켜|들|옴|오)|화면\s*깨|액정\s*깨|액정\s*나가|파손|깨짐|깨진|박살|작동\s*(?:안|불)|전원\s*(?:안|불)|부팅\s*(?:안|불)|수리\s*(?:필요|해서|한|된)|미작동|침수|물\s*먹|도색|망가|고장품|하자\s*있|부품\s*판매|보드\s*만|기판\s*만|치마|스커트|벨트|가디건|니트|블라우스|셔츠|맨투맨|후드\s*티|청바지|바지|자켓|재킷|패딩|(?:^|[^가-힣])코트|운동화|스니커즈|구두|부츠|샌들|슬리퍼|크로스백|토트백|숄더백|지갑|목걸이|귀걸이|팔찌|안경|선글라스|비니|목도리|스카프|장갑|양말|원피스\s*(?:드레스|미니|롱)/.test(t);
}

function clean(s) {
  let t = String(s == null ? "" : s);
  if (t.indexOf("<") >= 0) t = t.replace(/<[^>]*>/g, " ");
  if (t.indexOf("&") >= 0) {
    t = t
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&nbsp;/g, " ");
  }
  return t.replace(/\s+/g, " ").trim();
}

async function fetchText(url, headers, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 2500);
  try {
    const r = await fetch(url, {
      headers: Object.assign(
        { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
        headers || {}
      ),
      redirect: "follow",
      signal: ctrl.signal
    });
    if (!r.ok) throw new Error(`upstream_${r.status}`);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}

/* ── 당근마켓 ────────────────────────────────────────────────────────────────
 * 2026-12-07 원인:
 *  1) 당근이 검색 주소를 /kr/buy-sell/s/?search= → /kr/search/buy-sell/?q= 로 바꿨습니다.
 *     옛 주소는 301 로 넘겨 주는데 그 왕복이 한 번 더 붙어 예산을 갉아먹었습니다.
 *  2) 새 검색 페이지는 서버 렌더(schema.org ItemList JSON-LD)에 4.3~5.0초가 걸립니다.
 *     (x-envoy-upstream-service-time ≈ 4.3초 — 어느 지역에서 부르든 비슷한 고정 비용)
 *     4초 예산으로는 항상 끊겨 'upstream_error', 4.5초 폴백 예산도 늘 아슬아슬했습니다.
 *  그래서 "그 자리에서 기다려 받는" 대신 "마지막 정상 결과를 들고 있다가 뒤에서 갱신"으로 바꿉니다.
 *   - 마지막 정상 결과(last-good)는 엣지 캐시(Cloudflare Cache API)/인메모리에 6시간 보관
 *   - 3분이 지나면 응답을 막지 않고(이미 보여 줄 결과가 있으면) 뒤에서 갱신
 *   - 처음 보는 검색어만 최대 3.8초 기다리고, 그 뒤에는 응답을 보낸 뒤 이어서 받아 채웁니다
 *   - 수집에 실패해도 마지막 정상 결과를 지우지 않습니다(0건으로 증발 금지)
 */
const DAANGN_SEARCH_URL = (q) => `https://www.daangn.com/kr/search/buy-sell/?q=${encodeURIComponent(q)}`;
const DAANGN_FETCH_MS = 7500; // 수집 예산 — 서버 렌더 4.3~5.0초 + 여유
// 사용자 응답을 붙잡아 둘 수 있는 시간. 4.6초일 때는 당근 서버 렌더(4.3~5.0초)가 늘 살짝 늦어
// '당근 0건(collecting)'으로 돌려주는 일이 많았다(중고 탭 4.5초 멈춤 + 당근 빈 목록).
// 5.6초로 늘려 대부분의 냉간 첫 검색도 당근을 채워서 돌려줍니다(인기 검색어 30종은 스냅샷으로 즉시).
const DAANGN_WAIT_MS = 5600;
const DG_SERVE_MS = 6 * 60 * 60 * 1000; // 마지막 정상 결과 보관(서빙) 6시간
const DG_REFRESH_MS = 3 * 60 * 1000; // 3분 지나면 뒤에서 갱신
const DG_EMPTY_RETRY_MS = 60 * 1000; // 실패가 거푸지면 1분은 쉬어 갑니다(상류 부담 방지)
const DAANGN_RETRY_WAIT_MS = 8200; // 첫 시도가 짧게 빗나간 뒤 다시 잡을 때의 예산

/* ── fast=1 (0.3초 선노출) ───────────────────────────────────────────────────
 * 처음 보는 검색어는 당근 서버 렌더(4.3~5.0초)를 기다려야 해서 중고 탭이 그만큼 멈춥니다.
 * fast=1 은 그 기다림을 없애고, 중고나라·번개장터(0.3~0.6초)와 이미 받아 둔 당근(last-good)만
 * 곧바로 돌려준 뒤 당근 수집은 응답 뒤(waitUntil)로 넘깁니다. 프런트는 3초 뒤 일반
 * /api/used 로 한 번 더 불러 당근만 합류시키면 됩니다(그때는 당근이 last-good 에 있어 즉시).
 */
const FAST_JOBS_MS = 1200; // fast=1 에서 중고나라·번개장터를 기다려 주는 상한(보통 0.3~0.6초)
const FAST_DAANGN_FRESH_MS = 60 * 1000; // 1분 안에 받은 당근이면 fast=1 에서도 갱신을 걸지 않습니다.

// 페이지 전체(400KB)를 정규식으로 훑지 않고 'application/ld+json' 위치를 indexOf 로 찾아
// 스크립트 본문만 잘라서 돌려줍니다(예전 matchAll 과 결과 동일).
function forEachLdJson(html, fn) {
  const s = String(html || "");
  let at = s.indexOf("application/ld+json");
  while (at >= 0) {
    const open = s.lastIndexOf("<script", at);
    const tagEnd = open >= 0 && open > s.lastIndexOf(">", at) ? s.indexOf(">", at) : -1;
    const close = tagEnd > 0 ? s.indexOf("</script", tagEnd) : -1;
    if (tagEnd > 0 && close > tagEnd) {
      fn(s.slice(tagEnd + 1, close));
      at = s.indexOf("application/ld+json", close);
      continue;
    }
    at = s.indexOf("application/ld+json", at + 1);
  }
}

function parseDaangnHtml(html) {
  const items = [];
  const seen = new Set();
  forEachLdJson(html, (body) => {
    let data;
    try { data = JSON.parse(body); } catch (e) { return; }
    const list = Array.isArray(data && data.itemListElement) ? data.itemListElement : [];
    for (const entry of list) {
      const it = (entry && entry.item) || {};
      const price = Number((it.offers && it.offers.price) || 0);
      const title = clean(it.name);
      if (!title || !price || price < 1000) continue;
      const link = String(it.url || "");
      if (!link.includes("daangn.com")) continue;
      const id = "dd-" + (link.split("/").filter(Boolean).pop() || "").replace(/[?#].*$/, "");
      if (seen.has(id)) continue;
      seen.add(id);
      items.push({
        id,
        platform: "daangn",
        title,
        price,
        thumb: String(it.image || ""),
        region: "",
        status: "중고",
        url: link
      });
    }
  });
  return items;
}

async function fromDaangn(q, timeoutMs) {
  const html = await fetchText(DAANGN_SEARCH_URL(q), null, timeoutMs || DAANGN_FETCH_MS);
  return { platform: "daangn", items: parseDaangnHtml(html), via: "direct" };
}

// Cloudflare Workers(키덜트드롭 Pages)에서는 daangn.com 이 IP 차단되어 당근 결과가 늘 0건입니다.
// 기존 Vercel 배포(kidultdrop-kr.vercel.app)는 당근이 정상 수집되므로, Workers 환경에서는
// 같은 검색어의 당근 결과를 Vercel API에서 받아옵니다. (Vercel 자신은 이 경로를 타지 않아 재귀 호출이 없습니다.)
const DAANGN_FALLBACK_BASE = "https://kidultdrop-kr-lake.vercel.app/api/used";
const DAANGN_FALLBACK_MS = 8000;
const DAANGN_ONLY_WAIT_MS = 6800; // Vercel 의 당근 전용 수집이 스스로 기다리는 시간(폴백 예산 안쪽)

function isCloudflareRuntime(req) {
  const h = (req && req.headers) || {};
  return !!(h["cf-ray"] || h["cf-connecting-ip"] || h["CF-Ray"] || h["CF-Connecting-IP"]);
}

/* ── Vercel 당근 폴백 보호 가드 (2026-12-30) ──────────────────────────────────
 * Vercel Fast Origin Transfer 한도(9.58/10GB)를 갉아먹는 크롤러·스팸 검색어가
 * 당근 Vercel 폴백(fromDaangnViaVercel)을 부르지 않게 막습니다.
 *  - 명백한 봇·자동화 UA(검색 크롤러/스크립트) → 폴백 호출 0 (last-good·중고나라·번개장터만)
 *  - 비정상 검색어(1자 이하·50자 초과·URL·특수문자 스팸) → 폴백 호출 0
 *  - 정상 방문자(브라우저 UA + 정상 검색어) → 기존과 똑같이 폴백 사용
 */
const FALLBACK_BOT_UA_RE =
  /(googlebot|bingbot|gptbot|oai-searchbot|chatgpt-user|claudebot|claude-web|claude-searchbot|claude-user|anthropic-ai|perplexitybot|bytespider|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|yandexbot|duckduckbot|baiduspider|yeti|applebot|amazonbot|facebookexternalhit|twitterbot|slackbot|discordbot|telegrambot|whatsapp|curl\/|wget\/|python|scrapy|go-http-client|java\/|okhttp|node-fetch|axios|undici|headlesschrome|phantomjs|puppeteer|playwright|lighthouse|pagespeed|gtmetrix|pingdom|uptime|statuscake|monitor)/i;
function isFallbackBotUa(ua) {
  const s = String(ua || "").trim();
  if (!s) return true; // UA 없는 호출은 자동화·크롤러로 봅니다
  return FALLBACK_BOT_UA_RE.test(s);
}
const FALLBACK_BAD_Q_RE = /(https?:\/\/|www\.|\.com\b|\.kr\b|[<>{}[\]\\|^~`$])/i;
function isAbnormalUsedQuery(q) {
  const s = String(q || "").trim();
  if (s.length < 2 || s.length > 50) return true;
  if (FALLBACK_BAD_Q_RE.test(s)) return true;
  const weird = (s.match(/[^0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ\s]/g) || []).length;
  if (weird >= 8 || weird > s.length * 0.5) return true;
  return false;
}

async function fromDaangnViaVercel(q, timeoutMs) {
  // only=daangn&warm=1: Vercel 핸들러가 다른 두 플랫폼은 건너뛰고 당근만 (기다려서) 채워 돌려줍니다.
  const text = await fetchText(
    `${DAANGN_FALLBACK_BASE}?q=${encodeURIComponent(q)}&only=daangn&warm=1`,
    { Accept: "application/json" },
    timeoutMs || DAANGN_FALLBACK_MS
  );
  const data = JSON.parse(text);
  const rows = data && Array.isArray(data.items) ? data.items : [];
  const seen = new Set();
  const items = [];
  for (const x of rows) {
    if (!x || x.platform !== "daangn") continue;
    const title = clean(x.title);
    const price = Number(x.price) || 0;
    const url = String(x.url || "");
    if (!title || !price || !/^https?:/i.test(url)) continue;
    const id = String(x.id || "dd-" + (url.split("/").filter(Boolean).pop() || ""));
    if (seen.has(id)) continue;
    seen.add(id);
    items.push({
      id,
      platform: "daangn",
      title,
      price,
      thumb: String(x.thumb || x.image || ""),
      region: clean(x.region),
      status: "중고",
      url
    });
  }
  return { platform: "daangn", items, via: "vercel" };
}

/* ── 당근 last-good 저장소 ───────────────────────────────────────────────────
 * 응답을 기다리지 않고도 당근 매물이 사라지지 않도록, 성공한 수집 결과만 따로 보관합니다.
 *  - isolate 메모리(DG): 즉시 조회
 *  - 엣지 캐시(Cache API): isolate 가 새로 뜨거나 다른 colo 로 가도 살아남음(6시간)
 *  - 0건 응답은 저장하지 않습니다(일시 장애로 매물이 증발하는 걸 막기 위해).
 */
const DG = new Map();
const DG_INFLIGHT = new Map();

function dgCacheUrl(q) {
  return "https://kidultdrop.com/__kd_daangn?q=" + encodeURIComponent(q);
}

async function dgGet(q) {
  const hit = DG.get(q);
  if (hit && Array.isArray(hit.items) && Date.now() - hit.at < DG_SERVE_MS) return hit;
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const r = await caches.default.match(new Request(dgCacheUrl(q)));
      if (r) {
        const d = await r.json();
        if (d && Array.isArray(d.items) && d.items.length) {
          const rec = { items: d.items, at: Number(d.at) || 0, checkedAt: 0 };
          DG.set(q, rec);
          return rec;
        }
      }
    }
  } catch (e) { /* 캐시 조회 실패는 무시하고 새로 받습니다. */ }
  return hit && Array.isArray(hit.items) ? hit : null;
}

async function dgPut(q, items) {
  if (!items || !items.length) return;
  const rec = { items, at: Date.now(), checkedAt: Date.now() };
  DG.set(q, rec);
  if (DG.size > 300) {
    // 가장 오래된 항목부터 정리합니다.
    const oldest = [...DG.entries()].sort((a, b) => a[1].at - b[1].at)[0];
    if (oldest) DG.delete(oldest[0]);
  }
  try {
    if (typeof caches !== "undefined" && caches.default) {
      await caches.default.put(
        new Request(dgCacheUrl(q)),
        new Response(JSON.stringify({ items, at: rec.at }), {
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "public, max-age=" + Math.floor(DG_SERVE_MS / 1000)
          }
        })
      );
    }
  } catch (e) { /* 저장 실패는 서비스에 영향 없음 */ }
}

function dgMarkEmpty(q) {
  const prev = DG.get(q);
  DG.set(q, { items: (prev && prev.items) || [], at: (prev && prev.at) || 0, checkedAt: Date.now() });
}

// 연속 실패 횟수 — 첫 시도는 5.6초, 바로 다음 시도는 7.6초까지 기다립니다.
// (그 다음부터는 1분 쉬어 상류를 두들기지 않습니다.)
const DG_MISS = new Map();
function dgMissInfo(q) {
  const r = DG_MISS.get(q);
  if (!r || Date.now() - r.at > 10 * 60 * 1000) return { n: 0, at: 0 };
  return r;
}
function dgMiss(q) {
  const r = dgMissInfo(q);
  DG_MISS.set(q, { n: r.n + 1, at: Date.now() });
}
function dgMissClear(q) {
  DG_MISS.delete(q);
}

// 동시에 여러 요청이 와도 당근은 한 번만 부릅니다. (응답을 기다리지 않는 요청이 만든
// 이 promise 를, 뒤이은 waitUntil 갱신 요청이 이어받아 끝까지 완료합니다.)
function dgRefresh(q, mode, warm, noVercelFallback) {
  const running = DG_INFLIGHT.get(q);
  if (running) return running;
  const task = (async () => {
    const attempts = [];
    if (mode === "cf") {
      // Workers 는 당근 IP 차단 가능성이 있어 Vercel 을 주 경로로 두고, 직접 조회는 병행 시도만 합니다.
      // 2026-12-18: 워머(warm=1)는 Vercel only=daangn 폴백을 부르지 않습니다(오리진 전송 차단).
      // 2026-12-30: 봇 UA·비정상 검색어(noVercelFallback)도 Vercel 폴백을 부르지 않습니다.
      attempts.push(fromDaangn(q, DAANGN_FETCH_MS).catch((e) => ({ platform: "daangn", items: [], via: "direct", error: publicError(e) })));
      if (!warm && !noVercelFallback) {
        attempts.push(fromDaangnViaVercel(q, DAANGN_FALLBACK_MS).catch((e) => ({ platform: "daangn", items: [], via: "vercel", error: publicError(e) })));
      }
    } else {
      attempts.push(fromDaangn(q, DAANGN_FETCH_MS).catch((e) => ({ platform: "daangn", items: [], via: "direct", error: publicError(e) })));
    }
    // 먼저 '채워진' 결과가 오는 쪽을 씁니다. 둘 다 비면 마지막 결과(오류 포함)를 돌려줍니다.
    const out = await firstFilled(attempts);
    if (out && Array.isArray(out.items) && out.items.length) await dgPut(q, out.items);
    else dgMarkEmpty(q);
    return out || { platform: "daangn", items: [], via: "none", error: "empty" };
  })().finally(() => {
    DG_INFLIGHT.delete(q);
  });
  DG_INFLIGHT.set(q, task);
  task.catch(() => {});
  return task;
}

function firstFilled(promises) {
  return new Promise((resolve) => {
    let pending = promises.length;
    let last = null;
    if (!pending) return resolve(null);
    for (const p of promises) {
      p.then((r) => {
        if (r && Array.isArray(r.items) && r.items.length) return resolve(r);
        last = r || last;
        if (--pending === 0) resolve(last);
      }).catch((e) => {
        last = last || { platform: "daangn", items: [], error: publicError(e) };
        if (--pending === 0) resolve(last);
      });
    }
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// 다른 isolate(같은 콜로)가 돌리고 있는 당근 수집 결과를 기다립니다.
// fast=1 이 응답을 보낸 뒤 백그라운드로 dgRefresh 를 돌리고 있으면, 그 결과가 dgPut(엣지 캐시)으로
// 들어오는 순간 바로 집어 옵니다 — 이 요청이 같은 검색어로 당근을 한 번 더 부르지 않게.
// 저장 시각(at)이 이 요청이 시작된 뒤인 것만 '새 결과'로 봅니다(옛 last-good 재사용 방지).
async function waitSharedDaangn(q, since, deadlineMs) {
  const end = Date.now() + Math.max(0, deadlineMs);
  while (Date.now() < end) {
    await sleep(350);
    const rec = await dgGet(q);
    if (rec && Array.isArray(rec.items) && rec.items.length && Number(rec.at) >= since) {
      return { items: rec.items, via: "shared" };
    }
  }
  return null;
}

// 잡 결과(중고나라·번개장터)와 당근 항목을 하나의 응답 형태로 묶습니다.
//  settled : jobs 와 같은 순서. {status:"fulfilled", value} | {status:"rejected", reason} | undefined(아직 수집 중)
function composePayload(opts) {
  const keys = opts.keys || [];
  const settled = opts.settled || [];
  const daangnItems = Array.isArray(opts.daangnItems) ? opts.daangnItems : [];

  const items = [];
  const platforms = {};
  keys.forEach((key, i) => {
    const r = settled[i];
    if (r && r.status === "fulfilled" && r.value && Array.isArray(r.value.items)) {
      items.push(...r.value.items);
      platforms[key] = { ok: true, count: r.value.items.length };
    } else if (r) {
      const err = r.status === "rejected" ? String((r.reason && r.reason.message) || r.reason) : "empty";
      platforms[key] = { ok: false, count: 0, error: err === "empty" ? "empty" : publicError(r.reason) };
    } else {
      platforms[key] = { ok: false, count: 0, error: "pending" };
    }
  });

  // 같은 플랫폼 안에서는 낮은 가격순, 플랫폼 순서는 당근·중고나라·번개장터.
  const order = { daangn: 0, joongna: 1, bunjang: 2 };
  // 검색어와 무관한 매물(사이즈만 같은 신발·의류 등)은 시세 계산에서도 뻐니다.
  const qTokens = usedQueryTokens(opts.q);
  const isSane = (x) =>
    x && x.price >= 3000 && x.price <= 50000000 &&
    !isBaitPrice(x.price) && !isKnockoff(x.title) && !isUsedNoise(x.title) && !isWantedOrScam(x.title) &&
    usedRelevant(x.title, qTokens, opts.q);
  const sane = items.filter(isSane);
  const saneDg = daangnItems.filter(isSane);
  if (saneDg.length) {
    const seen = new Set(sane.map((x) => x.id));
    for (const x of saneDg) {
      if (seen.has(x.id)) continue;
      seen.add(x.id);
      sane.push(x);
    }
  }

  sane.sort((a, b) => (order[a.platform] - order[b.platform]) || (a.price - b.price));

  platforms.daangn = { ok: saneDg.length > 0, count: saneDg.length };
  if (opts.daangnVia) platforms.daangn.via = opts.daangnVia;
  if (opts.daangnWaitMs) platforms.daangn.waitMs = opts.daangnWaitMs;
  if (opts.daangnQueued) platforms.daangn.queued = true;
  if (!opts.hadDaangn && !saneDg.length) platforms.daangn.error = "collecting";
  for (const key of ["joongna", "bunjang"]) {
    if (platforms[key] && platforms[key].ok) platforms[key].count = sane.filter((x) => x.platform === key).length;
  }

  const payload = {
    ok: true,
    query: opts.q,
    count: sane.length,
    items: sane,
    platforms,
    fetchedAt: new Date().toISOString()
  };
  return { payload, saneDg };
}

async function fromJoongna(q) {
  const url = `https://web.joongna.com/search/${encodeURIComponent(q)}`;
  const html = await fetchText(url, null, 2500);
  const parts = html.split('href="/product/');
  const items = [];
  const seen = new Set();
  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i];
    const idm = chunk.match(/^(\d+)/);
    if (!idm) continue;
    const pid = idm[1];
    if (seen.has(pid)) continue;
    const imgM = chunk.match(/<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)"/i);
    const titleM = chunk.match(/<p class="typo-body-sm-medium-14[^"]*">([^<]+)<\/p>/i);
    const priceM = chunk.match(/typo-title-lg-semibold-18">([\d,]+)<\/span>/i);
    const title = clean(titleM ? titleM[1] : (imgM ? String(imgM[2]).replace(/\s*이미지$/, "") : ""));
    const price = Number((priceM ? priceM[1] : "").replace(/,/g, "")) || 0;
    if (!title || !price) continue;
    // 1원·"판매합니다" 같은 자리만 잡는 거래글은 시세를 왜곡하므로 제외합니다.
    if (price < 1000) continue;
    if (price < 3000 && /판매합니다|삽니다|교환|나눔/.test(title)) continue;
    seen.add(pid);
    const regionM = chunk.match(/(서울|경기|인천|부산|대구|광주|대전|울산|세종|강원|충북|충남|전북|전남|경북|경남|제주)\s?[가-힣]{1,6}(시|구|군|동)(?![가-힣-])/);
    // 등록 시각 — 중고나라 카드에 붙는 '16분 전 / 3일 전' 표기를 epoch(ms)로 바꿉니다.
    // (레이더 카드의 '2시간 전' 신선도 배지가 이 값을 씁니다. 없으면 0으로 두고 화면에서 표기하지 않습니다.)
    const relM = chunk.match(/>\s*(\d+)\s*(분|시간|일|주|개월)\s*전\s*</);
    let at = 0;
    if (relM) {
      const n = Number(relM[1]) || 0;
      const unit = relM[2];
      const mul = unit === "분" ? 60000 : unit === "시간" ? 3600000 : unit === "일" ? 86400000 : unit === "주" ? 604800000 : 2592000000;
      at = Date.now() - n * mul;
    }
    items.push({
      id: "jn-" + pid,
      platform: "joongna",
      title,
      price,
      thumb: imgM ? clean(imgM[1]).replace(/&amp;/g, "&") : "",
      region: regionM ? clean(regionM[0]) : "",
      status: "중고",
      at,
      url: `https://web.joongna.com/product/${pid}`
    });
  }
  return { platform: "joongna", items };
}

async function fromBunjang(q) {
  const url =
    "https://api.bunjang.co.kr/api/search/v8/pw/product/specs/keyword?q=" +
    encodeURIComponent(q) +
    "&sort=score";
  const text = await fetchText(url, {
    Accept: "application/json",
    Origin: "https://m.bunjang.co.kr",
    Referer: "https://m.bunjang.co.kr/"
  });
  const data = JSON.parse(text);
  const blocks =
    (data && data.data && data.data.searchSpec && data.data.searchSpec.uiBlockList) || [];
  const main = blocks.find((b) => b && b.blockType === "productList.grid.main");
  const rows = (main && main.searchResponse && main.searchResponse.data) || [];
  const items = [];
  for (const r of rows) {
    if (!r || r.ad || r.type === "AD") continue;
    const title = clean(r.name);
    const price = Number(r.price) || 0;
    if (!title || !price || price < 1000 || !r.pid) continue;
    // 번개장터는 목록 JSON 에 올린 시각(sort_date·update_time 등 초 단위)을 줍니다. 있으면 ms 로 맞춰 둡니다.
    const bt = Number(r.sort_date || r.update_time || r.updateTime || r.created_at || r.createdAt || 0) || 0;
    const at = bt > 0 ? (bt < 1e12 ? bt * 1000 : bt) : 0;
    items.push({
      id: "bj-" + r.pid,
      platform: "bunjang",
      title,
      price,
      thumb: String(r.productImage || "").replace("{res}", "500"),
      region: "",
      status: r.status === "SELLING" ? "판매중" : r.status === "SOLD_OUT" ? "판매완료" : "중고",
      at,
      url: `https://m.bunjang.co.kr/products/${r.pid}`
    });
  }
  return { platform: "bunjang", items };
}

// 90초 캐시 — 탭을 오가거나 같은 검색어를 다시 볼 때 0.1초대에 응답합니다.
// (인메모리 + Cloudflare Cache API 둘 다 사용)
const MEM = new Map();
const MEM_TTL = 90000; // 엣지 캐시(fresh 90초)와 같은 주기로 맞춥니다.
function memGet(q) {
  const hit = MEM.get(q);
  if (!hit) return null;
  if (Date.now() - hit.t > MEM_TTL) { MEM.delete(q); return null; }
  return hit.payload;
}
function memSet(q, payload) {
  if (MEM.size > 300) MEM.clear();
  MEM.set(q, { t: Date.now(), payload });
}
function cacheUrl(q) {
  return "https://kidultdrop.com/__kd_cache/used?q=" + encodeURIComponent(q);
}
async function edgeGet(q) {
  try {
    if (typeof caches === "undefined" || !caches.default) return null;
    const r = await caches.default.match(new Request(cacheUrl(q)));
    if (!r) return null;
    return await r.json();
  } catch (e) { return null; }
}
async function edgePut(q, payload) {
  try {
    if (typeof caches === "undefined" || !caches.default) return;
    await caches.default.put(
      new Request(cacheUrl(q)),
      new Response(JSON.stringify(payload), {
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, s-maxage=90, stale-while-revalidate=480" }
      })
    );
  } catch (e) {}
}

export default async function handler(req, res) {
  harden(res);
  if (!methodAllowed(req, res, ["GET"])) return;

  // Workers/Pages 런타임은 응답을 보낸 뒤에도 작업을 이어갈 수 있게 waitUntil 을 줍니다.
  // 당근 수집은 응답을 붙잡지 않고 뒤에서 끝까지 마무리해 다음 요청부터 채워진 결과를 쓰게 합니다.
  const waitUntil = typeof req.waitUntil === "function" ? req.waitUntil : null;
  const keepRunning = (task) => {
    const safe = Promise.resolve(task).catch(() => {});
    if (waitUntil) {
      try {
        waitUntil(safe);
        return;
      } catch (e) {
        /* waitUntil 미지원 런타임은 그냥 흘려 보냅니다. */
      }
    }
    safe.catch(() => {});
  };

  const q = cleanText(req.query && req.query.q, 60);
  if (!q) {
    return res.status(400).json({ ok: false, error: "missing_query", items: [], platforms: {} });
  }

  const useFallback = isCloudflareRuntime(req);
  const mode = useFallback ? "cf" : "direct";
  const only = String((req.query && req.query.only) || "").toLowerCase();
  // warm=1(캐시 워머)이면 Vercel 당근 폴백(only=daangn)을 부르지 않습니다.
  // 당근이 비면 래퍼(functions/api/[[path]].js)가 직전 스냅샷의 당근 매물을 합쳐 기존 목록을 유지합니다.
  const warmReq = ["1", "true", "yes", "on"].includes(String((req.query && req.query.warm) || "").toLowerCase());
  // fast=1: 당근을 기다리지 않고 0.3초 안에 먼저 보여 줍니다(0.3초 선노출).
  const wantFast = ["1", "true", "yes", "on"].includes(
    String((req.query && req.query.fast) || "").toLowerCase()
  );

  // Vercel 핸들러의 당근 전용 수집 경로 (Cloudflare 의 폴백이 부릅니다).
  // 다른 플랫폼은 건너뛰고, 뒤에서 돌지 않고 여기서 끝까지 받아 돌려줍니다.
  // 이 경로는 Vercel 에서만 쓰이므로, Cloudflare 헤더가 섞여 있어도 직접 수집을 씁니다(자기 호출 방지).
  const ua = String((req.headers && (req.headers["user-agent"] || req.headers["User-Agent"])) || "");
  const allowVercelFallback = !warmReq && !isFallbackBotUa(ua) && !isAbnormalUsedQuery(q);
  res.setHeader(
    "x-kd-dg-fallback",
    allowVercelFallback ? "allow" : warmReq ? "warm" : isFallbackBotUa(ua) ? "bot" : "query"
  );
  if (only === "daangn") {
    const startedAt = Date.now();
    const hit = await dgGet(q);
    const fresh = hit && hit.items && hit.items.length && Date.now() - hit.at < DG_REFRESH_MS;
    let out = fresh ? { items: hit.items, via: "last-good" } : null;
    if (!out) {
      // 같은 isolate 안에서는 fast=1 이 시작해 둔 수집 promise(DG_INFLIGHT)를 그대로 나눠 씁니다(중복 수집 없음).
      // 다른 isolate 가 모으고 있으면 그 결과가 엣지 캐시(dgPut)에 들어오는 즉시 waitSharedDaangn 이 집어 옵니다.
      out = await Promise.race([
        dgRefresh(q, "direct"),
        waitSharedDaangn(q, startedAt, DAANGN_ONLY_WAIT_MS)
      ]);
      if (!out || !out.items || !out.items.length) {
        out = hit && hit.items && hit.items.length ? { items: hit.items, via: "last-good" } : (out || { items: [], via: "none" });
      }
      if (out && Array.isArray(out.items) && out.items.length) dgMissClear(q);
      else dgMiss(q); // 당근에 정말 매물이 없는 검색어를 5초씩 거푸 부르지 않게(다음부터 1분 백오프)
    }
    const items = Array.isArray(out.items) ? out.items : [];
    // 당근만 담은 응답입니다. 이걸 /api/used?q= 캐시·스냅샷에 저장하면 다음 방문자에게
    // 중고나라·번개장터가 빠진 목록을 보여 주게 되므로, 래퍼가 저장하지 않도록 표시합니다.
    // 2026-12-18: 종전 no-store 라 워머의 30분 주기 호출마다 오리진(Fast Origin Transfer)을
    // 탔습니다. Vercel CDN 에서만 45분 캐시(그 뒤 1시간은 stale-while-revalidate)해 같은 검색어의
    // 반복 호출을 엣지에서 처리합니다. Cloudflare 래퍼의 캐시·스냅샷 저장 여부는 아래
    // x-kd-nocache 헤더로 그대로 막습니다.
    //
    // 2026-12-30 Fast Origin Transfer 9.58/10GB(96%) — 신선도 45분 → 3시간(10800), stale-while-
    // revalidate 1시간 → 6시간(21600)으로 늘려 같은 검색어의 당근 폴백 오리진 전송을 4배 줄입니다.
    // Cloudflare 쪽은 이 응답을 x-kd-nocache 로 자기 캐시에 넣지 않고, 당근 결과가 빈(0건) 응답도
    // 캐시하지 않으므로(위 fresh/back-off 로직) 결과가 사라지지 않습니다.
    res.setHeader("Cache-Control", "public, s-maxage=10800, stale-while-revalidate=21600");
    res.setHeader("x-kd-nocache", "1");
    return res.status(200).json({
      ok: true,
      query: q,
      count: items.length,
      items,
      platforms: { daangn: { ok: items.length > 0, count: items.length, via: out.via || "none" } },
      fetchedAt: new Date().toISOString()
    });
  }

  const cached = memGet(q) || (await edgeGet(q));
  if (cached) {
    if (!memGet(q)) memSet(q, cached);
    res.setHeader("Cache-Control", USED_CC);
    res.setHeader("x-kd-count", String(cached.count || (cached.items || []).length || 0));
    return res.status(200).json(cached);
  }

  const jobs = [
    { key: "joongna", run: () => fromJoongna(q) },
    { key: "bunjang", run: () => fromBunjang(q) }
  ];

  // ── fast=1: 처음 보는 검색어도 0.3초에 먼저 보여 줍니다 ─────────────────────
  // 당근(서버 렌더 4.3~5.0초)을 기다리지 않고, 중고나라·번개장터(0.3~0.6초)와 이미 받아 둔
  // 당근 last-good 만 즉시 돌려줍니다. 당근 수집은 응답을 보낸 뒤 이어서 진행되므로,
  // 프런트가 3초 뒤 일반 /api/used 로 다시 부르면 당근이 합류한 완성본을 받습니다.
  if (wantFast) {
    const fastStarted = Date.now();
    const dgHit = await dgGet(q);
    const fastDgItems = dgHit && Array.isArray(dgHit.items) ? dgHit.items.slice() : [];
    const dgAge = fastDgItems.length ? Date.now() - dgHit.at : Infinity;
    const miss = dgMissInfo(q);
    const dgBackOff = !fastDgItems.length && miss.n >= 2 && Date.now() - miss.at < DG_EMPTY_RETRY_MS;
    let daangnQueued = false;
    // 갱신은 응답을 막지 않고 뒤에서 시작합니다(waitUntil). 1분 안에 받아 둔 당근이면 건너뜁니다.
    if (dgAge >= FAST_DAANGN_FRESH_MS && !dgBackOff) {
      keepRunning(dgRefresh(q, mode, warmReq, !allowVercelFallback));
      daangnQueued = true;
    }

    const settled = new Array(jobs.length);
    const done = Promise.allSettled(
      jobs.map((j, i) =>
        Promise.resolve()
          .then(() => j.run())
          .then(
            (v) => {
              settled[i] = { status: "fulfilled", value: v };
              return v;
            },
            (e) => {
              settled[i] = { status: "rejected", reason: e };
              throw e;
            }
          )
      )
    );
    const timedOut = await Promise.race([done.then(() => false), sleep(FAST_JOBS_MS).then(() => true)]);
    if (timedOut) keepRunning(done); // 늦는 쪽은 응답 뒤에 마저 받아 둡니다(다음 요청부터 캐시로).

    const composed = composePayload({
      q,
      keys: jobs.map((j) => j.key),
      settled,
      daangnItems: fastDgItems,
      daangnVia: fastDgItems.length ? "last-good" : "",
      daangnQueued,
      hadDaangn: !!dgHit,
      daangnWaitMs: Date.now() - fastStarted
    });
    const fastPayload = composed.payload;
    const fastDegraded = composed.saneDg.length === 0;
    res.setHeader("x-kd-fast", "1");
    res.setHeader("x-kd-count", String(fastPayload.count));
    res.setHeader("x-kd-daangn", String(composed.saneDg.length));
    if (!fastDegraded) {
      memSet(q, fastPayload);
      await edgePut(q, fastPayload);
      res.setHeader("Cache-Control", USED_CC);
      res.setHeader("x-kd-source", "used-fast");
    } else {
      // 당근이 아직 비어 있으므로 이 응답은 불완전합니다 — 90초~8분 캐시에 굳지 않게 저장하지 않습니다.
      res.setHeader("x-kd-degraded", "1");
      res.setHeader("x-kd-fresh", "0");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("x-kd-source", "used-fast-collecting");
    }
    return res.status(200).json(fastPayload);
  }

  // 당근을 기다리는 동안 나머지 두 곳도 동시에 받아 둡니다(냉간 응답 시간 단축).
  const jobsPromise = Promise.allSettled(jobs.map((j) => j.run()));

  // 당근: 마지막 정상 결과를 먼저 쓰고, 오래됐으면 뒤에서 갱신합니다.
  const dgHit = await dgGet(q);
  let daangnItems = dgHit && Array.isArray(dgHit.items) ? dgHit.items.slice() : [];
  let daangnVia = daangnItems.length ? "last-good" : "";
  const dgFresh = dgHit && daangnItems.length && Date.now() - dgHit.at < DG_REFRESH_MS;
  const miss = dgMissInfo(q);
  // 실패가 거푸지면 1분은 다시 부르지 않습니다(이미 보여 줄 결과가 없을 때만).
  const dgBackOff = !daangnItems.length && miss.n >= 2 && Date.now() - miss.at < DG_EMPTY_RETRY_MS;
  let daangnWaitMs = 0;

  if (!dgFresh && !dgBackOff) {
    const task = dgRefresh(q, mode, warmReq, !allowVercelFallback);
    if (daangnItems.length) {
      // 보여 줄 결과가 이미 있으므로 기다리지 않습니다. 갱신은 응답을 보낸 뒤에도 이어서 진행합니다.
      keepRunning(task);
    } else if (miss.n >= 1) {
      // 이 검색어로 이미 한 번 기다려 봤습니다(10분 안). 또 5.6초를 붙잡으면 중고 탭이 계속 멈추므로,
      // 지금 있는 결과로 곧바로 응답하고 당근 수집은 뒤에서 마저 합니다. 채워지면 다음 요청부터 완성본입니다.
      keepRunning(task);
    } else {
      // 처음 보는 검색어만 5.6초까지 기다립니다(당근 서버 렌더 4.3~5.0초를 거의 다 덮습니다).
      const waitMs = DAANGN_WAIT_MS;
      const started = Date.now();
      const got = await Promise.race([task, sleep(waitMs).then(() => null)]);
      daangnWaitMs = Date.now() - started;
      if (!got) keepRunning(task); // 응답 뒤에도 수집이 끝까지 진행되어 다음 요청이 채워진 결과를 받습니다.
      task.catch(() => {});
      if (got && Array.isArray(got.items) && got.items.length) {
        daangnItems = got.items;
        daangnVia = got.via || "fresh";
        dgMissClear(q);
      } else {
        dgMiss(q);
      }
    }
  }

  const settled = await jobsPromise;

  const composed = composePayload({
    q,
    keys: jobs.map((j) => j.key),
    settled,
    daangnItems,
    daangnVia,
    daangnWaitMs,
    hadDaangn: !!dgHit
  });
  const payload = composed.payload;
  const saneDg = composed.saneDg;

  // 당근이 비어 있으면 이 응답은 '불완전'합니다. 90초~8분 캐시에 넣어 두면 그동안 계속 0건으로
  // 보이므로(당근 0건이 오래 굳는 문제) 엣지 캐시·스냅샷에 **절대 저장하지 않고** x-kd-degraded 로
  // 표시합니다. 래퍼(functions/api/[[path]].js)가 이 표시를 보고 캐시 저장을 건너뜁니다.
  const degraded = saneDg.length === 0;
  res.setHeader("x-kd-count", String(payload.count));
  res.setHeader("x-kd-daangn", String(saneDg.length));
  if (!degraded) {
    memSet(q, payload);
    await edgePut(q, payload);
    res.setHeader("Cache-Control", USED_CC);
    res.setHeader("x-kd-source", "used-live");
  } else {
    res.setHeader("x-kd-degraded", "1");
    res.setHeader("x-kd-fresh", "0");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("x-kd-source", "used-collecting");
  }
  return res.status(200).json(payload);
}
