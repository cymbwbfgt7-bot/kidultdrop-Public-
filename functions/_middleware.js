/* Cloudflare Pages 미들웨어 — 공유 링크(?q= · ?used= · ?store= · ?cal=)로 들어온 문서 요청만
   <head> 의 og 태그를 그 상품/매장/일정 것으로 바꿔 내려보냅니다. 나머지 요청은 그대로 통과합니다.

   로컬 시안 단계라 배포하지 않았습니다. 배포할 때는 이 파일과 _og.js, data/og-index.json 만 있으면 됩니다.
   색인에 없는 라이브 상품은 /api/search 를 2.5초 예산으로 한 번 더 조회합니다(엣지 캐시 600초). */

import { resolveShareMeta, rewriteHead, hasShareParams } from "./_og.js";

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

export async function onRequest(context) {
  const { request, next, env } = context;
  const url = new URL(request.url);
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
