/* KIDULT DROP 도구용 초경량 계측·제휴 링크 (2026-12-31 베타) */
(function () {
  var SB = "https://zqtiqbtirylxhertjqlg.supabase.co/rest/v1/site_events";
  var KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74";
  function sid() {
    try {
      var k = "kd_tool_sid", v = sessionStorage.getItem(k);
      if (!v) { v = "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); sessionStorage.setItem(k, v); }
      return v;
    } catch (e) { return "t" + Math.random().toString(36).slice(2, 10); }
  }
  window.kdToolTrack = function (type, data) {
    try {
      if (navigator.webdriver) return; // 자동화 검수 중 가짜 유입 방지
      fetch(SB, {
        method: "POST", keepalive: true,
        headers: { "apikey": KEY, "Authorization": "Bearer " + KEY, "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({ event_type: type, session_id: sid(), referrer: null, page_path: (location.pathname || "/").slice(0, 300), meta: data || null })
      }).catch(function () {});
    } catch (e) {}
  };
  // 기존 index.html 과 같은 쿠팡 파트너스 lptag(AF9289787)를 유지합니다.
  window.kdCoupangSearch = function (q) {
    return "https://www.coupang.com/np/search?q=" + encodeURIComponent(String(q || "").replace(/\s+/g, " ").trim()) + "&lptag=AF9289787";
  };
  window.kdTrackOutbound = function (a, ev) {
    try {
      var d = { source: "tool_ad", mall: (a && a.getAttribute("data-mall")) || "", product: (a && a.getAttribute("data-product")) || "", cta: (a && a.getAttribute("data-cta")) || "", target_host: "" };
      try { d.target_host = new URL(a.href, location.href).host; } catch (e2) {}
      window.kdToolTrack("outbound_click", d);
    } catch (e) {}
  };
})();
