/* Cloudflare Pages Function — /go?u=<상품 URL>
 *
 * 애드픽 BIZ(2026-12-11 매체 승인) 커미션 링크를 "클릭 시점"에 만들어 302로 넘깁니다.
 *
 * 왜 클릭 시점인가:
 *  · 애드픽 /link API 는 분당 60회 제한이고, 상세·검색 응답을 만들 때 몰마다 부르면
 *    크롤러 유입 한 번에 제한을 넘겨 렌더가 느려집니다(무료 티어 CPU 10ms).
 *  · 링크는 같은 상품 URL 이면 항상 같은 값이라 한 번 만들면 캐시로 재사용합니다.
 *  · API 가 죽거나 제한에 걸리면 링크프라이스(승인 몰·데스크톱)로, 그다음 원본 URL 로
 *    내려가므로 클릭이 죽은 링크로 새지 않습니다(제휴 수익 누수 0원 원칙).
 *
 * 어느 몰을 애드픽으로 보내는지는 api/_affiliate.js 의 ADPICK_MALLS 한 곳에서 정합니다.
 * (요율 비교: 2026-12-11 링크프라이스 머천트 목록 '최대 %' vs 애드픽 콘솔 커미션)
 */

import { adpickMallForHost, adpickPlan, linkpriceGate, linkpriceMallForHost } from "../api/_affiliate.js";

// ── 봇 클릭 차단 (2026-12-27) ────────────────────────────────────────────────
// 정적 SEO 페이지(/p/·/deal/·/zone/…)와 앱의 제휴 링크는 모두 이 /go 를 거칩니다.
// 검색·AI 크롤러가 href 를 따라와도 lpweb.kr/click.php(링크프라이스)나 애드픽 커미션 링크로
// 넘기지 않고 204 로 끊습니다(하루 700~900건 봇 '클릭' → 0건).
// 사람 브라우저(아이폰 사파리·안드로이드 크롬·카카오톡/네이버 인앱)는 그대로 통과합니다.
const BOT_UA_RE = /(googlebot|googleother|google-extended|google-inspectiontool|storebot-google|adsbot-google|mediapartners-google|feedfetcher-google|bingbot|bingpreview|adidxbot|msnbot|yandex|baiduspider|duckduckbot|slurp|yeti|naverbot|daumoa|daum\/4|facebookexternalhit|facebookcatalog|facebot|twitterbot|telegrambot|slackbot|discordbot|linkedinbot|embedly|pinterestbot|whatsapp|skypeuripreview|applebot|petalbot|gptbot|oai-searchbot|chatgpt-user|claudebot|claude-web|anthropic-ai|perplexitybot|ccbot|bytespider|amazonbot|cohere-ai|meta-externalagent|ia_archiver|semrushbot|ahrefsbot|mj12bot|dotbot|screaming ?frog|headlesschrome|phantomjs|puppeteer|playwright|scrapy|python-requests|python-urllib|aiohttp|httpx|curl\/|wget\/|go-http-client|java\/|libwww-perl|node-fetch|undici|axios\/|postmanruntime|insomnia|bot[/;)]|spider|crawler|crawling)/i;
const BROWSER_UA_RE = /Mozilla\/|Opera\/|Dalvik\/|AppleWebKit/i;

function looksLikeBot(request) {
  const ua = request.headers.get("user-agent") || "";
  if (!ua || !BROWSER_UA_RE.test(ua) || BOT_UA_RE.test(ua)) return true;
  const dest = (request.headers.get("sec-fetch-dest") || "").toLowerCase();
  const mode = (request.headers.get("sec-fetch-mode") || "").toLowerCase();
  const purpose = (request.headers.get("sec-purpose") || request.headers.get("purpose") || "").toLowerCase();
  if (dest && dest !== "document") return true;      // fetch·iframe·img·script 등
  if (mode && mode !== "navigate") return true;
  if (purpose.includes("prefetch") || purpose.includes("prerender")) return true;
  return false;
}

function botBlocked() {
  // 204: 내용도 Location 도 없음 → 링크프라이스·애드픽 어디에도 도달하지 않습니다.
  return new Response(null, {
    status: 204,
    headers: {
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "x-content-type-options": "nosniff",
      "x-kd-bot": "1"
    }
  });
}

const API_BASE = "https://biz.adpick.co.kr/api/";
const LINK_TTL_S = 7 * 24 * 60 * 60; // 커미션 링크 캐시 7일 (같은 URL → 같은 링크)
const API_TIMEOUT_MS = 1500; // 사용자를 기다리게 하는 상한. 넘으면 폴백으로 바로 보냅니다.
const API_BUDGET_PER_MIN = 45; // 애드픽 제한 60회/분보다 낮게 잡은 안전선(isolate 단위 근사치)

const MEM = new Map(); // url -> { link, at } (isolate 메모리 캐시)
const MEM_MAX = 500;
let windowSlot = 0;
let windowCount = 0;

function budgetLeft() {
  const slot = Math.floor(Date.now() / 60000);
  if (slot !== windowSlot) {
    windowSlot = slot;
    windowCount = 0;
  }
  windowCount += 1;
  return windowCount <= API_BUDGET_PER_MIN;
}

function redirect(location, extra) {
  return new Response(null, {
    status: 302,
    headers: Object.assign(
      {
        location,
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
        "x-robots-tag": "noindex, nofollow",
        "x-content-type-options": "nosniff"
      },
      extra || {}
    )
  });
}

function looksLikeAffiliateLink(link) {
  try {
    const u = new URL(link);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    return host === "bitl.bz" || host === "link.adpick.co.kr" || host.endsWith(".adpick.co.kr");
  } catch (e) {
    return false;
  }
}

function cacheKeyFor(target) {
  return new Request("https://kidultdrop.com/__adpick?u=" + encodeURIComponent(target), { method: "GET" });
}

async function readCache(target) {
  const hit = MEM.get(target);
  if (hit && Date.now() - hit.at < 60 * 60 * 1000) return hit.link;
  if (typeof caches === "undefined" || !caches.default) return "";
  try {
    const res = await caches.default.match(cacheKeyFor(target));
    if (!res) return "";
    const link = (await res.text()).trim();
    if (!looksLikeAffiliateLink(link)) return "";
    if (MEM.size >= MEM_MAX) MEM.clear();
    MEM.set(target, { link, at: Date.now() });
    return link;
  } catch (e) {
    return "";
  }
}

async function writeCache(target, link) {
  if (MEM.size >= MEM_MAX) MEM.clear();
  MEM.set(target, { link, at: Date.now() });
  if (typeof caches === "undefined" || !caches.default) return;
  try {
    await caches.default.put(
      cacheKeyFor(target),
      new Response(link, { headers: { "content-type": "text/plain", "cache-control": `public, max-age=${LINK_TTL_S}` } })
    );
  } catch (e) {
    /* 캐시 저장 실패는 이번 클릭에 영향 없음 */
  }
}

async function fetchAdpickLink(env, target, mallKey) {
  const key = env && env.ADPICK_API_KEY;
  if (!key) return "";
  if (!budgetLeft()) return "";
  const api =
    API_BASE +
    encodeURIComponent(key) +
    "/link?url=" +
    encodeURIComponent(target) +
    "&p_data=" +
    encodeURIComponent("kd-" + String(mallKey || "").slice(0, 12));
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), API_TIMEOUT_MS);
  try {
    const res = await fetch(api, { signal: ctrl.signal, headers: { accept: "application/json" } });
    if (!res.ok) return ""; // 403(분당 제한) · 401(키 오류) · 5xx → 폴백
    const data = await res.json();
    const link = data && data.success && data.data && data.data.commissionlink;
    if (typeof link !== "string" || !looksLikeAffiliateLink(link)) return "";
    return link;
  } catch (e) {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  }
  // 봇이면 여기서 끝: 커미션 링크 생성(애드픽 API)·lpweb 302 모두 하지 않습니다.
  if (looksLikeBot(request)) return botBlocked();

  const url = new URL(request.url);
  const raw = url.searchParams.get("u") || "";
  let dest;
  try {
    dest = new URL(raw);
  } catch (e) {
    return new Response("Bad Request", { status: 400, headers: { "cache-control": "no-store" } });
  }
  // 열린 리다이렉트 방지: 우리가 링크를 만드는 몰의 상품 URL 만 통과시킵니다.
  if (!/^https?:$/.test(dest.protocol) || dest.username || dest.password) {
    return new Response("Bad Request", { status: 400, headers: { "cache-control": "no-store" } });
  }
  dest.hash = "";
  const mall = adpickMallForHost(dest.hostname);
  // 2026-12-27: 정적 페이지의 lpweb 직접 링크를 /go?u= 로 옮기면서 링크프라이스 승인 몰도 받습니다.
  const lpSlug = mall ? "" : linkpriceMallForHost(dest.hostname);
  if (!mall && !lpSlug) {
    return new Response("Bad Request", { status: 400, headers: { "cache-control": "no-store" } });
  }

  const ua = request.headers.get("user-agent") || "";
  const isMobile = /iPhone|iPad|iPod|Android|Mobile|Windows Phone|IEMobile/i.test(ua);
  const target = dest.toString();
  const forceLp = url.searchParams.get("aff") === "lp"; // 오늘 쓰던 링크프라이스 게이트 유지
  const is11Search = /(^|\.)11st\.co\.kr$/i.test(dest.hostname) && /\/Search\.tmall|\/search\//i.test(dest.pathname);

  let location = "";
  let aff = "direct";
  if (is11Search) {
    // 11번가 '검색' 주소는 애드픽이 아니라 링크프라이스 게이트로(검색어 유지) — api/_affiliate.js 와 같은 규칙
    location = linkpriceGate("11st", target);
    aff = "lp";
  } else if (lpSlug) {
    // 링크프라이스 승인 몰(정적 /p/·/deal/ 링크) — 모바일에서 게이트가 403 인 halfclub1 만 직결
    if (isMobile && lpSlug === "halfclub1") location = target;
    else {
      location = linkpriceGate(lpSlug, target);
      aff = "lp";
    }
  } else if (forceLp && mall && mall.lp && (mall.mobileLp || !isMobile)) {
    location = linkpriceGate(mall.lp, target);
    aff = "lp";
  } else {
    // 기존 애드픽 경로 (2026-12-11 — 변경 없음)
    const plan = adpickPlan(mall, isMobile);
    if (plan.provider === "adpick") {
      location = (await readCache(target)) || (await fetchAdpickLink(env, target, mall.key));
      if (location) await writeCache(target, location);
    }
    if (location) aff = "adpick";
    if (!location) {
      // 폴백 1: 링크프라이스(승인 몰이고, 이 기기에서 게이트가 상품을 열어 주는 경우)
      if (mall.lp && (mall.mobileLp || !isMobile)) {
        location = linkpriceGate(mall.lp, target);
        aff = "lp";
      }
    }
    if (!location) location = target; // 폴백 2: 원본 상품 URL (추적은 없지만 클릭은 살아 있음)
  }

  // 링크프라이스 게이트로 보낼 때는 오늘 직접 링크를 누를 때와 같은 Referer(https://kidultdrop.com/)가
  // 전달되게 strict-origin-when-cross-origin 을 씁니다. (기존 /go 의 no-referrer 는 애드픽 그대로)
  const extra = { "x-kd-aff": aff };
  if (aff === "lp") extra["referrer-policy"] = "strict-origin-when-cross-origin";
  return redirect(location, extra);
}
