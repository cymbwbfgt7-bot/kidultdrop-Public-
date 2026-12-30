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
// - Cloudflare Pages는 /api/relay를 라우팅하지 않아(404) 자기 호출 고리가 생기지 않습니다.
//   (Cloudflare는 서브리퀘스트에 cf-ray를 붙여 보내므로, 헤더로 막으면 정상 호출까지 거부됩니다.)
//
// 2026-12-15 전송량 다이어트: Vercel 무료 팀의 Fast Origin Transfer(10GB)가 75%에 닿아, 함수가
// 돌려주는 HTML에서 파서가 읽지 않는 구역을 걷어냅니다. api/malls.js 의 아임웹 파서(parseImweb)는
// HTML 카드 요소(href="…?idx=", .sw2-card-name, .sw2-card-pay, <img>)만 읽으므로 <script>·<style>·
// <svg>·주석은 결과에 영향을 주지 않습니다(실제 아임웹 18쪽 실측: 9.06MB → 2.24MB, 75.3% 절감,
// parseImweb 결과 100% 동일).
// 주의: 연속 공백/줄바꿈까지 접으면 파서의 고정 길이 카드 창(2200자) 경계가 밀려 루나랩(21→19건)·
// KLC(31→32건)에서 결과가 달라졌습니다. 그래서 공백은 그대로 두고 태그 구역만 제거합니다.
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

// ── 경량화 ────────────────────────────────────────────────
// 파서가 읽지 않는 구역을 문자열에서 제거합니다(아래 정규식 순서를 지켜야 합니다).
// 1) HTML 주석  2) <script>…</script>  3) 닫히지 않은 <script>(끝까지)
// 4) <style>…</style>  5) <svg>…</svg>
const RE_COMMENT = /<!--[\s\S]*?-->/g;
const RE_SCRIPT = /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi;
const RE_SCRIPT_OPEN = /<script\b[^>]*>[\s\S]*$/i;
const RE_STYLE = /<style\b[^>]*>[\s\S]*?<\/style\s*>/gi;
const RE_SVG = /<svg\b[\s\S]*?<\/svg\s*>/gi;

function slimHtml(html) {
  let s = String(html == null ? "" : html);
  if (s.indexOf("<!--") >= 0) s = s.replace(RE_COMMENT, "");
  const lower = s.toLowerCase();
  if (lower.indexOf("<script") >= 0) {
    s = s.replace(RE_SCRIPT, "").replace(RE_SCRIPT_OPEN, "");
  }
  if (lower.indexOf("<style") >= 0) s = s.replace(RE_STYLE, "");
  if (lower.indexOf("<svg") >= 0) s = s.replace(RE_SVG, "");
  return s;
}

// 중계 대상이 UTF-8 이 아니면(euc-kr 등) 손대지 않고 그대로 흘려보냅니다.
// (직접 디코드/재인코딩하면 Workers 쪽 decodeText(enc)와 어긋나 글자가 깨집니다.)
const UTF8 = new TextDecoder("utf-8", { fatal: true });

function slimBody(buf, contentType) {
  if (!/html/i.test(contentType || "")) return buf; // HTML 이 아니면 원본 유지
  let text;
  try {
    text = UTF8.decode(buf); // 잘못된 UTF-8 이면 여기서 throw → 원본 유지
  } catch (_) {
    return buf;
  }
  if (text.indexOf("<script") < 0 && text.indexOf("<style") < 0 && text.indexOf("<svg") < 0 && text.indexOf("<!--") < 0) {
    return buf;
  }
  return Buffer.from(slimHtml(text), "utf8");
}

export default async function handler(req, res) {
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
    const body = slimBody(buf, upstream.headers.get("content-type"));
    res.setHeader("content-type", "text/html; charset=utf-8");
    // 같은 검색 URL은 6시간 캐시(몰 가격은 분 단위로만 바뀝니다). 엣지 캐시 히트율을 높여
    // 함수 실행·전송량을 줄입니다. Workers 쪽 캐시(120초)와 별개로 동작합니다.
    //
    // 2026-12-18 Fast Origin Transfer 90% 경고: 캐시 워머(kidultdrop-cache-warmer, 크론 */5)가
    // 6조각을 돌며 같은 검색 URL을 30분마다 "warm=1"로 다시 부릅니다. 종전 s-maxage=600(10분)은
    // 30분 주기보다 짧아 매 호출이 MISS 로 오리진(함수 실행+전송)을 탔습니다. s-maxage 를
    // 6시간으로 늘리면 같은 URL 의 워머 재호출이 엣지 캐시(HIT, 오리진 전송 0)로 처리됩니다.
    // (캐시 키는 ?u= 대상 URL 뿐이라 warm/일반 호출이 같은 캐시를 공유합니다.)
    //
    // 2026-12-30 Fast Origin Transfer 9.58/10GB(96%) — 12-13 스파이크(3.1GB)가 1/12에 빠지기 전까지
    // 일 ~39MB 페이스면 10GB를 넘습니다. 같은 아임웹 몰 검색 HTML 은 하루 안에 가격이 크게 바뀌지
    // 않으므로 신선도 6시간 → 12시간(43200)으로 늘려 같은 URL의 오리진 전송 빈도를 절반으로 줄입니다.
    // 뒤 24시간(86400)은 stale-while-revalidate 로 즉시 응답하며, 만료 후 첫 요청 한 번만 오리진을
    // 갱신합니다(검색·아임웹 결과가 0건으로 비지 않고 그대로 유지됨).
    res.setHeader("cache-control", "public, s-maxage=43200, stale-while-revalidate=86400");
    res.setHeader("x-kd-relay", "1");
    // 원본/경량 바이트를 남겨, 배포 후 라이브에서 절감이 실제로 걸렸는지 확인할 수 있게 합니다.
    if (body !== buf) res.setHeader("x-kd-slim", `${buf.length}-${body.length}`);
    res.status(200).send(body);
  } catch (err) {
    res.status(504).json({ ok: false, error: "upstream_timeout" });
  } finally {
    clearTimeout(timer);
  }
}
