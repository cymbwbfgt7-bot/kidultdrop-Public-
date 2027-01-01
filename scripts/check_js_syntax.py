#!/usr/bin/env python3
"""index.html 안의 인라인 <script> 블록과 분리된 /assets/kd-home-*.js 문법 검사 (quickjs로 파싱만, 실행 안 함).

2027-01-01: 홈 index.html 인라인 스크립트 대부분을 내용 해시 파일명으로 /assets/kd-home-*.js 로
분리했습니다. index.html 이 참조하는 분리 스크립트도 함께 파싱해 문법 오류 0을 확인합니다.
"""
import os
import re
import sys

import quickjs

path = sys.argv[1] if len(sys.argv) > 1 else "index.html"
base = os.path.dirname(os.path.abspath(path))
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

# 분리된 외부 스크립트(/assets/kd-home-*.js, data-kd-split="1")도 같은 기준으로 파싱합니다.
ext = re.findall(r'<script src="(/assets/kd-home-[^"]+\.js)" data-kd-split="1"></script>', html)
print("external split scripts:", len(ext))
for rel in ext:
    fp = os.path.join(base, rel.lstrip("/"))
    if not os.path.exists(fp):
        bad += 1
        print(f"--- external {rel}: 파일 없음")
        continue
    body = open(fp, encoding="utf-8").read()
    ctx = quickjs.Context()
    try:
        ctx.eval("(function(){\n" + body + "\n})")
    except Exception as e:  # noqa: BLE001
        bad += 1
        print(f"--- external {rel} len={len(body)}: {str(e)[:400]}")

print("syntax errors:", bad)
sys.exit(1 if bad else 0)
