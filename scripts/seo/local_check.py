#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""로컬 서버(127.0.0.1)로 새 SEO 페이지를 전수 확인합니다.

  · 모든 URL HTTP 200
  · 페이지 내부 링크(전수) 200
  · 390px 모바일에서 가로 넘침 0건
  · 콘솔 에러·깨진 이미지 0건
  · 대표 페이지 스크린샷 저장
"""
import os
import re
import sys
import threading
import http.server
import socketserver
import functools
import json

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SHOTS = os.path.join(ROOT, "shots", "seo")
PORT = 8817
BASE = f"http://127.0.0.1:{PORT}"
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preview_env  # noqa: E402


def main():
    os.makedirs(SHOTS, exist_ok=True)
    preview_env.prepare()
    httpd = preview_env.serve(PORT)
    from playwright.sync_api import sync_playwright

    manifest = json.load(open(os.path.join(ROOT, "seo_preview/manifest.json"), encoding="utf-8"))
    from urllib.parse import urlparse
    sm = open(os.path.join(ROOT, "seo_preview/sitemap.xml"), encoding="utf-8").read()
    urls = [urlparse(u).path for u in re.findall(r"<loc>(.*?)</loc>", sm)]
    urls.append("/")  # 앱 본체는 마지막에(로컬 정적 서버에는 API가 없음)

    problems = []
    links = set()
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1")
        page = ctx.new_page()
        console_errors = []
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda err: console_errors.append(str(err)))

        for u in urls:
            console_errors.clear()
            r = page.goto(BASE + u, wait_until="domcontentloaded", timeout=20000)
            code = r.status if r else 0
            if code != 200:
                problems.append(f"[HTTP {code}] {u}")
                continue
            # 가로 넘침
            ow = page.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth, body: document.body.scrollWidth})")
            if ow["sw"] > ow["iw"] + 1 or ow["body"] > ow["iw"] + 1:
                problems.append(f"[가로넘침] {u} scrollWidth={ow['sw']} innerWidth={ow['iw']} body={ow['body']}")
            # 이미지
            bad_img = page.evaluate("() => Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0).map(i => i.src)")
            if bad_img:
                problems.append(f"[깨진 이미지] {u}: {bad_img[:3]}")
            # 필수 요소
            info = page.evaluate("""() => ({
                h1: document.querySelectorAll('h1').length,
                rows: document.querySelectorAll('tbody tr').length,
                links: Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href')),
                text: document.body.innerText.length,
                overflow: Array.from(document.querySelectorAll('*')).filter(el => el.scrollWidth > el.clientWidth + 2 && !['auto','scroll'].includes(getComputedStyle(el).overflowX)).length
            })""")
            if u == "/":
                # 앱 본체는 로컬 정적 서버에 API가 없어 콘솔 404가 정상 → 새 페이지와 분리해 상태만 봅니다.
                continue
            if info["h1"] != 1:
                problems.append(f"[h1 {info['h1']}개] {u}")
            if info["text"] < 1500:
                problems.append(f"[본문 짧음 {info['text']}] {u}")
            if info["overflow"] > 0:
                problems.append(f"[요소 넘침 {info['overflow']}개] {u}")
            if console_errors:
                problems.append(f"[콘솔에러] {u}: {console_errors[:2]}")
            for h in info["links"]:
                if h and h.startswith("/") and not h.startswith("//"):
                    links.add(h.split("#")[0])

        # 스크린샷 (모바일)
        shots = []
        for u, name in [("/spot/hongdae/", "spot-hongdae-390"), ("/deal/lego-42213/", "deal-lego-42213-390"),
                        ("/spot/", "spot-hub-390"), ("/deal/", "deal-hub-390"),
                        ("/used/lego-76345/", "used-lego-76345-390"), ("/used/", "used-hub-390"),
                        ("/cal/2026-12/", "cal-2026-12-390"), ("/cal/lego/", "cal-lego-390"),
                        ("/theme/kuji/", "theme-kuji-390"), ("/theme/lego-shipping/", "theme-lego-shipping-390"),
                        ("/theme/", "theme-hub-390"), ("/spot/suwon/", "spot-suwon-390")]:
            page.goto(BASE + u, wait_until="domcontentloaded")
            page.wait_for_timeout(350)
            fp = os.path.join(SHOTS, name + ".png")
            page.screenshot(path=fp, full_page=False)
            shots.append(fp)
        # 데스크톱
        dctx = b.new_context(viewport={"width": 1280, "height": 900})
        dp = dctx.new_page()
        for u, name in [("/spot/hongdae/", "spot-hongdae-1280"), ("/deal/lego-42213/", "deal-lego-42213-1280")]:
            dp.goto(BASE + u, wait_until="domcontentloaded")
            dp.wait_for_timeout(350)
            fp = os.path.join(SHOTS, name + ".png")
            dp.screenshot(path=fp, full_page=False)
            shots.append(fp)
        # 전체 페이지(모바일) 1장 — 표가 길게 이어지는지 확인
        page.goto(BASE + "/spot/yongsan/", wait_until="domcontentloaded")
        page.wait_for_timeout(300)
        fp = os.path.join(SHOTS, "spot-yongsan-390-full.png")
        page.screenshot(path=fp, full_page=True)
        shots.append(fp)
        b.close()

    # 내부 링크 전수 확인
    import urllib.request
    for h in sorted(links):
        u = BASE + h
        try:
            req = urllib.request.Request(u, method="GET")
            with urllib.request.urlopen(req, timeout=15) as r:
                if r.status != 200:
                    problems.append(f"[링크 {r.status}] {h}")
        except Exception as ex:  # noqa: BLE001
            problems.append(f"[링크 실패] {h}: {ex}")

    httpd.shutdown()
    print(f"확인 URL {len(urls)}개, 내부 링크 {len(links)}개, 스크린샷 {len(shots)}장")
    for s in shots:
        print("  shot:", os.path.relpath(s, ROOT))
    if problems:
        print(f"\n문제 {len(problems)}건:")
        for x in problems[:50]:
            print(" -", x)
        return 1
    print("문제 0건")
    return 0


if __name__ == "__main__":
    sys.exit(main())
