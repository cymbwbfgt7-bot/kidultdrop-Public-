import os, threading, http.server, socketserver, json, time
ROOT = os.path.abspath('.')
PORT = 8873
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
    ctx = b.new_context(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True, device_scale_factor=2)
    pg = ctx.new_page()
    pg.goto(f"http://127.0.0.1:{PORT}/", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(5000)
    # open capsule sheet
    pg.evaluate("()=>window.openCapsuleSheet && window.openCapsuleSheet()")
    pg.wait_for_timeout(600)
    print('sheet open?', pg.evaluate("()=>document.getElementById('capSheet').className"))
    print('saved?', pg.evaluate("()=>localStorage.getItem('kd_capsule_'+new Date().toLocaleDateString('sv-SE').replace(/-/g,''))"))
    # clear saved so button enabled
    pg.evaluate("()=>{ try{ localStorage.removeItem('kd_capsule_'+new Date().toLocaleDateString('sv-SE').replace(/-/g,'')); }catch(e){} }")
    pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(4000)
    pg.evaluate("()=>window.openCapsuleSheet && window.openCapsuleSheet()")
    pg.wait_for_timeout(500)
    st = lambda: pg.evaluate("""()=>{const s=document.getElementById('kdCapStage'), r=document.getElementById('kdCapResult'); const cs=s?getComputedStyle(s):null;
      return {cls:s?s.className.baseVal!==undefined?s.className.baseVal:s.className:'', res:r?r.className:'', disp:r?getComputedStyle(r).display:'', anim:r?getComputedStyle(r).animationName:'', dial: (document.getElementById('capDial')?getComputedStyle(document.getElementById('capDial')).animationName+' '+getComputedStyle(document.getElementById('capDial')).animationDuration:''), btn: document.getElementById('kdCapBtn').textContent};}""")
    print('before click', st())
    pg.click("#kdCapBtn")
    prev = 0
    for t in [100, 400, 800, 1000, 1200, 1500, 1650, 1750, 1900, 2000, 2100, 2300]:
        pg.wait_for_timeout(t - prev)
        prev = t
        print(t, st())
    b.close()
httpd.shutdown()
