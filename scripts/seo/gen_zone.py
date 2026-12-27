#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""키덜트존(/zone/) 정적 SEO 페이지.

Supabase 에 실제로 올라온 자랑 글(seo-zone.json, fetch_zone.py)을 그대로 읽어
  · /zone/            허브 (키덜트 전용 소셜미디어 소개 + 최신 자랑 피드)
  · /zone/{카테고리}/ 카테고리별 피드
  · /zone/{글}/       글 한 편 (사진·한 줄 소개·사진 속 상품 최저가·같은 카테고리 글)

디자인은 gen_pages.page_shell(본섭 화이트 커머스 레이어)을 그대로 씁니다.
JS 없이 사진·소개·가격·링크가 HTML 에 그대로 들어갑니다.
"""
import html
import json
import os
import re
import urllib.parse

import gen_pages as G
import seo_style
import seo_aff

ROOT = G.ROOT
OUT = G.OUT
SITE = G.SITE
e = G.e
won = G.won

ZONE_URL = "/zone/"
HUB_DESC = ("키덜트 전용 소셜미디어 키덜트존. 피규어 장식장 자랑, 레고·가챠 컬렉션 공유, "
            "인형·카드·굿즈 덕질 사진을 한 곳에서 보고 사진 속 상품 최저가까지 확인하세요.")

CAT_KEYWORD = {
    "figure": "피규어 장식장 자랑",
    "gacha": "가챠 수집 자랑",
    "chiikawa": "치이카와 굿즈 자랑",
    "sanrio": "산리오 굿즈 자랑",
    "lego": "레고 컬렉션 공유",
    "card": "포켓몬 카드 컬렉션 자랑",
    "doll": "인형·봉제 컬렉션 공유",
    "goods": "키링·굿즈 자랑",
    "book": "만화책 서재 자랑",
    "sylvanian": "실바니안 하우스 자랑",
    "plamo": "프라모델 작업대 자랑",
    "game": "게임 컬렉션 공유",
    "decor": "데스크테리어 자랑",
    "pc": "데스크 셋업 자랑",
}

CAT_INTRO = {
    "figure": "피규어는 한 칸에 몇 개까지, 어떤 높이로 세우는지가 사진을 좌우합니다. 계단식 진열대·조명·배경까지 정리한 자랑 사진을 모았습니다.",
    "gacha": "가챠는 뽑는 순간보다 늘어놓는 순간이 더 재미있습니다. 중복까지 줄 세운 수집 사진과 사진 속 상품 최저가를 함께 봅니다.",
    "chiikawa": "치이카와 굿즈는 작은 마스코트를 어떻게 모으느냐가 관건입니다. 인형·키링·아크릴을 한 자리에 모은 자랑을 모았습니다.",
    "sanrio": "산리오는 캐릭터별로 모으는 재미가 있습니다. 키링·인형·문구를 색으로 묶어 진열한 사진을 모았습니다.",
    "lego": "레고는 조립이 끝난 뒤가 진짜 시작입니다. 디오라마·진열장·박스 보관까지 담은 자랑 사진을 모았습니다.",
    "card": "카드는 슬리브와 보관 방식이 수집의 절반입니다. 일본판·한글판 팩 개봉과 정리 사진을 모았습니다.",
    "doll": "인형·봉제는 자리를 얼마나 내주느냐의 싸움입니다. 침대·선반·인형장을 채운 사진을 모았습니다.",
    "goods": "키링·아크릴·특전은 벽과 가방에 붙이는 순간 완성됩니다. 굿즈를 모아둔 자리를 찍은 사진을 모았습니다.",
    "book": "만화책은 권수를 모으는 재미가 있습니다. 전권 세트와 서재 진열 사진을 모았습니다.",
    "sylvanian": "실바니안은 하우스와 가족을 같이 봐야 합니다. 대형 고양이·인어공주 캐슬 같은 세트 사진을 모았습니다.",
    "plamo": "프라모델은 조립·도색·진열까지가 한 세트입니다. 작업대와 완성품을 함께 찍은 사진을 모았습니다.",
    "game": "게임은 카트리지와 화면 인증샷이 제맛입니다. 레트로 팩부터 이로치 포획까지 모았습니다.",
    "decor": "데스크테리어는 책상 위 배치가 전부입니다. 조명·아크릴 계단·특전 벽을 찍은 사진을 모았습니다.",
    "pc": "전자·PC는 셋업 사진으로 완성됩니다. 모니터·키보드·주변기기를 정리한 책상을 모았습니다.",
}


def load_data():
    p = os.path.join(OUT, "seo-zone.json")
    if not os.path.exists(p):
        import fetch_zone
        fetch_zone.main()
    data = json.load(open(p, encoding="utf-8"))
    posts = [p for p in data.get("posts") or [] if p.get("id") and p.get("photo")]
    return data, posts


POSTS = []
DATA = {}
CATS = []          # [(code, label, posts)]
CAT_LABEL = {}
FOOTER = []


def prepare():
    global POSTS, DATA, CATS, CAT_LABEL, FOOTER
    DATA, POSTS = load_data()
    CAT_LABEL = {c["code"]: c["label"] for c in DATA.get("cats") or []}
    by = {}
    for p in POSTS:
        for c in p.get("cats") or []:
            if c in CAT_LABEL:
                by.setdefault(c, []).append(p)
    order = [c["code"] for c in DATA.get("cats") or []]
    CATS = [(c, CAT_LABEL[c], by[c]) for c in order if by.get(c)]
    FOOTER = [{"label": f"{label} 자랑", "href": f"/zone/{c}/"} for c, label, _ in CATS[:10]]
    urls = [ZONE_URL] + [f"/zone/{c}/" for c, _, _ in CATS] + [f"/zone/{p['id']}/" for p in POSTS]
    return urls


def footer_links():
    return FOOTER


# ────────────────────────── 조각 ──────────────────────────
def _date_kr(iso):
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})", str(iso or ""))
    return f"{int(m.group(1))}.{int(m.group(2))}.{int(m.group(3))}" if m else ""


def _short(txt, n):
    t = re.sub(r"\s+", " ", str(txt or "")).strip()
    return t if len(t) <= n else t[:n].rstrip(" ,.…") + "…"


def _cat_of(post):
    for c in post.get("cats") or []:
        if c in CAT_LABEL:
            return c
    return ""


def _cat_label(post):
    return CAT_LABEL.get(_cat_of(post), "키덜트")


def _tags_price(post):
    vals = [t["mall"]["total"] for t in post.get("tags") or [] if (t.get("mall") or {}).get("total")]
    return min(vals) if vals else 0


def zcard(p, show_price=True):
    price = _tags_price(p)
    cat = _cat_label(p)
    n_tag = len(p.get("tags") or [])
    return (f'<a class="zcard" href="/zone/{e(p["id"])}/">'
            f'<span class="ph"><img src="{e(p["photo"])}" alt="{e(_short(p["comment"], 40))}" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
            f'<span class="mt"><i>{e(cat)}</i>'
            + (f'<i>♥ {int(p.get("likes") or 0)}</i>' if p.get("likes") else "")
            + f'</span></span>'
            f'<span class="b"><span class="cm">{e(p["comment"])}</span>'
            f'<span class="wh"><b>{e(p["nick"] or "익명")}</b>'
            + (f'<span>상품 {n_tag}</span>' if n_tag else "")
            + (f'<span class="pr">{won(price)}~</span>' if price and show_price else "")
            + '</span></span></a>')


def zgrid(posts, show_price=True):
    return '<div class="zgrid">' + "".join(zcard(p, show_price) for p in posts) + "</div>"


def tag_rows(post):
    """사진 속 상품 — 지금 최저가가 있으면 판매처·가격·제휴 링크를 그대로 적습니다."""
    out = []
    for t in post.get("tags") or []:
        mall = t.get("mall") or {}
        link = mall.get("link") or ""
        if link.startswith("http"):
            # seo-zone.json 캐시에 남은 lpweb 직접 링크도 같은 도메인 /go 경유로 바꿉니다(2026-12-27).
            link = seo_aff.wrap(mall.get("name") or "", link) or link
        title = str(t.get("title") or "")
        thumb = str(t.get("thumb") or "")
        if link and mall.get("total"):
            price_html = f'<span class="p">{won(mall["total"])}</span><span class="c">{e(mall.get("name") or "")} · 배송비 포함</span>'
        elif t.get("shot_price"):
            price_html = (f'<span class="p">{won(t["shot_price"])}</span>'
                          f'<span class="c">게시물 등록 시 가격</span>')
            link = "/?" + urllib.parse.urlencode({"q": title, "sort": "low"})
        else:
            price_html = '<span class="c">가격 확인 중</span>'
            link = "/?" + urllib.parse.urlencode({"q": title, "sort": "low"})
        img = (f'<img src="{e(thumb)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
               if thumb.startswith("http") and t.get("thumb_ok") else '<span class="ph"></span>')
        ext = ' target="_blank" rel="nofollow sponsored noopener"' if link.startswith(("http", "/go?")) else ""
        out.append(f'<a href="{e(link)}"{ext}>{img}<span class="b"><span class="n">{e(title)}</span>'
                   f'{price_html}</span></a>')
    return '<div class="pgrid">' + "".join(out) + "</div>" if out else ""


def faq_html(items):
    return ('<div class="faq">' + "".join(
        f'<details><summary>{e(q)}</summary><p class="a">{e(a)}</p></details>' for q, a in items) + "</div>")


def faq_ld(items):
    return {"@context": "https://schema.org", "@type": "FAQPage",
            "mainEntity": [{"@type": "Question", "name": q,
                            "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in items]}


def cta_card(title, text, label, href="/?gal=1"):
    return (f'<div class="ctacard"><div><div class="t">{e(title)}</div>'
            f'<div class="d">{e(text)}</div></div>'
            f'<a class="b" href="{e(href)}">{e(label)}</a></div>')


def chips(active=""):
    out = ['<div class="chips">']
    cls = "" if active else " on"
    out.append('<a class="chip" href="/zone/">전체</a>')
    for c, label, ps in CATS:
        style = ' style="background:#191f28;color:#fff"' if c == active else ""
        out.append(f'<a class="chip" href="/zone/{c}/"{style}>{e(label)} <b>{len(ps)}</b></a>')
    out.append("</div>")
    return "".join(out)


# ────────────────────────── 허브 ──────────────────────────
def hub_page():
    total = len(POSTS)
    tags = {}
    for p in POSTS:
        for t in p.get("tags") or []:
            tags[str(t.get("id") or t.get("title"))] = 1
    priced = [p for p in POSTS if _tags_price(p)]
    likes = sum(int(p.get("likes") or 0) for p in POSTS)
    newest = POSTS[:12]
    top = sorted(POSTS, key=lambda p: -(int(p.get("likes") or 0)))[:6]

    url = ZONE_URL
    title = "키덜트존 — 키덜트 전용 소셜미디어 · 덕질 자랑 피드 | 키덜트드롭"
    desc = _short(HUB_DESC, 150)
    faq = [
        ("키덜트존이 뭐예요?",
         "키덜트존은 키덜트드롭 안의 키덜트 전용 소셜미디어입니다. 피규어 장식장, 레고·가챠 컬렉션, 인형·카드·굿즈 자랑을 "
         "사진 한 장과 한 줄 소개로 올리고, 다른 사람 자랑에 좋아요를 누르는 덕질 SNS 공간입니다."),
        ("사진 속 상품 가격은 어떻게 보나요?",
         "글에 연결된 상품의 지금 최저가와 판매처를 글 아래에 함께 적습니다. 가격은 확인 시점 판매처 공개 가격에 배송비를 더한 값이고, "
         "표시된 링크로 이동하면 실제 판매처 상품 페이지에서 결제합니다."),
        ("글을 올리려면 가입해야 하나요?",
         "닉네임과 한 줄 소개, 사진만 있으면 됩니다. 키덜트드롭 앱의 키덜트존에서 자랑하기를 누르면 바로 올라갑니다."),
        ("어떤 카테고리가 있나요?",
         "피규어, 가챠, 치이카와, 산리오, 레고, 카드, 인형·봉제, 키링·굿즈, 만화책, 실바니안, 프라모델, 게임, 데스크테리어, 전자·PC "
         "14개입니다. 한 글에 여러 카테고리를 붙일 수 있습니다."),
    ]
    body = f"""{G.crumb([("홈", "/"), ("키덜트존", None)])}
<h1>키덜트존<span style="color:#f04452">.</span></h1>
<p class="lead">키덜트 전용 소셜미디어 — 피규어 장식장, 레고·가챠 컬렉션, 인형·카드·굿즈 자랑을 사진으로 올리고 사진 속 상품 최저가까지 보는 덕질 SNS.</p>
<div class="stats">
<div class="s"><div class="k">장식장 자랑</div><div class="v">{total}<small>편</small></div></div>
<div class="s"><div class="k">사진 속 상품</div><div class="v">{len(tags)}<small>종</small></div></div>
<div class="s"><div class="k">최저가 확인</div><div class="v">{len(priced)}<small>편</small></div></div>
<div class="s"><div class="k">좋아요</div><div class="v">{likes}<small>개</small></div></div>
</div>
{chips()}
<div class="sec">
<div class="sh"><h2>최신 자랑</h2><span class="aside">{total}편</span></div>
{zgrid(newest)}
</div>
<div class="sec">
<div class="sh"><h2>좋아요 많은 자랑</h2></div>
{zgrid(top)}
</div>
{cta_card("내 장식장도 자랑해 보기", "키덜트존에서 사진 한 장과 한 줄 소개만 올리면 됩니다.", "키덜트존 열기")}
<div class="sec">
<div class="sh"><h2>키덜트존은 어떤 곳인가요</h2></div>
<div class="prose">
<p>키덜트존은 키덜트드롭이 만든 <b>키덜트 전용 소셜미디어</b>입니다. 피규어·레고·가챠·카드·인형을 모으는 사람들이 자기 장식장과 컬렉션을 사진으로 올리고, 다른 사람 자랑에 좋아요를 누르는 덕질 SNS입니다.</p>
<p>글마다 사진 속 상품이 연결되어 있어서, 마음에 드는 장식장을 보다가 그 피규어나 세트의 지금 최저가를 바로 확인할 수 있습니다. 가격은 판매처 공개 가격에 배송비를 더한 값으로 적고, 판매처 링크로 이동해 결제합니다.</p>
<p>카테고리는 피규어, 가챠, 치이카와, 산리오, 레고, 카드, 인형·봉제, 키링·굿즈, 만화책, 실바니안, 프라모델, 게임, 데스크테리어, 전자·PC 14개입니다. 한 글에 여러 카테고리를 붙일 수 있어서 책상 셋업처럼 여러 취미가 섞인 자랑도 한 번에 올라갑니다.</p>
</div>
</div>
<div class="sec">
<div class="sh"><h2>카테고리별 자랑</h2></div>
<div class="grid">{''.join(f'<a href="/zone/{c}/">{e(label)} 자랑<span>{len(ps)}편</span></a>' for c, label, ps in CATS)}</div>
</div>
<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
{faq_html(faq)}
</div>
<p class="cap">게시물은 키덜트존에 실제로 올라온 글 {total}편입니다. 사진과 소개는 올린 사람의 것이며, 가격은 글 아래에 적힌 확인 시점 기준입니다.</p>
"""
    ld = [G.breadcrumb_ld([("홈", "/"), ("키덜트존", ZONE_URL)]),
          {"@context": "https://schema.org", "@type": "CollectionPage",
           "name": "키덜트존 — 키덜트 전용 소셜미디어",
           "url": SITE + url, "description": desc,
           "about": "키덜트 전용 소셜미디어, 덕질 SNS, 피규어 장식장 자랑, 레고·가챠 컬렉션 공유",
           "isPartOf": {"@type": "WebSite", "name": "키덜트드롭", "url": SITE + "/"}},
          faq_ld(faq)]
    return G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab="zone",
                        cta_href="/?gal=1", cta_label="자랑하기", extra_css=seo_style.ZONE_CSS)


# ────────────────────────── 카테고리 ──────────────────────────
def cat_page(code, label, posts):
    url = f"/zone/{code}/"
    kw = CAT_KEYWORD.get(code, f"{label} 자랑")
    title = f"{label} 장식장 자랑 {len(posts)}편 — 키덜트존 · 키덜트 전용 소셜미디어 | 키덜트드롭"
    priced = [p for p in posts if _tags_price(p)]
    low = min((_tags_price(p) for p in priced), default=0)
    desc = _short(f"{kw} {len(posts)}편. 키덜트 전용 소셜미디어 키덜트존에서 {label} 컬렉션을 사진으로 공유한 덕질 SNS 피드입니다."
                  + (f" 사진 속 상품 최저가 {won(low)}부터 확인할 수 있습니다." if low else ""), 150)
    intro = CAT_INTRO.get(code, f"{label} 자랑을 모았습니다.")
    others = [(c, l, ps) for c, l, ps in CATS if c != code][:6]
    body = f"""{G.crumb([("홈", "/"), ("키덜트존", ZONE_URL), (label, None)])}
<h1>{e(label)} 장식장 자랑</h1>
<p class="lead">{e(_short(intro, 96))}</p>
<div class="stats">
<div class="s"><div class="k">자랑</div><div class="v">{len(posts)}<small>편</small></div></div>
<div class="s"><div class="k">최저가 확인</div><div class="v">{len(priced)}<small>편</small></div></div>
<div class="s"><div class="k">카테고리</div><div class="v" style="font-size:13px">{e(label)}</div></div>
</div>
{chips(code)}
<div class="sec">
<div class="sh"><h2>{e(label)} 자랑 모음</h2><span class="aside">{len(posts)}편</span></div>
{zgrid(posts)}
</div>
<div class="prose" style="margin-top:22px"><p>{e(intro)}</p></div>
{cta_card(f"{label} 자랑 올리기", "사진 한 장과 한 줄 소개면 충분합니다. 키덜트존에서 바로 올라갑니다.", "자랑하기")}
<div class="sec">
<div class="sh"><h2>다른 카테고리</h2><span class="aside"><a href="/zone/">전체 보기</a></span></div>
<div class="grid">{''.join(f'<a href="/zone/{c}/">{e(l)} 자랑<span>{len(ps)}편</span></a>' for c, l, ps in others)}</div>
</div>
<p class="cap">{e(label)} 자랑 {len(posts)}편은 키덜트존에 실제로 올라온 글입니다. 가격은 각 글에 적힌 확인 시점 기준입니다.</p>
"""
    ld = [G.breadcrumb_ld([("홈", "/"), ("키덜트존", ZONE_URL), (label, url)]),
          {"@context": "https://schema.org", "@type": "CollectionPage",
           "name": f"{label} 장식장 자랑 — 키덜트존",
           "url": SITE + url, "description": desc,
           "about": kw,
           "isPartOf": {"@type": "CollectionPage", "name": "키덜트존 — 키덜트 전용 소셜미디어", "url": SITE + ZONE_URL}},
          {"@context": "https://schema.org", "@type": "ItemList",
           "itemListElement": [{"@type": "ListItem", "position": i + 1,
                                "url": f"{SITE}/zone/{p['id']}/", "name": _short(p['comment'], 60)}
                               for i, p in enumerate(posts[:30])]},
          faq_ld([(f"{kw}는 어디서 보나요?",
                   f"키덜트존 {label} 카테고리에 {len(posts)}편이 올라와 있습니다. 앱의 키덜트존에서 같은 카테고리를 고르면 최신 순으로 볼 수 있습니다."),
                  (f"{label} 상품 최저가는 어떻게 확인하나요?",
                   "각 글 아래 '사진 속 상품'에 지금 최저가와 판매처가 적혀 있습니다. 표시된 링크로 이동하면 판매처 상품 페이지에서 바로 확인할 수 있습니다.")])]
    return G.page_shell(title, desc, SITE + url, body, jsonld=ld, tab="zone",
                        cta_href="/?gal=1", cta_label="자랑하기", extra_css=seo_style.ZONE_CSS)


# ────────────────────────── 글 한 편 ──────────────────────────
def post_page(p, idx):
    pid = p["id"]
    url = f"/zone/{pid}/"
    cat = _cat_of(p)
    label = _cat_label(p)
    price = _tags_price(p)
    nick = p.get("nick") or "익명"
    comment = p["comment"]
    title = f"{_short(comment, 34)} — {nick}의 {label} 자랑 | 키덜트존"
    if len(title) > 60:
        title = f"{_short(comment, 26)} — {nick}의 {label} 자랑 | 키덜트드롭"
    first_tag = (p.get("tags") or [{}])[0]
    desc = _short(f"{nick}님이 키덜트존(키덜트 전용 소셜미디어)에 올린 {label} 자랑. {comment}"
                  + (f" 사진 속 {first_tag.get('title','')[:30]} 최저가 {won(price)}부터." if price else ""), 150)

    same = [x for x in POSTS if x["id"] != pid and cat in (x.get("cats") or [])][:6]
    more = [x for x in POSTS if x["id"] != pid and x["id"] not in {s["id"] for s in same}][:3]
    prev_p = POSTS[idx - 1] if idx > 0 else None
    next_p = POSTS[idx + 1] if idx + 1 < len(POSTS) else None

    nav = []
    if next_p:
        nav.append(f'<a href="/zone/{e(next_p["id"])}/">← {e(_short(next_p["comment"], 22))}</a>')
    if prev_p:
        nav.append(f'<a href="/zone/{e(prev_p["id"])}/">{e(_short(prev_p["comment"], 22))} →</a>')

    body = f"""{G.crumb([("홈", "/"), ("키덜트존", ZONE_URL), (label, f"/zone/{cat}/" if cat else ZONE_URL), ("자랑", None)])}
<h1>{e(nick)}의 {e(label)} 자랑</h1>
<p class="lead">키덜트 전용 소셜미디어 키덜트존에 올라온 {e(label)} 자랑입니다. 사진 속 상품의 지금 최저가와 판매처를 아래에 정리했습니다.</p>
<div class="zpost">
<div class="zhero">
<span class="ph"><img src="{e(p['photo'])}" alt="{e(_short(comment, 60))}" decoding="async" referrerpolicy="no-referrer"></span>
<div class="cm">{e(comment)}</div>
<div class="wh"><b>{e(nick)}</b><span>{e(label)}</span>
{f'<span>♥ {int(p.get("likes") or 0)}</span>' if p.get("likes") else ''}
<span>{_date_kr(p.get("created_at"))}</span></div>
</div>
</div>
<div class="sec">
<div class="sh"><h2>사진 속 상품 <i>{len(p.get('tags') or [])}</i></h2><span class="aside">배송비 포함 최저가</span></div>
{tag_rows(p) or '<div class="zempty">이 글에는 연결된 상품이 없습니다.</div>'}
</div>
{cta_card("키덜트존에서 이 자랑 열기", "앱에서 열면 좋아요를 누르고 같은 상품의 판매처를 바로 비교할 수 있습니다.", "열기", f"/?gal={urllib.parse.quote(pid)}")}
<div class="sec">
<div class="sh"><h2>같은 카테고리 자랑</h2><span class="aside"><a href="/zone/{cat}/">{e(label)} 전체</a></span></div>
{zgrid(same)}
</div>
<div class="sec">
<div class="sh"><h2>다른 자랑</h2></div>
{zgrid(more)}
</div>
<div class="sec"><div class="grid" style="grid-template-columns:1fr 1fr">{''.join(nav)}</div></div>
<p class="cap">사진과 소개는 {e(nick)}님이 키덜트존에 올린 글입니다. 가격은 글 아래에 적힌 확인 시점 판매처 가격이며, 쿠폰·카드 할인에 따라 실제 결제 금액과 다를 수 있습니다.</p>
"""
    imgs = [G.abs_url(p["photo"])] + [t.get("thumb") for t in p.get("tags") or [] if str(t.get("thumb") or "").startswith("http")]
    ld = [G.breadcrumb_ld([("홈", "/"), ("키덜트존", ZONE_URL), (label, f"/zone/{cat}/" if cat else ZONE_URL), (_short(comment, 24), url)]),
          {"@context": "https://schema.org", "@type": "SocialMediaPosting",
           "headline": _short(comment, 110),
           "url": SITE + url,
           "image": imgs[:3],
           "datePublished": p.get("created_at") or "",
           "articleBody": comment,
           "author": {"@type": "Person", "name": nick},
           "isPartOf": {"@type": "CollectionPage", "name": "키덜트존 — 키덜트 전용 소셜미디어", "url": SITE + ZONE_URL},
           "interactionStatistic": {"@type": "InteractionCounter",
                                    "interactionType": "https://schema.org/LikeAction",
                                    "userInteractionCount": int(p.get("likes") or 0)}}]
    return G.page_shell(title, desc, SITE + url, body, og_img=p["photo"], og_type="article",
                        jsonld=ld, tab="zone", cta_href="/?gal=1", cta_label="자랑하기", extra_css=seo_style.ZONE_CSS)


# ────────────────────────── 쓰기 ──────────────────────────
def _write(rel, html_text):
    path = os.path.join(OUT, rel.strip("/"), "index.html")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w", encoding="utf-8").write(html_text)


def render(zones=None, deals=None):
    if not POSTS:
        prepare()
    _write("zone", hub_page())
    for code, label, posts in CATS:
        _write(f"zone/{code}", cat_page(code, label, posts))
    for i, p in enumerate(POSTS):
        _write(f"zone/{p['id']}", post_page(p, i))
    print(f"키덜트존: 허브 1 + 카테고리 {len(CATS)} + 글 {len(POSTS)} = {1 + len(CATS) + len(POSTS)}페이지")
    return 1 + len(CATS) + len(POSTS)
