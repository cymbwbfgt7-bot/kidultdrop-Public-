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


def read_index():
    return read("index.html")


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


# ── 1) 제휴 가능 몰 직링크 0건 (정적 p/·deal/ + index 링크 생성기) ────────────
AFF_HOSTS = [
    "ssg.com", "shinsegaemall.ssg.com", "emart.ssg.com", "gsshop.com", "boribori.co.kr",
    "himart.com", "halfclub.com", "11st.co.kr", "gmarket.co.kr", "auction.co.kr",
    "lotteon.com", "lottehimart.com", "coupang.com", "smartstore.naver.com",
    "brand.naver.com", "cgv.co.kr", "hmall.com", "e-himart.co.kr", "ssh.ssg.com",
]
SKIP_HOSTS = ("search.", "browse.", "m.search.", "shop.search.")


def check_affiliate_direct(c):
    """정적 SEO 페이지의 몰 링크 중 제휴 가능 몰 직링크는 /go(lpweb 등)로 감싸야 한다."""
    files = sorted(glob.glob(os.path.join(ROOT, "p", "**", "index.html"), recursive=True)) + \
            sorted(glob.glob(os.path.join(ROOT, "deal", "**", "index.html"), recursive=True))
    bad = []
    total = 0
    for f in files:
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
          f"직링크 {total}건" + (f" 예:{bad[:3]}" if bad else f" (검사 파일 {len(files)}장)"))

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
    c.add("홈 푸터 도구 개수 = 12종", "도구 12종" in idx and "도구 5종" not in idx)
    c.add("가이드 도구 개수 = 12종", ">12종<" in guide and ">6종<" not in guide.replace("6종</div>", "") or guide.count(">12종<") >= 2, f"12종 {guide.count('>12종<')}회")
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
        c.add("라이브 홈 새 버전 반영(핫딜 860px)", "@media (min-width: 860px)" in body and "kgw-leave[hidden]" in body)
    except Exception as e:
        c.add("라이브 홈 200", False, str(e)[:80])
        return
    # /p/ 샘플: 제휴 링크 + adsense
    try:
        st, body = http_get(LIVE + "/p/figure-32560742/")
        c.add("라이브 /p/ 상품 페이지: 제휴 링크(/go·lpweb) + AdSense", st == 200 and ("/go?u=" in body or "lpweb.kr" in body) and "adsbygoogle.js?client=ca-pub-6596478826945070" in body)
        direct = [h for h in re.findall(r'href="(https?://[^"]+)"', body) if any(urllib.parse.urlparse(html.unescape(h)).netloc.lower().endswith(x) for x in ("ssg.com", "gsshop.com", "boribori.co.kr", "halfclub.com")) and "search" not in h.lower()]
        c.add("라이브 /p/ 제휴 가능 몰 직링크 0건", len(direct) == 0, f"직링크 {len(direct)}건")
    except Exception as e:
        c.add("라이브 /p/ 검사", False, str(e)[:80])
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
        c.add("라이브 가이드 도구 12종·매장 1,030·캘린더 497", ">12종<" in body and "1,030곳" in body and "497건" in body)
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
    check_adsense(c)
    check_indexing(c)
    check_male_hotdeal(c)
    if args.live:
        check_live(c)
    fails = c.report()
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
