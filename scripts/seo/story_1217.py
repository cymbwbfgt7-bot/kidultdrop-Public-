# -*- coding: utf-8 -*-
"""2026-12-17 구글봇·애드센스 대응 — /p/ 상품·/spot/ 매장 페이지 고유 해설 문단.

왜 있나:
  /p/ 페이지가 '몰 가격표 + 제휴 링크'만 있으면 애드센스 심사에서 '가치가 별로 없는
  콘텐츠(thin affiliate bridge)'로 읽힙니다. /spot/ 매장 페이지도 영업시간·설명이 비어
  있으면 템플릿 복제로 보입니다. 여기서는 **이미 가지고 있는 실데이터**(판매처 수·최저/
  중앙/최고가·배송비·같은 그룹 대안 상품·좌표로 계산한 매장 간 거리·영업시간 파싱·권역
  매장 수·지도 평점)만으로 상품·매장마다 다른 문단을 만듭니다.

원칙:
  · 확인되지 않은 사실(단종·정품 여부·주차 가능 여부 등)은 단정하지 않고, 데이터에 있는
    것만 숫자로 적고 나머지는 '확인 방법'으로 안내합니다.
  · 문장 구조는 상품군·가격대·판매처 수·해시로 돌려 씁니다(같은 문장 500장 복사 방지).
"""
import hashlib
import html
import math
import re


def e(s):
    return html.escape(str(s or ""), quote=True)


def won(n):
    try:
        return f"{int(round(float(n))):,}원"
    except Exception:  # noqa: BLE001
        return "-"


def polish(t):
    """'71,920원는'·'3,000원가'처럼 숫자 뒤 조사가 틀어지는 것을 바로잡습니다."""
    t = re.sub(r"(\d[\d,]*원)가", r"\1이", t)
    t = re.sub(r"(\d[\d,]*원)는", r"\1은", t)
    t = re.sub(r"(\d[\d,]*원)를", r"\1을", t)
    t = re.sub(r"(\d[\d,]*원)와", r"\1과", t)
    t = re.sub(r"(\d[\d,]*원)로", r"\1으로", t)
    return t


def _h(key):
    return int(hashlib.md5(str(key).encode("utf-8")).hexdigest()[:8], 16)


def pick(key, opts):
    return opts[_h(key) % len(opts)]


# ─────────────────────────── 공통 파싱 ───────────────────────────
def spec(desc, limit=10):
    """상품 설명 문자열 → {항목: 값}. gen_pages.spec_pairs 와 같은 규칙을 가볍게 다시 씁니다."""
    out = {}
    t = str(desc or "").strip()
    if not t or t.startswith("가격비교 사이트"):
        return out
    for tok in re.split(r"[/|]", t):
        tok = tok.strip()
        if not tok or len(tok) > 44:
            continue
        if ":" in tok:
            k, v = tok.split(":", 1)
            k, v = k.strip(), v.strip()
            if k and v and k not in ("색상",):
                out.setdefault(k, v[:26])
        if len(out) >= limit:
            break
    return out


def fee_of(m):
    d = str(m.get("delivery") or "")
    if "무료" in d:
        return 0
    mm = re.search(r"([\d,]+)\s*원", d)
    return int(mm.group(1).replace(",", "")) if mm else 0


def total_of(m):
    return fee_of(m) + int(m["price"])


def _int(txt):
    m = re.search(r"([\d,]+)", str(txt or ""))
    return int(m.group(1).replace(",", "")) if m else 0


def _short(label, n=34):
    s = str(label or "")
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


def haversine(a, b):
    if not all([a.get("lat"), a.get("lng"), b.get("lat"), b.get("lng")]):
        return None
    r = 6371000.0
    p1, p2 = math.radians(a["lat"]), math.radians(b["lat"])
    dp = p2 - p1
    dl = math.radians(b["lng"] - a["lng"])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def dist_txt(m):
    if m is None:
        return ""
    if m < 40:
        return "같은 건물권"
    if m < 1000:
        return "직선 약 %dm" % (int(round(m / 10.0) * 10))
    return "직선 약 %.1fkm" % (m / 1000.0)


GROUP_CAT = {"레고": "lego", "건프라": "gundam", "피규어": "figure", "가챠": "gacha",
             "카드": "card", "캐릭터": "char", "게임": "game", "PC 기어": "pc", "취미": "hobby"}

STORE_CAT = {"gacha": "가챠·캡슐토이", "figure": "피규어·프라모델", "lego": "레고·블록",
             "card": "트레이딩카드", "kuji": "쿠지·이치방쿠지", "game": "게임·게임샵",
             "tech": "전자기기·취미기어"}
STORE_GENRE = {"character": "캐릭터·굿즈", "gacha": "가챠·캡슐토이", "figure": "피규어",
               "card": "TCG·트레이딩카드", "lego": "레고", "kuji": "쿠지", "toy": "완구",
               "game": "게임", "tech": "전자기기", "boardgame": "보드게임"}


# ═══════════════════════════ /p/ 상품 페이지 ═══════════════════════════
def _parts_rank(group, all_deals, mine):
    """같은 그룹에서 '조각수'가 확인된 상품들 사이의 순위(많은 순)."""
    vals = []
    for x in all_deals:
        if x.get("group") != group:
            continue
        sp = spec((x.get("product") or {}).get("description"))
        v = _int(sp.get("조각수"))
        if v:
            vals.append((v, x["slug"]))
    if not mine or len(vals) < 6:
        return None
    vals.sort(reverse=True)
    rank = [i for i, (v, slug) in enumerate(vals) if slug == mine["slug"]]
    if not rank:
        return None
    return rank[0] + 1, len(vals)


def _price_band_sentence(low):
    if low < 20000:
        return pick(low, ["2만 원 아래로, 부담 없이 한 번 사 보는 가격대입니다.",
                          "2만 원이 안 되는 값이라 처음 사는 사람도 손이 가는 구간입니다.",
                          "2만 원 미만 구간이라 값을 크게 부담하지 않고 고를 수 있습니다."])
    if low < 50000:
        return pick(low, ["2만~5만 원대라 선물 예산으로도 자주 비교되는 구간입니다.",
                          "2만~5만 원 사이, 선물·소소한 덕질 지출로 많이 견주는 가격입니다.",
                          "2만~5만 원대에 걸쳐 있어 같은 그룹 안에서도 경쟁이 치열한 구간입니다."])
    if low < 150000:
        return pick(low, ["5만~15만 원대라 수집용으로 한 번 더 따져 보게 되는 가격입니다.",
                          "5만~15만 원 구간이라 쿠폰·카드 할인까지 보고 고르는 값입니다.",
                          "5만~15만 원대여서 몰별 차액을 확인할수록 이득이 큰 구간입니다."])
    return pick(low, ["15만 원 이상이라 구매 전 판매처별 차액을 크게 보고 고르는 게 좋은 구간입니다.",
                      "15만 원을 넘는 값이라 한 곳만 보고 사면 차액이 크게 날 수 있습니다.",
                      "15만 원 이상대여서 배송비·카드 할인까지 더해 비교하는 편이 안전합니다."])


def _identity(d, sp, group, all_deals, low):
    lab = d["label"]
    out = []
    if group == "레고":
        series = sp.get("시리즈")
        out.append(f"{lab} — 레고 {series} 라인 세트입니다." if series else f"{lab} — 레고 블록 세트입니다.")
        pr = _parts_rank(group, all_deals, d)
        myp = _int(sp.get("조각수"))
        if pr and myp:
            pos, tot = pr
            if pos <= max(2, tot // 4):
                out.append(f"조각 수 {myp:,}개는 같은 레고 {tot}종 가운데 {pos}번째로 많은 편입니다.")
            elif pos >= tot - max(2, tot // 4):
                out.append(f"조각 수 {myp:,}개는 같은 레고 {tot}종 가운데 {pos}번째로 적은 편입니다.")
            else:
                out.append(f"조각 수 {myp:,}개는 같은 레고 {tot}종 가운데 {pos}번째, 중간권입니다.")
        elif myp:
            out.append(f"조각 {myp:,}개짜리 세트입니다.")
        age = sp.get("대상연령")
        if age:
            out.append(f"표기 대상연령은 {age}입니다.")
    elif group == "건프라":
        grade = re.search(r"\b(HG|RG|MG|PG|SD|EG)\b", lab)
        sc = re.search(r"1/\d+", lab)
        seg = []
        if grade:
            seg.append(f"{grade.group(1)} 등급")
        if sc:
            seg.append(f"{sc.group(0)} 스케일")
        out.append(f"{lab} — " + ("·".join(seg) if seg else "프라모델 키트") + "입니다.")
        out.append(pick(lab, ["조립 전 런너 상태와 데칼 시트 포함 여부가 값을 가릅니다.",
                              "같은 등급이라도 재판·초판에 따라 가격이 붙기도 합니다.",
                              "미조립 키트인지 도색·조립 완성품인지에 따라 값이 크게 갈립니다."]))
    elif group == "피규어":
        sc = re.search(r"1/\d+", lab)
        out.append(f"{lab} — " + (f"{sc.group(0)} 스케일 피규어입니다." if sc else "피규어 상품입니다."))
        hgt = re.search(r"(\d{2,3})\s*(cm|mm)", lab + " " + str((d.get("product") or {}).get("description") or ""))
        if hgt:
            out.append(f"크기 표기는 {hgt.group(0).replace(' ', '')}입니다.")
        out.append(pick(lab, ["경품(프라이즈)과 정식 판매분은 마감·가격이 달라 상품명의 브랜드를 먼저 봅니다.",
                              "미개봉·개봉·전시품 여부가 중고 시세를 크게 가릅니다.",
                              "사진만으로는 크기를 가늠하기 어려워 높이(cm) 표기를 함께 보는 게 좋습니다."]))
    elif group == "카드":
        packs = re.search(r"(\d+)\s*(팩|박스|매|입)", lab)
        out.append(pick(lab + "c1", [f"{lab} — 트레이딩카드 상품입니다.",
                                      f"{lab} — 카드·TCG 카테고리에 묶여 있는 상품입니다.",
                                      f"{lab} — 카드류로 분류된 상품입니다."]))
        if packs:
            out.append(f"수량 표기는 '{packs.group(0)}'입니다. 낱장 1장 가격과 헷갈리면 안 됩니다.")
        out.append(pick(lab + "c2", ["한글판·일본판·영어판은 카드 풀과 시세가 다릅니다.",
                                      "언어판(한글·일본·영어)에 따라 카드 풀과 시세가 갈립니다.",
                                      "같은 카드라도 한글판·일본판·영어판의 값이 다릅니다."]))
    elif group == "게임":
        plat = re.search(r"스위치|닌텐도|PS5|PS4|플레이스테이션|PC|XBOX", lab, re.I)
        out.append(pick(lab + "g1", [f"{lab} — " + (f"{plat.group(0)} 기종 타이틀입니다." if plat else "게임 소프트웨어 상품입니다."),
                                      f"{lab} — " + (f"{plat.group(0)}용 타이틀입니다." if plat else "게임 카테고리 상품입니다."),
                                      f"{lab} — " + (f"{plat.group(0)}에서 도는 타이틀입니다." if plat else "게임 소프트웨어로 분류됩니다.")])
                   + " 같은 이름이라도 기종이 다르면 호환되지 않습니다.")
        out.append(pick(lab, ["다운로드 코드 상품은 계정 지역을 타므로 패키지인지 코드인지 확인하세요.",
                              "한글 지원 여부가 판매처마다 다르게 적혀 있는 경우가 있습니다.",
                              "지역코드(북미·일판)에 따라 dlc 적용이 갈립니다."]))
    elif group == "가챠":
        out.append(pick(lab + "k1", [f"{lab} — 가챠·캡슐 계열 상품입니다.",
                                      f"{lab} — 캡슐·가챠 라인으로 분류된 상품입니다.",
                                      f"{lab} — 뽑기·캡슐 카테고리에 속하는 상품입니다."]))
        out.append(pick(lab, ["랜덤 1개와 전 종 세트는 가격 차이가 커서 수량 표기를 먼저 봅니다.",
                              "원하는 등급이 정해져 있다면 낱개로 사는 편이 결과적으로 쌉니다.",
                              "캡슐 크기(32mm·50mm 등)에 따라 호환되는 기계가 다릅니다."]))
    elif group == "PC 기어":
        out.append(pick(lab + "p1", [f"{lab} — PC 주변기기 상품입니다.",
                                      f"{lab} — PC 기어 카테고리 상품입니다.",
                                      f"{lab} — PC 주변기기로 묶여 있는 상품입니다."]))
        out.append(pick(lab, ["정식 수입품과 병행수입품은 AS 기간이 다릅니다.",
                              "축·배열·연결 방식(유선/무선)이 상품명에 다 적혀 있는지 확인하세요.",
                              "리퍼·벌크 상품이 섞여 있어 구성품 목록을 봐야 합니다."]))
    else:
        out.append(f"{lab} — {group or '취미'} 상품입니다.")
        sl = " · ".join(f"{k} {v}" if k else v for k, v in list(sp.items())[:3])
        if sl:
            out.append(f"확인된 스펙은 {sl}입니다.")
    out.append(_price_band_sentence(low))
    return " ".join(out)


def deal_story(d, ms, all_deals):
    """/p/, /deal/ 상품 페이지에 넣는 '구매 해설' 문단 + 체크리스트."""
    p = d.get("product") or {}
    group = d.get("group") or ""
    lab = d["label"]
    slug = d["slug"]
    sp = spec(p.get("description"))
    tots = sorted(total_of(m) for m in ms)
    n = len(ms)
    low, high = tots[0], tots[-1]
    med = tots[len(tots) // 2]
    diff = high - low
    pct = int(round(diff / low * 100)) if low else 0
    fees = [fee_of(m) for m in ms]
    freem = [m for m in ms if fee_of(m) == 0]
    paid = [m for m in ms if fee_of(m) > 0]
    low_names = [m["name"] for m in ms if total_of(m) == low]

    # 1) 상품 정체
    p1 = _identity(d, sp, group, all_deals, low)

    # 2) 가격 구조
    s_open = pick(slug + "a", [
        f"판매처 {n}곳을 배송비까지 더해 줄 세우면 최저 {won(low)}, 중앙값 {won(med)}, 최고 {won(high)}입니다.",
        f"지금 잡힌 {n}곳을 배송비 포함 총액으로 정리하면 {won(low)}부터 {won(high)}까지입니다(중앙값 {won(med)}).",
        f"같은 상품을 {n}곳에서 확인했고, 배송비를 더한 총액은 최저 {won(low)}·중앙값 {won(med)}·최고 {won(high)}으로 갈립니다.",
    ])
    if diff:
        s_diff = pick(slug + "b", [
            f"가장 싼 곳과 가장 비싼 곳의 차이는 {won(diff)}(최저가의 {pct}%)입니다.",
            f"같은 상품인데도 몰에 따라 {won(diff)}까지 벌어집니다. 최저가 대비 {pct}% 차이입니다.",
            f"최저가와 최고가 차액은 {won(diff)}로, 최저가의 {pct}% 수준입니다.",
        ])
    else:
        s_open = ""
        s_diff = f"{n}곳 모두 배송비 포함 {won(low)}으로 같습니다. 어느 판매처를 골라도 총액은 같습니다."
    if not paid:
        s_fee = pick(slug + "c", [f"{n}곳 모두 무료배송이라 상품가만 비교하면 됩니다.",
                                  f"배송비가 붙는 곳이 없어 표의 금액이 그대로 결제 금액입니다.",
                                  f"전 판매처가 무료배송 조건이라 배송비 역전은 없습니다."])
    elif not freem:
        s_fee = pick(slug + "c", [f"{n}곳 모두 배송비가 붙습니다(최대 {won(max(fees))}). 상품가만 낮은 곳이 총액에서 밀릴 수 있습니다.",
                                  f"무료배송 판매처가 없어 " + (f"배송비 {won(min(fees))}이" if min(fees) == max(fees) else f"배송비 {won(min(fees))}~{won(max(fees))}가") + " 총액에 더해집니다.",
                                  f"배송비가 전부 붙는 상품이라 상품가 순서와 총액 순서가 달라질 수 있습니다."])
    else:
        s_fee = pick(slug + "c", [
            f"무료배송은 {len(freem)}곳이고, 나머지 {len(paid)}곳은 배송비 {won(min(fees))}~{won(max(fees))}가 붙습니다.",
            f"{len(freem)}곳은 배송비가 없고 {len(paid)}곳은 배송비가 붙어, 상품가 차이가 총액에서 뒤집히는 경우가 생깁니다.",
            f"배송비 없는 곳이 {len(freem)}곳, 있는 곳이 {len(paid)}곳입니다. 배송비까지 더해야 순위가 맞습니다.",
        ])
    s_tie = ""
    if len(low_names) > 1:
        names = ", ".join(low_names[:3])
        s_tie = pick(slug + "d", [f"최저가 {won(low)}는 {names} {len(low_names)}곳이 같은 금액입니다.",
                                  f"{names} 등 {len(low_names)}곳이 {won(low)}으로 공동 최저입니다.",
                                  f"가장 싼 금액 {won(low)}이 {len(low_names)}곳에서 겹칩니다({names})."])
    p2 = " ".join(x for x in (s_open, s_diff, s_fee, s_tie) if x)

    # 3) 같은 그룹 안에서의 위치 + 대안
    same = [x for x in all_deals if x.get("group") == group and x.get("slug") != slug]

    def low_of(x):
        return min(total_of(m) for m in x["malls"]) if x.get("malls") else 0

    cheaper = sorted([x for x in same if low_of(x) and low_of(x) < low], key=low_of, reverse=True)
    pricier = sorted([x for x in same if low_of(x) > low], key=low_of)
    if same:
        rank = len(cheaper) + 1
        s_rank = pick(slug + "e", [
            f"같은 {group} {len(same) + 1}종 안에서 {rank}번째로 저렴합니다.",
            f"{group} {len(same) + 1}종 중 가격 순서로는 {rank}번째입니다.",
            f"{group} 카테고리 {len(same) + 1}종을 값순으로 세우면 이 상품이 {rank}번째입니다.",
        ])
    else:
        s_rank = ""
    s_cheap = s_price = ""
    if cheaper:
        c = cheaper[0]
        gap = low - low_of(c)
        s_cheap = pick(slug + "f", [
            f"{won(gap)} 아끼려면 {_short(c['label'])} — {won(low_of(c))}({len(c['malls'])}곳 비교)를 함께 보세요.",
            f"한 단계 아래로 내려가면 {_short(c['label'])} — {won(low_of(c))}, 판매처 {len(c['malls'])}곳. 지금 상품보다 {won(gap)} 쌉니다.",
            f"예산을 {won(gap)} 줄이면 {_short(c['label'])} — {won(low_of(c))}에서 잡힙니다.",
        ])
    if pricier:
        h = pricier[0]
        gap = low_of(h) - low
        s_price = pick(slug + "g", [
            f"{won(gap)} 차이로 바로 위는 {_short(h['label'])} — {won(low_of(h))}입니다.",
            f"한 단계 위로는 {_short(h['label'])} — {won(low_of(h))}. 지금보다 {won(gap)} 비쌉니다.",
            f"{won(gap)}을 더 보태면 {_short(h['label'])} — {won(low_of(h))}까지 올라갑니다.",
            f"바로 위 가격대는 {_short(h['label'])} — {won(low_of(h))}(+{won(gap)})입니다.",
        ])
    if not cheaper and same:
        s_cheap = f"지금 이 {group} 그룹에서 확인된 가장 낮은 가격입니다."
    p3 = " ".join(x for x in (s_rank, s_cheap, s_price) if x)

    # 4) 구매 전 체크포인트
    oc = _int(p.get("offerCount"))
    s_oc = ""
    if oc and oc > n:
        s_oc = pick(slug + "h", [
            f"가격비교 카탈로그에는 {oc}곳이 등록돼 있는데 이 페이지에는 가격이 잡힌 {n}곳만 적었습니다. 나머지 {oc - n}곳은 실시간 검색에서 확인할 수 있습니다.",
            f"이 페이지에 적힌 건 확인 시점에 값이 잡힌 {n}곳입니다. 카탈로그 등록은 {oc}곳이라 {oc - n}곳이 더 있습니다.",
            f"카탈로그 기준 {oc}곳 중 {n}곳만 가격이 확인됐습니다. 나머지는 검색 화면에서 실시간으로 봐야 합니다.",
        ])
    s_hist = ""
    try:
        import gen_pages as G  # 순환 import 는 함수 안에서만
        hist = G.hist_for(p.get("sku"))
    except Exception:  # noqa: BLE001
        hist = []
    if len(hist) >= 2:
        best = min(hist, key=lambda r: r.get("low") or 10 ** 9)
        b = best.get("low") or 0
        if b and b < low:
            s_hist = f"키덜트드롭이 기록한 가장 낮은 값은 {won(b)}({best.get('d')})이고, 지금은 그보다 {won(low - b)} 높습니다."
        elif b:
            s_hist = f"기록상 가장 낮았던 값은 {won(b)}({best.get('d')})이고, 지금 최저가 {won(low)}가 그 수준입니다."
    elif hist:
        s_hist = f"가격 기록은 {hist[0].get('d')}부터 쌓고 있어, 다음 확인부터 추이 그래프가 그려집니다."
    s_spread = ""
    if pct >= 15:
        s_spread = pick(slug + "i", [
            f"몰별 격차가 {pct}%로 큰 편이라 쿠폰·카드 할인에 따라 순위가 뒤집힐 수 있습니다.",
            f"최저가 대비 {pct}% 차이는 쿠폰 하나로 결과가 바뀔 수 있는 폭입니다.",
            f"{pct}% 격차는 카드 즉시할인·장바구니 쿠폰을 넣으면 순서가 바뀌는 수준입니다.",
        ])
    group_tip = pick(slug + "j", {
        "레고": ["상품명 끝 세트번호가 같은지, 호환 브랜드가 아닌지 확인하세요.",
                 "같은 세트번호라도 구성 변경·재판이 있으니 상품명과 사진을 대조하세요.",
                 "조각 수와 대상연령이 상세 설명과 맞는지 마지막으로 보세요."],
        "건프라": ["등급(HG·RG·MG·PG)과 미조립 여부를 확인하세요.",
                "런너·데칼 포함 여부와 재판 여부를 상세 설명에서 보세요.",
                "도색·조립 완성품이 섞여 있으니 상품명의 '완성' 표기를 보세요."],
        "피규어": ["정품·경품 구분과 개봉 여부를 확인하세요.",
                "스케일과 높이(cm) 표기를 함께 보세요.",
                "한정·재판 여부에 따라 같은 캐릭터라도 값이 크게 다릅니다."],
        "카드": ["언어판과 팩 수량을 확인하세요.",
               "박스 밀봉 여부와 발매 시리즈를 확인하세요.",
               "낱장과 박스 가격을 같은 줄에 놓고 비교하면 안 됩니다."],
        "게임": ["기종과 한글 지원 여부를 확인하세요.",
               "패키지인지 다운로드 코드인지 확인하세요.",
               "지역코드(북미·일판)를 확인하세요."],
        "가챠": ["랜덤 1개인지 전 종 세트인지 확인하세요.",
               "캡슐 크기와 등급 표기를 확인하세요.",
               "원하는 등급이 있으면 낱개 구매가 쌈니다."],
        "PC 기어": ["정품·병행수입과 보증 기간을 확인하세요.",
                  "축·배열·연결 방식을 확인하세요.",
                  "리퍼·벌크 상품의 구성품 목록을 확인하세요."],
    }.get(group, ["구성·수량 표기를 확인하세요.", "상세 스펙표와 사진이 일치하는지 보세요."]))
    p4 = " ".join(x for x in (s_oc, s_hist, s_spread, group_tip) if x)

    checks = [
        f"예산 — 배송비 포함 {won(low)} 이하면 이 상품이 들어옵니다.",
        f"판매처 — {n}곳 중 무료배송 {len(freem)}곳" + (f", 배송비 최대 {won(max(fees))}" if paid else ""),
        (f"가격차 — 최고가 대비 {won(diff)}({pct}%) 차이" if diff else f"가격차 — {n}곳 모두 같은 금액"),
        f"시점 — {G_price_date(d)} 스냅샷. 결제 직전 실시간 가격을 다시 확인하세요.",
    ]
    if oc and oc > n:
        checks.append(f"미확인 — 카탈로그 {oc}곳 중 {oc - n}곳은 이 페이지에 없습니다.")

    paras = [polish(x) for x in [p1, p2, p3, p4] if x]
    checks = [polish(c) for c in checks]
    return (f'<div class="sec"><div class="sh"><h2>{e(lab)} 구매 해설</h2>'
            f'<span class="aside">{e(G_price_date(d))} 가격 기준</span></div>'
            f'<div class="story">' + "".join(f"<p>{e(x)}</p>" for x in paras) + "</div>"
            f'<ul class="chk">{"".join(f"<li>{e(c)}</li>" for c in checks)}</ul></div>')


def G_price_date(d):
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})", str((d or {}).get("fetched_at") or ""))
    if not m:
        return "확인 시점"
    return f"{m.group(1)}년 {m.group(2)}월 {m.group(3)}일"


# ═══════════════════════════ /spot/ 매장 페이지 ═══════════════════════════
HOUR_DAY = "월화수목금토일"


def parse_hours(raw):
    """'월~수 11:00~21:00 · 일 휴무' → (열린 요일 집합, 닫힌 요일 집합, 열림 시각들, 닫힘 시각들)."""
    t = str(raw or "").strip()
    if not t:
        return None
    opened, closed, opens, closes = set(), set(), [], []
    for part in [x.strip() for x in t.split("·") if x.strip()]:
        if "휴무" in part:
            for d in part:
                if d in HOUR_DAY:
                    closed.add(d)
            continue
        m = re.match(r"^(매일|[월화수목금토일][월화수목금토일,\s~]*)\s*(\d{1,2}:\d{2})\s*[~\-–]\s*(\d{1,2}:\d{2})", part)
        if not m:
            continue
        days = HOUR_DAY if m.group(1) == "매일" else [d for d in m.group(1) if d in HOUR_DAY]
        for d in days:
            opened.add(d)
        opens.append(m.group(2))
        closes.append(m.group(3))
    if not opened and not closed:
        return None
    return opened - closed, closed, opens, closes


def _cat_label(s):
    c = s.get("cat") or ""
    return STORE_CAT.get(c, c or "취미")


def store_story(s, same_zone, all_stores, zone_title=""):
    """매장 1곳 — 주소·이웃 매장 거리·영업시간 해설·권역 통계·방문 체크리스트."""
    sid = s["id"]
    name = s["name"]
    zone = zone_title or s.get("zone") or ""
    region = s.get("region") or ""
    addr = str(s.get("addr") or "").strip()
    tel = str(s.get("tel") or "").strip()
    hours = str(s.get("hours") or "").strip()
    note = str(s.get("note") or "")
    rm = re.search(r"평점\s*([\d.]+)", note)
    rating = rm.group(1) if rm else ""
    kind, _ = (note.split(", 구글 평점")[0].strip(), None) if note else ("", None)
    cat_label = _cat_label(s)
    others = [x for x in same_zone if x["id"] != sid]

    # 같은 상권 안 거리순 최근접
    near = []
    for x in others:
        dm = haversine(s, x)
        if dm is not None:
            near.append((dm, x))
    near.sort(key=lambda t: t[0])
    if len(near) < 3:  # 상권 안 매장이 적으면 전국에서 가장 가까운 곳으로 보충
        have = {x["id"] for _, x in near} | {sid}
        extra = []
        for x in all_stores:
            if x["id"] in have:
                continue
            dm = haversine(s, x)
            if dm is not None:
                extra.append((dm, x))
        extra.sort(key=lambda t: t[0])
        near += extra[: 3 - len(near)]
    near = near[:3]

    # 1) 위치·권역
    toks = addr.split()
    sgg = toks[1] if len(toks) > 1 and (toks[1].endswith("시") or toks[1].endswith("구") or toks[1].endswith("군")) else ""
    p1 = f"주소는 {addr or '지도 등록 주소 없음'}입니다."
    if sgg:
        p1 += f" {region} {sgg}에 있는 매장입니다."
    elif region:
        p1 += f" {region} 소재 매장입니다."
    zone_root = re.sub(r"(시|구|군)$", "", sgg or "")
    if zone and not (zone_root and zone.replace("·", " ").startswith(zone_root) and len(zone) <= len(zone_root) + 1):
        p1 += pick(sid + "p1z", [f" {zone} 상권에 속합니다.",
                                 f" 키덜트드롭 지도에서는 {zone} 상권으로 묶었습니다.",
                                 f" 같은 {zone} 상권 매장과 함께 비교할 수 있습니다."])
    pts = [x for x in same_zone if x.get("lat") and x.get("lng")]
    if len(pts) >= 4 and s.get("lat"):
        cx = sum(x["lat"] for x in pts) / len(pts)
        cy = sum(x["lng"] for x in pts) / len(pts)
        dc = haversine(s, {"lat": cx, "lng": cy})
        if dc:
            p1 += pick(sid + "p1", [
                f" {zone} 매장 {len(same_zone)}곳의 좌표 중심에서는 {dist_txt(dc)} 떨어져 있습니다.",
                f" {zone}에서 확인된 {len(same_zone)}곳의 가운데 지점과는 {dist_txt(dc)} 거리입니다.",
                f" 이 동네 매장 {len(same_zone)}곳의 중심 좌표와 비교하면 {dist_txt(dc)} 차이입니다.",
            ])

    # 2) 이웃 매장 — 실제 좌표 거리
    if near:
        seg = []
        for dm, x in near:
            seg.append(f"{x['name']}({dist_txt(dm)}{', ' + (x.get('zone') or '') if (x.get('zone') or '') != zone else ''})")
        p2 = "가까운 매장은 " + ", ".join(seg) + " 순서입니다."
        d0 = near[0][0]
        if d0 < 60:
            p2 += pick(sid + "p2", [" 사실상 같은 골목·건물권이라 한 번에 둘러보기 좋습니다.",
                                    " 걸어서 1분 안쪽이라 두 곳을 한 동선으로 묶기 좋습니다.",
                                    " 바로 옆이라 같은 방문에 함께 보기 좋은 거리입니다."])
        elif d0 < 500:
            p2 += pick(sid + "p2", [" 첫 번째 매장까지는 걸어서 5분 안쪽 거리입니다.",
                                    " 도보로 몇 분이면 닿는 거리입니다(직선거리 기준).",
                                    " 같은 동네 안이라 도보 이동으로 충분한 거리입니다."])
        elif d0 < 1500:
            p2 += f" 가장 가까운 곳도 {dist_txt(d0)}라 시간이 없으면 차량·대중교통이 낫습니다(직선거리 기준)."
        else:
            p2 += f" 가장 가까운 곳도 {dist_txt(d0)}이라 차량·대중교통 이동을 전제로 잡는 게 좋습니다."
    else:
        p2 = f"{zone or region}에서 좌표가 확인된 다른 매장이 없어, 이 매장 단독으로 방문 계획을 세우는 게 좋습니다."

    # 3) 영업시간 해설
    ph = parse_hours(hours)
    if ph:
        opened, closed, opens, closes = ph
        p3 = f"영업시간은 {hours}입니다."
        if opened:
            p3 += f" 주 {len(opened)}일 문을 엽니다." if len(opened) < 7 else " 매일 문을 엽니다."
        if len(closes) >= 1:
            p3 += f" 가장 늦게 닫는 시각은 {max(closes)}, 가장 일찍 여는 시각은 {min(opens)}입니다."
        if closed:
            p3 += f" 쉬는 날은 {'·'.join(d for d in HOUR_DAY if d in closed)}요일입니다."
            p3 += pick(sid + "p3", [" 그날은 헛걸음이 되니 다른 요일로 잡으세요.",
                                    " 공휴일이 겹치면 임시휴무가 잦은 편이라 전화 확인이 안전합니다.",
                                    " 방문 전에 그날 영업 여부를 한 번 더 확인하는 게 좋습니다."])
        else:
            p3 += " 연중무휴로 적혀 있지만, 명절·임시휴무는 지도에 반영되지 않을 수 있습니다."
    else:
        loc = [x for x in others if str(x.get("hours") or "").strip()]
        p3 = ("영업시간이 지도에 등록돼 있지 않은 매장입니다. "
              f"{zone or region} 매장 {len(same_zone)}곳 중 영업시간이 확인된 곳은 {len(loc)}곳이라, "
              "이 매장은 방문 전에 전화나 지도 최신 정보로 여는 시간을 확인하는 편이 안전합니다.")
        if tel:
            p3 += f" 전화번호 {tel}번으로 바로 확인할 수 있습니다."

    # 4) 취급 품목·권역 통계
    zone_same_cat = [x for x in same_zone if s.get("cat") and s.get("cat") in (x.get("cat"),)]
    reg_all = [x for x in all_stores if x.get("region") == region]
    reg_cat = [x for x in reg_all if x.get("cat") == s.get("cat")]
    p4 = f"{cat_label} 취급 매장입니다."
    if zone:
        p4 += f" {zone}에서 같은 취급 매장은 {len(zone_same_cat)}곳이고, {region} 전체로는 {len(reg_cat)}곳입니다."
    elif region:
        p4 += f" {region}에서 같은 취급 매장은 {len(reg_cat)}곳입니다."
    genre = STORE_GENRE.get(s.get("genre") or "")
    if kind and kind != cat_label:
        p4 += f" 지도에 등록된 성격은 '{kind}'입니다."
    elif genre and genre != cat_label:
        p4 += f" 지도 분류는 {genre}입니다."
    p4 += pick(sid + "p4", [
        " 매장 진열은 시즌·입고에 따라 달라지므로, 찾는 상품이 있으면 먼저 재고를 확인하세요.",
        " 같은 취급이라도 매장마다 취급 브랜드가 달라, 원하는 라인이 있으면 전화로 확인하는 편이 빠릅니다.",
        " 신상품 입고일은 매장마다 달라서 방문 전 재고 문의가 확실합니다.",
    ])

    # 5) 방문 팁 (주차·교통·평점)
    big = re.search(r"백화점|몰|아울렛|마트|스타필드|롯데|현대|신세계|코엑스|타임스퀘어|파미어스", name)
    if big:
        p5 = (f"매장 이름에 '{big.group(0)}'이 들어간 대형 상업시설 안 매장으로 보입니다. "
              "이런 곳은 건물 주차장을 쓰고 주차 할인·정산은 시설 안내를 따르는 경우가 많으니, "
              "방문 전에 시설 주차 요금을 확인해 두면 좋습니다.")
    else:
        p5 = pick(sid + "p5", [
            "주차 가능 여부는 지도 정보에 없습니다. 차로 간다면 전화로 주차 공간을 먼저 묻는 편이 좋습니다.",
            "전용 주차장 정보가 등록돼 있지 않아, 차량 방문 시 주변 공영주차장을 함께 알아보는 게 안전합니다.",
            "매장 앞 주차가 어려운 상권이 많으니, 차로 갈 때는 근처 공영주차장을 미리 확인하세요.",
        ])
    if rating:
        p5 += f" 구글 지도 평점은 {rating}입니다(지도 등록 기준)."
    if tel:
        p5 += f" 방문 전 {tel}번으로 영업 여부·재고를 확인할 수 있습니다."

    checks = [
        "영업시간 — " + (hours if hours else "지도 미등록. 전화 확인 필요"),
        "연락 — " + (tel if tel else "전화번호 미확인. 지도 앱의 최신 정보를 확인"),
        "재고 — 찾는 상품이 있으면 방문 전 전화로 확인",
        "위치 — " + (addr or "주소 확인 필요"),
    ]

    near_html = "".join(
        f'<a href="/spot/{e(x["id"])}/">{e(x["name"])}<span>{e(dist_txt(dm))} · {e(_cat_label(x))}</span></a>'
        for dm, x in near)

    paras = [polish(x) for x in (p1, p2, p3, p4, p5) if x]
    checks = [polish(c) for c in checks]
    return (f'<div class="sec"><div class="sh"><h2>{e(name)} 방문 해설</h2>'
            f'<span class="aside">좌표·지도 데이터 기준</span></div>'
            f'<div class="story">' + "".join(f"<p>{e(x)}</p>" for x in paras) + "</div>"
            f'<ul class="chk">{"".join(f"<li>{e(c)}</li>" for c in checks)}</ul></div>',
            near_html)


def is_thin_store(s):
    """구글봇에 '빈 페이지'로 잡히는 극단 사례 — 영업시간·전화·평점·도로명 주소가 모두 없음."""
    note = str(s.get("note") or "")
    return (not str(s.get("hours") or "").strip()
            and not str(s.get("tel") or "").strip()
            and "평점" not in note
            and not re.search(r"\d", str(s.get("addr") or "")))
