// 도감 공유 카드 API — Cloudflare Pages Function
//
// 2026-12-11 신규(시리즈 도감). 기존 Pages Functions 이 쓰는 D1 바인딩(env.SNAPSHOTS)을 그대로
// 재사용하고 표를 스스로 만듭니다(별도 마이그레이션·버킷·키 불필요).
//
//   POST /api/collection?card=1   → 브라우저가 그린 카드 PNG(data URL) + 요약 정보를 보관하고 id 반환
//   GET  /api/collection?card=<id> → 보관된 카드의 요약 정보(디버그·확인용, 이미지 자체는 /api/card-img)
//
// 카드 이미지는 공유 링크(/card/{id})의 og:image 로 그대로 쓰이므로, 저장하는 값은
// "브라우저가 실제로 만든 PNG" 하나뿐입니다. 여기서 가격을 새로 계산하거나 만들지 않습니다.

const MAX_PNG_CHARS = 900 * 1024; // data URL 문자열 기준(D1 행 한도 1MB 아래)
const RATE_PER_HOUR = 40;
const KEEP_DAYS = 180;

const DDL = `CREATE TABLE IF NOT EXISTS share_cards (
  id TEXT PRIMARY KEY,
  png TEXT NOT NULL,
  meta TEXT NOT NULL DEFAULT '{}',
  w INTEGER NOT NULL DEFAULT 0,
  h INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  ip TEXT
)`;

let schemaReady = false;

async function ensureSchema(db) {
  if (schemaReady) return;
  await db.prepare(DDL).run();
  schemaReady = true;
}

function cors(extra) {
  return Object.assign(
    {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer"
    },
    extra || {}
  );
}

function json(body, status, extra) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: cors(Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, extra || {}))
  });
}

function cleanText(v, limit) {
  return String(v == null ? "" : v)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}

function clampInt(v, min, max) {
  var n = Math.round(Number(v) || 0);
  if (!isFinite(n)) return 0;
  return Math.max(min, Math.min(max, n));
}

function safeMeta(m) {
  m = m && typeof m === "object" ? m : {};
  var out = {
    s: cleanText(m.s, 64),
    tag: cleanText(m.tag, 64),
    o: clampInt(m.o, 0, 999),
    t: clampInt(m.t, 1, 999),
    p: clampInt(m.p, 0, 100),
    st: /^\d{4}-\d{2}-\d{2}$/.test(String(m.st || "")) ? String(m.st) : "",
    en: /^\d{4}-\d{2}-\d{2}$/.test(String(m.en || "")) ? String(m.en) : "",
    d: clampInt(m.d, 0, 36500),
    v: clampInt(m.v, 0, 1000000000),
    b: clampInt(m.b, 0, 1000000000),
    u: clampInt(m.u, 0, 9999),
    pr: clampInt(m.pr, 0, 999),
    f: m.f === "story" ? "story" : "feed"
  };
  return out;
}

function newId() {
  var t = Date.now().toString(36);
  var r = "";
  var chars = "abcdefghijkmnpqrstuvwxyz23456789";
  for (var i = 0; i < 7; i++) r += chars[Math.floor(Math.random() * chars.length)];
  return t + r;
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: cors() });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const db = env && env.SNAPSHOTS;
  const id = cleanText(url.searchParams.get("card"), 24);

  if (!id) {
    return json({ ok: true, service: "collection-card", storage: !!db, keys: Object.keys(env || {}).sort() });
  }
  if (!db) return json({ ok: false, error: "not_ready" }, 503);
  try {
    await ensureSchema(db);
    const row = await db.prepare("SELECT id, meta, w, h, created_at FROM share_cards WHERE id = ?1").bind(id).first();
    if (!row) return json({ ok: false, error: "not_found" }, 404);
    let meta = {};
    try { meta = JSON.parse(row.meta || "{}"); } catch (e) {}
    return json({ ok: true, id: row.id, meta: meta, w: Number(row.w) || 0, h: Number(row.h) || 0, created_at: row.created_at });
  } catch (e) {
    return json({ ok: false, error: "internal_error" }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const db = env && env.SNAPSHOTS;
  if (!db) return json({ ok: false, error: "저장소를 준비 중이에요. 잠시 뒤 다시 시도해 주세요." }, 503);
  if (url.searchParams.get("card") !== "1") return json({ ok: false, error: "bad_request" }, 400);

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: "요청을 읽지 못했어요." }, 400);
  }

  const png = String((body && body.png) || "");
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=\s]+$/.test(png)) {
    return json({ ok: false, error: "카드 이미지를 확인하지 못했어요." }, 400);
  }
  if (png.length > MAX_PNG_CHARS) {
    return json({ ok: false, error: "카드 용량이 커요. 조금 작은 크기로 다시 시도해 주세요." }, 413);
  }

  const meta = safeMeta(body && body.meta);
  const w = clampInt(body && body.w, 0, 4000);
  const h = clampInt(body && body.h, 0, 4000);
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const nowIso = new Date().toISOString();

  try {
    await ensureSchema(db);

    // 같은 IP 가 짧은 시간에 카드를 대량 생성하지 못하게 합니다.
    if (ip) {
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const c = await db.prepare("SELECT COUNT(*) AS n FROM share_cards WHERE ip = ?1 AND created_at >= ?2").bind(ip, since).first();
      if (c && Number(c.n) >= RATE_PER_HOUR) {
        return json({ ok: false, error: "잠깐 쉬어 가요. 잠시 뒤 다시 만들 수 있어요." }, 429);
      }
    }

    const id = newId();
    await db
      .prepare("INSERT INTO share_cards (id, png, meta, w, h, created_at, ip) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)")
      .bind(id, png, JSON.stringify(meta), w, h, nowIso, ip)
      .run();

    // 아주 가끔 오래된 카드를 정리합니다(공유 링크는 180일이면 충분).
    if (Math.random() < 0.05) {
      const old = new Date(Date.now() - KEEP_DAYS * 86400000).toISOString();
      try { await db.prepare("DELETE FROM share_cards WHERE created_at < ?1").bind(old).run(); } catch (e) {}
    }

    return json({ ok: true, id, url: url.origin + "/card/" + id });
  } catch (e) {
    return json({ ok: false, error: "저장 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요." }, 500);
  }
}
