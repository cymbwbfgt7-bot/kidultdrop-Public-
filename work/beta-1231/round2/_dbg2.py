import sys, os, functools, threading, http.server, socketserver
ROOT = '/workspace/work/brickdrop'


class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass


httpd = Q(("127.0.0.1", 8851), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.goto("http://127.0.0.1:8851/tools/dna-test/", wait_until="domcontentloaded")
    pg.wait_for_timeout(3000)
    print("fontscheck", pg.evaluate("document.fonts.check(\"700 23px JetBrains Mono\")"))
    print("dotfonts", pg.evaluate("document.fonts.size"))
    print("families", pg.evaluate("JSON.stringify(Array.from(document.fonts).map(f=>f.family+':'+f.status).slice(0,12))"))
    print("CALLEN", pg.evaluate("typeof KD_CAL_DATA!=='undefined' ? KD_CAL_DATA.length : -1"))
    print("today", pg.evaluate("kdCalToday().toString()"))
    print("upc", pg.evaluate("KD_CAL_DATA.filter(function(it){return kdCalUpcoming(it, kdCalToday())}).length"))
    print("cat", pg.evaluate("window.__kdCalCat"))
    print("sample", pg.evaluate("JSON.stringify(KD_CAL_DATA[0]).slice(0,160)"))
    print("sig", pg.evaluate("window.__kdCalSig"), pg.evaluate("window.__kdCalTotalCards"))
    print("children", pg.evaluate("document.getElementById('kdCalList').children.length"))
    print("errs", errs[:5])
    b.close()
httpd.shutdown()
