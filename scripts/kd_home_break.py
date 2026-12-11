import sys, json
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv)>1 else "https://kidultdrop.com/"
WRAP = r"""
(names) => {
  window.__prof = {};
  const rec = (n,d) => { (window.__prof[n] = window.__prof[n]||[]).push(d); };
  for (const n of names) {
    const f = window[n];
    if (typeof f !== 'function') { window.__prof[n]=['missing']; continue; }
    window[n] = function(){ const t=performance.now(); try { return f.apply(this,arguments); } finally { rec(n, Math.round((performance.now()-t)*10)/10);} };
  }
  return Object.keys(window.__prof);
}
"""
CLICK = r"""
(nav) => { for (const k of Object.keys(window.__prof)) window.__prof[k]=[];
  const t0=performance.now();
  document.querySelector('#bottomNav .nav-btn[data-nav="'+nav+'"]').click();
  return Math.round((performance.now()-t0)*10)/10; }
"""
NAMES=["render","renderUsed","triggerCatLive","loadHomeMix","kdPaintList","primeRefs","kdRenderAffStrip",
       "adCardsFor","kdImgSweep","applyCatUI","renderSubchips","setNavActive","kdResortDom","rehydrateLive",
       "renderTop3","popRank","discountInfo","kdPatchCardPrices","kdPrefetchThumbs","kdPrefetchSellerMalls","kdClose"]
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1")
    pg=ctx.new_page(); cdp=ctx.new_cdp_session(pg); cdp.send("Emulation.setCPUThrottlingRate",{"rate":4})
    pg.goto(url+"?mode=male", wait_until="load", timeout=90000); pg.wait_for_timeout(4000)
    pg.evaluate(WRAP, NAMES)
    for nav in ["used","home","cart","home"]:
        ms = pg.evaluate(CLICK, nav)
        prof = pg.evaluate("() => window.__prof")
        print(f"--- {nav}: {ms}ms")
        for k,v in prof.items():
            if v and v!=['missing']:
                tot = sum(x for x in v if isinstance(x,(int,float)))
                if tot > 0.5: print(f"     {k:22s} n={len(v):3d} total={tot:7.1f} max={max(v):7.1f}")
        pg.wait_for_timeout(1400)
    b.close()
