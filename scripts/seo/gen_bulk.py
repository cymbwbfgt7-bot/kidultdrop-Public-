#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""상품 500종+ · 매장 1,027곳 개별 SEO 페이지 생성 (2026-12-08 확장).

gen_pages.py 가 만드는 큐레이션 `/deal/` 46종은 그대로 두고, 여기서는
  · `/p/{상품군}-{SKU}/`  — 판매처 2곳 이상인 상품 (가격대·추이·판매처 비교)
  · `/spot/{매장ID}/`     — 전국 매장 1곳당 1페이지 (주소·영업시간·지도·LocalBusiness)
  · `/spot/all/`          — 전국 매장 전체 목록
를 만듭니다. 스타일·헤더·푸터는 gen_pages 의 page_shell 을 그대로 씁니다.
"""
import html
import json
import os
import re
import urllib.parse

import gen_pages as G
import story_1217 as ST

ROOT = G.ROOT
OUT = G.OUT
SITE = G.SITE
e = G.e
won = G.won

# 상품 페이지로 만들지 않는 잡화·패션·식품·생활용품 (제목 기준)
SKIP = re.compile(
    r"파자마|잠옷|실내복|구두|로퍼|부츠|크록스|샌들|슬리퍼|니트|가디건|조끼|패딩|코트|자켓|재킷|"
    r"셔츠|블라우스|스커트|핀턱|맨투맨|후드티|레깅스|스타킹|속옷|팬티|"
    r"지갑|백팩|크로스백|숄더백|토트백|에코백|비치백|보스톤백|런치백|보냉|도시락|우산|양산|모자|비니|"
    r"장갑|목도리|스카프|안경|선글라스|목걸이|귀걸이|반지|팔찌|"
    r"화장지|휴지|물티슈|기저귀|세제|섬유유연제|방향제|탈취|마스크|손소독|비누|샴푸|로션|크림|세럼|"
    r"립스틱|향수|이불|담요|방석|매트리스|러그|커튼|수건|타월|"
    r"비타민|오메가|유산균|루테인|콜라겐|단백질|영양제|사료|배변|캣타워|하네스|목줄|급수기|급여기|"
    r"정수기|청소기|선풍기|가습기|공기청정|밥솥|전기포트|충전기|케이블|보조배터리|전구|필터|"
    r"미니북|스티커북|색칠|학습지|문제집|교재|참고서|비치볼|튜브|물놀이|스노우볼|아이스바|메이커|"
    r"모래놀이|점토|슬라임|이용권|상품권|쿠폰|구독|렌탈|보험|대출|파우치"
)


# 2026-12-27: 품번의 'TCG' 글자(92TCG 8563·26TCGA…)로 카드 그룹에 잘못 묶인 명품 가방(구찌)·아동복(쇼콜라)·
# 닌텐도 게임/콘솔을 카드 허브·/deal/ 카드 목록에서 뺍니다(현서 님 제보: /p/card/ 첫 상품 구찌 미니백).
CARD_HUB_MISMATCH = re.compile(r"구찌|GUCCI|쇼콜라|Nintendo|닌텐도|마리오\s*카트|제로의\s*비보", re.I)


def _deal_ok(v):
    if not v.get("ok"):
        return False
    if len(v.get("malls") or []) < 2:
        return False
    if SKIP.search(v.get("label") or ""):
        return False
    low = min(G.delivery_fee(m) + m["price"] for m in v["malls"])
    if low < 3000:
        return False
    p = v.get("product") or {}
    return bool(p.get("title")) and bool(p.get("sku"))


def load_bulk_deals():
    path = os.path.join(OUT, "seo-deals-bulk.json")
    if not os.path.exists(path):
        return []
    data = json.load(open(path, encoding="utf-8"))
    out = []
    for slug, v in (data.get("deals") or {}).items():
        if not _deal_ok(v):
            continue
        ms = sorted(v["malls"], key=lambda m: G.delivery_fee(m) + m["price"])
        out.append({
            "slug": slug, "label": v["label"], "group": v["group"],
            "note": v.get("note") or "", "q": v.get("q") or "", "linkq": v.get("linkq") or v.get("q") or "",
            "product": v["product"], "malls": ms, "bulk": True,
            "low": G.delivery_fee(ms[0]) + ms[0]["price"],
            "high": max(G.delivery_fee(m) + m["price"] for m in ms),
            "fetched_at": v.get("fetched_at") or data.get("fetched_at") or "",
        })
    out.sort(key=lambda d: (d["group"], -len(d["malls"]), -(d["low"])))
    return out


# ───────────────────────── 상품 페이지 ─────────────────────────
def render_deals(bulk, curated, zones):
    made = 0
    all_deals = curated + bulk
    for d in bulk:
        outdir = os.path.join(OUT, "p", d["slug"])
        os.makedirs(outdir, exist_ok=True)
        open(os.path.join(outdir, "index.html"), "w", encoding="utf-8").write(
            G.deal_page(d, all_deals, zones))
        made += 1
    return made


# ───────────────────────── 매장 페이지 ─────────────────────────
def store_slug(sid):
    return str(sid)


def cats_text(s):
    cats = G.cats_of(s)
    return "·".join(G.CAT.get(c, c) for c in cats)


def hours_sentence(s):
    h = G.fmt_hours(s.get("hours"))
    if h == "영업시간 미확인":
        return "영업시간은 지도에 등록된 정보가 없어 방문 전 전화 확인이 필요합니다."
    return f"영업시간은 {h}입니다."


def short_hours(s):
    h = str(s.get("hours") or "").strip()
    if not h:
        return "확인 필요"
    if h.startswith("매일"):
        return "매일"
    first = h.split("·")[0].split(" ")[0].strip()
    return first if re.match(r"^[월화수목금토일~·,]+", first) else "확인 필요"


def store_page(s, zone, same_zone, zones, deals):
    sid = store_slug(s["id"])
    url = f"/spot/{sid}/"
    cats = G.cats_of(s)
    ctext = "·".join(G.CAT.get(c, c) for c in cats)
    thin = ST.is_thin_store(s)
    kind, rating = G.split_note(s.get("note"))
    hours = G.fmt_hours(s.get("hours"))
    tel = str(s.get("tel") or "").strip()
    addr = str(s.get("addr") or s.get("place") or "").strip()
    zone_title = zone["title"] if zone else (s.get("zone") or "")
    zone_href = f"/spot/{zone['slug']}/" if zone else "/spot/"
    spec = G.hours_spec(s.get("hours"))
    others = [x for x in same_zone if x["id"] != s["id"]]
    rate_txt = f" · 구글 평점 {rating}" if rating else ""

    title = f"{s['name']} — {zone_title} {ctext} 매장 주소·영업시간 | 키덜트드롭"
    desc = (f"{zone_title}에 있는 {ctext} 매장 {s['name']}. 주소 {addr or '확인 필요'} · {hours}{rate_txt}. "
            f"지도 링크와 같은 동네 매장 {len(others)}곳을 함께 정리했습니다.")
    desc = desc[:158]

    stats = [("취급", ctext), ("같은 동네", f"{len(same_zone)}곳"), ("지역", s.get("region") or "전국")]
    stats_html = "".join(
        f'<div class="s"><div class="k">{e(k)}</div><div class="v">{e(v)}</div></div>' for k, v in stats)

    rows = [("주소", addr or "주소 확인 필요"),
            ("전화", tel or "전화번호 미확인"),
            ("영업시간", hours),
            ("취급 품목", ctext)]
    if kind and G.norm(kind) != G.norm(s["name"]) and len(kind) <= 30:
        rows.insert(0, ("매장 성격", kind))
    dl_html = "".join(f"<dt>{e(k)}</dt><dd>{e(v)}</dd>" for k, v in rows)

    map_href = G.map_link(area=s.get("region") or "", zone=s.get("zone") or "", store=s["id"])
    low_cat = cats[0] if cats else "gacha"
    low_word = G.CAT.get(low_cat, "같은 장르")
    low_href = G.ONLINE_LOW_HREF.get(low_cat, "/?cat=gacha&sort=low")
    # 매장이 직접 파는 상품이 아니라, 같은 장르 상품의 온라인 몰 가격 비교로 보냅니다(2026-12-16).
    # CTA 위계 — 위: 같은 장르 '온라인 최저가'(검정 메인), 아래: 지도 위치(연한 보조).
    # 매출 출구인 최저가 비교를 메인으로 올리고, 지도는 보조로 내렸습니다(2026-12-16 사용자 확정).
    acts = [f'<a class="btn low" href="{e(low_href)}" title="{e(low_word)} 상품을 온라인 몰 가격으로 비교 — 이 매장 재고 아님">'
            f'<span>{e(low_word)} 온라인 최저가 보기</span><span class="ar" aria-hidden="true">→</span></a>',
            f'<a class="btn map" href="{e(map_href)}" title="키덜트드롭 지도에서 {e(s["name"])} 위치 열기">'
            f'<span>키덜트드롭 지도에서 위치 보기</span><span class="ar" aria-hidden="true">→</span></a>']
    links = [f'<a href="{e(G.kakao_url(s))}" target="_blank" rel="nofollow noopener">카카오맵</a>',
             f'<a href="{e(G.naver_url(s))}" target="_blank" rel="nofollow noopener">네이버지도</a>',
             f'<a href="{e(G.google_url(s))}" target="_blank" rel="nofollow noopener">구글지도</a>']
    if tel:
        links.append(f'<a href="tel:{e(re.sub(r"[^0-9+]", "", tel))}">전화 {e(tel)}</a>')

    same_html = "".join(
        f'<a href="/spot/{e(x["id"])}/">{e(x["name"])}<span>{e(cats_text(x))} · {e(G.zone_short(x.get("zone") or ""))}</span></a>'
        for x in others[:8])
    if not same_html:
        same_html = f'<a href="{e(zone_href)}">{e(zone_title)} 매장 목록<span>이 동네 매장 전체 보기</span></a>'

    near = G.NEAR.get(s.get("region") or "", [])
    related_zones = [z for z in zones if z["region"] == s.get("region") and z["slug"] != (zone or {}).get("slug")]
    related_zones += [z for r in near for z in zones if z["region"] == r]
    zone_html = "".join(f'<a href="/spot/{e(z["slug"])}/">{e(z["title"])}<span>매장 {len(z["stores"])}곳 · '
                        f'가챠 {z["cnt"].get("gacha", 0)}곳</span></a>' for z in related_zones[:6])

    deal_html = "".join(
        f'<a href="{"/p/" if d.get("bulk") else "/deal/"}{e(d["slug"])}/">{e(G.short_label(d))}'
        f'<span>{e(d["group"])} · {won(d["low"])}부터</span></a>'
        for d in G.pick_deals_for_cats(cats, 4))

    faq = [        (f"{s['name']} 영업시간은 어떻게 되나요?",
         f"{hours}입니다. 지도에 등록된 정보를 정리한 것이라, 임시휴무·단축영업이 있을 수 있습니다. "
         + (f"방문 전 {tel}번으로 확인하면 확실합니다." if tel else "방문 전 매장 전화로 확인하는 편이 안전합니다.")),
        (f"{s['name']}에서는 무엇을 살 수 있나요?",
         f"공개된 매장 정보로는 {ctext} 취급 매장입니다. 실제 재고와 신상품 입고는 매장마다 달라서, "
         f"찾는 제품이 있으면 먼저 전화로 확인하는 편이 좋습니다."),
        (f"{zone_title}에 비슷한 매장이 또 있나요?",
         f"네. {zone_title}에서 확인된 매장은 {len(same_zone)}곳이고, 이 중 {len(others)}곳이 {s['name']} 외 매장입니다. "
         f"{zone_title} 페이지에서 취급 품목·영업시간을 나란히 볼 수 있습니다."),
    ]
    faq_html = "".join(f'<details><summary>{e(q)}</summary><p class="a">{e(a)}</p></details>' for q, a in faq)

    story_html, near_html = ST.store_story(s, same_zone, ALL_STORES, zone_title=zone_title)
    if near_html:
        story_html += (f'<div class="sec"><div class="sh"><h2>가까운 매장</h2>'
                       f'<span class="aside">가까운 순</span></div><div class="grid">{near_html}</div>'
                       f'<p class="cap">가까운 곳부터 골랐습니다. 적어 둔 시간은 매장 좌표로 잰 대략적인 거리라 실제 이동과는 조금 다를 수 있습니다.</p></div>')

    zone_cnt = {}
    for x in same_zone:
        for c in G.cats_of(x):
            zone_cnt[c] = zone_cnt.get(c, 0) + 1
    zone_note = (f"{zone_title}에서 확인된 매장은 {len(same_zone)}곳입니다. "
                 + ", ".join(f"{G.CAT.get(k, k)} {v}곳" for k, v in
                              sorted(zone_cnt.items(), key=lambda kv: -kv[1])[:4])
                 + ". 매장을 누르면 주소·영업시간·지도가 나옵니다.")

    ld_biz = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        "@id": SITE + url,
        "name": s["name"],
        "url": SITE + url,
        "description": desc,
        **({"telephone": tel} if tel else {}),
        **( {"address": {"@type": "PostalAddress", "streetAddress": addr, "addressLocality": s.get("zone") or "",
                         "addressRegion": s.get("region") or "", "addressCountry": "KR"}} if addr else {}),
        **( {"geo": {"@type": "GeoCoordinates", "latitude": s["lat"], "longitude": s["lng"]}}
            if s.get("lat") and s.get("lng") else {}),
        **( {"openingHoursSpecification": spec} if spec else {}),
        "areaServed": zone_title,
        "additionalType": "https://schema.org/ToyStore",
    }
    if s.get("url"):
        ld_biz["sameAs"] = [s["url"]]
    ld_crumb = G.breadcrumb_ld([("홈", "/"), ("동네별 성지", "/spot/"), (zone_title, zone_href), (s["name"], url)])
    ld_faq = {"@context": "https://schema.org", "@type": "FAQPage",
              "mainEntity": [{"@type": "Question", "name": q,
                              "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}

    body = f"""{G.crumb([("홈", "/"), ("동네별 성지", "/spot/"), (zone_title, zone_href), (s["name"], None)])}
<h1>{e(s['name'])} — {e(ctext)} 매장</h1>
<p class="lead">{e(' · '.join(x for x in (addr or zone_title, hours if hours != '영업시간 미확인' else '') if x))}</p>
<div class="stats">{stats_html}</div>
<div class="cta-stack">{''.join(acts)}</div>
<div class="sec">
<div class="sh"><h2>매장 정보</h2><span class="aside">{G.STORE_DATA_NOTE}</span></div>
<dl class="dl">{dl_html}</dl>
<div class="shop-act-g" style="margin-top:10px">{''.join(links)}</div>
<p class="cap">영업시간·휴무·재고는 매장 사정에 따라 바뀝니다. 방문 전 전화로 확인하세요.</p>
</div>

{story_html}

<div class="sec">
<div class="sh"><h2>{e(zone_title)}의 다른 매장</h2><span class="aside"><a href="{e(zone_href)}">전체 {len(same_zone)}곳</a></span></div>
<div class="grid">{same_html}</div>
<p class="cap">{e(zone_note)}</p>
</div>

<div class="sec">
<div class="sh"><h2>{e(ctext)} 살 때 같이 보는 최저가</h2><span class="aside"><a href="/deal/">전체 보기</a></span></div>
<div class="grid">{deal_html}</div>
</div>

<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
<div class="faq">{faq_html}</div>
</div>

<div class="sec">
<div class="sh"><h2>가까운 다른 동네 매장</h2><span class="aside"><a href="/spot/">전체 보기</a></span></div>
<div class="grid">{zone_html}</div>
</div>
"""
    short = G.zone_short(s.get("zone") or "")
    return G.page_shell(title, desc, SITE + url, body, jsonld=[ld_crumb, ld_biz, ld_faq], tab="spot",
                        og_img=G.OG_DEFAULT,
                        cta_href=map_href, cta_label=f"{short} 지도",
                        robots=("noindex,follow" if thin else "index,follow,max-image-preview:large"))


def render_stores(stores, zones, deals):
    global ALL_STORES, THIN_IDS
    ALL_STORES = list(stores)
    zone_by_name = {z["zone"]: z for z in zones}
    by_zone = {}
    for s in stores:
        by_zone.setdefault(s["zone"], []).append(s)
    made = 0
    THIN_IDS = set()
    for s in stores:
        z = zone_by_name.get(s["zone"])
        same_zone = sorted(by_zone.get(s["zone"], []), key=lambda x: x["name"])
        if ST.is_thin_store(s):
            THIN_IDS.add(s["id"])
        outdir = os.path.join(OUT, "spot", store_slug(s["id"]))
        os.makedirs(outdir, exist_ok=True)
        open(os.path.join(outdir, "index.html"), "w", encoding="utf-8").write(
            store_page(s, z, same_zone, zones, deals))
        made += 1
    print(f"  빈 매장(noindex·사이트맵 제외) {len(THIN_IDS)}곳")
    return made


ALL_STORES = []
THIN_IDS = set()


def all_stores_page(stores, zones):
    url = "/spot/all/"
    by_region = {}
    for s in stores:
        by_region.setdefault(s.get("region") or "기타", []).append(s)
    blocks = []
    for region in G.REGION_ORDER + [r for r in by_region if r not in G.REGION_ORDER]:
        rows = by_region.get(region) or []
        if not rows:
            continue
        rows.sort(key=lambda s: (s.get("zone") or "", s["name"]))
        items = "".join(
            f'<a href="/spot/{e(s["id"])}/">{e(s["name"])}'
            f'<span>{e(s.get("zone") or "")} · {e(cats_text(s))}</span></a>' for s in rows)
        blocks.append(f'<div class="sec"><div class="sh"><h2>{e(region)}</h2>'
                      f'<span class="aside">{len(rows)}곳</span></div><div class="grid">{items}</div></div>')
    title = f"전국 키덜트 매장 전체 목록 {len(stores):,}곳 — 가챠·피규어·레고·카드 | 키덜트드롭"
    desc = (f"가챠·피규어·레고·트레이딩카드를 파는 전국 오프라인 매장 {len(stores):,}곳을 지역별로 모두 적었습니다. "
            "매장마다 주소·영업시간·전화·지도 링크를 따로 정리했습니다.")
    body = f"""{G.crumb([("홈", "/"), ("동네별 성지", "/spot/"), ("전체 매장", None)])}
<h1>전국 키덜트 매장 전체 목록</h1>
<p class="lead">가챠·피규어·레고·카드 매장 {len(stores):,}곳을 지역별로 정리했습니다. 매장 이름을 누르면 주소·영업시간·지도가 나옵니다.</p>
<div class="stats">
<div class="s"><div class="k">매장</div><div class="v">{len(stores):,}<small>곳</small></div></div>
<div class="s"><div class="k">지역</div><div class="v">{len(by_region)}<small>개</small></div></div>
<div class="s"><div class="k">동네 페이지</div><div class="v">{len(zones)}<small>곳</small></div></div>
</div>
{''.join(blocks)}
<p class="cap">매장 정보는 카카오·구글 지도 검색 결과를 정리했습니다. 영업시간·영업 여부는 바뀔 수 있으니 방문 전 영업 여부 확인을 권장합니다.</p>
"""
    ld = [G.breadcrumb_ld([("홈", "/"), ("동네별 성지", "/spot/"), ("전체 매장", url)]),
          {"@context": "https://schema.org", "@type": "CollectionPage", "name": title,
           "url": SITE + url, "description": desc}]
    os.makedirs(os.path.join(OUT, "spot/all"), exist_ok=True)
    open(os.path.join(OUT, "spot/all/index.html"), "w", encoding="utf-8").write(
        G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab="spot",
                     cta_href=G.map_link(), cta_label="전체 지도"))
    return url


# ───────────────────────── 상품 허브(전체) ─────────────────────────
def group_hubs(bulk):
    """상품군별 허브 /p/lego/ 처럼. /deal/ 허브가 너무 길어지지 않게 나눕니다."""
    group_en = {
        "레고": "lego", "건프라": "gundam", "피규어": "figure", "가챠": "gacha",
        "카드": "card", "캐릭터": "char", "게임": "game", "PC 기어": "pc", "취미": "hobby",
    }
    by = {}
    for d in bulk:
        by.setdefault(d["group"], []).append(d)
    urls = []
    for g, items in by.items():
        en = group_en.get(g) or "etc"
        url = f"/p/{en}/"
        urls.append(url)
        if g == "카드":
            items = [d for d in items if not CARD_HUB_MISMATCH.search(d.get("label") or "")]
        items = sorted(items, key=lambda d: -len(d["malls"]))
        rows = "".join(
            f'<a href="/p/{e(d["slug"])}/">'
            + G.thumb_html(d["product"].get("thumb"), d["label"], 52)
            + f'<span><span class="n">{e(d["label"])}</span><span class="p">{won(d["low"])}부터</span>'
              f'<span class="c">{len(d["malls"])}곳 비교</span></span></a>'
            for d in items)
        title = f"{g} 최저가 비교 {len(items)}종 — 판매처별 가격 | 키덜트드롭"
        desc = (f"{g} {len(items)}종의 판매처별 가격을 한 페이지에 모았습니다. "
                f"배송비를 더한 최저가와 몰별 차이를 바로 볼 수 있습니다.")
        body = f"""{G.crumb([("홈", "/"), ("인기제품 최저가", "/deal/"), (g, None)])}
<h1>{e(g)} 최저가 비교</h1>
<p class="lead">{len(items)}종의 판매처 가격을 배송비 포함 금액으로 줄을 세웠습니다.</p>
<div class="stats">
<div class="s"><div class="k">제품</div><div class="v">{len(items)}<small>종</small></div></div>
<div class="s"><div class="k">판매처</div><div class="v">{sum(len(d['malls']) for d in items)}<small>곳</small></div></div>
<div class="s"><div class="k">가장 싼 곳</div><div class="v">{won(min(d['low'] for d in items))}</div></div>
</div>
<div class="pgrid">{rows}</div>
<p class="cap">가격은 각 제품 페이지에 적힌 확인 시각 기준입니다. 쿠폰·카드 할인에 따라 실제 결제 금액과 다를 수 있습니다.</p>
"""
        # 2026-12-28 GSC 제품 스니펫 경고(highPrice·offerCount 누락) 대응:
        # 12-27 정적 허브 패치로만 있던 ItemList JSON-LD 를 생성기에서도 그대로 만듭니다.
        # offers 값은 개별 상품 페이지(deal_page)와 같은 계산(차단 몰 제외·배송비 포함)을 씁니다.
        def _offer_vals(d):
            malls = [m for m in d["malls"]
                     if not G.AFF.blocked(m.get("url") or m.get("productUrl") or "")]
            if not malls:
                malls = d["malls"]
            lo = min(G.delivery_fee(m) + m["price"] for m in malls)
            hi = max(G.delivery_fee(m) + m["price"] for m in malls)
            return lo, hi, len(malls)
        ld_items = []
        for i, d in enumerate(items[:50], 1):
            lo, hi, cnt = _offer_vals(d)
            pu = f"{SITE}/p/{d['slug']}/"
            ld_items.append({
                "@type": "ListItem", "position": i, "url": pu, "name": d["label"],
                "item": {"@type": "Product", "name": d["label"], "url": pu,
                         "offers": {"@type": "AggregateOffer", "priceCurrency": "KRW",
                                    "lowPrice": lo, "highPrice": hi, "offerCount": cnt,
                                    "availability": "https://schema.org/InStock"}},
            })
        ld_il = {
            "@context": "https://schema.org", "@type": "ItemList",
            "@id": SITE + url + "#list", "name": f"{g} 최저가 비교",
            "numberOfItems": len(items),
            "itemListOrder": "https://schema.org/ItemListOrderAscending",
            "itemListElement": ld_items,
        }
        ld = [G.breadcrumb_ld([("홈", "/"), ("인기제품 최저가", "/deal/"), (g, url)]),
              {"@context": "https://schema.org", "@type": "CollectionPage", "name": title,
               "url": SITE + url, "description": desc},
              ld_il]
        os.makedirs(os.path.join(OUT, "p", en), exist_ok=True)
        open(os.path.join(OUT, "p", en, "index.html"), "w", encoding="utf-8").write(
            G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab="deal"))
    return urls


def deal_hub_all(curated, bulk, zones):
    url = "/deal/"
    deals = curated + bulk
    title = f"레고·피규어·카드 인기제품 최저가 비교 {len(deals):,}종 | 키덜트드롭"
    desc = (f"레고·건프라·피규어·카드·캐릭터 굿즈·PC 기어 {len(deals):,}종의 판매처별 가격을 한 페이지에 정리했습니다. "
            "배송비를 더한 최저가와 몰별 가격 차이를 바로 볼 수 있습니다.")
    by_group = {}
    for d in deals:
        by_group.setdefault(d["group"], []).append(d)
    order = ["레고", "건프라", "피규어", "가챠", "카드", "캐릭터", "게임", "PC 기어", "취미"]
    nav = "".join(f'<a href="#g-{e(g)}">{e(g)} {len(by_group[g]):,}</a>'
                  for g in order if g in by_group)
    blocks = []
    for g in order + [x for x in by_group if x not in order]:
        if g not in by_group:
            continue
        items = by_group[g]
        if g == "카드":
            items = [d for d in items if not CARD_HUB_MISMATCH.search(d.get("label") or "")]
        items = sorted(items, key=lambda d: -len(d["malls"]))
        rows = "".join(
            f'<a href="/{"p" if d.get("bulk") else "deal"}/{e(d["slug"])}/">'
            + G.thumb_html(d["product"].get("thumb"), d["label"], 52)
            + f'<span><span class="n">{e(G.short_label(d))}</span><span class="p">{won(d["low"])}부터</span>'
              f'<span class="c">{len(d["malls"])}곳 비교</span></span></a>'
            for d in items[:12])
        aside = f'{len(items):,}종'
        if len(items) > 12:
            en = {"레고": "lego", "건프라": "gundam", "피규어": "figure", "가챠": "gacha", "카드": "card",
                  "캐릭터": "char", "게임": "game", "PC 기어": "pc", "취미": "hobby"}.get(g)
            if en:
                aside = f'<a href="/p/{en}/">{len(items):,}종 전체 보기</a>'
        blocks.append(f'<div class="sec" id="g-{e(g)}"><div class="sh"><h2>{e(g)}</h2>'
                      f'<span class="aside">{aside}</span></div><div class="pgrid">{rows}</div></div>')
    body = f"""{G.crumb([("홈", "/"), ("인기제품 최저가", None)])}
<h1>인기제품 최저가 비교</h1>
<p class="lead">지금 실제로 많이 찾는 {len(deals):,}종을 판매처별 가격으로 비교했습니다.</p>
<div class="stats">
<div class="s"><div class="k">비교 제품</div><div class="v">{len(deals):,}<small>종</small></div></div>
<div class="s"><div class="k">모은 판매처</div><div class="v">{sum(len(d['malls']) for d in deals):,}<small>곳</small></div></div>
<div class="s"><div class="k">가격 기준</div><div class="v" style="font-size:13px">배송비 포함</div></div>
</div>
<div class="chips" style="margin-bottom:6px">{nav}</div>
{''.join(blocks)}
<p class="cap">가격은 각 제품 페이지에 적힌 확인 시각 기준입니다. 쿠폰·카드 할인에 따라 실제 결제 금액과 다를 수 있습니다.</p>
"""
    ld = [G.breadcrumb_ld([("홈", "/"), ("인기제품 최저가", "/deal/")]),
          {"@context": "https://schema.org", "@type": "CollectionPage", "name": title,
           "url": SITE + url, "description": desc}]
    open(os.path.join(OUT, "deal/index.html"), "w", encoding="utf-8").write(
        G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab="deal"))
    return len(deals)


def prune_orphan_store_pages(stores, dry=True):
    """DB(stores.json)에서 빠진 '개별 매장 페이지' 폴더만 정리합니다 (2026-12-31 신설).

    · 대상: /spot/<id>/index.html 이 있고 본문에 LocalBusiness JSON-LD가 있는 폴더 = 개별 매장 페이지
    · 제외: 동네 허브(seongsu·hongdae…), all, late-night, kuji-seoul, spot/index.html → 절대 건드리지 않음
    · dry=True 면 목록만 돌려주고 삭제하지 않습니다. 실행: python3 scripts/seo/gen_pages.py --prune
    """
    import shutil
    ids = {x.get("id") for x in stores}
    spot_dir = os.path.join(OUT, "spot")
    orphans = []
    if not os.path.isdir(spot_dir):
        return orphans
    for name in sorted(os.listdir(spot_dir)):
        d = os.path.join(spot_dir, name)
        f = os.path.join(d, "index.html")
        if not os.path.isdir(d) or name in ids or not os.path.exists(f):
            continue
        try:
            html_txt = open(f, encoding="utf-8", errors="replace").read()
        except Exception:
            continue
        if '"@type":"LocalBusiness"' not in html_txt:
            continue
        orphans.append(name)
        if not dry:
            shutil.rmtree(d, ignore_errors=True)
    return orphans
