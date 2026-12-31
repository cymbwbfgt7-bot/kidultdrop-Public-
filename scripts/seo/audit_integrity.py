#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""키덜트드롭 정적 사이트 무결성 감사 (2026-12-31 신설 · 읽기 전용).

유령 페이지·누수·오매칭·사이트맵 불일치가 다시 쌓이지 않도록, 배포 전에 기계적으로 확인합니다.

  python3 scripts/seo/audit_integrity.py            # 사람용 요약 출력 (종료코드 0/1)
  python3 scripts/seo/audit_integrity.py --json     # JSON 요약
  python3 scripts/seo/audit_integrity.py --prune-dry  # DB에 없는 개별 매장 폴더만 목록으로 (삭제 안 함)

검사 항목
  1. data/stores.json ↔ /spot/ 개별 매장 HTML 1:1 (DB에 없는 유령 0 · 페이지 없는 매장 0)
  2. sitemap.xml URL 전부 = 실존 파일 + noindex 0건 / 색인 가능한데 사이트맵 밖인 정적 문서 0건
  3. 내부·임시 산출물이 git에 추적된 적 없음 (work/ · miniapp_pulled_* · seo_preview/ · .scratch/ 등)
  4. /p/ 상품 페이지 제목에 주제 이탈 금칙어(명품 가방·아동복 등) 0건
  5. data/og-index.json 의 stores 키 ↔ stores.json 완전 일치 (유령 0 · 누락 0)
  6. (참고) stores.json 의 임시휴업(temp_closed) 매장 수 — 경고로만 표시

qa_verify.py 에서 이 모듈의 run_checks() 를 호출하므로, 푸시 전 QA 한 번으로 자동 검사됩니다.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

SITEMAP_NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
SITE = "https://kidultdrop.com"

# 배포 대상이 아닌(로컬 전용) 폴더 — 어떤 파일도 git에 추적돼 있으면 안 된다.
INTERNAL_DIRS = ("work/", "seo_preview/", ".scratch/", "preview/", "qa/", "shots/", "miniapp/", "node_modules/")
INTERNAL_FILE_RE = re.compile(r"(?:^|/)(?:miniapp_pulled_[^/]+\.html|\.DS_Store|.*\.pyc)$")

# /p/ 상품 제목에 있으면 주제(키덜트 가격비교)를 벗어나는 금칙어.
TOPIC_DRIFT_RE = re.compile(r"구찌|GUCCI|쇼콜라|아동복|핸드백|클러치백|미니백|숄더백|토트백")
ROBOTS_RE = re.compile(r'<meta[^>]+name="robots"[^>]+content="([^"]+)"', re.I)
TITLE_RE = re.compile(r"<title>(.*?)</title>", re.S)


def _read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8", errors="replace") as f:
        return f.read()


def load_stores():
    d = json.loads(_read("data/stores.json"))
    return d, d.get("stores", [])


def _spot_store_dirs(store_ids):
    """spot/<슬러그>/ 중 '개별 매장 페이지'(LocalBusiness JSON-LD가 있는 폴더)만 골라 분류."""
    spot = os.path.join(ROOT, "spot")
    store_dirs, other_dirs = [], []
    if not os.path.isdir(spot):
        return store_dirs, other_dirs
    for name in sorted(os.listdir(spot)):
        f = os.path.join(spot, name, "index.html")
        if not os.path.exists(f):
            continue
        if name in store_ids or '"@type":"LocalBusiness"' in _read(os.path.join("spot", name, "index.html")):
            store_dirs.append(name)
        else:
            other_dirs.append(name)   # 동네 허브 · all · late-night · kuji-seoul
    return store_dirs, other_dirs


def _norm_url_path(loc):
    p = loc.replace(SITE, "")
    if p == "" or p == "/":
        return "index.html"
    p = p.lstrip("/")
    if p.endswith("/"):
        p += "index.html"
    return p


def _sitemap_paths():
    text = _read("sitemap.xml")
    root = ET.fromstring(text)
    return [e.text for e in root.findall("s:url/s:loc", SITEMAP_NS) if e.text]


def _indexable_static_pages():
    """배포 대상 HTML 중 robots 가 index 인 페이지 경로(사이트맵 누락 점검용)."""
    skip = {".git", "work", "seo_preview", ".scratch", "node_modules", "miniapp", "preview", "qa", "shots",
            "scripts", "functions", "data", "assets", "img"}
    out = []
    for r, ds, fs in os.walk(ROOT):
        ds[:] = [d for d in ds if d not in skip]
        if "index.html" not in fs:
            continue
        rel = os.path.relpath(r, ROOT).replace("\\", "/")
        if rel == ".":
            p = "/"
        else:
            p = "/" + rel + "/"
        t = open(os.path.join(r, "index.html"), encoding="utf-8", errors="replace").read()
        m = ROBOTS_RE.search(t)
        c = (m.group(1) if m else "").lower()
        if "noindex" not in c and ("index" in c or c == ""):
            out.append(p)
    return out


def _git_tracked():
    try:
        out = subprocess.run(["git", "-C", ROOT, "ls-files"], capture_output=True, text=True, timeout=30)
        return [x for x in out.stdout.splitlines() if x.strip()]
    except Exception:
        return []


def run_checks():
    """return (items, info) — items: [(name, ok, detail), ...]"""
    items = []
    info = {}

    # 1) stores.json ↔ /spot/ 매장 페이지 1:1
    data, stores = load_stores()
    ids = {s.get("id") for s in stores if s.get("id")}
    store_dirs, other_dirs = _spot_store_dirs(ids)
    ghost = sorted(set(store_dirs) - ids)          # 페이지는 있는데 DB에 없음
    missing = sorted(i for i in ids if not os.path.exists(os.path.join(ROOT, "spot", i, "index.html")))
    info["stores_db"] = len(stores)
    info["stores_count_field"] = data.get("count")
    info["spot_store_pages"] = len(store_dirs)
    info["spot_other_dirs"] = len(other_dirs)
    info["ghost_store_pages"] = ghost
    info["missing_store_pages"] = missing
    items.append((
        "stores.json ↔ /spot/ 개별 매장 1:1 (유령 0 · 누락 0)",
        len(ghost) == 0 and len(missing) == 0 and len(stores) == len(store_dirs) and data.get("count") == len(stores),
        f"DB {len(stores)} · count {data.get('count')} · 페이지 {len(store_dirs)} · 유령 {len(ghost)} · 누락 {len(missing)}",
    ))

    # 2) sitemap.xml — 실존 + noindex 0 + 색인 문서 누락 0
    try:
        locs = _sitemap_paths()
        nofile, noindexed = [], []
        for loc in locs:
            f = _norm_url_path(loc)
            if not os.path.exists(os.path.join(ROOT, f)):
                nofile.append(loc)
                continue
            if f.endswith(".html"):
                m = ROBOTS_RE.search(_read(f))
                if m and "noindex" in m.group(1).lower():
                    noindexed.append(loc)
        sm_paths = {_norm_url_path(l) for l in locs}
        miss_sm = []
        for p in _indexable_static_pages():
            f = "index.html" if p == "/" else p.lstrip("/") + "index.html"
            # 소유확인 파일(루트의 *.html)은 색인 대상 문서가 아니라 제외
            if os.path.dirname(f) == "" and f != "index.html":
                continue
            if f not in sm_paths and f != "index.html":
                tr = _read(f)
                if re.search(r'name="robots"[^>]+content="noindex', tr):
                    continue
                miss_sm.append(p)
        info["sitemap_urls"] = len(locs)
        info["sitemap_missing_files"] = nofile[:20]
        info["sitemap_noindex"] = noindexed[:20]
        info["indexable_not_in_sitemap"] = sorted(miss_sm)[:20]
        items.append((
            "sitemap.xml URL 실존 + noindex 0건 + index 문서 누락 0건",
            not nofile and not noindexed and not miss_sm,
            f"URL {len(locs)} · 없는 파일 {len(nofile)} · noindex {len(noindexed)} · 색인 문서 누락 {len(miss_sm)}"
            + (f" ({', '.join(miss_sm[:5])})" if miss_sm else ""),
        ))
    except Exception as e:
        items.append(("sitemap.xml 검사", False, f"오류: {e}"))

    # 3) 내부·임시 산출물 git 추적 0건
    tracked = _git_tracked()
    leaked = [f for f in tracked
              if f.startswith(INTERNAL_DIRS) or INTERNAL_FILE_RE.search(f)
              or (("/" not in f) and f.endswith(".py"))]
    scripts_py = [f for f in tracked if f.startswith("scripts/") and f.endswith(".py")]
    info["git_tracked_work"] = sum(1 for f in tracked if f.startswith("work/"))
    info["git_tracked_scripts_py"] = len(scripts_py)
    items.append((
        "내부·임시 산출물 git 추적 0건 (work/ · miniapp_pulled_* · seo_preview/ 등)",
        len(leaked) == 0,
        f"누수 {len(leaked)}건" + (f" ({', '.join(leaked[:5])})" if leaked else "")
        + f" · 참고: scripts/*.py {len(scripts_py)}개 추적(robots.txt /scripts/ 차단)",
    ))

    # 4) /p/ 주제 이탈 금칙어 0건
    drift = []
    pdir = os.path.join(ROOT, "p")
    if os.path.isdir(pdir):
        for name in sorted(os.listdir(pdir)):
            f = os.path.join("p", name, "index.html")
            if not os.path.exists(os.path.join(ROOT, f)):
                continue
            m = TITLE_RE.search(_read(f))
            ti = (m.group(1) if m else "").strip()
            if TOPIC_DRIFT_RE.search(ti):
                drift.append(f"{name}: {ti[:50]}")
    info["p_topic_drift"] = drift[:20]
    items.append((
        "/p/ 상품 제목 주제 이탈 금칙어 0건 (명품 가방·아동복 등)",
        len(drift) == 0,
        f"위반 {len(drift)}건" + (f" ({'; '.join(drift[:3])})" if drift else ""),
    ))

    # 5) og-index.json ↔ stores.json 완전 일치
    try:
        og = json.loads(_read("data/og-index.json"))
        og_stores = og.get("stores", {})
        ok_keys = set(og_stores.keys())
        og_ghost = sorted(ok_keys - ids)
        og_missing = sorted(ids - ok_keys)
        info["og_stores"] = len(ok_keys)
        info["og_ghost"] = len(og_ghost)
        info["og_missing"] = len(og_missing)
        items.append((
            "data/og-index.json stores 키 ↔ stores.json 일치 (유령 0 · 누락 0)",
            not og_ghost and not og_missing,
            f"og {len(ok_keys)} · DB {len(ids)} · 유령 {len(og_ghost)} · 누락 {len(og_missing)}",
        ))
    except Exception as e:
        items.append(("data/og-index.json 검사", False, f"오류: {e}"))

    # 6) 참고: 임시휴업 매장 수
    tc = [s.get("name") for s in stores if s.get("status") == "temp_closed"]
    info["temp_closed"] = tc
    items.append((
        "참고 · 임시휴업(temp_closed) 매장 (실패 아님, 목록 노출 여부는 별도 결정)",
        True,
        f"{len(tc)}곳: {', '.join(tc) if tc else '없음'}",
    ))

    # 7~11) 2027-01-01 Wave 1 — SSOT 빌더(scripts/build_static.py) 교차 검사.
    #   금지 토큰 · deal 허브↔상세 금액 · sitemap == indexable · llms/manifest 정합 · 슬롯 링크.
    try:
        scripts_dir = os.path.join(ROOT, "scripts")
        if scripts_dir not in sys.path:
            sys.path.insert(0, scripts_dir)
        import build_static as BS  # noqa: E402
        probs = BS.collect_problems()
        token_p = [x for x in probs if ("금지 문구" in x or "noindex" in x or "가시 노출" in x)]
        deal_p = [x for x in probs if x.startswith("deal ") or "deal 상세" in x]
        sm_p = [x for x in probs if ("sitemap" in x and "llms" not in x and "신선" not in x) or "indexable 페이지가" in x]
        gen_p = [x for x in probs if x not in token_p and x not in deal_p and x not in sm_p and "슬롯" not in x]
        slot_p = [x for x in probs if "슬롯" in x]
        items.append((
            "금지 토큰 0 (얇은 페이지·AdSense 가시 노출·noindex 가시 노출·최고가보다 0원·판매처 0곳·1,516건)",
            not token_p,
            f"위반 {len(token_p)}건" + (f" ({'; '.join(token_p[:3])})" if token_p else ""),
        ))
        items.append((
            "/deal/ 허브 카드 금액 ↔ 상세 배송비 포함 최저가 전수 일치 + 누락 링크 0",
            not deal_p,
            f"불일치 {len(deal_p)}건" + (f" ({'; '.join(deal_p[:3])})" if deal_p else ""),
        ))
        items.append((
            "sitemap.xml == indexable (사이트맵 URL 전부 실존·index, 색인 문서 누락 0)",
            not sm_p,
            f"불일치 {len(sm_p)}건" + (f" ({'; '.join(sm_p[:3])})" if sm_p else ""),
        ))
        items.append((
            "SSOT 산출물 최신 (data/static_manifest.json · llms.txt · llms-full.txt · ai-summary · openapi · report)",
            not gen_p,
            f"불일치 {len(gen_p)}건" + (f" ({'; '.join(gen_p[:3])})" if gen_p else ""),
        ))
        items.append((
            "보관·소모품 슬롯 링크 검증 (검증된 /go 제휴 또는 내부 /deal/ 만)",
            not slot_p,
            f"위반 {len(slot_p)}건" + (f" ({'; '.join(slot_p[:3])})" if slot_p else ""),
        ))
    except Exception as e:  # noqa: BLE001
        items.append(("SSOT 빌더 교차 검사", False, f"오류: {e}"))

    return items, info


def prune_dry():
    """DB에 없는 개별 매장 폴더 / 페이지가 없는 DB 매장 — 삭제는 절대 하지 않고 목록만."""
    data, stores = load_stores()
    ids = {s.get("id") for s in stores if s.get("id")}
    store_dirs, _ = _spot_store_dirs(ids)
    ghost_dirs = sorted(set(store_dirs) - ids)
    missing_pages = sorted(i for i in ids if not os.path.exists(os.path.join(ROOT, "spot", i, "index.html")))
    return {"ghost_dirs": ghost_dirs, "missing_pages": missing_pages}


def main():
    args = sys.argv[1:]
    if "--prune-dry" in args:
        print(json.dumps(prune_dry(), ensure_ascii=False, indent=1))
        return 0
    items, info = run_checks()
    if "--json" in args:
        print(json.dumps({"items": [{"name": n, "ok": o, "detail": d} for n, o, d in items], "info": info},
                         ensure_ascii=False, indent=1))
    else:
        print("\n=== 키덜트드롭 무결성 감사 (audit_integrity) ===")
        for n, o, d in items:
            print(("PASS  " if o else "FAIL  ") + n + (" — " + d if d else ""))
    fails = sum(1 for _, o, _ in items if not o)
    print(f"--- {len(items) - fails}/{len(items)} PASS, {fails} FAIL")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
