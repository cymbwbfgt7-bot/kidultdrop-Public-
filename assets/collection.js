/* ==========================================================================
   KIDULT DROP · 내 도감 (assets/collection.js)  —  2026-12-11 전면 재구축

   무엇이 바뀌었나
   · 미리 채워진 8개 시리즈 도감을 없앴습니다. 사용자가 직접 만드는 도감만 있습니다.
   · 처음 화면: [내 도감 | 다른 사람 도감] 탭 + 큰 [+ 새 도감 만들기] + 예시 도감 1개.
   · 도감 안 [+ 상품 추가]: 국내 신품(/api/search) · 중고 3사(/api/used) · 이베이(/api/ebay)를
     동시에 조회하고, 소스 하나가 느리거나 실패해도 나머지로 계속 진행합니다(allSettled + 개별 타임아웃).
     결과가 0건이어도 '직접 입력해서 추가'로 막히지 않습니다.
   · 보유 칸은 컬러, 구하는 중(위시) 칸은 흑백/딤 + 최저가 → 누르면 키덜트드롭 최저가·중고 비교로 연결.
   · 공유 카드는 영수증이 아니라 사진 중심 컬렉션 포스터(4:5 · 9:16)입니다.

   저장 위치
   · 내 도감: 이 브라우저(localStorage kd_dogam_v2). 로그인 없이도 쓰고, 공개는 사용자가 켤 때만.
   · 공개한 도감만 D1(/api/collection?dogam=1)에 남고 '다른 사람 도감'에 실제로 뜹니다.
     가짜 유저·가짜 시세는 넣지 않습니다. 공개 목록이 비면 비었다고 그대로 보여 줍니다.
   ========================================================================== */
(function () {
  "use strict";

  var ST_KEY = "kd_dogam_v2";
  var NICK_KEY = "kd_dogam_nick";
  var EXAMPLE_URL = "data/collection.json";

  var S = null;            // 저장된 내 도감
  var EXAMPLE = null;      // 예시 도감(data/collection.json)
  var view = "list";       // list | others | detail | other
  var curId = null;        // 지금 열어 둔 내 도감 id
  var otherId = null;      // 지금 열어 둔 남의 도감 id
  var tab = "mine";        // mine | others
  var hidden = [];         // 도감 모드에서 숨긴 목록 화면 요소
  var refreshSeq = 0;
  var storageReady = null; // null=모름, true=공개 저장소 있음, false=베타 미연결

  /* ── 작은 도구 ─────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function num(v) { var n = Math.round(Number(v) || 0); return n > 0 ? n : 0; }
  function money(v) {
    var n = num(v);
    return n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "원" : "";
  }
  function comma(v) { var n = num(v); return n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : "0"; }
  function todayISO() {
    var d = new Date(), off = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - off).toISOString().slice(0, 10);
  }
  function mmdd(iso) {
    var m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(iso || ""));
    return m ? Number(m[1]) + "." + m[2] : "";
  }
  function ymd(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    return m ? m[1] + "." + m[2] + "." + m[3] : "";
  }
  function dayDiff(a, b) {
    var d1 = Date.parse(String(a) + "T00:00:00"), d2 = Date.parse(String(b) + "T00:00:00");
    if (!isFinite(d1) || !isFinite(d2)) return 0;
    return Math.max(0, Math.round((d2 - d1) / 86400000));
  }
  function hhmm(ts) {
    try {
      var d = new Date(ts);
      return (d.getMonth() + 1) + "." + String(d.getDate()).padStart(2, "0") + " " +
        String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    } catch (e) { return ""; }
  }
  function toast(msg) {
    try { if (typeof window.showToast === "function") { window.showToast(msg); return; } } catch (e) {}
    try { console.log("[도감]", msg); } catch (e2) {}
  }
  function uid(p) {
    return (p || "k") + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function norm(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/[^0-9a-z가-힣]/g, "");
  }
  function fetchJSON(url, ms) {
    var ctrl = null, timer = 0;
    try { ctrl = new AbortController(); } catch (e) { ctrl = null; }
    timer = setTimeout(function () { try { if (ctrl) ctrl.abort(); } catch (e2) {} }, ms || 9000);
    return fetch(url, { headers: { accept: "application/json" }, signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (d) { clearTimeout(timer); return d; })
      .catch(function (e) { clearTimeout(timer); throw e; });
  }

  /* ── 저장 ─────────────────────────────────────────────────── */
  function blankStore() { return { v: 2, order: [], dogams: {}, exampleHidden: false }; }
  function loadStore() {
    var st = blankStore();
    try {
      var raw = localStorage.getItem(ST_KEY);
      var obj = raw ? JSON.parse(raw) : null;
      if (obj && obj.dogams && typeof obj.dogams === "object") {
        st.dogams = obj.dogams;
        st.order = Array.isArray(obj.order) ? obj.order.filter(function (id) { return st.dogams[id]; }) : [];
        st.exampleHidden = !!obj.exampleHidden;
        // order 에 빠진 도감(예전 저장)도 살립니다.
        Object.keys(st.dogams).forEach(function (id) {
          if (st.order.indexOf(id) < 0) st.order.push(id);
        });
      }
    } catch (e) {}
    return st;
  }
  function saveStore() {
    try { localStorage.setItem(ST_KEY, JSON.stringify(S)); } catch (e) {}
  }
  function myDogams() {
    return S.order.map(function (id) { return S.dogams[id]; }).filter(Boolean);
  }
  function newDogam(title, opts) {
    opts = opts || {};
    var d = {
      id: uid("d"),
      title: String(title || "").trim().slice(0, 40) || "내 도감",
      sub: String(opts.sub || "").slice(0, 60),
      cat: String(opts.cat || "").slice(0, 12),
      catLabel: String(opts.catLabel || "").slice(0, 20),
      goal: num(opts.goal),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      published: null,
      entries: []
    };
    S.dogams[d.id] = d;
    S.order.unshift(d.id);
    saveStore();
    return d;
  }
  function touch(d) { d.updatedAt = Date.now(); saveStore(); }
  function getDogam(id) { return (id && S.dogams[id]) || null; }

  // 공개 저장소(D1)가 연결되어 있는지 한 번만 확인합니다.
  function checkStorage() {
    if (storageReady !== null) return Promise.resolve(storageReady);
    return fetchJSON("/api/collection?dogams=1&limit=1", 8000).then(function (d) {
      storageReady = !!(d && d.storage !== false);
      return storageReady;
    }).catch(function () { return false; });
  }

  /* ── 값 계산 ───────────────────────────────────────────────── */
  function entryPrice(e) {
    if (e.mkt && num(e.mkt.low)) return num(e.mkt.low);
    return num(e.price);
  }
  function stats(d) {
    var total = d.entries.length, owned = 0, value = 0, base = 0, priced = 0, wish = 0, wishPriced = 0;
    d.entries.forEach(function (e) {
      var p = entryPrice(e);
      if (e.state === "own") {
        owned++;
        if (p > 0) { value += p; priced++; }
        base += num(e.buy) || p;
      } else if (p > 0) { wish += p; wishPriced++; }
    });
    var pct = total ? Math.round((owned / total) * 100) : 0;
    var up = (base > 0 && value > base) ? Math.max(1, Math.round(((value - base) / base) * 100)) : 0;
    var dates = d.entries.map(function (e) { return e.date || ""; }).filter(Boolean).sort();
    return {
      total: total, owned: owned, pct: pct, value: value, base: base, priced: priced,
      wish: wish, wishPriced: wishPriced, up: up,
      start: dates[0] || "", days: dates[0] ? dayDiff(dates[0], todayISO()) + 1 : 0
    };
  }

  /* ── 가격 계산(중앙값 · 이상치 제거) ───────────────────────── */
  var STOP = { "레고": 1, "lego": 1, "정품": 1, "미개봉": 1, "새상품": 1, "판매": 1, "세트": 1, "박스": 1, "상품": 1, "제품": 1, "중고": 1, "가격": 1, "무료배송": 1, "한정": 1, "특가": 1, "급처": 1, "정가": 1, "할인": 1 };
  function tokens(s) {
    return String(s || "").toLowerCase().replace(/[^0-9a-z가-힣]+/g, " ").split(/\s+/)
      .filter(function (t) { return t.length >= 2 && !STOP[t]; });
  }
  // 같은 상품으로 볼 수 있는가 — 핵심 낱말 2개 이상 일치, 또는 4~6자리 모델번호가 양쪽에 같이 있을 때.
  function similar(a, b) {
    var A = tokens(a), B = tokens(b);
    if (!A.length || !B.length) return false;
    var numsA = (String(a).match(/\b\d{4,6}\b/g) || []), numsB = (String(b).match(/\b\d{4,6}\b/g) || []);
    if (numsA.length && numsB.length) {
      if (numsA.some(function (n) { return numsB.indexOf(n) >= 0; })) return true;
      if (numsA.join() !== numsB.join()) return false;
    }
    var setB = {}, hit = 0;
    B.forEach(function (t) { setB[t] = 1; });
    A.forEach(function (t) { if (setB[t]) hit++; });
    return hit >= Math.min(2, A.length) && hit > 0;
  }
  function median(arr) {
    if (!arr || !arr.length) return 0;
    var a = arr.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
  }
  // 미끼가·호환품·부속품처럼 자릿수가 다른 값을 걷어냅니다(중앙값의 1/3 ~ 3배 밖).
  function trimPrices(list) {
    var p = (list || []).filter(function (n) { return n > 0; });
    if (p.length < 3) return p;
    var m = median(p);
    if (!m) return p;
    return p.filter(function (n) { return n >= m / 3 && n <= m * 3; });
  }

  /* ── 세 소스 동시 검색 ────────────────────────────────────── */
  function searchAll(q, onPartial, opts) {
    opts = opts || {};
    var u = encodeURIComponent(q);
    var jobs = [
      { k: "new", url: "/api/search?q=" + u + "&page=1", ms: 9000 },
      { k: "used", url: "/api/used?q=" + u + "&fast=1", ms: 12000 }
    ];
    if (opts.ebay !== false) jobs.push({ k: "ebay", url: "/api/ebay?q=" + u, ms: 8000 });
    var out = {
      new: { ok: false, items: [], off: false },
      used: { ok: false, items: [], off: false },
      ebay: { ok: false, items: [], off: opts.ebay === false }
    };
    var ps = jobs.map(function (j) {
      return fetchJSON(j.url, j.ms).then(function (d) {
        var items = (d && d.items) || [];
        var reason = String((d && d.reason) || "");
        // 업스트림이 막혔거나 자격증명이 없으면 '응답 없음'으로 기록합니다(정상 0건과 구분).
        var bad = j.k === "ebay" && /blocked|upstream|not_ready|missing|fetch_|no_query/i.test(reason);
        out[j.k] = { ok: !bad, items: items, meta: d || {}, reason: reason };
        if (onPartial) { try { onPartial(out, j.k); } catch (e) {} }
        return out[j.k];
      }).catch(function (e) {
        out[j.k] = { ok: false, items: [], error: String((e && e.message) || e), reason: "" };
        if (onPartial) { try { onPartial(out, j.k); } catch (e2) {} }
        return out[j.k];
      });
    });
    return Promise.allSettled(ps).then(function () { return out; });
  }

  // 검색 결과 전체에 흔한 낱말(시리즈명—예: 치이카와·마스코트)은 '같은 상품'을 가르는 데 쓰지 않습니다.
  // 그 낱말만 겹치는 다른 캐릭터 상품에 같은 가격이 붙는 것을 막습니다.
  function seriesTokens(titles) {
    var df = {}, n = titles.length, out = {};
    titles.forEach(function (t) {
      var seen = {};
      tokens(t).forEach(function (x) { if (!seen[x]) { seen[x] = 1; df[x] = (df[x] || 0) + 1; } });
    });
    if (n < 4) return out;
    Object.keys(df).forEach(function (k) { if (df[k] >= Math.ceil(n * 0.5)) out[k] = 1; });
    return out;
  }
  // 호환품·레플리카·부속품만 파는 글이 시세에 섞이면 보유 시세가 통째로 내려갑니다.
  var NOISE_RE = /호환|레플리카|카피|짝퉁|가품|비정품|MOC\b|미포함|미포장|피규어만|박스만|부품만|설명서|LED\s*킷|조명\s*킷|벽돌|\bFit\b|을위한|재고\s*있음/i;
  // 대표 브랜드 — 제목에 브랜드가 있는 상품의 시세는 같은 브랜드 매물에서만 모읍니다.
  // (레고 세트에 'Fit 75409' 호환 블록이 1/5 값으로 섞이면 보유 시세가 통째로 깎입니다.)
  var BRANDS = ["레고", "반다이", "산리오", "굿스마일", "코토부키야", "타카라토미", "세가", "반프레스토", "젤리켓"];
  function makeMatcher(entryTitle, series) {
    var entryNoisy = NOISE_RE.test(String(entryTitle || ""));
    var et = String(entryTitle || "").toLowerCase();
    var brands = BRANDS.filter(function (b) { return et.indexOf(b) >= 0; });
    if (et.indexOf("lego") >= 0 && brands.indexOf("레고") < 0) brands.push("레고");
    return function (item) {
      var t = String((item && item.title) || "");
      if (!t) return false;
      if (!entryNoisy && NOISE_RE.test(t)) return false;
      if (brands.length) {
        var tl = t.toLowerCase();
        var ok = brands.some(function (b) { return tl.indexOf(b) >= 0 || (b === "레고" && tl.indexOf("lego") >= 0); });
        if (!ok) return false;
      }
      var A = tokens(entryTitle).filter(function (x) { return !series[x]; });
      var B = tokens(t).filter(function (x) { return !series[x]; });
      if (!A.length || !B.length) return similar(entryTitle, t);
      var numsA = String(entryTitle).match(/\b\d{4,6}\b/g) || [];
      if (numsA.length && numsA.some(function (n) { return new RegExp("(^|[^0-9])" + n + "([^0-9]|$)").test(t); })) return true;
      var hit = 0;
      A.forEach(function (x) { if (B.indexOf(x) >= 0) hit++; });
      return hit >= Math.min(2, A.length);
    };
  }

  function collectPrices(res, title) {
    var n = (res.new && res.new.items) || [];
    var u = (res.used && res.used.items) || [];
    var e = (res.ebay && res.ebay.items) || [];
    if (title) {
      var pool = n.map(function (x) { return (x && x.title) || ""; });
      if (pool.length < 4) pool = pool.concat(u.map(function (x) { return (x && x.title) || ""; }));
      var series = seriesTokens(pool);
      var m = makeMatcher(title, series);
      // 맞는 상품이 하나도 없으면 '아무거나'의 최저가를 쓰지 않습니다(그게 가짜 시세가 됩니다).
      // 그때는 값 없이 돌려주고, 칸에는 담을 때 기록한 가격이 그대로 남습니다.
      n = n.filter(m); u = u.filter(m); e = e.filter(m);
    }
    var newP = trimPrices(n.map(function (x) { return num(x.now); }));
    var usedP = trimPrices(u.map(function (x) { return num(x.price); }));
    var ebayP = trimPrices(e.map(function (x) { return num(x.priceKrw); }));
    var all = newP.concat(usedP).concat(ebayP);
    return {
      newP: newP, usedP: usedP, ebayP: ebayP,
      newLow: newP.length ? Math.min.apply(null, newP) : 0,
      usedLow: usedP.length ? Math.min.apply(null, usedP) : 0,
      ebayLow: ebayP.length ? Math.min.apply(null, ebayP) : 0,
      med: median(all),
      usedMed: median(usedP),
      n: { new: newP.length, used: usedP.length, ebay: ebayP.length },
      low: all.length ? Math.min.apply(null, all) : 0
    };
  }

  function marketFor(title, res) {
    var p = collectPrices(res, title);
    // 한 칸의 '지금 가치'는 같은 상품의 신품 최저가를 먼저 봅니다. 신품이 없을 때만 중고·이베이로 내려갑니다.
    // (중고 목록에는 같은 품번의 미니피규어·부속품이 싸게 섮여 실제 세트 가치를 까내리는 일이 있습니다.)
    var low = p.newLow || p.usedLow || p.ebayLow || 0;
    return {
      at: Date.now(),
      low: low,
      med: p.med,
      usedLow: p.usedLow,
      ebayLow: p.ebayLow,
      newLow: p.newLow,
      n: p.n
    };
  }

  /* ── 숨김/복원(목록 화면 크롬) ─────────────────────────────── */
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
  function inDogam() {
    var sec = $("kdCollex");
    return !!(sec && sec.classList.contains("open"));
  }

  /* ── 열기/닫기 ─────────────────────────────────────────────── */
  window.kdCollexOpen = function (opt) {
    ensureExample().then(function () {
      try { if (window.kdCloseMap) window.kdCloseMap(); } catch (e) {}
      try { if (window.kdCalClose) window.kdCalClose(); } catch (e2) {}
      try { if (window.kdGalClose) window.kdGalClose(); } catch (e2b) {}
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
      var o = opt || {};
      if (o.id && getDogam(o.id)) openDetail(o.id);
      else if (o.other) openOther(o.other);
      else if (o.tab === "others") { tab = "others"; renderList(); }
      else { tab = tab || "mine"; renderList(); }
      try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e7) {}
    }).catch(function () { toast("도감을 불러오지 못했어요"); });
  };
  function closeDogam() {
    if (!inDogam()) return;
    var sec = $("kdCollex");
    if (sec) sec.classList.remove("open");
    try { document.documentElement.classList.remove("collex-mode"); } catch (e) {}
    restoreListChrome();
    view = "list";
    try { if (history.replaceState && location.hash === "#collex") history.replaceState(null, "", location.pathname + location.search); } catch (e2) {}
  }
  window.kdCollexClose = closeDogam;

  /* ── 예시 도감 ─────────────────────────────────────────────── */
  function ensureExample() {
    if (EXAMPLE) return Promise.resolve(EXAMPLE);
    return fetchJSON(EXAMPLE_URL, 8000).then(function (d) {
      var ex = d && d.example;
      EXAMPLE = ex && Array.isArray(ex.entries) ? ex : null;
      return EXAMPLE;
    }).catch(function () {
      EXAMPLE = null;
      return null;
    });
  }
  // 예시 도감은 저장하지 않는 '보기용' 도감입니다(구하는 중 상태로 시작).
  function exampleAsDogam(ex) {
    return {
      id: ex.id || "example",
      title: ex.title || "예시 도감",
      sub: ex.sub || "",
      cat: ex.cat || "",
      catLabel: ex.catLabel || "",
      example: true,
      entries: (ex.entries || []).map(function (e, i) {
        return {
          k: "ex" + i,
          pid: e.pid || "",
          title: e.title || "",
          name: e.name || "",
          thumb: e.thumb || "",
          cat: e.cat || "",
          q: ex.q || "",
          state: "wish",
          date: "",
          buy: 0,
          memo: "",
          mkt: null
        };
      })
    };
  }

  /* ── 공통 조각 ─────────────────────────────────────────────── */
  function thumbOf(e) {
    return (e.mkt && e.mkt.thumb) || e.thumb || "";
  }
  function tileImg(e) {
    var th = thumbOf(e), name = e.name || e.title || "";
    return '<span class="dg-ph">' + esc(name) + '</span>' +
      (th ? '<img class="dg-tile-photo" src="' + esc(th) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'" />' : '');
  }
  function imgTag(src, cls, alt) {
    if (!src) return '<span class="' + cls + ' dg-ph" aria-hidden="true">' + esc(alt || "") + "</span>";
    return '<img class="' + cls + '" src="' + esc(src) + '" alt="' + esc(alt || "") +
      '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'" />';
  }
  function segmentHtml() {
    return '<div class="dg-seg" role="tablist">' +
      '<button type="button" data-tab="mine" class="' + (tab === "mine" ? "on" : "") + '">내 도감</button>' +
      '<button type="button" data-tab="others" class="' + (tab === "others" ? "on" : "") + '">다른 사람 도감</button>' +
      '</div>';
  }
  function topHtml() {
    return '<div class="dg-head">' +
      '<div class="dg-eyebrow">MY COLLECTION</div>' +
      '<h2 class="dg-title">내가 만드는 도감</h2>' +
      '<p class="dg-sub">모으고 싶은 것들을 한 칸씩 채우면 <b>달성률</b>과 <b>시세</b>가 쌓이고, 그대로 <b>포스터 카드</b>로 공유할 수 있어요.</p>' +
      '</div>' + segmentHtml();
  }

  /* ── 화면: 목록 ───────────────────────────────────────────── */
  function renderList() {
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    view = "list";
    curId = null;
    var html = topHtml();

    if (tab === "others") {
      wrap.innerHTML = html + '<div class="dg-others" id="dgOthers"><div class="dg-loading">공개된 도감을 불러오는 중…</div></div>';
      bindTop(wrap);
      loadOthers();
      return;
    }

    var list = myDogams();
    html += '<button class="dg-new" type="button" id="dgNewBtn">' +
      '<span class="dg-new-ic" aria-hidden="true">+</span>' +
      '<span class="dg-new-txt"><b>새 도감 만들기</b><i>제목만 적으면 3초 만에 시작</i></span>' +
      '</button>';

    if (list.length) {
      html += '<div class="dg-list-head"><span>내 도감 <b>' + list.length + '</b></span>' +
        '<span class="dg-list-sum">' + list.reduce(function (n, d) { return n + stats(d).owned; }, 0) + '점 보유</span></div>';
      html += '<div class="dg-cards">' + list.map(cardHtml).join("") + '</div>';
    } else {
      html += '<div class="dg-empty">' +
        '<div class="dg-empty-art" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
        '<div class="dg-empty-title">아직 만든 도감이 없어요</div>' +
        '<p class="dg-empty-sub">「먼작귀 마스코트」처럼 모으는 것 하나를 정해<br/>도감으로 만들면, 살 때마다 시세가 쌓여요.</p>' +
        '<button class="dg-empty-btn" type="button" data-new="1">+ 첫 도감 만들기</button>' +
        '</div>';
    }

    if (EXAMPLE && !S.exampleHidden) {
      html += '<div class="dg-ex-head"><span>예시 도감</span><i>이렇게 만들어져요 · 복제해서 바로 시작할 수 있어요</i></div>' +
        '<div class="dg-cards">' + cardHtml(exampleAsDogam(EXAMPLE), true) + '</div>';
    }

    html += '<div class="dg-foot-note">도감은 이 기기에 저장돼요. 공개를 켠 도감만 다른 사람에게 보입니다.<br/>가격은 넣을 때 · 새로고침할 때 조회한 실시간 신품 최저가 · 중고 3사 · 이베이 값이고, 저장해 둔 가짜 시세는 쓰지 않아요.</div>';
    wrap.innerHTML = html;

    bindTop(wrap);
    var nb = $("dgNewBtn");
    if (nb) nb.addEventListener("click", openCreateSheet);
    wrap.querySelectorAll("[data-new]").forEach(function (b) { b.addEventListener("click", openCreateSheet); });
    wrap.querySelectorAll("[data-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-open");
        if (id === "__example") openExample();
        else openDetail(id);
      });
    });
  }

  function cardHtml(d, isExample) {
    var st = stats(d);
    var ms = d.entries.filter(function (e) { return thumbOf(e); }).slice(0, 3);
    var mosaic = "";
    for (var i = 0; i < 3; i++) {
      var e = ms[i];
      mosaic += '<span class="dg-card-th' + (e && e.state === "wish" ? " wish" : "") + '">' +
        (e ? imgTag(thumbOf(e), "dg-card-img", "") : '<i></i>') + '</span>';
    }
    var val = st.value ? money(st.value) : "";
    return '<button class="dg-card' + (isExample ? " is-example" : "") + '" type="button" data-open="' +
      (isExample ? "__example" : esc(d.id)) + '">' +
      '<span class="dg-card-mosaic">' + mosaic +
      (isExample ? '<span class="dg-ex-badge">예시</span>' : (d.published ? '<span class="dg-pub-badge">공개</span>' : '')) +
      '</span>' +
      '<span class="dg-card-body">' +
      '<span class="dg-card-title">' + esc(d.title) + (d.example ? ' <em>예시</em>' : '') + '</span>' +
      '<span class="dg-card-sub">' + esc(d.sub || (st.total ? st.total + "칸" : "상품을 담아 보세요")) + '</span>' +
      '<span class="dg-card-line"><span class="dg-bar"><i style="width:' + st.pct + '%"></i></span>' +
      '<span class="dg-card-pct">' + st.owned + '/' + st.total + ' · ' + st.pct + '%</span></span>' +
      '<span class="dg-card-foot"><span class="' + (val ? "" : "muted") + '">' + (val || (st.total ? "시세 확인 전" : "빈 도감")) + '</span>' +
      (st.up > 0 ? '<span class="dg-up">+' + st.up + '%</span>' : '<span class="dg-go">열기 ›</span>') + '</span>' +
      '</span></button>';
  }

  function bindTop(wrap) {
    wrap.querySelectorAll("[data-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-tab");
        if (t === tab) return;
        tab = t;
        renderList();
      });
    });
  }

  /* ── 화면: 다른 사람 도감 ─────────────────────────────────── */
  function loadOthers() {
    var box = $("dgOthers");
    if (!box) return;
    fetchJSON("/api/collection?dogams=1&limit=30", 9000).then(function (d) {
      var list = (d && d.dogams) || [];
      storageReady = !d || d.storage !== false;
      if (d && d.storage === false) {
        box.innerHTML = storagePendingHtml();
        var b = $("dgGoMine2");
        if (b) b.addEventListener("click", function () { tab = "mine"; renderList(); });
        return;
      }
      if (!list.length) {
        box.innerHTML = '<div class="dg-others-empty">' +
          '<div class="dg-empty-art" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
          '<div class="dg-empty-title">아직 공개된 도감이 없어요</div>' +
          '<p class="dg-empty-sub">내 도감을 첫 번째로 공개해 보세요.<br/>공개하면 이곳에 그대로 보이고, 키덜트존 장식장에도 함께 올릴 수 있어요.</p>' +
          '<button class="dg-empty-btn" type="button" id="dgGoMine">내 도감 공개하러 가기</button>' +
          '</div>';
        var go = $("dgGoMine");
        if (go) go.addEventListener("click", function () { tab = "mine"; renderList(); });
        return;
      }
      box.innerHTML = '<div class="dg-list-head"><span>공개 도감 <b>' + list.length + '</b></span><span class="dg-list-sum">실제 공개된 도감</span></div>' +
        '<div class="dg-cards">' + list.map(otherCardHtml).join("") + '</div>';
      box.querySelectorAll("[data-other]").forEach(function (b) {
        b.addEventListener("click", function () { openOther(b.getAttribute("data-other")); });
      });
    }).catch(function () {
      box.innerHTML = '<div class="dg-others-empty"><div class="dg-empty-title">목록을 불러오지 못했어요</div>' +
        '<p class="dg-empty-sub">잠시 뒤 다시 시도해 주세요.</p>' +
        '<button class="dg-empty-btn" type="button" id="dgRetry">다시 불러오기</button></div>';
      var r = $("dgRetry");
      if (r) r.addEventListener("click", loadOthers);
    });
  }

  function storagePendingHtml() {
    return '<div class="dg-others-empty">' +
      '<div class="dg-empty-art" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
      '<div class="dg-empty-title">공개 도감 저장소를 준비 중이에요</div>' +
      '<p class="dg-empty-sub">아직 다른 사람 도감을 받을 저장소가 연결되지 않았어요.<br/>내 도감은 지금도 이 기기에 안전하게 저장되고, 연결되는 대로 이곳에 공개 도감이 보입니다.</p>' +
      '<button class="dg-empty-btn" type="button" id="dgGoMine2">내 도감 보러 가기</button>' +
      '</div>' +
      '<div class="dg-foot-note">공유 카드는 저장소 없이도 만들 수 있어요 — 도감을 열고 <b>카드 만들기</b>를 눌러 보세요.</div>';
  }

  function otherCardHtml(o) {
    var meta = o.meta || {};
    var mosaic = "";
    for (var i = 0; i < 3; i++) {
      var th = (o.thumbs || [])[i];
      mosaic += '<span class="dg-card-th">' + (th ? imgTag(th, "dg-card-img", "") : '<i></i>') + '</span>';
    }
    var pct = num(meta.pct);
    return '<button class="dg-card is-other" type="button" data-other="' + esc(o.id) + '">' +
      '<span class="dg-card-mosaic">' + mosaic + '<span class="dg-ex-badge">공개</span></span>' +
      '<span class="dg-card-body">' +
      '<span class="dg-card-title">' + esc(o.title) + '</span>' +
      '<span class="dg-card-sub">' + esc(o.nick ? o.nick + " 님" : "공개 도감") + (meta.catLabel || o.cat ? ' · ' + esc(meta.catLabel || o.cat) : '') + '</span>' +
      '<span class="dg-card-line"><span class="dg-bar"><i style="width:' + pct + '%"></i></span>' +
      '<span class="dg-card-pct">' + num(meta.owned) + '/' + num(meta.total) + ' · ' + pct + '%</span></span>' +
      '<span class="dg-card-foot"><span class="' + (meta.value ? "" : "muted") + '">' + (money(meta.value) || "시세 비공개") + '</span>' +
      '<span class="dg-go">구경 ›</span></span>' +
      '</span></button>';
  }

  function openExample() {
    if (!EXAMPLE) { toast("예시 도감을 불러오지 못했어요"); return; }
    var ex = exampleAsDogam(EXAMPLE);
    view = "detail";
    curId = null;
    renderExample(ex);
  }

  function renderExample(ex) {
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    var st = stats(ex);
    var html = '<button class="dg-back" type="button" id="dgBack">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>도감</button>' +
      '<div class="dg-detail-head"><div class="dg-chips"><span class="dg-chip ex">예시</span>' +
      (ex.catLabel ? '<span class="dg-chip">' + esc(ex.catLabel) + '</span>' : '') + '</div>' +
      '<h2 class="dg-detail-title">' + esc(ex.title) + '</h2>' +
      '<p class="dg-detail-sub">' + esc(ex.sub || "") + '</p></div>' +
      summaryHtml(ex, st) +
      '<div class="dg-ex-note">예시 도감이에요. <b>내 도감으로 복제</b>하면 그대로 가져와서 채울 수 있어요.</div>' +
      '<div class="dg-actions">' +
      '<button class="dg-btn primary" type="button" id="dgClone">내 도감으로 복제</button>' +
      '<button class="dg-btn" type="button" id="dgHideEx">예시 삭제</button>' +
      '</div>' +
      '<div class="dg-sec-head"><span class="dg-sec-title">도감 ' + st.total + '칸</span><span class="dg-sec-sub">전부 구하는 중</span></div>' +
      gridHtml(ex, st, true) +
      '<div class="dg-foot-note">예시 도감의 최저가는 실제 상품의 지금 가격입니다.</div>';
    wrap.innerHTML = html;

    $("dgBack").addEventListener("click", function () { renderList(); scrollTop(); });
    $("dgClone").addEventListener("click", function () {
      var d = newDogam(ex.title, { sub: ex.sub, cat: ex.cat, catLabel: ex.catLabel });
      d.entries = ex.entries.map(function (e) {
        return Object.assign({}, e, { k: uid("e"), state: "own" === e.state ? "own" : "wish", date: "", buy: 0, mkt: null });
      });
      saveStore();
      toast("예시를 내 도감으로 가져왔어요");
      openDetail(d.id);
    });
    $("dgHideEx").addEventListener("click", function () {
      S.exampleHidden = true; saveStore();
      toast("예시 도감을 지웠어요");
      renderList(); scrollTop();
    });
    bindGrid(ex, true);
    refreshEntries(ex, true);
  }

  /* ── 화면: 내 도감 상세 ───────────────────────────────────── */
  function summaryHtml(d, st) {
    var valTxt = st.priced ? money(st.value) : (!st.owned ? "—" : "확인 중");
    var left = st.total - st.owned;
    var wishTxt = st.wish ? money(st.wish) : (!left ? "—" : "확인 중");
    return '<div class="dg-sum">' +
      '<div class="dg-sum-top"><div class="dg-pct-wrap"><b>' + st.pct + '</b><i>%</i></div>' +
      '<div class="dg-sum-count">보유 <b>' + st.owned + '</b> / 전체 <b>' + st.total + '</b></div></div>' +
      '<div class="dg-bar big"><i style="width:' + st.pct + '%"></i></div>' +
      '<div class="dg-sum-cells">' +
      '<div class="dg-sum-cell"><span>내 보유 시세' + (st.up > 0 ? ' <em class="dg-up">+' + st.up + '%</em>' : '') + '</span><b>' + valTxt + '</b>' +
      (st.priced ? '<u>' + st.priced + '점 기준 · 지금 최저가</u>' : '<u>가격을 확인하면 채워져요</u>') + '</div>' +
      '<div class="dg-sum-cell"><span>남은 위시 예상가</span><b>' + wishTxt + '</b>' +
      '<u>' + (st.total - st.owned) + '칸 더 모으면</u></div>' +
      '</div></div>';
  }

  function renderDetail(id) {
    var d = getDogam(id);
    if (!d) { renderList(); return; }
    view = "detail"; curId = id;
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    var st = stats(d);
    var html = '<button class="dg-back" type="button" id="dgBack">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>내 도감</button>' +
      '<div class="dg-detail-head"><div class="dg-chips">' +
      (d.published ? '<span class="dg-chip pub">공개 중</span>' : '') +
      (d.catLabel || d.cat ? '<span class="dg-chip">' + esc(d.catLabel || d.cat) + '</span>' : '') +
      (d.goal ? '<span class="dg-chip">목표 ' + d.goal + '칸</span>' : '') +
      '</div>' +
      '<div class="dg-detail-row"><h2 class="dg-detail-title">' + esc(d.title) + '</h2>' +
      '<button class="dg-more" type="button" id="dgMenu" aria-label="도감 메뉴">⋯</button></div>' +
      (d.sub ? '<p class="dg-detail-sub">' + esc(d.sub) + '</p>' : '') +
      '</div>' +
      summaryHtml(d, st) +
      '<div class="dg-actions">' +
      '<button class="dg-btn primary" type="button" id="dgAdd">+ 상품 추가</button>' +
      '<button class="dg-btn" type="button" id="dgCard"' + (st.owned ? "" : " disabled") + '>카드 만들기</button>' +
      '<button class="dg-btn icon" type="button" id="dgRefresh" aria-label="시세 새로고침">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.2A8 8 0 1 0 18 16"/><path d="M20 4.6v6.6h-6.4"/></svg></button>' +
      '</div>' +
      '<p class="dg-note" id="dgNote">' + (st.owned ? "" : "한 칸만 담아도 카드로 만들 수 있어요. ") +
      '보유 시세는 <b>오늘 최저가 합계</b>, 상승률은 구매가(또는 담은 날 가격)보다 오를 때만 표시해요.</p>' +
      '<div class="dg-sec-head"><span class="dg-sec-title">도감 ' + st.total + '칸</span>' +
      '<span class="dg-sec-sub">' + (st.total - st.owned > 0 ? (st.total - st.owned) + "칸 남았어요" : (st.total ? "도감 완성 🎉" : "상품을 담아 보세요")) + '</span></div>' +
      gridHtml(d, st, false) +
      '<div class="dg-foot-note" id="dgTime">' + (st.priced ? "" : "") + '</div>';
    wrap.innerHTML = html;

    $("dgBack").addEventListener("click", function () { renderList(); scrollTop(); });
    $("dgAdd").addEventListener("click", function () { openSearchSheet(d); });
    var cb = $("dgCard");
    if (cb) cb.addEventListener("click", function () {
      if (!stats(d).owned) { toast("먼저 한 칸을 보유로 채워 주세요"); return; }
      openCardSheet(d);
    });
    $("dgRefresh").addEventListener("click", function () { refreshAll(d, true); });
    $("dgMenu").addEventListener("click", function () { openMenuSheet(d); });
    bindGrid(d, false);
    refreshEntries(d, false);
  }

  function openDetail(id) {
    var d = getDogam(id);
    if (!d) { renderList(); return; }
    renderDetail(id);
    try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e) {}
  }
  function scrollTop() { try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e) {} }

  /* ── 그리드 ───────────────────────────────────────────────── */
  function gridHtml(d, st, isExample) {
    var html = '<div class="dg-grid">';
    d.entries.forEach(function (e) {
      var owned = e.state === "own";
      var price = entryPrice(e);
      var sub = "";
      if (owned) {
        sub = (e.date ? "수집 " + mmdd(e.date) : "보유") + (num(e.buy) ? " · " + comma(e.buy) + "원" : "");
      } else {
        sub = price ? "최저 " + money(price) : "가격 확인 중";
      }
      html += '<div class="dg-tile ' + (owned ? "own" : "wish") + '" data-k="' + esc(e.k) + '">' +
        '<div class="dg-tile-img">' + tileImg(e) +
        '<span class="dg-tile-badge">' + (owned ? "보유" : "구하는 중") + '</span>' +
        (isExample ? "" : '<button class="dg-tile-more" type="button" data-act="menu" aria-label="이 칸 메뉴">⋯</button>') +
        '</div>' +
        '<div class="dg-tile-name">' + esc(e.name || e.title) + '</div>' +
        '<div class="dg-tile-sub' + (owned ? "" : (price ? " low" : "")) + '">' + esc(sub) + '</div>' +
        '</div>';
    });
    if (!isExample) {
      html += '<button class="dg-tile dg-tile-add" type="button" data-act="add"><span class="dg-tile-add-ic">+</span><span>상품 추가</span></button>';
    }
    html += '</div>';
    return html;
  }

  function findEntry(d, k) {
    for (var i = 0; i < d.entries.length; i++) if (d.entries[i].k === k) return d.entries[i];
    return null;
  }

  function bindGrid(d, isExample) {
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    wrap.querySelectorAll(".dg-tile").forEach(function (tile) {
      var act = tile.getAttribute("data-act");
      if (act === "add") { tile.addEventListener("click", function () { openSearchSheet(d); }); return; }
      var k = tile.getAttribute("data-k");
      tile.addEventListener("click", function (ev) {
        var m = ev.target.closest("[data-act='menu']");
        if (m) { ev.preventDefault(); ev.stopPropagation(); openTileSheet(d, k, isExample); return; }
        if (isExample) { toast("예시 도감이에요 · 복제하면 채울 수 있어요"); return; }
        var e = findEntry(d, k);
        if (!e) return;
        if (e.state === "own") openTileSheet(d, k, isExample);
        else openCompareSheet(d, e);
      });
    });
  }

  /* ── 시세 새로고침 ───────────────────────────────────────── */
  function staleOf(e) {
    if (!e.mkt || !e.mkt.at) return Infinity;
    return Date.now() - e.mkt.at;
  }
  // 갱신된 시세를 칸에 반영합니다. 같은 상품의 신품 가격을 찾았을 때만 값을 바꾸고,
  // 신품 매칭이 실패하면(중고만 남았을 때) 담을 때 기록한 값을 그대로 둡니다.
  function mergeMkt(e, mkt) {
    if (!mkt) return;
    var prev = e.mkt && e.mkt.low ? e.mkt.low : 0;
    var low = mkt.newLow || prev || mkt.low || 0;
    e.mkt = Object.assign({}, e.mkt || {}, mkt, { low: low });
  }
  function refreshEntries(d, isExample) {
    if (isExample) {
      // 예시 도감: 화면에 보이는 가격만 채우고 저장하지 않습니다.
      var ex = d.entries.slice(0, 6);
      runRefresh(ex, function (e, mkt) { mergeMkt(e, mkt); }, function () {
        if (view === "detail" && curId === null) { paintRowPrices(d, true); updateSummary(d); }
      });
      return;
    }
    var need = d.entries.filter(function (e) { return staleOf(e) > 3 * 3600 * 1000; }).slice(0, 6);
    if (!need.length) { paintTimeNote(d); return; }
    runRefresh(need, function (e, mkt) {
      mergeMkt(e, mkt);
      if (!num(e.price) && e.mkt && e.mkt.low) e.price = e.mkt.low;
    }, function () {
      touch(d);
      if (view === "detail" && curId === d.id) { paintRowPrices(d, false); updateSummary(d); }
      paintTimeNote(d);
    });
  }
  function runRefresh(list, apply, done, withEbay) {
    var i = 0, running = 0, total = list.length, finished = 0;
    if (!total) { if (done) done(); return; }
    var seq = ++refreshSeq;
    function next() {
      if (i >= total && running === 0) { if (done) done(); return; }
      while (running < 2 && i < total) {
        (function (e, idx) {
          running++;
          var q = e.q || e.title;
          // 자동 갱신은 신품·중고만(요청 수를 줄입니다). 직접 새로고침할 때만 이베이까지 봅니다.
          searchAll(q, null, { ebay: withEbay && idx < 6 }).then(function (res) {
            apply(e, marketFor(e.title, res));
          }).catch(function () {
            apply(e, null);
          }).then(function () {
            running--; finished++;
            if (view === "detail") paintProgress(finished, total);
            next();
          });
        })(list[i], i);
        i++;
      }
    }
    if (view === "detail") paintProgress(0, total);
    next();
  }
  function paintProgress(done, total) {
    var el = $("dgNote");
    if (!el) return;
    if (!el.getAttribute("data-base")) el.setAttribute("data-base", el.innerHTML);
    var base = el.getAttribute("data-base");
    el.innerHTML = done < total ? '<span class="dg-live">시세 확인 중 ' + done + '/' + total + '</span> · ' + base : base;
  }
  function paintRowPrices(d, quiet) {
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    wrap.querySelectorAll(".dg-tile[data-k]").forEach(function (tile) {
      var e = findEntry(d, tile.getAttribute("data-k"));
      if (!e) return;
      var sub = tile.querySelector(".dg-tile-sub");
      if (!sub) return;
      var price = entryPrice(e);
      if (e.state === "own") {
        sub.textContent = (e.date ? "수집 " + mmdd(e.date) : "보유") + (num(e.buy) ? " · " + comma(e.buy) + "원" : (price ? " · " + money(price) : ""));
      } else {
        sub.textContent = price ? "최저 " + money(price) : "가격 확인 중";
        sub.classList.toggle("low", !!price);
      }
      var ph = tile.querySelector(".dg-tile-img .dg-ph");
      var imgEl = tile.querySelector(".dg-tile-photo");
      var th = thumbOf(e);
      if (!imgEl && th && ph) {
        var im = document.createElement("img");
        im.className = "dg-tile-photo"; im.src = th; im.alt = ""; im.loading = "lazy";
        im.decoding = "async"; im.referrerPolicy = "no-referrer";
        im.onerror = function () { this.style.visibility = "hidden"; };
        ph.parentNode.insertBefore(im, ph.nextSibling);
      }
    });
    if (!quiet) {
      var t = $("dgTime");
      if (t) t.textContent = "오늘 시세 확인 " + hhmm(Date.now()) + " · 신품 최저가 · 중고 3사 · 이베이";
    }
  }
  function updateSummary(d) {
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    var st = stats(d);
    var sum = wrap.querySelector(".dg-sum");
    if (sum) {
      var tmp = document.createElement("div");
      tmp.innerHTML = summaryHtml(d, st);
      sum.parentNode.replaceChild(tmp.firstChild, sum);
    }
    var secSub = wrap.querySelector(".dg-sec-sub");
    if (secSub) secSub.textContent = st.total - st.owned > 0 ? (st.total - st.owned) + "칸 남았어요" : (st.total ? "도감 완성 🎉" : "상품을 담아 보세요");
  }
  function paintTimeNote(d) {
    var t = $("dgTime");
    if (!t) return;
    var at = 0;
    d.entries.forEach(function (e) { if (e.mkt && e.mkt.at > at) at = e.mkt.at; });
    t.textContent = at ? "시세 확인 " + hhmm(at) + " · 신품 최저가 · 중고 3사 · 이베이" : "";
  }
  function refreshAll(d, showToast) {
    var btn = $("dgRefresh");
    if (btn) btn.classList.add("spin");
    var list = d.entries.slice(0, 16);
    runRefresh(list, function (e, mkt) {
      mergeMkt(e, mkt);
      if (!num(e.price) && e.mkt && e.mkt.low) e.price = e.mkt.low;
    }, function () {
      touch(d);
      if (btn) btn.classList.remove("spin");
      if (view === "detail" && curId === d.id) { paintRowPrices(d, false); updateSummary(d); }
      if (showToast) toast("오늘 시세로 새로 확인했어요");
    }, true);
  }

  /* ── 시트 공통 ─────────────────────────────────────────────── */
  function sheetEl() {
    var el = $("dgSheet");
    if (el) return el;
    el = document.createElement("div");
    el.className = "dg-sheet-bg";
    el.id = "dgSheet";
    el.innerHTML = '<div class="dg-sheet" role="dialog" aria-modal="true"><div class="dg-grab"></div><div id="dgSheetBody"></div></div>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) { if (e.target === el) closeSheet(); });
    return el;
  }
  function closeSheet() {
    var el = $("dgSheet");
    if (el) el.classList.remove("open");
    try { document.body.style.overflow = ""; } catch (e) {}
  }
  function openSheet(html) {
    var el = sheetEl();
    $("dgSheetBody").innerHTML = html;
    el.classList.add("open");
    try { document.body.style.overflow = "hidden"; } catch (e) {}
    var x = $("dgSheetX");
    if (x) x.addEventListener("click", closeSheet);
    var sc = $("dgSheetBody").querySelector(".dg-sheet-scroll");
    if (sc) sc.scrollTop = 0;
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });

  /* ── 새 도감 만들기 ───────────────────────────────────────── */
  var CATS = [
    { k: "", label: "전체" },
    { k: "doll", label: "인형·봉제" },
    { k: "figure", label: "피규어" },
    { k: "lego", label: "레고" },
    { k: "gacha", label: "가챠" },
    { k: "card", label: "카드" },
    { k: "etc", label: "기타" }
  ];
  function openCreateSheet() {
    openSheet('<div class="dg-sh-head"><h3>새 도감</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<label class="dg-field"><span>도감 이름</span>' +
      '<input type="text" id="dgTitleInp" maxlength="40" placeholder="예: 먼작귀 마스코트 도감" enterkeyhint="done" /></label>' +
      '<div class="dg-field"><span>카테고리 <i>선택</i></span><div class="dg-cats" id="dgCats">' +
      CATS.map(function (c, i) { return '<button type="button" data-cat="' + esc(c.k) + '" class="' + (i === 0 ? "on" : "") + '">' + esc(c.label) + '</button>'; }).join("") +
      '</div></div>' +
      '<label class="dg-field"><span>목표 개수 <i>선택</i></span>' +
      '<input type="number" id="dgGoalInp" inputmode="numeric" min="1" max="200" placeholder="예: 12" /></label>' +
      '<div class="dg-quick"><span>이렇게 시작해 보세요</span>' +
      '<div class="dg-quick-list">' + ["먼작귀 마스코트 도감", "레고 스타워즈 미니피규어", "포켓몬 카드 확장팩", "건담 RG 1/144"].map(function (t) {
        return '<button type="button" data-fill="' + esc(t) + '">' + esc(t) + '</button>';
      }).join("") + '</div></div>' +
      '</div>' +
      '<div class="dg-sh-actions"><button class="dg-btn primary" type="button" id="dgCreateGo">도감 만들기</button></div>');

    var inp = $("dgTitleInp");
    try { setTimeout(function () { inp.focus(); }, 120); } catch (e) {}
    var cat = "";
    $("dgCats").addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]");
      if (!b) return;
      cat = b.getAttribute("data-cat");
      $("dgCats").querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
    });
    $("dgSheetBody").querySelectorAll("[data-fill]").forEach(function (b) {
      b.addEventListener("click", function () { inp.value = b.getAttribute("data-fill"); });
    });
    function go() {
      var t = String(inp.value || "").trim();
      if (!t) { toast("도감 이름을 적어 주세요"); try { inp.focus(); } catch (e) {} return; }
      var c = null;
      CATS.forEach(function (x) { if (x.k === cat) c = x; });
      var d = newDogam(t, { cat: cat, catLabel: c && c.label && cat ? c.label : "", goal: num($("dgGoalInp").value) });
      closeSheet();
      toast("도감을 만들었어요 · 상품을 담아 보세요");
      openDetail(d.id);
    }
    $("dgCreateGo").addEventListener("click", go);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } });
  }

  /* ── 상품 검색 시트 ──────────────────────────────────────── */
  var lastQuery = "";
  function openSearchSheet(d) {
    lastQuery = "";
    openSheet('<div class="dg-sh-head"><h3>상품 추가</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<div class="dg-search"><input type="search" id="dgQ" placeholder="상품명 · 모델번호 (예: 치이카와, 75409)" enterkeyhint="search" autocomplete="off" />' +
      '<button type="button" id="dgQGo" aria-label="검색">검색</button></div>' +
      '<div class="dg-sugg" id="dgSugg">' + ["치이카와", "시나모롤", "실바니안", "레고 75409", "건담 RG", "포켓몬 카드"].map(function (t) {
        return '<button type="button" data-q="' + esc(t) + '">' + esc(t) + '</button>';
      }).join("") + '</div>' +
      '<div class="dg-srcbar" id="dgSrcBar"></div>' +
      '<div class="dg-results" id="dgResults"><div class="dg-hint">상품 이름을 적으면 <b>국내 신품 · 중고 3사 · 이베이</b>를 한 번에 찾아 시세를 계산해요.</div></div>' +
      '<div class="dg-sh-foot"><button class="dg-direct" type="button" id="dgDirect">찾는 상품이 없어요 · 직접 입력해서 추가</button></div>' +
      '</div>');

    var q = $("dgQ");
    try { setTimeout(function () { q.focus(); }, 120); } catch (e) {}
    var timer = 0;
    function run() {
      var v = String(q.value || "").trim();
      if (!v) return;
      doSearch(d, v);
    }
    $("dgQGo").addEventListener("click", run);
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); run(); } });
    q.addEventListener("input", function () {
      clearTimeout(timer);
      var v = String(q.value || "").trim();
      if (v.length >= 2) timer = setTimeout(run, 450);
    });
    $("dgSugg").addEventListener("click", function (e) {
      var b = e.target.closest("[data-q]");
      if (!b) return;
      q.value = b.getAttribute("data-q");
      run();
    });
    $("dgDirect").addEventListener("click", function () {
      openDirectSheet(d, String(q.value || "").trim());
    });
  }

  function srcBarHtml(res, q) {
    function chip(label, state, n, offText) {
      var cls = state === "loading" ? "load" : state === "off" ? "off" : "on";
      var tail = state === "on" ? ' <b>' + n + '</b>' : (state === "off" ? ' <em>' + (offText || "응답 없음") + '</em>' : '');
      return '<span class="dg-src ' + cls + '"><i></i>' + label + tail + '</span>';
    }
    var nb = (res.new && res.new.items || []).length;
    var ub = (res.used && res.used.items || []).length;
    var eb = (res.ebay && res.ebay.items || []).length;
    var ebState = res.ebay ? (res.ebay.ok ? "on" : "off") : "loading";
    return chip("국내 신품", res.new ? (res.new.ok ? "on" : "off") : "loading", nb) +
      chip("중고 3사", res.used ? (res.used.ok ? "on" : "off") : "loading", ub) +
      chip("이베이", ebState, eb, ebOffText(res.ebay));
  }
  function ebOffText(eb) {
    var r = String((eb && eb.reason) || "");
    if (!r) return "응답 없음";
    if (/blocked|upstream|not_ready|missing/i.test(r)) return "연결 준비 중";
    return "응답 없음";
  }

  function doSearch(d, q) {
    if (lastQuery === q) return;
    lastQuery = q;
    var resBox = $("dgResults");
    var srcBox = $("dgSrcBar");
    if (!resBox) return;
    var partial = { new: null, used: null, ebay: null };
    resBox.innerHTML = '<div class="dg-hint">‘' + esc(q) + '’ 찾는 중…</div>';
    srcBox.innerHTML = srcBarHtml(partial, q);
    searchAll(q, function (out, k) {
      partial = out;
      if ($("dgSrcBar")) $("dgSrcBar").innerHTML = srcBarHtml(out, q);
      // 신품 목록이 도착한 뒤에만 첫 화면을 그립니다(늦게 도착한 소스 때문에 목록 순서가 바뀌지 않게).
      var box = $("dgResults");
      if (lastQuery === q && box && !box.querySelector(".dg-row") && out.new) renderResults(d, q, out, true);
    }).then(function (out) {
      if (lastQuery !== q) return;
      if ($("dgSrcBar")) $("dgSrcBar").innerHTML = srcBarHtml(out, q);
      renderResults(d, q, out, false);
    });
  }

  function renderResults(d, q, res, partial) {
    var box = $("dgResults");
    if (!box) return;
    ROWS = {};
    var news = relFilter(q, (res.new && res.new.items || []).filter(function (x) { return x && x.title && num(x.now) > 0; }), function (x) { return x.title; }, d.cat).slice(0, 14);
    var useds = relFilter(q, (res.used && res.used.items || []).filter(function (x) { return x && x.title && num(x.price) > 0; }), function (x) { return x.title; }, d.cat);
    var ebays = relFilter(q, (res.ebay && res.ebay.items || []).filter(function (x) { return x && x.title && num(x.priceKrw) > 0; }), function (x) { return x.title; }, d.cat);
    var usedP = trimPrices(useds.map(function (x) { return num(x.price); }));
    var ebayP = trimPrices(ebays.map(function (x) { return num(x.priceKrw); }));
    var newP = trimPrices(news.map(function (x) { return num(x.now); }));
    var allP = newP.concat(usedP).concat(ebayP);
    var medAll = median(allP);
    var lowAll = allP.length ? Math.min.apply(null, allP) : 0;

    if (!news.length && !useds.length && !ebays.length) {
      box.innerHTML = '<div class="dg-none"><b>‘' + esc(q) + '’ 검색 결과가 없어요</b>' +
        '<p>이름을 조금 바꿔 보거나, 아래에서 직접 입력해 도감에 담을 수 있어요.</p>' +
        '<button class="dg-btn primary" type="button" id="dgNoneDirect">직접 입력해서 추가</button></div>';
      var nd = $("dgNoneDirect");
      if (nd) nd.addEventListener("click", function () { openDirectSheet(d, q); });
      return;
    }

    var html = "";
    if (medAll || lowAll) {
      var srcBits = [];
      if (newP.length) srcBits.push("신품 " + newP.length);
      if (usedP.length) srcBits.push("중고 " + usedP.length);
      if (ebayP.length) srcBits.push("이베이 " + ebayP.length);
      html += '<div class="dg-mkt">' +
        '<div class="dg-mkt-main"><span>‘' + esc(q) + '’ 시세 중앙</span><b>' + money(medAll) + '</b>' +
        '<u>' + esc(srcBits.join(" · ")) + '값의 중앙값(미끼·호환품 제외)</u></div>' +
        '<div class="dg-mkt-low"><span>지금 최저</span><b>' + money(lowAll) + '</b></div>' +
        '</div>';
    } else {
      html += '<div class="dg-mkt plain"><div class="dg-mkt-main"><span>시세</span><b>확인 중</b><u>국내 · 중고 · 이베이 응답을 기다리고 있어요</u></div></div>';
    }

    if (news.length) {
      html += '<div class="dg-grp"><span>국내 신품 <b>' + news.length + '</b></span><i>키덜트드롭 최저가</i></div>';
      news.forEach(function (it, i) {
        var p = collectPrices(res, it.title);
        html += rowHtml({
          idx: "n" + i,
          thumb: it.thumbUrl || it.thumb || "",
          title: it.title,
          tag: (it.mallCount || it.offerCount || (it.malls || []).length) ? ((it.mallCount || it.offerCount || (it.malls || []).length) + "곳 비교") : (it.tag || "신품"),
          low: num(it.now),
          sub: p.usedLow ? "중고 최저 " + money(p.usedLow) : (p.ebayLow ? "이베이 " + money(p.ebayLow) : "중고 매물 없음"),
          med: p.med,
          usedLow: p.usedLow,
          ebayLow: p.ebayLow,
          item: it,
          pid: String(it.id || ""),
          kind: "new"
        }, i);
      });
    }
    if (useds.length) {
      html += '<div class="dg-grp"><span>중고 3사 <b>' + useds.length + '</b></span><i>당근 · 중고나라 · 번개장터</i></div>';
      useds.slice(0, 10).forEach(function (it, i) {
        html += rowHtml({
          idx: "u" + i,
          thumb: it.thumb || "",
          title: it.title,
          tag: ({ daangn: "당근", joongna: "중고나라", bunjang: "번개장터" }[it.platform] || "중고"),
          low: num(it.price),
          sub: it.region || "중고 매물",
          kind: "used",
          pid: "",
          url: it.url || ""
        }, i);
      });
    }
    if (ebays.length) {
      html += '<div class="dg-grp"><span>이베이 <b>' + ebays.length + '</b></span><i>배송비 별도 · 원화 환산</i></div>';
      ebays.slice(0, 8).forEach(function (it, i) {
        html += rowHtml({
          idx: "e" + i,
          thumb: it.thumb || "",
          title: it.title,
          tag: "이베이",
          low: num(it.priceKrw),
          sub: (it.currency === "USD" ? "$" + (Number(it.price) || 0).toFixed(2) : it.currency + " " + it.price) + (it.shipKrw ? " · 배송 " + money(it.shipKrw) : ""),
          kind: "ebay",
          pid: "",
          url: it.url || ""
        }, i);
      });
    } else {
      var eb = res.ebay;
      if (eb && eb.ok) {
        html += '<div class="dg-grp"><span>이베이 <b>0</b></span><i>이 검색어로는 매물이 없어요</i></div>';
      } else if (eb) {
        html += '<div class="dg-grp off"><span>이베이</span><i>' + esc(ebOffText(eb)) + ' · 국내 값으로 계산했어요</i></div>';
      }
    }
    if (partial) html += '<div class="dg-loadrow">나머지 결과를 모으는 중…</div>';
    box.innerHTML = html;

    box.querySelectorAll("[data-row]").forEach(function (row) {
      var key = row.getAttribute("data-row");
      var data = ROWS[key];
      if (!data) return;
      row.querySelectorAll("[data-add]").forEach(function (b) {
        b.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var state = b.getAttribute("data-add");
          data.q = q;
          addFromRow(d, data, state);
        });
      });
      row.addEventListener("click", function (ev) {
        if (ev.target.closest("[data-add]")) return;
        if (data.kind === "new" && data.pid) {
          try { if (window.rememberItem && data.item) window.rememberItem(Object.assign({}, data.item)); } catch (e) {}
          try { if (window.openDetail) { closeSheet(); window.openDetail(data.pid); return; } } catch (e2) {}
        }
        if (data.url) { try { window.open(data.url, "_blank", "noopener"); } catch (e3) {} }
      });
    });
  }

  function relScore(q, title) {
    var qs = String(q || "").trim();
    var nums = qs.match(/\d{4,6}/g) || [];
    var toks = tokens(qs).filter(function (t) { return !/^\d+$/.test(t); });
    var t = String(title || ""), score = 0;
    nums.forEach(function (n) { if (new RegExp("(^|[^0-9])" + n + "([^0-9]|$)").test(t)) score += 3; });
    if (toks.length) {
      var set = {};
      tokens(t).forEach(function (x) { set[x] = 1; });
      toks.forEach(function (x) { if (set[x]) score += 2; });
    }
    return score;
  }
  // 검색어와 상관없는 결과(예: 75409 → 754092 조끼런닝)를 걷어냅니다. 모두 걸러지면 원래 목록을 그대로 씁니다.
  var CAT_WORDS = {
    lego: ["레고", "lego"],
    doll: ["인형", "봉제", "마스코트", "plush", "doll"],
    figure: ["피규어", "프라모델", "건담", "figure", "model"],
    card: ["카드", "card", "tcg"],
    gacha: ["가챠", "gacha", "가샤폰"]
  };
  function catBoost(cat, title) {
    var w = CAT_WORDS[cat] || [];
    var t = String(title || "").toLowerCase();
    for (var i = 0; i < w.length; i++) if (t.indexOf(w[i]) >= 0) return 4;
    return 0;
  }
  function relFilter(q, list, titleFn, cat) {
    if (!list.length) return list;
    var nums = String(q || "").match(/\d{4,6}/g) || [];
    var pool = list;
    if (nums.length) {
      // 모델번호는 보통 띄어 씁니다 — 'VCK75409' 처럼 다른 코드에 붙은 숫자는 뒤로 뺍니다.
      var strict = list.filter(function (x) {
        return nums.every(function (n) {
          return new RegExp("(^|[\\s\\[\\]()\\-_/·,])" + n + "([\\s\\]\\[()\\-_/·,]|$)").test(String(titleFn(x) || ""));
        });
      });
      var loose = list.filter(function (x) {
        return nums.every(function (n) { return new RegExp("(^|[^0-9])" + n + "([^0-9]|$)").test(String(titleFn(x) || "")); });
      });
      pool = strict.length ? strict : (loose.length ? loose : list);
    }
    var scored = pool.map(function (x, i) {
      var base = relScore(q, titleFn(x)) + catBoost(cat, titleFn(x));
      var noisy = NOISE_RE.test(String(titleFn(x) || ""));
      return { x: x, s: base, n: noisy ? 1 : 0, i: i };
    });
    // 검색어와 맞는 것만 남기되, 호환품·부속품 글은 목록에 남기고 뒤로 보냅니다.
    var kept = scored.filter(function (o) { return o.s > 0; });
    if (!kept.length) return pool;
    kept.sort(function (a, b) { return a.n - b.n || b.s - a.s || a.i - b.i; });
    return kept.map(function (o) { return o.x; });
  }

  var ROWS = {};
  function rowHtml(r, i) {
    ROWS[r.idx] = r;
    return '<div class="dg-row" data-row="' + esc(r.idx) + '">' +
      '<span class="dg-row-th">' + imgTag(r.thumb, "dg-row-img", "") + '</span>' +
      '<span class="dg-row-body"><span class="dg-row-title">' + esc(r.title) + '</span>' +
      '<span class="dg-row-tags"><i>' + esc(r.tag || "") + '</i>' +
      (NOISE_RE.test(String(r.title || "")) ? '<i class="warn">해외·호환</i>' : '') +
      (r.med && r.med !== r.low ? '<i class="med">시세 ' + money(r.med) + '</i>' : '') + '</span>' +
      '<span class="dg-row-sub">' + esc(r.sub || "") + '</span></span>' +
      '<span class="dg-row-right"><b>' + money(r.low) + '</b>' +
      '<span class="dg-row-btns">' +
      '<button type="button" data-add="own">보유</button>' +
      '<button type="button" data-add="wish">위시</button>' +
      '</span></span>' +
      '</div>';
  }

  function addFromRow(d, r, state) {
    var entry = {
      k: uid("e"),
      pid: r.pid || "",
      title: r.title,
      name: "",
      thumb: r.thumb || "",
      cat: (r.item && r.item.cat) || d.cat || "",
      url: r.url || "",
      q: r.q || "",
      state: state,
      date: state === "own" ? todayISO() : "",
      buy: state === "own" ? r.low : 0,
      memo: "",
      price: r.low,
      mkt: { at: Date.now(), low: r.low, med: r.med || 0, usedLow: r.usedLow || 0, ebayLow: r.ebayLow || 0, newLow: r.low }
    };
    var dup = d.entries.filter(function (e) { return (entry.pid && e.pid === entry.pid) || norm(e.title) === norm(entry.title); })[0];
    var target = dup || entry;
    if (dup) {
      dup.state = state;
      if (state === "own" && !dup.date) dup.date = todayISO();
      if (state === "own" && !num(dup.buy)) dup.buy = entry.buy;
      if (!dup.mkt && entry.mkt) dup.mkt = entry.mkt;
      touch(d);
      toast("이미 담긴 상품이라 ‘" + (state === "own" ? "보유" : "위시") + "’로 바꿨어요");
    } else {
      d.entries.push(entry);
      touch(d);
      toast(state === "own" ? "보유로 담았어요 · 구매가는 나중에 고칠 수 있어요" : "위시로 담았어요");
    }
    if (view === "detail" && curId === d.id) renderDetail(d.id);
    if (state === "own") openOwnSheet(d, target.k, true);
  }

  /* ── 직접 입력 ────────────────────────────────────────────── */
  function openDirectSheet(d, preset) {
    openSheet('<div class="dg-sh-head"><h3>직접 입력해서 추가</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<p class="dg-hint2">검색에 없는 한정판·커스텀도 이름만 있으면 담을 수 있어요. 가격은 비워도 됩니다.</p>' +
      '<label class="dg-field"><span>상품 이름</span><input type="text" id="dgDTitle" maxlength="60" placeholder="예: 치이카와 클리닉 한정 마스코트" value="' + esc(preset || "") + '" /></label>' +
      '<div class="dg-field-row"><label class="dg-field"><span>가격 <i>선택</i></span><input type="number" id="dgDPrice" inputmode="numeric" placeholder="예: 45000" /></label>' +
      '<label class="dg-field"><span>수집일 <i>선택</i></span><input type="date" id="dgDDate" value="' + todayISO() + '" max="' + todayISO() + '" /></label></div>' +
      '<label class="dg-field"><span>메모 <i>선택</i></span><input type="text" id="dgDMemo" maxlength="40" placeholder="예: 생일 선물로 받음" /></label>' +
      '<div class="dg-state"><button type="button" data-st="own" class="on">보유 중</button><button type="button" data-st="wish">구하는 중</button></div>' +
      '</div>' +
      '<div class="dg-sh-actions"><button class="dg-btn primary" type="button" id="dgDirectGo">도감에 담기</button></div>');
    var state = "own";
    $("dgSheetBody").querySelectorAll("[data-st]").forEach(function (b) {
      b.addEventListener("click", function () {
        state = b.getAttribute("data-st");
        $("dgSheetBody").querySelectorAll("[data-st]").forEach(function (x) { x.classList.toggle("on", x === b); });
      });
    });
    $("dgDirectGo").addEventListener("click", function () {
      var t = String($("dgDTitle").value || "").trim();
      if (!t) { toast("상품 이름을 적어 주세요"); return; }
      var price = num($("dgDPrice").value);
      var entry = {
        k: uid("e"), pid: "", title: t.slice(0, 60), name: "", thumb: "", cat: d.cat || "",
        state: state, date: state === "own" ? ($("dgDDate").value || todayISO()) : "",
        buy: state === "own" ? price : 0, memo: String($("dgDMemo").value || "").slice(0, 40),
        price: price, mkt: price ? { at: 0, low: price, med: 0, manual: 1 } : null
      };
      d.entries.push(entry);
      touch(d);
      closeSheet();
      toast(state === "own" ? "보유로 담았어요" : "위시로 담았어요");
      if (view === "detail" && curId === d.id) renderDetail(d.id);
    });
  }

  /* ── 칸 메뉴 · 보유 정보 ─────────────────────────────────── */
  function openTileSheet(d, k, isExample) {
    var e = findEntry(d, k);
    if (!e) return;
    var owned = e.state === "own";
    var price = entryPrice(e);
    openSheet('<div class="dg-sh-head"><h3>' + esc(e.name || e.title) + '</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<div class="dg-tile-detail">' + imgTag(thumbOf(e), "dg-tile-detail-img", "") +
      '<div><div class="dg-tile-detail-name">' + esc(e.title) + '</div>' +
      '<div class="dg-tile-detail-price">' + (price ? "지금 최저 " + money(price) : "가격 확인 중") + '</div>' +
      '<div class="dg-tile-detail-state">' + (owned ? "보유 중" : "구하는 중") + (e.memo ? " · " + esc(e.memo) : "") + '</div></div></div>' +
      '<div class="dg-tile-menu">' +
      (owned
        ? '<button type="button" data-m="edit">보유 정보 수정</button><button type="button" data-m="wish">구하는 중으로 바꾸기</button>'
        : '<button type="button" data-m="edit" class="primary">보유로 등록</button><button type="button" data-m="compare">가격 비교 보기</button>') +
      (e.pid ? '<button type="button" data-m="open">키덜트드롭에서 최저가 보기</button>' : '') +
      (isExample ? '' : '<button type="button" data-m="del" class="danger">도감에서 빼기</button>') +
      '</div></div>');
    $("dgSheetBody").querySelectorAll("[data-m]").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.getAttribute("data-m");
        if (m === "edit") { closeSheet(); setTimeout(function () { openOwnSheet(d, k, false); }, 60); return; }
        if (m === "wish") {
          e.state = "wish"; e.buy = 0; e.date = ""; touch(d);
          closeSheet(); if (curId === d.id) renderDetail(d.id);
          toast("구하는 중으로 바꿨어요");
          return;
        }
        if (m === "del") {
          d.entries = d.entries.filter(function (x) { return x.k !== k; }); touch(d);
          closeSheet(); if (curId === d.id) renderDetail(d.id);
          toast("도감에서 뺐어요");
          return;
        }
        if (m === "open") { closeSheet(); openProduct(e); return; }
        if (m === "compare") { closeSheet(); setTimeout(function () { openCompareSheet(d, e); }, 60); }
      });
    });
  }

  function openOwnSheet(d, k, isNew) {
    var e = findEntry(d, k);
    if (!e) return;
    var price = entryPrice(e);
    openSheet('<div class="dg-sh-head"><h3>' + (isNew ? "보유로 담았어요" : "보유 정보") + '</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<div class="dg-tile-detail">' + imgTag(thumbOf(e), "dg-tile-detail-img", "") +
      '<div><div class="dg-tile-detail-name">' + esc(e.title) + '</div>' +
      '<div class="dg-tile-detail-price">' + (price ? "지금 최저 " + money(price) : "가격 확인 중") + '</div>' +
      '<div class="dg-tile-detail-state">구매가를 비우면 담는 날 최저가로 기록해요</div></div></div>' +
      '<div class="dg-field-row"><label class="dg-field"><span>구매가 <i>선택</i></span>' +
      '<input type="number" id="dgBuyInp" inputmode="numeric" placeholder="' + (price || "") + '" value="' + (num(e.buy) ? num(e.buy) : "") + '" /></label>' +
      '<label class="dg-field"><span>수집일</span><input type="date" id="dgDateInp" value="' + esc(e.date || todayISO()) + '" max="' + todayISO() + '" /></label></div>' +
      '<label class="dg-field"><span>메모 <i>선택</i></span><input type="text" id="dgMemoInp" maxlength="40" placeholder="예: 중고나라 3.2만원" value="' + esc(e.memo || "") + '" /></label>' +
      '</div>' +
      '<div class="dg-sh-actions"><button class="dg-btn primary" type="button" id="dgOwnSave">저장</button></div>');
    $("dgOwnSave").addEventListener("click", function () {
      e.state = "own";
      e.buy = num($("dgBuyInp").value) || price || 0;
      e.date = $("dgDateInp").value || todayISO();
      e.memo = String($("dgMemoInp").value || "").slice(0, 40);
      touch(d);
      closeSheet();
      if (curId === d.id) renderDetail(d.id);
      toast("저장했어요 · 수집일 " + mmdd(e.date));
    });
  }

  /* ── 가격 비교 시트 ──────────────────────────────────────── */
  function openCompareSheet(d, e) {
    var m = e.mkt || {};
    var rows = [];
    if (m.newLow) rows.push({ k: "new", label: "국내 신품 최저", v: m.newLow, n: (m.n && m.n.new) || 0 });
    if (m.usedLow) rows.push({ k: "used", label: "중고 3사 최저", v: m.usedLow, n: (m.n && m.n.used) || 0 });
    if (m.ebayLow) rows.push({ k: "ebay", label: "이베이 최저(배송 별도)", v: m.ebayLow, n: (m.n && m.n.ebay) || 0 });
    var price = entryPrice(e);
    openSheet('<div class="dg-sh-head"><h3>가격 비교</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<div class="dg-tile-detail">' + imgTag(thumbOf(e), "dg-tile-detail-img", "") +
      '<div><div class="dg-tile-detail-name">' + esc(e.title) + '</div>' +
      '<div class="dg-tile-detail-price">' + (m.med ? "시세 중앙 " + money(m.med) : "시세 확인 전") + '</div>' +
      '<div class="dg-tile-detail-state">' + (m.at ? hhmm(m.at) + " 확인" : "담을 때 확인한 값") + '</div></div></div>' +
      '<div class="dg-cmp">' +
      (rows.length ? rows.map(function (r) {
        return '<div class="dg-cmp-row ' + r.k + '"><span>' + r.label + (r.n ? ' <i>' + r.n + '건</i>' : '') + '</span><b>' + money(r.v) + '</b></div>';
      }).join("") : '<div class="dg-cmp-empty">저장된 시세가 없어요. 새로고침하면 지금 값을 다시 찾아요.</div>') +
      '</div>' +
      '<div class="dg-tile-menu">' +
      (e.pid ? '<button type="button" data-m="open" class="primary">키덜트드롭 최저가 · 중고 비교</button>' : '<button type="button" data-m="find" class="primary">이 이름으로 다시 찾아보기</button>') +
      (e.url ? '<button type="button" data-m="link">매물 페이지 열기</button>' : '') +
      '<button type="button" data-m="refresh">시세 새로고침</button>' +
      '<button type="button" data-m="own">보유로 등록</button>' +
      '</div></div>');
    $("dgSheetBody").querySelectorAll("[data-m]").forEach(function (b) {
      b.addEventListener("click", function () {
        var mm = b.getAttribute("data-m");
        if (mm === "open") { closeSheet(); openProduct(e); return; }
        if (mm === "link" && e.url) { try { window.open(e.url, "_blank", "noopener"); } catch (x) {} return; }
        if (mm === "own") { closeSheet(); setTimeout(function () { openOwnSheet(d, e.k, false); }, 60); return; }
        if (mm === "find") { closeSheet(); openSearchSheet(d); return; }
        if (mm === "refresh") {
          b.textContent = "확인 중…"; b.disabled = true;
          searchAll(e.q || e.title, null, { ebay: true }).then(function (res) {
            var mk = marketFor(e.title, res);
            mergeMkt(e, mk);
            if (!num(e.price) && e.mkt && e.mkt.low) e.price = e.mkt.low;
            touch(d);
            closeSheet();
            if (curId === d.id) { renderDetail(d.id); }
            toast(mk.low ? "지금 시세로 새로 확인했어요" : "지금은 시세를 찾지 못했어요");
          }).catch(function () {
            b.textContent = "시세 새로고침"; b.disabled = false;
            toast("시세를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요");
          });
        }
      });
    });
  }

  function openProduct(e) {
    if (!e) return;
    if (e.pid && typeof window.openDetail === "function") {
      try {
        var probe = null;
        try { probe = window.findItem && window.findItem(e.pid); } catch (x) { probe = null; }
        if (probe) {
          if (window.rememberItem) window.rememberItem(probe);
          window.openDetail(e.pid);
          return;
        }
      } catch (err) {}
      // 앱이 아직 이 상품을 모르면 이름으로 한 번 찾아 상세를 엽니다.
      toast("최저가를 불러오는 중…");
      fetchJSON("/api/search?q=" + encodeURIComponent(e.title) + "&page=1", 8000).then(function (d) {
        var hit = null;
        ((d && d.items) || []).forEach(function (x) { if (!hit && x && String(x.id) === String(e.pid)) hit = x; });
        if (hit && window.rememberItem && window.openDetail) {
          window.rememberItem(hit);
          window.openDetail(hit.id);
        } else if (e.url) {
          try { window.open(e.url, "_blank", "noopener"); } catch (x2) {}
        } else {
          toast("이 상품은 지금 판매처를 찾지 못했어요");
        }
      }).catch(function () { toast("최저가를 불러오지 못했어요 · 잠시 뒤 다시 시도해 주세요"); });
      return;
    }
    if (e.url) { try { window.open(e.url, "_blank", "noopener"); return; } catch (x2) {} toast("매물 페이지를 열 수 없어요"); return; }
    toast("이 상품은 아직 키덜트드롭에 없어요 · 시세만 기록했어요");
  }

  /* ── 도감 메뉴(이름 변경·공개·삭제) ─────────────────────── */
  function openMenuSheet(d) {
    openSheet('<div class="dg-sh-head"><h3>' + esc(d.title) + '</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body"><div class="dg-tile-menu">' +
      '<button type="button" data-m="rename">도감 이름 변경</button>' +
      '<button type="button" data-m="pub" class="primary">' + (d.published ? "공개 상태 관리" : "키덜트존에 공개") + '</button>' +
      '<button type="button" data-m="share">공유 카드 만들기</button>' +
      '<button type="button" data-m="del" class="danger">도감 삭제</button>' +
      '</div></div>');
    $("dgSheetBody").querySelectorAll("[data-m]").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.getAttribute("data-m");
        if (m === "rename") { closeSheet(); setTimeout(function () { openRenameSheet(d); }, 60); return; }
        if (m === "pub") { closeSheet(); setTimeout(function () { openPublishSheet(d); }, 60); return; }
        if (m === "share") { closeSheet(); setTimeout(function () { openCardSheet(d); }, 60); return; }
        if (m === "del") {
          if (!window.confirm("‘" + d.title + "’ 도감을 지울까요? 담은 기록도 함께 사라져요.")) return;
          if (d.published && d.published.id && d.published.key) unpublish(d, true);
          delete S.dogams[d.id];
          S.order = S.order.filter(function (x) { return x !== d.id; });
          saveStore(); closeSheet(); renderList(); scrollTop();
          toast("도감을 지웠어요");
        }
      });
    });
  }
  function openRenameSheet(d) {
    openSheet('<div class="dg-sh-head"><h3>도감 이름 변경</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body"><label class="dg-field"><span>이름</span><input type="text" id="dgRename" maxlength="40" value="' + esc(d.title) + '" /></label>' +
      '<label class="dg-field"><span>한 줄 설명 <i>선택</i></span><input type="text" id="dgRenameSub" maxlength="60" value="' + esc(d.sub || "") + '" /></label></div>' +
      '<div class="dg-sh-actions"><button class="dg-btn primary" type="button" id="dgRenameGo">저장</button></div>');
    $("dgRenameGo").addEventListener("click", function () {
      var t = String($("dgRename").value || "").trim();
      if (!t) { toast("이름을 적어 주세요"); return; }
      d.title = t.slice(0, 40);
      d.sub = String($("dgRenameSub").value || "").trim().slice(0, 60);
      touch(d); closeSheet(); renderDetail(d.id);
      toast("이름을 바꿨어요");
    });
  }

  /* ── 공개(키덜트존) ──────────────────────────────────────── */
  function publicEntries(d) {
    return d.entries.slice(0, 60).map(function (e) {
      return {
        pid: e.pid || "", title: e.title || "", name: e.name || "", thumb: thumbOf(e),
        cat: e.cat || d.cat || "", state: e.state === "own" ? "own" : "wish",
        price: entryPrice(e)
      };
    });
  }
  function openPublishSheet(d) {
    var st = stats(d);
    if (!st.total) { toast("상품을 먼저 담아 주세요"); return; }
    if (d.published) { renderPublishedSheet(d); return; }
    openSheet('<div class="dg-sh-head"><h3>키덜트존에 공개</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body"><div class="dg-loading">공개 저장소를 확인하는 중…</div></div>');
    checkStorage().then(function (ok) {
      if (!ok) { renderStorageNotice(d); return; }
      openPublishForm(d, false);
    });
  }

  function renderStorageNotice(d) {
    openSheet('<div class="dg-sh-head"><h3>키덜트존에 공개</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<div class="dg-notice"><b>공개 저장소를 준비 중이에요</b>' +
      '<p>베타 서버에 공개 저장소가 아직 연결되지 않아 다른 사람에게 보여 줄 수 없어요. ' +
      '도감과 시세는 지금도 이 기기에 저장되고, 저장소가 연결되면 이 버튼이 바로 켜집니다.</p></div>' +
      '<div class="dg-tile-menu">' +
      '<button type="button" data-m="card" class="primary">공유 카드로 먼저 자랑하기</button>' +
      '<button type="button" data-m="close">닫기</button>' +
      '</div></div>');
    $("dgSheetBody").querySelectorAll("[data-m]").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.getAttribute("data-m");
        if (m === "card") { closeSheet(); setTimeout(function () { openCardSheet(d); }, 60); return; }
        closeSheet();
      });
    });
  }

  function renderPublishedSheet(d) {
      openSheet('<div class="dg-sh-head"><h3>공개 중</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
        '<div class="dg-sh-body"><p class="dg-hint2">이 도감은 ‘다른 사람 도감’에 공개되어 있어요' +
        (d.published.gal ? ' · 키덜트존 장식장 게시물과 연결됨' : '') + '.</p>' +
        '<div class="dg-tile-menu">' +
        '<button type="button" data-m="gal" class="primary">' + (d.published.gal ? "키덜트존 게시물 보기" : "키덜트존 구경하기") + '</button>' +
        '<button type="button" data-m="update">지금 상태로 다시 공개</button>' +
        '<button type="button" data-m="off" class="danger">공개 내리기</button>' +
        '</div></div>');
      $("dgSheetBody").querySelectorAll("[data-m]").forEach(function (b) {
        b.addEventListener("click", function () {
          var m = b.getAttribute("data-m");
          if (m === "gal") {
            closeSheet();
            try { if (window.kdGalOpen) window.kdGalOpen(d.published.gal || ""); } catch (e) {}
            return;
          }
          if (m === "update") { closeSheet(); setTimeout(function () { openPublishForm(d, true); }, 60); return; }
          if (m === "off") {
            closeSheet();
            unpublish(d, false).then(function () { renderDetail(d.id); });
          }
        });
      });
  }

  function openPublishForm(d, isUpdate) {
    var st = stats(d);
    var nick = "";
    try { nick = localStorage.getItem(NICK_KEY) || ""; } catch (e) {}
    var comment = "「" + d.title + "」 " + st.owned + "/" + st.total + " · " + st.pct + "% 채웠어요.";
    openSheet('<div class="dg-sh-head"><h3>키덜트존에 공개</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<p class="dg-hint2">공개하면 <b>다른 사람 도감</b>에 이 목록이 보여요. 구매가는 공개되지 않고, 상품 이름·사진·지금 시세만 보입니다.</p>' +
      '<label class="dg-field"><span>닉네임</span><input type="text" id="dgNick" maxlength="12" placeholder="예: 여덕집사" value="' + esc(nick) + '" /></label>' +
      '<label class="dg-field"><span>한 줄 소개</span><input type="text" id="dgComment" maxlength="60" value="' + esc(comment) + '" /></label>' +
      '<label class="dg-check"><input type="checkbox" id="dgGalChk" checked /> <span><b>키덜트존 장식장에도 올리기</b><i>도감 포스터를 장식장 게시물로 함께 올려요</i></span></label>' +
      '<p class="dg-fine">공개는 언제든 내릴 수 있어요.</p>' +
      '</div>' +
      '<div class="dg-sh-actions"><button class="dg-btn primary" type="button" id="dgPubGo">' + (isUpdate ? "다시 공개" : "공개하기") + '</button></div>');
    $("dgPubGo").addEventListener("click", function () {
      var nk = String($("dgNick").value || "").trim();
      if (!nk) { toast("닉네임을 적어 주세요"); return; }
      var cm = String($("dgComment").value || "").trim() || d.title;
      var withGal = $("dgGalChk").checked;
      try { localStorage.setItem(NICK_KEY, nk); } catch (e) {}
      closeSheet();
      publish(d, nk, cm, withGal, isUpdate);
    });
  }

  function publish(d, nick, comment, withGal, isUpdate) {
    toast("공개 준비 중…");
    var chain = Promise.resolve(null);
    if (withGal) {
      chain = buildCover(d).then(function (cover) {
        if (!cover) return null;
        var tags = d.entries.filter(function (e) { return e.pid || thumbOf(e); }).slice(0, 5).map(function (e) {
          return { id: e.pid || ("x-" + norm(e.title).slice(0, 24)), title: e.title, price: entryPrice(e), thumb: thumbOf(e), cat: e.cat || d.cat || "" };
        });
        if (!tags.length) return null;
        return fetch("/api/gallery", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ nick: nick, comment: comment.slice(0, 120), photo: cover, tags: tags, cat: d.cat || tags[0].cat || "" })
        }).then(function (r) { return r.json(); }).then(function (j) {
          return (j && j.ok && j.post && j.post.id) ? j.post.id : null;
        }).catch(function () { return null; });
      }).catch(function () { return null; });
    }
    chain.then(function (galId) {
      var st = stats(d);
      return fetch("/api/collection?dogam=1", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: d.title, nick: nick, cat: d.cat || "", gal: galId || "",
          entries: publicEntries(d),
          meta: { catLabel: d.catLabel || "", owned: st.owned, total: st.total, pct: st.pct, value: st.value, wish: st.wish }
        })
      }).then(function (r) { return r.json(); });
    }).then(function (j) {
      if (j && j.error === "storage_missing") {
        storageReady = false;
        renderStorageNotice(d);
        throw new Error("__storage");
      }
      if (!j || !j.ok || !j.id) throw new Error((j && j.error) || "publish");
      d.published = { id: j.id, key: j.key || "", gal: j.gal || "", at: Date.now(), nick: nick };
      // 서버는 gal 을 처음부터 알고 저장했으므로 응답에 없으면 목록에서 다시 확인합니다.
      touch(d);
      toast("공개했어요 · 다른 사람 도감에 보여요");
      renderDetail(d.id);
      return refreshPublishedGal(d);
    }).catch(function (e) {
      if (String((e && e.message) || "") === "__storage") return;
      toast("공개하지 못했어요. 잠시 뒤 다시 시도해 주세요");
    });
  }
  function refreshPublishedGal(d) {
    if (!d.published || !d.published.id) return Promise.resolve();
    return fetchJSON("/api/collection?dogam=" + encodeURIComponent(d.published.id), 8000).then(function (j) {
      if (j && j.ok && j.dogam && j.dogam.gal) {
        d.published.gal = j.dogam.gal;
        touch(d);
      }
    }).catch(function () {});
  }
  function unpublish(d, quiet) {
    if (!d.published || !d.published.id) { d.published = null; saveStore(); return Promise.resolve(); }
    var id = d.published.id, key = d.published.key || "";
    return fetch("/api/collection?dogam=" + encodeURIComponent(id) + "&key=" + encodeURIComponent(key), { method: "DELETE" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        d.published = null; touch(d);
        if (!quiet) toast("공개를 내렸어요");
      }).catch(function () {
        // 서버에 닿지 않아도 화면에서는 내린 것으로 두고, 다음에 다시 시도할 수 있게 남깁니다.
        d.published = null; touch(d);
        if (!quiet) toast("공개를 내렸어요 · 목록 반영은 잠시 뒤에 돼요");
      });
  }

  /* ── 남의 도감 보기 ──────────────────────────────────────── */
  function openOther(id) {
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    view = "other"; otherId = id;
    wrap.innerHTML = '<button class="dg-back" type="button" id="dgBack">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>다른 사람 도감</button>' +
      '<div class="dg-loading">도감을 불러오는 중…</div>';
    $("dgBack").addEventListener("click", function () { tab = "others"; renderList(); scrollTop(); });
    fetchJSON("/api/collection?dogam=" + encodeURIComponent(id), 9000).then(function (j) {
      if (!j || !j.ok || !j.dogam) throw new Error("not_found");
      renderOther(j.dogam);
    }).catch(function () {
      wrap.innerHTML = '<button class="dg-back" type="button" id="dgBack2">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>다른 사람 도감</button>' +
        '<div class="dg-none"><b>도감을 불러오지 못했어요</b><p>공개가 내려졌거나 잠시 문제가 있었어요.</p>' +
        '<button class="dg-btn" type="button" id="dgOtherRetry">다시 불러오기</button></div>';
      $("dgBack2").addEventListener("click", function () { tab = "others"; renderList(); scrollTop(); });
      $("dgOtherRetry").addEventListener("click", function () { openOther(id); });
    });
  }

  function renderOther(o) {
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    var meta = o.meta || {};
    var entries = (o.entries || []).map(function (e, i) {
      return { k: "o" + i, pid: e.pid, title: e.title, name: e.name, thumb: e.thumb, cat: e.cat, state: e.state, price: e.price, mkt: e.price ? { at: 0, low: e.price } : null };
    });
    var d = { id: o.id, title: o.title, sub: "", cat: o.cat, entries: entries };
    var st = stats(d);
    var html = '<button class="dg-back" type="button" id="dgBack">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>다른 사람 도감</button>' +
      '<div class="dg-detail-head"><div class="dg-chips"><span class="dg-chip pub">공개</span>' +
      (meta.catLabel || o.cat ? '<span class="dg-chip">' + esc(meta.catLabel || o.cat) + '</span>' : '') + '</div>' +
      '<h2 class="dg-detail-title">' + esc(o.title) + '</h2>' +
      '<p class="dg-detail-sub">' + esc(o.nick ? o.nick + " 님의 도감" : "공개 도감") + ' · ' + esc(ymd(String(o.created_at || "").slice(0, 10))) + ' 공개</p></div>' +
      summaryHtml(d, st) +
      '<div class="dg-actions">' +
      '<button class="dg-btn primary" type="button" id="dgCloneOther">내 도감으로 가져오기</button>' +
      '<button class="dg-btn" type="button" id="dgGalBtn">' + (o.gal ? "키덜트존 게시물" : "키덜트존 구경") + '</button>' +
      '</div>' +
      '<div class="dg-sec-head"><span class="dg-sec-title">도감 ' + st.total + '칸</span><span class="dg-sec-sub">' + st.owned + '칸 보유</span></div>' +
      gridHtmlReadonly(d) +
      '<div class="dg-foot-note">공개된 도감은 상품 이름·사진·시세만 보여요. 가져오면 내 도감에서 다시 채울 수 있어요.</div>';
    wrap.innerHTML = html;
    $("dgBack").addEventListener("click", function () { tab = "others"; renderList(); scrollTop(); });
    $("dgCloneOther").addEventListener("click", function () {
      var mine = newDogam(o.title, { cat: o.cat, catLabel: "" });
      mine.entries = entries.map(function (e) {
        return { k: uid("e"), pid: e.pid || "", title: e.title, name: e.name || "", thumb: e.thumb || "", cat: e.cat || "", state: "wish", date: "", buy: 0, memo: "", price: num(e.price), mkt: e.mkt };
      });
      saveStore();
      toast("내 도감으로 가져왔어요");
      tab = "mine";
      openDetail(mine.id);
    });
    $("dgGalBtn").addEventListener("click", function () {
      try { if (window.kdGalOpen) window.kdGalOpen(o.gal || ""); } catch (e) {}
    });
    wrap.querySelectorAll(".dg-tile").forEach(function (tile) {
      tile.addEventListener("click", function () {
        var k = tile.getAttribute("data-k");
        var e = null;
        entries.forEach(function (x) { if (x.k === k) e = x; });
        if (e) { if (e.pid) openProduct(e); else toast("이 상품은 아직 링크가 없어요"); }
      });
    });
  }
  function gridHtmlReadonly(d) {
    var html = '<div class="dg-grid">';
    d.entries.forEach(function (e) {
      var owned = e.state === "own";
      html += '<div class="dg-tile ' + (owned ? "own" : "wish") + ' ro" data-k="' + esc(e.k) + '">' +
        '<div class="dg-tile-img">' + tileImg(e) +
        '<span class="dg-tile-badge">' + (owned ? "보유" : "구하는 중") + '</span></div>' +
        '<div class="dg-tile-name">' + esc(e.name || e.title) + '</div>' +
        '<div class="dg-tile-sub' + (owned ? "" : " low") + '">' + (entryPrice(e) ? (owned ? money(entryPrice(e)) : "최저 " + money(entryPrice(e))) : "—") + '</div>' +
        '</div>';
    });
    html += '</div>';
    return html;
  }

  /* ══ 공유 포스터 카드 ═══════════════════════════════════════ */
  var FONT = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';
  var INK = "#111114", SUB = "#7c7f86", TILE = "#ece9e3", PAPER = "#f4f2ee", LINE = "#ddd9d1", ACCENT = "#111114";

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
  function setFont(ctx, w, size, ls) {
    ctx.font = w + " " + size + "px " + FONT;
    try { ctx.letterSpacing = (ls || 0) + "px"; } catch (e) {}
  }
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
    if (!lines.length) return [];
    if (norm(lines.join(" ")) !== norm(text)) lines[lines.length - 1] = fitText(ctx, lines[lines.length - 1], maxW);
    return lines;
  }

  function loadImg(src, ms) {
    return new Promise(function (resolve) {
      var u = String(src || "").trim();
      if (!u) return resolve(null);
      var img = new Image();
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; resolve(null); } }, ms || 3500);
      img.onload = function () { if (!done) { done = true; clearTimeout(timer); resolve(img); } };
      img.onerror = function () { if (!done) { done = true; clearTimeout(timer); resolve(null); } };
      try { img.crossOrigin = "anonymous"; } catch (e) {}
      img.decoding = "async";
      img.src = /^https?:/i.test(u) ? "/api/img?url=" + encodeURIComponent(u) + "&w=520&q=80" : u;
    });
  }

  function posterItems(d) {
    var list = d.entries.slice();
    // 보유를 앞에(같은 그룹 안에서는 담은 순서 그대로 — sort 는 안정 정렬).
    list.sort(function (a, b) { return (a.state === "own" ? 0 : 1) - (b.state === "own" ? 0 : 1); });
    return list;
  }

  function drawPoster(d, fmt, imgs) {
    var st = stats(d);
    var W = 1080;
    var H = fmt === "story" ? 1920 : 1350;
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    var P = 64;
    var inner = W - P * 2;

    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    // 상단 워드마크
    var topY = fmt === "story" ? 104 : 96;
    setFont(ctx, 800, 26, 1.5);
    ctx.fillStyle = INK;
    ctx.fillText("KIDULT DROP", P, topY);
    var wm = ctx.measureText("KIDULT DROP").width;
    ctx.fillStyle = ACCENT;
    ctx.fillText(".", P + wm + 2, topY);
    setFont(ctx, 700, 15, 1.2);
    ctx.fillStyle = SUB;
    ctx.textAlign = "right";
    ctx.fillText(fmt === "story" ? "MY COLLECTION" : "COLLECTION · 2026", W - P, topY - 2);
    ctx.textAlign = "left";

    // 제목
    var y = topY + (fmt === "story" ? 96 : 92);
    setFont(ctx, 800, fmt === "story" ? 82 : 74, -2);
    ctx.fillStyle = INK;
    var titleLines = wrapText(ctx, d.title, inner, 2);
    titleLines.forEach(function (ln) { ctx.fillText(ln, P, y); y += fmt === "story" ? 92 : 82; });

    // 부제 — 달성률
    y += 6;
    setFont(ctx, 600, 24, 0);
    ctx.fillStyle = SUB;
    ctx.fillText(fitText(ctx, (d.catLabel || d.sub || (st.total + " pieces")) + "  ·  " + st.owned + "/" + st.total + " 채움", inner), P, y);

    // 사진 모자이크 — 담은 칸 수만큼 그립니다(사진을 못 받은 칸은 이름이 적힌 타일).
    var slots = posterItems(d).slice(0, fmt === "story" ? 9 : 6);
    var n = slots.length;
    var cols = n <= 4 ? 2 : 3;
    var rows = Math.max(1, Math.ceil(n / cols));
    var gap = 12;
    var cell = Math.floor((inner - gap * (cols - 1)) / cols);
    var maxH = fmt === "story" ? 1010 : 660;
    if (rows * cell + (rows - 1) * gap > maxH) {
      cell = Math.floor((maxH - gap * (rows - 1)) / rows);
    }
    var gy = y + (fmt === "story" ? 74 : 66);
    var gx = P + Math.max(0, Math.floor((inner - (cell * cols + gap * (cols - 1))) / 2));
    for (var r = 0; r < rows; r++) {
      var count = Math.min(cols, n - r * cols);
      var rowW = count * cell + Math.max(0, count - 1) * gap;
      var rx = P + Math.max(0, Math.floor((inner - rowW) / 2));
      for (var c = 0; c < count; c++) {
        var idx = r * cols + c;
        var it = slots[idx];
        if (!it) break;
        drawCell(ctx, imgs[idx] || null, rx + c * (cell + gap), gy + r * (cell + gap), cell, it.state === "own", it);
      }
    }
    if (!n) {
      var boxH = fmt === "story" ? 560 : 420;
      ctx.fillStyle = TILE;
      rr(ctx, gx, gy, inner, boxH, 26); ctx.fill();
      setFont(ctx, 700, 28); ctx.fillStyle = "#a9a49a"; ctx.textAlign = "center";
      ctx.fillText("아직 담은 상품이 없어요", W / 2, gy + boxH / 2);
      ctx.textAlign = "left";
      gy += boxH;
    } else {
      gy += rows * cell + (rows - 1) * gap;
    }

    // 하단 통계 — 남는 공간이 너무 크면 사진 바로 밑으로 올려 포스터 여백을 아래에 둡니다.
    var footY = H - (fmt === "story" ? 118 : 96);
    var statY = Math.min(gy + 120, footY - 200);
    if (statY < gy + 90) statY = gy + 90;
    if (footY - 200 - (gy + 120) > 240) statY = gy + 120;

    setFont(ctx, 600, 17, 1.4);
    ctx.fillStyle = SUB;
    ctx.fillText("COLLECTED", P, statY);
    setFont(ctx, 800, 74, -2);
    ctx.fillStyle = INK;
    var pctTxt = String(st.pct) + "%";
    ctx.fillText(pctTxt, P, statY + 78);
    var pw = ctx.measureText(pctTxt).width;

    setFont(ctx, 600, 17, 1.4);
    ctx.fillStyle = SUB;
    ctx.fillText("VALUE NOW", P + pw + 84, statY);
    setFont(ctx, 800, 46, -1.5);
    ctx.fillStyle = INK;
    var vTxt = st.value ? comma(st.value) + "원" : "—";
    ctx.fillText(fitText(ctx, vTxt, inner - pw - 100), P + pw + 84, statY + 66);

    if (st.up > 0) {
      setFont(ctx, 800, 22, 0);
      var badge = "+" + st.up + "%";
      var bw = ctx.measureText(badge).width + 30;
      ctx.fillStyle = INK;
      rr(ctx, P + pw + 84, statY + 84, bw, 38, 19); ctx.fill();
      ctx.fillStyle = PAPER;
      ctx.textAlign = "center";
      ctx.fillText(badge, P + pw + 84 + bw / 2, statY + 110);
      ctx.textAlign = "left";
    }

    // 진행 바
    var barY = statY + 128;
    ctx.fillStyle = "#e2ded7";
    rr(ctx, P, barY, inner, 10, 5); ctx.fill();
    if (st.pct > 0) {
      ctx.fillStyle = INK;
      rr(ctx, P, barY, Math.max(10, (inner * Math.min(100, st.pct)) / 100), 10, 5); ctx.fill();
    }

    // 푸터
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(P, footY - 34); ctx.lineTo(W - P, footY - 34); ctx.stroke();
    setFont(ctx, 800, 20, 0.6);
    ctx.fillStyle = INK;
    ctx.fillText("KIDULT DROP.", P, footY);
    setFont(ctx, 600, 15, 0.4);
    ctx.fillStyle = SUB;
    ctx.textAlign = "right";
    ctx.fillText("kidultdrop.com", W - P, footY);
    ctx.textAlign = "left";

    return { canvas: cv, stats: st, fmt: fmt };
  }

  function drawCell(ctx, img, x, y, size, owned, entry) {
    ctx.save();
    rr(ctx, x, y, size, size, 24);
    ctx.clip();
    ctx.fillStyle = TILE;
    ctx.fillRect(x, y, size, size);
    if (img) {
      try {
        if (!owned) {
          try { ctx.filter = "grayscale(1) contrast(0.92) brightness(1.04)"; } catch (e) {}
        }
        var s = Math.min(img.width, img.height);
        var sx = (img.width - s) / 2, sy = (img.height - s) / 2;
        ctx.drawImage(img, sx, sy, s, s, x, y, size, size);
        try { ctx.filter = "none"; } catch (e2) {}
        if (!owned) {
          ctx.fillStyle = "rgba(244,242,238,0.34)";
          ctx.fillRect(x, y, size, size);
        }
      } catch (e3) {
        try { ctx.filter = "none"; } catch (e4) {}
      }
    } else {
      var label = (entry && (entry.name || entry.title)) || "";
      setFont(ctx, 800, Math.max(18, Math.round(size / 7)), -1);
      ctx.fillStyle = "#b9b3a8";
      ctx.textAlign = "center";
      ctx.fillText(fitText(ctx, label.slice(0, 8), size - 24), x + size / 2, y + size / 2 + 8);
      ctx.textAlign = "left";
    }
    ctx.restore();
    // 사진이 흰 제품이어도 칸 경계가 보이게 얇은 선을 답니다.
    ctx.strokeStyle = "rgba(17,17,20,0.06)";
    ctx.lineWidth = 1.5;
    rr(ctx, x + 0.75, y + 0.75, size - 1.5, size - 1.5, 23);
    ctx.stroke();
    // 상태 라벨
    var txt = owned ? "보유" : "구하는 중";
    setFont(ctx, 800, Math.max(15, Math.round(size / 15)), 0.4);
    var tw = ctx.measureText(txt).width + 26;
    var th = Math.max(30, Math.round(size / 9));
    var bx = x + 14, by = y + size - 14 - th;
    ctx.fillStyle = owned ? "rgba(17,17,20,0.88)" : "rgba(255,255,255,0.9)";
    rr(ctx, bx, by, tw, th, th / 2); ctx.fill();
    ctx.fillStyle = owned ? "#ffffff" : "#5c5f66";
    ctx.textAlign = "center";
    ctx.fillText(txt, bx + tw / 2, by + th / 2 + Math.round(th * 0.18));
    ctx.textAlign = "left";
  }

  function buildCard(d, fmt, imgs) {
    return drawPoster(d, fmt, imgs || []);
  }
  function buildCardAsync(d, fmt) {
    var items = posterItems(d).slice(0, fmt === "story" ? 9 : 6);
    if (!items.length) return Promise.resolve(buildCard(d, fmt, []));
    return Promise.all(items.map(function (e) { return loadImg(thumbOf(e), 3500); }))
      .then(function (imgs) { return buildCard(d, fmt, imgs); })
      .catch(function () { return buildCard(d, fmt, items.map(function () { return null; })); });
  }

  function canvasBlob(cv, type, q) {
    return new Promise(function (resolve, reject) {
      try {
        cv.toBlob(function (b) { b ? resolve(b) : reject(new Error("blob")); }, type || "image/png", q);
      } catch (e) { reject(e); }
    });
  }

  function buildCover(d) {
    return buildCardAsync(d, "feed").then(function (built) {
      var cv = document.createElement("canvas");
      cv.width = 720; cv.height = 900;
      cv.getContext("2d").drawImage(built.canvas, 0, 0, 720, 900);
      return canvasBlob(cv, "image/jpeg", 0.82).then(function (blob) {
        return new Promise(function (resolve) {
          var fr = new FileReader();
          fr.onload = function () { resolve(String(fr.result || "")); };
          fr.onerror = function () { resolve(""); };
          fr.readAsDataURL(blob);
        });
      }).then(function (dataUrl) {
        return dataUrl && dataUrl.length < 700000 ? dataUrl : "";
      });
    }).catch(function () { return ""; });
  }

  /* ── 카드 시트 ────────────────────────────────────────────── */
  var cardState = { fmt: "feed", built: null, builtFmt: "" };
  function openCardSheet(d) {
    cardState.fmt = "feed";
    cardState.built = null;
    openSheet('<div class="dg-sh-head"><h3>공유 카드</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<div class="dg-fmt"><button type="button" data-fmt="feed" class="on">피드 4:5</button><button type="button" data-fmt="story">스토리 9:16</button></div>' +
      '<div class="dg-preview"><canvas id="dgCardCanvas"></canvas></div>' +
      '<div class="dg-sh-actions two"><button class="dg-btn" type="button" id="dgSave">이미지 저장</button>' +
      '<button class="dg-btn primary" type="button" id="dgShare">공유하기</button></div>' +
      '<p class="dg-fine">카톡·인스타·문자에 그대로 올릴 수 있는 이미지예요. 보유 칸은 컬러, 구하는 칸은 흑백으로 그려져요.</p>' +
      '</div>');
    $("dgSheetBody").querySelectorAll("[data-fmt]").forEach(function (b) {
      b.addEventListener("click", function () {
        $("dgSheetBody").querySelectorAll("[data-fmt]").forEach(function (x) { x.classList.toggle("on", x === b); });
        cardState.fmt = b.getAttribute("data-fmt");
        paintPreview(d);
      });
    });
    $("dgSave").addEventListener("click", function () { saveCard(d); });
    $("dgShare").addEventListener("click", function () { shareCard(d); });
    paintPreview(d);
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { paintPreview(d); }); } catch (e) {}
  }
  function paintCanvas(cv, built) {
    cv.width = built.canvas.width;
    cv.height = built.canvas.height;
    var ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(built.canvas, 0, 0);
  }
  function paintPreview(d) {
    var cv = $("dgCardCanvas");
    if (!cv) return;
    var fmt = cardState.fmt;
    var quick = buildCard(d, fmt, []);
    cardState.built = quick; cardState.builtFmt = fmt;
    paintCanvas(cv, quick);
    buildCardAsync(d, fmt).then(function (full) {
      if (cardState.fmt !== fmt) return;
      var cv2 = $("dgCardCanvas");
      if (!cv2 || !cv2.isConnected) return;
      cardState.built = full; cardState.builtFmt = fmt;
      paintCanvas(cv2, full);
    }).catch(function () {});
  }
  function currentCard(d) {
    if (cardState.built && cardState.builtFmt === cardState.fmt) return cardState.built;
    return buildCard(d, cardState.fmt, []);
  }
  function fileName(d) {
    return "kidultdrop-" + (norm(d.title).slice(0, 18) || "dogam") + "-" + (cardState.fmt === "story" ? "story" : "feed") + ".png";
  }
  function saveCard(d) {
    var built = currentCard(d);
    canvasBlob(built.canvas, "image/png").then(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = fileName(d); a.rel = "noopener";
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.remove(); URL.revokeObjectURL(url); } catch (e) {} }, 3000);
      toast("카드 이미지를 저장했어요");
    }).catch(function () { toast("이미지를 만들지 못했어요. 화면을 캡처해 주세요"); });
  }
  function pngBlobSync(cv) {
    var d = cv.toDataURL("image/png");
    var b = atob(d.slice(d.indexOf(",") + 1));
    var u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return new Blob([u], { type: "image/png" });
  }
  function shareCard(d) {
    var built = currentCard(d);
    var file = null;
    try { file = new File([pngBlobSync(built.canvas)], fileName(d), { type: "image/png" }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
      navigator.share({ files: [file], title: d.title + " 도감", text: d.title + " 도감 · " + built.stats.pct + "%" })
        .catch(function (err) {
          if (err && (err.name === "AbortError" || err.name === "NotAllowedError")) return;
          saveCard(d);
        });
      return;
    }
    saveCard(d);
  }

  /* ── 부트 ─────────────────────────────────────────────────── */
  function boot() {
    S = loadStore();
    ensureExample().then(function () {
      var m = /[?&]dogam=([A-Za-z0-9_-]+)/.exec(location.search || "");
      if (location.hash === "#collex" || /[?&]collex=1/.test(location.search)) window.kdCollexOpen({ id: "" });
      else if (m) window.kdCollexOpen({ other: m[1] });
    }).catch(function () {});

    var nav = $("bottomNav");
    if (nav) {
      nav.addEventListener("click", function (e) {
        var b = e.target.closest(".nav-btn");
        if (b && b.getAttribute("data-nav") !== "collex" && inDogam()) closeDogam();
      }, true);
    }
    var chips = $("chips");
    if (chips) chips.addEventListener("click", function () { if (inDogam()) closeDogam(); }, true);
    var q = $("q");
    if (q) q.addEventListener("focus", function () { if (inDogam()) closeDogam(); });
    window.addEventListener("hashchange", function () {
      if (location.hash === "#collex" && !inDogam()) window.kdCollexOpen({ id: "" });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  try {
    if (document.fonts && document.fonts.load) {
      document.fonts.load('800 60px "Pretendard Variable"');
      document.fonts.load('600 26px "Pretendard Variable"');
    }
  } catch (e) {}

  window.kdCollex = { open: window.kdCollexOpen, close: closeDogam, store: function () { return S; } };
})();
