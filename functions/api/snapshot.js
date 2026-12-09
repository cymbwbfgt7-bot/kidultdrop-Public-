// /api/snapshot — 사전 스냅샷(D1 `site_snapshots`) 상태 확인용 읽기 전용 엔드포인트.
//
//  · GET /api/snapshot                 요약(종류별 개수·가장 오래된/최신·신선도)
//  · GET /api/snapshot?detail=1        항목별 메타데이터(id·cat·q·page·count·bytes·나이) 최대 300개
//  · GET /api/snapshot?kind=search     kind 필터(search | used)
//  · GET /api/snapshot?cat=lego        cat 필터
//
// 실제 서빙은 /api/search · /api/used 가 하고(이 파일을 거치지 않음), 여기서는 운영 점검만 합니다.
// payload(상품 JSON)는 내려보내지 않습니다.

const SNAP_MAX_AGE_S = 3 * 3600; // functions/api/[[path]].js 의 SNAP_MAX_AGE_MS 와 같은 값(2026-12-09 45분→3시간)
// functions/api/[[path]].js 의 SNAP_VERSION 과 같은 값. 스냅샷 kind 에 `search@v2` 처럼 붙어 있습니다.
const SNAP_VERSION = "v4";

function json(body, status) {
  return new Response(JSON.stringify(body, null, 1), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "access-control-allow-origin": "*"
    }
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") {
    return json({ ok: false, error: "method_not_allowed" }, 405);
  }
  const db = env && env.SNAPSHOTS;
  if (!db) {
    return json({
      ok: false,
      error: "snapshot_binding_missing",
      hint: "Pages 프로젝트 Settings → Bindings 에 D1 database 변수 SNAPSHOTS 가 필요합니다."
    }, 503);
  }

  const kind = String(url.searchParams.get("kind") || "").toLowerCase();
  const cat = String(url.searchParams.get("cat") || "").toLowerCase();
  const detail = ["1", "true", "yes"].includes(String(url.searchParams.get("detail") || "").toLowerCase());
  const now = Date.now();
  const fresh = now - SNAP_MAX_AGE_S * 1000;

  try {
    const summary = await db
      .prepare(
        "SELECT kind, COUNT(*) AS n, MIN(updated_at) AS oldest, MAX(updated_at) AS newest, " +
          "SUM(CASE WHEN updated_at >= ?1 THEN 1 ELSE 0 END) AS fresh, " +
          "SUM(bytes) AS bytes, SUM(count) AS items FROM site_snapshots GROUP BY kind"
      )
      .bind(fresh)
      .all();
    const rows = (summary && summary.results) || [];
    const byKind = {};
    let total = 0;
    let freshTotal = 0;
    for (const r of rows) {
      byKind[r.kind] = {
        entries: Number(r.n) || 0,
        fresh: Number(r.fresh) || 0,
        stale: (Number(r.n) || 0) - (Number(r.fresh) || 0),
        items: Number(r.items) || 0,
        bytes: Number(r.bytes) || 0,
        oldestAgeSec: r.oldest ? Math.round((now - Number(r.oldest)) / 1000) : null,
        newestAgeSec: r.newest ? Math.round((now - Number(r.newest)) / 1000) : null
      };
      total += Number(r.n) || 0;
      freshTotal += Number(r.fresh) || 0;
    }

    const body = {
      ok: true,
      now: new Date(now).toISOString(),
      maxAgeSec: SNAP_MAX_AGE_S,
      totalEntries: total,
      freshEntries: freshTotal,
      staleEntries: total - freshTotal,
      byKind
    };

    if (detail) {
      const where = [];
      const binds = [];
      if (kind) {
        where.push("kind = ?" + (binds.length + 1));
        binds.push(kind.includes("@") ? kind : `${kind}@${SNAP_VERSION}`);
      }
      if (cat) {
        where.push("cat = ?" + (binds.length + 1));
        binds.push(cat);
      }
      const sql =
        "SELECT id, kind, cat, q, page, count, bytes, source_ms, updated_at FROM site_snapshots" +
        (where.length ? " WHERE " + where.join(" AND ") : "") +
        " ORDER BY kind, cat, q LIMIT 300";
      const res = await db.prepare(sql).bind(...binds).all();
      body.entries = ((res && res.results) || []).map((r) => ({
        id: r.id,
        kind: r.kind,
        cat: r.cat,
        q: r.q,
        page: r.page,
        count: r.count,
        bytes: r.bytes,
        sourceMs: r.source_ms,
        ageSec: Math.round((now - Number(r.updated_at || 0)) / 1000),
        fresh: Number(r.updated_at || 0) >= fresh
      }));
      body.entryCount = body.entries.length;
    }

    return json(body);
  } catch (e) {
    return json({ ok: false, error: "snapshot_query_failed", message: String((e && e.message) || e).slice(0, 200) }, 500);
  }
}
