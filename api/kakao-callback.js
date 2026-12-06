import crypto from "crypto";

const KAKAO_CLIENT_ID = "c0b0a3946980ec7596087f7c6ca7b7bb";
const KAKAO_CLIENT_SECRET = process.env.KAKAO_CLIENT_SECRET || "87c2sbtGIT0ourWeZEV78OYowekBVFNg";
const SB_URL = "https://zqtiqbtirylxhertjqlg.supabase.co";
const SB_KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74";

// 카카오 인가 요청의 state로 넘어온 복귀 주소(호스트+경로). 우리 도메인일 때만 인정합니다.
function returnBase(state) {
  try {
    const u = new URL(String(state || ""));
    if (u.protocol !== "https:") return "";
    const allowed =
      u.hostname === "kidultdrop-kr-lake.vercel.app" ||
      u.hostname === "cymbwbfgt7-bot.github.io" ||
      u.hostname.endsWith(".pages.dev");
    if (!allowed) return "";
    const path = u.pathname.endsWith("/") ? u.pathname : `${u.pathname}/`;
    return u.origin + path;
  } catch (_) {
    /* state가 없거나 주소가 아니면 무시 */
  }
  return "";
}

export default async function handler(req, res) {
  const { code, error, error_description } = req.query || {};
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers.host || "kidultdrop-kr-lake.vercel.app";
  const origin = `${proto}://${host}`;
  const redirectUri = `${origin}/api/kakao-callback`;
  const back = returnBase(req.query && req.query.state) || `${origin}/`;

  if (error || !code) {
    const msg = encodeURIComponent(error_description || error || "카카오 로그인이 취소되었습니다.");
    return res.redirect(302, `${back}?auth_error=${msg}`);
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
        code: String(code),
      }),
    });
    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson.access_token) {
      throw new Error(tokenJson.error_description || tokenJson.error || "카카오 토큰 발급 실패");
    }

    const meRes = await fetch("https://kapi.kakao.com/v2/user/me", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    const me = await meRes.json();
    if (!meRes.ok || !me.id) {
      throw new Error("카카오 사용자 정보 조회 실패");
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
          data: { username: nickname, provider: "kakao", kakao_id: kakaoId },
        }),
      });
      const signJson = await signRes.json();
      if (!signRes.ok || !signJson.access_token) {
        throw new Error(signJson.msg || signJson.error_description || "계정 생성 실패");
      }
      session = signJson;
    }

    const at = encodeURIComponent(session.access_token);
    const rt = encodeURIComponent(session.refresh_token || "");
    return res.redirect(302, `${back}#access_token=${at}&refresh_token=${rt}&token_type=bearer&type=kakao`);
  } catch (e) {
    const msg = encodeURIComponent(e.message || "카카오 로그인 처리 중 오류가 발생했습니다.");
    return res.redirect(302, `${back}?auth_error=${msg}`);
  }
}
