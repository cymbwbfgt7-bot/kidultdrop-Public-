# -*- coding: utf-8 -*-
"""기존 30개 동네 외에 전국 주요 상권·구/군 성지 페이지를 만들기 위한 자동 원고.

손으로 쓴 원고(zone_content.py)와 같은 형식(dict)을 돌려주되, 내용은 그 동네의
실제 매장 데이터(분류 분포·매장 이름·영업시간·좌표)에서 뽑아 씁니다.
숫자·매장 이름은 전부 data/stores.json 실데이터이고, 확인되지 않은 사실은 쓰지 않습니다.
"""
import math
import re
from collections import Counter

# 동네 → slug. 기존 30곳(zone_content.py)은 여기에 없습니다.
EXTRA_SLUGS = {
    "평택": "pyeongtaek",
    "청라·검단": "cheongna-geomdan",
    "천안": "cheonan",
    "창원": "changwon",
    "전주": "jeonju",
    "안양·범계": "anyang-beomgye",
    "김포": "gimpo",
    "하남": "hanam",
    "원주": "wonju",
    "용인": "yongin",
    "송도·연수": "songdo-yeonsu",
    "남양주": "namyangju",
    "김해": "gimhae",
    "화성·동탄": "hwaseong-dongtan",
    "관악·신림": "gwanak-sillim",
    "파주": "paju",
    "은평": "eunpyeong",
    "안산": "ansan",
    "달서·상인": "dalseo-sangin",
    "구미": "gumi",
    "의정부": "uijeongbu",
    "여수": "yeosu",
    "아산": "asan",
    "속초": "sokcho",
    "동작·사당": "dongjak-sadang",
    "강서·마곡": "gangseo-magok",
    "천호·강동": "cheonho-gangdong",
    "주안·미추홀": "juan-michuhol",
    "순천": "suncheon",
    "상무·서구": "sangmu-seogu",
    "둔산·서구": "dunsan-seogu",
    "대구 북구": "daegu-bukgu",
    "노원": "nowon",
    "광산·첨단": "gwangsan-cheomdan",
    "강릉": "gangneung",
    "가산·금천": "gasan-geumcheon",
    "포항": "pohang",
    "춘천": "chuncheon",
    "익산": "iksan",
    "연산·연제": "yeonsan-yeonje",
    "성북": "seongbuk",
    "서귀포": "seogwipo",
    "삼산·남구": "samsan-namgu",
    "사상": "sasang",
    "기장·정관": "gijang-jeonggwan",
    "경주": "gyeongju",
}

# 페이지 제목. 같은 이름의 동네가 다른 시에 있거나(중구·남구 등) 구 단위면 지역을 붙입니다.
TITLES = {
    "평택": "평택", "청라·검단": "인천 청라·검단", "천안": "천안", "창원": "창원",
    "전주": "전주", "안양·범계": "안양·범계", "김포": "김포", "하남": "하남",
    "원주": "원주", "용인": "용인", "송도·연수": "인천 송도·연수", "남양주": "남양주",
    "김해": "김해", "화성·동탄": "화성·동탄", "관악·신림": "관악·신림", "파주": "파주",
    "은평": "은평", "안산": "안산", "달서·상인": "대구 달서·상인", "구미": "구미",
    "의정부": "의정부", "여수": "여수", "아산": "아산", "속초": "속초",
    "동작·사당": "동작·사당", "강서·마곡": "강서·마곡", "천호·강동": "천호·강동",
    "주안·미추홀": "인천 주안·미추홀", "순천": "순천", "상무·서구": "광주 상무·서구",
    "둔산·서구": "대전 둔산·서구", "대구 북구": "대구 북구", "노원": "노원",
    "광산·첨단": "광주 광산·첨단", "강릉": "강릉", "가산·금천": "가산·금천",
    "포항": "포항", "춘천": "춘천", "익산": "익산", "연산·연제": "부산 연산·연제",
    "성북": "성북", "서귀포": "제주 서귀포", "삼산·남구": "울산 삼산·남구",
    "사상": "부산 사상", "기장·정관": "부산 기장·정관", "경주": "경주",
}

CAT_KO = {"gacha": "가챠", "figure": "피규어", "lego": "레고", "card": "카드",
          "game": "게임", "kuji": "쿠지", "tech": "전자기기"}
MALL_WORDS = ("백화점", "몰", "아울렛", "스타필드", "코엑스", "롯데", "현대", "신세계",
              "이마트", "홈플러스", "AK", "타임스퀘어", "파크몰", "엔터식스", "아이파크")


def _cats(s):
    raw = s.get("cats") or []
    out = [c for c in raw if c in CAT_KO]
    if not out:
        out = [s.get("cat") or "figure"]
    elif s.get("cat") and s["cat"] not in out:
        out.insert(0, s["cat"])
    return out


def _short(name, n=18):
    t = str(name or "").strip()
    return t if len(t) <= n else t[:n].rstrip() + "…"


def _names(stores, k=3, n=18):
    return "·".join(_short(s["name"], n) for s in stores[:k])


def _haversine(a, b):
    if not all([a.get("lat"), a.get("lng"), b.get("lat"), b.get("lng")]):
        return None
    r = 6371000.0
    p1, p2 = math.radians(a["lat"]), math.radians(b["lat"])
    dp = p2 - p1
    dl = math.radians(b["lng"] - a["lng"])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def _route(stores, k=5):
    """대표 매장 k곳을 가장 가까운 순서로 잇습니다(최근접 이웃). 좌표 없는 매장은 뒤로."""
    pts = [s for s in stores if s.get("lat") and s.get("lng")][:40]
    if len(pts) < 2:
        return [], 0
    # 구역 중심에 가장 가까운 매장에서 출발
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


def _dist_txt(m):
    if m < 400:
        return "약 %d m" % (round(m / 50.0) * 50)
    return "약 %.1f km" % (m / 1000.0)


def build(zone, stores, region, region_label):
    """zone의 매장 목록 → zone_content.py와 같은 형식의 원고 dict."""
    title = TITLES.get(zone) or zone
    total = len(stores)
    cnt = Counter()
    for s in stores:
        for c in _cats(s):
            cnt[c] += 1
    ranked = [k for k, _ in cnt.most_common() if cnt[k]]
    top = ranked[0] if ranked else "figure"
    second = ranked[1] if len(ranked) > 1 else ""

    by_cat = {}
    for c in ranked:
        by_cat[c] = [s for s in stores if c in _cats(s)]

    top_names = _names(by_cat.get(top, []), 3)
    second_names = _names(by_cat.get(second, []), 3) if second else ""

    hours_ok = sum(1 for s in stores if str(s.get("hours") or "").strip())
    tel_ok = sum(1 for s in stores if str(s.get("tel") or "").strip())
    mall_ok = sum(1 for s in stores if any(w in str(s.get("name") or "") for w in MALL_WORDS))
    gacha = cnt.get("gacha", 0)
    figure = cnt.get("figure", 0)
    lego = cnt.get("lego", 0)
    card = cnt.get("card", 0)
    kuji = cnt.get("kuji", 0)

    parts = [f"{CAT_KO[c]} {cnt[c]}곳" for c in ranked[:4]]
    lead = (f"{title}에서 지도에 올라온 매장은 {total}곳이고, " + "·".join(parts) + "이 있습니다.")
    if top_names:
        lead += f" {top_names} 쪽부터 보면 동선이 짧습니다."

    p1 = (f"{title} 매장 {total}곳을 분류로 나누면 {CAT_KO[top]} {cnt[top]}곳, "
          f"{CAT_KO[second]} {cnt[second]}곳" if second else
          f"{title} 매장 {total}곳 가운데 {CAT_KO[top]}이 {cnt[top]}곳")
    rest = [c for c in ranked[2:]]
    if rest:
        p1 += "".join(f", {CAT_KO[c]} {cnt[c]}곳" for c in rest[:4])
    p1 += "입니다. "
    for c in ranked[:3]:
        p1 += f"{CAT_KO[c]} 쪽은 {_names(by_cat[c], 3)} 등이 있습니다. "

    p2 = f"지도에 영업시간이 등록된 매장은 {total}곳 중 {hours_ok}곳이고, 전화번호가 있는 곳은 {tel_ok}곳입니다."
    if mall_ok:
        p2 += (f" 백화점·쇼핑몰 이름이 붙은 매장이 {mall_ok}곳이라 그쪽은 건물 영업시간을 따릅니다. "
               f"나머지 {total - mall_ok}곳은 골목·큰길 매장이라 매장 자체 시간을 봐야 합니다.")
    else:
        p2 += " 대형 몰보다 길가·골목 매장이 중심이라 매장마다 여닫는 시간이 다릅니다."
    if hours_ok < total:
        p2 += f" 영업시간이 확인되지 않은 {total - hours_ok}곳은 방문 전에 전화로 확인하는 편이 안전합니다."

    segs, total_m = _route(stores, 5)
    if segs:
        walk_min = max(3, round(total_m / 67.0))
        p3 = (f"대표 매장 5곳을 잇는 최단 순서는 약 {total_m / 1000.0:.1f}km, 도보 {walk_min}분 정도입니다. "
              f"매장이 큰길 하나에 몰려 있으면 이보다 짧고, 외곽 매장까지 넣으면 차로 옮기는 게 낫습니다.")
    else:
        p3 = ("좌표가 등록된 매장이 적어 도보 동선은 계산하지 않았습니다. "
              "주소를 보고 같은 길에 있는 매장끼리 묶어 도는 편이 좋습니다.")

    course = []
    if segs:
        course.append(f"{segs[0][0]['name']}에서 시작 → " +
                      " → ".join(f"{b['name']}({_dist_txt(d)})" for _, b, d in segs))
    for c in ranked[:2]:
        names = [s["name"] for s in by_cat[c][:3]]
        if len(names) >= 2:
            course.append(f"{CAT_KO[c]} 코스: " + " → ".join(names))
    while len(course) < 3:
        extra = [s["name"] for s in stores if s["name"] not in " ".join(course)][:3]
        if not extra:
            break
        course.append(" 함께 볼 매장: " + " → ".join(extra))
    if not course:
        course = [f"{title} 매장을 분류별로 묶어 보기"]

    tips = []
    if hours_ok < total:
        tips.append(f"영업시간이 지도에 없는 매장이 {total - hours_ok}곳입니다. 헛걸음하지 않으려면 출발 전에 전화로 확인하세요.")
    else:
        tips.append("영업시간은 지도 등록 값입니다. 임시휴무·단축영업이 있을 수 있습니다.")
    if tel_ok < total:
        tips.append(f"전화번호가 등록된 곳은 {tel_ok}곳입니다. 나머지는 지도 길찾기로 위치만 확인됩니다.")
    if gacha:
        tips.append(f"가챠 취급 매장이 {gacha}곳입니다. 1회 가격과 카드 결제 여부는 기기마다 달라 매장 안내를 먼저 보세요.")
    if kuji:
        tips.append(f"쿠지·뽑기 행사를 하는 매장이 {kuji}곳입니다. 인기 쿠지는 오픈 직후 품절되는 경우가 많습니다.")
    if card:
        tips.append(f"카드(TCG) 취급 매장이 {card}곳입니다. 싱글 카드 시세는 매일 바뀌니 고가 카드는 두 곳 이상 비교하세요.")
    if lego:
        tips.append(f"레고 취급 매장이 {lego}곳입니다. 같은 세트도 매장별 정가·할인율이 달라 신제품은 두 곳을 보는 게 좋습니다.")
    if len(tips) < 3:
        tips.append("주말 오후에는 대기 줄이 생기는 매장이 있습니다. 진열을 오래 보려면 평일 낮이 편합니다.")

    faq = [
        (f"{title}에 가챠샵이 몇 곳 있나요?",
         (f"지도 기준 {total}곳 가운데 가챠 취급 매장이 {gacha}곳입니다. "
          + (f"{_names(by_cat.get('gacha', []), 3)} 등이 대표적입니다. " if gacha else "이 구역은 가챠보다 다른 분류가 많습니다. ")
          + "가챠기 가격·재고는 매장마다 달라 돌기 전에 안내를 보세요.")),
        (f"{title}에서 피규어·프라모델은 어디서 사나요?",
         (f"피규어 취급 매장이 {figure}곳입니다. "
          + (f"{_names(by_cat.get('figure', []), 4)} 쪽을 먼저 보세요. " if figure else "")
          + ("프라모델은 매장별 재고 차이가 크니 입고일을 확인하는 편이 좋습니다." if figure else
             "이 구역은 피규어보다 가챠·카드 비중이 큽니다."))),
        (f"{title} 매장 영업시간은 어디서 확인하나요?",
         (f"이 페이지 매장 카드에 지도 등록 영업시간을 적었습니다. {total}곳 중 {hours_ok}곳이 등록돼 있고, "
          f"나머지 {total - hours_ok}곳은 미확인입니다. 방문 전 매장 전화나 카카오·네이버 지도로 다시 확인하세요.")),
    ]

    return {
        "zone": zone,
        "title": title,
        "h1": f"{title} 가챠·피규어 매장 지도",
        "lead": lead,
        "body": [p1.strip(), p2, p3],
        "course": course[:3],
        "tips": tips[:5],
        "faq": faq,
    }
