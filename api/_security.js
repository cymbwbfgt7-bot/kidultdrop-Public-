// API 공통 보안 도구 — 응답 헤더·메서드 가드·입력 정리
// (Vercel 의 /api/* 함수들이 함께 씁니다. 라우팅되지 않는 _ 로 시작하는 파일입니다.)

export const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
};

export function harden(res) {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    try { res.setHeader(k, v); } catch (e) { /* 헤더를 못 붙여도 응답은 진행 */ }
  }
  try {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  } catch (e) {}
}

// OPTIONS 는 200 으로 끝내고 false, 허용되지 않은 메서드는 405 로 끝내고 false.
export function methodAllowed(req, res, methods) {
  const m = String((req && req.method) || "GET").toUpperCase();
  if (m === "OPTIONS") {
    res.status(200).end();
    return false;
  }
  if (!(methods || ["GET"]).includes(m)) {
    res.status(405).json({ ok: false, error: "method_not_allowed" });
    return false;
  }
  return true;
}

// 제어문자·태그 문자를 지우고 길이를 자릅니다(업스트림 쿼리·로그 오염 방지).
export function cleanText(value, max) {
  const out = String(value == null ? "" : value)
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return out.slice(0, Math.max(1, Number(max) || 100));
}

export function intIn(value, min, max, fallback) {
  const n = parseInt(String(value == null ? "" : value), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function oneOf(value, allowed, fallback) {
  const v = String(value == null ? "" : value);
  return allowed.includes(v) ? v : fallback;
}

// 내부 오류 메시지를 그대로 노출하지 않습니다.
export function publicError(err) {
  const raw = String((err && err.message) || err || "");
  if (/^upstream_\d{3}$/.test(raw)) return raw; // 업스트림 상태 코드만 허용
  return "upstream_error";
}
