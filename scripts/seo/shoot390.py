#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""390px(아이폰) 스크린샷 — 주요 화면을 새로 찍습니다.

  shots/seo/spot-hongdae-390.png      동네별 성지
  shots/seo/deal-lego-42213-390.png   인기제품 최저가
  shots/seo/spot-hub-390.png          동네 허브
  shots/seo/deal-hub-390.png          제품 허브
  shots/seo/*-full-390.png            전체 페이지(세로로 긴) 2장
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "shots", "seo")
PORT = 8820
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preview_env  # noqa: E402


def main():
    os.makedirs(OUT, exist_ok=True)
    httpd = preview_env.serve(PORT)
    base = f"http://127.0.0.1:{PORT}"
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, device_scale_factor=2,
                            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1")
        pg = ctx.new_page()
        shots = []
        for url, name, full in [("/spot/hongdae/", "spot-hongdae-390", False),
                                ("/deal/lego-42213/", "deal-lego-42213-390", False),
                                ("/spot/", "spot-hub-390", False),
                                ("/deal/", "deal-hub-390", False),
                                ("/spot/hongdae/", "full-spot-hongdae-390", True),
                                ("/deal/lego-42213/", "full-deal-lego-390", True)]:
            pg.goto(base + url, wait_until="domcontentloaded", timeout=30000)
            pg.wait_for_timeout(900)
            fp = os.path.join(OUT, name + ".png")
            pg.screenshot(path=fp, full_page=full)
            shots.append(fp)
        b.close()
    httpd.shutdown()
    for s in shots:
        print("shot:", os.path.relpath(s, ROOT))


if __name__ == "__main__":
    main()
