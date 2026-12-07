// Cloudflare Pages Function — /api/* 를 이 런타임에서 직접 실행합니다.
//
// 2026-12-07: Vercel 배포가 빌드 한도(rate limit)에 걸려 최신 API가 라이브에 반영되지 않아,
// Vercel 프록시를 걷어내고 api/*.js 핸들러(Vercel 스타일 req/res)를 Pages Functions에서 바로 돌립니다.
// (functions/api/kakao-callback.js 처럼 더 구체적인 경로가 있으면 그쪽이 우선)
//
// 보안/계약은 기존 프록시와 동일하게 유지합니다:
// - 허용된 API 경로만 실행, GET/HEAD 만 허용(검색 API는 모두 조회용)
// - 모든 응답에 nosniff / no-referrer / frame 차단 헤더 + CORS
// - IP당 분당 요청 수 제한, 내부 오류 원문은 내보내지 않음

import searchHandler from "../../api/search.js";
import usedHandler from "../../api/used.js";
import aliHandler from "../../api/ali.js";
import refsHandler from "../../api/refs.js";
import detailHandler from "../../api/detail.js";

const ROUTES = {
  "/api/search": searchHandler,
  "/api/used": usedHandler,
  "/api/ali": aliHandler,
  "/api/refs": refsHandler,
  "/api/detail": detailHandler
};

const RATE_LIMIT = 300; // 분당 IP당 요청 수

// ── 엣지 캐시 ───────────────────────────────────────────────
// 같은 검색어가 다시 들어오면 워커·몰 호출 없이 Cloudflare 캐시에서 즉시 돌려줍니다.
// (몰 가격은 분 단위로만 바뀌므로 120초면 충분하고, 만료 뒤 300초는 옛 응답을 먼저 주면서 뒤에서 갱신합니다.)
const CACHE_PATHS = new Set(["/api/search", "/api/used", "/api/detail"]);
const EDGE_CACHE_CONTROL = "public, s-maxage=120, stale-while-revalidate=300";

// 검색어 표기 차이(대소문자·중복 공백·앞뒤 공백)로 캐시가 갈리지 않게 키를 정규화합니다.
// 핸들러가 실제로 읽는 파라미터(q·cat·page·sku)만 키에 넣어, 엉뚱한 값이 섞이지 않게 합니다.
function cacheKeyFor(url, path) {
  const q = (url.searchParams.get("q") || "").trim().toLowerCase().replace(/\s+/g, " ");
  const cat = (url.searchParams.get("cat") || "").trim().toLowerCase();
  const page = (url.searchParams.get("page") || "1").trim();
  const sku = (url.searchParams.get("sku") || "").replace(/[^0-9]/g, "").slice(0, 12);
  return new Request(
    `${url.origin}${path}?q=${encodeURIComponent(q)}&cat=${encodeURIComponent(cat)}&page=${encodeURIComponent(page)}&sku=${sku}`,
    { method: "GET" }
  );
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

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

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

  const cacheable = CACHE_PATHS.has(path) && request.method === "GET";
  let cacheKey = null;
  if (cacheable) {
    cacheKey = cacheKeyFor(url, path);
    try {
      const hit = await caches.default.match(cacheKey);
      if (hit) {
        const out = new Response(hit.body, hit);
        out.headers.set("x-kd-cache", "HIT");
        return out;
      }
    } catch (e) {
      /* 캐시 조회 실패는 무시하고 평소대로 처리합니다. */
    }
  }

  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "";
  if (rateLimited(ip)) {
    return json(429, { ok: false, error: "too_many_requests" }, { "retry-after": "30" });
  }

  // 핸들러는 req.query 만 사용합니다(모두 조회용 GET 파라미터).
  const query = {};
  for (const [k, v] of url.searchParams.entries()) {
    if (!(k in query)) query[k] = v;
  }

  const res = makeRes();
  try {
    // 핸들러는 GET 만 허용하므로, HEAD 는 GET 으로 실행하고 본문만 비워 돌려줍니다.
    const method = request.method === "HEAD" ? "GET" : request.method;
    await handler({ method, query, headers: Object.fromEntries(request.headers) }, res);
  } catch (err) {
    // 내부 오류 원문(스택·업스트림 메시지)은 클라이언트로 내보내지 않습니다.
    return json(500, { ok: false, error: "internal_error" });
  }
  const response = res.toResponse(request.method);
  if (cacheable && cacheKey && response.status === 200) {
    try {
      const store = new Response(response.clone().body, response);
      store.headers.set("Cache-Control", EDGE_CACHE_CONTROL);
      store.headers.set("x-kd-cache", "MISS");
      context.waitUntil(caches.default.put(cacheKey, store).catch(() => {}));
    } catch (e) {
      /* 캐시 저장 실패는 응답에 영향을 주지 않습니다. */
    }
  }
  if (!cacheable) return response;
  const out = new Response(response.body, response);
  out.headers.set("x-kd-cache", "MISS");
  return out;
}
