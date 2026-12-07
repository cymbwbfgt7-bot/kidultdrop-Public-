// 중고 3사(당근마켓 · 중고나라 · 번개장터) 실시간 검색 결과를 하나의 형태로 정규화합니다.
// - 당근마켓: 공개 검색 HTML 의 schema.org ItemList(JSON-LD)
// - 중고나라: 공개 검색 HTML 의 상품 카드
// - 번개장터: 공개 검색 JSON API (api.bunjang.co.kr/api/search/v8/pw/product/specs/keyword)
// 특정 플랫폼이 응답하지 않으면 가짜 데이터를 만들지 않고 platforms 상태로 정직하게 알립니다.
import { harden, methodAllowed, cleanText, publicError } from "./_security.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// 중고 매물은 올라오고 내려가는 속도가 빨라, 엣지 신선도 90초 + 그 뒤 8분은 옛 응답을 즉시 주면서 갱신합니다.
const USED_CC = "public, s-maxage=90, stale-while-revalidate=480";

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
  // 당근 검색 HTML은 400KB가 넘어 4초 안팎이 걸립니다. 끊지 않고 받되, 응답을 끌지 않게 4초에서 자릅니다.
  const html = await fetchText(url, null, 4000);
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
  // 예전에는 6초씩 최대 2회(=최악 12초)를 기다렸습니다. 한 번 늦으면 두 번째도 늦는 경우가 대부분이라
  // 재시도를 걷어내고 한 번만, 4.5초 예산으로 부릅니다(당근 HTML 자체가 4초 안팎).
  // 그 사이 다른 두 플랫폼은 이미 결과를 냈으므로, 실패해도 platforms 상태로 정직하게 알립니다.
  const text = await fetchText(
    `${DAANGN_FALLBACK_BASE}?q=${encodeURIComponent(q)}`,
    { Accept: "application/json" },
    4500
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

// 3~5분 캐시 — 탭을 오가거나 같은 검색어를 다시 볼 때 0.1초대에 응답합니다.
// (인메모리 + Cloudflare Cache API 둘 다 사용)
const MEM = new Map();
const MEM_TTL = 90000; // 엣지 캐시(fresh 90초)와 같은 주기로 맞춥니다.
function memGet(q) {
  const hit = MEM.get(q);
  if (!hit) return null;
  if (Date.now() - hit.t > MEM_TTL) { MEM.delete(q); return null; }
  return hit.payload;
}
function memSet(q, payload) {
  if (MEM.size > 300) MEM.clear();
  MEM.set(q, { t: Date.now(), payload });
}
function cacheUrl(q) {
  return "https://kidultdrop.com/__kd_cache/used?q=" + encodeURIComponent(q);
}
async function edgeGet(q) {
  try {
    if (typeof caches === "undefined" || !caches.default) return null;
    const r = await caches.default.match(new Request(cacheUrl(q)));
    if (!r) return null;
    return await r.json();
  } catch (e) { return null; }
}
async function edgePut(q, payload) {
  try {
    if (typeof caches === "undefined" || !caches.default) return;
    await caches.default.put(
      new Request(cacheUrl(q)),
      new Response(JSON.stringify(payload), {
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, s-maxage=90, stale-while-revalidate=480" }
      })
    );
  } catch (e) {}
}

export default async function handler(req, res) {
  harden(res);
  if (!methodAllowed(req, res, ["GET"])) return;

  const q = cleanText(req.query && req.query.q, 60);
  if (!q) {
    return res.status(400).json({ ok: false, error: "missing_query", items: [], platforms: {} });
  }

  const cached = memGet(q) || (await edgeGet(q));
  if (cached) {
    if (!memGet(q)) memSet(q, cached);
    res.setHeader("Cache-Control", USED_CC);
    return res.status(200).json(cached);
  }

  // Workers에서는 당근이 IP 차단되므로 처음부터 Vercel의 당근 수집을 병렬로 부릅니다(헛돌지 않게).
  const useFallback = isCloudflareRuntime(req);
  const jobs = [
    { key: "joongna", run: () => fromJoongna(q) },
    { key: "bunjang", run: () => fromBunjang(q) }
  ];
  if (useFallback) jobs.push({ key: "daangn_fallback", run: () => fromDaangnFallback(q) });
  else jobs.push({ key: "daangn", run: () => fromDaangn(q) });
  // 예전에는 실패한 플랫폼을 곧바로 한 번 더 불렀는데(.catch(() => j.run())), 타임아웃으로 끊긴 요청을
  // 다시 부르면 대기 시간이 그대로 2배가 됩니다. 재시도 없이 병렬 1회로만 모읍니다.
  const settled = await Promise.allSettled(jobs.map((j) => j.run()));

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

  const payload = {
    ok: true,
    query: q,
    count: sane.length,
    items: sane,
    platforms,
    fetchedAt: new Date().toISOString()
  };
  memSet(q, payload);
  await edgePut(q, payload);
  // 당근이 비어 3사 중 2곳만 찬 응답은 30초만 믿습니다(곧 다시 받아 당근을 채우기 위해).
  const degraded = useFallback && !(platforms.daangn && platforms.daangn.count);
  if (degraded) res.setHeader("x-kd-fresh", "30");
  res.setHeader("Cache-Control", USED_CC);
  return res.status(200).json(payload);
}
