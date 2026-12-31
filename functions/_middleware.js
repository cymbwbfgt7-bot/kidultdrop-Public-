/* Cloudflare Pages 미들웨어 — 공유 링크(?q= · ?used= · ?store= · ?cal=)로 들어온 문서 요청만
   <head> 의 og 태그를 그 상품/매장/일정 것으로 바꿔 내려보냅니다. 나머지 요청은 그대로 통과합니다.

   로컬 시안 단계라 배포하지 않았습니다. 배포할 때는 이 파일과 _og.js, data/og-index.json 만 있으면 됩니다.
   색인에 없는 라이브 상품은 /api/search 를 2.5초 예산으로 한 번 더 조회합니다(엣지 캐시 600초). */

import { resolveShareMeta, rewriteHead, hasShareParams } from "./_og.js";

// ── 404 (2026-12-12 QA 항목 12) ─────────────────────────────────────────────
// Cloudflare Pages 프로젝트가 SPA 모드라 없는 경로에도 index.html 을 200 으로 돌려줍니다.
// 그래서 존재하지 않는 주소는 상태 404 + 안내 화면으로 직접 응답합니다.
// 실제 페이지(정적 SEO 폴더·확장자 있는 자산)는 그대로 통과시킵니다.
//   (2026-12-17 가이드·도구 추가: /guide/ · /about/ · /privacy/ · /tools/ 정적 문서)
//   (2026-12-31 브랜드·테마 최저가 허브 추가: /price/lego/ · /price/lego-ninjago/ · /price/chiikawa/ · /price/sanrio/)
//   (2027-01-01 Wave 1: 월간 실측 시세 리포트 /report/2027-01/)
// 루트 소유확인 HTML 3장(구글 1 · 네이버 2) — Cloudflare Pages가 .html → 확장자 없는 주소로 308 리다이렉트합니다.
const VERIFY_HTML = /^\/(google8a42e15264579a26|naverbf8ee9bf89c232b139a3f4073123943f|naverd5a579a20931fb98d5983d42d1ce6018)(?:\.html)?$/;
const KNOWN_PAGE_DIRS =
  /^\/(?:p|spot|cal|used|deal|preview|miniapp|seo_preview|card|theme|guide|changelog|about|privacy|tools|radar|terms|faq|stores|ip|price|report|assets|img|data|api|functions|scripts|shots|zone)(?:\/|$)/;
function isRealPage(pathname) {
  const p = String(pathname || "");
  if (p === "/" || p === "/index.html") return true;
  // 2026-12-12 4차 QA: /go 는 functions/go.js(제휴 리다이렉트 함수)가 받는 경로입니다.
  // 여기서 404를 먼저 내려보내면 상품 링크 클릭이 전부 kidultdrop 404로 떨어집니다(SSG 등).
  if (p === "/go" || p === "/go/") return true;
  // 2026-12-31: 루트 소유확인 파일(구글 1·네이버 2)은 확장자 없는 주소로 308된 뒤에도 실존 페이지로 통과시킵니다.
  if (VERIFY_HTML.test(p)) return true;
  if (KNOWN_PAGE_DIRS.test(p)) return true;
  // 로고·사이트맵·robots.txt 처럼 확장자가 있는 파일은 자산 요청으로 봅니다.
  if (/\.[a-z0-9]{1,5}$/i.test(p)) return true;
  return false;
}
function notFoundHtml(origin) {
  const home = origin + "/";
  const map = origin + "/?tab=map";
  return `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="robots" content="noindex, follow" />
<title>페이지를 찾을 수 없어요 · KIDULT DROP</title>
<style>
  :root { color-scheme: light dark; --bg:#fff; --ink:#191f28; --sub:#6b7280; --line:#eef0f3; --cta:#2f6bff; --soft:#f2f4f6; }
  @media (prefers-color-scheme: dark) { :root { --bg:#141518; --ink:#f2f4f7; --sub:#9aa3ae; --line:#2a2d34; --soft:#1e2126; } }
  * { box-sizing: border-box; }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:32px 20px;
    background:var(--bg); color:var(--ink);
    font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard","Noto Sans KR",system-ui,sans-serif;
    -webkit-font-smoothing:antialiased; }
  .box { width:100%; max-width:420px; text-align:center; }
  .brand { display:flex; align-items:center; justify-content:center; gap:7px; font-size:15px; font-weight:900; letter-spacing:-.03em; margin-bottom:26px; }
  .brand i { width:7px; height:7px; border-radius:999px; background:#2f6bff; display:inline-block; }
  .code { display:inline-block; font-size:12px; font-weight:800; letter-spacing:.16em; color:var(--sub); }
  h1 { margin:10px 0 8px; font-size:22px; font-weight:900; letter-spacing:-.045em; }
  p { margin:0; font-size:13.5px; line-height:1.6; color:var(--sub); letter-spacing:-.02em; }
  .acts { margin-top:26px; display:flex; gap:8px; justify-content:center; }
  a.btn { display:inline-flex; align-items:center; justify-content:center; height:46px; padding:0 22px; border-radius:14px;
    font-size:14px; font-weight:800; letter-spacing:-.02em; text-decoration:none; }
  a.primary { background:var(--cta); color:#fff; }
  a.ghost { background:var(--soft); color:var(--ink); }
</style></head>
<body><div class="box">
  <div class="brand">KIDULT DROP<i></i></div>
  <span class="code">404</span>
  <h1>페이지를 찾을 수 없어요</h1>
  <p>주소가 바뀌었거나 삭제된 페이지예요.<br />홈에서 다시 찾아보시겠어요?</p>
  <div class="acts"><a class="btn primary" href="${home}">홈으로 가기</a><a class="btn ghost" href="${map}">지도 보기</a></div>
</div></body></html>`;
}
function isNavigation(request) {
  const accept = (request.headers.get("accept") || "").toLowerCase();
  return accept.includes("text/html") || accept.includes("*/*") || accept === "";
}

const INDEX_PATH = "/data/og-index.json";
const INDEX_TTL_MS = 5 * 60 * 1000;
let indexCache = { at: 0, data: null };

async function loadIndex(env, origin) {
  if (indexCache.data && Date.now() - indexCache.at < INDEX_TTL_MS) return indexCache.data;
  const res = await env.ASSETS.fetch(new Request(origin + INDEX_PATH, { cf: { cacheTtl: 300 } }));
  if (!res.ok) return indexCache.data || { products: {}, stores: {}, cal: {}, used: {} };
  const data = await res.json();
  indexCache = { at: Date.now(), data };
  return data;
}

async function jsonWithTimeout(origin, path, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(origin + path, { signal: ctrl.signal, cf: { cacheTtl: 600 } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ── 구 주소 → 공식 도메인 301 (2026-12-17) ────────────────────────────────
// Cloudflare Pages 기본 주소(kidultdrop.pages.dev)로 들어온 요청은 전부
// https://kidultdrop.com 으로 301 영구 이동합니다. 경로·쿼리스트링은 그대로 넘깁니다.
//  · host 를 정확히 비교하므로 beta.kidultdrop.pages.dev · <hash>.kidultdrop.pages.dev
//    같은 서브도메인(베타·프리뷰)은 그대로 통과합니다.
//  · /api/* 는 제외합니다. 앱·자동화·외부 크론이 pages.dev API 를 계속 호출하고,
//    POST 를 301 로 넘기면 본문이 사라질 수 있습니다. JSON API 는 검색 색인 대상도 아닙니다.
const PRIMARY_ORIGIN = "https://kidultdrop.com";
const LEGACY_PAGES_HOST = "kidultdrop.pages.dev";

export async function onRequest(context) {
  const { request, next, env } = context;
  const url = new URL(request.url);

  const host = String(url.hostname || "").toLowerCase();
  const hostHeader = String(request.headers.get("host") || "").toLowerCase();
  // 공식 도메인으로 들어온 요청은 어떤 경우에도 건드리지 않습니다(자기 자신으로의 리다이렉트 루프 방지).
  const onPrimaryHost = hostHeader === "kidultdrop.com";
  const isLegacyHost = (host === LEGACY_PAGES_HOST || hostHeader === LEGACY_PAGES_HOST) && !onPrimaryHost;
  // 2026-12-17: www 로 들어온 요청도 공식 도메인으로 301 (검색엔진 중복 색인 정리).
  const isWwwHost = !onPrimaryHost &&
    (host === "www.kidultdrop.com" || hostHeader === "www.kidultdrop.com" || host === "www.kidultdrop.pages.dev");
  if ((isLegacyHost || isWwwHost) && !(url.pathname === "/api" || url.pathname.startsWith("/api/"))) {
    return new Response(null, {
      status: 301,
      headers: {
        location: PRIMARY_ORIGIN + url.pathname + url.search,
        "cache-control": "public, max-age=86400",
        "x-robots-tag": "noindex"
      }
    });
  }

  // 2026-12-31: 소유확인 파일은 확장자 유무와 상관없이 원본 .html 내용을 그대로 200 OK로 내려줍니다(308→404 수정).
  if (request.method === "GET" || request.method === "HEAD") {
    const mVer = url.pathname.match(VERIFY_HTML);
    if (mVer) {
      const resVer = await env.ASSETS.fetch(new Request(url.origin + "/" + mVer[1] + ".html"));
      if (resVer.ok) {
        const bodyVer = await resVer.text();
        return new Response(request.method === "HEAD" ? null : bodyVer, {
          status: 200,
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600" }
        });
      }
    }
  }
  if ((request.method === "GET" || request.method === "HEAD") && isNavigation(request) && !isRealPage(url.pathname)) {
    return new Response(request.method === "HEAD" ? null : notFoundHtml(url.origin), {
      status: 404,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-robots-tag": "noindex"
      }
    });
  }
  if (request.method === "GET" || request.method === "HEAD") {
    if (url.pathname === "/spot" || url.pathname.startsWith("/spot/")) {
      const res = await next();
      if (res.status === 404) {
        return Response.redirect(url.origin + "/?tab=map", 301);
      }
      return res;
    }
  }
  const isDoc = url.pathname === "/" || url.pathname === "/index.html";
  if (!isDoc || (request.method !== "GET" && request.method !== "HEAD")) return next();

  let params;
  try {
    params = url.searchParams;
  } catch {
    return next();
  }
  if (!hasShareParams(params)) return next();

  try {
    const index = await loadIndex(env, url.origin);
    const meta = await resolveShareMeta(params, index, {
      origin: url.origin,
      liveSearch: async (q) => {
        const data = await jsonWithTimeout(url.origin, "/api/search?q=" + encodeURIComponent(q) + "&page=1", 2500);
        return (data && data.items) || [];
      },
      liveUsed: async (q) => {
        const data = await jsonWithTimeout(url.origin, "/api/used?q=" + encodeURIComponent(q), 2500);
        return (data && data.items) || [];
      }
    });

    const assetRes = await env.ASSETS.fetch(new Request(url.origin + "/index.html"));
    if (!assetRes.ok) return next();
    const html = await assetRes.text();
    const body = rewriteHead(html, meta, url.toString());

    return new Response(request.method === "HEAD" ? null : body, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=0, must-revalidate",
        "x-kd-share": meta.kind || "none"
      }
    });
  } catch {
    return next();
  }
}
