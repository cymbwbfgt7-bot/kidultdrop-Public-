  /* ---------- 결과 카드 (1080×1350) — 2026-12-31 2라운드: 크림·블랙·라임 스위스 매거진 ID 카드 ---------- */
  function drawGrid(c) {
    c.save();
    c.fillStyle = "rgba(23,24,27,.05)";
    for (var y = 30; y < CARD_H; y += 36) {
      for (var x = 30; x < CARD_W; x += 36) {
        c.beginPath(); c.arc(x, y, 1.6, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
  }
  function drawBarcode(c, code, x, y, h) {
    c.save();
    c.fillStyle = "#17181B";
    var seed = 0;
    for (var i = 0; i < code.length; i++) seed = (seed * 31 + code.charCodeAt(i)) % 9973;
    var cx = x;
    for (var b = 0; b < 34; b++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      var w = 2 + (seed % 4);
      if (b % 2 === 0) c.fillRect(cx, y, w, h);
      cx += w + 2 + ((seed >> 5) % 3);
    }
    c.restore();
    return cx - x;
  }
  /* 유형별 2px 볼드 캐릭터 얼굴 — 동그란 얼굴 + 눈 + 유형마다 다른 입/표정 */
  function drawFace(c, cx, cy, r, idx, accent) {
    c.save();
    c.lineWidth = 6; c.strokeStyle = "#17181B"; c.fillStyle = "#17181B";
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = "#FFFDF8"; c.fill(); c.stroke();
    // 눈
    var ey = cy - r * 0.16, ex = r * 0.34;
    c.beginPath(); c.arc(cx - ex, ey, r * 0.085, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(cx + ex, ey, r * 0.085, 0, Math.PI * 2); c.fill();
    // 볼터치
    c.save(); c.globalAlpha = 0.9; c.fillStyle = accent;
    c.beginPath(); c.ellipse(cx - r * 0.58, cy + r * 0.16, r * 0.15, r * 0.1, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(cx + r * 0.58, cy + r * 0.16, r * 0.15, r * 0.1, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    // 입 (유형 인덱스로 4가지 표정)
    c.lineWidth = 5; c.lineCap = "round"; c.strokeStyle = "#17181B";
    var my = cy + r * 0.28;
    var kind = idx % 4;
    if (kind === 0) { c.beginPath(); c.arc(cx, my - r * 0.1, r * 0.26, 0.18 * Math.PI, 0.82 * Math.PI); c.stroke(); }
    else if (kind === 1) { c.beginPath(); c.moveTo(cx - r * 0.18, my); c.lineTo(cx + r * 0.18, my); c.stroke(); }
    else if (kind === 2) { c.beginPath(); c.arc(cx, my - r * 0.16, r * 0.16, 0, Math.PI * 2); c.fill(); }
    else { c.beginPath(); c.moveTo(cx - r * 0.2, my); c.quadraticCurveTo(cx, my + r * 0.14, cx + r * 0.2, my); c.stroke(); }
    // 유형별 작은 포인트 (머리 위 스파크/귀)
    var deco = idx % 4;
    c.lineWidth = 5; c.strokeStyle = "#17181B";
    if (deco === 0) { // 더듬이 두 개
      c.beginPath(); c.moveTo(cx - r * 0.36, cy - r * 0.92); c.lineTo(cx - r * 0.52, cy - r * 1.22); c.stroke();
      c.beginPath(); c.moveTo(cx + r * 0.36, cy - r * 0.92); c.lineTo(cx + r * 0.52, cy - r * 1.22); c.stroke();
    } else if (deco === 1) { // 고양이 귀
      c.beginPath(); c.moveTo(cx - r * 0.72, cy - r * 0.66); c.lineTo(cx - r * 0.62, cy - r * 1.06); c.lineTo(cx - r * 0.32, cy - r * 0.9); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(cx + r * 0.72, cy - r * 0.66); c.lineTo(cx + r * 0.62, cy - r * 1.06); c.lineTo(cx + r * 0.32, cy - r * 0.9); c.closePath(); c.stroke();
    } else if (deco === 2) { // 번개 한 줄
      c.beginPath(); c.moveTo(cx + r * 0.1, cy - r * 1.28); c.lineTo(cx - r * 0.12, cy - r * 1.02); c.lineTo(cx + r * 0.1, cy - r * 0.98); c.lineTo(cx - r * 0.08, cy - r * 0.78); c.stroke();
    } else { // 별
      c.fillStyle = accent; star(c, cx, cy - r * 1.06, r * 0.2, r * 0.09, 5); c.fill(); c.stroke();
    }
    c.restore();
  }
  function drawCard(code, t) {
    cv.width = CARD_W; cv.height = CARD_H;
    var c = cv.getContext("2d");
    var M = 84, CW = CARD_W - M * 2;
    var INK = "#17181B", CREAM = "#FBF8F2", PAPER = "#FFFDF8", SUB = "#6B6459";
    var idx = Math.max(0, TYPE_ORDER.indexOf(code));
    var ACCENT = idx % 3 === 0 ? "#D9F36B" : (idx % 3 === 1 ? "#FFD6DD" : "#FFE08A");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.textBaseline = "alphabetic";
    c.clearRect(0, 0, CARD_W, CARD_H);

    /* 종이 톤 + 아주 연한 점 그리드 */
    c.fillStyle = CREAM; c.fillRect(0, 0, CARD_W, CARD_H);
    drawGrid(c);

    /* 상단 바 — 브랜드 · 유형 번호 스티커 */
    c.textAlign = "left";
    c.fillStyle = INK; c.font = "900 32px " + FONT;
    c.fillText("KIDULT DROP", M - 2, 104);
    c.fillStyle = "#F04452"; c.beginPath(); c.arc(M + c.measureText("KIDULT DROP").width + 6, 94, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = SUB; c.font = "600 18px " + MONO;
    tracked(c, "DUCKJIL DNA · TYPE CARD", M, 136, 2.2, "left");

    c.save();
    c.translate(CARD_W - M - 92, 92); c.rotate(-0.085);
    c.fillStyle = ACCENT; c.strokeStyle = INK; c.lineWidth = 2.6;
    rrect(c, -92, -24, 184, 48, 10); c.fill(); c.stroke();
    c.fillStyle = INK; c.font = "800 19px " + MONO; c.textAlign = "center";
    c.fillText("TYPE " + (idx < 9 ? "0" + (idx + 1) : idx + 1) + "/16 · " + code, 0, 7);
    c.restore();

    /* 캐릭터 얼굴 (우측 상단) */
    drawFace(c, CARD_W - M - 96, 268, 78, idx, "#FF8FA3");

    /* 코드 레터 (세로로 옅게) */
    c.save();
    c.globalAlpha = 0.14; c.fillStyle = INK; c.font = "900 132px " + FONT; c.textAlign = "right";
    c.fillText(code, CARD_W - M, 430);
    c.restore();

    /* 유형명 — 좌정렬 스위스 타이포 */
    var nameSize = fitFont(c, t.n, "900", 104, 56, CW - 6);
    c.textAlign = "left"; c.fillStyle = INK; c.font = "900 " + nameSize + "px " + FONT;
    c.fillText(t.n, M - 4, 494);

    /* 영문명 · 코드 */
    c.fillStyle = SUB; c.font = "700 23px " + MONO;
    tracked(c, String(t.e || "").toUpperCase(), M, 536, 1.6, "left");

    /* 한 줄 팩트 */
    c.fillStyle = INK; c.font = "700 36px " + FONT;
    var fl = wrapLines(c, t.f, CW - 6);
    if (fl.length > 2) { c.font = "700 32px " + FONT; fl = wrapLines(c, t.f, CW - 4); }
    fl.slice(0, 2).forEach(function (l, i) { c.fillText(l, M, 606 + i * 50); });

    /* 해시태그 */
    var tagSize = 22, padX = 16, gap = 10;
    function tagWidths(size, pad) {
      c.font = "700 " + size + "px " + FONT;
      var ws = t.tg.map(function (s) { return c.measureText(s).width + pad * 2; });
      return { ws: ws, sum: ws.reduce(function (a, b) { return a + b; }, 0) + gap * (t.tg.length - 1) };
    }
    var tw = tagWidths(tagSize, padX);
    if (tw.sum > CW) { tagSize = 19; padX = 14; tw = tagWidths(tagSize, padX); }
    if (tw.sum > CW) { tagSize = 17; padX = 12; tw = tagWidths(tagSize, padX); }
    var tx = M, ty = 716;
    c.font = "700 " + tagSize + "px " + FONT; c.textAlign = "left";
    for (var i2 = 0; i2 < t.tg.length; i2++) {
      var w = tw.ws[i2];
      c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 1.6;
      rrect(c, tx, ty, w, 44, 22); c.fill(); c.stroke();
      c.fillStyle = INK;
      c.fillText(t.tg[i2], tx + padX, ty + 30);
      tx += w + gap;
    }

    /* 성향 막대 3줄 (tabular-nums) */
    var stLabels = ["최저가 집착", "지름 충동", "감별력"];
    var barX = M, barW = CW, rowY = 846, rowH = 78;
    for (var s3 = 0; s3 < 3; s3++) {
      var yy = rowY + s3 * rowH;
      var val = Number(t.st[s3]) || 0;
      c.textAlign = "left"; c.fillStyle = SUB; c.font = "700 22px " + FONT;
      c.fillText(stLabels[s3], barX, yy);
      c.textAlign = "right"; c.fillStyle = INK; c.font = "900 34px " + FONT;
      c.fillText(val + "%", barX + barW, yy + 2);
      // 트랙
      c.fillStyle = "rgba(23,24,27,.08)";
      rrect(c, barX, yy + 16, barW, 14, 7); c.fill();
      // 채움
      var fw = Math.max(14, barW * val / 100);
      c.fillStyle = s3 === 0 ? INK : (s3 === 1 ? "#E0568A" : "#17181B");
      rrect(c, barX, yy + 16, fw, 14, 7); c.fill();
    }

    /* 절취선 (점선) + 좌우 노치 */
    var py = 1108;
    c.save();
    c.strokeStyle = "rgba(23,24,27,.28)"; c.lineWidth = 2; c.setLineDash([6, 10]);
    c.beginPath(); c.moveTo(M, py); c.lineTo(CARD_W - M, py); c.stroke();
    c.restore();
    c.fillStyle = CREAM;
    c.beginPath(); c.arc(M - 14, py, 14, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(CARD_W - M + 14, py, 14, 0, Math.PI * 2); c.fill();

    /* 찰떡 / 상극 */
    c.textAlign = "left";
    c.fillStyle = SUB; c.font = "700 16px " + MONO;
    tracked(c, "BEST MATCH", M, py + 40, 1.6, "left");
    tracked(c, "WORST MATCH", M + CW / 2 + 10, py + 40, 1.6, "left");
    c.fillStyle = INK; c.font = "800 30px " + FONT;
    c.fillText(T[t.best].n, M, py + 82);
    c.fillStyle = "#6B6459";
    c.fillText(T[t.worst].n, M + CW / 2 + 10, py + 82);

    /* 바코드 + 워터마크 */
    var bw = drawBarcode(c, code + String(idx), M, py + 108, 34);
    c.fillStyle = SUB; c.font = "600 16px " + MONO; c.textAlign = "left";
    c.fillText("KIDULT DROP. · kidultdrop.com/tools/dna-test/", M + bw + 16, py + 132);
    c.textAlign = "right";
    c.fillStyle = "#8A8378"; c.font = "600 18px " + MONO;
    c.fillText("12문항 · 2분", CARD_W - M, py + 132);
  }
