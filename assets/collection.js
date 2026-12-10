/* ==========================================================================
   KIDULT DROP · 시리즈 도감 (assets/collection.js)  —  2026-12-11

   · 시리즈/상품 식별자는 data/collection.json 에 있고, 값은 전부 "지금" 카탈로그
     실시간 검색(/api/search)에서 확인한 실제 상품입니다. 저장해 둔 가짜 시세는 없습니다.
   · 보유 등록(수집일·구매가)은 localStorage(kd_collex_v1)에 남습니다.
   · 공유 카드는 이 브라우저에서 캔버스로 그려 PNG 로 만들고, 서버(D1)에 보관한 뒤
     /card/{id} 의 og:image(=/api/card-img/{id}.png)로 그대로 뜨게 합니다.
   ========================================================================== */
(function () {
  "use strict";

  var DATA_URL = "data/collection.json";
  var ST_KEY = "kd_collex_v1";
  var CACHE_KEY = "kd_collex_cache_v1";
  var PRICE_TTL = 10 * 60 * 1000; // 10분
  var MEM = {};
  var DATA = null;
  var dataPromise = null;
  var view = "list";        // list | series
  var curSeries = null;
  var hidden = [];          // [{el, disp}] 도감 모드에서 숨긴 요소 복원용
  var openSeq = 0;

  /* ── 작은 도구 ─────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc2(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function money(n) {
    var v = Math.round(Number(n) || 0);
    return v ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "원" : "";
  }
  function toast(msg) {
    try { if (typeof window.showToast === "function") { window.showToast(msg); return; } } catch (e) {}
    try { console.log("[도감]", msg); } catch (e2) {}
  }
  function todayISO() {
    var d = new Date();
    var off = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - off).toISOString().slice(0, 10);
  }
  function ymd(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    return m ? m[1] + "." + m[2] + "." + m[3] : "";
  }
  function mmdd(iso) {
    var m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(iso || ""));
    return m ? Number(m[1]) + "." + m[2] : "";
  }
  function dayDiff(a, b) {
    var d1 = Date.parse(String(a) + "T00:00:00");
    var d2 = Date.parse(String(b) + "T00:00:00");
    if (!isFinite(d1) || !isFinite(d2)) return 0;
    return Math.max(0, Math.round((d2 - d1) / 86400000));
  }
  function jget(url) {
    return fetch(url, { headers: { accept: "application/json" } }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function norm(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/[^0-9a-z\uac00-\ud7a3]/g, "");
  }

  /* ── 저장(localStorage) ────────────────────────────────────── */
  function loadState() {
    var st = { v: 1, series: {} };
    try {
      var raw = localStorage.getItem(ST_KEY);
      var obj = raw ? JSON.parse(raw) : null;
      if (obj && obj.series && typeof obj.series === "object") st = obj;
    } catch (e) {}
    return st;
  }
  var state = loadState();
  function saveState() {
    try { localStorage.setItem(ST_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function seriesState(id) {
    if (!state.series[id]) state.series[id] = { start: "", items: {} };
    if (!state.series[id].items) state.series[id].items = {};
    return state.series[id];
  }
  function isOwned(id, key) {
    var s = state.series[id];
    return !!(s && s.items && s.items[key] && s.items[key].o);
  }
  function ownedEntries(id) {
    var s = state.series[id];
    if (!s || !s.items) return [];
    return Object.keys(s.items).filter(function (k) { return s.items[k] && s.items[k].o; }).map(function (k) { return s.items[k]; });
  }

  function loadCache(id) {
    try {
      var all = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
      return (all && all[id]) || null;
    } catch (e) { return null; }
  }
  function saveCache(id, items) {
    try {
      var all = {};
      try { all = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") || {}; } catch (e) {}
      var slim = { at: Date.now(), items: {} };
      Object.keys(items).forEach(function (k) {
        var it = items[k];
        if (!it) return;
        slim.items[k] = { now: Number(it.now) || 0, id: it.id, title: it.title, thumb: it.thumbUrl || it.thumb || "", malls: (it.malls || []).length };
      });
      all[id] = slim;
      localStorage.setItem(CACHE_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  /* ── 시리즈 데이터 불러오기 ───────────────────────────────── */
  function ensureData() {
    if (DATA) return Promise.resolve(DATA);
    if (dataPromise) return dataPromise;
    dataPromise = jget(DATA_URL).then(function (d) {
      DATA = d && d.series ? d : { series: [] };
      return DATA;
    }).catch(function (e) {
      dataPromise = null;
      throw e;
    });
    return dataPromise;
  }
  function findSeries(id) {
    if (!DATA) return null;
    for (var i = 0; i < DATA.series.length; i++) if (DATA.series[i].id === id) return DATA.series[i];
    return null;
  }
  function findByPid(pid) {
    if (!DATA) return null;
    for (var i = 0; i < DATA.series.length; i++) {
      var s = DATA.series[i];
      for (var j = 0; j < s.slots.length; j++) {
        if (s.slots[j].pid === pid) return { series: s, slot: s.slots[j] };
      }
    }
    return null;
  }
  function matchTitle(list, title) {
    var want = norm(title);
    if (!want) return null;
    var i, it, t;
    for (i = 0; i < list.length; i++) {
      it = list[i];
      if (!it || !it.id) continue;
      t = norm(it.title);
      if (t === want) return it;
    }
    for (i = 0; i < list.length; i++) {
      it = list[i];
      if (!it || !it.id) continue;
      t = norm(it.title);
      if (want.length >= 6 && (t.indexOf(want) >= 0 || want.indexOf(t) >= 0)) return it;
    }
    return null;
  }

  function enc(v) { return encodeURIComponent(String(v == null ? "" : v)); }

  // 상품 id → 없으면 '정확히 같은 이름'만 인정합니다. 비슷한 다른 상품의 가격을
  // 이 칸에 붙이면 시세가 거짓이 되므로, 애매하면 비워 둡니다.
  function pickItem(list, pid, title) {
    if (!Array.isArray(list) || !list.length) return null;
    var i, it;
    if (pid) {
      for (i = 0; i < list.length; i++) if (list[i] && list[i].id === pid) return list[i];
    }
    var want = norm(title);
    if (!want) return null;
    for (i = 0; i < list.length; i++) {
      it = list[i];
      if (it && it.id && norm(it.title) === want) return it;
    }
    for (i = 0; i < list.length; i++) {
      it = list[i];
      if (!it || !it.id) continue;
      var t = norm(it.title);
      if (want.length >= 8 && (t.indexOf(want) === 0 || want.indexOf(t) === 0)) return it;
    }
    return null;
  }

  function pool(list, limit, fn) {
    var i = 0, running = 0;
    return new Promise(function (resolve) {
      if (!list.length) return resolve();
      function next() {
        if (i >= list.length && running === 0) return resolve();
        while (running < limit && i < list.length) {
          (function (job) {
            running++;
            Promise.resolve().then(function () { return fn(job); }).catch(function () {}).then(function () {
              running--; next();
            });
          })(list[i++]);
        }
      }
      next();
    });
  }

  function resolveSeries(s, force) {
    var mem = MEM[s.id];
    if (!force && mem && Date.now() - mem.at < PRICE_TTL) return Promise.resolve(mem);
    var started = Date.now();
    var items = {};
    var missing = s.slots.slice();

    // 1차: 시리즈 대표 검색 한 번으로 대부분의 칸을 채웁니다(빠를 때).
    return jget("/api/search?q=" + enc(s.q) + "&page=1").catch(function () { return null; }).then(function (res) {
      var list = (res && res.items) || [];
      if (list.length) {
        missing = [];
        s.slots.forEach(function (sl) {
          var it = pickItem(list, sl.pid, sl.title);
          if (it) items[sl.key] = it; else missing.push(sl);
        });
      }
      // 2차: 빠진 칸은 상품명 그대로 한 번씩 더 확인합니다(동시 3개).
      return pool(missing, 3, function (sl) {
        if (Date.now() - started > 12000) return;
        return jget("/api/search?q=" + enc(sl.title) + "&page=1").then(function (r) {
          var it = pickItem((r && r.items) || [], sl.pid, sl.title);
          if (it) items[sl.key] = it;
        });
      });
    }).then(function () {
      var out = { at: Date.now(), items: items };
      MEM[s.id] = out;
      saveCache(s.id, items);
      return out;
    });
  }

  /* ── 계산 ─────────────────────────────────────────────────── */
  function stats(s) {
    var st = state.series[s.id] || { items: {} };
    var items = st.items || {};
    var total = s.slots.length;
    var owned = 0, value = 0, base = 0, priced = 0, missing = 0;
    var cache = loadCache(s.id);
    var rows = [];
    s.slots.forEach(function (sl) {
      var rec = items[sl.key];
      if (!rec || !rec.o) return;
      owned++;
      var ci = (MEM[s.id] && MEM[s.id].items && MEM[s.id].items[sl.key]) || (cache && cache.items && cache.items[sl.key]) || null;
      var now = ci ? Number(ci.now) || 0 : 0;
      var b = Number(rec.b) || 0;
      if (now > 0) { value += now; priced++; } else { missing++; }
      if (!b) b = now;
      base += b;
      rows.push({ key: sl.key, name: sl.name, date: rec.d || "", buy: b, now: now });
    });
    rows.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var pct = total ? Math.round((owned / total) * 100) : 0;
    var start = st.start || (rows.length && rows[0].date) || "";
    var end = todayISO();
    var days = start ? dayDiff(start, end) + 1 : 0;
    var upPct = (base > 0 && value > base) ? Math.round(((value - base) / base) * 100) : 0;
    if (upPct === 0 && base > 0 && value > base) upPct = 1; // 0.4% 같은 상승도 0%로 보이지 않게
    return {
      total: total, owned: owned, pct: pct, value: value, base: base, priced: priced,
      missing: missing, rows: rows, start: start, end: end, days: days, upPct: upPct,
      cacheAt: cache ? cache.at : 0
    };
  }

  /* ── 숨김/복원 ────────────────────────────────────────────── */
  var HIDE_SEL = [".top3-sec", "#list", "#liveMoreWrap", ".list-meta", "#favHead", "#favTracker", "#usedBar", "#subchips", "#subsubchips", "#affMatchWrap", ".footer-bar"];
  function hideListChrome() {
    hidden = [];
    HIDE_SEL.forEach(function (sel) {
      var el = document.querySelector(sel);
      if (!el) return;
      hidden.push({ el: el, disp: el.style.display });
      el.style.display = "none";
    });
  }
  function restoreListChrome() {
    hidden.forEach(function (h) { try { h.el.style.display = h.disp || ""; } catch (e) {} });
    hidden = [];
  }

  function inCollex() {
    var sec = $("kdCollex");
    return !!(sec && sec.classList.contains("open"));
  }

  window.kdCollexOpen = function (seriesId) {
    ensureData().then(function () {
      try { if (window.kdCloseMap) window.kdCloseMap(); } catch (e) {}
      try { if (window.kdCalClose) window.kdCalClose(); } catch (e2) {}
      var sec = $("kdCollex");
      if (!sec) return;
      if (!sec.classList.contains("open")) {
        hideListChrome();
        sec.classList.add("open");
        try { document.documentElement.classList.add("collex-mode"); } catch (e3) {}
        try { document.querySelectorAll(".chips .chip").forEach(function (c) { c.classList.remove("active"); }); } catch (e4) {}
      }
      try { if (typeof window.setNavActive === "function") window.setNavActive("collex"); } catch (e5) {}
      try { history.replaceState(null, "", "#collex"); } catch (e6) {}
      if (seriesId && findSeries(seriesId)) openSeries(seriesId);
      else { view = "list"; renderList(); }
      try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e7) {}
    }).catch(function () {
      toast("도감을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요");
    });
  };

  function closeCollex() {
    if (!inCollex()) return;
    var sec = $("kdCollex");
    if (sec) sec.classList.remove("open");
    try { document.documentElement.classList.remove("collex-mode"); } catch (e) {}
    restoreListChrome();
    view = "list";
    try { if (history.replaceState && location.hash === "#collex") history.replaceState(null, "", location.pathname + location.search); } catch (e2) {}
  }
  window.kdCollexClose = closeCollex;

  /* ── 화면: 시리즈 목록 ────────────────────────────────────── */
  function renderList() {
    view = "list";
    curSeries = null;
    var wrap = $("kdCollexBody");
    if (!wrap || !DATA) return;

    var totalOwned = 0, totalSlots = 0, valueSum = 0, priced = 0, cachedSeries = 0;
    DATA.series.forEach(function (s) {
      var st = stats(s);
      totalOwned += st.owned; totalSlots += st.total;
      if (st.cacheAt) { cachedSeries++; valueSum += st.value; if (st.priced) priced++; }
    });

    var female = false;
    try { female = !!(window.kdFemaleMode && window.kdFemaleMode()); } catch (e) {}
    var list = DATA.series.slice();
    // 지금 보고 있는 모드에서 자주 찾는 시리즈를 위로 (같은 순서 안에서는 원래 순서 유지)
    list.sort(function (a, b) {
      var am = a.mode === (female ? "female" : "male") ? 0 : 1;
      var bm = b.mode === (female ? "female" : "male") ? 0 : 1;
      return am - bm;
    });

    var html = ''
      + '<div class="kdx-head">'
      + '  <div class="kdx-head-row"><div>'
      + '    <div class="kdx-eyebrow">MY COLLECTION</div>'
      + '    <h2 class="kdx-title">내 도감</h2>'
      + '  </div></div>'
      + '  <p class="kdx-sub">가지고 있는 키덜트를 한 칸씩 채워 보세요. 채운 만큼 <b>완성도</b>와 <b>내 보유 시세</b>가 계산되고, 그대로 카드로 만들어 공유할 수 있어요.</p>'
      + '</div>'
      + '<div class="kdx-summary">'
      + '  <div class="kdx-sum-cell"><span class="kdx-sum-lab">보유</span><span class="kdx-sum-val">' + totalOwned + '<small> / ' + totalSlots + '점</small></span></div>'
      + '  <div class="kdx-sum-cell"><span class="kdx-sum-lab">시리즈</span><span class="kdx-sum-val">' + DATA.series.length + '<small>개</small></span></div>'
      + '  <div class="kdx-sum-cell"><span class="kdx-sum-lab">확인한 시세</span><span class="kdx-sum-val">' + (cachedSeries ? money(valueSum) : '—') + '</span></div>'
      + '</div>'
      + '<div class="kdx-list">';

    list.forEach(function (s) {
      var st = stats(s);
      var thumb = (s.slots[0] && s.slots[0].thumb) || "";
      var valueTxt = st.cacheAt && st.priced ? money(st.value) : "";
      html += ''
        + '<button class="kdx-card" type="button" data-series="' + esc2(s.id) + '">'
        + '  <img class="kdx-card-thumb" src="' + esc2(thumb) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'" />'
        + '  <span class="kdx-card-body">'
        + '    <span class="kdx-card-name">' + esc2(s.name) + '</span>'
        + '    <span class="kdx-card-tag">' + esc2(s.tag || "") + '</span>'
        + '    <span class="kdx-card-line"><span class="kdx-bar"><i style="width:' + st.pct + '%"></i></span>'
        + '      <span class="kdx-card-count"><b>' + st.owned + '</b> / ' + st.total + ' · ' + st.pct + '%</span></span>'
        + '    <span class="kdx-card-foot">'
        + '      <span class="kdx-card-money' + (valueTxt ? '' : ' muted') + '">' + (valueTxt || (st.owned ? "시세 확인 전" : "아직 비어 있어요")) + '</span>'
        + '      <span>' + (st.upPct > 0 ? '<span class="kdx-up">+' + st.upPct + '%</span>' : (st.cacheAt ? '오늘 시세' : '도감 열기 ›')) + '</span>'
        + '    </span>'
        + '  </span>'
        + '</button>';
    });

    html += '</div>';
    if (!DATA.series.length) {
      html = '<div class="kdx-empty"><p>도감을 준비하고 있어요.</p></div>';
    }
    wrap.innerHTML = html;

    wrap.querySelectorAll("[data-series]").forEach(function (b) {
      b.addEventListener("click", function () { openSeries(b.getAttribute("data-series")); });
    });
  }

  // 영수증 줄(기간·시세·상승률·확인 중) — 화면 갱신 때도 같은 HTML 을 다시 씁니다.
  function receiptRowsHtml(st) {
    var out = ''
      + '<div class="kdx-row" data-row="period"><span>수집 기간</span><b>'
      + (st.start ? ymd(st.start) + ' ~ ' + mmdd(st.end) + ' · ' + st.days + '일' : '보유 등록 전')
      + ' <button class="kdx-datebtn" type="button" id="kdcStartBtn" aria-label="수집 시작일 바꾸기">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.6h17M8.2 3.4v3.2M15.8 3.4v3.2"/></svg>'
      + '</button></b></div>'
      + '<div class="kdx-row" data-row="value"><span>내 보유 시세</span><b class="big">' + (st.priced ? money(st.value) : (st.owned ? '확인 중' : '—')) + '</b></div>';
    if (st.upPct > 0) {
      out += '<div class="kdx-row" data-row="up"><span>기준가 대비</span><b><span class="kdx-up">+' + st.upPct + '%</span></b></div>';
    }
    if (st.missing > 0) {
      out += '<div class="kdx-row" data-row="missing"><span>시세 확인 중</span><b>' + st.missing + '점</b></div>';
    }
    return out;
  }

  /* ── 화면: 시리즈 상세 ────────────────────────────────────── */
  function renderSeries(s) {
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    var seq = ++openSeq;
    var st = stats(s);

    var rows = receiptRowsHtml(st);

    var html = ''
      + '<button class="kdx-back" type="button" id="kdcBack">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>내 도감</button>'
      + '<div class="kdx-series-head"><h2 class="kdx-series-name">' + esc2(s.name) + '</h2>'
      + '<p class="kdx-series-tag">' + esc2(s.tag || '') + '</p></div>'
      + '<div class="kdx-receipt">'
      + '  <div class="kdx-receipt-top"><span class="kdx-count">' + st.owned + '<small> / ' + st.total + '</small></span>'
      + '    <span class="kdx-pct">' + st.pct + '%</span></div>'
      + '  <div class="kdx-bar"><i style="width:' + st.pct + '%"></i></div>'
      + '  <div class="kdx-receipt-rows">' + rows + '</div>'
      + '  <div class="kdx-cta-row">'
      + '    <button class="kdx-cta" type="button" id="kdcCardBtn"' + (st.owned ? '' : ' disabled') + '>'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5.2" width="18" height="13.6" rx="3"/><path d="M3 9.4h18"/><path d="m8.4 14 2.3 2.2 4.6-4.6"/></svg>'
      + '카드 만들기 · 공유</button>'
      + '    <button class="kdx-cta ghost" type="button" id="kdcRefreshBtn" aria-label="시세 새로고침">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.2A8 8 0 1 0 18 16"/><path d="M20 4.6v6.6h-6.4"/></svg>시세</button>'
      + '  </div>'
      + (st.owned ? "" : '  <p class="kdx-note" style="margin-top:8px;">한 칸만 담으면 바로 카드로 만들 수 있어요.</p>')
      + '  <p class="kdx-note" data-note="time">보유 시세는 <b>오늘 카탈로그 최저가 합계</b>이고, 기준가는 담은 날 가격(또는 입력한 구매가)입니다. 정가보다 오른 경우에만 상승률을 표시합니다.' + (st.cacheAt ? ' · ' + hhmm(st.cacheAt) + ' 확인' : '') + '</p>'
      + '</div>'
      + '<div class="kdx-sec-head"><span class="kdx-sec-title">도감 ' + st.total + '칸</span>'
      + '<span class="kdx-sec-sub">' + (st.total - st.owned > 0 ? (st.total - st.owned) + '칸 남았어요' : '도감 완성') + '</span></div>'
      + '<div class="kdx-grid" id="kdcGrid">';

    s.slots.forEach(function (sl) {
      var rec = (state.series[s.id] && state.series[s.id].items && state.series[s.id].items[sl.key]) || null;
      var owned = !!(rec && rec.o);
      var ci = (MEM[s.id] && MEM[s.id].items && MEM[s.id].items[sl.key]) || (loadCache(s.id) && loadCache(s.id).items && loadCache(s.id).items[sl.key]) || null;
      var now = ci ? Number(ci.now) || 0 : 0;
      var thumb = (ci && ci.thumbUrl) || (ci && ci.thumb) || sl.thumb || "";
      html += ''
        + '<div class="kdx-slot" data-key="' + esc2(sl.key) + '">'
        + '  <div class="kdx-thumb" role="button" tabindex="0" data-act="open" aria-label="' + esc2(sl.name) + ' 최저가 보기">'
        + (thumb ? '<img src="' + esc2(thumb) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" />' : '')
        + (thumb ? '' : '<span class="kdx-thumb-ph">' + esc2(sl.name) + '</span>')
        + '    <button class="kdx-own' + (owned ? ' on' : '') + '" type="button" data-act="toggle" aria-label="' + (owned ? '보유 해제' : '보유 등록') + '" aria-pressed="' + (owned ? 'true' : 'false') + '">'
        + (owned
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.6 4.4 4.3L19 6.6"/></svg>'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5.6v12.8M5.6 12h12.8"/></svg>')
        + '    </button>'
        + '  </div>'
        + '  <div class="kdx-slot-name">' + esc2(sl.name) + '</div>'
        + '  <div class="kdx-slot-price' + (now ? '' : ' na') + '">' + (now ? money(now) : (owned ? '시세 확인 중' : '가격 확인 중')) + '</div>'
        + '  <div class="kdx-slot-foot">'
        + (owned
            ? '<span class="kdx-ownmeta">수집 <b>' + (rec.d ? mmdd(rec.d) : '오늘') + '</b>' + (Number(rec.b) ? ' · ' + money(rec.b) : '') + '</span>'
              + '<button class="kdx-mini edit" type="button" data-act="edit">수정</button>'
            : '<button class="kdx-mini" type="button" data-act="open">최저가 보기</button>')
        + '  </div>'
        + '</div>';
    });

    html += '</div>';
    wrap.innerHTML = html;

    var back = $("kdcBack");
    if (back) back.addEventListener("click", function () { renderList(); try { window.scrollTo({ top: 0 }); } catch (e) {} });
    var startBtn = $("kdcStartBtn");
    if (startBtn) startBtn.addEventListener("click", function () { openStartSheet(s); });
    var cardBtn = $("kdcCardBtn");
    if (cardBtn) cardBtn.addEventListener("click", function () { openCardSheet(s); });
    var refreshBtn = $("kdcRefreshBtn");
    if (refreshBtn) refreshBtn.addEventListener("click", function () { refreshSeries(s, true); });

    wrap.querySelectorAll(".kdx-slot").forEach(function (tile) {
      var key = tile.getAttribute("data-key");
      tile.addEventListener("click", function (ev) {
        var act = ev.target.closest("[data-act]");
        var a = act ? act.getAttribute("data-act") : "";
        if (a === "toggle") { ev.preventDefault(); ev.stopPropagation(); toggleOwned(s, key); return; }
        if (a === "edit") { ev.preventDefault(); ev.stopPropagation(); openEditSheet(s, key); return; }
        if (a === "open") { ev.preventDefault(); ev.stopPropagation(); openProduct(s, key); return; }
      });
      tile.addEventListener("keydown", function (ev) {
        if (ev.key !== "Enter" && ev.key !== " ") return;
        var act = ev.target.closest("[data-act='open']");
        if (!act || ev.target !== act) return;
        ev.preventDefault();
        openProduct(s, key);
      });
    });

    // 가격은 백그라운드에서 새로 확인해 조용히 갱신합니다.
    resolveSeries(s).then(function () {
      if (seq !== openSeq || !inCollex() || view !== "series" || curSeries !== s.id) return;
      updateSeriesNumbers(s);
    }).catch(function () {});
  }

  function hhmm(ts) {
    try {
      var d = new Date(ts);
      var hh = String(d.getHours()).padStart(2, "0");
      var mm = String(d.getMinutes()).padStart(2, "0");
      return (d.getMonth() + 1) + "." + String(d.getDate()).padStart(2, "0") + " " + hh + ":" + mm;
    } catch (e) { return ""; }
  }

  // 화면 전체를 다시 그리지 않고 숫자만 갱신(스크롤 위치 유지)
  function updateSeriesNumbers(s) {
    var st = stats(s);
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    var pctEl = wrap.querySelector(".kdx-pct");
    var barEl = wrap.querySelector(".kdx-receipt .kdx-bar > i");
    var cntEl = wrap.querySelector(".kdx-count");
    if (pctEl) pctEl.textContent = st.pct + "%";
    if (barEl) barEl.style.width = st.pct + "%";
    if (cntEl) cntEl.innerHTML = st.owned + '<small> / ' + st.total + '</small>';

    var rowsEl = wrap.querySelector(".kdx-receipt-rows");
    if (rowsEl) {
      rowsEl.innerHTML = receiptRowsHtml(st);
      var sb = $("kdcStartBtn");
      if (sb) sb.addEventListener("click", function () { openStartSheet(s); });
    }

    wrap.querySelectorAll(".kdx-slot").forEach(function (tile) {
      var key = tile.getAttribute("data-key");
      var ci = MEM[s.id] && MEM[s.id].items && MEM[s.id].items[key];
      if (!ci) return;
      var el = tile.querySelector(".kdx-slot-price");
      if (el && Number(ci.now) > 0) {
        el.textContent = money(ci.now);
        el.classList.remove("na");
      }
      var img = tile.querySelector(".kdx-thumb img");
      if (!img && ci.thumbUrl) {
        var ph = tile.querySelector(".kdx-thumb-ph");
        if (ph) ph.outerHTML = '<img src="' + esc2(ci.thumbUrl) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" />';
      }
    });

    var secSub = wrap.querySelector(".kdx-sec-sub");
    if (secSub) secSub.textContent = st.total - st.owned > 0 ? (st.total - st.owned) + "칸 남았어요" : "도감 완성";
    var note = wrap.querySelector('[data-note="time"]');
    if (note && st.cacheAt) {
      note.innerHTML = note.innerHTML.replace(/ · \d{1,2}\.\d{1,2} \d{1,2}:\d{2} 확인$/, "") + " · " + hhmm(st.cacheAt) + " 확인";
    }
  }

  function refreshSeries(s, showToast) {
    var btn = $("kdcRefreshBtn");
    if (btn) btn.setAttribute("disabled", "disabled");
    resolveSeries(s, true).then(function () {
      if (btn) btn.removeAttribute("disabled");
      if (view === "series" && curSeries === s.id) updateSeriesNumbers(s);
      if (showToast) toast("오늘 시세로 새로 확인했어요");
    }).catch(function () {
      if (btn) btn.removeAttribute("disabled");
      toast("시세를 새로 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요");
    });
  }

  function openSeries(id) {
    var s = findSeries(id);
    if (!s) return;
    view = "series";
    curSeries = id;
    renderSeries(s);
    try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e) {}
  }

  /* ── 보유 등록/해제 ───────────────────────────────────────── */
  function toggleOwned(s, key) {
    var st = seriesState(s.id);
    var rec = st.items[key];
    if (rec && rec.o) {
      delete st.items[key];
      saveState();
      toast("도감에서 뺐어요");
    } else {
      var ci = MEM[s.id] && MEM[s.id].items && MEM[s.id].items[key];
      var now = ci ? Number(ci.now) || 0 : 0;
      var d = todayISO();
      st.items[key] = { o: 1, d: d, b: now || 0 };
      if (!st.start) st.start = d;
      saveState();
      toast("내 도감에 담았어요 · 수집일 " + mmdd(d));
    }
    renderSeries(s);
  }

  function setOwned(s, key, on, date, buy) {
    var st = seriesState(s.id);
    if (!on) { delete st.items[key]; saveState(); return; }
    var ci = MEM[s.id] && MEM[s.id].items && MEM[s.id].items[key];
    var now = ci ? Number(ci.now) || 0 : 0;
    st.items[key] = { o: 1, d: date || todayISO(), b: Number(buy) || now || 0 };
    if (!st.start) st.start = st.items[key].d;
    saveState();
  }

  /* ── 시트: 보유 정보 수정 ─────────────────────────────────── */
  function sheetEl() {
    var el = $("kdSheet");
    if (el) return el;
    el = document.createElement("div");
    el.className = "kdx-sheet-bg";
    el.id = "kdSheet";
    el.innerHTML = '<div class="kdx-sheet" role="dialog" aria-modal="true"><div class="kdx-grab"></div><div id="kdSheetBody"></div></div>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) { if (e.target === el) closeSheet(); });
    return el;
  }
  function closeSheet() {
    var el = $("kdSheet");
    if (el) el.classList.remove("open");
    try { document.body.style.overflow = ""; } catch (e) {}
  }
  function showSheet(html) {
    var el = sheetEl();
    $("kdSheetBody").innerHTML = html;
    el.classList.add("open");
    try { document.body.style.overflow = "hidden"; } catch (e) {}
    var x = $("kdSheetX");
    if (x) x.addEventListener("click", closeSheet);
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeSheet();
  });

  function openEditSheet(s, key) {
    var sl = null;
    for (var i = 0; i < s.slots.length; i++) if (s.slots[i].key === key) sl = s.slots[i];
    if (!sl) return;
    var st = seriesState(s.id);
    var rec = st.items[key] || null;
    var owned = !!(rec && rec.o);
    var ci = MEM[s.id] && MEM[s.id].items && MEM[s.id].items[key];
    var now = ci ? Number(ci.now) || 0 : 0;
    var thumb = (ci && ci.thumbUrl) || sl.thumb || "";
    showSheet(''
      + '<div class="kdx-sheet-head"><h3 class="kdx-sheet-title">' + (owned ? "보유 정보" : "도감에 담기") + '</h3>'
      + '<button class="kdx-sheet-x" type="button" id="kdSheetX">닫기</button></div>'
      + '<div class="kdx-edit-top">'
      + (thumb ? '<img class="kdx-edit-thumb" src="' + esc2(thumb) + '" alt="" referrerpolicy="no-referrer" />' : '<span class="kdx-edit-thumb"></span>')
      + '<div><div class="kdx-edit-name">' + esc2(sl.title || sl.name) + '</div>'
      + '<div class="kdx-edit-price">' + (now ? "지금 최저가 " + money(now) : "가격 확인 중") + '</div></div></div>'
      + '<label class="kdx-field"><span class="kdx-field-lab">가지고 있어요<small>도감 칸을 채웁니다</small></span>'
      + '<span class="kdx-switch"><input type="checkbox" id="kdcOwnChk"' + (owned ? ' checked' : '') + ' /><span class="kdx-switch-track"></span></span></label>'
      + '<label class="kdx-field"><span class="kdx-field-lab">수집 날짜<small>도감에 담은 날</small></span>'
      + '<input type="date" id="kdcDateInp" value="' + esc2(rec && rec.d ? rec.d : todayISO()) + '" max="' + todayISO() + '" /></label>'
      + '<label class="kdx-field"><span class="kdx-field-lab">구매가 (선택)<small>비우면 담는 날 최저가</small></span>'
      + '<input type="number" inputmode="numeric" id="kdcBuyInp" placeholder="' + (now ? String(now) : "가격") + '" value="' + (rec && Number(rec.b) ? String(rec.b) : "") + '" /></label>'
      + '<div class="kdx-sheet-actions">'
      + '<button class="kdx-btn" type="button" id="kdcOpenProduct">최저가 보기</button>'
      + '<button class="kdx-btn primary" type="button" id="kdcSaveOwn">저장</button>'
      + '</div>');

    $("kdcOwnChk").addEventListener("change", function () {
      var on = this.checked;
      $("kdcDateInp").disabled = !on;
      $("kdcBuyInp").disabled = !on;
    });
    $("kdcOpenProduct").addEventListener("click", function () { closeSheet(); openProduct(s, key); });
    $("kdcSaveOwn").addEventListener("click", function () {
      var on = $("kdcOwnChk").checked;
      var date = $("kdcDateInp").value || todayISO();
      var buy = Number(String($("kdcBuyInp").value).replace(/[^0-9]/g, "")) || 0;
      setOwned(s, key, on, date, buy);
      closeSheet();
      renderSeries(s);
      toast(on ? "저장했어요 · 수집일 " + mmdd(date) : "도감에서 뺐어요");
    });
  }

  function openStartSheet(s) {
    var st = seriesState(s.id);
    showSheet(''
      + '<div class="kdx-sheet-head"><h3 class="kdx-sheet-title">수집 시작일</h3>'
      + '<button class="kdx-sheet-x" type="button" id="kdSheetX">닫기</button></div>'
      + '<p class="kdx-note" style="margin:0 0 12px;">가장 먼저 담은 날이 기본이에요. 실제로 모으기 시작한 날로 바꾸면 기간이 그날부터 계산됩니다.</p>'
      + '<label class="kdx-field"><span class="kdx-field-lab">시작일</span>'
      + '<input type="date" id="kdcStartInp" value="' + esc2(st.start || todayISO()) + '" max="' + todayISO() + '" /></label>'
      + '<div class="kdx-sheet-actions"><button class="kdx-btn" type="button" id="kdcStartReset">기본값</button>'
      + '<button class="kdx-btn primary" type="button" id="kdcStartSave">저장</button></div>');
    $("kdcStartSave").addEventListener("click", function () {
      var v = $("kdcStartInp").value || "";
      st.start = v;
      saveState(); closeSheet(); renderSeries(s);
    });
    $("kdcStartReset").addEventListener("click", function () {
      st.start = ""; saveState(); closeSheet(); renderSeries(s);
    });
  }

  /* ── 상품 열기(최저가 보기) ───────────────────────────────── */
  function openProduct(s, key) {
    var ci = MEM[s.id] && MEM[s.id].items && MEM[s.id].items[key];
    var sl = null;
    for (var i = 0; i < s.slots.length; i++) if (s.slots[i].key === key) sl = s.slots[i];
    if (!ci) {
      // 아직 그 시리즈 응답을 못 받았으면 상품명으로 한 번 찾아봅니다.
      if (!sl) return;
      toast("가격을 확인하고 있어요");
      jget("/api/search?q=" + encodeURIComponent(sl.title) + "&page=1").then(function (r) {
        var it = matchTitle((r && r.items) || [], sl.title);
        if (!it) { toast("지금은 판매처를 찾지 못했어요"); return; }
        MEM[s.id] = MEM[s.id] || { at: Date.now(), items: {} };
        MEM[s.id].items[key] = it;
        openProduct(s, key);
      }).catch(function () { toast("최저가를 불러오지 못했어요"); });
      return;
    }
    try {
      if (typeof window.rememberItem === "function") window.rememberItem(ci);
      if (typeof window.openDetail === "function") { window.openDetail(ci.id); return; }
    } catch (e) {}
    if (ci.url) { try { window.open(ci.url, "_blank", "noopener"); } catch (e2) {} }
  }

  /* ── 상품 상세 시트의 '내 도감에 담기' ─────────────────────── */
  function injectDetailRow() {
    var body = $("detailBody");
    if (!body) return;
    if (body.querySelector(".kdx-detail-row")) return;
    var pid = window.__kdDetailId;
    if (!pid || !DATA) return;
    var hit = findByPid(String(pid));
    if (!hit) return;
    var owned = isOwned(hit.series.id, hit.slot.key);
    var row = body.querySelector(".detail-share-row");
    if (!row) return;
    var div = document.createElement("div");
    div.className = "kdx-detail-row";
    div.innerHTML = '<button class="kdx-detail-btn' + (owned ? " on" : "") + '" type="button">'
      + (owned
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.6 4.4 4.3L19 6.6"/></svg>내 도감에 있음'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5.6v12.8M5.6 12h12.8"/></svg>내 도감에 담기')
      + '</button>';
    row.parentNode.insertBefore(div, row);
    div.querySelector("button").addEventListener("click", function () {
      var on = !isOwned(hit.series.id, hit.slot.key);
      if (on) {
        var ci = (typeof window.findItem === "function" && window.findItem(String(pid))) || null;
        var now = ci ? Number(ci.now) || 0 : 0;
        var st = seriesState(hit.series.id);
        st.items[hit.slot.key] = { o: 1, d: todayISO(), b: now || 0 };
        if (!st.start) st.start = todayISO();
        saveState();
        toast("‘" + hit.series.name + "’ 도감에 담았어요");
      } else {
        var st2 = seriesState(hit.series.id);
        delete st2.items[hit.slot.key];
        saveState();
        toast("도감에서 뺐어요");
      }
      var b = this;
      b.classList.toggle("on", on);
      b.innerHTML = (on
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.6 4.4 4.3L19 6.6"/></svg>내 도감에 있음'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5.6v12.8M5.6 12h12.8"/></svg>내 도감에 담기');
      if (inCollex() && view === "series" && curSeries === hit.series.id) renderSeries(hit.series);
    });
  }

  function watchDetail() {
    var body = $("detailBody");
    if (!body || body.__kdcWatched) return;
    body.__kdcWatched = true;
    var t = 0;
    var obs = new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(injectDetailRow, 30);
    });
    obs.observe(body, { childList: true, subtree: false });
  }

  /* ── 공유 카드 그리기 ─────────────────────────────────────── */
  var FONT = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';
  var INK = "#191f28", SUB = "#6b7280", LINE = "#e9eaee", TILE = "#f5f6f8", RED = "#f04452";

  function rr(ctx, x, y, w, h, r) {
    var rad = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  function setFont(ctx, weight, size) { ctx.font = weight + " " + size + "px " + FONT; }
  function fitText(ctx, text, maxW) {
    var t = String(text || "");
    if (ctx.measureText(t).width <= maxW) return t;
    var lo = 0, hi = t.length;
    while (lo < hi) {
      var mid = Math.ceil((lo + hi) / 2);
      if (ctx.measureText(t.slice(0, mid) + "…").width <= maxW) lo = mid; else hi = mid - 1;
    }
    return t.slice(0, lo) + "…";
  }
  function wrapText(ctx, text, maxW, maxLines) {
    var words = String(text || "").split(/\s+/).filter(Boolean);
    var lines = [], cur = "";
    for (var i = 0; i < words.length; i++) {
      var next = cur ? cur + " " + words[i] : words[i];
      if (ctx.measureText(next).width <= maxW) { cur = next; continue; }
      if (cur) lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) break;
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    var joined = lines.join(" ");
    if (norm(joined) !== norm(text)) {
      lines[lines.length - 1] = fitText(ctx, lines[lines.length - 1], maxW);
    }
    return lines;
  }

  function cardPalette() {
    var female = false;
    try { female = !!(window.kdFemaleMode && window.kdFemaleMode()); } catch (e) {}
    return { accent: female ? "#e11d48" : RED };
  }

  // 카드 본문(시리즈명 → 보유 목록)을 그립니다. 측정용으로 한 번, 실제로 한 번 그려
  // 남는 세로 공간에 맞춰 가운데 정렬합니다(보유 점수가 적어도 위쪽에 몰리지 않게).
  function drawBody(ctx, s, st, fmt, pal, y, imgs, bottomLimit) {
    var vw = 1080, P = 76, W = vw - P * 2;

    // 시리즈명
    setFont(ctx, 800, 64);
    ctx.fillStyle = INK;
    var nameLines = wrapText(ctx, s.name, W, 2);
    nameLines.forEach(function (ln) { ctx.fillText(ln, P, y); y += 74; });

    // 태그
    y += 2;
    setFont(ctx, 600, 26);
    ctx.fillStyle = SUB;
    ctx.fillText(fitText(ctx, s.tag || "", W), P, y);

    // 보유 제품 사진(최대 3장) — 같은 출처 프록시(/api/img)로 받아 캔버스에 그립니다.
    // 4:5(피드)는 정보가 꽉 차므로 사진 없이 영수증답게, 9:16(스토리)에서만 사진을 넣습니다.
    if (imgs && imgs.length && (bottomLimit - y) > 1200) {
      y += 40;
      var gap = 18;
      var cell = Math.min(300, Math.floor((W - gap * (Math.min(imgs.length, 3) - 1)) / Math.min(imgs.length, 3)));
      for (var ii = 0; ii < imgs.length && ii < 3; ii++) {
        var x0 = P + ii * (cell + gap);
        ctx.save();
        rr(ctx, x0, y, cell, cell, 18);
        ctx.clip();
        ctx.fillStyle = TILE;
        ctx.fillRect(x0, y, cell, cell);
        try { ctx.drawImage(imgs[ii], x0, y, cell, cell); } catch (eImg) {}
        ctx.restore();
        ctx.strokeStyle = "#eceef1"; ctx.lineWidth = 2;
        rr(ctx, x0 + 1, y + 1, cell - 2, cell - 2, 17); ctx.stroke();
      }
      y += cell + 16;
    }

    // 완성도
    y += 96;
    setFont(ctx, 800, 104);
    ctx.fillStyle = INK;
    var big = String(st.owned);
    ctx.fillText(big, P, y);
    var bw = ctx.measureText(big).width;
    setFont(ctx, 700, 40);
    ctx.fillStyle = "#a8aeb8";
    ctx.fillText(" / " + st.total, P + bw, y);

    setFont(ctx, 800, 30);
    var pctTxt = st.pct + "%";
    var pw = ctx.measureText(pctTxt).width + 42;
    ctx.fillStyle = TILE;
    rr(ctx, vw - P - pw, y - 54, pw, 60, 30); ctx.fill();
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.fillText(pctTxt, vw - P - pw / 2, y - 12);
    ctx.textAlign = "left";

    // 진행 바
    y += 36;
    ctx.fillStyle = TILE; rr(ctx, P, y, W, 12, 6); ctx.fill();
    if (st.pct > 0) {
      ctx.fillStyle = INK;
      rr(ctx, P, y, Math.max(12, (W * st.pct) / 100), 12, 6); ctx.fill();
    }

    // 정보 줄
    y += 56;
    ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.setLineDash([7, 8]);
    ctx.beginPath(); ctx.moveTo(P, y); ctx.lineTo(vw - P, y); ctx.stroke();
    ctx.setLineDash([]);

    y += 48;
    setFont(ctx, 600, 26); ctx.fillStyle = SUB;
    ctx.fillText("수집 기간", P, y);
    setFont(ctx, 700, 26); ctx.fillStyle = INK; ctx.textAlign = "right";
    ctx.fillText(st.start ? (ymd(st.start) + " ~ " + ymd(st.end) + " · " + st.days + "일") : "보유 등록 전", vw - P, y);
    ctx.textAlign = "left";

    y += 50;
    setFont(ctx, 600, 26); ctx.fillStyle = SUB;
    ctx.fillText("내 보유 시세", P, y);
    setFont(ctx, 800, 40); ctx.fillStyle = INK; ctx.textAlign = "right";
    ctx.fillText(st.priced ? money(st.value) : "—", vw - P, y + 6);
    ctx.textAlign = "left";

    if (st.upPct > 0) {
      // 오를 때만 표기합니다(하락·보합은 아무 표시도 하지 않음).
      y += 48;
      setFont(ctx, 700, 25); ctx.fillStyle = pal.accent; ctx.textAlign = "right";
      ctx.fillText("기준가 대비 +" + st.upPct + "%", vw - P, y);
      ctx.textAlign = "left";
    }

    // 보유 목록
    y += 54;
    ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.setLineDash([7, 8]);
    ctx.beginPath(); ctx.moveTo(P, y); ctx.lineTo(vw - P, y); ctx.stroke();
    ctx.setLineDash([]);

    y += 42;
    setFont(ctx, 700, 20); ctx.fillStyle = "#9aa1ab";
    ctx.fillText("보유 " + st.owned + "점", P, y);
    y += 8;

    var hardMax = fmt === "story" ? 10 : 6;
    var room = (bottomLimit || 99999) - y;
    var bySpace = Math.floor((room - 150) / 52);
    var maxRows = Math.max(1, Math.min(hardMax, bySpace));
    var rows = st.rows.slice(0, maxRows);
    rows.forEach(function (r) {
      y += 52;
      setFont(ctx, 600, 25); ctx.fillStyle = INK;
      var priceTxt = r.now > 0 ? money(r.now) : "확인 중";
      setFont(ctx, 700, 25);
      var prW = ctx.measureText(priceTxt).width;
      setFont(ctx, 600, 25);
      var nameTxt = fitText(ctx, r.name, W - prW - 90);
      ctx.fillStyle = INK;
      ctx.fillText(nameTxt, P, y);
      var nmW = ctx.measureText(nameTxt).width;
      ctx.strokeStyle = "#dfe2e8"; ctx.lineWidth = 2; ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(P + nmW + 10, y - 8);
      ctx.lineTo(vw - P - prW - 10, y - 8);
      ctx.stroke();
      ctx.setLineDash([]);
      setFont(ctx, 700, 25);
      ctx.fillStyle = r.now > 0 ? INK : "#a8aeb8";
      ctx.textAlign = "right";
      ctx.fillText(priceTxt, vw - P, y);
      ctx.textAlign = "left";
    });
    if (st.owned > maxRows) {
      y += 44;
      setFont(ctx, 600, 22); ctx.fillStyle = "#9aa1ab";
      ctx.fillText("외 " + (st.owned - maxRows) + "점", P, y);
    }

    // 아직 비어 있는 칸 — 다음에 채울 이름(도감 완성 유도). 아래 공간이 남을 때만.
    var empty = s.slots.filter(function (sl) { return !isOwned(s.id, sl.key); }).map(function (sl) { return sl.name; });
    if (empty.length && (!bottomLimit || bottomLimit - y > 104)) {
      y += 46;
      setFont(ctx, 700, 20); ctx.fillStyle = "#9aa1ab";
      ctx.fillText("비어 있는 칸 " + empty.length, P, y);
      y += 34;
      setFont(ctx, 600, 23); ctx.fillStyle = "#b6bcc5";
      var lines = wrapText(ctx, empty.slice(0, 6).join(" · ") + (empty.length > 6 ? " 외" : ""), W, 2);
      lines.forEach(function (ln) { ctx.fillText(ln, P, y); y += 32; });
    }
    return y;
  }

  function buildCard(s, fmt, imgs) {
    var st = stats(s);
    var vw = 1080;
    var vh = fmt === "story" ? 1920 : 1350;
    var cv = document.createElement("canvas");
    cv.width = vw; cv.height = vh;
    var ctx = cv.getContext("2d");
    var pal = cardPalette();
    var P = 76;
    var W = vw - P * 2;

    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, vw, vh);
    ctx.textBaseline = "alphabetic";

    // 상단 워드마크
    var topY = fmt === "story" ? 108 : 92;
    setFont(ctx, 800, 30);
    ctx.fillStyle = INK;
    ctx.fillText("KIDULT DROP", P, topY);
    var wmW = ctx.measureText("KIDULT DROP").width;
    ctx.fillStyle = pal.accent;
    ctx.fillText(".", P + wmW - 4, topY);
    setFont(ctx, 700, 19);
    ctx.fillStyle = "#9aa1ab";
    ctx.textAlign = "right";
    ctx.fillText("COLLECTION RECEIPT", vw - P, topY - 2);
    ctx.textAlign = "left";

    var ruleTop = topY + 34;
    ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.setLineDash([7, 8]);
    ctx.beginPath(); ctx.moveTo(P, ruleTop); ctx.lineTo(vw - P, ruleTop); ctx.stroke();
    ctx.setLineDash([]);

    // 하단
    var fy = vh - (fmt === "story" ? 108 : 86);
    var ruleBottom = fy - 52;

    // 본문 높이를 재서 남는 공간의 절반만큼 아래에서 시작합니다.
    var scratch = document.createElement("canvas").getContext("2d");
    var contentTop = ruleTop + (fmt === "story" ? 96 : 84);
    var bottomLimit = ruleBottom - 26;
    var endY = drawBody(scratch, s, st, fmt, pal, contentTop, imgs, bottomLimit);
    var contentH = endY - contentTop;
    var avail = bottomLimit - contentTop;
    var startY = contentTop + Math.max(0, Math.round((avail - contentH) / 2));
    if (startY + contentH > bottomLimit) startY = Math.max(24, bottomLimit - contentH - 8);
    // 그래도 넘치면 사진을 빼고 한 번 더 그립니다(정보가 잘리는 것보다 낫습니다).
    if (startY + contentH > ruleBottom - 10) {
      startY = contentTop;
      drawBody(ctx, s, st, fmt, pal, startY, [], bottomLimit);
    } else {
      drawBody(ctx, s, st, fmt, pal, startY, imgs, bottomLimit);
    }

    ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.setLineDash([7, 8]);
    ctx.beginPath(); ctx.moveTo(P, ruleBottom); ctx.lineTo(vw - P, ruleBottom); ctx.stroke();
    ctx.setLineDash([]);
    setFont(ctx, 700, 22); ctx.fillStyle = INK;
    ctx.fillText("kidultdrop.com", P, fy);
    setFont(ctx, 600, 20); ctx.fillStyle = "#9aa1ab";
    ctx.textAlign = "right";
    ctx.fillText(ymd(st.end) + " 기준 최저가", vw - P, fy);
    ctx.textAlign = "left";

    return { canvas: cv, stats: st, fmt: fmt };
  }

  function loadCardImg(src, ms) {
    return new Promise(function (resolve) {
      var u = String(src || "").trim();
      if (!u) return resolve(null);
      var img = new Image();
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; resolve(null); } }, ms || 3000);
      img.onload = function () { if (!done) { done = true; clearTimeout(timer); resolve(img); } };
      img.onerror = function () { if (!done) { done = true; clearTimeout(timer); resolve(null); } };
      img.decoding = "async";
      img.src = /^https?:/i.test(u) ? "/api/img?url=" + encodeURIComponent(u) + "&w=420&q=80" : u;
    });
  }

  function ownedThumbs(s, st, n) {
    var out = [];
    var cache = loadCache(s.id);
    var list = st.rows.slice().reverse(); // 최근 담은 것부터
    for (var i = 0; i < list.length && out.length < n; i++) {
      var key = list[i].key;
      var ci = (MEM[s.id] && MEM[s.id].items && MEM[s.id].items[key]) || (cache && cache.items && cache.items[key]) || null;
      var sl = null;
      for (var j = 0; j < s.slots.length; j++) if (s.slots[j].key === key) sl = s.slots[j];
      var u = (ci && (ci.thumbUrl || ci.thumb)) || (sl && sl.thumb) || "";
      if (u) out.push(u);
    }
    return out;
  }

  function buildCardAsync(s, fmt) {
    var st = stats(s);
    var urls = ownedThumbs(s, st, 3);
    if (!urls.length) return Promise.resolve(buildCard(s, fmt, []));
    return Promise.all(urls.map(function (u) { return loadCardImg(u, 3000); })).then(function (imgs) {
      return buildCard(s, fmt, imgs.filter(Boolean));
    }).catch(function () { return buildCard(s, fmt, []); });
  }

  function cardMeta(s, st, fmt) {
    return {
      s: s.name,
      tag: s.tag || "",
      o: st.owned,
      t: st.total,
      p: st.pct,
      st: st.start || "",
      en: st.end,
      d: st.days,
      v: st.value,
      b: st.base,
      u: st.upPct,
      pr: st.priced,
      f: fmt
    };
  }

  /* ── 시트: 카드 미리보기/저장/공유 ────────────────────────── */
  var cardState = { fmt: "feed", built: null, building: false };
  var linkReady = null; // null=확인 전, true=공유 링크 가능, false=링크 저장소 없음

  function checkLinkReady() {
    if (linkReady !== null) return Promise.resolve(linkReady);
    return jget("/api/collection").then(function (d) {
      linkReady = !!(d && d.storage);
      return linkReady;
    }).catch(function () { linkReady = false; return false; });
  }

  function openCardSheet(s) {
    var st = stats(s);
    if (!st.owned) { toast("먼저 도감을 한 칸 채워 주세요"); return; }
    cardState.fmt = "feed";
    showSheet(''
      + '<div class="kdx-sheet-head"><h3 class="kdx-sheet-title">도감 카드</h3>'
      + '<button class="kdx-sheet-x" type="button" id="kdSheetX">닫기</button></div>'
      + '<div class="kdx-fmt" role="tablist">'
      + '<button type="button" data-fmt="feed" class="on">피드 4:5</button>'
      + '<button type="button" data-fmt="story">스토리 9:16</button>'
      + '</div>'
      + '<div class="kdx-preview-wrap"><canvas class="kdx-preview" id="kdCardCanvas"></canvas></div>'
      + '<div class="kdx-sheet-actions">'
      + '<button class="kdx-btn" type="button" id="kdCardSave">이미지 저장</button>'
      + '<button class="kdx-btn primary" type="button" id="kdCardShare">' + (linkReady === false ? "카톡 · 문자로 보내기" : "카톡 · 문자 공유") + '</button>'
      + '</div>'
      + '<p class="kdx-share-note" id="kdShareNote">' + (linkReady === false
          ? '카드 <b>이미지 파일</b>로 바로 보냅니다. 공유 링크 저장소가 연결되면 링크 미리보기에도 같은 카드가 크게 뜹니다.'
          : '공유하면 링크 미리보기에 <b>방금 만든 카드 그대로</b> 크게 뜹니다. 카톡·문자·인스타 모두 같은 이미지로 보여요.')
      + '</p>'
      + '<div class="kdx-linkrow" id="kdLinkRow" hidden><input class="kdx-linkinput" id="kdLinkInput" readonly aria-label="공유 링크" /><button class="kdx-linkcopy" type="button" id="kdLinkCopy">복사</button></div>');

    var fmtBtns = document.querySelectorAll("#kdSheetBody .kdx-fmt button");
    fmtBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        fmtBtns.forEach(function (x) { x.classList.toggle("on", x === b); });
        cardState.fmt = b.getAttribute("data-fmt");
        paintPreview(s);
      });
    });
    $("kdCardSave").addEventListener("click", function () { saveImage(s); });
    $("kdCardShare").addEventListener("click", function () { shareCard(s); });
    paintPreview(s);
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { paintPreview(s); }); } catch (e) {}
    checkLinkReady().then(function (ready) {
      var b = $("kdCardShare");
      if (!b || linkReady === true) return;
      b.textContent = ready ? "카톡 · 문자 공유" : "카톡 · 문자로 보내기";
      var n = $("kdShareNote");
      if (n && !ready) n.innerHTML = "카드 <b>이미지 파일</b>로 바로 보냅니다. 공유 링크 저장소가 연결되면 링크 미리보기에도 같은 카드가 크게 뜹니다.";
    });
  }

  function paintCanvas(cv, built) {
    cv.width = built.canvas.width;
    cv.height = built.canvas.height;
    cv.getContext("2d").drawImage(built.canvas, 0, 0);
  }

  function paintPreview(s) {
    var cv = $("kdCardCanvas");
    if (!cv) return;
    var fmt = cardState.fmt;
    var quick = buildCard(s, fmt, []);
    cardState.built = quick;
    cardState.builtFmt = fmt;
    paintCanvas(cv, quick);
    buildCardAsync(s, fmt).then(function (full) {
      if (cardState.fmt !== fmt) return;
      var cv2 = $("kdCardCanvas");
      if (!cv2 || !cv2.isConnected) return;
      cardState.built = full;
      cardState.builtFmt = fmt;
      paintCanvas(cv2, full);
    }).catch(function () {});
  }

  function canvasToBlob(cv) {
    return new Promise(function (resolve, reject) {
      try { cv.toBlob(function (b) { b ? resolve(b) : reject(new Error("blob")); }, "image/png"); }
      catch (e) { reject(e); }
    });
  }

  function saveImage(s) {
    var built = (cardState.built && cardState.builtFmt === cardState.fmt) ? cardState.built : buildCard(s, cardState.fmt, []);
    canvasToBlob(built.canvas).then(function (blob) {
      var name = fileName(s);
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = name; a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { a.remove(); URL.revokeObjectURL(url); } catch (e) {}
      }, 3000);
      toast("카드 이미지를 저장했어요");
    }).catch(function () {
      toast("이미지를 만들지 못했어요. 화면을 캡처해 주세요");
    });
  }

  function pngBlobSync(cv) {
    var d = cv.toDataURL("image/png");
    var b = atob(d.slice(d.indexOf(",") + 1));
    var u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return new Blob([u], { type: "image/png" });
  }

  function fileName(s) {
    return "kidultdrop-" + String(s.id || "dogam") + "-" + (cardState.fmt === "story" ? "story" : "feed") + ".png";
  }

  // 카드 PNG 파일을 그대로 공유합니다(카톡·문자에서 사진으로 도착).
  // 캔버스 → PNG 가 동기라서, 탭 제스처 안에서 바로 공유 시트를 띄울 수 있습니다.
  function shareFile(s) {
    var built = (cardState.built && cardState.builtFmt === cardState.fmt) ? cardState.built : buildCard(s, cardState.fmt, []);
    var file = null;
    try { file = new File([pngBlobSync(built.canvas)], fileName(s), { type: "image/png" }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
      navigator.share({ files: [file], title: s.name + " 도감", text: s.name + " 도감 카드" }).catch(function (err) {
        if (err && (err.name === "AbortError" || err.name === "NotAllowedError")) return;
        saveImage(s);
      });
      return true;
    }
    return false;
  }

  function shareCard(s) {
    // 링크 저장소가 없다고 확인됐거나 아직 모르면, 먼저 카드 이미지 파일로 보냅니다.
    // (베타처럼 저장소가 없는 환경에서 업로드를 시도해 실패하는 왕복을 만들지 않음)
    if (linkReady !== true) {
      if (!shareFile(s)) saveImage(s);
      return;
    }
    var btn = $("kdCardShare");
    if (btn) { btn.setAttribute("disabled", "disabled"); btn.textContent = "카드 준비 중…"; }
    var built = (cardState.built && cardState.builtFmt === cardState.fmt) ? cardState.built : buildCard(s, cardState.fmt, []);
    var st = built.stats;
    var meta = cardMeta(s, st, cardState.fmt);

    canvasToBlob(built.canvas).then(function (blob) {
      return new Promise(function (resolve, reject) {
        var fr = new FileReader();
        fr.onload = function () { resolve(String(fr.result || "")); };
        fr.onerror = function () { reject(new Error("read")); };
        fr.readAsDataURL(blob);
      });
    }).then(function (dataUrl) {
      if (!dataUrl || dataUrl.length > 900000) throw new Error("too_large");
      return fetch("/api/collection?card=1", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ png: dataUrl, meta: meta, w: built.canvas.width, h: built.canvas.height })
      }).then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j || {} }; }); });
    }).then(function (res) {
      var body = (res && res.body) || {};
      if (btn) { btn.removeAttribute("disabled"); btn.textContent = "카톡 · 문자 공유"; }
      if (!body.ok || !body.id) {
        if (body.error === "storage_missing") {
          linkReady = false;
          var n = $("kdShareNote");
          if (n) n.innerHTML = "공유 링크 저장소가 아직 연결되지 않아 <b>카드 이미지 파일</b>로 바로 보냅니다.";
          if (btn) btn.textContent = "카톡 · 문자로 보내기";
          if (!shareFile(s)) saveImage(s);
          return;
        }
        throw new Error(body.error || "upload");
      }
      var url = location.origin + "/card/" + body.id;
      var li = $("kdLinkInput");
      var lr = $("kdLinkRow");
      if (li && lr) { li.value = url; lr.hidden = false; }
      var cp = $("kdLinkCopy");
      if (cp) cp.addEventListener("click", function () { copyLink(url); });
      var title = s.name + " 도감 " + st.owned + "/" + st.total + " · " + st.pct + "%";
      var text = title + (st.priced ? " · 내 보유 시세 " + money(st.value) : "");
      if (navigator.share) {
        navigator.share({ title: title, text: text, url: url }).catch(function (err) {
          if (err && (err.name === "AbortError" || err.name === "NotAllowedError")) return;
          copyLink(url);
        });
      } else {
        copyLink(url);
      }
    }).catch(function (e) {
      if (btn) { btn.removeAttribute("disabled"); btn.textContent = "카톡 · 문자 공유"; }
      if (e && e.message === "too_large") { toast("카드 용량이 커서 링크를 만들지 못했어요 · 이미지 저장을 써 주세요"); return; }
      // 링크를 못 만들면 이미지 파일로라도 보냅니다(사용자가 빈손이 되지 않게).
      if (!shareFile(s)) toast("공유 링크를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요");
    });
  }

  function copyLink(url) {
    var done = function () { toast("공유 링크를 복사했어요 · 카톡·문자에 붙여넣기"); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () { fallback(); });
        return;
      }
    } catch (e) {}
    fallback();
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = url; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        document.execCommand("copy");
        ta.remove();
        done();
      } catch (e2) { toast("링크: " + url); }
    }
  }

  /* ── 부트 ─────────────────────────────────────────────────── */
  function boot() {
    watchDetail();
    checkLinkReady();
    ensureData().then(function () {
      if (location.hash === "#collex" || /[?&]collex=1/.test(location.search)) window.kdCollexOpen();
      injectDetailRow();
    }).catch(function () {});

    // 도감 모드에서 다른 탭·칩·검색을 누르면 목록 화면으로 돌아갑니다.
    var nav = $("bottomNav");
    if (nav) {
      nav.addEventListener("click", function (e) {
        var b = e.target.closest(".nav-btn");
        if (b && b.getAttribute("data-nav") !== "collex" && inCollex()) closeCollex();
      }, true);
    }
    var chips = $("chips");
    if (chips) {
      chips.addEventListener("click", function () { if (inCollex()) closeCollex(); }, true);
    }
    var q = $("q");
    if (q) q.addEventListener("focus", function () { if (inCollex()) closeCollex(); });
    // 카드 페이지처럼 밖에서 건너온 '#collex' 링크도 탭으로 이어 줍니다.
    window.addEventListener("hashchange", function () {
      if (location.hash === "#collex" && !inCollex()) window.kdCollexOpen();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  // 카드에 쓸 웹폰트를 미리 준비해 둡니다(첫 캔버스가 시스템 폰트로 그려지는 걸 방지).
  try {
    if (document.fonts && document.fonts.load) {
      document.fonts.load('800 60px "Pretendard Variable"');
      document.fonts.load('600 26px "Pretendard Variable"');
    }
  } catch (e) {}

  window.kdCollex = { open: window.kdCollexOpen, close: closeCollex, data: function () { return DATA; } };
})();
