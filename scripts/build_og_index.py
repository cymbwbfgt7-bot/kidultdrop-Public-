"""공유 미리보기(og:title·og:description·og:image)용 색인을 만듭니다.

공유 링크는 ?q=상품 / ?store=매장 / ?cal=발매일정 / ?used=중고매물 네 가지이고,
서버(또는 Cloudflare Pages Function)는 이 색인만 보고 카톡·X 미리보기를 채웁니다.
색인에 없는 상품은 서버가 /api/search 로 한 번 더 찾습니다(라이브 상품).

사용:
  python3 scripts/build_og_index.py            # data/og-index.json 생성
  python3 scripts/build_og_index.py --with-used # 중고 매물 예시까지 색인에 넣기(라이브 API 호출)
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys

import quickjs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE_BASE = "https://kidultdrop.com"


def load_items(html_path: str) -> list[dict]:
    # 2027-01-01 홈 인라인 분리: ITEMS 는 /assets/kd-home-app-core-*.js 로 옮겼지만,
    # kd_home_assets.home_source() 가 분리 자산을 인라인 상태로 되돌려 주므로 분리 전과 같은 코드로 읽습니다.
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import kd_home_assets
    src = kd_home_assets.home_source(os.path.dirname(os.path.abspath(html_path)))
    i = src.index("const ITEMS = [")
    j = src.index("\n];", i) + 3
    ctx = quickjs.Context()
    ctx.eval(src[i:j])
    return json.loads(ctx.eval("JSON.stringify(ITEMS)"))


def norm_key(s: str) -> str:
    return re.sub(r"\s+", "", str(s or "")).lower()


def short(s: str, n: int) -> str:
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


def build(with_used: bool) -> dict:
    items = load_items(os.path.join(ROOT, "index.html"))

    products: dict[str, dict] = {}
    for it in items:
        rec = {
            "t": it.get("title", ""),
            "p": int(it.get("now") or 0),
            "img": it.get("thumbUrl") or "",
            "d": (it.get("summary") or "")[:80],
            "c": it.get("catLabel") or "",
        }
        for key in (it.get("id"), it.get("code")):
            if key:
                products[str(key)] = rec

    stores_src = json.load(open(os.path.join(ROOT, "data/stores.json"), encoding="utf-8"))
    stores_raw = stores_src.get("stores") if isinstance(stores_src, dict) else stores_src
    stores: dict[str, dict] = {}
    for s in stores_raw or []:
        sid = str(s.get("id") or "").strip()
        if not sid:
            continue
        stores[sid] = {
            "n": s.get("name") or "",
            "z": s.get("zone") or s.get("area") or "",
            "a": s.get("addr") or "",
            "h": short(s.get("hours") or "", 70),
            "c": s.get("cat") or "",
            "d": short(s.get("note") or s.get("desc") or "", 60),
        }

    cal_src = json.load(open(os.path.join(ROOT, "data/calendar.json"), encoding="utf-8"))
    cal_raw = cal_src.get("cal") if isinstance(cal_src, dict) else cal_src
    cal: dict[str, dict] = {}
    for c in cal_raw or []:
        key = str(c.get("search") or c.get("title") or "").strip()
        if not key:
            continue
        cal[norm_key(key)] = {
            "t": c.get("title") or "",
            "d": c.get("d") or "",
            "img": c.get("img") or "",
            "cat": c.get("cat") or "",
            "note": short(c.get("note") or "", 60),
            "where": short(c.get("where") or "", 60),
        }

    used: dict[str, dict] = {}
    if with_used:
        used = fetch_used_examples()

    return {
        "v": 1,
        "built": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).isoformat(timespec="seconds"),
        "products": products,
        "stores": stores,
        "cal": cal,
        "used": used,
    }


def fetch_used_examples() -> dict[str, dict]:
    """중고 매물 공유 미리보기 확인용 표본 — 라이브 /api/used 결과를 그대로 씁니다."""
    import requests

    out: dict[str, dict] = {}
    for q in ("레고 75453", "레고", "피규어", "건담"):
        try:
            r = requests.get(LIVE_BASE + "/api/used", params={"q": q}, timeout=20,
                             headers={"accept": "application/json"})
            if r.status_code != 200:
                continue
            data = r.json()
        except Exception:
            continue
        for x in (data.get("items") or [])[:6]:
            iid = str(x.get("id") or "").strip()
            if not iid or iid in out:
                continue
            out[iid] = {
                "t": x.get("title") or "",
                "p": int(x.get("price") or 0),
                "img": x.get("thumb") or "",
                "pl": x.get("platform") or "",
                "kw": q,
            }
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--with-used", action="store_true")
    ap.add_argument("--out", default=os.path.join(ROOT, "data", "og-index.json"))
    args = ap.parse_args()

    data = build(args.with_used)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print(
        "wrote %s — products %d · stores %d · cal %d · used %d"
        % (args.out, len(data["products"]), len(data["stores"]), len(data["cal"]), len(data["used"]))
    )


if __name__ == "__main__":
    sys.exit(main())
