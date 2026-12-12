/* 공유 미리보기(og) 계산 — Cloudflare Pages Function(_middleware.js)과 로컬 프리뷰 서버가
   같은 규칙을 씁니다. 색인(data/og-index.json)에 없는 상품만 라이브 /api/search 로 한 번 더 찾습니다.
   사진은 상품·일정의 실제 원본(썸네일)만 쓰고, 가격·로고를 박은 합성 이미지는 만들지 않습니다. */

export const OG_FALLBACK_IMAGE = "img/og-default.png";

export function normKey(s) {
  return String(s == null ? "" : s).replace(/\s+/g, "").toLowerCase();
}

export function money(n) {
  const v = Math.round(Number(n) || 0);
  if (!v) return "";
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "원";
}

function clip(s, n) {
  const t = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  if (t.length <= n) return t;
  return t.slice(0, n - 1).replace(/[·,\s]+$/, "") + "…";
}

function join(parts, sep) {
  return parts.map((p) => String(p == null ? "" : p).trim()).filter(Boolean).join(sep || " · ");
}

export function calDateLabel(d) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(String(d || ""));
  if (!m) return String(d || "발매일");
  const mm = Number(m[2]);
  const dd = m[3] ? Number(m[3]) : 0;
  return dd ? `${mm}월 ${dd}일` : `${m[1]}년 ${mm}월`;
}

const PLATFORM_FULL = { daangn: "당근마켓", joongna: "중고나라", bunjang: "번개장터" };

function productMeta(rec) {
  const title = clip(rec.t || "키덜트드롭 최저가", 60);
  const price = money(rec.p);
  // 카톡 링크 카드 안에 한 줄로만 들어가도록 문구는 짧게 "지금 최저가 00원 · 온라인·중고 3사 비교"
  const desc = clip(price ? `지금 최저가 ${price} · 온라인·중고 3사 비교` : join([rec.c, "온라인·중고 3사 비교"]), 60);
  return { title, description: desc || "레고·피규어·카드 최저가를 온라인·중고 3사에서 한 번에 비교합니다.", image: rec.img || "" };
}

function storeMeta(rec) {
  const title = clip(join([rec.n, rec.z]), 60) || "키덜트 오프라인 성지";
  const hours = String(rec.h || "").split(" · ")[0];
  const more = String(rec.h || "").indexOf(" · ") >= 0 ? " 외" : "";
  const desc = clip(join([rec.a, hours ? "영업 " + hours + more : "", "오프라인 성지 지도"]), 60);
  return { title, description: desc, image: "" };
}

function calMeta(rec) {
  const title = clip(join([calDateLabel(rec.d) + " 발매", rec.t]), 60);
  const desc = clip(join([rec.note, rec.where, "신제품 발매 캘린더"]), 60);
  return { title, description: desc, image: rec.img || "" };
}

function usedMeta(rec) {
  const price = money(rec.p);
  const title = clip(join([rec.t, price]), 60);
  const desc = clip(join([PLATFORM_FULL[rec.pl] || "중고", price ? `지금 ${price}` : "", "당근·중고나라·번개장터 3사 시세 비교", "키덜트드롭"]), 60);
  return { title, description: desc, image: rec.img || "" };
}

function absolutize(u, origin) {
  const s = String(u || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  return String(origin || "").replace(/\/+$/, "") + "/" + s.replace(/^\/+/, "");
}

/* 상품 사진 URL 이 실제로 살아 있는지 확인합니다.
   에누리 같은 외부 사진 서버에는 지워진 상품 사진(404)이 섮여 있어, 그대로 og:image 로 쓰면
   카톡에 회색 빈 박스가 뜹니다. 확실히 404·410 일 때만 브랜드 기본 이미지로 바꿈니다. */
const IMG_STATUS = new Map();
export async function imageAlive(url, timeoutMs = 1200) {
  const u = String(url || "");
  if (!/^https?:\/\//i.test(u)) return true;
  if (IMG_STATUS.has(u)) return IMG_STATUS.get(u);
  let alive = true;
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  let timer = null;
  try {
    if (ctrl) timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(u, { method: "HEAD", signal: ctrl ? ctrl.signal : undefined });
    alive = !(res.status === 404 || res.status === 410);
  } catch {
    alive = true; // 확인 실패는 '살아 있다'로 봐서 멀이 있는 사진을 버리지 않습니다.
  } finally {
    if (timer) clearTimeout(timer);
  }
  IMG_STATUS.set(u, alive);
  return alive;
}

/**
 * 공유 링크의 쿼리 → 미리보기 메타.
 * @param {URLSearchParams|Object} params
 * @param {object} index  data/og-index.json
 * @param {{origin:string, liveSearch?:function(string):Promise<Array>}} opts
 */
export async function resolveShareMeta(params, index, opts) {
  const get = (k) => {
    if (!params) return "";
    if (typeof params.get === "function") return String(params.get(k) || "").trim();
    return String(params[k] || "").trim();
  };
  const origin = (opts && opts.origin) || "";
  const idx = index || {};
  const q = get("q");
  const used = get("used");
  const store = get("store");
  const cal = get("cal");

  let kind = "";
  let rec = null;

  if (used) {
    kind = "used";
    rec = (idx.used || {})[used] || null;
    if (!rec && opts && typeof opts.liveUsed === "function") {
      const kw = get("kw");
      if (kw) {
        const list = await opts.liveUsed(kw);
        for (const x of list || []) {
          if (String(x && x.id) === used) { rec = { t: x.title, p: x.price, img: x.thumb, pl: x.platform }; break; }
        }
      }
    }
  } else if (store) {
    kind = "store";
    rec = (idx.stores || {})[store] || null;
  } else if (cal) {
    kind = "cal";
    rec = (idx.cal || {})[normKey(cal)] || null;
  } else if (q) {
    kind = "product";
    rec = (idx.products || {})[q] || null;
    if (!rec) {
      const byTitle = normKey(q);
      const products = idx.products || {};
      for (const k of Object.keys(products)) {
        if (normKey(products[k].t) === byTitle) { rec = products[k]; break; }
      }
    }
    if (!rec && opts && typeof opts.liveSearch === "function") {
      const list = await opts.liveSearch(q);
      const nq = normKey(q);
      const pick =
        (list || []).find((x) => normKey(x && x.title) === nq) ||
        (list || []).find((x) => String((x && x.code) || "") === q) ||
        (list || [])[0] ||
        null;
      if (pick) {
        // 제목·가격은 고른 상품 그래로. 사진이 죽은 경우(에누리 404 등)에만 같은 상품의 다른 판매처 사진을 쑴니다.
        let img = pick.thumbUrl || pick.img || "";
        const code = String(pick.code || "");
        const pn = normKey(pick.title);
        const first = absolutize(img, origin);
        if ((!first || !(await imageAlive(first, 900)))) {
          const same = (x) => x && x !== pick && ((code && String(x.code || "") === code) || normKey(x.title) === pn);
          // 1) 같은 검색결과 안의 같은 상품(다른 판매처)
          for (const c of (list || []).filter(same).slice(0, 3)) {
            const u = absolutize(c.thumbUrl || c.img || "", origin);
            if (u && (await imageAlive(u, 900))) { img = c.thumbUrl || c.img || ""; break; }
          }
          // 2) 그래도 없으면 제목 속 모델번호(괄호 안, 예: "(75453)")로 한 번만 더 찾아 사진만 가져옵니다.
          //    제목·가격은 절대 바꾸지 않아 다른 상품 사진이 섞이는 일을 막습니다.
          if (!img || img === (pick.thumbUrl || pick.img || "")) {
            const tok = (String(pick.title || "").match(/\(([0-9A-Za-z][0-9A-Za-z\-]{2,})\)/) || [])[1] || "";
            const brand = (String(pick.title || "").match(/^[^\s]{1,12}/) || [""])[0];
            if (tok) {
              const alt = await opts.liveSearch((brand + " " + tok).trim());
              for (const c of (alt || []).slice(0, 6)) {
                if (String((c && c.title) || "").indexOf("(" + tok + ")") < 0) continue;
                const u = absolutize((c && (c.thumbUrl || c.img)) || "", origin);
                if (u && (await imageAlive(u, 900))) { img = c.thumbUrl || c.img || ""; break; }
              }
            }
          }
        }
        rec = { t: pick.title, p: pick.now, img: img, d: pick.summary, c: pick.catLabel };
      }
    }
  }

  if (!rec) {
    return {
      kind: "",
      title: "키덜트드롭 · 레고 · 피규어 · 카드 최저가",
      description: "키덜트드롭 — 레고·피규어·카드 최저가를 중고 3사(당근·중고나라·번개장터)와 배송비 포함 총액으로 비교하고, 전국 성지 지도까지.",
      image: absolutize(OG_FALLBACK_IMAGE, origin),
      imageAlt: "키덜트드롭",
      price: 0
    };
  }

  const meta = kind === "store" ? storeMeta(rec) : kind === "cal" ? calMeta(rec) : kind === "used" ? usedMeta(rec) : productMeta(rec);
  let image = absolutize(meta.image || OG_FALLBACK_IMAGE, origin);
  if (meta.image && !(await imageAlive(image))) image = absolutize(OG_FALLBACK_IMAGE, origin);
  return {
    kind,
    title: meta.title,
    description: meta.description,
    image,
    imageAlt: meta.title,
    price: Number(rec.p) || 0
  };
}

/* ── <head> 안의 메타 태그를 공유 대상에 맞게 바꿔 끼웁니다 ── */
function htmlEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function setMeta(html, attr, key, value) {
  const esc = htmlEsc(value);
  const re = new RegExp(`<meta\\s+${attr}="${key}"[^>]*>`, "i");
  const tag = `<meta ${attr}="${key}" content="${esc}" />`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace(/<\/head>/i, tag + "\n</head>");
}

export function rewriteHead(html, meta, url) {
  const pageUrl = String(url || "");
  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${htmlEsc(meta.title)}</title>`);
  out = setMeta(out, "name", "description", meta.description);
  out = out.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${htmlEsc(pageUrl)}" />`);
  out = setMeta(out, "property", "og:type", meta.kind === "product" ? "product" : "website");
  out = setMeta(out, "property", "og:site_name", "키덜트드롭");
  out = setMeta(out, "property", "og:title", meta.title);
  out = setMeta(out, "property", "og:description", meta.description);
  out = setMeta(out, "property", "og:url", pageUrl);
  out = setMeta(out, "property", "og:locale", "ko_KR");
  out = setMeta(out, "property", "og:image", meta.image);
  out = setMeta(out, "property", "og:image:alt", meta.imageAlt || meta.title);
  out = setMeta(out, "name", "twitter:card", "summary_large_image");
  out = setMeta(out, "name", "twitter:title", meta.title);
  out = setMeta(out, "name", "twitter:description", meta.description);
  out = setMeta(out, "name", "twitter:image", meta.image);
  if (meta.price > 0) {
    out = setMeta(out, "property", "product:price:amount", String(meta.price));
    out = setMeta(out, "property", "product:price:currency", "KRW");
  }
  return out;
}

/** 공유 파라미터가 하나라도 있으면 문서를 다시 써야 합니다. */
export function hasShareParams(params) {
  if (!params) return false;
  const get = (k) => (typeof params.get === "function" ? params.get(k) : params[k]);
  return Boolean(get("q") || get("used") || get("store") || get("cal"));
}
