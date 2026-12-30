#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""DNA 카드 16유형 전수 렌더 점검 — 각 유형 카드를 만들어 4×4 판으로 모읍니다 (검수용)."""
import os
import base64
import random
import threading
import http.server
import socketserver

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(ROOT, "work", "beta-1231", "round2")
TMP = os.path.join(OUT, "_dna16")
os.makedirs(TMP, exist_ok=True)
PORT = 8851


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
seen = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://127.0.0.1:{PORT}/tools/dna-test/", wait_until="domcontentloaded")
    pg.wait_for_timeout(1200)
    for seed in range(40):
        if len(seen) >= 16:
            break
        pg.goto(f"http://127.0.0.1:{PORT}/tools/dna-test/", wait_until="domcontentloaded")
        pg.evaluate("try{localStorage.clear()}catch(e){}")
        pg.wait_for_timeout(500)
        pg.click("#dnaStart")
        pg.wait_for_timeout(120)
        rng = random.Random(seed * 7919 + 13)
        for q in range(12):
            n = pg.locator("#dnaBox .opts .opt").count()
            idx = rng.randrange(n)
            pg.locator("#dnaBox .opts .opt").nth(idx).click()
            pg.wait_for_timeout(170)
        pg.wait_for_timeout(2300)
        code = pg.evaluate("document.getElementById('dnaCode').textContent.replace(/\\s+/g,'').trim()")
        if code and code not in seen:
            data = pg.evaluate("document.getElementById('dnaCard').toDataURL('image/png')")
            with open(os.path.join(TMP, code + ".png"), "wb") as f:
                f.write(base64.b64decode(data.split(",", 1)[1]))
            seen[code] = True
            print("captured", code, flush=True)
    print("total types:", len(seen), sorted(seen.keys()))
    print("ERRS", errs[-5:])
    b.close()
httpd.shutdown()

try:
    from PIL import Image
    codes = sorted(seen.keys())
    if codes:
        tw, th = 270, 337
        sheet = Image.new("RGB", (tw * 4, th * 4), "white")
        for i, c in enumerate(codes[:16]):
            im = Image.open(os.path.join(TMP, c + ".png")).resize((tw, th))
            sheet.paste(im, ((i % 4) * tw, (i // 4) * th))
        sheet.save(os.path.join(OUT, "_dna16_sheet.png"))
        print("sheet saved")
except Exception as e:
    print("sheet fail", e)
