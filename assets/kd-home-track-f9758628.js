
(function () {
  "use strict";
  var SB_URL = "https://zqtiqbtirylxhertjqlg.supabase.co";
  var SB_KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74";
  var TABLE = SB_URL + "/rest/v1/site_events";
  var PREFIX = "kd_sid_";

  function kstDay() {
    return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function rnd() {
    try {
      if (window.crypto && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    } catch (e) {}
    return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
  }
  function sessionId() {
    var key = PREFIX + kstDay();
    var id = "";
    try {
      id = localStorage.getItem(key) || "";
      if (!id) {
        id = rnd();
        localStorage.setItem(key, id);
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i);
          if (k && k.indexOf(PREFIX) === 0 && k < key) localStorage.removeItem(k);
        }
      }
    } catch (e) {
      if (!window.__kdSid) window.__kdSid = rnd();
      id = window.__kdSid;
    }
    return id;
  }

  var MALLS = [
    [/(^|\.)coupang\.com$/, "쿠팡"],
    [/(^|\.)smartstore\.naver\.com$/, "네이버 스마트스토어"],
    [/(^|\.)naver\.com$/, "네이버"],
    [/(^|\.)gmarket\.co\.kr$/, "G마켓"],
    [/(^|\.)auction\.co\.kr$/, "옥션"],
    [/(^|\.)11st\.co\.kr$/, "11번가"],
    [/(^|\.)lotteon\.com$/, "롯데ON"],
    [/(^|\.)lottemart\.com$/, "롯데마트"],
    [/(^|\.)ssg\.com$/, "SSG"],
    [/(^|\.)lego\.com$/, "레고 공식몰"],
    [/(^|\.)compuzone\.co\.kr$/, "컴퓨존"],
    [/(^|\.)danawa\.com$/, "다나와"]
  ];
  function parse(href) {
    try {
      var u = new URL(href, location.href);
      if (/(^|\.)lpweb\.kr$/.test(u.hostname)) {
        var tu = u.searchParams.get("tu");
        if (tu) return new URL(tu);
      }
      return u;
    } catch (e) { return null; }
  }
  // 나가는 링크의 '실제 제휴 여부' — parse()가 lpweb.kr의 tu를 풀어 버리면 G마켓·옥션이
  // 비제휴처럼 보이므로, 풀기 전 실제 링크(rawHref)로 먼저 판별합니다.
  // 값: linkprice · naver_connect · coupang · ali_portals · amazon_jp · none
  var AFF_LP_CODE = "A100711201", AFF_CP_ID = "AF9289787";
  function affOf(rawHref, u) {
    var rawHost = "", rawQ = "";
    try {
      var r = new URL(String(rawHref || ""), location.href);
      rawHost = r.hostname.toLowerCase().replace(/^www\./, "");
      rawQ = r.search || "";
    } catch (e) {}
    var destHost = u && u.hostname ? u.hostname.toLowerCase().replace(/^www\./, "") : "";
    var destQ = (u && u.search) || "";
    // 애드픽 — 서버 /go 리다이렉트를 거치는 클릭(2026-12-11 연동).
    if (/^(?:https?:\/\/[^/]+)?\/go\?u=/.test(String(rawHref || ""))) return "adpick";
    // 링크프라이스 랩 — 우리 사이트 코드가 붙은 클릭만 제휴로 셉니다.
    if (/(^|\.)(lpweb\.kr|click\.linkprice\.com|linkmoa\.kr|lase\.kr|bestmore\.net|newtip\.net)$/.test(rawHost)) {
      return rawQ.indexOf("a=" + AFF_LP_CODE) >= 0 ? "linkprice" : "none";
    }
    if (/(^|\.)naver\.me$/.test(rawHost) || /(^|\.)brandconnect\.naver\.com$/.test(rawHost)) return "naver_connect";
    if (rawHost === "link.coupang.com" || destHost === "link.coupang.com") return "coupang";
    if (/(^|\.)coupang\.com$/.test(destHost) && destQ.indexOf("lptag=" + AFF_CP_ID) >= 0) return "coupang";
    if (/(^|\.)(s\.click\.aliexpress\.com|s\.click\.aliexpress\.us|star\.aliexpress\.com)$/.test(rawHost)) return "ali_portals";
    if (/(^|\.)aliexpress\.(com|us)$/.test(destHost) && /[?&](aff_trace_key|aff_fsk|aff_short_key|aff_fcid)=/.test(destQ)) return "ali_portals";
    if (/(^|\.)amazon\.co\.jp$/.test(destHost) && /[?&]tag=/.test(destQ)) return "amazon_jp";
    if (/(^|\.)ebay\.(com|co\.uk|de|co\.jp|com\.au|fr|ca)$/.test(destHost) && /[?&]campid=/.test(destQ)) return "ebay_epn";
    return "none";
  }
  function mallOf(u) {
    if (!u) return "";
    for (var i = 0; i < MALLS.length; i++) if (MALLS[i][0].test(u.hostname)) return MALLS[i][1];
    return u.hostname.replace(/^www\./, "");
  }
  function clip(s, n) {
    s = String(s == null ? "" : s);
    return s.length > n ? s.slice(0, n) : s;
  }

  function isBot() {
    try {
      if (navigator.webdriver) return true;
      var ua = navigator.userAgent || "";
      if (/HeadlessChrome|PhantomJS|bot|crawler|spider|Slackbot|facebookexternalhit|kakaotalk-scrap|Yeti|Daumoa/i.test(ua)) return true;
    } catch (e) {}
    return false;
  }

  /* ── 중복·폭주 방지 ──────────────────────────────────────────
     같은 이벤트가 0.7초 안에 또 들어오면 버리고(이벤트 버블링·더블탭),
     한 세션에서 종류별 상한을 넘으면 더 보내지 않습니다. */
  var _lastKey = "", _lastAt = 0, _caps = {};
  var CAPS = { tab_dwell: 240, chip_click: 120, sort_click: 80, cal_click: 120, map_click: 160, search: 60, cat_seed: 140, client_error: 20 };
  function _allow(type, data) {
    var key = type + "|" + JSON.stringify(data || {});
    var now = Date.now();
    if (key === _lastKey && now - _lastAt < 700) return false;
    _lastKey = key; _lastAt = now;
    var cap = CAPS[type];
    if (cap) {
      _caps[type] = (_caps[type] || 0) + 1;
      if (_caps[type] > cap) return false;
    }
    return true;
  }
  /* 페이지가 닫히는 순간에도 살아남도록 fetch(keepalive)로 보냅니다.
     (sendBeacon은 Content-Type 때문에 프리플라이트가 걸려 조용히 버려질 수 있어 쓰지 않습니다.) */
  function _send(row, urgent) {
    var body = JSON.stringify(row);
    try {
      var pr = fetch(TABLE, {
        method: "POST",
        keepalive: true,
        headers: {
          "apikey": SB_KEY,
          "Authorization": "Bearer " + SB_KEY,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: body
      });
      if (pr && pr.catch) pr.catch(function () {});
      return;
    } catch (e) {}
    if (urgent && navigator.sendBeacon) {
      try { navigator.sendBeacon(TABLE + "?apikey=" + encodeURIComponent(SB_KEY), new Blob([body], { type: "application/json" })); } catch (e2) {}
    }
  }

  function track(type, data, urgent) {
    try {
      if (isBot()) return;
      // 검색어 어뷰징 방어: 같은 세션에서 같은 검색어는 1회만 전송합니다(연타·뒤로가기 도배 차단).
      if (type === "search") {
        var qk = String((data && data.q) || "").toLowerCase().replace(/\s+/g, " ").trim();
        if (!qk) return;
        var seenQ = null;
        try { seenQ = JSON.parse(sessionStorage.getItem("kd_sq_seen") || "{}") || {}; } catch (eSq) { seenQ = {}; }
        if (seenQ[qk]) return;
        seenQ[qk] = 1;
        if (Object.keys(seenQ).length > 120) { seenQ = {}; seenQ[qk] = 1; }
        try { sessionStorage.setItem("kd_sq_seen", JSON.stringify(seenQ)); } catch (eSq2) {}
      }
      if (!_allow(type, data)) return;
      var row = {
        event_type: type,
        session_id: sessionId(),
        referrer: type === "pageview" ? clip(document.referrer, 400) : null,
        page_path: clip(location.pathname || "/", 300),
        meta: data || null
      };
      _send(row, !!urgent);
      if (window.gtag) {
        try {
          var d = data || {};
          if (type === "outbound_click") {
            gtag("event", "outbound_click", { product_name: d.product || "", mall_name: d.mall || "", link_domain: d.target_host || "", cta: d.cta || "" });
          } else if (type === "item_view") {
            gtag("event", "view_item", { item_name: d.product || "", item_id: String(d.id || ""), value: Number(d.price) || 0, currency: "KRW" });
          } else if (type === "search") {
            gtag("event", "search", { search_term: d.q || "", category: d.cat || "" });
          }
        } catch (e) {}
      }
    } catch (e) {}
  }
  window.kdTrack = track;

  /* ── 프론트 자동 오류 감지기 (client_error) ────────────────────────
     JS 오류·미처리 예외·/api/ 500·네트워크 실패·화면 최종 0건을 자동으로
     site_events(event_type: client_error)에 남깁니다. 세션당 같은 메시지 1회. */
  var _errSent = {};
  function kdClientError(kind, message, extra) {
    try {
      if (isBot()) return;
      var msg = clip(String(message == null ? "" : message), 300);
      if (!msg) return;
      var key = String(kind) + "|" + msg;
      if (_errSent[key]) return;
      _errSent[key] = 1;
      var data = { kind: String(kind || "js"), msg: msg };
      if (extra) { for (var k in extra) { if (extra[k] != null) data[k] = extra[k]; } }
      try { data.mode = document.documentElement.getAttribute("data-mode") || "male"; } catch (eM) {}
      _send({
        event_type: "client_error",
        session_id: sessionId(),
        referrer: null,
        page_path: clip(location.pathname || "/", 300),
        meta: data
      }, true);
    } catch (e) {}
  }
  window.kdClientError = kdClientError;
  /* 페이지를 떠나는 중(창 닫기·다른 화면 이동·백그라운드 전환)에 끊긴 fetch 는
     iOS Safari 등에서 Load failed / Failed to fetch 로 떨어집니다. 실제 오류가 아니므로
     이탈 중에는 api_net · promise 네트워크 오류를 남기지 않습니다. */
  var _kdPageLeaving = false;
  function _kdPageGone() {
    try {
      if (_kdPageLeaving) return true;
      if (document.visibilityState === "hidden") return true;
      if (navigator.onLine === false) return true;
    } catch (eG) { return _kdPageLeaving; }
    return false;
  }
  window.addEventListener("pagehide", function () { _kdPageLeaving = true; });
  window.addEventListener("beforeunload", function () { _kdPageLeaving = true; });
  window.addEventListener("pageshow", function () { _kdPageLeaving = false; });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") _kdPageLeaving = true;
    else if (document.visibilityState === "visible") _kdPageLeaving = false;
  });
  // 화면이 완전히 빈 경우(대분류·소분류 최종 0건) — render() 가 호출합니다.
  window.kdReportEmpty = function (cat, sub) {
    var c = String(cat || "");
    var s = String(sub || "");
    kdClientError("empty", "0건 " + (c || "?") + (s && s !== "전체" ? " · " + s : ""), { cat: c, sub: s });
  };
  window.addEventListener("error", function (ev) {
    if (!ev) return;
    var src = ev.filename ? String(ev.filename).split("/").pop() : "";
    kdClientError("js", String(ev.message || "script error") + (src ? " @" + src + ":" + (ev.lineno || 0) : ""));
  });
  window.addEventListener("unhandledrejection", function (ev) {
    var r = ev && ev.reason;
    var nm = String((r && r.name) || "");
    var m = (r && (r.message || r)) || "unhandled rejection";
    var ms = String(m);
    // 스스로 취소한 요청(AbortError)은 정상 동작입니다.
    if (nm === "AbortError" || /aborted|abort/i.test(ms)) return;
    // 페이지 이탈 중 발생한 네트워크 예외(Load failed / Failed to fetch)도 오류가 아닙니다.
    if (/load failed|failed to fetch|networkerror|network request failed/i.test(ms) && _kdPageGone()) return;
    kdClientError("promise", ms);
  });
  // /api/ 500 · 네트워크 실패 감지(요청 자체는 그대로 흐르게 둡니다).
  (function () {
    if (!window.fetch) return;
    var of = window.fetch;
    window.fetch = function (input, init) {
      var url = "";
      try { url = typeof input === "string" ? input : (input && input.url) || ""; } catch (eU) {}
      // strict 모드에서 this 가 undefined 가 되어도 원래 fetch 처럼 동작하도록 window 에 묶습니다.
      var p = of.apply(window, arguments);
      try {
        if (/\/api\//.test(url)) {
          p.then(function (r) {
            if (r && r.status >= 500) kdClientError("api", "HTTP " + r.status + " " + String(url).split("?")[0].slice(0, 120));
          }, function (err) {
            // 탭을 바꿔 요청을 스스로 취소한 경우(AbortError)는 오류가 아니라 정상 동작입니다.
            var nm = String((err && err.name) || "");
            var ms = String((err && err.message) || "");
            if (nm === "AbortError" || /aborted|abort/i.test(ms)) return;
            // 페이지 이탈 중 · 백그라운드 · 오프라인에서 끊긴 요청은 기록하지 않습니다.
            if (_kdPageGone()) return;
            var path = String(url).split("?")[0].slice(0, 120);
            // 페이지 이탈 직전에 끊긴 fetch 는 250ms 뒤에도 페이지가 살아 있을 때만 기록합니다.
            setTimeout(function () {
              try {
                if (_kdPageGone()) return;
                kdClientError("api_net", "네트워크 실패 " + path);
              } catch (eT) {}
            }, 250);
          });
        }
      } catch (eP) {}
      return p;
    };
  })();

  /* ── 탭 체류시간(tab_dwell) ───────────────────────────────────
     화면 탭: home(최저가) · used(중고) · map(지도) · cal(캘린더) · fav(찜)
     탭을 옮기거나, 앱을 내리거나, 페이지를 닫는 순간 이전 탭에 머문 초를 남깁니다.
     1초 미만(오클릭)과 3600초 이상(비정상)은 버립니다. */
  function kdModeName() {
    try {
      var m = document.documentElement.getAttribute("data-mode");
      if (m === "female" || m === "male") return m;
      var ls = localStorage.getItem("kd_mode");
      if (ls === "female" || ls === "male") return ls;
    } catch (e) {}
    return "male";
  }
  window.kdModeName = kdModeName;

  var _dw = { tab: "", at: 0 };
  function _flushDwell() {
    if (!_dw.tab || !_dw.at) return;
    var sec = Math.round((Date.now() - _dw.at) / 1000);
    var tab = _dw.tab;
    _dw.at = 0; // 보낸 구간은 끝. 같은 구간을 두 번 세지 않습니다.
    if (sec < 1 || sec >= 3600) return;
    track("tab_dwell", { tab: tab, sec: sec, mode: kdModeName(), v: 1 }, true);
  }
  window.kdTabEnter = function (tab) {
    tab = String(tab || "");
    if (!tab) return;
    if (tab === _dw.tab && _dw.at) return; // 같은 탭을 다시 누른 경우
    if (tab !== _dw.tab) _flushDwell();
    _dw.tab = tab;
    _dw.at = Date.now();
  };
  window.kdTabFlush = function () { _flushDwell(); };
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") {
      _flushDwell();
    } else if (_dw.tab && !_dw.at) {
      _dw.at = Date.now(); // 백그라운드에 있던 시간은 체류시간에서 뺍니다.
    }
  });
  window.addEventListener("pagehide", function () { _flushDwell(); });
  window.addEventListener("beforeunload", function () { _flushDwell(); });
  function _bootTab() {
    var t = "home", h = "";
    try { h = String(location.hash || ""); } catch (e) {}
    if (/used/.test(h)) t = "used";
    else if (/fav/.test(h)) t = "fav";
    try { window.kdTabEnter(t); } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", _bootTab, { once: true });
  else _bootTab();


  function pick(el, attr) {
    var node = el && el.closest ? el.closest("[" + attr + "]") : null;
    return node ? (node.getAttribute(attr) || "") : "";
  }

  document.addEventListener("click", function (ev) {
    try {
      var t = ev.target;
      var a = t && t.closest ? t.closest("a[href]") : null;
      if (!a) return;
      var href = a.getAttribute("href") || "";
      // 애드픽 /go?u=... 는 우리 도메인의 상대경로라 예전 필터(/^https?:/)·자기 도메인 제외에 걸려
      // outbound_click 집계에서 빠졌습니다(2026-12-22 수정). 목적지(인코딩된 상품 URL)를 풀어 기록합니다.
      var isGo = /^(?:https?:\/\/[^/]+)?\/go\?u=/i.test(href);
      if (!isGo && !/^https?:/i.test(href)) return;
      var u = isGo ? null : parse(href);
      if (isGo) {
        try { u = new URL(new URL(href, location.href).searchParams.get("u") || ""); } catch (eGo) { u = null; }
      }
      if (!u) return;
      if (!isGo && u.hostname === location.hostname) return;
      var ctaV = clip(a.getAttribute("data-cta") || "other", 24);
      track("outbound_click", {
        product: clip(pick(a, "data-track-product"), 160),
        mall: clip(a.getAttribute("data-track-mall") || mallOf(u), 40),
        target_host: clip(u.hostname, 80),
        href: clip(u.href, 300),
        rawHref: clip(String(href), 300),
        aff: affOf(href, u),
        cta: ctaV,
        // 2027-01-01: 지도에서 나간 클릭을 한 눈에 구분 — 지도 쪽 링크는 data-track-src="map", cta도 map_*로 시작합니다.
        src: clip(a.getAttribute("data-track-src") || (/^map_/.test(ctaV) ? "map" : ""), 16),
        where: clip(a.getAttribute("data-track-where") || "", 28)
      });
    } catch (e) {}
  }, true);

  function pageview() {
    track("pageview", {
      w: window.innerWidth || 0,
      h: window.innerHeight || 0,
      lang: navigator.language || "",
      v: 1
    });
  }
  if (document.readyState === "complete") {
    setTimeout(pageview, 0);
  } else {
    window.addEventListener("load", function () {
      setTimeout(pageview, 0);
    }, { once: true });
  }
})();
