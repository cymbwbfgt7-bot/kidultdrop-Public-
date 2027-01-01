#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""키덜트드롭 390px 모바일 E2E 스모크 — 콘솔 에러 0 · pageerror 0 · 깨진 이미지 0 · 가로 스크롤 넘침 0.

주요 화면(홈 / · 인기순 남/여 · 레고 카테고리 그리드 · 상세 모달 · 지도 매장 시트 · /tools/calc/?tab=customs ·
#gallery 키덜트존)을 390×844 뷰포트로 열어 확인합니다. 배포 직전(로컬 서버)과 직후(라이브)에 같은 스크립트를
씁니다.

  python3 scripts/e2e_smoke.py                         # https://kidultdrop.com 라이브
  python3 scripts/e2e_smoke.py --base http://127.0.0.1:8899   # 로컬 정적 서버
  python3 scripts/e2e_smoke.py --shots downloads/e2e-0102      # 화면별 390px 캡처 저장
  python3 scripts/e2e_smoke.py --json-out e2e.json

종료코드 0 = 전부 PASS, 1 = 하나라도 FAIL.
"""
import argparse
import json
import os
import re
import sys
import urllib.request

VIEWPORT = {"width": 390, "height": 844}
UA = ("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 "
      "(KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")

# ---------------------------------------------------------------------------
# 검사 도우미
# ---------------------------------------------------------------------------
JS_PROBE = r"""
() => {
  const vis = (el) => {
    try {
      if (!el) return false;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width >= 4 && r.height >= 4;
    } catch (e) { return false; }
  };
  const imgs = [...document.images].filter(i => {
    const src = i.currentSrc || i.src || "";
    if (!src) return false;
    if (/^data:/i.test(src) && src.length < 64) return false;
    return vis(i);
  });
  const broken = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => (i.currentSrc || i.src || "").slice(0, 140));
  const pending = imgs.filter(i => !i.complete).length;
  const de = document.documentElement;
  const sw = Math.max(de.scrollWidth || 0, document.body ? document.body.scrollWidth || 0 : 0);
  return {
    iw: window.innerWidth,
    sw: sw,
    overflow: sw > window.innerWidth + 1,
    imgTotal: imgs.length,
    imgPending: pending,
    broken: broken,
    cards: document.querySelectorAll(".card[data-item-id]").length,
    title: document.title
  };
}
"""


def short_err(s, n=160):
    return re.sub(r"\s+", " ", str(s or ""))[:n]


class Smoke:
    def __init__(self, base, shots, wait_scale=1.0):
        self.base = base.rstrip("/")
        self.shots = shots
        self.ws = wait_scale
        self.rows = []

    def add(self, name, ok, detail=""):
        self.rows.append({"name": name, "ok": bool(ok), "detail": detail})
        print(("PASS  " if ok else "FAIL  ") + name + (" — " + detail if detail else ""))

    def url(self, path):
        return self.base + path

    def shot(self, pg, name):
        if not self.shots:
            return
        os.makedirs(self.shots, exist_ok=True)
        try:
            pg.screenshot(path=os.path.join(self.shots, name + ".png"))
        except Exception:
            pass


def attach_error_collectors(pg, errs):
    def on_console(m):
        try:
            if m.type == "error":
                errs.append("console: " + short_err(m.text))
        except Exception:
            pass

    def on_pageerror(e):
        errs.append("pageerror: " + short_err(e))

    pg.on("console", on_console)
    pg.on("pageerror", on_pageerror)


# 업스트림(에누리·워커)이 잠시 5xx/429 를 돌려준 리소스 실패는 JS 오류가 아니라 일시 장애입니다.
# (사이트는 fallback 으로 정상 동작) 이 경우 같은 화면을 한 번 더 열어 재시도하고,
# 재시도 뒤에도 남으면 FAIL 로 보고합니다. pageerror·그 밖의 콘솔 오류는 즉시 FAIL.
NET_TRANSIENT_RE = re.compile(r"Failed to load resource: the server responded with a status of (?:5\d\d|429)\b")


def classify_errors(errs):
    hard, trans = [], []
    for e in errs:
        if NET_TRANSIENT_RE.search(e or ""):
            trans.append(e)
        else:
            hard.append(e)
    return hard, trans


def run_scenario(pg, sm, name, path, wait_ms, expect_cards=None, shot_name=None, after=None, errs=None, retries=2):
    """한 화면을 열어 에러·깨진 이미지·가로 넘침을 수집. after(pg)가 있으면 추가 동작 후 다시 측정."""
    if errs is None:
        errs = []
        attach_error_collectors(pg, errs)
    probe, extra, hard, trans = {}, None, [], []
    for attempt in range(1 + max(0, retries)):
        errs.clear()
        pg.goto(sm.url(path), wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(int(wait_ms * sm.ws))
        probe = pg.evaluate(JS_PROBE)
        if shot_name:
            sm.shot(pg, shot_name)
        extra = None
        if after:
            extra = after(pg)
            probe2 = pg.evaluate(JS_PROBE)
            probe["broken"] = probe2["broken"]
            probe["imgTotal"] = probe2["imgTotal"]
            probe["overflow"] = probe2["overflow"]
            probe["sw"] = probe2["sw"]
        hard, trans = classify_errors(errs)
        if not trans or attempt >= retries:
            break
        sm.shot(pg, (shot_name or name) + "-retry") if shot_name else None
        pg.wait_for_timeout(2500)
    n_err = len(hard) + len(trans)
    n_brk = len(probe.get("broken") or [])
    ok = (n_err == 0) and (n_brk == 0) and (not probe.get("overflow"))
    if expect_cards is not None:
        ok = ok and probe.get("cards", 0) >= expect_cards
    det = "cards=%s · img=%s · broken=%s · sw=%s/iw=%s · errors=%s" % (
        probe.get("cards"), probe.get("imgTotal"), n_brk, probe.get("sw"), probe.get("iw"), n_err)
    if trans and not hard:
        det += " (업스트림 일시 %d회, 재시도 후)" % len(trans)
    if hard:
        det += " · " + " | ".join(hard[:3])
    elif trans:
        det += " · " + " | ".join(trans[:2])
    if n_brk:
        det += " · broken: " + ", ".join(probe["broken"][:2])
    sm.add(name, ok, det)
    return probe, extra, (hard + trans)


def fee_of(text):
    m = re.search(r"([\d,]+)\s*원", str(text or ""))
    return int(m.group(1).replace(",", "")) if m else 0


def detail_min_total(sku, timeout=25):
    req = urllib.request.Request("https://kidultdrop.com/api/detail?sku=" + str(sku),
                                 headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        d = json.loads(r.read().decode("utf-8"))
    if not d.get("ok") or not d.get("malls"):
        return None
    return min(int(m.get("price") or 0) + fee_of(m.get("delivery")) for m in d["malls"])


def detail_lowest(sku, timeout=25):
    """라이브 /api/detail 의 배송비 포함 최저 몰(총액, mall dict) — 핫딜 레일 대조용(2027-01-02)."""
    req = urllib.request.Request("https://kidultdrop.com/api/detail?sku=" + str(sku),
                                 headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        d = json.loads(r.read().decode("utf-8"))
    malls = [m for m in (d.get("malls") or []) if m.get("price")]
    if not d.get("ok") or not malls:
        return None, None
    best = min(malls, key=lambda m: int(m.get("price") or 0) + fee_of(m.get("delivery")))
    return int(best["price"]) + fee_of(best.get("delivery")), best


def main(argv=None):
    ap = argparse.ArgumentParser(description="키덜트드롭 390px 모바일 E2E 스모크")
    ap.add_argument("--base", default="https://kidultdrop.com")
    ap.add_argument("--shots", default="")
    ap.add_argument("--json-out", default="")
    ap.add_argument("--wait-scale", type=float, default=1.0)
    ap.add_argument("--skip-contract", action="store_true", help="라이브 /api/detail 대조 생략")
    args = ap.parse_args(argv)

    try:
        from playwright.sync_api import sync_playwright
    except Exception as e:
        print("FAIL  Playwright 미설치 — pip install playwright && python -m playwright install --with-deps chromium")
        print(str(e))
        return 1

    sm = Smoke(args.base, args.shots, args.wait_scale)

    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport=VIEWPORT, device_scale_factor=2, is_mobile=True, has_touch=True,
                            user_agent=UA, locale="ko-KR")
        pg = ctx.new_page()
        page_errs = []
        attach_error_collectors(pg, page_errs)

        # 1) 홈 (남성 모드)
        run_scenario(pg, sm, "홈 / (남성) 390px", "/?mode=m", 9000, expect_cards=8, shot_name="01-home-male", errs=page_errs)

        # 1b) 홈 핫딜 레일 76352 — 레일 카드가 /api/detail 최저 몰·총액·배송비 표기·제휴 링크와 같은지(2027-01-02)
        if not args.skip_contract:
            try:
                rail = pg.evaluate("""() => {
                  const c = [...document.querySelectorAll('#top3Rail .top3-card')].find(x => /76352/.test(x.innerText || ''));
                  return c ? { text: (c.innerText || '').replace(/\\n/g, ' | '), href: c.getAttribute('href') || '' } : null;
                }""")
                if rail:
                    mm = re.search(r"([\d,]+)원", rail["text"])
                    shown = int(mm.group(1).replace(",", "")) if mm else 0
                    exp, bm = detail_lowest("76352")
                    href = rail["href"] or ""
                    url = str((bm or {}).get("url") or "")
                    fee = fee_of((bm or {}).get("delivery"))
                    ok = (exp is not None and shown and abs(exp - shown) <= max(1500, exp * 0.03)
                          and str((bm or {}).get("name") or "") in rail["text"]
                          and bool(url) and (href == url or href.endswith(url) or url in href)
                          and (href == url or "/go?u=" in href or "adpick" in href or "lpweb.kr" in href)
                          and (("배송비" in rail["text"] and ("%s원" % format(fee, ",")) in rail["text"]) if fee > 0 else True))
                    sm.add("핫딜 레일 76352 = /api/detail 최저 몰·총액·배송비 표기·최저 링크", ok,
                           "rail=%s · detail=%s %s fee=%s · %s" % (
                               shown, exp, (bm or {}).get("name"), fee, short_err(rail["text"], 70)))
            except Exception as e:
                sm.add("핫딜 레일 76352 정합성 대조", False, short_err(e))

        # 2) 홈 인기순 (여성 모드)
        run_scenario(pg, sm, "홈 인기순 여성 모드 390px", "/?mode=f", 9000, expect_cards=8, shot_name="02-home-female", errs=page_errs)

        # 3) 레고 카테고리 그리드 (남성) — 카드 수·가로 넘침·콘솔
        probe, _, _ = run_scenario(pg, sm, "레고 카테고리 그리드 390px", "/?mode=m&cat=lego", 10000,
                                   expect_cards=8, shot_name="03-lego-grid", errs=page_errs)

        # 3b) 레고 그리드 카드 표시가 ↔ /api/detail 배송비 포함 최저 (대표 품번, 화면에 있으면)
        if not args.skip_contract:
            try:
                cards = pg.evaluate("""() => [...document.querySelectorAll('.card[data-item-id]')].map(c => ({
                  id: c.getAttribute('data-item-id'), text: c.innerText.replace(/\\n/g, ' | ').slice(0, 170)
                }))""")
                for sku in ("76352", "71866", "76924", "75375"):
                    hit = next((c for c in cards if sku in (c.get("text") or "")), None)
                    if not hit:
                        continue
                    mm = re.search(r"([\d,]+)원", hit["text"])
                    shown = int(mm.group(1).replace(",", "")) if mm else 0
                    exp = detail_min_total(sku)
                    ok = exp is not None and shown and abs(exp - shown) <= max(1500, exp * 0.03)
                    sm.add("레고 그리드 카드 표시가 ↔ /api/detail 최저 (%s)" % sku, ok,
                           "card=%s · detail=%s · %s" % (shown, exp, short_err(hit["text"], 40)))
            except Exception as e:
                sm.add("레고 그리드 카드 가격 계약 대조", False, short_err(e))

        # 4) 상세 모달 — 레고 그리드에서 71866(있으면) 또는 첫 실시간 카드
        def open_modal(p):
            info = p.evaluate("""() => {
              const cards = [...document.querySelectorAll('.card[data-item-id]')];
              const pick = cards.find(c => /76352/.test(c.innerText)) || cards.find(c => /71866|76924/.test(c.innerText)) || cards[0];
              if (!pick) return null;
              const id = pick.getAttribute('data-item-id');
              const text = pick.innerText.replace(/\\n/g, ' | ').slice(0, 160);
              window.openDetail(id);
              return { id: id, text: text };
            }""")
            p.wait_for_timeout(6500)
            modal = p.evaluate("""() => {
              const m = document.getElementById('detailModal');
              if (!m) return null;
              const g = (id) => { const e = document.getElementById(id); return e ? e.innerText : null; };
              const r = m.querySelector('.modal') ? m.querySelector('.modal').getBoundingClientRect() : null;
              return {
                open: m.classList.contains('open'),
                price: g('detailNowPrice'), low: g('detailLowPrice'), total: g('detailBestTotal'),
                band: m.querySelector('.price-band-range') ? m.querySelector('.price-band-range').innerText : null,
                title: (m.querySelector('.detail-title') || {}).innerText || '',
                modalW: r ? Math.round(r.width) : 0
              };
            }""")
            return {"card": info, "modal": modal}

        _, extra, _ = run_scenario(pg, sm, "상세 모달 390px", "/?mode=m&cat=lego", 9000, shot_name="04-detail-modal",
                                   after=open_modal, errs=page_errs)
        if extra and extra.get("modal") and extra["modal"].get("open"):
            md = extra["modal"]
            info = extra.get("card") or {}
            card_price = None
            m = re.search(r"([\d,]+)원", str(info.get("text") or ""))
            if m:
                card_price = int(m.group(1).replace(",", ""))
            modal_price = int(re.sub(r"[^0-9]", "", md.get("price") or "0") or 0)
            same = bool(card_price and modal_price and abs(card_price - modal_price) <= max(1500, modal_price * 0.03))
            sm.add("상세 모달 — 카드 표시가 ↔ 모달 가격 일치", same,
                   "card=%s · modal=%s · %s" % (card_price, modal_price, short_err(md.get("title"), 40)))
            if md.get("band"):
                sm.add("상세 모달 — 가격대 라벨이 배송비 포함 기준", "배송비 포함" in md["band"], short_err(md["band"], 80))
            # /api/detail 최저 총액 계약 (로고 품번 76352·76924·75375·71866)
            if not args.skip_contract:
                mm = re.search(r"\b(76352|76924|75375|71866)\b", str(md.get("title") or "") + " " + str(info.get("text") or ""))
                if mm and modal_price:
                    try:
                        exp = detail_min_total(mm.group(1))
                        ok = exp is not None and abs(exp - modal_price) <= max(1500, exp * 0.03)
                        sm.add("상세 모달 — 표시가 ↔ /api/detail 배송비 포함 최저 (%s)" % mm.group(1), ok,
                               "modal=%s · detail_min_total=%s" % (modal_price, exp))
                    except Exception as e:
                        sm.add("상세 모달 — /api/detail 대조 (%s)" % mm.group(1), False, short_err(e))
        else:
            sm.add("상세 모달 열림", False, "모달이 열리지 않음")
        pg.evaluate("() => { const m = document.getElementById('detailModal'); if (m) m.classList.remove('open'); }")

        # 5) 지도 + 매장 시트
        def open_store(p):
            clicked = p.evaluate("""() => {
              const list = document.getElementById('kdMapList');
              const c = list ? (list.querySelector('.kdm-card') || list.querySelector('button,li,div[data-store]')) : null;
              if (!c) return null;
              const id = c.getAttribute('data-store');
              c.click();
              return { id: id, text: c.innerText.replace(/\\n/g, ' | ').slice(0, 100) };
            }""")
            p.wait_for_timeout(3500)
            d = p.evaluate("""() => {
              const d = document.getElementById('kdMapDetail');
              if (!d) return null;
              return { hidden: d.hidden, text: (d.innerText || '').slice(0, 120), w: Math.round(d.getBoundingClientRect().width) };
            }""")
            return {"clicked": clicked, "detail": d}

        _, extra, _ = run_scenario(pg, sm, "지도 매장 시트 390px", "/?mode=m&tab=map", 9000, shot_name="05-map-store",
                                   after=open_store, errs=page_errs)
        if extra and extra.get("detail"):
            d = extra["detail"]
            sm.add("지도 — 매장 클릭 시 상세 시트 열림", (not d.get("hidden")) and len(d.get("text") or "") > 10,
                   "w=%s · %s" % (d.get("w"), short_err(d.get("text"), 40)))
        else:
            sm.add("지도 — 매장 클릭 시 상세 시트 열림", False, "상세 시트 없음")

        # 6) 관부가세 계산기 ($150 경계: 22,894엔 면세 vs 22,895엔 과세)
        def calc(p):
            p.wait_for_timeout(1200)
            out = {}
            for price in ("22094", "22095"):
                p.fill("#impPrice", price)
                p.fill("#impLocalShip", "800")
                p.fill("#fxRate", "9.5")
                p.fill("#impUsd", "1450")
                p.click("#impGo")
                p.wait_for_timeout(400)
                out[price] = p.evaluate("""() => ({
                  usd: (document.getElementById('impUsdEq') || {}).innerText || '',
                  limit: (document.getElementById('impLimit') || {}).innerText || '',
                  verdict: (document.getElementById('impVerdict') || {}).innerText || '',
                  total: (document.getElementById('impTotal') || {}).innerText || ''
                })""")
            return out

        _, extra, _ = run_scenario(pg, sm, "관부가세 계산기 390px", "/tools/calc/?tab=customs", 1500,
                                   shot_name="06-calc-customs", after=calc, errs=page_errs)
        if extra:
            a = extra.get("22094") or {}
            c = extra.get("22095") or {}
            def usd_num(t):
                m = re.search(r"([0-9.]+)\s*달러", str(t or ""))
                return float(m.group(1)) if m else None
            u1, u2 = usd_num(a.get("usd")), usd_num(c.get("usd"))
            ok1 = (u1 is not None and u1 < 150 and "면세" in (a.get("limit") or "") and "과세" not in (a.get("limit") or "")
                   and f"{u1:.2f}" in (a.get("usd") or ""))
            ok2 = (u2 is not None and u2 > 150 and "과세" in (c.get("limit") or "")
                   and f"{u2:.2f}" in (c.get("usd") or ""))
            sm.add("계산기 — 22,894엔 = 149.99달러·면세 (표시=판정)", ok1,
                   "%s · %s · %s" % (a.get("usd"), a.get("limit"), short_err(a.get("verdict"), 30)))
            sm.add("계산기 — 22,895엔 = 150.01달러·과세 (표시=판정)", ok2,
                   "%s · %s · %s" % (c.get("usd"), c.get("limit"), short_err(c.get("verdict"), 30)))
        else:
            sm.add("계산기 — $150 경계 동작", False, "계산기 실행 실패")

        # 7) 키덜트존(#gallery)
        run_scenario(pg, sm, "키덜트존 #gallery 390px", "/?mode=m&gal=1", 8000, shot_name="07-gallery", errs=page_errs)

        # 8) 남성 인기순 회전 카드 가격 ↔ /api/detail 계약 — 그날 실제 노출된 레고 카드에서 품번을 추출해 대조
        #    (고정 4품번 존재를 요구하면 인기순 자동 회전으로 빠진 날 실패하므로 회전 비의존)
        if not args.skip_contract:
            try:
                pg.goto(sm.url("/?mode=m"), wait_until="domcontentloaded", timeout=60000)
                pg.wait_for_timeout(10000)
                cards = pg.evaluate("""() => [...document.querySelectorAll('.card[data-item-id]')].slice(0, 12).map(c => ({
                  id: c.getAttribute('data-item-id'), text: c.innerText.replace(/\\n/g, ' | ').slice(0, 180)
                }))""")
                picked = []
                for c in cards:
                    text = c.get("text") or ""
                    if not re.search(r"레고|[Ll][Ee][Gg][Oo]", text):
                        continue
                    m = re.search(r"\((\d{4,6})\)", text) or re.search(r"(?:^|[^0-9])(\d{5,6})(?:[^0-9]|$)", text)
                    if not m:
                        continue
                    sku = m.group(1)
                    if len(sku) == 4 and 1900 <= int(sku) <= 2100:
                        continue
                    if sku in [p[0] for p in picked]:
                        continue
                    picked.append((sku, c))
                    if len(picked) >= 4:
                        break
                checked = 0
                for sku, hit in picked:
                    mm = re.search(r"([\d,]+)원", hit["text"])
                    shown = int(mm.group(1).replace(",", "")) if mm else 0
                    exp = detail_min_total(sku)
                    ok = exp is not None and shown and abs(exp - shown) <= max(1500, exp * 0.03)
                    checked += 1
                    sm.add("인기순 카드 표시가 ↔ /api/detail 최저 (%s)" % sku, ok, "card=%s · detail=%s" % (shown, exp))
                sm.add("인기순 레고 카드 확인", checked >= 1,
                       "검증 %d종 (%s)" % (checked, "·".join(s for s, _ in picked) or "없음"))
            except Exception as e:
                sm.add("인기순 카드 가격 계약 대조", False, short_err(e))

        b.close()

    fails = [r for r in sm.rows if not r["ok"]]
    print("--- E2E smoke: %d/%d PASS, %d FAIL (base=%s, 390x844)" % (len(sm.rows) - len(fails), len(sm.rows), len(fails), sm.base))
    if args.json_out:
        with open(args.json_out, "w", encoding="utf-8") as f:
            json.dump({"base": sm.base, "rows": sm.rows}, f, ensure_ascii=False, indent=2)
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
