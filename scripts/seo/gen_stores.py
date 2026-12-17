#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""지역별 성지 매장 정적 페이지 — /stores/

data/stores.json(전국 1,030곳 실데이터)을 권역·동네별로 정리해 크롤러가 읽을 수 있는
정적 HTML로 만듭니다. 각 매장은 /spot/{id}/ 페이지와 지도 탭으로 연결됩니다.

    python3 scripts/seo/gen_stores.py
"""
import os
import sys
import json
import collections

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gen_guide as G  # noqa: E402

SITE = G.SITE
UPDATED = G.UPDATED
CAT = {"figure": "피규어", "gacha": "가챠", "card": "카드", "lego": "레고",
       "kuji": "쿠지", "game": "게임", "tech": "전자"}
REGION_ORDER = ["서울", "경기", "인천", "부산", "대구", "대전", "광주", "울산", "세종",
                "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"]


def load():
    with open(os.path.join(G.ROOT, "data", "stores.json"), encoding="utf-8") as f:
        return json.load(f)["stores"]


def map_link(region="", zone=""):
    q = ["tab=map"]
    if region:
        q.append("area=" + region)
    if zone:
        q.append("zone=" + zone)
    return "/?" + "&".join(q)


def pick_rep(stores, n=8):
    """영업시간이 확인된 매장을 먼저, 그다음 카테고리를 고루 섞어 대표 매장을 고릅니다."""
    def score(s):
        return (0 if s.get("hours") else 1, 0 if s.get("tel") else 1, s.get("name") or "")
    seen, out = set(), []
    for s in sorted(stores, key=score):
        key = s.get("zone")
        if key in seen and len(out) < n:
            continue
        seen.add(key)
        out.append(s)
        if len(out) >= n:
            break
    return out


def page():
    stores = load()
    by_region = collections.defaultdict(list)
    for s in stores:
        by_region[s.get("region") or "기타"].append(s)
    regions = [r for r in REGION_ORDER if r in by_region]
    cats = collections.Counter(s.get("cat") for s in stores)
    total = len(stores)

    # 권역 요약 표
    rows = []
    for r in regions:
        ss = by_region[r]
        z = collections.Counter(s.get("zone") for s in ss)
        top = ", ".join(f"{name} {n}곳" for name, n in z.most_common(2))
        rows.append([r, f"{len(ss)}곳", top])
    summary = G.table(["권역", "매장 수", "매장이 많은 동네"], rows, 460)

    # 권역별 섹션
    blocks = []
    for r in regions:
        ss = by_region[r]
        zc = collections.Counter(s.get("zone") for s in ss)
        zone_chips = "".join(
            f'<a href="{map_link(r, zn)}">{zn} {n}</a>' for zn, n in zc.most_common(10))
        reps = pick_rep(ss, 8)
        trs = "".join(
            "<tr>"
            f'<td><a href="/spot/{s.get("id")}/">{G.e(s.get("name"))}</a></td>'
            f'<td>{G.e(s.get("zone"))}</td>'
            f'<td>{G.e(CAT.get(s.get("cat"), s.get("cat")))}</td>'
            f'<td>{G.e(s.get("hours") or "확인 필요")}</td>'
            "</tr>" for s in reps)
        blocks.append(f"""
<div class="sec" id="{r}">
<div class="sh"><h2>{r}</h2><span class="aside">{len(ss)}곳</span></div>
<div class="chips" style="margin-bottom:10px">{zone_chips}</div>
<div class="tblwrap"><table class="tbl" style="min-width:520px">
<thead><tr><th>대표 매장</th><th>동네</th><th>취급</th><th>영업시간</th></tr></thead>
<tbody>{trs}</tbody></table></div>
<p class="small" style="margin-top:8px"><a href="{map_link(r)}" style="font-weight:800;color:var(--kd-ink)">{r} 지도에서 열기 →</a></p>
</div>""")

    body = f"""
{G.crumb([("홈", "/"), ("지역별 성지 매장", None)])}
<h1>지역별 성지 매장 {total:,}곳</h1>
<p class="lead">키덜트드롭 지도에 등록된 전국 취미 매장 {total:,}곳을 권역·동네별로 정리했습니다. 서울 353곳, 경기 204곳, 부산 103곳 순으로 많고, 각 매장은 상세 페이지와 지도로 바로 이어집니다.</p>
{G.stat_row([("전국 매장", f"{total:,}곳"), ("권역", f"{len(regions)}곳"), ("매장이 가장 많은 곳", "서울 353곳"),
             ("가장 많은 취급", f"피규어 {cats.get('figure',0)}곳")])}
{summary}
<div class="chips" style="margin:6px 0 4px">
{''.join(f'<a class="chip" href="#{r}">{r} {len(by_region[r])}</a>' for r in regions)}
</div>
<p class="small">지역 이름을 누르면 아래 표로 이동합니다. 표의 매장 이름을 누르면 주소·영업시간·지도 링크가 있는 상세 페이지로 갑니다.</p>
{''.join(blocks)}
<div class="art" style="margin-top:26px">
<h2>이 목록은 이렇게 만들었습니다</h2>
<p>매장 정보는 공개된 가게 정보를 모아 정리한 것입니다. 이름·주소·취급 품목·영업시간을 같은 형식으로 맞추고, 확인이 안 되는 항목은 ‘확인 필요’로 적었습니다. 실제 영업시간과 휴무는 바뀔 수 있으니 방문 전에 매장에 확인하세요.</p>
<p>취급 품목은 피규어 {cats.get('figure',0)}곳, 가챠 {cats.get('gacha',0)}곳, 카드 {cats.get('card',0)}곳, 레고 {cats.get('lego',0)}곳, 쿠지 {cats.get('kuji',0)}곳, 게임 {cats.get('game',0)}곳, 전자·PC {cats.get('tech',0)}곳 순입니다. 한 매장이 여러 품목을 취급하면 대표 품목 하나로 분류했습니다.</p>
<h2>동네별로 보기</h2>
<p>같은 권역 안에서도 매장이 몰린 동네가 다릅니다. 서울은 홍대·연남·합정이 94곳으로 가장 많고, 용산 37곳, 서초·국전 34곳이 뒤를 잇습니다. 부산은 서면·부전이 48곳, 인천은 부평이 31곳, 대구는 동성로·중구가 39곳입니다.</p>
<p>하루 동선을 짜려면 동네별 성지 페이지가 낫습니다. 좌표로 계산한 도보 순서와 구간 거리까지 정리해 두었습니다.</p>
{G.links([("동네별 성지", "/spot/"), ("서울 성지 동선 가이드", "/guide/seoul-gacha-route/"), ("도보 코스 빌더", "/tools/route-builder/"), ("급매 레이더", "/radar/")])}
<p class="small">매장 정보 수정 요청은 kidultdrop.kr@gmail.com으로 보내 주세요. 확인 후 반영합니다.</p>
</div>
"""
    ld = [
        {"@context": "https://schema.org", "@type": "CollectionPage", "name": "지역별 성지 매장",
         "url": SITE + "/stores/", "inLanguage": "ko-KR",
         "description": f"전국 취미 매장 {total:,}곳을 권역·동네별로 정리한 목록"},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "홈", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "지역별 성지 매장", "item": SITE + "/stores/"}]},
        {"@context": "https://schema.org", "@type": "ItemList", "numberOfItems": total,
         "itemListElement": [
             {"@type": "ListItem", "position": i + 1, "name": s.get("name"),
              "url": f"{SITE}/spot/{s.get('id')}/"} for i, s in enumerate(store_flat(by_region, regions))]},
    ]
    return G.shell("지역별 성지 매장", f"전국 취미 매장 {total:,}곳을 서울·경기·부산·인천·대구·대전 등 권역별로 정리했습니다. 대표 매장의 영업시간·취급 품목과 지도 링크.",
                   SITE + "/stores/", body, jsonld=ld, og_type="website")


def store_flat(by_region, regions, cap=300):
    out = []
    for r in regions:
        for s in by_region[r]:
            out.append(s)
            if len(out) >= cap:
                return out
    return out


def main():
    G.GUIDE_LINKS = [(g["slug"], g["title"]) for g in G.GUIDES]
    G.write("stores/index.html", page())
    G.update_sitemap([("/stores/", "0.8", "weekly")])
    print("/stores/ 생성 완료")


if __name__ == "__main__":
    main()
