#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""키덜트드롭 자동 회귀 검증 (2026-12-22 QA 39항목 중 기계 검증 가능한 것).

실행:
  python3 scripts/qa_verify.py            # 저장소 파일 기준 (빠름)
  python3 scripts/qa_verify.py --live     # https://kidultdrop.com 라이브 실측 포함 (느림)

종료코드 0 = 전부 PASS, 1 = FAIL 있음.
일일 유입·전환 점검 자동화에 붙여 회귀를 매일 확인합니다.
"""
import argparse
import datetime
import glob
import html
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = "https://kidultdrop.com"
UA = "Mozilla/5.0 (compatible; kd-qa-verify/1.0)"


def read(rel):
    p = os.path.join(ROOT, rel)
    try:
        return open(p, encoding="utf-8").read()
    except Exception:
        return ""


def _kd_home_assets():
    here = os.path.dirname(os.path.abspath(__file__))
    if here not in sys.path:
        sys.path.insert(0, here)
    import kd_home_assets  # 2027-01-01 홈 인라인 분리 — 분리 자산을 되돌려 읽는 공용 도우미
    return kd_home_assets


def read_index():
    """index.html + 분리된 /assets/kd-home-* 자산을 인라인 상태로 되돌린 문자열(2027-01-01 분리)."""
    try:
        return _kd_home_assets().home_source(ROOT)
    except Exception:
        return read("index.html")


def _expand_live_home(body):
    """라이브 홈 HTML 의 /assets/kd-home-* 분리 자산을 라이브에서 받아 인라인으로 펼칩니다."""
    try:
        ka = _kd_home_assets()
    except Exception:
        return body

    def load(url):
        try:
            st, t = http_get(LIVE + url)
            return t if st == 200 else ""
        except Exception:
            return ""

    return ka.expand(body, load)


class Checks:
    def __init__(self):
        self.rows = []

    def add(self, name, ok, detail=""):
        self.rows.append((name, bool(ok), detail))

    def report(self):
        print("\n=== 키덜트드롭 QA 회귀 검증 ===")
        fails = 0
        for name, ok, detail in self.rows:
            print(("PASS  " if ok else "FAIL  ") + name + (" — " + detail if detail else ""))
            if not ok:
                fails += 1
        print(f"--- {len(self.rows) - fails}/{len(self.rows)} PASS, {fails} FAIL")
        return fails


def http_get(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json,text/html"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read().decode("utf-8", "replace")


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def http_raw(url, ua, headers=None, timeout=30):
    """리다이렉트를 따라가지 않고 상태코드·헤더만 받습니다(커미션 링크로 실제 이동하지 않게)."""
    req = urllib.request.Request(url, headers=dict({"User-Agent": ua, "Accept": "text/html,*/*"}, **(headers or {})))
    opener = urllib.request.build_opener(_NoRedirect)
    try:
        with opener.open(req, timeout=timeout) as r:
            return r.status, {k.lower(): v for k, v in r.headers.items()}
    except urllib.error.HTTPError as e:
        return e.code, {k.lower(): v for k, v in e.headers.items()}


LP_DIRECT_HOSTS = ("lpweb.kr", "click.linkprice.com", "linkmoa.kr", "lase.kr", "bestmore.net", "newtip.net")


# ── 1) 제휴 가능 몰 직링크 0건 (정적 p/·deal/ + index 링크 생성기) ────────────
AFF_HOSTS = [
    "ssg.com", "shinsegaemall.ssg.com", "emart.ssg.com", "gsshop.com", "boribori.co.kr",
    "himart.com", "halfclub.com", "11st.co.kr", "gmarket.co.kr", "auction.co.kr",
    "lotteon.com", "lottehimart.com", "coupang.com", "smartstore.naver.com",
    "brand.naver.com", "cgv.co.kr", "hmall.com", "e-himart.co.kr", "ssh.ssg.com",
]
SKIP_HOSTS = ("search.", "browse.", "m.search.", "shop.search.")


def check_affiliate_direct(c):
    """정적 SEO 페이지의 몰 링크 — lpweb.kr 직접 링크 0건, 제휴 링크는 같은 도메인 /go?u= 를 거쳐야 한다(2026-12-27)."""
    files = []
    for d in ("p", "deal", "zone", "theme", "cal"):
        files += sorted(glob.glob(os.path.join(ROOT, d, "**", "*.html"), recursive=True))
    lp_direct = []
    go_links = 0
    for f in files:
        s = open(f, encoding="utf-8", errors="replace").read()
        for m in re.finditer(r'<a\b[^>]*?href="(https?://[^"]+)"', s):
            href = html.unescape(m.group(1))
            host = urllib.parse.urlparse(href).netloc.lower().replace("www.", "")
            if host in LP_DIRECT_HOSTS or any(host.endswith("." + h) for h in LP_DIRECT_HOSTS):
                if len(lp_direct) < 10:
                    lp_direct.append(os.path.relpath(f, ROOT))
        go_links += len(re.findall(r'href="/go\?u=', s))
    c.add("정적 페이지에 lpweb.kr 등 링크프라이스 직접 링크 0건", len(lp_direct) == 0,
          f"직접 링크 {len(lp_direct)}건" + (f" 예:{lp_direct[:3]}" if lp_direct else f" (검사 {len(files)}장)"))
    c.add("정적 페이지 제휴 링크가 /go?u= 경유", go_links > 0, f"/go?u= 링크 {go_links}건")

    # seo_aff.wrap 회귀: 링크프라이스 승인 몰과 이미 lpweb 인 링크가 모두 /go?u= 로 바뀌는지
    try:
        sp = os.path.join(ROOT, "scripts", "seo")
        if sp not in sys.path:
            sys.path.insert(0, sp)
        import seo_aff
        w1 = seo_aff.wrap("G마켓", "https://item.gmarket.co.kr/Item?goodscode=1")
        w2 = seo_aff.wrap("YES24", "https://lpweb.kr/click.php?m=yes24&a=A100711201&l=9999&l_cd1=3&l_cd2=0&tu=https%3A%2F%2Fwww.yes24.com%2FProduct%2FGoods%2F1")
        ok = w1.startswith("/go?u=") and w2.startswith("/go?u=") and "lpweb.kr" not in (w1 + w2)
        c.add("seo_aff.wrap → /go?u= (lpweb 직접 링크 없음)", ok, f"{w1[:52]}")
    except Exception as e:
        c.add("seo_aff.wrap → /go?u= (lpweb 직접 링크 없음)", False, str(e)[:80])

    # functions/go.js · robots.txt 정적 확인
    go = read("functions/go.js")
    c.add("/go 봇 UA 차단(204) + X-Robots-Tag noindex, nofollow",
          "function looksLikeBot" in go and "function botBlocked" in go and "status: 204" in go
          and '"x-robots-tag": "noindex, nofollow"' in go)
    rb = read("robots.txt")
    c.add("robots.txt /go?·/go$ 크롤 차단(소유확인 파일 안 막게 프리픽스 금지)",
          "Disallow: /go?" in rb and "Disallow: /go$" in rb and "Disallow: /go\n" not in rb)

    # 2026-12-22 이전 검사(몰 링크에 data-track-mall 이 붙은 경우만 보던 항목) — 현재는 붙는 링크가 없어 0건 유지
    files_dt = sorted(glob.glob(os.path.join(ROOT, "p", "**", "index.html"), recursive=True)) + \
               sorted(glob.glob(os.path.join(ROOT, "deal", "**", "index.html"), recursive=True))
    bad = []
    total = 0
    for f in files_dt:
        s = open(f, encoding="utf-8", errors="replace").read()
        for m in re.finditer(r'href="(https?://[^"]+)"[^>]*data-track-mall="([^"]*)"', s):
            href = html.unescape(m.group(1))
            host = urllib.parse.urlparse(href).netloc.lower().replace("www.", "")
            if host in ("lpweb.kr", "go.affiliate.kr") or "/go?" in href:
                continue
            if any(host == h or host.endswith("." + h) for h in AFF_HOSTS):
                total += 1
                if len(bad) < 10:
                    bad.append(f"{os.path.relpath(f, ROOT)} -> {host}")
    c.add("정적 /p/·/deal/ 제휴 가능 몰 직링크 0건", len(bad) == 0,
          f"직링크 {total}건" + (f" 예:{bad[:3]}" if bad else f" (검사 파일 {len(files_dt)}장)"))

    # index.html: toAffiliateUrl 을 거치지 않고 malls url 을 href 로 직접 쓰는 곳이 없는지(최근 수정지점 중심)
    idx = read_index()
    c.add("상세 '최저가 바로 사러가기'가 제휴 래퍼를 거침",
          "toAffiliateUrl(bestM.name, bestM.url)" in idx and "toAffiliateUrl(best.name, best.url)" in idx and "toAffiliateUrl(rawBest.name, rawBest.url)" in idx)
    c.add("AD 카드 링크가 검색 URL이 아닌 실제 최저가 몰 제휴 링크",
          "function adUrlFor(item)" in idx and "kdIsSearchUrl(u)" in idx.split("function adUrlFor(item)")[1][:900])


# ── 2) 숫자 단일 원본 ──────────────────────────────────────────────────────
def check_numbers(c):
    stores = json.loads(read("data/stores.json") or "{}").get("stores", [])
    n = len(stores)
    idx = read_index()
    placeholder = re.search(r'id="kdMapCount">([\d,]+)<', idx)
    ph = int(placeholder.group(1).replace(",", "")) if placeholder else -1
    c.add("지도 매장 수 정적 기본값 = stores.json", ph == n, f"index {ph} / stores {n}")
    guide = read("guide/index.html")
    for lbl, s in (("홈", idx), ("가이드", guide), ("지도 페이지(생성기)", read("scripts/seo/gen_pages.py"))):
        pass
    c.add("가이드 매장 수 표기 = stores.json", f"{n:,}곳" in guide, f"guide에 '{n:,}곳'")
    c.add("홈 푸터 도구 개수 = 12종", "도구 12종" in idx and "도구 14종" not in idx)
    c.add("가이드 도구 개수 = 12종", ">12종<" in guide, f"12종 {guide.count('>12종<')}회")
    cal = json.loads(read("data/calendar.json") or "{}")
    total = len(cal.get("cal") or [])
    c.add("캘린더 총계 하드코딩(guide) = data/calendar.json", f"{total}건" in guide or f"{total}" in guide, f"cal={total}")
    c.add("캘린더 탭 총계/예정 분리 표기", 'id="kdCalTotal"' in idx and "kdCalTotal" in idx.split("function kdCalRender")[1][:2500] if "function kdCalRender" in idx else 'id="kdCalTotal"' in idx)


# ── 3) 캘린더 지난 일정 '예정' 금지 ─────────────────────────────────────────
def check_calendar(c):
    idx = read_index()
    seg = idx.split("function kdCalStatus(iso)")[1][:900] if "function kdCalStatus(iso)" in idx else ""
    c.add("지난 일정 상태: 월중 지난 달 → 발매됨", "발매됨" in seg and "p.m < td.getMonth() + 1" in seg)
    c.add("지난 일정 상태: 일자 지난 날 → 발매됨", "n < 0) return { text: \"발매됨\"" in seg.replace("\\\"", "\""))
    c.add("이번 달 월중 일정 포함(kdCalUpcoming)", "p.m >= today.getMonth() + 1" in idx.split("function kdCalUpcoming")[1][:400] if "function kdCalUpcoming" in idx else False)
    # 2026-12-27: 출시 다음 날 자동 숨김 — 정확 날짜는 당일까지만(d >= today), 월중 주차·상중하순은 기간 끝이 지나면 숨김
    up_seg = idx.split("function kdCalUpcoming")[1][:900] if "function kdCalUpcoming" in idx else ""
    me_seg = idx.split("function kdCalMonthEnd")[1][:700] if "function kdCalMonthEnd" in idx else ""
    c.add("캘린더 정확 날짜 = 발매 당일까지만 표시(다음 날 자동 숨김)",
          "new Date(p.y, p.m - 1, p.d) >= today" in up_seg)
    c.add("캘린더 월중 주차·상중하순 기간 끝 지나면 자동 숨김(kdCalMonthEnd)",
          "kdCalApproxWhen(it)" in me_seg and "n * 7" in me_seg and "kdCalMonthEnd(p, it) >= today" in up_seg)
    c.add("캘린더 상단 '전체 N건' = 실제 표시 유효 건수(upcoming.length)",
          "totalEl.textContent = String(upcoming.length)" in idx)
    cal = json.loads(read("data/calendar.json") or "{}")
    pre = cal.get("pre") or []
    sold = [p for p in pre if isinstance(p, dict) and p.get("soldout")]
    c.add("텐도 아리스 G마켓 품절 CTA 비활성(soldout)", any("아리스" in str(p.get("t", "")) for p in sold) and "if (pre && pre.soldout) return null;" in idx)


# ── 4) 해외 비교(이베이) 중고·부분품 필터 ────────────────────────────────────
def check_overseas(c):
    src = read("api/overseas.js")
    c.add("이베이 condition Used/For parts 제외", "function conditionOk(item)" in src and "if (!conditionOk(item))" in src)
    c.add("부분품·박스 없음·READ·미니피규어 단품 블랙리스트", all(k in src for k in ["no\\s+(?:original", "for\\s+parts", "READ\\s*DESC", "미니피규어\\s*"]))
    c.add("미니피규어 단품(Minifig)·박스 손상 제외", "function partsOnlyReason(title)" in src and "if (prej) {" in src)
    c.add("해외 박스 상태·배송비 추정 표시", "shipEstimated: !!a.ship.estimated" in src and "if (x.shipEstimated) chips.push" in read_index())


# ── 5) 계산기 음수·관부가세 라벨 ────────────────────────────────────────────
def check_calc(c):
    s = read("tools/calc/index.html")
    c.add("계산기 음수 입력 차단(0 미만 불가)", 'replace(/[^0-9.]/g, "")' in s and "v > 0 ? v : 0" in s and 'addEventListener("input"' in s)
    c.add("관부가세 0원일 때 라벨 분리", 'id="impTotalLabel"' in s and "관부가세 0원 · 결제 총액" in s)
    c.add("관세 결과 id 중복 제거(impDutyOut)", 'id="impDutyOut"' in s and s.count('id="impDuty"') == 1, f"impDuty {s.count('id=\"impDuty\"')}회")


# ── 6) UI 회귀 (필터 검은 띠 · 탭 표시 · 글쓰기 배너 · 정렬 AD · 예산) ──────
def check_ui(c):
    idx = read_index()
    mask_lines = [l for l in idx.splitlines() if "mask-image" in l and "none" not in l and not l.strip().startswith("/*") and not l.strip().startswith("//")]
    c.add("가로스크롤 필터 mask-image 제거(검은 띠)", len(mask_lines) == 0 and "mask-image: none" in idx, f"mask-image 적용줄 {len(mask_lines)}개")
    c.add("키덜트존 탭 라벨만 활성 표시(아이콘 컬러 유지)", '.nav-btn[data-nav="gal"] > span:last-child' in idx and "color: var(--kd-red)" in idx)
    c.add("키덜트존 글쓰기 이탈 배너 [hidden] 숨김", ".kgw-leave[hidden] { display: none !important; }" in idx)
    c.add("가격·할인율 정렬 중 인피드 AD 끼우지 않음", 'sortMode !== "low" && sortMode !== "high" && sortMode !== "hot"' in idx)
    c.add("핫딜 줄 예산 필터 반영", "filter(railInView).filter(inBudget)" in idx and "function inBudget" not in idx or ".filter(railInView).filter(inBudget)" in idx)
    c.add("예산 최소>최대 역입력 안내", "최소 금액이 최대 금액보다 커서 서로 바꿨습니다" in idx)
    c.add("'가장 싼 가격' 단정 완화(확인한 곳 수 병기)", "확인된 ${cnt}곳 중" in idx and "전체 ${total}곳 중 ${cnt}곳만 확인한 가격이에요" in idx)
    c.add("데스크톱 핫딜 5장 한 줄(가로 스크롤 제거)", "@media (min-width: 860px)" in idx and ".top3-sec .top3-card { flex: 1 1 0 !important;" in idx)
    c.add("네이버지도 '매장명 + 주소' 검색(앱)", '(name + " " + (addr || area)).trim()' in idx)
    c.add("네이버지도 '매장명 + 주소' 검색(정적 매장 페이지)", "{s['name']} {s.get('addr','')}" in read("scripts/seo/gen_pages.py"))


# ── 6b) 하단 앱 바 2라운드 5탭 (2026-12-31) — 최저가·지도·키덜트존·캘린더·도구 + 세그먼트/기상청 ──
def check_bnav_bplus(c):
    idx = read_index()
    nav_start = idx.find('<nav class="bottom-nav" id="bottomNav"')
    nav_end = idx.find("</nav>", nav_start) if nav_start >= 0 else -1
    nav = idx[nav_start:nav_end] if nav_start >= 0 and nav_end > nav_start else ""
    tabs = [t for t in re.findall(r'data-nav="([a-z]+)"', nav) if t != "collex"]
    c.add("하단 앱 바 2라운드 5탭(최저가·지도·키덜트존·캘린더·도구)",
          tabs == ["home", "map", "gal", "cal", "tools"], f"tabs={tabs}")
    bp = idx.find('<style id="kd-r2-1231">')
    r2_css = idx[bp:idx.find("</style>", bp)] if bp >= 0 else ""
    c.add("하단 바 5탭 동심원 리퀴드 캡슐(높이 58·padding 4·blur 28·999px 라운드)",
          "grid-template-columns: repeat(5, minmax(0, 1fr)) !important" in r2_css
          and "height: 58px !important" in r2_css
          and "padding: 4px !important" in r2_css
          and "backdrop-filter: blur(28px) saturate(180%) !important" in r2_css
          and "border-radius: 999px !important" in r2_css
          and "top: 4px !important; bottom: 4px !important" in r2_css
          and "#bottomNav .nav-ind" in r2_css, "kd-r2-1231 CSS 확인")
    line_svgs = re.findall(r'<svg class="bn-line"[^>]*>', nav)
    solid_svgs = re.findall(r'<svg class="bn-solid"[^>]*>', nav)
    c.add("하단 바 아이콘 = 라인 stroke-width 1.9 (5탭 같은 굵기)",
          len(line_svgs) == 5 and all('stroke-width="1.9"' in t for t in line_svgs),
          f"line={len(line_svgs)} solid={len(solid_svgs)}")
    c.add("'중고'·'내 정보' 탭 제거 + 세그먼트(신품|중고) 존재 · 기상청 예보 카드 삭제",
          'data-nav="used"' not in nav and 'data-nav="me"' not in nav
          and 'id="kdSeg"' in idx and 'data-seg="used"' in idx
          and 'id="kdForecast"' not in idx and 'kdForecastRender' not in idx and 'kd-fc' not in idx.replace('kd-fc-view','').replace('kd-fc-cart',''))
    c.add("상단 헤더 내 정보 버튼(#meHeadBtn) + 다크모드 토글은 내 정보 안으로",
          'id="meHeadBtn"' in idx and 'id="themeToggle"' in idx
          and idx.find('id="themeToggle"') > idx.find('id="meModal"') - 1
          and 'id="themeToggle"' not in idx[idx.find('<header'):idx.find('</header>')])
    bad = []
    for rel in ("tools/index.html", "tools/calc/index.html", "tools/dna-test/index.html", "tools/fake-check/index.html", "tools/route-builder/index.html"):
        s = read(rel)
        m = re.search(r'<nav class="bottom-nav" id="bottomNav"[^>]*>(.*?)</nav>', s, re.S)
        n = m.group(1) if m else ""
        tt = re.findall(r'data-nav="([a-z]+)"', n)
        ls = re.findall(r'<svg viewBox="0 0 24 24"[^>]*stroke-width="1.9"', n)
        ok = (tt == ["home", "map", "gal", "cal", "tools"]
              and 'class="nav-btn active" data-nav="tools"' in n
              and 'grid-template-columns:repeat(5,minmax(0,1fr))' in s
              and 'height:58px' in s
              and len(ls) == 5 and "kd-r2-nav-tools" in s)
        if not ok:
            bad.append(rel)
    c.add("도구 5페이지(허브·계산기·DNA·감별기·코스빌더) 5탭 하단 바 일치(도구 활성)", len(bad) == 0,
          ("누락:" + ",".join(bad)) if bad else "5/5")
    c.add("내려간 도구(pouch·shelf) 디렉토리·링크 0건",
          not os.path.exists(os.path.join(ROOT, "tools/pouch")) and not os.path.exists(os.path.join(ROOT, "tools/shelf"))
          and '/tools/pouch/' not in idx and '/tools/shelf/' not in idx and '/tools/pouch/' not in read("tools/index.html") and '/tools/shelf/' not in read("tools/index.html"))
    t_idx = read("tools/index.html")
    tiles = t_idx.count('class="hico"') + t_idx.count('class="cico"') + t_idx.count('class="fico"')
    c.add("/tools/ 허브 12타일 + 맨 아래 풀폭 '키덜트 빙고' 카드(화이트 통일·개수 문구 0) + DNA 크림 톤 통일",
          tiles == 12 and t_idx.count('fill-opacity=".') >= 20
          and 'class="bingo-hero' in t_idx and '/tools/bingo/' in t_idx and '키덜트 빙고' in t_idx
          and '10종' not in t_idx and '남 5' not in t_idx and 'BINGO · 10 BOARDS' in t_idx
          and t_idx.find('class="bingo-hero') > t_idx.find('정품 vs 가품 감별기')
          and '4px 4px 0 #111827' not in t_idx and '1.6px solid #111827' not in t_idx
          and '키덜트 빙고 10종' not in read("tools/bingo/index.html")
          and 'kd-tools-dna-1231' in t_idx and '#FBF8F2' in t_idx
          and '/tools/pouch/' not in t_idx and '/tools/shelf/' not in t_idx,
          f"tiles={tiles} duotone={t_idx.count('fill-opacity=')}")
    c.add("캘린더 월중 일정 주차 표시(4주차·예정, '일정 미정' 도배 제거)",
          "function kdCalApproxWhen(it)" in idx and "if (approx) ddText = approx.badge;" in idx
          and 'approx ? approx.text : "일정 미정"' in idx and 'kdCalMonthLabel(ds + "-01") + (ap ? " " + ap.text : "")' in idx)
    c.add("발매 카드 D-DAY 스티커 배지(확정일 D-DAY/D-N, 미정 kdc-dday-none)",
          '"D-DAY"' in idx and "kdc-sticker" in idx and "kdc-dday-none" in idx)


# ── 7) AdSense 계측 스크립트 전 정적 페이지 포함 ────────────────────────────
def check_adsense(c):
    dirs = ["p", "spot", "deal", "zone", "used", "guide", "tools", "cal", "theme"]
    files = []
    for d in dirs:
        files += glob.glob(os.path.join(ROOT, d, "**", "*.html"), recursive=True)
    miss = []
    for f in files:
        s = open(f, encoding="utf-8", errors="replace").read()
        if "adsbygoogle.js?client=ca-pub-6596478826945070" not in s or 'google-adsense-account' not in s:
            miss.append(os.path.relpath(f, ROOT))
    c.add("정적 HTML 전 페이지 AdSense 계측 포함", len(miss) == 0, f"{len(files) - len(miss)}/{len(files)} 포함" + (f" 누락 예:{miss[:3]}" if miss else ""))


# ── 8) 라이브 실측 ─────────────────────────────────────────────────────────
def check_live(c):
    today = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).date()
    try:
        st, body = http_get(LIVE + "/?nocache=" + str(int(datetime.datetime.now().timestamp())))
        c.add("라이브 홈 200", st == 200 and "kidultdrop" in body.lower())
        # 2027-01-01 홈 인라인 분리 — 라이브 index.html 은 /assets/kd-home-*.css|js 를 참조하므로
        # 분리 자산을 받아 인라인으로 되돌린 본문에서 기존 화면 기능 문자열을 확인합니다.
        body = _expand_live_home(body)
        c.add("라이브 홈 새 버전 반영(핫딜 860px)", "@media (min-width: 860px)" in body and "kgw-leave[hidden]" in body)
        # 2026-12-31 5탭 리퀴드 캡슐 하단바(최저가·지도·키덜트존·캘린더·도구)로 교체 — 이전 7칸 B+ 기준을 새 디자인 기준으로 갱신
        c.add("라이브 홈 새 버전 반영(하단 5탭 리퀴드 캡슐 + stroke 1.9 + 캘린더 주차)",
              'id="kdAllSheet"' not in body and "grid-template-columns: repeat(5, minmax(0, 1fr)) !important" in body
              and 'data-nav="cal"' in body and 'data-nav="tools"' in body and 'data-nav="me"' not in body and 'stroke-width="1.9"' in body
              and "function kdCalApproxWhen(it)" in body)
    except Exception as e:
        c.add("라이브 홈 200", False, str(e)[:80])
        return
    # /p/ 샘플: 제휴 링크(/go) + adsense, lpweb 직접 링크는 0건
    try:
        st, body = http_get(LIVE + "/p/figure-32560742/")
        lp_href = re.findall(r'href="https?://lpweb\.kr[^"]*"', body)
        c.add("라이브 /p/ 상품 페이지: 제휴 링크 /go?u= + AdSense + lpweb 직접 링크 0건",
              st == 200 and "/go?u=" in body and not lp_href and "adsbygoogle.js?client=ca-pub-6596478826945070" in body,
              f"lpweb 직접 {len(lp_href)}건")
        direct = [h for h in re.findall(r'href="(https?://[^"]+)"', body) if any(urllib.parse.urlparse(html.unescape(h)).netloc.lower().endswith(x) for x in ("ssg.com", "gsshop.com", "boribori.co.kr", "halfclub.com")) and "search" not in h.lower()]
        c.add("라이브 /p/ 제휴 가능 몰 직링크 0건", len(direct) == 0, f"직링크 {len(direct)}건")
    except Exception as e:
        c.add("라이브 /p/ 검사", False, str(e)[:80])
    # /go 봇 차단 (2026-12-27): 봇 UA 는 204 + Location 없음, 사람 UA 는 같은 lpweb 게이트로 302
    try:
        gm = "https://item.gmarket.co.kr/Item?goodscode=2407854417"
        go_url = LIVE + "/go?u=" + urllib.parse.quote(gm, safe="")
        st_b, h_b = http_raw(go_url, "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")
        c.add("라이브 /go 봇(Googlebot) 204·Location 없음·X-Robots-Tag noindex, nofollow",
              st_b == 204 and "location" not in h_b and "noindex" in h_b.get("x-robots-tag", "").lower()
              and "nofollow" in h_b.get("x-robots-tag", "").lower(), f"status={st_b}")
        st_h, h_h = http_raw(go_url, "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                             headers={"Sec-Fetch-Dest": "document", "Sec-Fetch-Mode": "navigate"})
        loc = h_h.get("location", "")
        c.add("라이브 /go 사람(Chrome) 302 → lpweb 게이트(같은 m·a·tu)",
              st_h == 302 and loc.startswith("https://lpweb.kr/click.php?m=gmarket&a=A100711201") and "tu=" in loc, loc[:70])
        st_y, h_y = http_raw(go_url, "Mozilla/5.0 (compatible; Yeti/1.1; +http://naver.me/spd)")
        c.add("라이브 /go 봇(Naver Yeti) 204 차단", st_y == 204 and "location" not in h_y, f"status={st_y}")
        st_11, h_11 = http_raw(LIVE + "/go?u=" + urllib.parse.quote("https://www.11st.co.kr/products/4309310012", safe=""),
                               "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")
        c.add("라이브 /go 애드픽 몰(11번가) 봇 204 차단", st_11 == 204 and "location" not in h_11, f"status={st_11}")
    except Exception as e:
        c.add("라이브 /go 봇 차단 검사", False, str(e)[:80])
    try:
        st, body = http_get(LIVE + "/deal/lego-76345/")
        c.add("라이브 /deal/ 페이지 200 + AdSense", st == 200 and "adsbygoogle.js?client=ca-pub-6596478826945070" in body)
    except Exception as e:
        c.add("라이브 /deal/ 검사", False, str(e)[:80])
    try:
        st, body = http_get(LIVE + "/api/detail?sku=76345")
        d = json.loads(body)
        c.add("라이브 /api/detail?sku=76345 200", st == 200 and bool(d))
    except Exception as e:
        c.add("라이브 /api/detail 76345", False, str(e)[:80])
    # 해외: 이베이 중고(Used)·미니피규어 단품 제외 확인 (캐시 TTL 25분이 지나면 76419도 자동 반영)
    try:
        st, body = http_get(LIVE + "/api/overseas?q=" + urllib.parse.quote("레고 75451 자바 헛") + "&domPrice=74890&debug=1")
        d = json.loads(body)
        item = d.get("item") or {}
        it_t = str(item.get("title", ""))
        ok = not (item and re.search(r"used|for parts|refurb|minifig", it_t, re.I))
        rej = [r for r in (d.get("rejects") or []) if str(r.get("reason", "")).startswith("condition:") or r.get("reason") == "minifig_only"]
        c.add("라이브 해외: 중고(Used)·미니피규어 단품 최저가로 안 뜸", ok and len(rej) >= 1, f"item={it_t[:50]!r} 제외 {len(rej)}건")
    except Exception as e:
        c.add("라이브 해외 75451", False, str(e)[:80])
    try:
        st, body = http_get(LIVE + "/tools/calc/")
        c.add("라이브 계산기 음수 차단 스크립트 반영", "v > 0 ? v : 0" in body and "impTotalLabel" in body)
    except Exception as e:
        c.add("라이브 계산기", False, str(e)[:80])
    try:
        st, body = http_get(LIVE + "/guide/")
        c.add("라이브 가이드 도구 12종·매장 1,027·캘린더 497", ">12종<" in body and "1,027곳" in body and "497건" in body)
    except Exception as e:
        c.add("라이브 가이드", False, str(e)[:80])


# ── 9) 색인 회귀 방지 (네이버 80자 초과 · robots Yeti · 사이트맵 noindex) ──────
def _robots_groups(txt):
    """robots.txt → {user-agent(소문자): [Disallow 값들]}."""
    groups = {}
    agents = []
    for raw in txt.splitlines():
        line = raw.split("#", 1)[0].strip()
        if not line or ":" not in line:
            continue
        k, v = [x.strip() for x in line.split(":", 1)]
        kl = k.lower()
        if kl == "user-agent":
            agents = [v.lower()]
            groups.setdefault(v.lower(), [])
        elif kl == "disallow" and agents:
            for a in agents:
                groups.setdefault(a, []).append(v)
    return groups


def _meta_robots_noindex(page):
    for tag in re.findall(r'<meta[^>]+name=["\']robots["\'][^>]*>', page or "", re.I):
        if "noindex" in tag.lower():
            return True
    return False


def check_indexing(c):
    idx = read_index()

    def meta_desc(attr, name):
        m = re.search(r'<meta[^>]*' + attr + r'=["\']' + re.escape(name) + r'["\'][^>]*content=["\']([^"\']*)["\']', idx)
        if not m:
            m = re.search(r'<meta[^>]*content=["\']([^"\']*)["\'][^>]*' + attr + r'=["\']' + re.escape(name) + r'["\']', idx)
        return html.unescape(m.group(1)) if m else ""

    desc = meta_desc("name", "description")
    og = meta_desc("property", "og:description")
    c.add("홈 meta description 80자 이하(네이버 '설명이 너무 깁니다' 방지)", 0 < len(desc) <= 80, f"{len(desc)}자")
    c.add("홈 og:description 80자 이하", 0 < len(og) <= 80, f"{len(og)}자")

    rob = read("robots.txt")
    groups = _robots_groups(rob)
    need = ["/seo_preview/", "/preview/", "/go$", "/go?"]
    for agent in ("yeti", "*"):
        dis = groups.get(agent, [])
        miss = [d for d in need if d not in dis]
        c.add(f"robots.txt User-agent: {agent} 색인 차단(/seo_preview/·/preview/·/go$·/go?·/scripts/)", len(miss) == 0 and "/scripts/" in dis,
              f"누락 {miss + ([] if '/scripts/' in dis else ['/scripts/'])}" if (miss or "/scripts/" not in dis) else f"Disallow {len(dis)}개")
    bare = [a for a, ds in groups.items() if "/go" in ds]
    c.add("robots.txt bare 'Disallow: /go' 부재(구글 소유확인 파일 보호)", len(bare) == 0,
          f"발견 그룹 {bare}" if bare else "")

    sm = read("sitemap.xml")
    locs = re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", sm)
    live_locs = [u for u in locs if u.startswith(LIVE)]
    paths = [urllib.parse.urlparse(u).path or "/" for u in live_locs]
    noindex_urls = []
    for i, u in enumerate(live_locs):
        p = paths[i]
        rel = "index.html" if p == "/" else p.strip("/") + "/index.html"
        if _meta_robots_noindex(read(rel)):
            noindex_urls.append(p)
    c.add("sitemap.xml noindex URL 0건", len(live_locs) > 0 and len(noindex_urls) == 0,
          f"URL {len(live_locs)}건" + (f" noindex {noindex_urls[:5]}" if noindex_urls else ""))
    core = ["/", "/zone/", "/cal/", "/guide/", "/tools/", "/changelog/"]
    miss_core = [p for p in core if p not in paths]
    c.add("sitemap.xml 핵심 경로 포함(/, /zone/, /cal/, /guide/, /tools/, /changelog/)", len(miss_core) == 0,
          f"누락 {miss_core}" if miss_core else f"핵심 {len(core)}/{len(core)}")


# ── 10) 남자 핫딜 팝마트·라부부 원천 차단 ────────────────────────────────────
def check_male_hotdeal(c):
    idx = read_index()
    m = re.search(r"const NAVER_CONNECT_DROPS\s*=\s*\[(.*?)\n\];", idx, re.S)
    block = m.group(1) if m else ""
    low = block.lower()
    hits = [k for k in ("팝마트", "라부부", "popmart", "pop mart", "pop\\s*mart", "labubu", "the monsters") if k in low]
    c.add("남자 오늘의 핫딜 NAVER_CONNECT_DROPS에 팝마트·라부부 0건", bool(block) and len(hits) == 0,
          f"항목 {block.count('id:')}건" + (f" 발견 {hits}" if hits else ""))
    rm = re.search(r"const KD_FEMALE_ONLY_IP_RE = /(.*?)/i;", idx)
    re_body = rm.group(1) if rm else ""
    need = ["팝마트", "pop\\s*mart", "스컬판다", "skullpanda", "히로노", "hirono", "디무", "dimoo", "몰리", "molly", "트윙클", "twinkle", "쿠보", "kubo"]
    miss = [k for k in need if k not in re_body]
    c.add("여성전용 IP 필터(KD_FEMALE_ONLY_IP_RE)에 팝마트·라부부 계열 포함", len(miss) == 0,
          f"누락 {miss}" if miss else f"키워드 {len(need)}/{len(need)}")


# ── 11) P0 번들 (2026-12-27): 할인율 복구 · 키덜트존 즉시렌더 · GEO · 매장 수 통일 ──
def check_p0_geo(c):
    idx = read_index()
    srch = read("api/search.js")
    c.add("할인율 복구(서버 repairOrigFromGroup·orig<=now 보완)",
          "function repairOrigFromGroup" in srch and "repairOrigFromGroup(items)" in srch and "ORIG_MAX_MULT" in srch)
    c.add("할인율 복구(클라 kdOrigFallback·kdApplyOrigFallback)",
          "function kdOrigFallback" in idx and "function kdApplyOrigFallback" in idx and "kdApplyOrigFallback(LIVE_ITEMS)" in idx)
    c.add("키덜트존 유사제품 0ms 렌더·1시간 캐시·2.5초 타임아웃",
          all(k in idx for k in ("KD_SIM_LS_PREFIX", "KD_SIM_LS_TTL = 60 * 60 * 1000", "kdSimLsGet", "kdSimSearchTimed(qs, 2500)", "kdSimSameIds")))
    c.add("SNAP_VERSION v9(정가 복구 규격 올림)", 'SNAP_VERSION = "v9"' in read("functions/api/[[path]].js"))
    llms = read("llms.txt")
    llmsf = read("llms-full.txt")
    urls = re.findall(r"https?://[^\s\)\]\"<>]+", llms + llmsf)
    badu = [u for u in urls if not u.startswith("https://kidultdrop.com")]
    c.add("llms.txt·llms-full.txt 존재 · kidultdrop.com 링크만 · 제휴 링크 0건",
          bool(llms) and bool(llmsf) and len(urls) > 100 and not badu and not any(k in (llms + llmsf) for k in ("lpweb", "linkprice", "bitl.bz", "adpick", "/go?")))
    c.add("llms.txt 매장 수 1,027곳 일관 표기(1,028·1,029·1,000여 없음)",
          "1,027곳" in llms and "1,027곳" in llmsf and "1,028" not in (llms + llmsf) and "1,029" not in (llms + llmsf) and "1,000여" not in (llms + llmsf))
    rob = read("robots.txt")
    c.add("robots.txt Content-Signal + AI 봇 명시 허용 + /scripts/ 차단",
          "Content-Signal: search=yes" in rob and all(("User-agent: " + a) in rob for a in ("OAI-SearchBot", "GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "Yeti"))
          and "Disallow: /scripts/" in rob)
    # 가이드 30편 FAQPage + 날짜 동기화
    gfiles = sorted(glob.glob(os.path.join(ROOT, "guide", "*", "index.html")))
    gok = 0
    for gf in gfiles:
        s = open(gf, encoding="utf-8", errors="replace").read()
        lds = re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
        try:
            objs = [json.loads(b) for b in lds]
        except Exception:
            continue
        types = [o.get("@type") for o in objs if isinstance(o, dict)]
        faq = [o for o in objs if isinstance(o, dict) and o.get("@type") == "FAQPage"]
        art = [o for o in objs if isinstance(o, dict) and o.get("@type") == "Article"]
        rm = re.search(r"최종 검수일:?\s*<b>(\d{4}-\d{2}-\d{2})</b>", s)
        if (types == ["Article", "BreadcrumbList", "FAQPage"] and faq and len(faq[0].get("mainEntity") or []) >= 3
                and art and rm and art[0].get("dateModified") == rm.group(1)):
            gok += 1
    c.add(f"가이드 전편({len(gfiles)}) FAQPage JSON-LD + dateModified = 최종 검수일",
          gok == len(gfiles) and len(gfiles) >= 30, f"{gok}/{len(gfiles)}")
    # /p/ 허브 9장 ItemList
    hubs = ["lego", "gundam", "figure", "card", "char", "gacha", "pc", "game", "hobby"]
    hok = 0
    for h in hubs:
        s = read(f"p/{h}/index.html")
        lds = re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
        if any('"@type":"ItemList"' in b or '"@type": "ItemList"' in b for b in lds):
            hok += 1
    c.add("/p/ 카테고리 허브 9장 ItemList JSON-LD", hok == 9, f"{hok}/9")
    # 2026-12-28 GSC 제품 스니펫 경고: 모든 AggregateOffer 에 highPrice·offerCount 포함
    agg_total = 0
    agg_bad = []
    for d in ("p", "deal", "ip"):
        for f in glob.glob(os.path.join(ROOT, d, "**", "*.html"), recursive=True):
            s = open(f, encoding="utf-8", errors="replace").read()
            if "AggregateOffer" not in s:
                continue
            for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
                try:
                    o = json.loads(b)
                except Exception:
                    continue
                st = [o]
                while st:
                    n = st.pop()
                    if isinstance(n, dict):
                        if n.get("@type") == "AggregateOffer":
                            agg_total += 1
                            lo = n.get("lowPrice"); hi = n.get("highPrice"); oc = n.get("offerCount")
                            if not (isinstance(lo, int) and isinstance(hi, int) and hi >= lo
                                    and isinstance(oc, int) and oc >= 1 and n.get("priceCurrency") == "KRW"):
                                agg_bad.append(os.path.relpath(f, ROOT))
                        st.extend(n.values())
                    elif isinstance(n, list):
                        st.extend(n)
    c.add("전 페이지 AggregateOffer 필수 필드(priceCurrency·lowPrice·highPrice·offerCount)",
          agg_total > 0 and len(agg_bad) == 0,
          f"{agg_total - len(agg_bad)}/{agg_total} 유효" + (f" 누락:{sorted(set(agg_bad))[:3]}" if agg_bad else ""))
    c.add("홈 WebSite SearchAction + Organization sameAs",
          '"SearchAction"' in idx[:20000] and '"urlTemplate": "https://kidultdrop.com/?q={search_term_string}"' in idx[:20000]
          and '"sameAs"' in idx[:20000] and "https://x.com/kidultdrop_kr" in idx[:20000])
    card = read("p/card/index.html")
    c.add("/p/card/ 허브 구찌·닌텐도·쇼콜라 오매칭 0건",
          bool(card) and not re.search(r"구찌|Nintendo|닌텐도|쇼콜라", card), f"카드 {card.count('class=\"p\"')}종")
    c.add("매장 수 표기 1,027 통일(spot 허브 1,028·1,029 없음)",
          "1,027곳" in read("spot/index.html") and "1,028" not in read("spot/index.html") and "1,029" not in read("spot/index.html") and "1,028" not in read("spot/all/index.html") and "1,029" not in read("spot/all/index.html"))
    # 2026-12-27 P0: 새로고침 시 지도로 튕기는 stale ?tab=map 제거
    c.add("뷰 전용 쿼리 정리(kdCleanTabSearch·kdCleanViewUrl) — goHomeTab·goUsedTab·goFavTab·closeMap·kdCalClose",
          "function kdCleanTabSearch" in idx and "function kdCleanViewUrl" in idx
          and idx.count("kdCleanViewUrl(") >= 8
          and "location.pathname + location.search)" not in idx.split("window.goHomeTab = function")[1][:4000]
          and "try { if (window.kdCleanViewUrl) window.kdCleanViewUrl(); }" in idx)


def check_live_p0(c):
    try:
        st, body = http_get(LIVE + "/llms.txt")
        c.add("라이브 /llms.txt 200 + 1,027곳", st == 200 and "1,027곳" in body and "kidultdrop.com" in body, f"{len(body)} bytes")
    except Exception as e:
        c.add("라이브 /llms.txt", False, str(e)[:80])
    try:
        st, body = http_get(LIVE + "/llms-full.txt")
        c.add("라이브 /llms-full.txt 200", st == 200 and "1,027곳" in body, f"{len(body)} bytes")
    except Exception as e:
        c.add("라이브 /llms-full.txt", False, str(e)[:80])
    try:
        st, body = http_get(LIVE + "/robots.txt")
        c.add("라이브 robots.txt Content-Signal + /scripts/ + AI 봇 그룹",
              st == 200 and "Content-Signal" in body and "Disallow: /scripts/" in body and "User-agent: OAI-SearchBot" in body and "User-agent: Yeti" in body)
    except Exception as e:
        c.add("라이브 robots.txt", False, str(e)[:80])
    try:
        st, body = http_get(LIVE + "/api/search?q=71866")
        d = json.loads(body)
        hit = [it for it in (d.get("items") or []) if "71866" in str(it.get("title", "")) and "[해외]" not in str(it.get("title", ""))]
        mainit = min(hit, key=lambda it: float(it.get("now") or 0)) if hit else None
        ok = bool(mainit) and float(mainit.get("orig") or 0) > float(mainit.get("now") or 0) * 1.02
        pct = round((1 - float(mainit["now"]) / float(mainit["orig"])) * 100) if ok else 0
        c.add("라이브 /api/search?q=71866 정가(orig) 복구 → % 배지", ok and 3 <= pct <= 60,
              f"now={mainit.get('now')} orig={mainit.get('orig')} {pct}%" if mainit else "71866 없음")
    except Exception as e:
        c.add("라이브 /api/search 71866", False, str(e)[:80])
    try:
        st, body = http_get(LIVE + "/p/card/")
        c.add("라이브 /p/card/ 구찌·닌텐도 오매칭 0건 + ItemList", st == 200 and "구찌" not in body and "ItemList" in body)
    except Exception as e:
        c.add("라이브 /p/card/", False, str(e)[:80])
    try:
        st, body = http_get(LIVE + "/guide/")
        m = re.search(r'href="(/guide/[a-z0-9-]+/)"', body)
        gp = m.group(1) if m else "/guide/"
        st2, body2 = http_get(LIVE + gp)
        has_faq = ('"@type": "FAQPage"' in body2) or ('"@type":"FAQPage"' in body2)
        c.add("라이브 가이드 FAQPage JSON-LD", st2 == 200 and has_faq, gp)
    except Exception as e:
        c.add("라이브 가이드 FAQPage", False, str(e)[:80])
    try:
        st, body = http_get(LIVE + "/?nocache=" + str(int(datetime.datetime.now().timestamp())))
        c.add("라이브 홈 WebSite SearchAction + Organization sameAs",
              st == 200 and '"SearchAction"' in body and '"sameAs"' in body and "https://x.com/kidultdrop_kr" in body)
    except Exception as e:
        c.add("라이브 홈 JSON-LD", False, str(e)[:80])


def check_beta_r5(c):
    idx = read_index()
    t_idx = read("tools/index.html")
    b_idx = read("tools/bingo/index.html")
    d_idx = read("tools/dna-test/index.html")
    c.add("빙고 PNG 저장 미리보기 모달 + '사진에 저장'(kdSaveImage·navigator.share) + 길게 누르기 안내",
          all(k in b_idx for k in ('id="bPrevModal"', 'id="bPrevSave"', 'id="bPrevClose"', 'id="bPrevImg"',
                                   "길게 눌러 ‘사진에 저장’을 선택하세요", "window.kdSaveImage(opts)", "pvOpen(cv, blob, fn, title)")))
    c.add("빙고 PNG 트렌디 재디자인(스티커·도트 배경·카드 박스·알약 배지·체크 원 제거)",
          all(k in b_idx for k in ("KIDULT BINGO", "penRing(", "trackedText("))
          and all(k not in b_idx for k in ("drawSticker", "BINGO · 16", "P.badgeBg", "P.checkBg", "P.dots")))
    c.add("캡슐 소리 토글·WebAudio 완전 제거 + 메인 버튼 풀폭 가운데 정렬",
          all(k not in idx for k in ("kdCapSound", "kd_cap_sound", "AudioContext", "webkitAudioContext", "kd-cap-snd", "beep("))
          and '.kd-cap-btn { display: flex;' in idx and 'width: 100%; min-width: 0;' in idx)
    c.add("제휴 AD 남/여 모드 분리 — 소모품 AD 3슬롯·DNA 필수템·캡슐 핫템·adCandidates 남성 필터·모드 전환 즉시 반영",
          all(k in idx for k in ("KD_CONSUMABLE_AD_VARIANTS", "kdConsumableAdSpec", "MALE_HOT_SKIP_RE", "isMaleHotName",
                                 "hotMatchesMode", "window.kdCapsuleModeChange", "window.kdMapModeRefresh", "window.kdUsedDetailRefresh"))
          and 'if (!FEMALE_MODE && isFemaleOnlyIp(c)) return;' in idx
          and idx.count('kdConsumableAdHtml("map", "map_consumable")') >= 1
          and idx.count('kdConsumableAdHtml("gal", "gal_consumable")') >= 1
          and idx.count('kdConsumableAdHtml("used", "used_consumable")') >= 1
          and all(k in d_idx for k in ("NEED_POOL_MALE", "NEED_POOL_FEMALE", "TYPE_NEEDS_MALE", "TYPE_NEEDS_FEMALE", "function dnaMode()")))


def check_integrity(c):
    """2026-12-31: scripts/seo/audit_integrity.py — 유령 매장·사이트맵·git 누수·/p/ 오매칭·og-index 자동 검사."""
    try:
        import sys as _sys
        _sd = os.path.join(os.path.dirname(os.path.abspath(__file__)), "seo")
        if _sd not in _sys.path:
            _sys.path.insert(0, _sd)
        import audit_integrity as AI
        items, _info = AI.run_checks()
        for name, ok, detail in items:
            c.add("무결성 · " + name, ok, detail)
    except Exception as e:
        c.add("무결성 감사(audit_integrity) 실행", False, f"오류: {e}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--live", action="store_true", help="라이브 실측 포함")
    args = ap.parse_args()
    c = Checks()
    check_affiliate_direct(c)
    check_numbers(c)
    check_calendar(c)
    check_overseas(c)
    check_calc(c)
    check_ui(c)
    check_bnav_bplus(c)
    check_adsense(c)
    check_indexing(c)
    check_male_hotdeal(c)
    check_p0_geo(c)
    check_beta_r5(c)
    check_integrity(c)
    if args.live:
        check_live(c)
        check_live_p0(c)
    fails = c.report()
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
