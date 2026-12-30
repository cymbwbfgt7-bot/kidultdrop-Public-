# -*- coding: utf-8 -*-
import os, threading, http.server, socketserver, json
ROOT = os.path.abspath('.')
PORT = 8877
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
    pg = ctx.new_page()
    errs=[]
    pg.on('console', lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)[:200]))
    pg.goto(f"http://127.0.0.1:{PORT}/", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(4500)
    # 깨끗한 상태(오늘 캡슐 미개봉)로 만들고 시트 열기
    pg.evaluate("()=>{ try{ localStorage.removeItem('kd_capsule_'+new Date().toLocaleDateString('sv-SE').replace(/-/g,'')); }catch(e){} }")
    pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(4500)
    pg.evaluate("()=>window.openCapsuleSheet && window.openCapsuleSheet()")
    pg.wait_for_timeout(700)
    st = lambda: pg.evaluate("""()=>{
      const q=(s)=>document.querySelector(s);
      const an=(s)=>{const e=q(s); if(!e) return null; const c=getComputedStyle(e); return c.animationName+' '+c.animationDuration+' '+c.animationDelay;};
      const s=q('#kdCapStage'), r=q('#kdCapResult');
      return { cls: s ? s.getAttribute('class') : '', resShow: r ? r.classList.contains('show') : null, resAnim: an('#kdCapResult'),
        dial: an('#capDial'), mono: !!q('.cap-out'), out: an('.cap-out'), door: an('.cap-door'),
        top: an('.cap-top'), bot: an('.cap-bot'), spark1: an('.cap-spark > *:nth-child(1)'), sparkN: document.querySelectorAll('.cap-spark > *').length,
        btn: q('#kdCapBtn').textContent, snd: q('#kdCapSound') ? q('#kdCapSound').textContent : null };
    }""")
    print('BEFORE', st())
    pg.screenshot(path=os.path.join(OUT, 'r4-cap-idle.png'))
    pg.click('#kdCapBtn')
    sched = [(250,'s1'), (600,'s1b'), (1000,'s1c'), (1150,'s2a'), (1380,'s2b'), (1650,'s2c'), (1810,'s3a'), (1950,'s3b'), (2130,'s3c'), (2230,'s4a'), (2520,'s4b')]
    prev = 0
    for t, nm in sched:
        pg.wait_for_timeout(max(0, t - prev)); prev = t
        d = st()
        print(t, nm, json.dumps(d, ensure_ascii=False))
        if nm in ('s1b','s2b','s3b','s4b'):
            pg.screenshot(path=os.path.join(OUT, 'r4-cap-' + nm + '.png'))
    print('errs', errs[:5])
    b.close()
httpd.shutdown()
