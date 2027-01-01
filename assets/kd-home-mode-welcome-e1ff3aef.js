
// 첫 화면 남·여 모드 선택 (2026-12-09)
//  · 첫 방문(모드 선택 기록 없음)에만 뜹니다. 한 번 고르면 다음부터는 그 모드로 바로 열립니다.
//  · ?mode=female / ?mode=male 같은 딥링크가 있으면 그쪽이 우선이라 이 모달은 뜨지 않습니다.
//  · '오늘 하루 보지 않기'는 날짜(YYYY-MM-DD), 닫기는 이번 탭(세션)에서만 기억합니다.
(function initModeWelcome() {
  var el = document.getElementById("kdw");
  if (!el) return;
  var KEY_DAY = "kdw_welcome_hide_v2";   // 오늘 하루 보지 않기
  var KEY_MODE = "kd_mode_choice";       // 모달에서 고른 모드(male/female)
  var KEY_SESS = "kdw_dismiss";          // 닫기(이번 세션)
  function today() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }
  var search = "", hash = "";
  try { search = String(location.search || ""); hash = String(location.hash || ""); } catch (e) {}
  // 공유·검수·딥링크 진입(?beta=… ?mode=… ?cat=… ?store=… ?q=…, #used·#fav·#access_token=)에는 방해하지 않습니다.
  // SEO 최저가 페이지의 '실시간 최저가 보기'(?q=..&sort=low&sku=..)·지도 CTA(?tab=map&zone=..)·자랑 공유(?gal=..)도 함께 뺐습니다.
  var deep = /[?&](beta|mode|cat|sub|store|map|p|q|sort|sku|tab|zone|area|used|cal|kw|gal)=/.test(search) ||
    /^#(used|fav)\b/.test(hash) || /access_token=/.test(hash);
  if (deep) return;
  // 2026-12-31: 첫 방문자가 여성 모드로 바로 열린 경우, 모드 선택 모달로 첫 화면을 막지 않습니다(상단 토글은 그대로).
  try {
    if (document.documentElement.getAttribute("data-mode") === "female" && !localStorage.getItem(KEY_MODE)) return;
  } catch (eFirst) {}
  try {
    if (localStorage.getItem(KEY_MODE)) return;      // 이미 모드를 고른 방문자
    if (localStorage.getItem(KEY_DAY) === today()) return;
    if (sessionStorage.getItem(KEY_SESS) === "1") return;
  } catch (e) {}
  el.hidden = false;
  document.body.classList.add("kdw-lock");
  function close(remember) {
    if (remember) { try { localStorage.setItem(KEY_DAY, today()); } catch (e) {} }
    else { try { sessionStorage.setItem(KEY_SESS, "1"); } catch (e) {} }
    el.hidden = true;
    document.body.classList.remove("kdw-lock");
  }
  // 모드를 고르면 그 자리에서 전환하고(핑크/블랙 테마·목록 다시 불러오기), 모달은 바로 닫습니다.
  function choose(mode) {
    var fem = mode === "female";
    try { localStorage.setItem(KEY_MODE, fem ? "female" : "male"); } catch (e) {}
    try { localStorage.removeItem(KEY_DAY); } catch (e) {}
    el.hidden = true;
    document.body.classList.remove("kdw-lock");
    try {
      if (window.kdSetFemaleMode) window.kdSetFemaleMode(fem, { reload: true });
      else {
        try { document.documentElement.setAttribute("data-mode", fem ? "female" : "male"); } catch (e) {}
        try { localStorage.setItem("kd_mode", fem ? "female" : "male"); } catch (e) {}
        location.reload();
      }
    } catch (e2) {}
    try { if (typeof showToast === "function") showToast(fem ? "여성 모드로 바꿨어요" : "남성 모드로 바꿨어요"); } catch (e3) {}
  }
  el.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var pick = t.closest("[data-kdw-mode]");
    if (pick) { choose(pick.getAttribute("data-kdw-mode")); return; }
    if (t.closest("[data-kdw-remember]")) { close(true); return; }
    if (t.closest("[data-kdw-close]")) close(false);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && !el.hidden) close(false);
  });
})();
