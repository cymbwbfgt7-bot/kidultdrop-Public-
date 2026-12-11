#!/usr/bin/env python3
"""2차 QA 트랙 C 로컬 검증 — index.html 의 필터 함수를 실제 브라우저에서 직접 호출합니다.

정적 서버로 work/kd-qa2-cat 을 띄우고(API 는 404), 페이지 스크립트가 로드된 뒤
matchesSub / subTitleEvidence / isTestNoiseTitle / kdDedupeList / kdRepairPriceFromRef /
kdCleanTitle 를 실제 상품 제목으로 호출해 기대값과 비교합니다.

실행: python3 scripts/qa2_cat_test.py
"""
import json
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 8791

# (cat, sub, sub3, 제목, 기대: True=보여야 함 / False=막아야 함 / None=이 칩과 무관)
CASES = [
    # 항목 1 — 전자·PC 하위 칩 오염
    ("pc", "그래픽카드", "전체", "[ Instock ] BSUN The Flash 스위치 (100개)", False),
    ("pc", "그래픽카드", "전체", "[ 인스탁 ] KLC Alpha Omega PCB v1.1 기판", False),
    ("pc", "그래픽카드", "전체", "[ In stock ] GMK Color Sample (New Kit)", False),
    ("pc", "그래픽카드", "전체", "YP 알루미늄 그래픽카드 지지대 GC-T200", False),
    ("pc", "그래픽카드", "전체", "MSI 지포스 RTX 5060 Ti 벤투스 2X OC 플러스 D7 8GB", True),
    ("pc", "그래픽카드", "전체", "ASUS ROG Astral 지포스 RTX 5090 OC D7 32GB 대원씨티에스", True),
    ("pc", "CPU", "전체", "AMD 라이젠7 9800X3D 정품", True),
    ("pc", "CPU", "전체", "ARCTIC Alpine 17 LP INTEL CPU 저소음 쿨러", False),
    ("pc", "CPU", "전체", "Gelid GC-5 겔리드 서멀구리스 CPU 3.5G", False),
    ("pc", "메인보드", "전체", "로지텍 G PRO X TKL RAPID 래피드트리거 키보드", False),
    ("pc", "메인보드", "전체", "MSI MAG B650 토마호크 WIFI", True),
    ("pc", "램", "전체", "삼성전자 DDR5 PC5-44800 32GB 데스크탑 램", True),
    ("pc", "램", "전체", "[ Instock ] BSUN Ice 스위치 팩 (35알)", False),
    ("pc", "쿨러", "전체", "쿨러마스터 MWE GOLD 750W 파워서플라이", False),
    ("pc", "쿨러", "전체", "ARCTIC Freezer A35 A-RGB AMD CPU 쿨러", True),
    ("pc", "케이스", "전체", "3P 피규어 진열 케이스 아크릴", False),
    ("pc", "케이스", "전체", "darkFlash DLM21 MESH 강화유리 미들타워", True),
    ("pc", "마우스", "전체", "타이거 카본 마우스피트 6,900원", False),
    ("pc", "마우스", "전체", "로지텍코리아 G PRO X SUPERLIGHT 2 DEX 무선 게이밍 마우스", True),
    ("pc", "파워", "전체", "쿨러마스터 MWE GOLD 750W 파워서플라이", True),
    # 항목 2 — 데스크테리어
    ("decor", "데스크 조명", "전체", "고든 프로 스탠드형 모니터암 UMSD", False),
    ("decor", "데스크 조명", "전체", "오아 플라이트 무드등 데스크 조명", True),
    ("decor", "데스크매트·정리", "전체", "루나랩 모션데스크 Mini", False),
    ("decor", "데스크매트·정리", "전체", "루나랩 데스크매트 대형", True),
    ("decor", "스피커·오디오", "전체", "루나랩 모션데스크 Mini", False),
    ("decor", "스피커·오디오", "전체", "크리에이티브 PEBBLE V3 데스크 스피커", True),
    # 항목 3 — 피규어
    ("figure", "자동차", "전체", "반다이 RG 1/144 에일 스트라이크 건담", False),
    ("figure", "자동차", "전체", "토미카 No.24 닛산 스카이라인 GT-R", True),
    ("figure", "건담", "전체", "코토부키야 HMM 조이드 RMZ-014 레드혼", False),
    ("figure", "건담", "전체", "반다이 RG 1/144 사자비", True),
    # 항목 19 — 카드
    ("card", "슬리브·용품", "전체", "포켓몬센터 리자몽 롱슬리브 탑", False),
    ("card", "슬리브·용품", "전체", "포켓몬 카드 슬리브 64매", True),
    ("card", "스포츠카드", "전체", "모노폴리 NBA 보드게임", False),
    ("card", "스포츠카드", "전체", "2024-25 파니니 프리즘 NBA 카드 박스", True),
    # 항목 19 — 레고
    ("lego", "반지의 제왕", "전체", "[해외] 레고 10316용 BYB LED 조명 키트", False),
    ("lego", "반지의 제왕", "전체", "PS3 반지의 제왕 북부 전쟁 게임", False),
    ("lego", "반지의 제왕", "전체", "레고 아이콘 반지의 제왕 리븐델 (10316)", True),
    ("lego", "포켓몬", "전체", "KEEPPLEY 포켓몬 피카츄 블록", False),
    ("lego", "포켓몬", "전체", "레고 포켓몬 피카츄 (12345)", True),
    ("lego", "아이디어스", "전체", "PS3 레고 아이디어스 게임", False),
]

TITLE_CASES = [
    ("8349002 로봇 프라모델 조립", "로봇 프라모델 조립"),
    ("레고 원피스 조로 Zoro [소품(", "레고 원피스 조로 Zoro"),
    ("코토부키야 HMM 조이드 RHI-3 커맨드 울프 리패키지 Ver 건담", "코토부키야 HMM 조이드 RHI-3 커맨드 울프 리패키지"),
    ("메르세데스-AMG F1 W14 E 퍼포먼스 42143", "메르세데스-AMG F1 W14 E 퍼포먼스 42171"),
]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    handler = partial(Quiet, directory=str(ROOT))
    httpd = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    fails = 0
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        page.wait_for_timeout(1500)
        ok = page.evaluate("typeof matchesSub === 'function' && typeof subTitleEvidence === 'function'")
        if not ok:
            print("!! matchesSub/subTitleEvidence 를 페이지에서 찾지 못했습니다")
            return 2
        for cat, sub, sub3, title, want in CASES:
            got = page.evaluate(
                "([cat,sub,sub3,title]) => matchesSub({title, cat, sub:'', malls:[]}, cat, sub, sub3)",
                [cat, sub, sub3, title],
            )
            mark = "OK " if bool(got) == bool(want) else "FAIL"
            if mark == "FAIL":
                fails += 1
            print(f"{mark} [{cat}|{sub}] want={want} got={got} :: {title}")
        for title, want in TITLE_CASES:
            got = page.evaluate("(t) => kdCleanTitle(t)", title)
            mark = "OK " if got == want else "FAIL"
            if mark == "FAIL":
                fails += 1
            print(f"{mark} cleanTitle :: {title} -> {got}")
        # 테스트 상품·중복·가격 보정
        checks = [
            ("isTestNoiseTitle('ㅁㄴㅇㄹ')", page.evaluate("isTestNoiseTitle('ㅁㄴㅇㄹ')"), True),
            ("isTestNoiseTitle('ㅁㄴㅇㄹ Test')", page.evaluate("isTestNoiseTitle('ㅁㄴㅇㄹ Test')"), True),
            ("isTestNoiseTitle('레고 10316 리븐델')", page.evaluate("isTestNoiseTitle('레고 10316 리븐델')"), False),
            ("isMashQuery('ㅁㄴㅇㄹ')", page.evaluate("isMashQuery('ㅁㄴㅇㄹ')"), True),
            ("isMashQuery('42143')", page.evaluate("isMashQuery('42143')"), False),
        ]
        for name, got, want in checks:
            mark = "OK " if bool(got) == bool(want) else "FAIL"
            if mark == "FAIL":
                fails += 1
            print(f"{mark} {name} = {got}")
        dup = page.evaluate(
            """() => {
              const a = {id:'a', title:'레고 21054 백악관', now:300000, malls:[]};
              const b = {id:'b', title:'레고 21054 백악관', now:289000, malls:[{name:'x',price:289000}]};
              const c = {id:'c', title:'나루토 1-72권 세트', now:558400, malls:[]};
              const d = {id:'d', title:'나루토 1-72권 세트', now:558400, malls:[]};
              const out = kdDedupeList([a,b,c,d]);
              return {n: out.length, first: out[0].id, now: out[0].now};
            }"""
        )
        mark = "OK " if dup["n"] == 2 and dup["first"] == "b" and dup["now"] == 289000 else "FAIL"
        if mark == "FAIL":
            fails += 1
        print(f"{mark} dedupe = {dup}")
        rep = page.evaluate(
            """() => {
              const it = {id:'live-101850425', title:'레고 반지의 제왕: 리븐델 (10316)', now:56960, orig:728010, low:56960, high:56960, avg:56960, malls:[], history:[728010,392485,56960]};
              const r = kdRepairPriceFromRef(it, {low:493960, median:557000, high:600710, count:9});
              return {r, now:it.now, orig:it.orig, avg:it.avg, hist:it.history};
            }"""
        )
        mark = "OK " if rep["r"] and rep["now"] == 493960 else "FAIL"
        if mark == "FAIL":
            fails += 1
        print(f"{mark} priceRepair = {rep}")
        browser.close()
    httpd.shutdown()
    print("FAILS:", fails)
    return 1 if fails else 0


if __name__ == "__main__":
    raise SystemExit(main())
