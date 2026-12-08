#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""베타 실접속 검증 — 성지 페이지 지도 딥링크 + 최저가 페이지 3가지 수정.

  1) /spot/hongdae/ 검정 CTA 클릭 → 앱 지도 탭 + '홍대·연남·합정' 필터
  2) /deal/lego-76345/ 상품 사진 표시 + 브레드크럼 온전 + '실시간 최저가 보기' → 낮은가격순·그 상품 상세
  3) /deal/ 허브 42종 사진 100% + 1열 정렬(빈칸 없음)
스크린샷: shots/seo/beta-*.png
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "shots", "seo")
BASE = os.environ.get("KD_BASE", "https://beta.kidultdrop.pages.dev")


def shoot(page, name):
    page.screenshot(path=os.path.join(OUT, name + ".png"))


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
        page.on("pageerror", lambda e: errs.append(str(e)))

        # ── 1) 성지 페이지 → 지도 딥링크 ──────────────────────────────
        page.goto(BASE + "/spot/hongdae/", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(1200)
        cta = page.locator("a.btn.map").first
        box = cta.bounding_box()
        print(f"[spot] CTA '{cta.inner_text().strip()}' y={box['y']:.0f} href={cta.get_attribute('href')}")
        shoot(page, "beta-spot-hongdae-maplink-390")
        if not box or box["y"] > 700:
            problems.append(f"성지 CTA가 첫 화면 아래({box['y'] if box else '없음'})")

        cta.click()
        page.wait_for_selector("html.map-mode", timeout=30000)
        page.wait_for_timeout(4000)
        info = page.evaluate("""() => {
          const on = s => Array.from(document.querySelectorAll(s)).filter(b => b.classList.contains('on')).map(b => b.textContent.trim());
          return {mapMode: document.documentElement.classList.contains('map-mode'),
                  zones: on('#kdMapZones .kdmap-f'), regions: on('#kdMapRegions .kdmap-f'),
                  count: (document.getElementById('kdMapCount') || {}).textContent,
                  firstCards: Array.from(document.querySelectorAll('#kdMapList .kdm-card:not(.kdm-ad)')).slice(0,2)
                     .map(c => (c.querySelector('.kdm-tags') || {}).textContent || ''),
                  canvas: !!document.querySelector('#kdMapCanvas canvas'),
                  fallback: !!document.querySelector('.kdmap-fallback')};
        }""")
        print(f"[map] {info}")
        if not info["mapMode"]:
            problems.append("지도 탭이 열리지 않음")
        if not any("홍대" in z for z in info["zones"]):
            problems.append(f"홍대 구역 필터 선택 안 됨: {info['zones']}")
        if info["fallback"] or not info["canvas"]:
            problems.append("지도 캔버스가 그려지지 않음(폴백)")
        if info["firstCards"] and not all("홍대" in c for c in info["firstCards"]):
            problems.append(f"다른 동네 매장이 섞임: {info['firstCards']}")
        shoot(page, "beta-maplink-hongdae-map-390")

        # ── 2) 최저가 페이지(76345) 사진·브레드크럼·CTA ───────────────
        errs.clear()
        page.goto(BASE + "/deal/lego-76345/", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(1500)
        d = page.evaluate("""() => {
          const hero = document.querySelector('.phero img');
          const tb = document.querySelector('.topbar').getBoundingClientRect();
          const cr = document.querySelector('.crumb').getBoundingClientRect();
          const btn = document.querySelector('.pricebox a.btn');
          return {hero: hero ? {src: hero.currentSrc || hero.src, w: hero.naturalWidth} : null,
                  scrollY: window.scrollY,
                  topbarBottom: +tb.bottom.toFixed(1), crumbTop: +cr.top.toFixed(1),
                  crumbText: (document.querySelector('.crumb')||{}).innerText || '',
                  cta: btn ? btn.getAttribute('href') : ''};
        }""")
        print(f"[deal 76345] {d}")
        if not d["hero"] or not d["hero"]["w"]:
            problems.append(f"76345 상품 사진이 없음: {d['hero']}")
        if d["crumbTop"] < d["topbarBottom"] - 1:
            problems.append(f"브레드크럼이 헤더에 가림: crumb {d['crumbTop']} < topbar {d['topbarBottom']}")
        if "sort=low" not in d["cta"] or "sku=" not in d["cta"]:
            problems.append(f"최저가 CTA 링크에 정렬/상품 파라미터 없음: {d['cta']}")
        shoot(page, "beta-deal-lego-76345-390")

        # CTA 클릭 → 앱: 낮은가격순 + 그 상품 상세
        page.locator(".pricebox a.btn").click()
        page.wait_for_timeout(6000)
        # 첫 방문 안내(온보딩) 시트가 상세를 덮으면 닫고 봅니다 — 앱의 기존 첫 방문 동작입니다.
        try:
            if page.locator("[data-kdw-close]").first.is_visible():
                page.locator("[data-kdw-close]").first.click()
                page.wait_for_timeout(1200)
        except Exception:
            pass
        page.wait_for_timeout(2500)
        live = page.evaluate("""() => {
          const pills = Array.from(document.querySelectorAll('#sortPills .sort-pill')).filter(b=>b.classList.contains('active')).map(b=>b.textContent.trim());
          const modal = document.getElementById('detailModal');
          const txt = modal && modal.classList.contains('open') ? modal.innerText.slice(0, 400) : '';
          const prices = Array.from(document.querySelectorAll('#list .card .now-price, #list .now-price')).slice(0,3).map(e=>e.textContent.trim());
          return {url: decodeURIComponent(location.search), sortPills: pills, modalOpen: !!(modal && modal.classList.contains('open')),
                  modalText: txt.replace(/\\n+/g,' | ').slice(0,260), prices};
        }""")
        print(f"[live] {live}")
        if "낮은가격" not in live["sortPills"]:
            problems.append(f"낮은가격순이 선택되지 않음: {live['sortPills']}")
        if not live["modalOpen"]:
            problems.append("상품 상세가 자동으로 열리지 않음")
        elif "59,580" not in live["modalText"]:
            problems.append(f"상세에 최저가 59,580원이 없음: {live['modalText'][:160]}")
        shoot(page, "beta-deal-76345-live-390")

        # ── 3) /deal/ 허브 사진 100% ────────────────────────────────
        page.goto(BASE + "/deal/", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(2500)
        page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        page.wait_for_timeout(2500)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(400)
        hub = page.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('.pgrid a'));
          const imgs = cards.map(c => { const i = c.querySelector('img'); return i ? (i.naturalWidth || 0) : 0; });
          const phs = document.querySelectorAll('.pgrid .ph').length;
          return {cards: cards.length, withImg: imgs.filter(w => w > 0).length, zero: imgs.filter(w => !w).length, ph: phs,
                  cols: getComputedStyle(document.querySelector('.pgrid')).gridTemplateColumns};
        }""")
        print(f"[deal hub] {hub}")
        if hub["withImg"] != hub["cards"] or hub["zero"] or hub["ph"]:
            problems.append(f"허브 사진 누락: {hub}")
        if len(hub["cols"].split()) != 1:
            problems.append(f"허브가 1열이 아님: {hub['cols']}")
        shoot(page, "beta-deal-hub-390")

        if errs:
            problems.append(f"페이지 JS 에러: {errs[:2]}")
        b.close()

    print()
    if problems:
        print(f"문제 {len(problems)}건:")
        for x in problems:
            print(" -", x)
        return 1
    print("문제 0건")
    return 0


if __name__ == "__main__":
    sys.exit(main())
