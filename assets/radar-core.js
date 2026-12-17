/* ─────────────────────────────────────────────────────────────────────────────
 * 급매 레이더 — 카테고리 정의 + 같은 물건 묶기 규칙 (2026-12-17)
 *
 * 이 파일은 두 곳에서 같이 씁니다. 규칙을 한 벌만 두어 화면과 서버 판정이 어긋나지 않게 합니다.
 *   · 브라우저: /radar/ 페이지가 <script type="module"> 로 import
 *   · 서버    : api/radar.js (Cloudflare Pages Function) 가 import
 *
 * 판정 요약
 *   1) 품번(4~5자리 세트 번호)이 있는 매물은 같은 품번끼리만 비교하고, 비교 상대가 2건 이상(자기 포함 3건)일 때만 급매로 봅니다.
 *   2) 품번이 없는 굿즈·인형·피규어는 ① 상태(미개봉 / 개봉·일반)가 같고 ② 종류(인형·피규어·카드…)가 다르지 않고
 *      ③ 상품 고유 단어(캐릭터·기종명)가 최소 1개, 핵심 단어가 2개 이상 겹칠 때 같은 물건으로 봅니다.
 *   3) 잡탕 그룹(최고가 ≥ 최저가×3)은 빼고, 중앙값의 0.5~2배를 벗어난 값은 이상치로 빼고 다시 냅니다.
 *      중앙값의 25% 미만 가격은 부품·미끼로 보고 뺍니다.
 * ───────────────────────────────────────────────────────────────────────────── */

/* 탭 목록 — id, 화면 이름, 검색 키워드(대표 + 세부 키워드).
   검색어를 늘리면 같은 물건이 모일 확률이 올라가지만 상류(중고 3사) 호출도 같이 늘어납니다.
   탭마다 3~5개로 두고, '전체' 탭의 실시간 수집은 각 탭의 앞 2개만 씁니다. */
export const CATS = [
  { id: "all", label: "전체", kws: [] },
  { id: "lego", label: "레고", kws: ["레고", "레고 스타워즈", "레고 테크닉", "레고 아이디어", "레고 시티"] },
  { id: "gunpla", label: "건프라", kws: ["건담", "건담 MG", "건담 RG", "건담 HG"] },
  { id: "figure", label: "피규어·애니", kws: ["피규어", "넨도로이드", "세가 피규어", "지브리", "주술회전"] },
  { id: "chiikawa", label: "치이카와", kws: ["치이카와", "먼작귀", "하치와레", "우사기", "모몽가"] },
  { id: "sanrio", label: "산리오", kws: ["산리오", "쿠로미", "마이멜로디", "시나모롤"] },
  { id: "popmart", label: "팝마트", kws: ["팝마트", "라부부", "몰리", "크라이베이비"] },
  { id: "pokemon", label: "포켓몬", kws: ["포켓몬 카드", "포켓몬 피규어", "포켓몬 인형"] },
  { id: "sylvanian", label: "실바니안", kws: ["실바니안", "실바니안 패밀리", "실바니안 하우스", "실바니안 베이비"] },
  { id: "nintendo", label: "닌텐도·게임", kws: ["닌텐도 스위치", "스위치 게임", "마리오", "젤다", "포켓몬 게임"] },
  { id: "deskgear", label: "데스크·기어", kws: ["기계식 키보드", "키캡", "데스크매트", "모니터 암"] }
];

export const CAT_NAME = (() => {
  const m = {};
  CATS.forEach((c) => { m[c.id] = c.label; });
  return m;
})();
export const REAL_CATS = CATS.filter((c) => c.id !== "all");

/* 제목에 이 말이 들어가면 같은 물건 시세 비교 대상이 아닙니다.
   부품·미끼·구하는 글·벌크/정크/파손·이미 팔린 글을 여기서 뺍니다.
   2026-12-17 사용자 지적: 벌크·정크가 완제품 중앙값과 비교돼 -70%대 가짜 급매로 떴습니다. */
export const BAD = [
  "삽니다", "구합니다", "구매합니다", "구해요", "매입", "대여", "렌탈", "프록시", "리페인트",
  "스티커", "해피밀", "공박스", "빈박스", "설명서만", "설명서 없", "인스만", "부품만", "미피만",
  "단품", "교환", "일괄", "문의", "톡주세요", "카톡주세요",
  /* 벌크·정크·파손·소분·랜덤 — 완제품 시세와 비교하면 안 되는 매물 */
  "벌크", "정크", "파손", "하자", "소분", "랜덤", "랜덤박스",
  /* 이미 끝난 거래·가격 없는 글 */
  "판매완료", "거래완료", "예약중", "가격제시", "가격 제시",
  /* 낱개·부분 판매(세트 일부만 파는 글) */
  "미개봉만", "박스만", "피규어만", "본체만",
  /* 키덜트 수집품이 아닌 것(영화 관람권·영상 매체) */
  "관람권", "예매권", "영화예매", "티켓", "DVD", "dvd", "블루레이", "blu-ray", "Blu-ray"
];

/* 브랜드·시리즈·종류를 뜻하는 흔한 말 — 핵심 단어로는 세지만 '고유 단어'로는 세지 않습니다.
   이 단어만 겹치는 두 매물은 서로 다른 물건입니다(예: 포켓몬 카드 리자몽 ↔ 포켓몬 카드 뮤츠). */
export const CATWORD = [
  "레고", "건담", "건프라", "치이카와", "산리오", "팝마트", "포켓몬", "실바니안", "닌텐도", "스타워즈",
  "테크닉", "아이디어", "시티", "패밀리", "굿즈", "마스코트", "프라모델", "피규어", "인형", "누이",
  "카드", "세트", "풀세트", "미니피규어", "미피", "봉제", "쿠션", "키링", "아크릴", "가챠", "캡슐",
  "게임", "영화", "애니", "캐릭터", "컬렉션", "시리즈"
];

/* 종류를 뜻하는 흔한 말은 핵심 단어에서 뺍니다(종류는 itemType 으로 따로 비교). */
export const STOP = [
  "미개봉", "미개", "미사용", "정품", "정식", "새상품", "새제품", "신품", "개봉", "중고", "판매", "팝니다",
  "팔아요", "일괄", "세트", "풀세트", "피규어", "인형", "굿즈", "한정", "국내", "박스", "풀박", "급처",
  "택포", "직거래", "배송", "무료배송", "네고", "가격", "양도", "반다이", "남코", "mg", "hg", "rg", "pg",
  "sd", "bb", "ver", "시리즈", "미니피규어", "미피", "벌크", "올드", "프로모", "promo", "카드", "ar",
  "sr", "ur", "sar", "ex", "holo", "홀로", "상품", "상태", "문의", "연락", "가능", "택배", "반택", "착불",
  "포함", "판매중", "마스코트", "프라모델", "누이", "봉제", "쿠션", "키링", "아크릴", "가챠", "캡슐",
  "개봉품", "민트", "박스있음", "풀박스", "판매합니다", "판매해요", "팔아요", "문의주세요", "연락주세요",
  "인증가능", "당일발송", "무료", "가능"
];

const TYPE = [
  ["doll", ["인형", "누이", "봉제", "마스코트", "쿠션", "담요", "쿠지"]],
  ["figure", ["피규어", "피규", "프라모델", "피겨", "넨도로이드", "피그마"]],
  ["sticker", ["스티커", "와펜", "씰"]],
  ["acrylic", ["아크릴", "클립", "키링", "키홀더", "스트랩", "뱃지", "배지"]],
  ["gacha", ["가챠", "캡슐", "가샤폰"]],
  ["card", ["카드", "슬리브", "탑로더", "포토카드"]],
  ["brick", ["레고", "브릭", "미피"]],
  ["plamo", ["건프라", "건담"]],
  /* 본체(콘솔)·주변기기·게임 칩은 값이 10배 넘게 벌어져 같은 묶음에 두면 가짜 급매가 생깁니다. */
  ["accessory", ["조이콘", "그립", "충전독", "충전기", "거치대", "파우치", "케이스", "필름", "메모리"]],
  ["console", ["본체", "콘솔", "oled", "스위치 라이트", "패키지 본체", "에디션 본체"]],
  ["game", ["스위치", "게임칩", "타이틀", "소프트", "카트리지", "칩"]]
];

/* 미개봉 / 개봉 판정 — 미개봉은 미개봉끼리, 개봉·일반은 일반끼리 중앙값을 냅니다.
   (미개봉 1건과 개봉 1건만 맞대면 -74% 같은 가짜 급매가 생깁니다.) */
const SEALED_RE = /미개봉|미개\b|미사용|새상품|새제품|신품|MISB|봉인|밀봉|미개시|미개방/i;
const OPENED_RE = /개봉|사용감|중고|헌\b|상태\s*[ABＣ]|개봉품/i;

const JOSA = ["를", "을", "이", "가", "의", "에", "도", "만", "과", "와", "로", "은", "는", "들", "랑"];

/* 이름 자체가 조사처럼 끝나는 고유명사 — 어간을 만들면 다른 말이 됩니다. */
const COINED = ["치이카와", "하치와레", "모몽가", "우사기", "시나모롤", "쿠로미", "마이멜로디", "라부부",
  "실바니아", "포켓몬", "산리오", "팝마트", "넨도로이드", "라프라스", "이브이"];

export function soldOutStatus(status) {
  return /판매완료|거래완료|예약중|sold/i.test(String(status || ""));
}

export function median(a) {
  const b = a.slice().sort((x, y) => x - y);
  const m = Math.floor(b.length / 2);
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
}

export function itemType(title) {
  const t = String(title || "").toLowerCase();
  for (const [k, words] of TYPE) {
    for (const w of words) {
      if (t.indexOf(w) >= 0) return k;
    }
  }
  return "";
}

export function conditionOf(title) {
  const t = String(title || "");
  if (SEALED_RE.test(t)) return "sealed";
  if (OPENED_RE.test(t)) return "open";
  return "open"; // 상태 표기가 없으면 일반(개봉) 묶음으로 봅니다.
}

/* 핵심 단어 집합. 품번·가격·종류어는 빼고, 한글 조사가 붙은 말은 어간도 함께 넣습니다. */
export function tokens(title) {
  const out = {};
  const raw = String(title || "").toLowerCase().split(/[^0-9a-z가-힣]+/);
  for (let t of raw) {
    if (!t || t.length < 2) continue;
    if (STOP.indexOf(t) >= 0) continue;
    if (/^[0-9]/.test(t) || /원$/.test(t)) continue; // 품번·가격 표기는 핵심 단어가 아닙니다.
    out[t] = 1;
    /* 조사(를·이·와…)가 붙은 말은 어간도 함께 넣습니다. 단 '치이카와'처럼 이름 자체가 ~와로
       끝나는 고유명사를 잘라 내지 않도록, 브랜드·캐릭터 사전 단어는 그대로 둡니다. */
    if (t.length >= 4 && CATWORD.indexOf(t) < 0 && COINED.indexOf(t) < 0) {
      const last = t.charAt(t.length - 1);
      if (JOSA.indexOf(last) >= 0) {
        const stem = t.slice(0, -1);
        if (stem.length >= 3 && STOP.indexOf(stem) < 0) out[stem] = 1;
      }
    }
  }
  return out;
}

export function extractNums(title) {
  const out = {};
  const re = /(^|[^0-9])(\d{4,5})(?![0-9])/g;
  const s = String(title || "");
  let m;
  while ((m = re.exec(s))) {
    const n = m[2];
    const after = s.slice(m.index + m[0].length, m.index + m[0].length + 3);
    const v = +n;
    if (/^\s*(원|₩|won|개|팩|장|매|번|년|월|일|시|분|%|ml|g|kg|mm|cm)/i.test(after)) continue;
    if (v >= 1990 && v <= 2035) continue; // 연도(2024·2025…) 표기 제외
    out[n] = 1;
  }
  return Object.keys(out);
}

function overlap(a, b) {
  let n = 0;
  for (const k in a) if (b[k]) n++;
  return n;
}

function distinctive(tk) {
  const d = {};
  for (const k in tk) if (CATWORD.indexOf(k) < 0) d[k] = 1;
  return d;
}

/* 한 매물의 판정용 메타 */
export function metaOf(it) {
  const title = String((it && it.title) || "");
  const tk = tokens(title);
  return {
    it,
    tk,
    dt: distinctive(tk),
    nums: extractNums(title),
    ty: itemType(title),
    cond: conditionOf(title),
    p: +(it && it.price) || 0,
    at: +(it && it.at) || 0
  };
}

/* 같은 물건인가?
   mode='cat'    : 카테고리 탭·전체 탭 — 종류가 다르면 제외, 고유 단어가 겹치고 핵심 단어 2개 이상.
   mode='custom' : 사용자가 직접 입력한 검색어 — 이미 특정 상품을 지정했으므로 조금 더 넓게 봅니다.
   ctx.specific(k): 카테고리 안에서 흔하지 않은 고유 단어인지(문서 빈도 기준) — '치이카와 · 인형'처럼
                   어디에나 붙는 말만 겹치는 다른 물건을 막습니다. */
export function sameGroup(a, b, mode, ctx) {
  if (a.cond !== b.cond) return false;
  const custom = mode === "custom";
  if (a.nums.length && b.nums.length) {
    if (a.nums.length > 1 || b.nums.length > 1) return false; // 여러 세트 묶음·부품 매물
    return a.nums[0] === b.nums[0];
  }
  if (a.nums.length || b.nums.length) return false; // 한쪽만 품번이면 비교 불가
  const bothKnown = !!(a.ty && b.ty);
  if (bothKnown && a.ty !== b.ty) return false;      // 인형 vs 스티커처럼 종류가 다르면 비교 불가
  const ov = overlap(a.tk, b.tk);
  const shared = [];
  for (const k in a.dt) if (b.dt[k]) shared.push(k);
  const spec = (ctx && ctx.specific) || null;
  if (custom) {
    /* 사용자가 이미 그 상품·캐릭터를 지정해 검색했으므로, 같은 종류면 핵심 단어 1개만 겹쳐도
       같은 물건군으로 보고 중앙값을 냅니다(값이 크게 벌어진 상대는 아래 가드에서 걸러집니다). */
    if (bothKnown) return ov >= 1;
    return shared.length > 0 || ov >= 3;
  }
  if (!shared.length) return false;                   // 캐릭터·기종명 같은 고유 단어가 하나는 겹쳐야 합니다.
  const needOv = bothKnown ? 2 : 3;                   // 한쪽 종류를 모르면 근거를 더 요구합니다.
  if (ov < needOv) return false;
  if (!spec || shared.some(spec)) return true;        // 흔한 말만 겹치는 묶음은 제외
  return ov >= needOv + 1;
}

function groupLabel(m, peers) {
  if (m.nums.length === 1) return "#" + m.nums[0];
  const cnt = {};
  peers.forEach((p) => {
    for (const k in p.tk) if (m.tk[k]) cnt[k] = (cnt[k] || 0) + 1;
  });
  const list = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x] || y.length - x.length);
  const dv = list.filter((x) => CATWORD.indexOf(x) < 0);
  const pool = dv.length ? dv : list;
  /* '앉은누이'와 어간 '앉은누'처럼 한 단어의 조각이 같이 잡히면 긴 쪽만 남깁니다. */
  const pick = [];
  for (const t of pool) {
    if (pick.some((p) => p.indexOf(t) === 0)) continue;
    pick.push(t);
    if (pick.length === 2) break;
  }
  return pick.join(" ");
}

export const CUT_MIN = 15;   // 같은 물건 중앙값보다 이만큼(%) 싸야 급매
export const MIN_PEERS = 2;  // 비교 상대 최소 2건 (자기 포함 3건)

/* 매물 목록 → 급매 후보 목록 */
export function dealsOf(items, opts) {
  const o = opts || {};
  const mode = o.mode === "custom" ? "custom" : "cat";
  const custom = mode === "custom";
  const minPeers = Math.max(MIN_PEERS, o.minPeers || MIN_PEERS);
  const pool = (items || []).filter((x) => x && x.price >= 3000);
  const meta = pool.map(metaOf);
  /* 카테고리 안 문서 빈도 — 어느 제목에나 붙는 고유 단어(예: '우사기', '스위치')만으로는
     같은 물건이라고 보지 않기 위한 기준입니다. 표본이 작으면(<12건) 이 제한을 풀어 둡니다. */
  const df = Object.create(null);
  for (const m of meta) for (const k in m.dt) df[k] = (df[k] || 0) + 1;
  const total = meta.length;
  const specCap = Math.max(3, Math.round(total * 0.3));
  const ctx = { specific: (k) => (total < 12 ? true : (df[k] || 0) <= specCap) };
  const out = [];
  for (let i = 0; i < meta.length; i++) {
    const m = meta[i];
    if (m.p < 3000) continue;
    const peers = [];
    for (let j = 0; j < meta.length; j++) {
      if (j === i) continue;
      const q = meta[j];
      if (q.p < 3000) continue;
      if (sameGroup(m, q, mode, ctx)) peers.push(q);
    }
    if (peers.length < minPeers) continue;
    /* 비교 상대가 크게 벌어진 잡탕일 때, 중앙값에서 3배 넘게 떨어진 한두 건 때문에 묶음 전체가
       버려지지 않도록 중앙값 근처 상대만 남깁니다(나머지 가드는 그대로). */
    let peerSet = peers;
    if (peers.length >= 3) {
      const pm = median(peers.map((x) => x.p));
      const near = peers.filter((x) => x.p >= pm * 0.35 && x.p <= pm * 3);
      if (near.length >= minPeers) peerSet = near;
    }
    const ps = peerSet.map((x) => x.p);
    const lo = Math.min.apply(null, ps);
    const hi = Math.max.apply(null, ps);
    /* 직접 검색은 사용자가 그 상품·캐릭터를 지정한 좁은 모집단이라, 값이 벌어졌다는 이유로
       전부 버리지 않습니다(중앙값 근처 상대만 이미 남겨 두었습니다). 카테고리 탭은 그대로 잡탕을 뺍니다. */
    if (!custom && hi >= lo * 3) continue;
    const med0 = median(ps);
    const kept = ps.filter((v) => v >= med0 * 0.5 && v <= med0 * 2);
    if (kept.length < minPeers) continue;
    const med = median(kept);
    if (!med) continue;
    if (m.p < med * 0.25) continue; // 부품·미끼
    const cut = Math.round((1 - m.p / med) * 100);
    if (cut < CUT_MIN) continue;
    out.push({
      i: String(m.it.id || ""),
      t: String(m.it.title || ""),
      p: m.p,
      pl: String(m.it.platform || ""),
      u: String(m.it.url || ""),
      th: String(m.it.thumb || m.it.image || ""),
      c: cut,
      m: med,
      n: kept.length,
      g: groupLabel(m, peers),
      k: m.nums.length === 1 ? 1 : 0,
      cd: m.cond === "sealed" ? "s" : "o",
      a: m.at || 0,
      cat: o.cat || ""
    });
  }
  out.sort((x, y) => y.c - x.c);
  return out;
}

/* 카테고리별 결과를 고르게 섞습니다(전체 탭에서 레고가 상위를 독식하지 않게). */
export function mixDeals(perCat, total, perCatMax) {
  const cap = perCatMax || 4;
  const lists = [];
  perCat.forEach((g) => {
    if (!g || !g.deals || !g.deals.length) return;
    lists.push(g.deals.slice(0, cap));
  });
  const out = [];
  let round = 0;
  while (out.length < (total || 18)) {
    let added = 0;
    for (let c = 0; c < lists.length && out.length < (total || 18); c++) {
      const d = lists[c][round];
      if (d) { out.push(d); added++; }
    }
    if (!added) break;
    round++;
  }
  return out;
}

/* 등록 시각 표기 — 서버가 at(epoch ms)을 줄 때만 씁니다. */
export function agoLabel(at, now) {
  const t = +at || 0;
  if (!t) return "";
  const diff = Math.max(0, (now || Date.now()) - t);
  const min = Math.floor(diff / 60000);
  if (min < 1) return "방금";
  if (min < 60) return min + "분 전";
  const hr = Math.floor(min / 60);
  if (hr < 24) return hr + "시간 전";
  const day = Math.floor(hr / 24);
  if (day < 7) return day + "일 전";
  return new Date(t).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" });
}

/* 부적합 매물 거르기 — 서버(/api/radar)와 브라우저(실시간 수집)가 같은 규칙을 씁니다. */
export function isBadTitle(title) {
  const t = String(title || "");
  return BAD.some((b) => t.indexOf(b) >= 0);
}

export function relevant(title, q) {
  const t = String(title || "").toLowerCase().replace(/\s+/g, "");
  const qq = String(q || "").toLowerCase().replace(/\s+/g, "");
  if (!qq) return true;
  if (t.indexOf(qq) >= 0) return true;
  const toks = String(q).toLowerCase().split(/\s+/).filter((x) => x.length >= 2);
  if (!toks.length) return true;
  return toks.every((k) => t.indexOf(k) >= 0);
}

/* /api/used 응답 → 레이더에 넣을 매물 목록(중복 제거·부적합 제거) */
export function cleanItems(items, q) {
  const seen = {};
  const out = [];
  (items || []).forEach((it) => {
    if (!it || !it.title) return;
    const p = +it.price || 0;
    if (p < 3000) return;
    if (isBadTitle(it.title)) return;
    if (soldOutStatus(it.status)) return;
    if (q && !relevant(it.title, q)) return;
    const key = (it.platform || "") + "|" + (it.id || it.url || it.title);
    if (seen[key]) return;
    seen[key] = 1;
    out.push(it);
  });
  return out;
}
