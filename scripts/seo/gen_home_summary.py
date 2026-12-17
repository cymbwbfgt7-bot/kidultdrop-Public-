#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""홈(index.html) 초기 HTML에 '지금 비교 중인 것' 정적 요약을 넣습니다 (2026-12-17).

왜:
  index.html 은 화면 대부분을 JS로 그립니다. 그래서 크롤러가 처음 받는 HTML에는
  '오늘의 핫딜'·카테고리 대표 상품·성지 권역별 매장 수 같은 핵심 가치가 없었습니다.
  여기서는 실제 데이터(data/stores.json · seo_preview/seo-deals*.json · manifest.json)만으로
  하단 가이드 섹션과 같은 모양의 정적 <section> 을 만들어 넣습니다.
  (display:none 스팸이 아니라 접히지 않는 실제 레이아웃 영역입니다.)

실행:  python3 scripts/seo/gen_home_summary.py
  · 두 번째 실행부터는 같은 마커 사이 블록만 새로 씁니다(중복 삽입 없음).
"""
import html
import json
import os
import re
import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
INDEX = os.path.join(ROOT, "index.html")
BEGIN = "<!-- KD-HOME-SUMMARY:BEGIN -->"
END = "<!-- KD-HOME-SUMMARY:END -->"

GROUP_EN = {"레고": "lego", "건프라": "gundam", "피규어": "figure", "가챠": "gacha",
            "카드": "card", "캐릭터": "char", "게임": "game", "PC 기어": "pc", "취미": "hobby"}
GROUP_ORDER = ["레고", "건프라", "피규어", "가챠", "카드", "캐릭터", "게임", "PC 기어", "취미"]
REGION_ORDER = ["서울", "경기", "인천", "부산", "대구", "대전", "광주", "울산", "세종",
                "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"]


def e(s):
    return html.escape(str(s or ""), quote=True)


def won(n):
    try:
        return f"{int(round(float(n))):,}원"
    except Exception:  # noqa: BLE001
        return "-"


def fee(m):
    d = str(m.get("delivery") or "")
    if "무료" in d:
        return 0
    mm = re.search(r"([\d,]+)\s*원", d)
    return int(mm.group(1).replace(",", "")) if mm else 0


def load_deals():
    out = []
    for name in ("seo-deals.json", "seo-deals-bulk.json"):
        p = os.path.join(ROOT, "seo_preview", name)
        if not os.path.exists(p):
            continue
        data = json.load(open(p, encoding="utf-8"))
        for slug, v in (data.get("deals") or {}).items():
            if not v.get("ok") or len(v.get("malls") or []) < 2:
                continue
            if not (v.get("product") or {}).get("title"):
                continue
            ms = v["malls"]
            low = min(fee(m) + int(m["price"]) for m in ms)
            out.append({"slug": slug, "label": v.get("label") or "", "group": v.get("group") or "",
                        "malls": ms, "low": low, "bulk": name != "seo-deals.json"})
    return out


def build():
    stores = json.load(open(os.path.join(ROOT, "data/stores.json"), encoding="utf-8"))["stores"]
    zones = {}
    try:
        man = json.load(open(os.path.join(ROOT, "seo_preview/manifest.json"), encoding="utf-8"))
        zones = {z["slug"]: z for z in man.get("zones") or []}
    except Exception:  # noqa: BLE001
        zones = {}
    deals = load_deals()

    reg = {}
    for s in stores:
        reg[s.get("region") or "기타"] = reg.get(s.get("region") or "기타", 0) + 1
    reg_items = [(r, reg[r]) for r in REGION_ORDER if reg.get(r)]
    reg_items += [(r, n) for r, n in sorted(reg.items(), key=lambda kv: -kv[1]) if r not in REGION_ORDER]
    reg_items.sort(key=lambda kv: -kv[1])

    by_group = {}
    for d in deals:
        by_group.setdefault(d["group"], []).append(d)
    cats = []
    for g in GROUP_ORDER:
        items = by_group.get(g) or []
        if not items:
            continue
        cheap = min(items, key=lambda d: d["low"])
        many = max(items, key=lambda d: len(d["malls"]))
        cats.append({"group": g, "n": len(items),
                     "low": min(d["low"] for d in items),
                     "cheap": cheap, "many": many, "en": GROUP_EN.get(g) or "etc"})

    top_zones = sorted(zones.values(), key=lambda z: -z.get("count", 0))[:6]
    top_malls = sorted(deals, key=lambda d: -len(d["malls"]))[:5]
    today = datetime.date.today().strftime("%Y년 %m월 %d일")

    price_date = "2026-12-08"
    tile = ('style="display:block;background:var(--surface-2,#f5f6f8);border-radius:12px;'
            'padding:11px 12px;text-decoration:none;color:var(--text);"')
    t1 = 'style="display:block;font-size:12px;font-weight:800;letter-spacing:-.03em;"'
    t2 = ('style="display:block;margin-top:3px;font-size:10.5px;font-weight:500;'
          'color:var(--muted);line-height:1.5;"')

    cat_html = "".join(
        f'<a href="/p/{e(c["en"])}/" {tile}>'
        f'<span {t1}>{e(c["group"])} {c["n"]:,}종</span>'
        f'<span {t2}>최저 {won(c["low"])} · {e(c["cheap"]["label"])[:26]}</span></a>'
        for c in cats[:6])

    reg_rows = "".join(
        f'<a href="/spot/all/" style="display:inline-block;margin:0 8px 6px 0;font-size:12px;'
        f'font-weight:700;color:var(--text);text-decoration:none;">{e(r)} <b>{n:,}</b>곳</a>'
        for r, n in reg_items[:12])

    zone_rows = "".join(
        f'<a href="/spot/{e(z["slug"])}/" style="display:inline-block;margin:0 8px 6px 0;'
        f'font-size:12px;font-weight:700;color:var(--text);text-decoration:none;">'
        f'{e(re.split(r"[·]", z["title"])[0])} <b>{z.get("count", 0)}</b>곳</a>'
        for z in top_zones)

    cat_rows = "".join(
        f'<tr><td style="padding:7px 0;border-top:1px solid var(--line,#eceef2);font-size:12px;'
        f'font-weight:700;color:var(--text);">{e(c["group"])}</td>'
        f'<td style="padding:7px 0;border-top:1px solid var(--line,#eceef2);font-size:12px;'
        f'font-weight:600;color:var(--muted);text-align:right;">{c["n"]:,}종</td>'
        f'<td style="padding:7px 0;border-top:1px solid var(--line,#eceef2);font-size:12px;'
        f'font-weight:800;color:var(--text);text-align:right;">{won(c["low"])}</td></tr>'
        for c in cats)

    mall_rows = "".join(
        f'<li style="margin:0 0 7px;font-size:12.5px;font-weight:600;line-height:1.5;color:var(--text);">'
        f'<a href="/{"p" if d["bulk"] else "deal"}/{e(d["slug"])}/" style="text-decoration:none;color:inherit;">'
        f'{e(d["label"])}</a>'
        f'<span style="color:var(--muted);font-weight:500;"> — 판매처 {len(d["malls"])}곳 · 최저 {won(d["low"])}</span></li>'
        for d in top_malls)

    return f"""{BEGIN}
  <!-- 홈 정적 요약 — 크롤러가 JS 없이 읽는 실제 데이터 요약(2026-12-17 추가) -->
  <section class="kdsum" aria-labelledby="kdSumTitle" style="margin:26px 0 6px;padding:18px 16px 14px;border:1px solid var(--line,#eceef2);border-radius:16px;background:var(--surface,#fff);">
    <div style="font-size:11px;font-weight:800;color:var(--muted);letter-spacing:-.01em;">한눈에 보기 · {e(today)} 기준</div>
    <h2 id="kdSumTitle" style="margin:4px 0 6px;font-size:16px;font-weight:800;letter-spacing:-.035em;color:var(--text);">지금 키덜트드롭에서 비교하는 가격과 매장</h2>
    <p style="margin:0 0 12px;font-size:12px;font-weight:500;line-height:1.65;color:var(--muted);letter-spacing:-.02em;">
      레고·건프라·피규어·가챠·트레이딩카드 {len(deals):,}종의 판매처별 가격을 배송비까지 더해 비교하고,
      전국 오프라인 취미 매장 {len(stores):,}곳의 주소·영업시간·지도를 정리합니다. 아래 숫자는 모두 이 사이트가 확인한 실제 데이터입니다.
    </p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">{cat_html}</div>

    <h3 style="margin:4px 0 6px;font-size:13px;font-weight:800;letter-spacing:-.03em;color:var(--text);">카테고리별 비교 상품 수와 최저가</h3>
    <table style="width:100%;border-collapse:collapse;margin-bottom:14px;">
      <caption style="position:absolute;left:-9999px;">카테고리별 상품 수와 현재 최저가(배송비 포함)</caption>
      <thead><tr>
        <th style="text-align:left;font-size:11px;font-weight:700;color:var(--muted);padding-bottom:4px;">카테고리</th>
        <th style="text-align:right;font-size:11px;font-weight:700;color:var(--muted);padding-bottom:4px;">상품</th>
        <th style="text-align:right;font-size:11px;font-weight:700;color:var(--muted);padding-bottom:4px;">최저가</th>
      </tr></thead>
      <tbody>{cat_rows}</tbody>
    </table>

    <h3 style="margin:4px 0 6px;font-size:13px;font-weight:800;letter-spacing:-.03em;color:var(--text);">성지 권역별 매장 수</h3>
    <p style="margin:0 0 8px;font-size:12px;font-weight:500;line-height:1.6;color:var(--muted);">매장 {len(stores):,}곳을 지역으로 나눴습니다. 지역 이름을 누르면 주소·영업시간이 붙은 전체 목록으로 갑니다.</p>
    <div style="margin-bottom:12px;">{reg_rows}</div>
    <p style="margin:0 0 8px;font-size:12px;font-weight:500;line-height:1.6;color:var(--muted);">매장이 가장 많은 동네는 {", ".join(e(re.split(r"[·]", z["title"])[0]) + " " + str(z.get("count", 0)) + "곳" for z in top_zones[:4])} 순입니다.</p>
    <div style="margin-bottom:14px;">{zone_rows}</div>

    <h3 style="margin:4px 0 6px;font-size:13px;font-weight:800;letter-spacing:-.03em;color:var(--text);">판매처가 가장 많은 상품</h3>
    <p style="margin:0 0 8px;font-size:12px;font-weight:500;line-height:1.6;color:var(--muted);">같은 상품을 가장 많이 비교한 순서입니다. 가격 차이가 큰 상품일수록 판매처를 바꾸는 것만으로 값을 줄일 수 있습니다.</p>
    <ul style="margin:0 0 10px;padding:0;list-style:none;">{mall_rows}</ul>
    <p style="margin:0;font-size:10.5px;font-weight:500;line-height:1.6;color:var(--muted);">
      가격은 {e(price_date)} 확인 스냅샷에 배송비를 더한 금액이고, 쿠폰·카드 할인은 반영하지 않았습니다. 실시간 가격은 위 검색과 각 상품 페이지에서 다시 확인할 수 있습니다.
      매장 정보는 카카오·구글 지도 검색 결과를 정리한 것으로 영업시간·휴무는 바뀔 수 있습니다.
    </p>
  </section>
  {END}"""


def main():
    src = open(INDEX, encoding="utf-8").read()
    block = build()
    if BEGIN in src and END in src:
        src = re.sub(re.escape(BEGIN) + r".*?" + re.escape(END), lambda m: block, src, flags=re.S)
    else:
        anchor = '<div class="footer-bar">'
        if anchor not in src:
            raise SystemExit("footer-bar 를 찾지 못했습니다 — index.html 구조 확인 필요")
        src = src.replace(anchor, block + "\n  " + anchor, 1)
    open(INDEX, "w", encoding="utf-8").write(src)
    print(f"index.html 정적 요약 블록 갱신 · {len(block):,}자")


if __name__ == "__main__":
    main()
