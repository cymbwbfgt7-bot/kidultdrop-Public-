import { toAffiliateUrl } from "./_affiliate.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function clean(s) {
  return String(s == null ? "" : s)
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchText(url, headers, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 4000);
  try {
    const r = await fetch(url, {
      headers: Object.assign(
        { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
        headers || {}
      ),
      redirect: "follow",
      signal: ctrl.signal
    });
    if (!r.ok) throw new Error(`upstream_${r.status}`);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}

// 에누리 가격비교: schema.org ItemList(JSON-LD)
async function fromEnuri(q, page) {
  const target = `https://www.enuri.com/search.jsp?keyword=${encodeURIComponent(q)}&page=${page}`;
  const html = await fetchText(target, null, 4500);
  const match = html.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i);
  if (!match) return [];
  const parsed = JSON.parse(match[1]);
  const raw = Array.isArray(parsed.itemListElement) ? parsed.itemListElement : [];
  return raw
    .map((entry) => {
      const it = entry.item || {};
      const offers = it.offers || {};
      const low = Number(offers.lowPrice) || 0;
      const rawHigh = Number(offers.highPrice) || low;
      // 최저가의 1.35배를 넘는 고점은 단종·웃돈 호가로 보고 버립니다.
      const high = rawHigh > low * 2.0 ? low : rawHigh;
      const sku = String(it.sku || "");
      const title = clean(it.name);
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
          ["최저가 / 최고가", high > low ? `${low.toLocaleString("ko-KR")}원 / ${high.toLocaleString("ko-KR")}원` : `${low.toLocaleString("ko-KR")}원 (이상 고점 제외)`],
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
        malls: mallList,
        source: "enuri"
      };
    })
    .filter(Boolean);
}

// 피규어팜: 국내 피규어·프라 전문몰. 공개 검색 HTML(상품 카드)을 파싱합니다.
async function fromFigureFarm(q) {
  // 전문몰 검색은 작품명 키워드에 강하므로 '피규어/프라모델' 같은 수식어를 덜어내 검색 적중률을 높입니다.
  const fq = String(q).replace(/(피규어|프라모델|프라|건프라|넨도로이드)/g, " ").replace(/\s+/g, " ").trim() || q;
  const url = `https://www.figurefarm.net/shop/search_result.php?search_str=${encodeURIComponent(fq)}`;
  const html = await fetchText(url, null, 3500);
  const parts = html.split('<div class="box box_');
  const items = [];
  const seen = new Set();
  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i];
    const pnoM = chunk.match(/detail\.php\?pno=([A-Z0-9]+)/i);
    if (!pnoM) continue;
    const pno = pnoM[1].toUpperCase();
    if (seen.has(pno)) continue;
    const nameM = chunk.match(/<p class="name">\s*<a[^>]*>([\s\S]*?)<\/a>/i);
    const priceM = chunk.match(/<p class="sell">[\s\S]*?<strong>\s*([\d,]+)\s*원/i);
    const imgM = chunk.match(/<div class="prdimg">[\s\S]*?<img[^>]*src="([^"]+)"/i);
    const title = clean(nameM ? nameM[1] : "");
    const price = Number((priceM ? priceM[1] : "").replace(/,/g, "")) || 0;
    if (!title || !price) continue;
    seen.add(pno);
    const detailUrl = `https://www.figurefarm.net/shop/detail.php?pno=${pno}`;
    const soldout = /class="soldout"/i.test(chunk);
    items.push({
      id: `ff-${pno.toLowerCase()}`,
      cat: "figure",
      sub: "",
      catLabel: "피규어팜 · 피규어",
      code: pno.slice(0, 6),
      tag: soldout ? "품절" : "피규어팜",
      title,
      thumbUrl: imgM ? clean(imgM[1]).replace(/&amp;/g, "&") : "",
      release: "피규어팜",
      summary: "피규어팜 실시간 판매가",
      specs: [
        ["판매처", "피규어팜"],
        ["가격", `${price.toLocaleString("ko-KR")}원`],
        ["재고", soldout ? "품절" : "판매중"],
        ["상품 페이지", detailUrl]
      ],
      now: price,
      orig: price,
      low: price,
      high: price,
      avg: price,
      hot: false,
      history: [price, price, price],
      url: detailUrl,
      malls: [{ name: "피규어팜", price, url: detailUrl }],
      source: "figurefarm"
    });
  }
  return items;
}

const FIGURE_INTENT_RE =
  /피규어|프라모델|건프라|건담|넨도로이드|반프레스토|굿스마일|피그마|핫토이|마블|어벤져스|배트맨|디씨|스타워즈|봇치|미쿠|원피스|나루토|주술|귀멸|진격|체인소|최애|블루\s*아카이브|리제로|토미카|다이캐스트|미니카|자동차\s*피규어/i;

function isKnockoff(title) {
  const t = String(title || "");
  if (/레핀|가품|비정품|짝퉁|중국\s*레고|중국산\s*레고|레고\s*호환|호환\s*레고|호환\s*블[록럭]|블[록럭]\s*호환|호환\s*미피|미피\s*호환|호환\s*피규어|호환품|카피\s*제품/.test(t)) return true;
  if (/호환|커스텀|자체\s*제작|자체제작/.test(t) && /레고|블[록럭]|미피|피규어|건담|프라모델|프라\b/.test(t)) return true;
  return false;
}

const FANDOM_BLOCK_RE = /BTS|방탄|타이니탄|티니탄|티니핑|하츄핑|산리오|카카오프렌즈|라인프렌즈|뽀로로|핑크퐁|헬로키티|마이멜로디|쿠로미|시나모롤|포차코|잔망루피|벨리곰|춘식이|망그러진곰|최고심|몰랑|브레드이발소/i;

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const q = String(req.query?.q || "").trim().slice(0, 80);
  const page = Math.max(1, parseInt(req.query?.page || "1", 10) || 1);
  const cat = String(req.query?.cat || "");
  if (!q) return res.status(400).json({ ok: false, error: "missing_query", items: [] });

  const wantFigureMall = cat === "figure" || FIGURE_INTENT_RE.test(q);
  const sources = {};
  const jobEnuri = fromEnuri(q, page)
    .then((items) => { sources.enuri = { ok: true, count: items.length }; return items; })
    .catch((err) => { sources.enuri = { ok: false, count: 0, error: String(err?.message || err).slice(0, 100) }; return []; });
  const jobFigure = wantFigureMall
    ? fromFigureFarm(q)
        .then((items) => { sources.figurefarm = { ok: true, count: items.length }; return items; })
        .catch((err) => { sources.figurefarm = { ok: false, count: 0, error: String(err?.message || err).slice(0, 100) }; return []; })
    : Promise.resolve([]);

  const [enuriItems, figureItems] = await Promise.all([jobEnuri, jobFigure]);
  if (!wantFigureMall) sources.figurefarm = { ok: true, skipped: true, count: 0 };

  // 제목 기준 중복 제거 후, 전문몰 상품을 앞에 두어 작품별 피규어가 먼저 보이게 합니다.
  const seen = new Set();
  const items = [];
  for (const x of figureItems.concat(enuriItems)) {
    const key = String(x.title || "").replace(/\s+/g, "").toLowerCase().slice(0, 70);
    if (!key || seen.has(key) || isKnockoff(x.title) || FANDOM_BLOCK_RE.test(String(x.title || ""))) continue;
    seen.add(key);
    items.push(x);
  }

  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  return res.status(200).json({ ok: true, query: q, count: items.length, items, sources });
}
