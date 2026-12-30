import os, threading, http.server, socketserver
ROOT = '/workspace/work/brickdrop'


class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass


httpd = Q(("127.0.0.1", 8853), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    pg = ctx.new_page()
    reqs = []
    pg.on("request", lambda r: reqs.append(r.url[:110]) if ("fonts" in r.url or "gstatic" in r.url) else None)
    pg.on("requestfailed", lambda r: reqs.append("FAIL " + r.url[:110]))
    pg.goto("http://127.0.0.1:8853/tools/dna-test/", wait_until="domcontentloaded")
    pg.wait_for_timeout(3500)
    print("load", pg.evaluate("document.fonts.load('700 23px JetBrains Mono').then(function(f){return f.length})"))
    pg.wait_for_timeout(2500)
    print("fontscheck", pg.evaluate("document.fonts.check('700 23px JetBrains Mono')"))
    print("n fonts", pg.evaluate("document.fonts.size"))
    print("fams", pg.evaluate("Array.from(document.fonts).slice(0,10).map(function(f){return f.family+':'+f.status}).join(' | ')"))
    print("reqs", reqs[:8])
    print("fontset", pg.evaluate("(function(){var c=document.createElement('canvas').getContext('2d'); c.font=\"700 23px JetBrains Mono, ui-monospace, monospace\"; return c.font;})()"))
    print("check2", pg.evaluate("document.fonts.check('800 19px JetBrains Mono')"))
    print("measured", pg.evaluate("(function(){var c=document.createElement('canvas').getContext('2d'); c.font=\"700 23px Pretendard Variable, sans-serif\"; var a=c.measureText('GRAIL KEEPER').width; c.font=\"700 23px JetBrains Mono, monospace\"; var b=c.measureText('GRAIL KEEPER').width; return [a,b];})()"))
    b.close()
httpd.shutdown()
