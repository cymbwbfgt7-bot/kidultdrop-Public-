export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const sku = String(req.query?.sku || "").replace(/[^0-9]/g, "");
  if (!sku) return res.status(400).json({ ok: false, error: "missing_sku", malls: [] });

  try {
    const target = `https://price.enuri.com/catalog/${sku}`;
    const resp = await fetch(target, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8"
      }
    });
    if (!resp.ok) {
      return res.status(502).json({ ok: false, error: `upstream_${resp.status}`, malls: [] });
    }
    const html = await resp.text();

    let description = "";
    const ldMatch = html.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i);
    if (ldMatch) {
      try {
        const ld = JSON.parse(ldMatch[1]);
        if (ld.description) description = String(ld.description);
      } catch {}
    }

    const mallsMap = new Map();

    // Extract only real direct product post links (bridgePageLink -> exact seller product page)
    const normalized = html.replace(/\\"/g, '"').replace(/\\u0026/g, "&");
    const offerRe = /"shopName":"([^"]+)","deliveryText":"([^"]*)","plno":"([^"]*)","price":(\d+)[\s\S]{0,1000}?"bridgePageLink":"(https:\/\/www\.enuri\.com\/move\/Redirect\.jsp[^"]+)"/g;
    let m;
    while ((m = offerRe.exec(normalized)) !== null) {
      const mallName = m[1].trim();
      const delivery = m[2].trim();
      const price = parseInt(m[4], 10);
      const url = m[5].trim();
      if (!mallName || !price || !url) continue;
      const prev = mallsMap.get(mallName);
      if (!prev || price < prev.price) {
        mallsMap.set(mallName, {
          name: mallName,
          price,
          delivery,
          url,
          isDirect: true
        });
      }
    }

    const malls = Array.from(mallsMap.values()).sort((a, b) => a.price - b.price).slice(0, 15);

    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json({ ok: true, sku, description, malls, sourceUrl: target });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || "detail_failed", malls: [] });
  }
}
