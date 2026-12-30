# -*- coding: utf-8 -*-
import os, sys, threading, http.server, socketserver, json
ROOT = os.path.abspath('.')
PORT = 8881
class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
httpd = Q(("127.0.0.1", PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
from playwright.sync_api import sync_playwright
slug = sys.argv[1] if len(sys.argv) > 1 else 'lego-5002123-darth-revan-real-check'
out = sys.argv[2] if len(sys.argv) > 2 else 'work/beta-1231/round2/_guide_before.png'
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True, device_scale_factor=2,
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1")
    pg = ctx.new_page()
    errs=[]
    pg.on('console', lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
    pg.goto(f"http://127.0.0.1:{PORT}/guide/{slug}/", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(3500)
    pg.screenshot(path=out)
    info = pg.evaluate("""()=>{
      const q=(s)=>document.querySelector(s);
      const R=(s)=>{const e=q(s); if(!e) return null; const b=e.getBoundingClientRect(); return {top:Math.round(b.top+scrollY), h:Math.round(b.height)};};
      const imgs=[...document.querySelectorAll('.art img, figure img')].map(i=>({src:i.getAttribute('src'), ok:i.complete&&i.naturalWidth>0, top:Math.round(i.getBoundingClientRect().top+scrollY), w:i.naturalWidth, h:i.naturalHeight}));
      return {h1:R('h1'), lead:R('.lead'), byline:R('.kd-byline'), meta:R('.meta'), art:R('.art'), firstFig:R('.art figure.fig, figure.fig'), imgs,
        overflowX: document.documentElement.scrollWidth > innerWidth, sw: document.documentElement.scrollWidth, iw: innerWidth,
        fonts: getComputedStyle(q('.art p')||document.body).fontFamily.slice(0,40)};
    }""")
    print(json.dumps(info, ensure_ascii=False, indent=1))
    print('errs', errs[:6])
    b.close()
httpd.shutdown()
