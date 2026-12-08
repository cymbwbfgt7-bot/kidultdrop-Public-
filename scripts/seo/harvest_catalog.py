#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""에누리 가격비교 카테고리 목록에서 상품 후보를 대량 수집합니다.

`https://price.enuri.com/list?category={id}` 페이지의 JSON-LD ItemList(40개)를 읽어
상품명·SKU·사진·최저가·최고가·판매처 수를 뽑습니다. 페이지당 40개라, 하위 카테고리를
넓게 훑어 500~1,000종 후보를 모읍니다.

  python3 scripts/seo/harvest_catalog.py            # 카테고리 트리 전체(이어받기)
  python3 scripts/seo/harvest_catalog.py 16442201   # 한 카테고리만

결과: data/seo_catalog.json
  {"generated_at": "...", "categories": {"16442201": {"name": "레고", "items": [...]}}}
"""
import json
import os
import re
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "data/seo_catalog.json")
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
SEED = "16442201"  # 레고 — 카테고리 내비게이션이 모두 들어 있는 페이지


def fetch(url, tries=3):
    last = None
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers={"user-agent": UA, "accept-language": "ko-KR,ko;q=0.9"})
            with urllib.request.urlopen(req, timeout=45) as r:
                return r.read().decode("utf-8", "ignore")
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1.5 * (n + 1))
    print("  ! fail", url, last)
    return ""


def flight_text(html):
    """Next.js flight 데이터(self.__next_f.push)를 풀어 하나의 문자열로 합칩니다."""
    out = []
    for p in re.findall(r'self\.__next_f\.push\(\[1,(".*?")\]\)', html, re.S):
        try:
            out.append(json.loads(p))
        except Exception:  # noqa: BLE001
            continue
    return "".join(out)


def parse_items(text):
    """ItemList의 itemListElement 배열을 찾아 상품 목록으로 바꿉니다."""
    i = text.find('"itemListElement":[')
    if i < 0:
        return []
    start = text.find("[", i)
    try:
        arr, _ = json.JSONDecoder().raw_decode(text[start:])
    except Exception:  # noqa: BLE001
        return []
    items = []
    for row in arr:
        it = (row or {}).get("item") or {}
        offers = it.get("offers") or {}
        name = str(it.get("name") or "").strip()
        sku = str(it.get("sku") or "").strip()
        low = int(offers.get("lowPrice") or 0)
        if not name or not sku or low <= 0:
            continue
        items.append({
            "sku": sku,
            "name": re.sub(r"\s+", " ", name),
            "img": it.get("image") or "",
            "low": low,
            "high": int(offers.get("highPrice") or 0),
            "offers": int(offers.get("offerCount") or 0),
            "brand": ((it.get("brand") or {}).get("name") or ""),
            "rating": ((it.get("aggregateRating") or {}).get("ratingValue") or ""),
            "reviews": ((it.get("aggregateRating") or {}).get("reviewCount") or 0),
        })
    return items


def category_ids(html_ids, html):
    ids = list(dict.fromkeys(re.findall(r"category=(\d+)", html)))
    for x in html_ids:
        if x not in ids:
            ids.append(x)
    return [x for x in ids if len(x) >= 5]  # 4자리(대분류)는 제외하고 하위만


def load():
    if os.path.exists(OUT):
        try:
            return json.load(open(OUT, encoding="utf-8"))
        except Exception:  # noqa: BLE001
            pass
    return {"generated_at": "", "categories": {}}


def save(data):
    data["generated_at"] = time.strftime("%Y-%m-%dT%H:%M:%S+09:00")
    json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def main():
    data = load()
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    if only:
        targets = only
    else:
        seed_html = fetch(f"https://price.enuri.com/list?category={SEED}")
        targets = category_ids([SEED], seed_html)
        print("카테고리", len(targets), "개")
    for n, cid in enumerate(targets, 1):
        if not only and data["categories"].get(cid, {}).get("items"):
            continue
        html = fetch(f"https://price.enuri.com/list?category={cid}")
        if not html:
            continue
        m = re.search(r"<title>(.*?)</title>", html)
        name = (m.group(1) if m else "").replace(" - 에누리 가격비교", "").strip()
        items = parse_items(flight_text(html))
        data["categories"][cid] = {"name": name, "items": items}
        print(f"[{n}/{len(targets)}] {cid} {name} — {len(items)}개")
        save(data)
        time.sleep(0.4)
    total = sum(len(v["items"]) for v in data["categories"].values())
    print("저장", OUT, "카테고리", len(data["categories"]), "상품", total)


if __name__ == "__main__":
    main()
