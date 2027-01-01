#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""rotate_popular.py 시뮬레이션 테스트 — 2027-01-01 ~ 2027-01-05 5일 연속 회전.

  python3 scripts/test_rotate_popular.py [--days 5] [--start 2027-01-01] [--keep]

임시 폴더에 풀을 복사해 날짜별로 회전을 적용하고, 매일 아래를 검증합니다.
  · 남·여 각 10선 · 오늘의 핫딜 상위 1~5위와 중복 0
  · 모든 항목이 fail-closed 게이트 통과(허용 판매처·앵커·블랙리스트·가격대·리뷰/평점·썸네일 쿼리·제휴링크)
  · 여성 1위 치이카와 · 2위 산리오(라부부/치이카와 제외)
  · 남성 1위 무조건 레고 · 상위 4위(모바일 첫 2줄) 안에 레고 최소 2종 · 상위 4위 PC주변기기 0종
  · 남성 상위 10선에 레고 최소 2종 · PC주변기기/모니터받침대 최대 2종(전부 5위 이하)
  · 다양성 상한(IP·브랜드·판매처·카테고리) 준수
  · 2일차부터 매일 최소 3개 이상 교체
  · 남성 상위 10선에 3개 이상 카테고리
"""
import argparse
import datetime
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import popular_common as pc  # noqa: E402
import rotate_popular as rp  # noqa: E402


def run_sim(days=5, start="2027-01-01", keep=False):
    root = pc.ROOT
    tmp = tempfile.mkdtemp(prefix="kd-rotate-sim-")
    pool_file = os.path.join(tmp, "popular_pool.json")
    state_file = os.path.join(tmp, "popular_rotation_state.json")
    out_file = os.path.join(tmp, "popular_rotation.json")
    queue_file = os.path.join(tmp, "popular_candidates_queue.json")
    shutil.copyfile(os.path.join(root, "data", "popular_pool.json"), pool_file)
    pc.write_json(queue_file, pc.load_queue(root))
    allow = pc.load_allowlist(root)
    hd = pc.load_hotdeals(root)
    pool = pc.load_json(pool_file)
    state = {}
    d0 = pc.parse_date(start)
    ok_all = True
    print("=== rotate_popular 5일 시뮬레이션 (%s ~) ===" % start)
    prev = {"male": None, "female": None}
    for i in range(days):
        ds = (d0 + datetime.timedelta(days=i)).isoformat()
        rot = rp.build_rotation(ds, pool, state, allow, hd)
        # 저장 전 state 검증을 위해 apply 후 check
        rp.apply_rotation(ds, rot, state, pool)
        pc.write_json(out_file, rot)
        pc.write_json(state_file, state)
        problems = rp.run_check(ds, rot, state, allow, hd, {"candidates": []})
        # 추가: 카테고리 다양성(남성 3+), 전일 대비 교체 수
        line = []
        for mode in ("male", "female"):
            arr = rot.get(mode) or []
            ids = [x["id"] for x in arr]
            changed = len([x for x in ids if prev[mode] is None or x not in prev[mode]])
            if prev[mode] is not None and changed < pc.MIN_DAILY_CHANGES:
                problems.append("%s: 전일 대비 교체 %d개 < 최소 %d" % (mode, changed, pc.MIN_DAILY_CHANGES))
            cats = sorted(set(x.get("cat") for x in arr))
            if mode == "male" and len(cats) < 3:
                problems.append("male: 카테고리 %d종 < 3" % len(cats))
            if mode == "male":
                top4 = arr[:4]
                lego10 = sum(1 for x in arr if x.get("cat") == "lego")
                lego4 = sum(1 for x in top4 if x.get("cat") == "lego")
                pc4 = sum(1 for x in top4 if rp.is_pc_periph(x))
                pc10 = sum(1 for x in arr if rp.is_pc_periph(x))
                if not arr or arr[0].get("cat") != "lego":
                    problems.append("male: 1위가 레고가 아님")
                if lego4 < 2:
                    problems.append("male: 상위 4위 레고 %d종 < 2" % lego4)
                if lego10 < 2:
                    problems.append("male: 상위 10선 레고 %d종 < 2" % lego10)
                if pc4:
                    problems.append("male: 상위 4위 PC주변기기 %d종 > 0" % pc4)
                if pc10 > 2:
                    problems.append("male: 상위 10선 PC주변기기 %d종 > 2" % pc10)
                for i, x in enumerate(top4[1:], 2):
                    cat = str(x.get("cat") or "")
                    if cat != "lego" and cat not in rp.MALE_CORE_CATS:
                        problems.append("male: %d위가 키덜트 핵심이 아님 (%s)" % (i, str(x.get("title"))[:20]))
            ips = sorted(set(x.get("ip") for x in arr))
            nlego = sum(1 for x in arr if x.get("cat") == "lego")
            line.append("%s %d선(%d교체·%dcat·%dIP·레고%d)" % (mode, len(arr), changed, len(cats), len(ips), nlego))
            prev[mode] = ids
        status = "PASS" if not problems else "FAIL"
        if problems:
            ok_all = False
        print("  %s  %s  %s" % (ds, status, " · ".join(line)))
        for p in problems:
            print("      - " + p)
    if not keep:
        shutil.rmtree(tmp, ignore_errors=True)
    else:
        print("temp kept:", tmp)
    print("--- %s" % ("ALL PASS" if ok_all else "FAIL 있음"))
    return 0 if ok_all else 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=5)
    ap.add_argument("--start", default="2027-01-01")
    ap.add_argument("--keep", action="store_true")
    a = ap.parse_args()
    return run_sim(a.days, a.start, a.keep)


if __name__ == "__main__":
    sys.exit(main())
