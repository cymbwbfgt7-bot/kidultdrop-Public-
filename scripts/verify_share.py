#!/usr/bin/env python3
"""공유 시안 로컬 검증 — 390px 모바일에서 공유 버튼·딥링크·미리보기(og)를 확인하고 스크린샷을 남깁니다.

  LD_LIBRARY_PATH=/workspace/.kdlibs/root/usr/lib/x86_64-linux-gnu \
  FONTCONFIG_FILE=/workspace/fontsconf/fonts.conf \
  python3 scripts/verify_share.py

결과물: shots/*.png, shots/report.json (콘솔 에러·가로 넘침·딥링크 오픈 여부)
"""
from __future__ import annotations

import asyncio
import json
import os
import subprocess
import sys
import time
import urllib.parse
import urllib.request

from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "preview"))
SHOTS = os.path.join(ROOT, "shots")
PORT = int(os.environ.get("KD_PORT", "8110"))
BASE = f"http://127.0.0.1:{PORT}"

report: dict = {"screens": [], "og": [], "console": [], "pageerrors": [], "notes": []}


def http_get(path: str, timeout: float = 25.0) -> str:
    with urllib.request.urlopen(BASE + path, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def meta_of(html: str) -> dict:
    import re

    out = {}

    def grab(attr, key):
        m = re.search(r'<meta\s+' + attr + r'="' + re.escape(key) + r'"\s+content="([^"]*)"', html, re.I)
        return m.group(1) if m else ""

    for key in ("og:title", "og:description", "og:image", "og:url", "og:type", "product:price:amount"):
        out[key] = grab("property", key)
    for key in ("twitter:card", "description"):
        out[key] = grab("name", key)
    m = re.search(r"<title>([\s\S]*?)</title>", html, re.I)
    out["title"] = m.group(1).strip() if m else ""
    return out


async def screen(pg, name, *, full=False, delay=350):
    await pg.wait_for_timeout(delay)
    path = os.path.join(SHOTS, name + ".png")
    await pg.screenshot(path=path, full_page=full)
    overflow = await pg.evaluate(
        "() => ({doc: document.documentElement.scrollWidth - window.innerWidth,"
        " body: document.body.scrollWidth - window.innerWidth})"
    )
    report["screens"].append({"name": name, "file": os.path.relpath(path, ROOT), "overflow": overflow})
    return overflow


def prepare_targets() -> dict:
    """중고·매장·일정 데모 대상을 실제 데이터에서 고릅니다."""
    out: dict = {}
    # 중고: 라이브 검색 1건
    try:
        data = json.loads(http_get("/api/used?q=" + urllib.parse.quote("레고 75453")))
        items = data.get("items") or []
        it = next((x for x in items if str(x.get("thumb") or "").startswith("http")), items[0] if items else None)
        if it:
            out["used_url"] = "/?used=%s&kw=%s" % (
                urllib.parse.quote(str(it["id"])), urllib.parse.quote("레고 75453"))
            out["used_item"] = {k: it.get(k) for k in ("id", "title", "price", "platform", "thumb")}
    except Exception as e:  # noqa: BLE001
        out["notes"] = [f"중고 데모 대상 조회 실패: {e}"]
    # 매장: 색인 첫 매장(매장 사진이 없어 og 이미지는 브랜드 기본 이미지)
    idx = json.load(open(os.path.join(ROOT, "data", "og-index.json"), encoding="utf-8"))
    sid = next(iter(idx.get("stores") or {}), "")
    if sid:
        out["store_id"] = sid
        out["store_name"] = (idx["stores"][sid] or {}).get("n", "")
    # 일정: 오늘 이후 + 사진이 있는 카드
    cal = json.load(open(os.path.join(ROOT, "data", "calendar.json"), encoding="utf-8")).get("cal") or []
    for c in cal:
        d = str(c.get("d") or "")
        if d >= "2026-12" and c.get("img"):
            out["cal_key"] = str(c.get("search") or c.get("title") or "")
            out["cal_item"] = {k: c.get(k) for k in ("title", "d", "img", "note", "where")}
            break
    out["og_paths"] = [
        ["/?q=75453", "상품(카탈로그에 있는 레고 75453)"],
        ["/?store=" + urllib.parse.quote(str(out.get("store_id") or "")), "매장 상세(지도 성지)"],
        ["/?cal=" + urllib.parse.quote(str(out.get("cal_key") or "")), "발매 일정"],
        [out.get("used_url") or "/?used=x", "중고 매물"],
        ["/?q=" + urllib.parse.quote("레고 오프월드 샌드크롤러와 머드혼 (75453)"), "라이브 상품(색인에 없는 실시간 검색)"],
    ]
    return out


async def main() -> None:
    os.makedirs(SHOTS, exist_ok=True)
    srv = subprocess.Popen(
        [sys.executable, os.path.join(ROOT, "preview", "server.py"), "--port", str(PORT)],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT,
        env=dict(os.environ, KD_PREVIEW_VERBOSE=""),
    )
    time.sleep(1.6)
    try:
        # 데모 대상은 지금 실제 데이터에서 고릅니다(중고 1건·매장 1곳·발매 일정 1건).
        report.update(prepare_targets())
        async with async_playwright() as p:
            browser = await p.chromium.launch()
            ctx = await browser.new_context(
                viewport={"width": 390, "height": 844}, device_scale_factor=2,
                is_mobile=True, has_touch=True, locale="ko-KR",
                permissions=["clipboard-read", "clipboard-write"],
            )
            pg = await ctx.new_page()
            state = {"page": "home"}
            report["console"] = []

            def on_console(m):
                if m.type != "error":
                    return
                report["console"].append({"page": state["page"], "text": m.text[:240]})

            pg.on("console", on_console)
            pg.on("pageerror", lambda e: report["pageerrors"].append(str(e)[:300]))
            pg.on("response", lambda r: report.setdefault("bad_responses", []).append(
                {"status": r.status, "url": r.url[:200], "local": "://127.0.0.1" in r.url})
                if r.status >= 400 else None)

            # 진입할 때마다 뜨는 웰컴 모달이 화면을 덮지 않게 오늘 하루는 닫아 둡니다.
            await ctx.add_init_script(
                "try{localStorage.setItem('kdw_welcome_hide_v2', "
                "new Date(Date.now()+9*3600e3).toISOString().slice(0,10));}catch(e){}"
            )

            # ① 홈 → 상품 카드 → 상세 모달 헤더의 공유 아이콘
            state["page"] = "home"
            await pg.goto(BASE + "/", wait_until="load")
            await pg.wait_for_timeout(3200)
            await screen(pg, "01-home-390")

            card = pg.locator("#list .card").first
            if await card.count():
                await card.click()
                await pg.wait_for_timeout(1200)
                opened = await pg.evaluate("document.getElementById('detailModal').classList.contains('open')")
                report["notes"].append(f"카드 클릭 상세 열림: {opened}")
                await screen(pg, "02-detail-share-icon-390")
                # 공유 시트(mobile 에뮬레이터에는 navigator.share 가 없어 대체 시트가 뜹니다)
                await pg.click("#detailShareBtn")
                await screen(pg, "03-share-sheet-item-390")
                await pg.click("#kdShareCopyBtn")
                await pg.wait_for_timeout(500)
                try:
                    clip = await pg.evaluate("navigator.clipboard.readText()")
                except Exception as e:  # noqa: BLE001
                    clip = f"(clipboard read failed: {e})"
                report["notes"].append("복사된 상품 링크: " + str(clip)[:200])
                await screen(pg, "04-share-copied-toast-390", delay=150)
                await pg.evaluate("document.getElementById('detailModal').classList.remove('open')")

            # ② 딥링크 ?q=상품 → 상세 모달이 바로 열림
            state["page"] = "deeplink-product"
            await pg.goto(BASE + "/?q=75453", wait_until="load")
            await pg.wait_for_timeout(2200)
            d = await pg.evaluate(
                "() => ({open: document.getElementById('detailModal').classList.contains('open'),"
                " title: (document.querySelector('#detailBody .detail-title')||{}).textContent || ''})"
            )
            report["notes"].append("딥링크 ?q=75453 → " + json.dumps(d, ensure_ascii=False))
            await screen(pg, "05-deeplink-product-390")

            # ②-b 라이브 상품 공유 링크(?q=제목) → 검색 후 그 상품 상세가 바로 열리는지
            state["page"] = "deeplink-live-title"
            await pg.goto(BASE + "/?q=" + urllib.parse.quote("레고 오프월드 샌드크롤러와 머드혼 (75453)"),
                          wait_until="load")
            await pg.wait_for_timeout(5200)
            lt = await pg.evaluate(
                "() => ({open: document.getElementById('detailModal').classList.contains('open'),"
                " title: (document.querySelector('#detailBody .detail-title')||{}).textContent || '',"
                " cards: document.querySelectorAll('#list .card').length})")
            report["notes"].append("딥링크 라이브 제목 → " + json.dumps(lt, ensure_ascii=False))
            await screen(pg, "05b-deeplink-live-title-390")

            # ③ 중고 매물 딥링크 (라이브 API → 3사 시세 모달)
            used_url = report.get("used_url") or ""
            if used_url:
                state["page"] = "deeplink-used"
                await pg.goto(BASE + used_url, wait_until="load")
                await pg.wait_for_timeout(5200)
                u = await pg.evaluate(
                    "() => ({open: document.getElementById('usedDetailModal').classList.contains('open'),"
                    " title: (document.querySelector('#usedDetailBody .used-dt-name')||{}).textContent || ''})"
                )
                report["notes"].append("딥링크 중고 → " + json.dumps(u, ensure_ascii=False))
                await screen(pg, "06-deeplink-used-390")

            # ④ 매장 딥링크 → 지도 + 매장 카드
            store_id = report.get("store_id") or ""
            if store_id:
                state["page"] = "deeplink-store"
                await pg.goto(BASE + "/?store=" + urllib.parse.quote(store_id), wait_until="load")
                await pg.wait_for_timeout(5200)
                s = await pg.evaluate(
                    "() => ({open: !document.getElementById('kdMapDetail').hidden,"
                    " name: (document.querySelector('.kdmd-name')||{}).textContent || '',"
                    " mapMode: !!window.__kdMapMode})"
                )
                report["notes"].append("딥링크 매장 → " + json.dumps(s, ensure_ascii=False))
                await screen(pg, "07-deeplink-store-390")
                if s.get("open"):
                    await pg.click("[data-kdmd-share]")
                    await screen(pg, "08-share-sheet-store-390", delay=300)

            # ⑤ 발매 일정 딥링크 → 캘린더 + 상세 시트 + 카드 강조
            cal_key = report.get("cal_key") or ""
            if cal_key:
                state["page"] = "deeplink-cal"
                await pg.goto(BASE + "/?cal=" + urllib.parse.quote(cal_key), wait_until="load")
                await pg.wait_for_timeout(3600)
                c = await pg.evaluate(
                    "() => ({sheet: document.getElementById('kdCalSheet').classList.contains('open'),"
                    " title: (document.querySelector('.kdcal-sheet-title')||{}).textContent || '',"
                    " calMode: !!window.__kdCalMode})"
                )
                report["notes"].append("딥링크 일정 → " + json.dumps(c, ensure_ascii=False))
                await screen(pg, "09-deeplink-calendar-390")
                # 시트를 닫고 카드 자체의 공유 아이콘도 확인
                await pg.evaluate("kdCalSheetClose()")
                await pg.wait_for_timeout(400)
                flash = await pg.evaluate("document.querySelectorAll('#kdCalList .kdc').length")
                report["notes"].append(f"캘린더 카드 수: {flash}")
                card_share = pg.locator("#kdCalList [data-cal-share]").first
                if await card_share.count():
                    await card_share.click()
                    await screen(pg, "10-share-sheet-calendar-390", delay=300)
                    await pg.evaluate("kdShareSheetClose()")
                await screen(pg, "11-calendar-cards-390", full=False, delay=300)
                # 카드 본문을 눌렀을 때도 상세 시트가 열리는지
                title_loc = pg.locator("#kdCalList .kdc-title").first
                if await title_loc.count():
                    await title_loc.click()
                    await pg.wait_for_timeout(500)
                    clicked = await pg.evaluate(
                        "() => document.getElementById('kdCalSheet').classList.contains('open')")
                    report["notes"].append(f"카드 본문 클릭 → 시트 열림: {clicked}")
                    await screen(pg, "11b-calendar-card-click-390", delay=200)
                    await pg.evaluate("kdCalSheetClose()")

            # ⑥ OS 공유 시트 경로(navigator.share 있음) — 실제 OS 시트 대신 호출 인자만 확인
            state["page"] = "share-arg"
            await pg.goto(BASE + "/?q=75453", wait_until="load")
            await pg.wait_for_timeout(1800)
            shared = await pg.evaluate(
                """async () => {
                    const calls = [];
                    navigator.share = async (o) => { calls.push(o); };
                    window.kdShareItem(window.__kdDetailId);
                    await new Promise(r => setTimeout(r, 120));
                    return calls.map(c => ({title: (c.title||'').slice(0,60), url: c.url, text: (c.text||'').slice(0,80)}));
                }"""
            )
            report["notes"].append("navigator.share 호출: " + json.dumps(shared, ensure_ascii=False))

            # ⑦ og 태그 (실제 카톡·X 크롤러가 받는 HTML)
            for path, label in report.get("og_paths") or []:
                try:
                    html = await asyncio.to_thread(http_get, path)
                    m = meta_of(html)
                    report["og"].append({"path": path, "label": label, **m})
                except Exception as e:  # noqa: BLE001
                    report["og"].append({"path": path, "label": label, "error": str(e)})

            # ⑧ 미리보기(og) 가 어떻게 보이는지 — 카톡 카드 모양으로 렌더링
            slug = {"상품(카탈로그에 있는 레고 75453)": "product",
                    "매장 상세(지도 성지)": "store",
                    "발매 일정": "calendar",
                    "중고 매물": "used"}
            for o in report["og"]:
                name = slug.get(o.get("label", ""))
                if not name or not o.get("og:title"):
                    continue
                import html as _html
                qs = urllib.parse.urlencode({
                    "t": _html.unescape(o["og:title"]),
                    "d": _html.unescape(o.get("og:description", "")),
                    "i": o.get("og:image", ""),
                    "h": "kidultdrop.com",
                })
                await pg.goto(BASE + "/preview/og-card.html?" + qs, wait_until="load")
                await screen(pg, "12-og-preview-" + name + "-390", delay=1000)

            # ⑨ PC(공유 시트 미지원 → 링크 복사 시트) 확인
            await browser.close()
            browser = await p.chromium.launch()
            pctx = await browser.new_context(viewport={"width": 1280, "height": 900}, locale="ko-KR",
                                             permissions=["clipboard-read", "clipboard-write"])
            ppg = await pctx.new_page()
            await pctx.add_init_script(
                "try{localStorage.setItem('kdw_welcome_hide_v2', "
                "new Date(Date.now()+9*3600e3).toISOString().slice(0,10));}catch(e){}")
            await ppg.goto(BASE + "/?q=75453", wait_until="load")
            await ppg.wait_for_timeout(2000)
            await ppg.click("#detailShareBtn")
            await ppg.wait_for_timeout(500)
            await screen(ppg, "14-share-sheet-pc-1280", delay=300)

            # ⑩ 외부 사진 서버(에누리)의 죽은 이미지 404를 막고 한 번 더 —
            #    우리 코드(공유·딥링크·시트)에서 나오는 콘솔 에러가 0인지 확인합니다.
            await browser.close()
            browser = await p.chromium.launch()
            cctx = await browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                                             has_touch=True, locale="ko-KR")

            async def _block(route):
                # 죽은 이미지 대신 1×1 투명 GIF 를 돌려줘 '로드 실패' 콘솔 로그를 없앱니다.
                await route.fulfill(status=200, content_type="image/gif",
                                    body=b"GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff!\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;")

            await cctx.route("**/photo3.enuri.info/**", _block)
            cpg = await cctx.new_page()
            clean = {"console": [], "pageerrors": []}
            cpg.on("console", lambda m: clean["console"].append(m.text[:200]) if m.type == "error" else None)
            cpg.on("pageerror", lambda e: clean["pageerrors"].append(str(e)[:200]))
            for path in ("/", "/?q=75453", report.get("used_url") or "/",
                         "/?store=" + urllib.parse.quote(report.get("store_id") or ""),
                         "/?cal=" + urllib.parse.quote(report.get("cal_key") or "")):
                await cpg.goto(BASE + path, wait_until="load")
                await cpg.wait_for_timeout(2600)
            report["clean_pass"] = clean
            report["notes"].append("외부 사진 404를 막은 재측정 — 콘솔 에러 %d / 페이지 에러 %d"
                                   % (len(clean["console"]), len(clean["pageerrors"])))

            await browser.close()
    finally:
        srv.terminate()
        try:
            srv.wait(timeout=5)
        except Exception:  # noqa: BLE001
            srv.kill()

    with open(os.path.join(SHOTS, "report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print(json.dumps(report, ensure_ascii=False, indent=1)[:6000])


if __name__ == "__main__":
    asyncio.run(main())
