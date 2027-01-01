#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""표준 RSS 2.0 `rss.xml` 생성 — 키덜트드롭 (2027-01-01 신설).

네이버 서치어드바이저 > 요청 > RSS 제출 용 피드입니다. 대상은 `sitemap.xml` 에 있고 실제 페이지의
로봇 메타가 색인 허용(`index`, `noindex` 아님)인 **최신 고가치 페이지 최대 50개**만 고릅니다.

  우선순위(고정):
    1) /report/2027-01/ · /price/* · /cal/2027-01/ · /cal/gacha/ · /cal/jan-2027-summary/
    2) /spot/* 주요 허브 (동네·지역 허브 — 개별 매장 /spot/kd_* · /spot/all/ 제외)
    3) /guide/* 최신 편 (sitemap <lastmod> 최신순)
  같은 순위 안에서는 <lastmod> 최신 → sitemap 순서. 최종 피드는 <pubDate> 최신순.

각 <item>: 실제 페이지 <title> · <link> · <guid isPermaLink="true"> · <description>(실제 meta description) ·
<pubDate>(RFC 822, sitemap <lastmod> 의 KST 00:00). 없는 값은 지어내지 않고 그 항목을 건너뜁니다.

사용:
  python3 scripts/seo/build_rss.py            # rss.xml 생성 (내용이 같으면 변경 없음)
  python3 scripts/seo/build_rss.py --check    # rss.xml 이 최신인지 확인 (다르면 exit 1)
"""
import argparse
import datetime
import email.utils
import html
import os
import re
import sys
import urllib.parse
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SITEMAP = os.path.join(ROOT, "sitemap.xml")
OUT = os.path.join(ROOT, "rss.xml")

SITE = "https://kidultdrop.com"
FEED_TITLE = "키덜트드롭"
FEED_DESC = ("레고·피규어·트레이딩 카드·치이카와 최저가를 중고 3사와 배송비 포함으로 비교하고, "
             "전국 성지 지도와 발매 일정까지 한눈에.")
FEED_LANG = "ko"
MAX_ITEMS = 50
KST = datetime.timezone(datetime.timedelta(hours=9))
SITEMAP_NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}

# 1순위 중에도 순서: 리포트 → 실측 가격 허브 → 발매 일정
CAL_CORE = ("/cal/2027-01/", "/cal/gacha/", "/cal/jan-2027-summary/")


def rank_of(path):
    """고가치 페이지 순위 (0이 가장 높음). None 이면 피드 대상이 아닙니다."""
    if path == "/report/2027-01/":
        return 0
    if path.startswith("/price/") and path != "/price/":
        return 1
    if path in CAL_CORE:
        return 2
    if (path.startswith("/spot/") and path not in ("/spot/", "/spot/all/")
            and not path.startswith("/spot/kd_") and path.count("/") == 3):
        return 3
    if re.match(r"^/guide/[a-z0-9-]+/$", path):
        return 4
    return None


def parse_sitemap():
    tree = ET.parse(SITEMAP)
    out = []
    for u in tree.getroot().findall("s:url", SITEMAP_NS):
        loc = (u.findtext("s:loc", default="", namespaces=SITEMAP_NS) or "").strip()
        lastmod = (u.findtext("s:lastmod", default="", namespaces=SITEMAP_NS) or "").strip()
        if not loc.startswith(SITE + "/"):
            continue
        path = urllib.parse.urlparse(loc).path or "/"
        out.append({"loc": loc, "path": path, "lastmod": lastmod})
    return out


def page_file(path):
    if path == "/":
        return os.path.join(ROOT, "index.html")
    return os.path.join(ROOT, path.strip("/"), "index.html")


def clean(s):
    return re.sub(r"\s+", " ", html.unescape(s or "")).strip()


def page_meta(path):
    """실제 HTML 의 <title> · meta description · robots. noindex 이면 None."""
    fp = page_file(path)
    if not os.path.exists(fp):
        return None
    t = open(fp, encoding="utf-8", errors="replace").read()
    rm = re.search(r'<meta[^>]*name=["\']robots["\'][^>]*content=["\']([^"\']*)["\']', t, re.I)
    if not rm or "noindex" in rm.group(1).lower() or "index" not in rm.group(1).lower():
        return None
    tm = re.search(r"<title[^>]*>(.*?)</title>", t, re.S | re.I)
    dm = (re.search(r'<meta[^>]*name=["\']description["\'][^>]*content=["\']([^"\']*)["\']', t, re.I)
          or re.search(r'<meta[^>]*content=["\']([^"\']*)["\'][^>]*name=["\']description["\']', t, re.I))
    title = clean(tm.group(1)) if tm else ""
    desc = clean(dm.group(1)) if dm else ""
    if not title or not desc:
        return None
    return {"title": title, "description": desc, "robots": rm.group(1).strip()}


def parse_lastmod_pubdate(lastmod):
    """sitemap <lastmod> → (datetime KST, RFC 822 문자열). 날짜만 있으면 KST 00:00."""
    s = (lastmod or "").strip()
    if not s:
        return None, None
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?", s)
    if not m:
        return None, None
    y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
    hh = int(m.group(4) or 0)
    mm = int(m.group(5) or 0)
    ss = int(m.group(6) or 0)
    dt = datetime.datetime(y, mo, d, hh, mm, ss, tzinfo=KST)
    return dt, email.utils.format_datetime(dt)


def select_items():
    rows = parse_sitemap()
    cands = []
    for idx, r in enumerate(rows):
        rank = rank_of(r["path"])
        if rank is None:
            continue
        meta = page_meta(r["path"])
        if not meta:
            continue
        dt, pub = parse_lastmod_pubdate(r["lastmod"])
        if dt is None:
            continue
        cands.append({**r, **meta, "rank": rank, "dt": dt, "pub": pub, "order": idx})
    # 1) 고가치 순위 → 같은 순위 안 최신 lastmod → sitemap 순서
    cands.sort(key=lambda c: (c["rank"], -c["dt"].timestamp(), c["order"]))
    picked = cands[:MAX_ITEMS]
    # 2) 최종 피드는 최신 pubDate → 높은 순위 → sitemap 순서
    picked.sort(key=lambda c: (-c["dt"].timestamp(), c["rank"], c["order"]))
    return picked, len(cands)


def build_xml(items):
    last_build = max(it["dt"] for it in items) if items else datetime.datetime.now(KST)
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        "<channel>",
        f"  <title>{escape(FEED_TITLE)}</title>",
        f"  <link>{escape(SITE + '/')}</link>",
        f"  <description>{escape(FEED_DESC)}</description>",
        f"  <language>{escape(FEED_LANG)}</language>",
        f"  <lastBuildDate>{escape(email.utils.format_datetime(last_build))}</lastBuildDate>",
        f'  <atom:link href="{escape(SITE + "/rss.xml")}" rel="self" type="application/rss+xml" />',
    ]
    for it in items:
        lines += [
            "  <item>",
            f"    <title>{escape(it['title'])}</title>",
            f"    <link>{escape(it['loc'])}</link>",
            f'    <guid isPermaLink="true">{escape(it["loc"])}</guid>',
            f"    <description>{escape(it['description'])}</description>",
            f"    <pubDate>{escape(it['pub'])}</pubDate>",
            "  </item>",
        ]
    lines += ["</channel>", "</rss>", ""]
    return "\n".join(lines)


def validate(xml_text, items):
    root = ET.fromstring(xml_text.encode("utf-8"))
    assert root.tag == "rss" and root.attrib.get("version") == "2.0", "RSS 2.0 루트 아님"
    ch = root.find("channel")
    assert ch is not None and ch.findtext("title") and ch.findtext("link") and ch.findtext("description")
    xml_items = ch.findall("item")
    assert len(xml_items) == len(items) and 0 < len(xml_items) <= MAX_ITEMS, f"item {len(xml_items)}개"
    seen = set()
    for node in xml_items:
        loc = node.findtext("link") or ""
        assert loc.startswith(SITE + "/") and loc not in seen, f"중복/이상 link: {loc}"
        seen.add(loc)
        assert node.findtext("title") and node.findtext("description") and node.findtext("pubDate")
        guid = node.find("guid")
        assert guid is not None and guid.attrib.get("isPermaLink") == "true" and guid.text == loc
        # RFC 822 확인
        email.utils.parsedate_to_datetime(node.findtext("pubDate"))
    return len(xml_items)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="rss.xml 이 최신인지만 확인 (exit 1 = 낡음)")
    args = ap.parse_args()

    items, ncand = select_items()
    if not items:
        print("FAIL — rss.xml 에 넣을 색인 페이지가 없습니다")
        sys.exit(1)
    text = build_xml(items)
    n = validate(text, items)

    if args.check:
        cur = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
        if cur != text:
            print("FAIL — rss.xml 이 최신이 아닙니다 (python3 scripts/seo/build_rss.py 를 실행하세요)")
            sys.exit(1)
        print(f"OK — rss.xml 최신 ({n} items)")
        return

    cur = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
    if cur == text:
        print(f"변경 없음 — rss.xml 최신 ({n} items)")
        return
    open(OUT, "w", encoding="utf-8", newline="\n").write(text)
    latest = items[0]
    print(f"rss.xml 생성 — {n} items (후보 {ncand}) · 최신 {latest['pub']} {latest['loc']}")


if __name__ == "__main__":
    main()
