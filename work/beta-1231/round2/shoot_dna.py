#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""DNA 결과 카드/페이지 캡처 — r2-dna-result-card.png · r2-dna-result-page.png"""
import os
import functools
import threading
import http.server
import socketserver

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(ROOT, "work", "beta-1231", "round2")
PORT = 8845


class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass


httpd = Q(("127.0.0.1", PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
    pg = ctx.new_page()
    errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:400]))
    pg.on("console", lambda m: errs.append((m.type, m.text[:200])) if m.type=="error" else None)
    pg.goto(f"http://127.0.0.1:{PORT}/tools/dna-test/", wait_until="domcontentloaded")
    pg.wait_for_timeout(1500)
    pg.evaluate("try{localStorage.clear()}catch(e){}")
    pg.reload(wait_until="domcontentloaded")
    pg.wait_for_timeout(1500)
    pg.click("#dnaStart")
    pg.wait_for_timeout(400)
    for i in range(12):
        try:
            pg.click("#dnaBox .opts .opt:nth-child(1)")
        except Exception as e:
            print("opt fail", i, e)
            break
        pg.wait_for_timeout(180)
    pg.wait_for_timeout(2200)
    pg.evaluate("var r=document.getElementById('dnaResult'); window.scrollTo(0, r.getBoundingClientRect().top + window.scrollY - 70);")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(OUT, "r2-dna-result-page.png"))
    print("page shot ok")
    # 카드 PNG 자체 저장 (canvas.toDataURL → 파일)
    data = pg.evaluate("document.getElementById('dnaCard').toDataURL('image/png')")
    import base64
    with open(os.path.join(OUT, "r2-dna-result-card.png"), "wb") as f:
        f.write(base64.b64decode(data.split(",", 1)[1]))
    print("card png saved")
    print("ERRS", errs[-6:])
    print("chk", pg.evaluate("document.fonts.check('700 23px JetBrains Mono')"))
    print("nfaces", pg.evaluate("document.fonts.size"))
    b.close()
httpd.shutdown()
