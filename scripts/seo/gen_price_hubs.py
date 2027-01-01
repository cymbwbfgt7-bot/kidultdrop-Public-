#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""브랜드·테마 최저가 허브 4장 생성기 (2026-12-31 베타).

  · /price/lego/          레고 최저가 13종 (배송비 포함 최저가·정가 할인율·중고 3사)
  · /price/lego-ninjago/  레고 닌자고 17종 + 구판 5종 + 골든 5종
  · /price/chiikawa/      치이카와 18종 (문구·캘린더·인형·키링·피규어)
  · /price/sanrio/        산리오 30종 (스푼펫·키링·봉제·키캡·파우치·리틀미미)

입력: data/price_hubs.json (scripts/seo/fetch_price_hubs.py 가 라이브 API 로 채움)
출력: price/<slug>/index.html 4장 + sitemap.xml 4개 URL 갱신
가격을 새로 고치려면 fetch_price_hubs.py → gen_price_hubs.py 순서로 다시 돌립니다.
"""
import html
import json
import os
import re
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_FILE = os.path.join(ROOT, "data/price_hubs.json")
TPL_FILE = os.path.join(ROOT, "guide/lego-old-brick-check/index.html")
SITE = "https://kidultdrop.com"
TODAY = "2026-12-31"
PRICE_URLS = ["/price/lego/", "/price/lego-ninjago/", "/price/chiikawa/", "/price/sanrio/"]


def esc(s):
    return html.escape(str(s), quote=True)


def esct(s):
    return html.escape(str(s), quote=False)


def won(n):
    return f"{int(n):,}원"


def pct(it):
    if it.get("orig") and it.get("search_now") and it["orig"] > it["search_now"]:
        return round((it["orig"] - it["search_now"]) / it["orig"] * 100, 1)
    return 0.0


SHORT = {
    # LEGO
    "77243": "오라클 레드불 RB20 F1",
    "77256": "백 투 더 퓨처 타임머신",
    "76345": "닥터 둠 흉상",
    "75433": "장고 펫의 스타쉽",
    "75455": "보바 펫",
    "42213": "Ford Bronco SUV",
    "42172": "McLaren P1",
    "10316": "반지의 제왕 리븐델",
    "11379": "서점: 북누크",
    "21065": "사그라다 파밀리아",
    "21067": "타워 브리지",
    "75639": "고잉 메리호",
    "31378": "우주 탐사 망원경",
    # NINJAGO
    "71859": "생명의 드래곤",
    "71836": "포커스 드래곤",
    "71847": "가디언 드래곤",
    "71871": "드래곤 블레이드 전투",
    "71872": "울트라 드래곤 배틀",
    "71855": "닌자 드래곤 리유의 전투",
    "71870": "트윈 타이탄 로봇",
    "71846": "파이어 나이트 로봇",
    "71860": "로이드의 타이탄 로봇 (15주년)",
    "71834": "쟌의 울트라 합체 로봇",
    "71808": "카이의 엘리멘탈 파이어 로봇",
    "71831": "닌자 스핀짓주 사원",
    "71819": "드래곤 스톤 사원",
    "71759": "닌자 드래곤 사원",
    "71867": "X-1 닌자 차저 (15주년)",
    "71862": "로이드의 드래곤 로봇 배틀 팩",
    "71869": "랜드 바운티",
    "71753": "파이어 드래곤 공격",
    "71765": "닌자 울트라 콤보 로봇",
    "70653": "레드 드래곤 퍼스트본",
    "71712": "최후의 전투: 엠파이어 사원",
    "70675": "카타나 탱크 4x4",
    "71774": "로이드의 골든 울트라 드래곤",
    "71773": "카이의 골든 드래곤 레이더",
    "71770": "쟌의 골든 드래곤 제트",
    "71768": "제이의 골든 드래곤 모터바이크",
    "70666": "레거시 골든 드래곤",
    # CHIIKAWA
    "101690951": "대원앤북 스티커 미니북",
    "116262914": "필박스 12색 크레파스",
    "148078025": "필레오 미니 커터칼",
    "123060419": "필박스 자동 연필깎이",
    "149002957": "플라잉웨일즈 2027 미니 캘린더",
    "149139223": "위드미 2027 데스크캘린더",
    "150010628": "GN 무드등 피규어 미니 인형 휴대폰줄",
    "148679239": "라일리 Rly 키링 파우치 (작은사이즈)",
    "148677574": "라일리 Rly 투명 사각 파우치 키링",
    "150257094": "먼작귀 캐릭터 미니 무드등 피규어",
    "134945294": "LED 시크릿 무드등 (치이카와)",
    "134945261": "LED 시크릿 무드등 (우사기)",
    "143977916": "반다이 다마고치 DX",
    "125587267": "위니코니 비치볼 40",
    "126879161": "위니코니 손잡이 튜브",
    "149286117": "키즈키즈 북스토퍼 (스카이블루)",
    "148960307": "퍼퓸드 핸드크림 40ml",
    "132417055": "먼작귀 미니미 청소기",
    # SANRIO
    "131960768": "스푼펫 쿠로미",
    "131960773": "스푼펫 헬로키티",
    "131960771": "스푼펫 마이멜로디",
    "131960766": "스푼펫 시나모롤",
    "142020742": "포차코 피규어 키링",
    "142020803": "마이멜로디 피규어 키링",
    "108576180": "키즈키즈 피크닉 입체 피규어 키링",
    "106105289": "가방고리 캐릭터 키링 (헬로키티·쿠로미)",
    "132897684": "카툰 아크릴 키링 (시나모롤)",
    "129701272": "빼꼼 계산기 키링 (포차코)",
    "147962032": "겨울 망토 인형 키링",
    "142191182": "한정판 마이멜로디 50주년 봉제키링",
    "142191188": "한정판 쿠로미 20주년 봉제인형",
    "119931796": "헬로키티 50주년 봉제키링 (쿠로미)",
    "115098747": "시나모롤 키치스쿨룩 봉제인형",
    "117397607": "학사모 헬로키티 가방고리 인형",
    "101619064": "쿠로미 모찌 눈사람 가방고리",
    "136223866": "ROYCHE 산리오 레진 키캡",
    "128429483": "사오파오 MOA 핑크 헬로키티",
    "148057208": "숨바꼭질 치랏토 PVC 파우치",
    "149826339": "헬로키티 투명 미니 파우치 (핑크펄)",
    "119974046": "산 쿠로미 라이크잇 사각 파우치",
    "119974048": "산 시나모롤 삼각김밥 파우치",
    "106648842": "미미월드 쿠로미 리틀미미",
    "106648846": "미미월드 헬로키티 리틀미미",
    "87493231": "산리오 쿠로미 가방",
    "131605947": "스푼펫 하우스",
    "116210555": "볼빨간 쿠로미",
    "101723799": "볼빨간 폼폼푸린",
}


def label(it):
    key = str(it.get("code") or it.get("sku"))
    return SHORT.get(key, it.get("name") or key)


def lookup(items, sku):
    for it in items:
        if str(it["sku"]) == str(sku):
            return it
    raise KeyError(sku)


STYLE = """
<style id="kd-price-hub-1231">
:root{--kd-bg:#FCFBF8;--kd-tile:#F7F1E7;--kd-chip:#F6EFE5;--kd-line:#EFE6D8;--surface:#FFFFFF;--surface-2:#FBF7F0;--text:#191f28;--muted:#6B7280}
html,body{background:#FCFBF8 !important;color:#191f28}
.topbar{background:rgba(252,251,248,.94) !important;border-bottom:1px solid #EFE6D8 !important;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.wrap{max-width:960px;padding:0 16px 64px}
.crumb{padding:22px 0 10px;color:#8A8378}
.crumb a{color:#8A8378}
h1{margin:0 0 12px;font-size:23px;line-height:1.42;font-weight:900;letter-spacing:-.045em;word-break:keep-all;color:#111827}
.lead{display:block;-webkit-line-clamp:unset;overflow:visible;margin:0 0 12px;font-size:14.5px;line-height:1.72;font-weight:500;color:#5b6470;word-break:keep-all}
.pmeta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 24px;font-size:12px;font-weight:600;line-height:1.55;color:#8A8378;word-break:keep-all}
.pmeta b{color:#191f28;font-weight:800}
.pmeta a{color:inherit;text-decoration:underline;text-underline-offset:2px}
.pmeta .tag{display:inline-flex;align-items:center;border-radius:999px;padding:2px 8px;background:#F3ECE0;color:#6B5533;font-size:10.5px;font-weight:800}
.art{max-width:780px;word-break:keep-all}
.art p{margin:0 0 15px;font-size:14.5px;font-weight:450;line-height:1.82;color:#3f4a57;letter-spacing:-.015em}
.art .intro{font-size:15.5px;line-height:1.8;font-weight:500;color:#191f28;margin:0 0 14px}
.art h2{margin:42px 0 12px;font-size:18.5px;line-height:1.4;font-weight:900;letter-spacing:-.035em;color:#111827;word-break:keep-all}
.art h3{margin:26px 0 9px;font-size:15px;font-weight:800;letter-spacing:-.03em;color:#111827;display:flex;align-items:baseline;gap:6px;word-break:keep-all}
.art h3 small{font-size:11.5px;font-weight:700;color:#8A8378}
.art .onesum{background:#F7F1E7;border:1px solid #EFE6D8;border-radius:14px;padding:13px 15px;margin:4px 0 12px;font-size:13.5px;font-weight:600;line-height:1.75;color:#4b5563}
.art .onesum b{font-weight:800;color:#191f28}
.art .tblwrap{margin:0 0 14px;border:1px solid #EFE6D8;border-radius:14px;background:#fff;overflow-x:auto;-webkit-overflow-scrolling:touch}
.art .tbl{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.art .tbl th{text-align:left;font-size:11px;font-weight:700;color:#8A8378;padding:10px 11px;background:#FBF7F0;border-bottom:1px solid #EFE6D8;white-space:nowrap}
.art .tbl td{padding:11px 11px;border-bottom:1px solid #F3ECE0;font-size:12.5px;font-weight:600;line-height:1.5;color:#3f4a57;vertical-align:top}
.art .tbl tr:last-child td{border-bottom:0}
.art .tbl td b{color:#111827;font-weight:800}
.art .tbl .sub{display:block;margin-top:2px;font-size:11px;font-weight:500;line-height:1.5;color:#7c8794;overflow-wrap:anywhere}
.art .tbl .sub.cheaper{color:#15803d;font-weight:700}
.art .tbl .price{font-size:13.5px;font-weight:800;color:#111827;white-space:nowrap;font-variant-numeric:tabular-nums}
.art .tbl .muted{color:#9aa4b2;font-weight:700}
.art .tbl .code{display:inline-block;margin-left:4px;font-size:10.5px;font-weight:700;color:#8A8378}
.art .note{background:#fff;border:1px solid #EFE6D8;border-radius:14px;padding:14px 15px;margin:20px 0 16px}
.art .note .nt{font-size:11px;font-weight:800;color:#6B5533}
.art .note p{font-size:12.5px;line-height:1.72;margin:5px 0 0;color:#5b6470}
.art .memo{background:#FBF7F0;border:1px solid #EFE6D8;border-radius:14px;padding:14px 15px;margin:20px 0 16px}
.art .memo .mt{font-size:11px;font-weight:800;color:#111827}
.art .memo .mt i{font-style:normal;font-size:9.5px;font-weight:800;color:#b45309;background:#FBEED8;border-radius:5px;padding:2px 6px;margin-right:5px}
.art .memo p{font-size:13px;line-height:1.75;margin:6px 0 0}
.art .chk{list-style:none;margin:0 0 16px;padding:0}
.art .chk li{position:relative;padding:0 0 0 22px;margin:0 0 8px;font-size:13.5px;font-weight:500;line-height:1.72;color:#3f4a57}
.art .chk li::before{content:"✓";position:absolute;left:0;top:0;color:#c2410c;font-size:12px;font-weight:800}
.art .chk li b{font-weight:700;color:#191f28}
.art .linkrow{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0 0}
.art .linkrow a{background:#fff;border:1px solid #EFE6D8;border-radius:999px;padding:8px 13px;font-size:12.5px;font-weight:700;color:#4b5563;letter-spacing:-.015em}
.art .faq{border:1px solid #EFE6D8;border-radius:14px;background:#fff;overflow:hidden}
.art .faq details{border-top:1px solid #F3ECE0}
.art .faq details:first-child{border-top:0}
.art .faq summary{padding:14px 15px;font-size:13.5px;font-weight:800;color:#191f28;line-height:1.5;letter-spacing:-.015em}
.art .faq .a{margin:0;padding:0 15px 15px;font-size:13px;line-height:1.75;color:#3f4a57}
.art .review{display:flex;flex-wrap:wrap;gap:6px;margin:24px 0 0;padding-top:14px;border-top:1px solid #EFE6D8;font-size:11.5px;font-weight:600;color:#8A8378;line-height:1.7}
.art .review b{color:#191f28}
.pfoot{margin-top:40px;padding:16px 0 8px;border-top:1px solid #EFE6D8;font-size:11.5px;color:#8A8378;line-height:1.8}
.pfoot .fl{display:flex;flex-wrap:wrap;gap:8px;font-weight:700}
.pfoot .fl a{color:#4b5563}
.pfoot .fl i{font-style:normal;color:#d6cdbd}
.pfoot .legal{margin-top:8px;font-size:10.5px;line-height:1.7;color:#9c9488}
.art .src{display:block;margin-top:6px;font-size:10.5px;font-weight:500;color:#9c9488}
@media(max-width:420px){.wrap{padding:0 16px 56px}.art .tbl th,.art .tbl td{padding:9px 8px}.art .tbl td{font-size:12px}.art .tbl .price{font-size:12.5px}.pmeta{font-size:11.5px}h1{font-size:21px}}
</style>
"""

FOOT = """
<div class="pfoot">
  <div class="fl"><a href="/about/">서비스 소개</a><i>·</i><a href="/privacy/">개인정보처리방침</a><i>·</i><a href="/terms/">이용약관</a><i>·</i><a href="/changelog/">수정·제보 이력</a></div>
  <div class="legal">키덜트드롭은 판매자가 아닌 가격 비교 정보 서비스입니다. 표시 가격은 확인 시점의 판매처 공개 가격에 기본 배송비를 더한 값이며 쿠폰·카드 할인에 따라 실제 결제 금액과 다를 수 있습니다. 링크 일부는 제휴 마케팅 링크로 구매 시 일정 수수료를 받을 수 있고 가격·순위에는 영향을 주지 않습니다. 문의 kidultdrop.kr@gmail.com</div>
</div>
"""


def load_template():
    tpl = open(TPL_FILE, encoding="utf-8").read()
    prefix = tpl[: tpl.index('<main class="wrap">') + len('<main class="wrap">')]
    prefix = prefix.replace("</head>", STYLE + "\n</head>", 1)
    return prefix


PREFIX = None


def build_page(path, title, desc, crumb_items, body_art, faqs, ld_items, meta_line):
    """crumb_items: [(label, url)] 끝 항목은 현재 페이지."""
    global PREFIX
    if PREFIX is None:
        PREFIX = load_template()
    full_title = title + " | 키덜트드롭"
    p = PREFIX
    p = re.sub(r"<title>.*?</title>", "<title>" + esc(full_title) + "</title>", p, count=1)
    p = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + esc(desc) + '">', p, count=1)
    p = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="' + SITE + path + '">', p, count=1)
    p = re.sub(r'<meta property="og:type" content="[^"]*">', '<meta property="og:type" content="website">', p, count=1)
    p = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="' + esc(full_title) + '">', p, count=1)
    p = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="' + esc(desc) + '">', p, count=1)
    p = re.sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="' + SITE + path + '">', p, count=1)
    p = re.sub(r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="' + SITE + '/img/og-default.png">', p, count=1)
    p = re.sub(r'<meta property="og:image:alt" content="[^"]*">', '<meta property="og:image:alt" content="' + esc(full_title) + '">', p, count=1)
    p = re.sub(r'<meta name="twitter:title" content="[^"]*">', '<meta name="twitter:title" content="' + esc(full_title) + '">', p, count=1)
    p = re.sub(r'<meta name="twitter:description" content="[^"]*">', '<meta name="twitter:description" content="' + esc(desc) + '">', p, count=1)
    p = re.sub(r'<meta name="twitter:image" content="[^"]*">', '<meta name="twitter:image" content="' + SITE + '/img/og-default.png">', p, count=1)
    p = re.sub(r'<meta name="robots" content="[^"]*">', '<meta name="robots" content="index,follow,max-image-preview:large">', p, count=1)

    # JSON-LD 3칸 교체: BreadcrumbList / CollectionPage(+ItemList) / FAQPage
    crumb_ld = {
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + u}
            for i, (n, u) in enumerate(crumb_items)
        ],
    }
    collection_ld = {
        "@context": "https://schema.org", "@type": "CollectionPage",
        "@id": SITE + path, "url": SITE + path, "name": title, "description": desc,
        "inLanguage": "ko-KR", "dateModified": TODAY, "lastReviewed": TODAY,
        "isPartOf": {"@type": "WebSite", "name": "키덜트드롭", "url": SITE + "/"},
        "about": {"@type": "Thing", "name": crumb_items[-1][0]},
        "mainEntity": {
            "@type": "ItemList", "numberOfItems": len(ld_items),
            "itemListOrder": "https://schema.org/ItemListOrderAscending",
            "itemListElement": [
                {
                    "@type": "ListItem", "position": i + 1,
                    "item": {
                        "@type": "Product",
                        "name": it["name"],
                        "sku": str(it.get("code") or it.get("sku")),
                        "offers": {
                            "@type": "Offer", "priceCurrency": "KRW",
                            "price": int(it["low_total"]), "availability": "https://schema.org/InStock",
                            "url": SITE + "/?q=" + urllib.parse.quote(it["name"]),
                        },
                    },
                }
                for i, it in enumerate(ld_items)
            ],
        },
    }
    faq_ld = {
        "@context": "https://schema.org", "@type": "FAQPage", "@id": SITE + path + "#faq",
        "url": SITE + path, "name": title + " 자주 묻는 질문", "inLanguage": "ko-KR",
        "dateModified": TODAY, "lastReviewed": TODAY,
        "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
            for q, a in faqs
        ],
    }
    blocks = list(re.finditer(r'<script type="application/ld\+json">.*?</script>', p, flags=re.S))
    for m, obj in reversed(list(zip(blocks, [crumb_ld, collection_ld, faq_ld]))):
        p = p[: m.start()] + '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + "</script>" + p[m.end():]

    crumb_html = '<div class="crumb">'
    for i, (n, u) in enumerate(crumb_items):
        if i:
            crumb_html += '<span class="sep">›</span>'
        if i < len(crumb_items) - 1 and u:
            crumb_html += '<a href="%s">%s</a>' % (esc(u), esc(n))
        else:
            crumb_html += "<span>%s</span>" % esc(n)
    crumb_html += "</div>"

    faq_html = '<h2>자주 묻는 질문</h2><div class="faq">' + "".join(
        '<details><summary>%s</summary><p class="a">%s</p></details>' % (esc(q), esc(a)) for q, a in faqs
    ) + "</div>"

    body = (
        crumb_html
        + "\n<h1>" + esct(title) + "</h1>\n"
        + '<p class="lead">' + esct(desc) + "</p>\n"
        + '<div class="pmeta"><span class="tag">데이터 검수</span><span>글·검수 <b>키덜트드롭 운영자</b></span><span>·</span><span>확인 <b>' + TODAY + "</b></span><span>·</span>"
        + meta_line + '<span>·</span><a href="/about/">운영자·수집 기준</a></div>\n'
        + '<div class="art">\n' + body_art + "\n" + faq_html + "\n"
        + '<div class="review"><span>최종 검수일: <b>' + TODAY + "</b></span><span>·</span><span>가격 기준: 배송비 포함 최저가(쿠폰·카드 미반영)</span><span>·</span><span>중고: 당근·중고나라·번개장터 중앙값</span><span>·</span><span>편집: 키덜트드롭</span></div>\n"
        + "</div>\n" + FOOT
    )
    out = os.path.join(ROOT, path.strip("/"), "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(p + "\n" + body + "\n</main>\n</body>\n</html>\n")
    return out


# ───────────────────────────── 공통 셀 ─────────────────────────────
def price_cell(it):
    ship = "무료배송" if it["low_fee"] == 0 else "배송비 %s" % won(it["low_fee"])
    sub = "%s · %s · %s · %d곳" % (it["low_mall"], won(it["low_price"]), ship, it["mall_count"])
    return '<span class="price">%s</span><span class="sub">%s</span>' % (won(it["low_total"]), esc(sub))


def used_cell(it):
    u = it.get("used") or {}
    n = u.get("n") or 0
    if n == 0:
        return '<span class="muted">표본 없음</span><span class="sub">신품끼리만 비교</span>'
    med = u["median"]
    diff = it["low_total"] - med
    if n < 3:
        return '<b>%s</b><span class="sub">%d건 · 표본 적음</span>' % (won(med), n)
    if diff > 0:
        return '<b>%s</b><span class="sub">%d건 · 신품이 %s 비쌈</span>' % (won(med), n, won(diff))
    if diff < 0:
        return '<b>%s</b><span class="sub cheaper">%d건 · 신품이 %s 쌈</span>' % (won(med), n, won(-diff))
    return '<b>%s</b><span class="sub">%d건 · 신품과 같음</span>' % (won(med), n)


def set_row(it):
    return (
        "<tr><td><b>%s</b><span class=\"code\">%s</span><span class=\"sub\">%s</span></td><td>%s</td><td>%s</td></tr>"
        % (esc(label(it)), esc(it["code"]), esc(it["group"]), price_cell(it), used_cell(it))
    )


def set_table(items):
    rows = "".join(set_row(it) for it in items)
    return (
        '<div class="tblwrap"><table class="tbl"><thead><tr>'
        "<th>세트(품번)</th><th>신품 배송비 포함 최저가</th><th>중고 3사(표본·중앙값)</th>"
        "</tr></thead><tbody>" + rows + "</tbody></table></div>"
    )


def sell_cell(it):
    ship = "무료배송" if it["low_fee"] == 0 else "배송비 %s" % won(it["low_fee"])
    sub = "상품가 %s · %s" % (won(it["low_price"]), ship)
    return '<span class="price">%s</span><span class="sub">%s</span>' % (won(it["low_total"]), esc(sub))


def store_cell(it):
    extra = "최저 판매처" if it["mall_count"] > 1 else "단일 판매처"
    return "<b>%s</b><span class=\"sub\">%d곳 · %s</span>" % (esc(it["low_mall"]), it["mall_count"], extra)


def item_row(it):
    return (
        "<tr><td><b>%s</b><span class=\"sub\">%s</span></td><td>%s</td><td>%s</td></tr>"
        % (esc(label(it)), esc(it["group"]), sell_cell(it), store_cell(it))
    )


def item_table(items):
    rows = "".join(item_row(it) for it in items)
    return (
        '<div class="tblwrap"><table class="tbl"><thead><tr>'
        "<th>제품</th><th>배송비 포함 최저가</th><th>판매처</th>"
        "</tr></thead><tbody>" + rows + "</tbody></table></div>"
    )


def used_q_table(used_queries, keys, zero_note="검색 결과 없음"):
    rows = ""
    for k in keys:
        u = used_queries.get(k) or {}
        n = u.get("n") or 0
        if n == 0:
            rows += '<tr><td><b>%s</b></td><td><span class="muted">0건</span></td><td><span class="muted">%s</span></td></tr>' % (esc(k), esc(zero_note))
            continue
        by = u.get("by") or {}
        pnames = {"daangn": "당근", "joongna": "중고나라", "bunjang": "번개"}
        parts = []
        for p in ("daangn", "joongna", "bunjang"):
            if p in by:
                parts.append("%s %d건 %s" % (pnames[p], by[p]["n"], won(by[p]["median"])))
        rows += '<tr><td><b>%s</b></td><td><b>%d건</b></td><td><b>%s</b><span class="sub">%s</span></td></tr>' % (
            esc(k), n, won(u["median"]), esc(" · ".join(parts))
        )
    return (
        '<div class="tblwrap"><table class="tbl"><thead><tr>'
        "<th>중고 3사 검색어</th><th>매물 수</th><th>중앙값 · 플랫폼별</th>"
        "</tr></thead><tbody>" + rows + "</tbody></table></div>"
    )


def faq_block(faqs):
    return faq_html_placeholder(faqs)


def faq_html_placeholder(faqs):
    return ""  # body 조립 시 build_page 가 FAQ를 붙입니다


def linkrow(pairs):
    return '<div class="linkrow">' + "".join('<a href="%s">%s</a>' % (esc(u), esc(t)) for t, u in pairs) + "</div>"


# ───────────────────────────── 1) 레고 ─────────────────────────────
def make_lego(hub):
    items = sorted(hub["items"], key=lambda x: x["low_total"])
    by = {it["code"]: it for it in items}
    total = len(items)
    low = items[0]
    high = items[-1]
    total_used = sum((it.get("used") or {}).get("n") or 0 for it in items)
    free = [it for it in items if it["low_fee"] == 0]
    paid = [it for it in items if it["low_fee"] > 0]

    title = "레고 최저가 비교 2026-12-31, 배송비 포함 실측 13종과 중고 시세"
    desc = (
        "2026-12-31 실측. 레고 13종의 배송비 포함 최저가와 판매처 수, 정가 대비 할인율, 중고 3사 중앙값을 비교했습니다. "
        "최저 %s(%s)부터 %s(%s)까지." % (won(low["low_total"]), low["code"], won(high["low_total"]), high["code"])
    )
    lead = (
        "레고 13종을 신품 배송비 포함 최저가로 비교했습니다. 정가보다 30% 이상 싼 세트는 77243 오라클 레드불(38.9%)과 75639 고잉 메리호(38.7%)이고, "
        "75433·42213·42172·11379는 정가 그대로입니다. 중고 중앙값과의 차이는 160원부터 69,400원까지 벌어집니다."
    )
    meta = "<span>근거: 신품 %d종(판매처 %d곳 확인)</span><span>·</span><span>중고 3사 표본 %d건</span>" % (
        total, sum(it["mall_count"] for it in items), total_used
    )

    discs = sorted([it for it in items if pct(it) > 0], key=lambda x: -pct(x))
    zero = [it for it in items if pct(it) == 0]

    def bucket(lo, hi):
        return [it for it in discs if (pct(it) >= lo and pct(it) < hi)]

    groups = [
        ("30% 이상", bucket(30, 1000)),
        ("20~29%", bucket(20, 30)),
        ("10~19%", bucket(10, 20)),
        ("10% 미만", bucket(0.01, 10)),
    ]
    gtbl = ""
    for name, arr in groups:
        if not arr:
            continue
        names = " · ".join("%s (%.1f%%)" % (label(it), pct(it)) for it in arr)
        prices = " · ".join(won(it["low_total"]) for it in arr)
        gtbl += "<tr><td><b>%s</b></td><td>%s</td><td>%s</td></tr>" % (esc(name), esc(names), esc(prices))
    gtbl = (
        '<div class="tblwrap"><table class="tbl"><thead><tr><th>정가 대비 할인율</th><th>세트(할인율)</th><th>배송비 포함 최저가</th></tr></thead><tbody>'
        + gtbl + "</tbody></table></div>"
    )

    paid_txt = "·".join(it["code"] for it in paid)
    it_77256 = by["77256"]
    it_31378 = by["31378"]
    it_21067 = by["21067"]
    it_10316 = by["10316"]
    it_21065 = by["21065"]
    it_11379 = by["11379"]
    gap_sorted = sorted(
        [(it["low_total"] - (it["used"]["median"]), it) for it in items if (it.get("used") or {}).get("n", 0) >= 3],
        reverse=True, key=lambda x: x[0],
    )
    big = gap_sorted[0]
    small = gap_sorted[-1]

    zero_names = "·".join(it["code"] for it in zero)

    def used_n_med(it):
        """중고 표본 (n, median). 0건이거나 median 키가 없으면 median 은 None — KeyError 방지."""
        u = (it or {}).get("used") or {}
        n = int(u.get("n") or 0)
        m = u.get("median")
        return n, (m if (n > 0 and isinstance(m, (int, float))) else None)

    def used_ref(it):
        """문장용 중고 표본 요약 — 표본이 없거나 중앙값이 없으면 '집계 없음'으로 표시."""
        n, m = used_n_med(it)
        if m is None:
            return "0건(집계 없음)" if n == 0 else "%d건(중앙값 없음)" % n
        return "%d건(%s)" % (n, won(m))

    n_10316, m_10316 = used_n_med(it_10316)
    if m_10316 is not None and n_10316 >= 3:
        used10316_txt = (
            "10316 리븐델은 중고 %d건·중앙값 %s으로 표본이 충분해 신품 %s과 %s원 차이를 비교할 수 있습니다."
            % (n_10316, won(m_10316), won(it_10316["low_total"]), "{:,}".format(it_10316["low_total"] - m_10316))
        )
    else:
        used10316_txt = (
            "10316 리븐델은 중고 표본이 %s이라 중고 중앙값을 시세로 쓰지 않았습니다."
            % ("없" if n_10316 == 0 else "%d건" % n_10316)
        )
    used_small_txt = (
        "반면 21065 사그라다 파밀리아는 중고 %s, 21067 타워 브리지는 %s, 11379 서점: 북누크는 %s뿐이라 표에 참고값으로만 적었습니다."
        % (used_ref(it_21065), used_ref(it_21067), used_ref(it_11379))
    )


    art = f"""
<p class="intro">2026-12-31 낮 실측 기준으로 레고 13종을 <b>배송비 포함 최저가</b> 순으로 정리했습니다. 가장 싼 세트는 77243 오라클 레드불 RB20 F1 <b>{won(low['low_total'])}</b>({low['low_mall']}, {won(low['low_price'])}+배송비 {won(low['low_fee'])})이고, 가장 비싼 세트는 21065 사그라다 파밀리아 <b>{won(high['low_total'])}</b>({high['low_mall']}, 무료배송)입니다.</p>
<p>정가는 실시간 검색에 표시된 정가를, 신품 최저가는 판매처별 상품가에 기본 배송비를 더한 총액을 썼습니다. 중고는 당근마켓·중고나라·번개장터에서 세트 번호로 검색되는 매물의 중앙값입니다.</p>
<p class="onesum">실측 <b>{total}종</b> · 최저 <b>77243 {won(low['low_total'])}</b> · 최고 <b>21065 {won(high['low_total'])}</b> · 정가 대비 30% 이상 할인 <b>77243·75639</b> · 중고 3사 표본 <b>{total_used}건</b></p>

<h2>신품 배송비 포함 최저가와 중고 중앙값</h2>
<p>가격이 낮은 순입니다. 중고 표본이 3건 미만인 세트는 '표본 적음'으로 표시하고 중고 시세로 단정하지 않았습니다.</p>
{set_table(items)}
<p>13종 가운데 {len(free)}종은 최저가 판매처가 무료배송이고, {len(paid)}종({paid_txt})은 배송비가 붙습니다. 상품가만 보면 싸 보여도 배송비를 더하면 순위가 바뀌는 조합이 있습니다. 77256은 상품가 {won(it_77256['low_price'])}에 배송비 {won(it_77256['low_fee'])}을 더한 {won(it_77256['low_total'])}이 최저가이고, 31378도 {won(it_31378['low_price'])}+배송비 {won(it_31378['low_fee'])}={won(it_31378['low_total'])}입니다.</p>

<h2>정가 대비 할인율 구간</h2>
<p>할인율은 배송비를 빼고 상품가를 정가와 비교한 값입니다. 77256은 상품가 {won(it_77256['search_now'])}으로 정가 {won(it_77256['orig'])}보다 {pct(it_77256):.1f}% 싸지만, 배송비 {won(it_77256['low_fee'])}을 더한 총액 {won(it_77256['low_total'])}은 정가와 {it_77256['orig']-it_77256['low_total']:,}원 차이에 그칩니다. 31378 우주 탐사 망원경({won(it_31378['low_price'])}+배송비 {won(it_31378['low_fee'])}={won(it_31378['low_total'])})과 21067 타워 브리지({won(it_21067['low_price'])}+배송비 {won(it_21067['low_fee'])}={won(it_21067['low_total'])})도 같은 이유로 할인폭이 줄어듭니다.</p>
{gtbl}
<p>반대로 {zero_names} 네 세트는 실시간 판매가가 정가와 같습니다. 이 가운데 42172 McLaren P1은 {won(by['42172']['low_total'])}, 75433 장고 펫의 스타쉽은 {won(by['75433']['low_total'])}입니다.</p>

<h2>단종·고가 세트는 표본부터 봅니다</h2>
<p>판매처가 10곳 안팎으로 얇아지고 중고 표본이 1~2건뿐인 세트는 중고 중앙값을 시세로 쓰지 않았습니다. {used10316_txt} {used_small_txt}</p>
<p>10316은 정가 {won(it_10316['orig'])}에서 {pct(it_10316):.1f}% 내려 {won(it_10316['low_total'])}({it_10316['low_mall']})이고, 21065는 정가 {won(it_21065['orig'])}에서 {pct(it_21065):.1f}% 내려 {won(it_21065['low_total'])}({it_21065['low_mall']})입니다. 고가 세트일수록 판매처 수가 4~9곳으로 적어 한 곳이 빠지면 최저가가 몇만 원씩 뛰니, 결제 직전 판매처 수를 다시 보세요.</p>

<h2>호환 블록과 미니피규어 누락, 박스 상태</h2>
<ul class="chk">
<li><b>세트 번호 5자리.</b> 예를 들어 76345라면 상품명과 박스·설명서에 같은 번호가 있어야 합니다. 번호가 다르면 구성과 가격이 다른 세트입니다.</li>
<li><b>스터드와 미피 발밑 각인.</b> 스터드 위 LEGO 각인과 미니피규어 발바닥·다리 위쪽 각인을 확대 사진으로 요청합니다. 각인이 없거나 뭉개졌으면 호환품을 먼저 의심합니다.</li>
<li><b>'호환' '미니블록' 문구.</b> 제목에 이 문구가 있으면 정품 레고가 아닙니다. 정품 최저가와 비교하지 말고 별도로 판단합니다.</li>
<li><b>박스 봉인선과 모서리.</b> 개봉 여부는 절취선이 뜯겼는지로 봅니다. 테이프 재부착, 모서리 눌림, 스티커 자국은 값에 반영합니다.</li>
<li><b>표본 1~2건은 참고만.</b> 21065·21067·31378·11379는 중고 매물이 1~2건뿐이라 중앙값이 한 매물 가격에 좌우됩니다.</li>
</ul>
<p>중고 중앙값은 박스·설명서·미니피규어가 없는 매물도 섞인 값입니다. 42213 Ford Bronco SUV는 신품 {won(by['42213']['low_total'])}과 중고 중앙값 {won(by['42213']['used']['median'])}의 차이가 {by['42213']['low_total']-by['42213']['used']['median']:,}원이지만, 이 차이에는 박스와 미피 상태가 그대로 반영돼 있습니다. 같은 조건끼리의 비교가 아니라는 점을 감안하고 보세요.</p>

<h2>신품으로 살 세트, 중고로 볼 세트</h2>
<p>신품과 중고 중앙값 차이가 가장 작은 세트는 77256({won(it_77256['low_total'])} vs {won(it_77256['used']['median'])}, {it_77256['used']['n']}건, {it_77256['low_total']-it_77256['used']['median']:,}원)입니다. 박스·미피 상태를 확인하고 직거래할 시간을 생각하면 신품이 낫습니다. 차이가 가장 큰 쪽은 75455 보바 펫({won(by['75455']['low_total'])} vs {won(by['75455']['used']['median'])}, {by['75455']['used']['n']}건, {(by['75455']['low_total']-by['75455']['used']['median']):,}원), 42213 Ford Bronco SUV({(by['42213']['low_total']-by['42213']['used']['median']):,}원), 10316 리븐델({(it_10316['low_total']-it_10316['used']['median']):,}원)입니다.</p>
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 77256은 신품, 10316·75455·42213은 중고 상태값</div><p>77256은 신품 {won(it_77256['low_total'])}과 중고 중앙값 {won(it_77256['used']['median'])}이 {it_77256['low_total']-it_77256['used']['median']:,}원 차이라 신품으로 갑니다. 반대로 중고가 수만 원 낮은 10316·75455·42213은 박스·미피·설명서가 모두 있는지 사진으로 확인한 뒤에만 중고를 고릅니다. 76345 둠 흉상은 신품 {won(by['76345']['low_total'])}·중고 {won(by['76345']['used']['median'])}({by['76345']['used']['n']}건)으로 {by['76345']['low_total']-by['76345']['used']['median']:,}원 차이입니다.</p></div>
<div class="note"><div class="nt">가격 기준</div><p>2026-12-31 12:36~12:52 KST에 kidultdrop.com의 /api/search·/api/detail·/api/used로 확인한 값입니다. 신품 최저가는 상품가에 기본 배송비를 더한 총액이고 쿠폰·카드 할인은 반영하지 않았습니다. 중고는 당근마켓·중고나라·번개장터 응답 매물 전체의 중앙값이며, 미니피규어 단품·부품 매물이 섞일 수 있습니다. 가격은 결제 직전 다시 확인하세요.</p></div>
{linkrow([("레고 닌자고 최저가", "/price/lego-ninjago/"), ("76345 둠 흉상 판매처 비교", "/deal/lego-76345/"), ("75433 장고 펫의 스타쉽", "/deal/lego-75433/"), ("정품·호환품 구별", "/guide/lego-genuine-vs-compatible/"), ("단종 레고 중고 12가지", "/guide/lego-old-brick-check/"), ("단종 앞둔 레고 고르기", "/guide/lego-retirement-investing/"), ("레고 입문 세트 2027", "/guide/lego-starter-sets-2027/"), ("레고 실시간 검색", "/?q=%EB%A0%88%EA%B3%A0")])}
"""

    faqs = [
        ("레고 13종 중 신품 최저가가 가장 싼 세트는?",
         "77243 오라클 레드불 RB20 F1이 %s입니다. G마켓 상품가 %s에 배송비 %s을 더한 금액이고 판매처는 10곳입니다. 다음은 77256 백 투 더 퓨처 타임머신 %s입니다." % (
             won(low["low_total"]), won(low["low_price"]), won(low["low_fee"]), won(by["77256"]["low_total"]))),
        ("정가 대비 할인이 가장 큰 레고는?",
         "77243 오라클 레드불 RB20 F1이 정가 %s에서 %s으로 38.9%%, 75639 고잉 메리호가 정가 %s에서 %s으로 38.7%% 내려갔습니다. 반대로 %s 네 세트는 실시간 판매가가 정가와 같습니다." % (
             won(by["77243"]["orig"]), won(by["77243"]["search_now"]),
             won(by["75639"]["orig"]), won(by["75639"]["search_now"]), zero_names)),
        ("중고가 신품보다 얼마나 싼가요?",
         "중고 중앙값은 신품 최저가보다 %s(77256, %s vs %s, %d건)부터 %s(75455, %s vs %s, %d건)까지 낮습니다. 21065·21067·31378·11379는 중고 표본이 1~2건뿐이라 참고값입니다." % (
             won(small[0]), won(small[1]["low_total"]), won(small[1]["used"]["median"]), small[1]["used"]["n"],
             won(big[0]), won(big[1]["low_total"]), won(big[1]["used"]["median"]), big[1]["used"]["n"])),
        ("배송비를 더하면 가격이 달라지는 세트는?",
         "5종(77243·77256·75455·21067·31378)은 최저가 판매처에 배송비가 붙습니다. 77256은 %s+%s=%s, 75455는 %s+%s=%s, 21067은 %s+%s=%s입니다." % (
             won(it_77256["low_price"]), won(it_77256["low_fee"]), won(it_77256["low_total"]),
             won(by["75455"]["low_price"]), won(by["75455"]["low_fee"]), won(by["75455"]["low_total"]),
             won(it_21067["low_price"]), won(it_21067["low_fee"]), won(it_21067["low_total"]))),
        ("정품과 호환품, 미피 누락은 어떻게 거르나요?",
         "스터드 위 LEGO 각인, 미니피규어 발밑 각인, 세트 번호·피스 수 일치, 제목의 '호환' 문구 여부를 봅니다. 중고는 박스·설명서·미니피규어 유무가 중앙값에 섞여 있으니 상품 사진으로 구성을 확인하세요."),
    ]
    path = "/price/lego/"
    crumb = [("홈", "/"), ("레고 최저가", "/price/lego/")]
    ld_items = [{"name": it["name"], "code": it["code"], "sku": it["sku"], "low_total": it["low_total"]} for it in items]
    out = build_page(path, title, desc, crumb, art, faqs, ld_items, meta)
    return out


# ───────────────────────────── 2) 레고 닌자고 ─────────────────────────────
def make_ninjago(hub):
    items = hub["items"]
    by = {it["code"]: it for it in items}
    old = hub["old_items"]
    oldby = {it["code"]: it for it in old}
    gold = hub["gold_items"]
    goldby = {it["code"]: it for it in gold}
    all_new = items + old + gold
    total_used = sum((it.get("used") or {}).get("n") or 0 for it in items)
    low = min(items, key=lambda x: x["low_total"])
    high = max(items, key=lambda x: x["low_total"])

    title = "레고 닌자고 최저가 17종, 신품 배송비 포함과 중고 시세 (2026-12-31 실측)"
    desc = (
        "2026-12-31 실측. 레고 닌자고 드래곤·메카·사원·차량 17종의 배송비 포함 최저가와 판매처, 정가 할인, 중고 3사 중앙값을 품번별로 비교했습니다. "
        "구판 5종·골든 5종도 따로 정리했습니다."
    )
    lead = (
        "닌자고 17종 신품 최저가는 %s(71862)부터 %s(71872)까지입니다. 71819 드래곤 스톤 사원·71869 랜드 바운티·71855 닌자 드래곤 리유의 전투는 정가보다 22~26%% 싸고, "
        "71834 쟌의 울트라 합체 로봇은 신품 %s이 중고 중앙값 %s(%d건)보다 %s 쌉니다."
        % (won(low["low_total"]), won(high["low_total"]),
           won(by["71834"]["low_total"]), won(by["71834"]["used"]["median"]), by["71834"]["used"]["n"],
           won(by["71834"]["used"]["median"] - by["71834"]["low_total"]))
    )
    meta = "<span>근거: 신품 17종·구판 5종·골든 5종</span><span>·</span><span>중고 3사 표본 %d건(27종 합계)</span>" % (
        sum((it.get("used") or {}).get("n") or 0 for it in all_new))

    group_order = ["드래곤", "메카·로봇", "사원", "차량·기타"]
    group_html = ""
    for g in group_order:
        arr = [it for it in items if it["group"] == g]
        group_html += '<h3>%s <small>%d종</small></h3>%s' % (esc(g), len(arr), set_table(arr))

    cheaper = sorted(
        [(it["used"]["median"] - it["low_total"], it) for it in items if (it.get("used") or {}).get("n", 0) >= 3 and it["low_total"] < it["used"]["median"]],
        reverse=True, key=lambda x: x[0])
    pricier = sorted(
        [(it["low_total"] - it["used"]["median"], it) for it in items if (it.get("used") or {}).get("n", 0) >= 3 and it["low_total"] > it["used"]["median"]],
        reverse=True, key=lambda x: x[0])
    disc = sorted([(pct(it), it) for it in items if pct(it) > 0], reverse=True, key=lambda x: x[0])

    old_ratios = [it["used"]["median"] / it["low_total"] * 100 for it in old if (it.get("used") or {}).get("n")]
    old_min_r, old_max_r = min(old_ratios), max(old_ratios)

    cheap_line = " · ".join("%s %s 쌈(%d건)" % (it["code"], won(d), it["used"]["n"]) for d, it in cheaper) or "없음"
    pricier_line = " · ".join("%s +%s(%d건)" % (it["code"], won(d), it["used"]["n"]) for d, it in pricier[:4])
    disc_line = ", ".join("%s %s(%.1f%%)" % (it["code"], label(it), p) for p, it in disc)

    forb = hub.get("forbidden") or []
    forb_txt = "·".join("%s %s" % (won(x["now"]), "판매처 %d곳" % x["offerCount"]) for x in forb)
    forb_n = len(forb)

    gold_ratios = [it for it in gold]
    gold_gaps = sorted([(it["low_total"] - it["used"]["median"], it) for it in gold if (it.get("used") or {}).get("n")], reverse=True, key=lambda x: x[0])

    art = f"""
<p class="intro">레고 닌자고 17종을 드래곤·메카·사원·차량으로 나눠 <b>배송비 포함 최저가</b>와 중고 3사 중앙값을 나란히 놓았습니다. 가장 싼 세트는 71862 로이드의 드래곤 로봇 배틀 팩 <b>{won(low['low_total'])}</b>(CJ온스타일, 무료배송, {low['mall_count']}곳)이고 가장 비싼 세트는 71872 울트라 드래곤 배틀 <b>{won(high['low_total'])}</b>(G마켓, 무료배송, {high['mall_count']}곳)입니다.</p>
<p>17종 대부분은 판매처가 6~9곳씩 붙어 가격 비교가 촘촘합니다. 반면 정가보다 22% 이상 내려간 세트는 {disc_line} 세 종뿐이고, 나머지는 정가와 같은 가격입니다.</p>
<p class="onesum">신품 <b>17종</b> · 최저 <b>71862 {won(low['low_total'])}</b> · 최고 <b>71872 {won(high['low_total'])}</b> · 정가 할인 <b>71819 25.9%·71869 22.7%·71855 22.5%</b> · 본문 17종 중고 3사 표본 <b>{total_used}건</b></p>

<h2>품번별 신품 최저가와 중고 중앙값</h2>
<p>신품 최저가는 상품가에 기본 배송비를 더한 총액, 중고는 당근마켓·중고나라·번개장터에서 세트 번호로 검색되는 매물 전체의 중앙값입니다. 표본이 1~2건인 세트는 '표본 적음'으로 표시했습니다.</p>
{group_html}
<p>신품 최저가가 중고 중앙값보다 싼 세트는 {cheap_line}입니다. 71834 쟌의 울트라 합체 로봇은 중고 표본이 {by['71834']['used']['n']}건으로 두껍고, 신품 {won(by['71834']['low_total'])}(옥션 {won(by['71834']['low_price'])}+배송비 {won(by['71834']['low_fee'])})이 중고 {won(by['71834']['used']['median'])}보다 {won(by['71834']['used']['median']-by['71834']['low_total'])} 쌉니다. 다만 판매처가 {by['71834']['mall_count']}곳뿐이라 재고가 빨리 빠질 수 있습니다. 71871(2건)·71872(1건)은 표본이 적어 참고만 하세요.</p>
<p>반대로 신품이 중고보다 비싼 폭이 큰 세트는 {pricier_line}입니다. 71819 드래곤 스톤 사원은 정가 {won(by['71819']['orig'])}에서 25.9% 내려 {won(by['71819']['low_total'])}이지만, 중고 중앙값은 {won(by['71819']['used']['median'])}({by['71819']['used']['n']}건)으로 {won(by['71819']['low_total']-by['71819']['used']['median'])} 차이입니다.</p>
<p>71855 닌자 드래곤 리유의 전투는 정가 {won(by['71855']['orig'])}에서 {won(by['71855']['low_total'])}으로 22.5% 내려갔는데 중고 매물은 아직 잡히지 않았습니다. 71862 로이드의 드래곤 로봇 배틀 팩도 중고 1건({won(by['71862']['used']['median'])})뿐이라 중고 시세보다 신품 {won(by['71862']['low_total'])}이 안정적입니다.</p>

<h2>구판·올드 세트는 중고가 신품의 15~40%</h2>
<p>단종됐거나 구판으로 넘어간 5종은 신품 재고가 1~3곳에만 남아 있고, 가격이 정가 위로 올라간 세트도 있습니다. 중고 표본은 9~42건으로 두꺼워 중고 시세가 더 안정적입니다.</p>
{set_table(old)}
<p>5종 모두 중고 중앙값이 신품 최저가의 {old_min_r:.1f}~{old_max_r:.1f}% 수준입니다. 70675 카타나 탱크 4x4는 신품 {won(oldby['70675']['low_total'])}과 중고 {won(oldby['70675']['used']['median'])}({oldby['70675']['used']['n']}건)이 {won(oldby['70675']['low_total']-oldby['70675']['used']['median'])} 차이이고, 71765 닌자 울트라 콤보 로봇은 신품 {won(oldby['71765']['low_total'])}과 중고 {won(oldby['71765']['used']['median'])}({oldby['71765']['used']['n']}건)이 {won(oldby['71765']['low_total']-oldby['71765']['used']['median'])} 차이입니다. 71753 파이어 드래곤 공격은 신품 판매처가 {oldby['71753']['mall_count']}곳뿐이고, 70653 레드 드래곤 퍼스트본은 정가 {won(oldby['70653']['orig'])}에서 {pct(oldby['70653']):.1f}% 내려 {won(oldby['70653']['low_total'])}입니다.</p>
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 구판은 미니피규어 값부터 봅니다</div><p>2017년 시간의 지배자 70621~70625 다섯 세트를 250,000원(세트당 평균 5만 원, 1,385피스·16미니피규어)에 내놓은 일괄 매물이 있습니다. 70625 장군 마키아와 70621·70625 리벳, 70622 커맨더 블런크처럼 한 세트에만 들어간 인물이 빠지면 세트 값을 다시 매겨야 합니다. 미니피규어 구성은 <a href="/guide/lego-ninjago-70621-70625-collection/">70621~70625 실사진 가이드</a>에서 세트별로 확인할 수 있습니다.</p></div>
<p>금지된 5인 관련 미니피규어는 실시간 검색에서 {forb_n}건({forb_txt})만 잡혔습니다. 모두 판매처 0곳인 해외·중고 셀러 상품이라 국내 신품 최저가로 비교할 수 없습니다.</p>

<h2>골든 드래곤 라인 5종</h2>
{set_table(gold)}
<p>골든 드래곤 라인은 신품이 중고보다 {won(gold_gaps[-1][0])}~{won(gold_gaps[0][0])} 비쌉니다. 71774 로이드의 골든 울트라 드래곤은 정가 {won(goldby['71774']['orig'])}에서 23.3% 내려 {won(goldby['71774']['low_total'])}({goldby['71774']['mall_count']}곳)이고, 71770 쟌의 골든 드래곤 제트는 정가 {won(goldby['71770']['orig'])}에서 24.5% 내려 {won(goldby['71770']['search_now'])}입니다(배송비 {won(goldby['71770']['low_fee'])} 포함 총액 {won(goldby['71770']['low_total'])}). 중고 표본이 14~36건으로 충분하지만, 골든 드래곤 세트는 박스와 미니피규어가 빠진 매물이 섞여 있어 중앙값만으로 상태를 가늠하기는 어렵습니다.</p>

<div class="note"><div class="nt">가격 기준</div><p>2026-12-31 12:36~12:52 KST에 kidultdrop.com의 /api/search·/api/detail·/api/used로 확인한 값입니다. 신품 최저가는 상품가에 기본 배송비를 더한 총액이고 쿠폰·카드 할인은 반영하지 않았습니다. 중고는 당근마켓·중고나라·번개장터 응답 매물 전체의 중앙값이며, 미니피규어 단품·부품 매물이 섞일 수 있습니다.</p></div>
<ul class="chk">
<li><b>품번 다섯 자리.</b> 71859·71836처럼 상품명과 박스·설명서의 번호가 같은지 확인합니다.</li>
<li><b>정가와 총액.</b> 71834·71831·71759·71862는 상품가에 배송비 3,000~3,500원이 붙으니 총액으로 비교합니다.</li>
<li><b>중고 표본 3건 미만.</b> 71855(0건)·71872(1건)·71759(1건)·71862(1건)·71869(1건)은 중고 중앙값을 시세로 쓰지 않았습니다.</li>
<li><b>구판 미니피규어.</b> 70625 장군 마키아, 70621·70625 리벳, 70622 커맨더 블런크 등 한정 인물이 있는지 사진으로 확인합니다.</li>
<li><b>골든·금지된 5인.</b> 국내 신품 매물이 거의 없어 해외 셀러·중고 표본 가격만 참고합니다.</li>
</ul>
{linkrow([("레고 최저가 13종", "/price/lego/"), ("70621~70625 실사진 가이드", "/guide/lego-ninjago-70621-70625-collection/"), ("정품·호환품 구별", "/guide/lego-genuine-vs-compatible/"), ("단종 레고 중고 12가지", "/guide/lego-old-brick-check/"), ("피규어·레고 변색 보관법", "/guide/figure-storage-yellowing/"), ("닌자고 실시간 검색", "/?q=%EB%A0%88%EA%B3%A0%20%EB%8B%8C%EC%9E%90%EA%B3%A0")])}
"""

    faqs = [
        ("레고 닌자고 17종 중 가장 싼 세트는?",
         "71862 로이드의 드래곤 로봇 배틀 팩이 %s(CJ온스타일, 무료배송, %d곳)입니다. 가장 비싼 세트는 71872 울트라 드래곤 배틀 %s(G마켓, 무료배송, %d곳)입니다." % (
             won(low["low_total"]), low["mall_count"], won(high["low_total"]), high["mall_count"])),
        ("신품이 중고보다 싼 세트가 있나요?",
         "71834 쟌의 울트라 합체 로봇이 신품 %s, 중고 중앙값 %s(%d건)으로 신품이 %s 쌉니다. 71870 트윈 타이탄 로봇도 신품 %s이 중고 %s(%d건)보다 %s 쌉니다. 71871(2건)·71872(1건)은 중고 표본이 적어 참고값입니다." % (
             won(by["71834"]["low_total"]), won(by["71834"]["used"]["median"]), by["71834"]["used"]["n"], won(by["71834"]["used"]["median"] - by["71834"]["low_total"]),
             won(by["71870"]["low_total"]), won(by["71870"]["used"]["median"]), by["71870"]["used"]["n"], won(by["71870"]["used"]["median"] - by["71870"]["low_total"]))),
        ("정가 대비 할인이 큰 세트는?",
         "71819 드래곤 스톤 사원이 정가 %s에서 %s으로 25.9%%, 71869 랜드 바운티가 정가 %s에서 %s으로 22.7%%, 71855 닌자 드래곤 리유의 전투가 정가 %s에서 %s으로 22.5%% 내려갔습니다. 나머지 14종은 실시간 판매가가 정가와 같습니다." % (
             won(by["71819"]["orig"]), won(by["71819"]["low_total"]), won(by["71869"]["orig"]), won(by["71869"]["low_total"]),
             won(by["71855"]["orig"]), won(by["71855"]["low_total"]))),
        ("구판·올드 세트는 왜 중고가 훨씬 싼가요?",
         "71765 닌자 울트라 콤보 로봇은 신품 %s, 중고 %s(%d건)이고 70675 카타나 탱크 4x4는 신품 %s, 중고 %s(%d건)입니다. 구판은 남은 신품 재고가 1~3곳뿐이라 가격이 높고, 중고는 박스·미니피규어 누락 매물이 섞여 중앙값이 낮습니다." % (
             won(oldby["71765"]["low_total"]), won(oldby["71765"]["used"]["median"]), oldby["71765"]["used"]["n"],
             won(oldby["70675"]["low_total"]), won(oldby["70675"]["used"]["median"]), oldby["70675"]["used"]["n"])),
        ("미니피규어가 빠지면 얼마나 차이가 나나요?",
         "세트마다 다르지만 70625 장군 마키아, 70621·70625 리벳, 70622 커맨더 블런크처럼 한 세트에만 들어간 인물이 빠지면 단품으로 구하기도 어렵고 세트 값도 크게 떨어집니다. 70621~70625 다섯 세트 일괄 250,000원 매물도 세트별 미니피규어를 한 줄로 확인한 뒤 판단해야 합니다."),
        ("금지된 5인 미니피규어는 어디서 사나요?",
         "실시간 검색에서 관련 미니피규어 %d건(%s)이 잡혔지만 모두 판매처 0곳인 해외·중고 셀러 상품입니다. 국내 신품 최저가로 비교할 수 없어 표에 넣지 않았습니다." % (forb_n, forb_txt)),
    ]
    path = "/price/lego-ninjago/"
    crumb = [("홈", "/"), ("레고 최저가", "/price/lego/"), ("레고 닌자고 최저가", "/price/lego-ninjago/")]
    ld_items = [{"name": it["name"], "code": it["code"], "sku": it["sku"], "low_total": it["low_total"]} for it in (items + old + gold)]
    out = build_page(path, title, desc, crumb, art, faqs, ld_items, meta)
    return out


# ───────────────────────────── 3) 치이카와 ─────────────────────────────
def make_chiikawa(hub):
    items = hub["items"]
    by = {it["sku"]: it for it in items}
    uq = hub["used_queries"]
    used_all = uq.get("치이카와") or {}
    used_plush = uq.get("치이카와 인형") or {}
    used_sew = uq.get("치이카와 봉제") or {}
    used_mask = uq.get("치이카와 마스코트") or {}
    used_fig = uq.get("치이카와 피규어") or {}
    low = min(items, key=lambda x: x["low_total"])
    high = max(items, key=lambda x: x["low_total"])

    title = "치이카와 최저가, 문구·캘린더·인형·키링 18종 실측 (2026-12-31)"
    desc = (
        "2026-12-31 실측. 치이카와 굿즈 18종의 배송비 포함 최저가와 판매처, 중고 3사('치이카와' 125건·중앙값 20,000원) 시세를 라인별로 비교했습니다. "
        "마스코트·봉제는 해외 셀러와 국내 판매처를 구분했습니다."
    )
    lead = (
        "치이카와 문구는 12색 크레파스 %s, 스티커 미니북 %s, 2027 미니 캘린더 %s입니다. 캐릭터 라인은 미니 무드등 피규어 %s, GN 무드등 미니 인형 휴대폰줄 %s, 라일리 키링 파우치 %s 순이고, "
        "중고 3사 '치이카와' 매물 %d건의 중앙값은 %s입니다."
        % (won(by["116262914"]["low_total"]), won(by["101690951"]["low_total"]), won(by["149002957"]["low_total"]),
           won(by["150257094"]["low_total"]), won(by["150010628"]["low_total"]), won(by["148679239"]["low_total"]),
           used_all.get("n", 0), won(used_all.get("median", 0)))
    )
    meta = "<span>근거: 신품 18종</span><span>·</span><span>중고 3사 '치이카와' %d건</span>" % used_all.get("n", 0)

    groups = ["문구", "캘린더", "인형·키링", "피규어·무드등", "생활·문구"]
    gnames = {"문구": "문구", "캘린더": "2027 캘린더", "인형·키링": "인형·키링", "피규어·무드등": "피규어·무드등", "생활·문구": "생활·문구"}
    tables = ""
    for g in groups:
        arr = [it for it in items if it["group"] == g]
        tables += '<h3>%s <small>%d종</small></h3>%s' % (esc(gnames[g]), len(arr), item_table(arr))

    ov = hub.get("overseas") or []
    ov_rows = "".join(
        "<tr><td><b>%s</b></td><td><span class=\"price\">%s</span></td><td><b>%d곳</b></td></tr>"
        % (esc(re.sub(r"^(\[[^\]]+\]\s*)+", "", x["title"])[:62]), won(x["now"]), x["offerCount"])
        for x in ov
    )
    ov_tbl = (
        '<div class="tblwrap"><table class="tbl"><thead><tr><th>마스코트·봉제 실시간 검색</th><th>검색가</th><th>판매처</th></tr></thead><tbody>'
        + ov_rows + "</tbody></table></div>"
    )

    it_gn = by["150010628"]
    it_par = by["148679239"]
    it_mini = by["150257094"]
    it_cre = by["116262914"]
    it_stick = by["101690951"]
    it_cal = by["149002957"]
    it_clean = by["132417055"]
    it_dama = by["143977916"]

    art = f"""
<p class="intro">2026-12-31 낮 실측 기준으로 치이카와 굿즈 18종을 문구·캘린더·인형·키링·피규어·생활로 나눠 정리했습니다. 가장 싼 상품은 필박스 12색 크레파스 <b>{won(low['low_total'])}</b>(veryshop, {won(low['low_price'])}+배송비 {won(low['low_fee'])}, {low['mall_count']}곳)이고, 가장 비싼 상품은 반다이 다마고치 DX <b>{won(high['low_total'])}</b>(G마켓, 무료배송, {high['mall_count']}곳)입니다.</p>
<p>상품가만 보면 2,000원대부터 시작하지만, 국내 판매처의 기본 배송비가 2,500~3,500원 붙어 문구·생활 상품 실제 결제액은 대부분 5,000~13,000원대가 됩니다. 아래 표는 배송비를 더한 금액 순으로 정리했습니다.</p>
<p class="onesum">실측 <b>18종</b> · 최저 <b>{won(low['low_total'])}</b>(12색 크레파스) · 스티커 미니북 <b>{won(it_stick['low_total'])}</b> · 미니 캘린더 <b>{won(it_cal['low_total'])}</b> · 중고 '치이카와' <b>{used_all.get('n', 0)}건·중앙값 {won(used_all.get('median', 0))}</b></p>

<h2>라인별 실측 최저가</h2>
<p>최저가는 상품가에 배송비를 더한 총액이고, 판매처는 그 총액이 가장 낮은 곳입니다. 판매처 수가 10곳이면 종합몰 대부분에 같은 가격으로 올라와 있다는 뜻입니다.</p>
{tables}
<p>문구·캘린더·생활 라인은 판매처가 7~10곳으로 두껍고, 캐릭터 라인인 인형·키링·피규어는 2~5곳으로 얇습니다. 라일리 Rly 치이카와 키링 파우치는 작은사이즈와 투명 사각 파우치 키링 모두 {won(it_par['low_total'])}(SSG.COM·신세계몰·이마트몰, {it_par['mall_count']}곳)으로 가장 비싼 캐릭터 라인입니다. GN 무드등 치이카와 피규어 미니 인형 휴대폰줄은 상품가 {won(it_gn['low_price'])}에 11번가 무료배송이 붙어 {won(it_gn['low_total'])}({it_gn['mall_count']}곳)입니다.</p>

<h2>중고 3사는 라인마다 다릅니다</h2>
<p>12월 31일 당근마켓·중고나라·번개장터에서 검색한 매물 수와 중앙값입니다. '치이카와 키링'은 세 검색어를 모두 만족하는 매물이 없어 0건으로 나왔고, 라인별 시세는 '치이카와 인형'·'봉제'·'마스코트'·'피규어'로 봅니다.</p>
{used_q_table(uq, ["치이카와", "치이카와 인형", "치이카와 봉제", "치이카와 마스코트", "치이카와 피규어", "치이카와 키링"], "검색어 조합 매칭 없음")}
<p>전체 '치이카와' {used_all.get('n', 0)}건의 중앙값은 {won(used_all.get('median', 0))}이고, 당근마켓 {used_all['by']['daangn']['n']}건 {won(used_all['by']['daangn']['median'])}이 중고나라 {used_all['by']['joongna']['n']}건 {won(used_all['by']['joongna']['median'])}보다 높습니다. 라인별로는 '치이카와 피규어' {used_fig.get('n', 0)}건 {won(used_fig.get('median', 0))}이 가장 낮고, '치이카와 마스코트' {used_mask.get('n', 0)}건 {won(used_mask.get('median', 0))}이 가장 높습니다. '치이카와 봉제'는 {used_sew.get('n', 0)}건 {won(used_sew.get('median', 0))}, '치이카와 인형'은 {used_plush.get('n', 0)}건 {won(used_plush.get('median', 0))}입니다.</p>

<h2>신품 vs 중고, 어디서 이득인가</h2>
<p>라인별 중앙값과 신품 최저가를 맞대면 갈립니다. '치이카와 인형' 중고 중앙값 {won(used_plush.get('median', 0))}({used_plush.get('n', 0)}건)보다 GN 무드등 피규어 미니 인형 휴대폰줄 신품 {won(it_gn['low_total'])}이 {won(used_plush.get('median', 0)-it_gn['low_total'])} 쌉니다. '치이카와 마스코트' {won(used_mask.get('median', 0))}({used_mask.get('n', 0)}건)과 라일리 키링 파우치 {won(it_par['low_total'])}도 신품이 {won(used_mask.get('median', 0)-it_par['low_total'])} 낮습니다.</p>
<p>'치이카와 피규어' 중고 {won(used_fig.get('median', 0))}({used_fig.get('n', 0)}건)보다 미니 무드등 피규어 신품 {won(it_mini['low_total'])}(롯데ON {won(it_mini['low_price'])}+배송비 {won(it_mini['low_fee'])})이 {won(used_fig.get('median', 0)-it_mini['low_total'])} 싸고, LED 시크릿 무드등(치이카와) {won(by['134945294']['low_total'])}은 중고보다 {won(by['134945294']['low_total']-used_fig.get('median', 0))} 비쌉니다. 봉제 라인은 국내 판매처가 붙은 신품이 확인되지 않았고, 해외 셀러 검색가가 대부분입니다.</p>
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 문구는 배송비가 상품가만큼 붙습니다</div><p>12색 크레파스는 상품가 {won(it_cre['low_price'])}에 배송비 {won(it_cre['low_fee'])}을 더한 {won(it_cre['low_total'])}, 미니 캘린더는 {won(it_cal['low_price'])}+배송비 {won(it_cal['low_fee'])}={won(it_cal['low_total'])}, 스티커 미니북은 {won(it_stick['low_price'])}+배송비 {won(it_stick['low_fee'])}={won(it_stick['low_total'])}입니다. 상품가만 보고 담으면 결제액이 1.3~2배가 됩니다. 무료배송인 먼작귀 미니미 청소기 {won(it_clean['low_total'])}(11번가, {it_clean['mall_count']}곳)와 GN 휴대폰줄 {won(it_gn['low_total'])}(11번가, {it_gn['mall_count']}곳)은 총액 그대로라 비교 기준으로 쓰기 좋습니다.</p></div>

<h2>정품 태그와 인쇄, 확인 포인트</h2>
<ul class="chk">
<li><b>꼬리표·행택.</b> © 표기와 정식 라이선스 표기가 있는지 봅니다. 행택을 가린 사진만 있으면 정면 사진을 요청합니다.</li>
<li><b>얼굴 인쇄.</b> 눈동자 테두리와 볼 인쇄가 번지지 않았는지, 좌우 눈 크기가 같은지 2배 확대 사진으로 확인합니다.</li>
<li><b>봉제선과 원단.</b> 박음질 간격이 일정하고 솔기가 안쪽으로 들어가야 합니다. 실밥이 겉으로 튀어나오면 의심합니다.</li>
<li><b>포장.</b> 정품은 로고가 인쇄된 비닐에 담겨 오는 경우가 많습니다. 무지 비닐은 가품 신호 중 하나입니다.</li>
<li><b>가격 신호.</b> 정품 중고 중앙값의 절반 아래(인형 {won(used_plush.get('median', 0)//2)} 미만, 마스코트 {won(used_mask.get('median', 0)//2)} 미만)이거나 같은 셀러가 같은 상품을 연속으로 올리면 가품·재고형을 먼저 의심합니다.</li>
</ul>
<p>사진으로 보는 항목은 <a href="/guide/chiikawa-sanrio-fake-check/">치이카와·산리오 가품 구별</a>에, 실물 마스코트 3종의 봉제·인쇄 상태는 <a href="/guide/chiikawa-plush-real-photos/">치이카와 인형 실물 사진</a>에 정리했습니다.</p>

<h2>일본 직구·해외 셀러가 섞인 라인</h2>
<p>실시간 검색에서 마스코트·봉제 상위는 대부분 '[해외]' 표기이고 판매처가 0곳입니다. 아래 가격은 상품가만이고 배송비·통관은 별도이며, 상세 판매처 조회가 되지 않아 배송비 포함 최저가 표에는 넣지 않았습니다.</p>
{ov_tbl}
<p>해외 셀러 상품은 상품가와 별개로 국제 배송비·통관 비용이 붙고 도착까지 1~3주가 걸리는 경우가 많습니다. 반대로 국내 판매처가 붙은 캐릭터 라인은 라일리 파우치 {it_par['mall_count']}곳, 미니 무드등 {it_mini['mall_count']}곳, GN 휴대폰줄 {it_gn['mall_count']}곳처럼 판매처가 적어 품절이 빠릅니다. 반다이 다마고치 DX는 {won(it_dama['low_total'])}·{it_dama['mall_count']}곳이지만 상세 표기가 [핑크/해외구매]라 도착·교환 조건을 확인해야 합니다.</p>

<div class="note"><div class="nt">가격 기준</div><p>2026-12-31 12:36~12:52 KST에 kidultdrop.com의 /api/search·/api/detail·/api/used로 확인한 값입니다. 배송비 포함 최저가는 상품가에 기본 배송비를 더한 총액이고 쿠폰·카드 할인은 반영하지 않았습니다. 중고는 당근마켓·중고나라·번개장터 응답 매물 전체의 중앙값이고, 해외 셀러 검색가·중고 매물에는 배송비가 빠져 있습니다.</p></div>
{linkrow([("치이카와 인형 실물 사진", "/guide/chiikawa-plush-real-photos/"), ("치이카와 굿즈 가격 가이드", "/guide/chiikawa-goods-price-2027/"), ("치이카와·산리오 가품 구별", "/guide/chiikawa-sanrio-fake-check/"), ("산리오 최저가 30종", "/price/sanrio/"), ("가챠·쿠지 발매 일정", "/cal/gacha/"), ("치이카와 실시간 검색", "/?q=%EC%B9%98%EC%9D%B4%EC%B9%B4%EC%99%80")])}
"""

    faqs = [
        ("치이카와 최저가는 얼마인가요?",
         "문구 가운데 필박스 12색 크레파스가 상품가 %s에 배송비 %s을 더한 %s(veryshop, %d곳)으로 가장 쌉니다. 스티커 미니북 %s, 2027 미니 캘린더 %s, 자동 연필깎이 %s 순입니다." % (
             won(it_cre["low_price"]), won(it_cre["low_fee"]), won(it_cre["low_total"]), it_cre["mall_count"],
             won(it_stick["low_total"]), won(it_cal["low_total"]), won(by["123060419"]["low_total"]))),
        ("치이카와 인형·키링은 신품이 중고보다 싼가요?",
         "라인마다 다릅니다. '치이카와 인형' 중고 중앙값 %s(%d건)보다 GN 무드등 피규어 미니 인형 휴대폰줄 신품 %s이 %s 싸고, '치이카와 마스코트' %s(%d건)보다 라일리 키링 파우치 %s이 %s 쌉니다. 봉제 라인은 국내 판매처 신품이 거의 없어 해외 셀러 검색가와 중고 %s(%d건)를 비교해야 합니다." % (
             won(used_plush.get("median", 0)), used_plush.get("n", 0), won(it_gn["low_total"]), won(used_plush.get("median", 0) - it_gn["low_total"]),
             won(used_mask.get("median", 0)), used_mask.get("n", 0), won(it_par["low_total"]), won(used_mask.get("median", 0) - it_par["low_total"]),
             won(used_sew.get("median", 0)), used_sew.get("n", 0))),
        ("중고 3사 치이카와 시세는 얼마인가요?",
         "'치이카와' 전체 %d건 중앙값 %s, '치이카와 인형' %d건 %s, '치이카와 봉제' %d건 %s, '치이카와 마스코트' %d건 %s, '치이카와 피규어' %d건 %s입니다. '치이카와 키링'은 검색어 조합을 모두 만족하는 매물이 0건입니다." % (
             used_all.get("n", 0), won(used_all.get("median", 0)), used_plush.get("n", 0), won(used_plush.get("median", 0)),
             used_sew.get("n", 0), won(used_sew.get("median", 0)), used_mask.get("n", 0), won(used_mask.get("median", 0)),
             used_fig.get("n", 0), won(used_fig.get("median", 0)))),
        ("치이카와 정품은 어떻게 구분하나요?",
         "꼬리표·행택의 © 표기와 라이선스 문구, 얼굴 인쇄의 번짐·좌우 비율, 봉제선 간격, 포장 비닐의 로고를 봅니다. 정품 중고 중앙값의 절반 이하이거나 행택 사진이 없는 매물은 가품을 먼저 의심하세요."),
        ("해외 셀러 치이카와 마스코트는 왜 가격이 싼가요?",
         "표에 적은 검색가(10,510~20,900원)에는 국제 배송비와 통관 비용이 빠져 있고, 판매처 0곳으로 표시된 해외 셀러 상품입니다. 상세 판매처 조회가 되지 않아 배송비 포함 최저가 비교에서 제외했습니다."),
    ]
    path = "/price/chiikawa/"
    crumb = [("홈", "/"), ("치이카와 최저가", "/price/chiikawa/")]
    ld_items = [{"name": it["name"], "code": it["sku"], "sku": it["sku"], "low_total": it["low_total"]} for it in items]
    out = build_page(path, title, desc, crumb, art, faqs, ld_items, meta)
    return out


# ───────────────────────────── 4) 산리오 ─────────────────────────────
def make_sanrio(hub):
    items = hub["items"]
    by = {it["sku"]: it for it in items}
    uq = hub["used_queries"]
    low = min(items, key=lambda x: x["low_total"])
    high = max(items, key=lambda x: x["low_total"])
    san_all = uq.get("산리오") or {}
    san_plush = uq.get("산리오 인형") or {}
    san_ring = uq.get("산리오 가방고리") or {}
    kuromi = uq.get("쿠로미") or {}
    kuromi_plush = uq.get("쿠로미 인형") or {}
    cinnamoroll = uq.get("시나모롤") or {}
    cinnamoroll_plush = uq.get("시나모롤 인형") or {}
    kitty = uq.get("헬로키티") or {}
    melody = uq.get("마이멜로디") or {}
    pochacco = uq.get("포차코") or {}

    title = "산리오 최저가, 스푼펫·키링·봉제·파우치 30종 실측 (2026-12-31)"
    desc = (
        "2026-12-31 실측. 산리오 스푼펫·피규어 키링·봉제인형·가방고리·키캡·파우치·리틀미미 30종의 배송비 포함 최저가와 판매처, "
        "캐릭터별 중고 3사 매물 수·중앙값을 비교했습니다."
    )
    lead = (
        "산리오 스푼펫 4종은 배송비 포함 %s~%s(11번가, 각 %d곳)이고, 키링은 %s(가방고리 캐릭터 키링)부터 %s(겨울 망토 인형 키링), "
        "파우치 %s~%s, 봉제인형 %s~%s입니다. 중고 3사에서 가장 매물이 많은 캐릭터는 쿠로미 %d건(중앙값 %s)입니다."
        % (won(by["131960771"]["low_total"]), won(by["131960766"]["low_total"]), by["131960768"]["mall_count"],
           won(by["106105289"]["low_total"]), won(by["147962032"]["low_total"]),
           won(by["148057208"]["low_total"]), won(by["119974048"]["low_total"]),
           won(by["119931796"]["low_total"]), won(by["142191188"]["low_total"]),
           kuromi.get("n", 0), won(kuromi.get("median", 0)))
    )
    meta = "<span>근거: 신품 30종</span><span>·</span><span>중고 3사 '산리오' %d건</span>" % san_all.get("n", 0)

    g1 = [by[x] for x in ("131960768", "131960773", "131960771", "131960766", "142020742", "142020803", "108576180")]
    g2 = [by[x] for x in ("106105289", "132897684", "129701272", "147962032", "136223866", "128429483", "148057208", "149826339", "119974046", "119974048")]
    g3 = [by[x] for x in ("142191182", "142191188", "119931796", "115098747", "117397607", "101619064")]
    g4 = [by[x] for x in ("106648842", "106648846", "87493231", "131605947", "116210555", "123009911", "101723799")]

    gacha = hub.get("gacha") or []
    kuji = hub.get("kuji") or []

    def misc_table(rows):
        out = ""
        for x in rows:
            t = re.sub(r"^(\[[^\]]+\]\s*)+", "", x["title"])
            out += "<tr><td><b>%s</b></td><td><span class=\"price\">%s</span></td><td><b>%d곳</b></td></tr>" % (
                esc(t[:60]), won(x["now"]), x["offerCount"])
        return (
            '<div class="tblwrap"><table class="tbl"><thead><tr><th>실시간 검색 상품</th><th>검색가</th><th>판매처</th></tr></thead><tbody>'
            + out + "</tbody></table></div>"
        )

    it_kuro_spoon = by["131960768"]
    it_mel_spoon = by["131960771"]
    spoon_min = min(by[x]["low_price"] for x in ("131960768", "131960773", "131960771", "131960766"))
    spoon_max = max(by[x]["low_price"] for x in ("131960768", "131960773", "131960771", "131960766"))
    it_heart_ring = by["106105289"]
    it_acryl = by["132897684"]
    it_cape = by["147962032"]
    it_kuromi20 = by["142191188"]
    it_mel50_ring = by["142191182"]
    it_kuro_plush_cafe = by["101619064"]

    art = f"""
<p class="intro">2026-12-31 낮 실측 기준으로 산리오 굿즈 30종을 스푼펫·피규어 키링·키링·봉제·키캡·파우치·리틀미미로 나눠 정리했습니다. 가장 싼 상품은 산리오 가방고리 캐릭터 키링 <b>{won(low['low_total'])}</b>(11번가, {won(low['low_price'])}+배송비 {won(low['low_fee'])}, {low['mall_count']}곳)이고, 가장 비싼 상품은 한정판 쿠로미 20주년 봉제인형 <b>{won(high['low_total'])}</b>(롯데ON, {won(high['low_price'])}+배송비 {won(high['low_fee'])}, {high['mall_count']}곳)입니다.</p>
<p>스푼펫처럼 상품가가 7,000~8,000원대인 캐릭터 장난감도 배송비 3,500원을 더하면 11,000원대가 됩니다. 표의 최저가는 모두 상품가에 기본 배송비를 더한 금액입니다.</p>
<p class="onesum">실측 <b>30종</b> · 스푼펫 4종 <b>{won(by['131960771']['low_total'])}~{won(by['131960766']['low_total'])}</b> · 최저 키링 <b>{won(low['low_total'])}</b> · 최저 파우치 <b>{won(by['148057208']['low_total'])}</b> · 최고 봉제 <b>{won(high['low_total'])}</b> · 중고 쿠로미 <b>{kuromi.get('n', 0)}건 {won(kuromi.get('median', 0))}</b></p>

<h2>라인별 실측 최저가</h2>
<h3>스푼펫과 피규어 키링 <small>7종</small></h3>
{item_table(g1)}
<p>스푼펫 4종은 모두 11번가가 최저 총액이고 판매처가 10곳씩입니다. 2위와 차이는 10~320원으로 작아, 무료배송 쿠폰이 있는 곳을 고르면 순위가 바뀔 수 있습니다. 스푼펫은 상품가가 {won(spoon_min)}~{won(spoon_max)}이지만 배송비 {won(it_kuro_spoon['low_fee'])}을 더해야 합니다.</p>
<h3>키링·키캡·파우치 <small>10종</small></h3>
{item_table(g2)}
<p>키링은 아크릴·인형·가방고리·계산기 키링이 섞여 있고, 가장 싼 가방고리 캐릭터 키링 {won(it_heart_ring['low_total'])}({it_heart_ring['mall_count']}곳)과 가장 비싼 겨울 망토 인형 키링 {won(it_cape['low_total'])}({it_cape['mall_count']}곳)이 {won(it_cape['low_total']-it_heart_ring['low_total'])} 차이입니다. 키캡은 ROYCHE 산리오 레진 키캡 {won(by['136223866']['low_total'])}이 주식회사 로이체 공식 판매처에서 무료배송({by['136223866']['mall_count']}곳)이고, 사오파오 MOA 핑크 헬로키티는 {won(by['128429483']['low_total'])}에 판매처가 {by['128429483']['mall_count']}곳뿐입니다. 파우치는 3,010원짜리 숨바꼭질 치랏토 PVC 파우치에 배송비 3,000원이 붙어 {won(by['148057208']['low_total'])}이고, 헬로키티 투명 미니 파우치는 SK스토아 무료배송으로 {won(by['149826339']['low_total'])}입니다.</p>
<h3>봉제인형·가방고리 <small>6종</small></h3>
{item_table(g3)}
<p>한정판 라인이 일반 라인보다 높습니다. 한정판 쿠로미 20주년 봉제인형 {won(it_kuromi20['low_total'])}은 일반 쿠로미 가방고리 {won(it_kuro_plush_cafe['low_total'])}의 3.6배이고, 한정판 마이멜로디 50주년 봉제키링 {won(it_mel50_ring['low_total'])}은 일반 학사모 헬로키티 가방고리 인형 {won(by['117397607']['low_total'])}의 2.2배입니다.</p>
<h3>가방·리틀미미와 놀이 세트 <small>{len(g4)}종</small></h3>
{item_table(g4)}
<p>스푼펫 하우스 {won(by['131605947']['low_total'])}은 스푼펫 단품 4종을 모두 채우는 용도이고, 볼빨간 시리즈는 포차코 {won(by['123009911']['low_total'])}, 폼폼푸린 {won(by['101723799']['low_total'])}, 쿠로미 {won(by['116210555']['low_total'])} 순으로 가격이 갈립니다. 쿠로미 리틀미미 {won(by['106648842']['low_total'])}와 헬로키티 리틀미미 {won(by['106648846']['low_total'])}는 10곳 판매처가 붙어 있습니다.</p>

<h2>캐릭터별 중고 3사 매물과 중앙값</h2>
<p>12월 31일 당근마켓·중고나라·번개장터에서 캐릭터 이름으로 검색한 결과입니다. 매물 수가 많다고 중앙값이 낮은 것도 아니고, 헬로키티처럼 적어도 비싼 캐릭터도 있습니다.</p>
{used_q_table(uq, ["산리오", "쿠로미", "시나모롤", "헬로키티", "마이멜로디", "포차코", "산리오 인형", "쿠로미 인형", "시나모롤 인형", "산리오 가방고리"])}
<p>전체 '산리오' {san_all.get('n', 0)}건 중앙값은 {won(san_all.get('median', 0))}이고, 캐릭터별로는 쿠로미 {kuromi.get('n', 0)}건 {won(kuromi.get('median', 0))}, 시나모롤 {cinnamoroll.get('n', 0)}건 {won(cinnamoroll.get('median', 0))}, 마이멜로디 {melody.get('n', 0)}건 {won(melody.get('median', 0))}, 포차코 {pochacco.get('n', 0)}건 {won(pochacco.get('median', 0))}, 헬로키티 {kitty.get('n', 0)}건 {won(kitty.get('median', 0))}입니다. 헬로키티는 매물이 5캐릭터 중 가장 적지만 중고나라 중앙값이 {won(kitty['by']['joongna']['median'])}으로 번개장터 {won(kitty['by']['bunjang']['median'])}과 차이가 큽니다. '산리오 가방고리'는 {san_ring.get('n', 0)}건 중앙값 {won(san_ring.get('median', 0))}입니다.</p>

<h2>신품이 중고보다 싼 라인, 비싼 라인</h2>
<p>스푼펫 4종({won(by['131960771']['low_total'])}~{won(by['131960766']['low_total'])})은 '산리오 인형' 중고 중앙값 {won(san_plush.get('median', 0))}({san_plush.get('n', 0)}건)보다 {won(san_plush.get('median', 0)-by['131960766']['low_total'])}~{won(san_plush.get('median', 0)-by['131960771']['low_total'])} 쌉니다. '산리오 가방고리' 중고 {won(san_ring.get('median', 0))}({san_ring.get('n', 0)}건)과 비교하면 가방고리 캐릭터 키링 {won(it_heart_ring['low_total'])}은 {won(san_ring.get('median', 0)-it_heart_ring['low_total'])} 낮고, 카툰 아크릴 키링 {won(it_acryl['low_total'])}과 겨울 망토 인형 키링 {won(it_cape['low_total'])}은 각각 {won(it_acryl['low_total']-san_ring.get('median', 0))}, {won(it_cape['low_total']-san_ring.get('median', 0))} 높습니다.</p>
<p>봉제인형은 중고가 더 쌉니다. 한정판 쿠로미 20주년 봉제인형 {won(it_kuromi20['low_total'])}은 '쿠로미 인형' 중고 중앙값 {won(kuromi_plush.get('median', 0))}({kuromi_plush.get('n', 0)}건)보다 {won(it_kuromi20['low_total']-kuromi_plush.get('median', 0))} 비싸고, 한정판 마이멜로디 50주년 봉제키링 {won(it_mel50_ring['low_total'])}은 '마이멜로디' 중고 {won(melody.get('median', 0))}({melody.get('n', 0)}건)보다 {won(it_mel50_ring['low_total']-melody.get('median', 0))} 비쌉니다. 시나모롤 인형 중고는 {won(cinnamoroll_plush.get('median', 0))}({cinnamoroll_plush.get('n', 0)}건)입니다.</p>
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 스푼펫은 총액 11,000원대, 중고는 한정판만</div><p>스푼펫 4종은 어느 캐릭터든 신품 {won(by['131960771']['low_total'])}~{won(by['131960766']['low_total'])}이라 중고 인형 값보다 쌉니다. 일반 가방고리·파우치도 신품 5,000~12,000원대가 많아 중고를 찾을 이유가 적고, 한정판 50주년·20주년 봉제만 중고 시세를 봅니다.</p></div>

<h2>가품과 비공식 상품 주의</h2>
<ul class="chk">
<li><b>행택과 © 표기.</b> 산리오 정품은 행택에 © 표기와 라이선스 문구가 있습니다. 행택을 가린 사진만 있으면 정면 사진을 요청합니다.</li>
<li><b>얼굴 인쇄.</b> 눈동자 테두리와 볼 인쇄가 번지지 않았는지, 좌우가 맞는지 2배 확대 사진으로 봅니다.</li>
<li><b>박음질과 원단.</b> 솔기가 안쪽으로 들어가고 박음질 간격이 일정해야 합니다. 실밥이 겉으로 튀어나오면 의심합니다.</li>
<li><b>가격 신호.</b> 쿠로미 인형 중고 중앙값 {won(kuromi_plush.get('median', 0))}의 절반({won(kuromi_plush.get('median', 0)//2)} 미만), 산리오 인형 {won(san_plush.get('median', 0))}의 절반({won(san_plush.get('median', 0)//2)} 미만)이면 가품·파손을 먼저 의심합니다.</li>
<li><b>키캡·파우치의 비공식 상품.</b> '산리오' 이름만 붙은 키캡·파우치는 정품 라이선스가 아닌 경우가 있습니다. 판매처와 상품 페이지의 라이선스 표기를 확인합니다.</li>
</ul>
<p>가품 구별 항목은 <a href="/guide/chiikawa-sanrio-fake-check/">치이카와·산리오 가품 구별</a>에 사진 기준으로 정리했습니다.</p>

<h2>가챠·쿠지 라인은 왜 표에 없나</h2>
<p>실시간 검색에서 '산리오 가챠'·'산리오 쿠지' 상위는 대부분 [해외]·확정구매 상품이고 판매처가 0곳이었습니다. 상세 판매처 조회가 되지 않아 배송비 포함 최저가 표에 넣지 않았습니다.</p>
{misc_table(gacha[:6])}
{misc_table(kuji[:5])}
<p>가챠·쿠지는 1회 가격과 전체 라인업 수를 먼저 보고, 원하는 캐릭터가 한 라인에 하나뿐이면 기대값이 낮습니다. 국내 가챠 1회 가격·확률과 서울 취급 매장은 <a href="/guide/sanrio-gacha-keyring-price/">산리오 가챠·키링 가격 가이드</a>와 <a href="/spot/kuji-seoul/">서울 이치방쿠지 매장 61곳</a>, <a href="/cal/gacha/">가챠 발매 캘린더</a>에서 확인하세요.</p>

<div class="note"><div class="nt">가격 기준</div><p>2026-12-31 12:36~12:52 KST에 kidultdrop.com의 /api/search·/api/detail·/api/used로 확인한 값입니다. 배송비 포함 최저가는 상품가에 기본 배송비를 더한 총액이고 쿠폰·카드 할인은 반영하지 않았습니다. 중고는 당근마켓·중고나라·번개장터 응답 매물 전체의 중앙값이며, 가챠·쿠지 검색가는 해외 셀러 상품가로 배송비가 빠져 있습니다.</p></div>
{linkrow([("산리오 가챠·키링 가격 가이드", "/guide/sanrio-gacha-keyring-price/"), ("치이카와·산리오 가품 구별", "/guide/chiikawa-sanrio-fake-check/"), ("치이카와 최저가 18종", "/price/chiikawa/"), ("가챠·쿠지 발매 일정", "/cal/gacha/"), ("서울 이치방쿠지 매장", "/spot/kuji-seoul/"), ("산리오 실시간 검색", "/?q=%EC%82%B0%EB%A6%AC%EC%98%A4")])}
"""

    faqs = [
        ("산리오 스푼펫 최저가는 얼마인가요?",
         "스푼펫 4종 모두 11번가가 최저이고 배송비 3,500원을 더한 총액은 마이멜로디 %s, 쿠로미 %s, 헬로키티 %s, 시나모롤 %s입니다. 판매처는 각 %d곳입니다." % (
             won(by["131960771"]["low_total"]), won(by["131960768"]["low_total"]), won(by["131960773"]["low_total"]),
             won(by["131960766"]["low_total"]), by["131960768"]["mall_count"])),
        ("산리오 키링 최저가는 얼마인가요?",
         "산리오 가방고리 캐릭터 키링이 상품가 %s에 배송비 %s을 더한 %s(11번가, %d곳)으로 가장 쌉니다. 그다음은 산리오 카툰 아크릴 키링(시나모롤) %s, 산리오 빼꼼 계산기 키링(포차코) %s, 겨울 망토 인형 키링 %s 순입니다." % (
             won(it_heart_ring["low_price"]), won(it_heart_ring["low_fee"]), won(it_heart_ring["low_total"]), it_heart_ring["mall_count"],
             won(it_acryl["low_total"]), won(by["129701272"]["low_total"]), won(it_cape["low_total"]))),
        ("어떤 캐릭터가 중고 매물이 가장 많나요?",
         "'산리오' 전체 %d건 가운데 쿠로미가 %d건(중앙값 %s)으로 가장 많고 시나모롤 %d건(%s), 마이멜로디 %d건(%s), 포차코 %d건(%s), 헬로키티 %d건(%s) 순입니다. 헬로키티는 매물이 가장 적지만 중앙값은 %s로 가장 높습니다." % (
             san_all.get("n", 0), kuromi.get("n", 0), won(kuromi.get("median", 0)), cinnamoroll.get("n", 0), won(cinnamoroll.get("median", 0)),
             melody.get("n", 0), won(melody.get("median", 0)), pochacco.get("n", 0), won(pochacco.get("median", 0)),
             kitty.get("n", 0), won(kitty.get("median", 0)), won(kitty.get("median", 0)))),
        ("산리오 봉제인형은 신품이 싼가요, 중고가 싼가요?",
         "일반 가방고리는 신품이 8,000~12,000원대로 싸지만, 봉제인형은 중고가 더 쌉니다. '쿠로미 인형' 중고 중앙값 %s(%d건)이 한정판 쿠로미 20주년 봉제인형 %s보다 %s 낮습니다." % (
             won(kuromi_plush.get("median", 0)), kuromi_plush.get("n", 0), won(it_kuromi20["low_total"]),
             won(it_kuromi20["low_total"] - kuromi_plush.get("median", 0)))),
        ("산리오 가품·비공식 상품은 어떻게 거르나요?",
         "행택의 © 표기와 라이선스 문구, 얼굴 인쇄 선명도, 박음질과 원단, 포장 비닐의 로고를 보고 중고 중앙값의 절반 이하인지 확인합니다. 키캡·파우치는 판매처와 라이선스 표기를 따로 봐야 합니다."),
    ]
    path = "/price/sanrio/"
    crumb = [("홈", "/"), ("산리오 최저가", "/price/sanrio/")]
    ld_items = [{"name": it["name"], "code": it["sku"], "sku": it["sku"], "low_total": it["low_total"]} for it in items]
    out = build_page(path, title, desc, crumb, art, faqs, ld_items, meta)
    return out


# ───────────────────────────── sitemap ─────────────────────────────
def update_sitemap():
    sp = os.path.join(ROOT, "sitemap.xml")
    s = open(sp, encoding="utf-8").read()
    for u in PRICE_URLS:
        loc = SITE + u
        s = re.sub(r"  <url>\n    <loc>" + re.escape(loc) + r"</loc>\n.*?\n  </url>\n", "", s, flags=re.S)
    blocks = ""
    for u in PRICE_URLS:
        blocks += (
            "  <url>\n    <loc>%s%s</loc>\n    <lastmod>%s</lastmod>\n"
            "    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>\n"
            % (SITE, u, TODAY)
        )
    s = s.replace("</urlset>", blocks + "</urlset>")
    open(sp, "w", encoding="utf-8").write(s)


def main():
    data = json.load(open(DATA_FILE, encoding="utf-8"))
    outs = [
        make_lego(data["hubs"]["lego"]),
        make_ninjago(data["hubs"]["lego-ninjago"]),
        make_chiikawa(data["hubs"]["chiikawa"]),
        make_sanrio(data["hubs"]["sanrio"]),
    ]
    update_sitemap()
    print("\n".join(outs))


if __name__ == "__main__":
    main()
