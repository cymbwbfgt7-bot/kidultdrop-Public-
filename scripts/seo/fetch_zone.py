#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""키덜트존(/zone/) 정적 페이지용 실제 게시물 스냅샷.

저장소: Supabase site_events
  · event_type=gallery_post  글(닉네임·한 줄 소개·카테고리·연결 상품·사진)
  · event_type=gallery_photo 사진(데이터 URL) — 글 meta 에 photo 가 없을 때만
  · event_type=gallery_like  좋아요 1건당 1행

화면(index.html 키덜트존)과 같은 규칙으로 읽습니다.
  · 같은 id 글이 여러 행이면 최신 행만
  · 테스트 글·초기 시드(seed-)·공식(official)·'테스터' 닉네임은 뺌
  · 사진은 저장소 img/gallery/{id}.jpg 가 있으면 그 경로, 없으면 글의 외부 주소

연결 상품의 '지금 최저가'는 라이브 API 로 확인해 seo-zone.json 에 함께 저장합니다.
  · live-<숫자>  → /api/detail?sku=<숫자>   (에누리 카탈로그)
  · 그 외        → /api/search?q=<상품명>  에서 같은 id 상품의 판매처
  · 결과는 .scratch/zone/tagcache.json 에 남겨 다시 만들 때는 새로 부르지 않습니다.
    (--refresh 로 강제 갱신)
"""
import argparse
import datetime
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "seo_preview")
SCRATCH = os.path.join(ROOT, ".scratch", "zone")
CACHE_PATH = os.path.join(SCRATCH, "tagcache.json")
GALLERY_DIR = os.path.join(ROOT, "img", "gallery")

SB_URL = "https://zqtiqbtirylxhertjqlg.supabase.co"
# 이미 사이트에 공개된 publishable 키(브라우저가 그대로 쓰는 값)
SB_KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74"
API = "https://kidultdrop.com"

UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

# 화면에서 감추는 글 (index.html GAL_BLOCKED_IDS 와 같게)
BLOCKED_IDS = {"gmxeuaw34hpp1", "gal-5210", "gal-5218", "gal-px-8811594", "gal-px-17995331"}

CATS = [
    ["figure", "피규어"], ["gacha", "가챠"], ["chiikawa", "치이카와"], ["sanrio", "산리오"],
    ["lego", "레고"], ["card", "카드"], ["doll", "인형/봉제"], ["goods", "키링/굿즈"],
    ["book", "만화책"], ["sylvanian", "실바니안"], ["plamo", "프라모델"], ["game", "게임"],
    ["decor", "데스크테리어"], ["pc", "전자·PC"],
]
CAT_LABEL = dict(CATS)


def _get_json(url, headers=None, timeout=30):
    req = urllib.request.Request(url, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


def sb(path, **params):
    q = "&".join(f"{k}={urllib.parse.quote(str(v), safe='')}" for k, v in params.items())
    url = f"{SB_URL}/rest/v1/site_events?{q}"
    return _get_json(url, {"apikey": SB_KEY, "Authorization": "Bearer " + SB_KEY, "accept": "application/json"})


def api(path, **params):
    q = "&".join(f"{k}={urllib.parse.quote(str(v), safe='')}" for k, v in params.items())
    url = f"{API}{path}?{q}"
    return _get_json(url, {"user-agent": UA, "accept": "application/json", "referer": API + "/"})


def fee_of(text):
    """'3,000원' → 3000, '무료배송' → 0, 모르면 None."""
    s = str(text or "")
    if not s:
        return None
    if re.search(r"무료|0\s*원", s):
        return 0
    m = re.search(r"([0-9][0-9,]*)\s*원", s)
    return int(m.group(1).replace(",", "")) if m else None


def gal_cats(m):
    raw = m.get("cats") if isinstance(m.get("cats"), list) else m.get("cat")
    out = []
    for c in (raw if isinstance(raw, list) else [raw]):
        s = str(c or "").strip()
        if not s:
            continue
        if s not in CAT_LABEL:
            for code, label in CATS:
                if label == s:
                    s = code
                    break
        out.append(s)
    return [c for c in dict.fromkeys(out) if c]


def photo_of(pid, meta, photo_map):
    local = os.path.join(GALLERY_DIR, f"{pid}.jpg")
    if re.match(r"^[A-Za-z0-9_\-]+$", pid) and os.path.exists(local):
        return f"/img/gallery/{pid}.jpg"
    p = str(meta.get("photo") or photo_map.get(pid) or "")
    if re.match(r"^https?://", p):
        return p
    return ""


def load_posts():
    rows = sb("site_events", event_type="eq.gallery_post", select="session_id,meta,created_at",
              order="created_at.desc", limit=1000)
    likes = sb("site_events", event_type="eq.gallery_like", select="session_id", limit=2000)
    need_photo = [r["session_id"] for r in rows if r.get("session_id")
                  and not str((r.get("meta") or {}).get("photo") or "").startswith("http")]
    photo_map = {}
    if need_photo:
        ids = "(" + ",".join('"' + str(x).replace('"', "") + '"' for x in need_photo[:60]) + ")"
        for r in sb("site_events", event_type="eq.gallery_photo", session_id="in." + ids,
                    select="session_id,meta"):
            photo_map[r["session_id"]] = (r.get("meta") or {}).get("photo") or ""

    like_count = {}
    for r in likes:
        sid = r.get("session_id")
        if sid:
            like_count[sid] = like_count.get(sid, 0) + 1

    posts, seen = [], {}
    for r in rows:
        sid = str(r.get("session_id") or "")
        m = r.get("meta") or {}
        if not sid or not m.get("comment"):
            continue
        if sid in seen:
            continue
        seen[sid] = 1
        if sid in BLOCKED_IDS or sid.startswith("seed-") or m.get("official"):
            continue
        if str(m.get("nick") or "").startswith("테스터"):
            continue
        cats = gal_cats(m)
        tags = [t for t in (m.get("tags") or []) if isinstance(t, dict) and (t.get("id") or t.get("title"))]
        posts.append({
            "id": sid,
            "nick": str(m.get("nick") or "").strip(),
            "comment": str(m.get("comment") or "").strip(),
            "cats": cats,
            "tags": tags[:5],
            "photo": photo_of(sid, m, photo_map),
            "likes": int(m.get("likes_base") or 0) + like_count.get(sid, 0),
            "created_at": m.get("created_at") or r.get("created_at") or "",
        })
    posts.sort(key=lambda p: (p["created_at"], p["likes"]), reverse=True)
    return posts


def load_cache():
    if os.path.exists(CACHE_PATH):
        try:
            return json.load(open(CACHE_PATH, encoding="utf-8"))
        except Exception:
            return {}
    return {}


def save_cache(cache):
    os.makedirs(SCRATCH, exist_ok=True)
    json.dump(cache, open(CACHE_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def pick_mall(malls):
    """배송비 포함 총액이 가장 싼, 실제 상품 주소가 있는 판매처 1곳."""
    import seo_aff
    best = None
    for m in malls or []:
        url = m.get("url") or m.get("productUrl") or ""
        if not re.match(r"^https?://", str(url)):
            continue
        if seo_aff.blocked(url):
            continue
        name = str(m.get("name") or "")
        price = int(m.get("price") or 0)
        if price <= 0:
            continue
        # 쿠팡 '검색' 링크·가격비교 사이트로 들어가는 줄은 '판매처'로 쓰지 않습니다.
        if "coupang.com/np/search" in url:
            continue
        fee = fee_of(m.get("delivery"))
        total = price + (fee or 0)
        cand = {"name": name, "price": price, "fee": fee, "total": total,
                "link": seo_aff.wrap(name, url)}
        if not cand["link"]:
            continue
        if best is None or (cand["total"], cand["price"]) < (best["total"], best["price"]):
            best = cand
    return best


def resolve_tag(tag, cache, refresh=False):
    tid = str(tag.get("id") or "")
    title = str(tag.get("title") or "")
    if tid and not refresh and tid in cache:
        return cache[tid]
    found = None
    try:
        m = re.match(r"^live-(\d{6,})$", tid)
        if m:
            j = api("/api/detail", sku=m.group(1))
            found = pick_mall(j.get("malls"))
        if not found and title:
            j = api("/api/search", q=title, sort="low", limit=8)
            hit = next((it for it in (j.get("items") or []) if str(it.get("id")) == tid), None)
            if not hit:
                items = j.get("items") or []
                hit = items[0] if len(items) == 1 else None
            if hit:
                found = pick_mall(hit.get("malls"))
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError) as exc:
        print(f"  ! {tid} {title[:28]} — {exc}", file=sys.stderr)
        found = None
    rec = {
        "id": tid,
        "title": title,
        "shot_price": int(tag.get("price") or 0),
        "thumb": str(tag.get("thumb") or ""),
        "cat": str(tag.get("cat") or ""),
        "mall": found,
        "checked": datetime.datetime.now().strftime("%Y-%m-%d"),
    }
    if tid:
        cache[tid] = rec
    if found:
        print(f"  · {tid} {title[:30]} → {found['name']} {found['total']:,}원")
    else:
        print(f"  · {tid} {title[:30]} → 가격 확인 안 됨")
    return rec


def check_thumb(url, timeout=8):
    """상품 사진이 아직 살아 있는지 (죽은 주소는 페이지에서 같은 크기 빈 타일로)."""
    try:
        req = urllib.request.Request(url, headers={"user-agent": UA, "referer": API + "/"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            ctype = str(r.headers.get("Content-Type") or "")
            r.read(64)
        return r.status == 200 and ctype.startswith("image")
    except Exception:
        return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true", help="상품 최저가를 다시 확인")
    ap.add_argument("--limit-tags", type=int, default=0, help="확인할 상품 수 제한(시험용)")
    args = ap.parse_args()

    posts = load_posts()
    print(f"게시물 {len(posts)}개")

    cache = {} if args.refresh else load_cache()
    uniq = {}
    for p in posts:
        for t in p["tags"]:
            tid = str(t.get("id") or t.get("title"))
            uniq.setdefault(tid, t)
    todo = [t for k, t in uniq.items() if str(t.get("id") or t.get("title")) not in cache]
    if args.limit_tags:
        todo = todo[:args.limit_tags]
    print(f"연결 상품 {len(uniq)}개 · 이번에 확인 {len(todo)}개")
    for i, t in enumerate(todo, 1):
        resolve_tag(t, cache, refresh=args.refresh)
        if i % 10 == 0:
            save_cache(cache)
        time.sleep(0.45)
    save_cache(cache)

    for p in posts:
        out = []
        for t in p["tags"]:
            tid = str(t.get("id") or t.get("title"))
            rec = cache.get(tid)
            if not rec:  # 이번 실행에서 확인하지 않은 상품 — 글에 적힌 가격만 씁니다
                rec = {"id": tid, "title": str(t.get("title") or ""),
                       "shot_price": int(t.get("price") or 0), "thumb": str(t.get("thumb") or ""),
                       "cat": str(t.get("cat") or ""), "mall": None, "checked": ""}
            out.append(rec)
        p["tags"] = out

    # 상품 사진 생사 확인 — 한 번 확인하면 tagcache 에 기록해 다시 부르지 않습니다.
    todo_thumbs = []
    for rec in cache.values():
        u = rec.get("thumb") or ""
        if u.startswith("http") and "thumb_ok" not in rec and u not in todo_thumbs:
            todo_thumbs.append(u)
    if todo_thumbs:
        for i, u in enumerate(todo_thumbs, 1):
            ok = check_thumb(u)
            for rec in cache.values():
                if (rec.get("thumb") or "") == u:
                    rec["thumb_ok"] = ok
            if i % 20 == 0:
                save_cache(cache)
        save_cache(cache)
        print(f"상품 사진 확인 {len(todo_thumbs)}건")
    for p in posts:
        for rec in p["tags"]:
            rec.setdefault("thumb_ok", False)

    data = {
        "fetched_at": datetime.datetime.now().strftime("%Y-%m-%dT%H:%M"),
        "posts": posts,
        "cats": [{"code": c, "label": l, "n": sum(1 for p in posts if c in p["cats"])} for c, l in CATS],
    }
    os.makedirs(OUT, exist_ok=True)
    json.dump(data, open(os.path.join(OUT, "seo-zone.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    n_photo = sum(1 for p in posts if p["photo"])
    n_priced = sum(1 for p in posts if any(t.get("mall") for t in p["tags"]))
    print(f"저장: seo_preview/seo-zone.json · 사진 {n_photo}개 · 최저가 있는 글 {n_priced}개")


if __name__ == "__main__":
    main()
