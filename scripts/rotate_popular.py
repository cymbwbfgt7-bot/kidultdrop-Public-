#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""최저가 인기순 자동 회전 — 매일 KST 날짜 알고리즘으로 남·여 상위 10선을 다시 고릅니다.

  python3 scripts/rotate_popular.py                 # 오늘(KST) 기준 계산 → data/popular_rotation.json + state 갱신
  python3 scripts/rotate_popular.py --dry-run       # 바꾸지 않고 예정 10선·점수·교체 사유만 출력
  python3 scripts/rotate_popular.py --check         # 오늘 회전 결과가 모든 규칙(fail-closed)을 지키는지 검증(exit 1)
  python3 scripts/rotate_popular.py --date 2027-01-03   # 특정 날짜 시뮬레이션(기본: state도 그 날짜 기준으로 갱신)

설계: fail-closed — 확실하지 않으면(허용 판매처·품번/시리즈 앵커·블랙리스트·가격대·리뷰/평점·썸네일·제휴링크)
하나라도 비면 후보에서 아예 뺍니다. 회전 입력은 data/popular_pool.json (discover가 승격한 검증 풀 포함) +
index.html 오늘의 핫딜(상위 1~5위와 중복 0) + data/popular_rotation_state.json(최근 14일 이력·쿨다운).

점수(0~100, 가중치):
  · 할인·가격 메리트        25  (할인율 0~45%를 25점으로 선형 환산, 정가 없는 상품 0)
  · 리뷰·평점 신뢰도        20  (리뷰 12점: log10(리뷰+1)/log10(5001) · 평점 8점: 4.5~5.0 선형,
                                   공식 스토어인데 평점이 없으면 평점 몫 절반(4점) 인정)
  · 제휴 채널 우선순위      15  (naver_connect 15 · linkprice 12 · coupang 8)
  · 신선도·쿨다운           25  (신규 투입 3일 내 25 · 처음/7일+ 미노출 25 · 4~6일 17 · 3일 10 · 2일 5 · 1일 전 노출 0)
  · 카테고리·IP 다양성      10  (선택 중 이미 뽑힌 cat·ip·brand·mall의 상한 대비 점유율만큼 감점)
  · KST 날짜 시드 타이브레이커 5 (FNV 해시(날짜|id)로 하루 안 고정·날짜가 바뀌면 순환)
  합계 100.

하드 게이트: 오늘의 핫딜 상위 1~5위와 중복 0 · 남성 풀 여성전용 IP 0 · 여성 1등 치이카와·2등 산리오 ·
같은 IP/브랜드/판매처/카테고리 상위 10위 편중 상한 · 매일 최소 3개 이상 교체(MIN_DAILY_CHANGES).
"""
import argparse
import datetime
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import popular_common as pc  # noqa: E402

TOP_N = pc.TOP_N
MIN_CHANGES = pc.MIN_DAILY_CHANGES
NEWCOMER_DAYS = 3
NEWCOMER_SLOTS = 3

WEIGHTS = {
    "deal": 25.0,
    "trust": 20.0,
    "network": 15.0,
    "freshness": 25.0,
    "diversity": 10.0,
    "tiebreak": 5.0,
}
PC_PERIPH_RE = r"마우스|키보드|키캡|헤드셋|헤드폰|이어폰|마우스\s*패드|장패드|스피커|사운드바|웹캠|마이크|공유기"
# ── 남성 표시 순서 하드 규칙 (2027-01-01 사용자 지적: "최상단4개에 레고가없잖아") ──
MALE_LEGO_MIN_TOP10 = 2   # 상위 10선에 오늘의 핫딜과 겹치지 않는 검증 레고 최소 2종
MALE_LEGO_MIN_TOP4 = 2    # 상위 4위(모바일 첫 2줄) 안에 레고 최소 2종 · 1위는 무조건 레고
MALE_PERIPH_MAX_TOP10 = 2 # 모니터받침대·PC주변기기는 5위 이하로만, 상위 10선 최대 2종
MALE_CORE_CATS = ("figure", "game", "card")  # 상위 4위 나머지 자리는 키덜트 핵심(gundam 포함) 우선


def is_pc_periph(item):
    """PC주변기기·모니터받침대/모니터암(데스크테리어 거치류 포함) 여부."""
    if not item:
        return False
    cat = str(item.get("cat") or "")
    if cat in ("pc", "decor"):
        return True
    return re.search(PC_PERIPH_RE, str(item.get("title") or ""), re.I) is not None


# ── 해시(JS kdDayHash와 같은 FNV-1a · UTF-16 코드유닛) ──────────────────────
def kd_day_hash(s):
    data = str(s).encode("utf-16-le")
    h = 2166136261
    for i in range(0, len(data), 2):
        unit = data[i] | (data[i + 1] << 8)
        h ^= unit
        h = (h * 16777619) & 0xFFFFFFFF
    h ^= h >> 13
    h = (h * 0x5BD1E995) & 0xFFFFFFFF
    h ^= h >> 15
    return (h & 0xFFFFFFFF) / 4294967296.0


def _pct(now, orig):
    if orig > now > 0:
        return int(round((1.0 - now / float(orig)) * 100))
    return 0


def _is_new(item, date):
    try:
        added = pc.parse_date(item.get("added_at") or "")
    except Exception:
        return False
    return 0 <= (date - added).days < NEWCOMER_DAYS


def _last_shown(state, mode, item_id, date):
    hist = (state.get("history") or {}).get(mode) or {}
    last = None
    for ds, ids in hist.items():
        if ds >= date.isoformat():
            continue
        if item_id in (ids or []):
            try:
                d = pc.parse_date(ds)
            except Exception:
                continue
            if last is None or d > last:
                last = d
    return last


def base_parts(item, mode, date, state, allowlist):
    """정적 6구간(다양성 제외). 반환: (parts dict, base float)."""
    now = float(item.get("now") or 0)
    orig = float(item.get("orig") or 0)
    pct = _pct(now, orig)
    pct_c = max(0, min(45, pct))
    deal = WEIGHTS["deal"] * pct_c / 45.0

    reviews = int(float(item.get("reviews") or 0) or 0)
    rating = float(item.get("rating") or 0)
    official = pc.is_official(item, allowlist)
    rev_part = min(12.0, 12.0 * math.log10(reviews + 1) / math.log10(5001)) if reviews > 0 else 0.0
    if rating > 0:
        rat_part = 8.0 * max(0.0, min(1.0, (rating - 4.5) / 0.5))
    else:
        rat_part = 4.0 if official else 0.0
    trust = rev_part + rat_part

    net = item.get("network") or pc.aff_network(item.get("link"))
    netw = {"naver": 15.0, "linkprice": 12.0, "coupang": 8.0}.get(net, 0.0)

    # 신선도·쿨다운
    last = _last_shown(state, mode, str(item.get("id")), date)
    if _is_new(item, date):
        fresh = 25.0  # 신규 투입 3일 내 우대
    elif last is None:
        fresh = 25.0
    else:
        days_unseen = (date - last).days
        if days_unseen >= 7:
            fresh = 22.0
        elif days_unseen >= 4:
            fresh = 17.0
        elif days_unseen == 3:
            fresh = 10.0
        elif days_unseen == 2:
            fresh = 5.0
        else:  # 1일 전 노출(또는 같은 날 재계산) → 쿨다운 감점
            fresh = 0.0

    tie = WEIGHTS["tiebreak"] * kd_day_hash("%s|tie|%s" % (date.isoformat(), item.get("id")))
    parts = {
        "deal": round(deal, 2), "trust": round(trust, 2), "network": round(netw, 2),
        "freshness": round(fresh, 2), "tiebreak": round(tie, 2), "diversity": 0.0,
    }
    base = deal + trust + netw + fresh + tie
    return parts, base


class Counts(object):
    def __init__(self):
        self.d = {}

    def get(self, k):
        return self.d.get(k, 0)

    def add(self, it, delta=1):
        for key in ("cat", "ip", "brand", "mall"):
            v = str(it.get(key) or "")
            self.d[(key, v)] = self.d.get((key, v), 0) + delta

    def fits(self, it, caps):
        for key in ("cat", "ip", "brand", "mall"):
            v = str(it.get(key) or "")
            cap = int(caps.get(key) or 99)
            if self.get((key, v)) + 1 > cap:
                return False
        return True

    def ratios(self, it, caps):
        out = []
        for key in ("cat", "ip", "brand", "mall"):
            v = str(it.get(key) or "")
            cap = max(1, int(caps.get(key) or 99))
            out.append(self.get((key, v)) / float(cap))
        return out


def diversity_bonus(it, counts, caps):
    r = counts.ratios(it, caps)
    m = max(r) if r else 0.0
    return WEIGHTS["diversity"] * max(0.0, 1.0 - m)


def eligible_items(pool, mode, allowlist, hotdeals_top5):
    out = []
    for it in pool.get("items") or []:
        if not it or not it.get("id"):
            continue
        if str(it.get("mode") or "") != mode:
            continue
        if pc.gate_item(it, mode, allowlist, hotdeals_top5, need_affiliate=True) is not None:
            continue
        out.append(it)
    # 결정적 정렬(점수 동률 시 id)
    out.sort(key=lambda x: str(x.get("id")))
    return out


def _choose_anchor(cands, counts, caps, parts_map, base_map, anchor):
    best = None
    best_v = None
    for it in cands:
        if pc.anchor_group_of(it) != anchor:
            continue
        if not counts.fits(it, caps):
            continue
        v = base_map[it["id"]] + diversity_bonus(it, counts, caps)
        if best_v is None or v > best_v or (v == best_v and str(it["id"]) < str(best["id"])):
            best, best_v = it, v
    return best


def select_top(items, mode, date, state, allowlist, hotdeals_top5):
    """반환: [ {item..., score, parts, rank} ] (표시 순서)."""
    allow = allowlist
    caps = ((allow.get("diversity_caps") or {}).get(mode) or {})
    eligible = eligible_items({"items": items}, mode, allow, hotdeals_top5)
    parts_map, base_map = {}, {}
    for it in eligible:
        p, b = base_parts(it, mode, date, state, allow)
        parts_map[it["id"]] = p
        base_map[it["id"]] = b

    counts = Counts()
    selected = []
    sel_ids = set()
    sel_score = {}
    periph_n = [0]

    def total_of(it):
        return base_map[it["id"]] + diversity_bonus(it, counts, caps)

    def add(it):
        sel_score[it["id"]] = round(base_map[it["id"]] + diversity_bonus(it, counts, caps), 1)
        counts.add(it)
        selected.append(it)
        sel_ids.add(it["id"])
        if mode == "male" and is_pc_periph(it):
            periph_n[0] += 1

    def fits(it):
        if not counts.fits(it, caps):
            return False
        if mode == "male" and is_pc_periph(it) and periph_n[0] >= MALE_PERIPH_MAX_TOP10:
            return False
        return True

    # 여성 앵커: 1등 치이카와 · 2등 산리오(치이카와·라부부 제외)
    if mode == "female":
        c1 = _choose_anchor(eligible, counts, caps, parts_map, base_map, "chiikawa")
        if c1:
            add(c1)
        san = [x for x in eligible if pc.anchor_group_of(x) == "sanrio"
               and not pc.CHIIKAWA_RE.search(str(x.get("title") or ""))
               and not pc.LABUBU_RE.search(str(x.get("title") or ""))]
        c2 = _choose_anchor(san, counts, caps, parts_map, base_map, "sanrio")
        if c2:
            add(c2)

    # 남성 레고 몫: 상위 10선에 검증 레고(핫딜 1~5위 중복 제외) 최소 2종을 먼저 채움
    # 어제 노출된 레고는 뒤로 미루고(매일 레고 2종이 새 얼굴로 순환) 미노출·신선한 레고를 점수순으로.
    if mode == "male":
        yday = (date - datetime.timedelta(days=1)).isoformat()
        shown_yday = set(((state.get("history") or {}).get(mode) or {}).get(yday) or [])
        lego_c = [it for it in eligible if str(it.get("cat") or "") == "lego"]
        lego_c.sort(key=lambda x: (1 if x["id"] in shown_yday else 0,
                                   -(base_map[x["id"]] + diversity_bonus(x, counts, caps)), str(x["id"])))
        for it in lego_c:
            if len([s for s in selected if str(s.get("cat") or "") == "lego"]) >= MALE_LEGO_MIN_TOP10:
                break
            if counts.fits(it, caps):
                add(it)

    # 신규 투입 우대 슬롯: 최근 3일 내 새로 승격된 후보 중 상위 NEWCOMER_SLOTS개
    newcom = [it for it in eligible if it["id"] not in sel_ids and _is_new(it, date)]
    newcom.sort(key=lambda x: (-(base_map[x["id"]] + diversity_bonus(x, counts, caps)), str(x["id"])))
    added_new = 0
    for it in newcom:
        if added_new >= NEWCOMER_SLOTS:
            break
        if fits(it):
            add(it)
            added_new += 1

    # 점수 그리디 채우기 (남성은 PC주변기기·모니터받침대 상위 10선 최대 2종)
    guard = 0
    while len(selected) < TOP_N and guard < 400:
        guard += 1
        best = None
        best_v = None
        for it in eligible:
            if it["id"] in sel_ids:
                continue
            if not fits(it):
                continue
            v = base_map[it["id"]] + diversity_bonus(it, counts, caps)
            if best is None or v > best_v or (v == best_v and str(it["id"]) < str(best["id"])):
                best, best_v = it, v
        if best is None:
            break
        add(best)

    # 매일 최소 3개 교체 보장 — 전일 노출 상품이 8개 이상 남으면(교체<3) 낮은 점수 반복 상품을 새 얼굴로 스왑
    prev_ids = set(((state.get("history") or {}).get(mode) or {}).get((date - datetime.timedelta(days=1)).isoformat()) or [])
    if prev_ids and len(selected) == TOP_N:
        guard = 0
        while guard < 50:
            guard += 1
            changed = len([x for x in selected if x["id"] not in prev_ids])
            if changed >= MIN_CHANGES:
                break
            # 스왑 후보: 전일 노출 상품 중 가장 낮은 점수의 것(여성 1·2위 앵커·남성 레고 몫은 보호)
            protected = set()
            if mode == "female" and len(selected) >= 2:
                protected = {selected[0]["id"], selected[1]["id"]}
            elif mode == "male":
                protected = {x["id"] for x in selected if str(x.get("cat") or "") == "lego"}
            outs = [x for x in selected if x["id"] in prev_ids and x["id"] not in protected]
            if not outs:
                outs = [x for x in selected if x["id"] in prev_ids]
            if not outs:
                break
            outs.sort(key=lambda x: base_map[x["id"]])
            out_it = outs[0]
            # 빼고 나서 caps를 만족하는 미노출 후보 찾기
            counts.add(out_it, -1)
            if mode == "male" and is_pc_periph(out_it):
                periph_n[0] -= 1
            ins = [it for it in eligible if it["id"] not in sel_ids and it["id"] not in prev_ids]
            ins.sort(key=lambda x: (-(base_map[x["id"]] + diversity_bonus(x, counts, caps)), str(x["id"])))
            pick = None
            for it in ins:
                if mode == "female" and len(selected) < 2 and pc.anchor_group_of(it) not in ("chiikawa",):
                    continue
                if fits(it):
                    pick = it
                    break
            if pick is None:
                counts.add(out_it, 1)
                if mode == "male" and is_pc_periph(out_it):
                    periph_n[0] += 1
                break
            selected.remove(out_it)
            sel_ids.discard(out_it["id"])
            add(pick)

    # 표시 순서 정리 (선택 당시 점수 기준)
    ordered = arrange_display(selected, mode, sel_score, caps)
    out = []
    for rank, it in enumerate(ordered, 1):
        sc = sel_score.get(it["id"], round(base_map[it["id"]], 1))
        div = round(max(0.0, sc - base_map[it["id"]]), 1)
        out.append({
            "rank": rank,
            "score": sc,
            "parts": dict(parts_map[it["id"]], diversity=div),
            "item": it,
        })
    return out


def arrange_display(selected, mode, sel_score, caps):
    """표시 순서: 여성 = 치이카와 1 · 산리오 2 고정 후 점수순.
    남성 = 1위 레고 고정 + 상위 4위 안에 레고 최소 2종, 나머지 4위 자리는 핵심(figure/game/card),
    PC주변기기·모니터받침대는 5위 이하로만(같은 cat 3연속·같은 줄(2칸) PC주변기기 2개 금지)."""
    by_score = sorted(selected, key=lambda x: (-sel_score.get(x["id"], 0.0), str(x["id"])))
    if mode == "female":
        chi = [x for x in by_score if pc.anchor_group_of(x) == "chiikawa"]
        san = [x for x in by_score if pc.anchor_group_of(x) == "sanrio"
               and not pc.CHIIKAWA_RE.search(str(x.get("title") or "")) and not pc.LABUBU_RE.search(str(x.get("title") or ""))]
        head = []
        if chi:
            head.append(chi[0])
        if san:
            head.append(san[0])
        head_ids = {x["id"] for x in head}
        rest = [x for x in by_score if x["id"] not in head_ids]
        # 같은 IP 3연속 방지(간단 스왑)
        out = head + rest
        for i in range(2, len(out)):
            if str(out[i].get("ip")) == str(out[i - 1].get("ip")) == str(out[i - 2].get("ip")):
                for j in range(i + 1, len(out)):
                    if str(out[j].get("ip")) != str(out[i - 1].get("ip")):
                        out[i], out[j] = out[j], out[i]
                        break
        return out

    # male: 1위 레고 고정 · 상위 4위 안에 레고 최소 2종 · 3~4위는 키덜트 핵심(figure/game/card)
    lego = [x for x in by_score if str(x.get("cat") or "") == "lego"]
    out = list(lego[:MALE_LEGO_MIN_TOP4])
    out_ids = {x["id"] for x in out}
    core = [x for x in by_score if x["id"] not in out_ids and not is_pc_periph(x)
            and str(x.get("cat") or "") in MALE_CORE_CATS]
    for x in core:
        if len(out) >= 4:
            break
        out.append(x)
        out_ids.add(x["id"])
    remaining = [x for x in by_score if x["id"] not in out_ids]
    while remaining:
        pick_idx = None
        for i, it in enumerate(remaining):
            cat = str(it.get("cat") or "")
            if len(out) >= 2 and str(out[-1].get("cat")) == cat and str(out[-2].get("cat")) == cat:
                continue
            if len(out) % 2 == 1 and is_pc_periph(it) and is_pc_periph(out[-1]):
                continue
            pick_idx = i
            break
        if pick_idx is None:
            pick_idx = 0
        out.append(remaining.pop(pick_idx))
    return out


def build_rotation(date_s, pool, state, allowlist, hotdeals):
    date = pc.parse_date(date_s)
    rot = {"schema": "kidultdrop-popular-rotation/1", "date": date_s,
           "generated_at": datetime.datetime.now(pc.KST).isoformat(timespec="seconds"),
           "weights": WEIGHTS, "top_n": TOP_N}
    for mode in ("male", "female"):
        top = select_top(pool.get("items") or [], mode, date, state, allowlist, hotdeals[mode + "_top5"])
        arr = []
        for x in top:
            it = x["item"]
            row = dict(it)
            row["rank"] = x["rank"]
            row["score"] = x["score"]
            row["parts"] = x["parts"]
            arr.append(row)
        rot[mode] = arr
    return rot


def apply_rotation(date_s, rot, state, pool):
    date = pc.parse_date(date_s)
    hist = state.setdefault("history", {})
    last = state.setdefault("last_checked", {})
    for mode in ("male", "female"):
        ids = [str(x.get("id")) for x in rot.get(mode) or []]
        hist.setdefault(mode, {})[date_s] = ids
        # keep only last 14 days
        for m2 in ("male", "female"):
            h = hist.get(m2) or {}
            for ds in list(h.keys()):
                try:
                    if (date - pc.parse_date(ds)).days > pc.HISTORY_KEEP_DAYS:
                        del h[ds]
                except Exception:
                    del h[ds]
        for x in rot.get(mode) or []:
            last[str(x.get("id"))] = {"date": date_s, "price": x.get("now"), "in_stock": bool(x.get("in_stock", True))}
    state["updated_at"] = datetime.datetime.now(pc.KST).isoformat(timespec="seconds")
    state["last_date"] = date_s
    # pool: last_shown 메타 갱신
    for mode in ("male", "female"):
        for x in rot.get(mode) or []:
            for it in pool.get("items") or []:
                if it.get("id") == x.get("id"):
                    it["last_shown"] = date_s
                    break
    pool["updated_at"] = state["updated_at"]


def run_check(date_s, rot, state, allowlist, hotdeals, queue):
    problems = []
    if not rot or not isinstance(rot, dict):
        return ["popular_rotation.json 없음/형식 오류"]
    if str(rot.get("date")) != date_s:
        problems.append("회전 날짜 불일치: file=%s 기대=%s" % (rot.get("date"), date_s))
    pending_ids = set()
    for c in (queue or {}).get("candidates") or []:
        if c and c.get("status") != "approved":
            pending_ids.add(str(c.get("id") or ""))
            pending_ids.add(pc.norm_title_key(c.get("title")))
    for mode in ("male", "female"):
        arr = rot.get(mode) or []
        if len(arr) != TOP_N:
            problems.append("%s: 상위 %d개(기대 %d)" % (mode, len(arr), TOP_N))
        caps = ((allowlist.get("diversity_caps") or {}).get(mode) or {})
        seen_id, seen_title = set(), set()
        counts = Counts()
        for i, it in enumerate(arr):
            iid = str(it.get("id") or "")
            if not iid:
                problems.append("%s#%d: id 없음" % (mode, i + 1))
                continue
            if iid in seen_id:
                problems.append("%s#%d: id 중복 %s" % (mode, i + 1, iid))
            nk = pc.norm_title_key(it.get("title"))
            if nk in seen_title:
                problems.append("%s#%d: 제목 중복 %s" % (mode, i + 1, str(it.get("title"))[:30]))
            seen_id.add(iid)
            seen_title.add(nk)
            if iid in pending_ids or nk in pending_ids:
                problems.append("%s#%d: pending 미승격 항목 노출 %s" % (mode, i + 1, iid))
            g = pc.gate_item(it, mode, allowlist, hotdeals.get(mode + "_top5"), need_affiliate=True)
            if g:
                problems.append("%s#%d: 게이트 위반 %s (%s — %s)" % (mode, i + 1, str(it.get("title"))[:28], g[0], g[1]))
            for key in ("cat", "ip", "brand", "mall"):
                v = str(it.get(key) or "")
                cap = int(caps.get(key) or 99)
                cnt = sum(1 for x in arr if str(x.get(key) or "") == v)
                if cnt > cap:
                    problems.append("%s: %s '%s' %d개 > 상한 %d" % (mode, key, v, cnt, cap))
            counts.add(it)
        if mode == "female":
            if arr and pc.anchor_group_of(arr[0]) != "chiikawa":
                problems.append("female 1위가 치이카와가 아님: %s" % str(arr[0].get("title"))[:30])
            if len(arr) > 1:
                t2 = str(arr[1].get("title") or "")
                if pc.anchor_group_of(arr[1]) != "sanrio" or pc.LABUBU_RE.search(t2) or pc.CHIIKAWA_RE.search(t2):
                    problems.append("female 2위가 산리오(라부부/치이카와 제외)가 아님: %s" % t2[:30])
        if mode == "male" and arr:
            lego10 = sum(1 for x in arr if str(x.get("cat") or "") == "lego")
            if lego10 < MALE_LEGO_MIN_TOP10:
                problems.append("male: 상위 10선 레고 %d종 < 최소 %d" % (lego10, MALE_LEGO_MIN_TOP10))
            if str(arr[0].get("cat") or "") != "lego":
                problems.append("male: 1위가 레고가 아님 (%s)" % str(arr[0].get("title"))[:30])
            top4 = arr[:4]
            lego4 = sum(1 for x in top4 if str(x.get("cat") or "") == "lego")
            if lego4 < MALE_LEGO_MIN_TOP4:
                problems.append("male: 상위 4위 레고 %d종 < 최소 %d" % (lego4, MALE_LEGO_MIN_TOP4))
            per4 = [str(x.get("title") or "")[:24] for x in top4 if is_pc_periph(x)]
            if per4:
                problems.append("male: 상위 4위에 PC주변기기/모니터받침대 금지 — " + ", ".join(per4))
            per10 = [x for x in arr if is_pc_periph(x)]
            if len(per10) > MALE_PERIPH_MAX_TOP10:
                problems.append("male: 상위 10선 PC주변기기/모니터받침대 %d종 > 상한 %d" % (len(per10), MALE_PERIPH_MAX_TOP10))
            for i, x in enumerate(top4[1:], 2):
                cat = str(x.get("cat") or "")
                if cat == "lego" or cat in MALE_CORE_CATS:
                    continue
                problems.append("male: %d위가 키덜트 핵심(gundam/figure/game/card)이 아님 (%s)" % (i, str(x.get("title"))[:24]))
        st_ids = (((state.get("history") or {}).get(mode) or {}).get(date_s)) or []
        if [str(x.get("id")) for x in arr] != list(st_ids):
            problems.append("%s: state 이력이 회전 파일과 다름" % mode)
    return problems


def main(argv=None):
    ap = argparse.ArgumentParser(description="키덜트드롭 최저가 인기순 자동 회전")
    ap.add_argument("--dry-run", action="store_true", help="파일을 쓰지 않고 예정 10선·점수만 출력")
    ap.add_argument("--check", action="store_true", help="회전 결과가 모든 규칙을 만족하는지 검증(exit 1)")
    ap.add_argument("--date", default="", help="KST 날짜 YYYY-MM-DD (기본: 오늘)")
    ap.add_argument("--root", default=pc.ROOT, help="사이트 루트(테스트용)")
    ap.add_argument("--pool-file", default="")
    ap.add_argument("--state-file", default="")
    ap.add_argument("--out-file", default="")
    ap.add_argument("--queue-file", default="")
    args = ap.parse_args(argv)

    root = args.root
    pool_file = args.pool_file or os.path.join(root, "data", "popular_pool.json")
    state_file = args.state_file or os.path.join(root, "data", "popular_rotation_state.json")
    out_file = args.out_file or os.path.join(root, "data", "popular_rotation.json")
    queue_file = args.queue_file or os.path.join(root, "data", "popular_candidates_queue.json")
    date_s = args.date or pc.today_kst()
    pc.parse_date(date_s)  # 형식 검증

    allowlist = pc.load_allowlist(root)
    hotdeals = pc.load_hotdeals(root)
    pool = pc.load_json(pool_file, {"items": []}) or {"items": []}
    state = pc.load_json(state_file, {}) or {}
    state.setdefault("history", {"male": {}, "female": {}})
    state.setdefault("last_checked", {})
    queue = pc.load_json(queue_file, {}) or {}

    if args.check:
        rot = pc.load_json(out_file, None)
        problems = run_check(date_s, rot, state, allowlist, hotdeals, queue)
        print("=== rotate_popular --check (%s) ===" % date_s)
        if problems:
            for p in problems:
                print("FAIL  " + p)
            print("--- FAIL %d건" % len(problems))
            return 1
        for mode in ("male", "female"):
            arr = (rot or {}).get(mode) or []
            print("PASS  %s %d선 · 핫딜 중복 0 · 다양성 상한 · 앵커 · 리뷰/평점 · 썸네일 쿼리 · 제휴링크" % (mode, len(arr)))
        print("PASS  male 상위 4위 레고 %d종(1위 레고·PC주변기기 0) · 상위 10선 레고 %d종 · PC주변기기 %d종" % (
            sum(1 for x in (rot.get("male") or [])[:4] if str(x.get("cat") or "") == "lego"),
            sum(1 for x in (rot.get("male") or []) if str(x.get("cat") or "") == "lego"),
            sum(1 for x in (rot.get("male") or []) if is_pc_periph(x))))
        print("PASS  rotate_popular --check")
        return 0

    rot = build_rotation(date_s, pool, state, allowlist, hotdeals)

    # 요약/교체 사유
    prev = ((state.get("history") or {}).get("male") or {}).get((pc.parse_date(date_s) - datetime.timedelta(days=1)).isoformat()) or []
    prevf = ((state.get("history") or {}).get("female") or {}).get((pc.parse_date(date_s) - datetime.timedelta(days=1)).isoformat()) or []
    print("=== 최저가 인기순 회전 (%s KST%s) ===" % (date_s, " · dry-run" if args.dry_run else ""))
    for mode, prev_ids in (("male", prev), ("female", prevf)):
        arr = rot.get(mode) or []
        newc = len([x for x in arr if x.get("id") not in prev_ids]) if prev_ids else len(arr)
        print("[%s] %d선 · 전일 대비 신규 %d" % (mode, len(arr), newc))
        for x in arr:
            p = x.get("parts") or {}
            mark = "NEW" if (prev_ids and x.get("id") not in prev_ids) else "   "
            print("  %2d. %5.1f  [%s] %-6s %-10s %7s원  리뷰 %-5s ★%-4s  %s" % (
                x.get("rank"), x.get("score"), mark, x.get("cat"), (x.get("ip") or "")[:10],
                format(int(x.get("now") or 0), ","), x.get("reviews") if x.get("reviews") is not None else "-",
                x.get("rating") if x.get("rating") is not None else "-", str(x.get("title"))[:44]))
            print("        점수: 할인 %.1f · 신뢰 %.1f · 채널 %.1f · 신선도 %.1f · 다양성 %.1f · 시드 %.1f" % (
                p.get("deal", 0), p.get("trust", 0), p.get("network", 0), p.get("freshness", 0),
                p.get("diversity", 0), p.get("tiebreak", 0)))

    if args.dry_run:
        print("(dry-run — 파일을 쓰지 않았습니다)")
        return 0

    pc.write_json(out_file, rot)
    apply_rotation(date_s, rot, state, pool)
    pc.write_json(state_file, state)
    pc.write_json(pool_file, pool)
    print("기록: %s · %s" % (out_file, state_file))
    return 0


if __name__ == "__main__":
    sys.exit(main())
