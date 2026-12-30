#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""얇은 자동 생성 페이지 색인 정비 (2026-12-23, 2차 확장).

  · 유지(index,follow,max-image-preview:large)
      - /p/ 카테고리 허브 9종 · 실제 유입 상품 2종
      - /spot/ 동네 허브(유지 목록) + /spot/all/ · 실제 유입 매장 2종
      - /zone/ 카테고리 허브(유지 목록)
      - /deal/ · /used/ · /cal/ · /theme/ 대표 항목(유지 목록)
      - 각 섹션 index.html(허브)은 디렉터리가 아니라서 이 스크립트가 건드리지 않음
  · 그 외 개별 상품·매장·자랑 글·개별 항목 → noindex,follow + sitemap.xml 제외

파일 내용은 <meta name="robots"> 한 줄만 바꾸고, 링크·본문·제휴(/go)·스크립트는 건드리지 않습니다.
유지 목록과 근거는 scripts/seo/index_policy.json.

  python3 scripts/seo/thin_noindex.py            # 적용
  python3 scripts/seo/thin_noindex.py --dry-run  # 미리보기(변경 없음)
  python3 scripts/seo/thin_noindex.py --check    # 현재 상태가 정책과 맞는지 검사 (exit 1 = 어긋남)
"""
import argparse
import datetime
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
SECTIONS = ["p", "spot", "zone", "deal", "used", "cal", "theme"]


def load_policy():
    return json.load(open(POLICY_PATH, encoding="utf-8"))


def _dirs(sec):
    # 페이지 디렉터리만 취급: /cal/feed/ 처럼 index.html 없는 자산 디렉터리(.ics 등)는 제외
    base = os.path.join(ROOT, sec)
    return sorted(d for d in os.listdir(base)
                  if os.path.isdir(os.path.join(base, d)) and os.path.exists(os.path.join(base, d, "index.html")))


def build_plan(policy):
    """섹션 디렉터리별 색인 대상 여부를 계산합니다."""
    stores = json.load(open(os.path.join(ROOT, "data", "stores.json"), encoding="utf-8"))["stores"]
    store_ids = {str(s["id"]) for s in stores}

    p_dirs = _dirs("p")
    spot_dirs = _dirs("spot")
    zone_dirs = _dirs("zone")
    deal_dirs = _dirs("deal")
    used_dirs = _dirs("used")
    cal_dirs = _dirs("cal")
    theme_dirs = _dirs("theme")

    # /p/
    p_hubs = {d for d in p_dirs if "-" not in d}
    p_products = set(p_dirs) - p_hubs
    keep_p_slugs = set(policy.get("keep_p_slugs") or [])
    keep_p = set()
    if policy.get("keep_p_hubs", True):
        keep_p |= p_hubs
    keep_p |= (keep_p_slugs & set(p_dirs))
    noindex_p = set(p_dirs) - keep_p  # keep_p_hubs=false면 /p/ 카테고리 허브 9장도 함께 noindex

    # /spot/
    spot_store_dirs = {d for d in spot_dirs if d in store_ids}
    spot_nonstore_dirs = set(spot_dirs) - spot_store_dirs  # 동네 허브 + all
    keep_spot_slugs = set(policy.get("keep_spot_slugs") or [])
    if policy.get("keep_spot_zones", False) is True:
        spot_zone_keep = set(spot_nonstore_dirs)
    else:
        spot_zone_keep = set(policy.get("keep_spot_zone_slugs") or []) & spot_nonstore_dirs
    keep_spot = set(spot_zone_keep)
    for d in policy.get("always_keep_spot_dirs") or []:
        if d in spot_dirs:
            keep_spot.add(d)
    keep_spot |= (keep_spot_slugs & spot_store_dirs)
    noindex_spot = set(spot_dirs) - keep_spot

    # 나머지 섹션: 명시 목록만 유지
    def allowlist(sec_dirs, key):
        want = set(policy.get(key) or [])
        keep = want & set(sec_dirs)
        return keep, set(sec_dirs) - keep, sorted(want - set(sec_dirs))

    keep_zone, noindex_zone, miss_zone = allowlist(zone_dirs, "keep_zone_slugs")
    keep_deal, noindex_deal, miss_deal = allowlist(deal_dirs, "keep_deal_slugs")
    keep_used, noindex_used, miss_used = allowlist(used_dirs, "keep_used_slugs")
    keep_cal, noindex_cal, miss_cal = allowlist(cal_dirs, "keep_cal_slugs")
    keep_theme, noindex_theme, miss_theme = allowlist(theme_dirs, "keep_theme_slugs")

    keep = {
        "p": keep_p, "spot": keep_spot, "zone": keep_zone, "deal": keep_deal,
        "used": keep_used, "cal": keep_cal, "theme": keep_theme,
    }
    noindex = {
        "p": noindex_p, "spot": noindex_spot, "zone": noindex_zone, "deal": noindex_deal,
        "used": noindex_used, "cal": noindex_cal, "theme": noindex_theme,
    }
    dirs = {
        "p": p_dirs, "spot": spot_dirs, "zone": zone_dirs, "deal": deal_dirs,
        "used": used_dirs, "cal": cal_dirs, "theme": theme_dirs,
    }
    return {
        "p_dirs": p_dirs, "spot_dirs": spot_dirs, "zone_dirs": zone_dirs,
        "deal_dirs": deal_dirs, "used_dirs": used_dirs, "cal_dirs": cal_dirs, "theme_dirs": theme_dirs,
        "p_hubs": sorted(p_hubs & keep_p),
        "spot_zones": sorted((spot_nonstore_dirs & keep_spot)),
        "spot_store_dirs": spot_store_dirs,
        "keep_p": keep_p, "noindex_p": noindex_p,
        "keep_spot": keep_spot, "noindex_spot": noindex_spot,
        "keep_zone": keep_zone, "noindex_zone": noindex_zone,
        "keep_deal": keep_deal, "noindex_deal": noindex_deal,
        "keep_used": keep_used, "noindex_used": noindex_used,
        "keep_cal": keep_cal, "noindex_cal": noindex_cal,
        "keep_theme": keep_theme, "noindex_theme": noindex_theme,
        "keep": keep, "noindex": noindex, "dirs": dirs,
        "missing_keep_p": sorted(keep_p_slugs - set(p_dirs)),
        "missing_keep_spot": sorted(keep_spot_slugs - spot_store_dirs),
        "missing_keep_zone": miss_zone, "missing_keep_deal": miss_deal,
        "missing_keep_used": miss_used, "missing_keep_cal": miss_cal,
        "missing_keep_theme": miss_theme,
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


def section_of(loc):
    seg = [x for x in loc.replace(SITE, "").split("/") if x]
    return seg[0] if seg else "(home)"


def original_locs(locs, policy):
    """오리지널(가이드+도구+소개/정책/changelog/레이더) URL 집합."""
    secs = policy.get("original_sections") or ["guide", "tools"]
    core = {SITE + p if p != "/" else SITE + "/" for p in (policy.get("original_core_paths") or [])}
    out = set()
    for l in locs:
        rel = l.replace(SITE, "")
        if any(rel.startswith(f"/{s}/") for s in secs) or l in core:
            out.add(l)
    return out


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
    for sec in SECTIONS:
        for slug in sorted(plan["keep"][sec] | plan["noindex"][sec]):
            path = os.path.join(ROOT, sec, slug, "index.html")
            want = ROBOTS_INDEX if slug in plan["keep"][sec] else ROBOTS_NOINDEX
            cur = robots_of(path)
            if cur is None:
                problems.append(f"robots meta 없음: {sec}/{slug}")
                continue
            is_ok = cur == f'<meta name="robots" content="{want}">'
            if not is_ok:
                if args.check:
                    problems.append(f"robots 불일치: {sec}/{slug} → {want}")
                else:
                    if set_robots(path, want, args.dry_run):
                        if want == ROBOTS_INDEX:
                            changed_index += 1
                        else:
                            changed_noindex += 1

    # 2) sitemap 정리
    sp = os.path.join(ROOT, "sitemap.xml")
    sm, blocks = parse_sitemap(sp)
    noindex_locs = set()
    keep_locs = set()
    for sec in SECTIONS:
        noindex_locs |= {f"{SITE}/{sec}/{s}/" for s in plan["noindex"][sec]}
        keep_locs |= {f"{SITE}/{sec}/{s}/" for s in plan["keep"][sec]}
    before_locs = [loc_of(b) for b in blocks]
    before_total = len(before_locs)
    before_by = {}
    for loc in before_locs:
        k = section_of(loc)
        before_by[k] = before_by.get(k, 0) + 1
    kept_blocks = [b for b in blocks if loc_of(b) not in noindex_locs]
    kept_locs = {loc_of(b) for b in kept_blocks}
    add_blocks = [url_block(loc, pri="0.7" if loc.startswith(f"{SITE}/p/") else "0.8")
                  for loc in sorted(keep_locs - kept_locs)]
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
        k = section_of(loc)
        after_by[k] = after_by.get(k, 0) + 1
    orig = original_locs(after_locs, policy)
    share = round(len(orig) / max(1, len(after_locs)) * 100, 1)
    min_share = float(policy.get("min_original_share_pct", 40.0))
    if args.check and share < min_share:
        problems.append(f"오리지널 비중 {share}% < 목표 {min_share}%")

    counts = {
        "p_total_dirs": len(plan["p_dirs"]), "p_index": len(plan["keep_p"]), "p_noindex": len(plan["noindex_p"]),
        "spot_total_dirs": len(plan["spot_dirs"]), "spot_index": len(plan["keep_spot"]), "spot_noindex": len(plan["noindex_spot"]),
        "zone_total_dirs": len(plan["zone_dirs"]), "zone_index": len(plan["keep_zone"]), "zone_noindex": len(plan["noindex_zone"]),
        "deal_total_dirs": len(plan["deal_dirs"]), "deal_index": len(plan["keep_deal"]), "deal_noindex": len(plan["noindex_deal"]),
        "used_total_dirs": len(plan["used_dirs"]), "used_index": len(plan["keep_used"]), "used_noindex": len(plan["noindex_used"]),
        "cal_total_dirs": len(plan["cal_dirs"]), "cal_index": len(plan["keep_cal"]), "cal_noindex": len(plan["noindex_cal"]),
        "theme_total_dirs": len(plan["theme_dirs"]), "theme_index": len(plan["keep_theme"]), "theme_noindex": len(plan["noindex_theme"]),
        "sitemap_before": before_total, "sitemap_after": len(after_locs),
        "sitemap_removed": len(removed), "sitemap_added": len(add_blocks),
        "robots_changed_to_index": changed_index, "robots_changed_to_noindex": changed_noindex,
        "guide_in_sitemap": sum(1 for l in after_locs if "/guide/" in l),
        "original_in_sitemap": len(orig), "original_share_pct": share,
    }
    report = {
        "generated_at": datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(timespec="seconds"),
        "counts": counts,
        "sitemap_by_section_before": before_by,
        "sitemap_by_section_after": after_by,
        "keep_p_slugs": sorted(plan["keep_p"]),
        "keep_spot_slugs": sorted(plan["keep_spot"] | {"(spot-index)"}),
        "keep_zone_slugs": sorted(plan["keep_zone"]),
        "keep_deal_slugs": sorted(plan["keep_deal"]),
        "keep_used_slugs": sorted(plan["keep_used"]),
        "keep_cal_slugs": sorted(plan["keep_cal"]),
        "keep_theme_slugs": sorted(plan["keep_theme"]),
        "missing_keep_p": plan["missing_keep_p"], "missing_keep_spot": plan["missing_keep_spot"],
        "missing_keep_zone": plan["missing_keep_zone"], "missing_keep_deal": plan["missing_keep_deal"],
        "missing_keep_used": plan["missing_keep_used"], "missing_keep_cal": plan["missing_keep_cal"],
        "missing_keep_theme": plan["missing_keep_theme"],
    }
    if not args.check and not args.dry_run:
        os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
        json.dump(report, open(REPORT_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    print("=== 자동 생성 페이지 색인 정책 ===")
    for sec in SECTIONS:
        print(f"/{sec}/ {counts[sec+'_total_dirs']}장 → index {counts[sec+'_index']} · noindex {counts[sec+'_noindex']}")
    print(f"sitemap {before_total} → {len(after_locs)} (제거 {len(removed)} · 추가 {len(add_blocks)})")
    print(f"오리지널(가이드·도구·소개/정책/changelog) {len(orig)}/{len(after_locs)} = {share}%")
    print(f"robots 변경 index {changed_index} · noindex {changed_noindex}")
    for sec in ("zone", "deal", "used", "cal", "theme"):
        print(f"{sec} 유지:", ", ".join(sorted(plan['keep'][sec])))
    missing = {k: v for k, v in report.items() if k.startswith("missing_keep_") and v}
    if missing:
        print("주의: 유지 목록에 있으나 없는 항목:", missing)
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
