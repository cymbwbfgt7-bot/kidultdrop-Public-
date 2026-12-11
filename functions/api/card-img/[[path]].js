// 도감 공유 카드 이미지 — /api/card-img/{id}.png
// 공유 링크(/card/{id})의 og:image 와 카드 페이지 <img> 가 같은 주소를 씁니다.
// 저장된 PNG(data URL)를 그대로 디코드해 내려보내므로, 미리보기와 저장 이미지가 100% 같습니다.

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

function notFound() {
  return new Response("not found", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=30",
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const db = env && env.SNAPSHOTS;
  if (!db) return notFound();

  // /api/card-img/<id>.png  ·  /api/card-img/<id>
  let id = url.pathname.replace(/^\/api\/card-img\/?/, "").replace(/\.png$/i, "").replace(/\/+$/, "");
  id = String(id || "").replace(/[^a-z0-9]/gi, "").slice(0, 24);
  if (!id) return notFound();

  try {
    if (!schemaReady) {
      await db.prepare(DDL).run();
      schemaReady = true;
    }
    const row = await db.prepare("SELECT png FROM share_cards WHERE id = ?1").bind(id).first();
    if (!row || !row.png) return notFound();
    const m = /^data:image\/png;base64,(.*)$/s.exec(String(row.png));
    if (!m) return notFound();
    const bin = atob(m[1].replace(/\s+/g, ""));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(bytes.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer"
      }
    });
  } catch (e) {
    return notFound();
  }
}
