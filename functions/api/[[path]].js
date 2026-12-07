// Cloudflare Pages Function — /api/* 프록시
//
// kidultdrop.pages.dev/api/* 는 Pages 정적 자산(index.html)으로 폴백돼 HTML이 나가고 있었습니다.
// 이 함수가 /api/* 요청을 Vercel API(kidultdrop-kr-lake.vercel.app)로 그대로 넘겨
// JSON 응답을 돌려줍니다. (functions/api/kakao-callback.js 처럼 더 구체적인 경로가 있으면 그쪽이 우선)
//
// - 쿼리스트링·메서드·POST 본문을 보존
// - CORS 프리플라이트는 여기서 직접 응답
// - 업스트림이 HTML/텍스트 오류를 주더라도 JSON 엔드포인트에서는 JSON 오류로 변환(프론트 JSON 파싱 보호)

const UPSTREAM_ORIGIN = "https://kidultdrop-kr-lake.vercel.app";
const TIMEOUT_MS = 25000;

// JSON 계약을 가진 엔드포인트 — 업스트림이 JSON이 아니면 HTML을 그대로 흘리지 않습니다.
const JSON_ROUTES = new Set(["/api/search", "/api/used", "/api/detail", "/api/refs", "/api/ali"]);

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "Content-Type, Accept, Authorization",
  "access-control-max-age": "86400"
};

function json(status, payload, extra) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: Object.assign(
      {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store"
      },
      CORS,
      extra || {}
    )
  });
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || url.pathname;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }
  if (!["GET", "HEAD", "POST"].includes(request.method)) {
    return json(405, { ok: false, error: "method_not_allowed" });
  }

  const target = UPSTREAM_ORIGIN + path + url.search;

  const headers = new Headers();
  const clientType = request.headers.get("content-type");
  if (clientType) headers.set("content-type", clientType);
  headers.set("accept", "application/json, text/plain;q=0.9, */*;q=0.5");
  headers.set("accept-language", request.headers.get("accept-language") || "ko-KR,ko;q=0.9");
  const auth = request.headers.get("authorization");
  if (auth) headers.set("authorization", auth);

  let body;
  if (request.method === "POST") {
    body = await request.arrayBuffer();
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
    return json(504, {
      ok: false,
      error: "upstream_unreachable",
      detail: String((err && err.message) || err).slice(0, 200)
    });
  }
  clearTimeout(timer);

  const upstreamType = upstream.headers.get("content-type") || "";
  const wantsJson = JSON_ROUTES.has(path);
  if (wantsJson && !upstreamType.includes("json")) {
    return json(502, {
      ok: false,
      error: "upstream_non_json",
      upstream_status: upstream.status
    });
  }

  const out = new Headers();
  for (const name of ["content-type", "cache-control", "etag", "last-modified", "content-language", "expires"]) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  for (const [k, v] of Object.entries(CORS)) out.set(k, v);
  out.set("x-kd-proxy", "pages-functions");

  return new Response(request.method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    headers: out
  });
}
