#!/usr/bin/env python3
"""하단바 알약/배지/헤더 토글 실제 좌표 측정 + 스크린샷."""
import sys, json, pathlib
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "https://kidultdrop.com/"
out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "shots/navgeom")
out.mkdir(parents=True, exist_ok=True)

JS = r"""
() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect();
    return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), rt: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
  const nav = document.getElementById('bottomNav');
  const pill = document.getElementById('navInd');
  const hot = Array.from(document.querySelectorAll('#bottomNav .nav-hot'));
  const fem = document.getElementById('femToggle');
  const act = document.querySelector('#bottomNav .nav-btn.active');
  return {
    vw: innerWidth, vh: innerHeight, nav: r(nav), pill: r(pill),
    navCS: nav ? { h: getComputedStyle(nav).height, lift: getComputedStyle(nav).getPropertyValue('--kdnav-lift'), bg: getComputedStyle(nav).backgroundColor, bf: getComputedStyle(nav).backdropFilter } : null,
    pillCS: pill ? { top: getComputedStyle(pill).top, h: getComputedStyle(pill).height, op: getComputedStyle(pill).opacity } : null,
    hots: hot.map(h => ({ cls: h.className, ...r(h) })),
    fem: r(fem), femVisible: fem ? (fem.offsetParent !== null) : false,
    scrollY: scrollY, active: act ? act.dataset.nav : null
  };
}
"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in [(390, 844), (360, 780)]:
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True,
                            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1")
        pg = ctx.new_page()
        cdp = ctx.new_cdp_session(pg)
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
        pg.goto(url, wait_until="load", timeout=90000)
        pg.wait_for_timeout(3200)
        for nav in ["home", "used", "gal", "cal", "map"]:
            pg.evaluate("(n)=>document.querySelector('#bottomNav .nav-btn[data-nav=\"'+n+'\"]').click()", nav)
            pg.wait_for_timeout(1100)
            d = pg.evaluate(JS)
            print(f"== {w}x{h} {nav}: " + json.dumps(d, ensure_ascii=False))
            pg.screenshot(path=str(out / f"{w}x{h}_{nav}.png"))
            pg.evaluate("()=>window.scrollTo(0,0)")
        ctx.close()
    b.close()
