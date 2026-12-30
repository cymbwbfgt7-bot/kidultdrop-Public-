import os, json, threading, http.server, socketserver
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT = os.path.join(ROOT, "work", "beta-1231", "round2")
PORT = 8863
class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
httpd = Q(("127.0.0.1", PORT), H); threading.Thread(target=httpd.serve_forever, daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1", service_workers="block")
    pg = ctx.new_page()
    pg.goto(f"http://127.0.0.1:{PORT}/tools/", wait_until="domcontentloaded"); pg.wait_for_timeout(2200)
    pg.screenshot(path=os.path.join(OUT, "r3-tools-bingo-hero.png"))
    print("tools hero", pg.evaluate("""()=>{const h=document.querySelector('.bingo-hero'); const r=h.getBoundingClientRect(); const cs=getComputedStyle(h); const t=document.querySelector('.bh-title').getBoundingClientRect(); const bb=document.querySelector('.bh-btn').getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),disp:cs.display, titleBottom:Math.round(t.bottom), btnTop:Math.round(bb.top), overflow: h.scrollWidth>h.clientWidth};}"""))
    pg.close()
    pg = ctx.new_page()
    pg.goto(f"http://127.0.0.1:{PORT}/?mode=f&tab=cal", wait_until="domcontentloaded"); pg.wait_for_timeout(6000)
    print("cal cards w/o thumb", pg.evaluate("""()=>{const cards=[...document.querySelectorAll('#kdCalList .kdc:not(.kdc-ad)')]; return {n:cards.length, noThumb: cards.filter(c=>!c.querySelector('.kdc-thumb')).length, ph: document.querySelectorAll('.kdc-thumb.ph').length, sample: (cards.find(c=>!c.querySelector('.kdc-thumb'))||{}).innerText?.slice(0,60)};}"""))
    pg.evaluate("()=>{const c=[...document.querySelectorAll('#kdCalList .kdc:not(.kdc-ad)')].find(c=>!c.querySelector('.kdc-thumb')); if(c) c.scrollIntoView({block:'center'});}"); pg.wait_for_timeout(600)
    pg.screenshot(path=os.path.join(OUT, "r3-cal-clean-2.png"))
    pg.close(); b.close()
httpd.shutdown()
