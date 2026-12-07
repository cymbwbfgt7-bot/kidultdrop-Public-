import crypto from "crypto";

const KAKAO_CLIENT_ID = "c0b0a3946980ec7596087f7c6ca7b7bb";
// 주의: 아래 기본값은 공개 저장소에 남아 있던 값입니다. 카카오 개발자 콘솔에서 시크릿을 재발급한 뒤
// Vercel 환경변수 KAKAO_CLIENT_SECRET 으로 넣으면 환경변수가 우선 사용됩니다.
const KAKAO_CLIENT_SECRET = process.env.KAKAO_CLIENT_SECRET || "87c2sbtGIT0ourWeZEV78OYowekBVFNg";
const SB_URL = "https://zqtiqbtirylxhertjqlg.supabase.co";
const SB_KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74";

// 카카오 인가 요청의 state로 넘어온 복귀 주소. 우리 도메인일 때만 인정합니다(오픈 리다이렉트 방지).
function returnBase(state) {
  try {
    const u = new URL(String(state || ""));
    if (u.protocol !== "https:") return "";
    const host = u.hostname.toLowerCase();
    const allowed =
      host === "kidultdrop.pages.dev" ||
      host.endsWith(".kidultdrop.pages.dev") ||
      host === "kidultdrop-kr-lake.vercel.app" ||
      host === "cymbwbfgt7-bot.github.io";
    if (!allowed) return "";
    let path = u.pathname || "/";
    if (!/^\/[A-Za-z0-9/_-]*$/.test(path)) path = "/";
    path = path.slice(0, 80);
    if (!path.endsWith("/")) path += "/";
    return u.origin + path;
  } catch (_) {
    /* state가 없거나 주소가 아니면 무시 */
  }
  return "";
}

function backTo(res, target) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  return res.redirect(302, target);
}

export default async function handler(req, res) {
  if (String(req.method || "GET").toUpperCase() !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }

  const { code, error } = req.query || {};
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers.host || "kidultdrop-kr-lake.vercel.app";
  const origin = `${proto}://${host}`;
  const redirectUri = `${origin}/api/kakao-callback`;
  const back = returnBase(req.query && req.query.state) || `${origin}/`;

  if (error || !code) {
    // 업스트림이 준 문구를 주소에 그대로 싣지 않습니다(반사형 오류 문구 방지).
    return backTo(res, `${back}?auth_error=${encodeURIComponent("카카오 로그인이 취소되었습니다.")}`);
  }

  try {
    const tokenRes = await fetch("https://kauth.kakao.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: KAKAO_CLIENT_ID,
        client_secret: KAKAO_CLIENT_SECRET,
        redirect_uri: redirectUri,
        code: String(code).slice(0, 512),
      }),
    });
    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson.access_token) {
      throw new Error("kakao_token_failed");
    }

    const meRes = await fetch("https://kapi.kakao.com/v2/user/me", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    const me = await meRes.json();
    if (!meRes.ok || !me.id) {
      throw new Error("kakao_user_failed");
    }

    const kakaoId = String(me.id);
    const nickname =
      (me.kakao_account && me.kakao_account.profile && me.kakao_account.profile.nickname) ||
      (me.properties && me.properties.nickname) ||
      `카카오_${kakaoId.slice(-4)}`;
    const email = `kakao_${kakaoId}@kidultdrop.app`;
    const password = crypto
      .createHmac("sha256", KAKAO_CLIENT_SECRET)
      .update(`kd_kakao_${kakaoId}`)
      .digest("hex");

    let session = null;
    const loginRes = await fetch(`${SB_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: SB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (loginRes.ok) {
      session = await loginRes.json();
    } else {
      const signRes = await fetch(`${SB_URL}/auth/v1/signup`, {
        method: "POST",
        headers: { apikey: SB_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          data: { username: String(nickname).slice(0, 40), provider: "kakao", kakao_id: kakaoId },
        }),
      });
      const signJson = await signRes.json();
      if (!signRes.ok || !signJson.access_token) {
        throw new Error("kakao_account_failed");
      }
      session = signJson;
    }

    const at = encodeURIComponent(session.access_token);
    const rt = encodeURIComponent(session.refresh_token || "");
    return backTo(res, `${back}#access_token=${at}&refresh_token=${rt}&token_type=bearer&type=kakao`);
  } catch (e) {
    // 내부 오류 원문은 주소에 남기지 않습니다.
    return backTo(res, `${back}?auth_error=${encodeURIComponent("카카오 로그인 처리 중 오류가 발생했습니다.")}`);
  }
}
