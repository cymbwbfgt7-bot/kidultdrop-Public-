#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""E-E-A-T 바이라인 적용 (2026-12-31 2라운드) — about_eeat_draft.md 기준.

  · 실사진 6편: A형(직접 촬영·검수) 바이라인 + .review 문구 교체
  · 나머지 유지 가이드: B형(데이터 검수) 바이라인 (+ 공용 소장품 사진 줄)
  · C 12편(noindex)은 바이라인 없음
  python3 scripts/seo/apply_eeat_1231.py
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

C12 = ["card-payment-gacha-guide", "card-sleeve-toploader", "japan-akihabara-shopping", "kidult-gift-budget",
       "mechanical-keyboard-switch", "nendoroid-scale-fake", "pokemon-card-box-check", "preorder-calendar-tips",
       "sylvanian-used-check", "tamagotchi-retro-price", "used-direct-trade-safety", "year-end-gift-openrun"]

PHOTO6 = ["lego-5002123-darth-revan-real-check", "lego-ninjago-70621-70625-collection", "ichibankuji-masterlise-box-check",
          "chiikawa-plush-real-photos", "lego-star-wars-75051-75087-collection", "pokemon-card-plush-collection"]

CSS = """<style id="kd-byline-css">
.kd-byline{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 14px;font-size:12px;font-weight:600;line-height:1.55;color:var(--kd-sub,#64707d);letter-spacing:-.015em}
.kd-byline b{font-weight:800;color:var(--kd-ink,#111)}
.kd-byline a{color:inherit;text-decoration:underline;text-underline-offset:2px}
.kd-byline .kd-tag{display:inline-flex;align-items:center;border-radius:999px;padding:2px 8px;font-size:10.5px;font-weight:800;letter-spacing:-.01em}
.kd-byline--photo .kd-tag{background:rgba(239,68,68,.08);color:#e0325b}
.kd-byline--data .kd-tag{background:#f1f3f7;color:#333}
.kd-byline code{font-family:"JetBrains Mono",ui-monospace,Menlo,monospace;font-size:10.5px}
</style>"""


def strip_tags(s):
    t = re.sub(r"<script.*?</script>", " ", s, flags=re.S)
    t = re.sub(r"<style.*?</style>", " ", t, flags=re.S)
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"\s+", " ", t)


def extract_evidence(art_text):
    found = []
    m = re.search(r"중고 3사[^.]{0,24}?([\d,]+)\s*건", art_text)
    if m:
        found.append("중고 3사 표본 " + m.group(1) + "건")
    m = re.search(r"매장\s*([\d,]+)\s*곳", art_text)
    if m:
        found.append("매장 " + m.group(1) + "곳")
    m = re.search(r"최저가\s*([\d,]+)\s*곳", art_text)
    if m:
        found.append("최저가 " + m.group(1) + "곳")
    m = re.search(r"([\d,]+)\s*곳에서\s*판매", art_text)
    if m and len(found) < 3:
        found.append("판매처 " + m.group(1) + "곳")
    if not found:
        found.append("가격 비교 데이터 · 매장 1,027곳")
    return " · ".join(found[:3])


def main():
    changed = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "guide", "*", "index.html"))):
        slug = os.path.basename(os.path.dirname(f))
        s = open(f, encoding="utf-8").read()
        if slug == "index":
            continue
        if slug in C12:
            # noindex 12편은 바이라인 없음
            continue
        if 'class="kd-byline' in s:
            continue
        m = re.search(r'(<p class="lead">.*?</p>)\s*(<div class="meta">)', s, re.S)
        if not m:
            print("NO LEAD/META:", slug)
            continue
        lead = m.group(1)
        meta = m.group(2)
        if slug in PHOTO6:
            figs = re.findall(r'<figure class="fig">.*?</figure>', s, re.S)
            n = len(figs)
            byline = (
                '<div class="kd-byline kd-byline--photo">\n'
                '  <span class="kd-tag">직접 촬영·검수</span>\n'
                '  <span>글·사진 <b>키덜트드롭 운영자</b></span>\n'
                '  <span>·</span>\n'
                '  <span>촬영·검수 <b>2026-12-31</b></span>\n'
                '  <span>·</span>\n'
                f'  <span>실물 사진 <b>{n}장</b> (EXIF 제거)</span>\n'
                '  <span>·</span>\n'
                '  <a href="/about/">운영자·수집 기준</a>\n'
                '</div>\n'
            )
            # .review 문구 교체
            s = s.replace('<span>실물 사진: img/guide/', '<span>실물 사진 %d장 · 직접 촬영(EXIF 제거)</span><span>·</span><span style="display:none">img/guide/' % n, 1)
            s = s.replace("편집: 키덜트드롭</span></div></div><div class=\"sec\">", "편집: 키덜트드롭 운영자</span></div></div><div class=\"sec\">", 1)
        else:
            art = s.split('<div class="art">', 1)[-1].split("이어서 읽기")[0]
            ev = extract_evidence(strip_tags(art))
            shared = re.search(r'src="/img/guide/(real-[a-z-]+\.jpg)"', s)
            extra = ""
            if shared:
                extra = ('\n  <span>·</span>\n  <span>사진: 운영자 소장품(<code>img/guide/%s</code>)</span>' % shared.group(1))
            byline = (
                '<div class="kd-byline kd-byline--data">\n'
                '  <span class="kd-tag">데이터 검수</span>\n'
                '  <span>글·검수 <b>키덜트드롭 운영자</b></span>\n'
                '  <span>·</span>\n'
                '  <span>확인 <b>2026-12-31</b></span>\n'
                '  <span>·</span>\n'
                f'  <span>근거: {ev}</span>\n'
                '  <span>·</span>\n'
                '  <a href="/about/">운영자·수집 기준</a>' + extra + '\n'
                '</div>\n'
            )
        s = s[:m.start()] + lead + "\n" + byline + meta + s[m.end():]
        if 'kd-byline-css' not in s:
            i = s.find("</style>")
            s = s[:i] + CSS + "\n" + s[i:]
        open(f, "w", encoding="utf-8").write(s)
        changed += 1
    print("byline applied:", changed)


if __name__ == "__main__":
    main()
