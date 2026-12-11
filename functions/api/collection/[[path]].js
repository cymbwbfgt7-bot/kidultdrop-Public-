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

// 도감 공개(다른 사람 도감) — 2026-12-11
//  · 사용자가 '키덜트존에 공개'를 켰을 때만 이 표에 행이 생깁니다. 예시·가짜 유저 도감은 없습니다.
//  · 사진은 저장하지 않고 상품 CDN 주소(thumb)만 보관합니다. 가격은 공개 시점의 화면 값입니다.
const MAX_ENTRIES = 60;
const DOGAM_RATE_PER_HOUR = 12;

const DDL = `CREATE TABLE IF NOT EXISTS share_cards (
  id TEXT PRIMARY KEY,
  png TEXT NOT NULL,
  meta TEXT NOT NULL DEFAULT '{}',
  w INTEGER NOT NULL DEFAULT 0,
  h INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  ip TEXT
)`;

const DDL_DOGAM = `CREATE TABLE IF NOT EXISTS share_dogams (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  nick TEXT NOT NULL DEFAULT '',
  cat TEXT NOT NULL DEFAULT '',
  entries TEXT NOT NULL DEFAULT '[]',
  meta TEXT NOT NULL DEFAULT '{}',
  gal TEXT NOT NULL DEFAULT '',
  edit_key TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  ip TEXT
)`;

let schemaReady = false;

async function ensureSchema(db) {
  if (schemaReady) return;
  await db.prepare(DDL).run();
  try {
    await db.prepare(DDL_DOGAM).run();
  } catch (e) {
    /* 도감 표를 못 만들어도 카드 공유는 계속 동작해야 합니다. */
  }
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

/* ── 공개 도감(다른 사람 도감) ──────────────────────────────── */
function safeEntry(e) {
  if (!e || typeof e !== "object") return null;
  const title = cleanText(e.title, 90);
  if (!title) return null;
  const state = e.state === "own" ? "own" : "wish";
  const thumb = /^https?:\/\//i.test(String(e.thumb || "")) ? String(e.thumb).slice(0, 400) : "";
  return {
    pid: cleanText(e.pid, 80),
    title,
    name: cleanText(e.name, 40),
    thumb,
    cat: cleanText(e.cat, 12),
    state,
    price: clampInt(e.price, 0, 100000000)
  };
}

function safeDogamMeta(m) {
  m = m && typeof m === "object" ? m : {};
  return {
    catLabel: cleanText(m.catLabel, 20),
    owned: clampInt(m.owned, 0, 999),
    total: clampInt(m.total, 0, 999),
    pct: clampInt(m.pct, 0, 100),
    value: clampInt(m.value, 0, 1000000000),
    wish: clampInt(m.wish, 0, 1000000000)
  };
}

function dogamRow(db, id) {
  return db
    .prepare("SELECT id,title,nick,cat,entries,meta,gal,created_at FROM share_dogams WHERE id = ?1")
    .bind(id)
    .first();
}

function rowToDogam(row, withEntries) {
  let entries = [];
  try {
    entries = JSON.parse(row.entries || "[]");
    if (!Array.isArray(entries)) entries = [];
  } catch (e) { entries = []; }
  let meta = {};
  try { meta = JSON.parse(row.meta || "{}") || {}; } catch (e) { meta = {}; }
  const out = {
    id: row.id,
    title: row.title,
    nick: row.nick || "",
    cat: row.cat || "",
    gal: row.gal || "",
    meta,
    count: entries.length,
    thumbs: entries.filter((x) => x && x.thumb).slice(0, 4).map((x) => x.thumb),
    created_at: row.created_at
  };
  if (withEntries) out.entries = entries;
  return out;
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: cors() });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const db = env && env.SNAPSHOTS;
  const id = cleanText(url.searchParams.get("card"), 24);
  const wantList = url.searchParams.get("dogams");
  const dogamId = cleanText(url.searchParams.get("dogam"), 24);

  // 공개 도감 목록·상세 — 실제로 공개한 사용자 도감만 내려갑니다(없으면 빈 배열).
  if (wantList || dogamId) {
    if (!db) {
      if (dogamId) return json({ ok: false, error: "not_ready" }, 503);
      return json({ ok: true, dogams: [], storage: false });
    }
    try {
      await ensureSchema(db);
      if (dogamId) {
        const row = await dogamRow(db, dogamId);
        if (!row) return json({ ok: false, error: "not_found" }, 404);
        return json({ ok: true, dogam: rowToDogam(row, true) });
      }
      const limit = clampInt(url.searchParams.get("limit"), 1, 60) || 30;
      const rows = await db
        .prepare("SELECT id,title,nick,cat,entries,meta,gal,created_at FROM share_dogams ORDER BY created_at DESC LIMIT ?1")
        .bind(limit)
        .all();
      return json({ ok: true, storage: true, dogams: (rows.results || []).map((r) => rowToDogam(r, false)) });
    } catch (e) {
      // 표가 아직 없거나 D1 오류 — 화면은 '아직 공개된 도감이 없어요'로 이어집니다.
      if (dogamId) return json({ ok: false, error: "not_found" }, 404);
      return json({ ok: true, dogams: [], storage: true });
    }
  }

  if (!id) {
    return json({ ok: true, service: "collection-card", storage: !!db });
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
  if (!db) return json({ ok: false, error: "storage_missing", message: "공유 링크 저장소가 아직 연결되지 않았어요." }, 503);

  // ── 도감 공개 ──────────────────────────────────────────────
  if (url.searchParams.get("dogam") === "1") {
    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ ok: false, error: "요청을 읽지 못했어요." }, 400);
    }
    const title = cleanText(body && body.title, 40);
    const nick = cleanText(body && body.nick, 12);
    const cat = cleanText(body && body.cat, 12);
    const gal = cleanText(body && body.gal, 24);
    const entries = (Array.isArray(body && body.entries) ? body.entries : []).slice(0, MAX_ENTRIES).map(safeEntry).filter(Boolean);
    if (!title) return json({ ok: false, error: "도감 제목이 필요해요." }, 400);
    if (!entries.length) return json({ ok: false, error: "공개할 상품이 없어요." }, 400);

    const ip = request.headers.get("CF-Connecting-IP") || "";
    const nowIso = new Date().toISOString();
    try {
      await ensureSchema(db);
      if (ip) {
        const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
        const c = await db.prepare("SELECT COUNT(*) AS n FROM share_dogams WHERE ip = ?1 AND created_at >= ?2").bind(ip, since).first();
        if (c && Number(c.n) >= DOGAM_RATE_PER_HOUR) {
          return json({ ok: false, error: "잠깐 쉬어 가요. 잠시 뒤 다시 공개할 수 있어요." }, 429);
        }
      }
      const id = "d" + newId();
      // 공개를 내릴 때 쓸 열쇠 — 이 브라우저만 알고 있으므로 남의 공개를 건드릴 수 없습니다.
      const key = newId() + newId();
      await db
        .prepare("INSERT INTO share_dogams (id,title,nick,cat,entries,meta,gal,edit_key,created_at,ip) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)")
        .bind(id, title, nick, cat, JSON.stringify(entries), JSON.stringify(safeDogamMeta(body && body.meta)), gal, key, nowIso, ip)
        .run();
      return json({ ok: true, id, key, gal, url: url.origin + "/?dogam=" + id });
    } catch (e) {
      return json({ ok: false, error: "공개하지 못했어요. 잠시 뒤 다시 시도해 주세요." }, 500);
    }
  }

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

// 공개 내리기 — 공개할 때 받은 edit_key 가 맞을 때만 지웁니다.
export async function onRequestDelete(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const db = env && env.SNAPSHOTS;
  const id = cleanText(url.searchParams.get("dogam"), 24);
  const key = cleanText(url.searchParams.get("key"), 40);
  if (!db) return json({ ok: false, error: "not_ready" }, 503);
  if (!id) return json({ ok: false, error: "bad_request" }, 400);
  try {
    await ensureSchema(db);
    const row = await db.prepare("SELECT edit_key FROM share_dogams WHERE id = ?1").bind(id).first();
    if (!row) return json({ ok: true, removed: 0 });
    if (!key || String(row.edit_key || "") !== key) return json({ ok: false, error: "forbidden" }, 403);
    await db.prepare("DELETE FROM share_dogams WHERE id = ?1").bind(id).run();
    return json({ ok: true, removed: 1 });
  } catch (e) {
    return json({ ok: false, error: "internal_error" }, 500);
  }
}
