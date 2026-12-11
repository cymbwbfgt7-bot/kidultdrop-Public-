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
  var EXAMPLES = [];       // 예시 도감(data/collection.json · 남성 모드 레고 / 여성 모드 먼작귀)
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
  function blankStore() { return { v: 2, order: [], dogams: {}, exampleHidden: false, exampleSeen: false }; }
  function loadStore() {
    var st = blankStore();
    try {
      var raw = localStorage.getItem(ST_KEY);
      var obj = raw ? JSON.parse(raw) : null;
      if (obj && obj.dogams && typeof obj.dogams === "object") {
        st.dogams = obj.dogams;
        st.order = Array.isArray(obj.order) ? obj.order.filter(function (id) { return st.dogams[id]; }) : [];
        st.exampleHidden = !!obj.exampleHidden;
        st.exampleSeen = !!obj.exampleSeen;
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
    var cleanTitle = String(title || "").trim().slice(0, 40) || "내 도감";
    // 2026-12-11 사용자 제보: '새 도감 만들기'를 연타하면 빈 도감이 2개 생겼습니다.
    // 같은 이름을 2.5초 안에 또 만들면 중복으로 보고 이미 만든 도감을 그대로 돌려줍니다.
    var now = Date.now();
    for (var i = 0; i < S.order.length; i++) {
      var ex = S.dogams[S.order[i]];
      if (!ex) continue;
      if (String(ex.title || "").trim() === cleanTitle && now - (ex.createdAt || 0) < 2500) return ex;
    }
    var d = {
      id: uid("d"),
      title: cleanTitle,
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
    // 검색에서 같은 상품을 묶어 담은 칸은 '평균 시세'를 값으로 씁니다(담을 때 보여 준 숫자 그대로).
    if (e.grp && e.mkt && num(e.mkt.avg)) return num(e.mkt.avg);
    if (e.mkt && num(e.mkt.low)) return num(e.mkt.low);
    return num(e.price);
  }
  // 칸에 붙일 가격 이름 — 묶어 담은 칸은 '평균', 아니면 '최저'.
  function priceLabel(e) { return e.grp ? "평균" : "최저"; }
  // 보유 개수 — qty가 없던 기존 도감·예시는 1로 봅니다(하위 호환).
  function qtyOf(e) {
    var q = Math.round(num(e && e.qty));
    return q > 0 ? q : 1;
  }
  function stats(d) {
    var total = d.entries.length, owned = 0, value = 0, base = 0, priced = 0, wish = 0, wishPriced = 0;
    d.entries.forEach(function (e) {
      var p = entryPrice(e);
      var q = qtyOf(e);
      if (e.state === "own") {
        owned++;
        if (p > 0) { value += p * q; priced++; }
        base += (num(e.buy) || p) * q;
      } else if (p > 0) { wish += p * q; wishPriced++; }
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

  /* ── 같은 상품 묶기(검색 결과) ─────────────────────────────────
     한 상품을 검색하면 몰마다·판매글마다 다른 가격이 수십 줄로 늘어섭니다.
     품번이 같거나 이름의 핵심 낱말이 같은 것끼리 한 장으로 묶고,
     그 안의 값들은 이상치를 걷어낸 '평균 시세' 하나로 보여 줍니다. */
  // 본품이 아닌 것(아크릴 케이스·거치대·조명 키트·설명서 등) — 평균에 섞지 않고 아래로 내립니다.
  var ACC_RE = /아크릴|진열장|거치대|스탠드|브래킷|디스플레이|디오라마|조명|LED|받침대|커버|보관함|전시|홀더|장식장|미포함|블록\s*없|포함되지\s*않|부품만|설명서|호환|레플리카|케이스/i;
  // 상태·판매 표현은 '같은 상품'을 가르는 기준에서 뺍니다.
  var TITLE_COND = { "판매": 1, "판매합니다": 1, "판매해요": 1, "팝니다": 1, "팔아요": 1, "처분": 1, "정품": 1, "새상품": 1, "새제품": 1, "미개봉": 1, "미사용": 1, "중고": 1, "개당": 1, "일괄": 1, "완성품": 1, "완조립": 1, "조립": 1, "분해": 1, "역순": 1, "택포": 1, "무료배송": 1, "급처": 1, "구해요": 1, "삽니다": 1 };
  // 크기·수량만 적은 낱말도 상품을 가르지 않습니다(60cm, 40, 12색 …). '종'은 세트 구성이라 남깁니다.
  var SIZE_TOKEN = /^\d+(\.\d+)?(cm|mm|ml|kg|g|p|개|입|색|인치)?$/;
  function modelNoOf(s) {
    var m = String(s || "").match(/\d{4,6}/g) || [];
    for (var i = 0; i < m.length; i++) {
      var v = Number(m[i]);
      // 연도(2027)는 품번이 아닙니다.
      if (v >= 1000 && v <= 99999 && !(v >= 1900 && v <= 2100)) return m[i];
    }
    return "";
  }
  function productKey(title, series) {
    var no = modelNoOf(title);
    if (no) return "no:" + no;
    var core = tokens(title).filter(function (t) {
      return !series[t] && !TITLE_COND[t] && !SIZE_TOKEN.test(t);
    });
    if (!core.length) return "tt:" + String(title || "").trim().toLowerCase();
    core.sort();
    return "tk:" + core.join(" ");
  }
  function accTitle(title) {
    var t = String(title || "");
    if (NOISE_RE.test(t) || ACC_RE.test(t)) return true;
    // 품번이 서로 다른 세트를 여러 개 늘어놓은 ‘묶음 글’은 한 상품으로 묶지 않고 기타로 내립니다.
    var m = t.match(/\d{4,6}/g) || [], uniq = {}, cnt = 0;
    for (var i = 0; i < m.length; i++) {
      var v = Number(m[i]);
      if (v >= 1000 && v <= 99999 && !(v >= 1900 && v <= 2100) && !uniq[m[i]]) { uniq[m[i]] = 1; cnt++; }
    }
    return cnt >= 3;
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

  function collectPrices(res, title, pid, agg) {
    var n = (res.new && res.new.items) || [];
    var u = (res.used && res.used.items) || [];
    var e = (res.ebay && res.ebay.items) || [];
    // 같은 상품 id가 검색 결과에 있으면 제목 매칭보다 그 상품의 지금 가격을 먼저 믿습니다.
    // ("75192" 검색에 섞이는 아크릴 케이스·조명 키트 같은 다른 상품 가격을 집어 오지 않습니다.)
    // 단, 검색에서 여러 매물을 묶어 담은 칸(agg)은 그 한 상품이 아니라 묶음 전체의 평균을 다시 냅니다.
    if (pid && !agg) {
      var hn = null, hu = null, k;
      for (k = 0; k < n.length; k++) if (n[k] && String(n[k].id) === String(pid)) { hn = n[k]; break; }
      if (!hn) for (k = 0; k < u.length; k++) if (u[k] && String(u[k].id) === String(pid)) { hu = u[k]; break; }
      var hp = hn ? num(hn.now) : (hu ? num(hu.price) : 0);
      if (hp) {
        return {
          newP: hn ? [hp] : [], usedP: hu ? [hp] : [], ebayP: [],
          newLow: hn ? hp : 0, usedLow: hu ? hp : 0, ebayLow: 0,
          med: hp, usedMed: hu ? hp : 0,
          n: { new: hn ? 1 : 0, used: hu ? 1 : 0, ebay: 0 },
          low: hp
        };
      }
    }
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
    var sum = 0;
    for (var i = 0; i < all.length; i++) sum += all[i];
    return {
      newP: newP, usedP: usedP, ebayP: ebayP,
      newLow: newP.length ? Math.min.apply(null, newP) : 0,
      usedLow: usedP.length ? Math.min.apply(null, usedP) : 0,
      ebayLow: ebayP.length ? Math.min.apply(null, ebayP) : 0,
      med: median(all),
      avg: all.length ? Math.round(sum / all.length) : 0,
      usedMed: median(usedP),
      n: { new: newP.length, used: usedP.length, ebay: ebayP.length },
      low: all.length ? Math.min.apply(null, all) : 0
    };
  }

  function marketFor(title, res, pid, agg) {
    var p = collectPrices(res, title, pid, agg);
    // 한 칸의 '지금 가치'는 같은 상품의 신품 최저가를 먼저 봅니다. 신품이 없을 때만 중고·이베이로 내려갑니다.
    // (중고 목록에는 같은 품번의 미니피규어·부속품이 싸게 섮여 실제 세트 가치를 까내리는 일이 있습니다.)
    var low = p.newLow || p.usedLow || p.ebayLow || 0;
    return {
      at: Date.now(),
      low: low,
      med: p.med,
      avg: p.avg,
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
      // 렌더 직후 한 프레임 더 올려, 칩 바가 붙은 뒤에도 '+ 새 도감 만들기'가 가리지 않게 합니다(#58586).
      try {
        requestAnimationFrame(function () { window.scrollTo({ top: 0, behavior: "auto" }); });
      } catch (e7b) {}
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
  // examples[] 를 읽고, 예전 형식(example 하나)도 그대로 받습니다.
  function ensureExample() {
    if (EXAMPLES.length) return Promise.resolve(EXAMPLES);
    return fetchJSON(EXAMPLE_URL, 8000).then(function (d) {
      var list = (d && Array.isArray(d.examples)) ? d.examples : (d && d.example ? [d.example] : []);
      EXAMPLES = list.filter(function (x) { return x && Array.isArray(x.entries) && x.entries.length; });
      return EXAMPLES;
    }).catch(function () {
      EXAMPLES = [];
      return EXAMPLES;
    });
  }
  // 지금 모드(남/여)에 맞는 예시를 앞에 둡니다. 남성 모드면 레고, 여성 모드면 먼작귀.
  function modeNow() {
    try {
      var m = document.documentElement.getAttribute("data-mode");
      if (m === "female" || m === "male") return m;
      var ls = localStorage.getItem("kd_mode");
      if (ls === "female" || ls === "male") return ls;
    } catch (e) {}
    return "male";
  }
  function exampleList() {
    var m = modeNow();
    return EXAMPLES.map(function (ex, i) { return { ex: ex, i: i }; })
      .sort(function (a, b) {
        var sa = (a.ex["for"] === m) ? 0 : 1, sb = (b.ex["for"] === m) ? 0 : 1;
        return sa - sb || a.i - b.i;
      })
      .map(function (x) { return x.ex; });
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
        // 예시는 절반을 이미 채운 상태로 보여 줍니다 — 진행 바·보유 시세·카드가 바로 체험되게.
        var owned = i < 3;
        return {
          k: "ex" + i,
          pid: e.pid || "",
          title: e.title || "",
          name: e.name || "",
          thumb: e.thumb || "",
          cat: e.cat || "",
          q: e.q || ex.q || "",
          state: owned ? "own" : "wish",
          date: owned ? "2026-11-02" : "",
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
      '<h2 class="dg-title">도감</h2>' +
      '<p class="dg-sub">모으는 것을 한 칸씩 채워 보세요.</p>' +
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
    var showEx = EXAMPLES.length && !S.exampleHidden;
    // 예시를 한 번이라도 열어 봤거나 내 도감이 있으면, 예시는 내 목록 아래로 내립니다.
    var exBottom = !!(S.exampleSeen || list.length);
    var exBlock = showEx
      ? '<div class="dg-ex-head"><span>예시 도감' + (exBottom ? '' : ' <i>눌러서 바로 체험해 보세요</i>') + '</span>' +
        '<button class="dg-ex-hide" type="button" id="dgHideEx">숨기기</button></div>' +
        '<div class="dg-cards">' + exampleList().map(function (ex) { return cardHtml(exampleAsDogam(ex), true); }).join("") + '</div>'
      : "";
    html += '<button class="dg-new" type="button" id="dgNewBtn">' +
      '<span class="dg-new-ic" aria-hidden="true">+</span>' +
      '<span class="dg-new-txt"><b>새 도감 만들기</b></span>' +
      '</button>';

    if (!exBottom) html += exBlock;

    if (list.length) {
      html += '<div class="dg-list-head"><span>' + list.length + '개</span>' +
        '<span class="dg-list-sum">' + list.reduce(function (n, d) { return n + stats(d).owned; }, 0) + '점 보유</span></div>';
      html += '<div class="dg-cards">' + list.map(cardHtml).join("") + '</div>';
    } else {
      html += '<p class="dg-empty-line">' + (showEx
        ? '아직 만든 도감이 없어요. ' + (exBottom ? '아래' : '위') + ' 예시 도감을 눌러 보거나 새로 만들어 보세요.'
        : '아직 만든 도감이 없어요.') + '</p>';
    }

    if (exBottom) html += exBlock;

    if (EXAMPLES.length && S.exampleHidden) {
      html += '<button class="dg-restore" type="button" id="dgShowEx">예시 도감 다시 보기</button>';
    }
    html += '<div class="dg-foot-note">도감은 이 기기에 저장되고, 공개한 도감만 다른 사람에게 보여요.</div>';
    wrap.innerHTML = html;

    bindTop(wrap);
    var nb = $("dgNewBtn");
    if (nb) nb.addEventListener("click", openCreateSheet);
    var sx = $("dgShowEx");
    if (sx) sx.addEventListener("click", function () {
      S.exampleHidden = false; saveStore(); renderList();
      toast("예시 도감을 다시 보여요");
    });
    // 목록 화면에서도 예시를 바로 숨길 수 있게(상세 안에만 있던 버튼을 밖으로 꺼냈습니다).
    wrap.querySelectorAll("#dgHideEx").forEach(function (hb) {
      hb.addEventListener("click", function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        S.exampleHidden = true; saveStore(); renderList(); scrollTop();
        toast("예시 도감을 숨겼어요");
      });
    });
    wrap.querySelectorAll("[data-new]").forEach(function (b) { b.addEventListener("click", openCreateSheet); });
    wrap.querySelectorAll("[data-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-open");
        if (id.indexOf("__ex:") === 0) openExample(id.slice(5));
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
    var right = st.total ? (st.owned + "/" + st.total + " 보유") : "";
    return '<button class="dg-card' + (isExample ? " is-example" : "") + '" type="button" data-open="' +
      (isExample ? "__ex:" + esc(d.id) : esc(d.id)) + '">' +
      '<span class="dg-card-mosaic">' + mosaic +
      (d.published ? '<span class="dg-pub-badge">공개</span>' : '') +
      '</span>' +
      '<span class="dg-card-body">' +
      '<span class="dg-card-title">' + esc(d.title) + '</span>' +
      '<span class="dg-card-sub">' + esc(d.sub || (st.total ? st.total + "개" : "빈 도감")) + '</span>' +
      '<span class="dg-card-line"><span class="dg-bar"><i style="width:' + st.pct + '%"></i></span>' +
      (right ? '<span class="dg-card-pct">' + right + '</span>' : '') + '</span>' +
      '<span class="dg-card-go">보기 ›</span>' +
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
          '<div class="dg-empty-title">아직 공개된 도감이 없어요</div>' +
          '<p class="dg-empty-sub">내 도감을 공개하면 여기에 보여요.</p>' +
          '<button class="dg-empty-btn" type="button" id="dgGoMine">내 도감 공개하기</button>' +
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
      '<div class="dg-empty-title">공개 도감을 준비 중이에요</div>' +
      '<p class="dg-empty-sub">내 도감은 지금도 이 기기에 저장돼요.</p>' +
      '<button class="dg-empty-btn" type="button" id="dgGoMine2">내 도감 보러 가기</button>' +
      '</div>';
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
      '<span class="dg-card-mosaic">' + mosaic + '<span class="dg-pub-badge">공개</span></span>' +
      '<span class="dg-card-body">' +
      '<span class="dg-card-title">' + esc(o.title) + '</span>' +
      '<span class="dg-card-sub">' + esc(o.nick ? o.nick + " 님" : "공개 도감") + (meta.catLabel || o.cat ? ' · ' + esc(meta.catLabel || o.cat) : '') + '</span>' +
      '<span class="dg-card-line"><span class="dg-bar"><i style="width:' + pct + '%"></i></span>' +
      '<span class="dg-card-pct">' + num(meta.total) + '개 · ' + num(meta.owned) + '개 보유</span></span>' +
      '</span></button>';
  }

  function openExample(id) {
    var src = null;
    EXAMPLES.forEach(function (x) { if (!src && x.id === id) src = x; });
    if (!src) src = exampleList()[0] || null;
    if (!src) { toast("예시 도감을 불러오지 못했어요"); return; }
    if (!S.exampleSeen) { S.exampleSeen = true; saveStore(); }
    view = "detail";
    curId = null;
    renderExample(exampleAsDogam(src));
  }

  function renderExample(ex) {
    var wrap = $("kdCollexBody");
    if (!wrap) return;
    var st = stats(ex);
    var html = '<button class="dg-back" type="button" id="dgBack">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>도감 목록</button>' +
      '<div class="dg-detail-head">' +
      '<h2 class="dg-detail-title">' + esc(ex.title) + '</h2>' +
      (ex.sub ? '<p class="dg-detail-sub">' + esc(ex.sub) + '</p>' : '') +
      '</div>' +
      summaryHtml(ex, st) +
      '<div class="dg-actions grid">' +
      '<button class="dg-btn primary" type="button" id="dgClone">내 도감으로 복제</button>' +
      '<button class="dg-btn" type="button" id="dgCardEx">공유 카드 만들기</button>' +
      '</div>' +
      '<div class="dg-actions">' +
      '<button class="dg-btn" type="button" id="dgHideEx">예시 도감 숨기기</button>' +
      '</div>' +
      '<p class="dg-ex-note">예시예요 · 3종은 <b>보유 중</b>, 3종은 <b>구하는 중</b>으로 채워 뒀어요. ‘내 도감으로 복제’하면 그대로 내 기록이 돼요.</p>' +
      '<p class="dg-note" id="dgNote"></p>' +
      gridHtml(ex, st, true);
    wrap.innerHTML = html;

    $("dgBack").addEventListener("click", function () { renderList(); scrollTop(); });
    $("dgCardEx").addEventListener("click", function () { openCardSheet(ex); });
    $("dgClone").addEventListener("click", function () {
      var d = newDogam(ex.title, { sub: ex.sub, cat: ex.cat, catLabel: ex.catLabel });
      d.entries = ex.entries.map(function (e) {
        return Object.assign({}, e, { k: uid("e"), state: "own" === e.state ? "own" : "wish", date: "", buy: 0, mkt: null });
      });
      saveStore();
      toast("예시를 내 도감으로 가져왔어요 · 보유 표시는 그대로예요");
      openDetail(d.id);
    });
    $("dgHideEx").addEventListener("click", function () {
      S.exampleHidden = true; saveStore();
      toast("예시 도감을 숨겼어요");
      renderList(); scrollTop();
    });
    bindGrid(ex, true);
    refreshEntries(ex, true);
  }

  /* ── 화면: 내 도감 상세 ───────────────────────────────────── */
  function summaryHtml(d, st) {
    var valTxt = st.priced ? money(st.value) : "—";
    var left = st.total - st.owned;
    var wishTxt = st.wish ? money(st.wish) : "—";
    return '<div class="dg-sum">' +
      '<div class="dg-sum-top"><div class="dg-pct-wrap"><b>' + st.pct + '</b><i>%</i></div>' +
      '<div class="dg-sum-count">' + st.owned + ' / ' + st.total + '</div></div>' +
      '<div class="dg-bar big"><i style="width:' + st.pct + '%"></i></div>' +
      '<div class="dg-sum-cells">' +
      '<div class="dg-sum-cell"><span>보유 시세' + (st.up > 0 ? ' <em class="dg-up">+' + st.up + '%</em>' : '') + '</span><b>' + valTxt + '</b>' +
      (st.owned && !st.priced ? '<u>가격 확인 중</u>' : '') + '</div>' +
      '<div class="dg-sum-cell"><span>남은 금액</span><b>' + wishTxt + '</b>' +
      (left && !st.wish ? '<u>확인 중</u>' : '') + '</div>' +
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
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>도감 목록</button>' +
      '<div class="dg-detail-head">' +
      '<div class="dg-detail-row"><h2 class="dg-detail-title">' + esc(d.title) + '</h2>' +
      '<button class="dg-more" type="button" id="dgMenu" aria-label="도감 관리 메뉴">⋯</button></div>' +
      (d.sub ? '<p class="dg-detail-sub">' + esc(d.sub) + '</p>' : '') +
      (d.published ? '<p class="dg-detail-pub">공개 중</p>' : '') +
      '</div>' +
      summaryHtml(d, st) +
      '<div class="dg-actions grid">' +
      '<button class="dg-btn primary" type="button" id="dgAdd">+ 상품 추가</button>' +
      '<button class="dg-btn" type="button" id="dgCard"' + (st.owned ? "" : " disabled") + '>카드 만들기</button>' +
      '<button class="dg-btn" type="button" id="dgPub">' + (d.published ? "공개 관리" : "키덜트존에 공개") + '</button>' +
      '<button class="dg-btn" type="button" id="dgRefresh">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.2A8 8 0 1 0 18 16"/><path d="M20 4.6v6.6h-6.4"/></svg>시세 새로고침</button>' +
      '</div>' +
      '<p class="dg-note" id="dgNote"></p>' +
      '<p class="dg-tiles-hint">상품을 누르면 <b>보유 중 표시</b> · <b>구하는 중 되돌리기</b> · <b>도감에서 삭제</b>를 할 수 있어요.</p>' +
      gridHtml(d, st, false);
    wrap.innerHTML = html;

    $("dgBack").addEventListener("click", function () { renderList(); scrollTop(); });
    $("dgAdd").addEventListener("click", function () { openSearchSheet(d); });
    var cb = $("dgCard");
    if (cb) cb.addEventListener("click", function () {
      if (!stats(d).owned) { toast("먼저 한 칸을 보유로 채워 주세요"); return; }
      openCardSheet(d);
    });
    $("dgRefresh").addEventListener("click", function () { refreshAll(d, true); });
    $("dgPub").addEventListener("click", function () { openPublishSheet(d); });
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
        sub = price ? priceLabel(e) + " " + money(price) : "가격 확인 중";
      }
      html += '<div class="dg-tile ' + (owned ? "own" : "wish") + '" data-k="' + esc(e.k) + '">' +
        '<div class="dg-tile-img">' + tileImg(e) +
        (qtyOf(e) > 1 ? '<span class="dg-tile-q">×' + qtyOf(e) + '</span>' : '') + '</div>' +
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
        openTileSheet(d, k, isExample);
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
    var patch = Object.assign({}, mkt);
    // 묶어 담은 칸은 평균을 유지합니다. 이번에 평균을 못 구했으면 담을 때 값을 그대로 둡니다.
    if (e.grp) {
      patch.grp = 1;
      if (!num(patch.avg) && e.mkt && num(e.mkt.avg)) patch.avg = e.mkt.avg;
    }
    e.mkt = Object.assign({}, e.mkt || {}, patch, { low: low });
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
    var running = 0, total = list.length, finished = 0;
    if (!total) { if (done) done(); return; }
    var seq = ++refreshSeq;
    // 같은 검색어를 쓰는 칸은 한 번만 조회해 나눠 씁니다(예시·같은 상품 여러 칸이 훨씬 빨라집니다).
    var queue = [], byQ = {};
    list.forEach(function (e) {
      var q = e.q || e.title;
      if (!byQ[q]) { byQ[q] = { q: q, items: [] }; queue.push(byQ[q]); }
      byQ[q].items.push(e);
    });
    var qi = 0;
    function next() {
      if (qi >= queue.length && running === 0) { if (done) done(); return; }
      while (running < 2 && qi < queue.length) {
        (function (job, idx) {
          running++;
          // 자동 갱신은 신품·중고만(요청 수를 줄입니다). 직접 새로고침할 때만 이베이까지 봅니다.
          searchAll(job.q, null, { ebay: withEbay && idx < 3 }).then(function (res) {
            job.items.forEach(function (e) {
              try { apply(e, marketFor(e.title, res, e.pid, !!e.grp)); } catch (x) {}
              finished++;
            });
          }).catch(function () {
            job.items.forEach(function (e) { apply(e, null); finished++; });
          }).then(function () {
            running--;
            if (view === "detail") paintProgress(finished, total);
            next();
          });
        })(queue[qi], qi);
        qi++;
      }
    }
    if (view === "detail") paintProgress(0, total);
    next();
  }
  function paintProgress(done, total) {
    var el = $("dgNote");
    if (!el) return;
    // 기준 문구가 비어 있어도(data-base="") 다시 저장하지 않아야 진행 문구가 지워집니다.
    if (!el.hasAttribute("data-base")) el.setAttribute("data-base", el.innerHTML);
    var base = el.getAttribute("data-base") || "";
    el.innerHTML = done < total ? '<span class="dg-live">시세 확인 중 ' + done + '/' + total + '</span>' + (base ? ' · ' + base : '') : base;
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
        sub.textContent = price ? priceLabel(e) + " " + money(price) : "가격 확인 중";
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
  // 시트를 여닫을 때마다 번호를 올려, 늦게 도착한 응답이 닫은 시트를 다시 열지 않게 합니다.
  var sheetToken = 0;
  function closeSheet() {
    sheetToken++;
    var el = $("dgSheet");
    if (el) el.classList.remove("open");
    try { document.body.style.overflow = ""; } catch (e) {}
  }
  function openSheet(html) {
    var el = sheetEl();
    sheetToken++;
    $("dgSheetBody").innerHTML = html;
    el.classList.add("open");
    try { document.body.style.overflow = "hidden"; } catch (e) {}
    // 어느 시트든 오른쪽 위에 큰 × 닫기 버튼이 늘 보이게 합니다(44×44 터치 영역).
    var x = $("dgSheetX");
    if (x) {
      x.innerHTML = "&times;";
      x.setAttribute("aria-label", "닫기");
      x.title = "닫기";
    } else {
      var body = $("dgSheetBody");
      var head = body.querySelector(".dg-sh-head");
      if (!head) {
        body.insertAdjacentHTML("afterbegin", '<div class="dg-sh-head"><h3></h3>' +
          '<button class="dg-sh-x" type="button" id="dgSheetX" aria-label="닫기" title="닫기">&times;</button></div>');
      }
      x = $("dgSheetX");
    }
    if (x) x.addEventListener("click", closeSheet);
    var sc = $("dgSheetBody").querySelector(".dg-sh-body, .dg-sheet-scroll");
    if (sc) sc.scrollTop = 0;
  }
  // 입력창에 포커스를 줄 때 브라우저(iOS)가 스크롤 영역을 밀어 올려 맨 위 요소(검색창)가 잘리는 것을 막습니다.
  function focusNoScroll(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
    var box = $("dgSheetBody");
    var sc = box && box.querySelector(".dg-sh-body");
    if (sc && sc.scrollTop) sc.scrollTop = 0;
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
    try { setTimeout(function () { focusNoScroll(inp); }, 120); } catch (e) {}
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
    var goBusy = false;
    function go() {
      if (goBusy) return;
      var t = String(inp.value || "").trim();
      if (!t) { toast("도감 이름을 적어 주세요"); try { inp.focus(); } catch (e) {} return; }
      goBusy = true;
      var goBtn = $("dgCreateGo");
      if (goBtn) { goBtn.disabled = true; goBtn.textContent = "만드는 중…"; }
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
      '<div class="dg-sh-dock"><div class="dg-search"><input type="search" id="dgQ" placeholder="상품명 · 모델번호 (예: 75409)" enterkeyhint="search" autocomplete="off" />' +
      '<button type="button" id="dgQGo" aria-label="검색">검색</button></div></div>' +
      '<div class="dg-sh-body">' +
      '<div class="dg-sugg" id="dgSugg">' + ["치이카와", "시나모롤", "실바니안", "레고 75409", "건담 RG", "포켓몬 카드"].map(function (t) {
        return '<button type="button" data-q="' + esc(t) + '">' + esc(t) + '</button>';
      }).join("") + '</div>' +
      '<div class="dg-srcbar" id="dgSrcBar"></div>' +
      '<div class="dg-results" id="dgResults"><div class="dg-hint">상품 이름을 적으면 <b>국내 신품 · 중고 3사 · 이베이</b>를 한 번에 찾아 시세를 계산해요.</div></div>' +
      '<div class="dg-sh-foot"><button class="dg-direct" type="button" id="dgDirect">찾는 상품이 없어요 · 직접 입력해서 추가</button></div>' +
      '</div>');

    var q = $("dgQ");
    try { setTimeout(function () { focusNoScroll(q); }, 120); } catch (e) {}
    // 결과 목록을 굴리면 검색 도크 아래에 얇은 경계선을 보여 줍니다.
    var scBody = $("dgSheetBody").querySelector(".dg-sh-body");
    var dock = $("dgSheetBody").querySelector(".dg-sh-dock");
    if (scBody && dock) {
      var onScroll = function () { dock.classList.toggle("is-scrolled", scBody.scrollTop > 1); };
      scBody.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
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
    var built = buildProducts(q, d, res);
    RESULT = { products: built.products, shown: 0, d: d, q: q };
    if (!built.products.length && !built.acc.length) {
      box.onclick = null;
      box.innerHTML = '<div class="dg-none"><b>‘' + esc(q) + '’ 검색 결과가 없어요</b>' +
        '<p>이름을 조금 바꿔 보거나, 아래에서 직접 입력해 도감에 담을 수 있어요.</p>' +
        '<button class="dg-btn primary" type="button" id="dgNoneDirect">직접 입력해서 추가</button></div>';
      var nd = $("dgNoneDirect");
      if (nd) nd.addEventListener("click", function () { openDirectSheet(d, q); });
      return;
    }
    var bits = [];
    if (built.counts.new) bits.push("신품 " + built.counts.new);
    if (built.counts.used) bits.push("중고 " + built.counts.used);
    if (built.counts.ebay) bits.push("이베이 " + built.counts.ebay);
    var html = '<div class="dg-res-sum">상품 <b>' + built.products.length + '</b>개' +
      (bits.length ? ' · ' + esc(bits.join(" · ")) + '건 기준' : '') + '</div>' +
      '<div id="dgProdList"></div>' +
      '<button class="dg-more-btn" id="dgMore" type="button"></button>';
    if (built.acc.length) {
      html += '<div class="dg-acc-wrap"><button class="dg-acc-btn" id="dgAccBtn" type="button">부속품·기타 <b>' + built.acc.length + '</b>건 보기</button>' +
        '<div class="dg-acc" id="dgAcc" hidden>' + built.acc.map(accRowHtml).join("") + '</div></div>';
    }
    if (partial) html += '<div class="dg-loadrow">나머지 결과를 모으는 중…</div>';
    box.innerHTML = html;
    box.onclick = function (ev) { onResultClick(ev, d, q); };
    paintResultBatch();
  }

  var RESULT = null;

  // 결과 한 장 = 같은 상품 하나. 흩어진 가격은 평균 시세 하나로만 보여 줍니다.
  function resultCardHtml(g, d) {
    ROWS[g.idx] = g;
    var n = g.nNew + g.nUsed + g.nEbay;
    var bits = [];
    if (g.nNew) bits.push("신품 " + g.nNew);
    if (g.nUsed) bits.push("중고 " + g.nUsed);
    if (g.nEbay) bits.push("이베이 " + g.nEbay);
    var sub = bits.join(" · ") + "건";
    if (n > 1 && g.low && g.avg && g.low !== g.avg) sub += " · 최저 " + money(g.low);
    return '<div class="dg-prod" data-row="' + esc(g.idx) + '">' +
      '<span class="dg-prod-th">' + imgTag(g.thumb, "dg-prod-img", "") + '</span>' +
      '<span class="dg-prod-body">' +
      '<span class="dg-prod-title">' + esc(g.title) + '</span>' +
      '<span class="dg-prod-meta">' + esc(sub) + '</span></span>' +
      '<span class="dg-prod-right"><span class="dg-prod-avg"><span>' + (n > 1 ? "평균" : "시세") + '</span>' +
      '<b>' + ((g.avg || g.low) ? money(g.avg || g.low) : "확인 중") + '</b></span>' +
      addBtnHtml(d, g) + '</span>' +
      '</div>';
  }

  // 이미 담아 둔 상품인지 — 상품 id·제목·품번 순서로 확인합니다.
  function findInDogam(d, g) {
    var no = modelNoOf(g.title);
    for (var i = 0; i < d.entries.length; i++) {
      var e = d.entries[i];
      if (g.pid && e.pid === g.pid) return e;
      if (norm(e.title) === norm(g.title)) return e;
      var en = modelNoOf(e.title);
      if (no && en && no === en) return e;
    }
    return null;
  }
  function addBtnHtml(d, g) {
    var ex = findInDogam(d, g);
    return '<button class="dg-addbtn' + (ex ? " on" : "") + '" type="button" data-add="toggle" aria-label="' +
      (ex ? "담김 · 누르면 취소" : "도감에 담기") + '">' + (ex ? "✓ 담김" : "+ 담기") + '</button>';
  }
  function paintCardStates(d) {
    var list = $("dgProdList");
    if (!list) return;
    list.querySelectorAll(".dg-prod").forEach(function (row) {
      var g = ROWS[row.getAttribute("data-row")];
      if (!g) return;
      var b = row.querySelector("[data-add='toggle']");
      if (!b) return;
      var ex = findInDogam(d, g);
      b.className = "dg-addbtn" + (ex ? " on" : "");
      b.textContent = ex ? "✓ 담김" : "+ 담기";
      b.setAttribute("aria-label", ex ? "담김 · 누르면 취소" : "도감에 담기");
    });
  }

  function accRowHtml(x) {
    return '<div class="dg-acc-row" data-accrow="1" data-pid="' + esc(x.pid || "") + '" data-url="' + esc(x.url || "") + '">' +
      '<span class="dg-acc-th">' + imgTag(x.thumb, "dg-acc-img", "") + '</span>' +
      '<span class="dg-acc-title">' + esc(x.title) + '</span>' +
      '<b>' + (x.price ? money(x.price) : "—") + '</b></div>';
  }

  function paintResultBatch() {
    if (!RESULT) return;
    var list = $("dgProdList");
    if (!list) return;
    var chunk = RESULT.products.slice(RESULT.shown, RESULT.shown + 12);
    if (chunk.length) list.insertAdjacentHTML("beforeend", chunk.map(function (g) { return resultCardHtml(g, RESULT.d); }).join(""));
    RESULT.shown += chunk.length;
    var more = $("dgMore");
    if (more) {
      var left = RESULT.products.length - RESULT.shown;
      if (left > 0) { more.style.display = ""; more.textContent = "대표 상품 " + left + "개 더 보기"; }
      else more.style.display = "none";
    }
  }

  function onResultClick(ev, d, q) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var accBtn = t.closest("#dgAccBtn");
    if (accBtn) {
      var acc = $("dgAcc");
      if (!acc) return;
      var open = acc.hasAttribute("hidden");
      if (open) acc.removeAttribute("hidden"); else acc.setAttribute("hidden", "");
      accBtn.textContent = open ? "부속품·기타 접기" : "부속품·기타 " + acc.querySelectorAll(".dg-acc-row").length + "건 보기";
      return;
    }
    if (t.closest("#dgMore")) { paintResultBatch(); return; }
    var add = t.closest("[data-add]");
    if (add) {
      ev.stopPropagation();
      var rw = add.closest("[data-row]");
      var data = rw && ROWS[rw.getAttribute("data-row")];
      if (!data) return;
      data.q = q;
      var ex = findInDogam(d, data);
      if (ex) {
        // 담김 상태에서 다시 누르면 바로 취소(빼기).
        d.entries = d.entries.filter(function (x) { return x.k !== ex.k; });
        touch(d);
        if (view === "detail" && curId === d.id) renderDetail(d.id);
        toast("도감에서 뺐어요 · 다시 누르면 담겨요");
      } else {
        addFromRow(d, data, "wish");
      }
      paintCardStates(d);
      return;
    }
    var ar = t.closest("[data-accrow]");
    if (ar) {
      var pid = ar.getAttribute("data-pid"), url = ar.getAttribute("data-url");
      if (pid) {
        try { if (window.openDetail) { closeSheet(); window.openDetail(pid); return; } } catch (e) {}
      }
      if (url) { try { window.open(url, "_blank", "noopener"); } catch (e2) {} }
      return;
    }
    var row = t.closest("[data-row]");
    if (!row) return;
    var g = ROWS[row.getAttribute("data-row")];
    if (!g) return;
    if (g.pid) {
      try { if (window.rememberItem && g.item) window.rememberItem(Object.assign({}, g.item)); } catch (e) {}
      try { if (window.openDetail) { closeSheet(); window.openDetail(g.pid); return; } } catch (e2) {}
    }
    if (g.url) { try { window.open(g.url, "_blank", "noopener"); } catch (e3) {} }
  }

  // 검색 결과 → 상품 묶음. 품번이 같거나 이름의 핵심 낱말이 같은 것끼리 한 상품으로 봅니다.
  function buildProducts(q, d, res) {
    var news = relFilter(q, (res.new && res.new.items || []).filter(function (x) { return x && x.title && num(x.now) > 0; }), function (x) { return x.title; }, d.cat)
      .filter(function (x) { return !isMismatch(q, x.title); });
    var useds = relFilter(q, (res.used && res.used.items || []).filter(function (x) { return x && x.title && num(x.price) > 0; }), function (x) { return x.title; }, d.cat)
      .filter(function (x) { return !isMismatch(q, x.title); });
    var ebays = relFilter(q, (res.ebay && res.ebay.items || []).filter(function (x) { return x && x.title && num(x.priceKrw) > 0; }), function (x) { return x.title; }, d.cat)
      .filter(function (x) { return !isMismatch(q, x.title); });
    var gNews = news.filter(function (x) { return !accTitle(x.title); });
    var gUseds = useds.filter(function (x) { return !accTitle(x.title); });
    var gEbays = ebays.filter(function (x) { return !accTitle(x.title); });
    var acc = [];
    // 본품이 하나도 없으면(검색어 자체가 부속품일 때) 부속품을 본품처럼 보여 줍니다.
    if (!gNews.length && !gUseds.length && !gEbays.length) {
      gNews = news; gUseds = useds; gEbays = ebays;
    } else {
      news.concat(useds, ebays).forEach(function (x) {
        if (!accTitle(x.title)) return;
        var isNew = news.indexOf(x) >= 0, isEbay = ebays.indexOf(x) >= 0;
        acc.push({
          title: x.title,
          thumb: x.thumbUrl || x.thumb || "",
          price: num(x.now) || num(x.price) || num(x.priceKrw),
          pid: isNew ? String(x.id || "") : "",
          url: (!isNew && x.url) || ""
        });
      });
      acc.sort(function (a, b) { return a.price - b.price; });
    }
    var titles = gNews.concat(gUseds, gEbays).map(function (x) { return x.title; });
    var series = seriesTokens(titles);
    var map = {}, list = [];
    function put(kind, x, price) {
      var k = productKey(x.title, series);
      var g = map[k];
      if (!g) {
        g = map[k] = { idx: "g" + list.length, key: k, item: null, title: "", thumb: "", pid: "", url: "",
          newP: [], usedP: [], ebayP: [], newItems: [], usedItems: [], ebayItems: [] };
        list.push(g);
      }
      if (kind === "new") { g.newP.push(price); g.newItems.push(x); }
      else if (kind === "used") { g.usedP.push(price); g.usedItems.push(x); }
      else { g.ebayP.push(price); g.ebayItems.push(x); }
    }
    gNews.forEach(function (x) { put("new", x, num(x.now)); });
    gUseds.forEach(function (x) { put("used", x, num(x.price)); });
    gEbays.forEach(function (x) { put("ebay", x, num(x.priceKrw)); });

    var counts = { new: 0, used: 0, ebay: 0 };
    list.forEach(function (g) {
      var all = trimPrices(g.newP.concat(g.usedP).concat(g.ebayP));
      var band = function (arr) {
        if (all.length < 3) return arr.filter(function (n) { return n > 0; });
        var m = median(all);
        return arr.filter(function (n) { return n > 0 && n >= m / 3 && n <= m * 3; });
      };
      var np = band(g.newP), up = band(g.usedP), ep = band(g.ebayP);
      var vals = np.concat(up, ep);
      g.nNew = np.length; g.nUsed = up.length; g.nEbay = ep.length;
      counts.new += np.length; counts.used += up.length; counts.ebay += ep.length;
      g.avg = vals.length ? Math.round(vals.reduce(function (s, n) { return s + n; }, 0) / vals.length) : 0;
      g.med = median(vals);
      g.low = vals.length ? Math.min.apply(null, vals) : 0;
      g.newLow = np.length ? Math.min.apply(null, np) : 0;
      g.usedLow = up.length ? Math.min.apply(null, up) : 0;
      g.ebayLow = ep.length ? Math.min.apply(null, ep) : 0;

      // 대표: 신품 상품(카탈로그)을 먼저, 없으면 중고·이베이 매물. 사진이 있는 쪽을 씁니다.
      var pool = g.newItems.length ? g.newItems : (g.usedItems.length ? g.usedItems : g.ebayItems);
      var rep = pool[0];
      for (var i = 0; i < pool.length; i++) {
        var it = pool[i];
        if ((it.thumbUrl || it.thumb) && !(rep.thumbUrl || rep.thumb)) { rep = it; break; }
      }
      g.rep = rep;
      g.title = String(rep.title || "").replace(/\s+/g, " ").trim();
      g.item = rep;
      g.thumb = rep.thumbUrl || rep.thumb || "";
      if (!g.thumb) {
        for (var j = 0; j < pool.length; j++) {
          if (pool[j].thumbUrl || pool[j].thumb) { g.thumb = pool[j].thumbUrl || pool[j].thumb; break; }
        }
      }
      g.pid = g.newItems.length ? String(rep.id || "") : "";
      if (g.pid) g.url = "";
      else {
        // 중고·이베이만 있는 상품은 가장 싼 매물로 바로 갈 수 있게 합니다.
        var cheap = null;
        pool.forEach(function (x) {
          var p = num(x.price) || num(x.priceKrw);
          if (p && (!cheap || p < cheap.p)) cheap = { p: p, x: x };
        });
        g.url = cheap ? (cheap.x.url || "") : "";
      }
      g.sortScore = relScore(q, g.title) + catBoost(d.cat, g.title) + (g.nNew ? 2 : 0);
      g.sortN = g.nNew + g.nUsed + g.nEbay;
    });
    list.sort(function (a, b) {
      if ((b.nNew > 0) !== (a.nNew > 0)) return b.nNew > 0 ? 1 : -1;
      if (b.sortScore !== a.sortScore) return b.sortScore - a.sortScore;
      if (b.sortN !== a.sortN) return b.sortN - a.sortN;
      return a.idx < b.idx ? -1 : 1;
    });
    list.forEach(function (g, i) { g.idx = "g" + i; });
    return { products: list, acc: acc, counts: counts };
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

  /* ── 엉뚱한 오매칭 차단 (2026-12-11 · 사용자 IMG_5367 · #58567)
     '레고 9526'을 찾았는데 품번 숫자만 겹친 'MGLH-9526 여성장갑'이 맨 위에 오는 일을 막습니다.
     · 품번이 함께 온 검색은 브랜드/시리즈 낱말(동의어 포함)이나 키덜트 상품 표지가 제목에 있어야 통과.
     · 장갑·가방·지갑 같은 패션 잡화는 검색어가 그 잡화 자체를 찾을 때만 남깁니다. */
  var KD_ALIAS = {
    "레고": ["레고", "lego"], "lego": ["레고", "lego"], "브릭": ["레고", "lego", "브릭"],
    "건담": ["건담", "gundam", "건프라", "gunpla"], "건프라": ["건담", "gundam", "건프라", "gunpla"],
    "gundam": ["건담", "gundam"], "gunpla": ["건담", "gundam", "건프라", "gunpla"],
    "산리오": ["산리오", "sanrio"], "sanrio": ["산리오", "sanrio"],
    "치이카와": ["치이카와", "chiikawa"], "chiikawa": ["치이카와", "chiikawa"],
    "시나모롤": ["시나모롤", "cinnamoroll"], "cinnamoroll": ["시나모롤", "cinnamoroll"],
    "실바니안": ["실바니안", "sylvanian"], "sylvanian": ["실바니안", "sylvanian"],
    "젤리캣": ["젤리캣", "jellycat"], "jellycat": ["젤리캣", "jellycat"],
    "포켓몬": ["포켓몬", "pokemon", "포켓몬스터"], "pokemon": ["포켓몬", "pokemon"],
    "넨도로이드": ["넨도로이드", "nendoroid"], "nendoroid": ["넨도로이드", "nendoroid"],
    "피규어": ["피규어", "figure"], "figure": ["피규어", "figure"],
    "프라모델": ["프라모델", "플라모델", "plastic model"], "가챠": ["가챠", "gacha", "캡슐"],
    "디즈니": ["디즈니", "disney"], "마블": ["마블", "marvel"], "스타워즈": ["스타워즈", "star wars"],
    "케어베어": ["케어베어", "케어 베어", "care bears", "carebears", "care bear"],
    "carebears": ["케어베어", "care bears", "carebears"],
    "해리포터": ["해리포터", "harry potter"], "가나디": ["가나디", "ganadi"]
  };
  var KD_MARK = /(레고|lego|브릭|건담|건프라|gundam|gunpla|반다이|bandai|피규어|프라모델|플라모델|figure|plush|인형|봉제|마스코트|가챠|캡슐|gacha|카드|tcg|포켓몬|pokemon|넨도로이드|nendoroid|굿스마일|코토부키야|토이|toy|케어베어|care\s*bears?)/i;
  // 원피스(애니)·반지(반지의 제왕)·코트(브랜드명) 같은 동음 오탐을 피하려고 잡화 낱말만 좁게 잡습니다.
  var APPAREL_RE = /(여성장갑|가죽장갑|장갑|핸드백|크로스백|토트백|숄더백|지갑|구두|하이힐|스니커즈|샌들|슬리퍼|니트웨어|코트|블라우스|스커트|청바지|트렌치|점퍼|패딩|머플러|목도리|스카프|브래지어|수영복|귀걸이|목걸이|팔찌|선글라스|안경테)/;
  function isMismatch(q, title) {
    var text = String(q || "").trim();
    var t = String(title || "").toLowerCase();
    if (!text || !t) return false;
    var low = text.toLowerCase();
    // 1) 패션·잡화 오매칭 — 검색어가 그 잡화 자체를 찾을 때만 남깁니다.
    if (APPAREL_RE.test(t) && !KD_MARK.test(t) && !APPAREL_RE.test(low)) return true;
    // 2) 품번 + 이름이 함께 온 검색 — 숫자만 맞고 이름이 하나도 없으면 엉뚱한 상품입니다.
    var nums = text.match(/\d{4,6}/g) || [];
    var toks = tokens(text).filter(function (x) { return !/^\d+$/.test(x); });
    if (nums.length && toks.length) {
      var need = [];
      toks.forEach(function (x) {
        var sy = KD_ALIAS[x];
        if (sy) sy.forEach(function (s) { if (need.indexOf(s) < 0) need.push(s); });
        else if (need.indexOf(x) < 0) need.push(x);
      });
      var hit = false;
      for (var i = 0; i < need.length; i++) if (t.indexOf(need[i]) >= 0) { hit = true; break; }
      if (!hit && !KD_MARK.test(t)) return true;
    }
    return false;
  }

  function addFromRow(d, r, state) {
    // 검색에서 고른 카드는 '같은 상품 여러 건의 평균 시세'입니다. 그 숫자를 그대로 담고,
    // grp 표시를 남겨서 상세 칸·시세 새로고침도 같은 방식(평균)으로 맞춥니다.
    var avg = num(r.avg);
    var low = avg || num(r.low);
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
      buy: state === "own" ? low : 0,
      memo: "",
      price: low,
      grp: avg ? 1 : 0,
      mkt: {
        at: Date.now(), low: num(r.low) || low, med: num(r.med) || avg, avg: avg,
        usedLow: num(r.usedLow), ebayLow: num(r.ebayLow), newLow: num(r.newLow) || (r.nNew ? num(r.low) : 0),
        n: { new: num(r.nNew), used: num(r.nUsed), ebay: num(r.nEbay) }, grp: avg ? 1 : 0
      }
    };
    // 품번이 같은 칸은 제목이 조금 달라도 같은 상품으로 봅니다.
    var entryNo = modelNoOf(entry.title);
    var dup = d.entries.filter(function (e) {
      if (entry.pid && e.pid === entry.pid) return true;
      if (norm(e.title) === norm(entry.title)) return true;
      var no = modelNoOf(e.title);
      return !!(entryNo && no && entryNo === no);
    })[0];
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
      toast(state === "own"
        ? (avg && (r.nNew + r.nUsed + r.nEbay) > 1 ? "평균 " + money(avg) + "으로 담았어요 · 구매가는 나중에 고칠 수 있어요" : "보유로 담았어요 · 구매가는 나중에 고칠 수 있어요")
        : (avg && (r.nNew + r.nUsed + r.nEbay) > 1 ? "평균 " + money(avg) + "으로 위시에 담았어요" : "위시로 담았어요"));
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
    var q0 = qtyOf(e);
    openSheet('<div class="dg-sh-head"><h3>' + esc(e.name || e.title) + '</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<div class="dg-tile-detail">' + imgTag(thumbOf(e), "dg-tile-detail-img", "") +
      '<div><div class="dg-tile-detail-name">' + esc(e.title) + '</div>' +
      '<div class="dg-tile-detail-price">' + (price ? (e.grp ? "평균 시세 " : "지금 최저 ") + money(price) : "가격 확인 중") +
        (q0 > 1 && price ? " · ×" + q0 + " = " + money(price * q0) : "") + '</div>' +
      '<div class="dg-tile-detail-state">' + (owned ? "보유 중" : "구하는 중") + (e.memo ? " · " + esc(e.memo) : "") + '</div></div></div>' +
      '<label class="dg-field"><span>이름 <i>내가 부르는 이름</i></span>' +
      '<input type="text" id="dgNameInp" maxlength="60" placeholder="예: 9526 아나킨 스카이워커" value="' + esc(e.name || "") + '" /></label>' +
      '<div class="dg-field"><span>보유 개수</span>' +
      '<div class="dg-step" id="dgStep"><button type="button" data-step="-1" aria-label="하나 줄이기">−</button>' +
      '<b id="dgQtyVal">' + q0 + '</b>' +
      '<button type="button" data-step="1" aria-label="하나 늘리기">+</button>' +
      '<em id="dgQtySum">' + (price ? money(price) : "—") + '</em></div></div>' +
      '<div class="dg-tile-menu">' +
      (owned
        ? '<button type="button" data-m="edit" class="primary">구매가·수집일 수정</button>' +
          '<button type="button" data-m="wish">구하는 중으로 되돌리기</button>'
        : '<button type="button" data-m="edit" class="primary">보유 중으로 표시</button>') +
      '<button type="button" data-m="compare">가격 비교 보기</button>' +
      (e.pid ? '<button type="button" data-m="open">키덜트드롭에서 최저가 보기</button>' : '') +
      (isExample ? '' : '<button type="button" data-m="del" class="danger">도감에서 삭제</button>') +
      '</div></div>' +
      '<div class="dg-sh-actions"><button class="dg-btn primary" type="button" id="dgTileSave">저장</button></div>');
    // 개수 스테퍼 — 저장 전에도 합계를 바로 보여 줍니다(최소 1, 최대 99).
    var qv = q0;
    var qEl = $("dgQtyVal"), qSum = $("dgQtySum");
    function paintQty() {
      if (qEl) qEl.textContent = String(qv);
      if (qSum) qSum.textContent = price ? money(price * qv) : "—";
    }
    $("dgStep").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-step]");
      if (!b) return;
      var step = Number(b.getAttribute("data-step")) || 0;
      qv = Math.max(1, Math.min(99, qv + step));
      paintQty();
    });
    $("dgTileSave").addEventListener("click", function () {
      if (isExample) { toast("예시 도감이에요 · 복제하면 수정할 수 있어요"); return; }
      var nm = String($("dgNameInp").value || "").trim().slice(0, 60);
      var changed = (nm !== String(e.name || "")) || (qv !== qtyOf(e));
      e.name = nm;
      e.qty = qv;
      touch(d);
      closeSheet();
      if (curId === d.id) renderDetail(d.id);
      toast(changed ? "저장했어요" + (qv > 1 ? " · ×" + qv : "") : "바뀐 내용이 없어요");
    });
    $("dgSheetBody").querySelectorAll("[data-m]").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.getAttribute("data-m");
        if (m === "edit") {
          if (owned) { closeSheet(); setTimeout(function () { openOwnSheet(d, k, false); }, 60); }
          else {
            e.state = "own"; e.date = todayISO(); if (!num(e.buy)) e.buy = entryPrice(e);
            touch(d); closeSheet(); if (curId === d.id) renderDetail(d.id);
            toast("보유 중으로 표시했어요");
          }
          return;
        }
        if (m === "wish") {
          e.state = "wish"; e.buy = 0; e.date = ""; touch(d);
          closeSheet(); if (curId === d.id) renderDetail(d.id);
          toast("구하는 중으로 되돌렸어요");
          return;
        }
        if (m === "del") {
          if (isExample) { toast("예시 도감이에요 · 복제하면 정리할 수 있어요"); return; }
          d.entries = d.entries.filter(function (x) { return x.k !== k; }); touch(d);
          closeSheet(); if (curId === d.id) renderDetail(d.id);
          toast("도감에서 삭제했어요");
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
      '<div class="dg-tile-detail-price">' + (price ? (e.grp ? "평균 시세 " : "지금 최저 ") + money(price) : "가격 확인 중") + '</div>' +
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
    if (e.grp && m.avg) rows.push({ k: "avg", label: "묶은 평균 시세", v: m.avg, n: ((m.n && (m.n.new + m.n.used + m.n.ebay)) || 0) });
    if (m.newLow) rows.push({ k: "new", label: "국내 신품 최저", v: m.newLow, n: (m.n && m.n.new) || 0 });
    if (m.usedLow) rows.push({ k: "used", label: "중고 3사 최저", v: m.usedLow, n: (m.n && m.n.used) || 0 });
    if (m.ebayLow) rows.push({ k: "ebay", label: "이베이 최저(배송 별도)", v: m.ebayLow, n: (m.n && m.n.ebay) || 0 });
    var price = entryPrice(e);
    openSheet('<div class="dg-sh-head"><h3>가격 비교</h3><button class="dg-sh-x" type="button" id="dgSheetX">닫기</button></div>' +
      '<div class="dg-sh-body">' +
      '<div class="dg-tile-detail">' + imgTag(thumbOf(e), "dg-tile-detail-img", "") +
      '<div><div class="dg-tile-detail-name">' + esc(e.title) + '</div>' +
      '<div class="dg-tile-detail-price">' + (e.grp && m.avg ? "평균 시세 " + money(m.avg) : (m.med ? "시세 중앙 " + money(m.med) : "시세 확인 전")) + '</div>' +
      '<div class="dg-tile-detail-state">' + (m.at ? hhmm(m.at) + " 확인" : "담을 때 확인한 값") + '</div></div></div>' +
      '<div class="dg-cmp">' +
      (rows.length ? rows.map(function (r) {
        return '<div class="dg-cmp-row ' + r.k + '"><span>' + r.label + (r.n ? ' <i>' + r.n + '건</i>' : '') + '</span><b>' + money(r.v) + '</b></div>';
      }).join("") : '<div class="dg-cmp-empty">저장된 시세가 없어요. 새로고침하면 지금 값을 다시 찾아요.</div>') +
      '</div>' +
      '<div class="dg-tile-menu">' +
      (e.state === "own"
        ? '<button type="button" data-m="edit">보유 정보 수정</button><button type="button" data-m="wish">구하는 중으로 되돌리기</button>'
        : '<button type="button" data-m="own" class="primary">보유 중으로 표시</button>') +
      (e.pid ? '<button type="button" data-m="open">키덜트드롭 최저가 · 중고 비교</button>' : '<button type="button" data-m="find">이 이름으로 다시 찾아보기</button>') +
      (e.url ? '<button type="button" data-m="link">매물 페이지 열기</button>' : '') +
      '<button type="button" data-m="refresh">시세 새로고침</button>' +
      '<button type="button" data-m="del" class="danger">도감에서 삭제</button>' +
      '</div></div>');
    $("dgSheetBody").querySelectorAll("[data-m]").forEach(function (b) {
      b.addEventListener("click", function () {
        var mm = b.getAttribute("data-m");
        if (mm === "open") { closeSheet(); openProduct(e); return; }
        if (mm === "link" && e.url) { try { window.open(e.url, "_blank", "noopener"); } catch (x) {} return; }
        if (mm === "own") { closeSheet(); setTimeout(function () { openOwnSheet(d, e.k, false); }, 60); return; }
        if (mm === "edit") { closeSheet(); setTimeout(function () { openOwnSheet(d, e.k, false); }, 60); return; }
        if (mm === "wish") {
          e.state = "wish"; e.buy = 0; e.date = ""; touch(d);
          closeSheet(); if (curId === d.id) renderDetail(d.id);
          toast("구하는 중으로 되돌렸어요");
          return;
        }
        if (mm === "del") {
          d.entries = d.entries.filter(function (x) { return x.k !== e.k; }); touch(d);
          closeSheet(); if (curId === d.id) renderDetail(d.id);
          toast("도감에서 삭제했어요");
          return;
        }
        if (mm === "find") { closeSheet(); openSearchSheet(d); return; }
        if (mm === "refresh") {
          b.textContent = "확인 중…"; b.disabled = true;
          searchAll(e.q || e.title, null, { ebay: true }).then(function (res) {
            var mk = marketFor(e.title, res, e.pid, !!e.grp);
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
          // iOS 앱 안 웹뷰에서 window.confirm 이 막혀 '삭제가 안 되는' 경우가 있어
          // 브라우저 대화상자 대신 한 번 더 누르는 방식으로 바꿨습니다(2026-12-11 #58597).
          if (b.getAttribute("data-armed") !== "1") {
            b.setAttribute("data-armed", "1");
            b.textContent = "한 번 더 누르면 지워요";
            toast("한 번 더 누르면 도감이 지워져요");
            return;
          }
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
    var my = sheetToken;
    checkStorage().then(function (ok) {
      // 기다리는 사이 사용자가 시트를 닫았으면 다시 열지 않습니다.
      if (my !== sheetToken) return;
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
      '<div class="dg-detail-head">' +
      '<h2 class="dg-detail-title">' + esc(o.title) + '</h2>' +
      '<p class="dg-detail-sub">' + esc(o.nick ? o.nick + " 님의 도감" : "공개 도감") + ' · ' + esc(ymd(String(o.created_at || "").slice(0, 10))) + ' 공개</p></div>' +
      summaryHtml(d, st) +
      '<div class="dg-actions">' +
      '<button class="dg-btn primary" type="button" id="dgCloneOther">내 도감으로 가져오기</button>' +
      '<button class="dg-btn" type="button" id="dgGalBtn">' + (o.gal ? "키덜트존 게시물" : "키덜트존 구경") + '</button>' +
      '</div>' +
      gridHtmlReadonly(d);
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
        '<div class="dg-tile-img">' + tileImg(e) + '</div>' +
        '<div class="dg-tile-name">' + esc(e.name || e.title) + '</div>' +
        '<div class="dg-tile-sub' + (owned ? "" : " low") + '">' + (entryPrice(e) ? (owned ? money(entryPrice(e)) : priceLabel(e) + " " + money(entryPrice(e))) : "—") + '</div>' +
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
    ctx.fillText(fitText(ctx, (d.catLabel || d.sub || (st.total + "점")) + "  ·  " + st.owned + "/" + st.total + " 채움", inner), P, y);

    var footY = H - (fmt === "story" ? 118 : 96);
    var statY = footY - 210;

    // 사진 모자이크 — 담은 칸 수만큼 그립니다(사진을 못 받은 칸은 이름이 적힌 타일).
    var slots = posterItems(d).slice(0, fmt === "story" ? 9 : 6);
    var n = slots.length;
    var cols = n <= 4 ? 2 : 3;
    var rows = Math.max(1, Math.ceil(n / cols));
    var gap = 12;
    var gy0 = y + (fmt === "story" ? 74 : 66);
    // 통계는 아래쪽에 고정하고, 사진 칸은 남은 높이에 맞춰 줄여 겹치지 않게 합니다.
    var availH = Math.max(240, statY - 40 - gy0);
    var cell = Math.floor((inner - gap * (cols - 1)) / cols);
    var maxH = Math.min(fmt === "story" ? 1010 : 660, availH);
    if (rows * cell + (rows - 1) * gap > maxH) {
      cell = Math.floor((maxH - gap * (rows - 1)) / rows);
    }
    var gridH = rows * cell + (rows - 1) * gap;
    // 네 칸 이하면 위아래 여백이 고루 보이게 가운데로 옮깁니다.
    var gy = (n && n <= 4) ? gy0 + Math.max(0, Math.floor((availH - gridH) / 2)) : gy0;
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
      var boxH = Math.min(fmt === "story" ? 560 : 420, maxH);
      ctx.fillStyle = TILE;
      rr(ctx, gx, gy, inner, boxH, 26); ctx.fill();
      setFont(ctx, 700, 28); ctx.fillStyle = "#a9a49a"; ctx.textAlign = "center";
      ctx.fillText("아직 담은 상품이 없어요", W / 2, gy + boxH / 2);
      ctx.textAlign = "left";
      gy += boxH;
    } else {
      gy += rows * cell + (rows - 1) * gap;
    }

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
      // 라벨 줄 오른쪽 끝에 붙여 값·진행 바와 겹치지 않게 합니다.
      ctx.fillStyle = INK;
      rr(ctx, W - P - bw, statY - 32, bw, 38, 19); ctx.fill();
      ctx.fillStyle = PAPER;
      ctx.textAlign = "center";
      ctx.fillText(badge, W - P - bw / 2, statY - 6);
      ctx.textAlign = "left";
    }

    // 진행 바
    var barY = statY + 130;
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
    // 개수 표기(×2) — 사진 위 오른쪽 위에 작은 알약으로만.
    var qn = entry ? (Math.round(num(entry.qty)) || 1) : 1;
    if (qn > 1) {
      var qtxt = "×" + qn;
      setFont(ctx, 800, Math.max(15, Math.round(size / 15)), 0.2);
      var qw2 = ctx.measureText(qtxt).width + 24;
      var qh2 = Math.max(30, Math.round(size / 9));
      var qx2 = x + size - 14 - qw2, qy2 = y + 14;
      ctx.fillStyle = "rgba(255,255,255,0.94)";
      rr(ctx, qx2, qy2, qw2, qh2, qh2 / 2); ctx.fill();
      ctx.fillStyle = "#111114";
      ctx.textAlign = "center";
      ctx.fillText(qtxt, qx2 + qw2 / 2, qy2 + qh2 / 2 + Math.round(qh2 * 0.18));
      ctx.textAlign = "left";
    }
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
    // 시세가 늦게 도착해도 카드의 보유 시세가 따라 갱신되게, 값이 차면 다시 그립니다(최대 15초).
    var cardTries = 0;
    var cardTimer = setInterval(function () {
      var cvNow = $("dgCardCanvas");
      if (!cvNow || !cvNow.isConnected) { clearInterval(cardTimer); return; }
      cardTries++;
      if (stats(d).value > 0) { clearInterval(cardTimer); paintPreview(d); return; }
      if (cardTries > 6) clearInterval(cardTimer);
    }, 2500);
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
