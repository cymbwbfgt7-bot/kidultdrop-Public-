#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""오늘의 급매·가격 하락 레이더 — /radar/index.html

중고 3사 API(/api/used?q=)를 브라우저에서 직접 불러, 키워드별 중앙값보다 15% 이상
싼 매물만 골라 보여 줍니다. 서버에 아무것도 저장하지 않는 정적 페이지입니다.

    python3 scripts/seo/gen_radar.py
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gen_guide as G  # noqa: E402
import gen_tools as T  # noqa: E402

RADAR_JS = r"""<script>
(function () {
  "use strict";
  var GROUP = {
    all: [["레고", "레고"], ["건담", "건프라"], ["치이카와", "치이카와"], ["산리오", "산리오"], ["팝마트", "팝마트"], ["포켓몬 카드", "포켓몬"]],
    lego: [["레고", "레고"]],
    gunpla: [["건담", "건프라"]],
    chiikawa: [["치이카와", "치이카와"]],
    sanrio: [["산리오", "산리오"]],
    popmart: [["팝마트", "팝마트"]],
    pokemon: [["포켓몬 카드", "포켓몬"]]
  };
  var PLAT = { daangn: "당근", joongna: "중고나라", bunjang: "번개장터" };
  var BAD = ["삽니다", "구합니다", "구매합니다", "매입", "대여", "렌탈", "프록시", "리페인트"];
  var cache = {};
  var gen = 0;
  var cur = "all";
  var custom = [];

  function won(v) { return Math.round(v).toLocaleString("ko-KR") + "원"; }
  function median(a) {
    var b = a.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(b.length / 2);
    return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
  }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function getJSON(url, ms) {
    var ctrl = new AbortController();
    var t = setTimeout(function () { ctrl.abort(); }, ms || 12000);
    return fetch(url, { signal: ctrl.signal, headers: { accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { clearTimeout(t); return d; })
      .catch(function (e) { clearTimeout(t); throw e; });
  }
  var STOP = ["레고", "건담", "건프라", "치이카와", "산리오", "팝마트", "포켓몬", "카드", "미개봉", "정품",
              "새상품", "판매", "팝니다", "일괄", "세트", "피규어", "인형", "굿즈", "한정", "국내", "정식", "박스"];
  function tokens(title) {
    var out = {};
    String(title || "").toLowerCase().split(/[^0-9a-z가-힣]+/).forEach(function (t) {
      if (t.length < 2 || STOP.indexOf(t) >= 0) return;
      out[t] = 1;
    });
    return out;
  }
  var TYPE = [
    ["doll", ["인형", "누이", "봉제", "마스코트", "쿠션", "담요"]],
    ["figure", ["피규어", "피규", "프라모델", "피겨"]],
    ["sticker", ["스티커", "와펜", "씰"]],
    ["acrylic", ["아크릴", "클립", "키링", "키홀더", "스트랩", "뱃지", "배지"]],
    ["gacha", ["가챠", "캡슐", "가샤폰"]],
    ["card", ["카드", "슬리브", "탑로더", "포토카드"]],
    ["brick", ["레고", "브릭", "미피"]],
    ["plamo", ["건프라", "건담", "프라모델"]]
  ];
  function itemType(title) {
    var t = String(title || "").toLowerCase();
    for (var i = 0; i < TYPE.length; i++) {
      for (var j = 0; j < TYPE[i][1].length; j++) {
        if (t.indexOf(TYPE[i][1][j]) >= 0) return TYPE[i][0];
      }
    }
    return "";
  }
  function overlap(a, b) {
    var n = 0;
    for (var k in a) { if (b[k]) n++; }
    return n;
  }
  /* 같은 물건끼리 비교합니다 — 키워드 전체 중앙값과 비교하면 다른 세트가 '급매'로 잡힙니다.
     제목 토큰이 2개 이상 겹치는 매물이 3건 이상일 때만 중앙값을 냅니다. */
  /* 세트 번호가 2개 이상이면 여러 세트 묶음·부품 매물이라 단일 물건 시세와 비교할 수 없습니다. */
  function bundle(title) {
    var m = String(title || "").match(/\d{4,5}/g);
    if (!m) return false;
    var uniq = {};
    m.forEach(function (x) { uniq[x] = 1; });
    return Object.keys(uniq).length >= 2;
  }
  function dealsOf(items) {
    var meta = items.map(function (i) {
      return { it: i, tk: tokens(i.title), ty: itemType(i.title), p: +i.price || 0 };
    });
    var out = [];
    meta.forEach(function (m, idx) {
      var peers = [];
      for (var j = 0; j < meta.length; j++) {
        if (j === idx) continue;
        if (m.ty && meta[j].ty && m.ty !== meta[j].ty) continue;  /* 인형 vs 스티커처럼 종류가 다르면 비교 제외 */
        if (overlap(m.tk, meta[j].tk) >= 2) peers.push(meta[j].p);
      }
      if (peers.length < 2) return;
      if (bundle(m.it.title)) return;
      var med = median(peers.concat([m.p]));
      if (!med) return;
      if (m.p < 1000) return;
      if (m.p < med * 0.2) return;            /* 부품·미끼로 봅니다 */
      var cut = Math.round((1 - m.p / med) * 100);
      if (cut < 15) return;
      out.push({ id: m.it.id, title: m.it.title, price: m.p, platform: m.it.platform, url: m.it.url,
                 thumb: String(m.it.thumb || m.it.image || ""), cut: cut, med: med, peers: peers.length });
    });
    return out;
  }
  function relevant(title, q) {
    var t = String(title || "").toLowerCase().replace(/\s+/g, "");
    var qq = String(q || "").toLowerCase().replace(/\s+/g, "");
    if (!qq) return true;
    if (t.indexOf(qq) >= 0) return true;
    var toks = String(q).toLowerCase().split(/\s+/).filter(function (x) { return x.length >= 2; });
    if (!toks.length) return true;
    return toks.every(function (k) { return t.indexOf(k) >= 0; });
  }
  function radarFor(kw, label) {
    var key = kw;
    if (cache[key]) return Promise.resolve(cache[key]);
    return getJSON("/api/used?q=" + encodeURIComponent(kw)).then(function (d) {
      var items = ((d && d.items) || []).filter(function (i) {
        var t = (i.title || "");
        if (BAD.some(function (b) { return t.indexOf(b) >= 0; })) return false;
        if (!relevant(t, kw)) return false;
        return (+i.price || 0) >= 1000;
      });
      var deals = dealsOf(items).map(function (d2) { d2.kw = label; return d2; })
        .sort(function (a, b) { return b.cut - a.cut; });
      var prices = items.map(function (i) { return +i.price; });
      var out = { kw: kw, label: label, n: items.length, med: prices.length ? median(prices) : 0, deals: deals };
      cache[key] = out;
      return out;
    });
  }
  function skeleton(msg) {
    document.getElementById("rdGrid").innerHTML = '<div class="rdempty">' + esc(msg) + "</div>";
  }
  function paint(results) {
    var all = [];
    results.forEach(function (r) { if (r && r.deals) all = all.concat(r.deals); });
    all.sort(function (a, b) { return b.cut - a.cut; });
    var stats = results.filter(Boolean);
    var total = stats.reduce(function (a, r) { return a + (r.n || 0); }, 0);
    document.getElementById("rdStat").innerHTML =
      '<div class="s"><div class="k">확인한 매물</div><div class="v">' + total.toLocaleString("ko-KR") + "건</div></div>" +
      '<div class="s"><div class="k">급매 후보</div><div class="v">' + all.length + "건</div></div>" +
      '<div class="s"><div class="k">기준</div><div class="v">중앙값 -15%</div></div>';
    if (!all.length) {
      skeleton("지금은 중앙값보다 15% 이상 싼 매물이 없습니다. 몇 분 뒤 새로고침하세요.");
      return;
    }
    var html = all.slice(0, 18).map(function (d) {
      var th = String(d.thumb || "");
      if (th.indexOf("//") === 0) th = "https:" + th;
      var img = th ? '<img src="' + esc(th) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : "";
      return '<a class="rdcard" href="' + esc(d.url) + '" target="_blank" rel="noopener nofollow">' +
        '<span class="rdthumb">' + img + "</span>" +
        '<div class="rdbody">' +
        '<div class="rdtop"><span class="rdcut">-' + d.cut + "%</span>" +
        '<span class="rdplat">' + esc(PLAT[d.platform] || d.platform || "") + "</span></div>" +
        '<div class="rdname">' + esc(d.title) + "</div>" +
        '<div class="rdmeta">' + esc(d.kw) + " · 중앙값 " + won(d.med) + "</div>" +
        '<div class="rdprice">' + won(d.price) + "</div></div></a>";
    }).join("");
    document.getElementById("rdGrid").innerHTML = html;
  }
  function load() {
    var my = ++gen;   /* 필터를 바꾸면 이전 조회 결과는 버립니다(늦게 도착한 응답이 덮어쓰지 않게). */
    var base = GROUP[cur] || [];
    var targets = (cur === "all" ? GROUP.all.slice() : base.slice());
    if (cur !== "custom") custom.forEach(function (c) { targets.push([c, c]); });
    else targets = custom.map(function (c) { return [c, c]; });
    skeleton("중고 3사 매물을 불러오는 중입니다… (" + targets.length + "개 키워드)");
    var out = [];
    var i = 0, fails = 0;
    function next() {
      if (my !== gen) return;
      if (i >= targets.length) {
        if (fails && fails === targets.length) {
          document.getElementById("rdNote").textContent = "중고 3사 조회가 잠시 지연되고 있습니다. 아래 새로고침을 눌러 다시 시도하세요.";
          document.getElementById("rdStat").innerHTML =
            '<div class="s"><div class="k">조회 상태</div><div class="v">일시 지연</div></div>' +
            '<div class="s"><div class="k">급매 후보</div><div class="v">-</div></div>' +
            '<div class="s"><div class="k">기준</div><div class="v">중앙값 -15%</div></div>';
          document.getElementById("rdGrid").innerHTML =
            '<div class="rdempty">매물을 불러오지 못했습니다. 중고 탭에서 직접 검색하거나, 잠시 뒤 새로고침해 주세요.<br><a href="/used/" style="font-weight:800;color:var(--kd-ink)">중고 3사 시세 보기 →</a></div>';
          return;
        }
        document.getElementById("rdNote").textContent = "마지막 확인 " + new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) + (out.reduce(function (a, r) { return a + (r.deals || []).length; }, 0) > 18 ? " · 상위 18건만 표시" : "");
        paint(out);
        return;
      }
      var t = targets[i++];
      document.getElementById("rdNote").textContent = "'" + t[0] + "' 매물 확인 중 " + i + " / " + targets.length;
      radarFor(t[0], t[1]).then(function (r) { out.push(r); })
        .catch(function () { fails++; out.push({ kw: t[0], label: t[1], n: 0, med: 0, deals: [] }); })
        .then(next);
    }
    next();
  }
  document.querySelectorAll("[data-rd]").forEach(function (b) {
    b.addEventListener("click", function () {
      cur = b.getAttribute("data-rd");
      document.querySelectorAll("[data-rd]").forEach(function (x) { x.classList.toggle("on", x === b); });
      document.getElementById("rdNote").textContent = "";
      load();
    });
  });
  document.getElementById("rdFresh").addEventListener("click", function () { cache = {}; load(); });
  document.getElementById("rdGo").addEventListener("click", function () {
    var v = (document.getElementById("rdInput").value || "").trim();
    if (!v) return;
    custom = [v];
    cur = "custom";
    document.querySelectorAll("[data-rd]").forEach(function (x) { x.classList.remove("on"); });
    load();
  });
  document.getElementById("rdInput").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); document.getElementById("rdGo").click(); }
  });
  load();
})();
</script>"""

RADAR_CSS = """
.rdfilter{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.rdfilter button{height:34px;padding:0 12px;border-radius:999px;border:1px solid #dfe3e8;background:#fff;
  color:var(--kd-mid);font-family:inherit;font-size:12px;font-weight:700;letter-spacing:-.02em;cursor:pointer}
.rdfilter button.on{background:var(--kd-ink);border-color:var(--kd-ink);color:#fff}
.rdsearch{display:flex;flex-wrap:nowrap;gap:6px;margin:0 0 4px;min-width:0}
.rdsearch input{flex:1 1 0;min-width:0;width:100%;height:42px;padding:0 12px;border-radius:11px;border:1px solid #dfe3e8;background:#fff;
  font-family:inherit;font-size:13px;font-weight:700;letter-spacing:-.02em;outline:none;color:var(--kd-ink)}
.rdsearch button{flex:0 0 auto;height:42px;padding:0 14px;white-space:nowrap;border-radius:11px;border:1px solid var(--kd-ink);
  background:var(--kd-ink);color:#fff;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer}
.rdstat{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--kd-line);
  border:1px solid var(--kd-line);border-radius:14px;overflow:hidden;margin:12px 0}
.rdstat .s{background:#fff;padding:10px 12px}
.rdstat .k{font-size:10px;font-weight:600;color:var(--kd-sub)}
.rdstat .v{margin-top:2px;font-size:14px;font-weight:800;letter-spacing:-.03em;color:var(--kd-ink);font-variant-numeric:tabular-nums}
.rdgrid{display:grid;grid-template-columns:1fr;gap:8px;margin-top:10px}
.rdcard{display:flex;gap:10px;align-items:flex-start;background:#fff;border:1px solid var(--kd-line);border-radius:13px;padding:10px;min-width:0}
.rdthumb{position:relative;flex:0 0 64px;width:64px;height:64px;border-radius:10px;background:#eef0f3 center/26px no-repeat;
  background-image:url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23b6bec8' stroke-width='1.6' stroke-linejoin='round'%3E%3Cpath d='M4.2 8.4 12 4.6l7.8 3.8v7.2L12 19.4l-7.8-3.8V8.4Z'/%3E%3Cpath d='M4.2 8.4 12 12.2l7.8-3.8M12 12.2v7.2'/%3E%3C/svg%3E");
  overflow:hidden;display:block}
.rdthumb img{width:100%;height:100%;object-fit:cover;display:block}
.rdbody{flex:1 1 auto;min-width:0}
.rdcard:hover{border-color:#dfe3e8}
.rdtop{display:flex;align-items:center;justify-content:space-between;gap:6px}
.rdcut{font-size:11px;font-weight:900;color:var(--kd-red);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.rdplat{white-space:nowrap;font-size:9.5px;font-weight:700;color:var(--kd-sub);background:var(--kd-tile);border-radius:5px;padding:2px 6px}
.rdname{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:6px;
  font-size:11.5px;font-weight:700;line-height:1.4;letter-spacing:-.02em;color:var(--kd-ink);overflow-wrap:anywhere}
.rdmeta{margin-top:4px;font-size:9.5px;font-weight:500;color:var(--kd-sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rdprice{margin-top:4px;font-size:13px;font-weight:900;color:var(--kd-ink);letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.rdempty{grid-column:1 / -1;background:var(--kd-tile);border-radius:13px;padding:18px 16px;
  font-size:12.5px;font-weight:500;line-height:1.6;color:var(--kd-sub)}
.rdnote{margin:8px 0 0;font-size:11px;font-weight:500;color:var(--kd-sub);min-height:16px}
@media(min-width:520px){.rdgrid{grid-template-columns:1fr 1fr}}
@media(min-width:760px){.rdgrid{grid-template-columns:repeat(3,1fr)}}
"""


def page():
    body = f"""
{G.crumb([("홈", "/"), ("급매 레이더", None)])}
<h1>오늘의 급매 · 가격 하락 레이더</h1>
<p class="lead">당근·중고나라·번개장터 매물을 키워드별로 모아, <b>같은 물건 중앙값보다 15% 이상 싼</b> 매물만 추립니다. 1원 미끼·부품 매물·삽니다 글은 걸러냅니다.</p>
<div class="panel" style="background:var(--kd-tile);border-radius:14px;padding:14px;margin:0 0 12px">
<div class="rdfilter">
<button type="button" class="on" data-rd="all">전체</button>
<button type="button" data-rd="lego">레고</button>
<button type="button" data-rd="gunpla">건프라</button>
<button type="button" data-rd="chiikawa">치이카와</button>
<button type="button" data-rd="sanrio">산리오</button>
<button type="button" data-rd="popmart">팝마트</button>
<button type="button" data-rd="pokemon">포켓몬</button>
</div>
<div class="rdsearch"><input id="rdInput" type="search" placeholder="관심 키워드 (예: 레고 76345)" aria-label="관심 키워드"><button type="button" id="rdGo">레이더 켜기</button></div>
<div style="display:flex;justify-content:flex-end;margin:6px 0 0"><button type="button" id="rdFresh" style="background:none;border:none;font-family:inherit;font-size:11px;font-weight:700;color:var(--kd-sub);text-decoration:underline;cursor:pointer;padding:0">새로고침</button></div>
<p class="rdnote" id="rdNote"></p>
<div class="rdstat" id="rdStat"><div class="s"><div class="k">확인한 매물</div><div class="v">-</div></div><div class="s"><div class="k">급매 후보</div><div class="v">-</div></div><div class="s"><div class="k">기준</div><div class="v">중앙값 -15%</div></div></div>
<div class="rdgrid" id="rdGrid"><div class="rdempty">매물을 불러오는 중입니다…</div></div>
<p class="rdnote">표시된 매물은 각 플랫폼에 실제로 올라온 글입니다. 거래 당사자는 판매자·구매자이며, 키덜트드롭은 중개하지 않습니다. 가격·상태는 결제 전에 다시 확인하세요.</p>
</div>
<div class="art">
<h2>급매는 이렇게 걸러냅니다</h2>
<p>키워드 하나의 중앙값과 비교하면 ‘레고’ 안에서 5만 원 세트와 1만 원 세트가 섞여, 다른 물건이 급매로 잡힙니다. 그래서 이 레이더는 <b>같은 물건끼리</b> 비교합니다. 제목에서 조사·수식어를 뺀 토큰이 2개 이상 겹치는 매물을 같은 물건으로 묶고, 그 묶음 안에서 중앙값을 냅니다. 비교 대상이 3건 이상일 때만 계산합니다.</p>
<p>같은 물건 중앙값보다 15% 이상 싼 매물만 급매 후보로 올립니다. 여기에 1,000원 미만, 같은 물건 중앙값의 20% 미만(부품·미끼), 제목에 ‘삽니다·구합니다·매입·렌탈·프록시’가 들어간 글은 뺍니다. 사려는 글은 시세 계산에 넣을 수 없기 때문입니다.</p>
<h2>급매 판별 기준</h2>
<table class="tbl">
<thead><tr><th>신호</th><th>뜻</th><th>확인법</th></tr></thead>
<tbody>
<tr><td>중앙값 대비 -20% 이상</td><td>구성 누락·상태 하자 가능성</td><td>박스·미피·부품 사진 요청</td></tr>
<tr><td>사진 1장</td><td>다른 매물 사진 재사용 가능성</td><td>하자 부위 추가 사진 요청</td></tr>
<tr><td>같은 판매자 다량 등록</td><td>재고형 가품·업자 매물</td><td>판매 이력·후기 확인</td></tr>
<tr><td>계좌 선입금 요구</td><td>플랫폼 보호 회피</td><td>안전결제만 사용</td></tr>
<tr><td>‘오늘만’ ‘급처’</td><td>판단 시간 단축 유도</td><td>하루 묵혀 시세 재확인</td></tr>
</tbody></table>
<h2>가격이 역전된 매물 확인법</h2>
<p>중고가 신품 최저가보다 비싼 경우가 있습니다. 단종 세트는 신품 재고가 없어 중고가 더 비싸기도 하지만, 반대로 신품이 할인 중인데 중고가 더 비싼 매물도 흔합니다. 결제 전에 키덜트드롭 최저가 탭에서 같은 모델의 배송비 포함 총액을 확인하세요.</p>
<p>예를 들어 76345 둠 흉상은 중고 중앙값이 3만 원 선인데, 신품이 6만 원 안팎에 팔립니다. 반대로 10316 리븐델은 단종 뒤 중고 중앙값이 46만 원대로 올라 신품보다 비쌉니다. 품목마다 방향이 다르니 숫자로 확인해야 합니다.</p>
<h2>사기 예방 체크포인트</h2>
{G.checklist([
    "플랫폼 안전결제로만 결제한다. 계좌이체·외부 메신저 유도는 거절한다.",
    "박스·구성품·하자 부위 사진을 각각 요청한다.",
    "판매 이력과 후기를 보고, 가입 직후 계정은 피한다.",
    "시세보다 40% 이상 싼 매물은 가품·부품·파손을 먼저 의심한다.",
    "직거래는 낮 시간대 공공장소에서, 현장에서 구성을 세어 본 뒤 송금한다.",
])}
<h2>레이더 사용 팁</h2>
<p>키워드는 모델 번호까지 넣을수록 정확합니다. ‘레고’만 넣으면 벌크·부품이 섞이지만, ‘레고 76345’처럼 번호를 넣으면 그 세트만 걸립니다. 관심 키워드를 하나씩 넣어 보고, 급매가 뜨면 상태 사진부터 확인하세요.</p>
{G.links([("중고 3사 시세", "/used/"), ("중고 거래 가이드", "/guide/used-market-3-apps/"), ("가품 감별기", "/tools/fake-check/")])}
<p class="small">매물 정보는 각 플랫폼이 공개한 값이며, 수시로 내려갑니다. 링크가 비어 있으면 중고 탭에서 검색어로 다시 찾아보세요.</p>
</div>
"""
    return T.page("오늘의 급매 · 가격 하락 레이더", "당근·중고나라·번개장터 매물에서 같은 물건 중앙값보다 15% 이상 싼 급매 후보를 자동으로 추려 줍니다. 1원 미끼·부품·삽니다 글 필터 적용.",
                  "/radar/", body, js=RADAR_JS, extra_css=RADAR_CSS)


def main():
    G.GUIDE_LINKS = [(g["slug"], g["title"]) for g in G.GUIDES]
    G.write("radar/index.html", page())
    G.update_sitemap([("/radar/", "0.8", "daily")])
    print("/radar/ 생성 완료")


if __name__ == "__main__":
    main()
