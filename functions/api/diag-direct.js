// [임시 진단 · beta 전용] Cloudflare 런타임에서 아임웹 몰·당근을 "직접" fetch 해 본다.
// Vercel 릴레이 없이 Cloudflare egress IP 로 응답이 오는지 몰별로 확인하기 위한 테스트 엔드포인트.
// 확인이 끝나면 이 파일은 삭제합니다.
import { MALLS } from "../../api/malls.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const QUERIES = {
  ohbrick: "레고",
  swagkey: "키보드",
  txkeyboard: "키보드",
  klcplayground: "키보드",
  lunalab: "모니터암",
  monstargear: "키보드",
  pokehit: "포켓몬 카드",
  raredroptcg: "원피스 카드",
  adorenaline: "포켓몬 카드",
  hobbykorea: "포켓몬 카드",
  hobbykoreaglobal: "포켓몬 카드",
  curumaru: "치이카와 인형",
  teddyisland: "봉제인형",
  manyalittle: "인형",
  gonggan27: "보드게임"
};

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if ((url.searchParams.get("token") || "") !== "kdwarm_8f31c2a7") {
    return json({ ok: false, error: "forbidden" }, 403);
  }
  const what = url.searchParams.get("what") || "imweb";
  const timeout = Math.min(9000, Math.max(1000, Number(url.searchParams.get("timeout")) || 4000));

  if (what === "imweb") {
    const malls = MALLS.filter((m) => m.plat === "imweb");
    const rows = await Promise.all(
      malls.map(async (m) => {
        const q = url.searchParams.get("q_" + m.key) || url.searchParams.get("q") || QUERIES[m.key] || "레고";
        const target = `${m.base}/search?keyword=${encodeURIComponent(q)}`;
        const started = Date.now();
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeout);
        try {
          const r = await fetch(target, {
            headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
            redirect: "follow",
            signal: ctrl.signal
          });
          const buf = await r.arrayBuffer();
          const text = new TextDecoder("utf-8").decode(buf);
          const cards = (text.match(/sw2-card-name/g) || []).length;
          return {
            key: m.key,
            label: m.label,
            q,
            status: r.status,
            bytes: buf.byteLength,
            ms: Date.now() - started,
            cards,
            ct: String(r.headers.get("content-type") || "").slice(0, 40),
            cf: String(r.headers.get("cf-mitigated") || r.headers.get("server") || "").slice(0, 30),
            snippet: cards ? "" : text.replace(/\s+/g, " ").slice(0, 140)
          };
        } catch (e) {
          return { key: m.key, label: m.label, q, error: String((e && e.message) || e).slice(0, 120), ms: Date.now() - started };
        } finally {
          clearTimeout(timer);
        }
      })
    );
    rows.sort((a, b) => String(a.key).localeCompare(String(b.key)));
    return json({ ok: true, what, ranAt: new Date().toISOString(), colo: (context.request.cf || {}).colo || "", rows });
  }

  if (what === "daangn") {
    const q = url.searchParams.get("q") || "레고";
    const target = `https://www.daangn.com/kr/search/buy-sell/?q=${encodeURIComponent(q)}`;
    const started = Date.now();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const r = await fetch(target, {
        headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
        redirect: "follow",
        signal: ctrl.signal
      });
      const buf = await r.arrayBuffer();
      const text = new TextDecoder("utf-8").decode(buf);
      const ld = (text.match(/application\/ld\+json/g) || []).length;
      // used.js parseDaangnHtml 과 같은 규칙으로 실제 상품 수를 셉니다.
      let parsed = 0;
      let sample = "";
      let at = text.indexOf("application/ld+json");
      while (at >= 0) {
        const open = text.lastIndexOf("<script", at);
        const tagEnd = open >= 0 && open > text.lastIndexOf(">", at) ? text.indexOf(">", at) : -1;
        const close = tagEnd > 0 ? text.indexOf("</script", tagEnd) : -1;
        if (tagEnd > 0 && close > tagEnd) {
          try {
            const data = JSON.parse(text.slice(tagEnd + 1, close));
            const list = Array.isArray(data && data.itemListElement) ? data.itemListElement : [];
            for (const e of list) {
              const it = (e && e.item) || {};
              const price = Number((it.offers && it.offers.price) || 0);
              const link = String(it.url || "");
              if (it.name && price >= 1000 && link.includes("daangn.com")) {
                parsed += 1;
                if (!sample) sample = String(it.name).slice(0, 50) + " / " + price;
              }
            }
          } catch (_e) {
            /* skip */
          }
          at = text.indexOf("application/ld+json", close);
          continue;
        }
        at = text.indexOf("application/ld+json", at + 1);
      }
      return json({
        ok: true,
        what,
        q,
        ranAt: new Date().toISOString(),
        colo: (context.request.cf || {}).colo || "",
        status: r.status,
        bytes: buf.byteLength,
        ms: Date.now() - started,
        ldjson: ld,
        parsed,
        sample,
        snippet: parsed ? "" : text.replace(/\s+/g, " ").slice(0, 200)
      });
    } catch (e) {
      return json({ ok: false, what, q, error: String((e && e.message) || e).slice(0, 120), ms: Date.now() - started });
    } finally {
      clearTimeout(timer);
    }
  }

  return json({ ok: false, error: "unknown_what" }, 400);
}
