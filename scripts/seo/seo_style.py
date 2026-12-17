# -*- coding: utf-8 -*-
"""SEO 랜딩 페이지의 스타일시트.

색·타이포·여백은 work/brickdrop/index.html 의 실제 CSS(2026.12 화이트 커머스 레이어)에서
그대로 가져왔습니다. 값을 여기서 임의로 만들지 말고, 바꿀 일이 있으면 index.html 을 먼저 보고
같은 숫자로 맞춥니다.

  --kd-bg #ffffff · --kd-tile #f5f6f8 · --kd-chip #f2f4f6 · --kd-line #f0f1f3
  --kd-ink #191f28 · --kd-mid #3f4a57 · --kd-sub #64707d · --kd-red #f04452
  폰트 "Pretendard Variable" / letter-spacing -0.02em / tabular-nums
"""

CSS = """
:root{
  --bg:#ffffff;--surface:#ffffff;--surface-2:#f5f6f8;
  --text:#111111;--muted:#71717a;--line:#eceef2;
  --sale:#ef4444;--sale-soft:rgba(239,68,68,.07);
  --green:#15803d;--green-soft:rgba(21,128,61,.07);
  --amber:#b45309;--amber-soft:rgba(180,83,9,.1);
  --accent:#111111;--accent-soft:rgba(17,17,17,.05);
  --cta:#111111;--cta-text:#ffffff;
  --kd-bg:#ffffff;--kd-tile:#f5f6f8;--kd-chip:#f2f4f6;--kd-line:#f0f1f3;
  --kd-ink:#191f28;--kd-mid:#3f4a57;--kd-sub:#64707d;--kd-red:#f04452;
  --soft-text:#64707d;
  --radius-card:14px;
  --shadow:0 1px 2px rgba(17,24,39,.04),0 10px 24px rgba(17,24,39,.06);
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:0;background:var(--kd-bg);color:var(--kd-ink);
  font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,sans-serif;
  font-feature-settings:"tnum" 1;letter-spacing:-.02em;-webkit-font-smoothing:antialiased;
  max-width:100%;overflow-x:clip}
a{color:inherit;text-decoration:none}
img{max-width:100%}
.wrap{max-width:1000px;margin:0 auto;padding:0 16px 64px}

/* ---- 상단바 (index.html .topbar / .brand h1 / .theme-btn) ---- */
.topbar{position:sticky;top:0;z-index:40;background:#ffffff;border-bottom:1px solid var(--kd-line)}
.topbar .in{max-width:1000px;margin:0 auto;padding:10px 16px;display:flex;align-items:center;gap:10px}
.brand{display:inline-flex;align-items:baseline;font-size:20px;line-height:1.12;font-weight:900;letter-spacing:-.04em;color:var(--kd-ink);white-space:nowrap}
.brand span{color:#f04452;margin-left:-.3em;letter-spacing:0}
.nav{display:flex;gap:18px;margin-left:auto;font-size:13px;font-weight:600;color:var(--kd-sub);white-space:nowrap}
.nav a:hover{color:var(--kd-ink)}
.nav .on{color:var(--kd-ink);font-weight:800}
.cta{height:32px;display:inline-flex;align-items:center;padding:0 11px;border-radius:9px;
  background:var(--kd-ink);color:#ffffff;font-size:11.5px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}
.tabrow{display:none}

/* ---- 브레드크럼 · 제목 (index.html .auth-title / .auth-desc) ---- */
.crumb{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:18px 0 8px;
  font-size:11px;font-weight:500;color:var(--kd-sub);letter-spacing:-.01em}
.crumb a{color:var(--kd-sub)}
.crumb .sep{color:#d9dde3}
h1{margin:0 0 6px;font-size:20px;font-weight:800;letter-spacing:-.04em;line-height:1.35;color:var(--kd-ink)}
.lead{margin:0 0 16px;font-size:13px;font-weight:500;line-height:1.6;color:var(--muted);
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}

/* ---- 핵심 숫자 (index.html .adp-metrics) ---- */
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:1px;
  background:var(--kd-line);border:1px solid var(--kd-line);border-radius:14px;overflow:hidden;margin:0 0 14px}
.stats .s{background:var(--surface);padding:11px 12px 10px;min-width:0}
.stats .k{font-size:10px;font-weight:600;color:var(--kd-sub);letter-spacing:-.01em;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stats .v{margin-top:3px;font-size:15px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink);
  font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stats .v small{font-size:10.5px;font-weight:700;color:var(--kd-sub);margin-left:1px}

/* ---- 칩 (index.html .subchip) ---- */
.chips{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 4px}
.chip{background:var(--kd-tile);color:var(--kd-mid);border-radius:999px;padding:6px 12px;
  font-size:12.5px;font-weight:600;letter-spacing:-.02em;white-space:nowrap}
.chip b{font-weight:700;color:var(--kd-ink)}

/* ---- 섹션 (index.html .sec-title / .sec-sub) ---- */
.sec{margin:28px 0 0}
.sh{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 0 10px}
.sh h2{margin:0}
h2{margin:0 0 8px;font-size:16px;font-weight:800;letter-spacing:-.04em;color:var(--kd-ink)}
h2 i{font-style:normal;font-variant-numeric:tabular-nums}
h3{margin:16px 0 6px;font-size:13.5px;font-weight:800;letter-spacing:-.02em}
.aside{flex:0 0 auto;font-size:12px;font-weight:700;color:var(--soft-text);letter-spacing:-.02em;white-space:nowrap}
.cap{margin:10px 0 0;font-size:11px;font-weight:500;line-height:1.6;color:var(--kd-sub)}

/* ---- 매장 카드 (index.html .mall-row / .kdc-title / .card-act) ---- */
.shops{list-style:none;margin:0;padding:0;display:grid;gap:10px;grid-template-columns:1fr}
.shop{background:var(--kd-tile);border-radius:14px;padding:14px 15px;min-width:0}
.shop-h{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.shop-name{font-size:14px;font-weight:700;line-height:1.38;letter-spacing:-.035em;color:var(--kd-ink);min-width:0;overflow-wrap:anywhere}
.badge{display:inline-block;margin-left:6px;vertical-align:1px;font-size:10px;font-weight:700;
  padding:2px 6px;border-radius:5px;background:var(--kd-bg);color:var(--kd-sub);letter-spacing:-.01em;white-space:nowrap}
.rate{flex:0 0 auto;font-size:10.5px;font-weight:700;color:var(--amber);letter-spacing:-.01em;padding-top:2px}
.shop-meta{margin-top:5px;font-size:11.5px;font-weight:500;line-height:1.5;color:var(--kd-mid);overflow-wrap:anywhere}
.shop-meta .kind{color:var(--kd-sub)}
.shop-addr{margin-top:2px;font-size:11.5px;font-weight:500;line-height:1.5;color:var(--kd-sub);overflow-wrap:anywhere}
/* 매장 카드 액션 — 1단: 같은 장르 '온라인 최저가'(풀폭) / 2단: 지도·전화·매장정보 2열 그리드.
   버튼이 3개든 4개든 좌우 끝선과 높이가 같은 자리에 떨어지게 그리드로 고정했습니다(2026-12-16). */
.shop-act{display:grid;gap:6px;margin-top:12px}
.shop-act .low{height:40px;display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:0 13px;border-radius:10px;border:1px solid #dfe3e8;background:var(--surface);
  color:var(--kd-ink);font-size:12.5px;font-weight:800;letter-spacing:-.02em}
.shop-act .low .t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.shop-act .low .ar{flex:0 0 auto;font-size:14px;font-weight:700;line-height:1;opacity:.5}
.shop-act .low:hover{border-color:var(--kd-ink)}
.shop-act-g{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.shop-act-g a{height:34px;min-width:0;display:flex;align-items:center;justify-content:center;
  padding:0 8px;border-radius:10px;border:1px solid var(--kd-line);background:var(--surface);
  color:var(--kd-mid);font-size:11.5px;font-weight:700;letter-spacing:-.02em;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.shop-act-g a:last-child:nth-child(odd){grid-column:1 / -1}
.shop-act-g a:hover{color:var(--kd-ink);border-color:#dfe3e8}

/* ---- CTA 카드 ---- */
.ctacard{display:flex;align-items:center;gap:12px;background:var(--kd-tile);border-radius:14px;padding:16px;margin:20px 0 0}
.ctacard .t{font-size:13.5px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink)}
.ctacard .d{margin-top:2px;font-size:11.5px;font-weight:500;color:var(--kd-sub);line-height:1.45}
.ctacard .b{margin-left:auto;flex:0 0 auto;height:40px;display:inline-flex;align-items:center;
  padding:0 14px;border-radius:12px;background:var(--kd-ink);color:#ffffff;font-size:12.5px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}

/* ---- 본문 글 ---- */
.prose{max-width:720px}
.prose p{margin:0 0 12px;font-size:13.5px;font-weight:500;line-height:1.78;color:var(--kd-mid)}
.steps{margin:0;padding:0;list-style:none;counter-reset:st;max-width:720px}
.steps li{counter-increment:st;position:relative;padding:0 0 0 29px;margin:0 0 10px;
  font-size:13px;font-weight:500;line-height:1.65;color:var(--kd-mid)}
.steps li::before{content:counter(st);position:absolute;left:0;top:1px;width:18px;height:18px;border-radius:7px;
  background:var(--kd-tile);color:var(--kd-ink);font-size:10.5px;font-weight:800;display:flex;align-items:center;justify-content:center}
.tips{margin:0;padding:0;list-style:none;max-width:720px}
.tips li{position:relative;padding:0 0 0 11px;margin:0 0 8px;font-size:13px;font-weight:500;line-height:1.65;color:var(--kd-mid)}
.tips li::before{content:"";position:absolute;left:1px;top:8px;width:3px;height:3px;border-radius:50%;background:#c9ced3}
.tips li b{font-weight:700;color:var(--kd-ink)}

/* ---- 2026-12-17 구글봇·얇은 페지지 대응 — 상품·매장 고유 해설 문단 ---- */
.story{max-width:720px;margin:0 0 12px;padding:12px 13px;background:var(--kd-tile);border-radius:12px}
.story p{margin:0 0 9px;font-size:13px;font-weight:500;line-height:1.72;color:var(--kd-mid)}
.story p:last-child{margin-bottom:0}
.chk{margin:0;padding:0;list-style:none;max-width:720px}
.chk li{position:relative;padding:9px 12px 9px 30px;margin:0 0 6px;border:1px solid var(--kd-line);border-radius:10px;
  font-size:12.5px;font-weight:600;line-height:1.55;color:var(--kd-ink);letter-spacing:-.02em;overflow-wrap:anywhere}
.chk li::before{content:"✓";position:absolute;left:11px;top:9px;font-size:12px;font-weight:800;color:var(--kd-red)}

/* ---- 제품 히어로 (index.html .dimg / .detail-title / .kidult-tag / .detail-sub) ---- */
.phero{display:flex;gap:12px;align-items:center;background:var(--kd-tile);border-radius:14px;padding:12px;margin:0 0 10px}
.phero img{flex:0 0 auto;width:88px;height:88px;border-radius:10px;object-fit:contain;background:#ffffff}
.phero .t{margin-top:4px;font-size:15px;font-weight:700;line-height:1.4;letter-spacing:-.03em;color:var(--kd-ink);overflow-wrap:anywhere}
.phero .g{display:inline-block;font-size:10px;font-weight:700;padding:2px 6px;border-radius:5px;
  background:var(--kd-bg);color:var(--kd-sub);letter-spacing:-.01em}
.phero .sp{margin-top:5px;font-size:11.5px;font-weight:500;line-height:1.5;color:var(--kd-sub);
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}

/* ---- 최저가 박스 (index.html .detail-price) ---- */
.pricebox{background:var(--kd-tile);border-radius:14px;padding:14px;margin:0 0 8px}
.pb-top{display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
.pb-k{font-size:11.5px;font-weight:700;color:var(--kd-sub);letter-spacing:-.02em}
.pb-v{margin-top:2px;font-size:23px;font-weight:800;letter-spacing:-.035em;line-height:1.15;
  color:var(--kd-ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.pb-v small{font-size:15px;font-weight:800;margin-left:1px}
.pb-sub{margin-top:4px;font-size:11.5px;font-weight:500;color:var(--kd-sub)}
.pb-side{flex:0 0 auto;text-align:right;font-size:11px;font-weight:500;line-height:1.65;color:var(--kd-sub);padding-bottom:2px}
.pb-side b{font-weight:800;color:var(--kd-ink);font-variant-numeric:tabular-nums}
.pb-side .diff{font-weight:800;color:var(--kd-red);font-variant-numeric:tabular-nums}
.btn{margin-top:12px;height:52px;display:flex;align-items:center;justify-content:center;
  border-radius:10px;background:var(--cta);color:var(--cta-text);
  font-size:15.5px;font-weight:800;letter-spacing:-.02em}
.btn:active{opacity:.86}
/* ---- 지도 딥링크 CTA (index.html .btn 크기·검정 반전은 그대로) ---- */
.btn.map{margin:14px 0 0;height:50px;justify-content:space-between;padding:0 18px;gap:10px}
.btn.map span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.btn.map .ar{flex:0 0 auto;font-size:16px;font-weight:700;line-height:1;opacity:.92}
/* ---- 매장 페이지 CTA 위계 — 위: 같은 장르 '온라인 최저가'(검정 메인) / 아래: 지도 위치(연한 보조).
    매출 출구인 최저가 비교를 메인으로 올리고 지도는 보조로 내렸습니다(2026-12-16 사용자 확정). ---- */
.cta-stack{display:grid;gap:6px;margin:14px 0 0}
.cta-stack .btn{margin:0;height:50px;justify-content:space-between;padding:0 18px;gap:10px}
.cta-stack .btn>span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cta-stack .btn .ar{flex:0 0 auto;font-weight:700;line-height:1}
.cta-stack .btn.low{background:var(--cta);color:var(--cta-text);font-size:15.5px}
.cta-stack .btn.low .ar{font-size:16px;opacity:.92}
.cta-stack .btn.map{background:var(--kd-tile);color:var(--kd-ink);border:1px solid var(--kd-line);font-size:14px}
.cta-stack .btn.map .ar{font-size:15px;opacity:.6}

/* ---- 판매처 리스트 (index.html .mall-row · .best) ---- */
.malls{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.mall{display:flex;align-items:center;gap:10px;padding:13px 14px;border-radius:14px;background:var(--kd-tile);color:var(--text)}
.rk{flex:0 0 13px;font-size:11px;font-weight:800;color:var(--kd-sub);text-align:center;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.mm{min-width:0;flex:1 1 auto}
.mn{display:flex;align-items:center;gap:5px;font-size:12.5px;font-weight:700;letter-spacing:-.02em;color:var(--kd-ink);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mn .best-tag{flex:0 0 auto;font-size:9.5px;font-weight:700;padding:2px 5px;border-radius:4px;
  background:var(--sale-soft);color:var(--kd-red);letter-spacing:-.01em}
.ds{margin-top:1px;font-size:10.5px;font-weight:500;color:var(--kd-sub);letter-spacing:-.01em}
.ds .free{color:var(--green);font-weight:700}
.mp{flex:0 0 auto;font-size:13px;font-weight:800;letter-spacing:-.02em;color:var(--kd-ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.go{flex:0 0 auto;height:26px;display:inline-flex;align-items:center;padding:0 9px;border-radius:6px;
  background:#ffffff;color:var(--kd-mid);font-size:10.5px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}
.mall.best{background:var(--text);color:#ffffff}
.mall.best .rk{color:rgba(255,255,255,.6)}
.mall.best .mn{color:#ffffff}
.mall.best .mn .best-tag{background:transparent;color:var(--sale);padding-left:0}
.mall.best .ds{color:rgba(255,255,255,.65)}
.mall.best .ds .free{color:rgba(255,255,255,.9)}
.mall.best .mp{color:#ffffff}
.mall.best .go{background:rgba(255,255,255,.14);color:#ffffff}

/* ---- 상품 스펙 (index.html .whybuy) ---- */
.dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:7px 14px;margin:0;
  border:1px solid var(--kd-line);border-radius:10px;padding:12px 14px;background:var(--surface)}
.dl dt{font-size:11.5px;font-weight:500;color:var(--kd-sub);white-space:nowrap}
.dl dd{margin:0;font-size:12.5px;font-weight:500;color:var(--kd-ink);overflow-wrap:anywhere}

/* ---- FAQ (index.html .whybuy-row) ---- */
.faq{border:1px solid var(--kd-line);border-radius:10px;background:var(--surface);overflow:hidden}
.faq details{border-top:1px solid var(--kd-line)}
.faq details:first-child{border-top:0}
.faq summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:13px 14px;font-size:13px;font-weight:700;letter-spacing:-.02em;color:var(--kd-ink)}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"+";flex:0 0 auto;font-size:15px;font-weight:500;color:var(--kd-sub)}
.faq details[open] summary::after{content:"−"}
.faq .a{margin:0;padding:0 14px 14px;font-size:12.5px;font-weight:500;line-height:1.7;color:var(--kd-mid)}

/* ---- 링크 그리드 ---- */
.grid{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:0}
.grid a{background:var(--kd-tile);border-radius:12px;padding:11px 12px;min-width:0;
  font-size:13px;font-weight:700;line-height:1.4;letter-spacing:-.02em;color:var(--kd-ink)}
.grid a span{display:block;margin-top:2px;font-size:11px;font-weight:500;color:var(--kd-sub);letter-spacing:-.01em}
.pgrid{display:grid;grid-template-columns:1fr;gap:9px;margin:0;max-width:720px}
.pgrid a{display:flex;gap:10px;align-items:center;background:var(--kd-tile);border-radius:12px;padding:9px;min-width:0}
.pgrid a>span{min-width:0;flex:1 1 auto;overflow:hidden}
.pgrid img{flex:0 0 auto;width:52px;height:52px;border-radius:10px;object-fit:contain;background:#ffffff}
.pgrid .ph,.phero .ph{flex:0 0 auto;width:52px;height:52px;border-radius:10px;background:var(--kd-chip)}
.phero .ph.big{width:86px;height:86px;border-radius:10px;background:var(--kd-chip)}
.pgrid .n{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
  font-size:12px;font-weight:600;line-height:1.36;letter-spacing:-.02em;color:var(--kd-ink)}
.pgrid .p{display:block;margin-top:2px;font-size:12.5px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink);font-variant-numeric:tabular-nums}
.pgrid .c{display:block;margin-top:1px;font-size:10.5px;font-weight:500;color:var(--kd-sub)}

/* ---- 푸터 ---- */
.foot{margin-top:44px;border-top:1px solid var(--kd-line);padding-top:16px;font-size:11px;color:var(--kd-sub)}
.foot h4{margin:16px 0 5px;font-size:11px;font-weight:800;letter-spacing:-.01em;color:var(--kd-ink)}
.foot h4:first-child{margin-top:0}
.foot .links{line-height:1.95}
.foot a{font-size:11px;font-weight:500;color:var(--kd-sub);white-space:nowrap}
.foot a:hover{color:var(--kd-ink)}
.foot .dot{margin:0 5px;color:#d9dde3}
.foot .legal{max-width:720px;margin-top:18px;font-size:10.5px;line-height:1.7;color:#9aa4b2}

/* ---- 발매 일정 리스트 · 신제품 타일 (used/cal/theme 공통) ---- */
.callist{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.cal{display:flex;gap:10px;padding:11px 13px;border-radius:12px;background:var(--kd-tile);align-items:flex-start;min-width:0}
.cal .cd{flex:0 0 40px;font-size:11px;font-weight:800;color:var(--kd-sub);font-variant-numeric:tabular-nums;padding-top:2px;letter-spacing:-.02em}
.cal .cb{min-width:0;flex:1 1 auto}
.cal .ct{font-size:12.5px;font-weight:700;line-height:1.42;letter-spacing:-.02em;color:var(--kd-ink);overflow-wrap:anywhere}
.cal .cm{margin-top:2px;font-size:10.5px;font-weight:500;line-height:1.5;color:var(--kd-sub);overflow-wrap:anywhere}
.cal .cg{flex:0 0 auto;height:26px;display:inline-flex;align-items:center;padding:0 8px;border-radius:6px;
  background:#ffffff;color:var(--kd-mid);font-size:10.5px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}
.tgrid{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.tgrid a{background:var(--kd-tile);border-radius:12px;padding:9px;min-width:0}
.tgrid img,.tgrid .ph{display:block;width:100%;aspect-ratio:1/1;object-fit:contain;background:#ffffff;border-radius:9px}
.tgrid .ph{background:var(--kd-chip)}
.tgrid .n{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:6px;
  font-size:11px;font-weight:600;line-height:1.36;letter-spacing:-.02em;color:var(--kd-ink)}
.tgrid .d{margin-top:2px;font-size:10px;font-weight:600;color:var(--kd-sub);letter-spacing:-.01em}
.lt{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
  font-size:12.5px;font-weight:700;line-height:1.42;letter-spacing:-.02em;color:var(--kd-ink);overflow-wrap:anywhere}
.pf{display:inline-block;margin-left:5px;vertical-align:1px;font-size:9.5px;font-weight:700;padding:2px 5px;
  border-radius:4px;background:#ffffff;color:var(--kd-sub);letter-spacing:-.01em;white-space:nowrap}
.tbl{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}
.tbl th{text-align:left;font-size:10.5px;font-weight:700;color:var(--kd-sub);padding:6px 6px;border-bottom:1px solid var(--kd-line);white-space:nowrap}
.tbl td{padding:8px 6px;border-bottom:1px solid var(--kd-line);font-weight:600;color:var(--kd-mid);vertical-align:top}
.tbl td b{color:var(--kd-ink);font-weight:800}
.tbl a{color:var(--kd-ink);font-weight:700}
@media(min-width:760px){
  .tgrid{grid-template-columns:repeat(4,1fr)}
}

@media(min-width:760px){
  .stats{max-width:680px}
  .shops{grid-template-columns:1fr 1fr}
  .grid{grid-template-columns:repeat(3,1fr)}
  .pgrid{grid-template-columns:1fr 1fr;max-width:100%}
}
@media(min-width:1080px){
  .pgrid{grid-template-columns:1fr 1fr 1fr}
}
@media(max-width:640px){
  .wrap{padding:0 16px 56px}
  .nav{display:none}
  .topbar .in{gap:8px}
  .cta{margin-left:auto}
  .tabrow{display:flex;gap:6px;padding:10px 16px 0;overflow-x:auto;scrollbar-width:none;-ms-overflow-style:none}
  .tabrow::-webkit-scrollbar{display:none}
  .tabrow a{flex:0 0 auto;background:var(--kd-tile);color:var(--kd-mid);border-radius:999px;
    padding:6px 12px;font-size:12.5px;font-weight:600;letter-spacing:-.02em;white-space:nowrap}
  .tabrow a.on{background:var(--kd-ink);color:#ffffff;font-weight:700}
  h1{font-size:19px}
  .pb-v{font-size:22px}
  .pb-side{font-size:10.5px}
  .mall{padding:12px 13px;gap:8px}
  .go{padding:0 7px}
  .cap{font-size:10.5px}
  .ctacard{flex-wrap:wrap;gap:10px}
  .ctacard .b{margin-left:0;width:100%;justify-content:center}
  /* 2열 그리드에 홍수 개가 들어가면 마지막 줄 오른쪽이 빈 칸으로 남습니다 — 마지막 카드를 한 줄로 펼칩니다. */
  .grid a:last-child:nth-child(odd){grid-column:1/-1}
}

/* ---- 가격대 분포·추이 (상품 페이지) ---- */
.band{display:grid;gap:7px;margin-top:10px}
.bandrow{display:grid;grid-template-columns:82px minmax(0,1fr) 76px;align-items:center;gap:9px;min-width:0}
.bandrow .bn{font-size:11px;font-weight:600;color:var(--kd-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bandrow .bt{display:block;height:7px;border-radius:999px;background:var(--kd-chip);overflow:hidden}
.bandrow .bt i{display:block;height:100%;border-radius:999px;background:#c8ced6}
.bandrow.best .bt i{background:var(--kd-red)}
.bandrow.best .bn{color:var(--kd-ink);font-weight:800}
.bandrow .bv{font-size:11.5px;font-weight:800;color:var(--kd-ink);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.spark{display:block;margin:8px 0 0;background:var(--kd-tile);border-radius:10px}
@media(max-width:380px){.bandrow{grid-template-columns:64px minmax(0,1fr) 68px}}
"""

# 키덜트존(/zone/) 전용 스타일 — 다른 페이지에는 넣지 않습니다.
ZONE_CSS = """
/* ---- 키덜트존(자랑 피드) ---- */
.zgrid{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:0}
.zcard{display:block;background:var(--kd-tile);border-radius:14px;overflow:hidden;min-width:0;color:var(--kd-ink)}
.zcard .ph{position:relative;display:block;aspect-ratio:1/1;background:var(--kd-chip)}
.zcard .ph img{width:100%;height:100%;object-fit:cover;display:block}
.zcard .ph .mt{position:absolute;left:8px;top:8px;display:flex;gap:5px}
.zcard .ph .mt i{font-style:normal;height:19px;display:inline-flex;align-items:center;gap:3px;padding:0 6px;border-radius:6px;
  background:rgba(17,17,17,.66);color:#ffffff;font-size:10px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
.zcard .b{display:block;padding:9px 11px 11px}
.zcard .cm{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:keep-all;
  font-size:12px;font-weight:600;line-height:1.45;letter-spacing:-.02em;color:var(--kd-ink);overflow-wrap:anywhere}
.zcard .wh{margin-top:6px;display:flex;align-items:baseline;gap:6px;font-size:10.5px;font-weight:500;color:var(--kd-sub);letter-spacing:-.01em}
.zcard .wh b{font-weight:700;color:var(--kd-mid)}
.zcard .wh .pr{margin-left:auto;font-size:10.5px;font-weight:800;color:var(--kd-ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.zhero{background:var(--kd-tile);border-radius:14px;padding:12px;margin:0 0 12px}
.zhero .ph{display:block;border-radius:10px;overflow:hidden;background:var(--kd-chip);max-width:520px;margin:0 auto}
.zhero .ph img{display:block;width:100%;height:auto}
.zhero .cm{margin:12px 0 0;font-size:14px;font-weight:600;line-height:1.6;letter-spacing:-.02em;color:var(--kd-ink)}
.zhero .wh{margin-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:11.5px;font-weight:600;color:var(--kd-sub)}
.zhero .wh b{font-weight:700;color:var(--kd-mid)}
.zpost .zhero{padding:0;background:transparent}
.zpost .zhero .ph{max-width:640px}
.zpost .zhero .cm{font-size:15px;line-height:1.65;margin-top:14px}
.zempty{background:var(--kd-tile);border-radius:14px;padding:18px 16px;font-size:12.5px;font-weight:500;line-height:1.6;color:var(--kd-sub)}
@media(min-width:760px){
  .zgrid{grid-template-columns:repeat(3,1fr)}
}
"""
