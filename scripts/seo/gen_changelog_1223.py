#!/usr/bin/env python3
# -*- coding: utf-8 -*-
""" /changelog/ 수정·데이터 보강·제보 반영 이력 페이지 생성 (2026-12-23).

기존 정적 페이지(terms/index.html)의 껍데기(CSS·헤더·푸터·AdSense)를 복제해
changelog/index.html 을 만들고, about·faq·terms·privacy·가이드 푸터에 링크를 걸며
sitemap.xml 에 추가합니다. 외부에 공개해도 되는 운영 이력만 적습니다
(수익 숫자·계정·키·토큰·실명·주소 없음).

  python3 scripts/seo/gen_changelog_1223.py
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE = "https://kidultdrop.com"
TODAY = "2026-12-23"
SHELL = os.path.join(ROOT, "terms", "index.html")
OUT = os.path.join(ROOT, "changelog", "index.html")

TITLE = "수정·데이터 보강·제보 반영 이력 | 키덜트드롭"
DESC = "키덜트드롭이 2026년 12월 6일 공개된 뒤 어떤 기능을 더하고 데이터를 보강하고 오류를 고쳤는지 날짜별로 정리한 변경 이력입니다."

ENTRIES = [
    ("2026-12-23", "가이드 30편·실물 사진·변경 이력", [
        "가이드 5편 추가: 〈어벤져스: 둠스데이〉 레고·마블 굿즈, 레고 정품 vs 호환품·커스텀, 중고 직거래·택배 사기 예방, 일본 피규어·가챠 캐리어 패킹과 면세 한도, 연말 선물·오픈런 체크리스트. 가이드는 총 30편.",
        "/about/과 관련 가이드 7편에 운영자가 직접 찍은 실물 사진 4장·짧은 캡션·실전 메모를 넣었습니다. 사진의 촬영 기기·위치 정보(EXIF)는 지웠습니다.",
        "이 페이지(/changelog/)를 열었습니다. 기능·데이터 변경과 제보 반영 이력을 날짜별로 남깁니다.",
        "얇은 자동 생성 페이지를 색인에서 덜어냈습니다: 키덜트존 자랑 글, 개별 최저가·중고 시세·발매 캘린더·꿀팁, 동네 허브 일부를 noindex,follow로 바꾸고 사이트맵을 정리했습니다. 페이지 접근·링크·제휴 기능은 그대로입니다.",
        "개별 상품·매장 페이지 대부분도 앞서 noindex,follow로 정리해, 오리지널 가이드·도구·소개 페이지의 비중을 높였습니다.",
    ]),
    ("2026-12-22", "QA 39항목 수정·제휴 링크 전수 점검", [
        "품절 상품, 제휴 링크, 해외 중고·부분품 필터, 캘린더, 계산기, 핫딜 데스크톱 배치 등 39개 항목을 점검해 고쳤습니다.",
        "정적 페이지의 제휴 가능 쇼핑몰 직링크를 제휴 링크(/go)로 감쌌습니다. 하프클럽·애드픽 클릭 집계와 정적 페이지 2,140장의 AdSense 계측 누락도 보완했습니다.",
        "오늘의 핫딜 품절 상품을 교체하고, 해외 최저가에서 미니피규어 단품·박스 손상 매물을 뺐습니다.",
        "자정마다 도는 자동 회귀 검증 스크립트를 추가해, 고친 오류가 다시 생기지 않는지 매일 확인합니다.",
    ]),
    ("2026-12-20", "애드센스 재검토 요청", [
        "2026-12-17 '가치가 별로 없는 콘텐츠' 반려를 받은 뒤, 가이드·도구·정책 페이지를 보강하고 얇은 페이지를 정리해 재검토를 요청했습니다.",
    ]),
    ("2026-12-18", "화면 개편과 도구 확충", [
        "2.1px 아이콘, 7칸 유리 하단바, 네이버식 3단 상품 카드로 홈 화면을 개편했습니다.",
        "도구 허브를 다시 디자인하고, 포켓몬카드 정품·가품 감별(단품 8항목·팩/박스 7항목)을 추가했습니다.",
        "최저가 썸네일 오매칭과 빈 숫자 문구, 카드 문장을 정리했습니다.",
    ]),
    ("2026-12-17", "가이드 10편·도구·정책 페이지 공개", [
        "오리지널 가이드 10편과 /about/·/terms/·/faq/·/privacy/·/stores/ 페이지를 공개했습니다.",
        "관부가세·중고 적정가·가챠 예산 계산기 3종, 정품 vs 가품 감별기, 성지 코스 빌더, 덕질 DNA 테스트, 급매 레이더를 추가했습니다.",
        "검색봇 대응으로 상품 페이지 853장·매장 페이지 1,028장에 실제 데이터 기반 해설 문단을 붙이고, 빈 매장 18장은 색인에서 뺐습니다. 홈 초기 HTML에 요약을 넣었습니다.",
    ]),
    ("2026-12-16", "지도 1,030곳·매장에서 온라인 최저가로", [
        "지도 매장이 1,030곳이 됐습니다(가챠모리 등록).",
        "매장 카드에서 같은 장르의 온라인 최저가로 바로 가는 버튼을 붙였습니다.",
        "캘린더·지도·장바구니에서 남/여 모드를 바꿀 때 오늘의 핫딜이 잘못 뜨던 오류를 고쳤습니다.",
    ]),
    ("2026-12-15", "오늘의 핫딜 기준 정리", [
        "남성 1~6등에 정품 레고 1개 이상, 같은 카테고리 중복 금지 규칙을 넣었습니다.",
        "핫딜 5번 레고의 가격·링크가 실시간 목록과 어긋나지 않게 맞췄습니다.",
    ]),
    ("2026-12-14", "서비스 소개 페이지 정리", [
        "/about/ 페이지를 추가하고 첫 화면 소개 문구와 메타 설명을 정리했습니다.",
        "이베이 제휴 클릭 집계를 추가했습니다.",
    ]),
    ("2026-12-13", "지도 매장 987→1,029곳", [
        "미등록 샵 42곳을 검증해 추가하고, 상호가 바뀐 매장의 영업시간·층 표기를 정정했습니다.",
        "세트 번호 숫자 검색이 다른 상품을 잡던 오탐을 고쳤습니다.",
    ]),
    ("2026-12-12", "키덜트존 버그 수정·매장 보강", [
        "키덜트존 글 삭제 기능, 글에 상품이 1개만 있어도 최소 2개가 붙게 보강, 제목 마침표 겹침을 고쳤습니다.",
        "미등록 샵 40곳을 추가해 지도 매장이 987곳이 됐고, 제휴 링크 누수를 차단했습니다.",
    ]),
    ("2026-12-10", "키덜트존 75페이지·제휴 링크 정리", [
        "키덜트존 허브·카테고리 12·자랑 글 62페이지(75장)를 공개했습니다.",
        "11번가 직결 링크를 링크프라이스 제휴로 감싸고, 정적 페이지에서 에누리·다나와 링크를 뺐습니다.",
    ]),
    ("2026-12-09", "검색용 개별 페이지 확장", [
        "상품 844종·매장 1,023곳과 상품군 허브 9개 개별 페이지를 공개했습니다.",
        "'자랑' 탭을 키덜트존으로 이름을 바꾸고, 운영자의 실물 소장품 컬렉션 사진을 공개했습니다.",
        "동적 공유 이미지(OG)·IndexNow·구조화 데이터·상품 해설을 보강했습니다.",
    ]),
    ("2026-12-08", "동네별 성지·최저가·중고·캘린더 공개", [
        "동네별 성지 76곳, 인기제품 최저가 46종, 중고 3사 시세 30종, 발매 캘린더 14개, 꿀팁 8개 페이지를 공개했습니다(사이트맵 180 URL).",
        "매장의 복수 취급 품목을 반영하고, 공유 딥링크와 동적 OG 미리보기를 추가했습니다.",
        "kidultdrop.vercel.app 주소를 kidultdrop.com으로 301 이동했습니다.",
    ]),
    ("2026-12-07", "발매 캘린더 471건·목록 성능", [
        "발매 캘린더를 471건으로 늘렸습니다. 2027년 1월 1일 레고·가챠·쿠지·피규어·게임 신작을 한꺼번에 추가했습니다.",
        "목록을 무한 스크롤로 바꾸고 스크롤 중 카드 점프를 줄였습니다. 지도 클러스터 확대도 손봤습니다.",
        "모바일에서 막히던 제휴몰 링크를 고쳤습니다.",
    ]),
    ("2026-12-06", "키덜트드롭 공개", [
        "레고·피규어·PC 기어 실시간 최저가 검색과 배송비 포함 가격 비교, 찜·장바구니·목표가 알림, 로그인·동기화를 공개했습니다.",
        "이용약관·개인정보처리방침·제휴 고지 문구를 넣었습니다.",
    ]),
]

CL_CSS = """
.cllist{display:grid;gap:10px;margin:0 0 18px}
.cl{display:grid;grid-template-columns:86px minmax(0,1fr);gap:12px;padding:14px 15px;border-radius:14px;background:var(--kd-tile);min-width:0}
.cld{font-size:11.5px;font-weight:800;color:var(--kd-ink);font-variant-numeric:tabular-nums;letter-spacing:-.02em;padding-top:2px;white-space:nowrap}
.clb{min-width:0}
.clb h3{margin:0 0 6px;font-size:13.5px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink)}
.clb ul{margin:0;padding-left:16px}
.clb li{margin:0 0 5px;font-size:12.5px;font-weight:500;line-height:1.68;color:var(--kd-mid);letter-spacing:-.02em;overflow-wrap:anywhere}
.clb li:last-child{margin-bottom:0}
@media(max-width:520px){.cl{grid-template-columns:1fr;gap:4px}.cld{padding-top:0}}
"""


def build_main():
    entries = []
    for date, title, bullets in ENTRIES:
        lis = "".join(f"<li>{b}</li>" for b in bullets)
        entries.append(f'<div class="cl"><div class="cld">{date}</div><div class="clb"><h3>{title}</h3><ul>{lis}</ul></div></div>')
    return f"""
<div class="crumb"><a href="/">홈</a><span class="sep">›</span><span>수정·제보 이력</span></div>
<h1>수정·데이터 보강·제보 반영 이력</h1>
<p class="lead">키덜트드롭이 2026년 12월 6일 공개된 뒤 무엇을 더하고 고치고 보강했는지 날짜별로 적었습니다. 매장·가격·오매칭 제보는 확인 뒤 해당 페이지와 이 이력에 반영합니다.</p>
<div class="stats"><div class="s"><div class="k">공개일</div><div class="v">12-06</div></div><div class="s"><div class="k">가이드</div><div class="v">30편</div></div><div class="s"><div class="k">지도 매장</div><div class="v">1,030곳</div></div><div class="s"><div class="k">최종 갱신</div><div class="v">12-23</div></div></div>
<div class="art">
{chr(10).join(entries)}
<h2>제보·수정 요청</h2>
<p>가격·매장 정보가 다르거나, 상품이 잘못 묶였다고 생각되면 화면의 신고 버튼이나 kidultdrop.kr@gmail.com으로 알려 주세요. 확인한 뒤 수정하거나 내리겠습니다.</p>
<p>제보로 고친 내용은 고친 날짜의 항목에 남깁니다. 오류를 정정할 때는 원래 문장을 조용히 바꾸지 않고, 무엇이 틀렸는지 함께 적습니다.</p>
<div class="linkrow"><a href="/about/">서비스 소개</a><a href="/faq/">자주 묻는 질문</a><a href="/guide/">가이드 전체</a><a href="/terms/">이용약관</a><a href="/privacy/">개인정보처리방침</a></div>
</div>
"""


def main():
    t = open(SHELL, encoding="utf-8").read()
    h = t

    h = re.sub(r"<title>.*?</title>", f"<title>{TITLE}</title>", h, count=1)
    h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{DESC}">', h, count=1)
    h = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{SITE}/changelog/">', h, count=1)
    h = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{TITLE}">', h, count=1)
    h = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{DESC}">', h, count=1)
    h = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{SITE}/changelog/">', h, count=1)
    h = re.sub(r'<meta property="og:image:alt" content="[^"]*">', f'<meta property="og:image:alt" content="{TITLE}">', h, count=1)
    h = re.sub(r'<meta name="twitter:title" content="[^"]*">', f'<meta name="twitter:title" content="{TITLE}">', h, count=1)
    h = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{DESC}">', h, count=1)
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": "수정·데이터 보강·제보 반영 이력",
          "url": f"{SITE}/changelog/", "description": DESC, "inLanguage": "ko-KR",
          "dateModified": TODAY, "isPartOf": {"@type": "WebSite", "name": "키덜트드롭", "url": SITE + "/"}}
    h = re.sub(r'<script type="application/ld\+json">.*?</script>',
               lambda m: '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False, separators=(",", ":")) + "</script>",
               h, count=1)
    if "/* 2026-12-23 CHANGELOG */" not in h:
        h = h.replace("\n</style>", "\n/* 2026-12-23 CHANGELOG */\n" + CL_CSS + "\n</style>", 1)

    a = h.index('<div class="crumb">')
    b = h.index('\n<div class="foot">')
    h = h[:a] + build_main().strip() + h[b:]

    # 푸터 서비스 블록에 changelog 링크
    if 'href="/changelog/"' not in h.split('<div class="foot">')[-1].split('</main>')[0][:4000] or '수정·제보 이력' not in h:
        pass
    h = h.replace('<a href="/faq/">자주 묻는 질문</a><i class="dot">·</i><a href="/guide/">가이드 전체</a>',
                  '<a href="/faq/">자주 묻는 질문</a><i class="dot">·</i><a href="/changelog/">수정·제보 이력</a><i class="dot">·</i><a href="/guide/">가이드 전체</a>')

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w", encoding="utf-8").write(h)

    # about·faq·terms·privacy·가이드 푸터에 changelog 링크
    targets = ["about/index.html", "faq/index.html", "terms/index.html", "privacy/index.html",
               "guide/index.html"] + [os.path.relpath(p, ROOT) for p in glob.glob(os.path.join(ROOT, "guide", "*", "index.html"))]
    changed = 0
    for rel in targets:
        p = os.path.join(ROOT, rel)
        s = open(p, encoding="utf-8").read()
        o = s
        s = s.replace('<a href="/faq/">자주 묻는 질문</a><i class="dot">·</i><a href="/guide/">가이드 전체</a>',
                      '<a href="/faq/">자주 묻는 질문</a><i class="dot">·</i><a href="/changelog/">수정·제보 이력</a><i class="dot">·</i><a href="/guide/">가이드 전체</a>')
        if s != o:
            open(p, "w", encoding="utf-8").write(s)
            changed += 1

    # about 본문 linkrow + faq 본문 링크
    ap = os.path.join(ROOT, "about", "index.html")
    s = open(ap, encoding="utf-8").read()
    if '<div class="linkrow"><a href="/guide/">가이드 전체</a><a href="/changelog/">' not in s:
        s = s.replace('<div class="linkrow"><a href="/guide/">가이드 전체</a><a href="/privacy/">개인정보처리방침</a>',
                      '<div class="linkrow"><a href="/guide/">가이드 전체</a><a href="/changelog/">수정·제보 이력</a><a href="/privacy/">개인정보처리방침</a>')
        open(ap, "w", encoding="utf-8").write(s)
    fp = os.path.join(ROOT, "faq", "index.html")
    s = open(fp, encoding="utf-8").read()
    if '<a href="/changelog/">수정·제보 이력</a>' not in s.split('<div class="art">')[-1].split('</div>')[0]:
        if '계산이 필요하면 도구 모음에서 바로 확인할 수 있습니다.' in s:
            s = s.replace('계산이 필요하면 도구 모음에서 바로 확인할 수 있습니다.',
                          '계산이 필요하면 도구 모음에서 바로 확인할 수 있습니다. 최근 수정·보강 내역은 <a href="/changelog/" style="text-decoration:underline">수정·제보 이력</a>에 날짜별로 정리했습니다.')
            open(fp, "w", encoding="utf-8").write(s)

    # sitemap
    sp = os.path.join(ROOT, "sitemap.xml")
    sm = open(sp, encoding="utf-8").read()
    loc = f"{SITE}/changelog/"
    added = 0
    if f"<loc>{loc}</loc>" not in sm:
        sm = sm.replace("</urlset>",
                        f'  <url>\n    <loc>{loc}</loc>\n    <lastmod>{TODAY}</lastmod>\n'
                        f'    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>\n</urlset>')
        open(sp, "w", encoding="utf-8").write(sm)
        added = 1
    print(f"changelog 생성 · 푸터 링크 {changed}장 · sitemap +{added}")


if __name__ == "__main__":
    main()
