// 임시 진단 핸들러 (배포 확인 후 제거) — 아임웹/카페24가 Cloudflare 워커 요청을 어떻게 응답하는지 확인용.
const DESK = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MOB = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const ALLOW = ["lunalab.co.kr", "monstargear.co.kr", "ohbrick.com", "curumaru.store", "gonggan27.com", "saladmarket.co.kr", "toymaru.com", "brickstar.co.kr", "imweb.me"];

export default async function handler(req, res) {
  const url = String((req.query && req.query.url) || "");
  const mob = String((req.query && req.query.mob) || "") === "1";
  let u;
  try {
    u = new URL(url);
  } catch (e) {
    return res.status(400).json({ ok: false, error: "bad_url" });
  }
  if (!ALLOW.some((h) => u.hostname === h || u.hostname.endsWith("." + h))) {
    return res.status(403).json({ ok: false, error: "host" });
  }
  try {
    const r = await fetch(u.toString(), {
      headers: { "User-Agent": mob ? MOB : DESK, "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
      redirect: "follow"
    });
    const t = await r.text();
    return res.status(200).json({
      ok: true,
      status: r.status,
      final: r.url,
      len: t.length,
      desktop: /sw2-card/.test(t),
      empty: /일치하는\s*결과를\s*찾지\s*못/.test(t),
      veritas: /veritas-hub/.test(t),
      anchor: (t.match(/anchorBoxId_/g) || []).length,
      items: (t.match(/\/product\/[^"']*?\/\d+\//g) || []).length,
      title: (t.match(/<title[^>]*>([\s\S]{0,80}?)<\/title>/i) || [])[1] || "",
      head: t.replace(/\s+/g, " ").slice(0, 240)
    });
  } catch (e) {
    return res.status(200).json({ ok: false, error: String(e && e.message) });
  }
}
