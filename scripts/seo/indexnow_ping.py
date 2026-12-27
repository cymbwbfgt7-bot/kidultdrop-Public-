#!/usr/bin/env python3
"""IndexNow 핑 — Bing·네이버 등 IndexNow 참여 검색엔진에 색인 갱신을 알린다.

사용법:
    python3 scripts/seo/indexnow_ping.py                # 핵심 URL (홈·탭·핵심 상권 12곳)
    python3 scripts/seo/indexnow_ping.py --all-sitemap  # sitemap.xml 전체 (500개 배치)
    python3 scripts/seo/indexnow_ping.py --url https://kidultdrop.com/zone/
    python3 scripts/seo/indexnow_ping.py --dry-run

키: --key 인자 > INDEXNOW_KEY 환경변수 > 저장소 루트의 32자 hex {key}.txt
응답: 200/202 = 접수, 403 = 키 파일 불일치, 422 = host/URL 불일치
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HOST = "kidultdrop.com"
ENDPOINT = "https://api.indexnow.org/indexnow"
BATCH = 500

# 현재 핵심 URL: 홈·주요 탭·핵심 상권 12곳 (2026-12-27 /spot/ 허브 기준)
CORE_PATHS = [
    "/",
    "/zone/",
    "/cal/",
    "/tools/",
    "/guide/",
    "/spot/",
    "/used/",
    "/radar/",
    "/changelog/",
    "/about/",
    "/spot/hongdae/",
    "/spot/seomyeon/",
    "/spot/suwon/",
    "/spot/daegu-dongseongro/",
    "/spot/yongsan/",
    "/spot/seocho/",
    "/spot/ilsan/",
    "/spot/bupyeong/",
    "/spot/jamsil/",
    "/spot/cheonan/",
    "/spot/cheongju/",
    "/spot/guro/",
]


def find_key(explicit: str | None) -> str:
    key = explicit or os.environ.get("INDEXNOW_KEY", "")
    if key:
        return key
    # 키 파일이 여러 개면 가장 최근에 만든 유효 키를 쓴다
    candidates = sorted(ROOT.iterdir(), key=lambda x: x.stat().st_mtime, reverse=True)
    for p in candidates:
        if p.is_file() and re.fullmatch(r"[0-9a-f]{32}\.txt", p.name):
            body = p.read_text(encoding="utf-8").strip()
            if body == p.stem:
                return p.stem
    raise SystemExit("IndexNow 키를 찾지 못했습니다. {32자 hex}.txt 를 저장소 루트에 두세요.")


def sitemap_urls(sitemap: Path) -> list[str]:
    text = sitemap.read_text(encoding="utf-8")
    return [m.strip() for m in re.findall(r"<loc>([^<]+)</loc>", text) if m.strip()]


def submit(endpoint: str, host: str, key: str, urls: list[str], dry: bool) -> int:
    key_location = f"https://{host}/{key}.txt"
    print(f"IndexNow: host={host} key={key} urls={len(urls)} endpoint={endpoint}")
    worst = 0
    for i in range(0, len(urls), BATCH):
        chunk = urls[i : i + BATCH]
        payload = json.dumps(
            {"host": host, "key": key, "keyLocation": key_location, "urlList": chunk},
            ensure_ascii=False,
        ).encode("utf-8")
        label = f"{i}-{i + len(chunk) - 1} {len(chunk)}개"
        if dry:
            print(f"  [dry-run] {label} ({len(payload)} bytes)")
            continue
        req = urllib.request.Request(
            endpoint,
            data=payload,
            method="POST",
            headers={"Content-Type": "application/json; charset=utf-8"},
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                code = res.status
                body = res.read().decode("utf-8", "replace").strip()
        except urllib.error.HTTPError as e:
            code = e.code
            body = e.read().decode("utf-8", "replace").strip()
        except Exception as e:  # noqa: BLE001
            code = 0
            body = f"{type(e).__name__}: {e}"
        print(f"  {label} → HTTP {code}" + (f" {body[:200]}" if body else ""))
        if code not in (200, 202):
            worst = worst or code or 1
    return worst


def main() -> int:
    ap = argparse.ArgumentParser(description="IndexNow 핑 (Bing·네이버 색인 갱신)")
    ap.add_argument("--key", help="32자 hex IndexNow 키 (기본: 루트 키 파일)")
    ap.add_argument("--host", default=HOST)
    ap.add_argument("--endpoint", default=ENDPOINT)
    ap.add_argument("--url", action="append", default=[], help="개별 URL (여러 번 가능)")
    ap.add_argument("--all-sitemap", action="store_true", help="sitemap.xml 전체 URL 제출")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    key = find_key(args.key)
    if args.url:
        urls = args.url
    elif args.all_sitemap:
        urls = sitemap_urls(ROOT / "sitemap.xml")
    else:
        urls = [f"https://{args.host}{p}" for p in CORE_PATHS]

    urls = [u.strip() for u in urls if u.strip()]
    if not urls:
        print("제출할 URL이 없습니다.", file=sys.stderr)
        return 1
    code = submit(args.endpoint, args.host, key, urls, args.dry_run)
    print("끝. (200/202 = 접수 완료)")
    return 0 if code in (0, 200, 202) else 1


if __name__ == "__main__":
    raise SystemExit(main())
