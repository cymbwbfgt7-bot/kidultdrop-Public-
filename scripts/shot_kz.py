#!/usr/bin/env python3
"""키덜트존 시안 A+B 캡처 — 390x844, 로컬/라이브 모두.

사용:
  python3 scripts/shot_kz.py <outdir> [base_url]
base_url 기본값은 라이브 베타(https://beta.kidultdrop.pages.dev/index.html).
로컬은 http://127.0.0.1:8899/index.html (리포지토리 루트에서 python3 -m http.server 8899).

모드: 라이트 · 다크(data-theme=dark) · 여성(data-mode=female, 라이트).
"""
import sys, pathlib, json
from playwright.sync_api import sync_playwright

outdir = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "shots/kz")
base = sys.argv[2] if len(sys.argv) > 2 else "https://beta.kidultdrop.pages.dev/index.html"
outdir.mkdir(parents=True, exist_ok=True)

MODES = [("light", None, None), ("dark", "dark", None), ("female", None, "female")]
errors = []


def shot(pg, name):
    pg.screenshot(path=str(outdir / f"{name}.png"))


with sync_playwright() as p:
    br = p.chromium.launch()
    for mode, theme, dmode in MODES:
        ctx = br.new_context(
            viewport={"width": 390, "height": 844}, device_scale_factor=2,
            is_mobile=True, has_touch=True,
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
        )
        pg = ctx.new_page()
        pg.on("console", lambda m, mo=mode: m.type == "error" and errors.append({"mode": mo, "text": m.text}))
        pg.on("pageerror", lambda e, mo=mode: errors.append({"mode": mo, "text": "PAGEERROR " + str(e)}))
        pg.goto(base + "?gal=1", wait_until="domcontentloaded")
        pg.wait_for_timeout(2200)
        # 첫 방문 모드 선택 모달 닫기
        try:
            pg.evaluate("""() => { const w = document.getElementById('kdw');
              if (w && !w.hidden) { const b = w.querySelector('.kdw-x, .kdw-cta, button'); if (b) b.click(); } }""")
        except Exception:
            pass
        pg.wait_for_timeout(300)
        try:
            pg.evaluate("([t, m]) => { const h = document.documentElement; if (t) h.dataset.theme = t; if (m) h.dataset.mode = m; }", [theme, dmode])
        except Exception:
            pass
        pg.wait_for_timeout(300)
        try:
            pg.evaluate("() => { if (window.kdGalOpen && document.getElementById('kdGal').hidden) window.kdGalOpen(); }")
        except Exception:
            pass
        pg.wait_for_timeout(3200)
        shot(pg, f"01-feed-{mode}")
        # 스크롤해서 카드 리듬 확인
        try:
            pg.evaluate("() => { const w = document.getElementById('kdGal'); if (w) w.scrollTop = 620; }")
            pg.wait_for_timeout(700)
            shot(pg, f"01b-feed-scroll-{mode}")
        except Exception:
            pass
        # 첫 카드 상세
        try:
            pg.evaluate("() => { const c = document.querySelector('#kdGalBody .kg-card'); if (c) c.click(); }")
            pg.wait_for_timeout(1500)
            shot(pg, f"02-detail-{mode}")
            pg.evaluate("() => { const w = document.getElementById('kdGal'); if (w) w.scrollTop = 420; }")
            pg.wait_for_timeout(600)
            shot(pg, f"03-detail-scroll-{mode}")
        except Exception as e:
            errors.append({"mode": mode, "text": "detail:" + str(e)})
        # 글쓰기 화면(작성바 연결 확인)
        try:
            pg.evaluate("() => { const b = document.getElementById('kdGalFab'); if (b) b.click(); }")
            pg.wait_for_timeout(800)
            shot(pg, f"04-write-{mode}")
        except Exception as e:
            errors.append({"mode": mode, "text": "write:" + str(e)})
        ctx.close()
    br.close()

pathlib.Path(str(outdir / "console.json")).write_text(json.dumps(errors, ensure_ascii=False, indent=1))
print("saved to", outdir)
print("errors:", len(errors))
for e in errors[:20]:
    print(e)
