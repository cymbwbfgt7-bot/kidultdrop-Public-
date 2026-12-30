#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import re, os, html, json
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(ROOT)
REAL=[
 ("lego-5002123-darth-revan-real-check","레고 5002123 다스 레반 미개봉 38만 원, 박스 앞뒤로 정품 확인","로고·품번·봉인선·로트 코드를 실물 사진으로 확인."),
 ("lego-ninjago-70621-70625-collection","레고 닌자고 70621~70625 시간의 지배자 5종 일괄 25만 원","5세트 공식 구성·피스·미니피규어와 중고 매물 기준."),
 ("ichibankuji-masterlise-box-check","이치방쿠지 MASTERLISE 두 박스 실물 비교 — 리카 24만·오바나이 17만","라스트원상·B상 박스 표기와 정품 확인 순서."),
 ("chiikawa-plush-real-photos","치이카와 인형·마스코트 실물 3종 — 하치와레·우사기·모몽가","29,800원 우사기 인형과 치무탄·공주 드레스까지."),
 ("lego-star-wars-75051-75087-collection","레고 스타워즈 75051·75087 단종 2종 — 490피스·370피스","Jedi Scout Fighter와 Anakin's Starfighter 구성."),
 ("pokemon-card-plush-collection","포켓몬 후딘 ex 326/190 SSR 카드와 브케인 인형 보관 기록","슬리브·탑로더 보관과 봉제인형 관리."),
]
ICONS={
 "사기 전에":('#eef1ff','#4b5ce0','<path d="M20.5 3.5 3.7 10.2l6.2 2.4 2.4 6.2 8.2-15.3Z"/><path d="M9.9 12.6l4.9-4.9"/>'),
 "중고·가품":('#fff0f2','#e0325b','<path d="M12 3.6 19 6.5v5.2c0 4.2-2.9 6.9-7 8.7-4.1-1.8-7-4.5-7-8.7V6.5l7-2.9Z"/><path d="M9.1 12.1l2.2 2.2 3.9-4.1"/>'),
 "보관":('#f5f6f8','#475569','<path d="M4 7.5h16v11H4z"/><path d="M4 7.5 12 3l8 4.5"/>'),
}
def card(slug,title,desc,cat,icon=None):
    bg,fg,path=ICONS.get(cat,ICONS["중고·가품"])
    ic=('<span class="gic" style="--g-bg:%s;--g-fg:%s"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg></span>'%(bg,fg,path)) if icon else ''
    return '<a class="gcard" href="/guide/%s/">%s<div class="gt">%s</div><div class="gd">%s</div><div class="gm">실사진 · %s</div></a>'%(slug,ic,html.escape(title),html.escape(desc),cat)

# ── hub ──
p='guide/index.html'; s=open(p,encoding='utf-8').read()
s=s.replace('50편','56편')
# ItemList append
m=re.search(r'<script type="application/ld\+json">(\{"@context":"https://schema.org","@type":"ItemList".*?\})</script>',s,re.S)
if m:
    d=json.loads(m.group(1))
    if len(d['itemListElement'])==50:
        for i,(slug,title,desc) in enumerate(REAL):
            d['itemListElement'].append({"@type":"ListItem","position":51+i,"name":title,"url":"https://kidultdrop.com/guide/%s/"%slug})
    s=s[:m.start(1)]+json.dumps(d,ensure_ascii=False)+s[m.end(1):]
# top block after stats
stats_end=s.index('</div></div>\n<div class="sec">')+len('</div>')
if '실사진으로 먼저 보는 6편' not in s:
    top='<div class="sec"><div class="sh"><h2>실사진으로 먼저 보는 6편</h2><span class="aside">새로 추가 · 2026-12-31</span></div><div class="gcards">'+''.join(card(slug,title,desc,'중고·가품',True) for slug,title,desc in REAL)+'</div></div>\n'
    idx=s.index('<div class="sec"><div class="sh"><h2>먼저 읽으면 좋은 글</h2>')
    s=s[:idx]+top+s[idx:]
# insert cards in category sections
adds={
 '사기 전에':[('chiikawa-plush-real-photos',)+REAL[3][1:]],
 '중고·가품':[REAL[0],REAL[1],REAL[2],REAL[4]],
 '보관':[REAL[5]],
}
for cat,items in adds.items():
    start=s.index('<h2>%s</h2>'%cat)
    end=s.find('<div class="sec">',start+10)
    if end<0: end=s.find('<div class="foot">',start)
    chunk=s[start:end]
    if '/guide/%s/'%items[0][0] in chunk: continue
    # count
    chunk=re.sub(r'(<h2>%s</h2><span class="aside">)(\d+)(편)'%re.escape(cat),lambda mm:mm.group(1)+str(int(mm.group(2))+len(items))+mm.group(3),chunk,1)
    ins=''.join(card(a,b,c,cat) for a,b,c in items)
    pos=chunk.rfind('</div></div>')
    assert pos>0,(cat,pos)
    chunk=chunk[:pos]+ins+chunk[pos:]
    s=s[:start]+chunk+s[end:]
open(p,'w',encoding='utf-8').write(s)

# ── home static editorial block ──
p='index.html'; s=open(p,encoding='utf-8').read()
if 'KD-BETA-EDITORIAL:BEGIN' not in s:
    items=[
      ('lego-5002123-darth-revan-real-check','레고 5002123 다스 레반 미개봉 38만 원 — 박스 앞뒤 정품 확인','앞면 LEGO·STAR WARS·Darth Revan™·7 pcs, 뒷면 5002123·바코드·봉인선을 실물 사진으로 확인.'),
      ('lego-ninjago-70621-70625-collection','레고 닌자고 70621~70625 시간의 지배자 5종 일괄 25만 원','2017년 5세트 1,385피스·16미니피규어 공식 구성과 중고 일괄 매물 확인 순서.'),
      ('ichibankuji-masterlise-box-check','이치방쿠지 MASTERLISE 실물 두 박스 — 리카 24만·오바나이 17만','라스트원상 覚醒ver.와 B상 박스 표기, 정품 스티커·봉인 확인법 비교.'),
      ('chiikawa-plush-real-photos','치이카와 인형·마스코트 실물 3종 — 하치와레·우사기·모몽가','미개봉 마스코트 3종, 29,800원 우사기 말 탈 인형, 치무탄·공주 드레스 실물.'),
      ('lego-star-wars-75051-75087-collection','레고 스타워즈 75051·75087 단종 2종 — 490피스·370피스','Jedi Scout Fighter와 Anakin\'s Custom Jedi Starfighter 구성·미니피규어 정리.'),
      ('pokemon-card-plush-collection','포켓몬 후딘 ex 326/190 SSR 카드와 브케인 인형 보관 기록','한글판 후딘 ex 슬리브 상태와 브케인 봉제인형 관리, 탑로더 보관.'),
      ('../spot/kuji-seoul/','서울 이치방쿠지 취급 매장 61곳 — 권역별 지도·영업시간','홍대 31곳·신도림 9곳·서초 6곳 등 서울 취급 매장과 실제 등록 영업시간.'),
      ('../spot/late-night/','밤 10시 이후·자정·24시간 심야 매장 71곳','영업시간이 등록된 전국 매장 중 22시 이후 영업 매장만 지역별로 정리.'),
      ('../cal/jan-2027-summary/','2027년 1월 가챠·이치방쿠지·산리오 발매 요약','1월 관련 17건을 날짜별로. 일본 발매 기준과 일자 미정 항목 구분.'),
    ]
    links=''.join('<a href="/guide/%s/" style="display:block;padding:9px 0;border-top:1px solid var(--line,#eceef2);text-decoration:none;"><strong style="display:block;font-size:12.5px;font-weight:800;letter-spacing:-.02em;color:var(--text,#191f28);line-height:1.45;">%s</strong><span style="display:block;margin-top:2px;font-size:11px;font-weight:500;line-height:1.55;color:var(--muted,#64707d);">%s</span></a>'%(u,html.escape(t),html.escape(d)) if not u.startswith('../') else '<a href="/%s/" style="display:block;padding:9px 0;border-top:1px solid var(--line,#eceef2);text-decoration:none;"><strong style="display:block;font-size:12.5px;font-weight:800;letter-spacing:-.02em;color:var(--text,#191f28);line-height:1.45;">%s</strong><span style="display:block;margin-top:2px;font-size:11px;font-weight:500;line-height:1.55;color:var(--muted,#64707d);">%s</span></a>'%(u.replace('../',''),html.escape(t),html.escape(d)) for u,t,d in items)
    block='''  <!-- KD-BETA-EDITORIAL:BEGIN -->
  <!-- 홈 정적 편집 섹션(2026-12-31): JS 꺼진 크롤러도 최신 실사진 가이드·리포트·운영 정보를 읽을 수 있습니다. -->
  <section class="kd-editorial" aria-labelledby="kdEdTitle" style="margin:26px 0 6px;padding:4px 2px 10px;border-top:1px solid var(--line,#eceef2);">
    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:14px 0 4px;">
      <h2 id="kdEdTitle" style="margin:0;font-size:15px;font-weight:850;letter-spacing:-.03em;color:var(--text,#111);">최근 정리한 가이드·리포트</h2>
      <span style="flex:0 0 auto;font-size:10.5px;font-weight:600;color:var(--muted,#64707d);">2026-12-31 갱신</span>
    </div>
    <p style="margin:0 0 2px;font-size:11.5px;font-weight:500;line-height:1.65;color:var(--muted,#64707d);">가격 비교 기준과 실사진 후기, 여성 키덜트를 위한 매장·일정 요약을 직접 확인한 내용만 적습니다.</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:0 22px;">LINKITEMS</div>
    <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line,#eceef2);display:flex;flex-wrap:wrap;gap:6px 12px;font-size:11px;font-weight:650;line-height:1.6;">
      <span style="color:var(--muted,#64707d);">운영: 키덜트드롭</span>
      <a href="/about/" style="color:var(--muted,#64707d);text-decoration:underline;">서비스 소개</a>
      <a href="/guide/price-data-method/" style="color:var(--muted,#64707d);text-decoration:underline;">가격 데이터 방법</a>
      <a href="/spot/hongdae/" style="color:var(--muted,#64707d);text-decoration:underline;">홍대 가챠샵 지도</a>
      <a href="/spot/seongsu/" style="color:var(--muted,#64707d);text-decoration:underline;">성수 가챠샵 지도</a>
    </div>
  </section>
  <!-- KD-BETA-EDITORIAL:END -->
'''.replace('LINKITEMS',links)
    marker='  <!-- KD-HOME-SUMMARY:END -->\n'
    assert marker in s
    s=s.replace(marker, marker+block,1)
# guide counts
s=s.replace('필요한 기준을 50편으로 정리','필요한 기준을 56편으로 정리').replace('가이드 50편','가이드 56편')
open(p,'w',encoding='utf-8').write(s)

for p in ['about/index.html','faq/index.html','terms/index.html']:
    s=open(p,encoding='utf-8').read().replace('가이드 50편','가이드 56편').replace('>50편<','>56편<')
    open(p,'w',encoding='utf-8').write(s)
print('ok')
