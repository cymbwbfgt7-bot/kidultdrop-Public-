// 알리익스프레스 해외 직구 '참고가' 상품을 돌려줍니다.
//
// 왜 이렇게 만들었나
// - 알리 어필리에이트(추적 ID kidultdrop, aff_short_key=_c2zaIRGd, 수수료 7%) 링크는 이미 붙어 있지만
//   사이트에 알리 상품 자체가 없어서 수익 기회가 0이었습니다.
// - 알리 공개 검색(ko.aliexpress.com/w/wholesale-*.html)은 쿠키 aep_usuc_f=site=kor&c_tp=KRW&region=KR
//   를 주면 itemList JSON(한국어 제목·KRW 가격·판매량·별점)을 그대로 돌려줍니다.
//   다만 연속 요청을 몇 번 넘기면 x5sec 'punish' 차단 페이지가 떠서(2026-12-06 실측 8회 뒤 차단)
//   실시간 조회에만 의존하면 안 되므로, 미리 받아 둔 스냅샷(api/ali-data.js)을 먼저 쓰고
//   스냅샷에 없는 상품만 실시간 조회합니다.
// - 레고·피규어 호환/비정품(조립 블록, MOC, 넨도로이드 카피 등)은 _ali.js 필터에서 전부 제외합니다.
import { toAliExpressUrl } from "./_affiliate.js";
import { parseAliSearchHtml, filterAliItems, dedupeAliItems, isAliBlocked, aliQueryFromTitle, aliCategoryFor, ALI_CAT_QUERY } from "./_ali.js";
import { ALI_SNAPSHOT } from "./ali-data.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const ALI_COOKIE =
  "aep_usuc_f=site=kor&c_tp=KRW&region=KR&b_locale=ko_KR; intl_locale=ko_KR";

function squash(s) {
  return String(s || "").toLowerCase().replace(/[^0-9a-z가-힣]+/g, "");
}

function withUrl(item, match) {
  const url = toAliExpressUrl(`https://ko.aliexpress.com/item/${item.id}.html`);
  return { ...item, url, source: "aliexpress", match };
}

// 스냅샷에서 상품명 토큰이 겹치는 항목 (같은 상품/같은 모델)
export function fromSnapshotByTitle(query, limit) {
  const q = squash(query);
  if (!q) return [];
  const tokens = String(query || "")
    .toLowerCase()
    .split(/[^0-9a-z가-힣]+/)
    .filter((t) => t.length >= 2 || /^\d{3,}$/.test(t));
  const scored = [];
  for (const item of ALI_SNAPSHOT) {
    const t = squash(item.title);
    let hit = 0;
    for (const tok of tokens) if (t.includes(squash(tok))) hit++;
    if (!hit) continue;
    if (tokens.length > 1 && hit / tokens.length < 0.5) continue;
    scored.push({ item, hit });
  }
  scored.sort((a, b) => b.hit - a.hit || a.item.price - b.item.price);
  return dedupeAliItems(scored.map((s) => s.item), limit);
}

// 스냅샷의 카테고리 키워드 묶음
export function fromSnapshotByKeyword(keyword, limit) {
  const kw = squash(keyword);
  if (!kw) return [];
  const pool = ALI_SNAPSHOT.filter((item) => squash(item.kw || "") === kw);
  // '같은 카테고리 인기'는 판매량·평점이 검증된 상품 위주로 고른 뒤 가격순으로 보여 줍니다.
  const ranked = pool.slice().sort((a, b) => (b.sales || 0) - (a.sales || 0) || (b.rating || 0) - (a.rating || 0));
  const top = ranked.slice(0, Math.max(limit * 4, 12));
  top.sort((a, b) => a.price - b.price);
  return dedupeAliItems(top, limit);
}

async function fetchAliLive(keyword, timeoutMs = 5000) {
  const q = String(keyword || "").trim();
  if (!q) return [];
  const slug = q.split(/\s+/).map((t) => encodeURIComponent(t)).join("-");
  const url = `https://ko.aliexpress.com/w/wholesale-${slug}.html`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": UA,
        "Accept-Language": "ko-KR,ko;q=0.9",
        Cookie: ALI_COOKIE
      },
      signal: ctrl.signal
    });
    if (!res.ok) return [];
    const html = await res.text();
    const raw = parseAliSearchHtml(html);
    if (!raw.length) return []; // x5sec 차단 페이지 등
    return filterAliItems(raw, q, 6);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const title = String((req.query && req.query.q) || "").trim().slice(0, 160);
  const cat = String((req.query && req.query.cat) || "").trim();
  const limit = Math.max(1, Math.min(Number((req.query && req.query.limit) || 3) || 3, 6));
  if (!title) return res.status(400).json({ ok: false, error: "missing_query", items: [] });

  // 레고·피규어 호환/비정품 상품명은 알리에서도 찾지 않습니다(사이트 정책).
  if (isAliBlocked(title)) {
    res.setHeader("Cache-Control", "public, s-maxage=3600");
    return res.status(200).json({
      ok: true, query: title, keyword: "", category: "", match: "blocked",
      itemKind: "overseas", items: [], fetchedAt: new Date().toISOString()
    });
  }

  const category = aliCategoryFor(title, cat);
  const keyword = ALI_CAT_QUERY[category] || aliQueryFromTitle(title);

  let items = fromSnapshotByTitle(title, limit);
  let match = "product";
  if (!items.length && category) {
    items = fromSnapshotByKeyword(keyword, limit);
    match = "category";
  }
  if (!items.length) {
    const live = await fetchAliLive(keyword, 5000);
    items = live;
    match = "search";
  }

  const out = items.map((it) => withUrl(it, match));
  // 알리 상품은 상품가만(국제배송·관세 별도)이라 국내 몰 총액 비교에는 넣지 않습니다.
  res.setHeader(
    "Cache-Control",
    match === "search"
      ? "public, s-maxage=1800, stale-while-revalidate=3600"
      : "public, s-maxage=3600, stale-while-revalidate=86400"
  );
  return res.status(200).json({
    ok: true,
    query: title,
    keyword,
    category: category || "",
    match,
    itemKind: "overseas",
    items: out,
    fetchedAt: new Date().toISOString()
  });
}
