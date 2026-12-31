// Cloudflare Pages Function — /api/* 를 이 런타임에서 직접 실행합니다.
//
// 2026-12-07: Vercel 배포가 빌드 한도(rate limit)에 걸려 최신 API가 라이브에 반영되지 않아,
// Vercel 프록시를 걷어내고 api/*.js 핸들러(Vercel 스타일 req/res)를 Pages Functions에서 바로 돌립니다.
// (functions/api/kakao-callback.js 처럼 더 구체적인 경로가 있으면 그쪽이 우선)
//
// 2026-12-07 (2차, 응답 속도): 엣지 캐시를 "만료되면 다시 계산"에서 "만료돼도 일단 즉시 주고 뒤에서 갱신"
// (stale-while-revalidate)으로 바꿨습니다. 냉간(첫 검색)만 업스트림을 기다리고, 이후 같은 검색은
// 갱신 직후가 아니어도 0.05~0.1초에 응답합니다.
//
// 2026-12-07 (3차, 사전 스냅샷): 카테고리(대분류·중분류·소분류) 검색어는 미리 수집해 둔 완성 JSON
// (D1 site_snapshots)으로 0.05~0.1초에 돌려줍니다. 사용자가 직접 타이핑한 처음 보는 검색어만 실시간
// 크롤링을 타고, 그 결과도 스냅샷에 저장되어 다음 방문부터는 즉시 뜹니다.
//   · 순서: 엣지 캐시(fresh) → D1 스냅샷 → 실시간 크롤링(그리고 그 결과를 D1+엣지에 저장)
//   · 워머(kidultdrop-cache-warmer)는 ?warm=1 로 캐시·스냅샷을 건너뛰고 새로 크롤링해 스냅샷을 갱신합니다.
//   · 당근이 0건인 불완전한 /api/used 응답(x-kd-degraded: 1)은 엣지 캐시에 절대 저장하지 않습니다.
//
// 보안/계약은 기존 프록시와 동일하게 유지합니다:
// - 허용된 API 경로만 실행, GET/HEAD 만 허용(검색 API는 모두 조회용)
// - 모든 응답에 nosniff / no-referrer / frame 차단 헤더 + CORS
// - IP당 분당 요청 수 제한, 내부 오류 원문은 내보내지 않음

import searchHandler from "../../api/search.js";
import { MALLS } from "../../api/malls.js";
import usedHandler from "../../api/used.js";
import aliHandler from "../../api/ali.js";
import refsHandler from "../../api/refs.js";
import detailHandler from "../../api/detail.js";
import overseasHandler from "../../api/overseas.js";
import ebayHandler from "../../api/ebay.js";
import radarHandler from "../../api/radar.js";

const ROUTES = {
  "/api/search": searchHandler,
  "/api/used": usedHandler,
  "/api/ali": aliHandler,
  "/api/refs": refsHandler,
  "/api/detail": detailHandler,
  "/api/overseas": overseasHandler,
  "/api/ebay": ebayHandler,
  "/api/radar": radarHandler
};

const RATE_LIMIT = 300; // 분당 IP당 요청 수

// ── 엣지 캐시 규칙 ─────────────────────────────────────────
// fresh : 이 시간 안의 응답은 그대로 즉시 반환(업스트림 호출 없음)
// stale : fresh 가 지난 뒤에도 이 시간까지는 "옛 응답을 즉시 주고, 뒤에서 갱신"(SWR)
//         fresh + stale 을 넘기면 그때만 동기로 다시 계산합니다.
// params: 캐시 키에 넣는 쿼리 파라미터(핸들러가 실제로 읽는 값만)
// cc    : 클라이언트·중간 캐시에 내려보내는 Cache-Control
//
// 값 근거: 몰 가격은 분 단위로만 바뀌므로 검색 600초(2026-12-09 무료 티어 경량화로 150→600), 중고 매물은
// 올라오고 내려가는 속도가 빨라 90초, 상품 상세(판매처 목록)는 180초, 판매처 중앙값(refs)은 10분이면 충분합니다.
// swr 구간은 fresh 의 4~6배로 두어, 인기 검색어는 사실상 항상 캐시로 응답합니다.
const CACHE_RULES = {
  "/api/search": {
    params: ["q", "cat", "page"],
    fresh: 600,
    stale: 600,
    cc: "public, s-maxage=600, stale-while-revalidate=600"
  },
  "/api/used": {
    params: ["q"],
    fresh: 90,
    stale: 480,
    cc: "public, s-maxage=90, stale-while-revalidate=480"
  },
  "/api/detail": {
    params: ["sku"],
    fresh: 600,
    stale: 1800,
    cc: "public, s-maxage=600, stale-while-revalidate=1800"
  },
  "/api/refs": {
    params: ["skus"],
    fresh: 600,
    stale: 1800,
    cc: "public, s-maxage=600, stale-while-revalidate=1800"
  },
  // 해외 직구 검증: 알리·아마존JP·이베이 3곳을 조회하므로 캐시가 중요합니다.
  // 가격은 분 단위로 크게 안 바뀌므로 15분 신선 + 30분 SWR.
  "/api/overseas": {
    params: ["q", "domPrice", "cat", "debug"],
    fresh: 900,
    stale: 1800,
    cc: "public, s-maxage=900, stale-while-revalidate=1800"
  },
  // 도감 검색의 이베이 다리: 이베이 가격은 하루에 몇 번만 바뀌므로 길게 캐시합니다.
  // (같은 검색어를 여러 사람이 써도 업스트림 호출은 한 번)
  "/api/ebay": {
    params: ["q", "n"],
    fresh: 900,
    stale: 3600,
    cc: "public, s-maxage=900, stale-while-revalidate=3600"
  }
};

// 개인화·인증 응답은 어떤 경우에도 캐시하지 않습니다(현재 라우트에 없지만, 나중에 추가돼도 안전하게).
const NEVER_CACHE_RE = /^\/api\/(me|auth|requests|login|logout|session)(\/|$)/;

// ── 사전 스냅샷(D1) ────────────────────────────────────────
// /api/search · /api/used 의 완성 JSON 을 D1 `site_snapshots` 에 보관합니다.
//  id 예: `search|lego|레고 스타워즈|1`, `used|레고 스타워즈`
//  payload 는 응답 본문 문자열 그대로라, 읽을 때 다시 조립하지 않고 그대로 내려보냅니다.
const SNAP_KIND_BY_PATH = { "/api/search": "search", "/api/used": "used" };
// 응답 페이로드 규격이 바뀌면 이 값을 올립니다. 스냅샷 id·kind 에 함께 들어가므로, 이전 규격으로
// 만들어진 스냅샷은 자동으로 무시되고 새 응답만 저장됩니다.
// (2026-12-08 v2: 제휴 누수 차단 — 몰 목록의 가격비교 원본 행 제거·미승인 몰 직결·제휴 링크 우선)
// 이걸 올리지 않으면 예전 payload 가 최대 45분간 그대로 서빙되어 수수료 0원 링크가 계속 살아 있습니다.
// (2026-12-08 v3: 캐릭터 탭 노이즈 제거 — 가나디 반려동물 스팸·명품/패션 백찬·유아 완구를 응답에서 제외)
// 이걸 올리지 않으면 예전 payload 가 최대 45분간 그대로 서빙되어 노이즈가 계속 보입니다.
// (2026-12-08 v4: 실시간 상품의 가짜 '검색 몰 7곳' 제거 · 카드/피규어/컴퓨터 새 소분류 쿼리)
// (2026-12-11 v5: 애드픽 연동 — 11번가·SSG·이마트몰·GS샵·하이마트·예스24·보리보리·이유몰·앱스토리의
//  아웃바운드를 /go 로 바꿨습니다. 이걸 올리지 않으면 예전 payload 가 최대 3시간 그대로 서빙됩니다.)
// (2026-12-12 v6: 트랙D — 중고 구매글·사기글 차단, 원문 매칭 정확도(RX6600↔i5-6600·75156 캐릭터·RTX5080 제조사),
//  숫자만 검색('3900')의 생활/자동차 부품 차단. 이전 v5 스냅샷이 최대 3시간 서빙되므로 버전을 올립니다.)
// (2026-12-12 4차 QA v7: 중고 고장·파손·부품용 매물과 패션 잡화(치마·벨트) 차단을 응답 단계에도 적용했습니다.
//  이전 v6 스냅샷이 남아 있으면 필터가 빠진 목록이 계속 서빙되므로 버전을 올립니다.)
// (2026-12-13 v8: 숫자만 검색은 제목에 '독립된 숫자'가 있어야 통과('5315'가 '531577'의 일부로 걸려
//  여성 파자마가 나오던 오탐 제거). 이전 v7 스냅샷(최대 3시간)을 건너뛰도록 버전을 올립니다.)
// (2026-12-27 v9: 정가(orig) 복구 — 에누리 단일가(orig==now) 상품에 같은 품번 그룹의 공식몰·백화점 정가를
//  연결해 카드 '%' 배지를 되살렸습니다. 이전 v8 스냅샷(최대 3시간)을 건너뛰도록 버전을 올립니다.)
const SNAP_VERSION = "v9";
const SNAP_MAX_AGE_MS = 180 * 60 * 1000; // 3시간 — 2026-12-09 무료 티어 경량화로 45분→3시간(워머 주기 + 여유)
const SNAP_MAX_CHARS = 900 * 1024; // D1 행 한도(1MB) 아래. 넘는 응답은 저장하지 않고 매번 실시간
const SNAP_CC = "public, s-maxage=60, stale-while-revalidate=240";

function snapText(v) {
  let s = String(v == null ? "" : v);
  try {
    s = s.normalize("NFC");
  } catch (e) {
    /* normalize 미지원 런타임은 그대로 */
  }
  return s.trim().replace(/\s+/g, " ").toLowerCase();
}

function snapshotKeyFor(path, url) {
  const base = SNAP_KIND_BY_PATH[path];
  if (!base) return null;
  // 버전을 kind 에 붙여 두면 정확한 키 조회와 띄어쓰기 변형 폴백(WHERE kind=…)이 모두
  // 이전 규격 행을 건너뜁니다.
  const kind = `${base}@${SNAP_VERSION}`;
  const q = snapText(url.searchParams.get("q"));
  if (!q) return null;
  if (base === "used") return { kind, q, cat: "", page: 0, id: `used@${SNAP_VERSION}|${q}` };
  const cat = snapText(url.searchParams.get("cat"));
  const page = normalizeParam("page", url.searchParams.get("page"));
  return { kind, q, cat, page: Number(page) || 1, id: `search@${SNAP_VERSION}|${cat}|${q}|${page}` };
}

async function snapshotGet(env, key, maxAgeMs) {
  const db = env && env.SNAPSHOTS;
  if (!db || !key) return null;
  const fresh = Date.now() - (Number(maxAgeMs) > 0 ? Number(maxAgeMs) : SNAP_MAX_AGE_MS);
  try {
    const row = await db
      .prepare("SELECT payload, count, updated_at FROM site_snapshots WHERE id = ?1 AND updated_at >= ?2")
      .bind(key.id, fresh)
      .first();
    if (row && typeof row.payload === "string" && row.payload) {
      return { payload: row.payload, count: Number(row.count) || 0, age: Date.now() - Number(row.updated_at || 0) };
    }
    // 같은 말의 띄어쓰기 차이(`포켓몬카드` ↔ `포켓몬 카드`)는 같은 검색으로 보고, 정확한 키가 없을 때만
    // 공백을 뺀 키로 한 번 더 찾습니다. → 사용자가 타자한 그대로의 인기 검색어도 첫 클릭부터 즉시 뜹니다.
    const alt = await db
      .prepare(
        "SELECT payload, count, updated_at FROM site_snapshots " +
          "WHERE kind = ?1 AND replace(q, ' ', '') = ?2 AND updated_at >= ?3 " +
          "ORDER BY updated_at DESC LIMIT 1"
      )
      .bind(key.kind, key.q.replace(/ /g, ""), fresh)
      .first();
    if (alt && typeof alt.payload === "string" && alt.payload) {
      return {
        payload: alt.payload,
        count: Number(alt.count) || 0,
        age: Date.now() - Number(alt.updated_at || 0),
        variant: true
      };
    }
    return null;
  } catch (e) {
    return null; // 스냅샷을 못 읽으면 평소처럼 실시간/엣지 캐시로 갑니다.
  }
}

function snapshotResponse(snap, method) {
  const headers = new Headers();
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", SNAP_CC);
  headers.set("x-kd-source", "snapshot");
  headers.set("x-kd-snap-age", String(Math.round(snap.age / 1000)));
  headers.set("x-kd-count", String(snap.count));
  headers.set("x-kd-cache", "SNAPSHOT");
  if (snap.variant) headers.set("x-kd-snap-variant", "1");
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  return new Response(method === "HEAD" ? null : snap.payload, { status: 200, headers });
}

async function snapshotStore(env, path, url, response) {
  const db = env && env.SNAPSHOTS;
  if (!db) return;
  const key = snapshotKeyFor(path, url);
  if (!key) return;
  if (response.headers.get("x-kd-degraded") === "1") return;
  // 건수는 핸들러가 이미 헤더로 알려 줍니다(x-kd-count / x-kd-daangn).
  // 예전에는 응답 본문(최대 900KB)을 JSON.parse 해서 읽었는데, 그 파싱을 없앴습니다(헤더가 없을 때만 본문 파싱).
  let count = 0;
  const countHeader = response.headers.get("x-kd-count");
  if (countHeader == null) {
    try {
      const data = JSON.parse(await response.clone().text());
      if (!data || data.ok === false) return;
      count = Number(data.count) || 0;
    } catch (e) {
      return;
    }
  } else {
    count = Number(countHeader) || 0;
  }
  if (!(count > 0)) return; // 0건은 저장하지 않습니다(일시 장애가 굳는 걸 막기 위해).
  // 중고는 당근이 비어 있으면 불완전한 응답이므로 저장하지 않고, 기존 스냅샷을 그대로 둡니다.
  if (path === "/api/used") {
    const dgHeader = response.headers.get("x-kd-daangn");
    if (dgHeader != null) {
      if (!(Number(dgHeader) > 0)) return;
    } else {
      try {
        const data = JSON.parse(await response.clone().text());
        if (!(data && data.platforms && data.platforms.daangn && data.platforms.daangn.count > 0)) return;
      } catch (e) {
        return;
      }
    }
  }
  let text;
  try {
    text = await response.clone().text();
  } catch (e) {
    return;
  }
  if (text.length > SNAP_MAX_CHARS) return;
  const ms = Number(response.headers.get("x-kd-ms")) || 0;
  try {
    await db
      .prepare(
        "INSERT INTO site_snapshots (id, kind, cat, q, page, payload, count, bytes, source_ms, updated_at) " +
          "VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10) " +
          "ON CONFLICT(id) DO UPDATE SET kind=?2, cat=?3, q=?4, page=?5, payload=?6, count=?7, bytes=?8, source_ms=?9, updated_at=?10"
      )
      .bind(key.id, key.kind, key.cat, key.q, key.page, text, count, text.length, ms, Date.now())
      .run();
  } catch (e) {
    /* 저장 실패는 서비스에 영향 없음(다음 요청이 다시 시도) */
  }
}

function cacheRuleFor(path) {
  if (NEVER_CACHE_RE.test(path)) return null;
  return CACHE_RULES[path] || null;
}

// ── last-good 폴백 캐시 (2027-01-01 Wave 1) ─────────────────────────────
// 외부몰 타임아웃·실패로 핸들러가 5xx 를 내거나 불완전 응답(x-kd-degraded=1)을 돌려주면,
// 마지막으로 정상 응답했던 JSON(같은 쿼리 키)을 "N분 전 기준" 메타와 함께 HTTP 200 으로 내려줍니다.
//   · 대상: /api/used · /api/detail · /api/refs · /api/search
//   · 저장: 정상 응답(200 · ok!==false · x-kd-degraded!=1 · 900KB 이하)만, 최대 24시간 보관
//   · 응답 본문에는 stale:true · cached_at(ISO) · stale_minutes · note("N분 전 기준") 가 추가됩니다.
const LAST_GOOD_PATHS = new Set(["/api/search", "/api/used", "/api/detail", "/api/refs"]);
const LAST_GOOD_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const HANDLER_TIMEOUT_MS = 18000;

function lastGoodKeyFor(url, path, rule) {
  const parts = rule.params.map((name) => `${name}=${encodeURIComponent(normalizeParam(name, url.searchParams.get(name)))}`);
  return new Request(`${url.origin}/__kd_lastgood${path}?${parts.join("&")}`, { method: "GET" });
}

async function lastGoodGet(key) {
  try {
    if (typeof caches === "undefined" || !caches.default) return null;
    const hit = await caches.default.match(key);
    if (!hit) return null;
    const at = Number(hit.headers.get("x-kd-cached-at")) || 0;
    if (!(at > 0) || Date.now() - at > LAST_GOOD_MAX_AGE_MS) return null;
    return { hit, at };
  } catch (e) {
    return null;
  }
}

async function lastGoodPut(key, response) {
  try {
    if (typeof caches === "undefined" || !caches.default) return;
    if (!response || response.status !== 200) return;
    if (response.headers.get("x-kd-degraded") === "1" || response.headers.get("x-kd-nocache") === "1") return;
    const text = await response.clone().text();
    if (!text || text.length > SNAP_MAX_CHARS) return;
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      return;
    }
    if (!data || data.ok === false) return;
    const headers = new Headers();
    headers.set("content-type", "application/json; charset=utf-8");
    headers.set("cache-control", "public, s-maxage=86400");
    headers.set("x-kd-cached-at", String(Date.now()));
    await caches.default.put(key, new Response(text, { status: 200, headers }));
  } catch (e) {
    /* last-good 저장 실패는 서비스에 영향 없음 */
  }
}

async function lastGoodResponse(hit, at, method) {
  let data;
  try {
    data = JSON.parse(await hit.text());
  } catch (e) {
    return null;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const minutes = Math.max(0, Math.floor((Date.now() - at) / 60000));
  data.stale = true;
  data.cached_at = new Date(at).toISOString();
  data.stale_minutes = minutes;
  data.note = `${minutes}분 전 기준`;
  const headers = new Headers();
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "public, s-maxage=30, stale-while-revalidate=60");
  headers.set("x-kd-cache", "LAST_GOOD");
  headers.set("x-kd-stale", "1");
  headers.set("x-kd-cached-at", String(at));
  headers.set("x-kd-age", String(Math.floor((Date.now() - at) / 1000)));
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  return new Response(method === "HEAD" ? null : JSON.stringify(data), { status: 200, headers });
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// 검색어 표기 차이(대소문자·중복 공백·앞뒤 공백·한글 자모 분리)로 캐시가 갈리지 않게 키를 정규화합니다.
function normalizeParam(name, raw) {
  let v = String(raw == null ? "" : raw);
  try {
    v = v.normalize("NFC");
  } catch (e) {
    /* normalize 미지원 런타임은 그대로 씁니다. */
  }
  v = v.trim().replace(/\s+/g, " ");
  if (name === "sku" || name === "skus") {
    // 여러 sku 는 순서와 무관하게 같은 키가 되도록 정렬합니다.
    return v
      .split(",")
      .map((s) => s.replace(/[^0-9]/g, "").slice(0, 12))
      .filter(Boolean)
      .sort()
      .join(",");
  }
  if (name === "page") {
    const n = parseInt(v, 10);
    return String(Number.isFinite(n) && n > 0 ? n : 1);
  }
  return v.toLowerCase();
}

function cacheKeyFor(url, path, rule) {
  const parts = rule.params.map((name) => {
    const key = name === "skus" ? "skus" : name;
    return `${key}=${encodeURIComponent(normalizeParam(name, url.searchParams.get(name)))}`;
  });
  return new Request(`${url.origin}${path}?${parts.join("&")}`, { method: "GET" });
}

// 저장한 시각(초)을 기준으로 나이를 계산합니다. (Cloudflare가 붙이는 Age 헤더가 있으면 보조로 사용)
function ageSeconds(resp) {
  const stored = Number(resp.headers.get("x-kd-stored-at")) || 0;
  if (stored > 0) return Math.max(0, Math.floor(Date.now() / 1000) - stored);
  const age = Number(resp.headers.get("age"));
  return Number.isFinite(age) && age > 0 ? age : 0;
}

// 핸들러가 x-kd-fresh 를 내려보내면(예: 당근 폴백이 비어 결과가 일부만 찬 경우) 그 값을 씁니다.
function freshSeconds(resp, rule) {
  const override = Number(resp.headers.get("x-kd-fresh"));
  if (Number.isFinite(override) && override > 0) return Math.min(override, rule.fresh);
  return rule.fresh;
}

function cacheTtlSeconds(resp, rule) {
  return freshSeconds(resp, rule) + rule.stale;
}

// 캐시에 넣을 사본: TTL(=fresh+stale)과 저장 시각, 실제 fresh 값을 함께 기록합니다.
function prepareForStore(resp, rule) {
  const copy = new Response(resp.clone().body, resp);
  copy.headers.set("cache-control", `public, s-maxage=${cacheTtlSeconds(resp, rule)}`);
  copy.headers.set("x-kd-stored-at", String(Math.floor(Date.now() / 1000)));
  copy.headers.set("x-kd-fresh", String(freshSeconds(resp, rule)));
  return copy;
}

function deliverFromCache(hit, rule, state, age) {
  const out = new Response(hit.body, hit);
  out.headers.set("x-kd-cache", state);
  out.headers.set("x-kd-age", String(age));
  out.headers.set("cache-control", rule.cc);
  return out;
}

const WARM_MERGE_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 워머 합성용으로 읽을 직전 스냅샷 최대 나이
const IMWEB_MALL_KEYS = new Set(MALLS.filter((m) => m.plat === "imweb").map((m) => m.key));

// 2026-12-18: 워머(warm=1)는 Vercel 릴레이·only=daangn 을 타지 않으므로 그대로 저장하면 아임웹 상품·당근
// 매물이 빠진 스냅샷이 만들어집니다. 새로 크롤링한 나머지(에누리·전문몰·중고나라·번개장터)에 직전 스냅샷의
// 아임웹 상품·당근 매물만 합쳐, 유저가 보는 목록은 기존과 같게 유지합니다.
async function mergeWarmResponse(env, path, url, response) {
  if (path !== "/api/search" && path !== "/api/used") return response;
  const key = snapshotKeyFor(path, url);
  if (!key) return response;
  const old = await snapshotGet(env, key, WARM_MERGE_MAX_AGE_MS);
  if (!old) return response;
  let oldData;
  let newData;
  let text;
  try {
    oldData = JSON.parse(old.payload);
    text = await response.clone().text();
    newData = JSON.parse(text);
  } catch (e) {
    return response;
  }
  if (!newData || newData.ok === false || !Array.isArray(newData.items)) return response;
  const headers = new Headers(response.headers);
  let changed = false;

  if (path === "/api/search") {
    const oldImweb = (Array.isArray(oldData.items) ? oldData.items : []).filter((it) => it && IMWEB_MALL_KEYS.has(it.source));
    if (oldImweb.length) {
      const seenId = new Set(newData.items.map((it) => it && it.id).filter(Boolean));
      const seenTitle = new Set(
        newData.items.map((it) => String((it && it.title) || "").replace(/\s+/g, "").toLowerCase().slice(0, 70)).filter(Boolean)
      );
      for (const it of oldImweb) {
        const id = it && it.id;
        const tk = String((it && it.title) || "").replace(/\s+/g, "").toLowerCase().slice(0, 70);
        if (!id || seenId.has(id) || (tk && seenTitle.has(tk))) continue;
        seenId.add(id);
        if (tk) seenTitle.add(tk);
        newData.items.push(it);
      }
      // sources 도 직전 아임웹 몰의 건수·상태를 그대로 남겨 응답 표기를 일관되게 둡니다.
      newData.sources = newData.sources || {};
      const oldSources = oldData.sources || {};
      for (const [k, v] of Object.entries(oldSources)) {
        if (IMWEB_MALL_KEYS.has(k)) newData.sources[k] = v;
      }
      newData.count = newData.items.length;
      changed = true;
    }
  } else if (path === "/api/used") {
    const curDg = Number((newData.platforms && newData.platforms.daangn && newData.platforms.daangn.count) || 0);
    const oldDg = (Array.isArray(oldData.items) ? oldData.items : []).filter((it) => it && it.platform === "daangn");
    if (!(curDg > 0) && oldDg.length) {
      const seen = new Set(newData.items.map((it) => it && it.id));
      for (const it of oldDg) {
        if (!it || !it.id || seen.has(it.id)) continue;
        seen.add(it.id);
        newData.items.push(it);
      }
      const order = { daangn: 0, joongna: 1, bunjang: 2 };
      newData.items.sort((a, b) => (order[a.platform] - order[b.platform]) || ((Number(a.price) || 0) - (Number(b.price) || 0)));
      newData.count = newData.items.length;
      newData.platforms = newData.platforms || {};
      const prevDg = (oldData.platforms && oldData.platforms.daangn) || {};
      newData.platforms.daangn = Object.assign({}, prevDg, { ok: true, count: oldDg.length, via: prevDg.via || "last-good" });
      headers.set("x-kd-daangn", String(oldDg.length));
      headers.delete("x-kd-degraded");
      changed = true;
    }
  }

  if (!changed) return response;
  headers.set("x-kd-count", String(newData.count));
  headers.set("x-kd-warm-merge", "1");
  headers.delete("content-length");
  headers.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(newData), { status: 200, headers });
}

async function cacheMatch(key) {
  try {
    if (typeof caches === "undefined" || !caches.default) return null;
    return await caches.default.match(key);
  } catch (e) {
    return null; // 캐시 조회 실패는 무시하고 평소대로 처리합니다.
  }
}

// 같은 키를 동시에 여러 요청이 갱신하지 않도록 isolate 안에서 1회만 돌립니다.
const REFRESHING = new Set();

function revalidateInBackground(context, key, handler, request, query, rule, env) {
  const id = key.url;
  if (REFRESHING.has(id)) return Promise.resolve();
  REFRESHING.add(id);
  return (async () => {
    try {
      const res = await runHandler(handler, request, query, context.waitUntil.bind(context));
      if (res && res.status === 200 && res.headers.get("x-kd-degraded") !== "1" && res.headers.get("x-kd-nocache") !== "1") {
        await caches.default.put(key, prepareForStore(res, rule));
        await snapshotStore(env, new URL(key.url).pathname, new URL(key.url), res.clone());
      }
    } catch (e) {
      /* 갱신 실패는 다음 요청이 다시 시도합니다(옛 응답은 stale 구간까지 계속 서비스). */
    } finally {
      REFRESHING.delete(id);
    }
  })();
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "Content-Type, Accept, Authorization",
  "access-control-max-age": "86400"
};

const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "x-frame-options": "DENY",
  "permissions-policy": "camera=(), microphone=(), geolocation=()"
};

// isolate 단위 메모리 카운터. (정확한 전역 제한은 아니지만 단순 폭주 요청을 줄입니다.)
const HITS = new Map();
function rateLimited(ip) {
  if (!ip) return false;
  const now = Date.now();
  const slot = Math.floor(now / 60000);
  const cur = HITS.get(ip);
  if (!cur || cur.slot !== slot) {
    if (HITS.size > 5000) HITS.clear();
    HITS.set(ip, { slot, n: 1 });
    return false;
  }
  cur.n += 1;
  return cur.n > RATE_LIMIT;
}

function json(status, payload, extra) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: Object.assign(
      {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store"
      },
      SECURITY_HEADERS,
      CORS,
      extra || {}
    )
  });
}

function normalizePath(pathname) {
  let p = String(pathname || "");
  // 인코딩된 슬래시·역슬래시·상위 경로를 먼저 풀어서 검사합니다.
  try {
    p = decodeURIComponent(p);
  } catch (e) {
    return "";
  }
  p = p.replace(/\\/g, "/").replace(/\/+/g, "/");
  if (p.includes("..") || p.includes("\u0000")) return "";
  if (!p.startsWith("/api/")) return "";
  return p.replace(/\/+$/, "");
}

// Vercel 스타일 (req, res) 핸들러를 Workers 의 Request/Response 로 이어 줍니다.
function makeRes() {
  const headers = new Headers();
  let status = 200;
  let body = "";
  const res = {
    status(code) {
      status = code;
      return res;
    },
    setHeader(name, value) {
      try {
        headers.set(String(name), String(value));
      } catch (e) {
        /* 잘못된 헤더 이름은 무시합니다. */
      }
      return res;
    },
    json(payload) {
      if (!headers.has("content-type")) {
        headers.set("content-type", "application/json; charset=utf-8");
      }
      body = JSON.stringify(payload);
      return res;
    },
    end(chunk) {
      if (typeof chunk === "string") body = chunk;
      return res;
    },
    toResponse(method) {
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
      for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
      headers.set("x-kd-api", "pages-functions");
      return new Response(method === "HEAD" ? null : body, { status, headers });
    }
  };
  return res;
}

async function runHandler(handler, request, query, waitUntil) {
  const res = makeRes();
  // 핸들러는 GET 만 허용하므로, HEAD 는 GET 으로 실행하고 본문만 비워 돌려줍니다.
  const method = request.method === "HEAD" ? "GET" : request.method;
  try {
    await handler(
      { method, query, headers: Object.fromEntries(request.headers), waitUntil: waitUntil || null },
      res
    );
  } catch (err) {
    // 내부 오류 원문(스택·업스트림 메시지)은 클라이언트로 내보내지 않습니다.
    return json(500, { ok: false, error: "internal_error" });
  }
  return res.toResponse(request.method);
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  // Cloudflare Pages 는 환경변수를 context.env 로만 넘깁니다. api/*.js 핸들러는 Vercel 스타일로
  // process.env 를 읽으므로(nodejs_compat 미설정이면 process 자체가 없음) 요청마다 context.env 의
  // 문자열 값을 globalThis.process.env 로 옮겨 둡니다. 핸들러들은 이 값을 요청 시점에 읽습니다.
  globalThis.process = globalThis.process || { env: {} };
  globalThis.process.env = globalThis.process.env || {};
  Object.assign(globalThis.process.env, context.env || {});

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: Object.assign({}, SECURITY_HEADERS, CORS) });
  }
  if (!["GET", "HEAD"].includes(request.method)) {
    return json(405, { ok: false, error: "method_not_allowed" }, { allow: "GET, HEAD, OPTIONS" });
  }

  const path = normalizePath(url.pathname);
  const handler = ROUTES[path];
  if (!handler) {
    return json(404, { ok: false, error: "not_found" });
  }

  // 핸들러는 req.query 만 사용합니다(모두 조회용 GET 파라미터).
  const query = {};
  for (const [k, v] of url.searchParams.entries()) {
    if (!(k in query)) query[k] = v;
  }

  // 워머·점검용: warm=1 이면 엣지 캐시와 스냅샷을 모두 건너뛰고 지금 새로 크롤링합니다.
  // (그 결과가 다시 엣지 캐시·D1 스냅샷에 저장되므로, 워머는 이것만 부르면 됩니다.)
  const warm = ["1", "true", "yes"].includes(String(url.searchParams.get("warm") || "").toLowerCase());

  const rule = cacheRuleFor(path);
  const cacheable = !!rule && request.method === "GET";
  const cacheKey = cacheable ? cacheKeyFor(url, path, rule) : null;
  const lastGoodKey = rule && LAST_GOOD_PATHS.has(path) ? lastGoodKeyFor(url, path, rule) : null;

  if (cacheable && !warm) {
    const hit = await cacheMatch(cacheKey);
    // 당근이 비어 있던 불완전한 옛 응답(x-kd-degraded)은 캐시에 있는 척하지 않고 새로 받습니다.
    if (hit && hit.headers.get("x-kd-degraded") !== "1") {
      const fresh = freshSeconds(hit, rule);
      const age = ageSeconds(hit);
      if (age < fresh) {
        return deliverFromCache(hit, rule, "HIT", age);
      }
      if (age < fresh + rule.stale) {
        // 만료됐지만 SWR 구간: 옛 응답을 즉시 주고, 갱신은 응답을 보낸 뒤에 합니다.
        context.waitUntil(revalidateInBackground(context, cacheKey, handler, request, query, rule, context.env));
        return deliverFromCache(hit, rule, "STALE", age);
      }
      // SWR 구간까지 지난 응답은 쓰지 않고 아래에서 새로 계산합니다.
    }
  }

  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "";
  if (rateLimited(ip)) {
    return json(429, { ok: false, error: "too_many_requests" }, { "retry-after": "30" });
  }

  // 엣지 캐시가 비었거나 만료됐을 때: 미리 수집해 둔 완성 JSON 스냅샷(D1)을 먼저 씁니다.
  //  → 다른 콜로(지역)에서 처음 온 방문자도, 오래 안 본 검색어도 0.05~0.1초 안에 뜹니다.
  if (!warm) {
    const snapKey = snapshotKeyFor(path, url);
    if (snapKey) {
      const snap = await snapshotGet(context.env, snapKey);
      if (snap) {
        const snapResp = snapshotResponse(snap, request.method);
        // Pages Functions 응답은 Cache-Control 만으로 CDN 에 캐시되지 않습니다. 한 번 읽은 스냅샷을
        // 이 콜로의 Cache API 에도 넣어 두면, 같은 지역의 다음 요청은 0.05초 엣지 히트가 됩니다.
        if (cacheable && cacheKey) {
          try {
            context.waitUntil(caches.default.put(cacheKey, prepareForStore(snapResp, rule)).catch(() => {}));
          } catch (e) {
            /* 캐시 저장 실패는 응답에 영향 없음 */
          }
        }
        return snapResp;
      }
    }
  }

  const startedAt = Date.now();
  let response = await withTimeout(runHandler(handler, request, query, context.waitUntil.bind(context)), HANDLER_TIMEOUT_MS);
  let timedOut = false;
  if (!response) {
    timedOut = true;
    response = json(504, { ok: false, error: "upstream_timeout" });
  }
  if (warm && response.status === 200) {
    response = await mergeWarmResponse(context.env, path, url, response);
  }
  const elapsed = Date.now() - startedAt;

  // 실패·불완전 응답이면 마지막 정상 응답(last-good)을 "N분 전 기준"과 함께 HTTP 200 으로 폴백.
  const badResponse = timedOut || response.status !== 200 || response.headers.get("x-kd-degraded") === "1";
  if (badResponse && lastGoodKey && !warm) {
    const lg = await lastGoodGet(lastGoodKey);
    if (lg) {
      const stale = await lastGoodResponse(lg.hit, lg.at, request.method);
      if (stale) return stale;
    }
  }

  // 정상 응답은 last-good 으로도 저장(다음 장애 때 즉시 폴백).
  if (lastGoodKey && response.status === 200 && response.headers.get("x-kd-degraded") !== "1" && response.headers.get("x-kd-nocache") !== "1") {
    context.waitUntil(lastGoodPut(lastGoodKey, response.clone()));
  }

  if (cacheable && cacheKey && response.status === 200) {
    // 불완전한 응답(당근 0건 · 0건)은 엣지 캐시에도 스냅샷에도 저장하지 않습니다.
    // x-kd-nocache(예: only=daangn 당근만 담은 응답)도 같은 키(/api/used?q=)를 덮어쓰지 않도록 저장하지 않습니다.
    const degraded = response.headers.get("x-kd-degraded") === "1" || response.headers.get("x-kd-nocache") === "1";
    if (!degraded) {
      try {
        context.waitUntil(caches.default.put(cacheKey, prepareForStore(response, rule)).catch(() => {}));
      } catch (e) {
        /* 캐시 저장 실패는 응답에 영향을 주지 않습니다. */
      }
      context.waitUntil(snapshotStore(context.env, path, url, response.clone()));
    }
  }
  if (!cacheable) return response;
  const out = new Response(response.body, response);
  out.headers.set("x-kd-cache", "MISS");
  out.headers.set("x-kd-ms", String(elapsed));
  return out;
}
