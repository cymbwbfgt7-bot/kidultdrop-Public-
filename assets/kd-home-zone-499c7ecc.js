
(function () {
  "use strict";
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  };
  var fmt = function (n) { return (Number(n) || 0).toLocaleString("ko-KR") + "원"; };
  var toast = function (m) { try { showToast(m); } catch (e) {} };
  var $ = function (id) { return document.getElementById(id); };
  // 저장소: 기존 키덜트드롭 Supabase(site_events 테이블)를 씁니다.
  //   gallery_post  = 글(닉네임·한 줄 소개·태그·좋아요 기준)
  //   gallery_photo = 사진(압축 JPEG 데이터 URL)
  //   gallery_like  = 좋아요 한 건당 한 행(집계해서 표시)
  // publishable 키는 이미 사이트에 공개된 값이라 브라우저에서 그대로 씁니다.
  var SB_URL = "https://zqtiqbtirylxhertjqlg.supabase.co";
  var SB_KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74";
  var SB_EV = SB_URL + "/rest/v1/site_events";
  var SB_H = { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY };
  // 자랑 탭 카테고리 — 키덜트드롭 전체 취급군과 1:1로 맞춥니다.
  // 피드에서는 글 하나가 여러 카테고리에 걸칠 수 있습니다(예: 책상 셋업 = 컴퓨터+데스크테리어+게임).
  var GAL_CATS = [
    // 치이카와·산리오 인기도가 높아 앞줄로 당겼습니다(2026-12-09 사용자 지시).
    ["figure", "피규어"], ["gacha", "가챠"], ["chiikawa", "치이카와"], ["sanrio", "산리오"], ["lego", "레고"],
    ["card", "카드"], ["doll", "인형/봉제"], ["goods", "키링/굿즈"], ["book", "만화책"], ["sylvanian", "실바니안"],
    ["plamo", "프라모델"], ["game", "게임"],
    ["decor", "데스크테리어"], ["pc", "전자·PC"]
  ];
  var GAL_CAT_LABEL = (function () {
    var m = {};
    GAL_CATS.forEach(function (c) { m[c[0]] = c[1]; });
    return m;
  })();
  // 화면에서 감추는 글: 테스트로 올린 글과, 흰 배경 상품 이미지·Wikimedia 스톡으로 채웠던 초기 시드.
  // (브라우저용 publishable 키에는 DELETE 권한이 없어 행은 그대로 두고 목록에서만 뺀다.)
  var GAL_BLOCKED_IDS = { "gmxeuaw34hpp1": 1, "gal-5210": 1, "gal-5218": 1, "gal-px-8811594": 1, "gal-px-17995331": 1, "gmxjxh61yn6fc": 1 };   // gmxjxh61yn6fc = 2026-12-12 '핀 1개 → 2개' 본섭 검증용 글(삭제 토큰이 남지 않아 가림 처리)
  function galBlocked(p) {
    if (!p) return true;
    var id = String(p.id || "");
    if (GAL_BLOCKED_IDS[id]) return true;
    if (KDG.deleted && KDG.deleted[id]) return true;   // 2026-12-12: 사용자가 지운 글
    if (/^seed-/i.test(id)) return true;               // 초기 스톡 시드(공식 추천 조합)
    if (/^테스터/.test(String(p.nick || ""))) return true;
    if (p.official || p.seed) return true;             // 플래그가 남아 있어도 화면에는 띄우지 않습니다.
    return false;
  }
  // 한 글의 카테고리 목록(코드 배열). 예전 글은 category 문자열 하나뿐이라 그걸 1개짜리로 읽습니다.
  function galCats(p) {
    if (!p) return [];
    var list = Array.isArray(p.cats) ? p.cats : null;
    if (!list || !list.length) list = p.cat ? [p.cat] : [];
    var out = [];
    list.forEach(function (c) {
      var s = String(c == null ? "" : c).trim();
      if (!s) return;
      if (!GAL_CAT_LABEL[s]) {
        // 한글 라벨('데스크테리어')로 저장된 값도 코드로 맞춰 줍니다.
        for (var i = 0; i < GAL_CATS.length; i++) if (GAL_CATS[i][1] === s) { s = GAL_CATS[i][0]; break; }
      }
      // 2026-12-09: 홈에서 TV·태블릿을 '전자·PC' 하나로 묶어서 자랑탭도 pc 하나로 합쳤습니다.
      // 예전에 저장된 tv/tablet(또는 'TV'·'태블릿' 라벨)은 pc 로 옮겨 칩 필터에서 빠지지 않게 합니다.
      var lower = s.toLowerCase();
      if (lower === "tv" || lower === "tablet" || s === "태블릿") s = "pc";
      if (out.indexOf(s) < 0) out.push(s);
    });
    return out;
  }
  function galCatTexts(p) {
    return galCats(p).map(function (c) { return GAL_CAT_LABEL[c] || ""; }).filter(Boolean);
  }

  /* ── 피드 정렬 (2026-12-09 사용자 지시) ─────────────────────────────
     1) 실제 유저 글은 운영자·시드 글(gal-*, seed-*, official/seed/isSeed)보다 항상 위 풀.
     2) 각 풀 안에서는 새로고침(페이지 로드·글 목록 재조회)마다 가중 랜덤 순서 —
        좋아요가 많을수록 위에 올 확률만 살짝 우대 (weight = 1 + ln(1+likes) * 0.6).
     3) 한 번 뽑은 순서는 같은 화면 안에서 고정 — 좋아요를 누르거나 모달을 열었다 닫아도
        카드 위치가 튀지 않습니다(시드가 같으면 같은 순서). */
  var GAL_SEED_RE = /^(gal|seed)[-_]/i;
  function galIsSeedPost(p) {
    if (!p) return true;
    if (GAL_SEED_RE.test(String(p.id || ""))) return true;
    return !!(p.official || p.seed || p.isSeed);
  }
  function galFeedRng(seed) {   // xorshift32 — 같은 시드면 항상 같은 수열
    var s = (seed >>> 0) || 0x9e3779b9;
    return function () {
      s ^= (s << 13); s >>>= 0;
      s ^= (s >>> 17);
      s ^= (s << 5); s >>>= 0;
      return s / 4294967296;
    };
  }
  function galFeedHash(str) {
    var h = 2166136261, s = String(str || "");
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  /* ── 남·여 모드별 상위 노출 점수 (2026-12-11 사용자 지시) ────────────────
     "랜덤이되 남자면 레고 / 건담 / 피규어가 상위에 뜨게 하는걸 점수를 높게 주고"
     · 추천(rec) 정렬에서만 씁니다. 최신·인기·검색 결과는 사용자가 고른 기준을 그대로 지킵니다.
     · 점수 = 모드 취향 점수 + 좋아요 보너스(최대 40) + 새로고침마다 바뀌는 지터(0~38)
       → 매번 순서가 조금씩 달라지지만, 모드에 맞는 글은 위쪽에 남습니다.
     · 모드에 맞지 않는 글도 감점만 하고 목록에서 숨기지 않습니다(아래 순위로 노출). */
  var GAL_MODE_CAT = {
    // 남성 모드: 레고·건담(프라모델)·피규어가 최상위, 카드·게임·데스크테리어가 그 아래.
    male:   { lego: 120, plamo: 120, figure: 95, card: 45, game: 45, decor: 35, pc: 30,
              goods: 5, book: 0, doll: -25, gacha: -15, chiikawa: -45, sanrio: -45, sylvanian: -40 },
    // 여성 모드: 산리오·치이카와·실바니안·인형·가챠가 최상위, 굿즈/키링이 그 아래.
    female: { chiikawa: 135, sanrio: 130, sylvanian: 125, doll: 105, gacha: 95, goods: 55,
              figure: 15, book: 5, decor: -5, pc: -5, game: -20, card: -25, lego: -45, plamo: -45 }
  };
  var GAL_MODE_WORDS = {
    male: {
      ip: ["레고", "건담", "건프라", "프라모델", "피규어"],
      core: ["스타워즈", "닌자고", "가면라이더", "포켓몬카드", "스위치", "게임", "데스크테리어"],
      sub: ["키보드", "마우스", "원피스", "주술회전", "귀멸", "드래곤볼"],
      off: ["산리오", "치이카와", "먼작귀", "실바니안", "케어베어", "젤리캣"]
    },
    female: {
      ip: ["산리오", "치이카와", "먼작귀", "실바니안", "케어베어", "젤리캣",
           "쿠로미", "시나모롤", "마이멜로디", "포차코", "폼폼푸린", "헬로키티"],
      core: ["가챠", "인형", "봉제", "마스코트", "미니어처"],
      sub: ["키링", "굿즈", "다꾸", "스티커", "디즈니", "지브리", "토토로"],
      off: ["레고", "건담", "건프라", "프라모델", "스타워즈", "닌자고", "가면라이더"]
    }
  };
  function galModeNow() {
    try { return window.kdFemaleMode && window.kdFemaleMode() ? "female" : "male"; } catch (e) { return "male"; }
  }
  // 글의 문장·태그·핀 제품명을 한 줄로 — 카테고리를 안 골랐어도 제품명으로 취향을 알아봅니다.
  function galPostHaystack(p) {
    var out = [String((p && p.comment) || "")];
    (Array.isArray(p && p.tags) ? p.tags : []).forEach(function (t) { if (t) out.push(String(t.title || t.text || "")); });
    (Array.isArray(p && p.pins) ? p.pins : []).forEach(function (t) { if (t) out.push(String(t.title || t.text || "")); });
    return out.join(" ").toLowerCase();
  }
  function galModeScore(p, mode) {
    var table = GAL_MODE_CAT[mode] || GAL_MODE_CAT.male;
    var s = 0;
    // 카테고리는 '가장 잘 맞는 하나'만 크게 보고, 더 맞는 카테고리가 있으면 소폭만 더합니다.
    // (여러 카테고리를 골랐다는 이유로 엉뚱한 글이 상단을 차지하지 않게 — 2026-12-11 실서버 검수)
    try {
      var vals = [];
      galCats(p).forEach(function (c) { if (table[c] != null) vals.push(table[c]); });
      vals.sort(function (a, b) { return b - a; });
      if (vals.length) {
        s += vals[0];
        for (var i = 1; i < vals.length && i <= 2; i++) if (vals[i] > 0) s += 8;
      }
    } catch (e) {}
    var words = GAL_MODE_WORDS[mode] || GAL_MODE_WORDS.male;
    var hay = galPostHaystack(p);
    var hits = function (list) { var n = 0; list.forEach(function (w) { if (hay.indexOf(w) >= 0) n++; }); return n; };
    var ip = hits(words.ip), core = hits(words.core), sub = hits(words.sub), off = hits(words.off);
    // 같은 계열 낱말을 여러 개 쓴 글(키워드 도배)이 상단을 독점하지 않게 첫 낱말만 크게, 둘째는 조금만 셉니다.
    if (ip) s += 85 + (ip > 1 ? 25 : 0);
    if (core) s += 50 + (core > 1 ? 20 : 0);
    s += Math.min(2, sub) * 22;
    s -= Math.min(2, off) * 45;
    return Math.max(-160, Math.min(230, s));
  }
  // 추천(rec) 정렬: 모드 점수 + 좋아요 + 지터. 지터는 글 id로 뽑아 같은 화면에서는 고정.
  function galRecOrder(pool, seed, mode) {
    var out = pool.map(function (p) {
      var rnd = galFeedRng((seed ^ galFeedHash(String(p.id))) >>> 0);
      var likes = Math.max(0, Number(p && p.likes) || 0);
      var score = galModeScore(p, mode) + Math.min(40, Math.log1p(likes) * 7) + rnd() * 38;
      return { p: p, k: score, tie: rnd() };
    });
    out.sort(function (a, b) { return (b.k - a.k) || (b.tie - a.tie); });
    return out.map(function (o) { return o.p; });
  }
  // 유저 글 풀 → 시드 글 풀 순서로 이어 붙인 목록. 같은 화면에서는 결과를 재사용합니다.
  function galOrderedFeed(list) {
    var ids = list.map(function (p) { return String(p.id); }).join(",");
    var mode = galModeNow();
    var key = String(KDG.feedSeed || "") + "|" + KDG.cat + "|" + mode + "|" + ids;
    if (KDG.orderKey === key && Array.isArray(KDG.orderList) && KDG.orderList.length === list.length) return KDG.orderList;
    var userPosts = [], seedPosts = [];
    list.forEach(function (p) { (galIsSeedPost(p) ? seedPosts : userPosts).push(p); });
    var base = galFeedHash(KDG.feedSeed || "kdgal");
    var ordered = galRecOrder(userPosts, base, mode).concat(galRecOrder(seedPosts, base ^ 0x85ebca6b, mode));
    KDG.orderKey = key;
    KDG.orderList = ordered;
    return ordered;
  }
  var KDG = {
    posts: [],
    deleted: {},        // 2026-12-12: 삭제된 글 id(삭제 기록). 목록·공유 링크 모두에서 빠집니다.
    cat: "all",
    sort: "rec",        // 2026-12-10 · 피드 정렬: rec(추천=유저 우선 가중 랜덤) · new(최신) · hot(인기)
    view: "feed",
    cur: null,
    err: "",
    loading: false,
    tags: [],
    catSel: [],
    minFillTried: false,  // 2026-12-12: '최소 제품 2개' 자동 채우기를 이번 작성에서 이미 시도했는지
    lastQ: "",
    results: [],
    photo: "",
    uploadOrigin: "",
    // 2026-12-09 오늘의집식 사진 위 제품 태그 핀
    pins: [],          // {x,y, id?,title,price,thumb,cat?} 또는 {x,y,text}
    pinIdx: -1,        // 지금 연결 중인 핀 번호(-1이면 없음)
    pinResults: [],    // 핀 연결용 검색 결과
    photoW: 0,
    photoH: 0,
    // 2026-12-10 검색·프사
    q: "",             // 키덜트존 검색어(본문·제품명·닉네임)
    mineOnly: false,   // 상단 '내 글' 필터
    likeOnly: false,   // 상단 '♡ 좋아요' 필터
    avCache: {},       // 글 id → 작성자 프사(data URL)
    avDone: {}         // 프사 조회를 이미 시도한 글 id
  };

  /* ── 프로필 사진(프사) ──────────────────────────────────────────────────
     · 이 기기 localStorage(kd_gal_photo)에 저장하고, 로그인 상태면 계정
       metadata.avatar 에도 같이 넣어 다른 기기에서 이어집니다.
     · 사용자 확정(2026-12-10): 로그인·가입 흐름에는 어떤 프사 단계도 넣지 않고,
       '내 정보' 화면과 키덜트존 상단 아바타에서만 열립니다. */
  var PROF_KEY = "kd_gal_photo";
  var KD_SIL_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8.1" r="4.05"/><path d="M12 13.9c4.32 0 7.72 2.5 8.2 6.7.06.5-.34.9-.85.9H4.65c-.51 0-.91-.4-.85-.9.48-4.2 3.88-6.7 8.2-6.7z"/></svg>';
  var KG_SEARCH_SVG = '<svg class="q-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.7"/><path d="M20.4 20.4l-4.3-4.3"/></svg>';
  function profAccountAvatar() {
    try {
      var u = window.sbUser;
      var a = u && u.user_metadata && u.user_metadata.avatar;
      return (a && /^data:image\//.test(String(a))) ? String(a) : "";
    } catch (e) { return ""; }
  }
  function profGet() {
    try { var v = localStorage.getItem(PROF_KEY); if (v) return v; } catch (e) {}
    var a = profAccountAvatar();
    if (a) { try { localStorage.setItem(PROF_KEY, a); } catch (e2) {} }
    return a;
  }
  function profInner() {
    var src = profGet();
    return src ? '<img src="' + esc(src) + '" alt="">' : KD_SIL_SVG;
  }
  function profHtml(size) {
    var n = Number(size) || 36;
    return '<span class="kd-av" style="width:' + n + 'px;height:' + n + 'px">' + profInner() + "</span>";
  }
  function profRefresh() {
    var nodes = document.querySelectorAll("[data-kdav]");
    for (var i = 0; i < nodes.length; i++) nodes[i].innerHTML = profInner();
    // 키덜트존 상단 아바타는 버튼 자체가 자리라서 통째로 다시 그립니다.
    var my = $("kdGalMyAv");
    if (my) my.innerHTML = profHtml(36);
    var me = $("meModal");
    if (me && me.classList.contains("open") && typeof window.renderMeBody === "function") window.renderMeBody();
  }
  function profPutAccount(av) {
    if (!kdGalLoggedIn() || !window.sbFetch) return;
    window.sbFetch("/auth/v1/user", { method: "PUT", body: JSON.stringify({ data: { avatar: av || "" } }) })
      .then(function () {
        try { window.sbUser.user_metadata = Object.assign({}, window.sbUser.user_metadata || {}, { avatar: av || "" }); } catch (e) {}
      })
      .catch(function () {});
  }
  function profSave(dataUrl) {
    if (!dataUrl) return;
    try { localStorage.setItem(PROF_KEY, dataUrl); } catch (e) {}
    profPutAccount(dataUrl);
    profRefresh();
  }
  function profClear() {
    try { localStorage.removeItem(PROF_KEY); } catch (e) {}
    // 계정 metadata의 예전 값이 바로 되살아나지 않도록 메모리에서도 먼저 지웁니다.
    try { if (window.sbUser) window.sbUser.user_metadata = Object.assign({}, window.sbUser.user_metadata || {}, { avatar: "" }); } catch (eM) {}
    profPutAccount("");
    profRefresh();
  }
  function openAvatarSheet() {
    var m = $("kdAvModal");
    if (!m) return;
    var prev = $("kdAvPrev");
    if (prev) prev.innerHTML = profHtml(96);
    var del = $("kdAvDel");
    if (del) del.disabled = !profGet();
    m.classList.add("open");
  }
  function closeAvatarSheet() {
    var m = $("kdAvModal");
    if (m) m.classList.remove("open");
  }
  // 올린 사진 → 정사각형 가운데 크롭 128×128 JPEG(quality ~0.75)로 줄여 저장.
  // 화질을 낮추며 10~25KB 안으로 맞추고, 그래도 크면 112·96px로 한 단계씩 줄입니다.
  function avatarFromFile(f) {
    if (!f || !/^image\//.test(f.type || "")) { toast("이미지 파일을 골라 주세요"); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || img.width || 0;
        var h = img.naturalHeight || img.height || 0;
        var side = Math.min(w, h) || 1;
        var sx = Math.max(0, (w - side) / 2), sy = Math.max(0, (h - side) / 2);
        var sizes = [128, 112, 96];
        var qs = [0.78, 0.7, 0.62];
        var out = "";
        for (var si = 0; si < sizes.length && !out; si++) {
          for (var qi = 0; qi < qs.length; qi++) {
            var px = sizes[si];
            var c = document.createElement("canvas");
            c.width = px; c.height = px;
            var g = c.getContext("2d");
            if (!g) break;
            g.fillStyle = "#fff"; g.fillRect(0, 0, px, px);   // 투명 PNG → 흰 배경
            try { g.imageSmoothingQuality = "high"; } catch (eS) {}
            g.drawImage(img, sx, sy, side, side, 0, 0, px, px);
            out = c.toDataURL("image/jpeg", qs[qi]);
            if (out.length <= 29000) break;   // base64 29,000자 ≈ 원본 21KB
            out = "";
          }
        }
        if (!out) { toast("사진을 줄이지 못했어요. 다른 사진으로 해 주세요"); return; }
        profSave(out);
        var prev = $("kdAvPrev"); if (prev) prev.innerHTML = profHtml(96);
        var del = $("kdAvDel"); if (del) del.disabled = false;
        toast("프로필 사진을 저장했어요");
      };
      img.onerror = function () { toast("이미지를 읽지 못했어요"); };
      img.src = String(fr.result || "");
    };
    fr.onerror = function () { toast("파일을 읽지 못했어요"); };
    fr.readAsDataURL(f);
  }
  (function wireAvatarSheet() {
    var m = $("kdAvModal");
    if (!m) return;
    var pick = $("kdAvPick"), file = $("kdAvFile"), del = $("kdAvDel"), close = $("kdAvClose");
    if (pick && file) pick.addEventListener("click", function () { file.click(); });
    if (file) file.addEventListener("change", function () {
      var f = file.files && file.files[0];
      try { file.value = ""; } catch (eV) {}
      if (f) avatarFromFile(f);
    });
    if (del) del.addEventListener("click", function () {
      profClear();
      var prev = $("kdAvPrev"); if (prev) prev.innerHTML = profHtml(96);
      del.disabled = true;
      toast("프로필 사진을 지웠어요");
    });
    if (close) close.addEventListener("click", closeAvatarSheet);
  })();
  window.kdProfile = { get: profGet, inner: profInner, html: profHtml, refresh: profRefresh, save: profSave, clear: profClear, open: openAvatarSheet };

  // 글의 핀 목록 — 예전 글(핀 없음)은 빈 배열이라 예전 화면 그대로 동작합니다.
  function galPins(p) {
    var raw = p && p.pins;
    if (!Array.isArray(raw) || !raw.length) return [];
    var out = [];
    raw.forEach(function (x) {
      if (!x) return;
      var px = Number(x.x), py = Number(x.y);
      if (!isFinite(px) || !isFinite(py)) return;
      px = Math.max(0, Math.min(100, px));
      py = Math.max(0, Math.min(100, py));
      if (x.text) {
        var nm = String(x.text).trim().slice(0, 60);
        if (nm) out.push({ x: px, y: py, text: nm });
        return;
      }
      if (!x.id && !x.title) return;
      out.push({ x: px, y: py, id: String(x.id || ""), title: String(x.title || ""), price: Number(x.price) || 0, thumb: String(x.thumb || ""), cat: String(x.cat || ""), url: String(x.url || "") });
    });
    return out.slice(0, 5);
  }
  // 사진을 정사각 썸네일에 cover로 자를 때, 핀 좌표(%·원본 기준)를 화면 안 위치로 보정합니다.
  function pinCoverPos(pin, pw, ph) {
    var x = Number(pin && pin.x) || 0, y = Number(pin && pin.y) || 0;
    var w = Number(pw) || 0, h = Number(ph) || 0;
    if (!(w > 0) || !(h > 0)) return { x: x, y: y };
    var k = 1 / Math.min(w, h);
    var dw = w * k, dh = h * k;
    var ox = (1 - dw) / 2, oy = (1 - dh) / 2;
    return { x: (ox + (x / 100) * dw) * 100, y: (oy + (y / 100) * dh) * 100 };
  }
  // 사진 위에 보여 줄 핀 — 작성자가 찍은 핀이 있으면 그대로, 없으면(예전 글) 제품 수만큼 자동 배치.
  // 핀 순서 = 제품 순서라, 핀을 누르면 아래 스트립의 같은 제품으로 이어집니다(2026-12-10).
  var GAL_AUTO_PIN_POS = [[67, 25], [29, 52], [76, 68], [41, 82]];
  function galDisplayPins(p) {
    var pins = galPins(p);
    if (pins.length) return pins;
    var tags = (p && Array.isArray(p.tags)) ? p.tags : [];
    if (!tags.length) return [];
    return tags.slice(0, GAL_AUTO_PIN_POS.length).map(function (t, i) {
      var pos = GAL_AUTO_PIN_POS[i];
      return { x: pos[0], y: pos[1], auto: true, id: t.id || "", title: t.title || "", price: t.price || 0, thumb: t.thumb || "", cat: t.cat || "" };
    });
  }
  // 사진 위 핀 도트 — 상세 사진(원본 비율)에 놓습니다. (＋ 표시, 누르면 제품 모달)
  function pinDotsHtml(p, mode) {
    var pins = mode === "cover" ? galPins(p) : galDisplayPins(p);
    if (!pins.length) return "";
    var square = mode === "cover";
    return '<div class="kg-pins' + (square ? " cover" : "") + '">' + pins.map(function (pin, i) {
      var pos = square ? pinCoverPos(pin, p.photoW, p.photoH) : { x: pin.x, y: pin.y };
      return '<span class="kg-pin" data-pin="' + i + '" style="left:' + pos.x.toFixed(2) + '%;top:' + pos.y.toFixed(2) + '%" role="button" tabindex="0" aria-label="' +
        esc(pin.text || pin.title || "제품") + ' 핀"><i>+</i></span>';
    }).join("") + "</div>";
  }

  /* ────────────────────────── 유틸 ────────────────────────── */
  /* 사진 경로 */
  // 예전 행은 beta.kidultdrop.pages.dev 같은 도메인 절대주소로 저장돼 있습니다. 지금 접속한 도메인(운영·베타·로컬)에서
  // 그대로 열리도록 경로만 떼어 씁니다. (2026-12-09)
  function galPhotoUrl(u) {
    var s = String(u || "").trim();
    if (!s) return "";
    if (/^https?:\/\/[^/]*kidultdrop[^/]*\//i.test(s)) {
      try { s = new URL(s).pathname; } catch (e) {}
    }
    return s;
  }
  // 사진이 한 번 안 뜨면 ① 캐시를 피해 한 번 더 받고 ② 이미지 프록시(/api/img)로 바꿉니다.
  //    프록시는 에누리에서 사진이 404 난 상품을 카탈로그 대표사진으로 되살려 줍니다(2026-12-09).
  // ③ 그래도 안 되면 '사진을 불러오지 못했어요' 회색 문구 대신 카테고리 아이콘 자리로 바꿉니다.
  function kdImgHealStep(img) {
    var step = img.getAttribute("data-imgstep") || "0";
    var src = img.getAttribute("src") || "";
    if (step === "0") {
      img.setAttribute("data-imgstep", "1");
      if (src) img.setAttribute("src", src + (src.indexOf("?") >= 0 ? "&" : "?") + "r=1");
      return true;
    }
    if (step === "1") {
      img.setAttribute("data-imgstep", "2");
      var base = src.replace(/[?&]r=1$/, "");
      if (base && !/^\/api\/img/.test(base) && !/^data:/.test(base)) {
        try { base = new URL(base, location.href).href; } catch (e) {}
        img.setAttribute("src", "/api/img?url=" + encodeURIComponent(base));
        return true;
      }
    }
    return false;
  }
  window.kdGalImgErr = function (img) {
    try {
      if (kdImgHealStep(img)) return;
      var box = img.closest(".kg-img") || img.closest(".kgd-img") || img.closest(".kgd-tag") || img.closest(".kgd-sim-thumb");
      if (box) box.classList.add("broken");
      else img.style.display = "none";
    } catch (e) {}
  };
  // 2026-12-12(QA F): 상세 '사진 속 제품' 카드의 썸네일이 404면 피드 카드처럼
  // 깨진 이미지 자국을 남기지 않고, 그 자리를 카테고리 아이콘으로 바꿉니다.
  window.kdStripImgErr = function (img) {
    try {
      var cat = (img && img.getAttribute && img.getAttribute("data-cat")) || "";
      var span = document.createElement("span");
      span.className = "sp-kw";
      span.setAttribute("aria-hidden", "true");
      span.innerHTML = kdCatSvg(cat);
      if (img && img.parentNode) img.parentNode.replaceChild(span, img);
    } catch (e) {}
  };
  window.kdImgHealStep = kdImgHealStep;

  function timeAgo(iso) {
    var t = Date.parse(iso || "") || 0;
    if (!t) return "";
    var d = Math.max(0, Date.now() - t);
    var m = Math.floor(d / 60000);
    if (m < 1) return "방금 전";
    if (m < 60) return m + "분 전";
    var h = Math.floor(m / 60);
    if (h < 24) return h + "시간 전";
    var day = Math.floor(h / 24);
    if (day < 7) return day + "일 전";
    var dt = new Date(t);
    return (dt.getMonth() + 1) + "월 " + dt.getDate() + "일";
  }
  function tagName(title) {
    var s = String(title || "").replace(/\[[^\]]*\]/g, " ").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    var m = s.match(/(?:^|\s)(\d{4,6})(?:\s|$)/);
    var words = s.split(" ").filter(Boolean);
    if (m && words.length > 2) {
      var idx = words.indexOf(m[1]);
      var head = words.slice(0, Math.max(2, Math.min(idx + 1, 3))).join(" ");
      return head.length > 24 ? head.slice(0, 24) + "…" : head;
    }
    return s.length > 22 ? s.slice(0, 22) + "…" : s;
  }
  // 작성자 닉네임: 계정(user_metadata.nickname → username) → 로컬 캐시 순서.
  function kdGalUserNick() {
    try {
      var u = window.sbUser;
      if (u && u.user_metadata) {
        var n = String(u.user_metadata.nickname || u.user_metadata.username || "").trim();
        if (n) return n.slice(0, 12);
      }
      if (window.sbUsername) return String(window.sbUsername).trim().slice(0, 12);
    } catch (e) {}
    try { return String(localStorage.getItem("kd_gal_nick") || "").trim().slice(0, 12); } catch (e2) { return ""; }
  }
  function kdGalLoggedIn() {
    try { return !!(window.sbUser); } catch (e) { return false; }
  }

  /* ────────────────────────── 내 글 삭제 (2026-12-12) ──────────────────────────
     브라우저 키로는 서버 행을 못 지우므로(DELETE·UPDATE 권한 없음),
     ① 글마다 발급한 삭제 토큰을 이 기기에 두고 → ② /api/gal-del 이 본인 글임을 확인한 뒤
     ③ 서버 비밀키가 있으면 실제 삭제, 없으면 '삭제 기록(gallery_del)' 행을 남겨 모든 기기 화면에서 빠지도록 합니다.
     삭제 기록은 토큰 해시가 맞아야만 효력이 있어, 남의 글을 지우는 데 손 쓸 수 없습니다. */
  function kdNewToken() {
    try {
      if (window.crypto && crypto.getRandomValues) {
        var a = new Uint8Array(16);
        crypto.getRandomValues(a);
        var s = "";
        for (var i = 0; i < a.length; i++) s += ("0" + a[i].toString(16)).slice(-2);
        return s;
      }
    } catch (e) {}
    return "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
  }
  function kdSha256Hex(s) {
    var str = String(s == null ? "" : s);
    try {
      if (window.crypto && crypto.subtle && window.TextEncoder) {
        return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
          var b = new Uint8Array(buf), out = "";
          for (var i = 0; i < b.length; i++) out += ("0" + b[i].toString(16)).slice(-2);
          return out;
        }).catch(function () { return "x" + str; });
      }
    } catch (e) {}
    return Promise.resolve("x" + str);
  }
  function kdDelTokGet(id) {
    try { return String(localStorage.getItem("kd_gal_del_" + String(id || "")) || ""); } catch (e) { return ""; }
  }
  function kdDelTokSet(id, tok) {
    if (!id || !tok) return;
    try { localStorage.setItem("kd_gal_del_" + String(id), String(tok)); } catch (e) {}
  }
  // 본인 글인가 — 이 기기의 삭제 토큰이 있거나, 로그인 계정 id가 글의 uid와 같으면 본인 글.
  function kdOwnPost(p) {
    if (!p || !p.id) return false;
    if (p.seed || p.official) return false;
    if (kdDelTokGet(p.id)) return true;
    try { if (p.uid && window.sbUser && String(window.sbUser.id) === String(p.uid)) return true; } catch (e) {}
    return false;
  }
  // 화면에서 감춘 글 — 모든 기기·새로고침에서도 유지됩니다.
  function kdGalMarkDeleted(id) {
    var sid = String(id || "");
    if (!sid) return;
    KDG.deleted[sid] = 1;
    try {
      KDG.posts = (KDG.posts || []).filter(function (p) { return String(p.id) !== sid; });
    } catch (e) {}
    // 이 기기에만 저장했던 글이면 저장소에서도 지웁니다.
    try {
      var list = loadLocal().filter(function (p) { return String(p && p.id) !== sid; });
      localStorage.setItem("kd_gal_posts", JSON.stringify(list));
    } catch (e2) {}
    try { localStorage.removeItem("kd_gal_del_" + sid); } catch (e3) {}
  }
  /* 삭제 기록 읽기 — 글의 dt(토큰 해시) 또는 uid(계정 id)와 맞아떨어져야만 지운 글로 봅니다. */
  function kdDelMetaRows(rows) {
    return (rows || []).map(function (row) {
      var m = (row && row.meta) || {};
      var sid = String((row && row.session_id) || "");
      if (!sid) return null;
      if (m.tok) return kdSha256Hex(String(m.tok)).then(function (h) { return { id: sid, hash: h, uid: "" }; });
      if (m.uid) return { id: sid, hash: "", uid: String(m.uid) };
      return null;
    }).filter(Boolean);
  }
  function kdDelApply(posts) {
    return fetch(SB_EV + "?event_type=eq.gallery_del&select=session_id,meta&limit=1000", { headers: SB_H })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) { return Promise.all(kdDelMetaRows(rows)); })
      .then(function (marks) {
        var byHash = {}, byUid = {};
        (marks || []).forEach(function (x) {
          if (!x) return;
          if (x.hash) byHash[x.id] = x.hash;
          else if (x.uid) byUid[x.id] = x.uid;
        });
        (posts || []).forEach(function (p) {
          if (!p || !p.id) return;
          if (p.dt && byHash[p.id] && String(p.dt) === byHash[p.id]) KDG.deleted[p.id] = 1;
          else if (p.uid && byUid[p.id] && String(p.uid) === byUid[p.id]) KDG.deleted[p.id] = 1;
        });
        return (posts || []).filter(function (p) { return !galBlocked(p); });
      })
      .catch(function () { return posts || []; });
  }
  // 공유 링크·단건 조회용 — 그 글 하나만 삭제 여부를 확인합니다.
  function kdDelCheckOne(p) {
    if (!p || !p.id) return Promise.resolve();
    // session_id 도 함께 받아야 kdDelMetaRows 가 행을 버리지 않습니다(2026-12-12 수정).
    return fetch(SB_EV + "?event_type=eq.gallery_del&session_id=eq." + encodeURIComponent(String(p.id)) + "&select=session_id,meta&limit=5", { headers: SB_H })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        (rows || []).forEach(function (r) { if (r && !r.session_id) r.session_id = String(p.id); });
        return Promise.all(kdDelMetaRows(rows));
      })
      .then(function (marks) {
        (marks || []).forEach(function (x) {
          if (!x) return;
          if (x.hash && p.dt && String(p.dt) === x.hash) p.deleted = true;
          else if (x.uid && p.uid && String(p.uid) === x.uid) p.deleted = true;
        });
      })
      .catch(function () {});
  }

  function kdDeleteAsk() {
    var bar = $("kdGalOwn");
    if (!bar) return;
    bar.innerHTML = '<span class="kd-own-q">이 글을 삭제할까요?</span>' +
      '<button type="button" class="kd-own-no" data-dlno="1">↩ 취소</button>' +
      '<button type="button" class="kd-own-yes" data-dlyes="1">삭제</button>';
  }
  function kdDeleteReset() {
    var bar = $("kdGalOwn");
    if (!bar) return;
    bar.innerHTML = '<button type="button" class="kd-own-del" id="kdGalDel">글 삭제</button>';
  }
  function kdDeletePost() {
    var p = KDG.cur;
    if (!p || !p.id) return;
    if (!kdOwnPost(p)) { toast("내 글만 삭제할 수 있어요"); return; }
    var bar = $("kdGalOwn");
    if (bar) bar.innerHTML = '<span class="kd-own-q">삭제하는 중…</span>';
    var at = "";
    try { at = String(window.kdSbAccessToken || ""); } catch (e) {}
    fetch("/api/gal-del", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ id: String(p.id), token: kdDelTokGet(p.id) || "", at: at })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.error) || "삭제하지 못했어요. 잠시 뒤 다시 시도해 주세요");
        kdGalMarkDeleted(p.id);
        toast("글을 삭제했어요");
        renderFeed();
      })
      .catch(function (err) {
        kdDeleteReset();
        toast((err && err.message && err.message.length < 40) ? err.message : "삭제하지 못했어요. 잠시 뒤 다시 시도해 주세요");
      });
  }

  function catLabel(c) {
    return GAL_CAT_LABEL[c] || { tablet: "전자·PC", tv: "전자·PC", book: "만화책" }[c] || "";
  }

  /* ────────────────────────── 목록 불러오기 ────────────────────────── */
  // 서버 저장이 아직 연결되지 않은 동안(베타)에는 올린 글을 이 기기에 저장해 바로 보이게 합니다.
  function loadLocal() {
    try {
      var raw = localStorage.getItem("kd_gal_posts");
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveLocal(p) {
    try {
      var list = loadLocal();
      list.unshift(p);
      localStorage.setItem("kd_gal_posts", JSON.stringify(list.slice(0, 30)));
    } catch (e) {}
  }
  function mergeLocal(posts) {
    var local = loadLocal().map(function (p) {
      p.local = true;
      return p;
    });
    var seen = {};
    var out = [];
    local.concat(posts || []).forEach(function (p) {
      if (!p || !p.id || seen[p.id]) return;
      seen[p.id] = 1;
      out.push(p);
    });
    return out.filter(function (p) { return !galBlocked(p); });
  }
  function sbPostRow(p) {
    return {
      event_type: "gallery_post",
      session_id: p.id,
      page_path: "/gallery",
      meta: {
        nick: p.nick,
        comment: p.comment,
        cat: p.cat || "",
        cats: (Array.isArray(p.cats) && p.cats.length ? p.cats : (p.cat ? [p.cat] : [])),
        tags: p.tags || [],
        pins: Array.isArray(p.pins) ? p.pins : [],
        photoW: Number(p.photoW) || 0,
        photoH: Number(p.photoH) || 0,
        credit: p.credit || "",
        insta: p.insta || "",
        photo: /^https?:/i.test(String(p.photo || "")) ? p.photo : "",
        // 2026-12-12: 글 소유 확인용 — 삭제 토큰 해시(dt)·계정 id(uid). 토큰 원본은 글에 남기지 않습니다.
        dt: p.dt || "",
        uid: p.uid || "",
        created_at: p.created_at
      }
    };
  }

  // Supabase site_events 한 행 → 화면 글 객체 (목록·공유 링크 직조회가 같은 모양을 쓰게 한 곳에 둔다)
  function galPostFromRow(r) {
    if (!r) return null;
    var m = r.meta || {};
    var p = {
      id: r.session_id,
      nick: m.nick || "",
      comment: m.comment || "",
      cat: m.cat || "",
      cats: Array.isArray(m.cats) ? m.cats.slice(0, 8) : (m.cat ? [m.cat] : []),
      tags: Array.isArray(m.tags) ? m.tags : [],
      pins: Array.isArray(m.pins) ? m.pins : [],
      photoW: Number(m.photoW) || 0,
      photoH: Number(m.photoH) || 0,
      official: !!m.official,
      seed: !!m.official,
      credit: m.credit || "",
      insta: m.insta || m.instagram || "",
      photo: m.photo || "",
      dt: m.dt || "",
      uid: m.uid || "",
      likes: Number(m.likes_base) || 0,
      created_at: m.created_at || r.created_at
    };
    return p.id && p.comment ? p : null;
  }

  function loadPosts() {
    KDG.loading = true;
    KDG.err = "";
    // 새로고침(= 글 목록을 새로 부를 때)마다 피드 순서를 새로 뽑습니다.
    KDG.feedSeed = String(Date.now()) + ":" + Math.random().toString(36).slice(2);
    KDG.orderKey = "";
    KDG.orderList = [];
    // 카테고리가 여러 개 붙는 글이라 서버에서 cat 하나로 거르지 않고, 다 받아 화면에서 추립니다.
    var q = SB_EV + "?event_type=eq.gallery_post&select=session_id,meta,created_at&order=created_at.desc&limit=500";
    fetch(q, { headers: SB_H })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) {
        if (!Array.isArray(rows)) throw new Error("bad");
        var posts = rows.map(galPostFromRow).filter(Boolean);
        // 같은 id 글이 여러 행으로 들어온 경우(수정·중복 등록) 최신 행만 남깁니다.
        var seenId = {};
        posts = posts.filter(function (p) {
          if (seenId[p.id]) return false;
          seenId[p.id] = 1;
          return true;
        });
        posts = posts.filter(function (p) { return !galBlocked(p); });
        var noPhoto = posts.filter(function (p) { return !p.photo; }).map(function (p) { return p.id; });
        var jobs = [];
        if (noPhoto.length) {
          var inList = "(" + noPhoto.slice(0, 40).map(function (id) { return '"' + String(id).replace(/"/g, "") + '"'; }).join(",") + ")";
          jobs.push(fetch(SB_EV + "?event_type=eq.gallery_photo&session_id=in." + encodeURIComponent(inList) + "&select=session_id,meta", { headers: SB_H })
            .then(function (r) { return r.ok ? r.json() : []; })
            .then(function (ph) {
              var mapP = {};
              (ph || []).forEach(function (row) { mapP[row.session_id] = (row.meta || {}).photo || ""; });
              posts.forEach(function (p) { if (!p.photo && mapP[p.id]) p.photo = mapP[p.id]; });
            }).catch(function () {}));
        }
        jobs.push(fetch(SB_EV + "?event_type=eq.gallery_like&select=session_id&limit=1000", { headers: SB_H })
          .then(function (r) { return r.ok ? r.json() : []; })
          .then(function (lk) {
            var cnt = {};
            (lk || []).forEach(function (row) { cnt[row.session_id] = (cnt[row.session_id] || 0) + 1; });
            posts.forEach(function (p) { p.likes = (Number(p.likes) || 0) + (cnt[p.id] || 0); });
          }).catch(function () {}));
        return Promise.all(jobs).then(function () { return posts; });
      })
      // 2026-12-12: 사용자가 지운 글(삭제 기록)을 확인해 목록에서 뺍니다.
      .then(function (posts) { return kdDelApply(posts); })
      .then(function (posts) {
        KDG.posts = mergeLocal(posts);
        KDG.loading = false;
        KDG.loadedAt = Date.now();
        // 공유 링크(?gal=)로 상세를 먼저 연 경우, 목록이 늦게 도착하면 '다른 장식장'만 뒤에 채워 줍니다.
        if (KDG.view === "detail" && KDG.cur && !document.querySelector(".kgd-more")) {
          try {
            var dBody = $("kdGalBody");
            if (dBody) dBody.insertAdjacentHTML("beforeend", galMoreHtml(KDG.cur));
          } catch (em) {}
        }
        // 공유 링크(?gal=)로 연 상세나 '자랑하기' 글쓰기가 먼저 떴으면 피드로 덮어쓰지 않습니다.
        // (글 목록이 늦게 도착해 방금 연 글쓰기 화면이 사라지던 문제, 2026-12-10)
        if (KDG.view === "detail" || KDG.view === "write") return;
        renderFeed();
        // 목록이 늦게 도착했을 때는 이제 목록에서 바로 열어 줍니다.
        kdGalOpenWanted();
      })
      .catch(function () {
        KDG.loading = false;
        KDG.posts = mergeLocal([]);
        if (!KDG.posts.length) KDG.err = "자랑 글을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.";
        if (KDG.view === "detail" || KDG.view === "write") return;
        renderFeed();
      });
  }

  // 글 저장: 사진 행 → 글 행 순서로 넣습니다.
  function sbSavePost(p) {
    var photoRow = {
      event_type: "gallery_photo",
      session_id: p.id,
      page_path: "/gallery",
      meta: { photo: p.photo }
    };
    return fetch(SB_EV, { method: "POST", headers: Object.assign({ "Content-Type": "application/json", Prefer: "return=minimal" }, SB_H), body: JSON.stringify(photoRow) })
      .then(function (r1) {
        if (!r1.ok) throw new Error("photo");
        return fetch(SB_EV, { method: "POST", headers: Object.assign({ "Content-Type": "application/json", Prefer: "return=minimal" }, SB_H), body: JSON.stringify(sbPostRow(p)) });
      })
      .then(function (r2) {
        if (!r2.ok) throw new Error("post");
        // 프사가 있으면 글과 함께 저장 — 상세를 열 때 작성자 아바타로 씁니다.
        if (p.av) sbSaveAvatar(p.id, p.av).catch(function () {});
        return p;
      });
  }
  // 프사 한 건 저장(글당 한 행). 상세 화면에서만 불러 피드 용량을 늘리지 않습니다.
  function sbSaveAvatar(id, av) {
    if (!id || !av) return Promise.resolve();
    var row = {
      event_type: "gallery_avatar",
      session_id: id,
      page_path: "/gallery",
      meta: { av: String(av).slice(0, 60000) }
    };
    return fetch(SB_EV, { method: "POST", headers: Object.assign({ "Content-Type": "application/json", Prefer: "return=minimal" }, SB_H), body: JSON.stringify(row) });
  }

  // 카테고리 아이콘(사진 자리 대체용) — CAT_SVG 전역 정의를 그대로 씁니다.
  function kdCatSvg(cat) {
    try { if (cat && CAT_SVG[cat]) return CAT_SVG[cat]; } catch (e) {}
    try { return CAT_SVG.lego || ""; } catch (e2) { return ""; }
  }

  // 카드 사진 위 다크 글래스 태그 수 · 화이트 글래스 최저가 pill 아이콘/마크업
  var KG_TAG_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.9 2.4h6.1a3.6 3.6 0 0 1 3.6 3.6v6.1a3.6 3.6 0 0 1-1 2.5l-7 7a2.6 2.6 0 0 1-3.7 0l-7.4-7.4a2.6 2.6 0 0 1 0-3.7l7-7a3.6 3.6 0 0 1 2.4-1.1z"/><circle cx="16.4" cy="7.6" r="1.7" fill="rgba(17,19,24,.55)"/></svg>';
  var KG_HEART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.1c-1.2-.8-7.4-4.8-9.1-9.2C1.5 7.1 3.7 4 7 4c2 0 3.7 1.1 5 2.9C13.3 5.1 15 4 17 4c3.3 0 5.5 3.1 4.1 6.9-1.7 4.4-7.9 8.4-9.1 9.2z"/></svg>';
  var KG_CAM_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7.6h2.2l1.3-2h7.9l1.3 2h2.3a1.6 1.6 0 0 1 1.6 1.6v8.4a1.6 1.6 0 0 1-1.6 1.6H4.5a1.6 1.6 0 0 1-1.6-1.6V9.2a1.6 1.6 0 0 1 1.6-1.6z"/><circle cx="12" cy="13.1" r="3.1"/></svg>';
  var KG_REFRESH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 4.6V11h-6.4"/></svg>';

  // 글에 연결된 제품 중 가장 싼 것 — 가격을 아는 제품만 봅니다.
  function galCheapest(p) {
    var list = galTagListOf(p);
    var best = null;
    (list || []).forEach(function (t) {
      if (!t || t.text) return;
      var pr = 0;
      try { pr = galTagPrice(t).price; } catch (e) { pr = Number(t.price) || 0; }
      if (!(pr > 0)) return;
      if (!best || pr < best.price) best = { tag: t, price: pr };
    });
    return best;
  }
  // 글의 표시용 제품 목록 — 핀 순서(핀 있음) 또는 예전 태그 순서. 상세·스트립·카드 가격이 같은 순서를 씁니다.
  function galTagListOf(p) {
    var pins = galPins(p);
    if (pins.length) {
      // 2026-12-12(QA A): 예전에는 핀이 있으면 글쓴이가 넣은 '상품 링크(url)'를 통째로 버려,
      // 핀을 쓴 글은 상세 '사진 속 제품' 카드를 눌러도 제휴 링크로 나가지 못했습니다.
      // 핀과 같은 상품(id 일치 → 같은 순서)의 태그에서 url 을 찾아 핀 카드에 실어 줍니다.
      var tags = (p && Array.isArray(p.tags)) ? p.tags : [];
      var out = [];
      var seen = {};
      pins.forEach(function (pin, i) {
        if (pin.text) { out.push({ text: pin.text }); return; }
        var t = null;
        for (var j = 0; j < tags.length; j++) {
          var c = tags[j];
          if (!c || c.text) continue;
          if (pin.id && String(c.id || "") === String(pin.id)) { t = c; break; }
        }
        if (!t) t = tags[i] || null;
        if (pin.id) seen[String(pin.id)] = 1;
        out.push({ id: pin.id, title: pin.title, price: pin.price, thumb: pin.thumb, cat: pin.cat, url: pin.url || (t && t.url) || "" });
      });
      // 2026-12-12: 핀으로 찍지 않고 '상품명만 적기'로 붙인 제품도 스트립에 함께 보여 줍니다.
      tags.forEach(function (t) {
        if (!t || t.text) return;
        var k = String(t.id || t.title || "");
        if (!k || seen[k]) return;
        seen[k] = 1;
        out.push(t);
      });
      return out.slice(0, 5);
    }
    return (p && Array.isArray(p.tags)) ? p.tags.slice() : [];
  }
  // 글에 연결된 제품 수(핀 또는 예전 태그) — 카드 좌상단 '🏷 N'.
  function galTagCount(p) {
    try { return galTagListOf(p).length; } catch (e) { return 0; }
  }

  function cardHtml(p, idx) {
    var fbCat = "lego";
    try { fbCat = (galCats(p) || [])[0] || "lego"; } catch (eCat) {}
    var cnt = galTagCount(p);
    var cheap = galCheapest(p);
    // 2026-12-09: 모든 카드가 lazy 라 iOS 웹뷰 첫 화면 상단 카드가 회색 빈칸으로 남았습니다.
    // 화면에 바로 보이는 앞 10장은 즉시 로드(eager·high)하고 그 뒤만 lazy 로 둡니다.
    var eager = typeof idx === "number" && idx < 10;
    var loadAttr = eager ? ' loading="eager" fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async" fetchpriority="low"';
    return (
      '<button class="kg-card" type="button" data-gid="' + esc(p.id) + '">' +
      '<div class="kg-img"><img src="' + esc(galPhotoUrl(p.photo)) + '" alt=""' + loadAttr + ' referrerpolicy="no-referrer"' +
      ' onerror="kdGalImgErr(this)">' +
      (cnt ? '<span class="kg-badge">' + KG_TAG_SVG + cnt + "</span>" : "") +
      '<span class="kg-img-fb" aria-hidden="true">' + kdCatSvg(fbCat) + "</span></div>" +
      '<div class="kg-title">' + esc(p.comment) + "</div>" +
      '<div class="kg-foot"><span class="kg-nick">' + esc(p.nick) + (p.local ? ' <i class="kg-local">이 기기</i>' : "") + '</span>' +
      (p.insta ? '<span class="kg-insta">@' + esc(instaHandle(p.insta)) + "</span>" : "") +
      '<span class="kg-like">' + KG_HEART_SVG + (Number(p.likes) || 0) + "</span></div>" +
      "</button>"
    );
  }

  // 자랑 탭 인피드 AD — 7칸마다 1칸(2026-12-09 사용자 지시: "자랑탭에다가 ad 중간중간에").
  // 현재 모드(남/여)에 맞는 제휴 상품을 고르고, 가격 오류·바가지 매물은 애드 풀에서 빠집니다.
  // 2026-12-10: 글 카드와 같은 균일 크롭·2줄 리듬으로 다시 맞췄습니다(AD 배지 + 최저가 pill).
  function galAdHtml(ad) {
    if (!ad || !ad.url) return "";
    var now = Number(ad.now) || 0;
    var orig = Number(ad.orig) || 0;
    var pct = orig > now && now > 0 ? Math.round((1 - now / orig) * 100) : 0;
    return (
      '<a class="kg-ad" href="' + esc(ad.url) + '" target="_blank" rel="noopener sponsored" data-cta="gal_ad" data-track-mall="AD">' +
      '<div class="kg-img kg-ad-img' + (ad.thumb ? "" : " broken") + '">' +
      (ad.thumb ? '<img src="' + esc(kdAdThumbUrl(ad.thumb)) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="kdGalImgErr(this)">' : "") +
      '<span class="kg-img-fb" aria-hidden="true">' + kdCatSvg(ad.cat) + "</span>" +
      '<span class="kg-ad-badge">AD</span>' +
      (now > 0 ? '<span class="kg-price">' + (pct > 0 ? "<em>" + pct + "%</em>" : "") + fmt(now) + "</span>" : "") +
      "</div>" +
      '<div class="kg-title kg-ad-title">' + esc(ad.title || "") + "</div>" +
      '<div class="kg-foot"><span class="kg-ad-cta">최저가 보기 ›</span></div>' +
      "</a>"
    );
  }

  // 추천(가중 랜덤) · 최신 · 인기 — 추천·최신에서는 유저 글 풀이 시드·운영 글보다 위에 옵니다.
  // 2026-12-23: 인기(hot)는 하트(좋아요) 많은 순 내림차순이 최우선입니다. 동률일 때만
  // 실유저 글을 시드 글보다 앞에, 그다음 최신순으로 가릅니다(예전에는 유저 풀을 통째로 위에 둬서
  // 하트 수 순서가 뒤집혔습니다).
  function galSortedFeed(list) {
    var mode = KDG.sort || "rec";
    if (mode === "rec") return galOrderedFeed(list);
    if (mode === "hot") {
      return list.slice().sort(function (a, b) {
        return (Number(b.likes) || 0) - (Number(a.likes) || 0) ||
          ((galIsSeedPost(a) ? 1 : 0) - (galIsSeedPost(b) ? 1 : 0)) ||
          (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0);
      });
    }
    var cmp = function (a, b) { return (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0); };
    var user = [], seed = [];
    list.forEach(function (p) { (galIsSeedPost(p) ? seed : user).push(p); });
    return user.slice().sort(cmp).concat(seed.slice().sort(cmp));
  }

  /* ── 키덜트존 검색 (2026-12-10 사용자 지시) ─────────────────────────
     상단 검색창 한 줄에서 본문·제품명(태그)·닉네임·카테고리로 피드를 즉시 좁힙니다.
     입력 중에는 그리드만 다시 그려 포커스·커서가 풀리지 않게 합니다. */
  function galMatches(p, q) {
    if (!q) return true;
    var raw = String(q).toLowerCase();
    var nq = raw.replace(/\s+/g, "");
    if (!nq) return true;
    var hay = [p && p.comment, p && p.nick];
    (p && Array.isArray(p.tags) ? p.tags : []).forEach(function (t) { if (t) hay.push(t.title || t.text || ""); });
    (p && Array.isArray(p.pins) ? p.pins : []).forEach(function (t) { if (t) hay.push(t.title || t.text || ""); });
    try { galCats(p).forEach(function (c) { hay.push(GAL_CAT_LABEL[c] || ""); }); } catch (e) {}
    var s = hay.join(" ").toLowerCase();
    return s.indexOf(raw) >= 0 || s.replace(/\s+/g, "").indexOf(nq) >= 0;
  }
  // 이 기기에서 좋아요를 눌러 둔 글 — 상세 하트·‘♡ 좋아요’ 필터가 같은 기준을 씁니다.
  function galLiked(p) {
    if (!p) return false;
    if (p.liked) return true;
    try { return localStorage.getItem("kd_gal_liked_" + p.id) === "1"; } catch (e) { return false; }
  }
  function galFeedList() {
    var q = KDG.q || "";
    // 카테고리는 한 글에 여러 개 붙을 수 있습니다. 고른 카테고리를 하나라도 가진 글을 보여 줍니다.
    var list = (KDG.posts || []).filter(function (p) {
      if (!(KDG.cat === "all" || galCats(p).indexOf(KDG.cat) >= 0)) return false;
      return galMatches(p, q);
    });
    if (KDG.mineOnly) {
      var myNick = kdGalUserNick();
      list = list.filter(function (p) { return p.local || (myNick && p.nick === myNick); });
    }
    if (KDG.likeOnly) list = list.filter(galLiked);
    // 유저 글 우선 + 정렬(추천=가중 랜덤은 화면 안에서 순서 고정).
    // 검색 중에는 결과마다 순서가 튀지 않도록 최신·인기 기준으로 고정합니다.
    if (q) {
      var cmp = (KDG.sort === "hot")
        ? function (a, b) { return (Number(b.likes) || 0) - (Number(a.likes) || 0) || ((galIsSeedPost(a) ? 1 : 0) - (galIsSeedPost(b) ? 1 : 0)) || (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0); }
        : function (a, b) { return (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0); };
      return list.slice().sort(cmp);
    }
    return galSortedFeed(list);
  }
  function galEmptyHtml() {
    if (KDG.loading && !(KDG.posts || []).length) return '<div class="kdgal-empty">자랑 글을 불러오고 있어요</div>';
    if (KDG.err) return '<div class="kdgal-empty">' + esc(KDG.err) + "</div>";
    if (KDG.q) return '<div class="kdgal-empty">‘' + esc(KDG.q) + '’에 맞는 장식장이 없어요.<br>다른 낱말로 찾아보세요.</div>';
    if (KDG.mineOnly) return '<div class="kdgal-empty">아직 내가 올린 장식장이 없어요.<br>‘＋ 자랑하기’로 첫 장식장을 올려 보세요.</div>';
    if (KDG.likeOnly) return '<div class="kdgal-empty">좋아요한 장식장이 아직 없어요.<br>마음에 드는 장식장에 ♡를 놀러 보세요.</div>';
    return '<div class="kdgal-empty">아직 이 카테고리 자랑이 없어요.<br>첫 장식장을 올려 주세요.</div>';
  }
  function galGridHtml(list) {
    if ((KDG.loading && !(KDG.posts || []).length) || KDG.err || !list.length) return galEmptyHtml();
    // 7칸마다 1칸씩 AD를 끼웁니다(홀수·짝수 열이 섞이지 않게 7의 배수 지점).
    var ads = [];
    try {
      var galCat = KDG.cat && KDG.cat !== "all" ? KDG.cat : "";
      var live = (window.__kdFiltered && window.__kdFiltered.length) ? window.__kdFiltered : [];
      var seeds = (typeof ITEMS !== "undefined" && Array.isArray(ITEMS)) ? ITEMS : [];
      var pool = live.length ? live.concat(seeds) : seeds;
      ads = adCardsFor(list, Math.max(1, Math.floor(list.length / 7)), pool, { cat: galCat, sub: "전체", sub3: "전체" }) || [];
    } catch (eAd) { ads = []; }
    var parts = [];
    var adIdx = 0;
    list.forEach(function (p, i) {
      parts.push(cardHtml(p, i));
      if ((i + 1) % 7 === 0 && adIdx < ads.length) {
        var adHtml = galAdHtml(ads[adIdx]);
        if (adHtml) { parts.push(adHtml); adIdx += 1; }
      }
    });
    return parts.join("");
  }
  // 검색어 입력 → 그리드·개수만 다시 그림(입력 포커스 유지)
  function galRefreshGrid() {
    var gridEl = $("kdGalGrid");
    if (!gridEl) return;
    var list = galFeedList();
    gridEl.innerHTML = galGridHtml(list);
    var cnt = $("kdGalCount");
    if (cnt) cnt.textContent = String(list.length);
    else {
      var wrapCnt = $("kdGalCountWrap");
      if (wrapCnt && !KDG.loading) wrapCnt.innerHTML = '<b id="kdGalCount">' + list.length + "</b>개의 장식장";
    }
  }
  function bindGalSearch() {
    var qi = $("kdGalQ");
    if (!qi) return;
    var tm = null;
    qi.addEventListener("input", function () {
      KDG.q = String(qi.value || "").trim();
      var box = qi.parentElement;
      if (box) box.classList.toggle("hasq", !!qi.value);
      if (tm) clearTimeout(tm);
      tm = setTimeout(galRefreshGrid, 110);
    });
    qi.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.keyCode === 13) { e.preventDefault(); qi.blur(); }
    });
  }

  function renderFeed() {
    var body = $("kdGalBody");
    if (!body) return;
    KDG.view = "feed";
    try { document.documentElement.classList.remove("gal-detail"); } catch (e) {}
    try { document.documentElement.classList.remove("gal-write"); } catch (eW) {}
    try { document.documentElement.setAttribute("data-gal-view", "feed"); } catch (eV) {}
    resetCta();
    setHeader("키덜트존", false, false);
    var chips = [["all", "전체"]].concat(GAL_CATS);
    var chipHtml = chips.map(function (c) {
      return '<button type="button" data-gcat="' + c[0] + '"' + (KDG.cat === c[0] ? ' class="on"' : "") + ">" + c[1] + "</button>";
    }).join("");
    var list = galFeedList();
    var grid = galGridHtml(list);
    // 데이터가 오기 전에 '0개의 장식장'을 먼저 보여 주면 빈 커뮤니티처럼 보입니다(QA 2026-12-12).
    // 첫 로딩 중에는 개수 자리에 '불러오는 중…'을 적고, 도착하면 그때 숫자로 바꿉니다.
    var galLoadingFirst = KDG.loading && !(KDG.posts || []).length;
    var sorts = [["rec", "추천"], ["new", "최신"], ["hot", "인기"]];
    var segHtml = sorts.map(function (s) {
      return '<button type="button" data-gsort="' + s[0] + '"' + ((KDG.sort || "rec") === s[0] ? ' class="on"' : "") + ' role="tab">' + s[1] + "</button>";
    }).join("");
    // 2026-12-12 사용자 지시: 정렬 줄의 작은 [남성|여성] 글자 토글은 뺝니다.
    // 남·여 전환은 상단 헤더의 [🎮 | 🎀] 토글 하나로 통일했고, 키덜트존 화면에서도
    // 같은 토글을 그대로 쓰도록 헤더로 옭겼습니다(openGallery/closeGallery에서 이동).
    body.innerHTML =
      '<div class="kdgal-srch">' +
      '<button class="kdgal-myav" type="button" id="kdGalMyAv" aria-label="프로필 사진 바꾸기">' + profHtml(36) + "</button>" +
      '<div class="kdgal-q' + (KDG.q ? " hasq" : "") + '">' + KG_SEARCH_SVG +
      '<input id="kdGalQ" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" spellcheck="false" aria-label="키덜트존 검색" placeholder="장식장 · 제품 · 닉네임 검색" value="' + esc(KDG.q) + '">' +
      '<button class="qx" type="button" id="kdGalQx" aria-label="검색어 지우기">✕</button>' +
      "</div></div>" +
      '<div class="kdgal-chips" id="kdGalChips">' + chipHtml + "</div>" +
      '<div class="kdgal-sort">' +
      '<span class="s-n" id="kdGalCountWrap">' + (galLoadingFirst ? "불러오는 중…" : '<b id="kdGalCount">' + list.length + "</b>개의 장식장") + "</span>" +
      '<div class="s-seg" role="tablist" aria-label="정렬">' + segHtml + "</div>" +
      '<button class="s-rf" type="button" id="kdGalRefresh" aria-label="새로고침">' + KG_REFRESH_SVG + "</button>" +
      "</div>" +
      '<div class="kdgal-grid" id="kdGalGrid">' + grid + "</div>";
    body.scrollTop = 0;
    var wrap = $("kdGal");
    if (wrap) wrap.scrollTop = 0;
    bindGalSearch();
    var mineBtn = $("kdGalMine"), likeBtn = $("kdGalLikeOnly");
    if (mineBtn) mineBtn.classList.toggle("on", !!KDG.mineOnly);
    if (likeBtn) likeBtn.classList.toggle("on", !!KDG.likeOnly);
  }

  function setHeader(title, back, write) {
    var t = $("kdGalHeadTitle");
    if (t) {
      t.textContent = title;
      // 브랜드 마침표는 '키덜트존' 워드마크에만 붙입니다(자랑하기·상세 설명 제목에는 없음).
      if (title === "키덜트존") {
        var d = document.createElement("span");
        d.className = "kdgal-hdot";
        d.setAttribute("aria-hidden", "true");
        d.textContent = ".";
        t.appendChild(d);
      }
    }
    var b = $("kdGalBack");
    if (b) b.hidden = !back;
    var w = $("kdGalWriteBtn");
    if (w) w.hidden = !write;
    // '내 글 · ♡ 좋아요' 미니 필터는 피드(제목 줄)에서만 보입니다.
    var tools = $("kdGalHeadTools");
    if (tools) tools.hidden = !!back;
  }

  /* ────────────────────────── 상세 ────────────────────────── */
  // 연결 상품의 지금 가격 — 목록에 이미 받아 둔 상품이 있으면 그 가격, 없으면 글에 붙은 가격.
  function galTagPrice(t) {
    var it = null;
    try { it = findItem(t.id); } catch (e) {}
    var live = Number(it && it.now) || 0;
    return { price: live > 0 ? live : (Number(t.price) || 0), item: it || null };
  }
  // 판매처 — 확인된 몰 목록만 씁니다. 모르면 빈칸으로 두고, 실시간 상품은 /api/detail 응답을 세션 동안 기억합니다.
  var GAL_MALL_CACHE = {};
  function galMallName(malls) {
    var best = null;
    (Array.isArray(malls) ? malls : []).forEach(function (m) {
      if (!m || !m.name) return;
      var p = Number(m.price) || 0;
      if (!best || (p > 0 && (!best.p || p < best.p))) best = { n: String(m.name), p: p };
    });
    return best ? best.n : "";
  }
  function galFillMall(host) {
    var id = String((host && host.getAttribute("data-mall")) || "");
    if (!host || !id) return;
    if (GAL_MALL_CACHE[id] !== undefined) { if (GAL_MALL_CACHE[id]) host.textContent = GAL_MALL_CACHE[id]; return; }
    var local = "";
    try { local = galMallName((findItem(id) || {}).malls); } catch (e) {}
    if (local) { GAL_MALL_CACHE[id] = local; host.textContent = local; return; }
    var m = /^live-(\d+)$/.exec(id);
    if (!m || !/^https?:$/.test(location.protocol)) { GAL_MALL_CACHE[id] = ""; return; }
    GAL_MALL_CACHE[id] = "";   // 같은 상품을 여러 번 부르지 않게 먼저 잠급니다.
    fetch("/api/detail?sku=" + encodeURIComponent(m[1]), { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var nm = d && d.ok ? galMallName(d.malls) : "";
        GAL_MALL_CACHE[id] = nm;
        if (!nm) return;
        var cur = document.querySelector('.kgd-tag .t-price .mall[data-mall="' + id + '"]');
        if (cur && !cur.textContent) cur.textContent = nm;
      })
      .catch(function () {});
  }
  function resetCta() {
    var bar = $("kdGalCta");
    if (bar) { bar.hidden = true; bar.setAttribute("aria-hidden", "true"); bar.innerHTML = ""; }
    KDG.ctaItem = null;
    document.documentElement.classList.remove("gal-cta");
  }
  function likeInner(p) {
    var on = !!(p && p.liked);
    var heart = '<svg viewBox="0 0 24 24" ' + (on ? 'fill="currentColor"' : 'fill="none"') + ' stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.1c-1.2-.8-7.4-4.8-9.1-9.2C1.5 7.1 3.7 4 7 4c2 0 3.7 1.1 5 2.9C13.3 5.1 15 4 17 4c3.3 0 5.5 3.1 4.1 6.9-1.7 4.4-7.9 8.4-9.1 9.2z"/></svg>';
    return '<span class="hrt">' + heart + '</span><span class="num">' + (Number(p && p.likes) || 0) + "</span>";
  }
  var GAL_SHARE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.4V4.2"/><path d="M8.2 7.6 12 3.9l3.8 3.7"/><path d="M5.2 13.2v5.2a1.6 1.6 0 0 0 1.6 1.6h10.4a1.6 1.6 0 0 0 1.6-1.6v-5.2"/></svg>';
  // 인스타그램 배지 아이콘 — 선만 쓰는 우리 UI 톤에 맞춰 얇게.
  function instaGlyph() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.6" y="3.6" width="16.8" height="16.8" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.9" r="1" fill="currentColor" stroke="none"/></svg>';
  }

  /* ────────────────────────── 댓글 (2026-12-31 베타) ──────────────────────────
     · 조회  GET  /api/gallery?comments=<post_id>
     · 작성  POST /api/gallery?comment=<post_id>  { nick, body, token }
     · 삭제  POST /api/gallery?comment_del=<id>   { token }
     · 신고  POST /api/gallery?report_comment=<id> { reason }
     표가 아직 없으면 조회는 fallback 목록, 쓰기는 '준비 중' 안내로 기존 화면을 해치지 않습니다. */
  function kgdCmtTokGet(id) {
    try { return String(localStorage.getItem("kd_cmt_tok_" + String(id || "")) || ""); } catch (e) { return ""; }
  }
  function kgdCmtTokSet(id, tok) {
    if (!id || !tok) return;
    try { localStorage.setItem("kd_cmt_tok_" + String(id), String(tok)); } catch (e) {}
  }
  function kgdCmtEscape(s) { return esc(String(s == null ? "" : s)); }
  function kgdCmtItemHtml(c) {
    var own = !!kgdCmtTokGet(c.id);
    return '<li class="kgd-cmt-item" data-cid="' + esc(c.id) + '">' +
      '<div class="kgd-cmt-meta"><b>' + kgdCmtEscape(c.nick || "익명") + '</b><span>' + esc(timeAgo(c.created_at)) + '</span></div>' +
      '<p class="kgd-cmt-body">' + kgdCmtEscape(c.body) + '</p>' +
      '<div class="kgd-cmt-acts">' +
        (own ? '<button type="button" class="del" data-cmt-del="' + esc(c.id) + '">삭제</button>' : '') +
        '<button type="button" data-cmt-report="' + esc(c.id) + '">신고</button>' +
      '</div></li>';
  }
  function kgdCmtPaint(box, p, comments, canWrite, note) {
    var list = Array.isArray(comments) ? comments : [];
    var h = '<div class="kgd-cmt-h"><span>댓글</span><i>' + list.length + '</i></div>';
    if (list.length) h += '<ul class="kgd-cmt-list">' + list.map(kgdCmtItemHtml).join('') + '</ul>';
    else h += '<p class="kgd-cmt-empty">' + (canWrite ? '아직 댓글이 없어요. 첫 댓글을 남겨 보세요.' : '아직 댓글이 없어요.') + '</p>';
    if (canWrite) {
      var defNick = '';
      try { defNick = kdGalUserNick() || ''; } catch (eN) {}
      h += '<form class="kgd-cmt-form" id="kdCmtForm" autocomplete="off">' +
        '<div class="kgd-cmt-row">' +
          '<input class="nick" id="kdCmtNick" type="text" maxlength="12" placeholder="닉네임" aria-label="댓글 닉네임" value="' + esc(defNick) + '">' +
          '<input class="body" id="kdCmtBody" type="text" maxlength="300" placeholder="댓글을 남겨 보세요" aria-label="댓글 내용" enterkeyhint="send">' +
          '<button type="submit" id="kdCmtSend">등록</button>' +
        '</div>' +
        '<p class="kgd-cmt-note">광고 링크·욕설·도배는 등록되지 않아요.</p>' +
        '<p class="kgd-cmt-msg" id="kdCmtMsg" role="status"></p>' +
      '</form>';
    } else if (note) {
      h += '<p class="kgd-cmt-note">' + kgdCmtEscape(note) + '</p>';
    }
    box.innerHTML = h;
    box.onclick = function (ev) {
      var del = ev.target.closest && ev.target.closest('[data-cmt-del]');
      if (del) {
        ev.preventDefault();
        var id = del.getAttribute('data-cmt-del');
        var tok = kgdCmtTokGet(id);
        if (!tok) { toast('이 기기에서 쓴 댓글만 삭제할 수 있어요'); return; }
        if (!window.confirm('이 댓글을 삭제할까요?')) return;
        del.disabled = true;
        fetch('/api/gallery?comment_del=' + encodeURIComponent(id), {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ token: tok })
        }).then(function (r) { return r.json().catch(function () { return null; }); }).then(function (d) {
          if (!d || !d.ok) throw new Error((d && d.error) || '삭제하지 못했어요');
          try { localStorage.removeItem('kd_cmt_tok_' + id); } catch (eR) {}
          toast('댓글을 삭제했어요');
          kdGalCommentsOpen(p);
        }).catch(function (err) { del.disabled = false; toast((err && err.message) || '삭제하지 못했어요'); });
        return;
      }
      var rep = ev.target.closest && ev.target.closest('[data-cmt-report]');
      if (rep) {
        ev.preventDefault();
        var rid = rep.getAttribute('data-cmt-report');
        rep.disabled = true;
        fetch('/api/gallery?report_comment=' + encodeURIComponent(rid), {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ reason: '부적절한 댓글' })
        }).then(function (r) { return r.json().catch(function () { return null; }); }).then(function (d) {
          if (d && d.accepted) toast('신고가 접수됐어요');
          else toast('신고 기능은 저장소 준비 뒤 열려요');
          rep.disabled = false;
        }).catch(function () { rep.disabled = false; toast('신고를 접수하지 못했어요'); });
      }
    };
    var form = box.querySelector('#kdCmtForm');
    if (form) form.onsubmit = function (ev) {
      ev.preventDefault();
      var nickEl = box.querySelector('#kdCmtNick'), bodyEl = box.querySelector('#kdCmtBody'), btn = box.querySelector('#kdCmtSend'), msg = box.querySelector('#kdCmtMsg');
      var nick = String((nickEl && nickEl.value) || '').trim().slice(0, 12) || '익명';
      var body = String((bodyEl && bodyEl.value) || '').replace(/\s+/g, ' ').trim().slice(0, 300);
      if (msg) msg.textContent = '';
      if (body.length < 2) { if (msg) msg.textContent = '댓글을 조금 더 적어 주세요.'; if (bodyEl) bodyEl.focus(); return; }
      if (btn) btn.disabled = true;
      var tok = kdNewToken();
      fetch('/api/gallery?comment=' + encodeURIComponent(String(p.id)), {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ nick: nick, body: body, token: tok })
      }).then(function (r) { return r.json().catch(function () { return null; }); }).then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.error) || '댓글을 등록하지 못했어요');
        if (d.comment && d.comment.id) kgdCmtTokSet(d.comment.id, tok);
        if (bodyEl) bodyEl.value = '';
        kdGalCommentsOpen(p);
      }).catch(function (err) {
        if (btn) btn.disabled = false;
        if (msg) msg.textContent = (err && err.message) ? String(err.message).slice(0, 80) : '댓글을 등록하지 못했어요';
      });
    };
  }
  function kdGalCommentsOpen(p) {
    var box = $('kdGalCmt');
    if (!box || !p || !p.id) return;
    box.setAttribute('data-post', String(p.id));
    box.innerHTML = '<div class="kgd-cmt-h"><span>댓글</span><i>…</i></div><p class="kgd-cmt-empty">댓글을 불러오는 중…</p>';
    if (!/^https?:$/.test(location.protocol)) return;
    fetch('/api/gallery?comments=' + encodeURIComponent(String(p.id)), { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!KDG.cur || String(KDG.cur.id) !== String(p.id) || !$('kdGalCmt')) return;
        if (!d || d.fallback || !Array.isArray(d.comments)) { kgdCmtPaint(box, p, [], false, '댓글 저장소를 준비 중이에요. 베타 승인 뒤 열립니다.'); return; }
        kgdCmtPaint(box, p, d.comments || [], true, '');
      })
      .catch(function () {
        if (KDG.cur && String(KDG.cur.id) === String(p.id)) kgdCmtPaint(box, p, [], false, '댓글을 불러오지 못했어요.');
      });
  }

  function openDetailView(p) {
    if (!p) return;
    KDG.cur = p;
    KDG.view = "detail";
    try { if (!p.liked && galLiked(p)) p.liked = true; } catch (eL) {}
    setHeader("키덜트존", true, false);
    // 상세(B안) — 하단 탭을 숨기고 상세 전용 CTA 바를 씁니다.
    try { document.documentElement.classList.add("gal-detail"); } catch (e) {}
    try { document.documentElement.setAttribute("data-gal-view", "detail"); } catch (eV) {}
    try { document.documentElement.classList.remove("gal-write"); } catch (eW) {}
    var body = $("kdGalBody");
    // 핀이 있으면 핀 순서대로, 예전 글(핀 없음)은 저장된 태그 그대로 보여 줍니다.
    var tagList = galTagListOf(p);
    var catTexts = galCatTexts(p);
    body.innerHTML =
      // 사진 → 본문 → '사진 속 제품' 스트립 → 카테고리·하트·공유 → 다른 장식장
      // (2026-12-10 사용자 지정 순서. 작성자 줄은 사진 위 그대로 둡니다.)
      '<div class="kgd-head"><span class="kgd-avatar kd-av" data-avpid="' + esc(p.id) + '">' + galAvInner(p) + "</span>" +
      '<span class="kgd-nick">' + esc(p.nick) + "</span>" +
      (p.insta ? '<a class="kgd-insta" href="' + esc(p.insta) + '" target="_blank" rel="noopener noreferrer" aria-label="인스타그램 @' + esc(instaHandle(p.insta)) + ' 열기">' + instaGlyph() + '@' + esc(instaHandle(p.insta)) + "<i>↗</i></a>" : "") +
      '<span class="kgd-time">' + esc(timeAgo(p.created_at)) + "</span></div>" +
      '<div class="kgd-img"><img src="' + esc(galPhotoUrl(p.photo)) + '" alt="" decoding="async" referrerpolicy="no-referrer" onerror="kdGalImgErr(this)">' +
      '<span class="kgd-img-fb" aria-hidden="true">' + kdCatSvg((galCats(p) || [])[0]) + "</span></div>" +
      '<p class="kgd-comment">' + esc(p.comment) + "</p>" +
      (p.credit ? '<p class="kgd-credit">사진: ' + esc(p.credit) + "</p>" : "") +
      // 본문 아래 한 줄: 카테고리 칩(좌) + ♡ N · 공유(우). 흰 박스 두 개는 없앴습니다(2026-12-09 B안).
      '<div class="kgd-meta">' +
      (catTexts.length ? '<div class="kgd-cats">' + catTexts.map(function (c) { return "<span>" + esc(c) + "</span>"; }).join("") + "</div>" : "<span></span>") +
      '<div class="kgd-acts-inline">' +
      '<button type="button" id="kdGalLike"' + (p.liked ? ' class="liked"' : "") + ' aria-label="좋아요">' + likeInner(p) + "</button>" +
      '<button type="button" id="kdGalShare" aria-label="공유">' + GAL_SHARE_ICON + "<span>공유</span></button>" +
      "</div></div>" +
      // 2026-12-23: 공유·하트(좋아요) 바로 밑 — 같은 라인·캐릭터·카테고리의 실제 상품 3~6개(로드되면 표시).
      '<div class="kgd-sim" id="kdGalSim" hidden></div>' +
      // 2026-12-12: 본인 글만 삭제할 수 있습니다(확인은 그 자리에서 한 번).
      (kdOwnPost(p) ? '<div class="kgd-ownbar" id="kdGalOwn"><button type="button" class="kd-own-del" id="kdGalDel">글 삭제</button></div>' : "") +
      kdConsumableAdHtml("gal", "gal_consumable") +
      '<section class="kgd-cmt" id="kdGalCmt" data-post="' + esc(p.id) + '"></section>' +
      galMoreHtml(p);
    var wrap = $("kdGal");
    if (wrap) wrap.scrollTop = 0;
    // 2026-12-12: 예전에 올라온 글(다른 유저 글 포함)이 제품 1개만 달고 있으면,
    // 그 자리에서 같은 라인의 실물 상품을 찾아 '사진 속 물건과 비슷한 제품'을 2개로 채웁니다.
    kdGalFillStrip(p, tagList);
    kdGalLoadSim(p, tagList);
    galLoadAvatar(p);
    try { kdGalCommentsOpen(p); } catch (eCmtOpen) {}
  }

  /* ── 상세 작성자 프사 ─────────────────────────────────────────
     내 글(같은 닉네임)은 이 기기의 프사를 바로 쓰고, 남의 글은 그 글이 올라올 때
     저장한 gallery_avatar 행을 상세를 열 때 한 번만 불러옵니다(피드 용량을 늘리지 않기 위해). */
  function galAvSrc(p) {
    if (!p) return "";
    try { if (p.nick && p.nick === kdGalUserNick()) { var mine = profGet(); if (mine) return mine; } } catch (e) {}
    return KDG.avCache[p.id] || "";
  }
  function galAvInner(p) {
    var src = galAvSrc(p);
    return src ? '<img src="' + esc(src) + '" alt="">' : KD_SIL_SVG;
  }
  function galLoadAvatar(p) {
    if (!p || !p.id || galAvSrc(p) || KDG.avDone[p.id]) return;
    KDG.avDone[p.id] = 1;
    fetch(SB_EV + "?event_type=eq.gallery_avatar&session_id=eq." + encodeURIComponent(p.id) + "&select=meta&limit=1", { headers: SB_H })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        var av = rows && rows[0] && rows[0].meta && rows[0].meta.av;
        if (!av || !/^data:image\//.test(String(av))) return;
        KDG.avCache[p.id] = String(av);
        var host = document.querySelector('.kgd-avatar[data-avpid="' + p.id + '"]');
        if (host) host.innerHTML = '<img src="' + esc(String(av)) + '" alt="">';
      })
      .catch(function () {});
  }

  // 상세 하단 '다른 장식장' — 같은 카테고리 글을 먼저 보여 줘, 사진이 끝난 뒤 빈 화면으로 끝나지 않게 합니다.
  function galMoreHtml(p) {
    var all = (KDG.posts || []).filter(function (x) { return x && x.id !== p.id; });
    if (!all.length) return "";
    var cats = galCats(p);
    var pick = all.filter(function (x) {
      var c = galCats(x);
      return cats.some(function (k) { return c.indexOf(k) >= 0; });
    });
    if (pick.length < 4) {
      all.forEach(function (x) { if (pick.length < 4 && pick.indexOf(x) < 0) pick.push(x); });
    }
    pick = pick.slice(0, 4);
    if (!pick.length) return "";
    return '<div class="kgd-more"><div class="kgd-more-h"><b>다른 장식장</b><span>' +
      esc(cats.length ? (GAL_CAT_LABEL[cats[0]] || "") : "") + "</span></div>" +
      '<div class="kdgal-grid kgd-more-grid">' +
      pick.map(function (x, i) { return cardHtml(x, i); }).join("") + "</div></div>";
  }

  // 사진 바로 아래 '사진 속 제품 N · 최저가 바로 보기' 가로 미니 카드 스트립 (시안 B)
  function galStripHtml(tagList) {
    var list = Array.isArray(tagList) ? tagList : [];
    if (!list.length) return "";
    var cards = list.map(function (t, i) {
      if (!t) return "";
      if (t.text) {
        return '<button class="kgd-sp" type="button" data-ktx="' + esc(t.text) + '">' +
          '<span class="sp-kw" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6.6"/><path d="M20.4 20.4l-4.3-4.3"/></svg></span>' +
          '<span class="sp-t"><span class="sp-n">' + esc(t.text) + '</span>' +
          '<span class="sp-p off"><em>직접 입력</em>키워드 검색</span></span></button>';
      }
      var pr = { price: 0, item: null };
      try { pr = galTagPrice(t); } catch (e) { pr = { price: Number(t.price) || 0, item: null }; }
      return '<button class="kgd-sp" type="button" data-spid="' + i + '">' +
        (t.thumb ? '<img src="' + esc(galPhotoUrl(t.thumb)) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-cat="' + esc(t.cat || "") + '" onerror="kdStripImgErr(this)">' : '<span class="sp-kw" aria-hidden="true">' + kdCatSvg(t.cat) + "</span>") +
        '<span class="sp-t"><span class="sp-n">' + esc(tagName(t.title)) + "</span>" +
        '<span class="sp-p">' + (pr.price > 0 ? "<em>최저</em>" + fmt(pr.price) : "<em>가격</em>확인 중") + "</span></span></button>";
    }).join("");
    // 2026-12-23: 이 스트립은 글에 붙은 '사진 속 제품' 그 자체이고, 공유·하트 밑의 새 섹션이 '사진 속 물건과 비슷한 제품'입니다.
    return '<div class="kgd-strip"><div class="kgd-strip-h"><b>사진 속 제품 <i>' + list.length + "</i></b>" +
      '<button class="h-go" type="button" data-spall="' + list.length + '">최저가 바로 보기 ›</button></div>' +
      '<div class="kgd-strip-row">' + cards + "</div></div>";
  }

  /* ── 2026-12-12: 1개만 달린 글도 2개로 ─────────────────────────────────
     예전 글·다른 유저 글·검색이 실패한 글처럼 연결 제품이 1개뿐이면, 상세를 열 때
     같은 라인의 실물 상품을 서버에서 찾아 스트립과 최저가 바를 2개로 맞춥니다.
     글 데이터는 이 기기 메모리에서만 늘리고(서버 저장은 저장 단계에서 별도), 찾은 결과는
     같은 글·같은 제품이면 다시 부르지 않도록 기억합니다. */
  var KD_REL_CACHE = {};
  function kdGalFillStrip(p, tagList) {
    if (!p || !p.id || !Array.isArray(tagList) || tagList.length !== 1) return;
    var only = tagList[0];
    if (!only || !only.title || only.text) return;
    var key = (only.id || normKey(only.title)) + "|" + p.id;
    if (KD_REL_CACHE[key] === 0) return;
    if (KD_REL_CACHE[key]) { kdGalApplyStrip(p, KD_REL_CACHE[key]); return; }
    var taken = {};
    if (only.id) taken[only.id] = 1;
    taken[normKey(only.title)] = 1;
    var cat = only.cat || "";
    if (!cat) { try { cat = (galCats(p) || [])[0] || ""; } catch (e) {} }
    var seedTitle = only.title;
    if (String(only.id || "").indexOf("url-") === 0 || seedTitle === "직접 연결 상품") seedTitle = "";   // 링크 카드는 이름이 없어 카테고리로 찾습니다.
    KD_REL_CACHE[key] = 0;   // 같은 글을 여러 번 부르지 않게 먼저 잠급니다.
    kdRelatedFill({ title: seedTitle, cat: cat }, 1, taken).then(function (items) {
      var it = items && items[0];
      if (!it || !it.id) return;   // 못 찾으면 이번 실행에선 그대로 둡니다(1개짜리 글은 저장 단계에서 보강).
      var tag = { id: it.id, title: it.title, price: Number(it.now) || 0, thumb: it.thumbUrl, cat: it.cat || "", auto: 1 };
      KD_REL_CACHE[key] = tag;
      kdGalApplyStrip(p, tag);
    }).catch(function () { KD_REL_CACHE[key] = 0; });
  }
  function kdGalApplyStrip(p, tag) {
    try {
      if (!p || !tag || !tag.id) return;
      if (!Array.isArray(p.tags)) p.tags = [];
      if (p.tags.some(function (t) { return t && (String(t.id || "") === String(tag.id) || (t.title && normKey(t.title) === normKey(tag.title))); })) return;
      p.tags.push(tag);
      // 2026-12-24: 상세의 '사진 속 제품' 박스는 숨기고, 태그 데이터만 채웁니다.
      // 새 태그가 붙으면 '사진 속 물건과 비슷한 제품'의 씨앗도 다시 계산합니다.
      if (!KDG.cur || KDG.cur.id !== p.id || KDG.view !== "detail") return;
      kdGalLoadSim(p, galTagListOf(p));
    } catch (e) {}
  }

  /* ── 2026-12-24: 공유·하트 바로 밑 '사진 속 물건과 비슷한 제품' (v2) ─────────
     · 씨앗: 글에 붙은 '사진 속 제품' 태그(제목)에서 뽑은 키워드. (태그 데이터는 그대로 두고
       상세 화면에서는 '사진 속 제품' 박스·하단 최저가 바를 숨깁니다.)
     · 세분화 매칭: IP/캐릭터/브랜드/시리즈 같은 '핵심 단어'가 후보 제목에 실제로 들어 있고,
       품목 유형(키링·인형·피규어…)과 카테고리가 맞는 상품만 남깁니다. 대분류 한 단어만
       겹치는 상품·다른 카테고리는 과감히 제외합니다.
     · 중복 제거: 같은 id · 같은 이미지 URL(프로토콜/쿼리/해시 제거) · 비슷한 제목(핵심 토큰
       Jaccard ≥ 0.6, 브랜드만 다른 경우 포함)은 같은 상품으로 보고 최저가 1건만 남깁니다.
     · 노출 제목: '에이치플러스몰 하프클럽/' 같은 앞머리 몰 접두사·[...] 꼬리표·키워드 도배 꼬리를 정리.
     · 최대 6개. 진짜 비슷한 상품이 없으면 억지로 채우지 않고 0개면 섹션을 숨깁니다. */
var KD_SIM_CACHE = {}, KD_SIM_RAW = {};
var KD_SIM_MALL_ARR = ["에이치플러스몰","하프클럽","지마켓","g마켓","옥션","11번가","ssg","ssg닷컴","롯데온","롯데on","롯데아이몰","롯데마트","롯데하이마트","네이버","스마트스토어","쿠팡","위메프","티몬","인터파크","이마트","신세계","신세계몰","cj온스타일","gs샵","gs홈쇼핑","현대h몰","현대홈쇼핑","hmall","홈앤쇼핑","공영쇼핑","농협쇼핑","하나로마트","올리브영","무신사","다이소","gmarket","auction","11st","emart","lotteon","coupang","ssgcom"];
var KD_SIM_NOISE_ARR = ["오늘출발","당일출발","당일배송","오늘","출발","출고","빠른출고","빠른도착","도착","해외","중고","신품","신상","신상품","신제품","신작","최신","최신상","인기","정품","정식","정식판","정규","정규품","새제품","새상품","미개봉","개봉","한정","한정판","재판","리뉴얼","입고","입고완료","출시","예약","예약판매","판매","판매중","할인","특가","세일","행사","기획","증정","사은","사은품","포함","구성","박스","패키지","포장","배송","무료","무료배송","택배","국내","국내배송","국내정품","선물","선물용","선물하기","생일","생일선물","어린이날","가정의달","오월","조카","조카선물","크리스마스","크리스마스선물","남자아이","여자아이","남아","여아","아이","어린이","유아","초등생","초등학생","유치원","어린이선물","남자","여자","여성","남성","커플","귀여운","귀여워","특이한","예쁜","좋은","작은","큰","멋진","핫한","인싸","감성","고퀄","퀄리티","최고","베스트","추천","강추","택1","택일","택","선택","옵션","단품","단품선택","랜덤","컬러","색상","색깔","사이즈","크기","종류","타입","버전","ver","모델","형","빠른배송","사은품증정","인기상품","베스트셀러","가성비","초특가","역대급","완전","진짜","매우","아주","정말","위한","있는","없는","같은","다른","위해","때문","그리고","또는","수집용","수집가","미소","카와이","어린이장난감","남자아이선물","여자아이선물","선물용품","플래너","앨범","애착","사무용품","문구용품","용품","역할놀이","역할놀","놀이","한국판","초미니","수집","소장","선물세트","단체","대량"];
var KD_SIM_BROAD_ARR = ["피규어","figure","인형","봉제","봉제인형","봉제완구","봉제키링","플러시","플러시인형","가챠","캡슐","캡슐토이","토이","토이즈","장난감","완구","굿즈","미니","대형","중형","소형","랜덤박스","세트","풀세트","컬렉션","장식","소품","캐릭터","만화","만화책","전권","책","도서","피스","블록","블럭","조립","모형","프라모델","프라","카드","케이스","시리즈","키트","재배키트","키링","키체인","키홀더","키링홀더","가방고리","가방걸이","열쇠고리","마스코트","누이구루미","포스터","액자","그림","스티커","패드","매트","키보드","마우스","스탠드","조명","램프","수납","트레이","데스크","쿠션","베개","침구","의류","티셔츠","잡화","파우치","가방","고리","촉감","입체","프린트","문구","노트","필통","펜","열쇠","게임","피그","미니피규어","피규어세트","키체인","펜던트","장식장","인테리어","재배","가방참","백참","가방참","참","키링참"];
var KD_SIM_BRAND_ARR = ["레고","lego","반다이","bandai","타카라토미","takaratomy","takara","tomy","토미","굿스마일","goodsmile","세가","sega","후류","furyu","타이토","taito","반프레스토","banpresto","메가하우스","megahouse","아카데미과학","아카데미","대원미디어","대원","반다이남코","디즈니","disney","산리오","sanrio","hello","good","smile","넨도로이드","포켓몬","포켓몬스터","pokemon","tbz","농담곰","푸마","나이키","아디다스"];
var KD_SIM_COMPAT = {
  doll: ["goods","figure","gacha"],
  goods: ["doll","figure","gacha"],
  figure: ["plamo","gacha","doll"],
  gacha: ["figure","doll","goods"],
  plamo: ["figure"],
  chiikawa: ["sanrio","doll","goods"],
  sanrio: ["chiikawa","doll","goods"],
  lego: [],
  card: ["goods"],
  decor: ["goods"],
  game: ["figure"],
  book: ["figure"],
  pc: [], tablet: [], tv: []
};
var KD_SIM_MALL_KEY = {}, KD_SIM_NOISE = {}, KD_SIM_BROAD = {}, KD_SIM_BRAND = {}, KD_SIM_STUFF = [];
var KD_SIM_DUP_TH = 0.6;
var KD_SIM_WEAK = { "프렌즈": 1, "시리즈": 1, "에디션": 1, "스타일": 1, "타입": 1 };
var KD_SIM_UNIT1 = { "권":1, "반":1, "종":1, "개":1, "매":1, "장":1, "호":1, "차":1, "회":1, "번":1, "초":1, "분":1, "형":1, "대":1, "편":1, "화":1, "층":1, "세":1, "탄":1, "기":1, "색":1, "입":1, "팩":1, "벌":1, "켤":1, "짝":1 };
(function () {
  KD_SIM_MALL_ARR.forEach(function (w) { KD_SIM_MALL_KEY[normKey(w)] = 1; });
  KD_SIM_NOISE_ARR.forEach(function (w) { KD_SIM_NOISE[normKey(w)] = 1; });
  KD_SIM_BROAD_ARR.forEach(function (w) { var k = normKey(w); KD_SIM_BROAD[k] = 1; KD_SIM_STUFF.push(k); });
  KD_SIM_NOISE_ARR.forEach(function (w) { var k = normKey(w); if (k.length >= 2) KD_SIM_STUFF.push(k); });
  KD_SIM_BRAND_ARR.forEach(function (w) { KD_SIM_BRAND[normKey(w)] = 1; });
  KD_SIM_STUFF.sort(function (a, b) { return b.length - a.length; });
})();
function kdSimNormTitle(s) {
  var t = String(s == null ? "" : s);
  t = t.replace(/도널드/g, "도날드");
  t = t.replace(/\[[^\]]*\]/g, " ");
  for (var k = 0; k < 5; k++) {
    var before = t;
    t = t.replace(/^\s+/, "");
    var m = /^([^\s\/]{1,14})\s*\/\s*/.exec(t);
    if (m) {
      var mk = normKey(m[1]);
      if (KD_SIM_MALL_KEY[mk] || /몰$/.test(m[1])) t = t.slice(m[0].length);
    }
    var parts = t.split(/\s+/);
    while (parts.length > 1) {
      var w0 = parts[0];
      var k0 = normKey(w0);
      if (KD_SIM_MALL_KEY[k0]) { parts.shift(); continue; }
      break;
    }
    t = parts.join(" ");
    if (t === before) break;
  }
  // '상품명/키워드/키워드…' 꼬리 키워드 도배 — 슬래시가 2개 이상이면 첫 슬래시 앞까지만
  var s1 = t.indexOf("/");
  if (s1 > 0 && t.indexOf("/", s1 + 1) >= 0) t = t.slice(0, s1);
  return t.replace(/\s+/g, " ").trim();
}
function kdSimTokens(clean) {
  var pre = String(clean || "").toLowerCase()
    .replace(/(\d+(?:\.\d+)?(?:cm|mm|kg|ml|비트|피스|인치|종|개|입|팩|매|장|호|p))(?=[가-힣a-z])/g, "$1 ")
    .replace(/(\d+)(?=(?!종|개|입|팩|매|장|호|분|초|비트|피스|인치|형|탄|단계|기|차|회|번|조각)[가-힣])/g, "$1 ");
  var raw = pre.split(/[^0-9a-z가-힣]+/);
  var out = [];
  for (var i = 0; i < raw.length; i++) {
    var w = raw[i];
    if (!w) continue;
    if (w.length >= 2 || /^[가-힣]$/.test(w)) out.push(w);
  }
  return out;
}
function kdSimIsOption(t) { return /^\d+(종|개|입|팩|매|장|호|색|p|구)$/.test(t); }
function kdSimIsModel(t) { return /[0-9]/.test(t) && /[a-z가-힣]/.test(t) && !kdSimIsOption(t) && !/^\d+(cm|mm)$/.test(t); }
function kdSimIsSize(t) { return /^\d+(cm|mm)$/.test(t); }
function kdSimStuffed(t) {
  for (var i = 0; i < KD_SIM_STUFF.length; i++) {
    var w = KD_SIM_STUFF[i];
    if (w.length < t.length && t.indexOf(w) >= 0) return true;
  }
  return false;
}
function kdSimStripWord(tok) {
  // 토큰 안에 붙어 있는 품목/수식어(인형·키링·피규어·선물…)를 떼어 내고 남은 핵심 단어만 돌려줍니다.
  var t = tok;
  for (var i = 0; i < KD_SIM_STUFF.length; i++) {
    var w = KD_SIM_STUFF[i];
    if (t === w) return [];
    if (t.indexOf(w) >= 0) t = t.split(w).join(" ");
  }
  var parts = t.split(" "), out = [];
  for (var j = 0; j < parts.length; j++) {
    var x = parts[j];
    if (!x) continue;
    if (x.length < 3) continue;
    if (KD_SIM_NOISE[x] || KD_SIM_BROAD[x] || kdSimIsOption(x)) continue;
    if (kdSimIsSize(x) || kdSimIsModel(x)) continue;
    if (/^\d+$/.test(x)) continue;
    out.push(x);
  }
  return out;
}
function kdSimDupSet(clean) {
  var toks = kdSimTokens(clean);
  var out = {}, list = [];
  for (var i = 0; i < toks.length; i++) {
    var t = toks[i];
    if (t.length < 2) continue;
    if (KD_SIM_NOISE[t] || KD_SIM_BROAD[t] || kdSimIsSize(t) || kdSimIsOption(t)) continue;
    if (/^\d+$/.test(t)) continue;
    if (kdSimIsModel(t)) continue;
    if (kdSimStuffed(t)) {
      var rem = kdSimStripWord(t);
      for (var r = 0; r < rem.length; r++) {
        if (!out[rem[r]]) { out[rem[r]] = 1; list.push(rem[r]); }
      }
      continue;
    }
    if (/^\d+$/.test(t) && t.length < 3) continue;
    if (!out[t]) { out[t] = 1; list.push(t); }
  }
  return { set: out, list: list };
}
function kdSimTokMatch(a, b) {
  if (a === b) return true;
  if (a.length < 2 || b.length < 2) return false;
  return a.indexOf(b) >= 0 || b.indexOf(a) >= 0;
}
function kdSimJaccard(a, b) {
  var al = a.list || [], bl = b.list || [];
  if (!al.length || !bl.length) return 0;
  var small = al.length <= bl.length ? al : bl, big = al.length <= bl.length ? bl : al;
  var used = {}, inter = 0;
  for (var i = 0; i < small.length; i++) {
    for (var j = 0; j < big.length; j++) {
      if (used[j]) continue;
      if (kdSimTokMatch(small[i], big[j])) { used[j] = 1; inter++; break; }
    }
  }
  var union = al.length + bl.length - inter;
  return union ? inter / union : 0;
}
function kdSimSameProduct(da, db) {
  if (kdSimJaccard(da, db) >= KD_SIM_DUP_TH) return true;
  // 브랜드(레고·디즈니·포켓몬…)만 다른 경우도 같은 상품으로 봅니다.
  function noBrand(d) {
    var list = [], set = {};
    d.list.forEach(function (t) { if (!KD_SIM_BRAND[t]) { set[t] = 1; list.push(t); } });
    return { set: set, list: list };
  }
  var a = noBrand(da), b = noBrand(db);
  if (a.list.length && b.list.length && kdSimJaccard(a, b) >= KD_SIM_DUP_TH) return true;
  return false;
}
function kdSimImgKey(u) {
  var s = String(u || "").trim();
  if (!s) return "";
  s = s.replace(/^\/\//, "https://");
  s = s.replace(/^https?:\/\//i, "");
  s = s.split("#")[0].split("?")[0].toLowerCase();
  return s.replace(/\/+$/, "");
}
function kdSimSeedInfo(s) {
  var clean = kdSimNormTitle(s.title);
  var toks = kdSimTokens(clean);
  var anchors = {}, types = {}, reqShort = [];
  for (var i = 0; i < toks.length; i++) {
    var t = toks[i];
    if (KD_SIM_NOISE[t] || KD_SIM_UNIT1[t]) continue;
    if (/^\d+$/.test(t) && t.length < 3) continue;
    if (KD_SIM_BROAD[t] || (t.length >= 2 && kdSimStuffed(t))) { types[t] = 1; continue; }
    var w = 3;
    if (KD_SIM_BRAND[t] || KD_SIM_WEAK[t]) w = 1.5;
    else if (t.length === 1) { w = 1.5; reqShort.push({ k: normKey(t) }); }
    else if (kdSimIsOption(t) || kdSimIsModel(t) || kdSimIsSize(t)) w = 1;
    if (!anchors[t]) anchors[t] = { k: normKey(t), w: w };
    else if (w > anchors[t].w) anchors[t].w = w;
  }
  var totalW = 0;
  for (var ak in anchors) if (Object.prototype.hasOwnProperty.call(anchors, ak)) totalW += anchors[ak].w;
  return { clean: clean, anchors: anchors, types: Object.keys(types), reqShort: reqShort, totalW: totalW };
}
function kdSimCtx(p, tagList) {
  var seeds = [];
  (tagList || []).forEach(function (t) {
    if (!t) return;
    if (t.text) { var tx = String(t.text).trim(); if (tx) seeds.push({ title: tx, cat: "", text: 1 }); return; }
    if (t.title && t.title !== "직접 연결 상품") seeds.push({ title: String(t.title), cat: t.cat || "", id: t.id || "", thumb: t.thumb || "" });
  });
  var postCats = [];
  try { postCats = galCats(p) || []; } catch (e) {}
  var allowed = {};
  function allow(c) {
    if (!c) return;
    if (allowed[c]) return;
    allowed[c] = 1;
    var ex = KD_SIM_COMPAT[c] || [];
    for (var i = 0; i < ex.length; i++) if (!allowed[ex[i]]) allow(ex[i]);
  }
  postCats.forEach(allow);
  var takenId = {}, takenKey = {}, takenImg = {}, takenDups = [];
  seeds.forEach(function (s) {
    var info = kdSimSeedInfo(s);
    s.info = info;
    s.clean = info.clean;
    if (!s.text) {
      if (s.id) takenId[String(s.id)] = 1;
      takenKey[normKey(info.clean)] = 1;
      if (s.thumb) { var ik = kdSimImgKey(s.thumb); if (ik) takenImg[ik] = 1; }
      takenDups.push(kdSimDupSet(info.clean));
      var c1 = "";
      try { c1 = kdNormCat(s.cat, info.clean); } catch (e1) {}
      try { var c2 = kdGuessCat(info.clean); if (c2) allow(c2); } catch (e2) {}
      allow(c1);
    }
  });
  var seedText = seeds.map(function (s) { return s.clean || String(s.title || ""); }).join(" ");
  return { seeds: seeds, postCats: postCats, allowed: allowed, takenId: takenId, takenKey: takenKey, takenImg: takenImg, takenDups: takenDups, seedText: seedText };
}
function kdSimQueries(ctx) {
  var qs = [];
  function add(q) {
    q = String(q || "").trim();
    if (!q) return;
    var k = normKey(q);
    if (!k) return;
    for (var i = 0; i < qs.length; i++) if (normKey(qs[i]) === k) return;
    qs.push(q);
  }
  ctx.seeds.forEach(function (s) {
    if (qs.length >= 3) return;
    var clean = s.clean || kdSimNormTitle(s.title);
    var toks = kdSimTokens(clean).filter(function (t) {
      return t.length >= 2 && !KD_SIM_NOISE[t] && !kdSimIsSize(t) && !kdSimIsOption(t) && !/^\d+$/.test(t) && (KD_SIM_BROAD[t] || !kdSimStuffed(t));
    });
    if (!toks.length) return;
    add(toks.slice(0, 3).join(" "));
  });
  return qs;
}
function kdSimSearchRaw(q) {
  q = String(q || "").trim();
  if (!q) return Promise.resolve([]);
  return fetch("/api/search?q=" + encodeURIComponent(q.slice(0, 60)), { headers: { Accept: "application/json" } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { return (d && Array.isArray(d.items) ? d.items : []).filter(function (x) { return x && x.id && x.title; }); })
    .catch(function () { return []; });
}
function kdSimEval(it, ctx) {
  var clean = kdSimNormTitle(it.title);
  var norm = normKey(clean);
  if (!norm) return null;
  var id = String(it.id || "");
  if (!id) return null;
  if (ctx.takenId[id]) return null;
  if (ctx.takenKey[norm]) return null;
  var thumb = String(it.thumbUrl || it.thumb || "");
  if (!thumb || !/^(https:\/\/|\/|img\/)/i.test(thumb)) return null;
  var imgk = kdSimImgKey(thumb);
  if (imgk && ctx.takenImg[imgk]) return null;
  var price = Number(it.now != null ? it.now : it.price) || 0;
  if (price < 3000 || price > 50000000) return null;
  try { if (tagNoisy(it.title, ctx.seedText)) return null; } catch (eN) {}
  try { if (typeof isJunkAccessory === "function" && isJunkAccessory(it, { free: true })) return null; } catch (eJ) {}
  var dupself = kdSimDupSet(clean);
  for (var ti = 0; ti < ctx.takenDups.length; ti++) {
    if (kdSimSameProduct(dupself, ctx.takenDups[ti])) return null;
  }
  var candCat = "";
  try { candCat = kdNormCat(it.cat, clean) || ""; } catch (eC) {}
  var postMatch = !!(candCat && ctx.postCats.indexOf(candCat) >= 0);
  var catOk = !candCat || !Object.keys(ctx.allowed).length || !!ctx.allowed[candCat];
  if (!catOk) return null;
  var best = null;
  for (var si = 0; si < ctx.seeds.length; si++) {
    var seed = ctx.seeds[si];
    if (seed.text || !seed.info) continue;
    var info = seed.info;
    if (info.reqShort.length) {
      var hitShort = false;
      for (var r = 0; r < info.reqShort.length; r++) if (norm.indexOf(info.reqShort[r].k) >= 0) hitShort = true;
      if (!hitShort) continue;
    }
    var matched = [], mtypes = [], asum = 0, strong = 0;
    var ctoks = kdSimTokens(clean), ctokSet = {};
    for (var ci = 0; ci < ctoks.length; ci++) ctokSet[ctoks[ci]] = 1;
    for (var a in info.anchors) {
      if (!Object.prototype.hasOwnProperty.call(info.anchors, a)) continue;
      var an = info.anchors[a];
      var hitA = /^\d+$/.test(a) ? !!ctokSet[a] : (norm.indexOf(an.k) >= 0);
      if (hitA) { matched.push(a); asum += an.w; if (an.w >= 3) strong++; }
    }
    for (var j = 0; j < info.types.length; j++) {
      var tk = info.types[j];
      if (tk.length >= 2 && norm.indexOf(normKey(tk)) >= 0) mtypes.push(tk);
    }
    if (strong < 1) continue;   // 핵심 단어(브랜드·수식어가 아닌 IP/캐릭터/시리즈/품번)가 최소 하나는 맞아야
    if (!mtypes.length && !postMatch) continue;
    var ratio = info.totalW > 0 ? asum / info.totalW : 0;
    var sc = ratio * 10 + mtypes.length * 0.6 + (postMatch ? 0.4 : 0);
    if (!best || sc > best.score) best = { matched: matched, mtypes: mtypes, asum: asum, score: sc };
  }
  if (!best) return null;
  var over = /\[해외\]/i.test(String(it.title || "")) || /^overseas/i.test(id);
  return { it: it, id: id, clean: clean, price: price, imgk: imgk, dup: dupself, score: best.score, over: over, matched: best.matched, mtypes: best.mtypes, cat: candCat };
}
function kdSimPick(items, ctx, opts) {
  opts = opts || {};
  var limit = Number(opts.limit) || 6;
  var seen = {}, cands = [];
  (items || []).forEach(function (it) {
    if (!it || !it.title) return;
    var id = String(it.id || "");
    if (!id || seen[id]) return;
    seen[id] = 1;
    try {
      var r = kdSimEval(it, ctx);
      if (r) cands.push(r);
    } catch (e) {}
  });
  cands.sort(function (a, b) {
    if (a.price !== b.price) return a.price - b.price;
    if (b.score !== a.score) return b.score - a.score;
    return a.over === b.over ? 0 : (a.over ? 1 : -1);
  });
  var clusters = [];
  cands.forEach(function (c) {
    var hit = null;
    for (var i = 0; i < clusters.length; i++) {
      var cl = clusters[i];
      if (cl.rep.imgk && c.imgk && cl.rep.imgk === c.imgk) { hit = cl; break; }
      for (var m = 0; m < cl.dups.length; m++) {
        if (kdSimSameProduct(cl.dups[m], c.dup)) { hit = cl; break; }
      }
      if (hit) break;
    }
    if (hit) {
      if (c.score > hit.score) { hit.score = c.score; hit.matched = c.matched; hit.mtypes = c.mtypes; }
      hit.dups.push(c.dup);
      hit.members++;
      // 클러스터 대표는 가장 싼 상품(정렬상 처음) 유지하되, 제목이 더 깔끔한 쪽이 있으면 교체하지 않음.
    } else {
      clusters.push({ rep: c, score: c.score, matched: c.matched, mtypes: c.mtypes, dups: [c.dup], members: 1 });
    }
  });
  clusters.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    if (a.rep.over !== b.rep.over) return a.rep.over ? 1 : -1;
    return a.rep.price - b.rep.price;
  });
  return clusters.slice(0, limit).map(function (cl) { return cl.rep; });
}
  function kdSimHtml(data, p) {
    var list = (data && data.items) || [];
    if (!list.length) return "";
    var fbCat = "";
    try { fbCat = (galCats(p) || [])[0] || ""; } catch (eFb) {}
    var cards = list.map(function (it) {
      var cat = "";
      try { cat = kdNormCat(it.cat, it.title) || kdGuessCat(it.title) || fbCat; } catch (eC) { cat = fbCat; }
      var name = kdSimNormTitle(it.title);
      var price = Number(it.now) || 0;
      return '<button class="kgd-sim-card" type="button" data-simid="' + esc(it.id) + '">' +
        '<span class="kgd-sim-thumb"><img src="' + esc(galPhotoUrl(it.thumbUrl)) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="kdGalImgErr(this)">' +
        '<span class="sim-fb" aria-hidden="true">' + kdCatSvg(cat) + "</span></span>" +
        '<span class="kgd-sim-name">' + esc(name) + "</span>" +
        '<span class="kgd-sim-price">' + (price > 0 ? "<em>최저</em>" + fmt(price) : "<em>가격</em>확인 중") + "</span></button>";
    }).join("");
    return '<div class="kgd-sim-h"><b>사진 속 물건과 비슷한 제품</b></div>' +
      '<div class="kgd-sim-row">' + cards + "</div>";
  }
  function kdGalPaintSim(box, data) {
    if (!box || !data) return;
    var cur = $("kdGalSim");
    if (cur !== box) return;
    if (!data.items || !data.items.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.innerHTML = kdSimHtml(data, KDG.cur);
    box.hidden = false;
  }
  // ── 2026-12-27: '사진 속 물건과 비슷한 제품' 0ms 즉시 렌더 + 1시간 캐시 + 2.5초 타임아웃 ──
  // ① ITEMS + LIVE_ITEMS 로컬 매칭 결과를 기다리지 않고 바로 그립니다.
  // ② localStorage 1시간 TTL 캐시(같은 글을 다시 열면 API 호출 0회).
  // ③ 라이브 API 보강은 2.5초 타임아웃을 걸고 도착한 것만 반영, 카드 구성이 같으면 다시 그리지 않습니다(깜빡임 0).
  var KD_SIM_LS_PREFIX = "kd_sim_v1:";
  var KD_SIM_LS_TTL = 60 * 60 * 1000;
  function kdSimLsGet(sig) {
    try {
      var raw = localStorage.getItem(KD_SIM_LS_PREFIX + sig);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !Array.isArray(o.items) || !o.items.length) return null;
      if (Date.now() - (Number(o.t) || 0) > KD_SIM_LS_TTL) { try { localStorage.removeItem(KD_SIM_LS_PREFIX + sig); } catch (e0) {} return null; }
      return o;
    } catch (e) { return null; }
  }
  function kdSimLsSet(sig, data) {
    try { localStorage.setItem(KD_SIM_LS_PREFIX + sig, JSON.stringify({ t: Date.now(), items: data.items })); } catch (e) {}
  }
  function kdSimToData(picks) {
    return { items: (picks || []).map(function (o) {
      KD_SIM_RAW[String(o.it.id)] = o.it;
      return { id: o.it.id, title: o.clean, now: Number(o.it.now) || o.price || 0, thumbUrl: o.it.thumbUrl || o.it.thumb || "", cat: o.it.cat || "" };
    }) };
  }
  function kdSimSameIds(a, b) {
    var x = (a && a.items) || [], y = (b && b.items) || [];
    if (x.length !== y.length) return false;
    for (var i = 0; i < x.length; i++) if (String(x[i].id) !== String(y[i].id)) return false;
    return true;
  }
  function kdSimSearchTimed(qs, ms) {
    var limit = ms || 2500;
    var out = (qs || []).map(function () { return []; });
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var done = false;
    var timer = setTimeout(function () { done = true; try { if (ctrl) ctrl.abort(); } catch (eA) {} }, limit);
    var jobs = (qs || []).map(function (q, i) {
      q = String(q || "").trim();
      if (!q) return Promise.resolve();
      var opt = { headers: { Accept: "application/json" } };
      if (ctrl) opt.signal = ctrl.signal;
      return fetch("/api/search?q=" + encodeURIComponent(q.slice(0, 60)), opt)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { if (!done && d && Array.isArray(d.items)) out[i] = d.items.filter(function (x) { return x && x.id && x.title; }); })
        .catch(function () {});
    });
    return Promise.all(jobs).then(function () { clearTimeout(timer); return out; });
  }
  function kdGalLoadSim(p, tagList) {
    var box = $("kdGalSim");
    if (!box || !p) return;
    var ctx = kdSimCtx(p, tagList);
    if (!ctx.seeds.length && !ctx.postCats.length) { box.hidden = true; box.innerHTML = ""; return; }
    var sig = String(p.id) + "|" + ctx.seeds.map(function (s) { return s.clean || s.title; }).join("~") + "|" + ctx.postCats.join(",");
    box.setAttribute("data-sig", sig);
    if (KD_SIM_CACHE[sig]) { kdGalPaintSim(box, KD_SIM_CACHE[sig]); return; }
    var ls = kdSimLsGet(sig);
    if (ls) {
      var lsData = { items: ls.items };
      ls.items.forEach(function (x) { if (x && x.id && !KD_SIM_RAW[String(x.id)]) KD_SIM_RAW[String(x.id)] = x; });
      KD_SIM_CACHE[sig] = lsData;
      kdGalPaintSim(box, lsData);
      return;
    }
    var local = [];
    try { local = (typeof ITEMS !== "undefined" ? ITEMS : []).concat(LIVE_ITEMS || []); } catch (eL) { local = []; }
    // ① 로컬 매칭 결과를 0ms 즉시 렌더
    var localPicks = [];
    try { localPicks = kdSimPick(local, ctx, { limit: 6 }); } catch (eP) { localPicks = []; }
    var painted = null;
    if (localPicks.length) {
      painted = kdSimToData(localPicks);
      KD_SIM_CACHE[sig] = painted;
      kdGalPaintSim(box, painted);
    }
    var qs = kdSimQueries(ctx);
    if (!qs.length) { if (!painted) { box.hidden = true; box.innerHTML = ""; } return; }
    // ③ 라이브 API 보강 — 2.5초 타임아웃, 도착한 것만 반영
    kdSimSearchTimed(qs, 2500).then(function (lists) {
      var cur = $("kdGalSim");
      if (!cur || cur !== box) return;
      var pool = [];
      (lists || []).forEach(function (l) { (l || []).forEach(function (x) { pool.push(x); }); });
      local.forEach(function (x) { pool.push(x); });
      var picks = [];
      try { picks = kdSimPick(pool, ctx, { limit: 6 }); } catch (ePick) { picks = []; }
      if (!picks || !picks.length) {
        if (painted) return;   // 이미 로컬 결과를 보여 줬으면 유지(덜컹거림 방지)
        box.hidden = true; box.innerHTML = ""; return;
      }
      var data = kdSimToData(picks);
      KD_SIM_CACHE[sig] = data;
      if (painted && kdSimSameIds(painted, data)) return;   // 같은 카드면 다시 그리지 않음
      kdSimLsSet(sig, data);
      kdGalPaintSim(box, data);
    }).catch(function () { if (!painted) { try { box.hidden = true; } catch (eS) {} } });
  }
  // 비슷한 제품 카드 → 상품 상세 모달(기존 openDetail · 제휴 동선 그대로).
  function kdSimOpen(id) {
    id = String(id || "");
    if (!id) return;
    try { if (window.kdTrack) kdTrack("gal_sim_click", { id: id, post: (KDG.cur && KDG.cur.id) || "" }); } catch (eT) {}
    var raw = KD_SIM_RAW[id];
    if (raw) {
      try {
        if (typeof rememberItem === "function") rememberItem(raw);
        if (typeof findItem === "function" && findItem(id)) { window.openDetail(id); return; }
      } catch (e1) {}
      openProduct({ id: id, title: raw.title, price: Number(raw.now) || 0, thumb: raw.thumbUrl || raw.thumb || "", cat: raw.cat || "" });
      return;
    }
    var it = null;
    try { it = findItem(id); } catch (e2) {}
    if (it) { window.openDetail(id); return; }
    try { toast("상품 정보를 불러오지 못했어요"); } catch (e3) {}
  }

  // 스트립 카드 → 연결된 제품 모달 / 직접 입력 핀은 키워드 검색
  function galStripOpen(tagList, i) {
    var t = Array.isArray(tagList) ? tagList[Number(i)] : null;
    if (!t) return;
    if (t.text) { pinKeywordSearch(t.text); return; }
    openProduct(t);
  }

  // 핀 누르기 — 연결된 상품이면 최저가·중고 시세 모달, 직접 입력 핀이면 키워드 검색.
  function openPin(p, i) {
    var pin = galDisplayPins(p)[i];
    if (!pin) return;
    if (pin.text) { pinKeywordSearch(pin.text); return; }
    openProduct({ id: pin.id, title: pin.title, price: pin.price, thumb: pin.thumb, cat: pin.cat });
  }
  // 텍스트 핀 → 키워드 검색 결과로 이동합니다.
  function pinKeywordSearch(kw) {
    var q = String(kw || "").trim();
    if (!q) return;
    try { closeGallery(); } catch (e) {}
    try { if (window.kdCloseMap) window.kdCloseMap(); } catch (e1) {}
    try { if (window.kdCloseCal) window.kdCloseCal(); } catch (e2) {}
    var el = $("q");
    if (el) el.value = q;
    try {
      if (typeof runLiveSearch === "function") runLiveSearch(q, 1);
      else if (typeof render === "function") render();
    } catch (e3) {}
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e4) {}
    toast("‘" + q + "’ 검색 결과로 이동했어요");
  }

  function likePost() {
    var p = KDG.cur;
    if (!p) return;
    if (p.liked) { toast("이미 좋아요를 눌렀어요"); return; }
    p.liked = true;
    p.likes = (Number(p.likes) || 0) + 1;
    var btn = $("kdGalLike");
    if (btn) { btn.classList.add("liked"); btn.innerHTML = likeInner(p); }
    var hit = KDG.posts.filter(function (x) { return x.id === p.id; })[0];
    if (hit) hit.likes = p.likes;
    try {
      localStorage.setItem("kd_gal_liked_" + p.id, "1");
    } catch (e) {}
    fetch(SB_EV, {
      method: "POST",
      headers: Object.assign({ "Content-Type": "application/json", Prefer: "return=minimal" }, SB_H),
      body: JSON.stringify({ event_type: "gallery_like", session_id: p.id, page_path: "/gallery", meta: { at: new Date().toISOString() } })
    }).catch(function () {});
  }

  function sharePost() {
    var p = KDG.cur;
    if (!p) return;
    var url = location.origin + "/?gal=" + encodeURIComponent(p.id);
    var text = (p.nick || "") + "님의 장식장 · 키덜트드롭";
    if (navigator.share) {
      navigator.share({ title: text, text: p.comment, url: url }).catch(function () {});
      return;
    }
    // 클립보드가 막힌 환경(권한 없음·http 등)에서는 주소를 보여 주고 직접 복사하게 합니다.
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url)
          .then(function () { toast("링크를 복사했어요"); })
          .catch(function () { window.prompt("링크를 복사하세요", url); });
        return;
      }
    } catch (e) {}
    window.prompt("링크를 복사하세요", url);
  }

  /* 제품 태그 → 상품 상세 모달(신품 최저가 + 중고 3사 + 제휴 링크) */
  function openProduct(t) {
    // 글쓸 때 넣은 상품 링크가 있으면 그 판매 페이지로 바로 보냅니다(쿠팡은 제휴 코드 유지).
    if (t && t.url) {
      var goUrl = affiliateUrl(t.url);
      if (goUrl) {
        try { window.kdTrack && window.kdTrack("gal_tag_url", { url: String(goUrl).slice(0, 160) }); } catch (e0) {}
        try { window.open(goUrl, "_blank", "noopener"); } catch (e1) { location.href = goUrl; }
        return;
      }
    }
    if (!t || !t.id) return;
    var go = function (it) {
      try { rememberItem(it); } catch (e) {}
      try { openDetail(it.id); } catch (e) { toast("상품 정보를 열지 못했어요"); }
    };
    try {
      var found = (typeof findItem === "function") ? findItem(t.id) : null;
      if (found) return go(found);
    } catch (e0) {}
    // 목록에 없으면 같은 이름으로 한 번 찾아 실제 판매처·가격을 채운 뒤 엽니다.
    // (검색이 2~3초 걸리는 상품도 있어, 누른 직후 바로 반응이 보이도록 안내만 띄웁니다.)
    try { toast("최저가 확인 중…"); } catch (eT) {}
    fetch("/api/search?q=" + encodeURIComponent(String(t.title || "").slice(0, 40)), { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var hit = null;
        if (d && Array.isArray(d.items)) {
          hit = d.items.filter(function (x) { return x && x.id === t.id; })[0] || null;
          if (!hit) {
            var key = String(t.title || "").replace(/\s+/g, "").slice(0, 18);
            hit = d.items.filter(function (x) { return x && String(x.title || "").replace(/\s+/g, "").indexOf(key) === 0; })[0] || null;
          }
        }
        if (hit) return go(hit);
        go({ id: t.id, title: t.title, now: t.price, thumbUrl: t.thumb, cat: t.cat || "", catLabel: catLabel(t.cat), malls: [], history: [] });
      })
      .catch(function () {
        go({ id: t.id, title: t.title, now: t.price, thumbUrl: t.thumb, cat: t.cat || "", catLabel: catLabel(t.cat), malls: [], history: [] });
      });
  }

  /* ────────────────────────── 글쓰기 ────────────────────────── */
  // 유저가 붙여넣은 상품 링크 — 사이트가 쓰는 제휴 규칙(toAffiliateUrl)을 그대로 거칩니다.
  // 2026-12-12: 예전에는 쿠팡(lptag)만 붙여서, 11번가·SSG·이마트몰·GS샵·예스24·보리보리·이유몰·
  // 하이마트·앱스토리 링크를 넣으면 수수료 0원 생링크로 바로 나갔습니다. 이제 링크프라이스·애드픽
  // (/go?u=) 변환을 거쳐 나갑니다. 에누리·다나와처럼 내보내면 안 되는 곳은 빈 값으로 버립니다.
  function affiliateUrl(u) {
    var raw = String(u || "").trim();
    if (!/^https?:\/\//i.test(raw)) return "";
    try {
      if (typeof toAffiliateUrl === "function") {
        var conv = toAffiliateUrl("", raw);
        if (!conv) return "";
        // 애드픽 대상 몰은 '/go?u=…' 상대 주소로 바뀝니다 — 저장·새 창 열기에 쓰이므로 절대 주소로 만듭니다.
        if (conv.charAt(0) === "/") conv = (location.origin || "https://kidultdrop.com") + conv;
        return conv;
      }
    } catch (e) {}
    try {
      var url = new URL(raw);
      var host = url.hostname.toLowerCase();
      if (host === "coupang.com" || /\.coupang\.com$/.test(host)) url.searchParams.set("lptag", "AF9289787");
      return url.toString();
    } catch (e) { return ""; }
  }
  function writeUrlValue() {
    var el = $("kgwUrl");
    if (!el) return "";
    var raw = kdUrlFix(el.value);
    if (!raw) return "";
    // 2026-12-12(QA C): 에누리·다나와는 '형식 오류'가 아니라 정책상 연결하지 않는 곳이라
    // 안내를 따로 줍니다(예전에는 스킴 오류라는 틀린 문구가 뗬습니다).
    if (isPriceCompareUrl(raw)) {
      kdUrlHint("가격비교 사이트 링크는 연결할 수 없어요", true);
      return "";
    }
    var ok = affiliateUrl(raw);
    if (!ok) {
      kdUrlHint("상품 링크 형식을 확인해 주세요 (http:// 또는 https://)", true);
      return "";
    }
    return ok;
  }
  // 링크 안내문 한 곳에서 바꿉니다.
  var KD_URL_HINT_DEFAULT = "상품 링크(URL)를 넣으면 누를 때 해당 판매처로 바로 이동해요";
  function kdUrlHint(msg, warn) {
    var hint = $("kgwUrlHint");
    if (!hint) return;
    hint.textContent = msg || KD_URL_HINT_DEFAULT;
    if (warn) hint.classList.add("warn"); else hint.classList.remove("warn");
  }
  // 스킴 없이 붙여넣은 일반 상품 주소(coupang.com/...)는 https:// 를 붙여 살립니다.
  function kdUrlFix(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    if (/^\/\//.test(s)) return "https:" + s;
    if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return s;   // javascript: 등 다른 스킴은 그대로 두고 아래에서 걸러집니다.
    if (!/\s/.test(s) && /^[a-z0-9-]+(\.[a-z0-9-]+)+(?:[\/?#]|$)/i.test(s)) return "https://" + s;
    return s;
  }
  function isPriceCompareUrl(u) {
    var host = "";
    try { host = new URL(String(u || ""), location.href).hostname.toLowerCase().replace(/^www\./, ""); } catch (e) { return false; }
    return /(^|\.)enuri\.(com|info)$/.test(host) || /(^|\.)danawa\.com$/.test(host);
  }

  /* ── 인스타그램 링크 ────────────────────────────────────────
     @아이디 / instagram.com/아이디 / 전체 URL 모두 받아 https://instagram.com/<id> 로 맞춥니다.
     javascript: 같은 위험한 스킴과 다른 사이트 주소는 빈 값으로 버립니다. */
  var INSTA_RE = /^[a-z0-9._]{1,30}$/i;
  // 2026-12-12(QA K): 끝·앞 마침표('my_shop.')와 연속 마침표를 허용해 없는 계정이 저장되던 문제.
  // 인스타 아이디 규칙(영문·숫자·밑줄·마침표, 처음·끝·연속 마침표 불가)을 그대로 따릅니다.
  function instaValid(s) {
    var v = String(s || "");
    if (!INSTA_RE.test(v)) return false;
    if (v.charAt(0) === "." || v.charAt(v.length - 1) === ".") return false;
    if (v.indexOf("..") >= 0) return false;
    return true;
  }
  function normInsta(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    s = s.replace(/\s+/g, "");
    if (/^@/.test(s)) s = s.slice(1);
    if (/^https?:\/\//i.test(s) || /^www\./i.test(s)) {
      var withScheme = /^https?:\/\//i.test(s) ? s : "https://" + s;
      var u;
      try { u = new URL(withScheme); } catch (e) { return ""; }
      var host = String(u.hostname || "").replace(/^www\./i, "").toLowerCase();
      if (host !== "instagram.com" && host !== "instagr.am") return "";
      var seg = String(u.pathname || "").split("/").filter(Boolean)[0] || "";
      return instaValid(seg) ? "https://instagram.com/" + seg.toLowerCase() : "";
    }
    // 'instagram.com/아이디' 처럼 스킴 없이 도메인만 적은 경우
    var m = s.match(/^(?:instagram\.com|instagr\.am)\/([^/?#]+)/i);
    if (m) return instaValid(m[1]) ? "https://instagram.com/" + m[1].toLowerCase() : "";
    return instaValid(s) ? "https://instagram.com/" + s.toLowerCase() : "";
  }
  function instaHandle(url) {
    var m = String(url || "").match(/instagram\.com\/([^/?#]+)/i);
    return m ? m[1] : "";
  }
  function writeInstaValue() {
    var el = $("kgwInsta");
    if (!el) return "";
    var raw = String(el.value || "").trim();
    var hint = $("kgwInstaHint");
    if (!raw) {
      if (hint) { hint.textContent = "적으면 글에 @아이디 배지가 붙어요"; hint.classList.remove("warn"); }
      return "";
    }
    var ok = normInsta(raw);
    if (!ok) {
      if (hint) { hint.textContent = "인스타 아이디(@handle) 또는 instagram.com 링크만 넣을 수 있어요"; hint.classList.add("warn"); }
      return "";
    }
    if (hint) { hint.textContent = "@" + instaHandle(ok) + " 로 저장돼요"; hint.classList.remove("warn"); }
    return ok;
  }
  /* ── 화면 상태 — 다른 곳에서 상태가 어긋나도 화면을 보고 판단하는 안전망 (2026-12-12) ── */
  function galSubViewOpen() {
    try {
      if (KDG.view === "detail" || KDG.view === "write") return true;
      if (document.documentElement.classList.contains("gal-detail")) return true;
      var b = $("kdGalBody");
      return !!(b && b.querySelector(".kgd-img, .kgw"));
    } catch (e) { return false; }
  }
  function galWriting() {
    try {
      if (KDG.view === "write") return true;
      if (document.documentElement.classList.contains("gal-write")) return true;
      var b = $("kdGalBody");
      return !!(b && b.querySelector(".kgw"));
    } catch (e) { return false; }
  }
  // 글쓰기 화면에 사진·소개·핀·태그·링크·인스타 중 하나라도 적혔는지
  function galWriteDirty() {
    try {
      if (KDG.photo || (KDG.pins && KDG.pins.length) || (KDG.tags && KDG.tags.length) || (KDG.catSel && KDG.catSel.length)) return true;
      var c = $("kgwComment"), u = $("kgwUrl"), ig = $("kgwInsta"), q = $("kgwQ");
      if (c && String(c.value || "").trim()) return true;
      if (u && String(u.value || "").trim()) return true;
      if (ig && String(ig.value || "").trim()) return true;
      if (q && String(q.value || "").trim()) return true;
    } catch (e) {}
    return false;
  }
  function galAskLeave() {
    var bar = $("kgwLeave");
    if (!bar) return;
    bar.hidden = false;
    try { bar.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
  }

  function renderWrite() {
    KDG.view = "write";
    KDG.leaveOk = false;
    try { document.documentElement.classList.remove("gal-detail"); } catch (e) {}
    try { document.documentElement.classList.add("gal-write"); } catch (eW) {}
    try { document.documentElement.setAttribute("data-gal-view", "write"); } catch (eV) {}
    resetCta();
    setHeader("자랑하기", true, false);
    KDG.tags = [];
    KDG.catSel = [];
    KDG.minFillTried = false;
    KDG.photo = "";
    KDG.pins = [];
    KDG.pinIdx = -1;
    KDG.pinResults = [];
    KDG.photoW = 0;
    KDG.photoH = 0;
    KDG.url = "";
    KDG.insta = "";
    var nick = "";
    try { nick = localStorage.getItem("kd_gal_nick") || ""; } catch (e) {}
    $("kdGalBody").innerHTML =
      '<div class="kgw">' +
      // 2026-12-12(QA J): 뒤로 가면 입력이 조용히 사라지던 것을, 한 번 물어보게 했습니다.
      '<div class="kgw-leave" id="kgwLeave" hidden><span>작성 중인 내용이 사라져요</span>' +
      '<button type="button" data-lvno="1">계속 쓰기</button><button type="button" data-lvyes="1">나가기</button></div>' +
      '<div class="kgw-photo" id="kgwPhoto">' +
      '<span class="kgw-ph"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="8.6" cy="10" r="1.4"/><path d="M21 15.6l-4.6-4.2a2 2 0 0 0-2.7.1L4 20"/></svg></span>' +
      '<b>장식장 사진 올리기</b><span>레고·피규어·가챠를 모아 둔 모습 그대로</span>' +
      '<div class="kgw-shot" id="kgwShot" hidden><img id="kgwShotImg" alt=""><div class="kgw-pins" id="kgwPins"></div></div>' +
      '<button class="kgw-re" type="button" id="kgwRe" hidden>사진 바꾸기</button>' +
      '<input type="file" id="kgwFile" accept="image/*" hidden></div>' +
      '<p class="kgw-hintline" id="kgwPinHint">사진을 올린 뒤 사진 속 제품을 톡 누르면 그 자리에 핀이 찍혀요. (최대 5개)</p>' +
      '<div class="kgw-pined" id="kgwPined" hidden>' +
      '<div class="kgw-pined-head"><b id="kgwPinNo">핀 1</b><span>연결할 제품을 골라 주세요</span><button type="button" id="kgwPinDel">핀 삭제</button></div>' +
      '<div class="kgw-pinnow" id="kgwPinNow"></div>' +
      '<div class="kgw-search"><input type="text" id="kgwPinQ" placeholder="상품명·모델명 검색 (예: 레고 75454)" autocomplete="off" enterkeyhint="search"><button class="kgw-add" type="button" id="kgwPinGo">검색</button></div>' +
      '<div class="kgw-res" id="kgwPinRes"></div>' +
      '<div class="kgw-textpin"><input type="text" id="kgwPinText" maxlength="60" placeholder="DB에 없는 희귀템은 제품명 직접 입력" autocomplete="off"><button type="button" id="kgwPinTextAdd">이 이름으로</button></div>' +
      '</div>' +
      '<div class="kgw-lab" id="kgwPinsLab"><b>제품 핀</b><span id="kgwPinsLabN">최대 5개</span></div>' +
      '<div class="kgw-tags" id="kgwPinsList"></div>' +
      '<div class="kgw-lab"><b>카테고리</b><span>여러 개 골라도 돼요</span></div>' +
      '<div class="kgw-cats" id="kgwCats">' + writeCatChips() + "</div>" +
      '<div class="kgw-lab"><b>한 줄 소개</b><span id="kgwCount">0 / 120</span></div>' +
      '<textarea id="kgwComment" rows="3" maxlength="120" placeholder="예) 스타워즈 미니피규어만 한 칸에 모으는 중"></textarea>' +
      '<div class="kgw-lab"><b>핀 없이 상품명만 적기</b><span>자동 매칭</span></div>' +
      '<div class="kgw-search"><input type="text" id="kgwQ" placeholder="정확한 상품명·모델명 (예: 레고 75454)" autocomplete="off" enterkeyhint="done">' +
      '<button class="kgw-add" type="button" id="kgwAdd">추가</button></div>' +
      '<p class="kgw-hintline">핀을 찍지 않아도 여기 적은 상품명으로 알아서 찾아 붙여요. 정확한 상품명·모델명일수록 잘 맞아요. (예: 레고 75454, 넨도로이드 고조)</p>' +
      '<div class="kgw-res" id="kgwRes"></div>' +
      '<div class="kgw-tags" id="kgwTags"></div>' +
      '<div class="kgw-url">' +
      '<div class="kgw-url-lab"><b>상품 링크</b><span>선택 (필수 아님)</span></div>' +
      '<input type="url" id="kgwUrl" inputmode="url" autocomplete="off" spellcheck="false" placeholder="상품 링크(URL) 붙여넣기">' +
      '<span class="kgw-urlhint" id="kgwUrlHint">상품 링크(URL)를 넣으면 누를 때 해당 판매처로 바로 이동해요</span>' +
      '</div>' +
      '<div class="kgw-url">' +
      '<div class="kgw-url-lab"><b>인스타그램</b><span>선택 (필수 아님)</span></div>' +
      '<input type="text" id="kgwInsta" inputmode="url" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="@아이디 또는 instagram.com/아이디">' +
      '<span class="kgw-urlhint" id="kgwInstaHint">적으면 글에 @아이디 배지가 붙어요</span>' +
      '</div>' +
      authorHtml() +
      '<button class="kgw-submit" type="button" id="kgwSubmit">올리기</button>' +
      '<p class="kgw-note">사진은 올릴 때 자동으로 줄여서 저장해요. 얼굴·주소가 찍힌 사진은 올리지 마세요.</p>' +
      "</div>";
    $("kdGal").scrollTop = 0;
    bindWrite();
    // 2026-12-12(QA E): 핀이 없을 때 '제품 핀 / 최대 5개' 빈 라벨이 처음부터 보이지 않게 한 번 그려 둡니다.
    renderPinList();
  }

  /* ── 사진 위 핀(오늘의집식) ── */
  function renderShot() {
    var shot = $("kgwShot"), img = $("kgwShotImg"), box = $("kgwPhoto");
    if (!shot || !img || !box) return;
    // 사진이 다 그려지기 전에 박스 높이가 바뀌면, 그 전에 찍은 핀이 엉뚱한 자리로 보입니다.
    // 그래서 원본 비율로 자리가 잠긴 뒤에 사진과 핀을 보여 줍니다(2026-12-09).
    var done = function () {
      shot.hidden = false;
      box.classList.add("has");
      var re = $("kgwRe");
      if (re) re.hidden = false;
      var hint = $("kgwPinHint");
      if (hint) hint.textContent = "사진 속 제품을 톡 누르면 그 자리에 핀이 찍혀요. 핀을 다시 누르면 연결할 제품을 바꿀 수 있어요.";
      renderPinOverlay();
    };
    img.onload = done;
    img.src = KDG.photo;
    if (img.complete && img.naturalWidth) done();
    renderPinList();
  }
  function renderPinOverlay() {
    var box = $("kgwPins");
    if (box) {
      box.innerHTML = KDG.pins.map(function (p, i) {
        return '<span class="kg-pin kgw-pin" data-wpin="' + i + '" style="left:' + (Number(p.x) || 0).toFixed(2) + '%;top:' + (Number(p.y) || 0).toFixed(2) + '%" role="button" tabindex="0" aria-label="핀 ' + (i + 1) + '"><i>' + (i + 1) + "</i></span>";
      }).join("");
    }
    renderPinList();
  }
  function renderPinList() {
    var box = $("kgwPinsList");
    if (!box) return;
    // 2026-12-12(QA E): 핀이 없으면 '제품 핀 / 최대 5개' 빈 라벨만 떠 있던 것을 숨깁니다.
    var lab = $("kgwPinsLab");
    if (lab) lab.style.display = (KDG.pins && KDG.pins.length) ? "" : "none";
    var labN = $("kgwPinsLabN");
    if (labN && KDG.pins && KDG.pins.length) labN.textContent = KDG.pins.length + "개 · 최대 5개";
    box.innerHTML = KDG.pins.map(function (p, i) {
      var nm = p.text ? p.text : tagName(p.title || "");
      return '<span class="kgw-tag' + (i === KDG.pinIdx ? " on" : "") + '"><b>' + (i + 1) + "</b> " + esc(nm) +
        (p.text ? ' <em>직접 입력</em>' : (p.price ? ' <em>' + fmt(p.price) + "</em>" : "")) +
        '<button type="button" data-rmpin="' + i + '" aria-label="삭제">✕</button></span>';
    }).join("");
  }
  function addPinAt(x, y) {
    if (!KDG.photo) { toast("사진을 먼저 올려 주세요"); return; }
    if (KDG.pins.length >= 5) { toast("핀은 5개까지 찍을 수 있어요"); return; }
    KDG.pins.push({ x: Math.max(0, Math.min(100, Number(x) || 0)), y: Math.max(0, Math.min(100, Number(y) || 0)), id: "", title: "", price: 0, thumb: "", cat: "" });
    KDG.pinIdx = KDG.pins.length - 1;
    renderPinOverlay();
    openPinEditor();
  }
  function selectPin(i) {
    if (!(i >= 0) || !KDG.pins[i]) return;
    KDG.pinIdx = i;
    renderPinList();
    openPinEditor();
  }
  function openPinEditor() {
    var box = $("kgwPined");
    var i = KDG.pinIdx;
    if (!box) return;
    if (i < 0 || !KDG.pins[i]) { box.hidden = true; return; }
    box.hidden = false;
    var no = $("kgwPinNo");
    if (no) no.textContent = "핀 " + (i + 1);
    var q = $("kgwPinQ"); if (q) q.value = "";
    var t = $("kgwPinText"); if (t) t.value = "";
    var res = $("kgwPinRes"); if (res) res.innerHTML = "";
    KDG.pinResults = [];
    var now = $("kgwPinNow");
    var p = KDG.pins[i];
    if (now) {
      if (p.text) now.innerHTML = '지금 연결 · <b>' + esc(p.text) + "</b> <span>직접 입력 (누르면 키워드 검색)</span>";
      else if (p.id) now.innerHTML = '지금 연결 · <b>' + esc(p.title) + "</b>" + (p.price ? " <span>최저 " + fmt(p.price) + "</span>" : "");
      else now.innerHTML = '<span>아직 연결된 제품이 없어요. 검색해서 고르거나 아래에 이름을 적어 주세요.</span>';
    }
    try { box.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
    try { if (q) q.focus(); } catch (e2) {}
  }
  function pinSearch(v) {
    var q = String(v || "").trim();
    if (q.length < 2) { toast("상품명을 2자 이상 적어 주세요"); return; }
    var res = $("kgwPinRes");
    if (res) res.innerHTML = '<div class="kdgal-empty">찾는 중…</div>';
    fetch("/api/search?q=" + encodeURIComponent(q), { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var items = (d && Array.isArray(d.items) ? d.items : []).filter(function (x) {
          return x && x.id && Number(x.now) > 0 && /^https:\/\//i.test(String(x.thumbUrl || ""));
        }).slice(0, 6);
        KDG.pinResults = items.map(function (x) {
          return { id: x.id, title: x.title, price: Number(x.now) || 0, thumb: x.thumbUrl, cat: kdNormCat(x.cat, x.title) };
        });
        if (!res) return;
        if (!items.length) {
          res.innerHTML = '<div class="kdgal-empty">검색 결과가 없어요. 아래에 제품명을 직접 적어 핀으로 남겨 보세요.</div>';
          return;
        }
        res.innerHTML = items.map(function (x, i) {
          return '<button type="button" data-ppick="' + i + '"><img src="' + esc(x.thumbUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="r-name">' + esc(x.title) + '</span><span class="r-price">' + fmt(x.now) + "</span></button>";
        }).join("");
      })
      .catch(function () {
        if (res) res.innerHTML = '<div class="kdgal-empty">검색에 실패했어요. 아래에 제품명을 직접 적어 주세요.</div>';
      });
  }
  function assignPinProduct(i) {
    var it = (KDG.pinResults || [])[i];
    var pin = KDG.pins[KDG.pinIdx];
    if (!it || !pin) return;
    pin.id = it.id; pin.title = it.title; pin.price = it.price; pin.thumb = it.thumb; pin.cat = it.cat;
    pin.text = "";
    // 붙인 상품의 카테고리를 기본으로 잡아 줍니다(직접 고르면 그대로 둡니다).
    if (!KDG.catSel.length && it.cat && GAL_CAT_LABEL[it.cat]) {
      KDG.catSel = [it.cat];
      var cbox = $("kgwCats");
      if (cbox) cbox.innerHTML = writeCatChips();
    }
    KDG.pinIdx = -1;
    var box = $("kgwPined"); if (box) box.hidden = true;
    renderPinOverlay();
    toast("핀 " + KDG.pins.length + "개 · 다음 제품을 누르면 또 찍혀요");
  }
  function assignPinText(name) {
    var nm = String(name || "").trim().slice(0, 60);
    var pin = KDG.pins[KDG.pinIdx];
    if (!pin) return;
    if (nm.length < 2) { toast("제품명을 2자 이상 적어 주세요"); return; }
    pin.text = nm; pin.id = ""; pin.title = ""; pin.price = 0; pin.thumb = ""; pin.cat = "";
    KDG.pinIdx = -1;
    var box = $("kgwPined"); if (box) box.hidden = true;
    renderPinOverlay();
    toast("‘" + nm + "’ 이름으로 핀을 남겼어요");
  }
  function deletePin(i) {
    if (!(i >= 0) || !KDG.pins[i]) return;
    KDG.pins.splice(i, 1);
    KDG.pinIdx = -1;
    var box = $("kgwPined"); if (box) box.hidden = true;
    renderPinOverlay();
  }

  function writeCatChips() {
    return GAL_CATS.map(function (c) {
      return '<button type="button" data-wcat="' + c[0] + '"' + (KDG.catSel.indexOf(c[0]) >= 0 ? ' class="on"' : "") + ">" + c[1] + "</button>";
    }).join("");
  }
  function toggleWriteCat(code) {
    if (!code) return;
    var i = KDG.catSel.indexOf(code);
    if (i >= 0) {
      if (KDG.catSel.length <= 1) { toast("카테고리는 하나 이상 골라 주세요"); return; }
      KDG.catSel.splice(i, 1);
    } else {
      KDG.catSel.push(code);
    }
    var box = $("kgwCats");
    if (box) box.innerHTML = writeCatChips();
  }

  function authorHtml() {
    var user = (function () { try { return window.sbUser; } catch (e) { return null; } })();
    var nick = kdGalUserNick();
    if (user && nick) {
      return '<div class="kgw-lab"><b>작성자</b><span>계정 닉네임</span></div>' +
        '<div class="kgw-author"><span class="kd-av" style="width:30px;height:30px">' + profInner() + '</span><b>' + esc(nick) + '</b><button type="button" id="kgwNickEdit">변경</button></div>';
    }
    if (user) {
      return '<div class="kgw-lab"><b>닉네임</b><span>한 번만 정하면 계정에 저장돼요</span></div>' +
        '<input type="text" id="kgwNick" maxlength="12" placeholder="예: 브릭도사">';
    }
    // 비로그인: 닉네임은 바로 입력하게 두고, 로그인은 한 줄 문구로만 가볍게 권합니다.
    return '<div class="kgw-lab"><b>닉네임</b><span>최대 12자</span></div>' +
      '<input type="text" id="kgwNick" maxlength="12" placeholder="예: 브릭도사" autocomplete="nickname" value="' + esc(savedNick()) + '">' +
      '<button type="button" class="kgw-skip" id="kgwLoginBtn">로그인하면 다음엔 자동 입력돼요 <b>· 로그인하기</b></button>';
  }
  function savedNick() {
    try { return String(localStorage.getItem("kd_gal_nick") || "").trim().slice(0, 12); } catch (e) { return ""; }
  }

  function bindWrite() {
    var box = $("kgwPhoto"), file = $("kgwFile");
    if (!box || !file) return;
    // 인스타 입력 — 치는 대로 @handle 로 바뀌는지 힌트에 바로 보여 줍니다.
    var ig = $("kgwInsta");
    if (ig) ig.addEventListener("input", function () { KDG.insta = writeInstaValue(); });
    if (ig) ig.addEventListener("blur", function () { KDG.insta = writeInstaValue(); });
    box.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("#kgwRe")) { e.stopPropagation(); return; }
      // 사진이 있으면 사진 탭은 '핀 찍기'가 되고, 사진 바꾸기는 오른쪽 아래 버튼으로 합니다.
      if (KDG.photo) return;
      file.click();
    });
    var re = $("kgwRe");
    if (re) re.addEventListener("click", function (e) { e.stopPropagation(); file.click(); });
    file.addEventListener("change", function () {
      var f = file.files && file.files[0];
      if (f) compress(f);
    });
    // 사진 위를 탭한 위치에 핀을 찍습니다(좌표는 사진 기준 %).
    var shot = $("kgwShot");
    if (shot) shot.addEventListener("click", function (e) {
      var pinEl = e.target && e.target.closest ? e.target.closest("[data-wpin]") : null;
      if (pinEl) { selectPin(Number(pinEl.getAttribute("data-wpin"))); return; }
      var r = shot.getBoundingClientRect();
      if (!r.width || !r.height) return;
      addPinAt(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
    });
    // 핀 연결용 상품 검색 — 입력하는 대로 바로 결과가 뜽니다.
    var pq = $("kgwPinQ");
    var ptm = null;
    if (pq) pq.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.keyCode === 13) { e.preventDefault(); pinSearch(pq.value); }
    });
    if (pq) pq.addEventListener("input", function () {
      if (ptm) clearTimeout(ptm);
      var v = pq.value.trim();
      if (v.length < 2) return;
      ptm = setTimeout(function () { pinSearch(v); }, 400);
    });
    var pt = $("kgwPinText");
    if (pt) pt.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.keyCode === 13) { e.preventDefault(); assignPinText(pt.value); }
    });
    var ta = $("kgwComment");
    if (ta) ta.addEventListener("input", function () {
      var c = $("kgwCount");
      if (c) c.textContent = String(ta.value.length) + " / 120";
    });
    var loginBtn = $("kgwLoginBtn");
    if (loginBtn) loginBtn.addEventListener("click", function () {
      try { openMeModal(); } catch (e) {}
    });
    var editBtn = $("kgwNickEdit");
    if (editBtn) editBtn.addEventListener("click", function () {
      try { openMeModal(); } catch (e) {}
    });
    var q = $("kgwQ");
    var tm = null;
    if (q) q.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.keyCode === 13) { e.preventDefault(); addFromInput(); }
    });
    if (q) q.addEventListener("input", function () {
      if (tm) clearTimeout(tm);
      var v = q.value.trim();
      if (v.length < 2) { var r = $("kgwRes"); if (r) r.innerHTML = ""; return; }
      tm = setTimeout(function () { searchProducts(v); }, 350);
      KDG.qTimer = tm;
    });
    // 상품 링크(선택) — 붙여넣고 나가면 쿠팡 제휴 코드까지 정리해 보여 줍니다.
    var uIn = $("kgwUrl");
    if (uIn) {
      uIn.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.keyCode === 13) e.preventDefault();
      });
      uIn.addEventListener("blur", function () {
        var raw = kdUrlFix(uIn.value);
        if (!raw) { kdUrlHint("", false); return; }
        // 스킴이 없던 주소는 입력칸에도 고쳐 둘게요(https:// 자동 보정).
        if (raw !== String(uIn.value || "").trim()) uIn.value = raw;
        if (isPriceCompareUrl(raw)) { kdUrlHint("가격비교 사이트 링크는 연결할 수 없어요", true); return; }
        var ok = affiliateUrl(raw);
        if (!ok) { kdUrlHint("상품 링크 형식을 확인해 주세요 (http:// 또는 https://)", true); return; }
        uIn.value = ok;
        KDG.url = ok;
        kdUrlHint("이 링크로 상품을 연결해요 · 등록하면 상품 카드를 누를 때 이 링크로 이동해요", false);
      });
    }
  }

  function compress(f) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1000;
        var s = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
        var c = document.createElement("canvas");
        c.width = Math.max(1, Math.round((img.width || 1) * s));
        c.height = Math.max(1, Math.round((img.height || 1) * s));
        var ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, c.width, c.height);
        try {
          KDG.photo = c.toDataURL("image/jpeg", 0.72);
          // 핀 좌표(%·원본 비율 기준)를 카드 썸네일에서도 맞출 수 있게 사진 크기를 같이 저장합니다.
          KDG.photoW = c.width;
          KDG.photoH = c.height;
          // 사진을 바꾸면 예전 핀은 같은 자리에 남지만, 새 사진과 안 맞을 수 있어 그대로 둔 뒤 직접 지울 수 있게 합니다.
          renderShot();
        } catch (e) { toast("사진을 읽지 못했어요"); }
      };
      img.onerror = function () { toast("사진을 읽지 못했어요"); };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(f);
  }

  function searchProducts(q) {
    fetch("/api/search?q=" + encodeURIComponent(q), { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var res = $("kgwRes");
        if (!res) return;
        var items = (d && Array.isArray(d.items) ? d.items : []).filter(function (x) {
          return x && x.id && Number(x.now) > 0 && /^https:\/\//i.test(String(x.thumbUrl || ""));
        }).slice(0, 6);
        if (!items.length) { res.innerHTML = '<div class="kdgal-empty">검색 결과가 없어요. 모델명이나 브랜드를 바꿔 보세요.</div>'; return; }
        res.innerHTML = items.map(function (x) {
          return '<button type="button" data-pick="' + esc(x.id) + '"><img src="' + esc(x.thumbUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' +
            '<span class="r-name">' + esc(x.title) + '</span><span class="r-price">' + fmt(x.now) + "</span></button>";
        }).join("");
        KDG.results = items.map(function (x) {
          return { id: x.id, title: x.title, price: Number(x.now) || 0, thumb: x.thumbUrl, cat: kdNormCat(x.cat, x.title) };
        });
        KDG.lastQ = q;
      })
      .catch(function () {});
  }

  /* ── 상품명만 적으면 알아서 1순위 상품을 찾아 태그로 붙입니다 ── */
  function normKey(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/[\s\-_\/()\[\]{}·.,'"`]+/g, "");
  }
  // 진열장·보호용품처럼 딸려 나오는 물건은 상품으로 보지 않습니다(사용자가 그 단어를 직접 썼으면 통과).
  var TAG_NOISE = ["호환", "케이스", "아크릴", "스티커", "설명서", "전용", "라이트킷", "led", "액자"];
  function tagNoisy(title, key) {
    var t = String(title || "").toLowerCase(), k = String(key || "").toLowerCase();
    for (var i = 0; i < TAG_NOISE.length; i++) {
      var w = TAG_NOISE[i];
      if (t.indexOf(w) >= 0 && k.indexOf(w) < 0) return true;
    }
    return false;
  }
  function modelNumbers(s) {
    return String(s || "").match(/\d{3,}/g) || [];
  }
  // 이름이 얼마나 제대로 맞는지 점수. 4=통째로 들어감, 3=핵심 단어가 거의 다 들어감, 0=버림
  function matchScore(title, key) {
    var t = normKey(title), k = normKey(key);
    if (!k) return 0;
    // 모델번호(3자리 이상 숫자)를 적었으면 제목에도 그 숫자가 있어야 합니다.
    var nums = modelNumbers(key);
    for (var i = 0; i < nums.length; i++) if (t.indexOf(nums[i]) < 0) return 0;
    if (t.indexOf(k) >= 0) return 4;
    var toks = String(key).toLowerCase().split(/[\s,]+/).map(normKey).filter(function (x) { return x.length >= 1; });
    if (!toks.length) return 0;
    var hit = 0;
    toks.forEach(function (x) { if (t.indexOf(x) >= 0) hit++; });
    if (hit < toks.length) return 0;
    return 3;
  }
  // 검색 결과와 미리 받아 둔 목록의 모양이 달라서 하나로 맞춥니다.
  function normItem(x) {
    if (!x) return null;
    return {
      id: x.id,
      title: x.title,
      now: Number(x.now != null ? x.now : x.price) || 0,
      thumbUrl: x.thumbUrl || x.thumb || "",
      cat: kdNormCat(x.cat, x.title)
    };
  }
  // 2026-12-12(QA N): /api/search 결과의 cat 은 'live'(실시간 몰)라 GAL_CAT_LABEL 에 없어,
  // 핀·자동매칭 상품의 카테고리가 늘 빈 값이었습니다(= 늘 직접 골라야 했음).
  // 카테고리 코드가 아니면 상품명에서 짐작해 글쓰기 카테고리를 자동으로 집어 줍니다.
  var KD_CAT_GUESS = [
    [/치이카와|ちいかわ/i, "chiikawa"],
    [/산리오|마이멜로디|쿠로미|시나모롤|헬로키티|포차코|폼폼푸린|리틀트윈스타/i, "sanrio"],
    [/실바니안/i, "sylvanian"],
    [/레고|lego|브릭/i, "lego"],
    [/건담|프라모델|반다이|\bRG\b|\bMG\b|\bHG\b|1\/144|1\/100/i, "plamo"],
    [/가챠|캡슐|ガチャ|gacha/i, "gacha"],
    [/넨도로이드|피규어|figure|스케일|가조|제품샷/i, "figure"],
    [/카드|TCG|트레이딩|포켓몬 ?카드/i, "card"],
    [/인형|봉제|쿠션|plush|doll/i, "doll"],
    [/키링|아크릴|굿즈|스트랩|키홀더/i, "goods"],
    [/만화|단행본|코믹스|서적|책/i, "book"],
    [/모니터|키보드|마우스|SSD|노트북|태블릿|아이패드|iPad|데스크탑|컴퓨터/i, "pc"],
    [/데스크|조명|스탠드|수납|트레이|장식장/i, "decor"],
    [/게임|스위치|닌텐도|플레이스테이션|PS5|XBOX/i, "game"]
  ];
  function kdGuessCat(title) {
    var t = String(title || "");
    if (!t) return "";
    for (var i = 0; i < KD_CAT_GUESS.length; i++) if (KD_CAT_GUESS[i][0].test(t)) return KD_CAT_GUESS[i][1];
    return "";
  }
  function kdNormCat(cat, title) {
    var c = String(cat == null ? "" : cat).trim();
    if (c && GAL_CAT_LABEL[c.toLowerCase()]) return c.toLowerCase();
    // 한글 라벨로 저장된 값도 코드로 맞춰 줍니다.
    for (var i = 0; i < GAL_CATS.length; i++) if (GAL_CATS[i][1] === c) return GAL_CATS[i][0];
    return kdGuessCat(title);
  }
  // 고른 카테고리·한 줄 소개의 맥락은 '같은 이름이 여러 개일 때' 줄을 세우는 데만 씁니다.
  function bestMatch(items, name, ctx) {
    // 2026-12-12(QA G): 점수가 같으면 '가장 먼저 나온 결과'가 아니라
    // 국내(해외 매물 아님) → 더 싼 상품 순으로 골라, '레고 75454'에 365,000원 [해외]가
    // 189,510원 국내보다 위에 붙던 문제를 없앴습니다.
    var ctxCats = (ctx && ctx.cats) || [];
    var ctxText = String((ctx && ctx.text) || "");
    var cands = [];
    (items || []).forEach(function (x) {
      if (!x || !x.title) return;
      if (tagNoisy(x.title, name)) return;
      var s = matchScore(x.title, name);
      if (s < 3) return;                       // 이름 자체가 안 맞으면 맥락과 상관없이 버립니다.
      var bonus = 0;
      if (x.cat && ctxCats.indexOf(x.cat) >= 0) bonus += 2;
      var label = x.cat ? (GAL_CAT_LABEL[x.cat] || "") : "";
      if (label && ctxText.indexOf(label) >= 0) bonus += 1;
      cands.push({ x: x, score: s, bonus: bonus, over: /^\s*\[해외\]/.test(String(x.title || "")) || /^overseas/i.test(String(x.id || "")), price: Number(x.now != null ? x.now : x.price) || 0 });
    });
    if (!cands.length) return null;            // 확실하지 않으면 붙이지 않습니다.
    cands.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.bonus !== a.bonus) return b.bonus - a.bonus;
      if (a.over !== b.over) return a.over ? 1 : -1;
      var pa = a.price > 0 ? a.price : Infinity, pb = b.price > 0 ? b.price : Infinity;
      if (pa !== pb) return pa - pb;
      return 0;
    });
    return normItem(cands[0].x);
  }
  function splitNames(v) {
    return String(v || "").split(/[,，\n]+/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length >= 2; }).slice(0, 5);
  }
  function matchCtx() {
    return {
      cats: (KDG.catSel || []).slice(),
      text: String(($("kgwComment") && $("kgwComment").value) || "")
    };
  }
  function matchOne(name, ctx) {
    var cached = (KDG.lastQ && KDG.lastQ === name && KDG.results) ? KDG.results : null;
    if (cached && cached.length) return Promise.resolve(bestMatch(cached, name, ctx));
    return fetch("/api/search?q=" + encodeURIComponent(String(name).slice(0, 60)), { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var items = (d && Array.isArray(d.items) ? d.items : []).filter(function (x) {
          return x && x.id && Number(x.now) > 0 && /^https:\/\//i.test(String(x.thumbUrl || ""));
        });
        return bestMatch(items, name, ctx);
      })
      .catch(function () { return null; });
  }
  // 적은 상품명들(쉼표로 여러 개) → 검색 1순위 자동 태그
  function matchAll(text) {
    var names = splitNames(text);
    if (!names.length) return Promise.resolve({ added: 0, missed: [], full: false });
    var ctx = matchCtx();
    return Promise.all(names.map(function (n) { return matchOne(n, ctx); })).then(function (list) {
      var added = 0, missed = [], full = false;
      list.forEach(function (it, i) {
        if (!it) { missed.push(names[i]); return; }
        if (KDG.tags.length >= 5) { full = true; return; }
        if (KDG.tags.some(function (x) { return x.id === it.id; })) return;
        KDG.tags.push({ id: it.id, title: it.title, price: Number(it.now) || 0, thumb: it.thumbUrl, cat: it.cat || "" });
        added++;
        if (!KDG.catSel.length && it.cat && GAL_CAT_LABEL[it.cat]) KDG.catSel = [it.cat];
      });
      renderTags();
      if (added) KDG.minFillTried = false;   // 새로 붙었으면 '2개 채우기'를 다시 시도할 수 있게
      var cbox = $("kgwCats");
      if (cbox) cbox.innerHTML = writeCatChips();
      return { added: added, missed: missed, full: full };
    });
  }
  /* ── 2026-12-12: 글이 제품 1개만 달고 올라오지 않게 ─────────────────────
     핀이나 태그를 하나만 골랐거나(0개여도) 그러면, 그 제품과 같은 라인(레고·스타워즈·치이카와…)의
     실제 카탈로그 상품을 찾아 '최소 2개'까지 채웁니다. 2개 이상이면 그대로 두고 5개 상한은 지킵니다. */
  var KD_REL_STOP = { "정품": 1, "새제품": 1, "미개봉": 1, "무료배송": 1, "국내": 1, "당일발송": 1, "오늘출발": 1, "해외": 1, "정식": 1, "판매": 1, "구성": 1, "박스": 1, "개봉": 1, "한정": 1, "재판": 1, "입고": 1, "상반기": 1, "하반기": 1, "버전": 1, "컬러": 1, "색상": 1, "사이즈": 1 };
  // 상품명에서 '라인을 알아볼 단어'만 뽑습니다. 모델번호·수식어는 빼고, 같은 라인을 찾는 데 씁니다.
  function kdRelParts(title) {
    var t = String(title || "").replace(/\[[^\]]*\]/g, " ").replace(/\([^)]*\)/g, " ");
    var raw = t.toLowerCase().split(/[\s,·\/+_|]+/).map(function (s) { return s.replace(/[^0-9a-z가-힣]/g, ""); }).filter(Boolean);
    var words = [], nums = [];
    raw.forEach(function (w) {
      if (/^\d+$/.test(w)) { if (w.length >= 3 && nums.indexOf(w) < 0) nums.push(w); return; }
      if (w.length < 2 || KD_REL_STOP[w]) return;
      if (words.indexOf(w) < 0) words.push(w);
    });
    return { words: words, nums: nums };
  }
  // 같은 라인이면 관련으로 봅니다 — 단어가 겹치면 강하게, 카테고리가 같으면 약하게.
  function kdRelScore(title, parts, cat) {
    var t = normKey(title);
    if (!t) return 0;
    var hit = 0;
    (parts.words || []).forEach(function (w) { if (t.indexOf(normKey(w)) >= 0) hit++; });
    if (hit) return 2 + hit;
    if (cat && kdNormCat("", title) === cat) return 1;
    return 0;
  }
  function kdRelQuery(parts, cat) {
    if (parts.words.length) return parts.words.slice(0, 3).join(" ");
    if (parts.nums.length) return parts.nums[0];
    if (cat && GAL_CAT_LABEL[cat]) return GAL_CAT_LABEL[cat];
    return "";
  }
  function kdSearchItems(q) {
    if (!q) return Promise.resolve([]);
    return fetch("/api/search?q=" + encodeURIComponent(String(q).slice(0, 60)), { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        return (d && Array.isArray(d.items) ? d.items : []).filter(function (x) {
          return x && x.id && Number(x.now) > 0 && /^https:\/\//i.test(String(x.thumbUrl || ""));
        }).map(normItem);
      })
      .catch(function () { return []; });
  }
  // 후보 줄 세우기 — 라인이 가까운 것 → 국내 → 더 싼 것.
  function kdRelPick(items, seed, taken) {
    var parts = kdRelParts(seed.title);
    var cat = seed.cat || kdGuessCat(seed.title);
    var seedKey = normKey(String(seed.title || "").replace(/\[[^\]]*\]/g, ""));
    var cands = [];
    (items || []).forEach(function (it) {
      if (!it || !it.id || !it.title) return;
      if (taken[it.id] || taken[normKey(it.title)]) return;
      if (tagNoisy(it.title, seed.title)) return;
      // 같은 상품을 다른 판매처에서 한 번 더 붙이지 않습니다(이름이 사실상 같으면 건너뜀).
      var ck = normKey(String(it.title).replace(/\[[^\]]*\]/g, ""));
      if (seedKey.length >= 10 && ck.length >= 10 && ck.slice(0, 10) === seedKey.slice(0, 10)) return;
      var sc = kdRelScore(it.title, parts, cat);
      if (sc <= 0) return;
      cands.push({ it: it, sc: sc, over: /^\s*\[해외\]|^\s*\[오늘출발\]\s*\[해외\]/i.test(String(it.title)) || /^overseas/i.test(String(it.id)), price: Number(it.now) || 0 });
    });
    cands.sort(function (a, b) {
      if (b.sc !== a.sc) return b.sc - a.sc;
      if (a.over !== b.over) return a.over ? 1 : -1;
      var pa = a.price > 0 ? a.price : Infinity, pb = b.price > 0 ? b.price : Infinity;
      return pa - pb;
    });
    var out = [];
    cands.forEach(function (c) {
      var k1 = c.it.id, k2 = normKey(c.it.title);
      if (taken[k1] || taken[k2]) return;
      taken[k1] = 1; taken[k2] = 1;
      out.push(c.it);
    });
    return out;
  }
  // seed 와 비슷한 실물 상품을 need 개까지. 첫 검색으로 모자라면 카테고리 이름으로 한 번 더.
  function kdRelatedFill(seed, need, taken) {
    if (!seed || need <= 0) return Promise.resolve([]);
    var parts = kdRelParts(seed.title);
    var cat = seed.cat || kdGuessCat(seed.title);
    var first = kdRelQuery(parts, cat);
    var catQ = (cat && GAL_CAT_LABEL[cat]) ? GAL_CAT_LABEL[cat] : "";
    var second = catQ && catQ !== first ? catQ : "";
    var acc = [];
    function take(items) {
      kdRelPick(items, seed, taken).slice(0, need - acc.length).forEach(function (it) { acc.push(it); });
    }
    if (!first) return second ? kdSearchItems(second).then(function (items) { take(items); return acc; }) : Promise.resolve(acc);
    return kdSearchItems(first).then(function (items) {
      take(items);
      if (acc.length >= need || !second) return acc;
      return kdSearchItems(second).then(function (more) { take(more); return acc; });
    });
  }
  // 지금까지 붙은 제품(핀 + 태그) 목록 — 같은 상품은 id/이름으로 한 번만 셉니다.
  function kdHaveList(pinTags) {
    var list = [], seen = {};
    function push(t) {
      if (!t) return;
      var k = t.text ? "t:" + normKey(t.text) : String(t.id || normKey(t.title || ""));
      if (!k || seen[k]) return;
      seen[k] = 1;
      list.push(t);
    }
    (pinTags || []).forEach(push);
    (KDG.tags || []).forEach(push);
    return list;
  }
  function kdTakenMap(pinTags) {
    var m = {};
    (pinTags || []).concat(KDG.tags || []).forEach(function (t) {
      if (!t) return;
      if (t.id) m[t.id] = 1;
      if (t.title) m[normKey(t.title)] = 1;
    });
    return m;
  }
  // 부족한 만큼 KDG.tags 에 채워 넣고, 몇 개를 더했는지 돌려줍니다.
  function kdMinFill(min, pinTags) {
    var have = kdHaveList(pinTags).length;
    var need = Math.min(min - have, 5 - Math.min(have, 5));
    if (need <= 0) return Promise.resolve(0);
    var seeds = [];
    (pinTags || []).forEach(function (t) { if (t && t.title) seeds.push({ title: t.title, cat: t.cat || "" }); });
    (KDG.tags || []).forEach(function (t) {
      if (!t || !t.title) return;
      if (String(t.id || "").indexOf("url-") === 0 || t.title === "직접 연결 상품") return;   // 링크 카드는 이름이 없어 씨앗으로 못 씁니다.
      seeds.push({ title: t.title, cat: t.cat || "" });
    });
    var seed = seeds[0] || { title: "", cat: "" };
    if (!seed.cat) seed.cat = (KDG.catSel || [])[0] || "";
    return kdRelatedFill(seed, need, kdTakenMap(pinTags)).then(function (items) {
      var added = 0;
      (items || []).forEach(function (it) {
        if (!it || !it.id || KDG.tags.length >= 5) return;
        KDG.tags.push({ id: it.id, title: it.title, price: Number(it.now) || 0, thumb: it.thumbUrl, cat: it.cat || "" });
        added++;
      });
      if (added) {
        renderTags();
        if (!KDG.catSel.length) {
          var c = items[0] && items[0].cat;
          if (c && GAL_CAT_LABEL[c]) KDG.catSel = [c];
        }
        var cbox = $("kgwCats");
        if (cbox) cbox.innerHTML = writeCatChips();
      }
      return added;
    });
  }

  var NOMATCH = "일치하는 상품을 못 찾았어요. 모델명이나 정확한 상품명을 적어 주세요";
  function addFromInput() {
    var q = $("kgwQ");
    var v = (q && q.value || "").trim();
    if (v.length < 2) { toast("상품명을 2자 이상 적어 주세요"); return; }
    if (KDG.qTimer) { clearTimeout(KDG.qTimer); KDG.qTimer = null; }
    var addBtn = $("kgwAdd");
    if (addBtn) addBtn.disabled = true;
    matchAll(v).then(function (res) {
      if (addBtn) addBtn.disabled = false;
      if (!res.added) { toast(res.full ? "제품 태그는 5개까지 붙일 수 있어요" : NOMATCH); return; }
      if (q) q.value = "";
      var r = $("kgwRes");
      if (r) r.innerHTML = "";
      KDG.lastQ = "";
      if (res.missed.length) toast("'" + res.missed[0] + "'은 못 찾았어요");
    });
  }

  function addTag(t) {
    if (!t) return;
    if (KDG.tags.length >= 5) { toast("제품 태그는 5개까지 붙일 수 있어요"); return; }
    if (KDG.tags.filter(function (x) { return x.id === t.id; }).length) { toast("이미 넣은 제품이에요"); return; }
    var linkUrl = writeUrlValue();
    if (linkUrl && !t.url) t.url = linkUrl;   // 링크를 넣었으면 그 상품 카드가 정확한 상품으로 이어집니다
    KDG.tags.push(t);
    KDG.minFillTried = false;   // 제품을 직접 붙였으니 다음 '올리기'에서 다시 채워 볼 수 있게
    renderTags();
    // 처음 붙인 제품이 속한 카테고리를 기본으로 잡아 줍니다(직접 고르면 그대로 둡니다).
    if (!KDG.catSel.length && t.cat && GAL_CAT_LABEL[t.cat]) {
      KDG.catSel = [t.cat];
      var cbox = $("kgwCats");
      if (cbox) cbox.innerHTML = writeCatChips();
    }
  }
  function renderTags() {
    var box = $("kgwTags");
    if (!box) return;
    box.innerHTML = KDG.tags.map(function (t, i) {
      return '<span class="kgw-tag"><span>' + esc(tagName(t.title)) + "</span>" + (t.url ? ' <em class="kgw-tag-url">링크</em>' : "") + (t.price ? '<em style="font-style:normal;color:var(--muted);font-weight:600">' + fmt(t.price) + "</em>" : "") + '<button type="button" data-rm="' + i + '" aria-label="삭제">✕</button></span>';
    }).join("");
  }

  function submitPost() {
    var btn = $("kgwSubmit");
    var accountNick = kdGalUserNick();
    var typedNick = ($("kgwNick") && $("kgwNick").value || "").trim();
    var nick = typedNick || accountNick;
    var comment = ($("kgwComment") && $("kgwComment").value || "").trim();
    if (!KDG.photo) return toast("사진을 먼저 올려 주세요");
    if (!comment) return toast("한 줄 소개를 적어 주세요");
    // 핀을 찍고 연결한 제품이 있으면 그걸 태그로 쓰고, 없으면 예전처럼 상촘명 자동 매칭으로 돌아갑니다.
    var pinPins = (KDG.pins || []).filter(function (p) { return p && (p.text || p.id); }).map(function (p) {
      return p.text
        ? { x: p.x, y: p.y, text: String(p.text).slice(0, 60) }
        : { x: p.x, y: p.y, id: p.id, title: p.title, price: Number(p.price) || 0, thumb: p.thumb, cat: p.cat || "" };
    });
    var pinTags = pinPins.map(function (p) {
      return p.text ? { text: 1, title: p.text } : { id: p.id, title: p.title, price: p.price, thumb: p.thumb, cat: p.cat };
    });
    // 태그를 하나도 안 골랐어도, 적어 둔 상품명으로 찾아서 붙입니다.
    var typedQ = ($("kgwQ") && $("kgwQ").value || "").trim();
    if (!pinTags.length && !KDG.tags.length && typedQ) {
      if (KDG.qTimer) { clearTimeout(KDG.qTimer); KDG.qTimer = null; }
      if (btn) { btn.disabled = true; btn.textContent = "제품 찾는 중…"; }
      matchAll(typedQ).then(function (res) {
        if (btn) { btn.disabled = false; btn.textContent = "올리기"; }
        if (!KDG.tags.length) { toast(res.full ? "제품 태그는 5개까지 붙일 수 있어요" : NOMATCH); return; }
        var qEl = $("kgwQ");
        if (qEl) qEl.value = "";
        var rEl = $("kgwRes");
        if (rEl) rEl.innerHTML = "";
        submitPost();
      });
      return;
    }
    if (!KDG.catSel.length) return toast("카테고리를 하나 이상 골라 주세요");
    // 2026-12-12: 상품 링크만 넣은 글은 링크를 '직접 연결 상품' 카드로 먼저 세워 두고,
    // 빈자리만 비슷한 제품으로 채웁니다(링크가 엉뚱한 상품 카드에 붙지 않게).
    if (!pinTags.length && !KDG.tags.length && writeUrlValue()) {
      KDG.tags.push({ id: "url-" + Date.now().toString(36), title: "직접 연결 상품", price: 0, thumb: "", cat: KDG.catSel[0] || "", url: writeUrlValue() });
      renderTags();
    }
    // 2026-12-12: 핀·태그를 하나만 골랐거나(0개여도) 해도 '사진 속 물건과 비슷한 제품'이 최소 2개 뜨도록,
    // 같은 라인의 실물 카탈로그 상품을 찾아 채웁니다. 5개 상한은 그대로 지키고, 검색이 실패해도 글은 막지 않습니다.
    if (kdHaveList(pinTags).length < 2 && !KDG.minFillTried) {
      KDG.minFillTried = true;
      if (btn) { btn.disabled = true; btn.textContent = "비슷한 제품 찾는 중…"; }
      kdMinFill(2, pinTags).then(function (added) {
        if (btn) { btn.disabled = false; btn.textContent = "올리기"; }
        if (added) toast("사진 속 물건과 비슷한 제품 " + added + "개를 더 붙였어요");
        if (!kdHaveList(pinTags).length && !writeUrlValue()) { toast("사진 속 제품을 핀으로 찍거나 상품명·상품 링크를 넣어 주세요"); return; }
        submitPost();
      });
      return;
    }
    // 상품 링크만 넣어도 올릴 수 있게 — 태그가 없으면 '직접 연결 상품' 태그를 만들어 붙입니다.
    var urlOnly = (!pinTags.length && !KDG.tags.length) ? writeUrlValue() : "";
    if (!pinTags.length && !KDG.tags.length && !urlOnly) return toast("사진 속 제품을 핀으로 찍거나 상품명·상품 링크를 넣어 주세요");
    if (!nick) return toast("닉네임을 적어 주세요");
    // 인스타는 선택 — 적었는데 형식이 틀리면 조용히 버리지 않고 한 번 알려 줍니다.
    var instaRaw = ($("kgwInsta") && $("kgwInsta").value || "").trim();
    var insta = writeInstaValue();
    if (instaRaw && !insta) return toast("인스타 아이디(@handle)를 확인해 주세요");
    try { localStorage.setItem("kd_gal_nick", nick); } catch (e) {}
    // 로그인했는데 닉네임이 없던 경우: 계정(user_metadata)에 한 번 저장해 다음부터 자동으로 씁니다.
    if (kdGalLoggedIn() && !accountNick && typedNick && window.sbFetch) {
      window.sbFetch("/auth/v1/user", { method: "PUT", body: JSON.stringify({ data: { nickname: typedNick } }) })
        .then(function () {
          try { window.sbUser.user_metadata = Object.assign({}, window.sbUser.user_metadata || {}, { nickname: typedNick }); } catch (e) {}
        })
        .catch(function () {});
    }
    if (btn) { btn.disabled = true; btn.textContent = "올리는 중…"; }
    // 2026-12-12: 내 글만 지울 수 있도록 글마다 삭제 토큰을 발급합니다.
    // 토큰 원본은 이 기기(localStorage)에만 두고, 글에는 SHA-256 해시(dt)만 남깁니다.
    // 로그인 상태면 계정 id(uid)도 함께 저장해 다른 기기에서도 본인 글이면 지울 수 있게 했습니다.
    var tok = kdNewToken();
    var uid = "";
    try { uid = (window.sbUser && window.sbUser.id) || ""; } catch (eUid) {}
    kdSha256Hex(tok).then(function (dt) {
      var mine = {
        id: "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        nick: nick,
        comment: comment,
        cat: KDG.catSel[0] || "",
        cats: KDG.catSel.slice(),
        tags: (function () {
          // 2026-12-12(QA B): 핀 + '핀 없이 상품명만 적기'를 같이 쓰면 핀이 있다는 이유로
          // 자동매칭(KDG.tags)을 통째로 버려 화면에 보인 제품이 저장에서 사라졌습니다.
          // 두 목록을 합치고 같은 상품(id)은 한 번만, 5개 상한은 그대로 지킵니다.
          var list = [];
          var seen = {};
          var pushOne = function (t) {
            if (!t || list.length >= 5) return;
            if (t.text) { list.push(t); return; }
            var key = String(t.id || t.title || "");
            if (!key || seen[key]) return;
            seen[key] = 1;
            list.push(t);
          };
          pinTags.forEach(pushOne);
          KDG.tags.forEach(pushOne);
          // 링크를 넣었으면 대표 상품(첫 제품 태그)에 붙여, 그 카드가 정확한 상품으로 이어지게 합니다.
          var u = writeUrlValue();
          if (u) {
            var target = null;
            for (var i = 0; i < list.length; i++) { if (list[i] && !list[i].text) { target = list[i]; break; } }
            if (target && !target.url) target.url = u;
          }
          // 태그를 하나도 안 골랐어도 링크만 있으면 저장됩니다(2026-12-12).
          if (u && !list.length) {
            list = [{ id: "url-" + Date.now().toString(36), title: "직접 연결 상품", price: 0, thumb: "", cat: KDG.catSel[0] || "", url: u }];
          }
          return list;
        })(),
        pins: pinPins,
        photoW: KDG.photoW,
        photoH: KDG.photoH,
        photo: KDG.photo,
        av: profGet(),
        insta: insta,
        dt: dt,
        uid: uid,
        likes: 0,
        seed: false,
        created_at: new Date().toISOString()
      };
      kdDelTokSet(mine.id, tok);
      // 저장이 오래 걸려 버튼이 '올리는 중…' 에 멈춰 보이지 않게 안전장치(2026-12-12 QA M).
      setTimeout(function () {
        try {
          var b = $("kgwSubmit");
          if (b && b.disabled) { b.disabled = false; b.textContent = "올리기"; }
        } catch (eBtn) {}
      }, 25000);
      sbSavePost(mine)
        .then(function (p) {
          KDG.posts.unshift(p);
          KDG.cat = "all";
          toast("장식장을 올렸어요");
          openDetailView(p);
        })
        .catch(function () {
          // 서버 저장이 막힌 상황(네트워크·정책)에서는 이 기기에라도 남겨 화면이 비지 않게 합니다.
          saveLocal(mine);
          KDG.posts.unshift(Object.assign({}, mine, { local: true }));
          KDG.cat = "all";
          toast("이 기기에 저장했어요 (서버 연결 실패)");
          openDetailView(Object.assign({}, mine, { local: true }));
        });
    });
  }

  /* ────────────────────────── 화면 열기/닫기 ────────────────────────── */
  // 공유 링크(?gal=<id>) 직행 — 목록·/api/gallery(시드·D1 글)·Supabase gallery_post를 모두 뒤져 그 글을 엽니다.
  var KDG_WANT = "";   // 아직 못 연 공유 글 id(목록이 늦게 도착하면 그때 엽니다)
  function kdGalOpenWanted() {
    if (!KDG_WANT) return;
    var want = KDG_WANT;
    var hit = (KDG.posts || []).filter(function (p) { return String(p.id) === want; })[0];
    if (!hit || galBlocked(hit)) return;
    KDG_WANT = "";
    openDetailView(hit);
  }
  // Supabase에서 글 한 건만 직접 조회(사진·좋아요 포함) — 목록 응답을 기다리지 않고 바로 열기 위해.
  function kdGalFetchPost(id) {
    var sid = String(id || "");
    if (!sid) return Promise.resolve(null);
    var q = SB_EV + "?event_type=eq.gallery_post&session_id=eq." + encodeURIComponent(sid) +
      "&select=session_id,meta,created_at&order=created_at.desc&limit=1";
    return fetch(q, { headers: SB_H })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        var p = galPostFromRow((rows || [])[0]);
        if (!p) return null;
        var jobs = [];
        if (!p.photo) {
          jobs.push(fetch(SB_EV + "?event_type=eq.gallery_photo&session_id=eq." + encodeURIComponent(sid) + "&select=meta", { headers: SB_H })
            .then(function (r2) { return r2.ok ? r2.json() : []; })
            .then(function (ph) { p.photo = ((ph || [])[0] || {}).meta ? ((ph[0].meta || {}).photo || "") : ""; })
            .catch(function () {}));
        }
        jobs.push(fetch(SB_EV + "?event_type=eq.gallery_like&session_id=eq." + encodeURIComponent(sid) + "&select=session_id", { headers: SB_H })
          .then(function (r3) { return r3.ok ? r3.json() : []; })
          .then(function (lk) { p.likes = (Number(p.likes) || 0) + ((lk || []).length); })
          .catch(function () {}));
        // 공유 링크로 바로 열 때도 지운 글인지 먼저 확인합니다.
        jobs.push(kdDelCheckOne(p).catch(function () {}));
        return Promise.all(jobs).then(function () { return p; });
      })
      .catch(function () { return null; });
  }
  function kdGalDeepOpen(id) {
    var want = String(id || "").trim();
    if (!want) return;
    KDG_WANT = want;
    // ① 이미 받아 둔 목록에 있으면 바로
    var hit = (KDG.posts || []).filter(function (p) { return String(p.id) === want; })[0];
    if (hit && !galBlocked(hit)) { KDG_WANT = ""; openDetailView(hit); return; }
    var done = false;
    var open = function (p) {
      if (done || !p || String(p.id) !== KDG_WANT) return;
      if (p.deleted) { done = true; KDG_WANT = ""; toast("삭제된 글이에요"); return; }
      if (galBlocked(p)) return;
      done = true;
      KDG_WANT = "";
      openDetailView(p);
    };
    // ② 시드·D1 글(/api/gallery)과 Supabase gallery_post를 동시에 뒤집니다.
    fetch("/api/gallery", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { open((d && d.posts || []).filter(function (p) { return String(p.id) === want; })[0]); })
      .catch(function () {});
    kdGalFetchPost(want).then(open).catch(function () {});
  }
  window.kdGalDeepOpen = kdGalDeepOpen;

  function openGallery(postId) {
    var g = $("kdGal");
    if (!g) return;
    // 지도·캘린더·도감을 연 채로 키덜트존을 누르면 두 화면이 겹칠습니다(2026-12-11 QA).
    try { if (window.kdCloseMap) window.kdCloseMap(); } catch (eG0) {}
    try { if (window.kdCalClose) window.kdCalClose(); } catch (eG1) {}
    try { if (window.kdCollexClose) window.kdCollexClose(); } catch (eG2) {}
    g.hidden = false;
    g.setAttribute("aria-hidden", "false");
    try { document.documentElement.classList.add("gal-mode"); } catch (e) {}
    try { if (window.kdSyncFavCards) window.kdSyncFavCards(); } catch (eFC5) {}
    try { if (window.kdRenderHotBand) window.kdRenderHotBand(); } catch (eHB5) {}
    try { if (typeof setNavActive === "function") setNavActive("gal"); } catch (e) {}
    try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e) {}
    // 2026-12-12 사용자 지시: 키덜트존에서도 상단 헤더의 [🎮|🎀] 토글이 그 자리(오른쪽 위)에
    // 그대로 보이도록, 같은 버튼을 키덜트존 헤더 오른쪽으로 옮겼다가 닫을 때 되돌립니다.
    try {
      if (!document.getElementById("femToggle") && window.kdEnsureFemToggle) window.kdEnsureFemToggle();
      var galHeadEl = document.querySelector(".kdgal-head");
      var galToolsEl = document.getElementById("kdGalHeadTools");
      if (window.kdFemToggleMove) window.kdFemToggleMove(galHeadEl, galToolsEl);
    } catch (eFemGal) {}
    // 2026-12-12(QA H): #gallery 해시 직행은 부트 스크립트(토글 생성)보다 먼저 열려,
    // 토글이 본문 헤더(head-actions)에 남아 갤러리 뒤에 가려졌습니다. 늦게 생기면 다시 옮깁니다.
    try {
      [60, 200, 500, 1000, 1800].forEach(function (ms) {
        setTimeout(function () {
          try {
            var gEl = $("kdGal");
            if (!gEl || gEl.hidden) return;
            if (!document.getElementById("femToggle") && window.kdEnsureFemToggle) window.kdEnsureFemToggle();
            var hEl = document.querySelector(".kdgal-head");
            var tEl = document.getElementById("kdGalHeadTools");
            if (window.kdFemToggleMove) window.kdFemToggleMove(hEl, tEl);
          } catch (eHG) {}
        }, ms);
      });
    } catch (eHG2) {}
    var prevView = window.__kdView || "home";
    window.__kdView = "gal";
    window.__kdPrevView = prevView === "gal" ? "home" : prevView;
    // 2026-12-12 탭 전환 렉: 방금 그린 피드(60초 이내)면 사진 62장 카드 DOM을 다시 만들지 않고
    // 목록도 다시 부르지 않습니다. 예전에는 키덜트존을 오를 때마다 62장을 전부 재생성했습니다.
    var fresh = !!(KDG.posts && KDG.posts.length && KDG.loadedAt && (Date.now() - KDG.loadedAt < 60000));
    if (KDG.view === "feed" && fresh && !postId) {
      try { kdGalOpenWanted(); } catch (eGF) {}
      return;
    }
    // 첫 진입은 목록이 오기 전이라 '0개의 장식장'이 먼저 번쩍입니다.
    // 그릴 때부터 로딩 상태로 두고, 도착하면 숫자로 바꿉니다(2026-12-12 QA).
    if (!(KDG.posts || []).length) KDG.loading = true;
    renderFeed();
    if (!fresh) loadPosts();
    if (postId) kdGalDeepOpen(postId);
  }
  function closeGallery() {
    var g = $("kdGal");
    if (!g || g.hidden) return;
    g.hidden = true;
    g.setAttribute("aria-hidden", "true");
    try { document.documentElement.classList.remove("gal-mode"); } catch (e) {}
    try { document.documentElement.classList.remove("gal-detail"); } catch (e) {}
    try { document.documentElement.classList.remove("gal-write"); } catch (eW) {}
    try { document.documentElement.removeAttribute("data-gal-view"); } catch (eV) {}
    try { if (window.kdSyncFavCards) window.kdSyncFavCards(); } catch (eFC6) {}
    try { if (window.kdRenderHotBand) window.kdRenderHotBand(); } catch (eHB6) {}
    resetCta();
    KDG.view = "feed";
    // 2026-12-27 P0: 키덜트존을 닫을 때 ?gal=·#gal 을 주소에서 지웁니다(새로고침 튕김 방지).
    try { if (window.kdCleanViewUrl) window.kdCleanViewUrl(); } catch (eCG) {}
    // 상단 [🎮|🎀] 토글을 원래 자리(헤더 ♡ 옆)로 되돌립니다.
    try { if (window.kdFemToggleHome) window.kdFemToggleHome(); } catch (eFTH) {}
    // 뒤에 깔려 있던 화면(최저가/중고)의 빠른 탭 전환 상태를 되살립니다.
    if (window.__kdView === "gal") window.__kdView = window.__kdPrevView || "home";
  }
  window.kdGalOpen = openGallery;
  window.kdGalClose = closeGallery;
  // 모드가 바뀌면(어디서 바꾸든) 피드를 새 모드 기준으로 다시 정렬합니다. 짧은 페이드로 바뀜을 알립니다.
  function galAnimateResort() {
    var grid = $("kdGalGrid");
    if (!grid) return;
    grid.classList.remove("gal-resort");
    void grid.offsetWidth;   // 리플로우를 한 번 거쳐야 같은 애니메이션이 다시 돕니다.
    grid.classList.add("gal-resort");
    setTimeout(function () { try { grid.classList.remove("gal-resort"); } catch (e) {} }, 300);
  }
  window.kdGalModeChange = function () {
    var g = $("kdGal");
    if (!g || g.hidden) return;
    // 2026-12-31 5라운드: 키덜트존 상세를 열어 둔 채 모드를 바꾸면 소모품 AD 줄만 그 자리에서 새 모드 상품으로 교체합니다.
    if (KDG.view === "detail" && KDG.cur) {
      try {
        var gb = $("kdGalBody");
        var oldAd = gb && gb.querySelector(".kd-adline");
        var tmpAd = document.createElement("div");
        tmpAd.innerHTML = kdConsumableAdHtml("gal", "gal_consumable");
        if (oldAd && tmpAd.firstChild) oldAd.parentNode.replaceChild(tmpAd.firstChild, oldAd);
      } catch (eGalAd) {}
      return;
    }
    if (KDG.view !== "feed") return;   // 글쓰기 화면은 그대로, 피드로 돌아올 때 새 모드로 정렬
    KDG.orderKey = "";
    renderFeed();
    galAnimateResort();
  };
  // 글쓰기 진입점을 밖에서도 부를 수 있게 열어 둡니다(우하단 FAB가 안 먹는 경우의 안전망).
  window.kdGalWrite = renderWrite;

  /* 우하단 ＋ FAB — #kdGal 밖에 있어 따로 연결합니다. */
  (function wireFab() {
    var fab = $("kdGalFab");
    if (!fab) return;
    fab.addEventListener("click", function () {
      if (KDG.view === "write") return;
      renderWrite();
    });
    // 캡처 단계 안전망: 어떤 이유로 위 핸들러가 붙지 않아도 FAB는 항상 글쓰기로 이어집니다.
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (!t.closest("#kdGalFab")) return;
      if (document.documentElement.classList.contains("gal-write")) return;
      e.preventDefault();
      renderWrite();
    }, true);
  })();

  /* 이벤트 위임 */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var g = t.closest("#kdGal");
    if (!g) return;

    var back = t.closest("#kdGalBack");
    if (back) {
      // 2026-12-12(QA O): 상세가 떠 있는데 상태값이 'feed'로 어긋나 있으면 closeGallery가 돌아
      // 키덜트존 피드 대신 뒈의 최저가 탭으로 튕겼습니다. 화면(DOM)도 함께 보고 판단합니다.
      // 2026-12-12(QA J): 글쓰기 중이면 입력이 사라진다는 것을 먼저 한 번 알려 줍니다.
      if (galWriting() && galWriteDirty() && !KDG.leaveOk) { galAskLeave(); return; }
      if (galSubViewOpen()) renderFeed();
      else closeGallery();
      return;
    }
    // 글쓰기 이탈 확인 바
    if (t.closest("[data-lvno]")) {
      var lv = $("kgwLeave"); if (lv) lv.hidden = true;
      return;
    }
    if (t.closest("[data-lvyes]")) {
      KDG.leaveOk = true;
      try { renderFeed(); } finally { KDG.leaveOk = false; }
      return;
    }
    // 내 글 삭제 — 확인은 그 자리에서 한 번
    if (t.closest("#kdGalDel")) { kdDeleteAsk(); return; }
    if (t.closest("[data-dlno]")) { kdDeleteReset(); return; }
    if (t.closest("[data-dlyes]")) { kdDeletePost(); return; }
    var wb = t.closest("#kdGalWriteBtn");
    if (wb) { renderWrite(); return; }
    var wcat = t.closest("[data-wcat]");
    if (wcat) { toggleWriteCat(wcat.getAttribute("data-wcat")); return; }
    // 키덜트존 안 남·여 모드 토글 — 상단 토글·테마·홈 상태와 같은 값을 씁니다.
    var gm = t.closest("[data-gmode]");
    if (gm) {
      var wantFem = gm.getAttribute("data-gmode") === "female";
      if (wantFem !== (galModeNow() === "female")) {
        // kdSetFemaleMode가 상단 토글까지 맞추고, 아래 kdGalModeChange가 피드를 다시 정렬합니다.
        var hasSetter = !!window.kdSetFemaleMode;
        // 상단 토글과 똑같이 reload:true — 뒤에 깔린 홈 상품·AD까지 같은 모드로 맞춰 둡니다.
        // (갤러리는 아래 kdGalModeChange가 그 자리에서 다시 정렬하므로 바로 바뀝니다.)
        if (hasSetter) window.kdSetFemaleMode(wantFem, { reload: true });
        KDG.orderKey = "";
        if (!hasSetter) { renderFeed(); galAnimateResort(); }
        toast(wantFem ? "여성 키덜트 모드로 바꿨어요" : "남성 키덜트 모드로 바꿨어요");
      }
      return;
    }
    var chip = t.closest("[data-gcat]");
    if (chip) { KDG.cat = chip.getAttribute("data-gcat"); renderFeed(); return; }
    // 상단 미니 필터 — 내 글 / 좋아요
    if (t.closest("#kdGalMine")) {
      if (!KDG.mineOnly && !kdGalUserNick()) { toast("닉네임을 정하면 내 글만 모아 볼 수 있어요"); return; }
      KDG.mineOnly = !KDG.mineOnly;
      renderFeed();
      return;
    }
    if (t.closest("#kdGalLikeOnly")) {
      KDG.likeOnly = !KDG.likeOnly;
      renderFeed();
      return;
    }
    // 상단 검색창 아바타 → 프사 설정 시트 (2026-12-10: 로그인 흐름이 아니라 여기·내 정보에서만)
    if (t.closest("#kdGalMyAv")) { openAvatarSheet(); return; }
    // 검색어 지우기 — 그리드만 다시 그림
    if (t.closest("#kdGalQx")) {
      var qEl2 = $("kdGalQ");
      if (qEl2) { qEl2.value = ""; qEl2.focus(); }
      KDG.q = "";
      var qBox2 = qEl2 && qEl2.parentElement;
      if (qBox2) qBox2.classList.remove("hasq");
      galRefreshGrid();
      return;
    }
    // 정렬: 추천(가중 랜덤) · 최신 · 인기
    var gs = t.closest("[data-gsort]");
    if (gs) {
      var wantSort = gs.getAttribute("data-gsort");
      if (wantSort && wantSort !== KDG.sort) {
        KDG.sort = wantSort;
        KDG.orderKey = "";
        renderFeed();
        var wrapS = $("kdGal");
        if (wrapS) wrapS.scrollTop = 0;
      }
      return;
    }
    // 새로고침 — 순서를 새로 뽑고 글 목록을 다시 부름니다.
    if (t.closest("#kdGalRefresh")) {
      var rf = $("kdGalRefresh");
      if (rf && rf.firstElementChild) {
        try { rf.firstElementChild.style.transition = "transform .6s ease"; rf.firstElementChild.style.transform = "rotate(360deg)"; } catch (eRf) {}
      }
      KDG.orderKey = "";
      KDG.orderList = [];
      loadPosts();
      return;
    }
    // 카드 사진의 최저가 pill — 그 글의 가장 싼 제품 모달로 바로 이동
    var gp = t.closest("[data-gprice]");
    if (gp) {
      var gpid = gp.getAttribute("data-gprice");
      var gpost = (KDG.posts || []).filter(function (x) { return x.id === gpid; })[0];
      var gcheap = gpost ? galCheapest(gpost) : null;
      if (gcheap && gcheap.tag) { openProduct(gcheap.tag); return; }
      if (gpost) { openDetailView(gpost); return; }
    }
    // 공유·하트 밑 '사진 속 물건과 비슷한 제품' 카드 → 상품 상세 모달 / 더보기 → 키워드 검색
    var simCard = t.closest("[data-simid]");
    if (simCard) { kdSimOpen(simCard.getAttribute("data-simid")); return; }
    // 상세 스트립 카드 — 사진 속 제품 모달 / 직접 입력은 키워드 검색
    var spb = t.closest("[data-spid]");
    if (spb) {
      if (KDG.cur) galStripOpen(galTagListOf(KDG.cur), spb.getAttribute("data-spid"));
      return;
    }
    // 스트립 헤더 '최저가 바로 보기' — 그 글에서 가장 싼 제품 모달로
    if (t.closest("[data-spall]")) {
      var allCheap = KDG.cur ? galCheapest(KDG.cur) : null;
      if (allCheap && allCheap.tag) openProduct(allCheap.tag);
      else if (KDG.cur) toast("연결된 제품 가격을 확인 중이에요");
      return;
    }
    var ktx = t.closest("[data-ktx]");
    if (ktx) { pinKeywordSearch(ktx.getAttribute("data-ktx")); return; }
    // 사진 위 핀 — 카드·상세 모두에서 연결된 상품 모달(또는 키워드 검색)로 이어집니다.
    var pinEl = t.closest("[data-pin]");
    if (pinEl) {
      var idxP = Number(pinEl.getAttribute("data-pin"));
      var host = pinEl.closest("[data-gid]");
      var post = host ? KDG.posts.filter(function (x) { return x.id === host.getAttribute("data-gid"); })[0] : KDG.cur;
      if (post) openPin(post, idxP);
      return;
    }
    var kpin = t.closest("[data-kpin]");
    if (kpin) {
      var pin2 = galPins(KDG.cur)[Number(kpin.getAttribute("data-kpin"))];
      if (pin2 && pin2.text) pinKeywordSearch(pin2.text);
      return;
    }
    // 태그 상품 썸네일·목록을 눌러도 상품 정보 모달로 (2026-12-09 사용자 지시: "상품이미지누르면 상품정보뜨는거").
    // 핀으로 붙인 글(galPins)과 예전 태그 글이 섞여 있어, 화면에 그린 목록과 같은 순서(data-tagidx)로 찾습니다.
    var tagHit = t.closest("[data-tagidx]");
    if (tagHit) {
      var hostT = tagHit.closest("[data-gid]");
      var postT = hostT ? KDG.posts.filter(function (x) { return x.id === hostT.getAttribute("data-gid"); })[0] : KDG.cur;
      if (postT) {
        // 2026-12-12(QA A): 화면에 그린 목록과 같은 순서·같은 url 을 쓰도록 galTagListOf 하나로 모았습니다.
        var listT = galTagListOf(postT);
        var tagT = listT[Number(tagHit.getAttribute("data-tagidx"))];
        if (tagT) {
          if (tagT.text) { pinKeywordSearch(tagT.text); } else { openProduct(tagT); }
          return;
        }
      }
    }
    var card = t.closest("[data-gid]");
    if (card) {
      var id = card.getAttribute("data-gid");
      var p = KDG.posts.filter(function (x) { return x.id === id; })[0];
      if (p) openDetailView(p);
      return;
    }
    var tagBtn = t.closest("[data-pid]");
    if (tagBtn) {
      var p2 = KDG.cur;
      var tag = p2 && (p2.tags || []).filter(function (x) { return x.id === tagBtn.getAttribute("data-pid"); })[0];
      if (tag) openProduct(tag);
      return;
    }
    if (t.closest("#kdGalLike")) { likePost(); return; }
    if (t.closest("#kdGalShare")) { sharePost(); return; }
    if (t.closest("#kgwSubmit")) { submitPost(); return; }
    if (t.closest("#kgwAdd")) { addFromInput(); return; }
    // 핀 편집기 — 검색·직접 입력·핀 삭제
    if (t.closest("#kgwPinGo")) { pinSearch(($("kgwPinQ") || {}).value || ""); return; }
    if (t.closest("#kgwPinTextAdd")) { assignPinText(($("kgwPinText") || {}).value || ""); return; }
    if (t.closest("#kgwPinDel")) { deletePin(KDG.pinIdx); return; }
    var rmp = t.closest("[data-rmpin]");
    if (rmp) { deletePin(Number(rmp.getAttribute("data-rmpin"))); return; }
    var wp = t.closest("[data-wpin]");
    if (wp) { selectPin(Number(wp.getAttribute("data-wpin"))); return; }
    var ppick = t.closest("[data-ppick]");
    if (ppick) { assignPinProduct(Number(ppick.getAttribute("data-ppick"))); return; }
    var rm = t.closest("[data-rm]");
    if (rm) { KDG.tags.splice(Number(rm.getAttribute("data-rm")), 1); renderTags(); return; }
    var pick = t.closest("[data-pick]");
    if (pick) {
      var res = $("kgwRes");
      var pidWanted = pick.getAttribute("data-pick");
      var chosen = (KDG.results || []).filter(function (x) { return x.id === pidWanted; })[0];
      if (chosen) addTag(chosen);
      var q = $("kgwQ");
      if (q) q.value = "";
      if (res) res.innerHTML = "";
      return;
    }
  });

  /* 하단 탭 '자랑' */
  (function wireNav() {
    var nav = document.getElementById("bottomNav");
    if (!nav) return;
    nav.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".nav-btn") : null;
      if (!btn) return;
      var n = btn.dataset.nav;
      if (n === "gal") { openGallery(); return; }
      closeGallery();
    });
  })();

  /* ?gal= 딥링크 */
  try {
    var params = new URLSearchParams(location.search);
    var gal = params.get("gal");
    if (gal) setTimeout(function () { openGallery(gal === "1" ? "" : gal); }, 120);
  } catch (e) {}
  /* 2026-12-12(QA H): 이미 열려 있는 페이지에서 #gallery·#gal 로 다시 들어와도 키덜트존을 엽니다. */
  window.addEventListener("hashchange", function () {
    try {
      var h = location.hash;
      if (h === "#gallery" || h === "#gal") { if (window.kdGalOpen) window.kdGalOpen(); }
    } catch (eH) {}
  });

  /* ────────────────────────── 오늘의 핫딜: 카테고리별 + 띠배너 ────────────────────────── */
  var CAT_LABEL = { gacha: "가챠", doll: "인형", lego: "레고", figure: "피규어", card: "카드", pc: "컴퓨터", tablet: "태블릿", decor: "데스크테리어", tv: "TV", game: "게임", book: "만화책" };

  function catMode() {
    try {
      return !usedMode && !window.__kdMapMode && !window.__kdCalMode && activeCat && activeCat !== "hot" && activeCat !== "fav";
    } catch (e) { return false; }
  }
  function bandMode() {
    try {
      var h = document.documentElement.classList;
      // 2026-12-12 사용자 제보(IMG_5418): 지도 탭 검색창 아래에 '오늘의 핫딜' 띠배너가
      // 그대로 남았습니다. 지도·캘린더·찜·키덜트존에서는 띠배너를 띄우지 않고,
      // 교차 노출은 중고 탭에서만 유지합니다.
      if (window.__kdMapMode || window.__kdCalMode) return false;
      if (h.contains("map-mode") || h.contains("cal-mode") || h.contains("gal-mode")) return false;
      if (activeCat === "fav") return false;
      return h.contains("used-mode");
    } catch (e) { return false; }
  }
  function catPool() {
    var all = [];
    try { all = allItems() || []; } catch (e) { all = []; }
    return all.filter(function (it) {
      if (!it || !it.id || !(Number(it.now) > 0)) return false;
      if (!/^https?:\/\//i.test(String(it.thumbUrl || ""))) return false;
      if (String(it.cat || "") !== String(activeCat)) return false;
      if (activeSub && activeSub !== "전체" && it.sub && String(it.sub) !== String(activeSub)) return false;
      // 카테고리 핫딜에도 탭과 같은 오매칭 필터를 적용합니다(2026-12-09).
      // 예: 카드 핫딜 1위에 '포켓몬 리자몽 인형', 피규어 핫딜에 실바니안·다반 카피가 오던 문제.
      return kdCatPoolOk(it, activeCat);
    });
  }
  // 카테고리 핫딜 후보가 그 탭에 올릴 수 있는 상품인지 — 목록과 같은 기준으로 거릅니다.
  function kdCatPoolOk(it, cat) {
    if (!it || !it.id || !(Number(it.now) > 0)) return false;
    if (KD_BAD_HOT.has(String(it.id))) return false;
    // 리뷰 0건으로 확인된 상품·스토어는 카테고리 핫딜 후보에서 뺍니다(2026-12-09).
    if (kdZeroReviewItem(it)) return false;
    if (isBagaziCard(it) || isFakeCheapCardBox(it)) return false;
    var t = String(it.title || "");
    if (!t) return false;
    if (cat === "card") {
      if (isWaferSnackNoise(t)) return false;
      if (CARD_ACC_NOISE_RE.test(t)) return false;
      if (CARD_NOISE_RE.test(t) && !CARD_ACC_OK_RE.test(t)) return false;
    }
    if (cat === "lego" && !isLegoTitle(t, itemMallName(it))) return false;
    // 2026-12-27 사용자 지시: 다른 카테고리 탭으로 전환했을 때 핫딜 줄에 레고가 섞여 보이면 안 됩니다.
    if (cat !== "lego" && isLegoTitle(t, itemMallName(it))) return false;
    if (cat === "book" && !isBookItem(it)) return false;
    if (isToddlerToy(it)) return false;   // 아동용 완구(인형뽑기기계·문제열놀이)는 두 모드 모두 핫딜 후보에서 뺍니다(2026-12-10)
    if (!FEMALE_MODE && (isFemaleOnlyIp(it) || isCopyModelItem(it) || isBrokenTitle(t))) return false;
    if (FEMALE_MODE && femBlockedItem(it, cat)) return false;
    return true;
  }
  // ── 리뷰 수 기반 핫딜 품질 (2026-12-09 사용자 지시) ──────────────────────
  // 몰이 리뷰 수를 내려주면(it.reviews·reviewCount, 또는 에누리 집계 summary '리뷰 N') 리뷰가 많은
  // 상품을 위로 올리고, '리뷰 0건'으로 확인된 상품은 핫딜 줄에서 뺍니다. 리뷰 수를 아예 안 내려주는
  // 몰은 -1(모름)로 두어, 후보가 말라 핫딜 줄이 비는 일이 없게 합니다.
  function kdReviewCount(it) {
    try {
      var o = it || {};
      var keys = ["reviews", "reviewCount", "reviewCnt", "review_count", "revCount"];
      for (var i = 0; i < keys.length; i++) {
        var v = o[keys[i]];
        if (v === undefined || v === null || v === "") continue;
        var n = Number(String(v).replace(/[^0-9.]/g, ""));
        if (isFinite(n)) return Math.max(0, Math.round(n));
      }
      var m = String(o.summary || "").match(/리뷰\s*([\d,]+)/);
      if (m) return Number(String(m[1]).replace(/,/g, "")) || 0;
    } catch (e) {}
    return -1;
  }
  // '리뷰 0건'으로 직접 확인된 영세·신규 스토어(2026-12-09 여성 핫딜 1위 점검에서 확인).
  var KD_ZERO_REVIEW_MALLS = /헬로픽픽|율바구니|헤벤부티크/;
  function kdZeroReviewItem(it) {
    try {
      if (kdReviewCount(it) === 0) return true;
      var names = [];
      if (it && Array.isArray(it.malls)) it.malls.forEach(function (m) { if (m && m.name) names.push(String(m.name)); });
      try { var mn = itemMallName(it); if (mn) names.push(String(mn)); } catch (eMn) {}
      if (it && it.mall) names.push(String(it.mall));
      for (var i = 0; i < names.length; i++) if (KD_ZERO_REVIEW_MALLS.test(names[i])) return true;
    } catch (e) {}
    return false;
  }
  // 리뷰 가산점: 10건 15점 · 100건 28점 · 1,000건 42점(50건 이상 +8).
  // 10건 미만은 사실상 리뷰가 없는 신상품·영세 매물로 보고 뒤로 보내며, 리뷰 0건은 -70.
  function kdReviewBoost(it) {
    var n = kdReviewCount(it);
    if (n < 0) return 0;
    if (n === 0) return -70;
    if (n < 10) return -6;
    return Math.min(Math.log10(n + 1) * 14, 42) + (n >= 50 ? 8 : 0);
  }
  // 데스크매트·장패드는 물량이 많아 카테고리 핫딜 1위를 차지하기 쉬워 후순위로 내립니다(2026-12-09 지시).
  var KD_DROP_DESKMAT_RE = /데스크\s*매트|장패드|마우스\s*패드|데스크\s*패드|책상\s*매트/i;
  function catDropScore(it) {
    var pct = 0;
    try { pct = discountInfo(it).pct || 0; } catch (e) {}
    var s = Math.min(pct, 60) * 1.5;
    try { s += priceBandBonus(Number(it.now) || 0) || 0; } catch (e2) {}
    if (it.hot) s += 6;
    // 리뷰 많은 인기 상품을 먼저, 리뷰 0건으로 확인된 상품은 크게 내립니다(2026-12-09).
    s += kdReviewBoost(it);
    // 카테고리 핫딜도 제휴 링크로 나가는 '진짜 핫딜'만 — 네이버·쿠팡을 먼저(2026-12-09 사용자 지시).
    try { if (kdHasAffiliateMall(it)) s += 34; } catch (eAff) {}
    try { if (kdDealRank(it) >= 3) s += 26; } catch (eAff2) {}
    var t = String(it.title || "");
    if (KD_DROP_DESKMAT_RE.test(t)) s -= 60;
    // 구형 사무용 그래픽카드(GT710·GT730·GT1030·GTX750 등)·DDR3 카드는 카테고리 핫딜에서도 뒤로 보냅니다.
    try { if (KD_OLD_GPU_RE.test(t)) s -= 120; } catch (eGpu) {}
    if (/해외\s*직구|구매\s*대행|병행\s*수입|직수입/i.test(t)) s -= 20;
    // 여성 모드 카드 탭은 포토카드·탑로더·콜렉트북·슬리브 같은 실사용 용품을 먼저 보여 줍니다.
    try {
      if (FEMALE_MODE && activeCat === "card" && /포토카드|탑로더|탑\s*로더|콜렉트북|콜렉트\s*북|슬리브|파샤코레|포카|바인더|덱\s*케이스/i.test(t)) s += 24;
    } catch (eFem) {}
    // 여성 모드 카테고리 핫딜도 치이카와·먼작귀·하치와레·우사기를 먼저 — 2026-12-10 사용자 지시.
    try { if (FEMALE_MODE && /치이카와|ちいかわ|하치와레|우사기|먼작귀|모몬가|모몽가|쿠리만쥬/i.test(t)) s += 30; } catch (eFemC) {}
    return s;
  }
  var _catDropCache = { key: "", n: 0, at: 0, list: [] };
  function catDrops(limit) {
    // 카테고리 핫딜은 2장 이상은 반드시 채웁니다(1장만 나와 오른쪽 절반이 비는 문제 — 2026-12-09).
    var n = Math.max(2, Number(limit) || 5);
    var cacheKey = [activeCat, activeSub, activeSub3, FEMALE_MODE ? 1 : 0, LIVE_ITEMS.length, (LIVE_ITEMS[0] && LIVE_ITEMS[0].id) || "", ITEMS.length, KD_BAD_HOT.size].join("|");
    // 같은 탭을 오가도 다시 정렬하지 않도록 10초만 재사용합니다(늦게 도착한 상품은 곧 반영).
    if (_catDropCache.key === cacheKey && _catDropCache.n === n && (Date.now() - _catDropCache.at) < 10000) return _catDropCache.list;
    var out = [];
    var seen = {};
    var seenTitle = {};
    var seenBuy = {};
    var titleKeys = [];
    var groupN = {};
    // 같은 종류(모니터암·데스크매트·조명·스피커)가 핫딜 줄을 독점하지 않게 종류당 2장까지.
    function dropGroup(t) {
      if (/모니터암|모니터\s*거치대/.test(t)) return "arm";
      if (/데스크\s*매트|장패드|마우스\s*패드|데스크\s*패드/.test(t)) return "mat";
      if (/무드등|조명|램프|스탠드/.test(t)) return "lamp";
      if (/스피커|사운드바|오디오/.test(t)) return "spk";
      return "";
    }
    // 같은 상품의 색상·용량만 다른 중복 카드(예: 옐로우·퍼플·블루 선반)는 한 장만 보여 줍니다.
    function dropKey(t) {
      var s = String(t || "").toLowerCase().replace(/\[[^\]]*\]/g, "");
      s = s.replace(/(옐로우|퍼플|핑크|블루|그린|화이트|블랙|레드|오렌지|베이지|그레이|브라운|민트|네이비|실버|골드|옵션|색상|컬러|\d+\s*(?:개|장|팩|mm))/g, "");
      return s.replace(/[^가-힣a-z0-9]+/g, "").slice(0, 28);
    }
    function push(it) {
      if (!it || !it.id || seen[it.id]) return;
      // 같은 상품이 판매처만 달리해 여러 장 뜨지 않게 — 구매 목적지가 같으면 한 장만(예: 72151 이브이 3장).
      var bk = "";
      try { var bt = dropBuyTarget(it) || {}; bk = String(bt.url || ""); } catch (eB) { bk = ""; }
      if (bk) bk = bk.replace(/^https?:\/\//i, "").replace(/[?&](utm_[^&]*|NaPm=[^&]*)/gi, "").slice(0, 140);
      if (bk && seenBuy[bk]) return;
      var k = dropKey(it.title);
      if (k.length >= 8 && seenTitle[k]) return;
      // 같은 상품명에 배지·옵션만 붙은 중복(예: '로지텍 G705 오로라 컬렉션' / '… (정품)')도 한 장만.
      // 가격까지 같으면 상품군 접미사(에: '주변기기 패키지')만 다른 경우도 한 장만.
      if (k.length >= 10) {
        for (var tk = 0; tk < titleKeys.length; tk++) {
          var other = titleKeys[tk];
          if (other.k.length < 10) continue;
          if (!(other.k.indexOf(k) === 0 || k.indexOf(other.k) === 0)) continue;
          var diff = Math.abs(other.k.length - k.length);
          if (diff <= 4) return;
          if (diff <= 12 && other.now > 0 && Math.abs(other.now - (Number(it.now) || 0)) < 1) return;
        }
      }
      var g = dropGroup(String(it.title || ""));
      if (g && (groupN[g] || 0) >= 2 && out.length >= 2) return;
      seen[it.id] = 1;
      if (bk) seenBuy[bk] = 1;
      if (k.length >= 8) { seenTitle[k] = 1; titleKeys.push({ k: k, now: Number(it.now) || 0 }); }
      if (g) groupN[g] = (groupN[g] || 0) + 1;
      out.push(it);
    }
    var pool = catPool();
    // 공식 제휴 핫딜(NAVER_CONNECT_DROPS / FEM_HOT_AFFILIATE) 중 현재 카테고리에 맞는 상품도 후보에 합칩니다.
    try {
      var affList = (typeof FEMALE_MODE !== "undefined" && FEMALE_MODE && typeof FEM_HOT_AFFILIATE !== "undefined")
        ? FEM_HOT_AFFILIATE
        : (typeof NAVER_CONNECT_DROPS !== "undefined" ? NAVER_CONNECT_DROPS : []);
      for (var ai = 0; ai < affList.length; ai++) {
        var ad = affList[ai];
        // 2026-12-12: 여성 모드 '피규어/인형' 탭에는 인형(cat=doll) 제휴 상품도 넣습니다.
        if (!ad) continue;
        if (!FEMALE_MODE && isFemaleOnlyIp(ad)) continue;
        var adCatOk = String(ad.cat || "") === String(activeCat || "");
        if (!adCatOk && FEMALE_MODE && String(activeCat) === "figure" && String(ad.cat) === "doll") adCatOk = true;
        if (!adCatOk) continue;
        // 2026-12-27: 다른 카테고리 핫딜 줄에 레고가 섞이지 않게 한 번 더 막습니다.
        if (String(activeCat) !== "lego" && kdIsLegoDrop(ad)) continue;
        if (pool.some(function (x) { return x && x.id === ad.id; })) continue;
        pool = pool.concat([{
          id: ad.id, cat: ad.cat, title: ad.title, now: ad.now, orig: ad.orig || ad.now,
          thumbUrl: ad.thumb || "", url: ad.link, reviews: ad.reviews,
          malls: [{ name: ad.mall || "네이버", price: ad.now, url: ad.link, delivery: "무료배송" }]
        }]);
      }
    } catch (eAffPool) {}
    // 판매처·할인 기준으로 등급을 나누고, 등급이 높은 상품부터 채웁니다(2026-12-09).
    // 3 = 네이버·쿠팡 제휴 진짜 핫딜, 2 = 다른 제휴몰 진짜 핫딜, 1 = 제휴(할인 확인 중), 0 = 일반 실상품, -1 = 검색창/에누리 폴백
    var tierOf = function (it) {
      var r = kdDealRank(it);
      if (r === 3) return 3;
      if (r === 2) return 2;
      try { if (kdHasAffiliateMall(it)) return 1; } catch (eT) {}
      try {
        var bu = String((dropBuyTarget(it) || {}).url || "");
        if (/coupang\.com\/np\/search|enuri\.com/i.test(bu)) return -1;
      } catch (eU) {}
      return 0;
    };
    var scored = pool.filter(function (it) { return !KD_BAD_HOT.has(String(it.id)) && !kdZeroReviewItem(it); })
      .map(function (it) { return { it: it, s: catDropScore(it), t: tierOf(it) }; })
      .sort(function (a, b) { return (b.t - a.t) || (b.s - a.s); });
    // 레고 탭: 테이블·호환 블록 같은 비세트 상품은 빼고, 정품 레고 박스 세트(쿠팡·링크프라이스·애드픽)를 앞세웁니다.
    if (String(activeCat) === "lego") {
      try {
        scored = scored.filter(function (x) { return !kdLegoTableNoise(x.it.title); });
        scored.sort(function (a, b) {
          return (kdLegoRailRank(b.it) - kdLegoRailRank(a.it)) || (b.t - a.t) || (b.s - a.s);
        });
        var genuine = scored.filter(function (x) { return kdLegoRailRank(x.it) >= 2; });
        if (genuine.length >= 2) scored = genuine;
      } catch (eLego) {}
    }
    for (var i = 0; i < scored.length && out.length < n; i++) push(scored[i].it);
    if (out.length < 2) {
      // 사진·하위 탭 조건을 풀고 같은 카테고리의 다른 상품(인기·할인순)으로 보충합니다.
      // 하위 탭에 맞는 상품·실사진이 있는 상품을 먼저 놓아, 엉뚱한 상품이 1~2위로 오지 않게 합니다.
      var subTokens = [];
      try {
        if (activeSub && activeSub !== "전체") subTokens = String(activeSub).split(/[\/·,\s]+/).filter(function (t) { return t && t.length > 1; });
      } catch (eTk) { subTokens = []; }
      var all = [];
      try { all = allItems() || []; } catch (eAll) { all = []; }
      var fill = all.filter(function (it) {
        if (!it || !it.id || !(Number(it.now) > 0)) return false;
        if (KD_BAD_HOT.has(String(it.id))) return false;
        if (isBagaziCard(it) || isFakeCheapCardBox(it)) return false;
        if (String(it.cat || "") !== String(activeCat)) return false;
        return kdCatPoolOk(it, activeCat);
      }).map(function (it) {
        var p = 0, pct = 0, bonus = 0;
        try { p = Math.min(Math.max(popRank(it), 0), 140); } catch (eP) { p = 0; }
        try { pct = discountInfo(it).pct || 0; } catch (eD) { pct = 0; }
        try { if (activeSub && activeSub !== "전체" && matchesSub(it, activeCat, activeSub, activeSub3)) bonus += 45; } catch (eMS) {}
        if (subTokens.length) {
          var t = String(it.title || "");
          for (var si = 0; si < subTokens.length; si++) { if (t.indexOf(subTokens[si]) >= 0) { bonus += 25; break; } }
        }
        try { if (hasRealImage(it)) bonus += 300; } catch (eImg) {}
        try { if (kdHasAffiliateMall(it)) bonus += 120; } catch (eAffFill) {}
        return { it: it, s: p + Math.min(pct, 40) * 0.6 + bonus };
      }).sort(function (a, b) { return b.s - a.s; });
      for (var j = 0; j < fill.length && out.length < n; j++) push(fill[j].it);
    }
    if (out.length < 2) {
      // 카테고리 표기가 달라도 들어오는 상품(예: 피규어로 수집된 가챠)까지 넓혀 한 번 더 채웁니다.
      var all2 = [];
      try { all2 = allItems() || []; } catch (eAll2) { all2 = []; }
      var fill2 = all2.filter(function (it) {
        if (!it || !it.id || !(Number(it.now) > 0)) return false;
        if (KD_BAD_HOT.has(String(it.id))) return false;
        if (isBagaziCard(it) || isFakeCheapCardBox(it)) return false;
        if (!kdCatPoolOk(it, activeCat)) return false;
        try { return kdInCat(it, activeCat); } catch (eC) { return false; }
      }).map(function (it) {
        var p = 0;
        try { p = Math.min(Math.max(popRank(it), 0), 140); } catch (eP2) { p = 0; }
        return { it: it, s: p };
      }).sort(function (a, b) { return b.s - a.s; });
      for (var k = 0; k < fill2.length && out.length < n; k++) push(fill2[k].it);
    }
    _catDropCache = { key: cacheKey, n: n, at: Date.now(), list: out };
    return out;
  }
  function topCardHtml(it, idx) {
    var pct = 0;
    try { pct = discountInfo(it).pct || 0; } catch (e) {}
    var buy = {};
    try { buy = dropBuyTarget(it) || {}; } catch (e) { buy = {}; }
    var mall = buy.naver ? "네이버" : (buy.mall || itemMallName(it) || "최저가");
    var buyUrlStr = String(buy.url || "");
    var isSearchOrEnuri = /coupang\.com\/np\/search|enuri\.com/i.test(buyUrlStr);
    var hasGo = /^https?:/i.test(buyUrlStr) && !isSearchOrEnuri;
    var thumb = "";
    try { thumb = makeThumb(it, true); } catch (e) { thumb = ""; }
    return (
      '<div class="top3-card" role="button" tabindex="0" data-cat="' + esc(it.cat || "") + '" data-rank="' + (idx + 1) + '" data-item-id="' + esc(it.id) + '"' +
      ' onclick="openDetail(\'' + String(it.id).replace(/'/g, "\\'") + '\')"' +
      ' onkeydown="if(event.key===\'Enter\'){openDetail(\'' + String(it.id).replace(/'/g, "\\'") + '\')}">' +
      thumb +
      '<div class="top3-meta"><div class="top3-name">' + esc(it.title) + "</div>" +
      '<div class="top3-price">' + (pct > 0 ? '<span class="top3-pct">' + pct + "%</span>" : "") +
      '<span class="top3-now ' + priceSizeClass(it.now) + '">' + fmt(it.now) + "</span></div>" +
      '<div class="top3-foot"><span class="top3-mall">' + esc(mall) + "</span>" +
      "</div></div></div>"
    );
  }
  function renderCatDrops() {
    var rail = document.getElementById("top3Rail");
    if (!rail) return;
    var list = catDrops(5);
    if (!list.length) {
      var emptyHtml = '<div class="kd-hot-empty">' + esc(CAT_LABEL[activeCat] || "이 카테고리") + " 핫딜은 잠시 뒤 다시 확인할게요.</div>";
      // 같은 내용으로 다시 그리지 않습니다(탭 전환 시 깜박임 방지).
      if (rail.innerHTML !== emptyHtml) rail.innerHTML = emptyHtml;
      // 데이터가 늦게 도착했는데 목록 변동 알림을 놓쳤을 수 있으니 2초 간격으로 세 번만 다시 확인합니다.
      retryEmptyCatDrops(activeCat, activeSub, activeSub3, 1);
      return;
    }
    var html = list.map(topCardHtml).join("");
    if (rail.innerHTML !== html) rail.innerHTML = html;
  }
  // 하위 탭을 바꿀 때도 카테고리 핫딜을 새 조건으로 다시 그립니다(예전에는 이전 탭 상품이 남았음).
  window.kdRefreshTopDrop = function () {
    try {
      if (typeof catMode !== "function" || !catMode()) return;
      _catDropCache.at = 0;
      renderCatDrops();
      upgradeCatDropsLater(activeCat, activeSub, activeSub3);
    } catch (e) {}
  };
  // 빈 핫딜 줄은 데이터가 늦게 도착하면 한 번 더 채워 봅니다(최대 3회, 2초 간격).
  function retryEmptyCatDrops(cat, sub, sub3, n) {
    if (n > 3) return;
    setTimeout(function () {
      try {
        if (!catMode() || activeCat !== cat || activeSub !== sub || activeSub3 !== sub3) return;
        var rail = document.getElementById("top3Rail");
        if (!rail || !rail.querySelector(".kd-hot-empty")) return;
        _catDropCache.at = 0;
        if (catDrops(5).length) { renderCatDrops(); return; }
        retryEmptyCatDrops(cat, sub, sub3, n + 1);
      } catch (eRetry) {}
    }, 2000);
  }
  // 카테고리 목록은 몇 초에 걸쳐 도착합니다. 전환 직후 그린 카드가 빈약하면,
  // 1.2초 뒤 한 번만 다시 계산해 더 나은 상품으로 교체합니다(바뀜이 없으면 그리지 않아 깜박임 없음).
  function upgradeCatDropsLater(cat, sub, sub3, round) {
    round = round || 1;
    var tok = (window.__kdCatDropTok = (window.__kdCatDropTok || 0) + 1);
    setTimeout(function () {
      if (window.__kdCatDropTok !== tok) return;
      if (!catMode() || activeCat !== cat || activeSub !== sub || activeSub3 !== sub3) return;
      var rail = document.getElementById("top3Rail");
      if (!rail) return;
      var cur = [].map.call(rail.querySelectorAll(".top3-card"), function (e) { return String(e.getAttribute("data-item-id") || ""); }).join(",");
      _catDropCache.at = 0; // 더 늦게 도착한 상품까지 반영
      var next = catDrops(5);
      var nxt = next.map(function (it) { return String(it.id); }).join(",");
      if (cur !== nxt) rail.innerHTML = next.map(topCardHtml).join("");
      // 아직 사진 없는 카드가 남아 있으면(상품이 덜 도착한 상태) 두 번 더 확인합니다.
      var noImg = 0;
      for (var i = 0; i < next.length; i++) {
        if (!/^https?:\/\//i.test(String(next[i].thumbUrl || ""))) noImg++;
      }
      if (noImg > 0 && round < 3) upgradeCatDropsLater(cat, sub, sub3, round + 1);
    }, round === 1 ? 1200 : 2200);
  }
  function applyTopTitle() {
    var el = document.getElementById("top3Label");
    if (!el) return;
    var want = catMode() ? (CAT_LABEL[activeCat] || "오늘") + " 핫딜" : "오늘의 핫딜";
    if (el.textContent !== want) el.textContent = want;
  }

  // 기존 renderTop3 / applyCatUI 를 감싸서 카테고리 모드만 갈아끼웁니다.
  if (typeof window.renderTop3 === "function") {
    var _rt3 = window.renderTop3;
    window.renderTop3 = function () {
      try { applyTopTitle(); } catch (e) {}
      if (catMode()) {
        try { renderCatDrops(); upgradeCatDropsLater(activeCat, activeSub, activeSub3); renderHotBand(); return; } catch (e) {}
      }
      var r = _rt3.apply(this, arguments);
      try { renderHotBand(); } catch (e) {}
      return r;
    };
  }
  // 카테고리 목록이 늦게 도착하면 핫딜 줄이 '준비 중'으로 남습니다 — 목록이 채워지면 한 번 더 그립니다.
  (function watchCatDrops() {
    var list = document.getElementById("list");
    if (!list) return;
    var tm = null;
    try {
      new MutationObserver(function () {
        if (!catMode()) return;
        var rail = document.getElementById("top3Rail");
        if (!rail) return;
        // 비어 있거나 1장 뿐일 때 다시 그립니다(늦게 도착한 상품으로 2~5장을 채움).
        if (!rail.querySelector(".kd-hot-empty") && rail.querySelectorAll(".top3-card").length >= 2) return;
        if (tm) clearTimeout(tm);
        tm = setTimeout(function () {
          tm = null;
          try { renderTop3(); } catch (e) {}
        }, 260);
      }).observe(list, { childList: true });
    } catch (e) {}
  })();

  if (typeof window.applyCatUI === "function") {
    var _acu = window.applyCatUI;
    window.applyCatUI = function () {
      var r = _acu.apply(this, arguments);
      try {
        var top3 = document.querySelector(".top3-sec");
        var show = !usedMode && !window.__kdMapMode && !window.__kdCalMode && activeCat !== "fav";
        if (top3) top3.style.display = show ? "" : "none";
        if (show) renderTop3();
        renderHotBand();
      } catch (e) {}
      return r;
    };
  }

  // 띠배너: 남·여 모드별로 쿠팡·네이버 제휴 상품 중 가장 인기 있는 딱 1개만 (2026-12-09 사용자 확정)
  function bandDealOf(it) {
    if (!it) return null;
    try {
      var nv = connectLinkOf(it.id);
      if (nv) return { mall: "네이버", url: nv, price: Number(it.now) || 0 };
    } catch (e) {}
    try {
      var u = adUrlFor(it) || "";
      if (/coupang\.com/i.test(u)) return { mall: "쿠팡", url: u, price: Number(it.now) || 0 };
    } catch (e2) {}
    return null;
  }
  function bandScore(it) {
    var s = 0;
    try { s += popRank(it); } catch (e) {}
    try { s += todayDropScore(it) * 0.6; } catch (e2) {}
    return s;
  }
  // 띠배너 1개를 고르는 계산은 전체 상품을 훑기 때문에, 같은 데이터에서는 90초간 결과를 재사용합니다.
  // (documentElement class 변화·4초 타이머·탭 전환마다 다시 정렬해 화면이 버벅이던 원인 — 2026-12-09)
  var _bandPick = { key: "", at: 0, item: null };
  function pickBandItem() {
    var bandKey = [FEMALE_MODE ? 1 : 0, LIVE_ITEMS.length, (LIVE_ITEMS[0] && LIVE_ITEMS[0].id) || "", ITEMS.length].join("|");
    if (_bandPick.key === bandKey && (Date.now() - _bandPick.at) < 90000) return _bandPick.item;
    var res = pickBandItemRaw();
    _bandPick = { key: bandKey, at: Date.now(), item: res };
    return res;
  }
  function pickBandItemRaw() {
    var list = [];
    try { list = allItems() || []; } catch (e) {}
    var cand = (list || []).filter(function (it) {
      if (!it || !it.id || !(Number(it.now) > 0)) return false;
      if (!/^https?:\/\//i.test(String(it.thumbUrl || ""))) return false;
      if (!bandDealOf(it)) return false;                 // 쿠팡·네이버 제휴 상품만
      if (isBagaziCard(it)) return false;                // 해외 카드 박스 바가지 제외
      if (isFakeCheapCardBox(it)) return false;          // 가품 의심 초저가 카드 박스 제외
      if (!FEMALE_MODE && isToddlerToy(it)) return false; // 유아·어린이 완구는 띠배너 제외
      if (FEMALE_MODE && isToddlerToy(it)) return false;   // 여성 모드도 순수 아동용 완구는 띠배너 제외
      var t = String(it.title || "");
      if (KD_OLD_GPU_RE.test(t)) return false;           // 구형 사무용 GPU 제외
      if (FEMALE_MODE) {
        try {
          if (femNoiseTitle(t, "drop")) return false;
          if (FEM_TRANSLATION_JUNK_RE.test(t)) return false;
          if (FEM_MALE_RE.test(t) && !FEM_KEY_RE.test(t)) return false;
        } catch (eF) {}
      }
      return true;
    });
    // 2026-12-10: 실제 판매처 상품 페이지가 있는 상품을 우선 — 쿠팡 검색으로만 떨어지는 상품은
    // 표시 가격(에누리 집계 최저가)과 연결되는 판매처 가격이 다를 수 있습니다.
    var bandReal = cand.filter(function (it) { try { return kdHasRealMall(it); } catch (eR) { return false; } });
    if (bandReal.length) cand = bandReal;
    if (cand.length) {
      // bandScore(안에 popRank 가 있음)도 비교할 때마다 다시 계산하면 느립니다 — 한 번만 계산합니다.
      var scoreOf = {};
      var scored = cand.map(function (it) { var s = 0; try { s = bandScore(it); } catch (eB) { s = 0; } scoreOf[it.id] = s; return it; });
      scored.sort(function (a, b) { return (scoreOf[b.id] || 0) - (scoreOf[a.id] || 0); });
      return scored[0];
    }
    // 실시간 목록이 아직 없을 때(중고·지도·캘린더를 먼저 연 경우)는 오늘의 핫딜 큐레이션에서 1개만 씁니다.
    try {
      var fem = (typeof FEMALE_MODE !== "undefined") && FEMALE_MODE;
      var cur = fem && typeof FEM_HOT_AFFILIATE !== "undefined" && FEM_HOT_AFFILIATE.length
        ? FEM_HOT_AFFILIATE
        : (typeof NAVER_CONNECT_DROPS !== "undefined" ? NAVER_CONNECT_DROPS : []);
      var d = cur && cur[0];
      if (d && d.id) {
        return {
          id: d.id, title: d.title, now: d.now, orig: d.orig,
          thumbUrl: d.thumb, cat: d.cat || "", catLabel: d.mall || "",
          url: d.link, malls: d.link ? [{ name: d.mall || "최저가", price: d.now, url: d.link }] : [],
          history: []
        };
      }
    } catch (e2) {}
    return null;
  }
  function renderHotBand() {
    var band = document.getElementById("kdHotBand");
    if (!band) return;
    var on = bandMode();
    if (!on) { band.classList.remove("on"); band.setAttribute("hidden", ""); return; }
    var it = pickBandItem();
    if (!it) { band.classList.remove("on"); band.setAttribute("hidden", ""); return; }
    var pct = 0;
    try { pct = discountInfo(it).pct || 0; } catch (e) {}
    var nameEl = document.getElementById("kdHotBandName");
    var priceEl = document.getElementById("kdHotBandPrice");
    if (nameEl) nameEl.textContent = it.title;
    if (priceEl) priceEl.innerHTML = (pct > 0 ? '<span class="hb-pct">' + pct + "%</span>" : "") + fmt(it.now);
    band.setAttribute("data-pid", it.id);
    KDG.bandItem = it;
    band.classList.add("on");
    band.removeAttribute("hidden");
  }
  window.kdRenderHotBand = renderHotBand;

  (function wireBand() {
    var band = document.getElementById("kdHotBand");
    if (band) {
      band.addEventListener("click", function () {
        var pid = band.getAttribute("data-pid");
        if (!pid) return;
        try {
          if (!findItem(pid) && KDG.bandItem) rememberItem(KDG.bandItem);
          openDetail(pid);
        } catch (e) {}
      });
    }
    try {
      new MutationObserver(function () {
        try { renderHotBand(); } catch (e) {}
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    } catch (e) {}
    try { setInterval(renderHotBand, 4000); } catch (e) {}
  })();

  /* ────────────────────────── 가격 한 줄 훅 ────────────────────────── */
  window.kdDiffLine = function (it) {
    if (!it) return "";
    // 어떤 경로로 들어온 값이든 정가를 넘는 차이 문장은 만들지 않습니다(2026-12-12 QA 버그 1).
    try { kdSanePrices(it); } catch (eSane) {}
    var now = Number(it.now) || 0;
    if (!now) return "";
    // '몰 평균'은 실제 판매처 목록(2곳 이상)을 확인했을 때만, '어제보다'는 진짜 시계열(7일 이상)이 있을 때만
    // 말합니다. 에누리 카드의 highPrice·중간값을 평균·어제가로 쓰면 정가를 넘는 문장이 만들어집니다(2026-12-12 QA 버그 1).
    // '몰 중앙값'은 실제 판매처 목록(2곳 이상)을 확인했을 때만, '어제보다'는 진짜 시계열(7일 이상)이 있을 때만
    // 말합니다. 에누리 카드의 highPrice 중간값을 '몰 평균'이라고 쓰면 정가를 넘는 문장이 만들어집니다(2026-12-12 QA 버그 1).
    var stats = null;
    try { stats = priceStats(it); } catch (eSt) {}
    var hasMalls = !!(stats && stats.source === "malls" && stats.count >= 2);
    var hasSeries = Array.isArray(it.history) && it.history.length >= 7;
    var avg = hasMalls ? Number(stats.median) || 0 : 0;
    var orig = Number(it.orig) || 0;
    var hist = hasSeries ? Number(it.history[0]) || 0 : 0;
    var gap = 0, text = "";
    if (avg > now * 1.015 && avg - now >= 1000) { gap = avg - now; text = "몰 중앙값보다 " + fmt(gap) + " 쌈"; }
    else if (hist > now && hist - now >= 1000) { gap = hist - now; text = "어제보다 " + fmt(gap) + " 내렸어요"; }
    else if (orig > now * 1.05 && orig - now >= 2000) {
      gap = orig - now;
      // 에누리 카드의 orig 는 '정가'가 아니라 가장 비싼 판매처 가격입니다. 그대로 '정가'라고 쓰면
      // 정가를 넘는 할인처럼 읽히므로 문구를 나눕니다(2026-12-12 QA 버그 1).
      text = (String(it.source || "") === "enuri" ? "판매처 최고가보다 " : "정가보다 ") + fmt(gap) + " 쌈";
    }
    if (!text) return "";
    return '<div class="kd-diff">' + esc(text) + "</div>";
  };

  /* ────────────────────────── 카테고리 탭 sticky 기준값 ────────────────────────── */
  (function stickyTop() {
    var topbar = document.querySelector(".topbar");
    if (!topbar) return;
    var controls = document.querySelector(".controls");
    var last = -1;
    function sync() {
      try {
        var h = Math.round(topbar.getBoundingClientRect().height) || 0;
        if (h < 0) h = 0;
        if (h === last) return;
        last = h;
        document.documentElement.style.setProperty("--kd-topbar-h", h + "px");
        // iOS 사파리는 URL바가 접히는 동안 sticky 기준이 잠깐 어긋나 탭이 헤더에 가립니다.
        // 기준값을 직접 넣어 항상 헤더 바로 아래에 붙게 합니다.
        if (controls) controls.style.top = h + "px";
      } catch (e) {}
    }
    sync();
    try {
      new ResizeObserver(sync).observe(topbar);
    } catch (e) {
      window.addEventListener("resize", sync, { passive: true });
    }
    // 카테고리·소분류 바(.controls)의 실제 높이를 --kd-controls-h 로 내보냅니다.
    // 정렬바(.list-meta)가 그 바로 아래에 붙어(2026-12-10 IMG_5349) 반쯤 잘리지 않게 하기 위함입니다.
    var lastCH = -1;
    function syncControls() {
      try {
        if (!controls) return;
        var ch = Math.round(controls.getBoundingClientRect().height) || 0;
        if (ch === lastCH) return;
        lastCH = ch;
        document.documentElement.style.setProperty("--kd-controls-h", ch + "px");
      } catch (e2) {}
    }
    syncControls();
    if (controls) {
      try { new ResizeObserver(syncControls).observe(controls); } catch (e3) {}
      document.addEventListener("click", function () { syncControls(); setTimeout(syncControls, 80); setTimeout(syncControls, 500); }, true);
      setTimeout(syncControls, 700);
      setTimeout(syncControls, 2200);
    }
    // 스크롤·모멘텀 중에도 헤더 높이가 달라지면(띄배너 표시·URL바 접힘) 바로 다시 맞춥니다.
    var raf = 0;
    function onScroll() {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; sync(); });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("orientationchange", function () { setTimeout(sync, 260); });
    document.addEventListener("click", function () { sync(); setTimeout(sync, 60); setTimeout(sync, 420); }, true);
    setTimeout(sync, 700);
    setTimeout(sync, 2200);
  })();

  /* ────────────────────────── 모바일 뒤로가기로 모달 닫기 ────────────────────────── */
  (function wireBack() {
    var IDS = ["detailModal", "cmpModal", "meModal", "kdCalSheet", "kdShareSheet", "usedDetailModal", "usedCmpModal"];
    var open = {};
    var pushed = false;
    function anyOpen() {
      for (var i = 0; i < IDS.length; i++) if (open[IDS[i]]) return true;
      return false;
    }
    function closeAll() {
      for (var i = IDS.length - 1; i >= 0; i--) {
        var m = document.getElementById(IDS[i]);
        if (m && m.classList.contains("open")) m.classList.remove("open");
      }
    }
    function sync() {
      if (anyOpen() && !pushed) {
        pushed = true;
        try { history.pushState({ kdModal: 1 }, ""); } catch (e) {}
      } else if (!anyOpen() && pushed) {
        pushed = false;
        try { history.back(); } catch (e) {}
      }
    }
    window.addEventListener("popstate", function () {
      if (!anyOpen()) return;
      pushed = false; // back 이 이미 일어났으니 다시 back 을 부르지 않습니다.
      closeAll();
    });
    IDS.forEach(function (id) {
      var m = document.getElementById(id);
      if (!m) return;
      open[id] = m.classList.contains("open");
      try {
        new MutationObserver(function () {
          var isOpen = m.classList.contains("open");
          if (isOpen === open[id]) return;
          open[id] = isOpen;
          sync();
        }).observe(m, { attributes: true, attributeFilter: ["class"] });
      } catch (e) {}
    });
  })();
})();
