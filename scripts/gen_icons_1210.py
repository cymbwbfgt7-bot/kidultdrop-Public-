#!/usr/bin/env python3
"""키덜트드롭 최종 로고(downloads/modern-white-mono-soft3d.png)로 파비콘·앱 아이콘 전체 생성.
2026-12-10 최종 확정 프레임(784x481 in 1254x1254, 정중앙)을 그대로 축소한다.
"""
import base64
import io
import os
import sys

from PIL import Image, ImageChops

SRC = os.path.join(os.path.dirname(__file__), "../../../downloads/modern-white-mono-soft3d.png")
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BG = None


def load_master():
    im = Image.open(SRC).convert("RGB")
    bg = im.getpixel((3, 3))
    diff = ImageChops.difference(im, Image.new("RGB", im.size, bg)).convert("L")
    bbox = diff.point(lambda v: 255 if v > 12 else 0).getbbox()
    print(f"master {im.size} bg={bg} bbox={bbox}")
    return im, bg, bbox


def resize_ladder(im, size):
    """단계적 축소로 작은 크기에서도 선명하게."""
    out = im
    while out.width > size * 2:
        out = out.resize((out.width // 2, out.height // 2), Image.LANCZOS)
    return out.resize((size, size), Image.LANCZOS)


def write_png(im, size, path, bg, rounded=None):
    tile = resize_ladder(im, size)
    if rounded is not None:
        from PIL import ImageDraw
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=rounded, fill=255)
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        canvas.paste(tile.convert("RGBA"), (0, 0), mask)
        tile = canvas
    tile.save(path, "PNG", optimize=True)
    print(f"  {os.path.relpath(path, ROOT):40s} {size}x{size} {os.path.getsize(path):>7d}B")


def write_ico(im, path, bg):
    tmp = resize_ladder(im, 48)
    tmp.save(path, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    print(f"  {os.path.relpath(path, ROOT):40s} ico(16,32,48) {os.path.getsize(path):>7d}B")


def write_svg(im, bg, path, px=256):
    tile = resize_ladder(im, px)
    buf = io.BytesIO()
    tile.save(buf, "PNG", optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode()
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">\n'
        '  <defs><clipPath id="r"><rect width="120" height="120" rx="26" ry="26"/></clipPath></defs>\n'
        f'  <rect width="120" height="120" rx="26" ry="26" fill="rgb({bg[0]},{bg[1]},{bg[2]})"/>\n'
        f'  <image clip-path="url(#r)" href="data:image/png;base64,{b64}" x="0" y="0" width="120" height="120"/>\n'
        "</svg>\n"
    )
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)
    print(f"  {os.path.relpath(path, ROOT):40s} svg+{px}png {os.path.getsize(path):>7d}B")


def main():
    im, bg, bbox = load_master()
    print("writing icons …")
    # 루트(사이트가 직접 서빙하는 표준 경로)
    write_ico(im, os.path.join(ROOT, "favicon.ico"), bg)
    for s in (16, 32, 48):
        write_png(im, s, os.path.join(ROOT, f"favicon-{s}x{s}.png"), bg)
    write_png(im, 180, os.path.join(ROOT, "apple-touch-icon.png"), bg)
    write_png(im, 192, os.path.join(ROOT, "icon-192.png"), bg)
    write_png(im, 512, os.path.join(ROOT, "icon-512.png"), bg)
    write_png(im, 96, os.path.join(ROOT, "favicon-96x96.png"), bg)
    write_svg(im, bg, os.path.join(ROOT, "icon.svg"))
    write_svg(im, bg, os.path.join(ROOT, "favicon.svg"))

    # assets/ (기존 경로 유지 — 하위 페이지가 /assets/favicon-64.png 를 씀)
    a = os.path.join(ROOT, "assets")
    write_png(im, 64, os.path.join(a, "favicon-64.png"), bg)
    write_png(im, 32, os.path.join(a, "favicon-32.png"), bg)
    write_png(im, 180, os.path.join(a, "apple-touch-icon.png"), bg)
    write_png(im, 192, os.path.join(a, "icon-192.png"), bg)
    write_png(im, 512, os.path.join(a, "icon-512.png"), bg)
    write_png(im, 512, os.path.join(a, "kd-logo-glass.png"), bg)
    # 앱 안 로고 표시용(둥근 모서리 타일) — auth 모달·푸터 등
    write_png(im, 180, os.path.join(a, "logo-round-180.png"), bg, rounded=40)
    write_png(im, 512, os.path.join(a, "logo-round-512.png"), bg, rounded=114)

    # miniapp/ (앱 안 미니앱 화면·자체 매니페스토)
    m = os.path.join(ROOT, "miniapp")
    if os.path.isdir(m):
        ma = os.path.join(m, "assets")
        write_png(im, 64, os.path.join(ma, "favicon-64.png"), bg)
        write_png(im, 180, os.path.join(ma, "apple-touch-icon.png"), bg)
        write_png(im, 192, os.path.join(ma, "icon-192.png"), bg)
        write_png(im, 512, os.path.join(ma, "icon-512.png"), bg)
        write_png(im, 512, os.path.join(ma, "kd-logo-glass.png"), bg)
        write_svg(im, bg, os.path.join(m, "icon.svg"))
    print("done")


if __name__ == "__main__":
    sys.exit(main())
