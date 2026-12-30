#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""정적 /cal/ 월 페이지 스티커 배지 캡처 — r2-cal-static.png"""
import os
import threading
import http.server
import socketserver

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(ROOT, "work", "beta-1231", "round2")
PORT = 8849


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
    pg.goto(f"http://127.0.0.1:{PORT}/cal/2027-01/", wait_until="load")
    pg.wait_for_timeout(1200)
    pg.evaluate("var el=document.querySelector('.cd-stk'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 420);")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(OUT, "r2-cal-static.png"))
    print("saved r2-cal-static.png")
    b.close()
httpd.shutdown()
