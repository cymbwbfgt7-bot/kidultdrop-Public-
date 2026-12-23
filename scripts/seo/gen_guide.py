#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""가이드·소개·정책 정적 문서 생성기 — /guide/, /about/, /privacy/.

!! 2026-12-23 주의: 본섭 /guide/ 25편은 이 파일이 아니라 scripts/seo/gen_guides_1223.py 가
   증분 생성합니다(본 파일을 그대로 실행하면 12-18 UI 패치와 신규 15편이 되돌아감).
   이 파일은 12-17 시점 기준 기록용으로만 남겨 둡니다.

디자인은 scripts/seo/seo_style.py 의 CSS(본섭 index.html 화이트 커머스 토큰)를 그대로 쓰고,
상단바·푸터 마크업도 다른 정적 페이지(spot/·theme/·used/·cal/)와 같은 것을 씁니다.
JS 없이 글·표·체크리스트가 HTML에 그대로 들어가 크롤러가 읽을 수 있습니다.

    python3 scripts/seo/gen_guide.py
  → guide/index.html, guide/<slug>/index.html, about/index.html, privacy/index.html
"""
import json
import os
import re
import html
import datetime
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from seo_style import CSS  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = ROOT
SITE = "https://kidultdrop.com"
OG_DEFAULT = "/img/og-default.png"
UPDATED = "2026-12-17"


def e(s):
    return html.escape(str(s or ""), quote=True)


# ───────────────────────── 데이터 (실측 숫자만 씁니다) ─────────────────────────
def _stores():
    try:
        return json.load(open(os.path.join(ROOT, "data", "stores.json"), encoding="utf-8"))["stores"]
    except Exception:
        return []


STORES = _stores()
N_STORES = len(STORES) or 1030
ZONE_CNT = {}
CAT_CNT = {}
for _s in STORES:
    ZONE_CNT[_s.get("zone", "")] = ZONE_CNT.get(_s.get("zone", ""), 0) + 1
    CAT_CNT[_s.get("cat", "")] = CAT_CNT.get(_s.get("cat", ""), 0) + 1
for _k in ("figure", "gacha", "card", "lego", "kuji", "game", "tech"):
    CAT_CNT.setdefault(_k, 0)


def zone_n(z):
    return ZONE_CNT.get(z, 0)


def zone_cats(z):
    c = {}
    for s in STORES:
        if s.get("zone") == z:
            c[s.get("cat", "")] = c.get(s.get("cat", ""), 0) + 1
    return c


def _used_stats():
    """중고 허브에 이미 계산된 중앙값·표본 수를 그대로 읽어 옵니다(숫자를 손으로 적지 않게)."""
    path = os.path.join(ROOT, "used", "index.html")
    out = {}
    try:
        s = open(path, encoding="utf-8").read()
        for m in re.finditer(r'<div class="lt">([^<]+)</div>.*?중앙값 ([\d,]+)원 · 매물 (\d+)건', s, re.S):
            out[m.group(1).strip()] = (int(m.group(2).replace(",", "")), int(m.group(3)))
    except Exception:
        pass
    return out


USED = _used_stats()


def med(label, fallback):
    v = USED.get(label)
    return v[0] if v else fallback


def w(n):
    return f"{n:,}원"



# 2026-12-17: 카드마다 모노라인 아이콘 타일 (토스·무신사 카드 톤). 이모지 대신 1.7px 선 아이콘.
GCAT_ICON = {
    "사기 전에": ("#eef1ff", "#4b5ce0", '<path d="M20.5 3.5 3.7 10.2l6.2 2.4 2.4 6.2 8.2-15.3Z"/><path d="M9.9 12.6l4.9-4.9"/>'),
    "중고·가품": ("#fff0f2", "#e0325b", '<path d="M12 3.6 19 6.5v5.2c0 4.2-2.9 6.9-7 8.7-4.1-1.8-7-4.5-7-8.7V6.5l7-2.9Z"/><path d="M9.1 12.1l2.2 2.2 3.9-4.1"/>'),
    "보관": ("#f2ecff", "#7048d8", '<path d="M4.2 8.4 12 4.6l7.8 3.8v7.2L12 19.4l-7.8-3.8V8.4Z"/><path d="M4.2 8.4 12 12.2l7.8-3.8M12 12.2v7.2"/>'),
    "매장·동선": ("#e9f8f0", "#0d9a63", '<circle cx="6.5" cy="6.5" r="2.4"/><circle cx="17.5" cy="17.5" r="2.4"/><path d="M9 6.5h5.2a3.3 3.3 0 0 1 0 6.6H9.8a3.3 3.3 0 0 0 0 6.6H15"/>'),
}
SLUG_ICON = {
    "shipping-total-price": "사기 전에", "preorder-calendar-tips": "사기 전에", "gunpla-grade-guide": "사기 전에",
    "used-market-3-apps": "중고·가품", "chiikawa-sanrio-fake-check": "중고·가품",
    "card-sleeve-toploader": "보관", "price-data-method": "보관", "lego-old-brick-check": "보관",
    "seoul-gacha-route": "매장·동선", "gacha-kuji-odds": "매장·동선",
}


def _gicon(slug_or_cat, cat=None):
    key = cat or SLUG_ICON.get(slug_or_cat) or "사기 전에"
    bg, fg, path = GCAT_ICON.get(key, GCAT_ICON["사기 전에"])
    return (f'<span class="gic" style="--g-bg:{bg};--g-fg:{fg}">'
            f'<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{path}</svg></span>')


GICON_CSS = """
<style>
/* 가이드 허브 카드 (2026-12-17): 아이콘 타일 + 제목/설명 정렬 */
.gcards .gcard{position:relative;padding-top:12px}
.gic{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;
  background:var(--g-bg,#eef1ff);color:var(--g-fg,#4b5ce0);margin-bottom:8px}
</style>
"""

# ───────────────────────── 공통 껍데기 ─────────────────────────
GUIDE_LINKS = []   # (slug, title) — 렌더 전에 채웁니다.
TOOL_LINKS = [
    ("calc", "키덜트 계산기", "관부가세 · 중고 적정가 · 가챠 예산"),
    ("dna-test", "덕질 DNA 테스트", "12문항으로 수집가 유형 찾기"),
    ("fake-check", "정품 vs 가품 감별기", "라부부 · 치이카와 · 산리오 · 레고 · 건프라"),
    ("route-builder", "성지 코스 빌더", "지역·테마·시간으로 동선 만들기"),
]

# 2026-12-17 사용자 지시: 계산기 하나로 묶지 않고, 계산기 3종을 각각 카드로 꺼내 바로 진입합니다.
CALC_CARDS = [
    ("customs", "직구 관부가세 계산기", "관세·부가세·배대지 수수료까지 총액"),
    ("used", "중고 적정가 계산기", "정가와 상태로 네고 범위 계산"),
    ("gacha", "가챠·쿠지 예산 계산기", "올클 기대값과 예산"),
]

THEME_LINKS = [
    ("kuji", "이치방쿠지 매장"), ("card-shops", "포켓몬·원피스 카드 매장"),
    ("walking", "홍대·강남·서면 도보 동선"), ("lego-shipping", "배송비 포함 레고 최저가"),
    ("new-release", "놓치면 플미 붙는 신제품"), ("gift", "3만·5만 원 이하 선물"),
    ("fake", "가짜·호환품 구별법"), ("overseas", "관부가세 포함 직구 비교"),
]


def _dotlinks(items):
    out = []
    for i, (label, href) in enumerate(items):
        if i:
            out.append('<i class="dot">·</i>')
        out.append(f'<a href="{e(href)}">{e(label)}</a>')
    return "".join(out)


def footer(compact=False):
    # compact: 도구 화면처럼 사이트 푸터를 최소로 두는 페이지에서는 가이드 링크를 '가이드 전체' 하나만 남깁니다.
    guide_items = ([] if compact else [(t, f"/guide/{s}/") for s, t in GUIDE_LINKS]) + [("가이드 전체", "/guide/")]
    tool_items = [(t, f"/tools/{s}/") for s, t, _ in TOOL_LINKS]
    theme_items = [(t, f"/theme/{s}/") for s, t in THEME_LINKS]
    browse = [("급매 레이더", "/radar/"), ("지역별 성지 매장", "/stores/"), ("동네별 성지", "/spot/"), ("최저가", "/deal/"),
              ("중고 3사 시세", "/used/"), ("발매 캘린더", "/cal/"), ("키덜트존", "/zone/"),
              ("가챠·피규어 지도", "/?tab=map")]
    svc = [("서비스 소개", "/about/"), ("이용약관", "/terms/"), ("개인정보처리방침", "/privacy/"),
           ("자주 묻는 질문", "/faq/"), ("가이드 전체", "/guide/"), ("도구 모음", "/tools/"),
           ("문의 kidultdrop.kr@gmail.com", "mailto:kidultdrop.kr@gmail.com")]
    return f"""<div class="foot">
<h4>실전 가이드</h4>
<div class="links">{_dotlinks(guide_items)}</div>
<h4>계산기 · 감별 도구</h4>
<div class="links">{_dotlinks(tool_items)}</div>
<h4>실전 꿀팁</h4>
<div class="links">{_dotlinks(theme_items)}</div>
<h4>사이트 둘러보기</h4>
<div class="links">{_dotlinks(browse)}</div>
<h4>서비스</h4>
<div class="links">{_dotlinks(svc)}</div>
<div class="legal">키덜트드롭은 통신판매 중개자가 아닌 가격 비교 정보 서비스입니다. 표시 가격은 확인 시점 판매처 공개 가격에 배송비를 더한 값이며, 카드혜택가·쿠폰가처럼 조건이 붙은 가격일 수 있고 품절 여부는 실시간 반영되지 않으므로 실제 결제 금액·재고는 판매처에서 확인하세요. 링크 일부는 제휴 마케팅 링크로, 이를 통해 구매하면 일정 수수료를 받을 수 있습니다. 매장 정보는 공개 정보를 정리한 것으로 영업시간·휴무는 바뀔 수 있으니 방문 전 확인하세요. 문의: kidultdrop.kr@gmail.com</div>
</div>"""


def footer_min():
    """도구·레이더 화면용 초미니 1줄 푸터 (2026-12-17 사용자 지시).

    도구 화면에는 키워드용 링크 뭉치(실전 가이드·계산기·감별 도구·실전 꿀팁·사이트 둘러보기)를
    넣지 않고 'KIDULT DROP · 홈으로 돌아가기' 한 줄만 둡니다.
    가이드·매장·소개·약관·개인정보 화면은 footer() 그대로 씁니다.
    """
    return ('<div class="foot foot-min"><span class="fmb">KIDULT DROP</span>'
            '<i class="fsep">·</i><a href="/">홈으로 돌아가기</a></div>')


NAV = [("키덜트존", "/zone/"), ("동네별 성지", "/spot/"), ("최저가", "/deal/"),
       ("중고 시세", "/used/"), ("발매 캘린더", "/cal/"), ("꿀팁", "/theme/")]


def crumb(items):
    out = ['<div class="crumb">']
    for i, (label, href) in enumerate(items):
        if href:
            out.append(f'<a href="{e(href)}">{e(label)}</a>')
        else:
            out.append(f"<span>{e(label)}</span>")
        if i < len(items) - 1:
            out.append('<span class="sep">›</span>')
    out.append("</div>")
    return "".join(out)


SCROLL_JS = """<script>
(function () {
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
  if (location.hash) return;
  var t0 = Date.now(), userMoved = false;
  ["touchstart", "pointerdown", "wheel", "keydown"].forEach(function (n) {
    window.addEventListener(n, function () { userMoved = true; }, { passive: true, once: true });
  });
  function snap() {
    if (userMoved || Date.now() - t0 > 1200) return;
    if (window.scrollY > 0 && window.scrollY < 160) window.scrollTo(0, 0);
  }
  snap();
  window.addEventListener("load", snap);
  var iv = setInterval(function () { if (userMoved || Date.now() - t0 > 1200) { clearInterval(iv); return; } snap(); }, 150);
})();
</script>"""


GUIDE_CSS = """
/* 가이드 본문 — 위 CSS 토큰만 씁니다. */
.art{max-width:720px}
.meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 18px;font-size:11px;font-weight:600;color:var(--kd-sub)}
.meta .t{background:var(--kd-tile);color:var(--kd-mid);border-radius:999px;padding:3px 9px;letter-spacing:-.01em}
.art p{margin:0 0 14px;font-size:14px;font-weight:500;line-height:1.85;color:var(--kd-mid);letter-spacing:-.02em}
.art h2{margin:30px 0 10px;font-size:16.5px;font-weight:800;letter-spacing:-.04em;color:var(--kd-ink)}
.art h3{margin:20px 0 6px;font-size:13.5px;font-weight:800;letter-spacing:-.02em;color:var(--kd-ink)}
.art b{font-weight:700;color:var(--kd-ink)}
.art ul,.art ol{margin:0 0 14px;padding-left:18px}
.art li{margin:0 0 7px;font-size:13.5px;font-weight:500;line-height:1.75;color:var(--kd-mid);letter-spacing:-.02em}
.art li b{font-weight:700;color:var(--kd-ink)}
.art .lead{font-size:15px;line-height:1.8;color:var(--kd-ink);font-weight:600}
.art .linkrow{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0}
.art .linkrow a{background:var(--kd-tile);border-radius:999px;padding:7px 12px;font-size:12px;font-weight:700;color:var(--kd-mid);letter-spacing:-.02em}
.art .linkrow a:hover{color:var(--kd-ink)}
.tblwrap{overflow-x:auto;margin:0 0 16px;-webkit-overflow-scrolling:touch}
.art .tbl{min-width:520px;background:var(--surface)}
.art .tbl th{background:var(--kd-tile);padding:8px 8px}
.art .tbl td{padding:9px 8px}
.art .tbl td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.art .tbl tr:last-child td{border-bottom:0}
.note{background:var(--kd-tile);border-radius:12px;padding:13px 14px;margin:0 0 16px}
.note .nt{font-size:11px;font-weight:800;color:var(--kd-ink);letter-spacing:-.01em}
.note p{margin:5px 0 0;font-size:12.5px;line-height:1.7;color:var(--kd-mid)}
.chk{list-style:none;margin:0 0 16px;padding:0}
.chk li{position:relative;padding:0 0 0 22px;margin:0 0 8px;font-size:13.5px;font-weight:500;line-height:1.7;color:var(--kd-mid)}
.chk li::before{content:"✓";position:absolute;left:0;top:0;color:var(--kd-red);font-size:12px;font-weight:800}
.gcards{display:grid;grid-template-columns:1fr;gap:9px;margin:0 0 8px}
.gcard{display:block;background:var(--kd-tile);border-radius:14px;padding:14px 15px;min-width:0}
.gcard .gt{font-size:14px;font-weight:800;line-height:1.42;letter-spacing:-.035em;color:var(--kd-ink);overflow-wrap:anywhere}
.gcard .gd{margin-top:5px;font-size:11.5px;font-weight:500;line-height:1.6;color:var(--kd-sub)}
.gcard .gm{margin-top:8px;font-size:10.5px;font-weight:700;color:var(--kd-sub);letter-spacing:-.01em}
.gcard:hover .gt{color:var(--kd-red)}
@media(min-width:760px){.gcards{grid-template-columns:1fr 1fr}}
@media(max-width:640px){.art p{font-size:13.5px;line-height:1.8}.art h2{margin-top:26px;font-size:16px}}
"""


def shell(title, desc, canonical, body, jsonld=None, og_type="article"):
    ld = ""
    for b in (jsonld if isinstance(jsonld, list) else ([jsonld] if jsonld else [])):
        ld += '<script type="application/ld+json">' + json.dumps(b, ensure_ascii=False, separators=(",", ":")) + "</script>\n"
    nav = "".join(f'<a href="{e(h)}">{e(l)}</a>' for l, h in NAV)
    og_title = title if title.endswith("키덜트드롭") else f"{title} | 키덜트드롭"
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(og_title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{e(canonical)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="{e(og_type)}">
<meta property="og:site_name" content="키덜트드롭">
<meta property="og:title" content="{e(og_title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{e(canonical)}">
<meta property="og:image" content="{SITE}{OG_DEFAULT}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(og_title)}">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(og_title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{SITE}{OG_DEFAULT}">
<meta name="theme-color" content="#ffffff">
<meta name="google-adsense-account" content="ca-pub-6596478826945070">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6596478826945070" crossorigin="anonymous"></script>
<link rel="shortcut icon" href="/favicon.ico?v=20261210-2">
<link rel="icon" href="/favicon-32x32.png?v=20261210-2" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=20261210-2">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>{CSS}{GUIDE_CSS}
</style>
{ld}</head>
<body>
<header class="topbar"><div class="in">
<a class="brand" href="/">KIDULT DROP<span>.</span></a>
<nav class="nav">{nav}</nav>
<a class="cta" href="/">실시간 최저가</a>
</div></header>
<div class="tabrow"><a href="/zone/">키덜트존</a><a href="/spot/">동네별 성지</a><a href="/deal/">최저가</a><a href="/used/">중고 시세</a><a href="/cal/">발매 캘린더</a><a href="/theme/">꿀팁</a><a href="/guide/">가이드</a><a href="/tools/">도구</a><a href="/">최저가 검색</a></div>
<main class="wrap">
{body}
{footer()}
</main>
{SCROLL_JS}
</body>
</html>
"""


# ───────────────────────── 가이드 본문 ─────────────────────────
def stat_row(items):
    cells = "".join(f'<div class="s"><div class="k">{e(k)}</div><div class="v">{e(v)}</div></div>' for k, v in items)
    return f'<div class="stats">{cells}</div>'


def table(head, rows, min_w=520):
    th = "".join(f"<th>{c}</th>" for c in head)
    tr = ""
    for r in rows:
        tds = ""
        for i, c in enumerate(r):
            cls = ' class="num"' if i > 0 and re.fullmatch(r"[-\d,]+원?%?|[\d.]+km|[\d,]+", str(c)) else ""
            tds += f"<td{cls}>{c}</td>"
        tr += f"<tr>{tds}</tr>"
    return f'<div class="tblwrap"><table class="tbl" style="min-width:{min_w}px"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>'


def note(title, text):
    return f'<div class="note"><div class="nt">{title}</div><p>{text}</p></div>'


def checklist(items):
    return '<ul class="chk">' + "".join(f"<li>{i}</li>" for i in items) + "</ul>"


def links(pairs):
    return '<div class="linkrow">' + "".join(f'<a href="{e(h)}">{e(l)}</a>' for l, h in pairs) + "</div>"


def faq_html(pairs):
    return '<div class="faq">' + "".join(
        f"<details><summary>{q}</summary><p class=\"a\">{a}</p></details>" for q, a in pairs) + "</div>"


GU = f'<a href="/guide/">가이드</a>'


def guide_shipping():
    m33 = med("레고 스타워즈 75433 장고 펫의 스타쉽", 59000)
    return f"""
<div class="art">
<h2>먼저 결론</h2>
<p class="lead">상품가 1위가 배송비 포함 총액 1위가 아닌 경우는 10만 원 아래 세트에서 나옵니다. 배송비 3,000~3,500원이 붙는 판매처가 상품가만 몇십 원 싸면, 총액에서는 3,000원 넘게 밀립니다.</p>
<p>키덜트드롭이 최근 비교한 레고 10종 가운데 2종에서 순위가 갈렸습니다. 가장 큰 차이는 3,490원이었고, 두 세트 모두 3만~9만 원대였습니다. 10만 원이 넘어가면 무료배송 조건을 채우는 판매처가 늘어 차이가 줄어듭니다.</p>
{stat_row([("비교한 레고", "10종"), ("순위 갈림", "2종"), ("최대 차이", "3,490원"), ("차이 구간", "3~9만 원")])}
<h2>실제로 갈린 두 세트</h2>
{table(["세트", "상품가만 1위", "배송비 포함 1위", "차이"], [
    ["75433 장고 펫의 스타쉽", "11번가 83,410+3,500", "옥션 83,420", "3,490원"],
    ["77256 타임머신", "G마켓 31,590+3,000", "롯데ON 32,930", "1,660원"],
], 460)}
<p>75433은 상품가만 보면 11번가가 10원 싸지만, 배송비 3,500원이 붙어 총액 86,910원이 됩니다. 옥션은 상품가가 10원 비싼 대신 배송비가 없어 총액 83,420원입니다. 3,490원 차이는 세트 가격의 4%가 넘습니다.</p>
<p>77256도 같습니다. G마켓 31,590원에 배송비 3,000원을 더하면 34,590원이고, 롯데ON 32,930원보다 1,660원 비쌉니다. 상품가 차이 1,340원보다 배송비 차이 3,000원이 더 크기 때문에 순위가 뒤집힙니다.</p>
<h2>결제 전에 총액을 다시 계산하는 순서</h2>
<ol>
<li><b>배송비를 먼저 본다.</b> 상품가 옆의 배송비가 0원인지, 3,000원인지, 3,500원인지 확인합니다. 같은 상품이라도 판매처마다 다릅니다.</li>
<li><b>상품가와 배송비를 더한다.</b> 화면에 보이는 상품가만 비교하면 위의 두 사례처럼 순위가 뒤집힙니다.</li>
<li><b>묶음배송 조건을 확인한다.</b> 같은 판매처에서 두 개 이상 사면 배송비가 한 번만 붙는 경우가 많습니다.</li>
<li><b>무료배송 기준을 채운다.</b> 3만 원 이상 무료배송이면, 2만 원짜리 하나를 살 때는 배송비가 붙고 두 개를 살 때는 붙지 않습니다.</li>
<li><b>쿠폰·카드 할인을 마지막에 본다.</b> 총액 차이가 2,000원 안쪽이면 쿠폰 조건이 차이를 뒤집을 수 있습니다.</li>
<li><b>결제 화면에서 한 번 더 확인한다.</b> 회원 등급·첫 구매 할인은 결제 단계에서만 보이는 경우가 있습니다.</li>
</ol>
<h2>묶음배송이 순위를 바꾸는 예</h2>
<p>세트 하나를 살 때는 A몰이 3,000원 싸도, 두 개를 사면 이야기가 달라집니다. A몰 배송비가 3,500원이고 B몰이 2만 원 이상 무료배송이라면, 두 개를 사는 순간 B몰이 유리해집니다. 그래서 한 번에 여러 개를 살 계획이면 상품 하나씩 최저가를 고르는 것보다 같은 판매처에서 묶는 편이 총액이 낮을 수 있습니다.</p>
{note("같이 사면 좋은 조합", "레고는 같은 테마(스타워즈·스피드챔피언)를 두세 개 묶을 때 배송비가 한 번만 붙는 판매처가 많습니다. 대신 묶음배송은 판매처 재고가 모두 있어야 하니, 하나라도 품절이면 나머지도 함께 취소될 수 있습니다.")}
<h2>이 글에서 쓰는 숫자</h2>
<p>가격은 키덜트드롭이 판매처 공개 가격을 수집한 시점의 값입니다. 일부 판매처 가격은 카드혜택가·쿠폰가일 수 있고 품절은 실시간 반영하지 않으며, 배송비는 판매처가 상품 페이지에 적은 기본 배송비를 기준으로 했습니다.</p>
{checklist([
    "상품가가 10원 싸도 배송비가 3,000원 비싸면 총액은 2,990원 비싸다.",
    "무료배송 판매처가 늘어나는 10만 원 이상 세트는 순위가 잘 안 바뀐다.",
    "총액 차이가 2,000원 안쪽이면 쿠폰·카드 할인을 먼저 확인한다.",
    "두 개 이상 살 때는 같은 판매처 묶음배송을 한 번 계산해 본다.",
])}
{links([("배송비 포함 레고 최저가 실측", "/theme/lego-shipping/"), ("레고 최저가 비교", "/deal/"), ("레고 매장 지도", "/spot/")])}
<h2>자주 묻는 질문</h2>
{faq_html([
    ("배송비 포함 총액은 어떻게 계산하나요?", "상품가에 판매처 기본 배송비를 더한 값입니다. 쿠폰·카드 할인과 묶음배송 할인은 반영하지 않으므로, 결제 화면 금액과 다를 수 있습니다."),
    ("왜 10만 원 이상 세트는 차이가 작나요?", "레고는 10만 원 안팎부터 무료배송 조건을 채우는 판매처가 많아, 상품가 1위가 총액 1위로 이어지는 경우가 대부분입니다. 순위가 갈리는 건 3만~9만 원대입니다."),
    ("가장 싼 곳이 배송비까지 싼 건가요?", "아닙니다. 상품가가 가장 낮은 판매처에 배송비 3,000~3,500원이 붙으면 총액에서는 2~3순위로 밀립니다. 키덜트드롭은 총액 순으로 정렬해 보여줍니다."),
])}
</div>
"""


def guide_route():
    h, s, y, g = zone_n("홍대·연남·합정"), zone_n("용산"), zone_n("서초·국전"), zone_n("강남·역삼")
    hc, yc, sc, gc = zone_cats("홍대·연남·합정"), zone_cats("용산"), zone_cats("서초·국전"), zone_cats("강남·역삼")
    h_desc = "피규어 %d · 쿠지 %d · 가챠 %d" % (hc.get("figure", 0), hc.get("kuji", 0), hc.get("gacha", 0))
    y_desc = "피규어 %d · 가챠 %d · 레고 %d" % (yc.get("figure", 0), yc.get("gacha", 0), yc.get("lego", 0))
    s_desc = "피규어 %d · 가챠 %d" % (sc.get("figure", 0), sc.get("gacha", 0))
    g_desc = "피규어 %d · 카드 %d" % (gc.get("figure", 0), gc.get("card", 0))
    kuji_all = CAT_CNT.get("kuji", 0)
    rows = [
        ["홍대·연남·합정", "%d곳" % h, h_desc, "약 4.5km"],
        ["용산", "%d곳" % y, y_desc, "역 주변 도보"],
        ["서초·국전", "%d곳" % s, s_desc, "건물 안 이동"],
        ["강남·역삼", "%d곳" % g, g_desc, "약 4.5km"],
    ]
    hong_kuji = hc.get("kuji", 0)
    hong_gacha = hc.get("gacha", 0)
    yongsan_fig = yc.get("figure", 0)
    seocho_fig = sc.get("figure", 0)
    gangnam_card = gc.get("card", 0)
    return f"""
<div class="art">
<h2>먼저 결론</h2>
<p class="lead">서울에서 하루에 돌 수 있는 곳은 두 동네까지입니다. 쿠지·가챠는 홍대·연남·합정({h}곳), 피규어와 건프라는 용산({y}곳)·서초·국전({s}곳), 카드는 강남({g}곳)이 밀도가 높습니다.</p>
<p>지도에 등록된 전국 {N_STORES:,}곳 가운데 서울 주요 상권만 세어도 이렇게 차이가 납니다. 같은 값을 쓰더라도 동네를 잘못 고르면 하루에 두세 곳밖에 못 봅니다. 아래 표는 키덜트드롭 지도 데이터로 센 숫자입니다.</p>
{table(["동네", "매장", "강한 카테고리", "한 바퀴"], rows, 560)}
<h2>홍대·연남·합정 — 쿠지와 가챠가 많은 동네</h2>
<p>전국에서 이치방쿠지를 파는 매장 {kuji_all}곳 중 {hong_kuji}곳이 이 동네에 있습니다. 가챠 매장도 {hong_gacha}곳이라, 한 시간 안에 여러 곳을 비교할 수 있는 몇 안 되는 상권입니다.</p>
<p>지도 좌표로 계산한 도보 순서는 가챠오션 → 쿠지판다 1호점 → 굿즈모먼트 → 건담이 지키는 작업실 → 애니플러스 합정점 → 레인몰이고, 총 4.5km 정도입니다. 걷는 시간만 60~70분이니, 매장마다 15분씩만 봐도 반나절이 됩니다.</p>
{table(["구간", "거리"], [
    ["가챠오션 → 쿠지판다 1호점", "0.6km"],
    ["쿠지판다 → 굿즈모먼트", "1.2km"],
    ["굿즈모먼트 → 건담이 지키는 작업실", "1.4km"],
    ["건담이 지키는 작업실 → 애니플러스 합정점", "0.5km"],
    ["애니플러스 합정점 → 레인몰", "0.8km"],
], 420)}
<p>가챠오션은 매일 10시부터 자정까지 열어 저녁 일정에도 넣기 좋고, 굿즈모먼트는 월요일이 휴무입니다. 화~목 10시~19시로 닫는 시간이 빨라, 이 집을 넣을 때는 오후 일정을 앞에 두세요.</p>
<h2>용산·국전 — 피규어와 건프라</h2>
<p>용산은 피규어 {yongsan_fig}곳이 몰려 있고, 굿스마일·지브리·팝마트 매장이 역 주변에 모여 있습니다. 국전(서초)은 피규어 {seocho_fig}곳이 건물 안에 층별로 들어 있어, 비가 오는 날에도 우산 없이 돌 수 있습니다.</p>
<p>두 곳은 지하철로 20분 거리라 한 동네처럼 묶을 수 있습니다. 오전에 국전에서 피규어를 보고, 오후에 용산으로 넘어가 건프라와 레고를 보는 순서가 동선 낭비가 적습니다.</p>
<h2>강남·코엑스 — 카드와 대형 매장</h2>
<p>강남·역삼은 매장 수가 {g}곳으로 적지만, 카드 {gangnam_card}곳과 코엑스몰 매장이 붙어 있어 짧게 도는 코스로 좋습니다. 덕스클럽 → 카드하비 → 버터 → 카카오프렌즈 코엑스몰점 → 건담베이스 코엑스점 순서면 4.5km이고, 카카오프렌즈에서 건담베이스까지는 같은 건물 안 0.4km입니다.</p>
<p>마지막 카드냥 강남은 코엑스에서 2.5km 떨어져 있어, 시간이 없으면 빼는 편이 낫습니다. 대신 카드하비는 매일 11시~22시로 늦게까지 열어, 저녁 코스의 마지막에 두기 좋습니다.</p>
<h2>언제 가야 하나</h2>
<p>평일 낮이 가장 한산합니다. 주말 오후는 인기 매장의 가챠·쿠지 줄이 길고, 진열을 오래 볼 수 없습니다. 토요일에 간다면 11시 전에 첫 매장에 들어가, 12시 전에 두 번째 매장까지 끝내는 편이 좋습니다.</p>
{note("예산 감각", "가챠 1회는 500~1,500원, 이치방쿠지 1회는 700~1,500원대가 흔합니다. 매장 5곳을 돌며 한 번씩만 뽑아도 1만 원 안팎이 나오니, 현금을 미리 정해 두고 가는 게 안전합니다.")}
{checklist([
    "동네는 두 곳까지만 잡는다. 세 곳은 이동에만 두 시간이 든다.",
    "월요일 휴무 매장을 먼저 확인한다(굿즈모먼트·쿠지랜드 등).",
    "영업시간이 짧은 매장(화~목 10~19시)을 오전에 넣는다.",
    "가챠·쿠지 예산은 현금으로 정해 두고, 카드는 피규어·레고에 쓴다.",
])}
{links([("홍대·연남·합정 매장", "/spot/hongdae/"), ("용산 매장", "/spot/yongsan/"), ("서초·국전 매장", "/spot/seocho/"), ("강남 매장", "/spot/gangnam/"), ("도보 동선 코스", "/theme/walking/")])}
<h2>자주 묻는 질문</h2>
{faq_html([
    ("홍대와 강남을 하루에 다 돌 수 있나요?", "지하철로 30~40분이라 이동 자체는 어렵지 않지만, 두 동네 매장이 홍대 " + str(h) + "곳·강남 " + str(g) + "곳이라 다 보려면 하루가 모자랍니다. 한 동네를 4~5곳으로 줄여야 합니다."),
    ("비 오는 날에 갈 만한 곳은?", "국전처럼 건물 안에 매장이 모인 곳이 낫습니다. 용산은 역과 연결된 몰 위주로 돌면 이동이 짧습니다."),
    ("동선은 어떻게 정했나요?", "지도에 등록된 매장 좌표 사이 거리를 계산해 가장 가까운 순서로 이은 것입니다. 실제 횡단보도·골목 사정에 따라 몇 분 차이가 날 수 있습니다."),
])}
</div>
"""


def guide_used():
    rows = [
        ("레고 마블 76345 둠 흉상", "레고 마블 76345 둠 흉상", 30000),
        ("레고 스타워즈 75433 장고 펫의 스타쉽", "레고 스타워즈 75433 장고 펫의 스타쉽", 59000),
        ("레고 아이콘 10316 리븐델", "레고 아이콘 10316 리븐델", 465000),
        ("치이카와 인형", "치이카와 인형", 25000),
        ("라부부", "라부부", 25500),
        ("포켓몬 카드", "포켓몬 카드", 47500),
    ]
    items = []
    for label, key, fb in rows:
        n = USED.get(label, (0, 0))[1]
        items.append([key, w(med(label, fb)), f"{n}건" if n else "표본 적음"])
    return f"""
<div class="art">
<h2>먼저 결론</h2>
<p class="lead">같은 물건이라도 당근은 지역 호가, 중고나라는 매물 수, 번개장터는 결제 보호가 가격에 섞입니다. 살 때는 번개장터와 당근을, 팔 때는 당근과 중고나라를 먼저 보세요.</p>
<p>키덜트드롭이 모은 중고 매물은 30종 1,516건입니다. 가격은 평균이 아니라 중앙값으로 계산합니다. 1원짜리 미끼 매물과 미개봉 프리미엄이 평균을 크게 흔들기 때문입니다.</p>
{stat_row([("비교 품목", "30종"), ("모은 매물", "1,516건"), ("가격 기준", "중앙값"), ("플랫폼", "3곳")])}
<h2>지금 시세 감각</h2>
{table(["품목", "중고 중앙값", "표본"], items, 460)}
<p>76345 둠 흉상은 3만 원 선인데 표본이 9건뿐이라 하루 사이에도 흔들립니다. 반대로 10316 리븐델은 60건이 모여 46만 원대가 안정적으로 잡힙니다. 표본이 적은 품목은 중앙값을 참고만 하고, 실제 매물 3~4개를 직접 비교하세요.</p>
<h2>세 곳의 차이</h2>
<p><b>당근마켓</b>은 동네 직거래입니다. 상태를 직접 보고 살 수 있지만, 같은 물건도 지역마다 호가가 다릅니다. 인기 동네는 값이 세고, 외곽은 싼 대신 이동 시간이 듭니다.</p>
<p><b>중고나라</b>는 전국 택배 거래가 중심입니다. 매물 수가 가장 많아 시세를 파악하기 좋지만, 사진과 실물이 다른 경우가 있어 안전결제를 쓰는 게 기본입니다.</p>
<p><b>번개장터</b>는 결제·배송 보호가 붙는 대신 판매자 수수료가 가격에 반영됩니다. 그래서 같은 상태라면 당근보다 5~10% 높게 올라오는 경우가 있습니다.</p>
<h2>살 때 보는 순서</h2>
<ol>
<li><b>번개장터에서 기준가를 잡는다.</b> 결제 보호가 붙어 있어 상태 대비 가격이 가장 투명합니다.</li>
<li><b>당근에서 같은 값의 직거래 매물을 찾는다.</b> 가까우면 직접 검수하고 살 수 있습니다.</li>
<li><b>중고나라에서 물량을 확인한다.</b> 매물이 많으면 급하게 살 이유가 없습니다.</li>
<li><b>상태 등급을 확인한다.</b> 미개봉·개봉·구성 완비·박스 없음은 값이 10~30%씩 벌어집니다.</li>
</ol>
<h2>팔 때 보는 순서</h2>
<p>수수료가 없는 당근을 먼저 올리고, 일주일 안에 안 팔리면 번개장터·중고나라에 같은 값으로 올립니다. 당근은 지역이 좁아 문의가 적을 수 있지만, 직거래라 배송 사고가 없습니다.</p>
<p>가격은 같은 품목 중앙값에서 상태를 빼고 정합니다. 박스가 없으면 10% 안팎, 미피가 빠지면 20~30% 낮게 잡는 게 일반적입니다. 사진은 박스·구성품·하자 부위를 각각 찍어 올리면 흥정이 줄어듭니다.</p>
<h2>사기 패턴 다섯 가지</h2>
{checklist([
    "시세보다 30% 이상 싼 매물은 구성 누락이나 가품을 먼저 의심한다.",
    "계좌 선입금·외부 메신저 유도는 플랫폼 보호를 피하려는 신호다.",
    "사진이 1장뿐이거나 다른 매물과 배경이 같으면 추가 사진을 요청한다.",
    "‘급처’ ‘오늘만’ 같은 문구로 판단 시간을 줄이려는 매물은 하루 묵혀 본다.",
    "박스 없는 벌크는 각인·구성 사진을 받고, 없으면 거래를 미룬다.",
])}
{note("직거래 장소", "낮 시간대 지하철역 개찰구 안쪽이나 매장 앞처럼 사람이 많은 곳이 안전합니다. 고가 피규어·레고는 현장에서 구성품을 세어 보고, 자리에서 바로 송금하지 말고 확인이 끝난 뒤 보내세요.")}
{links([("중고 3사 시세 전체", "/used/"), ("치이카와 인형 시세", "/used/chiikawa-plush/"), ("건프라 RG 시세", "/used/gundam-rg/"), ("가짜·호환품 구별법", "/theme/fake/")])}
<h2>자주 묻는 질문</h2>
{faq_html([
    ("중앙값과 평균은 뭐가 다른가요?", "평균은 1원 미끼나 미개봉 프리미엄에 쉽게 끌려갑니다. 중앙값은 매물을 가격순으로 세웠을 때 한가운데 값이라, 실제로 거래되는 가격에 가깝습니다."),
    ("표본이 몇 건이면 믿을 만한가요?", "20건 이상이면 중앙값이 안정적입니다. 10건 아래는 하루 사이에도 20%씩 움직이니, 매물 3~4개를 직접 비교하는 게 낫습니다."),
    ("세 곳 중 어디가 가장 싼가요?", "품목마다 다릅니다. 다만 같은 상태 기준으로는 당근 직거래가 가장 낮고, 번개장터가 수수료만큼 높습니다. 중고나라는 매물 수가 많아 협상 여지가 큽니다."),
])}
</div>
"""


def guide_lego():
    rows = [
        ["아이콘 21065 사그라다 파밀리아", w(med("레고 아키텍처 21065 사그라다 파밀리아", 1000000)), "5건"],
        ["아이콘 10316 리븐델", w(med("레고 아이콘 10316 리븐델", 465000)), "60건"],
        ["테크닉 42172 맥라렌 P1", w(med("레고 테크닉 42172 맥라렌 P1", 437500)), "26건"],
        ["원피스 75639 고잉 메리호", w(med("레고 원피스 75639 고잉 메리호", 138500)), "48건"],
        ["스타워즈 75433 장고 펫의 스타쉽", w(med("레고 스타워즈 75433 장고 펫의 스타쉽", 59000)), "13건"],
        ["스피드챔피언 77256 타임머신", w(med("레고 스피드챔피언 77256 타임머신", 37000)), "27건"],
    ]
    return f"""
<div class="art">
<h2>먼저 결론</h2>
<p class="lead">단종 레고 중고는 세트 완성도보다 미니피규어가 정품인지, 흰색 브릭이 변색되지 않았는지가 값을 가릅니다. 이 두 가지가 확인되지 않으면 시세보다 20~30% 낮게 부르는 게 맞습니다.</p>
<p>박스와 설명서는 값에 영향을 주지만, 없어도 조립에는 지장이 없습니다. 반대로 미피가 호환품으로 바뀌었거나 흰 브릭이 누렇게 변한 세트는 같은 세트라도 다른 물건으로 봐야 합니다.</p>
{stat_row([("확인 항목", "12가지"), ("값이 가장 크게 깎이는 것", "미피·변색"), ("시세 기준", "중고 중앙값"), ("표본", "1,516건")])}
<h2>사진으로 판정하는 다섯 가지</h2>
<ol>
<li><b>미피 각인.</b> 미니피규어 발밑·다리 옆·목에 LEGO 각인이 있어야 합니다. 확대 사진을 요청하고, 흐리면 각도를 바꿔 다시 받으세요.</li>
<li><b>브릭 스터드 로고.</b> 모든 스터드에 LEGO가 찍혀 있습니다. 호환 브릭은 각인이 없거나 뭉개져 있습니다.</li>
<li><b>흰색 브릭 변색.</b> 형광등 아래에서 노란기·갈색기가 보이면 황변입니다. 흰색·회색 브릭이 많은 세트는 특히 확인하세요.</li>
<li><b>스티커 상태.</b> 9526처럼 스티커가 많은 세트는 붙인 상태·기포·들뜸을 봅니다. 스티커가 없는 세트는 완성도가 떨어집니다.</li>
<li><b>부품 누락.</b> 판매자가 세트 번호와 부품표를 알고 있는지 물어보세요. 벌크에서 골라 담은 세트는 누락이 흔합니다.</li>
</ol>
<h2>지금 단종 세트 시세</h2>
{table(["세트", "중고 중앙값", "표본"], rows, 500)}
<p>21065 사그라다 파밀리아는 5건뿐이지만 100만 원 선입니다. 표본이 적은 대형 단종 세트는 중앙값이 하루 만에 10만 원씩 움직이니, 매물 두세 개를 직접 비교해야 합니다. 반대로 10316 리븐델은 60건이 모여 46만 원대가 안정적입니다.</p>
<h2>커스텀과 비정품의 경계</h2>
<p>10123 클라우드 시티처럼 오래된 세트는 헬멧·부품 일부가 비정품으로 교체된 매물이 많습니다. 부품 교체 자체는 값이 크게 떨어지지 않지만, 미니피규어가 호환품이면 이야기가 달라집니다.</p>
<p>제목·설명에 ‘호환’ ‘자체제작’ ‘커스텀’ ‘중국산’이 있으면 정품 시세와 비교하면 안 됩니다. 커스텀은 커스텀 시세가 따로 있습니다. 판매자가 정품이라고 하면 미피 각인 사진을 요구하세요.</p>
<h2>벌크와 세트는 다른 물건</h2>
<p>‘레고 벌크·부품’은 60건 표본에 중앙값 5만 원입니다. 같은 검색어에 세트와 부품이 섞여 나오기 때문에, 세트를 찾을 때는 세트 번호를 넣어 검색해야 합니다. 부품 매물은 원하는 브릭을 골라 담는 용도로만 보세요.</p>
{checklist([
    "미피 발·다리·목 각인 확대 사진을 받았다.",
    "흰색·회색 브릭 변색 사진을 형광등 아래에서 확인했다.",
    "박스·설명서 유무와 스티커 부착 상태를 확인했다.",
    "세트 번호와 부품표가 맞는지 판매자에게 물었다.",
    "제목에 호환·자체제작·커스텀 문구가 없는지 봤다.",
    "표본 10건 미만 세트는 매물 3개 이상을 비교했다.",
])}
{links([("레고 마블 76345 시세", "/used/lego-76345/"), ("레고 10316 리븐델 시세", "/used/lego-10316/"), ("레고 최저가 비교", "/?cat=lego"), ("가짜·호환품 구별법", "/theme/fake/")])}
<h2>자주 묻는 질문</h2>
{faq_html([
    ("박스가 없으면 얼마나 깎아야 하나요?", "같은 세트 중앙값에서 10% 안팎을 빼는 게 일반적입니다. 설명서까지 없으면 15% 정도로 봅니다. 다만 단종 세트는 박스 유무보다 미피·변색이 값에 더 크게 작용합니다."),
    ("미피가 호환품이면 얼마인가요?", "정품 미피 시세를 빼고 계산해야 합니다. 미피 하나가 세트 값의 10~30%를 차지하는 경우도 있어, 같은 세트라도 체감 가격이 크게 달라집니다."),
    ("변색은 되돌릴 수 있나요?", "과산화수소와 자외선으로 표백하는 방법이 있지만, 브릭이 약해지고 재변색이 빨라질 수 있습니다. 표백한 세트는 다시 팔 때 값이 떨어집니다."),
])}
</div>
"""


def guide_gunpla():
    hg = med("HG 건담 프라모델", 27000)
    rg = med("RG 건담 프라모델", 40000)
    mg = med("MG 건담 프라모델", 50000)
    pg = med("PG 건담 프라모델", 250000)
    return f"""
<div class="art">
<h2>먼저 결론</h2>
<p class="lead">처음이면 HG 1/144부터 사세요. 조립 2시간 안쪽, 가격 2만 원 안팎이라 실패해도 부담이 적습니다. RG는 같은 크기에서 디테일이 두 배가 되지만 부품이 잘 부러지고, MG·PG는 크기와 조립 시간이 확 늘어납니다.</p>
<p>등급은 크기만 다른 게 아니라 부품 수·색분할·내부 프레임이 다릅니다. 같은 건담이라도 HG와 MG는 완성품 인상이 전혀 다릅니다.</p>
{stat_row([("HG 중고 중앙값", w(hg)), ("RG", w(rg)), ("MG", w(mg)), ("PG", w(pg))])}
{table(["등급", "스케일·크기", "부품 수 감각", "조립 시간", "중고 중앙값", "표본"], [
    ["HG", "1/144 · 13cm", "100~200개", "1~2시간", w(hg), "60건"],
    ["RG", "1/144 · 13cm", "300~400개", "3~4시간", w(rg), "60건"],
    ["MG", "1/100 · 18cm", "400~600개", "5~8시간", w(mg), "60건"],
    ["PG", "1/60 · 30cm", "700개 이상", "10시간 이상", w(pg), "60건"],
], 620)}
<p>중고 중앙값은 각 등급 60건씩 모은 값입니다. HG 2만 7천 원, RG 4만 원, MG 5만 원, PG 25만 원으로 등급이 오를수록 뜁니다. 부품 수와 조립 시간은 등급별 통상 범위이고, 키트에 따라 달라집니다. 같은 등급 안에서도 중고가가 지나치게 싸면 조립 완료품이나 파손품일 수 있습니다.</p>
<h2>HG — 입문은 이 등급으로</h2>
<p>HG는 색분할이 단순하고 접착제가 필요 없습니다. 최신 HG는 관절 가동 범위가 넓어 서 있는 자세만으로도 충분히 볼 만합니다. 2만 원 안쪽 키트가 많아 두세 개 사서 조립 감각을 익히기 좋습니다.</p>
<p>단점은 디테일입니다. 데칼이 적고 내부 프레임이 없어, 들었을 때 가볍습니다. 그래도 첫 키트로는 이만한 게 없습니다.</p>
<h2>RG — 같은 크기, 두 배 디테일</h2>
<p>RG는 1/144인데 내부 프레임과 색분할이 들어갑니다. 작은 부품이 많아 니퍼로 잘라내다가 파손되기 쉽고, 데칼 붙이는 시간이 조립 시간만큼 듭니다. 손끝이 큰 사람이나 첫 조립이라면 건너뛰세요.</p>
<h2>MG — 1/100의 기준</h2>
<p>MG는 18cm 안팎으로 책상에 두기 좋고, 내부 프레임이 있어 관절을 움직이는 재미가 있습니다. 조립에 반나절이 걸려 주말 취미로 맞습니다. 중고로 살 때는 조립 완료품이 많은데, 관절이 헐거워졌는지 사진으로 확인해야 합니다.</p>
<h2>PG — 크기와 시간을 각오</h2>
<p>PG는 30cm가 넘고 부품이 700개를 넘습니다. 조립에 10시간 이상 걸리고, 완성품을 둘 자리도 필요합니다. 중고 중앙값 25만 원은 신품보다 낮지만, 조립 완료품이면 파손·변색 확인이 필수입니다.</p>
{note("중고 건프라 주의", "조립 완료품은 관절 헐거움·파손·런너 없음이 흔합니다. ‘미조립’이라고 해도 런너가 잘려 있으면 부품 누락을 확인해야 합니다. 다반 같은 비반다이 키트는 가격이 절반 이하인 대신 정품과 재질·맞음새가 다릅니다.")}
<h2>도구는 3만 원이면 시작</h2>
{checklist([
    "니퍼(커터) — 1만 원대면 충분. 손톱깎이로 자르면 흰 자국이 남는다.",
    "사포(400·600·1000방) — 커터 자국 정리에 필요하다.",
    "먹선 펜(0.3mm 회색·검정) — 같은 키트도 인상이 달라진다.",
    "핀셋·커터 매트 — 작은 데칼과 부품에 쓴다.",
])}
{links([("건프라 최저가 비교", "/?q=건프라"), ("HG 중고 시세", "/used/gundam-hg/"), ("PG 중고 시세", "/used/gundam-pg/"), ("건담베이스 코엑스", "/spot/gundam-coex/")])}
<h2>자주 묻는 질문</h2>
{faq_html([
    ("HG와 RG 중 뭐가 먼저인가요?", "HG입니다. RG는 부품이 작고 데칼이 많아 첫 조립에서 부러뜨리기 쉽습니다. HG 두 개를 조립한 뒤 RG로 넘어가면 실패가 줄어듭니다."),
    ("중고 조립품을 사도 되나요?", "가격이 신품의 절반 이하면 고려할 만합니다. 다만 관절 헐거움·파손·데칼 들뜸을 사진으로 확인하고, ‘미조립’ 표기라도 런너 상태를 물어보세요."),
    ("다반은 가품인가요?", "반다이 정품은 아닙니다. 무단 복제 키트로 보는 시각이 많고, 재질·맞음새가 다릅니다. 가격이 절반 이하라면 이 차이를 감안해야 합니다."),
])}
</div>
"""


def guide_character_fake():
    rows = [
        ["치이카와 인형", w(med("치이카와 인형", 25000)), "60건"],
        ["산리오 인형", w(med("산리오 인형", 16750)), "60건"],
        ["쿠로미 인형", w(med("쿠로미 인형", 15250)), "60건"],
        ["라부부", w(med("라부부", 25500)), "60건"],
        ["팝마트 몰리", w(med("팝마트 몰리", 44500)), "60건"],
        ["스컬판다", w(med("팝마트 스컬판다", 20500)), "60건"],
    ]
    return f"""
<div class="art">
<h2>먼저 결론</h2>
<p class="lead">캐릭터 인형·피규어 가품은 가격이 정가의 절반 이하이거나, 사진에 행택이 없거나, 얼굴 인쇄가 번진 경우가 대부분입니다. 이 세 가지 중 두 개가 걸리면 거래를 미루세요.</p>
<p>키덜트드롭 중고 표본 1,516건에는 치이카와·산리오·라부부·팝마트가 모두 들어 있습니다. 정품 중고 중앙값을 알고 있으면, 지나치게 싼 매물을 바로 걸러낼 수 있습니다.</p>
{table(["품목", "정품 중고 중앙값", "표본"], rows, 440)}
<p>라부부 중고 중앙값은 2만 5,500원, 몰리는 4만 4,500원입니다. 블라인드박스 정가가 2만 원 안팎인 것을 감안하면, 1만 원 이하 매물은 가품이거나 파손품입니다.</p>
<h2>사진으로 확인하는 여섯 가지</h2>
<ol>
<li><b>행택·정품 스티커.</b> 산리오는 © 표기와 행택이, 팝마트는 박스 홀로그램 스티커가 있습니다. 행택을 가린 사진만 있으면 요청하세요.</li>
<li><b>얼굴 인쇄.</b> 눈·볼 인쇄가 번지거나 좌우가 다르면 가품 가능성이 큽니다. 확대 사진에서 눈동자 테두리를 보세요.</li>
<li><b>박음질과 원단.</b> 정품은 박음질 간격이 일정하고 솔기가 안쪽으로 들어갑니다. 실밥이 겉으로 튀어나오면 의심하세요.</li>
<li><b>각인.</b> 라부부는 발바닥·꼬리 쪽에 각인이, 치이카와는 꼬리표에 브랜드 표기가 있습니다.</li>
<li><b>색·비율.</b> 가품은 정품보다 얼굴이 넓거나 팔이 짧습니다. 정품 사진과 나란히 놓고 비교하세요.</li>
<li><b>포장.</b> 정품은 비닐 포장에 로고가 인쇄된 경우가 많고, 가품은 무지 비닐에 담겨 오는 경우가 흔합니다.</li>
</ol>
<h2>판매자에게 요청할 사진 다섯 장</h2>
{checklist([
    "행택·정품 스티커가 보이는 정면 사진",
    "얼굴 확대(눈·볼 인쇄)",
    "발바닥·꼬리표 각인",
    "박음질 안쪽과 원단 질감",
    "구매 영수증 또는 구매처 화면(가리지 않은 날짜)",
])}
<h2>가품을 받았을 때</h2>
<p>플랫폼 안전결제를 썼다면 수령 후 7일 안에 분쟁 신청이 가능합니다. 계좌이체로 샀다면 환불이 어렵기 때문에, 고가 캐릭터는 반드시 플랫폼 결제를 쓰세요. 판매자에게는 ‘정품이라면 행택 사진을 보내 달라’고 요구하고, 답이 없으면 신고로 넘어가는 게 빠릅니다.</p>
{note("가격 이상 신호", "정품 중고 중앙값의 50% 이하이거나, 같은 판매자가 같은 상품을 10개 이상 연속으로 올리고 있으면 재고형 가품을 의심하세요. 인기 캐릭터는 가품 유통이 빠릅니다.")}
{links([("라부부 중고 시세", "/used/labubu/"), ("치이카와 인형 시세", "/used/chiikawa-plush/"), ("산리오 인형 시세", "/used/sanrio-plush/"), ("가품 구별 도구", "/tools/fake-check/"), ("치이카와 최저가", "/?q=치이카와")])}
<h2>자주 묻는 질문</h2>
{faq_html([
    ("라부부 정품은 어떻게 구별하나요?", "박스 홀로그램 스티커, 발바닥 각인, 치아 인쇄의 선명도를 봅니다. 정가의 절반 이하라면 가품일 가능성이 큽니다."),
    ("산리오 인형은 행택이 없으면 가품인가요?", "중고는 행택이 없는 경우도 많습니다. 다만 © 표기 각인과 박음질이 확인되지 않으면 가품과 구별하기 어렵습니다."),
    ("가품인 걸 모르고 샀는데 환불되나요?", "플랫폼 결제라면 분쟁 신청으로 환불받을 수 있습니다. 계좌이체 거래는 환불이 어려워, 고가 캐릭터는 플랫폼 결제를 권합니다."),
])}
</div>
"""


def guide_card_supplies():
    return f"""
<div class="art">
<h2>먼저 결론</h2>
<p class="lead">포켓몬·원피스 카드는 63×88mm라 66×91mm 슬리브가 맞습니다. 보관만 할 거면 슬리브 100매(1,100~1,800원)와 바인더 하나면 되고, 고가 카드는 35PT 탑로더를 한 겹 더 씌우세요.</p>
<p>규격이 1~2mm 어긋나면 카드가 휘거나 슬리브가 뜹니다. 슬리브는 여유 2~3mm, 탑로더는 카드보다 10mm 이상 커야 안전합니다.</p>
{table(["용품", "규격", "역할", "실측 가격"], [
    ["트레이딩 카드", "63×88mm", "포켓몬·원피스·유희왕 공통", "—"],
    ["슬리브", "66×91mm", "기스·먼지 방지", "100매 1,100~1,800원"],
    ["퍼펙트핏", "64×89mm", "슬리브 안에 한 겹 더", "판매처별"],
    ["탑로더", "76×102mm(3×4인치)", "고가 카드 고정", "35PT 25매 4,330원"],
    ["바인더", "9포켓 400장", "보관·정리", "13,800원"],
    ["속지", "9포켓 10매", "바인더 추가", "3,150원"],
], 560)}
<h2>두께(pt) 고르는 법</h2>
<p>탑로더 두께는 pt로 표기합니다. 35PT는 일반 카드 한 장에 맞고, 홀로그램·특수 가공 카드는 55PT, 여러 장을 겹쳐 보관할 때는 100PT 이상을 씁니다. 두꺼울수록 카드가 덜 휘지만 부피가 커져 바인더에 안 들어갑니다.</p>
<h2>보관 세팅 세 가지</h2>
<h3>1. 입문 — 슬리브 + 바인더 (약 1만 5천 원)</h3>
<p>슬리브 100매와 9포켓 바인더 하나면 일반 카드 400장을 정리할 수 있습니다. 자주 꺼내 보는 카드에 맞고, 비용이 가장 적습니다.</p>
<h3>2. 고가 카드 — 슬리브 + 탑로더 (약 5천 원)</h3>
<p>슬리브를 씌운 카드를 탑로더에 넣으면 카드가 움직이지 않아 모서리 손상이 줄어듭니다. 25매입 한 팩이면 고가 카드 25장을 보호할 수 있습니다.</p>
<h3>3. 장기 보관 — 퍼펙트핏 + 슬리브 + 탑로더</h3>
<p>먼지와 습기를 세 겹으로 막습니다. 다만 겹이 많아지면 카드가 휘기 쉬워, 보관함에 눌러 두는 편이 좋습니다.</p>
{note("이중 슬리브 주의", "슬리브 두 겹은 카드가 미끄러지지 않는 장점이 있지만, 공기가 차면 카드가 휩니다. 보관 중이라면 무거운 책 아래에 눌러 두고, 습도가 높은 여름에는 제습제를 함께 넣으세요.")}
<h2>보관 환경</h2>
{checklist([
    "직사광선을 피한다. 홀로그램 카드는 햇빛에 색이 바랜다.",
    "습도 40~50%를 유지한다. 장마철에는 제습제를 넣는다.",
    "바인더는 세워 보관한다. 눕혀 두면 아래쪽 카드가 휜다.",
    "고가 카드는 탑로더에 넣고, 바인더와 분리해 보관한다.",
])}
{links([("탑로더 최저가", "/?q=탑로더"), ("카드 슬리브 최저가", "/?q=카드%20슬리브"), ("포켓몬 카드 시세", "/used/pokemon-card/"), ("카드 매장 지도", "/theme/card-shops/")])}
<h2>자주 묻는 질문</h2>
{faq_html([
    ("슬리브 규격은 어떻게 고르나요?", "카드 크기보다 가로·세로 2~3mm 큰 것을 고릅니다. 포켓몬·원피스는 66×91mm가 표준이고, 퍼펙트핏은 64×89mm입니다."),
    ("탑로더 35PT면 충분한가요?", "일반 카드 한 장은 35PT로 충분합니다. 홀로그램·특수 가공 카드나 여러 장을 겹칠 때는 55PT 이상을 쓰세요."),
    ("바인더에 바로 꽂아도 되나요?", "슬리브에 넣은 뒤 바인더에 꽂는 게 좋습니다. 바인더 포켓에 바로 넣으면 카드 윗면이 긁힙니다."),
])}
</div>
"""


def guide_calendar():
    try:
        cal = json.load(open(os.path.join(ROOT, "data", "calendar.json"), encoding="utf-8"))["cal"]
    except Exception:
        cal = []
    months = {}
    cats = {}
    for x in cal:
        months[x.get("d", "")[:7]] = months.get(x.get("d", "")[:7], 0) + 1
        cats[x.get("cat", "")] = cats.get(x.get("cat", ""), 0) + 1
    n_all = len(cal) or 485
    jan1 = sum(1 for x in cal if x.get("d") == "2027-01-01")
    mrows = [[f"{k[:4]}년 {int(k[5:7])}월", f"{v}건"] for k, v in sorted(months.items()) if re.fullmatch(r"\d{4}-\d{2}", k)]
    return f"""
<div class="art">
<h2>먼저 결론</h2>
<p class="lead">2027년 1월 1일 하루에만 {jan1}건이 나옵니다. 레고 신작이 이 날 몰리기 때문에, 원하는 세트가 있으면 12월 안에 예약하거나 발매일 오전에 재고를 확인해야 합니다.</p>
<p>키덜트드롭 캘린더에 정리된 일정은 {n_all}건입니다. 레고 {cats.get('lego',0)}건, 가챠 {cats.get('gacha',0)}건, 피규어 {cats.get('figure',0)}건, 게임 {cats.get('game',0)}건, 카드 {cats.get('card',0)}건으로 2026년 12월부터 2027년 6월까지 퍼져 있습니다.</p>
{stat_row([("정리한 일정", f"{n_all}건"), ("1월 1일", f"{jan1}건"), ("가장 많은 품목", "레고"), ("기간", "7개월")])}
{table(["발매 월", "일정"], mrows, 360)}
<h2>예약구매는 언제 하는 게 좋나</h2>
<p>레고 한정판은 공식 공지가 나온 뒤 1~2주 안에 예약이 닫힙니다. 인기 세트는 예약 오픈 당일 오전에 마감되기도 하니, 관심 세트는 발매 두 달 전부터 공지를 보는 게 안전합니다.</p>
<p>가챠·쿠지는 예약 개념이 없고 발매 주에 매장에 풀립니다. 일본 발매가 먼저이고 국내는 2~4주 늦게 들어오는 경우가 많아, 국내 매장 재고를 기다릴지 직구할지 결정해야 합니다.</p>
<h2>플미가 붙는 구간</h2>
<p>발매 후 2~4주가 가장 비쌉니다. 물량이 풀리고 재판·재입고가 잡히면 가격이 내려갑니다. 급하지 않다면 발매 직후에 사지 말고, 한 달 뒤 중고 시세를 보는 편이 낫습니다.</p>
<p>반대로 단종이 확정된 세트는 기다릴수록 비싸집니다. 10316 리븐델처럼 단종된 대형 세트는 중고 중앙값이 46만 원대로, 신품 재고가 없으면 가격이 더 오릅니다.</p>
{note("알림 설정", "캘린더에서 관심 품목을 찾고, 가격은 찜 목록에 담아 두면 변동을 볼 수 있습니다. 발매일이 같은 날 몰리는 품목은 우선순위를 정해 두세요.")}
{checklist([
    "발매 두 달 전 — 공식 공지 확인, 예약 오픈일 메모",
    "발매 한 달 전 — 예약처별 가격·사은품 비교",
    "발매일 — 오전 재고 확인(공식몰·대형마트)",
    "발매 2~4주 — 플미 구간, 급하지 않으면 대기",
    "발매 3개월 후 — 재판·재입고 여부 확인",
])}
{links([("발매 캘린더", "/cal/"), ("2027년 1월 일정", "/cal/2027-01/"), ("레고 일정", "/cal/lego/"), ("플미 신제품 정리", "/theme/new-release/")])}
<h2>자주 묻는 질문</h2>
{faq_html([
    ("1월 1일에 왜 이렇게 많이 나오나요?", "레고가 연초에 신작을 한꺼번에 공개하는 일정을 따르기 때문입니다. 이 날은 인기 세트부터 빠르게 품절됩니다."),
    ("예약 구매가 정가인가요?", "대체로 정가입니다. 다만 예약처에 따라 사은품·배송비가 달라 총액이 다를 수 있습니다."),
    ("일본 정가는 국내와 얼마나 차이 나나요?", "가챠는 일본 300~500엔, 국내 1,000~2,000원대가 흔합니다. 환율과 운송료가 붙어 국내가 조금 더 비쌉니다."),
])}
</div>
"""


def guide_kuji():
    kuji_n = CAT_CNT.get("kuji", 0)
    hong = zone_cats("홍대·연남·합정").get("kuji", 0)
    return f"""
<div class="art">
<h2>먼저 결론</h2>
<p class="lead">가챠 올클은 종류 수의 약 1.5~3배를 뽑아야 하고, 쿠지 올클은 세트를 통째로 사는 게 정가입니다. 6종 가챠를 1회 500원에 올클하려면 기대값이 7,350원입니다.</p>
<p>뽑기 전에 종류 수와 1회 가격만 알면 예산을 계산할 수 있습니다. 계산 없이 뽑으면 같은 캐릭터가 서너 개씩 나옵니다.</p>
{table(["종류 수", "올클 기대 뽑기", "1회 500원", "1회 1,000원"], [
    ["4종", "8.3회", "4,170원", "8,330원"],
    ["6종", "14.7회", "7,350원", "14,700원"],
    ["8종", "21.7회", "10,870원", "21,740원"],
    ["10종", "29.3회", "14,650원", "29,290원"],
    ["12종", "37.2회", "18,620원", "37,240원"],
], 480)}
<p>이 표는 모든 종류가 같은 확률로 나온다고 가정한 값입니다. 실제 가샤폰은 캐릭터별 배분이 달라 인기 캐릭터가 늦게 나오는 경우가 많습니다. 그래서 기대값보다 더 뽑는 일이 흔합니다.</p>
<h2>쿠지는 세트로 사는 게 정가</h2>
<p>이치방쿠지는 한 세트에 60~80장이 들어 있고, 1회 700~1,500원입니다. 올클을 노린다면 한 장씩 뽑는 것보다 세트 구매가 싸고, 라스트원상은 마지막 한 장을 뽑은 사람에게 갑니다.</p>
<p>매장에 남은 장수가 적을수록 라스트원상 확률이 올라갑니다. 매장에 물어보면 남은 수를 알려 주는 곳도 있으니, 라스트원상이 목적이면 먼저 물어보세요.</p>
<h2>쿠지 매장은 어디가 많은가</h2>
<p>지도에 등록된 쿠지 취급 매장은 {kuji_n}곳이고, 홍대·연남·합정에 {hong}곳으로 가장 많습니다. 같은 라인업이라도 매장마다 재고·1회 가격·라스트원상 구성이 달라, 두세 곳을 비교하면 1,000원 이상 차이가 나기도 합니다.</p>
{note("중복 처리", "같은 캐릭터가 여러 개 나오면 매장 교환 게시판이나 커뮤니티 장터를 이용합니다. 가챠는 같은 시리즈끼리 교환 수요가 꾸준합니다.")}
{checklist([
    "종류 수와 1회 가격을 먼저 확인한다.",
    "올클 목표면 기대값과 세트 구매가를 비교한다.",
    "쿠지는 남은 장수를 물어보고 라스트원상 가능성을 본다.",
    "예산은 뽑기 전에 정하고, 그만큼만 현금으로 가져간다.",
])}
{links([("가챠 계산기", "/tools/calc/"), ("이치방쿠지 매장 총정리", "/theme/kuji/"), ("홍대 가챠 매장", "/spot/hongdae/"), ("가챠 최저가", "/?cat=gacha")])}
<h2>자주 묻는 질문</h2>
{faq_html([
    ("올클 기대값은 어떻게 계산하나요?", "종류 수를 n이라고 할 때 n×(1+1/2+…+1/n)이 기대 뽑기 횟수입니다. 6종이면 약 14.7회, 10종이면 29.3회입니다."),
    ("쿠지 세트는 어디서 사나요?", "쿠지 취급 매장에서 세트 판매를 하는 곳이 있습니다. 재고가 남아 있을 때만 가능하니 매장에 먼저 문의하세요."),
    ("라스트원상은 뭔가요?", "쿠지의 마지막 한 장을 뽑은 사람에게 주는 상품입니다. 라인업마다 구성이 다르고, 남은 장수가 적을수록 확률이 올라갑니다."),
])}
</div>
"""


def guide_method():
    return f"""
<div class="art">
<h2>먼저 결론</h2>
<p class="lead">키덜트드롭은 판매처가 공개한 상품가에 배송비를 더해 총액 순으로 보여 줍니다. 1원 미끼, 호환품, 이미지 없는 상품은 뒤로 보내고, 중고는 평균 대신 중앙값을 씁니다.</p>
<p>가격 비교 사이트의 숫자는 만드는 방식에 따라 크게 달라집니다. 이 글은 어떤 숫자를 어떤 순서로 계산하는지 공개하는 글입니다.</p>
{stat_row([("오프라인 매장", f"{N_STORES:,}곳"), ("중고 표본", "1,516건"), ("비교 품목", "30종"), ("가격 갱신", "30분 순환")])}
<h2>어디서 모으나</h2>
<p>국내 전문몰 90여 곳과 종합몰, 중고 3사(당근마켓·중고나라·번개장터)를 같은 검색어로 조회합니다. 오프라인 매장은 공개된 가게 정보를 정리해 {N_STORES:,}곳을 지도에 올렸습니다.</p>
<p>전문몰은 레고·피규어·카드·건프라·가챠·보드게임처럼 취미별로 나눠 등록돼 있습니다. 종합몰은 상품 수가 많아 검색어가 정확할 때만 결과를 씁니다.</p>
<h2>어떻게 정렬하나</h2>
<ol>
<li><b>배송비를 더한다.</b> 상품가가 아니라 배송비 포함 총액으로 줄을 세웁니다.</li>
<li><b>이상 고점을 뺀다.</b> 판매처 중앙값의 1.6배를 넘는 호가는 순위에서 제외합니다.</li>
<li><b>할인율에 상한을 둔다.</b> 표시 할인율이 50%를 넘으면 실제 판매가를 다시 확인합니다.</li>
<li><b>단품·부품을 뒤로 보낸다.</b> 미피 단품, 부품, 액세서리는 세트 비교에서 뒤로 밀립니다.</li>
<li><b>제휴 여부와 무관하게 정렬한다.</b> 제휴 링크는 클릭 시점에만 표시하고, 순위에는 영향을 주지 않습니다.</li>
</ol>
<h2>중고는 왜 중앙값인가</h2>
<p>평균은 1원짜리 미끼 매물과 미개봉 프리미엄에 쉽게 끌려갑니다. 중앙값은 매물을 가격순으로 세웠을 때 한가운데 값이라 실제 거래 가격에 가깝습니다. 표본이 20건 미만인 품목은 페이지를 만들지 않습니다.</p>
<h2>얼마나 자주 바뀌나</h2>
<p>검색 결과는 30분 단위로 순환 저장해 보여 주고, 오늘의 핫딜은 매일 오전 8시에 갱신합니다. 가격은 판매처 사정에 따라 하루에도 여러 번 바뀌므로, 결제 전 판매처 페이지에서 한 번 더 확인하는 게 정확합니다.</p>
{note("한계", "일부 판매처 가격은 카드혜택가·쿠폰가일 수 있고 품절은 실시간 반영하지 않습니다. 같은 이름의 다른 상품이 섞이는 오매칭이 드물게 생길 수 있어, 화면의 신고 버튼이나 메일로 알려 주시면 바로 고칩니다.")}
{checklist([
    "가격은 확인 시점 기준이며 실시간 결제 금액과 다를 수 있다.",
    "제휴 링크는 표시하지만 순위에는 영향을 주지 않는다.",
    "중고 거래 당사자는 각 플랫폼의 판매자·구매자이며 사이트는 중개하지 않는다.",
    "매장 영업시간은 공개 정보 기준이라 방문 전 확인이 필요하다.",
])}
{links([("최저가 비교", "/deal/"), ("중고 3사 시세", "/used/"), ("동네별 성지", "/spot/"), ("서비스 소개", "/about/")])}
<h2>자주 묻는 질문</h2>
{faq_html([
    ("가격은 실시간인가요?", "검색 결과는 30분 단위로 갱신해 보여 주고, 상품 상세는 판매처에서 다시 조회합니다. 판매처 재고·가격이 바뀌면 차이가 날 수 있습니다."),
    ("제휴 링크가 순위를 올리나요?", "아닙니다. 총액 순으로 정렬하고, 제휴 여부는 클릭 시점에만 표시합니다."),
    ("오매칭을 발견하면 어떻게 하나요?", "상품 화면의 신고 버튼이나 kidultdrop.kr@gmail.com으로 알려 주세요. 확인 후 순위에서 빼거나 수정합니다."),
])}
</div>
"""


GUIDES = [
    {"slug": "shipping-total-price", "cat": "사기 전에", "title": "배송비 포함 총액으로 비교해야 하는 이유",
     "desc": "상품가 1위와 배송비 포함 총액 1위가 갈린 실제 사례 2건과, 결제 전에 총액을 다시 계산하는 6단계를 정리했습니다.",
     "min": 5, "body": guide_shipping, "tags": ["레고", "배송비", "총액"]},
    {"slug": "seoul-gacha-route", "cat": "매장·동선", "title": "서울 가챠·피규어 성지 동선 — 홍대·국전·용산·강남",
     "desc": "지도에 등록된 매장 수와 좌표로 계산한 도보 순서로 홍대·용산·서초·강남 네 동네를 비교했습니다.",
     "min": 7, "body": guide_route, "tags": ["가챠", "피규어", "동선"]},
    {"slug": "used-market-3-apps", "cat": "중고·가품", "title": "당근·중고나라·번개장터, 같은 물건도 가격이 다르다",
     "desc": "1,516건·30종 표본으로 세 플랫폼의 중앙값 차이를 정리하고, 살 때와 팔 때 각각 어디를 먼저 볼지 적었습니다.",
     "min": 6, "body": guide_used, "tags": ["중고", "시세", "거래"]},
    {"slug": "lego-old-brick-check", "cat": "중고·가품", "title": "단종 레고 중고로 살 때 확인할 12가지",
     "desc": "미니피규어 각인부터 변색·박스·스티커까지 사진으로 판정하는 기준과, 단종 세트의 실제 중고 시세를 정리했습니다.",
     "min": 7, "body": guide_lego, "tags": ["레고", "단종", "체크리스트"]},
    {"slug": "gunpla-grade-guide", "cat": "사기 전에", "title": "건프라 HG·RG·MG·PG, 처음엔 뭘 사야 할까",
     "desc": "등급별 크기·부품 수·조립 시간·가격대를 중고 중앙값과 함께 비교하고, 입문자가 사는 순서를 정리했습니다.",
     "min": 6, "body": guide_gunpla, "tags": ["건프라", "입문", "등급"]},
    {"slug": "chiikawa-sanrio-fake-check", "cat": "중고·가품", "title": "치이카와·산리오·라부부 가품 구별, 사진으로 확인하는 6가지",
     "desc": "행택·각인·박음질·가격 이상 신호까지. 중고 표본에서 확인한 품목별 정품 중앙값과 대처법을 정리했습니다.",
     "min": 6, "body": guide_character_fake, "tags": ["가품", "치이카와", "라부부"]},
    {"slug": "card-sleeve-toploader", "cat": "보관", "title": "카드 슬리브·탑로더 규격 고르는 법",
     "desc": "63×88mm 카드에 맞는 슬리브와 탑로더 두께 선택, 실제 판매가로 계산한 보관 세팅 3가지를 정리했습니다.",
     "min": 5, "body": guide_card_supplies, "tags": ["카드", "보관", "슬리브"]},
    {"slug": "preorder-calendar-tips", "cat": "사기 전에", "title": "2027년 1월 1일, 135개가 한꺼번에 나온다",
     "desc": "485건 발매 일정과 사전예약 50건을 월별로 정리하고, 정가로 사는 타이밍과 놓쳤을 때의 대응을 적었습니다.",
     "min": 6, "body": guide_calendar, "tags": ["발매", "예약", "캘린더"]},
    {"slug": "gacha-kuji-odds", "cat": "매장·동선", "title": "가챠·이치방쿠지, 뽑기 전에 계산해 보기",
     "desc": "올클 기대값과 라스트원상 조건을 실제 1회 가격으로 계산했습니다. 전국 쿠지 매장 수와 홍대 밀도도 함께.",
     "min": 5, "body": guide_kuji, "tags": ["가챠", "쿠지", "확률"]},
    {"slug": "price-data-method", "cat": "보관", "title": "키덜트드롭 가격은 어떻게 만들어지나",
     "desc": "전문몰과 중고 3사를 어떤 기준으로 비교하고, 어떤 상품을 뒤로 보내는지 공개합니다.",
     "min": 4, "body": guide_method, "tags": ["가격", "기준", "투명성"]},
]


# ───────────────────────── 허브 · 소개 · 정책 ─────────────────────────
def hub():
    cats = ["사기 전에", "매장·동선", "중고·가품", "보관"]
    blocks = []
    for c in cats:
        cards = "".join(
            f'<a class="gcard" href="/guide/{g["slug"]}/">{_gicon(g["slug"], g["cat"])}<div class="gt">{e(g["title"])}</div>'
            f'<div class="gd">{e(g["desc"])}</div><div class="gm">{g["min"]}분 · {e(", ".join(g["tags"]))}</div></a>'
            for g in GUIDES if g["cat"] == c)
        blocks.append(f'<div class="sec"><div class="sh"><h2>{c}</h2><span class="aside">{sum(1 for g in GUIDES if g["cat"]==c)}편</span></div><div class="gcards">{cards}</div></div>')
    tool_cards = "".join(
        f'<a class="gcard" href="/tools/calc/?tab={s}"><span class="gic" style="--g-bg:#eef1ff;--g-fg:#4b5ce0"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19h16M7 19V9M12 19V5M17 19v-7"/></svg></span><div class="gt">{e(t)}</div><div class="gd">{e(d)}</div><div class="gm">계산기 · 무료</div></a>'
        for s, t, d in CALC_CARDS) + "".join(
        f'<a class="gcard" href="/tools/{s}/"><span class="gic" style="--g-bg:#fff0f2;--g-fg:#e0325b"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6 19 6.5v5.2c0 4.2-2.9 6.9-7 8.7-4.1-1.8-7-4.5-7-8.7V6.5l7-2.9Z"/><path d="M9.1 12.1l2.2 2.2 3.9-4.1"/></svg></span><div class="gt">{e(t)}</div><div class="gd">{e(d)}</div><div class="gm">도구 · 무료</div></a>'
        for s, t, d in TOOL_LINKS if s != "calc")
    body = GICON_CSS + f"""
{crumb([("홈", "/"), ("가이드", None)])}
<h1>키덜트드롭 가이드</h1>
<p class="lead">레고·피규어·카드·건프라를 사고팔 때 실제로 확인해야 하는 것들을 정리했습니다. 모든 글은 키덜트드롭이 모은 매장 {N_STORES:,}곳, 중고 표본 1,516건, 발매 일정 데이터를 기준으로 씁니다.</p>
{stat_row([("가이드", f"{len(GUIDES)}편"), ("도구", "12종"), ("지도 매장", f"{N_STORES:,}곳"), ("중고 표본", "1,516건")])}
<div class="sec"><div class="sh"><h2>먼저 읽으면 좋은 글</h2><span class="aside">4편</span></div>
<div class="gcards">
<a class="gcard" href="/guide/shipping-total-price/">{_gicon("shipping-total-price")}<div class="gt">배송비 포함 총액으로 비교해야 하는 이유</div><div class="gd">상품가 1위가 총액 1위가 아닌 실제 사례 2건.</div><div class="gm">5분 · 레고</div></a>
<a class="gcard" href="/guide/seoul-gacha-route/">{_gicon("seoul-gacha-route")}<div class="gt">서울 가챠·피규어 성지 동선</div><div class="gd">홍대 94곳·용산 37곳·국전 34곳·강남 18곳 비교.</div><div class="gm">7분 · 동선</div></a>
<a class="gcard" href="/guide/used-market-3-apps/">{_gicon("used-market-3-apps")}<div class="gt">당근·중고나라·번개장터 가격 차이</div><div class="gd">1,516건 표본으로 본 세 플랫폼의 중앙값.</div><div class="gm">6분 · 중고</div></a>
<a class="gcard" href="/guide/chiikawa-sanrio-fake-check/">{_gicon("chiikawa-sanrio-fake-check")}<div class="gt">치이카와·산리오·라부부 가품 구별</div><div class="gd">사진으로 확인하는 6가지와 정품 중앙값.</div><div class="gm">6분 · 가품</div></a>
</div></div>
{''.join(blocks)}
<div class="sec"><div class="sh"><h2>직접 계산해 보기</h2><span class="aside">12종</span></div><div class="gcards">{tool_cards}<a class="gcard" href="/radar/"><div class="gt">오늘의 급매 레이더</div><div class="gd">중고 3사에서 중앙값 -15% 매물만 추립니다.</div><div class="gm">레이더 · 매일 갱신</div></a></div></div>
<div class="ctacard"><div><div class="t">가이드에서 본 상품, 지금 가격은?</div><div class="d">전문몰 가격과 중고 3사 시세를 한 화면에서 비교합니다.</div></div><a class="b" href="/">최저가 보기</a></div>
"""
    ld = [
        {"@context": "https://schema.org", "@type": "CollectionPage", "name": "키덜트드롭 가이드",
         "url": SITE + "/guide/", "inLanguage": "ko-KR",
         "description": "레고·피규어·카드·건프라 구매와 중고 거래에 필요한 실전 가이드 모음."},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "홈", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "가이드", "item": SITE + "/guide/"}]},
        {"@context": "https://schema.org", "@type": "ItemList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": g["title"], "url": f"{SITE}/guide/{g['slug']}/"}
            for i, g in enumerate(GUIDES)]},
    ]
    return shell("키덜트드롭 가이드", "레고·피규어·카드·건프라 구매와 중고 거래에 필요한 실전 가이드 10편과 계산 도구 3종. 매장 1,030곳·중고 표본 1,516건 데이터 기준.",
                 SITE + "/guide/", body, jsonld=ld, og_type="website")


def guide_page(g):
    others = [x for x in GUIDES if x["slug"] != g["slug"]][:3]
    more = "".join(f'<a class="gcard" href="/guide/{x["slug"]}/">{_gicon(x["slug"])}<div class="gt">{e(x["title"])}</div><div class="gd">{e(x["desc"])}</div><div class="gm">{x["min"]}분</div></a>' for x in others)
    body = f"""
{crumb([("홈", "/"), ("가이드", "/guide/"), (g["title"], None)])}
<h1>{e(g["title"])}</h1>
<p class="lead">{e(g["desc"])}</p>
<div class="meta"><span class="t">{e(g["cat"])}</span><span>업데이트 {UPDATED}</span><span>·</span><span>읽는 시간 {g["min"]}분</span><span>·</span><span>키덜트드롭 편집</span></div>
{g["body"]()}
<div class="sec"><div class="sh"><h2>이어서 읽기</h2><span class="aside"><a href="/guide/">전체 {len(GUIDES)}편</a></span></div><div class="gcards">{more}</div></div>
<div class="ctacard"><div><div class="t">가격은 확인 시점 기준입니다</div><div class="d">배송비 포함 총액과 중고 3사 시세를 바로 비교해 보세요.</div></div><a class="b" href="/">최저가 보기</a></div>
"""
    ld = [
        {"@context": "https://schema.org", "@type": "Article", "headline": g["title"],
         "description": g["desc"], "url": f"{SITE}/guide/{g['slug']}/",
         "datePublished": UPDATED, "dateModified": UPDATED, "inLanguage": "ko-KR",
         "author": {"@type": "Organization", "name": "키덜트드롭", "url": SITE + "/"},
         "publisher": {"@type": "Organization", "name": "키덜트드롭",
                        "logo": {"@type": "ImageObject", "url": SITE + "/assets/icon-512.png"}},
         "mainEntityOfPage": {"@type": "WebPage", "@id": f"{SITE}/guide/{g['slug']}/"}},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "홈", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "가이드", "item": SITE + "/guide/"},
            {"@type": "ListItem", "position": 3, "name": g["title"], "item": f"{SITE}/guide/{g['slug']}/"}]},
    ]
    return shell(g["title"], g["desc"], f"{SITE}/guide/{g['slug']}/", body, jsonld=ld)


def about_page():
    body = f"""
{crumb([("홈", "/"), ("서비스 소개", None)])}
<h1>키덜트드롭은 무엇을 하는 곳인가요</h1>
<p class="lead">레고·피규어·트레이딩 카드·건프라처럼 모으는 사람이 있는 취미 용품을, 어디서 얼마에 사고팔 수 있는지 한 화면에서 비교해 보여 주는 정보 서비스입니다. 물건을 직접 팔지 않습니다.</p>
<div class="art">
<h2>한 문장으로</h2>
<p>키덜트드롭은 국내 전문몰 90여 곳과 종합몰의 상품 가격에 배송비를 더해 <b>총액 순</b>으로 보여 주고, 당근마켓·중고나라·번개장터의 중고 시세를 나란히 놓습니다. 오프라인 매장 {N_STORES:,}곳의 위치·영업시간과 발매 일정도 함께 정리합니다.</p>
<h2>제공하는 정보</h2>
<h3>1. 판매처별 가격 비교</h3>
<p>같은 상품을 파는 여러 쇼핑몰의 가격과 배송비를 함께 놓고 총액으로 비교합니다. 상품가만 보면 순위가 뒤집히는 경우가 있어, 배송비를 더한 값을 기준으로 줄을 세웁니다. 쿠폰·카드 할인은 결제 단계에서 달라지므로 화면에 그 사실을 함께 적습니다.</p>
<h3>2. 중고 시세</h3>
<p>당근마켓·중고나라·번개장터에 올라온 매물을 모아 중앙값으로 정리합니다. 평균 대신 중앙값을 쓰는 이유는 1원 미만의 미끼 가격과 미개봉 프리미엄이 평균을 흔들기 때문입니다. 중고 거래의 당사자는 각 플랫폼의 판매자·구매자이며, 키덜트드롭은 중개하거나 대금을 받지 않습니다.</p>
<h3>3. 오프라인 매장 지도</h3>
<p>가챠·피규어·레고·카드·쿠지를 직접 고를 수 있는 매장 {N_STORES:,}곳의 주소·영업시간·취급 품목을 정리했습니다. 좌표로 계산한 도보 동선도 함께 제공합니다.</p>
<h3>4. 발매 일정과 가이드</h3>
<p>레고·가챠·피규어·게임·카드 발매 일정 485건을 월별로 정리하고, 구매 판단에 필요한 가이드 10편과 계산 도구를 운영합니다.</p>
<h2>정보가 만들어지는 방식</h2>
<p>가격과 매물 정보는 각 쇼핑몰·중고 플랫폼이 공개한 상품 정보를 모아 정리한 것입니다. 매장 정보는 공개된 가게 정보를 바탕으로 정리하고, 영업시간·휴무가 바뀐 곳은 계속 고칩니다. 가격은 판매처 사정에 따라 하루에도 여러 번 바뀌므로, 실제 구매 조건은 연결된 판매처 페이지에서 확인하는 것이 정확합니다.</p>
<h2>운영 원칙</h2>
{checklist([
    "상품을 직접 판매하거나 결제를 받지 않습니다. 주문·배송·환불의 의무는 각 판매처에 있습니다.",
    "일부 링크는 쿠팡 파트너스·링크프라이스·네이버 쇼핑 커넥트 등 제휴 마케팅 링크이며, 이를 통해 수수료를 받을 수 있습니다.",
    "제휴 여부와 관계없이 가격이 낮은 순서로 보여 주고, 제휴 링크는 화면에 표시합니다.",
    "광고 영역은 'AD'로 구분해 표시하고, 광고 상품을 정보보다 위에 두지 않습니다.",
    "가이드의 판단 기준과 숫자는 데이터에 근거해 쓰고, 확인할 수 없는 값은 쓰지 않습니다.",
])}
<h2>운영자 정보</h2>
<p>서비스명 키덜트드롭(KIDULT DROP) · 주소 https://kidultdrop.com · 운영: 개인이 직접 운영하는 정보 서비스 · 문의: kidultdrop.kr@gmail.com</p>
<h2>정보 수정·삭제 요청</h2>
<p>가게 정보가 틀렸거나 상품·이미지·글의 권리를 침해한다고 생각되면 위 메일로 알려 주세요. 확인 후 수정하거나 내리겠습니다. 중고 플랫폼과 제휴 관계가 없는 가격 비교 링크이며, 권리자 요청 시 즉시 조치합니다.</p>
{links([("가이드 전체", "/guide/"), ("개인정보처리방침", "/privacy/"), ("가격 기준 공개", "/guide/price-data-method/")])}
</div>
"""
    ld = {"@context": "https://schema.org", "@type": "AboutPage", "name": "키덜트드롭 서비스 소개",
          "url": SITE + "/about/", "inLanguage": "ko-KR",
          "mainEntity": {"@type": "Organization", "name": "키덜트드롭", "url": SITE + "/",
                         "email": "kidultdrop.kr@gmail.com",
                         "description": "레고·피규어·트레이딩 카드·건프라 등 취미 용품의 판매처별 가격과 배송비를 비교하고, 전국 오프라인 취미 매장과 발매 일정을 정리해 제공하는 가격 비교 정보 서비스"}}
    return shell("서비스 소개", "키덜트드롭이 무엇을 비교하고 어떻게 정보를 만드는지, 운영 원칙과 문의처를 정리했습니다.",
                 SITE + "/about/", body, jsonld=ld, og_type="website")


def privacy_page():
    body = f"""
{crumb([("홈", "/"), ("개인정보처리방침", None)])}
<h1>개인정보처리방침</h1>
<p class="lead">키덜트드롭은 회원가입 없이 이용할 수 있고, 이름·전화번호·이메일 같은 개인식별정보를 서버에 저장하지 않습니다. 시행일 {UPDATED}.</p>
<div class="art">
<h2>1. 수집하는 정보</h2>
<p>별도의 회원가입이나 로그인 없이 이용할 수 있으며, 이름·전화번호·주소·이메일 등 개인식별정보를 서버에 수집·저장하지 않습니다.</p>
<p>방문 통계를 위해 브라우저에서 무작위로 만든 익명 세션 ID와 페이지 방문·검색어·제휴 링크 클릭 기록만 집계합니다. IP 주소는 저장하지 않습니다.</p>
<h2>2. 브라우저에 저장되는 정보</h2>
<p>찜 목록, 장바구니, 비교함, 목표가 알림 설정, 테마(라이트·다크) 설정, 익명 세션 ID는 이용자 기기의 브라우저 저장소(localStorage)에만 저장됩니다. 익명 세션 ID를 제외한 값은 외부 서버로 전송되지 않으며, 브라우저 데이터를 지우면 함께 삭제됩니다.</p>
<h2>3. 쿠키와 분석 도구</h2>
<p>방문 통계를 위해 Google Analytics 4(측정 ID G-1B7Z01L1RX)를 사용하며, 이 과정에서 _ga 쿠키가 저장될 수 있습니다(IP 익명화 적용). 서비스 개선과 광고 제공 과정에서 제3자 쿠키가 쓰일 수 있고, 이용자는 브라우저 설정에서 쿠키 저장을 거부할 수 있습니다.</p>
<h2>4. 광고와 제휴</h2>
<p>키덜트드롭은 Google AdSense를 비롯한 광고를 게재할 수 있습니다. Google과 제3자 광고 사업자는 쿠키를 사용해 이용자의 이전 방문 기록을 바탕으로 광고를 표시할 수 있습니다. Google의 광고 쿠키 사용에 대한 자세한 내용과 맞춤 광고 해제는 Google 광고 설정에서 확인할 수 있습니다.</p>
<p>일부 상품 링크는 쿠팡 파트너스, 링크프라이스, 애드픽, 네이버 쇼핑 커넥트 등 제휴 마케팅 링크입니다. 이 링크를 통해 구매하면 키덜트드롭이 일정 수수료를 받을 수 있으며, 구매 가격은 달라지지 않습니다. 제휴 링크 클릭 여부는 익명으로 집계됩니다.</p>
<h2>5. 외부 서비스</h2>
<p>서비스 운영을 위해 다음 외부 서비스를 이용하며, 각 서비스는 자체 개인정보처리방침을 따릅니다.</p>
{table(["서비스", "용도", "전달되는 정보"], [
    ["Cloudflare", "사이트 호스팅·보안", "접속 기록(서버 로그)"],
    ["Supabase", "요청 게시판·익명 통계 저장", "익명 세션 ID, 작성한 요청 내용"],
    ["Google Analytics", "방문 통계", "익명 세션 ID, 페이지·검색 기록"],
    ["Google AdSense", "광고 게재", "쿠키 기반 광고 식별자"],
], 480)}
<h2>6. 이용자가 남긴 글</h2>
<p>요청 게시판에 자발적으로 남긴 내용은 요청 확인·반영 목적으로 저장되며 관리자만 열람합니다. 다른 방문자에게 공개되지 않습니다. 키덜트존에 게시한 글과 사진은 서비스 화면에 공개되며, 삭제를 원하면 게시글 삭제 기능이나 아래 메일로 요청할 수 있습니다.</p>
<h2>7. 보관과 파기</h2>
<p>익명 통계는 서비스 개선 목적 범위에서 보관하고, 목적이 끝나면 삭제합니다. 요청 게시판 글은 처리 완료 후에도 이력 확인을 위해 보관할 수 있으며, 삭제 요청 시 지체 없이 삭제합니다.</p>
<h2>8. 이용자의 권리</h2>
{checklist([
    "브라우저 설정에서 쿠키 저장을 거부하거나 삭제할 수 있습니다.",
    "브라우저 저장소를 지우면 찜·장바구니·설정이 함께 삭제됩니다.",
    "자신이 남긴 글의 삭제를 요청할 수 있습니다.",
    "개인정보 관련 문의는 kidultdrop.kr@gmail.com으로 접수합니다.",
])}
<h2>9. 아동의 개인정보</h2>
<p>키덜트드롭은 만 14세 미만 아동을 대상으로 하지 않으며, 아동의 개인정보를 의도적으로 수집하지 않습니다.</p>
<h2>10. 방침의 변경</h2>
<p>내용이 바뀌면 이 페이지에 변경 사항과 시행일을 적습니다. 중요한 변경이 있으면 첫 화면에서 안내합니다.</p>
<h2>11. 문의</h2>
<p>개인정보 처리에 관한 문의·열람·삭제 요청은 kidultdrop.kr@gmail.com으로 보내 주세요. 운영: 키덜트드롭.</p>
{links([("서비스 소개", "/about/"), ("가이드", "/guide/"), ("도구 모음", "/tools/")])}
</div>
"""
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": "개인정보처리방침",
          "url": SITE + "/privacy/", "inLanguage": "ko-KR",
          "isPartOf": {"@type": "WebSite", "name": "키덜트드롭", "url": SITE + "/"}}
    return shell("개인정보처리방침", "키덜트드롭의 개인정보 수집 항목, 쿠키·광고·제휴 고지, 보관과 파기, 이용자 권리를 정리했습니다.",
                 SITE + "/privacy/", body, jsonld=ld, og_type="website")


def terms_page():
    body = f"""
{crumbs_terms()}
<h1>이용약관</h1>
<p class="lead">키덜트드롭은 가격과 매물 정보를 정리해 보여 주는 정보 서비스입니다. 상품을 직접 팔지 않고, 거래의 당사자가 되지 않습니다. 시행일 {UPDATED}.</p>
<div class="art">
<h2>제1조 목적</h2>
<p>이 약관은 키덜트드롭(이하 "서비스")이 제공하는 가격 비교·중고 시세·매장 정보·발매 일정·가이드와 도구의 이용 조건과, 서비스와 이용자 사이의 권리·의무를 정하는 것을 목적으로 합니다.</p>
<h2>제2조 정의</h2>
<p><b>이용자</b>는 서비스에 접속해 정보를 열람하거나 도구를 사용하는 사람입니다. <b>판매처</b>는 서비스가 가격을 수집하는 쇼핑몰과 중고 플랫폼을 말합니다. <b>제휴 링크</b>는 구매가 이뤄질 때 서비스가 일정 수수료를 받는 링크입니다.</p>
<h2>제3조 서비스의 내용</h2>
{checklist([
    "판매처별 상품 가격과 배송비를 합친 총액 비교",
    "중고 3사(당근마켓·중고나라·번개장터) 매물의 중앙값 시세",
    "전국 오프라인 취미 매장의 위치·영업시간·취급 품목과 도보 동선",
    "레고·가챠·피규어·게임·카드 발매 일정",
    "구매 판단을 돕는 가이드 10편과 계산·감별 도구",
])}
<h2>제4조 정보의 정확성과 한계</h2>
<p>표시되는 가격·할인율·배송비·재고는 확인 시점에 판매처가 공개한 값입니다. 판매처 사정과 쿠폰·카드 조건에 따라 실제 결제 금액과 다를 수 있으며, 최종 조건은 연결된 판매처 페이지에서 확인해야 합니다.</p>
<p>중고 시세는 공개 매물의 중앙값으로 계산한 참고값입니다. 매물 상태·지역·거래 방식에 따라 실제 거래 가격이 달라지고, 표본이 적은 품목은 변동이 큽니다. 서비스는 이 값으로 발생한 거래 결과에 책임지지 않습니다.</p>
<h2>제5조 거래의 당사자</h2>
<p>서비스는 통신판매 중개자가 아니며 상품을 직접 판매하지 않습니다. 주문·결제·배송·교환·환불의 의무와 책임은 각 판매처에 있습니다. 중고 거래의 당사자는 각 플랫폼의 판매자와 구매자입니다.</p>
<h2>제6조 제휴 마케팅 고지</h2>
<p>서비스의 일부 링크는 쿠팡 파트너스, 링크프라이스, 애드픽, 네이버 쇼핑 커넥트 등 제휴 마케팅 링크이며, 이를 통해 구매가 이뤄지면 서비스가 일정 수수료를 받을 수 있습니다. 구매 가격은 달라지지 않으며, 제휴 여부와 관계없이 총액이 낮은 순서로 정보를 보여 줍니다.</p>
<h2>제7조 이용자의 의무</h2>
<p>이용자는 서비스의 정보를 개인적인 구매 판단 목적으로 이용할 수 있습니다. 다음 행위는 금지합니다.</p>
{checklist([
    "서비스의 정보를 무단으로 대량 복제·재배포·판매하는 행위",
    "자동화 프로그램으로 서버에 과도한 부하를 주는 행위",
    "서비스 화면이나 데이터를 조작해 제3자에게 오해를 주는 행위",
    "타인의 권리(상표·저작권·초상권)를 침해하는 내용을 게시하는 행위",
])}
<h2>제8조 지식재산권</h2>
<p>서비스가 직접 작성한 가이드·설명·표·도구의 저작권은 서비스 운영자에게 있습니다. 상품명·이미지·상표는 각 권리자에게 있으며, 서비스는 가격 비교 목적 범위에서 이를 인용합니다. 권리 침해가 있다고 판단되면 아래 문의처로 알려 주시면 확인 후 수정하거나 내립니다.</p>
<h2>제9조 서비스의 변경·중단</h2>
<p>서비스는 정보의 정확성을 높이기 위해 수집 대상 판매처, 비교 기준, 화면 구성을 바꿀 수 있습니다. 서버 점검·장애·외부 데이터 제공 중단으로 일부 기능이 일시 중단될 수 있으며, 이 경우 가능한 범위에서 안내합니다.</p>
<h2>제10조 면책</h2>
<p>서비스는 정보의 정확성을 위해 노력하지만, 판매처의 가격·재고 변경, 중고 매물의 상태, 매장 영업시간 변경으로 발생한 손해에 대해 책임지지 않습니다. 서비스가 제공하는 계산 도구와 판정 결과는 참고용이며, 투자·거래 권유가 아닙니다.</p>
<h2>제11조 준거법과 분쟁</h2>
<p>이 약관은 대한민국 법률에 따릅니다. 서비스 이용과 관련해 분쟁이 생기면 당사자 간 협의로 해결하고, 협의가 어려우면 민사소송법이 정한 관할 법원에 제기할 수 있습니다.</p>
<h2>제12조 문의</h2>
<p>약관에 관한 문의는 kidultdrop.kr@gmail.com으로 보내 주세요. 운영: 키덜트드롭.</p>
{links([("개인정보처리방침", "/privacy/"), ("서비스 소개", "/about/"), ("자주 묻는 질문", "/faq/")])}
</div>
"""
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": "이용약관",
          "url": SITE + "/terms/", "inLanguage": "ko-KR"}
    return shell("이용약관", "키덜트드롭 이용약관 — 서비스 내용, 정보의 한계, 거래 당사자, 제휴 고지, 이용자 의무와 면책을 정리했습니다.",
                 SITE + "/terms/", body, jsonld=ld, og_type="website")


def crumbs_terms():
    return crumb([("홈", "/"), ("이용약관", None)])


FAQ_ITEMS = [
    ("가격", [
        ("가격은 실시간인가요?",
         "검색 결과는 30분 단위로 갱신해 보여 주고, 상품 상세는 판매처에서 다시 조회합니다. 판매처 재고·가격이 바뀌면 차이가 날 수 있어 결제 전 판매처 페이지에서 한 번 더 확인하는 게 정확합니다."),
        ("배송비 포함 총액은 어떻게 계산하나요?",
         "상품가에 판매처 기본 배송비를 더한 값입니다. 일부 판매처 가격은 카드혜택가·쿠폰가·적립 차감가처럼 조건이 붙은 가격일 수 있고 품절 여부는 실시간 반영되지 않으므로, 실제 결제 금액·재고는 판매처에서 확인하세요."),
        ("상품가 1위와 총액 1위가 다른 이유가 뭔가요?",
         "상품가가 10~100원 싸도 배송비 3,000~3,500원이 붙으면 총액에서는 밀립니다. 3만~9만 원대 세트에서 자주 생기고, 최근 비교에서는 10종 중 2종에서 순위가 갈렸습니다."),
    ]),
    ("중고", [
        ("중고 시세는 어떻게 계산하나요?",
         "당근마켓·중고나라·번개장터 매물에서 가격이 있는 글을 모아 중앙값을 냅니다. 1원 미끼와 미개봉 프리미엄이 평균을 흔들기 때문에 평균 대신 중앙값을 씁니다."),
        ("표본이 몇 건이면 믿을 만한가요?",
         "20건 이상이면 중앙값이 안정적입니다. 10건 아래는 하루 사이에도 20%씩 움직이니, 매물 3~4개를 직접 비교하는 게 낫습니다."),
        ("중고 거래를 중개하나요?",
         "아닙니다. 서비스는 각 플랫폼에 공개된 매물을 모아 보여 줄 뿐, 거래 당사자가 아니며 대금을 받지 않습니다."),
    ]),
    ("매장·지도", [
        ("매장 정보는 얼마나 자주 갱신되나요?",
         "공개된 가게 정보를 바탕으로 정리하고, 영업시간·휴무가 바뀐 곳은 계속 고칩니다. 방문 전 매장에 확인하는 것이 가장 정확합니다."),
        ("지도에 등록된 매장은 몇 곳인가요?",
         f"전국 {N_STORES:,}곳입니다. 서울 353곳, 경기 204곳, 부산 103곳, 인천 69곳, 대구 58곳, 대전 32곳 순으로 많습니다."),
    ]),
    ("서비스·수익", [
        ("상품을 직접 판매하나요?",
         "아닙니다. 가격과 매물 정보를 비교해 보여 주는 정보 서비스이며, 주문·배송·환불의 의무는 각 판매처에 있습니다."),
        ("제휴 링크로 수익을 받나요?",
         "일부 링크는 쿠팡 파트너스·링크프라이스·애드픽·네이버 쇼핑 커넥트 등 제휴 링크로, 구매 시 일정 수수료를 받을 수 있습니다. 구매 가격은 달라지지 않고, 순위에도 영향을 주지 않습니다."),
        ("오매칭을 발견하면 어떻게 하나요?",
         "상품 화면의 신고 버튼이나 kidultdrop.kr@gmail.com으로 알려 주세요. 확인 후 순위에서 빼거나 수정합니다."),
    ]),
]


def faq_page():
    groups = ""
    for g, items in FAQ_ITEMS:
        rows = "".join(f'<details><summary>{q}</summary><p class="a">{a}</p></details>' for q, a in items)
        groups += f'<div class="sec"><div class="sh"><h2>{g}</h2><span class="aside">{len(items)}문항</span></div><div class="faq">{rows}</div></div>'
    flat = [(q, a) for _, items in FAQ_ITEMS for q, a in items]
    body = f"""
{crumb([("홈", "/"), ("자주 묻는 질문", None)])}
<h1>자주 묻는 질문</h1>
<p class="lead">가격 비교 기준, 중고 시세 계산, 매장 정보, 수익 구조까지 — 가장 많이 받는 질문 {len(flat)}개를 정리했습니다.</p>
{stat_row([("질문", f"{len(flat)}개"), ("분류", "4가지"), ("지도 매장", f"{N_STORES:,}곳"), ("가이드", "10편")])}
{groups}
<div class="art" style="margin-top:24px">
<h2>더 자세히 알고 싶다면</h2>
<p>가격이 어떻게 만들어지는지는 <a href="/guide/price-data-method/" style="font-weight:700;color:var(--kd-ink)">가격 기준 공개</a> 글에, 중고 시세와 거래 주의점은 중고 3사 가이드에 정리해 두었습니다. 계산이 필요하면 도구 모음에서 바로 확인할 수 있습니다.</p>
{links([("가이드 전체", "/guide/"), ("도구 모음", "/tools/"), ("서비스 소개", "/about/"), ("이용약관", "/terms/"), ("개인정보처리방침", "/privacy/")])}
</div>
"""
    ld = [
        {"@context": "https://schema.org", "@type": "FAQPage",
         "mainEntity": [{"@type": "Question", "name": q,
                          "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in flat]},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "홈", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "자주 묻는 질문", "item": SITE + "/faq/"}]},
    ]
    return shell("자주 묻는 질문", "가격 비교 기준, 중고 시세 계산, 매장 정보, 제휴·수익 구조까지 키덜트드롭에 가장 많이 들어온 질문 11개와 답변.",
                 SITE + "/faq/", body, jsonld=ld, og_type="website")

# ───────────────────────── 쓰기 ─────────────────────────
def write(rel, html_text):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(html_text)
    return path


def update_sitemap(entries):
    """sitemap.xml 끝에 /guide/ · /about/ · /privacy/ 항목을 넣습니다(이미 있으면 건너뜀)."""
    path = os.path.join(OUT, "sitemap.xml")
    if not os.path.exists(path):
        print("sitemap.xml 없음 — 건너뜀")
        return 0
    s = open(path, encoding="utf-8").read()
    have = set(re.findall(r"<loc>([^<]+)</loc>", s))
    add = [(f"{SITE}{rel}", pri, freq) for rel, pri, freq in entries if f"{SITE}{rel}" not in have]
    if not add:
        print("sitemap: 이미 모두 들어 있음")
        return 0
    block = "".join(
        f"  <url>\n    <loc>{e(loc)}</loc>\n    <lastmod>{UPDATED}</lastmod>\n"
        f"    <changefreq>{freq}</changefreq>\n    <priority>{pri}</priority>\n  </url>\n" for loc, pri, freq in add)
    s = s.replace("</urlset>", block + "</urlset>")
    open(path, "w", encoding="utf-8").write(s)
    print(f"sitemap: {len(add)}건 추가")
    return len(add)


def sitemap_entries():
    out = [("/guide/", "0.9", "weekly")]
    for g in GUIDES:
        out.append((f"/guide/{g['slug']}/", "0.8", "monthly"))
    out += [("/about/", "0.5", "yearly"), ("/privacy/", "0.4", "yearly"),
            ("/terms/", "0.4", "yearly"), ("/faq/", "0.6", "monthly"), ("/stores/", "0.8", "weekly")]
    return out


def main():
    global GUIDE_LINKS
    GUIDE_LINKS = [(g["slug"], g["title"]) for g in GUIDES]
    write("guide/index.html", hub())
    for g in GUIDES:
        write(f"guide/{g['slug']}/index.html", guide_page(g))
    write("about/index.html", about_page())
    write("privacy/index.html", privacy_page())
    write("terms/index.html", terms_page())
    write("faq/index.html", faq_page())
    update_sitemap(sitemap_entries())
    print(f"가이드 {len(GUIDES)}편 + 허브 + /about/ + /privacy/ + /terms/ + /faq/ 생성 완료 (매장 {N_STORES:,}곳 기준)")


if __name__ == "__main__":
    main()
