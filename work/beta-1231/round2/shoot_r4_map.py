# -*- coding: utf-8 -*-
import os, threading, http.server, socketserver, json
ROOT = os.path.abspath('.')
PORT = 8887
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
    # 1) 지도 탭 390px — 상단부터 차례로(스크롤 위치 조정) 캡처
    pg = ctx.new_page()
    pg.goto(f"http://127.0.0.1:{PORT}/?tab=map", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(6000)
    info = pg.evaluate("""()=>{
      const R=(s)=>{const e=document.querySelector(s); if(!e) return null; const b=e.getBoundingClientRect(); return {top:+(b.top+scrollY).toFixed(1), bottom:+(b.bottom+scrollY).toFixed(1), left:+b.left.toFixed(1), right:+b.right.toFixed(1), h:+b.height.toFixed(1)};};
      return {meta:R('#kdMap .kdmap-meta'), links:R('#kdMap .kdmap-links'), my:R('#kdMyRoute'), route:R('#kdRoute'), border:getComputedStyle(document.getElementById('kdRoute')).borderTopWidth+' '+getComputedStyle(document.getElementById('kdRoute')).borderTopColor,
        head:R('#kdRoute .kdroute-head'), title:R('#kdRoute .kdroute-title b'), themes:R('#kdRouteThemes'), theme1:R('#kdRouteThemes .kdroute-theme'), chips:R('#kdRouteChips'), chip1:R('#kdRouteChips .kdroute-chip'),
        first:R('#kdMapList .kdm-card'), second:R('#kdMapList .kdm-card:nth-child(2)'), card1txt:(document.querySelector('#kdMapList .kdm-card')||{}).innerText?.slice(0,20)};
    }""")
    print(json.dumps(info, ensure_ascii=False))
    # 스크롤: 노선 구간이 시원하게 다 들어오는 위치
    pg.evaluate("()=>window.scrollTo(0, 455)")
    pg.wait_for_timeout(700)
    pg.screenshot(path=os.path.join(OUT, 'r4-map-airy.png'))
    # 하단바 가림 확인(끝까지 스크롤)
    pg.evaluate("()=>window.scrollTo(0, document.documentElement.scrollHeight)")
    pg.wait_for_timeout(900)
    pg.screenshot(path=os.path.join(OUT, 'r4-map-bottom.png'))
    vis = pg.evaluate("""()=>{const v=(s)=>{const e=document.querySelector(s); return e?getComputedStyle(e).display:null;}; const nav=document.getElementById('bottomNav'); const nb=nav.getBoundingClientRect(); return {kdfaq:v('.kdfaq'), kdsum: v('.kdsum'), kded: v('.kd-editorial'), navTop: Math.round(nb.top), lastEl: (()=>{const l=document.getElementById('kdMapMore'); const r=l.getBoundingClientRect(); return Math.round(r.bottom);})()};}""")
    print('map bottom vis', vis)
    pg.close()
    # 2) 다른 탭에서 정적 섹션 숨김 확인
    for q in ['', '?tab=map', '?tab=cal', '?gal=1']:
        pg = ctx.new_page()
        pg.goto(f"http://127.0.0.1:{PORT}/{q}", wait_until="domcontentloaded", timeout=30000)
        pg.wait_for_timeout(3500)
        r = pg.evaluate("""()=>{const v=(s)=>{const e=document.querySelector(s); if(!e) return null; return getComputedStyle(e).display;}; return {kdfaq:v('.kdfaq'), kded:v('.kd-editorial'), kdsum:v('.kdsum')};}""")
        print(q or 'home', json.dumps(r))
        pg.close()
    b.close()
httpd.shutdown()
