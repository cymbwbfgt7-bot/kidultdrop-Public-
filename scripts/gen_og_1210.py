#!/usr/bin/env python3
"""키덜트드롭 공유 배너(1200x630) — 새 화이트+블루·핑크 KD. 브랜드 톤.
img/og-default.png, img/twitter-image.png 를 만든다.
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W, H = 1200, 630
BG = (251, 251, 253)
INK = (15, 17, 21)
MUTED = (91, 98, 112)
FAINT = (152, 160, 172)
BLUE = (43, 91, 245)
PURPLE = (123, 70, 232)
PINK = (255, 47, 154)

KR = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
LAT = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"

SS = 3  # 슈퍼샘플링 배율


def font(path, size):
    return ImageFont.truetype(path, size)


def radial_glow(canvas, center, radius, color, peak):
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.sqrt((xx - center[0]) ** 2 + (yy - center[1]) ** 2) / radius
    a = np.clip(1 - d, 0, 1) ** 2 * peak
    layer = np.zeros((H, W, 4), dtype=np.uint8)
    layer[..., 0], layer[..., 1], layer[..., 2] = color
    layer[..., 3] = (a * 255).astype(np.uint8)
    return Image.alpha_composite(canvas, Image.fromarray(layer, "RGBA"))


def gradient(size, colors, horizontal=True):
    w, h = size
    g = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(g)
    n = w if horizontal else h
    stops = [(i / (len(colors) - 1), c) for i, c in enumerate(colors)]
    for i in range(n):
        t = i / max(1, n - 1)
        col = stops[-1][1]
        for k in range(len(stops) - 1):
            t0, c0 = stops[k]
            t1, c1 = stops[k + 1]
            if t0 <= t <= t1:
                f = 0 if t1 == t0 else (t - t0) / (t1 - t0)
                col = tuple(int(c0[j] + (c1[j] - c0[j]) * f) for j in range(3))
                break
        if horizontal:
            d.line([(i, 0), (i, h)], fill=col)
        else:
            d.line([(0, i), (w, i)], fill=col)
    return g


def text_mask(text, fnt, stroke=0):
    big = font(fnt.path, fnt.size * SS)
    box = ImageDraw.Draw(Image.new("L", (10, 10))).textbbox((0, 0), text, font=big,
                                                           stroke_width=stroke * SS)
    img = Image.new("L", (box[2] - box[0] + 8 * SS, box[3] - box[1] + 8 * SS), 0)
    ImageDraw.Draw(img).text((4 * SS - box[0], 4 * SS - box[1]), text, font=big, fill=255,
                             stroke_width=stroke * SS, stroke_fill=255)
    return img.resize((max(1, img.width // SS), max(1, img.height // SS)), Image.LANCZOS)


def solid_text(base, pos, text, fnt, fill, stroke=0):
    m = text_mask(text, fnt, stroke)
    base.paste(Image.new("RGB", m.size, fill), (int(pos[0]), int(pos[1])), m)


def gradient_text(base, pos, text, fnt, colors, stroke=0):
    m = text_mask(text, fnt, stroke)
    base.paste(gradient(m.size, colors), (int(pos[0]), int(pos[1])), m)


def paste_logo(base, path, size, pos, shadow=True, radius=None, shadow_alpha=0.24):
    logo = Image.open(path).convert("RGBA").resize((size, size), Image.LANCZOS)
    if radius:
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
        logo.putalpha(Image.composite(logo.getchannel("A"), Image.new("L", (size, size), 0), mask))
    if shadow:
        sh = Image.new("RGBA", base.size, (0, 0, 0, 0))
        a = logo.getchannel("A").point(lambda v: int(v * shadow_alpha))
        sh.paste(Image.new("RGBA", (size, size), (15, 17, 21, 255)), (pos[0], pos[1] + 6), a)
        base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)))
    base.alpha_composite(logo, pos)


def main():
    base = Image.new("RGBA", (W, H), BG + (255,))
    base = radial_glow(base, (60, -40), 620, BLUE, 0.17)
    base = radial_glow(base, (1210, 700), 660, PINK, 0.16)
    base = radial_glow(base, (980, 300), 360, PURPLE, 0.07)

    # ── 헤더: 로고 + 워드마크
    paste_logo(base, os.path.join(ROOT, "assets/logo-round-512.png"), 48, (68, 54), shadow_alpha=0.18)
    f_wm = font(LAT, 25)
    solid_text(base, (126, 57), "KIDULT DROP", f_wm, INK)
    d = ImageDraw.Draw(base)
    wm = d.textlength("KIDULT DROP", font=f_wm)
    d.ellipse([126 + wm + 3, 76, 126 + wm + 10, 83], fill=(255, 95, 109))
    solid_text(base, (127, 89), "키덜트 가격비교", font(KR, 13), FAINT)

    # ── eyebrow
    base.paste(gradient((24, 3), [BLUE, PINK]), (68, 206))
    gradient_text(base, (100, 190), "국내 최초 · 키덜트 전문", font(KR, 15), [BLUE, PURPLE, PINK])

    # ── 헤드라인
    solid_text(base, (66, 232), "온라인·중고·오프라인", font(KR, 57), INK, stroke=1)
    gradient_text(base, (66, 302), "키덜트 최저가 한 번에", font(KR, 57), [BLUE, PURPLE, PINK], stroke=1)

    # ── 설명
    solid_text(base, (68, 406), "온라인 1,014곳 + 중고 3사 배송비 포함 최저가,", font(KR, 19), MUTED)
    solid_text(base, (68, 436), "전국 1,023곳 오프라인 성지 지도까지 한 화면에", font(KR, 19), MUTED)

    # ── CTA 필
    pw, ph = 286, 54
    pill = gradient((pw, ph), [BLUE, PURPLE, PINK]).convert("RGBA")
    mask = Image.new("L", (pw, ph), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, pw - 1, ph - 1], radius=14, fill=255)
    sh = Image.new("RGBA", base.size, (0, 0, 0, 0))
    tmp = Image.new("RGBA", (pw, ph), (94, 63, 224, 140))
    sh.paste(tmp, (68, 498), mask)
    base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    base.paste(pill, (68, 492), mask)
    f_cta = font(LAT, 22)
    d = ImageDraw.Draw(base)
    tw = d.textlength("kidultdrop.com", font=f_cta)
    solid_text(base, (68 + (pw - tw) / 2, 505), "kidultdrop.com", f_cta, (255, 255, 255))

    # ── 오른쪽 로고 아트
    ring = Image.new("RGBA", base.size, (0, 0, 0, 0))
    rg = gradient((420, 420), [BLUE, PURPLE, PINK]).convert("RGBA")
    rm = Image.new("L", (420, 420), 0)
    ImageDraw.Draw(rm).ellipse([0, 0, 419, 419], fill=100)
    ring.paste(rg, (838, 138), rm)
    base.alpha_composite(ring.filter(ImageFilter.GaussianBlur(46)))
    paste_logo(base, os.path.join(ROOT, "assets/logo-round-512.png"), 306, (888, 162),
               shadow_alpha=0.22, radius=76)

    # ── 하단 태그
    solid_text(base, (68, 578), "레고   ·   피규어   ·   건프라   ·   카드   ·   PC부품   ·   콘솔   ·   데스크테리어",
               font(KR, 15), FAINT)

    out = base.convert("RGB")
    for name in ("og-default.png", "twitter-image.png"):
        p = os.path.join(ROOT, "img", name)
        out.save(p, "PNG", optimize=True)
        print(name, out.size, os.path.getsize(p), "B")


if __name__ == "__main__":
    main()
