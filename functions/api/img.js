// 외부 이미지 경량화 프록시 — GET /api/img?url=<인코딩한 이미지 주소>&w=420&q=80
//
// 기본은 업스트림을 **한 번만** 받아 그대로 스트리밍하고 24시간 엣지 캐시합니다(첫 바이트까지 가장 짧음).
// 원본이 큰 개인 전문몰은 `?resize=1`을 붙이면 Cloudflare Image Resizing(cf.image)으로 w·q 만큼 줄여 받습니다.
// (2026-12-08: 무료 플랜에서 1차 리사이징 시도 → 실패 → 원본 재요청의 이중 왕복이 3초 지연의 원인이었습니다.
//  그래서 리사이징은 명시 요청 시에만 시도하고, 실패하면 재요청 없이 원본을 그대로 흘려보냅니다.)
//
// 보안(SSRF 방어·오픈 프록시 방지):
//  - http/https 만, 기본 포트(80/443)만
//  - 사설·예약 IP(10/8 · 172.16/12 · 192.168/16 · 127/8 · 169.254/16 · 100.64/10 · 0/8 · 224/4 이상),
//    localhost·*.local·*.internal·메타데이터 호스트, 숫자만 있는 호스트(10진 표기 IP) 차단
//  - 자기 자신(/api/)을 부르는 재귀 차단
//  - 응답이 image/* 가 아니면(HTML·스크립트 등) 415 — 오픈 프록시로 악용되지 않게
//  - SVG(image/svg+xml)는 우리 도메인에서 스크립트가 돌 수 있어 거부
//  - IP당 분당 요청 수 제한, CSP sandbox 로 이미지 외 동작 차단

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const MAX_URL_LEN = 2048;
const FETCH_MS = 5000;
const MAX_BYTES = 16 * 1024 * 1024; // 원본 스트리밍 상한
const IMG_CC = "public, max-age=86400";
const IMG_CACHE_TTL_S = 86400;
const RATE_LIMIT = 300; // 분당 IP당 요청 수

const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "content-security-policy": "default-src 'none'; sandbox"
};
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-allow-headers": "Content-Type, Accept"
};

const BLOCKED_HOSTS = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata",
  "metadata.google.internal",
  "metadata.goog",
  "instance-data",
  "kubernetes.default",
  "kubernetes.default.svc"
]);

function json(status, payload, extra) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: Object.assign(
      { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
      SECURITY_HEADERS,
      CORS,
      extra || {}
    )
  });
}

// 사설·예약 대역 IPv4 리터럴이면 true. (IP 리터럴이 아니면 null)
function privateIPv4(host) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return null;
  const p = m.slice(1).map(Number);
  if (p.some((n) => n > 255)) return true;
  const [a, b, c] = p;
  if (a === 0 || a === 10 || a === 127) return true; // 0/8 · 사설 · 루프백
  if (a === 169 && b === 254) return true; // 링크로컬(클라우드 메타데이터 169.254.169.254)
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // 문서·예약
  if (a === 198 && (b === 18 || b === 19)) return true; // 벤치마크
  if (a >= 224) return true; // 멀티캐스트·브로드캐스트·예약
  return false;
}

// 허용할 수 있는 이미지 출처인지 검사합니다. 통과하면 정규화된 URL, 아니면 {error}.
function safeTarget(raw, selfOrigin) {
  const s = String(raw == null ? "" : raw).trim();
  if (!s || s.length > MAX_URL_LEN) return { error: "missing_url" };
  let u;
  try {
    u = new URL(s);
  } catch (e) {
    return { error: "bad_url" };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { error: "bad_scheme" };
  if (u.username || u.password) return { error: "bad_url" };
  if (u.port && u.port !== "80" && u.port !== "443") return { error: "bad_port" };

  let host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (host.startsWith("[") && host.endsWith("]")) host = host.slice(1, -1); // IPv6 리터럴
  if (!host) return { error: "bad_host" };
  if (BLOCKED_HOSTS.has(host)) return { error: "blocked_host" };
  if (/\.(localhost|local|internal|localdomain|home\.arpa)$/.test(host)) return { error: "blocked_host" };
  if (/^(localhost|127\.|0\.|169\.254\.|\[?::1\]?$)/.test(host)) return { error: "blocked_host" };
  // IPv6 리터럴은 공인 주소 판별이 까다로워 전부 막습니다(이미지 CDN 용도로 쓸 일이 없음).
  if (host.includes(":")) return { error: "blocked_host" };
  if (host.indexOf(".") === -1) return { error: "blocked_host" }; // 단일 라벨(내부망)·숫자 10진 IP
  const priv = privateIPv4(host);
  if (priv === true) return { error: "blocked_host" };
  if (priv === null && /^[\d.]+$/.test(host)) return { error: "blocked_host" };
  // 우리 사이트 API 를 다시 부르는 재귀 요청 차단
  if (selfOrigin && u.origin === selfOrigin && /^\/api\//.test(u.pathname)) return { error: "self_url" };
  if (!u.pathname || u.pathname === "/") return { error: "bad_url" };

  return { url: u };
}

function intIn(value, min, max, fallback) {
  const n = parseInt(String(value == null ? "" : value), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// 클라이언트가 받을 수 있는 포맷(캐시 키 분리용) — AVIF 를 못 읽는 브라우저에 AVIF 를 주지 않습니다.
function formatClass(accept) {
  const a = String(accept || "").toLowerCase();
  if (a.includes("image/avif")) return "avif";
  if (a.includes("image/webp")) return "webp";
  return "any";
}

// isolate 단위 IP 레이트리밋(래퍼 functions/api/[[path]].js 와 같은 방식).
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

// ── 에누리 상품 사진 404 되살리기 (2026-12-09) ──────────────────────────────
// 에누리 검색 JSON-LD 의 image(photo3.enuri.info/data/images/service/big/…/
// <카탈로그ID>.jpg)는 신규 카탈로그에서 자주 404 입니다. 같은 상품의 에누리 카탈로그
// 페이지(price.enuri.com/catalog/<ID>)에는 og:image 로 실제 사진(img.danuri.io/…webp)이
// 들어 있어, 원본이 죽었을 때 그것으로 대신 받아 옵니다.
// (예: 레고 43298 = /big/148939000/148939651.jpg → 404, og:image 는 200)
const ENURI_PHOTO_HOST_RE = /^(?:photo\d*\.enuri\.info|image\.enuri\.info|img\.enuri\.info)$/i;
const ENURI_CATALOG_ID_RE = /\/(\d{6,12})\.(?:jpe?g|png|webp)$/i;
// 같은 상품(피드 AD·상품 카드·상세)이 여러 번 불려도 카탈로그 페이지는 한 번만 받도록 isolate 메모리에 둡니다.
const CATALOG_IMG_MEM = new Map();
const CATALOG_IMG_TTL = 3600000;

function enuriCatalogId(target) {
  if (!ENURI_PHOTO_HOST_RE.test(target.hostname)) return "";
  const m = ENURI_CATALOG_ID_RE.exec(target.pathname);
  return m ? m[1] : "";
}

function ogImageFromHtml(html) {
  // <meta property="og:image" content="…"> — 속성 순서가 뒤집힌 경우도 함께 봅니다.
  const tags = String(html || "").match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    if (!/og:image/i.test(tag) || /og:image:(?:width|height|alt|type)/i.test(tag)) continue;
    const c = tag.match(/content=["']([^"']+)["']/i);
    if (c && /^https:\/\//i.test(c[1])) return c[1].replace(/&amp;/g, "&");
  }
  return "";
}

async function healEnuriPhoto(target) {
  const id = enuriCatalogId(target);
  if (!id) return null;
  let imgUrl = "";
  const memo = CATALOG_IMG_MEM.get(id);
  if (memo && Date.now() - memo.t < CATALOG_IMG_TTL) imgUrl = memo.u;
  if (!imgUrl) {
    // 카탈로그 페이지(300~450KB)가 느릴 때를 감안해 조금 더 기다립니다.
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(`https://price.enuri.com/catalog/${id}`, {
        headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", "Accept-Language": "ko-KR,ko;q=0.9" },
        redirect: "follow",
        signal: ctrl.signal,
        cf: { cacheEverything: true, cacheTtl: IMG_CACHE_TTL_S }
      });
      if (r.ok) imgUrl = ogImageFromHtml(await r.text());
    } catch (e) {
      imgUrl = "";
    } finally {
      clearTimeout(timer);
    }
    if (imgUrl) {
      if (CATALOG_IMG_MEM.size > 400) CATALOG_IMG_MEM.clear();
      CATALOG_IMG_MEM.set(id, { u: imgUrl, t: Date.now() });
    }
  }
  if (!imgUrl) return null;
  let img;
  try {
    img = new URL(imgUrl);
  } catch (e) {
    return null;
  }
  if (img.protocol !== "https:") return null;
  // 엣지에서는 img.danuri.io 가 504 를 주는 파일(.jpeg)이 있습니다. 그때는 브라우저(국내 회선)가
  // 직접 받도록 주소만 넘겨 줍니다 — 302 는 <img> 가 그대로 따라갑니다.
  try {
    const r = await fetchUpstream(img, null);
    if (r && r.ok) return { res: r };
  } catch (e) {
    /* 아래에서 리다이렉트로 넘김 */
  }
  return { redirect: img.href };
}

async function fetchUpstream(target, cfExtra) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_MS);
  try {
    const init = {
      headers: {
        "User-Agent": UA,
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
        // 쿠팡 CDN·일부 쇼핑몰은 Referer가 없으면 403을 돌려줍니다 → 원본 사이트 주소를 붙입니다.
        Referer: target.origin + "/"
      },
      redirect: "follow",
      signal: ctrl.signal,
      // 엣지에서 24시간 캐시(같은 주소는 업스트림을 다시 부르지 않음).
      cf: Object.assign({ cacheEverything: true, cacheTtl: IMG_CACHE_TTL_S }, cfExtra || {})
    };
    return await fetch(target.href, init);
  } finally {
    clearTimeout(timer);
  }
}

// 프록시가 받지 못한 사진은 브라우저가 직접 받도록 넘깁니다(302). <img> 는 리다이렉트를 그대로 따라갑니다.
function redirectTo(href, upstreamStatus) {
  return new Response(null, {
    status: 302,
    headers: Object.assign(
      {
        location: href,
        "cache-control": "public, max-age=1800",
        "x-kd-img": "redirect",
        "x-kd-img-upstream": String(upstreamStatus || "")
      },
      SECURITY_HEADERS,
      CORS
    )
  });
}

function imageResponse(upstream, extra) {
  const ct = String(upstream.headers.get("content-type") || "").toLowerCase();
  const headers = new Headers();
  headers.set("content-type", ct || "application/octet-stream");
  headers.set("cache-control", IMG_CC);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  headers.set("vary", "Accept");
  for (const [k, v] of Object.entries(extra || {})) headers.set(k, v);
  const len = upstream.headers.get("content-length");
  if (len) headers.set("content-length", len);
  return new Response(upstream.body, { status: 200, headers });
}

export async function onRequest(context) {
  // 어떤 이유로든 함수가 던져서 Cloudflare 자체 502 페이지가 뜨는 일이 없도록 마지막 안전망을 둡니다.
  try {
    return await handle(context);
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: "internal_error" }), {
      status: 404,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  }
}

async function handle(context) {
  const { request } = context;
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: Object.assign({}, SECURITY_HEADERS, CORS) });
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return json(405, { ok: false, error: "method_not_allowed" }, { allow: "GET, HEAD, OPTIONS" });
  }

  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "";
  if (rateLimited(ip)) {
    return json(429, { ok: false, error: "too_many_requests" }, { "retry-after": "30" });
  }

  const checked = safeTarget(url.searchParams.get("url"), url.origin);
  if (!checked.url) {
    return json(checked.error === "missing_url" ? 400 : 403, { ok: false, error: checked.error }, {
      usage: "/api/img?url=<이미지 주소>&w=420&q=80"
    });
  }
  const target = checked.url;
  const w = intIn(url.searchParams.get("w") || url.searchParams.get("width"), 32, 1600, 420);
  const q = intIn(url.searchParams.get("q") || url.searchParams.get("quality"), 40, 95, 80);
  const wantResize = String(url.searchParams.get("resize") || "") === "1";
  const fmt = formatClass(request.headers.get("accept"));

  // 엣지 캐시: 같은 원본·같은 폭·같은 지원 포맷이면 업스트림을 다시 부르지 않습니다(0.01초대).
  const keyUrl =
    `${url.origin}/__kd_img?u=${encodeURIComponent(target.href)}&w=${w}&q=${q}&f=${fmt}&r=${wantResize ? 1 : 0}&v=2`;
  const cacheKey = new Request(keyUrl, { method: "GET" });
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const cacheable = request.method === "GET";
  if (cacheable && cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) {
        const out = new Response(hit.body, hit);
        out.headers.set("x-kd-img-cache", "HIT");
        return out;
      }
    } catch (e) {
      /* 캐시 조회 실패는 그대로 새로 받습니다. */
    }
  }

  let upstream = null;
  let resized = false;
  let healedFrom = "";

  // 리사이징은 `?resize=1` 명시 요청에서만 1회 시도합니다(이중 왕복 · 3초 지연 방지).
  // 실패하거나 리사이징을 못 쓰는 플랜이면 같은 응답의 본문(원본)을 그대로 씁니다 — 재요청 없음.
  if (wantResize) {
    try {
      const r = await fetchUpstream(target, {
        image: { width: w, fit: "scale-down", quality: q, format: "auto" }
      });
      if (r) {
        const resizeErr = String(r.headers.get("cf-resized") || "");
        resized = r.ok && !/^err=/i.test(resizeErr);
        if (r.ok) upstream = r;
      }
    } catch (e) {
      upstream = null;
    }
  }
  if (!upstream) {
    try {
      upstream = await fetchUpstream(target, null);
    } catch (e) {
      const aborted = e && (e.name === "AbortError" || /abort/i.test(String(e.message || "")));
      return json(aborted ? 504 : 502, { ok: false, error: aborted ? "upstream_timeout" : "upstream_error" });
    }
  }
  if (!upstream.ok) {
    // 원본이 죽은 에누리 상품 사진이면 카탈로그 대표사진(og:image)으로 다시 시도합니다.
    const before = upstream.status;
    const healed = await healEnuriPhoto(target);
    if (healed && healed.res && healed.res.ok) {
      upstream = healed.res;
      healedFrom = "enuri-catalog";
    } else if (healed && healed.redirect) {
      return redirectTo(healed.redirect, before);
    } else if (before === 451 || before === 403 || before === 429 || before >= 500) {
      // 해외 IP 지역차단(451)·핫링크 차단(403)·우리 엣지 한도/장애(429·5xx)는 사용자 브라우저가
      // 원본을 직접 받으면 정상인 경우가 많습니다. 프록시 대신 주소만 넘깁니다.
      return redirectTo(target.href, before);
    } else {
      // 업스트림이 4xx/5xx를 주면 우리도 짧은 JSON 오류로 돌려보내고, 브라우저 <img>는 onerror → 폴백으로 넘어갑니다.
      return json(404, { ok: false, error: "upstream_error" }, { "x-kd-img-upstream": String(before) });
    }
  }

  const ct = String(upstream.headers.get("content-type") || "").toLowerCase();
  if (!ct.startsWith("image/")) {
    // HTML·스크립트를 우리 도메인에서 내보내면 오픈 프록시·XSS 가 되므로 거부합니다.
    return json(415, { ok: false, error: "not_an_image" });
  }
  if (ct.startsWith("image/svg")) {
    // SVG 는 스크립트를 품을 수 있어 우리 도메인에서 내보내지 않습니다.
    return json(415, { ok: false, error: "unsupported_format" });
  }
  const declared = Number(upstream.headers.get("content-length")) || 0;
  if (declared > MAX_BYTES) {
    return json(413, { ok: false, error: "image_too_large" }, { "x-kd-img-bytes": String(declared) });
  }

  const out = imageResponse(upstream, {
    "x-kd-img": healedFrom ? "healed" : resized ? "resized" : "original",
    ...(healedFrom ? { "x-kd-heal": healedFrom } : {}),
    "x-kd-img-host": target.hostname,
    "x-kd-img-cache": cacheable && cache ? "MISS" : "OFF"
  });

  if (cacheable && cache) {
    try {
      const copy = new Response(out.clone().body, out);
      copy.headers.set("cache-control", `public, max-age=${IMG_CACHE_TTL_S}`);
      const put = cache.put(cacheKey, copy).catch(() => {});
      if (typeof context.waitUntil === "function") context.waitUntil(put);
    } catch (e) {
      /* 캐시 저장 실패는 응답에 영향 없음 */
    }
  }

  if (request.method === "HEAD") {
    return new Response(null, { status: 200, headers: out.headers });
  }
  return out;
}
