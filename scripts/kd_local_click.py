import asyncio, subprocess, socket, time, sys
from playwright.async_api import async_playwright
root="/workspace/work/kd-perf-fix"
s=socket.socket(); s.bind(("127.0.0.1",0)); port=s.getsockname()[1]; s.close()
srv=subprocess.Popen(["python3","-m","http.server",str(port),"--bind","127.0.0.1"],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1)
W=int(sys.argv[1]) if len(sys.argv)>1 else 390
H=int(sys.argv[2]) if len(sys.argv)>2 else 844
JS="""() => { const t=document.getElementById('femToggle');
  const r = t? t.getBoundingClientRect():null;
  const nav=document.getElementById('bottomNav'), pill=document.getElementById('navInd');
  const nr=nav?nav.getBoundingClientRect():null, pr=pill?pill.getBoundingClientRect():null;
  return { fem: t? {vis:t.offsetParent!==null, x:Math.round(r.left), y:Math.round(r.top), w:Math.round(r.width)} : 'MISSING',
           parent: t && t.parentElement ? t.parentElement.className : '',
           sMode: !!document.querySelector('.kdgal-sort .s-mode'),
           view: window.__kdView,
           affLine: (()=>{const b=document.getElementById('usedAffLine'); return b? b.hidden : 'none';})(),
           usedCards: document.querySelectorAll('#list .used-row').length,
           cardAff: document.querySelectorAll('#list .used-row .kd-aff-card').length,
           pillIn: (nr&&pr) ? (Math.round(pr.top-nr.top)>=4 && Math.round(nr.bottom-pr.bottom)>=4) : null,
           pillOff: (nr&&pr) ? [Math.round(pr.top-nr.top), Math.round(nr.bottom-pr.bottom)] : null,
           hotTop: (()=>{const h=document.querySelector('.nav-hot'); if(!h||!nr) return null; const hr=h.getBoundingClientRect(); return Math.round(hr.top-nr.top);})(),
           navH: nr?Math.round(nr.height):null }; }"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":W,"height":H})
        errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{port}/", wait_until="load", timeout=60000)
        await pg.wait_for_timeout(2000)
        for nav in ["used","gal","cal","map","home","used"]:
            await pg.evaluate("(n)=>document.querySelector('#bottomNav .nav-btn[data-nav=\"'+n+'\"]').click()", nav)
            await pg.wait_for_timeout(1400)
            print(nav, await pg.evaluate(JS))
        print("pageerrors:", errs[:6])
        await b.close()
    srv.terminate()
asyncio.run(main())
