import os, sys, threading, http.server, socketserver, json
ROOT = os.path.abspath('.')
PORT = 8871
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
    pg.goto(f"http://127.0.0.1:{PORT}/?tab=map", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(6000)
    js = """()=>{
      const R=(e)=>{ if(!e) return null; const b=e.getBoundingClientRect(); return {y:+(b.y+scrollY).toFixed(1), top:+(b.top+scrollY).toFixed(1), bottom:+(b.bottom+scrollY).toFixed(1), left:+b.left.toFixed(1), right:+b.right.toFixed(1), w:+b.width.toFixed(1), h:+b.height.toFixed(1)}; };
      const q=(s)=>document.querySelector(s);
      const o={};
      o.meta=q('#kdMap .kdmap-meta'); o.links=q('#kdMap .kdmap-links'); o.my=q('#kdMyRoute'); o.route=q('#kdRoute');
      o.head=q('#kdRoute .kdroute-head'); o.title=q('#kdRoute .kdroute-title b');
      o.themes=q('#kdRouteThemes'); o.themesFirst=q('#kdRouteThemes .kdroute-theme');
      o.chips=q('#kdRouteChips'); o.chipFirst=q('#kdRouteChips .kdroute-chip');
      o.list=q('#kdMapList'); o.cardFirst=q('#kdMapList .kdm-card'); o.cardSecond=q('#kdMapList .kdm-card:nth-child(2)');
      o.metaText=q('#kdMapMeta');
      const out={};
      for (const k in o) out[k]=R(o[k]);
      out.texts={meta:q('#kdMapMeta')?q('#kdMapMeta').textContent:'', card1:o.cardFirst?o.cardFirst.textContent.replace(/\\s+/g,' ').slice(0,30):'', card2:o.cardSecond?o.cardSecond.textContent.replace(/\\s+/g,' ').slice(0,30):''};
      const cs=(s)=>{const e=q(s); if(!e) return null; const c=getComputedStyle(e); return {pt:c.paddingTop,pb:c.paddingBottom,mt:c.marginTop,mb:c.marginBottom,bt:c.borderTopWidth,pl:c.paddingLeft,pr:c.paddingRight};};
      out.css={meta:cs('#kdMap .kdmap-meta'), links:cs('#kdMap .kdmap-links'), my:cs('#kdMyRoute'), route:cs('#kdRoute'), head:cs('#kdRoute .kdroute-head'), themes:cs('#kdRouteThemes'), themeBtn:cs('#kdRouteThemes .kdroute-theme'), chips:cs('#kdRouteChips'), chipBtn:cs('#kdRouteChips .kdroute-chip'), list:cs('#kdMapList'), card:cs('#kdMapList .kdm-card')};
      // numeric gaps (element box to box)
      const g=(a,b)=> (out[a]&&out[b])?+(out[b].top-out[a].bottom).toFixed(1):null;
      out.gaps={
        meta_links:g('meta','links'), links_my:g('links','my'), my_route:g('my','route'),
        head_themes:g('head','themes'), title_themes:g('titlethemes'), themes_chips:g('themes','chips'),
        chips_card:g('chips','cardFirst'), card1_card2: out.cardFirst&&out.cardSecond?+(out.cardSecond.top-out.cardFirst.bottom).toFixed(1):null
      };
      out.titleThemes = out.themes && out.title ? +(out.themes.top-out.title.bottom).toFixed(1) : null;
      out.themeBtnThemes = out.themes && out.themesFirst ? +(out.themesFirst.top-out.themes.top).toFixed(1) : null;
      out.chipBtnChips = out.chips && out.chipFirst ? +(out.chipFirst.top-out.chips.top).toFixed(1) : null;
      out.chipsBottomPad = out.chips && out.chipFirst ? +(out.chips.bottom-out.chipFirst.bottom).toFixed(1) : null;
      out.themesBottomPad = out.themes && out.themesFirst ? +(out.themes.bottom-out.themesFirst.bottom).toFixed(1) : null;
      out.headPadBottom = out.head && out.title ? +(out.head.bottom-out.title.bottom).toFixed(1) : null;
      // horizontal symmetry
      const w=(s)=>{const e=q(s); if(!e) return null; const b=e.getBoundingClientRect(); return {l:+b.left.toFixed(1), r:+(innerWidth-b.right).toFixed(1)};};
      out.lr={head:w('#kdMap .kdmap-head'), meta:w('#kdMap .kdmap-meta'), links:w('#kdMap .kdmap-links'), my:w('#kdMyRoute'), route:w('#kdRoute'), list:w('#kdMapList'), card:w('#kdMapList .kdm-card')};
      out.vh=innerHeight; out.docH=document.documentElement.scrollHeight;
      return out;
    }"""
    print(json.dumps(pg.evaluate(js), ensure_ascii=False, indent=1))
    print('errs', errs[:5])
    b.close()
httpd.shutdown()
