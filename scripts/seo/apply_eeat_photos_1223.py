#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""실물 사진 + 운영자 실전 메모(E-E-A-T) 블록 삽입 (2026-12-23).

승인된 홍보용 실물 사진 4장(img/guide/real-*.jpg, EXIF 제거)을
/about/ 과 관련 가이드 7편에 삽입하고, 전 가이드 끝에 최종 검수일 블록을 붙입니다.

  python3 scripts/seo/apply_eeat_photos_1223.py

사진 파일 자체는 별도로 준비되어 있어야 합니다(EXIF 제거·리사이즈 완료).
가이드 생성기(gen_guides_30_1223.py)를 다시 돌린 뒤에는 이 스크립트도 다시 실행하세요.
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TODAY = "2026-12-23"
MARK = "/* 2026-12-23 EEAT */"
REVIEW_MARK = "최종 검수일:"

CSS = """
/* 2026-12-23 EEAT */
.fig{margin:0;background:var(--kd-tile);border-radius:14px;padding:8px 8px 10px}
.fig img{display:block;width:100%;height:auto;border-radius:10px;background:#ffffff}
.fig figcaption{margin:8px 2px 0;font-size:11.5px;font-weight:500;line-height:1.6;color:var(--kd-sub);letter-spacing:-.02em}
.art figure.fig{margin:18px 0 14px;background:transparent;padding:0}
.art figure.fig img{border-radius:14px;background:var(--kd-tile)}
.memo{background:var(--surface);border:1px solid var(--kd-line);border-radius:14px;padding:13px 14px;margin:0 0 16px}
.memo .mt{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:800;color:var(--kd-ink);letter-spacing:-.01em}
.memo .mt i{font-style:normal;font-size:9.5px;font-weight:800;color:var(--kd-red);background:var(--sale-soft);border-radius:5px;padding:2px 6px;white-space:nowrap}
.memo p{margin:6px 0 0;font-size:12.5px;font-weight:500;line-height:1.72;color:var(--kd-mid)}
.review{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:18px 0 0;padding:10px 12px;border-radius:12px;background:var(--kd-tile);font-size:11.5px;font-weight:600;line-height:1.5;color:var(--kd-sub);letter-spacing:-.02em}
.review b{font-weight:800;color:var(--kd-ink)}
.gal{display:grid;grid-template-columns:1fr;gap:10px;margin:0 0 14px}
@media(min-width:640px){.gal{grid-template-columns:1fr 1fr}}
"""

# slug -> (img, width, height, alt, caption, memo_title, memo_text, anchor_h2)
PHOTOS = {
    "figure-storage-yellowing": (
        "real-figure-shelf.jpg", 1000, 750,
        "흰색 진열장 안에 나란히 세운 5등분의 신부·렘 피규어",
        "흰색 진열장 안에 넣은 5등분의 신부·렘 피규어. 문이 있는 장이라 먼지가 적지만, 습기와 온도는 따로 관리한다.",
        "직접 겪은 운영자 실전 메모 · 진열장 안 습기",
        "진열장 문을 닫아 두면 먼지는 확 줄지만, 장마철에 계속 닫아 두면 안쪽에 습기가 찹니다. 장마다 작은 제습제를 넣고 한 달에 한 번 젖었는지 봅니다. 피규어끼리 간격을 두고 세워 두니 팔과 헤어가 서로 눌리지 않았습니다.",
        "<h2>변색 원인과 대응</h2>",
    ),
    "lego-old-brick-check": (
        "real-starwars-case.jpg", 750, 1000,
        "아크릴 계단 진열대에 올린 레고 스타워즈 미니피규어와 라이트업 광선검",
        "아크릴 계단 진열대에 올린 스타워즈 미니피규어. 발밑·스터드의 LEGO 각인과 흰색 브릭 변색을 사진으로 확인한다.",
        "직접 겪은 운영자 실전 메모 · 미피 각인 확인",
        "직접 모은 스타워즈 미피를 볼 때도 발밑 각인부터 봅니다. 사진이 흐리면 각도를 바꿔 다시 요청하고, 흰색 브릭은 형광등 아래에서 노란기가 도는지 봅니다. 라이트업 광선검처럼 건전지가 들어간 부품은 분리해 보관합니다.",
        "<h2>지금 단종 세트 시세</h2>",
    ),
    "lego-retirement-investing": (
        "real-marvel-shelf.jpg", 1000, 900,
        "2단 선반 위에 진열한 마블 레고 세트",
        "선반 위에 진열한 마블 레고 세트. 단종 세트는 박스와 설명서를 같이 보관해야 중고 시세가 덜 떨어진다.",
        "직접 겪은 운영자 실전 메모 · 박스 보관",
        "마블 세트는 박스를 접지 않고 세워 둡니다. 단종 뒤 중고로 팔 때 박스·설명서가 있으면 값이 10% 안팎 달라지고, 미피가 빠지면 더 크게 떨어집니다. 진열은 하되 직사광선이 드는 창가만 피했습니다.",
        "<h2>웃돈 붙기 전에 확인하는 다섯 가지</h2>",
    ),
    "seoul-gacha-route": (
        "real-gacha-display.jpg", 1000, 750,
        "격기3반 만화책과 체인소맨·귀멸 가챠 피규어가 놓인 책장",
        "책장에 진열한 가챠·소형 피규어. 매장을 돌기 전에 집에 있는 것과 겹치지 않는지 먼저 본다.",
        "직접 겪은 운영자 실전 메모 · 중복 줄이기",
        "홍대·국전을 하루에 다 돌면 같은 캐릭터 중복이 생기기 쉽습니다. 출발 전에 집 책장 사진을 찍어 두고 같은 캐릭터·같은 라인이 이미 있는지 보고 가면 헛걸음이 줄어듭니다.",
        "<h2>용산·국전 — 피규어와 건프라</h2>",
    ),
    "chiikawa-sanrio-fake-check": (
        "real-figure-shelf.jpg", 1000, 750,
        "흰색 진열장 안에 나란히 세운 5등분의 신부·렘 피규어",
        "진열장 안에 넣은 피규어들. 정품은 얼굴 인쇄와 색 비율이 균일하다.",
        "직접 겪은 운영자 실전 메모 · 얼굴 인쇄",
        "직접 모은 피규어도 사진으로 볼 때와 실물이 다릅니다. 얼굴 인쇄가 번졌는지, 좌우 눈 크기가 같은지는 밝은 곳에서 2배 확대 사진으로 봅니다. 캐릭터 인형은 행택과 꼬리표가 가장 남기 쉬운 정품 표시입니다.",
        "<h2>판매자에게 요청할 사진 다섯 장</h2>",
    ),
    "avengers-doomsday-lego": (
        "real-marvel-shelf.jpg", 1000, 900,
        "2단 선반 위에 진열한 마블 레고 세트",
        "선반 위에 진열한 마블 레고 세트. 새 세트를 살 때도 진열 자리를 먼저 비워 둔다.",
        "직접 겪은 운영자 실전 메모 · 마블 세트 진열",
        "마블 세트는 조립해 두면 먼지가 잘 앉습니다. 진열대에 올리기 전에 간격을 정하고 박스는 접지 않습니다. 76345 둠 흉상처럼 흉상형은 책장 한 칸을 통째로 씁니다.",
        "<h2>2027년 1월 1일 마블 레고 7종</h2>",
    ),
    "japan-figure-packing-duty": (
        "real-gacha-display.jpg", 1000, 750,
        "격기3반 만화책과 체인소맨·귀멸 가챠 피규어가 놓인 책장",
        "집 책장에 진열한 가챠·소형 피규어. 여행에서 산 작은 피규어는 포장을 풀기 전에 구성부터 사진으로 남긴다.",
        "직접 겪은 운영자 실전 메모 · 지퍼백 나누기",
        "가챠는 캡슐을 열고 지퍼백에 캐릭터별로 나눠 담으면 캐리어 한 칸을 아낍니다. 박스형 피규어는 의류 사이에 끼우지 말고 기내 가방에 따로 넣습니다. 면세 영수증은 환급 때까지 한 봉투에 모읍니다.",
        "<h2>캐리어 패킹 순서</h2>",
    ),
}

ABOUT_GALLERY = [
    ("real-starwars-case.jpg", 750, 1000, "아크릴 계단 진열대에 올린 레고 스타워즈 미니피규어와 라이트업 광선검",
     "레고 스타워즈 미니피규어를 아크릴 계단 진열대에 올린 모습."),
    ("real-marvel-shelf.jpg", 1000, 750, "2단 선반 위에 진열한 마블 레고 세트",
     "마블 레고 세트를 2단 선반에 진열한 모습."),
    ("real-figure-shelf.jpg", 1000, 750, "흰색 진열장 안에 나란히 세운 5등분의 신부·렘 피규어",
     "진열장 안에 넣은 5등분의 신부·렘 피규어."),
    ("real-gacha-display.jpg", 1000, 750, "격기3반 만화책과 체인소맨·귀멸 가챠 피규어가 놓인 책장",
     "격기3반 만화책과 가챠 피규어를 함께 놓은 책장."),
]

ABOUT_SECTION = """
<h2>운영자가 직접 모은 실물 사진</h2>
<p>가이드의 기준은 직접 레고·피규어·가챠를 모으고 사고팔아 본 경험에서 나옵니다. 아래 사진은 운영자가 직접 찍은 소장품입니다.</p>
<div class="gal">
""" + "".join(
    f'<figure class="fig"><img src="/img/guide/{img}" alt="{alt}" width="{w}" height="{h}" loading="lazy" decoding="async">'
    f'<figcaption>{cap}</figcaption></figure>'
    for img, w, h, alt, cap in ABOUT_GALLERY
) + """
</div>
<div class="memo"><div class="mt"><i>운영자 실전 메모</i> 사진을 찍고 가이드에 쓰는 기준</div>
<p>사진은 화면과 가이드에서만 쓰려고 직접 찍었고, 촬영 위치나 기기 정보(EXIF)는 지웠습니다. 진열대 높이·조명·박스 보관처럼 사진에서 보이는 것만 설명하고, 사진으로 알 수 없는 내용은 추측해 쓰지 않습니다.</p></div>
<div class="review"><span>최종 검수일: <b>2026-12-23</b></span><span>·</span><span>실물 사진 4장 · EXIF 제거</span><span>·</span><span>편집: 키덜트드롭</span></div>
"""


def add_css(s):
    if MARK in s:
        return s
    return s.replace("\n</style>", CSS + "\n</style>", 1)


def review_html(slug, photo=None):
    if photo:
        img = photo[0]
        extra = f"<span>·</span><span>실물 사진: img/guide/{img}</span>"
    else:
        extra = ""
    return (f'<div class="review"><span>최종 검수일: <b>{TODAY}</b></span><span>·</span>'
            f'<span>가격 기준: 배송비 포함 최저가</span>{extra}<span>·</span><span>편집: 키덜트드롭</span></div>')


def figure_html(photo):
    img, w, h, alt, cap, mtitle, mtext, _ = photo
    return (f'<figure class="fig"><img src="/img/guide/{img}" alt="{alt}" width="{w}" height="{h}" '
            f'loading="lazy" decoding="async"><figcaption>{cap}</figcaption></figure>\n'
            f'<div class="memo"><div class="mt"><i>운영자 실전 메모</i> {mtitle.replace("직접 겪은 운영자 실전 메모 · ", "")}</div><p>{mtext}</p></div>\n')


def main():
    guide_dir = os.path.join(ROOT, "guide")
    photo_n = review_n = 0
    for slug in sorted(os.listdir(guide_dir)):
        p = os.path.join(guide_dir, slug, "index.html")
        if not os.path.isfile(p):
            continue
        s = open(p, encoding="utf-8").read()
        orig = s
        s = add_css(s)
        photo = PHOTOS.get(slug)
        if photo and f"/img/guide/{photo[0]}" not in s:
            anchor = photo[7]
            idx = s.find(anchor)
            if idx < 0:
                raise RuntimeError(f"{slug}: anchor 없음 {anchor}")
            s = s[:idx] + figure_html(photo).rstrip("\n") + "\n" + s[idx:]
            photo_n += 1
        if REVIEW_MARK not in s:
            # .art 닫히기 직전에 최종 검수일 블록
            end_mark = '\n</div>\n\n<div class="sec"><div class="sh"><h2>이어서 읽기</h2>'
            idx = s.find(end_mark)
            if idx < 0:
                raise RuntimeError(f"{slug}: 본문 끝 지점을 찾지 못함")
            s = s[:idx] + "\n" + review_html(slug, photo) + s[idx:]
            review_n += 1
        if s != orig:
            open(p, "w", encoding="utf-8").write(s)

    # /about/
    ap = os.path.join(ROOT, "about", "index.html")
    a = open(ap, encoding="utf-8").read()
    if "운영자가 직접 모은 실물 사진" not in a:
        a = add_css(a)
        anchor = "<h2>운영자 정보</h2>"
        idx = a.find(anchor)
        if idx < 0:
            raise RuntimeError("about: 앵커 없음")
        a = a[:idx] + ABOUT_SECTION.strip() + "\n" + a[idx:]
        open(ap, "w", encoding="utf-8").write(a)
    print(f"사진 블록 {photo_n}편 · 최종 검수일 블록 {review_n}편 · about 사진 {len(ABOUT_GALLERY)}장")


if __name__ == "__main__":
    main()
