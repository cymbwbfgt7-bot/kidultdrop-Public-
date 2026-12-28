#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GSC 제품 스니펫 경고(highPrice·offerCount 누락) 전수 점검·보정.

2026-12-28 Google Search Console '제품 스니펫 구조화된 데이터 문제' 메일:
  · 'highPrice' 입력란이 누락되었습니다. (경로: 'offers')
  · 'offerCount' 입력란이 누락되었습니다. (경로: 'offers')

배포되는 정적 HTML 전체를 훑어 모든 AggregateOffer 가
  priceCurrency=KRW · lowPrice(정수) · highPrice(정수, >= lowPrice) · offerCount(정수, >=1)
를 갖추는지 검사합니다.

  python3 scripts/seo/fix_offer_fields.py --check   # 전수 검증(수정 없음, 누락 시 exit 1)
  python3 scripts/seo/fix_offer_fields.py --fix     # /p/{카테고리} 허브 ItemList 보정 후 검증

/fix 가 고치는 곳
  · /p/lego/ · /p/gundam/ · /p/figure/ · /p/gacha/ · /p/card/ · /p/char/ · /p/game/ · /p/pc/ · /p/hobby/
    카테고리 허브의 ItemList 안 Product > AggregateOffer (12-27 ItemList 패치 때 lowPrice 만 들어갔음).
  값은 같은 상품의 개별 페이지(/p/{slug}/)에 이미 렌더된 AggregateOffer 의 highPrice·offerCount 를
  그대로 가져옵니다(새 가격을 지어내지 않음, lowPrice 가 다르면 중단).
  /ip/ 8종은 .scratch/ip1227/gen_ip.py 가 실측 검색 데이터(search_*.json)의 high·offerCount 로 생성합니다.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE = "https://kidultdrop.com"
HUB_CATS = {"lego", "gundam", "figure", "gacha", "card", "char", "game", "pc", "hobby"}
SKIP_DIRS = {".git", ".scratch", ".wrangler", "node_modules", "seo_preview", "preview",
             "shots", "qa", "browser", "miniapp", "downloads"}
LD_RE = re.compile(r'(<script[^>]*type=["\']application/ld\+json["\'][^>]*>)(.*?)(</script>)', re.S)


def walk_files():
    out = []
    for dp, dn, fn in os.walk(ROOT):
        rel = os.path.relpath(dp, ROOT)
        top = rel.split(os.sep)[0]
        if top in SKIP_DIRS:
            dn[:] = []
            continue
        dn[:] = [d for d in dn if d not in SKIP_DIRS]
        for f in fn:
            if f.endswith(".html"):
                out.append(os.path.join(dp, f))
    return sorted(out)


def nodes(o):
    if isinstance(o, dict):
        yield o
        for v in o.values():
            yield from nodes(v)
    elif isinstance(o, list):
        for v in o:
            yield from nodes(v)


def is_int(v):
    return isinstance(v, int) and not isinstance(v, bool)


def offer_problems(n):
    bad = []
    if n.get("priceCurrency") != "KRW":
        bad.append("priceCurrency")
    lo = n.get("lowPrice")
    if not is_int(lo) or lo <= 0:
        bad.append("lowPrice")
    hi = n.get("highPrice")
    if not is_int(hi) or (is_int(lo) and hi < lo) or hi <= 0:
        bad.append("highPrice")
    oc = n.get("offerCount")
    if not is_int(oc) or oc < 1:
        bad.append("offerCount")
    return bad


def product_offers(slug):
    """개별 상품 페이지 /p/{slug}/ 의 Product > offers 를 읽습니다."""
    p = os.path.join(ROOT, "p", slug, "index.html")
    if not os.path.exists(p):
        return None
    h = open(p, encoding="utf-8").read()
    for m in LD_RE.finditer(h):
        try:
            d = json.loads(m.group(2))
        except Exception:  # noqa: BLE001
            continue
        if isinstance(d, dict) and d.get("@type") == "Product":
            off = d.get("offers")
            if isinstance(off, dict) and off.get("@type") == "AggregateOffer":
                return off
    return None


def check():
    files = walk_files()
    total_files = 0
    total_agg = 0
    bad_pages = []
    for p in files:
        h = open(p, encoding="utf-8", errors="ignore").read()
        if "AggregateOffer" not in h:
            continue
        total_files += 1
        rel = "/" + os.path.relpath(p, ROOT).replace(os.sep, "/")
        for m in LD_RE.finditer(h):
            try:
                d = json.loads(m.group(2))
            except Exception as ex:  # noqa: BLE001
                bad_pages.append((rel, "parse:" + str(ex)[:60]))
                continue
            for n in nodes(d):
                if isinstance(n, dict) and n.get("@type") == "AggregateOffer":
                    total_agg += 1
                    bad = offer_problems(n)
                    if bad:
                        bad_pages.append((rel, ",".join(bad)))
    print(f"HTML {len(files)}장 중 AggregateOffer 있는 페이지 {total_files}장 · AggregateOffer 노드 {total_agg}개")
    print(f"누락·오류 {len(bad_pages)}건")
    for rel, msg in bad_pages[:20]:
        print("  ", rel, msg)
    return len(bad_pages)


def fix_hubs():
    changed = 0
    for cat in sorted(HUB_CATS):
        hp = os.path.join(ROOT, "p", cat, "index.html")
        if not os.path.exists(hp):
            continue
        h = open(hp, encoding="utf-8").read()
        blocks = list(LD_RE.finditer(h))
        new_h = h
        delta = 0
        for m in reversed(blocks):
            try:
                d = json.loads(m.group(2))
            except Exception:  # noqa: BLE001
                continue
            if not (isinstance(d, dict) and d.get("@type") == "ItemList"):
                continue
            touched = False
            for e in d.get("itemListElement") or []:
                it = e.get("item") or {}
                off = it.get("offers")
                if not (isinstance(off, dict) and off.get("@type") == "AggregateOffer"):
                    continue
                if not offer_problems(off):
                    continue
                url = it.get("url") or e.get("url") or ""
                slug = url.rstrip("/").split("/")[-1]
                po = product_offers(slug)
                if not po:
                    raise SystemExit(f"[중단] {cat} 허브 {slug} 상품 페이지 offers 없음")
                if po.get("lowPrice") != off.get("lowPrice"):
                    raise SystemExit(f"[중단] {cat} 허브 {slug} lowPrice 불일치 "
                                     f"({off.get('lowPrice')} vs 상품 페이지 {po.get('lowPrice')})")
                if not is_int(po.get("highPrice")) or po["highPrice"] < po["lowPrice"]:
                    raise SystemExit(f"[중단] {slug} 상품 페이지 highPrice 이상")
                if not is_int(po.get("offerCount")) or po["offerCount"] < 1:
                    raise SystemExit(f"[중단] {slug} 상품 페이지 offerCount 이상")
                # 같은 상품의 상품 페이지 AggregateOffer 에서 실제 값만 복사합니다.
                new_off = {"@type": "AggregateOffer", "priceCurrency": off.get("priceCurrency", "KRW"),
                           "lowPrice": off["lowPrice"], "highPrice": po["highPrice"],
                           "offerCount": po["offerCount"]}
                for k, v in off.items():
                    if k not in new_off:
                        new_off[k] = v
                it["offers"] = new_off
                touched = True
            if touched:
                body = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
                new_h = new_h[:m.start(2)] + body + new_h[m.end(2):]
                delta += 1
                changed += 1
        if new_h != h:
            open(hp, "w", encoding="utf-8").write(new_h)
            print(f"  patched p/{cat}/index.html (ItemList {delta}개)")
    print(f"보정한 ItemList 블록 {changed}개")


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "--check"
    if mode == "--fix":
        fix_hubs()
    n = check()
    sys.exit(1 if n else 0)
