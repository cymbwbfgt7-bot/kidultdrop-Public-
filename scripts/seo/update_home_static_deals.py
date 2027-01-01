#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""홈 index.html 하단 정적 '오늘의 핫딜 가격표 + 핵심 허브 링크' 블록 갱신 (2027-01-01 신설).

JS 없이 읽는 크롤러(네이버 Yeti 등)도 홈에서 오늘의 핫딜 TOP 5(남·여)의 상품명·현재가·할인율과
핵심 허브 33개(/spot/ 23 · /p/ 9 · /cal/2027-01/) + /price/ 4 + /report/2027-01/ 내부 링크를
실제 HTML로 읽을 수 있게 합니다. 데이터 원본은 index.html 안의
NAVER_CONNECT_DROPS(남) · FEM_HOT_AFFILIATE(여) 배열이며, 앱이 그리는 TOP 5 순서·할인율과
같은 규칙(레고 1위 고정 · 여성 치이카와 1위·산리오 2위 고정 · Math.round 할인율)으로 계산합니다.

  python3 scripts/seo/update_home_static_deals.py           # 블록 갱신(멱등)
  python3 scripts/seo/update_home_static_deals.py --check   # 최신인지만 확인(exit 1 = 낡음)
"""
import argparse
import datetime
import html
import os
import re
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
HOME = os.path.join(ROOT, "index.html")
BEGIN = "<!-- KD-STATIC-DEALS:BEGIN"
END = "<!-- KD-STATIC-DEALS:END -->"
KST = datetime.timezone(datetime.timedelta(hours=9))

# 핵심 허브 33개 (scripts/seo/index_policy.json 에서 index 로 복구한 2027-01-01 목록)
SPOT_HUBS = [
    "gangnam", "myeongdong", "yongsan", "jamsil", "seocho", "kondae", "suwon",
    "seomyeon", "haeundae", "daegu-dongseongro", "daejeon-eunhaeng", "gwangju-chungjangro",
    "ilsan", "bupyeong", "cheonan", "cheongju", "guro", "seongnam", "guwol",
    "jeonju", "bucheon", "changwon", "jeju",
]
P_HUBS = ["lego", "gundam", "card", "figure", "game", "pc", "hobby", "char", "gacha"]
EXTRA_LINKS = [
    ("/price/lego/", "레고 최저가 실측 13종"),
    ("/price/lego-ninjago/", "레고 닌자고 최저가 17종"),
    ("/price/chiikawa/", "치이카와 최저가 18종"),
    ("/price/sanrio/", "산리오 최저가 30종"),
    ("/cal/2027-01/", "2027년 1월 신제품 발매 일정 195건"),
    ("/report/2027-01/", "2027년 1월 신품·중고 가격 비교 리포트"),
]

CHIIKAWA_RE = re.compile(r"치이카와|ちいかわ|먼작귀|하치와레|모몬가|모몽가|쿠리만쥬|chiikawa", re.I)
SANRIO_RE = re.compile(r"산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|폼폼푸린|한교동|키티", re.I)
LABUBU_RE = re.compile(r"라부부|labubu", re.I)
LEGO_NOISE_RE = re.compile(r"테이블|책상|블록놀이|호환|원목|수납장|진열장|매트|거치대", re.I)


def fmt_won(n):
    try:
        return f"{int(round(float(n))):,}원"
    except Exception:
        return "-"


def pct_of(d):
    now, orig = float(d.get("now") or 0), float(d.get("orig") or 0)
    if orig > now > 0:
        return int(round((1 - now / orig) * 100))  # JS Math.round((1 - now/orig) * 100)
    return 0


def parse_array(src, name):
    i = src.index("const " + name + " = [")
    j = src.index("\n];", i)
    block = src[i:j]
    out = []
    for part in re.split(r"\n  \{", block)[1:]:
        d = {}
        for key in ("id", "cat", "rank", "title", "now", "orig", "mall", "link"):
            m = re.search(r"\b" + key + r':\s*(?:"([^"]*)"|(\d+))', part)
            if m:
                d[key] = m.group(1) if m.group(1) is not None else int(m.group(2))
        if d.get("title"):
            out.append(d)
    return out


def pin_lego_first(arr):
    arr = arr[:]
    for i, d in enumerate(arr):
        t = str(d.get("title") or "")
        is_lego = (str(d.get("cat") or "") == "lego") or bool(re.search(r"레고|lego", t, re.I))
        if is_lego and not LEGO_NOISE_RE.search(t):
            if i > 0:
                arr.insert(0, arr.pop(i))
            break
    return arr


def pin_fem_order(arr):
    arr = arr[:]
    i_c = next((i for i, d in enumerate(arr) if CHIIKAWA_RE.search(str(d.get("title") or ""))), -1)
    if i_c > 0:
        arr.insert(0, arr.pop(i_c))
    i_s = -1
    for j in range(1, len(arr)):
        t = str(arr[j].get("title") or "")
        if LABUBU_RE.search(t):
            continue
        if SANRIO_RE.search(t) and not CHIIKAWA_RE.search(t):
            i_s = j
            break
    if i_s > 1:
        arr.insert(1, arr.pop(i_s))
    return arr


def link_href(link):
    """앱과 같은 목적지. 링크프라이스(lpweb.kr) 직접 링크는 /go?u=<상품 URL> 로 감쌉니다."""
    link = str(link or "")
    u = urllib.parse.urlparse(link)
    if u.netloc.endswith("lpweb.kr"):
        qs = urllib.parse.parse_qs(u.query)
        tu = (qs.get("tu") or [""])[0]
        if tu:
            return "/go?u=" + urllib.parse.quote(tu, safe="")
    return link


def h1_of(rel):
    p = os.path.join(ROOT, rel, "index.html")
    if not os.path.exists(p):
        return ""
    t = open(p, encoding="utf-8").read()
    m = re.search(r"<h1[^>]*>(.*?)</h1>", t, re.S)
    if not m:
        return ""
    s = html.unescape(re.sub(r"<[^>]+>", "", m.group(1)))
    return re.sub(r"\s+", " ", s).strip()


def spot_label(slug):
    h = h1_of("spot/" + slug)
    h = re.sub(r"\s*총정리$", "", h)
    h = re.sub(r"\s*지도$", "", h)
    return h or slug


def p_label(slug):
    return h1_of("p/" + slug) or slug


def rows_html(items):
    out = []
    for i, d in enumerate(items, 1):
        pct = pct_of(d)
        title = html.escape(str(d.get("title") or ""))
        mall = html.escape(str(d.get("mall") or ""))
        href = html.escape(link_href(d.get("link")))
        pct_cell = f'<td class="d">{pct}%</td>' if pct > 0 else '<td class="d none">시세</td>'
        out.append(
            '      <tr>\n'
            f'        <td class="r">{i}</td>\n'
            f'        <td class="p"><a href="{href}" target="_blank" rel="sponsored noopener">{title}</a>'
            f'<span class="m">{mall}</span></td>\n'
            f'        <td class="n">{fmt_won(d.get("now"))}</td>\n'
            f'        {pct_cell}\n'
            '      </tr>'
        )
    return "\n".join(out)


CSS = """<style id="kd-hotstatic-css">
/* 2027-01-01 홈 하단 정적 핫딜 가격표 + 핵심 허브 링크 (JS 없이도 읽힘 · scripts/seo/update_home_static_deals.py) */
.kd-hotstatic { margin: 30px 0 6px; padding: 18px 16px 14px; border: 1px solid var(--line,#eceef2); border-radius: 16px; background: var(--surface,#fff); }
.kd-hotstatic .khs-label { font-size: 11px; font-weight: 800; color: var(--muted); letter-spacing: -.01em; }
.kd-hotstatic h2 { margin: 4px 0 6px; font-size: 16px; font-weight: 800; letter-spacing: -.035em; color: var(--text); }
.kd-hotstatic .khs-intro { margin: 0; font-size: 12px; font-weight: 500; line-height: 1.65; color: var(--muted); letter-spacing: -.02em; }
.kd-hotstatic h3 { margin: 16px 0 6px; font-size: 13px; font-weight: 800; letter-spacing: -.03em; color: var(--text); }
.kd-hotstatic .khs-tbl { width: 100%; border-collapse: collapse; table-layout: fixed; font-feature-settings: "tnum" 1; }
.kd-hotstatic .khs-tbl col.c-r { width: 28px; } .kd-hotstatic .khs-tbl col.c-n { width: 74px; } .kd-hotstatic .khs-tbl col.c-d { width: 40px; }
.kd-hotstatic .khs-tbl th { padding: 5px 4px 5px 0; border-bottom: 1px solid var(--line,#eceef2); font-size: 10.5px; font-weight: 700; color: var(--muted); text-align: left; letter-spacing: -.01em; }
.kd-hotstatic .khs-tbl td { padding: 7px 4px 7px 0; border-bottom: 1px solid var(--line,#eceef2); vertical-align: top; font-size: 11.5px; line-height: 1.5; color: var(--text); letter-spacing: -.02em; }
.kd-hotstatic .khs-tbl tbody tr:last-child td { border-bottom: 0; }
.kd-hotstatic .khs-tbl th.n, .kd-hotstatic .khs-tbl td.n,
.kd-hotstatic .khs-tbl th.d, .kd-hotstatic .khs-tbl td.d { text-align: right; padding-right: 0; padding-left: 4px; }
.kd-hotstatic .khs-tbl th.r, .kd-hotstatic .khs-tbl td.r { padding-left: 0; padding-right: 6px; white-space: nowrap; }
.kd-hotstatic .khs-tbl td.r { font-size: 10.5px; font-weight: 700; color: var(--muted); padding-top: 8px; }
.kd-hotstatic .khs-tbl td.n { font-weight: 800; white-space: nowrap; }
.kd-hotstatic .khs-tbl td.d { font-weight: 800; color: var(--kd-red); white-space: nowrap; }
.kd-hotstatic .khs-tbl td.d.none { color: var(--muted); font-weight: 700; }
.kd-hotstatic .khs-tbl td.p a { display: block; color: var(--text); font-weight: 700; text-decoration: none; }
.kd-hotstatic .khs-tbl td.p .m { display: block; margin-top: 1px; font-size: 10px; font-weight: 500; color: var(--muted); }
.kd-hotstatic .khs-note { margin: 8px 0 0; font-size: 10.5px; font-weight: 500; line-height: 1.6; color: var(--muted); letter-spacing: -.01em; }
.kd-hotstatic .khs-links { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(148px, 1fr)); gap: 0 14px; }
.kd-hotstatic .khs-links li { border-top: 1px solid var(--line,#eceef2); }
.kd-hotstatic .khs-links a { display: block; padding: 7px 0; font-size: 11.5px; font-weight: 600; line-height: 1.45; color: var(--text); text-decoration: none; letter-spacing: -.02em; }
html.map-mode .kd-hotstatic, html.cal-mode .kd-hotstatic, html.gal-mode .kd-hotstatic { display: none !important; }
</style>"""


def build_block(src):
    male = pin_lego_first(parse_array(src, "NAVER_CONNECT_DROPS"))[:5]
    fem = pin_fem_order(parse_array(src, "FEM_HOT_AFFILIATE"))[:5]
    spot_li = "\n".join(
        f'      <li><a href="/spot/{s}/">{html.escape(spot_label(s))}</a></li>' for s in SPOT_HUBS)
    p_li = "\n".join(
        f'      <li><a href="/p/{s}/">{html.escape(p_label(s))}</a></li>' for s in P_HUBS)
    extra_li = "\n".join(
        f'      <li><a href="{u}">{html.escape(t)}</a></li>' for u, t in EXTRA_LINKS)

    thead = ('      <thead><tr>'
             '<th class="r" scope="col">순위</th><th scope="col">상품</th>'
             '<th class="n" scope="col">현재가</th><th class="d" scope="col">할인율</th>'
             '</tr></thead>')
    colgroup = '      <colgroup><col class="c-r"><col><col class="c-n"><col class="c-d"></colgroup>'

    parts = [
        BEGIN + " (홈 하단 정적 핫딜 가격표 + 핵심 허브 링크 — JS 없이도 읽힘) -->",
        CSS,
        '<section class="kd-hotstatic" id="kdHotStatic" aria-labelledby="kdHotStaticTitle">',
        '  <div class="khs-label">오늘의 핫딜 · 가격표</div>',
        '  <h2 id="kdHotStaticTitle">남성·여성 키덜트 오늘의 핫딜 TOP 5와 지역·카테고리 최저가</h2>',
        '  <p class="khs-intro">2027-01-02(토) 기준, 판매처에서 직접 확인한 가격입니다. 배송비·쿠폰·카드 혜택에 따라 결제 금액이 달라질 수 있고 품절은 실시간 반영되지 않으니 결제 전 판매처에서 확인하세요.</p>',
        '  <h3>남성 키덜트 오늘의 핫딜 TOP 5</h3>',
        '  <table class="khs-tbl">',
        colgroup,
        thead,
        '    <tbody>',
        rows_html(male),
        '    </tbody>',
        '  </table>',
        '  <h3>여성 키덜트 오늘의 핫딜 TOP 5</h3>',
        '  <table class="khs-tbl">',
        colgroup,
        thead,
        '    <tbody>',
        rows_html(fem),
        '    </tbody>',
        '  </table>',
        '  <p class="khs-note">위 핫딜 상품 링크는 네이버 쇼핑 커넥트·링크프라이스 등 제휴 링크로, 구매 시 일정액의 수수료를 받을 수 있습니다. 구매 가격은 달라지지 않습니다.</p>',
        '  <h3>지역별 가챠샵·피규어 매장 지도 23곳</h3>',
        '  <ul class="khs-links">',
        spot_li,
        '  </ul>',
        '  <h3>카테고리별 최저가 비교 9종</h3>',
        '  <ul class="khs-links">',
        p_li,
        '  </ul>',
        '  <h3>실측 가격 리포트·발매 일정</h3>',
        '  <ul class="khs-links">',
        extra_li,
        '  </ul>',
        '</section>',
        END,
    ]
    return "\n".join(parts)


def apply(src):
    block = build_block(src)
    if BEGIN in src and END in src:
        a = src.index(BEGIN)
        b = src.index(END) + len(END)
        return src[:a] + block + src[b:], False
    # 첫 삽입: 정적 FAQ(kdfaq) 섹션 바로 뒤
    i = src.index('<section class="kdfaq"')
    j = src.index("</section>", i) + len("</section>")
    return src[:j] + "\n" + block + src[j:], True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    src = open(HOME, encoding="utf-8").read()
    new, inserted = apply(src)
    if args.check:
        if new != src:
            print("FAIL — index.html 정적 핫딜 블록이 최신이 아닙니다(스크립트를 실행하세요)")
            sys.exit(1)
        print("OK — index.html 정적 핫딜 블록 최신")
        return
    if new == src:
        print("변경 없음 — 이미 최신")
        return
    open(HOME, "w", encoding="utf-8").write(new)
    print("index.html 갱신:", "삽입" if inserted else "교체", "| +", len(new) - len(src), "bytes")


if __name__ == "__main__":
    main()
