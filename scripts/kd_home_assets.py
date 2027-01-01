#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""홈 index.html 에서 분리한 /assets/kd-home-* 자산을 원래 인라인 블록으로 되돌립니다.

2027-01-01: 홈 index.html 1.95MB → 약 115KB 분리 — 인라인 <style>·<script> 를 내용 해시 파일명으로
/assets/ 에 추출하고 index.html 에는 같은 자리에 <link rel="stylesheet" ... data-kd-split="1"> 또는
<script src="/assets/kd-home-*.js" data-kd-split="1"></script> 만 남겼습니다.
(핫딜 배열 NAVER_CONNECT_DROPS · FEM_HOT_AFFILIATE 는 매일 아침 갱신 스크립트가 index.html 에서
직접 읽으므로 <script data-kd-hotdeals="1"> 로 인라인 유지 — 이 모듈은 건드리지 않습니다.)

index.html 안의 코드·CSS 문자열을 검사하는 스크립트(qa_verify · check_js_syntax · build_og_index ·
gen_warm_list)가 분리 전과 똑같이 동작하도록, index.html 의 분리 태그를 원래 <style>/<script> 블록으로
되돌린 문자열을 만듭니다.
"""
import os
import re

SPLIT_RE = re.compile(
    r'<link rel="stylesheet" href="(/assets/kd-home-[^"]+\.css)" data-kd-split="1"(?: data-kd-style-id="([^"]+)")?>'
    r'|<script src="(/assets/kd-home-[^"]+\.js)" data-kd-split="1"></script>',
    re.S,
)


def split_urls(html):
    """index.html 이 참조하는 분리 자산 URL 목록(문서 순서) — ('css'|'js', '/assets/...')."""
    out = []
    for m in SPLIT_RE.finditer(html or ""):
        if m.group(1):
            out.append(("css", m.group(1)))
        else:
            out.append(("js", m.group(3)))
    return out


def expand(html, load):
    """분리 태그를 원래 인라인 블록으로 되돌립니다. load(url) -> 파일 내용."""
    def rep(m):
        if m.group(1):
            sid = m.group(2)
            return (f'<style id="{sid}">' if sid else "<style>") + load(m.group(1)) + "</style>"
        return "<script>" + load(m.group(3)) + "</script>"

    return SPLIT_RE.sub(rep, html or "")


def local_loader(root):
    root = os.path.abspath(root)

    def load(url):
        p = os.path.join(root, url.lstrip("/").split("?", 1)[0])
        try:
            return open(p, encoding="utf-8").read()
        except Exception:
            return ""

    return load


def home_source(root):
    """분리 전 인라인 상태로 되돌린 index.html 문자열 (로컬 파일 기준)."""
    root = os.path.abspath(root)
    html = open(os.path.join(root, "index.html"), encoding="utf-8").read()
    return expand(html, local_loader(root))
