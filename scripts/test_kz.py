#!/usr/bin/env python3
"""키덜트존 A+B 기능 검증 — 로컬 서버(기본 http://127.0.0.1:8899/index.html)."""
import sys, json
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8899/index.html"
res = {}
errs = []


def ids(pg):
    return pg.evaluate("() => Array.from(document.querySelectorAll('#kdGalBody .kg-card')).map(c => c.getAttribute('data-gid'))")


with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)[:300]))
    pg.on("console", lambda m: (m.type == "error" and "Failed to load resource" not in m.text) and errs.append("CONSOLE " + m.text[:200]))
    pg.goto(base + "?gal=1", wait_until="domcontentloaded")
    pg.wait_for_timeout(2500)
    pg.evaluate("""() => { const w = document.getElementById('kdw'); if (w && !w.hidden) { const b = w.querySelector('.kdw-x, .kdw-cta, button'); if (b) b.click(); } }""")
    pg.wait_for_timeout(2500)

    # 1) 피드 크롬
    res["cards"] = len(ids(pg))
    res["lead_removed"] = pg.evaluate("() => !document.querySelector('.kdgal-lead')")
    res["writebar"] = pg.evaluate("() => !!document.querySelector('#kdGalWriteBar')")
    res["cam"] = pg.evaluate("() => !!document.querySelector('#kdGalCam')")
    res["fab_visible"] = pg.evaluate("() => { const f = document.getElementById('kdGalFab'); return !!f && getComputedStyle(f).display !== 'none'; }")
    res["chips_one_line"] = pg.evaluate("""() => { const c = document.querySelector('.kdgal-chips');
      return !!c && getComputedStyle(c).flexWrap === 'nowrap' && c.scrollWidth > c.clientWidth + 40 && c.getBoundingClientRect().height < 46; }""")
    res["card_aspect"] = pg.evaluate("""() => { const b = document.querySelector('.kg-card .kg-img');
      const r = b.getBoundingClientRect(); return +(r.height / r.width).toFixed(3); }""")
    res["card_lines"] = pg.evaluate("() => { const c = document.querySelector('.kg-card'); return c.querySelector('.kg-title').getBoundingClientRect().height; }")
    res["badge_ct"] = pg.evaluate("() => document.querySelectorAll('.kg-card .kg-badge').length")
    res["price_pill"] = pg.evaluate("() => document.querySelectorAll('.kg-card .kg-price').length")
    res["ad_cards"] = pg.evaluate("() => document.querySelectorAll('.kg-ad').length")

    # 2) 정렬 3종 + 유저 글 우선
    def first_user(pg, mode):
        pg.evaluate("(m) => document.querySelector('[data-gsort=\"%s\"]').click()" % mode)
        pg.wait_for_timeout(400)
        lst = ids(pg)
        return {"n": len(lst), "first": lst[0] if lst else None,
                "first_is_user": bool(lst) and not (lst[0].startswith("gal-") or lst[0].startswith("seed-"))}
    res["sort_new"] = first_user(pg, "new")
    res["sort_hot"] = first_user(pg, "hot")
    res["sort_rec"] = first_user(pg, "rec")
    res["sort_marker"] = pg.evaluate("() => document.querySelector('[data-gsort].on').getAttribute('data-gsort')")

    # 3) 새로고침
    before = ids(pg)[:6]
    pg.evaluate("() => document.getElementById('kdGalRefresh').click()")
    pg.wait_for_timeout(3000)
    res["refresh_ok"] = len(ids(pg)) > 0
    res["refresh_reshuffled"] = ids(pg)[:6] != before

    # 4) 카드 최저가 pill → 상품 모달
    pg.evaluate("() => document.querySelector('.kg-card .kg-price').click()")
    pg.wait_for_timeout(1200)
    res["pill_opens_modal"] = pg.evaluate("() => { const m = document.getElementById('detailModal'); if (!m) return false; const r = m.getBoundingClientRect(); return getComputedStyle(m).display !== 'none' && r.height > 200; }")
    res["pill_modal_title"] = pg.evaluate("() => (document.getElementById('detailTitle')||{}).textContent")
    res["pill_modal_body_len"] = pg.evaluate("() => ((document.getElementById('detailBody')||{}).innerHTML||'').length")
    pg.evaluate("() => document.getElementById('detailCloseBtn').click()")
    pg.wait_for_timeout(600)

    # 5) 카드 → 상세
    pg.evaluate("() => document.querySelector('.kg-card').click()")
    pg.wait_for_timeout(900)
    res["detail_strip"] = pg.evaluate("() => !!document.querySelector('.kgd-strip')")
    res["detail_strip_n"] = pg.evaluate("() => document.querySelectorAll('.kgd-sp').length")
    res["detail_pins"] = pg.evaluate("() => document.querySelectorAll('.kgd-img .kg-pin').length")
    res["detail_cta"] = pg.evaluate("() => { const b = document.getElementById('kdGalCta'); return !!b && !b.hidden; }")
    res["detail_no_old_list"] = pg.evaluate("() => !document.querySelector('.kdg-tags')")
    res["strip_header"] = pg.evaluate("() => { const h = document.querySelector('.kdg-strip-h'); return h ? h.innerText.replace(/\\s+/g, ' ') : null; }")

    # 5a) 스트립 카드 → 모달
    pg.evaluate("() => document.querySelector('.kgd-sp[data-spid]').click()")
    pg.wait_for_timeout(1200)
    res["strip_opens_modal"] = pg.evaluate("() => { const m = document.getElementById('detailModal'); return !!m && getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().height > 200; }")
    pg.evaluate("() => document.getElementById('detailCloseBtn').click()")
    pg.wait_for_timeout(700)
    # 상세로 돌아왔는지
    res["back_to_detail"] = pg.evaluate("() => document.documentElement.classList.contains('gal-detail')")

    # 5b) 핀 → 모달
    if res["detail_pins"]:
        pg.evaluate("() => document.querySelector('.kgd-img .kg-pin').click()")
        pg.wait_for_timeout(1200)
        res["pin_opens_modal"] = pg.evaluate("() => { const m = document.getElementById('detailModal'); return !!m && getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().height > 200; }")
        pg.evaluate("() => document.getElementById('detailCloseBtn').click()")
        pg.wait_for_timeout(700)
    else:
        res["pin_opens_modal"] = "no-pins"

    res["fab_hidden_in_detail_now"] = pg.evaluate("() => getComputedStyle(document.getElementById('kdGalFab')).display === 'none'")
    # 6) 좋아요 · 공유
    like_before = pg.evaluate("() => { const b = document.getElementById('kdGalLike'); return b ? b.textContent.trim() : null; }")
    pg.evaluate("() => document.getElementById('kdGalLike').click()")
    pg.wait_for_timeout(700)
    res["like_before_after"] = [like_before, pg.evaluate("() => { const b = document.getElementById('kdGalLike'); return b ? b.textContent.trim() : null; }")]
    res["like_persisted"] = pg.evaluate("() => Object.keys(localStorage).some(k => k.indexOf('kd_gal_liked_') === 0)")
    pg.evaluate("() => document.getElementById('kdGalShare').click()")
    pg.wait_for_timeout(700)
    res["share_no_error"] = True


    # 7) FAB → 글쓰기
    pg.evaluate("() => { const b = document.getElementById('kdGalBack'); if (b) b.click(); }")
    pg.wait_for_timeout(700)
    res["fab_visible_in_feed"] = pg.evaluate("() => getComputedStyle(document.getElementById('kdGalFab')).display !== 'none'")
    pg.evaluate("() => document.getElementById('kdGalFab').click()")
    pg.wait_for_timeout(900)
    res["fab_opens_write"] = pg.evaluate("() => document.documentElement.classList.contains('gal-write') && !!document.getElementById('kgwSubmit')")
    res["fab_hidden_in_write"] = pg.evaluate("() => getComputedStyle(document.getElementById('kdGalFab')).display === 'none'")
    # 8) 작성바 → 글쓰기
    pg.evaluate("() => document.getElementById('kdGalBack').click()")
    pg.wait_for_timeout(700)
    pg.evaluate("() => document.getElementById('kdGalWriteBar').click()")
    pg.wait_for_timeout(700)
    res["writebar_opens_write"] = pg.evaluate("() => document.documentElement.classList.contains('gal-write') && !!document.getElementById('kgwSubmit')")
    pg.evaluate("() => document.getElementById('kdGalBack').click()")
    pg.wait_for_timeout(700)
    res["back_to_feed"] = pg.evaluate("() => !document.documentElement.classList.contains('gal-write') && !!document.querySelector('.kdgal-grid')")

    # 9) ?gal= 딥링크 상세
    first_id = ids(pg)[0]
    pg2 = ctx.new_page()
    pg2.goto(base.split("/index.html")[0] + "/index.html?gal=" + first_id, wait_until="domcontentloaded")
    pg2.wait_for_timeout(3500)
    pg2.evaluate("""() => { const w = document.getElementById('kdw'); if (w && !w.hidden) { const b = w.querySelector('.kdw-x, .kdw-cta, button'); if (b) b.click(); } }""")
    pg2.wait_for_timeout(1500)
    res["deeplink_detail"] = pg2.evaluate("() => document.documentElement.classList.contains('gal-detail') && !!document.querySelector('.kgd-comment')")
    res["deeplink_id"] = first_id
    res["deeplink_comment"] = pg2.evaluate("() => (document.querySelector('.kgd-comment')||{}).textContent")

    br.close()

print(json.dumps(res, ensure_ascii=False, indent=1))
print("ERRORS:", len(errs))
for e in errs[:10]:
    print(" ", e)
