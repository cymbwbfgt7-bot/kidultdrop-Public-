#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""로컬(127.0.0.1) 미리보기 스크린샷. 로컬 서버를 띄워 데스크톱·모바일 화면을 찍습니다."""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PORT = 8819
OUT = os.path.join(ROOT, "shots", "seo")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preview_env  # noqa: E402


def main():
    os.makedirs(OUT, exist_ok=True)
    httpd = preview_env.serve(PORT)
    base = f"http://127.0.0.1:{PORT}"

    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        d = b.new_context(viewport={"width": 1280, "height": 900}).new_page()
        for url, y, name in [("/spot/hongdae/", 0, "spot-hongdae-1280"),
                             ("/spot/hongdae/", 1150, "spot-table-1280"),
                             ("/deal/lego-42213/", 0, "deal-lego-42213-1280"),
                             ("/deal/lego-42213/", 700, "deal-table-1280"),
                             ("/spot/", 0, "spot-hub-1280"),
                             ("/deal/", 0, "deal-hub-1280")]:
            d.goto(base + url, wait_until="domcontentloaded")
            d.wait_for_timeout(300)
            d.evaluate(f"window.scrollTo(0,{y})")
            d.wait_for_timeout(200)
            d.screenshot(path=os.path.join(OUT, name + ".png"))
        m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True).new_page()
        for url, y, name in [("/spot/hongdae/", 0, "spot-hongdae-390"),
                             ("/spot/hongdae/", 1500, "spot-table-390"),
                             ("/deal/lego-42213/", 0, "deal-lego-42213-390"),
                             ("/deal/lego-42213/", 780, "deal-table-390"),
                             ("/spot/yongsan/", 0, "spot-yongsan-390")]:
            m.goto(base + url, wait_until="domcontentloaded")
            m.wait_for_timeout(300)
            m.evaluate(f"window.scrollTo(0,{y})")
            m.wait_for_timeout(200)
            m.screenshot(path=os.path.join(OUT, name + ".png"))
        b.close()
    httpd.shutdown()
    print("저장:", OUT)


if __name__ == "__main__":
    main()
