#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""성지 페이지 → 키덜트드롭 지도 딥링크 로컬 검증.

  · /spot/hongdae/ 의 검정 CTA 클릭 → 앱 지도 탭이 열리고
  · 구역 필터가 '홍대·연남·합정'으로 잡혀 그 동네 매장만 남는지 확인
  · 390px 스크린샷(spot-hongdae-maplink-390.png, deeplink-hongdae-map-390.png)
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "shots", "seo")
BASE = os.environ.get("KD_BASE", "http://127.0.0.1:8811")
SHOT_LANDING = os.environ.get("KD_SHOT_LANDING", "spot-hongdae-maplink-390")
SHOT_MAP = os.environ.get("KD_SHOT_MAP", "deeplink-hongdae-map-390")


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
        bad = []
        page.on("response", lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None)

        page.goto(BASE + "/spot/hongdae/", wait_until="domcontentloaded", timeout=45000)
        page.wait_for_timeout(900)
        cta = page.locator("a.btn.map").first
        box = cta.bounding_box()
        label = cta.inner_text().strip()
        href = cta.get_attribute("href")
        print(f"  CTA '{label}' href={href} box={box}")
        if not box or box["y"] > 844:
            problems.append("CTA가 첫 화면 밖에 있음")
        page.screenshot(path=os.path.join(OUT, SHOT_LANDING + ".png"))

        cta.click()
        page.wait_for_selector("html.map-mode", timeout=20000)
        page.wait_for_timeout(3500)
        info = page.evaluate("""() => {
          const chips = Array.from(document.querySelectorAll('#kdMapZones .kdmap-f'))
            .map(b => (b.classList.contains('on') ? '*' : '') + b.textContent.trim());
          const regions = Array.from(document.querySelectorAll('#kdMapRegions .kdmap-f'))
            .map(b => (b.classList.contains('on') ? '*' : '') + b.textContent.trim());
          const canvas = document.querySelector('#kdMapCanvas canvas');
          return {
            url: location.search,
            mapMode: document.documentElement.classList.contains('map-mode'),
            zones: chips, regions: regions,
            count: (document.getElementById('kdMapCount') || {}).textContent || '',
            cards: Array.from(document.querySelectorAll('#kdMapList .kdm-card:not(.kdm-ad)'))
              .slice(0, 3).map(c => (c.querySelector('.kdm-tags') || {}).textContent || ''),
            listTotal: document.querySelectorAll('#kdMapList .kdm-card:not(.kdm-ad)').length,
            pinSource: (() => { try { return window.kdMapDebug ? 1 : 0; } catch (e) { return 0; } })(),
            canvas: !!canvas,
            fallback: !!document.querySelector('.kdmap-fallback')
          };
        }""")
        for k, v in info.items():
            print(f"  {k}: {v}")
        if not info["mapMode"]:
            problems.append("지도 탭이 열리지 않음")
        if not any(z.startswith("*홍대") for z in info["zones"]):
            problems.append(f"구역 필터가 홍대·연남·합정으로 선택되지 않음: {info['zones']}")
        if not info["count"].strip().isdigit():
            problems.append(f"지도 매장 수 표시 이상: {info['count']!r}")
        if info["cards"] and not all("홍대" in c for c in info["cards"]):
            problems.append(f"다른 구역 매장이 목록에 섞임: {info['cards']}")
        if errs:
            problems.append(f"콘솔 에러: {errs[:2]}")
        print("  4xx:", bad[:4])
        page.screenshot(path=os.path.join(OUT, SHOT_MAP + ".png"))
        b.close()

    print()
    if problems:
        print(f"문제 {len(problems)}건:")
        for x in problems:
            print(" -", x)
        return 1
    print("문제 0건: 버튼 클릭 → 지도 탭 + 홍대 구역 필터 확인")
    return 0


if __name__ == "__main__":
    sys.exit(main())
