#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""베타 실접속 전수 검증 — 사이트맵 180 URL + 4갈래 대표 화면 + 딥링크.

  1) 모든 URL 200 + SPA 폴백(index.html)이 아닌 실제 정적 페이지인지 canonical로 확인
  2) 390px: 가로 넘침 0 · 깨진 이미지 0 · 콘솔 에러 0, 대표 화면 스크린샷(beta-*.png)
  3) 딥링크: 동네 지도(?beta=map&zone), 중고 매물(?used&kw), 발매 일정(?cal)
"""
import os
import re
import sys
import time
import urllib.request
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "shots", "seo")
BASE = os.environ.get("KD_BASE", "https://beta.kidultdrop.pages.dev")
UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1"


import http.client

_CONN = {}


def get(url):
    """keep-alive 연결로 받습니다 — 180개 URL을 매번 TLS 핸드셰이크 없이 확인."""
    u = urlparse(url)
    key = u.netloc
    conn = _CONN.get(key)
    if conn is None:
        conn = http.client.HTTPSConnection(key, timeout=30)
        _CONN[key] = conn
    for attempt in range(2):
        try:
            conn.request("GET", u.path or "/", headers={"user-agent": UA, "cache-control": "no-cache",
                                                        "accept-encoding": "identity"})
            r = conn.getresponse()
            body = r.read()
            return r.status, body.decode("utf-8", "ignore")
        except Exception:  # noqa: BLE001
            try:
                conn.close()
            except Exception:  # noqa: BLE001
                pass
            conn = http.client.HTTPSConnection(key, timeout=30)
            _CONN[key] = conn
    raise RuntimeError("connection failed")


def main():
    os.makedirs(OUT, exist_ok=True)
    problems = []
    _, sm = get(BASE + "/sitemap.xml")
    # 사이트맵 loc는 본섭 주소(canonical)입니다. 실제 접속은 베타 호스트로 바꿔서 합니다.
    urls = [BASE + urlparse(u).path for u in re.findall(r"<loc>(.*?)</loc>", sm)]
    print(f"사이트맵 {len(urls)} URL")

    # 배포 직후에는 엣지 노드별로 옛 버전(SPA 폴백)이 잠깐 남습니다. 폴백이면 한 번 더 봅니다.
    mode = os.environ.get("KD_MODE", "all")
    for u in (urls if mode != "visual" else []):
        path = urlparse(u).path
        for attempt in range(2):
            try:
                code, html = get(u)
            except Exception as ex:  # noqa: BLE001
                code, html = 0, ""
                if attempt:
                    problems.append(f"[요청 실패] {path}: {ex}")
                time.sleep(1.0)
                continue
            can = re.search(r'<link rel="canonical" href="([^"]+)"', html)
            if code == 200 and can and can.group(1) == "https://kidultdrop.com" + path:
                break
            if attempt == 0:
                time.sleep(1.5)
        else:
            can = re.search(r'<link rel="canonical" href="([^"]+)"', html) if html else None
            if code != 200:
                problems.append(f"[HTTP {code}] {path}")
            else:
                problems.append(f"[폴백/캐노니컬 불일치] {path}: {len(html)}bytes {can.group(1) if can else '없음'}")
    print(f"URL 확인 완료 — 문제 {len(problems)}건")

    if mode == "urls":
        print(f"URL 확인 완료 — 문제 {len(problems)}건")
        for x in problems[:40]:
            print(" -", x)
        return 1 if problems else 0

    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                            device_scale_factor=2, user_agent=UA)
        page = ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))

        reps = [("/used/lego-76345/", "beta-used-lego-76345-390"),
                ("/used/", "beta-used-hub-390"),
                ("/cal/2026-12/", "beta-cal-2026-12-390"),
                ("/cal/lego/", "beta-cal-lego-390"),
                ("/cal/", "beta-cal-hub-390"),
                ("/theme/kuji/", "beta-theme-kuji-390"),
                ("/theme/lego-shipping/", "beta-theme-lego-shipping-390"),
                ("/theme/overseas/", "beta-theme-overseas-390"),
                ("/theme/", "beta-theme-hub-390"),
                ("/spot/pyeongtaek/", "beta-spot-pyeongtaek-390"),
                ("/spot/hongdae/", "beta-spot-hongdae-390"),
                ("/deal/lego-76345/", "beta-deal-lego-76345-390")]
        for path, name in reps:
            errs.clear()
            r = page.goto(BASE + path, wait_until="domcontentloaded", timeout=60000)
            page.wait_for_timeout(600)
            if not r or r.status != 200:
                problems.append(f"[대표 {r.status if r else 0}] {path}")
                continue
            info = page.evaluate("""() => ({
              sw: document.documentElement.scrollWidth, iw: window.innerWidth,
              imgs: Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0).length,
              imgsTotal: document.images.length,
              h1: document.querySelectorAll('h1').length,
              text: document.body.innerText.length,
              nav: Array.from(document.querySelectorAll('.tabrow a')).map(a => a.textContent.trim())
            })""")
            if info["sw"] > info["iw"] + 1:
                problems.append(f"[가로넘침] {path} sw={info['sw']} iw={info['iw']}")
            if info["imgs"]:
                problems.append(f"[깨진 이미지 {info['imgs']}/{info['imgsTotal']}] {path}")
            if info["h1"] != 1:
                problems.append(f"[h1 {info['h1']}] {path}")
            if info["text"] < 1500:
                problems.append(f"[본문 짧음 {info['text']}] {path}")
            if errs:
                problems.append(f"[페이지 에러] {path}: {errs[:2]}")
            page.screenshot(path=os.path.join(OUT, name + ".png"))
            print(f"  {path} → {info['text']}자, 이미지 {info['imgsTotal']}장, 넘침 {'있음' if info['sw'] > info['iw'] + 1 else '없음'}")

        # ── 딥링크 1: 동네 지도 ──────────────────────────────
        page.goto(BASE + "/spot/pyeongtaek/", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(500)
        cta = page.locator("a.btn.map").first
        href = cta.get_attribute("href")
        cta.click()
        try:
            page.wait_for_selector("html.map-mode", timeout=20000)
            page.wait_for_timeout(2500)
            got = page.evaluate("""() => ({map: document.documentElement.classList.contains('map-mode'),
              zone: new URLSearchParams(location.search).get('zone'),
              count: (document.getElementById('kdMapCount')||{}).textContent||'',
              cards: document.querySelectorAll('#kdMapList .kdm-card').length})""")
            print(f"  지도 딥링크 {href} → {got}")
            if got["zone"] != "평택":
                problems.append(f"[지도 딥링크 zone] {got}")
            if got["cards"] < 5:
                problems.append(f"[지도 카드 부족] {got}")
            page.screenshot(path=os.path.join(OUT, "beta-map-pyeongtaek-390.png"))
        except Exception as ex:  # noqa: BLE001
            problems.append(f"[지도 딥링크 실패] {href}: {ex}")

        # ── 딥링크 2: 중고 매물 ──────────────────────────────
        page.goto(BASE + "/used/lego-76345/", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(400)
        link = page.locator("ul.malls a.mall").nth(3)  # 최근 매물 첫 줄
        href = link.get_attribute("href")
        link.click()
        try:
            page.wait_for_function("() => document.documentElement.classList.contains('used-mode')", timeout=25000)
            page.wait_for_timeout(3500)
            got = page.evaluate("""() => ({used: document.documentElement.classList.contains('used-mode'),
              kw: new URLSearchParams(location.search).get('kw'),
              detail: !!document.querySelector('#usedList .used-row, .used-detail, #usedDetail')})""")
            print(f"  중고 딥링크 {href[:70]}… → {got}")
            if not got["used"]:
                problems.append(f"[중고 딥링크 used-mode] {got}")
            page.screenshot(path=os.path.join(OUT, "beta-used-deeplink-390.png"))
        except Exception as ex:  # noqa: BLE001
            problems.append(f"[중고 딥링크 실패] {href}: {ex}")

        # ── 딥링크 3: 발매 일정 ──────────────────────────────
        page.goto(BASE + "/cal/2026-12/", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(400)
        link = page.locator("ul.callist a.cg").nth(2)
        href = link.get_attribute("href")
        link.click()
        try:
            page.wait_for_function("() => document.documentElement.classList.contains('cal-mode') || !!document.querySelector('#kdCal.open')", timeout=25000)
            page.wait_for_timeout(2500)
            got = page.evaluate("""() => ({cal: document.documentElement.classList.contains('cal-mode') || !!document.querySelector('#kdCal.open'),
              sheet: !!document.querySelector('#kdCalSheet.open, .kdcs.open, #kdCalSheet')})""")
            print(f"  캘린더 딥링크 {href[:60]}… → {got}")
            page.screenshot(path=os.path.join(OUT, "beta-cal-deeplink-390.png"))
        except Exception as ex:  # noqa: BLE001
            problems.append(f"[캘린더 딥링크 실패] {href}: {ex}")

        b.close()

    print(f"\n대표 화면 검증 완료 — 문제 {len(problems)}건")
    for x in problems[:40]:
        print(" -", x)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
