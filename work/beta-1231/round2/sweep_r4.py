# -*- coding: utf-8 -*-
import os, threading, http.server, socketserver, json
ROOT = os.path.abspath('.')
PORT = 8885
class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
httpd = Q(("127.0.0.1", PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
from playwright.sync_api import sync_playwright

URLS = [
  ("home", "/"),
  ("map", "/?tab=map"),
  ("gal", "/?gal=1"),
  ("cal", "/?tab=cal"),
  ("tools", "/tools/"),
  ("bingo", "/tools/bingo/"),
  ("dna", "/tools/dna-test/"),
  ("g-revan", "/guide/lego-5002123-darth-revan-real-check/"),
  ("g-ninjago", "/guide/lego-ninjago-70621-70625-collection/"),
  ("g-ichiban", "/guide/ichibankuji-masterlise-box-check/"),
  ("g-chiikawa", "/guide/chiikawa-plush-real-photos/"),
  ("g-sw", "/guide/lego-star-wars-75051-75087-collection/"),
  ("g-pokemon", "/guide/pokemon-card-plush-collection/"),
]
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True, device_scale_factor=2,
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1")
    out = {}
    for nm, path in URLS:
        pg = ctx.new_page()
        cerr=[]; perr=[]; net=[]
        pg.on('console', lambda m, cerr=cerr: cerr.append(m.text[:200]) if m.type=='error' else None)
        pg.on('pageerror', lambda e, perr=perr: perr.append(str(e)[:200]))
        pg.on('response', lambda r, net=net: net.append((r.status, r.url[-90:])) if r.status >= 400 else None)
        try:
            pg.goto(f"http://127.0.0.1:{PORT}{path}", wait_until="domcontentloaded", timeout=30000)
        except Exception as e:
            out[nm] = {"goto_err": str(e)[:120]}; pg.close(); continue
        pg.wait_for_timeout(4500)
        info = pg.evaluate("""()=>{
          const imgs=[...document.querySelectorAll('img')].filter(i=>{const r=i.getBoundingClientRect(); return r.width>0 && r.top < innerHeight*1.3;});
          const broken=imgs.filter(i=>i.complete && i.naturalWidth===0 && !i.classList.contains('skel')).map(i=>i.getAttribute('src'));
          return {broken: broken.slice(0,8), imgN: imgs.length, ovx: document.documentElement.scrollWidth>innerWidth+1,
                  sw: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight};
        }""")
        # home 특화: 헤더 캡슐 시트·남/여 토글 확인
        extra = {}
        if nm == 'home':
            try:
                pg.click('#capHeadBtn'); pg.wait_for_timeout(700)
                extra['capsule_open'] = pg.evaluate("()=>document.getElementById('capSheet').classList.contains('open')")
                pg.click('#capSheetClose'); pg.wait_for_timeout(300)
                extra['capsule_closed'] = pg.evaluate("()=>!document.getElementById('capSheet').classList.contains('open')")
            except Exception as e:
                extra['capsule_err'] = str(e)[:120]
            try:
                before = pg.evaluate("()=>document.documentElement.getAttribute('data-mode')")
                pg.click('#femToggle'); pg.wait_for_timeout(500)
                after = pg.evaluate("()=>document.documentElement.getAttribute('data-mode')")
                extra['fem_toggle'] = [before, after]
                pg.click('#femToggle'); pg.wait_for_timeout(500)
            except Exception as e:
                extra['fem_err'] = str(e)[:120]
        out[nm] = {"console_err": cerr[:6], "page_err": perr[:4], "net4xx": net[:8], **info, **extra}
        pg.close()
    b.close()
httpd.shutdown()
print(json.dumps(out, ensure_ascii=False, indent=1))
