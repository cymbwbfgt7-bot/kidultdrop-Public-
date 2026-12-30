#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""로컬 390px Playwright 캡처 (베타 2라운드) — r2-*.png"""
import os
import sys
import functools
import threading
import http.server
import socketserver

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(ROOT, "work", "beta-1231", "round2")
PORT = 8842


class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def serve(port):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)

    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=ROOT, **k)

        def log_message(self, *a):
            pass

    httpd = Q(("127.0.0.1", port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main(which=None):
    os.makedirs(OUT, exist_ok=True)
    httpd = serve(PORT)
    from playwright.sync_api import sync_playwright
    base = f"http://127.0.0.1:{PORT}"
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, device_scale_factor=2,
                            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1")
        pg = ctx.new_page()

        def shot(name, full=False):
            fp = os.path.join(OUT, name + ".png")
            pg.screenshot(path=fp, full_page=full)
            out.append(fp)
            print("shot:", name)

        def go(url, wait=3200):
            pg.goto(base + url, wait_until="domcontentloaded", timeout=30000)
            pg.wait_for_timeout(wait)

        want = (lambda n: True) if not which else (lambda n: n in which)

        # 01 여성 홈
        if want("r2-home-female"):
            go("/?mode=f")
            shot("r2-home-female")
            # 하단바만 크게
            el = pg.query_selector("#bottomNav")
            if el:
                el.screenshot(path=os.path.join(OUT, "r2-bottom-nav-5tabs.png"))
                out.append(os.path.join(OUT, "r2-bottom-nav-5tabs.png"))
                print("shot: r2-bottom-nav-5tabs")

        # 02 남성 홈
        if want("r2-home-male"):
            go("/?mode=m")
            shot("r2-home-male")

        # 03 중고 세그먼트
        if want("r2-used-segment"):
            go("/?mode=m")
            try:
                pg.click('#kdSeg .kd-seg-b[data-seg="used"]')
            except Exception as e:
                print("seg click fail", e)
            pg.wait_for_timeout(2500)
            shot("r2-used-segment")

        # 04 내 정보 모달 + 다크모드
        if want("r2-profile-darkmode"):
            go("/?mode=m")
            try:
                pg.click("#meHeadBtn")
            except Exception as e:
                print("me click fail", e)
            pg.wait_for_timeout(700)
            shot("r2-profile-darkmode")
            try:
                pg.click(".me-dark-btn")
            except Exception as e:
                print("dark click fail", e)
            pg.wait_for_timeout(900)
            shot("r2-profile-darkmode-on")
            try:
                pg.click("#meCloseBtn")
            except Exception:
                pass
            pg.wait_for_timeout(500)
            shot("r2-dark-home")

        # 05 캘린더 D-day 스티커 (홈 앱 내 캘린더 탭)
        if want("r2-cal-badges"):
            go("/?mode=m")
            try:
                pg.click('#bottomNav .nav-btn[data-nav="cal"]')
            except Exception as e:
                print("cal click fail", e)
            pg.wait_for_timeout(2600)
            shot("r2-cal-badges")

        # 06 오늘의 캡슐 (idle / spin / result)
        if want("r2-capsule-idle"):
            go("/?mode=m")
            pg.evaluate("try{localStorage.removeItem(Object.keys(localStorage).filter(k=>k.indexOf('kd_capsule_')===0)[0]||'kd_capsule_x')}catch(e){}")
            pg.reload(wait_until="domcontentloaded")
            pg.wait_for_timeout(3200)
            pg.evaluate("document.getElementById('kdCapsule').scrollIntoView({block:'center'})")
            pg.wait_for_timeout(500)
            shot("r2-capsule-idle")
            try:
                pg.click("#kdCapBtn")
            except Exception as e:
                print("capsule btn fail", e)
            pg.wait_for_timeout(420)
            shot("r2-capsule-spin")
            pg.wait_for_timeout(2600)
            pg.evaluate("document.getElementById('kdCapResult').scrollIntoView({block:'center'})")
            pg.wait_for_timeout(400)
            try:
                pg.evaluate("""var c=document.getElementById('kdCapsule'); var p=c.parentNode;
                  Array.prototype.forEach.call(p.children, function(el){ if(el!==c && el.tagName!=='SCRIPT' && el.tagName!=='STYLE') el.style.setProperty('display','none','important'); });
                  Array.prototype.forEach.call(document.querySelectorAll('#bottomNav,.kd-cap-toast'), function(el){ el.style.setProperty('display','none','important'); });
                  window.scrollTo(0,0);""")
                pg.wait_for_timeout(400)
                pg.locator("#kdCapsule").screenshot(path=os.path.join(OUT, "r2-capsule-result.png"))
                out.append(os.path.join(OUT, "r2-capsule-result.png")); print("shot: r2-capsule-result (isolated)")
            except Exception as e:
                print("capsule section shot fail", e); shot("r2-capsule-result")

        # 07 안내: 실사진 가이드 빵부스러기 확인(홈 › 홈 중복 0)
        if want("r2-guide-chiikawa"):
            go("/guide/chiikawa-plush-real-photos/", 1600)
            shot("r2-guide-chiikawa")

        # 08 가이드 바이라인(E-E-A-T)
        if want("r2-guide-byline"):
            go("/guide/lego-star-wars-2027/", 1600)
            shot("r2-guide-byline")

        b.close()
    httpd.shutdown()
    print("\n".join(out))


if __name__ == "__main__":
    main(sys.argv[1:] or None)
