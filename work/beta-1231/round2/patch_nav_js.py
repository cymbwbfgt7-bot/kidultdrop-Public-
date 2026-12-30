#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""베타 2라운드 index.html JS 패치 — 5탭 내비 클릭/세그먼트/스와이프."""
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


# 1) 하단 탭 클릭 핸들러 — 5탭 기준
old_click = '''document.getElementById("bottomNav").addEventListener("click", e => {
  const btn = e.target.closest(".nav-btn");
  if (!btn) return;
  const nav = btn.dataset.nav;
  // 탭 전환 직후 보이는 섹션만 부드럽게 떠오르게(동기 작업은 그대로, 모션만 추가)
  try { if (window.kdTabIn) window.kdTabIn(); } catch (e0) {}
  if (nav === "home") return goHomeTab();
  if (nav === "used") return goUsedTab();
  if (nav === "map") {'''
new_click = '''document.getElementById("bottomNav").addEventListener("click", e => {
  const btn = e.target.closest(".nav-btn");
  if (!btn) return;
  const nav = btn.dataset.nav;
  // 탭 전환 직후 보이는 섹션만 부드럽게 떠오르게(동기 작업은 그대로, 모션만 추가)
  try { if (window.kdTabIn) window.kdTabIn(); } catch (e0) {}
  // 2026-12-31 2라운드: 최저가는 '신품 최저가' 탭 하나 — 중고는 세그먼트(신품|중고)로 전환합니다.
  if (nav === "home") return goHomeTab();
  if (nav === "used") return goUsedTab();
  if (nav === "map") {'''
rep(old_click, new_click)

# 2) setNavActive 안에서 세그먼트 상태 동기화
rep('''  // 하단 탭 활성 필을 새 탭 위치로 미끄러뜨립니다(캐시된 좌표 → 탭 시 레이아웃 읽기 없음).
  try { if (window.kdNavSync) window.kdNavSync(nav); } catch (e) {}
  // 탭 체류시간: 이전 탭에 머문 초를 남기고 새 탭 시계를 켭니다.
  try { if (window.kdTabEnter) window.kdTabEnter(nav); } catch (e) {}
}''', '''  // 하단 탭 활성 필을 새 탭 위치로 미끄러뜨립니다(캐시된 좌표 → 탭 시 레이아웃 읽기 없음).
  try { if (window.kdNavSync) window.kdNavSync(nav); } catch (e) {}
  // 탭 체류시간: 이전 탭에 머문 초를 남기고 새 탭 시계를 켭니다.
  try { if (window.kdTabEnter) window.kdTabEnter(nav); } catch (e) {}
  // 2026-12-31 2라운드: 최저가 탭의 '신품 최저가 | 중고 3사 시세' 세그먼트 표시를 맞춥니다.
  try { if (window.kdSegSync) window.kdSegSync(nav || ""); } catch (e) {}
}''')

# 3) goUsedTab 안의 setNavActive("used") 2곳 → home + 세그먼트
rep('''    setNavActive("used");
    try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e0) {}
    return;''', '''    setNavActive("home");
    try { if (window.kdSegSync) window.kdSegSync("home"); } catch (eSG0) {}
    try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e0) {}
    return;''')
rep('''  document.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c.dataset.cat === "hot"));
  setNavActive("used");
  kdCleanViewUrl("#used");''', '''  document.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c.dataset.cat === "hot"));
  setNavActive("home");
  try { if (window.kdSegSync) window.kdSegSync("home"); } catch (eSG1) {}
  kdCleanViewUrl("#used");''')

# 4) 칩 클릭 시
rep('''  setNavActive(usedMode ? "used" : "home"); // 2026-12-18 UI v2: 카테고리를 골라도 '최저가' 탭은 계속 활성(솔리드 아이콘)으로 둡니다.''',
    '''  setNavActive("home"); // 2026-12-31 2라운드: 최저가 탭 하나 안에서 신품|중고 세그먼트로 나눕니다.''')
rep('''  try { if (typeof setNavActive === "function") setNavActive(usedMode ? "used" : "home"); } catch (e) {}''',
    '''  try { if (typeof setNavActive === "function") setNavActive("home"); } catch (e) {}''')

# 5) 스와이프 탭 순서: 5탭 기준(도구는 링크라 제외)
rep('''var SWIPE_TABS = ["home", "used", "map", "gal", "cal", "cart"]; // 로그인은 페이지가 아니라 모달이라 제외''',
    '''var SWIPE_TABS = ["home", "map", "gal", "cal"]; // 2026-12-31 2라운드 5탭(도구는 링크·내 정보는 모달이라 제외)''')

# 6) 세그먼트 스크립트 — goHomeTab/goUsedTab 정의 뒤에 붙입니다.
anchor = '''window.openMeModal = function() {'''
assert anchor in s
seg_js = '''/* ── 2026-12-31 2라운드: 최저가 탭 안 '신품 최저가 | 중고 3사 시세' 1탭 세그먼트 ── */
window.kdSegSync = function () {
  var seg = document.getElementById("kdSeg");
  if (!seg) return;
  var used = false;
  try { used = !!document.documentElement.classList.contains("used-mode"); } catch (e0) {}
  var want = used ? "used" : "new";
  var btns = seg.querySelectorAll(".kd-seg-b");
  for (var i = 0; i < btns.length; i++) {
    var on = btns[i].getAttribute("data-seg") === want;
    btns[i].classList.toggle("on", on);
    btns[i].setAttribute("aria-selected", on ? "true" : "false");
  }
  seg.setAttribute("data-on", want);
  var ind = seg.querySelector(".kd-seg-ind");
  if (ind) ind.style.transform = "translate3d(" + (want === "used" ? "100%" : "0%") + ",0,0)";
};
(function () {
  var seg = document.getElementById("kdSeg");
  if (!seg) return;
  seg.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest(".kd-seg-b") : null;
    if (!b) return;
    var want = b.getAttribute("data-seg");
    var isUsed = document.documentElement.classList.contains("used-mode");
    if (want === "used" && !isUsed) { try { goUsedTab(); } catch (e1) {} }
    else if (want === "new" && isUsed) { try { goHomeTab(); } catch (e2) {} }
    try { if (window.kdTrack) window.kdTrack("seg_click", { seg: String(want || ""), mode: window.kdModeName ? window.kdModeName() : "male" }); } catch (e3) {}
    try { window.kdSegSync(); } catch (e4) {}
  });
})();

'''
s = s.replace(anchor, seg_js + anchor, 1)

io.open(P, "w", encoding="utf-8").write(s)
print("ok")
