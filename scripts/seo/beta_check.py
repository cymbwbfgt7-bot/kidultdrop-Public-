#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""베타 프리뷰(beta.kidultdrop.pages.dev) 실접속 검수 + 390px 스크린샷.

  · 주요 URL HTTP 200
  · 390px 가로 넘침 0
  · 깨진 이미지 0 / 콘솔 에러 0
  · 스크린샷 shots/seo/beta-*.png
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "shots", "seo")
BASE = "https://beta.kidultdrop.pages.dev"
URLS = ["/spot/hongdae/", "/deal/lego-42213/", "/spot/", "/deal/", "/sitemap.xml",
        "/spot/gangnam/", "/spot/seomyeon/", "/deal/lego-10316/", "/deal/logitech-g304/"]
SHOTS = [("/spot/hongdae/", "beta-spot-hongdae-390"), ("/deal/lego-42213/", "beta-deal-lego-42213-390"),
         ("/spot/", "beta-spot-hub-390"), ("/deal/", "beta-deal-hub-390")]


def main():
    os.makedirs(OUT, exist_ok=True)
    from playwright.sync_api import sync_playwright
    problems = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                            device_scale_factor=2,
                            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1")
        page = ctx.new_page()
        errs = []
        page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errs.append(str(e)))
        bad_req = []
        page.on("response", lambda r: bad_req.append((r.status, r.url)) if r.status >= 400 else None)

        for u in URLS:
            errs.clear()
            bad_req.clear()
            r = page.goto(BASE + u, wait_until="domcontentloaded", timeout=45000)
            code = r.status if r else 0
            page.wait_for_timeout(1200)
            if code != 200:
                problems.append(f"[HTTP {code}] {u}")
                continue
            if u.endswith("sitemap.xml"):
                continue
            m = page.evaluate("""() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth,
                imgs: Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0).map(i => i.src),
                nimg: document.images.length, txt: document.body.innerText.length})""")
            if m["sw"] > m["iw"] + 1:
                problems.append(f"[가로넘침] {u} {m['sw']}>{m['iw']}")
            if m["imgs"]:
                problems.append(f"[깨진이미지 {len(m['imgs'])}] {u}: {m['imgs'][:2]}")
            if errs:
                problems.append(f"[콘솔에러] {u}: {errs[:2]}")
            if bad_req:
                problems.append(f"[4xx 리소스] {u}: {bad_req[:2]}")
            print(f"  {u}  {code}  이미지 {m['nimg']}장/깨짐 {len(m['imgs'])}  본문 {m['txt']}자")

        for u, name in SHOTS:
            page.goto(BASE + u, wait_until="domcontentloaded", timeout=45000)
            page.wait_for_timeout(1200)
            page.screenshot(path=os.path.join(OUT, name + ".png"))
        b.close()

    print(f"\n확인 URL {len(URLS)}개, 스크린샷 {len(SHOTS)}장")
    if problems:
        print(f"문제 {len(problems)}건:")
        for x in problems:
            print(" -", x)
        return 1
    print("문제 0건")
    return 0


if __name__ == "__main__":
    sys.exit(main())
