#!/usr/bin/env python3
"""생성된 하위 페이지(p/ spot/ deal/ used/ cal/ theme/ miniapp/)의 파비콘 링크를
2026-12-10 최종 로고 + 캐시 버스팅(?v=20261210-2)으로 일괄 교체."""
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DIRS = ["p", "spot", "deal", "used", "cal", "theme", "miniapp"]
Q = "?v=20261210-2"

ABS_OLD = '<link rel="icon" href="/assets/favicon-64.png" type="image/png">'
ABS_NEW = (
    f'<link rel="shortcut icon" href="/favicon.ico{Q}">'
    f'<link rel="icon" href="/favicon.ico{Q}" sizes="any">'
    f'<link rel="icon" href="/favicon-32x32.png{Q}" type="image/png" sizes="32x32">'
    f'<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png{Q}">'
    f'<link rel="icon" href="/assets/favicon-64.png{Q}" type="image/png" sizes="64x64">'
)
REL_OLD = '<link rel="icon" href="assets/favicon-64.png" type="image/png" sizes="64x64" />'


def main():
    n_abs = n_rel = 0
    for d in DIRS:
        base = os.path.join(ROOT, d)
        if not os.path.isdir(base):
            continue
        for dirpath, _, files in os.walk(base):
            for fn in files:
                if not fn.endswith(".html"):
                    continue
                p = os.path.join(dirpath, fn)
                with open(p, encoding="utf-8") as f:
                    src = f.read()
                new = src
                if ABS_OLD in new:
                    new = new.replace(ABS_OLD, ABS_NEW)
                    n_abs += 1
                # 중복 방지: 이미 같은 블록이 있으면 건너뜀
                if '<link rel="icon" href="assets/favicon-64.png"' in new:
                    new = new.replace(
                        '<link rel="apple-touch-icon" href="assets/apple-touch-icon.png" />',
                        '<link rel="apple-touch-icon" sizes="180x180" href="assets/apple-touch-icon.png?{q}" />'.format(q=Q[1:]),
                    )
                    new = new.replace(
                        '<link rel="icon" href="assets/favicon-64.png" type="image/png" sizes="64x64" />',
                        f'<link rel="shortcut icon" href="favicon.ico{Q}">'
                        f'<link rel="icon" href="favicon-32x32.png{Q}" type="image/png" sizes="32x32">'
                        f'<link rel="icon" href="assets/favicon-64.png{Q}" type="image/png" sizes="64x64" />',
                        1,
                    )
                    new = new.replace(
                        '<link rel="icon" href="assets/icon-192.png" type="image/png" sizes="192x192" />',
                        f'<link rel="icon" href="assets/icon-192.png{Q}" type="image/png" sizes="192x192" />',
                    )
                    n_rel += 1
                if new != src:
                    with open(p, "w", encoding="utf-8") as f:
                        f.write(new)
    print(f"absolute pages updated: {n_abs}, relative pages updated: {n_rel}")


if __name__ == "__main__":
    sys.exit(main())
