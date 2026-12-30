# -*- coding: utf-8 -*-
import os, threading, http.server, socketserver, json
ROOT = os.path.abspath('.')
PORT = 8879
OUT = 'work/beta-1231/round2'
class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
httpd = Q(("127.0.0.1", PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True, device_scale_factor=2,
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1")
    targets = [(520, 'spin'), (1420, 'bounce'), (1900, 'split'), (2300, 'card')]
    for t, nm in targets:
        pg = ctx.new_page()
        pg.goto(f"http://127.0.0.1:{PORT}/", wait_until="domcontentloaded", timeout=30000)
        pg.wait_for_timeout(4000)
        pg.evaluate("()=>{ try{ localStorage.removeItem('kd_capsule_'+new Date().toLocaleDateString('sv-SE').replace(/-/g,'')); }catch(e){} }")
        pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(4000)
        pg.evaluate("()=>window.openCapsuleSheet && window.openCapsuleSheet()")
        pg.wait_for_timeout(600)
        pg.click('#kdCapBtn')
        pg.wait_for_timeout(t)
        pg.screenshot(path=os.path.join(OUT, 'r4-cap-' + nm + '.png'))
        print('shot', nm, t)
        pg.close()
    # 실제 타이머 전환 시각 측정 (performance.now 기준)
    pg = ctx.new_page()
    pg.goto(f"http://127.0.0.1:{PORT}/", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(4000)
    pg.evaluate("()=>{ try{ localStorage.removeItem('kd_capsule_'+new Date().toLocaleDateString('sv-SE').replace(/-/g,'')); }catch(e){} }")
    pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(4000)
    pg.evaluate("()=>window.openCapsuleSheet && window.openCapsuleSheet()")
    pg.wait_for_timeout(600)
    log = pg.evaluate("""()=>new Promise(res=>{
      const stage=document.getElementById('kdCapStage'), r=document.getElementById('kdCapResult'), btn=document.getElementById('kdCapBtn');
      const t0=performance.now(); const out=[]; let last='';
      const iv=setInterval(()=>{
        const key=stage.getAttribute('class')+'|'+r.classList.contains('show');
        if(key!==last){ out.push({t:Math.round(performance.now()-t0), cls:stage.getAttribute('class'), show:r.classList.contains('show')}); last=key; }
        if(performance.now()-t0>2900){ clearInterval(iv); res(out); }
      }, 15);
      btn.click();
    })""")
    print('TIMELINE', json.dumps(log, ensure_ascii=False))
    b.close()
httpd.shutdown()
