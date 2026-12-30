/* ── 2026-12-31 2라운드: 오늘의 캡슐 — 경품 티켓 (운세 + 성지 1곳 + 핫템 1개) ── */
(function(){
  "use strict";
  var FORTUNES = [
    { t: "오늘은 생각보다 적은 판수에 최애 나올 날", c: "소프트 민트", h: "#A9E5D0", ico: 0 },
    { t: "오늘 뽑은 캡슐은 중복 없이 원하는 상만 나올 운세", c: "버터 크림", h: "#FFE08A", ico: 1 },
    { t: "오늘 성지에 가면 눈에 안 보이던 그 칸이 보일 날", c: "스카이 블루", h: "#A9D3F5", ico: 2 },
    { t: "안 살 것 같던 그거, 오늘 사면 만족도 최고인 날", c: "코랄 피치", h: "#FFB4A2", ico: 3 },
    { t: "오늘은 발매일보다 중고 시세가 먼저 웃어 주는 날", c: "라일락", h: "#CDBFF5", ico: 4 },
    { t: "오늘은 매장 한 곳만 가도 득템 하나는 건질 운세", c: "레몬 소다", h: "#F7E27A", ico: 1 },
    { t: "가격표보다 상태가 먼저 눈에 들어오는 날", c: "밀크 티", h: "#E8D5BD", ico: 2 },
    { t: "무심코 지나친 칸에서 최애가 기다리는 날", c: "로즈 핑크", h: "#F7B6CC", ico: 3 }
  ];
  var PARTS = [
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 2.6l2.7 6.1 6.6.6-5 4.4 1.5 6.5L12 16.8 6.2 20.2l1.5-6.5-5-4.4 6.6-.6z" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 20.4S4.6 15.8 4.6 10.4a4.2 4.2 0 0 1 7.4-2.7 4.2 4.2 0 0 1 7.4 2.7c0 5.4-7.4 10-7.4 10z" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 12.2c-1.9-2.7-4.6-3.6-6-2.2-1.3 1.3-.4 3.7 1.8 4.2 1.7.4 3.3-.3 4.2-2zm0 0c1.9-2.7 4.6-3.6 6-2.2 1.3 1.3.4 3.7-1.8 4.2-1.7.4-3.3-.3-4.2-2z" fill="currentColor"/><circle cx="12" cy="12.2" r="1.6" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="9" cy="9" r="3.3" fill="currentColor"/><circle cx="15" cy="9" r="3.3" fill="currentColor"/><circle cx="9" cy="15" r="3.3" fill="currentColor"/><circle cx="15" cy="15" r="3.3" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M15.4 3.2a8.8 8.8 0 1 0 5.4 15.1A8.2 8.2 0 0 1 15.4 3.2z" fill="currentColor"/></svg>'
  ];
  var CAT_LABEL = { gacha: "가챠샵", figure: "피규어샵", card: "카드샵", lego: "레고샵", kuji: "쿠지샵", game: "게임샵", tech: "테크샵" };

  var KEY = "kd_capsule_" + new Date().toLocaleDateString("sv-SE").replace(/-/g, "");
  var stage = document.getElementById("kdCapStage"), btn = document.getElementById("kdCapBtn"),
    again = document.getElementById("kdCapAgain"), res = document.getElementById("kdCapResult"),
    tipEl = document.getElementById("kdCapTip"), colDot = document.getElementById("kdCapColorDot"),
    colName = document.getElementById("kdCapColorName"), miniEl = document.getElementById("kdCapMini"),
    storeA = document.getElementById("kdCapStore"), storeN = document.getElementById("kdCapStoreName"),
    chipsEl = document.getElementById("kdCapChips"), addrEl = document.getElementById("kdCapAddr"),
    hotA = document.getElementById("kdCapHot"), hotImg = document.getElementById("kdCapHotImg"),
    hotName = document.getElementById("kdCapHotName"), hotMall = document.getElementById("kdCapHotMall"),
    hotPrice = document.getElementById("kdCapHotPrice"), dateEl = document.getElementById("kdCapDate"),
    shareBtn = document.getElementById("kdCapShare"), toastEl = document.getElementById("kdCapToast");
  if (!stage || !btn) return;
  var busy = false, lastData = null;

  function toast(t) {
    if (!toastEl) return;
    toastEl.textContent = t; toastEl.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(function () { toastEl.classList.remove("show"); }, 1900);
  }
  function todayData() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function escHtml(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  function shortHours(h) {
    var s = String(h || "");
    if (/24\s*시간/.test(s)) return "24시간";
    var m = s.match(/(\d{1,2}:\d{2})\s*~\s*(\d{1,2}:\d{2})/);
    if (m) return "~" + m[2];
    return s.slice(0, 14);
  }
  function pickStore(stores, seed) {
    var pool = stores.filter(function (x) {
      return (x.zone === "홍대·연남·합정" || x.zone === "성수·왕십리") && x.status !== "closed" && x.status !== "temp_closed" &&
        x.name && x.name.indexOf("코끼리밥") < 0 && x.hours;
    });
    if (!pool.length) return null;
    return pool[Math.abs(seed) % pool.length];
  }
  function pickHot(seed) {
    try {
      var rail = document.getElementById("top3Rail");
      var cards = rail ? rail.querySelectorAll(".top3-card") : [];
      if (!cards.length) return null;
      var card = cards[Math.abs(seed) % cards.length];
      var img = card.querySelector("img");
      var name = ((card.querySelector(".top3-name") || {}).textContent || "").trim();
      var price = ((card.querySelector(".top3-now") || {}).textContent || "").trim();
      var mall = ((card.querySelector(".top3-mall") || {}).textContent || "").trim();
      var href = card.tagName === "A" ? (card.getAttribute("href") || "") : "";
      if (!href) href = "/?q=" + encodeURIComponent(name);
      if (!name || !price) return null;
      return { name: name, price: price, mall: mall, thumb: img ? img.getAttribute("src") : "", href: href };
    } catch (e) { return null; }
  }

  function renderTicket(data, skipAnim) {
    if (!data) return;
    lastData = data;
    tipEl.textContent = data.tip || FORTUNES[0].t;
    if (colDot) colDot.style.background = data.h || FORTUNES[0].h;
    if (colName) colName.textContent = data.c || FORTUNES[0].c;
    if (miniEl) { miniEl.innerHTML = PARTS[data.ico == null ? 0 : data.ico % PARTS.length]; miniEl.style.color = data.h || "#A9E5D0"; }
    var st = data.store;
    if (st) {
      storeN.textContent = st.name;
      var zoneShort = String(st.zone || "").indexOf("성수") === 0 ? "성수" : "홍대";
      var chips = [];
      chips.push('<span class="kct-chip">' + escHtml(zoneShort) + '</span>');
      if (st.hours) chips.push('<span class="kct-chip">' + escHtml(shortHours(st.hours)) + '</span>');
      if (st.cat && CAT_LABEL[st.cat]) chips.push('<span class="kct-chip">' + escHtml(CAT_LABEL[st.cat]) + '</span>');
      chipsEl.innerHTML = chips.join("");
      addrEl.textContent = st.addr || "";
      storeA.href = "/spot/" + (zoneShort === "성수" ? "seongsu" : "hongdae") + "/";
    }
    var hot = data.hot;
    if (hot && hot.name) {
      hotA.href = hot.href || "#"; hotA.classList.remove("kct-hot-empty");
      hotImg.src = hot.thumb || ""; hotImg.style.visibility = hot.thumb ? "visible" : "hidden";
      hotName.textContent = hot.name;
      hotMall.textContent = (hot.mall || "제휴 최저가") + " · 최저가 보기";
      hotPrice.textContent = hot.price || "";
    } else {
      hotA.removeAttribute("href"); hotA.classList.add("kct-hot-empty");
      hotImg.style.visibility = "hidden";
      hotName.textContent = "오늘의 핫템을 불러오는 중이에요";
      hotMall.textContent = "잠시 뒤 다시 뽑아 주세요";
      hotPrice.textContent = "";
    }
    if (dateEl) { var d = new Date(); dateEl.textContent = d.getFullYear() + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + ("0" + d.getDate()).slice(-2); }

    btn.disabled = true;
    btn.textContent = "오늘의 캡슐 열림 ✓";
    if (skipAnim) { res.classList.add("show"); stage.classList.remove("spinning", "releasing", "opened"); return; }
    res.classList.remove("show");
    stage.classList.remove("spinning", "releasing", "opened"); void stage.offsetWidth;
    stage.classList.add("spinning"); try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
    setTimeout(function () { stage.classList.remove("spinning"); stage.classList.add("releasing"); }, 1050);
    setTimeout(function () { stage.classList.add("opened"); try { navigator.vibrate && navigator.vibrate([12, 30, 16]); } catch (e) {} }, 1700);
    setTimeout(function () {
      res.classList.add("show"); stage.classList.remove("releasing", "opened");
      try { res.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (eSc) {}
    }, 1960);
  }

  function spin() {
    if (busy) return;
    busy = true; btn.disabled = true; btn.textContent = "캡슐 뽑는 중…";
    fetch("/data/stores.json", { cache: "default" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var stores = (d && d.stores) || [];
      var seed = Date.now() + Math.floor(Math.random() * 997);
      var f = FORTUNES[seed % FORTUNES.length];
      var store = pickStore(stores, seed);
      var hot = pickHot(seed);
      var data = {
        tip: f.t, c: f.c, h: f.h, ico: f.ico,
        store: store ? { name: store.name, hours: store.hours || "", addr: store.addr || "", zone: store.zone || "", cat: store.cat || "" } : null,
        hot: hot
      };
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
      renderTicket(data, false); busy = false;
    }).catch(function () {
      var f = FORTUNES[0];
      var data = { tip: f.t, c: f.c, h: f.h, ico: f.ico, store: null, hot: pickHot(Date.now()) };
      renderTicket(data, false); busy = false;
    });
  }

  var saved = todayData();
  if (saved) { renderTicket(saved, true); }
  btn.addEventListener("click", spin);
  if (stage) stage.addEventListener("pointerdown", function (ev) { var t = ev.target; if (t && t.closest && t.closest("#capDial") && !busy && !saved) spin(); });
  if (again) again.addEventListener("click", function () {
    if (busy) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    saved = null; res.classList.remove("show");
    btn.disabled = false; btn.textContent = "캡슐 돌리기";
    stage.classList.remove("spinning", "releasing", "opened");
    spin();
  });
  if (shareBtn) shareBtn.addEventListener("click", function () {
    var d = lastData || {};
    var t = "오늘의 덕질 운세: " + (d.tip || "") + (d.store ? " · 오늘 가면 좋은 성지: " + d.store.name : "") + " · kidultdrop.com";
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast("결과 문구를 복사했어요"); }, function () { toast(t); });
      else toast(t);
    } catch (e) { toast(t); }
    try { if (window.kdTrack) window.kdTrack("capsule_share_copy", {}); } catch (e2) {}
  });
})();
