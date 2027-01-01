#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""최저가 인기순 신규 후보 수집 → fail-closed 검증 → 승격/대기 큐.

매일 카테고리·IP별 검색어로 키덜트드롭 /api/search 를 실제 조회하고, 아래 4가지를 모두 통과한
후보만 data/popular_pool.json 에 승격(approved)합니다. 하나라도 비면 data/popular_candidates_queue.json
에만 pending + pending_reason 으로 쌓습니다(라이브에 직링크·미검증 상품 0건).

  ① data/quality_allowlist.json 의 허용 판매처(공식/신뢰 스토어)    → unverified_seller
  ② 품번/시리즈 앵커(레고 4~6자리 품번 · 건프라 등급 · IP/라인업)   → missing_anchor
  ③ 블랙리스트 · 가격대 · 리뷰 30+/평점 4.5+(또는 공식 스토어) · 썸네일 200 → blacklist/price_outlier/review_unverified/thumb_fail
  ④ 검증 제휴 링크(naver.me · lpweb.kr · link.coupang.com) 보유      → no_affiliate_link

  python3 scripts/discover_popular_candidates.py            # 실제 수집·검증·반영
  python3 scripts/discover_popular_candidates.py --dry-run  # 조회·집계만(파일 수정 없음)
  python3 scripts/discover_popular_candidates.py --fixture saved.json   # 저장된 /api/search 응답으로 오프라인 실행
  python3 scripts/discover_popular_candidates.py --date 2027-01-02
"""
import argparse
import datetime
import hashlib
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import popular_common as pc  # noqa: E402

BASE = "https://kidultdrop.com"
UA = "Mozilla/5.0 (compatible; kidultdrop-popular-discover/1.0)"

# 카테고리/IP별 다양성 쿼리 세트 (남성 6카테고리 · 여성 6카테고리, 카테고리당 1~3개)
QUERY_SETS = {
    "male": {
        "lego": ["레고 스타워즈", "레고 테크닉", "레고 아키텍처", "레고 닌자고"],
        "gundam": ["HG 건담", "MG 건담", "RG 건담"],
        "figure": ["넨도로이드", "반프레스토 피규어", "원피스 피규어", "귀멸의 칼날 피규어"],
        "game": ["닌텐도 스위치2", "스위치2 게임"],
        "pc": ["게이밍 마우스", "기계식 키보드", "게이밍 헤드셋"],
        "card": ["포켓몬카드", "원피스카드"],
    },
    "female": {
        "chiikawa": ["치이카와", "치이카와 인형", "치이카와 가챠"],
        "sanrio": ["산리오 키링", "시나모롤", "쿠로미", "헬로키티", "마이멜로디", "폼폼푸린"],
        "popmart": ["라부부", "팝마트", "크라이베이비"],
        "sylvanian": ["실바니안"],
        "jellycat": ["젤리캣"],
        "gacha": ["가챠 피규어", "이치방쿠지 피규어"],
    },
}

# 검색 결과 제목 → 앵커 그룹 추정(수집 후보 분류용; 게이트 판정은 품번·등급·키워드로 다시 엄격히)
ANCHOR_PATTERNS = [
    ("lego", r"레고|LEGO"),
    ("gundam", r"건담|건프라|GUNDAM|반다이"),
    ("card", r"포켓몬\s*카드|원피스\s*카드|유희왕|VSTAR|이볼브|테라스탈|블랙볼트|화이트플레어|배틀파트너즈|TCG"),
    ("chiikawa", r"치이카와|먼작귀|하치와레|우사기|모몬가|쿠리만쥬"),
    ("sanrio", r"산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|폼폼푸린|한교동|키티"),
    ("popmart", r"팝마트|라부부|labubu|THE MONSTERS|크라이베이비|스컬판다|몰리|디무|뇨타"),
    ("sylvanian", r"실바니안"),
    ("jellycat", r"젤리캣|jellycat"),
    ("game", r"닌텐도|스위치|Nintendo|마리오|젤다|게임패드|프로콘|컨트롤러"),
    ("pc", r"마우스|키보드|헤드셋|헤드폰|이어폰|모니터|스피커|마우스\s*패드|웹캠|보조배터리|파워뱅크"),
    ("figure", r"피규어|넨도로이드|반프레스토|메가하우스|룩업|프라모델|피그마|VAKIT|디오라마"),
    ("decor", r"모니터암|모니터받침대|받침대|거치대|스탠드|무스등|무드등|데스크"),
]


def guess_anchor(mode, title):
    t = str(title or "")
    order = (["lego", "gundam", "figure", "game", "pc", "card", "decor"] if mode == "male"
             else ["chiikawa", "sanrio", "popmart", "sylvanian", "jellycat", "popmart", "gacha"])
    for grp in order:
        for g, pat in ANCHOR_PATTERNS:
            if g == grp and re.search(pat, t, re.I):
                return grp
    # 여성 gacha 는 별도 키워드
    if mode == "female" and re.search(r"가챠|이치방쿠지|피규어|랜덤", t):
        return "popmart" if re.search(r"팝마트|라부부|THE MONSTERS|크라이베이비|스컬판다", t, re.I) else "gacha"
    return ""


def cat_of(mode, anchor):
    if mode == "male":
        return {"lego": "lego", "gundam": "figure", "figure": "figure", "game": "game",
                "pc": "pc", "card": "card", "decor": "decor"}.get(anchor, "")
    return {"chiikawa": "figure", "sanrio": "figure", "popmart": "doll", "sylvanian": "doll",
            "jellycat": "doll", "gacha": "gacha"}.get(anchor, "figure")


def parse_reviews(summary):
    m = re.search(r"리뷰\s*([\d,]+)", str(summary or ""))
    if not m:
        return 0
    try:
        return int(m.group(1).replace(",", ""))
    except Exception:
        return 0


def http_ok(url, timeout=6):
    if not url:
        return False
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "image/*,*/*"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            ct = r.headers.get("Content-Type", "")
            return r.status == 200 and ("image" in ct or len(r.read(1024)) > 200)
    except Exception:
        return False


def fetch_search(base, q, timeout=25):
    url = base.rstrip("/") + "/api/search?q=" + urllib.parse.quote(q) + "&page=1"
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def build_catalog(root):
    """이미 검증된 제휴 카탈로그 — AFF_EXTRA(있으면) + 오늘의 핫딜 어레이. 제목 매칭으로 제휴 링크를 붙입니다."""
    cat = []
    hd = pc.load_hotdeals(root)
    for mode in ("male", "female"):
        for it in hd[mode]:
            cat.append({"title": it.get("title"), "link": it.get("link"), "mall": it.get("mall"),
                        "reviews": it.get("reviews"), "now": int(it.get("now") or 0),
                        "brand": it.get("brand"), "id": it.get("id")})
    for a in pc.load_aff_extra(root):
        cat.append({"title": a.get("t"), "link": a.get("l"), "mall": a.get("m"), "reviews": None,
                    "now": int(a.get("p") or 0), "brand": None, "id": "affextra-" + str(a.get("r"))})
    for it in pc.load_pool(root).get("items") or []:
        cat.append({"title": it.get("title"), "link": it.get("link"), "mall": it.get("mall"),
                    "reviews": it.get("reviews"), "now": int(it.get("now") or 0),
                    "brand": it.get("brand"), "id": it.get("id")})
    return cat


def match_catalog(title, mode, catalog, allowlist, now=0):
    """제목 정규화 토큰으로 카탈로그 매칭. official/판매처가 허용되면 그 링크·판매처를 씁니다."""
    nt = pc.kd_hotdeal_norm(title)
    if not nt:
        return None
    toks = pc.kd_model_toks(title)
    best = None
    for c in catalog:
        ct = pc.kd_hotdeal_norm(c.get("title"))
        if not ct:
            continue
        hit = False
        if nt == ct or (len(nt) >= 12 and len(ct) >= 12 and (nt in ct or ct in nt)):
            hit = True
        if not hit and toks:
            for tk in toks:
                if len(tk) >= 4 and tk in ct and re.search(r"\d", tk):
                    # 모델번호 일치 + 짧은 토큰 겹침(오매칭 방지: 길이 4+ 영숫자 토큰이고 제목 안에 같은 토큰)
                    hit = True
                    break
        if hit:
            # 오매칭 방지: 카탈로그 제목과 후보 제목의 공통 글자 비율이 너무 낮으면 버림
            inter = len(set(nt) & set(ct))
            if inter / float(max(1, min(len(set(nt)), len(set(ct))))) < 0.6:
                continue
            # 가격 정합성(같은 상품이면 가격대가 비슷해야 함 · 번들/세트 오매칭 차단)
            cnow = int(c.get("now") or 0)
            if cnow and now and abs(int(now) - cnow) / float(max(cnow, 1)) > 0.25:
                continue
            if best is None or len(ct) > len(pc.kd_hotdeal_norm(best.get("title"))):
                best = c
    return best


def evaluate_candidate(cand, mode, allowlist, hotdeal_top5, catalog, check_http=True):
    """fail-closed 판정. 반환: (status 'approved'|'pending', pending_reason or None, detail)."""
    g = pc.gate_item(cand, mode, allowlist, hotdeal_top5, need_affiliate=False)
    if g:
        # gate_item의 우선순위(blacklist→price→anchor→seller→hotdeal→review→thumb→stock)를 그대로 사용
        return "pending", g[0], g[1]
    # 제휴 링크: 후보 자체 link 가 없으면 카탈로그에서 검증 링크 매칭
    link = str(cand.get("link") or "")
    if not re.search(r"naver\.me/|lpweb\.kr|linkprice|link\.coupang\.com", link):
        c = match_catalog(cand.get("title"), mode, catalog, allowlist, cand.get("now") or 0) if catalog else None
        if c and re.search(r"naver\.me/|lpweb\.kr|linkprice|link\.coupang\.com", str(c.get("link") or "")):
            cand["link"] = c.get("link")
            if not cand.get("mall") and c.get("mall"):
                cand["mall"] = c.get("mall")
            cand["network"] = pc.aff_network(cand["link"])
            # 카탈로그 판매처가 허용 목록이어야 승격 가능
            if not pc.seller_allowed(cand, allowlist):
                return "pending", "unverified_seller", str(cand.get("mall") or "")
            # 리뷰/평점 재판정
            if not pc.review_ok(cand, allowlist):
                return "pending", "review_unverified", "reviews=%s rating=%s" % (cand.get("reviews"), cand.get("rating"))
        else:
            return "pending", "no_affiliate_link", "제휴 링크 없음"
    # 썸네일 쿼리 보정 후 HTTP 200 확인
    th = pc.fix_thumb(cand.get("thumb"))
    cand["thumb"] = th
    tp = pc.thumb_problem(cand, allowlist)
    if tp:
        return "pending", tp, str(th)[:60]
    if check_http and not http_ok(th):
        return "pending", "thumb_fail", "HTTP != 200 " + str(th)[:60]
    return "approved", None, ""


def candidate_from_api(raw, mode, anchor):
    title = str(raw.get("title") or "")
    now = int(raw.get("now") or 0)
    orig = int(raw.get("orig") or 0) or now
    malls = raw.get("malls") if isinstance(raw.get("malls"), list) else []
    mall = ""
    link = ""
    if malls and isinstance(malls[0], dict):
        mall = str(malls[0].get("name") or "")
        link = str(malls[0].get("url") or "")
    thumb = pc.fix_thumb(raw.get("thumbUrl") or "")
    cat = cat_of(mode, anchor)
    cid_src = raw.get("id") or raw.get("code") or title
    cid = "disc-" + hashlib.sha1(("%s|%s" % (mode, cid_src)).encode("utf-8")).hexdigest()[:12]
    c = {
        "id": cid, "mode": mode, "cat": cat, "anchor": anchor, "title": title,
        "now": now, "orig": orig, "mall": mall, "link": link, "thumb": thumb,
        "reviews": parse_reviews(raw.get("summary")), "rating": None,
        "brand": str(raw.get("brand") or mall or ""), "ip": "",
        "network": pc.aff_network(link), "official": False,
        "source": "discover", "api_id": str(raw.get("id") or ""),
        "in_stock": True, "thumb_ok": True, "status": "pending",
    }
    return c


def ip_of(mode, cand):
    # 간단 IP 추정(다양성 상한용)
    t = cand.get("title") or ""
    for key in ("치이카와|먼작귀", "산리오|시나모롤|쿠로미|헬로키티|마이멜로디|포차코|폼폼푸린|키티", "라부부|labubu|THE MONSTERS", "크라이베이비", "스컬판다", "실바니안", "젤리캣|jellycat"):
        if re.search(key, t, re.I):
            if "치이카와" in key:
                return "chiikawa"
            if "산리오" in key:
                return "sanrio"
            if "라부부" in key:
                return "labubu"
            if "크라이베이비" in key:
                return "crybaby"
            if "스컬판다" in key:
                return "skullpanda"
            if "실바니안" in key:
                return "sylvanian"
            return "jellycat"
    if re.search(r"건담|기동전사|VAKIT", t):
        return "gundam"
    if re.search(r"짱구", t):
        return "shinchan"
    if re.search(r"체인소맨", t):
        return "chainsawman"
    if re.search(r"원피스", t):
        return "onepiece"
    if cand.get("cat") == "lego":
        return "lego"
    if cand.get("cat") == "card":
        return "pokemon" if "포켓몬" in t else "tcg"
    if re.search(r"닌텐도|스위치", t):
        return "nintendo"
    return (cand.get("brand") or "etc").lower()[:16]


def main(argv=None):
    ap = argparse.ArgumentParser(description="최저가 인기순 신규 후보 수집·검증")
    ap.add_argument("--dry-run", action="store_true", help="파일 수정 없이 조회·집계만")
    ap.add_argument("--date", default="", help="KST 날짜 YYYY-MM-DD (기본: 오늘)")
    ap.add_argument("--root", default=pc.ROOT)
    ap.add_argument("--base", default=BASE, help="/api/search 베이스 URL")
    ap.add_argument("--fixture", default="", help="저장된 /api/search 응답 JSON으로 오프라인 실행")
    ap.add_argument("--max-per-query", type=int, default=20, help="쿼리당 검사할 최대 후보 수")
    ap.add_argument("--timeout", type=float, default=25.0)
    ap.add_argument("--sleep", type=float, default=0.15)
    ap.add_argument("--no-http-thumb", action="store_true", help="썸네일 HTTP 200 실측 생략(오프라인 테스트)")
    ap.add_argument("--modes", default="male,female")
    args = ap.parse_args(argv)

    root = args.root
    date_s = args.date or pc.today_kst()
    pc.parse_date(date_s)
    allow = pc.load_allowlist(root)
    hd = pc.load_hotdeals(root)
    pool = pc.load_pool(root)
    queue = pc.load_queue(root)
    catalog = build_catalog(root)

    fixture = None
    if args.fixture:
        fixture = json.load(open(args.fixture, encoding="utf-8"))

    pool_keys = {pc.norm_title_key(x.get("title")) for x in pool.get("items") or []}
    pool_links = {str(x.get("link") or "") for x in pool.get("items") or []}
    qmap = {}
    for c in queue.get("candidates") or []:
        qmap[pc.norm_title_key(c.get("title"))] = c

    stats = {"queries": 0, "raw": 0, "unique": 0, "approved": 0, "pending": 0,
             "reasons": {}, "by_mode_cat": {}, "by_mode": {}, "no_link": 0, "has_link": 0}
    seen = {}
    modes = [m.strip() for m in args.modes.split(",") if m.strip() in QUERY_SETS]
    for mode in modes:
        for catkey, qs in QUERY_SETS[mode].items():
            for q in qs:
                stats["queries"] += 1
                if fixture is not None:
                    data = fixture.get(mode, {}).get(q) if isinstance(fixture, dict) else None
                    if data is None and isinstance(fixture, dict):
                        data = fixture.get(q)
                    if data is None:
                        continue
                else:
                    try:
                        data = fetch_search(args.base, q, args.timeout)
                        if args.sleep:
                            time.sleep(args.sleep)
                    except Exception as e:
                        print("  ! search fail %s: %s" % (q, str(e)[:80]))
                        continue
                items = (data or {}).get("items") or []
                stats["raw"] += len(items)
                for raw in items[: args.max_per_query]:
                    title = str(raw.get("title") or "").strip()
                    if not title:
                        continue
                    nk = pc.norm_title_key(title)
                    if nk in seen:
                        continue
                    seen[nk] = True
                    anchor = guess_anchor(mode, title)
                    cand = candidate_from_api(raw, mode, anchor)
                    cand["ip"] = ip_of(mode, cand)
                    cand["discovered_at"] = date_s
                    cand["last_seen"] = date_s
                    if nk in pool_keys or (cand.get("link") and cand["link"] in pool_links):
                        continue  # 이미 풀에 있는 상품
                    stats["unique"] += 1
                    # 카탈로그 링크 매칭 먼저 시도(있으면 판매처·리뷰 재검증)
                    if not cand.get("link"):
                        m = match_catalog(title, mode, catalog, allow, cand.get("now") or 0)
                        if m and m.get("link"):
                            cand["link"] = m.get("link")
                            cand["mall"] = m.get("mall") or cand.get("mall")
                            cand["network"] = pc.aff_network(cand["link"])
                            if cand.get("brand") in ("", cand.get("mall")):
                                cand["brand"] = str(m.get("brand") or cand.get("mall") or "")
                            if m.get("reviews"):
                                cand["reviews"] = max(int(cand.get("reviews") or 0), int(m.get("reviews") or 0))
                    status, reason, detail = evaluate_candidate(
                        cand, mode, allow, hd[mode + "_top5"], catalog,
                        check_http=(not args.no_http_thumb and fixture is None))
                    if re.search(r"naver\.me/|lpweb\.kr|linkprice|link\.coupang\.com", str(cand.get("link") or "")):
                        stats["has_link"] += 1
                    else:
                        stats["no_link"] += 1
                    key = "%s/%s" % (mode, catkey)
                    stats["by_mode_cat"].setdefault(key, {"seen": 0, "approved": 0, "pending": 0})
                    stats["by_mode_cat"][key]["seen"] += 1
                    if status == "approved":
                        cand["status"] = "approved"
                        cand["pending_reason"] = ""
                        cand["approved_at"] = date_s
                        cand["added_at"] = date_s
                        cand["verified_at"] = date_s
                        stats["approved"] += 1
                        stats["by_mode_cat"][key]["approved"] += 1
                        if not args.dry_run:
                            pool.setdefault("items", []).append(cand)
                            pool_keys.add(nk)
                        if nk in qmap and not args.dry_run:
                            qmap[nk]["status"] = "approved"
                            qmap[nk]["pending_reason"] = ""
                    else:
                        cand["status"] = "pending"
                        cand["pending_reason"] = reason
                        cand["pending_detail"] = detail
                        stats["pending"] += 1
                        stats["reasons"][reason] = stats["reasons"].get(reason, 0) + 1
                        stats["by_mode_cat"][key]["pending"] += 1
                        if nk in qmap:
                            qmap[nk].update({"last_seen": date_s, "pending_reason": reason,
                                             "pending_detail": detail, "status": "pending"})
                        else:
                            queue.setdefault("candidates", []).append(cand)
                            qmap[nk] = cand

    # 통계 출력
    print("=== 최저가 인기순 신규 후보 수집 (date=%s · dry-run=%s · fixture=%s) ===" % (
        date_s, args.dry_run, bool(args.fixture)))
    print("쿼리 %d개 · 원본 %d건 · 중복제외 고유 %d건" % (stats["queries"], stats["raw"], stats["unique"]))
    for k in sorted(stats["by_mode_cat"]):
        v = stats["by_mode_cat"][k]
        print("  %-16s 검사 %3d · 승격 %d · 대기 %d" % (k, v["seen"], v["approved"], v["pending"]))
    print("제휴링크 보유 후보 %d건 · 제휴링크 없음 %d건" % (stats["has_link"], stats["no_link"]))
    print("approved(즉시 승격): %d건" % stats["approved"])
    print("pending(보류): %d건" % stats["pending"])
    for r in sorted(stats["reasons"], key=lambda x: -stats["reasons"][x]):
        print("   - %-18s %d건" % (r, stats["reasons"][r]))

    if args.dry_run:
        print("(dry-run — 파일을 쓰지 않았습니다)")
        return 0

    now_iso = datetime.datetime.now(pc.KST).isoformat(timespec="seconds")
    pool["updated_at"] = now_iso
    queue["updated_at"] = now_iso
    queue["counts"] = {"total": len(queue.get("candidates") or []),
                       "pending": len([c for c in queue.get("candidates") or [] if c.get("status") != "approved"])}
    pc.write_json(os.path.join(root, "data", "popular_pool.json"), pool)
    pc.write_json(os.path.join(root, "data", "popular_candidates_queue.json"), queue)
    print("기록: data/popular_pool.json · data/popular_candidates_queue.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
