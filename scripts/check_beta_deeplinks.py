#!/usr/bin/env python3
"""SEO 딥링크 회귀 검사 — 병합 뒤에도 map/zone·sort/sku 진입이 그대로인지 로컬에서 확인합니다.

  LD_LIBRARY_PATH=/workspace/.kdlibs/root/usr/lib/x86_64-linux-gnu \
  FONTCONFIG_FILE=/workspace/fontsconf/fonts.conf python3 scripts/check_beta_deeplinks.py
"""
from __future__ import annotations

import asyncio
import json
import os
import subprocess
import sys
import time
import urllib.parse
import urllib.request

from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get("KD_PORT", "8112"))
BASE = f"http://127.0.0.1:{PORT}"

CASES = [
    {
        "name": "지도 딥링크(?tab=map&zone=홍대·연남·합정)",
        "path": "/?beta=map&tab=map&area=%EC%84%9C%EC%9A%B8&zone=%ED%99%8D%EB%8C%80%C2%B7%EC%97%B0%EB%82%A8%C2%B7%ED%95%A9%EC%A0%95",
        "check": """() => {
          const on = document.documentElement.classList.contains('map-mode');
          const sec = document.getElementById('kdMap');
          const open = !!(sec && sec.classList.contains('open'));
          const z = document.getElementById('kdMapZones');
          const onZone = z ? (z.querySelector('.kdmap-f.zone.on') || {}).textContent : '';
          const r = document.getElementById('kdMapRegions');
          const onRegion = r ? (r.querySelector('.kdmap-f.on[data-region]') || {}).textContent : '';
          const list = document.querySelectorAll('#kdMapList .kdlist-row, #kdMapList .kdmap-row, #kdMapList article, #kdMapList li');
          return { mapMode: on, open, region: (onRegion || '').trim(), zone: (onZone || '').trim(), rows: list.length };
        }""",
    },
    {
        "name": "최저가 딥링크(?q=레고 76345&sort=low&sku=148479540)",
        "path": "/?q=%EB%A0%88%EA%B3%A0%2076345&sort=low&sku=148479540",
        "check": """() => {
          const m = document.getElementById('detailModal');
          const open = !!(m && m.classList.contains('open'));
          const t = document.getElementById('detailTitle');
          const sort = document.getElementById('sort');
          const q = document.getElementById('q');
          const b = document.getElementById('detailBody');
          return { detailOpen: open, title: t ? t.textContent.trim().slice(0, 60) : '',
                   body: b ? b.innerText.replace(/\s+/g, ' ').trim().slice(0, 70) : '',
                   sort: sort ? sort.value : '', q: q ? q.value : '' };
        }""",
    },
    {
        "name": "공유 링크(?q=75453)",
        "path": "/?q=75453",
        "check": """() => {
          const m = document.getElementById('detailModal');
          const open = !!(m && m.classList.contains('open'));
          const t = document.getElementById('detailTitle');
          const body = document.getElementById('detailBody');
          return { detailOpen: open, title: t ? t.textContent.trim().slice(0, 60) : '',
                   hasImage: !!(body && body.querySelector('img')) };
        }""",
    },
    {
        "name": "일반 홈(딥링크 없음)",
        "path": "/",
        "check": """() => ({
          cards: document.querySelectorAll('.card').length,
          welcome: (() => { const w = document.getElementById('kdWelcome') || document.querySelector('.kdw'); return !!(w && w.classList.contains('open')); })(),
        })""",
    },
]


def find_chromium():
    return None


async def main() -> int:
    proc = subprocess.Popen(
        [sys.executable, os.path.join(ROOT, "preview", "server.py"), "--port", str(PORT)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    time.sleep(1.5)
    out = []
    fails = 0
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch()
            page = await browser.new_page(viewport={"width": 390, "height": 844})
            errs: list[str] = []
            page.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)[:200]))
            for case in CASES:
                errs.clear()
                await page.goto(BASE + case["path"], wait_until="load")
                await page.wait_for_timeout(4200)
                res = await page.evaluate(case["check"])
                res["errors"] = list(errs)
                out.append({"case": case["name"], **res})
            await browser.close()
    finally:
        proc.terminate()

    for row in out:
        print(json.dumps(row, ensure_ascii=False))
    if any(r.get("errors") for r in out):
        fails += 1
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
