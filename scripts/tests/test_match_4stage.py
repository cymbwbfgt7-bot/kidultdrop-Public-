#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""4단계 중고→신품 매칭 가드 + 동일 총액 제휴 우선 정렬 단위 테스트.

  python3 scripts/tests/test_match_4stage.py

assets/kd-match.js 를 quickjs 로 그대로 실행해, 오매칭 케이스(시그마 렌즈·피그마 펜·스위치 본체·
유아 내의·박스만·가격 안전핀·staleness·표본)가 전부 차단되는지 확인합니다.
100% PASS 가 아니면 exit 1 (배포 차단 게이트에서 호출).
"""
import json
import os
import sys

import quickjs

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = open(os.path.join(ROOT, "assets/kd-match.js"), encoding="utf-8").read()
ctx = quickjs.Context()
ctx.eval(SRC)
ctx.eval("var __M = (typeof window !== 'undefined' && window.KD_MATCH) ? window.KD_MATCH : KD_MATCH;")

NOW = 1767200000000  # 2027-01-01 고정 시각(ms)


def guard(used_title, used_price, cand, opts=None):
    payload = json.dumps({"u": used_title, "p": used_price, "c": cand, "o": opts or {}}, ensure_ascii=False)
    js = f"JSON.stringify(__M.guard(JSON.parse({json.dumps(payload)}).u, JSON.parse({json.dumps(payload)}).p, JSON.parse({json.dumps(payload)}).c, Object.assign({{now:{NOW}}}, JSON.parse({json.dumps(payload)}).o)))"
    return json.loads(ctx.eval(js))


def call(fn, *args):
    payload = json.dumps(list(args), ensure_ascii=False)
    return json.loads(ctx.eval(f"JSON.stringify(__M.{fn}.apply(null, JSON.parse({json.dumps(payload)})))"))


results = []


def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))


def blocked(name, used, price, cand, opts=None):
    r = guard(used, price, cand, opts)
    check(f"차단 · {name}", (not r.get("ok")), json.dumps(r, ensure_ascii=False))


def passes(name, used, price, cand, opts=None):
    r = guard(used, price, cand, opts)
    check(f"통과 · {name}", r.get("ok") is True, json.dumps(r, ensure_ascii=False))


# ── 오매칭 차단 케이스 (브리프 지정) ──────────────────────────────
blocked("시그마 렌즈 (중고 제목에 '렌즈')",
        "시그마 30mm F1.4 DC DN 렌즈 (소니 E)", 350000,
        {"title": "시그마 30mm F1.4 DC DN 아트", "total": 340000, "url": "/go?u=x", "at": NOW})
blocked("시그마 렌즈 (신품 후보가 '렌즈 캡')",
        "시그마 30mm F1.4 DC DN 소니 E 마운트", 350000,
        {"title": "시그마 30mm F1.4 DC DN 렌즈 캡", "total": 330000, "url": "/go?u=x", "at": NOW})
blocked("피그마 펜 ↔ 피그마 피규어",
        "굿스마일 피그마 펜 618", 90000,
        {"title": "굿스마일 피그마 618", "total": 88000, "url": "/go?u=x", "at": NOW})
blocked("스위치 본체 ↔ 스위치 게임 타이틀",
        "닌텐도 스위치 본체 OLED", 280000,
        {"title": "닌텐도 스위치 게임 타이틀 모음", "total": 270000, "url": "/go?u=x", "at": NOW})
blocked("유아 내의",
        "유아 내의 세트 2종", 12000,
        {"title": "유아 내의 세트", "total": 11500, "url": "/go?u=x", "at": NOW})
blocked("박스만 매물",
        "레고 77256 박스만", 10000,
        {"title": "레고 스피드챔피언 77256 백 투 더 퓨처 타임머신", "total": 37160, "url": "/go?u=x", "at": NOW})
blocked("설명서만", "레고 60385 설명서만", 3000,
        {"title": "레고 60385", "total": 20000, "url": "/go?u=x", "at": NOW})
blocked("스티커", "포켓몬 카드 스티커", 4000,
        {"title": "포켓몬 카드 스티커 팩", "total": 3900, "url": "/go?u=x", "at": NOW})
blocked("케이스(보관용)", "레고 42130 아크릴 케이스", 20000,
        {"title": "레고 42130 BMW M 1000 RR", "total": 180000, "url": "/go?u=x", "at": NOW})
blocked("호환품", "레고 75257 호환 세트", 40000,
        {"title": "레고 75257 밀레니엄 팰콘", "total": 130000, "url": "/go?u=x", "at": NOW})
blocked("미피 단품", "레고 76345 미피 단품 닥터둠", 8000,
        {"title": "레고 마블 76345 둠 흉상", "total": 70230, "url": "/go?u=x", "at": NOW})
blocked("커스텀", "레고 75192 커스텀 피규어", 15000,
        {"title": "레고 스타워즈 75192 밀레니엄 팰콘", "total": 900000, "url": "/go?u=x", "at": NOW})
blocked("티슈", "산리오 캐릭터 티슈", 3000,
        {"title": "산리오 캐릭터 티슈 3입", "total": 3400, "url": "/go?u=x", "at": NOW})
blocked("부품", "레고 테크닉 42172 부품 모음", 30000,
        {"title": "레고 테크닉 42172 맥라렌 P1", "total": 469920, "url": "/go?u=x", "at": NOW})

# ── 1단계 품번 불일치 ─────────────────────────────────────────────
blocked("품번 불일치(42130↔42131)", "레고 42130 BMW M 1000 RR", 180000,
        {"title": "레고 42131 불도저", "total": 170000, "url": "/go?u=x", "at": NOW})

# ── 3단계 가격 안전핀 (0.35 ~ 1.15) ───────────────────────────────
blocked("가격 너무 비쌈(1.29배)", "레고 테크닉 42213 포드 브롱코 SUV", 50000,
        {"title": "레고 테크닉 42213 포드 브롱코 SUV", "total": 64720, "url": "/go?u=x", "at": NOW})
blocked("가격 너무 쌈(0.30배)", "레고 테크닉 42213 포드 브롱코 SUV", 50000,
        {"title": "레고 테크닉 42213 포드 브롱코 SUV", "total": 15000, "url": "/go?u=x", "at": NOW})
passes("가격 안전핀 상한 1.15 직전", "레고 스타워즈 75433 장고 펫의 스타캅", 80000,
       {"title": "레고 스타워즈 75433 장고 펫의 스타캅", "total": 90780, "url": "/go?u=x", "at": NOW})
passes("가격 안전핀 하한 0.35 직전", "레고 스타워즈 75433 장고 펫의 스타캅", 100000,
       {"title": "레고 스타워즈 75433 장고 펫의 스타캅", "total": 36000, "url": "/go?u=x", "at": NOW})

# ── 4단계 실재고·검증 제휴·72h·표본 ───────────────────────────────
ok_cand = {"title": "레고 스피드챔피언 77256 백 투 더 퓨처 타임머신", "total": 32930, "url": "/go?u=x", "offerCount": 5, "at": NOW}
passes("정상 역전 매칭(77256)", "레고 스피드챔피언 77256 타임머신", 37000, ok_cand, {"sample": 27})
blocked("URL 없음", "레고 스피드챔피언 77256 타임머신", 37000, dict(ok_cand, url=""), {"sample": 27})
blocked("offerCount 0(품절)", "레고 스피드챔피언 77256 타임머신", 37000, dict(ok_cand, offerCount=0), {"sample": 27})
blocked("72시간 초과", "레고 스피드챔피언 77256 타임머신", 37000, dict(ok_cand, at=NOW - 73 * 3600 * 1000), {"sample": 27})
blocked("표본 2건(<3)", "레고 스피드챔피언 77256 타임머신", 37000, ok_cand, {"sample": 2})
blocked("총액 0", "레고 스피드챔피언 77256 타임머신", 37000, dict(ok_cand, total=0), {"sample": 27})
passes("72시간 이내", "레고 스피드챔피언 77256 타임머신", 37000, dict(ok_cand, at=NOW - 71 * 3600 * 1000), {"sample": 27})

# ── relation: 중고 화면 1줄 다리 ────────────────────────────────────
check("relation · 지금 신품이 더 쌈", call("relation", 32930, 37000) == "reversal")
check("relation · 비슷한 가격 신품 보기", call("relation", 90780, 80000) == "similar")
check("relation · 1.15배 초과는 미노출", call("relation", 64720, 50000) == "")

# ── tieRank: 동일 총액일 때 실전환 검증 제휴사 우선 ─────────────────
for nm in ["G마켓", "옥션", "11번가", "쿠팡", "SSG.COM", "하이마트", "보리보리"]:
    check(f"tieRank 우선 · {nm}", call("tieRank", nm) == 0)
for nm in ["에누리", "다나와", "네이버", "쥬니토이", "어썸 몰", "CJ온스타일"]:
    check(f"tieRank 후순위 · {nm}", call("tieRank", nm) == 1)

passed = sum(1 for _, ok, _ in results if ok)
for name, ok, detail in results:
    print(("PASS  " if ok else "FAIL  ") + name + ((" — " + detail) if (not ok and detail) else ""))
print(f"--- {passed}/{len(results)} PASS, {len(results) - passed} FAIL")
sys.exit(0 if passed == len(results) else 1)
