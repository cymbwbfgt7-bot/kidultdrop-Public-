// 이베이 시세 조회 — KIDULT DROP · 도감 「+ 상품 추가」 검색의 해외 다리
// GET /api/ebay?q=치이카와
//
// 무엇을 하나
// - 도감 검색에서 국내 신품(/api/search)·중고 3사(/api/used)와 나란히 쓰는 '이베이' 가격입니다.
//   응답은 원화로 환산한 매물 목록이고, 브라우저가 나머지 두 곳과 함께 중앙값을 계산합니다.
// - 한글 대표 키워드는 영문으로 자동 변환합니다(치이카와→chiikawa, 시나모롤→cinnamoroll …).
//   남는 한글 낱말은 뜻이 통하는 영문으로 바꾸고(마스코트→mascot), 그래도 남으면 버립니다.
// - 자격증명(EBAY_CLIENT_ID/SECRET)이 없거나 이베이가 막으면 200 + items:[] + reason 으로
//   조용히 끝냅니다. 도감 검색 전체가 멈추면 안 되기 때문입니다(클라이언트는 국내 값으로 계속 계산).
import { harden, methodAllowed, cleanText } from "./_security.js";
import { refreshEnv, fetchEbay, getFx, toKrw, parseQuery, blockReason } from "./overseas.js";

const TIMEOUT_MS = 4200;
const MAX_ITEMS = 30;

// 대표 키덜트 키워드 — 검색어에 들어 있으면 영문으로 바꿔 이베이에 넘깁니다.
// (앞에 있는 것이 더 긴 표현이라 '실바니안 패밀리'가 '실바니안'보다 먼저 걸립니다)
const KO2EN = [
  ["실바니안 패밀리", "sylvanian families"],
  ["실바니안패밀리", "sylvanian families"],
  ["실바니안", "sylvanian families"],
  ["치이카와", "chiikawa"],
  ["하치와레", "hachiware"],
  ["우사기", "usagi"],
  ["먼작귀", "chiikawa"],
  ["시나모롤", "cinnamoroll"],
  ["쿠로미", "kuromi"],
  ["마이멜로디", "my melody"],
  ["폼폼푸린", "pompompurin"],
  ["헬로키티", "hello kitty"],
  ["산리오", "sanrio"],
  ["포차코", "pochacco"],
  ["구데타마", "gudetama"],
  ["짱구", "crayon shin-chan"],
  ["도라에몽", "doraemon"],
  ["스누피", "snoopy"],
  ["포켓몬", "pokemon"],
  ["피카츄", "pikachu"],
  ["이브이", "eevee"],
  ["리자몽", "charizard"],
  ["뮤츠", "mewtwo"],
  ["건담", "gundam"],
  ["건프라", "gunpla"],
  ["프라모델", "model kit"],
  ["원피스", "one piece"],
  ["나루토", "naruto"],
  ["드래곤볼", "dragon ball"],
  ["주술회전", "jujutsu kaisen"],
  ["귀멸의 칼날", "demon slayer"],
  ["귀멸", "demon slayer"],
  ["블리치", "bleach"],
  ["진격의 거인", "attack on titan"],
  ["세일러문", "sailor moon"],
  ["에반게리온", "evangelion"],
  ["가면라이더", "kamen rider"],
  ["울트라맨", "ultraman"],
  ["스타워즈", "star wars"],
  ["마블", "marvel"],
  ["디즈니", "disney"],
  ["미니언즈", "minions"],
  ["해리포터", "harry potter"],
  ["레고", "lego"],
  ["젤리캣", "jellycat"],
  ["냥코대전쟁", "the battle cats"],
  ["뽀로로", "pororo"],
  ["카카오프렌즈", "kakao friends"],
  ["라인프렌즈", "line friends"],
  ["디즈니프린세스", "disney princess"],
  ["토토로", "totoro"],
  ["지브리스튜디오", "studio ghibli"],
  ["지브리", "ghibli"],
  ["가챠", "gacha"],
  ["가샤폰", "gashapon"],
  ["한정판", "limited"],
  ["미개봉", "sealed"],
  ["정품", "official"],
  ["피규어", "figure"],
  ["미니피규어", "minifigure"],
  ["미니피겨", "minifigure"],
  ["인형", "plush"],
  ["봉제", "plush"],
  ["마스코트", "mascot"],
  ["쿠션", "cushion"],
  ["키링", "keychain"],
  ["키홀더", "keychain"],
  ["아크릴", "acrylic"],
  ["스탠드", "stand"],
  ["카드", "card"],
  ["부스터박스", "booster box"],
  ["봉입", "sealed"],
  ["세트", "set"],
  ["박스", "box"],
  ["컬렉션", "collection"]
];

// 이베이에 그대로 보내면 안 되는 낱말(가격이 진짜 상품이 아니라 수수료·배송·설명과 섞이는 경우).
const DROP_TOKENS = /^(주문|판매|구매|최저가|시세|가격|중고|새상품|무료배송|당일|예약|문의|재고|국내|한국|정가|할인|이벤트|도감|모음|전체|상품|제품)$/;

function translateForEbay(raw) {
  let text = String(raw || "");
  const used = [];
  // 긴 표현부터 바꿔 끼웁니다.
  for (const [ko, en] of KO2EN) {
    if (!ko) continue;
    if (text.indexOf(ko) >= 0 && !used.includes(en)) {
      text = text.split(ko).join(" " + en + " ");
      used.push(en);
    }
  }
  const latin = [];
  const hangul = [];
  for (const tok of text.replace(/[()[\]{}·,|/]/g, " ").split(/\s+/)) {
    const t = tok.replace(/[^0-9A-Za-z가-힣]/g, "");
    if (!t) continue;
    if (/[가-힣]/.test(t)) hangul.push(t);
    else if (!latin.map((x) => x.toLowerCase()).includes(t.toLowerCase())) latin.push(t);
  }
  // 한글만 남았다면 overseas.js 의 기존 변환표(건담·스위치 등)를 한 번 더 시도합니다.
  let words = latin.slice(0, 6);
  if (!words.length) {
    try {
      const kw = parseQuery(raw, "");
      const models = (kw.models || []).map((m) => m.label);
      const brand = kw.brand && (kw.brand.latin || kw.brand.key);
      const latinWords = (kw.latinWords || []).slice(0, 3);
      words = [brand, ...models, ...latinWords].filter(Boolean).slice(0, 5);
    } catch (e) {
      words = [];
    }
  }
  if (!words.length) {
    // 마지막 수단: 한글 낱말을 로마자 느낌으로도 못 바꾸므로, 남은 라틴 글자만 씁니다.
    const ascii = String(raw || "").replace(/[^0-9A-Za-z ]/g, " ").trim();
    if (ascii) words = ascii.split(/\s+/).slice(0, 5);
  }
  const cleaned = words.filter((w) => !DROP_TOKENS.test(w) && w.length > 0);
  return {
    en: (cleaned.length ? cleaned : words).join(" ").slice(0, 90),
    leftover: hangul.slice(0, 4)
  };
}

function clampText(v, n) {
  return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
}

export default async function handler(req, res) {
  harden(res);
  if (!methodAllowed(req, res, ["GET"])) return;

  const q = cleanText(req.query && req.query.q, 80);
  const want = Math.max(1, Math.min(MAX_ITEMS, parseInt(String((req.query && req.query.n) || ""), 10) || MAX_ITEMS));

  if (!q) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ ok: true, q: "", en: "", items: [], count: 0, reason: "missing_query" });
  }

  // Pages Functions 는 환경변수를 context.env 로만 주므로, 요청마다 process.env 로 옮겨진 값을 다시 읽습니다.
  try {
    refreshEnv();
  } catch (e) {
    /* env 를 못 읽어도 아래에서 자격증명 없음으로 처리됩니다. */
  }

  const tr = translateForEbay(q);
  if (!tr.en || blockReason(tr.en)) {
    res.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=1800");
    return res.status(200).json({ ok: true, q, en: tr.en, items: [], count: 0, reason: "no_query" });
  }

  let fx = { krwPerUsd: 1350, krwPerJpy: 9 };
  let raw = { ok: false, reason: "fetch_error", items: [] };
  try {
    const [fxRes, ebayRes] = await Promise.all([getFx(), fetchEbay(tr.en, TIMEOUT_MS)]);
    if (fxRes && fxRes.krwPerUsd) fx = fxRes;
    raw = ebayRes || raw;
  } catch (e) {
    raw = { ok: false, reason: "fetch_error", items: [] };
  }

  const items = [];
  for (const it of raw.items || []) {
    const priceKrw = toKrw(Number(it.price) || 0, String(it.currency || "USD").toUpperCase(), fx);
    if (!priceKrw || priceKrw < 1000) continue;
    const title = clampText(it.title, 160);
    if (!title) continue;
    // 호환품·레플리카·부품만 파는 매물은 시세에서 뺍니다(국내 계산과 같은 기준).
    if (blockReason(title)) continue;
    const shipKrw = it.shipFree ? 0 : toKrw(Number(it.shipRaw) || 0, String(it.currency || "USD").toUpperCase(), fx);
    items.push({
      id: clampText(it.id, 40),
      source: "ebay",
      title,
      price: Number(it.price) || 0,
      currency: String(it.currency || "USD").toUpperCase(),
      priceKrw,
      shipKrw: Math.max(0, shipKrw || 0),
      condition: clampText(it.condition, 20),
      thumb: /^https:\/\//i.test(String(it.thumb || "")) ? String(it.thumb).slice(0, 400) : "",
      url: String(it.url || "")
    });
    if (items.length >= want) break;
  }

  res.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=1800");
  return res.status(200).json({
    ok: true,
    q,
    en: tr.en,
    count: items.length,
    items,
    reason: items.length ? "" : raw.reason || "empty",
    fx: { krwPerUsd: Math.round(fx.krwPerUsd) },
    fetchedAt: new Date().toISOString()
  });
}

export { translateForEbay };
