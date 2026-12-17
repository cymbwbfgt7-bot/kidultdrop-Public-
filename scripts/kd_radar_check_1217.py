import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "https://beta.kidultdrop.pages.dev"
OUT = "/workspace/work/kd-guide-beta/shots/live"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE + "/radar/", wait_until="networkidle")
        await pg.wait_for_timeout(12000)
        r = await pg.evaluate("""() => ({
          stat: rdStat.innerText.split(String.fromCharCode(10)).join(' '),
          cards: document.querySelectorAll('.rdcard').length,
          first: (document.querySelector('.rdcard')||{}).innerText,
          overflow: document.documentElement.scrollWidth > window.innerWidth+1,
          note: document.getElementById('rdNote').textContent})""")
        print("ALL", json.dumps(r, ensure_ascii=False))
        await pg.screenshot(path=OUT + "/radar-390-live.png", full_page=True)

        await pg.click("[data-rd='chiikawa']")
        await pg.wait_for_timeout(8000)
        print("CHII", await pg.evaluate("() => ({stat:rdStat.innerText.split(String.fromCharCode(10)).join(' '),cards:document.querySelectorAll('.rdcard').length,first:(document.querySelector('.rdcard')||{}).innerText})"))

        await pg.fill("#rdInput", "레고 10316")
        await pg.click("#rdGo")
        await pg.wait_for_timeout(8000)
        r3 = await pg.evaluate("""() => ({stat:rdStat.innerText.split(String.fromCharCode(10)).join(' '),
          cards: document.querySelectorAll('.rdcard').length,
          first: (document.querySelector('.rdcard')||{}).innerText,
          chipsOn: [...document.querySelectorAll('[data-rd].on')].length})""")
        print("CUSTOM", json.dumps(r3, ensure_ascii=False))
        await pg.screenshot(path=OUT + "/radar-390-custom.png", full_page=True)
        print("ERRORS", errs[:3])
        await b.close()

asyncio.run(main())
