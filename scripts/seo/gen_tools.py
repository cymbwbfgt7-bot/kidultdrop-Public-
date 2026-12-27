#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""키덜트드롭 도구 페이지 생성기 — /tools/, /tools/calc/, /tools/fake-check/, /tools/route-builder/.

정적 HTML + 인라인 JS 한 파일로 만듭니다(빌드 없음, 크롤러가 읽을 수 있는 해설 텍스트 포함).
디자인 토큰은 scripts/seo/seo_style.py 의 CSS(본섭 index.html 과 같은 값)를 그대로 씁니다.

    python3 scripts/seo/gen_tools.py
"""
import os
import sys
import html
import json
import importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from seo_style import CSS  # noqa: E402
import gen_guide as G  # noqa: E402  (상단바·푸터·crumb 를 같은 것으로 씁니다)

ROOT = G.ROOT
SITE = G.SITE
UPDATED = G.UPDATED

TOOLS = G.TOOL_LINKS  # 5종 (gen_guide.py 와 같은 목록을 씁니다)

# 2026-12-17 사용자 지시: 감별기도 품목별로 카드를 꺼내 /tools/fake-check/?cat=… 으로 바로 들어갑니다.
FAKE_CARDS = [
    ("labubu", "라부부·팝마트 정품 감별", "홀로그램 스티커·발바닥 각인·인쇄"),
    ("chiikawa", "치이카와 정품 감별", "행택 © 표기·얼굴 인쇄·박음질"),
    ("sanrio", "산리오 정품 감별", "© 표기·인쇄·마감"),
    ("lego", "레고 미니피규어 정품 감별", "스터드 LEGO 각인·목 각인"),
    ("gunpla", "건프라 정품 감별", "반다이 로고·런너 각인·사출"),
]

TOOL_CSS = """
/* ── 도구 화면 상단바 (2026-12-27 사용자 지시): 홈(index.html)과 같은 워드마크만 — 홈으로·실시간 최저가 버튼 없음 ──
   390px 홈 헤더와 픽셀 일치: .brand(flex·center) > .wm(inline-flex·baseline·gap 5px) > .wm-dot(margin-left -.3em).
   홈의 .topbar .brand h1.wm 은 .brand h1{gap:5px} 이 함께 걸려 점 앞에 5px 간격이 생깁니다(그게 홈의 점 위치). */
.topbar .in{min-height:56px}
.topbar .brand{display:flex;align-items:center;gap:0;padding:0}
.topbar .brand .wm{display:inline-flex;align-items:baseline;gap:5px;margin:0;padding:0;
  font-size:20px;line-height:1.12;font-weight:900;letter-spacing:-.04em;color:var(--kd-ink);white-space:nowrap}
.topbar .brand .wm-dot{color:#f04452;margin:0 0 0 -.3em;padding:0;background:none;font-size:inherit;font-weight:900;letter-spacing:0}
@media(max-width:360px){.topbar .brand .wm{font-size:18px}}

/* ── 하단 앱 바 (2026-12-27 사용자 지시): 홈(index.html)과 같은 7칸 유리 캡슐 — 현재 탭 '도구' 활성 ── */
.bottom-nav{position:fixed;z-index:70;left:16px;right:16px;bottom:12px;width:auto;max-width:428px;margin:0 auto;
  display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:0;box-sizing:border-box;overflow:hidden;
  padding:7px 7px 8px;border-radius:999px;border:1px solid #e8ebef;background:rgba(255,255,255,.94);
  -webkit-backdrop-filter:blur(8px) saturate(140%);backdrop-filter:blur(8px) saturate(140%);
  box-shadow:0 -1px 0 rgba(17,19,24,.03);
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:pan-y}
.bottom-nav .nav-btn{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;
  min-width:0;width:auto;margin:0;border:0;background:transparent;cursor:pointer;text-decoration:none;
  font-family:inherit;font-weight:600;letter-spacing:-.02em;line-height:1.12;border-radius:16px;
  padding:6px 0 3px;gap:3px;color:var(--kd-sub);-webkit-tap-highlight-color:transparent}
.bottom-nav .nav-btn:active{opacity:.78}
.bottom-nav .nav-btn > span:last-child{display:block;width:100%;text-align:center;white-space:nowrap;
  font-size:9.5px;font-weight:600;letter-spacing:-.045em;line-height:1.15;padding-bottom:1px}
.bottom-nav .nav-btn.active{color:var(--kd-ink)}
.bottom-nav .nav-btn.active > span:last-child{font-weight:800}
.bottom-nav .nav-ico{display:flex;align-items:center;justify-content:center;line-height:1}
.bottom-nav .nav-ico .ic{display:block;width:22px;height:22px}
.bottom-nav .nav-ico-solid{display:none}
.bottom-nav .nav-btn.active .nav-ico-line{display:none}
.bottom-nav .nav-btn.active .nav-ico-solid{display:flex}
.bottom-nav .nav-btn[data-nav="used"] .nav-ico-wrap{position:relative;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px}
.bottom-nav .nav-btn[data-nav="used"] .nav-ico{position:absolute;inset:0}
.bottom-nav .nav-btn[data-nav="gal"] .nav-ico-wrap{display:inline-flex;align-items:center;justify-content:center;width:34px;height:22px;border-radius:9px;
  background:linear-gradient(135deg,#2563eb 0%,#7c3aed 52%,#ec4899 100%);background-clip:padding-box;box-shadow:0 3px 9px rgba(59,91,219,.28)}
.bottom-nav .nav-btn[data-nav="gal"] .nav-ico svg{width:18px;height:18px;color:#fff}
.bottom-nav .nav-btn[data-nav="gal"] > span:last-child{letter-spacing:-.05em;color:var(--kd-sub)}
/* 활성 탭 뒤에 까는 옅은 잉크 알약(홈의 미끄러지는 .nav-ind 를 '도구' 칸에 고정) */
.bottom-nav .nav-ind{position:absolute;top:4px;bottom:4px;left:calc(10px + (100% - 14px) / 7 * 5);width:calc((100% - 14px) / 7 - 6px);
  height:auto;border-radius:18px;background:rgba(17,24,39,.055);pointer-events:none;z-index:0}
@media (max-width:560px){
  .bottom-nav{left:12px;right:12px;bottom:calc(9px + env(safe-area-inset-bottom,0px));width:auto;max-width:520px;margin:0 auto;
    padding:6px 4px 5px;border-radius:25px;border:1px solid rgba(17,24,39,.07);background:rgba(255,255,255,.74);
    -webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);
    box-shadow:0 10px 26px rgba(17,24,39,.13),0 1px 0 rgba(255,255,255,.8) inset}
  .bottom-nav .nav-ind{left:calc(7px + (100% - 8px) / 7 * 5);width:calc((100% - 8px) / 7 - 6px)}
  main.wrap{padding-bottom:calc(146px + env(safe-area-inset-bottom,0px))}
}
@media (min-width:561px){
  main.wrap{padding-bottom:calc(142px + env(safe-area-inset-bottom,0px))}
}
/* 하단 바가 생겨 토스트가 바 뒤에 숨지 않게 바 위로 올립니다(뒤에 오는 .toast2 규칙보다 우선하도록 body 한정). */
body .toast2{bottom:calc(84px + env(safe-area-inset-bottom,0px))}
@media (min-width:561px){body .toast2{bottom:92px}}
/* 빵부스러기를 빼서 h1 이 본문 첫 요소가 되므로 위 여백을 둡니다. */
.wrap > h1:first-child{margin-top:16px}
/* 도구 화면 상단 한 줄 (2026-12-17 사용자 지시): 옆으로 넘기는 칩 줄을 없애고
   '‹ 도구 전체' 뒤로가기만 둡니다 — 390px에서 글자가 반토막 나지 않습니다. */
.toolbar{display:flex;align-items:center;margin:14px 0 10px}
.toolbar .tback{height:30px;display:inline-flex;align-items:center;gap:3px;padding:0 11px 0 7px;
  border:1px solid var(--kd-line);border-radius:999px;background:#fff;color:var(--kd-mid);
  font-size:12px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}
.toolbar .tback:active{background:var(--kd-tile)}
.toolbar .tback .chev{font-style:normal;font-size:15px;font-weight:700;line-height:1;color:var(--kd-sub)}
/* 도구 화면 하단은 한 줄만 — 키워드 링크 뭉치 없음 (2026-12-17 사용자 지시). */
.foot-min{display:flex;align-items:center;justify-content:center;gap:8px;margin:28px 0 6px;
  border-top:1px solid var(--kd-line);padding:14px 0 0;font-size:11px;color:var(--kd-sub)}
.foot-min .fmb{font-weight:800;letter-spacing:-.01em;color:var(--kd-sub)}
.foot-min .fsep{margin:0;font-style:normal;color:#d9dde3}
.foot-min a{font-size:11px;font-weight:700;letter-spacing:-.01em;color:var(--kd-ink)}
.panel{background:var(--kd-tile);border-radius:14px;padding:14px;margin:0 0 14px}
.panel .ph{font-size:13.5px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink);margin:0 0 2px}
.panel .pd{font-size:11.5px;font-weight:500;line-height:1.55;color:var(--kd-sub);margin:0 0 12px}
.f{display:grid;gap:10px;grid-template-columns:1fr 1fr}
.f .full{grid-column:1 / -1}
@media(max-width:520px){.f{grid-template-columns:1fr}}
label.lb{display:block;font-size:11px;font-weight:700;color:var(--kd-sub);letter-spacing:-.01em;margin:0 0 5px}
.inp,select.inp{width:100%;height:42px;padding:0 12px;border-radius:11px;border:1px solid #dfe3e8;
  background:#fff;color:var(--kd-ink);font-family:inherit;font-size:13.5px;font-weight:700;
  letter-spacing:-.02em;font-variant-numeric:tabular-nums;outline:none;appearance:none}
.inp:focus{border-color:var(--kd-ink)}
select.inp{background-image:linear-gradient(45deg,transparent 50%,#8b95a1 50%),linear-gradient(135deg,#8b95a1 50%,transparent 50%);
  background-position:calc(100% - 16px) 19px,calc(100% - 11px) 19px;background-size:5px 5px,5px 5px;background-repeat:no-repeat;padding-right:32px}
.seg{display:flex;flex-wrap:wrap;gap:6px}
.seg button{height:34px;padding:0 11px;border-radius:999px;border:1px solid #dfe3e8;background:#fff;
  color:var(--kd-mid);font-family:inherit;font-size:12px;font-weight:700;letter-spacing:-.02em;cursor:pointer}
.seg button.on{background:var(--kd-ink);border-color:var(--kd-ink);color:#fff}
.calc-btn{width:100%;height:50px;margin-top:12px;border:none;border-radius:12px;background:var(--cta);
  color:var(--cta-text);font-family:inherit;font-size:15px;font-weight:800;letter-spacing:-.02em;cursor:pointer}
.calc-btn:active{opacity:.88}
.res{margin-top:14px;background:#fff;border:1px solid var(--kd-line);border-radius:14px;padding:14px}
.res.hide{display:none}
.res .rh{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 0 4px}
.res .rt{font-size:11.5px;font-weight:700;color:var(--kd-sub)}
.res .rv{font-size:26px;font-weight:800;letter-spacing:-.04em;color:var(--kd-ink);font-variant-numeric:tabular-nums;line-height:1.1}
.res .rv small{font-size:14px;font-weight:800;margin-left:1px}
.res .rv.long{font-size:19px;white-space:normal}
.res ul{list-style:none;margin:12px 0 0;padding:0}
.res li{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid var(--kd-line);
  font-size:12.5px;font-weight:600;color:var(--kd-mid)}
.res li:first-child{border-top:0;padding-top:2px}
.res li b{font-weight:800;color:var(--kd-ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.res .verdict{margin:10px 0 0;border-radius:10px;padding:10px 12px;font-size:12.5px;font-weight:700;line-height:1.55}
.v-ok{background:var(--green-soft);color:var(--green)}
.v-warn{background:var(--amber-soft);color:var(--amber)}
.v-bad{background:var(--sale-soft);color:var(--sale)}
.chklist{list-style:none;margin:0;padding:0}
/* 계산기 3종 탭 (2026-12-17): ?tab=customs|used|gacha 로 바로 열립니다. */
/* ── 정품 감별기 고도화 (2026-12-17): 항목별 실전 포인트 · 위험 신호 · 사진 요청 복사 ── */
.fc-hero{display:flex;align-items:center;gap:11px;background:var(--fc-bg,#fff0f2);border-radius:13px;padding:11px 12px;margin:6px 0 0}
.fc-hero-ico{flex:0 0 auto;width:42px;height:42px;border-radius:12px;background:#fff;color:var(--fc-fg,#e0325b);
  display:inline-flex;align-items:center;justify-content:center;box-shadow:0 1px 2px rgba(17,24,39,.06)}
.fc-hero-t{min-width:0}
.fc-hero-t b{display:block;font-size:14px;font-weight:800;letter-spacing:-.035em;color:var(--kd-ink)}
.fc-hero-t em{display:block;margin-top:2px;font-style:normal;font-size:11px;font-weight:600;letter-spacing:-.01em;color:var(--fc-fg,#e0325b);opacity:.9}
.fc-items label{align-items:flex-start}
.fc-items label span,.fc-risks label span{min-width:0}
.fc-items label b,.fc-risks label b{display:block;font-weight:700;letter-spacing:-.02em}
.fc-items label em,.fc-risks label em{display:block;margin-top:3px;font-style:normal;font-size:11px;font-weight:500;line-height:1.55;letter-spacing:-.01em;color:var(--kd-sub)}
.fc-risk{margin:14px 0 0;border:1px solid rgba(240,68,82,.18);background:rgba(240,68,82,.045);border-radius:13px;padding:11px 11px 4px}
.fc-risk-h{font-size:11.5px;font-weight:800;letter-spacing:-.02em;color:#c92b38;margin:0 0 8px}
.fc-risks li{margin:0 0 6px}
.fc-risks label{background:#fff;border-color:rgba(240,68,82,.22)}
.fc-risks input{accent-color:#f04452}
.fc-risks input:checked + span b{color:#c92b38}
.fc-copy{margin-top:12px}
.res ul#fcMissing li b{color:var(--kd-red)}
.ctabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;margin:0 0 14px;padding:3px;border-radius:13px;background:var(--kd-tile)}
.ctab{height:38px;border:0;border-radius:10px;background:transparent;color:var(--kd-sub);font-family:inherit;
  font-size:12px;font-weight:700;letter-spacing:-.03em;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ctab.on{background:#fff;color:var(--kd-ink);font-weight:800;box-shadow:0 1px 2px rgba(17,24,39,.08),0 2px 5px rgba(17,24,39,.05)}
@media(min-width:560px){.ctab{font-size:13px}}
.chklist li{margin:0 0 6px}
.chklist label{display:flex;gap:9px;align-items:flex-start;background:#fff;border:1px solid var(--kd-line);
  border-radius:11px;padding:10px 12px;font-size:12.5px;font-weight:600;line-height:1.5;color:var(--kd-mid);cursor:pointer}
.chklist input{margin:2px 0 0;width:16px;height:16px;accent-color:#111;flex:0 0 auto}
.chklist input:checked + span{color:var(--kd-ink);font-weight:700}
/* 미개봉을 고르면 상태 항목은 자동으로 채워지고 수정할 수 없습니다(2026-12-17). */
.chklist li.dim label{background:var(--kd-tile);border-color:var(--kd-tile);color:var(--kd-sub)}
.chklist li.dim input{opacity:.55}
.chklist li.dim input:checked + span{color:var(--kd-sub);font-weight:600}
.rlist{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.rlist li{background:#fff;border:1px solid var(--kd-line);border-radius:12px;padding:11px 13px}
.rlist .rn{font-size:13px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink)}
.rlist .rm{margin-top:3px;font-size:11px;font-weight:500;color:var(--kd-sub);line-height:1.5}
.rlist .ra{display:flex;gap:6px;margin-top:8px}
.rlist .ra a{flex:1 1 0;height:32px;display:flex;align-items:center;justify-content:center;border-radius:9px;
  border:1px solid #dfe3e8;background:#fff;font-size:11px;font-weight:800;color:var(--kd-mid);letter-spacing:-.02em}
.rlist .ra a:first-child{background:var(--kd-ink);border-color:var(--kd-ink);color:#fff}
.small{font-size:11px;font-weight:500;line-height:1.6;color:var(--kd-sub);margin:8px 0 0}
"""

HEAD = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{{TITLE}}</title>
<meta name="description" content="{{DESC}}">
<link rel="canonical" href="{{CANON}}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="키덜트드롭">
<meta property="og:title" content="{{TITLE}}">
<meta property="og:description" content="{{DESC}}">
<meta property="og:url" content="{{CANON}}">
<meta property="og:image" content="https://kidultdrop.com/img/og-default.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{{TITLE}}">
<meta name="twitter:description" content="{{DESC}}">
<meta name="twitter:image" content="https://kidultdrop.com/img/og-default.png">
<meta name="theme-color" content="#ffffff">
<meta name="google-adsense-account" content="ca-pub-6596478826945070">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6596478826945070" crossorigin="anonymous"></script>
<link rel="shortcut icon" href="/favicon.ico?v=20261210-2">
<link rel="icon" href="/favicon-32x32.png?v=20261210-2" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=20261210-2">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>{{CSS}}{{TOOLCSS}}</style>
{{LD}}</head>
<body>
<!-- 2026-12-17 사용자 지시: 도구 화면 안에는 도구만. 사이트 이동용 칩 바·빵부스러기는 넣지 않습니다. -->
<header class="topbar"><div class="in">
<a class="brand" href="/" aria-label="KIDULT DROP 홈으로"><span class="wm">KIDULT DROP<span class="wm-dot" aria-hidden="true">.</span></span></a>
</div></header>
<main class="wrap">
{{BODY}}
{{FOOT}}
</main>
{{BOTTOM_NAV}}
{{JS}}
</body>
</html>
"""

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

# ── 하단 앱 바 (2026-12-27 사용자 지시: "하단 앱 바 통일로 바꾸자 자꾸 홈으로 나가야되니까 불편해") ──
# 홈(index.html #bottomNav)의 7칸 유리 캡슐과 같은 순서·아이콘·라벨입니다. 홈과 다른 점은 버튼이 <button>이 아니라
# <a href>라는 것뿐 — 도구 화면은 정적 페이지라 탭마다 실제 주소로 이동합니다(모두 라이브에서 해당 화면이 열리는 것을 확인).
#   최저가 / · 중고 /#used · 지도 /?tab=map · 키덜트존 /?gal=1 · 캘린더 /?tab=cal · 도구 /tools/ · 로그인 / (홈)
BN_ICONS = {
    "home": '<path d="M3.6 10.4 12 3.6l8.4 6.8V19a1.4 1.4 0 0 1-1.4 1.4h-4.3v-6.2H9.3v6.2H5A1.4 1.4 0 0 1 3.6 19z"/>',
    "swap": '<path d="M4 8.2h13.2"/><path d="M14 4.6l3.6 3.6-3.6 3.6"/><path d="M20 15.8H6.8"/><path d="M10 12.2l-3.6 3.6L10 19.4"/>',
    "pin": '<path d="M12 21.2s6.5-6.4 6.5-11.2a6.5 6.5 0 1 0-13 0C5.5 14.8 12 21.2 12 21.2z"/><circle cx="12" cy="9.8" r="2.4"/>',
    "gallery": '<rect x="3.2" y="4.4" width="17.6" height="15.2" rx="3.4"/><circle cx="8.6" cy="9.7" r="1.7"/><path d="M3.9 17.1l5.4-5.2a2.2 2.2 0 0 1 3.1 0l4.4 4.3M14.2 14.6l1.9-1.8a2.2 2.2 0 0 1 3.1 0l1.7 1.6"/>',
    "calendar": '<rect x="3.6" y="5.2" width="16.8" height="15.2" rx="2.6"/><path d="M3.6 9.8h16.8"/><path d="M8 3.4v3.4M16 3.4v3.4"/><path d="M7.6 13.2h2.2M12 13.2h2.2M16.2 13.2h.2M7.6 17h2.2M12 17h2.2"/>',
    "sliders": '<path d="M3.8 7.4h8.6M17.4 7.4h2.8M3.8 16.6h2.9M11.5 16.6h8.7"/><circle cx="15.2" cy="7.4" r="2.2"/><circle cx="8.2" cy="16.6" r="2.2"/>',
    "user": '<circle cx="12" cy="8.2" r="3.6"/><path d="M4.8 20c1.1-3.4 3.9-5.2 7.2-5.2s6.1 1.8 7.2 5.2"/>',
}
BN_ICONS_SOLID = {
    "homeSolid": '<path d="M12 2.9 21.1 9.9v8.9a2.1 2.1 0 0 1-2.1 2.1h-4.4v-6.2H9.4v6.2H5a2.1 2.1 0 0 1-2.1-2.1V9.9z"/>',
    "swapSolid": '<g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.6 8.2h13.6"/><path d="M19.9 15.8H6.3"/></g><g fill="currentColor" stroke="none"><path d="M14.4 3.6 19.4 8.2 14.4 12.8z"/><path d="M9.6 12.2 4.6 15.8 9.6 19.4z"/></g>',
    "pinSolid": '<path fill-rule="evenodd" d="M12 2.6a7.1 7.1 0 0 0-7.1 7.1C4.9 15.3 12 21.6 12 21.6s7.1-6.3 7.1-11.9A7.1 7.1 0 0 0 12 2.6zm0 9.8a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6z"/>',
    "calendarSolid": '<path fill-rule="evenodd" d="M7.8 2.8a1.05 1.05 0 0 1 1.05 1.05v.75h6.3v-.75a1.05 1.05 0 1 1 2.1 0v.85h.35A2.6 2.6 0 0 1 20.2 7.3v1.2H3.8V7.3A2.6 2.6 0 0 1 6.4 4.7h.35v-.85A1.05 1.05 0 0 1 7.8 2.8zM3.8 10.1h16.4v7.6a2.6 2.6 0 0 1-2.6 2.6H6.4a2.6 2.6 0 0 1-2.6-2.6zm3.4 2.8h2.3v2.3H7.2zm4.4 0h2.3v2.3h-2.3zm4.4 0h1.6v2.3h-1.6zM7.2 16.3h2.3v2.3H7.2zm4.4 0h2.3v2.3h-2.3z"/>',
    "slidersSolid": '<g fill="currentColor" stroke="none"><circle cx="15.2" cy="7.4" r="3"/><circle cx="8.2" cy="16.6" r="3"/></g><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M3.8 7.4h8.4M18.2 7.4h2M3.8 16.6h1.4M11.2 16.6h9"/></g>',
    "userSolid": '<circle cx="12" cy="7.9" r="4.1"/><path d="M11.9 13.9c-4.15 0-7.4 2.4-8.15 5.75-.18.82.47 1.55 1.3 1.55h13.7c.84 0 1.49-.73 1.31-1.55-.75-3.35-4-5.75-8.16-5.75z"/>',
}


def _bn_svg(path, size, solid):
    if solid:
        return ('<svg class="ic" width="%d" height="%d" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="0" '
                'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>' % (size, size, path))
    return ('<svg class="ic" width="%d" height="%d" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>' % (size, size, path))


def _bn_item(nav, href, label, cls="", active=False):
    active_cls = " active" if active else ""
    cls_part = (" " + cls) if cls else ""
    aria_cur = ' aria-current="page"' if active else ""
    out = '<a class="nav-btn%s%s" data-nav="%s" href="%s"%s>' % (active_cls, cls_part, nav, href, aria_cur)
    if nav == "gal":  # 키덜트존: 그라데이션 스쿼클 안 흰 갤러리 아이콘 (홈과 동일)
        out += ('<span class="nav-ico-wrap"><span class="nav-ico">'
                + _bn_svg(BN_ICONS["gallery"], 19, False) + '</span></span>')
    elif nav == "used":
        out += ('<span class="nav-ico-wrap">'
                + '<span class="nav-ico nav-ico-line">' + _bn_svg(BN_ICONS["swap"], 22, False) + '</span>'
                + '<span class="nav-ico nav-ico-solid" aria-hidden="true">' + _bn_svg(BN_ICONS_SOLID["swapSolid"], 22, True) + '</span>'
                + '</span>')
    else:
        ico_key = {"map": "pin", "cal": "calendar", "me": "user", "tools": "sliders"}.get(nav, nav)
        out += ('<span class="nav-ico nav-ico-line">' + _bn_svg(BN_ICONS[ico_key], 22, False) + '</span>'
                + '<span class="nav-ico nav-ico-solid" aria-hidden="true">' + _bn_svg(BN_ICONS_SOLID[ico_key + "Solid"], 22, True) + '</span>')
    out += '<span>%s</span></a>\n' % label
    return out


def bottom_nav():
    items = [
        ("home", "/", "최저가", "", False),
        ("used", "/#used", "중고", "", False),
        ("map", "/?tab=map", "지도", "nav-map", False),
        ("gal", "/?gal=1", "키덜트존", "nav-gal", False),
        ("cal", "/?tab=cal", "캘린더", "nav-cal", False),
        ("tools", "/tools/", "도구", "nav-tools", True),
        ("me", "/", "로그인", "", False),
    ]
    return ('<nav class="bottom-nav" id="bottomNav" aria-label="하단 메뉴">\n'
            + "".join(_bn_item(*it) for it in items)
            + '<span class="nav-ind" aria-hidden="true"></span>\n</nav>')


BOTTOM_NAV = bottom_nav()


def toolbar():
    """도구 화면 상단 한 줄: '‹ 도구 전체' 뒤로가기만 둡니다.

    2026-12-17 사용자 지시: 390px에서 옆으로 넘치던 칩 줄(자동 scrollLeft 이동)을 없애
    글자가 반토막 나지 않게 하고, 지금 보는 도구 이름은 바로 아래 h1이 보여 줍니다.
    """
    return ('<div class="toolbar"><a class="tback" href="/tools/">'
            '<i class="chev" aria-hidden="true">‹</i>도구 전체</a></div>')


def page(title, desc, rel, body, js="", extra_ld=None, extra_css=""):
    canon = SITE + rel
    full_title = title if title.endswith("키덜트드롭") else f"{title} | 키덜트드롭"
    ld = {"@context": "https://schema.org", "@type": "WebApplication", "name": title,
          "url": canon, "applicationCategory": "UtilitiesApplication",
          "operatingSystem": "Web", "inLanguage": "ko-KR",
          "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"},
          "publisher": {"@type": "Organization", "name": "키덜트드롭", "url": SITE + "/"}}
    blocks = [ld] + ([extra_ld] if extra_ld else [])
    ld_html = "".join('<script type="application/ld+json">' + __import__("json").dumps(b, ensure_ascii=False, separators=(",", ":")) + "</script>\n" for b in blocks)
    out = HEAD.replace("{{TITLE}}", html.escape(full_title)).replace("{{DESC}}", html.escape(desc)).replace("{{CANON}}", canon)
    out = out.replace("{{CSS}}", CSS).replace("{{TOOLCSS}}", G.GUIDE_CSS + TOOL_CSS + extra_css).replace("{{LD}}", ld_html)
    out = out.replace("{{BODY}}", body).replace("{{FOOT}}", G.footer_min())
    out = out.replace("{{BOTTOM_NAV}}", BOTTOM_NAV)
    out = out.replace("{{JS}}", SCROLL_JS + ("\n" + js if js else ""))
    return out


# ───────────────────────── 도구 허브 ─────────────────────────
ICONS = {
    "spark": '<path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6.2 6.2l2.6 2.6M15.2 15.2l2.6 2.6M17.8 6.2l-2.6 2.6M8.8 15.2l-2.6 2.6"/>',
    "radar": '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.2"/><path d="M12 12l5.2-5.2"/>',
    "route": '<circle cx="6.5" cy="6.5" r="2.4"/><circle cx="17.5" cy="17.5" r="2.4"/><path d="M9 6.5h5.2a3.3 3.3 0 0 1 0 6.6H9.8a3.3 3.3 0 0 0 0 6.6H15"/>',
    "plane": '<path d="M20.5 3.5 3.7 10.2l6.2 2.4 2.4 6.2 8.2-15.3Z"/><path d="M9.9 12.6l4.9-4.9"/>',
    "tag": '<path d="M11.4 3.9H5.2a1.3 1.3 0 0 0-1.3 1.3v6.2l8.9 8.9 6.2-6.2-8.6-8.6a1.3 1.3 0 0 0-.9-.4Z"/><circle cx="8" cy="7.6" r="1.3"/>',
    "dice": '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="3.6"/><circle cx="8.6" cy="8.6" r="1.15"/><circle cx="15.4" cy="15.4" r="1.15"/><circle cx="12" cy="12" r="1.15"/>',
    "shield": '<path d="M12 3.6 19 6.5v5.2c0 4.2-2.9 6.9-7 8.7-4.1-1.8-7-4.5-7-8.7V6.5l7-2.9Z"/><path d="M9.1 12.1l2.2 2.2 3.9-4.1"/>',
    "box": '<path d="M4.2 8.4 12 4.6l7.8 3.8v7.2L12 19.4l-7.8-3.8V8.4Z"/><path d="M4.2 8.4 12 12.2l7.8-3.8M12 12.2v7.2"/>',
    "cat": '<path d="M6.4 9.2 5.2 4.6l4.3 2.2a7.6 7.6 0 0 1 5 0l4.3-2.2-1.2 4.6"/><path d="M5.2 10.8a6.8 6.8 0 1 0 13.6 0"/><path d="M9.6 12.4h.01M14.4 12.4h.01"/>',
    "heart": '<path d="M12 19.4c-4.2-2.7-7-5.2-7-8.3a3.8 3.8 0 0 1 7-1.9 3.8 3.8 0 0 1 7 1.9c0 3.1-2.8 5.6-7 8.3Z"/>',
    "brick": '<rect x="3.8" y="9.2" width="16.4" height="7.2" rx="1.6"/><path d="M7.6 9.2V6.9h3v2.3M13.4 9.2V6.9h3v2.3"/>',
    "mecha": '<path d="M12 3.9 19 7.6v6.2L12 20.1 5 13.8V7.6l7-3.7Z"/><path d="M9.4 11.2h5.2M12 8.6v5.2"/>',
    "grid": '<rect x="4" y="4" width="6.4" height="6.4" rx="1.6"/><rect x="13.6" y="4" width="6.4" height="6.4" rx="1.6"/><rect x="4" y="13.6" width="6.4" height="6.4" rx="1.6"/><rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1.6"/>',
}


def icon(name, size=20, color="currentColor"):
    return (f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" fill="none" stroke="{color}" '
            f'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
            f'{ICONS[name]}</svg>')


# 인기 도구 — 상단 강조 카드 (2열 그리드, 마지막 한 칸은 전폭)
HUB_POPULAR = [
    ("/tools/dna-test/", "spark", "덕질 DNA 테스트", "12문항 · 16유형", "인기", "#eef1ff", "#4b5ce0", "16"),
    ("/radar/", "radar", "오늘의 급매 레이더", "같은 물건 −15% 매물", "실시간", "#fff0f2", "#e0325b", "3사"),
    ("/tools/route-builder/", "route", "성지 코스 빌더", "지역·테마·시간 동선", "NEW", "#e9f8f0", "#0d9a63", "1,030"),
]

HUB_CALC = [
    ("/tools/calc/?tab=customs", "plane", "직구 관부가세 계산기", "관세·부가세·배대지까지 총액", "#eef1ff", "#4b5ce0"),
    ("/tools/calc/?tab=used", "tag", "중고 적정가 계산기", "정가와 상태로 네고 범위", "#fff4e8", "#c07b18"),
    ("/tools/calc/?tab=gacha", "dice", "가챠·쿠지 예산 계산기", "올클 기대값과 예산", "#f2ecff", "#7048d8"),
]

HUB_FAKE = [
    ("/tools/fake-check/?cat=labubu", "box", "라부부 · 팝마트", "홀로그램·발바닥 각인", "#fff0f2", "#e0325b"),
    ("/tools/fake-check/?cat=chiikawa", "cat", "치이카와", "행택 바코드·원단 결", "#fff4e8", "#c07b18"),
    ("/tools/fake-check/?cat=sanrio", "heart", "산리오", "© 표기·홀로그램 택", "#fdeef6", "#c93b8a"),
    ("/tools/fake-check/?cat=lego", "brick", "레고 미니피규어", "스터드 LEGO 음각", "#fff6e0", "#b8860b"),
    ("/tools/fake-check/?cat=gunpla", "mecha", "건프라 · 반다이", "반다이 로고·런너 각인", "#eef3ff", "#2f6bd8"),
]


def _pcard(href, ic, title, desc, badge, bg, fg, num):
    return (f'<a class="pcard" href="{href}" style="--pc-bg:{bg};--pc-fg:{fg}">'
            f'<span class="pcard-top"><span class="pcard-ico">{icon(ic, 22)}</span>'
            f'<span class="pcard-badge">{badge}</span></span>'
            f'<span class="pcard-t">{html.escape(title)}</span>'
            f'<span class="pcard-d">{html.escape(desc)}</span>'
            f'<span class="pcard-num">{num}</span></a>')


def _row(href, ic, title, desc, bg, fg):
    return (f'<a class="trow" href="{href}">'
            f'<span class="tico" style="--ti-bg:{bg};--ti-fg:{fg}">{icon(ic, 19)}</span>'
            f'<span class="tbody"><b>{html.escape(title)}</b><em>{html.escape(desc)}</em></span>'
            f'<span class="tgo" aria-hidden="true">'
            f'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" '
            f'stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 6l6 6-6 6"/></svg></span></a>')


def hub():
    popular = "".join(_pcard(*p) for p in HUB_POPULAR)
    calc = "".join(_row(*c) for c in HUB_CALC)
    fake = "".join(_row(*f) for f in HUB_FAKE)
    body = f"""
<h1>키덜트드롭 도구</h1>
<p class="lead">사기 전에 계산하고, 받기 전에 확인합니다. 응답과 입력값은 서버로 보내지 않고 브라우저 안에서만 처리합니다.</p>
<div class="pgrid3">{popular}</div>
<div class="tsec">
  <div class="tsec-h"><h2>계산기</h2><span>3종</span></div>
  <div class="tlist">{calc}</div>
</div>
<div class="tsec">
  <div class="tsec-h"><h2>정품 vs 가품 감별기</h2><span>품목 5종</span></div>
  <div class="tlist">{fake}</div>
</div>
"""
    return page("키덜트드롭 도구 — 계산기 3종·품목별 감별기·DNA 테스트·코스 빌더",
                "직구 관부가세와 중고 적정가, 가챠 올클 비용을 계산하고 라부부·치이카와·산리오·레고·건프라 정품 감별, 덕질 DNA 테스트, 성지 코스 빌더까지 무료로 쓰는 도구 모음.",
                "/tools/", body, extra_css=HUB_CSS)


HUB_CSS = """
/* ── 도구 허브 (2026-12-17 리디자인): 인기 카드 + 그룹 리스트 ── */
.pgrid3{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 22px}
.pgrid3 > .pcard:last-child{grid-column:1 / -1}
.pcard{position:relative;display:flex;flex-direction:column;min-width:0;padding:13px 13px 12px;border-radius:15px;
  background:var(--pc-bg);text-decoration:none;overflow:hidden}
.pcard-top{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:9px}
.pcard-ico{width:34px;height:34px;border-radius:11px;background:#fff;color:var(--pc-fg);display:inline-flex;align-items:center;justify-content:center;
  box-shadow:0 1px 2px rgba(17,24,39,.06)}
.pcard-badge{font-size:10px;font-weight:800;letter-spacing:-.01em;color:var(--pc-fg);background:#fff;
  border-radius:999px;padding:3px 7px;box-shadow:0 1px 2px rgba(17,24,39,.05)}
.pcard-t{font-size:14px;font-weight:800;letter-spacing:-.035em;color:var(--kd-ink);line-height:1.32}
.pcard-d{margin-top:2px;font-size:11.5px;font-weight:600;letter-spacing:-.02em;color:var(--pc-fg);opacity:.82;line-height:1.4}
.pcard-num{position:absolute;right:12px;bottom:8px;font-size:19px;font-weight:900;letter-spacing:-.05em;
  color:var(--pc-fg);opacity:.14;font-variant-numeric:tabular-nums}
@media(min-width:760px){.pgrid3{grid-template-columns:repeat(3,minmax(0,1fr))}.pgrid3 > .pcard:last-child{grid-column:auto}}
.tsec{margin:0 0 20px}
.tsec-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 0 9px}
.tsec-h h2{margin:0;font-size:15px;font-weight:800;letter-spacing:-.04em;color:var(--kd-ink)}
.tsec-h span{font-size:11px;font-weight:700;color:var(--kd-sub);letter-spacing:-.02em}
.tlist{display:grid;gap:6px}
.trow{display:flex;align-items:center;gap:11px;min-width:0;padding:10px 12px;border-radius:13px;background:#fff;
  border:1px solid var(--kd-line);text-decoration:none}
.trow:active{background:var(--kd-tile)}
.tico{flex:0 0 auto;width:38px;height:38px;border-radius:12px;background:var(--ti-bg);color:var(--ti-fg);
  display:inline-flex;align-items:center;justify-content:center}
.tbody{flex:1 1 auto;min-width:0}
.tbody b{display:block;font-size:13px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tbody em{display:block;margin-top:2px;font-style:normal;font-size:11px;font-weight:500;letter-spacing:-.01em;
  color:var(--kd-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgo{flex:0 0 auto;color:#c2c8d0;display:inline-flex;align-items:center}
"""


CALC_JS = """<script>
(function () {
  "use strict";
  function n(id) {
    var el = document.getElementById(id);
    var v = el ? parseFloat(String(el.value).replace(/[^0-9.]/g, "")) : 0;
    // 2026-12-22 QA: 음수(-5,000)를 넣으면 오류 없이 절댓값처럼 계산되던 문제 — 0 이상만 받습니다.
    return isFinite(v) && v > 0 ? v : 0;
  }
  // 입력란에서 음수·문자 기호는 바로 지웁니다(음수 입력 차단).
  document.querySelectorAll("input.inp").forEach(function (el) {
    el.addEventListener("input", function () {
      var v = String(el.value || "");
      var c = v.replace(/[^0-9.]/g, "");
      if (c !== v) el.value = c;
    });
  });
  function won(v) { return Math.round(v).toLocaleString("ko-KR") + "원"; }
  function pct(v) { return (Math.round(v * 10) / 10).toFixed(1) + "%"; }
  function show(id) { document.getElementById(id).classList.remove("hide"); }

  /* ── ① 직구 관부가세 ── */
  var CUR = { jpy: { krw: 9.5, label: "엔", unit: "JPY" }, usd: { krw: 1450, label: "달러", unit: "USD" }, cny: { krw: 200, label: "위안", unit: "CNY" } };
  var cur = "jpy";
  document.querySelectorAll("[data-cur]").forEach(function (b) {
    b.addEventListener("click", function () {
      cur = b.getAttribute("data-cur");
      document.querySelectorAll("[data-cur]").forEach(function (x) { x.classList.toggle("on", x === b); });
      var r = document.getElementById("fxRate");
      r.value = CUR[cur].krw;
      document.getElementById("fxNote").textContent = "1" + CUR[cur].label + " 기준 기본값입니다. 결제일 환율로 바꾸세요.";
      calcImport();
    });
  });
  function calcImport() {
    var price = n("impPrice"), localShip = n("impLocalShip"), intlShipKRW = n("impIntlShip");
    var proxy = n("impProxy"), dutyRate = n("impDuty"), usdRate = n("impUsd") || 1450;
    var fx = n("fxRate") || CUR[cur].krw;
    var cardRate = 0.015;
    var goodsKRW = (price + localShip) * fx;
    var goodsUSD = usdRate > 0 ? goodsKRW / usdRate : 0;
    var origin = document.getElementById("impOrigin").value;
    var limit = origin === "us" ? 200 : 150;
    var dutiable = goodsUSD > limit;
    var taxBase = goodsKRW + intlShipKRW;
    var duty = dutiable ? taxBase * (dutyRate / 100) : 0;
    var vat = dutiable ? (taxBase + duty) * 0.10 : 0;
    var card = (taxBase + duty + vat) * cardRate;
    var total = taxBase + duty + vat + proxy + card;
    var local = n("impLocal");
    document.getElementById("impGoods").textContent = won(goodsKRW);
    document.getElementById("impUsdEq").textContent = goodsUSD.toFixed(0) + "달러";
    document.getElementById("impLimit").textContent = "면세 한도 " + limit + "달러 · " + (dutiable ? "과세" : "면세");
    document.getElementById("impTaxBase").textContent = won(taxBase);
    document.getElementById("impDutyOut").textContent = won(duty) + " (" + dutyRate + "%)";
    document.getElementById("impVat").textContent = won(vat) + " (10%)";
    document.getElementById("impProxyRow").textContent = won(proxy);
    document.getElementById("impCard").textContent = won(card) + " (1.5%)";
    document.getElementById("impTotal").textContent = won(total);
    var tl = document.getElementById("impTotalLabel");
    if (tl) tl.textContent = (duty + vat) > 0 ? "관부가세 포함 총액" : "관부가세 0원 · 결제 총액";
    var v = document.getElementById("impVerdict");
    if (!dutiable) {
      v.className = "verdict v-ok";
      v.textContent = "물품가격 " + goodsUSD.toFixed(0) + "달러로 면세 한도(" + limit + "달러) 안입니다. 관세·부가세 없이 배송비와 배대지 비용만 붙습니다.";
    } else {
      v.className = "verdict v-warn";
      v.textContent = "물품가격 " + goodsUSD.toFixed(0) + "달러로 면세 한도를 넘었습니다. 1달러라도 넘으면 전체 금액에 과세되니, 나눠 사는 것보다 총액을 보고 판단하세요.";
    }
    if (local > 0) {
      var diff = local - total;
      document.getElementById("impCompare").textContent = diff >= 0
        ? "국내 최저가보다 " + won(diff) + " 저렴합니다."
        : "국내 최저가가 " + won(-diff) + " 더 쌉니다.";
    } else {
      document.getElementById("impCompare").textContent = "";
    }
    show("impRes");
  }
  document.getElementById("impGo").addEventListener("click", calcImport);

  /* ── ② 중고 적정가 ── */
  var CAT_BASE = { lego: 0.55, figure: 0.60, gunpla: 0.50, character: 0.55, card: 0.70 };
  // 미개봉(봉인)은 상태 감가를 적용하지 않고 정가 대비 85~100%(카드·단종 인기 품목은 105%) 구간으로 봅니다.
  // 2026-12-17 사용자 제보(IMG_5570): 미개봉만 체크했는데 박스·구성 누락으로 깎여 65%가 나오던 오류 수정.
  var SEALED_BASE = { lego: 0.92, figure: 0.93, gunpla: 0.90, character: 0.92, card: 0.96 };
  var SEALED_BAND = { lego: [0.85, 1.00], figure: [0.85, 1.00], gunpla: [0.85, 1.00], character: [0.85, 1.00], card: [0.88, 1.05] };
  var STATE_IDS = ["usBox", "usManual", "usComplete", "usClean"];
  function syncSealed() {
    var sealed = document.getElementById("usSealed").checked;
    STATE_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (sealed) { el.checked = true; el.disabled = true; }
      else { el.disabled = false; }
      var li = el.closest("li");
      if (li) li.classList.toggle("dim", sealed);
    });
  }
  function calcUsed() {
    var retail = n("usRetail");
    var cat = document.getElementById("usCat").value;
    var base = CAT_BASE[cat] || 0.55;
    var sealed = document.getElementById("usSealed").checked;
    var checks = {
      sealed: sealed,
      box: sealed || document.getElementById("usBox").checked,
      manual: sealed || document.getElementById("usManual").checked,
      complete: sealed || document.getElementById("usComplete").checked,
      clean: sealed || document.getElementById("usClean").checked
    };
    var rate, lo, hi, point, verdict, vcls, minus;
    if (sealed) {
      // 미개봉: 박스·설명서·구성·변색을 감가 요인에서 제외하고 봉인 프리미엄 구간으로 계산합니다.
      var band = SEALED_BAND[cat] || [0.85, 1.00];
      rate = SEALED_BASE[cat] || 0.92;
      point = retail * rate;
      lo = retail * band[0];
      hi = retail * band[1];
      minus = [];
      verdict = "미개봉·봉인 상태 기준 적정 구간입니다. 박스·구성·변색 감가는 적용하지 않았습니다.";
      vcls = "verdict v-ok";
    } else {
      rate = base;
      if (checks.box) rate += 0.05;
      if (checks.manual) rate += 0.03;
      if (checks.complete) rate += 0.07;
      if (checks.clean) rate += 0.03; else rate -= 0.10;
      if (rate < 0.15) rate = 0.15;
      if (rate > 1.05) rate = 1.05;
      point = retail * rate;
      lo = point * 0.92; hi = point * 1.08;
      minus = [];
      if (!checks.clean) minus.push("변색·파손");
      if (!checks.complete) minus.push("구성 누락");
      if (!checks.box) minus.push("박스 없음");
      if (rate >= 0.78) { vcls = "verdict v-ok"; verdict = "구성·상태가 거의 온전한 개봉품 구간입니다. 정가의 80% 안팎까지 부르는 매물이 있습니다."; }
      else if (rate >= 0.5) { vcls = "verdict v-warn"; verdict = "개봉·사용감이 반영된 일반적인 중고 구간입니다. 같은 상태 매물 3건 이상과 비교하는 게 정확합니다."; }
      else { vcls = "verdict v-bad"; verdict = "구성 누락·변색이 겹친 상태입니다. 정가의 절반 아래로 부르는 게 맞고, 사진으로 하자를 확인해야 합니다."; }
    }
    document.getElementById("usRate").textContent = pct(rate * 100);
    document.getElementById("usRange").textContent = won(lo) + " ~ " + won(hi);
    document.getElementById("usPoint").textContent = won(point);
    document.getElementById("usRetailRow").textContent = won(retail) + (sealed ? " · 미개봉 기준" : " · 정가 대비 " + pct(rate * 100));
    document.getElementById("usMinus").textContent = sealed ? "없음 (미개봉·봉인)" : (minus.length ? minus.join(" · ") : "없음");
    var v = document.getElementById("usVerdict");
    v.className = vcls; v.textContent = verdict;
    show("usRes");
  }
  document.getElementById("usGo").addEventListener("click", calcUsed);
  document.getElementById("usSealed").addEventListener("change", syncSealed);
  syncSealed();

  /* ── 계산기 탭: ?tab=customs|used|gacha 로 바로 열립니다(2026-12-17) ── */
  var CTAB = ["customs", "used", "gacha"];
  function applyCalcTab(name, push) {
    if (CTAB.indexOf(name) < 0) name = "customs";
    document.querySelectorAll(".ctab").forEach(function (b) {
      var on = b.getAttribute("data-ctab") === name;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll("[data-cpane]").forEach(function (p) {
      p.hidden = p.getAttribute("data-cpane") !== name;
    });
    if (push) {
      try {
        var u = new URL(location.href);
        if (name === "customs") u.searchParams.delete("tab"); else u.searchParams.set("tab", name);
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      } catch (e) {}
    }
  }
  document.querySelectorAll(".ctab").forEach(function (b) {
    b.addEventListener("click", function () { applyCalcTab(b.getAttribute("data-ctab"), true); });
  });
  try { applyCalcTab(new URLSearchParams(location.search).get("tab") || "customs", false); }
  catch (e) { applyCalcTab("customs", false); }

  /* ── ③ 가챠 올클 기대값 ── */
  function harmonic(k) {
    var h = 0;
    for (var i = 1; i <= k; i++) h += 1 / i;
    return h;
  }
  function calcGacha() {
    var kinds = Math.round(n("gcKinds"));
    var price = n("gcPrice");
    var budget = n("gcBudget");
    if (kinds < 1) kinds = 1;
    if (kinds > 60) kinds = 60;
    var exp = kinds * harmonic(kinds);
    var cost = exp * price;
    var perUnique = harmonic(kinds);
    document.getElementById("gcExp").textContent = exp.toFixed(1) + "회";
    document.getElementById("gcCost").textContent = won(cost);
    document.getElementById("gcPer").textContent = perUnique.toFixed(2) + "회";
    document.getElementById("gcOne").textContent = won(price * kinds) + " (종류 수만큼 1개씩)";
    if (budget > 0) {
      var pulls = Math.floor(budget / price);
      var p = 0;
      if (pulls >= kinds) {
        p = 1 - Math.exp(-pulls / (kinds * harmonic(kinds)) * kinds * 0.5);
      }
      document.getElementById("gcBudgetRow").textContent = pulls + "회 가능 · 올클 확률 약 " + Math.round(Math.min(Math.max(p, 0), 1) * 100) + "%";
    } else {
      document.getElementById("gcBudgetRow").textContent = "예산을 넣으면 가능한 뽑기 횟수를 계산합니다.";
    }
    var v = document.getElementById("gcVerdict");
    if (cost > 0) {
      v.className = "verdict v-warn";
      v.textContent = "올클을 노리면 " + kinds + "종 기준 평균 " + exp.toFixed(1) + "회, " + won(cost) + "이 듭니다. 세트·전권 구매가 가능한지 먼저 확인하세요.";
    }
    show("gcRes");
  }
  document.getElementById("gcGo").addEventListener("click", calcGacha);

  calcImport(); calcUsed(); calcGacha();
})();
</script>"""


def calc_page():
    body = f"""
{toolbar()}
<h1>키덜트 계산기</h1>
<p class="lead">직구 총액, 중고 적정가, 가챠 올클 비용을 브라우저에서 바로 계산합니다. 입력한 값은 어디에도 저장되지 않습니다.</p>
<div class="ctabs" role="tablist" aria-label="계산기 선택">
<button type="button" class="ctab on" data-ctab="customs" role="tab" aria-selected="true">직구 관부가세</button>
<button type="button" class="ctab" data-ctab="used" role="tab" aria-selected="false">중고 적정가</button>
<button type="button" class="ctab" data-ctab="gacha" role="tab" aria-selected="false">가챠·쿠지 예산</button>
</div>
<div class="panel" id="calcImport" data-cpane="customs">
<div class="ph">① 직구 관부가세 + 배대지 총액</div>
<div class="pd">물품가격이 미국발 200달러, 그 외 150달러를 넘으면 전체 금액에 관세·부가세가 붙습니다. 국제배송비와 배대지 수수료까지 더해 국내 최저가와 비교하세요.</div>
<div class="seg" style="margin:0 0 12px"><button type="button" class="on" data-cur="jpy">일본 엔</button><button type="button" data-cur="usd">미국 달러</button><button type="button" data-cur="cny">중국 위안</button></div>
<div class="f">
<div><label class="lb">상품가(현지 통화)</label><input class="inp" id="impPrice" inputmode="decimal" value="12000"></div>
<div><label class="lb">현지 배송비(현지 통화)</label><input class="inp" id="impLocalShip" inputmode="decimal" value="800"></div>
<div><label class="lb">환율(1단위 = 원)</label><input class="inp" id="fxRate" inputmode="decimal" value="9.5"></div>
<div><label class="lb">1달러 환율(원)</label><input class="inp" id="impUsd" inputmode="decimal" value="1450"></div>
<div><label class="lb">국제배송비(원)</label><input class="inp" id="impIntlShip" inputmode="decimal" value="18000"></div>
<div><label class="lb">배대지 수수료(원)</label><input class="inp" id="impProxy" inputmode="decimal" value="3000"></div>
<div><label class="lb">관세율(%)</label><input class="inp" id="impDuty" inputmode="decimal" value="8"></div>
<div><label class="lb">발송 국가</label><select class="inp" id="impOrigin"><option value="jp">일본 (한도 150달러)</option><option value="us">미국 (한도 200달러)</option><option value="cn">중국 (한도 150달러)</option></select></div>
<div class="full"><label class="lb">국내 최저가(원, 비교용)</label><input class="inp" id="impLocal" inputmode="decimal" value="0"></div>
</div>
<button class="calc-btn" id="impGo" type="button">총액 계산하기</button>
<p class="small" id="fxNote">환율은 예시 기본값입니다. 결제일 환율로 바꾸세요.</p>
<div class="res hide" id="impRes">
<div class="rh"><span class="rt" id="impTotalLabel">관부가세 포함 총액</span><span class="rv" id="impTotal">0원</span></div>
<div class="verdict v-ok" id="impVerdict"></div>
<ul>
<li><span>물품가격(배송비 포함)</span><b id="impGoods">0원</b></li>
<li><span>달러 환산</span><b id="impUsdEq">0달러</b></li>
<li><span>통관 구분</span><b id="impLimit">-</b></li>
<li><span>과세가격(운송비 포함)</span><b id="impTaxBase">0원</b></li>
<li><span>관세</span><b id="impDutyOut">0원</b></li>
<li><span>부가세</span><b id="impVat">0원</b></li>
<li><span>배대지 수수료</span><b id="impProxyRow">0원</b></li>
<li><span>카드 해외이용 수수료</span><b id="impCard">0원</b></li>
</ul>
<p class="small" id="impCompare"></p>
</div>
</div>

<div class="panel" id="calcUsed" data-cpane="used" hidden>
<div class="ph">② 중고 적정가 · 네고 판독</div>
<div class="pd">정가와 상태를 넣으면 정가 대비 적정 시세 범위를 계산합니다. <b>미개봉(봉인)</b>을 고르면 박스·구성·변색 감가 없이 정가의 85~100% 구간으로 계산합니다. 실제 거래가는 중고 3사 중앙값이 더 정확합니다.</div>
<div class="f">
<div><label class="lb">정가(원)</label><input class="inp" id="usRetail" inputmode="decimal" value="120000"></div>
<div><label class="lb">품목</label><select class="inp" id="usCat"><option value="lego">레고</option><option value="figure">피규어</option><option value="gunpla">건프라</option><option value="character">캐릭터 인형</option><option value="card">트레이딩 카드</option></select></div>
</div>
<ul class="chklist" style="margin-top:12px">
<li><label><input type="checkbox" id="usSealed"><span>미개봉 (봉인 상태)</span></label></li>
<li><label><input type="checkbox" id="usBox"><span>박스 있음</span></label></li>
<li><label><input type="checkbox" id="usManual"><span>설명서 있음</span></label></li>
<li><label><input type="checkbox" id="usComplete"><span>구성 완비 (미피·부품 포함)</span></label></li>
<li><label><input type="checkbox" id="usClean" checked><span>변색·파손 없음</span></label></li>
</ul>
<button class="calc-btn" id="usGo" type="button">적정가 계산하기</button>
<div class="res hide" id="usRes">
<div class="rh"><span class="rt">적정 시세 범위</span><span class="rv long" id="usRange">0원</span></div>
<div class="verdict v-warn" id="usVerdict"></div>
<ul>
<li><span>정가</span><b id="usRetailRow">0원</b></li>
<li><span>적용 비율</span><b id="usRate">0%</b></li>
<li><span>기준값</span><b id="usPoint">0원</b></li>
<li><span>깎이는 요인</span><b id="usMinus">없음</b></li>
</ul>
<p class="small"><a href="/used/" style="font-weight:800;color:var(--kd-ink)">중고 3사 중앙값 보기 →</a></p>
</div>
</div>

<div class="panel" id="calcGacha" data-cpane="gacha" hidden>
<div class="ph">③ 가챠 올클 기대값 · 예산</div>
<div class="pd">종류 수와 1회 금액을 넣으면 올클까지 평균 몇 번 뽑아야 하는지 계산합니다. 모든 종류가 같은 확률로 나온다고 가정한 값입니다.</div>
<div class="f">
<div><label class="lb">종류 수(가지)</label><input class="inp" id="gcKinds" inputmode="numeric" value="6"></div>
<div><label class="lb">1회 금액(원)</label><input class="inp" id="gcPrice" inputmode="numeric" value="500"></div>
<div class="full"><label class="lb">예산(원, 선택)</label><input class="inp" id="gcBudget" inputmode="numeric" value="10000"></div>
</div>
<button class="calc-btn" id="gcGo" type="button">기대값 계산하기</button>
<div class="res hide" id="gcRes">
<div class="rh"><span class="rt">올클 기대 뽑기</span><span class="rv" id="gcExp">0회</span></div>
<div class="verdict v-warn" id="gcVerdict"></div>
<ul>
<li><span>예상 비용</span><b id="gcCost">0원</b></li>
<li><span>캐릭터 1종당 평균</span><b id="gcPer">0회</b></li>
<li><span>1개씩 모을 때 최소</span><b id="gcOne">0원</b></li>
<li><span>예산 기준</span><b id="gcBudgetRow">-</b></li>
</ul>
</div>
</div>

"""
    return page("키덜트 계산기 — 관부가세·중고 적정가·가챠 올클", "직구 관부가세와 배대지 총액, 중고 적정 시세, 가챠 올클 예상 비용을 브라우저에서 바로 계산합니다.",
                "/tools/calc/", body, js=CALC_JS)


# ───────────────────────── 2. 정품 감별기 ─────────────────────────
FAKE_JS = """<script>
(function () {
  "use strict";
  /* 위험 신호 — 하나라도 해당되면 신뢰도를 크게 깎고 "거래 보류"로 넘깁니다. */
  var RISKS = [
    ["정가의 40% 이하 초저가", "가품·파손품·미끼 매물의 전형입니다. 정품 중고 중앙값과 먼저 비교하세요.", 35],
    ["홀로그램·정품 로고가 사진에서 안 보인다", "정품 표시를 일부러 가린 사진은 이유가 있습니다.", 30],
    ["각인 사진 요청에 답이 없다", "각인은 위조가 가장 어려운 부분입니다. 못 보여 주면 거래를 미루세요.", 30],
    ["같은 상품을 수십 개 올리는 판매자", "재고형 가품 유통에서 자주 보이는 패턴입니다.", 25],
    ["계좌이체·외부 메신저로 유도", "플랫폼 보호를 피하려는 신호입니다. 안전결제만 쓰세요.", 35],
    ["실사진 대신 쇼핑몰 스톡 이미지", "실물 없이 주문만 받는 대행 판매일 수 있습니다.", 20]
  ];
  var DATA = {
    labubu: {
      name: "라부부 · 팝마트",
      base: 25500,
      items: [
        ["박스 홀로그램 스티커가 있다", 2, "홀로그램 스티커",
         "박스 앞면에 각도에 따라 색이 바뀌는 홀로그램 스티커가 붙습니다. 스티커가 가려졌거나 흐릿하면 추가 사진을 요청하세요.",
         "박스 앞면 홀로그램 스티커가 또렷하게 보이는 사진"],
        ["발바닥에 POP MART · Kasing Lung 각인이 있다", 2, "발바닥 각인",
         "발바닥에 POP MART 로고와 Kasing Lung 각인이 깊게 들어갑니다. 각인 테두리가 뭉개지거나 깊이가 얕으면 카피를 의심하세요.",
         "발바닥 각인을 비스듬히 비춘 접사 사진"],
        ["눈·치아 인쇄가 선명하고 좌우가 같다", 2, "얼굴 인쇄",
         "정품은 눈 테두리와 치아 경계가 번지지 않습니다. 좌우 눈 크기가 다르거나 치아 사이가 뭉개졌으면 가품입니다.",
         "정면 얼굴 접사 사진(눈·치아가 보이게)"],
        ["꼬리·목 뒤 봉제 마감이 깔끔하다", 1, "봉제 마감",
         "정품은 박음질 간격이 일정하고 실밥이 정리돼 있습니다. 실이 삐져나오거나 솜이 비치면 재봉 카피입니다.",
         "꼬리와 목 뒤 봉제선 접사 사진"],
        ["구성품(카드·파우치)이 정품 구성과 같다", 1, "구성품 일치",
         "박스 뒷면 구성 그림과 실제 구성품을 비교하세요. 카드 인쇄가 흐리거나 파우치 재질이 다르면 가품입니다.",
         "카드·파우치 등 구성품을 펼친 사진"],
        ["정가의 60% 이상 가격이다", 2, "가격대",
         "블라인드박스 정가는 2만 원 안팎, 정품 중고 중앙값은 2만 5,500원입니다. 1만 원 이하라면 가품이거나 파손품입니다.",
         "정가·구매 시기(영수증이나 주문 내역이 있으면 함께)"]
      ],
      tip: "라부부 정품 중고 중앙값은 2만 5,500원입니다. 이 값의 절반 이하라면 사진을 더 받으세요."
    },
    chiikawa: {
      name: "치이카와",
      base: 25000,
      items: [
        ["종이택(행택)에 바코드와 ©nagano 표기가 있다", 2, "행택·바코드",
         "정품 행택에는 바코드와 ©nagano / ちいかわ 표기가 인쇄돼 있습니다. 행택을 잘라낸 매물은 정품 확인이 어려우니 가격을 낮게 잡으세요.",
         "행택 앞·뒤 전체가 나온 사진(바코드 확인)"],
        ["표면 원단 결이 정식 판과 같다", 2, "원단 질감",
         "정품은 짧은 파일 원단의 결이 일정합니다. 광택이 과하거나 결이 성글면 중국 카피에서 흔합니다.",
         "원단 결이 보이는 몸통 접사 사진"],
        ["얼굴 자수·인쇄가 선명하다", 2, "얼굴 자수",
         "눈·볼 자수가 촘촘하고 좌우가 같아야 합니다. 자수 끝 실이 풀려 있거나 인쇄가 번지면 카피입니다.",
         "얼굴 정면 접사 사진"],
        ["봉제 박음질 밀도가 일정하다", 1, "박음질 밀도",
         "정품은 1cm에 4~5땀 수준으로 일정합니다. 간격이 들쭉날쭉하면 재봉 불량이거나 카피입니다.",
         "이음새 접사 사진"],
        ["공식 스토어·정식 수입 이력이 있다", 1, "유통 이력",
         "공식 스토어·정식 수입처 구매 이력이 있으면 가장 확실합니다. 판매 이력과 후기도 함께 보세요.",
         "구매처와 구매 시기"],
        ["정가의 50% 이상 가격이다", 2, "가격대",
         "치이카와 인형 정가와 중고 중앙값(2만 5,000원)을 기준으로 보세요. 절반 이하라면 상태 하자나 가품을 먼저 의심합니다.",
         "정가와 구매 시기"]
      ],
      tip: "치이카와 인형 중고 중앙값은 2만 5,000원, 산리오 인형은 1만 6,750원입니다. 이보다 크게 낮으면 상태를 먼저 확인하세요."
    },
    sanrio: {
      name: "산리오",
      base: 16750,
      items: [
        ["©SANRIO 표기가 행택·라벨에 있다", 2, "© 표기",
         "정품은 행택과 라벨에 ©SANRIO 표기가 들어갑니다. 표기가 없거나 글자가 뭉개졌으면 카피입니다.",
         "행택·라벨의 © 표기 접사 사진"],
        ["정품 홀로그램 택이 있다", 2, "홀로그램 택",
         "정식 라이선스 제품은 홀로그램 정품 택이 붙습니다. 택을 떼어낸 매물은 확인이 어렵습니다.",
         "홀로그램 정품 택 사진"],
        ["자수 밀도와 색상 톤이 정품과 같다", 1, "자수·색상",
         "정품은 자수가 촘촘하고 색이 탁하지 않습니다. 색이 형광에 가깝거나 자수가 성기면 카피입니다.",
         "얼굴·몸통 접사 사진"],
        ["봉제 마감과 솜 상태가 좋다", 1, "봉제·솜",
         "이음새가 정리돼 있고 솜이 고르게 차 있어야 합니다. 눌린 자국이 오래 남으면 보관 상태가 나쁜 것입니다.",
         "이음새와 전체 형태가 보이는 사진"],
        ["정식 라이선스 유통 제품이다", 1, "라이선스",
         "산리오는 라이선스 업체가 많아 정식 유통 여부가 중요합니다. 택의 업체명을 확인하세요.",
         "택에 인쇄된 제조·라이선스 업체명"],
        ["정가의 50% 이상 가격이다", 2, "가격대",
         "산리오 인형 중고 중앙값은 1만 6,750원, 쿠로미는 1만 5,250원입니다. 절반 이하라면 가품·파손을 먼저 보세요.",
         "정가와 구매 시기"]
      ],
      tip: "산리오 인형 중고 중앙값은 1만 6,750원, 쿠로미는 1만 5,250원입니다."
    },
    lego: {
      name: "레고 미니피규어",
      base: 12000,
      items: [
        ["스터드 위에 LEGO 음각 각인이 있다", 2, "스터드 LEGO 각인",
         "미피를 뒤집어 목 위 스터드에 LEGO 음각이 있는지 봅니다. 각인이 없거나 LEG0처럼 글자가 바뀐 카피가 있습니다.",
         "미피를 뒤집어 스터드 각인을 찍은 접사 사진"],
        ["목·다리 각인이 정품과 같다", 2, "목·다리 각인",
         "목 아래에 LEGO, 다리 안쪽에 홀수 형태의 각인이 들어갑니다. 각인이 아예 없으면 호환품입니다.",
         "목 아래와 다리 안쪽 각인 접사 사진"],
        ["눈·로고 인쇄가 선명하다", 2, "인쇄 정밀도",
         "정품은 눈 테두리와 로고 인쇄가 또렷합니다. 인쇄가 번지거나 위치가 어긋나면 카피·재인쇄입니다.",
         "얼굴 정면 접사 사진"],
        ["사출 자국과 색이 균일하다", 1, "사출·색",
         "정품은 색 편차와 사출 자국이 적습니다. 같은 색인데 톤이 다르면 다른 생산批次일 수 있습니다.",
         "몸통 전체가 보이는 사진"],
        ["세트 대응 미피 구성과 일치한다", 1, "세트 구성",
         "세트에 들어 있던 미피인지, 구성과 인쇄가 맞는지 확인하세요. 세트 미피를 단품으로 팔 때 값이 더 셉니다.",
         "세트 번호와 미피 구성 정보"],
        ["정품 단품 시세 범위 안이다", 2, "가격대",
         "미피 단품은 캐릭터·세트에 따라 3천~3만 원대로 갈립니다. 시세보다 크게 싸면 호환품을 의심하세요.",
         "구매 시기와 세트 번호"]
      ],
      tip: "제목에 ‘호환·자체제작·커스텀’이 있으면 정품 시세와 비교하면 안 됩니다. 호환 미피면 세트 값에서 10~30%를 빼세요."
    },
    gunpla: {
      name: "건프라 · 반다이",
      base: 30000,
      items: [
        ["박스 우측 하단에 BANDAI NAMCO 로고가 있다", 2, "반다이 로고",
         "정품 박스 우측 하단에 파란·빨간 반다이 남코 로고가 인쇄돼 있습니다. 로고 색이 다르거나 위치가 어긋나면 카피 박스입니다.",
         "박스 앞면 우측 하단 로고가 보이는 사진"],
        ["국내 정식 유통 정품 스티커가 있다", 2, "정품 스티커",
         "국내 정식 판매분에는 정품 스티커가 붙습니다. 스티커가 없으면 병행·직구이거나 카피일 수 있습니다.",
         "박스 측면 정품 스티커 사진"],
        ["런너에 BANDAI 각인이 있다", 2, "런너 각인",
         "런너 끝부분에 BANDAI 각인이 들어갑니다. 각인이 없으면 비반다이 키트입니다.",
         "런너 끝 각인 접사 사진"],
        ["사출 상태와 게이트 마감이 깔끔하다", 1, "사출 상태",
         "카피는 사출 자국과 색 얼룩이 눈에 띄고 게이트 자리가 거칠습니다.",
         "런너 전체와 게이트 부분 사진"],
        ["설명서 인쇄가 선명하다", 1, "설명서",
         "카피는 설명서 글자가 뭉개져 있고 색이 바랜 경우가 많습니다.",
         "설명서 첫 장 사진"],
        ["정가의 50% 이상 가격이다", 2, "가격대",
         "정가 절반 이하라면 카피나 파손·부품 누락을 먼저 의심하세요.",
         "정가와 구매 시기"]
      ],
      tip: "다반 같은 비반다이 키트는 가품과 별개로 무단 복제 키트로 보는 시각이 많습니다. 가격이 절반 이하면 이 차이를 감안하세요."
    }
  };
  var cur = "labubu";
  var root = document.getElementById("fcItems");
  var riskRoot = document.getElementById("fcRisks");
  function render() {
    var d = DATA[cur];
    document.getElementById("fcName").textContent = d.name;
    document.getElementById("fcCount").textContent = d.items.length;
    root.innerHTML = d.items.map(function (it, i) {
      return '<li><label><input type="checkbox" data-i="' + i + '"><span><b>' + it[0] + '</b><em>' + it[3] + '</em></span></label></li>';
    }).join("");
    riskRoot.innerHTML = RISKS.map(function (r, i) {
      return '<li><label class="risk"><input type="checkbox" data-r="' + i + '"><span><b>' + r[0] + '</b><em>' + r[1] + '</em></span></label></li>';
    }).join("");
    root.querySelectorAll("input").forEach(function (inp) { inp.addEventListener("change", judge); });
    riskRoot.querySelectorAll("input").forEach(function (inp) { inp.addEventListener("change", judge); });
    document.getElementById("fcRes").classList.add("hide");
  }
  function judge() {
    var d = DATA[cur];
    var got = 0, max = 0, miss = [], checkedIdx = {};
    root.querySelectorAll("input").forEach(function (inp) {
      var i = +inp.getAttribute("data-i"), it = d.items[i];
      max += it[1];
      if (inp.checked) { got += it[1]; checkedIdx[i] = 1; } else miss.push(it);
    });
    var pctv = max ? Math.round(got / max * 100) : 0;
    var riskN = 0, riskPenalty = 0;
    riskRoot.querySelectorAll("input").forEach(function (inp) {
      if (!inp.checked) return;
      riskN += 1;
      riskPenalty += RISKS[+inp.getAttribute("data-r")][2];
    });
    var score = Math.max(0, pctv - riskPenalty);
    document.getElementById("fcPct").textContent = score + "%";
    var v = document.getElementById("fcVerdict");
    if (riskN > 0) {
      v.className = "verdict v-bad";
      v.textContent = "거래 보류 · 정품 인증 요청 필수 — 위험 신호 " + riskN + "건이 확인됐습니다. 홀로그램·각인 사진과 구매 이력을 받기 전에는 결제하지 마세요.";
    } else if (score >= 85) {
      v.className = "verdict v-ok";
      v.textContent = "정품 가능성이 높습니다. 남은 항목까지 사진으로 확인하면 더 안전합니다.";
    } else if (score >= 55) {
      v.className = "verdict v-warn";
      v.textContent = "주의가 필요합니다. 확인하지 못한 항목을 판매자에게 사진으로 요구하세요.";
    } else {
      v.className = "verdict v-bad";
      v.textContent = "가품을 의심할 만합니다. 결제를 미루고 추가 사진과 구매 이력을 확인하세요.";
    }
    // 미확인 항목 → 판매자에게 보낼 사진 요청 목록
    document.getElementById("fcMissing").innerHTML = miss.length
      ? miss.map(function (m) { return '<li><span>' + m[2] + '</span><b>확인 필요</b></li>'; }).join("")
      : '<li><span>모든 항목 확인 완료</span><b>통과</b></li>';
    document.getElementById("fcTip").textContent = d.tip + (riskN ? " 위험 신호는 점수와 별개로 거래 보류 사유입니다." : "");
    window.__fcAsk = miss.map(function (m) { return m[4]; });
    window.__fcName = d.name;
    var cb = document.getElementById("fcCopy");
    cb.textContent = miss.length ? "판매자에게 보낼 사진 요청 문구 복사 (" + miss.length + "개)" : "확인 완료 — 문구 복사";
    document.getElementById("fcRes").classList.remove("hide");
  }
  document.getElementById("fcCopy").addEventListener("click", function () {
    var asks = window.__fcAsk || [];
    var txt = asks.length
      ? "안녕하세요, " + window.__fcName + " 구매 전에 정품 확인 부탁드려요. 아래 사진을 받을 수 있을까요?\\n" +
        asks.map(function (a, i) { return (i + 1) + ". " + a; }).join("\\n") +
        "\\n확인되면 바로 결제하겠습니다. 감사합니다."
      : "안녕하세요, 확인 항목은 모두 봤습니다. 안전결제로 진행하겠습니다.";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toastBox("사진 요청 문구를 복사했습니다. 판매자에게 붙여넣으세요."); },
        function () { toastBox(txt); });
    } else { toastBox(txt); }
  });
  function toastBox(msg) {
    var el = document.getElementById("fcToast");
    el.textContent = msg; el.classList.add("show");
    setTimeout(function () { el.classList.remove("show"); }, 2000);
  }
  var CAT_STYLE = {
    labubu: ["#fff0f2", "#e0325b", '<path d="M4.2 8.4 12 4.6l7.8 3.8v7.2L12 19.4l-7.8-3.8V8.4Z"/><path d="M4.2 8.4 12 12.2l7.8-3.8M12 12.2v7.2"/>'],
    chiikawa: ["#fff4e8", "#c07b18", '<path d="M6.4 9.2 5.2 4.6l4.3 2.2a7.6 7.6 0 0 1 5 0l4.3-2.2-1.2 4.6"/><path d="M5.2 10.8a6.8 6.8 0 1 0 13.6 0"/><path d="M9.6 12.4h.01M14.4 12.4h.01"/>'],
    sanrio: ["#fdeef6", "#c93b8a", '<path d="M12 19.4c-4.2-2.7-7-5.2-7-8.3a3.8 3.8 0 0 1 7-1.9 3.8 3.8 0 0 1 7 1.9c0 3.1-2.8 5.6-7 8.3Z"/>'],
    lego: ["#fff6e0", "#b8860b", '<rect x="3.8" y="9.2" width="16.4" height="7.2" rx="1.6"/><path d="M7.6 9.2V6.9h3v2.3M13.4 9.2V6.9h3v2.3"/>'],
    gunpla: ["#eef3ff", "#2f6bd8", '<path d="M12 3.9 19 7.6v6.2L12 20.1 5 13.8V7.6l7-3.7Z"/><path d="M9.4 11.2h5.2M12 8.6v5.2"/>']
  };
  function selectCat(name) {
    if (!DATA[name]) name = "labubu";
    cur = name;
    document.querySelectorAll("[data-fc]").forEach(function (x) { x.classList.toggle("on", x.getAttribute("data-fc") === name); });
    var st = CAT_STYLE[name] || CAT_STYLE.labubu;
    var hero = document.getElementById("fcHero");
    hero.style.setProperty("--fc-bg", st[0]);
    hero.style.setProperty("--fc-fg", st[1]);
    document.getElementById("fcHeroIco").innerHTML =
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + st[2] + "</svg>";
    render();
  }
  document.querySelectorAll("[data-fc]").forEach(function (b) {
    b.addEventListener("click", function () {
      var name = b.getAttribute("data-fc");
      selectCat(name);
      try {
        var u = new URL(location.href);
        if (name === "labubu") u.searchParams.delete("cat"); else u.searchParams.set("cat", name);
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      } catch (e) {}
    });
  });
  // /tools/fake-check/?cat=chiikawa 처럼 품목을 지정해 들어오면 그 품목으로 바로 엽니다(2026-12-17).
  try { selectCat(new URLSearchParams(location.search).get("cat") || "labubu"); }
  catch (e) { selectCat("labubu"); }
})();
</script>"""


def fake_page():
    cat_btns = ('<div class="seg" style="margin:0 0 12px">'
                '<button type="button" class="on" data-fc="labubu">라부부·팝마트</button>'
                '<button type="button" data-fc="chiikawa">치이카와</button>'
                '<button type="button" data-fc="sanrio">산리오</button>'
                '<button type="button" data-fc="lego">레고 미피</button>'
                '<button type="button" data-fc="gunpla">건프라</button></div>')
    body = f"""
{toolbar()}
<h1>정품 vs 가품 감별기</h1>
<p class="lead">품목을 고르고 사진으로 확인한 항목만 체크하세요. 항목마다 어디를 어떻게 봐야 하는지 적어 두었고, 위험 신호가 하나라도 걸리면 거래 보류로 넘깁니다.</p>
<div class="panel">
<div class="ph">어떤 물건인가요</div>
<div class="pd">품목을 고르면 확인 항목이 바뀝니다. 항목은 사진으로 판정할 수 있는 것만 넣었습니다.</div>
{cat_btns}
<div class="fc-hero" id="fcHero">
  <span class="fc-hero-ico" id="fcHeroIco"></span>
  <span class="fc-hero-t"><b id="fcName">라부부 · 팝마트</b><em>정품 확인 <span id="fcCount">6</span>항목 · 사진으로 판정</em></span>
</div>
<ul class="chklist fc-items" id="fcItems" style="margin-top:10px"></ul>
<div class="fc-risk">
<div class="fc-risk-h">위험 신호 — 하나라도 해당되면 거래를 멈추세요</div>
<ul class="chklist fc-risks" id="fcRisks"></ul>
</div>
<div class="res" id="fcRes">
<div class="rh"><span class="rt">정품 신뢰도</span><span class="rv" id="fcPct">0%</span></div>
<div class="verdict v-warn" id="fcVerdict"></div>
<ul id="fcMissing"></ul>
<p class="small" id="fcTip"></p>
<button class="calc-btn fc-copy" id="fcCopy" type="button">판매자에게 보낼 사진 요청 문구 복사</button>
</div>
<div class="toast2" id="fcToast"></div>
</div>
"""
    return page("정품 vs 가품 감별기 — 라부부·치이카와·산리오·레고·건프라", "품목별 체크리스트와 위험 신호로 정품 신뢰도를 계산하고, 판매자에게 보낼 사진 요청 문구까지 만들어 주는 무료 감별 도구.",
                "/tools/fake-check/", body, js=FAKE_JS)


# ───────────────────────── 2.5 덕질 DNA 테스트 (12문항 · 16유형) ─────────────────────────
# 12문항 · 16유형 데이터 (2026-12-17)
DNA_TYPES = [["GHPK", "성배 수호자", "Grail Keeper", "단종은 다시 오지 않는다", "값이 오르는 것보다 ‘다시 안 나온다’는 사실에 마음이 움직입니다. 최저가를 오래 지켜보다가, 결국 미개봉으로 남겨 둡니다.", [92, 38, 88], "GHPD", "SRFD", "#0E1B33", "#263D63", "#E7B65A", "grail"], ["GHPD", "아카이브 큐레이터", "Archive Curator", "모으고, 벌려 놓고, 기록한다", "희귀한 것을 싸게 사서 제자리에 두는 데 만족이 큽니다. 박스와 설명서까지 함께 진열하는 몇 안 되는 유형입니다.", [88, 40, 90], "GHPK", "SRFK", "#15171E", "#2C323E", "#D8B463", "archive"], ["GHFK", "숨은 보물 사냥꾼", "Treasure Hunter", "벌크 더미에서 건진다", "각인은 잘 안 보지만, 어디에 뭐가 있는지는 압니다. 벌크 더미와 오래된 매물 글에서 값을 찾아냅니다.", [90, 52, 58], "GHPK", "SHPK", "#152A22", "#2E4B3D", "#8FD6A9", "compass"], ["GHFD", "빈티지 스타일리스트", "Vintage Stylist", "놓였을 때가 중요하다", "세트 구성보다 화면에 놓였을 때의 느낌을 먼저 봅니다. 오래된 프린트와 색 바램도 취향으로 받아들입니다.", [84, 60, 62], "GRPK", "SHPK", "#2A1E2E", "#4A3050", "#D6A6E0", "record"], ["GRPK", "봉인 수집가", "Sealed Collector", "실링은 뜯지 않는다", "상태 확인에 엄격하고, 사면 그대로 봉인해 둡니다. 몇 년 뒤에도 개봉하지 않는 것이 이 유형의 자랑입니다.", [48, 86, 92], "GRPD", "SHFD", "#111424", "#26204A", "#9AA8FF", "seal"], ["GRPD", "한정판 쇼맨", "Limited Showman", "한정판은 보여 줘야 한다", "공개런에 나가서 사고, 오자마자 조명 아래 세웁니다. 구매도 진열도 남들보다 빠릅니다.", [44, 90, 88], "GRPK", "SHFK", "#2A1030", "#5A2050", "#FF9BD2", "spotlight"], ["GRFK", "감성 소장가", "Mood Keeper", "그날의 마음이 기준", "비싸게 사도 좋고, 싸게 사도 좋습니다. 기준은 그날의 마음이고, 산 물건은 조용히 오래 곁에 둡니다.", [52, 84, 55], "GRFD", "SHPK", "#1E1B16", "#3A3226", "#E4C07A", "heart"], ["GRFD", "디오라마 연출가", "Diorama Director", "배치가 완성이다", "물건 하나보다 장면을 삽니다. 새로 들인 피규어 때문에 장식장 전체를 다시 짜는 일이 잦습니다.", [46, 88, 60], "GRFK", "SHPK", "#101E2A", "#1F4257", "#7FD1E0", "frame"], ["SHPK", "도감 완성자", "Codex Completer", "빈칸이 있으면 못 견딘다", "한 시리즈를 정하면 끝까지 모읍니다. 화려한 한정판보다 빠진 칸을 채우는 데 집중하고, 목록을 정리해 둡니다.", [94, 42, 78], "SHPD", "GRFD", "#122A2A", "#1E4A47", "#6FE0C8", "grid"], ["SHPD", "도감 큐레이터", "Codex Curator", "모은 것을 체계로 만든다", "시리즈를 순서대로 채우고, 도감과 시세를 함께 관리합니다. 컬렉션이 곧 데이터베이스입니다.", [90, 46, 82], "SHPK", "GRFK", "#1A2233", "#2E3F5C", "#A9C4FF", "gridstar"], ["SHFK", "조용한 완성형", "Quiet Completer", "말없이 한 세트를 끝낸다", "자랑하지 않지만 어느새 전권이 모여 있습니다. 상태만 좋으면 가격은 크게 따지지 않습니다.", [92, 50, 52], "SHFD", "GRPD", "#1C1C22", "#33333D", "#C9CDD6", "target"], ["SHFD", "컬렉션 디자이너", "Collection Designer", "한 세트를 한 장면으로", "시리즈를 다 모은 다음, 그 시리즈로 공간을 꾸밉니다. 사진으로 남겨 두는 것도 이 유형의 일부입니다.", [86, 56, 56], "SHFK", "GRPK", "#231A2E", "#3E2C55", "#C0A2FF", "venn"], ["SRPK", "정품 올콜렉터", "Authentic All-Collector", "정품으로만 채운다", "빠르게 사 모으되, 정품 각인과 행택은 반드시 확인합니다. 호환품이 섞이는 걸 가장 싫어합니다.", [50, 82, 86], "SRPD", "GHFD", "#221018", "#4A1D2C", "#FF8FA3", "shield"], ["SRPD", "시리즈 아카이비스트", "Series Archivist", "다 모으고, 순서대로 남긴다", "세트를 통째로 사서 연도별로 정리합니다. 팔 때도 구성과 이력을 함께 넘깁니다.", [46, 86, 84], "SRPK", "GHFK", "#2A1408", "#55280F", "#FFB27A", "layers"], ["SRFK", "도파민 가챠 헌터", "Dopamine Gacha Hunter", "뽑는 순간이 목적이다", "올클보다 오늘 뭐가 나올지가 궁금합니다. 중복은 금방 정리하고, 다음 신작을 기다립니다.", [54, 96, 48], "SRFD", "GHPK", "#171A2E", "#2C2F66", "#7C8CFF", "capsule"], ["SRFD", "오픈런 축제가", "Open-Run Festival", "오픈런 아침이 제일 신난다", "발매일 아침 매장 앞이 가장 즐겁습니다. 사고 나면 바로 사진을 올리고, 다음 행사를 찾습니다.", [48, 98, 52], "SRFK", "GHPK", "#241026", "#4B1B4E", "#FF7AC8", "confetti"]]

DNA_Q = [
    ["새 시리즈 예약 공지가 떴다. 일단 뭐부터 봄?",
     [["또 단종될까 봐 일단 예약", "G"], ["이번에 총 몇 종인지", "S"], ["한정 수량 몇 개인지", "G"], ["내가 빠뜨린 게 있나", "S"]]],
    ["장식장에 딱 한 칸 남았다. 뭐 넣지?",
     [["아무도 안 찾는 그거", "G"], ["시리즈 마지막 한 칸", "S"], ["넘버 찍힌 한정판", "G"], ["풀세트 통째로 진열", "S"]]],
    ["중고 글 훑다가 손이 멈추는 건?",
     [["절판된 그 물건", "G"], ["전권 한 번에 파는 글", "S"], ["초판·첫 생산분", "G"], ["구성 안 빠진 풀세트", "S"]]],
    ["같은 물건이 국내 중고랑 직구에 다 올라왔다. 어느 쪽?",
     [["관부가세까지 계산기 두드림", "H"], ["그냥 빨리 오는 쪽", "R"], ["쿠폰 먹이면 얼마인지 봄", "H"], ["재고 있으면 바로 결제", "R"]]],
    ["찜해둔 거, 시세보다 3만 원 싸게 떴다.",
     [["총액부터 계산", "H"], ["찜 박고 바로 톡", "R"], ["다른 매물이랑 값 비교", "H"], ["거리 보고 바로 출발", "R"]]],
    ["가챠 두 트째 꽝. 지갑엔 만 원 남았다.",
     [["여기서 끊고 중고로", "H"], ["한 번만 더 돌린다", "R"], ["확률 따져보고 결정", "H"], ["다른 매장까지 가본다", "R"]]],
    ["사진 두 장뿐인 중고 매물, 살래?",
     [["각인 사진 없으면 패스", "P"], ["설명 괜찮으면 산다", "F"], ["판매 이력부터 뒤져봄", "P"], ["직접 보면 알겠지", "F"]]],
    ["친구가 ‘이거 짝퉁 아냐?’ 하고 물었다.",
     [["각인 확대해서 보여 줌", "P"], ["그냥 믿으라고 함", "F"], ["영수증 꺼내서 보여 줌", "P"], ["촉이 그렇다고 함", "F"]]],
    ["반값에 나온 매물. 사진에서 먼저 보는 건?",
     [["홀로그램·정품 로고", "P"], ["전체 실루엣이랑 색", "F"], ["제조사 각인", "P"], ["사진 질감·조명", "F"]]],
    ["기다리던 택배 왔다. 박스 들고 제일 먼저?",
     [["실링부터 확인", "K"], ["뜯자마자 장식장에", "D"], ["박스째 창고로", "K"], ["조명 켜고 사진부터", "D"]]],
    ["장식장이 꽉 찼다. 한 칸 비워야 한다면?",
     [["박스·설명서 정리부터", "K"], ["배치 전체 다시 짬", "D"], ["직사광선 피해 자리 옮김", "K"], ["손님 오면 보여줄 자리로", "D"]]],
    ["새로 들인 거, 사진은 어디까지 남기지?",
     [["사진은 잘 안 남긴다", "K"], ["새로 들이면 무조건 올림", "D"], ["팔 때만 찍어 둔다", "K"], ["배치 바뀔 때마다 올림", "D"]]],
]

DNA_AXES = [["G", "S"], ["H", "R"], ["P", "F"], ["K", "D"]]

DNA_JS = """<script>
(function () {
  "use strict";

  var T = __DNA_TYPES__;
  var Q = __DNA_Q__;
  var AXES = [["G","S"],["H","R"],["P","F"],["K","D"]];

  var ans = new Array(Q.length).fill(null);
  var cur = 0;
  var box = document.getElementById("dnaBox");
  var cv = document.getElementById("dnaCard");
  var lastType = null;

  function render() {
    var q = Q[cur];
    document.getElementById("dnaBar").style.width = Math.round(cur / Q.length * 100) + "%";
    document.getElementById("dnaStep").textContent = (cur + 1) + " / " + Q.length;
    var opts = q[1].map(function (o, i) {
      return '<button type="button" class="opt" data-i="' + i + '"><span>' + o[0] + '</span></button>';
    }).join("");
    box.innerHTML = '<div class="q">' + q[0] + '</div><div class="opts">' + opts + '</div>'
      + (cur > 0 ? '<button type="button" class="dnaback" id="dnaBack">이전 질문</button>' : "");
    box.querySelectorAll(".opt").forEach(function (b) {
      b.addEventListener("click", function () {
        ans[cur] = q[1][+b.getAttribute("data-i")][1];
        if (cur < Q.length - 1) { cur++; render(); } else { result(); }
      });
    });
    var back = document.getElementById("dnaBack");
    if (back) back.addEventListener("click", function () { if (cur > 0) { cur--; render(); } });
  }

  function score() {
    var sc = {};
    ["G","S","H","R","P","F","K","D"].forEach(function (k) { sc[k] = 0; });
    ans.forEach(function (k) { if (k) sc[k] += 1; });
    return AXES.map(function (p) { return sc[p[0]] >= sc[p[1]] ? p[0] : p[1]; }).join("");
  }

  function result() {
    var code = score();
    var t = T[code];
    lastType = { code: code, t: t };
    document.getElementById("dnaBar").style.width = "100%";
    document.getElementById("dnaStep").textContent = "결과";
    var tags = code.split("");
    box.innerHTML =
      '<div class="dnares">'
      + '<div class="dnacode">' + code + '</div>'
      + '<div class="dnaname">' + t.n + '</div>'
      + '<div class="dnaen">' + t.e + '</div>'
      + '<p class="dnaone">' + t.o + '</p>'
      + '<p class="dnad">' + t.d + '</p>'
      + '<div class="dnapair">'
      +   '<div><span>찰떡 유형</span><b>' + T[t.best].n + '</b></div>'
      +   '<div><span>상극 유형</span><b>' + T[t.worst].n + '</b></div>'
      + '</div>'
      + '</div>';
    document.getElementById("dnaCardWrap").hidden = false;
    document.getElementById("dnaAfter").hidden = false;
    drawCard(code, t);
  }

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function wrapText(c, text, x, y, maxW, lh) {
    var line = "", lines = [];
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      if (c.measureText(test).width > maxW && line) { lines.push(line); line = text[i]; }
      else line = test;
    }
    lines.push(line);
    lines.forEach(function (l, i) { c.fillText(l, x, y + i * lh); });
    return y + (lines.length - 1) * lh;
  }

  function symbol(c, cx, cy, S, key) {
    c.save();
    c.translate(cx - S / 2, cy - S / 2);
    c.scale(S / 100, S / 100);
    c.lineWidth = 6;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    if (key === "grail") {
      c.moveTo(26, 30); c.lineTo(74, 30); c.lineTo(64, 58); c.lineTo(36, 58); c.closePath();
      c.moveTo(50, 58); c.lineTo(50, 74); c.moveTo(33, 80); c.lineTo(67, 80);
    } else if (key === "archive") {
      [[26, 24, 48, 16], [22, 43, 56, 16], [26, 62, 48, 16]].forEach(function (b) {
        var x = b[0], y = b[1], w = b[2], h = b[3], r2 = 5;
        c.moveTo(x + r2, y);
        c.lineTo(x + w - r2, y); c.arcTo(x + w, y, x + w, y + r2, r2);
        c.lineTo(x + w, y + h - r2); c.arcTo(x + w, y + h, x + w - r2, y + h, r2);
        c.lineTo(x + r2, y + h); c.arcTo(x, y + h, x, y + h - r2, r2);
        c.lineTo(x, y + r2); c.arcTo(x, y, x + r2, y, r2);
      });
    } else if (key === "compass") {
      c.arc(50, 50, 26, 0, Math.PI * 2);
      c.moveTo(50, 34); c.lineTo(59, 50); c.lineTo(50, 66); c.lineTo(41, 50); c.closePath();
    } else if (key === "record") {
      c.arc(50, 50, 26, 0, Math.PI * 2); c.moveTo(56, 44); c.arc(50, 50, 8, Math.PI * 1.75, Math.PI * 0.25);
    } else if (key === "seal") {
      c.moveTo(30, 48); c.lineTo(30, 78); c.lineTo(70, 78); c.lineTo(70, 48);
      c.moveTo(37, 48); c.lineTo(37, 37); c.arc(50, 37, 13, Math.PI, 0); c.lineTo(63, 48);
    } else if (key === "spotlight") {
      c.moveTo(50, 34); c.lineTo(30, 74); c.lineTo(70, 74); c.closePath();
      c.moveTo(50, 20); c.lineTo(50, 27);
      c.moveTo(24, 30); c.lineTo(30, 35); c.moveTo(76, 30); c.lineTo(70, 35);
      c.moveTo(36, 66); c.lineTo(64, 66);
    } else if (key === "heart") {
      c.moveTo(50, 76); c.bezierCurveTo(26, 60, 24, 44, 34, 36); c.bezierCurveTo(42, 30, 50, 38, 50, 44);
      c.bezierCurveTo(50, 38, 58, 30, 66, 36); c.bezierCurveTo(76, 44, 74, 60, 50, 76);
    } else if (key === "frame") {
      c.rect(24, 28, 52, 44); c.moveTo(24, 58); c.lineTo(40, 46); c.lineTo(52, 58); c.lineTo(62, 50); c.lineTo(76, 60);
    } else if (key === "grid") {
      c.rect(26, 26, 20, 20); c.rect(54, 26, 20, 20); c.rect(26, 54, 20, 20); c.rect(54, 54, 20, 20);
    } else if (key === "gridstar") {
      c.rect(24, 24, 18, 18); c.rect(24, 58, 18, 18); c.rect(58, 24, 18, 18);
      c.moveTo(67, 52); c.lineTo(67, 80); c.moveTo(53, 66); c.lineTo(81, 66);
    } else if (key === "target") {
      c.arc(50, 50, 26, 0, Math.PI * 2); c.moveTo(60, 50); c.arc(50, 50, 10, 0, Math.PI * 2);
    } else if (key === "venn") {
      c.moveTo(62, 50); c.arc(38, 50, 20, 0, Math.PI * 2); c.moveTo(62, 50); c.arc(62, 50, 20, 0, Math.PI * 2);
    } else if (key === "shield") {
      c.moveTo(50, 24); c.lineTo(74, 33); c.lineTo(74, 50); c.quadraticCurveTo(74, 68, 50, 78);
      c.quadraticCurveTo(26, 68, 26, 50); c.lineTo(26, 33); c.closePath();
      c.moveTo(41, 51); c.lineTo(48, 58); c.lineTo(60, 43);
    } else if (key === "layers") {
      c.moveTo(50, 26); c.lineTo(74, 40); c.lineTo(50, 54); c.lineTo(26, 40); c.closePath();
      c.moveTo(30, 52); c.lineTo(50, 64); c.lineTo(70, 52);
      c.moveTo(30, 64); c.lineTo(50, 76); c.lineTo(70, 64);
    } else if (key === "capsule") {
      c.arc(50, 50, 26, 0, Math.PI * 2); c.moveTo(24, 50); c.lineTo(76, 50);
      c.moveTo(50, 40); c.arc(50, 40, 9, 0, Math.PI * 2);
    } else if (key === "confetti") {
      c.moveTo(50, 20); c.lineTo(50, 34); c.moveTo(50, 66); c.lineTo(50, 80);
      c.moveTo(20, 50); c.lineTo(34, 50); c.moveTo(66, 50); c.lineTo(80, 50);
      c.moveTo(29, 29); c.lineTo(38, 38); c.moveTo(62, 62); c.lineTo(71, 71);
      c.moveTo(71, 29); c.lineTo(62, 38); c.moveTo(38, 62); c.lineTo(29, 71);
    }
    c.stroke();
    c.restore();
  }

  function drawCard(code, t) {
    var W = 1080, H = 1350;
    cv.width = W; cv.height = H;
    var c = cv.getContext("2d");
    var g = c.createLinearGradient(0, 0, W * 0.4, H);
    g.addColorStop(0, t.c1); g.addColorStop(1, t.c2);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 상단 광원
    var rg = c.createRadialGradient(W * 0.82, -H * 0.05, 40, W * 0.82, -H * 0.05, H * 0.55);
    rg.addColorStop(0, t.ac + "55"); rg.addColorStop(1, t.ac + "00");
    c.fillStyle = rg; c.fillRect(0, 0, W, H);

    var F = "'Pretendard Variable', Pretendard, -apple-system, sans-serif";
    // 브랜드
    c.fillStyle = "#FFFFFF";
    c.font = "900 40px " + F;
    c.fillText("KIDULT DROP", 80, 108);
    c.fillStyle = t.ac;
    c.beginPath();
    c.arc(80 + c.measureText("KIDULT DROP").width + 12, 94, 7, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.62)";
    c.font = "700 26px " + F;
    c.fillText("덕질 DNA", 80, 152);

    // 심볼 배지
    c.save();
    rr(c, 80, 208, 168, 168, 48);
    c.fillStyle = "rgba(255,255,255,.08)"; c.fill();
    c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = 2; c.stroke();
    c.restore();
    c.strokeStyle = t.ac;
    symbol(c, 164, 292, 124, t.sy);

    // 코드 · 이름
    c.fillStyle = t.ac;
    c.font = "800 26px " + F;
    c.fillText(code.split("").join("  "), 80, 456);
    c.fillStyle = "#FFFFFF";
    c.font = "900 92px " + F;
    c.fillText(t.n, 80, 560);
    c.fillStyle = "rgba(255,255,255,.72)";
    c.font = "700 32px " + F;
    c.fillText(t.e, 80, 610);

    // 한 줄 요약
    c.fillStyle = "#FFFFFF";
    c.font = "800 38px " + F;
    c.fillText("“" + t.o + "”", 80, 686);

    // 스탯 3줄
    var stats = [["최저가 집착도", t.st[0]], ["충동 지름력", t.st[1]], ["희귀템 감별력", t.st[2]]];
    var sy0 = 768;
    stats.forEach(function (s, i) {
      var y = sy0 + i * 104;
      c.fillStyle = "rgba(255,255,255,.78)";
      c.font = "700 26px " + F;
      c.fillText(s[0], 80, y);
      c.fillStyle = "#FFFFFF";
      c.font = "800 26px " + F;
      var pv = s[1] + "%";
      c.fillText(pv, W - 80 - c.measureText(pv).width, y);
      rr(c, 80, y + 16, W - 160, 12, 6);
      c.fillStyle = "rgba(255,255,255,.16)"; c.fill();
      rr(c, 80, y + 16, Math.max(12, (W - 160) * s[1] / 100), 12, 6);
      c.fillStyle = t.ac; c.fill();
    });

    // 찰떡 / 상극
    c.fillStyle = "rgba(255,255,255,.14)";
    c.fillRect(80, 1112, W - 160, 1);
    c.fillStyle = "rgba(255,255,255,.6)";
    c.font = "700 24px " + F;
    c.fillText("찰떡 유형", 80, 1166);
    c.fillText("상극 유형", 560, 1166);
    c.fillStyle = "#FFFFFF";
    c.font = "800 32px " + F;
    c.fillText(T[t.best].n + "  " + t.best, 80, 1214);
    c.fillText(T[t.worst].n + "  " + t.worst, 560, 1214);

    // 푸터
    c.fillStyle = "rgba(255,255,255,.5)";
    c.font = "600 24px " + F;
    c.fillText("kidultdrop.com/tools/dna-test/", 80, 1290);
  }

  function saveCard() {
    if (!lastType) return;
    drawCard(lastType.code, lastType.t);
    var a = document.createElement("a");
    a.download = "덕질DNA-" + lastType.code + "-" + lastType.t.n + ".png";
    a.href = cv.toDataURL("image/png");
    document.body.appendChild(a); a.click(); a.remove();
    toast("결과 카드를 저장했습니다. 스토리에 올리면 됩니다.");
  }

  function copyText() {
    if (!lastType) return;
    var t = lastType.t;
    var txt = "덕질 DNA 테스트 — " + t.n + " (" + lastType.code + ")\\n" + t.o
      + "\\n최저가 집착 " + t.st[0] + "% · 지름 충동 " + t.st[1] + "% · 감별력 " + t.st[2] + "%"
      + "\\nkidultdrop.com/tools/dna-test/";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast("공유 문구를 복사했습니다."); }, function () { toast(txt); });
    } else { toast(txt); }
  }

  function toast(msg) {
    var el = document.getElementById("dnaToast");
    el.textContent = msg; el.classList.add("show");
    setTimeout(function () { el.classList.remove("show"); }, 2000);
  }

  document.getElementById("dnaSave").addEventListener("click", saveCard);
  document.getElementById("dnaCopy").addEventListener("click", copyText);
  document.getElementById("dnaAgain").addEventListener("click", function () {
    ans = new Array(Q.length).fill(null); cur = 0;
    document.getElementById("dnaCardWrap").hidden = true;
    document.getElementById("dnaAfter").hidden = true;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  render();
  function start() { render(); if (document.fonts) document.fonts.ready.then(function () { render(); }); }
  start();
})();
</script>"""


def dna_js():
    """DNA 테스트 스크립트 — 유형·문항 데이터는 위 DNA_TYPES / DNA_Q 한 곳에서만 고칩니다."""
    types = {}
    for t in DNA_TYPES:
        types[t[0]] = {"n": t[1], "e": t[2], "o": t[3], "d": t[4], "st": t[5],
                       "best": t[6], "worst": t[7], "c1": t[8], "c2": t[9], "ac": t[10], "sy": t[11]}
    qs = [[q[0], [[o[0], o[1]] for o in q[1]]] for q in DNA_Q]
    js = DNA_JS.replace("__DNA_TYPES__", json.dumps(types, ensure_ascii=False, separators=(",", ":")))
    js = js.replace("__DNA_Q__", json.dumps(qs, ensure_ascii=False, separators=(",", ":")))
    return js


def dna_page():
    body = f"""
{toolbar()}
<h1>덕질 DNA 테스트</h1>
<p class="lead">12문항, 2분. 수집 성향을 16유형으로 정리합니다. 결과 카드는 1080×1350 PNG로 저장해 스토리에 올릴 수 있습니다.</p>
<div class="panel dnap">
<div class="ph">테스트 진행 <span id="dnaStep" class="dna-step">1 / 12</span></div>
<div class="prog"><i id="dnaBar"></i></div>
<div id="dnaBox" class="dnabox"></div>
<div id="dnaCardWrap" class="dna-cardwrap" hidden>
  <canvas id="dnaCard" class="dna-card" width="1080" height="1350" aria-label="덕질 DNA 결과 카드"></canvas>
</div>
<div id="dnaAfter" class="dna-after" hidden>
  <div class="dnaacts">
    <button type="button" id="dnaSave" class="primary">이미지 저장 (PNG)</button>
    <button type="button" id="dnaCopy">공유 문구 복사</button>
  </div>
  <div class="dnalinks">
    <a href="/radar/">급매 레이더</a><a href="/tools/route-builder/">성지 코스 짜기</a><a href="/zone/">키덜트존 둘러보기</a>
  </div>
  <button type="button" class="retry" id="dnaAgain">다시 하기</button>
</div>
<div id="dnaToast" class="toast2"></div>
</div>
"""

    css_extra = """
.prog{height:5px;border-radius:999px;background:#fff;overflow:hidden;margin:0 0 16px}
.prog i{display:block;height:100%;width:8%;background:var(--kd-ink);border-radius:999px;transition:width .25s ease}
.dna-step{color:var(--kd-red);font-size:12px;font-variant-numeric:tabular-nums}
.dnabox .q{font-size:16px;font-weight:800;letter-spacing:-.035em;color:var(--kd-ink);line-height:1.42;margin:2px 0 14px}
.opts{display:grid;gap:8px}
.opts .opt{text-align:left;border:1px solid #e6e9ee;background:#fff;border-radius:13px;padding:14px 15px;
  font-family:inherit;font-size:13.5px;font-weight:700;letter-spacing:-.025em;color:var(--kd-ink);cursor:pointer;line-height:1.4}
.opts .opt:active{border-color:var(--kd-ink)}
.dnaback{margin-top:14px;background:none;border:none;font-family:inherit;font-size:12px;font-weight:700;color:var(--kd-sub);text-decoration:underline;cursor:pointer;padding:0}
.dnares{text-align:center}
.dnacode{display:inline-block;font-size:11.5px;font-weight:800;letter-spacing:.16em;color:var(--kd-red)}
.dnaname{margin-top:6px;font-size:27px;font-weight:900;letter-spacing:-.05em;color:var(--kd-ink);line-height:1.2}
.dnaen{margin-top:3px;font-size:11px;font-weight:700;color:var(--kd-sub);letter-spacing:.04em;text-transform:uppercase}
.dnaone{margin:12px 0 0;font-size:14px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink)}
.dnad{margin:8px 0 0;font-size:12.5px;font-weight:500;line-height:1.7;color:var(--kd-mid);text-align:left}
.dnapair{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0 0;text-align:left}
.dnapair > div{background:#fff;border:1px solid var(--kd-line);border-radius:12px;padding:10px 12px}
.dnapair span{display:block;font-size:10.5px;font-weight:700;color:var(--kd-sub)}
.dnapair b{display:block;margin-top:2px;font-size:12.5px;font-weight:800;color:var(--kd-ink);letter-spacing:-.03em}
.dna-cardwrap{margin:16px auto 0;max-width:360px}
.dna-card{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 6px 24px rgba(17,24,39,.12)}
.dnaacts{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:14px}
.dnaacts button{height:44px;border-radius:12px;border:1px solid #dfe3e8;background:#fff;font-family:inherit;
  font-size:12.5px;font-weight:800;letter-spacing:-.02em;color:var(--kd-ink);cursor:pointer}
.dnaacts button.primary{background:var(--kd-ink);border-color:var(--kd-ink);color:#fff}
.dnalinks{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;justify-content:center}
.dnalinks a{background:#fff;border:1px solid var(--kd-line);border-radius:999px;padding:7px 11px;font-size:11.5px;font-weight:700;color:var(--kd-mid)}
.retry{margin:14px auto 0;display:block;background:none;border:none;font-family:inherit;font-size:12px;font-weight:700;color:var(--kd-sub);text-decoration:underline;cursor:pointer}
.toast2{position:fixed;left:50%;bottom:28px;transform:translate(-50%,14px);background:#111;color:#fff;border-radius:999px;
  padding:10px 16px;font-size:12px;font-weight:700;opacity:0;pointer-events:none;transition:.2s ease;z-index:60;max-width:80vw;text-align:center}
.toast2.show{opacity:1;transform:translate(-50%,0)}
.dnabox .chip{background:#fff;border:1px solid var(--kd-line)}
.typelist{list-style:none;margin:14px 0 4px;padding:0;display:grid;gap:6px}
.typelist li{display:grid;grid-template-columns:52px minmax(0,1fr);grid-template-areas:"c b" "c o";column-gap:11px;
  align-items:center;background:#fff;border:1px solid var(--kd-line);border-radius:12px;padding:10px 12px;min-width:0}
.typelist .tc{grid-area:c;font-size:10.5px;font-weight:800;letter-spacing:.08em;color:var(--kd-sub);
  background:var(--kd-tile);border-radius:7px;padding:6px 0;text-align:center}
.typelist .tb{grid-area:b;min-width:0}
.typelist .tb b{display:block;font-size:13px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink)}
.typelist .tb em{margin-left:5px;font-style:normal;font-size:10.5px;font-weight:600;color:var(--kd-sub);letter-spacing:.01em}
.typelist .to{grid-area:o;margin-top:2px;font-size:11.5px;font-weight:500;color:var(--kd-mid);letter-spacing:-.01em;line-height:1.45}
"""
    return page("덕질 DNA 테스트 — 12문항으로 찾는 16가지 수집가 유형",
                "12문항 2분 테스트로 16가지 수집가 유형 중 내 유형을 찾고, 1080×1350 결과 카드를 저장해 공유할 수 있습니다.",
                "/tools/dna-test/", body, js=dna_js(), extra_css=css_extra)


# ───────────────────────── 3. 성지 코스 빌더 ─────────────────────────
ROUTE_JS = """<script>
(function () {
  "use strict";
  var STORES = null;
  var CATNAME = { figure: "피규어", gacha: "가챠", card: "카드", lego: "레고", kuji: "쿠지", game: "게임", tech: "전자" };
  var ZONE_SEL = document.getElementById("rbZone");
  var TIME_N = { t1: 4, t2: 7, t3: 10 };

  function load() {
    var note = document.getElementById("rbNote");
    note.textContent = "매장 데이터를 불러오는 중입니다…";
    fetch("/data/stores.json", { cache: "default" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        STORES = (d && d.stores) || [];
        var zones = {};
        STORES.forEach(function (s) { zones[s.zone] = (zones[s.zone] || 0) + 1; });
        var list = Object.keys(zones).sort(function (a, b) { return zones[b] - zones[a]; }).slice(0, 18);
        ZONE_SEL.innerHTML = list.map(function (z) {
          return '<option value="' + z + '">' + z + " · " + zones[z] + "곳</option>";
        }).join("");
        note.textContent = "지도에 등록된 매장 " + STORES.length.toLocaleString("ko-KR") + "곳을 읽었습니다.";
        applyParams();
        build();
      })
      .catch(function () {
        note.textContent = "매장 데이터를 불러오지 못했습니다. 지도 탭에서 직접 확인해 주세요.";
      });
  }

  function dist(a, b) {
    var R = 6371000, toRad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toRad, dLng = (b.lng - a.lng) * toRad;
    var la1 = a.lat * toRad, la2 = b.lat * toRad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function themeFilter(s, theme) {
    var c = s.cat || "";
    if (theme === "all") return true;
    if (theme === "gacha") return c === "gacha" || c === "kuji";
    if (theme === "figure") return c === "figure" || c === "lego" || c === "game";
    if (theme === "card") return c === "card";
    if (theme === "rain") return !!s.hours && (c === "figure" || c === "card" || c === "lego" || c === "gacha");
    if (theme === "date") return c === "figure" || c === "card" || c === "gacha";
    return true;
  }

  function timeLabel(min) {
    var h = Math.floor(min / 60), m = Math.round(min % 60);
    return (h ? h + "시간 " : "") + (m ? m + "분" : "") || "0분";
  }

  function build() {
    var res = document.getElementById("rbRes");
    if (!STORES) return;
    var zone = ZONE_SEL.value;
    var theme = document.querySelector("[data-theme-on].on");
    theme = theme ? theme.getAttribute("data-theme-on") : "all";
    var timeEl = document.querySelector("[data-rb-time].on");
    var timeKey = timeEl ? timeEl.getAttribute("data-rb-time") : "t2";
    var max = TIME_N[timeKey] || 7;
    var budget = parseFloat(document.getElementById("rbBudget").value || "0") || 0;

    var pool = STORES.filter(function (s) {
      return s.zone === zone && s.lat && s.lng && themeFilter(s, theme);
    });
    if (!pool.length) {
      res.innerHTML = '<div class="res"><div class="rh"><span class="rt">결과</span><span class="rv">0곳</span></div>'
        + '<p class="small">이 지역에 조건에 맞는 매장이 없습니다. 테마를 넓히거나 다른 지역을 골라 보세요.</p></div>';
      return;
    }
    /* 가장 가까운 매장을 이어 붙이는 방식(그리디). 출발점은 목록 첫 매장. */
    var left = pool.slice().sort(function (a, b) { return (a.name || "").localeCompare(b.name || ""); });
    var route = [left.shift()];
    /* 같은 골목에 몰린 매장만 이어 붙으면 '코스'가 한 블록이 됩니다.
       이미 고른 매장과 120m 안쪽은 건너뛰고, 남는 게 없을 때만 가까운 매장을 씁니다. */
    while (left.length && route.length < max) {
      var last = route[route.length - 1], pick = -1, best = Infinity;
      for (var i = 0; i < left.length; i++) {
        var far = false;
        for (var j = 0; j < route.length; j++) { if (dist(route[j], left[i]) < 120) { far = true; break; } }
        if (far) continue;
        var d2 = dist(last, left[i]);
        if (d2 < best) { best = d2; pick = i; }
      }
      if (pick < 0) pick = 0;
      route.push(left.splice(pick, 1)[0]);
    }
    var km = 0, rows = "";
    route.forEach(function (s, i) {
      var seg = 0;
      if (i > 0) { seg = dist(route[i - 1], s) / 1000; km += seg; }
      var spend = s.cat === "figure" || s.cat === "lego" ? 8000 : 3000;
      rows += '<li><div class="rn">' + (i + 1) + ". " + (s.name || "매장") + " <span style=\\"font-size:10.5px;font-weight:700;color:var(--kd-sub)\\">" + (CATNAME[s.cat] || s.cat || "") + "</span></div>"
        + '<div class="rm">' + (s.addr || "주소 정보 없음") + (s.hours ? " · " + s.hours : " · 영업시간 미확인")
        + (i > 0 ? " · 이전 매장에서 " + seg.toFixed(1) + "km" : " · 출발") + "</div>"
        + '<div class="ra"><a href="/spot/' + s.id + '/">매장 정보</a>'
        + '<a href="/?tab=map&store=' + s.id + '">지도에서 보기</a></div></li>';
      s._spend = spend;
    });
    var walkMin = km * 15;
    var stayMin = route.length * 12;
    var totalMin = walkMin + stayMin;
    var spend = route.reduce(function (a, s) { return a + s._spend; }, 0);
    var head = '<div class="res"><div class="rh"><span class="rt">' + zone + " · " + route.length + "곳 코스</span>"
      + '<span class="rv">' + timeLabel(totalMin) + "</span></div>"
      + '<div class="verdict v-ok">도보 ' + km.toFixed(1) + "km · 이동 " + Math.round(walkMin) + "분 + 매장당 12분</div>"
      + "<ul><li><span>이동 거리</span><b>" + km.toFixed(1) + "km</b></li>"
      + "<li><span>예상 소요</span><b>" + timeLabel(totalMin) + "</b></li>"
      + "<li><span>예상 지출</span><b>" + Math.round(spend).toLocaleString("ko-KR") + "원</b></li>"
      + (budget > 0 ? "<li><span>예산 대비</span><b>" + (budget - spend >= 0 ? Math.round(budget - spend).toLocaleString("ko-KR") + "원 남음" : Math.round(spend - budget).toLocaleString("ko-KR") + "원 초과") + "</b></li>" : "")
      + "</ul></div>";
    res.innerHTML = head + '<ul class="rlist" style="margin-top:10px">' + rows + "</ul>"
      + '<p class="small">거리는 매장 좌표 사이 직선거리입니다. 실제 도로·횡단보도에 따라 더 걸릴 수 있고, 영업시간은 방문 전에 확인하세요.</p>'
      + '<p class="small"><a href="/?tab=map&zone=' + encodeURIComponent(zone) + '" style="font-weight:800;color:var(--kd-ink)">지도 탭에서 이 동네 전체 보기 →</a></p>';
  }

  function applyParams() {
    try {
      var p = new URLSearchParams(location.search);
      var th = p.get("theme"), tm = p.get("time"), zn = p.get("zone");
      if (th) {
        var tb = document.querySelector('[data-theme-on="' + th + '"]');
        if (tb) { document.querySelectorAll("[data-theme-on]").forEach(function (x) { x.classList.toggle("on", x === tb); }); }
      }
      if (tm) {
        var mb = document.querySelector('[data-rb-time="' + tm + '"]');
        if (mb) { document.querySelectorAll("[data-rb-time]").forEach(function (x) { x.classList.toggle("on", x === mb); }); }
      }
      if (zn) { ZONE_SEL.value = zn; }
    } catch (e) {}
  }
  document.querySelectorAll("[data-theme-on]").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("[data-theme-on]").forEach(function (x) { x.classList.toggle("on", x === b); });
      build();
    });
  });
  document.querySelectorAll("[data-rb-time]").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("[data-rb-time]").forEach(function (x) { x.classList.toggle("on", x === b); });
      build();
    });
  });
  ZONE_SEL.addEventListener("change", build);
  document.getElementById("rbBudget").addEventListener("input", build);
  document.getElementById("rbGo").addEventListener("click", build);
  load();
})();
</script>"""


def route_page():
    body = f"""
{toolbar()}
<h1>성지 코스 빌더</h1>
<p class="lead">지역과 테마, 가용 시간을 고르면 지도에 등록된 매장 좌표로 도보 동선을 만들어 줍니다. 매장 카드에서 상세 페이지와 지도 탭으로 바로 넘어갈 수 있습니다.</p>
<div class="panel">
<div class="ph">어디를, 무엇을 보러, 얼마나</div>
<div class="pd">지역을 고르고 테마와 시간을 정하면 가까운 순서로 코스를 짭니다.</div>
<div class="f">
<div class="full"><label class="lb">지역</label><select class="inp" id="rbZone"><option>불러오는 중…</option></select></div>
</div>
<label class="lb" style="margin-top:12px">테마</label>
<div class="seg">
<button type="button" class="on" data-theme-on="all">전체</button>
<button type="button" data-theme-on="gacha">가챠·쿠지 집중</button>
<button type="button" data-theme-on="figure">피규어·건프라</button>
<button type="button" data-theme-on="card">카드</button>
<button type="button" data-theme-on="rain">비 오는 날 실내</button>
<button type="button" data-theme-on="date">데이트 코스</button>
</div>
<label class="lb" style="margin-top:12px">가용 시간</label>
<div class="seg">
<button type="button" data-rb-time="t1">1시간 반</button>
<button type="button" class="on" data-rb-time="t2">3시간</button>
<button type="button" data-rb-time="t3">반나절</button>
</div>
<div class="f" style="margin-top:12px">
<div class="full"><label class="lb">예산(원, 선택)</label><input class="inp" id="rbBudget" inputmode="numeric" value="30000"></div>
</div>
<button class="calc-btn" id="rbGo" type="button">코스 만들기</button>
<p class="small" id="rbNote">매장 데이터를 불러오는 중입니다…</p>
<div id="rbRes" style="margin-top:12px"></div>
</div>
"""
    return page("성지 코스 빌더 — 지역·테마·시간으로 동선 만들기", "홍대·국전·용산·강남 등 지역과 테마, 가용 시간을 고르면 매장 좌표로 도보 동선과 예상 소요시간을 계산합니다.",
                "/tools/route-builder/", body, js=ROUTE_JS)


def main():
    G.GUIDE_LINKS = [(g["slug"], g["title"]) for g in G.GUIDES]
    w = G.write
    w("tools/index.html", hub())
    w("tools/calc/index.html", calc_page())
    w("tools/fake-check/index.html", fake_page())
    w("tools/route-builder/index.html", route_page())
    w("tools/dna-test/index.html", dna_page())
    G.update_sitemap([("/tools/", "0.7", "monthly"), ("/tools/calc/", "0.7", "monthly"),
                      ("/tools/dna-test/", "0.7", "monthly"),
                      ("/tools/fake-check/", "0.7", "monthly"), ("/tools/route-builder/", "0.7", "monthly")])
    print("도구 %d페이지 생성 완료" % (len(TOOLS) + 1))


if __name__ == "__main__":
    main()
