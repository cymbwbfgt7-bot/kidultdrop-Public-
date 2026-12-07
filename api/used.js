// 중고 3사(당근마켓 · 중고나라 · 번개장터) 실시간 검색 결과를 하나의 형태로 정규화합니다.
// - 당근마켓: 공개 검색 HTML 의 schema.org ItemList(JSON-LD)
// - 중고나라: 공개 검색 HTML 의 상품 카드
// - 번개장터: 공개 검색 JSON API (api.bunjang.co.kr/api/search/v8/pw/product/specs/keyword)
// 특정 플랫폼이 응답하지 않으면 가짜 데이터를 만들지 않고 platforms 상태로 정직하게 알립니다.
import { harden, methodAllowed, cleanText, publicError } from "./_security.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function isBaitPrice(p) {
  const n = Number(p) || 0;
  if (n < 3000 || n > 50000000) return true;
  const s = String(Math.round(n));
  if (/^(\d)\1+$/.test(s)) return true;
  return ["1234", "12345", "123456", "9999", "99999", "999999", "9999999", "99999999"].includes(s);
}

function isKnockoff(title) {
  const t = String(title || "");
  if (/레핀|가품|비정품|짝퉁|중국\s*레고|중국산\s*레고|레고\s*호환|호환\s*레고|호환\s*블[록럭]|블[록럭]\s*호환|호환\s*미피|미피\s*호환|호환\s*피규어|호환품|카피\s*제품/.test(t)) return true;
  if (/호환|커스텀|자체\s*제작|자체제작/.test(t) && /레고|블[록럭]|미피|피규어|건담|프라모델|프라\b/.test(t)) return true;
  return false;
}

function isUsedNoise(title) {
  const t = String(title || "");
  return /케이스|커버|파우치|키링|키홀더|스트랩|보호필름|필름|실리콘|철가루|한쪽|왼쪽\s*유닛|오른쪽\s*유닛|빈박스|공박스|박스만|박스\s*단품|설명서|본체만|충전\s*본체|충전기만|부품용|부품\s*용|고장|불량|먹통|액정만|보드만|잔여|잔량|미개봉\s*박스|정품박스|케이블|젠더|어댑터|거치대|스탠드만|리모컨|사용감|낱개|단품\s*선택|쿨러|방열판|백플레이트|브라켓|지지대|수직\s*마운트|그래픽\s*카드\s*팬|글카\s*팬|전용\s*액자|액자|쿨링\s*팬/.test(t);
}

function clean(s) {
  return String(s == null ? "" : s)
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchText(url, headers, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 2500);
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

async function fromDaangn(q) {
  const url = `https://www.daangn.com/kr/buy-sell/s/?search=${encodeURIComponent(q)}`;
  const html = await fetchText(url, null, 6000);
  const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  const items = [];
  for (const b of blocks) {
    let data;
    try { data = JSON.parse(b[1]); } catch (e) { continue; }
    const list = Array.isArray(data.itemListElement) ? data.itemListElement : [];
    for (const entry of list) {
      const it = (entry && entry.item) || {};
      const price = Number((it.offers && it.offers.price) || 0);
      const title = clean(it.name);
      if (!title || !price || price < 1000) continue;
      const link = String(it.url || "");
      if (!link.includes("daangn.com")) continue;
      items.push({
        id: "dd-" + link.split("/").filter(Boolean).pop(),
        platform: "daangn",
        title,
        price,
        thumb: String(it.image || ""),
        region: "",
        status: "중고",
        url: link
      });
    }
  }
  return { platform: "daangn", items };
}

async function fromJoongna(q) {
  const url = `https://web.joongna.com/search/${encodeURIComponent(q)}`;
  const html = await fetchText(url, null, 2500);
  const parts = html.split('href="/product/');
  const items = [];
  const seen = new Set();
  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i];
    const idm = chunk.match(/^(\d+)/);
    if (!idm) continue;
    const pid = idm[1];
    if (seen.has(pid)) continue;
    const imgM = chunk.match(/<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)"/i);
    const titleM = chunk.match(/<p class="typo-body-sm-medium-14[^"]*">([^<]+)<\/p>/i);
    const priceM = chunk.match(/typo-title-lg-semibold-18">([\d,]+)<\/span>/i);
    const title = clean(titleM ? titleM[1] : (imgM ? String(imgM[2]).replace(/\s*이미지$/, "") : ""));
    const price = Number((priceM ? priceM[1] : "").replace(/,/g, "")) || 0;
    if (!title || !price) continue;
    // 1원·"판매합니다" 같은 자리만 잡는 거래글은 시세를 왜곡하므로 제외합니다.
    if (price < 1000) continue;
    if (price < 3000 && /판매합니다|삽니다|교환|나눔/.test(title)) continue;
    seen.add(pid);
    const regionM = chunk.match(/(서울|경기|인천|부산|대구|광주|대전|울산|세종|강원|충북|충남|전북|전남|경북|경남|제주)\s?[가-힣]{1,6}(시|구|군|동)(?![가-힣-])/);
    items.push({
      id: "jn-" + pid,
      platform: "joongna",
      title,
      price,
      thumb: imgM ? clean(imgM[1]).replace(/&amp;/g, "&") : "",
      region: regionM ? clean(regionM[0]) : "",
      status: "중고",
      url: `https://web.joongna.com/product/${pid}`
    });
  }
  return { platform: "joongna", items };
}

// Cloudflare Workers(키덜트드롭 Pages)에서는 daangn.com 이 IP 차단되어 당근 결과가 늘 0건입니다.
// 기존 Vercel 배포(kidultdrop-kr.vercel.app)는 당근이 정상 수집되므로, Workers 환경에서만
// 같은 검색어의 당근 결과를 Vercel API에서 받아와 합칩니다. (Vercel 자신은 이 경로를 타지 않아 재귀 호출이 없습니다.)
const DAANGN_FALLBACK_BASE = "https://kidultdrop-kr.vercel.app/api/used";

function isCloudflareRuntime(req) {
  const h = (req && req.headers) || {};
  return !!(h["cf-ray"] || h["cf-connecting-ip"] || h["CF-Ray"] || h["CF-Connecting-IP"]);
}

async function fromDaangnFallback(q) {
  const text = await fetchText(
    `${DAANGN_FALLBACK_BASE}?q=${encodeURIComponent(q)}`,
    { Accept: "application/json" },
    9000
  );
  const data = JSON.parse(text);
  const rows = data && Array.isArray(data.items) ? data.items : [];
  const items = rows
    .filter((x) => x && x.platform === "daangn" && x.title && Number(x.price) > 0 && /^https?:/i.test(String(x.url || "")))
    .map((x) => ({
      id: String(x.id || "dd-" + String(x.url).split("/").filter(Boolean).pop()),
      platform: "daangn",
      title: clean(x.title),
      price: Number(x.price) || 0,
      thumb: String(x.thumb || x.image || ""),
      region: clean(x.region),
      status: "중고",
      url: String(x.url)
    }));
  return { platform: "daangn", items };
}

async function fromBunjang(q) {
  const url =
    "https://api.bunjang.co.kr/api/search/v8/pw/product/specs/keyword?q=" +
    encodeURIComponent(q) +
    "&sort=score";
  const text = await fetchText(url, {
    Accept: "application/json",
    Origin: "https://m.bunjang.co.kr",
    Referer: "https://m.bunjang.co.kr/"
  });
  const data = JSON.parse(text);
  const blocks =
    (data && data.data && data.data.searchSpec && data.data.searchSpec.uiBlockList) || [];
  const main = blocks.find((b) => b && b.blockType === "productList.grid.main");
  const rows = (main && main.searchResponse && main.searchResponse.data) || [];
  const items = [];
  for (const r of rows) {
    if (!r || r.ad || r.type === "AD") continue;
    const title = clean(r.name);
    const price = Number(r.price) || 0;
    if (!title || !price || price < 1000 || !r.pid) continue;
    items.push({
      id: "bj-" + r.pid,
      platform: "bunjang",
      title,
      price,
      thumb: String(r.productImage || "").replace("{res}", "500"),
      region: "",
      status: r.status === "SELLING" ? "판매중" : r.status === "SOLD_OUT" ? "판매완료" : "중고",
      url: `https://m.bunjang.co.kr/products/${r.pid}`
    });
  }
  return { platform: "bunjang", items };
}

export default async function handler(req, res) {
  harden(res);
  if (!methodAllowed(req, res, ["GET"])) return;

  const q = cleanText(req.query && req.query.q, 60);
  if (!q) {
    return res.status(400).json({ ok: false, error: "missing_query", items: [], platforms: {} });
  }

  const jobs = [
    { key: "daangn", run: () => fromDaangn(q) },
    { key: "joongna", run: () => fromJoongna(q) },
    { key: "bunjang", run: () => fromBunjang(q) }
  ];
  // Workers에서는 당근이 차단되므로, 같은 요청에서 Vercel의 당근 수집 결과도 함께 받아 둡니다.
  const useFallback = isCloudflareRuntime(req);
  if (useFallback) jobs.push({ key: "daangn_fallback", run: () => fromDaangnFallback(q) });
  const settled = await Promise.allSettled(jobs.map((j) => j.run().catch(() => j.run())));

  const items = [];
  const platforms = {};
  let fallbackItems = [];
  settled.forEach((r, i) => {
    const key = jobs[i].key;
    if (key === "daangn_fallback") {
      if (r.status === "fulfilled" && r.value && Array.isArray(r.value.items)) fallbackItems = r.value.items;
      return;
    }
    if (r.status === "fulfilled" && r.value && Array.isArray(r.value.items)) {
      items.push(...r.value.items);
      platforms[key] = { ok: true, count: r.value.items.length };
    } else {
      const err = r.status === "rejected" ? String((r.reason && r.reason.message) || r.reason) : "empty";
      platforms[key] = { ok: false, count: 0, error: err === "empty" ? "empty" : publicError(r.reason) };
    }
  });

  // 같은 플랫폼 안에서는 낮은 가격순, 플랫폼 순서는 당근·중고나라·번개장터.
  const order = { daangn: 0, joongna: 1, bunjang: 2 };
  const isSane = (x) =>
    x && x.price >= 3000 && x.price <= 50000000 &&
    !isBaitPrice(x.price) && !isKnockoff(x.title) && !isUsedNoise(x.title);
  let sane = items.filter(isSane);

  // 당근이 0건이면 Vercel에서 받은 당근 결과로 채웁니다(중복 아이디 제외).
  let daangnFromFallback = false;
  if (useFallback && !sane.some((x) => x.platform === "daangn")) {
    const fb = fallbackItems.filter(isSane);
    if (fb.length) {
      const seen = new Set(sane.map((x) => x.id));
      for (const x of fb) {
        if (seen.has(x.id)) continue;
        seen.add(x.id);
        sane.push(x);
      }
      daangnFromFallback = true;
    }
    if (!platforms.daangn) platforms.daangn = { ok: true, count: 0 };
    if (daangnFromFallback) {
      platforms.daangn.ok = true;
      platforms.daangn.fallback = "vercel";
      delete platforms.daangn.error;
    }
  }

  sane.sort((a, b) => (order[a.platform] - order[b.platform]) || (a.price - b.price));
  for (const key of Object.keys(platforms)) {
    if (platforms[key].ok) platforms[key].count = sane.filter(x => x.platform === key).length;
  }

  res.setHeader("Cache-Control", "public, s-maxage=180, stale-while-revalidate=600");
  return res.status(200).json({
    ok: true,
    query: q,
    count: sane.length,
    items: sane,
    platforms,
    fetchedAt: new Date().toISOString()
  });
}
