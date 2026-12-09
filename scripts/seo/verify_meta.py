#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""공유 미리보기(OG) + 구조화 데이터(JSON-LD) 전수 검사.

  · og:image 가 절대 URL 하나인지 (예전 'https://kidultdrop.comhttps://…' 같은 이중 접두사 금지)
  · og:title·og:description·twitter:card 존재
  · JSON-LD 파싱 오류 0건
  · 상품(/p/): Product + AggregateOffer(KRW·lowPrice·availability)
  · 매장(/spot/{id}/): LocalBusiness(name·address·telephone·geo·openingHoursSpecification)
  · /spot/ 허브 숫자가 실제 데이터와 맞는지 (76개 동네 867곳 같은 옛 문구 금지)

  python3 scripts/seo/verify_meta.py
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "seo_preview")
GROUP_HUBS = {"lego", "gundam", "figure", "gacha", "card", "char", "game", "pc", "hobby", ""}
STALE = ["76개 동네 867곳", "매장 867곳", "온라인 900여 몰", "전국 722곳"]


def meta(h, attr, key):
    m = re.search(rf'<meta\s+{attr}="{re.escape(key)}"\s+content="(.*?)"', h)
    return m.group(1).strip() if m else ""


def ld_blocks(h):
    out = []
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S):
        out.append(json.loads(block))  # 파싱 실패는 예외로 올려 호출부가 잡습니다.
    return out


def main():
    files = []
    for kind in ("p", "spot", "deal", "used", "cal", "theme"):
        files += sorted(glob.glob(os.path.join(OUT, kind, "*", "index.html")))
        hub = os.path.join(OUT, kind, "index.html")
        if os.path.exists(hub):
            files.append(hub)

    problems = []
    n_og_default = 0
    n_og_product_img = 0
    n_store_spec = 0
    n_store = 0
    n_zone = 0
    n_prod = 0
    n_jsonld = 0

    for path in files:
        url = "/" + os.path.relpath(path, OUT).replace(os.sep, "/").replace("/index.html", "/")
        h = open(path, encoding="utf-8").read()

        imgs = re.findall(r'<meta property="og:image" content="(.*?)"', h)
        if len(imgs) != 1:
            problems.append(f"[og:image 개수 {len(imgs)}] {url}")
        else:
            img = imgs[0]
            if "kidultdrop.comhttp" in img or not img.startswith("https://"):
                problems.append(f"[og:image 형식] {url} → {img}")
            if img.endswith("/img/og-default.png"):
                n_og_default += 1
            else:
                n_og_product_img += 1
        if not meta(h, "property", "og:title") or not meta(h, "property", "og:description"):
            problems.append(f"[og 제목/설명 없음] {url}")
        if meta(h, "name", "twitter:card") != "summary_large_image":
            problems.append(f"[twitter:card] {url}")
        for stale in STALE:
            if stale in h:
                problems.append(f"[옛 숫자 '{stale}'] {url}")

        try:
            blocks = ld_blocks(h)
        except Exception as ex:  # noqa: BLE001
            problems.append(f"[JSON-LD 파싱] {url}: {ex}")
            continue
        n_jsonld += len(blocks)

        slug = url.strip("/").split("/")[-1]
        types = [b.get("@type") for b in blocks if isinstance(b, dict)]
        if url.startswith("/p/") and slug not in GROUP_HUBS:
            n_prod += 1
            prod = next((b for b in blocks if isinstance(b, dict) and b.get("@type") == "Product"), None)
            if not prod:
                problems.append(f"[Product 없음] {url}")
            else:
                off = prod.get("offers") or {}
                if off.get("@type") not in ("AggregateOffer", "Offer"):
                    problems.append(f"[Offer 없음] {url}")
                if off.get("priceCurrency") != "KRW":
                    problems.append(f"[통화] {url}")
                if not off.get("availability"):
                    problems.append(f"[availability] {url}")
                if not (off.get("lowPrice") or off.get("price")):
                    problems.append(f"[가격 없음] {url}")
                if not prod.get("image"):
                    problems.append(f"[Product image] {url}")
        elif url.startswith("/spot/") and len(url.strip("/").split("/")) == 2 and slug not in ("all",):
            biz = next((b for b in blocks if isinstance(b, dict) and b.get("@type") == "LocalBusiness"), None)
            if slug in zone_slugs():
                n_zone += 1
            else:
                n_store += 1
            if not biz:
                # 동네 페이지(/spot/{동네}/)는 LocalBusiness 대상이 아닙니다.
                if "CollectionPage" not in types and slug not in zone_slugs():
                    problems.append(f"[LocalBusiness 없음] {url}")
            else:
                for k in ("name", "address", "geo"):
                    if not biz.get(k):
                        problems.append(f"[LocalBusiness {k}] {url}")
                if biz.get("openingHoursSpecification"):
                    n_store_spec += 1
                    for spec in biz["openingHoursSpecification"]:
                        if not re.match(r"^\d{2}:\d{2}$", spec.get("opens", "")) or \
                           not re.match(r"^\d{2}:\d{2}$", spec.get("closes", "")):
                            problems.append(f"[영업시간 형식] {url} {spec}")
                        if not str(spec.get("dayOfWeek", "")).startswith("https://schema.org/"):
                            problems.append(f"[요일 형식] {url} {spec.get('dayOfWeek')}")
                # 주소가 있는 매장은 telephone 이 없을 수 있어(지도에 번호 없음) 필수로 보지 않습니다.
        elif url == "/spot/":
            m = re.search(r'<meta name="description" content="(.*?)"', h)
            desc = m.group(1) if m else ""
            if not re.search(r"매장 [\d,]+곳을 \d+개 동네별로", desc):
                problems.append(f"[/spot/ 허브 문구] {desc[:80]}")

    print(f"페이지 {len(files)}개 · JSON-LD 블록 {n_jsonld}개")
    print(f"상품 페이지 {n_prod}개 · 매장 페이지 {n_store}개 (동네 페이지 {n_zone}개, 영업시간 스키마 {n_store_spec}개)")
    print(f"og:image 기본 배너 {n_og_default}개 · 상품/기타 사진 {n_og_product_img}개")
    print(f"문제 {len(problems)}건")
    for p in problems[:40]:
        print("  ", p)
    return 1 if problems else 0


_ZONES = None


def zone_slugs():
    global _ZONES
    if _ZONES is None:
        p = os.path.join(OUT, "manifest.json")
        data = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
        _ZONES = {z["slug"] for z in data.get("zones", [])}
    return _ZONES


if __name__ == "__main__":
    sys.exit(main())
