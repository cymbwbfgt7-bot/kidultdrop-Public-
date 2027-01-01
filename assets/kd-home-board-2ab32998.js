
/* 소비자 요구사항 게시판 (KD_REQ_BOARD_V2) */
(function () {
  "use strict";
  var SB_URL = "https://zqtiqbtirylxhertjqlg.supabase.co";
  var SB_KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74";
  var CATS = [
    ["카테고리 추가", "tag"],
    ["쇼핑몰 추가", "store"],
    ["오류·개선 제보", "bulb"],
    ["기타", "mail"]
  ];
  var STATUSES = ["접수", "검토중", "반영완료"];
  var WEB_URL = "https://kidultdrop.com/";
  var form = { cat: "", busy: false };
  var list = { items: null, filter: "전체", loading: false };

  function $(id) { return document.getElementById(id); }
  function esc2(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function isMini() { try { return !!(window.kdIsMiniApp && window.kdIsMiniApp()); } catch (e) { return false; } }
  function isApp() { return isMini(); }
  function token() { try { return (window.kdAdmin && window.kdAdmin.token()) || ""; } catch (e) { return ""; } }
  function toast(m) { try { if (typeof showToast === "function") showToast(m); } catch (e) {} }
  function paintIcons(root) { try { if (typeof hydrateIcons === "function") hydrateIcons(root); } catch (e) {} }

  function kst(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    var k = new Date(d.getTime() + 9 * 3600 * 1000);
    var now = new Date(Date.now() + 9 * 3600 * 1000);
    var p = function (n) { return ("0" + n).slice(-2); };
    var hm = p(k.getUTCHours()) + ":" + p(k.getUTCMinutes());
    if (k.getUTCFullYear() === now.getUTCFullYear() && k.getUTCMonth() === now.getUTCMonth() && k.getUTCDate() === now.getUTCDate()) return "오늘 " + hm;
    return (k.getUTCMonth() + 1) + "." + p(k.getUTCDate()) + " " + hm;
  }

  function pageUrl() {
    try { return (location.origin + location.pathname + location.search).slice(0, 480); }
    catch (e) { return ""; }
  }

  function openSheet(id) { var m = $(id); if (m) m.classList.add("open"); }
  function closeSheet(id) { var m = $(id); if (m) m.classList.remove("open"); }

  /* ---------------- 요청 작성 ---------------- */

  window.openReqModal = function (opts) {
    form.cat = ""; form.busy = false;
    form.owner = !!(opts && opts.owner);
    form.store = !form.owner && !!(opts && opts.store);
    form.prefill = form.store ? String((opts && opts.prefill) || "").trim().slice(0, 40) : "";
    if (form.owner) form.cat = "매장 등록·정보 정정";
    else if (form.store) form.cat = "매장 제보";
    var titleEl = $("rqTitle");
    if (titleEl) titleEl.textContent = form.owner ? "매장 등록·정보 정정" : (form.store ? "우리 동네 가챠샵 제보" : "요청하기");
    renderForm();
    openSheet("reqModal");
  };
  window.closeReqModal = function () {
    closeSheet("reqModal");
    setTimeout(function () {
      var m = $("reqModal");
      if (!m || !m.classList.contains("open")) {
        form.cat = "";
        form.store = false;
        form.owner = false;
        form.prefill = "";
        var titleEl = $("rqTitle");
        if (titleEl) titleEl.textContent = "요청하기";
      }
    }, 60);
  };

  function renderForm() {
    var b = $("reqBody"); if (!b) return;
    if (form.owner) { renderOwnerForm(b); return; }
    var hero = form.store
      ? '<div class="rq-hero">' +
          '<div class="rq-hero-ico"><span data-icon="pin" data-size="18"></span></div>' +
          '<div><b>우리 동네 가챠샵이 빠졌나요?</b><p>매장 이름과 동네(역)만 적어 주세요. 확인하고 지도에 바로 넣어 드립니다. 10초면 끝납니다.</p></div>' +
        '</div>'
      : '<div class="rq-hero">' +
          '<div class="rq-hero-ico"><span data-icon="bulb" data-size="18"></span></div>' +
          '<div><b>이거 만들어 주세요</b><p>없는 카테고리, 아직 안 들어간 쇼핑몰, 불편한 점 무엇이든 남겨 주세요. 확인하고 바로 반영할게요.</p></div>' +
        '</div>';
    b.innerHTML =
      hero +
      (form.store ? "" :
        '<div class="rq-label">유형</div>' +
        '<div class="rq-cats" id="rqCats">' +
          CATS.map(function (c) {
            return '<button type="button" class="rq-cat" data-cat="' + esc2(c[0]) + '"><span class="rq-cat-emo">' + icon(c[1], 15) + '</span>' + esc2(c[0]) + '</button>';
          }).join("") +
        '</div>') +
      '<div class="rq-label">' + (form.store ? '매장명 · 동네/역 <span class="rq-opt">메모는 선택</span>' : '내용 <span class="rq-opt">3자 이상</span>') + '</div>' +
      '<textarea id="rqText" class="rq-text" maxlength="600" placeholder="' +
        (form.store ? "예) ○○샵 / 홍대입구역 3번 출구 근처 / 피규어·가챠" : "예) ○○몰도 최저가 비교에 넣어 주세요 / 프라모델 카테고리도 따로 있었으면 해요") +
      '"></textarea>' +
      '<div class="rq-count"><span id="rqLen">0</span> / 600</div>' +
      '<div class="rq-err" id="rqErr"></div>' +
      '<button type="button" class="rq-submit" id="rqSubmit" disabled>' + (form.store ? "제보 보내기" : "요청 보내기") + '</button>' +
      '<div class="rq-fine">남겨 주신 내용은 ' + (form.store ? "매장 확인·지도 반영" : "요청 확인과 반영") + ' 목적으로만 쓰고, 다른 방문자에게는 보이지 않습니다.</div>';
    paintIcons(b);

    var ta = $("rqText"), len = $("rqLen"), btn = $("rqSubmit"), err = $("rqErr");
    function sync() {
      if (!ta || !btn) return;
      if (len) len.textContent = ta.value.length;
      btn.disabled = form.busy || !form.cat || ta.value.trim().length < 3;
    }
    if (form.store && form.prefill && ta && !ta.value) {
      ta.value = form.prefill + " / ";
      sync();
    }
    Array.prototype.forEach.call(b.querySelectorAll(".rq-cat"), function (el) {
      el.addEventListener("click", function () {
        form.cat = el.getAttribute("data-cat") || "";
        Array.prototype.forEach.call(b.querySelectorAll(".rq-cat"), function (o) { o.classList.toggle("on", o === el); });
        if (err) err.textContent = "";
        sync();
      });
    });
    if (ta) ta.addEventListener("input", sync);
    if (btn) btn.addEventListener("click", async function () {
      if (form.busy) return;
      var text = (ta.value || "").trim();
      if (!form.cat) { if (err) err.textContent = "유형을 하나 골라 주세요."; return; }
      if (text.length < 3) { if (err) err.textContent = "내용을 3자 이상 적어 주세요."; return; }
      if (err) err.textContent = "";
      form.busy = true; btn.disabled = true; btn.textContent = "보내는 중…";
      var contactEl = $("rqContact");
      var payload = {
        category: form.cat,
        content: text,
        contact: contactEl && contactEl.value.trim() ? contactEl.value.trim().slice(0, 120) : null,
        page_url: pageUrl()
      };
      try {
        if (isApp()) {
          var ar = await fetch("api/requests", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          var aj = null;
          try { aj = await ar.json(); } catch (e2) {}
          if (!ar.ok || !aj || !aj.ok) throw new Error((aj && aj.error) || ("HTTP " + ar.status));
        } else {
          var r = await fetch(SB_URL + "/rest/v1/user_requests", {
            method: "POST",
            headers: {
              "apikey": SB_KEY,
              "Authorization": "Bearer " + SB_KEY,
              "Content-Type": "application/json",
              "Prefer": "return=minimal"
            },
            body: JSON.stringify(payload)
          });
          if (r.status !== 200 && r.status !== 201 && r.status !== 204) {
            var t = await r.text();
            throw new Error("HTTP " + r.status + " " + String(t).slice(0, 100));
          }
        }
        renderDone();
      } catch (e) {
        form.busy = false;
        if (btn) { btn.disabled = false; btn.textContent = form.store ? "제보 보내기" : "요청 보내기"; }
        if (err) err.textContent = isApp()
          ? "전송에 실패했어요. 잠시 뒤 다시 시도하거나 웹 버전에서 남겨 주세요."
          : "전송에 실패했어요. 잠시 뒤 다시 시도해 주세요.";
      }
    });
  }

  function renderOwnerForm(b) {
    var WANT_OPTS = ["매장 등록", "주소·위치 정정", "영업시간 정정", "폐업·휴업 제보"];
    var picked = [];
    b.innerHTML =
      '<div class="rq-hero" style="background:#f4f8ef;">' +
        '<div class="rq-hero-ico" style="background:#d9f36b;color:#17181b;"><span data-icon="store" data-size="18"></span></div>' +
        '<div><b>매장 등록·정보 정정</b><p>지도에 없는 매장을 알려 주거나 주소·영업시간이 바뀐 정보를 정정해 주세요. 확인 후 무료로 반영합니다.</p></div>' +
      '</div>' +
      '<div class="ow-free"><b>무료</b><span>매장 등록과 정보 정정은 비용 없이 처리합니다.</span></div>' +
      '<div class="rq-label">매장명 <span class="rq-opt">필수</span></div>' +
      '<input id="owName" class="rq-text" style="min-height:44px;height:44px;padding:11px 12px;resize:none;" maxlength="60" placeholder="예) ○○가챠 홍대점">' +
      '<div class="rq-label" style="margin-top:9px;">지역 <span class="rq-opt">동네·역</span></div>' +
      '<input id="owArea" class="rq-text" style="min-height:44px;height:44px;padding:11px 12px;resize:none;" maxlength="60" placeholder="예) 서울 마포구 홍대입구역 3번 출구">' +
      '<div class="rq-label" style="margin-top:9px;">알려 주실 내용 <span class="rq-opt">1개 이상 선택</span></div>' +
      '<div class="ow-wants" id="owWants" role="group" aria-label="알려 주실 내용">' +
        WANT_OPTS.map(function (w) {
          return '<button type="button" class="ow-want" data-want="' + esc2(w) + '" aria-pressed="false">' + esc2(w) + '</button>';
        }).join("") +
      '</div>' +
      '<div class="rq-label" style="margin-top:9px;">연락처 <span class="rq-opt">선택 · 전화번호·이메일·인스타</span></div>' +
      '<input id="owContact" class="rq-text" style="min-height:44px;height:44px;padding:11px 12px;resize:none;" maxlength="120" placeholder="예) 010-0000-0000 / owner@email.com">' +
      '<div class="rq-err" id="owErr"></div>' +
      '<button type="button" class="rq-submit" id="owSubmit">제보 보내기</button>' +
      '<div class="rq-fine">남겨 주신 정보는 매장 확인과 지도 반영 목적으로만 쓰고, 다른 방문자에게는 보이지 않습니다. 매장 등록·정보 정정은 무료입니다.</div>';
    paintIcons(b);
    var nameEl = $("owName"), areaEl = $("owArea"), contactEl = $("owContact"), btn = $("owSubmit"), err = $("owErr");
    Array.prototype.forEach.call(b.querySelectorAll(".ow-want"), function (el) {
      el.addEventListener("click", function () {
        var w = el.getAttribute("data-want") || "";
        var k = picked.indexOf(w);
        if (k >= 0) picked.splice(k, 1); else picked.push(w);
        el.classList.toggle("on", k < 0);
        el.setAttribute("aria-pressed", k < 0 ? "true" : "false");
        if (err) err.textContent = "";
        sync();
      });
    });
    function valid() { return nameEl.value.trim().length >= 2 && areaEl.value.trim().length >= 2 && picked.length >= 1; }
    function sync() { btn.disabled = !valid(); }
    [nameEl, areaEl, contactEl].forEach(function (el) { if (el) el.addEventListener("input", sync); });
    sync();
    btn.addEventListener("click", async function () {
      if (form.busy) return;
      if (!valid()) { err.textContent = "매장명·지역·알려 주실 내용을 적어 주세요."; return; }
      err.textContent = ""; form.busy = true; btn.disabled = true; btn.textContent = "보내는 중…";
      var content = "매장명: " + nameEl.value.trim() + "\n지역: " + areaEl.value.trim() + "\n알려 주실 내용: " + picked.join(", ") + (contactEl.value.trim() ? "\n연락처: " + contactEl.value.trim() : "");
      var payload = { category: "매장 등록·정보 정정", content: content.slice(0, 900), contact: contactEl.value.trim() ? contactEl.value.trim().slice(0, 120) : null, page_url: pageUrl() };
      try {
        if (isApp()) {
          var ar = await fetch("api/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
          var aj = null; try { aj = await ar.json(); } catch (e3) {}
          if (!ar.ok || !aj || !aj.ok) throw new Error((aj && aj.error) || ("HTTP " + ar.status));
        } else {
          var r = await fetch(SB_URL + "/rest/v1/user_requests", { method: "POST", headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(payload) });
          if (r.status !== 200 && r.status !== 201 && r.status !== 204) throw new Error("HTTP " + r.status);
        }
        b.innerHTML = '<div class="rq-done"><div class="rq-done-ico"><span data-icon="check" data-size="28"></span></div><h4>매장 정보 제보가 접수됐어요</h4><p>확인 후 지도에 바로 반영할게요.<br>매장 등록·정보 정정은 무료로 처리합니다.</p><button type="button" class="rq-again" id="rqAgain">닫기</button></div>';
        paintIcons(b); var ag = $("rqAgain"); if (ag) ag.onclick = function () { closeReqModal(); };
        try { if (window.kdTrack) kdTrack("store_register_submit", { ok: 1, kind: "store_register" }); } catch (e4) {}
      } catch (e) {
        form.busy = false; btn.disabled = false; btn.textContent = "제보 보내기";
        err.textContent = "전송에 실패했어요. 잠시 뒤 다시 시도해 주세요.";
      }
    });
  }

  function renderDone() {
    var b = $("reqBody"); if (!b) return;
    b.innerHTML =
      '<div class="rq-done">' +
        '<div class="rq-done-ico"><span data-icon="check" data-size="28"></span></div>' +
        '<h4>' + (form.store ? "제보가 접수됐어요" : "요청이 접수됐어요") + '</h4>' +
        '<p>보내주신 내용은 관리자에게 바로 전달됐어요.<br>' + (form.store ? "확인하고 매장을 지도에 넣으면 바로 반영됩니다." : "확인하고 반영하면 앱에 적용됩니다.") + '</p>' +
        '<button type="button" class="rq-again" id="rqAgain">다른 요청 보내기</button>' +
      '</div>';
    paintIcons(b);
    var ag = $("rqAgain");
    if (ag) ag.onclick = function () { form.cat = ""; form.busy = false; renderForm(); };
  }

  /* ---------------- B2B 광고 · 배너 · 입점 문의 (PARTNER) ---------------- */

  var AD_MAIL = "kidultdrop.kr@gmail.com";
  var AD_AREAS = [
    { id: "map", name: "지도 동네 1등 스폰서 · 쿠폰", desc: "동네 검색 최상단 고정 + 방문 쿠폰 뱃지", icon: "pin", tag: "인기" },
    { id: "banner", name: "홈 · 캘린더 배너", desc: "최저가·발매 캘린더 상시 노출", icon: "calendar" },
    { id: "mall", name: "쇼핑몰 제휴 · 입점", desc: "실시간 최저가 검색 연동", icon: "store" }
  ];
  var adForm = { area: "map", busy: false, stores: 987 };

  function adAreaById(id) {
    for (var i = 0; i < AD_AREAS.length; i++) if (AD_AREAS[i].id === id) return AD_AREAS[i];
    return AD_AREAS[0];
  }

  // 지도 ‘전국 성지’ 수는 data/stores.json 의 실제 건수에 맞춥니다(못 읽으면 승인된 기준값 유지).
  function adSyncStoreCount() {
    try {
      fetch("data/stores.json", { cache: "no-cache" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var n = j && Array.isArray(j.stores) ? j.stores.length : Number((j && j.count) || 0);
          if (n > 0 && n !== adForm.stores) {
            adForm.stores = n;
            var el = $("adStoreCount");
            if (el) el.textContent = n.toLocaleString("ko-KR");
          }
        })
        .catch(function () {});
    } catch (e) {}
  }

  window.openAdModal = function () {
    adForm.busy = false;
    if (!adForm.area) adForm.area = "map";
    renderAdForm();
    openSheet("adModal");
    adSyncStoreCount();
  };
  window.closeAdModal = function () { closeSheet("adModal"); };

  function renderAdForm() {
    var b = $("adBody"); if (!b) return;
    b.innerHTML =
      '<div class="adp-eyebrow">KIDULT DROP · PARTNER</div>' +
      '<p class="adp-sub">키덜트 쇼핑몰·오프라인 가챠매장 사장님을 위한 광고·입점 창구입니다. 영역을 고르고 남겨 주시면 담당자가 직접 연락드려요.</p>' +
      '<div class="adp-metrics">' +
        '<div class="adp-metric"><b>전국 <span id="adStoreCount">' + Number(adForm.stores).toLocaleString("ko-KR") + '</span>곳</b><span>성지 매장</span></div>' +
        '<div class="adp-metric"><b>93개</b><span>전문몰</span></div>' +
        '<div class="adp-metric"><b>남 · 여</b><span>맞춤 노출</span></div>' +
      '</div>' +
      '<div class="adp-label">희망 광고 영역 <em>1개 선택</em></div>' +
      '<div class="adp-areas" id="adAreas">' +
        AD_AREAS.map(function (a) {
          return '<button type="button" class="adp-area' + (a.id === adForm.area ? " on" : "") + '" data-area="' + a.id + '">' +
            '<span class="adp-ico"><span data-icon="' + a.icon + '" data-size="17"></span></span>' +
            '<span class="adp-area-txt"><b>' + esc2(a.name) + (a.tag ? ' <i class="adp-tag">' + a.tag + '</i>' : '') + '</b><p>' + esc2(a.desc) + '</p></span>' +
            '<span class="adp-check"><span data-icon="check" data-size="11"></span></span>' +
          '</button>';
        }).join("") +
      '</div>' +
      '<div class="adp-label">업체 / 매장명</div>' +
      '<input id="adCompany" class="adp-input" type="text" maxlength="60" placeholder="예) 홍대 ○○가챠샵 / △△피규어" />' +
      '<div class="adp-label">연락처 <em>이메일 또는 전화번호</em></div>' +
      '<input id="adContact" class="adp-input" type="text" maxlength="80" inputmode="email" placeholder="example@shop.co.kr / 010-0000-0000" />' +
      '<div class="adp-label">문의 내용</div>' +
      '<textarea id="adNote" class="adp-text" maxlength="400" placeholder="예) 홍대입구역 근처 가챠매장입니다. 동네 검색 상단 노출과 방문 쿠폰을 같이 하고 싶어요."></textarea>' +
      '<div class="adp-err" id="adErr"></div>' +
      '<button type="button" class="adp-submit" id="adSubmit">광고 · 입점 문의 보내기</button>' +
      '<div class="adp-mail">바로 메일로 보내시려면 <a href="mailto:' + AD_MAIL + '?subject=' + encodeURIComponent("[광고·입점 문의]") + '">' + AD_MAIL + '</a></div>' +
      '<div class="adp-fine">남겨 주신 내용은 광고·입점 상담 목적으로만 쓰고, 다른 방문자에게는 보이지 않습니다.</div>';
    paintIcons(b);

    var err = $("adErr"), btn = $("adSubmit");
    var company = $("adCompany"), contact = $("adContact"), note = $("adNote");
    Array.prototype.forEach.call(b.querySelectorAll(".adp-area"), function (el) {
      el.addEventListener("click", function () {
        adForm.area = el.getAttribute("data-area") || "map";
        Array.prototype.forEach.call(b.querySelectorAll(".adp-area"), function (o) { o.classList.toggle("on", o === el); });
        if (err) err.textContent = "";
      });
    });
    if (btn) btn.addEventListener("click", async function () {
      if (adForm.busy) return;
      var a = adAreaById(adForm.area);
      var co = String((company && company.value) || "").trim().slice(0, 60);
      var ct = String((contact && contact.value) || "").trim().slice(0, 80);
      var no = String((note && note.value) || "").trim().slice(0, 400);
      var isMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ct);
      var isTel = /^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(ct.replace(/\s+/g, ""));
      if (co.length < 2) { if (err) err.textContent = "업체(매장)명을 적어 주세요."; if (company) company.focus(); return; }
      if (!isMail && !isTel) { if (err) err.textContent = "연락처를 이메일 또는 전화번호로 정확히 적어 주세요."; if (contact) contact.focus(); return; }
      if (no.length < 5) { if (err) err.textContent = "문의 내용을 5자 이상 적어 주세요."; if (note) note.focus(); return; }
      if (err) err.textContent = "";
      adForm.busy = true;
      if (btn) { btn.disabled = true; btn.textContent = "보내는 중…"; }
      var content = ("[광고·입점] " + a.name + " | " + co + " | " + ct + " | " + no).slice(0, 600);
      try {
        if (isApp()) {
          var ar = await fetch("api/requests", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ category: "기타", content: content, contact: ct, page_url: pageUrl() })
          });
          var aj = null;
          try { aj = await ar.json(); } catch (e2) {}
          if (!ar.ok || !aj || !aj.ok) throw new Error((aj && aj.error) || ("HTTP " + ar.status));
        } else {
          var r = await fetch(SB_URL + "/rest/v1/user_requests", {
            method: "POST",
            headers: {
              "apikey": SB_KEY,
              "Authorization": "Bearer " + SB_KEY,
              "Content-Type": "application/json",
              "Prefer": "return=minimal"
            },
            body: JSON.stringify({ category: "기타", content: content, contact: ct, page_url: pageUrl() })
          });
          if (r.status !== 200 && r.status !== 201 && r.status !== 204) throw new Error("HTTP " + r.status);
        }
        try { if (window.kdTrack) window.kdTrack("ad_inquiry", { area: a.id }); } catch (e3) {}
        toast("광고·입점 문의가 접수됐습니다");
        renderAdDone(a, co);
      } catch (e) {
        adForm.busy = false;
        if (btn) { btn.disabled = false; btn.textContent = "광고 · 입점 문의 보내기"; }
        if (err) err.textContent = "전송에 실패했어요. 잠시 뒤 다시 시도하시거나 " + AD_MAIL + " 로 보내 주세요.";
      }
    });
  }

  function renderAdDone(a, co) {
    var b = $("adBody"); if (!b) return;
    b.innerHTML =
      '<div class="adp-done">' +
        '<div class="adp-done-ico"><span data-icon="check" data-size="26"></span></div>' +
        '<h4>문의가 접수됐어요</h4>' +
        '<p><b>' + esc2(co) + '</b> · ' + esc2(a.name) + '<br>남겨 주신 연락처로 영업일 기준 1~2일 안에 담당자가 연락드릴게요.</p>' +
        '<a href="mailto:' + AD_MAIL + '">직접 메일: ' + AD_MAIL + '</a>' +
        '<button type="button" class="rq-again" id="adAgain">다른 내용 문의하기</button>' +
      '</div>';
    paintIcons(b);
    var ag = $("adAgain");
    if (ag) ag.onclick = function () { adForm.busy = false; renderAdForm(); };
  }

  /* ---------------- 관리자: 들어온 요청 ---------------- */

  window.openAdminReqModal = function () {
    openSheet("adminReqModal");
    var b = $("adminReqBody");
    if (b && !list.items) b.innerHTML = '<div class="ar-empty">불러오는 중…</div>';
    refreshAdminReq();
  };
  window.closeAdminReq = function () { closeSheet("adminReqModal"); };

  function adminErr(message) {
    var b = $("adminReqBody");
    if (b) b.innerHTML = '<div class="ar-empty">' + message + '</div>';
  }

  async function refreshAdminReq() {
    if (isApp()) {
      if (list.loading) return;
      list.loading = true;
      try {
        var ar = await fetch("api/requests", { headers: { "Accept": "application/json" } });
        var aj = null;
        try { aj = await ar.json(); } catch (e2) {}
        if (ar.status === 403) { adminErr("관리자(사장님 계정)만 볼 수 있어요."); return; }
        if (!ar.ok || !aj || !aj.ok) throw new Error((aj && aj.error) || ("HTTP " + ar.status));
        list.items = Array.isArray(aj.items) ? aj.items : [];
        renderAdminList();
      } catch (e) {
        adminErr("목록을 불러오지 못했어요.<br><span style=\"font-size:11px;\">" + esc2(e.message) + "</span>");
      } finally {
        list.loading = false;
      }
      return;
    }

    var t = token();
    if (!t) { adminErr("관리자 계정으로 로그인하면 요청이 보입니다."); return; }
    if (list.loading) return;
    list.loading = true;
    try {
      var r = await fetch(SB_URL + "/rest/v1/user_requests?select=id,created_at,category,content,contact,page_url,user_email,status&order=created_at.desc&limit=200", {
        headers: { "apikey": SB_KEY, "Authorization": "Bearer " + t, "Accept": "application/json" }
      });
      if (!r.ok) throw new Error("HTTP " + r.status);
      var rows = await r.json();
      list.items = Array.isArray(rows) ? rows : [];
      renderAdminList();
    } catch (e) {
      adminErr("목록을 불러오지 못했어요.<br><span style=\"font-size:11px;\">" + esc2(e.message) + "</span>");
    } finally {
      list.loading = false;
    }
  }

  function renderAdminList() {
    var b = $("adminReqBody");
    if (!b || !list.items) return;
    var items = list.items;
    var c = { "접수": 0, "검토중": 0, "반영완료": 0 };
    items.forEach(function (i) { if (c[i.status] != null) c[i.status]++; });
    var filtered = list.filter === "전체" ? items : items.filter(function (i) { return i.status === list.filter; });

    var h = '<div class="ar-counts">' +
      '<div class="ar-count wait"><b>' + c["접수"] + '</b><span>접수</span></div>' +
      '<div class="ar-count work"><b>' + c["검토중"] + '</b><span>검토중</span></div>' +
      '<div class="ar-count done"><b>' + c["반영완료"] + '</b><span>반영완료</span></div>' +
      '</div>';

    h += '<div class="ar-filters">' + ["전체", "접수", "검토중", "반영완료"].map(function (f) {
      return '<button type="button" data-filter="' + f + '" class="' + (list.filter === f ? "on" : "") + '">' + f + (f === "전체" ? " " + items.length : "") + '</button>';
    }).join("") + '</div>';

    if (!filtered.length) {
      h += '<div class="ar-empty">' + (items.length ? "이 상태의 요청이 없습니다." : "아직 들어온 요청이 없어요.<br>방문자가 남긴 요청이 여기에 쌓입니다.") + '</div>';
    } else {
      h += '<div class="ar-list">' + filtered.map(function (it) {
        var meta = "";
        if (it.contact) meta += '<span class="ar-chip">☎ ' + esc2(it.contact) + '</span>';
        if (it.page_url) meta += '<a class="ar-chip" href="' + esc2(safeUrl(it.page_url)) + '" target="_blank" rel="noopener">↗ 페이지</a>';
        if (it.user_email) meta += '<span class="ar-chip">' + esc2(it.user_email) + '</span>';
        meta += '<span class="ar-chip">#' + esc2(it.id) + '</span>';
        return '<div class="ar-item' + (it.status === "반영완료" ? " done" : "") + '">' +
          '<div class="ar-head"><span class="ar-cat">' + esc2(it.category) + '</span><span class="ar-time">' + kst(it.created_at) + '</span></div>' +
          '<div class="ar-text">' + esc2(it.content) + '</div>' +
          '<div class="ar-meta">' + meta + '</div>' +
          '<div class="ar-status">' + STATUSES.map(function (s) {
            return '<button type="button" data-st="' + s + '" data-id="' + esc2(it.id) + '" class="' + (it.status === s ? "on" : "") + '">' + s + '</button>';
          }).join("") + '</div>' +
          '</div>';
      }).join("") + '</div>';
    }

    h += '<div class="ar-tools"><span>최신순 · 최대 200건</span><button type="button" id="arRefresh">새로고침</button></div>';
    b.innerHTML = h;
  }

  async function setStatus(id, status, btn) {
    if (btn && btn.getAttribute("data-busy") === "1") return;
    if (btn) btn.setAttribute("data-busy", "1");
    try {
      if (isApp()) {
        var ar = await fetch("api/requests/" + encodeURIComponent(id) + "/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: status })
        });
        var aj = null;
        try { aj = await ar.json(); } catch (e2) {}
        if (!ar.ok || !aj || !aj.ok) throw new Error((aj && aj.error) || ("HTTP " + ar.status));
      } else {
        var t = token();
        if (!t) { toast("관리자 로그인이 필요합니다"); if (btn) btn.removeAttribute("data-busy"); return; }
        var r = await fetch(SB_URL + "/rest/v1/user_requests?id=eq." + encodeURIComponent(id), {
          method: "PATCH",
          headers: {
            "apikey": SB_KEY,
            "Authorization": "Bearer " + t,
            "Content-Type": "application/json",
            "Prefer": "return=minimal"
          },
          body: JSON.stringify({ status: status })
        });
        if (!r.ok) throw new Error("HTTP " + r.status);
      }
      if (list.items) list.items.forEach(function (i) { if (String(i.id) === String(id)) i.status = status; });
      renderAdminList();
      toast("#" + id + " → " + status);
      if (window.kdCountNewRequests) window.kdCountNewRequests();
    } catch (e) {
      if (btn) btn.removeAttribute("data-busy");
      toast("상태를 바꾸지 못했어요 (" + e.message + ")");
    }
  }

  window.kdCountNewRequests = async function () {
    var el = $("meReqNew");
    if (!el) return;
    try {
      var total = 0;
      if (isApp()) {
        var ar = await fetch("api/requests", { headers: { "Accept": "application/json" } });
        var aj = null;
        try { aj = await ar.json(); } catch (e2) {}
        if (!ar.ok || !aj || !aj.ok) return;
        total = (aj.items || []).filter(function (i) { return i.status === "접수"; }).length;
      } else {
        var t = token();
        if (!t) return;
        var r = await fetch(SB_URL + "/rest/v1/user_requests?select=id&status=eq." + encodeURIComponent("접수"), {
          headers: { "apikey": SB_KEY, "Authorization": "Bearer " + t, "Prefer": "count=exact", "Range": "0-0" }
        });
        if (!r.ok) return;
        total = Number(String(r.headers.get("content-range") || "").split("/")[1]) || 0;
      }
      if (total > 0) { el.textContent = total > 99 ? "99+" : String(total); el.hidden = false; }
      else { el.hidden = true; }
    } catch (e) {}
  };

  function wireAdmin() {
    var b = $("adminReqBody");
    if (!b) return;
    b.addEventListener("click", function (e) {
      var st = e.target.closest("button[data-st]");
      if (st) { setStatus(st.getAttribute("data-id"), st.getAttribute("data-st"), st); return; }
      var f = e.target.closest("button[data-filter]");
      if (f) { list.filter = f.getAttribute("data-filter"); renderAdminList(); return; }
      if (e.target.closest("#arRefresh")) { refreshAdminReq(); }
    });
  }

  wireAdmin();
})();
