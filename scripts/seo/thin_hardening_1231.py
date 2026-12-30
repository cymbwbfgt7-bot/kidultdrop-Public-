#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-31 2라운드 — thin_noindex.py 사정권 밖 25장에 같은 noindex,follow + sitemap 제외 적용.

  · C 등급 가이드 12편 (/guide/*)
  · /ip/ 허브 + 8종 (9장)
  · 섹션 허브 3장 (/deal/, /used/, /theme/) · /stores/ 1장
  합계 25장 → 권장안 S1b 잠금 73장 완성 (오리지널 76.0%)

  python3 scripts/seo/thin_hardening_1231.py            # 적용
  python3 scripts/seo/thin_hardening_1231.py --check    # 현재 상태 검사
  python3 scripts/seo/thin_hardening_1231.py --restore  # 승인 후 원복(index + sitemap 복구)
"""
import argparse
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import thin_noindex as T  # noqa: E402

SITE = T.SITE
ROBOTS_RE = T.ROBOTS_RE
IDX = T.ROBOTS_INDEX
NOIDX = T.ROBOTS_NOINDEX

C12 = ["card-payment-gacha-guide", "card-sleeve-toploader", "japan-akihabara-shopping", "kidult-gift-budget",
       "mechanical-keyboard-switch", "nendoroid-scale-fake", "pokemon-card-box-check", "preorder-calendar-tips",
       "sylvanian-used-check", "tamagotchi-retro-price", "used-direct-trade-safety", "year-end-gift-openrun"]
IP = ["", "lego", "chiikawa", "sanrio", "gunpla", "pokemon-card", "sylvanian", "one-piece", "switch2"]

TARGETS = [f"guide/{s}/index.html" for s in C12] \
    + [f"ip/{s + '/' if s else ''}index.html" for s in IP] \
    + ["deal/index.html", "used/index.html", "theme/index.html", "stores/index.html"]

URLS = [f"{SITE}/guide/{s}/" for s in C12] \
    + [f"{SITE}/ip/{s + '/' if s else ''}" for s in IP] \
    + [f"{SITE}/deal/", f"{SITE}/used/", f"{SITE}/theme/", f"{SITE}/stores/"]


def set_robots(path, content):
    s = open(path, encoding="utf-8").read()
    if len(ROBOTS_RE.findall(s)) != 1:
        raise RuntimeError("robots meta 개수가 1이 아님: " + path)
    new = ROBOTS_RE.sub(f'<meta name="robots" content="{content}">', s, count=1)
    if new != s:
        open(path, "w", encoding="utf-8").write(new)
        return True
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--restore", action="store_true")
    args = ap.parse_args()

    problems = []
    changed = 0
    for rel in TARGETS:
        fp = os.path.join(ROOT, rel)
        if not os.path.exists(fp):
            problems.append("없음: " + rel)
            continue
        want = IDX if args.restore else NOIDX
        cur = ROBOTS_RE.search(open(fp, encoding="utf-8").read())
        ok = cur and cur.group(0) == f'<meta name="robots" content="{want}">'
        if args.check:
            if not ok:
                problems.append(f"robots 불일치: {rel} → {want}")
        elif not ok:
            if set_robots(fp, want):
                changed += 1

    sp = os.path.join(ROOT, "sitemap.xml")
    sm = open(sp, encoding="utf-8").read()
    locs = re.findall(r"<loc>([^<]+)</loc>", sm)
    if args.check:
        for u in URLS:
            if not args.restore and u in locs:
                problems.append("sitemap에 noindex URL 남음: " + u)
            if args.restore and u not in locs:
                problems.append("sitemap에 복구 대상 누락: " + u)
    elif args.restore:
        add = "".join(T.url_block(u, lastmod="2026-12-31", pri="0.8") for u in URLS if u not in locs)
        if add:
            sm = sm.replace("</urlset>", add + "</urlset>")
            open(sp, "w", encoding="utf-8").write(sm)
    else:
        new_sm = sm
        for u in URLS:
            new_sm = re.sub(r"  <url>\n    <loc>" + re.escape(u) + r"</loc>\n.*?\n  </url>\n", "", new_sm, flags=re.S)
        if new_sm != sm:
            open(sp, "w", encoding="utf-8").write(new_sm)

    print(f"대상 {len(TARGETS)}장 · robots 변경 {changed}")
    print("sitemap URL 수:", len(re.findall(r"<loc>", open(sp, encoding='utf-8').read())))
    if args.check:
        if problems:
            print("FAIL")
            for p in problems[:20]:
                print("  -", p)
            sys.exit(1)
        print("OK — 25장 noindex,follow + sitemap 제외 확인")
    if problems and not args.check:
        for p in problems[:10]:
            print("  -", p)


if __name__ == "__main__":
    main()
