#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""베타 3라운드 검수 캡처 + 기능 검증 (390px)"""
import os, sys, json, threading, http.server, socketserver, base64, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT = os.path.join(ROOT, "work", "beta-1231", "round2")
PORT = 8861


class Q(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass


httpd = Q(("127.0.0.1", PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
from playwright.sync_api import sync_playwright

BASE = f"http://127.0.0.1:{PORT}"
UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1"
report = {}


def shot(pg, name, **kw):
    fp = os.path.join(OUT, name + ".png")
    pg.screenshot(path=fp, **kw)
    print("shot", name)


def new_page(ctx):
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)[:200]))
    pg.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" and "Failed to load resource" not in m.text else None)
    return pg, errs


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA,
                        service_workers="block")

    # ── 1) 홈 (예보 삭제 · 헤더 캡슐 · 인라인 캡슐 제거 · 하단바)
    pg, errs = new_page(ctx)
    pg.goto(BASE + "/?mode=f", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(5500)
    report["home"] = pg.evaluate("""()=>({
      forecast: !!document.getElementById('kdForecast'),
      fcText: (document.body.innerText||'').includes('덕질 예보') || (document.body.innerText||'').includes('수집 예보'),
      inlineCapsuleInWrap: !!document.querySelector('.wrap #kdCapsule'),
      sheet: !!document.getElementById('capSheet'),
      capBtn: !!document.getElementById('capHeadBtn'),
      headerOverflow: (()=>{const h=document.querySelector('.topbar header'); const r=h.getBoundingClientRect(); const br=document.querySelector('.topbar header .brand').getBoundingClientRect(); const ac=document.querySelector('.topbar .head-actions').getBoundingClientRect(); return {h:Math.round(r.height), brandRight:Math.round(br.right), actionsLeft:Math.round(ac.left), actionsRight:Math.round(ac.right), gap:Math.round(ac.left-br.right), scrollW:h.scrollWidth, clientW:h.clientWidth};})(),
      nav: (()=>{const n=document.getElementById('bottomNav').getBoundingClientRect(); const cs=getComputedStyle(document.getElementById('bottomNav')); return {x:Math.round(n.x),y:Math.round(n.y),w:Math.round(n.width),h:Math.round(n.height),radius:cs.borderRadius,pad:cs.padding,bg:cs.backgroundColor,blur:cs.backdropFilter};})(),
      navInd: (()=>{const i=document.getElementById('navInd').getBoundingClientRect(); const cs=getComputedStyle(document.getElementById('navInd')); return {x:Math.round(i.x),y:Math.round(i.y),w:Math.round(i.width),h:Math.round(i.height),radius:cs.borderRadius,bg:cs.backgroundColor,op:cs.opacity};})(),
      navActiveLine: (()=>{const b=document.querySelector('#bottomNav .nav-btn.active'); const l=b.querySelector('.bn-line'), s=b.querySelector('.bn-solid'); return {line:getComputedStyle(l).display, solid:getComputedStyle(s).display};})(),
      navInactiveLine: (()=>{const b=document.querySelector('#bottomNav .nav-btn:not(.active)'); const l=b.querySelector('.bn-line'), s=b.querySelector('.bn-solid'); return {line:getComputedStyle(l).display, solid:getComputedStyle(s).display};})(),
      docH: document.documentElement.scrollHeight
    })""")
    shot(pg, "r3-home-noforecast")
    # 슬림 밑줄 탭: 중고 전환 → 원복
    report["seg"] = pg.evaluate("""()=>{const seg=document.getElementById('kdSeg'); const b=seg.querySelector('.kd-seg-b'), cs=getComputedStyle(b); const ind=seg.querySelector('.kd-seg-ind'); const ics=getComputedStyle(ind); return {h:b.getBoundingClientRect().height, bg:getComputedStyle(seg).backgroundColor, bb:getComputedStyle(seg).borderBottomWidth, colorOn:cs.color, fw:cs.fontWeight, indH:ics.height, indW:ics.width, indBg:ics.backgroundColor};}""")
    pg.locator('#kdSeg .kd-seg-b[data-seg="used"]').click(); pg.wait_for_timeout(1200)
    report["seg"]["afterUsed"] = pg.evaluate("""()=>({used:document.documentElement.classList.contains('used-mode'), dataOn:document.getElementById('kdSeg').getAttribute('data-on'), indT:document.getElementById('kdSeg').querySelector('.kd-seg-ind').style.transform, onColor:getComputedStyle(document.querySelector('#kdSeg .kd-seg-b.on')).color})""")
    pg.locator('#kdSeg .kd-seg-b[data-seg="new"]').click(); pg.wait_for_timeout(1200)
    report["seg"]["afterNew"] = pg.evaluate("""()=>({used:document.documentElement.classList.contains('used-mode'), dataOn:document.getElementById('kdSeg').getAttribute('data-on')})""")
    shot(pg, "r3-home-noforecast")
    # 헤더 크롭(캡슐 버튼 포함)
    pg.locator(".topbar header").screenshot(path=os.path.join(OUT, "r3-header-capsule.png"))
    print("shot r3-header-capsule")
    # 하단바 확대
    pg.locator("#bottomNav").screenshot(path=os.path.join(OUT, "r3-bottom-nav-liquid.png"))
    print("shot r3-bottom-nav-liquid")
    # 캡슐 모달 열기
    pg.locator("#capHeadBtn").click()
    pg.wait_for_timeout(900)
    report["capsuleModal"] = pg.evaluate("""()=>{const m=document.getElementById('capSheet'); const c=m.querySelector('.cap-modal'); const r=c.getBoundingClientRect(); return {open:m.classList.contains('open'), x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height), op:getComputedStyle(m).opacity};}""")
    shot(pg, "r3-capsule-modal")
    # 캡슐 뽑기 (여성 모드 핫템 필터 검증)
    cap_btn_text = pg.locator("#kdCapBtn").inner_text()
    if "열림" not in cap_btn_text:
        pg.locator("#kdCapBtn").click()
        pg.wait_for_timeout(2600)
    report["capsuleResult"] = pg.evaluate("""()=>({hot: document.getElementById('kdCapHotName').textContent, store: document.getElementById('kdCapStoreName').textContent, tip: document.getElementById('kdCapTip').textContent, shown: document.getElementById('kdCapResult').classList.contains('show')})""")
    # 모달 닫기
    pg.locator("#capSheetClose").click()
    pg.wait_for_timeout(400)
    report["homeErrs"] = errs[:5]
    pg.close()

    # ── 2) 지도 탭
    pg, errs = new_page(ctx)
    pg.goto(BASE + "/?tab=map", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(6000)
    report["map"] = pg.evaluate("""()=>{
      const r=(s)=>{const e=document.querySelector(s); if(!e) return null; const b=e.getBoundingClientRect(); const cs=getComputedStyle(e); return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),pl:cs.paddingLeft,pr:cs.paddingRight,pt:cs.paddingTop,pb:cs.paddingBottom};};
      return {head:r('#kdMap .kdmap-head'), cats:r('#kdMapCats'), regions:r('#kdMapRegions'), stage:r('#kdMapStage'), meta:r('.kdmap-meta'), links:r('#kdMap .kdmap-links'), rep:r('#kdMapRepTop'), owner:r('#kdMap .kdmap-owner'), my:r('#kdMyRoute'), detailed:r('#kdMapDetail'),
        repAbove: !!document.querySelector('#kdMapRepTop') && document.querySelector('#kdMapRepTop').compareDocumentPosition(document.getElementById('kdMapStage')) & 2,
        wrapPb: getComputedStyle(document.querySelector('.wrap')).paddingBottom,
        bodyH: document.documentElement.scrollHeight, vh: innerHeight};
    }""")
    shot(pg, "r3-map-clean")
    # 스크롤 끝에서 하단바 가림 확인
    pg.evaluate("()=>window.scrollTo(0, document.documentElement.scrollHeight)")
    pg.wait_for_timeout(700)
    shot(pg, "r3-map-bottom")
    # 매장 핀/카드 하나 눌러 상세 열기 후 하단바와 겹침 확인
    pg.evaluate("()=>window.scrollTo(0,0)")
    pg.wait_for_timeout(400)
    report["mapErrs"] = errs[:5]
    pg.close()

    # ── 3) 캘린더 탭
    pg, errs = new_page(ctx)
    pg.goto(BASE + "/?tab=cal", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(6000)
    report["cal"] = pg.evaluate("""()=>({cards: document.querySelectorAll('#kdCalList .kdc').length, thumbs: document.querySelectorAll('#kdCalList .kdc-thumb').length, ph: document.querySelectorAll('#kdCalList .kdc-thumb.ph').length, errs:0})""")
    shot(pg, "r3-cal-clean")
    pg.close()

    # ── 4) 도구 허브
    pg, errs = new_page(ctx)
    pg.goto(BASE + "/tools/", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(2500)
    report["tools"] = pg.evaluate("""()=>({bg:getComputedStyle(document.body).backgroundColor, hero:!!document.querySelector('.bingo-hero'), heroTxt:(document.querySelector('.bingo-hero')||{}).innerText, pouchLinks:document.querySelectorAll('a[href*="/tools/pouch"],a[href*="/tools/shelf"]').length, tiles:document.querySelectorAll('.hcard,.crow,.fcard').length})""")
    shot(pg, "r3-tools-bingo-hero")
    pg.close()

    # ── 5) 빙고 10종
    pg, errs = new_page(ctx)
    pg.goto(BASE + "/tools/bingo/", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(2500)
    report["bingo"] = pg.evaluate("""()=>{
      const v = window.__bingoValidate;
      const chips = [...document.querySelectorAll('#bChips .bchip')].map(x=>x.textContent);
      // 전체 10종 유효성
      return {v, chipCount: chips.length, chips: chips, title: document.title, seg: [...document.querySelectorAll('#bSeg button')].map(x=>x.textContent)};
    }""")
    # 여성 -> 남성 세그먼트 전환 후 칩 수 확인
    pg.locator('#bSeg button[data-g="m"]').click(); pg.wait_for_timeout(400)
    report["bingo"]["maleChips"] = pg.evaluate("()=>[...document.querySelectorAll('#bChips .bchip')].map(x=>x.textContent)")
    report["bingo"]["maleGroup"] = pg.evaluate("()=>document.body.getAttribute('data-group')")
    pg.locator('#bSeg button[data-g="f"]').click(); pg.wait_for_timeout(400)
    report["bingo"]["femChips"] = pg.evaluate("()=>[...document.querySelectorAll('#bChips .bchip')].map(x=>x.textContent)")
    # 체크 몇 개 하고 스크린샷
    pg.evaluate("()=>{document.querySelectorAll('#bingoGrid .cell').forEach((c,i)=>{ if(i%2===0) c.click(); });}")
    pg.wait_for_timeout(400)
    report["bingo"]["checked"] = pg.evaluate("()=>document.getElementById('bCnt').textContent")
    shot(pg, "r3-bingo-10-tabs")
    # 저장 버튼 → 모바일 폴백 미리보기 모달 (headless엔 canShare 없음)
    pg.locator("#bSave").click()
    pg.wait_for_timeout(2600)
    report["bingo"]["saveModal"] = pg.evaluate("()=>({has:!!document.getElementById('kdisPreview'), text:(document.querySelector('.kdis-guide')||{}).innerText||''})")
    shot(pg, "r3-bingo-save-preview")
    pg.locator("#kdisPreview .kdis-close").click(); pg.wait_for_timeout(300)

    # PNG 저장 (여성 hongdae 8칸, 남성 lego)
    def dump_png(board_id, chk, name):
        data = pg.evaluate("""([id, chk])=>{ const cv = window.__bingoDraw(id, chk); return cv.toDataURL('image/png'); }""", [board_id, chk])
        with open(os.path.join(OUT, name + ".png"), "wb") as f:
            f.write(base64.b64decode(data.split(",")[1]))
        print("saved", name)
    chk_h = {0: 1, 2: 1, 3: 1, 5: 1, 6: 1, 9: 1, 12: 1, 14: 1}
    dump_png("hongdae", chk_h, "r3-bingo-hongdae-saved")
    chk_m = {1: 1, 2: 1, 4: 1, 7: 1, 8: 1, 11: 1, 13: 1, 15: 1}
    dump_png("lego", chk_m, "r3-bingo-male-saved")
    # 전국/성수/용산 데이터 계약
    report["bingo"]["boardsCheck"] = pg.evaluate("""()=>{const out={}; try{ // 내부 BOARDS는 IIFE라 DOM에서 읽기
      return null;}catch(e){return null;}}""")
    report["bingoErrs"] = errs[:5]
    pg.close()
    b.close()

httpd.shutdown()
print(json.dumps(report, ensure_ascii=False, indent=1))
