#!/usr/bin/env python3
"""goHomeTab/goUsedTab 등 탭 진입 함수 내부 구간을 직접 재는 프로파일러.
LD_LIBRARY_PATH=... python3 scripts/kd_tab_breakdown.py [URL]
"""
import sys, json
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "https://kidultdrop.com/"

WRAP = r"""
(names) => {
  window.__prof = {};
  for (const n of names) {
    const f = window[n];
    if (typeof f !== 'function') { window.__prof[n] = 'missing'; continue; }
    window[n] = function () {
      const t = performance.now();
      try { return f.apply(this, arguments); }
      finally {
        const d = Math.round((performance.now() - t) * 10) / 10;
        (window.__prof[n] = window.__prof[n] || []).length !== undefined
          ? window.__prof[n].push(d) : (window.__prof[n] = [d]);
      }
    };
  }
  return Object.keys(window.__prof);
}
"""

# 주의: 위 함수는 여러 번 감쌀 수 있게 단순화
WRAP2 = r"""
(names) => {
  window.__prof = {};
  const rec = (n, d) => { (window.__prof[n] = window.__prof[n] || []).push(d); };
  for (const n of names) {
    const f = window[n];
    if (typeof f !== 'function') { window.__prof[n] = ['missing']; continue; }
    window.__prof[n] = [];
    window[n] = function () {
      const t = performance.now();
      try { return f.apply(this, arguments); }
      finally { rec(n, Math.round((performance.now() - t) * 10) / 10); }
    };
  }
  return Object.keys(window.__prof);
}
"""


CLICK = r"""
(nav) => {
  window.__prof = window.__prof || {};
  for (const k of Object.keys(window.__prof)) window.__prof[k] = [];
  const t0 = performance.now();
  document.querySelector('#bottomNav .nav-btn[data-nav="' + nav + '"]').click();
  return Math.round((performance.now() - t0) * 10) / 10;
}
"""

NAMES = ["render", "applyCatUI", "renderSubchips", "triggerCatLive", "kdResetHomePin",
         "renderCartUI", "renderCmpBtn", "renderNavBadges", "renderAlertBadge",
         "renderFavTracker", "kdRenderAffStrip", "primeRefs", "kdImgSweep",
         "kdPaintList", "kdPatchCardPrices", "renderUsed", "renderUsedBar",
         "kdMaybePrefetchUsed", "kdBeginViewLoad", "loadUsedForCurrent",
         "kdCalRender", "kdCalRenderCats", "renderFeed", "loadPosts",
         "openCartModal", "kdSyncListChrome", "discountInfo", "popRank",
         "kdPrefetchThumbs", "kdPrefetchSellerMalls"]


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True,
                            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1")
        pg = ctx.new_page()
        cdp = ctx.new_cdp_session(pg)
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
        pg.goto(url, wait_until="load", timeout=90000)
        pg.wait_for_timeout(3500)
        print(json.dumps(pg.evaluate(WRAP2, NAMES), ensure_ascii=False))
        for nav in ["home", "used", "home", "used", "cart"]:
            ms = pg.evaluate(CLICK, nav)
            prof = pg.evaluate("() => window.__prof")
            print(f"--- {nav}: click {ms}ms")
            for k, v in prof.items():
                if v and v != ['missing'] and any(x > 0.5 for x in v):
                    print(f"    {k:22s} {v}")
            pg.wait_for_timeout(400)
        b.close()


main()
