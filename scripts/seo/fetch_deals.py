#!/usr/bin/env python3
"""SEO 최저가 페이지용 실데이터 수집기.

라이브 키덜트드롭 API(/api/search, /api/detail)에서 실제 상품·판매처 가격을 받아
data/seo-deals.json 에 저장합니다. 생성 스크립트(gen_pages.py)는 이 파일만 읽으므로,
가격을 새로 고치려면 이 스크립트만 다시 돌리면 됩니다.

  python3 scripts/seo/fetch_deals.py            # 전체
  python3 scripts/seo/fetch_deals.py lego-42213 # 한 개만
"""
import json, os, re, sys, time, urllib.parse, urllib.request

BASE = "https://kidultdrop.com"
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KEY_FILE = os.path.join(ROOT, "scripts/seo/keywords.json")
OUT_FILE = os.path.join(ROOT, "seo_preview/seo-deals.json")
UA = "Mozilla/5.0 (compatible; kidultdrop-seo-build/1.0)"

# 상품이 아니라 용품·부품이 잡히는 말들. 키워드에 없는 말이 제목에 있으면 점수를 깎습니다.
PENALTY = ["데칼", "스티커", "지우개", "볼펜", "시계", "지갑", "케이스", "커버", "보호", "이펙트", "윙즈", "키캡", "매트", "문구", "학용품"]


def get_json(url, tries=2):
    last = None
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers={"user-agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1.5 * (n + 1))
    print("  ! fail", url, last)
    return None


def norm(s):
    return re.sub(r"[\s\[\]\(\)/,·+\-]", "", str(s or "")).lower()


def candidates(items, mustq, kw):
    """키워드의 모델명/고유 토큰이 제목에 실제로 들어 있는 상품만 후보로 씁니다."""
    out = []
    kws_pen = set(kw.get("penalty") or [])
    for it in items or []:
        title = str(it.get("title") or "")
        nt = norm(title)
        if not all(norm(m) in nt for m in kw["must"]):
            continue
        if any(norm(x) in nt for x in (kw.get("exclude") or [])):
            continue
        if not all(norm(r) in nt for r in (kw.get("require") or [])):
            continue
        if "[해외]" in title or not it.get("now") or it.get("now") < 800:
            continue
        score = min(it.get("offerCount") or 0, 150) * 2
        for w in kws_pen | set(PENALTY):
            if w in title and w not in mustq:
                score -= 260
        if "쿠팡" in title:
            score -= 60
        if re.search(r"\d+\s*(개|매|입|세트)$", title):
            score += 10
        out.append((score, it))
    out.sort(key=lambda x: -x[0])
    return [it for _, it in out[:8]]


def clean_malls(malls):
    out = []
    for m in malls or []:
        p = m.get("price")
        if not p or p < 500:
            continue
        out.append({
            "name": m.get("name") or "",
            "price": int(p),
            "delivery": m.get("delivery") or "",
            "url": m.get("url") or "",
            "productUrl": m.get("productUrl") or "",
            "affiliate": m.get("affiliate") or "",
        })
    seen, uniq = set(), []
    for m in sorted(out, key=lambda x: x["price"]):
        if m["name"] in seen:
            continue
        seen.add(m["name"])
        uniq.append(m)
    return uniq[:10]


def save(built):
    json.dump({"fetched_at": time.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "deals": built},
              open(OUT_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def main():
    kws = json.load(open(KEY_FILE, encoding="utf-8"))
    only = set(sys.argv[1:])
    data = {}
    if os.path.exists(OUT_FILE):
        try:
            data = json.load(open(OUT_FILE, encoding="utf-8"))
        except Exception:
            data = {}
    built = data.get("deals") or {}
    # 지난번에 실패한 항목은 새로 받습니다.
    for slug in [s for s, v in built.items() if not v.get("ok")]:
        built.pop(slug, None)

    for i, kw in enumerate(kws, 1):
        slug = kw["slug"]
        if only and slug not in only:
            continue
        if not only and built.get(slug, {}).get("ok"):
            continue
        print(f"[{i}/{len(kws)}] {slug} <- {kw['q']}")
        s = get_json(f"{BASE}/api/search?q={urllib.parse.quote(kw['q'])}")
        cands = candidates((s or {}).get("items"), kw["q"], kw)
        chosen = None
        for it in cands:
            sku = str(it.get("id") or "").replace("live-", "")
            det = get_json(f"{BASE}/api/detail?sku={urllib.parse.quote(sku)}") if sku else None
            malls = clean_malls((det or {}).get("malls"))
            if len(malls) >= 2:
                chosen = (it, malls, det or {})
                break
            print(f"  . skip {len(malls)}몰 {str(it.get('title'))[:44]}")
        if not chosen:
            print("  ! 팔 수 있는 판매처가 있는 상품 없음")
            built[slug] = {"slug": slug, "ok": False, "reason": "no_item", "q": kw["q"],
                           "label": kw["label"], "group": kw["group"], "note": kw["note"]}
            save(built)
            continue
        it, malls, det = chosen
        built[slug] = {
            "slug": slug,
            "ok": True,
            "q": kw["q"],
            "label": kw["label"],
            "group": kw["group"],
            "note": kw["note"],
            "product": {
                "sku": str(it.get("id") or "").replace("live-", ""),
                "title": it.get("title") or "",
                "catLabel": it.get("catLabel") or "",
                "summary": it.get("summary") or "",
                "thumb": it.get("thumbUrl") or "",
                "now": it.get("now"),
                "low": it.get("low"),
                "high": it.get("high"),
                "avg": it.get("avg"),
                "offerCount": it.get("offerCount") or 0,
                "description": det.get("description") or "",
                "url": it.get("url") or "",
            },
            "malls": malls,
        }
        print(f"  -> {str(it.get('title'))[:56]} / {it.get('now')}원 / 몰 {len(malls)}곳")
        save(built)
        time.sleep(0.5)

    save(built)
    ok = sum(1 for v in built.values() if v.get("ok"))
    print(f"saved {OUT_FILE}: {ok}/{len(kws)} ok")


if __name__ == "__main__":
    main()
