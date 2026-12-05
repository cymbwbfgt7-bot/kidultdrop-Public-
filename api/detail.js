export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const sku = String(req.query?.sku || "").replace(/[^0-9]/g, "");
  const title = String(req.query?.title || "").trim();
  if (!sku) return res.status(400).json({ ok: false, error: "missing_sku", malls: [] });

  const searchUrl = (mall, q) => {
    const eq = encodeURIComponent(q || sku);
    if (mall.includes("쿠팡")) return `https://www.coupang.com/np/search?q=${eq}&lptag=AF9289787`;
    if (mall.includes("네이버")) return `https://search.shopping.naver.com/search/all?query=${eq}&sort=price_asc`;
    if (mall.includes("G마켓") || mall.includes("지마켓")) return `https://browse.gmarket.co.kr/search?keyword=${eq}`;
    if (mall.includes("옥션")) return `https://browse.auction.co.kr/search?keyword=${eq}`;
    if (mall.includes("11번가")) return `https://search.11st.co.kr/Search.tmall?kwd=${eq}`;
    if (mall.includes("SSG") || mall.includes("신세계") || mall.includes("이마트")) return `https://www.ssg.com/search.ssg?query=${eq}`;
    if (mall.includes("롯데")) return `https://www.lotteon.com/search/search/search.ecn?render=search&platform=pc&q=${eq}`;
    if (mall.includes("하이마트")) return `https://www.e-himart.co.kr/app/search/totalSearch?query=${eq}`;
    return `https://price.enuri.com/catalog/${sku}`;
  };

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

    // 1) Parse rich offers with direct bridgePageLink from Next.js RSC payload
    const normalized = html.replace(/\\"/g, '"').replace(/\\u0026/g, "&");
    const offerRe = /"shopName":"([^"]+)","deliveryText":"([^"]*)","plno":"([^"]*)","price":(\d+)[\s\S]{0,450}?"bridgePageLink":"(https:\/\/www\.enuri\.com\/move\/Redirect\.jsp[^"]+)"/g;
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

    // 2) Fallback: parse HTML table rows if RSC regex matched nothing
    if (mallsMap.size === 0) {
      const rowRe = /alt="([^"]+?)\s*로고"[\s\S]{0,1800}?m1ouga_priceText"><strong>([\d,]+)<\/strong>원/g;
      let r;
      while ((r = rowRe.exec(html)) !== null) {
        const mallName = r[1].trim();
        const price = parseInt(r[2].replace(/,/g, ""), 10);
        if (!mallName || !price) continue;
        const prev = mallsMap.get(mallName);
        if (!prev || price < prev.price) {
          mallsMap.set(mallName, {
            name: mallName,
            price,
            url: searchUrl(mallName, title),
            isDirect: false
          });
        }
      }
    }

    const malls = Array.from(mallsMap.values()).sort((a, b) => a.price - b.price).slice(0, 12);

    // Always include Naver Shopping / SmartStore & Coupang checks
    if (title && !malls.some((x) => x.name.includes("네이버"))) {
      malls.push({
        name: "네이버 스토어 최저가 비교",
        price: 0,
        url: `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(title)}&sort=price_asc`,
        isSearchOnly: true
      });
    }
    if (title && !malls.some((x) => x.name.includes("쿠팡"))) {
      malls.push({
        name: "쿠팡 최저가 확인",
        price: 0,
        url: `https://www.coupang.com/np/search?q=${encodeURIComponent(title)}&lptag=AF9289787`,
        isSearchOnly: true
      });
    }

    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json({ ok: true, sku, description, malls, sourceUrl: target });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || "detail_failed", malls: [] });
  }
}
