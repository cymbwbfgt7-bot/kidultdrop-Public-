#!/usr/bin/env python3
"""중고 안내 고지 문구 검증 — 390x844, 라이트·다크·여성 모드.

사용: python3 scripts/check_notice.py <outdir> [base_url]
로컬: repo 루트에서 python3 -m http.server 8791 후
      python3 scripts/check_notice.py shots/notice http://127.0.0.1:8791/index.html
"""
import sys, pathlib, json
from playwright.sync_api import sync_playwright

outdir = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "shots/notice")
base = sys.argv[2] if len(sys.argv) > 2 else "https://beta.kidultdrop.pages.dev/index.html"
outdir.mkdir(parents=True, exist_ok=True)

MODES = [("light", "light", None), ("dark", "dark", None), ("female", "light", "female")]
errors = []
report = {}


def close_welcome(pg):
    try:
        pg.evaluate("""() => { const w = document.getElementById('kdw');
          if (w && !w.hidden) { const b = w.querySelector('.kdw-x, .kdw-cta, button'); if (b) b.click(); } }""")
    except Exception:
        pass
    pg.wait_for_timeout(350)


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
        pg.goto(base, wait_until="domcontentloaded")
        pg.wait_for_timeout(2200)
        close_welcome(pg)

        if theme or dmode:
            pg.evaluate("([t, m]) => { const h = document.documentElement; if (t) h.dataset.theme = t; if (m) h.dataset.mode = m; }", [theme, dmode])
            pg.wait_for_timeout(500)

        # 중고 탭 진입
        try:
            pg.evaluate("""() => { const b = document.querySelector('.bottom-nav .nav-btn[data-nav="used"]'); if (b) b.click(); }""")
        except Exception as e:
            errors.append({"mode": mode, "text": "nav:" + str(e)})
        pg.wait_for_timeout(3200)
        pg.screenshot(path=str(outdir / f"01-used-top-{mode}.png"))

        info = pg.evaluate("""() => {
          const span = [...document.querySelectorAll('.footer-bar span')].find(s => s.textContent.includes('권리자 요청'));
          const r = span ? span.getBoundingClientRect() : null;
          const cs = span ? getComputedStyle(span) : null;
          const usedBar = document.getElementById('usedBar');
          return {
            found: !!span,
            text: span ? span.textContent : null,
            fontSize: cs ? cs.fontSize : null,
            fontWeight: cs ? cs.fontWeight : null,
            color: cs ? cs.color : null,
            opacity: cs ? cs.opacity : null,
            lineHeight: cs ? cs.lineHeight : null,
            widthPx: r ? Math.round(r.width) : null,
            heightPx: r ? Math.round(r.height) : null,
            docWidth: document.documentElement.clientWidth,
            scrollWidth: document.documentElement.scrollWidth,
            usedMode: document.documentElement.classList.contains('used-mode') || !!(usedBar && !usedBar.hidden),
            noticeInsideUsedBar: !!(usedBar && usedBar.textContent.includes('권리자 요청')),
            usedBarText: usedBar ? usedBar.textContent.trim().slice(0, 200) : null,
          };
        }""")
        report[mode] = info

        # 푸터로 이동 (문서 맨 끝까지)
        pg.evaluate("() => window.scrollTo(0, document.documentElement.scrollHeight)")
        pg.wait_for_timeout(900)
        info["atBottom"] = pg.evaluate("""() => {
          const span = [...document.querySelectorAll('.footer-bar span')].find(s => s.textContent.includes('권리자 요청'));
          const r = span.getBoundingClientRect();
          const nav = document.querySelector('.bottom-nav');
          const nr = nav ? nav.getBoundingClientRect() : null;
          return { noticeBottom: Math.round(r.bottom), navTop: nr ? Math.round(nr.top) : null,
                   coveredByNav: nr ? r.bottom > nr.top : null,
                   fullyVisible: r.top >= 0 && r.bottom <= window.innerHeight };
        }""")
        pg.screenshot(path=str(outdir / f"02-used-footer-{mode}.png"))

        # 고지 문구 근접 캡처
        try:
            el = pg.locator(".footer-bar >> text=권리자 요청 시 즉시 조치").first
            el.scroll_into_view_if_needed()
            pg.wait_for_timeout(400)
            pg.screenshot(path=str(outdir / f"03-notice-{mode}.png"))
        except Exception as e:
            errors.append({"mode": mode, "text": "notice-shot:" + str(e)})

        ctx.close()
    br.close()

pathlib.Path(outdir / "report.json").write_text(json.dumps({"report": report, "errors": errors}, ensure_ascii=False, indent=1))
print("saved to", outdir)
print("errors:", len(errors))
for e in errors[:20]:
    print(e)
for k, v in report.items():
    print(k, json.dumps(v, ensure_ascii=False))
