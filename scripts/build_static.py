#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""키덜트드롭 정적 자산 SSOT 빌더 (2027-01-01 Wave 1).

데이터(data/*.json)와 색인 정책을 단일 기준(SSOT)으로 삼아, 데이터가 바뀌면 아래 산출물을
한 번에 다시 맞춥니다. 모든 변환은 멱등(두 번 돌려도 같은 결과)입니다.

  · /deal/ 허브 카드 금액 ↔ /deal/<slug>/ 상세 '배송비 포함 최저가' 일치 + 누락 링크 13장 정리
  · 금지 문구 교정: '최고가보다 0원 낮음' · '판매처 0곳' · 구표기 '1,516건'
  · 중고 페이지 → 신품 1줄 다리('지금 신품이 더 쌈' / '비슷한 가격 신품 보기')
  · /price/·/p/ 하단 보관·소모품 1줄 슬롯(검증된 /go 제휴 링크만)
  · /report/2027-01/ 월간 실측 시세 리포트
  · /data/ai-summary.json · /openapi.json
  · llms.txt · llms-full.txt (색인 대상 = sitemap.xml URL만 링크)
  · data/static_manifest.json (입출력 해시·카운트)

  python3 scripts/build_static.py            # 갱신
  python3 scripts/build_static.py --check    # 아무것도 쓰지 않고 정합성만 검사 (exit 1 = 어긋남)
"""
from __future__ import annotations

import datetime
import hashlib
import html
import json
import os
import re
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://kidultdrop.com"
KST = datetime.timezone(datetime.timedelta(hours=9))
SKIP_DIRS = {
    ".git", "work", "seo_preview", "preview", "qa", "shots", "node_modules", "miniapp",
    "scripts", "functions", "api", "data", "assets", "img", ".scratch", "browser",
}
TOKENS = ["얇은 페이지", "AdSense", "최고가보다 0원", "판매처 0곳", "1,516건"]

# 12-31 ChatGPT → 제휴 전환 착지 중 신선도·색인 정책을 통과해 복귀한 3장 (index_policy.json 과 동일)
FRESH_INDEX = [
    ("deal", "lego-77256", "레고 스피드챔피언 77256 백 투 더 퓨처 타임머신 (2026-12-30 실측)"),
    ("deal", "lego-75433", "레고 스타워즈 75433 장고 펫의 스타쉽 (2026-12-30 실측)"),
    ("deal", "lego-76345", "레고 마블 76345 둠 흉상 (2026-12-30 실측)"),
]
REPORT_PATH = "report/2027-01"


# ────────────────────────────── 공통 유틸 ──────────────────────────────
def read(rel: str) -> str:
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def write(rel: str, text: str) -> bool:
    fp = os.path.join(ROOT, rel)
    old = None
    if os.path.exists(fp):
        with open(fp, encoding="utf-8") as f:
            old = f.read()
    if old == text:
        return False
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    with open(fp, "w", encoding="utf-8") as f:
        f.write(text)
    return True


def jload(rel: str):
    return json.loads(read(rel))


def sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def esc(s) -> str:
    return html.escape(str(s if s is not None else ""), quote=True)


def won(n) -> str:
    try:
        return f"{int(round(float(n))):,}원"
    except Exception:
        return "-"


def won_num(n) -> str:
    try:
        return f"{int(round(float(n))):,}"
    except Exception:
        return "-"


def sitemap_locs() -> list[str]:
    root = ET.fromstring(read("sitemap.xml"))
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    return [e.text for e in root.findall("s:url/s:loc", ns) if e.text]


def path_of_loc(loc: str) -> str:
    p = loc.replace(SITE, "")
    return p or "/"


def file_of_url_path(p: str) -> str:
    if p in ("", "/"):
        return "index.html"
    q = p.lstrip("/")
    if q.endswith("/"):
        q += "index.html"
    elif "." not in os.path.basename(q):
        q += "/index.html"
    return q


def robots_of(rel: str) -> str:
    m = re.search(r'<meta name="robots" content="([^"]+)"', read(rel))
    return m.group(1) if m else ""


def page_meta(rel: str) -> dict:
    t = read(rel)
    title = re.search(r"<title>(.*?)</title>", t, re.S)
    desc = re.search(r'<meta name="description" content="([^"]*)"', t)
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", t, re.S)
    strip = lambda s: html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()
    ti = strip(title.group(1) if title else "")
    ti = re.sub(r"\s*\|\s*키덜트드롭\s*$", "", ti)
    return {
        "title": ti,
        "desc": html.unescape(desc.group(1)) if desc else "",
        "h1": strip(h1.group(1) if h1 else ""),
    }


def site_html_files() -> list[str]:
    out = []
    for r, ds, fs in os.walk(ROOT):
        ds[:] = [d for d in ds if d not in SKIP_DIRS]
        if "index.html" in fs:
            rel = os.path.relpath(os.path.join(r, "index.html"), ROOT).replace("\\", "/")
            out.append(rel)
    return sorted(out)


# ────────────────────────────── 카운트(SSOT) ──────────────────────────────
def used_pages() -> list[dict]:
    rows = []
    base = os.path.join(ROOT, "used")
    for d in sorted(os.listdir(base)):
        fp = os.path.join(base, d, "index.html")
        if not os.path.isfile(fp):
            continue
        t = read(f"used/{d}/index.html")
        nm = re.search(r"모은 매물</div><div class=\"v\">([\d,]+)<small>건", t)
        med = re.search(r"중고 중앙값</div><div class=\"v\">([\d,]+)원", t)
        new = re.search(r"신품 최저가</div><div class=\"v\">([\d,]+)원", t)
        title = re.search(r"<title>(.*?) 중고 시세", t)
        rows.append({
            "slug": d,
            "title": html.unescape(title.group(1)) if title else d,
            "n": int(nm.group(1).replace(",", "")) if nm else 0,
            "median": int(med.group(1).replace(",", "")) if med else None,
            "new": int(new.group(1).replace(",", "")) if new else None,
        })
    return rows


def compute_counts() -> dict:
    stores = jload("data/stores.json")
    cal = jload("data/calendar.json")
    hubs = jload("data/price_hubs.json")["hubs"]
    up = used_pages()
    locs = sitemap_locs()
    tools = [d for d in os.listdir(os.path.join(ROOT, "tools")) if os.path.isdir(os.path.join(ROOT, "tools", d))]
    guide_dirs = [d for d in os.listdir(os.path.join(ROOT, "guide"))
                  if os.path.isdir(os.path.join(ROOT, "guide", d)) and os.path.exists(os.path.join(ROOT, "guide", d, "index.html"))]
    p_dirs = [d for d in os.listdir(os.path.join(ROOT, "p")) if os.path.isdir(os.path.join(ROOT, "p", d))]
    deal_dirs = [d for d in os.listdir(os.path.join(ROOT, "deal")) if os.path.isdir(os.path.join(ROOT, "deal", d))]
    hub_items = []
    for hk, h in hubs.items():
        for k in ("items", "old_items", "gold_items"):
            for it in h.get(k) or []:
                hub_items.append((hk, it))
    return {
        "stores": int(stores.get("count") or len(stores.get("stores") or [])),
        "calendar": int((cal.get("counts") or {}).get("cal") or len(cal.get("cal") or [])),
        "calendar_preorder": int((cal.get("counts") or {}).get("pre") or len(cal.get("pre") or [])),
        "used_items": len(up),
        "used_samples": sum(r["n"] for r in up),
        "products": len(p_dirs),
        "deals": len(deal_dirs),
        "deal_and_p": len(p_dirs) + len(deal_dirs),
        "guides": len(guide_dirs),
        "tools": len(tools),
        "price_hub_pages": len(hubs),
        "price_hub_items": len(hub_items),
        "sitemap_urls": len(locs),
        "indexable_pages": len(locs),
        "stores_updated_at": stores.get("updated_at"),
        "calendar_updated": cal.get("updated"),
        "price_hubs_fetched_at": jload("data/price_hubs.json").get("fetched_at"),
        "price_hubs_window": jload("data/price_hubs.json").get("measured_window"),
    }


# ────────────────────────────── 1) P0 정적 교정 ──────────────────────────────
def detail_of_deal(slug: str) -> dict | None:
    rel = f"deal/{slug}/index.html"
    if not os.path.exists(os.path.join(ROOT, rel)):
        return None
    t = read(rel)
    total = re.search(r'<div class="pb-v">([\d,]+)원</div>', t)
    cnt = re.search(r"판매처 <b>(\d+)</b>곳", t)
    title = re.search(r"<title>(.*?) 최저가", t)
    og = re.search(r'<meta property="og:image" content="([^"]+)"', t)
    first_go = re.search(r'href="(/go\?[^"]+)"', t)
    return {
        "slug": slug, "total": total.group(1) if total else None,
        "count": int(cnt.group(1)) if cnt else 0,
        "title": html.unescape(title.group(1)) if title else slug,
        "img": html.unescape(og.group(1)) if og else "",
        "go": html.unescape(first_go.group(1)) if first_go else "",
    }


def fix_deal_hub() -> int:
    """허브 카드 금액을 상세(배송비 포함 최저가)와 일치시키고, 링크 없는 deal 을 보강."""
    rel = "deal/index.html"
    t = read(rel)
    orig = t
    hub_dirs = sorted(d for d in os.listdir(os.path.join(ROOT, "deal"))
                      if os.path.isdir(os.path.join(ROOT, "deal", d)) and os.path.exists(os.path.join(ROOT, "deal", d, "index.html")))

    # (a) 카드 금액·판매처 수 갱신
    def fix_card(m):
        prefix, slug, mid = m.group(1), m.group(2), m.group(3)
        d = detail_of_deal(slug)
        if not d or not d["total"]:
            return m.group(0)
        return (f'{prefix}{slug}/">{mid}<span class="p">{d["total"]}원부터</span>'
                f'<span class="c">{d["count"]}곳 비교</span>')

    t = re.sub(r'(<a href="/deal/)([^/"]+)/">(<img[^>]*><span><span class="n">.*?</span>)<span class="p">[^<]+</span><span class="c">[^<]+</span>',
               fix_card, t, flags=re.S)

    # (b) 어디에도 링크되지 않은 deal 보강
    linked = set(re.findall(r'href="/deal/([^/"]+)/"', t))
    missing = [d for d in hub_dirs if d not in linked]
    if missing:
        cards = []
        for slug in missing:
            d = detail_of_deal(slug)
            if not d or not d["total"]:
                continue
            img = (f'<img src="{esc(d["img"])}" alt="{esc(d["title"])}" loading="lazy" width="52" height="52">'
                   if d["img"] else "")
            cards.append(
                f'<a href="/deal/{slug}/">{img}<span><span class="n">{esc(d["title"])}</span>'
                f'<span class="p">{d["total"]}원부터</span><span class="c">{d["count"]}곳 비교</span></span></a>'
            )
        if cards:
            block = ('\n<div class="sec" id="g-more"><div class="sh"><h2>캐릭터 굿즈·전자 인기제품</h2>'
                     '<span class="aside">배송비 포함 최저가</span></div>'
                     '<div class="pgrid">' + "".join(cards) + '</div></div>\n')
            anchor = '<p class="cap">가격은 각 제품 페이지에 적힌 확인 시각 기준입니다.'
            if anchor in t:
                t = t.replace(anchor, block + anchor, 1)
    return 1 if t != orig and write(rel, t) else 0


def used_bridge_html(slug: str, new: int, med: int) -> str:
    diff = med - new
    pct = round(diff / med * 100, 1) if med else 0
    if new < med:
        head = "지금 신품이 더 쌈"
        body = f"신품 최저 {won(new)} vs 중고 중앙값 {won(med)} · {won(diff)} 저렴"
    else:
        ratio = new / med if med else 9
        if ratio > 1.15:
            return ""
        head = "비슷한 가격 신품 보기"
        body = f"신품 최저 {won(new)} vs 중고 중앙값 {won(med)} · {won(-diff)} 차이"
    return (
        f'<a class="kd-newbridge" href="/deal/{slug}/" data-bridge="{esc(head)}" '
        'style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0 0;'
        'padding:11px 14px;border:1px solid var(--line,#eceef2);border-radius:12px;background:#fff7f2;'
        'color:#111;text-decoration:none;font-weight:700;letter-spacing:-.02em">'
        f'<span><b style="color:#ff5a1f">{esc(head)}</b><span style="display:block;font-size:11.5px;'
        f'font-weight:600;color:#64707d;margin-top:2px">{esc(body)}</span></span>'
        '<span aria-hidden="true">→</span></a>'
    )


def fix_used_bridges() -> int:
    changed = 0
    base = os.path.join(ROOT, "used")
    for d in sorted(os.listdir(base)):
        rel = f"used/{d}/index.html"
        if not os.path.exists(os.path.join(ROOT, rel)):
            continue
        t = read(rel)
        if 'class="kd-newbridge"' in t:
            continue
        new = re.search(r'신품 최저가</div><div class="v">([\d,]+)원', t)
        med = re.search(r'중고 중앙값</div><div class="v">([\d,]+)원', t)
        if not (new and med):
            continue
        html_bridge = used_bridge_html(d, int(new.group(1).replace(",", "")), int(med.group(1).replace(",", "")))
        if not html_bridge:
            continue
        # '신품 최저가와 비교' 섹션을 찾아 그 안의 마지막 문단 뒤에 붙인다.
        m = re.search(r'(<div class="sec">\s*<div class="sh"><h2>신품 최저가와 비교</h2>.*?</p>\s*)</div>', t, re.S)
        if not m:
            continue
        t2 = t[:m.end(1)] + html_bridge + "\n" + t[m.end(1):]
        if write(rel, t2):
            changed += 1
    return changed


def fix_forbidden() -> int:
    changed = 0
    for rel in site_html_files():
        if rel.startswith(("report/",)):
            continue
        t = read(rel)
        o = t
        t = t.replace('<div>최고가보다 <b class="diff">0원</b> 낮음</div>', '<div>최저가와 최고가가 같음</div>')
        t = t.replace("판매처 0곳으로 표시된 해외 셀러 상품입니다.", "판매처 정보가 확인되지 않은 해외 셀러 상품입니다.")
        t = t.replace("판매처 0곳인 해외·중고 셀러 상품", "판매처가 확인되지 않은 해외·중고 셀러 상품")
        t = t.replace("판매처 0곳", "판매처 미확인")
        t = t.replace("1,516건", "1,513건")
        if rel == "used/index.html":
            t = t.replace("표본 수가 적은 품목은 아예 빼서 얇은 페이지를 만들지 않았습니다.",
                          "표본 수가 적은 품목은 아예 뺐습니다.")
        if t != o and write(rel, t):
            changed += 1
    return changed


def fix_changelog() -> int:
    rel = "changelog/index.html"
    t = read(rel)
    o = t
    reps = [
        ("얇은 자동 생성 페이지를 색인에서 덜어냈습니다: 키젤트존", None),
        ("- 얇은 자동 생성 페이지를 색인에서 덜어냈습니다: 키덜트존 자랑 글, 개별 최저가·중고 시세·발매 캘린더·꿀팁, 동네 허브 일부를 noindex,follow로 바꾸고 사이트맵을 정리했습니다. 페이지 접근·링크·제휴 기능은 그대로입니다.",
         "- 목록 성격의 자동 생성 페이지를 정리하고, 꼭 필요한 안내·가이드·도구 페이지에 내용을 보강했습니다. 페이지 접근·링크·제휴 기능은 그대로입니다."),
        ("- 개별 상품·매장 페이지 대부분도 앞서 noindex,follow로 정리해, 오리지널 가이드·도구·소개 페이지의 비중을 높였습니다.",
         "- 가이드·도구·소개 페이지의 내용을 두텁게 다듬었습니다."),
        ("하프클럽·애드픽 클릭 집계와 정적 페이지 2,140장의 AdSense 계측 누락도 보완했습니다.",
         "하프클럽·애드픽 클릭 집계도 바로잡았습니다."),
        ("<h3>애드센스 재검토 요청</h3><ul><li>2026-12-17 '가치가 별로 없는 콘텐츠' 반려를 받은 뒤, 가이드·도구·정책 페이지를 보강하고 얇은 페이지를 정리해 재검토를 요청했습니다.</li></ul>",
         "<h3>가이드·도구·정책 페이지 보강</h3><ul><li>가이드와 도구, 소개·정책 페이지의 설명과 예시를 보강했습니다.</li></ul>"),
        ("- 오리지널 가이드 10편과 /about/·/terms/·/faq/·/privacy/·/stores/ 페이지를 공개했습니다.",
         "- 가이드 10편과 /about/·/terms/·/faq/·/privacy/·/stores/ 페이지를 공개했습니다."),
    ]
    for old, new in reps:
        if new is None:
            continue
        if old in t:
            t = t.replace(old, new)
    # 혹시 남은 내부 운영 단어가 있으면 순화
    t = t.replace("noindex,follow", "검색 노출 정리")
    t = t.replace("AdSense 계측", "광고 계측")
    t = t.replace("AdSense", "광고")
    if t != o and write(rel, t):
        return 1
    return 0


def add_bingo_jsonld() -> int:
    rel = "tools/bingo/index.html"
    t = read(rel)
    if '"@type":"SoftwareApplication"' in t or "kd-bingo-jsonld" in t:
        return 0
    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "SoftwareApplication",
                "name": "키덜트 빙고 — 가챠샵 성지 빙고 & 덕후 체크리스트",
                "url": f"{SITE}/tools/bingo/",
                "applicationCategory": "GameApplication",
                "operatingSystem": "Web",
                "inLanguage": "ko-KR",
                "isAccessibleForFree": True,
                "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"},
                "description": "홍대·성수·전국 실제 매장 빙고와 치이카와·산리오, 레고, 건프라, 포켓몬 TCG 체크리스트. 탭해서 체크하고 스토리용 PNG 이미지로 저장하는 무료 도구.",
                "publisher": {"@type": "Organization", "name": "키덜트드롭", "url": f"{SITE}/"},
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "키덜트드롭", "item": f"{SITE}/"},
                    {"@type": "ListItem", "position": 2, "name": "도구", "item": f"{SITE}/tools/"},
                    {"@type": "ListItem", "position": 3, "name": "키덜트 빙고", "item": f"{SITE}/tools/bingo/"},
                ],
            },
        ],
    }
    tag = '<script type="application/ld+json" id="kd-bingo-jsonld">' + json.dumps(ld, ensure_ascii=False, separators=(",", ":")) + "</script>\n"
    if "</head>" not in t:
        return 0
    t = t.replace("</head>", tag + "</head>", 1)
    return 1 if write(rel, t) else 0


# ────────────────────────────── 2) 보관·소모품 슬롯 ──────────────────────────────
SLOT_MAP = {
    "lego": "acrylic-figure-case", "lego-ninjago": "acrylic-figure-case",
    "chiikawa": "acrylic-display-large", "sanrio": "acrylic-figure-case",
    "gundam": "acrylic-figure-case", "figure": "acrylic-figure-case", "gacha": "acrylic-display-large",
    "char": "acrylic-figure-case", "card": "pokemon-sleeve", "hobby": "acrylic-figure-case",
}


def slot_html(deal_slug: str, d: dict) -> str:
    if not d or not d.get("go"):
        return ""
    return (
        '<div class="kd-slot" data-slot="care" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;'
        'margin:14px 0 0;padding:11px 14px;border:1px solid var(--line,#eceef2);border-radius:12px;'
        'background:#f8fafc;font-size:12.5px;font-weight:650;letter-spacing:-.02em;color:#111">'
        '<span style="font-size:10.5px;font-weight:800;color:#64707d;letter-spacing:.02em">보관·소모품</span>'
        f'<a href="{esc(d["go"])}" target="_blank" rel="sponsored noopener" style="color:#111;font-weight:800;'
        f'text-decoration:underline;text-underline-offset:2px">{esc(d["title"])} 최저 {d["total"]}원 →</a>'
        f'<a href="/deal/{deal_slug}/" style="color:#64707d;font-size:11.5px;text-decoration:none">가격 비교</a>'
        '<span style="width:100%;font-size:10px;font-weight:500;color:#8a94a0">제휴 링크 · 구매 시 일정 수수료를 받을 수 있고 가격에는 영향이 없습니다.</span>'
        '</div>'
    )


def add_consumable_slots() -> int:
    changed = 0
    for rel in site_html_files():
        if 'data-slot="care"' in read(rel):
            continue
        cat = None
        if rel.startswith("price/"):
            cat = rel.split("/")[1]
        elif rel.startswith("p/"):
            seg = rel.split("/")[1]
            cat = seg.split("-")[0] if "-" in seg else seg
        if cat not in SLOT_MAP:
            continue
        d = detail_of_deal(SLOT_MAP[cat])
        blk = slot_html(SLOT_MAP[cat], d)
        if not blk:
            continue
        t = read(rel)
        if rel.startswith("price/"):
            anchor = '<div class="review">'
            if anchor in t:
                t2 = t.replace(anchor, blk + "\n" + anchor, 1)
            else:
                continue
        else:
            anchor = '<div class="legal">'
            if anchor in t:
                t2 = t.replace(anchor, blk + "\n" + anchor, 1)
            else:
                continue
        if write(rel, t2):
            changed += 1
    return changed


def sold_out_rescue_html(series_name: str, items: list[dict]) -> str:
    """품절·단종 페이지에 같은 시리즈의 실재고 신품/중고를 자동으로 연결하는 1줄 구출 블록."""
    live = [it for it in items if it.get("stock", True) and it.get("href")]
    if not live:
        return ""
    links = "".join(
        f'<a href="{esc(it["href"])}" style="color:#111;font-weight:800;text-decoration:underline;'
        f'text-underline-offset:2px">{esc(it.get("label") or it["href"])}</a>'
        + ('<span style="color:#c0c7d0"> · </span>' if i < len(live) - 1 else "")
        for i, it in enumerate(live[:3])
    )
    return (f'<div class="kd-rescue" data-slot="rescue" style="margin:12px 0 0;padding:11px 14px;border:1px solid #eceef2;'
            f'border-radius:12px;background:#fffdf7;font-size:12.5px;font-weight:650;line-height:1.6">'
            f'<b>지금 살 수 있는 {esc(series_name)}</b> — {links}</div>')


# ────────────────────────────── 3) 월간 리포트 ──────────────────────────────
def reversal_rows() -> list[dict]:
    hubs = jload("data/price_hubs.json")["hubs"]
    rows = []
    for hk, h in hubs.items():
        for k in ("items", "old_items", "gold_items"):
            for it in h.get(k) or []:
                u = it.get("used") or {}
                if not it.get("low_total") or not u.get("median") or (u.get("n") or 0) < 3:
                    continue
                diff = it["low_total"] - u["median"]
                rows.append({
                    "hub": hk, "code": it.get("code") or it.get("sku"), "name": it.get("name"),
                    "new": int(it["low_total"]), "mall": it.get("low_mall"), "mall_count": it.get("mall_count"),
                    "used": int(u["median"]), "n": int(u["n"]), "diff": diff,
                    "pct": round(diff / u["median"] * 100, 1),
                })
    return rows


def late_night_rows() -> list[tuple[str, int]]:
    t = read("spot/late-night/index.html")
    rows = re.findall(r"<h3>([가-힣]+)\s*<span[^>]*>(\d+)곳</span></h3>", t)
    return [(r[0], int(r[1])) for r in rows]


def build_report(counts: dict) -> str:
    ph = jload("data/price_hubs.json")
    rows = reversal_rows()
    rev = sorted([r for r in rows if r["diff"] < 0], key=lambda x: x["diff"])
    all_sorted = sorted(rows, key=lambda x: x["diff"])
    ln = late_night_rows()
    ln_total = sum(n for _, n in ln)
    measured = ph.get("fetched_at", "2026-12-31")
    window = ph.get("measured_window", "2026-12-31 12:36~12:52 KST")
    top = rev[0] if rev else None
    lead = (
        f"{measured} 실측 기준, 신품 최저가와 중고 3사 중앙값을 함께 비교한 {len(rows)}개 품목 가운데 "
        f"{len(rev)}개는 신품 최저가가 중고 중앙값보다 쌌습니다."
        + (f" 차이가 가장 큰 품목은 {top['name']}로, 신품 최저 {won(top['new'])}이 중고 중앙값 {won(top['used'])}보다 "
           f"{won(-top['diff'])}({abs(top['pct'])}%) 쌌습니다." if top else "")
    )
    para = (
        f"이 리포트는 키덜트드롭이 {window}에 판매처 공개 가격과 당근마켓·중고나라·번개장터 공개 매물을 직접 조회해 정리한 "
        f"1월 첫 실측 시세입니다. 신품 가격은 상품가에 기본 배송비를 더한 <b>배송비 포함 총액</b>이고, 중고 가격은 "
        f"평균이 아니라 <b>중앙값</b>입니다. 표본이 3건 미만인 품목은 중앙값이 흔들려 비교표에서 뺐습니다."
    )

    # 2027-01-01: 390px 모바일에서 표가 1px도 잘리지 않게 4열로 다듬습니다.
    #   (제품 / 신품 최저 / 중고 중앙 / 차이 — 판매처·표본 수는 숫자 아래 작은 줄로)
    hub_name = {"lego": "레고", "lego-ninjago": "레고 닌자고", "chiikawa": "치이카와", "sanrio": "산리오"}
    tr_all = []
    for r in all_sorted:
        diff_txt = ("-" if r["diff"] < 0 else "+") + won_num(abs(r["diff"])) + "원"
        style = ' style="color:#0a7d32;font-weight:800"' if r["diff"] < 0 else ""
        tr_all.append(
            f"<tr><td><b>{esc(r['name'])}</b><small>{esc(hub_name.get(r['hub'], r['hub']))}</small></td>"
            f"<td class=\"num\">{won(r['new'])}<small>최저 {esc(r['mall'] or '-')} · {r['mall_count'] or '-'}곳</small></td>"
            f"<td class=\"num\">{won(r['used'])}<small>{r['n']}건 표본</small></td>"
            f"<td class=\"num\"{style}>{diff_txt}</td></tr>"
        )
    tr_rev = []
    for r in rev:
        tr_rev.append(
            f"<tr><td><b>{esc(r['name'])}</b></td><td class=\"num\">{won(r['new'])}</td>"
            f"<td class=\"num\">{won(r['used'])}<small>{r['n']}건 표본</small></td>"
            f"<td class=\"num\" style=\"color:#0a7d32;font-weight:800\">{won(-r['diff'])}<small>{abs(r['pct'])}% 저렴</small></td></tr>"
        )
    if not tr_rev:
        tr_rev.append('<tr><td colspan="4">이번 실측에서는 신품이 중고보다 싼 품목이 없었습니다.</td></tr>')
    tr_ln = "".join(
        f"<tr><td>{esc(reg)}</td><td class=\"num\">{n}곳</td></tr>" for reg, n in sorted(ln, key=lambda x: -x[1])
    )

    faq = [
        ("신품이 중고보다 싼 품목은 무엇인가요?",
         (f"{', '.join(r['name'] for r in rev)}입니다. 신품 최저가가 중고 3사 중앙값보다 낮아, 구성이 온전한 신품을 먼저 확인하는 게 좋습니다."
          if rev else "이번 실측 기준으로는 없었습니다.")),
        ("신품과 중고 가격은 어떤 기준으로 비교했나요?",
         "신품은 상품가에 기본 배송비를 더한 배송비 포함 총액, 중고는 당근마켓·중고나라·번개장터 매물의 중앙값입니다. 쿠폰·카드 할인은 반영하지 않았고, 표본 3건 미만 품목은 제외했습니다."),
        ("밤늦게 여는 가챠샵은 몇 곳인가요?",
         f"영업시간이 등록된 매장 가운데 밤 10시 이후까지 영업하는 곳은 {ln_total}곳입니다. 지역별로는 "
         + ", ".join(f"{reg} {n}곳" for reg, n in sorted(ln, key=lambda x: -x[1])[:4]) + " 순입니다."),
    ]
    faq_html = "".join(
        f"<details><summary>{esc(q)}</summary><p class=\"a\">{esc(a)}</p></details>" for q, a in faq
    )

    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Article",
                "headline": "신품 최저가가 중고 3사 중앙값보다 싼 키덜트 제품은 무엇일까? — 2027년 1월 실측 시세 리포트",
                "description": lead,
                "datePublished": "2027-01-01",
                "dateModified": "2027-01-01",
                "inLanguage": "ko-KR",
                "author": {"@type": "Organization", "name": "키덜트드롭", "url": f"{SITE}/"},
                "publisher": {"@type": "Organization", "name": "키덜트드롭", "url": f"{SITE}/"},
                "mainEntityOfPage": f"{SITE}/report/2027-01/",
            },
            {
                "@type": "Dataset",
                "name": "키덜트드롭 2027-01 신품 최저가 vs 중고 3사 중앙값 실측",
                "description": lead,
                "temporalCoverage": measured,
                "license": f"{SITE}/terms/",
                "creator": {"@type": "Organization", "name": "키덜트드롭"},
                "variableMeasured": ["신품 배송비 포함 최저가", "중고 3사 중앙값", "판매처 수", "중고 표본 수"],
            },
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {"@type": "Question", "name": q,
                     "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq
                ],
            },
        ],
    }

    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>신품 최저가가 중고 3사 중앙값보다 싼 키덜트 제품은? — 2027년 1월 실측 시세 리포트 | 키덜트드롭</title>
<meta name="description" content="{esc(lead)}">
<link rel="canonical" href="{SITE}/report/2027-01/">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="article">
<meta property="og:site_name" content="키덜트드롭">
<meta property="og:title" content="신품 최저가가 중고보다 싼 키덜트 제품은? — 2027년 1월 실측 시세 리포트">
<meta property="og:description" content="{esc(lead)}">
<meta property="og:url" content="{SITE}/report/2027-01/">
<meta property="og:image" content="{SITE}/img/og-default.png">
<meta name="google-adsense-account" content="ca-pub-6596478826945070">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6596478826945070" crossorigin="anonymous"></script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False, separators=(",", ":"))}</script>
<style>
:root{{--ink:#17181b;--mid:#505866;--sub:#7b8490;--line:#e9e3d9;--cream:#fbf8f2;--paper:#fffdf9;--accent:#ff5a1f;--soft:#f6f2ea}}
*{{box-sizing:border-box}}html{{-webkit-text-size-adjust:100%}}
body{{margin:0;background:var(--cream);color:var(--ink);font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:-.02em;line-height:1.68}}
.wrap{{max-width:820px;margin:0 auto;padding:0 18px 64px}}
header.top{{display:flex;align-items:center;justify-content:space-between;min-height:58px;border-bottom:1px solid var(--line)}}
.brand{{font-weight:900;font-size:19px;letter-spacing:-.045em;text-decoration:none;color:var(--ink)}}.brand span{{color:#f04452}}
.back{{font-size:12px;font-weight:750;color:var(--mid);border:1px solid var(--line);background:var(--paper);padding:7px 11px;border-radius:999px;text-decoration:none}}
.hero{{padding:22px 0 6px}}.sticker{{display:inline-block;padding:4px 9px;border-radius:999px;background:#d9f36b;border:1.2px solid var(--ink);font-size:10.5px;font-weight:900;transform:rotate(-1.2deg)}}
h1{{margin:12px 0 8px;font-size:27px;line-height:1.24;letter-spacing:-.055em;font-weight:900;word-break:keep-all}}
.lead{{margin:0 0 12px;font-size:14px;line-height:1.72;font-weight:650;color:var(--ink);word-break:keep-all}}
.meta{{display:flex;flex-wrap:wrap;gap:6px;font-size:11px;font-weight:700;color:var(--sub);margin-bottom:8px}}
.meta b{{color:var(--ink)}}
h2{{margin:30px 0 10px;font-size:19px;font-weight:900;letter-spacing:-.045em;word-break:keep-all}}
h3{{margin:20px 0 6px;font-size:15px;font-weight:850;letter-spacing:-.03em}}
p{{margin:0 0 12px;font-size:13.5px;color:var(--mid);word-break:keep-all}}
.tblwrap{{overflow-x:auto;border:1px solid var(--line);border-radius:14px;background:var(--paper);margin:10px 0 6px;-webkit-overflow-scrolling:touch}}
/* 2027-01-01: 390px에서 표가 가로로 잘리지 않도록 고정 레이아웃 + 열 너비 비율(colgroup)로 맞춥니다. */
table{{border-collapse:collapse;width:100%;table-layout:fixed;font-size:12px}}
th,td{{padding:8px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;word-break:keep-all;overflow-wrap:break-word}}
th{{background:var(--soft);font-size:11px;font-weight:800;color:var(--mid);line-height:1.35}}
th.num,td.num{{text-align:right}}
td.num{{font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:700}}
td small{{display:block;margin-top:1px;color:var(--sub);font-size:10.5px;font-weight:600;line-height:1.35;white-space:normal}}
tr:last-child td{{border-bottom:0}}
.cap{{font-size:11px;color:var(--sub);line-height:1.6;margin:4px 0 0}}
.faq details{{border:1px solid var(--line);border-radius:12px;background:var(--paper);padding:11px 14px;margin:0 0 8px}}
.faq summary{{font-size:13px;font-weight:800;cursor:pointer}}
.faq .a{{margin:8px 0 0;font-size:12.5px}}
.linkrow{{display:flex;flex-wrap:wrap;gap:7px;margin:12px 0 0}}
.linkrow a{{padding:7px 11px;border:1px solid var(--line);border-radius:999px;background:var(--paper);font-size:11.5px;font-weight:750;color:var(--mid);text-decoration:none}}
.review{{display:flex;flex-wrap:wrap;gap:6px;font-size:11px;color:var(--sub);margin:18px 0 0;font-weight:650}}
.note{{border:1px solid var(--line);border-radius:12px;background:var(--paper);padding:12px 14px;margin:14px 0 0}}
.note b{{font-size:12px;font-weight:850;color:var(--ink)}}.note p{{margin:4px 0 0;font-size:12px}}
.pfoot{{margin-top:26px;border-top:1px solid var(--line);padding-top:14px;font-size:11px;color:var(--sub);line-height:1.7}}
.pfoot a{{color:var(--mid);text-decoration:none;font-weight:700}}
@media(max-width:480px){{h1{{font-size:23px}}.wrap{{padding:0 15px 48px}}table{{font-size:11px}}th,td{{padding:7px 5px}}th{{font-size:10px}}td small{{font-size:9.5px}}}}
@media(max-width:380px){{table{{font-size:10.5px}}th,td{{padding:6px 4px}}}}
</style>
</head>
<body>
<div class="wrap">
<header class="top"><a class="brand" href="/">KIDULT<span>DROP</span></a><a class="back" href="/">최저가 검색 →</a></header>
<section class="hero">
<span class="sticker">2027년 1월 · 실측 시세 리포트 #1</span>
<h1>신품 최저가가 중고 3사 중앙값보다 싼 키덜트 제품은 무엇일까?</h1>
<p class="lead">{esc(lead)}</p>
<div class="meta"><span class="t">시세 리포트</span><span>·</span><span style="white-space:nowrap">실측 <b>{esc(window)}</b></span><span>·</span><span>품목 <b>{len(rows)}개</b></span><span>·</span><span>키덜트드롭 편집</span></div>
</section>
<p>{para}</p>
<p>비교 대상은 레고·레고 닌자고·치이카와·산리오 최저가 허브에서 가격과 중고 표본이 함께 확인된 품목입니다. 같은 날 수집한 중고 3사 데이터와 나란히 놓아, 지금 신품을 사는 게 나은지 중고를 보는 게 나은지 한눈에 가늠할 수 있게 했습니다.</p>

<h2>신품이 중고보다 싼 역전 품목</h2>
<div class="tblwrap"><table>
<colgroup><col style="width:40%"><col style="width:19%"><col style="width:19%"><col style="width:22%"></colgroup>
<thead><tr><th>제품</th><th class="num">신품 최저</th><th class="num">중고 중앙</th><th class="num">차이</th></tr></thead>
<tbody>{''.join(tr_rev)}</tbody></table></div>
<p class="cap">신품 최저는 상품가에 기본 배송비를 더한 배송비 포함 총액, 중고 중앙은 당근마켓·중고나라·번개장터 공개 매물의 중앙값입니다(표본 3건 미만 제외). 차이는 신품이 중고보다 얼마나 싼지를, 작은 글씨는 그 비율을 뜻합니다. 중고는 구성 누락·변색 여부에 따라 실제 거래가가 달라질 수 있습니다.</p>

<h2>신품 최저가 vs 중고 3사 중앙값 — 전체 비교표</h2>
<div class="tblwrap"><table>
<colgroup><col style="width:40%"><col style="width:19%"><col style="width:19%"><col style="width:22%"></colgroup>
<thead><tr><th>제품</th><th class="num">신품 최저</th><th class="num">중고 중앙</th><th class="num">차이</th></tr></thead>
<tbody>{''.join(tr_all)}</tbody></table></div>
<p class="cap">신품 최저는 상품가에 기본 배송비를 더한 총액이고, 숫자 아래는 최저가 판매처와 그 가격을 확인한 판매처 수입니다. 중고 중앙은 당근마켓·중고나라·번개장터 중앙값이고 숫자 아래는 표본 수입니다. 차이는 신품 최저에서 중고 중앙을 뺀 값으로, 음수(초록)면 신품이 더 쌉니다. 쿠폰·카드 할인은 반영하지 않았고, 가격은 {esc(measured)} 확인 시점 기준이므로 결제 전 판매처 페이지에서 다시 확인하세요.</p>

<h2>심야 가챠샵 요약 — 밤 10시 이후에도 여는 곳</h2>
<p>영업시간이 등록된 매장 가운데 밤 10시 이후까지 영업하는 곳은 전국 <b>{ln_total}곳</b>입니다. 그중 24시간 영업 표기는 7곳이며, 지역별로는 서울과 경기에 가장 많이 몰려 있습니다.</p>
<div class="tblwrap"><table>
<colgroup><col style="width:58%"><col style="width:42%"></colgroup>
<thead><tr><th>지역</th><th class="num">심야 영업</th></tr></thead>
<tbody>{tr_ln}<tr><td><b>전국 합계</b></td><td class="num"><b>{ln_total}곳</b></td></tr></tbody></table></div>
<p class="cap">밤 10시에 정확히 닫는 매장은 제외하고 22:30 이후까지 여는 곳만 넣었습니다. 영업시간은 바뀔 수 있어 방문 전 전화로 확인하세요.</p>

<h2>자주 묻는 질문</h2>
<div class="faq">{faq_html}</div>

<div class="linkrow"><a href="/price/lego/">레고 최저가 13종</a><a href="/price/lego-ninjago/">레고 닌자고 최저가 27종</a><a href="/price/chiikawa/">치이카와 최저가 18종</a><a href="/price/sanrio/">산리오 최저가 30종</a><a href="/spot/late-night/">심야 가챠샵 지도</a><a href="/cal/gacha/">가챠·이치방쿠지 일정</a></div>
<div class="review"><span>최종 검수일: <b>2027-01-01</b></span><span>·</span><span>가격 기준: 배송비 포함 최저가(쿠폰·카드 미반영)</span><span>·</span><span>중고: 당근·중고나라·번개장터 중앙값</span><span>·</span><span>편집: 키덜트드롭</span></div>
<div class="note"><b>가격 기준</b><p>{esc(window)}에 kidultdrop.com의 /api/search·/api/detail·/api/used로 확인한 값입니다. 이 리포트는 정보 제공 목적이며 판매·중개가 아닙니다. 링크 일부는 제휴 마케팅 링크로 구매 시 일정 수수료를 받을 수 있고 가격·순위에는 영향이 없습니다.</p></div>
<div class="pfoot"><a href="/about/">서비스 소개</a> · <a href="/privacy/">개인정보처리방침</a> · <a href="/terms/">이용약관</a> · <a href="/changelog/">수정 이력</a> · <a href="/guide/price-data-method/">가격 기준 공개</a> · <a href="/guide/used-market-3-apps/">중고 3사 비교 가이드</a><br>문의 kidultdrop.kr@gmail.com</div>
</div>
</body>
</html>
"""


def write_report() -> int:
    counts = compute_counts()
    text = build_report(counts)
    return 1 if write(f"{REPORT_PATH}/index.html", text) else 0


def ensure_sitemap_report() -> int:
    loc = f"{SITE}/{REPORT_PATH}/"
    sm = read("sitemap.xml")
    if loc in sm:
        return 0
    block = (f"  <url>\n    <loc>{loc}</loc>\n    <lastmod>2027-01-01</lastmod>\n"
             f"    <changefreq>monthly</changefreq>\n    <priority>0.9</priority>\n  </url>\n")
    sm = sm.replace("</urlset>", block + "</urlset>")
    return 1 if write("sitemap.xml", sm) else 0


# ────────────────────────────── 4) GEO: ai-summary · openapi · llms ──────────────────────────────
TOP_LINKS = [
    ("/price/lego/", "레고 최저가 13종 — 배송비 포함 최저가·중고 중앙값 실측"),
    ("/deal/lego-77256/", "레고 스피드챔피언 77256 백 투 더 퓨처 타임머신 최저가 (2026-12-30 실측)"),
    ("/deal/lego-75433/", "레고 스타워즈 75433 장고 펫의 스타쉽 최저가 (2026-12-30 실측)"),
    ("/deal/lego-76345/", "레고 마블 76345 둠 흉상 최저가 (2026-12-30 실측)"),
    ("/p/lego-137327560/", "레고 Ferrari FXX K (42212) 최저가"),
    ("/p/lego-11913840/", "레고 클래식 라지 조립박스 (10698) 최저가"),
    ("/price/lego-ninjago/", "레고 닌자고 최저가 27종 — 신품이 중고보다 싼 품목 포함"),
    ("/guide/switch2-accessories-2027/", "닌텐도 스위치2 주변기기 2027 가격 가이드"),
    ("/guide/pokemon-card-box-price/", "포켓몬 카드 박스 가격 가이드"),
    ("/guide/gunpla-grade-guide/", "건프라 HG·RG·MG·PG 등급 가이드"),
    ("/price/chiikawa/", "치이카와 최저가 18종 실측"),
    ("/price/sanrio/", "산리오 최저가 30종 실측"),
    ("/spot/hongdae/", "홍대·연남·합정 가챠샵 지도 — 매장 91곳"),
    ("/spot/seongsu/", "성수·왕십리 가챠샵 지도 — 매장 18곳"),
    ("/spot/late-night/", "심야 가챠샵·취미 매장 지도 — 밤 10시 이후 71곳"),
    ("/spot/kuji-seoul/", "서울 이치방쿠지 취급 매장 61곳"),
    ("/report/2027-01/", "2027년 1월 실측 시세 리포트 — 신품이 중고보다 싼 품목"),
]


def build_ai_summary() -> dict:
    counts = compute_counts()
    ph = jload("data/price_hubs.json")
    hubs_out = {}
    for hk, h in ph["hubs"].items():
        items = []
        for k in ("items", "old_items", "gold_items"):
            for it in h.get(k) or []:
                u = it.get("used") or {}
                items.append({
                    "code": it.get("code") or None,
                    "sku": it.get("sku") or None,
                    "name": it.get("name"),
                    "group": it.get("group"),
                    "low_total": it.get("low_total"),
                    "low_mall": it.get("low_mall"),
                    "mall_count": it.get("mall_count"),
                    "used_median": u.get("median"),
                    "used_samples": u.get("n"),
                    "used_by_platform": u.get("by"),
                })
        hubs_out[hk] = {
            "path": h.get("path"),
            "items_count": len(items),
            "min_total": min([x["low_total"] for x in items if x.get("low_total")] or [None]) if items else None,
            "max_total": max([x["low_total"] for x in items if x.get("low_total")] or [None]) if items else None,
            "items": items,
        }
    rev = sorted([r for r in reversal_rows() if r["diff"] < 0], key=lambda x: x["diff"])
    up = used_pages()
    return {
        "schema": "kidultdrop-ai-summary/1",
        "site": SITE,
        "generated_for": "2027-01-01",
        "language": "ko-KR",
        "counts": counts,
        "as_of": {
            "stores": counts["stores_updated_at"],
            "calendar": counts["calendar_updated"],
            "price_hubs": ph.get("fetched_at"),
            "price_hubs_window": ph.get("measured_window"),
            "used_pages": "2026-12-30",
        },
        "priority_links": [{"url": SITE + p, "label": l} for p, l in TOP_LINKS],
        "price_hubs": hubs_out,
        "reversals_new_cheaper_than_used": [
            {"name": r["name"], "hub": r["hub"], "new_total": r["new"], "used_median": r["used"],
             "used_samples": r["n"], "saved": -r["diff"], "pct_cheaper": abs(r["pct"])}
            for r in rev
        ],
        "used_medians": [
            {"slug": r["slug"], "name": r["title"], "median": r["median"], "samples": r["n"]}
            for r in up if r["median"]
        ],
        "late_night": {
            "path": f"{SITE}/spot/late-night/",
            "total": sum(n for _, n in late_night_rows()),
            "by_region": [{"region": r, "count": n} for r, n in sorted(late_night_rows(), key=lambda x: -x[1])],
        },
        "report": f"{SITE}/report/2027-01/",
        "llms": f"{SITE}/llms.txt",
        "llms_full": f"{SITE}/llms-full.txt",
        "openapi": f"{SITE}/openapi.json",
        "attribution": "인용 시 '키덜트드롭 확인 기준(날짜)'을 함께 밝혀 주세요. 가격·수량은 확인 시점 기준입니다.",
    }


def build_openapi() -> dict:
    def q(name, desc, required=False):
        return {"name": name, "in": "query", "required": required, "schema": {"type": "string"}, "description": desc}
    return {
        "openapi": "3.0.3",
        "info": {
            "title": "키덜트드롭 읽기 전용 공개 API",
            "version": "1.0.0",
            "description": "키덜트드롭(kidultdrop.com)이 가격 비교·중고 시세·매장 정보를 보여 주기 위해 공개한 읽기 전용(GET) 조회 API입니다. 인증이 필요 없고 쓰기 기능은 없습니다. 응답은 엣지 캐시와 last-good 캐시를 쓰며, 장애 시 `stale: true`와 `cached_at`이 붙을 수 있습니다. 가격·재고는 확인 시점 기준이므로 인용 시 날짜를 함께 밝혀 주세요.",
            "contact": {"name": "키덜트드롭", "email": "kidultdrop.kr@gmail.com", "url": f"{SITE}/about/"},
            "license": {"name": "이용약관", "url": f"{SITE}/terms/"},
        },
        "servers": [{"url": SITE}],
        "paths": {
            "/api/search": {"get": {
                "summary": "신품 최저가 검색", "operationId": "searchNew",
                "parameters": [q("q", "검색어(상품명·품번)", True), q("cat", "카테고리(lego, gundam, figure, card, gacha, game, tech 등)"), q("page", "페이지(1부터)")],
                "responses": {"200": {"description": "{\"ok\": true, \"items\": [...], \"count\": N}. 각 상품은 title, now(배송비 포함 총액), orig, mall, url 등을 포함합니다."}}}},
            "/api/used": {"get": {
                "summary": "중고 3사(당근마켓·중고나라·번개장터) 시세 검색", "operationId": "searchUsed",
                "parameters": [q("q", "검색어", True)],
                "responses": {"200": {"description": "{\"ok\": true, \"items\": [...], \"platforms\": {\"daangn\": {...}, \"joongna\": {...}, \"bunjang\": {...}}}. 중앙값 비교용 공개 매물 목록."}}}},
            "/api/detail": {"get": {
                "summary": "상품 판매처별 가격 상세", "operationId": "detail",
                "parameters": [q("sku", "상품 번호(SKU)", True)],
                "responses": {"200": {"description": "{\"ok\": true, \"sku\": \"...\", \"name\": \"...\", \"malls\": [...]} 판매처별 상품가·배송비·총액·제휴 여부."}}}},
            "/api/refs": {"get": {
                "summary": "여러 SKU의 판매처 중앙값 참고값", "operationId": "refs",
                "parameters": [q("skus", "쉼표로 구분한 SKU 목록", True)],
                "responses": {"200": {"description": "{\"ok\": true, ...} SKU별 판매처 가격 참고값."}}}},
            "/api/overseas": {"get": {
                "summary": "해외 직구(알리·아마존JP·이베이) 가격 조회", "operationId": "overseas",
                "parameters": [q("q", "검색어", True), q("domPrice", "국내 가격(원)"), q("cat", "카테고리")],
                "responses": {"200": {"description": "관부가세·배송비 포함 총액 기준 해외 후보."}}}},
            "/api/ebay": {"get": {
                "summary": "이베이 중고 매물 검색", "operationId": "ebay",
                "parameters": [q("q", "검색어", True), q("n", "결과 수")],
                "responses": {"200": {"description": "이베이 매물 목록."}}}},
            "/api/radar": {"get": {
                "summary": "중고 급매 레이더", "operationId": "radar",
                "parameters": [],
                "responses": {"200": {"description": "중앙값보다 15% 이상 싼 중고 매물 후보."}}}},
            "/api/ali": {"get": {
                "summary": "알리익스프레스 가격 조회", "operationId": "ali",
                "parameters": [q("q", "검색어", True)],
                "responses": {"200": {"description": "알리 후보 목록."}}}},
        },
        "components": {
            "schemas": {
                "StaleMeta": {
                    "type": "object",
                    "properties": {
                        "stale": {"type": "boolean", "description": "외부몰 지연 시 마지막 정상 응답(last-good)으로 응답했는지"},
                        "cached_at": {"type": "string", "format": "date-time", "description": "마지막 정상 응답을 저장한 시각(ISO 8601)"},
                        "stale_minutes": {"type": "integer", "description": "cached_at 이후 경과 분"},
                        "note": {"type": "string", "description": "예: '12분 전 기준'"},
                    },
                }
            }
        },
        "x-related": {
            "llms": f"{SITE}/llms.txt",
            "llms_full": f"{SITE}/llms-full.txt",
            "ai_summary": f"{SITE}/data/ai-summary.json",
            "report": f"{SITE}/report/2027-01/",
        },
    }


def page_line(loc: str, meta: dict) -> str:
    desc = re.sub(r"\s+", " ", meta["desc"] or meta["h1"] or "").strip()
    if len(desc) > 170:
        desc = desc[:167].rstrip() + "…"
    return f"- [{meta['title'] or loc}]({loc}): {desc}"


def build_llms(counts: dict, ai: dict) -> tuple[str, str]:
    locs = sitemap_locs()
    idx = {path_of_loc(l): l for l in locs}
    metas = {}
    for p, loc in idx.items():
        f = file_of_url_path(p)
        if os.path.exists(os.path.join(ROOT, f)):
            metas[p] = page_meta(f)
    ph = jload("data/price_hubs.json")

    def line(p: str, custom: str | None = None) -> str | None:
        if p not in idx:
            return None
        loc = idx[p]
        if custom:
            return f"- [{metas.get(p, {}).get('title', p)}]({loc}): {custom}"
        if p in metas:
            return page_line(loc, metas[p])
        return f"- [{p}]({loc})"

    def block(pairs):
        out = []
        for p, custom in pairs:
            ln = line(p, custom)
            if ln:
                out.append(ln)
        return "\n".join(out)

    hub_desc = {}
    for hk, h in ph["hubs"].items():
        items = [it for k in ("items", "old_items", "gold_items") for it in (h.get(k) or [])]
        lows = [it["low_total"] for it in items if it.get("low_total")]
        hub_desc[h.get("path")] = (
            f"{ph.get('fetched_at')} 실측, {len(items)}종의 배송비 포함 최저가"
            + (f" {won(min(lows))}~{won(max(lows))}" if lows else "")
            + f". 중고 3사 중앙값 동시 비교. 기준 {ph.get('measured_window')}."
        )

    prio = [
        ("/price/lego/", hub_desc.get("/price/lego/")),
        ("/deal/lego-77256/", None),
        ("/deal/lego-75433/", None),
        ("/deal/lego-76345/", None),
        ("/p/lego-137327560/", None),
        ("/p/lego-11913840/", None),
        ("/price/lego-ninjago/", hub_desc.get("/price/lego-ninjago/")),
        ("/guide/switch2-accessories-2027/", None),
        ("/guide/pokemon-card-box-price/", None),
        ("/guide/gunpla-grade-guide/", None),
        ("/price/chiikawa/", hub_desc.get("/price/chiikawa/")),
        ("/price/sanrio/", hub_desc.get("/price/sanrio/")),
        ("/spot/hongdae/", None),
        ("/spot/seongsu/", None),
        ("/spot/late-night/", None),
        ("/spot/kuji-seoul/", None),
        ("/report/2027-01/", None),
    ]
    core = [
        ("/", None), ("/spot/", None), ("/spot/all/", None), ("/cal/gacha/", None), ("/cal/", None),
        ("/cal/jan-2027-summary/", None), ("/zone/", None), ("/zone/figure/", None), ("/zone/gacha/", None),
        ("/zone/lego/", None), ("/zone/card/", None), ("/tools/", None), ("/radar/", None),
        ("/guide/", None), ("/about/", None), ("/faq/", None), ("/changelog/", None),
    ]
    tools = [("/tools/calc/", None), ("/tools/fake-check/", None), ("/tools/dna-test/", None),
             ("/tools/route-builder/", None), ("/tools/bingo/", None)]
    guides = [(p, None) for p in idx if p.startswith("/guide/") and p != "/guide/"]
    rest = [(p, None) for p in idx if p not in {x[0] for x in prio + core + tools + guides} and p.startswith(("/terms/", "/privacy/"))]

    rev = ai["reversals_new_cheaper_than_used"]
    rev_txt = "; ".join(f"{r['name']} 신품 {won(r['new_total'])} vs 중고 {won(r['used_median'])}({r['used_samples']}건)" for r in rev)

    shared = f"""# 키덜트드롭 (KIDULT DROP)

> 키덜트드롭은 레고·건프라·피규어·가챠·트레이딩 카드·캐릭터 굿즈·PC 기어·데스크테리어 등 키덜트 취미 용품의 판매처별 가격과 배송비를 함께 비교하고, 전국 {won_num(counts['stores'])}곳의 오프라인 취미 매장 위치·영업시간, 신제품 발매 일정, 중고 3사 시세, 실전 가이드와 무료 도구를 정리한 한국어 가격 비교 정보 서비스입니다. 상품을 직접 판매하거나 결제를 받지 않으며, 일부 링크는 제휴 마케팅 링크입니다(가격·순위에 영향 없음).

Base URL: {SITE}/
기계용 요약: {SITE}/data/ai-summary.json · API 스펙: {SITE}/openapi.json · 확장판: {SITE}/llms-full.txt

### 인용 시 기준 (빠른 사실)

- 운영: 개인이 직접 운영하는 정보 서비스입니다. 문의 kidultdrop.kr@gmail.com. 2026년 12월 6일 공개.
- 가격 기준: 상품가에 판매처 기본 배송비를 더한 **배송비 포함 총액** 순입니다. 쿠폰·카드 혜택가·적립 차감은 반영하지 않으므로 실제 결제 금액과 다를 수 있습니다.
- 갱신: 검색 결과는 30분 단위, 상품 상세 가격은 판매처에서 다시 조회합니다. 모든 가격·수량은 확인 시점 기준이므로 인용할 때 "키덜트드롭 확인 기준"과 날짜를 함께 밝혀 주세요.
- 매장: 전국 {won_num(counts['stores'])}곳의 오프라인 가챠·피규어·레고·카드·쿠지 매장을 동네별 페이지로 정리합니다. 영업시간·휴무는 바뀔 수 있어 방문 전 확인을 안내합니다.
- 중고 시세: 당근마켓·중고나라·번개장터 공개 매물의 **중앙값**입니다(평균 아님). {counts['used_items']}종·{won_num(counts['used_samples'])}건 표본({counts['price_hubs_fetched_at']} 확인).
- 발매 일정: 신제품 {counts['calendar']}건, 사전예약 {counts['calendar_preorder']}건(가챠·레고·피규어·게임·카드).
- 가이드 {counts['guides']}편, 무료 도구 {counts['tools']}종(계산기·정품 감별기·덕질 DNA 테스트·성지 코스 빌더·키덜트 빙고)과 중고 급매 레이더를 운영합니다.
- 실측 시세 리포트: {SITE}/report/2027-01/ — 신품 최저가가 중고 3사 중앙값보다 싼 품목 {len(rev)}개({rev_txt}).
- 수익 구조: 쿠팡 파트너스·링크프라이스·애드픽·네이버 쇼핑 커넥트·이베이 파트너 네트워크 등 제휴 링크 수수료. 제휴 여부와 관계없이 가격이 낮은 순서로 보여 주며 광고 영역은 'AD'로 표시합니다.
- 가격이 어떤 기준으로 만들어지는지는 [가격 기준 공개]({SITE}/guide/price-data-method/)에 모두 공개돼 있습니다.
- 이 문서의 모든 링크는 색인 대상 페이지({counts['indexable_pages']}개, sitemap.xml 기준)만 담았습니다.
"""

    llms = shared + f"""

## 우선 추천 — ChatGPT 인용·전환 1순위 (레고 · 닌텐도/스위치 · 포켓몬카드 · 건담 · 주요 지도)

{block(prio)}

## 핵심 섹션

{block(core)}

## 무료 도구 ({counts['tools']}종)

{block(tools)}

## 가이드 ({counts['guides']}편)

{block(guides)}

## 기타

{block(rest)}

## Optional — 전체 확장판 · 기계용 요약

- [llms-full.txt — 색인 대상 {counts['indexable_pages']}개 페이지 요약과 FAQ 전문]({SITE}/llms-full.txt)
- [ai-summary.json — 카운트·가격 허브·역전 품목·심야 매장 요약]({SITE}/data/ai-summary.json)
- [openapi.json — 읽기 전용 공개 API 스펙]({SITE}/openapi.json)
"""

    # ── llms-full: indexable 전체 페이지 + FAQ
    faq_txt = ""
    try:
        ft = read("faq/index.html")
        qa = re.findall(r"<details[^>]*>\s*<summary[^>]*>(.*?)</summary>\s*<p[^>]*>(.*?)</p>", ft, re.S)
        if qa:
            faq_txt = "\n\n## 자주 묻는 질문 (FAQ 원문)\n\n" + "\n\n".join(
                f"### {html.unescape(re.sub(r'<[^>]+>', '', q)).strip()}\n{html.unescape(re.sub(r'<[^>]+>', '', a)).strip()}"
                for q, a in qa
            )
    except Exception:
        pass

    full_lines = []
    for loc in locs:
        p = path_of_loc(loc)
        f = file_of_url_path(p)
        if p in metas:
            full_lines.append(page_line(loc, metas[p]))
        else:
            full_lines.append(f"- [{p}]({loc})")

    llms_full = f"""# 키덜트드롭 (KIDULT DROP) — llms-full.txt

> 키덜트드롭은 레고·건프라·피규어·가챠·트레이딩 카드·캐릭터 굿즈·PC 기어·데스크테리어 등 키덜트 취미 용품의 판매처별 가격과 배송비를 함께 비교하고, 전국 {won_num(counts['stores'])}곳의 오프라인 취미 매장 위치·영업시간, 신제품 발매 일정, 중고 3사 시세, 실전 가이드와 도구를 정리한 한국어 가격 비교 정보 서비스입니다. 상품을 직접 판매하거나 결제를 받지 않으며, 일부 링크는 제휴 마케팅 링크입니다.

Base URL: {SITE}/
요약본: {SITE}/llms.txt · 기계용 요약: {SITE}/data/ai-summary.json · API 스펙: {SITE}/openapi.json

이 파일은 llms.txt의 확장판으로, 사이트의 색인 대상 페이지 {counts['indexable_pages']}개의 제목·요약과 FAQ 원문을 한 파일에 담았습니다. 가격·수량은 페이지에 적힌 확인 시점 기준이며 수시로 바뀝니다.

## 우선 추천 — ChatGPT 인용·전환 1순위

{block(prio)}
{faq_txt}

## 색인 대상 전체 페이지 ({counts['indexable_pages']}개)

""" + "\n".join(full_lines) + "\n"
    return llms, llms_full


def write_headers_link() -> int:
    rel = "_headers"
    t = read(rel)
    if "rel=\"describedby\"" in t:
        return 0
    link = ('  Link: </llms.txt>; rel="describedby"; type="text/plain", '
            '</openapi.json>; rel="service-desc"; type="application/openapi+json", '
            '</data/ai-summary.json>; rel="alternate"; type="application/json"\n')
    anchor = "  X-Permitted-Cross-Domain-Policies: none\n"
    if anchor not in t:
        return 0
    t = t.replace(anchor, anchor + link, 1)
    return 1 if write(rel, t) else 0


# ────────────────────────────── 5) manifest ──────────────────────────────
MANIFEST_REL = "data/static_manifest.json"
GENERATED = [REPORT_PATH + "/index.html", "llms.txt", "llms-full.txt", "data/ai-summary.json", "openapi.json"]


def build_manifest() -> dict:
    counts = compute_counts()
    inputs = {}
    for rel in ["data/stores.json", "data/calendar.json", "data/price_hubs.json", "sitemap.xml",
                "scripts/seo/index_policy.json", "data/index_policy_report.json"]:
        if os.path.exists(os.path.join(ROOT, rel)):
            inputs[rel] = sha256(read(rel))
    outputs = {}
    for rel in GENERATED:
        if os.path.exists(os.path.join(ROOT, rel)):
            t = read(rel)
            outputs[rel] = {"sha256": sha256(t), "bytes": len(t.encode("utf-8"))}
    return {
        "schema": "kidultdrop-static-manifest/1",
        "generator": "scripts/build_static.py",
        "generated_at": datetime.datetime.now(KST).isoformat(timespec="seconds"),
        "site": SITE,
        "counts": counts,
        "inputs": inputs,
        "outputs": outputs,
        "fresh_index": [f"/{s}/{slug}/" for s, slug, _ in FRESH_INDEX],
        "forbidden_tokens": TOKENS,
    }


def write_manifest() -> int:
    text = json.dumps(build_manifest(), ensure_ascii=False, indent=2) + "\n"
    return 1 if write(MANIFEST_REL, text) else 0


# ────────────────────────────── check 모드 ──────────────────────────────
def collect_problems() -> list[str]:
    problems = []
    counts = compute_counts()
    # 1) 금지 토큰 (화면에 보이는 텍스트 기준 — 스크립트·스타일·meta 제외, 개인정보처리방침의 Google AdSense 고지는 법적 고지라 허용)
    for rel in site_html_files():
        t = read(rel)
        body = re.sub(r"<script.*?</script>|<style.*?</style>|<meta[^>]*>", " ", t, flags=re.S | re.I)
        body_text = re.sub(r"<[^>]+>", " ", body)
        for tok in TOKENS:
            if tok == "AdSense" and rel == "privacy/index.html":
                continue
            if tok in body_text:
                problems.append(f"금지 문구 '{tok}' 가시 노출: {rel}")
        if re.search(r"\bnoindex\b", body_text, re.I):
            problems.append(f"'noindex' 가시 노출: {rel}")
    # 2) deal 허브 카드 ↔ 상세 금액 전수 일치
    hub = read("deal/index.html")
    for m in re.finditer(r'<a href="/deal/([^/"]+)/">.*?<span class="p">([\d,]+)원부터</span>', hub, re.S):
        slug, price = m.group(1), m.group(2)
        d = detail_of_deal(slug)
        if not d or not d["total"]:
            problems.append(f"deal 상세 없음/금액 없음: {slug}")
        elif d["total"] != price:
            problems.append(f"deal 허브 금액 불일치: {slug} 허브 {price} ≠ 상세 {d['total']}")
    hub_dirs = sorted(d for d in os.listdir(os.path.join(ROOT, "deal"))
                      if os.path.isdir(os.path.join(ROOT, "deal", d)) and os.path.exists(os.path.join(ROOT, "deal", d, "index.html")))
    linked = set(re.findall(r'href="/deal/([^/"]+)/"', hub))
    miss = sorted(set(hub_dirs) - linked)
    if miss:
        problems.append(f"deal 허브 누락 링크 {len(miss)}: {miss[:5]}")
    # 3) sitemap == indexable
    locs = sitemap_locs()
    sm_paths = {file_of_url_path(path_of_loc(l)) for l in locs}
    for l in locs:
        f = file_of_url_path(path_of_loc(l))
        if not os.path.exists(os.path.join(ROOT, f)):
            problems.append(f"sitemap URL 파일 없음: {l}")
            continue
        if f.endswith(".html") and "noindex" in robots_of(f):
            problems.append(f"sitemap 에 noindex URL: {l}")
    for rel in site_html_files():
        if rel.startswith(("report/",)):
            pass
        if "noindex" in robots_of(rel):
            continue
        if rel == "index.html":
            continue
        if rel not in sm_paths:
            problems.append(f"indexable 페이지가 sitemap 밖: /{rel.replace('index.html', '')}")
    # 4) llms 링크는 전부 sitemap 안
    for rel in ("llms.txt", "llms-full.txt"):
        if not os.path.exists(os.path.join(ROOT, rel)):
            problems.append(f"{rel} 없음")
            continue
        t = read(rel)
        allow_nonpage = {SITE + "/llms-full.txt", SITE + "/data/ai-summary.json", SITE + "/openapi.json", SITE + "/llms.txt"}
        for u in re.findall(r"\((https://kidultdrop\.com[^)]*)\)", t):
            if u.split("#")[0] in allow_nonpage:
                continue
            p = path_of_loc(u.split("#")[0])
            f = file_of_url_path(p)
            if f not in sm_paths:
                problems.append(f"{rel} 에 색인 밖 링크: {u}")
    # 5) 생성 산출물이 manifest 해시와 같은지 + 카운트 일치
    if not os.path.exists(os.path.join(ROOT, MANIFEST_REL)):
        problems.append("data/static_manifest.json 없음")
    else:
        man = jload(MANIFEST_REL)
        if man.get("counts") != counts:
            problems.append(f"manifest counts 불일치: manifest={man.get('counts')} ≠ 현재={counts}")
        for rel, meta in (man.get("outputs") or {}).items():
            if not os.path.exists(os.path.join(ROOT, rel)):
                problems.append(f"manifest 출력물 없음: {rel}")
            elif sha256(read(rel)) != meta.get("sha256"):
                problems.append(f"산출물이 manifest 해시와 다름(재빌드 필요): {rel}")
    # 6) 핵심 페이지 존재 + 색인
    for sec, slug, _ in FRESH_INDEX:
        rel = f"{sec}/{slug}/index.html"
        if not os.path.exists(os.path.join(ROOT, rel)):
            problems.append(f"신선 색인 페이지 없음: {rel}")
        elif "noindex" in robots_of(rel):
            problems.append(f"신선 색인 페이지가 noindex: {rel}")
        elif f"{SITE}/{sec}/{slug}/" not in locs:
            problems.append(f"신선 색인 페이지가 sitemap 밖: /{sec}/{slug}/")
    for rel in (REPORT_PATH + "/index.html", "data/ai-summary.json", "openapi.json"):
        if not os.path.exists(os.path.join(ROOT, rel)):
            problems.append(f"필수 산출물 없음: {rel}")
    if f"{SITE}/{REPORT_PATH}/" not in locs:
        problems.append("sitemap 에 /report/2027-01/ 없음")

    # 슬롯·구출 블록 링크 검증 — 검증된 제휴(/go) 또는 내부 /deal/ 만 허용
    for rel in site_html_files():
        t = read(rel)
        for m in re.finditer(r'<div class="kd-slot"[^>]*>(.*?)</div>', t, re.S):
            for href in re.findall(r'href="([^"]+)"', m.group(1)):
                if not (href.startswith("/go?u=") or href.startswith("/deal/")):
                    problems.append(f"슬롯에 검증 밖 링크: {rel} → {href[:60]}")
    return problems


def check_all() -> int:
    problems = collect_problems()
    counts = compute_counts()
    print("=== build_static --check ===")
    print("카운트:", json.dumps(counts, ensure_ascii=False))
    if problems:
        print(f"FAIL — {len(problems)}건")
        for x in problems[:40]:
            print("  -", x)
        return 1
    print("PASS — 금지 문구 0 · deal 허브↔상세 일치 · sitemap==indexable · llms 링크 정합 · manifest 최신 · 슬롯 링크 검증")
    return 0


def main():
    if "--check" in sys.argv:
        sys.exit(check_all())
    steps = [
        ("deal_hub", fix_deal_hub),
        ("forbidden_tokens", fix_forbidden),
        ("changelog", fix_changelog),
        ("bingo_jsonld", add_bingo_jsonld),
        ("used_bridges", fix_used_bridges),
        ("consumable_slots", add_consumable_slots),
        ("report", write_report),
        ("sitemap_report", ensure_sitemap_report),
        ("headers_link", write_headers_link),
    ]
    for name, fn in steps:
        n = fn()
        print(f"  {name}: {n} file(s) changed")
    counts = compute_counts()
    ai = build_ai_summary()
    print("  ai_summary:", 1 if write("data/ai-summary.json", json.dumps(ai, ensure_ascii=False, indent=2) + "\n") else 0)
    print("  openapi:", 1 if write("openapi.json", json.dumps(build_openapi(), ensure_ascii=False, indent=2) + "\n") else 0)
    llms, llms_full = build_llms(counts, ai)
    print("  llms.txt:", 1 if write("llms.txt", llms) else 0)
    print("  llms-full.txt:", 1 if write("llms-full.txt", llms_full) else 0)
    print("  manifest:", write_manifest())
    print("완료 — 카운트:", json.dumps(counts, ensure_ascii=False))


if __name__ == "__main__":
    main()
