#!/usr/bin/env python3
"""첫 방문 모드 선택 모달 캡처 (로컬 서버 8899). 사용: python3 scripts/shot_mode_modal.py out.png [width] [height]"""
import sys, pathlib
from playwright.sync_api import sync_playwright

out = sys.argv[1] if len(sys.argv) > 1 else "shots/mode-modal.png"
w = int(sys.argv[2]) if len(sys.argv) > 2 else 390
h = int(sys.argv[3]) if len(sys.argv) > 3 else 844
url = "http://127.0.0.1:8899/index.html"
pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True,
                         has_touch=True, user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
    pg = ctx.new_page()
    pg.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"items":[]}'))
    pg.goto(url, wait_until="domcontentloaded")
    pg.wait_for_selector("#kdw:not([hidden])", timeout=15000)
    pg.wait_for_timeout(900)
    # 모달 카드만 (딤 배경 포함한 화면 전체 + 카드 단독)
    pg.screenshot(path=out)
    card = pg.query_selector("#kdw .kdw-card")
    if card:
        card.screenshot(path=out.replace(".png", "-card.png"))
    print("saved", out)
    br.close()
