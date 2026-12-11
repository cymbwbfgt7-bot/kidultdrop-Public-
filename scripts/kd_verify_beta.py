"""베타 검증: 390/360pt 스크린샷 + 알약·토글·중고카드 제휴줄 수치."""
import sys, json, pathlib
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else "https://beta.kidultdrop.pages.dev/"
out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "shots/verify")
out.mkdir(parents=True, exist_ok=True)
JS = r"""
() => {
  const r = e => { if(!e) return null; const b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),rt:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height)}; };
  const nav=document.getElementById('bottomNav'), pill=document.getElementById('navInd');
  const nr=r(nav), pr=r(pill);
  const fem=document.getElementById('femToggle');
  const firstCard=document.querySelector('#list .used-row');
  const affInCard=document.querySelector('#list .used-row .kd-aff-card');
  const strip=firstCard?firstCard.querySelector('.used-strip'):null;
  return {
    vw:innerWidth, vh:innerHeight, view:window.__kdView,
    nav:nr, pill:pr,
    pillInside: (nr&&pr)? (pr.t>=nr.t+4 && pr.b<=nr.b-4) : null,
    pillMargin: (nr&&pr)? [pr.t-nr.t, nr.b-pr.b] : null,
    hotTop: (()=>{const h=document.querySelector('.bottom-nav .nav-hot'); const hr=r(h); return (hr&&nr)? hr.t-nr.t : null;})(),
    fem: fem? {rect:r(fem), vis:fem.offsetParent!==null, parent:fem.parentElement.className, on:fem.classList.contains('on')} : 'MISSING',
    sMode: !!document.querySelector('.kdgal-sort .s-mode'),
    usedRows: document.querySelectorAll('#list .used-row').length,
    usedCardAff: document.querySelectorAll('#list .used-row .kd-aff-card').length,
    affTopBoxHidden: (()=>{const b=document.getElementById('usedAffLine'); return b? b.hidden : 'none';})(),
    stripRect: r(strip), affRect: r(affInCard),
    affText: affInCard? affInCard.textContent.replace(/\s+/g,' ').trim().slice(0,60):'',
    galCards: document.querySelectorAll('#kdGalGrid .kg-card').length,
    calCards: document.querySelectorAll('#kdCalList .kdc').length,
    mapCanvas: !!document.querySelector('#kdMapCanvas canvas'),
    navBg: nav?getComputedStyle(nav).backgroundColor:null,
    navFilter: nav?getComputedStyle(nav).backdropFilter:null,
    lift: nav?getComputedStyle(nav).getPropertyValue('--kdnav-lift'):null
  };
}
"""
def shot(pg, name):
    pg.screenshot(path=str(out / f"{name}.png"), animations="disabled", timeout=20000)

with sync_playwright() as p:
    b = p.chromium.launch()
    for w,h in [(390,844),(360,780)]:
        ctx = b.new_context(viewport={"width":w,"height":h}, device_scale_factor=2, is_mobile=True, has_touch=True,
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1")
        pg = ctx.new_page()
        cdp = ctx.new_cdp_session(pg); cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
        pg.goto(url + ("?mode=male" if "?" not in url else "&mode=male"), wait_until="load", timeout=90000); pg.wait_for_timeout(3500)
        shot(pg, f"{w}_home")
        print(w, "home", json.dumps(pg.evaluate(JS), ensure_ascii=False))
        pg.evaluate("()=>document.querySelector('#bottomNav .nav-btn[data-nav=\"used\"]').click()")
        pg.wait_for_timeout(2600)
        print(w, "used", json.dumps(pg.evaluate(JS), ensure_ascii=False))
        shot(pg, f"{w}_used")
        pg.evaluate("()=>document.querySelector('#bottomNav .nav-btn[data-nav=\"gal\"]').click()")
        pg.wait_for_timeout(2600)
        print(w, "gal", json.dumps(pg.evaluate(JS), ensure_ascii=False))
        shot(pg, f"{w}_gal")
        # 갤러리에서 토글 탭 → 여성 모드
        try:
            pg.evaluate("()=>{const t=document.getElementById('femToggle'); const r=t.getBoundingClientRect(); t.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+r.width-6,clientY:r.top+r.height/2,pointerId:1,pointerType:'touch',bubbles:true})); t.dispatchEvent(new PointerEvent('pointerup',{clientX:r.left+r.width-6,clientY:r.top+r.height/2,pointerId:1,pointerType:'touch',bubbles:true}));}")
            pg.wait_for_timeout(1500)
        except Exception as e:
            print("toggle err", e)
        print(w, "gal-fem", json.dumps(pg.evaluate(JS), ensure_ascii=False))
        shot(pg, f"{w}_gal_female")
        # 되돌리기
        pg.evaluate("()=>{const t=document.getElementById('femToggle'); if(t.classList.contains('on')) t.click();}")
        pg.wait_for_timeout(1200)
        pg.evaluate("()=>document.querySelector('#bottomNav .nav-btn[data-nav=\"cal\"]').click()")
        pg.wait_for_timeout(2200)
        print(w, "cal", json.dumps(pg.evaluate(JS), ensure_ascii=False))
        shot(pg, f"{w}_cal")
        pg.evaluate("()=>document.querySelector('#bottomNav .nav-btn[data-nav=\"map\"]').click()")
        pg.wait_for_timeout(3000)
        print(w, "map", json.dumps(pg.evaluate(JS), ensure_ascii=False))
        shot(pg, f"{w}_map")
        pg.evaluate("()=>document.querySelector('#bottomNav .nav-btn[data-nav=\"home\"]').click()")
        pg.wait_for_timeout(2200)
        print(w, "home2", json.dumps(pg.evaluate(JS), ensure_ascii=False))
        shot(pg, f"{w}_home2")
        ctx.close()
    b.close()
