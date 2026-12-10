# -*- coding: utf-8 -*-
"""정적 SEO HTML 의 밖으로 나가는 링크 처리 (2026-12-10).

본섭(api/_affiliate.js)과 같은 규칙을 생성기에서도 똑같이 씁니다.

  · 11번가 상품 링크 → 링크프라이스 클릭 게이트(lpweb.kr, m=11st, a=A100711201)로 감쌉니다.
    승인 몰인데 직결로 나가면 수수료가 0원이 됩니다.
  · 에누리·다나와 링크는 정적 페이지에서 내보내지 않습니다(가격 비교 경쟁사로 보내지 않음).
    걸리는 판매처 줄은 목록에서 빼고, 뺀 사실은 호출한 쪽이 화면에 적을 수 있게 합니다.

LPURL 확인: 2026-12-10 lpweb.kr/click.php?m=11st&a=A100711201&... → 302 11번가 상품 페이지.
"""
import re
import urllib.parse

LINKPRICE_SITE_CODE = "A100711201"
LINKPRICE_HOST = "https://lpweb.kr/click.php"

# 정적 SEO 페이지에서 밖으로 내보내지 않는 도메인 (경쟁 가격비교 사이트)
BLOCKED_HOSTS = ("enuri.com", "enuri.info", "danawa.com")

# 승인된 링크프라이스 몰 중 정적 페이지에서도 게이트를 거는 몰 (이름·도메인 → slug)
MERCHANT_SLUGS = [
    ("gmarket", ("gmarket.co.kr",), ("g마켓", "지마켓", "gmarket")),
    ("auction", ("auction.co.kr",), ("옥션", "auction")),
    ("11st", ("11st.co.kr",), ("11번가", "11st")),
    ("lotteon", ("lotteon.com",), ("롯데on", "롯데온", "lotteon")),
    ("hmall", ("hmall.com",), ("h몰", "현대hmall", "현대백화점", "hmall")),
    ("woori", ("lotteimall.com", "lottehomeshopping.com"), ("롯데홈쇼핑", "우리홈쇼핑")),
    ("yes24", ("yes24.com",), ("예스이십사", "예스24", "yes24")),
    ("kbbook", ("kyobobook.co.kr",), ("인터넷교보문고", "교보문고", "kbbook")),
    ("nsseshop", ("nsmall.com",), ("ns홈쇼핑", "nsseshop")),
    ("gongyoung", ("gongyoungshop.kr",), ("공영홈쇼핑", "gongyoung")),
    ("cjbrand", ("cjthemarket.com", "cjmarket.com"), ("cj더마켓", "cj the market")),
    ("ypbooks", ("ypbooks.co.kr",), ("영풍문고", "인터넷영풍문고", "ypbooks")),
    ("thirtymall", ("thirtymall.com",), ("떠리몰", "thirtymall")),
]

# 게이트 자체가 모바일에서 403·앱강제로 막히는 몰은 감싸지 않습니다(api/_affiliate.js 와 동일).
GATE_UNSAFE = {"himart", "emart", "cappstory", "halfclub1", "boribori", "eyoumall"}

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
    s = str(url or "")
    return "lpweb.kr/click.php" in s or "a=" + LINKPRICE_SITE_CODE in s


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


def wrap(mall_name, url):
    """판매처 줄 링크를 제휴 링크로 바꿉니다. 감쌀 수 없으면 원래 주소 그대로."""
    raw = str(url or "").strip()
    if not raw or not re.match(r"^https?://", raw, re.I):
        return raw
    if blocked(raw):
        return ""
    if is_affiliate(raw):
        return raw
    h = _host(raw)
    if not h:
        return raw
    name = str(mall_name or "").strip().lower()
    slug = ""
    for s, hosts, names in MERCHANT_SLUGS:
        if any(_host_is(h, x) for x in hosts) or (name and name in [n.lower() for n in names]):
            slug = s
            break
    if not slug or slug in GATE_UNSAFE:
        return raw
    target = unwrap_11st(raw) if slug == "11st" else raw
    return (f"{LINKPRICE_HOST}?m={slug}&a={LINKPRICE_SITE_CODE}"
            f"&l=9999&l_cd1=3&l_cd2=0&tu={urllib.parse.quote(target, safe='')}")
