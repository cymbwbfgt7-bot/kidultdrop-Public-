#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-31 베타: 실사진 가이드 6편 + 정적 요약 페이지 3종 생성."""
import json, re, os, html
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(ROOT)
TPL = open("guide/lego-old-brick-check/index.html", encoding="utf-8").read()
PREFIX = TPL[:TPL.index('<main class="wrap">') + len('<main class="wrap">')]
FOOT = TPL[TPL.index('<div class="foot">'):]
TODAY = "2026-12-31"
BASE = "https://kidultdrop.com"

def esc(s): return html.escape(str(s), quote=True)

def build_page(path, title, desc, crumb, body, jsonlds, image=None, image_size=None):
    full_title = title if title.endswith("| 키덜트드롭") else title + " | 키덜트드롭"
    p = PREFIX
    p = re.sub(r"<title>.*?</title>", "<title>" + esc(full_title) + "</title>", p, count=1)
    p = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + esc(desc) + '">', p, count=1)
    p = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="' + BASE + path + '">', p, count=1)
    p = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="' + esc(full_title) + '">', p, count=1)
    p = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="' + esc(desc) + '">', p, count=1)
    p = re.sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="' + BASE + path + '">', p, count=1)
    p = re.sub(r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="' + BASE + (image or "/img/og-default.png") + '">', p, count=1)
    if image_size:
        p = re.sub(r'<meta property="og:image:width" content="[^"]*">', '<meta property="og:image:width" content="%d">' % image_size[0], p, count=1)
        p = re.sub(r'<meta property="og:image:height" content="[^"]*">', '<meta property="og:image:height" content="%d">' % image_size[1], p, count=1)
    p = re.sub(r'<meta property="og:image:alt" content="[^"]*">', '<meta property="og:image:alt" content="' + esc(full_title) + '">', p, count=1)
    p = re.sub(r'<meta name="twitter:title" content="[^"]*">', '<meta name="twitter:title" content="' + esc(full_title) + '">', p, count=1)
    p = re.sub(r'<meta name="twitter:description" content="[^"]*">', '<meta name="twitter:description" content="' + esc(desc) + '">', p, count=1)
    p = re.sub(r'<meta name="twitter:image" content="[^"]*">', '<meta name="twitter:image" content="' + BASE + (image or "/img/og-default.png") + '">', p, count=1)
    blocks = list(re.finditer(r'<script type="application/ld\+json">.*?</script>', p, flags=re.S))
    for m, obj in reversed(list(zip(blocks, jsonlds))):
        p = p[:m.start()] + '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + '</script>' + p[m.end():]
    crumb_html = '<div class="crumb">'
    if crumb[0][0] != "홈":
        crumb_html += '<a href="/">홈</a><span class="sep">›</span>'
    for label, href in crumb[:-1]:
        crumb_html += '<a href="%s">%s</a><span class="sep">›</span>' % (href, esc(label))
    crumb_html += '<span>%s</span></div>' % esc(crumb[-1][0])
    out = os.path.join(ROOT, path.strip("/"), "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(p + "\n" + crumb_html + "\n" + body + "\n" + FOOT)
    return out

def article_ld(title, desc, path, image=None):
    d = {"@context":"https://schema.org","@type":"Article","headline":title,"description":desc,"url":BASE+path,
         "datePublished":TODAY,"dateModified":TODAY,"inLanguage":"ko-KR","author":{"@type":"Organization","name":"키덜트드롭","url":BASE+"/"},
         "publisher":{"@type":"Organization","name":"키덜트드롭","logo":{"@type":"ImageObject","url":BASE+"/assets/icon-512.png"}},
         "mainEntityOfPage":{"@type":"WebPage","@id":BASE+path},"lastReviewed":TODAY}
    if image: d["image"] = BASE + image
    return d

def crumb_ld(items):
    return {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":n,"item":BASE+u} for i,(n,u) in enumerate(items)]}

def faq_ld(path, name, faqs):
    return {"@context":"https://schema.org","@type":"FAQPage","@id":BASE+path+"#faq","url":BASE+path,"name":name+" 자주 묻는 질문","inLanguage":"ko-KR",
            "dateModified":TODAY,"lastReviewed":TODAY,"mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}

def fig(src, alt, cap, w, h):
    return '<figure class="fig"><img src="/img/guide/%s" alt="%s" width="%d" height="%d" loading="lazy" decoding="async"><figcaption>%s</figcaption></figure>' % (src, esc(alt), w, h, esc(cap))

def faq_html(faqs):
    return '<h2>자주 묻는 질문</h2><div class="faq">' + ''.join('<details><summary>%s</summary><p class="a">%s</p></details>' % (esc(q), esc(a)) for q,a in faqs) + '</div>'

# ── 실사진 가이드 6편 공통 메타 ──────────────────────────────────────────────
REAL_GUIDES = [
 ("lego-5002123-darth-revan-real-check", "레고 5002123 다스 레반 미개봉 38만 원, 박스 앞뒤로 정품 확인", "당근 안전결제 380,000원에 산 미개봉 5002123을 로고·품번·봉인선·유통기한 코드로 확인한 기록."),
 ("lego-ninjago-70621-70625-collection", "레고 닌자고 70621~70625 시간의 지배자 5종 일괄 25만 원", "2017년 시간의 지배자 5세트의 공식 명칭·피스·미니피규어와 중고 일괄 250,000원 매물의 확인 순서."),
 ("ichibankuji-masterlise-box-check", "이치방쿠지 MASTERLISE 두 박스 실물 비교 — 리카 24만·오바나이 17만", "呪術廻戦 0 라스트원 리카 覚醒ver.와 鬼滅の刃 柱稽古 B상 오바나이의 미개봉 박스 표기와 정품 확인법."),
 ("chiikawa-plush-real-photos", "치이카와 인형·마스코트 실물 3종 — 하치와레·우사기·모몽가", "미개봉 마스코트 3종, 29,800원 우사기 말 탈 인형, 치무탄과 하치와레 공주 드레스 실물을 비교했습니다."),
 ("lego-star-wars-75051-75087-collection", "레고 스타워즈 75051·75087 단종 2종 — 490피스·370피스", "2014~2015년 단종 세트 Jedi Scout Fighter와 Anakin's Custom Jedi Starfighter의 구성·미니피규어 정리."),
 ("pokemon-card-plush-collection", "포켓몬 후딘 ex 326/190 SSR 카드와 브케인 인형 보관 기록", "한글판 후딘 ex HP310 sv4a 326/190 SSR 실물 카드의 슬리브 상태와 브케인 봉제인형 보관법."),
]

def other_real_cards(slug):
    out = []
    for s,t,d in REAL_GUIDES:
        if s == slug: continue
        out.append('<a class="gcard" href="/guide/%s/"><div class="gt">%s</div><div class="gd">%s</div><div class="gm">실사진 가이드</div></a>' % (s, esc(t), esc(d)))
    return ''.join(out)

def guide_page(slug, title, desc, lead, meta_cat, read_min, art, faqs, image, image_size, related_links):
    if 'class="note"' not in art:
        art += '<div class="note"><b>확인 시점 안내</b><p>가격과 상태는 2026-12-31 확인 기준이며, 거래 전 판매 페이지에서 최신 상태를 다시 확인하세요.</p></div>'
    path = "/guide/%s/" % slug
    jsonlds = [
        article_ld(title, desc, path, image),
        crumb_ld([("홈","/"),("가이드","/guide/"),(title,path)]),
        faq_ld(path, title, faqs),
    ]
    related = ''.join('<a href="%s">%s</a>' % (u, esc(t)) for t,u in related_links)
    body = (
        '<h1>%s</h1><p class="lead">%s</p>'
        '<div class="meta"><span class="t">%s</span><span>업데이트 %s</span><span>·</span><span>읽는 시간 %d분</span><span>·</span><span>키덜트드롭 편집</span></div>'
        '<div class="art">%s<div class="linkrow">%s</div>%s<div class="review"><span>최종 검수일: <b>%s</b></span><span>·</span><span>가격 기준: 확인 시점 기준</span><span>·</span><span>실물 사진: %s</span><span>·</span><span>편집: 키덜트드롭</span></div></div>'
        '<div class="sec"><div class="sh"><h2>이어서 읽기</h2><span class="aside"><a href="/guide/">전체 56편</a></span></div><div class="gcards">%s</div></div>'
        '<div class="ctacard"><div><div class="t">가격은 확인 시점 기준입니다</div><div class="d">배송비 포함 총액과 중고 3사 시세를 바로 비교해 보세요.</div></div><a class="b" href="/">최저가 보기</a></div>'
    ) % (esc(title), esc(lead), esc(meta_cat), TODAY, read_min, art, related, faq_html(faqs), TODAY, esc(image.replace("/img/guide/","img/guide/")), other_real_cards(slug))
    return build_page(path, title, desc, [("홈","/"),("가이드","/guide/"),(title,"")], body, jsonlds, image, image_size)

# ── 가이드 8: 다스 레반 ─────────────────────────────────────────────────────
def make_revan():
    slug="lego-5002123-darth-revan-real-check"
    title="레고 5002123 다스 레반 미개봉 38만 원, 박스 앞뒤로 정품 확인"
    desc="당근 안전결제 380,000원에 산 미개봉 레고 5002123 다스 레반의 앞뒤 박스 사진으로 로고·품번·봉인선·로트 코드를 확인한 기록입니다."
    lead="미개봉 5002123 다스 레반을 380,000원에 샀습니다. 박스 앞뒤에서 로고·나이·품번·바코드·열봉인선을 차례로 확인했고, 크림 44~50만 원·BrickLink 해외 평균 약 48만 원과 비교했습니다."
    art = """
<p class="intro">결론부터 말하면 앞면의 <b>LEGO·STAR WARS·Ages 6+·Darth Revan™·7 pcs</b>, 뒷면의 <b>5002123·Item 6064110·바코드 6 73419 21456 8</b>이 한 세트로 맞습니다. 여기에 가운데 열봉인선과 모서리 재포장 흔적을 보면 개봉 후 다시 붙인 박스인지 가늠할 수 있습니다.</p>
<p>확인 시점은 2026-12-31이고 실제 거래는 당근 안전결제로 380,000원이었습니다. 이 글은 산 물건을 자랑하는 후기가 아니라, 같은 매물을 살 때 박스에서 무엇을 먼저 봐야 하는지 남기는 체크 기록입니다.</p>
<p class="onesum">실제 매입가 <b>380,000원</b> · 상태 <b>미개봉</b> · 결제 <b>당근 안전결제</b> · 비교 시세 <b>크림 44~50만 원대, BrickLink 해외 평균 약 48만 원</b>(배송·관세 별도, 2026-12-31 확인)</p>
<h2>앞면에서 먼저 본 다섯 가지</h2>
<ol>
<li><b>왼쪽 위 LEGO 로고와 STAR WARS 워드마크.</b> 두 로고의 가장자리가 번지지 않고 선명한지 봅니다. 인쇄가 흐리면 재인쇄·가품 가능성을 먼저 의심합니다.</li>
<li><b>Ages 6+와 Darth Revan™ 표기.</b> 다스 레반은 2014년 한정 배포 세트라 7피스라는 작은 구성이 앞면에 그대로 적혀 있습니다. 표기와 품번이 서로 다르면 다른 세트의 박스입니다.</li>
<li><b>오른쪽 아래 품번·로트 코드.</b> 품번은 5002123, 아래 양각 로트 코드는 <b>02S…</b>처럼 눌린 글씨입니다. 잉크가 아니라 박스지가 볼록하게 눌린 느낌이어야 합니다.</li>
<li><b>뜯는 선(깔끔한 절취 홈).</b> 공장 절취선이 매끈하고 한 번에 뜯기지 않았는지 봅니다. 홈 주변에 손톱 자국·이중 접힘이 있으면 개봉 후 재포장을 의심합니다.</li>
<li><b>한국어 경고문.</b> 뒷면 아래 <b>경고! 질식 위험. 작은 부품 포함.</b> 문장이 또렷한지 확인합니다.</li>
</ol>
""" + fig("revan-front.jpg", "레고 스타워즈 5002123 다스 레반 미개봉 박스 앞면", "미개봉 5002123 앞면. LEGO·STAR WARS·Ages 6+·Darth Revan™·7 pcs와 오른쪽 아래 양각 로트 코드가 보인다.", 1100, 825) + """
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 38만 원에 산 미개봉 박스</div><p>크림 44~50만 원대·BrickLink 해외 평균 약 48만 원과 비교하면 38만 원은 배송·관세를 따지지 않아도 낮은 편입니다. 다만 미개봉 프리미엄은 박스 모서리와 봉인선이 결정하므로, 사진에서 이 두 가지를 확인하지 않았다면 싸게 산 것이 아니라 상태를 산 것으로 봐야 합니다.</p></div>
<h2>뒷면 숫자와 바코드 맞추기</h2>
<div class="tblwrap"><table class="tbl"><thead><tr><th>위치</th><th>확인한 표기</th><th>뜻</th></tr></thead><tbody>
<tr><td>상단 품번</td><td>5002123 / Item: 6064110</td><td>세트 번호와 부품 구성 번호</td></tr>
<tr><td>바코드</td><td>6 73419 21456 8</td><td>2014년 배포판 박스 바코드</td></tr>
<tr><td>저작권</td><td>©2014 The LEGO Group, Lucasfilm</td><td>2014년 제작 표기</td></tr>
<tr><td>경고문</td><td>경고! 질식 위험. 작은 부품 포함.</td><td>한국 유통 박스 확인</td></tr>
<tr><td>비례 표시</td><td>1:1 actual size</td><td>미니피규어 실물 크기 안내</td></tr>
</tbody></table></div>
""" + fig("revan-back.jpg", "레고 스타워즈 5002123 다스 레반 미개봉 박스 뒷면", "뒷면의 5002123·Item 6064110·바코드와 한국어 경고문, 1:1 actual size 표기.", 1100, 825) + """
<p>뒷면에서 가장 중요한 건 <b>세트 번호와 바코드가 같은 박스인지</b>입니다. 5002123을 검색해 나온 다른 세트의 바코드가 붙어 있으면 재포장·오매칭입니다. 박스 하나만 보고 판단하지 말고 앞면 품번과 뒷면 품번을 같이 찍어 두세요.</p>
<h2>재포장·가품 의심 신호</h2>
<ul class="chk">
<li>가운데 <b>열봉인선이 두 줄</b>이거나 비스듬하게 다시 눌린 자국이 있다.</li>
<li>투명 테이프가 새로 붙은 흔적, 접착제 얼룩, 뜯은 뒤 덮은 절취선이 있다.</li>
<li>모서리가 심하게 눌렸거나 물에 젖은 자국이 있고, 로트 코드가 인쇄처럼 평평하다.</li>
<li>로고·한국어 경고문의 글자 획이 뭉개지거나 번져 있다.</li>
<li>박스 무게가 비정상적으로 가볍거나, 흔들 때 7피스가 한 덩어리처럼 쏠린다.</li>
<li>판매자가 “박스만”, “피규어 단품”이라고 하는데 세트 가격을 부른다.</li>
</ul>
<p>미개봉 박스는 손상 없이 받는 것이 가장 중요합니다. 받자마자 <b>개봉 영상 한 번에 찍기</b>로 택배 상자·봉인선·박스 모서리를 남겨 두면, 나중에 상태 문제가 생겼을 때 설명이 쉬워집니다.</p>
<h2>손에 들었을 때 확인할 것</h2>
<p>5002123은 7피스라 봉투 안에서 부품이 움직이는 소리가 작습니다. 봉투를 눌렀을 때 <b>헬멧·미니피규어 몸통·광선검·망토</b>가 서로 다른 두께로 잡히는지 느껴 보고, 봉투 표면의 공기 구멍과 열봉인 이음새를 확인하세요. 박스를 열기 전에는 봉투를 꺼내지 않는 것이 좋습니다.</p>
<h2>보관과 전시</h2>
<p>다스 레반은 2014년 세트라 박스 자체가 오래됩니다. 직사광선은 박스 색을 바래게 하고 습기는 종이를 휘게 하므로, 서랍이나 <b>아크릴 케이스·무산성 슬리브</b>에 넣어 보관하세요. 전시용으로 꺼낼 때도 손기름이 묻지 않게 장갑을 끼고, 봉투는 따로 봉인해 두는 편이 좋습니다.</p>
<p>시세 비교는 <a href="/guide/lego-old-brick-check/">단종 레고 중고 12가지</a>와 <a href="/guide/lego-genuine-vs-compatible/">정품·호환품 구별</a>을 같이 보세요. 다스 레반은 미니피규어 자체가 희귀해 박스가 없어도 값이 붙지만, 미개봉은 박스 상태가 가격의 절반을 좌우합니다.</p>
"""
    faqs=[
        ("미개봉 5002123을 38만 원에 산 게 싼 편인가요?","확인 시점 크림 44~50만 원대, BrickLink 해외 평균 약 48만 원과 비교하면 낮은 편입니다. 다만 해외 평균에는 배송비·관세가 빠져 있고 박스 상태에 따라 차이가 커서, 봉인선과 모서리가 깨끗한지까지 봐야 합니다."),
        ("박스가 아니라 봉투만 있으면 가품인가요?","아니요. 정품이라도 박스를 버린 경우가 많습니다. 다만 5002123은 미개봉 프리미엄이 커서 박스가 없는 세트는 같은 가격을 주면 안 되고, 미니피규어 발밑 각인과 7피스 구성을 따로 확인해야 합니다."),
        ("받은 뒤 재포장인지 가장 먼저 무엇을 보나요?","가운데 열봉인선과 절취선입니다. 공장 봉인은 한 줄로 반듯하고, 다시 붙인 박스는 두 줄이거나 비스듬한 자국·테이프 흔적이 남습니다. 로트 코드가 양각인지도 같이 봅니다."),
    ]
    return guide_page(slug,title,desc,lead,"중고·가품",8,art,faqs,"/img/guide/revan-front.jpg",(1100,825),[
        ("단종 레고 중고로 살 때 확인할 12가지","/guide/lego-old-brick-check/"),
        ("레고 정품과 호환품 구별 체크리스트","/guide/lego-genuine-vs-compatible/"),
        ("피규어·레고 변색 막는 보관법","/guide/figure-storage-yellowing/"),
        ("레고 스타워즈 입문·인기 세트 2027","/guide/lego-star-wars-2027/"),
    ])

# ── 가이드 9: 닌자고 70621~70625 ───────────────────────────────────────────
def make_ninjago():
    slug="lego-ninjago-70621-70625-collection"
    title="레고 닌자고 70621~70625 시간의 지배자 5종 일괄 25만 원"
    desc="2017년 레고 닌자고 시간의 지배자 70621~70625 다섯 세트의 공식 명칭·피스·미니피규어와 중고 일괄 250,000원 매물의 확인 순서를 정리했습니다."
    lead="2017년 닌자고 시즌7 ‘시간의 지배자(The Hands of Time)’ 5세트가 중고 일괄 250,000원(세트당 평균 5만 원)에 나왔습니다. 개봉·중고 박스 포함 조건이라 세트별 구성과 단종 미니피규어를 먼저 대조했습니다."
    art = """
<p class="intro">70621부터 70625까지 다섯 세트는 2017년에만 팔린 <b>시간의 지배자</b> 라인업입니다. 5세트를 합치면 1,385피스·16미니피규어이고, 중고 일괄 250,000원은 세트당 평균 5만 원꼴입니다.</p>
<p>다만 박스가 개봉·중고이고 세트마다 인기 미니피규어 편차가 큽니다. 아래 표에서 공식 명칭·피스·미니피규어 수를 맞춘 뒤, 박스와 피규어 상태를 확인하는 순서로 보세요.</p>
<p class="onesum">확인된 매물 조건 <b>중고 · 5세트 일괄 250,000원</b>(세트당 평균 <b>50,000원</b>) · 개봉/중고 박스 포함 · 2017년 단종 라인</p>
<h2>70621~70625 공식 구성표</h2>
<div class="tblwrap"><table class="tbl"><thead><tr><th>세트</th><th>공식명</th><th>피스·미니피규어</th><th>핵심 구성</th></tr></thead><tbody>
<tr><td>70621</td><td>The Vermillion Attack</td><td>83피스 · 3종</td><td>카이, 리벳, 슬랙조. 버밀리온 병사와 작은 공성 장치.</td></tr>
<tr><td>70622</td><td>Desert Lightning</td><td>201피스 · 3종</td><td>제이, 커맨더 블런크, 태닌. 사막용 차량.</td></tr>
<tr><td>70623</td><td>Destiny's Shadow</td><td>360피스 · 3종</td><td>콜(블랙 아머), 로이드, 버민. 그림자 비행선.</td></tr>
<tr><td>70624</td><td>Vermillion Invader</td><td>313피스 · 3종</td><td>잔, 커맨더 래그멍크, 슬랙조. 버밀리온 침공 차량.</td></tr>
<tr><td>70625</td><td>Samurai VXL</td><td>428피스 · 4종</td><td>니야(사무라이 X), 리벳, 장군 마키아 외. 사무라이 차량.</td></tr>
</tbody></table></div>
""" + fig("ninjago-70621-70625.jpg", "레고 닌자고 70621~70625 시간의 지배자 다섯 세트 박스", "2017년 닌자고 시간의 지배자 70621~70625 다섯 세트. 개봉·중고 박스 상태와 미니피규어 구성이 가격을 가른다.", 1200, 900) + """
<h2>중고 일괄 25만 원, 어디를 봐야 하나</h2>
<ol>
<li><b>세트별 피스 누락.</b> 5세트 합계 1,385피스입니다. 70622와 70624처럼 차량 세트는 작은 무기·바퀴·스티커가 빠지기 쉬워, 판매자가 피스 표를 주는지 물어보세요.</li>
<li><b>단종 미니피규어.</b> 70625의 <b>장군 마키아</b>와 70621·70625의 <b>리벳</b>은 이 라인에서만 나온 인물입니다. 피규어가 빠지면 세트 가격이 크게 떨어집니다.</li>
<li><b>박스 개봉·중고 흔적.</b> 개봉 박스는 테이프 재부착, 모서리 눌림, 스티커 자국을 봅니다. 박스가 눌렸다고 미개봉인지 아닌지 헷갈리지 말고, <b>봉인선 절취 여부</b>로 판단하세요.</li>
<li><b>변색과 스티커.</b> 2017년 세트는 흰색·회색 브릭 황변과 투명 파츠 스크래치를 사진으로 확인합니다.</li>
<li><b>설명서·여분 부품.</b> 설명서 5권이 모두 있는지, 여분 브릭을 따로 담아 줬는지 확인하면 조립 시간이 줄어듭니다.</li>
</ol>
<ul class="chk"><li>70621~70625 다섯 세트의 공식 명칭과 피스 수를 대조했다.</li><li>세트별 미니피규어가 모두 있는지 한 줄 사진으로 확인했다.</li><li>개봉 박스의 테이프·모서리·스티커 자국을 확인했다.</li><li>설명서와 여분 부품 포함 여부를 물었다.</li></ul>
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 세트당 5만 원의 기준</div><p>세트당 5만 원이면 각 세트를 따로 사는 것보다 비용을 아낄 수 있지만, 피규어가 빠진 세트가 하나 섞이면 이득이 사라집니다. 일괄 매물을 받을 때는 <b>세트별 피규어를 한 줄에 나열한 사진</b>을 먼저 요청하고, 박스 5개 중 봉인이 뜯긴 흔적이 있는지도 확인하세요.</p></div>
<h2>단종 뒤 미니피규어 값이 오르는 이유</h2>
<p>시간의 지배자 라인은 2017년 12월에 단종됐고, 이후 버밀리온 병사와 시간의 쌍둥이(아크로닉스·크럭스)가 재판된 적이 거의 없습니다. 그래서 박스가 온전한 세트보다 <b>미니피규어 단품</b> 거래가 더 활발하고, 장군 마키아·리벳처럼 세트 하나에만 들어간 인물은 값이 높게 형성됩니다.</p>
<p>박스 없는 중고라면 설명서·미니피규어·스티커 상태가 가격을 좌우합니다. 같은 시즌 세트를 따로 구할 때는 <a href="/guide/lego-old-brick-check/">단종 레고 중고 12가지</a>와 <a href="/guide/lego-genuine-vs-compatible/">정품·호환품 구별</a>을 먼저 읽어 두세요. 전시할 때는 햇빛을 피하고 <a href="/guide/figure-storage-yellowing/">변색 방지 보관법</a>을 따르는 것이 좋습니다.</p>
"""
    faqs=[
        ("70621~70625 다섯 세트를 25만 원에 사면 싼가요?","세트당 평균 5만 원이면 2017년 단종 세트의 중고 일괄로는 공격적인 가격입니다. 다만 박스가 개봉·중고이고 미니피규어 누락이 있을 수 있으므로, 5세트의 피규어가 모두 있는지 확인한 뒤 판단해야 합니다."),
        ("어떤 미니피규어가 빠지면 가치가 가장 떨어지나요?","70625의 장군 마키아와 70621·70625의 리벳, 70622의 커맨더 블런크가 핵심입니다. 세트에만 하나씩 들어간 인물이라 단품 구하기가 어렵고, 빠지면 세트 가격이 크게 내려갑니다."),
        ("개봉 박스는 어떻게 상태를 확인하나요?","테이프 자국·모서리 눌림·스티커 제거 자국을 봅니다. 개봉 여부는 절취선이 뜯겼는지로 판단하고, 박스가 눌린 것과 개봉한 것은 다른 문제로 봐야 합니다."),
    ]
    return guide_page(slug,title,desc,lead,"중고·가품",7,art,faqs,"/img/guide/ninjago-70621-70625.jpg",(1200,900),[
        ("단종 레고 중고로 살 때 확인할 12가지","/guide/lego-old-brick-check/"),
        ("레고 5002123 다스 레반 정품 확인","/guide/lego-5002123-darth-revan-real-check/"),
        ("피규어·레고 변색 막는 보관법","/guide/figure-storage-yellowing/"),
        ("레고 정품과 호환품 구별 체크리스트","/guide/lego-genuine-vs-compatible/"),
    ])

# ── 가이드 10: 이치방쿠지 MASTERLISE ───────────────────────────────────────
def make_kuji():
    slug="ichibankuji-masterlise-box-check"
    title="이치방쿠지 MASTERLISE 두 박스 실물 비교 — 리카 24만·오바나이 17만"
    desc="呪術廻戦 0 라스트원 리카 覚醒ver. 240,000원과 鬼滅の刃 柱稽古 B상 오바나이 170,000원 미개봉 박스의 표기·정품 확인법을 비교했습니다."
    lead="오리모토 리카 覚醒ver. 미개봉 240,000원, 이구로 오바나이 B상 미개봉 170,000원. 두 MASTERLISE 박스의 등급·크기·박스 표기와 재포장 확인 순서를 나란히 정리했습니다."
    art = """
<p class="intro">두 박스 모두 <b>MASTERLISE</b> 표기가 있는 반다이스피리츠 이치방쿠지 경품입니다. 왼쪽 리카는 呪術廻戦 0 -1224-의 <b>라스트원상(全1種)</b>, 오바나이는 鬼滅の刃 柱稽古의 <b>B상(全1種)</b>입니다.</p>
<p>확인된 가격은 리카 覚醒ver. 미개봉 <b>240,000원</b>, 오바나이 미개봉 <b>170,000원</b>입니다. 라스트원상은 마지막 한 장을 뽑아야 받는 상이라 유통량이 적고, 박스 상태가 가격에 크게 작용합니다.</p>
<p class="onesum">리카 <b>240,000원</b> · 오바나이 <b>170,000원</b> · 둘 다 <b>미개봉</b> · 약 26cm / 약 18cm · MASTERLISE</p>
<h2>두 박스 비교표</h2>
<div class="tblwrap"><table class="tbl"><thead><tr><th>항목</th><th>祈本里香 覚醒ver.</th><th>伊黒小芭内</th></tr></thead><tbody>
<tr><td>작품·시리즈</td><td>劇場版 呪術廻戦 0 -1224-</td><td>鬼滅の刃 ～柱稽古～</td></tr>
<tr><td>등급</td><td>ラストワン賞(LAST ONE)</td><td>B賞</td></tr>
<tr><td>피규어명</td><td>特級過呪怨霊 祈本里香 MASTERLISE 覚醒ver.</td><td>伊黒小芭内 MASTERLISE フィギュア</td></tr>
<tr><td>크기·수량</td><td>약 26cm · 全1種</td><td>약 18cm · 全1種</td></tr>
<tr><td>확인 가격</td><td>미개봉 240,000원</td><td>미개봉 170,000원</td></tr>
</tbody></table></div>
""" + fig("ichibankuji-ritya.jpg", "이치방쿠지 극장판 주술회전 0 라스트원상 오리모토 리카 MASTERLISE 覚醒ver. 미개봉 박스", "呪術廻戦 0 -1224- 라스트원상 祈本里香 MASTERLISE 覚醒ver. 약 26cm, 全1種.", 1000, 1333) + fig("ichibankuji-obanai.jpg", "이치방쿠지 귀멸의 칼날 주질차 B상 이구로 오바나이 MASTERLISE 미개봉 박스", "鬼滅の刃 ～柱稽古～ B상 伊黒小芭内 MASTERLISE. 약 18cm, 全1種.", 1000, 1333) + """
<h2>박스에서 확인하는 정품 표기</h2>
<ul class="chk">
<li><b>로고와 시리즈명.</b> 박스 앞면의 <b>一番くじ</b>, <b>MASTERLISE</b>, 작품 로고가 선명하게 인쇄됐는지 봅니다. 리카 박스는 붉은 말풍선 형태의 <b>BANDAI NAMCO</b>, 오바나이 박스는 파란 <b>BANDAI</b> 로고가 보입니다.</li>
<li><b>제조·저작권 표기.</b> 옆면·뒷면의 <b>BANDAI SPIRITS MADE IN CHINA</b>, 작품 저작권(©芥見下々／集英社, ©吾峠呼世晴／集英社 등)이 또렷한지 확인합니다.</li>
<li><b>정품 스티커.</b> 국내 정식 유통이면 반다이코리아 정품 스티커가 붙을 수 있지만, 일본판은 스티커가 없는 경우도 있습니다. 스티커 유무만으로 가품을 단정하지 말고 인쇄·박스 재질을 같이 봅니다.</li>
<li><b>박스 모서리와 봉인.</b> 미개봉이라도 모서리 찌그러짐·물자국·이중 테이프가 있으면 값이 깎입니다. 라스트원상 박스는 특히 모서리 상태가 민감합니다.</li>
<li><b>라스트원상 구분.</b> 리카 覚醒ver.는 일반 C상 祈本里香와 얼굴·포즈가 다릅니다. 박스에 <b>ラストワン賞</b>과 <b>覚醒ver.</b>가 동시에 적혀 있는지 확인하세요.</li>
</ul>
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 라스트원상은 재판이 어렵다</div><p>라스트원상은 매장 쿠지가 마지막 한 장을 남겼을 때 나오는 상이라, 같은 상품이 다시 풀려도 물량이 적습니다. 중고 시세를 볼 때는 일반상 가격과 섞지 말고 <b>ラストワン賞 覚醒ver.</b> 표기가 있는 매물만 비교하세요.</p></div>
<h2>사기 전·받은 뒤 확인 순서</h2>
<ol>
<li>판매 사진에서 박스 정면의 로고·등급·품명을 확대해 읽습니다.</li>
<li>봉인 테이프가 한 겹인지, 뜯었다 다시 붙인 흔적이 있는지 봅니다.</li>
<li>박스 모서리 8곳과 낙서·물자국을 확인합니다.</li>
<li>받으면 개봉 영상 전에 박스 6면을 한 바퀴 찍어 둡니다.</li>
<li>전시할 때는 직사광선을 피하고 아크릴 케이스에 넣습니다. MASTERLISE는 크기가 커서 일반 장식장 한 칸을 거의 채웁니다.</li>
</ol>
<p>이치방쿠지 매장과 1회 가격은 <a href="/theme/kuji/">전국 이치방쿠지 매장 106곳</a>과 <a href="/guide/ichiban-kuji-2027/">2027 라인업 정리</a>에서 이어서 볼 수 있습니다. 피규어 보관은 <a href="/guide/figure-storage-yellowing/">변색 방지 보관법</a>을 참고하세요.</p>
"""
    faqs=[
        ("리카 覚醒ver. 24만 원은 적정한가요?","라스트원상은 일반상보다 물량이 적어 시세가 높습니다. 확인 시점 국내외 중고 호가가 20만 원대 중반에서 30만 원대까지 나뉘므로, 24만 원은 박스 모서리와 미개봉 봉인이 깨끗할 때 검토할 만한 수준으로 봅니다."),
        ("일본판과 한국판은 어떻게 구분하나요?","박스의 유통 스티커와 한국어 표기 유무가 다릅니다. 일본판은 반다이코리아 정품 스티커가 없을 수 있으니, 스티커보다 제조사 로고·저작권 표기·인쇄 품질을 먼저 봐야 합니다."),
        ("미개봉 박스와 개봉 박스 가격 차이는 얼마나 되나요?","상품과 인기에 따라 다르지만 같은 피규어라도 미개봉이 개봉보다 높게 거래됩니다. 개봉 박스는 내부 파손·파츠 누락 확인이 필요해 상대적으로 가격을 낮춰야 합니다."),
    ]
    return guide_page(slug,title,desc,lead,"중고·가품",7,art,faqs,"/img/guide/ichibankuji-ritya.jpg",(1000,1333),[
        ("전국 이치방쿠지 매장 106곳","/theme/kuji/"),
        ("이치방쿠지 2027 라인업·1회 가격","/guide/ichiban-kuji-2027/"),
        ("가챠·이치방쿠지 뽑기 계산","/guide/gacha-kuji-odds/"),
        ("피규어·레고 변색 막는 보관법","/guide/figure-storage-yellowing/"),
    ])

# ── 가이드 11: 치이카와 인형·마스코트 ─────────────────────────────────────
def make_chiikawa():
    slug="chiikawa-plush-real-photos"
    title="치이카와 인형·마스코트 실물 3종 — 하치와레·우사기·몽몽가"
    desc="미개봉 마스코트 3종, 29,800원 우사기 말 탈 인형, 치무탄과 하치와레 공주 드레스까지. 치이카와 봉제 인형 실물 사진으로 확인한 포인트입니다."
    lead="하치와레·우사기·모몽가 미개봉 마스코트 3종, 29,800원 가격표가 붙은 우사기 말 탈 인형, 치무탄 토끼와 하치와레 공주 드레스를 실물로 비교했습니다."
    art = """
<p class="intro">사진은 세 묶음입니다. 미개봉 마스코트 3종, <b>29,800원</b> 가격표가 달린 우사기 말 탈 인형, 그리고 치무탄(Chimutan) 토끼 인형과 하치와레 공주 드레스입니다.</p>
<p>봉제 인형은 정면 얼굴보다 <b>행택·각인·박음질·원단 촉감</b>이 정품과 가품을 가릅니다. 아래 사진에서 가격표와 얼굴 비율을 먼저 보고, 중고로 살 때는 봉제 눌림과 털 빠짐을 확인하세요.</p>
<p class="onesum">우사기 말 탈 인형 <b>29,800원</b>(가격표 확인) · 마스코트 3종 <b>미개봉</b> · 치무탄은 토끼 인형, 하치와레는 공주 드레스</p>
<h2>1. 미개봉 마스코트 3종</h2>
""" + fig("chiikawa-mascots.jpg", "하치와레 우사기 몽몽가 치이카와 미개봉 마스코트 인형 3종", "하치와레·우사기·몽몽가(모몽가) 미개봉 마스코트 3종. 봉투 상태와 행택 위치를 확인한다.", 1000, 1333) + """
<p>개별 비닐 포장에 들어 있는 마스코트는 <b>봉투 구멍·봉인선</b>이 깨끗한지 먼저 봅니다. 안쪽 인형 얼굴이 봉투에 눌려 있으면 정면 사진만으로는 얼굴 좌우 균형을 판단하기 어렵습니다. 가능하면 봉투를 살짝 눌러 얼굴이 정면을 보게 한 뒤 사진을 요청하세요.</p>
<h2>2. 우사기 말 탈 인형 — 29,800원</h2>
""" + fig("chiikawa-usagi-horse.jpg", "29,800원 가격표가 달린 치이카와 우사기 말 탈 인형", "가격표 29,800원이 달린 우사기 말 탈 인형. 행택의 가격과 바코드를 함께 확인한다.", 1000, 1333) + """
<p>가격표에 <b>29,800원</b>이 찍혀 있는 우사기 말 탈 인형입니다. 정품 행택이라면 가격 외에 상품명·바코드·브랜드 로고가 함께 인쇄돼 있습니다. 행택이 뜯겨 있으면 정가를 확인할 수 없으므로 중고 거래에서는 <b>행택이 붙은 사진</b>이 가격 근거가 됩니다.</p>
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 가격표는 상태 증거</div><p>29,800원 행택이 그대로 붙어 있으면 새 옷·새 인형에 가깝게 볼 수 있지만, 개봉 후 보관 상태에 따라 값은 달라집니다. 같은 우사기라도 행택 유무로 중고 호가가 갈리니, 살 때는 가격표가 붙은 앞면과 봉제 꼬리 부분을 같이 받아 두세요.</p></div>
<h2>3. 치무탄과 하치와레 공주 드레스</h2>
""" + fig("chiikawa-chimutan.jpg", "치무탄 Chimutan 토끼 인형과 하치와레 공주 드레스 실물", "치무탄(Chimutan) 토끼 인형과 하치와레 공주 드레스 실물 투샷. 얼굴 자수와 드레스 봉제를 확인한다.", 1000, 1333) + """
<p>치무탄은 하치와레·우사기와 다른 <b>토끼 캐릭터</b>라 이름을 헷갈리면 검색에서 다른 상품이 나옵니다. 사진 속 치무탄은 긴 귀와 토끼 눈이 특징이고, 하치와레 공주 드레스는 리본·프릴·자수 위치가 정품 판단 포인트입니다.</p>
<div class="tblwrap"><table class="tbl"><thead><tr><th>품목</th><th>확인된 상태</th><th>확인 포인트</th></tr></thead><tbody><tr><td>하치와레·우사기·몽몽가 마스코트</td><td>미개봉 3종</td><td>개별 비닐 봉투·얼굴 정면</td></tr><tr><td>우사기 말 탈 인형</td><td>가격표 29,800원</td><td>행택·바코드·봉제 마감</td></tr><tr><td>치무탄 토끼·하치와레 공주 드레스</td><td>실물 투샷</td><td>자수 대칭·드레스 봉제</td></tr></tbody></table></div>
<ul class="chk">
<li>행택의 캐릭터명·가격(29,800원)·바코드가 상품과 맞는다.</li>
<li>얼굴 자수 눈·입이 좌우 대칭이고 실밥이 튀지 않는다.</li>
<li>봉제선이 촘촘하고, 드레스 안쪽까지 마감돼 있다.</li>
<li>중고라면 털 빠짐·냄새·화장품 자국·세탁 흔적을 확인한다.</li>
<li>정품 여부가 애매하면 <a href="/guide/chiikawa-sanrio-fake-check/">치이카와·산리오 가품 구별</a>의 여섯 신호를 대조한다.</li>
</ul>
<p>치이카와 굿즈 최저가는 <a href="/guide/chiikawa-goods-price-2027/">치이카와 굿즈·인형 가격 정리</a>에서, 홍대 오프라인 매장은 <a href="/spot/hongdae/">홍대 가챠샵 지도 91곳</a>에서 이어서 볼 수 있습니다. 인형 보관은 직사광선과 습기를 피하고, 드레스는 따로 눕혀 보관하세요.</p>
"""
    faqs=[
        ("우사기 말 탈 인형 29,800원은 정가인가요?","사진 속 행택에 29,800원이 찍혀 있습니다. 정가·중고 시세는 시점에 따라 다를 수 있으니 행택의 바코드와 상품명을 함께 확인하는 것이 정확합니다."),
        ("미개봉 마스코트는 얼굴을 어떻게 확인하나요?","비닐 봉투 너머로 정면 사진을 찍고, 봉투를 살짝 눌러 얼굴이 정면을 보게 한 뒤 좌우 균형을 봅니다. 봉투를 뜯지 않으면 환불·재판매에 유리합니다."),
        ("치무탄은 치이카와 시리즈인가요?","치무탄은 치이카와에 나오는 토끼 캐릭터입니다. 이름이 비슷한 다른 토끼 인형과 섞이지 않도록 행택의 캐릭터명과 상품명을 확인하세요."),
    ]
    return guide_page(slug,title,desc,lead,"중고·가품",6,art,faqs,"/img/guide/chiikawa-mascots.jpg",(1000,1333),[
        ("치이카와·산리오·라부부 가품 구별","/guide/chiikawa-sanrio-fake-check/"),
        ("치이카와 굿즈·인형 최저가 2027","/guide/chiikawa-goods-price-2027/"),
        ("치이카와 장식장 자랑","/zone/chiikawa/"),
        ("홍대·연남·합정 가챠샵 지도","/spot/hongdae/"),
    ])

# ── 가이드 12: 레고 75051·75087 ────────────────────────────────────────────
def make_sw():
    slug="lego-star-wars-75051-75087-collection"
    title="레고 스타워즈 75051·75087 단종 2종 — 490피스·370피스"
    desc="2014년 75051 Jedi Scout Fighter와 2015년 75087 Anakin's Custom Jedi Starfighter. 단종 세트 2종의 피스·미니피규어·박스 확인법을 정리했습니다."
    lead="2014년 75051 Jedi Scout Fighter(490피스)와 2015년 75087 Anakin's Custom Jedi Starfighter(370피스). 단종 스타워즈 세트 두 종을 박스·미니피규어 기준으로 정리했습니다."
    art = """
<p class="intro">두 세트 모두 이미 단종된 레고 스타워즈입니다. <b>75051</b>은 2014년 <b>490피스·미니피규어 4종</b>, <b>75087</b>은 2015년 <b>370피스·미니피규어 3종</b>입니다.</p>
<p>매입 가격은 따로 확인되지 않아 이 글에는 가격을 적지 않습니다. 대신 공식 구성과 단종 미니피규어, 박스·스티커 상태를 확인하는 순서를 남깁니다.</p>
<p class="onesum">75051 <b>2014 · 490피스 · 4종</b> · 75087 <b>2015 · 370피스 · 3종</b> · 둘 다 단종</p>
""" + fig("sw-75051-75087.jpg", "레고 스타워즈 75051 Jedi Scout Fighter와 75087 Anakin's Custom Jedi Starfighter 박스", "75051 Jedi Scout Fighter와 75087 Anakin's Custom Jedi Starfighter. 단종 세트는 박스와 미니피규어 상태가 값을 가른다.", 1200, 900) + """
<h2>공식 구성 비교</h2>
<div class="tblwrap"><table class="tbl"><thead><tr><th>세트</th><th>공식명</th><th>연도·피스</th><th>미니피규어</th></tr></thead><tbody>
<tr><td>75051</td><td>Jedi Scout Fighter</td><td>2014 · 490피스</td><td>Jek-14, Ithorian Jedi Master, RA-7 Protocol Droid, Astromech Droid</td></tr>
<tr><td>75087</td><td>Anakin's Custom Jedi Starfighter</td><td>2015 · 370피스</td><td>Anakin Skywalker, R4-P22, Asajj Ventress(white outfit)</td></tr>
</tbody></table></div>
<h2>75051에서 볼 것</h2>
<ul>
<li><b>제다이 스카우트 파이터의 개폐 구조.</b> 뒤 해치와 양쪽으로 열리는 콕핏, 탈착식 탈출 포드가 원래 구성입니다. 빠진 부품이 없는지 확인합니다.</li>
<li><b>Jek-14와 이토리안 제다이 마스터.</b> 두 미니피규어는 이 세트에서만 나온 조합이라 단품 구하기가 어렵습니다.</li>
<li><b>드로이드 2종.</b> RA-7 프로토콜 드로이드와 아스트로메크 드로이드가 둘 다 있는지 봅니다.</li>
<li><b>스프링 슈터.</b> 2014년 세트라 슈터 탄·스프링이 빠지거나 교체된 경우가 있습니다.</li>
</ul>
<h2>75087에서 볼 것</h2>
<ul>
<li><b>아나킨 스카이워커.</b> 패다완 버전 미니피규어와 헤어·얼굴 표정이 맞는지 확인합니다.</li>
<li><b>아사지 벤트리스(화이트 의상).</b> 이 세트만의 화이트 버전이라 단품 시세가 높습니다.</li>
<li><b>R4-P22.</b> 아스트로메크 드로이드의 색상 배열이 사진과 맞는지 봅니다.</li>
<li><b>스타파이터 날개·투명 파츠.</b> 투명 캐노피 스크래치와 날개 접힘을 확인합니다.</li>
</ul>
<ul class="chk"><li>75051은 Jek-14·이토리안 제다이·드로이드 2종이 모두 있는지 봤다.</li><li>75087은 아나킨·아사지 벤트리스·R4-P22 구성과 수량이 3종인지 확인했다.</li><li>두 세트의 스프링 슈터·투명 파츠·스티커 상태를 확인했다.</li><li>미니피규어 발밑 LEGO 각인 사진을 요청했다.</li><li>박스·설명서 유무와 모서리·테이프 흔적을 봤다.</li></ul>
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 단종 스타워즈는 미니피규어부터</div><p>박스가 없어도 세트는 조립할 수 있지만, 미니피규어가 호환품이면 값은 완전히 달라집니다. 살 때는 <b>미니피규어 발밑 각인 사진</b>과 <b>세트 번호가 적힌 설명서</b>를 먼저 요청하세요. 박스는 모서리·테이프·스티커 자국을 봅니다.</p></div>
<p>단종 레고 공통 기준은 <a href="/guide/lego-old-brick-check/">단종 레고 중고 12가지</a>, 미니피규어 진위는 <a href="/guide/lego-genuine-vs-compatible/">정품·호환품 구별</a>에서 더 자세히 다룹니다. 스타워즈 입문 세트는 <a href="/guide/lego-star-wars-2027/">2027 스타워즈 가이드</a>를 보세요.</p>
"""
    faqs=[
        ("75051과 75087 중 먼저 살 세트는 어느 쪽인가요?","미니피규어를 중요하게 보면 75051의 Jek-14·이토리안 제다이 마스터 조합이 희귀하고, 75087은 아사지 벤트리스 화이트 의상이 핵심입니다. 두 세트 모두 단종이라 박스·미니피규어 상태가 좋은 쪽을 먼저 고르세요."),
        ("단종 세트 가격은 얼마인가요?","이 글에는 확인된 매입 가격이 없어 가격을 적지 않았습니다. 중고 시세는 시점·박스·미니피규어 유무에 따라 크게 달라지므로 거래 전 최신 매물과 중고 3사 시세를 함께 확인하세요."),
        ("미니피규어가 호환품이면 어떻게 구분하나요?","미니피규어 발밑·다리·목의 LEGO 각인과 얼굴·헬멧 인쇄를 확대해 봅니다. 각인이 없거나 뭉개졌으면 호환품으로 의심하고, 정품 시세와 비교하지 마세요."),
    ]
    return guide_page(slug,title,desc,lead,"중고·가품",7,art,faqs,"/img/guide/sw-75051-75087.jpg",(1200,900),[
        ("단종 레고 중고로 살 때 확인할 12가지","/guide/lego-old-brick-check/"),
        ("레고 5002123 다스 레반 정품 확인","/guide/lego-5002123-darth-revan-real-check/"),
        ("레고 스타워즈 입문·인기 세트 2027","/guide/lego-star-wars-2027/"),
        ("레고 정품과 호환품 구별 체크리스트","/guide/lego-genuine-vs-compatible/"),
    ])

# ── 가이드 13: 포켓몬 카드·인형 ─────────────────────────────────────────────
def make_pokemon():
    slug="pokemon-card-plush-collection"
    title="포켓몬 후딘 ex 326/190 SSR 카드와 브케인 인형 보관 기록"
    desc="한글판 포켓몬 카드 후딘 ex HP310 sv4a 326/190 SSR의 슬리브 상태와 브케인 봉제인형 보관법. 카드와 인형을 함께 오래 두는 방법을 정리했습니다."
    lead="한글판 후딘 ex 카드(HP 310, sv4a 326/190 SSR)를 슬리브에 넣어 보관하고, 브케인 봉제인형과 함께 컬렉션으로 두는 기준을 정리했습니다."
    art = """
<p class="intro">사진 속 카드는 <b>후딘 ex, HP 310, sv4a 326/190, SSR</b> 표기가 있는 한글판 포켓몬 카드입니다. 브케인은 봉제인형으로 함께 두고 있습니다.</p>
<p>카드와 인형은 같은 공간에 두면 편하지만 습기·먼지·햇빛에는 서로 다른 주의가 필요합니다. 카드는 슬리브·탑로더, 인형은 직사광선과 습기를 피하는 것이 기본입니다.</p>
<p class="onesum">카드 <b>후딘 ex · HP 310 · sv4a 326/190 · SSR</b> · 슬리브 보관 · 인형 <b>브케인 봉제</b></p>
<div class="tblwrap"><table class="tbl"><thead><tr><th>구분</th><th>표기·상태</th><th>보관</th></tr></thead><tbody><tr><td>카드</td><td>한글판 후딘 ex · HP 310 · sv4a 326/190 · SSR</td><td>슬리브 + 탑로더</td></tr><tr><td>인형</td><td>브케인 봉제인형</td><td>통기 가방·직사광선 회피</td></tr></tbody></table></div>
""" + fig("pokemon-houdin.jpg", "한글판 포켓몬 카드 후딘 ex HP310 sv4a 326/190 SSR 슬리브 보관 실물", "후딘 ex, HP 310, sv4a 326/190 SSR. 슬리브에 넣은 상태에서 표면·가장자리·센터링을 본다.", 1000, 1333) + fig("pokemon-cyndaquil.jpg", "포켓몬 브케인 봉제인형 실물", "브케인 봉제인형. 얼굴 자수와 등불 색상, 봉제 마감을 확인한다.", 1000, 1333) + """
<h2>후딘 ex 카드 상태 확인</h2>
<ul class="chk">
<li><b>표면.</b> 형광등을 비스듬히 비춰 긁힘·눌림·지문을 봅니다. 슬리브에 넣기 전부터 있던 흠인지 구분하려면 슬리브를 벗기지 말고 사진을 찍어 두세요.</li>
<li><b>가장자리.</b> 네 모서리와 흰 테두리의 까짐·구부러짐을 확인합니다.</li>
<li><b>센터링.</b> 앞뒤 테두리 여백이 균형을 이루는지 봅니다. 등급 제출을 생각한다면 특히 중요합니다.</li>
<li><b>정품 구분.</b> 한글판 카드의 인쇄면·모서리·로고 선명도를 확인합니다. 지나치게 번지거나 색이 탁하면 의심합니다.</li>
<li><b>슬리브 상태.</b> 슬리브에 먼지·접힘이 있으면 카드 대신 슬리브를 먼저 갈아 끼웁니다.</li>
</ul>
<h2>카드 보관: 슬리브 다음 한 겹</h2>
<ol>
<li>먼저 <b>펜슬 슬리브(투명 내부 슬리브)</b>에 넣고, 그 위에 일반 슬리브를 한 장 더 끼웁니다.</li>
<li>소중한 카드는 <b>탑로더</b>에 넣어 휘어짐을 막습니다. 탑로더는 3인치×4인치 규격을 쓰고, 너무 꽉 끼우면 모서리가 눌릴 수 있습니다.</li>
<li>직사광선을 피해 서랍·바인더에 눕혀 보관합니다. 습기 많은 곳은 제습제를 함께 둡니다.</li>
<li>등급 제출 전에는 슬리브를 벗기지 말고, 상태 사진을 앞뒤로 남겨 두세요.</li>
</ol>
<p>슬리브·탑로더 규격은 <a href="/guide/card-sleeve-toploader/">카드 슬리브·탑로더 고르는 법</a>, 포켓몬 카드 시세는 <a href="/used/pokemon-card/">포켓몬 카드 중고 시세</a>에서 이어서 볼 수 있습니다. 카드팩 박스 상태는 <a href="/guide/pokemon-card-box-check/">포켓몬카드 박스 가품 구별</a>을 참고하세요.</p>
<h2>브케인 인형 보관</h2>
<p>봉제인형은 먼지가 쌓이면 얼굴 자수 사이에 끼어 잘 안 빠집니다. 부드러운 먼지털이로 표면만 털고, 비닐 포장은 환기가 되지 않아 습기가 찰 수 있으니 <b>통기되는 패브릭 가방</b>에 넣는 편이 낫습니다. 진열할 때는 햇빛이 직접 닿지 않는 자리에 두세요.</p>
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 카드와 인형은 따로</div><p>카드는 슬리브·탑로더에 넣어 서랍으로, 인형은 통기되는 가방이나 먼지가 적은 선반으로 나눠 두면 관리가 쉽습니다. 카드 사진은 슬리브를 갈기 전에 남겨 두세요.</p></div>
"""
    faqs=[
        ("후딘 ex 326/190 카드는 어떤 카드인가요?","사진 속 카드는 한글판 후딘 ex로 HP 310, sv4a 326/190, SSR 표기가 있습니다. 같은 카드라도 상태와 슬리브 보관에 따라 시세가 달라집니다."),
        ("카드를 슬리브에 넣은 채로 등급 보내도 되나요?","대부분의 등급사는 별도 슬리브 제거를 요구합니다. 제출 전에는 슬리브를 벗기지 말고 앞뒤 상태 사진을 남긴 뒤, 제출 직전에 안전하게 꺼내세요."),
        ("인형과 카드를 같은 진열장에 둬도 되나요?","가능하지만 카드는 습기와 직사광선을 피해야 하고, 인형은 먼지가 생기기 쉽습니다. 카드는 서랍·바인더에, 인형은 통기되는 가방이나 먼지가 적은 선반에 두는 것이 좋습니다."),
    ]
    return guide_page(slug,title,desc,lead,"보관",6,art,faqs,"/img/guide/pokemon-houdin.jpg",(1000,1333),[
        ("카드 슬리브·탑로더 규격 고르는 법","/guide/card-sleeve-toploader/"),
        ("포켓몬 카드 중고 시세","/used/pokemon-card/"),
        ("포켓몬카드 확장팩 박스 가품 구별","/guide/pokemon-card-box-check/"),
        ("포토카드 앨범·보관 고르기","/guide/photocard-album-storage/"),
    ])

# ── 요약 페이지 3종 ────────────────────────────────────────────────────────
def summary_page(path, title, desc, crumb, body, faqs):
    jsonlds=[article_ld(title,desc,path), crumb_ld([(n,u) for n,u in crumb if u]+[(title,path)]), faq_ld(path,title,faqs)]
    body = body + faq_html(faqs) + '<div class="review"><span>최종 검수일: <b>%s</b></span><span>·</span><span>데이터: 키덜트드롭 자체 정리</span><span>·</span><span>편집: 키덜트드롭</span></div>' % TODAY
    return build_page(path, title, desc, [(n,u) for n,u in crumb]+[(title,"")], body, jsonlds)

def make_late_night():
    stores = json.load(open("data/stores.json",encoding="utf-8"))["stores"]
    def end_min(h):
        if not h: return None
        h=str(h)
        if re.search(r"24\s*시간|24시",h): return 1440
        ends=[]
        for m in re.finditer(r"(\d{1,2}):(\d{2})\s*[~\-–]\s*(\d{1,2}):(\d{2})",h):
            sh,sm,eh,em=int(m.group(1)),int(m.group(2)),int(m.group(3)),int(m.group(4)); e=eh*60+em; st=sh*60+sm
            if e==0: e=1440
            if e<st: e+=1440
            ends.append(e)
        return max(ends) if ends else None
    rows=[]
    for s in stores:
        if s.get("status") in ("closed","temp_closed"): continue
        em=end_min(s.get("hours"))
        if em and em>22*60:
            rows.append((s,em))
    rows.sort(key=lambda x:(x[0].get("region",""), x[0].get("zone",""), x[0].get("name","")))
    byreg=defaultdict(list)
    for s,e in rows: byreg[s.get("region","기타")].append((s,e))
    n24=sum(1 for s,e in rows if e>=1440 and ("24" in str(s.get("hours")) or "00:00" in str(s.get("hours")) or "24:00" in str(s.get("hours"))))
    # 실제로 24시간 표기(연중무휴·24시간) 매장 수
    n24mark=sum(1 for s,e in rows if re.search(r"24\s*시간|24시",str(s.get("hours",""))))
    top=rows
    table=''
    for reg,items in byreg.items():
        table += '<h3>%s <span style="font-weight:500;color:#64707d;font-size:12px">%d곳</span></h3>' % (esc(reg), len(items))
        table += '<div class="tblwrap"><table class="tbl"><thead><tr><th>매장</th><th>동네</th><th>영업시간</th></tr></thead><tbody>'
        for s,e in items:
            nm=esc(s.get("name","")); zone=esc(s.get("zone","")); hrs=esc(s.get("hours",""))
            addr=esc(s.get("addr",""))
            table += '<tr><td><b>%s</b><span style="display:block;font-size:11px;color:#64707d;line-height:1.45">%s</span></td><td>%s</td><td>%s</td></tr>' % (nm, addr, zone, hrs)
        table += '</tbody></table></div>'
    title="심야 가챠샵·취미 매장 지도 — 밤 10시 이후·자정·24시간"
    desc="전국 1,027곳 중 영업시간이 등록되고 밤 10시 이후까지 여는 매장 %d곳을 지역별로 정리했습니다. 24시간·자정·새벽 마감을 구분했습니다." % len(rows)
    body = ('<h1>%s</h1><p class="lead">%s</p><div class="meta"><span class="t">매장·동선</span><span>업데이트 %s</span><span>·</span><span>읽는 시간 6분</span><span>·</span><span>키덜트드롭 편집</span></div>'
            '<div class="art"><p class="intro">결론: 영업시간이 등록된 전국 매장 가운데 <b>밤 10시 이후까지 여는 곳은 %d곳</b>입니다. 그중 <b>24시간 영업 표기 %d곳</b>, 자정 이후·새벽 마감 매장을 지역별로 나눠 정리했습니다.</p>'
            '<p>밤 10시(22:00)에 정확히 닫는 매장은 제외하고, 22:30 이후까지 영업하는 곳만 넣었습니다. 영업시간이 비어 있는 매장은 추정하지 않고 뺐으니 방문 전 전화로 확인하세요.</p>'
            '<p class="onesum">대상 <b>%d곳</b> · 24시간 표기 <b>%d곳</b> · 데이터 기준 <b>2026-12-31</b> · 영업시간 미등록 매장 제외</p>'
            '<div class="linkrow"><a href="/spot/hongdae/">홍대 가챠샵 지도</a><a href="/spot/">전국 동네별 지도</a><a href="/spot/kuji-seoul/">서울 이치방쿠지 매장</a><a href="/cal/gacha/">가챠·쿠지 일정</a><a href="/zone/">키덜트존</a><a href="/?mode=f">여성 모드로 홈 보기</a></div>'
            '<h2>지역별 심야 매장</h2>%s'
            '<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 심야 방문 전 확인</div><p>24시간 표기가 있어도 임시휴무·재고 소진이 있을 수 있습니다. 심야에는 지하상가·쇼핑몰 출입구가 닫히는 곳도 있으니, 매장 전화나 지도 링크로 마지막 출입구를 먼저 확인하세요.</p></div>'
            '<p>홍대·연남·합정처럼 심야 매장이 몰린 동네는 <a href="/spot/hongdae/">홍대 지도 91곳</a>에서 도보 동선과 함께 볼 수 있습니다. 가챠·이치방쿠지 신작 일정은 <a href="/cal/gacha/">발매 캘린더</a>, 보관 용품은 <a href="/zone/">키덜트존</a>에서 이어서 보세요.</p>'
            '<div class="review"><span>최종 검수일: <b>%s</b></span><span>·</span><span>데이터: 키덜트드롭 매장 DB</span><span>·</span><span>편집: 키덜트드롭</span></div></div>'
            ) % (esc(title), esc(desc), TODAY, len(rows), n24mark, len(rows), n24mark, table, TODAY)
    faqs=[("밤 10시 이후 매장은 몇 곳인가요?","영업시간이 등록된 전국 매장 중 22:00 이후까지 영업하는 곳은 %d곳입니다. 22:00 정각 마감 매장과 영업시간 미등록 매장은 제외했습니다." % len(rows)),
          ("24시간 매장은 몇 곳인가요?","영업시간에 24시간·연중무휴 24시간이라고 적힌 매장은 %d곳입니다. 자정 마감·새벽 마감 매장은 별도로 표시했습니다." % n24mark),
          ("영업시간이 비어 있는 매장은 왜 빠졌나요?","확인되지 않은 시간을 추정해 넣으면 헛걸음이 생기기 때문에, 실제 영업시간이 등록된 매장만 표에 넣었습니다. 전체 매장은 동네별 지도에서 볼 수 있습니다.")]
    return summary_page("/spot/late-night/", title, desc, [("홈","/"),("동네별 성지","/spot/"),("심야 매장", "/spot/late-night/")], body, faqs) if False else summary_page("/spot/late-night/", title, desc, [("홈","/"),("동네별 성지","/spot/")], body, faqs)

def make_kuji_seoul():
    stores=json.load(open("data/stores.json",encoding="utf-8"))["stores"]
    k=[]
    for s in stores:
        if s.get("status") in ("closed","temp_closed"): continue
        is_seoul=(s.get("region")=="서울" or str(s.get("addr","")).startswith("서울"))
        text=" ".join(str(s.get(x,"")) for x in ("name","desc","note","cat","genre"))+" "+" ".join(s.get("cats") or [])
        if is_seoul and ("kuji" in (s.get("cats") or []) or s.get("cat")=="kuji" or re.search(r"이치방|제일복권|一番|쿠지",text)):
            k.append(s)
    # 권역: zone 그대로 쓰되, 표에 권역명으로 표시
    byzone=defaultdict(list)
    for s in k: byzone[s.get("zone") or "기타"].append(s)
    order=["홍대·연남·합정","구로·신도림","서초·국전","잠실·송파","용산","건대·광진","강남·역삼","명동·을지로","성수·왕십리","성북","중랑","가산·금천"]
    zones=[z for z in order if z in byzone]+[z for z in byzone if z not in order]
    table=''
    for z in zones:
        items=sorted(byzone[z], key=lambda s:s.get("name",""))
        table += '<h3>%s <span style="font-weight:500;color:#64707d;font-size:12px">%d곳</span></h3>' % (esc(z), len(items))
        table += '<div class="tblwrap"><table class="tbl"><thead><tr><th>매장</th><th>영업시간</th><th>주소</th></tr></thead><tbody>'
        for s in items:
            hrs=esc(s.get("hours") or "등록 없음")
            if not s.get("hours"): hrs='<span style="color:#94a3b8">등록 없음</span>'
            table += '<tr><td><b>%s</b></td><td>%s</td><td style="font-size:11.5px">%s</td></tr>' % (esc(s.get("name","")), hrs, esc(s.get("addr","")))
        table += '</tbody></table></div>'
    title="서울 이치방쿠지 취급 매장 %d곳 — 권역별 지도·영업시간" % len(k)
    desc="서울에서 이치방쿠지·제일복권을 취급하는 매장 %d곳을 홍대·신도림·서초 등 권역별로 정리했습니다. 등록된 영업시간과 주소를 함께 봅니다." % len(k)
    body=('<h1>%s</h1><p class="lead">%s</p><div class="meta"><span class="t">매장·동선</span><span>업데이트 %s</span><span>·</span><span>읽는 시간 7분</span><span>·</span><span>키덜트드롭 편집</span></div>'
          '<div class="art"><p class="intro">결론: 서울에서 이치방쿠지·쿠지 취급 매장은 <b>%d곳</b>입니다. 가장 많은 곳은 <b>홍대·연남·합정 %d곳</b>, 다음은 구로·신도림 %d곳, 서초·국전 %d곳 순입니다.</p>'
          '<p>영업시간이 등록된 매장은 actual hours로 적었고, 비어 있는 매장은 ‘등록 없음’으로 표시했습니다. 방문 전에 전화·지도 링크로 확인하세요.</p>'
          '<p class="onesum">서울 취급 매장 <b>%d곳</b> · 권역 <b>%d개</b> · 영업시간 등록 <b>%d곳</b> · 데이터 기준 <b>%s</b></p>'
          '<div class="linkrow"><a href="/theme/kuji/">전국 이치방쿠지 매장</a><a href="/spot/hongdae/">홍대 지도 91곳</a><a href="/spot/seongsu/">성수 지도 18곳</a><a href="/cal/gacha/">쿠지 발매 일정</a><a href="/cal/jan-2027-summary/">2027년 1월 요약</a><a href="/?mode=f">여성 모드 홈</a></div>'
          '<h2>권역별 이치방쿠지 취급 매장</h2>%s'
          '<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 쿠지 재고는 전화로</div><p>이치방쿠지와 쿠지는 입고 수량이 적어 같은 매장에서도 금방 소진됩니다. 표의 영업시간만 보고 가지 말고, 원하는 시리즈명과 몇 번째 박스인지 전화로 확인하면 헛걸음을 줄일 수 있습니다.</p></div>'
          '<p>서울 매장을 권역별로 묶어 보려면 <a href="/spot/hongdae/">홍대</a>·<a href="/spot/seongsu/">성수</a>·<a href="/spot/seocho/">서초</a> 지도를 함께 보세요. 쿠지 1회 가격·확률은 <a href="/guide/gacha-kuji-odds/">가챠·이치방쿠지 계산</a>에서 확인할 수 있습니다.</p>'
          '<div class="review"><span>최종 검수일: <b>%s</b></span><span>·</span><span>데이터: 키덜트드롭 매장 DB</span><span>·</span><span>편집: 키덜트드롭</span></div></div>') % (
          esc(title), esc(desc), TODAY, len(k), len(byzone.get("홍대·연남·합정",[])), len(byzone.get("구로·신도림",[])), len(byzone.get("서초·국전",[])), len(k), len(byzone), sum(1 for s in k if s.get("hours")), TODAY, table, TODAY)
    faqs=[("서울에서 이치방쿠지 파는 곳은 몇 곳인가요?","DB 기준 서울 취급 매장은 %d곳입니다. 홍대·연남·합정이 %d곳으로 가장 많고, 구로·신도림 %d곳, 서초·국전 %d곳 순입니다." % (len(k), len(byzone.get("홍대·연남·합정",[])), len(byzone.get("구로·신도림",[])), len(byzone.get("서초·국전",[])))),
          ("영업시간이 ‘등록 없음’인 매장은 어떻게 하나요?","확인된 실제 시간이 없어 추정하지 않은 것입니다. 해당 매장은 네이버·카카오 지도나 전화로 방문 전 확인하세요."),
          ("쿠지 재고는 언제 확인하면 좋나요?","신작 발매일 직후나 주말 전에 전화로 확인하는 것이 가장 정확합니다. 매장별로 입고 수량이 적어 주말에 소진되는 경우가 많습니다.")]
    return summary_page("/spot/kuji-seoul/", title, desc, [("홈","/"),("동네별 성지","/spot/")], body, faqs)

def make_jan():
    c=json.load(open("data/calendar.json",encoding="utf-8")).get("cal",[])
    kw=re.compile(r"치이카와|ちいかわ|하치와레|우사기|모몬가|산리오|시나모롤|쿠로미|헬로키티|마이멜로디|포차코|폼폼푸린|가챠|가샤폰|캡슐|이치방|쿠지|一番くじ",re.I)
    rel=[x for x in c if str(x.get("d","")).startswith("2027-01") and (x.get("cat")=="gacha" or kw.search(" ".join(str(x.get(k,"")) for k in ("title","search","tag","where"))))]
    rel.sort(key=lambda x:(str(x.get("d","")), x.get("cat",""), x.get("title","")))
    dated=[x for x in rel if len(str(x.get("d","")))==10]
    undated=[x for x in rel if len(str(x.get("d","")))!=10]
    def rows(items):
        out='<div class="tblwrap"><table class="tbl"><thead><tr><th>날짜</th><th>구분</th><th>제품</th><th>가격·발매처</th></tr></thead><tbody>'
        for x in items:
            note=x.get("note") or ""; where=x.get("where") or ""
            price = note.replace("일본 정가 · ","").replace("일본 정가 ·","")
            out+='<tr><td>%s</td><td>%s</td><td><b>%s</b></td><td style="font-size:11.5px">%s<br><span style="color:#64707d">%s</span></td></tr>' % (esc(str(x.get("d",""))[5:]), esc("쿠지" if "쿠지" in str(x.get("title","")) else "가챠"), esc(x.get("title","")), esc(price), esc(where))
        return out+'</tbody></table></div>'
    n_kuji=sum(1 for x in rel if "쿠지" in str(x.get("title","")))
    n_gacha=sum(1 for x in rel if x.get("cat")=="gacha" and "쿠지" not in str(x.get("title","")))
    n_other=len(rel)-n_kuji-n_gacha
    title="2027년 1월 가챠·이치방쿠지·치이카와·산리오 발매 요약"
    desc="2027년 1월 여성 키덜트가 찾는 가챠·이치방쿠지·산리오 신작 %d건을 날짜별로 정리했습니다. 일본 발매 기준과 일자 미정 항목을 구분했습니다." % len(rel)
    body=('<h1>%s</h1><p class="lead">%s</p><div class="meta"><span class="t">발매 캘린더</span><span>업데이트 %s</span><span>·</span><span>읽는 시간 6분</span><span>·</span><span>키덜트드롭 편집</span></div>'
          '<div class="art"><p class="intro">결론: 2027년 1월 여성 키덜트 관련 일정은 <b>%d건</b>입니다. 이치방쿠지 <b>%d건</b>, 가샤폰 <b>%d건</b>, 피규어 등 기타 <b>%d건</b>입니다.</p>'
          '<p>모든 일정은 <b>일본 발매 기준</b>입니다. 국내 입고·판매 시작일은 유통사에 따라 늦어질 수 있으니, 국내 매장 방문 전에는 매장 공지나 <a href="/cal/gacha/">가챠 캘린더</a>를 다시 확인하세요.</p>'
          '<p class="onesum">2027년 1월 관련 일정 <b>%d건</b> · 이치방쿠지 <b>%d건</b> · 가샤폰 <b>%d건</b> · 일자 미정 <b>%d건</b></p>'
          '<div class="linkrow"><a href="/spot/kuji-seoul/">서울 이치방쿠지 매장</a><a href="/spot/hongdae/">홍대 가챠샵 지도</a><a href="/cal/gacha/">가챠 캘린더 전체</a><a href="/cal/2027-01/">2027년 1월 전체 일정</a><a href="/zone/">키덜트존</a><a href="/?mode=f">여성 모드 홈</a></div>'
          '<h2>날짜가 정해진 일정</h2>%s'
          '<h2>1월 중 발매·일자 미정</h2>%s'
          '<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 일본 발매일과 국내 입고일</div><p>가샤폰·이치방쿠지의 ‘1/8 발매’는 일본 기준입니다. 국내에는 통상 몇 주 뒤 입고되거나 아예 들어오지 않는 품목도 있으니, 표의 날짜는 참고일로만 보고 국내 입고는 매장 문의로 확인하세요.</p></div>'
          '<p>치이카와·산리오처럼 직접 신작 일정이 적은 달은 가챠·쿠지 중심으로 정리했습니다. 산리오 피규어 일정은 초합금 하로키티 2.0(1/30, ¥11,000)이 확인됐습니다. 굿즈 가격은 <a href="/guide/chiikawa-goods-price-2027/">치이카와 굿즈 정리</a>와 <a href="/guide/sanrio-gacha-keyring-price/">산리오 키링 가이드</a>에서 보세요.</p>'
          '<div class="review"><span>최종 검수일: <b>%s</b></span><span>·</span><span>데이터: 키덜트드롭 발매 캘린더</span><span>·</span><span>편집: 키덜트드롭</span></div></div>') % (esc(title), esc(desc), TODAY, len(rel), n_kuji, n_gacha, n_other, len(rel), n_kuji, n_gacha, len(undated), rows(dated), rows(undated) if undated else '<p style="color:#64707d">일자 미정 항목이 없습니다.</p>', TODAY)
    faqs=[("2027년 1월 가챠·쿠지 일정은 몇 건인가요?","여성 키덜트 관련 항목은 %d건입니다. 이치방쿠지 %d건, 가샤폰 %d건, 피규어 등 기타 %d건입니다." % (len(rel), n_kuji, n_gacha, n_other)),
          ("표의 날짜는 한국 발매일인가요?","아니요. 일본 발매일 기준입니다. 국내 입고·판매는 유통사와 매장에 따라 달라질 수 있습니다."),
          ("치이카와·산리오 신작은 언제 나오나요?","1월에는 산리오 피규어 초합금 하로키티 2.0(1/30)이 확인됐고, 치이카와·산리오 가챠·굿즈는 연중 수시로 입고됩니다. 최신 일정은 가챠 캘린더에서 확인하세요.")]
    return summary_page("/cal/jan-2027-summary/", title, desc, [("홈","/"),("발매 캘린더","/cal/")], body, faqs)

if __name__ == "__main__":
    outs=[]
    outs.append(make_revan()); outs.append(make_ninjago()); outs.append(make_kuji()); outs.append(make_chiikawa()); outs.append(make_sw()); outs.append(make_pokemon())
    outs.append(make_late_night()); outs.append(make_kuji_seoul()); outs.append(make_jan())
    print("\n".join(outs))
