import asyncio, json, sys, os
from playwright.async_api import async_playwright

BASE = os.environ.get("KD_BASE", "http://127.0.0.1:8811")
OUT = os.environ.get("KD_OUT", "/workspace/work/kd-guide-beta/shots/local")
os.makedirs(OUT, exist_ok=True)

PAGES = [
    ("guide-hub", "/guide/"),
    ("guide-shipping", "/guide/shipping-total-price/"),
    ("guide-route", "/guide/seoul-gacha-route/"),
    ("about", "/about/"),
    ("privacy", "/privacy/"),
    ("tools-hub", "/tools/"),
    ("tools-calc", "/tools/calc/"),
    ("tools-fake", "/tools/fake-check/"),
    ("tools-route", "/tools/route-builder/"),
    ("tools-dna", "/tools/dna-test/"),
    ("tools-hold", "/tools/hold-or-sell/"),
    ("radar", "/radar/"),
]

async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errs = []
        # 모바일 390x844
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True,
                                  user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1")
        pg = await ctx.new_page()
        pg.on("console", lambda m: errs.append(("console", m.type, m.text)) if m.type in ("error",) else None)
        pg.on("pageerror", lambda e: errs.append(("pageerror", str(e))))
        for name, path in PAGES:
            await pg.goto(BASE + path, wait_until="networkidle")
            await pg.wait_for_timeout(400)
            await pg.screenshot(path=f"{OUT}/{name}-390.png", full_page=True)
            info = await pg.evaluate("""() => ({title:document.title,
              overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
              scrollW: document.documentElement.scrollWidth, w: window.innerWidth,
              h1: (document.querySelector('h1')||{}).textContent,
              links: document.querySelectorAll('a').length})""")
            print(name, json.dumps(info, ensure_ascii=False))

        # 계산기 동작 확인
        await pg.goto(BASE + "/tools/calc/", wait_until="networkidle")
        r = await pg.evaluate("""() => {
          const g=id=>document.getElementById(id);
          return {total:g('impTotal').textContent, verdict:g('impVerdict').textContent.slice(0,40),
                  range:g('usRange').textContent, exp:g('gcExp').textContent, cost:g('gcCost').textContent};
        }""")
        print("CALC", json.dumps(r, ensure_ascii=False))
        await pg.click("#impGo")
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=f"{OUT}/calc-390-after.png", full_page=False)

        # 감별기 동작
        await pg.goto(BASE + "/tools/fake-check/", wait_until="networkidle")
        await pg.click("#fcItems li:nth-child(1) label")
        await pg.wait_for_timeout(150)
        r = await pg.evaluate("""() => ({pct:document.getElementById('fcPct').textContent,
              verdict:document.getElementById('fcVerdict').textContent.slice(0,30),
              items:document.querySelectorAll('#fcItems input').length})""")
        print("FAKE", json.dumps(r, ensure_ascii=False))
        await pg.click("[data-fc='gunpla']")
        await pg.wait_for_timeout(150)
        r = await pg.evaluate("""() => ({name:document.getElementById('fcName').textContent,
              items:document.querySelectorAll('#fcItems input').length})""")
        print("FAKE2", json.dumps(r, ensure_ascii=False))
        await pg.screenshot(path=f"{OUT}/fake-390-after.png", full_page=False)

        # 코스 빌더 (데이터 로딩 + 계산)
        await pg.goto(BASE + "/tools/route-builder/", wait_until="networkidle")
        await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""() => ({note:document.getElementById('rbNote').textContent,
              zone:document.getElementById('rbZone').value,
              zones:document.querySelectorAll('#rbZone option').length,
              res:document.getElementById('rbRes').innerText.slice(0,400)})""")
        print("ROUTE", json.dumps(r, ensure_ascii=False))
        await pg.screenshot(path=f"{OUT}/route-390-data.png", full_page=True)
        await pg.click("[data-theme-on='gacha']")
        await pg.wait_for_timeout(300)
        await pg.click("[data-rb-time='t3']")
        await pg.wait_for_timeout(300)
        r = await pg.evaluate("""() => document.getElementById('rbRes').innerText.slice(0,240)""")
        print("ROUTE2", r.replace("\n", " | "))
        await pg.screenshot(path=f"{OUT}/route-390-gacha.png", full_page=True)

        # DNA 테스트
        await pg.goto(BASE + "/tools/dna-test/", wait_until="networkidle")
        for i in range(8):
            await pg.click("#dnaBox .opt:nth-child(1)")
            await pg.wait_for_timeout(120)
        r = await pg.evaluate("""() => ({name:(document.querySelector('.dnaname')||{}).textContent,
              img: !!document.querySelector('.dnaprev'),
              acts: document.querySelectorAll('.dnaacts a, .dnaacts button').length})""")
        print("DNA", json.dumps(r, ensure_ascii=False))
        await pg.screenshot(path=f"{OUT}/dna-390-result.png", full_page=True)

        # 존버 vs 손절
        await pg.goto(BASE + "/tools/hold-or-sell/", wait_until="networkidle")
        await pg.click("#hsGo")
        await pg.wait_for_timeout(6000)
        r = await pg.evaluate("""() => ({mid:document.getElementById('hsMid').textContent,
              src:document.getElementById('hsSrc').textContent,
              v:document.getElementById('hsVerdict').textContent,
              rate:document.getElementById('hsRate').textContent,
              ch:document.getElementById('hsChicken').textContent,
              items:document.getElementById('hsItems').innerText.slice(0,80),
              note:document.getElementById('hsNote').textContent})""")
        print("HOLD", json.dumps(r, ensure_ascii=False))
        await pg.screenshot(path=f"{OUT}/hold-390.png", full_page=True)

        # 레이더
        await pg.goto(BASE + "/radar/", wait_until="networkidle")
        await pg.wait_for_timeout(9000)
        r = await pg.evaluate("""() => ({stat:document.getElementById('rdStat').innerText.split(String.fromCharCode(10)).join(' '),
              cards:document.querySelectorAll('.rdcard').length,
              first:(document.querySelector('.rdcard')||{}).innerText,
              note:document.getElementById('rdNote').textContent})""")
        print("RADAR", json.dumps(r, ensure_ascii=False))
        await pg.screenshot(path=f"{OUT}/radar-390.png", full_page=True)

        # 데스크톱
        ctx2 = await b.new_context(viewport={"width": 1280, "height": 900})
        pg2 = await ctx2.new_page()
        pg2.on("pageerror", lambda e: errs.append(("pageerror-desk", str(e))))
        for name, path in [("guide-hub", "/guide/"), ("guide-shipping", "/guide/shipping-total-price/"),
                           ("tools-calc", "/tools/calc/"), ("tools-route", "/tools/route-builder/"),
                           ("about", "/about/")]:
            await pg2.goto(BASE + path, wait_until="networkidle")
            await pg2.wait_for_timeout(300)
            await pg2.screenshot(path=f"{OUT}/{name}-desk.png", full_page=True)

        # 홈 푸터 링크 확인
        await pg2.goto(BASE + "/", wait_until="domcontentloaded")
        await pg2.wait_for_timeout(1500)
        r = await pg2.evaluate("""() => {
          const as=[...document.querySelectorAll('.footer-bar a')].map(a=>a.getAttribute('href'));
          return {footerLinks: as};
        }""")
        print("HOME", json.dumps(r, ensure_ascii=False))
        await b.close()
        print("ERRORS", json.dumps(errs[:20], ensure_ascii=False))

asyncio.run(run())
