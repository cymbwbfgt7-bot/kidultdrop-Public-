
/* ── 오프라인 키덜트 성지 지도 (Beta) ─────────────────────────────────
   URL에 ?beta=map 이 붙었을 때만 카테고리에 '오프라인 성지' 탭이 생기고 지도가 열립니다.
   일반 방문자(https://kidultdrop.pages.dev/)에게는 탭·버튼·지도가 전혀 보이지 않습니다. */
(function () {
  "use strict";

  // 지역은 큰 권역(area) → 세부 권역(zone) 2단. 매장이 500곳으로 늘어나도 이 구조 그대로 씁니다.
  var REGIONS = ["전체", "서울", "경기", "인천", "부산", "대구", "대전", "광주", "울산", "세종", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"];
  var CATS = [
    ["all", "전체"],
    ["gacha", "가챠"],
    ["figure", "피규어"],
    ["kuji", "쿠지"],
    ["lego", "레고"],
    ["game", "게임"],
    ["tech", "전자기기"],
    ["card", "카드"]
  ];
  var CAT_LABEL = { lego: "레고", figure: "피규어·건프라", game: "게임", card: "카드", gacha: "가챠", kuji: "쿠지", tech: "전자기기" };
  var CAT_COLOR = { lego: "#e0201b", figure: "#f2711c", game: "#3b6ef5", card: "#12a15f", gacha: "#8b5cf6", kuji: "#e0568a", tech: "#0ea5e9" };
  // 카테고리 값이 없는 매장도 이름·설명에 단서가 있으면 쿠지·전자기기로 찾아 줍니다.
  var KUJI_RE = /쿠지|복권|이치방쿠지/;
  var TECH_RE = /전자|키보드|타건|컴퓨터|게이밍기어|일렉트로|용산|테크노마트/;
  // 매장 '이름'에 전자상가 신호가 있을 때만 전자기기로 분류합니다(소개글의 '일렉트로마트 옆' 같은 문구 제외).
  var TECH_NAME_RE = /전자랜드|전자상가|전자\s*백화점|용산\s*전자|테크노마트|키보드|컴퓨터|하이마트|일렉트로마트|전자파워센터/;
  var CASINO_SUPPLY_RE = /카지노|홀덤|포커\s*테이블|포커\s*용품|마작|화투|바둑|체스/;
  var DATA_URL = "data/stores.json";
  var LIST_PAGE = 28;     // 목록은 한 번에 28곳만 그리고, 스크롤하면 이어서 붙입니다(전체 매장 핀 DOM 절감)
  var CLUSTER_PX = 58;    // 줌 15 미만에서는 화면 격자 58px 단위로 묶어 숫자 배지
  var STORES = [];        // data/stores.json 에서 불러온 실제 매장 목록
  var STORES_READY = false;
  // 2026-12-10: 매장 수 카운트는 data/stores.json 을 실제로 읽었을 때만 갱신합니다.
  //   (예전 70곳짜리 내장 폴백이 화면에 '70곳'으로 뜨던 문제 — IMG_5323)
  var STORES_FROM_JSON = false;

  // 위치·영업시간은 공식 매장 안내·지도 정보를 기준으로 정리했습니다. 바뀌었을 수 있으니 방문 전 확인을 권장합니다.

  // 2026-12-10: 예전 70곳 내장 폴백 배열은 삭제했습니다. 매장 목록은 항상 data/stores.json 에서만 읽습니다(현재 건수는 파일의 count 값을 따름).

  // data/stores.json 을 먼저 읽고, 실패하면 위 fallback 으로 그립니다.
  // (매장이 500곳으로 늘어나도 이 파일만 교체하면 되도록 데이터를 페이지 밖으로 뺐습니다.)
  // 한 매장이 여러 장르를 같이 팔면 data/stores.json 의 cats 배열(예: ["figure","kuji"])을 그대로 읽습니다.
  // cats 가 없는 예전 데이터는 대표 분류(cat) 하나만 쓰는 것과 같습니다.
  var STORE_CATS = { lego: 1, figure: 1, game: 1, card: 1, gacha: 1, kuji: 1, tech: 1 };
  function storeCatList(s) {
    var out = [], raw = (s && s.cats) || [], i;
    if (raw && raw.length) {
      for (i = 0; i < raw.length; i++) {
        var c = String(raw[i] || "");
        if (STORE_CATS[c] && out.indexOf(c) < 0) out.push(c);
      }
    }
    var main = String((s && s.cat) || "");
    if (!out.length) out.push(main);
    else if (main && out.indexOf(main) < 0) out.unshift(main);
    return out;
  }
  function normStore(s) {
    var o = {
      id: String((s && s.id) || ""),
      name: String((s && s.name) || ""),
      cat: String((s && s.cat) || "figure"),
      cats: null,
      genre: String((s && s.genre) || ""),
      area: String((s && s.area) || "기타"),
      zone: String((s && s.zone) || ""),
      lat: Number(s && s.lat), lng: Number(s && s.lng),
      place: (s && s.place) || "", addr: (s && s.addr) || "",
      hours: (s && s.hours) || "방문 전 확인", tel: (s && s.tel) || "",
      desc: (s && s.desc) || "", note: (s && s.note) || ""
    };
    if (!o.zone) o.zone = o.area;
    o.cats = storeCatList(s);
    return o;
  }

  // 같은 건물(몰)에 여러 매장이 있으면 핀이 완전히 겹치므로, 15m 안에서 살짝 흩어 놓습니다.
  function spreadPins(list) {
    var seen = {}, order = [];
    list.forEach(function (s) {
      var k = s.lat.toFixed(5) + "," + s.lng.toFixed(5);
      if (!seen[k]) { seen[k] = []; order.push(k); }
      seen[k].push(s);
    });
    order.forEach(function (k) {
      var g = seen[k];
      if (g.length < 2) return;
      var r = 0.00016;
      g.forEach(function (s, i) {
        var a = (Math.PI * 2 * i) / g.length - Math.PI / 2;
        s.lat = +(s.lat + Math.sin(a) * r).toFixed(6);
        s.lng = +(s.lng + Math.cos(a) * r * 1.25).toFixed(6);
      });
    });
  }

  // 홈에 머무는 유휴 시간에 매장 데이터(618KB)를 미리 받아 둡니다.
  // 지도 탭을 누르면 네트워크 대기 없이 바로 그려지고, 첫 진입 체감이 0ms대가 됩니다.
  var storesPrefetch = null;
  function prefetchStores() {
    if (STORES_READY || storesPrefetch) return;
    var run = function () {
      if (STORES_READY || storesPrefetch) return;
      try {
        storesPrefetch = fetch(DATA_URL, { cache: "default", priority: "low" })
          .then(function (r) { return r.ok ? r.json() : null; })
          .catch(function () { return null; });
      } catch (e) { storesPrefetch = null; }
    };
    try {
      if (window.requestIdleCallback) { window.requestIdleCallback(run, { timeout: 1600 }); return; }
    } catch (e2) {}
    setTimeout(run, 1200);
  }
  window.kdPrefetchStores = prefetchStores;

  // 지도 엔진(MapLibre ~1MB)도 홈 유휴 시간에 미리 받아 둡니다.
  // 지도 탭을 누르면 스크립트 다운로드·파싱 대기가 없어 첫 화면이 바로 뜹니다.
  function prefetchMapEngine() {
    var run = function () {
      try { ensureMapLibre(function () {}); } catch (e) {}
    };
    try {
      if (window.requestIdleCallback) { window.requestIdleCallback(run, { timeout: 2600 }); return; }
    } catch (e2) {}
    setTimeout(run, 1800);
  }
  window.kdPrefetchMapEngine = prefetchMapEngine;

  function loadStores(cb) {
    if (STORES_READY) { cb(STORES.length > 0, false); return; }
    var done = false;
    function apply(raw) {
      var list = null;
      if (Array.isArray(raw)) list = raw;
      else if (raw && Array.isArray(raw.stores)) list = raw.stores;
      // 2026-12-10 (IMG_5326): data/stores.json 을 못 받았을 때 내장 70곳 폴백으로 지도를 그리면
      //   상단 매장 수와 지도 클러스터 숫자가 서로 다르게 뜽니다.
      //   → 실데이터를 받았을 때만 그립니다(못 받으면 빈 목록 + '불러오는 중' 안내 + 재시도).
      if (!(list && list.length)) return false;
      STORES = list.map(normStore).filter(function (s) {
        return s.name && isFinite(s.lat) && isFinite(s.lng) && s.lat !== 0;
      });
      spreadPins(STORES);
      STORES_FROM_JSON = STORES.length > 0;
      try { window.__kdStores = STORES; } catch (eFcS) {}
      return STORES_FROM_JSON;
    }
    function finish(raw, fromJson) {
      if (done) return;
      done = true;
      var ok = apply(raw);
      STORES_READY = ok;
      cb(ok, ok);
      if (!ok) retryJson();   // 못 받았으면 실제 데이터를 한 번 더 시도
    }
    function fetchJson() {
      try {
        return fetch(DATA_URL, { cache: "no-cache" })
          .then(function (r) { return r.ok ? r.json() : null; });
      } catch (e) { return Promise.resolve(null); }
    }
    // 프리페치가 이미 돌고 있으면 그 응답을 그대로 씁니다(중복 다운로드 없음).
    var p = storesPrefetch ? storesPrefetch.then(function (j) { return j || fetchJson(); }) : fetchJson();
    try {
      p.then(function (j) { finish(j, true); }).catch(function () { finish(null, false); });
    } catch (e) { finish(null, false); }
    // 2026-12-10: 느린 회선·구글 크롤러 렌더에서도 70곳 폴백이 먼저 뜨지 않게 대기 시간을 늘렸습니다(4.5초 → 9초).
    setTimeout(function () { finish(null, false); }, 9000);
    // 폴백으로 먼저 그린 뒤에도 실제 매장 데이터가 늦게 도착하면 화면을 다시 그립니다.
    var retried = 0;
    function retryJson() {
      if (retried >= 3 || STORES_FROM_JSON) return;
      retried = (retried || 0) + 1;
      setTimeout(function () {
        fetchJson().then(function (j) {
          if (!j || STORES_FROM_JSON) return;
          if (!apply(j)) { retryJson(); return; }
          STORES_READY = true;
          // 마커·클러스터·목록·카운트를 모두 새 매장 목록으로 다시 그립니다.
          try { renderFilters(); } catch (eR1) {}
          try { renderList(); } catch (eR2) {}
          try { if (window.__kdMapMode) { ensureMapLibre(function (okMap) { if (!okMap) return; try { if (!state.map) buildMap(); applyFilters(true); } catch (eR4) {} }); } } catch (eR3) {}
        }).catch(function () { retryJson(); });
      }, 2500);
    }
  }

  var state = { region: "전체", zone: "전체", cat: "all", query: "", map: null, markers: {}, clusters: [], ready: false, selected: "", listShown: LIST_PAGE };
  // ══ 테마별 성지 동선 — 가챠·애니 굿즈·건프라 코스 · 번호 핀 · 1초 공유 (2026-12-10 beta) ══
  // 굿즈루트(goods-route)·가챠플래닛 '가챠활 루트'의 쓰임을 우리 지도에 맞게 옮겼습니다:
  //   테마(전체/가챠/애니·피규어·굿즈/레고·건프라) → 지역 코스 → 지도에 ①→⑧ 번호 핀 + 걷는 순서 라인
  //   → 총 매장 수·거리·도보 시간 → 링크 1초 공유. 매장 상세에서 '동선에 담기'로 내 코스도 만듭니다.
  var ROUTE_SRC = "kd_route_line_src", ROUTE_PIN_SRC = "kd_route_pin_src";
  var ROUTE_MAX_PIN = 20;
  var ROUTE = { id: "", theme: "all", label: "", custom: false, on: false, stops: [] };
  var ROUTE_DEEP_DONE = false;
  var ROUTE_DIM = null;
  var ROUTE_COUNT = {};
  var ROUTE_ZONE = null;
  // 테마: 같은 동네라도 '가챠만' / '애니·피규어·굿즈' / '레고·건프라'로 매장을 다르게 추립니다.
  var ROUTE_THEMES = [
    { id: "all", label: "전체", tag: "전체", desc: "가챠·피규어·레고 한 바퀴" },
    { id: "gacha", label: "가챠", tag: "가챠", desc: "가챠·쿠지 전문 매장만" },
    { id: "anime", label: "애니·피규어·굿즈", tag: "애니·굿즈", desc: "애니 굿즈·피규어 매장만" },
    { id: "build", label: "레고·건프라", tag: "건프라·레고", desc: "건프라·프라모델·레고 매장만" },
    { id: "card", label: "카드(TCG)", tag: "카드", desc: "트레이딩 카드·TCG 전문 매장만" },
    { id: "kuji", label: "이치방쿠지", tag: "이치방쿠지", desc: "이치방쿠지·제일복권 취급 매장만" },
    { id: "character", label: "소품샵·산리오", tag: "소품샵", desc: "캐릭터 소품샵·산리오·카카오프렌즈" }
  ];
  // zones: data/stores.json 의 실제 세부 권역 이름 · max: 한 코스에 담을 매장 수(동네 밀집도에 따라 7~12곳)
  // grp/part: 매장이 많은 성지(홍대·수원 등)는 같은 권역을 1·2·3 코스로 나눠 걸을 수 있게 합니다.
  //   앞 코스가 뽑은 매장은 다음 코스에서 빼고 고르므로 한 동네 매장이 두 코스에 겹치지 않습니다.
  //   남은 매장이 3곳 미만이면 그 회차는 칩으로 뜨지 않습니다(기존 n<3 규칙 그대로).
  // reg: 코스 칩 줄에서 지역을 구분하는 라벨
  var ROUTE_PLACES = [
    { id: "hongdae1", label: "홍대 1", zones: ["홍대·연남·합정"], max: 12, grp: "hongdae", part: 0, reg: "서울" },
    { id: "hongdae2", label: "홍대 2", zones: ["홍대·연남·합정"], max: 10, grp: "hongdae", part: 1, reg: "서울" },
    { id: "hongdae3", label: "홍대 3", zones: ["홍대·연남·합정"], max: 8, grp: "hongdae", part: 2, reg: "서울" },
    { id: "gangnam1", label: "강남 1", zones: ["강남·역삼"], max: 5, grp: "gangnam", part: 0, reg: "서울" },
    { id: "gangnam2", label: "강남 2", zones: ["강남·역삼"], max: 5, grp: "gangnam", part: 1, reg: "서울" },
    { id: "kukje1", label: "국전 1", zones: ["서초·국전"], max: 10, grp: "kukje", part: 0, reg: "서울" },
    { id: "kukje2", label: "국전 2", zones: ["서초·국전"], max: 7, grp: "kukje", part: 1, reg: "서울" },
    { id: "yongsan1", label: "용산 1", zones: ["용산"], max: 10, grp: "yongsan", part: 0, reg: "서울" },
    { id: "yongsan2", label: "용산 2", zones: ["용산"], max: 7, grp: "yongsan", part: 1, reg: "서울" },
    { id: "sindorim1", label: "신도림 1", zones: ["구로·신도림"], max: 7, grp: "sindorim", part: 0, reg: "서울" },
    { id: "sindorim2", label: "신도림 2", zones: ["구로·신도림"], max: 5, grp: "sindorim", part: 1, reg: "서울" },
    { id: "seongsu1", label: "성수 1", zones: ["성수·왕십리"], max: 6, grp: "seongsu", part: 0, reg: "서울" },
    { id: "seongsu2", label: "성수 2", zones: ["성수·왕십리"], max: 6, grp: "seongsu", part: 1, reg: "서울" },
    { id: "jamsil1", label: "잠실 1", zones: ["잠실·송파"], max: 9, grp: "jamsil", part: 0, reg: "서울" },
    { id: "jamsil2", label: "잠실 2", zones: ["잠실·송파"], max: 7, grp: "jamsil", part: 1, reg: "서울" },
    { id: "myeongdong1", label: "명동·을지로 1", zones: ["명동·을지로"], max: 7, grp: "myeongdong", part: 0, reg: "서울" },
    { id: "myeongdong2", label: "명동·을지로 2", zones: ["명동·을지로"], max: 7, grp: "myeongdong", part: 1, reg: "서울" },
    { id: "jongno", label: "종로·대학로", zones: ["종로·광화문"], max: 8, reg: "서울" },
    { id: "kondae", label: "건대", zones: ["건대·광진"], max: 4, reg: "서울" },
    { id: "sinchon", label: "신촌·서대문", zones: ["신촌·서대문"], max: 6, reg: "서울" },
    { id: "nowon", label: "노원", zones: ["노원"], max: 5, reg: "서울" },
    { id: "gwanak", label: "관악·신림", zones: ["관악·신림"], max: 5, reg: "서울" },
    { id: "eunpyeong", label: "은평", zones: ["은평"], max: 6, reg: "서울" },
    { id: "ddm", label: "동대문·청량리", zones: ["동대문·청량리"], max: 4, reg: "서울" },
    { id: "yeongdeungpo", label: "영등포·여의도", zones: ["영등포·여의도", "목동·양천"], max: 7, reg: "서울" },
    { id: "suwon1", label: "수원 1", zones: ["수원"], max: 11, grp: "suwon", part: 0, reg: "경기·인천" },
    { id: "suwon2", label: "수원 2", zones: ["수원"], max: 8, grp: "suwon", part: 1, reg: "경기·인천" },
    { id: "ilsan1", label: "일산·고양 1", zones: ["고양·일산", "고양"], max: 9, grp: "ilsan", part: 0, reg: "경기·인천" },
    { id: "ilsan2", label: "일산·고양 2", zones: ["고양·일산", "고양"], max: 7, grp: "ilsan", part: 1, reg: "경기·인천" },
    { id: "seongnam", label: "판교·분당", zones: ["성남"], max: 6, reg: "경기·인천" },
    { id: "bucheon", label: "부천", zones: ["부천"], max: 7, reg: "경기·인천" },
    { id: "guwol", label: "인천 구월·송도", zones: ["구월·남동", "송도·연수"], max: 7, reg: "경기·인천" },
    { id: "bupyeong1", label: "인천 부평 1", zones: ["부평"], max: 10, grp: "bupyeong", part: 0, reg: "경기·인천" },
    { id: "bupyeong2", label: "인천 부평 2", zones: ["부평"], max: 7, grp: "bupyeong", part: 1, reg: "경기·인천" },
    { id: "hanam", label: "하남", zones: ["하남"], max: 6, reg: "경기·인천" },
    { id: "anyang", label: "안양·범계", zones: ["안양·범계", "안양"], max: 6, reg: "경기·인천" },
    { id: "pyeongtaek", label: "평택", zones: ["평택"], max: 6, reg: "경기·인천" },
    { id: "gimpo", label: "김포", zones: ["김포"], max: 6, reg: "경기·인천" },
    { id: "namyangju", label: "남양주", zones: ["남양주"], max: 6, reg: "경기·인천" },
    { id: "paju", label: "파주", zones: ["파주"], max: 6, reg: "경기·인천" },
    { id: "ansan", label: "안산", zones: ["안산"], max: 5, reg: "경기·인천" },
    { id: "yongin", label: "용인", zones: ["용인"], max: 5, reg: "경기·인천" },
    { id: "uijeongbu", label: "의정부", zones: ["의정부"], max: 5, reg: "경기·인천" },
    { id: "cheongna", label: "인천 청라·검단", zones: ["청라·검단"], max: 6, reg: "경기·인천" },
    { id: "seomyeon1", label: "부산 서면 1", zones: ["서면·부전"], max: 12, grp: "seomyeon", part: 0, reg: "부산·경남" },
    { id: "seomyeon2", label: "부산 서면 2", zones: ["서면·부전"], max: 8, grp: "seomyeon", part: 1, reg: "부산·경남" },
    { id: "haeundae", label: "부산 해운대", zones: ["해운대·센텀"], max: 7, reg: "부산·경남" },
    { id: "nampo", label: "부산 남포동", zones: ["남포·광복"], max: 5, reg: "부산·경남" },
    { id: "dongnae", label: "부산 동래", zones: ["동래·온천장"], max: 6, reg: "부산·경남" },
    { id: "ulsan", label: "울산", zones: ["성남동·중구", "삼산·남구"], max: 6, reg: "부산·경남" },
    { id: "changwon", label: "창원", zones: ["창원"], max: 6, reg: "부산·경남" },
    { id: "gimhae", label: "김해", zones: ["김해"], max: 6, reg: "부산·경남" },
    { id: "daegu1", label: "대구 동성로 1", zones: ["동성로·중구"], max: 11, grp: "daegu", part: 0, reg: "대구·경북" },
    { id: "daegu2", label: "대구 동성로 2", zones: ["동성로·중구"], max: 7, grp: "daegu", part: 1, reg: "대구·경북" },
    { id: "gumi", label: "구미", zones: ["구미"], max: 5, reg: "대구·경북" },
    { id: "gyeongju", label: "경주", zones: ["경주"], max: 5, reg: "대구·경북" },
    { id: "daejeon1", label: "대전 은행동 1", zones: ["은행동·중구", "대전 동구"], max: 7, grp: "daejeon", part: 0, reg: "대전·충청" },
    { id: "daejeon2", label: "대전 은행동 2", zones: ["은행동·중구", "대전 동구"], max: 5, grp: "daejeon", part: 1, reg: "대전·충청" },
    { id: "cheonan1", label: "천안 1", zones: ["천안"], max: 5, grp: "cheonan", part: 0, reg: "대전·충청" },
    { id: "cheonan2", label: "천안 2", zones: ["천안"], max: 5, grp: "cheonan", part: 1, reg: "대전·충청" },
    { id: "cheongju1", label: "청주 1", zones: ["청주"], max: 6, grp: "cheongju", part: 0, reg: "대전·충청" },
    { id: "cheongju2", label: "청주 2", zones: ["청주"], max: 6, grp: "cheongju", part: 1, reg: "대전·충청" },
    { id: "gwangju", label: "광주 충장로", zones: ["충장로·동구"], max: 5, reg: "광주·전라" },
    { id: "jeonju", label: "전주", zones: ["전주"], max: 6, reg: "광주·전라" },
    { id: "suncheon", label: "순천", zones: ["순천"], max: 6, reg: "광주·전라" },
    { id: "wonju", label: "원주", zones: ["원주"], max: 5, reg: "강원·제주" },
    { id: "chuncheon", label: "춘천", zones: ["춘천"], max: 5, reg: "강원·제주" },
    { id: "jeju", label: "제주", zones: ["제주"], max: 5, reg: "강원·제주" }
  ];
  // 옛 공유 링크(?route=hongdae · gacha:seomyeon)는 그 동네 1번 코스로 이어 줍니다.
  var ROUTE_PLACE_ALIAS = {
    hongdae: "hongdae1", gangnam: "gangnam1", kukje: "kukje1", yongsan: "yongsan1", sindorim: "sindorim1",
    seongsu: "seongsu1", jamsil: "jamsil1", myeongdong: "myeongdong1", suwon: "suwon1", ilsan: "ilsan1",
    bupyeong: "bupyeong1", seomyeon: "seomyeon1", daegu: "daegu1", daejeon: "daejeon1", cheonan: "cheonan1",
    cheongju: "cheongju1"
  };
  // 동선에 넣지 않는 곳: 인형뽑기방·오락실·문구점처럼 '성지 투어'와 결이 다른 매장
  var ROUTE_SKIP_RE = /인형\s*뽑기|무인\s*뽑기|오락실|야구사격|아트박스|다이소/;
  var ROUTE_BUILD_RE = /건담|건프라|프라모델|레고/;

  function rtoast(m) { try { if (typeof showToast === "function") showToast(m); } catch (e) {} }
  function rtrack(kind, data) { try { if (window.kdTrack) window.kdTrack("map_click", Object.assign({ kind: kind, mode: window.kdModeName ? window.kdModeName() : "male" }, data || {})); } catch (e) {} }
  function storeById(id) {
    for (var i = 0; i < STORES.length; i++) if (STORES[i].id === id) return STORES[i];
    return null;
  }
  function routeHas(id) {
    for (var i = 0; i < ROUTE.stops.length; i++) if (ROUTE.stops[i].id === id) return true;
    return false;
  }
  function routeThemeFind(id) {
    for (var i = 0; i < ROUTE_THEMES.length; i++) if (ROUTE_THEMES[i].id === id) return ROUTE_THEMES[i];
    return null;
  }
  function routePlaceFind(id) {
    var want = String(id || "");
    for (var i = 0; i < ROUTE_PLACES.length; i++) if (ROUTE_PLACES[i].id === want) return ROUTE_PLACES[i];
    // 옛 링크의 동네 이름(hongdae·suwon…)은 그 동네 1번 코스로
    var alias = ROUTE_PLACE_ALIAS[want];
    if (alias) for (var j = 0; j < ROUTE_PLACES.length; j++) if (ROUTE_PLACES[j].id === alias) return ROUTE_PLACES[j];
    return null;
  }
  function rdist(a, b) {
    var R = 6371000, la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180;
    var dla = (b.lat - a.lat) * Math.PI / 180, dlo = (b.lng - a.lng) * Math.PI / 180;
    var h = Math.sin(dla / 2) * Math.sin(dla / 2) + Math.cos(la1) * Math.cos(la2) * Math.sin(dlo / 2) * Math.sin(dlo / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function rcentroid(list) {
    var la = 0, ln = 0;
    list.forEach(function (s) { la += s.lat; ln += s.lng; });
    return { lat: la / list.length, lng: ln / list.length };
  }
  // 가까운 곳부터 이어 걷는 순서(nearest neighbor). fixedFirst 면 지금 첫 매장에서 출발합니다.
  function orderNN(list, fixedFirst) {
    var rest = list.slice(), out = [];
    if (!rest.length) return out;
    if (fixedFirst) out.push(rest.shift());
    else {
      var c = rcentroid(rest), bi = 0, bd = Infinity;
      for (var i = 0; i < rest.length; i++) { var d0 = rdist(c, rest[i]); if (d0 < bd) { bd = d0; bi = i; } }
      out.push(rest.splice(bi, 1)[0]);
    }
    while (rest.length) {
      var last = out[out.length - 1], bi2 = 0, bd2 = Infinity;
      for (var j = 0; j < rest.length; j++) { var d = rdist(last, rest[j]); if (d < bd2) { bd2 = d; bi2 = j; } }
      out.push(rest.splice(bi2, 1)[0]);
    }
    return out;
  }
  // 실제 도보는 직선보다 25~30% 길어서 1.28 을 곱하고, 4.7km/h(78m/분)로 시간을 냅니다.
  function routeMetrics(stops) {
    var m = 0;
    for (var i = 1; i < stops.length; i++) m += rdist(stops[i - 1], stops[i]);
    m = m * 1.28;
    var km = m >= 1000 ? (m / 1000).toFixed(1) : (Math.round(m / 100) / 10).toFixed(1);
    return { m: m, km: km, min: Math.max(1, Math.round(m / 78)) };
  }
  function routeCommonZone(stops) {
    var z = "";
    for (var i = 0; i < stops.length; i++) {
      var v = String(stops[i].zone || stops[i].area || "");
      if (!v) continue;
      if (!z) z = v;
      else if (z !== v) return "";
    }
    // '홍대·연남·합정'처럼 긴 권역명은 앞 두 동네까지만 — 공유 제목이 길어지지 않게
    return z ? z.split("·").slice(0, 2).join("·") : "";
  }
  function routeMetricText(stops) {
    var m = routeMetrics(stops);
    // 아이파크몰·테크노마트처럼 한 건물 안에 다 모여 있으면 거리·도보 대신 건물 안이라고 씁니다.
    if (stops.length >= 3 && (m.m < 160 || (stops.length >= 4 && m.m < 450))) return { m: m, text: "한 건물·골목 안", share: "한 건물·골목 안" };
    var t = m.km + "km · 도보 약 " + m.min + "분";
    return { m: m, text: t, share: t };
  }
  // ── 테마별 매장 고르기 ──────────────────────────────────────────────
  function routeIsBuild(s) {
    if (String((s && s.cat) || "") === "lego") return true;
    return ROUTE_BUILD_RE.test(String((s && s.name) || ""));
  }
  // 소품샵 테마 — 캐릭터 굿즈를 파는 매장(산리오·카카오프렌즈·팝마트·도토리숲 등 공식샵 포함)
  var ROUTE_SOPSANG_RE = /산리오|카카오프렌즈|팝마트|도토리숲|시나모롤|소품샵|굿즈샵/;
  function routeThemeMatch(s, themeId) {
    var cats = storeCatList(s), main = String((s && s.cat) || ""), i;
    if (themeId === "build") return routeIsBuild(s);
    if (themeId === "gacha") return main === "gacha" || main === "kuji";
    if (themeId === "anime") return !routeIsBuild(s) && (cats.indexOf("figure") >= 0 || cats.indexOf("kuji") >= 0);
    if (themeId === "card") return cats.indexOf("card") >= 0;
    if (themeId === "kuji") return cats.indexOf("kuji") >= 0;
    if (themeId === "character") return String((s && s.genre) || "") === "character" || ROUTE_SOPSANG_RE.test(String((s && s.name) || ""));
    // 전체 — 가챠·쿠지·피규어·레고를 한 바퀴
    for (i = 0; i < cats.length; i++) if (cats[i] === "figure" || cats[i] === "gacha" || cats[i] === "kuji" || cats[i] === "lego") return true;
    return false;
  }
  // 같은 매장이 두 번 들어간 데이터(예: '건담베이스 센텀시티'/'센텀시티점')는 이름으로 한 번만 씁니다.
  function routeNameKey(s) {
    return String((s && s.name) || "").replace(/[\s()（）\[\]·.,'"\-]/g, "").replace(/(지점|호점|점)$/, "");
  }
  function routeZonePool() {
    if (ROUTE_ZONE && ROUTE_ZONE.__n === STORES.length) return ROUTE_ZONE;
    var m = { __n: STORES.length };
    for (var i = 0; i < STORES.length; i++) {
      var s = STORES[i], z = String(s.zone || s.area || "");
      if (!m[z]) m[z] = [];
      m[z].push(s);
    }
    ROUTE_ZONE = m;
    return m;
  }
  function routeCandidates(def) {
    if (!def) return [];
    // 같은 권역을 1·2·3 코스로 나눈 성지 — 앞 코스가 뽑은 매장을 빼고 골라 겹침 0건
    if (def.grp) {
      var g = routeGroupPicks(def.theme, def.grp);
      return g[def.part] ? g[def.part].slice() : [];
    }
    return routeCandidatesCore(def, null);
  }
  // 한 권역을 여러 코스로 나눌 때는 part 순서대로 "앞 코스에 든 매장 제외"를 반복합니다.
  // (테마·권역 단위로 한 번만 계산해 칩을 그릴 때마다 다시 세지 않습니다.)
  var ROUTE_GRP = {};
  function routeGroupPicks(themeId, grp) {
    var key = themeId + "|" + grp;
    var hit = ROUTE_GRP[key];
    if (hit && hit.__n === STORES.length) return hit.picks;
    var members = [];
    for (var i = 0; i < ROUTE_PLACES.length; i++) if (ROUTE_PLACES[i].grp === grp) members.push(ROUTE_PLACES[i]);
    members.sort(function (a, b) { return (a.part || 0) - (b.part || 0); });
    var picks = [], used = {};
    for (var m = 0; m < members.length; m++) {
      var pl = members[m];
      var def = { id: themeId + ":" + pl.id, theme: themeId, place: pl.id, label: pl.label, zones: pl.zones, r: pl.r || 700, max: routeThemeMax(themeId, pl.max) };
      var list = routeCandidatesCore(def, used);
      picks.push(list);
      for (var k = 0; k < list.length; k++) used[routeNameKey(list[k]) || list[k].id] = 1;
    }
    ROUTE_GRP[key] = { __n: STORES.length, picks: picks };
    return picks;
  }
  // 걸어서 한 바퀴 돌 만한 길이까지만 남깁니다(멀리 튄 매장을 하나씩 빼고 다시 잇기).
  // 매장을 7~12곳 담으면서도 코스가 쪼그라들지 않게 3.2km(도보 42분)까지는 그대로 두고,
  // 그보다 길면 멀리 튄 매장을 덜며, 그래도 4km(도보 50분)를 넘는 코스만 숨깁니다.
  var ROUTE_WALK_LIMIT = 3200, ROUTE_WALK_HIDE = 4000;
  function routeWalkTrim(stops) {
    var out = (stops || []).slice();
    while (out.length > 3 && routeMetrics(out).m > ROUTE_WALK_LIMIT) {
      var worst = -1, worstGain = -1;
      for (var i = 0; i < out.length; i++) {
        var gain;
        if (i > 0 && i < out.length - 1) gain = rdist(out[i - 1], out[i]) + rdist(out[i], out[i + 1]) - rdist(out[i - 1], out[i + 1]);
        else if (i > 0) gain = rdist(out[i - 1], out[i]);
        else gain = rdist(out[i], out[i + 1]);
        if (gain > worstGain) { worstGain = gain; worst = i; }
      }
      if (worst < 0) break;
      out.splice(worst, 1);
      out = orderNN(out);
    }
    if (out.length && routeMetrics(out).m > ROUTE_WALK_HIDE) return [];
    return out;
  }
  function routeCandidatesCore(def, exclude) {
    if (!def) return [];
    var zones = routeZonePool(), pool = [], seen = {}, zi, si;
    for (zi = 0; zi < def.zones.length; zi++) {
      var arr = zones[def.zones[zi]] || [];
      for (si = 0; si < arr.length; si++) {
        var s = arr[si];
        if (!isFinite(s.lat) || !isFinite(s.lng)) continue;
        if (!routeThemeMatch(s, def.theme)) continue;
        if (ROUTE_SKIP_RE.test(String(s.name || ""))) continue;
        var k = routeNameKey(s);
        if (k && seen[k]) continue;
        if (k && exclude && exclude[k]) continue;
        seen[k] = 1;
        pool.push(s);
      }
    }
    if (!pool.length) return [];
    // "일산·고양"·"제주"·"청주"처럼 한 구역이 시 전체인 곳은 매장이 10km 넘게 흩어져 있습니다.
    // 걸을 수 있는 코스로 만들기 위해 **매장이 가장 빽빽한 곳을 중심으로 R 안만** 쓰고,
    // 그래도 3곳이 안 되면 R을 한 단계씩 넓혀 3곳 이상을 맞춥니다(3곳 미만이면 코스를 숨김).
    var baseR = def.r || 700;
    var radii = [baseR, Math.round(baseR * 1.6), Math.round(baseR * 2.4), Math.round(baseR * 3.4)];
    var picked = [];
    for (var ri = 0; ri < radii.length; ri++) {
      var R = radii[ri];
      var center = pool[0], bestN = -1;
      for (var a = 0; a < pool.length; a++) {
        var n = 0;
        for (var b = 0; b < pool.length; b++) if (pool[a] !== pool[b] && rdist(pool[a], pool[b]) <= R) n++;
        if (n > bestN) { bestN = n; center = pool[a]; }
      }
      var near = pool.filter(function (s) { return s !== center && rdist(center, s) <= R; });
      near.unshift(center);
      if (near.length > picked.length) picked = near;
      if (near.length >= 3) break;
    }
    if (picked.length < 3) return [];
    if (picked.length > def.max) {
      var c0 = rcentroid(picked);
      var rest = picked.slice(1).sort(function (x, y) { return rdist(c0, x) - rdist(c0, y); });
      var keep = picked[0];
      picked = [keep].concat(rest.slice(0, def.max - 1));
    }
    return routeWalkTrim(orderNN(picked));
  }
  // 테마별 상한 — 코스 길이를 8곳에 묶지 않고 동네 밀집도(placeMax)를 그대로 살립니다.
  // 가챠·쿠지·피규어가 빽빽한 홍대·서면·동성로는 10~12곳, 한산한 동네는 실제 매장 수만큼만 나옵니다.
  function routeThemeMax(themeId, placeMax) {
    return Math.min(placeMax, 12);
  }
  function routeDefFor(themeId, placeId) {
    var th = routeThemeFind(themeId), pl = routePlaceFind(placeId);
    if (!th || !pl) return null;
    return { id: th.id + ":" + pl.id, theme: th.id, place: pl.id, label: pl.label, zones: pl.zones, r: pl.r || 700, max: routeThemeMax(th.id, pl.max), grp: pl.grp || "", part: pl.part || 0 };
  }
  // 테마×지역 코스 목록을 한 번만 계산해 둡니다(칩 그릴 때마다 다시 세지 않게).
  function routeBuildIndex() {
    if (ROUTE_COUNT.__n === STORES.length) return;
    ROUTE_COUNT = { __n: STORES.length, __theme: {} };
    for (var t = 0; t < ROUTE_THEMES.length; t++) {
      var T = ROUTE_THEMES[t], n = 0;
      for (var p = 0; p < ROUTE_PLACES.length; p++) {
        var c = routeCandidates(routeDefFor(T.id, ROUTE_PLACES[p].id)).length;
        ROUTE_COUNT[T.id + ":" + ROUTE_PLACES[p].id] = c;
        if (c >= 3) n++;
      }
      ROUTE_COUNT.__theme[T.id] = n;
    }
  }
  function routeCount(themeId, placeId) {
    routeBuildIndex();
    return ROUTE_COUNT[themeId + ":" + placeId] || 0;
  }
  function routeThemeCount(themeId) {
    routeBuildIndex();
    return (ROUTE_COUNT.__theme && ROUTE_COUNT.__theme[themeId]) || 0;
  }
  // ── 색 · 캔버스 핀 ─────────────────────────────────────────────────
  function routeCssVar(name, fallback) {
    var v = "";
    try { v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); } catch (e) {}
    return v || fallback;
  }
  function routeAccent() { return routeCssVar("--kdr", isDark() ? "#5b9dff" : "#2563eb"); }
  function routeInk() { return routeCssVar("--kdr-ink", isDark() ? "#0b1220" : "#ffffff"); }
  function routeHexA(hex, a) {
    var h = String(hex || "").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return "rgba(37,99,235," + a + ")";
    return "rgba(" + parseInt(h.slice(0, 2), 16) + "," + parseInt(h.slice(2, 4), 16) + "," + parseInt(h.slice(4, 6), 16) + "," + a + ")";
  }
  // 지도 위 번호 핀 — 흰 테두리 + 부드러운 그림자 + 물방울 꼬리. 1번(출발)만 살짝 크게 + 링.
  function routePinCanvas(n, color, ink) {
    var first = String(n) === "1";
    var dpr = 3;
    var w = first ? 34 : 28, h = first ? 43 : 36;
    var cx = w / 2;
    var r = first ? 10.6 : 9.2;
    var cy = first ? 13.8 : 12.2;
    var tipY = h - 1.6;
    var cv = document.createElement("canvas");
    if (!cv || !cv.getContext) return null;
    cv.width = w * dpr; cv.height = h * dpr;
    var x = cv.getContext("2d");
    if (!x) return null;
    x.scale(dpr, dpr);
    x.lineJoin = "round";

    function pinPath() {
      x.beginPath();
      x.moveTo(cx, tipY);
      x.bezierCurveTo(cx - 2.6, tipY - 7.4, cx - r, cy + 7.8, cx - r, cy);
      x.arc(cx, cy, r, Math.PI, 0, false);
      x.bezierCurveTo(cx + r, cy + 7.8, cx + 2.6, tipY - 7.4, cx, tipY);
      x.closePath();
    }

    // 출발 핀은 은은한 링을 한 겹 둘러 순서의 시작이 먼저 눈에 들어오게
    if (first) {
      x.beginPath();
      x.arc(cx, cy, r + 4.4, 0, Math.PI * 2);
      x.strokeStyle = routeHexA(color, 0.26);
      x.lineWidth = 3;
      x.stroke();
    }
    // 그림자 + 본체
    x.save();
    pinPath();
    x.shadowColor = "rgba(15, 23, 42, 0.32)";
    x.shadowBlur = 6;
    x.shadowOffsetY = 2.6;
    x.fillStyle = color;
    x.fill();
    x.restore();
    // 위쪽만 살짝 밝게 — 유리 느낌의 아주 얕은 광택
    x.save();
    pinPath();
    x.clip();
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(255, 255, 255, 0.15)";
    x.fillRect(0, 0, w, cy);
    x.restore();
    // 흰 테두리
    pinPath();
    x.lineWidth = first ? 2.5 : 2.1;
    x.strokeStyle = "rgba(255, 255, 255, 0.96)";
    x.stroke();
    // 숫자
    var label = String(n);
    x.fillStyle = ink || "#ffffff";
    x.font = "800 " + (label.length > 1 ? (first ? 11 : 10.2) : (first ? 13 : 11.6)) + "px -apple-system,'Apple SD Gothic Neo','Noto Sans KR',system-ui,sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(label, cx, cy + (first ? 0.4 : 0.2));
    return cv;
  }
  // 경로선 위 방향 표시(〉 모양 쉐브론) — 걷는 순서를 선만 보고도 알 수 있게
  function routeArrowCanvas(ink) {
    var dpr = 3, w = 14, h = 14, cv = document.createElement("canvas");
    if (!cv || !cv.getContext) return null;
    cv.width = w * dpr; cv.height = h * dpr;
    var x = cv.getContext("2d");
    if (!x) return null;
    x.scale(dpr, dpr);
    x.beginPath();
    x.moveTo(4.7, 9.7);
    x.lineTo(7, 6.3);
    x.lineTo(9.3, 9.7);
    x.strokeStyle = ink || "#ffffff";
    x.lineWidth = 2.3;
    x.lineCap = "round";
    x.lineJoin = "round";
    x.stroke();
    return cv;
  }
  function ensureRouteImages(map) {
    if (!map || map.__kdRouteImages) return;
    map.__kdRouteImages = true;
    var accent = routeAccent(), ink = routeInk();
    for (var i = 1; i <= ROUTE_MAX_PIN; i++) {
      try {
        var cv = routePinCanvas(i, accent, ink);
        if (!cv) continue;
        // 테마 전환으로 스타일을 갈아 끼우면 이전 이미지가 남아 있어 addImage 가 거부됩니다.
        try { if (map.hasImage && map.hasImage("kd-rpin-" + i)) map.removeImage("kd-rpin-" + i); } catch (eDel) {}
        map.addImage("kd-rpin-" + i, cv.getContext("2d").getImageData(0, 0, cv.width, cv.height), { pixelRatio: 3 });
      } catch (e) {}
    }
    try {
      var acv = routeArrowCanvas(ink);
      if (acv) {
        try { if (map.hasImage && map.hasImage("kd-rarrow")) map.removeImage("kd-rarrow"); } catch (eDel2) {}
        map.addImage("kd-rarrow", acv.getContext("2d").getImageData(0, 0, acv.width, acv.height), { pixelRatio: 3 });
      }
    } catch (e2) {}
  }
  // 테마가 바뀌면 지도 스타일이 갈리지 않고 색만 바뀌는 경우가 있어(다크 보정),
  // 번호 핀 이미지와 경로선 색을 직접 다시 칠합니다.
  function paintRouteTheme() {
    if (!state.map) return;
    var accent = routeAccent();
    var set = function (id, prop, val) { try { if (state.map.getLayer(id)) state.map.setPaintProperty(id, prop, val); } catch (e) {} };
    set("kd_route_casing", "line-color", isDark() ? "#0d1420" : "#ffffff");
    set("kd_route_casing", "line-opacity", isDark() ? 0.82 : 0.96);
    set("kd_route_line", "line-color", accent);
    set("kd_route_label", "text-color", isDark() ? "#f2f4f7" : "#1b1d23");
    set("kd_route_label", "text-halo-color", isDark() ? "#16181d" : "#ffffff");
  }
  function refreshRouteTheme() {
    if (!state.map) return;
    state.map.__kdRouteImages = false;
    ensureRouteImages(state.map);
    paintRouteTheme();
    // 테마(라이트↔다크) 전환은 지도 스타일을 갈아 끼워 카메라가 초기 위치로 돌아갈 수 있습니다.
    // 코스가 켜져 있으면 한 번만 다시 맞춰 줍니다.
    if (ROUTE.on && ROUTE.stops.length) {
      if (state.map.__kdRouteFitTimer) clearTimeout(state.map.__kdRouteFitTimer);
      state.map.__kdRouteFitTimer = setTimeout(function () { try { fitRoute(); } catch (e) {} }, 520);
    }
  }
  (function watchRouteTheme() {
    try {
      new MutationObserver(function () { refreshRouteTheme(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-mode"] });
    } catch (e) {}
    try { document.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("#themeToggle, #femToggle")) setTimeout(refreshRouteTheme, 280);
    }, true); } catch (e2) {}
  })();
  // 같은 건물(아이파크몰·테크노마트·국전)에 모인 매장은 좌표가 16m 안에 겹칩니다.
  // 번호 핀이 겹쳐 숫자가 안 보이므로, 지도에 그릴 때만 작은 원(반경 약 45m)으로 펼쳐 놓습니다.
  function routeDisplayPoints(stops) {
    var out = [], seen = [];
    // 코스 전체 폭에 비례해 겹침을 펼치는 정도를 정합니다(작은 코스=40m, 넓은 코스=최대 170m).
    var minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    for (var k = 0; k < stops.length; k++) {
      minLat = Math.min(minLat, stops[k].lat); maxLat = Math.max(maxLat, stops[k].lat);
      minLng = Math.min(minLng, stops[k].lng); maxLng = Math.max(maxLng, stops[k].lng);
    }
    var spanM = rdist({ lat: minLat, lng: minLng }, { lat: maxLat, lng: maxLng });
    var fanM = Math.min(190, Math.max(52, spanM * 0.13));
    var r = fanM / 111000;
    for (var i = 0; i < stops.length; i++) {
      var s = stops[i];
      var pt = { lat: s.lat, lng: s.lng };
      var crowded = false;
      for (var j = 0; j < seen.length; j++) {
        if (rdist(seen[j], s) < Math.max(34, fanM * 0.62)) { crowded = true; break; }
      }
      if (crowded) {
        var a = (i * 137.5) * Math.PI / 180;
        pt.lat = +(s.lat + Math.sin(a) * r).toFixed(6);
        pt.lng = +(s.lng + Math.cos(a) * r * 1.25).toFixed(6);
      }
      seen.push({ lat: s.lat, lng: s.lng });
      out.push(pt);
    }
    return out;
  }
  function pushRouteData() {
    if (!state.map) return;
    var stops = ROUTE.on ? ROUTE.stops : [];
    var pts = routeDisplayPoints(stops);
    var lines = stops.length >= 2 ? [{
      type: "Feature", properties: {},
      geometry: { type: "LineString", coordinates: pts.map(function (p) { return [p.lng, p.lat]; }) }
    }] : [];
    var pins = [];
    // 번호가 큰 핀이 나중에 그려져 작은 번호를 가리는 문제 — 1번이 가장 위에 오도록 거꾸로 쌓습니다.
    for (var pi = stops.length - 1; pi >= 0; pi--) {
      var ps = stops[pi];
      pins.push({ type: "Feature", properties: { id: ps.id, name: ps.name || "", ord: String(pi + 1) }, geometry: { type: "Point", coordinates: [pts[pi].lng, pts[pi].lat] } });
    }
    try { var s1 = state.map.getSource(ROUTE_SRC); if (s1) s1.setData({ type: "FeatureCollection", features: lines }); } catch (e1) {}
    try { var s2 = state.map.getSource(ROUTE_PIN_SRC); if (s2) s2.setData({ type: "FeatureCollection", features: pins }); } catch (e2) {}
  }
  // 동선이 켜져 있는 동안 다른 매장 핀은 흐리게 — 번호 핀만 눈에 들어오게 합니다.
  function setPinDim(on) {
    if (!state.map || ROUTE_DIM === on) return;
    var n = 0;
    var set = function (id, prop, val) { try { if (state.map.getLayer(id)) { state.map.setPaintProperty(id, prop, val); n++; } } catch (e) {} };
    set("kd_pin", "icon-opacity", on ? 0.14 : 1);
    set("kd_pin_label", "text-opacity", on ? 0.1 : 1);
    set("kd_cluster", "circle-opacity", on ? 0.18 : 1);
    set("kd_cluster_count", "text-opacity", on ? 0.22 : 1);
    // 레이어가 아직 안 올라온 순간(스타일 교체 직후)에 호출되면 상태를 저장하지 않습니다.
    if (n) ROUTE_DIM = on;
  }
  function ensureRouteLayers(map) {
    if (!map || !map.getStyle) return;
    var st = null;
    try { st = map.getStyle(); } catch (e0) { st = null; }
    if (!st || !st.layers) return;
    ensureRouteImages(map);
    var accent = routeAccent();
    try { if (!map.getSource(ROUTE_SRC)) map.addSource(ROUTE_SRC, { type: "geojson", data: { type: "FeatureCollection", features: [] } }); } catch (e1) {}
    try { if (!map.getSource(ROUTE_PIN_SRC)) map.addSource(ROUTE_PIN_SRC, { type: "geojson", data: { type: "FeatureCollection", features: [] } }); } catch (e2) {}
    var add = function (layer) { try { if (!map.getLayer(layer.id)) map.addLayer(layer); } catch (e) {} };
    // 도로·지명 위에 또렷하게 얹히도록 흰 케이싱(바탕) → 컬러 라인 → 방향 쉐브론 → 번호 핀 → 이름
    add({
      id: "kd_route_casing", type: "line", source: ROUTE_SRC,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": isDark() ? "#0d1420" : "#ffffff",
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 6.2, 13, 8.4, 16, 10.6],
        "line-opacity": isDark() ? 0.82 : 0.96
      }
    });
    add({
      id: "kd_route_line", type: "line", source: ROUTE_SRC,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": accent,
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 2.6, 13, 3.6, 16, 4.8],
        "line-opacity": 0.96
      }
    });
    add({
      id: "kd_route_arrow", type: "symbol", source: ROUTE_SRC,
      layout: {
        "symbol-placement": "line",
        "symbol-spacing": 64,
        "icon-image": "kd-rarrow",
        "icon-size": ["interpolate", ["linear"], ["zoom"], 10, 0.5, 13, 0.62, 16, 0.78],
        "icon-rotation-alignment": "map",
        "icon-pitch-alignment": "map",
        "icon-allow-overlap": true,
        "icon-ignore-placement": true
      },
      paint: { "icon-opacity": 0.92 }
    });
    add({
      id: "kd_route_pin", type: "symbol", source: ROUTE_PIN_SRC,
      layout: {
        "icon-image": ["concat", "kd-rpin-", ["get", "ord"]],
        "icon-anchor": "bottom",
        "icon-size": ["interpolate", ["linear"], ["zoom"], 10, 0.56, 13, 0.72, 16, 0.92, 18, 1.0],
        "icon-allow-overlap": true,
        "icon-ignore-placement": true
      }
    });
    // 이름표는 확대했을 때만 — 기본 화면에서는 번호와 선만 남겨 지도 글자를 덜 가립니다.
    add({
      id: "kd_route_label", type: "symbol", source: ROUTE_PIN_SRC, minzoom: 16,
      layout: {
        "text-field": ["get", "name"], "text-font": ["Noto Sans Regular"], "text-size": 10.5,
        "text-anchor": "top", "text-offset": [0, 0.4], "text-max-width": 7.5,
        "text-optional": true, "text-padding": 6
      },
      paint: {
        "text-color": isDark() ? "#f2f4f7" : "#1b1d23",
        "text-halo-color": isDark() ? "#16181d" : "#ffffff",
        "text-halo-width": 2.2, "text-halo-blur": 0.2
      }
    });
    if (!map.__kdRouteClick) {
      map.__kdRouteClick = true;
      map.on("click", "kd_route_pin", function (e) {
        var f = e.features && e.features[0];
        if (!f) return;
        selectStore(String(f.properties.id || ""), "map");
      });
      // 라벨(매장명)을 누른 경우에도 같은 매장 카드를 엽니다.
      map.on("click", "kd_route_label", function (e) {
        var f = e.features && e.features[0];
        if (!f) return;
        selectStore(String(f.properties.id || ""), "map");
      });
      ["kd_route_pin", "kd_route_label"].forEach(function (id) {
        map.on("mouseenter", id, function () { try { map.getCanvas().style.cursor = "pointer"; } catch (e) {} });
        map.on("mouseleave", id, function () { try { map.getCanvas().style.cursor = ""; } catch (e) {} });
      });
    }
    if (ROUTE.on) { pushRouteData(); paintRouteTheme(); paintRouteDash(); ROUTE_DIM = null; setPinDim(ROUTE.stops.length > 0); }
  }
  function drawRoute() {
    if (!state.map) return;
    ensureRouteLayers(state.map);
    pushRouteData();
    paintRouteDash();
    setPinDim(ROUTE.on && ROUTE.stops.length > 0);
  }
  // 한 건물·골목 안에 다 모인 코스(국전·아이파크몰)는 직선이 별 모양으로 보여서,
  // 선 대신 점선 가이드로 바꾸고 방향 화살표는 감춥니다.
  function paintRouteDash() {
    if (!state.map) return;
    var small = !!(ROUTE.on && ROUTE.stops.length >= 3 && routeMetrics(ROUTE.stops).m < 160);
    try { if (state.map.getLayer("kd_route_line")) state.map.setPaintProperty("kd_route_line", "line-dasharray", small ? [0.35, 1.35] : null); } catch (e1) {}
    try { if (state.map.getLayer("kd_route_line")) state.map.setPaintProperty("kd_route_line", "line-width", small ? 3 : null); } catch (e1b) {}
    try { if (state.map.getLayer("kd_route_arrow")) state.map.setLayoutProperty("kd_route_arrow", "visibility", small ? "none" : "visible"); } catch (e2) {}
  }
  function fitRoute() {
    if (!state.map || !ROUTE.on || !ROUTE.stops.length) return;
    var b = new maplibregl.LngLatBounds();
    ROUTE.stops.forEach(function (s) { b.extend([s.lng, s.lat]); });
    var dd = $("kdMapDetail");
    var padB = 66;   // 매장 카드는 지도 밖(아래)에 있어 지도 여백에 더하지 않습니다
    try {
      state.map.fitBounds(b, {
        // 위쪽은 '전체 지도' 칩(9~37px)과 겹치지 않게, 오른쪽은 확대 버튼을 피해 여유를 둡니다.
        padding: { top: 74, bottom: Math.max(72, padB), left: 46, right: 64 },
        maxZoom: 17, duration: 520
      });
    } catch (e) {}
  }
  // ── 화면 ─────────────────────────────────────────────────────────
  function renderRouteChips() {
    routeBuildIndex();
    var themesBox = $("kdRouteThemes");
    if (themesBox) {
      var th = [];
      for (var t = 0; t < ROUTE_THEMES.length; t++) {
        var T = ROUTE_THEMES[t];
        th.push('<button type="button" role="tab" aria-selected="' + (ROUTE.theme === T.id ? "true" : "false") + '" class="kdroute-theme' + (ROUTE.theme === T.id ? " on" : "") + '" data-route-theme="' + esc(T.id) + '">' +
          esc(T.label) + '</button>');
      }
      themesBox.innerHTML = th.join("");
    }
    var box = $("kdRouteChips");
    if (!box) return;
    var html = [], lastReg = "";
    if (STORES.length) {
      // 2026-12-12 QA(항목 25): 지도에서 고른 지역(예: 부산)의 코스를 먼저 보여 줍니다.
      var ROUTE_REG_GROUP = { "서울": "서울", "경기": "경기·인천", "인천": "경기·인천", "부산": "부산·경남", "울산": "부산·경남", "경남": "부산·경남",
        "대구": "대구·경북", "경북": "대구·경북", "대전": "대전·충청", "세종": "대전·충청", "충북": "대전·충청", "충남": "대전·충청",
        "광주": "광주·전라", "전북": "광주·전라", "전남": "광주·전라", "강원": "강원·제주", "제주": "강원·제주" };
      var wantReg = ROUTE_REG_GROUP[state.region] || "";
      var places = ROUTE_PLACES.slice();
      if (wantReg) places.sort(function (a, b) { return (b.reg === wantReg ? 1 : 0) - (a.reg === wantReg ? 1 : 0); });
      for (var i = 0; i < places.length; i++) {
        var pl = places[i], n = routeCount(ROUTE.theme, pl.id);
        if (n < 3) continue;
        // 코스가 늘어났으니 서울·경기·지방을 작은 라벨로 나눠 끝까지 찾기 쉽게
        if (pl.reg && pl.reg !== lastReg) {
          html.push('<span class="kdroute-sep" aria-hidden="true">' + esc(pl.reg) + '</span>');
          lastReg = pl.reg;
        }
        var id = ROUTE.theme + ":" + pl.id;
        html.push('<button type="button" class="kdroute-chip' + (ROUTE.id === id ? " on" : "") + '" data-course="' + esc(id) + '">' +
          esc(pl.label) + '<small>' + n + '곳</small></button>');
      }
    }
    var customOn = ROUTE.custom;
    html.push('<button type="button" class="kdroute-chip kdroute-chip-me' + (customOn ? " on" : "") + '" data-course="custom">' +
      (customOn && ROUTE.stops.length ? "내 동선<small>" + ROUTE.stops.length + "곳</small>" : "내 동선<small>직접 담기</small>") + '</button>');
    box.innerHTML = html.join("");
    // 이미 켜 둔 코스가 칩 줄 밖으로 밀렸으면 그 칩이 보이게 가로로만 옮겨 줍니다(페이지는 안 움직임)
    var onChip = box.querySelector(".kdroute-chip.on");
    if (onChip && ROUTE.id) {
      try {
        var br = box.getBoundingClientRect(), cr = onChip.getBoundingClientRect();
        if (cr.left < br.left + 6 || cr.right > br.right - 28) box.scrollLeft = Math.max(0, box.scrollLeft + (cr.left - br.left) - 12);
      } catch (eChip) {}
    }
    var note = $("kdRouteNote");
    if (note) {
      if (ROUTE.on) note.textContent = ROUTE.custom ? "담은 매장을 가까운 순서로 이어 드려요" : "번호 순서대로 걸어 보세요";
      else {
        var th0 = routeThemeFind(ROUTE.theme);
        var wantReg2 = (typeof wantReg === "string") ? wantReg : "";
        note.textContent = (wantReg2 && state.region !== "전체")
          ? wantReg2 + " 코스를 먼저 보여 드려요 · 다른 지역 코스도 옆으로 넘겨 고를 수 있어요"
          : ((th0 ? th0.desc : "") || "테마를 골라 하루 동선을 짜 보세요");
      }
    }
  }
  function renderRoutePanel() {
    var bar = $("kdRouteBar"), sum = $("kdRouteSum"), list = $("kdRouteList");
    var hint = $("kdRouteHint"), share = $("kdRouteShare"), opt = $("kdRouteOpt");
    var n = ROUTE.stops.length;
    var custom = !!(ROUTE.custom && ROUTE.on && n > 0);
    var allBtn = $("kdMapAllClear");
    if (allBtn) allBtn.hidden = !(ROUTE.on && n > 0);   // 추천 코스·내 동선이 켜졌을 때만 보입니다
    if (share) share.hidden = !(ROUTE.on && n >= 2 && !custom);
    if (bar) bar.hidden = !(ROUTE.on && n > 0 && !custom);
    if (opt) opt.hidden = !(ROUTE.custom && n > 1 && !custom);
    renderMyRoute();
    if (hint) {
      hint.hidden = !(ROUTE.custom && n === 0);
      if (!hint.hidden) hint.innerHTML = '지도에서 매장을 누르고 <b>동선에 담기</b>를 누르면 번호 순서대로 이어 드려요.<br>다 담았으면 오른쪽 위 <b>1초 공유</b>로 친구에게 링크를 보내세요.';
    }
    if (sum && ROUTE.on && n > 0) {
      var th = routeThemeFind(ROUTE.theme);
      var tag = (!ROUTE.custom && th && th.id !== "all") ? '<i class="kdroute-tag">' + esc(th.tag) + '</i>' : "";
      var txt;
      if (n === 1) {
        txt = (ROUTE.label ? '<b>' + esc(ROUTE.label) + '</b> <em>·</em> ' : "") + '1곳 <em>·</em> 2곳부터 경로가 그려져요';
      } else {
        var mt = routeMetricText(ROUTE.stops);
        txt = (ROUTE.label ? '<b>' + esc(ROUTE.label) + '</b> <em>·</em> ' : "") + n + '곳 <em>·</em> ' + esc(mt.text);
      }
      sum.innerHTML = tag + '<span class="kdroute-sumtext">' + txt + '</span>';
    } else if (sum) { sum.innerHTML = ""; }
    if (!list) return;
    if (!(ROUTE.on && n > 0) || custom) { list.hidden = true; list.innerHTML = ""; return; }
    list.hidden = false;
    var parts = [];
    for (var i = 0; i < ROUTE.stops.length; i++) {
      var s = ROUTE.stops[i];
      var sub = [s.place || (s.zone && s.zone !== s.area ? s.zone : ""), s.hours || "영업시간 확인"].filter(Boolean).join(" · ");
      parts.push('<li class="kdroute-stop" data-route-go="' + esc(s.id) + '">' +
        '<span class="kdroute-no">' + (i + 1) + '</span>' +
        '<span class="kdroute-nm"><b>' + esc(s.name) + '</b><span>' + esc(sub) + '</span></span>' +
        '<button class="kdroute-x" type="button" data-route-x="' + esc(s.id) + '" aria-label="동선에서 빼기">×</button>' +
        '</li>');
    }
    list.innerHTML = parts.join("");
  }
  // 지도·매장 카드 바로 아래의 '나만의 동선 만들기' — 평소엔 1줄, 담는 중엔 칩+공유/완료만.
  function renderMyRoute() {
    var box = $("kdMyRoute");
    if (!box) return;
    var on = !!(ROUTE.on && ROUTE.custom);
    box.classList.toggle("on", on);
    var stopsBox = $("kdMyStops"), acts = $("kdMyActs");
    var title = $("kdMyTitle");
    if (title) {
      title.innerHTML = on
        ? (ROUTE.stops.length ? '나만의 동선 <em>' + ROUTE.stops.length + '곳</em>' : '나만의 동선')
        : "나만의 동선 만들기";
    }
    if (!on) {
      if (stopsBox) { stopsBox.hidden = true; stopsBox.innerHTML = ""; }
      if (acts) acts.hidden = true;
      return;
    }
    if (stopsBox) {
      stopsBox.hidden = false;
      if (ROUTE.stops.length) {
        stopsBox.innerHTML = ROUTE.stops.map(function (s, i) {
          return (i ? '<span class="kdmy-arrow" aria-hidden="true">→</span>' : "") +
            '<span class="kdmy-stop" data-kdmy-go="' + esc(s.id) + '"><i>' + (i + 1) + '</i><b>' + esc(s.name) + '</b>' +
            '<button type="button" data-kdmy-x="' + esc(s.id) + '" aria-label="' + esc(s.name) + ' 빼기">✕</button></span>';
        }).join("");
      } else {
        stopsBox.innerHTML = '<span class="kdmy-hint">지도에서 매장을 눌러 담아 보세요</span>';
      }
    }
    if (acts) acts.hidden = false;
    var sh = $("kdMyShare");
    if (sh) sh.disabled = ROUTE.stops.length < 2;
  }
  var myRouteWired = false;
  function wireMyRoute() {
    if (myRouteWired) return;
    var box = $("kdMyRoute");
    if (!box) return;
    myRouteWired = true;
    box.addEventListener("click", function (e) {
      var x = e.target.closest("[data-kdmy-x]");
      if (x) { e.preventDefault(); e.stopPropagation(); routeRemove(x.getAttribute("data-kdmy-x")); return; }
      var g = e.target.closest("[data-kdmy-go]");
      if (g) { e.preventDefault(); e.stopPropagation(); selectStore(g.getAttribute("data-kdmy-go"), "map"); return; }
    });
    var start = $("kdMyStart");
    if (start) start.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); startCustomRoute(); });
    var sh = $("kdMyShare");
    if (sh) sh.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); if (ROUTE.stops.length >= 2) shareRoute(); });
    var done = $("kdMyDone");
    if (done) done.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); clearRouteKeepView(); });
  }
  // '전체 지도'·'완료'로 돌아갈 때 화면이 튀지 않게 — 스크롤 위치를 잡아 두고 오버레이만 걷어냅니다.
  function clearRouteKeepView() {
    var y = 0;
    try { y = window.scrollY || window.pageYOffset || 0; } catch (e0) {}
    // 지도 카메라는 그대로 — 경로선·번호 핀만 걷어냅니다.
    var cam = null;
    try {
      if (state.map && state.map.getCenter) {
        var c = state.map.getCenter();
        cam = { lng: c.lng, lat: c.lat, zoom: state.map.getZoom(), pitch: state.map.getPitch(), bearing: state.map.getBearing() };
      }
    } catch (eC) { cam = null; }
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (eB) {}
    clearRoute(true);
    if (cam) {
      try {
        state.map.jumpTo({ center: [cam.lng, cam.lat], zoom: cam.zoom, pitch: cam.pitch, bearing: cam.bearing });
      } catch (eJ) {
        try { state.map.jumpTo({ center: [cam.lng, cam.lat], zoom: cam.zoom }); } catch (eJ2) {}
      }
    }
    try { window.scrollTo({ top: y, behavior: "auto" }); } catch (e1) {}
    requestAnimationFrame(function () {
      try { window.scrollTo({ top: y, behavior: "auto" }); } catch (e2) {}
      if (cam) { try { state.map.jumpTo({ center: [cam.lng, cam.lat], zoom: cam.zoom }); } catch (e3) {} }
    });
  }
  function applyCourse(courseId, byUser) {
    var parts = String(courseId || "").split(":");
    var themeId = parts.length > 1 ? parts[0] : "all";
    var placeId = parts.length > 1 ? parts[1] : parts[0];
    var def = routeDefFor(themeId, placeId);
    if (!def) return;
    var stops = routeCandidates(def);
    if (stops.length < 3) { rtoast("이 테마 매장을 아직 충분히 찾지 못했어요"); return; }
    ROUTE.id = def.id; ROUTE.theme = def.theme; ROUTE.label = def.label;
    ROUTE.custom = false; ROUTE.on = true; ROUTE.stops = stops;
    // 코스를 고르면 매장 상세 카드가 지도를 가리지 않게 닫습니다.
    try { if (state.selected) closeDetail(false); } catch (eCD) {}
    renderRouteChips(); renderRoutePanel(); drawRoute(); fitRoute();
    scrollRouteMap();
    if (byUser) rtrack("route_course", { route: def.id, n: stops.length });
  }
  // 테마만 바꾸면 지역 코스 목록이 그 테마 매장으로 다시 추려집니다.
  function setRouteTheme(id) {
    if (id === ROUTE.theme) return;
    var keepStops = ROUTE.stops, keepLabel = ROUTE.label, keepCustom = ROUTE.custom, keepOn = ROUTE.on;
    ROUTE.theme = id;
    var curTheme = ROUTE.id ? String(ROUTE.id).split(":")[0] : "";
    if (ROUTE.id && curTheme !== id) {
      // 다른 테마 코스를 켜 둔 채 테마를 바꾸면 코스를 닫고 새 테마의 코스 목록을 보여 줍니다.
      ROUTE.id = ""; ROUTE.label = ""; ROUTE.on = false; ROUTE.stops = [];
      renderRouteChips(); renderRoutePanel(); drawRoute();
      return;
    }
    ROUTE.stops = keepStops; ROUTE.label = keepLabel; ROUTE.custom = keepCustom; ROUTE.on = keepOn;
    renderRouteChips(); renderRoutePanel();
  }
  // 코스를 고르면 지도(번호 핀)가 한 화면에 들어오게 부드럽게 올려 줍니다.
  function scrollRouteMap() {
    setTimeout(function () {
      try {
        var cv = $("kdMapCanvas");
        if (!cv) return;
        var tb = document.querySelector(".topbar");
        var top = tb ? tb.getBoundingClientRect().height : 150;
        var y = (window.scrollY || window.pageYOffset || 0) + cv.getBoundingClientRect().top - top - 6;
        window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      } catch (e) {}
    }, 90);
  }
  function startCustomRoute() {
    if (!ROUTE.custom) {
      ROUTE.id = ""; ROUTE.label = "내 동선"; ROUTE.custom = true;
      ROUTE.on = true; ROUTE.stops = [];
      if (state.selected) closeDetail(false);
      drawRoute();
    }
    renderRouteChips(); renderRoutePanel();
    rtoast("지도에서 매장을 눌러 담아 보세요");
  }
  function routeAdd(s) {
    if (!s) return;
    for (var i = 0; i < ROUTE.stops.length; i++) if (ROUTE.stops[i].id === s.id) { rtoast("이미 동선에 있어요"); return; }
    if (ROUTE.stops.length >= ROUTE_MAX_PIN) { rtoast("동선은 " + ROUTE_MAX_PIN + "곳까지 담을 수 있어요"); return; }
    if (!ROUTE.custom) {
      // 추천 코스를 고른 상태에서 담으면, 그 코스를 내 동선으로 복사한 뒤 이어 붙입니다.
      ROUTE.custom = true; ROUTE.id = "";
    }
    var wasEmpty = ROUTE.stops.length === 0;
    ROUTE.on = true;
    ROUTE.stops = ROUTE.stops.concat([s]);
    ROUTE.label = routeCommonZone(ROUTE.stops) || "내 동선";
    // 담을 때마다 지도가 다시 맞춰지면(리핏) 위치가 튀어서 연속 담기가 어렵습니다 → 화면 그대로 둡니다.
    renderRouteChips(); renderRoutePanel(); drawRoute();
    rtoast(wasEmpty ? "동선에 담았어요 · 지도에서 다른 매장도 이어 담아 보세요" : "동선에 담았어요 · " + ROUTE.stops.length + "곳");
    rtrack("route_add", { store: String(s.id || ""), n: ROUTE.stops.length });
  }
  function routeRemove(id) {
    var out = [];
    for (var i = 0; i < ROUTE.stops.length; i++) if (ROUTE.stops[i].id !== id) out.push(ROUTE.stops[i]);
    if (out.length === ROUTE.stops.length) return;
    ROUTE.stops = out;
    rtoast("동선에서 뺐어요");
    ROUTE.custom = true; ROUTE.id = "";
    ROUTE.label = out.length ? (routeCommonZone(out) || "내 동선") : "내 동선";
    if (!out.length) ROUTE.on = true;   // 빈 '내 동선' 상태로 남겨 안내 문구를 보여 줍니다
    renderRouteChips(); renderRoutePanel(); drawRoute();
    rtrack("route_remove", { store: String(id || ""), n: out.length });
  }
  function clearRoute(silent) {
    var theme = ROUTE.theme || "all";
    ROUTE = { id: "", theme: theme, label: "", custom: false, on: false, stops: [] };
    try { if (state.selected) closeDetail(false); } catch (eCC) {}
    renderRouteChips(); renderRoutePanel(); drawRoute();
    if (!silent) rtoast("전체 매장 지도로 돌아왔어요");
  }
  // 지도 탭을 그냥 열었을 때(공유 링크 ?route= 가 아닌 때)는 항상 전체 지도부터 보여 줍니다.
  function resetRouteIfNotLinked() {
    var raw = "";
    try { raw = String(new URLSearchParams(location.search).get("route") || "").trim(); } catch (e) {}
    if (raw) return;
    if (!ROUTE.on && !ROUTE.stops.length) return;
    clearRoute(true);
  }
  function shareRoute() {
    if (ROUTE.stops.length < 2) return;
    var key = ROUTE.id ? ROUTE.id : ROUTE.stops.map(function (s) { return s.id; }).join("~");
    var mt = routeMetricText(ROUTE.stops);
    var th = routeThemeFind(ROUTE.theme);
    var themeWord = (!ROUTE.custom && th && th.id !== "all") ? th.tag + " " : "";
    var title = (ROUTE.label ? ROUTE.label + " " : "") + themeWord + "성지 동선 " + ROUTE.stops.length + "곳";
    var url = "";
    try {
      url = window.kdShareUrl ? window.kdShareUrl({ route: key }) : (location.origin + "/?route=" + encodeURIComponent(key));
    } catch (e) { url = location.origin + "/?route=" + encodeURIComponent(key); }
    if (window.kdShare) window.kdShare({ title: title, sub: mt.share + " · 키덜트 성지 지도", url: url });
    try { closeDetail(false); } catch (e) {}
    rtrack("route_share", { route: String(key).slice(0, 80), n: ROUTE.stops.length });
  }
  // 매장 상세 카드: "○○ 온라인 최저가" — 이 매장이 파는 상품이 아니라, 같은 장르 상품을 온라인 몰에서 비교한 곳으로 넘깁니다.
  function lowestLabel(s) {
    var c = storeCatList(s)[0] || s.cat || "gacha";
    return ({ gacha: "가챠", kuji: "쿠지", figure: "피규어", lego: "레고", card: "카드", game: "게임", tech: "전자기기" })[c] || "같은 장르";
  }

  // ── 매장을 열자마자 보이는 '온라인 최저가' (2027-01-01) ──────────────
  // /api/search 응답을 기다리지 않고, 매장 이름의 브랜드(또는 대표 장르)에 맞는
  // 검증된 제휴 상품(FEM_HOT_AFFILIATE·NAVER_CONNECT_DROPS·AFF_EXTRA — 실측 가격·실제 제휴 링크)과
  // 최저가 허브(/price/…)를 카드 안에 먼저 붙입니다. 브랜드가 다르면 섞지 않습니다.
  var STORE_ONLINE_BRAND = [
    { id: "ninjago", re: /닌자고|ninjago/i, item: /닌자고|ninjago/i, hub: "/price/lego-ninjago/", hubLabel: "닌자고 최저가 17종" },
    { id: "sanrio", re: /산리오|시나모롤|헬로키티|쿠로미|마이멜로디|포차코|폼폼푸린|키티/i, item: /산리오|시나모롤|헬로키티|쿠로미|마이멜로디|포차코|폼폼푸린|키티/i, hub: "/price/sanrio/", hubLabel: "산리오 최저가 30종" },
    { id: "chiikawa", re: /치이카와|먼작귀|하치와레|우사기|모몬가|쿠리만쥬/i, item: /치이카와|먼작귀|하치와레|우사기|모몬가|쿠리만쥬/i, hub: "/price/chiikawa/", hubLabel: "치이카와 최저가 18종" },
    { id: "popmart", re: /라부부|labubu|팝마트|pop\s*mart|스컬판다|크라이베이비/i, item: /라부부|labubu|스컬판다|크라이베이비|팝마트/i },
    { id: "sylvanian", re: /실바니안|sylvanian/i, item: /실바니안/i },
    { id: "jellycat", re: /젤리캣|jellycat/i, item: /jellycat|젤리캣/i },
    { id: "gundam", re: /건담|건프라|프라모델|반다이/i, item: /RG|반다이/ },
    { id: "pokemon", re: /포켓몬/i, item: /포켓몬/i },
    { id: "lego", re: /레고|브릭|brick/i, item: /레고/i, hub: "/price/lego/", hubLabel: "레고 최저가 13종" }
  ];
  // 브랜드가 없는 매장은 대표 장르 안에서만 고릅니다(보드게임 전문점은 게임기 액세서리를 붙이지 않습니다).
  var STORE_ONLINE_CAT = {
    gacha: /치이카와 파자마파티즈|THE MONSTERS 새벽 한 시|크라이베이비 크라잉 어게인|스컬판다/,
    figure: /체인소맨 브레이크타임|룩업 원피스|넨도로이드 레제/,
    card: /포켓몬카드|PSA 등급 카드|띠부씰/,
    game: /닌텐도 스위치2|스위치2 스포츠/,
    tech: /마우스|기계식 키보드|헤드셋|파워뱅크/,
    lego: /레고/
  };
  var STORE_ONLINE_POOL = null;
  function storeOnlinePool() {
    if (STORE_ONLINE_POOL) return STORE_ONLINE_POOL;
    var out = [], seen = {};
    function add(id, t, now, orig, mall, link, thumb) {
      t = String(t == null ? "" : t).trim();
      link = String(link == null ? "" : link).trim();
      if (!t || !/^https:\/\//i.test(link)) return;   // 제휴 링크가 확인된 상품만
      if (!/^https:\/\//i.test(String(thumb || "").trim())) return;   // 사진 URL 없는 상품은 빈 썸네일이 되므로 제외(2027-01-01)
      if (!(Number(now) > 0)) return;                 // 가격 미확인·0원 제외
      var k = link.replace(/^https?:\/\/(?:www\.)?/i, "");
      if (seen[k]) return;                            // 같은 링크 중복 제거(먼저 나온 최신 실측 우선)
      seen[k] = 1;
      out.push({ id: String(id || ""), t: t, now: Number(now), orig: Number(orig) || 0, mall: String(mall || ""), link: link, thumb: String(thumb || "") });
    }
    try { if (typeof FEM_HOT_AFFILIATE !== "undefined") FEM_HOT_AFFILIATE.forEach(function (x) { add(x.id, x.title, x.now, x.orig, x.mall, x.link, x.thumb); }); } catch (e1) {}
    try { if (typeof NAVER_CONNECT_DROPS !== "undefined") NAVER_CONNECT_DROPS.forEach(function (x) { add(x.id, x.title, x.now, x.orig, x.mall, x.link, x.thumb); }); } catch (e2) {}
    try { if (typeof AFF_EXTRA !== "undefined") AFF_EXTRA.forEach(function (x) { add("affx-" + x.r, x.t, x.p, x.o, x.m, x.l, x.i); }); } catch (e3) {}
    STORE_ONLINE_POOL = out;
    return out;
  }
  // ── 매일(KST 날짜) 순환하는 결정적 셔플 (2027-01-01) ──────────────────────
  //  같은 날에는 새로고침·뒤로 가기·시트를 다시 열어도 같은 결과이고, 날짜(KST YYYY-MM-DD)가
  //  바뀌면 지도 목록 순서와 매장별 추천 상품이 함께 새로 섞입니다.
  function soHash32(str) {
    var h = 2166136261, i;
    str = String(str == null ? "" : str);
    for (i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function soRng(seed) {   // mulberry32 — 문자열 시드 해시로 초기화
    var a = soHash32(seed);
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function soShuffle(arr, seed) {   // Fisher-Yates (원본 배열은 그대로 둡니다)
    var a = (arr || []).slice(), rnd = soRng(seed), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(rnd() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function kdKstDay() {
    try { if (typeof KST_DAY !== "undefined" && KST_DAY) return String(KST_DAY); } catch (e) {}
    return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  }
  // 매장 이름·장르 → 온라인 최저가 브랜드(기존 매칭 규칙 그대로 — 오매칭 0건 유지)
  function storeOnlineMeta(s) {
    var res = { brand: "", hub: "", hubLabel: "", re: null };
    if (!s) return res;
    var nm = String(s.name || "");
    var c = storeCatList(s)[0] || s.cat || "";
    var re = null, i;
    for (i = 0; i < STORE_ONLINE_BRAND.length; i++) {
      var b = STORE_ONLINE_BRAND[i];
      if (!b.re.test(nm)) continue;
      res.brand = b.id; re = b.item;
      if (b.hub) { res.hub = b.hub; res.hubLabel = b.hubLabel; }
      break;
    }
    if (!re && c === "lego") { res.hub = "/price/lego/"; res.hubLabel = "레고 최저가 13종"; }
    if (!re && STORE_ONLINE_CAT[c]) {
      if (c === "game" && /보드게임 전문|MTG|테이블탑|보드게임샵|보드샵/i.test(nm + " " + (s.desc || ""))) c = "";
      else { res.brand = "cat:" + c; re = STORE_ONLINE_CAT[c]; }
    }
    res.re = re;
    return res;
  }
  // 그날의 브랜드 상품 순서 + 같은 브랜드 매장별 순번.
  //  · 상품 순서: 날짜+브랜드 시드로 섞은 그날의 순환 순서(검증된 그 브랜드 풀 전체에서만 고릅니다)
  //  · 매장 순번: 매장 id를 날짜+브랜드 시드로 섞어 0,1,2…를 배정 → 순번 k 매장은
  //    그날 순서에서 서로 다른 두 칸의 조합(k번째)을 받습니다. 매장 수가 조합 수(C(N,2)) 안이면
  //    같은 브랜드 매장끼리 똑같은 2개가 겹치지 않고, 날짜가 바뀌면 짝과 순서가 함께 바뀝니다.
  var STORE_DAY = "";
  var STORE_DAY_STATE = {};
  function storeOnlineDayState(day, rekey, matched) {
    if (STORE_DAY !== day) { STORE_DAY = day; STORE_DAY_STATE = {}; }
    var hit = STORE_DAY_STATE[rekey];
    if (hit) return hit;
    var order = soShuffle(matched, "storepick:" + day + ":" + rekey);
    var ids = [], i;
    for (i = 0; i < STORES.length; i++) {
      var st = STORES[i];
      if (!st || !st.id) continue;
      var mt = storeOnlineMeta(st);
      // 브랜드 정규식(source)이 같으면 같은 풀로 봅니다 — 레고(이름)·레고(카테고리)가 한 줄로 이어집니다.
      if (mt.re && mt.re.source === rekey) ids.push(String(st.id));
    }
    ids.sort();
    ids = soShuffle(ids, "storeslot:" + day + ":" + rekey);
    var slots = {};
    for (i = 0; i < ids.length; i++) slots[ids[i]] = i;
    var state = { order: order, slots: slots };
    STORE_DAY_STATE[rekey] = state;
    return state;
  }
  // n개 중 2개 조합을 사전순으로 t번째로: (0,1) (0,2) … (0,n-1) (1,2) …
  function soPairAt(n, t) {
    var i, c;
    for (i = 0; i < n - 1; i++) {
      c = n - i - 1;
      if (t < c) return [i, i + 1 + t];
      t -= c;
    }
    return [0, 1];
  }
  // 매장 시트 '온라인 최저가' — 최대 2개, 매장마다 다른 2개, 날짜가 바뀌면 새로 섞입니다.
  // dayOverride 는 QA에서 두 날짜를 비교할 때만 씁니다(화면에서는 생략).
  function storeOnlinePick(s, dayOverride) {
    var res = { brand: "", hub: "", hubLabel: "", items: [] };
    if (!s) return res;
    var meta = storeOnlineMeta(s);
    res.brand = meta.brand; res.hub = meta.hub; res.hubLabel = meta.hubLabel;
    if (!meta.re) return res;
    var pool = storeOnlinePool(), matched = [], i;
    for (i = 0; i < pool.length; i++) if (meta.re.test(pool[i].t)) matched.push(pool[i]);
    if (!matched.length) return res;
    if (matched.length <= 2) { res.items = matched.slice(0, 2); return res; }
    var day = String(dayOverride || kdKstDay());
    var state = storeOnlineDayState(day, meta.re.source, matched);
    var N = state.order.length;
    var combos = (N * (N - 1)) / 2;
    var k = state.slots[String(s.id || "")];
    if (k == null) k = soHash32("store:" + day + ":" + String(s.id || ""));   // 목록 밖 매장은 id 시드로
    var ij = soPairAt(N, k % combos);
    var a = state.order[ij[0]], b = state.order[ij[1]];
    res.items = (k % 2) ? [b, a] : [a, b];
    return res;
  }
  // QA·확장용 핸들(매장 → 브랜드·장르 제휴 매칭 결과를 그대로 볼 수 있게)
  try { window.kdStoreOnline = storeOnlinePick; } catch (eSO) {}
  function storeOnlineRowHtml(it) {
    if (!it) return "";
    var img = String(it.thumb || "").trim();
    if (img && !/^\/api\/img\?/.test(img)) { try { img = optImgUrl(img); } catch (e0) {} }
    var pct = 0;
    if (Number(it.orig) > Number(it.now)) pct = Math.round((Number(it.orig) - Number(it.now)) / Number(it.orig) * 100);
    return '<a class="kdmd-pr kdmd-pa" href="' + esc(safeUrl(it.link)) + '" target="_blank" rel="noopener sponsored"' +
        ' data-track-product="' + esc(String(it.t).slice(0, 120)) + '" data-track-mall="' + esc(it.mall || "제휴몰") + '" data-cta="map_pick"' +
        ' data-track-src="map" data-track-where="map_store_pick" data-kd-pick="' + esc(it.id) + '">' +
        (img ? '<img class="kdmd-pr-img" src="' + esc(img) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.visibility=&#39;hidden&#39;">' : '<span class="kdmd-pr-img"></span>') +
        '<span class="kdmd-pr-b">' +
          '<span class="kdmd-pr-t">' + esc(it.t) + '</span>' +
          '<span class="kdmd-pr-meta"><span class="kdmd-pr-p">' + (pct > 0 ? '<i>' + pct + '%</i>' : '') + fmt(it.now) + '</span>' +
            '<span class="kdmd-pr-at"><span class="kdmd-pr-mall">' + esc(it.mall || "제휴몰") + '</span><i class="kdmd-pr-arr" aria-hidden="true">›</i></span>' +
          '</span>' +
        '</span>' +
      '</a>';
  }

  // ── 지도 → 상품 출구 ───────────────────────────────────────────
  // 핀 → 상세 카드에서 끝나지 않고, 같은 장르 상품 2개를 온라인 몰 최저가로 카드 안에 붙입니다.
  // (상품을 누르면 상품 상세(몰별 최저가), 옆 '최저가 ›'는 제휴 링크로 바로 나갑니다.)
  // 같은 검색어를 다시 쓰면 메모리 캐시를 쓰므로 요청은 검색어당 세션 1회입니다.
  var STORE_SEARCH = {
    gacha: { key: "gacha", cat: "gacha", q: "캡슐토이" },
    kuji: { key: "kuji", cat: "gacha", q: "이치방쿠지" },
    figure: { key: "figure", cat: "figure", q: "피규어" },
    lego: { key: "lego", cat: "lego", q: "레고" },
    card: { key: "card", cat: "card", q: "포켓몬 카드" },
    game: { key: "game", cat: "game", q: "닌텐도 스위치" },
    tech: { key: "tech", cat: "pc", q: "키보드" }
  };
  // 이름에 취급 브랜드가 또렷한 매장은 그 브랜드로 찾습니다.
  // (건담베이스에 잔망루피가, 산리오샵에 베놈 피규어가 뜨던 오매칭 방지 — 2026-12-16)
  // 2026-12-31: 실바니안·라부부·팝마트·먼작귀·귀멸·하이큐·나루토·원신까지 IP를 확장합니다.
  var STORE_NAME_Q = [
    { re: /건담|건프라|프라모델/, q: "건프라", need: /건담|프라모/ },
    { re: /유희왕/, q: "유희왕 카드", need: /유희왕/ },
    { re: /원피스/, q: "원피스 카드", need: /원피스/ },
    { re: /포켓몬/, q: "포켓몬 카드", need: /포켓몬/ },
    { re: /보드게임/, q: "보드게임", need: /보드게임/ },
    { re: /실바니안|sylvanian/i, q: "실바니안", need: /실바니안|sylvanian/i, ok: /실바니안|sylvanian|피규어|인형|하우스|패밀리/i },
    { re: /라부부|labubu/i, q: "라부부", need: /라부부|labubu/i, ok: /라부부|labubu|피규어|인형|키링|블라인드|굿즈/i },
    { re: /팝마트|pop\s*mart/i, q: "팝마트", need: /팝마트|pop\s*mart|스컬판다|몰리|디무|히로노|라부부|크라이베이비/i, ok: /피규어|인형|키링|블라인드|굿즈|스컬판다|몰리|디무|히로노|라부부|크라이베이비/i },
    { re: /먼작귀|치이카와|하치와레/i, q: "치이카와", need: /치이카와|ちいかわ|하치와레|우사기|모몬가|쿠리만쥬|먼작귀/i, ok: /피규어|인형|봉제|마스코트|키링|굿즈|아크릴|스탠드|쿠션|미니어처/i },
    { re: /귀멸|demon\s*slayer/i, q: "귀멸의 칼날 피규어", need: /귀멸|탄지로|네즈코|젠이츠|렌고쿠|무잔/i, ok: /피규어|인형|봉제|마스코트|키링|굿즈|아크릴|스탠드|넨도|피그마|룩업/i },
    { re: /하이큐|haikyuu/i, q: "하이큐 피규어", need: /하이큐|히나타|카게야마|쿠로오/i, ok: /피규어|인형|봉제|마스코트|키링|굿즈|아크릴|스탠드|넨도|피그마|룩업/i },
    { re: /나루토|naruto/i, q: "나루토 피규어", need: /나루토|naruto/i, ok: /피규어|인형|봉제|마스코트|키링|굿즈|아크릴|스탠드|넨도|피그마|룩업/i },
    { re: /원신|genshin/i, q: "원신 피규어", need: /원신|genshin|라이덴|종려|호두|나히다|푸리나/i, ok: /피규어|인형|봉제|마스코트|키링|굿즈|아크릴|스탠드|넨도|피그마|룩업/i },
    { re: /산리오|시나모롤|헬로키티|쿠로미|마이멜로디|포차코|폼폼푸린/, q: "산리오", need: /산리오|시나모롤|헬로키티|쿠로미|마이멜로디|포차코|폼폼푸린|키티/, ok: /피규어|인형|봉제|마스코트|키링|굿즈|아크릴|스탠드|쿠션|미니어처/ },
    { re: /짱구|미피|디즈니|지브리|토토로|카카오프렌즈|라인프렌즈|스누피|피너츠|미니언|세일러문/, q: "캐릭터 굿즈", need: /짱구|미피|디즈니|지브리|토토로|카카오프렌즈|라인프렌즈|스누피|피너츠|미니언|세일러문/, ok: /피규어|인형|봉제|마스코트|키링|굿즈|아크릴|스탠드|쿠션|미니어처/ }
  ];
  var STORE_PROD_MEM = {};    // 검색어 → [상품]
  var STORE_PROD_BY_ID = {};  // 상품 id → 상품
  var STORE_PROD_REQ = {};    // 검색어 → 요청 중 표시
  var STORE_PROD_TIMER = 0;
  var STORE_PROD_WANT = "";

  function storeSearchOf(s) {
    var c = storeCatList(s)[0] || (s && s.cat) || "gacha";
    var base = STORE_SEARCH[c] || STORE_SEARCH.gacha;
    var nm = String((s && s.name) || "");
    for (var i = 0; i < STORE_NAME_Q.length; i++) {
      var h = STORE_NAME_Q[i];
      if (h.re.test(nm)) return { key: base.key, cat: base.cat, q: h.q, need: h.need, ok: h.ok || null, base: base.q };
    }
    return { key: base.key, cat: base.cat, q: base.q, need: null, base: "" };
  }

  // 매장 장르에 맞는 상품만 올립니다. (예: '가챠' 검색이 브랜드명 GOTCHA 때문에 맨투맨을 물어 오는 오탐 방지)
  var STORE_TITLE_OK = {
    gacha: /캡슐|가챠|가샤|ガチャ|ガシャ|블라인드/i,
    kuji: /이치방|제일복권|一番|쿠지|프라이즈/i,
    figure: /피규어|프라모|건프라|건담|넨도|피그마|스케일|フィギュア|모형|피규/i,
    lego: /레고|브릭|LEGO/i,
    card: /카드|TCG|트레이딩|확장팩|부스터|슬리브|부스터박스/i,
    game: /스위치|플레이스테이션|닌텐도|PS4|PS5|엑스박스|게임|타이틀/i,
    tech: /키보드|마우스|모니터|헤드셋|스피커|노트북|데스크/i
  };
  // 취급 품목이 아닌 것(패션·생필품·보관용품·뽑기기계)은 올리지 않습니다. 2026-12-16 오매칭 정리.
  var STORE_TITLE_NO = /맨투맨|스웨트|후드|셔츠|니트|자켓|패딩|팬츠|바지|스니커|운동화|가방|지갑|향수|화장품|립스틱|세제|휴지|샴푸|마스크팩|커피|영양제|비타민|텀블러|이불|커튼|파우치|케이스|보관|수납|정리|거치|스티커|데칼|부품|호환|교체|뽑기공|캡슐볼|캡슐뽑기|뽑기기계|캡슐머신|스펀지캡슐|달걀형|투명볼|목욕놀이|행사용|티슈|키친타월|물티슈|바인더|앨범|파일|우산|그릇|밥그릇|수저|도마|행거|옷걸이|방석|쿠션솜|라면|과자|간식|우유|초콜릿|사탕|생수/i;

  // 상품 2개 고르기: 장르(또는 매장 브랜드)에 정확히 맞는 상품만 남기고,
  // 그중 제휴(구매) 링크가 붙는 상품 → 할인율·사진·가격대(2~25만원) 순으로 고릅니다.
  // 맞는 상품이 1개면 1개만, 0개면 아무것도 올리지 않습니다 — 엉뚱한 상품으로 채우지 않습니다(2026-12-16).
  function storeProdPick(items, sp) {
    var ok = STORE_TITLE_OK[(sp && sp.key) || ""] || null;
    var need = (sp && sp.need) || null;
    if (sp && sp.ok) ok = sp.ok;   // 캐릭터 굿즈샵: 그 브랜드의 굿즈(피규어·인형·키링)만
    var out = [], seen = {};
    for (var i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (!it || !it.id) continue;
      var t = String(it.title || "").trim();
      if (!t) continue;
      if (!(Number(it.now) > 0)) continue;                        // 0원·가격 미확인 제외
      if (!String(it.thumbUrl || it.img || "").trim()) continue;  // 사진 없음 제외
      if (it.soldout || it.soldOut) continue;                     // 품절 제외
      var bu = "";
      try { bu = String((dropBuyTarget(it) || {}).url || ""); } catch (e0) { bu = ""; }
      if (!/^https?:\/\//i.test(bu) && it.url) bu = String(it.url);
      if (!/^https?:\/\//i.test(bu)) continue;                    // 이동 링크 없음 제외
      if (STORE_TITLE_NO.test(t)) continue;                       // 패션·생필품·보관용품 제외
      if (ok && !ok.test(t)) continue;                            // 장르(또는 캐릭터 굿즈) 상품만
      if (need && !need.test(t)) continue;                        // 브랜드 매장: 그 브랜드 상품만
      var dk = t.replace(/\s+/g, " ").slice(0, 26);
      if (seen[dk]) continue;
      seen[dk] = 1;
      out.push(it);
    }
    var scored = out.map(function (it, i) {
      var s = 0;
      try { if (kdHasAffiliateMall(it)) s += 16; } catch (e1) {}
      // '최저가 ›'가 실제 상품 페이지(제휴 포함)로 가는 상품을 먼저 — 쿠팡 검색 결과 페이지는 뒤로.
      try {
        var bu = String((dropBuyTarget(it) || {}).url || "");
        if (/lpweb\.kr|click\.linkprice|linkmoa\.kr|naver\.me|brandconnect|link\.coupang\.com\/re\/|aliexpress\.com\/item/i.test(bu)) s += 26;
        else if (/coupang\.com\/vp\/products/i.test(bu)) s += 18;
        else if (/^https?:\/\//i.test(bu)) s += 8;
      } catch (e3) {}
      if (String(it.thumbUrl || it.img || "").trim()) s += 6;
      try { s += Math.min(discountInfo(it).pct || 0, 50) * 0.5; } catch (e2) {}
      var now = Number(it.now) || 0;
      if (now >= 20000 && now <= 250000) s += 8;
      else if (now < 8000) s -= 10;
      if (it.hot) s += 4;
      return { it: it, s: s, i: i };
    });
    scored.sort(function (a, b) { return (b.s - a.s) || (a.i - b.i); });
    return scored.slice(0, 2).map(function (x) { return x.it; });
  }

  // 온라인 최저가 블록 상태 정리 — 브랜드 제휴 상품(즉시)도 실시간 상품도 없으면 블록을 숨깁니다.
  function kdmdProdsSettle(box) {
    if (!box) return;
    var ld = box.querySelector(".kdmd-prs-load"); if (ld) ld.hidden = true;
    var hasCur = !!(box.querySelector(".kdmd-prs-cur .kdmd-pr"));
    var hasLive = !!(box.querySelector(".kdmd-prs-list .kdmd-pr"));
    // 2027-01-01: 브랜드·장르 제휴 픽(.kdmd-prs-cur)이 떠 있으면 실시간 목록은 접어 '온라인 최저가'를 최대 2줄로 유지합니다.
    var wrap = box.querySelector(".kdmd-prs-list");
    if (wrap) wrap.hidden = hasCur || !hasLive;
    box.hidden = !(hasCur || hasLive);
  }

  function paintStoreProds(box, list, s) {
    if (!box) return;
    var wrap = box.querySelector(".kdmd-prs-list");
    if (!wrap) return;
    // 제휴 픽이 이미 2줄을 채운 매장은 실시간 검색 목록을 겹쳐 그리지 않습니다(4줄 → 2줄).
    if (box.querySelector(".kdmd-prs-cur .kdmd-pr")) { wrap.innerHTML = ""; kdmdProdsSettle(box); return; }
    if (!list || !list.length) { wrap.innerHTML = ""; kdmdProdsSettle(box); return; }
    var rows = "";
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var pct = 0;
      try { pct = discountInfo(it).pct || 0; } catch (e2) { pct = 0; }
      var img = String(it.thumbUrl || it.img || "").trim();
      if (img && !/^\/api\/img\?/.test(img)) { try { img = optImgUrl(img); } catch (e3) {} }
      STORE_PROD_BY_ID[it.id] = it;
      try { rememberItem(it); } catch (e4) {}
      // 2026-12-31: 검색 결과 1곳(쿠팡 검색)만 붙이던 것을 실제 제품명으로 쿠팡·11번가 두 제휴 몰에서
      // 각각 찾아 바로 비교할 수 있게 합니다(가격 순위를 조작하지 않고, 실제 상품가·두 링크만 표시).
      var links = null;
      try { links = kdAffSearchLinks(it.title); } catch (eL) { links = null; }
      var shopLinks = links
        ? '<span class="kdmd-pr-shops">' +
            '<a class="kdmd-pr-shop" href="' + esc(safeUrl(links.coupang)) + '" target="_blank" rel="noopener sponsored" data-track-product="' + esc(String(it.title || "").slice(0, 80)) + '" data-track-mall="쿠팡" data-cta="map_low" data-track-src="map" data-track-where="map_store_live">쿠팡</a>' +
            '<a class="kdmd-pr-shop" href="' + esc(safeUrl(links.eleven)) + '" target="_blank" rel="noopener sponsored" data-track-product="' + esc(String(it.title || "").slice(0, 80)) + '" data-track-mall="11번가" data-cta="map_low" data-track-src="map" data-track-where="map_store_live">11번가</a>' +
          '</span>'
        : '';
      rows += '<div class="kdmd-pr" data-kdmd-prod="' + esc(it.id) + '" role="button" tabindex="0">' +
          (img ? '<img class="kdmd-pr-img" src="' + esc(img) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.visibility=&#39;hidden&#39;">' : '<span class="kdmd-pr-img"></span>') +
          '<div class="kdmd-pr-b">' +
            '<span class="kdmd-pr-t">' + esc(it.title) + '</span>' +
            '<span class="kdmd-pr-meta"><span class="kdmd-pr-p">' + (pct > 0 ? '<i>' + pct + '%</i>' : '') + fmt(it.now) + '</span>' + shopLinks + '</span>' +
          '</div>' +
        '</div>';
    }
    wrap.innerHTML = rows;
    wrap.hidden = false;
    box.hidden = false;
    var ld = box.querySelector(".kdmd-prs-load"); if (ld) ld.hidden = true;
    // 상품이 늦게 붙어 카드가 길어졌을 때만 카드가 화면 안으로 다시 들어오게 맞춥니다(이미 보이면 그대로).
    try { revealDetail(detailEl()); } catch (eRV) {}
  }

  function queueStoreProds(s) {
    var d = detailEl();
    if (!d || !s) return;
    var box = d.querySelector(".kdmd-prs");
    if (!box) return;
    var sp = storeSearchOf(s);
    var mem = STORE_PROD_MEM[sp.q];
    if (mem && mem.length) { paintStoreProds(box, mem, s); return; }
    STORE_PROD_WANT = String(s.id || "");
    if (STORE_PROD_TIMER) clearTimeout(STORE_PROD_TIMER);
    // 핀을 연달아 누를 때 매장마다 요청하지 않도록 220ms 뒤 한 번만 부릅니다.
    STORE_PROD_TIMER = setTimeout(function () {
      STORE_PROD_TIMER = 0;
      var want = STORE_PROD_WANT;
      if (!want) return;
      var cur = detailEl();
      var curBox = cur ? cur.querySelector(".kdmd-prs") : null;
      if (!curBox || curBox.getAttribute("data-store") !== want) return;
      loadStoreProds(sp, 0);
    }, 220);
  }

  // 요청 중에 다른 매장을 눌렀어도, 지금 카드에 떠 있는 매장의 검색어 캐시만 그립니다.
  function paintStoreProdsNow() {
    var c2 = detailEl();
    var b2 = c2 ? c2.querySelector(".kdmd-prs") : null;
    if (!b2) return;
    var curS = storeById(b2.getAttribute("data-store"));
    if (!curS) return;
    var list = STORE_PROD_MEM[storeSearchOf(curS).q];
    if (list && list.length) paintStoreProds(b2, list, curS);
    else kdmdProdsSettle(b2);
  }

  // 검색어 하나당 세션 1회만 부릅니다. 브랜드 매장에서 그 브랜드 상품이 0개면 장르 검색으로 한 번 더 봅니다.
  function loadStoreProds(sp, round, origKey) {
    var key = sp.q;
    if (STORE_PROD_REQ[key]) return;
    var seeded = STORE_PROD_MEM[key];
    if (seeded && seeded.length) { paintStoreProdsNow(); return; }
    STORE_PROD_REQ[key] = 1;
    var done = function (data) {
      STORE_PROD_REQ[key] = 0;
      var picked = storeProdPick(data && data.items, sp);
      if (picked.length) {
        STORE_PROD_MEM[key] = picked;
        // 2027-01-01: 브랜드 검색이 0건이라 장르 검색으로 대신 찾은 경우, 카드가 그 결과를 그릴 수 있게 브랜드 키에도 붙입니다.
        if (origKey && origKey !== key) STORE_PROD_MEM[origKey] = picked;
        paintStoreProdsNow(); return;
      }
      if (sp.need && sp.base && !round) {
        loadStoreProds({ key: sp.key, cat: sp.cat, q: sp.base, need: null }, 1, origKey || key);
        return;
      }
      paintStoreProdsNow();
    };
    // 요청이 실패·0건이면 이 매장의 카드만 정리합니다(다른 매장 카드의 '찾는 중'은 건드리지 않음).
    var settleIfMine = function () {
      try {
        var c3 = detailEl();
        var b3 = c3 ? c3.querySelector(".kdmd-prs") : null;
        if (!b3) return;
        var s3 = storeById(b3.getAttribute("data-store"));
        if (!s3 || storeSearchOf(s3).q !== (origKey || key)) return;
        kdmdProdsSettle(b3);
      } catch (eSt) {}
    };
    try {
      apiSearchJson(sp.q, 1, sp.cat).then(done).catch(function () { STORE_PROD_REQ[key] = 0; settleIfMine(); });
    } catch (e) { STORE_PROD_REQ[key] = 0; settleIfMine(); }
  }
  function openLowestForStore(s) {
    if (!s) return;
    var c = storeCatList(s)[0] || s.cat || "gacha";
    var cat = ({ gacha: "gacha", kuji: "gacha", figure: "figure", lego: "lego", card: "card", game: "game", tech: "pc" })[c] || "gacha";
    // 2027-01-01: 브랜드 최저가 허브(/price/…)가 있는 매장은 실측 최저가 표로 보냅니다.
    var op = null;
    try { op = storeOnlinePick(s); } catch (eOp) { op = null; }
    if (op && op.hub) {
      rtrack("store_lowest", { store: String(s.id || ""), cat: cat, hub: String(op.hub) });
      try { if (window.kdCloseMap) window.kdCloseMap(); } catch (eH) {}
      location.href = op.hub;
      return;
    }
    rtrack("store_lowest", { store: String(s.id || ""), cat: cat });
    try { if (window.kdCloseMap) window.kdCloseMap(); } catch (e) {}
    // /spot/ 정적 페이지의 '○○ 온라인 최저가'와 같은 곳(장르별 온라인 최저가 목록)으로 보냅니다.
    // 검색어를 직접 넣지 않는 이유: '가챠' 검색에는 뽑기공·캡슐볼 같은 용품이 섞여 올라옵니다.
    location.href = "/?cat=" + encodeURIComponent(cat) + "&sort=low";
  }
  function applyDeepRoute() {
    if (ROUTE_DEEP_DONE) return;
    var p = null;
    try { p = new URLSearchParams(location.search); } catch (e) { return; }
    var raw = String(p.get("route") || "").trim();
    ROUTE_DEEP_DONE = true;
    if (!raw) { renderRouteChips(); return; }
    // ?route=gacha:hongdae (테마 코스) · ?route=hongdae (전체 코스 · 옛 링크) · ?route=id1~id2 (내 코스)
    if (raw.indexOf("~") < 0) {
      var parts = raw.split(":");
      var themeId = parts.length > 1 ? parts[0] : "all";
      var placeId = parts.length > 1 ? parts[1] : parts[0];
      var d0 = routeDefFor(themeId, placeId);
      if (d0) {
        applyCourse(d0.id, false);
        rtrack("route_deeplink", { route: d0.id, n: ROUTE.stops.length });
        return;
      }
    }
    var ids = raw.split("~").filter(Boolean), stops = [], seen = {};
    for (var j = 0; j < ids.length && j < ROUTE_MAX_PIN; j++) {
      var s = storeById(ids[j]);
      if (!s || seen[s.id]) continue;
      seen[s.id] = 1;
      stops.push(s);
    }
    if (!stops.length) { renderRouteChips(); return; }
    ROUTE.id = ""; ROUTE.custom = true; ROUTE.on = true; ROUTE.stops = stops;
    ROUTE.label = routeCommonZone(stops) || "내 동선";
    renderRouteChips(); renderRoutePanel(); drawRoute(); fitRoute();
    scrollRouteMap();
    rtrack("route_deeplink", { route: "custom", n: stops.length });
  }
  function wireRoute() {
    var themes = $("kdRouteThemes");
    if (themes) themes.addEventListener("click", function (e) {
      var b = e.target.closest("[data-route-theme]");
      if (!b) return;
      var id = b.getAttribute("data-route-theme");
      setRouteTheme(id);
      rtrack("route_theme", { theme: id });
    });
    var chips = $("kdRouteChips");
    if (chips) chips.addEventListener("click", function (e) {
      var b = e.target.closest("[data-course]");
      if (!b) return;
      var id = b.getAttribute("data-course");
      if (id === "custom") startCustomRoute();
      else applyCourse(id, true);
    });
    var share = $("kdRouteShare");
    if (share) share.addEventListener("click", shareRoute);
    var opt = $("kdRouteOpt");
    if (opt) opt.addEventListener("click", function () {
      if (!ROUTE.custom || ROUTE.stops.length < 2) return;
      ROUTE.stops = orderNN(ROUTE.stops, true);
      renderRoutePanel(); drawRoute(); fitRoute();
      rtoast("걷기 좋은 순서로 다시 이었어요");
    });
    var clr = $("kdRouteClear");
    if (clr) clr.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); clearRouteKeepView(); });
    var allClr = $("kdMapAllClear");
    if (allClr) allClr.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); clearRouteKeepView(); });
    wireMyRoute();
    var list = $("kdRouteList");
    if (list) list.addEventListener("click", function (e) {
      var x = e.target.closest("[data-route-x]");
      if (x) { e.preventDefault(); e.stopPropagation(); routeRemove(x.getAttribute("data-route-x")); return; }
      var row = e.target.closest("[data-route-go]");
      if (row) selectStore(row.getAttribute("data-route-go"), "map");
    });
  }
  var maplibreState = 0; // 0 대기 · 1 로딩 중 · 2 준비됨 · 3 실패
  var maplibreFailedAt = 0;   // 실패로 굳히지 않고 잠시 뒤 다시 받아 봅니다
  var drawTimer = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function mapLink(kind, s) {
    var name = String(s.name || "").trim();
    var addr = String(s.addr || "").trim();
    var area = String(s.area || "").trim();
    // 네이버지도는 '매장명 + 도로명주소'를 한 검색어로 넣으면 '조건에 맞는 업체가 없습니다'로 끝납니다.
    // 도로명주소만 넣으면 주소 핀이 정확히 찍히고(주소의 장소 목록까지 보임), 주소가 없을 때만 매장명+지역으로 찾습니다.
    // (카카오맵은 주소를 자동 재분석하므로 기존처럼 '매장명 + 주소'를 씁니다.)
    // 2026-12-22 QA: 네이버지도도 '매장명 + 주소'로 검색해 매장을 특정할 수 있게 합니다(주소만 넣으면 동·도로명 중심점으로만 이동).
    var qn = kind === "n" ? ((name + " " + (addr || area)).trim()) : (name + " " + addr);
    var q = encodeURIComponent(qn.trim());
    return kind === "n" ? "https://map.naver.com/p/search/" + q : "https://map.kakao.com/link/search/" + q;
  }
  function qflat(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/[\s·\-\.,()\/·]/g, "");
  }
  // 상단 검색창 문구로 매장을 찾습니다(매장명·지역·주소·장르·설명).
  function storeMatchesQuery(s, q) {
    if (!q) return true;
    var catWords = storeCatList(s).map(function (c) { return (CAT_LABEL[c] || "") + " " + c; }).join(" ");
    var hay = qflat([s.name, s.addr, s.place, s.desc, s.area, s.zone, s.tel, CAT_LABEL[s.cat] || "", s.cat || "", catWords].join(" "));
    var tokens = String(q).toLowerCase().split(/\s+/).map(qflat).filter(Boolean);
    if (!tokens.length) return true;
    for (var i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return false;
    return true;
  }
  // 장르 필터: cat 값 + 이름·설명·장소·메모의 단서로도 매칭합니다.
  function storeText(s) { return [s.name, s.desc, s.place, s.note].join(" "); }
  function catMatch(s, cat) {
    if (cat === "all") return true;
    var cs = storeCatList(s);
    if (cs.indexOf(cat) >= 0) return true;
    // cats 배열이 없는 매장도 이름·설명에 단서가 있으면 쿠지·전자기기로 찾아 줍니다(기존 동작 유지).
    if (cat === "kuji") return s.cat === "kuji" || KUJI_RE.test(storeText(s));
    // 2026-12-12 QA(항목 25): 건담베이스 고양점처럼 소개글에 '일렉트로마트 옆'이라고 적힌 피규어
    // 매장이 전자기기로 분류되던 문제 — 전자기기는 분류값이 있거나 이름 자체가 전자상가일 때만.
    if (cat === "tech") return s.cat === "tech" || TECH_NAME_RE.test(String(s.name || ""));
    // 2026-12-12 QA(항목 25): 카지노·홀덤·포커 용품점은 트레이딩 카드 매장이 아닙니다.
    if (cat === "card") return s.cat === "card" && !CASINO_SUPPLY_RE.test(String(s.name || "") + " " + String(s.desc || ""));
    return false;
  }
  // 상세 카드·목록 카드의 장르 줄: 여러 장르면 "피규어·건프라 · 쿠지"처럼 모두 적습니다.
  function catLabelText(s) {
    return storeCatList(s).map(function (c) { return CAT_LABEL[c] || ""; }).filter(Boolean).join(" · ");
  }
  // 2027-01-01: 지도 기본 목록은 KST 날짜(YYYY-MM-DD) 시드로 매일 새로 섞습니다.
  //   data/stores.json 이 시·도 가나다순(강원→경기→…)이라 그대로 쓰면 첫 화면이 늘 '강원 강릉' 매장으로 시작했습니다.
  //   검색어·지역/동네/장르 필터를 직접 고른 뒤에는 원래 순서(검색 결과·고른 지역 안 데이터 순)를 그대로 씁니다.
  var MAP_ORDER_DAY = "", MAP_ORDER = null;
  function mapDefaultShuffled() {
    var day = kdKstDay();
    if (!MAP_ORDER || MAP_ORDER_DAY !== day || MAP_ORDER.length !== STORES.length) {
      MAP_ORDER_DAY = day;
      MAP_ORDER = soShuffle(STORES, "maplist:" + day);
    }
    return MAP_ORDER;
  }
  function visibleStores() {
    var isDefault = !state.query && state.region === "전체" && state.zone === "전체" && state.cat === "all";
    var base = isDefault ? mapDefaultShuffled() : STORES;
    return base.filter(function (s) {
      if (!storeMatchesQuery(s, state.query)) return false;
      if (state.region !== "전체" && s.area !== state.region) return false;
      if (state.zone !== "전체" && (s.zone || s.area) !== state.zone) return false;
      return catMatch(s, state.cat);
    });
  }

  function zonesFor(area) {
    var seen = {}, out = [];
    STORES.forEach(function (s) {
      if (area !== "전체" && s.area !== area) return;
      var z = s.zone || s.area;
      if (!seen[z]) { seen[z] = 1; out.push(z); }
    });
    return out;
  }

  // 시·도 칩은 매장이 많은 순(선택된 장르 기준), ‘전체’는 항상 맨 앞.
  function regionOrder() {
    var counts = {};
    STORES.forEach(function (s) {
      if (!catMatch(s, state.cat)) return;
      counts[s.area] = (counts[s.area] || 0) + 1;
    });
    return REGIONS.filter(function (n) { return n !== "전체"; }).sort(function (a, b) {
      var d = (counts[b] || 0) - (counts[a] || 0);
      return d !== 0 ? d : REGIONS.indexOf(a) - REGIONS.indexOf(b);
    });
  }

  // 세부 동네 칩도 해당 시·도(및 장르) 안에서 매장이 많은 순으로 내림차순.
  function zoneOrder(area) {
    var counts = {};
    STORES.forEach(function (s) {
      if (area !== "전체" && s.area !== area) return;
      if (!catMatch(s, state.cat)) return;
      var z = s.zone || s.area;
      counts[z] = (counts[z] || 0) + 1;
    });
    return zonesFor(area).slice().sort(function (a, b) {
      return (counts[b] || 0) - (counts[a] || 0);
    });
  }

  function renderFilters() {
    var r = $("kdMapRegions");
    if (r) {
      r.innerHTML = ["전체"].concat(regionOrder()).map(function (name) {
        return '<button type="button" class="kdmap-f' + (state.region === name ? " on" : "") + '" data-region="' + esc(name) + '">' + esc(name) + "</button>";
      }).join("");
    }
    var z = $("kdMapZones");
    if (z) {
      var zones = state.region === "전체" ? [] : zoneOrder(state.region);
      if (zones.length > 1) {
        z.hidden = false;
        z.innerHTML = ["전체"].concat(zones).map(function (name) {
          return '<button type="button" class="kdmap-f zone' + (state.zone === name ? " on" : "") + '" data-zone="' + esc(name) + '">' + esc(name) + "</button>";
        }).join("");
      } else {
        z.hidden = true;
        z.innerHTML = "";
      }
    }
    var c = $("kdMapCats");
    if (c) {
      // 장르 색 점은 지도 핀 색과 같은 CAT_COLOR — 따로 설명 없이 바로 읽히는 범례입니다.
      c.innerHTML = CATS.map(function (pair) {
        var dot = pair[0] === "all" ? "" :
          '<i class="kdmap-dot" style="--c:' + esc(CAT_COLOR[pair[0]] || "#6b7280") + '" aria-hidden="true"></i>';
        return '<button type="button" class="kdmap-f cat' + (state.cat === pair[0] ? " on" : "") + '" data-mcat="' + esc(pair[0]) + '">' + dot + esc(pair[1]) + "</button>";
      }).join("");
    }
  }

  function cardHtml(s) {
    // 2027-01-01: 브랜드 최저가 허브(/price/…)가 있는 매장은 버튼 문구도 그 허브에 맞춥니다.
    var opCard = null;
    try { opCard = storeOnlinePick(s); } catch (eOpC) { opCard = null; }
    var lowText = (opCard && opCard.hub) ? (opCard.hubLabel + ' 보기') : (lowestLabel(s) + ' 온라인 최저가 보기');
    return '<article class="kdm-card' + (state.selected === s.id ? " on" : "") + '" data-store="' + esc(s.id) + '">' +
      '<div class="kdm-top"><span class="kdm-dot ' + esc(s.cat) + '"></span><div>' +
        '<div class="kdm-name">' + esc(s.name) + '</div>' +
        '<div class="kdm-tags">' + esc(catLabelText(s)) + " · " + esc(s.area) + (s.zone && s.zone !== s.area ? " " + esc(s.zone) : "") + '</div>' +
      '</div></div>' +
      '<p class="kdm-desc">' + esc(s.desc) + '</p>' +
      '<div class="kdm-info">' +
        '<span><b>위치</b>' + esc(s.addr) + (s.place ? " · " + esc(s.place) : "") + '</span>' +
        '<span><b>영업</b>' + esc(s.hours || "방문 전 확인") + (s.tel ? " · " + esc(s.tel) : "") + '</span>' +
      '</div>' +
      '<div class="kdm-acts">' +
        '<a href="' + esc(mapLink("n", s)) + '" target="_blank" rel="noopener" data-track-product="' + esc(String(s.name || "").slice(0, 80)) + '" data-track-mall="네이버지도" data-cta="map_naver" data-track-src="map" data-track-where="map_list">네이버지도</a>' +
        '<a href="' + esc(mapLink("k", s)) + '" target="_blank" rel="noopener" data-track-product="' + esc(String(s.name || "").slice(0, 80)) + '" data-track-mall="카카오맵" data-cta="map_kakao" data-track-src="map" data-track-where="map_list">카카오맵</a>' +
        '<button type="button" data-focus="' + esc(s.id) + '">지도에서 보기</button>' +
      '</div>' +
      '<button type="button" class="kdm-low" data-kdmlow="' + esc(s.id) + '">' +
        esc(lowText) + '<span class="ar" aria-hidden="true">→</span>' +
      '</button>' +
    '</article>';
  }

  function kdAdCardHtml(ad) {
    if (!ad) return "";
    var now = Number(ad.now) || 0;
    var orig = Number(ad.orig) || 0;
    var pct = orig > now ? Math.round((1 - now / orig) * 100) : 0;
    return '<article class="kdm-card kdm-ad" aria-label="광고">' +
      '<div class="kd-ad-head"><span class="kd-ad-badge">AD</span><span class="kd-ad-note">제휴 상품</span></div>' +
      '<div class="kdm-name">' + esc(ad.title) + '</div>' +
      '<div class="kd-ad-price">' + (pct ? '<b>' + pct + '%</b> ' : '') + now.toLocaleString("ko-KR") + '원' +
        (orig > now ? ' <s>' + orig.toLocaleString("ko-KR") + '원</s>' : '') + '</div>' +
      '<div class="kdm-acts"><a class="kdm-primary" href="' + esc(ad.url) + '" target="_blank" rel="noopener sponsored">최저가 보기</a></div>' +
    '</article>';
  }

  var mapAdCache = { key: "", list: null };

  function renderList() {
    var list = visibleStores();
    state.listTotal = list.length;
    // 고른 매장은 목록에서도 항상 맨 위에 강조해 둡니다.
    if (state.selected) {
      var si = -1;
      for (var si2 = 0; si2 < list.length; si2++) if (list[si2].id === state.selected) { si = si2; break; }
      if (si > 0) list.unshift(list.splice(si, 1)[0]);
    }
    var shown = list.slice(0, state.listShown);
    var box = $("kdMapList");
    if (box) {
      var parts = shown.map(cardHtml);
      // 매장 5곳마다 제휴 AD 1칸씩 — '매장 더 보기'로 목록이 늘어도 끝까지 이어집니다.
      try {
        var adEvery = 5;
        var needAds = Math.min(48, Math.ceil(list.length / adEvery));
        var adKey = state.region + "|" + state.zone + "|" + state.cat + "|" + state.query + "|" + ((window.kdFemaleMode && window.kdFemaleMode()) ? "female" : "male");
        if (mapAdCache.key !== adKey) { mapAdCache = { key: adKey, list: null }; }
        if (needAds > 0 && !mapAdCache.list && typeof window.adCardsFor === "function") {
          // 필터가 바뀜 때만 AD 풀을 한 번 만듭니다(더 보기·매장 선택 때는 재사용).
          mapAdCache.list = window.adCardsFor(list.slice(0, 240), needAds) || [];
        }
        var ads = mapAdCache.list || [];
        if (ads.length) {
          var withAds = [];
          var adIdx = 0;
          for (var ci = 0; ci < parts.length; ci++) {
            withAds.push(parts[ci]);
            var pos = ci + 1;
            if (pos % adEvery === 0 && ads[adIdx]) {
              withAds.push(kdAdCardHtml(ads[adIdx]));
              adIdx += 1;
            }
          }
          parts = withAds;
        }
      } catch (eAd) {}
      var box2 = box;
      box2.innerHTML = parts.join("") || ('<div class="empty-box">' + (!STORES.length ? "매장 정보를 불러오는 중이에요 · 잠시만 기다려 주세요." : state.query ? "‘" + esc(state.query) + "’에 맞는 매장이 없어요. 다른 이름·지역으로 찾아보세요." : "조건에 맞는 매장이 없어요. 다른 지역·장르를 눌러 보세요.") + '</div>');
    }
    var more = $("kdMapMore");
    if (more) {
      var left = Math.max(0, list.length - shown.length);
      more.hidden = left === 0;
      more.textContent = "매장 더 보기 (" + left + "곳)";
    }
    var cnt = $("kdMapCount");
    // 매장 수는 항상 세 자리 콤마로 표시합니다(2026-12-09).
    // 2026-12-10: 실제 data/stores.json 을 읽었을 때만 숫자를 바꿉니다 — 내장 폴백(70곳)이 화면에 새지 않게.
    if (cnt && STORES_FROM_JSON) cnt.textContent = Number(list.length || 0).toLocaleString("ko-KR");
    // 헤더 지역 문구: 존 > 지역 > 전국 순으로 고른 필터를 그대로 보여 줍니다(2026-12-09).
    var scope = $("kdMapScope");
    if (scope) {
      var zoneSel = state.zone && state.zone !== "전체" ? String(state.zone) : "";
      var regionSel = state.region && state.region !== "전체" ? String(state.region) : "";
      scope.textContent = zoneSel || regionSel || "전국";
    }
    var meta = $("kdMapMeta");
    if (meta) {
      var farN = list.filter(function (s) { return isFar(s); }).length;
      meta.textContent = !STORES.length ? "매장 정보를 불러오는 중이에요"
        : !list.length ? "조건에 맞는 매장이 없습니다"
        : farN && state.region === "전체" ? "핀을 누르면 매장 정보가 바로 열려요 · 현재 화면 밖 " + farN + "곳은 아래 목록에서"
        : "핀을 누르면 매장 정보가 바로 열려요";
    }
  }

  var maplibreWaiters = [];
  function ensureMapLibre(cb) {
    if (window.maplibregl && window.maplibregl.Map) return cb(true);
    // 느린 회선에서 9초 안에 라이브러리를 못 받았다고 영구 실패로 굳히면,
    // 그 뒤로는 지도를 아예 못 그립니다(QA: 베이지 빈 지도). 15초 쿨다운 뒤 다시 시도합니다.
    if (maplibreState === 3) {
      if (Date.now() - maplibreFailedAt < 15000) return cb(false);
      maplibreState = 0;
    }
    // 이미 받는 중이면(홈 유휴 프리로드 등) 줄을 서고, 끝날 때 한꺼번에 깨웁니다(중복 다운로드 방지).
    if (maplibreState === 1) { if (cb) maplibreWaiters.push(cb); return; }
    maplibreState = 1;
    if (cb) maplibreWaiters.push(cb);
    var done = false;
    var finish = function (ok) {
      if (done) return;
      done = true;
      maplibreState = ok ? 2 : 3;
      if (!ok) maplibreFailedAt = Date.now();
      var ws = maplibreWaiters.splice(0);
      ws.forEach(function (fn) { try { fn(ok); } catch (e) {} });
    };
    try {
      var css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css";
      document.head.appendChild(css);
      var lib = document.createElement("script");
      lib.src = "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js";
      lib.async = true;
      lib.onload = function () {
        finish(!!(window.maplibregl && window.maplibregl.Map));
        // 타임아웃으로 이미 '실패'가 됐어도, 뒤늦게 도착한 라이브러리로 지도를 그립니다(새로고침 없이 복구).
        if (window.maplibregl && window.maplibregl.Map && window.__kdMapMode && !state.map) {
          maplibreState = 2; maplibreFailedAt = 0;
          try { var cvL = $("kdMapCanvas"); if (cvL) cvL.innerHTML = ""; } catch (eCvL) {}
          try {
            if (buildMap()) { state.ready = true; applyFilters(true); resizeMapSoon(); }
          } catch (eLate) {}
        }
      };
      lib.onerror = function () { finish(false); };
      document.head.appendChild(lib);
    } catch (e) {
      finish(false);
    }
    setTimeout(function () { finish(!!(window.maplibregl && window.maplibregl.Map)); }, 9000);
  }

  function isDark() { return document.documentElement.getAttribute("data-theme") === "dark"; }

  // 타일: OpenFreeMap 무료 벡터 스타일(API 키 불필요).
  // 라이트는 바다·강·공원·건물·도로·지하철·상세 지명이 꽉 찬 bright(풀디테일),
  // 다크는 dark를 불러온 뒤 tuneDarkStyle()로 애플 지도 다크 톤(네이비 배경·선명한 도로·밝은 라벨)으로 보정합니다.
  // OSM 원본은 'Seoul 서울'처럼 로마자+한글 지명이 겹쳐 나와서, koreanizeStyle()로 한글만 남깁니다.
  function styleUrlFor(dark) {
    return dark ? "https://tiles.openfreemap.org/styles/dark" : "https://tiles.openfreemap.org/styles/bright";
  }

  // 다크 스타일의 기본값은 배경·도로·지명이 거의 검정이라 한강·도로·도시 이름이 묻힙니다.
  // 애플 지도 다크처럼 깊은 네이비-차콜 배경 + 파란 물 + 초록 공원 + 밝은 라벨로 레이어를 직접 보정합니다.
  function tuneDarkStyle(map) {
    if (!map || !isDark()) return 0;
    var n = 0;
    var set = function (id, prop, val) {
      // 스타일에 없는 레이어(예: 다크 스타일의 waterway)를 만지면 MapLibre가 콘솔에 오류를 찍습니다.
      try { if (!map.getLayer(id)) return; map.setPaintProperty(id, prop, val); n++; } catch (e) {}
    };
    // 배경·땅·물·공원
    set("background", "background-color", "#1b2332");
    set("water", "fill-color", "#142d4c");
    set("waterway", "line-color", "#142d4c");
    set("water_name", "text-color", "#cfe3ff");
    set("water_name", "text-halo-color", "#0b1220");
    set("landuse_residential", "fill-color", "#1f2734");
    set("landuse_residential", "fill-opacity", 0.55);
    set("landuse_park", "fill-color", "#1b332b");
    set("landcover_wood", "fill-color", "#1b332b");
    set("building", "fill-color", "#242e3d");
    set("building", "fill-outline-color", "#2d3949");
    set("aeroway-area", "fill-color", "#222c3a");
    set("aeroway-runway", "line-color", "#3a465a");
    set("aeroway-taxiway", "line-color", "#303b4c");
    set("road_area_pier", "fill-color", "#1f2937");
    set("road_pier", "line-color", "#1f2937");
    // 도로망 — 작은 길부터 간선·고속도로까지 단계별로 선명하게
    set("highway_path", "line-color", "#475569");
    set("highway_minor", "line-color", "#334155");
    set("highway_major_subtle", "line-color", "#3b4a60");
    set("highway_major_casing", "line-color", "rgba(120,140,165,0.35)");
    set("highway_major_inner", "line-color", "#475569");
    set("highway_motorway_subtle", "line-color", "#475569");
    set("highway_motorway_casing", "line-color", "rgba(140,162,188,0.42)");
    set("highway_motorway_inner", "line-color", "#52647e");
    // 철도·행정 경계
    set("railway_transit", "line-color", "#93b4dc");
    set("railway_transit_dashline", "line-color", "#1b2332");
    set("railway_minor", "line-color", "#6d86a6");
    set("railway_minor_dashline", "line-color", "#1b2332");
    set("railway", "line-color", "#7f98b8");
    set("railway_dashline", "line-color", "#1b2332");
    set("boundary_state", "line-color", "#42536a");
    set("boundary_country_z0-4", "line-color", "#4a5c74");
    set("boundary_country_z5-", "line-color", "#4a5c74");
    // 지명·도로명 라벨 — 밝은 화이트-그레이 + 어두운 halo
    var placeIds = ["place_other", "place_suburb", "place_village", "place_town", "place_city", "place_state", "place_country_other", "place_country_minor"];
    for (var i = 0; i < placeIds.length; i++) {
      set(placeIds[i], "text-color", "#e5e7eb");
      set(placeIds[i], "text-halo-color", "#111827");
      set(placeIds[i], "text-halo-width", 1.3);
    }
    set("place_city_large", "text-color", "#f1f5f9");
    set("place_city_large", "text-halo-color", "#111827");
    set("place_city_large", "text-halo-width", 1.5);
    set("place_country_major", "text-color", "#f1f5f9");
    set("place_country_major", "text-halo-color", "#111827");
    set("place_country_major", "text-halo-width", 1.5);
    set("highway_name_other", "text-color", "#cbd5e1");
    set("highway_name_other", "text-halo-color", "#111827");
    set("highway_name_motorway", "text-color", "#dbe4f0");
    set("highway_name_motorway", "text-halo-color", "#111827");
    return n;
  }

  // 오픈프리맵 dark 스타일은 레이어가 47개뿐이라 지하철역(poi) 레이어가 아예 없고,
  // 지하철 노선(transportation class=transit)도 z16부터 회색 3px로만 그려져 사실상 보이지 않습니다.
  // bright 스타일과 같은 벡터 타일·글리프를 쓰므로, 역 아이콘·이름·노선 레이어만 직접 얹습니다.
  var KD_POINT_FILTER = ["match", ["geometry-type"], ["Point", "MultiPoint"], true, false];
  var KD_STATION_CLASS = ["match", ["get", "class"], ["railway", "subway", "rail", "light_rail", "tram_stop", "halt", "station", "monorail"], true, false];
  var KD_KO_NAME = ["coalesce", ["get", "name:ko"], ["get", "name"], ["get", "name:latin"]];

  function ensureTransitLayers(map) {
    if (!map || !isDark()) return 0;
    if (map.getLayer("kd_subway_line") && map.getLayer("kd_station_label")) return 0;
    var n = 0;
    // before: 그 레이어 '앞'(아래)에 넣습니다. MapLibre는 스타일 배열의 앞쪽 심볼에 배치 우선권을 주므로,
    // 역명은 도로명(highway_name_*)보다 먼저 배치되게 넣어야 이름이 잘리지 않습니다.
    var add = function (layer, before) {
      try {
        if (map.getLayer(layer.id)) return;
        map.addLayer(layer, before && map.getLayer(before) ? before : undefined);
        n++;
      } catch (e) {}
    };
    // 1) 지하철 노선 — 지하 구간(class=transit)까지 z10부터 밝은 파랑으로
    add({
      id: "kd_subway_line",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 10,
      filter: ["all",
        ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
        ["any",
          ["match", ["get", "class"], ["transit", "subway", "light_rail"], true, false],
          ["all", ["==", ["get", "class"], "rail"], ["!", ["has", "service"]]]
        ]
      ],
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#8fb4ea",
        "line-opacity": 0.92,
        "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 10, 0.8, 13, 1.5, 16, 2.8, 19, 4.6]
      }
    });
    // 2) 역 아이콘 — 스프라이트 PNG는 밝은 지도용 색이라 다크에서 묻히므로 원형 점으로 직접 그립니다.
    add({
      id: "kd_station_ring",
      type: "circle",
      source: "openmaptiles",
      "source-layer": "poi",
      minzoom: 11,
      filter: ["all", KD_POINT_FILTER, KD_STATION_CLASS],
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 2.4, 14, 4.6, 17, 7],
        "circle-color": "#0b1220",
        "circle-opacity": 0.92
      }
    });
    add({
      id: "kd_station_dot",
      type: "circle",
      source: "openmaptiles",
      "source-layer": "poi",
      minzoom: 11,
      filter: ["all", KD_POINT_FILTER, KD_STATION_CLASS],
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 1.3, 14, 2.8, 17, 4.4],
        "circle-color": "#f8fafc"
      }
    });
    // 3) 역 이름 — z12부터 주요역(rank≤2), z14부터 모든 역
    var labelBefore = map.getLayer("highway_name_other") ? "highway_name_other" : undefined;
    add({
      id: "kd_station_label_major",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "poi",
      minzoom: 12,
      maxzoom: 14,
      filter: ["all", KD_POINT_FILTER, KD_STATION_CLASS, ["<=", ["coalesce", ["get", "rank"], 9], 2]],
      layout: {
        "text-field": KD_KO_NAME,
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 12, 10.5, 14, 11.5],
        "text-anchor": "top",
        "text-offset": [0, 0.75],
        "text-max-width": 7,
        "text-padding": 3,
        "text-allow-overlap": false,
        "symbol-sort-key": ["coalesce", ["get", "rank"], 9]
      },
      paint: {
        "text-color": "#eaf1ff",
        "text-halo-color": "#0b1220",
        "text-halo-width": 1.7,
        "text-halo-blur": 0.4
      }
    }, labelBefore);
    add({
      id: "kd_station_label",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "poi",
      minzoom: 14,
      filter: ["all", KD_POINT_FILTER, KD_STATION_CLASS],
      layout: {
        "text-field": KD_KO_NAME,
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 14, 11.5, 17, 12.5, 19, 13.5],
        "text-anchor": "top",
        "text-offset": [0, 0.8],
        "text-max-width": 7,
        "text-padding": 2,
        "text-allow-overlap": false,
        "symbol-sort-key": ["coalesce", ["get", "rank"], 9]
      },
      paint: {
        "text-color": "#eaf1ff",
        "text-halo-color": "#0b1220",
        "text-halo-width": 1.7,
        "text-halo-blur": 0.4
      }
    }, labelBefore);
    return n;
  }

  // 대한민국만 보여 주는 지도이므로 지명 라벨을 한글(name:ko → name) 우선으로 바꿉니다.
  function koreanizeStyle(map) {
    var style = null;
    try { style = map.getStyle(); } catch (e) { return; }
    if (!style || !style.layers) return;
    var koName = ["coalesce", ["get", "name:ko"], ["get", "name"], ["get", "name:latin"]];
    var koShape = JSON.stringify(koName);
    var changed = 0;
    for (var i = 0; i < style.layers.length; i++) {
      var l = style.layers[i];
      if (!l || l.type !== "symbol" || !l.layout || !l.layout["text-field"]) continue;
      var shape = "";
      try { shape = JSON.stringify(l.layout["text-field"]); } catch (e2) { continue; }
      if (shape.indexOf("name") < 0) continue;      // 도로 번호(1·23) 표지는 그대로 둡니다.
      if (String(l.id).indexOf("shield") >= 0) continue;
      if (shape === koShape) continue;              // 이미 바꾼 레이어는 다시 건드리지 않습니다(무한 루프 방지).
      try { map.setLayoutProperty(l.id, "text-field", koName); changed++; } catch (e3) {}
    }
    return changed;
  }

  // setStyle(다크↔라이트) 직후에는 style.load가 늦게 오는 경우가 있어 styledata에서도 한 번 더 맞춥니다.
  function patchLabelsSoon(map) {
    if (!map) return;
    if (map.__kdLabelTimer) clearTimeout(map.__kdLabelTimer);
    map.__kdLabelTimer = setTimeout(function () {
      map.__kdLabelTimer = 0;
      ensureStoreLayers(map);   // 테마 전환으로 스타일이 갈아 끼워져도 핀 레이어는 다시 얹습니다.
      try { ensureRouteLayers(map); } catch (eRL2) {}
      refreshSelectedPin();
      ensureTransitLayers(map);
      koreanizeStyle(map);
      tuneDarkStyle(map);   // styledata가 여러 번 와도 같은 값을 다시 쓸 뿐이라 안전합니다.
    }, 80);
  }

  function buildMap() {
    if (state.map) return true;
    var el = $("kdMapCanvas");
    if (!el || !window.maplibregl) return false;
    el.innerHTML = "";
    var map = null;
    try {
      map = new maplibregl.Map({
        container: el,
        style: styleUrlFor(isDark()),
        center: [126.99, 37.532],
        zoom: 11,
        minZoom: 6, maxZoom: 19,
        // 대한민국 범위만 — 해외 타일 로딩·과도한 패닝 렉 방지
        maxBounds: [[124.5, 33.0], [131.9, 38.9]],
        attributionControl: { compact: true },
        dragRotate: false, pitchWithRotate: false, touchPitch: false,
        scrollZoom: false, renderWorldCopies: false, fadeDuration: 120
      });
    } catch (e) { return false; }
    map.on("style.load", function () {
      // setStyle(테마 전환) 뒤에는 이미지·레이어가 초기화되므로 핀 이미지부터 다시 등록합니다.
      try { clearTimeout(map.__kdWatchdog); } catch (eW0) {}
      map.__kdPinImages = false;
      ensurePinImages(map);
      ensureStoreLayers(map);
      map.__kdRouteImages = false;
      try { ensureRouteLayers(map); } catch (eRL) {}
      refreshSelectedPin(true);
      ensureTransitLayers(map);
      koreanizeStyle(map);
      tuneDarkStyle(map);
      patchLabelsSoon(map);
    });
    map.on("styledata", function () { patchLabelsSoon(map); });
    // 스타일·벡터 타일이 막히면 배경색만 남는 '베이지 빈 지도'가 됩니다.
    // 스타일은 9초 감시로, 타일은 오류 횟수로 감지해 OSM 래스터 폴백으로 갈아 끼웁니다.
    armMapWatchdog(map);
    map.on("error", function (ev) {
      if (map.__kdRaster) return;
      var sid = String((ev && ev.sourceId) || "");
      var er = (ev && ev.error) || {};
      var st = Number(er.status || er.statusCode || 0);
      var isTile = sid === "openmaptiles" || sid === "ne2_shaded";
      if (!isTile && !(st >= 400)) return;
      map.__kdTileErrs = (map.__kdTileErrs || 0) + 1;
      if (map.__kdTileErrs >= 4) useRasterFallback(map);
    });
    try { map.addControl(new maplibregl.NavigationControl({ showCompass: false, showZoom: true }), "bottom-right"); } catch (e4) {}
    // 핀·묶음 클릭(벡터 레이어) — 매장은 상세 카드, 묶음은 그 일대를 확대합니다.
    map.on("click", "kd_pin", function (e) {
      var f = e.features && e.features[0];
      if (f && f.properties && f.properties.id) selectStore(f.properties.id, "map");
    });
    // 묶음(클러스터) 숫자를 누르면 그 일대를 확대합니다.
    // 숫자는 별도 symbol 레이어(kd_cluster_count)라 두 레이어 모두에 클릭을 연결합니다.
    // MapLibre 최신 버전은 getClusterExpansionZoom 이 콜백 대신 Promise 를 돌려주기도 해서
    // 두 방식 모두 받고, 300ms 안에 응답이 없으면 바로 2.5단계 확대하는 폴백을 둡니다.
    function kdZoomCluster(e) {
      var f = e.features && e.features[0];
      if (!f) return;
      var p = f.properties || {};
      var c = (f.geometry && f.geometry.coordinates) || [126.99, 37.532];
      var cur = 0;
      try { cur = Number(map.getZoom()) || 0; } catch (e0) {}
      var done = false;
      var zoomTo = function (z) {
        if (done) return;
        done = true;
        var target = Math.min(17, Math.max(Number(z) || 0, cur + 2));
        try { map.easeTo({ center: c, zoom: target, duration: 360 }); } catch (e2) {}
      };
      var fallback = function () { zoomTo(cur + 2.5); };
      var timer = setTimeout(function () { fallback(); }, 300);
      var src = null;
      try { src = map.getSource(STORE_SRC); } catch (e1) {}
      var cid = p.cluster_id != null ? p.cluster_id : p.clusterId;
      if (src && cid != null && typeof src.getClusterExpansionZoom === "function") {
        try {
          var ret = src.getClusterExpansionZoom(cid, function (err, z) {
            clearTimeout(timer);
            if (err) fallback(); else zoomTo(z);
          });
          if (ret && typeof ret.then === "function") {
            ret.then(function (z) { clearTimeout(timer); zoomTo(z); },
                     function () { clearTimeout(timer); fallback(); });
          }
        } catch (e3) { clearTimeout(timer); fallback(); }
      } else {
        clearTimeout(timer);
        fallback();
      }
      if (state.selected) closeDetail();
    }
    map.on("click", "kd_cluster", kdZoomCluster);
    map.on("click", "kd_cluster_count", kdZoomCluster);
    ["kd_pin", "kd_cluster", "kd_cluster_count"].forEach(function (id) {
      map.on("mouseenter", id, function () { try { map.getCanvas().style.cursor = "pointer"; } catch (e1) {} });
      map.on("mouseleave", id, function () { try { map.getCanvas().style.cursor = ""; } catch (e2) {} });
    });
    // 지도 빈 곳을 누르면 선택한 매장 상세 카드를 닫습니다(핀·묶음을 눌렀을 때는 그대로).
    map.on("click", function (e) {
      var hit = null;
      try { hit = map.queryRenderedFeatures(e.point, { layers: ["kd_pin", "kd_cluster", "kd_cluster_count"] }); } catch (e0) {}
      if (hit && hit.length) return;
      if (state.selected) closeDetail();
    });
    state.map = map;
    try { window.kdMap = map; } catch (e5) {}   // 디버깅·확장용 핸들
    // WebGL 컨텍스트를 잠시 잃었다 돌아오면(아이폰 사파리 메모리 정리) 한 장 다시 그립니다.
    try {
      var kdCv = map.getCanvas();
      kdCv.addEventListener("webglcontextlost", function () {}, false);
      kdCv.addEventListener("webglcontextrestored", function () {
        setTimeout(function () { try { map.resize(); map.triggerRepaint(); } catch (eCR) {} }, 60);
      }, false);
    } catch (eCv) {}
    // 테마를 바꾸면 벡터 스타일도 라이트 ↔ 다크로 교체합니다.
    var tb = $("themeToggle");
    if (tb && !tb.__kdMapBound) {
      tb.__kdMapBound = true;
      tb.addEventListener("click", function () {
        setTimeout(function () {
          if (!state.map || !window.maplibregl) return;
          try { state.map.setStyle(styleUrlFor(isDark())); } catch (e) {}
        }, 40);
      });
    }
    return true;
  }

  // ── 지도 핀·클러스터: DOM 마커 대신 GeoJSON 레이어(벡터)로 그립니다 ─────────
  // 예전에는 필터·이동마다 전체 매장을 project()해 DOM 핀/클러스터를 전부 지웠다 다시 만들었습니다.
  // 지금은 데이터는 필터가 바뀔 때만 setData 로 갈아 끼우고, 묶음(클러스터)과 이동·확대는
  // MapLibre 슈퍼클러스터가 처리합니다(칩 전환·드래그 때 메인 스레드 작업이 거의 없습니다).
  var STORE_SRC = "kd-stores";
  var PIN_CATS = ["lego", "figure", "game", "card", "gacha", "kuji", "tech"];
  var PIN_ICON = ["match", ["get", "cat"]]
    .concat(PIN_CATS.reduce(function (a, c) { return a.concat([c, "kd-pin-" + c]); }, []))
    .concat(["kd-pin-all"]);
  var storeDataKey = "";

  // 핀 모양(흰 원 + 가운데 색 점 + 꼬리)을 캔버스에 한 번만 그려 이미지로 등록합니다.
  function pinCanvas(color) {
    var w = 28, h = 34, dpr = 3;
    var cv = document.createElement("canvas");
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var x = cv.getContext("2d");
    if (!x) return null;
    x.scale(dpr, dpr);
    x.save();
    x.translate(14, 24.5);
    x.rotate(Math.PI / 4);
    x.fillStyle = "#ffffff";
    x.strokeStyle = "rgba(17,19,24,0.12)";
    x.lineWidth = 1;
    x.fillRect(-4.4, -4.4, 8.8, 8.8);
    x.strokeRect(-4.4, -4.4, 8.8, 8.8);
    x.restore();
    x.save();
    x.shadowColor = "rgba(17,19,24,0.22)";
    x.shadowBlur = 3.2;
    x.shadowOffsetY = 1.6;
    x.beginPath();
    x.arc(14, 13, 12.6, 0, Math.PI * 2);
    x.fillStyle = "#ffffff";
    x.fill();
    x.restore();
    x.beginPath();
    x.arc(14, 13, 12.6, 0, Math.PI * 2);
    x.strokeStyle = "rgba(17,19,24,0.12)";
    x.lineWidth = 1;
    x.stroke();
    x.beginPath();
    x.arc(14, 13, 7.4, 0, Math.PI * 2);
    x.fillStyle = color;
    x.fill();
    return cv;
  }

  function ensurePinImages(map) {
    if (!map || map.__kdPinImages) return;
    map.__kdPinImages = true;
    var add = function (id, color) {
      try {
        var cv = pinCanvas(color);
        if (!cv) return;
        map.addImage(id, cv.getContext("2d").getImageData(0, 0, cv.width, cv.height), { pixelRatio: 3 });
      } catch (e) {}
    };
    PIN_CATS.forEach(function (c) { add("kd-pin-" + c, CAT_COLOR[c] || "#6b7280"); });
    add("kd-pin-all", "#6b7280");
  }

  // 스타일(라이트↔다크)이 새로 올라올 때마다 소스·레이어를 다시 얹습니다. 이미 있으면 그대로 둡니다.
  function ensureStoreLayers(map) {
    if (!map || !map.getStyle) return false;
    var style = null;
    try { style = map.getStyle(); } catch (e0) { style = null; }
    if (!style || !style.layers) return false;
    var light = !isDark();
    if (map.getSource(STORE_SRC)) {
      // 앞선 시도에서 일부 레이어만 얹혔으면 나머지를 이어서 채웁니다.
      storeLayerFill(map, light);
      return true;
    }
    try {
      ensurePinImages(map);
      map.addSource(STORE_SRC, {
        type: "geojson",
        data: state.features || { type: "FeatureCollection", features: [] },
        cluster: true,
        clusterRadius: CLUSTER_PX,
        clusterMaxZoom: 14   // 줌 15부터는 개별 핀(기존 동작과 동일)
      });
    } catch (e1) { return false; }
    var empty = "\u0000";
    storeLayerFill(map, light);
    return true;
  }

  function storeLayerFill(map, light) {
    var empty = "\u0000";
    var add = function (layer) {
      try { if (!map.getLayer(layer.id)) map.addLayer(layer); } catch (e) {}
    };
    do {
      add({
        id: "kd_cluster",
        type: "circle",
        source: STORE_SRC,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": light ? "rgba(29,32,38,0.92)" : "rgba(240,242,246,0.95)",
          "circle-radius": ["step", ["get", "point_count"], 16.5, 10, 18.5, 100, 21.5],
          "circle-stroke-color": light ? "rgba(255,255,255,0.62)" : "rgba(30,33,40,0.55)",
          "circle-stroke-width": 3
        }
      });
      add({
        id: "kd_cluster_count",
        type: "symbol",
        source: STORE_SRC,
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-font": ["Noto Sans Regular"],
          "text-size": 11.5,
          "text-allow-overlap": true,
          "text-ignore-placement": true
        },
        paint: { "text-color": light ? "#ffffff" : "#16181d" }
      });
      add({
        id: "kd_pin",
        type: "symbol",
        source: STORE_SRC,
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": PIN_ICON,
          "icon-anchor": "bottom",
          "icon-size": ["interpolate", ["linear"], ["zoom"], 6, 0.62, 11, 0.82, 15, 1, 18, 1.06],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true
        }
      });
      add({
        id: "kd_pin_selected",
        type: "symbol",
        source: STORE_SRC,
        filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "id"], state.selected || empty]],
        layout: {
          "icon-image": PIN_ICON,
          "icon-anchor": "bottom",
          "icon-size": ["interpolate", ["linear"], ["zoom"], 6, 0.9, 15, 1.2, 18, 1.28],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true
        }
      });
      add({
        id: "kd_pin_label",
        type: "symbol",
        source: STORE_SRC,
        minzoom: 15,
        filter: ["!", ["has", "point_count"]],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 15, 10.5, 18, 11.5],
          "text-anchor": "left",
          "text-offset": [1.05, -0.85],
          "text-max-width": 9,
          "text-optional": true,
          "text-padding": 4
        },
        paint: {
          "text-color": light ? "#1b1d23" : "#f2f4f7",
          "text-halo-color": light ? "#ffffff" : "#16181d",
          "text-halo-width": 2.4,
          "text-halo-blur": 0.2
        }
      });
      add({
        id: "kd_pin_label_sel",
        type: "symbol",
        source: STORE_SRC,
        filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "id"], state.selected || empty]],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": 11.5,
          "text-anchor": "left",
          "text-offset": [1.15, -1.05],
          "text-max-width": 9,
          "text-allow-overlap": true,
          "text-ignore-placement": true
        },
        paint: {
          "text-color": light ? "#111318" : "#ffffff",
          "text-halo-color": light ? "#ffffff" : "#16181d",
          "text-halo-width": 2.8,
          "text-halo-blur": 0.2
        }
      });
    } while (false);
  }

  var selPinKey = null;
  function refreshSelectedPin(force) {
    if (!state.map) return;
    var sel = state.selected || "\u0000";
    if (!force && sel === selPinKey) return;   // 같은 값을 다시 setFilter 하면 styledata 가 반복됩니다
    selPinKey = sel;
    ["kd_pin_selected", "kd_pin_label_sel"].forEach(function (id) {
      try {
        if (state.map.getLayer(id)) {
          state.map.setFilter(id, ["all", ["!", ["has", "point_count"]], ["==", ["get", "id"], sel]]);
        }
      } catch (e) {}
    });
  }

  // 수도권 매장만 기준으로 화면을 맞춥니다(부산까지 넣으면 지도가 너무 멀어져 핀이 뭉침).
  function isFar(s) { return Number(s.lat) < 36; }
  function fitToVisible() {
    if (!state.map) return;
    var list = visibleStores();
    var near = list.filter(function (s) { return !isFar(s); });
    var target = (state.region === "전체" && near.length) ? near : list;
    target = target.filter(function (s) { return isFinite(s.lat) && isFinite(s.lng); });
    if (!target.length) return;
    if (target.length === 1) {
      state.map.jumpTo({ center: [target[0].lng, target[0].lat], zoom: 15 });
      return;
    }
    var b = new maplibregl.LngLatBounds();
    target.forEach(function (s) { b.extend([s.lng, s.lat]); });
    state.map.fitBounds(b, { padding: 46, maxZoom: 15, duration: 0 });
  }

  function storeFeatures() {
    return visibleStores().filter(function (s) {
      return isFinite(s.lat) && isFinite(s.lng);
    }).map(function (s, i) {
      return {
        type: "Feature",
        properties: { id: s.id, name: s.name || "", cat: s.cat || "", rank: i },
        geometry: { type: "Point", coordinates: [s.lng, s.lat] }
      };
    });
  }

  function drawMarkers(fit) {
    if (!state.map) return;
    var key = state.region + "|" + state.zone + "|" + state.cat + "|" + state.query;
    if (key !== storeDataKey) {
      storeDataKey = key;
      state.features = { type: "FeatureCollection", features: storeFeatures() };
      var src = null;
      try { src = state.map.getSource(STORE_SRC); } catch (e) {}
      if (src) {
        try { src.setData(state.features); } catch (e2) {}
      } else {
        ensureStoreLayers(state.map);   // 스타일이 아직 안 올라왔으면 style.load 에서 다시 얹습니다
      }
    }
    refreshSelectedPin();
    if (fit) fitToVisible();
  }

  // ── 지도 하단 플로팅 상세 카드 ─────────────────────────────────
  // 핀을 누르면 지도 아래(캔버스 안쪽 하단)에 매장 상세가 바로 뜨므로,
  // 목록까지 스크롤하지 않아도 매장명·장르·구역·주소·영업시간·전화·지도 버튼을 한눈에 봅니다.
  function detailEl() {
    return $("kdMapDetail");
  }
  var detailWired = false;
  function wireDetail() {
    var d = detailEl();
    if (!d || detailWired) return;
    detailWired = true;
    d.addEventListener("click", function (e) {
      if (e.target.closest("[data-kdmd-close]")) { closeDetail(); return; }
      // 2027-01-01: 브랜드·장르 제휴 상품 줄 — 새 창 제휴 링크로 바로 나갑니다(지도발 클릭으로 기록).
      var pk = e.target.closest("a.kdmd-pa");
      if (pk) {
        try { rtrack("store_pick", { store: String(state.selected || ""), product: String(pk.getAttribute("data-kd-pick") || "").slice(0, 60) }); } catch (ePk) {}
        return;
      }
      // 최저가 허브(/price/…) 내부 이동도 지도발 클릭으로 남깁니다.
      var hb = e.target.closest("[data-kdmd-hub]");
      if (hb) {
        var hs = storeById(hb.getAttribute("data-kdmd-hub"));
        try { rtrack("store_lowest", { store: String((hs && hs.id) || ""), cat: String((hs && (storeCatList(hs)[0] || hs.cat)) || "gacha"), hub: String(hb.getAttribute("href") || "") }); } catch (eHb) {}
        return;
      }
      // 카드 안 상품 줄의 제휴 링크는 그대로 새 창으로 보냅니다(카드 클릭이 가로채면 안 됨).
      if (e.target.closest(".kdmd-pr-go, .kdmd-pr-shop")) return;
      // 1탭 인기 IP 칩: 지도 검색창에 그 IP를 넣고 매장 목록·핀을 바로 필터합니다.
      var ipb = e.target.closest("[data-kdmd-ip]");
      if (ipb) {
        var ipq = ipb.getAttribute("data-kdmd-ip") || "";
        var qi = $("q");
        if (qi) { qi.value = ipq; qi.placeholder = "매장명 · 지역(용산·홍대·서면) · 장르 검색"; }
        try { mapSearch(ipq); } catch (eIp) { if (window.kdMapSearch) window.kdMapSearch(ipq); }
        try { closeDetail(false); } catch (eIpc) {}
        try { if (window.kdTrack) window.kdTrack("map_click", { kind: "ip_chip", q: ipq, mode: window.kdModeName ? window.kdModeName() : "male" }); } catch (eIpt) {}
        return;
      }
      var pb = e.target.closest("[data-kdmd-prod]");
      if (pb) {
        var pid = pb.getAttribute("data-kdmd-prod");
        var pit = STORE_PROD_BY_ID[pid];
        try { if (pit) rememberItem(pit); } catch (eP0) {}
        try { rtrack("store_prod", { product: String(pid).slice(0, 60) }); } catch (eP1) {}
        try { if (typeof window.openDetail === "function") window.openDetail(pid); } catch (eP2) {}
        return;
      }
      var rb = e.target.closest("[data-kdmd-route]");
      if (rb) {
        var rid = rb.getAttribute("data-kdmd-route");
        var rs = storeById(rid);
        if (rs) { if (routeHas(rid)) routeRemove(rid); else routeAdd(rs); openDetail(rs); }
        return;
      }
      var lb = e.target.closest("[data-kdmd-low]");
      if (lb) { var ls = storeById(lb.getAttribute("data-kdmd-low")); if (ls) openLowestForStore(ls); return; }
      var sh = e.target.closest("[data-kdmd-share]");
      if (sh) {
        var sid = sh.getAttribute("data-kdmd-share");
        var st = null;
        for (var i = 0; i < STORES.length; i++) if (STORES[i].id === sid) st = STORES[i];
        if (st && typeof window.kdShareStore === "function") window.kdShareStore(st);
      }
    });
    // 카드 안의 링크·버튼 탭이 지도 드래그·줌으로 새지 않게 막습니다.
    ["mousedown", "touchstart", "dblclick"].forEach(function (t) {
      d.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });
  }

  // 2027-01-01: 매장 시트 하단 '인기 IP 바로 찾기' 칩 — 예전에는 남성(레고·게임·전자) 매장에도 여성 칩이 고정으로 떴습니다.
  //   · 남성 매장(레고·건담/건프라·게임·전자·카드): 실제 매장 검색이 잡히는 남성 칩
  //   · 여성 키덜트 매장(가챠·쿠지·산리오·치이카와·팝마트 등): 기존 여성 칩 유지
  //   · 어느 쪽도 뚜렷하지 않은 매장(일반 피규어·완구): 현재 모드(남성/여성)를 따름
  var MAP_IP_CHIPS_FEMALE = ["치이카와", "산리오", "쿠지", "가챠"];
  var MAP_IP_CHIPS_MALE = ["레고", "건담", "포켓몬카드", "게임", "전자"];
  var MAP_IP_MALE_CAT = { lego: 1, game: 1, tech: 1, card: 1 };
  var MAP_IP_FEMALE_CAT = { gacha: 1, kuji: 1 };
  var MAP_IP_FEMALE_RE = /산리오|시나모롤|쿠로미|마이멜로디|헬로키티|포차코|폼폼푸린|치이카와|하치와레|모몬가|먼작귀|팝마트|라부부|크라이베이비|젤리캣|실바니안|몬치치|디즈니|미피|카카오프렌즈/i;
  var MAP_IP_MALE_RE = /레고|브릭|건담|건프라|프라모델|스타워즈|마블|핫토이/i;
  function mapIpChipKind(s) {
    var cats = storeCatList(s), i;
    for (i = 0; i < cats.length; i++) if (MAP_IP_MALE_CAT[cats[i]]) return "male";
    var name = String((s && s.name) || "");
    if (MAP_IP_FEMALE_RE.test(name)) return "female";
    if (MAP_IP_MALE_RE.test(name)) return "male";
    for (i = 0; i < cats.length; i++) if (MAP_IP_FEMALE_CAT[cats[i]]) return "female";
    return (window.kdFemaleMode && window.kdFemaleMode()) ? "female" : "male";
  }
  function mapIpChipsHtml(s) {
    var list = mapIpChipKind(s) === "female" ? MAP_IP_CHIPS_FEMALE : MAP_IP_CHIPS_MALE;
    return list.map(function (ip) {
      return '<button type="button" class="kdmd-ip" data-kdmd-ip="' + esc(ip) + '">#' + esc(ip) + '</button>';
    }).join("");
  }

  function detailHtml(s) {
    var tel = String(s.tel || "").trim();
    var telHref = tel.replace(/[^0-9+]/g, "");
    // 2027-01-01: 매장을 열자마자 — 브랜드·장르에 맞는 검증된 제휴 상품과 최저가 허브를 먼저 붙입니다.
    var op = storeOnlinePick(s);
    var curHtml = "";
    for (var oi = 0; oi < op.items.length; oi++) curHtml += storeOnlineRowHtml(op.items[oi]);
    var lowAct = op.hub
      ? '<a class="kdmd-low kdmd-hub" href="' + esc(op.hub) + '" data-kdmd-hub="' + esc(s.id) + '" data-track-src="map" data-track-where="map_store_hub">' + esc(op.hubLabel) + ' →</a>'
      : '<button type="button" class="kdmd-low" data-kdmd-low="' + esc(s.id) + '">' + esc(lowestLabel(s)) + ' 온라인 최저가 →</button>';
    return '<div class="kdmd-head">' +
        '<span class="kdmd-dot" style="background:' + esc(CAT_COLOR[s.cat] || "#6b7280") + '"></span>' +
        '<div class="kdmd-main">' +
          '<div class="kdmd-name">' + esc(s.name) + '</div>' +
          '<div class="kdmd-tags">' + esc(catLabelText(s)) + " · " + esc(s.area) + (s.zone && s.zone !== s.area ? " " + esc(s.zone) : "") + '</div>' +
        '</div>' +
        '<button type="button" class="kdmd-close" data-kdmd-close aria-label="매장 상세 닫기">×</button>' +
      '</div>' +
      '<div class="kdmd-info">' +
        '<span><b>주소</b><i>' + esc(s.addr || "") + (s.place ? " · " + esc(s.place) : "") + '</i></span>' +
        '<span><b>영업</b><i>' + esc(s.hours || "방문 전 확인") + (tel ? " · " + esc(tel) : "") + '</i></span>' +
      '</div>' +
      '<div class="kdmd-acts">' +
        '<a href="' + esc(mapLink("n", s)) + '" target="_blank" rel="noopener" data-track-product="' + esc(String(s.name || "").slice(0, 80)) + '" data-track-mall="네이버지도" data-cta="map_naver" data-track-src="map" data-track-where="map_store">네이버지도</a>' +
        '<a href="' + esc(mapLink("k", s)) + '" target="_blank" rel="noopener" data-track-product="' + esc(String(s.name || "").slice(0, 80)) + '" data-track-mall="카카오맵" data-cta="map_kakao" data-track-src="map" data-track-where="map_store">카카오맵</a>' +
        (telHref ? '<a href="tel:' + esc(telHref) + '">전화</a>' : "") +
        '<button type="button" class="kdmd-share" data-kdmd-share="' + esc(s.id) + '" aria-label="매장 공유" title="공유">' + icon("share", 14) + '<span>공유</span></button>' +
      '</div>' +
      '<div class="kdmd-route-acts">' +
        '<button type="button" class="kdmd-add' + (routeHas(s.id) ? ' on' : '') + '" data-kdmd-route="' + esc(s.id) + '">' + (routeHas(s.id) ? '✓ 담김' : '＋ 동선에 추가') + '</button>' +
        lowAct +
      '</div>' +
      '<div class="kdmd-prs" data-store="' + esc(s.id) + '" data-online="' + esc(op.brand || "") + '">' +
        '<div class="kdmd-prs-h"><b>온라인 최저가</b><span class="kdmd-prs-n">매장 재고 아님</span></div>' +
        (curHtml ? '<div class="kdmd-prs-cur">' + curHtml + '</div>' : '<p class="kdmd-prs-load">온라인 최저가 상품을 찾고 있어요…</p>') +
        '<div class="kdmd-prs-list"' + (curHtml ? ' hidden' : '') + '></div>' +
        '<p class="kdmd-affnote">제휴 링크 · 구매 시 수수료를 받습니다 · 조사 시점 가격</p>' +
      '</div>' +
      '<div class="kdmd-ips" role="group" aria-label="인기 IP 바로 찾기">' +
        mapIpChipsHtml(s) +
      '</div>' +
      kdConsumableAdHtml("map", "map_consumable");
  }

  // 카드가 지도 아래로 내려갔으니, 핀을 눌렀을 때 카드 전체가 화면에 들어오도록만 살짝 올립니다.
  // 2026-12-31 5라운드: 모드가 바뀌면 지도 목록 AD 캐시를 비우고 다시 그리며, 열려 있는 매장 상세의 소모품 AD 줄도 새 모드로 바꿉니다.
  window.kdMapModeRefresh = function () {
    try {
      mapAdCache = { key: "", list: null };
      if (!window.__kdMapMode) return;
      renderList();
      var d = detailEl();
      if (d && !d.hidden) {
        var oldAd = d.querySelector(".kd-adline");
        var tmpAd = document.createElement("div");
        tmpAd.innerHTML = kdConsumableAdHtml("map", "map_consumable");
        if (oldAd && tmpAd.firstChild) oldAd.parentNode.replaceChild(tmpAd.firstChild, oldAd);
        // 모드를 바꾸면 열려 있는 매장 시트의 IP 칩도 새 모드에 맞게 다시 그립니다.
        var ipBox = d.querySelector(".kdmd-ips");
        var curStore = storeById(state.selected);
        if (ipBox && curStore) ipBox.innerHTML = mapIpChipsHtml(curStore);
      }
    } catch (e) {}
  };

  function revealDetail(d) {
    try {
      var r = d.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight || 0;
      if (!vh) return;
      // 하단 탭바(fixed)가 카드를 가리지 않도록 그 높이만큼 빼고 맞춥니다.
      var navH = 0;
      try {
        var nav = document.getElementById("bottomNav");
        if (nav) {
          var nr = nav.getBoundingClientRect();
          var ncs = window.getComputedStyle ? window.getComputedStyle(nav) : null;
          var navShown = !nav.hidden && (!ncs || (ncs.display !== "none" && ncs.visibility !== "hidden"));
          if (navShown && nr.height && nr.top < vh) navH = Math.max(0, Math.min(nr.height, vh - nr.top));
        }
      } catch (eN) {}
      var bottomLimit = vh - navH - 12;
      var below = r.bottom - bottomLimit;
      var above = 64 - r.top;
      if (below > 0 || above > 0) {
        var y = (window.scrollY || window.pageYOffset || 0) + (below > 0 ? below : -above);
        window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      }
    } catch (e) {}
  }
  function openDetail(s) {
    var stage = $("kdMapStage");
    if (!stage || !s) return;
    wireDetail();
    var d = detailEl();
    if (!d) return;
    d.innerHTML = detailHtml(s);
    d.hidden = false;
    revealDetail(d);
    // 상세 카드가 열리며 페이지가 스크롤되면 캔버스가 검게 남는 기기가 있어 한 번 더 그립니다.
    try { if (window.__kdMapRepaint) window.__kdMapRepaint(); } catch (eRP) {}
    // 제휴 픽이 이미 뜬 매장은 실시간 검색 목록을 부르지 않습니다(최대 2줄 유지 + 불필요한 요청 0).
    if (!d.querySelector(".kdmd-prs-cur .kdmd-pr")) { try { queueStoreProds(s); } catch (eSP) {} }
  }

  function closeDetail(redraw) {
    var had = !!state.selected;
    state.selected = "";
    var stage = $("kdMapStage");
    if (stage) {
      var d = detailEl();
      if (d) { d.hidden = true; d.innerHTML = ""; }
      stage.classList.remove("has-detail");
    }
    Array.prototype.forEach.call(document.querySelectorAll("#kdMapList .kdm-card.on"), function (c) { c.classList.remove("on"); });
    if (redraw !== false && had) drawMarkers(false);
  }

  function selectStore(id, where, opts) {
    var focusPin = !!(opts && opts.focus);
    state.selected = id;
    var s = null;
    for (var i = 0; i < STORES.length; i++) if (STORES[i].id === id) s = STORES[i];
    if (!s) return;
    try {
      if (window.kdTrack) window.kdTrack("map_click", {
        kind: where === "map" ? "pin" : "list",
        store: String(s.id || "").slice(0, 40),
        name: String(s.name || "").slice(0, 80),
        cat: String(s.cat || "").slice(0, 20),
        zone: String(s.zone || s.area || "").slice(0, 20),
        mode: window.kdModeName ? window.kdModeName() : "male"
      });
    } catch (e) {}
    var box = $("kdMapList");
    // 목록을 다시 그려 고른 매장 카드를 맨 앞에 강조해 둡니다(40곳 밖 매장도 바로 보이게).
    renderList();
    var card = box ? box.querySelector('.kdm-card[data-store="' + id + '"]') : null;
    Array.prototype.forEach.call(document.querySelectorAll("#kdMapList .kdm-card"), function (el) {
      el.classList.toggle("on", el.getAttribute("data-store") === id);
    });
    openDetail(s);
    // 핀·목록 어느 쪽에서 골라도 '지도 + 그 아래 매장 카드'가 한 화면에 오게 맞춥니다.
    var dd = detailEl();
    if (dd && !dd.hidden) {
      if (where === "list") {
        try {
          var tb2 = document.querySelector(".topbar");
          var topPad = tb2 ? tb2.getBoundingClientRect().height + 8 : 70;
          var y2 = (window.scrollY || window.pageYOffset || 0) + dd.getBoundingClientRect().top - topPad - 210;
          window.scrollTo({ top: Math.max(0, y2), behavior: "smooth" });
        } catch (e2) { revealDetail(dd); }
      }
    }
    // 매장 카드는 지도 밖(아래)으로 내려갔으니, 이미 화면에 보이는 핀이면 카메라를 건드리지 않습니다.
    // (핀을 누를 때마다 확대·이동하면 다른 핀이 사라져 연속으로 담기 어렵습니다.)
    if (state.map) {
      // '지도에서 보기'(카드·공유 링크)는 핀이 묶음(클러스터) 속에 있어도 그 매장을 보여 줘야 하므로 항상 그 위치로 이동합니다.
      var keepCam = !focusPin;
      try {
        var pt = state.map.project([s.lng, s.lat]);
        var cvb = $("kdMapCanvas").getBoundingClientRect();
        keepCam = keepCam && pt.x > 44 && pt.x < cvb.width - 44 && pt.y > 54 && pt.y < cvb.height - 54;
      } catch (eP) { keepCam = false; }
      if (!keepCam) {
        try {
          state.map.easeTo({
            center: [s.lng, s.lat],
            zoom: Math.max(state.map.getZoom(), 14),
            duration: 380
          });
        } catch (e3) {
          try { state.map.easeTo({ center: [s.lng, s.lat], duration: 340 }); } catch (e4) {}
        }
      }
    }
    drawMarkers(false);
  }

  function applyFilters(fit) {
    if (!state.selected) closeDetail(false);
    state.listShown = LIST_PAGE;
    renderFilters();
    renderList();
    drawMarkers(!!fit);
    try { drawRoute(); } catch (eR) {}
  }

  function fallbackNote() {
    var el = $("kdMapCanvas");
    if (el && !state.map) {
      el.innerHTML = '<div class="kdmap-fallback"><b>지도를 불러오지 못했어요</b>오프라인이거나 지도 서버가 막혀 있으면 아래 매장 목록으로 확인해 주세요.<br>네이버지도·카카오맵 버튼은 그대로 동작합니다.' +
        '<button type="button" class="kdmap-retry" onclick="window.kdMapRetry&&window.kdMapRetry()">다시 시도</button></div>';
    }
    var meta = $("kdMapMeta");
    if (meta) meta.textContent = "지도 없이 목록으로 보고 있어요";
  }

  // '다시 시도' — 실패 상태를 풀고 지도 로딩을 처음부터 다시 겁니다(새로고침 없이).
  window.kdMapRetry = function () {
    maplibreState = 0;
    maplibreFailedAt = 0;
    state.ready = false;
    var cv = $("kdMapCanvas");
    if (cv && !state.map) cv.innerHTML = "";
    if (window.kdOpenMap) window.kdOpenMap();
  };

  function resizeMapSoon() {
    [80, 320, 900].forEach(function (t) {
      setTimeout(function () { try { if (state.map) state.map.resize(); } catch (e) {} }, t);
    });
  }

  // 2026-12-12 3차 QA(버그 4): 아이폰 사파리에서 매장 상세를 열거나 스크롤한 뒤 지도 캔버스가
  // 검은 화면으로 남는 문제(WebGL 프레임을 GPU가 버린 뒤 다시 그리지 않음)를 막습니다.
  // 화면이 돌아올 때마다 resize + triggerRepaint 로 한 장을 다시 그리게 합니다.
  function kdMapRepaint(delays) {
    (delays || [60, 260, 700, 1400]).forEach(function (t) {
      setTimeout(function () {
        try {
          if (!state.map) return;
          state.map.resize();
          state.map.triggerRepaint();
        } catch (e) {}
      }, t);
    });
  }
  window.__kdMapRepaint = kdMapRepaint;
  if (!window.__kdMapRepaintBound) {
    window.__kdMapRepaintBound = true;
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && window.__kdMapMode) kdMapRepaint([40, 300]);
    });
    var kdScrollTimer = 0;
    window.addEventListener("scroll", function () {
      if (!window.__kdMapMode || !state.map) return;
      clearTimeout(kdScrollTimer);
      kdScrollTimer = setTimeout(function () {
        try { state.map.triggerRepaint(); } catch (e) {}
      }, 180);
    }, { passive: true });
  }

  // ── 지도가 '베이지색 빈 화면'으로 남지 않게 하는 안전장치 (2026-12-12 QA) ──
  // 스타일 JSON이나 벡터 타일이 막히면 캔버스는 배경색만 칠한 채 남습니다(줌 +/- 만 보임).
  //   ① 스타일을 9초 안에 못 받으면 래스터 폴백으로 교체  ② 벡터 타일이 4번 실패해도 래스터로 교체.
  // 래스터 폴백은 OSM 타일이라, 벡터 지도 장애와 무관하게 매장 핀은 항상 보입니다.
  function rasterStyle() {
    var dark = isDark();
    // 글리프(클러스터 숫자·매장 이름)는 원래 스타일이 쓰던 경로를 그대로 빌립니다.
    // 스타일 자체를 못 받았을 때만 알려진 주소로 시도합니다.
    var glyphs = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
    try {
      var cur = state.map && state.map.getStyle ? state.map.getStyle() : null;
      if (cur && cur.glyphs) glyphs = cur.glyphs;
    } catch (eG) {}
    return {
      version: 8,
      glyphs: glyphs,
      sources: {
        kd_raster: {
          type: "raster",
          tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
          tileSize: 256,
          maxzoom: 19,
          attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
        }
      },
      layers: [
        { id: "kd_bg", type: "background", paint: { "background-color": dark ? "#1b2332" : "#f2f1ec" } },
        { id: "kd_raster", type: "raster", source: "kd_raster", paint: { "raster-opacity": dark ? 0.85 : 1 } }
      ]
    };
  }
  function useRasterFallback(map) {
    map = map || state.map;
    if (!map || map.__kdRaster) return;
    map.__kdRaster = true;
    try { map.setStyle(rasterStyle(), { diff: false }); } catch (e) {}
    try { if (window.kdTrack) window.kdTrack("map_fallback", { kind: "raster" }); } catch (e2) {}
  }
  function armMapWatchdog(map) {
    if (!map) return;
    try { clearTimeout(map.__kdWatchdog); } catch (e) {}
    map.__kdWatchdog = setTimeout(function () {
      if (!state.map || state.map !== map || map.__kdRaster) return;
      var ok = false;
      try { ok = !!map.isStyleLoaded() && !!(map.getStyle() && (map.getStyle().layers || []).length); } catch (e) { ok = false; }
      if (!ok) useRasterFallback(map);
    }, 9000);
  }

  // 상단 검색창 → 지도 안 매장 핀·목록 실시간 필터
  function mapSearch(v) {
    // 2027-01-01: 직전에 예약된 디바운스 검색(빈 검색어 등)이 칩 클릭 필터를 뒤늦게 덮어쓰지 않게 취소합니다.
    if (mapSearchTimer) { clearTimeout(mapSearchTimer); mapSearchTimer = null; }
    var q = String(v == null ? "" : v).trim();
    if (q === state.query) return; // 바뀐 게 없으면 지도 화면을 그대로 둡니다.
    if (q && (state.region !== "전체" || state.zone !== "전체" || state.cat !== "all")) {
      state.region = "전체"; state.zone = "전체"; state.cat = "all";
      renderFilters();
    }
    state.query = q;
    if (state.selected) closeDetail(false);
    state.listShown = LIST_PAGE;
    if (!STORES.length) return;
    renderList();
    drawMarkers(true);
  }
  // 입력할 때마다 1,300여 곳 목록·핀을 다시 그리면 버벅이므로 140ms 디바운스로 묶습니다.
  var mapSearchTimer = null;
  window.kdMapSearch = function (v) {
    if (mapSearchTimer) clearTimeout(mapSearchTimer);
    mapSearchTimer = setTimeout(function () { mapSearchTimer = null; mapSearch(v); }, 140);
  };

  // ?zone=홍대·연남·합정 (동네별 성지 페이지의 '지도로 보기' CTA) — 그 동네만 골라 지도를 맞춥니다.
  var DEEP_ZONE_DONE = false;
  function applyDeepZone() {
    if (DEEP_ZONE_DONE) return;
    var p = null;
    try { p = new URLSearchParams(location.search); } catch (e) { return; }
    var wantZone = String(p.get("zone") || "").trim();
    if (!wantZone) { DEEP_ZONE_DONE = true; return; }
    var wantArea = String(p.get("area") || p.get("region") || "").trim();
    var area = "", zone = "";
    for (var i = 0; i < STORES.length; i++) {
      var s = STORES[i];
      if ((s.zone || s.area) !== wantZone) continue;
      zone = s.zone || s.area;
      if (!wantArea) { area = s.area; break; }
      if (s.area === wantArea) { area = s.area; break; }
      if (!area) area = s.area;
    }
    DEEP_ZONE_DONE = true;
    if (!zone) return;             // 지도에 없는 동네 이름이면 기존처럼 전체 보기로 둡니다.
    state.region = area || "전체";
    state.zone = zone;
    state.cat = "all";
    state.selected = "";
    state.listShown = LIST_PAGE;
    try { if (window.kdTrack) window.kdTrack("map_deeplink", { kind: "zone", zone: String(zone).slice(0, 20), area: String(area) }); } catch (e2) {}
  }

  function openMap() {
    var section = $("kdMap");
    if (!section) return;
    // 캘린더 탭을 본 뒤 지도로 넘어오면 캘린더(#kdCal.open · cal-mode)가 아래에 붙어 같이 스크롤되던 버그가 있어,
    // 지도에 들어올 때 캘린더를 무조건 닫습니다.
    if (window.kdCalClose) window.kdCalClose();
    try { document.documentElement.classList.remove("cal-mode"); } catch (eCalOff) {}
    var calSec = $("kdCal"); if (calSec) calSec.classList.remove("open");
    window.__kdMapMode = true;
    try { document.documentElement.classList.add("map-mode"); } catch (e0) {}
    section.classList.add("open");
    // 지도에 다시 들어오면 이전에 열어 둔 매장 상세는 닫고 시작합니다.
    closeDetail(false);
    // 지도 탭에서는 상단 검색창이 매장 검색이 됩니다.
    var qIn = $("q");
    if (qIn) { qIn.value = ""; qIn.placeholder = "매장명 · 지역(용산·홍대·서면) · 장르 검색"; }
    state.query = "";
    var top3 = document.querySelector(".top3-sec"); if (top3) top3.style.display = "none";
    var list = $("list"); if (list) list.style.display = "none";
    var more = $("liveMoreWrap"); if (more) more.style.display = "none";
    var meta = document.querySelector(".list-meta"); if (meta) meta.style.display = "none";
    var favHead = $("favHead"); if (favHead) favHead.hidden = true;
    // 2026-12-12 사용자 제보(IMG_5418): 지도로 넘어오면 '내 찜 시세' 카드가 그대로 남았습니다.
    // 찜 카드·머리(찜한 상품 N개)와 '오늘의 핫딜' 띠배너를 지도 화면에서는 확실히 걷어 냅니다.
    try { if (window.kdSyncFavCards) window.kdSyncFavCards(); } catch (eFC) {}
    try { if (window.kdRenderHotBand) window.kdRenderHotBand(); } catch (eHB) {}
    try { if (window.kdApplyFavCartPane) window.kdApplyFavCartPane(); } catch (eFCP3) {}
    // 중고 탭에서 지도로 넘어왔을 때 중고 필터(플랫폼 알약)와 하위 카테고리 줄이 남지 않게 숨깁니다.
    var usedBar = $("usedBar"); if (usedBar) usedBar.hidden = true;
    var sub1 = $("subchips"); if (sub1) sub1.style.display = "none";
    var sub2 = $("subsubchips"); if (sub2) sub2.style.display = "none";
    Array.prototype.forEach.call(document.querySelectorAll(".chips .chip"), function (c) {
      c.classList.remove("active");
    });
    if (typeof setNavActive === "function") setNavActive("map");
    if (typeof kdSyncListChrome === "function") kdSyncListChrome();
    window.__kdView = "map";
    // 한 프레임 뒤에 지도·매장 목록을 만듭니다(알약 모션이 먼저 부드럽게 끝나도록 — 2026-12-12).
    requestAnimationFrame(function () {
    loadStores(function () {
      if (!window.__kdMapMode) return;
      // 2026-12-12 탭 전환 렉: 지도·목록이 이미 만들어져 있고 필터·데이터가 그대로면 다시 그리지 않습니다.
      var mapSig = [state.region, state.zone, state.cat, state.query, STORES.length,
        state.listShown, (window.kdFemaleMode && window.kdFemaleMode()) ? 1 : 0].join("|");
      if (state.ready && state.map && window.__kdMapSig === mapSig) {
        requestAnimationFrame(function () { try { if (state.map) state.map.resize(); } catch (eMR) {} });
        return;
      }
      applyDeepZone();
      renderFilters();
      renderList();
      ensureMapLibre(function (ok) {
        if (!window.__kdMapMode) return;
        if (!ok) { fallbackNote(); return; }
        if (!buildMap()) { fallbackNote(); return; }
        state.ready = true;
        window.__kdMapSig = mapSig;
        try { resetRouteIfNotLinked(); } catch (eRR) {}
        applyFilters(true);
        try { applyDeepRoute(); } catch (eDR) {}
        // 레이아웃이 늦게 잡히는 기기(이미지·폰트 로딩)에서도 캔버스가 0px로 남지 않게 여러 번 맞춥니다.
        resizeMapSoon();
        // 공유 링크(?beta=map&store=kd_xxxx)로 열면 그 매장 상세 카드가 바로 뜼니다.
        var shareId = "";
        try { shareId = String(new URLSearchParams(location.search).get("store") || "").trim(); } catch (e5) {}
        if (shareId) selectStore(shareId, "map", { focus: true });
      });
    });
    });
    try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e) {}
    setTimeout(function () { try { window.scrollTo(0, 0); } catch (e) {} }, 80);
  }

  function closeMap() {
    try { document.documentElement.classList.remove("map-mode"); } catch (e0) {}
    if (!window.__kdMapMode) return;
    closeDetail(false);
    window.__kdMapMode = false;
    // 2026-12-27 P0: 지도를 닫을 때 주소에 남은 ?tab=map·?zone=·?store=·?route=·?beta=map 을 지웁니다(새로고침 튕김 방지).
    try { if (window.kdCleanViewUrl) window.kdCleanViewUrl(); } catch (eCM) {}
    // 상품 탭으로 돌아오면 검색창 문구도 원래대로.
    var qIn = $("q");
    if (qIn) {
      var isUsed = document.documentElement.classList.contains("used-mode");
      qIn.placeholder = isUsed ? "당근 · 중고나라 · 번개장터 중고 최저가 검색"
        : ((window.kdFemaleMode && window.kdFemaleMode()) ? "산리오 · 가챠 · 인형 최저가 검색" : "레고 · 컴퓨터 · 피규어 최저가 검색");
      qIn.value = ""; // 지도에서 찾던 매장명이 상품 검색어로 남지 않게
    }
    state.query = "";
    var section = $("kdMap"); if (section) section.classList.remove("open");
    var list = $("list"); if (list) list.style.display = "";
    var meta = document.querySelector(".list-meta"); if (meta) meta.style.display = "";
    var usedBar = $("usedBar");
    if (usedBar) usedBar.hidden = !document.documentElement.classList.contains("used-mode");
    var sub1 = $("subchips"); if (sub1) sub1.style.display = "";
    var sub2 = $("subsubchips"); if (sub2) sub2.style.display = "";
    if (typeof kdSyncListChrome === "function") kdSyncListChrome();
    // 지도에서 나가면 찜 화면이었다면 찜 카드·머리를 되살리고, 띠배너 상태도 다시 맞춥니다.
    try { if (window.kdSyncFavCards) window.kdSyncFavCards(); } catch (eFC2) {}
    try { if (window.kdRenderHotBand) window.kdRenderHotBand(); } catch (eHB2) {}
  }

  window.kdOpenMap = openMap;
  window.kdCloseMap = closeMap;
  // 공유 링크(?store=kd_xxxx)로 들어왔거나, 다른 화면에서 특정 매장 카드를 바로 열 때
  window.kdFocusStore = function (id) {
    if (!id) return false;
    loadStores(function () {
      try { selectStore(String(id), "map", { focus: true }); } catch (e) {}
    });
    return true;
  };

  function wire() {
    wireDetail();
    var regions = $("kdMapRegions");
    if (regions) regions.addEventListener("click", function (e) {
      var b = e.target.closest("[data-region]");
      if (!b) return;
      state.region = b.getAttribute("data-region");
      state.zone = "전체";
      state.selected = "";
      try { if (window.kdTrack) window.kdTrack("map_click", { kind: "filter", region: String(state.region), zone: "전체", mode: window.kdModeName ? window.kdModeName() : "male" }); } catch (e) {}
      applyFilters(true);
    });
    var zones = $("kdMapZones");
    if (zones) zones.addEventListener("click", function (e) {
      var b = e.target.closest("[data-zone]");
      if (!b) return;
      state.zone = b.getAttribute("data-zone");
      state.selected = "";
      try { if (window.kdTrack) window.kdTrack("map_click", { kind: "filter", region: String(state.region), zone: String(state.zone), mode: window.kdModeName ? window.kdModeName() : "male" }); } catch (e) {}
      applyFilters(true);
    });
    try { wireRoute(); } catch (eWR) {}
    var moreBtn = $("kdMapMore");
    if (moreBtn) moreBtn.addEventListener("click", function () {
      state.listShown += LIST_PAGE;
      renderList();
    });
    // 목록 하단이 화면에 들어오면 다음 28곳을 자동으로 붙입니다(더 보기 버튼은 그대로 둡니다).
    var moreWrap = document.querySelector(".kdmap-more-wrap");
    if (moreWrap && window.IntersectionObserver && !moreWrap.__kdIO) {
      var autoIO = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (!entries[i].isIntersecting) continue;
          var btn = $("kdMapMore");
          if (!btn || btn.hidden) return;
          if (state.listShown >= (state.listTotal || 0)) return;
          state.listShown += LIST_PAGE;
          renderList();
        }
      }, { rootMargin: "600px 0px" });
      autoIO.observe(moreWrap);
      moreWrap.__kdIO = autoIO;
    }
    var cats = $("kdMapCats");
    if (cats) cats.addEventListener("click", function (e) {
      var b = e.target.closest("[data-mcat]");
      if (!b) return;
      state.cat = b.getAttribute("data-mcat");
      state.selected = "";
      try { if (window.kdTrack) window.kdTrack("map_click", { kind: "filter", cat: String(state.cat), mode: window.kdModeName ? window.kdModeName() : "male" }); } catch (e) {}
      applyFilters(true);
    });
    var list = $("kdMapList");
    if (list) list.addEventListener("click", function (e) {
      var lw = e.target.closest("[data-kdmlow]");
      if (lw) { var ls = storeById(lw.getAttribute("data-kdmlow")); if (ls) openLowestForStore(ls); return; }
      var f = e.target.closest("[data-focus]");
      if (f) { selectStore(f.getAttribute("data-focus"), "map", { focus: true }); return; }
      var card = e.target.closest("[data-store]");
      if (card && e.target.tagName !== "A" && e.target.tagName !== "BUTTON") selectStore(card.getAttribute("data-store"), "map");
    });
    var report = $("kdMapReport");
    function openStoreReport() {
      if (typeof window.openReqModal !== "function") { try { toast("요청 창을 열 수 없어요"); } catch (e2) {} return; }
      window.openReqModal({ store: true });
      setTimeout(function () {
        var t = $("rqText");
        if (!t) return;
        if (!t.value.trim()) {
          t.value = "";
          t.placeholder = "예) ○○샵 / 홍대입구역 3번 출구 근처 / 피규어·가챠";
          t.dispatchEvent(new Event("input"));
          try { t.focus(); } catch (e3) {}
        }
      }, 120);
    }
    if (report) report.addEventListener("click", openStoreReport);
    var reportTop = $("kdMapRepTop");
    if (reportTop) reportTop.addEventListener("click", openStoreReport);
  }

  function boot() {
    var params;
    try { params = new URLSearchParams(location.search); } catch (e) { return; }
    var raw = String(params.get("beta") || "").trim().toLowerCase();
    var tabQ = String(params.get("tab") || "").trim().toLowerCase();
    var hashQ = String(location.hash || "").trim().toLowerCase();
    // 2026-12-22 QA: ?tab=calendar·#calendar·#stores 딥링크도 해당 화면을 바로 엽니다.
    var wantMap = raw.indexOf("map") >= 0 || params.get("map") === "1" || tabQ === "map" || hashQ === "#stores" || hashQ === "#map" || !!String(params.get("route") || "").trim();
    var wantCal = tabQ === "calendar" || tabQ === "cal" || hashQ === "#calendar" || hashQ === "#cal";
    document.documentElement.setAttribute("data-beta", "1");

    // 상단 모드 전환: 하트 버튼 대신 [남성 | 여성] 슬라이드 토글 — 탭과 좌우 드래그 모두 지원
    // 2026-12-12 사용자 지시: 최저가·중고·지도·캘린더·키덜트존 어느 화면에서도 같은 토글이
    // 늘 상단 오른쪽에 보여야 하므로, 생성·이동을 밖에서도 부를 수 있게 함수로 노출합니다.
    window.kdEnsureFemToggle = function () {
    var actions = document.querySelector(".topbar .head-actions") || document.querySelector(".head-actions");
    if (actions && !document.getElementById("femToggle")) {
      var ft = document.createElement("button");
      ft.type = "button";
      ft.id = "femToggle";
      ft.className = "fem-switch";
      ft.setAttribute("role", "switch");
      ft.setAttribute("aria-checked", "false");
      ft.setAttribute("aria-label", "여성 키덜트 모드 (왼쪽 남성 · 오른쪽 여성)");
      ft.title = "왼쪽은 기본(남성) · 오른쪽은 여성 키덜트 모드";
      ft.innerHTML = '<span class="fem-thumb" aria-hidden="true"></span>' +
        '<span class="fem-opt" data-opt="male" aria-hidden="true">' + icon("gamepad", 17) + '</span>' +
        '<span class="fem-opt" data-opt="female" aria-hidden="true">' + icon("ribbon", 17) + '</span>';

      var thumb = ft.querySelector(".fem-thumb");
      var fdrag = { active: false, x0: 0, tx0: 0, max: 0, moved: false, suppress: 0 };

      function femNow() { return !!(window.kdFemaleMode && window.kdFemaleMode()); }
      function femSet(on) {
        if (on === femNow()) return;
        if (window.kdSetFemaleMode) window.kdSetFemaleMode(on, { reload: true });
        try { showToast(on ? "여성 키덜트 모드로 전환했습니다" : "기본(남성) 키덜트 모드로 돌아갔습니다"); } catch (e2) {}
      }
      function femDragEnd() {
        fdrag.active = false;
        ft.classList.remove("dragging");
        if (thumb) thumb.style.transform = "";
      }

      ft.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        var max = thumb ? thumb.offsetWidth : 0;
        if (!max) return;
        fdrag.active = true;
        fdrag.moved = false;
        fdrag.x0 = e.clientX;
        fdrag.max = max;
        fdrag.tx0 = femNow() ? max : 0;
        ft.classList.add("dragging");
        try { ft.setPointerCapture(e.pointerId); } catch (e2) {}
      });

      ft.addEventListener("pointermove", function (e) {
        if (!fdrag.active) return;
        var dx = e.clientX - fdrag.x0;
        if (Math.abs(dx) > 4) fdrag.moved = true;
        var t = Math.max(0, Math.min(fdrag.max, fdrag.tx0 + dx));
        if (thumb) thumb.style.transform = "translateX(" + t + "px)";
      });

      ft.addEventListener("pointerup", function (e) {
        if (!fdrag.active) return;
        var rect = ft.getBoundingClientRect();
        var dx = e.clientX - fdrag.x0;
        var on;
        if (fdrag.moved) on = Math.max(0, Math.min(fdrag.max, fdrag.tx0 + dx)) > fdrag.max / 2;
        else on = (e.clientX - rect.left) >= rect.width / 2; // 탭: 누른 칸으로 이동
        fdrag.suppress = Date.now() + 700;
        femDragEnd();
        femSet(on);
      });

      ft.addEventListener("pointercancel", function () {
        if (!fdrag.active) return;
        femDragEnd();
        ft.classList.toggle("on", femNow());
      });

      // 키보드(Enter/Space)·픽보인터 없는 환경: 클릭으로 전환
      ft.addEventListener("click", function () {
        if (Date.now() < fdrag.suppress) return;
        femSet(!femNow());
      });

      var meBtn0 = $("meHeadBtn");
      if (meBtn0 && meBtn0.parentNode === actions) actions.insertBefore(ft, meBtn0);
      else actions.appendChild(ft);
      return true;
    }
    return false;
    };
    // 상단 [🎮|🎀] 토글을 키덜트존 헤더로 옮겼다가, 닫을 때 원래 자리(♡ 옆)로 되돌립니다.
    window.kdFemToggleMove = function (host, beforeEl) {
      var t = document.getElementById("femToggle");
      if (!t || !host) return false;
      if (beforeEl && beforeEl.parentNode === host) host.insertBefore(t, beforeEl);
      else host.appendChild(t);
      return true;
    };
    window.kdFemToggleHome = function () {
      var t = document.getElementById("femToggle");
      var bar = document.querySelector(".topbar .head-actions") || document.querySelector(".head-actions");
      if (!t || !bar) return;
      var meAnchor = document.getElementById("meHeadBtn");
      if (meAnchor && meAnchor.parentNode === bar) bar.insertBefore(t, meAnchor);
      else bar.appendChild(t);
    };
    window.kdEnsureFemToggle();

    wire();

    // 홈에 머무는 동안 매장 데이터·지도 엔진을 미리 받아 둡니다(지도 탭 첫 진입 대기 0ms).
    // 2026-12-10: 첫 화면 렌더 이후로 미룹니다(부트 즉시 4초짜리 /data/stores.json 이 먼저 나가던 문제).
    try {
      if (window.kdAfterFirstPaint) {
        // 2026-12-31 속도: 첫 화면 예산을 지키도록 매장·지도 엔진 예열은 8초 뒤로 미룹니다(지도 탭을 바로 누르면 openMap 이 즉시 받습니다).
        window.kdAfterFirstPaint(function () { prefetchStores(); }, 8000);
        window.kdAfterFirstPaint(function () { prefetchMapEngine(); }, 9000);
      } else {
        prefetchStores();
        prefetchMapEngine();
      }
    } catch (ePFB) { prefetchStores(); prefetchMapEngine(); }

    // 저장된 모드에 맞춰 토글 표시만 맞춥니다(첫 로딩은 이미 그 모드로 시작).
    if (window.kdFemaleMode && window.kdFemaleMode() && window.kdSetFemaleMode) window.kdSetFemaleMode(true);

    // ?beta=map 으로 들어오면 지도를 바로 연다. (탭을 눌러 닫았다 다시 열 수도 있음)
    if (wantMap) setTimeout(openMap, 60);
    else if (wantCal) setTimeout(function () { try { if (window.kdCalOpen) window.kdCalOpen(); } catch (eWC) {} }, 60);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
