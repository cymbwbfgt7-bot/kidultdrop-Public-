# -*- coding: utf-8 -*-
"""2026-12-17 — /p/ 상품·/spot/ 매장 페이지에 붙는 '짧은 안내 문장'.

왜 있나:
  /p/ 페이지가 '몰 가격표 + 제휴 링크'만이면 애드센스 심사에서 가치가 낮은
  콘텐츠로 읽히고, /spot/ 매장 페이지도 영업시간·설명이 비면 템플릿 복제로 보입니다.
  그래서 페이지마다 다른 두세 문장을 붙입니다.

원칙(2026-12-17 사용자 지적 반영 — "방문해설이 시발 저게맞아?"):
  · 사람이 친구에게 알려주듯 두세 문장만 씁니다. 표의 컬럼을 문장으로 옮겨 적지 않습니다.
    → 좌표 거리('중심 좌표와 직선 260m'), 순위('281종 중 250번째'), 영업일수
      ('주 7일 문을 엽니다'), 카탈로그 미확인 몰 수는 쓰지 않습니다.
  · 남기는 숫자는 방문·구매를 정하는 데 실제로 쓰이는 것만입니다.
    → 영업시간, 가까운 매장, 최저가와 최고가 차이, 공동 최저가, 대안 상품 가격.
  · 확인되지 않은 사실(주차 가능 여부·정품 여부·임시휴무)은 단정하지 않습니다.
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


def _h(key):
    return int(hashlib.md5(str(key).encode("utf-8")).hexdigest()[:8], 16)


def pick(key, opts):
    return opts[_h(key) % len(opts)]


def josa(word, with_batchim, without_batchim):
    """받침으로 조사를 고릅니다('굿즈를' / '세트가'). 숫자는 읽는 소리로 판단합니다."""
    w = str(word or "").strip()
    if w.endswith(")") and "(" in w:  # '이치방쿠지 홍대점 (제일복권 공식)' → 괄호 앞 말로 판단
        w = w[: w.rfind("(")].strip()
    if not w:
        return without_batchim
    ch = w[-1]
    if "가" <= ch <= "힣":
        return with_batchim if (ord(ch) - 0xAC00) % 28 else without_batchim
    if ch.isdigit():
        return with_batchim if ch in "013678" else without_batchim
    return without_batchim


# ─────────────────────────── 공통 ───────────────────────────
def fee_of(m):
    d = str(m.get("delivery") or "")
    if "무료" in d:
        return 0
    mm = re.search(r"([\d,]+)\s*원", d)
    return int(mm.group(1).replace(",", "")) if mm else 0


def total_of(m):
    return fee_of(m) + int(m["price"])


def haversine(a, b):
    if not all([a.get("lat"), a.get("lng"), b.get("lat"), b.get("lng")]):
        return None
    r = 6371000.0
    p1, p2 = math.radians(a["lat"]), math.radians(b["lat"])
    dp = p2 - p1
    dl = math.radians(b["lng"] - a["lng"])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def walk_label(m):
    """직선거리를 '걸어서 몇 분' 정도의 사람 말로 바꿉니다(정확한 도보 시간은 아닙니다)."""
    if m is None:
        return ""
    if m < 40:
        return "바로 옆"
    if m < 160:
        return "도보 1분"
    if m < 450:
        return "도보 5분"
    if m < 900:
        return "도보 10분"
    if m < 1600:
        return "도보 20분"
    return "차로 10분"


STORE_CAT = {"gacha": "가챠·캡슐토이", "figure": "피규어·프라모델", "lego": "레고·블록",
             "card": "트레이딩카드", "kuji": "쿠지·이치방쿠지", "game": "게임·게임샵",
             "tech": "전자기기·취미기어"}
HOUR_DAY = "월화수목금토일"


# ═══════════════════════════ /p/ 상품 페이지 ═══════════════════════════
def _short(label, n=24):
    s = str(label or "").strip()
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


def _alt_name(d):
    """'레고 레이브 케이브 (77082)' → '레고 77082' 처럼 짧게 부릅니다."""
    lab = str(d.get("label") or "")
    g = str(d.get("group") or "")
    m = re.search(r"\((\d{4,6})\)\s*$", lab)
    if m and g and lab.startswith(g):
        return f"{g} {m.group(1)}"
    base = re.sub(r"\s*\([^)]*\)", "", lab)  # 괄호 설명은 덜어 냅니다
    return _short(re.sub(r"\s{2,}", " ", base).strip(), 22)


def _with_price(name, price):
    """'여권케이스…(9,330원)' 대신 '여권케이스… (9,330원)' — 말줄임표 뒤에 바로 괄호가 붙지 않게."""
    return f"{name} ({won(price)})" if str(name).endswith("…") else f"{name}({won(price)})"


def _fee_txt(ms):
    free = [m for m in ms if fee_of(m) == 0]
    if len(free) == len(ms):
        return "전부 무료배송"
    if not free:
        return "배송비 별도"
    return f"무료배송 {len(free)}곳"


def deal_story(d, ms, all_deals):
    """/p/, /deal/ 상품 페이지의 '구매 안내' 두세 문장."""
    group = d.get("group") or ""
    slug = d["slug"]
    tots = sorted(total_of(m) for m in ms)
    n = len(ms)
    low, high = tots[0], tots[-1]
    diff = high - low
    pct = int(round(diff / low * 100)) if low else 0
    pct_txt = f"{pct}%" if pct else "1% 미만"
    low_names = [m["name"] for m in ms if total_of(m) == low]
    fees = _fee_txt(ms)

    # 1) 값이 어디서 어디까지인지
    if n <= 1:
        s1 = f"지금은 {won(low)}에 값을 올린 곳이 한 곳뿐이라 다른 판매처와 견주기 어렵습니다."
    elif not diff:
        s1 = pick(slug + "a", [
            f"{n}곳 모두 {won(low)}으로 값이 같습니다.",
            f"{n}곳을 다 봐도 {won(low)} 하나로, 어디서 사든 같은 값입니다.",
            f"{n}곳이 {won(low)}으로 맞춰져 있습니다.",
        ])
    else:
        s1 = pick(slug + "a", [
            f"{n}곳 최저 {won(low)}({fees})으로 최고가와 {won(diff)}({pct_txt}) 차이가 납니다.",
            f"지금 {n}곳 값은 {won(low)}부터 {won(high)}까지로, 가장 비싼 곳이 {won(diff)}({pct_txt}) 더 받습니다.",
            f"{n}곳을 배송비까지 더해 보면 {won(low)}에서 {won(high)}까지 벌어집니다({pct_txt}).",
            f"같은 상품인데도 몰에 따라 {won(diff)}({pct_txt}) 차이가 납니다. 가장 싼 곳은 {won(low)}입니다.",
        ])

    # 2) 공동 최저가(있으면 이어 붙임) / 없으면 배송비 한마디
    tie = ""
    extra = ""
    if len(low_names) > 1 and diff:
        if len(low_names) <= 3:
            stem = f"{'·'.join(low_names)} {len(low_names)}곳"
        else:
            stem = f"{low_names[0]} 등 {len(low_names)}곳"
        tie = pick(slug + "b", [
            f"{stem}이 공동 최저가이며,",
            f"최저가는 {stem}이 같은 값이고,",
            f"{stem}에서 {won(low)}으로 가장 싸며,",
        ])
    elif n > 1 and not ("전부 무료배송" in s1 or "배송비 별도" in s1):
        paid = [m for m in ms if fee_of(m) > 0]
        if not diff:
            extra = ("배송비까지 같으니 배송이 빠른 곳으로 고르면 됩니다."
                     if not paid else
                     "배송비 조건까지 같아 어느 곳을 골라도 총액은 같습니다.")
        elif not paid:
            extra = pick(slug + "c", [
                "배송비는 모두 무료라 표에 적힌 금액이 그대로 결제 금액입니다.",
                "배송비가 붙는 곳이 없어 상품가만 보고 고르면 됩니다.",
            ])
        elif len(paid) == n:
            extra = "모든 판매처에 배송비가 붙어 상품가가 아니라 총액으로 봐야 합니다."
        else:
            extra = pick(slug + "c", [
                "배송비까지 더하면 순서가 달라질 수 있습니다.",
                f"배송비가 붙는 곳이 {len(paid)}곳이라 상품가만 보고 고르면 순서가 뒤집힐 수 있습니다.",
                f"무료배송은 {n - len(paid)}곳, 배송비가 붙는 곳은 {len(paid)}곳이라 총액으로 다시 봐야 합니다.",
            ])

    # 3) 같은 그룹에서 값이 가장 가까운 다른 상품
    same = [x for x in all_deals
            if x.get("group") == group and x.get("slug") != slug and x.get("malls")]

    def low_of(x):
        return min(total_of(m) for m in x["malls"])

    alt = ""
    if same:
        cand = sorted(same, key=lambda x: abs(low_of(x) - low))[0]
        a_low = low_of(cand)
        gap = abs(a_low - low)
        name = _alt_name(cand)
        # 값이 너무 동떨어진 상품은 '같이 볼 만한 대안'이 아니라서 언급하지 않습니다.
        limit = max(3000, low * 0.12)
        near_same = gap <= max(800, low * 0.03)
        if gap <= limit:
            if a_low < low and not near_same:
                alt = pick(slug + "d", [
                    f"{won(gap)} 아끼려면 {_with_price(name, a_low)}도 괜찮습니다.",
                    f"예산을 {won(gap)} 줄이면 {_with_price(name, a_low)}에서 잡힙니다.",
                    f"{won(gap)} 싼 {_with_price(name, a_low)}도 대안입니다.",
                ])
            elif near_same:
                alt = pick(slug + "d", [
                    f"비슷한 예산이면 {_with_price(name, a_low)}도 함께 비교해 보기 좋습니다.",
                    f"비슷한 값이면 {_with_price(name, a_low)}도 함께 비교해 보기 좋습니다.",
                    f"{_with_price(name, a_low)}이 거의 같은 값이라 같이 견줘 볼 만합니다.",
                    f"같은 예산으로 {_with_price(name, a_low)}도 고를 수 있습니다.",
                ])
            else:
                alt = pick(slug + "d", [
                    f"{won(gap)} 더 보태면 {_with_price(name, a_low)}까지 올라갑니다.",
                    f"{won(gap)} 차이로 {_with_price(name, a_low)}과 갈립니다.",
                    f"조금 더 쓰면 {_with_price(name, a_low)}도 있습니다.",
                ])

    if tie:
        body = s1 + " " + tie + (" " + alt if alt else "")
        if not alt:
            body = body.rstrip(",") + "."
    else:
        body = " ".join(x for x in (s1, extra, alt) if x)

    body = re.sub(r"(\d[\d,]*원)가", r"\1이", body)
    body = re.sub(r"(\d[\d,]*원)는", r"\1은", body)
    body = re.sub(r"(\d[\d,]*원)를", r"\1을", body)
    body = re.sub(r"(\d[\d,]*원)와", r"\1과", body)

    return (f'<div class="sec"><div class="sh"><h2>구매 안내</h2>'
            f'<span class="aside">{e(_price_date(d))} 가격 기준</span></div>'
            f'<div class="story"><p>{e(body)}</p></div></div>')


def _price_date(d):
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})", str((d or {}).get("fetched_at") or ""))
    if not m:
        return "확인 시점"
    return f"{m.group(1)}년 {m.group(2)}월 {m.group(3)}일"


G_price_date = _price_date  # 이전 이름으로 부르던 곳이 있어 남겨 둡니다.


# ═══════════════════════════ /spot/ 매장 페이지 ═══════════════════════════
def _kind(s):
    """'피규어·애니 굿즈' 처럼 지도에 적힌 매장 성격.

    note 는 '카테고리, 세부태그, 구글 평점 4.5' 꼴이 대부분이지만 문장으로 적힌 곳도 있어
    첫 항목만 쓰고, 문장·매장 이름처럼 보이면 취급 카테고리로 대체합니다.
    """
    note = str(s.get("note") or "").strip()
    note = re.sub(r",?\s*(구글\s*)?평점\s*[\d.\s]*", "", note)
    note = note.split(". ")[0].split(".")[0]
    kind = note.split(",")[0].strip(" .")
    name = str(s.get("name") or "")
    if name:
        # 괄호 안에 매장 이름이 또 나오면 그 괄호만 덜어 냅니다('TCG·트레이딩카드 (배틀시티)' → 'TCG·트레이딩카드').
        kind = re.sub(r"\s*\([^)]*\)", lambda m: "" if name in m.group(0) else m.group(0), kind).strip()
    if (not kind or len(kind) > 22 or kind.endswith("다") or kind.endswith("요")
            or kind in name or name in kind):
        kind = ""
    if not kind:
        kind = STORE_CAT.get(s.get("cat") or "", s.get("cat") or "취미")
    return kind


def _kind_phrase(kind):
    """'레고 전문 매장·브릭샵'처럼 이미 매장을 뜻하는 말로 끝나면 '매장'을 또 붙이지 않습니다."""
    core = kind[: kind.rfind("(")].strip() if "(" in kind else kind
    if "(" in kind or re.search(r"(매장|스토어|샵|마트|아울렛|판매점|상점)$", core):
        return kind
    return kind + " 매장"


def _place(s, zone_title):
    z = zone_title or str(s.get("zone") or "").strip()
    if z:
        return z
    return str(s.get("region") or "").strip() or "이 동네"


def _hours_bits(raw):
    """영업시간 문자열 → (시작·끝 시각 목록, 쉬는 요일, '매일' 표기 여부, 임시휴업 여부)."""
    t = str(raw or "").strip()
    if not t:
        return [], set(), False, False
    if "임시휴업" in t:
        return [], set(), False, True
    times = re.findall(r"(\d{1,2}:\d{2})\s*[~\-–]\s*(\d{1,2}:\d{2})", t)
    closed = set()
    for part in [x.strip() for x in t.split("·") if x.strip()]:
        if "휴무" in part:
            closed |= {d for d in part if d in HOUR_DAY}
    t2 = t.replace(" ", "")
    daily = "매일" in t2 or "연중무휴" in t2
    if daily:
        closed = set()
    return times, closed, daily, False


def _day_txt(days):
    return "·".join(d + "요일" for d in HOUR_DAY if d in days)


def _hours_pair(s, tel):
    """영업시간 문장을 (끝맺음, 이어지는 꼴) 두 가지로 만듭니다. 이어지는 꼴이 없으면 None."""
    hours = str(s.get("hours") or "").strip()
    times, closed, daily, temp = _hours_bits(hours)
    sid = s["id"]
    if temp:
        return ("지도에 임시휴업으로 표시돼 있어 방문 전에 확인이 필요합니다", None)
    if not times and "24시간" in hours:
        # 2026-12-30: 네이버 지도에 '24시간 영업/연중무휴'로만 등록된 매장(가챠엑스 홍대입구점·캑티 가챠샵 연남점)
        return pick(sid + "h", [
            ("24시간 문을 엽니다", "24시간 문을 열며,"),
            ("24시간 영업합니다", "24시간 영업하고,"),
            ("24시간 연중무휴로 엽니다", "24시간 연중무휴로 열고,"),
        ])
    if times:
        a, b = times[0]
        if closed:
            d = _day_txt(closed)
            return pick(sid + "h", [
                (f"{d}은 쉬고 {a}~{b}에 문을 엽니다", f"{d}은 쉬고 {a}~{b}에 문을 열며,"),
                (f"{a}~{b} 영업이고 {d}은 쉽니다", f"{a}~{b} 영업이고 {d}은 쉬며,"),
            ])
        if daily:
            return pick(sid + "h", [
                (f"매일 {a}~{b} 문을 엽니다", f"매일 {a}~{b} 문을 열며,"),
                (f"매일 {a}에 열어 {b}까지 합니다", f"매일 {a}에 열어 {b}까지 하고,"),
            ])
        return pick(sid + "h", [
            (f"{a}~{b}에 문을 엽니다", f"{a}~{b}에 문을 열며,"),
            (f"{a}부터 {b}까지 영업합니다", f"{a}부터 {b}까지 영업하고,"),
        ])
    if closed:
        d = _day_txt(closed)
        return pick(sid + "h", [
            (f"{d}은 문을 닫습니다", f"{d}은 문을 닫고,"),
            (f"쉬는 날은 {d}입니다", f"쉬는 날은 {d}이고,"),
        ])
    if tel:
        return pick(sid + "h", [
            (f"영업시간이 지도에 없어 방문 전에 {tel}로 확인하는 게 좋습니다", None),
            (f"여는 시간은 지도에 안 나와 있어 {tel}로 물어보면 확실합니다", None),
            (f"{tel}로 여는 시간과 휴무를 먼저 확인하는 편이 좋습니다", None),
        ])
    return pick(sid + "h", [
        ("영업시간이 지도에 없어 방문 전에 한 번 확인하는 게 좋습니다", None),
        ("지도에 영업시간이 없으니 방문 전에 여는 시간을 확인하세요", None),
        ("영업시간은 지도에 안 잡혀 있어 가기 전에 확인하는 편이 좋습니다", None),
        ("여는 시간이 지도에 안 나와 있어 방문 전에 확인이 필요합니다", None),
    ])


def _near_sentence(near, sid):
    """가까운 매장 안내 — 거리 숫자 대신 '바로 옆 / 도보 몇 분'으로."""
    if not near:
        return ""
    groups = []
    for m, x in near:
        lab = walk_label(m)
        if groups and groups[-1][0] == lab:
            groups[-1][1].append(x["name"])
        else:
            groups.append((lab, [x["name"]]))
    parts = []
    for lab, names in groups:
        joined = "·".join(names)
        parts.append(f"바로 옆 {joined}" if lab == "바로 옆" else f"{lab} 거리 {joined}")
    who = ", ".join(parts)
    last = groups[-1][1][-1]
    if "(" in last:  # 괄호로 끝나면 조사를 붙이지 않는 문형만 씁니다.
        return f"{who}까지 한 번에 둘러볼 수 있습니다."
    return pick(sid + "n", [
        f"{who}{josa(last, '과', '와')} 함께 둘러보기 좋습니다.",
        f"{who}까지 한 번에 둘러볼 수 있습니다.",
        f"{who}{josa(last, '이', '가')} 가까워 한 동선으로 묶기 좋습니다.",
    ])


def store_story(s, same_zone, all_stores, zone_title=""):
    """매장 1곳 — '방문 안내' 두세 문장 + 가까운 매장 카드."""
    sid = s["id"]
    zone = zone_title or str(s.get("zone") or "").strip()
    region = str(s.get("region") or "").strip()
    tel = str(s.get("tel") or "").strip()
    place = _place(s, zone_title)
    kind = _kind(s)
    note = str(s.get("note") or "")
    rm = re.search(r"평점\s*([\d.]+)", note)
    rating = rm.group(1).rstrip(".") if rm else ""

    near = []
    for x in [y for y in same_zone if y["id"] != sid]:
        dm = haversine(s, x)
        if dm is not None:
            near.append((dm, x))
    near.sort(key=lambda t: t[0])
    if len(near) < 2:  # 상권에 매장이 적으면 전국에서 가까운 곳으로 보충
        have = {x["id"] for _, x in near} | {sid}
        extra = []
        for x in all_stores:
            if x["id"] in have:
                continue
            dm = haversine(s, x)
            if dm is not None:
                extra.append((dm, x))
        extra.sort(key=lambda t: t[0])
        near += extra[: 2 - len(near)]
    near = [(m, x) for m, x in near[:3] if m is not None and m < 3000]

    # 1) 어떤 매장인지
    kp = _kind_phrase(kind)
    if kp == kind:  # 매장 이름처럼 끝나는 말은 그대로
        s1 = pick(sid + "s1", [
            f"{place}에 있는 {kp}입니다.",
            f"{place}에 자리한 {kp}입니다.",
            f"{place}의 {kp}입니다.",
        ])
    elif kind in STORE_CAT.values():
        s1 = pick(sid + "s1", [
            f"{place}에 있는 {kp}입니다.",
            f"{place}에 자리한 {kp}입니다.",
            f"{place}에서 {kind}{josa(kind, '을', '를')} 보기 좋은 곳입니다.",
            f"{place}의 {kp}입니다.",
        ])
    else:
        s1 = pick(sid + "s1", [
            f"{place}에 있는 {kp}입니다.",
            f"{place}에 자리한 {kp}입니다.",
            f"{place}의 {kp}입니다.",
        ])
    # 2) 언제 여는지 · 3) 어디를 같이 볼지
    end_txt, conn_txt = _hours_pair(s, tel)
    ns = _near_sentence(near, sid)
    if ns and conn_txt:
        body = f"{s1} {conn_txt} {ns}"
    elif ns:
        body = f"{s1} {ns} {end_txt}."
    else:
        extra = ""
        try:
            if rating and float(re.sub(r"[^\d.]", "", rating) or 0) >= 4.4:
                extra = f" 구글 평점은 {rating}으로 방문자 평가가 좋은 편입니다."
        except ValueError:
            extra = ""
        body = f"{s1} {end_txt}.{extra}"

    near_html = "".join(
        f'<a href="/spot/{e(x["id"])}/">{e(x["name"])}'
        f'<span>{e(walk_label(dm))} · {e(STORE_CAT.get(x.get("cat") or "", x.get("cat") or "취미"))}</span></a>'
        for dm, x in near)

    return (f'<div class="sec"><div class="sh"><h2>방문 안내</h2></div>'
            f'<div class="story"><p>{e(body)}</p></div></div>', near_html)


def is_thin_store(s):
    """구글봇에 '빈 페이지'로 잡히는 극단 사례 — 영업시간·전화·평점·도로명 주소가 모두 없음."""
    note = str(s.get("note") or "")
    return (not str(s.get("hours") or "").strip()
            and not str(s.get("tel") or "").strip()
            and "평점" not in note
            and not re.search(r"\d", str(s.get("addr") or "")))
