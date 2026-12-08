#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""승인 전 미리보기 환경.

seo_preview/ 폴더를 그대로 '사이트 루트'로 서빙합니다(URL이 실제 배포 URL과 같아짐).
그래서 미리보기 폴더에 앱 본체(index.html)·정적 자산 사본을 함께 넣어 둡니다.
"""
import os
import shutil
import threading
import http.server
import socketserver
import functools

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PREVIEW = os.path.join(ROOT, "seo_preview")


def prepare():
    os.makedirs(PREVIEW, exist_ok=True)
    # 앱 본체와 정적 자산은 사본으로 (원본은 건드리지 않음)
    for name in ("index.html", "icon.svg", "manifest.webmanifest", "robots.txt", "ads.txt", "sw.js"):
        src = os.path.join(ROOT, name)
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(PREVIEW, name))
    for d in ("assets", "img"):
        src, dst = os.path.join(ROOT, d), os.path.join(PREVIEW, d)
        if os.path.isdir(src) and not os.path.isdir(dst):
            shutil.copytree(src, dst)
    return PREVIEW


def serve(port):
    prepare()
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=PREVIEW)

    class Q(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

        def log_message(self, *a):
            pass

    httpd = Q(("127.0.0.1", port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd
