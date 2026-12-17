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
.chklist li{margin:0 0 6px}
.chklist label{display:flex;gap:9px;align-items:flex-start;background:#fff;border:1px solid var(--kd-line);
  border-radius:11px;padding:10px 12px;font-size:12.5px;font-weight:600;line-height:1.5;color:var(--kd-mid);cursor:pointer}
.chklist input{margin:2px 0 0;width:16px;height:16px;accent-color:#111;flex:0 0 auto}
.chklist input:checked + span{color:var(--kd-ink);font-weight:700}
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
def hub():
    cards = "".join(
        f'<a class="gcard" href="/tools/{s}/"><div class="gt">{html.escape(t)}</div><div class="gd">{html.escape(d)}</div>'
        f'<div class="gm">무료 · 로그인 없음</div></a>' for s, t, d in TOOLS)
    body = f"""
{G.crumb([("홈", "/"), ("도구", None)])}
<h1>키덜트드롭 도구</h1>
<p class="lead">사기 전에 계산하고, 받기 전에 확인하는 도구 다섯 가지입니다. 응답과 입력값은 서버에 저장하지 않고, 계산은 브라우저 안에서만 합니다.</p>
{G.stat_row([("도구", "5종"), ("로그인", "없음"), ("지도 매장", f"{G.N_STORES:,}곳"), ("중고 표본", "1,516건")])}
<div class="gcards">{cards}<a class="gcard" href="/radar/"><div class="gt">오늘의 급매 레이더</div><div class="gd">중고 3사에서 중앙값보다 15% 이상 싼 매물만 자동으로</div><div class="gm">레이더 · 매일 갱신</div></a></div>
<div class="art" style="margin-top:20px">
<h2>어떻게 쓰나</h2>
<p><b>키덜트 계산기</b>는 직구 총액, 중고 적정가, 가챠 올클 예상 비용을 한 화면에서 계산합니다. 관부가세는 통화·환율·관세율을 직접 넣을 수 있어, 결제 직전 실제 금액으로 확인하기 좋습니다.</p>
<p><b>정품 vs 가품 감별기</b>는 카테고리를 고르고 사진으로 확인한 항목을 체크하면 신뢰도와 남은 확인 항목을 알려 줍니다. 판정은 참고용이고, 최종 확인은 판매자에게 사진을 요청하는 게 정확합니다.</p>
<p><b>덕질 DNA 테스트</b>는 8문항으로 수집 성향을 찾고, 결과 카드를 이미지로 저장해 스토리에 올릴 수 있게 합니다. 유형별로 검색어와 성지 코스가 연결됩니다.</p>
<p><b>존버 vs 손절 판독기</b>는 구매가와 보유 기간을 넣으면 중고 3사 실시간 매물로 시세를 계산해 존버·분할익절·손절을 가릅니다. 매물이 적으면 참고 시세로 계산합니다.</p>
<p><b>성지 코스 빌더</b>는 지도에 등록된 매장 데이터로 지역·테마·시간에 맞는 도보 동선을 만듭니다. 매장 카드에서 상세 페이지와 지도 탭으로 바로 넘어갈 수 있습니다.</p>
<h2>같이 보면 좋은 글</h2>
{G.links([("배송비 포함 총액", "/guide/shipping-total-price/"), ("서울 성지 동선", "/guide/seoul-gacha-route/"), ("중고 3사 비교", "/guide/used-market-3-apps/"), ("관부가세 계산 기준", "/theme/overseas/")])}
</div>
"""
    return page("키덜트드롭 도구 — 계산기·감별기·DNA 테스트·코스 빌더", "직구 관부가세와 중고 적정가, 가챠 올클 비용을 계산하고, 정품 감별·덕질 DNA 테스트·성지 코스 빌더·급매 레이더까지 무료로 쓰는 도구 모음.",
                "/tools/", body)


# ───────────────────────── 1. 계산기 3종 ─────────────────────────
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
  function calcUsed() {
    var retail = n("usRetail");
    var cat = document.getElementById("usCat").value;
    var base = CAT_BASE[cat] || 0.55;
    var checks = {
      sealed: document.getElementById("usSealed").checked,
      box: document.getElementById("usBox").checked,
      manual: document.getElementById("usManual").checked,
      complete: document.getElementById("usComplete").checked,
      clean: document.getElementById("usClean").checked
    };
    var rate = base;
    if (checks.sealed) rate += 0.20;
    if (checks.box) rate += 0.05;
    if (checks.manual) rate += 0.03;
    if (checks.complete) rate += 0.07;
    if (checks.clean) rate += 0.03; else rate -= 0.10;
    if (rate < 0.15) rate = 0.15;
    if (rate > 1.05) rate = 1.05;
    var point = retail * rate;
    var lo = point * 0.92, hi = point * 1.08;
    document.getElementById("usRate").textContent = pct(rate * 100);
    document.getElementById("usRange").textContent = won(lo) + " ~ " + won(hi);
    document.getElementById("usPoint").textContent = won(point);
    document.getElementById("usRetailRow").textContent = won(retail) + " · 정가 대비 " + pct(rate * 100);
    var minus = [];
    if (!checks.clean) minus.push("변색·파손");
    if (!checks.complete) minus.push("구성 누락");
    if (!checks.box) minus.push("박스 없음");
    document.getElementById("usMinus").textContent = minus.length ? minus.join(" · ") : "없음";
    var v = document.getElementById("usVerdict");
    if (rate >= 0.8) { v.className = "verdict v-ok"; v.textContent = "미개봉·구성 완비에 가까운 상태입니다. 이 경우 정가의 80% 안팎까지 부르는 매물이 있습니다."; }
    else if (rate >= 0.5) { v.className = "verdict v-warn"; v.textContent = "개봉·사용감이 반영된 일반적인 중고 구간입니다. 같은 상태 매물 3개 이상과 비교해 보세요."; }
    else { v.className = "verdict v-bad"; v.textContent = "구성 누락·변색이 겹친 상태입니다. 정가의 절반 아래로 부르는 게 맞고, 사진으로 하자를 확인해야 합니다."; }
    show("usRes");
  }
  document.getElementById("usGo").addEventListener("click", calcUsed);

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
<div class="panel" id="calcImport">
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

<div class="panel">
<div class="ph">② 중고 적정가 · 네고 판독</div>
<div class="pd">정가와 상태를 넣으면 정가 대비 적정 시세 범위를 계산합니다. 실제 거래가는 중고 3사 중앙값이 더 정확합니다.</div>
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

<div class="panel">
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
<p>정가 대비 비율은 품목별 경험값(레고 55%, 피규어 60%, 건프라 50%, 캐릭터 55%, 카드 70%)에서 시작해 상태를 가감합니다. 실제 시세는 품목·단종 여부·표본 수에 따라 크게 달라지므로, 중고 3사 중앙값과 함께 보세요. 표본이 10건 미만인 품목은 하루 사이에도 20%씩 움직입니다.</p>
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
  var DATA = {
    labubu: {
      name: "라부부 · 팝마트",
      base: 25500,
      items: [
        ["박스 홀로그램 스티커가 있다", 2, "팝마트 정품 박스에는 홀로그램 스티커가 붙어 있습니다. 스티커를 가린 사진이면 추가 요청하세요."],
        ["발바닥·꼬리에 각인이 있다", 2, "정품은 발바닥이나 꼬리 쪽에 브랜드 각인이 있습니다. 각인이 없거나 뭉개졌으면 가품을 의심하세요."],
        ["치아·눈 인쇄가 선명하다", 2, "인쇄가 번지거나 좌우 눈 크기가 다르면 가품입니다. 얼굴 확대 사진을 요청하세요."],
        ["정가의 60% 이상 가격이다", 2, "블라인드박스 정가는 2만 원 안팎입니다. 1만 원 이하 매물은 가품이거나 파손품입니다."],
        ["판매 이력과 실사진이 있다", 1, "같은 상품을 수십 개 연속 올리는 판매자는 재고형 가품일 수 있습니다."],
        ["구성품 설명이 정품과 같다", 1, "카드·파우치 등 구성품이 정품 구성과 맞는지 확인하세요."]
      ],
      tip: "라부부는 정품 중고 중앙값이 2만 5,500원입니다. 이 값의 절반 이하라면 사진을 더 받으세요."
    },
    chiikawa: {
      name: "치이카와",
      base: 25000,
      items: [
        ["행택과 © 표기가 있다", 2, "정품은 꼬리표에 브랜드 표기가 있습니다. 행택을 가린 사진만 있으면 요청하세요."],
        ["얼굴 인쇄가 선명하다", 2, "눈·볼 인쇄가 번지거나 좌우가 다르면 가품입니다."],
        ["박음질 간격이 일정하다", 2, "정품은 솔기가 안쪽으로 들어가고 실밥이 겉으로 나오지 않습니다."],
        ["원단 질감이 촘촘하다", 1, "가품은 원단이 얇고 보풀이 잘 생깁니다."],
        ["정가의 60% 이상 가격이다", 1, "중고 중앙값 2만 5,000원과 비교해 지나치게 싸면 의심하세요."],
        ["판매처가 공식·정식 유통이다", 1, "공식몰·대형마트·정식 유통 매장인지 확인하세요."]
      ],
      tip: "치이카와 인형은 정품 중고 중앙값이 2만 5,000원입니다. 1만 원 이하 매물은 파손·가품을 먼저 확인하세요."
    },
    sanrio: {
      name: "산리오",
      base: 16750,
      items: [
        ["행택에 홀로그램·정품 표시가 있다", 2, "산리오 정품 행택에는 정품 표시가 있습니다."],
        ["© SANRIO 각인이 있다", 2, "발·꼬리표·천에 © 표기가 각인돼 있습니다."],
        ["색과 비율이 정품과 같다", 2, "가품은 얼굴이 넓거나 팔이 짧습니다. 정품 사진과 비교하세요."],
        ["박음질이 일정하다", 1, "솔기 간격과 마감을 확인하세요."],
        ["정가의 60% 이상 가격이다", 1, "산리오 인형 중고 중앙값은 1만 6,750원입니다."],
        ["판매 이력과 실사진이 있다", 1, "다른 매물 사진을 돌려 쓰는 경우가 있습니다."]
      ],
      tip: "쿠로미 인형 중고 중앙값은 1만 5,250원, 산리오 인형은 1만 6,750원입니다. 이보다 크게 낮으면 상태를 먼저 보세요."
    },
    lego: {
      name: "레고 미니피규어",
      base: 0,
      items: [
        ["스터드에 LEGO 각인이 있다", 2, "정품 브릭 스터드에는 LEGO 로고가 찍혀 있습니다."],
        ["미피 발·다리·목에 각인이 있다", 2, "각인이 없거나 뭉개져 있으면 호환품입니다."],
        ["얼굴 인쇄가 선명하다", 2, "호환 미피는 인쇄가 번지고 색이 다릅니다."],
        ["색·비율이 정품과 같다", 1, "호환 미피는 팔·다리 길이와 색감이 다릅니다."],
        ["제목에 호환·자체제작이 없다", 2, "‘레고 호환’ ‘중국산’ ‘커스텀’ 문구가 있으면 정품이 아닙니다."],
        ["미피 확대 사진이 있다", 1, "박스 없는 벌크는 각인 확대 사진을 요청하세요."]
      ],
      tip: "미피가 호환품이면 세트 값에서 미피 몫(10~30%)을 빼고 계산해야 합니다."
    },
    gunpla: {
      name: "건프라 (반다이)",
      base: 0,
      items: [
        ["박스에 반다이 로고·정품 스티커가 있다", 2, "국내 정품은 박스에 반다이 로고와 유통 스티커가 붙습니다."],
        ["런너에 BANDAI 각인이 있다", 2, "런너 끝부분에 각인이 있습니다. 없으면 카피를 의심하세요."],
        ["성형색과 사출 상태가 깔끔하다", 1, "카피는 사출 자국과 색 얼룩이 눈에 띕니다."],
        ["설명서 인쇄가 선명하다", 1, "카피는 설명서 글자가 뭉개져 있습니다."],
        ["정가의 50% 이상 가격이다", 2, "정가 절반 이하라면 카피나 파손품입니다."],
        ["판매처가 공식·정식 유통이다", 1, "반다이 공식몰·건담베이스·정식 유통 여부를 확인하세요."]
      ],
      tip: "다반 같은 비반다이 키트는 가품과 별개로 무단 복제 키트로 보는 시각이 많습니다. 가격이 절반 이하면 이 차이를 감안하세요."
    }
  };
  var cur = "labubu";
  var root = document.getElementById("fcItems");
  function render() {
    var d = DATA[cur];
    document.getElementById("fcName").textContent = d.name;
    document.getElementById("fcCount").textContent = d.items.length;
    root.innerHTML = d.items.map(function (it, i) {
      return '<li><label><input type="checkbox" data-i="' + i + '"><span>' + it[0] + '</span></label></li>';
    }).join("");
    root.querySelectorAll("input").forEach(function (inp) {
      inp.addEventListener("change", judge);
    });
    document.getElementById("fcRes").classList.add("hide");
  }
  function judge() {
    var d = DATA[cur];
    var got = 0, max = 0, miss = [];
    root.querySelectorAll("input").forEach(function (inp) {
      var it = d.items[+inp.getAttribute("data-i")];
      max += it[1];
      if (inp.checked) got += it[1]; else miss.push(it);
    });
    var pctv = max ? Math.round(got / max * 100) : 0;
    document.getElementById("fcPct").textContent = pctv + "%";
    var v = document.getElementById("fcVerdict");
    if (pctv >= 85) { v.className = "verdict v-ok"; v.textContent = "정품 가능성이 높습니다. 남은 항목까지 확인하면 더 안전합니다."; }
    else if (pctv >= 55) { v.className = "verdict v-warn"; v.textContent = "주의가 필요합니다. 확인하지 못한 항목을 판매자에게 사진으로 요구하세요."; }
    else { v.className = "verdict v-bad"; v.textContent = "가품을 의심할 만합니다. 결제를 미루고 추가 사진과 구매 이력을 확인하세요."; }
    document.getElementById("fcMissing").innerHTML = miss.length
      ? miss.map(function (m) { return '<li><span>' + m[0].replace("가 있다", "확인") + '</span><b>확인 필요</b></li>'; }).join("")
      : '<li><span>모든 항목 확인 완료</span><b>통과</b></li>';
    document.getElementById("fcTip").textContent = d.tip;
    document.getElementById("fcRes").classList.remove("hide");
  }
  document.querySelectorAll("[data-fc]").forEach(function (b) {
    b.addEventListener("click", function () {
      cur = b.getAttribute("data-fc");
      document.querySelectorAll("[data-fc]").forEach(function (x) { x.classList.toggle("on", x === b); });
      render();
    });
  });
  render();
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
<p class="lead">카테고리를 고르고, 사진으로 확인한 항목을 체크하세요. 확인하지 못한 항목과 대처법을 바로 알려 줍니다.</p>
{toolbar("fake-check")}
<div class="panel">
<div class="ph">어떤 물건인가요</div>
<div class="pd">품목을 고르면 확인 항목이 바뀝니다. 항목은 사진으로 판정할 수 있는 것만 넣었습니다.</div>
{cat_btns}
<div class="ph" style="margin-top:4px"><span id="fcName">라부부 · 팝마트</span> 확인 항목 <span id="fcCount" style="color:var(--kd-red)">6</span>가지</div>
<ul class="chklist" id="fcItems" style="margin-top:10px"></ul>
<div class="res" id="fcRes">
<div class="rh"><span class="rt">정품 신뢰도</span><span class="rv" id="fcPct">0%</span></div>
<div class="verdict v-warn" id="fcVerdict"></div>
<ul id="fcMissing"></ul>
<p class="small" id="fcTip"></p>
</div>
</div>
<div class="art">
<h2>감별 기준은 이렇게 잡았습니다</h2>
<p>가품은 대부분 세 곳에서 걸립니다. <b>표시</b>(행택·홀로그램·각인), <b>인쇄와 마감</b>(얼굴·박음질·사출), <b>가격과 판매 이력</b>입니다. 이 세 가지 중 두 가지가 어긋나면 거래를 미루는 게 안전합니다.</p>
<p>각 항목의 배점은 가품 판별에 얼마나 결정적인지를 반영했습니다. 행택·각인처럼 위조가 어려운 항목은 2점, 인쇄 품질·판매 이력처럼 참고용인 항목은 1점입니다. 신뢰도가 85% 이상이면 정품 가능성이 높고, 55% 아래면 추가 확인이 필요합니다.</p>
<h2>품목별 실전 포인트</h2>
<h3>라부부 · 팝마트</h3>
<p>정품 박스에는 홀로그램 스티커가 붙고, 발바닥·꼬리에 각인이 있습니다. 블라인드박스 정가가 2만 원 안팎이라 1만 원 이하 매물은 가품이나 파손품입니다. 중고 중앙값은 2만 5,500원입니다.</p>
<h3>치이카와 · 산리오</h3>
<p>행택과 © 표기, 얼굴 인쇄, 박음질 세 가지를 봅니다. 치이카와 인형 중고 중앙값은 2만 5,000원, 산리오 인형은 1만 6,750원, 쿠로미는 1만 5,250원입니다. 이보다 크게 낮으면 상태를 먼저 확인하세요.</p>
<h3>레고 미니피규어</h3>
<p>스터드의 LEGO 각인과 미피 발·다리·목 각인이 기준입니다. 제목에 ‘호환·자체제작·커스텀’이 있으면 정품 시세와 비교하면 안 됩니다. 미피가 호환품이면 세트 값에서 10~30%를 빼야 합니다.</p>
<h3>건프라</h3>
<p>박스 반다이 로고·정품 스티커, 런너의 BANDAI 각인, 사출 상태를 봅니다. 정가 절반 이하라면 카피나 파손품입니다. 다반 같은 비반다이 키트는 가품과 별개로 무단 복제 키트로 보는 시각이 많습니다.</p>
<h2>가품을 받았을 때</h2>
<p>플랫폼 안전결제를 썼다면 수령 후 7일 안에 분쟁 신청이 가능합니다. 계좌이체 거래는 환불이 어려우니, 고가 캐릭터는 반드시 플랫폼 결제를 쓰세요. 판매자에게 행택·각인 사진을 요구하고, 답이 없으면 플랫폼 신고로 넘어가는 게 빠릅니다.</p>
{G.links([("가품 구별 가이드", "/guide/chiikawa-sanrio-fake-check/"), ("가짜·호환품 구별법", "/theme/fake/"), ("중고 3사 시세", "/used/"), ("라부부 시세", "/used/labubu/")])}
</div>
"""
    return page("정품 vs 가품 감별기 — 라부부·치이카와·산리오·레고·건프라", "카테고리별 체크리스트로 정품 신뢰도와 남은 확인 항목을 알려 주는 무료 감별 도구. 품목별 실전 감별 포인트도 함께.",
                "/tools/fake-check/", body, js=FAKE_JS)


# ───────────────────────── 4. 덕질 DNA 테스트 ─────────────────────────
DNA_JS = """<script>
(function () {
  "use strict";
  var T = {
    grail: { n: "성배 수호자", e: "The Grail Keeper", s: "단종·한정판을 오래 들고 가는 사람",
      d: "값이 오르는 것보다 '이건 다시 안 나온다'는 사실에 마음이 움직입니다. 박스와 설명서까지 모아 두고, 팔 때보다 들여다볼 때 만족이 큽니다.",
      tags: ["단종", "미개봉", "장기보관"], q: "단종 레고", go: "/used/lego-10316/" },
    gacha: { n: "도파민 가챠 헌터", e: "Dopamine Gacha Hunter", s: "1회 500원에 심장이 뛰는 사람",
      d: "매장 앞에서 한 번 더 돌릴지 고민하는 시간이 가장 즐겁습니다. 올클보다 '오늘 뭐가 나올까'가 목적이라, 뽑은 뒤 중복 처리도 빠릅니다.",
      tags: ["가챠", "쿠지", "중복교환"], q: "가챠", go: "/theme/kuji/" },
    sniper: { n: "0.1초 최저가 스나이퍼", e: "Price Sniper", s: "배송비까지 계산해야 직성이 풀리는 사람",
      d: "상품가 1위보다 총액 1위를 먼저 봅니다. 3,000원 차이를 찾아내는 데서 쾌감을 얻고, 쿠폰 조건도 메모해 둡니다.",
      tags: ["배송비", "총액비교", "쿠폰"], q: "레고", go: "/guide/shipping-total-price/" },
    brick: { n: "올드 브릭 고고학자", e: "Old Brick Archaeologist", s: "벌크 더미에서 부품을 찾는 사람",
      d: "단종 세트를 완성하기 위해 부품표를 그리고, 미피 각인을 확대해 봅니다. 완성품보다 복원 과정이 재미입니다.",
      tags: ["벌크", "복원", "각인확인"], q: "레고 벌크", go: "/guide/lego-old-brick-check/" },
    diorama: { n: "진열 연출가", e: "Display Director", s: "사는 것보다 배치가 중요한 사람",
      d: "조명과 높이, 간격까지 계산합니다. 새 물건을 사기 전에 둘 자리를 먼저 정하고, 사진으로 남기는 걸 좋아합니다.",
      tags: ["진열", "조명", "디오라마"], q: "디오라마", go: "/zone/" },
    purist: { n: "원본주의자", e: "Authenticity Purist", s: "정품 각인을 확인하지 않으면 못 사는 사람",
      d: "가품·호환품에 민감해 사진을 여러 장 요청합니다. 조금 비싸도 정품을 사고, 판매 이력까지 확인합니다.",
      tags: ["정품", "감별", "각인"], q: "정품", go: "/tools/fake-check/" },
    cardist: { n: "카드 감정사", e: "Card Curator", s: "슬리브 각도까지 신경 쓰는 사람",
      d: "카드 상태를 등급처럼 이야기하고, 탑로더 두께를 구분합니다. 보관 용품에도 돈을 쓰는 편입니다.",
      tags: ["카드", "슬리브", "보관"], q: "포켓몬 카드", go: "/guide/card-sleeve-toploader/" },
    complete: { n: "조용한 완성형", e: "Quiet Completer", s: "도감을 한 칸씩 채우는 사람",
      d: "한 시리즈를 정하면 끝까지 모읍니다. 화려한 한정판보다 빠진 칸을 채우는 데 집중하고, 목록을 정리해 두는 걸 좋아합니다.",
      tags: ["도감", "시리즈", "완성"], q: "피규어", go: "/zone/" }
  };
  var Q = [
    ["새 물건을 살 때 가장 먼저 보는 건?", [["가격과 배송비 총액", "sniper"], ["정품인지, 각인이 있는지", "purist"], ["다시 안 나오는 물건인지", "grail"], ["지금 뽑기로 나오는지", "gacha"]]],
    ["주말에 시간이 비면?", [["매장 3~4곳을 돌며 구경", "gacha"], ["집에서 진열장 정리", "diorama"], ["중고 매물 검색", "grail"], ["도감 빈칸 채우기", "complete"]]],
    ["물건을 살 때 가장 아까운 지출은?", [["배송비", "sniper"], ["호환품에 쓴 돈", "purist"], ["안 쓰는 슬리브·케이스", "cardist"], ["중복으로 뽑은 가챠", "gacha"]]],
    ["친구가 내 컬렉션을 보면?", [["'이거 단종 아니야?'라고 묻는다", "grail"], ["'이거 진짜야?'라고 묻는다", "purist"], ["'몇 개나 있어?'라고 묻는다", "complete"], ["'이거 어디서 뽑았어?'라고 묻는다", "gacha"]]],
    ["사고 나서 가장 먼저 하는 일은?", [["박스와 설명서 정리", "grail"], ["슬리브 씌우고 탑로더에 넣기", "cardist"], ["어디에 둘지 배치 그리기", "diorama"], ["가격이 올랐는지 검색", "sniper"]]],
    ["가장 참기 힘든 순간은?", [["최저가가 3,000원 내려갔을 때", "sniper"], ["가챠 신작이 나왔을 때", "gacha"], ["미피 하나가 빠진 세트를 봤을 때", "brick"], ["시리즈 마지막 한 종이 품절일 때", "complete"]]],
    ["중고로 팔게 된다면?", [["미개봉은 아깝다, 계속 보관", "grail"], ["상태 등급부터 정리한다", "cardist"], ["시세 중앙값부터 확인한다", "sniper"], ["팔고 다른 칸을 채운다", "complete"]]],
    ["내 물건을 한 단어로 표현하면?", [["복원", "brick"], ["연출", "diorama"], ["완성", "complete"], ["정품", "purist"]]]
  ];
  var ans = new Array(Q.length).fill(null);
  var cur = 0;
  var box = document.getElementById("dnaBox");
  function render() {
    var q = Q[cur];
    var pct = Math.round((cur) / Q.length * 100);
    document.getElementById("dnaBar").style.width = pct + "%";
    document.getElementById("dnaStep").textContent = (cur + 1) + " / " + Q.length;
    var opts = q[1].map(function (o, i) {
      return '<button type="button" class="opt" data-i="' + i + '">' + o[0] + "</button>";
    }).join("");
    box.innerHTML = '<div class="q">' + q[0] + '</div><div class="opts">' + opts + '</div>';
    box.querySelectorAll(".opt").forEach(function (b) {
      b.addEventListener("click", function () {
        ans[cur] = q[1][+b.getAttribute("data-i")][1];
        if (cur < Q.length - 1) { cur++; render(); } else { result(); }
      });
    });
  }
  function result() {
    var score = {};
    Object.keys(T).forEach(function (k) { score[k] = 0; });
    ans.forEach(function (k) { if (k) score[k] += 1; });
    var best = Object.keys(score).sort(function (a, b) { return score[b] - score[a]; })[0];
    var t = T[best];
    document.getElementById("dnaBar").style.width = "100%";
    document.getElementById("dnaStep").textContent = "결과";
    box.innerHTML = '<div class="dnares"><div class="dnatag">나의 덕질 유형</div>'
      + '<div class="dnaname">' + t.n + "</div>"
      + '<div class="dnaen">' + t.e + "</div>"
      + '<p class="dnad">' + t.d + "</p>"
      + '<div class="seg" style="justify-content:center">' + t.tags.map(function (x) { return '<span class="chip">#' + x + "</span>"; }).join("") + "</div>"
      + '<div class="dnaacts"><button type="button" id="dnaSave">결과 카드 저장</button>'
      + '<button type="button" id="dnaCopy">공유 문구 복사</button>'
      + '<a href="' + t.go + '">' + t.q + " 보기</a>"
      + '<a href="/tools/route-builder/?theme=' + (best === "gacha" ? "gacha" : best === "cardist" ? "card" : best === "sniper" ? "all" : "figure") + '&time=t2">성지 코스 짜기</a></div>'
      + '<button type="button" class="retry" id="dnaAgain">다시 하기</button></div>';
    window.__dna = t;
    document.getElementById("dnaAgain").addEventListener("click", function () { ans = new Array(Q.length).fill(null); cur = 0; render(); });
    document.getElementById("dnaCopy").addEventListener("click", function () {
      var txt = "나의 덕질 DNA는 [" + t.n + "] — " + t.s + " 키덜트드롭에서 8문항으로 확인해 봤다.";
      if (navigator.clipboard) { navigator.clipboard.writeText(txt).then(function () { toast("공유 문구를 복사했습니다."); }, function () { toast(txt); }); }
      else { toast(txt); }
    });
    document.getElementById("dnaSave").addEventListener("click", function () { saveCard(t); });
    drawCard(t);
  }
  function toast(msg) {
    var el = document.getElementById("dnaToast");
    el.textContent = msg; el.classList.add("show");
    setTimeout(function () { el.classList.remove("show"); }, 1800);
  }
  var cardCanvas = document.createElement("canvas");
  function wrapText(ctx, text, x, y, maxW, lh) {
    var line = "", lines = [];
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = text[i]; }
      else line = test;
    }
    lines.push(line);
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    return y + lines.length * lh;
  }
  function drawCard(t) {
    var S = 1080;
    cardCanvas.width = S; cardCanvas.height = S;
    var c = cardCanvas.getContext("2d");
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, S, S);
    c.fillStyle = "#f5f6f8"; c.fillRect(0, 0, S, S * 0.62);
    c.fillStyle = "#111111";
    c.font = "900 54px 'Pretendard Variable', Pretendard, sans-serif";
    c.fillText("KIDULT DROP.", 80, 120);
    c.fillStyle = "#64707d"; c.font = "700 30px 'Pretendard Variable', Pretendard, sans-serif";
    c.fillText("덕질 DNA 테스트", 80, 172);
    c.fillStyle = "#f04452"; c.font = "800 26px 'Pretendard Variable', Pretendard, sans-serif";
    c.fillText("MY COLLECTOR TYPE", 80, 300);
    c.fillStyle = "#111111"; c.font = "900 76px 'Pretendard Variable', Pretendard, sans-serif";
    c.fillText(t.n, 80, 396);
    c.fillStyle = "#3f4a57"; c.font = "700 30px 'Pretendard Variable', Pretendard, sans-serif";
    c.fillText(t.s, 80, 450);
    c.fillStyle = "#3f4a57"; c.font = "500 30px 'Pretendard Variable', Pretendard, sans-serif";
    wrapText(c, t.d, 80, 560, 920, 44);
    c.fillStyle = "#111111"; c.font = "800 28px 'Pretendard Variable', Pretendard, sans-serif";
    c.fillText("#" + t.tags.join("  #"), 80, 800);
    c.fillStyle = "#64707d"; c.font = "600 26px 'Pretendard Variable', Pretendard, sans-serif";
    c.fillText("kidultdrop.com/tools/dna-test/", 80, 980);
    document.getElementById("dnaPreview").innerHTML = "";
    var img = document.createElement("img");
    img.src = cardCanvas.toDataURL("image/png");
    img.alt = "덕질 DNA 결과 카드";
    img.className = "dnaprev";
    document.getElementById("dnaPreview").appendChild(img);
  }
  function saveCard(t) {
    drawCard(t);
    var a = document.createElement("a");
    a.download = "덕질DNA-" + t.n + ".png";
    a.href = cardCanvas.toDataURL("image/png");
    document.body.appendChild(a); a.click(); a.remove();
    toast("결과 카드를 저장했습니다. 스토리에 올려 보세요.");
  }
  render();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (!document.getElementById("dnaBox").children.length) render();
    });
  }
})();
</script>"""


def dna_page():
    types_html = "".join(
        f'<h3>{n} — {s}</h3><p>{d}</p>' for n, s, d in [
            ("성배 수호자", "단종·한정판을 오래 들고 가는 유형", "값이 오르는 것보다 다시 안 나온다는 사실에 마음이 움직입니다. 박스와 설명서까지 모아 두고, 팔기보다 들여다보는 데 만족이 큽니다."),
            ("도파민 가챠 헌터", "뽑는 순간이 목적인 유형", "매장 앞에서 한 번 더 돌릴지 고민하는 시간이 가장 즐겁습니다. 올클보다 오늘 뭐가 나올까가 목적이라 중복 처리도 빠릅니다."),
            ("0.1초 최저가 스나이퍼", "총액 비교가 습관인 유형", "상품가 1위보다 배송비 포함 총액 1위를 먼저 봅니다. 3,000원 차이를 찾아내는 데서 쾌감을 얻고 쿠폰 조건도 메모합니다."),
            ("올드 브릭 고고학자", "복원 과정이 재미인 유형", "단종 세트를 완성하려 부품표를 그리고 미피 각인을 확대합니다. 완성품보다 벌크 더미에서 부품을 찾는 과정이 즐겁습니다."),
            ("진열 연출가", "배치와 조명에 진심인 유형", "새 물건을 사기 전에 둘 자리를 먼저 정합니다. 조명과 높이, 간격을 계산하고 사진으로 남기는 걸 좋아합니다."),
            ("원본주의자", "정품 확인 없이는 못 사는 유형", "가품·호환품에 민감해 사진을 여러 장 요청합니다. 조금 비싸도 정품을 사고 판매 이력까지 확인합니다."),
            ("카드 감정사", "상태와 보관에 민감한 유형", "카드 상태를 등급처럼 이야기하고 탑로더 두께를 구분합니다. 보관 용품에도 돈을 쓰는 편입니다."),
            ("조용한 완성형", "도감을 한 칸씩 채우는 유형", "한 시리즈를 정하면 끝까지 모읍니다. 화려한 한정판보다 빠진 칸을 채우는 데 집중합니다."),
        ])
    body = f"""
{G.crumb([("홈", "/"), ("도구", "/tools/"), ("덕질 DNA 테스트", None)])}
<h1>덕질 DNA 테스트</h1>
<p class="lead">8문항, 1분이면 내 수집 성향이 나옵니다. 결과는 8가지 수집가 유형 중 하나로, 유형에 맞는 검색과 성지 코스를 바로 연결해 드립니다.</p>
{toolbar("dna-test")}
<div class="panel">
<div class="ph">테스트 진행 <span id="dnaStep" style="color:var(--kd-red);font-size:12px">1 / 8</span></div>
<div class="prog"><i id="dnaBar"></i></div>
<div id="dnaBox" class="dnabox"></div>
<div id="dnaToast" class="toast2"></div>
<div id="dnaPreview"></div>
</div>
<div class="art">
<h2>8가지 수집가 유형</h2>
<p>테스트는 같은 상황에서 무엇을 먼저 보는지를 묻습니다. 정답은 없고, 점수가 가장 높은 유형이 결과로 나옵니다. 유형이 하나로 딱 떨어지지 않으면 두 번째 점수도 함께 참고하세요.</p>
{types_html}
<h2>이 테스트는 어떻게 쓰나요</h2>
<p>결과 카드는 1080×1080 PNG로 저장해 스토리에 올릴 수 있습니다. 유형별로 키덜트드롭의 검색어와 성지 코스가 연결돼 있어, 결과를 본 뒤 바로 매장 동선을 짜거나 가격을 비교할 수 있습니다.</p>
<p>응답은 브라우저 밖으로 나가지 않습니다. 서버에 저장하지 않으니 다시 하면 처음부터 시작합니다.</p>
{G.links([("성지 코스 빌더", "/tools/route-builder/"), ("가챠·쿠지 계산", "/guide/gacha-kuji-odds/"), ("가품 감별기", "/tools/fake-check/"), ("중고 시세", "/used/")])}
</div>
"""

    css_extra = """
.prog{height:6px;border-radius:999px;background:#fff;overflow:hidden;margin:0 0 14px}
.prog i{display:block;height:100%;width:12%;background:var(--kd-ink);border-radius:999px;transition:width .25s ease}
.dnabox .q{font-size:15px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink);line-height:1.45;margin:4px 0 12px}
.opts{display:grid;gap:7px}
.opts .opt{text-align:left;border:1px solid #dfe3e8;background:#fff;border-radius:12px;padding:13px 14px;
  font-family:inherit;font-size:13px;font-weight:700;letter-spacing:-.02em;color:var(--kd-mid);cursor:pointer;line-height:1.45}
.opts .opt:hover,.opts .opt:active{border-color:var(--kd-ink);color:var(--kd-ink)}
.dnares{text-align:center;padding:6px 0 2px}
.dnatag{font-size:11px;font-weight:800;color:var(--kd-red);letter-spacing:.04em}
.dnaname{margin-top:6px;font-size:26px;font-weight:900;letter-spacing:-.045em;color:var(--kd-ink);line-height:1.2}
.dnaen{margin-top:2px;font-size:11px;font-weight:700;color:var(--kd-sub);letter-spacing:.02em;text-transform:uppercase}
.dnad{margin:12px 0 0;font-size:12.5px;font-weight:500;line-height:1.7;color:var(--kd-mid);text-align:left}
.dnaacts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:14px}
.dnaacts button,.dnaacts a{height:40px;display:flex;align-items:center;justify-content:center;border-radius:11px;
  border:1px solid #dfe3e8;background:#fff;font-family:inherit;font-size:11.5px;font-weight:800;letter-spacing:-.02em;color:var(--kd-mid);cursor:pointer}
.dnaacts button:first-child{background:var(--kd-ink);border-color:var(--kd-ink);color:#fff}
.retry{margin-top:10px;background:none;border:none;font-family:inherit;font-size:11.5px;font-weight:700;color:var(--kd-sub);text-decoration:underline;cursor:pointer}
.dnaprev{display:block;width:100%;max-width:320px;margin:12px auto 0;border-radius:14px;border:1px solid var(--kd-line)}
.toast2{position:fixed;left:50%;bottom:28px;transform:translate(-50%,14px);background:#111;color:#fff;border-radius:999px;
  padding:10px 16px;font-size:12px;font-weight:700;opacity:0;pointer-events:none;transition:.2s ease;z-index:60;max-width:80vw;text-align:center}
.toast2.show{opacity:1;transform:translate(-50%,0)}
.hsmini{list-style:none;margin:0;padding:0}
.hsmini li{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid var(--kd-line);font-size:11.5px;font-weight:600;color:var(--kd-mid)}
.hsmini li b{color:var(--kd-ink);font-weight:800;white-space:nowrap}
.dnabox .chip{background:#fff;border:1px solid var(--kd-line)}
"""
    return page("덕질 DNA 테스트 — 나는 어떤 수집가일까", "8문항 1분 테스트로 8가지 수집가 유형 중 내 유형을 찾고, 결과 카드 저장과 유형별 성지 코스·검색까지 연결합니다.",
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


# ───────────────────────── 5. 존버 vs 손절 판독기 ─────────────────────────
HOLD_JS = """<script>
(function () {
  "use strict";
  var PRE = {
    lego: { q: "레고 10316", buy: 500000, fb: 465000, name: "레고 아이콘 10316 리븐델" },
    popmart: { q: "팝마트 시크릿", buy: 60000, fb: 44500, name: "팝마트 시크릿 피규어" },
    gunpla: { q: "MGEX", buy: 250000, fb: 250000, name: "한정판 건프라 (MGEX)" },
    card: { q: "포켓몬 카드", buy: 50000, fb: 47500, name: "포켓몬 카드 (고레어도)" },
    chiikawa: { q: "치이카와 인형", buy: 25000, fb: 25000, name: "치이카와 인형" }
  };
  var PLAT = { daangn: "당근", joongna: "중고나라", bunjang: "번개장터" };
  function won(v) { return Math.round(v).toLocaleString("ko-KR") + "원"; }
  function median(arr) {
    if (!arr.length) return 0;
    var a = arr.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function applyPreset() {
    var k = document.getElementById("hsPreset").value;
    if (!PRE[k]) return;
    document.getElementById("hsName").value = PRE[k].name;
    document.getElementById("hsQuery").value = PRE[k].q;
    document.getElementById("hsBuy").value = PRE[k].buy;
  }
  function judge(rate, months, state, n, discontinued) {
    if (n < 3) return { k: "hold", t: "판단 보류 — 표본 부족",
      d: "매물이 3건 미만이라 시세를 믿기 어렵습니다. 같은 검색어로 3일 뒤 다시 조회하거나, 매물 3~4개를 직접 비교해 보세요." };
    if (rate >= 0.5) return { k: "split", t: "분할익절 — 절반은 팔고 절반은 존버",
      d: "수익률이 50%를 넘었습니다. 상태가 좋다면 절반만 팔아 원금을 회수하고, 남은 절반으로 단종 프리미엄을 기다리는 쪽이 안전합니다." };
    if (rate >= 0.2) return { k: "hold", t: "존버 — 아직 팔기엔 이릅니다",
      d: "수익률이 20~50% 구간입니다. " + (discontinued ? "단종 품목이라 물량이 줄어드는 구간이니, 급한 돈이 아니면 더 들고 가도 됩니다." : "재판·재입고가 잡히면 가격이 빠질 수 있으니, 재입고 공지를 확인하며 기다리세요.") };
    if (rate >= -0.2) return { k: "hold", t: "존버 — 본전 구간",
      d: "수익률이 -20~20% 사이입니다. 지금 팔면 수수료·배송비를 빼고 남는 게 거의 없으니, 보유 기간을 조금 더 두고 보는 편이 낫습니다." };
    if (rate >= -0.4) return { k: "split", t: "정리 검토 — 절반은 정리",
      d: "수익률이 -20~-40%입니다. 더 떨어지기 전에 상태가 좋은 것부터 절반 정리하고, 남은 것은 " + (months >= 12 ? "1년 넘게 보유했으니 추세를 보고 결정하세요." : "3개월만 더 지켜보세요.") };
    return { k: "sell", t: "지금 손절 — 미련을 버리세요",
      d: "수익률이 -40% 아래입니다. 이 구간은 인기·물량이 빠진 경우가 많습니다. 보관 공간만 차지하니, 가격이 회복될 기대값보다 다른 물건으로 옮기는 게 낫습니다." };
  }
  function render(res) {
    var buy = parseFloat(document.getElementById("hsBuy").value || "0") || 0;
    var months = parseFloat(document.getElementById("hsMonths").value || "0") || 0;
    var state = document.getElementById("hsState").value;
    var disc = document.getElementById("hsDisc").checked;
    var prices = res.prices, n = prices.length;
    var mid = res.fallback ? res.fb : median(prices);
    var rate = buy > 0 ? (mid - buy) / buy : 0;
    var v = judge(rate, months, state, n, disc);
    var chicken = Math.floor(Math.max(mid, 0) / 23000);
    var cls = { hold: "v-warn", split: "v-ok", sell: "v-bad" }[v.k] || "v-warn";
    document.getElementById("hsMid").textContent = won(mid);
    document.getElementById("hsSrc").textContent = res.fallback ? "참고 시세(스냅샷)" : "중고 3사 실시간 " + n + "건 중앙값";
    document.getElementById("hsProfit").textContent = (mid - buy >= 0 ? "+" : "") + won(mid - buy);
    document.getElementById("hsRate").textContent = (rate >= 0 ? "+" : "") + (rate * 100).toFixed(1) + "%";
    document.getElementById("hsChicken").textContent = "치킨 " + chicken + "마리 (한 마리 23,000원 기준)";
    var vd = document.getElementById("hsVerdict");
    vd.className = "verdict " + cls; vd.textContent = v.t;
    document.getElementById("hsVerdictD").textContent = v.d;
    var lists = res.items.slice(0, 3).map(function (it) {
      return '<li><span>' + (PLAT[it.platform] || it.platform) + " · " + (it.title || "").slice(0, 22) + "</span><b>" + won(it.price) + "</b></li>";
    }).join("");
    document.getElementById("hsItems").innerHTML = lists || "<li><span>표시할 매물이 없습니다</span><b>-</b></li>";
    document.getElementById("hsRes").classList.remove("hide");
  }
  function run() {
    var q = (document.getElementById("hsQuery").value || "").trim();
    var box = document.getElementById("hsNote");
    if (!q) { box.textContent = "제품명을 입력하면 중고 3사 매물을 조회합니다."; return; }
    box.textContent = "중고 3사에서 '" + q + "' 매물을 찾는 중입니다…";
    var ctrl = new AbortController();
    var t = setTimeout(function () { ctrl.abort(); }, 12000);
    fetch("/api/used?q=" + encodeURIComponent(q), { signal: ctrl.signal, headers: { accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        clearTimeout(t);
        var items = (d && d.items) || [];
        var prices = items.map(function (i) { return +i.price || 0; }).filter(function (p) { return p >= 1000; });
        if (!prices.length) throw new Error("empty");
        box.textContent = "실시간 매물 " + prices.length + "건을 읽었습니다. 1원·미끼 가격은 제외했습니다.";
        render({ prices: prices, items: items.filter(function (i) { return (+i.price || 0) >= 1000; }) });
      })
      .catch(function () {
        clearTimeout(t);
        var k = document.getElementById("hsPreset").value;
        var fb = (PRE[k] && PRE[k].fb) || (parseFloat(document.getElementById("hsBuy").value || "0") || 0);
        box.textContent = "실시간 조회가 지연되어 참고 시세(스냅샷)로 계산했습니다. 중고 탭에서 직접 확인해 보세요.";
        render({ prices: [], fb: fb, items: [], fallback: true });
      });
  }
  document.getElementById("hsPreset").addEventListener("change", function () { applyPreset(); });
  document.getElementById("hsGo").addEventListener("click", run);
  document.getElementById("hsState").addEventListener("change", function () {
    if (!document.getElementById("hsRes").classList.contains("hide")) run();
  });
  applyPreset();
})();
</script>"""


def hold_page():
    body = f"""
{G.crumb([("홈", "/"), ("도구", "/tools/"), ("존버 vs 손절", None)])}
<h1>내 장식장 존버 vs 손절 판독기</h1>
<p class="lead">구매가와 보유 기간을 넣으면 당근·중고나라·번개장터 매물로 지금 시세를 계산해, 존버·분할익절·손절을 가릅니다. 조회가 안 되면 참고 시세로 계산합니다.</p>
{toolbar("hold-or-sell")}
<div class="panel">
<div class="ph">내 물건 정보</div>
<div class="pd">프리셋을 고르면 검색어와 구매가 예시가 채워집니다. 제품명은 중고 검색어로 쓰입니다(모델 번호가 있으면 더 정확합니다).</div>
<div class="f">
<div class="full"><label class="lb">프리셋</label>
<select class="inp" id="hsPreset">
<option value="lego">단종 레고 (10316 리븐델)</option>
<option value="popmart">팝마트 시크릿</option>
<option value="gunpla">한정판 건프라 (MGEX)</option>
<option value="card">포켓몬 카드</option>
<option value="chiikawa">치이카와 인형</option>
</select></div>
<div class="full"><label class="lb">제품명</label><input class="inp" id="hsName" value="레고 아이콘 10316 리븐델"></div>
<div class="full"><label class="lb">중고 검색어</label><input class="inp" id="hsQuery" value="레고 10316"></div>
<div><label class="lb">구매가(원)</label><input class="inp" id="hsBuy" inputmode="numeric" value="500000"></div>
<div><label class="lb">보유 기간(개월)</label><input class="inp" id="hsMonths" inputmode="numeric" value="6"></div>
<div class="full"><label class="lb">상태</label><select class="inp" id="hsState">
<option value="sealed">미개봉</option><option value="open">개봉 (구성 완비)</option><option value="used">사용감 있음</option>
</select></div>
</div>
<ul class="chklist" style="margin-top:12px">
<li><label><input type="checkbox" id="hsDisc" checked><span>단종·한정판 (재판 계획 없음)</span></label></li>
</ul>
<button class="calc-btn" id="hsGo" type="button">판정 받기</button>
<p class="small" id="hsNote">제품명을 입력하면 중고 3사 매물을 조회합니다.</p>
<div class="res hide" id="hsRes">
<div class="rh"><span class="rt">지금 중고 시세</span><span class="rv" id="hsMid">0원</span></div>
<p class="small" id="hsSrc" style="margin-top:2px"></p>
<div class="verdict v-warn" id="hsVerdict"></div>
<p class="small" id="hsVerdictD" style="margin-top:6px"></p>
<ul>
<li><span>구매가 대비</span><b id="hsProfit">0원</b></li>
<li><span>수익률</span><b id="hsRate">0%</b></li>
<li><span>먹거리 환산</span><b id="hsChicken">-</b></li>
</ul>
<div style="margin-top:8px"><div class="nt" style="font-size:11px;font-weight:800;color:var(--kd-sub)">지금 올라온 매물</div>
<ul class="hsmini" id="hsItems"></ul></div>
</div>
</div>
<div class="art">
<h2>판정 기준</h2>
<p>계산은 단순합니다. 중고 3사 매물에서 1원·미끼 가격을 빼고 중앙값을 구한 뒤, 구매가와 비교해 수익률을 냅니다. 평균이 아니라 중앙값을 쓰는 이유는 미개봉 프리미엄과 미끼 매물이 평균을 흔들기 때문입니다.</p>
<table class="tbl" style="min-width:520px">
<thead><tr><th>수익률</th><th>판정</th><th>이유</th></tr></thead>
<tbody>
<tr><td>+50% 이상</td><td><b>분할익절</b></td><td>원금을 회수하고 남은 물량으로 더 기다린다</td></tr>
<tr><td>+20~50%</td><td>존버</td><td>단종이면 물량이 줄어드는 구간</td></tr>
<tr><td>-20~+20%</td><td>존버</td><td>수수료·배송비를 빼면 남는 게 없다</td></tr>
<tr><td>-20~-40%</td><td>정리 검토</td><td>상태 좋은 것부터 절반 정리</td></tr>
<tr><td>-40% 아래</td><td><b>지금 손절</b></td><td>인기·물량이 빠진 구간</td></tr>
</tbody></table>
<p>매물이 3건 미만이면 판정을 보류합니다. 표본이 적으면 하루 사이에도 20%씩 움직여서, 그 숫자로 팔고 사는 결정을 하기 어렵습니다.</p>
<h2>중고 시세는 왜 이렇게 움직이나</h2>
<p>단종 프리미엄은 물량이 줄어드는 속도와 팬층 두께로 결정됩니다. 10316 리븐델처럼 단종된 대형 세트는 신품 재고가 없어 중고 중앙값이 46만 원대까지 올라왔고, 21065 사그라다 파밀리아는 표본 5건에 100만 원 선입니다. 반대로 재판·재입고가 잡힌 세트는 발매 후 2~4주 안에 웃돈이 빠집니다.</p>
<p>팝마트 시크릿처럼 뽑기 확률이 낮은 물건은 초기에 프리미엄이 크지만, 시리즈가 바뀌면 관심이 빠르게 식습니다. 몰리 중고 중앙값은 4만 4,500원, 라부부는 2만 5,500원으로 같은 팝마트라도 차이가 큽니다.</p>
<h2>존버 전에 확인할 것</h2>
{G.checklist([
    "재판·재입고 계획이 있는지 — 있으면 프리미엄이 빠진다.",
    "박스·구성품이 온전한지 — 미개봉과 개봉은 15% 이상 차이가 난다.",
    "보관 환경 — 직사광선·습기는 변색을 부른다.",
    "매물 수 — 표본 10건 미만이면 판정을 미룬다.",
])}
{G.links([("중고 3사 시세", "/used/"), ("레고 10316 시세", "/used/lego-10316/"), ("라부부 시세", "/used/labubu/"), ("보관 가이드", "/guide/lego-old-brick-check/")])}
<p class="small">이 도구는 판단을 돕는 참고용입니다. 실제 거래 가격은 매물 상태·지역·수수료에 따라 달라지며, 투자 권유가 아닙니다.</p>
</div>
"""
    return page("존버 vs 손절 판독기 — 내 물건, 지금 팔까?", "구매가와 보유 기간을 넣으면 당근·중고나라·번개장터 실시간 매물로 시세와 수익률을 계산해 존버·분할익절·손절을 판정합니다.",
                "/tools/hold-or-sell/", body, js=HOLD_JS)

def main():
    G.GUIDE_LINKS = [(g["slug"], g["title"]) for g in G.GUIDES]
    w = G.write
    w("tools/index.html", hub())
    w("tools/calc/index.html", calc_page())
    w("tools/fake-check/index.html", fake_page())
    w("tools/route-builder/index.html", route_page())
    w("tools/dna-test/index.html", dna_page())
    w("tools/hold-or-sell/index.html", hold_page())
    G.update_sitemap([("/tools/", "0.7", "monthly"), ("/tools/calc/", "0.7", "monthly"),
                      ("/tools/dna-test/", "0.7", "monthly"), ("/tools/hold-or-sell/", "0.7", "monthly"),
                      ("/tools/fake-check/", "0.7", "monthly"), ("/tools/route-builder/", "0.7", "monthly")])
    print("도구 %d페이지 생성 완료" % (len(TOOLS) + 1))


if __name__ == "__main__":
    main()
