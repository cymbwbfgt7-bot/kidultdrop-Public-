#!/usr/bin/env python3
"""키덜트존 2026-12-10 폴리싱 검증 — 실서버/로컬 공용, 390x844 · 375x812.

확인 항목
  1) 좌우 여백: 문서·화면 scrollWidth <= clientWidth(오버플로 0), 제목·카드·칩이 16px 라인에 정렬
  2) 상단: [프사 실루엣/이미지] + 검색창 1줄, '내 글 · ♡ 좋아요' 필터, 우하단 '＋ 자랑하기' 알약
  3) 검색: 본문·닉네임·제품 태그로 즉시 필터, 지우기 버튼
  4) 프사: 시트 열기 → 업로드(128x128 JPEG) → 홈 아바타·내 정보 반영 → 삭제(실루엣)
  5) 상세 순서: 사진 → 본문 → '사진 속 제품' 스트립 → 카테고리·하트·공유 → 다른 장식장

사용:
  LD_LIBRARY_PATH=/workspace/.kdlibs/root/usr/lib/x86_64-linux-gnu \
  python3 scripts/verify_kz_ui.py shots/kz2 [https://beta.kidultdrop.pages.dev]
(base_url 생략 시 127.0.0.1 임시 서버로 이 리포지토리를 띄웁니다.)
"""
import sys, json, socket, subprocess, time, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

outdir = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "shots/kz2")
base = sys.argv[2] if len(sys.argv) > 2 else ""
outdir.mkdir(parents=True, exist_ok=True)
ROOT = pathlib.Path(__file__).resolve().parent.parent

srv = None
if not base:
    s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
    srv = subprocess.Popen(["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1"],
                           cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    base = f"http://127.0.0.1:{port}"
    time.sleep(1.0)

# 프사 업로드용 테스트 사진(세로 사진 → 가운데 정사각 크롭 확인)
av = Image.new("RGB", (700, 1000), "#ffd9e4")
d = ImageDraw.Draw(av)
d.ellipse((150, 300, 550, 700), fill="#ff7fa8")
av.save("/tmp/kz2_avatar.jpg", quality=92)

MEASURE = r"""
() => {
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return {l:+r.left.toFixed(1), r:+r.right.toFixed(1)}; };
  const g = document.getElementById('kdGal');
  return {
    vw: innerWidth,
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    galOverflow: g ? g.scrollWidth - g.clientWidth : null,
    title: box(document.querySelector('.kdgal-htitle')),
    dot: box(document.querySelector('.kdgal-hdot')),
    tools: box(document.getElementById('kdGalHeadTools')),
    srch: box(document.querySelector('.kdgal-srch')),
    avatar: box(document.querySelector('.kdgal-myav')),
    input: box(document.querySelector('#kdGalQ')),
    cam: !!document.querySelector('#kdGalCam'),
    chipFirst: box(document.querySelector('#kdGalChips button')),
    grid: box(document.querySelector('#kdGalGrid')),
    cardRight: (() => { const c = document.querySelectorAll('#kdGalGrid .kg-card'); return c.length > 1 ? box(c[1]) : null; })(),
    fab: box(document.getElementById('kdGalFab')),
    fabText: (document.querySelector('#kdGalFab span') || {}).textContent,
    silhouette: !!document.querySelector('.kdgal-myav .kd-av svg'),
    outside: [...document.querySelectorAll('#kdGal *')].filter(el => {
      const r = el.getBoundingClientRect();
      if (!r.width || el.closest('#kdGalChips')) return false;
      return r.left < -0.6 || r.right > innerWidth + 0.6;
    }).length
  };
}
"""

results = {}
errors = []
try:
    with sync_playwright() as p:
        br = p.chromium.launch()
        for w, h in [(390, 844), (375, 812)]:
            ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2,
                                 is_mobile=True, has_touch=True,
                                 user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.goto(base + "/?gal=1", wait_until="domcontentloaded")
            pg.wait_for_timeout(2600)
            try:
                pg.evaluate("() => { const w = document.getElementById('kdw'); if (w && !w.hidden) { const b = w.querySelector('.kdw-x, .kdw-cta, button'); if (b) b.click(); } }")
            except Exception:
                pass
            pg.wait_for_timeout(300)
            pg.evaluate("() => { if (window.kdGalOpen && document.getElementById('kdGal').hidden) window.kdGalOpen(); }")
            pg.wait_for_timeout(2200)

            res = {"home": pg.evaluate(MEASURE)}
            pg.screenshot(path=str(outdir / f"01-home-{w}.png"))

            # 검색: 첫 카드 본문의 한 조각 + 닉네임
            first = pg.evaluate("""() => {
              const t = document.querySelector('#kdGalGrid .kg-title');
              const n = document.querySelector('#kdGalGrid .kg-foot .kg-nick');
              return {title: t ? t.textContent.trim() : '', nick: n ? n.textContent.trim().split(' ')[0] : ''};
            }""")
            kw = first["title"][:2] or first["nick"]
            pg.fill("#kdGalQ", kw); pg.wait_for_timeout(500)
            res["search"] = {"kw": kw, "count": pg.text_content("#kdGalCount"),
                             "cards": pg.eval_on_selector_all("#kdGalGrid .kg-card", "e=>e.length")}
            pg.screenshot(path=str(outdir / f"02-search-{w}.png"))
            pg.click("#kdGalQx"); pg.wait_for_timeout(400)

            # 프사 시트 + 업로드 + 삭제
            pg.click("#kdGalMyAv"); pg.wait_for_timeout(450)
            sheet_open = pg.eval_on_selector("#kdAvModal", "e=>e.classList.contains('open')")
            pg.screenshot(path=str(outdir / f"03-avatar-sheet-{w}.png"))
            pg.set_input_files("#kdAvFile", "/tmp/kz2_avatar.jpg"); pg.wait_for_timeout(1300)
            up = pg.evaluate("""() => {
              const v = localStorage.getItem('kd_gal_photo') || '';
              const im = document.querySelector('.kdgal-myav .kd-av img');
              return {open: true, chars: v.length, kb: +(v.length * 0.75 / 1024).toFixed(1),
                      natural: im ? [im.naturalWidth, im.naturalHeight] : null};
            }""")
            pg.screenshot(path=str(outdir / f"04-avatar-set-{w}.png"))
            pg.click("#kdAvDel"); pg.wait_for_timeout(500)
            up["deleted"] = pg.evaluate("() => ({ls: localStorage.getItem('kd_gal_photo'), sil: !!document.querySelector('.kdgal-myav .kd-av svg')})")
            pg.click("#kdAvClose"); pg.wait_for_timeout(300)
            res["avatar"] = dict(up, sheetOpen=sheet_open)

            # 내 정보의 프사 행
            pg.evaluate("() => window.openMeModal && window.openMeModal()")
            pg.wait_for_timeout(700)
            res["me"] = pg.evaluate("() => ({row: !!document.getElementById('meAvBtn'), label: (document.getElementById('meAvBtn')||{}).textContent})")
            pg.screenshot(path=str(outdir / f"05-me-{w}.png"))
            pg.evaluate("() => document.getElementById('meModal').classList.remove('open')")
            pg.wait_for_timeout(300)

            # 상세 순서 + 상세 스샷
            pg.click("#kdGalGrid .kg-card"); pg.wait_for_timeout(1400)
            res["detailOrder"] = pg.evaluate("() => [...document.querySelectorAll('#kdGalBody > *')].map(e => e.className || e.tagName)")
            pg.screenshot(path=str(outdir / f"06-detail-{w}.png"))

            results[f"{w}x{h}"] = res
            ctx.close()
        br.close()
finally:
    if srv:
        srv.terminate()

print(json.dumps(results, ensure_ascii=False, indent=1))
print("PAGEERRORS:", json.dumps(errors, ensure_ascii=False))
