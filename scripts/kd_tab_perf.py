#!/usr/bin/env python3
"""하단바 탭 전환 렉 측정 — 390x844 · CPU 4x 스로틀(iPhone 근사).

측정 항목(탭마다, 1회차=첫 진입 / 2회차=재진입)
  · syncMs: 탭 클릭 핸들러가 메인 스레드를 붙잡은 시간(동기, 클릭 직후 실측)
  · c2p: 클릭 → 더블 rAF 페인트까지
  · long: longtask(>50ms) 총/최대/개수
  · maxFrameGap / over50 / frames: 알약 모션 중 rAF 간격
사용:
  LD_LIBRARY_PATH=/workspace/.kdlibs/root/usr/lib/x86_64-linux-gnu \
    python3 scripts/kd_tab_perf.py [URL] [OUT.json] [--shots DIR]
"""
import sys, json, pathlib
from playwright.sync_api import sync_playwright

url = "https://kidultdrop.com/"
args = list(sys.argv[1:])
shots = ""
if "--shots" in args:
    i = args.index("--shots"); shots = args[i + 1]; del args[i:i + 2]
if len(args) > 0: url = args[0]
outjson = args[1] if len(args) > 1 else ""

TABS = [("home", "최저가"), ("used", "중고"), ("map", "지도"), ("gal", "키덜트존"),
        ("cal", "캘린더"), ("cart", "장바구니"), ("home2", "최저가(재)"), ("used2", "중고(재)"),
        ("map2", "지도(재)"), ("gal2", "키덜트존(재)"), ("cal2", "캘린더(재)")]

SETUP = r"""
() => {
  window.__kdLt = [];
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) window.__kdLt.push(Math.round(e.duration));
    }).observe({ type: 'longtask' });
  } catch (e) {}
  window.__kdTap = (nav, ms) => new Promise(resolve => {
    const btn = document.querySelector('#bottomNav .nav-btn[data-nav="' + nav + '"]');
    if (!btn) return resolve({ error: 'no nav ' + nav });
    window.__kdLt.length = 0;
    const gaps = [];
    let last = performance.now(), stop = false;
    const tick = ts => { gaps.push(ts - last); last = ts; if (!stop) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const t0 = performance.now();
    btn.click();                       // 실제 탭과 같은 클릭 경로
    const syncMs = Math.round((performance.now() - t0) * 10) / 10;
    let c2p = -1;
    requestAnimationFrame(() => requestAnimationFrame(() => { c2p = Math.round(performance.now() - t0); }));
    setTimeout(() => {
      stop = true;
      const g = gaps.slice(1);
      const lt = window.__kdLt.slice();
      resolve({
        syncMs: syncMs, c2p: c2p,
        longTotal: lt.reduce((a, b) => a + b, 0), longMax: lt.length ? Math.max(...lt) : 0,
        longN: lt.length, longList: lt,
        frames: g.length, maxFrameGap: g.length ? Math.round(Math.max(...g)) : 0,
        over50: g.filter(x => x > 50).length
      });
    }, ms);
  });
  return true;
}
"""


def run():
    res = []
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
        pg.evaluate(SETUP)
        if shots:
            pathlib.Path(shots).mkdir(parents=True, exist_ok=True)

        for key, label in TABS:
            nav = key[:-1] if key.endswith("2") and key != "2" else key
            data = pg.evaluate("([n, m]) => window.__kdTap(n, m)", [nav, 800])
            data["label"] = label
            res.append(data)
            if shots:
                pg.screenshot(path=f"{shots}/tab_{key}.png")
            pg.wait_for_timeout(350)

        stats = pg.evaluate(r"""
        () => ({
          dom: document.getElementsByTagName('*').length,
          imgs: document.images.length,
          imgsEager: Array.from(document.images).filter(i => !i.loading || i.loading === 'eager').length,
          listCards: document.querySelectorAll('#list .prod-card').length,
          bodyH: document.body.scrollHeight
        })""")
        b.close()
    return {"url": url, "tabs": res, "dom": stats}


if __name__ == "__main__":
    out = run()
    print(json.dumps(out, ensure_ascii=False, indent=1))
    if outjson:
        pathlib.Path(outjson).write_text(json.dumps(out, ensure_ascii=False, indent=1))
