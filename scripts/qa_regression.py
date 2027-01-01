#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""버그 3건 영구 회귀 테스트 (2027-01-02) — 두 번 다시 재발하지 않게 자동 검증합니다.

  ① 71866 모달 가격대 라벨 ↔ 계산식: `priceStats` 의 low/high(배송비 포함 총액)와
     `makePriceBandBox` 라벨("실제 가격대(배송비 포함)")이 같은 기준인지 — 소스 JS 함수를 그대로
     quickjs 로 실행해 실제 마크업까지 확인합니다.
  ② 대표 레고 품번(76352·76924·75375·71866) 그리드/인기순 표시가 ↔ /api/detail 배송비 포함 최저:
     카드 가격을 정하는 `kdAffVerifiedFromMalls` 를 실제 /api/detail 응답 픽스처로 실행해
     독립 계산(파이썬 min(price+fee))과 일치하는지, 인기순·핫딜 데이터의 제휴 카드가 그 값을
     쓰도록 배선됐는지(`kdSkuOf` 추출·`__kdV` 적용) 확인합니다.
  ③ /tools/calc/?tab=customs $150 경계: `usdText` 를 22,894엔(149.995달러·면세)과
     22,895엔(150.002달러·과세)에 실행해 표시 달러와 판정이 절대 모순되지 않는지 확인합니다.
  ④ rotate_popular 남성 최상단 규칙: 1위 레고 · 상위 4위 안 레고 ≥2종 · PC주변기기 0종.

  python3 scripts/qa_regression.py            # 오프라인(저장된 픽스처) — CI 게이트용
  python3 scripts/qa_regression.py --live     # + 라이브 /api/detail 실측 대조
"""
import argparse
import datetime
import json
import os
import subprocess
import sys
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
if HERE not in sys.path:
    sys.path.insert(0, HERE)

LIVE = "https://kidultdrop.com"
FIXTURES = os.path.join(HERE, "tests", "fixtures")
REP_SKUS = ("76352", "76924", "75375", "71866")
EXPECT_TOTAL = {"76352": 154710, "76924": 54170, "75375": 88650, "71866": 46660}


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def home_asset(kind):
    """index.html 이 참조하는 분리 자산 파일(해시 파일명)을 찾아 읽습니다."""
    import re
    idx = read("index.html")
    if kind == "rest":
        m = re.search(r'src="(/assets/kd-home-app-rest-[^"]+\.js)"', idx)
    elif kind == "core":
        m = re.search(r'src="(/assets/kd-home-app-core-[^"]+\.js)"', idx)
    else:
        m = None
    if not m:
        raise RuntimeError("자산 참조를 찾지 못했습니다: " + kind)
    return read(m.group(1).lstrip("/"))


# ── JS 함수 추출(중괄호 매칭) ──────────────────────────────────────────────
def extract_js_function(src, name):
    i = src.find("function " + name + "(")
    if i < 0:
        i = src.find("function " + name + " (")
    if i < 0:
        raise ValueError("function not found: " + name)
    j = src.index("{", i)
    depth = 0
    k = j
    n = len(src)
    state = None
    while k < n:
        c = src[k]
        if state in ("'", '"'):
            if c == "\\":
                k += 2
                continue
            if c == state:
                state = None
        elif state == "line":
            if c == "\n":
                state = None
        elif state == "block":
            if c == "*" and k + 1 < n and src[k + 1] == "/":
                state = None
                k += 2
                continue
        else:
            if c == "/" and k + 1 < n and src[k + 1] == "/":
                state = "line"
                k += 2
                continue
            if c == "/" and k + 1 < n and src[k + 1] == "*":
                state = "block"
                k += 2
                continue
            if c == "'":
                state = "'"
            elif c == '"':
                state = '"'
            elif c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0:
                    return src[i:k + 1]
        k += 1
    raise ValueError("unterminated function: " + name)


def fee_of(delivery):
    """파이썬 독립 계산용 배송비 파서(픽스처의 '4,000원' · '무료배송' 형식)."""
    import re
    m = re.search(r"([\d,]+)\s*원", str(delivery or ""))
    return int(m.group(1).replace(",", "")) if m else 0


class Checks(object):
    def __init__(self):
        self.rows = []

    def add(self, name, ok, detail=""):
        self.rows.append((name, bool(ok), detail))
        print(("PASS  " if ok else "FAIL  ") + name + (" — " + detail if detail else ""))


def js_env():
    """실제 사이트 JS 함수들을 그대로 담은 quickjs 실행 환경."""
    import quickjs
    core = home_asset("core")
    rest = home_asset("rest")
    calc = read("tools/calc/index.html")
    parts = []
    # KD_SHIP_DOUBT_RE 상수
    for line in core.splitlines():
        if line.strip().startswith("const KD_SHIP_DOUBT_RE"):
            parts.append(line.strip())
            break
    for fn in ("parseDelivery", "mallFee", "shipKnown", "medianOf", "safePriceFields", "priceStats", "fmt"):
        parts.append(extract_js_function(core, fn))
    for fn in ("mallSortByTotal", "filterOutlierMalls", "makePriceBandBox", "kdAffVerifiedFromMalls", "kdAffSkuOf"):
        parts.append(extract_js_function(rest, fn))
    parts.append(extract_js_function(calc, "usdText"))
    ctx = quickjs.Context()
    ctx.eval("\n".join(parts))
    return ctx, core, rest, calc


def main(argv=None):
    ap = argparse.ArgumentParser(description="버그 3건 회귀 테스트")
    ap.add_argument("--live", action="store_true", help="라이브 /api/detail 실측 대조 포함")
    args = ap.parse_args(argv)
    c = Checks()

    try:
        ctx, core, rest, calc = js_env()
    except Exception as e:
        c.add("JS 회귀 환경 준비(quickjs 함수 추출)", False, str(e)[:120])
        fails = len([1 for r in c.rows if not r[1]])
        print("--- %d/%d PASS, %d FAIL" % (len(c.rows) - fails, len(c.rows), fails))
        return 1

    # ── ① 71866 가격대 라벨 ↔ 계산식 ────────────────────────────────────────
    try:
        fx71866 = json.load(open(os.path.join(FIXTURES, "detail_71866.json"), encoding="utf-8"))
        malls = fx71866["malls"]
        tot = [m["price"] + fee_of(m.get("delivery")) for m in malls]
        py_low, py_high = min(tot), max(tot)
        prod_low, prod_high = min(m["price"] for m in malls), max(m["price"] for m in malls)
        res = json.loads(ctx.eval(
            "(function(){var st=priceStats({malls:%s,now:%d,orig:54900});"
            "var box=makePriceBandBox({now:%d,orig:54900,refMedian:0},{stats:st});"
            "return JSON.stringify({st:st,box:box});})()" % (
                json.dumps(malls, ensure_ascii=False), py_low, py_low)))
        st = res["st"]
        box = res["box"]
        c.add("① priceStats low/high = 배송비 포함 총액 범위(상품가 범위 아님)",
              st["low"] == py_low and st["high"] == py_high and st["low"] != prod_low,
              "priceStats=%s~%s · 파이썬 총액=%s~%s · 상품가=%s~%s" % (
                  st["low"], st["high"], py_low, py_high, prod_low, prod_high))
        c.add("① 모달 가격대 라벨 '실제 가격대(배송비 포함)' + 총액 숫자 일치",
              ("실제 가격대(배송비 포함)" in box) and ("실제 가격대(상품가)" not in box)
              and ("46660원 ~ 52900원" in box.replace(",", "")),
              "라벨·숫자 = 실제 가격대(배송비 포함) 46,660원 ~ 52,900원")
        c.add("① 소스에 '실제 가격대(상품가)' 잔존 0건",
              "실제 가격대(상품가)" not in rest and rest.count("실제 가격대(배송비 포함)") >= 1,
              "rest JS 라벨 %d회" % rest.count("실제 가격대(배송비 포함)"))
    except Exception as e:
        c.add("① 71866 가격대 라벨 회귀", False, str(e)[:140])

    # ── ② 대표 레고 품번: 카드 표시가 ↔ /api/detail 최저 총액 계약 ──────────────
    try:
        mismatch = []
        for sku in REP_SKUS:
            fx = json.load(open(os.path.join(FIXTURES, "detail_%s.json" % sku), encoding="utf-8"))
            py_min = min(m["price"] + fee_of(m.get("delivery")) for m in fx["malls"])
            v = json.loads(ctx.eval("(function(){var v=kdAffVerifiedFromMalls(%s); return JSON.stringify(v);})()"
                                    % json.dumps(fx["malls"], ensure_ascii=False)))
            if not v or v["total"] != py_min or py_min != EXPECT_TOTAL[sku]:
                mismatch.append("%s: js=%s py=%s exp=%s" % (sku, (v or {}).get("total"), py_min, EXPECT_TOTAL[sku]))
        c.add("② 대표 4품번 카드 최저가 = /api/detail 배송비 포함 최저(불일치 0)", len(mismatch) == 0,
              " / ".join("%s=%s" % (s, EXPECT_TOTAL[s]) for s in REP_SKUS) if not mismatch else "; ".join(mismatch))

        # 인기순·핫딜 데이터의 제휴 카드가 실제 최저가로 덮이도록: SKU 추출 + 제휴 카드 배선 확인
        import popular_common as pc
        rot = pc.load_json(pc.ROTATION_FILE, {}) or {}
        hd = pc.load_hotdeals(ROOT)
        # 대표 품번 고정 대표 제목 픽스처 — 인기순 회전은 매일 바뀌므로 그날 상위에서 빠져도
        # kdAffSkuOf 추출 로직 자체는 매일 검증한다(오늘 데이터에 실제 제목이 있으면 그것도 함께 검증).
        rep_titles = json.load(open(os.path.join(FIXTURES, "rep_sku_titles.json"), encoding="utf-8"))
        miss_sku = []
        n_live, n_fix = 0, 0
        for sku in REP_SKUS:
            ok = False
            # 실제 제목(오늘 인기순·핫딜) → 고정 대표 제목 픽스처 순으로 JS kdAffSkuOf 실행
            cand_titles = []
            for d in (rot.get("male") or []) + (rot.get("female") or []) + hd["male"] + hd["female"]:
                if d and sku in str(d.get("title") or ""):
                    cand_titles.append({"title": d.get("title"), "cat": d.get("cat") or "lego"})
            n_live += len(cand_titles)
            for t in (rep_titles.get(sku) or []):
                n_fix += 1
                cand_titles.append({"title": t, "cat": "lego"})
            for ct in cand_titles:
                got = str(ctx.eval("kdAffSkuOf(%s)" % json.dumps(ct, ensure_ascii=False)))
                if got == sku:
                    ok = True
                    break
                if got:
                    miss_sku.append("%s→%s" % (sku, got))
                    break
            if not ok and not any(m.startswith(sku + "→") for m in miss_sku):
                miss_sku.append(sku)
        c.add("② 인기순·핫딜 레고 카드 → 품번 추출(kdAffSkuOf) 4/4", len(miss_sku) == 0,
              ("오추출: " + ",".join(miss_sku)) if miss_sku else
              "76352·76924·75375·71866 (오늘 인기순·핫딜 제목 %d건 + 고정 대표 제목 %d건)" % (n_live, n_fix))
        wiring = all(k in rest for k in (
            "function kdReconcileAffCards", "function kdAffVerifySku", '"/api/detail?sku="',
            "kdAffVGet(ad)", "kdAffVGet(d)", "affVerified", "kdReconcileAffCards(visibleItems"))
        c.add("② 그리드·인기순·모달이 /api/detail 검증가(__kdV)를 쓰도록 배선", wiring,
              "kdReconcileAffCards · kdAffVerifySku · __kdV 적용 3곳")
        # 정적 제휴 카드가 실제 최저가보다 싸게(오류) 적혀 있지 않은지: 큐레이션 가 >= 검증 최저
        bad = []
        for d in hd["male"] + hd["female"]:
            t = str(d.get("title") or "")
            for s in REP_SKUS:
                if s in t and float(d.get("now") or 0) < EXPECT_TOTAL[s]:
                    bad.append("%s hotdeal now=%s < %s" % (s, d.get("now"), EXPECT_TOTAL[s]))
        for d in (rot.get("male") or []) + (rot.get("female") or []):
            t = str(d.get("title") or "")
            for s in REP_SKUS:
                if s in t and float(d.get("now") or 0) < EXPECT_TOTAL[s]:
                    bad.append("%s rotation now=%s < %s" % (s, d.get("now"), EXPECT_TOTAL[s]))
        c.add("② 큐레이션 제휴가가 실제 최저가보다 낮게 적힌 카드 0건", len(bad) == 0, "; ".join(bad)[:100] or "0건")

        # 2027-01-02: 핫딜 레일 76352 — 큐레이션 항목이 실판매처 최저(11번가 151,210+배송비 3,500=154,710)와
        # 같은 가격·같은 몰·같은 제휴 링크(/go?u=...)·배송비 표기인지(레일·그리드·모달 통일 회귀).
        fx52 = json.load(open(os.path.join(FIXTURES, "detail_76352.json"), encoding="utf-8"))
        best52 = min(fx52["malls"], key=lambda m: m["price"] + fee_of(m.get("delivery")))
        total52 = best52["price"] + fee_of(best52.get("delivery"))
        rail52 = [d for d in hd["male"] if "76352" in str(d.get("title") or "")]
        d52 = rail52[0] if rail52 else {}
        link52 = str(d52.get("link") or "")
        link52_q = urllib.parse.unquote(link52[len("/go?u="):]) if link52.startswith("/go?u=") else ""
        rail52_ok = (bool(d52) and int(d52.get("now") or 0) == total52
                     and str(d52.get("mall") or "") == best52["name"]
                     and link52.startswith("/go?u=") and "11st.co.kr/products/9698370192" in link52_q
                     and fee_of(d52.get("delivery")) == fee_of(best52.get("delivery")))
        c.add("② 핫딜 레일 76352 = 실판매처 최저(11번가 154,710원) · 같은 몰 · 배송비 표기 · /go 제휴 링크",
              rail52_ok,
              "now=%s mall=%s delivery=%s link=%s · 최저=%s %s" % (
                  d52.get("now"), d52.get("mall"), d52.get("delivery"), link52[:64], total52, best52["name"]))
    except Exception as e:
        c.add("② 대표 품번 가격 계약", False, str(e)[:140])

    # ── ③ 관부가세 계산기 $150 경계 ──────────────────────────────────────────
    try:
        c.add("③ 계산기 소스 — usdText 사용 · goodsUSD.toFixed(0) 제거",
              ("function usdText(" in calc) and ("goodsUSD.toFixed(0)" not in calc)
              and calc.count("usdText(goodsUSD, limit, dutiable)") >= 3,
              "usdText %d회" % calc.count("usdText(goodsUSD, limit, dutiable)"))
        cases = [
            (149.9951724137931, 150, False, "149.99달러"),   # 22,894엔 → 면세
            (150.00172413793103, 150, True, "150.01달러"),   # 22,895엔 → 과세
            (150.0, 150, False, "150.00달러"),               # 정확히 150달러 → 면세(한도 이내)
            (150.999, 150, True, "151.00달러"),
            (199.995, 200, False, "199.99달러"),             # 미국 $200 경계
            (200.001, 200, True, "200.01달러"),
        ]
        bad = []
        for v, lim, dut, exp in cases:
            got = str(ctx.eval("usdText(%r, %d, %s)" % (v, lim, "true" if dut else "false")))
            num = float(got.replace("달러", ""))
            contradict = (dut and num <= lim) or ((not dut) and num > lim)
            if got != exp or contradict or not got.endswith("달러") or len(got.split(".")[-1].rstrip("달러")) != 2:
                bad.append("%s→%s(exp %s)" % (v, got, exp))
        c.add("③ $150·$200 경계 표시 달러 = 소수 2자리 · 판정과 모순 0", len(bad) == 0,
              "149.99(면세) / 150.01(과세) / 150.00(정확히 한도)" if not bad else "; ".join(bad))
        # 실제 기본값(엔 9.5원 · 달러 1450원)으로 22,894 / 22,895엔 계산식 그대로 검증
        def goods_usd(price, local_ship, fx=9.5, usd=1450):
            return (price + local_ship) * fx / usd
        u1, u2 = goods_usd(22094, 800), goods_usd(22095, 800)
        d1, d2 = u1 > 150, u2 > 150
        s1 = str(ctx.eval("usdText(%r, 150, %s)" % (u1, "true" if d1 else "false")))
        s2 = str(ctx.eval("usdText(%r, 150, %s)" % (u2, "true" if d2 else "false")))
        c.add("③ 22,894엔=면세·149.99달러 / 22,895엔=과세·150.01달러",
              (not d1) and d2 and s1 == "149.99달러" and s2 == "150.01달러",
              "u1=%.6f→%s / u2=%.6f→%s" % (u1, s1, u2, s2))
    except Exception as e:
        c.add("③ 관부가세 계산기 경계 회귀", False, str(e)[:140])

    # ── ④ rotate_popular 남성 최상단 규칙 ───────────────────────────────────
    try:
        import rotate_popular as rp
        import popular_common as pc
        rot = pc.load_json(pc.ROTATION_FILE, {}) or {}
        state = pc.load_json(pc.STATE_FILE, {}) or {}
        allow = pc.load_allowlist(ROOT)
        hotdeals = pc.load_hotdeals(ROOT)
        queue = pc.load_queue(ROOT)
        probs = rp.run_check(str(rot.get("date")), rot, state, allow, hotdeals, queue)
        male = rot.get("male") or []
        top4_lego = sum(1 for x in male[:4] if str(x.get("cat") or "") == "lego")
        per4 = [x.get("title") for x in male[:4] if rp.is_pc_periph(x)]
        ok = (not probs) and len(male) == 10 and male and str(male[0].get("cat")) == "lego" \
            and top4_lego >= 2 and not per4
        c.add("④ rotate_popular --check + 남성 1위 레고 · 상위 4위 레고≥2 · PC주변기기 0",
              ok, "date=%s · 레고 %d종 · PC주변기기 %d" % (rot.get("date"), top4_lego, len(per4))
              + ("" if not probs else " · 문제: " + "; ".join(probs[:2])))
    except Exception as e:
        c.add("④ rotate_popular 남성 최상단 규칙", False, str(e)[:140])

    # ── ④b 라이브 실측 대조(선택) ───────────────────────────────────────────
    if args.live:
        try:
            bad = []
            for sku in REP_SKUS:
                req = urllib.request.Request(LIVE + "/api/detail?sku=" + sku,
                                             headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"})
                with urllib.request.urlopen(req, timeout=30) as r:
                    d = json.loads(r.read().decode("utf-8"))
                if not d.get("ok") or not d.get("malls"):
                    bad.append("%s: 상세 응답 없음" % sku)
                    continue
                live_min = min(m["price"] + fee_of(m.get("delivery")) for m in d["malls"])
                v = json.loads(ctx.eval("(function(){var v=kdAffVerifiedFromMalls(%s); return JSON.stringify(v);})()"
                                        % json.dumps([{"name": m["name"], "price": m["price"], "delivery": m.get("delivery", "")}
                                                      for m in d["malls"]], ensure_ascii=False)))
                if not v or v["total"] != live_min:
                    bad.append("%s: js=%s live=%s" % (sku, (v or {}).get("total"), live_min))
            c.add("④b 라이브 /api/detail 4품번 — 카드 계산식과 배송비 포함 최저 일치", len(bad) == 0,
                  "불일치 0" if not bad else "; ".join(bad)[:140])
            idx = urllib.request.urlopen(urllib.request.Request(LIVE + "/", headers={"User-Agent": "Mozilla/5.0"}),
                                         timeout=30).read().decode("utf-8", "replace")
            import re as _re
            mrest = _re.search(r'src="(/assets/kd-home-app-rest-[^"]+\.js)"', idx)
            js = ""
            if mrest:
                js = urllib.request.urlopen(urllib.request.Request(LIVE + mrest.group(1), headers={"User-Agent": "Mozilla/5.0"}),
                                            timeout=30).read().decode("utf-8", "replace")
            c.add("④b 라이브 배포본 — 새 라벨·가격 재판정 스크립트 반영",
                  ("실제 가격대(배송비 포함)" in js) and ("function kdReconcileAffCards" in js)
                  and ("실제 가격대(상품가)" not in js),
                  "asset=%s" % (mrest.group(1) if mrest else "?"))
            # 2027-01-02: 라이브 홈 핫딜 레일 76352 ↔ 라이브 /api/detail 최저 몰·총액·제휴 링크
            req52 = urllib.request.Request(LIVE + "/api/detail?sku=76352",
                                           headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"})
            with urllib.request.urlopen(req52, timeout=30) as r52:
                d52l = json.loads(r52.read().decode("utf-8"))
            m52 = [m for m in (d52l.get("malls") or []) if m.get("price")]
            best52l = min(m52, key=lambda m: m["price"] + fee_of(m.get("delivery"))) if m52 else None
            total52l = (best52l["price"] + fee_of(best52l.get("delivery"))) if best52l else None
            mm52 = _re.search(r'id:\s*"nc-lego-76352-doomsday-tower"[\s\S]{0,600}?now:\s*(\d+)[\s\S]{0,200}?mall:\s*"([^"]+)"[\s\S]{0,300}?link:\s*"([^"]+)"', idx)
            live52_ok = bool(mm52) and best52l is not None and int(mm52.group(1)) == total52l \
                and mm52.group(2) == str(best52l.get("name") or "") and mm52.group(3) == str(best52l.get("url") or "")
            c.add("④b 라이브 핫딜 레일 76352 = /api/detail 최저 몰·총액·제휴 링크", live52_ok,
                  ("hotdeal now=%s mall=%s link=%s · detail=%s %s %s" % (
                      mm52.group(1), mm52.group(2), mm52.group(3)[:52], total52l,
                      (best52l or {}).get("name"), str((best52l or {}).get("url") or "")[:52])
                   if mm52 else "라이브 홈에서 76352 항목을 찾지 못함"))
        except Exception as e:
            c.add("④b 라이브 실측 대조", False, str(e)[:140])

    fails = len([1 for r in c.rows if not r[1]])
    print("--- qa_regression: %d/%d PASS, %d FAIL" % (len(c.rows) - fails, len(c.rows), fails))
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
