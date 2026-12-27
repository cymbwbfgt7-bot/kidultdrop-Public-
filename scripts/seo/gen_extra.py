#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""SEO 4갈래 확장 — 중고 3사 시세(/used/), 신제품 캘린더(/cal/), 실전 꿀팁(/theme/).

gen_pages.py 가 만드는 화이트 카드 UI(page_shell·seo_style)를 그대로 쓰고,
데이터는 다음 실데이터만 읽습니다.
  · seo_preview/seo-used.json     라이브 /api/used 스냅샷(fetch_used.py)
  · seo_preview/seo-deals.json    라이브 /api/search·/api/detail 스냅샷(fetch_deals.py)
  · data/calendar.json            index.html 인라인 KD_CAL_DATA 추출본
  · data/stores.json              오프라인 매장 987곳

페이지 수가 많아 prepare()(데이터·푸터 준비)와 render()(파일 쓰기)를 나눕니다.
푸터에 새 섹션 링크가 들어가야 해서, 성지·최저가 페이지를 그리기 전에 prepare()를 먼저 부릅니다.
"""
import html
import json
import math
import os
import re
import statistics
import urllib.parse
from collections import Counter, defaultdict

import gen_pages as G
import seo_aff

ROOT = G.ROOT
OUT = G.OUT
SITE = G.SITE
e = G.e
won = G.won

PLATFORM = {"daangn": "당근마켓", "joongna": "중고나라", "bunjang": "번개장터"}
PIDX = {"daangn": 0, "bunjang": 1, "joongna": 2}
CAT_KO = G.CAT


# ────────────────────────── 공통 ──────────────────────────
def _write(rel, html_text):
    path = os.path.join(OUT, rel.strip("/"))
    if rel.endswith("/"):
        path = os.path.join(path, "index.html")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w", encoding="utf-8").write(html_text)


def _lead(txt, n=105):
    t = str(txt or "").strip()
    return t if len(t) <= n else t[:n].rstrip() + "…"


def _phonesafe(a):
    return re.sub(r"[^0-9+]", "", str(a or ""))


# ────────────────────────── 중고 3사 시세 ──────────────────────────
def load_used():
    p = os.path.join(OUT, "seo-used.json")
    if not os.path.exists(p):
        return []
    data = json.load(open(p, encoding="utf-8"))
    kws = []
    kp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "used_keywords.json")
    if os.path.exists(kp):
        kws = [x["slug"] for x in json.load(open(kp, encoding="utf-8"))]
    out = []
    for slug, v in (data.get("items") or {}).items():
        if kws and slug not in kws:
            continue
        if not v.get("ok") or not v.get("stats") or v.get("loose"):
            continue
        if v["stats"].get("n", 0) < 5:
            continue
        v["fetched_at"] = data.get("fetched_at", "")
        out.append(v)
    order = {g: i for i, g in enumerate(["레고", "건프라", "피규어", "카드", "캐릭터", "아트토이", "게임", "전자기기", "PC 기어"])}
    out.sort(key=lambda v: (order.get(v.get("group"), 9), -(v["stats"].get("median") or 0)))
    return out


def _platform_rows(u):
    """플랫폼별 중앙값 오름차순 — 1위는 검정 반전(.best)."""
    rows = []
    for p, st in (u.get("by_platform") or {}).items():
        if not st or not st.get("n"):
            continue
        rows.append((p, st))
    rows.sort(key=lambda x: (x[1]["median"], PIDX.get(x[0], 9)))
    out = []
    for i, (p, st) in enumerate(rows):
        items = [x for x in u.get("items", []) if x.get("platform") == p]
        items.sort(key=lambda x: x["price"])
        rep = items[0] if items else (u["items"][0] if u.get("items") else None)
        href = "/?used=" + urllib.parse.quote(rep["id"]) + "&kw=" + urllib.parse.quote(u["q"]) if rep else "/"
        best = " best" if i == 0 else ""
        tag = '<span class="best-tag">최저</span>' if i == 0 else ""
        out.append(
            f'<li><a class="mall{best}" href="{e(href)}">'
            f'<span class="rk">{i + 1}</span>'
            f'<span class="mm"><span class="mn">{e(PLATFORM.get(p, p))}{tag}</span>'
            f'<span class="ds">매물 {st["n"]}건 · 최저 {won(st["min"])}</span></span>'
            f'<span class="mp" data-total="{st["median"]}">{won(st["median"])}</span>'
            f'<span class="go">보기</span></a></li>')
    return "".join(out), rows


def _listing_rows(u, limit=6):
    items = sorted(u.get("items", []), key=lambda x: x["price"])[:limit]
    out = []
    for it in items:
        href = "/?used=" + urllib.parse.quote(it["id"]) + "&kw=" + urllib.parse.quote(u["q"])
        out.append(
            f'<li><a class="mall" href="{e(href)}">'
            f'<span class="mm"><span class="lt">{e(it["title"])}'
            f'<span class="pf">{e(PLATFORM.get(it["platform"], it["platform"]))}</span></span>'
            f'<span class="ds">{e(it.get("status") or "매물")}{" · " + e(it["region"]) if it.get("region") else ""}</span></span>'
            f'<span class="mp">{won(it["price"])}</span>'
            f'<span class="go">열기</span></a></li>')
    return "".join(out)


def used_page(u, all_used, deal_by_slug):
    st = u["stats"]
    n = st["n"]
    med = st["median"]
    lo = st["min"]
    hi = st["max"]
    label = u["label"]
    q = u["q"]
    url = f"/used/{u['slug']}/"
    platforms = [PLATFORM.get(p, p) for p in (u.get("by_platform") or {})]
    title = f"{label} 중고 시세 {won(med)} · 당근·중고나라·번개장터 | 키덜트드롭"
    desc = (f"{label} 중고 시세를 당근마켓·중고나라·번개장터 실제 매물 {n}건으로 정리했습니다. "
            f"중앙값 {won(med)}, 최저 호가 {won(lo)}. 플랫폼별 시세와 거래 팁, 실시간 매물 링크를 함께 볼 수 있습니다.")
    rows_html, rows = _platform_rows(u)
    plat_txt = " · ".join(f"{PLATFORM.get(p, p)} {s['n']}건" for p, s in rows) or "플랫폼별 표본 없음"

    deal = deal_by_slug.get(u["slug"])
    newbox = ""
    if deal:
        new_total = min(G.delivery_fee(m) + m["price"] for m in deal["malls"])
        gap = new_total - med
        if gap > 0:
            pct = round(gap / new_total * 100)
            verdict = (f"중고 중앙값이 신품 최저가보다 {won(gap)}({pct}%) 낮습니다. "
                       f"구성이 온전한 매물이면 중고가 유리하고, 박스·설명서가 없거나 벌크면 신품이 낫습니다.")
        else:
            verdict = (f"중고 중앙값이 신품 최저가보다 오히려 {won(-gap)} 비쌉니다. "
                       f"이 품목은 중고보다 신품 최저가를 먼저 확인하는 게 좋습니다.")
        newbox = f"""<div class="sec">
<div class="sh"><h2>신품 최저가와 비교</h2><span class="aside">배송비 포함</span></div>
<div class="stats">
<div class="s"><div class="k">신품 최저가</div><div class="v">{won(new_total)}</div></div>
<div class="s"><div class="k">중고 중앙값</div><div class="v">{won(med)}</div></div>
<div class="s"><div class="k">차이</div><div class="v">{won(abs(gap))}</div></div>
</div>
<p class="cap">{e(verdict)} 신품 가격은 <a href="/deal/{e(deal['slug'])}/">최저가 페이지</a>에서 판매처별로 볼 수 있습니다.</p>
</div>"""

    faq = [
        (f"{label} 중고 시세는 얼마인가요?",
         f"최근 확인된 매물 {n}건의 중앙값은 {won(med)}입니다. 가장 낮은 호가는 {won(lo)}, 가장 높은 호가는 {won(hi)}였습니다. "
         f"표본에는 벌크·부품·미개봉 매물이 섞여 있어 최저가 하나만 보고 판단하지 말고 중앙값과 구성을 함께 보세요."),
        ("당근마켓·중고나라·번개장터 중 어디가 싼가요?",
         (f"이번 표본에서는 {plat_txt} 순으로 매물이 잡혔습니다. "
          + (f"플랫폼별 중앙값이 가장 낮은 곳은 {PLATFORM.get(rows[0][0], rows[0][0])}({won(rows[0][1]['median'])})입니다. " if rows else "")
          + "다만 매물 수가 적은 플랫폼은 중앙값이 흔들리니, 같은 상태의 매물끼리 비교해야 정확합니다.")),
        ("중고로 사면 무엇을 확인해야 하나요?",
         "① 구성품 누락(미니피규어·설명서·박스) ② 변색·파손·접힘 ③ 정품 여부(브릭 각인, 정품 박스) ④ 직거래 가능 지역 ⑤ 안전결제 가능 여부입니다. "
         "사진에 없는 부분은 판매자에게 추가 사진을 요청하고, 택배 거래는 플랫폼 안전결제로 진행하세요."),
    ]
    faq_html = "".join(f'<details><summary>{e(k)}</summary><p class="a">{e(v)}</p></details>' for k, v in faq)

    others = [x for x in all_used if x["slug"] != u["slug"] and x.get("group") == u.get("group")][:4]
    others += [x for x in all_used if x not in others and x["slug"] != u["slug"]][:4]
    rel = "".join(
        f'<a href="/used/{e(x["slug"])}/">{e(x["label"])}<span>{won(x["stats"]["median"])} · 매물 {x["stats"]["n"]}건</span></a>'
        for x in others[:6])

    # 2026-12-09 GSC '판매자 목록' 심각한 문제(image 누락) 대응:
    # 중고 3사 매물은 파는 사람이 개인이고 사진도 수시로 내려가며, 반품·배송 조건을 우리가 보증할 수 없습니다.
    # 그래서 매물 1건을 Product+Offer(판매자 목록)로 표시하지 않고, 페이지 안 매물 목록은
    # 이름·링크만 가진 ItemList 로 적습니다. 없는 반품·배송 정책을 지어내지 않습니다.
    ld_item = {
        "@context": "https://schema.org", "@type": "ItemList",
        "name": f"{label} 중고 매물", "numberOfItems": len(u.get("items", [])),
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": it["title"],
             "url": SITE + "/?used=" + urllib.parse.quote(it["id"]) + "&kw=" + urllib.parse.quote(q)}
            for i, it in enumerate(sorted(u.get("items", []), key=lambda x: x["price"])[:10])
        ],
    }
    ld_faq = {"@context": "https://schema.org", "@type": "FAQPage",
              "mainEntity": [{"@type": "Question", "name": k,
                              "acceptedAnswer": {"@type": "Answer", "text": v}} for k, v in faq]}
    ld_crumb = G.breadcrumb_ld([("홈", "/"), ("중고 3사 시세", "/used/"), (label, url)])

    body = f"""{G.crumb([("홈", "/"), ("중고 3사 시세", "/used/"), (label, None)])}
<h1>{e(label)} 중고 시세</h1>
<p class="lead">{e(_lead(f"당근마켓·중고나라·번개장터에서 확인된 매물 {n}건. 중앙값 {won(med)}, 최저 호가 {won(lo)}입니다."))}</p>
<div class="stats">
<div class="s"><div class="k">모은 매물</div><div class="v">{n}<small>건</small></div></div>
<div class="s"><div class="k">중앙값</div><div class="v">{won(med)}</div></div>
<div class="s"><div class="k">최저 호가</div><div class="v">{won(lo)}</div></div>
</div>
<a class="btn" href="{e('/?used=' + urllib.parse.quote(u['items'][0]['id']) + '&kw=' + urllib.parse.quote(q))}">중고 3사 매물 바로 보기</a>
<p class="cap">{e(u.get('fetched_at', '')[:16].replace('T', ' '))} 확인 · 매물은 수시로 올라오고 내려갑니다.</p>

<div class="sec">
<div class="sh"><h2>플랫폼별 시세</h2><span class="aside">중앙값 낮은 순</span></div>
<ul class="malls">{rows_html}</ul>
</div>

<div class="sec">
<div class="sh"><h2>최근 올라온 매물</h2><span class="aside">낮은 가격순 {min(6, len(u.get('items', [])))}건</span></div>
<ul class="malls">{_listing_rows(u)}</ul>
<p class="cap">표본에는 벌크·부품·미개봉 매물이 섞여 있습니다. 같은 구성의 매물끼리 비교하고, 최저 호가가 지나치게 낮으면 구성 누락을 먼저 확인하세요.</p>
</div>
{newbox}
<div class="sec">
<div class="sh"><h2>{e(label)} 중고 거래 체크리스트</h2></div>
<ul class="tips">
<li><b>구성</b> — 미니피규어·설명서·박스 유무가 가격을 크게 가릅니다. 벌크·부품 매물은 같은 검색어에 섞여 나옵니다.</li>
<li><b>상태</b> — 변색·접힘·파손 사진을 요청하세요. 조립 완료품은 분해·세척 상태를 확인해야 합니다.</li>
<li><b>정품</b> — 호환·자체제작·중국산 문구가 있으면 정품 시세와 비교하면 안 됩니다.</li>
<li><b>거래 방식</b> — 택배는 플랫폼 안전결제, 직거래는 공공장소에서. 계좌이체 선입금 요구는 피하세요.</li>
<li><b>가격 판단</b> — 최저가 1건이 아니라 중앙값을 기준으로 보세요. 이 페이지는 {n}건의 중앙값을 적었습니다.</li>
</ul>
</div>

<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
<div class="faq">{faq_html}</div>
</div>

<div class="sec">
<div class="sh"><h2>다른 중고 시세</h2><span class="aside"><a href="/used/">전체 보기</a></span></div>
<div class="grid">{rel}</div>
</div>

<div class="sec">
<div class="sh"><h2>신품 최저가·오프라인 매장</h2></div>
<div class="grid">
<a href="/deal/">인기제품 최저가<span>판매처별 배송비 포함 가격</span></a>
<a href="/spot/">동네별 성지<span>가챠·피규어 매장 지도</span></a>
</div>
</div>
"""
    return G.page_shell(title, desc, SITE + url, body, jsonld=[ld_crumb, ld_item, ld_faq], tab="used",
                        cta_href="/used/", cta_label="중고 시세")


def used_hub(items):
    url = "/used/"
    n_items = sum(v["stats"]["n"] for v in items)
    title = "중고 3사 시세 — 당근마켓·중고나라·번개장터 가격 비교 | 키덜트드롭"
    desc = (f"레고·건프라·피규어·카드·캐릭터 굿즈 {len(items)}종의 중고 시세를 당근마켓·중고나라·번개장터 "
            f"실제 매물 {n_items:,}건으로 정리했습니다. 중앙값과 최저 호가, 플랫폼별 차이를 한눈에 봅니다.")
    by_group = defaultdict(list)
    for v in items:
        by_group[v.get("group") or "기타"].append(v)
    blocks = []
    for g in ["레고", "건프라", "피규어", "카드", "캐릭터", "아트토이", "게임", "전자기기", "PC 기어"]:
        if g not in by_group:
            continue
        rows = "".join(
            f'<a href="/used/{e(v["slug"])}/">{e(v["label"])}'
            f'<span>중앙값 {won(v["stats"]["median"])} · 매물 {v["stats"]["n"]}건</span></a>'
            for v in by_group[g])
        blocks.append(f'<div class="sec"><div class="sh"><h2>{e(g)}</h2><span class="aside">{len(by_group[g])}종</span></div><div class="grid">{rows}</div></div>')
    faq = [
        ("중고 시세는 어떻게 계산하나요?",
         f"당근마켓·중고나라·번개장터 검색 결과에서 가격이 있는 매물을 모아 중앙값을 냅니다. 이번 스냅샷은 {len(items)}종, {n_items:,}건입니다. "
         "평균이 아니라 중앙값을 쓰는 이유는 1원대 미끼 가격과 미개봉 프리미엄이 평균을 크게 흔들기 때문입니다."),
        ("표본에 다른 상품이 섞이지 않나요?",
         "검색어에 모델명이 있으면 그 번호가 제목에 있는 매물만 남기고, 시리즈 검색은 시리즈명이 들어간 매물을 씁니다. "
         "그래도 벌크·부품·미개봉이 섞이므로 페이지마다 표본 수와 최저·중앙값을 함께 적었습니다."),
        ("실시간 매물은 어디서 보나요?",
         "각 품목 페이지의 매물 링크를 누르면 키덜트드롭 중고 탭에서 그 매물이 바로 열립니다. 매물은 수시로 내려가므로 링크가 비어 있으면 중고 탭에서 검색어로 다시 찾으세요."),
    ]
    faq_html = "".join(f'<details><summary>{e(k)}</summary><p class="a">{e(v)}</p></details>' for k, v in faq)
    body = f"""{G.crumb([("홈", "/"), ("중고 3사 시세", None)])}
<h1>중고 3사 시세 비교</h1>
<p class="lead">{e(_lead(f"당근마켓·중고나라·번개장터에서 모은 매물 {n_items:,}건으로 {len(items)}종의 중고 시세를 정리했습니다."))}</p>
<div class="stats">
<div class="s"><div class="k">비교 품목</div><div class="v">{len(items)}<small>종</small></div></div>
<div class="s"><div class="k">모은 매물</div><div class="v">{n_items:,}<small>건</small></div></div>
<div class="s"><div class="k">가격 기준</div><div class="v" style="font-size:13px">중앙값</div></div>
</div>
<a class="btn" href="/?beta=map&amp;tab=map">근처 매장·직거래 지도 열기</a>

<div class="sec">
<div class="sh"><h2>중고 3사, 이렇게 다릅니다</h2></div>
<div class="prose">
<p>당근마켓은 동네 직거래라 상태를 직접 보고 살 수 있지만, 같은 물건이라도 지역마다 호가가 다릅니다. 중고나라는 전국 택배 거래가 많아 매물 수가 많고, 번개장터는 결제·배송 보호가 붙은 대신 판매자 수수료가 가격에 반영됩니다.</p>
<p>그래서 한 곳의 최저가만 보면 판단을 틀리기 쉽습니다. 이 페이지는 세 곳을 같은 검색어로 모아 중앙값을 비교하고, 표본 수가 적은 품목은 아예 빼서 얇은 페이지를 만들지 않았습니다.</p>
</div>
</div>
{''.join(blocks)}
<div class="sec">
<div class="sh"><h2>중고 살 때 공통 체크리스트</h2></div>
<ul class="tips">
<li><b>구성</b> — 박스·설명서·미니피규어 유무. 벌크·부품 매물은 같은 검색어에 섞입니다.</li>
<li><b>정품</b> — ‘호환·자체제작·중국산’ 문구가 있으면 정품 시세와 비교하면 안 됩니다.</li>
<li><b>거래</b> — 택배는 안전결제, 직거래는 공공장소. 선입금 요구는 피하세요.</li>
</ul>
<p class="cap">시세는 확인 시점 검색 결과의 중앙값입니다. 매물은 수시로 올라오고 내려가므로 결제 전에 다시 확인하세요.</p>
</div>
<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
<div class="faq">{faq_html}</div>
</div>
"""
    ld = [G.breadcrumb_ld([("홈", "/"), ("중고 3사 시세", "/used/")]),
          {"@context": "https://schema.org", "@type": "CollectionPage", "name": title, "url": SITE + url, "description": desc},
          {"@context": "https://schema.org", "@type": "FAQPage",
           "mainEntity": [{"@type": "Question", "name": k, "acceptedAnswer": {"@type": "Answer", "text": v}} for k, v in faq]}]
    return G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab="used", cta_href="/used/", cta_label="중고 시세")


# ────────────────────────── 신제품 캘린더 ──────────────────────────
GUNDAM_RE = re.compile(r"건담|프라모델|^MG |^HG |^RG |^PG |^SD |^EG |^30MM", re.I)
KUJI_RE = re.compile(r"쿠지|이치방|이치반")


def cal_raw():
    d = json.load(open(os.path.join(ROOT, "data/calendar.json"), encoding="utf-8"))
    return d["cal"], d.get("pre") or []


SERIES = [
    ("lego", "레고", lambda it: it.get("cat") == "lego",
     "레고 신제품 발매일과 정가를 모았습니다. 1월 1일처럼 같은 날 몰려 나오는 세트는 품목이 많아 표로만 봐도 하루가 걸립니다."),
    ("gundam", "건프라·프라모델", lambda it: fn_gundam(it),
     "MG·HG·RG·PG 등급별 건프라 발매 일정입니다. 일본 발매일과 국내 입고일은 다르므로 등급과 가격을 함께 보세요."),
    ("gacha", "가챠", lambda it: it.get("cat") == "gacha",
     "가샤폰 신작 일정입니다. 일본 1회 가격(¥)과 국내 입고 시점이 다르니, 국내 가챠샵 재고는 매장 페이지에서 확인하세요."),
    ("kuji", "이치방쿠지", lambda it: bool(KUJI_RE.search(str(it.get("title") or ""))),
     "이치방쿠지·에니마이쿠지 라인업입니다. 오픈일과 라스트원상 구성이 매장마다 달라, 발매일과 함께 매장 공지를 보는 게 정확합니다."),
    ("figure", "피규어·아트토이", lambda it: it.get("cat") == "figure" and not fn_gundam(it),
     "스케일 피규어·타마시이네이션즈·넨도로이드 등 발매 일정입니다. 일본 정가와 국내 예상가가 크게 벌어지는 품목이 많습니다."),
    ("card", "트레이딩 카드", lambda it: it.get("cat") == "card",
     "포켓몬·원피스 등 카드 세트 발매일입니다. 한국판과 일본판 일정이 다르고, 발매일 당일 품절되는 세트가 많습니다."),
    ("game", "게임", lambda it: it.get("cat") == "game",
     "스위치 2 등 게임 타이틀 발매 일정입니다. 한국닌텐도 발매 확정과 해외 발매만 있는 타이틀을 구분해 적었습니다."),
]


def fn_gundam(it):
    if it.get("cat") != "figure":
        return False
    t = str(it.get("title") or "")
    return bool(GUNDAM_RE.search(t))


def _cal_key(it):
    return str(it.get("search") or it.get("title") or "").strip()


def _cal_href(it):
    return "/?cal=" + urllib.parse.quote(_cal_key(it))


def _date_label(d):
    d = str(d or "")
    if re.match(r"^\d{4}-\d{2}-\d{2}$", d):
        return f"{int(d[5:7])}/{int(d[8:10])}"
    if re.match(r"^\d{4}-\d{2}$", d):
        return f"{int(d[5:7])}월"
    return d


def _cal_rows(items, limit=None):
    out = []
    for it in items[:limit] if limit else items:
        note = str(it.get("note") or "")
        where = str(it.get("where") or "")
        meta = " · ".join([x for x in (note, where) if x])
        out.append(f'<li class="cal"><div class="cd">{e(_date_label(it.get("d")))}</div>'
                   f'<div class="cb"><div class="ct">{e(it.get("title"))}</div>'
                   f'<div class="cm">{e(meta)}</div></div>'
                   f'<a class="cg" href="{e(_cal_href(it))}">일정</a></li>')
    return "".join(out)


def _cal_featured(items, n=12):
    pics = [x for x in items if x.get("img")][:n]
    if not pics:
        return ""
    cards = "".join(
        f'<a href="{e(_cal_href(x))}">{G.thumb_html(x.get("img"), x.get("title"), 200)}'
        f'<span class="n">{e(str(x.get("title"))[:52])}</span>'
        f'<span class="d">{e(_date_label(x.get("d")))} · {e(CAT_KO.get(x.get("cat"), x.get("cat")))}</span></a>'
        for x in pics)
    return f'<div class="sec"><div class="sh"><h2>먼저 볼 신제품</h2><span class="aside">사진 {len(pics)}종</span></div><div class="tgrid">{cards}</div></div>'


def _month_key(it):
    return str(it.get("d") or "")[:7]


def cal_index(cal):
    months = defaultdict(list)
    for it in cal:
        k = _month_key(it)
        if re.match(r"^\d{4}-\d{2}$", k):
            months[k].append(it)
    series = []
    for slug, label, test, desc in SERIES:
        ss = [it for it in cal if test(it)]
        if len(ss) >= 5:
            series.append({"slug": slug, "label": label, "desc": desc, "items": ss})
    return months, series


def cal_month_page(ym, items, months):
    total = len(items)
    cnt = Counter(it.get("cat") for it in items)
    y, m = ym.split("-")
    title = f"{y}년 {int(m)}월 키덜트 신제품 발매 일정 {total}건 | 키덜트드롭"
    lead = (f"{y}년 {int(m)}월에 확인된 신제품·발매 일정은 {total}건입니다. "
            f"레고 {cnt.get('lego', 0)}건, 가챠 {cnt.get('gacha', 0)}건, 피규어 {cnt.get('figure', 0)}건 순입니다.")
    desc = (f"{y}년 {int(m)}월 레고·가챠·건프라·피규어·카드 신제품 발매 일정 {total}건을 날짜별로 정리했습니다. "
            f"일본 정가와 국내 발매 여부를 함께 적었고, 각 일정은 키덜트드롭 캘린더로 바로 연결됩니다.")
    url = f"/cal/{ym}/"
    by_date = defaultdict(list)
    for it in items:
        by_date[str(it.get("d"))].append(it)
    sections = []
    for d in sorted(by_date):
        rows = _cal_rows(by_date[d])
        sections.append(f'<h3>{e(_date_label(d))} <span class="aside" style="font-weight:600">{len(by_date[d])}건</span></h3>'
                        f'<ul class="callist">{rows}</ul>')
    faq = [
        (f"{y}년 {int(m)}월에 신제품이 몇 건인가요?",
         f"{total}건입니다. 레고 {cnt.get('lego', 0)}건, 가챠 {cnt.get('gacha', 0)}건, 피규어 {cnt.get('figure', 0)}건, "
         f"게임 {cnt.get('game', 0)}건, 카드 {cnt.get('card', 0)}건입니다."),
        ("한국에서도 같은 날 살 수 있나요?",
         "아닙니다. 일본 발매일과 국내 정식 발매일은 다릅니다. 표의 ‘한국 정가’는 국내 발매가 확정된 품목이고, "
         "‘일본 정가’는 일본 발매일만 잡힌 품목입니다. 국내 입고는 발매 후 수주일 걸리는 경우가 많습니다."),
        ("가격 표시는 어떤 기준인가요?",
         "‘한국 정가’는 국내 정식 가격, ‘일본 정가(¥)’는 일본 판매 가격입니다. 환율과 배송비·관부가세가 붙으면 국내 가격과 달라지므로, "
         "직구 전에는 관부가세 가이드를 함께 보세요."),
    ]
    faq_html = "".join(f'<details><summary>{e(k)}</summary><p class="a">{e(v)}</p></details>' for k, v in faq)
    other = [f'<a href="/cal/{x}/">{yyyy}년 {int(mm)}월<span>{len(months[x])}건</span></a>'
             for x in sorted(months) if x != ym for yyyy, mm in [x.split("-")]][:6]
    series_links = "".join(f'<a href="/cal/{s["slug"]}/">{e(s["label"])}<span>{len(s["items"])}건</span></a>' for s in cal_index__.get("series", [])[:7])
    body = f"""{G.crumb([("홈", "/"), ("발매 캘린더", "/cal/"), (f"{y}년 {int(m)}월", None)])}
<h1>{y}년 {int(m)}월 신제품 발매 일정</h1>
<p class="lead">{e(_lead(lead))}</p>
<div class="stats">
<div class="s"><div class="k">발매 일정</div><div class="v">{total}<small>건</small></div></div>
<div class="s"><div class="k">레고</div><div class="v">{cnt.get('lego', 0)}<small>건</small></div></div>
<div class="s"><div class="k">가챠·피규어</div><div class="v">{cnt.get('gacha', 0) + cnt.get('figure', 0)}<small>건</small></div></div>
</div>
<a class="btn" href="/?beta=map&amp;tab=map">근처 매장 지도 열기</a>
<p class="cap">일정은 공식 발표·판매처 공개 정보를 {G.TODAY.strftime('%Y년 %m월 %d일')} 기준으로 정리했습니다. 발매일·가격은 바뀔 수 있습니다.</p>
{_cal_featured(items)}
<div class="sec">
<div class="sh"><h2>날짜별 전체 일정</h2><span class="aside">{len(by_date)}일</span></div>
{''.join(sections)}
</div>
<div class="sec">
<div class="sh"><h2>시리즈별 일정</h2></div>
<div class="grid">{series_links}</div>
</div>
<div class="sec">
<div class="sh"><h2>다른 달 일정</h2><span class="aside"><a href="/cal/">전체 보기</a></span></div>
<div class="grid">{''.join(other)}</div>
</div>
<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
<div class="faq">{faq_html}</div>
</div>
"""
    ld = [G.breadcrumb_ld([("홈", "/"), ("발매 캘린더", "/cal/"), (f"{y}년 {int(m)}월", url)]),
          {"@context": "https://schema.org", "@type": "ItemList", "name": f"{y}년 {int(m)}월 신제품 발매 일정",
           "numberOfItems": total,
           "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": it.get("title")}
                               for i, it in enumerate(items[:60])]},
          {"@context": "https://schema.org", "@type": "FAQPage",
           "mainEntity": [{"@type": "Question", "name": k, "acceptedAnswer": {"@type": "Answer", "text": v}} for k, v in faq]}]
    return G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab="cal", cta_href="/cal/", cta_label="발매 캘린더")


def cal_series_page(s, months):
    items = sorted(s["items"], key=lambda x: str(x.get("d")))
    total = len(items)
    cnt = Counter(it.get("cat") for it in items)
    label = s["label"]
    mlist = sorted({str(it.get("d"))[:7] for it in items if re.match(r"^\d{4}-\d{2}", str(it.get("d")))})
    title = f"{label} 신제품 발매 일정 {total}건 총정리 | 키덜트드롭"
    desc = (f"{label} 신제품 발매 일정 {total}건을 날짜별로 정리했습니다. {mlist[0] if mlist else ''}부터 "
            f"{mlist[-1] if mlist else ''}까지, 정가와 국내 발매 여부, 키덜트드롭 캘린더 링크를 함께 볼 수 있습니다.")
    url = f"/cal/{s['slug']}/"
    by_date = defaultdict(list)
    for it in items:
        by_date[str(it.get("d"))].append(it)
    sections = "".join(
        f'<h3>{e(_date_label(d))} <span class="aside" style="font-weight:600">{len(by_date[d])}건</span></h3>'
        f'<ul class="callist">{_cal_rows(by_date[d])}</ul>' for d in sorted(by_date))
    faq = [
        (f"{label} 신제품이 몇 건인가요?",
         f"{total}건입니다. {mlist[0] if mlist else ''}부터 {mlist[-1] if mlist else ''}까지 일정이 잡혀 있습니다."),
        ("발매일 당일 매장에 가면 살 수 있나요?",
         "수량이 한정된 품목은 발매일 오전에 품절되는 경우가 많습니다. 특히 이치방쿠지·카드 세트·한정판은 매장 공지를 먼저 확인하고, "
         "발매일 이른 시간에 방문하는 편이 안전합니다."),
        ("정가보다 비싸게 사는 경우는 언제인가요?",
         "발매 직후 품절된 품목이 웃돈(프리미엄)이 붙습니다. 급하지 않다면 재입고·재판 일정을 기다리는 편이 낫고, "
         "급하면 오프라인 매장 재고를 먼저 확인하세요."),
    ]
    faq_html = "".join(f'<details><summary>{e(k)}</summary><p class="a">{e(v)}</p></details>' for k, v in faq)
    month_links = "".join(f'<a href="/cal/{x}/">{int(x[5:7])}월<span>{len(months[x])}건</span></a>' for x in sorted(months)[:7])
    body = f"""{G.crumb([("홈", "/"), ("발매 캘린더", "/cal/"), (label, None)])}
<h1>{e(label)} 신제품 발매 일정</h1>
<p class="lead">{e(_lead(s["desc"]))}</p>
<div class="stats">
<div class="s"><div class="k">발매 일정</div><div class="v">{total}<small>건</small></div></div>
<div class="s"><div class="k">첫 일정</div><div class="v" style="font-size:13px">{e(mlist[0] if mlist else '-')}</div></div>
<div class="s"><div class="k">마지막 일정</div><div class="v" style="font-size:13px">{e(mlist[-1] if mlist else '-')}</div></div>
</div>
<div class="prose"><p>이 목록은 공식 발표와 판매처 공개 정보를 날짜순으로 정리한 것입니다. 일본 발매일과 국내 정식 발매·입고일은 다르고, 같은 날 여러 품목이 몰리면 인기 품목부터 품절됩니다. 각 일정의 ‘일정’ 버튼을 누르면 키덜트드롭 캘린더에서 그 신제품을 바로 볼 수 있습니다.</p></div>
{_cal_featured(items, 8)}
<div class="sec">
<div class="sh"><h2>날짜별 전체 일정</h2><span class="aside">{len(by_date)}일</span></div>
{sections}
</div>
<div class="sec">
<div class="sh"><h2>월별로 보기</h2></div>
<div class="grid">{month_links}</div>
</div>
<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
<div class="faq">{faq_html}</div>
</div>
"""
    ld = [G.breadcrumb_ld([("홈", "/"), ("발매 캘린더", "/cal/"), (label, url)]),
          {"@context": "https://schema.org", "@type": "ItemList", "name": f"{label} 신제품 발매 일정",
           "numberOfItems": total,
           "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": it.get("title")}
                               for i, it in enumerate(items[:60])]},
          {"@context": "https://schema.org", "@type": "FAQPage",
           "mainEntity": [{"@type": "Question", "name": k, "acceptedAnswer": {"@type": "Answer", "text": v}} for k, v in faq]}]
    return G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab="cal", cta_href="/cal/", cta_label="발매 캘린더")


def cal_hub(months, series, pre):
    url = "/cal/"
    total = sum(len(v) for v in months.values())
    title = "신제품 발매 캘린더 — 레고·건프라·가챠·쿠지 일정 총정리 | 키덜트드롭"
    desc = (f"레고·건프라·가챠·이치방쿠지·피규어·카드 신제품 발매 일정 {total}건을 월별·시리즈별로 정리했습니다. "
            f"사전예약 {len(pre)}건과 정가 정보도 함께 볼 수 있습니다.")
    m_cards = "".join(
        f'<a href="/cal/{x}/">{int(x[:4])}년 {int(x[5:7])}월<span>{len(months[x])}건 발매</span></a>' for x in sorted(months))
    s_cards = "".join(f'<a href="/cal/{s["slug"]}/">{e(s["label"])}<span>{len(s["items"])}건</span></a>' for s in series)
    pre_rows = "".join(
        f'<li><a class="mall" href="{e(seo_aff.wrap(p.get("m") or "", p.get("u") or ""))}" target="_blank" rel="nofollow sponsored noopener">'
        f'<span class="rk"></span><span class="mm"><span class="lt">{e(p.get("t"))}</span>'
        f'<span class="ds">{e(p.get("m") or "")} · 사전예약·구매처</span></span>'
        f'<span class="mp">{won(p.get("p"))}</span><span class="go">보기</span></a></li>'
        for p in pre[:12] if p.get("t"))
    faq = [
        ("신제품 일정은 어디서 모았나요?",
         f"레고 공식몰·반다이·가샤폰 공식 사이트·한국닌텐도 등 공개 발표를 정리한 {total}건입니다. "
         "발매일과 가격은 바뀔 수 있으니 결제 전에 판매처 공지를 다시 확인하세요."),
        ("일본 발매일과 한국 발매일은 같은가요?",
         "다릅니다. 표에 ‘일본’으로 적힌 일정은 일본 발매일이고, 국내 정식 발매일은 따로 공지됩니다. "
         "국내 입고는 발매 후 수주일 걸리는 경우가 많습니다."),
        ("사전예약은 어디서 하나요?",
         "이 페이지의 사전예약 목록은 제휴 판매처의 실제 판매 링크입니다. 정가보다 비싼 웃돈 상품이 섞일 수 있으니, "
         "같은 상품의 국내 최저가를 함께 확인하세요."),
    ]
    faq_html = "".join(f'<details><summary>{e(k)}</summary><p class="a">{e(v)}</p></details>' for k, v in faq)
    body = f"""{G.crumb([("홈", "/"), ("발매 캘린더", None)])}
<h1>신제품 발매 캘린더</h1>
<p class="lead">{e(_lead(f"레고·건프라·가챠·쿠지·피규어·카드 신제품 {total}건의 발매 일정을 월별·시리즈별로 정리했습니다."))}</p>
<div class="stats">
<div class="s"><div class="k">발매 일정</div><div class="v">{total:,}<small>건</small></div></div>
<div class="s"><div class="k">월</div><div class="v">{len(months)}<small>개월</small></div></div>
<div class="s"><div class="k">시리즈</div><div class="v">{len(series)}<small>개</small></div></div>
</div>
<div class="sec">
<div class="sh"><h2>월별 일정</h2><span class="aside">{G.TODAY.strftime('%Y.%m.%d')} 기준</span></div>
<div class="grid">{m_cards}</div>
</div>
<div class="sec">
<div class="sh"><h2>시리즈별 일정</h2></div>
<div class="grid">{s_cards}</div>
</div>
<div class="sec">
<div class="sh"><h2>지금 예약·구매 가능한 신제품</h2><span class="aside">{len(pre)}건</span></div>
<ul class="malls">{pre_rows}</ul>
<p class="cap">제휴 판매처 링크입니다. 가격은 확인 시점 판매가이며, 웃돈이 붙은 상품은 국내 최저가와 비교해 보세요.</p>
</div>
<div class="sec">
<div class="sh"><h2>발매일을 놓치지 않으려면</h2></div>
<ul class="tips">
<li><b>한정판</b> — 발매일 오전 품절이 흔합니다. 매장 오픈 시간을 확인하세요.</li>
<li><b>이치방쿠지</b> — 오픈일과 라스트원상 구성이 매장마다 다릅니다. 재고는 매장 공지가 가장 빠릅니다.</li>
<li><b>레고</b> — 1월 1일처럼 같은 날 대량 발매되는 날은 인기 세트부터 품절됩니다.</li>
<li><b>카드</b> — 한국판과 일본판 일정이 다르고, 발매일 당일 카드샵 재고가 가장 많이 풀립니다.</li>
</ul>
</div>
<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
<div class="faq">{faq_html}</div>
</div>
"""
    ld = [G.breadcrumb_ld([("홈", "/"), ("발매 캘린더", "/cal/")]),
          {"@context": "https://schema.org", "@type": "CollectionPage", "name": title, "url": SITE + url, "description": desc},
          {"@context": "https://schema.org", "@type": "FAQPage",
           "mainEntity": [{"@type": "Question", "name": k, "acceptedAnswer": {"@type": "Answer", "text": v}} for k, v in faq]}]
    return G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab="cal", cta_href="/cal/", cta_label="발매 캘린더")


# ────────────────────────── 실전 꿀팁 테마 ──────────────────────────
THEMES = [
    {"slug": "kuji", "label": "이치방쿠지 매장 총정리", "d": "전국 64곳 · 홍대 23곳"},
    {"slug": "card-shops", "label": "포켓몬·원피스 카드 매장", "d": "전국 91곳 · TCG 전문점"},
    {"slug": "walking", "label": "홍대·강남·서면 도보 동선", "d": "좌표로 계산한 순서"},
    {"slug": "lego-shipping", "label": "배송비 포함 레고 최저가", "d": "상품가 vs 총액"},
    {"slug": "new-release", "label": "놓치면 플미 붙는 신제품", "d": "12·1월 일정"},
    {"slug": "gift", "label": "3만·5만 원 이하 선물", "d": "배송비 포함 기준"},
    {"slug": "fake", "label": "가짜·호환품 구별법", "d": "각인·문구 확인"},
    {"slug": "overseas", "label": "관부가세 포함 직구 비교", "d": "200·150달러 한도"},
]


def _zone_lookup(zones):
    return {z["zone"]: z for z in zones}


def theme_kuji(zones, stores):
    ss = [s for s in stores if "kuji" in G.cats_of(s)]
    total = len(ss)
    zc = Counter(s["zone"] for s in ss)
    regions = sorted({s["region"] for s in ss})
    url = "/theme/kuji/"
    title = f"이치방쿠지 파는 매장 {total}곳 총정리 — 지역·주소·영업시간 | 키덜트드롭"
    desc = (f"전국에서 이치방쿠지(이치반쿠지)를 취급하는 오프라인 매장 {total}곳을 지역별로 정리했습니다. "
            f"홍대·연남·합정 {zc.get('홍대·연남·합정', 0)}곳을 비롯해 주소·영업시간·지도 링크를 한 번에 봅니다.")
    zmap = _zone_lookup(zones)
    top_zones = [(z, n) for z, n in zc.most_common(12) if z in zmap]
    zone_cards = "".join(
        f'<a href="/spot/{e(zmap[z]["slug"])}/">{e(zmap[z]["title"])}<span>쿠지 {n}곳 · 매장 {len(zmap[z]["stores"])}곳</span></a>'
        for z, n in top_zones)
    by_region = defaultdict(list)
    for s in ss:
        by_region[s["region"]].append(s)
    blocks = []
    for r in G.REGION_ORDER:
        if r not in by_region:
            continue
        cards = "".join(G.shop_card(s) for s in sorted(by_region[r], key=lambda x: x["zone"]))
        blocks.append(f'<div class="sec"><div class="sh"><h2>{e(r)}</h2><span class="aside">{len(by_region[r])}곳</span></div>'
                      f'<ul class="shops">{cards}</ul></div>')
    faq = [
        ("이치방쿠지 매장이 전국에 몇 곳 있나요?",
         f"키덜트드롭 지도에 쿠지 취급으로 등록된 매장이 {total}곳입니다. 홍대·연남·합정이 {zc.get('홍대·연남·합정', 0)}곳으로 가장 많고, "
         f"{'·'.join(z for z, _ in top_zones[1:4])} 순입니다."),
        ("이치방쿠지는 1회 얼마인가요?",
         "라인업마다 다르지만 1회 700~1,500원대가 흔합니다. 일본 정가는 ¥700~¥1,200 수준이고, 국내 매장은 환율·운송료가 붙어 조금 더 비쌉니다. "
         "정확한 1회 가격은 매장에 문의하거나 매장 공지를 확인하세요."),
        ("라스트원상은 무엇인가요?",
         "쿠지의 마지막 한 장을 뽑은 사람에게 주는 상품입니다. 라인업마다 구성이 다르고, 마지막 한 장이 남았는지는 매장에 물어봐야 알 수 있습니다."),
    ]
    return _theme_shell("kuji", title, desc, url, body_extra=f"""
<div class="sec">
<div class="sh"><h2>쿠지 매장이 많은 동네</h2><span class="aside">{len(top_zones)}곳</span></div>
<div class="grid">{zone_cards}</div>
</div>
<div class="sec">
<div class="sh"><h2>이치방쿠지, 이렇게 돌립니다</h2></div>
<div class="prose">
<p>이치방쿠지는 한 라인업의 상품을 1회 뽑기로 나눠 파는 방식입니다. A상·B상 같은 등급이 정해져 있고, 마지막 한 장에는 라스트원상이 붙습니다. 같은 라인업이라도 매장마다 재고·가격·라스트원상 구성이 다릅니다.</p>
<p>인기 라인업은 오픈 당일 오전에 대부분 빠집니다. 홍대처럼 매장이 몰린 동네는 오픈 시간이 매장마다 달라, 11시 전후로 도는 게 효율적입니다. 반대로 지방 매장은 재고가 며칠 남는 경우도 있어 급하지 않다면 지역 매장을 먼저 확인하는 편이 낫습니다.</p>
</div>
</div>
{''.join(blocks)}
<div class="sec">
<div class="sh"><h2>쿠지 돌리기 전 체크</h2></div>
<ul class="tips">
<li><b>1회 가격</b> — 라인업·매장마다 다릅니다. 카드 결제 여부도 매장마다 다릅니다.</li>
<li><b>남은 수량</b> — 마지막 한 장이 남았는지, 라스트원상이 있는지 먼저 물어보세요.</li>
<li><b>재고</b> — 인기 라인업은 오픈 당일 품절됩니다. 매장 인스타그램·공지가 가장 빠릅니다.</li>
<li><b>중복</b> — 같은 등급이 여러 개 나올 수 있습니다. 교환·재판매 계획이 있으면 미리 정하세요.</li>
</ul>
</div>""", tab="theme", stats=[("쿠지 매장", f"{total}곳"), ("홍대", f"{zc.get('홍대·연남·합정', 0)}곳"), ("지역", f"{len(regions)}곳")],
                          faq=faq, crumbs=[("홈", "/"), ("실전 꿀팁", "/theme/"), ("이치방쿠지 매장", None)])


def theme_card(zones, stores):
    ss = [s for s in stores if "card" in G.cats_of(s)]
    total = len(ss)
    named = [s for s in ss if re.search(r"카드|TCG|트레이너|포켓몬|원피스|유희왕", s["name"], re.I)]
    zc = Counter(s["zone"] for s in ss)
    zmap = _zone_lookup(zones)
    top_zones = [(z, n) for z, n in zc.most_common(12) if z in zmap]
    zone_cards = "".join(
        f'<a href="/spot/{e(zmap[z]["slug"])}/">{e(zmap[z]["title"])}<span>카드 {n}곳</span></a>' for z, n in top_zones)
    by_region = defaultdict(list)
    for s in ss:
        by_region[s["region"]].append(s)
    blocks = []
    for r in G.REGION_ORDER:
        if r not in by_region:
            continue
        cards = "".join(G.shop_card(s) for s in sorted(by_region[r], key=lambda x: x["zone"]))
        blocks.append(f'<div class="sec"><div class="sh"><h2>{e(r)}</h2><span class="aside">{len(by_region[r])}곳</span></div>'
                      f'<ul class="shops">{cards}</ul></div>')
    faq = [
        ("포켓몬·원피스 카드 파는 매장이 몇 곳인가요?",
         f"지도에 카드 취급으로 등록된 매장이 {total}곳입니다. 그중 이름에 카드·TCG·포켓몬 등이 들어간 카드 전문점이 {len(named)}곳이고, "
         "완구점·문구점이 카드도 같이 취급하는 경우가 나머지입니다."),
        ("카드 싱글 시세는 어디서 보나요?",
         "매장마다 하루 단위로 바뀝니다. 고가 카드는 두 곳 이상 가격을 비교하고, 매장 게시판·온라인 최저가를 함께 보세요. "
         "키덜트드롭 중고 탭에서 포켓몬·원피스 카드 매물 시세도 확인할 수 있습니다."),
        ("발매일 당일 가면 살 수 있나요?",
         "한국판 카드 세트는 발매일 당일 카드샵에 물량이 풀립니다. 인기 세트는 오픈 직후 품절되므로 발매일 아침에 방문하는 편이 좋습니다. "
         "발매 일정은 발매 캘린더에서 확인하세요."),
    ]
    return _theme_shell("card-shops", f"포켓몬·원피스 카드 매장 {total}곳 총정리 — 지역별 주소·영업시간 | 키덜트드롭",
                        f"전국에서 포켓몬 카드·원피스 카드·유희왕 등 트레이딩 카드를 취급하는 오프라인 매장 {total}곳을 지역별로 정리했습니다. 카드 전문점과 완구점을 구분해 주소·영업시간을 볼 수 있습니다.",
                        "/theme/card-shops/", body_extra=f"""
<div class="sec">
<div class="sh"><h2>카드 매장이 많은 동네</h2><span class="aside">{len(top_zones)}곳</span></div>
<div class="grid">{zone_cards}</div>
</div>
<div class="sec">
<div class="sh"><h2>카드 살 때 알아둘 것</h2></div>
<div class="prose">
<p>포켓몬·원피스·유희왕은 같은 세트라도 한국판과 일본판 가격이 다르고, 발매일도 다릅니다. 국내 카드샵은 대부분 한국판을 들이고, 일본판은 별도로 들어오는 경우가 많습니다.</p>
<p>싱글 카드(개별 카드) 시세는 매장 게시판·온라인 최저가를 함께 봐야 합니다. 같은 카드라도 상태(등급)에 따라 가격이 크게 갈리므로, 고가 카드는 앞뒤 사진과 상태 등급을 확인하세요.</p>
</div>
</div>
{''.join(blocks)}
<div class="sec">
<div class="sh"><h2>카드샵 이용 팁</h2></div>
<ul class="tips">
<li><b>발매일</b> — 한국판 세트는 발매일 당일 물량이 풀립니다. 오픈 시간을 확인하세요.</li>
<li><b>대회</b> — 저녁·주말은 대회로 붐빕니다. 매장 대회 일정을 먼저 보세요.</li>
<li><b>보호 용품</b> — 슬리브·탑로더·바인더는 매장에서 함께 사는 편이 싸고 규격도 맞습니다.</li>
<li><b>중고 카드</b> — 재판·프록시 여부를 확인하세요. 지나치게 싼 고가 카드는 상태를 의심해야 합니다.</li>
</ul>
<p class="cap">매장 정보는 카카오·구글 지도 등록 정보를 기준으로 정리했습니다. 카드 재고·대회 일정은 매장에 직접 확인하세요.</p>
</div>""", tab="theme", stats=[("카드 매장", f"{total}곳"), ("카드 전문점", f"{len(named)}곳"), ("지역", f"{len(by_region)}곳")],
                          faq=faq, crumbs=[("홈", "/"), ("실전 꿀팁", "/theme/"), ("카드 매장", None)],
                          extra_links='<a href="/used/">중고 카드 시세<span>포켓몬·원피스 매물 중앙값</span></a><a href="/cal/card/">카드 발매 일정<span>한국판·일본판 일정</span></a>')


def theme_walking(zones):
    picks = [("hongdae", "홍대·연남·합정"), ("gangnam", "강남·역삼"), ("seomyeon", "부산 서면·부전")]
    zmap = {z["slug"]: z for z in zones}
    blocks = []
    tot_all = 0
    for slug, label in picks:
        z = zmap.get(slug)
        if not z:
            continue
        segs, total_m = _spread_pick(z["stores"], 6)
        tot_all += total_m
        steps = "".join(
            f"<li>{e(a['name'])} → {e(b['name'])} <b>{e(_dist_txt(d))}</b></li>" for a, b, d in segs)
        stores = "".join(
            f'<li><a class="mall" href="{e(G.map_link(store=s["id"]))}">'
            f'<span class="rk"></span><span class="mm"><span class="lt">{e(s["name"])}'
            f'{"".join(f"<span class=pf>{CAT_KO.get(c, c)}</span>" for c in G.cats_of(s))}</span>'
            f'<span class="ds">{e(G.fmt_hours(s.get("hours")))}</span></span>'
            f'<span class="go">지도</span></a></li>'
            for s in ([segs[0][0]] + [b for _, b, _ in segs] if segs else z["stores"][:6]))
        blocks.append(f"""<div class="sec">
<div class="sh"><h2>{e(label)} 도보 코스</h2><span class="aside">약 {total_m / 1000:.1f}km</span></div>
<div class="prose"><p>매장 좌표로 계산한 최단 순서입니다. 실제 길·횡단보도에 따라 조금 더 걸릴 수 있습니다.</p></div>
<ol class="steps">{steps}</ol>
<ul class="malls">{stores}</ul>
<p class="cap"><a href="/spot/{e(slug)}/">매장 {len(z["stores"])}곳 전체 보기</a></p>
</div>""")
    faq = [
        ("세 동네를 하루에 다 돌 수 있나요?",
         "서울 안의 홍대·강남은 지하철로 30~40분, 부산 서면은 별도 일정으로 잡아야 합니다. 한 번에 두 동네까지가 현실적입니다."),
        ("언제 가는 게 좋나요?",
         "평일 낮이 가장 한산합니다. 주말 오후는 가챠·쿠지 줄이 길고, 인기 매장은 진열을 오래 보기 어렵습니다."),
        ("코스 순서는 어떻게 정했나요?",
         "지도에 등록된 매장 좌표로 가장 가까운 순서를 계산했습니다. 실제 도로 사정과 매장 영업시간에 따라 조정하세요."),
    ]
    return _theme_shell("walking", "홍대·강남·서면 가챠·피규어 도보 동선 — 매장 좌표로 계산한 순서 | 키덜트드롭",
                        "홍대·연남·합정, 강남·역삼, 부산 서면·부전의 가챠·피규어 매장을 좌표로 계산한 도보 순서로 정리했습니다. 구간 거리와 매장 영업시간, 지도 링크를 함께 볼 수 있습니다.",
                        "/theme/walking/", body_extra="".join(blocks), tab="theme",
                        stats=[("코스", "3개 동네"), ("매장 링크", "지도 직결"), ("기준", "좌표 계산")],
                        faq=faq, crumbs=[("홈", "/"), ("실전 꿀팁", "/theme/"), ("도보 동선", None)])


def theme_lego_shipping(deals):
    lego = [d for d in deals if d["group"] == "레고"]
    split, pushed = [], []
    worst = 0
    for d in lego:
        ms = d["malls"]
        by_price = min(ms, key=lambda m: m["price"])
        by_total = min(ms, key=lambda m: G.delivery_fee(m) + m["price"])
        t_price = by_price["price"] + G.delivery_fee(by_price)
        t_min = by_total["price"] + G.delivery_fee(by_total)
        if by_price["name"] != by_total["name"]:
            loss = t_price - t_min
            if loss > 0:
                split.append((d, by_price, t_price, by_total, t_min, loss))
                worst = max(worst, loss)
        # 상품가만 보면 최저인데 배송비 때문에 총액 1위가 아닌 판매처
        for m in ms:
            fee = G.delivery_fee(m)
            if fee and m["price"] < by_total["price"] and m["price"] + fee > t_min:
                pushed.append((d, m, m["price"] + fee, t_min, m["price"] + fee - t_min))
    split.sort(key=lambda x: -x[5])
    pushed.sort(key=lambda x: -x[4])
    split_rows = "".join(
        f'<li class="cal"><div class="cb"><div class="ct">{e(d["label"])}</div>'
        f'<div class="cm">상품가만 보면 {e(bp["name"])} {won(t1)} (배송 {won(G.delivery_fee(bp))}) · '
        f'배송비 포함 최저 {e(bt["name"])} {won(t2)}</div></div>'
        f'<a class="cg" href="/deal/{e(d["slug"])}/">비교</a></li>'
        for d, bp, t1, bt, t2, loss in split[:12]) or '<li class="cal"><div class="cb"><div class="ct">이번 스냅샷에서는 순위가 갈린 세트가 없습니다.</div></div></li>'
    pushed_rows = "".join(
        f'<li class="cal"><div class="cb"><div class="ct">{e(d["label"])} · {e(m["name"])}</div>'
        f'<div class="cm">상품가 {won(m["price"])} + 배송 {won(G.delivery_fee(m))} = {won(tot)} · 배송비 포함 최저 {won(tmin)}</div></div>'
        f'<a class="cg" href="/deal/{e(d["slug"])}/">비교</a></li>'
        for d, m, tot, tmin, diff in pushed[:12])
    faq = [
        ("배송비 때문에 순위가 바뀌는 경우가 있나요?",
         f"비교한 레고 {len(lego)}종 중 {len(split)}종에서 상품가 1위와 배송비 포함 1위가 갈렸고, 가장 큰 차이는 {won(worst)}입니다. "
         "레고는 무료배송 판매처가 많아 차이가 크지 않지만, 배송비 3,000~3,500원이 붙는 판매처가 상품가만 10~30원 싸면 총액에서는 밀립니다."),
        ("무료배송이면 무조건 싼가요?",
         "아닙니다. 무료배송이라도 상품가가 높으면 총액이 더 비쌀 수 있습니다. 이 페이지는 상품가+배송비 총액으로 다시 계산했습니다."),
        ("쿠폰·카드 할인도 반영되나요?",
         "반영되지 않습니다. 판매처 쿠폰·카드 즉시할인은 결제 단계에서 달라지므로, 총액 차이가 작을 때는 쿠폰 조건을 함께 보세요."),
    ]
    return _theme_shell("lego-shipping", f"레고 배송비 포함 최저가 — 순위가 갈리는 {len(split)}종 | 키덜트드롭",
                        f"레고 인기 세트 {len(lego)}종의 상품가 1위와 배송비 포함 1위를 비교했습니다. {len(split)}종에서 순위가 갈렸고 최대 {won(worst)} 차이입니다. 배송비 때문에 총액 순위가 밀린 판매처도 함께 정리했습니다.",
                        "/theme/lego-shipping/", body_extra=f"""
<div class="sec">
<div class="sh"><h2>상품가 1위와 총액 1위가 갈린 세트</h2><span class="aside">차이 큰 순</span></div>
<ul class="callist">{split_rows}</ul>
<p class="cap">가격은 <a href="/deal/">최저가 페이지</a> 스냅샷 기준입니다. 일부 판매처 가격은 카드혜택가·쿠폰가·적립 차감가일 수 있고 품절은 실시간 반영되지 않습니다.</p>
</div>
<div class="sec">
<div class="sh"><h2>배송비 때문에 총액 순위가 밀린 판매처</h2><span class="aside">{len(pushed)}건</span></div>
<ul class="callist">{pushed_rows}</ul>
<p class="cap">상품가만 보면 최저인데, 배송비를 더하면 배송비 포함 최저가보다 비싸지는 경우입니다.</p>
</div>
<div class="sec">
<div class="sh"><h2>왜 갈리나</h2></div>
<div class="prose">
<p>레고는 10만 원 이상 세트에 무료배송이 붙는 경우가 많아, 상품가 1위가 그대로 총액 1위가 되는 일이 대부분입니다. 문제는 3만~8만 원대 세트입니다. 상품가가 10~100원 차이인데 배송비가 3,000~3,500원 붙으면 총액은 몇 천 원 차이로 벌어집니다.</p>
<p>이 페이지의 표는 그런 경우만 골라 상품가와 배송비를 나눠 적었습니다. 결제 전에는 각 제품 페이지에서 배송비 포함 총액 순으로 다시 확인하세요.</p>
</div>
</div>
<div class="sec">
<div class="sh"><h2>결제 전 확인</h2></div>
<ul class="tips">
<li><b>총액</b> — 상품가+배송비로 비교하세요. 각 제품 페이지가 총액 순으로 정렬돼 있습니다.</li>
<li><b>묶음배송</b> — 같은 판매처에서 여러 세트를 사면 배송비가 한 번만 붙습니다.</li>
<li><b>쿠폰</b> — 총액 차이가 2,000원 안쪽이면 쿠폰·카드 할인 조건이 더 클 수 있습니다.</li>
</ul>
</div>""", tab="theme",
                        stats=[("비교한 레고", f"{len(lego)}종"), ("순위 갈림", f"{len(split)}종"), ("최대 차이", won(worst))],
                        faq=faq, crumbs=[("홈", "/"), ("실전 꿀팁", "/theme/"), ("배송비 포함 레고", None)])


def theme_new_release(cal, pre, months):
    up = [it for it in cal if str(it.get("d", "")).startswith(("2026-12", "2027-01"))]
    up.sort(key=lambda x: (str(x.get("d")), x.get("cat") or ""))
    rows = _cal_rows(up, 24)
    pre_rows = "".join(
        f'<li><a class="mall" href="{e(seo_aff.wrap(p.get("m") or "", p.get("u") or ""))}" target="_blank" rel="nofollow sponsored noopener">'
        f'<span class="rk"></span><span class="mm"><span class="lt">{e(p.get("t"))}</span>'
        f'<span class="ds">{e(p.get("m") or "")} · 사전예약·구매처</span></span>'
        f'<span class="mp">{won(p.get("p"))}</span><span class="go">보기</span></a></li>'
        for p in pre[:12] if p.get("t"))
    faq = [
        ("플미(프리미엄)는 왜 붙나요?",
         "발매 직후 물량이 부족한 품목에 붙습니다. 특히 한정판 레고·이치방쿠지 라스트원상·카드 세트가 대표적입니다. "
         "재판·재입고가 잡히면 웃돈이 빠지므로, 급하지 않다면 일정을 보고 기다리는 편이 낫습니다."),
        ("정가로 사는 방법이 있나요?",
         "공식몰·브랜드 스토어·대형마트 입고분이 정가입니다. 발매일 오전에 재고가 풀리고, 인기 품목은 몇 시간 안에 빠집니다. "
         "오프라인 매장 재고는 매장별로 달라 직접 확인하는 게 가장 빠릅니다."),
        ("이 목록의 가격은 정확한가요?",
         "공식 발표 정가와 판매처 공개 가격을 정리한 값입니다. 세일·쿠폰은 반영되지 않았고, 일본 정가는 환율에 따라 원화 환산이 달라집니다."),
    ]
    return _theme_shell("new-release", "놓치면 플미 붙는 신제품 — 12월·1월 발매 일정과 사전예약 | 키덜트드롭",
                        f"12월과 1월에 쏟아지는 레고·건프라·가챠·쿠지 신제품 {len(up)}건과 사전예약 {len(pre)}건을 정리했습니다. 발매일이 몰리는 품목과 정가로 사는 방법을 함께 봅니다.",
                        "/theme/new-release/", body_extra=f"""
<div class="sec">
<div class="sh"><h2>12월·1월 발매 일정</h2><span class="aside">{len(up)}건 중 24건</span></div>
<ul class="callist">{rows}</ul>
<p class="cap">전체 일정은 <a href="/cal/">발매 캘린더</a>에서 월별로 볼 수 있습니다.</p>
</div>
<div class="sec">
<div class="sh"><h2>지금 예약·구매 가능한 신제품</h2><span class="aside">{len(pre)}건</span></div>
<ul class="malls">{pre_rows}</ul>
<p class="cap">제휴 판매처 링크입니다. 웃돈이 붙은 상품은 국내 최저가와 비교하세요.</p>
</div>
<div class="sec">
<div class="sh"><h2>플미가 붙는 조건</h2></div>
<div class="prose">
<p>발매일 물량이 적고 팬층이 두꺼운 품목에 웃돈이 붙습니다. 레고는 18+ 대형 세트·라이선스 한정판, 건프라는 프리미엄 등급(PG·MGEX), 쿠지는 라스트원상이 있는 라인업이 대표적입니다.</p>
<p>발매 후 2~4주가 가장 비싸고, 재판·재입고가 풀리면 가격이 내려갑니다. 발매일에 못 샀다면 재입고 공지를 확인하고, 급하면 오프라인 매장 재고를 먼저 뒤지는 편이 낫습니다.</p>
</div>
</div>""", tab="theme",
                        stats=[("12·1월 일정", f"{len(up)}건"), ("사전예약", f"{len(pre)}건"), ("월", f"{len(months)}개월")],
                        faq=faq, crumbs=[("홈", "/"), ("실전 꿀팁", "/theme/"), ("플미 신제품", None)])


def theme_gift(deals):
    under3 = [d for d in deals if min(G.delivery_fee(m) + m["price"] for m in d["malls"]) <= 30000]
    under5 = [d for d in deals if min(G.delivery_fee(m) + m["price"] for m in d["malls"]) <= 50000]
    under3.sort(key=lambda d: min(G.delivery_fee(m) + m["price"] for m in d["malls"]))
    under5.sort(key=lambda d: min(G.delivery_fee(m) + m["price"] for m in d["malls"]))

    def rows(ds):
        return "".join(
            f'<a href="/deal/{e(d["slug"])}/">{e(d["label"])}'
            f'<span>{won(min(G.delivery_fee(m) + m["price"] for m in d["malls"]))} · {len(d["malls"])}곳 비교</span></a>'
            for d in ds)
    faq = [
        ("3만 원 이하 선물로 뭐가 좋나요?",
         f"배송비 포함 3만 원 이하로 살 수 있는 품목이 {len(under3)}종입니다. 레고 스피드챔피언·산리오 소품·카드 보호 용품이 대표적입니다."),
        ("5만 원 이하로는 어떤 게 있나요?",
         f"배송비 포함 5만 원 이하 품목이 {len(under5)}종입니다. 레고 크리에이터·스피드챔피언 상위 라인, 피규어 소품, 실바니안 세트가 들어갑니다."),
        ("선물할 때 배송비도 생각해야 하나요?",
         "네. 3만 원 이하 품목은 배송비 비중이 커서, 상품가만 보면 예산을 넘기기 쉽습니다. 이 목록은 배송비 포함 금액으로 골랐습니다."),
    ]
    return _theme_shell("gift", f"3만·5만 원 이하 키덜트 선물 순위 — 배송비 포함 {len(under5)}종 | 키덜트드롭",
                        f"배송비 포함 3만 원 이하 {len(under3)}종, 5만 원 이하 {len(under5)}종을 가격순으로 정리했습니다. 레고·피규어·산리오·카드 용품까지 실제 판매처 가격 기준입니다.",
                        "/theme/gift/", body_extra=f"""
<div class="sec">
<div class="sh"><h2>3만 원 이하</h2><span class="aside">{len(under3)}종</span></div>
<div class="grid">{rows(under3[:18])}</div>
</div>
<div class="sec">
<div class="sh"><h2>5만 원 이하</h2><span class="aside">{len(under5)}종</span></div>
<div class="grid">{rows(under5[:24])}</div>
</div>
<div class="sec">
<div class="sh"><h2>선물 고를 때</h2></div>
<ul class="tips">
<li><b>예산</b> — 배송비 포함 금액으로 맞추세요. 3만 원 예산이면 2만 7천 원대 상품이 안전합니다.</li>
<li><b>구성</b> — 같은 이름이라도 낱개·세트 구성이 다릅니다. 상품명의 수량 표기를 확인하세요.</li>
<li><b>취향</b> — 레고는 테마(스타워즈·해리포터·테크닉), 캐릭터는 IP(산리오·치이카와)를 먼저 확인하세요.</li>
<li><b>포장</b> — 박스 훼손 여부를 확인하고, 선물 포장 가능 여부를 판매처에 문의하세요.</li>
</ul>
</div>""", tab="theme",
                        stats=[("3만 이하", f"{len(under3)}종"), ("5만 이하", f"{len(under5)}종"), ("기준", "배송비 포함")],
                        faq=faq, crumbs=[("홈", "/"), ("실전 꿀팁", "/theme/"), ("선물 순위", None)])


def theme_fake(used):
    total = sum(v["stats"]["n"] for v in used)
    faq = [
        ("레고 호환품은 어떻게 구별하나요?",
         "브릭 스터드에 LEGO 각인이 있는지, 미니피규어 발·다리에 각인이 있는지 확인하세요. 박스 로고와 설명서 인쇄 품질도 다릅니다. "
         "‘호환·자체제작·중국산’ 문구가 제목에 있으면 정품이 아닙니다."),
        ("정품인데 가격이 너무 싸면?",
         "구성 누락·부품 매물·상태 불량일 가능성이 큽니다. 사진에 없는 부분은 추가 사진을 요청하고, 판매 이력과 후기를 확인하세요."),
        ("중고 거래에서 안전하게 사는 방법은?",
         "플랫폼 안전결제를 쓰고, 직거래는 공공장소에서 하세요. 계좌 선입금·외부 메신저 유도는 피해야 합니다."),
    ]
    return _theme_shell("fake", "가짜·중국산 호환품 낚시 매물 구별법 — 레고·미피·피규어·카드 | 키덜트드롭",
                        f"중고 3사에서 호환품·재판·부품 매물을 걸러내는 기준을 정리했습니다. 브릭 각인, 미피 정품 표기, 피규어 재판 구별, 카드 프록시 확인법과 {total:,}건의 중고 표본에서 본 패턴을 담았습니다.",
                        "/theme/fake/", body_extra=f"""
<div class="sec">
<div class="sh"><h2>레고·미니피규어</h2></div>
<ul class="tips">
<li><b>브릭 각인</b> — 정품 브릭 스터드에는 LEGO 로고가 있습니다. 호환 브릭은 각인이 없거나 뭉개져 있습니다.</li>
<li><b>미피</b> — 미니피규어 발·다리·목에 각인이 있고, 얼굴 인쇄가 선명합니다. 호환 미피는 색·비율이 다릅니다.</li>
<li><b>박스·설명서</b> — 박스 로고 위치, 설명서 인쇄 품질이 정품과 다릅니다. 박스 없는 벌크는 각인 사진을 요청하세요.</li>
<li><b>문구</b> — ‘레고 호환’, ‘중국산 레고’, ‘자체제작’, ‘커스텀’이 제목·설명에 있으면 정품 시세와 비교하면 안 됩니다.</li>
</ul>
</div>
<div class="sec">
<div class="sh"><h2>피규어·프라모델</h2></div>
<ul class="tips">
<li><b>정품 표기</b> — 박스에 반다이·굿스마일 등 정품 로고와 정품 스티커가 있는지 확인하세요.</li>
<li><b>재판</b> — 국내 재판·병행수입은 정품이지만 보증·구성 차이가 있을 수 있습니다. 판매처 설명을 확인하세요.</li>
<li><b>카피</b> — 가격이 정가의 절반 이하이고 박스 인쇄가 흐리면 카피를 의심하세요.</li>
<li><b>도색</b> — 조립·도색 완료품은 상태 등급을 사진으로 확인해야 합니다.</li>
</ul>
</div>
<div class="sec">
<div class="sh"><h2>카드</h2></div>
<ul class="tips">
<li><b>프록시</b> — 재판·프록시 카드는 뒷면 인쇄와 재질이 다릅니다. 고가 카드는 확대 사진을 요청하세요.</li>
<li><b>등급</b> — 상태 등급이 표기되지 않은 매물은 감정·검수를 거친 카드와 가격을 비교하면 안 됩니다.</li>
<li><b>슬리브</b> — 보호 용품은 정품 규격을 확인하세요. 규격이 다르면 카드가 휩니다.</li>
</ul>
</div>
<div class="sec">
<div class="sh"><h2>낚시 매물의 공통 패턴</h2></div>
<div class="prose">
<p>시세보다 지나치게 싼 매물은 대부분 구성이 빠져 있거나, 호환품이거나, 상태가 나쁩니다. 사진이 1장뿐이거나 다른 매물 사진을 돌려 쓰는 경우도 흔합니다.</p>
<p>키덜트드롭 중고 탭은 제목에 호환·자체제작·부품 문구가 있는 매물을 걸러서 보여줍니다. 그래도 표본에는 벌크가 섞일 수 있으니, 결제 전에 구성과 상태를 판매자에게 직접 확인하세요.</p>
</div>
</div>""", tab="theme",
                        stats=[("중고 표본", f"{total:,}건"), ("구별 항목", "4종"), ("확인", "각인·문구")],
                        faq=faq, crumbs=[("홈", "/"), ("실전 꿀팁", "/theme/"), ("가품 구별", None)],
                        extra_links='<a href="/used/">중고 시세 보기<span>품목별 중앙값</span></a>')


def theme_overseas(deals):
    lego = [d for d in deals if d["group"] == "레고"][:5]
    rows = "".join(
        f'<tr><td><a href="/deal/{e(d["slug"])}/">{e(d["label"])}</a></td>'
        f'<td><b>{won(min(G.delivery_fee(m) + m["price"] for m in d["malls"]))}</b></td></tr>' for d in lego)
    faq = [
        ("관부가세 면세 한도는 얼마인가요?",
         "미국발 특송·목록통관은 200달러, 그 외 국가와 일반통관은 150달러입니다. 우편(EMS)은 국가와 관계없이 150달러 기준입니다."),
        ("한도를 넘으면 초과분만 세금을 내나요?",
         "아닙니다. 1달러라도 넘으면 물품가격 전체에 과세됩니다. 이때 과세가격에는 국제배송비와 보험료도 포함됩니다."),
        ("부가세는 얼마인가요?",
         "과세가격에 관세를 더한 금액의 10%입니다. 관세율은 품목별로 다르고, FTA 원산지 증명이 있으면 관세가 0%가 될 수 있습니다. 부가세는 면제되지 않습니다."),
    ]
    return _theme_shell("overseas", "관부가세 포함 해외직구 비교 가이드 — 면세 한도·계산 공식 | 키덜트드롭",
                        "해외직구 관부가세 계산법을 정리했습니다. 미국 200달러·그 외 150달러 면세 한도, 과세가격(CIF), 관세·부가세 10% 계산 순서와 국내 최저가와 비교하는 방법을 담았습니다.",
                        "/theme/overseas/", body_extra=f"""
<div class="sec">
<div class="sh"><h2>면세 한도</h2></div>
<table class="tbl"><thead><tr><th>구분</th><th>면세 한도</th><th>해당</th></tr></thead><tbody>
<tr><td>미국발 특송·목록통관</td><td><b>200달러</b></td><td>미국 발송 일반 물품</td></tr>
<tr><td>그 외 국가</td><td><b>150달러</b></td><td>일본·중국·유럽 등</td></tr>
<tr><td>목록통관 배제 품목</td><td><b>150달러</b></td><td>식품·건강기능식품·의약품 등</td></tr>
<tr><td>우편(EMS·소포)</td><td><b>150달러</b></td><td>수령 방식이 우편인 경우</td></tr>
</tbody></table>
<p class="cap">기준: 관세청 특송물품 통관 안내·소비자24 해외직구 FAQ. 통관 시점 고시환율이 적용됩니다.</p>
</div>
<div class="sec">
<div class="sh"><h2>계산 순서</h2></div>
<ol class="steps">
<li>물품가격 = 상품가 + 현지 세금 + 현지 배송비 (국제배송비 제외)</li>
<li>물품가격이 한도를 넘으면 과세가격 = (물품가격 + 국제배송비 + 보험료) × 환율</li>
<li>관세 = 과세가격 × 품목별 관세율</li>
<li>부가세 = (과세가격 + 관세) × 10%</li>
<li>총비용 = 과세가격 + 관세 + 부가세 + 카드 해외이용 수수료(1~2%)</li>
</ol>
</div>
<div class="sec">
<div class="sh"><h2>예시로 계산해 보기</h2></div>
<div class="prose">
<p>일본에서 180달러짜리 피규어를 사고 국제배송비 20달러를 냈다고 가정합니다(환율 1,400원, 관세율 8%). 150달러를 넘어 전체 과세 대상입니다.</p>
<p>과세가격은 (180+20)×1,400 = 280,000원, 관세는 22,400원, 부가세는 (280,000+22,400)×10% = 30,240원입니다. 여기에 카드 수수료 3,360원을 더하면 총 336,000원입니다. 국내 최저가가 33만 원대라면 직구 메리트가 거의 없습니다.</p>
</div>
</div>
<div class="sec">
<div class="sh"><h2>국내 최저가와 비교</h2><span class="aside">배송비 포함</span></div>
<table class="tbl"><thead><tr><th>품목</th><th>국내 최저가</th></tr></thead><tbody>{rows}</tbody></table>
<p class="cap">직구 총비용이 이 금액보다 낮아야 의미가 있습니다. 가격은 <a href="/deal/">최저가 페이지</a> 확인 시점 기준입니다.</p>
</div>
<div class="sec">
<div class="sh"><h2>직구 전 체크</h2></div>
<ul class="tips">
<li><b>합산과세</b> — 같은 날 같은 판매처에서 나눠 사면 합산될 수 있습니다.</li>
<li><b>환율</b> — 통관 시점 고시환율이 적용됩니다. 결제일 환율과 다를 수 있습니다.</li>
<li><b>배송대행</b> — 수수료·검수 옵션을 포함해 총비용을 계산하세요.</li>
<li><b>정품</b> — 병행·정품 차이, 보증 가능 여부를 판매처에 확인하세요.</li>
</ul>
<p class="cap">출처: <a href="https://customs.go.kr/" target="_blank" rel="nofollow noopener">관세청</a> · <a href="https://www.consumer.go.kr/" target="_blank" rel="nofollow noopener">소비자24</a>. 세율·한도는 바뀔 수 있으니 결제 전에 확인하세요.</p>
</div>""", tab="theme",
                        stats=[("미국", "200달러"), ("그 외", "150달러"), ("부가세", "10%")],
                        faq=faq, crumbs=[("홈", "/"), ("실전 꿀팁", "/theme/"), ("관부가세 가이드", None)])


def _theme_shell(slug, title, desc, url, body_extra, tab, stats, faq, crumbs, extra_links=""):
    stat_html = "".join(
        f'<div class="s"><div class="k">{e(k)}</div><div class="v">{e(v)}</div></div>' for k, v in stats)
    faq_html = "".join(f'<details><summary>{e(k)}</summary><p class="a">{e(v)}</p></details>' for k, v in faq)
    other_cards = "".join(
        f'<a href="/theme/{e(t["slug"])}/">{e(t["label"])}</a>' for t in THEMES if t["slug"] != slug)
    body = f"""{G.crumb(crumbs)}
<h1>{e(title.split(' — ')[0].split(' | ')[0])}</h1>
<p class="lead">{e(_lead(desc, 110))}</p>
<div class="stats">{stat_html}</div>
{body_extra}
<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
<div class="faq">{faq_html}</div>
</div>
<div class="sec">
<div class="sh"><h2>다른 꿀팁</h2><span class="aside"><a href="/theme/">전체 보기</a></span></div>
<div class="grid">{other_cards}{extra_links}</div>
</div>
"""
    ld = [G.breadcrumb_ld(crumbs),
          {"@context": "https://schema.org", "@type": "FAQPage",
           "mainEntity": [{"@type": "Question", "name": k, "acceptedAnswer": {"@type": "Answer", "text": v}} for k, v in faq]},
          {"@context": "https://schema.org", "@type": "Article", "headline": title,
           "description": desc, "url": SITE + url, "publisher": {"@type": "Organization", "name": "키덜트드롭"}}]
    return G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab=tab, cta_href="/theme/", cta_label="꿀팁")


def theme_hub():
    url = "/theme/"
    title = "실전 꿀팁 — 쿠지·카드 매장, 도보 동선, 배송비·관부가세 | 키덜트드롭"
    desc = ("이치방쿠지 매장 총정리부터 포켓몬·원피스 카드 매장, 홍대·강남·서면 도보 동선, 배송비 포함 레고 순위, "
            "3만·5만 원 선물, 호환품 구별법, 관부가세 계산까지 8가지 실전 가이드입니다.")
    cards = "".join(f'<a href="/theme/{e(t["slug"])}/">{e(t["label"])}<span>{e(t.get("d") or "바로 보기")}</span></a>' for t in THEMES)
    faq = [
        ("꿀팁 페이지는 어떤 데이터로 만드나요?",
         "매장 987곳 지도 데이터, 중고 3사 실제 매물, 판매처 가격 스냅샷, 신제품 발매 일정만 씁니다. 확인되지 않은 매장·가격은 넣지 않았습니다."),
        ("가격은 언제 기준인가요?",
         "각 페이지에 확인 시각을 적었습니다. 가격은 수시로 바뀌므로 결제 전에 최저가 페이지에서 다시 확인하세요."),
        ("매장 정보가 지도와 다를 수 있나요?",
         "네. 영업시간·휴무는 지도 등록 정보를 정리한 것이라 바뀔 수 있습니다. 방문 전 매장 전화나 지도 앱으로 확인하세요."),
    ]
    faq_html = "".join(f'<details><summary>{e(k)}</summary><p class="a">{e(v)}</p></details>' for k, v in faq)
    body = f"""{G.crumb([("홈", "/"), ("실전 꿀팁", None)])}
<h1>실전 꿀팁</h1>
<p class="lead">{e(_lead("키덜트 제품을 살 때 바로 쓰는 8가지 가이드입니다. 매장·시세·발매일·배송비를 실제 데이터로 정리했습니다."))}</p>
<div class="stats">
<div class="s"><div class="k">가이드</div><div class="v">8<small>편</small></div></div>
<div class="s"><div class="k">매장 데이터</div><div class="v">987<small>곳</small></div></div>
<div class="s"><div class="k">가격 기준</div><div class="v" style="font-size:13px">배송비 포함</div></div>
</div>
<div class="grid">{cards}</div>
<div class="sec">
<div class="sh"><h2>숫자를 읽는 기준</h2></div>
<ul class="tips">
<li><b>배송비 포함</b> — 상품가가 아니라 상품가+배송비로 순위를 냅니다. 카드혜택가·쿠폰가처럼 조건이 붙은 가격과 품절 여부는 빠져 있을 수 있습니다.</li>
<li><b>중앙값</b> — 중고는 평균 대신 중앙값을 씁니다. 1원대 미끼 가격과 미개봉 프리미엄이 평균을 흔들기 때문입니다.</li>
<li><b>매물 수</b> — 표본이 5건 미만인 품목은 페이지를 만들지 않았습니다.</li>
<li><b>영업시간</b> — 지도 등록 값입니다. 임시휴무·단축영업은 반영되지 않습니다.</li>
<li><b>발매일</b> — 일본 발매일과 국내 입고일이 다릅니다. 표에 ‘일본’으로 적힌 일정은 일본 기준입니다.</li>
<li><b>가격 시점</b> — 각 페이지 상단에 확인 시각을 적었습니다. 결제 전에 다시 확인하세요.</li>
</ul>
<p class="cap">가격·매물·일정은 확인 시점 스냅샷이며, 사이트는 통신판매 중개자가 아닌 가격 비교 서비스입니다.</p>
</div>
<div class="sec">
<div class="sh"><h2>읽는 순서</h2></div>
<ol class="steps">
<li>사고 싶은 품목이 정해졌으면 ‘배송비 포함 레고 최저가’에서 판매처별 총액을 봅니다.</li>
<li>오프라인에서 직접 보고 싶으면 ‘이치방쿠지 매장’·‘카드 매장’·‘도보 동선’에서 주소와 영업시간을 확인합니다.</li>
<li>중고가 고민되면 중고 시세 페이지에서 중앙값과 신품 최저가를 비교합니다.</li>
<li>신제품이면 ‘플미 신제품’과 발매 캘린더에서 발매일·정가를 확인합니다.</li>
<li>해외직구는 관부가세 가이드로 총비용을 계산한 뒤 국내 최저가와 비교합니다.</li>
</ol>
</div>
<div class="sec">
<div class="sh"><h2>이 페이지들이 쓰는 데이터</h2></div>
<div class="prose">
<p>꿀팁 페이지는 감으로 쓴 글이 아니라 세 가지 실제 데이터로 만듭니다. 첫째, 카카오·구글 지도에서 모은 전국 오프라인 매장 987곳(가챠·피규어·쿠지·카드·레고·게임). 둘째, 당근마켓·중고나라·번개장터에서 실제로 검색된 중고 매물. 셋째, 판매처별 신품 가격과 신제품 발매 일정입니다.</p>
<p>그래서 ‘쿠지 매장이 몇 곳인지’, ‘배송비를 더하면 어느 판매처가 싼지’, ‘중고 중앙값이 얼마인지’를 숫자로 보여 줍니다. 확인되지 않은 매장이나 가격은 넣지 않았고, 영업시간처럼 바뀔 수 있는 값은 방문 전 확인하라고 적었습니다.</p>
<p>가격은 각 페이지에 적힌 확인 시각 기준입니다. 결제 전에는 최저가 페이지에서 실시간 가격을 다시 보고, 중고는 매물 상태와 구성을 판매자에게 확인하세요.</p>
</div>
</div>
<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
<div class="faq">{faq_html}</div>
</div>
"""
    ld = [G.breadcrumb_ld([("홈", "/"), ("실전 꿀팁", "/theme/")]),
          {"@context": "https://schema.org", "@type": "CollectionPage", "name": title, "url": SITE + url, "description": desc},
          {"@context": "https://schema.org", "@type": "FAQPage",
           "mainEntity": [{"@type": "Question", "name": k, "acceptedAnswer": {"@type": "Answer", "text": v}} for k, v in faq]}]
    return G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab="theme", cta_href="/theme/", cta_label="꿀팁")


# ────────────────────────── 조립 ──────────────────────────
def _haversine(a, b):
    if not all([a.get("lat"), a.get("lng"), b.get("lat"), b.get("lng")]):
        return None
    r = 6371000.0
    p1, p2 = math.radians(a["lat"]), math.radians(b["lat"])
    dp = p2 - p1
    dl = math.radians(b["lng"] - a["lng"])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def _route(stores, k=6):
    pts = [s for s in stores if s.get("lat") and s.get("lng")][:40]
    if len(pts) < 2:
        return [], 0
    cx = sum(s["lat"] for s in pts) / len(pts)
    cy = sum(s["lng"] for s in pts) / len(pts)
    start = min(pts, key=lambda s: (s["lat"] - cx) ** 2 + (s["lng"] - cy) ** 2)
    order = [start]
    left = [s for s in pts if s is not start]
    while left and len(order) < k:
        last = order[-1]
        nxt = min(left, key=lambda s: _haversine(last, s) or 9e9)
        order.append(nxt)
        left.remove(nxt)
    total = 0
    segs = []
    for a, b in zip(order, order[1:]):
        d = _haversine(a, b) or 0
        total += d
        segs.append((a, b, d))
    return segs, total


def _spread_pick(stores, k=6, radius=1400):
    """동네 중심에서 radius 안의 매장 중 서로 멀리 떨어진 k곳을 고릅니다(최대-최소 거리).
    한 골목에 몰린 매장만 골라 '50m 코스'가 되던 문제를 막습니다."""
    pts = [s for s in stores if s.get("lat") and s.get("lng")]
    if not pts:
        return []
    cx = sum(s["lat"] for s in pts) / len(pts)
    cy = sum(s["lng"] for s in pts) / len(pts)
    center = min(pts, key=lambda s: (s["lat"] - cx) ** 2 + (s["lng"] - cy) ** 2)
    near = [s for s in pts if (_haversine(center, s) or 0) <= radius] or pts
    picked = [center]
    names = {center["name"]}
    while len(picked) < k and len(picked) < len(near):
        rest = [s for s in near if s not in picked and s["name"] not in names]
        if not rest:
            break
        nxt = max(rest, key=lambda s: min(_haversine(s, p) or 0 for p in picked))
        picked.append(nxt)
        names.add(nxt["name"])
    # 고른 매장을 가장 가까운 순서로 잇습니다.
    order = [picked[0]]
    left = picked[1:]
    while left:
        last = order[-1]
        nxt = min(left, key=lambda s: _haversine(last, s) or 9e9)
        order.append(nxt)
        left.remove(nxt)
    segs = []
    total = 0
    for a, b in zip(order, order[1:]):
        d = _haversine(a, b) or 0
        total += d
        segs.append((a, b, d))
    return segs, total


def _route_order(stores, k=6):
    segs, _ = _route(stores, k)
    if not segs:
        return stores[:k]
    return [segs[0][0]] + [b for _, b, _ in segs]


def _dist_txt(m):
    if m < 40:
        return "같은 건물"
    if m < 400:
        return "약 %d m" % (round(m / 50.0) * 50)
    return "약 %.1f km" % (m / 1000.0)


def _cleanup(section, keep):
    """이번에 만들지 않은 하위 폴더(지난 실행 잔재)를 지웁니다 — 사이트맵에 없는 페이지가 남지 않게."""
    base = os.path.join(OUT, section)
    if not os.path.isdir(base):
        return
    for name in os.listdir(base):
        p = os.path.join(base, name)
        if os.path.isdir(p) and name not in keep:
            import shutil
            shutil.rmtree(p)


def prepare(zones, deals, stores):
    used = load_used()
    cal, pre = cal_raw()
    months, series = cal_index(cal)
    globals()["cal_index__"] = {"series": series}
    G.FOOTER_STATE["used"] = used[:12]
    G.FOOTER_STATE["cal"] = [{"label": f"{int(x[:4])}년 {int(x[5:7])}월", "href": f"/cal/{x}/"} for x in sorted(months)][:4]
    G.FOOTER_STATE["themes"] = THEMES
    return {"used": used, "cal": cal, "pre": pre, "months": months, "series": series,
            "deal_by_slug": {d["slug"]: d for d in deals}}


def render(ctx, zones, deals, stores):
    used = ctx["used"]
    cal = ctx["cal"]
    pre = ctx["pre"]
    months = ctx["months"]
    series = ctx["series"]
    urls = []
    _cleanup("used", [u["slug"] for u in used])
    _cleanup("cal", [ym for ym in months if len(months[ym]) >= 5] + [s["slug"] for s in series])
    _cleanup("theme", [t["slug"] for t in THEMES])

    # 중고 3사
    for u in used:
        _write(f"/used/{u['slug']}/", used_page(u, used, ctx["deal_by_slug"]))
        urls.append((f"/used/{u['slug']}/", "0.7", "weekly"))
    _write("/used/", used_hub(used))
    urls.append(("/used/", "0.8", "daily"))

    # 발매 캘린더
    for ym in sorted(months):
        if len(months[ym]) < 5:
            continue
        _write(f"/cal/{ym}/", cal_month_page(ym, sorted(months[ym], key=lambda x: str(x.get("d"))), months))
        urls.append((f"/cal/{ym}/", "0.7", "weekly"))
    for s in series:
        _write(f"/cal/{s['slug']}/", cal_series_page(s, months))
        urls.append((f"/cal/{s['slug']}/", "0.7", "weekly"))
    _write("/cal/", cal_hub(months, series, pre))
    urls.append(("/cal/", "0.8", "daily"))

    # 실전 꿀팁 — 허브 카드 숫자는 실제 매장 데이터에서 계산(페이지 통계와 어긋나지 않게)
    kuji_n = len([x for x in stores if "kuji" in G.cats_of(x)])
    hongdae_n = len([x for x in stores if "kuji" in G.cats_of(x) and x["zone"] == "홍대·연남·합정"])
    card_n = len([x for x in stores if "card" in G.cats_of(x)])
    for t in THEMES:
        if t["slug"] == "kuji":
            t["d"] = f"전국 {kuji_n}곳 · 홍대 {hongdae_n}곳"
        elif t["slug"] == "card-shops":
            t["d"] = f"전국 {card_n}곳 · TCG 전문점"
    pages = {
        "kuji": theme_kuji(zones, stores),
        "card-shops": theme_card(zones, stores),
        "walking": theme_walking(zones),
        "lego-shipping": theme_lego_shipping(deals),
        "new-release": theme_new_release(cal, pre, months),
        "gift": theme_gift(deals),
        "fake": theme_fake(used),
        "overseas": theme_overseas(deals),
    }
    for t in THEMES:
        _write(f"/theme/{t['slug']}/", pages[t["slug"]])
        urls.append((f"/theme/{t['slug']}/", "0.7", "monthly"))
    _write("/theme/", theme_hub())
    urls.append(("/theme/", "0.8", "monthly"))

    return urls, {"used": len(used), "cal_months": len(months), "cal_series": len(series), "themes": len(THEMES)}
