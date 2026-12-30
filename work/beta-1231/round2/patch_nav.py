#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""베타 2라운드 index.html 패치 — 1) 헤더 내 정보 + 다크모드 수납, 2) 5탭 하단바, 3) 신품|중고 세그먼트."""
import io
import re
import sys

P = "index.html"
s = io.open(P, encoding="utf-8").read()


def rep(old, new, count=1):
    global s
    if old not in s:
        print("MISSING:", old[:120].replace("\n", "\\n"))
        sys.exit(1)
    n = s.count(old)
    if n < count:
        print("COUNT:", n, old[:80])
        sys.exit(1)
    s = s.replace(old, new, count)


# ── 1) 헤더: 다크모드 토글 자리 → 내 정보 ──────────────────────────
rep(
    '<button id="themeToggle" class="icon-btn" type="button" title="테마 전환"><span data-icon="sun" data-size="17"></span></button>',
    '<button id="meHeadBtn" class="icon-btn head-me" type="button" title="내 정보" aria-label="내 정보" onclick="openMeModal()"><span data-icon="user" data-size="18"></span></button>',
)

# 다크모드 토글은 '내 정보' 모달 안으로 수납(기존 스크립트 호환을 위해 숨김 요소로 유지)
rep(
    '<div class="modal-bg" id="meModal">\n  <div class="modal">\n    <div class="modal-head">\n      <h3>내 정보</h3>\n      <button class="modal-close" id="meCloseBtn" type="button">닫기</button>\n    </div>\n    <div id="meBody"></div>\n  </div>\n</div>',
    '<div class="modal-bg" id="meModal">\n  <div class="modal">\n    <div class="modal-head">\n      <h3>내 정보</h3>\n      <button class="modal-close" id="meCloseBtn" type="button">닫기</button>\n    </div>\n    <div id="meBody"></div>\n    <button id="themeToggle" type="button" hidden tabindex="-1" aria-hidden="true" style="display:none">테마</button>\n  </div>\n</div>',
)

# ── 2) 하단바 5탭 ────────────────────────────────────────────────
nav_start = s.find('<nav class="bottom-nav" id="bottomNav" aria-label="하단 메뉴">')
nav_end = s.find("</nav>", nav_start)
assert nav_start > 0 and nav_end > nav_start
old_nav = s[nav_start:nav_end + len("</nav>")]

ICON = {
    "home": ('<path d="M3.6 10.5 12 3.7l8.4 6.8V19a1.8 1.8 0 0 1-1.8 1.8h-3.5v-6.1H8.9v6.1H5.4A1.8 1.8 0 0 1 3.6 19z"/>',
             '<path d="M12 2.9 21.1 9.9v8.9a2.1 2.1 0 0 1-2.1 2.1h-4.4v-6.2H9.4v6.2H5a2.1 2.1 0 0 1-2.1-2.1V9.9z"/>'),
    "map": ('<path d="M12 21.2s6.6-6.4 6.6-11.2a6.6 6.6 0 1 0-13.2 0C5.4 14.8 12 21.2 12 21.2z"/><circle cx="12" cy="9.9" r="2.5"/>',
            '<path fill-rule="evenodd" d="M12 2.6a7.1 7.1 0 0 0-7.1 7.1C4.9 15.3 12 21.6 12 21.6s7.1-6.3 7.1-11.9A7.1 7.1 0 0 0 12 2.6zm0 9.8a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6z"/>'),
    "gal": ('<rect x="3.2" y="4.4" width="17.6" height="15.2" rx="3.6"/><circle cx="8.7" cy="9.8" r="1.6"/><path d="M4.2 17.2l4.6-4.4a2.1 2.1 0 0 1 2.9 0l5.2 5"/>',
            '<rect x="3.2" y="4.4" width="17.6" height="15.2" rx="3.8"/><circle cx="8.7" cy="9.8" r="1.7" fill="#fff"/><path d="M4.4 17.5l4.5-4.3a2.1 2.1 0 0 1 2.9 0l5 4.8" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'),
    "cal": ('<rect x="3.7" y="5.1" width="16.6" height="15.3" rx="3.8"/><path d="M3.7 10.2h16.6M8.3 3.1v3.7M15.7 3.1v3.7"/><path d="M8.2 14.2h2.4M13.4 14.2h2.4M8.2 17.4h2.4"/>',
            '<path fill-rule="evenodd" d="M8.3 2.7a1.15 1.15 0 0 1 1.15 1.15v1.05h5.1V3.85a1.15 1.15 0 1 1 2.3 0v1.12h.35A3 3 0 0 1 20.2 8v1.3H3.8V8a3 3 0 0 1 3-3.03h.35V3.85A1.15 1.15 0 0 1 8.3 2.7zM3.8 11.4h16.4V17a3.4 3.4 0 0 1-3.4 3.4H7.2A3.4 3.4 0 0 1 3.8 17zM8.1 13.6a1.15 1.15 0 0 0 0 2.3h1.5a1.15 1.15 0 0 0 0-2.3zM14.4 13.6a1.15 1.15 0 0 0 0 2.3h1.5a1.15 1.15 0 0 0 0-2.3zM8.1 16.8a1.15 1.15 0 0 0 0 2.3h1.5a1.15 1.15 0 0 0 0-2.3z"/>'),
    "tools": ('<path d="M3.8 7.6h7.1M16.6 7.6h3.6M3.8 16.4h3.1M12.3 16.4h7.9"/><circle cx="14" cy="7.6" r="2.5"/><circle cx="9.4" cy="16.4" r="2.5"/>',
              '<path d="M3.8 7.6h7.2M16.8 7.6h3.4M3.8 16.4h3.1M12.5 16.4h7.7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="14" cy="7.6" r="3.1"/><circle cx="9.4" cy="16.4" r="3.1"/>'),
}


def btn(nav, label, active=False, tag="button", href=None, extra=""):
    line_d, solid_d = ICON[nav]
    attrs = ""
    if tag == "a":
        attrs = f' href="{href}"'
    else:
        attrs = ' type="button"'
    cls = "nav-btn" + (" active" if active else "") + (f" nav-{nav}" if nav in ("map", "gal", "cal", "tools") else "")
    aria = ' aria-current="page"' if active else ""
    return (
        f'  <{tag} class="{cls}" data-nav="{nav}"{attrs} aria-label="{label}"{aria}{extra}>\n'
        f'    <span class="bn-ico" aria-hidden="true"><svg class="bn-line" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{line_d}</svg>'
        f'<svg class="bn-solid" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" stroke="none">{solid_d}</svg></span>\n'
        f'    <span class="bn-lbl">{label}</span>\n'
        f'  </{tag}>\n'
    )


new_nav = (
    '<nav class="bottom-nav" id="bottomNav" aria-label="하단 메뉴">\n'
    '  <!-- 2026-12-31 2라운드 · 5탭 황금 대칭: 최저가 · 지도 · 키덜트존 · 캘린더 · 도구 (전부 같은 수평선·같은 선 굵기 1.9) -->\n'
    + btn("home", "최저가", active=True)
    + btn("map", "지도")
    + btn("gal", "키덜트존")
    + btn("cal", "캘린더")
    + btn("tools", "도구", tag="a", href="/tools/")
    + '  <!-- 활성 탭 슬라이드 알약 인디케이터(JS가 transform으로 이동) -->\n'
    + '  <span class="nav-ind" id="navInd" aria-hidden="true"></span>\n'
    + "</nav>"
)
s = s[:nav_start] + new_nav + s[nav_end + len("</nav>"):]

# ── 3) 최저가 탭 안 신품 | 중고 1탭 세그먼트 ──────────────────────
seg_anchor = '<input type="hidden" id="sort" value="pop" />\n  </div>\n'
assert seg_anchor in s
seg_html = (
    seg_anchor
    + '''
  <div class="kd-seg-wrap" id="kdSegWrap">
    <div class="kd-seg" id="kdSeg" role="tablist" aria-label="최저가 보기 방식">
      <span class="kd-seg-ind" aria-hidden="true"></span>
      <button class="kd-seg-b on" type="button" role="tab" data-seg="new" aria-selected="true">신품 최저가</button>
      <button class="kd-seg-b" type="button" role="tab" data-seg="used" aria-selected="false">중고 3사 시세</button>
    </div>
  </div>
'''
)
# 주의: seg_anchor 의 </div> 는 head-search-row 닫힘. 세그먼트는 topbar 밖(바로 아래)에 둔다.
s = s.replace(seg_anchor, seg_html, 1)

io.open(P, "w", encoding="utf-8").write(s)
print("patched nav/header/seg. nav len", len(new_nav))
