// 키덜트존 글 삭제 — Cloudflare Pages Function
//
// 2026-12-12 신규.
//   POST /api/gal-del  { id, token, at }
//
// 브라우저용 publishable 키에는 site_events 의 DELETE·UPDATE 권한이 없습니다(42501).
// 그래서 이 엔드포인트가 본인 글인지 먼저 확인한 뒤
//   ① 서버 비밀키(SUPABASE_SERVICE_KEY 등)가 설정돼 있으면 행을 실제로 지우고,
//   ② 없으면 '삭제 기록(gallery_del)' 행을 남겨 모든 기기 화면에서 빼도록 합니다.
//
// 본인 확인:
//   - token: 글을 올릴 때 발급한 삭제 토큰. 글에는 SHA-256 해시(meta.dt)만 저장돼 있습니다.
//   - at:    로그인 사용자의 access token. 글의 meta.uid 와 같은 계정이면 허용합니다.
// 둘 다 맞지 않으면 403 — 남의 글은 절대 지울 수 없습니다.

const SB_URL = "https://zqtiqbtirylxhertjqlg.supabase.co";
const SB_KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74";

function cors(extra) {
  return Object.assign(
    {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer"
    },
    extra || {}
  );
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: cors({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" })
  });
}

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(s)));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sbHeaders(key) {
  return { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
}

async function sbGet(path, key) {
  const r = await fetch(SB_URL + "/rest/v1/" + path, { headers: sbHeaders(key || SB_KEY) });
  if (!r.ok) return [];
  try {
    const d = await r.json();
    return Array.isArray(d) ? d : [];
  } catch (e) {
    return [];
  }
}

async function userFromToken(at) {
  if (!at) return null;
  try {
    const r = await fetch(SB_URL + "/auth/v1/user", { headers: { apikey: SB_KEY, Authorization: "Bearer " + at } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u : null;
  } catch (e) {
    return null;
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: cors() });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: "요청을 읽지 못했어요." }, 400);
  }
  const id = String((body && body.id) || "").trim().slice(0, 80);
  const token = String((body && body.token) || "").trim().slice(0, 120);
  const at = String((body && body.at) || "").trim().slice(0, 4000);
  if (!id) return json({ ok: false, error: "글 번호가 없어요." }, 400);

  try {
    // 1) 글 한 건 읽기
    const rows = await sbGet("site_events?event_type=eq.gallery_post&session_id=eq." + encodeURIComponent(id) + "&select=meta&limit=1");
    const meta = (rows && rows[0] && rows[0].meta) || {};
    if (!rows.length) return json({ ok: false, error: "이미 삭제됐거나 없는 글이에요." }, 404);

    // 2) 본인 확인
    let owner = false;
    if (token && meta.dt) {
      try {
        owner = (await sha256Hex(token)) === String(meta.dt);
      } catch (e) {}
    }
    if (!owner && at && meta.uid) {
      const u = await userFromToken(at);
      owner = !!(u && u.id && String(u.id) === String(meta.uid));
    }
    if (!owner) return json({ ok: false, error: "본인 글만 삭제할 수 있어요." }, 403);

    // 3) 서버 비밀키가 있으면 실제 삭제
    const service = env && (env.SUPABASE_SERVICE_KEY || env.SB_SERVICE_KEY || env.SUPABASE_SERVICE_ROLE_KEY);
    if (service) {
      const q = "site_events?session_id=eq." + encodeURIComponent(id);
      const del = async (extra) => {
        const r = await fetch(SB_URL + "/rest/v1/" + q + (extra || ""), {
          method: "DELETE",
          headers: Object.assign(sbHeaders(service), { Prefer: "return=minimal" })
        });
        return r.ok;
      };
      const okPost = await del("&event_type=eq.gallery_post");
      await del("&event_type=eq.gallery_photo");
      await del("&event_type=eq.gallery_avatar");
      await del("&event_type=eq.gallery_like");
      await del("&event_type=eq.gallery_del");
      if (okPost) return json({ ok: true, hard: true });
      // 실제 삭제가 실패하면 아래 삭제 기록으로 넘어갑니다.
    }

    // 4) 삭제 기록. 토큰 경로는 토큰 원본을 기록에 남깁니다 — 화면이 SHA-256(토큰)을 글의 dt 와
    //    대조해야만 지운 글로 인정하므로, 남의 글에 기록을 넣어도 해시가 맞지 않아 효력이 없습니다.
    //    (이미 지운 글의 토큰이 공개되는 것은 문제가 되지 않습니다.)
    // 이미 같은 기록이 있으면 또 넣지 않습니다.
    const already = await sbGet("site_events?event_type=eq.gallery_del&session_id=eq." + encodeURIComponent(id) + "&select=session_id&limit=1");
    if (!already.length) {
      const r = await fetch(SB_URL + "/rest/v1/site_events", {
        method: "POST",
        headers: Object.assign(sbHeaders(SB_KEY), { Prefer: "return=minimal" }),
        body: JSON.stringify({
          event_type: "gallery_del",
          session_id: id,
          page_path: "/gallery",
          meta: token
            ? { tok: token, at: new Date().toISOString() }
            : { uid: String(meta.uid || ""), at: new Date().toISOString() }
        })
      });
      if (!r.ok) return json({ ok: false, error: "삭제 기록을 남기지 못했어요." }, 502);
    }
    return json({ ok: true, hard: false });
  } catch (e) {
    return json({ ok: false, error: "삭제 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요." }, 500);
  }
}
