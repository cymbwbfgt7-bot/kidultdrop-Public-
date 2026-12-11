// 도감 공유 카드 페이지 — /card/{id}
//
// 카톡·문자로 링크를 보냈을 때 "그 카드 이미지 그대로" 크게 뜨게 하는 페이지입니다.
// og:image 는 /api/card-img/{id}.png (사용자가 방금 만든 PNG) 를 그대로 가리킵니다.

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

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function money(n) {
  const v = Math.round(Number(n) || 0);
  if (!v) return "";
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "원";
}
function ymd(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? m[1] + "." + m[2] + "." + m[3] : "";
}
function mmdd(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? Number(m[2]) + "." + m[3] : "";
}

function pageHtml(o) {
  const title = o.title;
  const desc = o.desc;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="키덜트드롭" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${esc(o.url)}" />
<meta property="og:image" content="${esc(o.image)}" />
<meta property="og:image:secure_url" content="${esc(o.image)}" />
<meta property="og:image:type" content="image/png" />
<meta property="og:image:width" content="${o.w}" />
<meta property="og:image:height" content="${o.h}" />
<meta property="og:image:alt" content="${esc(title)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(desc)}" />
<meta name="twitter:image" content="${esc(o.image)}" />
<link rel="canonical" href="${esc(o.url)}" />
<link rel="icon" href="/favicon.ico" />
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; background: #ffffff; color: #191f28;
    font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard Variable", Pretendard, "Malgun Gothic", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    letter-spacing: -0.02em;
  }
  .wrap { max-width: 480px; margin: 0 auto; padding: 18px 18px calc(28px + env(safe-area-inset-bottom)); }
  .brand { display: flex; align-items: baseline; gap: 0; font-size: 16px; font-weight: 900; letter-spacing: -0.04em; }
  .brand i { font-style: normal; color: #f04452; margin-left: -0.18em; }
  .top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  .top span { font-size: 10.5px; font-weight: 700; color: #9aa1ab; letter-spacing: 0.04em; }
  .cardimg { display: block; width: 100%; height: auto; border-radius: 16px; border: 1px solid #eceef1; background: #fff; }
  .meta { margin-top: 16px; }
  .name { margin: 0; font-size: 19px; font-weight: 800; letter-spacing: -0.035em; line-height: 1.3; }
  .tag { margin: 5px 0 0; font-size: 12px; color: #6b7280; }
  .stats { display: flex; gap: 0; margin-top: 14px; border: 1px solid #eceef1; border-radius: 14px; overflow: hidden; }
  .st { flex: 1; padding: 11px 12px; min-width: 0; }
  .st + .st { border-left: 1px solid #eceef1; }
  .st b { display: block; font-size: 15px; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -0.03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .st span { display: block; margin-top: 3px; font-size: 10.5px; font-weight: 600; color: #9aa1ab; }
  .cta { display: flex; gap: 8px; margin-top: 18px; }
  .btn {
    flex: 1; display: flex; align-items: center; justify-content: center;
    min-height: 48px; border-radius: 13px; text-decoration: none;
    font-size: 13.5px; font-weight: 800; letter-spacing: -0.02em;
  }
  .btn.primary { background: #191f28; color: #fff; }
  .btn.ghost { background: #fff; color: #191f28; border: 1px solid #e6e8ec; }
  .note { margin: 14px 0 0; font-size: 10.5px; line-height: 1.6; color: #9aa1ab; }
  @media (prefers-color-scheme: dark) {
    body { background: #17171c; color: #f2f4f6; }
    .cardimg { border-color: #2e2e37; background: #fff; }
    .stats { border-color: #2e2e37; }
    .st + .st { border-color: #2e2e37; }
    .btn.primary { background: #f2f4f6; color: #17171c; }
    .btn.ghost { background: #17171c; color: #f2f4f6; border-color: #2e2e37; }
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="top"><div class="brand">KIDULT DROP<i>.</i></div><span>COLLECTION</span></div>
  <img class="cardimg" src="${esc(o.image)}" width="${o.w}" height="${o.h}" alt="${esc(title)}" />
  <div class="meta">
    <h1 class="name">${esc(o.series)}</h1>
    ${o.tag ? `<p class="tag">${esc(o.tag)}</p>` : ""}
    <div class="stats">
      <div class="st"><b>${o.owned} / ${o.total}</b><span>도감 완성도 ${o.pct}%</span></div>
      <div class="st"><b>${o.value ? money(o.value) : "—"}</b><span>내 보유 시세${o.up ? " · +" + o.up + "%" : ""}</span></div>
    </div>
    <div class="cta">
      <a class="btn primary" href="${esc(o.origin)}/#collex">내 도감 만들기</a>
      <a class="btn ghost" href="${esc(o.origin)}/">최저가 보기</a>
    </div>
    <p class="note">보유 시세는 ${esc(ymd(o.end) || "오늘")} 카탈로그 최저가 합계입니다. 정가(기준가)보다 오른 경우에만 상승률을 표시합니다. · 키덜트드롭</p>
  </div>
</div>
</body>
</html>`;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const raw = url.pathname.replace(/^\/card\/?/, "").replace(/\/+$/, "");
  const id = String(raw).replace(/[^a-z0-9]/gi, "").slice(0, 24);
  const db = env && env.SNAPSHOTS;
  const origin = url.origin;

  const headers = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "public, max-age=60, must-revalidate",
    "X-Content-Type-Options": "nosniff"
  };

  if (!id || !db) {
    return new Response(pageHtml({
      title: "카드를 찾을 수 없어요 · 키덜트드롭",
      desc: "키덜트드롭 시리즈 도감 공유 카드",
      series: "카드를 찾을 수 없어요", tag: "", owned: 0, total: 0, pct: 0, value: 0, up: 0,
      end: "", url: origin + "/card/" + id, image: origin + "/img/og-default.png", w: 1200, h: 630, origin: origin
    }), { status: 404, headers });
  }

  let meta = null, w = 0, h = 0;
  try {
    if (!schemaReady) {
      await db.prepare(DDL).run();
      schemaReady = true;
    }
    const row = await db.prepare("SELECT meta, w, h FROM share_cards WHERE id = ?1").bind(id).first();
    if (row) {
      try { meta = JSON.parse(row.meta || "{}"); } catch (e) { meta = null; }
      w = Number(row.w) || 0;
      h = Number(row.h) || 0;
    }
  } catch (e) {
    meta = null;
  }

  if (!meta) {
    return new Response(pageHtml({
      title: "카드를 찾을 수 없어요 · 키덜트드롭",
      desc: "키덜트드롭 시리즈 도감 공유 카드",
      series: "카드를 찾을 수 없어요", tag: "", owned: 0, total: 0, pct: 0, value: 0, up: 0,
      end: "", url: origin + "/card/" + id, image: origin + "/img/og-default.png", w: 1200, h: 630, origin: origin
    }), { status: 404, headers });
  }

  const series = String(meta.s || "내 도감");
  const owned = Number(meta.o) || 0;
  const total = Number(meta.t) || 0;
  const pct = Number(meta.p) || 0;
  const value = Number(meta.v) || 0;
  const up = Number(meta.u) || 0;

  const title = `${series} 도감 ${owned}/${total} · ${pct}%`;
  const period = meta.st && meta.en ? `${ymd(meta.st)} ~ ${ymd(meta.en)}` : "";
  const descParts = [];
  if (value) descParts.push(`내 보유 시세 ${money(value)}`);
  if (up > 0) descParts.push(`기준가 대비 +${up}%`);
  if (period) descParts.push(period);
  descParts.push("키덜트드롭 시리즈 도감");

  // og:image 는 1080×1350(4:5) 또는 1080×1920(9:16). 카톡은 og:image:width/height 를 참고합니다.
  const image = `${origin}/api/card-img/${id}.png`;

  return new Response(pageHtml({
    title,
    desc: descParts.join(" · "),
    series,
    tag: String(meta.tag || ""),
    owned, total, pct, value, up,
    end: String(meta.en || ""),
    url: `${origin}/card/${id}`,
    image,
    w: w || 1080,
    h: h || 1350,
    origin
  }), { status: 200, headers });
}
