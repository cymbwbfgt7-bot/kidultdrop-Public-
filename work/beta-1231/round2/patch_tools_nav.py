#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""도구 5페이지 하단바를 2라운드 5탭(최저가·지도·키덜트존·캘린더·도구)으로 교체."""
import io
import os
import re
import sys

ROOT = "/workspace/work/brickdrop"
PAGES = ["tools/index.html", "tools/calc/index.html", "tools/dna-test/index.html",
         "tools/fake-check/index.html", "tools/route-builder/index.html"]

ICONS = {
    "home": '<path d="M3.6 10.5 12 3.7l8.4 6.8V19a1.8 1.8 0 0 1-1.8 1.8h-3.5v-6.1H8.9v6.1H5.4A1.8 1.8 0 0 1 3.6 19z"/>',
    "map": '<path d="M12 21.2s6.6-6.4 6.6-11.2a6.6 6.6 0 1 0-13.2 0C5.4 14.8 12 21.2 12 21.2z"/><circle cx="12" cy="9.9" r="2.5"/>',
    "gal": '<rect x="3.2" y="4.4" width="17.6" height="15.2" rx="3.6"/><circle cx="8.7" cy="9.8" r="1.6"/><path d="M4.2 17.2l4.6-4.4a2.1 2.1 0 0 1 2.9 0l5.2 5"/>',
    "cal": '<rect x="3.7" y="5.1" width="16.6" height="15.3" rx="3.8"/><path d="M3.7 10.2h16.6M8.3 3.1v3.7M15.7 3.1v3.7"/><path d="M8.2 14.2h2.4M13.4 14.2h2.4M8.2 17.4h2.4"/>',
    "tools": '<path d="M3.8 7.6h7.1M16.6 7.6h3.6M3.8 16.4h3.1M12.3 16.4h7.9"/><circle cx="14" cy="7.6" r="2.5"/><circle cx="9.4" cy="16.4" r="2.5"/>',
}
LINKS = [("home", "/", "최저가"), ("map", "/?tab=map", "지도"), ("gal", "/?gal=1", "키덜트존"),
         ("cal", "/?tab=cal", "캘린더"), ("tools", "/tools/", "도구")]

NAV = '<nav class="bottom-nav" id="bottomNav" aria-label="하단 메뉴">\n'
NAV += '  <!-- 2026-12-31 2라운드 · 5탭 황금 대칭 (최저가 · 지도 · 키덜트존 · 캘린더 · 도구) -->\n'
for nav, href, label in LINKS:
    act = ' active' if nav == "tools" else ''
    cur = ' aria-current="page"' if nav == "tools" else ''
    NAV += (f'  <a class="nav-btn{act}" data-nav="{nav}" href="{href}" aria-label="{label}"{cur}>'
            f'<span class="bn-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{ICONS[nav]}</svg></span>'
            f'<span class="bn-lbl">{label}</span></a>\n')
NAV += '</nav>'

CSS = '''<style id="kd-r2-nav-tools">
/* 2026-12-31 2라운드 — 도구 페이지 하단 5탭 유리 바 (홈 index.html #bottomNav 와 같은 세계관) */
#bottomNav{position:fixed!important;z-index:70!important;left:10px!important;right:10px!important;bottom:calc(12px + env(safe-area-inset-bottom,0px))!important;width:auto!important;max-width:520px!important;height:62px!important;margin:0 auto!important;padding:6px!important;box-sizing:border-box!important;display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;align-items:stretch!important;gap:0!important;border:0!important;border-radius:24px!important;background:rgba(250,251,253,.88)!important;-webkit-backdrop-filter:blur(22px) saturate(1.8)!important;backdrop-filter:blur(22px) saturate(1.8)!important;box-shadow:inset 0 .5px 0 rgba(17,24,39,.14),0 0 0 .5px rgba(17,24,39,.07),0 10px 26px rgba(17,19,24,.10)!important;overflow:hidden!important;-webkit-user-select:none;user-select:none;touch-action:pan-y}
#bottomNav .nav-btn{position:relative!important;z-index:1!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:2px!important;min-width:0!important;width:auto!important;height:100%!important;margin:0!important;padding:2px 0 0!important;border:0!important;border-radius:15px!important;background:transparent!important;box-shadow:none!important;color:#6B7684!important;font-family:inherit!important;font-weight:600!important;letter-spacing:-.02em!important;line-height:1.1!important;text-decoration:none!important;cursor:pointer!important;-webkit-tap-highlight-color:transparent!important}
#bottomNav .nav-btn .bn-ico{display:flex!important;align-items:center!important;justify-content:center!important;width:26px!important;height:26px!important;border-radius:9px!important;background:none!important}
#bottomNav .nav-btn .bn-ico svg{display:block!important;width:22px!important;height:22px!important;stroke-width:1.9}
#bottomNav .nav-btn > .bn-lbl{display:block!important;padding:0!important;font-size:10px!important;font-weight:600!important;letter-spacing:-.03em!important;line-height:1.1!important;color:#6B7684!important;text-align:center!important;white-space:nowrap!important}
#bottomNav .nav-btn.active{color:#111318!important}
#bottomNav .nav-btn.active > .bn-lbl{color:#111318!important;font-weight:700!important}
#bottomNav .nav-btn.active .bn-ico::before{content:"";position:absolute;top:5px;bottom:5px;left:6px;right:6px;border-radius:15px;background:rgba(17,24,39,.07);z-index:-1}
#bottomNav .nav-btn[data-nav="gal"]{color:#2563EB!important}
#bottomNav .nav-btn[data-nav="gal"] .bn-ico{width:34px!important;border-radius:9px!important;background:rgba(37,99,235,.10)!important}
#bottomNav .nav-btn[data-nav="gal"] > .bn-lbl{font-weight:700!important;color:#111318!important}
#bottomNav .nav-btn:active .bn-ico{transform:scale(.92)}
@media (prefers-reduced-motion: reduce){#bottomNav .nav-btn .bn-ico{transition:none!important}}
</style>'''


def main():
    for rel in PAGES:
        p = os.path.join(ROOT, rel)
        s = io.open(p, encoding="utf-8").read()
        m = re.search(r'<nav class="bottom-nav" id="bottomNav"[^>]*>.*?</nav>', s, re.S)
        if not m:
            print("NO NAV:", rel)
            sys.exit(1)
        s = s[:m.start()] + NAV + s[m.end():]
        # 기존 주입된 스타일 있으면 교체, 없으면 </head> 앞에 삽입
        if '<style id="kd-r2-nav-tools">' in s:
            a = s.find('<style id="kd-r2-nav-tools">')
            b = s.find("</style>", a) + len("</style>")
            s = s[:a] + CSS + s[b:]
        else:
            s = s.replace("</head>", CSS + "\n</head>", 1)
        io.open(p, "w", encoding="utf-8").write(s)
        print("patched", rel)


if __name__ == "__main__":
    main()
