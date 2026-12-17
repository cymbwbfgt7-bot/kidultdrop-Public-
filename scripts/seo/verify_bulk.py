#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""확장 페이지(상품 /p/, 매장 /spot/{id}/, 허브) 검수.

  · 정적 검사: title·description 길이, canonical, h1 1개, JSON-LD 파싱, 가격 일치, 내부 링크
  · 사이트맵에 모든 페이지 포함 여부
  · 390px 렌더: 가로 넘침·깨진 이미지·콘솔 에러·본문 길이
  python3 scripts/seo/verify_bulk.py            # 정적 + 표본 렌더
  python3 scripts/seo/verify_bulk.py --all      # 전체 페이지 렌더(오래 걸림)
"""
import glob
import html
import json
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "seo_preview")
SHOTS = os.path.join(ROOT, "shots", "seo")
PORT = 8819
BASE = f"http://127.0.0.1:{PORT}"


def pages():
    out = []
    for kind in ("p", "spot", "deal"):
        for d in sorted(glob.glob(os.path.join(OUT, kind, "*", "index.html"))):
            slug = os.path.basename(os.path.dirname(d))
            out.append((f"/{kind}/{slug}/", d))
        hub = os.path.join(OUT, kind, "index.html")
        if os.path.exists(hub):
            out.append((f"/{kind}/", hub))
    return out


GROUP_HUBS = {"lego", "gundam", "figure", "gacha", "card", "char", "game", "pc", "hobby"}


def check_static():
    problems = []
    files = pages()
    store_ids = set()
    try:
        raw = json.load(open(os.path.join(ROOT, "data/stores.json"), encoding="utf-8"))
        store_ids = {s["id"] for s in raw.get("stores") or []}
    except Exception:  # noqa: BLE001
        pass
    sm = open(os.path.join(OUT, "sitemap.xml"), encoding="utf-8").read()
    locs = set(re.findall(r"<loc>(.*?)</loc>", sm))
    have = set()
    for url, path in files:
        h = open(path, encoding="utf-8").read()
        full = "https://kidultdrop.com" + url
        have.add(full)
        m = re.search(r"<title>(.*?)</title>", h)
        title = html.unescape(m.group(1)) if m else ""
        if not title or len(title) > 100:
            problems.append(f"[title {len(title)}] {url}")
        m = re.search(r'<meta name="description" content="(.*?)"', h)
        desc = html.unescape(m.group(1)) if m else ""
        if not (50 <= len(desc) <= 165):
            problems.append(f"[desc {len(desc)}] {url}")
        m = re.search(r'<link rel="canonical" href="(.*?)"', h)
        if not m or m.group(1) != full:
            problems.append(f"[canonical] {url} → {m.group(1) if m else 'none'}")
        if h.count("<h1") != 1:
            problems.append(f"[h1 {h.count('<h1')}] {url}")
        for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S):
            try:
                json.loads(block)
            except Exception as ex:  # noqa: BLE001
                problems.append(f"[jsonld] {url}: {ex}")
        if url.startswith("/p/") and url.strip("/").split("/")[-1] not in GROUP_HUBS:
            # 최저가 표기와 판매처 목록 첫 줄 금액이 같아야 합니다.
            m = re.search(r'class="pb-v">([\d,]+)원', h)
            m2 = re.search(r'data-total="(\d+)"', h)
            if not m or not m2 or int(m.group(1).replace(",", "")) != int(m2.group(1)):
                problems.append(f"[가격 불일치] {url} {m.group(1) if m else '-'} vs {m2.group(1) if m2 else '-'}")
            if "판매처" not in h:
                problems.append(f"[판매처 없음] {url}")
        if url.startswith("/spot/") and url.strip("/").split("/")[-1] in store_ids and "LocalBusiness" not in h:
            problems.append(f"[LocalBusiness 없음] {url}")
    # 2026-12-17: 정보가 거의 없는 매장 페이지는 의도적으로 noindex + 사이트맵 제외입니다.
    # (가격·영업시간·전화·평점·도로명 주소가 모두 없는 곳만) 그 페이지만 누락 검사에서 뺍니다.
    noindex = set()
    for url, path in files:
        h = open(path, encoding="utf-8").read()
        if re.search(r'<meta name="robots" content="noindex', h):
            noindex.add("https://kidultdrop.com" + url)
    missing = [u for u in have if u not in locs and u not in noindex]
    for u in missing[:10]:
        problems.append(f"[사이트맵 누락] {u}")
    return problems, files, locs


def check_links(files):
    """페이지 안의 내부 링크가 실제 파일로 존재하는지."""
    problems = []
    targets = set()
    for _, path in files:
        h = open(path, encoding="utf-8").read()
        for href in re.findall(r'href="(/[^"#]*)"', h):
            if href.startswith("//"):
                continue
            p = href.split("?")[0]
            if not p.endswith("/"):
                continue  # 파일 링크(favicon 등)는 대상에서 제외
            targets.add(p)
    for p in sorted(targets):
        fp = os.path.join(OUT, p.lstrip("/"), "index.html")
        if not os.path.exists(fp):
            problems.append(f"[링크 404] {p}")
    return problems, len(targets)


def main():
    args = sys.argv[1:]
    problems, files, locs = check_static()
    lp, nlinks = check_links(files)
    problems += lp
    print(f"페이지 {len(files)}개, 사이트맵 {len(locs)} URL, 내부 링크 대상 {nlinks}개")

    os.makedirs(SHOTS, exist_ok=True)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import preview_env  # noqa: E402
    httpd = preview_env.serve(PORT)
    from playwright.sync_api import sync_playwright

    p_paths = [u for u, _ in files if u.startswith("/p/") and u != "/p/"]
    s_paths = [u for u, _ in files if u.startswith("/spot/") and u.count("/") == 3]
    if "--all" in args:
        sample = p_paths + s_paths
    else:
        step = max(len(p_paths) // 24, 1)
        sstep = max(len(s_paths) // 16, 1)
        sample = p_paths[::step][:24] + s_paths[::sstep][:16]
    sample += ["/deal/", "/spot/all/", "/spot/", "/spot/hongdae/", "/deal/lego-76345/"]

    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1")
        page = ctx.new_page()
        errs = []
        page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errs.append(str(e)))
        for u in sample:
            errs.clear()
            r = page.goto(BASE + u, wait_until="domcontentloaded", timeout=25000)
            if not r or r.status != 200:
                problems.append(f"[HTTP {r.status if r else 0}] {u}")
                continue
            info = page.evaluate("""() => ({
                sw: document.documentElement.scrollWidth, iw: window.innerWidth,
                bad: Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0).map(i => i.src),
                text: document.body.innerText.length,
                h1: document.querySelectorAll('h1').length,
                over: Array.from(document.querySelectorAll('*')).filter(el => { const cs = getComputedStyle(el); return el.scrollWidth > el.clientWidth + 2 && !['auto','scroll'].includes(cs.overflowX) && cs.textOverflow !== 'ellipsis' && cs.overflow !== 'hidden'; }).length
            })""")
            if info["sw"] > info["iw"] + 1:
                problems.append(f"[가로넘침 {info['sw']}>{info['iw']}] {u}")
            if info["bad"]:
                problems.append(f"[깨진 이미지 {len(info['bad'])}] {u}: {info['bad'][:2]}")
            if info["text"] < 1200:
                problems.append(f"[본문 짧음 {info['text']}] {u}")
            if info["h1"] != 1:
                problems.append(f"[h1 {info['h1']}] {u}")
            if info["over"]:
                problems.append(f"[요소 넘침 {info['over']}] {u}")
            if errs:
                problems.append(f"[콘솔에러] {u}: {errs[:2]}")
        shots = []
        for u, name in [(sample[0], "bulk-product-390"), (sample[min(6, len(sample) - 1)], "bulk-product2-390"),
                        (sample[len(p_paths[:24]) + 1], "spot-store-390"),
                        (sample[len(p_paths[:24]) + 5], "spot-store2-390"),
                        ("/deal/", "deal-hub-all-390"), ("/spot/all/", "spot-all-390")]:
            page.goto(BASE + u, wait_until="domcontentloaded")
            page.wait_for_timeout(350)
            fp = os.path.join(SHOTS, name + ".png")
            page.screenshot(path=fp, full_page=False)
            shots.append((u, fp))
        b.close()
    httpd.shutdown()

    print(f"렌더 확인 {len(sample)}개, 스크린샷 {len(shots)}장")
    for u, fp in shots:
        print("  ", os.path.relpath(fp, ROOT), "<-", u)
    if problems:
        print(f"\n문제 {len(problems)}건")
        for x in problems[:60]:
            print(" -", x)
        return 1
    print("문제 0건")
    return 0


if __name__ == "__main__":
    sys.exit(main())
