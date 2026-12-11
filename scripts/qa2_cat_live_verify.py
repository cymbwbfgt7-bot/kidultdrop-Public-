#!/usr/bin/env python3
"""배포 후 실서버 검증 — kidultdrop.com 화면을 직접 열어 카드 목록을 읽습니다.
① 하위 칩 오염 ② 중앙값 % ③ 테스트 상품 검색 ④ 목록 중복"""
import json
import sys
import time

from playwright.sync_api import sync_playwright

BASE = "https://kidultdrop.com"
VIEWS = [
    ("pc", "그래픽카드"), ("pc", "CPU"), ("pc", "메인보드"), ("pc", "램"), ("pc", "파워"),
    ("pc", "쿨러"), ("pc", "케이스"), ("pc", "마우스"), ("decor", "데스크 조명"),
    ("decor", "데스크매트·정리"), ("decor", "스피커·오디오"), ("figure", "자동차"),
    ("figure", "건담"), ("card", "슬리브·용품"), ("card", "스포츠카드"),
    ("lego", "반지의 제왕"), ("lego", "포켓몬"), ("lego", "아이디어스"),
]
# 오염 판정: 이 단어가 제목에 있으면 그 칩 상품이 아님
BAD = {
    "pc|그래픽카드": r"스위치|PCB|키캡|보강판|장패드|지지대|보조 쿨러|방열",
    "pc|CPU": r"쿨러|구리스|서멀|써멀|브라켓|가이드|홀더|뚜따|메인보드",
    "pc|메인보드": r"키보드",
    "pc|램": r"스위치|PCB|키캡",
    "pc|파워": r"그래픽카드|케이스|쿨러\s*$",
    "pc|쿨러": r"파워서플라이|정격",
    "pc|케이스": r"진열|아크릴|피규어|태블릿|키보드",
    "pc|마우스": r"피트|스케이트|그립",
    "decor|데스크 조명": r"모니터암|모니터 거치|모션데스크|스탠딩|책상|데스커",
    "decor|데스크매트·정리": r"모션데스크|스탠딩|책상|데스커",
    "decor|스피커·오디오": r"모션데스크|스탠딩|책상",
    "figure|자동차": r"건담|프라모델|조이드",
    "figure|건담": r"조이드|도료|물감|트레이",
    "card|슬리브·용품": r"롱슬리브|숏슬리브|티셔츠|맨투맨|후드|의류|핀|뱃지",
    "card|스포츠카드": r"보드게임|모노폴리",
    "lego|반지의 제왕": r"PS3|PS4|PSVITA|게임|LED|조명|아크릴|케이스|장식장",
    "lego|포켓몬": r"KEEPPLEY|키플리|나노블록|GS25",
    "lego|아이디어스": r"나노블록|KEEPPLEY|게임|PS3",
}

READ = """() => {
  const cards = [...document.querySelectorAll('.card[data-item-id]')];
  return cards.map(c => {
    const t = c.querySelector('.card-title, .card-name, h3, .title');
    return { id: c.dataset.itemId, title: (t ? t.textContent : c.textContent).trim().slice(0, 120) };
  });
}"""


def norm(t):
    import re
    return re.sub(r"[^0-9a-z가-힣]", "", t.lower())


def main():
    import re
    out = {}
    fails = 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1440, "height": 900})
        for cat, sub in VIEWS:
            url = f"{BASE}/?cat={cat}&sub={sub}"
            pg.goto(url, wait_until="domcontentloaded")
            pg.wait_for_timeout(5200)
            cards = pg.evaluate(READ)
            bad_re = BAD.get(f"{cat}|{sub}")
            bad = [c["title"] for c in cards if bad_re and re.search(bad_re, c["title"], re.I)]
            print(f"[{cat}|{sub}] 카드 {len(cards)}장, 오염 {len(bad)}건")
            for t in bad[:3]:
                print("   X", t)
            if bad:
                fails += 1
            # 중복 검사
            seen = {}
            dups = []
            for c in cards:
                k = norm(c["title"])
                if not k:
                    continue
                if k in seen:
                    dups.append(c["title"])
                seen[k] = 1
            if dups:
                print(f"   중복 {len(dups)}건:", dups[:3])
                fails += 1
        # ③ 테스트 상품 검색
        pg.goto(f"{BASE}/?q=" + "%E3%85%81%E3%84%B4%E3%85%87%E3%84%B9", wait_until="domcontentloaded")
        pg.wait_for_timeout(5000)
        cards = pg.evaluate(READ)
        print(f"[검색 ㅁㄴㅇㄹ] 카드 {len(cards)}장", [c["title"] for c in cards][:3])
        if cards:
            fails += 1
        # ④ 42143 검색
        pg.goto(f"{BASE}/?q=42143", wait_until="domcontentloaded")
        pg.wait_for_timeout(6000)
        cards = pg.evaluate(READ)
        print(f"[검색 42143] 카드 {len(cards)}장", [c["title"] for c in cards][:4])
        if not any("42143" in c["title"] and "레고" in c["title"] for c in cards):
            print("   ! 42143 레고 상품이 목록에 없음")
            fails += 1
        # ② 상세 중앙값 %
        for sku, label in [("101850425", "리븐델 10316"), ("131126448", "F1 W14 42171")]:
            pg.goto(f"{BASE}/?q={sku}", wait_until="domcontentloaded")
            pg.wait_for_timeout(3000)
            opened = pg.evaluate("([id]) => { try { openDetail(id); return true; } catch(e){ return String(e); } }", [f"live-{sku}"])
            pg.wait_for_timeout(6000)
            info = pg.evaluate(
                """() => {
                  const band = document.querySelector('.price-band');
                  const now = document.getElementById('detailNowPrice');
                  const malls = [...document.querySelectorAll('.mall-row, .mall-item')].map(m=>m.textContent.trim().slice(0,60)).slice(0,4);
                  return { band: band ? band.textContent.replace(/\\s+/g,' ').trim() : '', now: now ? now.textContent : '', malls };
               }"""
            )
            print(f"[상세 {label}] openDetail={opened} 현재가={info['now']} 밴드={info['band'][:140]}")
            print("   몰:", info["malls"][:3])
        b.close()
    print("FAILS:", fails)
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
