#!/usr/bin/env python3
"""배포된 베타 실서버 검증 — 쓰기(좋아요·글쓰기 저장) 없이 화면·동작만 확인."""
import sys, json
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else "https://beta.kidultdrop.pages.dev/"
res, js_err, net404 = {}, [], []

with sync_playwright() as p:
    br = p.chromium.launch()
    for tag, theme, dmode in [("light", None, None), ("dark", "dark", None), ("female", None, "female")]:
        ctx = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e, t=tag: errs.append("PAGEERROR " + str(e)[:200]))
        pg.on("console", lambda m, t=tag: (m.type == "error" and errs.append("CONSOLE " + m.text[:160])))
        pg.on("response", lambda r: (r.status >= 400) and net404.append((r.status, r.url[:90])))
        pg.goto(base + "?gal=1", wait_until="domcontentloaded")
        pg.wait_for_timeout(2500)
        pg.evaluate("""() => { const w = document.getElementById('kdw'); if (w && !w.hidden) { const b = w.querySelector('.kdw-x, .kdw-cta, button'); if (b) b.click(); } }""")
        pg.wait_for_timeout(300)
        pg.evaluate("([t, m]) => { const h = document.documentElement; if (t) h.dataset.theme = t; if (m) h.dataset.mode = m; }", [theme, dmode])
        pg.wait_for_timeout(3000)
        r = {}
        r["cards"] = pg.evaluate("() => document.querySelectorAll('#kdGalBody .kg-card').length")
        r["ads"] = pg.evaluate("() => document.querySelectorAll('#kdGalBody .kg-ad').length")
        r["writebar_text"] = pg.evaluate("() => (document.querySelector('#kdGalWriteBar')||{}).innerText")
        r["fab"] = pg.evaluate("() => getComputedStyle(document.getElementById('kdGalFab')).display")
        r["sort_on"] = pg.evaluate("() => (document.querySelector('[data-gsort].on')||{}).textContent")
        # 정렬 전환
        pg.evaluate("() => document.querySelector('[data-gsort=\"hot\"]').click()")
        pg.wait_for_timeout(500)
        r["hot_first"] = pg.evaluate("() => { const c = document.querySelector('#kdGalBody .kg-card'); return c && [c.getAttribute('data-gid'), (c.querySelector('.kg-like')||{}).innerText]; }")
        pg.evaluate("() => document.querySelector('[data-gsort=\"rec\"]').click()")
        pg.wait_for_timeout(400)
        # 상세
        pg.evaluate("() => document.querySelector('.kg-card').click()")
        pg.wait_for_timeout(1400)
        r["detail"] = pg.evaluate("""() => ({strip: !!document.querySelector('.kgd-strip'), n: document.querySelectorAll('.kgd-sp').length,
          pins: document.querySelectorAll('.kgd-img .kg-pin').length, cta: !document.getElementById('kdGalCta').hidden,
          head: (document.querySelector('.kgd-strip-h')||{}).innerText})""")
        # 스트립 카드 → 상품 모달 (읽기만)
        pg.evaluate("() => document.querySelector('.kgd-sp[data-spid]').click()")
        pg.wait_for_timeout(1600)
        r["strip_modal"] = pg.evaluate("() => { const m = document.getElementById('detailModal'); return !!m && getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().height > 200; }")
        r["strip_modal_title"] = pg.evaluate("() => (document.querySelector('#detailBody .detail-title')||{}).innerText")
        pg.evaluate("() => document.getElementById('detailCloseBtn').click()")
        pg.wait_for_timeout(600)
        # 작성 화면 연결(저장 안 함)
        pg.evaluate("() => document.getElementById('kdGalBack').click()")
        pg.wait_for_timeout(700)
        pg.evaluate("() => document.getElementById('kdGalWriteBar').click()")
        pg.wait_for_timeout(700)
        r["write_opens"] = pg.evaluate("() => !!document.getElementById('kgwSubmit') && document.documentElement.classList.contains('gal-write')")
        res[tag] = r
        res["errors_" + tag] = errs
        ctx.close()
    br.close()

print(json.dumps(res, ensure_ascii=False, indent=1))
print("network>=400:", len(net404))
for s, u in net404[:8]:
    print(" ", s, u)
