#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""얇은 자동 생성 /p/·/spot/ 페이지 색인 정비 (2026-12-23).

  · 유지(index,follow,max-image-preview:large)
      - /p/ 카테고리 허브 9종 (lego·card·figure·gacha·game·gundam·hobby·pc·char)
      - /spot/ 동네 허브(동네 slug) + /spot/all/
      - 실제 유입·클릭이 확인된 개별 /p/·/spot/ (scripts/seo/index_policy.json)
  · 그 외 개별 상품 /p/{cat}-{id}/, 매장 /spot/{storeId}/ → noindex,follow + sitemap.xml 제외

파일 내용은 <meta name="robots"> 한 줄만 바꾸고, 링크·본문·제휴(/go)·스크립트는 건드리지 않습니다.

  python3 scripts/seo/thin_noindex.py            # 적용
  python3 scripts/seo/thin_noindex.py --dry-run  # 미리보기(변경 없음)
  python3 scripts/seo/thin_noindex.py --check    # 현재 상태가 정책과 맞는지 검사 (exit 1 = 어긋남)
"""
import argparse
import datetime
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SITE = "https://kidultdrop.com"
POLICY_PATH = os.path.join(HERE, "index_policy.json")
REPORT_PATH = os.path.join(ROOT, "data", "index_policy_report.json")
ROBOTS_INDEX = "index,follow,max-image-preview:large"
ROBOTS_NOINDEX = "noindex,follow"
ROBOTS_RE = re.compile(r'<meta name="robots" content="[^"]*">')


def load_policy():
    return json.load(open(POLICY_PATH, encoding="utf-8"))


def build_plan(policy):
    """p/spot 디렉터리별 색인 대상 여부를 계산합니다."""
    stores = json.load(open(os.path.join(ROOT, "data", "stores.json"), encoding="utf-8"))["stores"]
    store_ids = {str(s["id"]) for s in stores}

    p_dirs = sorted(d for d in os.listdir(os.path.join(ROOT, "p"))
                    if os.path.isdir(os.path.join(ROOT, "p", d)))
    spot_dirs = sorted(d for d in os.listdir(os.path.join(ROOT, "spot"))
                       if os.path.isdir(os.path.join(ROOT, "spot", d)))

    p_hubs = {d for d in p_dirs if "-" not in d}
    p_products = set(p_dirs) - p_hubs
    keep_p_slugs = set(policy.get("keep_p_slugs") or [])
    missing_keep_p = sorted(keep_p_slugs - set(p_dirs))

    keep_p = set()
    if policy.get("keep_p_hubs", True):
        keep_p |= p_hubs
    keep_p |= (keep_p_slugs & set(p_dirs))
    noindex_p = p_products - keep_p

    spot_store_dirs = {d for d in spot_dirs if d in store_ids}
    spot_nonstore_dirs = set(spot_dirs) - spot_store_dirs  # 동네 허브 + all
    keep_spot_slugs = set(policy.get("keep_spot_slugs") or [])
    missing_keep_spot = sorted(keep_spot_slugs - spot_store_dirs)
    keep_spot = set()
    if policy.get("keep_spot_zones", True):
        keep_spot |= spot_nonstore_dirs
    for d in policy.get("always_keep_spot_dirs") or []:
        if d in spot_dirs:
            keep_spot.add(d)
    keep_spot |= (keep_spot_slugs & spot_store_dirs)
    noindex_spot = spot_store_dirs - keep_spot

    return {
        "p_dirs": p_dirs, "spot_dirs": spot_dirs,
        "p_hubs": sorted(p_hubs & keep_p), "spot_zones": sorted(spot_nonstore_dirs & keep_spot),
        "spot_store_dirs": spot_store_dirs,
        "keep_p": keep_p, "noindex_p": noindex_p,
        "keep_spot": keep_spot, "noindex_spot": noindex_spot,
        "missing_keep_p": missing_keep_p, "missing_keep_spot": missing_keep_spot,
    }


def robots_of(path):
    s = open(path, encoding="utf-8").read()
    m = ROBOTS_RE.search(s)
    return m.group(0) if m else None


def set_robots(path, content, dry_run=False):
    s = open(path, encoding="utf-8").read()
    if len(ROBOTS_RE.findall(s)) != 1:
        raise RuntimeError(f"robots meta 개수가 1이 아님: {path}")
    new = ROBOTS_RE.sub(f'<meta name="robots" content="{content}">', s, count=1)
    changed = new != s
    if changed and not dry_run:
        open(path, "w", encoding="utf-8").write(new)
    return changed


def parse_sitemap(path):
    s = open(path, encoding="utf-8").read()
    blocks = re.findall(r"  <url>\n.*?\n  </url>\n", s, re.S)
    return s, blocks


def loc_of(block):
    m = re.search(r"<loc>([^<]+)</loc>", block)
    return m.group(1) if m else ""


def url_block(loc, lastmod="2026-12-23", freq="monthly", pri="0.6"):
    return (f"  <url>\n    <loc>{loc}</loc>\n    <lastmod>{lastmod}</lastmod>\n"
            f"    <changefreq>{freq}</changefreq>\n    <priority>{pri}</priority>\n  </url>\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()

    policy = load_policy()
    plan = build_plan(policy)
    problems = []

    # 1) robots meta 적용
    changed_index = changed_noindex = 0
    for slug in sorted(plan["keep_p"] | plan["noindex_p"]):
        path = os.path.join(ROOT, "p", slug, "index.html")
        want = ROBOTS_INDEX if slug in plan["keep_p"] else ROBOTS_NOINDEX
        cur = robots_of(path)
        if cur is None:
            problems.append(f"robots meta 없음: p/{slug}")
            continue
        is_ok = cur == f'<meta name="robots" content="{want}">'
        if not is_ok:
            if args.check:
                problems.append(f"robots 불일치: p/{slug} → {want}")
            else:
                if set_robots(path, want, args.dry_run):
                    if want == ROBOTS_INDEX:
                        changed_index += 1
                    else:
                        changed_noindex += 1
    for slug in sorted(plan["keep_spot"] | plan["noindex_spot"]):
        path = os.path.join(ROOT, "spot", slug, "index.html")
        want = ROBOTS_INDEX if slug in plan["keep_spot"] else ROBOTS_NOINDEX
        cur = robots_of(path)
        if cur is None:
            problems.append(f"robots meta 없음: spot/{slug}")
            continue
        is_ok = cur == f'<meta name="robots" content="{want}">'
        if not is_ok:
            if args.check:
                problems.append(f"robots 불일치: spot/{slug} → {want}")
            else:
                if set_robots(path, want, args.dry_run):
                    if want == ROBOTS_INDEX:
                        changed_index += 1
                    else:
                        changed_noindex += 1

    # 2) sitemap 정리
    sp = os.path.join(ROOT, "sitemap.xml")
    sm, blocks = parse_sitemap(sp)
    noindex_locs = {f"{SITE}/p/{s}/" for s in plan["noindex_p"]} | {f"{SITE}/spot/{s}/" for s in plan["noindex_spot"]}
    keep_locs = {f"{SITE}/p/{s}/" for s in plan["keep_p"]} | {f"{SITE}/spot/{s}/" for s in plan["keep_spot"]}
    before_locs = [loc_of(b) for b in blocks]
    before_total = len(before_locs)
    before_by = {}
    for loc in before_locs:
        seg = [x for x in loc.replace(SITE, "").split("/") if x]
        k = seg[0] if seg else "(home)"
        before_by[k] = before_by.get(k, 0) + 1
    kept_blocks = [b for b in blocks if loc_of(b) not in noindex_locs]
    kept_locs = {loc_of(b) for b in kept_blocks}
    add_blocks = [url_block(loc, pri="0.7" if "/p/" in loc else "0.8") for loc in sorted(keep_locs - kept_locs)]
    removed = [l for l in before_locs if l in noindex_locs]
    if args.check:
        if removed:
            problems.append(f"sitemap에 noindex URL {len(removed)}건 남음 (예: {removed[:3]})")
        if keep_locs - kept_locs:
            problems.append(f"sitemap에 index 대상 누락 {len(keep_locs - kept_locs)}건")
    else:
        if removed or add_blocks:
            new_sm = sm
            for b in blocks:
                if loc_of(b) in noindex_locs:
                    new_sm = new_sm.replace(b, "", 1)
            if add_blocks:
                new_sm = new_sm.replace("</urlset>", "".join(add_blocks) + "</urlset>")
            if not args.dry_run:
                open(sp, "w", encoding="utf-8").write(new_sm)

    after_locs = [l for l in before_locs if l not in noindex_locs] + [loc_of(b) for b in add_blocks]
    after_by = {}
    for loc in after_locs:
        seg = [x for x in loc.replace(SITE, "").split("/") if x]
        k = seg[0] if seg else "(home)"
        after_by[k] = after_by.get(k, 0) + 1

    counts = {
        "p_total_dirs": len(plan["p_dirs"]),
        "p_index": len(plan["keep_p"]),
        "p_noindex": len(plan["noindex_p"]),
        "spot_total_dirs": len(plan["spot_dirs"]),
        "spot_index": len(plan["keep_spot"]),
        "spot_noindex": len(plan["noindex_spot"]),
        "sitemap_before": before_total,
        "sitemap_after": len(after_locs),
        "sitemap_removed": len(removed),
        "sitemap_added": len(add_blocks),
        "robots_changed_to_index": changed_index,
        "robots_changed_to_noindex": changed_noindex,
        "guide_in_sitemap": sum(1 for l in after_locs if "/guide/" in l),
    }
    report = {
        "generated_at": datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(timespec="seconds"),
        "counts": counts,
        "sitemap_by_section_before": before_by,
        "sitemap_by_section_after": after_by,
        "keep_p_slugs": sorted(plan["keep_p"]),
        "keep_spot_slugs": sorted(plan["keep_spot"] | {"(spot-index)"}),
        "missing_keep_p": plan["missing_keep_p"],
        "missing_keep_spot": plan["missing_keep_spot"],
    }
    if not args.check and not args.dry_run:
        os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
        json.dump(report, open(REPORT_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    print("=== /p/·/spot/ 색인 정책 ===")
    print(f"/p/   {counts['p_total_dirs']}장 → index {counts['p_index']} · noindex {counts['p_noindex']}")
    print(f"/spot/ {counts['spot_total_dirs']}장 → index {counts['spot_index']} · noindex {counts['spot_noindex']}")
    print(f"sitemap {before_total} → {len(after_locs)} (제거 {len(removed)} · 추가 {len(add_blocks)})")
    print(f"robots 변경 index {changed_index} · noindex {changed_noindex}")
    print("p 유지:", ", ".join(sorted(plan["keep_p"])))
    print("spot 유지(개별):", ", ".join(sorted(plan["keep_spot"] - set(plan["spot_zones"]))))
    if plan["missing_keep_p"]:
        print("주의: 유지 목록에 있으나 없는 /p/:", plan["missing_keep_p"])
    if plan["missing_keep_spot"]:
        print("주의: 유지 목록에 있으나 없는 /spot/:", plan["missing_keep_spot"])
    if args.check:
        if problems:
            print(f"\nFAIL — {len(problems)}건")
            for p in problems[:30]:
                print("  -", p)
            sys.exit(1)
        print("\nOK — 정책과 일치")
    else:
        if args.dry_run:
            print("(dry-run: 파일 변경 없음)")
        else:
            print("보고서:", os.path.relpath(REPORT_PATH, ROOT))


if __name__ == "__main__":
    main()
