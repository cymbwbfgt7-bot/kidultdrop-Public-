# -*- coding: utf-8 -*-
"""4라운드 캡슐 4단계 60fps 애니메이션 복구·강화."""
P = 'index.html'
s = open(P, encoding='utf-8').read()

# ── 1) CSS: stages ─────────────────────────────────────────────
i0 = s.index('  .kd-cap-stage.spinning .cap-capsule { animation: capShake 0.5s ease-in-out infinite alternate; }')
i1 = s.index('\n  .kd-cap-actions { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; }')
new_css = '''  /* ── 4단계 캡슐 연출 (2026-12-31 4라운드 복구·강화) ─────────────────────────
     ①0~1.05s 손잡이 360° 회전 + 쌓인 캡슐 9개 달그락  ②1.05~1.78s 배출구 도어 열림 + 캡슐 바운스(squash&stretch)
     ③1.78~2.20s 캡슐 2반구 분리 + 스파클 8개  ④2.20s~ 경품 티켓 카드 스프링 등장
     전부 transform·opacity만 사용(GPU 합성). 타이머는 JS의 1050 / 1780 / 2200ms와 1:1 동기화. */
  .cap-capsule { will-change: transform; }
  .kd-cap-stage.spinning .cap-capsule { animation: capShake 0.46s ease-in-out infinite alternate; }
  .kd-cap-stage.spinning .cap-capsule:nth-of-type(1) { animation-delay: -0.02s; animation-duration: 0.42s; }
  .kd-cap-stage.spinning .cap-capsule:nth-of-type(2) { animation-delay: -0.17s; animation-duration: 0.5s; }
  .kd-cap-stage.spinning .cap-capsule:nth-of-type(3) { animation-delay: -0.31s; animation-duration: 0.44s; }
  .kd-cap-stage.spinning .cap-capsule:nth-of-type(4) { animation-delay: -0.09s; animation-duration: 0.52s; }
  .kd-cap-stage.spinning .cap-capsule:nth-of-type(5) { animation-delay: -0.23s; animation-duration: 0.46s; }
  .kd-cap-stage.spinning .cap-capsule:nth-of-type(6) { animation-delay: -0.36s; animation-duration: 0.48s; }
  .kd-cap-stage.spinning .cap-capsule:nth-of-type(7) { animation-delay: -0.12s; animation-duration: 0.43s; }
  .kd-cap-stage.spinning .cap-capsule:nth-of-type(8) { animation-delay: -0.27s; animation-duration: 0.51s; }
  .kd-cap-stage.spinning .cap-capsule:nth-of-type(9) { animation-delay: -0.05s; animation-duration: 0.45s; }
  @keyframes capShake { 0% { transform: translate(-1.6px, 1.6px) rotate(-7deg); } 50% { transform: translate(2.2px, -2.6px) rotate(6.5deg); } 100% { transform: translate(-0.8px, 1px) rotate(-3.5deg); } }
  #capDial { transform-box: fill-box; transform-origin: 50% 50%; cursor: pointer; will-change: transform; }
  .kd-cap-stage.spinning #capDial { animation: capDial 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
  @keyframes capDial { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

  /* ② 배출구 도어가 살짝 들리며 파스텔 캡슐이 통통 튀어 나옴 */
  .cap-door { transform-box: fill-box; transform-origin: 50% 0%; }
  .kd-cap-stage.releasing .cap-door { animation: capDoor 0.73s cubic-bezier(0.3, 0.7, 0.3, 1) both; }
  @keyframes capDoor {
    0% { transform: translateY(0) scaleY(1); }
    22% { transform: translateY(-3px) scaleY(0.42); }
    76% { transform: translateY(-3px) scaleY(0.42); }
    100% { transform: translateY(0) scaleY(1); }
  }
  .cap-out { opacity: 0; transform-box: fill-box; transform-origin: 50% 50%; will-change: transform, opacity; }
  .kd-cap-stage.releasing .cap-out { animation: capOut 0.73s linear both; }
  @keyframes capOut {
    0%   { opacity: 0; transform: translate(0, -16px) scale(0.5, 0.5); animation-timing-function: cubic-bezier(0.2, 0.8, 0.3, 1); }
    10%  { opacity: 1; transform: translate(0, -10px) scale(0.92, 1.06); animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1); }
    38%  { opacity: 1; transform: translate(0, 14px) scale(1.04, 0.94); animation-timing-function: cubic-bezier(0.3, 0.9, 0.4, 1); }
    55%  { opacity: 1; transform: translate(0, 4px) scale(0.98, 1.03); animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1); }
    72%  { opacity: 1; transform: translate(0, 18px) scale(1.05, 0.93); animation-timing-function: cubic-bezier(0.25, 0.9, 0.3, 1); }
    88%  { opacity: 1; transform: translate(0, 8px) scale(0.99, 1.01); animation-timing-function: cubic-bezier(0.3, 0.8, 0.4, 1); }
    100% { opacity: 1; transform: translate(0, 15px) scale(1, 1); }
  }

  /* ③ 캡슐이 위·아래 반구로 부드럽게 갈라짐 + 스파클 8개 터짐 */
  .cap-half { transform-box: fill-box; will-change: transform, opacity; }
  .cap-top { transform-origin: 50% 100%; }
  .cap-bot { transform-origin: 50% 0%; }
  .kd-cap-stage.opened .cap-top { animation: capLidTop 0.42s cubic-bezier(0.2, 0.8, 0.3, 1) both; }
  .kd-cap-stage.opened .cap-bot { animation: capLidBot 0.42s cubic-bezier(0.2, 0.8, 0.3, 1) both; }
  @keyframes capLidTop {
    0% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
    45% { transform: translate(-6px, -13px) rotate(-16deg); opacity: 1; }
    100% { transform: translate(-15px, -20px) rotate(-34deg); opacity: 0; }
  }
  @keyframes capLidBot {
    0% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
    45% { transform: translate(5px, 4px) rotate(8deg); opacity: 1; }
    100% { transform: translate(14px, 12px) rotate(22deg); opacity: 0; }
  }
  .cap-spark > * { opacity: 0; transform-box: fill-box; transform-origin: 50% 50%; will-change: transform, opacity; }
  .kd-cap-stage.opened .cap-spark > * { animation: capSpark 0.38s cubic-bezier(0.2, 0.7, 0.3, 1) both; }
  .cap-spark > *:nth-child(1) { --tx: -34px; --ty: -26px; }
  .cap-spark > *:nth-child(2) { --tx: 30px; --ty: -30px; }
  .cap-spark > *:nth-child(3) { --tx: -42px; --ty: 2px; }
  .cap-spark > *:nth-child(4) { --tx: 40px; --ty: 4px; }
  .cap-spark > *:nth-child(5) { --tx: -24px; --ty: 16px; }
  .cap-spark > *:nth-child(6) { --tx: 26px; --ty: 18px; }
  .cap-spark > *:nth-child(7) { --tx: -4px; --ty: -38px; }
  .cap-spark > *:nth-child(8) { --tx: 8px; --ty: 22px; }
  .cap-spark > *:nth-child(2n) { animation-delay: 0.02s; }
  .cap-spark > *:nth-child(3n) { animation-delay: 0.04s; }
  @keyframes capSpark {
    0% { opacity: 0; transform: translate(0, 0) scale(0.3) rotate(0deg); }
    30% { opacity: 1; transform: translate(calc(var(--tx) * 0.55), calc(var(--ty) * 0.55)) scale(1.15) rotate(20deg); }
    100% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(0.7) rotate(45deg); }
  }
'''
s = s[:i0] + new_css + s[i1:]

# sound toggle button style (append after .kd-cap-btn dark rule)
a = '  :root[data-theme="dark"] .kd-cap-btn { background: #F2F4F6; color: #17181B; }\n'
b = a + '''  .kd-cap-snd { display: inline-flex; align-items: center; justify-content: center; height: 40px; padding: 0 13px; border: 1px solid #E6DFD3; border-radius: 999px; background: #FFFDF8; color: #6B7480; font-family: inherit; font-size: 11px; font-weight: 750; letter-spacing: -0.02em; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .kd-cap-snd[aria-pressed="true"] { border-color: #17181B; color: #17181B; font-weight: 800; }
  .kd-cap-snd:active { transform: scale(0.97); }
  :root[data-theme="dark"] .kd-cap-snd { background: #23252C; border-color: #343742; color: #B7BEC8; }
  :root[data-theme="dark"] .kd-cap-snd[aria-pressed="true"] { border-color: #F2F4F6; color: #F2F4F6; }
'''
assert a in s
s = s.replace(a, b, 1)

# Stage 4 card CSS
a = '''  .kd-cap-result.show { display: block; animation: capCardIn 0.42s cubic-bezier(0.2, 1.15, 0.3, 1) both; }
  @keyframes capCardIn { from { opacity: 0; transform: translateY(10px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }'''
b = '''  .kd-cap-result.show { display: block; animation: capCardIn 0.5s cubic-bezier(0.18, 1.28, 0.36, 1) both; }
  @keyframes capCardIn {
    0% { opacity: 0; transform: translateY(18px) scale(0.96); }
    62% { opacity: 1; transform: translateY(-4px) scale(1.012); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }'''
assert a in s
s = s.replace(a, b, 1)

# prefers-reduced-motion: 캡슐 시퀀스 자체는 유지(띡 방지) — 무한 흔들림·스파클만 끔
a = '''  @media (prefers-reduced-motion: reduce) {
    .kd-cap-stage.spinning .cap-capsule, .kd-cap-stage.spinning #capDial,
    .kd-cap-stage.releasing .cap-out, .kd-cap-stage.opened .cap-spark, .kd-cap-result.show { animation: none !important; }
    .kd-cap-stage.releasing .cap-out { opacity: 1; }
  }'''
b = '''  @media (prefers-reduced-motion: reduce) {
    /* 4단계 시퀀스는 그대로 두어 결과가 '띡' 하고 바로 뜨지 않게 함 — 무한 흔들림·스파클만 끔 */
    .kd-cap-stage.spinning .cap-capsule { animation: none !important; }
    .kd-cap-stage.opened .cap-spark > * { animation: none !important; }
  }'''
assert a in s
s = s.replace(a, b, 1)

# ── 2) SVG 마크업: 도어·반구 캡슐·스파클 8개 ─────────────────────
a = '''          <!-- 배출구 도어 -->
          <rect x="78" y="222" width="84" height="16" rx="5" fill="#E9DAC6" stroke="#3A3330" stroke-width="1.3"/>
          <rect x="85" y="225" width="70" height="10" rx="3" fill="#F7EDDD"/>
          <!-- 나오는 캡슐 -->
          <g class="cap-out"><circle cx="118" cy="215" r="9.5" fill="#FFC7D3"/><path d="M108.5 215a9.5 9.5 0 0 0 19 0z" fill="#FFFCF6"/><circle cx="118" cy="215" r="9.5" fill="none" stroke="#3A3330" stroke-width="1.3"/></g>
          <!-- 스파클 -->
          <g class="cap-spark"><path d="M206 34l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#E0568A"/><path d="M28 48l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#D7A900"/><circle cx="212" cy="70" r="2.2" fill="#4A9BC9"/></g>'''
b = '''          <!-- 배출구 도어 (캡슐이 나올 때 살짝 들림) -->
          <g class="cap-door"><rect x="78" y="222" width="84" height="16" rx="5" fill="#E9DAC6" stroke="#3A3330" stroke-width="1.3"/><rect x="85" y="225" width="70" height="10" rx="3" fill="#F7EDDD"/></g>
          <!-- 나오는 캡슐: 위·아래 반구 2개 (반으로 갈라짐) -->
          <g class="cap-out">
            <g class="cap-half cap-top"><path d="M109 226a11 11 0 0 1 22 0z" fill="#FFC7D3" stroke="#3A3330" stroke-width="1.3" stroke-linejoin="round"/><path d="M114 222.4a7.4 7.4 0 0 1 5.2-3.2" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity=".85"/></g>
            <g class="cap-half cap-bot"><path d="M109 226a11 11 0 0 0 22 0z" fill="#FFFBF4" stroke="#3A3330" stroke-width="1.3" stroke-linejoin="round"/></g>
          </g>
          <!-- 스파클 8개 — 반구가 갈라질 때 사방으로 터짐 -->
          <g class="cap-spark">
            <path d="M120 232l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" fill="#E0568A"/>
            <path d="M120 233l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#F2B705"/>
            <path d="M120 233l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#4A9BC9"/>
            <path d="M120 233l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#D9F36B"/>
            <circle cx="120" cy="238" r="2.4" fill="#E0568A"/>
            <circle cx="120" cy="238" r="2.2" fill="#F2B705"/>
            <circle cx="120" cy="238" r="2.2" fill="#4A9BC9"/>
            <circle cx="120" cy="238" r="2" fill="#7BC96F"/>
          </g>'''
assert a in s
s = s.replace(a, b, 1)

# ── 3) 버튼 줄: 소리 토글 추가 ──────────────────────────────────
a = '''      <div class="kd-cap-actions">
        <button type="button" class="kd-cap-btn" id="kdCapBtn">캡슐 돌리기</button>
      </div>'''
b = '''      <div class="kd-cap-actions">
        <button type="button" class="kd-cap-btn" id="kdCapBtn">캡슐 돌리기</button>
        <button type="button" class="kd-cap-snd" id="kdCapSound" aria-pressed="false" aria-label="캡슐 효과음 켜기·끄기">소리 끔</button>
      </div>'''
assert a in s
s = s.replace(a, b, 1)

# ── 4) JS 타임라인 1050 / 1780 / 2200 + 사운드 ──────────────────
a = '''  var stage = document.getElementById("kdCapStage"), btn = document.getElementById("kdCapBtn"),
    again = document.getElementById("kdCapAgain"), res = document.getElementById("kdCapResult"),'''
b = '''  var stage = document.getElementById("kdCapStage"), btn = document.getElementById("kdCapBtn"),
    soundBtn = document.getElementById("kdCapSound"),
    again = document.getElementById("kdCapAgain"), res = document.getElementById("kdCapResult"),'''
assert a in s
s = s.replace(a, b, 1)

a = '''  if (!stage || !btn) return;
  var busy = false, lastData = null;
'''
b = '''  if (!stage || !btn) return;
  var busy = false, lastData = null;
  var T_SPIN = 1050, T_OPEN = 1780, T_CARD = 2200;   // ①0~1.05s ②1.05~1.78s ③1.78~2.20s ④2.20s~
  var soundOn = false;
  try { soundOn = localStorage.getItem("kd_cap_sound") === "1"; } catch (eS0) {}
  function syncSoundBtn(){ if (!soundBtn) return; soundBtn.textContent = soundOn ? "소리 켬" : "소리 끔"; soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false"); }
  function beep(kind){
    if (!soundOn) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      var ac = beep.ctx || (beep.ctx = new AC());
      if (ac.state === "suspended") { try { ac.resume(); } catch (eR) {} }
      var now = ac.currentTime;
      var seq = kind === "open" ? [[740, 0, 0.15], [988, 0.07, 0.2]] : kind === "drop" ? [[300, 0, 0.11], [220, 0.09, 0.13]] : [[210, 0, 0.09], [190, 0.08, 0.11]];
      for (var i = 0; i < seq.length; i++){
        var o = ac.createOscillator(), g = ac.createGain();
        o.connect(g); g.connect(ac.destination); o.type = kind === "open" ? "triangle" : "sine";
        o.frequency.setValueAtTime(seq[i][0], now + seq[i][1]);
        g.gain.setValueAtTime(0.0001, now + seq[i][1]);
        g.gain.exponentialRampToValueAtTime(kind === "open" ? 0.07 : 0.045, now + seq[i][1] + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + seq[i][1] + seq[i][2]);
        o.start(now + seq[i][1]); o.stop(now + seq[i][1] + seq[i][2] + 0.02);
      }
    } catch (eB) {}
  }
  syncSoundBtn();
  if (soundBtn) soundBtn.addEventListener("click", function () { soundOn = !soundOn; try { localStorage.setItem("kd_cap_sound", soundOn ? "1" : "0"); } catch (eS1) {} syncSoundBtn(); if (soundOn) beep("open"); });
'''
assert a in s
s = s.replace(a, b, 1)

a = '''    stage.classList.add("spinning"); try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
    setTimeout(function () { stage.classList.remove("spinning"); stage.classList.add("releasing"); }, 1050);
    setTimeout(function () { stage.classList.add("opened"); try { navigator.vibrate && navigator.vibrate([12, 30, 16]); } catch (e) {} }, 1700);
    setTimeout(function () {
      btn.textContent = "오늘의 캡슐 열림 ✓";
      res.classList.add("show"); stage.classList.remove("releasing", "opened");
      try { res.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (eSc) {}
    }, 1960);'''
b = '''    stage.classList.add("spinning"); beep("turn"); try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
    setTimeout(function () { stage.classList.remove("spinning"); stage.classList.add("releasing"); beep("drop"); try { navigator.vibrate && navigator.vibrate(10); } catch (e) {} }, T_SPIN);
    setTimeout(function () { stage.classList.add("opened"); beep("open"); try { navigator.vibrate && navigator.vibrate([12, 30, 16]); } catch (e) {} }, T_OPEN);
    setTimeout(function () {
      btn.textContent = "오늘의 캡슐 열림 ✓";
      res.classList.add("show"); stage.classList.remove("releasing", "opened");
      try { res.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (eSc) {}
    }, T_CARD);'''
assert a in s
s = s.replace(a, b, 1)

open(P, 'w', encoding='utf-8').write(s)
print('capsule patched ok')
