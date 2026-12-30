#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""베타 2라운드 index.html 패치 — CSS 레이어 · 기상청 카드 · 캡슐(머신·티켓) 전면 교체 · 훅."""
import io
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
P = "index.html"
s = io.open(P, encoding="utf-8").read()


def read(name):
    return io.open(os.path.join(HERE, name), encoding="utf-8").read()


def rep(old, new, count=1):
    global s
    if old not in s:
        print("MISSING:", old[:200].replace("\n", "\\n"))
        sys.exit(1)
    s = s.replace(old, new, count)


# ── 1) 마지막 스타일 블록(kd-bnav-bplus-1227) → kd-r2-1231 ──────────────
a = s.find('<style id="kd-bnav-bplus-1227">')
assert a > 0
b = s.find("</style>", a)
assert b > a
css = read("r2.css")
s = s[:a] + '<style id="kd-r2-1231">\n' + css + "\n</style>" + s[b + len("</style>"):]

# ── 2) 홈 상단 기상청 카드 (세그먼트 바로 아래) ────────────────────────
seg_end_anchor = '''      <button class="kd-seg-b" type="button" role="tab" data-seg="used" aria-selected="false">중고 3사 시세</button>
    </div>
  </div>
'''
assert seg_end_anchor in s
fc_html = seg_end_anchor + '''  <!-- KD-FORECAST:START (2026-12-31 2라운드 — 오늘의 덕질/수집 기상청, 실데이터 기준) -->
  <section class="kd-fc" id="kdForecast" aria-label="오늘의 덕길 예보" data-month="1" data-lego="138" data-kuji="12" data-honglate="10" data-seonglate="1" data-next="2027-01-01">
    <span class="kd-fc-kd" aria-hidden="true">KD.</span>
    <span class="kd-fc-body">
      <span class="kd-fc-lab" id="kdFcLab">TODAY FORECAST</span>
      <a class="kd-fc-txt" id="kdFcTxt" href="/cal/">1월 레고 신작 138건 · 다음 발매 D-1</a>
    </span>
    <a class="kd-fc-more" id="kdFcMore" href="/cal/">발매 일정 →</a>
  </section>
  <!-- KD-FORECAST:END -->
'''
s = s.replace(seg_end_anchor, fc_html, 1)

# ── 3) 캡슐 스타일 블록 교체 ──────────────────────────────────────────
cap_style_a = s.find("<style>\n  /* 2026-12-31 베타 — 1일 1회 가챠 캡슐 위젯 */")
assert cap_style_a > 0
cap_style_b = s.find("</style>", cap_style_a)
assert cap_style_b > cap_style_a
s = s[:cap_style_a] + '<style id="kd-cap-r2">\n' + read("r2-capsule.css").lstrip("\n") + "\n</style>" + s[cap_style_b + len("</style>"):]

# ── 4) 캡슐 섹션 HTML 교체 ───────────────────────────────────────────
cap_a = s.find("  <!-- KD-CAPSULE:START")
assert cap_a > 0
cap_b = s.find("<!-- KD-CAPSULE:END -->", cap_a)
assert cap_b > cap_a
cap_b += len("<!-- KD-CAPSULE:END -->")
s = s[:cap_a] + read("r2-capsule.html").rstrip("\n") + s[cap_b:]

# ── 5) 캡슐 스크립트 교체 ────────────────────────────────────────────
sc_a = s.find("<script>\n(function(){\n  \"use strict\";\n  var TIPS=[")
assert sc_a > 0
sc_b = s.find("</script>", sc_a)
assert sc_b > sc_a
new_scripts = ("<script>\n" + read("r2-forecast.js") + "\n</script>\n<script>\n" + read("r2-capsule.js") + "\n</script>")
s = s[:sc_a] + new_scripts + s[sc_b + len("</script>"):]

# ── 6) 훅: 모드 전환 시 기상청 다시 계산 ──────────────────────────────
rep('''  try {
    var sd = document.getElementById("searchDrop");
    if (sd && !sd.hidden && typeof renderSearchDrop === "function") renderSearchDrop();
  } catch (eSd) {}''', '''  try {
    var sd = document.getElementById("searchDrop");
    if (sd && !sd.hidden && typeof renderSearchDrop === "function") renderSearchDrop();
  } catch (eSd) {}
  // 2026-12-31 2라운드: 모드를 바꾸면 홈 기상청 문구도 그 자리에서 덕질↔수집 예보로 전환합니다.
  try { if (window.kdForecastRender) window.kdForecastRender(); } catch (eFc) {}''')

# ── 7) 훅: 매장 데이터 로드 후 기상청 실측 재계산 ──────────────────────
rep('''      spreadPins(STORES);
      STORES_FROM_JSON = STORES.length > 0;
      return STORES_FROM_JSON;''', '''      spreadPins(STORES);
      STORES_FROM_JSON = STORES.length > 0;
      try { window.__kdStores = STORES; if (window.kdForecastRender) window.kdForecastRender(); } catch (eFcS) {}
      return STORES_FROM_JSON;''')

# ── 8) 스크롤 시 상단 헤더 헤어라인(반투명 블러는 CSS) ──────────────────
anchor = "document.getElementById(\"bottomNav\").addEventListener(\"click\", e => {"
assert anchor in s
scroll_js = '''/* 2026-12-31 2라운드: 스크롤하면 상단 헤더에 0.5px 헤어라인(반투명 블러는 CSS가 담당) */
(function () {
  var tb = document.querySelector(".topbar");
  if (!tb) return;
  var raf = 0;
  function tick() {
    raf = 0;
    tb.classList.toggle("kd-scrolled", (window.scrollY || window.pageYOffset || 0) > 6);
  }
  window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  tick();
})();

'''
s = s.replace(anchor, scroll_js + anchor, 1)

io.open(P, "w", encoding="utf-8").write(s)
print("patched r2 core")
