#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""390px 모바일 검수 캡처 (2026-12-23 애드센스 2차 보강).

  shots/adsense-1223/{name}.png
  가로 스크롤·깨진 이미지·이미지 비율을 함께 검사합니다.
"""
import functools
import http.server
import json
import os
import socketserver
import threading

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "shots", "adsense-1223")
PORT = 8841

PAGES = [
    ("/changelog/", "changelog-390", False),
    ("/changelog/", "changelog-full-390", True),
    ("/about/", "about-390", False),
    ("/about/", "about-full-390", True),
    ("/guide/figure-storage-yellowing/", "guide-figure-storage-390", False),
    ("/guide/figure-storage-yellowing/", "guide-figure-storage-full-390", True),
    ("/guide/avengers-doomsday-lego/", "guide-avengers-390", False),
    ("/guide/avengers-doomsday-lego/", "guide-avengers-full-390", True),
    ("/guide/", "guide-hub-390", False),
]


class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    os.makedirs(OUT, exist_ok=True)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)

    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    httpd = Q(("127.0.0.1", PORT), functools.partial(H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{PORT}"

    from playwright.sync_api import sync_playwright
    report = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, device_scale_factor=2,
                            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1")
        pg = ctx.new_page()
        for url, name, full in PAGES:
            pg.goto(base + url, wait_until="load", timeout=30000)
            pg.evaluate("Array.from(document.images).forEach(i => { i.loading = 'eager'; if (!i.complete) { i.src = i.src; } })")
            try:
                pg.wait_for_function("Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)", timeout=15000)
            except Exception:
                pass
            pg.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            pg.wait_for_timeout(500)
            pg.evaluate("window.scrollTo(0, 0)")
            pg.wait_for_timeout(200)
            info = pg.evaluate("""() => {
                const de = document.documentElement;
                const imgs = Array.from(document.images).map(i => ({
                    src: i.currentSrc || i.src, nw: i.naturalWidth, nh: i.naturalHeight,
                    w: Math.round(i.getBoundingClientRect().width), h: Math.round(i.getBoundingClientRect().height)
                }));
                return {scrollW: de.scrollWidth, innerW: window.innerWidth,
                        bodyW: document.body.scrollWidth, imgs};
            }""")
            broken = [i["src"] for i in info["imgs"] if i["nw"] == 0]
            ratios = [round(i["nw"] / i["nh"], 3) if i["nh"] else None for i in info["imgs"]]
            shown = [round(i["w"] / i["h"], 3) if i["h"] else None for i in info["imgs"]]
            report.append({"url": url, "shot": name, "scrollW": info["scrollW"], "innerW": info["innerW"],
                           "overflow": info["scrollW"] > info["innerW"], "broken": broken,
                           "img_ratios": ratios, "shown_ratios": shown, "n_imgs": len(info["imgs"])})
            pg.screenshot(path=os.path.join(OUT, name + ".png"), full_page=full)
        b.close()
    httpd.shutdown()
    print(json.dumps(report, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
