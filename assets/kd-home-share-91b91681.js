
/* ───────── 공유 · 딥링크 (로컬 시안 · kidultdrop-share-preview) ─────────
   · 공유 링크: ?q=상품 / ?used=매물 / ?store=매장 / ?cal=발매일정
   · 미리보기(og:title·og:description·og:image)는 서버가 채웁니다.
     functions/_og.js (Cloudflare Pages) 또는 preview/server.py (로컬) — 같은 data/og-index.json 을 읽습니다.
   · 사진은 상품·매장·일정의 실제 원본만 씁니다(가격·로고를 박은 합성 카드 없음). */
(function () {
  "use strict";

  var S = { opts: null, calItem: null };

  function siteBase() {
    try {
      if (location.protocol === "http:" || location.protocol === "https:") return location.origin;
    } catch (e) {}
    return "https://kidultdrop.com";
  }
  function absImg(u) {
    var s = String(u || "").trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    return siteBase() + "/" + s.replace(/^\/+/, "");
  }
  // 공유 주소: 파라미터 → https://<host>/?q=… (배포된 본섬에서는 kidultdrop.com)
  function shareUrl(params) {
    var parts = [];
    Object.keys(params).forEach(function (k) {
      var v = params[k];
      if (v === undefined || v === null || v === "") return;
      parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(v));
    });
    return siteBase() + "/?" + parts.join("&");
  }
  window.kdShareUrl = shareUrl;

  /* ── 공유 시트(대체 UI): navigator.share 가 없는 PC·인앱 브라우저에서만 뜨는 단추 1개 시트 ── */
  window.kdShareSheetClose = function () {
    var el = document.getElementById("kdShareSheet");
    if (el) el.classList.remove("open");
    S.opts = null;
  };
  function sheetOpen(opts) {
    S.opts = opts || {};
    var thumb = document.getElementById("kdShareThumb");
    var img = opts.image ? absImg(opts.image) : "";
    if (thumb) {
      thumb.innerHTML = img ? '<img src="' + esc(img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.hidden=true">' : "";
      // 실제 사진이 없는 공유(매장 등)는 빈 사진 칸을 두지 않습니다.
      thumb.hidden = !img;
    }
    var tt = document.getElementById("kdShareTitle");
    if (tt) tt.textContent = opts.title || "키덜트드롭";
    var sub = document.getElementById("kdShareSub");
    if (sub) {
      sub.textContent = opts.sub || "";
      sub.hidden = !opts.sub;
    }
    var uu = document.getElementById("kdShareUrl");
    if (uu) {
      var shown = String(opts.url || "").replace(/^https?:\/\//, "");
      try { shown = decodeURI(shown); } catch (e) {}
      uu.textContent = shown;
    }
    var el = document.getElementById("kdShareSheet");
    if (el) el.classList.add("open");
  }

  /* ── 공유 진입점: 모바일은 OS 공유 시트, 아니면 위 시트 ──
     긴 문구(text)는 넘기지 않습니다 — 카톡에 노란 말풍선이 길게 붙기 때문입니다.
     링크 카드 안의 사진·제목·한 줄은 미리보기(og)가 채웁니다. */
  window.kdShare = function (opts) {
    var o = opts || {};
    var url = o.url || siteBase() + "/";
    var title = String(o.title || "키덜트드롭").slice(0, 60);
    // 휴대폰(터치)에서만 OS 공유 시트를 씁니다. PC 브라우저는 navigator.share 가 있어도
    // 창이 안 뜨거나 실패하는 경우가 많아, 항상 우리 공유 시트(사진·제목·링크 + 복사)를 보입니다.
    var touch = false;
    try { touch = (navigator.maxTouchPoints || 0) > 0 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ""); } catch (e) {}
    if (navigator.share && touch) {
      try {
        navigator.share({ title: title, url: url }).catch(function (err) {
          // 사용자가 OS 시트를 그냥 닫은 경우에는 아무것도 띄우지 않습니다.
          if (err && err.name === "AbortError") return;
          sheetOpen({ title: title, sub: o.sub, url: url, image: o.image });
        });
        return;
      } catch (e2) {}
    }
    sheetOpen({ title: title, sub: o.sub, url: url, image: o.image });
  };

  /* ── 상품(신품) 공유 ── */
  function isLive(id, it) {
    return String(id || "").indexOf("live-") === 0 || (it && it.cat === "live");
  }
  window.kdShareItem = function (id) {
    var it = null;
    try { it = findItem(id); } catch (e) {}
    if (!it) return;
    try { syncItemNow(it); } catch (e) {}
    var title = String(it.title || "").trim();
    var key = isLive(id, it) ? title.slice(0, 70) : String(it.id || it.code || title);
    var price = Number(it.now) || 0;
    var url = shareUrl({ q: key });
    var sub = price ? "지금 최저가 " + fmt(price) : "";
    window.kdShare({ title: title || "키덜트드롭 최저가", sub: sub, url: url, image: it.thumbUrl || it.img || "" });
    try { if (window.kdTrack) kdTrack("share", { product: title.slice(0, 120), id: String(id), cta: "detail_share" }); } catch (e) {}
  };

  /* ── 중고 매물 공유 ── */
  window.kdShareUsed = function () {
    var entry = null;
    try { entry = usedDetailEntry; } catch (e) {}
    if (!entry || !entry.rep) return;
    var rep = entry.rep;
    var q = "";
    try { q = usedEntryQuery(entry); } catch (e) {}
    var url = shareUrl({ used: rep.id, kw: q });
    var price = Number(rep.price) || 0;
    var plats = { daangn: "당근마켓", joongna: "중고나라", bunjang: "번개장터" };
    var sub = [price ? fmt(price) : "", plats[rep.platform] || "중고"].filter(Boolean).join(" · ");
    window.kdShare({ title: String(rep.title || "중고 매물"), sub: sub, url: url, image: rep.thumb || "" });
    try { if (window.kdTrack) kdTrack("share", { product: String(rep.title || "").slice(0, 120), id: String(rep.id), cta: "used_share" }); } catch (e) {}
  };

  /* ── 매장 공유 ── */
  window.kdShareStore = function (store) {
    if (!store) return;
    var url = shareUrl({ store: store.id });
    var where = [store.zone, store.addr].filter(Boolean).join(" · ");
    window.kdShare({ title: store.name, sub: where, url: url, image: "" });
    try { if (window.kdTrack) kdTrack("share", { store: String(store.id || ""), name: String(store.name || "").slice(0, 80), cta: "store_share" }); } catch (e) {}
  };

  /* ── 발매 일정 공유 ── */
  window.kdShareCal = function (it) {
    if (!it) return;
    var key = String(it.search || it.title || "").trim();
    if (!key) return;
    var url = shareUrl({ cal: key });
    var sub = kdCalDateLabel(it.d, it) + " 발매";
    window.kdShare({ title: key, sub: sub, url: url, image: it.img || "" });
    try { if (window.kdTrack) kdTrack("share", { product: key.slice(0, 120), cta: "cal_share" }); } catch (e) {}
  };

  /* ── 캘린더 상세 시트 ── */
  function kdCalDateLabel(d, it) {
    try {
      var ds = String(d || "");
      // 2026-12-27 (#89528): 일자 없는 "YYYY-MM" 은 "2026년 12월 일" 로 깨지던 것 + 주차 정보가 있으면 "2026년 12월 4주차".
      if (/^\d{4}-\d{2}$/.test(ds)) {
        var ap = it && typeof kdCalApproxWhen === "function" ? kdCalApproxWhen(it) : null;
        return kdCalMonthLabel(ds + "-01") + (ap ? " " + ap.text : "");
      }
      return kdCalMonthLabel(ds.slice(0, 7) + "-01") + " " + ds.slice(8, 10) + "일";
    } catch (e) { return String(d || ""); }
  }
  function calKeyOf(it) { return String(it.search || it.title || "").trim(); }
  function findCal(key) {
    var k = String(key || "").replace(/\s+/g, "").toLowerCase();
    if (!k) return null;
    var list = Array.isArray(KD_CAL_DATA) ? KD_CAL_DATA : [];
    for (var i = 0; i < list.length; i++) {
      if (calKeyOf(list[i]).replace(/\s+/g, "").toLowerCase() === k) return list[i];
    }
    for (var j = 0; j < list.length; j++) {
      var t = calKeyOf(list[j]).replace(/\s+/g, "").toLowerCase();
      if (t && (t.indexOf(k) >= 0 || k.indexOf(t) >= 0)) return list[j];
    }
    return null;
  }
  window.kdCalSheetClose = function () {
    var el = document.getElementById("kdCalSheet");
    if (el) el.classList.remove("open");
    S.calItem = null;
  };
  window.kdCalSheetOpen = function (it) {
    if (!it) return;
    S.calItem = it;
    var body = document.getElementById("kdCalSheetBody");
    if (!body) return;
    var st = kdCalStatus(it.d), dd = kdCalDday(it.d);
    var p = kdCalParse(it.d);
    var approx = p && !p.d ? kdCalApproxWhen(it) : null;
    var cat = null;
    try { for (var i = 0; i < KD_CAL_CATS.length; i++) if (KD_CAL_CATS[i].id === it.cat) cat = KD_CAL_CATS[i]; } catch (e) {}
    var pre = null;
    try { pre = kdCalPre(it); } catch (e) {}
    var note = ""; try { note = kdCalNoteText(it); } catch (e) {}
    var where = ""; try { where = kdCalWhereText(it); } catch (e) {}
    var price = ""; try { price = kdCalPrice(it); } catch (e) {}
    var dow = p && p.d ? ["일", "월", "화", "수", "목", "금", "토"][kdCalWhen(it.d).getDay()] : "";
    var dateTxt = p ? (p.d ? p.m + "월 " + p.d + "일" + (dow ? " (" + dow + ")" : "") : (approx ? p.y + "년 " + p.m + "월 " + approx.text : p.y + "년 " + p.m + "월")) : "일정 미정";
    var ddText = approx ? approx.badge : (dd && dd.text ? dd.text : "");
    var bigDate = p ? (p.d ? String(p.m) + "." + String(p.d) : String(p.m) + "월") : "-";
    var subDate = p && p.d && dow ? dow + (ddText ? " · " + ddText : "") : (approx ? approx.text : (ddText ? ddText + " 발매" : ""));
    body.innerHTML =
      '<div class="kdcal-sheet-date"><b>' + esc(bigDate) + '</b>' +
        '<span>' + esc(subDate) + '</span></div>' +
      '<div class="kdcal-sheet-hero">' +
        '<div style="min-width:0;flex:1 1 auto;">' +
          '<h4 class="kdcal-sheet-title">' + esc(it.title || "") + '</h4>' +
          '<div class="kdc-tags"><span class="kdc-status ' + esc(st.cls) + '">' + esc(st.text) + '</span>' +
            '<span class="kdc-cat"><i style="--c:' + esc(cat ? cat.color : "#6b7280") + '"></i>' + esc(cat ? cat.label : "") + '</span>' +
            (it.tag ? '<span class="kdc-tag">' + esc(it.tag) + '</span>' : "") + '</div>' +
        '</div>' +
        (it.img ? '<img src="' + esc(it.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : "") +
      '</div>' +
      '<div class="kdcal-sheet-rows">' +
        '<div><b>발매일</b><span>' + esc(dateTxt) + '</span></div>' +
        (price ? '<div><b>가격</b><span>' + esc(price) + (note ? " · " + esc(note) : "") + '</span></div>' : "") +
        (where ? '<div><b>유통</b><span>' + esc(where) + '</span></div>' : "") +
        (cat ? '<div><b>장르</b><span>' + esc(cat.label) + '</span></div>' : "") +
      '</div>' +
      (pre ? '<div class="kdcal-sheet-acts"><a class="primary" href="' + esc(pre.u) + '" target="_blank" rel="noopener sponsored" data-track-product="' + esc(it.title) + '" data-track-mall="' + esc(pre.m) + '" data-cta="cal_preorder">' + esc(pre.m) + ' 사전예약 ' + esc(fmt(pre.p)) + '</a></div>' : "");
    var el = document.getElementById("kdCalSheet");
    if (el) el.classList.add("open");
    try { if (window.kdTrack) kdTrack("cal_view", { product: String(it.title || "").slice(0, 120), cta: "cal_sheet" }); } catch (e) {}
  };

  /* ── 딥링크: 상품 (?q=) ── */
  function norm(s) { return String(s || "").replace(/\s+/g, "").toLowerCase(); }
  function findLocalProduct(raw) {
    var q = String(raw || "").trim();
    if (!q) return null;
    var hit = null;
    try { hit = findItem(q); } catch (e) {}
    if (hit) return hit;
    var nq = norm(q);
    var pools = [];
    try { pools.push(ITEMS, LIVE_ITEMS); } catch (e) {}
    for (var p = 0; p < pools.length; p++) {
      for (var i = 0; i < pools[p].length; i++) {
        var it = pools[p][i];
        if (String(it.code || "") === q) return it;
        if (norm(it.title) === nq) return it;
      }
    }
    return null;
  }
  function pickLiveMatch(q) {
    var nq = norm(q);
    var list = [];
    try { list = LIVE_ITEMS || []; } catch (e) {}
    var i, it;
    for (i = 0; i < list.length; i++) { it = list[i]; if (norm(it.title) === nq) return it; }
    for (i = 0; i < list.length; i++) { it = list[i]; if (String(it.code || "") === String(q).trim()) return it; }
    for (i = 0; i < list.length; i++) {
      it = list[i];
      var t = norm(it.title);
      if (t.indexOf(nq) >= 0 || nq.indexOf(t) >= 0) return it;
    }
    // 숫자 모델명만 같은 경우(예: 75453) — 제목에 그 숫자가 다 들어간 첫 상품
    var digits = String(q).replace(/[^0-9]/g, "");
    if (digits.length >= 4) {
      for (i = 0; i < list.length; i++) {
        if (String(list[i].title || "").replace(/[^0-9]/g, "").indexOf(digits) >= 0) return list[i];
      }
    }
    return list[0] || null;
  }
  window.kdOpenSharedProduct = function (raw) {
    var q = String(raw || "").trim();
    if (!q) return false;
    var local = findLocalProduct(q);
    if (local) {
      window.__kdShareQ = "";
      try { openDetail(local.id); } catch (e) {}
      return true;
    }
    var qEl = document.getElementById("q");
    if (qEl) qEl.value = q.slice(0, 60);
    var p = null;
    try { p = runLiveSearch(q.slice(0, 60), 1); } catch (e) {}
    if (!p || typeof p.then !== "function") return false;
    p.then(function () {
      var best = pickLiveMatch(q);
      if (best) { try { openDetail(best.id); } catch (e) {} }
    }).catch(function () {});
    window.__kdShareQ = "";
    return true;
  };

  /* ── 딥링크: 중고 매물 (?used=&kw=) ── */
  window.kdOpenSharedUsed = function (id, kw) {
    var want = String(id || "").trim();
    if (!want) return false;
    var query = String(kw || "").trim();
    try { if (window.kdCloseMap) window.kdCloseMap(); } catch (e) {}
    try { if (window.kdCalClose) window.kdCalClose(); } catch (e) {}
    try { goUsedTab(); } catch (e) { return false; }
    if (query) {
      var qEl = document.getElementById("q");
      if (qEl) qEl.value = query;
      try { loadUsedQuery(query); } catch (e2) {}
    }
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var list = [];
      try { list = USED_ITEMS || []; } catch (e) {}
      var it = null;
      for (var i = 0; i < list.length; i++) if (String(list[i].id) === want) { it = list[i]; break; }
      if (it) {
        clearInterval(timer);
        var entry = { key: "share", label: "", kind: "model", items: [it], rep: it, price: it.price };
        try { openUsedDetail(entry); } catch (e) {}
        try { var li = document.querySelector('#list'); } catch (e) {}
        return;
      }
      if (tries >= 30) { clearInterval(timer); try { showToast("공유된 매물을 찾지 못했어요. 중고 목록에서 확인해 주세요"); } catch (e) {} }
    }, 300);
    return true;
  };

  /* ── 딥링크: 매장 (?store=) ── */
  window.kdOpenSharedStore = function (id) {
    var want = String(id || "").trim();
    if (!want) return false;
    try { if (window.kdCalClose) window.kdCalClose(); } catch (e) {}
    try { if (window.kdOpenMap) window.kdOpenMap(); } catch (e) {}
    if (typeof window.kdFocusStore === "function") {
      setTimeout(function () { try { window.kdFocusStore(want); } catch (e) {} }, 120);
    }
    return true;
  };

  /* ── 딥링크: 발매 일정 (?cal=) ── */
  window.kdOpenSharedCal = function (key) {
    var want = String(key || "").trim();
    if (!want) return false;
    try { if (window.kdCalOpen) window.kdCalOpen(); } catch (e) {}
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var it = findCal(want);
      if (it) {
        clearInterval(timer);
        window.kdCalSheetOpen(it);
        setTimeout(function () {
          var cards = document.querySelectorAll('#kdCalList .kdc[data-cal-id]');
          for (var i = 0; i < cards.length; i++) {
            if (norm(cards[i].getAttribute("data-cal-id")) === norm(calKeyOf(it))) {
              try { cards[i].scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
              cards[i].classList.add("kdc-flash");
              (function (c) { setTimeout(function () { c.classList.remove("kdc-flash"); }, 2600); })(cards[i]);
              break;
            }
          }
        }, 260);
        return;
      }
      if (tries >= 24) clearInterval(timer);
    }, 250);
    return true;
  };

  /* ── 버튼·카드 연결 ── */
  function el(id) { return document.getElementById(id); }
  try {
    var ds = el("detailShareBtn");
    if (ds) ds.addEventListener("click", function () { if (window.__kdDetailId) window.kdShareItem(window.__kdDetailId); });
    var us = el("usedDetailShareBtn");
    if (us) us.addEventListener("click", function () { window.kdShareUsed(); });
    var cs = el("kdCalShareBtn");
    if (cs) cs.addEventListener("click", function () { if (S.calItem) window.kdShareCal(S.calItem); });
    var copyBtn = el("kdShareCopyBtn");
    if (copyBtn) copyBtn.addEventListener("click", function () {
      if (!S.opts) return;
      var o = S.opts;
      // 링크만 복사합니다. 붙여넣으면 카톡이 링크 카드(사진·제목·한 줄)로 펼칩니다.
      kdCopyText(String(o.url || "")).then(function () {
        showToast("공유 링크를 복사했어요");
        try { if (window.kdTrack) kdTrack("share_copy", { cta: "share_sheet" }); } catch (e) {}
        window.kdShareSheetClose();
      }).catch(function () {
        showToast("복사에 실패했어요. 주소창의 링크를 복사해 주세요");
      });
    });
  } catch (e) {}

  // 발매 일정 카드: 누르면 상세 시트, 카드 안 공유 아이콘은 바로 공유
  try {
    var calList = el("kdCalList");
    if (calList) calList.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var share = t.closest("[data-cal-share]");
      if (share) {
        e.preventDefault(); e.stopPropagation();
        var key = share.getAttribute("data-cal-share");
        var hit = findCal(key);
        if (hit) window.kdShareCal(hit);
        return;
      }
      if (t.closest(".kdc-thumb") || t.closest("a[href]")) return; // 사진 확대·사전예약 링크는 그대로
      var card = t.closest("[data-cal-id]");
      if (!card) return;
      var item = findCal(card.getAttribute("data-cal-id"));
      if (item) window.kdCalSheetOpen(item);
    });
  } catch (e) {}

  /* ── 진입 부트: 공유 링크로 들어오면 그 상품·매물·매장·일정을 바로 엽니다 ── */
  try {
    var params = new URLSearchParams(location.search);
    var q = String(params.get("q") || "").trim();
    var used = String(params.get("used") || "").trim();
    var store = String(params.get("store") || "").trim();
    var cal = String(params.get("cal") || "").trim();
    if (used) setTimeout(function () { window.kdOpenSharedUsed(used, params.get("kw") || ""); }, 80);
    else if (store) setTimeout(function () { window.kdOpenSharedStore(store); }, 80);
    else if (cal) setTimeout(function () { window.kdOpenSharedCal(cal); }, 80);
    else if (q && window.__kdShareQ !== undefined) window.kdOpenSharedProduct(q);
    // 2026-12-30: '우리 동네 가챠샵 10초 제보' 딥링크(/?report=store&zone=홍대·연남·합정) — 정적 성지 페이지의 1탭 제보 버튼
    var reportQ = String(params.get("report") || "").trim().toLowerCase();
    if (reportQ === "store" || reportQ === "1" || reportQ === "gacha") {
      setTimeout(function () {
        try {
          if (typeof window.openReqModal === "function") {
            if (params.get("owner") === "1") window.openReqModal({ owner: true });
            else window.openReqModal({ store: true, prefill: String(params.get("zone") || "").trim() });
          }
        } catch (eR) {}
      }, 320);
    }
  } catch (e) {}

  try { hydrateIcons(); } catch (e) {}
})();
