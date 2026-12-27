import { toAffiliateUrl, isAffiliateUrl, isEnuriUrl } from "./_affiliate.js";
import { searchMalls } from "./malls.js";
import { decodeText } from "./_decode.js";
import { harden, methodAllowed, cleanText, intIn, oneOf, publicError } from "./_security.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// Intl(ko-KR)은 첫 호출에서 ICU 로케일 데이터를 만들어 8~14ms 를 씁니다(콜드 아이솔레이트 1회).
// 세 자리 콤마는 아래 수동 함수로 같은 결과를 훨씬 싸게 냅니다.
function won(n) {
  const v = Number(n);
  // 가격은 항상 정수라 아래 정수 경로로 처리합니다. 혹시 소수·NaN·-0 이 들어오면 예전과 똑같이 Intl 로 넘깁니다.
  if (!Number.isFinite(v) || Math.round(v) !== v || Object.is(v, -0)) return v.toLocaleString("ko-KR");
  let s = String(v);
  let out = "";
  while (s.length > 3) { out = "," + s.slice(-3) + out; s = s.slice(0, -3); }
  return s + out;
}

function clean(s) {
  let t = String(s == null ? "" : s);
  if (t.indexOf("<") >= 0) t = t.replace(/<[^>]*>/g, " ");
  if (t.indexOf("&") >= 0) {
    t = t
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ");
  }
  return t.replace(/\s+/g, " ").trim();
}

// 몰별 응답을 60~120초 메모리에 캐시해 같은 인스턴스에서 반복 호출 비용을 줄입니다.
const MEM = new Map();
const MEM_TTL = 120000;
function cacheGet(key) {
  const hit = MEM.get(key);
  if (!hit) return null;
  if (Date.now() - hit.t > MEM_TTL) {
    MEM.delete(key);
    return null;
  }
  return hit.items;
}
function cacheSet(key, items) {
  if (MEM.size > 500) MEM.clear();
  MEM.set(key, { t: Date.now(), items });
}

async function fetchText(url, headers, timeoutMs, encoding) {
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
    const buf = await r.arrayBuffer();
    // Cloudflare Workers의 TextDecoder는 UTF-8만 지원하므로 EUC-KR 표 기반 폴백을 씁니다.
    return decodeText(buf, encoding || "utf-8");
  } finally {
    clearTimeout(timer);
  }
}

function absUrl(base, u) {
  const s = clean(u);
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("//")) return "https:" + s;
  return base.replace(/\/$/, "") + (s.startsWith("/") ? s : "/" + s);
}

function num(s) {
  return Number(String(s || "").replace(/[^\d]/g, "")) || 0;
}

// ── 품질 가드: 품절 상품·동음이의어 잡화 차단 (2026-12-07 사용자 제보) ──
// 1) 품절: 상품명표에 [품절]·SOLD OUT이 붙은 상품, 카드 블록 어딘가에 품절 신호가 있는 상품은 버립니다.
//    (전문몰 목록은 품절 상품도 제목·가격이 멸정하게 보이도록 내려보냅니다.)
const SOLD_OUT_RE =
  /품절|일시\s*품절|재고\s*없음|재고없음|판매\s*종료|판매종료|예약\s*마감|예약마감|절판|매진(?!\s*임박)|sold[\s_-]*out|out[\s_-]*of[\s_-]*stock|icon_soldout|btn_soldout|is-soldout|soldout/i;
const SOLD_OUT_TITLE_RE =
  /[[(（【]\s*(?:일시\s*)?(?:품절|판매\s*종료|재고\s*없음|sold\s*out|soldout)\s*[\])）】]|^\s*(?:sold\s*out|품절)\s*[\])\]）】]?\s*[:\-]/i;
function soldOutSeg(seg) {
  const s = String(seg == null ? "" : seg)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ");
  return SOLD_OUT_RE.test(s);
}
// 2) 동음이의어: '조이드'는 미즈노 골프 'T-ZOID'와, '원피스'는 여성 의류(원피스 드레스)와 철자가 겹칩니다.
//    검색어가 작품명일 때는 다른 업종 상품을 서버에서 먼저 버립니다(카드 슬리브·탑로더는 그대로 통과).
const HOMONYM_BLOCKS = [
  {
    // 조이드의 '아이언 콩'(Iron Kong)은 정품이므로 제외어에서 빠집니다.
    q: /조이드|zoids?\b|ゾイド/i,
    block: /미즈노|T[\s-]?ZOID(?!S)|골프|퍼터|페어웨이\s*우드|드라이버|아이언(?!\s*콩)|아이언\s*샤프트|샤프트/i
  },
  {
    q: /원피스/i,
    block: /막스마라|아레나|수영복|래쉬가드|비키니|롱\s*원피스|미니\s*원피스|블라우스|스커트/i,
    // 수영복·비키니를 입은 캐릭터 피규어는 정상 상품이라 남깁니다.
    allow: /피규어|넨도로이드|반프레스토|S\.?H\.?\s?F|프라모델|피그마|룩업|이치방쿠지|아크릴/i
  }
];
function homonymBlocked(q, title) {
  const t = String(title || "");
  const query = String(q || "");
  for (const rule of HOMONYM_BLOCKS) {
    if (!rule.q.test(query) || !rule.block.test(t)) continue;
    if (rule.allow && rule.allow.test(t)) continue;
    return true;
  }
  return false;
}

// ── 캐릭터 탭 낚시·패션 잡화 노이즈 (2026-12-08) ─────────────────────────────
// ① '가나디'처럼 캐릭터명에 반려동물·견종 단어만 끼워 넣은 비브랜드 스팸(현관매트·말티즈 쿠션·닥스훈트 차키링).
//    정식 브랜드·콜라보(스파오·모란카노·롯데제과·보다나·로이체·나안아·듀아아)는 그대로 둡니다.
// ② 명품·패션 키링/백참, 자동차 스마트키 케이스. ③ 유아·아동 완구와 애착인형.
// index.html 의 같은 이름 함수와 규칙을 맞춰 두어야 합니다(한쪽만 고치면 화면과 API가 어깋납니다).
const NOISE_CHAR_RE =
  /가나디|ganadi|치이카와|ちいかわ|산리오|시나모롤|쿠로미|마이멜로디|포차코|헬로키티|젤리캣|라부부|크라이베이비|몬치치|실바니안|미피|리락쿠마|먼작귀|하치와레|한교동|디즈니|포켓몬|피카츄|키즈키즈/i;
const PET_STRONG_RE =
  /댕댕이|댕댕|멍뭉이|반려동물|반려견|반려묘|애견|냥이|말티즈|닥스훈트|포메라니안|푸들|시바견|웰시코기|바둑이|치와와|비숑|스피츠|진돗개|시츄|요크셔테리어|골든리트리버|래브라도|푸피|puppy|doggy/i;
const PET_WEAK_RE = /강아지|고양이|펫샵|애완견|애완동물|\bpets?\b/i;
const PET_SUPPLY_RE =
  /매트|방석|계단|하우스|하네스|목줄|리드줄|배변|패드|사료|간식|츄르|캣타워|스크래처|이동장|켄넬|노즈워크|산책|미끄럼방지|쿠션|베개|바디필로우|플러시|자동차|차량|대시보드|내비게이션/i;
const COLLAB_BRAND_RE = /스파오|SPPG|SPRLG|SPFZ|모란카노|롯데제과|보다나|로이체|나안아|듀아아/i;
// 정식 라이선스 제품 신호(제조사·캐릭터 브랜드) — 반려동물 단어·유아 완구 단어가 섞여도 정품 굿즈라면 그대로 둡니다.
const LICENSE_BRAND_RE = /산리오|헬로키티|마이멜로디|쿠로미|시나모롤|포차코|폼폼푸린|한교동|키즈키즈|산엑스|세키구치|반다이|타카라토미|굿스마일|반프레스토|팝마트|디즈니|disney|미키|미니마우스|픽사|토이스토리|포켓몬|피카츄|치이카와|먼작귀|하치와레|젤리캣|미피|리락쿠마|몬치치|라부부|크라이베이비|실바니안/i;
const KEYRING_WORD_RE =
  /키링|키홀더|키\s*홀더|키체인|백참|가방고리|가방\s*고리|열쇠고리|열쇠\s*고리|키지갑|키\s*지갑|키케이스|키\s*케이스/i;
const FASHION_CHARM_BRAND_RE =
  /루이비통|프라다|버버리|구찌|보테가베네타|샤넬|에르메스|미우미우|셀린느|디올|발망|헤지스|폴스미스|생로랑|니나스파리|라일리|코치|마이클코어스|몽블랑|페라가모|발렌시아가|지방시|톰브라운|막스마라|에트로|베르사체|네파|아디다스|나이키|노스페이스|컨버스|뉴발란스|디스커버리|챔피언|타미힐피거|지오다노|유니클로|스콰즈|엘케이트/i;
const AUTO_ACCESSORY_RE = /스마트키|차키|자동차|차량|키케이스|키\s*케이스|키지갑|키\s*지갑|대시보드|핸들/i;
const FASHION_FORM_RE =
  /소가죽|천연가죽|인조가죽|가죽|레더|폭스퍼|폭스\s*퍼|퍼\s*키링|밍크|진주|리본\s*키링|쁘띠|스카프/i;
const INFANT_TOY_RE =
  /티니핑|하츄핑|뽀로로|핑크퐁|아기상어|콩순이|위시캣|엉덩이탐정|꼬마버스|타요|터닝메카드|헬로카봇|또봇|옥토넛|미니특공대|브레드이발소|슈퍼윙스|누리토이즈|매직캐슬|손가락인형|손인형|애착인형|퍼피구조대|포우패트롤|paw\s*patrol|로블록스|rob[l]?ox/i;
function isPetBaitNoise(title) {
  const t = String(title || "");
  if (!t || !NOISE_CHAR_RE.test(t)) return false;
  if (COLLAB_BRAND_RE.test(t) || LICENSE_BRAND_RE.test(t)) return false;
  if (PET_STRONG_RE.test(t)) return true;
  return PET_WEAK_RE.test(t) && (PET_SUPPLY_RE.test(t) || KEYRING_WORD_RE.test(t));
}
function isFashionCharmNoise(title) {
  const t = String(title || "");
  if (!t || !KEYRING_WORD_RE.test(t)) return false;
  if (NOISE_CHAR_RE.test(t) || COLLAB_BRAND_RE.test(t) || LICENSE_BRAND_RE.test(t)) return false;
  if (FASHION_CHARM_BRAND_RE.test(t)) return true;
  if (AUTO_ACCESSORY_RE.test(t)) return true;
  return FASHION_FORM_RE.test(t);
}
function isInfantToyNoise(title) {
  const t = String(title || "");
  if (!t || !INFANT_TOY_RE.test(t)) return false;
  return !(NOISE_CHAR_RE.test(t) || COLLAB_BRAND_RE.test(t) || LICENSE_BRAND_RE.test(t));
}
// ④ 캐릭터 이름만 붙은 매트·러그 같은 생활잡화(가나디 발매트·현관매트).
const CHAR_HOME_NOISE_RE = /발매트|현관매트|화장실매트|주방매트|욕실매트|러그|카페트|발판|욕실화/i;
function isCharHomeNoise(title) {
  const t = String(title || "");
  if (!t || !NOISE_CHAR_RE.test(t) || !CHAR_HOME_NOISE_RE.test(t)) return false;
  return !(COLLAB_BRAND_RE.test(t) || LICENSE_BRAND_RE.test(t));
}
function isKidultNoiseTitle(title) {
  return isPetBaitNoise(title) || isFashionCharmNoise(title) || isInfantToyNoise(title) || isCharHomeNoise(title);
}

// ── 검색 관련성 (2026-12-12 QA 버그 6) ──────────────────────────────────────
// '42141' 검색에 클리어 파일·발매트가 본품보다 먼저 나오고, '스컬' 검색에 골프·로잉머신·의류가
// 섞이던 문제. 부분 문자열 매칭만으로는 상품명 우선순위가 없어서, 서버에서 한 번 점수를 매겨
// 본품(모델번호가 제목에 있는 상품)을 앞에 두고 부속품·다른 업종은 뒤로 보냅니다.
const ACCESSORY_TITLE_RE =
  /클리어\s*파일|클리어파일|발매트|매트|러그|스티커|데칼|설명서|매뉴얼|부품|낱개|아크릴|디스플레이\s*박스|진열|장식장|월보드|월\s*마운트|벽걸이|벽\s*마운트|마운트|LED|조명\s*키트|액자|브라켓|키링|키홀더|슬리브|탑로더|보호필름|케이스|커버|거치대|보관함|\b미니피규어\s*단품/i;
const OFF_DOMAIN_RE =
  /골프|퍼터|로잉\s*머신|로잉머신|헬스|요가|등산|트레킹|낚시|주방|냄비|프라이팬|세탁|청소기|화장품|스킨케어|영양제|건강식품|드레스|블라우스|스커트|수영복|비키니|침대|매트리스|소파|화장대|옷장|책상|반지|목걸이|팔찌|귀걸이|펜던트|로션/i;
const KD_DOMAIN_RE =
  /레고|lego|브릭|피규어|프라모델|건프라|건담|넨도로이드|반다이|굿스마일|피그마|핫토이|미니피규어|인형|봉제|플러시|가챠|캡슐|쿠지|제일복권|카드|tcg|슬리브|탑로더|게임|스위치|플스|닌텐도|키보드|마우스|모니터|데스크|아트토이|다이캐스트|토미카|만화|코믹스/i;

function searchTokens(q) {
  const out = [];
  for (const raw of String(q || "").toLowerCase().split(/[\s\-_/+,·|()\[\]]+/)) {
    const t = raw.replace(/[^0-9a-z가-힣]/g, "");
    if (t.length >= 2) out.push(t);
  }
  return out;
}
// 검색어의 모델번호·코드(tlm066·42141·RTX5090)가 제목에 실제로 있는지.
// 에누리가 관계없는 상품 40건을 돌려주는 경우(tlm066 → 사다리·케이블)에 그대로 보여 주지 않습니다.
function hasCodeMatch(title, q) {
  const t = String(title || "").toLowerCase();
  const flat = t.replace(/[\s\-_/+,·|()\[\]]+/g, "");
  if (!flat) return false;
  const qFlat = String(q || "").toLowerCase().replace(/[\s\-_/+,·|()\[\]]+/g, "");
  // 'RTX 5090' ↔ 'RTX5090' 처럼 붙여 쓴 표기도 같은 코드로 봅니다.
  if (qFlat.indexOf(" ") < 0 && /\d/.test(qFlat) && flat.indexOf(qFlat) >= 0) return true;
  for (const tok of searchTokens(q)) {
    if (/^\d{3,}$/.test(tok)) {
      if (new RegExp("(^|[^0-9])" + tok + "([^0-9]|$)").test(t)) return true;
      continue;
    }
    if (/[a-z]\d|\d[a-z]/.test(tok) && flat.includes(tok)) return true;
  }
  return false;
}
function hasCodeToken(q) {
  return searchTokens(q).some((tok) => /^\d{4,}$/.test(tok) || /[a-z]\d|\d[a-z]/.test(tok));
}

function relevanceScore(title, q) {
  const t = String(title || "").toLowerCase();
  const flat = t.replace(/[\s\-_/+,·|()\[\]]+/g, "");
  const qFlat = String(q || "").toLowerCase().replace(/[\s\-_/+,·|()\[\]]+/g, "");
  if (!flat || !qFlat) return 0;
  let score = 0;
  if (flat.includes(qFlat)) score += 40;
  const toks = searchTokens(q);
  let hit = 0;
  for (const tok of toks) if (flat.includes(tok)) hit++;
  score += hit * 8;
  // 모델번호(3자리 이상 숫자)가 제목에 '독립된 낱말'로 있으면 본품 신호로 크게 올립니다.
  for (const tok of toks) {
    if (!/^\d{3,}$/.test(tok)) continue;
    if (new RegExp("(^|[^0-9])" + tok + "([^0-9]|$)").test(t)) score += 55;
  }
  if (ACCESSORY_TITLE_RE.test(t)) score -= 35;
  if (KD_DOMAIN_RE.test(t)) score += 6;
  if (OFF_DOMAIN_RE.test(t) && !OFF_DOMAIN_RE.test(String(q || ""))) score -= 30;
  return score;
}

// ── 2026-12-27: 정가(orig) 복구 ─────────────────────────────────────────────
// 에누리 시세는 low=high(단일가)로 오면 orig==now 가 되어 카드의 '%' 배지가 사라집니다
// (예: 레고 닌자고 71866 — now 44,840, 정가 54,900). 같은 응답 안의 같은 품번 그룹에서
// ① 공식몰·백화점 가격 ② 같은 상품의 더 높은 판매가 순으로 정가를 찾고,
// 최저가의 ORIG_MAX_MULT 배(약 41% 할인)를 넘는 값은 뻥튀기로 보고 쓰지 않습니다.
const ORIG_MAX_MULT = 1.7;
const ORIG_MIN_MULT = 1.02;
const ORIG_OVERSEAS_RE = /\[해외\]|해외\s*(직구|구매|배송|병행|수입)|직구|병행\s*수입|해외배송/i;
const ORIG_OFFICIAL_RE = /백화점|공식몰|공식\s*판매|공식판매|레고코리아|정식\s*발매|면세점|공식\s*스토어/i;
function origSkuCodes(text) {
  const out = [];
  const t = String(text || "");
  let m;
  const paren = /[\(\[]\s*([0-9]{4,6})\s*[\)\]]/g;
  while ((m = paren.exec(t))) out.push(m[1]);
  if (!out.length) {
    const re = /(^|[^0-9a-z])([0-9]{4,6})([^0-9a-z]|$)/gi;
    while ((m = re.exec(t))) out.push(m[2]);
  }
  return Array.from(new Set(out));
}
function origCore(text) {
  return String(text || "").toLowerCase()
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[0-9]+/g, " ")
    .replace(/[^0-9a-z가-힣]+/g, "");
}
function origBigrams(s) {
  const set = new Set();
  for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2));
  return set;
}
function origSameTitle(a, b) {
  const ca = origCore(a), cb = origCore(b);
  if (!ca || !cb) return false;
  if (ca.includes(cb) || cb.includes(ca)) return true;
  const ba = origBigrams(ca), bb = origBigrams(cb);
  if (!ba.size || !bb.size) return false;
  let inter = 0;
  for (const g of ba) if (bb.has(g)) inter++;
  const union = ba.size + bb.size - inter;
  return union > 0 && inter / union >= 0.45;
}
function origMedian(nums) {
  const a = nums.filter((n) => Number.isFinite(n) && n > 0).sort((x, y) => x - y);
  if (!a.length) return 0;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
}
function repairOrigFromGroup(items) {
  const list = Array.isArray(items) ? items : [];
  if (list.length < 2) return;
  // 해외(병행·직구) 매물과 공식몰·백화점 매물은 자체 가격이 기준이므로 건드리지 않습니다.
  const wanted = list.filter((it) => it && Number(it.now) > 0 && !(Number(it.orig) > Number(it.now) * ORIG_MIN_MULT)
    && !ORIG_OVERSEAS_RE.test(String(it.title || "")) && !ORIG_OFFICIAL_RE.test(String(it.title || "")));
  if (!wanted.length) return;
  for (const it of wanted) {
    const now = Number(it.now) || 0;
    const codes = origSkuCodes(it.title);
    if (!codes.length) continue;
    const cap = now * ORIG_MAX_MULT;
    const official = [];
    const others = [];
    for (const o of list) {
      if (!o || o === it) continue;
      const p = Number(o.now) || 0;
      if (!(p > now * ORIG_MIN_MULT) || p > cap) continue;
      const t = String(o.title || "");
      if (ORIG_OVERSEAS_RE.test(t)) continue;
      if (!codes.some((c) => t.includes(c))) continue;
      if (!origSameTitle(it.title, t)) continue;
      if (ORIG_OFFICIAL_RE.test(t)) official.push(p);
      else others.push(p);
    }
    let cand = origMedian(official);
    if (!cand) cand = origMedian(others);
    if (!cand) continue;
    it.orig = cand;
    it.high = Math.max(Number(it.high) || 0, cand);
    it.avg = Math.round((Math.min(Number(it.low) || now, now) + it.high) / 2);
  }
}

// 2026-12-12 QA(항목 26): '3900'처럼 숫자만 넣은 검색은 모델번호 부분 일치로
// 연료필터(31922D3900)·스팀해빙기(JT-3900)·AV 리시버(AVC-X3900H) 같은 생활/자동차 부품까지 끌어옵니다.
// 숫자만 검색할 때는 제목에 키덜트 신호(취미 상품명·브랜드)가 있는 상품만 남깁니다.
const KIDULT_SIGNAL_RE =
  /레고|lego|브릭|블록|블럭|미니피규어|미피|피규어|넨도로이드|피그마|핫토이|메탈\s*빌드|아트토이|프라모델|건프라|건담|반다이|타카라토미|굿스마일|반프레스토|마블|스타워즈|디시|해리포터|원피스|포켓몬|유희왕|드래곤볼|나루토|블리치|귀멸|주술회전|진격|체인소맨|가챠|가샤|캡슐토이|쿠지|이치방|제일복권|키링|인형|봉제|아크릴\s*스탠드|다이캐스트|모형|트레이딩\s*카드|\bTCG\b|부스터|카드\s*게임|닌텐도|스위치|플레이스테이션|\bPS5\b|엑스박스|게임기|그래픽카드|지포스|라데온|\bRTX\b|\bGTX\b|키보드|마우스|모니터|데스크|노트북|태블릿|아이패드/i;
function isNumericQuery(q) {
  return /^\s*\d[\d,]*\s*(?:번)?\s*$/.test(String(q || ""));
}


// 전문몰 결과를 기존 fromFigureFarm()과 같은 카드 형태로 정규화합니다.
function mallItem(o) {
  const price = o.price;
  return {
    id: `${o.idPrefix}-${o.uid}`,
    cat: o.cat,
    sub: "",
    catLabel: o.catLabel,
    code: String(o.uid).slice(-6),
    tag: "",
    badges: (o.badges || []).filter(Boolean).slice(0, 2),
    title: o.title,
    thumbUrl: o.thumb || "",
    release: o.mallName,
    summary: `${o.mallName} 실시간 판매가`,
    specs: [
      ["판매처", o.mallName],
      ["가격", `${won(price)}원`],
      ["상품 페이지", o.url]
    ],
    now: price,
    orig: price,
    low: price,
    high: price,
    avg: price,
    hot: false,
    history: [price, price, price],
    url: o.url,
    malls: [{ name: o.mallName, price, url: o.url }],
    source: o.source
  };
}

function badgesFromTitle(title, base) {
  const out = [];
  if (base) out.push(base);
  if (/^\s*\[?해외\]?/.test(String(title || ""))) out.push("해외");
  else if (/^\s*\[?예약/.test(String(title || ""))) out.push("예약");
  return Array.from(new Set(out));
}

// 캐릭터 검색어는 같은 작품의 다른 이름으로도 에누리를 한 번 더 조회해 결과를 넓힙니다.
// (치이카와는 '하치와레·우사기·모몽가'로 상품명이 나뉘여 있어 한 번에 40건에서 끊깁니다.)
const ENURI_ALIAS = [
  // 치이카와는 오픈마켓에 정식 한국명 '먼작귀'로 등록된 물량이 훨씬 많습니다(인형·키링·마스코트).
  [/치이카와|먼작귀|ちいかわ/i, ["먼작귀", "먼작귀 인형", "먼작귀 마스코트", "하치와레"]],
  [/젤리캣|jellycat/i, ["jellycat"]],
  [/산리오/i, ["헬로키티"]],
  [/포켓몬|피카츄/i, ["피카츄"]],
  [/원피스/i, ["루피"]],
  [/주술회전/i, ["고죠"]],
  [/귀멸/i, ["탄지로"]],
  [/하이큐/i, ["히나타"]]
];
// 쿠지·이치방쿠지의 국내 정식 명칭은 '제일복권'입니다. 캐릭터 별칭과 별개로 항상 함께 조회합니다.
const KUJI_ALIAS = ["제일복권", "이치방쿠지", "제일복권 피규어"];
function enuriQueries(q, cat) {
  const list = [q];
  const kuji = /이치방\s*쿠지|이치방쿠지|이치방|제일복권|쿠지/i.test(q);
  if (kuji || cat === "doll" || cat === "gacha" || cat === "figure" || !cat) {
    const hit = ENURI_ALIAS.find(([re]) => re.test(q));
    if (hit) {
      for (const alt of [].concat(hit[1])) {
        const a = String(alt || "").trim();
        if (a && a !== q && !list.some((x) => x.replace(/\s+/g, "") === a.replace(/\s+/g, ""))) list.push(a);
      }
    }
  }
  if (kuji) {
    for (const alt of KUJI_ALIAS) {
      if (list.length >= 4) break;
      if (!list.some((x) => x.replace(/\s+/g, "") === alt.replace(/\s+/g, ""))) list.push(alt);
    }
  }
  // 띄어쓰기만 다른 검색어('닌텐도 스위치2' ↔ '닌텐도 스위치 2')를 같은 결과로 모읍니다.
  // 같은 상품인데 로드마다 3건·0건으로 달라지던 원인 중 하나 — 2026-12-12 QA 버그 5.
  const spaced = String(q || "").replace(/([가-힣A-Za-z])(\d)/g, "$1 $2").replace(/(\d)([가-힣A-Za-z])/g, "$1 $2").replace(/\s+/g, " ").trim();
  const joined = String(q || "").replace(/\s+/g, "");
  for (const cand of [spaced, joined]) {
    if (list.length >= 4) break;
    if (!cand || cand === q) continue;
    if (list.some((x) => x.replace(/\s+/g, "") === cand.replace(/\s+/g, ""))) continue;
    // 실제로 다른 검색어일 때만 한 번 더 조회합니다(글자만 붙였/붙어 있는 경우만).
    if (cand.replace(/\s+/g, "") !== joined) continue;
    list.push(cand);
  }
  return list.slice(0, 4);
}

// 에누리 가격비교: schema.org ItemList(JSON-LD)
//
// 2026-12-07 보강: 같은 쿼리(`4K TV`·`노트북`·`게이밍 TV`)가 어떤 때는 40건, 어떤 때는 0건이던 원인은
// 에누리 응답이 느릴 때의 타임아웃(3.2초)이었습니다. www.enuri.com/search.jsp 는 price.enuri.com 으로
// 301 을 한 번 더 타고 본문이 2.1MB(gzip 240KB)라 한국 엣지에서도 3.2초를 자주 넘겼고,
// 넘긴 실패는 아래 Promise.allSettled 가 삼켜 `ok:true, count:0` 으로 보였습니다(cat 유무와는 무관).
// → ① 301 을 건너뛰고 최종 주소(price.enuri.com/search)를 바로 호출하고
//   ② 예산을 넉넉히(기본 6.5초, ENURI_TIMEOUT_MS) 주며 — 압축 해제 후 엣지 실측 0.9~1.4초, 첫 냉간만 4~6초 —
//   ③ 실패한 시도는 예전 주소로 한 번 더, 그래도 모두 실패하면 사유를 throw 해 sources 에 남깁니다.
const ENV = (typeof process !== "undefined" && process.env) || {};
const ENURI_TIMEOUT_MS = Math.max(2500, Number(ENV.ENURI_TIMEOUT_MS || 6500));

// Uint8Array 안에서 ASCII 문자열의 위치를 찾습니다(TypedArray.indexOf 는 숫자 비교만 해서 문자열 needle 이 안 됩니다).
function indexOfAscii(buf, str, from) {
  const n = str.length;
  const first = str.charCodeAt(0);
  const last = buf.length - n;
  for (let i = Math.max(0, from); i <= last; i++) {
    if (buf[i] !== first) continue;
    let k = 1;
    while (k < n && buf[i + k] === str.charCodeAt(k)) k++;
    if (k === n) return i;
  }
  return -1;
}

function lastIndexOfAscii(buf, str, from) {
  const n = str.length;
  const first = str.charCodeAt(0);
  for (let i = Math.min(from, buf.length - n); i >= 0; i--) {
    if (buf[i] !== first) continue;
    let k = 1;
    while (k < n && buf[i + k] === str.charCodeAt(k)) k++;
    if (k === n) return i;
  }
  return -1;
}

// 에누리 검색 HTML(약 1MB) 전체를 UTF-8 디코딩하지 않고, 우리가 쓰는 schema.org ItemList(ld+json)가
// 끝나는 지점까지만 잘라 디코딩합니다. 자르는 규칙은 firstLdJsonBody 와 똑같습니다(같은 스크립트를 찾음).
// 안전장치:
//   · 컷 지점 뒤로 넉넉한 여유(LD_CUT_MARGIN)를 더 둡니다.
//   · "ld+json"을 하나도 못 찾거나 컷이 본문 끝이면 전체를 그대로 디코딩합니다(폴백).
//   · 잘린 끝이 다중바이트 문자 중간이더라도 그 바이트는 파싱하지 않는 구간입니다.
//   · 전문몰(브릭투게더 등)은 상품 누락 위험이 있어 이번에는 자르지 않습니다.
const LD_CUT_MARGIN = 1024;
function ldJsonCut(buf) {
  let at = indexOfAscii(buf, "application/ld+json", 0);
  while (at >= 0) {
    const open = lastIndexOfAscii(buf, "<script", at);
    const prevClose = lastIndexOfAscii(buf, ">", at);
    if (open >= 0 && open > prevClose) {
      const tagEnd = indexOfAscii(buf, ">", at);
      const close = tagEnd > 0 ? indexOfAscii(buf, "</script", tagEnd) : -1;
      if (tagEnd > 0 && close > tagEnd) return Math.min(buf.length, close + LD_CUT_MARGIN);
    }
    at = indexOfAscii(buf, "application/ld+json", at + 1);
  }
  return buf.length;
}

function enuriUrls(q, page) {
  return [
    // 최종 주소(권장) — 301 왕복 제거
    `https://price.enuri.com/search?keyword=${encodeURIComponent(q)}&page=${page}`,
    // 예전 공식 검색 주소 — 위 주소가 막힐 때를 위한 폴백
    `https://www.enuri.com/search.jsp?keyword=${encodeURIComponent(q)}&page=${page}`
  ];
}

// 페이지 전체(1MB)를 정규식으로 훑지 않고, 'application/ld+json' 문자열 위치를 indexOf 로 찾은 뒤
// 필요한 구간(script 본문)만 잘라냅니다. (같은 결과, 스캔 비용은 몇 배 작음)
function firstLdJsonBody(html) {
  const s = String(html || "");
  let at = s.indexOf("application/ld+json");
  while (at >= 0) {
    const open = s.lastIndexOf("<script", at);
    const prevClose = s.lastIndexOf(">", at);
    if (open >= 0 && open > prevClose) {
      const tagEnd = s.indexOf(">", at);
      const close = tagEnd > 0 ? s.indexOf("</script", tagEnd) : -1;
      if (tagEnd > 0 && close > tagEnd) return s.slice(tagEnd + 1, close);
    }
    at = s.indexOf("application/ld+json", at + 1);
  }
  return "";
}

// 판매처를 확인하지 못한 상품의 쿠팡 검색어를 다듬습니다(2026-12-10).
// '[해외] 반다이 산리오 ... 가챠 캡슐 토이' 같은 셀러 문구가 붙으면 검색 결과가 엉뚱한 상품으로 갑니다.
const SEARCH_NOISE_BRACKET = /[\[(【]\s*(?:해외|국내|정품|병행|병행수입|무료배송|당일발송|당일출고|예약|핫딜|특가|할인|쿠팡|네이버|G마켓|옥션|11번가|롯데온|SSG)\s*[\])】]/gi;
function cleanSearchQuery(title) {
  let t = String(title || "");
  t = t.replace(SEARCH_NOISE_BRACKET, " ");
  t = t.replace(/(무료배송|당일발송|당일출고|즉시발송|정품보장|병행수입|해외직구|구매대행)/g, " ");
  t = t.replace(/\s+/g, " ").trim();
  if (t.length > 60) t = t.slice(0, 60).trim();
  return t || String(title || "").slice(0, 60).trim();
}

// 2026-12-12 2차 QA: 제목 잡티 정리 — 앞자리 긴 숫자(8349002 로봇…), 끝이 열린 괄호로 끊긴 제목,
// 조이드에 붙은 'Ver 건담', 잘못 적힌 세트번호(F1 W14=42171 ↔ 페라리 데이토나=42143)를 바로잡습니다.
function cutDanglingBracket(t) {
  const stack = [];
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === "[" || c === "(") stack.push(i);
    else if (c === "]" || c === ")") { if (stack.length) stack.pop(); }
  }
  return stack.length ? t.slice(0, stack[0]).trim() : t;
}
function cleanProductTitle(t) {
  let s = String(t == null ? "" : t).replace(/\s+/g, " ").trim();
  if (!s) return s;
  s = s.replace(/^\d{6,}\s+/, "");
  s = cutDanglingBracket(s);
  if (/조이드|zoids|コトブキヤ|코토부키야/i.test(s)) s = s.replace(/\s*Ver\.?\s*건담\s*$/i, "").trim();
  if (/F1\s*W14/i.test(s)) s = s.replace(/42143/g, "42171");
  else if (/데이토나|daytona/i.test(s)) s = s.replace(/42171/g, "42143");
  s = s.replace(/[\s,\-_:/·]+$/, "").trim();
  return s || String(t || "").trim();
}

// 'ㅁㄴㅇㄹ'·'ㅁㄴㅇㄹ Test' 같은 시험 등록 상품은 응답에서 뺍니다(2026-12-12 2차 QA).
function hasJamoOnlyText(s) {
  return /[ㄱ-ㅎㅏ-ㅣ]/.test(s) && !/[가-힣]/.test(s);
}
function isTestNoiseName(t) {
  const s = String(t == null ? "" : t).replace(/\s+/g, " ").trim();
  if (!s) return true;
  if (hasJamoOnlyText(s)) return true;
  if (/^(?:test|테스트)\s*(?:상품|product|item)?\s*\d*$/i.test(s)) return true;
  return false;
}

function parseEnuriHtml(html, target) {  const body = firstLdJsonBody(html);
  if (!body) return [];
  const parsed = JSON.parse(body);
  const raw = Array.isArray(parsed.itemListElement) ? parsed.itemListElement : [];
  return raw
    .map((entry) => {
      const it = entry.item || {};
      const offers = it.offers || {};
      // 대부분은 AggregateOffer(lowPrice/highPrice)지만, 단일 판매처 상품은 Offer.price 만 옵니다.
      // (쿠지·한정판처럼 판매처가 한 곳인 결과가 통째로 사라지지 않게 price 를 함께 읽습니다.)
      const low = Number(offers.lowPrice) || Number(offers.price) || 0;
      const rawHigh = Number(offers.highPrice) || low;
      // 2026-12-12 QA 버그 1: 에누리의 highPrice 는 '정가'가 아니라 '가장 비싼 판매처 가격'입니다.
      // (스위치2 2인용 패키지: 최저 819,300 · 최고 1,035,370 — 정가로 쓰면 '몰 평균보다 41만원 쌈'처럼
      //  정가를 넘는 불가능한 문장이 만들어집니다.) 최저가의 1.35배를 넘는 값은 정가·평균 계산에서 빼고,
      // 그때는 정가를 최저가와 같게 둬 할인 배지를 만들지 않습니다.
      const high = rawHigh >= low && rawHigh <= Math.round(low * 1.35) ? rawHigh : low;         
      const sku = String(it.sku || "");
      const title = cleanProductTitle(clean(it.name));
      if (!title || !low) return null;
      // 판매처 URL이 없는 카탈로그 단품은 쿠팡 '검색'으로만 나갑니다. 검색어를 다듬고,
      // '최저가'가 아니라 '검색'·'시세 참고'로 표기하도록 searchOnly를 남깁니다(2026-12-10).
      const searchQ = cleanSearchQuery(title);
      const eq = encodeURIComponent(searchQ);
      // ⚠ 제휴 수익 누수 차단(2026-12-08): 예전 첫 행은 `가격비교 원본`(price.enuri.com/catalog/{sku})으로
      // 최저가와 같은 가격을 달고 정렬 1위 = best 트로피 = 카드·상세 기본 CTA가 되었습니다. 누르면
      // 에누리를 거쳐 나가 수수료가 0원입니다(12/07 아웃바운드 60건 중 에누리 경유 18건 = 30%).
      // 에누리는 링크프라이스 미승인이라 랩할 수 없으므로 이 행을 목록에서 아예 빼고, 수수료가 붙는
      // 제휴 목적지만 남깁니다. 같은 가격이면 배열 순서가 유지되므로(안정 정렬) 제휴 몰을 앞에 둡니다.
      // ⚠ 2026-12-08: 예전에는 '쿠팡 검색·G마켓 검색…' 7개 단순 검색 링크를 같은 가격으로 붙여
      // '7곳에서 비교했다'처럼 보이게 했습니다(실제 판매처 수와 무관). 이제 목록 카드는
      // 실제로 확인된 판매처 수(tag의 offerCount)만 표기하고, 몰별 목록은 상세(/api/detail)에서
      // 진짜 판매처 이름·가격으로 채웁니다. 카드의 '최저가' 버튼은 아래 url로 바로 나갑니다.
      return {
        id: `live-${sku || Math.random().toString(36).slice(2, 8)}`,
        cat: "live",
        sub: "실시간 검색",
        catLabel: `${it.brand?.name || "전체 몰"} · ${offers.offerCount || 1}개 판매처`,
        code: sku.slice(-5) || "LIVE",
        tag: offers.offerCount ? `${offers.offerCount}곳 시세` : "실시간",
        title,
        thumbUrl: it.image || "",
        release: "실시간 시세",
        summary: `${offers.offerCount || 1}개 쇼핑몰 가격 비교 · ${it.aggregateRating?.reviewCount ? `리뷰 ${it.aggregateRating.reviewCount}` : "최저가 조회"}`,
        specs: [
          ["브랜드", it.brand?.name || "-"],
          ["입점 쇼핑몰", `${offers.offerCount || 1}곳`],
          ["최저가 / 최고가", high > low ? `${won(low)}원 / ${won(high)}원` : `${won(low)}원 (이상 고점 제외)`],
          ["원본 카탈로그", it.url || target]
        ],
        now: low,
        orig: high,
        low,
        high,
        // 평균·이력도 같은 재료(low~high)에서만 계산합니다 — 어떤 값도 정가(orig)를 넘지 않습니다.
        avg: high > low ? Math.round((low + high) / 2) : low,
        hot: true,
        history: high > low ? [high, Math.round((low + high) / 2), low] : [low, low, low],
        priceCheckedAt: new Date().toISOString(),
        url: `https://www.coupang.com/np/search?q=${eq}&lptag=AF9289787`,
        malls: [],
        source: "enuri",
        searchOnly: true,
        searchQ,
        buyable: false,
        // 실제 판매처 수(에누리 집계). 목록 카드는 이 값만 "N곳"으로 표기합니다.
        offerCount: Number(offers.offerCount) || 0
      };
    })
    .filter(Boolean);
}

/**
 * 에누리 진단 기록(debug=1 일 때만 응답에 실림). 공유 변수 대신 '검색어|페이지'로 나눠 둡니다.
 */
const ENURI_DIAG = new Map();
async function fromEnuri(q, page, timeoutMs) {
  // 같은 검색어·페이지는 2분간 메모리에서 바로 돌려줍니다(에누리 HTML 2MB 파싱이 가장 무거운 구간).
  // 유료 플랜에서도 상품이 늦게 뜨는 체감을 줄이는 데 그대로 도움이 됩니다(2026-12-09).
  const ck = "enuri|" + String(q || "") + "|" + (Number(page) || 1);
  const cached = cacheGet(ck);
  if (cached) return cached;
  const budget = Math.max(1500, Number(timeoutMs) || ENURI_TIMEOUT_MS);
  const diag = [];
  try {
    const items = await enuriSearch(q, page, budget, diag);
    // 빈 결과는 캐시하지 않습니다(상류가 잠깐 비였을 때 2분 동안 0건으로 굳지 않게).
    if (Array.isArray(items) && items.length) cacheSet(ck, items);
    return items;
  } finally {
    if (ENURI_DIAG.size > 40) ENURI_DIAG.clear();
    ENURI_DIAG.set(`${q}|${page}`, diag);
  }
}

// 예산(기본 5.6초) 안에서 최종 주소 → 예전 주소 순서로 시도합니다.
async function enuriSearch(q, page, budget, diag) {
  const started = Date.now();
  let lastErr = null;
  let served = false;
  for (const target of enuriUrls(q, page)) {
    const left = budget - (Date.now() - started);
    if (left < 1000) break;
    const t0 = Date.now();
    try {
      const got = await fetchEnuriHtml(target, left);
      served = true;
      const items = parseEnuriHtml(got.html, target);
      diag.push({ url: target.slice(0, 60), ms: Date.now() - t0, bytes: got.bytes, gz: got.gz, len: got.html.length, ld: got.html.indexOf("application/ld+json") >= 0, items: items.length });
      if (items.length) return items;
    } catch (e) {
      lastErr = e;
      diag.push({ url: target.slice(0, 60), ms: Date.now() - t0, err: String((e && e.message) || e).slice(0, 60) });
    }
  }
  // 페이지는 받았는데 상품이 없으면 정말 0건입니다. 모두 실패했을 때만 사유를 남깁니다.
  if (!served && lastErr) throw lastErr;
  return [];
}

// 에누리 HTML은 2.1MB인데 gzip으로는 240KB입니다. 엣지 런타임이 압축을 요청하지 않으면
// 본문을 그대로 받느라 4초 가까이 걸려 예산을 넘깁니다. Accept-Encoding 을 명시해 받고
// 압축된 채로 왔으면(gzip 매직바이트) DecompressionStream 으로 풉니다. (2026-12-07 실측 기반)
async function fetchEnuriHtml(url, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => {
    try {
      ctrl.abort();
    } catch (e) {}
  }, timeoutMs);
  try {
    const r = await fetch(url, {
      headers: {
        "User-Agent": UA,
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Encoding": "gzip"
      },
      redirect: "follow",
      signal: ctrl.signal
    });
    if (!r.ok) throw new Error(`upstream_${r.status}`);
    let buf = new Uint8Array(await r.arrayBuffer());
    const gz = buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b;
    if (gz) {
      if (typeof DecompressionStream !== "function") throw new Error("gzip_unsupported");
      const inflated = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
      buf = new Uint8Array(await new Response(inflated).arrayBuffer());
    }
    // 이 페이지에서 쓰는 것은 schema.org ItemList(ld+json) 하나뿐이고 그 스크립트는 문서 앞쪽에 있습니다.
    // 뒤따르는 목록 HTML(전체의 대부분)은 디코딩하지 않습니다. (결과 동일 — firstLdJsonBody 가 보는 구간만 남김)
    const cut = ldJsonCut(buf);
    const dec = cut < buf.length ? buf.subarray(0, cut) : buf;
    return { html: decodeText(dec, "utf-8"), bytes: buf.length, gz };
  } finally {
    clearTimeout(timer);
  }
}

// 피규어팜: 국내 피규어·프라 전문몰. 공개 검색 HTML(상품 카드)을 파싱합니다.
async function fromFigureFarm(q) {
  // 전문몰 검색은 작품명 키워드에 강하므로 '피규어/프라모델' 같은 수식어를 덜어내 검색 적중률을 높입니다.
  const fq = String(q).replace(/(피규어|프라모델|프라|건프라|넨도로이드)/g, " ").replace(/\s+/g, " ").trim() || q;
  const url = `https://www.figurefarm.net/shop/search_result.php?search_str=${encodeURIComponent(fq)}`;
  const html = await fetchText(url, null, 3200);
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
    // 피규어팜 목록은 모든 카드에 SOLD OUT 레이어(class="soldout")를 늘 그려 두어 목록 HTML로는
    // 품절을 구분할 수 없습니다(재고 있는 상품 상세에도 장바구니가 열려 있음). 그래서 품절 배지를 붙이지 않고
    // 상품을 그대로 보여 줍니다. (예전에는 모든 카드가 '품절'로 표시되는 오류가 있었습니다.)
    items.push({
      id: `ff-${pno.toLowerCase()}`,
      cat: "figure",
      sub: "",
      catLabel: "피규어팜 · 피규어",
      code: pno.slice(0, 6),
      tag: "피규어팜",
      badges: [],
      title,
      thumbUrl: imgM ? clean(imgM[1]).replace(/&amp;/g, "&") : "",
      release: "피규어팜",
      summary: "피규어팜 실시간 판매가",
      specs: [
        ["판매처", "피규어팜"],
        ["가격", `${won(price)}원`],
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

// 건담몰: 건프라·프라모델·넨도로이드까지 커버하는 구형 메이크샵 테이블 템플릿 (EUC-KR)
async function fromGundamall(kw) {
  const ck = "gundamall|" + kw;
  const cached = cacheGet(ck);
  if (cached) return cached;
  const url = `http://gundamall.com/shop/shopbrand.html?search=${encodeURIComponent(kw)}`;
  const html = await fetchText(url, null, 1800, "euc-kr");
  const chunks = html.split(/class=['"]Search_prodt['"]/);
  const items = [];
  const seen = new Set();
  for (let i = 1; i < chunks.length; i++) {
    const chunk = chunks[i];
    // 품절 아이콘이 있는 카드는 건너뜁니다.
    if (soldOutSeg(chunk)) continue;
    const uidM = chunk.match(/branduid=(\d+)/);
    if (!uidM) continue;
    const uid = uidM[1];
    if (seen.has(uid)) continue;
    const nameM = chunk.match(/class=["']?brandbrandname["']?[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/i);
    const priceM = chunk.match(/class=["']?mk_price["']?[^>]*>\s*([\d,]+)\s*원?/i);
    const imgM = chunk.match(/<img[^>]+src=['"]([^'"]+)['"]/i);
    const title = clean(nameM ? nameM[1] : "");
    const price = num(priceM ? priceM[1] : "");
    if (!title || !price) continue;
    seen.add(uid);
    const detailUrl = `http://gundamall.com/shop/shopdetail.html?branduid=${uid}`;
    items.push(
      mallItem({
        idPrefix: "gm",
        uid,
        title,
        price,
        thumb: absUrl("http://gundamall.com", imgM ? imgM[1] : ""),
        url: detailUrl,
        cat: "figure",
        catLabel: "건담몰 · 건담/피규어",
        mallName: "건담몰",
        source: "gundamall",
        badges: badgesFromTitle(title, "")
      })
    );
  }
  cacheSet(ck, items);
  return items;
}

// 브릭위즈(브릭나라): 레고 부품·미니피겨·커스텀. EUC-KR 필수, 3,000원 미만 낱개 부품은 제외.
async function fromBrickwiz(kw) {
  const ck = "brickwiz|" + kw;
  const cached = cacheGet(ck);
  if (cached) return cached;
  const url = `http://www.brickwiz.com/shop/shopbrand.html?search=${encodeURIComponent(kw)}`;
  const html = await fetchText(url, null, 1800, "euc-kr");
  const chunks = html.split('<ul class="info">');
  const items = [];
  const seen = new Set();
  for (let i = 1; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (soldOutSeg(chunk)) continue;
    const uidM = chunk.match(/branduid=(\d+)/);
    if (!uidM) continue;
    const uid = uidM[1];
    if (seen.has(uid)) continue;
    const nameM = chunk.match(/<li class="dsc">([\s\S]*?)<\/li>/i);
    const priceM = chunk.match(/<li class="price">\s*([\d,]+)\s*원/i);
    const imgM = chunk.match(/<img[^>]+src="([^"]+)"/i);
    const title = clean(nameM ? nameM[1] : "");
    const price = num(priceM ? priceM[1] : "");
    if (!title || !price || price < 3000) continue;
    seen.add(uid);
    const detailUrl = `http://www.brickwiz.com/shop/shopdetail.html?branduid=${uid}`;
    items.push(
      mallItem({
        idPrefix: "bw",
        uid,
        title,
        price,
        thumb: absUrl("http://www.brickwiz.com", imgM ? imgM[1] : ""),
        url: detailUrl,
        cat: "lego",
        catLabel: "브릭위즈 · 레고",
        mallName: "브릭위즈",
        source: "brickwiz",
        badges: badgesFromTitle(title, "")
      })
    );
  }
  cacheSet(ck, items);
  return items;
}

// 피규어몰: 핫토이/1·6 스케일 등 고가 피규어. [예약상품]은 '예약' 배지로 분리합니다.
async function fromFiguremall(kw) {
  const ck = "figuremall|" + kw;
  const cached = cacheGet(ck);
  if (cached) return cached;
  const url = `http://figuremall.co.kr/shop/shopbrand.html?search=${encodeURIComponent(kw)}`;
  const html = await fetchText(url, null, 1800, "utf-8");
  const chunks = html.split('<ul class="info">');
  const items = [];
  const seen = new Set();
  for (let i = 1; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (soldOutSeg(chunk)) continue;
    const uidM = chunk.match(/branduid=(\d+)/);
    if (!uidM) continue;
    const uid = uidM[1];
    if (seen.has(uid)) continue;
    const nameM = chunk.match(/<li class="dsc name">([\s\S]*?)<\/li>/i) || chunk.match(/<li class="dsc">([\s\S]*?)<\/li>/i);
    const priceM = chunk.match(/<li class="price">\s*([\d,]+)\s*원/i);
    const imgM = chunk.match(/<img[^>]+src="([^"]+)"/i);
    const title = clean(nameM ? nameM[1] : "");
    const price = num(priceM ? priceM[1] : "");
    if (!title || !price) continue;
    seen.add(uid);
    const reserve = /예약/.test(title) || /class="add"[^>]*>\s*본 제품은 예약상품/i.test(chunk);
    const detailUrl = `http://figuremall.co.kr/shop/shopdetail.html?branduid=${uid}`;
    items.push(
      mallItem({
        idPrefix: "fm",
        uid,
        title,
        price,
        thumb: absUrl("http://figuremall.co.kr", imgM ? imgM[1] : ""),
        url: detailUrl,
        cat: "figure",
        catLabel: "피규어몰 · 피규어",
        mallName: "피규어몰",
        source: "figuremall",
        badges: [reserve ? "예약" : ""].filter(Boolean)
      })
    );
  }
  cacheSet(ck, items);
  return items;
}

// 피규어방: 가장 빠르지만 전 상품이 [해외] 역직구 → 국내 최저가와 오해하지 않도록 '해외' 배지를 항상 붙입니다.
async function fromFigurebang(kw) {
  const ck = "figurebang|" + kw;
  const cached = cacheGet(ck);
  if (cached) return cached;
  const url = `https://www.figurebang.co.kr/mall/list?keyword=${encodeURIComponent(kw)}`;
  const html = await fetchText(url, null, 1800, "utf-8");
  const chunks = html.split(/class="col-xs-6 col-sm-4 col-md-3 col-lg-3 item"/);
  const items = [];
  const seen = new Set();
  for (let i = 1; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (soldOutSeg(chunk)) continue;
    const hrefM = chunk.match(/href="([^"]*\/mall\/view\/goodsNo\/(\d+)[^"]*)"/);
    if (!hrefM) continue;
    const uid = hrefM[2];
    if (seen.has(uid)) continue;
    const titleM = chunk.match(/title="([^"]+)"/) || chunk.match(/class="title[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    const priceM = chunk.match(/class="price-new">\s*([\d,]+)\s*원/i);
    const imgM = chunk.match(/<img[^>]+src="([^"]+)"/i);
    const title = clean(titleM ? titleM[1] : "");
    const price = num(priceM ? priceM[1] : "");
    if (!title || !price) continue;
    seen.add(uid);
    const detailUrl = absUrl("https://www.figurebang.co.kr", hrefM[1]);
    items.push(
      mallItem({
        idPrefix: "fb",
        uid,
        title,
        price,
        thumb: absUrl("https://www.figurebang.co.kr", imgM ? imgM[1] : ""),
        url: detailUrl,
        cat: "figure",
        catLabel: "피규어방 · 해외",
        mallName: "피규어방",
        source: "figurebang",
        badges: ["해외"]
      })
    );
  }
  cacheSet(ck, items);
  return items;
}

// 한 몰에 여러 키워드(작품명 + 캐릭터명·넨도로이드)를 동시에 던져 결과를 합칩니다.
// 레고 탭 오탐 차단(2026-12-08 제보): '보레고'는 리셀샵 이름인데 '레고'가 들어 있어
// 운동화·CD·의류까지 레고 탭에 섞였습니다. 레고 탭 응답은 제목에 진짜 레고 신호가 있을 때만 남깁니다.
const LEGO_FAKE_BRAND_RE = /보레고|오레고|어레고/i;
const NOT_LEGO_ITEM_RE = /나이키|아디다스|조던|뉴발란스|컨버스|호카|아식스|운동화|스니커즈|신발|슬리퍼|샌들|크록스|(?:^|[^가-힣A-Za-z])CD(?:[^가-힣A-Za-z]|$)|음반|핸드\s*사인|사인\s*포토|유니폼|저지|티셔츠|후드|맨투맨|가방|모자|양말|향수|화장품|립밤|다이어리/i;
function isRealLegoItem(title, mallName) {
  const t = String(title || "");
  if (!t) return false;
  if (LEGO_FAKE_BRAND_RE.test(t) || LEGO_FAKE_BRAND_RE.test(String(mallName || ""))) return false;
  if (!/레고|lego/i.test(t.replace(LEGO_FAKE_BRAND_RE, ""))) return false;
  if (NOT_LEGO_ITEM_RE.test(t)) return false;
  return true;
}

async function collectMall(keywords, fn) {
  const list = Array.from(new Set((keywords || []).map((k) => String(k || "").trim()).filter(Boolean)));
  const settled = await Promise.allSettled(list.map((kw) => fn(kw)));
  const out = [];
  const seen = new Set();
  for (const r of settled) {
    if (r.status !== "fulfilled" || !Array.isArray(r.value)) continue;
    for (const it of r.value) {
      if (!it || !it.id || seen.has(it.id)) continue;
      seen.add(it.id);
      out.push(it);
    }
  }
  return out;
}

const FIGURE_INTENT_RE =
  /피규어|프라모델|건프라|건담|넨도로이드|반프레스토|굿스마일|피그마|핫토이|마블|어벤져스|배트맨|디씨|스타워즈|봇치|미쿠|원피스|나루토|주술|귀멸|진격|체인소|최애|블루\s*아카이브|리제로|토미카|다이캐스트|미니카|자동차\s*피규어|조이드|zoids?|ゾイド/i;

// 피규어 소분류 결과가 얇은 작품은 캐릭터명·넨도로이드 키워드로 한 번 더 검색합니다.
const FIGURE_ALIAS = [
  [/봇치|고토\s*히토리|결속밴드/, ["고토 히토리"]],
  [/5등분|오등분|나카노/, ["나카노"]],
  [/최애의\s*아이|최애의아이|호시노/, ["호시노 아이"]],
  [/미쿠|보컬로이드/, ["하츠네 미쿠 넨도로이드"]],
  [/블루\s*아카이브/, ["블루 아카이브 넨도로이드"]],
  [/원신|겐신/, ["원신 넨도로이드"]],
  [/붕괴|스타레일/, ["스타레일 피규어"]],
  [/니케|승리의\s*여신/, ["니케 피규어"]],
  [/리제로|렘/, ["렘 피규어"]],
  [/홀로라이브|호로라이브/, ["홀로라이브 피규어"]],
  [/우마무스메/, ["우마무스메 피규어"]],
  [/진격/, ["진격의 거인 피규어"]],
  [/귀멸/, ["귀멸의 칼날 피규어"]],
  [/주술/, ["주술회전 피규어"]],
  [/원피스/, ["원피스 피규어"]],
  [/체인소/, ["체인소맨 피규어"]],
  [/나루토/, ["나루토 피규어"]],
  [/드래곤볼/, ["드래곤볼 피규어"]],
  [/스파이\s*패밀리|아냐/, ["아냐 피규어"]],
  [/프리렌/, ["프리렌 피규어"]],
  [/하이큐/, ["하이큐 피규어"]],
  [/에반게리온|아스카/, ["에반게리온 피규어"]]
];

function figureKeywords(q, page) {
  const base = String(q || "").replace(/\s+/g, " ").trim();
  const list = [base];
  if (page === 1 && base) {
    const hit = FIGURE_ALIAS.find(([re]) => re.test(base));
    if (hit) {
      for (const alt of hit[1]) {
        if (list.length >= 2) break;
        if (!list.some((x) => x.replace(/\s+/g, "") === alt.replace(/\s+/g, ""))) list.push(alt);
      }
    }
  }
  return list;
}

function isKnockoff(title) {
  const t = String(title || "");
  if (/레핀|가품|비정품|짝퉁|중국\s*레고|중국산\s*레고|레고\s*호환|호환\s*레고|호환\s*블[록럭]|블[록럭]\s*호환|호환\s*미피|미피\s*호환|호환\s*피규어|호환품|카피\s*제품/.test(t)) return true;
  if (/호환|커스텀|자체\s*제작|자체제작/.test(t) && /레고|블[록럭]|미피|피규어|건담|프라모델|프라\b/.test(t)) return true;
  return false;
}

const FANDOM_BLOCK_RE = /BTS|방탄|타이니탄|티니탄|티니핑|하츄핑|산리오|카카오프렌즈|라인프렌즈|뽀로로|핑크퐁|헬로키티|마이멜로디|쿠로미|시나모롤|포차코|잠망루피|벨리곰|춘식이|망그러진곰|최고심|몰랑|브레드이발소/i;
// 만화책 판별 — 제목에 이런 말이 있으면 만화·코믹스·단행본으로 봅니다.
const BOOK_TITLE_RE = /만화|코믹|코믹스|단행본|전권|완결|웹툰|코믹\s*북|라이트\s*노벨|그래픽\s*노블|コミック|漫画|manga|comic|원작|애니메/i;
// 만화 전문몰(중고만화·만화서점) — 제목에 '만화'가 없어도 만화책으로 인정합니다.
const BOOK_COMIC_SOURCES = new Set(["comiczone", "ohayo79", "chbook", "bookland"]);
// 만화책 탭에서 걸러 낼 일반 도서·학습서·전공서(제목 기준).
const BOOK_NOISE_RE = /수험서|문제집|참고서|교과서|자격증|토익|토플|텝스|수능|논술|전공서|대학교재|논문|학위논문|비평|해설서|지도서|교사용/;
const BOOK_INTENT_RE = /만화책|만화\s*책|코믹스|코믹\s*북|만화\s*단행본|단행본|전권|완결판|신장재편판|웹툰|라이트\s*노벨|그래픽\s*노블|コミック|漫画/i;
// 여성 키덜트(가챠·쿠지·인형) 검색어는 캐릭터명 자체가 상품명이라 위 차단 목록에 걸립니다.
// 앱은 모드별로 이미 한 번 더 거르므로(index.html FANDOM_BLOCK_RE), 서버에서는 이 검색만 예외로 둡니다.
const FEM_QUERY_RE = /산리오|치이카와|먼작귀|몬치치|헬로키티|마이멜로디|쿠로미|시나모롤|포차코|폼폼푸린|한교동|젤리캣|실바니안|인형|봉제|가챠|가샤|캡슐|쿠지|이치방|제일복권|키링|마스코트|아크릴\s*스탠드|디즈니|미피|커비|동물의\s*숲/i;

export default async function handler(req, res) {
  harden(res);
  if (!methodAllowed(req, res, ["GET"])) return;

  const q = cleanText(req.query?.q, 80);
  const page = intIn(req.query?.page, 1, 20, 1);
  const cat = oneOf(String(req.query?.cat || ""), ["lego", "pc", "tablet", "tv", "game", "figure", "card", "decor", "gacha", "doll", "book"], "");
  if (!q) return res.status(400).json({ ok: false, error: "missing_query", items: [] });

  // 숫자만 검색(예: 3900)이면 취미와 무관한 생활·자동차 부품을 응답에서 뺍니다.
  const numericOnly = isNumericQuery(q);
  const explicitFigureWord = /피규어|넨도로이드|프라모델|건프라|핫토이|피그마|아트토이/.test(q);
  // 레고 탭에서는 명시적인 피규어 단어가 있을 때만 피규어 전문몰을 호출해 불필요한 요청을 줄입니다.
  // 카드(TCG) 탭은 원피스·포켓몬 카드게임을 취급하는 피규어몰까지 함께 조회해야 상품이 모입니다.
  const wantCardMall = cat === "card" || /포켓몬\s*카드|유희왕|원피스\s*카드|파니니|트레이딩\s*카드|\bTCG\b/i.test(q);
  // 만화책 탭(cat=book)과 '만화책/코믹스/단행본' 검색만 서점·중고만화 전문몰을 부릅니다.
  const wantBookMall = cat === "book" || (!cat && BOOK_INTENT_RE.test(q));
  const wantFigureMall = cat !== "book" && (cat === "figure" || (cat === "lego" ? explicitFigureWord : FIGURE_INTENT_RE.test(q)));
  const wantLegoMall = cat !== "book" && (cat === "lego" || /레고|lego|브릭|brick|미니피규어|미피/i.test(q));
  const keywords = figureKeywords(q, page);
  const legoKeywords = [q];

  const sources = {};
  const results = {};
  const tasks = [];
  const add = (key, factory) => {
    tasks.push(
      factory()
        .then((items) => {
          sources[key] = { ok: true, count: items.length };
          results[key] = items;
        })
        .catch((err) => {
          sources[key] = { ok: false, count: 0, error: publicError(err) };
          results[key] = [];
        })
    );
  };

  add("enuri", async () => {
    // 에누리는 우리 cat(레고·TV·노트북 …)을 URL 로 넘기지 않고 항상 일반 검색을 씁니다.
    // 그래서 cat 이 붙어도 결과가 좁혀지지 않으며, 0건은 상류 응답 실패일 때만 나옵니다.
    const list = enuriQueries(q, cat);
    // 2026-12-12 2차 QA: '42143'처럼 세트번호만 치면 에누리 텍스트검색이 0건이었습니다
    // (카탈로그에는 있는 상품: 레고 테크닉 페라리 데이토나 SP3 42143). 숫자만 있는 검색어는
    // '레고 + 번호'로 한 번 더 물어 모델번호 검색이 빈 화면이 되지 않게 합니다.
    if (/^\d{3,6}$/.test(q) && (cat === "lego" || !cat)) {
      const extra = `레고 ${q}`;
      if (!list.some((x) => x.replace(/\s+/g, "") === extra.replace(/\s+/g, ""))) list.push(extra);
    }
    const settled = await Promise.allSettled(list.map((k) => fromEnuri(k, page)));
    const out = [];
    const seen = new Set();
    for (const r of settled) {
      if (r.status !== "fulfilled" || !Array.isArray(r.value)) continue;
      for (const it of r.value) {
        const key = String(it && it.title || "").replace(/\s+/g, "").toLowerCase().slice(0, 70);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push(it);
      }
    }
    // 모두 실패했으면(타임아웃·차단) 0건을 '정상'으로 감추지 않고 사유를 남깁니다.
    if (!out.length && settled.length && settled.every((r) => r.status === "rejected")) {
      const reason = settled[0].reason;
      throw reason instanceof Error ? reason : new Error(String(reason || "unknown"));
    }
    return out;
  });
  // 신규 전문몰 67곳(레고·피규어·다이캐스트·케이스·키보드·데스크·게임·보드게임·카드·가챠·쿠지·인형·만화) — 의도에 맞는 최대 12곳만 병렬 호출
  add("malls", () =>
    // warm=1(캐시 워머)이면 malls.js 가 Vercel 릴레이를 타는 아임웹 몰을 건너뜁니다(스냅샷은 래퍼가 기존 상품을 합쳐 보존).
    searchMalls({ q, cat, page, warm: req.query?.warm }).then((r) => {
      for (const [k, v] of Object.entries(r.sources || {})) sources[k] = v;
      return r.items;
    })
  );
  if (wantLegoMall) {
    add("brickwiz", () => collectMall(legoKeywords, fromBrickwiz));
  } else {
    sources.brickwiz = { ok: true, skipped: true, count: 0 };
  }
  if (wantFigureMall || wantCardMall) {
    add("figurefarm", () => fromFigureFarm(q));
    add("gundamall", () => collectMall(keywords, fromGundamall));
    add("figuremall", () => collectMall(keywords, fromFiguremall));
    add("figurebang", () => collectMall(keywords, fromFigurebang));
  } else {
    sources.figurefarm = { ok: true, skipped: true, count: 0 };
    sources.gundamall = { ok: true, skipped: true, count: 0 };
    sources.figuremall = { ok: true, skipped: true, count: 0 };
    sources.figurebang = { ok: true, skipped: true, count: 0 };
  }

  await Promise.allSettled(tasks);

  // 카드 탭은 카드 전문몰(TCG)을 앞세우고, 가챠·인형 탭은 쿠지·가챠·인형 전문몰을 앞세웁니다.
  const order =
    cat === "book"
      ? ["malls", "enuri"]
      : cat === "card"
      ? ["malls", "figurefarm", "gundamall", "figuremall", "figurebang", "enuri"]
      : cat === "gacha" || cat === "doll"
      ? ["malls", "enuri", "figurefarm", "gundamall", "figuremall", "figurebang"]
      : wantLegoMall
      ? ["brickwiz", "figurefarm", "gundamall", "figuremall", "figurebang", "malls", "enuri"]
      : ["figurefarm", "gundamall", "figuremall", "figurebang", "malls", "enuri"];
  const pooled = [];
  for (const key of order) {
    const list = results[key];
    if (Array.isArray(list)) for (const x of list) pooled.push(x);
  }

  // 제목 기준 중복 제거 후, 전문몰 상품을 앞에 두어 작품별 피규어가 먼저 보이게 합니다.
  // 가챠·인형 탭에서는 산리오·치이카와 같은 캐릭터명이 정상 상품명이므로 팬덤 차단을 건너뜁니다.
  const fandomBlocked = !(cat === "gacha" || cat === "doll" || cat === "book" || FEM_QUERY_RE.test(q));
  const seen = new Set();
  const items = [];
  const scored = [];
  for (const x of pooled) {
    x.title = cleanProductTitle(x.title);
    if (isTestNoiseName(x.title)) continue;
    const key = String(x.title || "").replace(/\s+/g, "").toLowerCase().slice(0, 70);
    if (!key || seen.has(key) || isKnockoff(x.title) || (fandomBlocked && FANDOM_BLOCK_RE.test(String(x.title || "")))) continue;
    // 품절 상품(제목·배지 표기)과 동음이의어 잡화(골프채·여성 의류)는 에누리·전문몰 구분 없이 버립니다.
    if (SOLD_OUT_TITLE_RE.test(String(x.title || ""))) continue;
    if (homonymBlocked(q, x.title)) continue;
    // 레고 탭: '보레고'·운동화·CD·의류 같은 비(非)레고 상품은 응답에서 아예 뺍니다.
    if (cat === "lego" && !isRealLegoItem(x.title, (Array.isArray(x.malls) && x.malls[0] && x.malls[0].name) || x.release || "")) continue;
    // 숫자만 넣은 검색에서 취미 신호가 없는 상품(연료필터·해빙기·AV 리시버·파자마)은 뺍니다.
    // 2026-12-13: 그 숫자가 제목에 **독립된 숫자**로 있어야 합니다. 예전엔 '5315'가
    // '2602759186 531577'의 일부로 걸려 여성 파자마가 1건 나왔습니다(원피스=원피스(의류) 오탐).
    if (numericOnly) {
      const digits = String(q || "").replace(/[^0-9]/g, "");
      if (digits && !new RegExp("(^|[^0-9])" + digits + "([^0-9]|$)").test(String(x.title || ""))) continue;
      if (!KIDULT_SIGNAL_RE.test(String(x.title || ""))) continue;
    }
    // 캐릭터 낚시(반려동물 스팸)·명품/패션 백참·유아 완구는 탭과 무관하게 응답에서 뺀다.
    if (isKidultNoiseTitle(x.title)) continue;
    if (/품절|sold[\s_-]*out/i.test(String(x.tag || "")) || (x.badges || []).some((b) => /품절|sold[\s_-]*out/i.test(String(b)))) continue;
    if (cat === "book") {
      // 만화책 탭: 일반 도서·피규어가 섞이지 않게 만화·코믹스 신호가 있는 상품만 남깁니다.
      const t = String(x.title || "");
      let score = 0;
      if (BOOK_TITLE_RE.test(t)) score += 3;
      // 중고만화·만화 전문몰(코믹존·오하요79·청혜도서)은 제목에 '만화'가 없어도 만화책입니다.
      if (x.source && BOOK_COMIC_SOURCES.has(x.source)) score += 2;
      if (/(\d+)\s*권|vol\.?\s*\d+|\s\d{1,3}\s*$|시즌\s*\d/i.test(t)) score += 1;
      if (BOOK_NOISE_RE.test(t)) score -= 4;
      if (score <= 0) continue;
      seen.add(key);
      scored.push({ x, score });
      continue;
    }
    seen.add(key);
    items.push(x);
  }
  if (scored.length) {
    // 만화·코믹스·전권 신호가 강한 상품을 앞에 두되, 같은 점수대에서는 판매처를 번갈아 놓아
    // 한 몰(예: 오하요79) 상품이 화면을 독점하지 않게 합니다.
    scored.sort((a, b) => b.score - a.score);
    const groups = [];
    for (const s of scored) {
      const last = groups[groups.length - 1];
      if (last && last.score === s.score) last.list.push(s.x);
      else groups.push({ score: s.score, list: [s.x] });
    }
    for (const g of groups) {
      const buckets = new Map();
      for (const it of g.list) {
        // 에누리 결과는 catLabel에 업종 단어가 없어 앱이 만화책으로 분류하지 못합니다.
        // 브랜드명은 앞에 남기고 '· 만화책'을 붙여 만화책 탭에서 보이게 합니다.
        if (!/만화|코믹|단행본/.test(String(it.catLabel || ""))) {
          it.catLabel = `${String(it.catLabel || "실시간 최저가").split(" · ")[0]} · 만화책`;
          it.cat = "book";
        }
        const k = it.source || "";
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(it);
      }
      const lists = [...buckets.values()];
      let added = true;
      for (let round = 0; added; round++) {
        added = false;
        for (const l of lists) {
          if (round < l.length) {
            items.push(l[round]);
            added = true;
          }
        }
      }
    }
  }

  // 검색어가 있으면 관련성 순서로 한 번 정렬해 둡니다(본품·모델번호 우선, 부속품·다른 업종 후순위).
  // 목록 정렬은 클라이언트가 다시 하지만, API 를 직접 쓰는 화면(딥링크·도감)도 같은 순서를 받습니다.
  if (q && items.length > 1) {
    const rank = items.map((it, i) => ({ it, i, s: relevanceScore(it.title, q) }));
    rank.sort((a, b) => b.s - a.s || a.i - b.i);
    items.length = 0;
    for (const r of rank) items.push(r.it);
  }
  // 모델번호·제품코드로 찾을 때는 그 코드가 제목에 있는 상품만 남깁니다(2026-12-12 QA 버그 6).
  // '42141'에 클리어파일·발매트가 같이 나오거나 'tlm066'에 사다리·케이블 40건이 나오던 문제.
  if (q && items.length && hasCodeToken(q)) {
    const keep = items.filter((it) => hasCodeMatch(it.title, q));
    // 코드가 하나도 안 맞으면 지어낸 결과를 보여 주지 않습니다(0건 + 쿠팡/11번가 찾기).
    items.length = 0;
    for (const it of keep) items.push(it);
  }

  // ── 제휴 수익 누수 0원 차단 (2026-12-08) ─────────────────────────────────────────
  // 카드·상세의 '지금 사러 갈 곳'은 몰 목록에서 배송비 포함 최저가 행입니다. 그래서 여기에 수수료
  // 0원 행(에누리 Redirect.jsp·catalog)이 하나라도 섞이면 그 클릭은 통째로 새어 나갑겁니다.
  // 응답 직전에 한 번 더:
  //   ① 승인 몰 URL을 서버에서 제휴 딥링크로 감싸고(클라이언트 목록 누락에 기대지 않음)
  //   ② 에누리 링크 행은 몰 목록에서 빼고
  //   ③ 같은 가격이면 제휴 링크가 앞에 오게 둡니다(안정 정렬 → 첫 행 = best = 기본 CTA).
  for (const it of items) {
    const cleaned = [];
    for (const m of Array.isArray(it.malls) ? it.malls : []) {
      if (!m || !m.name || !m.url) continue;
      const raw = String(m.url);
      if (isEnuriUrl(raw)) continue; // 수수료 0원 경유 링크는 기본 동선에서 제외
      cleaned.push({ ...m, url: toAffiliateUrl(m.name, raw) });
    }
    cleaned.sort((a, b) => (isAffiliateUrl(b.url) ? 1 : 0) - (isAffiliateUrl(a.url) ? 1 : 0));
    it.malls = cleaned;
    // 판매처 상품 페이지가 있는지 표시 — 클라이언트가 '최저가'·'검색' 문구와 정렬을 정할 때 씁니다.
    it.searchOnly = cleaned.length === 0;
    it.buyable = cleaned.length > 0;
    // 카드 대표 URL도 같은 규칙으로 감쌉니다(전문몰 직결 URL 이 승인 몰이면 제휴 링크로).
    if (it.url) it.url = toAffiliateUrl("", String(it.url));
  }

  // 정가 복구(2026-12-27): orig==now 인 상품에 같은 품번 그룹의 정가를 연결합니다.
  repairOrigFromGroup(items);

  // 2026-12-09 무료 워커 경량화: 몰 가격은 분 단위로만 바뀌므로 검색 엣지 캐시를 150초 → 600초로 늘렸습니다
  // (functions/api/[[path]].js 의 /api/search fresh 값과 맞춰야 합니다).
  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=600");
  const payload = { ok: true, query: q, count: items.length, items, sources };
  // 모든 주요 소스가 실패해서 빈 응답이 된 경우 — '없는 상품'이 아니라 '지금 못 찾았다'입니다.
  // (같은 검색어가 로드마다 3건 → 0건으로 흔들리던 문제 — 2026-12-12 QA 버그 5)
  const failedMain = !items.length && sources.enuri && sources.enuri.ok === false;
  if (failedMain) payload.transient = true;
  if (oneOf(String(req.query?.debug || ""), ["1"], "")) payload.enuriDiag = ENURI_DIAG.get(`${q}|${page}`) || [];
  res.setHeader("x-kd-count", String(items.length));
  // 0건은 "정말 없다"보다 업스트림이 잠깐 빈 응답을 준 경우가 훨씬 많습니다.
  // 이걸 150초~12분 캐시·스냅샷에 넣어 두면 그동안 탭이 계속 0건으로 보이므로(탭 전환 0건),
  // 불완전한 응답으로 표시해 캐시·스냅샷에 저장하지 않고 다음 요청이 곷바로 다시 크롤링합니다.
  if (!items.length) {
    res.setHeader("x-kd-degraded", "1");
    res.setHeader("x-kd-fresh", "0");
    res.setHeader("Cache-Control", "no-store");
  }
  return res.status(200).json(payload);
}
