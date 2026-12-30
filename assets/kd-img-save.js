/* 2026-12-31 3라운드 — PNG 이미지 저장 공통 헬퍼
   · iOS Safari 등 navigator.canShare({files}) 지원 기기: navigator.share → '이미지 저장'(사진 앱) / 카톡·인스타 공유
   · 미지원·거부(모바일): 이미지 미리보기 모달 + "이미지를 길게 눌러 '사진에 저장'을 눌러 주세요"
   · 데스크톱: 기존 <a download> 다운로드 유지
   사용: kdSaveImage({ blob: Blob, filename: "이름.png", title: "공유 제목" }) */
(function () {
  if (window.kdSaveImage) return;
  var CSS_ID = "kd-img-save-style";

  function isMobile() {
    try {
      var ua = navigator.userAgent || "";
      if (/iPhone|iPad|iPod|Android/i.test(ua)) return true;
      if (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) return true;
      return window.matchMedia && window.matchMedia("(max-width: 820px)").matches && (navigator.maxTouchPoints || 0) > 0;
    } catch (e) { return false; }
  }

  function injectCss() {
    if (document.getElementById(CSS_ID)) return;
    var st = document.createElement("style");
    st.id = CSS_ID;
    st.textContent =
      ".kdis-bg{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(12,14,19,.62);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;pointer-events:none;transition:opacity .18s ease}" +
      ".kdis-bg.open{opacity:1;pointer-events:auto}" +
      ".kdis-card{width:100%;max-width:400px;max-height:88dvh;display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:22px;background:#fff;color:#17181b;box-shadow:0 20px 50px rgba(0,0,0,.35);font-family:'Pretendard Variable',Pretendard,-apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:-.02em;overflow:hidden}" +
      ".kdis-title{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;font-weight:800;color:#17181b}" +
      ".kdis-x{flex:0 0 auto;width:30px;height:30px;border:1px solid #e6e9ef;border-radius:999px;background:#fff;color:#505866;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit}" +
      ".kdis-imgwrap{flex:1 1 auto;min-height:0;overflow:auto;border-radius:14px;background:#f1f3f7;display:flex;align-items:center;justify-content:center}" +
      ".kdis-img{display:block;width:100%;height:auto;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto}" +
      ".kdis-guide{margin:0;text-align:center;font-size:12.5px;font-weight:700;line-height:1.5;color:#17181b}" +
      ".kdis-guide b{color:#e0447a}" +
      ".kdis-close{height:42px;border:0;border-radius:12px;background:#17181b;color:#fff;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer}" +
      ".kdis-file{text-align:center;font-size:11px;font-weight:600;color:#7b8490;text-decoration:underline}";
    document.head.appendChild(st);
  }

  function download(blob, filename) {
    try {
      var u = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = u; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 1500);
      return true;
    } catch (e) { return false; }
  }

  function showPreview(blob, filename, title) {
    injectCss();
    var old = document.getElementById("kdisPreview");
    if (old) old.remove();
    var u = URL.createObjectURL(blob);
    var bg = document.createElement("div");
    bg.id = "kdisPreview";
    bg.className = "kdis-bg";
    bg.setAttribute("role", "dialog");
    bg.setAttribute("aria-modal", "true");
    bg.setAttribute("aria-label", "이미지 저장 안내");
    bg.innerHTML =
      '<div class="kdis-card">' +
        '<div class="kdis-title"><span>' + String(title || "이미지 저장").replace(/[<>&]/g, "") + '</span><button type="button" class="kdis-x" aria-label="닫기">✕</button></div>' +
        '<div class="kdis-imgwrap"><img class="kdis-img" alt="저장할 이미지 미리보기" src="' + u + '"></div>' +
        '<p class="kdis-guide">이미지를 <b>길게 눌러 \'사진에 저장\'</b>을 눌러 주세요</p>' +
        '<button type="button" class="kdis-close">닫기</button>' +
      '</div>';
    document.body.appendChild(bg);
    setTimeout(function () { bg.classList.add("open"); }, 20);
    function close() { bg.classList.remove("open"); setTimeout(function () { bg.remove(); try { URL.revokeObjectURL(u); } catch (e) {} }, 200); }
    bg.addEventListener("click", function (ev) { if (ev.target === bg) close(); });
    var xb = bg.querySelector(".kdis-x"), cb = bg.querySelector(".kdis-close");
    if (xb) xb.addEventListener("click", close);
    if (cb) cb.addEventListener("click", close);
  }

  window.kdSaveImage = function (opts) {
    opts = opts || {};
    var blob = opts.blob;
    if (!blob) return;
    var filename = opts.filename || "kidultdrop.png";
    var title = opts.title || "KIDULT DROP";
    var file = null;
    try { file = new File([blob], filename, { type: "image/png" }); } catch (e) { try { file = new File([blob], filename); } catch (e2) { file = null; } }
    var nav = navigator;
    var canShareFiles = false;
    try { canShareFiles = !!(file && nav.share && nav.canShare && nav.canShare({ files: [file] })); } catch (e3) { canShareFiles = false; }

    function fallback() {
      if (isMobile()) showPreview(blob, filename, title);
      else download(blob, filename);
    }

    if (canShareFiles) {
      try {
        nav.share({ files: [file], title: title }).then(function () {
          try { if (window.kdToolTrack) window.kdToolTrack("img_share_ok", {}); } catch (eT) {}
        }).catch(function (err) {
          if (err && err.name === "AbortError") return;   // 사용자가 공유 시트를 닫음 — 조용히 무시
          fallback();
        });
        return;
      } catch (e4) { /* 아래 폴백으로 */ }
    }
    fallback();
  };
})();
