// Vercel 전용 중계 라우트 — Cloudflare Workers에서 IP 차단(HTTP 429)되는 몰의 HTML을 대신 받아옵니다.
//
// 배경(2026-12-07): 아임웹 호스팅 몰(오브릭·루나랩·몬스타기어·스웨그키·TX키보드·KLC·쿠루마루·
// 테디아일랜드·매니어리틀·공간27 등)이 Cloudflare Workers egress IP에 "요청 과다(429)"를 돌려줍니다.
// 같은 저장소의 Vercel 배포(kidultdrop-kr.vercel.app)는 같은 시각 같은 URL에서 200을 받으므로,
// Workers(api/malls.js)가 이 라우트를 거쳐 HTML만 받아옵니다. Vercel 런타임은 이 경로를 쓰지 않습니다.
//
// 보안:
// - 중계 대상은 api/malls.js에 등록된 아임웹 몰의 호스트만 허용합니다(오픈 프록시 금지).
// - https + GET/HEAD 만 허용하고, 응답 본문만 그대로 돌려줍니다(쿠키·요청 헤더 전달 없음).
// - Cloudflare 런타임에서 호출되면(cf-ray 존재) 400으로 거부해 자기 호출 고리를 막습니다.
import { MALLS } from "./malls.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// 허용 호스트: 아임웹 몰 도메인 + www./m. 별칭. (리다이렉트로 넘어가는 www. 응답도 같은 몰입니다.)
const ALLOWED = new Set();
for (const mall of MALLS) {
  if (mall.plat !== "imweb") continue;
  try {
    const host = new URL(mall.base).hostname.replace(/^www\./, "");
    ALLOWED.add(host);
    ALLOWED.add(`www.${host}`);
    ALLOWED.add(`m.${host}`);
  } catch (_) {
    /* 잘못된 base 는 무시합니다. */
  }
}

const MAX_BYTES = 3 * 1024 * 1024; // 상품 목록 HTML은 1MB 미만이지만 여유를 둡니다.

export default async function handler(req, res) {
  const headers = req.headers || {};
  if (headers["cf-ray"] || headers["cf-connecting-ip"] || headers["CF-Ray"]) {
    res.status(400).json({ ok: false, error: "relay_from_edge" });
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.status(405).json({ ok: false, error: "method_not_allowed" });
    return;
  }

  let target = null;
  try {
    const raw = new URL(req.url || "", "https://relay.invalid").searchParams.get("u") || "";
    target = new URL(raw);
  } catch (_) {
    target = null;
  }
  if (!target || target.protocol !== "https:" || !ALLOWED.has(target.hostname)) {
    res.status(403).json({ ok: false, error: "host_not_allowed" });
    return;
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000);
  try {
    const upstream = await fetch(target.href, {
      headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
      redirect: "follow",
      signal: ctrl.signal
    });
    if (!upstream.ok) {
      res.status(502).json({ ok: false, error: `upstream_${upstream.status}` });
      return;
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    if (buf.length > MAX_BYTES) {
      res.status(502).json({ ok: false, error: "too_large" });
      return;
    }
    res.setHeader("content-type", "text/html; charset=utf-8");
    // 같은 검색 URL은 90초 캐시(몰 가격은 분 단위로만 바뀝니다). Workers 쪽 캐시와 별개로 동작합니다.
    res.setHeader("cache-control", "public, s-maxage=90, stale-while-revalidate=300");
    res.setHeader("x-kd-relay", "1");
    res.status(200).send(buf);
  } catch (err) {
    res.status(504).json({ ok: false, error: "upstream_timeout" });
  } finally {
    clearTimeout(timer);
  }
}
