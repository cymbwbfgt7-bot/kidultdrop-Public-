/* ── 2026-12-31 2라운드: 오늘의 덕질(여성)·수집(남성) 기상청 — 홈 상단 한 줄 에디토리얼 ── */
(function () {
  "use strict";
  function kstNow() { var t = new Date(Date.now() + 9 * 3600 * 1000); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())); }
  function ymdOf(d) { return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + d.getUTCDate()).slice(-2); }
  function dayDiff(ymd) {
    var p = String(ymd || "").split("-"); if (p.length < 3) return null;
    var target = Date.UTC(+p[0], +p[1] - 1, +p[2]);
    var now = kstNow().getTime();
    return Math.round((target - now) / 86400000);
  }
  function closesLate(h) {
    var s = String(h || ""); if (!s) return false;
    if (/24\s*시간/.test(s)) return true;
    var re = /(\d{1,2}):(\d{2})\s*~\s*(\d{1,2}):(\d{2})/g, m, any = false;
    while ((m = re.exec(s))) {
      any = true;
      var bh = +m[3], bm = +m[4], mins = bh * 60 + bm;
      if (bh < 6) mins += 1440;
      if (mins > 22 * 60) return true;
    }
    if (any) return false;
    var m2 = s.match(/(\d{1,2}):(\d{2})/);
    if (m2) { var h2 = +m2[1]; return h2 >= 23 || h2 < 5; }
    return false;
  }
  window.kdForecastRender = function () {
    var sec = document.getElementById("kdForecast"); if (!sec) return;
    var txt = document.getElementById("kdFcTxt"), lab = document.getElementById("kdFcLab"), more = document.getElementById("kdFcMore");
    if (!txt) return;
    var fem = !!(window.kdFemaleMode && window.kdFemaleMode());
    var month = sec.getAttribute("data-month") || "1";
    var lego = Number(sec.getAttribute("data-lego")) || 0;
    var kuji = Number(sec.getAttribute("data-kuji")) || 0;
    var hong = Number(sec.getAttribute("data-honglate")) || 0;
    var seong = Number(sec.getAttribute("data-seonglate")) || 0;
    var next = sec.getAttribute("data-next") || "";

    // 실데이터가 이미 메모리에 있으면 그 자리에서 다시 계산합니다(calendar.json → KD_CAL_DATA, stores.json → STORES).
    try {
      if (Array.isArray(window.KD_CAL_DATA) && KD_CAL_DATA.length) {
        var t = kstNow(); var tk = ymdOf(t);
        var dates = KD_CAL_DATA.filter(function (it) { return /^\d{4}-\d{2}-\d{2}$/.test(String(it.d || "")) && String(it.d) >= tk; }).map(function (it) { return String(it.d); }).sort();
        if (dates.length) next = dates[0];
        var m0 = (next || tk).slice(0, 7);
        if (dates.length) {
          var nL = 0, nK = 0;
          KD_CAL_DATA.forEach(function (it) {
            if (String(it.d || "").slice(0, 7) !== m0) return;
            if (it.cat === "lego") nL++;
            if (String(it.title || "").indexOf("쿠지") >= 0) nK++;
          });
          lego = nL; kuji = nK; month = String(Number(m0.slice(5, 7)));
        }
      }
    } catch (e0) {}
    try {
      if (Array.isArray(window.STORES) && window.STORES.length > 400) {
        var hc = 0, sc = 0;
        window.STORES.forEach(function (s) {
          if (s.zone === "홍대·연남·합정") { if (closesLate(s.hours)) hc++; }
          else if (s.zone === "성수·왕십리") { if (closesLate(s.hours)) sc++; }
        });
        if (hc || sc) { hong = hc; seong = sc; }
      }
    } catch (e1) {}

    var dd = dayDiff(next);
    var ddTxt = dd === null ? "" : (dd <= 0 ? "D-DAY" : "D-" + dd);
    var html;
    if (fem) {
      lab.textContent = "오늘의 덕질 예보";
      html = '홍대 심야 가챠 <b>' + hong + '곳</b> 영업 · ' + month + '월 쿠지 <b>' + kuji + '건</b>' + (ddTxt ? ' · 다음 발매 <b>' + ddTxt + '</b>' : '');
      if (more) { more.textContent = "심야 지도 →"; more.href = "/spot/late-night/"; }
    } else {
      lab.textContent = "오늘의 수집 예보";
      html = month + '월 레고 신작 <b>' + lego + '건</b>' + (ddTxt ? ' · 다음 발매 <b>' + ddTxt + '</b>' : '') + ' · 단종 중고 시세 체크';
      if (more) { more.textContent = "발매 일정 →"; more.href = "/cal/"; }
    }
    if (txt.getAttribute("data-h") !== html) {
      txt.setAttribute("data-h", html);
      txt.innerHTML = html;
      sec.classList.remove("kd-fc-swap"); void sec.offsetWidth; sec.classList.add("kd-fc-swap");
    }
    sec.setAttribute("data-fem", fem ? "1" : "0");
  };
  try { kdForecastRender(); } catch (e2) {}
  try { setTimeout(kdForecastRender, 400); } catch (e3) {}
})();
