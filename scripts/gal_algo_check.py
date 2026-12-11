import asyncio, json, sys
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8765/index.html"
TAG = sys.argv[2] if len(sys.argv) > 2 else "local"
OUT = "/workspace/work/kd-gal-algo/shots"

GIDS = """() => {
  const cards = [...document.querySelectorAll('#kdGalGrid .kg-card')];
  return cards.slice(0, 14).map(c => ({
    gid: c.getAttribute('data-gid'),
    title: (c.querySelector('.kg-title')||{}).textContent || '',
    likes: (c.querySelector('.kg-like')||{}).textContent || ''
  }));
}"""
ORDER = "() => [...document.querySelectorAll('#kdGalGrid .kg-card')].map(c=>c.getAttribute('data-gid')).join(',')"

async def close_welcome(pg):
    for sel in ["#kdw [data-kdw-close]", "#kdw .kdw-close", "#kdw button"]:
        try:
            el = await pg.query_selector(sel)
            if el and await el.is_visible():
                await el.click(timeout=3000)
                await pg.wait_for_timeout(600)
                break
        except Exception:
            pass

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(
            executable_path="/workspace/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell",
            args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)[:300]))
        pg.on("console", lambda m: errs.append("CONSOLE-ERR " + m.text[:200]) if m.type == "error" else None)
        await pg.add_init_script("try{localStorage.setItem('kd_mode','male');}catch(e){}")

        res = {"errs": errs}
        await pg.goto(URL + "#gallery", wait_until="domcontentloaded", timeout=60000)
        await pg.wait_for_timeout(6000)
        await close_welcome(pg)
        opened = await pg.evaluate("() => { const g = document.getElementById('kdGal'); return !!(g && !g.hidden); }")
        if not opened:
            await pg.click('.bottom-nav .nav-gal')
            await pg.wait_for_timeout(5000)
        res["opened_by_hash"] = opened
        res["male_top"] = await pg.evaluate(GIDS)
        res["male_scroll"] = await pg.evaluate("() => { const g=document.getElementById('kdGal'); return {h: g.scrollHeight, ch: g.clientHeight}; }")

        res["mode_ui"] = await pg.evaluate("""() => {
          const box = document.querySelector('#kdGalBody .kdgal-sort .s-mode');
          if (!box) return null;
          const r = box.getBoundingClientRect();
          const btns = [...box.querySelectorAll('button')].map(b => {
            const br = b.getBoundingClientRect();
            return {label: b.textContent, on: b.classList.contains('on'), w: Math.round(br.width), h: Math.round(br.height), x: Math.round(br.x), y: Math.round(br.y), fs: getComputedStyle(b).fontSize};
          });
          const row = box.parentElement.getBoundingClientRect();
          const seg = document.querySelector('#kdGalBody .kdgal-sort .s-seg').getBoundingClientRect();
          const cnt = document.querySelector('#kdGalBody .kdgal-sort .s-n').getBoundingClientRect();
          return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
                  btns, rowW: Math.round(row.width), rowH: Math.round(row.height),
                  countW: Math.round(cnt.width), segX: Math.round(seg.x), segW: Math.round(seg.width),
                  overflow: box.parentElement.scrollWidth > box.parentElement.clientWidth + 1};
        }""")
        await pg.screenshot(path=f"{OUT}/{TAG}-390-gal-male.png")

        # 갤러리 안 여성 토글
        await pg.click('#kdGalBody .kdgal-sort .s-mode button[data-gmode="female"]')
        await pg.wait_for_timeout(1300)
        res["female_top"] = await pg.evaluate(GIDS)
        res["after_click"] = await pg.evaluate("""() => ({
          htmlMode: document.documentElement.getAttribute('data-mode'),
          femOn: !!document.querySelector('#femToggle') && document.querySelector('#femToggle').getAttribute('aria-checked'),
          onBtn: (document.querySelector('#kdGalBody .s-mode button.on')||{}).textContent,
          sortOn: (document.querySelector('#kdGalBody .s-seg button.on')||{}).textContent,
          stillOpen: !document.getElementById('kdGal').hidden,
          count: (document.getElementById('kdGalCount')||{}).textContent
        })""")
        await pg.screenshot(path=f"{OUT}/{TAG}-390-gal-female.png")

        # 상단 토글과의 동기화: 갤러리를 닫고 상단 토글로 남성 복귀 → 다시 열면 남성으로 보여야 함
        await pg.click('.bottom-nav .nav-btn:not(.nav-gal)')
        await pg.wait_for_timeout(900)
        box = await pg.locator('#femToggle').bounding_box()
        await pg.mouse.click(box['x'] + 8, box['y'] + box['height'] / 2)
        await pg.wait_for_timeout(1600)
        await pg.click('.bottom-nav .nav-gal')
        await pg.wait_for_timeout(4000)
        res["back_male_top"] = await pg.evaluate(GIDS)
        res["back"] = await pg.evaluate("""() => ({
          htmlMode: document.documentElement.getAttribute('data-mode'),
          femOn: document.querySelector('#femToggle').getAttribute('aria-checked'),
          onBtn: (document.querySelector('#kdGalBody .s-mode button.on')||{}).textContent
        })""")

        # 인기순·최신순은 명시 기준 존중(여성 모드에서)
        await pg.click('#kdGalBody .s-mode button[data-gmode="female"]')
        await pg.wait_for_timeout(1000)
        await pg.click('#kdGalBody .s-seg button[data-gsort="hot"]')
        await pg.wait_for_timeout(900)
        res["female_hot"] = await pg.evaluate(GIDS)
        await pg.click('#kdGalBody .s-seg button[data-gsort="new"]')
        await pg.wait_for_timeout(900)
        res["female_new"] = await pg.evaluate(GIDS)
        await pg.click('#kdGalBody .s-seg button[data-gsort="rec"]')
        await pg.wait_for_timeout(900)

        # 같은 화면 안 순서 고정
        before = await pg.evaluate(ORDER)
        await pg.click('#kdGalGrid .kg-card')
        await pg.wait_for_timeout(1600)
        await pg.click('#kdGalBack')
        await pg.wait_for_timeout(900)
        after = await pg.evaluate(ORDER)
        res["stable_in_view"] = before == after

        # 추천순 새로고침 = 순서가 실제로 달라지는지(랜덤 지터)
        o1 = await pg.evaluate(ORDER)
        await pg.click('#kdGalRefresh')
        await pg.wait_for_timeout(11000)
        o2 = await pg.evaluate(ORDER)
        res["refresh_changes_order"] = o1 != o2
        res["refresh_first6_before"] = o1.split(",")[:6]
        res["refresh_first6_after"] = o2.split(",")[:6]

        # 카테고리 칩 + 모드 조합
        await pg.click('#kdGalBody [data-gcat="figure"]')
        await pg.wait_for_timeout(900)
        res["female_figure_cat"] = await pg.evaluate(GIDS)

        res["errs"] = errs
        open(f"{OUT}/{TAG}-gal-report.json","w").write(json.dumps(res, ensure_ascii=False, indent=1))
        print(json.dumps(res, ensure_ascii=False, indent=1))
        await b.close()

asyncio.run(main())
