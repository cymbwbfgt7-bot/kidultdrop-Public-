#!/usr/bin/env python3
"""index.html 의 카테고리 설정에서 data/warm-list.json 을 다시 만듭니다.

캐시 워머(kidultdrop-cache-warmer)가 이 파일을 읽어 /api/search?warm=1 을 미리 호출하고,
그 결과가 D1 site_snapshots 에 쌓입니다. 그래서 소분류/쿼리를 추가하면 이 파일도 같이
다시 만들어 커밋해야 새 탭이 첫 방문에도 0.05~0.1초로 뜹니다. (2026-12-08)

사용: python3 scripts/gen_warm_list.py
"""
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
OUT = ROOT / "data" / "warm-list.json"

ENTRY_RE = re.compile(r'^\s*"?([^":\n]+?)"?\s*:\s*\[(.*)\]\s*,?\s*$', re.M)
SCALAR_RE = re.compile(r'^\s*"?([^":\n]+?)"?\s*:\s*"([^"]*)"\s*,?\s*$', re.M)


def block(name: str, src: str) -> str:
    key = f"const {name} = {{"
    i = src.find(key)
    if i < 0:
        raise SystemExit(f"not found: {name}")
    i += len(key) - 1
    depth = 0
    for j in range(i, len(src)):
        c = src[j]
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                return src[i + 1:j]
    raise SystemExit(f"unbalanced: {name}")


def items(raw: str):
    out = []
    for part in raw.split(","):
        p = part.strip()
        if not p:
            continue
        p = p.strip().strip('"').strip("'")
        if p:
            out.append(p)
    return out


def flat_map(body: str):
    out = {}
    for line in body.splitlines():
        s = line.strip()
        if not s or s.startswith("//"):
            continue
        m = ENTRY_RE.match(line)
        if m:
            out[m.group(1).strip()] = items(m.group(2))
            continue
        m2 = SCALAR_RE.match(line)
        if m2:
            out[m2.group(1).strip()] = [m2.group(2).strip()]
            continue
    return out


def sub_query_map(body: str):
    """SUB_QUERY: cat → sub → [q] 또는 sub3 → [q]"""
    out = {}
    cat = None
    sub3_parent = None
    for line in body.splitlines():
        s = line.strip()
        if not s or s.startswith("//"):
            continue
        m = re.match(r'^([A-Za-z0-9_]+):\s*\{$', s)
        if m:
            cat = m.group(1)
            out.setdefault(cat, {})
            sub3_parent = None
            continue
        m = re.match(r'^"?([^":]+?)"?:\s*\{$', s)
        if m and cat:
            sub3_parent = m.group(1).strip()
            out[cat].setdefault(sub3_parent, {})
            continue
        m = ENTRY_RE.match(line)
        if m and cat:
            key = m.group(1).strip()
            vals = items(m.group(2))
            if sub3_parent:
                out[cat][sub3_parent][key] = vals
            else:
                out[cat][key] = vals
            continue
        if s in ("},", "}"):
            if sub3_parent:
                sub3_parent = None
            else:
                cat = None
    return out


def main():
    # 2027-01-01 홈 인라인 분리: CAT_MULTI·SUB_QUERY 등 설정은 /assets/kd-home-app-core-*.js 에 있으므로
    # kd_home_assets.home_source() 로 분리 자산을 인라인 상태로 되돌려 읽습니다.
    import sys as _sys
    _sys.path.insert(0, str(Path(__file__).resolve().parent))
    import kd_home_assets
    src = kd_home_assets.home_source(ROOT)
    entries = []
    seen = set()

    def add(q, cat, source):
        q = str(q or "").strip()
        if not q:
            return
        k = (q, cat)
        if k in seen:
            return
        seen.add(k)
        entries.append({"q": q, "cat": cat, "src": source})

    for cat, qs in flat_map(block("CAT_MULTI", src)).items():
        for q in qs:
            add(q, cat, f"CAT_MULTI.{cat}")

    for cat, qs in flat_map(block("FEMALE_CAT_MULTI", src)).items():
        for q in qs:
            add(q, cat, f"FEMALE_CAT_MULTI.{cat}")

    sq = sub_query_map(block("SUB_QUERY", src))
    for cat, subs in sq.items():
        for sub, val in subs.items():
            if isinstance(val, dict):
                for sub3, qs in val.items():
                    for q in qs:
                        add(q, cat, f"SUB_QUERY.{cat}.{sub}.{sub3}")
            else:
                for q in val:
                    add(q, cat, f"SUB_QUERY.{cat}.{sub}")

    for key, qs in flat_map(block("FEMALE_SUB_QUERY", src)).items():
        cat = key.split("|")[0]
        for q in qs:
            add(q, cat, f"FEMALE_SUB_QUERY.{key}")

    for sub, qs in flat_map(block("FEMALE_LEGO_SUB_QUERY", src)).items():
        for q in qs:
            add(q, "lego", f"FEMALE_LEGO_SUB_QUERY.{sub}")

    # 여성 피규어 3단 칩(애니캐릭터 작품별 · 팝마트 개별 IP)
    for sub, q in flat_map(block("FEM_ANIME_QUERY", src)).items():
        for v in q:
            add(v, "figure", f"FEM_ANIME_QUERY.{sub}")
    for sub, q in flat_map(block("FEM_POPMART_QUERY", src)).items():
        for v in q:
            add(v, "figure", f"FEM_POPMART_QUERY.{sub}")

    prefetch = flat_map(block("PREFETCH_TOP_SUBS", src))
    for cat, subs in prefetch.items():
        for sub in subs:
            vals = (sq.get(cat) or {}).get(sub)
            if isinstance(vals, dict):
                vals = vals.get("전체") or next(iter(vals.values()), [])
            for q in (vals or [sub]):
                add(q, cat, f"PREFETCH_TOP_SUBS.{cat}.{sub}")

    # 중고(당근·중고나라·번개) 탭 기본 조회어
    used = [
        "포켓몬카드", "포켓몬 카드", "유희왕카드", "유희왕 카드", "원피스카드", "원피스 카드게임",
        "레고 스타워즈", "레고", "닌텐도 스위치", "스위치 2", "건프라", "건담 프라모델", "피규어",
        "치이카와", "산리오", "가챠", "젤리캣", "실바니안", "RTX 5070", "그래픽카드", "아이패드",
        "봇치 더 록", "귀멸의 칼날", "주술회전", "하이큐", "조이드", "카드 슬라이브", "탑로더",
        "레고 테크닉", "원피스 만화책", "아크릴 진열장", "HG 건담", "레고 반지의 제왕", "자석축 키보드",
        "팝마트", "스컬판다", "콜렉트북", "파샤코레",
    ]
    used = [u.replace("카드 슬라이브", "카드 슬리브") for u in used]

    entries.sort(key=lambda e: (e["src"], e["q"]))
    kst = timezone(timedelta(hours=9))
    data = {
        "updatedAt": datetime.now(kst).isoformat(timespec="seconds"),
        "entries": entries,
        "used": used,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {OUT} · entries={len(entries)} · used={len(used)}")


if __name__ == "__main__":
    main()
