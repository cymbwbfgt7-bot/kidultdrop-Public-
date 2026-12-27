# -*- coding: utf-8 -*-
"""정적 SEO HTML 의 밖으로 나가는 링크 처리 (2026-12-10, 2026-12-22 api/_affiliate.js 와 동기화).

본섭(api/_affiliate.js · index.html toAffiliateUrl)과 같은 규칙을 생성기에서도 똑같이 씁니다.

  · 쿠팡 링크 → link.coupang.com/re/AFFSDP?lptag=AF9289787…(상품) 또는 lptag=AF9289787(검색)
  · 알리익스프레스 → s.click.aliexpress.com/deep_link.htm?aff_short_key=_c2zaIRGd&…
  · 애드픽 9곳(이마트몰·11번가·SSG·신세계몰·하이마트·GS샵·예스24·보리보리·이유몰·앱스토리몰) →
    /go?u=<상품 URL> (클릭 시점에 functions/go.js 가 커미션 링크를 만듭니다)
  · 링크프라이스 승인 몰(47곳, halfclub1 포함) → lpweb.kr/click.php?m={slug}&a=A100711201&…
    단 11번가 '검색' 주소는 /go 대신 lpweb(m=11st)로 검색어를 살립니다.
    모바일에서 게이트가 403·앱강제로 막히는 몰(LP_MOBILE_UNSAFE)은 is_mobile=True 일 때만 직링크.
    정적 페이지는 PC 기준(is_mobile=False)으로 만들고, 하프클럽 lpweb 링크는 페이지 안 작은 스크립트가
    모바일에서 tu 상품 주소로 풉니다(gen_pages.py MOBILE_LP_FIX).
  · 에누리·다나와 링크는 정적 페이지에서 내보내지 않습니다(가격 비교 경쟁사로 보내지 않음).

LPURL 확인: 2026-12-10 lpweb.kr/click.php?m=11st&a=A100711201&... → 302 11번가 상품 페이지.
"""
import re
import urllib.parse

LINKPRICE_SITE_CODE = "A100711201"
LINKPRICE_HOST = "https://lpweb.kr/click.php"
LINKPRICE_HOSTS = ("lpweb.kr", "click.linkprice.com", "linkmoa.kr", "lase.kr", "bestmore.net", "newtip.net")

# 정적 SEO 페이지에서 밖으로 내보내지 않는 도메인 (경쟁 가격비교 사이트)
BLOCKED_HOSTS = ("enuri.com", "enuri.info", "danawa.com")

# 쿠팡 파트너스 (api/_affiliate.js 와 동일)
COUPANG_PARTNER_ID = "AF9289787"
COUPANG_TRACK_HOST = "link.coupang.com"

# 알리익스프레스 어필리에이트 포털 (추적 ID kidultdrop)
ALIEXPRESS_SHORT_KEY = "_c2zaIRGd"
ALIEXPRESS_HOSTS = ("aliexpress.com", "aliexpress.us")
ALIEXPRESS_TRACK_HOSTS = ("s.click.aliexpress.com", "s.click.aliexpress.us", "star.aliexpress.com")
ALIEXPRESS_TRACKED = re.compile(r"[?&](aff_trace_key|aff_fcid|aff_short_key|aff_fsk|aff_platform)=", re.I)

# 애드픽 BIZ 대상 몰 — api/_affiliate.js ADPICK_MALLS 와 같은 순서·호스트.
# (emart.ssg.com 이 ssg.com 의 하위 호스트라 반드시 먼저 둡니다.)
ADPICK_MALLS = [
    {"key": 'emart', "hosts": ('emart.ssg.com',)},
    {"key": '11st', "hosts": ('11st.co.kr',)},
    {"key": 'ssg', "hosts": ('ssg.com',)},
    {"key": 'himart', "hosts": ('e-himart.co.kr', 'himart.co.kr')},
    {"key": 'gsshop', "hosts": ('gsshop.com',)},
    {"key": 'yes24', "hosts": ('yes24.com',)},
    {"key": 'boribori', "hosts": ('boribori.co.kr',)},
    {"key": 'eyoumall', "hosts": ('eyoumall.co.kr',)},
    {"key": 'cappstory', "hosts": ('appstory.co.kr',)},
]

# 링크프라이스 승인 몰 — api/_affiliate.js MERCHANTS 와 1:1 (호스트, 이름 별칭 → slug)
MERCHANTS = [
    ('gmarket', ('gmarket.co.kr',), ('g마켓', '지마켓', 'gmarket')),
    ('auction', ('auction.co.kr',), ('옥션', 'auction')),
    ('11st', ('11st.co.kr',), ('11번가', '11st')),
    ('lotteon', ('lotteon.com',), ('롯데on', '롯데온', 'lotteon')),
    ('himart', ('e-himart.co.kr', 'himart.co.kr'), ('하이마트', 'himart')),
    ('hmall', ('hmall.com',), ('hmall', 'h몰', '현대hmall', '현대백화점')),
    ('emart', ('emart.ssg.com',), ('이마트몰', '이마트인터넷쇼핑몰', 'emart')),
    ('woori', ('lotteimall.com', 'lottehomeshopping.com'), ('롯데홈쇼핑', '우리홈쇼핑')),
    ('lenovo', ('lenovo.com',), ('레노버', '레노버코리아', 'lenovo')),
    ('refurlab', ('refurlab.com', 'refurlab.co.kr'), ('리퍼연구소', 'refurlab')),
    ('cappstory', ('appstory.co.kr',), ('앱스토리몰', 'cappstory')),
    ('woot', ('woot.com',), ('woot',)),
    ('marshall', ('marshallheadphones.com', 'marshall.com'), ('마샬', 'marshall')),
    ('fanatical', ('fanatical.com',), ('파나티컬', 'fanatical')),
    ('yes24', ('yes24.com',), ('예스이십사', '예스24', 'yes24')),
    ('kbbook', ('kyobobook.co.kr',), ('인터넷교보문고', '교보문고', 'kbbook')),
    ('halfclub1', ('halfclub.com',), ('하프클럽', 'halfclub')),
    ('cjbrand', ('cjthemarket.com', 'cjmarket.com'), ('cj더마켓', 'cj the market')),
    ('ypbooks', ('ypbooks.co.kr',), ('영풍문고', '인터넷영풍문고', 'ypbooks')),
    ('nsseshop', ('nsmall.com',), ('ns홈쇼핑', 'nsseshop')),
    ('gongyoung', ('gongyoungshop.kr',), ('공영홈쇼핑', 'gongyoung')),
    ('thirtymall', ('thirtymall.com',), ('떠리몰', 'thirtymall')),
    ('newper', ('newpermarket.com', 'newper.co.kr'), ('뉴퍼마켓', 'newper')),
    ('eyoumall', ('eyoumall.co.kr',), ('이유몰', 'eyoumall')),
    ('shockzkr', ('shokz.co.kr', 'shokz.com'), ('샥즈', '샥즈코리아', 'shokz')),
    ('stockx', ('stockx.com',), ('스탁엑스', 'stockx')),
    ('clubclio', ('clubclio.co.kr',), ('클럽클리오', '클리오', 'clubclio')),
    ('naturerep', ('naturerepublic.com',), ('네이처리퍼블릭', 'naturerepublic')),
    ('boribori', ('boribori.co.kr',), ('보리보리', 'boribori')),
    ('wconcept', ('wconcept.co.kr',), ('더블유컨셉', 'w컨셉', 'wconcept')),
    ('posty', ('posty.kr',), ('포스티', 'posty')),
    ('arket', ('arket.com',), ('아르켓', 'arket')),
    ('smk', ('shoemarker.co.kr',), ('슈마커', 'shoemarker', 'smk')),
    ('hfashion', ('hfashionmall.com',), ('h패션몰', 'hfashion', 'h패션')),
    ('farfetch', ('farfetch.com',), ('파페치', 'farfetch')),
    ('hbx', ('hbx.com',), ('hbx',)),
    ('benetton1', ('benetton.com',), ('베네통', 'benetton')),
    ('shein', ('shein.com',), ('쉬인', 'shein')),
    ('jestina', ('jestina.co.kr',), ('제이에스티나', 'jestina')),
    ('joseph', ('joseph-fashion.com',), ('조셉', 'joseph')),
    ('antonioli', ('antonioli.eu',), ('안토니올리', 'antonioli')),
    ('stories', ('stories.com',), ('앤아더스토리즈', '&otherstories', 'stories')),
    ('ashford1', ('ashford.com',), ('애쉬포드', 'ashford')),
    ('charlesnk', ('charleskeith.com',), ('찰스앤키스', 'charleskeith', 'charles&keith')),
    ('finishline', ('finishline.com',), ('피니쉬라인', 'finishline')),
    ('operandi', ('modaoperandi.com',), ('모다오페란디', 'modaoperandi', 'operandi')),
    ('babybjorn', ('babybjorn.kr', 'babybjorn.com'), ('베이비비욘', '베이비뵨', 'babybjorn')),
    ('072com', ('072.com', 'ttang.com'), ('땡처리닷컴', '땡처리', '072com')),
]

# 모바일에서 링크프라이스 게이트가 403·앱강제로 막히는 몰 (api/_affiliate.js 와 동일).
# static 페이지는 PC 기준으로 만들고(is_mobile=False), 모바일 안전 예외는 클라이언트 스크립트가 맡습니다.
LP_MOBILE_UNSAFE = {"himart", "emart", "cappstory", "halfclub1", "boribori", "eyoumall"}

_HOST_RE = re.compile(r"^[a-z0-9.\-]+$")


def _host(url):
    try:
        u = urllib.parse.urlsplit(str(url or "").strip())
    except Exception:
        return ""
    if u.scheme not in ("http", "https"):
        return ""
    h = (u.hostname or "").lower()
    if h.startswith("www."):
        h = h[4:]
    return h if _HOST_RE.match(h or "") else ""


def _host_is(host, allowed):
    return host == allowed or host.endswith("." + allowed)


def blocked(url):
    """에누리·다나와 등 정적 페이지에서 빼야 하는 링크인지."""
    h = _host(url)
    return bool(h) and any(_host_is(h, b) for b in BLOCKED_HOSTS)


def is_affiliate(url):
    """이미 제휴(수수료 발생) 링크인지 — 링크프라이스·네이버 커넥트·쿠팡 파트너스·알리 어필리에이트."""
    s = str(url or "").strip()
    if not re.match(r"^https?://", s, re.I):
        return False
    h = _host(s)
    if not h:
        return False
    if any(_host_is(h, x) for x in LINKPRICE_HOSTS):
        return True
    if _host_is(h, "naver.me") or _host_is(h, "brandconnect.naver.com"):
        return True
    if h == COUPANG_TRACK_HOST:
        return True
    if _host_is(h, "coupang.com") and re.search(r"[?&]lptag=", s):
        return True
    if any(_host_is(h, x) for x in ALIEXPRESS_TRACK_HOSTS):
        return True
    if any(_host_is(h, x) for x in ALIEXPRESS_HOSTS) and ALIEXPRESS_TRACKED.search(s):
        return True
    return False


def unwrap_11st(url):
    """11번가 connect/Gateway.tmall?prdNo=… 는 내부 이동 링크라 상품 주소로 정리합니다."""
    try:
        u = urllib.parse.urlsplit(str(url or "").strip())
    except Exception:
        return url
    if not _host_is((u.hostname or "").lower().lstrip("www."), "11st.co.kr"):
        return url
    q = urllib.parse.parse_qs(u.query or "")
    prd = (q.get("prdNo") or [""])[0]
    if prd and u.path.lower().startswith("/connect/"):
        return "https://www.11st.co.kr/products/" + prd
    return url


def adpick_mall_for_host(host):
    """애드픽으로 링크를 만드는 몰인지 — 호스트로 찾습니다(없으면 None)."""
    if not host:
        return None
    for m in ADPICK_MALLS:
        if any(_host_is(host, x) for x in m["hosts"]):
            return m
    return None


def _slug_for(host, name):
    n = str(name or "").strip().lower()
    for slug, hosts, names in MERCHANTS:
        if any(_host_is(host, x) for x in hosts) or (n and n in [x.lower() for x in names]):
            return slug
    return ""


def to_coupang_url(raw):
    s = str(raw or "").strip()
    if not re.match(r"^https?://", s, re.I):
        return raw
    h = _host(s)
    if not h or h == COUPANG_TRACK_HOST:
        return s if h else raw
    if not _host_is(h, "coupang.com"):
        return s
    u = urllib.parse.urlsplit(s)
    m = re.search(r"/vp/products/(\d+)", u.path or "")
    if m:
        out = f"https://{COUPANG_TRACK_HOST}/re/AFFSDP?lptag={COUPANG_PARTNER_ID}&pageKey={m.group(1)}"
        q = urllib.parse.parse_qs(u.query or "", keep_blank_values=True)
        item = (q.get("itemId") or [""])[0]
        if item and re.fullmatch(r"\d+", item):
            out += "&itemId=" + item
        return out
    q = urllib.parse.parse_qs(u.query or "", keep_blank_values=True)
    if not (q.get("lptag") or [""])[0]:
        return s + ("&" if "?" in s else "?") + "lptag=" + COUPANG_PARTNER_ID
    return s


def to_ali_url(raw):
    s = str(raw or "").strip()
    if not re.match(r"^https?://", s, re.I):
        return raw
    h = _host(s)
    if not h:
        return s
    if any(_host_is(h, x) for x in ALIEXPRESS_TRACK_HOSTS):
        return s
    if not any(_host_is(h, x) for x in ALIEXPRESS_HOSTS):
        return s
    if ALIEXPRESS_TRACKED.search(s):
        return s
    return ("https://s.click.aliexpress.com/deep_link.htm?aff_short_key=" + ALIEXPRESS_SHORT_KEY +
            "&dl_target_url=" + urllib.parse.quote(s, safe=""))


def _himart_mobile_url(raw):
    """api/_affiliate.js himartMobileUrl 과 같은 규칙(모바일 앱 강제 게이트 대신 m.e-himart)."""
    s = str(raw or "").strip()
    if not re.match(r"^https?://", s, re.I):
        return s
    u = urllib.parse.urlsplit(s)
    host = (u.hostname or "").lower()
    if not (_host_is(host, "himart.co.kr") or _host_is(host, "e-himart.co.kr")):
        return s
    if re.search(r"ipfront\.jsp", u.path or "", re.I):
        inner = (urllib.parse.parse_qs(u.query or "").get("url") or [""])[0]
        return _himart_mobile_url(inner) if inner else s
    q = urllib.parse.parse_qs(u.query or "")
    goods = (q.get("goodsNo") or [""])[0]
    if re.search(r"/app/goods/goodsDetail", u.path or "") and goods:
        return "https://m.e-himart.co.kr/app/goods/goodsDetail?goodsNo=" + urllib.parse.quote(goods, safe="")
    return "https://m.e-himart.co.kr" + (u.path or "") + (("?" + u.query) if u.query else "")


def go_href(target, force_lp=False):
    """제휴 목적지 → 같은 도메인 /go?u= 리다이렉트 주소.

    2026-12-27: lpweb.kr/click.php 같은 링크프라이스 게이트 URL 을 HTML href 에 직접 두면
    검색·AI 봇이 그 링크를 따라가 링크프라이스 '클릭'(하루 700~900건)으로 잡혔습니다.
    HTML 에는 목적지 주소만 두고, 사람에게만 functions/go.js 가 lpweb 게이트로 302 합니다.
    force_lp=True → 호스트가 애드픽 대상 몰이어도 오늘 쓰던 링크프라이스 게이트를 그대로 씁니다.
    """
    out = "/go?u=" + urllib.parse.quote(str(target or "").strip(), safe="")
    if force_lp:
        out += "&aff=lp"
    return out


def wrap(mall_name, url, is_mobile=False):
    """판매처 줄 링크를 제휴 링크로 바꿉니다. 감쌀 수 없으면 원래 주소 그대로.

    is_mobile 은 정적 페이지 생성에서는 False(PC 기준)입니다. True 이면 모바일에서 게이트가
    막히는 몰(LP_MOBILE_UNSAFE)을 직링크로 둡니다 — api/_affiliate.js toAffiliateUrl 과 같은 뜻.
    """
    raw = str(url or "").strip()
    if not raw or not re.match(r"^https?://", raw, re.I):
        return raw
    if blocked(raw):
        return ""
    h = _host(raw)
    if not h:
        return raw
    target = unwrap_11st(raw)
    coupang = to_coupang_url(target)
    if coupang != target:
        return coupang
    ali = to_ali_url(target)
    if ali != target:
        return ali
    if is_affiliate(raw):
        # 링크프라이스 게이트(lpweb.kr/click.php 등)는 HTML 에 직접 두지 않습니다(2026-12-27).
        # tu 목적지만 꺼내 같은 도메인 /go?u=…&aff=lp 로 보내면, functions/go.js 가
        # 봇(검색·AI 크롤러)은 204 로 끊고 사람에게만 오늘과 같은 lpweb 게이트로 302 합니다.
        # 다른 사이트 코드가 붙은 게이트(예: 에누리 피드 a=A100035949)도 같은 길로 우리 코드가 붙습니다(2026-12-22).
        if any(_host_is(h, x) for x in LINKPRICE_HOSTS):
            tu = (urllib.parse.parse_qs(urllib.parse.urlsplit(raw).query).get("tu") or [""])[0]
            if tu and tu != raw and re.match(r"^https?://", tu, re.I):
                if blocked(tu):
                    return ""
                tu_host = _host(tu)
                if tu_host and not any(_host_is(tu_host, x) for x in LINKPRICE_HOSTS):
                    rebuilt = wrap(mall_name, tu, is_mobile)
                    if rebuilt.startswith("/go?u="):
                        # 오늘 사람에게 보여 주던 제휴사(링크프라이스)를 그대로 유지합니다.
                        return rebuilt if "&aff=lp" in rebuilt else rebuilt + "&aff=lp"
                    if rebuilt != tu:
                        return rebuilt      # 쿠팡·알리 등 다른 제휴 형식
                    return tu           # 승인 몰 목록에 없는 호스트 → 직결(기존과 동일)
        return raw
    # 11번가 '검색' 주소는 애드픽이 아니라 링크프라이스 게이트로 (검색어 유지, 수수료 동일).
    if re.match(r"^https?://[^/]*11st\.co\.kr/", target, re.I) and re.search(r"/Search\.tmall|/search/", target, re.I):
        return go_href(target, force_lp=True)
    # 애드픽 대상 몰은 /go?u= (클릭 시점에 functions/go.js 가 커미션 링크 생성)
    ad = adpick_mall_for_host(h)
    if ad:
        return go_href(target)
    slug = _slug_for(h, mall_name)
    if not slug:
        return raw
    if slug == "himart":
        return _himart_mobile_url(target)
    if is_mobile and slug in LP_MOBILE_UNSAFE:
        return raw
    return go_href(target)
