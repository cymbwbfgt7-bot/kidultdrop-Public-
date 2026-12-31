/* 키덜트드롭 중고→신품 매칭 4단계 가드 + 동일 총액 제휴 우선 정렬 (2027-01-01 Wave 1)
 *
 *  의도적으로 DOM·네트워크에 의존하지 않는 순수 함수만 둡니다.
 *  (브라우저에서는 window.KD_MATCH, 테스트에서는 quickjs 로 그대로 불러 검증)
 *
 *  1단계  품번 완전 일치      — 중고 제목의 모델번호(4~6자리)가 신품 제목에도 독립 경계로 있어야 함
 *  2단계  브랜드+품목 교집합 — 핵심 토큰 교집합 + 제외어 필터(박스만·설명서·스티커·케이스·부품·호환·커스텀·미피 단품·렌즈·티슈·내의 등)
 *  3단계  가격 안전핀        — 0.35 ≤ 신품 총액 ÷ 중고 중앙값 ≤ 1.15
 *  4단계  실재고·검증 제휴   — 유효한 구매 URL(/go 또는 http), 총액>0, offerCount>0, 72시간 이내, 표본 ≥ 3
 */
(function (root) {
  "use strict";

  var STOPWORDS = {
    "레고": 1, "lego": 1, "피규어": 1, "인형": 1, "정품": 1, "미개봉": 1, "새상품": 1, "판매": 1,
    "한정": 1, "특가": 1, "세트": 1, "박스": 1, "상품": 1, "제품": 1, "중고": 1, "급처": 1,
    "가격": 1, "무료배송": 1
  };

  // 제외어: 신품/중고 어느 쪽 제목에 있어도 '같은 상품'으로 보면 안 되는 말.
  //  - 박스만·설명서·스티커·케이스·부품·호환·커스텀·미피 단품·렌즈·티슈·내의(내복) 등
  var EXCLUDE_RE = new RegExp([
    "박스만", "설명서", "스티커", "케이스", "부품", "호환", "커스텀", "미피\\s*단품",
    "렌즈", "티슈", "내의", "내복",
    "벌크", "조립\\s*(?:만|완료|품)", "피규어만", "파손", "정크", "가품", "짝퉁", "레진", "도색\\s*완료",
    "단품만", "키링만", "비품", "리퍼", "리퍼비시", "반품", "전시품", "개봉품", "사용감",
    "아크릴\\s*(?:케이스|진열|장식)", "진열장", "장식장", "보관함", "방진", "거치대",
    "보호\\s*(?:필름|커버|캡)", "포함되지\\s*않", "미포함", "불포함", "별매", "라이트\\s*(?:업|키트)"
  ].join("|"), "i");

  // '본체'와 '타이틀'처럼 같은 브랜드 안에서도 다른 품목을 가르는 종류 말.
  var TYPE_WORDS = ["본체", "타이틀", "게임칩", "카트리지", "컨트롤러", "조이콘", "프로콘", "독", "충전기", "케이블", "어댑터", "펜"];

  var TIE_PRIORITY_RE = new RegExp([
    "쿠팡", "coupang", "g마켓", "지마켓", "gmarket", "옥션", "auction", "11번가", "11st",
    "롯데on", "롯데온", "lotteon", "하이마트", "himart", "현대hmall", "h몰", "hmall",
    "이마트몰", "emart", "롯데홈쇼핑", "우리홈쇼핑", "레노버", "lenovo", "리퍼연구소", "refurlab",
    "앱스토리", "cappstory", "예스24", "yes24", "교보문고", "kbbook", "하프클럽", "halfclub",
    "cj더마켓", "cj\\s*the\\s*market", "cjbrand", "영풍문고", "ypbooks", "ns홈쇼핑", "nsseshop",
    "공영홈쇼핑", "gongyoung", "떠리몰", "thirtymall", "뉴퍼마켓", "newper", "이유몰", "eyoumall",
    "샥즈", "shokz", "스탁엑스", "stockx", "클리오", "clubclio", "네이처리퍼블릭", "naturerep",
    "에스에스지", "ssg", "지에스샵", "gsshop", "보리보리", "boribori"
  ].join("|"), "i");

  function tokenize(title) {
    return String(title || "").split(/[^0-9a-zA-Z가-힣]+/).filter(function (w) {
      return w.length >= 2 && !STOPWORDS[w.toLowerCase()];
    });
  }

  function modelNumbers(title) {
    return (String(title || "").match(/\b\d{4,6}\b/g) || []).filter(function (m) {
      return !/^(?:19|20)\d\d$/.test(m);
    });
  }

  function hasBoundaryNumber(text, num) {
    return new RegExp("(?:^|[^0-9a-zA-Z])" + num + "(?:[^0-9a-zA-Z]|$)").test(String(text || ""));
  }

  function sharedCount(toks, candTitle) {
    var low = String(candTitle || "").toLowerCase();
    var n = 0;
    for (var i = 0; i < toks.length; i++) if (low.indexOf(String(toks[i]).toLowerCase()) >= 0) n++;
    return n;
  }

  /** 1단계 — 품번 완전 일치. 중고 제목에 품번이 없으면 통과(다음 단계로). */
  function stage1(usedTitle, candTitle) {
    var models = modelNumbers(usedTitle);
    if (!models.length) return { ok: true, applied: false };
    if (/레고|lego/i.test(usedTitle) && !/레고|lego/i.test(candTitle)) return { ok: false, reason: "stage1_brand" };
    var hit = models.some(function (m) { return hasBoundaryNumber(candTitle, m); });
    return hit ? { ok: true, applied: true, score: 100 } : { ok: false, reason: "stage1_sku" };
  }

  /** 2단계 — 브랜드+품목 교집합 & 제외어 필터. */
  function stage2(usedTitle, candTitle) {
    var u = String(usedTitle || "");
    var c = String(candTitle || "");
    if (!u || !c) return { ok: false, reason: "stage2_empty" };
    if (EXCLUDE_RE.test(u)) return { ok: false, reason: "stage2_used_excluded" };
    if (EXCLUDE_RE.test(c)) return { ok: false, reason: "stage2_cand_excluded" };
    for (var i = 0; i < TYPE_WORDS.length; i++) {
      var w = TYPE_WORDS[i];
      if (u.indexOf(w) >= 0 && c.indexOf(w) < 0) return { ok: false, reason: "stage2_type:" + w };
    }
    var toks = tokenize(u);
    if (!toks.length) return { ok: false, reason: "stage2_no_token" };
    var shared = sharedCount(toks, c);
    var need = toks.length <= 4 ? toks.length : Math.max(2, Math.ceil(toks.length * 0.7));
    // 품번이 이미 일치하면(1단계 통과) 핵심 토큰 1개만 겹쳐도 같은 상품으로 본다.
    if (modelNumbers(u).some(function (m) { return hasBoundaryNumber(c, m); })) need = Math.min(need, 1);
    if (shared < need) return { ok: false, reason: "stage2_tokens:" + shared + "/" + need };
    return { ok: true, shared: shared };
  }

  /** 3단계 — 가격 안전핀: 0.35 ≤ 신품 총액 ÷ 중고 중앙값 ≤ 1.15 */
  function stage3(usedPrice, newTotal) {
    var up = Number(usedPrice) || 0;
    var nt = Number(newTotal) || 0;
    if (!(nt > 0)) return { ok: false, reason: "stage3_no_price" };
    if (!(up > 0)) return { ok: true, skipped: true };
    var ratio = nt / up;
    if (ratio < 0.35) return { ok: false, reason: "stage3_too_cheap:" + ratio.toFixed(2) };
    if (ratio > 1.15) return { ok: false, reason: "stage3_too_dear:" + ratio.toFixed(2) };
    return { ok: true, ratio: ratio };
  }

  /** 4단계 — 실재고·검증 제휴(/go)·72h·표본 ≥ 3 */
  function stage4(cand, opts) {
    cand = cand || {};
    opts = opts || {};
    var url = String(cand.url || "");
    if (!/^(?:https?:\/\/|\/go\?)/i.test(url)) return { ok: false, reason: "stage4_url" };
    if (!(Number(cand.total) > 0)) return { ok: false, reason: "stage4_stock" };
    if (cand.offerCount != null && Number(cand.offerCount) <= 0) return { ok: false, reason: "stage4_offer_count" };
    var now = Number(opts.now || cand.now || Date.now());
    if (cand.at != null && Number(cand.at) > 0 && now - Number(cand.at) > 72 * 60 * 60 * 1000) {
      return { ok: false, reason: "stage4_stale" };
    }
    if (opts.sample != null && Number(opts.sample) < 3) return { ok: false, reason: "stage4_sample" };
    return { ok: true };
  }

  /** 전체 4단계 — 하나라도 막히면 ok:false */
  function guard(usedTitle, usedPrice, cand, opts) {
    opts = opts || {};
    var s1 = stage1(usedTitle, cand && cand.title);
    if (!s1.ok) return { ok: false, stage: 1, reason: s1.reason };
    var s2 = stage2(usedTitle, cand && cand.title);
    if (!s2.ok) return { ok: false, stage: 2, reason: s2.reason };
    var s3 = stage3(usedPrice, cand && cand.total);
    if (!s3.ok) return { ok: false, stage: 3, reason: s3.reason };
    var s4 = stage4(cand, opts);
    if (!s4.ok) return { ok: false, stage: 4, reason: s4.reason };
    return { ok: true, stage: 4, ratio: s3.ratio, shared: s2.shared };
  }

  /** 중고 화면 1줄 다리 문구 종류 */
  function relation(newTotal, usedMedian) {
    var nt = Number(newTotal) || 0;
    var um = Number(usedMedian) || 0;
    if (!(nt > 0) || !(um > 0)) return "";
    if (nt < um) return "reversal";
    if (nt <= um * 1.15) return "similar";
    return "";
  }

  /** 동일 배송비 포함 총액일 때 실전환 검증 제휴사(linkprice·coupang 등)를 앞에 둔다. 낮을수록 우선. */
  function tieRank(name) {
    return TIE_PRIORITY_RE.test(String(name || "")) ? 0 : 1;
  }

  var api = {
    EXCLUDE_RE: EXCLUDE_RE,
    TIE_PRIORITY_RE: TIE_PRIORITY_RE,
    tokenize: tokenize,
    modelNumbers: modelNumbers,
    stage1: stage1,
    stage2: stage2,
    stage3: stage3,
    stage4: stage4,
    guard: guard,
    relation: relation,
    tieRank: tieRank
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.KD_MATCH = api;
})(typeof window !== "undefined" ? window : this);
