# -*- coding: utf-8 -*-
"""4라운드 실사진 가이드 6편 — 매거진형 배치(사진 먼저·1줄 메타·짧은 리드·keep-all 가독성) + 폴리백 정정."""
import re

BASE = 'guide/'
GUIDES = {
 'lego-5002123-darth-revan-real-check': {
   'lead': "미개봉 5002123 다스 레반을 380,000원에 샀습니다. 폴리백 앞뒷면의 로고·품번·바코드·열봉인선으로 정품 여부를 확인한 기록입니다.",
 },
 'lego-ninjago-70621-70625-collection': {
   'lead': "2017년 닌자고 ‘시간의 지배자’ 5세트가 중고 일괄 250,000원에 나왔습니다. 세트별 구성과 단종 미니피규어를 먼저 대조했습니다.",
 },
 'ichibankuji-masterlise-box-check': {
   'lead': "리카 覚醒ver. 미개봉 240,000원, 오바나이 B상 미개봉 170,000원. 두 MASTERLISE 박스의 표기와 정품 확인 순서를 나란히 정리했습니다.",
 },
 'chiikawa-plush-real-photos': {
   'lead': "미개봉 마스코트 3종, 29,800원 우사기 말 탈 인형, 치무탄과 하치와레 공주 드레스를 실물로 비교했습니다. 행택·각인·박음질로 정품을 가르는 기준도 함께 적었습니다.",
 },
 'lego-star-wars-75051-75087-collection': {
   'lead': "2014년 75051(490피스)과 2015년 75087(370피스), 단종 스타워즈 세트 두 종입니다. 공식 구성과 미니피규어, 박스 상태를 보는 순서를 정리했습니다.",
 },
 'pokemon-card-plush-collection': {
   'lead': "한글판 후딘 ex(HP 310, sv4a 326/190 SSR)와 브케인 봉제인형입니다. 카드와 인형을 나눠서 보관하는 기준을 정리했습니다.",
 },
}

REVAN_FIX = [
 ("레고 5002123 다스 레반 미개봉 38만 원, 박스 앞뒤로 정품 확인", "레고 5002123 다스 레반 미개봉 38만 원, 폴리백 앞뒷면으로 정품 확인"),
 ("미개봉 레고 5002123 다스 레반의 앞뒤 박스 사진으로 로고·품번·봉인선·로트 코드를 확인한 기록입니다.", "미개봉 레고 5002123 다스 레반의 폴리백 앞뒷면 사진으로 로고·품번·봉인선·로트 코드를 확인한 기록입니다."),
 ('<p class="intro">결론부터 말하면 앞면의 <b>LEGO·STAR WARS·Ages 6+·Darth Revan™·7 pcs</b>, 뒷면의 <b>5002123·Item 6064110·바코드 6 73419 21456 8</b>이 한 세트로 맞습니다. 여기에 가운데 열봉인선과 모서리 재포장 흔적을 보면 개봉 후 다시 붙인 박스인지 가늠할 수 있습니다.</p>',
  '<p>앞면의 LEGO·STAR WARS·Ages 6+·Darth Revan™·7 pcs와 뒷면의 5002123·Item 6064110·바코드 6 73419 21456 8이 한 세트로 맞습니다. 가운데 <b>열봉인선</b>과 모서리 흔적을 보면 다시 붙인 폴리백인지 가늠할 수 있습니다.</p>'),
 ("같은 매물을 살 때 박스에서 무엇을 먼저 봐야 하는지", "같은 매물을 살 때 폴리백에서 무엇을 먼저 봐야 하는지"),
 ("다른 세트의 박스입니다", "다른 세트의 폴리백입니다"),
 ("잉크가 아니라 박스지가 볼록하게 눌린 느낌이어야 합니다.", "잉크가 아니라 폴리백 표면이 볼록하게 눌린 느낌이어야 합니다."),
 ('alt="레고 스타워즈 5002123 다스 레반 미개봉 박스 앞면"', 'alt="레고 스타워즈 5002123 다스 레반 미개봉 폴리백 앞면"'),
 ("38만 원에 산 미개봉 박스", "38만 원에 산 미개봉 폴리백"),
 ("미개봉 프리미엄은 박스 모서리와 봉인선이 결정하므로", "미개봉 프리미엄은 폴리백 모서리와 열봉인선이 결정하므로"),
 ("2014년 배포판 박스 바코드", "2014년 배포판 폴리백 바코드"),
 ("한국 유통 박스 확인", "한국 유통 폴리백 확인"),
 ('alt="레고 스타워즈 5002123 다스 레반 미개봉 박스 뒷면"', 'alt="레고 스타워즈 5002123 다스 레반 미개봉 폴리백 뒷면"'),
 ("세트 번호와 바코드가 같은 박스인지", "세트 번호와 바코드가 같은 폴리백인지"),
 ("박스 하나만 보고 판단하지 말고 앞면 품번과 뒷면 품번을 같이 찍어 두세요.", "한쪽 면만 보고 판단하지 말고 앞면 품번과 뒷면 품번을 같이 찍어 두세요."),
 ("박스 무게가 비정상적으로 가볍거나", "폴리백 무게가 비정상적으로 가볍거나"),
 ("판매자가 “박스만”, “피규어 단품”이라고 하는데", "판매자가 “빈 폴리백만”, “피규어 단품”이라고 하는데"),
 ("미개봉 박스는 손상 없이 받는 것이 가장 중요합니다. 받자마자 <b>개봉 영상 한 번에 찍기</b>로 택배 상자·봉인선·박스 모서리를 남겨 두면", "미개봉 폴리백은 손상 없이 받는 것이 가장 중요합니다. 받자마자 <b>개봉 영상 한 번에 찍기</b>로 택배 상자·열봉인선·폴리백 모서리를 남겨 두면"),
 ("박스를 열기 전에는 봉투를 꺼내지 않는 것이 좋습니다.", "폴리백을 뜯기 전에는 부품을 꺼내지 않는 것이 좋습니다."),
 ("다스 레반은 2014년 세트라 박스 자체가 오래됩니다. 직사광선은 박스 색을 바래게 하고 습기는 종이를 휘게 하므로,", "다스 레반은 2014년 세트라 폴리백 인쇄가 오래됩니다. 직사광선은 색을 바래게 하고 습기는 봉투를 눅눅하게 하므로,"),
 ("미니피규어 자체가 희귀해 박스가 없어도 값이 붙지만, 미개봉은 박스 상태가 가격의 절반을 좌우합니다.", "미니피규어 자체가 희귀해 폴리백이 없어도 값이 붙지만, 미개봉은 폴리백 상태가 가격의 절반을 좌우합니다."),
 ("박스 상태에 따라 차이가 커서", "폴리백 상태에 따라 차이가 커서"),
 ("박스가 아니라 봉투만 있으면 가품인가요?", "폴리백이 아니라 부품만 있으면 가품인가요?"),
 ("아니요. 정품이라도 박스를 버린 경우가 많습니다. 다만 5002123은 미개봉 프리미엄이 커서 박스가 없는 세트는 같은 가격을 주면 안 되고", "아니요. 정품이라도 폴리백을 버린 경우가 많습니다. 다만 5002123은 미개봉 프리미엄이 커서 폴리백이 없는 세트는 같은 가격을 주면 안 되고"),
 ("다시 붙인 박스는 두 줄이거나", "다시 붙인 폴리백은 두 줄이거나"),
]

CSS_ADD = '''
html,body{letter-spacing:-0.015em;font-variant-numeric:normal;font-feature-settings:normal}
.art,.art *,.crumb,h1,.meta,figure.fig figcaption{letter-spacing:-0.015em;font-feature-settings:normal;font-variant-numeric:normal}
.art{max-width:700px}
.crumb{padding:16px 0 10px;gap:6px}
h1{margin:0 0 10px;font-size:23px;line-height:1.36;font-weight:800;letter-spacing:-0.02em;word-break:keep-all;text-wrap:pretty}
.kd-byline{margin:0 0 12px;gap:6px;font-size:12px;line-height:1.5}
.lead{display:block;-webkit-line-clamp:unset;overflow:visible;margin:0 0 16px;font-size:15px;line-height:1.66;font-weight:500;color:#3f4a57;letter-spacing:-0.015em;word-break:keep-all;text-wrap:pretty}
figure.fig.fig-lead{max-width:700px;margin:0 0 26px;padding:0;background:transparent}
figure.fig.fig-lead img{display:block;width:100%;height:auto;border-radius:14px;background:#f5f6f8}
figure.fig.fig-lead figcaption{margin:9px 2px 0;font-size:12px;font-weight:500;line-height:1.6;color:#64707d}
.art p{margin:0 0 16px;font-size:14.5px;line-height:1.78;font-weight:450;color:#3f4a57;word-break:keep-all;text-wrap:pretty}
.art .intro{font-size:15px;line-height:1.78;font-weight:500;color:#191f28;margin:0 0 16px}
.art .intro b{font-weight:700;color:#191f28}
.art h2{margin:40px 0 12px;font-size:19px;line-height:1.38;font-weight:800;letter-spacing:-0.02em;color:#191f28;word-break:keep-all}
.art h3{margin:28px 0 10px;font-size:15px;font-weight:800;letter-spacing:-0.015em;word-break:keep-all}
.art ul,.art ol{margin:0 0 18px;padding-left:20px}
.art li{margin:0 0 8px;font-size:14px;line-height:1.7;word-break:keep-all}
.art b{font-weight:700;color:#191f28}
.art .onesum{font-size:13.5px;font-weight:500;line-height:1.7;color:#3f4a57;word-break:keep-all}
.art .onesum b{font-weight:700;color:#191f28}
.art .tblwrap{margin:0 0 18px;border:1px solid #e9ecf0;border-radius:12px}
.art .tbl th{font-size:11.5px;padding:11px 10px;letter-spacing:-0.015em;background:#f7f8fa;word-break:keep-all}
.art .tbl td{font-size:13px;padding:11px 10px;line-height:1.55;letter-spacing:-0.015em;word-break:keep-all}
.art .note{border-radius:12px;padding:15px 16px;margin:22px 0 18px}
.art .note p{font-size:13px;line-height:1.72;margin:6px 0 0}
.art .faq summary{font-size:14px;padding:16px 15px;line-height:1.5;letter-spacing:-0.015em;word-break:keep-all}
.art .faq .a{font-size:13.5px;line-height:1.72;padding:0 15px 16px;word-break:keep-all}
.art .chk li{font-size:14px;line-height:1.7;margin:0 0 8px}
.art .linkrow{gap:8px;margin:22px 0 0}
.art .memo{border-radius:12px;padding:15px 16px;margin:22px 0 18px}
.art .memo p{font-size:13px;line-height:1.72}
.art figcaption{font-size:12px;line-height:1.6;color:#64707d;margin-top:8px;word-break:keep-all}
.art .review{font-size:11.5px;margin-top:26px;padding-top:16px;border-top:1px solid #eceef2;color:#64707d;line-height:1.7;background:transparent;border-radius:0}
@media(max-width:640px){.art h2{margin-top:34px;font-size:18px}.art p{font-size:14px;line-height:1.78}h1{font-size:22px;line-height:1.36}}
'''

ratio = re.compile(r'(\d[\d,~]*(?:\s?(?:만|천|억))?)\s+(원|곳|장|개|명|분|피스|엔)(?![가-힣])')

total = 0
for slug, cfg in GUIDES.items():
    P = BASE + slug + '/index.html'
    s = open(P, encoding='utf-8').read()
    orig = s

    if slug == 'lego-5002123-darth-revan-real-check':
        for a, b in REVAN_FIX:
            if a not in s:
                print('!! MISSING revan fix:', a[:50])
            s = s.replace(a, b)

    m_h1 = re.search(r'<h1>(.*?)</h1>', s, re.S)
    i_h1_end = m_h1.end()
    i_art = s.index('<div class="art">')
    i_sec = s.index('<div class="sec">', i_art)
    head_seg = s[i_h1_end:i_art]
    assert '<div class="meta">' in head_seg and 'kd-byline' in head_seg and 'class="lead"' in head_seg

    m_cnt = re.search(r'실물 사진 (\d+)장', s)
    cnt = int(m_cnt.group(1))

    art_html = s[i_art + len('<div class="art">'):i_sec]
    assert art_html.rstrip().endswith('</div>')
    art_inner = art_html.rstrip()[:-len('</div>')]

    m_fig = re.search(r'<figure class="fig">.*?</figure>', art_inner, re.S)
    assert m_fig, slug
    fig = m_fig.group(0)
    art_inner2 = (art_inner[:m_fig.start()] + art_inner[m_fig.end():]).lstrip('\n')
    fig_hero = fig.replace('<figure class="fig">', '<figure class="fig fig-lead">', 1)

    new_seg = ('\n<div class="kd-byline kd-byline--photo"><span class="kd-tag">직접 촬영·검수</span><span>2026-12-31</span><span>·</span><span>실물 사진 <b>' + str(cnt) + '장</b></span></div>\n'
               + '<p class="lead">' + cfg['lead'] + '</p>\n'
               + fig_hero + '\n')
    s2 = s[:i_h1_end] + new_seg + '<div class="art">' + art_inner2 + '</div>' + s[i_sec:]

    # 스타일 블록 2 교체
    blocks = list(re.finditer(r'<style[^>]*>(.*?)</style>', s2, re.S))
    assert len(blocks) == 2, slug
    b2 = blocks[1]
    s2 = s2[:b2.start(1)] + CSS_ADD + s2[b2.end(1):]

    # 숫자+단위 줄바꿈 방지 (본문 영역만)
    m_main = re.search(r'<main class="wrap">', s2)
    head = s2[:m_main.end()]; tail = s2[m_main.end():]
    tail = ratio.sub(lambda m: m.group(1) + '&nbsp;' + m.group(2), tail)
    s2 = head + tail

    open(P, 'w', encoding='utf-8').write(s2)
    total += 1
    print('patched', slug, len(orig), '->', len(s2), 'photos', cnt, 'figs', len(re.findall(r'<figure class="fig', s2)))

# 다른 페이지의 옛 제목 문구 갱신
OLD_T = "레고 5002123 다스 레반 미개봉 38만 원, 박스 앞뒤로 정품 확인"
NEW_T = "레고 5002123 다스 레반 미개봉 38만 원, 폴리백 앞뒷면으로 정품 확인"
for rel in ['llms.txt', 'llms-full.txt', 'guide/index.html', 'index.html', 'about/index.html']:
    s = open(rel, encoding='utf-8').read()
    n = s.count(OLD_T)
    if n:
        s = s.replace(OLD_T, NEW_T)
        open(rel, 'w', encoding='utf-8').write(s)
    print('title ref', rel, n)
print('guides done', total)
