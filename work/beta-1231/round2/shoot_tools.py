#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""새 도구 2종 캡처 — r2-pouch.png / r2-pouch-saved.png / r2-shelf.png / r2-shelf-saved.png"""
import os
import threading
import http.server
import socketserver

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(ROOT, "work", "beta-1231", "round2")
PORT = 8847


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
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2, accept_downloads=True)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    # PO UCH
    pg.goto(f"http://127.0.0.1:{PORT}/tools/pouch/", wait_until="load")
    pg.wait_for_timeout(2500)
    pg.screenshot(path=os.path.join(OUT, "r2-pouch.png"))
    # 파츠 하나 추가 + 선택 상태로 크기/회전 조작
    pg.click("#palette .pal-btn:nth-child(1)")
    pg.wait_for_timeout(300)
    pg.click('#bar button[data-act="big"]')
    pg.click('#bar button[data-act="right"]')
    pg.wait_for_timeout(300)
    with pg.expect_download() as dl:
        pg.click("#pSave")
    dl.value.save_as(os.path.join(OUT, "r2-pouch-saved.png"))
    print("pouch saved")
    # SHELF
    pg.goto(f"http://127.0.0.1:{PORT}/tools/shelf/", wait_until="load")
    pg.wait_for_timeout(2500)
    pg.screenshot(path=os.path.join(OUT, "r2-shelf.png"))
    # 직접 입력 아이템 추가 + 프레임 변경
    pg.fill("#cName", "다스 레반")
    pg.fill("#cW", "6"); pg.fill("#cH", "8"); pg.fill("#cD", "6")
    pg.click("#cAdd")
    pg.wait_for_timeout(300)
    with pg.expect_download() as dl:
        pg.click("#sSave")
    dl.value.save_as(os.path.join(OUT, "r2-shelf-saved.png"))
    print("shelf saved")
    print("ERRS", errs[-5:])
    b.close()
httpd.shutdown()
