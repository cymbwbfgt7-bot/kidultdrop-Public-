# -*- coding: utf-8 -*-
"""4라운드 빙고 패치 — 남성 먼저·이모지 제거·체크리스트 6종 96칸 새 문구·균형 줄바꿈."""
import json, re, sys

P = 'tools/bingo/index.html'
s = open(P, encoding='utf-8').read()
orig = s

# ── 1) BOARDS 로드 ─────────────────────────────────────────────
lines = s.split('\n')
bi = [i for i, l in enumerate(lines) if l.strip().startswith('var BOARDS = ')][0]
arr = lines[bi].strip()[len('var BOARDS = '):].rstrip(';')
boards = json.loads(arr)
by = {b['id']: b for b in boards}

COPY = {
 'lego': [
   "브릭 분리기만 한 트럭 있음", "갈색 브릭 만지다가 바스러짐", "스티커 붙이다 삐뚤어져 걍 포기",
   "박스 모서리 확대해서 확인함", "미피 하나 건지려고 박스 털기", "브릭링크 배송비 보고 탭 닫음",
   "여분 브릭 지퍼백에 따로 모아둠", "투명 파츠 기스 나서 식겁함", "스터드 각인 뚫어져라 확인함",
   "단종각 뜨자마자 장바구니 담음", "설명서만 파일에 따로 끼워 둠", "디오라마 벽만 쌓고 조립 중단",
   "미개봉 박스 장롱 위에 올려 둠", "세일 알림 뜨자마자 결제 완료", "BAM 매장서 미피 조립해 봄",
   "장식장 빈자리 재면서 고민함",
 ],
 'gunpla': [
   "프라탑이 침대 옆까지 밀려옴", "니퍼 두 번 깎다 손톱까지 깎음", "데칼 떨어져서 바닥 뒤져 찾음",
   "먹선 넣다가 면봉으로 다 번짐", "반다이 재판 기다리다 지쳐 버림", "투명 받침대 누렇게 황변 옴",
   "블리스터 버리지 못해 창고에 쌓음", "가동률 만지다 볼관절 하얗게 뜸", "마크세터 발라 놓고 데칼 놓침",
   "건베 한정 예약 알림 맞춰 놓음", "삼봉 니퍼로 깎아도 자국 남음", "사제 데칼 찾아서 해외로 직구함",
   "완성한 프라 창가에 못 세워 둠", "가조립만 해 두고 몇 달째 방치", "피규어 먼지 붓으로 살살 털음",
   "부러진 관절 순접으로 붙여 둠",
 ],
 'tcg': [
   "팩 까고 흰 테두리 보고 식음", "퍼펙트 마그네틱 홀더 2중 봉인", "센터링 자 대고 한참 들여다봄",
   "한글판 일판 시세 번갈아 봄", "통깡 망하고 박스 하나 더 삼", "특전 프로모 번장에서 새로고침",
   "슬리브 두 겹 끼워 탑로더 봉인", "팩 뜯기 전에 손부터 깨끗이 씻음", "고레어 뜨면 홀로 비춰 각도 확인",
   "루페 대고 표면 기스 한참 찾음", "발매일 오픈런 가서 박스 확보", "응모 추첨 또 떨어져 한숨 쉼",
   "구판 카드 한 장에 용돈 다 씀", "상태 S급 아니면 바로 거름", "확대경 들고 카드 가품 감별함",
   "바인더 빈칸 채우려 밤새 검색함",
 ],
 'malecheck': [
   "장식장 조명 켜고 인증샷 찍음", "키캡 갈다가 스위치 뽑아 먹음", "모니터암 달고 선 정리하다 지침",
   "그래픽카드 시세 하루 열 번 확인", "직구 관세 계산기부터 돌려 봄", "해외 리뷰 번역기 돌려서 읽음",
   "중고 쿨거래 문구 보면 일단 의심", "박스 버릴지 한 시간째 고민", "가격 알림 걸고 하루 종일 봄",
   "새벽 오픈런 갔다가 품절만 봄", "인증샷 찍다가 한 시간 순삭", "빈 장식장 들여 채워 나가는 중",
   "예약 성공하고 취소 각 검색함", "파츠 정리함 사서 칸만 다 채움", "중고 장터 알림 켜 놓고 기다림",
   "방 어디에 둘지 재다가 밤샘함",
 ],
 'chiikawa': [
   "중복 뜨자마자 양도글 바로 올림", "캡슐 안 버리고 책상에 탑 쌓음", "랜덤깡 최애 빼고 다 나와 버림",
   "공구 배송 공지 하루 세 번 확인", "택 떼기 아까워 그대로 달고 다님", "일본 가챠 500엔에 눈 돌아감",
   "키링 세 개째 달고 다님", "가챠 앞에서 구성부터 검색해 봄", "시크릿 뜰 때까지 뽑다가 지침",
   "먼작귀 신상 알림 맞춰 놓음", "팝업 오픈런 가서 한정판 확보", "포토카드 교환 글 올리고 기다림",
   "탑로더에 스티커 붙여 꾸며 둠", "생일 카페 특전 챙기려 발품 팜", "산리오 신상 라인업 캡처해 둠",
   "쿠지 라스트원 노려 한 장 더 뽑음",
 ],
 'femcheck': [
   "포카 교환 글에 택포부터 확인", "슬리브 사러 다이소 매주 들름", "탑로더에 스티커 붙여 꾸며 둠",
   "양도 글에 반택 가능 여부 먼저 씀", "공구 총대 맡고 정산 폴더 만듦", "키링 여러 개 달아 가방 무거움",
   "생일 카페 특전 포카 쟁여 둠", "포토카드 앨범 벌써 세 권째", "인형 옷 갈아입히다 밤샘함",
   "가챠 중복 뜨면 교환 글 먼저 씀", "산리오 팝업 줄 서서 한정 굿즈 겟", "최애 포카 이중 슬리브로 봉인",
   "미공포 구하려고 밤새 디엠 돌림", "예절샷 찍으려고 앨범 들고 감", "교환 상대와 운송장 동시 발송",
   "메모지랑 사탕까지 같이 동봉함",
 ],
}
LEAD = {
 'lego': "브릭 분리기부터 스터드 각인까지. 레고 덕후라면 다 아는 16가지를 체크하고 이미지로 자랑해.",
 'gunpla': "프라탑부터 습식 데칼까지. 건프라·피규어 덕후의 16가지를 체크하고 이미지로 저장해.",
 'tcg': "통깡부터 한정 프로모 카드까지. 포켓몬·TCG 덕후의 16가지를 체크하고 이미지로 저장해.",
 'chiikawa': "가챠 중복부터 공구 배송 공지까지. 치이카와·산리오 덕후라면 다 아는 16가지를 체크하고 이미지로 자랑해.",
 'femcheck': "포카 교환·양도부터 생일 카페 특전까지. 여성 키덜트라면 한 번쯤 해 본 일 16가지를 모았어.",
 'malecheck': "장식장 조명부터 해외 직구까지. 남성 키덜트라면 한 번쯤 해 본 일 16가지를 모았어.",
}
for bid, items in COPY.items():
    b = by[bid]
    assert len(items) == 16, (bid, len(items))
    assert len(set(items)) == 16, (bid, 'dupe')
    tag = b['items'][0]['t']
    b['items'] = [{'n': x, 't': tag, 'h': ''} for x in items]
    if bid in LEAD:
        b['lead'] = LEAD[bid]

# 남성 5종 먼저 → 여성 5종
order = ['yongsan', 'lego', 'gunpla', 'tcg', 'malecheck', 'hongdae', 'seongsu', 'korea', 'chiikawa', 'femcheck']
new_boards = [by[i] for i in order]
lines[bi] = '  var BOARDS = ' + json.dumps(new_boards, ensure_ascii=False) + ';'
s = '\n'.join(lines)

# ── 2) 세그먼트: 남성 먼저 · 이모지 제거 ─────────────────────────
old_seg = '''  <button type="button" class="on" data-g="all" role="tab" aria-selected="true">전체(10)</button>
  <button type="button" data-g="f" role="tab" aria-selected="false">🎀 여성(5)</button>
  <button type="button" data-g="m" role="tab" aria-selected="false">🎮 남성(5)</button>'''
new_seg = '''  <button type="button" class="on" data-g="all" role="tab" aria-selected="true">전체(10)</button>
  <button type="button" data-g="m" role="tab" aria-selected="false">남성(5)</button>
  <button type="button" data-g="f" role="tab" aria-selected="false">여성(5)</button>'''
assert old_seg in s
s = s.replace(old_seg, new_seg)

# ── 3) 초기 정적 히어로 = 첫 판(용산·국전) ────────────────────────
reps = [
 ('<body data-group="f">', '<body data-group="m">'),
 ('<a class="back" id="bBack" href="/spot/hongdae/">홍대 지도 91곳 →</a>', '<a class="back" id="bBack" href="/spot/">전국 지도 보기 →</a>'),
 ('<section class="hero"><span class="sticker" id="bKicker">홍대·연남·합정 · 실제 매장 16곳</span><h1 id="bH1">홍대 가챠샵<br><em>빙고</em> 깨고 싶은 사람?</h1><p class="lead" id="bLead">가 본 곳만 탭해서 체크해. 16칸 다 채우면 네가 이 동네 주민. 결과는 이미지로 저장해서 단톡방에 박음.</p></section>',
  '<section class="hero"><span class="sticker" id="bKicker">용산·국제전자센터 · 실제 매장 16곳</span><h1 id="bH1">용산·국전<br><em>성지 빙고</em> 다 가 본 사람?</h1><p class="lead" id="bLead">용산 아이파크몰과 국제전자센터 9층까지, 실제로 있는 레고·피규어·게임·카드 성지 16곳만 담았어.</p></section>'),
]
for a, b in reps:
    assert a in s, a[:50]
    s = s.replace(a, b)

# ── 4) 균형 줄바꿈(2~3줄) ────────────────────────────────────────
i0 = s.index('  function balance2(ctx, text, maxW, size, weight){')
i1 = s.index('  function drawSticker(c, cx, cy, text, P){')
new_wrap = '''  function balanceN(ctx, words, maxW, k){
    var n = words.length, best = null;
    if (n < k) return null;
    var cuts = [];
    function evalCuts(){
      var lines = [], prev = 0, widths = [];
      for (var i = 0; i < cuts.length; i++){ lines.push(words.slice(prev, cuts[i]).join(" ")); prev = cuts[i]; }
      lines.push(words.slice(prev).join(" "));
      for (var j = 0; j < lines.length; j++){
        if (lines[j].replace(/\\s/g, "").length < 2) return;   // 외톨이 1글자 줄 금지
        var w = ctx.measureText(lines[j]).width;
        if (w > maxW) return;
        widths.push(w);
      }
      var mean = 0, q; for (q = 0; q < widths.length; q++) mean += widths[q]; mean /= widths.length;
      var v = 0; for (q = 0; q < widths.length; q++) v += (widths[q] - mean) * (widths[q] - mean);
      if (!best || v < best.v - 0.5) best = { v: v, lines: lines };
    }
    function rec(start){
      if (cuts.length === k - 1){ evalCuts(); return; }
      for (var i = start; i <= n - 1; i++){ cuts.push(i); rec(i + 1); cuts.pop(); }
    }
    rec(1);
    return best ? best.lines : null;
  }
  function wrapFit(ctx, text, maxW, maxLines, startSize, minSize, weight){
    var t = String(text||"").trim();
    var words = t.split(/\\s+/);
    for (var size=startSize; size>=minSize; size--){
      ctx.font = weight + ' ' + size + 'px ' + FONT;
      // 1줄에 들어가면 그대로
      if (ctx.measureText(t).width <= maxW) return { size:size, lines:[t] };
      if (maxLines < 2) continue;
      // 단어 경계 균형 분리: 2줄 먼저, 안 되면 3줄 (모든 줄 2글자 이상)
      if (words.length >= 2) {
        var b2 = balanceN(ctx, words, maxW, 2);
        if (b2) return { size:size, lines:b2 };
        if (maxLines >= 3 && words.length >= 3) {
          var b3 = balanceN(ctx, words, maxW, 3);
          if (b3) return { size:size, lines:b3 };
        }
      }
      // 공백이 없는 긴 단어: 글자 수 균형으로 2줄 분리
      if (t.indexOf(" ") < 0 && t.length >= 4) {
        var mid = Math.ceil(t.length/2);
        for (var off=0; off<4; off++){
          var k = mid + (off%2 ? Math.ceil(off/2) : -Math.ceil(off/2));
          if (k < 2 || t.length - k < 2) continue;
          var a3 = t.slice(0,k), b3 = t.slice(k);
          if (ctx.measureText(a3).width <= maxW && ctx.measureText(b3).width <= maxW) return { size:size, lines:[a3,b3] };
        }
      }
    }
    ctx.font = weight + ' ' + minSize + 'px ' + FONT;
    return { size:minSize, lines:[t] };
  }

'''
s = s[:i0] + new_wrap + s[i1:]

# drawCard: check 판은 3줄 허용 + 3줄일 때 아래로 살짝(배지 겹침 방지)
a = "      var fit = wrapFit(c, item.n, gw - 24, 2, board.kind === \"check\" ? 28 : 27, 18, '800');"
b = "      var fit = wrapFit(c, item.n, gw - 24, board.kind === \"check\" ? 3 : 2, board.kind === \"check\" ? 28 : 27, 18, '800');"
assert a in s
s = s.replace(a, b)
a = "      var lh = fit.size * 1.22;\n      for (var li=0; li<fit.lines.length; li++){\n        var ty = y + ch/2 + (li - (fit.lines.length - 1) / 2) * lh + 1;"
b = "      var lh = fit.size * 1.22;\n      var cy0 = y + ch/2 + (fit.lines.length >= 3 ? 6 : 0);\n      for (var li=0; li<fit.lines.length; li++){\n        var ty = cy0 + (li - (fit.lines.length - 1) / 2) * lh + 1;"
assert a in s
s = s.replace(a, b)

a = '  window.__bingoLines = function(id){ var b = boardById(id) || curBoard(); var cv = document.createElement("canvas"); var c = cv.getContext("2d"); var maxW = ((968-112) - 15*3) / 4 - 24; return b.items.map(function(it){ var f = wrapFit(c, it.n, maxW, 2, b.kind === "check" ? 28 : 27, 18, "800"); return { n: it.n, lines: f.lines, size: f.size }; }); };'
bnew = '  window.__bingoLines = function(id){ var b = boardById(id) || curBoard(); var cv = document.createElement("canvas"); var c = cv.getContext("2d"); var maxW = ((968-112) - 15*3) / 4 - 24; return b.items.map(function(it){ var f = wrapFit(c, it.n, maxW, b.kind === "check" ? 3 : 2, b.kind === "check" ? 28 : 27, 18, "800"); return { n: it.n, lines: f.lines, size: f.size }; }); };'
assert a in s
s = s.replace(a, bnew)

open(P, 'w', encoding='utf-8').write(s)
print('patched', len(orig), '->', len(s))
# length report
for bid, items in COPY.items():
    L = [len(x) for x in items]
    print(bid, 'min', min(L), 'max', max(L), [x for x in items if len(x) > 18])
