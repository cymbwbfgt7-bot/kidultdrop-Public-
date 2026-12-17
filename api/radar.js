// 급매 레이더 서버 스냅샷 — /api/radar?cat=lego
//
// 하는 일
//   · 카테고리별 대표 키워드(assets/radar-core.js 의 CATS)를 중고 3사(/api/used)에서 모아
//     '같은 물건 중앙값보다 15% 이상 싼' 매물만 골라 둔 스냅샷을 돌려줍니다.
//   · 스냅샷은 Cloudflare Cache API(+ isolate 메모리)에 12분 보관합니다. 그래서 /radar/ 화면은
//     첫 방문 뒤부터 0.1~0.3초에 뜹니다. (다른 콜로에서 처음 여는 경우엔 비어 있는 응답이 오고,
//     화면은 실시간 경로로 넘어가며, 이 요청이 뒤에서 스냅샷을 채웁니다.)
//   · 판정 규칙은 브라우저와 같은 파일(assets/radar-core.js)을 씁니다 — 화면과 서버가 어긋나지 않게.
//
// 비용
//   · 스냅샷이 신선하면 상류 호출 0회. 갱신할 때만 카테고리당 키워드 3~5개(/api/used, 엣지 캐시 90초)를 부릅니다.

import { CATS, REAL_CATS, dealsOf, cleanItems, mixDeals } from "../assets/radar-core.js";
import { harden, methodAllowed, cleanText } from "./_security.js";

const TTL_MS = 12 * 60 * 1000;      // 신선 구간 — 이 안이면 상류를 다시 부르지 않습니다.
const STALE_MS = 6 * 60 * 60 * 1000; // 이 안이면 옛 스냅샷이라도 즉시 돌려주고 뒤에서 갱신합니다.
const REFRESH_BUDGET_MS = 16000;     // waitUntil 안에서 상류를 기다려 줄 상한
const KEYWORD_CONCURRENCY = 4;
const SHOW_MAX = 18;

const MEM = new Map();
const INFLIGHT = new Set();

function catById(id) {
  return REAL_CATS.find((c) => c.id === id) || null;
}

/* 판정 규칙·키워드가 바뀌면 이 값을 올립니다. 이전 규격 스냅샷은 자동으로 무시됩니다. */
const RADAR_SNAP_VERSION = 2;

function cacheKeyUrl(cat) {
  return "https://kidultdrop.com/__kd_radar?v=" + RADAR_SNAP_VERSION + "&cat=" + encodeURIComponent(cat);
}

async function readSnap(cat) {
  const hit = MEM.get(cat);
  if (hit && Date.now() - hit.at < STALE_MS) return hit;
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const r = await caches.default.match(new Request(cacheKeyUrl(cat)));
      if (r) {
        const d = await r.json();
        if (d && d.cat === cat && Array.isArray(d.deals) && Date.now() - (d.at || 0) < STALE_MS) {
          MEM.set(cat, d);
          return d;
        }
      }
    }
  } catch (e) { /* 캐시를 못 읽으면 새로 모읍니다. */ }
  return hit || null;
}

async function writeSnap(snap) {
  MEM.set(snap.cat, snap);
  try {
    if (typeof caches !== "undefined" && caches.default) {
      await caches.default.put(
        new Request(cacheKeyUrl(snap.cat)),
        new Response(JSON.stringify(snap), {
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "public, max-age=" + Math.floor(STALE_MS / 1000)
          }
        })
      );
    }
  } catch (e) { /* 저장 실패는 응답에 영향 없음 */ }
}

async function fetchKeyword(origin, kw, deadline) {
  if (Date.now() > deadline) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(origin + "/api/used?q=" + encodeURIComponent(kw), {
      headers: { accept: "application/json", "user-agent": "kd-radar/1.0" },
      signal: ctrl.signal
    });
    if (!r.ok) return null;
    const d = await r.json();
    return cleanItems((d && d.items) || [], kw);
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* 카테고리 하나를 모아서 스냅샷을 만듭니다. 예산을 넘기면 그때까지 모은 것으로 만듭니다. */
async function buildCat(cat, origin, budgetMs) {
  const deadline = Date.now() + (budgetMs || REFRESH_BUDGET_MS);
  const kws = (cat.kws || []).slice();
  const pool = [];
  const seen = new Set();
  let next = 0;
  let ok = 0;
  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= kws.length) return;
      if (Date.now() > deadline) return;
      const items = await fetchKeyword(origin, kws[i], deadline);
      if (!items) continue;
      ok++;
      for (const it of items) {
        const k = (it.platform || "") + "|" + (it.id || it.url);
        if (seen.has(k)) continue;
        seen.add(k);
        pool.push(it);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(KEYWORD_CONCURRENCY, kws.length) }, worker));
  const deals = dealsOf(pool, { cat: cat.id });
  return {
    cat: cat.id,
    at: Date.now(),
    items: pool.length,
    keywords: kws.length,
    fetched: ok,
    deals,
    partial: ok < kws.length
  };
}

function refresh(cat, origin, budgetMs) {
  if (INFLIGHT.has(cat.id)) return Promise.resolve();
  INFLIGHT.add(cat.id);
  return buildCat(cat, origin, budgetMs)
    .then((snap) => {
      if (snap.fetched > 0) return writeSnap(snap);
      return null;
    })
    .catch(() => null)
    .finally(() => INFLIGHT.delete(cat.id));
}

function pack(res, payload) {
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "public, s-maxage=60, stale-while-revalidate=120");
  res.status(200).json(payload);
  return payload;
}

export default async function handler(req, res) {
  harden(res);
  if (!methodAllowed(req, res, ["GET"])) return;

  const waitUntil = typeof req.waitUntil === "function" ? req.waitUntil : null;
  const keep = (p) => {
    const safe = Promise.resolve(p).catch(() => {});
    if (waitUntil) {
      try { waitUntil(safe); return; } catch (e) { /* waitUntil 미지원 */ }
    }
    safe.catch(() => {});
  };

  const host = String((req.headers && (req.headers.host || req.headers.Host)) || "kidultdrop.com").replace(/[^0-9a-zA-Z.\-:]/g, "");
  const origin = "https://" + host;
  const catId = cleanText(req.query && req.query.cat, 24) || "all";

  /* ── 전체 탭: 카테고리 스냅샷을 모아서 고르게 섞습니다 ── */
  if (catId === "all") {
    const snaps = await Promise.all(REAL_CATS.map((c) => readSnap(c.id)));
    const have = snaps.filter(Boolean);
    const missing = REAL_CATS.filter((c, i) => !snaps[i] || Date.now() - snaps[i].at > TTL_MS);
    if (!have.length) {
      keep(Promise.all(missing.slice(0, 3).map((c) => refresh(c, origin))));
      return pack(res, { ok: true, cat: "all", at: 0, total: 0, items: [], warming: true, partial: true });
    }
    if (missing.length) keep(Promise.all(missing.slice(0, 3).map((c) => refresh(c, origin))));
    const groups = have.map((s) => ({ cat: s.cat, deals: s.deals || [] }));
    const items = mixDeals(groups, SHOW_MAX, 4);
    return pack(res, {
      ok: true,
      cat: "all",
      at: Math.min.apply(null, have.map((s) => s.at || 0)),
      total: have.reduce((a, s) => a + (s.items || 0), 0),
      items,
      partial: missing.length > 0
    });
  }

  /* ── 카테고리 탭 ── */
  const cat = catById(catId);
  if (!cat) return pack(res, { ok: false, error: "unknown_category", cat: catId, items: [] });

  const snap = await readSnap(cat.id);
  if (snap && Date.now() - snap.at < TTL_MS) {
    return pack(res, { ok: true, cat: cat.id, at: snap.at, total: snap.items || 0, items: snap.deals || [], partial: !!snap.partial });
  }
  if (snap) {
    keep(refresh(cat, origin));
    return pack(res, { ok: true, cat: cat.id, at: snap.at, total: snap.items || 0, items: snap.deals || [], partial: !!snap.partial });
  }
  keep(refresh(cat, origin));
  return pack(res, { ok: true, cat: cat.id, at: 0, total: 0, items: [], warming: true, partial: true });
}
