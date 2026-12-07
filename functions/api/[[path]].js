// Cloudflare Pages Function — /api/* 프록시
//
// kidultdrop.pages.dev/api/* 는 Pages 정적 자산(index.html)으로 폴백돼 HTML이 나가고 있었습니다.
// 이 함수가 /api/* 요청을 Vercel API(kidultdrop-kr.vercel.app)로 그대로 넘겨
// JSON 응답을 돌려줍니다. (functions/api/kakao-callback.js 처럼 더 구체적인 경로가 있으면 그쪽이 우선)
//
// 2026-12-07: 기존 업스트림(kidultdrop-kr-lake.vercel.app) 프로젝트가 Vercel 빌드 한도에 걸려
// 최신 API(만화책 탭·전문몰 확장)가 반영되지 않아, 같은 커밋을 정상 배포하는
// kidultdrop-kr.vercel.app 으로 업스트림을 옮겼습니다.
//
// 보안:
// - 허용된 API 경로만 프록시합니다(임의 경로·상위 경로 이동 차단).
// - 메서드는 GET/HEAD/POST 만, POST 본문은 8KB 로 제한합니다.
// - 업스트림 오류 원문(스택·내부 메시지)은 클라이언트로 내보내지 않습니다.
// - 모든 응답에 nosniff / no-referrer / frame 차단 헤더를 붙입니다.
// - IP당 분당 요청 수를 제한합니다(홈 한 번 로딩 ≈ 25회 요청).

const UPSTREAM_ORIGIN = "https://kidultdrop-kr.vercel.app";
const TIMEOUT_MS = 25000;
const MAX_BODY_BYTES = 8 * 1024;
const RATE_LIMIT = 300; // 분당 IP당 요청 수

// 프론트엔드가 실제로 쓰는 JSON API 만 통과시킵니다.
const ALLOWED_ROUTES = new Set([
  "/api/search",
  "/api/used",
  "/api/detail",
  "/api/refs",
  "/api/ali"
]);
// JSON 계약을 가진 엔드포인트 — 업스트림이 JSON이 아니면 HTML을 그대로 흘리지 않습니다.
const JSON_ROUTES = ALLOWED_ROUTES;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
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
  try { p = decodeURIComponent(p); } catch (e) { return ""; }
  p = p.replace(/\\/g, "/").replace(/\/+/g, "/");
  if (p.includes("..") || p.includes("\u0000")) return "";
  if (!p.startsWith("/api/")) return "";
  p = p.replace(/\/+$/, "");
  return p;
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: Object.assign({}, SECURITY_HEADERS, CORS) });
  }
  if (!["GET", "HEAD", "POST"].includes(request.method)) {
    return json(405, { ok: false, error: "method_not_allowed" }, { allow: "GET, HEAD, POST, OPTIONS" });
  }

  const path = normalizePath(url.pathname);
  if (!path || !ALLOWED_ROUTES.has(path)) {
    return json(404, { ok: false, error: "not_found" });
  }

  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "";
  if (rateLimited(ip)) {
    return json(429, { ok: false, error: "too_many_requests" }, { "retry-after": "30" });
  }

  // 쿼리스트링은 길이만 제한하고 그대로 넘깁니다(업스트림이 각자 검증).
  const search = url.search.length > 600 ? url.search.slice(0, 600) : url.search;
  const target = UPSTREAM_ORIGIN + path + search;

  const headers = new Headers();
  const clientType = request.headers.get("content-type");
  if (clientType && clientType.length <= 120) headers.set("content-type", clientType);
  headers.set("accept", "application/json, text/plain;q=0.9, */*;q=0.5");
  headers.set("accept-language", request.headers.get("accept-language") || "ko-KR,ko;q=0.9");
  const auth = request.headers.get("authorization");
  if (auth && auth.length <= 4096) headers.set("authorization", auth);

  let body;
  if (request.method === "POST") {
    body = await request.arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) {
      return json(413, { ok: false, error: "payload_too_large" });
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let upstream;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      redirect: "follow",
      signal: controller.signal
    });
  } catch (err) {
    clearTimeout(timer);
    // 내부 오류 원문은 남기지 않습니다.
    return json(504, { ok: false, error: "upstream_unreachable" });
  }
  clearTimeout(timer);

  const upstreamType = upstream.headers.get("content-type") || "";
  const wantsJson = JSON_ROUTES.has(path);
  if (wantsJson && !upstreamType.includes("json")) {
    return json(502, { ok: false, error: "upstream_error" });
  }

  const out = new Headers();
  for (const name of ["content-type", "cache-control", "etag", "last-modified", "content-language", "expires"]) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.set(k, v);
  for (const [k, v] of Object.entries(CORS)) out.set(k, v);
  out.set("x-kd-proxy", "pages-functions");

  return new Response(request.method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    headers: out
  });
}
