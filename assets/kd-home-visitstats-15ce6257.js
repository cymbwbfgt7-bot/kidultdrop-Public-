
/* ── 관리자용 방문 통계 — 오늘 vs 어제 · 어디서 들어왔나 · 누가 들어왔나 ──
   site_events 익명 이벤트 기반(IP·개인정보 저장 없음).
   · 하루 경계: 한국시간(KST) 00:00 초기화
   · 기본 화면 '실사용' — 봇·상시 확인 기기·내부 QA·시드·PV 0 세션 제외 (일일 결산과 같은 기준)
   · 상단 [전체] 토글로 봇·내부까지 포함한 원시 수치를 봅니다.
   · Pickle 미니앱 안에서는 백엔드(api/stats)를 거쳐 같은 데이터를 받습니다. */
(function () {
  "use strict";
  var SB_URL = "https://zqtiqbtirylxhertjqlg.supabase.co";
  var SB_KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74";
  var KST = 9 * 3600 * 1000;
  var BOT_VP = { "412x732": 1, "412x915": 1, "1050x1893": 1, "1050x1837": 1, "1024x1024": 1, "1024x768": 1, "800x600": 1, "1920x1080": 1, "1920x1000": 1, "1600x1200": 1, "2560x1271": 1, "1200x770": 1, "1363x936": 1, "440x956": 1, "428x733": 1, "1154x1249": 1 };
  var QA_CODE = /^(10316|10332|10333|42178)$/;
  var TAB_LABEL = { home: "최저가", used: "중고", map: "지도", cal: "캘린더", fav: "찜", cart: "장바구니", me: "내 정보" };
  var CAT_LABEL = { hot: "최저가", all: "전체", gacha: "가챠", doll: "인형", lego: "레고", pc: "컴퓨터", figure: "피규어", tablet: "태블릿", decor: "데스크테리어", tv: "TV", game: "게임", card: "카드", book: "만화책", used: "중고", fav: "찜", daangn: "당근", joongna: "중고나라", bunjang: "번개장터" };
  var KIND_LABEL = { bot: "봇·자동", device: "상시 확인 기기", qa: "내부 QA", no_pv: "PV 0", seed: "시드" };
  var busy = false, rows = null, showAll = false, dayTab = "today", rowsAt = 0;
  try { showAll = localStorage.getItem("kdst_inc") === "1"; } catch (e0) {}
  try { dayTab = sessionStorage.getItem("kdst_day") || "today"; } catch (e1) {}

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function p2(n) { return n < 10 ? "0" + n : "" + n; }
  function kstDay(ms) { return new Date(ms + KST).toISOString().slice(0, 10); }
  function hhmm(ms) { var d = new Date(ms + KST); return p2(d.getUTCHours()) + ":" + p2(d.getUTCMinutes()); }
  function hhmmss(ms) { var d = new Date(ms + KST); return p2(d.getUTCHours()) + ":" + p2(d.getUTCMinutes()) + ":" + p2(d.getUTCSeconds()); }
  function mmdd(day) { return day.slice(5).replace("-", "."); }
  function wd(day) { return "일월화수목금토".charAt(new Date(day + "T00:00:00Z").getUTCDay()); }
  function fmtDur(sec) {
    sec = Math.max(0, Math.round(sec));
    if (sec < 60) return sec + "초";
    var m = Math.floor(sec / 60), s = sec % 60;
    if (m < 60) return (s && m < 10) ? (m + "분 " + s + "초") : (m + "분");
    return Math.floor(m / 60) + "시간 " + (m % 60) + "분";
  }
  function hostOf(ref) {
    try { return new URL(ref).hostname.replace(/^www\./, "").toLowerCase(); } catch (e) { return ""; }
  }
  function srcOf(ref) {
    if (!ref) return { key: "direct", label: "직접" };
    var h = hostOf(ref);
    if (!h) return { key: "direct", label: "직접" };
    if (/(^|\.)chatgpt\.com$/.test(h) || /(^|\.)openai\.com$/.test(h)) return { key: "chatgpt", label: "ChatGPT" };
    if (/(^|\.)threads\.(com|net)$/.test(h)) return { key: "threads", label: "Threads" };
    if (/(^|\.)google\.[a-z.]+$/.test(h)) return { key: "google", label: "구글" };
    if (/(^|\.)naver\.com$/.test(h)) return { key: "naver", label: "네이버" };
    if (/(^|\.)instagram\.com$/.test(h)) return { key: "instagram", label: "인스타" };
    if (/(^|\.)(x\.com|twitter\.com)$/.test(h)) return { key: "x", label: "X" };
    if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return { key: "youtube", label: "유튜브" };
    if (/(^|\.)tistory\.com$/.test(h)) return { key: "tistory", label: "티스토리" };
    if (/(^|\.)kidultdrop\.com$/.test(h) || /kidultdrop[a-z0-9-]*\.(pages\.dev|vercel\.app)$/.test(h)) return { key: "internal", label: "자사 내부" };
    var us = "";
    try { us = new URL(ref).searchParams.get("utm_source") || ""; } catch (e2) {}
    if (us) return { key: "utm:" + us, label: "UTM · " + us.slice(0, 16) };
    return { key: "host:" + h, label: h.replace(/^m\./, "").slice(0, 26) };
  }
  function catLabel(v) { v = String(v == null ? "" : v); return CAT_LABEL[v] || v; }
  function catPath(txt) { return String(txt || "").split(" › ").map(function (p) { return catLabel(p); }).join(" › "); }
  // 나가는 링크의 몰 이름을 사람이 읽기 쉬운 말로 (중고 3사 도메인 · AD 슬롯)
  function mallName(m) {
    var aff = String((m && m.aff) || "none");
    var name = String((m && (m.mall || m.target_host)) || hostOf((m && m.href) || "") || "기타").slice(0, 40);
    if (name === "AD" || name === "광고" || name === "ad") return aff === "coupang" ? "쿠팡 AD" : (aff === "naver_connect" ? "네이버 AD" : "AD");
    if (/(^|\.)daangn\.com$/i.test(name)) return "당근";
    if (/(^|\.)bunjang\.co\.kr$/i.test(name)) return "번개장터";
    if (/(^|\.)joongna\.com$/i.test(name)) return "중고나라";
    return name;
  }

  function range() {
    var now = Date.now();
    var today = kstDay(now);
    var yest = kstDay(now - 86400000);
    var startToday = Date.parse(today + "T00:00:00+09:00");
    var startYest = Date.parse(yest + "T00:00:00+09:00");
    return { now: now, today: today, yest: yest, startToday: startToday, startYest: startYest, end: startToday + 86400000 };
  }

  function sbFetchAll(startMs, endMs) {
    var fromIso = new Date(startMs).toISOString();
    var toIso = new Date(endMs).toISOString();
    var all = [], offset = 0, page = 0;
    function step() {
      var url = SB_URL + "/rest/v1/site_events?select=event_type,session_id,created_at,referrer,page_path,meta" +
        "&created_at=gte." + encodeURIComponent(fromIso) + "&created_at=lt." + encodeURIComponent(toIso) +
        "&order=created_at.desc&limit=1000&offset=" + offset;
      return fetch(url, { headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY } }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      }).then(function (batch) {
        all = all.concat(batch || []);
        page += 1;
        if (batch && batch.length === 1000 && page < 8) { offset += 1000; return step(); }
        return all;
      });
    }
    return step();
  }

  function miniFetch(startMs, endMs) {
    var url = "api/stats?start=" + encodeURIComponent(new Date(startMs).toISOString()) + "&end=" + encodeURIComponent(new Date(endMs).toISOString());
    return fetch(url, { headers: { "Accept": "application/json" } }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.error) || "stats_failed");
      var out = [];
      // 미니앱 백엔드가 페이지 단위로 나눠 줄 때를 대비해 rows/next_offset을 지원
      out = (j.rows || []).slice();
      return out;
    });
  }

  function fetchRows() {
    var rg = range();
    var isMini = !!(window.kdIsMiniApp && window.kdIsMiniApp());
    return isMini ? miniFetch(rg.startYest, rg.end) : sbFetchAll(rg.startYest, rg.end);
  }

  function buildSession(sid, evs) {
    evs.sort(function (a, b) { return a.created_at < b.created_at ? -1 : (a.created_at > b.created_at ? 1 : 0); });
    var t0 = Date.parse(evs[0].created_at), t1 = Date.parse(evs[evs.length - 1].created_at);
    var pv = 0, path = "", ref = "", w = 0, h = 0, lang = "", dwell = 0, errs = 0, mode = "";
    var searches = [], items = [], clicks = [], types = {};
    evs.forEach(function (e) {
      var m = e.meta || {}, t = e.event_type;
      types[t] = (types[t] || 0) + 1;
      if (t === "pageview") {
        pv += 1;
        if (!path) path = e.page_path || "/";
        if (!ref && e.referrer) ref = e.referrer;
        if (!w && m.w) { w = Number(m.w) || 0; h = Number(m.h) || 0; lang = String(m.lang || ""); }
      }
      if (t === "tab_dwell") dwell += Math.max(0, Number(m.sec) || 0);
      if (t === "search") {
        var q = String(m.q || "").split(" | ")[0].trim();
        if (q && (m.source === "query" || m.source === "calendar")) searches.push(q);
      }
      if (t === "item_view" && m.product) items.push(String(m.product));
      if (t === "outbound_click") {
        clicks.push({
          mall: mallName(m).slice(0, 24),
          aff: String(m.aff || "none")
        });
      }
      if (t === "client_error") errs += 1;
      if (!mode && m.mode) mode = String(m.mode);
    });
    // 같은 검색어·상품은 한 번만
    searches = searches.filter(function (q, i) { return searches.indexOf(q) === i; });
    items = items.filter(function (q, i) { return items.indexOf(q) === i; });

    var inter = (types.outbound_click || 0) + (types.search || 0) + (types.item_view || 0) + (types.chip_click || 0) +
      (types.map_click || 0) + (types.map_deeplink || 0) + (types.used_view || 0) + (types.cal_click || 0) +
      (types.sort_click || 0) + (types.cat_seed || 0) + (types.tab_dwell || 0);
    var ko = /^ko/i.test(lang);
    var kind = "real";
    if (/^(gal-|seed-)/.test(sid)) kind = "seed";
    else if (!pv) kind = "no_pv";
    else if (lang && !ko) {
      if (BOT_VP[w + "x" + h] || inter === 0) kind = "bot";
    }
    if (kind === "real" && ko) {
      // 상시 확인 기기(402×660 계열 · Pickle 미니앱 탭) — 짧은 reload로 세션이 갈리면 402×666~767 + PV 여러 개
      if (w === 402 && h <= 770 && (h === 660 || pv >= 3 || (/\/tools\/?/.test(ref) && (errs > 0 || pv >= 2)))) kind = "device";
      // 내부 QA 브라우저(1920×945) — QA 코드 검색이거나 검색 2건 이상이면 자동화로 봅니다
      else if (w === 1920 && h === 945) {
        var qaHit = searches.some(function (q) { return QA_CODE.test(String(q).trim()); });
        // 홍보 SKU 검색 2건 이상 · 중고 탭 캡처(used_view 2회 이상)도 내부 브라우저로 봅니다
        if (qaHit || searches.length >= 2 || (types.used_view || 0) >= 2) kind = "qa";
      }
    }
    return { sid: sid, evs: evs, t0: t0, t1: t1, pv: pv, path: path, ref: ref, w: w, h: h, lang: lang,
      dwell: dwell, searches: searches, items: items, clicks: clicks, types: types, errs: errs,
      kind: kind, day: kstDay(t0), src: srcOf(ref), mode: mode };
  }

  function buildSessions(list) {
    var map = {}, order = [];
    (list || []).forEach(function (e) {
      var sid = e.session_id || "?";
      if (!map[sid]) { map[sid] = []; order.push(sid); }
      map[sid].push(e);
    });
    return order.map(function (sid) { return buildSession(sid, map[sid]); });
  }

  function aggregate(sessions, day, includeAll) {
    var list = sessions.filter(function (s) { return s.day === day && (includeAll ? s.kind !== "seed" : s.kind === "real"); });
    var out = { uv: 0, pv: 0, clicks: 0, aff: 0, bySrc: {}, list: list };
    list.forEach(function (s) {
      if (s.pv > 0) out.uv += 1;
      out.pv += s.pv;
      out.clicks += s.clicks.length;
      s.clicks.forEach(function (c) { if (c.aff !== "none") out.aff += 1; });
      var k = s.src.key;
      var o = out.bySrc[k] || (out.bySrc[k] = { key: k, label: s.src.label, uv: 0 });
      if (s.pv > 0) o.uv += 1;
    });
    return out;
  }

  function deltaPill(tv, yv) {
    var d = tv - yv;
    if (d > 0) return '<em class="kdst-dn up">▲ ' + d.toLocaleString("ko-KR") + '</em>';
    if (d < 0) return '<em class="kdst-dn dn">▼ ' + Math.abs(d).toLocaleString("ko-KR") + '</em>';
    return '<em class="kdst-dn flat">0</em>';
  }
  function kpi(label, tv, yv) {
    return '<div class="kdst-kpi"><span class="kdst-kpi-l">' + esc(label) + '</span>' +
      '<div class="kdst-kpi-main"><b>' + tv.toLocaleString("ko-KR") + '</b>' + deltaPill(tv, yv) + '</div>' +
      '<div class="kdst-kpi-sub">어제 <b>' + yv.toLocaleString("ko-KR") + '</b></div></div>';
  }

  function srcRow(r, maxV) {
    var d = r.t - r.y;
    var dHtml = d > 0 ? '<em class="up">▲' + d + '</em>' : (d < 0 ? '<em class="dn">▼' + Math.abs(d) + '</em>' : '<em class="flat">0</em>');
    var tw = Math.max(0, Math.round(r.t / maxV * 100));
    var yw = Math.max(0, Math.round(r.y / maxV * 100));
    return '<div class="kdst-srow"><div class="kdst-srow-h"><b class="kdst-sname">' + esc(r.label) + '</b>' +
      '<span class="kdst-snum">오늘 <b>' + r.t + '</b> · 어제 <b>' + r.y + '</b> ' + dHtml + '</span></div>' +
      '<div class="kdst-bars"><i style="width:' + tw + '%;' + (tw ? '' : 'visibility:hidden;') + '"></i>' +
      '<i class="y" style="width:' + yw + '%;' + (yw ? '' : 'visibility:hidden;') + '"></i></div></div>';
  }

  function sessCard(s) {
    var span = Math.round((s.t1 - s.t0) / 1000);
    // tab_dwell 합이 없으면 첫~마지막 이벤트 간격을 체류로 보되, 10분 넘게 벌어지면 '재방문'이라 표시하지 않음
    var stay = s.dwell > 0 ? s.dwell : (span > 0 && span <= 600 ? span : 0);
    var dev = s.w ? ((s.w < 768 ? "모바일" : "PC") + " " + s.w + "×" + s.h) : "해상도 없음";
    if (s.lang && !/^ko/i.test(s.lang)) dev += " · " + s.lang;
    var html = '<article class="kdst-sess"><div class="kdst-s1">' +
      '<b class="kdst-time">' + hhmm(s.t0) + '</b>' +
      '<span class="kdst-srcb">' + esc(s.src.label) + '</span>' +
      (s.kind !== "real" ? '<span class="kdst-kind">' + esc(KIND_LABEL[s.kind] || s.kind) + '</span>' : '') +
      '<span class="kdst-dev">' + esc(dev) + '</span>' +
      '<span class="kdst-stay">' + (stay > 0 ? fmtDur(stay) : "—") + '</span></div>';
    html += '<div class="kdst-ln"><span class="kdst-k">첫 페이지</span><span class="kdst-v">' + esc(s.path || "/") +
      (s.pv > 1 ? ' <b>· ' + s.pv + '페이지</b>' : '') + '</span></div>';
    if (s.searches.length) {
      var qs = s.searches.slice(0, 2).map(function (q) { return "“" + esc(q) + "”"; }).join(" ");
      html += '<div class="kdst-ln"><span class="kdst-k">검색</span><span class="kdst-v">' + qs +
        (s.searches.length > 2 ? ' <b>+' + (s.searches.length - 2) + '</b>' : '') + '</span></div>';
    }
    if (s.items.length) {
      var its = s.items.slice(0, 2).map(function (q) { return esc(q); }).join(" · ");
      html += '<div class="kdst-ln"><span class="kdst-k">본 상품</span><span class="kdst-v">' + its +
        (s.items.length > 2 ? ' <b>+' + (s.items.length - 2) + '</b>' : '') + '</span></div>';
    }
    if (s.clicks.length) {
      var seen = {}, chips = [];
      s.clicks.forEach(function (c) {
        var aff = c.aff && c.aff !== "none";
        var key = c.mall + "|" + (aff ? c.aff : "");
        if (seen[key]) { seen[key].n += 1; return; }
        var o = { name: c.mall, aff: aff ? c.aff : "", n: 1 };
        seen[key] = o;
        chips.push(o);
      });
      html += '<div class="kdst-ln"><span class="kdst-k">클릭</span><div class="kdst-chips">' +
        chips.slice(0, 4).map(function (c) {
          return '<span class="kdst-chip">' + esc(c.name) + (c.n > 1 ? ' ×' + c.n : '') +
            (c.aff ? ' <em>제휴</em>' : ' <em class="no">비제휴</em>') + '</span>';
        }).join("") +
        (chips.length > 4 ? '<span class="kdst-chip">+' + (chips.length - 4) + '</span>' : '') +
        '</div></div>';
    }
    html += '</article>';
    return html;
  }

  function barRow(name, pct, tail) {
    return '<div style="display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:12px;">' +
      '<div style="flex:0 0 40%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text);">' + esc(name) + '</div>' +
      '<div style="flex:1;height:6px;border-radius:99px;background:var(--surface-2);overflow:hidden;"><i style="display:block;height:100%;width:' + Math.max(2, Math.round(pct)) + '%;background:var(--text);opacity:.5;"></i></div>' +
      '<div style="flex:0 0 auto;color:var(--muted);font-variant-numeric:tabular-nums;">' + esc(tail) + '</div>' +
      '</div>';
  }
  function sec(title, inner) {
    return '<div style="margin:0 0 16px;"><div style="font-size:12px;font-weight:800;color:var(--text);margin:0 0 7px;letter-spacing:-0.01em;">' + title + '</div>' + inner + '</div>';
  }
  function emptyLine(msg) {
    return '<div style="padding:8px 2px;color:var(--muted);font-size:11.5px;line-height:1.6;">' + msg + '</div>';
  }
  function sortedPairs(obj, n) {
    return Object.keys(obj).map(function (k) { return [k, obj[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n || 10);
  }

  function extrasHtml(list) {
    var evs = [];
    list.forEach(function (s) { evs = evs.concat(s.evs); });
    var s = { dwell: {}, chip: {}, cal: {}, map: {}, qsess: {}, sort: {}, out: {}, aff: {}, modes: {}, err: {} };
    evs.forEach(function (r) {
      var m = r.meta || {}, t = r.event_type;
      if (m.mode) s.modes[m.mode] = (s.modes[m.mode] || 0) + 1;
      if (t === "tab_dwell" && m.tab) {
        var d = s.dwell[m.tab] || (s.dwell[m.tab] = { n: 0, sec: 0 });
        d.n += 1; d.sec += Number(m.sec) || 0;
      } else if (t === "chip_click") {
        var k = String(m.cat || "") + (m.sub && m.sub !== "전체" ? " › " + m.sub : "") + (m.sub3 && m.sub3 !== "전체" ? " › " + m.sub3 : "");
        s.chip[k] = (s.chip[k] || 0) + 1;
      } else if (t === "sort_click") {
        s.sort[m.sort || ""] = (s.sort[m.sort || ""] || 0) + 1;
      } else if (t === "cal_click") {
        var ck = m.kind === "filter" ? "필터 · " + catLabel(m.cat === "all" ? "전체" : m.cat || "") : (m.kind === "more" ? "더 보기" : (m.q || "카드"));
        s.cal[ck] = (s.cal[ck] || 0) + 1;
      } else if (t === "map_click") {
        var mk = m.kind === "filter" ? "필터 · " + (m.region || catLabel(m.cat) || m.zone || "전체") : (m.name || m.store || "매장");
        s.map[mk] = (s.map[mk] || 0) + 1;
      } else if (t === "search") {
        if (m.source === "query" || m.source === "calendar") {
          var q = String(m.q || "").split(" | ")[0].trim();
          if (q) { if (!s.qsess[q]) s.qsess[q] = {}; s.qsess[q][r.session_id || "?"] = 1; }
        }
      } else if (t === "client_error") {
        var ek = String(m.kind || "js") + " · " + String(m.msg || "").slice(0, 80);
        var eo = s.err[ek] || (s.err[ek] = { n: 0, sess: {} });
        eo.n += 1; eo.sess[r.session_id || "?"] = 1;
      } else if (t === "outbound_click") {
        var mo = m.mall || m.target_host || "기타";
        s.out[mo] = (s.out[mo] || 0) + 1;
        var af = String(m.aff || "none");
        s.aff[af] = (s.aff[af] || 0) + 1;
      }
    });
    var html = "";

    var errKeys = Object.keys(s.err);
    if (errKeys.length) {
      var errRows = errKeys.map(function (k) { return [k, s.err[k]]; })
        .sort(function (a, b) { return (Object.keys(b[1].sess).length - Object.keys(a[1].sess).length) || (b[1].n - a[1].n); }).slice(0, 8);
      var maxE = 1, totalE = 0, sessE = {};
      errRows.forEach(function (p) { var n = Object.keys(p[1].sess).length; if (n > maxE) maxE = n; });
      errKeys.forEach(function (k) { totalE += s.err[k].n; Object.keys(s.err[k].sess).forEach(function (x) { sessE[x] = 1; }); });
      html += sec("자동 감지 오류 (오늘)",
        '<div style="font-size:11.5px;color:var(--muted);margin:-2px 0 8px;line-height:1.5;">총 ' + totalE.toLocaleString("ko-KR") + '건 · 영향 세션 ' + Object.keys(sessE).length + '개 · 종류 ' + errKeys.length + '개</div>' +
        errRows.map(function (p) { return barRow(p[0], (Object.keys(p[1].sess).length / maxE) * 100, p[1].n + "건 / " + Object.keys(p[1].sess).length + "세션"); }).join(""));
    } else {
      html += sec("자동 감지 오류 (오늘)", emptyLine("감지된 오류가 없습니다."));
    }

    var qTop = Object.keys(s.qsess).map(function (k) { return [k, Object.keys(s.qsess[k]).length]; })
      .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10);
    html += sec("상위 검색어 TOP 10 (고유 세션 기준)",
      qTop.length ? qTop.map(function (p) { return barRow(p[0], (p[1] / qTop[0][1]) * 100, p[1] + "명"); }).join("") : emptyLine("직접 입력한 검색어가 없습니다."));

    var chipTop = sortedPairs(s.chip, 10);
    html += sec("많이 누른 카테고리 TOP 10",
      chipTop.length ? chipTop.map(function (p) { return barRow(catPath(p[0]) || "(빈 값)", (p[1] / chipTop[0][1]) * 100, p[1] + "회"); }).join("") : emptyLine("카테고리 클릭 기록이 없습니다."));

    var dk = Object.keys(s.dwell);
    if (dk.length) {
      var maxSec = 1;
      dk.forEach(function (k) { if (s.dwell[k].sec > maxSec) maxSec = s.dwell[k].sec; });
      html += sec("탭별 평균 체류시간",
        dk.sort(function (a, b) { return s.dwell[b].sec - s.dwell[a].sec; }).map(function (k) {
          var d = s.dwell[k], avg = Math.round(d.sec / Math.max(1, d.n));
          return barRow(TAB_LABEL[k] || k, (d.sec / maxSec) * 100, avg + "초 · " + d.n + "회");
        }).join(""));
    }

    var mapTop = sortedPairs(s.map, 6);
    if (mapTop.length) html += sec("지도에서 누른 것", mapTop.map(function (p) { return barRow(p[0], (p[1] / mapTop[0][1]) * 100, p[1] + "회"); }).join(""));

    var calTop = sortedPairs(s.cal, 6);
    if (calTop.length) html += sec("캘린더에서 누른 것", calTop.map(function (p) { return barRow(p[0], (p[1] / calTop[0][1]) * 100, p[1] + "회"); }).join(""));

    var sortTop = sortedPairs(s.sort, 6);
    if (sortTop.length) {
      html += sec("정렬·예산 변경", sortTop.map(function (p) {
        var label = { pop: "인기순", hot: "할인율", low: "낮은가격", high: "높은가격", reco: "추천순", budget: "예산 적용", budget_reset: "예산 해제" }[p[0]] || p[0];
        return barRow(label, (p[1] / sortTop[0][1]) * 100, p[1] + "회");
      }).join(""));
    }

    var outTop = sortedPairs(s.out, 8);
    if (outTop.length) html += sec("나가는 링크(몰) TOP 8", outTop.map(function (p) { return barRow(p[0], (p[1] / outTop[0][1]) * 100, p[1] + "회"); }).join(""));

    var affPairs = sortedPairs(s.aff, 8);
    if (affPairs.length) {
      var affTot = 0, affPaid = 0;
      affPairs.forEach(function (p) { affTot += p[1]; if (p[0] !== "none") affPaid += p[1]; });
      var affPct = affTot ? Math.round((affPaid / affTot) * 100) : 0;
      html += sec("나가는 링크 제휴 비율",
        '<div style="font-size:11.5px;color:var(--muted);margin:-2px 0 8px;line-height:1.5;">제휴 <b style="color:var(--text);">' + affPct + '%</b> · ' + affPaid.toLocaleString("ko-KR") + ' / ' + affTot.toLocaleString("ko-KR") + '회</div>' +
        affPairs.map(function (p) { return barRow(p[0] === "none" ? "비제휴" : p[0], (p[1] / affPairs[0][1]) * 100, p[1] + "회"); }).join(""));
    }

    var maleN = Number(s.modes.male) || 0, femaleN = Number(s.modes.female) || 0, modeN = maleN + femaleN;
    if (modeN > 0) {
      var fp = Math.round((femaleN / modeN) * 100), mp = 100 - fp;
      html += sec("남성 · 여성 모드 비율",
        '<div style="display:flex;height:9px;border-radius:999px;overflow:hidden;background:var(--surface-2);">' +
          '<i style="display:block;height:100%;width:' + mp + '%;background:#3b6ef5;"></i>' +
          '<i style="display:block;height:100%;width:' + fp + '%;background:#e0568a;"></i></div>' +
        '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:8px;font-size:12px;">' +
          '<span style="color:#3b6ef5;font-weight:800;">남성 ' + mp + '% <span style="color:var(--muted);font-weight:600;font-size:11px;">' + maleN.toLocaleString("ko-KR") + '건</span></span>' +
          '<span style="color:#e0568a;font-weight:800;">여성 ' + fp + '% <span style="color:var(--muted);font-weight:600;font-size:11px;">' + femaleN.toLocaleString("ko-KR") + '건</span></span>' +
        '</div>' +
        '<div style="margin-top:6px;font-size:10.5px;color:var(--muted);line-height:1.5;">체류·클릭·세션 이벤트의 모드 기준입니다(모드 미기록 ' + (evs.length - modeN).toLocaleString("ko-KR") + '건).</div>');
    }
    return html;
  }

  function render() {
    var b = $("kdStatsBody");
    if (!b || !rows) return;
    var rg = range();
    var sessions = buildSessions(rows);
    var t = aggregate(sessions, rg.today, showAll);
    var y = aggregate(sessions, rg.yest, showAll);
    var tAll = aggregate(sessions, rg.today, true);
    var html = '<div class="kdst">';

    html += '<div><div class="kdst-top"><p class="kdst-period">오늘 <b>' + mmdd(rg.today) + ' (' + wd(rg.today) + ')</b> 00:00 ~ ' + hhmm(rg.now) +
      ' <span>· 어제 ' + mmdd(rg.yest) + ' (' + wd(rg.yest) + ') 00:00 ~ 23:59 · 매일 00:00(KST) 초기화</span></p>' +
      '<div class="kdst-seg">' +
      '<button type="button" data-act="inc" data-inc="0"' + (showAll ? '' : ' class="on"') + '>실사용</button>' +
      '<button type="button" data-act="inc" data-inc="1"' + (showAll ? ' class="on"' : '') + '>전체</button>' +
      '</div></div>';

    html += '<div class="kdst-kpis">' +
      kpi(showAll ? "방문 UV" : "실사용 UV", t.uv, y.uv) +
      kpi("페이지뷰", t.pv, y.pv) +
      kpi("외부 클릭", t.clicks, y.clicks) +
      kpi("제휴 클릭", t.aff, y.aff) +
      '</div>';

    var excl = { bot: 0, device: 0, qa: 0, no_pv: 0 };
    tAll.list.forEach(function (s) { if (excl[s.kind] != null) excl[s.kind] += 1; });
    var exN = excl.bot + excl.device + excl.qa + excl.no_pv;
    var exTxt = [];
    if (excl.bot) exTxt.push("봇 " + excl.bot);
    if (excl.device) exTxt.push("상시기기 " + excl.device);
    if (excl.qa) exTxt.push("내부 QA " + excl.qa);
    if (excl.no_pv) exTxt.push("PV 0 " + excl.no_pv);
    if (showAll) {
      html += '<p class="kdst-note"><b>전체</b> = 시드만 뺀 원시 수치 · 오늘 ' + tAll.list.length + '세션(봇·상시기기·내부 QA 포함) · ▲▼는 어제 하루 전체와 비교</p>';
    } else {
      html += '<p class="kdst-note"><b>실사용</b> 기준 · 봇·상시 확인 기기·내부 QA·PV 0 세션 제외' +
        (exN ? ' · 오늘 제외 ' + exN + '세션(' + exTxt.join(" · ") + ')' : ' · 오늘 제외된 세션 없음') + ' · ▲▼는 어제 하루 전체와 비교</p>';
    }
    html += '</div>';

    // ── 어디서 들어왔나
    var srcMap = {};
    Object.keys(t.bySrc).forEach(function (k) { srcMap[k] = { label: t.bySrc[k].label, t: t.bySrc[k].uv, y: 0 }; });
    Object.keys(y.bySrc).forEach(function (k) {
      if (srcMap[k]) srcMap[k].y = y.bySrc[k].uv;
      else srcMap[k] = { label: y.bySrc[k].label, t: 0, y: y.bySrc[k].uv };
    });
    var srcArr = Object.keys(srcMap).map(function (k) { return srcMap[k]; }).sort(function (a, b) { return (b.t - a.t) || (b.y - a.y); });
    var srcShow = srcArr.slice(0, 8), rest = srcArr.slice(8);
    if (rest.length) {
      var rt = 0, ry = 0;
      rest.forEach(function (r) { rt += r.t; ry += r.y; });
      srcShow.push({ label: "그 외 " + rest.length + "곳", t: rt, y: ry });
    }
    var maxSrc = 1;
    srcShow.forEach(function (r) { if (r.t > maxSrc) maxSrc = r.t; if (r.y > maxSrc) maxSrc = r.y; });
    html += '<section><div class="kdst-sec-h"><h4>어디서 들어왔나</h4>' +
      '<span class="kdst-legend"><i></i>오늘<i class="y"></i>어제</span></div>' +
      (srcShow.length ? srcShow.map(function (r) { return srcRow(r, maxSrc); }).join("") : '<div class="kdst-empty">들어온 세션이 아직 없어요.</div>') +
      '</section>';

    // ── 누가 들어왔나 (세션 타임라인)
    var tl = (dayTab === "today" ? t.list : y.list).slice().sort(function (a, b) { return b.t0 - a.t0; });
    html += '<section><div class="kdst-sec-h"><h4>누가 들어왔나</h4>' +
      '<div class="kdst-seg">' +
      '<button type="button" data-act="day" data-day="today"' + (dayTab === "today" ? ' class="on"' : '') + '>오늘 ' + t.uv + '</button>' +
      '<button type="button" data-act="day" data-day="yest"' + (dayTab === "yest" ? ' class="on"' : '') + '>어제 ' + y.uv + '</button>' +
      '</div></div>';
    if (!tl.length) {
      html += '<div class="kdst-empty">' + (dayTab === "today" ? ("오늘은 아직 " + (showAll ? "방문" : "실사용 방문") + "이 없어요." + (y.uv ? "<br>어제는 " + y.uv + "명 들어왔어요." : "")) : "어제는 방문이 없었어요.") +
        (!showAll ? "<br>봇·내부까지 보려면 위 [전체]를 눌러 보세요." : "") + '</div>';
    } else {
      html += '<div class="kdst-list">' + tl.map(sessCard).join("") + '</div>';
    }
    html += '</section>';

    // ── 자세히 보기 (기존 지표 유지)
    html += '<details class="kdst-more"><summary>자세히 보기 · 인기 검색어 · 카테고리 · 오류' + (showAll ? " (전체)" : "") + '</summary>' +
      '<div style="padding-top:8px;">' + extrasHtml(t.list) + '</div></details>';

    html += '<div class="kdst-foot"><span>익명 세션 기준 · 개인정보 없음 · 마지막 갱신 <b>' + hhmmss(rowsAt) + '</b></span>' +
      '<button type="button" class="kdst-rf" data-act="refresh">새로고침</button></div>';
    html += '</div>';
    b.innerHTML = html;
  }

  function load() {
    if (busy) return;
    busy = true;
    var b = $("kdStatsBody");
    if (b && !rows) b.innerHTML = '<div class="kdst-empty">집계 중…</div>';
    fetchRows().then(function (rr) {
      rows = rr || [];
      rowsAt = Date.now();
      render();
    }).catch(function (e) {
      if (b) b.innerHTML = '<div class="kdst-empty">통계를 불러오지 못했습니다.<br><span style="font-size:11px;">' + esc(e && e.message ? e.message : e) + '</span></div>';
    }).then(function () { busy = false; });
  }

  function bindBody() {
    var b = $("kdStatsBody");
    if (!b || b.getAttribute("data-kdst-bound") === "1") return;
    b.setAttribute("data-kdst-bound", "1");
    b.addEventListener("click", function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (!t) return;
      var act = t.getAttribute("data-act");
      if (act === "inc") {
        showAll = t.getAttribute("data-inc") === "1";
        try { localStorage.setItem("kdst_inc", showAll ? "1" : "0"); } catch (e) {}
        if (rows) render();
      } else if (act === "day") {
        dayTab = t.getAttribute("data-day") || "today";
        try { sessionStorage.setItem("kdst_day", dayTab); } catch (e2) {}
        if (rows) render();
      } else if (act === "refresh") {
        load();
      }
    });
  }

  window.openKdStats = function () {
    if (!(window.kdIsAdmin && window.kdIsAdmin())) return;
    var m = $("kdStatsModal");
    if (m) m.classList.add("open");
    bindBody();
    load();
  };
})();
