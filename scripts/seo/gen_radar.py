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
  /* 같은 품번(세트 번호) 매물이 여러 건 모여야 시세를 낼 수 있어, 레고·건프라는 하위 검색어까지 함께 모읍니다. */
  var GROUP = {
    all: [["레고", "레고"], ["레고 스타워즈", "레고"], ["레고 테크닉", "레고"], ["레고 아이디어", "레고"],
          ["건담", "건프라"], ["건담 MG", "건프라"],
          ["치이카와", "치이카와"], ["산리오", "산리오"], ["팝마트", "팝마트"], ["포켓몬 카드", "포켓몬"]],
    lego: [["레고", "레고"], ["레고 스타워즈", "레고"], ["레고 테크닉", "레고"], ["레고 아이디어", "레고"]],
    gunpla: [["건담", "건프라"], ["건담 MG", "건프라"]],
    chiikawa: [["치이카와", "치이카와"]],
    sanrio: [["산리오", "산리오"]],
    popmart: [["팝마트", "팝마트"]],
    pokemon: [["포켓몬 카드", "포켓몬"]]
  };
  var PLAT = { daangn: "당근", joongna: "중고나라", bunjang: "번개장터" };
  /* 제목에 이 말이 들어가면 같은 물건 시세 비교 대상이 아닙니다(부품·미끼·다른 상품·구하는 글).
     2026-12-17 사용자 지적: 치이카와 해피밀 카니 4,000원이 인형 중앙값과 비교돼 -78%로 떴습니다. */
  var BAD = ["삽니다", "구합니다", "구매합니다", "구해요", "매입", "대여", "렌탈", "프록시", "리페인트",
             "스티커", "해피밀", "공박스", "빈박스", "설명서만", "설명서 없", "인스만", "부품만", "미피만",
             "단품", "교환", "일괄", "문의", "톡주세요", "카톡주세요"];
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
  /* 브랜드·종류·상태를 뜻하는 흔한 말은 핵심 단어로 세지 않습니다 — 이것만 겹치면 다른 물건입니다. */
  var STOP = ["레고", "건담", "건프라", "치이카와", "산리오", "팝마트", "포켓몬", "카드", "미개봉", "정품",
              "새상품", "새제품", "개봉", "중고", "판매", "팝니다", "일괄", "세트", "피규어", "인형", "굿즈",
              "한정", "국내", "정식", "박스", "급처", "택포", "직거래", "배송", "무료배송", "네고", "가격", "양도",
              "반다이", "남코", "mg", "hg", "rg", "pg", "sd", "bb", "ver", "시리즈", "미니피규어", "미피", "벌크",
              "올드", "포켓몬카드", "프로모", "promo", "ar", "sr", "ur", "sar", "ex", "holo", "홀로"];
  function tokens(title) {
    var out = {};
    String(title || "").toLowerCase().split(/[^0-9a-z가-힣]+/).forEach(function (t) {
      if (t.length < 2 || STOP.indexOf(t) >= 0) return;
      if (/^\d/.test(t) || /원$/.test(t)) return;   /* 품번·가격 표기는 핵심 단어로 세지 않습니다 */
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
  /* ── 같은 물건끼리만 비교 (2026-12-17 사용자 지적: 넓은 키워드 중앙값과 비교해 엉뚱한 급매가 떴습니다) ──
     · 품번(4~5자리 숫자)이 있으면 같은 품번끼리만 비교합니다 — 같은 세트가 2건만 있어도 그 안에서 최저가를 냅니다.
     · 품번이 없으면 같은 종류(인형·피규어·카드…)이면서 핵심 단어가 3개 이상 겹칠 때만 같은 물건으로 보고, 4건 이상 모였을 때만 중앙값을 냅니다.
     · 최고가가 최저가의 3배 이상인 잡탕 그룹은 뺍니다. 중앙값의 0.5~2배를 벗어난 값은 이상치로 빼고 다시 냅니다.
     · 넓은 카테고리(치이카와·포켓몬·레고…) 전체 중앙값은 쓰지 않습니다. */
  function extractNums(title) {
    var out = {}, re = /(^|[^0-9])(\d{4,5})(?![0-9])/g, m, s = String(title || "");
    while ((m = re.exec(s))) {
      var n = m[2], after = s.slice(m.index + m[0].length, m.index + m[0].length + 2), v = +n;
      if (/^\s*(원|₩|won)/i.test(after)) continue;      /* 가격 표기는 품번이 아닙니다 */
      if (v >= 1990 && v <= 2035) continue;             /* 연도(2024·2025…) 표기 제외 */
      out[n] = 1;
    }
    return Object.keys(out);
  }
  function sameGroup(a, b) {
    if (a.nums.length && b.nums.length) {
      if (a.nums.length > 1 || b.nums.length > 1) return false;   /* 여러 세트 묶음·부품 매물 */
      return a.nums[0] === b.nums[0];
    }
    if (a.nums.length || b.nums.length) return false;            /* 한쪽만 품번이 있으면 비교 불가 */
    if (!a.ty || !b.ty || a.ty !== b.ty) return false;           /* 인형 vs 스티커처럼 종류가 다르면 비교 불가 */
    return overlap(a.tk, b.tk) >= 3;                             /* 핵심 단어 3개 이상 겹쳐야 같은 물건 */
  }
  function groupLabel(m, peers) {
    if (m.nums.length === 1) return "#" + m.nums[0];
    var cnt = {};
    peers.forEach(function (p) {
      for (var k in p.tk) { if (m.tk[k]) cnt[k] = (cnt[k] || 0) + 1; }
    });
    var list = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x] || y.length - x.length; });
    return list.slice(0, 2).join(" ");
  }
  function dealsOf(items) {
    var meta = items.map(function (i) {
      return { it: i, tk: tokens(i.title), nums: extractNums(i.title), ty: itemType(i.title), p: +i.price || 0 };
    });
    var out = [];
    meta.forEach(function (m) {
      if (m.p < 1000) return;
      var peers = [];
      for (var j = 0; j < meta.length; j++) {
        if (meta[j] === m) continue;
        if (meta[j].p < 1000) continue;
        if (sameGroup(m, meta[j])) peers.push(meta[j]);
      }
      var need = m.nums.length === 1 ? 1 : 3;           /* 품번은 2건부터, 이름은 4건부터 */
      if (peers.length < need) return;
      var ps = peers.map(function (p) { return p.p; });
      var lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
      if (hi >= lo * 3) return;                         /* 최고가가 최저가의 3배면 잡탕 그룹 — 판정 제외 */
      var med0 = median(ps);
      var kept = ps.filter(function (v) { return v >= med0 * 0.5 && v <= med0 * 2; });
      if (kept.length < need) return;
      var med = median(kept);
      if (!med) return;
      if (m.p < med * 0.2) return;                      /* 부품·미끼로 봅니다 */
      var cut = Math.round((1 - m.p / med) * 100);
      if (cut < 15) return;
      out.push({ id: m.it.id, title: m.it.title, price: m.p, platform: m.it.platform, url: m.it.url,
                 thumb: String(m.it.thumb || m.it.image || ""), cut: cut, med: med, peers: kept.length,
                 group: groupLabel(m, peers), byNum: m.nums.length === 1 });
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
    var all = [], seen = {};
    results.forEach(function (r) {
      if (!r || !r.deals) return;
      r.deals.forEach(function (d) {
        var key = (d.platform || "") + "|" + (d.id || d.url || d.title);
        if (seen[key]) return;                          /* 키워드가 겹쳐 같은 매물이 두 번 오는 것 방지 */
        seen[key] = 1; all.push(d);
      });
    });
    all.sort(function (a, b) {
      if (!!a.byNum !== !!b.byNum) return a.byNum ? 1 : -1;
      return b.cut - a.cut;
    });
    var stats = results.filter(Boolean);
    var total = stats.reduce(function (a, r) { return a + (r.n || 0); }, 0);
    document.getElementById("rdStat").innerHTML =
      '<div class="s"><div class="k">확인한 매물</div><div class="v">' + total.toLocaleString("ko-KR") + "건</div></div>" +
      '<div class="s"><div class="k">급매 후보</div><div class="v">' + all.length + "건</div></div>" +
      '<div class="s"><div class="k">기준</div><div class="v">같은 물건 -15%</div></div>';
    if (!all.length) {
      skeleton("지금은 같은 물건 중앙값보다 15% 이상 싼 매물이 없습니다. 몇 분 뒤 새로고침하세요.");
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
        '<div class="rdmeta">' + esc(d.kw) + (d.group ? " · " + esc(d.group) : "") + " · 같은 " + (d.byNum ? "세트 " : "매물 ") + d.peers + "건" + (d.peers > 1 ? " 중앙값 " : " ") + won(d.med) + "</div>" +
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
            '<div class="s"><div class="k">기준</div><div class="v">같은 물건 -15%</div></div>';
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
{T.toolbar()}
<h1>오늘의 급매 · 가격 하락 레이더</h1>
<p class="lead">당근·중고나라·번개장터 매물을 키워드별로 모아, <b>같은 물건(동일 품번·같은 모델명) 중앙값보다 15% 이상 싼</b> 매물만 추립니다. 넓은 키워드 전체 중앙값과는 비교하지 않고, 부품·미끼·삽니다·구해요 글은 걸러냅니다.</p>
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
<div class="rdstat" id="rdStat"><div class="s"><div class="k">확인한 매물</div><div class="v">-</div></div><div class="s"><div class="k">급매 후보</div><div class="v">-</div></div><div class="s"><div class="k">기준</div><div class="v">같은 물건 -15%</div></div></div>
<div class="rdgrid" id="rdGrid"><div class="rdempty">매물을 불러오는 중입니다…</div></div>
<p class="rdnote">같은 품번·같은 모델 매물이 모인 것만 비교합니다(품번 2건부터, 이름 4건부터). 넓은 키워드 전체 중앙값과는 비교하지 않습니다.</p>\n<p class="rdnote">표시된 매물은 각 플랫폼에 실제로 올라온 글입니다. 거래 당사자는 판매자·구매자이며, 키덜트드롭은 중개하지 않습니다. 가격·상태는 결제 전에 다시 확인하세요.</p>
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
