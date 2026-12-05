import { toAffiliateUrl } from "./_affiliate.js";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const q = String(req.query?.q || "").trim();
  const page = Math.max(1, parseInt(req.query?.page || "1", 10) || 1);
  if (!q) return res.status(400).json({ ok: false, error: "missing_query", items: [] });

  try {
    const target = `https://www.enuri.com/search.jsp?keyword=${encodeURIComponent(q)}&page=${page}`;
    const resp = await fetch(target, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8"
      }
    });
    if (!resp.ok) {
      return res.status(502).json({ ok: false, error: `upstream_${resp.status}`, items: [] });
    }
    const html = await resp.text();
    const match = html.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i);
    if (!match) {
      return res.status(200).json({ ok: true, query: q, count: 0, items: [] });
    }
    const parsed = JSON.parse(match[1]);
    const raw = Array.isArray(parsed.itemListElement) ? parsed.itemListElement : [];
    const items = raw
      .map((entry) => {
        const it = entry.item || {};
        const offers = it.offers || {};
        const low = Number(offers.lowPrice) || 0;
        const high = Number(offers.highPrice) || low;
        const sku = String(it.sku || "");
        const title = String(it.name || "").replace(/\s+/g, " ").trim();
        if (!title || !low) return null;
        const eq = encodeURIComponent(title);
        const mallList = [
            { name: "가격비교 원본", price: low, url: it.url || target },
            { name: "쿠팡 검색", price: low, url: `https://www.coupang.com/np/search?q=${eq}&lptag=AF9289787` },
            { name: "네이버 검색", price: low, url: `https://search.shopping.naver.com/search/all?query=${eq}` },
            { name: "G마켓 검색", price: low, url: `https://browse.gmarket.co.kr/search?keyword=${eq}` },
            { name: "옥션 검색", price: low, url: `https://browse.auction.co.kr/search?keyword=${eq}` },
            { name: "11번가 검색", price: low, url: `https://search.11st.co.kr/Search.tmall?kwd=${eq}` },
            { name: "SSG 검색", price: low, url: `https://www.ssg.com/search.ssg?query=${eq}` },
            { name: "롯데ON 검색", price: low, url: `https://www.lotteon.com/search/search/search.ecn?render=search&platform=pc&q=${eq}` }
          ].map((mall) => ({ ...mall, url: toAffiliateUrl(mall.name, mall.url) }));
        return {
          id: `live-${sku || Math.random().toString(36).slice(2, 8)}`,
          cat: "live",
          sub: "실시간 검색",
          catLabel: `${it.brand?.name || "전체 몰"} · ${offers.offerCount || 1}개 판매처`,
          code: sku.slice(-5) || "LIVE",
          tag: offers.offerCount ? `${offers.offerCount}곳 비교` : "실시간",
          title,
          thumbUrl: it.image || "",
          release: "실시간 시세",
          summary: `${offers.offerCount || 1}개 쇼핑몰 가격 비교 · ${it.aggregateRating?.reviewCount ? `리뷰 ${it.aggregateRating.reviewCount}` : "최저가 조회"}`,
          specs: [
            ["브랜드", it.brand?.name || "-"],
            ["입점 쇼핑몰", `${offers.offerCount || 1}곳`],
            ["최저가 / 최고가", `${low.toLocaleString("ko-KR")}원 / ${high.toLocaleString("ko-KR")}원`],
            ["원본 카탈로그", it.url || target]
          ],
          now: low,
          orig: high > low ? high : low,
          low,
          high: high > low ? high : low,
          avg: Math.round((low + (high > low ? high : low)) / 2),
          hot: true,
          history: [high, Math.round((low + high) / 2), low],
          url: `https://www.coupang.com/np/search?q=${eq}&lptag=AF9289787`,
          malls: mallList
        };
      })
      .filter(Boolean);

    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
    return res.status(200).json({ ok: true, query: q, count: items.length, items });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || "fetch_failed", items: [] });
  }
}
