#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""키덜트존(/zone/) 검수 — 정적 + 390px 렌더.

  python3 scripts/seo/verify_zone.py          # 정적 검사 + 표본 화면 검사
  python3 scripts/seo/verify_zone.py --static # 정적 검사만

정적: title·description 길이, canonical, h1 1개, JSON-LD 파싱, 내부 링크·이미지 파일 존재,
      사이트맵 등록, 경쟁사(에누리·다나와) 링크 없음, '키덜트 전용 소셜미디어' 문구.
렌더: 390px 가로 넘침 0, 콘솔 에러 0, 깨진 이미지 0, 스크린샷 shots/seo/zone-*.png
"""
import glob
import html
import json
import os
import re
import sys
from html.parser import HTMLParser
from urllib.parse import urlparse, unquote

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "seo_preview")
ZONE = os.path.join(OUT, "zone")
SITE = "https://kidultdrop.com"
PORT = 8821
SHOTS = os.path.join(ROOT, "shots", "seo")


class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = ""
        self.desc = ""
        self.canonical = ""
        self.h1 = 0
        self.imgs = []
        self.hrefs = []
        self.ld = []
        self._in_title = False
        self._in_ld = False
        self._ld_buf = ""

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self._in_title = True
        elif tag == "meta" and a.get("name") == "description":
            self.desc = a.get("content") or ""
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href") or ""
        elif tag == "h1":
            self.h1 += 1
        elif tag == "img":
            self.imgs.append(a.get("src") or "")
        elif tag == "a":
            self.hrefs.append(a.get("href") or "")
        elif tag == "script" and (a.get("type") or "") == "application/ld+json":
            self._in_ld = True
            self._ld_buf = ""

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        elif tag == "script" and self._in_ld:
            self._in_ld = False
            self.ld.append(self._ld_buf)

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._in_ld:
            self._ld_buf += data


def local_target(path):
    p = unquote(urlparse(path).path)
    if p.endswith("/"):
        p += "index.html"
    for base in (OUT, ROOT):
        f = os.path.join(base, p.lstrip("/"))
        if os.path.isfile(f):
            return f
    return ""


def static_checks():
    files = sorted(glob.glob(os.path.join(ZONE, "**", "index.html"), recursive=True))
    hrefs_all = set()
    for f in files:
        p = P()
        p.feed(open(f, encoding="utf-8").read())
        for h in p.hrefs:
            if h.startswith("/"):
                hrefs_all.add(h)
    problems = []
    sitemap = open(os.path.join(OUT, "sitemap.xml"), encoding="utf-8").read()
    locs = set(re.findall(r"<loc>([^<]+)</loc>", sitemap))
    for f in files:
        rel = "/" + os.path.relpath(f, OUT).replace(os.sep, "/")
        url = rel.replace("/index.html", "/")
        p = P()
        p.feed(open(f, encoding="utf-8").read())
        if not (12 <= len(p.title) <= 75):
            problems.append(f"[title 길이 {len(p.title)}] {url}")
        if not (50 <= len(p.desc) <= 160):
            problems.append(f"[description 길이 {len(p.desc)}] {url}")
        if p.canonical != SITE + url:
            problems.append(f"[canonical] {url} → {p.canonical}")
        if p.h1 != 1:
            problems.append(f"[h1 {p.h1}개] {url}")
        if SITE + url not in locs:
            problems.append(f"[사이트맵 누락] {url}")
        for raw in p.imgs:
            if not raw:
                problems.append(f"[img src 없음] {url}")
            elif raw.startswith("/"):
                if not local_target(raw):
                    problems.append(f"[이미지 없음] {url} {raw}")
        for raw in p.hrefs:
            if not raw:
                problems.append(f"[빈 href] {url}")
                continue
            if re.match(r"^https?://", raw, re.I):
                if re.search(r"(^|\.)(enuri\.com|enuri\.info|danawa\.com)", raw):
                    problems.append(f"[경쟁사 링크] {url} {raw}")
                continue
            if raw.startswith(("tel:", "mailto:", "#")):
                continue
            target = local_target(raw)
            if not target:
                # 앱(index.html) 안의 쿼리 딥링크는 파일이 아니라 라우트라 통과
                if urlparse(raw).path in ("/", ""):
                    continue
                problems.append(f"[내부 링크 없음] {url} → {raw}")
        for block in p.ld:
            try:
                json.loads(block)
            except Exception as exc:
                problems.append(f"[JSON-LD 오류] {url} {exc}")

    hub = open(os.path.join(ZONE, "index.html"), encoding="utf-8").read()
    for phrase in ("키덜트 전용 소셜미디어", "덕질 SNS", "장식장 자랑"):
        if phrase not in hub:
            problems.append(f"[허브 문구 없음] {phrase}")
    posts = [f for f in files if re.search(r"/zone/gal-[^/]+/index\.html$", f)]
    for f in posts:
        body = open(f, encoding="utf-8").read()
        if "키덜트 전용 소셜미디어" not in body:
            problems.append(f"[글 페이지 문구 없음] {f}")
    print(f"검수 페이지 {len(files)}개 (허브 1 · 카테고리 {len(files) - len(posts) - 1} · 글 {len(posts)})")
    print(f"사이트맵 /zone/ URL {sum(1 for u in locs if '/zone/' in u)}개")
    if problems:
        print(f"\n문제 {len(problems)}건:")
        for x in problems[:60]:
            print(" -", x)
        return len(problems)
    print("문제 0건")
    return 0


def render_checks():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import preview_env
    # 새 사진(img/gallery)이 미리보기 사본에 없으면 채웁니다.
    src = os.path.join(ROOT, "img", "gallery")
    dst = os.path.join(OUT, "img", "gallery")
    if os.path.isdir(src):
        os.makedirs(dst, exist_ok=True)
        for name in os.listdir(src):
            d = os.path.join(dst, name)
            if not os.path.exists(d):
                import shutil
                shutil.copy2(os.path.join(src, name), d)
    httpd = preview_env.serve(PORT)
    base = f"http://127.0.0.1:{PORT}"
    os.makedirs(SHOTS, exist_ok=True)
    posts = sorted(glob.glob(os.path.join(ZONE, "gal-*", "index.html")))
    sample = ([f"/zone/", "/zone/figure/", "/zone/lego/", "/zone/gacha/"]
              + ["/zone/" + os.path.basename(os.path.dirname(f)) + "/" for f in posts[:3]])
    problems = []
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                            has_touch=True, device_scale_factor=2)
        for path in sample:
            page = ctx.new_page()
            errs, imgs = [], []
            page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda exc: errs.append(str(exc)))
            resp = page.goto(base + path, wait_until="load", timeout=30000)
            page.wait_for_timeout(300)
            # lazy 이미지는 스크롤해야 받아집니다 — 끝까지 내려 받은 뒤 깨짐을 셉니다.
            height = page.evaluate("() => document.body.scrollHeight")
            y = 0
            while y < height:
                y += 700
                page.evaluate(f"window.scrollTo(0,{y})")
                page.wait_for_timeout(120)
            page.wait_for_timeout(1500)
            imgs = page.evaluate(
                "() => Array.from(document.images).map(i => ({src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0}))")
            broken = [i["src"] for i in imgs if not i["ok"]]
            overflow = page.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
            if not resp or resp.status != 200:
                problems.append(f"[HTTP {resp.status if resp else '?'}] {path}")
            if broken:
                problems.append(f"[깨진 이미지 {len(broken)}] {path} {broken[:2]}")
            if overflow > 1:
                problems.append(f"[가로 넘침 {overflow}px] {path}")
            if errs:
                problems.append(f"[콘솔 에러] {path} {errs[:2]}")
            name = "zone-" + path.strip("/").replace("/", "-").replace("zone", "hub") + "-390.png"
            page.evaluate("window.scrollTo(0,0)")
            page.wait_for_timeout(200)
            page.screenshot(path=os.path.join(SHOTS, name), full_page=(path == "/zone/"))
            page.close()
        b.close()
    httpd.shutdown()
    print(f"렌더 검사 {len(sample)}개 URL · 스크린샷 shots/seo/zone-*-390.png")
    if problems:
        print(f"\n문제 {len(problems)}건:")
        for x in problems:
            print(" -", x)
        return len(problems)
    print("문제 0건")
    return 0


def main():
    n = static_checks()
    if "--static" not in sys.argv:
        n += render_checks()
    return 1 if n else 0


if __name__ == "__main__":
    sys.exit(main())
