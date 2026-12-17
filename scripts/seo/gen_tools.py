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
.toolbar{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 16px}
.toolbar a{background:var(--kd-tile);color:var(--kd-mid);border-radius:999px;padding:7px 12px;
  font-size:12.5px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}
.toolbar a.on{background:var(--kd-ink);color:#fff}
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
<link rel="shortcut icon" href="/favicon.ico?v=20261210-2">
<link rel="icon" href="/favicon-32x32.png?v=20261210-2" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=20261210-2">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>{{CSS}}{{TOOLCSS}}</style>
{{LD}}</head>
<body>
<header class="topbar"><div class="in">
<a class="brand" href="/">KIDULT DROP<span>.</span></a>
<nav class="nav"><a href="/zone/">키덜트존</a><a href="/spot/">동네별 성지</a><a href="/deal/">최저가</a><a href="/used/">중고 시세</a><a href="/cal/">발매 캘린더</a><a href="/theme/">꿀팁</a></nav>
<a class="cta" href="/">실시간 최저가</a>
</div></header>
<div class="tabrow"><a href="/zone/">키덜트존</a><a href="/spot/">동네별 성지</a><a href="/deal/">최저가</a><a href="/used/">중고 시세</a><a href="/cal/">발매 캘린더</a><a href="/theme/">꿀팁</a><a href="/guide/">가이드</a><a href="/tools/" class="on">도구</a><a href="/">최저가 검색</a></div>
<main class="wrap">
{{BODY}}
{{FOOT}}
</main>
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


def toolbar(cur):
    out = ['<div class="toolbar">']
    out.append(f'<a href="/tools/"{" class=\"on\"" if cur == "" else ""}>도구 전체</a>')
    for s, t, _ in TOOLS:
        out.append(f'<a href="/tools/{s}/"{" class=\"on\"" if cur == s else ""}>{html.escape(t)}</a>')
    out.append('</div>')
    return "".join(out)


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
    out = out.replace("{{BODY}}", body).replace("{{FOOT}}", G.footer())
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
    ("/radar/", "radar", "오늘의 급매 레이더", "중앙값 −15% 매물", "실시간", "#fff0f2", "#e0325b", "3사"),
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
{G.crumb([("홈", "/"), ("도구", None)])}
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
<div class="art" style="margin-top:24px">
<h2>어떤 도구부터 쓰면 되나</h2>
<p><b>직구 관부가세 계산기</b>는 통화·환율·관세율을 직접 넣어 결제 직전 총액을 확인합니다. <b>중고 적정가 계산기</b>는 정가와 상태로 네고 범위를 잡고, <b>가챠·쿠지 예산 계산기</b>는 올클까지 드는 기대값을 계산합니다.</p>
<p><b>정품 감별기</b>는 품목별 체크리스트와 위험 신호로 정품 신뢰도를 계산하고, 판매자에게 보낼 사진 요청 문구까지 만들어 줍니다. 판정은 참고용이며 최종 확인은 판매자 사진이 가장 정확합니다.</p>
<p><b>덕질 DNA 테스트</b>는 12문항으로 수집 성향을 16유형 중 하나로 정리하고, 결과 카드를 이미지로 저장할 수 있게 합니다. <b>성지 코스 빌더</b>는 지도에 등록된 매장 데이터로 도보 동선을 만듭니다.</p>
<h2>같이 보면 좋은 글</h2>
{G.links([("배송비 포함 총액", "/guide/shipping-total-price/"), ("서울 성지 동선", "/guide/seoul-gacha-route/"), ("중고 3사 비교", "/guide/used-market-3-apps/"), ("관부가세 계산 기준", "/theme/overseas/")])}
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
    return isFinite(v) ? v : 0;
  }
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
    document.getElementById("impDuty").textContent = won(duty) + " (" + dutyRate + "%)";
    document.getElementById("impVat").textContent = won(vat) + " (10%)";
    document.getElementById("impProxyRow").textContent = won(proxy);
    document.getElementById("impCard").textContent = won(card) + " (1.5%)";
    document.getElementById("impTotal").textContent = won(total);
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
{G.crumb([("홈", "/"), ("도구", "/tools/"), ("키덜트 계산기", None)])}
<h1>키덜트 계산기</h1>
<p class="lead">직구 총액, 중고 적정가, 가챠 올클 비용을 브라우저에서 바로 계산합니다. 입력한 값은 어디에도 저장되지 않습니다.</p>
{toolbar("calc")}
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
<div class="rh"><span class="rt">관부가세 포함 총액</span><span class="rv" id="impTotal">0원</span></div>
<div class="verdict v-ok" id="impVerdict"></div>
<ul>
<li><span>물품가격(배송비 포함)</span><b id="impGoods">0원</b></li>
<li><span>달러 환산</span><b id="impUsdEq">0달러</b></li>
<li><span>통관 구분</span><b id="impLimit">-</b></li>
<li><span>과세가격(운송비 포함)</span><b id="impTaxBase">0원</b></li>
<li><span>관세</span><b id="impDuty">0원</b></li>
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

<div class="art">
<h2>계산 기준과 주의사항</h2>
<h3>관부가세</h3>
<p>물품가격이 면세 한도를 넘으면 초과분이 아니라 전체 금액에 과세됩니다. 과세가격에는 국제운송료와 보험료가 포함되고, 관세는 품목별 세율을 곱한 뒤 부가세 10%가 다시 붙습니다. 이 계산기는 목록통관 기준(미국 200달러, 그 외 150달러)을 쓰며, 같은 날 같은 판매처에서 나눠 사면 합산과세될 수 있습니다.</p>
<h3>중고 적정가</h3>
<p>개봉품은 품목별 경험값(레고 55%, 피규어 60%, 건프라 50%, 캐릭터 55%, 카드 70%)에서 시작해 상태를 가감합니다. 미개봉·봉인 상태는 이 감가를 적용하지 않고 정가의 85~100%(트레이딩 카드는 88~105%) 구간으로 계산합니다. 실제 시세는 품목·단종 여부·표본 수에 따라 크게 달라지므로, 중고 3사 중앙값과 함께 보세요. 표본이 10건 미만인 품목은 하루 사이에도 20%씩 움직입니다.</p>
<h3>가챠 올클</h3>
<p>모든 종류가 같은 확률일 때 올클까지 필요한 뽑기 횟수의 기대값은 n×(1+1/2+…+1/n)입니다. 6종이면 약 14.7회, 10종이면 29.3회입니다. 실제 가샤폰은 캐릭터별 배분이 달라 인기 캐릭터가 늦게 나오는 경우가 많고, 쿠지는 세트 구매가 가능하면 그쪽이 쌀 수 있습니다.</p>
{G.links([("관부가세 자세히", "/theme/overseas/"), ("가챠·쿠지 계산", "/guide/gacha-kuji-odds/"), ("중고 3사 비교", "/guide/used-market-3-apps/"), ("이치방쿠지 매장", "/theme/kuji/")])}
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
{G.crumb([("홈", "/"), ("도구", "/tools/"), ("정품 감별기", None)])}
<h1>정품 vs 가품 감별기</h1>
<p class="lead">품목을 고르고 사진으로 확인한 항목만 체크하세요. 항목마다 어디를 어떻게 봐야 하는지 적어 두었고, 위험 신호가 하나라도 걸리면 거래 보류로 넘깁니다.</p>
{toolbar("fake-check")}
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
<div class="art">
<h2>감별 기준은 이렇게 잡았습니다</h2>
<p>가품은 대부분 세 곳에서 걸립니다. <b>표시</b>(행택·홀로그램·각인), <b>인쇄와 마감</b>(얼굴·박음질·사출), <b>가격과 판매 이력</b>입니다. 이 세 가지 중 두 가지가 어긋나면 거래를 미루는 게 안전합니다.</p>
<p>각 항목의 배점은 가품 판별에 얼마나 결정적인지를 반영했습니다. 행택·각인처럼 위조가 어려운 항목은 2점, 인쇄 품질·판매 이력처럼 참고용인 항목은 1점입니다. 위험 신호는 점수와 별개로 깎입니다. 초저가·홀로그램 누락·각인 거부는 30~35점이 빠지고, 하나라도 있으면 신뢰도와 상관없이 <b>거래 보류</b>로 표시됩니다.</p>
<h2>품목별 실전 포인트</h2>
<h3>라부부 · 팝마트</h3>
<p>발바닥 각인의 <b>깊이</b>를 봅니다. POP MART·Kasing Lung 각인이 얕거나 테두리가 뭉개졌으면 카피입니다. 박스 홀로그램 스티커, 눈·치아 인쇄의 좌우 대칭도 함께 확인하세요. 정품 중고 중앙값은 2만 5,500원입니다.</p>
<h3>치이카와 · 산리오</h3>
<p>종이택의 <b>바코드와 © 표기</b>가 1순위입니다. 나카노(중野) 정식 원단의 결, 얼굴 자수 밀도, 박음질 간격(1cm에 4~5땀)을 봅니다. 치이카와 인형 중고 중앙값은 2만 5,000원, 산리오 인형은 1만 6,750원, 쿠로미는 1만 5,250원입니다.</p>
<h3>레고 미니피규어</h3>
<p>미피를 뒤집어 <b>스터드 위 LEGO 음각</b>을 확인합니다. 목 아래 LEGO 각인과 다리 안쪽 각인까지 봐야 합니다. 제목에 ‘호환·자체제작·커스텀’이 있으면 정품 시세와 비교하면 안 되고, 호환 미피면 세트 값에서 10~30%를 빼야 합니다.</p>
<h3>건프라</h3>
<p>박스 <b>우측 하단의 반다이 남코 로고</b>(파란·빨간)와 국내 정품 스티커, 런너의 BANDAI 각인을 봅니다. 정가 절반 이하라면 카피나 파손·부품 누락을 먼저 의심하세요. 다반 같은 비반다이 키트는 가품과 별개로 무단 복제 키트로 보는 시각이 많습니다.</p>
<h2>가품을 받았을 때</h2>
<p>플랫폼 안전결제를 썼다면 수령 후 7일 안에 분쟁 신청이 가능합니다. 계좌이체 거래는 환불이 어려우니, 고가 캐릭터는 반드시 플랫폼 결제를 쓰세요. 판매자에게 행택·각인 사진을 요구하고, 답이 없으면 플랫폼 신고로 넘어가는 게 빠릅니다.</p>
{G.links([("가품 구별 가이드", "/guide/chiikawa-sanrio-fake-check/"), ("가짜·호환품 구별법", "/theme/fake/"), ("중고 3사 시세", "/used/"), ("라부부 시세", "/used/labubu/")])}
</div>
"""
    return page("정품 vs 가품 감별기 — 라부부·치이카와·산리오·레고·건프라", "품목별 체크리스트와 위험 신호로 정품 신뢰도를 계산하고, 판매자에게 보낼 사진 요청 문구까지 만들어 주는 무료 감별 도구.",
                "/tools/fake-check/", body, js=FAKE_JS)


# ───────────────────────── 2.5 덕질 DNA 테스트 (12문항 · 16유형) ─────────────────────────
# 12문항 · 16유형 데이터 (2026-12-17)
DNA_TYPES = [["GHPK", "성배 수호자", "Grail Keeper", "단종은 다시 오지 않는다", "값이 오르는 것보다 ‘다시 안 나온다’는 사실에 마음이 움직입니다. 최저가를 오래 지켜보다가, 결국 미개봉으로 남겨 둡니다.", [92, 38, 88], "GHPD", "SRFD", "#0E1B33", "#263D63", "#E7B65A", "grail"], ["GHPD", "아카이브 큐레이터", "Archive Curator", "모으고, 벌려 놓고, 기록한다", "희귀한 것을 싸게 사서 제자리에 두는 데 만족이 큽니다. 박스와 설명서까지 함께 진열하는 몇 안 되는 유형입니다.", [88, 40, 90], "GHPK", "SRFK", "#15171E", "#2C323E", "#D8B463", "archive"], ["GHFK", "숨은 보물 사냥꾼", "Treasure Hunter", "남들이 안 보는 자리를 판다", "각인은 잘 안 보지만, 어디에 뭐가 있는지는 압니다. 벌크 더미와 오래된 매물 글에서 값을 찾아냅니다.", [90, 52, 58], "GHRD", "SHPK", "#152A22", "#2E4B3D", "#8FD6A9", "compass"], ["GHFD", "빈티지 스타일리스트", "Vintage Stylist", "분위기가 값이다", "세트 구성보다 화면에 놓였을 때의 느낌을 먼저 봅니다. 오래된 프린트와 색 바램도 취향으로 받아들입니다.", [84, 60, 62], "GHRK", "SHPK", "#2A1E2E", "#4A3050", "#D6A6E0", "record"], ["GRPK", "봉인 수집가", "Sealed Collector", "실링은 뜯지 않는다", "상태 확인에 엄격하고, 사면 그대로 봉인해 둡니다. 몇 년 뒤에도 개봉하지 않는 것이 이 유형의 자랑입니다.", [48, 86, 92], "GRPD", "SHFD", "#111424", "#26204A", "#9AA8FF", "seal"], ["GRPD", "한정판 쇼맨", "Limited Showman", "한정판은 보여 줘야 한다", "공개런에 나가서 사고, 오자마자 조명 아래 세웁니다. 구매도 진열도 남들보다 빠릅니다.", [44, 90, 88], "GRPK", "SHFK", "#2A1030", "#5A2050", "#FF9BD2", "spotlight"], ["GRFK", "감성 소장가", "Mood Keeper", "값보다 기분", "비싸게 사도 좋고, 싸게 사도 좋습니다. 기준은 그날의 마음이고, 산 물건은 조용히 오래 곁에 둡니다.", [52, 84, 55], "GRFD", "SHPK", "#1E1B16", "#3A3226", "#E4C07A", "heart"], ["GRFD", "디오라마 연출가", "Diorama Director", "배치가 완성이다", "물건 하나보다 장면을 삽니다. 새로 들인 피규어 때문에 장식장 전체를 다시 짜는 일이 잦습니다.", [46, 88, 60], "GRFK", "SHPK", "#101E2A", "#1F4257", "#7FD1E0", "frame"], ["SHPK", "도감 완성자", "Codex Completer", "빈칸이 있으면 못 견딘다", "한 시리즈를 정하면 끝까지 모읍니다. 화려한 한정판보다 빠진 칸을 채우는 데 집중하고, 목록을 정리해 둡니다.", [94, 42, 78], "SHPD", "GRFD", "#122A2A", "#1E4A47", "#6FE0C8", "grid"], ["SHPD", "도감 큐레이터", "Codex Curator", "모은 것을 체계로 만든다", "시리즈를 순서대로 채우고, 도감과 시세를 함께 관리합니다. 컬렉션이 곧 데이터베이스입니다.", [90, 46, 82], "SHPK", "GRFK", "#1A2233", "#2E3F5C", "#A9C4FF", "gridstar"], ["SHFK", "조용한 완성형", "Quiet Completer", "말없이 한 세트를 끝낸다", "자랑하지 않지만 어느새 전권이 모여 있습니다. 상태만 좋으면 가격은 크게 따지지 않습니다.", [92, 50, 52], "SHFD", "GRPD", "#1C1C22", "#33333D", "#C9CDD6", "target"], ["SHFD", "컬렉션 디자이너", "Collection Designer", "한 세트를 한 장면으로", "시리즈를 다 모은 다음, 그 시리즈로 공간을 꾸밉니다. 사진으로 남겨 두는 것도 이 유형의 일부입니다.", [86, 56, 56], "SHFK", "GRPK", "#231A2E", "#3E2C55", "#C0A2FF", "venn"], ["SRPK", "정품 올콜렉터", "Authentic All-Collector", "정품으로만 채운다", "빠르게 사 모으되, 정품 각인과 행택은 반드시 확인합니다. 호환품이 섞이는 걸 가장 싫어합니다.", [50, 82, 86], "SRPD", "GHFD", "#221018", "#4A1D2C", "#FF8FA3", "shield"], ["SRPD", "시리즈 아카이비스트", "Series Archivist", "다 모으고, 순서대로 남긴다", "세트를 통째로 사서 연도별로 정리합니다. 팔 때도 구성과 이력을 함께 넘깁니다.", [46, 86, 84], "SRPK", "GHFK", "#2A1408", "#55280F", "#FFB27A", "layers"], ["SRFK", "도파민 가챠 헌터", "Dopamine Gacha Hunter", "뽑는 순간이 목적이다", "올클보다 오늘 뭐가 나올지가 궁금합니다. 중복은 금방 정리하고, 다음 신작을 기다립니다.", [54, 96, 48], "SRFD", "GHPK", "#171A2E", "#2C2F66", "#7C8CFF", "capsule"], ["SRFD", "오픈런 축제가", "Open-Run Festival", "줄 서는 아침이 제일 신난다", "발매일 아침 매장 앞이 가장 즐겁습니다. 사고 나면 바로 사진을 올리고, 다음 행사를 찾습니다.", [48, 98, 52], "SRFK", "GHPK", "#241026", "#4B1B4E", "#FF7AC8", "confetti"]]

DNA_Q = [["새 세트가 나왔을 때 가장 먼저 보는 건?", [["단종·한정 표기", "G"], ["시리즈 몇 번째인지", "S"], ["리셀 프리미엄이 붙을지", "G"], ["도감 빈칸이 채워지는지", "S"]]], ["3년 뒤 장식장에 남아 있으면 하는 건?", [["지금은 아무도 안 찾는 단종 세트", "G"], ["그 시리즈 전권", "S"], ["한정 수량 각인이 들어간 것", "G"], ["빠짐없이 모은 한 세트", "S"]]], ["중고 목록에서 눈이 먼저 가는 말은?", [["단종·절판", "G"], ["전권·일괄", "S"], ["초판·한정판", "G"], ["구성 완비", "S"]]], ["한정판 공지가 뜨자마자 드는 생각은?", [["최저가 몇 군데를 비교한다", "H"], ["일단 예약부터 누른다", "R"], ["쿠폰·카드 할인을 계산한다", "H"], ["오픈런 동선을 짠다", "R"]]], ["마음에 드는 물건을 발견했을 때 평소 행동은?", [["며칠 묵혀 가격을 지켜본다", "H"], ["없어질 것 같으면 바로 산다", "R"], ["장바구니에 넣고 세일을 기다린다", "H"], ["매장에 있으면 그날 간다", "R"]]], ["지난 1년, 가장 자주 한 행동은?", [["최저가 알림을 걸어 둔다", "H"], ["오픈런·현장 대기를 한다", "R"], ["중고 매물을 검색한다", "H"], ["신작 공지를 확인한다", "R"]]], ["사진만 있는 중고 매물, 어디서 판단이 갈리나?", [["각인·행택 사진이 없으면 사지 않는다", "P"], ["사진과 설명이 믿음직하면 산다", "F"], ["판매 이력과 후기를 먼저 본다", "P"], ["직접 볼 수 있으면 산다", "F"]]], ["친구가 “이거 진짜야?”라고 물으면?", [["각인을 확대해서 보여 준다", "P"], ["그냥 믿으라고 한다", "F"], ["구매처 영수증을 꺼낸다", "P"], ["촉이 그렇다고 말한다", "F"]]], ["싸게 나온 매물에서 가장 먼저 확인하는 건?", [["정품 표시(홀로그램·로고)", "P"], ["전체 실루엣과 색", "F"], ["제조사·유통 각인", "P"], ["찍힌 사진의 질감", "F"]]], ["물건이 도착하면 가장 먼저 하는 일은?", [["박스째 보관 자리로 옮긴다", "K"], ["장식장에서 위치를 잡는다", "D"], ["실링과 비닐 상태를 확인한다", "K"], ["조명 켜고 사진부터 찍는다", "D"]]], ["장식장은 어떤 편인가?", [["박스와 설명서까지 정리해 둔다", "K"], ["계절마다 배치를 바꾼다", "D"], ["직사광선과 습도부터 막는다", "K"], ["손님에게 먼저 보여 준다", "D"]]], ["SNS에 컬렉션을 올리는 편인가?", [["올리지 않는다. 혼자 본다", "K"], ["새로 들이면 올린다", "D"], ["팔 때만 사진을 찍는다", "K"], ["배치가 바뀔 때마다 올린다", "D"]]]]

DNA_AXES = [["G", "S"], ["H", "R"], ["P", "F"], ["K", "D"]]

DNA_JS = """<script>
(function () {
  "use strict";

  var T = {"GHPK":{"n":"성배 수호자","e":"Grail Keeper","o":"단종은 다시 오지 않는다","d":"값이 오르는 것보다 ‘다시 안 나온다’는 사실에 마음이 움직입니다. 최저가를 오래 지켜보다가, 결국 미개봉으로 남겨 둡니다.","st":[92,38,88],"best":"GHPD","worst":"SRFD","c1":"#0E1B33","c2":"#263D63","ac":"#E7B65A","sy":"grail"},"GHPD":{"n":"아카이브 큐레이터","e":"Archive Curator","o":"모으고, 벌려 놓고, 기록한다","d":"희귀한 것을 싸게 사서 제자리에 두는 데 만족이 큽니다. 박스와 설명서까지 함께 진열하는 몇 안 되는 유형입니다.","st":[88,40,90],"best":"GHPK","worst":"SRFK","c1":"#15171E","c2":"#2C323E","ac":"#D8B463","sy":"archive"},"GHFK":{"n":"숨은 보물 사냥꾼","e":"Treasure Hunter","o":"남들이 안 보는 자리를 판다","d":"각인은 잘 안 보지만, 어디에 뭐가 있는지는 압니다. 벌크 더미와 오래된 매물 글에서 값을 찾아냅니다.","st":[90,52,58],"best":"GHRD","worst":"SHPK","c1":"#152A22","c2":"#2E4B3D","ac":"#8FD6A9","sy":"compass"},"GHFD":{"n":"빈티지 스타일리스트","e":"Vintage Stylist","o":"분위기가 값이다","d":"세트 구성보다 화면에 놓였을 때의 느낌을 먼저 봅니다. 오래된 프린트와 색 바램도 취향으로 받아들입니다.","st":[84,60,62],"best":"GHRK","worst":"SHPK","c1":"#2A1E2E","c2":"#4A3050","ac":"#D6A6E0","sy":"record"},"GRPK":{"n":"봉인 수집가","e":"Sealed Collector","o":"실링은 뜯지 않는다","d":"상태 확인에 엄격하고, 사면 그대로 봉인해 둡니다. 몇 년 뒤에도 개봉하지 않는 것이 이 유형의 자랑입니다.","st":[48,86,92],"best":"GRPD","worst":"SHFD","c1":"#111424","c2":"#26204A","ac":"#9AA8FF","sy":"seal"},"GRPD":{"n":"한정판 쇼맨","e":"Limited Showman","o":"한정판은 보여 줘야 한다","d":"공개런에 나가서 사고, 오자마자 조명 아래 세웁니다. 구매도 진열도 남들보다 빠릅니다.","st":[44,90,88],"best":"GRPK","worst":"SHFK","c1":"#2A1030","c2":"#5A2050","ac":"#FF9BD2","sy":"spotlight"},"GRFK":{"n":"감성 소장가","e":"Mood Keeper","o":"값보다 기분","d":"비싸게 사도 좋고, 싸게 사도 좋습니다. 기준은 그날의 마음이고, 산 물건은 조용히 오래 곁에 둡니다.","st":[52,84,55],"best":"GRFD","worst":"SHPK","c1":"#1E1B16","c2":"#3A3226","ac":"#E4C07A","sy":"heart"},"GRFD":{"n":"디오라마 연출가","e":"Diorama Director","o":"배치가 완성이다","d":"물건 하나보다 장면을 삽니다. 새로 들인 피규어 때문에 장식장 전체를 다시 짜는 일이 잦습니다.","st":[46,88,60],"best":"GRFK","worst":"SHPK","c1":"#101E2A","c2":"#1F4257","ac":"#7FD1E0","sy":"frame"},"SHPK":{"n":"도감 완성자","e":"Codex Completer","o":"빈칸이 있으면 못 견딘다","d":"한 시리즈를 정하면 끝까지 모읍니다. 화려한 한정판보다 빠진 칸을 채우는 데 집중하고, 목록을 정리해 둡니다.","st":[94,42,78],"best":"SHPD","worst":"GRFD","c1":"#122A2A","c2":"#1E4A47","ac":"#6FE0C8","sy":"grid"},"SHPD":{"n":"도감 큐레이터","e":"Codex Curator","o":"모은 것을 체계로 만든다","d":"시리즈를 순서대로 채우고, 도감과 시세를 함께 관리합니다. 컬렉션이 곧 데이터베이스입니다.","st":[90,46,82],"best":"SHPK","worst":"GRFK","c1":"#1A2233","c2":"#2E3F5C","ac":"#A9C4FF","sy":"gridstar"},"SHFK":{"n":"조용한 완성형","e":"Quiet Completer","o":"말없이 한 세트를 끝낸다","d":"자랑하지 않지만 어느새 전권이 모여 있습니다. 상태만 좋으면 가격은 크게 따지지 않습니다.","st":[92,50,52],"best":"SHFD","worst":"GRPD","c1":"#1C1C22","c2":"#33333D","ac":"#C9CDD6","sy":"target"},"SHFD":{"n":"컬렉션 디자이너","e":"Collection Designer","o":"한 세트를 한 장면으로","d":"시리즈를 다 모은 다음, 그 시리즈로 공간을 꾸밉니다. 사진으로 남겨 두는 것도 이 유형의 일부입니다.","st":[86,56,56],"best":"SHFK","worst":"GRPK","c1":"#231A2E","c2":"#3E2C55","ac":"#C0A2FF","sy":"venn"},"SRPK":{"n":"정품 올콜렉터","e":"Authentic All-Collector","o":"정품으로만 채운다","d":"빠르게 사 모으되, 정품 각인과 행택은 반드시 확인합니다. 호환품이 섞이는 걸 가장 싫어합니다.","st":[50,82,86],"best":"SRPD","worst":"GHFD","c1":"#221018","c2":"#4A1D2C","ac":"#FF8FA3","sy":"shield"},"SRPD":{"n":"시리즈 아카이비스트","e":"Series Archivist","o":"다 모으고, 순서대로 남긴다","d":"세트를 통째로 사서 연도별로 정리합니다. 팔 때도 구성과 이력을 함께 넘깁니다.","st":[46,86,84],"best":"SRPK","worst":"GHFK","c1":"#2A1408","c2":"#55280F","ac":"#FFB27A","sy":"layers"},"SRFK":{"n":"도파민 가챠 헌터","e":"Dopamine Gacha Hunter","o":"뽑는 순간이 목적이다","d":"올클보다 오늘 뭐가 나올지가 궁금합니다. 중복은 금방 정리하고, 다음 신작을 기다립니다.","st":[54,96,48],"best":"SRFD","worst":"GHPK","c1":"#171A2E","c2":"#2C2F66","ac":"#7C8CFF","sy":"capsule"},"SRFD":{"n":"오픈런 축제가","e":"Open-Run Festival","o":"줄 서는 아침이 제일 신난다","d":"발매일 아침 매장 앞이 가장 즐겁습니다. 사고 나면 바로 사진을 올리고, 다음 행사를 찾습니다.","st":[48,98,52],"best":"SRFK","worst":"GHPK","c1":"#241026","c2":"#4B1B4E","ac":"#FF7AC8","sy":"confetti"}};
  var Q = [["새 세트가 나왔을 때 가장 먼저 보는 건?",[["단종·한정 표기","G"],["시리즈 몇 번째인지","S"],["리셀 프리미엄이 붙을지","G"],["도감 빈칸이 채워지는지","S"]]],["3년 뒤 장식장에 남아 있으면 하는 건?",[["지금은 아무도 안 찾는 단종 세트","G"],["그 시리즈 전권","S"],["한정 수량 각인이 들어간 것","G"],["빠짐없이 모은 한 세트","S"]]],["중고 목록에서 눈이 먼저 가는 말은?",[["단종·절판","G"],["전권·일괄","S"],["초판·한정판","G"],["구성 완비","S"]]],["한정판 공지가 뜨자마자 드는 생각은?",[["최저가 몇 군데를 비교한다","H"],["일단 예약부터 누른다","R"],["쿠폰·카드 할인을 계산한다","H"],["오픈런 동선을 짠다","R"]]],["마음에 드는 물건을 발견했을 때 평소 행동은?",[["며칠 묵혀 가격을 지켜본다","H"],["없어질 것 같으면 바로 산다","R"],["장바구니에 넣고 세일을 기다린다","H"],["매장에 있으면 그날 간다","R"]]],["지난 1년, 가장 자주 한 행동은?",[["최저가 알림을 걸어 둔다","H"],["오픈런·현장 대기를 한다","R"],["중고 매물을 검색한다","H"],["신작 공지를 확인한다","R"]]],["사진만 있는 중고 매물, 어디서 판단이 갈리나?",[["각인·행택 사진이 없으면 사지 않는다","P"],["사진과 설명이 믿음직하면 산다","F"],["판매 이력과 후기를 먼저 본다","P"],["직접 볼 수 있으면 산다","F"]]],["친구가 “이거 진짜야?”라고 물으면?",[["각인을 확대해서 보여 준다","P"],["그냥 믿으라고 한다","F"],["구매처 영수증을 꺼낸다","P"],["촉이 그렇다고 말한다","F"]]],["싸게 나온 매물에서 가장 먼저 확인하는 건?",[["정품 표시(홀로그램·로고)","P"],["전체 실루엣과 색","F"],["제조사·유통 각인","P"],["찍힌 사진의 질감","F"]]],["물건이 도착하면 가장 먼저 하는 일은?",[["박스째 보관 자리로 옮긴다","K"],["장식장에서 위치를 잡는다","D"],["실링과 비닐 상태를 확인한다","K"],["조명 켜고 사진부터 찍는다","D"]]],["장식장은 어떤 편인가?",[["박스와 설명서까지 정리해 둔다","K"],["계절마다 배치를 바꾼다","D"],["직사광선과 습도부터 막는다","K"],["손님에게 먼저 보여 준다","D"]]],["SNS에 컬렉션을 올리는 편인가?",[["올리지 않는다. 혼자 본다","K"],["새로 들이면 올린다","D"],["팔 때만 사진을 찍는다","K"],["배치가 바뀔 때마다 올린다","D"]]]];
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


def dna_page():
    types_rows = "".join(
        f'<li><span class="tc">{t[0]}</span><span class="tb"><b>{t[1]}</b><em>{t[2]}</em></span>'
        f'<span class="to">{t[3]}</span></li>' for t in DNA_TYPES)
    body = f"""
{G.crumb([("홈", "/"), ("도구", "/tools/"), ("덕질 DNA 테스트", None)])}
<h1>덕질 DNA 테스트</h1>
<p class="lead">12문항, 2분. 수집 성향을 16유형으로 정리합니다. 결과 카드는 1080×1350 PNG로 저장해 스토리에 올릴 수 있습니다.</p>
{toolbar("dna-test")}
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
<div class="art">
<h2>16유형은 이렇게 갈립니다</h2>
<p>네 가지 축으로 나눕니다. <b>무엇을 모으는지</b>(희귀 G / 시리즈 S), <b>어떻게 사는지</b>(최저가 사냥 H / 즉시 질주 R), <b>무엇으로 판단하는지</b>(정품 검증 P / 감각 F), <b>어떻게 간직하는지</b>(미개봉 보관 K / 진열 공유 D)입니다.</p>
<p>문항마다 답 하나가 축 점수 1점이 됩니다. 축마다 3문항씩이라 최대 3점, 동점이면 앞 글자(희귀·사냥·검증·보관)가 됩니다. 점수는 결과 카드의 세 지표(최저가 집착도·충동 지름력·희귀템 감별력)로 환산해 보여 줍니다.</p>
<ul class="typelist">{types_rows}</ul>
<h2>이 테스트는 어떻게 쓰나요</h2>
<p>결과 카드는 화면에 보이는 그대로 1080×1350 PNG로 저장됩니다. 유형마다 착한 궁합과 상극 유형을 표시하고, 아래 링크로 레이더·성지 코스·키덜트존에 바로 넘어갈 수 있습니다.</p>
<p>응답은 브라우저 밖으로 나가지 않습니다. 서버에 저장하지 않으니 다시 하면 처음부터 시작합니다.</p>
{G.links([("성지 코스 빌더", "/tools/route-builder/"), ("가챠·쿠지 계산", "/tools/calc/?tab=gacha"), ("가품 감별기", "/tools/fake-check/"), ("중고 시세", "/used/")])}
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
                "/tools/dna-test/", body, js=DNA_JS, extra_css=css_extra)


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
{G.crumb([("홈", "/"), ("도구", "/tools/"), ("성지 코스 빌더", None)])}
<h1>성지 코스 빌더</h1>
<p class="lead">지역과 테마, 가용 시간을 고르면 지도에 등록된 매장 좌표로 도보 동선을 만들어 줍니다. 매장 카드에서 상세 페이지와 지도 탭으로 바로 넘어갈 수 있습니다.</p>
{toolbar("route-builder")}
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
<div class="art">
<h2>코스는 이렇게 만듭니다</h2>
<p>지도에 등록된 매장 좌표를 읽어, 선택한 지역·테마에 맞는 매장만 남깁니다. 그다음 이름순 첫 매장에서 출발해 가장 가까운 매장을 이어 붙이는 방식으로 순서를 정합니다. 가용 시간에 따라 4곳·7곳·10곳으로 코스 길이를 제한합니다.</p>
<p>이동 시간은 직선거리에 도보 속도(1km당 15분)를 곱하고, 매장마다 12분을 머무는 것으로 계산합니다. 실제 도로와 횡단보도에 따라 더 걸릴 수 있고, 계단·골목이 많은 동네는 20% 정도 여유를 두는 게 좋습니다.</p>
<h2>테마별로 이렇게 다릅니다</h2>
<h3>가챠·쿠지 집중</h3>
<p>가챠 매장과 이치방쿠지 취급 매장만 모읍니다. 1회 500~1,500원이라 매장마다 한 번씩만 뽑아도 만 원 안팎이 나옵니다.</p>
<h3>피규어·건프라</h3>
<p>피규어·레고·게임 매장을 묶습니다. 국전·용산처럼 건물 안에 매장이 모인 동네가 동선이 짧습니다.</p>
<h3>비 오는 날 실내</h3>
<p>영업시간이 확인된 매장만 골라, 문 닫을 시간에 헛걸음하는 일을 줄입니다. 실내 몰에 입점한 매장이 많은 동네가 유리합니다.</p>
<h3>데이트 코스</h3>
<p>피규어·카드·가챠 매장을 섞어 4~7곳으로 짧게 돕니다. 한 곳에 오래 머무는 것보다 여러 곳을 가볍게 보는 구성입니다.</p>
{G.links([("서울 성지 동선 가이드", "/guide/seoul-gacha-route/"), ("동네별 성지 전체", "/spot/"), ("도보 동선 코스", "/theme/walking/"), ("발매 캘린더", "/cal/")])}
<p class="small">매장 정보는 공개 정보를 정리한 것으로, 영업시간·휴무는 바뀔 수 있습니다. 방문 전 매장에 확인하세요.</p>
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
