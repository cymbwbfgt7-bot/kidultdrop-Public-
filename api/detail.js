import { toAffiliateUrl, merchantSlugForName, toCoupangUrl, toAliExpressUrl } from "./_affiliate.js";
import { harden, methodAllowed, publicError } from "./_security.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// 에누리 bridgePageLink 는 쇼핑몰 이동 페이지(HTML)를 돌려주고, 실제 목적지는
// location.href = "..." 로 들어 있다. 승인된 링크프라이스 머천트라면 그 목적지 상품
// URL을 꺼내 링크프라이스 딥링크로 감싼다. 실패하면 에누리 링크를 그대로 둔다.
async function resolveBridgeTarget(bridgeUrl, timeoutMs = 1500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(bridgeUrl, {
      headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9" },
      signal: ctrl.signal
    });
    if (!resp.ok) return "";
    const html = await resp.text();
    const m = html.match(/location\.(?:href|replace)\s*[=(]\s*["']([^"']+)["']/i);
    if (!m) return "";
    return m[1].replace(/&amp;/g, "&").trim();
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

const TRACKING_PARAMS = [
  "ckwhere",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "entryPoint",
  "dp_infw_cd",
  "ch_no",
  "ch_dtl_no",
  "appPopYn",
  "lcd",
  "sub-id",
  "service-code"
];

function stripTracking(u) {
  TRACKING_PARAMS.forEach((k) => u.searchParams.delete(k));
  return u.toString();
}

// 목적지 URL을 "쇼핑몰의 실제 상품 URL"로 정리한다. 정리할 수 없으면 "".
function toMerchantProductUrl(target) {
  let u;
  try {
    u = new URL(target);
  } catch {
    return "";
  }
  const host = u.hostname.toLowerCase();

  // G마켓/옥션 게이트 → 상품번호로 상품 상세 URL 복원
  if (host === "link.gmarket.co.kr" && u.pathname.includes("/gate/pcs")) {
    const itemNo = u.searchParams.get("item-no");
    return itemNo ? `https://item.gmarket.co.kr/Item?goodscode=${itemNo}` : "";
  }
  if (host === "link.auction.co.kr" && u.pathname.includes("/gate/pcs")) {
    const itemNo = u.searchParams.get("item-no");
    return itemNo ? `https://itempage3.auction.co.kr/DetailView.aspx?itemno=${itemNo}` : "";
  }
  // 하이마트 등 ipfront 게이트 → url 파라미터의 실제 목적지
  if (u.pathname.includes("ipfront.jsp")) {
    const inner = u.searchParams.get("url");
    return inner ? toMerchantProductUrl(inner) : "";
  }
  // 그 밖의 제휴 게이트/추적 도메인은 그대로 두는 편이 안전하다
  if (host.startsWith("link.") || /anrdoezrs|tkqlhce|kqzyfj|evyy\.net/.test(host)) return "";

  return stripTracking(u);
}

function median(nums) {
  const a = nums.filter(n => n > 0).sort((x, y) => x - y);
  if (!a.length) return 0;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
}

export default async function handler(req, res) {
  harden(res);
  if (!methodAllowed(req, res, ["GET"])) return;

  const sku = String(req.query?.sku || "").replace(/[^0-9]/g, "").slice(0, 12);
  if (!sku) return res.status(400).json({ ok: false, error: "missing_sku", malls: [] });

  try {
    const target = `https://price.enuri.com/catalog/${sku}`;
    // 예전에는 이 요청에 타임아웃이 없어, 에누리가 늦으면 워커 상한(수십 초)까지 매달렸습니다.
    // 카탈로그는 보통 0.3~1초에 오므로 3.2초에서 끊고 503 으로 정직하게 내려보냅니다.
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3200);
    let resp;
    try {
      resp = await fetch(target, {
        headers: {
          "User-Agent": UA,
          "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8"
        },
        signal: ctrl.signal
      });
    } catch (err) {
      return res.status(503).json({ ok: false, error: "upstream_timeout", malls: [] });
    } finally {
      clearTimeout(timer);
    }
    if (!resp.ok) {
      // Cloudflare Pages Functions 는 502 응답을 자체 오류 페이지로 바꿔 버려서, 의미가 같은 503 으로 내려보냅니다.
      return res.status(503).json({ ok: false, error: `upstream_${resp.status}`, malls: [] });
    }
    const html = await resp.text();

    let description = "";
    const ldMatch = html.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i);
    if (ldMatch) {
      try {
        const ld = JSON.parse(ldMatch[1]);
        if (ld.description) description = String(ld.description);
      } catch {}
    }

    const mallsMap = new Map();

    // Extract only real direct product post links (bridgePageLink -> exact seller product page)
    const normalized = html.replace(/\\"/g, '"').replace(/\\u0026/g, "&");
    const offerRe = /"shopName":"([^"]+)","deliveryText":"([^"]*)","plno":"([^"]*)","price":(\d+)[\s\S]{0,1000}?"bridgePageLink":"(https:\/\/www\.enuri\.com\/move\/Redirect\.jsp[^"]+)"/g;
    let m;
    while ((m = offerRe.exec(normalized)) !== null) {
      const mallName = m[1].trim();
      const delivery = m[2].trim();
      const price = parseInt(m[4], 10);
      const url = m[5].trim();
      if (!mallName || !price || !url) continue;
      const prev = mallsMap.get(mallName);
      if (!prev || price < prev.price) {
        mallsMap.set(mallName, {
          name: mallName,
          price,
          delivery,
          url,
          isDirect: true
        });
      }
    }

    const sortedAll = Array.from(mallsMap.values()).sort((a, b) => a.price - b.price);
    // 최저가의 1.5배, 중앙값의 1.4배를 넘는 매물은 단종·웃돈 호가로 보고 제외합니다.
    const lowest = sortedAll.length ? sortedAll[0].price : 0;
    const med = median(sortedAll.map((m) => m.price));
    const sane = sortedAll.filter(
      (m) => m.price <= lowest * 1.5 && (!med || m.price <= med * 1.4)
    );
    const rawMalls = (sane.length ? sane : sortedAll.slice(0, 1)).slice(0, 15);
    const malls = await Promise.all(
      rawMalls.map(async (mall) => {
        const slug = merchantSlugForName(mall.name);
        const isCoupang = /쿠팡|coupang/i.test(String(mall.name || ""));
        const isAliExpress = /알리|aliexpress/i.test(String(mall.name || ""));
        // ⚠ 제휴 수익 누수 차단(2026-12-08): 예전에는 승인 몰일 때만 브리지를 풀었습니다. 그래서
        // 11번가·SSG·신세계몰·GS SHOP·한샘몰 같은 미승인 몰 행은 에누리 `Redirect.jsp` 를 그대로
        // 돌려줘, 화면에는 그 몰 이름으로 보이지만 클릭은 에누리를 한 번 거쳐 나갔습니다(수수료 0원).
        // 이제는 승인 여부와 상관없이 브리지를 실제 상품 URL로 풀어 직결합니다(추가 홉·에누리 이탈 제거).
        // 풀지 못했을 때만 예전처럼 에누리 링크를 남깁니다(그래야 상품이 열리기는 합니다).
        const bridgeTarget = await resolveBridgeTarget(mall.url);
        const productUrl = bridgeTarget ? toMerchantProductUrl(bridgeTarget) : "";
        if (!productUrl) return mall;
        if (isAliExpress) {
          const aliUrl = toAliExpressUrl(productUrl);
          if (!aliUrl || aliUrl === productUrl) return { ...mall, url: productUrl, productUrl, affiliate: "direct" };
          return { ...mall, url: aliUrl, productUrl, affiliate: "aliexpress" };
        }
        if (isCoupang) {
          const coupangUrl = toCoupangUrl(productUrl);
          if (!coupangUrl || coupangUrl === productUrl) return { ...mall, url: productUrl, productUrl, affiliate: "direct" };
          return { ...mall, url: coupangUrl, productUrl, affiliate: "coupang" };
        }
        // 승인 몰이 아니면 랩할 수 없으므로 상품 페이지로 바로 보냅니다(수수료는 없지만 에누리 경유는 없앱니다).
        if (!slug) return { ...mall, url: productUrl, productUrl, affiliate: "direct" };
        const affiliateUrl = toAffiliateUrl(mall.name, productUrl);
        if (!affiliateUrl || affiliateUrl === productUrl) return { ...mall, url: productUrl, productUrl, affiliate: "direct" };
        return { ...mall, url: affiliateUrl, productUrl, affiliate: "linkprice" };
      })
    );

    res.setHeader("Cache-Control", "public, s-maxage=180, stale-while-revalidate=900");
    return res.status(200).json({ ok: true, sku, description, malls, sourceUrl: target });
  } catch (err) {
    return res.status(500).json({ ok: false, error: publicError(err), malls: [] });
  }
}
