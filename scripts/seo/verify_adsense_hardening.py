#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""애드센스 보강(가이드 25편 + /p/·/spot/ noindex 정책) 자동 검증.

  python3 scripts/seo/verify_adsense_hardening.py

검사 항목
  1. /guide/ 25편 존재·슬러그·title·description·canonical·robots·OG·AdSense·JSON-LD·표·체크리스트·FAQ·내부링크
  2. /guide/index.html 허브: 25편 카드·카테고리 6개·통계 25편·ItemList 25개
  3. /p/·/spot/ robots 정책: index·noindex 수와 대상이 index_policy.json 과 일치
  4. sitemap: noindex URL 0건, index 대상 /p/·/spot/·/guide/ 25편 전부 포함, 죽은 URL 없음
  5. 전 정적 페이지 AdSense 태그, noindex 페이지에도 AdSense·본문 링크 유지, 내부 링크 대상 존재
"""
import glob
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SITE = "https://kidultdrop.com"
ADS = "adsbygoogle.js?client=ca-pub-6596478826945070"

NEW_SLUGS = [
    "lego-retirement-investing", "bricklink-import-duty", "pokemon-card-box-check",
    "popmart-labubu-guide", "sylvanian-used-check", "nendoroid-scale-fake",
    "figure-storage-yellowing", "busan-daegu-gacha-route", "suwon-daejeon-gacha-route",
    "japan-akihabara-shopping", "tcg-grading-psa-bgs", "mechanical-keyboard-switch",
    "tamagotchi-retro-price", "kidult-gift-budget", "card-payment-gacha-guide",
]
OLD_SLUGS = [
    "card-sleeve-toploader", "chiikawa-sanrio-fake-check", "gacha-kuji-odds", "gunpla-grade-guide",
    "lego-old-brick-check", "preorder-calendar-tips", "price-data-method", "seoul-gacha-route",
    "shipping-total-price", "used-market-3-apps",
]
ALL_SLUGS = OLD_SLUGS + NEW_SLUGS


def resolve(href):
    """내부 경로를 파일로 변환. 존재하지 않으면 None."""
    p = href.split("#")[0].split("?")[0]
    if p in ("", "/"):
        return os.path.join(ROOT, "index.html") if os.path.exists(os.path.join(ROOT, "index.html")) else None
    if p.startswith("/"):
        fp = os.path.join(ROOT, p.lstrip("/"))
        if p.endswith("/"):
            fp = os.path.join(fp, "index.html")
        if os.path.exists(fp):
            return fp
        if os.path.isdir(fp) and os.path.exists(os.path.join(fp, "index.html")):
            return os.path.join(fp, "index.html")
        return None
    return None


def main():
    problems = []
    checks = 0

    def chk(cond, msg):
        nonlocal checks
        checks += 1
        if not cond:
            problems.append(msg)

    # ── 1) 가이드 25편 ──────────────────────────────────────────
    guide_files = sorted(glob.glob(os.path.join(ROOT, "guide", "*", "index.html")))
    slugs = {os.path.basename(os.path.dirname(f)) for f in guide_files}
    chk(slugs == set(ALL_SLUGS), f"guide 슬러그 불일치: 부족 {sorted(set(ALL_SLUGS) - slugs)} · 초과 {sorted(slugs - set(ALL_SLUGS))}")

    seen_titles, seen_desc = {}, {}
    for slug in ALL_SLUGS:
        f = os.path.join(ROOT, "guide", slug, "index.html")
        if not os.path.exists(f):
            problems.append(f"guide/{slug} 없음")
            continue
        s = open(f, encoding="utf-8").read()
        pre = f"guide/{slug}"
        m = re.search(r"<title>(.*?)</title>", s)
        chk(bool(m) and m.group(1).endswith("| 키덜트드롭") and len(m.group(1)) <= 100, f"{pre}: title")
        title = html.unescape(m.group(1)) if m else ""
        seen_titles.setdefault(title, []).append(slug)
        m = re.search(r'<meta name="description" content="([^"]*)"', s)
        desc = html.unescape(m.group(1)) if m else ""
        if slug in NEW_SLUGS:
            chk(50 <= len(desc) <= 165, f"{pre}: description 길이 {len(desc)}")
        else:
            chk(20 <= len(desc) <= 165, f"{pre}: description 길이 {len(desc)}")
        seen_desc.setdefault(desc, []).append(slug)
        chk(f'<link rel="canonical" href="{SITE}/guide/{slug}/">' in s, f"{pre}: canonical")
        chk('<meta name="robots" content="index,follow,max-image-preview:large">' in s, f"{pre}: robots index 아님")
        for prop in ("og:type", "og:site_name", "og:title", "og:description", "og:url", "og:image", "og:image:width",
                     "og:image:height", "og:image:alt", "og:locale"):
            chk(f'property="{prop}"' in s, f"{pre}: {prop} 없음")
        chk(f'<meta property="og:url" content="{SITE}/guide/{slug}/">' in s, f"{pre}: og:url")
        chk('name="twitter:card"' in s and 'name="twitter:title"' in s, f"{pre}: twitter 카드")
        chk(f'<meta name="google-adsense-account" content="ca-pub-6596478826945070">' in s, f"{pre}: adsense account")
        chk(ADS in s, f"{pre}: adsense script")
        chk(s.count("<h1") == 1, f"{pre}: h1 {s.count('<h1')}")
        chk('<span class="sep">›</span><a href="/guide/">가이드</a>' in s, f"{pre}: 빵부스러기")
        chk('class="topbar"' in s and '‹ 도구 전체' not in s, f"{pre}: 헤더")
        lds = re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
        chk(len(lds) == 2, f"{pre}: JSON-LD {len(lds)}개")
        for i, b in enumerate(lds):
            try:
                d = json.loads(b)
                if i == 0:
                    chk(d.get("@type") == "Article" and d.get("headline") != "" and slug in d.get("url", ""), f"{pre}: Article LD")
                if i == 1:
                    chk(d.get("@type") == "BreadcrumbList" and slug in json.dumps(d), f"{pre}: Breadcrumb LD")
            except Exception as ex:  # noqa: BLE001
                problems.append(f"{pre}: JSON-LD 파싱 {ex}")
        body = s.split('<div class="art">', 1)[-1].split("이어서 읽기")[0]
        if slug in NEW_SLUGS:
            chk(body.count("<table") >= 1, f"{pre}: 표 없음")
            chk('class="chk"' in body, f"{pre}: 체크리스트 없음")
            chk(body.count("<details>") >= 2, f"{pre}: FAQ {body.count('<details>')}개")
            chk('class="note"' in body, f"{pre}: note 없음")
        chk('class="linkrow"' in body, f"{pre}: 관련 링크 없음")
        chk("이어서 읽기" in s and "전체 25편" in s, f"{pre}: 이어서 읽기/전체 25편")
        chk(s.count('/guide/') >= 25 and "guide/" in s, f"{pre}: 푸터 가이드 링크")
        # 내부 링크 존재 확인
        for href in re.findall(r'href="(/[^"]*)"', s):
            if href.startswith("//"):
                continue
            if resolve(href) is None:
                problems.append(f"{pre}: 죽은 내부 링크 {href}")
            checks += 1
    for t, ss in seen_titles.items():
        chk(len(ss) == 1, f"title 중복: {t} ({ss})")
    for d, ss in seen_desc.items():
        chk(len(ss) == 1, f"description 중복: {ss}")

    # ── 2) 허브 ─────────────────────────────────────────────────
    hub = open(os.path.join(ROOT, "guide", "index.html"), encoding="utf-8").read()
    chk('<div class="s"><div class="k">가이드</div><div class="v">25편</div></div>' in hub, "허브 통계 25편")
    chk("실전 가이드 25편" in hub, "허브 description 25편")
    for slug in ALL_SLUGS:
        chk(f'href="/guide/{slug}/"' in hub, f"허브에 {slug} 카드 없음")
    for cat, n in (("사기 전에", 5), ("매장·동선", 4), ("중고·가품", 8), ("보관", 3), ("해외·직구", 2), ("팁·예산", 3)):
        m = re.search(r'<h2>' + re.escape(cat) + r'</h2><span class="aside">(\d+)편</span>', hub)
        chk(bool(m) and int(m.group(1)) == n, f"허브 카테고리 {cat}편 수")
    lds = re.findall(r'<script type="application/ld\+json">(.*?)</script>', hub, re.S)
    chk(len(lds) == 3, f"허브 JSON-LD {len(lds)}개")
    try:
        il = json.loads(lds[2])
        chk(il.get("@type") == "ItemList" and len(il.get("itemListElement", [])) == 25, "허브 ItemList 25개")
    except Exception as ex:  # noqa: BLE001
        problems.append(f"허브 JSON-LD 파싱 {ex}")
    for href in re.findall(r'href="(/[^"]*)"', hub):
        if resolve(href) is None:
            problems.append(f"허브: 죽은 내부 링크 {href}")
        checks += 1

    # ── 3) robots 정책 ──────────────────────────────────────────
    sys.path.insert(0, HERE)
    import thin_noindex as T  # noqa: E402
    policy = T.load_policy()
    plan = T.build_plan(policy)
    n_index = n_noindex = 0
    for kind in ("p", "spot"):
        keep = plan[f"keep_{kind}"]
        noidx = plan[f"noindex_{kind}"]
        for slug in sorted(keep):
            s = open(os.path.join(ROOT, kind, slug, "index.html"), encoding="utf-8").read()
            m = re.search(r'<meta name="robots" content="([^"]*)">', s)
            chk(m and m.group(1) == T.ROBOTS_INDEX, f"{kind}/{slug}: index 여야 함 ({m.group(1) if m else None})")
            chk(ADS in s, f"{kind}/{slug}: AdSense 없음")
            n_index += 1
        for slug in sorted(noidx):
            s = open(os.path.join(ROOT, kind, slug, "index.html"), encoding="utf-8").read()
            m = re.search(r'<meta name="robots" content="([^"]*)">', s)
            chk(m and m.group(1) == T.ROBOTS_NOINDEX, f"{kind}/{slug}: noindex 여야 함 ({m.group(1) if m else None})")
            chk(ADS in s, f"{kind}/{slug}: noindex인데 AdSense 없음")
            chk('<link rel="canonical"' in s and 'href="/go' in s or 'lpweb.kr' in s or kind == "spot", f"{kind}/{slug}: 링크/제휴 흔적")
            n_noindex += 1

    # ── 4) sitemap ──────────────────────────────────────────────
    sm = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    locs = re.findall(r"<loc>([^<]+)</loc>", sm)
    locset = set(locs)
    chk(len(locs) == len(locset), "sitemap 중복 URL")
    noindex_locs = {f"{SITE}/p/{s}/" for s in plan["noindex_p"]} | {f"{SITE}/spot/{s}/" for s in plan["noindex_spot"]}
    chk(not (locset & noindex_locs), f"sitemap에 noindex {len(locset & noindex_locs)}건")
    for slug in plan["keep_p"]:
        chk(f"{SITE}/p/{slug}/" in locset, f"sitemap에 유지 /p/{slug}/ 누락")
    for slug in plan["keep_spot"]:
        chk(f"{SITE}/spot/{slug}/" in locset, f"sitemap에 유지 /spot/{slug}/ 누락")
    chk(f"{SITE}/spot/" in locset, "sitemap에 /spot/ 누락")
    for slug in ALL_SLUGS:
        chk(f"{SITE}/guide/{slug}/" in locset, f"sitemap에 guide/{slug} 누락")
    chk(f"{SITE}/guide/" in locset, "sitemap에 /guide/ 누락")
    dead = []
    for loc in locs:
        rel = loc.replace(SITE, "")
        fp = os.path.join(ROOT, rel.lstrip("/"))
        if rel.endswith("/"):
            fp = os.path.join(fp, "index.html")
        if not os.path.exists(fp):
            dead.append(rel)
    chk(len(dead) == 0, f"sitemap 죽은 URL {len(dead)}건: {dead[:5]}")

    # ── 5) 전 정적 HTML AdSense (qa_verify와 동일 범위 + guide) ──
    dirs = ["p", "spot", "deal", "zone", "used", "guide", "tools", "cal", "theme"]
    total = miss = 0
    for d in dirs:
        for f in glob.glob(os.path.join(ROOT, d, "**", "*.html"), recursive=True):
            total += 1
            s = open(f, encoding="utf-8", errors="replace").read()
            if ADS not in s or "google-adsense-account" not in s:
                miss += 1
                if miss <= 5:
                    problems.append(f"AdSense 누락: {os.path.relpath(f, ROOT)}")
    chk(miss == 0, f"AdSense 누락 {miss}/{total}")
    checks += 1

    print("=== 애드센스 보강 검증 ===")
    print(f"guide: 25편 / 허브 카드 25 / sitemap {len(locs)} URL")
    print(f"/p/ {len(plan['p_dirs'])}장 = index {len(plan['keep_p'])} · noindex {len(plan['noindex_p'])}")
    print(f"/spot/ {len(plan['spot_dirs'])}장 = index {len(plan['keep_spot'])} · noindex {len(plan['noindex_spot'])}")
    print(f"AdSense 포함 {total - miss}/{total}")
    print(f"검사 {checks}건 · 문제 {len(problems)}건")
    if problems:
        for p in problems[:40]:
            print(" FAIL", p)
        sys.exit(1)
    print("ALL PASS")


if __name__ == "__main__":
    main()
