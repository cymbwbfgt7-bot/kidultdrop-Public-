// 해외 직구 1:1 정품 검증 + 관부가세 포함 원화 최종가 API
// GET /api/overseas?q=레고 75375&domPrice=129000&cat=lego
//
// 무엇을 하나
// - 국내 최저가(domPrice)와 비교할 해외 후보를 알리익스프레스 · 아마존 재팬 · 이베이 3곳에서 병렬로 모읍니다.
// - 3곳 모두에 같은 '정품 3중 안전장치'를 적용합니다.
//     ① 블랙리스트 키워드(호환·레플리카·LED·조명·케이스·부품·중고 …) 즉시 탈락
//     ② 고유 모델번호/품번(75375, Y700, MG 사자비, G PRO X, RTX 5070 …) 필수 일치 + 상위/하위 기종 가드
//     ③ 최종 원화가 < domPrice * 0.50 이면 가품·부속품·미끼로 보고 탈락
// - 배송비·관부가세(미화 $150 초과 시 18%)를 더한 '원화 최종 총액'으로만 비교합니다.
// - savedKrw >= 5000 && savedPct >= 10 일 때만 { cheaper: true } 로 최저가 1곳 + 차순위 대안 2건을 돌려줍니다.
//   확신이 없으면 언제나 { cheaper: false } 만 돌려줍니다(잘못된 추천보다 침묵이 낫습니다).
//
// 왜 이렇게 만들었나
// - 알리: 이미 Portals 7% 제휴(api/_affiliate.js, toAliExpressUrl)가 붙어 있어 실제 수익이 나는 채널입니다.
//   검색 HTML(ko.aliexpress.com/w/wholesale-*.html)은 쿠키 aep_usuc_f=site=kor&c_tp=KRW 를 주면
//   한국어 제목·KRW 가격·'무료 배송'·도착예정 배지를 그대로 돌려줍니다. 다만 연속 요청 시 x5sec 차단이
//   걸리므로(api/ali.js 주석 참고) 실패하면 스냅샷(api/ali-data.js)으로 폴백합니다.
// - 아마존 재팬: www.amazon.co.jp/s 검색 결과 HTML의 data-component-type="s-search-result" 블록을 직접
//   파싱합니다(ASIN·제목·￥가격). 2026-12-07 실측 39~47건 파싱 성공. 간헐 503(과도 요청)은 스킵 처리.
// - 이베이: 서버리스 IP에서는 www.ebay.com 검색이 403(Error Page)로 막힙니다(2026-12-07 실측, RSS·모바일·
//   영국 사이트 모두 동일). 그래서 공식 Browse API 자격증명(EBAY_CLIENT_ID/SECRET)이 있으면 그 경로를 쓰고,
//   없거나 실패하면 이 채널만 조용히 건너뜁니다(다른 두 곳 결과는 그대로 사용).
// - 제휴 태그: 알리는 기존 딥링크, 아마존 재팬은 ?tag=AMAZON_JP_TAG, 이베이는 &campid=EBAY_CAMPAIGN_ID.
//   태그가 없으면 원 링크를 그대로 돌려주고, 나중에 env만 넣으면 바로 수익 링크가 됩니다.
//
// 주의: 이 파일은 읽기 전용 헬퍼(api/_affiliate.js, api/_security.js, api/_ali.js, api/ali-data.js)만 씁니다.
import { toAliExpressUrl } from "./_affiliate.js";
import { harden, methodAllowed, cleanText } from "./_security.js";
import { parseAliSearchHtml } from "./_ali.js";
import { ALI_SNAPSHOT } from "./ali-data.js";

/* ────────────────────────── 튜닝 상수 ────────────────────────── */
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const ALI_COOKIE = "aep_usuc_f=site=kor&c_tp=KRW&region=KR&b_locale=ko_KR; intl_locale=ko_KR";

// Vercel(Node)·Cloudflare Workers 양쪽에서 동작하도록 env는 방어적으로 읽습니다.
// 2026-12-07: Cloudflare Pages 는 환경변수를 context.env 로만 주므로 functions/api/[[path]].js 가
// 요청마다 globalThis.process.env 에 옮겨 둡니다. 그래서 모듈 로드 시점이 아니라 요청 시점에
// refreshEnv() 로 다시 읽습니다(AMAZON_JP_TAG·EBAY_CAMPAIGN_ID 등 제휴 태그 포함).
let SOURCE_TIMEOUT_MS = 2800;
// 알리 검색 HTML은 1MB 안팎이라 회선에 따라 2.8초를 넘깁니다(2026-12-07 엣지 실측). 이 채널만 여유를 둡니다.
let ALI_TIMEOUT_MS = 3800;

const MIN_SAVE_KRW = 5000; // 이보다 적게 아끼면 추천하지 않음
const MIN_SAVE_PCT = 10; // 10% 미만 절약도 추천하지 않음
const FAKE_PRICE_RATIO = 0.50; // domPrice * 0.50 미만 = 가품·부속품·미끼 매물
// 2026-12-07 상향(0.35 → 0.50): 로지텍 G502 X LIGHTSPEED(국내 122,630원)에 알리 46,769원(38%) 매물이
// 0.35 바닥선을 통과해 '62% 절약'으로 노출됐습니다. 정품 직구는 관부가세·배송비를 더해도 국내 최저가의
// 절반 아래로 내려오기 어렵고, 그 아래는 대부분 부품·병행 미끼·가품이라 반값 미만은 자동 제외합니다.
// 같은 모델 후보들의 중간값 대비 이보다 싸면 '너무 좋은 가격'으로 보고 제외합니다.
// (RTX 5070이 국내가의 절반 값에 올라온 식의 사기성 매물을 35% 바닥선만으로는 못 거릅니다.)
const OUTLIER_RATIO = 0.55;
const DUTY_RATIO = 0.18; // $150 초과 시 관부가세(관세 8% + 부가세 10%) 근사치
const TAX_FREE_USD = 150; // 목록통관 한도

// 환율 폴백(실시간 조회 실패 시). 관부가세 판정이 보수적으로(비싸게) 되도록 살짝 높게 잡습니다.
const FX_FALLBACK = { krwPerUsd: 1350, krwPerJpy: 9.0 };

// 아마존 재팬·이베이는 항목별 실제 배송비를 상품 목록에서 알 수 없어 보수적 추정치를 더합니다.
// (실제보다 비싸게 잡으므로 '더 싸다'는 오판이 나지 않는 방향입니다.)
const AMAZON_JP_SHIP_JPY = 2000;
const ALI_SHIP_KRW = 9900;
const EBAY_SHIP_KRW = 15000;

// 제휴 태그(미설정이면 원 링크 + 태그 훅만 준비) — refreshEnv() 가 요청마다 다시 채웁니다.
let AMAZON_JP_TAG = "";
let EBAY_CAMPAIGN_ID = "";
let EBAY_CLIENT_ID = "";
let EBAY_CLIENT_SECRET = "";

function envText(v, fallback) {
  const s = String(v == null ? "" : v).trim();
  return s || fallback;
}
function envNum(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

// 요청마다 env 를 다시 읽습니다(context.env 주입 후 첫 호출에서 반영).
function refreshEnv() {
  const e = (typeof process !== "undefined" && process.env) || {};
  SOURCE_TIMEOUT_MS = envNum(e.OVERSEAS_SOURCE_TIMEOUT_MS, 2800);
  ALI_TIMEOUT_MS = envNum(e.OVERSEAS_ALI_TIMEOUT_MS, 3800);
  AMAZON_JP_TAG = envText(e.AMAZON_JP_TAG, "");
  EBAY_CAMPAIGN_ID = envText(e.EBAY_CAMPAIGN_ID, "");
  EBAY_CLIENT_ID = envText(e.EBAY_CLIENT_ID, "");
  EBAY_CLIENT_SECRET = envText(e.EBAY_CLIENT_SECRET, "");
}

/* ────────────────────────── 블랙리스트 ────────────────────────── */
// 제목에 이 말이 있으면 '같은 정품'이 아니라고 봅니다(호환품·부속품·LED키트·중고·박스만 등).
// 미개봉(정품)은 아래 preClean 에서 먼저 지워 오탐을 막습니다.
const BLOCK_PATTERNS = [
  // 비정품·호환
  /호환/, /호환품/, /호환용/, /레플리카/i, /replica/i, /짝퉁/, /가품/, /복제/, /모조/, /\bfake\b/i,
  /\bmoc\b/i, /compatible/i, /중국산/, /대체\s*모델/, /대체\s*조립/, /代替/, /互換/,
  // LED·조명·진열
  /\bled\b/i, /조명/, /라이트\s*키트/i, /light\s*kit/i, /アクリル/, /아크릴/,
  // 부속품·액세서리
  /케이스/, /\bcase\b/i, /진열장/, /스탠드/, /スタンド/, /거치대/, /거치/, /받침대/, /브래킷/i, /bracket/i,
  /스티커/, /decal/i, /シール/, /부품/, /パーツ/, /\bparts?\b/i, /\bspare\b/i, /설명서/, /説明書/, /박스만/, /箱のみ/,
  /액세서리/i, /accessor/i, /교체/, /replacement/i, /交換/, /리퍼(?!블릭)/i, /refurb/i, /整備済み/, /벌크/, /\bbulk\b/i,
  /필름/, /강화유리/, /tempered/i, /파우치/, /pouch/i, /커버/, /\bcover\b/i, /カバー/, /덮개/,
  /홀더/, /holder/i, /ホルダー/, /도크/, /\bdock\b/i, /그립/, /\bgrip\b/i, /グリップ/, /테이프/, /\btape\b/i, /스킨/, /\bskin\b/i,
  /스케이트/, /피트/, /어댑터/, /adapter/i, /アダプタ/, /젠더/, /케이블/, /\bcable\b/i, /충전기/, /charger/i,
  // 마우스·PC 주변기기 '본체가 아닌 것' — 동글·수신기·피트·그립테이프·파라코드·쉘 등
  // (G502 X LIGHTSPEED 검색에 '무선 동글'·'마우스 피트'·'그립 테이프'가 섞여 들어오던 오탐 차단)
  /동글/, /수신기/, /리시버/, /파라코드/, /쉘/, /\bdongle\b/i, /\breceiver\b/i,
  /\bskates?\b/i, /mouse\s*feet/i, /grip\s*tape/i, /\bshell\b/i, /\bparacord\b/i,
  /스타일러스/, /stylus/i, /ゲームパッド/,
  /가방/, /보관함/, /트레이/, /마운트/, /\bmount\b/i, /カードリーダー/,
  /모크/, /사은품/, /랜덤/, /random/i, /쿠폰/, /coupon/i, /도색/, /painted/i,
  // 일본어 제목(아마존 재팬) — '〜用/対応'는 대표적인 부속품 표현입니다.
  /ライトキット/, /LEDライト/i, /照明/, /アクリル/, /モデルなし/, /レゴはありません/, /対応/, /ウォールマウント/, /壁掛け/,
  /マウスパッド/, /パッド/, /フィート/, /スケート/, /シート/, /アクセサリー/, /付属品/, /オプション/, /サブスク/,
  // 중고·개봉
  /중고/, /\bused\b/i, /pre-owned/i, /中古/, /開封/, /ジャンク/, /\bjunk\b/i,
  /박스만/, /empty\s*box/i, /미니피규어만/, /figure\s*only/i,
  // 2026-12-22 QA: 부분품·박스 없는 매물·상태 메모(READ)·미니피규어 단품 제외(이베이 자바 헛 사례)
  /\bno\s+(?:original\s+)?(?:box|minifigures?|minifigs?|figures?|figure)\b/i,
  /\bwithout\s+(?:the\s+)?(?:box|minifigures?|minifigs?|figures?|figure)\b/i,
  /\b(?:box|minifigures?|minifigs?|figures?)\s+(?:not\s+included|missing|absent)\b/i,
  /\b(?:box|minifigures?|minifigs?|figures?)\s+only\b/i,
  /\bminifig(?:ure)?s?\s+only\b/i,
  /\bfor\s+parts\b/i, /\bparts\s+only\b/i, /\bmissing\s+(?:parts?|pieces?|minifig\w*)\b/i,
  /\bloose\s+(?:pieces?|parts?|figures?|minifigs?)\b/i,
  /(?:\bREAD\b|read\s+(?:the\s+)?(?:full\s+)?description|READ\s*DESC)/,
  /박스\s*(?:없|미포함|불포함)/, /미니피규어\s*(?:없|미포함|불포함|만|단품)/, /(?:박스|구성품)\s*누락/,
  /\box\s*-?\s*no\s+box\b/i
];

// 정품 표기(브랜드를 못 잡는 일반 상품에서 이 표기가 있어야 통과)
const GENUINE_RE = /정품|공식|정식|오리지널|\bofficial\b|\boriginal\b|정규\s*품|正規|純正|新品|미개봉/i;
const NEGATIVE_RE = /중고|\bused\b|中古|開封|개봉|ジャンク|리퍼(?!블릭)|refurb/i;

/* ────────────────────────── 브랜드 사전 ────────────────────────── */
// brandKey: 사이트 코드 / aliases: 제목에서 찾을 표기 / latin: 검색어로 쓸 영문 표기
const BRANDS = [
  { key: "lego", aliases: ["레고", "lego", "レゴ"], latin: "LEGO" },
  { key: "logitech", aliases: ["로지텍", "logitech", "ロジクール", "ロジテック"], latin: "Logitech" },
  { key: "lenovo", aliases: ["레노버", "lenovo", "レノボ"], latin: "Lenovo" },
  { key: "bandai", aliases: ["반다이", "밴다이", "bandai", "バンダイ"], latin: "BANDAI" },
  { key: "samsung", aliases: ["삼성", "samsung", "サムスン", "갤럭시", "galaxy"], latin: "Samsung" },
  { key: "lg", aliases: ["엘지", "lg전자", "lg electronics"], latin: "LG" },
  { key: "apple", aliases: ["애플", "apple", "アップル", "아이패드", "ipad", "아이폰", "iphone", "에어팟", "airpods"], latin: "Apple" },
  { key: "sony", aliases: ["소니", "sony", "ソニー", "플레이스테이션", "playstation"], latin: "Sony" },
  { key: "xiaomi", aliases: ["샤오미", "xiaomi", "シャオミ", "redmi", "레드미"], latin: "Xiaomi" },
  { key: "asus", aliases: ["에이수스", "asus", "エイスース"], latin: "ASUS" },
  { key: "msi", aliases: ["msi", "엠에스아이"], latin: "MSI" },
  { key: "gigabyte", aliases: ["기가바이트", "gigabyte", "ギガバイト"], latin: "GIGABYTE" },
  { key: "zotac", aliases: ["조텍", "zotac"], latin: "ZOTAC" },
  { key: "palit", aliases: ["팔릿", "palit"], latin: "PALIT" },
  { key: "colorful", aliases: ["컬러풀", "colorful"], latin: "Colorful" },
  { key: "nvidia", aliases: ["엔비디아", "nvidia"], latin: "NVIDIA" },
  { key: "amd", aliases: ["에이엠디", "amd"], latin: "AMD" },
  { key: "intel", aliases: ["인텔", "intel"], latin: "Intel" },
  { key: "nintendo", aliases: ["닌텐도", "nintendo", "ニンテンドー", "스위치", "switch"], latin: "Nintendo" },
  { key: "razer", aliases: ["레이저", "razer"], latin: "Razer" },
  { key: "corsair", aliases: ["커세어", "corsair"], latin: "CORSAIR" },
  { key: "anker", aliases: ["앤커", "anker"], latin: "Anker" },
  { key: "seagate", aliases: ["씨게이트", "seagate"], latin: "Seagate" }
];

/* ────────────────────────── 질의 해석 표 ────────────────────────── */
// 검색어에서 의미 없는 낱말(모델 매칭에 쓰지 않음)
const QUERY_STOP = new Set(
  (
    "레고 lego 정품 공식 정식 새상품 새제품 미개봉 풀박 풀박스 박스 세트 판매 구매 최저가 무료배송 무료 배송 포함 " +
    "국내 해외 직구 해외직구 정가 할인 특가 이벤트 추천 인기 상품 제품 모델 가격 시세 중고 최저"
  ).split(/\s+/)
);
// 모델이 아닌 상품 종류 낱말(모델번호가 없을 때만 '종류 일치' 확인에 씀)
const KIND_WORDS = new Set(
  (
    "마우스 키보드 태블릿 그래픽카드 프라모델 건담 피규어 세트 블록 브릭 게임기 콘솔 모니터 이어폰 헤드폰 " +
    "스피커 카메라 노트북 데스크탑 공기청정기 청소기 선풍기 가습기"
  ).split(/\s+/)
);
const GRADE_WORDS = /^(rg|mg|hg|pg|eg|fm|mgsd|bb|sd)$/i; // 건프라 등급
const GPU_LINE = /^(rtx|gtx|rx|arc)$/i; // 그래픽카드 라인
// 상위·하위 기종 표시: 질의에 없는데 제목에 있으면 다른 상품으로 봅니다.
const VARIANT_WORDS = /^(ti|super|superlight|lightspeed|xt|xtx|ultra|max|plus|pro\s?max|fe|oc|sff)$/i;

// 한국어 상품명 → 아마존JP/이베이 검색어(모델번호가 없는 질의만 해당, 자주 쓰는 것만)
const NAME_TRANSLIT = {
  사자비: { jp: "サザビー", en: "Sazabi" },
  건담: { jp: "ガンダム", en: "Gundam" },
  유니콘: { jp: "ユニコーン", en: "Unicorn" },
  자쿠: { jp: "ザク", en: "Zaku" },
  스트라이크: { jp: "ストライク", en: "Strike" },
  아이패드: { jp: "iPad", en: "iPad" },
  에어: { jp: "Air", en: "Air" },
  프로: { jp: "Pro", en: "Pro" },
  미니: { jp: "mini", en: "mini" },
  에어팟: { jp: "AirPods", en: "AirPods" },
  갤럭시: { jp: "Galaxy", en: "Galaxy" },
  스위치: { jp: "Switch", en: "Switch" },
  플스: { jp: "PlayStation", en: "PlayStation" },
  청소기: { jp: "掃除機", en: "vacuum" },
  공기청정기: { jp: "空気清浄機", en: "air purifier" }
};

/* ────────────────────────── 작은 도구들 ────────────────────────── */
function squash(s) {
  return String(s == null ? "" : s)
    .toLowerCase()
    .replace(/[^0-9a-z가-힣ぁ-ゟ゠-ヿ一-鿿]+/g, "");
}

// 라틴 낱말은 단어 경계로 찾습니다(LG가 'online'에 걸리는 식의 오탐 방지).
function hasLatinWord(text, word) {
  const w = String(word || "").toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!w) return false;
  return new RegExp(`(^|[^a-z])${w}([^a-z]|$)`, "i").test(String(text || "").toLowerCase());
}

function decodeEntities(s) {
  return String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&nbsp;/g, " ");
}

function normalizeSpace(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

function stripTags(s) {
  return normalizeSpace(decodeEntities(String(s || "").replace(/<[^>]*>/g, " ")));
}

/* ────────────────────────── 환율 ────────────────────────── */
let fxCache = { at: 0, value: null };
async function getFx() {
  const now = Date.now();
  if (fxCache.value && now - fxCache.at < 6 * 3600 * 1000) return fxCache.value;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch("https://open.er-api.com/v6/latest/USD", { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error("fx");
    const data = await res.json();
    const krw = Number(data && data.rates && data.rates.KRW);
    const jpy = Number(data && data.rates && data.rates.JPY);
    if (!(krw > 500 && krw < 3000) || !(jpy > 50 && jpy < 300)) throw new Error("fx_range");
    const value = { krwPerUsd: krw, krwPerJpy: krw / jpy };
    fxCache = { at: now, value };
    return value;
  } catch {
    return FX_FALLBACK;
  }
}

/* ────────────────────────── 질의 해석 ────────────────────────── */
/**
 * q 를 { brand, models, variants, gens, korean, kinds, keyword... } 로 쪼갭니다.
 * - models: 반드시 제목에 있어야 하는 모델번호/품번(스쿼시 문자열)
 * - variants: 질의에 있던 상위/하위 기종 표시(제목에 더 강한 표시가 있으면 탈락)
 * - gens: '4세대'·'gen5' 같은 세대 표시
 * - korean: 모델번호가 없을 때 핵심이 되는 한국어 낱말
 */
function parseQuery(raw, cat) {
  const text = String(raw || "").trim();
  const tokens = text
    .replace(/[()[\]{}]/g, " ")
    .replace(/[,·|/]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  const brand = BRANDS.find((b) =>
    b.aliases.some((a) => (a.match(/[a-z]/i) ? hasLatinWord(text, a) : text.toLowerCase().includes(a)))
  );

  const models = []; // [{ squash, label }]
  const variants = [];
  const gens = [];
  const grades = []; // RG·MG 같은 등급(짧아서 단어 경계로 검사)
  const korean = [];
  const kinds = [];
  const latinWords = [];
  const used = new Set();

  const pushModel = (rawTok, label) => {
    const sq = squash(rawTok);
    if (sq.length < 3) return;
    if (models.some((m) => m.squash === sq)) return;
    models.push({ squash: sq, label: label || rawTok });
  };

  for (let i = 0; i < tokens.length; i++) {
    const clean = tokens[i].replace(/[^0-9A-Za-z가-힣-]/g, "");
    if (!clean) continue;
    const next = (tokens[i + 1] || "").replace(/[^0-9A-Za-z가-힣-]/g, "");

    // RTX 5070 / GTX 1660 같은 두 낱말 모델
    if (GPU_LINE.test(clean) && /^\d{3,4}$/.test(next)) {
      pushModel(clean + next, `${clean.toUpperCase()} ${next}`);
      variants.push(...findVariants(tokens.slice(i + 2, i + 4).join(" ")));
      i++;
      continue;
    }
    // 75375, 10316 같은 세트·품번
    if (/^\d{4,6}$/.test(clean)) {
      pushModel(clean, clean);
      continue;
    }
    // WH-1000XM5, MS-06 처럼 하이픈이 든 품번
    if (/^[A-Za-z]{1,6}-\d{2,5}[A-Za-z]{0,4}\d{0,2}$/.test(clean)) {
      pushModel(clean, clean);
      continue;
    }
    // Y700, G502X, TB322FC, RTX5070 처럼 글자+숫자
    if (/^[A-Za-z]{1,7}\d{2,5}[A-Za-z]{0,4}$/.test(clean)) {
      pushModel(clean, clean);
      continue;
    }
    // 건프라 등급(RG/MG …)은 단독으로도 필수 일치
    if (GRADE_WORDS.test(clean)) {
      grades.push(clean.toLowerCase());
      continue;
    }
    if (/^\d\s*세대$/.test(clean) || /^gen\s?\d$/i.test(clean)) {
      gens.push(squash(clean));
      continue;
    }
    if (VARIANT_WORDS.test(clean)) {
      variants.push(clean.toLowerCase());
      continue;
    }
    const low = clean.toLowerCase();
    // 브랜드 표기는 브랜드 검사에서 쓰이므로 핵심어에서 뺍니다.
    if (brand && brand.aliases.some((a) => squash(a) === squash(clean))) continue;
    if (QUERY_STOP.has(low)) continue;
    if (KIND_WORDS.has(low)) {
      kinds.push(low);
      continue;
    }
    if (/[가-힣]/.test(clean)) {
      korean.push(clean);
      continue;
    }
    if (/^[a-z]{2,}$/i.test(clean)) latinWords.push(clean);
  }

  // "G PRO X" 처럼 띄어 쓴 모델명은 붙여서 하나로 봅니다.
  const joined = squash(text);
  for (const [sq, label] of [
    ["gprox", "G PRO X"],
    ["mxmaster", "MX MASTER"],
    ["airpodspro", "AirPods Pro"],
    ["ipadpro", "iPad Pro"]
  ]) {
    if (joined.includes(sq)) pushModel(sq, label);
  }
  // WH-1000XM5 / WF-1000XM4 처럼 세대 숫자까지 붙은 품번
  const xm = text.replace(/\s+/g, "").match(/(wh|wf)1000xm(\d)/i);
  if (xm) pushModel(`${xm[1]}1000xm${xm[2]}`, xm[0].toUpperCase());

  // 모델번호가 없으면 한국어 핵심어가 필수 키가 됩니다.
  const koreanKey = models.length ? [] : korean.slice(0, 2);

  return {
    raw: text,
    cat: String(cat || ""),
    brand: brand || null,
    models,
    variants: [...new Set(variants)],
    gens: [...new Set(gens)],
    grades: [...new Set(grades)],
    korean,
    koreanKey,
    kinds,
    latinWords
  };
}

function findVariants(text) {
  const out = [];
  for (const t of String(text || "").split(/\s+/)) {
    const c = t.replace(/[^0-9A-Za-z]/g, "");
    if (c && VARIANT_WORDS.test(c)) out.push(c.toLowerCase());
  }
  return out;
}

/* ────────────────────────── 정품 검증(3중 안전장치) ────────────────────────── */
function preClean(title) {
  return String(title || "")
    // '미개봉'은 정품 신호인데 '개봉'에 걸리므로 먼저 지웁니다.
    .replace(/미개봉/g, " ")
    .replace(/未開封/g, " ")
    .replace(/unopened/gi, " ")
    // '921개 부품/1,000피스' 같은 수량 표현은 '부품' 블랙리스트 대상이 아닙니다.
    .replace(/[\d,]+\s*개?\s*(부품|피스|조각)/g, " ")
    .replace(/[\d,]+\s*pcs?\b/gi, " ");
}

function blockReason(title) {
  const t = preClean(title);
  for (const re of BLOCK_PATTERNS) if (re.test(t)) return "blacklist";
  return "";
}

// 2026-12-22 QA: 이베이 Browse API 의 condition 이 Used·For parts·Damaged 등이면
// 제목에 'used'가 없어도 신품 국내가와 비교하지 않습니다.
function conditionOk(item) {
  const c = String((item && item.condition) || "").toLowerCase();
  if (!c) return true;   // 스크래핑 폴백은 상태 필드가 없어 제목 필터(NEGATIVE_RE)로 걸립니다.
  if (/used|pre-?owned|refurb|for\s*parts|not\s*working|damaged|open\s*box|new\s*other|new\s*with\s*defects|parts\s*only|중고|ジャンク/.test(c)) return false;
  return true;
}

// 2026-12-22 QA: 부분품·미니피규어 단품·박스 손상 매물은 신품 세트와 같은 조건이 아닙니다.
function partsOnlyReason(title) {
  const t = preClean(title);
  // 미니피규어 단품(‘Minifig’·‘Minifigure’) — 낱개 부품/피규어일 수 있어 제외(단, pcs·pieces 수량이 있는 세트 설명은 통과).
  if (/\bminifig(?:ure)?s?\b/i.test(t) && !/\b\d+\s*(?:pcs|pieces|pc)\b/i.test(t) && !/\b(?:complete|building\s+set|full\s+set|sealed)\b/i.test(t)) return "minifig_only";
  if (/\b(?:damaged|defective|cracked)\s+box\b/i.test(t)) return "damaged_box";
  return "";
}

// 제목에 등장한 브랜드들(브랜드를 지정하지 않은 질의에서 '아무 브랜드 명시' 확인용)
function titleBrands(title) {
  return BRANDS.filter((b) =>
    b.aliases.some((a) => (a.match(/[a-z]/i) ? hasLatinWord(title, a) : title.toLowerCase().includes(a)))
  );
}

// 제목이 본품이 아니라 '…용/전용' 부속품을 가리키는지
function accessoryReason(title, parsed) {
  const t = preClean(title);
  if (/(전용|적합|호환용|교체용|専用|対応|互換)/.test(t)) return "accessory";
  // 일본어 제목의 '〜用'(…용)은 부속품 표현입니다. 정품 본품 제목에는 거의 쓰이지 않습니다.
  if (/[ぁ-ゟ゠-ヿ一-鿿]/.test(t) && /用/.test(t)) return "accessory";
  if (/(태블릿|패드|마우스|키보드|본체|기기|세트)\s*용/.test(t)) return "accessory";
  for (const m of parsed.models) {
    const esc = m.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`${esc}[^\n]{0,25}?용`, "i").test(t)) return "accessory";
    if (new RegExp(`for\\s+(?:the\\s+)?[a-z0-9\\s]{0,12}?${esc}`, "i").test(t)) return "accessory";
  }
  return "";
}

// 한 제목에 여러 기종명을 늘어놓은 '키워드 도배' 상품은 무엇이 오는지 알 수 없어 제외합니다.
const MODEL_NAMES = [
  "사자비", "유니콘", "프리덤", "스트라이크", "엑시아", "임펄스", "데스티니", "바르바토스", "에어리얼",
  "뉴건담", "자쿠", "윙건담", "더블오", "턴에이", "저스티스", "프로비던스", "아스트레이", "사이코",
  "サザビー", "ユニコーン", "フリーダム", "ストライク", "エクシア", "インパルス", "デスティニー", "バルバトス",
  "sazabi", "unicorn", "freedom", "strike", "exia", "impulse", "destiny", "barbatos", "aerial"
];

// 한국어 핵심어는 일본어·영문 표기(사자비 → サザビー/Sazabi)까지 같은 것으로 봅니다.
function keyHit(sq, key) {
  if (sq.includes(squash(key))) return true;
  const tr = NAME_TRANSLIT[key];
  if (!tr) return false;
  return sq.includes(squash(tr.jp)) || sq.includes(squash(tr.en));
}

/**
 * 후보 제목이 질의와 '같은 정품'인지 검사합니다.
 * ① 블랙리스트 ② 모델/품번·기종 가드 ③ 브랜드·정품 표기 ④ 부속품 표현
 * @returns {{ok:boolean, reason:string, notes:string[]}}
 */
function verifyTitle(title, parsed) {
  const t = String(title || "");
  if (!t.trim()) return { ok: false, reason: "empty_title", notes: [] };

  // ① 블랙리스트
  if (blockReason(t)) return { ok: false, reason: "blacklist", notes: [] };

  const sq = squash(t);
  const notes = [];

  // ② 모델/품번 필수 일치
  for (const m of parsed.models) {
    if (!sq.includes(m.squash)) return { ok: false, reason: `model_miss:${m.label}`, notes };
  }
  if (parsed.models.length) notes.push(`모델 ${parsed.models.map((m) => m.label).join("·")} 일치`);

  // ② 등급(RG·MG …) 필수 일치
  for (const g of parsed.grades) {
    if (!hasLatinWord(t, g)) return { ok: false, reason: `grade_miss:${g}`, notes };
  }
  if (parsed.grades.length) notes.push(`${parsed.grades.map((g) => g.toUpperCase()).join("·")} 등급 일치`);

  // 모델번호가 없는 상품은 핵심 낱말이 제목에 있어야 함
  if (!parsed.models.length) {
    const keys = parsed.koreanKey.length ? parsed.koreanKey : parsed.korean.slice(0, 1);
    if (keys.length) {
      const hit = keys.filter((k) => keyHit(sq, k));
      if (!hit.length) return { ok: false, reason: "keyword_miss", notes };
      notes.push(`핵심어 ${hit.join("·")} 일치`);
    }
    if (parsed.kinds.length && !parsed.kinds.some((k) => keyHit(sq, k))) {
      return { ok: false, reason: "kind_miss", notes };
    }
  }

  // ②-보강 상위/하위 기종 가드: 질의에 없던 Ti·Super·LIGHTSPEED·PLUS 등이 붙으면 다른 상품
  const titleLow = " " + t.toLowerCase().replace(/[^a-z0-9가-힣]+/g, " ") + " ";
  // ②-보강 반대 방향: 질의에 있던 기종 표시가 제목에 없으면 하위 기종입니다.
  // (G502 X LIGHTSPEED 를 찾는데 유선 'G502 X' 71,460원이 같은 상품처럼 노출되던 오탐 차단)
  // 한국어·일본어 표기(광속/ライトスピード 등)는 같은 기종으로 인정합니다.
  const VARIANT_ALIASES = {
    lightspeed: ["lightspeed", "light speed", "광속", "라이트스피드", "ライトスピード"],
    superlight: ["superlight", "super light", "슈퍼라이트", "スーパーライト"],
    super: ["super", "슈퍼"],
    plus: ["plus", "플러스", "プラス"],
    ultra: ["ultra", "울트라", "ウルトラ"],
    max: ["max", "맥스", "マックス"],
    ti: ["ti"],
    xt: ["xt"],
    xtx: ["xtx"],
    sff: ["sff"]
  };
  for (const v of parsed.variants) {
    const forms = VARIANT_ALIASES[v] || [v];
    const hit = forms.some((f) =>
      /[a-z]/i.test(f) ? new RegExp(`(^|[^a-z0-9])${f.replace(/\s+/g, "\\s*")}([^a-z0-9]|$)`, "i").test(t) : t.toLowerCase().includes(f)
    );
    if (!hit) return { ok: false, reason: `variant_miss:${v}`, notes };
  }
  // ②-보강 무선 전용 기종(LIGHTSPEED·SUPERLIGHT)을 찾는데 제목이 '유선'만 말하면 다른 상품입니다.
  // ('광속 센서' 같은 기계번역에 속아 유선 G502 X 가 무선 LIGHTSPEED 처럼 통과하던 오탐 차단)
  if (parsed.variants.some((v) => v === "lightspeed" || v === "superlight")) {
    const wired = /유선|有線|\bwired\b/i.test(t);
    const wireless = /무선|無線|\bwireless\b|ワイヤレス/i.test(t);
    if (wired && !wireless) return { ok: false, reason: "wired_for_wireless", notes };
  }
  for (const v of ["ti", "super", "superlight", "lightspeed", "xt", "xtx", "ultra", "max", "plus", "sff"]) {
    const inTitle = new RegExp(`(^|\\s)${v}(\\s|$)`, "i").test(titleLow);
    if (inTitle && !parsed.variants.includes(v) && !parsed.variants.some((q) => q.includes(v))) {
      return { ok: false, reason: `variant_mismatch:${v}`, notes };
    }
  }

  // 세대 가드: 질의가 '4세대'인데 제목이 '5세대'면 다른 모델
  if (parsed.gens.length) {
    const titleGens = (t.match(/\d\s*세대|gen\s?\d/gi) || []).map((x) => squash(x));
    if (titleGens.length && !parsed.gens.some((g) => titleGens.includes(g))) {
      return { ok: false, reason: "gen_mismatch", notes };
    }
  }

  // ③ 브랜드·정품 표기 — 브랜드를 아는 질의는 그 브랜드가 제목에 있어야 합니다.
  if (parsed.brand) {
    const hit = parsed.brand.aliases.some((a) => (a.match(/[a-z]/i) ? hasLatinWord(t, a) : t.toLowerCase().includes(a)));
    if (!hit) return { ok: false, reason: `brand_miss:${parsed.brand.key}`, notes };
    notes.push(`${parsed.brand.latin || parsed.brand.key} 브랜드 확인`);
  } else {
    const brands = titleBrands(t);
    if (brands.length) notes.push(`${brands[0].latin || brands[0].key} 브랜드 확인`);
    else if (!GENUINE_RE.test(t)) return { ok: false, reason: "no_genuine_mark", notes };
  }

  // ③-보강 키워드 도배(여러 기종명/여러 세트번호) 차단
  const nameHits = MODEL_NAMES.filter((n) => t.toLowerCase().includes(n.toLowerCase()));
  if (nameHits.length >= 2 && parsed.korean.some((k) => nameHits.some((n) => n.includes(k) || k.includes(n)))) {
    return { ok: false, reason: "multi_model", notes };
  }
  if (parsed.models.length && parsed.models.every((m) => /^\d{4,6}$/.test(m.label))) {
    const setNums = new Set(preClean(t).match(/\b\d{4,6}\b/g) || []);
    if (setNums.size >= 2) return { ok: false, reason: "multi_set", notes };
  }

  // ④ 부속품 표현('…용/전용')과 중고·개봉
  if (accessoryReason(t, parsed)) return { ok: false, reason: "accessory", notes };
  if (NEGATIVE_RE.test(preClean(t))) return { ok: false, reason: "used_or_opened", notes };

  notes.push("블랙리스트 0건");
  return { ok: true, reason: "", notes };
}

/* ────────────────────────── 금액 계산 ────────────────────────── */
function finalize(priceKrw, shippingKrw, fx) {
  const goods = Math.max(0, Math.round(Number(priceKrw) || 0));
  const ship = Math.max(0, Math.round(Number(shippingKrw) || 0));
  const usd = (goods + ship) / fx.krwPerUsd;
  const taxFree = usd <= TAX_FREE_USD;
  const taxKrw = taxFree ? 0 : Math.round((goods + ship) * DUTY_RATIO);
  return { priceKrw: goods, shippingKrw: ship, taxKrw, taxFree, finalKrw: goods + ship + taxKrw };
}

/* ────────────────────────── 소스 1: 알리익스프레스 ────────────────────────── */
function aliBadges(raw) {
  const out = { freeShip: false, krLocal: false, eta: "", shipKrw: 0 };
  for (const sp of raw.sellingPoints || []) {
    const src = String(sp.source || "");
    const txt = ((sp.materials || []).map((m) => stripTags(m.value)).filter(Boolean) || []).join(" ");
    if (/^Free_Shipping_atm$|platformFreeShipping/i.test(src) && /무료\s*배송|free\s*shipping/i.test(txt)) {
      out.freeShip = true;
    }
    if (/kr_local_delivery/i.test(src)) out.krLocal = true;
    // '배송비 ₩12,000' 처럼 금액이 명시된 경우(무료 배지가 없는 상품)
    const fee = txt.match(/배송비\s*[:：]?\s*[₩￦]?\s*([\d,]+)/);
    if (fee) out.shipKrw = Number(fee[1].replace(/,/g, "")) || 0;
    if (/^ETA_atm$/i.test(src)) {
      const m = txt.match(/배송\s*[:：]?\s*([0-9]{1,2}\s*월\s*[0-9]{1,2}\s*일\s*[-~]\s*[0-9]{1,2}\s*일)/);
      if (m) out.eta = m[1].replace(/\s*-\s*/g, "~").replace(/\s+/g, " ");
    }
  }
  return out;
}

function normalizeAliItem(raw) {
  const id = String(raw.productId || "").replace(/[^0-9]/g, "");
  const title = normalizeSpace((raw.title && raw.title.displayTitle) || "");
  const sp = (raw.prices && raw.prices.salePrice) || {};
  const price = Number(sp.minPrice) || 0;
  const currency = String(sp.currencyCode || "KRW").toUpperCase();
  if (!id || !title || !price) return null;
  const badges = aliBadges(raw);
  const salesText = String((raw.trade && raw.trade.tradeDesc) || "");
  const sales = Number((salesText.match(/([\d,]+)/) || [])[1]?.replace(/,/g, "")) || 0;
  const rating = Number((raw.evaluation && raw.evaluation.starRating) || 0);
  return {
    source: "aliexpress",
    mall: "알리익스프레스",
    id,
    title,
    price,
    currency,
    url: toAliExpressUrl(`https://ko.aliexpress.com/item/${id}.html`),
    freeShip: badges.freeShip,
    shipKrw: badges.shipKrw,
    krLocal: badges.krLocal,
    eta: badges.eta,
    sales,
    rating
  };
}

async function fetchAli(keyword, timeoutMs) {
  if (!keyword) return { ok: false, reason: "no_query", items: [] };
  const slug = keyword.split(/\s+/).filter(Boolean).map(encodeURIComponent).join("-");
  const url = `https://ko.aliexpress.com/w/wholesale-${slug}.html`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9", Cookie: ALI_COOKIE },
      signal: ctrl.signal
    });
    if (!res.ok) return { ok: false, reason: `upstream_${res.status}`, items: [] };
    const html = await res.text();
    const raw = parseAliSearchHtml(html);
    if (!raw.length) return { ok: false, reason: "blocked_or_empty", items: [] };
    const items = raw.map(normalizeAliItem).filter(Boolean);
    return { ok: true, reason: "", items };
  } catch (e) {
    return { ok: false, reason: e && e.name === "AbortError" ? "timeout" : "fetch_error", items: [] };
  } finally {
    clearTimeout(timer);
  }
}

// 실시간 조회가 막혔을 때 쓰는 스냅샷 폴백(api/ali-data.js, 예약 작업으로 갱신)
function aliFromSnapshot(parsed, keyword) {
  const rows = [];
  for (const it of ALI_SNAPSHOT) {
    if (!it || !it.id || !it.title || !it.price) continue;
    rows.push({
      source: "aliexpress",
      mall: "알리익스프레스",
      id: String(it.id),
      title: String(it.title),
      price: Number(it.price),
      currency: String(it.currency || "KRW").toUpperCase(),
      url: toAliExpressUrl(`https://ko.aliexpress.com/item/${it.id}.html`),
      freeShip: true, // 스냅샷은 무료배송 항목만 수집
      krLocal: false,
      eta: "",
      sales: Number(it.sales) || 0,
      rating: Number(it.rating) || 0,
      snapshot: true
    });
  }
  const must = [...parsed.models.map((m) => m.squash), ...parsed.koreanKey.map(squash)].filter(Boolean);
  if (!must.length) return [];
  return rows.filter((r) => {
    const sq = squash(r.title);
    return must.every((k) => sq.includes(k));
  });
}

/* ────────────────────────── 소스 2: 아마존 재팬 ────────────────────────── */
function amazonUrl(asin) {
  const base = `https://www.amazon.co.jp/dp/${asin}`;
  // 제휴 태그가 없으면 원 링크 그대로(나중에 env AMAZON_JP_TAG 만 넣으면 추적 링크가 됩니다).
  return AMAZON_JP_TAG ? `${base}?tag=${encodeURIComponent(AMAZON_JP_TAG)}` : base;
}

function parseAmazonHtml(html) {
  const out = [];
  const parts = String(html || "").split('data-component-type="s-search-result"').slice(1);
  for (const block of parts) {
    const asin =
      (block.match(/data-asin="([A-Z0-9]{10})"/) || [])[1] ||
      (block.match(/\/dp\/([A-Z0-9]{10})/) || [])[1] ||
      "";
    if (!asin) continue;
    let title = (block.match(/<h2[^>]*aria-label="([^"]+)"/) || [])[1] || "";
    if (!title) title = (block.match(/<img[^>]*alt="([^"]+)"/) || [])[1] || "";
    title = normalizeSpace(decodeEntities(title)).replace(/^スポンサー広告\s*[-–—:]?\s*/i, "");

    // 가격: ￥12,345(JPY) 또는 USD 105.64(해외 배송 표시)
    let price = 0;
    let currency = "JPY";
    const yen = block.match(/class="a-offscreen">\s*[￥¥]\s*([\d,]+)/) || block.match(/[￥¥]\s*([\d,]{3,})/);
    const usd = block.match(/class="a-offscreen">\s*(?:USD|US\$|\$)\s*([\d,.]+)/);
    if (yen) price = Number(yen[1].replace(/,/g, ""));
    else if (usd) {
      price = Number(usd[1].replace(/,/g, ""));
      currency = "USD";
    }
    if (!title || !price) continue;
    if (out.some((x) => x.id === asin)) continue; // 스폰서 중복
    out.push({ source: "amazon_jp", mall: "아마존 재팬", id: asin, title, price, currency, url: amazonUrl(asin) });
  }
  return out;
}

async function fetchAmazonJp(keyword, timeoutMs) {
  if (!keyword) return { ok: false, reason: "no_query", items: [] };
  const url = `https://www.amazon.co.jp/s?k=${encodeURIComponent(keyword)}&language=ja_JP`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": UA,
        "Accept-Language": "ja-JP,ja;q=0.9,en;q=0.6",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        // 통화·언어를 JPY/일본어로 고정(해외 IP에서는 USD로 표시될 수 있음)
        Cookie: "i18n-prefs=JPY; lc-main=ja_JP"
      },
      signal: ctrl.signal
    });
    if (!res.ok) return { ok: false, reason: `upstream_${res.status}`, items: [] };
    const html = await res.text();
    if (/api-services-support@amazon\.com|ロボットではない|enter the characters/i.test(html)) {
      return { ok: false, reason: "captcha", items: [] };
    }
    const items = parseAmazonHtml(html);
    return { ok: items.length > 0, reason: items.length ? "" : "empty", items };
  } catch (e) {
    return { ok: false, reason: e && e.name === "AbortError" ? "timeout" : "fetch_error", items: [] };
  } finally {
    clearTimeout(timer);
  }
}

/* ────────────────────────── 소스 3: 이베이 ────────────────────────── */
let ebayToken = { at: 0, value: "" };
async function ebayAccessToken() {
  if (ebayToken.value && Date.now() - ebayToken.at < 100 * 60 * 1000) return ebayToken.value;
  // Buffer는 Cloudflare Workers에 없으므로 btoa를 씁니다(자격증명은 ASCII).
  const basic = typeof btoa === "function" ? btoa(`${EBAY_CLIENT_ID}:${EBAY_CLIENT_SECRET}`) : "";
  const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope"
  });
  if (!res.ok) throw new Error(`ebay_token_${res.status}`);
  const data = await res.json();
  ebayToken = { at: Date.now(), value: String(data.access_token || "") };
  return ebayToken.value;
}

function ebayUrl(rawUrl) {
  const url = String(rawUrl || "");
  if (!url) return "";
  if (!EBAY_CAMPAIGN_ID) return url;
  try {
    const u = new URL(url);
    u.searchParams.set("campid", EBAY_CAMPAIGN_ID);
    u.searchParams.set("toolid", "10001");
    return u.toString();
  } catch {
    return url;
  }
}

function parseEbayHtml(html) {
  const out = [];
  const blocks = String(html || "").split(/<li[^>]*class="[^"]*s-item[^"]*"/).slice(1);
  for (const chunk of blocks) {
    const block = chunk.slice(0, 6000);
    const link = (block.match(/<a[^>]*class="s-item__link"[^>]*href="([^"]+)"/) || [])[1] || "";
    const title = stripTags((block.match(/<span[^>]*class="s-item__title"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || "");
    const priceRaw = stripTags((block.match(/<span[^>]*class="s-item__price"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || "");
    const shipRaw = stripTags((block.match(/<span[^>]*class="s-item__shipping[^"]*"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || "");
    if (!link || !title || /Shop on eBay/i.test(title)) continue;
    const price = toNumber(priceRaw);
    if (!price) continue;
    // "$12.34" / "US $12.34" 는 USD, "KRW 12,345" / "￦" 는 KRW
    const currency = /[$]|US\s*\$/.test(priceRaw) ? "USD" : /KRW|￦|₩/.test(priceRaw) ? "KRW" : "USD";
    const shipFree = /free\s*(international\s*)?shipping/i.test(shipRaw);
    const ship = shipFree ? 0 : toNumber(shipRaw) || 0;
    out.push({
      source: "ebay",
      mall: "이베이",
      id: (link.match(/\/itm\/(?:[^/]*\/)?(\d{9,})/) || [])[1] || link,
      title,
      price,
      currency,
      shipRaw: ship,
      shipFree,
      url: ebayUrl(link)
    });
  }
  return out;
}

function toNumber(text) {
  const m = String(text || "").replace(/\s/g, "").replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : 0;
}

async function fetchEbay(keyword, timeoutMs) {
  if (!keyword) return { ok: false, reason: "no_query", items: [] };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    // 1) 공식 Browse API(자격증명이 있을 때만). 이베이 검색 HTML은 서버 IP에서 403입니다.
    if (EBAY_CLIENT_ID && EBAY_CLIENT_SECRET) {
      const token = await ebayAccessToken();
      const url =
        "https://api.ebay.com/buy/browse/v1/item_summary/search?limit=30&filter=buyingOptions:{FIXED_PRICE}&q=" +
        encodeURIComponent(keyword);
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          "X-EBAY-C-MARKETPLACE-ID": "EBAY_US",
          "Content-Type": "application/json"
        },
        signal: ctrl.signal
      });
      if (!res.ok) return { ok: false, reason: `upstream_${res.status}`, items: [] };
      const data = await res.json();
      const items = (data.itemSummaries || []).map((it) => ({
        source: "ebay",
        mall: "이베이",
        id: String(it.itemId || ""),
        title: normalizeSpace(decodeEntities(it.title || "")),
        price: Number(it.price && it.price.value) || 0,
        currency: String((it.price && it.price.currency) || "USD").toUpperCase(),
        shipRaw: Number(it.shippingOptions && it.shippingOptions[0] && it.shippingOptions[0].shippingCost && it.shippingOptions[0].shippingCost.value) || 0,
        shipFree: /free/i.test(String((it.shippingOptions && it.shippingOptions[0] && it.shippingOptions[0].shippingCostType) || "")),
        // 도감 「+ 상품 추가」 검색이 사진·상태를 함께 보여 줄 수 있게 같이 넘깁니다(이 핸들러는 무시).
        thumb: (it.image && it.image.imageUrl) || "",
        condition: String(it.condition || ""),
        url: ebayUrl(it.itemWebUrl || "")
      }));
      return { ok: items.length > 0, reason: items.length ? "" : "empty", items };
    }
    // 2) 스크래핑 폴백(차단되면 조용히 스킵)
    const url = `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(keyword)}&_sop=15&LH_BIN=1`;
    const res = await fetch(url, {
      headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9", Accept: "text/html" },
      signal: ctrl.signal
    });
    if (!res.ok) return { ok: false, reason: `blocked_${res.status}`, items: [] };
    const html = await res.text();
    const items = parseEbayHtml(html);
    return { ok: items.length > 0, reason: items.length ? "" : "blocked_or_empty", items };
  } catch (e) {
    return { ok: false, reason: e && e.name === "AbortError" ? "timeout" : "fetch_error", items: [] };
  } finally {
    clearTimeout(timer);
  }
}

/* ────────────────────────── 검색어 만들기 ────────────────────────── */
function keywordFor(parsed, source) {
  const models = parsed.models.map((m) => m.label);
  const brandLatin = parsed.brand ? parsed.brand.latin : "";
  if (source === "aliexpress") {
    // 알리는 한국어 검색이 잘 먹히므로 사용자가 쓴 말을 그대로(의미 없는 낱말만 빼고) 씁니다.
    const toks = String(parsed.raw || "")
      .replace(/[()[\]{}]/g, " ")
      .replace(/[,·|/]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .filter((t) => !QUERY_STOP.has(t.toLowerCase()))
      .slice(0, 6);
    return normalizeSpace(toks.join(" ")).slice(0, 90);
  }
  const isJp = source === "amazon_jp";
  const words = [];
  for (const t of String(parsed.raw || "").split(/\s+/)) {
    const tr = NAME_TRANSLIT[t.replace(/[^0-9A-Za-z가-힣]/g, "")];
    if (!tr) continue;
    const w = isJp ? tr.jp : tr.en;
    if (w && !words.includes(w)) words.push(w);
    if (words.length >= 3) break;
  }
  const extra = [...words, ...parsed.latinWords.slice(0, 2), ...(isJp ? [] : parsed.kinds.slice(0, 1).map((k) => NAME_TRANSLIT[k]?.en || ""))];
  const grades = parsed.grades.map((g) => g.toUpperCase());
  return normalizeSpace([brandLatin, ...models, ...grades, ...extra].filter(Boolean).join(" ")).slice(0, 90);
}

/* ────────────────────────── 후보 캐시 ────────────────────────── */
const CACHE_TTL_MS = 25 * 60 * 1000;
const CACHE_MAX = 60;
const resultCache = new Map(); // key -> { at, payload }

function cacheGet(key) {
  const hit = resultCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    resultCache.delete(key);
    return null;
  }
  return hit.payload;
}

function cacheSet(key, payload) {
  if (resultCache.size >= CACHE_MAX) {
    const oldest = resultCache.keys().next().value;
    if (oldest) resultCache.delete(oldest);
  }
  resultCache.set(key, { at: Date.now(), payload });
}

/* ────────────────────────── 후보 → 원화 총액 ────────────────────────── */
function toKrw(price, currency, fx) {
  if (currency === "KRW") return Math.round(price);
  if (currency === "JPY") return Math.round(price * fx.krwPerJpy);
  if (currency === "USD") return Math.round(price * fx.krwPerUsd);
  return 0;
}

function shippingFor(item, fx) {
  if (item.source === "aliexpress") {
    if (item.freeShip === true) return { krw: 0, estimated: false, ok: true };
    // 배송비가 숫자로 적힌 항목은 그 금액을 더합니다.
    if (item.shipKrw > 0) return { krw: Math.round(item.shipKrw), estimated: false, ok: true };
    // 배송비 표시가 없으면 한국 직배송 기준 보수적 추정치를 더합니다(실제보다 비싸게 잡히는 방향).
    return { krw: ALI_SHIP_KRW, estimated: true, ok: true };
  }
  if (item.source === "amazon_jp") {
    return { krw: Math.round(AMAZON_JP_SHIP_JPY * fx.krwPerJpy), estimated: true, ok: true };
  }
  // 이베이: 목록에 배송비가 있으면 그대로, 없으면 보수적 추정
  if (item.shipFree) return { krw: 0, estimated: false, ok: true };
  if (item.shipRaw) {
    const krw = toKrw(item.shipRaw, item.currency, fx);
    if (krw > 0) return { krw, estimated: false, ok: true };
  }
  return { krw: EBAY_SHIP_KRW, estimated: true, ok: true };
}

function etaFor(item) {
  if (item.source === "aliexpress") return item.eta ? `${item.eta} 도착` : "5~7일 직배송";
  if (item.source === "amazon_jp") return "아마존 글로벌 6~10일";
  return "이베이 10~20일";
}

function reasonFor(item, parsed, calc, ship) {
  const bits = [];
  if (parsed.models.length) bits.push(`모델 ${parsed.models.map((m) => m.label).join("·")} 일치`);
  if (parsed.brand) bits.push(`${parsed.brand.latin || parsed.brand.key} 브랜드 확인`);
  else bits.push("정품 표기 확인");
  bits.push("블랙리스트 0건");
  bits.push(calc.taxFree ? "관부가세 면세($150 이하)" : "관부가세 18% 반영");
  if (ship.estimated) bits.push("배송비 추정 포함");
  else bits.push("배송비 0원 확인");
  return bits.join(" · ");
}

/* ────────────────────────── 메인 핸들러 ────────────────────────── */
export default async function handler(req, res) {
  harden(res);
  if (!methodAllowed(req, res, ["GET"])) return;

  // Pages(context.env)로 넘어온 제휴 태그·타임아웃 설정을 요청 시점에 반영합니다.
  refreshEnv();

  const q = cleanText(req.query && req.query.q, 80);
  const cat = cleanText(req.query && req.query.cat, 20);
  const domPrice = Math.max(0, parseInt(String((req.query && req.query.domPrice) || ""), 10) || 0);
  const debug = String((req.query && req.query.debug) || "") === "1";

  if (!q) return res.status(400).json({ ok: false, error: "missing_query", cheaper: false });

  const parsed = parseQuery(q, cat);
  const empty = (extra) =>
    res.status(200).json({
      ok: true,
      query: q,
      cheaper: false,
      item: null,
      alternatives: [],
      ...extra
    });

  // 질의 자체가 호환품·부속품을 노리면 아예 비교하지 않습니다.
  if (blockReason(q)) {
    res.setHeader("Cache-Control", "public, s-maxage=3600");
    return empty({ reason: "query_not_genuine" });
  }
  if (!domPrice) {
    res.setHeader("Cache-Control", "public, s-maxage=600");
    return empty({ reason: "missing_dom_price" });
  }

  const cacheKey = `${parsed.raw}|${cat}|${domPrice}`;
  const cached = cacheGet(cacheKey);
  if (cached) {
    res.setHeader("Cache-Control", "public, s-maxage=1800, stale-while-revalidate=3600");
    return res.status(200).json({ ...cached, cached: true });
  }

  const [fx, aliFirst, amzRes, ebaRes] = await Promise.all([
    getFx(),
    fetchAli(keywordFor(parsed, "aliexpress"), ALI_TIMEOUT_MS),
    fetchAmazonJp(keywordFor(parsed, "amazon_jp"), SOURCE_TIMEOUT_MS),
    fetchEbay(keywordFor(parsed, "ebay"), SOURCE_TIMEOUT_MS)
  ]);

  // 알리에서 한국어 검색어로 결과가 없으면 영문/원어 검색어로 한 번 더(알리는 중/영문 제목도 한국어로 돌려줍니다)
  let aliRes = aliFirst;
  if (!aliRes.items.length) {
    const alt = keywordFor(parsed, "ebay");
    if (alt && alt !== keywordFor(parsed, "aliexpress")) {
      const second = await fetchAli(alt, 2000);
      if (second.items.length) aliRes = { ...second, reason: "" };
    }
  }

  // 알리 실시간이 막혔으면 스냅샷으로 한 번 더
  let aliItems = aliRes.items;
  let aliMode = aliRes.items.length ? "live" : aliRes.reason;
  if (!aliItems.length) {
    const snap = aliFromSnapshot(parsed, keywordFor(parsed, "aliexpress"));
    if (snap.length) {
      aliItems = snap;
      aliMode = "snapshot";
    }
  }

  const buckets = [
    { source: "aliexpress", label: "알리익스프레스", result: { ...aliRes, items: aliItems }, mode: aliMode },
    { source: "amazon_jp", label: "아마존 재팬", result: amzRes },
    { source: "ebay", label: "이베이", result: ebaRes }
  ];

  const rejects = [];
  const accepted = [];

  for (const b of buckets) {
    for (const item of b.result.items || []) {
      const priceKrw = toKrw(item.price, item.currency, fx);
      if (!priceKrw) {
        rejects.push({ source: b.source, title: item.title, reason: "price_unknown" });
        continue;
      }
      // 알리 '국내 배송'은 직배송이 아니므로 제외
      if (item.source === "aliexpress" && item.krLocal) {
        rejects.push({ source: b.source, title: item.title, reason: "kr_local_stock" });
        continue;
      }
      if (!conditionOk(item)) {
        rejects.push({ source: b.source, title: item.title, reason: "condition:" + String(item.condition || "").slice(0, 20) });
        continue;
      }
      const prej = partsOnlyReason(item.title);
      if (prej) {
        rejects.push({ source: b.source, title: item.title, reason: prej });
        continue;
      }
      const verdict = verifyTitle(item.title, parsed);
      if (!verdict.ok) {
        rejects.push({ source: b.source, title: item.title, reason: verdict.reason });
        continue;
      }
      const ship = shippingFor(item, fx);
      if (!ship.ok) {
        rejects.push({ source: b.source, title: item.title, reason: "shipping_unknown" });
        continue;
      }
      const calc = finalize(priceKrw, ship.krw, fx);
      // ③ 비정상 저가 = 가품·부속품·미끼 (국내 최저가의 50% 미만)
      if (calc.finalKrw < domPrice * FAKE_PRICE_RATIO) {
        rejects.push({ source: b.source, title: item.title, reason: "too_cheap", finalKrw: calc.finalKrw });
        continue;
      }
      accepted.push({ item, calc, ship, verdict });
    }
  }

  accepted.sort((a, b) => a.calc.finalKrw - b.calc.finalKrw || a.item.price - b.item.price);

  // 같은 모델 후보가 3건 이상일 때, 중간값의 55%보다 싼 후보는 사기성 매물로 보고 뺍니다.
  let finalAccepted = accepted;
  if (accepted.length >= 3) {
    const sorted = accepted.map((a) => a.calc.finalKrw).sort((x, y) => x - y);
    const mid = sorted[Math.floor(sorted.length / 2)];
    finalAccepted = accepted.filter((a) => {
      if (a.calc.finalKrw < mid * OUTLIER_RATIO) {
        rejects.push({ source: a.item.source, title: a.item.title, reason: "price_outlier", finalKrw: a.calc.finalKrw });
        return false;
      }
      return true;
    });
  }

  const buildItem = (a) => ({
    title: a.item.title,
    mall: a.item.mall,
    source: a.item.source,
    itemId: a.item.id,
    url: a.item.url,
    finalKrw: a.calc.finalKrw,
    priceKrw: a.calc.priceKrw,
    shippingKrw: a.calc.shippingKrw,
    taxKrw: a.calc.taxKrw,
    taxFree: a.calc.taxFree,
    shipEstimated: !!a.ship.estimated,
    savedKrw: domPrice - a.calc.finalKrw,
    savedPct: Math.round(((domPrice - a.calc.finalKrw) / domPrice) * 100),
    directShip: true,
    etaText: etaFor(a.item),
    // 이베이 'Damaged Box'·'For parts' 같은 상태를 숨기지 않고 같이 내려줍니다(2026-12-12 QA 버그 18).
    condition: String(a.item.condition || "").slice(0, 40),
    damaged: /damaged|for\s*parts|not\s*working|salvage|broken|박스\s*손상/i.test(
      String(a.item.condition || "") + " " + String(a.item.title || "")
    ),
    verifiedReason: reasonFor(a.item, parsed, a.calc, a.ship)
  });

  const best = finalAccepted[0];
  const isCheaper =
    best && domPrice - best.calc.finalKrw >= MIN_SAVE_KRW && ((domPrice - best.calc.finalKrw) / domPrice) * 100 >= MIN_SAVE_PCT;
  // 2026-12-31: 문턱(5,000원·10%) 미달이라도 이베이가 해외 최저이고 국내보다 싸면
  // 상세 하단에 '이베이 최저가 N원 →' 한 줄로만 담백하게 노출합니다(별도 큰 박스 없음).
  let ebayBest = null;
  for (const b of finalAccepted) {
    const src = String((b && b.item && b.item.source) || "").toLowerCase();
    if (!/ebay/.test(src)) continue;
    if (Number(b.calc.finalKrw) > 0 && Number(b.calc.finalKrw) < domPrice) { ebayBest = b; break; }
  }

  const sources = {};
  for (const b of buckets) {
    sources[b.source] = {
      ok: !!(b.result.ok || (b.result.items && b.result.items.length)),
      count: (b.result.items || []).length,
      reason: b.mode || b.result.reason || ""
    };
  }

  const payload = {
    ok: true,
    query: q,
    domPrice,
    cheaper: !!isCheaper,
    item: isCheaper ? buildItem(best) : null,
    // 문턱 미달이어도 eBay가 국내보다 싸면 한 줄 힌트용으로 내려줍니다(cheaper:false 와 함께 올 수 있음).
    ebay: ebayBest ? buildItem(ebayBest) : null,
    // 차순위 대안은 '더 싼' 경우에만, 최고 2건
    alternatives: isCheaper ? finalAccepted.slice(1, 3).map(buildItem).filter((x) => x.savedKrw > 0) : [],
    sources,
    fx: { krwPerUsd: Math.round(fx.krwPerUsd * 10) / 10, krwPerJpy: Math.round(fx.krwPerJpy * 100) / 100 },
    fetchedAt: new Date().toISOString()
  };
  if (debug) {
    payload.parsed = parsed;
    payload.accepted = finalAccepted.map((a) => ({ source: a.item.source, title: a.item.title, finalKrw: a.calc.finalKrw }));
    payload.rejects = rejects.slice(0, 120);
    // 제휴 태그가 실제로 붙었는지 확인하는 진단(debug=1 전용). 태그 값 자체는 공개 정보입니다.
    payload.partnerTags = { amazonJp: AMAZON_JP_TAG, ebayCampaign: EBAY_CAMPAIGN_ID };
    const amzSample = (amzRes.items || [])[0];
    payload.partnerSample = { amazonJp: amzSample ? amazonUrl(amzSample.id) : "" };
  }

  if (!debug) cacheSet(cacheKey, payload);
  res.setHeader("Cache-Control", "public, s-maxage=1800, stale-while-revalidate=3600");
  return res.status(200).json(payload);
}

/* 테스트용 내부 노출(서버리스 라우팅에는 영향 없음) */
export { parseQuery, verifyTitle, finalize, parseAmazonHtml, parseEbayHtml, keywordFor, blockReason, normalizeAliItem, conditionOk, partsOnlyReason };
// 도감 검색(api/ebay.js)이 같은 이베이 조회·환율·검증 로직을 다시 쓰도록 열어 둡니다.
export { refreshEnv, fetchEbay, getFx, toKrw };
