
(() => {
  const SB_URL = "https://zqtiqbtirylxhertjqlg.supabase.co";
  const SB_KEY = "sb_publishable_vcaf4lrwNEiCfXQf7NkZcQ__6vF2u74";
  const SESS_KEY = "kd_sb_session";
  const KEEP_KEY = "kd_keep_login";   // '0'이면 이 탭에서만 로그인 유지(sessionStorage)
  window.sbUser = null;
  let sbToken = "";

  // 로그인 상태 유지(기본 체크) — 체크 시 localStorage, 해제 시 sessionStorage에만 세션을 둡니다.
  function kdKeepLogin() { try { return localStorage.getItem(KEEP_KEY) !== "0"; } catch (e) { return true; } }
  function kdSaveSession(obj) {
    var raw = JSON.stringify(obj);
    try { localStorage.removeItem(SESS_KEY); } catch (e) {}
    try { sessionStorage.removeItem(SESS_KEY); } catch (e) {}
    try {
      (kdKeepLogin() ? localStorage : sessionStorage).setItem(SESS_KEY, raw);
    } catch (e) {
      // 시크릿 모드·앱 웹뷰처럼 저장소 쓰기가 막힌 경우 이 탭에서만 유지되게 폴백
      try { sessionStorage.setItem(SESS_KEY, raw); } catch (e2) {
        try { localStorage.setItem(SESS_KEY, raw); } catch (e3) {}
      }
    }
  }
  function kdReadSession() {
    try {
      return JSON.parse(localStorage.getItem(SESS_KEY) || sessionStorage.getItem(SESS_KEY) || "null");
    } catch (e) { return null; }
  }
  function kdClearSession() {
    try { localStorage.removeItem(SESS_KEY); sessionStorage.removeItem(SESS_KEY); } catch (e) {}
  }

  function updateAuthHead() {
    const label = document.getElementById("navMeLabel");
    const uname = window.sbUser
      ? String(window.sbUsername || (window.sbUser.user_metadata && window.sbUser.user_metadata.username) || (window.sbUser.email || "").split("@")[0] || "내 정보").slice(0, 8)
      : "로그인";
    if (label) label.textContent = uname;
    const btn = document.getElementById("authHeadBtn");
    if (btn) btn.textContent = uname;
    if (typeof window.renderMeBody === "function") {
      const m = document.getElementById("meModal");
      if (m && m.classList.contains("open")) window.renderMeBody();
    }
  }

  async function sbFetch(path, opts = {}) {
    const headers = Object.assign({
      "apikey": SB_KEY,
      "Content-Type": "application/json"
    }, opts.headers || {});
    if (sbToken) headers["Authorization"] = "Bearer " + sbToken;
    const r = await fetch(SB_URL + path, Object.assign({}, opts, { headers }));
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch {}
    if (!r.ok) throw new Error((data && (data.error_description || data.msg || data.message)) || ("HTTP " + r.status));
    return data;
  }
  // 장식장 자랑 등 다른 스크립트에서도 같은 세션으로 Supabase를 부를 수 있게 노출합니다.
  window.sbFetch = sbFetch;

  async function pullUserData() {
    if (!window.sbUser || !sbToken) return;
    try {
      const profs = await sbFetch(`/rest/v1/user_profiles?user_id=eq.${window.sbUser.id}&select=username`);
      if (Array.isArray(profs) && profs[0] && profs[0].username) {
        window.sbUsername = profs[0].username;
        updateAuthHead();
      }
      const favs = await sbFetch("/rest/v1/user_favorites?select=*");
      if (Array.isArray(favs)) {
        favs.forEach(f => {
          if (!f || !f.item_id) return;
          const id = String(f.item_id);
          localStorage.setItem("kd_fav_" + id, "1");
          // 서버에 저장된 제목·가격·이미지·링크 스냅샷을 복원해 새로고침 후에도 카드가 남게 한다.
          if (!getMetaItem(id) && (f.title || f.price)) {
            const snap = {
              id,
              cat: String(id).startsWith("live-") ? "live" : "live",
              catLabel: "찜한 상품",
              title: String(f.title || ""),
              now: Number(f.price) || 0,
              orig: Number(f.price) || 0,
              low: Number(f.price) || 0,
              high: Number(f.price) || 0,
              avg: Number(f.price) || 0,
              thumbUrl: f.image || "",
              url: f.url || "",
              sourceUrl: f.url || ""
            };
            if (snap.title) {
              try { localStorage.setItem("kd_item_meta_" + id, JSON.stringify(snap)); } catch {}
            }
          }
        });
      }
      const alerts = await sbFetch("/rest/v1/price_alerts?select=*");
      if (Array.isArray(alerts)) {
        alerts.forEach(a => {
          if (!a || !a.item_id) return;
          const id = String(a.item_id);
          localStorage.setItem("kd_target_" + id, String(a.target_price));
          if (!getMetaItem(id) && a.title) {
            const p = Number(a.current_price) || 0;
            const snap = {
              id, cat: "live", catLabel: "목표가 알림",
              title: String(a.title || ""), now: p, orig: p, low: p, high: p, avg: p,
              thumbUrl: "", url: a.url || "", sourceUrl: a.url || ""
            };
            try { localStorage.setItem("kd_item_meta_" + id, JSON.stringify(snap)); } catch {}
          }
        });
      }
      if (typeof render === "function") render();
      if (typeof renderAlertUI === "function") renderAlertUI();
      renderNavBadges();
    } catch {}
  }

  window.sbSyncFav = async function(id, isAdding) {
    if (!window.sbUser || !sbToken) return;
    const it = (typeof findItem === "function" ? findItem(id) : null) || getMetaItem(id) || {};
    try {
      if (isAdding) {
        await sbFetch("/rest/v1/user_favorites?on_conflict=user_id,item_id", {
          method: "POST",
          headers: { "Prefer": "resolution=merge-duplicates" },
          body: JSON.stringify({
            user_id: window.sbUser.id,
            item_id: String(id),
            title: it.title || "",
            price: Number(it.now) || 0,
            image: it.thumbUrl || it.img || "",
            url: it.sourceUrl || it.url || ""
          })
        });
      } else {
        await sbFetch(`/rest/v1/user_favorites?user_id=eq.${window.sbUser.id}&item_id=eq.${encodeURIComponent(id)}`, {
          method: "DELETE"
        });
      }
    } catch {}
  };

  window.sbSyncAlert = async function(id, targetPrice) {
    if (!window.sbUser || !sbToken) return;
    const it = (typeof findItem === "function" ? findItem(id) : null) || getMetaItem(id) || {};
    try {
      await sbFetch("/rest/v1/price_alerts?on_conflict=user_id,item_id", {
        method: "POST",
        headers: { "Prefer": "resolution=merge-duplicates" },
        body: JSON.stringify({
          user_id: window.sbUser.id,
          user_email: window.sbUser.email || "",
          item_id: String(id),
          title: it.title || "",
          target_price: Number(targetPrice) || 0,
          current_price: Number(it.now) || 0,
          url: it.sourceUrl || it.url || "",
          notified: false
        })
      });
    } catch {}
  };

  async function initSession() {
    // 카카오 로그인 왕복 오류 안내(?auth_error=) — 한 번 띄우고 주소에서 지운다
    try {
      var qs0 = new URLSearchParams(location.search);
      var authErr = qs0.get("auth_error");
      if (authErr) {
        var errMsg = String(authErr).slice(0, 120);
        setTimeout(function () { try { if (typeof showToast === "function") showToast(errMsg); } catch (e) {} }, 500);
        qs0.delete("auth_error");
        var rest = qs0.toString();
        history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + (location.hash || ""));
      }
    } catch (e) {}
    if (location.hash && location.hash.includes("access_token=")) {
      const params = new URLSearchParams(location.hash.slice(1));
      const at = params.get("access_token");
      const rt = params.get("refresh_token");
      if (at) {
        kdSaveSession({ access_token: at, refresh_token: rt });
        history.replaceState(null, "", location.pathname + location.search);
      }
    }
    try {
      const saved = kdReadSession();
      if (saved && saved.access_token) {
        sbToken = saved.access_token;
        const user = await sbFetch("/auth/v1/user");
        if (user && user.id) {
          window.sbUser = user;
          updateAuthHead();
          pullUserData();
          return;
        }
      }
    } catch {
      kdClearSession();
      sbToken = "";
      window.sbUser = null;
    }
    updateAuthHead();
  }

  // 우리 웹 도메인은 '웹', 그 밖의(앱이 띄우는) 화면만 '미니앱'으로 봅니다.
  // (예전 조건은 kidultdrop.com을 미니앱으로 오판해 관리자 메뉴가 비로그인 방문자에게도 보였습니다.)
  const KD_WEB_HOSTS = ["kidultdrop.com", "www.kidultdrop.com", "kidultdrop.pages.dev", "kidultdrop-kr.vercel.app", "kidultdrop-kr-lake.vercel.app", "localhost", "127.0.0.1"];
  const isWebOrigin = location.protocol === "file:" ||
    KD_WEB_HOSTS.indexOf(String(location.hostname || "").toLowerCase()) >= 0 ||
    /\.(pages\.dev|vercel\.app|github\.io|netlify\.app)$/i.test(String(location.hostname || ""));
  const isMiniApp = !isWebOrigin;
  const WEB_URL = "https://kidultdrop.com";
  // 2026-12-10: 로그인 모달 상단에 '?' 박스로 깨져 나오던 아이콘(로고 이미지 로드 실패)을
  // 자체 SVG 알림(종) 심볼로 교체 — 남성 모드 블루 / 여성 모드 핑크(--cta)에 자동 연동됩니다.
  const KD_MARK = '<img class="auth-logo-img" src="/assets/logo-round-180.png?v=20261210-2" alt="키덜트드롭" width="58" height="58" decoding="async" />';
  // 카카오 공식 검정 말풍선 · 구글 공식 4색 G — 기본 이모지·단색 글자를 벡터 로고로 교체(2026-12-10).
  const KD_IC_KAKAO = '<span class="auth-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="#191919" d="M12 3.9c-4.97 0-9 3.13-9 6.99 0 2.44 1.63 4.59 4.1 5.85-.18.63-.66 2.36-.75 2.73-.12.47.17.46.36.34.15-.1 2.06-1.4 2.9-1.97.77.11 1.57.17 2.39.17 4.97 0 9-3.13 9-6.99S16.97 3.9 12 3.9Z"/></svg></span>';
  const KD_IC_GOOGLE = '<span class="auth-ic" aria-hidden="true"><svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65Z"/><path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.6.28-3.14.76-4.59l-7.97-6.19A23.94 23.94 0 0 0 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg></span>';

  // 3초 간편로그인 셸: KD 로고 · 타이틀 · 카카오/구글 풀와이드 버튼
  function authShell(opts) {
    const o = opts || {};
    return `
      <div class="auth-brand">
        <div class="auth-logo">${KD_MARK}</div>
        <h2 class="auth-title">로그인하고 최저가 알림 받기</h2>
        <p class="auth-desc">찜한 상품과 목표 가격을 저장해 두면<br/>가격이 떨어질 때 가장 먼저 알려 드려요.</p>
      </div>
      <div class="auth-social">
        <a class="auth-btn kakao" href="${o.kakaoHref || "#"}" data-auth="kakao"${o.blank ? ' target="_blank" rel="noopener"' : ''}>${KD_IC_KAKAO} 카카오로 3초 만에 시작하기</a>
        <a class="auth-btn google" href="${o.googleHref || "#"}" data-auth="google"${o.blank ? ' target="_blank" rel="noopener"' : ''}>${KD_IC_GOOGLE} Google로 계속하기</a>
      </div>
      <p class="auth-hint">시크릿 모드에서는 카톡 앱 전환이 막힐 수 있어요. 카카오계정 직접 입력 또는 Google 로그인을 이용해 주세요.</p>
      ${o.note ? `<p class="auth-note">${o.note}</p>` : ""}
      ${o.after || ""}
      <p class="auth-terms">로그인하면 찜·목표가 알림이 계정에 저장되고 다른 기기에서도 이어집니다.</p>
      <button type="button" class="adp-authlink" onclick="document.getElementById('authBg').classList.remove('open');openAdModal()">사장님이신가요? <b>광고 · 배너 · 입점 문의</b> ›</button>
    `;
  }
  window.openAuthModal = function() {
    const bg = document.getElementById("authBg");
    const body = document.getElementById("authBody");
    if (isMiniApp) {
      body.innerHTML = authShell({
        kakaoHref: WEB_URL,
        googleHref: WEB_URL,
        blank: true,
        note: "앱 화면에서는 보안 정책상 로그인이 제한돼요. 버튼을 누르면 사파리 웹 버전이 열리고, 거기서 로그인하면 찜·알림이 그대로 이어집니다.",
        after: `<div class="auth-more"><a href="${WEB_URL}" target="_blank" rel="noopener" style="color:var(--muted);font-size:12px;font-weight:600;text-decoration:underline;">웹 버전에서 이어서 로그인하기 ›</a></div>`
      });
      bg.classList.add("open");
      return;
    }
    if (window.sbUser) {
      body.innerHTML = `
        <div class="auth-brand">
          <div class="auth-logo">${KD_MARK}</div>
          <h2 class="auth-title">이미 로그인되어 있어요</h2>
          <p class="auth-desc">찜과 목표가 알림이 계정에 저장되어 있어요.</p>
        </div>
        <div class="whybuy" style="margin-bottom:10px;">
          <div class="whybuy-row"><span>로그인 계정</span><strong style="font-size:12.5px;word-break:break-all;">${esc(window.sbUser.email || "")}</strong></div>
          <div class="whybuy-row"><span>닉네임</span><span style="display:inline-flex;align-items:center;gap:8px;">
            <strong style="font-size:12.5px;">${esc((window.sbUser.user_metadata && (window.sbUser.user_metadata.nickname || window.sbUser.user_metadata.username)) || window.sbUsername || "설정 안 함")}</strong>
            <button type="button" id="sbNickBtn" style="border:1px solid var(--line);background:var(--surface);color:var(--text);font-family:inherit;font-size:11px;font-weight:700;border-radius:8px;padding:4px 8px;cursor:pointer;">변경</button>
          </span></div>
          <div class="whybuy-row"><span>동기화</span><strong style="font-size:12px;color:var(--green);">찜 · 목표가 알림 켜짐</strong></div>
        </div>
        <button type="button" id="sbLogoutBtn" class="auth-btn" style="height:48px;font-weight:700;color:var(--muted);">로그아웃</button>
        <button type="button" class="adp-authlink" onclick="document.getElementById('authBg').classList.remove('open');openAdModal()">사장님이신가요? <b>광고 · 배너 · 입점 문의</b> ›</button>
      `;
      const nickBtn = document.getElementById("sbNickBtn");
      if (nickBtn) nickBtn.onclick = async () => {
        const cur = (window.sbUser.user_metadata && (window.sbUser.user_metadata.nickname || window.sbUser.user_metadata.username)) || window.sbUsername || "";
        const next = window.prompt("키덜트존에 표시할 닉네임을 정해 주세요 (2~12자)", cur);
        if (next == null) return;
        const nick = String(next).trim().slice(0, 12);
        if (nick.length < 2) return showToast("닉네임은 2자 이상으로 정해 주세요");
        try {
          if (window.sbFetch) {
            await window.sbFetch("/auth/v1/user", { method: "PUT", body: JSON.stringify({ data: { nickname: nick } }) });
            window.sbUser.user_metadata = Object.assign({}, window.sbUser.user_metadata || {}, { nickname: nick });
          }
          try { localStorage.setItem("kd_gal_nick", nick); } catch (e) {}
          if (typeof showToast === "function") showToast("닉네임을 저장했습니다: " + nick);
          nickBtn.parentElement.querySelector("strong").textContent = nick;
        } catch (e) {
          if (typeof showToast === "function") showToast("닉네임 저장에 실패했어요: " + (e.message || ""));
        }
      };
      document.getElementById("sbLogoutBtn").onclick = () => {
        kdClearSession();
        sbToken = "";
        window.sbUser = null;
        updateAuthHead();
        bg.classList.remove("open");
        if (typeof showToast === "function") showToast("로그아웃되었습니다");
      };
    } else {
      let authMode = "login";
      const renderAuthForm = () => {
        const isSignup = authMode === "signup";
        body.innerHTML = `
          <div class="auth-brand">
            <div class="auth-logo">${KD_MARK}</div>
            <h2 class="auth-title">로그인하고 최저가 알림 받기</h2>
            <p class="auth-desc">찜한 상품과 목표 가격을 저장해 두면<br/>가격이 떨어질 때 가장 먼저 알려 드려요.</p>
          </div>
          <div class="auth-social">
            <button type="button" id="sbKakaoBtn" class="auth-btn kakao">${KD_IC_KAKAO} 카카오로 3초 만에 시작하기</button>
            <button type="button" id="sbGoogleBtn" class="auth-btn google">${KD_IC_GOOGLE} Google로 계속하기</button>
          </div>
          <p class="auth-hint">시크릿 모드에서는 카톡 앱 전환이 막힐 수 있어요. 카카오계정 직접 입력 또는 Google 로그인을 이용해 주세요.</p>
          <div class="auth-more"><button type="button" id="authToggle">아이디 · 이메일로 로그인 ›</button></div>
          <div class="auth-form" id="authForm">
            <div class="auth-tabs">
              <button type="button" id="tabLogin" class="${!isSignup ? 'on' : ''}">로그인</button>
              <button type="button" id="tabSignup" class="${isSignup ? 'on' : ''}">회원가입</button>
            </div>
            ${isSignup ? `<input id="sbUser" type="text" autocomplete="username" placeholder="아이디 (영문·숫자 3~20자)" />` : ''}
            <input id="sbEmail" type="${isSignup ? 'email' : 'text'}" autocomplete="${isSignup ? 'email' : 'username'}" placeholder="${isSignup ? '이메일 주소 (알림·비밀번호 찾기용)' : '아이디 또는 이메일'}" />
            <input id="sbPass" type="password" autocomplete="${isSignup ? 'new-password' : 'current-password'}" placeholder="비밀번호 (6자 이상)" />
            ${isSignup ? `<input id="sbPass2" type="password" autocomplete="new-password" placeholder="비밀번호 재확인" />` : ''}
            ${!isSignup ? `<label class="auth-keep" for="sbKeepLogin"><input type="checkbox" id="sbKeepLogin" ${kdKeepLogin() ? 'checked' : ''}/><span>로그인 상태 유지</span></label>` : ''}
            <div id="sbMsg" class="auth-msg"></div>
            <button type="button" id="sbSubmitBtn" class="auth-submit">${isSignup ? '가입하기' : '로그인'}</button>
            <div class="auth-mini">
              <button type="button" id="sbMagicBtn">비번 없이 메일로 로그인</button>
              <button type="button" id="sbResetBtn">비밀번호 찾기</button>
            </div>
          </div>
          <p class="auth-terms">로그인하면 찜·목표가 알림이 계정에 저장되고 다른 기기에서도 이어집니다.</p>
          <button type="button" class="adp-authlink" onclick="document.getElementById('authBg').classList.remove('open');openAdModal()">사장님이신가요? <b>광고 · 배너 · 입점 문의</b> ›</button>
        `;
        const formEl = document.getElementById("authForm");
        const toggleEl = document.getElementById("authToggle");
        if (window.__kdAuthFormOpen && formEl) formEl.classList.add("open");
        if (toggleEl) toggleEl.onclick = () => {
          const open = formEl.classList.toggle("open");
          window.__kdAuthFormOpen = open;
          toggleEl.textContent = open ? "간편로그인으로 돌아가기 ›" : "아이디 · 이메일로 로그인 ›";
          if (open) setTimeout(() => { const e = document.getElementById("sbEmail"); if (e) e.focus(); }, 280);
        };
        if (window.__kdAuthFormOpen && toggleEl) toggleEl.textContent = "간편로그인으로 돌아가기 ›";
        const keepEl = document.getElementById("sbKeepLogin");
        if (keepEl) keepEl.onchange = () => { try { localStorage.setItem(KEEP_KEY, keepEl.checked ? "1" : "0"); } catch (e) {} };
        document.getElementById("tabLogin").onclick = () => { authMode = "login"; renderAuthForm(); };
        document.getElementById("tabSignup").onclick = () => { authMode = "signup"; renderAuthForm(); };
        const startOAuth = (provider) => {
          if (provider === "kakao") {
            // 카카오 콜백은 vercel.app과 pages.dev 양쪽에 있으므로 같은 호스트로 받고, 그 외 호스트는 메인 도메인을 씁니다.
            const sameHost = location.hostname.includes("vercel.app") || /\.pages\.dev$/.test(location.hostname) || location.hostname === "kidultdrop.com" || location.hostname === "www.kidultdrop.com";
            const cbHost = sameHost ? location.origin : WEB_URL;
            const cb = encodeURIComponent(cbHost + "/api/kakao-callback");
            const st = encodeURIComponent(location.origin + location.pathname);
            location.href = `https://kauth.kakao.com/oauth/authorize?client_id=c0b0a3946980ec7596087f7c6ca7b7bb&redirect_uri=${cb}&state=${st}&response_type=code&scope=profile_nickname`;
            return;
          }
          const redir = encodeURIComponent(location.origin + location.pathname);
          location.href = `${SB_URL}/auth/v1/authorize?provider=${provider}&redirect_to=${redir}`;
        };
        document.getElementById("sbKakaoBtn").onclick = () => startOAuth("kakao");
        document.getElementById("sbGoogleBtn").onclick = () => startOAuth("google");
        const msgEl = document.getElementById("sbMsg");
        const getCreds = () => ({
          username: (document.getElementById("sbUser")?.value || "").trim().toLowerCase(),
          identifier: document.getElementById("sbEmail").value.trim(),
          password: document.getElementById("sbPass").value,
          password2: document.getElementById("sbPass2")?.value || ""
        });
        async function resolveEmail(identifier) {
          if (identifier.includes("@")) return identifier;
          const rows = await sbFetch(`/rest/v1/user_profiles?username=eq.${encodeURIComponent(identifier.toLowerCase())}&select=email`);
          if (Array.isArray(rows) && rows[0] && rows[0].email) return rows[0].email;
          throw new Error("등록되지 않은 아이디입니다.");
        }
        document.getElementById("sbSubmitBtn").onclick = async () => {
          const { username, identifier, password, password2 } = getCreds();
          msgEl.style.color = "var(--accent)";
          if (isSignup) {
            if (!/^[a-z0-9_]{3,20}$/.test(username)) { msgEl.textContent = "아이디는 영문 소문자·숫자·밑줄(_) 3~20자로 입력해 주세요."; return; }
            if (!identifier || !identifier.includes("@")) { msgEl.textContent = "올바른 이메일 주소를 입력해 주세요."; return; }
            if (password.length < 6) { msgEl.textContent = "비밀번호는 6자 이상 입력해 주세요."; return; }
            if (password !== password2) { msgEl.textContent = "비밀번호가 서로 일치하지 않습니다."; return; }
            msgEl.textContent = "가입 중...";
            try {
              const dup = await sbFetch(`/rest/v1/user_profiles?username=eq.${encodeURIComponent(username)}&select=username`);
              if (Array.isArray(dup) && dup.length > 0) { msgEl.textContent = "이미 사용 중인 아이디입니다."; return; }
              const d = await sbFetch("/auth/v1/signup", {
                method: "POST",
                body: JSON.stringify({ email: identifier, password, data: { username } })
              });
              if (d && d.access_token) {
                kdSaveSession({ access_token: d.access_token, refresh_token: d.refresh_token });
                sbToken = d.access_token;
                window.sbUser = d.user;
                window.sbUsername = username;
                await sbFetch("/rest/v1/user_profiles", {
                  method: "POST",
                  headers: { "Prefer": "resolution=merge-duplicates" },
                  body: JSON.stringify({ user_id: d.user.id, username, email: identifier })
                }).catch(() => {});
                updateAuthHead();
                bg.classList.remove("open");
                if (typeof showToast === "function") showToast(`${username}님, 가입과 로그인이 완료되었습니다.`);
              } else {
                msgEl.style.color = "var(--green)";
                msgEl.textContent = "인증 메일을 보냈습니다. 메일함에서 확인 링크를 눌러 주세요.";
              }
            } catch (e) { msgEl.textContent = "가입 실패: " + e.message; }
          } else {
            if (!identifier) { msgEl.textContent = "아이디 또는 이메일을 입력해 주세요."; return; }
            if (password.length < 6) { msgEl.textContent = "비밀번호는 6자 이상 입력해 주세요."; return; }
            msgEl.textContent = "로그인 중...";
            try {
              const loginEmail = await resolveEmail(identifier);
              const d = await sbFetch("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email: loginEmail, password }) });
              kdSaveSession({ access_token: d.access_token, refresh_token: d.refresh_token });
              sbToken = d.access_token;
              window.sbUser = d.user;
              if (!identifier.includes("@")) window.sbUsername = identifier.toLowerCase();
              updateAuthHead();
              await pullUserData();
              bg.classList.remove("open");
              if (typeof showToast === "function") showToast("로그인이 완료되었습니다. 찜과 알림이 동기화됩니다.");
            } catch (e) { msgEl.textContent = e.message.includes("아이디") ? e.message : "아이디/이메일 또는 비밀번호를 확인해 주세요."; }
          }
        };
        document.getElementById("sbMagicBtn").onclick = async () => {
          const { identifier } = getCreds();
          if (!identifier) { msgEl.textContent = "아이디 또는 이메일을 먼저 입력해 주세요."; return; }
          msgEl.textContent = "메일 보내는 중...";
          try {
            const loginEmail = await resolveEmail(identifier);
            await sbFetch("/auth/v1/otp", { method: "POST", body: JSON.stringify({ email: loginEmail, create_user: true }) });
            msgEl.style.color = "var(--green)";
            msgEl.textContent = "메일로 로그인 링크를 보냈습니다. 메일함에서 누르시면 바로 로그인됩니다.";
          } catch (e) { msgEl.textContent = "전송 실패: " + e.message; }
        };
        document.getElementById("sbResetBtn").onclick = async () => {
          const { identifier } = getCreds();
          if (!identifier) { msgEl.textContent = "비밀번호를 찾을 아이디 또는 이메일을 입력해 주세요."; return; }
          msgEl.textContent = "재설정 메일 보내는 중...";
          try {
            const loginEmail = await resolveEmail(identifier);
            await sbFetch("/auth/v1/recover", { method: "POST", body: JSON.stringify({ email: loginEmail }) });
            msgEl.style.color = "var(--green)";
            msgEl.textContent = "비밀번호 재설정 메일을 보냈습니다. 메일함을 확인해 주세요.";
          } catch (e) { msgEl.textContent = "전송 실패: " + e.message; }
        };
      };
            renderAuthForm();
    }
    bg.classList.add("open");
  };

  window.kdIsMiniApp = function () { return isMiniApp; };
  const KD_ADMIN_EMAILS = ["hseo1024051024@gmail.com", "cookiewars051024@gmail.com", "kidultdrop.kr@gmail.com", "kakao_5222527198@kidultdrop.app"];
  let kdOwnerConfirmed = false; // 미니앱 백엔드(X-User-Role)가 owner로 인정해 준 뒤에만 true
  window.kdAdmin = {
    token: function () { return sbToken; },
    email: function () { return (window.sbUser && window.sbUser.email) ? String(window.sbUser.email).toLowerCase() : ""; },
    fetch: sbFetch,
    ownerConfirmed: function () { return kdOwnerConfirmed; }
  };
  window.kdIsAdmin = function () {
    // 1) 관리자 이메일로 실제 로그인한 경우에만 관리자입니다.
    var e = window.kdAdmin.email();
    if (e && KD_ADMIN_EMAILS.indexOf(e) >= 0) return true;
    // 2) 앱(미니앱) 화면은 로그인이 막혀 있어 백엔드가 owner라고 확인해 준 뒤에만 열립니다.
    //    확인 전에는 어떤 화면에서도 '들어온 요구사항' 메뉴를 보여 주지 않습니다.
    if (isMiniApp) return kdOwnerConfirmed;
    return false;
  };
  // 미니앱에서만 백엔드에 owner 여부를 한 번 물어봅니다(비밀키는 백엔드에만 있음).
  window.kdProbeOwner = function () {
    if (!isMiniApp) return Promise.resolve(false);
    try {
      return fetch("api/me", { headers: { "Accept": "application/json" } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var ok = !!(j && j.ok && j.owner === true);
          if (ok !== kdOwnerConfirmed) {
            kdOwnerConfirmed = ok;
            try { if (typeof window.renderMeBody === "function") window.renderMeBody(); } catch (e2) {}
          }
          return ok;
        })
        .catch(function () { return false; });
    } catch (e) {
      return Promise.resolve(false);
    }
  };

  initSession();
  // 미니앱이면 백엔드에 owner 여부를 확인하고, 확인된 경우에만 관리자 메뉴를 엽니다.
  setTimeout(function () { try { window.kdProbeOwner(); } catch (e) {} }, 300);
})();
