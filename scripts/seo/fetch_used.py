#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""중고 3사(당근마켓·중고나라·번개장터) 시세 스냅샷 수집기.

라이브 키덜트드롭 API(/api/used)에서 실제 검색 결과를 받아
seo_preview/seo-used.json 에 저장합니다. 가짜 값은 만들지 않으며,
플랫폼이 응답하지 않으면 그 사실을 platforms 상태로 남깁니다.

  python3 scripts/seo/fetch_used.py             # 전체
  python3 scripts/seo/fetch_used.py lego-10316  # 하나만
"""
import json
import os
import re
import statistics
import sys
import time
import urllib.parse
import urllib.request

BASE = "https://kidultdrop.com"
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KEY_FILE = os.path.join(ROOT, "scripts/seo/used_keywords.json")
OUT_FILE = os.path.join(ROOT, "seo_preview/seo-used.json")
UA = "Mozilla/5.0 (compatible; kidultdrop-seo-build/1.0)"


def get_json(url, tries=2):
    last = None
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers={"user-agent": UA})
            with urllib.request.urlopen(req, timeout=45) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1.5 * (n + 1))
    print("  ! fail", url, last)
    return None


def stats(items):
    prices = sorted(int(i["price"]) for i in items if i.get("price"))
    if not prices:
        return {}
    return {
        "n": len(prices),
        "min": prices[0],
        "median": int(statistics.median(prices)),
        "max": prices[-1],
    }


def main():
    kws = json.load(open(KEY_FILE, encoding="utf-8"))
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    only = set(args)
    refresh = "--refresh" in sys.argv[1:]
    data = {}
    if os.path.exists(OUT_FILE):
        try:
            data = json.load(open(OUT_FILE, encoding="utf-8"))
        except Exception:  # noqa: BLE001
            data = {}
    built = data.get("items") or {}

    for n, kw in enumerate(kws, 1):
        slug = kw["slug"]
        if only and slug not in only:
            continue
        if not only and not refresh and built.get(slug, {}).get("ok"):
            continue
        print(f"[{n}/{len(kws)}] {slug} <- {kw['q']}")
        res = get_json(f"{BASE}/api/used?q={urllib.parse.quote(kw['q'])}")
        items = (res or {}).get("items") or []
        if not items:
            print("  ! 매물 없음")
            built[slug] = {"slug": slug, "ok": False, "reason": "no_items", "q": kw["q"],
                           "label": kw["label"], "group": kw["group"]}
            continue
        # 검색어에 모델번호가 있으면 그 번호가 제목에 있는 매물만 시세로 쓴다.
        tokens = [t for t in re.findall(r"\d{3,6}", kw["q"])]
        loose = False
        if tokens:
            exact = [it for it in items if any(t in str(it.get("title") or "") for t in tokens)]
            if len(exact) >= 3:
                items = exact
            else:
                loose = True
        keep = []
        for it in items[:60]:
            if not it.get("id") or not it.get("price"):
                continue
            keep.append({
                "id": str(it["id"]),
                "platform": it.get("platform") or "",
                "title": it.get("title") or "",
                "price": int(it["price"]),
                "thumb": it.get("thumb") or "",
                "url": it.get("url") or "",
                "status": it.get("status") or "",
                "region": it.get("region") or "",
            })
        by_p = {}
        for it in keep:
            by_p.setdefault(it["platform"], []).append(it)
        built[slug] = {
            "slug": slug, "ok": True, "q": kw["q"], "label": kw["label"], "group": kw["group"],
            "platforms": (res or {}).get("platforms") or {},
            "count": len(keep),
            "loose": loose,
            "stats": stats(keep),
            "by_platform": {p: stats(v) for p, v in by_p.items()},
            "items": keep[:24],
        }
        print(f"  -> {len(keep)}건 / 중앙값 {built[slug]['stats'].get('median')}원")
        json.dump({"fetched_at": time.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "items": built},
                  open(OUT_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        time.sleep(0.3)

    json.dump({"fetched_at": time.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "items": built},
              open(OUT_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ok = sum(1 for v in built.values() if v.get("ok"))
    print(f"saved {OUT_FILE}: {ok}/{len(kws)} ok")


if __name__ == "__main__":
    main()
