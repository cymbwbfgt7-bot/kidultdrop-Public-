#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""애드센스 보강 2차(가이드 50편 + 실물 사진 + /changelog/ + 자동 생성 페이지 noindex 정책 + /ip/ 9장) 자동 검증.

  python3 scripts/seo/verify_adsense_hardening.py

검사 항목
  1. /guide/ 50편 존재·슬러그·title·description·canonical·robots·OG·AdSense·JSON-LD·표·체크리스트·FAQ·내부링크
     · 전 50편 끝에 '최종 검수일: 2026-12-23/2026-12-27' 블록, 관련 7편에 실물 사진·캡션·운영자 실전 메모
  2. /guide/index.html 허브: 50편 카드·카테고리 6개(15/11/11/4/3/6)·통계 50편·ItemList 50개
  3. /p/·/spot/·/zone/·/deal/·/used/·/cal/·/theme/ robots 정책: index·noindex 수와 대상이 index_policy.json 과 일치
  4. sitemap: noindex URL 0건, index 대상 전부 포함, 죽은 URL 없음, 오리지널 비중 40% 이상
  5. 실물 사진 4장: img/guide/ 존재·크기·EXIF 제거, /about/ 에 4장 모두·캡션·메모·최종 검수일
  6. /changelog/: canonical·robots·OG·AdSense·구조화 데이터·about/faq 링크·sitemap·내부 링크
  7. 전 정적 페이지 AdSense 태그, noindex 페이지에도 AdSense 유지
  8. /ip/ 9장(허브+8종): canonical·robots index·OG·AdSense·h1·sitemap 포함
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
TODAY = "2026-12-23"
REVIEW = "최종 검수일: <b>2026-12-23</b>"
REVIEW_DATES = ("최종 검수일: <b>2026-12-23</b>", "최종 검수일: <b>2026-12-27</b>", "최종 검수일: <b>2026-12-30</b>", "최종 검수일: <b>2026-12-31</b>")  # 12-27 1·2차 추가 20편 · 12-30 hongdae-gacha-night-map 매장 DB 반영

NEW_SLUGS = [
    "lego-retirement-investing", "bricklink-import-duty", "pokemon-card-box-check",
    "popmart-labubu-guide", "sylvanian-used-check", "nendoroid-scale-fake",
    "figure-storage-yellowing", "busan-daegu-gacha-route", "suwon-daejeon-gacha-route",
    "japan-akihabara-shopping", "tcg-grading-psa-bgs", "mechanical-keyboard-switch",
    "tamagotchi-retro-price", "kidult-gift-budget", "card-payment-gacha-guide",
]
NEW_SLUGS_2 = [
    "avengers-doomsday-lego", "lego-genuine-vs-compatible", "used-direct-trade-safety",
    "japan-figure-packing-duty", "year-end-gift-openrun",
]
NEW_SLUGS_3 = [
    "lego-starter-sets-2027", "onepiece-card-game-start", "hongdae-gacha-night-map",
    "seongsu-popup-gacha-route", "kukje-9f-figure-gacha", "sanrio-gacha-keyring-price",
    "switch2-games-2027", "sylvanian-starter-sets", "gundam-base-store-map",
    "photocard-album-storage",
]
NEW_SLUGS_4 = [
    "chiikawa-goods-price-2027", "gacha-duplicate-resale", "lego-star-wars-2027",
    "lego-botanical-gift-2027", "nendoroid-figure-preorder-2027", "ichiban-kuji-2027",
    "bupyeong-gacha-route", "jamsil-gacha-route", "pokemon-card-box-price",
    "switch2-accessories-2027",
]
NEW_SLUGS_5 = [
    "lego-5002123-darth-revan-real-check", "lego-ninjago-70621-70625-collection",
    "ichibankuji-masterlise-box-check", "chiikawa-plush-real-photos",
    "lego-star-wars-75051-75087-collection", "pokemon-card-plush-collection",
]
OLD_SLUGS = [
    "card-sleeve-toploader", "chiikawa-sanrio-fake-check", "gacha-kuji-odds", "gunpla-grade-guide",
    "lego-old-brick-check", "preorder-calendar-tips", "price-data-method", "seoul-gacha-route",
    "shipping-total-price", "used-market-3-apps",
]
ALL_SLUGS = OLD_SLUGS + NEW_SLUGS + NEW_SLUGS_2 + NEW_SLUGS_3 + NEW_SLUGS_4 + NEW_SLUGS_5
STRICT_SLUGS = NEW_SLUGS + NEW_SLUGS_2 + NEW_SLUGS_3 + NEW_SLUGS_4 + NEW_SLUGS_5
CAT_COUNTS = [("사기 전에", 16), ("매장·동선", 11), ("중고·가품", 15), ("보관", 5), ("해외·직구", 3), ("팁·예산", 6)]
IP_SLUGS = ["lego", "chiikawa", "sanrio", "gunpla", "pokemon-card", "sylvanian", "one-piece", "switch2"]
# 2026-12-31 2라운드: AdSense 감사 C등급 12편 — noindex,follow + sitemap 제외 (thin_hardening_1231.py)
C12_SLUGS = ["card-payment-gacha-guide", "card-sleeve-toploader", "japan-akihabara-shopping", "kidult-gift-budget",
             "mechanical-keyboard-switch", "nendoroid-scale-fake", "pokemon-card-box-check", "preorder-calendar-tips",
             "sylvanian-used-check", "tamagotchi-retro-price", "used-direct-trade-safety", "year-end-gift-openrun"]

PHOTOS = {
    "real-starwars-case.jpg": (750, 1000),
    "real-marvel-shelf.jpg": (1000, 750),
    "real-figure-shelf.jpg": (1000, 750),
    "real-gacha-display.jpg": (1000, 750),
}
PHOTO_GUIDES = {
    "figure-storage-yellowing": "real-figure-shelf.jpg",
    "lego-old-brick-check": "real-starwars-case.jpg",
    "lego-retirement-investing": "real-marvel-shelf.jpg",
    "seoul-gacha-route": "real-gacha-display.jpg",
    "chiikawa-sanrio-fake-check": "real-figure-shelf.jpg",
    "avengers-doomsday-lego": "real-marvel-shelf.jpg",
    "japan-figure-packing-duty": "real-gacha-display.jpg",
    "lego-5002123-darth-revan-real-check": "revan-front.jpg",
    "lego-ninjago-70621-70625-collection": "ninjago-70621-70625.jpg",
    "ichibankuji-masterlise-box-check": "ichibankuji-ritya.jpg",
    "chiikawa-plush-real-photos": "chiikawa-mascots.jpg",
    "lego-star-wars-75051-75087-collection": "sw-75051-75087.jpg",
    "pokemon-card-plush-collection": "pokemon-houdin.jpg",
}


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

    # ── 1) 가이드 30편 ──────────────────────────────────────────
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
        if slug in STRICT_SLUGS:
            chk(50 <= len(desc) <= 165, f"{pre}: description 길이 {len(desc)}")
        else:
            chk(20 <= len(desc) <= 165, f"{pre}: description 길이 {len(desc)}")
        seen_desc.setdefault(desc, []).append(slug)
        chk(f'<link rel="canonical" href="{SITE}/guide/{slug}/">' in s, f"{pre}: canonical")
        if slug in C12_SLUGS:
            chk('<meta name="robots" content="noindex,follow">' in s, f"{pre}: C등급 noindex,follow 아님")
        else:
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
        chk(len(lds) == 3, f"{pre}: JSON-LD {len(lds)}개")
        for i, b in enumerate(lds):
            try:
                d = json.loads(b)
                if i == 0:
                    chk(d.get("@type") == "Article" and d.get("headline") != "" and slug in d.get("url", ""), f"{pre}: Article LD")
                if i == 1:
                    chk(d.get("@type") == "BreadcrumbList" and slug in json.dumps(d), f"{pre}: Breadcrumb LD")
                if i == 2:
                    qs = (d.get("mainEntity") or []) if isinstance(d, dict) else []
                    chk(d.get("@type") == "FAQPage" and len(qs) >= 3 and all(q.get("name") and q.get("acceptedAnswer", {}).get("text") for q in qs),
                        f"{pre}: FAQPage LD 문항 {len(qs)}개")
            except Exception as ex:  # noqa: BLE001
                problems.append(f"{pre}: JSON-LD 파싱 {ex}")
        body = s.split('<div class="art">', 1)[-1].split("이어서 읽기")[0]
        if slug in STRICT_SLUGS:
            chk(body.count("<table") >= 1, f"{pre}: 표 없음")
            chk('class="chk"' in body, f"{pre}: 체크리스트 없음")
            chk(body.count("<details>") >= 2, f"{pre}: FAQ {body.count('<details>')}개")
            chk('class="note"' in body, f"{pre}: note 없음")
        chk('class="linkrow"' in body, f"{pre}: 관련 링크 없음")
        chk("이어서 읽기" in s and "전체 56편" in s, f"{pre}: 이어서 읽기/전체 56편")
        chk(s.count('/guide/') >= 25 and "guide/" in s, f"{pre}: 푸터 가이드 링크")
        chk(any(r in s for r in REVIEW_DATES), f"{pre}: 최종 검수일 블록 없음")
        # 실물 사진이 들어간 편
        if slug in PHOTO_GUIDES:
            img = PHOTO_GUIDES[slug]
            chk(f'src="/img/guide/{img}"' in s, f"{pre}: 실물 사진 {img} 없음")
            chk('<figure class="fig' in s and "<figcaption>" in s, f"{pre}: 사진 캡션 구조 없음")
            chk("운영자 실전 메모" in s, f"{pre}: 운영자 실전 메모 없음")
            chk(s.count('alt="') >= 1, f"{pre}: 이미지 alt 없음")
        # 내부 링크 존재 확인
        for href in re.findall(r'href="(/[^"]*)"', s):
            if href.startswith("//"):
                continue
            if resolve(href) is None:
                problems.append(f"{pre}: 죽은 내부 링크 {href}")
            checks += 1
        for src in re.findall(r'<img[^>]+src="(/[^"]*)"', s):
            if resolve(src) is None:
                problems.append(f"{pre}: 죽은 이미지 {src}")
            checks += 1
    for t, ss in seen_titles.items():
        chk(len(ss) == 1, f"title 중복: {t} ({ss})")
    for d, ss in seen_desc.items():
        chk(len(ss) == 1, f"description 중복: {ss}")

    # ── 2) 허브 ─────────────────────────────────────────────────
    hub = open(os.path.join(ROOT, "guide", "index.html"), encoding="utf-8").read()
    chk('<div class="s"><div class="k">가이드</div><div class="v">56편</div></div>' in hub, "허브 통계 56편")
    chk("실전 가이드 56편" in hub, "허브 description 56편")
    for slug in ALL_SLUGS:
        chk(f'href="/guide/{slug}/"' in hub, f"허브에 {slug} 카드 없음")
    for cat, n in CAT_COUNTS:
        m = re.search(r'<h2>' + re.escape(cat) + r'</h2><span class="aside">(\d+)편</span>', hub)
        chk(bool(m) and int(m.group(1)) == n, f"허브 카테고리 {cat}편 수")
    lds = re.findall(r'<script type="application/ld\+json">(.*?)</script>', hub, re.S)
    chk(len(lds) == 3, f"허브 JSON-LD {len(lds)}개")
    try:
        il = json.loads(lds[2])
        chk(il.get("@type") == "ItemList" and len(il.get("itemListElement", [])) == 56, "허브 ItemList 56개")
    except Exception as ex:  # noqa: BLE001
        problems.append(f"허브 JSON-LD 파싱 {ex}")
    for href in re.findall(r'href="(/[^"]*)"', hub):
        if resolve(href) is None:
            problems.append(f"허브: 죽은 내부 링크 {href}")
        checks += 1

    # 가이드 편수 문구
    chk("가이드 56편" in open(os.path.join(ROOT, "about", "index.html"), encoding="utf-8").read(), "about 가이드 50편 문구")
    faq = open(os.path.join(ROOT, "faq", "index.html"), encoding="utf-8").read()
    chk('<div class="k">가이드</div><div class="v">56편</div>' in faq, "faq 가이드 50편 통계")
    chk("가이드 56편" in open(os.path.join(ROOT, "terms", "index.html"), encoding="utf-8").read(), "terms 가이드 50편 문구")
    home = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    chk("가이드 56편" in home and "56편으로 정리" in home, "홈 가이드 56편 문구 2곳")
    chk("가이드 40편" not in home and "40편으로 정리" not in home, "홈에 40편 문구 잔존")

    # ── 3) robots 정책 ──────────────────────────────────────────
    sys.path.insert(0, HERE)
    import thin_noindex as T  # noqa: E402
    policy = T.load_policy()
    plan = T.build_plan(policy)
    n_index = n_noindex = 0
    for sec in T.SECTIONS:
        keep = plan["keep"][sec]
        noidx = plan["noindex"][sec]
        for slug in sorted(keep):
            fp = os.path.join(ROOT, sec, slug, "index.html")
            if not os.path.exists(fp):
                continue  # 페이지가 아닌 자산 디렉터리(예: cal/feed/ .ics)는 건너뜁니다
            s = open(fp, encoding="utf-8").read()
            m = re.search(r'<meta name="robots" content="([^"]*)">', s)
            chk(m and m.group(1) == T.ROBOTS_INDEX, f"{sec}/{slug}: index 여야 함 ({m.group(1) if m else None})")
            chk(ADS in s, f"{sec}/{slug}: AdSense 없음")
            n_index += 1
        for slug in sorted(noidx):
            fp = os.path.join(ROOT, sec, slug, "index.html")
            if not os.path.exists(fp):
                continue  # cal/feed/ 처럼 index.html 없는 디렉터리 FileNotFoundError 방지
            s = open(fp, encoding="utf-8").read()
            m = re.search(r'<meta name="robots" content="([^"]*)">', s)
            chk(m and m.group(1) == T.ROBOTS_NOINDEX, f"{sec}/{slug}: noindex 여야 함 ({m.group(1) if m else None})")
            chk(ADS in s, f"{sec}/{slug}: noindex인데 AdSense 없음")
            chk('<link rel="canonical"' in s, f"{sec}/{slug}: canonical 없음")
            n_noindex += 1

    # ── 4) sitemap ──────────────────────────────────────────────
    sm = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    locs = re.findall(r"<loc>([^<]+)</loc>", sm)
    locset = set(locs)
    chk(len(locs) == len(locset), "sitemap 중복 URL")
    noindex_locs = set()
    keep_locs = set()
    for sec in T.SECTIONS:
        noindex_locs |= {f"{SITE}/{sec}/{s}/" for s in plan["noindex"][sec]}
        keep_locs |= {f"{SITE}/{sec}/{s}/" for s in plan["keep"][sec]}
    chk(not (locset & noindex_locs), f"sitemap에 noindex {len(locset & noindex_locs)}건")
    miss_keep = sorted(keep_locs - locset)
    chk(not miss_keep, f"sitemap에 유지 대상 누락 {len(miss_keep)}건: {miss_keep[:3]}")
    for slug in ALL_SLUGS:
        if slug in C12_SLUGS:
            chk(f"{SITE}/guide/{slug}/" not in locset, f"sitemap에 noindex guide/{slug} 남음")
        else:
            chk(f"{SITE}/guide/{slug}/" in locset, f"sitemap에 guide/{slug} 누락")
    for u in ("/guide/", "/tools/", "/zone/", "/cal/", "/spot/", "/", "/about/",
              "/terms/", "/privacy/", "/faq/", "/changelog/", "/radar/"):
        chk(f"{SITE}{u}" in locset, f"sitemap에 {u} 누락")
    orig = T.original_locs(locs, policy)
    share = round(len(orig) / max(1, len(locs)) * 100, 1)
    chk(share >= float(policy.get("min_original_share_pct", 40.0)), f"오리지널 비중 {share}% < 40%")
    dead = []
    for loc in locs:
        rel = loc.replace(SITE, "")
        fp = os.path.join(ROOT, rel.lstrip("/"))
        if rel.endswith("/"):
            fp = os.path.join(fp, "index.html")
        if not os.path.exists(fp):
            dead.append(rel)
    chk(len(dead) == 0, f"sitemap 죽은 URL {len(dead)}건: {dead[:5]}")

    # ── 4b) /ip/ 9장 (통합 허브 + IP 8종) — 2026-12-31 2라운드: noindex,follow + sitemap 제외 ──
    ip_locs = [f"{SITE}/ip/"] + [f"{SITE}/ip/{slug}/" for slug in IP_SLUGS]
    for u in ip_locs:
        chk(u not in locset, f"sitemap에 noindex /ip/ URL 남음: {u}")
    for slug in [""] + IP_SLUGS:
        rel = f"ip/{slug}/index.html" if slug else "ip/index.html"
        fp = os.path.join(ROOT, rel)
        pre = f"ip/{slug}" if slug else "ip"
        url = f"{SITE}/ip/{slug}/" if slug else f"{SITE}/ip/"
        chk(os.path.exists(fp), f"{pre}: 파일 없음")
        if not os.path.exists(fp):
            continue
        s = open(fp, encoding="utf-8").read()
        m = re.search(r"<title>(.*?)</title>", s)
        chk(bool(m) and m.group(1).endswith("| 키덜트드롭"), f"{pre}: title")
        chk(f'<link rel="canonical" href="{url}">' in s, f"{pre}: canonical")
        chk('<meta name="robots" content="noindex,follow">' in s, f"{pre}: robots noindex,follow 아님")
        chk(f'<meta property="og:url" content="{url}">' in s, f"{pre}: og:url")
        chk('property="og:image"' in s, f"{pre}: og:image")
        chk(f'<meta name="google-adsense-account" content="ca-pub-6596478826945070">' in s, f"{pre}: adsense account")
        chk(ADS in s, f"{pre}: adsense script")
        chk(s.count("<h1") == 1, f"{pre}: h1 {s.count('<h1')}")
        for href in re.findall(r'href="(/[^"]*)"', s):
            if href.startswith("//"):
                continue
            if resolve(href) is None:
                problems.append(f"{pre}: 죽은 내부 링크 {href}")
            checks += 1

    # ── 4c) 2026-12-31 2라운드 — C 12편 + 섹션 허브 3 + /stores/ noindex,follow(총 25장) ──
    for slug in C12_SLUGS:
        fp = os.path.join(ROOT, "guide", slug, "index.html")
        s = open(fp, encoding="utf-8").read()
        chk('<meta name="robots" content="noindex,follow">' in s, f"guide/{slug}: C등급 noindex 아님")
        chk(f"{SITE}/guide/{slug}/" not in locset, f"sitemap에 noindex guide/{slug} 남음")
        chk('class="kd-byline' not in s, f"guide/{slug}: C등급에 바이라인 있음")
    for rel, url in (("deal/index.html", f"{SITE}/deal/"), ("used/index.html", f"{SITE}/used/"),
                     ("theme/index.html", f"{SITE}/theme/"), ("stores/index.html", f"{SITE}/stores/")):
        fp = os.path.join(ROOT, rel)
        s = open(fp, encoding="utf-8").read()
        chk('<meta name="robots" content="noindex,follow">' in s, f"{rel}: noindex 아님")
        chk(url not in locset, f"sitemap에 noindex {url} 남음")
    # 2라운드 E-E-A-T 바이라인: 실사진 6편 A형(+실제 사진 장수), 나머지 44편 B형
    PHOTO_N = {"lego-5002123-darth-revan-real-check": 2, "lego-ninjago-70621-70625-collection": 1,
               "ichibankuji-masterlise-box-check": 2, "chiikawa-plush-real-photos": 3,
               "lego-star-wars-75051-75087-collection": 1, "pokemon-card-plush-collection": 2}
    for slug, n in PHOTO_N.items():
        s = open(os.path.join(ROOT, "guide", slug, "index.html"), encoding="utf-8").read()
        chk('class="kd-byline kd-byline--photo"' in s, f"guide/{slug}: A형 바이라인 없음")
        chk(f"실물 사진 <b>{n}장</b>" in s and "kd-byline--photo" in s, f"guide/{slug}: 바이라인 사진 장수 {n}장 아님")
        chk(s.count('<figure class="fig') == n, f"guide/{slug}: figure 수 != {n}")
    for slug in ALL_SLUGS:
        if slug in C12_SLUGS or slug in PHOTO_N:
            continue
        s = open(os.path.join(ROOT, "guide", slug, "index.html"), encoding="utf-8").read()
        chk('class="kd-byline kd-byline--data"' in s, f"guide/{slug}: B형 바이라인 없음")
        chk('확인 <b>2026-12-31</b>' in s, f"guide/{slug}: 확인일 2026-12-31 아님")
    about2 = open(os.path.join(ROOT, "about", "index.html"), encoding="utf-8").read()
    chk("운영자는 이렇게 모읍니다" in about2, "about 1인칭 운영자 서사 없음")
    chk("다스 레반 5002123 미개봉을 당근마켓에서 38만 원에 샀고" in about2, "about 서사 핵심 사실 누락")

    # ── 5) 실물 사진·about ──────────────────────────────────────
    try:
        from PIL import Image
    except Exception:  # noqa: BLE001
        Image = None
    for fn, size in PHOTOS.items():
        fp = os.path.join(ROOT, "img", "guide", fn)
        chk(os.path.exists(fp), f"사진 없음: img/guide/{fn}")
        if not os.path.exists(fp):
            continue
        raw = open(fp, "rb").read()
        chk(b"Exif" not in raw and b"exif" not in raw[:64].lower(), f"{fn}: EXIF 마커 남음")
        chk(len(raw) <= 300 * 1024, f"{fn}: 용량 {len(raw)//1024}KB > 300KB")
        if Image is not None:
            im = Image.open(fp)
            chk(im.size == size, f"{fn}: 크기 {im.size} != {size}")
            chk(not dict(im.getexif()), f"{fn}: EXIF 정보 남음")
            chk(im.format == "JPEG", f"{fn}: JPEG 아님")
    about = open(os.path.join(ROOT, "about", "index.html"), encoding="utf-8").read()
    for fn in PHOTOS:
        chk(f'src="/img/guide/{fn}"' in about, f"about에 사진 {fn} 없음")
    chk("운영자가 직접 모은 실물 사진" in about, "about 실물 사진 섹션 없음")
    chk("운영자 실전 메모" in about, "about 운영자 실전 메모 없음")
    chk(REVIEW in about, "about 최종 검수일 블록 없음")
    chk('alt="' in about and "<figcaption>" in about, "about 사진 캡션/alt 없음")
    chk('href="/changelog/"' in about, "about changelog 링크 없음")

    # ── 6) /changelog/ ──────────────────────────────────────────
    clp = os.path.join(ROOT, "changelog", "index.html")
    chk(os.path.exists(clp), "changelog/index.html 없음")
    if os.path.exists(clp):
        c = open(clp, encoding="utf-8").read()
        chk("<title>수정·데이터 보강·제보 반영 이력 | 키덜트드롭</title>" in c, "changelog title")
        chk(f'<link rel="canonical" href="{SITE}/changelog/">' in c, "changelog canonical")
        chk('<meta name="robots" content="index,follow,max-image-preview:large">' in c, "changelog robots")
        chk(ADS in c and 'google-adsense-account' in c, "changelog AdSense")
        for prop in ("og:type", "og:title", "og:description", "og:url", "og:image", "og:locale"):
            chk(f'property="{prop}"' in c, f"changelog {prop}")
        chk(f'<meta property="og:url" content="{SITE}/changelog/">' in c, "changelog og:url")
        chk('name="twitter:card"' in c and 'name="twitter:title"' in c, "changelog twitter")
        chk(c.count("<h1") == 1, "changelog h1")
        chk("2026-12-06" in c and "2026-12-23" in c, "changelog 날짜 이력")
        for bad in ("ckey", "token", "secret", "다산로", "5719-0755", "hseo1024"):
            chk(bad not in c, f"changelog 민감 문자열 {bad}")
        lds = re.findall(r'<script type="application/ld\+json">(.*?)</script>', c, re.S)
        chk(len(lds) == 1, f"changelog JSON-LD {len(lds)}개")
        try:
            chk(json.loads(lds[0]).get("@type") == "WebPage", "changelog WebPage LD")
        except Exception as ex:  # noqa: BLE001
            problems.append(f"changelog JSON-LD 파싱 {ex}")
        for href in re.findall(r'href="(/[^"]*)"', c):
            if resolve(href) is None:
                problems.append(f"changelog: 죽은 내부 링크 {href}")
            checks += 1
    chk('href="/changelog/"' in faq, "faq changelog 링크 없음")
    chk('href="/changelog/"' in open(os.path.join(ROOT, "terms", "index.html"), encoding="utf-8").read(), "terms changelog 링크")

    # ── 7) 전 정적 HTML AdSense (qa_verify와 동일 범위 + guide + changelog) ──
    dirs = ["p", "spot", "deal", "zone", "used", "guide", "tools", "cal", "theme", "changelog", "ip"]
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

    print("=== 애드센스 보강 검증 (2차) ===")
    print(f"guide: {len(ALL_SLUGS)}편 / 허브 카드 {len(ALL_SLUGS)} / sitemap {len(locs)} URL / 오리지널 {len(orig)}장 = {share}%")
    for sec in T.SECTIONS:
        print(f"/{sec}/ {len(plan[sec + '_dirs'])}장 = index {len(plan['keep'][sec])} · noindex {len(plan['noindex'][sec])}")
    print(f"사진 {len(PHOTOS)}장 (EXIF 제거) · 사진 가이드 {len(PHOTO_GUIDES)}편 · changelog {'OK' if os.path.exists(clp) else '없음'}")
    print(f"AdSense 포함 {total - miss}/{total}")
    print(f"검사 {checks}건 · 문제 {len(problems)}건")
    if problems:
        for p in problems[:50]:
            print(" FAIL", p)
        sys.exit(1)
    print("ALL PASS")


if __name__ == "__main__":
    main()
