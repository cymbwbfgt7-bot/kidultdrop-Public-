#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""동네별 성지·인기제품 최저가 SEO 정적 페이지 생성기 (2026-12-08 화이트 커머스 리디자인).

  data/stores.json   (오프라인 매장 1,014곳 실데이터)
  seo_preview/seo-deals.json (라이브 API에서 받은 실제 상품·판매처 가격)
  scripts/seo/zone_content.py (지역별 원고)
  → spot/<slug>/index.html, deal/<slug>/index.html, spot/index.html, deal/index.html, sitemap.xml

디자인 원칙
  · 순백(#FFFFFF)·옅은 그레이(#F4F6F8·#F9FAFB) 바탕, 진한 블랙(#111827), 포인트 #FF5A1F
  · 첫 화면 = 핵심 숫자 카드 + 1줄 요약 + 바로 보이는 매장/판매처 리스트 (줄글 벽 없음)
  · 가격은 본섭과 같은 '배송비 포함 총액' 기준으로 순위를 매기고, 상품가·배송비를 함께 적습니다.
JS 없이 모든 글·표가 HTML에 그대로 들어갑니다(봇이 읽을 수 있게).
"""
import html
import json
import os
import re
import datetime
import sys as _sys
import urllib.parse
import urllib.request

# 이 파일을 스크립트로 실행하면 모듈 이름이 __main__ 이라, gen_extra/gen_bulk/gen_zone 의
# `import gen_pages as G` 가 같은 파일을 두 번째 모듈로 읽어 FOOTER_STATE·페이지 함수가
# 따로 놀았습니다(푸터 링크가 페이지 종류마다 비어 보임). 실행 중인 모듈을 gen_pages 로 등록해
# 어떤 경로로 불러도 같은 모듈을 쓰게 합니다.
_sys.modules.setdefault("gen_pages", _sys.modules[__name__])

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "seo_preview")  # 승인 전까지는 배포되지 않는 폴더에 만듭니다
SITE = "https://kidultdrop.com"
# 공유 미리보기 기본 이미지 (1200×630 브랜드 배너) — 예전엔 정사각 로고(icon-512)만 나갔습니다.
OG_DEFAULT = "/img/og-default.png"
TODAY = datetime.date.today()
NOW_LABEL = datetime.datetime.now().strftime("%Y년 %m월 %d일 %H:%M")
STORE_DATA_DATE = "2026-12-07"          # 옛 기준일(더 이상 화면에 찍지 않음 — 방문 전 영업 여부 확인 권장)
STORE_DATA_NOTE = "방문 전 영업 여부 확인 권장"

import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import zone_content as ZC  # noqa: E402
import zone_auto as ZA  # noqa: E402
import seo_aff as AFF  # noqa: E402  (제휴 래핑·경쟁사 링크 차단)
import story_1217 as ST  # noqa: E402  (구글봇 대응 — 실데이터 기반 고유 해설 문단)

CAT = {
    "gacha": "가챠", "figure": "피규어", "lego": "레고", "card": "카드",
    "game": "게임", "kuji": "쿠지", "tech": "전자기기",
}
CAT_ORDER = ["gacha", "figure", "lego", "card", "kuji", "game", "tech"]
# 매장 카드·매장 페이지에서 같은 장르 '온라인 최저가' 목록으로 보내는 본섭 링크.
# (매장 재고가 아니라 온라인 몰 가격 비교 — 문구에도 그대로 드러나게 적습니다.)
ONLINE_LOW_HREF = {
    "gacha": "/?cat=gacha&sort=low",
    "kuji": "/?cat=gacha&sort=low",
    "figure": "/?cat=figure&sort=low",
    "lego": "/?cat=lego&sort=low",
    "card": "/?cat=card&sort=low",
    "game": "/?cat=game&sort=low",
    "tech": "/?cat=pc&sort=low",
}
DAYS = "월화수목금토일"
NEAR = {
    "서울": ["경기", "인천"],
    "경기": ["서울", "인천"],
    "인천": ["서울", "경기"],
    "부산": ["울산", "경남", "대구"],
    "대구": ["경북", "부산"],
    "대전": ["충북", "충남", "세종"],
    "광주": ["전남", "전북"],
    "울산": ["부산", "경남"],
    "충북": ["대전", "충남"],
    "제주": ["부산", "서울"],
}
REGION_ORDER = ["서울", "경기", "인천", "부산", "대구", "대전", "광주", "울산", "세종", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"]


def e(s):
    return html.escape(str(s or ""), quote=True)


def abs_url(u):
    """og:image/og:url 로 나갈 주소를 절대 URL로 만듭니다.
    상품 사진은 외부 CDN 절대 주소인데 예전에는 앞에 SITE를 또 붙여
    'https://kidultdrop.comhttps://image.enuri.info/…' 같은 깨진 주소가 나갔습니다."""
    s = str(u or "").strip()
    if not s:
        return SITE + OG_DEFAULT
    if re.match(r"^https?://", s, re.I):
        return s
    return SITE + "/" + s.lstrip("/")


def won(n):
    return f"{int(n):,}원"


def norm(s):
    return re.sub(r"[\s\.\-\(\)\[\],·]", "", str(s or ""))


MERGED = {}  # 합쳐서 사라진 매장 id → 실제로 남긴 매장 id


def _tokens(name):
    return set(t for t in re.split(r"[\s/·,]+", str(name or "")) if len(t) >= 2)


def _similar(a, b):
    import difflib
    return difflib.SequenceMatcher(None, norm(a), norm(b)).ratio()


def _same_shop(a, b):
    """같은 구역에 중복 등록된 '같은 매장'인지 판단합니다."""
    same_addr = bool(norm(a["addr"])) and norm(a["addr"]) == norm(b["addr"])
    same_tel = bool(a.get("tel")) and a.get("tel") == b.get("tel")
    if not (same_addr or same_tel):
        return False
    na, nb = norm(a["name"]), norm(b["name"])
    if na == nb:
        return True
    short, long_ = sorted([na, nb], key=len)
    if long_.startswith(short) and len(short) / max(len(long_), 1) >= 0.4:
        return True
    if same_tel:
        ta, tb = _tokens(a["name"]), _tokens(b["name"])
        if ta and tb:
            jac = len(ta & tb) / len(ta | tb)
            if jac >= 0.5:
                return True
    return False


def load_stores():
    data = json.load(open(os.path.join(ROOT, "data/stores.json"), encoding="utf-8"))
    stores = data["stores"]
    out = []
    for s in stores:
        dup = None
        for prev in out:
            if prev["zone"] == s["zone"] and _same_shop(prev, s):
                dup = prev
                break
        if dup is None:
            out.append(s)
            continue
        MERGED[s["id"]] = dup["id"]
        if len(s.get("hours") or "") + len(s.get("tel") or "") > len(dup.get("hours") or "") + len(dup.get("tel") or ""):
            out[out.index(dup)] = s
            MERGED[dup["id"]] = s["id"]
    return out, data


def kakao_url(s):
    return "https://map.kakao.com/link/search/" + urllib.parse.quote(f"{s['name']} {s.get('addr','')}".strip())


def naver_url(s):
    return "https://map.naver.com/p/search/" + urllib.parse.quote(f"{s['name']} {s.get('addr','')}".strip())


def google_url(s):
    u = str(s.get("url") or "")
    if u.startswith("http"):
        return u
    return "https://www.google.com/maps/search/" + urllib.parse.quote(f"{s['name']} {s.get('addr','')}".strip())


# ────────────────────────── 표기 다듬기 ──────────────────────────
def _day_run(days):
    """['월','화','수'] → '월~수' / 7일이면 '매일' / 띄엄띄엄이면 '월·일'."""
    idx = [DAYS.index(d) for d in days if d in DAYS]
    if not idx:
        return ""
    if len(idx) == 7:
        return "매일"
    if len(idx) == 1:
        return days[0]
    if sorted(idx) == list(range(idx[0], idx[0] + len(idx))) and idx == sorted(idx):
        return f"{DAYS[idx[0]]}~{DAYS[idx[-1]]}"
    return "·".join(DAYS[i] for i in sorted(idx))


def fmt_hours(h):
    """'월 10:00~20:30 · 화 10:00~20:30 · 수 10:00~20:30' → '월~수 10:00~20:30'."""
    raw = str(h or "").strip()
    if not raw:
        return "영업시간 미확인"
    parts = [p.strip() for p in raw.split("·") if p.strip()]
    seq = []
    for p in parts:
        m = re.match(r"^([월화수목금토일][월화수목금토일,\s]*)\s+(.*)$", p)
        if m:
            days = [d for d in m.group(1) if d in DAYS]
            seq.append((days, m.group(2).strip()))
        else:
            seq.append(([], p))
    if not seq:
        return raw
    # 같은 시간끼리 이어 붙이기
    groups = []  # [[days...], time]
    for days, time in seq:
        same = None
        for g in groups:
            if g[1] == time and not (set(days) & set(g[0])):
                same = g
                break
        if same is None:
            groups.append([list(days), time])
        else:
            same[0].extend(days)
    out = []
    for days, time in groups:
        lead = _day_run(days) if days else ""
        out.append((lead + " " + time).strip())
    s = " · ".join(out)
    if len(s) > 40:
        s = " · ".join(out[:2]) + f" 외 {len(out) - 2}개"
        if len(s) > 46:
            s = out[0] if out else raw
    return s or raw


def cats_of(s):
    """매장이 실제로 같이 파는 장르 목록. cats 배열이 없으면 대표 분류(cat) 하나."""
    raw = s.get("cats") or []
    out = [c for c in raw if c in CAT]
    if not out:
        out = [s.get("cat") or "figure"]
    elif s.get("cat") and s["cat"] not in out:
        out.insert(0, s["cat"])
    return out


def count_cats(stores):
    cnt = {}
    for s in stores:
        for c in cats_of(s):
            cnt[c] = cnt.get(c, 0) + 1
    return cnt


def split_note(n):
    """'피규어·프라모델, 구글 평점 4.4' → ('피규어·프라모델', '4.4')."""
    t = str(n or "").strip()
    rating = ""
    m = re.search(r"평점\s*([\d.]+)", t)
    if m:
        rating = m.group(1).rstrip(".")
    kind = re.sub(r",?\s*(구글\s*)?평점\s*[\d.]+", "", t).strip(" ,")
    if norm(kind) == norm(""):
        kind = ""
    return kind, rating


def first_sentence(txt, maxlen=120):
    t = str(txt or "").strip()
    if not t:
        return ""
    m = re.match(r"^(.{8,}?[.!?])\s", t + " ")
    s = m.group(1) if m else t
    if len(s) > maxlen:
        s = s[:maxlen].rstrip()
        cut = s.rsplit(" ", 1)[0]
        s = (cut if len(cut) > 40 else s) + "…"
    return s


SKIP_SPEC = {"완구", "블록", "매트", "로봇", "작동완구", "자동차", "기차", "비행기", "팽이",
             "가방", "여행소품", "키링", "키홀더", "피규어", "봉제인형", "취미용품",
             "다이캐스트", "폴라로이드앨범", "남녀공용", "HG"}


def spec_pairs(desc, limit=8):
    """상품 설명 문자열을 '항목/값' 칩으로 나눕니다. 에누리 안내문은 버립니다."""
    t = str(desc or "").strip()
    if not t or t.startswith("가격비교 사이트"):
        return []
    out = []
    for tok in re.split(r"[/|]", t):
        tok = tok.strip()
        if not tok or len(tok) > 44:
            continue
        if ":" in tok:
            k, v = tok.split(":", 1)
            k, v = k.strip(), v.strip()
            if not k or not v:
                continue
            if k in ("색상",):
                continue
            if len(v) > 26:
                v = v[:26].rstrip() + "…"
            out.append((k, v))
        else:
            if tok in SKIP_SPEC:
                continue
            if len(tok) > 22:
                tok = tok[:22].rstrip() + "…"
            out.append(("", tok))
        if len(out) >= limit:
            break
    return out


def spec_line(pairs, n=3):
    return " · ".join((f"{k} {v}" if k else v) for k, v in pairs[:n])


# ── 가격 기록(추이·역대 최저가) ───────────────────────────────────────────
# 에누리는 과거 가격을 공개하지 않습니다. 그래서 키덜트드롭이 확인한 날짜별 최저가를
# data/seo_price_history.json 에 쌓고, 2일치 이상일 때만 '추이'를 그립니다.
# (하루치뿐인 상품에 '역대 최저가'라고 쓰지 않습니다 — 사실과 다르기 때문입니다.)
HIST_FILE = os.path.join(ROOT, "data/seo_price_history.json")
_HIST = None


def _hist_all():
    global _HIST
    if _HIST is None:
        try:
            _HIST = (json.load(open(HIST_FILE, encoding="utf-8")) or {}).get("skus") or {}
        except Exception:  # noqa: BLE001
            _HIST = {}
    return _HIST


def hist_for(sku):
    rows = list(_hist_all().get(str(sku or "")) or [])
    return sorted(rows, key=lambda r: r.get("d") or "")


def price_band_html(d):
    """판매처 가격 분포 + (2일치 이상일 때) 가격 추이."""
    ms = sorted(d["malls"], key=lambda m: delivery_fee(m) + m["price"])
    tots = [delivery_fee(m) + m["price"] for m in ms]
    low, high = min(tots), max(tots)
    med = sorted(tots)[len(tots) // 2]
    spread = high - low
    bars = []
    for i, (m, t) in enumerate(zip(ms, tots)):
        if spread <= 0:
            w = 100
        else:
            w = 12 + int(round((t - low) / spread * 88))
        cls = " best" if i == 0 else ""
        bars.append(
            f'<div class="bandrow{cls}"><span class="bn">{e(m["name"])}</span>'
            f'<span class="bt"><i style="width:{w}%"></i></span>'
            f'<span class="bv">{won(t)}</span></div>')
    hist = hist_for(d["product"].get("sku"))
    trend = ""
    if len(hist) >= 2:
        pts = [r["low"] for r in hist][-14:]
        lo, hi = min(pts), max(pts)
        span = max(hi - lo, 1)
        W, H = 300, 64
        step = W / max(len(pts) - 1, 1)
        coords = " ".join(f"{round(i * step, 1)},{round(H - 6 - (v - lo) / span * (H - 16), 1)}"
                          for i, v in enumerate(pts))
        dates = [r["d"] for r in hist][-14:]
        best = min(hist, key=lambda r: r["low"])
        trend = (f'<div class="sh" style="margin-top:14px"><h3 style="margin:0">가격 추이</h3>'
                 f'<span class="aside">{dates[0][5:]}~{dates[-1][5:]}</span></div>'
                 f'<svg class="spark" viewBox="0 0 {W} {H}" width="100%" height="{H}" role="img" '
                 f'aria-label="최근 {len(pts)}회 확인 최저가 추이">'
                 f'<polyline fill="none" stroke="#f04452" stroke-width="2" points="{coords}"/></svg>'
                 f'<p class="cap">키덜트드롭이 확인한 날짜별 최저가 {len(hist)}회 기록. '
                 f'가장 낮았던 값은 {won(best["low"])}({best["d"]})입니다.</p>')
    else:
        first = hist[0]["d"] if hist else TODAY.isoformat()
        trend = (f'<p class="cap">가격 기록을 {first}부터 모으고 있습니다. '
                 f'며칠치가 쌓이면 추이 그래프도 함께 볼 수 있습니다. '
                 f'지금 확인된 최저가는 {won(low)}입니다.</p>')
    return (f'<div class="sec"><div class="sh"><h2>가격대</h2><span class="aside">배송비 포함</span></div>'
            f'<div class="stats"><div class="s"><div class="k">최저</div><div class="v">{won(low)}</div></div>'
            f'<div class="s"><div class="k">중앙값</div><div class="v">{won(med)}</div></div>'
            f'<div class="s"><div class="k">최고</div><div class="v">{won(high)}</div></div></div>'
            f'<div class="band">{"".join(bars)}</div>{trend}</div>')


def delivery_fee(m):
    d = str(m.get("delivery") or "")
    if "무료" in d:
        return 0
    mm = re.search(r"([\d,]+)\s*원", d)
    return int(mm.group(1).replace(",", "")) if mm else 0


# ────────────────────── 상품 이미지 확인(생사 확인 + 캐시) ──────────────────────
# 에누리 썸네일은 상품이 내려가면 404가 됩니다. 생성할 때 한 번 확인해 두고,
# 죽은 URL은 페이지에 아예 넣지 않아 '깨진 이미지 0'을 유지합니다.
THUMB_CACHE_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "thumb-cache.json")
_THUMB_CACHE = None


def _thumb_cache():
    global _THUMB_CACHE
    if _THUMB_CACHE is None:
        try:
            _THUMB_CACHE = json.load(open(THUMB_CACHE_FILE, encoding="utf-8"))
        except Exception:  # noqa: BLE001
            _THUMB_CACHE = {}
    return _THUMB_CACHE


def thumb_ok(url):
    if not url:
        return False
    return bool(_thumb_cache().get(url, True))  # 모르면 일단 사용


def thumb_html(url, alt="", size=52):
    """사진이 확인되면 <img>, 아니면 같은 크기의 빈 타일 — 사진이 빠져도 줄이 안 틀어집니다."""
    if thumb_ok(url):
        return f'<img src="{e(url)}" alt="{e(alt)}" loading="lazy" width="{size}" height="{size}">'
    return '<span class="ph" aria-hidden="true"></span>'


def prefetch_thumbs(urls):
    cache = _thumb_cache()
    todo = sorted({u for u in urls if u and u not in cache})
    if not todo:
        return
    res = {}
    for u in todo:
        try:
            req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0", "Referer": SITE + "/"})
            with urllib.request.urlopen(req, timeout=8) as r:
                ok = r.status == 200 and str(r.headers.get("Content-Type") or "").startswith("image")
                r.read(64)
        except Exception:  # noqa: BLE001
            ok = False
        res[u] = ok
    oks = sum(1 for v in res.values() if v)
    if len(todo) >= 5 and oks == 0:
        print(f"! 이미지 확인 {len(todo)}건 모두 실패(네트워크 추정) → 캐시에 저장하지 않습니다")
        return
    cache.update(res)
    json.dump(cache, open(THUMB_CACHE_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"이미지 확인 {len(todo)}건 중 {oks}건 정상")


from seo_style import CSS  # 본섭 index.html 화이트 커머스 토큰·타이포 그대로



def map_link(area="", zone="", store=""):
    """앱(index.html) 지도 탭 딥링크 — 해당 동네·구역만 골라 지도를 맞춥니다.

    ?beta=map 은 기존 지도 직행 파라미터(호환 유지), tab=map·area·zone 은 2026-12-08 추가.
    """
    q = {"beta": "map", "tab": "map"}
    if area:
        q["area"] = area
    if zone:
        q["zone"] = zone
    if store:
        q["store"] = store
    return "/?" + urllib.parse.urlencode(q)


def zone_short(zone):
    return str(zone or "").split("·")[0].strip() or str(zone or "")


SCROLL_FIX = """<script>
/* 모바일 브라우저(사파리 주소창 접힘, 스크롤 복원)가 페이지를 살짝 스크롤한 채 열면
   첫 줄인 브레드크럼이 상단 고정 헤더에 반쯤 걸립니다. 처음 1초만 맨 위로 맞춥니다. */
(function () {
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
  if (location.hash) return;
  var t0 = Date.now(), userMoved = false;
  ["touchstart", "pointerdown", "wheel", "keydown"].forEach(function (n) {
    window.addEventListener(n, function () { userMoved = true; }, { passive: true, once: true });
  });
  function snap() {
    if (userMoved || Date.now() - t0 > 1200) return;
    if (window.scrollY > 0 && window.scrollY < 160) window.scrollTo(0, 0);
  }
  snap();
  window.addEventListener("load", snap);
  var iv = setInterval(function () { if (userMoved || Date.now() - t0 > 1200) { clearInterval(iv); return; } snap(); }, 150);
})();
</script>"""

# Google AdSense 계측 스크립트 — index.html 과 같은 계정. 승인 전에는 광고 유닛을 띄우지 않고
# <head> 계측만 실어 둡니다(승인되면 바로 동작).
ADSENSE_CLIENT = "ca-pub-6596478826945070"
ADSENSE_HEAD = (
    f'<meta name="google-adsense-account" content="{ADSENSE_CLIENT}">\n'
    f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={ADSENSE_CLIENT}" crossorigin="anonymous"></script>\n'
)

# 2026-12-27: 정적 페이지 링크가 모두 /go?u=… 를 거치게 바뀌어(seo_aff.wrap) lpweb.kr 직접 링크가
# 없습니다. 모바일에서 게이트가 403 인 하프클럽(halfclub1) 예외는 functions/go.js 가 그대로 처리하므로
# 이 스크립트(MOBILE_LP_FIX)는 뺐습니다. (상수 이름은 page_shell 호환을 위해 남겨 둡니다)
MOBILE_LP_FIX = ""


def page_shell(title, desc, canonical, body, og_img=OG_DEFAULT, jsonld=None, og_type="website", tab="", cta_href="/", cta_label="실시간 최저가", extra_css="", robots="index,follow,max-image-preview:large"):
    ld = ""
    if jsonld:
        blocks = jsonld if isinstance(jsonld, list) else [jsonld]
        for b in blocks:
            ld += '<script type="application/ld+json">' + json.dumps(b, ensure_ascii=False, separators=(",", ":")) + "</script>\n"
    # og:image 는 절대 URL 하나로. 기본 배너처럼 크기를 아는 이미지에만 width/height 를 붙입니다.
    og_image_url = abs_url(og_img)
    og_image_wh = ('<meta property="og:image:width" content="1200">\n'
                   '<meta property="og:image:height" content="630">\n'
                   if og_image_url.endswith("/img/og-default.png") else "")
    extra_style = f'<style>{extra_css}</style>\n' if extra_css else ""
    def _on(name):
        return ' class="on"' if tab == name else ""
    nav_spot, nav_deal = _on("spot"), _on("deal")
    nav_used, nav_cal, nav_theme = _on("used"), _on("cal"), _on("theme")
    nav_zone = _on("zone")
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{e(canonical)}">
<meta name="robots" content="{e(robots)}">
<meta property="og:type" content="{e(og_type)}">
<meta property="og:site_name" content="키덜트드롭">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{e(canonical)}">
<meta property="og:image" content="{e(og_image_url)}">
{og_image_wh}<meta property="og:image:alt" content="{e(title)}">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{e(og_image_url)}">
<meta name="theme-color" content="#ffffff">
<link rel="shortcut icon" href="/favicon.ico?v=20261210-2">
<link rel="icon" href="/favicon.ico?v=20261210-2" sizes="any">
<link rel="icon" href="/favicon-32x32.png?v=20261210-2" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=20261210-2">
<link rel="icon" href="/assets/favicon-64.png?v=20261210-2" type="image/png" sizes="64x64">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>{CSS}</style>
{extra_style}
{ld}{ADSENSE_HEAD}</head>
<body>
<header class="topbar"><div class="in">
<a class="brand" href="/">KIDULT DROP<span>.</span></a>
<nav class="nav"><a href="/zone/"{nav_zone}>키덜트존</a><a href="/spot/"{nav_spot}>동네별 성지</a><a href="/deal/"{nav_deal}>최저가</a><a href="/used/"{nav_used}>중고 시세</a><a href="/cal/"{nav_cal}>발매 캘린더</a><a href="/theme/"{nav_theme}>꿀팁</a></nav>
<a class="cta" href="{e(cta_href)}">{e(cta_label)}</a>
</div></header>
<div class="tabrow"><a href="/zone/"{nav_zone}>키덜트존</a><a href="/spot/"{nav_spot}>동네별 성지</a><a href="/deal/"{nav_deal}>최저가</a><a href="/used/"{nav_used}>중고 시세</a><a href="/cal/"{nav_cal}>발매 캘린더</a><a href="/theme/"{nav_theme}>꿀팁</a><a href="/">최저가 검색</a></div>
<main class="wrap">
{body}
<div class="foot">
<h4>키덜트존 · 키덜트 전용 소셜미디어</h4>
<div class="links">{footer_zone()}</div>
<h4>동네별 오프라인 성지</h4>
<div class="links">{footer_zones()}</div>
<h4>인기제품 최저가</h4>
<div class="links">{footer_deals()}</div>
<h4>중고 3사 시세 · 발매 캘린더</h4>
<div class="links">{footer_used()}{footer_cal()}</div>
<h4>실전 꿀팁</h4>
<div class="links">{footer_themes()}</div>
<div class="legal">키덜트드롭은 통신판매 중개자가 아닌 가격 비교 서비스입니다. 표시 가격은 확인 시점 판매처 공개 가격에 배송비를 더한 값이며, 쿠폰·카드 할인에 따라 실제 결제 금액과 다를 수 있습니다. 링크 일부는 제휴 마케팅 링크로, 이를 통해 구매하면 일정 수수료를 받을 수 있습니다. 매장 정보는 카카오·구글 지도 검색 결과와 공개 정보를 정리한 것으로 영업시간·휴무는 바뀔 수 있으니 방문 전 확인하세요.</div>
</div>
</main>
{SCROLL_FIX}
{MOBILE_LP_FIX}
</body>
</html>
"""


FOOTER_STATE = {"zones": [], "deals": [], "used": [], "cal": [], "themes": [], "zone": []}
RAW_COUNT = 0      # 지도 원본 매장 수 (중복 포함, 1,027)
STORE_COUNT = 0    # 중복 6건을 합친 실제 매장 수 = /spot/all/ 페이지 수 (1,023)


def _dotlinks(items):
    out = []
    for i, (label, href) in enumerate(items):
        if i:
            out.append('<i class="dot">·</i>')
        out.append(f'<a href="{e(href)}">{e(label)}</a>')
    return "".join(out)


def footer_zone():
    return _dotlinks([(z["label"], z["href"]) for z in FOOTER_STATE["zone"]])


def footer_zones():
    return _dotlinks([(z["title"], f"/spot/{z['slug']}/") for z in FOOTER_STATE["zones"]])


def footer_deals():
    return _dotlinks([(d["label"], f"/deal/{d['slug']}/") for d in FOOTER_STATE["deals"]])


def footer_used():
    return _dotlinks([(u["label"], f"/used/{u['slug']}/") for u in FOOTER_STATE["used"]])


def footer_cal():
    return _dotlinks([(c["label"], c["href"]) for c in FOOTER_STATE["cal"]])


def footer_themes():
    return _dotlinks([(t["label"], f"/theme/{t['slug']}/") for t in FOOTER_STATE["themes"]])


def crumb(items):
    out = ['<div class="crumb">']
    for i, (label, href) in enumerate(items):
        if href:
            out.append(f'<a href="{e(href)}">{e(label)}</a>')
        else:
            out.append(f"<span>{e(label)}</span>")
        if i < len(items) - 1:
            out.append('<span class="sep">›</span>')
    out.append("</div>")
    return "".join(out)


DAY_EN = {"월": "Monday", "화": "Tuesday", "수": "Wednesday", "목": "Thursday",
          "금": "Friday", "토": "Saturday", "일": "Sunday"}


def hours_spec(hours):
    """'매일 10:00~21:00' · '월 10:00~20:30 · 화 …' 같은 영업시간 글자를 schema.org
    openingHoursSpecification 목록으로 바꿉니다. '월 휴무'·'확인 필요'처럼 시간이 없는
    항목은 건너뜁니다(없는 시간을 지어내지 않습니다)."""
    raw = str(hours or "").strip()
    if not raw:
        return []
    out = []
    for part in [x.strip() for x in raw.split("·") if x.strip()]:
        m = re.match(r"^(매일|[월화수목금토일][월화수목금토일,\s]*)\s*(\d{1,2}:\d{2})\s*[~\-–]\s*(\d{1,2}:\d{2})", part)
        if not m:
            continue
        days, opens, closes = m.group(1), m.group(2).zfill(5), m.group(3).zfill(5)
        day_list = list(DAY_EN) if days == "매일" else [d for d in days if d in DAY_EN]
        for d in day_list:
            ent = {"@type": "OpeningHoursSpecification", "dayOfWeek": "https://schema.org/" + DAY_EN[d],
                   "opens": opens, "closes": closes}
            if ent not in out:
                out.append(ent)
    return out


def breadcrumb_ld(items):
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": label,
             **({"item": SITE + href} if href else {})}
            for i, (label, href) in enumerate(items)
        ],
    }


# ────────────────────────── 동네별 성지 페이지 ──────────────────────────
def build_spot_pages(stores):
    zones = []
    by_zone = {}
    for s in stores:
        by_zone.setdefault(s["zone"], []).append(s)

    def add(zone, slug, content):
        uniq = list(by_zone.get(zone, []))
        uniq.sort(key=lambda s: (CAT_ORDER.index(s["cat"]) if s["cat"] in CAT_ORDER else 9, s["name"]))
        zones.append({"slug": slug, "zone": zone, "title": content["title"], "content": content,
                      "stores": uniq, "cnt": count_cats(uniq), "region": uniq[0]["region"] if uniq else ""})

    # 1) 손으로 쓴 30곳(문장 품질 기준본)
    for z in ZC.ZONES:
        add(z["zone"], ZC.SLUGS[z["zone"]], z)

    # 2) 나머지 전국 주요 상권·구/군 — 매장 5곳 이상만(얇은 페이지 방지), 실데이터로 원고 생성
    taken = {z["zone"] for z in ZC.ZONES}
    extras = []
    for zone, ss in by_zone.items():
        if zone in taken or zone not in ZA.EXTRA_SLUGS:
            continue
        if len(ss) < 5:
            continue
        extras.append((len(ss), zone))
    extras.sort(key=lambda x: (-x[0], ZA.TITLES.get(x[1], x[1])))
    for n, zone in extras:
        ss = by_zone[zone]
        content = ZA.build(zone, ss, ss[0].get("region", ""), ss[0].get("region", ""))
        add(zone, ZA.EXTRA_SLUGS[zone], content)

    FOOTER_STATE["zones"] = sorted(zones, key=lambda z: -len(z["stores"]))[:26]
    return zones


def h1_with_count(h1, total):
    if h1.endswith("지도"):
        return h1[:-2].rstrip() + f" {total}곳 지도"
    return h1


def shop_card(s):
    kind, rating = split_note(s.get("note"))
    tel = str(s.get("tel") or "").strip()
    meta = []
    if kind and norm(kind) != norm(s["name"]):
        meta.append(f'<span class="kind">{e(kind)}</span>')
    meta.append(e(fmt_hours(s.get("hours"))))
    rate = f'<span class="rate">★ {e(rating)}</span>' if rating else ""
    cats = cats_of(s)
    first = cats[0] if cats else "gacha"
    # 매장 카드에서 바로 같은 장르 '온라인 최저가'로 나가는 출구 (2026-12-16).
    # 이 매장이 직접 파는 상품이 아니라, 같은 장르 상품의 온라인 몰 가격 비교임을 이름으로 밝힙니다.
    # 윗단은 풀폭 '○○ 온라인 최저가 →', 아랫단은 지도·전화·매장정보 2열 그리드라
    # 버튼이 3개든 4개든 좌우 끝선과 높이가 카드마다 같은 자리에 떨어집니다.
    low = (f'<a class="low" href="{e(ONLINE_LOW_HREF.get(first, "/?cat=gacha&sort=low"))}" '
           f'title="{(CAT.get(first, "같은 장르"))} 상품을 온라인 몰 가격으로 비교 — 매장 재고 아님">'
           f'<span class="t">{(CAT.get(first, "같은 장르"))} 온라인 최저가</span>'
           f'<span class="ar" aria-hidden="true">→</span></a>')
    acts = [f'<a href="{e(kakao_url(s))}" target="_blank" rel="nofollow noopener">카카오맵</a>',
            f'<a href="{e(naver_url(s))}" target="_blank" rel="nofollow noopener">네이버지도</a>']
    if tel:
        acts.append(f'<a href="tel:{e(re.sub(r"[^0-9+]", "", tel))}">전화 {e(tel)}</a>')
    acts.append(f'<a href="/spot/{e(s["id"])}/">매장 정보</a>')
    return f"""<li class="shop" data-cat="{e(' '.join(cats_of(s)))}">
<div class="shop-h"><a class="shop-name" href="/?beta=map&amp;store={e(s['id'])}">{e(s['name'])}{''.join(f'<span class="badge {e(c)}">{CAT.get(c, '기타')}</span>' for c in cats_of(s))}</a>{rate}</div>
<div class="shop-meta">{' · '.join(meta)}</div>
<div class="shop-addr">{e(s.get('addr') or s.get('place') or '주소 확인 필요')}</div>
<div class="shop-act">{low}<div class="shop-act-g">{''.join(acts)}</div></div>
</li>"""


def spot_page(z, all_zones):
    c = z["content"]
    total = len(z["stores"])
    counts = z["cnt"]
    gacha = counts.get("gacha", 0)
    kuji = counts.get("kuji", 0)
    fmt = {"total": total, "gacha": gacha, "lego": counts.get("lego", 0),
           "kuji": kuji,
           "figure": counts.get("figure", 0), "card": counts.get("card", 0)}
    url = f"/spot/{z['slug']}/"
    title = f"{c['title']} 가챠·피규어 매장 {total}곳 지도·주소·영업시간 | 키덜트드롭"
    desc = (f"{c['title']}에서 가챠·피규어·쿠지·레고·카드를 파는 오프라인 매장 {total}곳을 주소·영업시간·지도 링크로 정리했습니다. "
            f"가챠 {gacha}곳" + (f", 쿠지 {kuji}곳" if kuji else "") +
            f", 피규어 {fmt['figure']}곳. 방문 전 확인할 점과 도는 순서도 함께 적었습니다.")

    # 핵심 숫자: 매장 + 가장 많은 카테고리 2개
    top_cats = sorted([(k, v) for k, v in counts.items() if v], key=lambda x: -x[1])[:2]
    stats = [("매장", total)]
    for k, v in top_cats:
        stats.append((CAT.get(k, k), v))
    stats_html = "".join(
        f'<div class="s"><div class="k">{e(k)}</div><div class="v">{v}<small>곳</small></div></div>'
        for k, v in stats
    )

    rest_cats = [k for k in CAT_ORDER if counts.get(k) and k not in [x[0] for x in top_cats]]
    chips = "".join(f'<span class="chip">{CAT[k]} <b>{counts[k]}</b></span>' for k in rest_cats)
    chips_html = f'<div class="chips">{chips}</div>' if chips else ""

    name_count = {}
    for s in z["stores"]:
        name_count[s["name"]] = name_count.get(s["name"], 0) + 1

    cards = []
    for s in z["stores"]:
        if name_count.get(s["name"], 0) < 2:
            cards.append(shop_card(s))
            continue
        street = ""
        for tok in str(s.get("addr") or "").split():
            if re.search(r"(로|길|대로)(\d+)?$", tok):
                street = tok
        s2 = dict(s)
        if street:
            s2["name"] = f'{s["name"]} ({street})'
        cards.append(shop_card(s2))

    faq_items = list(c["faq"])
    faq_items.append(("매장 영업시간이 지도와 다를 수 있나요?",
                      f"네. 이 페이지의 영업시간은 카카오·구글 지도에 등록된 정보를 정리한 것입니다. 임시휴무·단축영업이 있을 수 있으니 방문 전 매장에 확인하는 편이 안전합니다."))
    faq_html = "".join(f'<details><summary>{e(q.format(**fmt))}</summary><p class="a">{e(a.format(**fmt))}</p></details>'
                       for q, a in faq_items)

    near = NEAR.get(z["region"], [])
    same = [x for x in all_zones if x["region"] == z["region"] and x["slug"] != z["slug"]]
    nearby = [x for r in near for x in all_zones if x["region"] == r]
    rest = [x for x in all_zones if x["region"] != z["region"] and x["region"] not in near]
    rest.sort(key=lambda x: -len(x["stores"]))
    related = (same + nearby + rest)[:6]
    rel_html = "".join(f'<a href="/spot/{e(x["slug"])}/">{e(x["title"])}<span>매장 {len(x["stores"])}곳 · 가챠 {x["cnt"].get("gacha", 0)}곳</span></a>'
                       for x in related)

    deal_groups = sorted([k for k in ["gacha", "figure", "lego", "card", "kuji"] if counts.get(k)],
                         key=lambda k: -counts[k])
    related_deals = pick_deals_for_cats(deal_groups, 6)
    deal_html = "".join(f'<a href="/deal/{e(d["slug"])}/">{e(d["label"])}<span>{e(d["group"])} · {won(d["low"])}부터</span></a>'
                        for d in related_deals)

    ld_itemlist = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": f"{c['title']} 가챠·피규어 오프라인 매장",
        "numberOfItems": total,
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1,
             "item": {"@type": "Store", "name": s["name"],
                      **({"address": {"@type": "PostalAddress", "streetAddress": s.get("addr") or "",
                                      "addressCountry": "KR"}} if s.get("addr") else {}),
                      **({"telephone": s["tel"]} if s.get("tel") else {}),
                      **({"geo": {"@type": "GeoCoordinates", "latitude": s["lat"], "longitude": s["lng"]}}
                         if s.get("lat") and s.get("lng") else {})}}
            for i, s in enumerate(z["stores"][:60])
        ],
    }
    ld_faq = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [{"@type": "Question", "name": q.format(**fmt),
                        "acceptedAnswer": {"@type": "Answer", "text": a.format(**fmt)}} for q, a in faq_items],
    }
    ld_crumb = breadcrumb_ld([("홈", "/"), ("동네별 성지", "/spot/"), (c["title"], url)])

    # 상단 1줄 요약 + 본문에서 이어지는 나머지 문장
    lead1 = first_sentence(c["lead"])
    rest_lead = c["lead"][len(lead1.rstrip("…")):].strip() if lead1.endswith("…") else c["lead"][len(lead1):].strip()
    if len(rest_lead) < 12:
        rest_lead = ""
    prose = "".join(f"<p>{e(p)}</p>" for p in ([rest_lead] if rest_lead else []) + list(c["body"]))

    short = zone_short(z["zone"])
    zone_map_href = map_link(area=z.get("region", ""), zone=z["zone"])
    zone_map_btn = (f'<a class="btn map" href="{e(zone_map_href)}" title="키덜트드롭 {e(z["zone"])} 지도로 바로 열기">'
                    f'<span>키덜트드롭 {e(short)} 지도로 보기</span><span class="ar" aria-hidden="true">→</span></a>')

    body = f"""{crumb([("홈", "/"), ("동네별 성지", "/spot/"), (c["title"], None)])}
<h1>{e(h1_with_count(c['h1'], total))}</h1>
<p class="lead">{e(lead1)}</p>
<div class="stats">{stats_html}</div>
{chips_html}
{zone_map_btn}
<div class="sec">
<div class="sh"><h2>매장 <i>{total}</i>곳</h2><span class="aside">{STORE_DATA_NOTE}</span></div>
<ul class="shops">{''.join(cards)}</ul>
<p class="cap">영업시간·휴무는 매장 사정에 따라 바뀝니다. 방문 전 전화로 확인하세요. 매장명을 누르면 키덜트드롭 지도에서 위치를 바로 볼 수 있습니다. '○○ 온라인 최저가'는 이 매장의 재고가 아니라, 같은 장르 상품을 온라인 몰 가격으로 비교한 곳입니다.</p>
</div>
<div class="ctacard"><div><div class="t">{e(z['zone'])} 매장 {total}곳을 지도에서</div><div class="d">키덜트드롭 지도에서 이 동네만 골라 거리순으로 봅니다.</div></div><a class="b" href="{e(zone_map_href)}">지도로 보기</a></div>

<div class="sec">
<div class="sh"><h2>{e(c['title'])} 이 구역</h2></div>
<div class="prose">{prose}</div>
</div>

<div class="sec">
<div class="sh"><h2>도는 순서</h2><span class="aside">{len(c['course'])}개 코스</span></div>
<ol class="steps">{''.join(f'<li>{e(x)}</li>' for x in c['course'])}</ol>
</div>

<div class="sec">
<div class="sh"><h2>가기 전에 확인할 것</h2></div>
<ul class="tips">{''.join(f'<li>{e(x)}</li>' for x in c['tips'])}</ul>
</div>

<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
<div class="faq">{faq_html}</div>
</div>

<div class="sec">
<div class="sh"><h2>가까운 다른 동네</h2><span class="aside"><a href="/spot/">전체 보기</a></span></div>
<div class="grid">{rel_html}</div>
</div>

<div class="sec">
<div class="sh"><h2>{e(c['title'])}에서 많이 찾는 제품</h2><span class="aside"><a href="/deal/">전체 보기</a></span></div>
<div class="grid">{deal_html}</div>
</div>
"""
    return page_shell(title, desc, SITE + url, body, jsonld=[ld_crumb, ld_itemlist, ld_faq], tab="spot",
                      cta_href=zone_map_href, cta_label=f"{short} 지도")


# ─────────────── 구조화 데이터용 상품 식별 정보(브랜드·부품번호·설명) ───────────────
# 구글은 Product 에 image·description 과 함께 전역 식별자(brand/gtin/mpn)를 권장합니다.
# 아래 값은 모두 페이지에 이미 보이는 사실에서만 뽑습니다.
BRAND_JUNK = {"전체 몰", "전체몰", "실시간", "실시간 시세", "기타", "종합몰", "오픈마켓", "전체"}
_BRAND_VOCAB = None
CATALOG_FILE = os.path.join(ROOT, "data/seo_catalog.json")
_CATALOG_BRAND = None
NOT_BRAND_EN = {"USB", "LED", "RGB", "PRO", "NEW", "SET", "MINI", "PLUS", "MAX", "HDMI", "SSD",
                "HDD", "NVME", "IPS", "UHD", "QHD", "FHD", "PC", "TV", "DIY", "AIO", "OTG",
                "SALE", "HOT", "TYPE", "THE", "BEST", "FOR", "AND"}


def catalog_brand(sku):
    """data/seo_catalog.json(에누리 카테고리 수집본)의 SKU별 브랜드."""
    global _CATALOG_BRAND
    if _CATALOG_BRAND is None:
        _CATALOG_BRAND = {}
        try:
            data = json.load(open(CATALOG_FILE, encoding="utf-8"))
            for c in (data.get("categories") or {}).values():
                for it in c.get("items") or []:
                    b = str(it.get("brand") or "").strip()
                    if b and it.get("sku"):
                        _CATALOG_BRAND[str(it["sku"])] = b
        except Exception:  # noqa: BLE001
            _CATALOG_BRAND = {}
    return _CATALOG_BRAND.get(str(sku or ""), "")


def _brand_from_catlabel(p):
    """카탈로그 분류 '레고 · 61개 판매처' 의 앞머리를 브랜드/시리즈 이름으로 씁니다."""
    first = str((p or {}).get("catLabel") or "").split(" · ")[0].strip()
    if not first or first in BRAND_JUNK or first.endswith("몰") or len(first) > 20:
        return ""
    if re.search(r"\d{3,}", first):
        return ""
    return first


def set_brand_vocab(deals):
    """데이터 전체의 catLabel 앞머리에서 브랜드 사전을 만듭니다.
    catLabel 이 '전체 몰'처럼 비어 있는 상품도 상품명 앞머리로 브랜드를 찾을 수 있게 합니다."""
    global _BRAND_VOCAB
    _BRAND_VOCAB = {b for b in (_brand_from_catlabel(d.get("product") or {}) for d in deals) if b}
    return _BRAND_VOCAB


def product_brand(d):
    p = d.get("product") or {}
    b = _brand_from_catlabel(p) or catalog_brand(p.get("sku"))
    if b:
        return b
    title = str(p.get("title") or d.get("label") or "").strip()
    # ① 데이터에서 본 적 있는 브랜드로 시작하면 그것 (예: '레고 스티치 (43249)' → 레고)
    for name in sorted(_BRAND_VOCAB or (), key=len, reverse=True):
        if title.startswith(name):
            return name
    # ② 영문 브랜드로 시작하는 상품명(Nintendo·CORSAIR·8bitdo 등)은 앞머리를 브랜드로 봅니다.
    #    규격·기능어(USB·LED·RGB 등)는 브랜드가 아니므로 제외합니다.
    first = (title.split() or [""])[0]
    if re.fullmatch(r"[A-Za-z][A-Za-z0-9&\+\-\.]{1,19}", first or "") and first.upper() not in NOT_BRAND_EN:
        return first
    return ""


def product_mpn(p):
    """상품명 괄호 안의 모델·세트 번호(예: '레고 스티치 (43249)' → 43249)를 제조사 부품번호로 씁니다."""
    m = re.search(r"\(([A-Za-z0-9][A-Za-z0-9\-\.]{2,19})\)", str((p or {}).get("title") or ""))
    return m.group(1) if m else ""


def product_desc(d, n, low_total, high_total):
    """상품 설명 — 규격(있으면) + 판매처 수 + 배송비 포함 최저/최고가 + 확인 날짜.
    에누리 안내문('가격비교 사이트 에누리에서…')은 상품 설명이 아니므로 쓰지 않습니다."""
    raw = str((d.get("product") or {}).get("description") or "").strip()
    if raw.startswith("가격비교 사이트") or len(raw) < 4:
        raw = ""
    bits = []
    if raw:
        bits.append(spec_line(spec_pairs(raw), 4))
    bits.append(f"{d['label']} 판매처 {n}곳 가격 비교")
    bits.append(f"배송비 포함 최저 {won(low_total)} · 최고 {won(high_total)}")
    return (". ".join(b for b in bits if b) + f". {_price_when(d)} 확인.")[:480]


def pick_deals_for_cats(cats, n):
    deals = FOOTER_STATE["deals"]
    group_map = {"gacha": ["가챠", "캐릭터", "아트토이"], "figure": ["피규어", "건프라", "프라모델", "아트토이"],
                 "lego": ["레고"], "card": ["카드"]}
    want = []
    for c in cats:
        want += group_map.get(c, [])
    out = [d for d in deals if d["group"] in want]
    out += [d for d in deals if d not in out]
    return out[:n]


# ────────────────────────── 인기제품 최저가 페이지 ──────────────────────────
def load_deals():
    data = json.load(open(os.path.join(OUT, "seo-deals.json"), encoding="utf-8"))
    deals = []
    for slug, v in data["deals"].items():
        if not v.get("ok"):
            continue
        malls = v["malls"]
        if len(malls) < 2:
            continue
        p = v["product"]
        deals.append({
            "slug": slug, "label": v["label"], "group": v["group"], "note": v.get("note") or "",
            "q": v["q"], "linkq": v.get("linkq") or v["q"], "product": p, "malls": malls,
            "low": min(m["price"] for m in malls),
            "high": max(m["price"] for m in malls),
            "fetched_at": v.get("fetched_at") or data["fetched_at"],
        })
    order = {g: i for i, g in enumerate(["레고", "건프라", "프라모델", "피규어", "가챠", "카드", "PC 기어", "캐릭터", "아트토이"])}
    deals.sort(key=lambda d: (order.get(d["group"], 9), d["label"]))
    return deals



def short_label(d):
    """허브 카드용 이름 — 그룹 제목이 바로 위에 있으니 '레고 ' 같은 접두어를 덜어 냅니다."""
    lab = str(d.get("label") or "")
    g = str(d.get("group") or "")
    if g and lab.startswith(g + " "):
        return lab[len(g) + 1:]
    return lab

def _price_when(d):
    """가격 스냅샷을 실제로 확인한 날짜·시각. 페이지를 다시 만들었다고 '오늘 확인'으로 적으면 사실과 달라집니다."""
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})", str((d or {}).get("fetched_at") or ""))
    if not m:
        return NOW_LABEL
    return f"{m.group(1)}년 {m.group(2)}월 {m.group(3)}일 {m.group(4)}:{m.group(5)}"


def _price_date(d):
    """'2026년 12월 08일' — 가격 스냅샷 날짜만."""
    return " ".join(_price_when(d).split(" ")[:3])


def buy_tips(d):
    """상품군별로 실제로 갈리는 구매 기준. 같은 문장을 500장에 복사하지 않기 위해 나눕니다."""
    g = d.get("group") or ""
    tips = {
        "레고": [("세트번호", "상품명 끝의 다섯 자리 번호가 같아야 같은 세트입니다. 번호가 다르면 구성과 가격이 달라집니다."),
                 ("정품과 호환품", "호환 브랜드는 조각 맞음새와 색이 다릅니다. 상품명에 브랜드가 적혀 있는지 보세요."),
                 ("박스 상태", "수집용이면 박스 훼손·개봉 여부가 가격을 가릅니다. 상세 설명의 상품 상태를 확인하세요.")],
        "건프라": [("등급과 스케일", "HG 1/144, RG 1/144, MG 1/100, PG 1/60처럼 등급마다 크기와 난이도가 다릅니다."),
                   ("런너·데칼", "런너 누락이나 데칼 시트 포함 여부를 확인하세요. 낱개 부품 판매와 세트를 헷갈리기 쉽습니다."),
                   ("무도색 여부", "도색·조립 완성품과 미조립 키트가 같이 검색됩니다. 상품명의 '완성'·'도색' 표기를 보세요.")],
        "피규어": [("스케일과 크기", "1/7·1/6 같은 스케일 표기와 실제 높이(cm)를 함께 보세요. 사진만으로는 크기를 가늠하기 어렵습니다."),
                   ("정품 구분", "경품(프라이즈)·정품·해외판은 마감과 가격이 다릅니다. 브랜드명이 상품명에 있는지 확인하세요."),
                   ("개봉 여부", "미개봉·개봉·전시품은 가격 차이가 큽니다. 상세 설명의 상품 상태를 보세요.")],
        "가챠": [("랜덤 구성", "한 개만 오는 랜덤 상품과 전 종 세트는 가격이 크게 다릅니다. 수량 표기를 확인하세요."),
                 ("등급 표기", "쿠지·가챠는 A상·라스트원 같은 등급이 있습니다. 원하는 등급이 정해져 있으면 낱개로 사는 편이 낫습니다.")],
        "카드": [("팩 수량", "30팩·1박스처럼 묶음 수량이 제목에 적혀 있습니다. 낱장 1장과 가격을 비교하지 마세요."),
                 ("언어판", "한글판·일본판·영어판은 카드 풀과 시세가 다릅니다. 수집 목적이면 언어판을 먼저 확인하세요."),
                 ("밀봉 여부", "개봉·재포장 상품은 팩 구성이 바뀔 수 있습니다. 박스 밀봉 여부를 확인하세요.")],
        "캐릭터": [("정품 라이선스", "정식 라이선스 상품과 비라이선스 유사품은 재질·마감이 다릅니다. 브랜드 표기를 보세요."),
                   ("크기와 소재", "cm 표기와 소재(봉제·PVC)를 확인하세요. 같은 캐릭터라도 크기에 따라 가격이 갈립니다.")],
        "게임": [("기종", "스위치·PS5·PC 중 어느 기종 타이틀인지 확인하세요. 같은 이름이라도 기종이 다릅니다."),
                 ("언어 지원", "한글 지원 여부와 지역코드(북미·일판)를 확인하세요. 다운로드 코드 상품은 계정 지역을 탑니다.")],
        "PC 기어": [("스위치와 배열", "키보드는 적축·갈축·저소음축, 배열(87키·104키), 한글 각인 여부를 확인하세요."),
                    ("보증", "정식 수입품과 병행수입품은 AS 기간이 다릅니다. 판매처의 보증 문구를 보세요.")],
        "취미": [("구성과 규격", "완성 크기·부품 수·재질이 상품마다 다릅니다. 상세 스펙표를 확인하세요."),
                 ("조립 필요 여부", "완성품과 조립 키트가 같이 검색됩니다. 상품명의 '조립'·'완성' 표기를 보세요.")],
    }.get(g) or [("구성과 수량", "같은 이름이라도 낱개·세트·벌크 구성이 다릅니다. 상품명에 수량이 적혀 있는지 보세요.")]
    tips.append(("배송비", "상품가가 낮아도 배송비가 붙으면 총액이 더 비쌀 수 있습니다. 위 표는 배송비를 더한 금액 순서입니다."))
    return tips


def deal_page(d, all_deals, zones):
    p = d["product"]
    bulk = bool(d.get("bulk"))
    url = f"/{'p' if bulk else 'deal'}/{d['slug']}/"
    # 에누리·다나와로 나가는 판매처 줄은 정적 페이지에서 뺍니다(경쟁 가격비교 사이트로 보내지 않음).
    malls = [m for m in d["malls"] if not AFF.blocked(m.get("url") or m.get("productUrl") or "")]
    if not malls:
        malls = d["malls"]
    ms = sorted(malls, key=lambda m: (delivery_fee(m) + m["price"], m["price"], m["name"]))
    low_total = delivery_fee(ms[0]) + ms[0]["price"]
    low_price = ms[0]["price"]
    low_fee = delivery_fee(ms[0])
    high_total = max(delivery_fee(m) + m["price"] for m in ms)
    diff = high_total - low_total
    n = len(ms)
    title = f"{d['label']} 최저가 {won(low_total)} · {n}곳 가격 비교 | 키덜트드롭"
    desc = (f"{d['label']} 최저가 {won(low_total)}(배송비 포함). {_price_date(d)} 기준 "
            f"판매처 {n}곳의 상품가와 배송비를 더한 값입니다. 가장 비싼 곳보다 {won(diff)} 저렴합니다.")
    if len(desc) > 160:
        desc = (f"{d['label']} 최저가 {won(low_total)}(배송비 포함). 판매처 {n}곳을 "
                f"배송비까지 더해 비교했습니다.")[:160]

    mall_rows = []
    for i, m in enumerate(ms):
        fee = delivery_fee(m)
        total = fee + m["price"]
        link = m.get("url") or m.get("productUrl") or "/?q=" + urllib.parse.quote(d["q"])
        # 11번가 직결 → 링크프라이스 게이트. 감싼 수 없으면 앱 검색으로 보냅니다.
        link = AFF.wrap(m["name"], link) or ("/?q=" + urllib.parse.quote(d["q"]))
        if fee == 0:
            ds = '<span class="free">무료배송</span>'
        else:
            ds = f'상품 {won(m["price"])} + 배송 {won(fee)}'
        best = " best" if i == 0 else ""
        tag = '<span class="best-tag">최저</span>' if i == 0 else ""
        mall_rows.append(f"""<li><a class="mall{best}" href="{e(link)}" target="_blank" rel="nofollow sponsored noopener">
<span class="rk">{i + 1}</span>
<span class="mm"><span class="mn">{e(m['name'])}{tag}</span><span class="ds">{ds}</span></span>
<span class="mp" data-total="{total}" data-price="{m['price']}" data-fee="{fee}">{won(total)}</span>
<span class="go">보기</span></a></li>""")

    pairs = spec_pairs(p.get("description"))
    spec_line_txt = spec_line(pairs, 3)
    dl_html = ""
    if pairs:
        dl_html = ('<div class="sec"><div class="sh"><h2>확인된 상품 정보</h2></div><dl class="dl">'
                   + "".join(f"<dt>{e(k) if k else '구분'}</dt><dd>{e(v)}</dd>" for k, v in pairs[:8])
                   + "</dl></div>")

    same = [x for x in all_deals if x["group"] == d["group"] and x["slug"] != d["slug"]]
    if bulk:
        my_low = min(delivery_fee(m) + m["price"] for m in d["malls"])
        same.sort(key=lambda x: abs(min(delivery_fee(m) + m["price"] for m in x["malls"]) - my_low))
    others = [x for x in all_deals if x["group"] != d["group"]]
    rel = (same + others)[:6]
    rel_html = "".join(
        f'<a href="/{"p" if x.get("bulk") else "deal"}/{e(x["slug"])}/">'
        + thumb_html(x["product"].get("thumb"), x["label"], 52)
        + f'<span><span class="n">{e(x["label"])}</span><span class="p">{won(min(delivery_fee(m) + m["price"] for m in x["malls"]))}부터</span><span class="c">{len(x["malls"])}곳 비교</span></span></a>'
        for x in rel)

    zone_pick = [z for z in zones if z["slug"] in ("hongdae", "gangnam", "seongsu", "yongsan", "seomyeon", "daegu-dongseongro")]
    zone_html = "".join(f'<a href="/spot/{e(z["slug"])}/">{e(z["title"])}<span>매장 {len(z["stores"])}곳</span></a>' for z in zone_pick)

    fee_txt = "무료배송" if low_fee == 0 else f"배송비 {won(low_fee)} 별도"
    faq_items = [
        (f"{d['label']} 최저가는 얼마인가요?",
         (f"{_price_when(d)} 기준, 이 페이지에서 확인한 판매처 {n}곳 가운데 배송비까지 더한 금액이 가장 낮은 곳은 "
          f"{won(low_total)}입니다(상품가 {won(low_price)} · {fee_txt}). "
          + (f"{n}곳 모두 같은 금액입니다. " if not diff
             else f"가장 비싼 곳은 배송비 포함 {won(high_total)}으로 {won(diff)} 차이가 났습니다. ")
          + "가격은 수시로 바뀌므로 구매 전 키덜트드롭에서 실시간 가격을 다시 확인하세요.")),
        ("가격은 배송비를 포함한 건가요?",
         ("이 페이지의 순위와 최저가는 상품가에 배송비를 더한 총액 기준입니다. "
          + ("모든 판매처가 무료배송이라 상품가가 그대로 결제 금액입니다. " if not max(delivery_fee(m) for m in ms)
             else (f"무료배송인 곳도 있지만 최대 {won(max(delivery_fee(m) for m in ms))}까지 배송비가 붙어, 상품가만 낮은 곳이 총액에서는 더 비쌀 수 있습니다. "))
          + "목록의 각 줄에 상품가와 배송비를 나눠 적었습니다. 쿠폰·카드 할인은 반영하지 않았습니다.")),
        ("표에 없는 판매처도 있나요?",
         f"네, 있습니다. 이 페이지에는 확인 시점에 값이 잡힌 {n}곳만 담았고, 나머지 판매처는 실시간 검색에서 볼 수 있습니다."),
    ]
    faq_html = "".join(f'<details><summary>{e(q)}</summary><p class="a">{e(a)}</p></details>' for q, a in faq_items)

    # 2026-12-09 GSC '제품 스니펫' 개선 권장(image·description·전역 식별자) 대응:
    #  · image 는 절대 URL 하나를 항상 넣습니다. 상품 사진이 죽었으면 브랜드 배너로 대체(누락 0건).
    #  · description 은 페이지에 보이는 값(규격·판매처 수·최저/최고가)으로 만듭니다. 에누리 안내문은 상품 설명이 아니라 버립니다.
    #  · brand/mpn 은 상품명·카탈로그 분류에 적힌 사실에서만 뽑습니다(추측해서 지어내지 않음).
    ld_img = (abs_url(p.get("thumb")) if (p.get("thumb") and thumb_ok(p.get("thumb"))) else SITE + OG_DEFAULT)
    ld_brand = product_brand(d)
    ld_mpn = product_mpn(p)
    ld_product = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": d["label"],
        "description": product_desc(d, n, low_total, high_total),
        "url": SITE + url,
        "image": [ld_img],
        **( {"sku": str(p.get("sku"))} if p.get("sku") else {}),
        **( {"mpn": ld_mpn} if ld_mpn else {}),
        **( {"brand": {"@type": "Brand", "name": ld_brand}} if ld_brand else {}),
        **( {"category": d["group"]} if d.get("group") else {}),
        # AggregateOffer = 이 페이지가 직접 파는 상품이 아니라 판매처 여러 곳의 가격을 모은 '가격 비교'임을 뜻합니다.
        # seller 를 키덜트드롭으로 적으면 판매 주체를 잘못 말하게 되어 넣지 않습니다(구매는 각 판매처에서).
        "offers": {
            "@type": "AggregateOffer",
            "priceCurrency": "KRW",
            "lowPrice": low_total,
            "highPrice": high_total,
            "offerCount": n,
            "availability": "https://schema.org/InStock",
            "itemCondition": "https://schema.org/NewCondition",
            "url": SITE + url,
        },
    }
    ld_faq = {"@context": "https://schema.org", "@type": "FAQPage",
              "mainEntity": [{"@type": "Question", "name": q,
                              "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq_items]}
    ld_crumb = breadcrumb_ld([("홈", "/"), ("인기제품 최저가", "/deal/"), (d["label"], url)])

    img_ok = thumb_ok(p.get("thumb")) and bool(p.get("thumb_ok", True))
    img = (f'<img src="{e(p["thumb"])}" alt="{e(d["label"])} 상품 이미지" loading="lazy" width="86" height="86">'
           if img_ok else '<span class="ph big" aria-hidden="true"></span>')
    lead = first_sentence(d["note"], 90) if d["note"] else (spec_line(spec_pairs(p.get("description")), 3)
           or f"판매처 {n}곳의 배송비 포함 가격을 비교했습니다.")
    live_href = "/?q=" + urllib.parse.quote(d.get("linkq") or d["q"]) + "&sort=low" + ("&sku=" + str(p.get("sku")) if p.get("sku") else "")

    body = f"""{crumb([("홈", "/"), ("인기제품 최저가", "/deal/"), (d["label"], None)])}
<h1>{e(d['label'])} 최저가</h1>
<p class="lead">{e(lead)}</p>
<div class="phero">{img}<div><div class="g">{e(d['group'])}</div><div class="t">{e(p['title'])}</div>{f'<div class="sp">{e(spec_line_txt)}</div>' if spec_line_txt else ''}</div></div>

<div class="pricebox">
<div class="pb-top">
<div><div class="pb-k">배송비 포함 최저가</div><div class="pb-v">{won(low_total)}</div>
<div class="pb-sub">상품가 {won(low_price)} · {e(fee_txt)}</div></div>
<div class="pb-side"><div>판매처 <b>{n}</b>곳</div><div>최고가보다 <b class="diff">{won(diff)}</b> 낮음</div></div>
</div>
<a class="btn" href="{e(live_href)}">실시간 최저가 보기</a>
</div>
<p class="cap">{e(d['fetched_at'][:16].replace('T', ' '))} 확인 · 쿠폰·카드 할인은 반영되지 않았습니다.</p>

<div class="sec">
<div class="sh"><h2>판매처 <i>{n}</i>곳</h2><span class="aside">배송비 포함 낮은 순</span></div>
<ul class="malls">{''.join(mall_rows)}</ul>
</div>

{price_band_html(d)}

{ST.deal_story(d, ms, all_deals)}

<div class="sec">
<div class="sh"><h2>{e(d['label'])} 살 때 볼 것</h2></div>
<ul class="tips">{''.join(f'<li><b>{e(k)}</b> — {e(v)}</li>' for k, v in buy_tips(d))}</ul>
</div>
{dl_html}
<div class="sec">
<div class="sh"><h2>자주 묻는 질문</h2></div>
<div class="faq">{faq_html}</div>
</div>

<div class="sec">
<div class="sh"><h2>같이 보는 제품</h2><span class="aside"><a href="/deal/">전체 보기</a></span></div>
<div class="pgrid">{rel_html}</div>
</div>

<div class="sec">
<div class="sh"><h2>오프라인에서 직접 보고 사고 싶다면</h2></div>
<div class="grid">{zone_html}</div>
</div>
"""
    return page_shell(title, desc, SITE + url, body, og_img=(p.get("thumb") if img_ok else OG_DEFAULT),
                      jsonld=[ld_crumb, ld_product, ld_faq], og_type="product", tab="deal")


# ────────────────────────── 허브 페이지 ──────────────────────────
def spot_hub(zones):
    url = "/spot/"
    title = "동네별 가챠·피규어 오프라인 성지 지도 모음 | 키덜트드롭"
    total = sum(len(z["stores"]) for z in zones)
    desc = (f"전국 가챠·피규어·레고·카드 오프라인 매장 {STORE_COUNT:,}곳을 {len(zones)}개 동네별로 정리했습니다. "
            "홍대·강남·성수부터 부산 서면·대구 동성로까지, 주소와 영업시간, 지도 링크를 함께 볼 수 있습니다.")
    by_region = {}
    for z in zones:
        by_region.setdefault(z["region"], []).append(z)
    blocks = []
    for region in REGION_ORDER + [r for r in by_region if r not in REGION_ORDER]:
        if region not in by_region or not by_region[region]:
            continue
        items = "".join(
            f'<a href="/spot/{e(z["slug"])}/">{e(z["title"])}<span>매장 {len(z["stores"])}곳 · 가챠 {z["cnt"].get("gacha", 0)}곳</span></a>'
            for z in sorted(by_region[region], key=lambda x: -len(x["stores"])))
        blocks.append(f'<div class="sec"><div class="sh"><h2>{e(region)}</h2><span class="aside">{len(by_region[region])}곳</span></div><div class="grid">{items}</div></div>')
    body = f"""{crumb([("홈", "/"), ("동네별 성지", None)])}
<h1>동네별 가챠·피규어 오프라인 성지</h1>
<p class="lead">전국 매장 {STORE_COUNT:,}곳을 매장 1곳당 1페이지로 주소·영업시간·지도까지 정리했고, 그중 사람이 많이 찾는 {len(zones)}개 동네는 동네별 페이지에서 한 번에 볼 수 있습니다.</p>
<div class="stats">
<div class="s"><div class="k">동네</div><div class="v">{len(zones)}<small>곳</small></div></div>
<div class="s"><div class="k">동네별 매장</div><div class="v">{total}<small>곳</small></div></div>
<div class="s"><div class="k">전체 매장</div><div class="v">{STORE_COUNT:,}<small>곳</small></div></div>
</div>
<a class="btn map" href="{e(map_link())}" title="키덜트드롭 전체 지도 열기"><span>키덜트드롭 전체 지도로 보기</span><span class="ar" aria-hidden="true">→</span></a>
<div class="ctacard"><div><div class="t">전국 매장 {STORE_COUNT:,}곳 전체 목록</div><div class="d">지역별로 매장 1곳씩 주소·영업시간·지도를 볼 수 있습니다.</div></div><a class="b" href="/spot/all/">전체 보기</a></div>
{''.join(blocks)}
<p class="cap">매장 정보는 카카오·구글 지도 검색 결과를 정리했습니다. 영업시간·영업 여부는 바뀔 수 있으니 방문 전 영업 여부 확인을 권장합니다.</p>
"""
    ld = [breadcrumb_ld([("홈", "/"), ("동네별 성지", "/spot/")]),
          {"@context": "https://schema.org", "@type": "CollectionPage", "name": title,
           "url": SITE + url, "description": desc}]
    return page_shell(title, desc, SITE + url, body, jsonld=ld, tab="spot")


def deal_hub(deals):
    url = "/deal/"
    title = "레고·피규어·카드 인기제품 최저가 비교 모음 | 키덜트드롭"
    desc = (f"레고·건프라·피규어·카드·PC 기어·캐릭터 굿즈 {len(deals)}종의 판매처별 가격을 한 페이지에 정리했습니다. "
            "배송비를 더한 최저가와 몰별 가격 차이를 바로 볼 수 있습니다.")
    by_group = {}
    for d in deals:
        by_group.setdefault(d["group"], []).append(d)
    blocks = []
    for group, items in by_group.items():
        rows = "".join(
            f'<a href="/deal/{e(d["slug"])}/">'
            + thumb_html(d["product"].get("thumb"), d["label"], 52)
            + f'<span><span class="n">{e(short_label(d))}</span><span class="p">{won(min(delivery_fee(m) + m["price"] for m in d["malls"]))}부터</span><span class="c">{len(d["malls"])}곳 비교</span></span></a>'
            for d in items)
        blocks.append(f'<div class="sec"><div class="sh"><h2>{e(group)}</h2><span class="aside">{len(items)}종</span></div><div class="pgrid">{rows}</div></div>')
    body = f"""{crumb([("홈", "/"), ("인기제품 최저가", None)])}
<h1>인기제품 최저가 비교</h1>
<p class="lead">지금 실제로 많이 찾는 {len(deals)}종을 판매처별 가격으로 비교했습니다.</p>
<div class="stats">
<div class="s"><div class="k">비교 제품</div><div class="v">{len(deals)}<small>종</small></div></div>
<div class="s"><div class="k">모은 판매처</div><div class="v">{sum(len(d['malls']) for d in deals)}<small>곳</small></div></div>
<div class="s"><div class="k">가격 기준</div><div class="v" style="font-size:13px">배송비 포함</div></div>
</div>
{''.join(blocks)}
<p class="cap">가격은 각 제품 페이지에 적힌 확인 시각 기준입니다. 쿠폰·카드 할인에 따라 실제 결제 금액과 다를 수 있습니다.</p>
"""
    ld = [breadcrumb_ld([("홈", "/"), ("인기제품 최저가", "/deal/")]),
          {"@context": "https://schema.org", "@type": "CollectionPage", "name": title,
           "url": SITE + url, "description": desc}]
    return page_shell(title, desc, SITE + url, body, jsonld=ld, tab="deal")


# 가이드·도구 정적 문서 — scripts/seo/gen_guide.py · gen_tools.py 가 만듭니다.
# 사이트맵을 다시 만들 때도 빠지지 않게 여기서 함께 넣습니다(2026-12-17).
GUIDE_TOOL_URLS = [
    ("/guide/", "0.9", "weekly"),
    ("/guide/shipping-total-price/", "0.8", "monthly"),
    ("/guide/seoul-gacha-route/", "0.8", "monthly"),
    ("/guide/used-market-3-apps/", "0.8", "monthly"),
    ("/guide/lego-old-brick-check/", "0.8", "monthly"),
    ("/guide/gunpla-grade-guide/", "0.8", "monthly"),
    ("/guide/chiikawa-sanrio-fake-check/", "0.8", "monthly"),
    ("/guide/card-sleeve-toploader/", "0.8", "monthly"),
    ("/guide/preorder-calendar-tips/", "0.8", "monthly"),
    ("/guide/gacha-kuji-odds/", "0.8", "monthly"),
    ("/guide/price-data-method/", "0.7", "monthly"),
    ("/radar/", "0.8", "daily"),
    ("/tools/", "0.7", "monthly"),
    ("/tools/calc/", "0.7", "monthly"),
    ("/tools/dna-test/", "0.7", "monthly"),
    ("/tools/fake-check/", "0.7", "monthly"),
    ("/tools/route-builder/", "0.7", "monthly"),
    ("/about/", "0.5", "yearly"),
    ("/terms/", "0.4", "yearly"),
    ("/faq/", "0.6", "monthly"),
    ("/stores/", "0.8", "weekly"),
    ("/privacy/", "0.4", "yearly"),
]


def write_sitemap(zones, deals, extra=None, bulk=None, stores=None):
    urls = [(f"{SITE}/", 1.0, "daily"), (f"{SITE}/spot/", 0.9, "weekly"), (f"{SITE}/deal/", 0.9, "daily")]
    for z in zones:
        urls.append((f"{SITE}/spot/{z['slug']}/", 0.8, "monthly"))
    for d in deals:
        urls.append((f"{SITE}/deal/{d['slug']}/", 0.7, "daily"))
    for d in bulk or []:
        urls.append((f"{SITE}/p/{d['slug']}/", 0.6, "daily"))
    for s in stores or []:
        urls.append((f"{SITE}/spot/{s['id']}/", 0.5, "monthly"))
    if stores:
        urls.append((f"{SITE}/spot/all/", 0.6, "weekly"))
    for rel, pri, freq in (extra or []):
        urls.append((SITE + rel, pri, freq))
    for rel, pri, freq in GUIDE_TOOL_URLS:
        urls.append((SITE + rel, pri, freq))
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, pri, freq in urls:
        out.append(f"  <url>\n    <loc>{e(loc)}</loc>\n    <lastmod>{TODAY.isoformat()}</lastmod>\n"
                   f"    <changefreq>{freq}</changefreq>\n    <priority>{pri}</priority>\n  </url>")
    out.append("</urlset>\n")
    open(os.path.join(OUT, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(out))
    return len(urls)


def main():
    stores, raw = load_stores()
    # 2026-12-31: DB에서 빠진 매장의 /spot/<id>/ HTML이 남지 않도록 생성 시작 시 자동 정리(기본 dry).
    if "--prune" in sys.argv or "--prune-dry" in sys.argv:
        import gen_bulk as Bp
        dry_p = "--prune-dry" in sys.argv
        orphans_p = Bp.prune_orphan_store_pages(stores, dry=dry_p)
        print(("[prune-dry] " if dry_p else "[prune] ") + f"DB에 없는 매장 페이지 {len(orphans_p)}개: {orphans_p[:12]}")
    global RAW_COUNT, STORE_COUNT
    RAW_COUNT = len(raw["stores"])
    STORE_COUNT = len(stores)
    zones = build_spot_pages(stores)
    deals = load_deals()
    FOOTER_STATE["deals"] = deals[:24]

    import gen_bulk as B
    bulk = B.load_bulk_deals()
    # 브랜드 사전은 큐레이션+대량 상품 전체의 catLabel 에서 먼저 만듭니다(렌더 전).
    set_brand_vocab(deals + bulk)

    import gen_extra as X  # 중고·캘린더·테마 (푸터 링크를 먼저 채우기 위해 렌더 전에 준비)
    ctx = X.prepare(zones, deals, stores)

    # 키덜트존(/zone/) — 모든 페이지 푸터에 들어가야 해서 렌더 전에 링크를 먼저 채웁니다.
    import gen_zone as Z
    zone_urls = Z.prepare()
    FOOTER_STATE["zone"] = Z.footer_links()

    imgs = [d["product"].get("thumb") for d in deals]
    for ym, items in ctx["months"].items():
        imgs += [i.get("img") for i in items if i.get("img")][:12]
    for s in ctx["series"]:
        imgs += [i.get("img") for i in s["items"] if i.get("img")][:8]
    prefetch_thumbs(imgs)

    made = []
    for z in zones:
        outdir = os.path.join(OUT, "spot", z["slug"])
        os.makedirs(outdir, exist_ok=True)
        open(os.path.join(outdir, "index.html"), "w", encoding="utf-8").write(spot_page(z, zones))
        made.append(("spot", z["slug"], len(z["stores"])))
    os.makedirs(os.path.join(OUT, "spot"), exist_ok=True)
    open(os.path.join(OUT, "spot/index.html"), "w", encoding="utf-8").write(spot_hub(zones))

    for d in deals:
        outdir = os.path.join(OUT, "deal", d["slug"])
        os.makedirs(outdir, exist_ok=True)
        open(os.path.join(outdir, "index.html"), "w", encoding="utf-8").write(deal_page(d, deals, zones))
        made.append(("deal", d["slug"], len(d["malls"])))
    os.makedirs(os.path.join(OUT, "deal"), exist_ok=True)
    B.deal_hub_all(deals, bulk, zones)

    n_bulk = B.render_deals(bulk, deals, zones)
    group_urls = B.group_hubs(bulk)
    n_store = B.render_stores(stores, zones, deals + bulk)
    B.all_stores_page(stores, zones)
    extra_urls, extra_counts = X.render(ctx, zones, deals, stores)
    extra_urls += [(u, 0.6, "weekly") for u in group_urls]
    n_zone = Z.render(zones, deals)
    extra_urls += [(u, 0.7 if u.count("/") <= 3 else 0.5, "daily") for u in zone_urls]
    n = write_sitemap(zones, deals, extra_urls, bulk, [s for s in stores if s["id"] not in B.THIN_IDS])
    manifest = {
        "generated_at": NOW_LABEL,
        "zones": [{"slug": z["slug"], "zone": z["zone"], "title": z["title"],
                   "count": len(z["stores"]), "ids": [s["id"] for s in z["stores"]],
                   "cats": z["cnt"]} for z in zones],
        "deals": [{"slug": d["slug"], "label": d["label"], "group": d["group"],
                   "low": d["low"], "malls": len(d["malls"])} for d in deals],
        "used": [{"slug": u["slug"], "label": u["label"], "n": u["stats"]["n"],
                  "median": u["stats"]["median"]} for u in ctx["used"]],
        "cal_months": sorted(ctx["months"]),
        "cal_series": [s["slug"] for s in ctx["series"]],
        "themes": [t["slug"] for t in X.THEMES],
        "zone_pages": n_zone,
        "thin_stores": sorted(B.THIN_IDS),
        "merged": MERGED,
        "sitemap_urls": n,
    }
    json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(f"매장 원본 {len(raw['stores'])}곳 → 중복 제거 후 {len(stores)}곳")
    print(f"동네 페이지 {len(zones)}개, 제품 페이지 {len(deals)}개 + 확장 {n_bulk}개, 매장 페이지 {n_store}개, 사이트맵 URL {n}개")
    print(f"중고 {extra_counts['used']}종, 캘린더 {extra_counts['cal_months']}개월·{extra_counts['cal_series']}시리즈, 테마 {extra_counts['themes']}편, 키덜트존 {n_zone}페이지")
    for kind, slug, c in made[:5]:
        print(" ", kind, slug, c)
    print(f"전체 {len(made)}페이지 생성 완료")


if __name__ == "__main__":
    main()
