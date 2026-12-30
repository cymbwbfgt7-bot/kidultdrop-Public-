# -*- coding: utf-8 -*-
import os, threading, http.server, socketserver, json, base64
ROOT = os.path.abspath('.')
PORT = 8875
OUT = 'work/beta-1231/round2'
class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
httpd = Q(("127.0.0.1", PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True, device_scale_factor=2,
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1")
    pg = ctx.new_page()
    errs=[]
    pg.on('console', lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)[:200]))
    pg.goto(f"http://127.0.0.1:{PORT}/tools/bingo/", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(2500)
    info = pg.evaluate("""()=>({
      seg:[...document.querySelectorAll('#bSeg button')].map(x=>x.textContent.trim()),
      chips:[...document.querySelectorAll('#bChips .bchip')].map(x=>x.textContent.trim()),
      group:document.body.getAttribute('data-group'),
      hero:document.getElementById('bH1').innerText,
      back:document.getElementById('bBack').textContent,
      title:document.title,
      v:window.__bingoValidate,
      url:location.search
    })""")
    print('INFO', json.dumps(info, ensure_ascii=False))
    print('EMOJI', pg.evaluate("()=>/🎀|🎮/.test(document.body.innerText)"))
    # 여성 탭 클릭 후 칩 순서
    pg.locator('#bSeg button[data-g="f"]').click(); pg.wait_for_timeout(400)
    print('FEM', pg.evaluate("()=>[...document.querySelectorAll('#bChips .bchip')].map(x=>x.textContent.trim())"))
    pg.locator('#bSeg button[data-g="m"]').click(); pg.wait_for_timeout(400)
    print('MALE', pg.evaluate("()=>[...document.querySelectorAll('#bChips .bchip')].map(x=>x.textContent.trim())"))
    print('MALE group', pg.evaluate("()=>document.body.getAttribute('data-group')"))

    # 줄바꿈/외톨이 검사 (체크 6종)
    res = pg.evaluate("""()=>{
      const ids=['lego','gunpla','tcg','malecheck','chiikawa','femcheck'];
      const out={};
      ids.forEach(id=>{
        const L=window.__bingoLines(id);
        out[id]=L.map(x=>({n:x.n, lines:x.lines, size:x.size}));
      });
      return out;
    }""")
    bad = []
    for bid, rows in res.items():
        for r in rows:
            lns = r['lines']
            if any(len(l.strip()) < 2 for l in lns): bad.append((bid, r))
            if len(lns) > 3: bad.append((bid, 'too many', r))
        sizes = [r['size'] for r in rows]
        nlines = [len(r['lines']) for r in rows]
        print(bid, 'sizes', min(sizes), max(sizes), 'lines', nlines)
        for r in rows:
            print('   ', r['size'], r['lines'])
    print('ORPHAN/BAD', bad)
    # 대표 PNG 2장: 레고 덕후 · 치이카와·산리오 (8칸 체크 상태)
    def dump(board_id, chk, name):
        data = pg.evaluate("""([id, chk])=>{ const cv = window.__bingoDraw(id, chk); return cv.toDataURL('image/png'); }""", [board_id, chk])
        with open(os.path.join(OUT, name + '.png'), 'wb') as f:
            f.write(base64.b64decode(data.split(',')[1]))
        print('saved', name)
    dump('lego', {0:1, 2:1, 4:1, 5:1, 7:1, 9:1, 12:1, 14:1}, 'r4-bingo-lego-copy')
    dump('chiikawa', {0:1, 1:1, 3:1, 4:1, 6:1, 8:1, 10:1, 13:1}, 'r4-bingo-chiikawa-copy')
    # 웹 화면 상단도 캡처(검수용)
    pg.evaluate("()=>window.scrollTo(0,0)")
    pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(OUT, 'r4-bingo-top.png'))
    print('errs', errs[:6])
    b.close()
httpd.shutdown()
