#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""최저가 인기순 자동 회전(rotate_popular.py)·후보 수집(discover_popular_candidates.py) 공용 모듈.

- index.html 안의 오늘의 핫딜 배열(NAVER_CONNECT_DROPS · FEM_HOT_AFFILIATE)과
  분리 JS(/assets/kd-home-app-rest-*.js)의 AFF_EXTRA 를 JS 리터럴 파서로 읽습니다.
- fail-closed 품질 게이트(허용 판매처 · 품번/시리즈 앵커 · 블랙리스트 · 가격대 · 리뷰/평점 · 썸네일)를
  한 곳에서 판정해 rotate(회전)와 discover(수집)가 같은 기준을 씁니다.
"""
import glob
import json
import os
import re
import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data")
ALLOWLIST_FILE = os.path.join(DATA_DIR, "quality_allowlist.json")
POOL_FILE = os.path.join(DATA_DIR, "popular_pool.json")
STATE_FILE = os.path.join(DATA_DIR, "popular_rotation_state.json")
ROTATION_FILE = os.path.join(DATA_DIR, "popular_rotation.json")
QUEUE_FILE = os.path.join(DATA_DIR, "popular_candidates_queue.json")

KST = datetime.timezone(datetime.timedelta(hours=9))
TOP_N = 10
HISTORY_KEEP_DAYS = 14
MIN_DAILY_CHANGES = 3


# ── JS 리터럴 파서 (const NAME = [...] / 객체) ──────────────────────────────
class JSParseError(Exception):
    pass


class _JP:
    def __init__(self, s):
        self.s = s
        self.i = 0
        self.n = len(s)

    def ws(self):
        while self.i < self.n:
            c = self.s[self.i]
            if c in " \t\r\n\u00a0\ufeff":
                self.i += 1
                continue
            if c == "/" and self.i + 1 < self.n:
                d = self.s[self.i + 1]
                if d == "/":
                    j = self.s.find("\n", self.i)
                    self.i = self.n if j < 0 else j + 1
                    continue
                if d == "*":
                    j = self.s.find("*/", self.i + 2)
                    self.i = self.n if j < 0 else j + 2
                    continue
            break

    def parse_value(self):
        self.ws()
        if self.i >= self.n:
            raise JSParseError("unexpected end")
        c = self.s[self.i]
        if c == "[":
            return self.parse_array()
        if c == "{":
            return self.parse_object()
        if c in "\"'":
            return self.parse_string()
        if c == "`":
            j = self.s.index("`", self.i + 1)
            v = self.s[self.i + 1:j]
            self.i = j + 1
            return v
        m = re.match(r"-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?", self.s[self.i:])
        if m:
            t = m.group(0)
            self.i += len(t)
            return float(t) if ("." in t or "e" in t.lower()) else int(t)
        m = re.match(r"(true|false|null|undefined|NaN)\b", self.s[self.i:])
        if m:
            t = m.group(1)
            self.i += len(t)
            if t == "true":
                return True
            if t == "false":
                return False
            return None
        raise JSParseError("bad value at %d: %r" % (self.i, self.s[self.i:self.i + 30]))

    def parse_array(self):
        self.ws()
        if self.s[self.i] != "[":
            raise JSParseError("expected [")
        self.i += 1
        out = []
        while True:
            self.ws()
            if self.i >= self.n:
                raise JSParseError("unterminated array")
            if self.s[self.i] == "]":
                self.i += 1
                return out
            if self.s[self.i] == ",":
                self.i += 1
                continue
            out.append(self.parse_value())

    def parse_object(self):
        self.ws()
        if self.s[self.i] != "{":
            raise JSParseError("expected {")
        self.i += 1
        out = {}
        while True:
            self.ws()
            if self.i >= self.n:
                raise JSParseError("unterminated object")
            c = self.s[self.i]
            if c == "}":
                self.i += 1
                return out
            if c == ",":
                self.i += 1
                continue
            if c in "\"'":
                key = self.parse_string()
            else:
                m = re.match(r"[A-Za-z_$][\w$]*", self.s[self.i:])
                if not m:
                    raise JSParseError("bad key at %d: %r" % (self.i, self.s[self.i:self.i + 20]))
                key = m.group(0)
                self.i += len(key)
            self.ws()
            if self.i < self.n and self.s[self.i] == ":":
                self.i += 1
                out[key] = self.parse_value()
            else:
                out[key] = key

    def parse_string(self):
        q = self.s[self.i]
        self.i += 1
        buf = []
        while self.i < self.n:
            c = self.s[self.i]
            self.i += 1
            if c == "\\":
                if self.i >= self.n:
                    break
                d = self.s[self.i]
                self.i += 1
                if d == "n":
                    buf.append("\n")
                elif d == "t":
                    buf.append("\t")
                elif d == "r":
                    buf.append("\r")
                elif d == "u":
                    h = self.s[self.i:self.i + 4]
                    self.i += 4
                    try:
                        buf.append(chr(int(h, 16)))
                    except Exception:
                        pass
                elif d == "x":
                    h = self.s[self.i:self.i + 2]
                    self.i += 2
                    try:
                        buf.append(chr(int(h, 16)))
                    except Exception:
                        pass
                elif d == "\n":
                    pass
                else:
                    buf.append(d)
            elif c == q:
                return "".join(buf)
            else:
                buf.append(c)
        raise JSParseError("unterminated string")


def extract_const_array(src, name):
    m = re.search(r"(?:const|var|let)\s+" + re.escape(name) + r"\s*=\s*\[", src)
    if not m:
        raise JSParseError("array not found: " + name)
    start = src.index("[", m.start())
    p = _JP(src)
    p.i = start
    return p.parse_array()


def _hotdeal_script(index_html):
    m = re.search(r'<script data-kd-hotdeals="1">(.*?)</script>', index_html, re.S)
    if not m:
        raise JSParseError("hotdeals script block not found in index.html")
    return m.group(1)


def kd_hotdeal_norm(s):
    s = str(s if s is not None else "").lower()
    s = re.sub(r"\[[^\]]*\]", " ", s)
    return re.sub(r"[\s\-_.,·:;'\"()\[\]{}/\\+~!?@#$%^&*=|<>]", "", s)


def kd_model_toks(s):
    t = str(s or "").lower()
    out = []
    for m in re.finditer(r"[0-9a-z]{3,}", t):
        tok = m.group(0)
        if tok.isdigit():
            if 4 <= len(tok) <= 6 and not (len(tok) == 4 and 1900 <= int(tok) <= 2100):
                out.append(tok)
        elif any(ch.isdigit() for ch in tok) and len(tok) >= 4:
            out.append(tok)
    return out


def is_hotdeal_dup(item, drops):
    """kdIsHotDealDup와 같은 기준( id · 링크 · 정규화 제목 · 모델번호 토큰 )."""
    if not item or not drops:
        return False
    iid = str(item.get("id") or "")
    title = str(item.get("title") or "")
    nt = kd_hotdeal_norm(title)
    urls = []
    if item.get("url"):
        urls.append(str(item["url"]))
    if item.get("link"):
        urls.append(str(item["link"]))
    for m in item.get("malls") or []:
        if isinstance(m, dict) and m.get("url"):
            urls.append(str(m["url"]))
    for d in drops:
        if not d:
            continue
        if d.get("id") and str(d.get("id")) == iid:
            return True
        dl = str(d.get("link") or "")
        if dl:
            mm = re.search(r"naver\.me/([A-Za-z0-9]+)", dl)
            for u in urls:
                if not u:
                    continue
                if u == dl:
                    return True
                if mm and mm.group(1) and mm.group(1) in u:
                    return True
        dt = kd_hotdeal_norm(d.get("title"))
        if not nt or not dt:
            continue
        if nt == dt:
            return True
        if len(dt) >= 12 and len(nt) >= 12 and (nt.find(dt) >= 0 or dt.find(nt) >= 0):
            return True
        for tk in kd_model_toks(d.get("title")):
            if len(tk) < 4:
                continue
            if re.search(r"(^|[^0-9a-z])" + re.escape(tk) + r"([^0-9a-z]|$)", title.lower()):
                return True
    return False


# ── 오늘의 핫딜 배열(핀 규칙은 scripts/seo/update_home_static_deals.py 와 동일) ──
CHIIKAWA_RE = re.compile(r"치이카와|ちいかわ|먼작귀|하치와레|모몬가|모몽가|쿠리만쥬|chiikawa", re.I)
SANRIO_RE = re.compile(r"산리오|시나모롤|쿠로미|포차코|헬로키티|마이멜로디|폼폼푸린|한교동|키티", re.I)
LABUBU_RE = re.compile(r"라부부|labubu", re.I)
LEGO_NOISE_RE = re.compile(r"테이블|책상|블록놀이|호환|원목|수납장|진열장|매트|거치대", re.I)


def pin_lego_first(arr):
    arr = list(arr)
    for i, d in enumerate(arr):
        t = str(d.get("title") or "")
        is_lego = (str(d.get("cat") or "") == "lego") or bool(re.search(r"레고|lego", t, re.I))
        if is_lego and not LEGO_NOISE_RE.search(t):
            if i > 0:
                arr.insert(0, arr.pop(i))
            break
    return arr


def pin_fem_order(arr):
    arr = list(arr)
    i_c = next((i for i, d in enumerate(arr) if CHIIKAWA_RE.search(str(d.get("title") or ""))), -1)
    if i_c > 0:
        arr.insert(0, arr.pop(i_c))
    i_s = -1
    for j in range(1, len(arr)):
        t = str(arr[j].get("title") or "")
        if LABUBU_RE.search(t):
            continue
        if SANRIO_RE.search(t) and not CHIIKAWA_RE.search(t):
            i_s = j
            break
    if i_s > 1:
        arr.insert(1, arr.pop(i_s))
    return arr


def load_hotdeals(root=None):
    """반환: {male: [...전체 배열], female: [...], male_top5: [...], female_top5: [...]}"""
    root = root or ROOT
    html = open(os.path.join(root, "index.html"), encoding="utf-8").read()
    js = _hotdeal_script(html)
    male = extract_const_array(js, "NAVER_CONNECT_DROPS")
    female = extract_const_array(js, "FEM_HOT_AFFILIATE")
    return {
        "male": male,
        "female": female,
        "male_top5": pin_lego_first(male)[:5],
        "female_top5": pin_fem_order(female)[:5],
    }


def aff_extra_file(root=None):
    root = root or ROOT
    files = sorted(glob.glob(os.path.join(root, "assets", "kd-home-app-rest-*.js")))
    return files[0] if files else None


def load_aff_extra(root=None):
    path = aff_extra_file(root)
    if not path:
        return []
    src = open(path, encoding="utf-8").read()
    try:
        return extract_const_array(src, "AFF_EXTRA")
    except Exception:
        return []


# ── JSON IO ────────────────────────────────────────────────────────────────
def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def write_json(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, path)


def load_allowlist(root=None):
    root = root or ROOT
    return load_json(os.path.join(root, "data", "quality_allowlist.json"), {})


def load_pool(root=None):
    root = root or ROOT
    obj = load_json(os.path.join(root, "data", "popular_pool.json"), {})
    if not isinstance(obj, dict):
        obj = {}
    obj.setdefault("schema", "kidultdrop-popular-pool/1")
    obj.setdefault("items", [])
    return obj


def load_state(root=None):
    root = root or ROOT
    obj = load_json(os.path.join(root, "data", "popular_rotation_state.json"), {})
    if not isinstance(obj, dict):
        obj = {}
    obj.setdefault("schema", "kidultdrop-popular-rotation-state/1")
    obj.setdefault("history", {"male": {}, "female": {}})
    obj.setdefault("last_checked", {})
    return obj


def load_queue(root=None):
    root = root or ROOT
    obj = load_json(os.path.join(root, "data", "popular_candidates_queue.json"), {})
    if not isinstance(obj, dict):
        obj = {}
    obj.setdefault("schema", "kidultdrop-popular-candidates-queue/1")
    obj.setdefault("candidates", [])
    return obj


# ── 날짜 ────────────────────────────────────────────────────────────────────
def today_kst():
    return datetime.datetime.now(KST).strftime("%Y-%m-%d")


def parse_date(s):
    s = str(s or "").strip()
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", s):
        raise ValueError("날짜 형식은 YYYY-MM-DD: %r" % s)
    y, m, d = map(int, s.split("-"))
    return datetime.date(y, m, d)


def date_to_datetime(dstr):
    d = parse_date(dstr)
    return datetime.datetime(d.year, d.month, d.day, tzinfo=KST)


# ── fail-closed 품질 게이트 ─────────────────────────────────────────────────
def _seller_of(item):
    return str(item.get("mall") or item.get("seller") or "").strip()


def seller_allowed(item, allowlist):
    s = _seller_of(item)
    if not s:
        return False
    for a in allowlist.get("sellers") or []:
        if a.lower() == s.lower():
            return True
    return False


def is_official(item, allowlist):
    if item.get("official") is True:
        return True
    s = _seller_of(item)
    if not s:
        return False
    for a in allowlist.get("official_sellers") or []:
        if a.lower() in s.lower() or s.lower() in a.lower():
            return True
    return False


def anchor_group_of(item):
    return str(item.get("anchor") or "")


def anchor_ok(item, allowlist):
    grp = anchor_group_of(item)
    rules = allowlist.get("anchors") or {}
    if not grp or grp not in rules:
        return False
    r = rules[grp]
    title = str(item.get("title") or "")
    text = " ".join([title, str(item.get("brand") or ""), _seller_of(item)])
    if r.get("type") == "regex":
        # require_keyword는 '이 중 하나라도'(OR) — 레고=레고|LEGO, 건프라=건담/건프라/반다이/GUNDAM.
        # (2027-01-01 이전에는 전부 포함(AND)으로 판정해 레고가 게이트에서 전멸하던 버그 수정)
        kws = r.get("require_keyword") or []
        if kws and not any(kw.lower() in text.lower() for kw in kws):
            return False
        return re.search(r.get("pattern") or "$^", title, re.I) is not None
    for kw in r.get("keywords") or []:
        if kw.lower() in text.lower():
            return True
    return False


def blacklist_hit(item, allowlist):
    title = str(item.get("title") or "")
    for rule in allowlist.get("blacklist") or []:
        if re.search(rule.get("pattern") or "$^", title, re.I):
            return rule.get("name") or "blacklist"
    return None


def price_outlier(item, allowlist):
    now = float(item.get("now") or 0)
    bands = allowlist.get("price_bands") or {}
    cat = str(item.get("cat") or "")
    if now < 1000:
        return True
    band = bands.get(cat)
    if band:
        lo, hi = band
        if now < lo or now > hi:
            return True
    return False


def review_ok(item, allowlist):
    gate = allowlist.get("review_gate") or {}
    if is_official(item, allowlist):
        return True
    try:
        reviews = int(float(item.get("reviews") or 0))
    except Exception:
        reviews = 0
    try:
        rating = float(item.get("rating") or 0)
    except Exception:
        rating = 0.0
    return reviews >= int(gate.get("min_reviews", 30)) and rating >= float(gate.get("min_rating", 4.5))


def thumb_problem(item, allowlist):
    """썸네일 문제 코드 또는 None. pstatic 계열은 ?type=f500_500 쿼리가 없으면 보정 대상(실패)."""
    if item.get("thumb_ok") is False:
        return "thumb_fail"
    u = str(item.get("thumb") or item.get("thumbUrl") or "").strip()
    if not u:
        return "thumb_fail"
    if u.startswith("data:") or u.startswith("javascript:"):
        return "thumb_fail"
    need = str(allowlist.get("required_thumb_query") or "type=f500_500")
    host_naver = ("pstatic.net" in u) or ("phinf.naver.com" in u)
    if host_naver and need not in u:
        return "thumb_query"
    return None


def is_female_only_ip(title, allowlist):
    pat = allowlist.get("female_only_ip_re") or ""
    if not pat:
        return False
    return re.search(pat, str(title or ""), re.I) is not None


def gate_item(item, mode, allowlist, hotdeal_top5=None, need_affiliate=False):
    """하드 게이트. 문제가 없으면 None, 있으면 (pending_reason, detail) 반환."""
    if not item:
        return ("invalid_item", "빈 항목")
    mode_ = str(item.get("mode") or "")
    if mode_ and mode != mode_:
        return ("wrong_mode", "mode=%s" % mode_)
    bl = blacklist_hit(item, allowlist)
    if bl:
        return ("blacklist", bl)
    if mode == "male" and is_female_only_ip(item.get("title"), allowlist):
        return ("blacklist", "여성 전용 IP")
    if price_outlier(item, allowlist):
        return ("price_outlier", "now=%s cat=%s" % (item.get("now"), item.get("cat")))
    if not anchor_ok(item, allowlist):
        return ("missing_anchor", "anchor=%s" % (item.get("anchor") or ""))
    if not seller_allowed(item, allowlist):
        return ("unverified_seller", _seller_of(item) or "(판매처 없음)")
    if hotdeal_top5 and is_hotdeal_dup(item, hotdeal_top5):
        return ("hotdeal_duplicate", str(item.get("title") or "")[:40])
    if not review_ok(item, allowlist):
        return ("review_unverified", "reviews=%s rating=%s" % (item.get("reviews"), item.get("rating")))
    tp = thumb_problem(item, allowlist)
    if tp:
        return (tp, str(item.get("thumb") or "")[:60])
    if item.get("in_stock") is False:
        return ("out_of_stock", "in_stock=false")
    if need_affiliate:
        link = str(item.get("link") or "")
        if not re.search(r"naver\.me/|lpweb\.kr|linkprice|link\.coupang\.com", link):
            return ("no_affiliate_link", link[:50] or "(링크 없음)")
    return None


def norm_title_key(s):
    """제목 중복 비교용 키(공백·기호 제거 + 소문자 + 괄호 주석 제거)."""
    return kd_hotdeal_norm(s)


def aff_network(link):
    u = str(link or "")
    if "naver.me" in u or "brandconnect.naver.com" in u:
        return "naver"
    if "lpweb.kr" in u or "linkprice" in u:
        return "linkprice"
    if "coupang.com" in u:
        return "coupang"
    return ""


def fix_thumb(u):
    """네이버 CDN(pstatic/phinf) 썸네일 쿼리를 f500_500으로 보정."""
    s = str(u or "").strip()
    if not s:
        return s
    if ("pstatic.net" in s or "phinf.naver.com" in s) and "type=" not in s:
        return s + ("&" if "?" in s else "?") + "type=f500_500"
    return s
