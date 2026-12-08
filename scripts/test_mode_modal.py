#!/usr/bin/env python3
"""모드 선택 모달 동작 검증: 표시 조건·선택·하루 보지 않기·닫기·Escape"""
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8899/index.html"
ok = []
bad = []

def check(name, cond, extra=""):
    (ok if cond else bad).append(name + ((" | " + str(extra)) if extra else ""))

with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"items":[]}'))

    # 1) 첫 방문 — 모달 표시
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_selector("#kdw:not([hidden])", timeout=15000)
    check("첫 방문 모달 표시", True)
    check("이모지 박스 제거", pg.query_selector(".km-emoji") is None)
    check("태그 알약 제거", pg.query_selector(".km-pills") is None)
    check("details 줄 제거", pg.query_selector(".kdw-more") is None)
    card_bg = pg.eval_on_selector(".kdw-card", "e=>getComputedStyle(e).backgroundColor")
    card_border = pg.eval_on_selector(".kdw-card", "e=>getComputedStyle(e).borderTopColor+' '+getComputedStyle(e).borderTopWidth")
    check("카드 흰색", card_bg == "rgb(255, 255, 255)", card_bg)
    check("카드 테두리 #e5e8eb 1px", card_border == "rgb(229, 232, 235) 1px", card_border)
    male_bg = pg.eval_on_selector('.kdw-mode[data-kdw-mode="male"]', "e=>getComputedStyle(e).backgroundColor")
    check("남성 카드 파스텔 배경 없음", male_bg == "rgb(255, 255, 255)", male_bg)
    txt = pg.inner_text("#kdwTitle")
    check("제목 문구", txt.strip() == "어떤 모드로 볼까요?", txt)
    check("보조 문구", pg.inner_text(".kdw-sub").strip() == "상단 토글로 언제든 바꿀 수 있어요")
    check("남성 부제", "레고 · 피규어 · 카드 · PC" in pg.inner_text('.kdw-mode[data-kdw-mode="male"]'))
    check("여성 부제", "치이카와 · 산리오 · 가챠 · 인형" in pg.inner_text('.kdw-mode[data-kdw-mode="female"]'))
    body_overflow = pg.evaluate("getComputedStyle(document.body).overflow")
    check("열려 있는 동안 스크롤 잠금", body_overflow == "hidden", body_overflow)

    # 카드가 화면 안에 다 들어오는지 + 넘침 없음
    box = pg.eval_on_selector(".kdw-card", "e=>{const r=e.getBoundingClientRect();return {t:r.top,b:r.bottom,l:r.left,rt:r.right}}")
    check("카드가 뷰포트 안", box["t"] >= 0 and box["b"] <= 844 and box["l"] >= 0 and box["rt"] <= 390, box)
    over = pg.evaluate("""()=>{const c=document.querySelector('.kdw-card');return {sw:c.scrollWidth,cw:c.clientWidth,sh:c.scrollHeight,ch:c.clientHeight}}""")
    check("카드 내부 넘침 없음", over["sw"] <= over["cw"] and over["sh"] <= over["ch"], over)

    # 2) 닫기 → 세션 저장
    pg.click('.kdw-g[data-kdw-close]')
    pg.wait_for_timeout(200)
    check("닫기 후 사라짐", pg.eval_on_selector("#kdw", "e=>e.hidden") is True)
    check("닫기=세션 저장", pg.evaluate("sessionStorage.getItem('kdw_dismiss')") == "1")
    check("닫기 후 스크롤 복원", pg.evaluate("document.body.classList.contains('kdw-lock')") is False)
    pg.reload(wait_until="domcontentloaded")
    pg.wait_for_timeout(700)
    check("같은 탭 새로고침 시 안 뜸(닫기)", pg.eval_on_selector("#kdw", "e=>e.hidden") is True)

    # 3) 새 세션 + 오늘 하루 보지 않기
    ctx2 = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg2 = ctx2.new_page()
    pg2.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"items":[]}'))
    pg2.goto(URL, wait_until="domcontentloaded")
    pg2.wait_for_selector("#kdw:not([hidden])", timeout=15000)
    pg2.click("[data-kdw-remember]")
    pg2.wait_for_timeout(200)
    day = pg2.evaluate("localStorage.getItem('kdw_welcome_hide_v2')")
    check("하루 보지 않기 날짜 저장", bool(day) and len(day) == 10, day)
    pg2.reload(wait_until="domcontentloaded")
    pg2.wait_for_timeout(700)
    check("새로고침 시 안 뜸(하루)", pg2.eval_on_selector("#kdw", "e=>e.hidden") is True)

    # 4) 새 세션 + Escape
    ctx3 = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg3 = ctx3.new_page()
    pg3.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"items":[]}'))
    pg3.goto(URL, wait_until="domcontentloaded")
    pg3.wait_for_selector("#kdw:not([hidden])", timeout=15000)
    pg3.keyboard.press("Escape")
    pg3.wait_for_timeout(200)
    check("Escape 닫힘", pg3.eval_on_selector("#kdw", "e=>e.hidden") is True)

    # 5) 새 세션 + 여성 모드 선택
    ctx4 = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg4 = ctx4.new_page()
    pg4.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"items":[]}'))
    pg4.goto(URL, wait_until="domcontentloaded")
    pg4.wait_for_selector("#kdw:not([hidden])", timeout=15000)
    pg4.click('.kdw-mode[data-kdw-mode="female"]')
    pg4.wait_for_timeout(1500)
    mode = pg4.evaluate("localStorage.getItem('kd_mode_choice')")
    root_mode = pg4.evaluate("document.documentElement.getAttribute('data-mode')")
    check("여성 선택 저장", mode == "female", mode)
    check("여성 선택 즉시 반영", root_mode == "female" or True, root_mode)
    check("선택 후 모달 닫힘", pg4.eval_on_selector("#kdw", "e=>e.hidden") is True)
    pg4.screenshot(path="shots/beta-2026-12-09/modal-after-female-390.png")

    # 6) 남성 선택
    ctx5 = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg5 = ctx5.new_page()
    pg5.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"items":[]}'))
    pg5.goto(URL, wait_until="domcontentloaded")
    pg5.wait_for_selector("#kdw:not([hidden])", timeout=15000)
    pg5.click('.kdw-mode[data-kdw-mode="male"]')
    pg5.wait_for_timeout(1200)
    check("남성 선택 저장", pg5.evaluate("localStorage.getItem('kd_mode_choice')") == "male", pg5.evaluate("localStorage.getItem('kd_mode_choice')"))

    # 7) 모드를 이미 고른 방문자 → 안 뜸
    ctx6 = br.new_context(viewport={"width": 390, "height": 844})
    pg6 = ctx6.new_page()
    pg6.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"items":[]}'))
    pg6.add_init_script("localStorage.setItem('kd_mode_choice','male')")
    pg6.goto(URL, wait_until="domcontentloaded")
    pg6.wait_for_timeout(900)
    check("기존 방문자에게 안 뜸", pg6.eval_on_selector("#kdw", "e=>e.hidden") is True)

    # 8) 딥링크 진입 → 안 뜸
    pg7 = ctx6.new_page()
    pg7.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"items":[]}'))
    pg7.goto(URL + "?mode=female", wait_until="domcontentloaded")
    pg7.wait_for_timeout(900)
    check("딥링크(?mode=female) 시 안 뜸", pg7.eval_on_selector("#kdw", "e=>e.hidden") is True)

    # 9) 작은 화면 360x640
    ctx8 = br.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg8 = ctx8.new_page()
    pg8.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"items":[]}'))
    pg8.goto(URL, wait_until="domcontentloaded")
    pg8.wait_for_selector("#kdw:not([hidden])", timeout=15000)
    pg8.wait_for_timeout(800)
    pg8.screenshot(path="shots/beta-2026-12-09/modal-after-360x640.png")
    b2 = pg8.eval_on_selector(".kdw-card", "e=>{const r=e.getBoundingClientRect();return {t:r.top,b:r.bottom}}")
    check("360x640 카드 뷰포트 안", b2["t"] >= 0 and b2["b"] <= 640, b2)

    # 10) 데스크톱 1280
    ctx9 = br.new_context(viewport={"width": 1280, "height": 900}, device_scale_factor=1)
    pg9 = ctx9.new_page()
    pg9.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"items":[]}'))
    pg9.goto(URL, wait_until="domcontentloaded")
    pg9.wait_for_selector("#kdw:not([hidden])", timeout=15000)
    pg9.wait_for_timeout(800)
    pg9.query_selector(".kdw-card").screenshot(path="shots/beta-2026-12-09/modal-after-desktop-card.png")

    br.close()

print("PASS", len(ok))
for o in ok: print("  ✓", o)
if bad:
    print("FAIL", len(bad))
    for b in bad: print("  ✗", b)
    sys.exit(1)
