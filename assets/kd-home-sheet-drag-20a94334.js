
/* ── 모바일 바텀시트: 아래로 끌어내려 닫기 (2026-12-10) ───────────────
   상단 핸들·헤더를 잡고 내리거나, 시트 본문이 맨 위(scrollTop<=0)일 때만 반응합니다.
   본문을 위로 스크롤하는 중에는 손대지 않아 스크롤과 부딪히지 않습니다. */
(function () {
  "use strict";
  var CLOSE_PX = 70;      // 이만큼 끌어내리면 닫기
  var START_PX = 8;       // 이만큼 움직여야 '끌어내리는 중'으로 판단
  function bind(sheet) {
    if (!sheet || sheet.__kdSwipe) return;
    sheet.__kdSwipe = true;
    var bg = sheet.parentElement;
    var y0 = 0, dy = 0, pulling = false, decided = false, active = false, startAt = 0;
    function reset(animate) {
      sheet.style.transition = animate ? "transform .22s cubic-bezier(.22,.61,.36,1)" : "none";
      sheet.style.transform = "translate3d(0,0,0)";
      if (animate) setTimeout(function () { try { sheet.style.transition = ""; sheet.style.transform = ""; } catch (e) {} }, 240);
    }
    function close() {
      sheet.style.transition = "transform .2s ease-in";
      var h = sheet.getBoundingClientRect().height || 320;
      sheet.style.transform = "translate3d(0," + h + "px,0)";
      setTimeout(function () {
        try { bg.classList.remove("open"); } catch (e) {}
        try { sheet.style.transition = ""; sheet.style.transform = ""; } catch (e2) {}
        try { sheet.scrollTop = 0; } catch (e3) {}
        if (window.kdTrack) { try { window.kdTrack("sheet_swipe_close", { id: sheet.id || "" }); } catch (e4) {} }
      }, 190);
    }
    sheet.addEventListener("touchstart", function (e) {
      if (!bg || !bg.classList.contains("open")) return;
      if (e.touches.length !== 1) return;
      var t = e.touches[0];
      var head = e.target.closest && e.target.closest(".modal-head");
      var atTop = (sheet.scrollTop || 0) <= 0;
      if (!head && !atTop) { active = false; return; }
      active = true; pulling = false; decided = false; dy = 0;
      y0 = t.clientY; startAt = Date.now();
    }, { passive: true });
    sheet.addEventListener("touchmove", function (e) {
      if (!active || e.touches.length !== 1) return;
      var t = e.touches[0];
      var d = t.clientY - y0;
      if (!decided) {
        if (Math.abs(d) < START_PX) return;
        decided = true;
        // 위로 올리는 동작이면 이 시트는 손대지 않고 본문 스크롤에 맡깁니다.
        if (d < 0) { active = false; return; }
        // 헤더가 아닌 곳에서 끌어내리려면 본문이 맨 위여야 합니다.
        if ((sheet.scrollTop || 0) > 0) { active = false; return; }
        pulling = true;
      }
      if (!pulling) return;
      dy = Math.max(0, d);
      if (e.cancelable) e.preventDefault();
      sheet.style.transition = "none";
      sheet.style.transform = "translate3d(0," + Math.min(dy, 600) + "px,0)";
      sheet.style.opacity = String(Math.max(0.4, 1 - dy / 520));
    }, { passive: false });
    function end() {
      if (!active) return;
      active = false;
      if (!pulling) return;
      pulling = false;
      sheet.style.opacity = "";
      if (dy >= CLOSE_PX) close(); else reset(true);
      dy = 0;
    }
    sheet.addEventListener("touchend", end, { passive: true });
    sheet.addEventListener("touchcancel", end, { passive: true });
  }
  // 우하단 '＋ 자랑하기' — 글쓰기 진입점(다른 스크립트가 일찍 끝나도 항상 동작하도록 여기서 한 번 더 묶습니다).
  function bindFab() {
    if (window.__kdFabDoc) return;
    window.__kdFabDoc = true;
    // 요소에 직접 붙이면 다른 스크립트가 같은 버튼을 다시 그리며 리스너가 사라질 수 있어,
    // 문서 캡처 단계에서 '＋ 자랑하기' 클릭만 골라 글쓰기로 보냅니다.
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest || !t.closest("#kdGalFab")) return;
      if (document.documentElement.classList.contains("gal-write")) return;
      if (typeof window.kdGalWrite !== "function") return;
      e.preventDefault();
      window.kdGalWrite();
    }, true);
  }
  function init() {
    var sheets = document.querySelectorAll(".modal-bg > .modal");
    for (var i = 0; i < sheets.length; i++) bind(sheets[i]);
    bindFab();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.kdBindSheets = init;
})();
