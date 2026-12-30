#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-31 2라운드 — /cal/ 월별 정적 페이지 발매 카드에 D-DAY 스티커 배지.

  · 확정일(M/D)만 기울어진 스티커(오늘 D-DAY 검정 · 임박 D-3 이하 핑크 · 그 외 레몬)
  · 미정('1월')은 손대지 않음
  · 런타임에 오늘(KST) 기준으로 다시 계산 (지난 날짜는 평문 날짜로 복귀)
  python3 scripts/cal_sticker_1231.py [--check]
"""
import glob
import os
import re
import sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD_DAY = date(2026, 12, 31)

CSS = '''<style id="kd-cal-stk-css">
/* 2026-12-31 2라운드 — 발매 카드 D-DAY 스티커 배지 */
.callist .cal .cd{flex:0 0 54px!important;display:flex;justify-content:flex-start;align-items:flex-start;padding-top:0!important}
.cd-stk{display:inline-flex;align-items:center;justify-content:center;min-width:46px;padding:6px 7px 5px;border-radius:9px;background:#FFE08A;box-shadow:0 0 0 1.5px #17181B,2px 2px 0 rgba(23,24,27,.16);font-size:12.5px;font-weight:900;letter-spacing:-.03em;line-height:1;color:#17181B;font-variant-numeric:tabular-nums;transform:rotate(-4deg);transform-origin:50% 60%}
.cd-stk.is-soon{background:#FFD6DD}
.cd-stk.is-today{background:#17181B;color:#FFE08A;transform:rotate(-3deg)}
.cd-stk.is-past{background:transparent;box-shadow:none;transform:none;font-size:11px;font-weight:800;color:var(--kd-sub,#64707d);min-width:0;padding:2px 0 0;letter-spacing:-.02em}
@media (prefers-reduced-motion: reduce){.cd-stk{transform:none}}
</style>'''

JS = '''<script id="kd-cal-stk-js">
(function(){
  var els = document.querySelectorAll(".cd-stk"); if (!els.length) return;
  var now = new Date(Date.now() + 9 * 3600 * 1000);
  var base = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  Array.prototype.forEach.call(els, function (el) {
    var y = +el.getAttribute("data-yy"), m = +el.getAttribute("data-mm"), d = +el.getAttribute("data-dd");
    if (!y || !m || !d) return;
    var diff = Math.round((Date.UTC(y, m - 1, d) - base) / 86400000);
    el.classList.toggle("is-past", diff < 0);
    el.classList.toggle("is-today", diff === 0);
    el.classList.toggle("is-soon", diff > 0 && diff <= 3);
    if (diff < 0) el.textContent = m + "/" + d;
    else if (diff === 0) el.textContent = "D-DAY";
    else el.textContent = "D-" + diff;
  });
})();
</script>
'''


def label_for(diff):
    if diff == 0:
        return "D-DAY"
    if diff > 0:
        return "D-%d" % diff
    return None


def main():
    check = "--check" in sys.argv
    files = sorted(glob.glob(os.path.join(ROOT, "cal", "20??-??", "index.html")))
    total = 0
    for f in files:
        ym = os.path.basename(os.path.dirname(f))
        year = int(ym[:4])
        s = open(f, encoding="utf-8").read()
        orig = s

        def repl(m):
            nonlocal_total = None
            mm, dd = int(m.group(1)), int(m.group(2))
            try:
                diff = (date(year, mm, dd) - BUILD_DAY).days
            except ValueError:
                return m.group(0)
            txt = label_for(diff)
            if txt is None:
                return '<div class="cd">%d/%d</div>' % (mm, dd)
            cls = "cd-stk" + (" is-today" if diff == 0 else (" is-soon" if diff <= 3 else ""))
            return '<div class="cd"><span class="%s" data-yy="%d" data-mm="%d" data-dd="%d">%s</span></div>' % (cls, year, mm, dd, txt)

        s = re.sub(r'<div class="cd">(\d{1,2})/(\d{1,2})</div>', repl, s)
        total += s.count('class="cd-stk')

        if "</head>" in s and 'id="kd-cal-stk-css"' not in s:
            s = s.replace("</head>", CSS + "\n</head>", 1)
        if 'id="kd-cal-stk-js"' not in s:
            s = s.replace("</body>", JS + "</body>", 1)
        if s != orig:
            if not check:
                open(f, "w", encoding="utf-8").write(s)
            print("updated", ym)
    print("sticker badges:", total)
    if check:
        bad = [f for f in files if 'id="kd-cal-stk-css"' not in open(f, encoding="utf-8").read()]
        if bad:
            print("MISSING css:", bad)
            sys.exit(1)
        print("OK")


if __name__ == "__main__":
    main()
