#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""베타 2라운드 index.html JS 패치 — 다크모드 토글을 '내 정보' 안으로, 헤더는 내 정보 버튼."""
import io
import sys

P = "index.html"
s = io.open(P, encoding="utf-8").read()


def rep(old, new, count=1):
    global s
    if old not in s:
        print("MISSING:", old[:160].replace("\n", "\\n"))
        sys.exit(1)
    s = s.replace(old, new, count)


# 1) 모드 토글을 '내 정보' 버튼 앞에 넣는다
rep('''      var themeBtn = $("themeToggle");
      if (themeBtn && themeBtn.parentNode === actions) actions.insertBefore(ft, themeBtn);
      else actions.appendChild(ft);''', '''      var meBtn0 = $("meHeadBtn");
      if (meBtn0 && meBtn0.parentNode === actions) actions.insertBefore(ft, meBtn0);
      else actions.appendChild(ft);''')
rep('''      var theme = document.getElementById("themeToggle");
      if (theme && theme.parentNode === bar) bar.insertBefore(t, theme);
      else bar.appendChild(t);''', '''      var meAnchor = document.getElementById("meHeadBtn");
      if (meAnchor && meAnchor.parentNode === bar) bar.insertBefore(t, meAnchor);
      else bar.appendChild(t);''')

# 2) applyTheme 는 null-safe + 밝기 전환 함수 노출
rep('''const themeBtn = document.getElementById("themeToggle");
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  themeBtn.innerHTML = icon(t === "light" ? "moon" : "sun", 17);
}
const savedTheme = localStorage.getItem("kidultdrop_theme") || "light";
applyTheme(savedTheme);
themeBtn.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
  localStorage.setItem("kidultdrop_theme", next);
  applyTheme(next);
});''', '''const themeBtn = document.getElementById("themeToggle");
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  if (themeBtn) themeBtn.innerHTML = icon(t === "light" ? "moon" : "sun", 17);
  try { document.documentElement.setAttribute("data-theme-label", t === "dark" ? "다크" : "라이트"); } catch (eTL) {}
  try {
    var tb = document.querySelectorAll(".me-dark-state");
    for (var i = 0; i < tb.length; i++) tb[i].textContent = t === "dark" ? "다크 모드" : "라이트 모드";
  } catch (eTD) {}
}
const savedTheme = localStorage.getItem("kidultdrop_theme") || "light";
applyTheme(savedTheme);
if (themeBtn) themeBtn.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
  localStorage.setItem("kidultdrop_theme", next);
  applyTheme(next);
});
// 2026-12-31 2라운드: 헤더의 다크모드 토글을 '내 정보' 안으로 옮기고, 모달에서 이 함수를 부릅니다.
window.kdToggleTheme = function () {
  const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
  try { localStorage.setItem("kidultdrop_theme", next); } catch (e0) {}
  applyTheme(next);
  try { if (window.kdRenderHotBand) window.kdRenderHotBand(); } catch (e1) {}
  return next;
};''')

# 3) 내 정보 모달 안의 다크모드 줄 — 상태 표시 + 스위치 모양
rep('''      <div class="me-row"><span class="t-with-ico">${icon("moon", 15)}다크 / 라이트</span><button type="button" onclick="document.getElementById('themeToggle').click()">전환</button></div>''',
    '''      <div class="me-row me-row-dark"><span class="t-with-ico">${icon("moon", 15)}화면 테마 <em class="me-dark-state">${(document.documentElement.getAttribute("data-theme") === "dark") ? "다크 모드" : "라이트 모드"}</em></span><button type="button" class="me-dark-btn" onclick="window.kdToggleTheme()">전환</button></div>''')

io.open(P, "w", encoding="utf-8").write(s)
print("ok")
