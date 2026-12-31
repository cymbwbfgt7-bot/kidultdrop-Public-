#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""브랜드·테마 최저가 허브 4장 실측 데이터 수집기 (2026-12-31 신설).

라이브 키덜트드롭 API(/api/search · /api/detail · /api/used)를 순차 호출해
data/price_hubs.json 을 새로 채웁니다. 가짜 값은 만들지 않으며, 상세 조회가
실패한 상품은 기존 값을 유지하고 경고를 남깁니다.

  python3 scripts/seo/fetch_price_hubs.py           # 전체 갱신 (약 3~5분)
  python3 scripts/seo/fetch_price_hubs.py --hub lego # 한 허브만

갱신 후: python3 scripts/seo/gen_price_hubs.py
"""
import argparse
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
DATA_FILE = os.path.join(ROOT, "data/price_hubs.json")
UA = "Mozilla/5.0 (compatible; kidultdrop-price-hub-build/1.0)"


def get_json(url, tries=2, timeout=90):
    last = None
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers={"user-agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1.5 * (n + 1))
    print("  ! fail", url, last)
    return None


def fee_of(delivery):
    d = str(delivery or "")
    if "무료" in d:
        return 0
    m = re.search(r"([\d,]+)\s*원", d)
    return int(m.group(1).replace(",", "")) if m else 0


def detail_malls(sku):
    d = get_json(f"{BASE}/api/detail?sku={urllib.parse.quote(str(sku))}")
    if not d or not d.get("ok") or not (d.get("malls") or []):
        return None, None
    uniq = {}
    for m in sorted(d["malls"], key=lambda m: (fee_of(m.get("delivery")) + (m.get("price") or 0), m.get("price") or 0)):
        nm = m.get("name") or ""
        if nm and nm not in uniq:
            uniq[nm] = m
    arr = []
    for m in uniq.values():
        fee = fee_of(m.get("delivery"))
        arr.append({
            "name": m.get("name") or "", "price": int(m["price"]), "fee": fee,
            "delivery": m.get("delivery") or ("무료배송" if fee == 0 else ""),
            "total": int(m["price"]) + fee,
        })
    return d, arr


def used_stats(q):
    j = get_json(f"{BASE}/api/used?q={urllib.parse.quote(q)}")
    if not j:
        return None
    items = [i for i in (j.get("items") or []) if i.get("id") and i.get("price")]
    ps = sorted(int(i["price"]) for i in items)
    by = {}
    for i in items:
        by.setdefault(i.get("platform") or "?", []).append(int(i["price"]))
    res = {"q": q, "n": len(ps), "api_count": j.get("count"),
           "by": {p: {"n": len(v), "median": int(statistics.median(v))} for p, v in sorted(by.items())}}
    if ps:
        res.update({"median": int(statistics.median(ps)), "min": ps[0], "max": ps[-1]})
    return res


def find_search(sku, code, name, query=None):
    q = query or (("레고 " + code) if code else name)
    j = get_json(f"{BASE}/api/search?q={urllib.parse.quote(q)}")
    items = (j or {}).get("items") or []
    iid = "live-" + str(sku)
    for it in items:
        if str(it.get("id")) == iid:
            return it
    cand = [it for it in items if code and code in str(it.get("title") or "")]
    cand.sort(key=lambda x: -(x.get("offerCount") or 0))
    return cand[0] if cand else None


def refresh_item(it, hub):
    d, arr = detail_malls(it["sku"])
    if arr:
        s = find_search(it["sku"], it.get("code"), it.get("name"))
        top = arr[0]
        it.update({
            "name": re.sub(r"\s*\[[^\]]*\]\s*$", "", str(d.get("name") or it["name"])).strip(),
            "orig": int((s or {}).get("orig") or it.get("orig") or 0),
            "search_now": int((s or {}).get("now") or it.get("search_now") or 0),
            "offer_count_search": int((s or {}).get("offerCount") or it.get("offer_count_search") or 0),
            "low_total": top["total"], "low_mall": top["name"], "low_price": top["price"],
            "low_fee": top["fee"], "low_delivery": top["delivery"],
            "mall_count": len(arr), "top_malls": arr[:3],
        })
        print(f"  detail {it.get('code') or it['sku']}: {top['total']:,}원 ({top['name']}, {len(arr)}곳)")
    else:
        print(f"  ! detail 실패 유지: {it.get('code') or it['sku']}")
    time.sleep(0.45)
    if hub in ("lego", "lego-ninjago") and it.get("code"):
        u = used_stats("레고 " + it["code"])
        if u is not None:
            it["used"] = u
            print(f"    used {u['n']}건 med {u.get('median')}")
        time.sleep(0.3)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--hub", default="", help="lego | lego-ninjago | chiikawa | sanrio")
    args = ap.parse_args()
    data = json.load(open(DATA_FILE, encoding="utf-8"))
    data["fetched_at"] = time.strftime("%Y-%m-%d")
    data["measured_window"] = time.strftime("%Y-%m-%d %H:%M KST 실시간 호출")
    for hub, hv in data["hubs"].items():
        if args.hub and hub != args.hub:
            continue
        print("== hub", hub)
        for key in ("items", "old_items", "gold_items"):
            for it in hv.get(key, []):
                refresh_item(it, hub)
        if hub in ("chiikawa", "sanrio"):
            for q in list((hv.get("used_queries") or {}).keys()):
                u = used_stats(q)
                if u is not None:
                    hv["used_queries"][q] = u
                    print(f"  used '{q}': {u['n']}건 med {u.get('median')}")
                time.sleep(0.3)
        json.dump(data, open(DATA_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("saved", DATA_FILE)


if __name__ == "__main__":
    main()
