import asyncio, json, sys, os
from playwright.async_api import async_playwright

BASE = os.environ.get("KD_BASE", "http://127.0.0.1:8811")
PAGES = sys.argv[1:] or [
    "/guide/", "/guide/shipping-total-price/", "/guide/seoul-gacha-route/", "/guide/used-market-3-apps/",
    "/guide/lego-old-brick-check/", "/guide/gunpla-grade-guide/", "/guide/chiikawa-sanrio-fake-check/",
    "/guide/card-sleeve-toploader/", "/guide/preorder-calendar-tips/", "/guide/gacha-kuji-odds/",
    "/guide/price-data-method/", "/about/", "/privacy/", "/tools/", "/tools/calc/", "/tools/fake-check/",
    "/tools/route-builder/", "/tools/dna-test/", "/tools/hold-or-sell/", "/radar/",
]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page()
        bad = 0
        for path in PAGES:
            await pg.goto(BASE + path, wait_until="domcontentloaded")
            r = await pg.evaluate("""() => {
              const out=[];
              document.querySelectorAll('script').forEach((s,i)=>{
                if (s.src) return;
                const ty=(s.getAttribute('type')||'').toLowerCase();
                if (ty && ty !== 'text/javascript' && ty !== 'module') return;
                const t=s.textContent||'';
                if (!t.trim()) return;
                try { new Function(t); } catch(e) { out.push(i+': '+e.message); }
              });
              return out;
            }""")
            print(("OK  " if not r else "FAIL"), path, r[:2])
            bad += len(r)
        await b.close()
        print("TOTAL_ERRORS", bad)

asyncio.run(main())
