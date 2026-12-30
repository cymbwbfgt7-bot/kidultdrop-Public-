// 장식장 자랑(사진 + 제품 최저가 태그) API — Cloudflare Pages Function
//
// 2026-12-08 신규. 기존 Pages Functions(api/[[path]].js)가 쓰는 D1 바인딩(env.SNAPSHOTS)을
// 그대로 재사용해 표를 스스로 만듭니다(별도 마이그레이션·외부 키 불필요).
//   GET  /api/gallery              → 최근 글 목록(사진은 /api/gallery?photo=<id> 로 따로)
//   GET  /api/gallery?photo=<id>   → 글 사진(데이터 URL을 이미지로 디코드, 1년 캐시)
//   POST /api/gallery              → 새 글 등록(닉네임·한 줄 소개·사진·제품 태그 1~5개)
//   POST /api/gallery?like=<id>    → 좋아요 +1
//
// 사진은 압축된 JPEG 데이터 URL(≈100KB)을 D1 TEXT로 보관합니다. D1 행 한도(1MB) 아래라 안전하고,
// 저장소 버킷·정책 설정 없이 바로 동작합니다. 초기 화면이 비지 않도록 예시 글 4개를 자동으로 넣습니다.

const MAX_PHOTO_CHARS = 700 * 1024; // base64 문자열 기준 (원본 ≈ 500KB)
const MAX_COMMENT = 120;
const MAX_NICK = 12;
const MAX_TAGS = 5;
const LIST_LIMIT = 24;
const MAX_CMT_NICK = 12;
const MAX_CMT_BODY = 300;
const CMT_LIST_LIMIT = 100;
const CMT_BLOCK_RE = /(?:시발|씨발|ㅅㅂ|병신|개새끼|좆|꺼져|닥쳐|fuck|shit|bitch)/i;
const CMT_URL_RE = /https?:\/\/|www\.|(?:[a-z0-9-]+\.)+(?:com|net|kr|me|ly|shop|link)\b/i; 

// 2026-12-31: 댓글 저장소 DDL 은 여기서 실행하지 않습니다(운영 DB 스키마 무변경).
// 베타 승인 뒤 sql/gallery_comments.sql 을 D1에 적용하면 이 핸들러가 바로 읽고 씁니다.
// 표가 아직 없으면 조회는 빈 목록(fallback) 으로, 작정은 503 '준비 중' 으로 답합니다.

const DDL = `CREATE TABLE IF NOT EXISTS gallery_posts (
  id TEXT PRIMARY KEY,
  nick TEXT NOT NULL,
  comment TEXT NOT NULL,
  cat TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  photo TEXT,
  photo_kind TEXT NOT NULL DEFAULT 'data',
  photo_type TEXT NOT NULL DEFAULT 'image/jpeg',
  likes INTEGER NOT NULL DEFAULT 0,
  is_seed INTEGER NOT NULL DEFAULT 0,
  insta TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  ip TEXT
)`;

// 예시 글: 실제 판매 중인 상품과 상품 사진으로 채웁니다(가짜 후기 아님 — 화면에 '예시'로 표시).
const SEED_POSTS = [
  {
    id: "seed-lego-1",
    likes: 7,
    nick: "브릭도사",
    comment: "스타워즈 미니피규어만 한 칸에 모으는 중. 그로구는 앞줄에 두면 사진이 잘 나와요.",
    cat: "lego",
    tags: [
      { id: "mn-ohbrick-15227", title: "레고 75454 그로구 미니피규어 (sw1520)", price: 16110, thumb: "https://cdn-optimized.imweb.me/upload/S20220108b4351454649b4/87b0d15aa6913.png?w=500", cat: "lego" },
      { id: "mn-ohbrick-15538", title: "레고 스타워즈 75451 현상금 사냥꾼 엠보 (sw1532)", price: 25110, thumb: "https://cdn-optimized.imweb.me/upload/S20220108b4351454649b4/02e7a358abb59.png?w=500", cat: "lego" }
    ],
    photo: "https://cdn-optimized.imweb.me/upload/S20220108b4351454649b4/87b0d15aa6913.png?w=500"
  },
  {
    id: "seed-gacha-1",
    likes: 4,
    nick: "치이카와집사",
    comment: "작은 굿즈는 아크릴 케이스 한 칸에 모으면 먼지 안 묻어서 좋아요.",
    cat: "gacha",
    tags: [
      { id: "ff-ea1c01cf923e74bcbd186979b3f79f59", title: "치이카와 먼작귀 WADOLL 봉제 인형 키링", price: 15000, thumb: "https://toyntech.wisacdn.com/_data/product/item/1530680763/977edf7d8aafa1736e57515ec99d0bb2.jpg", cat: "gacha" }
    ],
    photo: "https://toyntech.wisacdn.com/_data/product/item/1530680763/977edf7d8aafa1736e57515ec99d0bb2.jpg"
  },
  {
    id: "seed-figure-1",
    likes: 3,
    nick: "프라모델러",
    comment: "RG는 계단식으로 두면 뒤에 있는 것도 안 가려져요. 높이 순으로 정리하면 깔끔합니다.",
    cat: "figure",
    tags: [
      { id: "fb-408337", title: "반다이 RG RX-78-2 건담 Ver.2.0 (1/144)", price: 55300, thumb: "https://m.media-amazon.com/images/I/611kG6Nk6cL._AC_SS600_.jpg", cat: "figure" }
    ],
    photo: "https://m.media-amazon.com/images/I/611kG6Nk6cL._AC_SS600_.jpg"
  },
  {
    id: "seed-card-1",
    likes: 2,
    nick: "카드수집가",
    comment: "카드는 슬리브에 넣고 세워 두면 휘지 않아요. 박스는 접어서 뒤쪽에 보관 중.",
    cat: "card",
    tags: [
      { id: "mn-riantcg-pokemon-card-25th-anniversary-promo-pack-japanese-sealed-1pack", title: "포켓몬 카드 25주년 프로모 팩 (일본판·미개봉)", price: 190000, thumb: "https://riantcg.com/cdn/shop/files/117217217818761850_927953544.png", cat: "card" }
    ],
    photo: "https://riantcg.com/cdn/shop/files/117217217818761850_927953544.png"
  }
];

let schemaReady = false;

async function ensureSchema(db) {
  if (schemaReady) return;
  await db.prepare(DDL).run();
  // 이미 만들어진 표에는 insta 열이 없습니다(2026-12-11 추가) — 있을 때 나는 오류는 무시합니다.
  try { await db.prepare("ALTER TABLE gallery_posts ADD COLUMN insta TEXT DEFAULT ''").run(); } catch (e) {}
  schemaReady = true;
}

async function seedIfEmpty(db) {
  try {
    const row = await db.prepare("SELECT COUNT(*) AS n FROM gallery_posts").first();
    if (row && Number(row.n) > 0) return;
    const now = Date.now();
    const stmts = SEED_POSTS.map((p, i) =>
      db
        .prepare(
          "INSERT OR IGNORE INTO gallery_posts (id,nick,comment,cat,tags,photo,photo_kind,photo_type,likes,is_seed,created_at,ip) " +
            "VALUES (?1,?2,?3,?4,?5,?6,'url','image/jpeg',?7,1,?8,'seed')"
        )
        .bind(p.id, p.nick, p.comment, p.cat, JSON.stringify(p.tags), p.photo, [7, 4, 3, 2][i] || 0, new Date(now - i * 42 * 60000).toISOString())
    );
    if (stmts.length) await db.batch(stmts);
  } catch (e) {
    /* 이미 들어갔거나 동시 요청이면 무시 */
  }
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
    .trim()
    .slice(0, limit);
}

function cleanCommentBody(v) {
  return cleanText(v, MAX_CMT_BODY).replace(/\s+/g, " ").trim();
}
function commentBlockReason(text) {
  const t = String(text || "");
  if (!t) return "댓글을 적어 주세요.";
  if (t.length < 2) return "댓글을 조금 더 적어 주세요.";
  if (CMT_URL_RE.test(t)) return "링크는 댓글에 남길 수 없어요.";
  if (CMT_BLOCK_RE.test(t)) return "사용할 수 없는 표현이 있어요.";
  if (/(.)\1{7,}/.test(t)) return "같은 글자를 너무 많이 반복했어요.";
  if (/[\u0000-\u001f]/.test(t)) return "사용할 수 없는 문자가 들어 있어요.";
  return "";
}
async function sha256Hex(s) {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(s || "")));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    // 아주 오래된 런타임 폴백(같은 값이면 같은 문자열)
    let h = 2166136261;
    const str = String(s || "");
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return "f" + (h >>> 0).toString(16);
  }
}
function commentRow(r) {
  return { id: r.id, post_id: r.post_id, nick: r.nick, body: r.body, created_at: r.created_at };
}
async function handleCommentGet(db, url) {
  const postId = cleanText(url.searchParams.get("comments"), 80);
  if (!postId) return json({ ok: true, comments: [], fallback: true });
  if (!db) return json({ ok: true, comments: [], fallback: true, message: "댓글 저장소를 준비 중이에요." });
  try {
    const rows = await db
      .prepare("SELECT id,post_id,nick,body,created_at FROM gallery_comments WHERE post_id = ?1 ORDER BY created_at ASC LIMIT ?2")
      .bind(postId, CMT_LIST_LIMIT)
      .all();
    return json({ ok: true, comments: (rows.results || []).map(commentRow) });
  } catch (e) {
    // 표가 아직 없어도 화면은 깨지지 않습니다.
    return json({ ok: true, comments: [], fallback: true, message: "댓글 저장소를 준비 중이에요." });
  }
}
async function handleCommentPost(db, url, request) {
  if (!db) return json({ ok: false, comments_unavailable: true, error: "댓글 저장소를 준비 중이에요." }, 503);
  let body;
  try { body = await request.json(); } catch (e) { return json({ ok: false, error: "요청을 읽지 못했어요." }, 400); }
  const ip = request.headers.get("CF-Connecting-IP") || "";

  const reportId = cleanText(url.searchParams.get("report_comment"), 80);
  if (reportId) {
    const reason = cleanText(body && body.reason, 80) || "기타";
    try {
      const id = "cr" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await db.prepare("INSERT INTO gallery_comment_reports (id,comment_id,reason,created_at,ip) VALUES (?1,?2,?3,?4,?5)")
        .bind(id, reportId, reason, new Date().toISOString(), ip).run();
      return json({ ok: true, accepted: true });
    } catch (e) {
      return json({ ok: true, accepted: false, fallback: true, message: "신고 접수는 저장소 준비 뒤 열려요." });
    }
  }

  const delId = cleanText(url.searchParams.get("comment_del"), 80);
  if (delId) {
    const token = String((body && body.token) || "").trim();
    if (token.length < 8) return json({ ok: false, error: "삭제 권한이 없어요." }, 403);
    try {
      const row = await db.prepare("SELECT id,delete_hash FROM gallery_comments WHERE id = ?1").bind(delId).first();
      if (!row) return json({ ok: false, error: "이미 지워진 댓글이에요." }, 404);
      const hash = await sha256Hex(token);
      if (row.delete_hash !== hash) return json({ ok: false, error: "삭제 권한이 없어요." }, 403);
      await db.prepare("DELETE FROM gallery_comments WHERE id = ?1 AND delete_hash = ?2").bind(delId, hash).run();
      return json({ ok: true, id: delId });
    } catch (e) {
      return json({ ok: false, comments_unavailable: true, error: "댓글 저장소를 준비 중이에요." }, 503);
    }
  }

  const postId = cleanText(url.searchParams.get("comment"), 80);
  if (!postId) return json({ ok: false, error: "댓글을 달 글을 찾지 못했어요." }, 400);
  const nick = cleanText(body && body.nick, MAX_CMT_NICK) || "익명";
  const text = cleanCommentBody(body && body.body);
  const token = String((body && body.token) || "").trim();
  if (token.length < 8 || token.length > 96) return json({ ok: false, error: "작성 토큰이 필요해요." }, 400);
  const block = commentBlockReason(text);
  if (block) return json({ ok: false, error: block }, 400);
  try {
    // 도배 방어: 같은 IP 10분 5건 + 같은 글에 같은 내용 60초 쿨다운.
    if (ip) {
      const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const c = await db.prepare("SELECT COUNT(*) AS n FROM gallery_comments WHERE ip = ?1 AND created_at >= ?2").bind(ip, since).first();
      if (c && Number(c.n) >= 5) return json({ ok: false, error: "잠깐 쉬어 가요. 10분 뒤에 다시 쓸 수 있어요." }, 429);
      const last = await db.prepare("SELECT body,created_at FROM gallery_comments WHERE ip = ?1 AND post_id = ?2 ORDER BY created_at DESC LIMIT 1").bind(ip, postId).first();
      if (last && last.body === text && Date.now() - Date.parse(last.created_at || 0) < 60000) {
        return json({ ok: false, error: "방금 같은 댓글을 썼어요." }, 429);
      }
    }
    const id = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const createdAt = new Date().toISOString();
    const hash = await sha256Hex(token);
    await db.prepare("INSERT INTO gallery_comments (id,post_id,nick,body,delete_hash,created_at,ip,is_seed) VALUES (?1,?2,?3,?4,?5,?6,?7,0)")
      .bind(id, postId, nick, text, hash, createdAt, ip).run();
    return json({ ok: true, comment: { id, post_id: postId, nick, body: text, created_at: createdAt } });
  } catch (e) {
    return json({ ok: false, comments_unavailable: true, error: "댓글 저장소를 준비 중이에요." }, 503);
  }
}

// 2026-12-23: 인기순(sort=popular) — 하트(likes) 많은 순 내림차순이 최우선.
// 동률일 때만 실유저 글(is_seed=0)을 시드 글보다 앞에, 그다음 최신순.
function isPopularSort(sort) {
  const s = String(sort || "").toLowerCase();
  return s === "popular" || s === "hot" || s === "likes";
}
function orderPosts(posts, sort) {
  const list = Array.isArray(posts) ? posts.slice() : [];
  if (!isPopularSort(sort)) return list;
  return list.sort((a, b) =>
    (Number(b && b.likes) || 0) - (Number(a && a.likes) || 0) ||
    ((a && a.seed ? 1 : 0) - (b && b.seed ? 1 : 0)) ||
    ((Date.parse((b && b.created_at) || 0) || 0) - (Date.parse((a && a.created_at) || 0) || 0))
  );
}

// 글쓸 때 유저가 붙여넣은 상품 링크 — 저장은 http(s)만.
// 2026-12-12: 쿠팡(lptag)만 붙이던 예전 규칙에서는 11번가·SSG·이마트몰·GS샵·예스24·보리보리·
// 이유몰·하이마트·앱스토리 링크가 수수료 0원 생링크로 나갔습니다. 이제 애드픽/링크프라이스 대상
// 몰은 클릭 시점에 커미션 링크를 만드는 /go 로 감싸 저장합니다(실패하면 /go 가 원본으로 내려갑니다).
const AFF_GO_HOSTS = [
  "11st.co.kr",
  "ssg.com",
  "gsshop.com",
  "yes24.com",
  "boribori.co.kr",
  "eyoumall.co.kr",
  "appstory.co.kr",
  "e-himart.co.kr",
  "himart.co.kr",
  "gmarket.co.kr",
  "auction.co.kr",
  "lotteon.com"
];
function safeUrl(v) {
  const raw = String(v || "").trim();
  if (!/^https?:\/\//i.test(raw) || raw.length > 500 || /\s/.test(raw)) return "";
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    // 이미 우리 /go 로 감싼 링크는 그대로 둡니다(다시 감싸면 주소가 중첩됩니다).
    if (host === "kidultdrop.com" && url.pathname === "/go") return url.toString();
    if (host === "coupang.com" || /\.coupang\.com$/.test(host)) {
      url.searchParams.set("lptag", "AF9289787");
      return url.toString();
    }
    if (AFF_GO_HOSTS.some((h) => host === h || host.endsWith("." + h))) {
      return "https://kidultdrop.com/go?u=" + encodeURIComponent(url.toString());
    }
    return url.toString();
  } catch (e) {
    return "";
  }
}

function safeTag(t) {
  if (!t || typeof t !== "object") return null;
  const id = cleanText(t.id, 80);
  const title = cleanText(t.title, 90);
  if (!id || !title) return null;
  const price = Math.max(0, Math.min(100000000, Number(t.price) || 0));
  const thumb = /^https?:\/\//i.test(String(t.thumb || "")) ? String(t.thumb).slice(0, 500) : "";
  const cat = cleanText(t.cat, 12);
  const url = safeUrl(t.url);
  const out = { id, title, price, thumb, cat };
  if (url) out.url = url;
  return out;
}

function rowToPost(r, origin) {
  let tags = [];
  try {
    tags = JSON.parse(r.tags || "[]");
    if (!Array.isArray(tags)) tags = [];
  } catch (e) {
    tags = [];
  }
  const isData = r.photo_kind === "data";
  const ig = String(r.insta || "");
  return {
    id: r.id,
    nick: r.nick,
    comment: r.comment,
    cat: r.cat || "",
    insta: /^[a-z0-9._]{1,30}$/i.test(ig) ? "https://instagram.com/" + ig.toLowerCase() : "",
    tags,
    photo: isData ? origin + "/api/gallery?photo=" + encodeURIComponent(r.id) : r.photo,
    likes: Number(r.likes) || 0,
    seed: Number(r.is_seed) === 1,
    created_at: r.created_at
  };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: cors() });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const db = env && env.SNAPSHOTS;
  const sort = cleanText(url.searchParams.get("sort"), 12).toLowerCase();
  // 댓글 조회는 글 목록·사진 처리보다 먼저 분기합니다(운영 표 스키마 변경 없음).
  if (url.searchParams.get("comments") != null) return handleCommentGet(db, url);

  if (!db) {
    // D1 바인딩이 없어도 화면이 비지 않게 예시 글만 그대로 내려줍니다(읽기 전용).
    return json({ ok: true, posts: orderPosts(SEED_POSTS.map(p => Object.assign({ seed: true, created_at: new Date().toISOString() }, p)), sort), read_only: true });
  }

  const photoId = url.searchParams.get("photo");
  if (photoId) {
    try {
      const row = await db.prepare("SELECT photo, photo_kind, photo_type FROM gallery_posts WHERE id = ?1").bind(String(photoId).slice(0, 80)).first();
      if (!row || !row.photo) return new Response("not found", { status: 404, headers: cors() });
      if (row.photo_kind !== "data") return Response.redirect(row.photo, 302);
      const m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(row.photo);
      if (!m) return new Response("bad image", { status: 500, headers: cors() });
      const type = m[1] || row.photo_type || "image/jpeg";
      const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(bytes, {
        status: 200,
        headers: cors({
          "Content-Type": type,
          "Cache-Control": "public, max-age=31536000, immutable"
        })
      });
    } catch (e) {
      return new Response("error", { status: 500, headers: cors() });
    }
  }

  try {
    await ensureSchema(db);
    await seedIfEmpty(db);
    const cat = cleanText(url.searchParams.get("cat"), 12);
    const limit = Math.max(1, Math.min(LIST_LIMIT, Number(url.searchParams.get("limit")) || LIST_LIMIT));
    const sel = "SELECT id,nick,comment,cat,tags,photo,photo_kind,likes,is_seed,insta,created_at FROM gallery_posts";
    // sort=popular: 하트 많은 순(내림차순) → 동률이면 실유저 글 먼저 → 최신순.
    const order = isPopularSort(sort)
      ? " ORDER BY likes DESC, is_seed ASC, created_at DESC"
      : " ORDER BY created_at DESC";
    const rows =
      cat && cat !== "all"
        ? await db.prepare(sel + " WHERE cat = ?1" + order + " LIMIT ?2").bind(cat, limit).all()
        : await db.prepare(sel + order + " LIMIT ?1").bind(limit).all();
    const origin = url.origin;
    return json({ ok: true, posts: (rows.results || []).map(r => rowToPost(r, origin)) });
  } catch (e) {
    return json({ ok: true, posts: orderPosts(SEED_POSTS.map(p => Object.assign({ seed: true, created_at: new Date().toISOString() }, p)), sort), read_only: true });
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const db = env && env.SNAPSHOTS;
  // 댓글 쓰기·삭제·신고는 ensureSchema(글 표 생성) 전에 처리합니다.
  if (url.searchParams.get("comment") != null || url.searchParams.get("comment_del") != null || url.searchParams.get("report_comment") != null) {
    return handleCommentPost(db, url, request);
  }
  if (!db) return json({ ok: false, error: "저장소를 준비 중이에요. 잠시 뒤 다시 시도해 주세요." }, 503);

  const likeId = url.searchParams.get("like");
  try {
    await ensureSchema(db);
    if (likeId) {
      await db.prepare("UPDATE gallery_posts SET likes = likes + 1 WHERE id = ?1").bind(String(likeId).slice(0, 80)).run();
      const row = await db.prepare("SELECT likes FROM gallery_posts WHERE id = ?1").bind(String(likeId).slice(0, 80)).first();
      return json({ ok: true, likes: row ? Number(row.likes) || 0 : 0 });
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ ok: false, error: "요청을 읽지 못했어요." }, 400);
    }
    const nick = cleanText(body && body.nick, MAX_NICK);
    const comment = cleanText(body && body.comment, MAX_COMMENT);
    const photo = String((body && body.photo) || "");
    const rawTags = Array.isArray(body && body.tags) ? body.tags.slice(0, MAX_TAGS) : [];
    const tags = rawTags.map(safeTag).filter(Boolean);

    if (!nick) return json({ ok: false, error: "닉네임을 적어 주세요." }, 400);
    if (!comment) return json({ ok: false, error: "한 줄 소개를 적어 주세요." }, 400);
    if (!tags.length) return json({ ok: false, error: "사진 속 제품을 한 개 이상 골라 주세요." }, 400);
    if (!/^data:image\/(jpeg|png|webp);base64,/i.test(photo)) return json({ ok: false, error: "사진을 올려 주세요." }, 400);
    if (photo.length > MAX_PHOTO_CHARS) return json({ ok: false, error: "사진 용량이 커요. 조금 작은 사진으로 다시 시도해 주세요." }, 413);

    // 스팸 방지: 같은 IP에서 10분에 3건까지만.
    const ip = request.headers.get("CF-Connecting-IP") || "";
    if (ip) {
      const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const c = await db.prepare("SELECT COUNT(*) AS n FROM gallery_posts WHERE ip = ?1 AND created_at >= ?2").bind(ip, since).first();
      if (c && Number(c.n) >= 3) return json({ ok: false, error: "잠깐 쉬어 가요. 10분 뒤에 다시 올릴 수 있어요." }, 429);
    }

    const typeMatch = /^data:(image\/[a-z]+);base64,/i.exec(photo);
    const id = "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const createdAt = new Date().toISOString();
    const cat = cleanText((body && body.cat) || (tags[0] && tags[0].cat) || "", 12);
    const instaM = String((body && body.insta) || "").match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]{1,30})\/?$/i);
    const insta = instaM ? instaM[1].toLowerCase() : "";
    await db
      .prepare(
        "INSERT INTO gallery_posts (id,nick,comment,cat,tags,photo,photo_kind,photo_type,likes,is_seed,insta,created_at,ip) " +
          "VALUES (?1,?2,?3,?4,?5,?6,'data',?7,0,0,?8,?9,?10)"
      )
      .bind(id, nick, comment, cat, JSON.stringify(tags), photo, (typeMatch && typeMatch[1]) || "image/jpeg", insta, createdAt, ip)
      .run();

    return json({
      ok: true,
      post: { id, nick, comment, cat, insta: insta ? "https://instagram.com/" + insta : "", tags, photo: url.origin + "/api/gallery?photo=" + id, likes: 0, seed: false, created_at: createdAt }
    });
  } catch (e) {
    return json({ ok: false, error: "저장 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요." }, 500);
  }
}
