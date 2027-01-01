
/* ── 2026-12-31 2라운드: 오늘의 캡슐 — 경품 티켓 (운세 + 성지 1곳 + 핫템 1개) ── */
(function(){
  "use strict";
  var FORTUNES = [
    { t: "오늘은 생각보다 적은 판수에 최애 나올 날", c: "소프트 민트", h: "#A9E5D0", ico: 0 },
    { t: "오늘 뽑은 캡슐은 중복 없이 원하는 상만 나올 운세", c: "버터 크림", h: "#FFE08A", ico: 1 },
    { t: "오늘 성지에 가면 눈에 안 보이던 그 칸이 보일 날", c: "스카이 블루", h: "#A9D3F5", ico: 2 },
    { t: "안 살 것 같던 그거, 오늘 사면 만족도 최고인 날", c: "코랄 피치", h: "#FFB4A2", ico: 3 },
    { t: "오늘은 발매일보다 중고 시세가 먼저 웃어 주는 날", c: "라일락", h: "#CDBFF5", ico: 4 },
    { t: "오늘은 매장 한 곳만 가도 득템 하나는 건질 운세", c: "레몬 소다", h: "#F7E27A", ico: 1 },
    { t: "가격표보다 상태가 먼저 눈에 들어오는 날", c: "밀크 티", h: "#E8D5BD", ico: 2 },
    { t: "무심코 지나친 칸에서 최애가 기다리는 날", c: "로즈 핑크", h: "#F7B6CC", ico: 3 }
  ];
  var PARTS = [
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 2.6l2.7 6.1 6.6.6-5 4.4 1.5 6.5L12 16.8 6.2 20.2l1.5-6.5-5-4.4 6.6-.6z" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 20.4S4.6 15.8 4.6 10.4a4.2 4.2 0 0 1 7.4-2.7 4.2 4.2 0 0 1 7.4 2.7c0 5.4-7.4 10-7.4 10z" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 12.2c-1.9-2.7-4.6-3.6-6-2.2-1.3 1.3-.4 3.7 1.8 4.2 1.7.4 3.3-.3 4.2-2zm0 0c1.9-2.7 4.6-3.6 6-2.2 1.3 1.3.4 3.7-1.8 4.2-1.7.4-3.3-.3-4.2-2z" fill="currentColor"/><circle cx="12" cy="12.2" r="1.6" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="9" cy="9" r="3.3" fill="currentColor"/><circle cx="15" cy="9" r="3.3" fill="currentColor"/><circle cx="9" cy="15" r="3.3" fill="currentColor"/><circle cx="15" cy="15" r="3.3" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M15.4 3.2a8.8 8.8 0 1 0 5.4 15.1A8.2 8.2 0 0 1 15.4 3.2z" fill="currentColor"/></svg>'
  ];
  var CAT_LABEL = { gacha: "가챠샵", figure: "피규어샵", card: "카드샵", lego: "레고샵", kuji: "쿠지샵", game: "게임샵", tech: "테크샵" };

  var KEY = "kd_capsule_" + new Date().toLocaleDateString("sv-SE").replace(/-/g, "");
  var stage = document.getElementById("kdCapStage"), btn = document.getElementById("kdCapBtn"),
    again = document.getElementById("kdCapAgain"), res = document.getElementById("kdCapResult"),
    tipEl = document.getElementById("kdCapTip"), colDot = document.getElementById("kdCapColorDot"),
    colName = document.getElementById("kdCapColorName"), miniEl = document.getElementById("kdCapMini"),
    storeA = document.getElementById("kdCapStore"), storeN = document.getElementById("kdCapStoreName"),
    chipsEl = document.getElementById("kdCapChips"), addrEl = document.getElementById("kdCapAddr"),
    hotA = document.getElementById("kdCapHot"), hotImg = document.getElementById("kdCapHotImg"),
    hotName = document.getElementById("kdCapHotName"), hotMall = document.getElementById("kdCapHotMall"),
    hotPrice = document.getElementById("kdCapHotPrice"), dateEl = document.getElementById("kdCapDate"),
    shareBtn = document.getElementById("kdCapShare"), toastEl = document.getElementById("kdCapToast");
  if (!stage || !btn) return;
  var busy = false, lastData = null;
  var T_SPIN = 1050, T_OPEN = 1780, T_CARD = 2200;   // ①0~1.05s ②1.05~1.78s ③1.78~2.20s ④2.20s~
  // 2026-12-31 5라운드: 캡슐 효과음(소리 끔/켬 · WebAudio)은 완전히 제거 — 항상 무음.

  function toast(t) {
    if (!toastEl) return;
    toastEl.textContent = t; toastEl.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(function () { toastEl.classList.remove("show"); }, 1900);
  }
  function todayData() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function escHtml(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  function shortHours(h) {
    var s = String(h || "");
    if (/24\s*시간/.test(s)) return "24시간";
    var m = s.match(/(\d{1,2}:\d{2})\s*~\s*(\d{1,2}:\d{2})/);
    if (m) return "~" + m[2];
    return s.slice(0, 14);
  }
  function pickStore(stores, seed) {
    var pool = stores.filter(function (x) {
      return (x.zone === "홍대·연남·합정" || x.zone === "성수·왕십리") && x.status !== "closed" && x.status !== "temp_closed" &&
        x.name && x.name.indexOf("코끼리밥") < 0 && x.hours;
    });
    if (!pool.length) return null;
    return pool[Math.abs(seed) % pool.length];
  }
  function isFemaleMode() { try { return !!(window.kdFemaleMode && window.kdFemaleMode()); } catch (e) { return false; } }
  // 2026-12-31 3라운드: 여성 모드 '오늘의 핫템'은 여성 키덜트(산리오·치이카와·가챠·인형·키링·피규어/쿠지)만 — 모니터받침 같은 남성/데스크 핫딜 제외.
  var FEM_HOT_YES_RE = /산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|폼폼푸린|한교동|키티|치이카와|ちいかわ|하치와레|모몬가|몬몬가|쿠리만쥬|먼작귀|가챠|가샤|캡슐|블라인드|인형|봉제|키링|열쇠고리|백참|피규어|쿠지|라부부|labubu|팝마트|크라이베이비|스컬판다|실바니아|실바니안|젤리캣|jellycat|넨도로이드|큐포스켓|디즈니|지브리|포켓몬|포토카드|포카드/i;
  var FEM_HOT_NO_RE = /모니터|받침|거치대|모니터암|그래픽카드|지포스|라데온|\bSSD\b|\bCPU\b|메인보드|공유기|노트북|태블릿|아이패드|스피커|사운드바|헤드셋|마우스|키보드|데스크|게이밍|건담|건프라|프라모델|스타워즈|마블|배트맨|핫토이|기계식|충전기|케이블|체인소맨|체인소\s*맨|반프레스토|나루토|블리치|드래곤볼|주술회전|귀멸|진격의|가면라이더|울트라맨/i;
  function isFemHotName(name) {
    var t = String(name || "");
    if (!t) return false;
    if (FEM_HOT_NO_RE.test(t) && !/산리오|치이카와|キティ|키티|쿠로미|시나모롤|포차코|마이멜로디|폼폼푸린|한교동|라부부|팝마트/i.test(t)) return false;
    return FEM_HOT_YES_RE.test(t);
  }
  // 2026-12-31 5라운드: 남성 모드 '오늘의 핫템'은 남성 키덜트(레고·건프라·피규어·게이밍 기어)만.
  // 팝마트·라부부·산리오·치이카와·키링 파우치 같은 여성 전용 IP·잡화는 남성 모드에서 절대 뽑지 않습니다.
  var MALE_HOT_SKIP_RE = /산리오|시나모롤|쿠로미|마이멜로디|헬로키티|포차코|폼폼푸린|한교동|키티|치이카와|ちいかわ|하치와레|모몬가|몬몬가|쿠리만쥬|먼작귀|라부부|labubu|팝마트|pop\s*mart|스컬판다|skullpanda|히로노|디무|몰리|크라이베이비|실바니안|sylvanian|젤리캣|jellycat|몬치치|키링|키홀더|열쇠고리|백참|파우치|포토카드|포카|콜렉트북|포카\s*바인더|데코\s*스티커|아크릴\s*키링/i;
  function isMaleHotName(name) {
    var t = String(name || "");
    if (!t) return false;
    return !MALE_HOT_SKIP_RE.test(t);
  }
  function hotMatchesMode(hot) {
    if (!hot || !hot.name) return true;
    var fem = isFemaleMode();
    if (!(fem ? isFemHotName(hot.name) : isMaleHotName(hot.name))) return false;
    // 이름 필터만으로는 남성 예비 후보의 애니메이션 피규어(예: '원피스 도플라밍고 인형 피규어')가 여성 필터를 통과할 수 있어,
    // 이번 모드의 핫템 풀에 실제로 있는 상품인지까지 봅니다(풀을 못 만든 예외 상황에선 이름 필터 결과를 따릅니다).
    try {
      var pool = capHotPool(fem);
      if (!pool.length) return true;
      for (var i = 0; i < pool.length; i++) { if (pool[i].name === hot.name) return true; }
      return false;
    } catch (e) { return true; }
  }
  // ── 2026-12-31: 캡슐 '오늘의 핫템' 풀 확대 + 중복 없는 순환 뽑기 ──
  // 전에는 지금 화면의 '오늘의 핫딜' 5장에서만 뽑아 늘 같은 상품이 나왔습니다. 이제는 아래를 모두 합친 풀에서 돕니다.
  //  ① 지금 화면의 '오늘의 핫딜' 5장(#top3Rail .top3-card) — 포함!
  //  ② 그 모드의 '오늘의 핫딜' 제휴 배열 전체 (남 NAVER_CONNECT_DROPS / 여 FEM_HOT_AFFILIATE · 1~5위 + 예비 후보)
  //  ③ AFF_EXTRA — 상세·검색 제휴 매칭에 쓰는 검증된 제휴 상품(네이버 쇼핑커넥트 + 쿠팡 파트너스)
  //  ④ ITEMS — 시드 상품 중 제휴 링크(쿠팡 파트너스 lptag 등)가 실제로 붙은 것
  // 검증된 제휴 링크(naver.me · brandconnect · lpweb.kr · link.coupang.com · 쿠팡 파트너스 lptag · adpick · 알리)가
  // 실제로 있는 상품만 넣고, 가격 0원·이미지 없는 건 뺍니다. 같은 상품은 href 또는 정규화 상품명으로 한 번만.
  // 이미 나온 상품 키는 localStorage(kd_cap_seen_f / kd_cap_seen_m)에 기억해 두었다가, 풀 전체를 한 바퀴 다 돌기
  // 전까지는 중복 없이 랜덤으로 뽑고, 다 돌면 직전 상품만 피해서 리셋합니다.
  var CAP_SEEN_KEY = { f: "kd_cap_seen_f", m: "kd_cap_seen_m" };
  var CAP_AFF_HOST_RE = /^https?:\/\/(?:[a-z0-9-]+\.)*(?:naver\.me|brandconnect\.naver\.com|lpweb\.kr|link\.coupang\.com|click\.linkprice\.com|linkmoa\.kr|lase\.kr|bestmore\.net|newtip\.net|s\.click\.aliexpress\.com|adpick\.co\.kr)(?:\/|$)/i;
  function capAffLink(u) {
    var s = String(u == null ? "" : u).trim();
    if (!/^https?:\/\//i.test(s)) return "";
    if (CAP_AFF_HOST_RE.test(s)) return s;
    // 쿠팡 파트너스(AF9289787) — 상품 페이지든 검색 링크든 lptag 가 붙으면 수수료가 붙는 링크입니다.
    if (/^https?:\/\/(?:[a-z0-9-]+\.)*coupang\.com\//i.test(s) && /[?&]lptag=AF9289787(?:$|[&#])/i.test(s)) return s;
    if (/[?&]a=A100711201(?:$|[&#])/i.test(s)) return s;
    if (/^https?:\/\/(?:[a-z0-9-]+\.)*aliexpress\.(?:com|us)\/.*[?&](?:aff_trace_key|aff_fcid|aff_short_key|aff_fsk|aff_platform)=/i.test(s)) return s;
    return "";
  }
  function capNormTitle(s) {
    try { if (typeof kdHotDealNorm === "function") return kdHotDealNorm(s); } catch (e) {}
    return String(s == null ? "" : s).toLowerCase().replace(/\[[^\]]*\]/g, " ").replace(/[\s\-_.,·:;'"()\[\]{}\/\\+~!?@#$%^&*=|<>]/g, "");
  }
  function capWon(n) { var p = Number(n) || 0; return p > 0 ? p.toLocaleString("ko-KR") + "원" : ""; }
  function capAddCandidate(pool, seenHref, seenTitle, c) {
    if (!c) return false;
    var name = String(c.name == null ? "" : c.name).trim();
    var href = String(c.href == null ? "" : c.href).trim();
    var thumb = String(c.thumb == null ? "" : c.thumb).trim();
    var price = String(c.price == null ? "" : c.price).trim();
    var mall = String(c.mall == null ? "" : c.mall).trim() || "제휴 최저가";
    if (!name || !price || !thumb) return false;
    if (!capAffLink(href)) return false;
    var ht = href.toLowerCase();
    var nt = capNormTitle(name);
    if (!nt || seenHref[ht] || seenTitle[nt]) return false;
    seenHref[ht] = 1; seenTitle[nt] = 1;
    pool.push({ k: "u:" + ht, name: name, price: price, mall: mall, thumb: thumb, href: href });
    return true;
  }
  function capHotPool(fem) {
    var pool = [], seenHref = {}, seenTitle = {};
    var modeOk = fem ? isFemHotName : isMaleHotName;
    // ① 지금 화면 '오늘의 핫딜' 카드 5장 — 이번 뽑기 풀에도 그대로 포함됩니다.
    try {
      var rail = document.getElementById("top3Rail");
      var cards = rail ? Array.prototype.slice.call(rail.querySelectorAll(".top3-card")) : [];
      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var img = card.querySelector ? card.querySelector("img") : null;
        var cname = ((card.querySelector(".top3-name") || {}).textContent || "").trim();
        var cprice = ((card.querySelector(".top3-now") || {}).textContent || "").trim();
        var cmall = ((card.querySelector(".top3-mall") || {}).textContent || "").trim();
        var chref = card.getAttribute ? (card.getAttribute("href") || "") : "";
        if (!cname || !cprice || !modeOk(cname)) continue;
        capAddCandidate(pool, seenHref, seenTitle, { name: cname, price: cprice, mall: cmall, thumb: img ? img.getAttribute("src") : "", href: chref });
      }
    } catch (e1) {}
    // ② 그 모드의 '오늘의 핫딜' 제휴 배열 전체(1~5위 + 예비 후보까지)
    try {
      var drops = fem
        ? (typeof FEM_HOT_AFFILIATE !== "undefined" && Array.isArray(FEM_HOT_AFFILIATE) ? FEM_HOT_AFFILIATE : [])
        : (typeof NAVER_CONNECT_DROPS !== "undefined" && Array.isArray(NAVER_CONNECT_DROPS) ? NAVER_CONNECT_DROPS : []);
      for (var d = 0; d < drops.length; d++) {
        var dr = drops[d];
        if (!dr || !dr.title || !(Number(dr.now) > 0) || !dr.thumb || !modeOk(dr.title)) continue;
        capAddCandidate(pool, seenHref, seenTitle, { name: dr.title, price: capWon(dr.now), mall: dr.mall || "제휴 최저가", thumb: dr.thumb, href: dr.link || "" });
      }
    } catch (e2) {}
    // ③ AFF_EXTRA — 검증된 제휴 상품(네이버 쇼핑커넥트 8 + 쿠팡 파트너스 25)
    try {
      var extra = (typeof AFF_EXTRA !== "undefined" && Array.isArray(AFF_EXTRA)) ? AFF_EXTRA : [];
      for (var a = 0; a < extra.length; a++) {
        var ax = extra[a];
        if (!ax || !ax.t || !(Number(ax.p) > 0) || !ax.i || !modeOk(ax.t)) continue;
        capAddCandidate(pool, seenHref, seenTitle, { name: ax.t, price: capWon(ax.p), mall: ax.m || "제휴 최저가", thumb: ax.i, href: ax.l || "" });
      }
    } catch (e3) {}
    // ④ ITEMS — 시드 상품 중 제휴 링크(쿠팡 파트너스 lptag 등)가 실제로 붙은 것
    try {
      var seeds = (typeof ITEMS !== "undefined" && Array.isArray(ITEMS)) ? ITEMS : [];
      for (var s = 0; s < seeds.length; s++) {
        var it = seeds[s];
        if (!it || !it.title || !(Number(it.now) > 0) || !it.thumbUrl || !modeOk(it.title)) continue;
        // 여성 모드에서는 게임기·PC부품처럼 여성 홈에서 빼는 남성향 하드웨어를 거릅니다(닌텐도 스위치 게임 등).
        if (fem) {
          try {
            if (typeof FEM_HOME_NOISE_RE !== "undefined" && FEM_HOME_NOISE_RE.test(it.title)) continue;
            if (typeof FEM_HW_NOISE_RE !== "undefined" && FEM_HW_NOISE_RE.test(it.title)) continue;
          } catch (eF) {}
        }
        var malls = Array.isArray(it.malls) ? it.malls : [];
        var am = null;
        for (var m = 0; m < malls.length; m++) { if (malls[m] && capAffLink(malls[m].url)) { am = malls[m]; break; } }
        if (!am) continue;
        var mprice = Number(am.price) > 0 ? Number(am.price) : Number(it.now);
        capAddCandidate(pool, seenHref, seenTitle, { name: it.title, price: capWon(mprice), mall: am.name || "제휴 최저가", thumb: it.thumbUrl, href: am.url });
      }
    } catch (e4) {}
    return pool;
  }
  function capReadSeen(fem) {
    try {
      var raw = localStorage.getItem(CAP_SEEN_KEY[fem ? "f" : "m"]);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (x) { return typeof x === "string" && x; }) : [];
    } catch (e) { return []; }
  }
  function capWriteSeen(fem, arr) {
    try { localStorage.setItem(CAP_SEEN_KEY[fem ? "f" : "m"], JSON.stringify(arr.slice(-600))); } catch (e) {}
  }
  function pickHot(seed) {
    try {
      var fem = isFemaleMode();
      var pool = capHotPool(fem);
      if (!pool.length) return null;
      var poolKeys = {};
      for (var i = 0; i < pool.length; i++) poolKeys[pool[i].k] = 1;
      // 이미 나온 상품 키(지금 풀에 남아 있는 것만 유지 — 핫딜이 교체돼도 순환이 막히지 않게).
      var seen = capReadSeen(fem).filter(function (k) { return poolKeys[k]; });
      var inSeen = {};
      for (var j = 0; j < seen.length; j++) inSeen[seen[j]] = 1;
      var left = pool.filter(function (x) { return !inSeen[x.k]; });
      if (!left.length) {
        // 풀 전체를 한 바퀴 다 돌았으면 리셋 — 직전에 나온 상품만 피하고 다시 시작합니다.
        var lastKey = seen.length ? seen[seen.length - 1] : "";
        left = pool.filter(function (x) { return x.k !== lastKey; });
        if (!left.length) left = pool;
        seen = lastKey ? [lastKey] : [];
      }
      var pick = left[Math.floor(Math.random() * left.length)];
      if (!pick) return null;
      seen.push(pick.k);
      capWriteSeen(fem, seen);
      return { name: pick.name, price: pick.price, mall: pick.mall, thumb: pick.thumb, href: pick.href };
    } catch (e) { return null; }
  }
  function paintHot(hot) {
    if (hot && hot.name) {
      hotA.href = hot.href || "#"; hotA.classList.remove("kct-hot-empty");
      hotImg.src = hot.thumb || ""; hotImg.style.visibility = hot.thumb ? "visible" : "hidden";
      hotName.textContent = hot.name;
      hotMall.textContent = (hot.mall || "제휴 최저가") + " · 최저가 보기";
      hotPrice.textContent = hot.price || "";
    } else {
      hotA.removeAttribute("href"); hotA.classList.add("kct-hot-empty");
      hotImg.style.visibility = "hidden";
      hotName.textContent = "오늘의 핫템을 불러오는 중이에요";
      hotMall.textContent = "잠시 뒤 다시 뽑아 주세요";
      hotPrice.textContent = "";
    }
  }
  // 모드가 바뀌면 오늘의 캡슐 '오늘의 핫템'도 그 자리에서 새 모드 상품으로 교체합니다.
  function refreshHotForMode() {
    if (!lastData || !lastData.hot || !lastData.hot.name) return false;
    if (hotMatchesMode(lastData.hot)) return false;
    var reHot = pickHot(Date.now() + Math.floor(Math.random() * 997));
    lastData.hot = reHot;
    try { var s = todayData(); if (s) { s.hot = reHot; localStorage.setItem(KEY, JSON.stringify(s)); } } catch (e) {}
    paintHot(reHot);
    return true;
  }
  window.kdCapsuleModeChange = function () { try { refreshHotForMode(); } catch (e) {} };

  function renderTicket(data, skipAnim) {
    if (!data) return;
    lastData = data;
    tipEl.textContent = data.tip || FORTUNES[0].t;
    if (colDot) colDot.style.background = data.h || FORTUNES[0].h;
    if (colName) colName.textContent = data.c || FORTUNES[0].c;
    if (miniEl) { miniEl.innerHTML = PARTS[data.ico == null ? 0 : data.ico % PARTS.length]; miniEl.style.color = data.h || "#A9E5D0"; }
    var st = data.store;
    if (st) {
      storeN.textContent = st.name;
      var zoneShort = String(st.zone || "").indexOf("성수") === 0 ? "성수" : "홍대";
      var chips = [];
      chips.push('<span class="kct-chip">' + escHtml(zoneShort) + '</span>');
      if (st.hours) chips.push('<span class="kct-chip">' + escHtml(shortHours(st.hours)) + '</span>');
      if (st.cat && CAT_LABEL[st.cat]) chips.push('<span class="kct-chip">' + escHtml(CAT_LABEL[st.cat]) + '</span>');
      chipsEl.innerHTML = chips.join("");
      addrEl.textContent = st.addr || "";
      storeA.href = "/spot/" + (zoneShort === "성수" ? "seongsu" : "hongdae") + "/";
    }
    paintHot(data.hot);
    if (dateEl) { var d = new Date(); dateEl.textContent = d.getFullYear() + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + ("0" + d.getDate()).slice(-2); }

    btn.disabled = true;
    if (skipAnim) { btn.textContent = "오늘의 캡슐 열림 ✓"; res.classList.add("show"); stage.classList.remove("spinning", "releasing", "opened"); return; }
    btn.textContent = "캡슐 뽑는 중…";
    res.classList.remove("show");
    stage.classList.remove("spinning", "releasing", "opened"); void stage.offsetWidth;
    stage.classList.add("spinning"); try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
    setTimeout(function () { stage.classList.remove("spinning"); stage.classList.add("releasing"); try { navigator.vibrate && navigator.vibrate(10); } catch (e) {} }, T_SPIN);
    setTimeout(function () { stage.classList.add("opened"); try { navigator.vibrate && navigator.vibrate([12, 30, 16]); } catch (e) {} }, T_OPEN);
    setTimeout(function () {
      btn.textContent = "오늘의 캡슐 열림 ✓";
      res.classList.add("show"); stage.classList.remove("releasing", "opened");
      try { res.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (eSc) {}
    }, T_CARD);
  }

  function spin() {
    if (busy) return;
    busy = true; btn.disabled = true; btn.textContent = "캡슐 뽑는 중…";
    fetch("/data/stores.json", { cache: "default" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var stores = (d && d.stores) || [];
      var seed = Date.now() + Math.floor(Math.random() * 997);
      var f = FORTUNES[seed % FORTUNES.length];
      var store = pickStore(stores, seed);
      var hot = pickHot(seed);
      var data = {
        tip: f.t, c: f.c, h: f.h, ico: f.ico,
        store: store ? { name: store.name, hours: store.hours || "", addr: store.addr || "", zone: store.zone || "", cat: store.cat || "" } : null,
        hot: hot
      };
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
      renderTicket(data, false); busy = false;
    }).catch(function () {
      var f = FORTUNES[0];
      var data = { tip: f.t, c: f.c, h: f.h, ico: f.ico, store: null, hot: pickHot(Date.now()) };
      renderTicket(data, false); busy = false;
    });
  }

  var saved = todayData();
  // 저장된 핫템이 지금 모드와 안 맞으면(여성↔남성 어느 쪽이든) 그 자리에서 다시 뽑습니다.
  if (saved && saved.hot && saved.hot.name && !hotMatchesMode(saved.hot)) {
    var reHot = pickHot(Date.now() + Math.floor(Math.random() * 997));
    saved.hot = reHot;
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e2) {}
  }
  if (saved) { renderTicket(saved, true); }
  btn.addEventListener("click", spin);
  if (stage) stage.addEventListener("pointerdown", function (ev) { var t = ev.target; if (t && t.closest && t.closest("#capDial") && !busy && !saved) spin(); });
  if (again) again.addEventListener("click", function () {
    if (busy) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    saved = null; res.classList.remove("show");
    btn.disabled = false; btn.textContent = "캡슐 돌리기";
    stage.classList.remove("spinning", "releasing", "opened");
    spin();
  });
  window.openCapsuleSheet = function () {
    var m = document.getElementById("capSheet");
    if (!m) return;
    try { refreshHotForMode(); } catch (eRH) {}
    m.classList.add("open");
    try { if (window.kdTrack) window.kdTrack("capsule_open", {}); } catch (eO) {}
  };
  window.closeCapsuleSheet = function () {
    var m = document.getElementById("capSheet");
    if (m) m.classList.remove("open");
  };
  document.addEventListener("keydown", function (evK) { if (evK.key === "Escape") { try { window.closeCapsuleSheet(); } catch (eK) {} } });
  if (shareBtn) shareBtn.addEventListener("click", function () {
    var d = lastData || {};
    var t = "오늘의 덕질 운세: " + (d.tip || "") + (d.store ? " · 오늘 가면 좋은 성지: " + d.store.name : "") + " · kidultdrop.com";
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast("결과 문구를 복사했어요"); }, function () { toast(t); });
      else toast(t);
    } catch (e) { toast(t); }
    try { if (window.kdTrack) window.kdTrack("capsule_share_copy", {}); } catch (e2) {}
  });
})();

