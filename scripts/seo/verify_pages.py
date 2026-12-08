#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""생성된 SEO 페이지 정적 검수 — 데이터·메타·링크·구조화 데이터를 전수 확인합니다."""
import json
import os
import re
import sys
from html.parser import HTMLParser
from urllib.parse import urlparse, unquote

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "seo_preview")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import zone_content as ZC  # noqa: E402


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
        self.tr = 0
        self.tbody_rows = 0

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
        elif tag == "tr":
            self.tr += 1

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
    return p, errs, types, txt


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
    # 앱 본체·정적 자산은 저장소 루트에 있음
    p2 = os.path.join(ROOT, path.lstrip("/"))
    return os.path.exists(p2) or os.path.exists(os.path.join(p2, "index.html"))


def main():
    stores = json.load(open(os.path.join(ROOT, "data/stores.json"), encoding="utf-8"))["stores"]
    by_zone, by_id = {}, {}
    for s in stores:
        by_zone.setdefault(s["zone"], []).append(s)
        by_id[s["id"]] = s
    manifest = json.load(open(os.path.join(OUT, "manifest.json"), encoding="utf-8"))
    mzone = {z["zone"]: z for z in manifest["zones"]}
    deals = json.load(open(os.path.join(OUT, "seo-deals.json"), encoding="utf-8"))["deals"]
    sm = open(os.path.join(OUT, "sitemap.xml"), encoding="utf-8").read()
    sm_urls = set(re.findall(r"<loc>(.*?)</loc>", sm))

    problems = []
    pages = []
    for zone, slug in ZC.SLUGS.items():
        rel = f"/spot/{slug}/"
        path = os.path.join(OUT, "spot", slug, "index.html")
        pages.append((path, rel, "spot", slug))
    for slug, v in deals.items():
        if not v.get("ok") or len(v["malls"]) < 2:
            continue
        pages.append((os.path.join(OUT, "deal", slug, "index.html"), f"/deal/{slug}/", "deal", slug))
    pages.append((os.path.join(OUT, "spot/index.html"), "/spot/", "hub", "spot"))
    pages.append((os.path.join(OUT, "deal/index.html"), "/deal/", "hub", "deal"))

    total_rows = 0
    for path, rel, kind, slug in pages:
        if not os.path.exists(path):
            problems.append(f"[없음] {rel}")
            continue
        p, errs, types, txt = check_page(path, rel)
        if errs:
            problems.append(f"[{rel}] " + " / ".join(errs))
        # sitemap 포함
        if ("https://kidultdrop.com" + rel) not in sm_urls:
            problems.append(f"[사이트맵 누락] {rel}")
        # 내부 링크 검사
        bad = [h for h in p.hrefs if h.startswith("/") and not exists(h)]
        bad = [h for h in bad if not h.startswith("/?")]
        if bad:
            problems.append(f"[깨진 내부링크] {rel}: {sorted(set(bad))[:5]}")
        if kind == "spot":
            zone = [zz["zone"] for zz in ZC.ZONES if ZC.SLUGS[zz["zone"]] == slug][0]
            expect = mzone[zone]["count"]
            # 표의 데이터 행 수 = 첫 tr(헤더) 제외
            # 매장 카드 수 = 데이터 매장 수
            src0 = open(path, encoding="utf-8").read()
            rows = len(re.findall(r'<li class="shop" ', src0))
            total_rows += rows
            if rows != expect:
                problems.append(f"[매장 수 불일치] {rel}: 카드 {rows}개 vs 데이터 {expect}곳")
            # 매장 id가 모두 그 zone 소속인지
            ids = re.findall(r'beta=map&amp;store=([a-z0-9_\-]+)"', src0)
            wrong = [i for i in ids if i in by_id and by_id[i]["zone"] != zone]
            if wrong:
                problems.append(f"[다른 지역 매장 섞임] {rel}: {wrong[:3]}")
            if len(ids) != expect or set(ids) != set(mzone[zone]["ids"]):
                problems.append(f"[매장 링크 불일치] {rel}: {len(ids)} vs {expect}")
            # 원본 데이터의 모든 매장이 페이지에 있거나, 같은 주소 중복으로 합쳐졌는지
            merged = manifest["merged"]
            for s in by_zone.get(zone, []):
                if s["id"] in ids:
                    continue
                kept = merged.get(s["id"])
                if kept and kept in ids and (norm(by_id[kept]["addr"]) == norm(s["addr"])
                                             or (s.get("tel") and s.get("tel") == by_id[kept].get("tel"))):
                    continue
                problems.append(f"[누락 매장] {rel}: {s['name']} {s['addr']}")
            # 같은 매장 이름 중복
            names = re.findall(r'class="shop-name"[^>]*>([^<]+)<', src0)
            if len(names) != len(set(names)):
                dup = [n for n in set(names) if names.count(n) > 1]
                problems.append(f"[같은 표기 중복] {rel}: {dup[:4]}")
        if kind == "deal":
            src = open(path, encoding="utf-8").read()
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
        if kind != "hub" and "FAQPage" not in types:
            problems.append(f"[FAQ 구조화 데이터 없음] {rel}")
        if "BreadcrumbList" not in types:
            problems.append(f"[Breadcrumb 없음] {rel}")

    # 사이트맵에 있으나 파일이 없는 URL
    for u in sm_urls:
        path = urlparse(u).path
        if not exists(path):
            problems.append(f"[사이트맵 URL 404] {u}")

    print(f"검사 페이지 {len(pages)}개 / 동네 표 행 합계 {total_rows} / 사이트맵 {len(sm_urls)}개")
    if problems:
        print(f"\n문제 {len(problems)}건:")
        for x in problems[:60]:
            print(" -", x)
    else:
        print("문제 0건")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
