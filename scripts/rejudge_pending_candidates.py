#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""pending 후보 재판정 — anchor_ok AND→OR 수정(2027-01-01 fe20139) 이후 기존 대기 큐를 다시 심사합니다.

`discover_popular_candidates.py` 가 쌓아 둔 data/popular_candidates_queue.json 의 pending 후보를
현재 data/quality_allowlist.json(fail-closed) 기준으로 다시 판정해 pending_reason/pending_detail 을
갱신합니다. 승격(approved)은 discover 와 같은 기준(게이트 + 검증 제휴링크 + 리뷰/평점 + 썸네일 쿼리)을
모두 통과한 경우에만 일어나며, 기본은 dry-run 없이 큐만 갱신합니다.

  python3 scripts/rejudge_pending_candidates.py                 # 재판정 → 큐 갱신
  python3 scripts/rejudge_pending_candidates.py --dry-run       # 파일 수정 없이 통계만
  python3 scripts/rejudge_pending_candidates.py --json-out f.json
"""
import argparse
import datetime
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import popular_common as pc  # noqa: E402
import discover_popular_candidates as disc  # noqa: E402


def old_anchor_ok(item, allowlist):
    """2027-01-01 이전(AND 판정) 기준 anchor_ok — 전/후 비교 통계용."""
    grp = pc.anchor_group_of(item)
    rules = allowlist.get("anchors") or {}
    if not grp or grp not in rules:
        return False
    r = rules[grp]
    text = " ".join([str(item.get("title") or ""), str(item.get("brand") or ""), pc._seller_of(item)])
    if r.get("type") == "regex":
        kws = r.get("require_keyword") or []
        if kws and not all(kw.lower() in text.lower() for kw in kws):
            return False
        return re.search(r.get("pattern") or "$^", str(item.get("title") or ""), re.I) is not None
    for kw in r.get("keywords") or []:
        if kw.lower() in text.lower():
            return True
    return False


def judger(cand, allowlist, hotdeals, catalog):
    """현재 기준 fail-closed 판정. 반환: (status, reason, detail)."""
    mode = str(cand.get("mode") or "male")
    top5 = hotdeals.get(mode + "_top5") or []
    g = pc.gate_item(cand, mode, allowlist, top5, need_affiliate=False)
    if g:
        return "pending", g[0], g[1]
    # 게이트 통과분만 discover 와 같은 후속 검증(제휴링크·리뷰·썸네일) — 네트워크 썸네일 확인은 생략
    return disc.evaluate_candidate(cand, mode, allowlist, top5, catalog, check_http=False)


def main(argv=None):
    ap = argparse.ArgumentParser(description="pending 후보 재판정 (anchor_ok OR 수정 반영)")
    ap.add_argument("--dry-run", action="store_true", help="파일 수정 없이 통계만 출력")
    ap.add_argument("--root", default=pc.ROOT)
    ap.add_argument("--json-out", default="", help="요약 통계 JSON 저장 경로")
    args = ap.parse_args(argv)

    root = args.root
    allow = pc.load_allowlist(root)
    hotdeals = pc.load_hotdeals(root)
    queue = pc.load_queue(root)
    pool = pc.load_pool(root)
    catalog = disc.build_catalog(root)
    cands = queue.get("candidates") or []

    before = {}
    after = {}
    before_anchor_pass = 0
    after_anchor_pass = 0
    newly_anchor = {"lego": 0, "gundam": 0}
    approved = []
    pool_keys = {pc.norm_title_key(x.get("title")) for x in pool.get("items") or []}
    date_s = pc.today_kst()

    for c in cands:
        b = str(c.get("pending_reason") or ("approved" if c.get("status") == "approved" else ""))
        before[b] = before.get(b, 0) + 1
        if pc.anchor_ok(c, allow):
            after_anchor_pass += 1
        if old_anchor_ok(c, allow):
            before_anchor_pass += 1
        if pc.anchor_ok(c, allow) and not old_anchor_ok(c, allow):
            a = str(c.get("anchor") or "")
            if a in newly_anchor:
                newly_anchor[a] += 1
        if c.get("status") == "approved":
            after["approved"] = after.get("approved", 0) + 1
            continue
        status, reason, detail = judger(c, allow, hotdeals, catalog)
        c["pending_reason"] = reason if status != "approved" else ""
        c["pending_detail"] = detail if status != "approved" else ""
        c["rejudged_at"] = date_s
        if status == "approved":
            c["status"] = "approved"
            c["approved_at"] = date_s
            after["approved"] = after.get("approved", 0) + 1
            approved.append(c)
            if not args.dry_run and pc.norm_title_key(c.get("title")) not in pool_keys:
                pool.setdefault("items", []).append(c)
                pool_keys.add(pc.norm_title_key(c.get("title")))
        else:
            c["status"] = "pending"
            after[reason] = after.get(reason, 0) + 1

    summary = {
        "date": date_s,
        "total": len(cands),
        "before": before,
        "after": after,
        "anchor_pass": {"before_and_bug": before_anchor_pass, "after_or_fix": after_anchor_pass},
        "newly_anchor": newly_anchor,
        "approved": len(approved),
        "top_candidates": top_candidates(cands, allow),
    }
    print("=== pending 후보 재판정 (%s) — 총 %d건 ===" % (date_s, len(cands)))
    print("전(before):", json.dumps(before, ensure_ascii=False, sort_keys=True))
    print("후(after) :", json.dumps(after, ensure_ascii=False, sort_keys=True))
    print("anchor 통과: before(AND 버그)=%d → after(OR 수정)=%d (+%d)" % (
        before_anchor_pass, after_anchor_pass, after_anchor_pass - before_anchor_pass))
    print("새로 앵커를 통과한 레고·건프라 후보: 레고 %d · 건프라 %d" % (newly_anchor["lego"], newly_anchor["gundam"]))
    print("approved: %d건" % len(approved))
    tc = summary["top_candidates"]
    print("상위 레고·건프라 후보(앵커 통과, 판매처 미검증 pending) %d건:" % len(tc))
    for i, x in enumerate(tc[:15], 1):
        print("  %2d. [%s] %s · %s원 · 리뷰 %s · %s" % (
            i, x["anchor"], x["title"][:52], format(x["now"], ","), x["reviews"], x["mall"] or "(판매처 없음)"))
    if args.json_out:
        with open(args.json_out, "w", encoding="utf-8") as f:
            json.dump(summary, f, ensure_ascii=False, indent=2)
        print("요약 저장:", args.json_out)

    if args.dry_run:
        print("(dry-run — 파일을 쓰지 않았습니다)")
        return 0

    now_iso = datetime.datetime.now(pc.KST).isoformat(timespec="seconds")
    queue["updated_at"] = now_iso
    queue["counts"] = {"total": len(cands),
                       "pending": len([c for c in cands if c.get("status") != "approved"]),
                       "approved": len([c for c in cands if c.get("status") == "approved"])}
    queue["last_rejudged_at"] = now_iso
    pc.write_json(os.path.join(root, "data", "popular_candidates_queue.json"), queue)
    if approved:
        pool["updated_at"] = now_iso
        pc.write_json(os.path.join(root, "data", "popular_pool.json"), pool)
    print("기록: data/popular_candidates_queue.json" + (" · data/popular_pool.json" if approved else ""))
    return 0


def top_candidates(cands, allow, limit=20):
    """현재 anchor_ok 를 통과한 레고·건프라 후보 중 다음 확인용 상위 목록.

    점수 = 할인율(orig>now) + 리뷰 신뢰도 + 판매처·링크 존재 + 가격대(9천~30만원) — 판매처가 아직
    허용 목록에 없어 전부 pending 이므로 '다음 08:00 공식몰/브랜드커넥트 확인' 우선순위로 씁니다.
    """
    out = []
    for c in cands:
        if str(c.get("anchor") or "") not in ("lego", "gundam"):
            continue
        if not pc.anchor_ok(c, allow):
            continue
        now = float(c.get("now") or 0)
        orig = float(c.get("orig") or 0)
        pct = int(round((1 - now / orig) * 100)) if orig > now > 0 else 0
        reviews = int(c.get("reviews") or 0)
        score = pct * 1.5 + min(reviews, 300) / 10.0 + (20 if c.get("mall") else 0) + (10 if 9000 <= now <= 300000 else 0)
        api_id = str(c.get("api_id") or "")
        sku = re.sub(r"[^0-9]", "", api_id.replace("live-", ""))
        out.append({
            "score": round(score, 1), "anchor": c.get("anchor"), "title": c.get("title"),
            "now": int(now), "orig": int(orig), "pct": pct, "reviews": c.get("reviews"),
            "rating": c.get("rating"), "mall": c.get("mall") or "",
            "link": c.get("link") or "",
            "detail_url": ("https://kidultdrop.com/api/detail?sku=" + sku) if sku else "",
            "thumb": c.get("thumb") or "", "pending_reason": c.get("pending_reason") or "",
        })
    out.sort(key=lambda x: (-x["score"], x["now"]))
    return out[:limit]


if __name__ == "__main__":
    sys.exit(main())
