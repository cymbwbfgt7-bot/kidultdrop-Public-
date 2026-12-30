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


def save(built, fetched_at=None):
    json.dump({"fetched_at": fetched_at or time.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "deals": built},
              open(OUT_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


# ── 썸네일 생사 확인 · 대체 사진 ────────────────────────────────────────────
# 에누리 카탈로그 사진은 상품이 내려가면 404가 됩니다(2026-12-08 76345·31378·HG에어리얼 등 6종).
# 같은 상품의 다른 판매처 사진(쿠팡·11번가·G마켓·옥션)은 살아 있으므로, 검색 결과에서
# 실제로 열리는 사진을 찾아 대표 썸네일로 씁니다. → 42종 전부 사진 100%.
IMG_UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
          "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")


def img_alive(url):
    """URL이 200 + image/* 응답인지 확인합니다(깨진 사진을 페이지에 넣지 않기 위해)."""
    if not url:
        return False
    try:
        req = urllib.request.Request(url, headers={"user-agent": IMG_UA, "referer": BASE + "/"})
        with urllib.request.urlopen(req, timeout=20) as r:
            ok = r.status == 200 and str(r.headers.get("content-type") or "").lower().startswith("image")
            r.read(64)
            return ok
    except Exception:  # noqa: BLE001
        return False


def og_image(sku):
    """에누리 카탈로그 페이지의 대표 이미지(og:image) — 원본 썸네일이 404일 때 마지막 대안."""
    if not sku:
        return ""
    try:
        req = urllib.request.Request(f"https://price.enuri.com/catalog/{sku}", headers={"user-agent": IMG_UA})
        with urllib.request.urlopen(req, timeout=30) as r:
            html = r.read().decode("utf-8", "ignore")
    except Exception:  # noqa: BLE001
        return ""
    m = re.search(r'property=["\']og:image["\']\s+content=["\']([^"\']+)', html) or \
        re.search(r'content=["\']([^"\']+)["\']\s+property=["\']og:image["\']', html)
    return m.group(1) if m else ""


def repair_thumbs(built):
    """사진이 404인 상품을 같은 상품의 살아 있는 다른 판매처 사진으로 바꿉니다."""
    fixed = 0
    for slug, v in built.items():
        if not v.get("ok"):
            continue
        p = v.get("product") or {}
        if img_alive(p.get("thumb")):
            continue
        print(f"  ! {slug} 대표 사진 404 → 대체 사진 탐색")
        s = get_json(f"{BASE}/api/search?q={urllib.parse.quote(v['q'])}")
        cands = []
        for it in (s or {}).get("items") or []:
            u = str(it.get("thumbUrl") or "").strip()
            if not u or u == p.get("thumb"):
                continue
            cands.append((abs((it.get("now") or 0) - (p.get("now") or 0)), u, it.get("title") or ""))
        cands.sort(key=lambda x: x[0])
        picked = ""
        for _, u, title in cands[:14]:
            if img_alive(u):
                picked = u
                p["thumb_src"] = str(title)[:80]
                break
        if not picked:
            og = og_image(p.get("sku"))
            if og and img_alive(og):
                picked = og
                p["thumb_src"] = "enuri catalog og:image"
        if picked:
            p["thumb"] = picked
            v["product"] = p
            fixed += 1
            print(f"    -> {picked[:100]}")
        else:
            print("    ! 대체 사진도 못 찾음")
    return fixed


def main():
    kws = json.load(open(KEY_FILE, encoding="utf-8"))
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    thumbs_only = "--thumbs" in sys.argv[1:]
    only = set(args)
    data = {}
    if os.path.exists(OUT_FILE):
        try:
            data = json.load(open(OUT_FILE, encoding="utf-8"))
        except Exception:
            data = {}
    built = data.get("deals") or {}
    # 부분 갱신(only)일 때는 파일 전체 기준 시각을 건드리지 않고, 갱신한 상품에만 fetched_at 을 남깁니다.
    prev_fetched = data.get("fetched_at")
    run_ts = time.strftime("%Y-%m-%dT%H:%M:%S+09:00")
    if thumbs_only:
        n = repair_thumbs(built)
        save(built, prev_fetched)
        print(f"썸네일 대체 {n}건")
        return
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
            save(built, prev_fetched if only else None)
            continue
        it, malls, det = chosen
        built[slug] = {
            "slug": slug,
            "ok": True,
            "q": kw["q"],
            "label": kw["label"],
            "group": kw["group"],
            "note": kw["note"],
            "fetched_at": run_ts,
            "linkq": kw.get("linkq") or kw["q"],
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
        save(built, prev_fetched if only else None)
        time.sleep(0.5)

    save(built, prev_fetched if only else None)
    fixed = repair_thumbs(built)
    save(built, prev_fetched if only else None)
    ok = sum(1 for v in built.values() if v.get("ok"))
    print(f"saved {OUT_FILE}: {ok}/{len(kws)} ok, 썸네일 대체 {fixed}건")


if __name__ == "__main__":
    main()
