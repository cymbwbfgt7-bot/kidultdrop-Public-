"""탭 전환 A/B: 최저가에서 다른 탭으로 넘어가는 순간만 반복 측정.
사용: python3 scripts/kd_ab_perf.py <URL> <out.json>
"""
import sys, json, pathlib, statistics
from playwright.sync_api import sync_playwright
url = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else ""
TABS = ["used", "map", "gal", "cal", "cart"]
SETUP = r"""
() => {
  window.__lt = [];
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); })
    .observe({ type: 'longtask' });
  window.__sw = (nav, ms) => new Promise(res => {
    const btn = document.querySelector('#bottomNav .nav-btn[data-nav="' + nav + '"]');
    if (!btn) return res({ err: 'no btn' });
    window.__lt.length = 0;
    let gaps = [], last = performance.now(), stop = false;
    const tick = ts => { gaps.push(ts - last); last = ts; if (!stop) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const t0 = performance.now();
    btn.click();
    const sync = Math.round((performance.now() - t0) * 10) / 10;
    setTimeout(() => {
      stop = true;
      const g = gaps.slice(1), lt = window.__lt.slice();
      res({ sync, longTotal: lt.reduce((a,b)=>a+b,0), longMax: lt.length?Math.max(...lt):0, longN: lt.length,
            maxGap: g.length?Math.round(Math.max(...g)):0, frames: g.length });
    }, ms);
  });
  return true;
}
"""
data = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1")
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg); cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    pg.goto(url, wait_until="load", timeout=90000)
    pg.wait_for_timeout(4000)
    pg.evaluate(SETUP)
    for nav in TABS:
        runs = []
        for i in range(3):
            pg.evaluate("()=>document.querySelector('#bottomNav .nav-btn[data-nav=\"home\"]').click()")
            pg.wait_for_timeout(1500)
            runs.append(pg.evaluate("([n,m])=>window.__sw(n,m)", [nav, 900]))
            pg.wait_for_timeout(400)
        data[nav] = runs
    b.close()
print(url)
for nav, runs in data.items():
    print(f"  {nav:5s} sync(중앙값) {statistics.median([r['sync'] for r in runs]):6.1f}ms  "
          f"longMax {max(r['longMax'] for r in runs):4d}ms  longTotal {int(statistics.median([r['longTotal'] for r in runs])):4d}ms  "
          f"maxGap {max(r['maxGap'] for r in runs):4d}ms")
if out:
    pathlib.Path(out).write_text(json.dumps(data, ensure_ascii=False, indent=1))
