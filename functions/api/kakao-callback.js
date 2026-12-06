// Cloudflare Pages Function: https://<project>.pages.dev/api/kakao-callback
// Vercel의 api/kakao-callback.js와 같은 동작(카카오 코드 → Supabase 세션)을
// Pages Functions 런타임(Web Crypto)에 맞춰 옮긴 것입니다.

const KAKAO_CLIENT_ID = "c0b0a3946980ec7596087f7c6ca7b7bb";
const KAKAO_CLIENT_SECRET = "87c2sbtGIT0ourWeZEV78OYowekBVFNg";
const SB_URL = "https://zqtiqbtirylxhertjqlg.supabase.co";
const SB_KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74";

// state로 넘어온 복귀 주소(호스트+경로). 우리 도메인일 때만 인정합니다.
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

async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function go(target) {
  return new Response(null, { status: 302, headers: { Location: target } });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");
  const errorDescription = url.searchParams.get("error_description");
  const origin = url.origin;
  const back = returnBase(url.searchParams.get("state")) || `${origin}/`;
  const redirectUri = `${origin}/api/kakao-callback`;

  if (error || !code) {
    const msg = encodeURIComponent(
      errorDescription || error || "카카오 로그인이 취소되었습니다."
    );
    return go(`${back}?auth_error=${msg}`);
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
    if (!meRes.ok || !me.id) throw new Error("카카오 사용자 정보 조회 실패");

    const kakaoId = String(me.id);
    const nickname =
      (me.kakao_account && me.kakao_account.profile && me.kakao_account.profile.nickname) ||
      (me.properties && me.properties.nickname) ||
      `카카오_${kakaoId.slice(-4)}`;
    const email = `kakao_${kakaoId}@kidultdrop.app`;
    const password = await hmacHex(KAKAO_CLIENT_SECRET, `kd_kakao_${kakaoId}`);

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
    return go(`${back}#access_token=${at}&refresh_token=${rt}&token_type=bearer&type=kakao`);
  } catch (e) {
    const msg = encodeURIComponent(e.message || "카카오 로그인 처리 중 오류가 발생했습니다.");
    return go(`${back}?auth_error=${msg}`);
  }
}
