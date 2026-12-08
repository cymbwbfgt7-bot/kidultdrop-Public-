#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""생성된 SEO 페이지 정적 검수 — 4갈래(성지·최저가·중고·캘린더·꿀팁) 전수 확인.

  · 메타(title·description·canonical·OG)·h1·본문 길이·JSON-LD
  · 내부 링크 200(파일 존재)·사이트맵 등록·사이트맵 URL 파일 존재
  · 종류별 데이터 일치: 동네 매장 수, 판매처 가격 정렬, 중고 플랫폼 정렬,
    캘린더 발매 건수, 테마의 매장 수
"""
import json
import os
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from urllib.parse import urlparse, unquote

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "seo_preview")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import zone_content as ZC  # noqa: E402
import zone_auto as ZA  # noqa: E402


class P(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self.in_title = False
        self.meta = {}
        self.links = []
        self.hrefs = []
        self.text = []
        self.ld = []
        self.in_ld = False
        self.ld_buf = ""
        self.h1 = []
        self.in_h1 = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self.in_title = True
        elif tag == "meta":
            k = a.get("property") or a.get("name")
            if k:
                self.meta[k] = a.get("content", "")
        elif tag == "link":
            self.links.append(a)
            if a.get("href"):
                self.hrefs.append(a["href"])
        elif tag == "script" and a.get("type") == "application/ld+json":
            self.in_ld = True
            self.ld_buf = ""
        elif tag == "a" and a.get("href"):
            self.hrefs.append(a["href"])
        elif tag == "h1":
            self.in_h1 = True
            self.h1.append("")

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        elif tag == "script" and self.in_ld:
            self.in_ld = False
            self.ld.append(self.ld_buf)
        elif tag == "h1":
            self.in_h1 = False

    def handle_data(self, d):
        if self.in_title:
            self.title += d
        elif self.in_ld:
            self.ld_buf += d
        else:
            if self.in_h1 and self.h1:
                self.h1[-1] += d
            if d.strip():
                self.text.append(d.strip())


def norm(x):
    return re.sub(r"[\s\.\-\(\)\[\],·]", "", str(x or ""))


def exists(href):
    u = urlparse(href)
    if u.netloc and u.netloc != "kidultdrop.com":
        return True
    path = unquote(u.path)
    if path in ("", "/"):
        return os.path.exists(os.path.join(ROOT, "index.html"))
    p = os.path.join(OUT, path.lstrip("/"))
    if os.path.exists(p) or os.path.exists(os.path.join(p, "index.html")):
        return True
    p2 = os.path.join(ROOT, path.lstrip("/"))
    return os.path.exists(p2) or os.path.exists(os.path.join(p2, "index.html"))


def check_page(path, url_path):
    src = open(path, encoding="utf-8").read()
    p = P()
    p.feed(src)
    errs = []
    if not p.title.strip():
        errs.append("title 없음")
    if len(p.title) > 95:
        errs.append(f"title 김({len(p.title)}자)")
    if not p.meta.get("description"):
        errs.append("description 없음")
    d = p.meta.get("description", "")
    if not (50 <= len(d) <= 220):
        errs.append(f"description 길이 이상({len(d)})")
    can = [l.get("href") for l in p.links if l.get("rel") == "canonical"]
    if len(can) != 1:
        errs.append(f"canonical {len(can)}개")
    elif can[0] != "https://kidultdrop.com" + url_path:
        errs.append(f"canonical 불일치 {can[0]} != {url_path}")
    for k in ("og:title", "og:description", "og:url", "og:image", "og:type"):
        if not p.meta.get(k):
            errs.append(f"{k} 없음")
    if p.meta.get("og:url") and p.meta["og:url"] != "https://kidultdrop.com" + url_path:
        errs.append("og:url 불일치")
    if len(p.h1) != 1 or not p.h1[0].strip():
        errs.append(f"h1 {len(p.h1)}개")
    if len(p.text) < 120:
        errs.append(f"본문 텍스트 부족({len(p.text)} 조각)")
    txt = " ".join(p.text)
    if len(txt) < 1200:
        errs.append(f"본문 글자수 부족({len(txt)})")
    if re.search(r"\{(total|gacha|lego|figure|card)\}", txt):
        errs.append("치환 안 된 템플릿 변수")
    if "None" in txt or "undefined" in txt:
        errs.append("None/undefined 노출")
    if len(p.ld) < 2:
        errs.append(f"JSON-LD {len(p.ld)}개")
    types = []
    for block in p.ld:
        try:
            j = json.loads(block)
            types.append(j.get("@type"))
        except Exception as ex:  # noqa: BLE001
            errs.append(f"JSON-LD 파싱 실패: {ex}")
    return p, errs, types, txt, src


def collect_pages():
    """(파일경로, URL, 종류) — 파일 시스템 기준으로 전수 수집."""
    out = []

    def walk(kind):
        base = os.path.join(OUT, kind)
        if not os.path.isdir(base):
            return
        for name in sorted(os.listdir(base)):
            idx = os.path.join(base, name, "index.html")
            if os.path.isfile(idx):
                out.append((idx, f"/{kind}/{name}/", kind, name))
        hub = os.path.join(base, "index.html")
        if os.path.isfile(hub):
            out.append((hub, f"/{kind}/", "hub", kind))
    for k in ("spot", "deal", "used", "cal", "theme"):
        walk(k)
    return out


def main():
    stores_raw = json.load(open(os.path.join(ROOT, "data/stores.json"), encoding="utf-8"))["stores"]
    by_zone, by_id = {}, {}
    for s in stores_raw:
        by_zone.setdefault(s["zone"], []).append(s)
        by_id[s["id"]] = s
    manifest = json.load(open(os.path.join(OUT, "manifest.json"), encoding="utf-8"))
    merged = manifest.get("merged") or {}
    stores = [s for s in stores_raw if s["id"] not in merged]
    mzone = {z["zone"]: z for z in manifest["zones"]}
    deals = json.load(open(os.path.join(OUT, "seo-deals.json"), encoding="utf-8"))["deals"]
    used_raw = json.load(open(os.path.join(OUT, "seo-used.json"), encoding="utf-8"))["items"]
    used = {k: v for k, v in used_raw.items() if v.get("ok") and v.get("stats") and not v.get("loose") and v["stats"]["n"] >= 5}
    cal = json.load(open(os.path.join(ROOT, "data/calendar.json"), encoding="utf-8"))["cal"]
    sm = open(os.path.join(OUT, "sitemap.xml"), encoding="utf-8").read()
    sm_urls = set(re.findall(r"<loc>(.*?)</loc>", sm))

    pages = collect_pages()
    problems = []
    counts = Counter()

    for path, rel, kind, slug in pages:
        if not os.path.exists(path):
            problems.append(f"[없음] {rel}")
            continue
        p, errs, types, txt, src = check_page(path, rel)
        counts[kind] += 1
        if errs:
            problems.append(f"[{rel}] " + " / ".join(errs))
        if ("https://kidultdrop.com" + rel) not in sm_urls:
            problems.append(f"[사이트맵 누락] {rel}")
        bad = [h for h in p.hrefs if h.startswith("/") and not h.startswith("/?") and not exists(h)]
        if bad:
            problems.append(f"[깨진 내부링크] {rel}: {sorted(set(bad))[:5]}")
        if kind != "hub" and "FAQPage" not in types:
            problems.append(f"[FAQ 구조화 데이터 없음] {rel}")
        if "BreadcrumbList" not in types:
            problems.append(f"[Breadcrumb 없음] {rel}")

        if kind == "spot" and slug in ZC.SLUGS.values() or kind == "spot" and slug in ZA.EXTRA_SLUGS.values():
            zone = [zz["zone"] for zz in manifest["zones"] if zz["slug"] == slug][0]
            expect = mzone[zone]["count"]
            rows = len(re.findall(r'<li class="shop" ', src))
            if rows != expect:
                problems.append(f"[매장 수 불일치] {rel}: 카드 {rows}개 vs 데이터 {expect}곳")
            ids = re.findall(r'beta=map&amp;store=([a-z0-9_\-]+)"', src)
            wrong = [i for i in ids if i in by_id and by_id[i]["zone"] != zone]
            if wrong:
                problems.append(f"[다른 지역 매장 섞임] {rel}: {wrong[:3]}")
            if len(ids) != len(set(ids)):
                problems.append(f"[매장 링크 중복] {rel}")
            names = re.findall(r'class="shop-name"[^>]*>([^<]+)<', src)
            if len(names) != len(set(names)):
                dup = [n for n in set(names) if names.count(n) > 1]
                problems.append(f"[같은 표기 중복] {rel}: {dup[:4]}")
        if kind == "deal":
            prices = [int(x) for x in re.findall(r'data-total="(\d+)"', src)]
            v = deals[slug]
            if len(prices) < 2:
                problems.append(f"[판매처 부족] {rel}: {len(prices)}")
            elif prices != sorted(prices):
                problems.append(f"[가격 정렬] {rel}")

            def _fee(m):
                dd = str(m.get("delivery") or "")
                if "무료" in dd:
                    return 0
                mm = re.search(r"([\d,]+)\s*원", dd)
                return int(mm.group(1).replace(",", "")) if mm else 0

            if prices and prices[0] != min(_fee(m) + m["price"] for m in v["malls"]):
                problems.append(f"[최저가 불일치] {rel}")
        if kind == "used":
            v = used.get(slug)
            if not v:
                problems.append(f"[데이터 없는 중고 페이지] {rel}")
            else:
                totals = [int(x) for x in re.findall(r'class="mp" data-total="(\d+)"', src)]
                if totals != sorted(totals):
                    problems.append(f"[플랫폼 정렬] {rel}")
                if f"매물 {v['stats']['n']}건" not in txt:
                    problems.append(f"[매물 수 표기 불일치] {rel}")
                if "used=" not in src:
                    problems.append(f"[중고 딥링크 없음] {rel}")
                if v["label"] not in txt:
                    problems.append(f"[상품명 불일치] {rel}")
        if kind == "cal" and re.match(r"^\d{4}-\d{2}$", slug):
            expect = sum(1 for it in cal if str(it.get("d", "")).startswith(slug))
            rows = len(re.findall(r'<li class="cal">', src))
            if rows != expect:
                problems.append(f"[캘린더 건수 불일치] {rel}: {rows} vs 데이터 {expect}")
            if "cal=" not in src:
                problems.append(f"[캘린더 딥링크 없음] {rel}")
        if kind == "cal" and slug in ("lego", "gundam", "gacha", "kuji", "figure", "card", "game"):
            rows = len(re.findall(r'<li class="cal">', src))
            if rows < 5:
                problems.append(f"[캘린더 항목 부족] {rel}: {rows}")
        if kind == "theme":
            if "theme/" not in src:
                problems.append(f"[테마 링크 없음] {rel}")
            def _cats(s):
                raw = s.get("cats") or []
                out = [c for c in raw if c]
                if not out:
                    out = [s.get("cat") or "figure"]
                elif s.get("cat") and s["cat"] not in out:
                    out.insert(0, s["cat"])
                return out

            if slug == "kuji":
                expect = len([s for s in stores if "kuji" in _cats(s)])
                if f"{expect}곳" not in txt:
                    problems.append(f"[쿠지 매장 수 불일치] {rel}: 기대 {expect}")
            if slug == "card-shops":
                expect = len([s for s in stores if "card" in _cats(s)])
                if f"{expect}곳" not in txt:
                    problems.append(f"[카드 매장 수 불일치] {rel}: 기대 {expect}")

    for u in sm_urls:
        path = urlparse(u).path
        if not exists(path):
            problems.append(f"[사이트맵 URL 404] {u}")

    print(f"검사 페이지 {len(pages)}개 {dict(counts)} / 사이트맵 {len(sm_urls)}개")
    print(f"동네 {counts['spot']} · 최저가 {counts['deal']} · 중고 {counts['used']} · 캘린더 {counts['cal']} · 꿀팁 {counts['theme']}")
    if problems:
        print(f"\n문제 {len(problems)}건:")
        for x in problems[:80]:
            print(" -", x)
    else:
        print("문제 0건")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
