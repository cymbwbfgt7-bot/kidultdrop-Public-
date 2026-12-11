#!/usr/bin/env python3
"""index.html 안의 인라인 <script> 블록 문법 검사 (quickjs로 파싱만, 실행 안 함)."""
import re
import sys

import quickjs

path = sys.argv[1] if len(sys.argv) > 1 else "index.html"
html = open(path, encoding="utf-8").read()
blocks = re.findall(r"<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>", html, re.S | re.I)
print("script blocks:", len(blocks))
bad = 0
for i, (attrs, body) in enumerate(blocks):
    if "ld+json" in attrs or "application/json" in attrs:
        continue
    ctx = quickjs.Context()
    try:
        ctx.eval("(function(){\n" + body + "\n})")
    except Exception as e:  # noqa: BLE001
        bad += 1
        print(f"--- block {i} len={len(body)}: {str(e)[:400]}")
print("syntax errors:", bad)
sys.exit(1 if bad else 0)
