#!/usr/bin/env python3
"""하위 칩별로 실서버(/api/search) 결과가 수정 후 몇 건 남는지 세어 봅니다.
0건이 되는 칩(상품이 사라진 칩)이 없는지 확인하는 용도."""
import json
import threading
import urllib.parse
import urllib.request
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 8799
SUBS = [
    ("pc", "그래픽카드", "그래픽카드"), ("pc", "CPU", "CPU"), ("pc", "메인보드", "메인보드"),
    ("pc", "램", "램"), ("pc", "SSD", "SSD"), ("pc", "파워", "파워"), ("pc", "쿨러", "쿨러"),
    ("pc", "케이스", "케이스"), ("pc", "모니터", "모니터"), ("pc", "키보드", "기계식 키보드"),
    ("pc", "마우스", "게이밍 마우스"), ("pc", "헤드셋", "게이밍 헤드셋"), ("pc", "노트북", "노트북"),
    ("decor", "모니터암·거치대", "모니터암"), ("decor", "데스크 조명", "데스크 조명"),
    ("decor", "데스크매트·정리", "데스크매트"), ("decor", "스피커·오디오", "데스크 스피커"),
    ("figure", "자동차", "토미카"), ("figure", "건담", "건담 프라모델"),
    ("card", "슬리브·용품", "카드 슬리브"), ("card", "스포츠카드", "파니니 NBA"),
    ("lego", "반지의 제왕", "레고 반지의 제왕"), ("lego", "포켓몬", "레고 포켓몬"),
    ("lego", "아이디어스", "레고 아이디어스"),
]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def api(q, cat):
    url = f"https://kidultdrop.com/api/search?q={urllib.parse.quote(q)}&cat={cat}&page=1"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def main():
    data = {}
    for cat, sub, q in SUBS:
        try:
            data[f"{cat}|{sub}"] = [x.get("title", "") for x in api(q, cat).get("items", [])]
        except Exception as e:
            data[f"{cat}|{sub}"] = []
            print("api fail", cat, sub, e)
    httpd = ThreadingHTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1200)
        for key, titles in data.items():
            cat, sub = key.split("|")
            passed = pg.evaluate(
                """([cat,sub,titles]) => titles.filter(t => { try { return matchesSub({title:t, cat, sub:'', malls:[]}, cat, sub, '전체'); } catch(e){ return false; } })""",
                [cat, sub, titles],
            )
            print(f"{cat}|{sub}: 전체 {len(titles)} → 남음 {len(passed)}  {passed[:2]}")
        b.close()
    httpd.shutdown()


if __name__ == "__main__":
    main()
