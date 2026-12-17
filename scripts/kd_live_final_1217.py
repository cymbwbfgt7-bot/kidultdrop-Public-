import asyncio, json, os
from playwright.async_api import async_playwright

BASE = "https://beta.kidultdrop.pages.dev"
OUT = "/workspace/work/kd-guide-beta/shots/live"
os.makedirs(OUT, exist_ok=True)

PATHS = ["/", "/guide/", "/guide/shipping-total-price/", "/guide/seoul-gacha-route/", "/guide/used-market-3-apps/",
         "/guide/lego-old-brick-check/", "/guide/gunpla-grade-guide/", "/guide/chiikawa-sanrio-fake-check/",
         "/guide/card-sleeve-toploader/", "/guide/preorder-calendar-tips/", "/guide/gacha-kuji-odds/",
         "/guide/price-data-method/", "/about/", "/privacy/", "/tools/", "/tools/calc/", "/tools/fake-check/",
         "/tools/route-builder/", "/tools/dna-test/", "/tools/hold-or-sell/", "/radar/"]


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(("pageerror", str(e))))
        pg.on("console", lambda m: errs.append(("console", m.text)) if m.type == "error" and "favicon" not in m.text else None)
        rows = []
        for path in PATHS:
            resp = await pg.goto(BASE + path, wait_until="networkidle")
            await pg.wait_for_timeout(300)
            info = await pg.evaluate("""() => ({w: window.innerWidth,
               scrollW: document.documentElement.scrollWidth,
               overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
               h1: (document.querySelector('h1')||{}).textContent || ''})""")
            rows.append({"path": path, "status": resp.status, **info})
        print(json.dumps(rows, ensure_ascii=False, indent=0))

        # 390 화면 캡처
        shots = [("guide-hub", "/guide/"), ("guide-shipping", "/guide/shipping-total-price/"),
                 ("guide-route", "/guide/seoul-gacha-route/"), ("about", "/about/"), ("privacy", "/privacy/"),
                 ("tools-hub", "/tools/"), ("tools-calc", "/tools/calc/"), ("tools-fake", "/tools/fake-check/"),
                 ("tools-route", "/tools/route-builder/"), ("tools-dna", "/tools/dna-test/"),
                 ("tools-hold", "/tools/hold-or-sell/")]
        for name, path in shots:
            await pg.goto(BASE + path, wait_until="networkidle")
            await pg.wait_for_timeout(400)
            await pg.screenshot(path=f"{OUT}/{name}-390.png", full_page=True)

        # 홈 푸터
        await pg.goto(BASE + "/", wait_until="networkidle")
        await pg.wait_for_timeout(1200)
        el = await pg.query_selector(".footer-bar")
        if el:
            await el.scroll_into_view_if_needed()
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=f"{OUT}/home-footer-390.png", full_page=False)

        # 계산기 클릭
        await pg.goto(BASE + "/tools/calc/", wait_until="networkidle")
        await pg.click("#impGo")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/calc-390-result.png", full_page=False)
        # 감별기
        await pg.goto(BASE + "/tools/fake-check/", wait_until="networkidle")
        for i in range(1, 5):
            await pg.click(f"#fcItems li:nth-child({i}) label")
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=f"{OUT}/fake-390-result.png", full_page=False)
        # DNA 결과
        await pg.goto(BASE + "/tools/dna-test/", wait_until="networkidle")
        for i in range(8):
            await pg.click("#dnaBox .opt:nth-child(1)")
            await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=f"{OUT}/dna-390-result.png", full_page=True)
        # 존버 판독
        await pg.goto(BASE + "/tools/hold-or-sell/", wait_until="networkidle")
        await pg.click("#hsGo")
        await pg.wait_for_timeout(9000)
        await pg.screenshot(path=f"{OUT}/hold-390-result.png", full_page=False)
        print("HOLD", await pg.evaluate("""() => ({mid:hsMid.textContent, src:hsSrc.textContent,
            v:hsVerdict.textContent, rate:hsRate.textContent, ch:hsChicken.textContent})"""))
        # 코스 빌더
        await pg.goto(BASE + "/tools/route-builder/?theme=gacha&time=t2", wait_until="networkidle")
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f"{OUT}/route-390-result.png", full_page=True)
        print("ROUTE", await pg.evaluate("() => ({zone:rbZone.value, res:rbRes.innerText.split(String.fromCharCode(10)).slice(0,6).join(' | ')})"))
        # 레이더
        await pg.goto(BASE + "/radar/", wait_until="networkidle")
        await pg.wait_for_timeout(13000)
        await pg.screenshot(path=f"{OUT}/radar-390-live.png", full_page=True)
        print("RADAR", await pg.evaluate("() => ({stat:rdStat.innerText.split(String.fromCharCode(10)).join(' '),cards:document.querySelectorAll('.rdcard').length,first:(document.querySelector('.rdcard')||{}).innerText})"))
        print("ERRORS", json.dumps(errs[:10], ensure_ascii=False))
        await b.close()

asyncio.run(main())
