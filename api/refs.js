// 상품별 '실제 판매처 가격의 중앙값'을 돌려주는 보조 API.
// 카드 겉면 할인율이 최고가(단종·웃돈 호가) 기준으로 부풀려지던 문제를 고치기 위해,
// 가격비교처 상품 페이지에 있는 판매처별 가격을 읽어 중앙값을 계산합니다.
// (할인율은 이 중앙값을 기준가로 쓰고, 값이 없으면 정가·최고가를 보수적으로만 씁니다.)

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const MAX_SKUS = 6;
const MEM = new Map();
const MEM_TTL = 300000; // 5분

function median(nums) {
  const a = (nums || []).filter((n) => Number(n) > 0).sort((x, y) => x - y);
  if (!a.length) return 0;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
}

// 상품 상세(가격비교 카탈로그) HTML 에서 판매처별 (몰 이름, 가격) 을 뽑습니다.
function parseOffers(html) {
  const map = new Map();
  const normalized = String(html || "").replace(/\\"/g, '"').replace(/\\u0026/g, "&");
  const offerRe =
    /"shopName":"([^"]+)","deliveryText":"([^"]*)","plno":"([^"]*)","price":(\d+)[\s\S]{0,1000}?"bridgePageLink":"(https:\/\/www\.enuri\.com\/move\/Redirect\.jsp[^"]+)"/g;
  let m;
  while ((m = offerRe.exec(normalized)) !== null) {
    const name = m[1].trim();
    const price = parseInt(m[4], 10);
    if (!name || !price) continue;
    const prev = map.get(name);
    if (!prev || price < prev.price) map.set(name, { name, price });
  }
  return Array.from(map.values()).sort((a, b) => a.price - b.price);
}

async function fetchCatalog(sku) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3500);
  try {
    const r = await fetch(`https://price.enuri.com/catalog/${sku}`, {
      headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
      signal: ctrl.signal
    });
    if (!r.ok) return "";
    return await r.text();
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

// 단종·웃돈 호가를 덜어 낸 판매처 목록으로 중앙값을 계산합니다.
function refFromHtml(html) {
  const all = parseOffers(html);
  if (all.length < 2) return null;
  const lowest = all[0].price;
  const medAll = median(all.map((m) => m.price));
  const sane = all.filter((m) => m.price <= lowest * 1.5 && (!medAll || m.price <= medAll * 1.4));
  const list = sane.length ? sane : all.slice(0, 1);
  return {
    median: median(list.map((m) => m.price)),
    low: list[0].price,
    high: list[list.length - 1].price,
    count: list.length,
    excluded: all.length - list.length
  };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const skus = Array.from(
    new Set(
      String(req.query?.skus || "")
        .split(",")
        .map((s) => String(s).replace(/[^0-9]/g, ""))
        .filter(Boolean)
    )
  ).slice(0, MAX_SKUS);

  if (!skus.length) return res.status(400).json({ ok: false, error: "missing_skus", refs: {} });

  const refs = {};
  await Promise.all(
    skus.map(async (sku) => {
      const hit = MEM.get(sku);
      if (hit && Date.now() - hit.t < MEM_TTL) {
        refs[sku] = hit.v;
        return;
      }
      const html = await fetchCatalog(sku);
      const v = html ? refFromHtml(html) : null;
      if (!v) return;
      MEM.set(sku, { t: Date.now(), v });
      if (MEM.size > 800) MEM.clear();
      refs[sku] = v;
    })
  );

  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=1800");
  return res.status(200).json({ ok: true, refs });
}
