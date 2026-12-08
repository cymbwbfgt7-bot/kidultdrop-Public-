#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""상품 SEO 페이지 500종+ 확장용 실데이터 수집기.

1) 검색어 150여 개로 라이브 `/api/search` 를 훑어 후보 상품(SKU)을 모읍니다.
2) 후보 중 인기(판매처 수·리뷰) 순으로 `/api/detail` 을 불러 판매처 가격을 확인하고,
   실제로 2곳 이상에서 팔리는 상품만 남깁니다.
3) 대표 사진 생사를 확인하고, 오늘 가격을 `data/seo_price_history.json` 에 기록합니다.

  python3 scripts/seo/fetch_bulk_deals.py --harvest     # 후보만 모으기(빠름)
  python3 scripts/seo/fetch_bulk_deals.py --detail 650  # 상세·판매처 채우기
  python3 scripts/seo/fetch_bulk_deals.py --thumbs      # 죽은 사진 대체
"""
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CAND_FILE = os.path.join(ROOT, "seo_preview/seo-bulk-candidates.json")
OUT_FILE = os.path.join(ROOT, "seo_preview/seo-deals-bulk.json")
CUR_FILE = os.path.join(ROOT, "seo_preview/seo-deals.json")
HIST_FILE = os.path.join(ROOT, "data/seo_price_history.json")
BASE = "https://kidultdrop.com"
UA = " Mozilla/5.0 (compatible; kidultdrop-seo-build/1.0)"
TODAY = time.strftime("%Y-%m-%d")

# ── 검색어 ──────────────────────────────────────────────────────────────
# 인기 라인·캐릭터·모델명 위주. 한 검색어당 에누리 상위 40개가 잡히므로,
# 넓게 훑어 서로 다른 상품을 최대한 많이 확보합니다.
QUERIES = [
    # 레고
    "레고", "레고 시티", "레고 테크닉", "레고 스타워즈", "레고 마블", "레고 해리포터",
    "레고 닌자고", "레고 스피드챔피언", "레고 프렌즈", "레고 듀플로", "레고 아이콘",
    "레고 크리에이터", "레고 아키텍처", "레고 슈퍼마리오", "레고 소닉", "레고 원피스",
    "레고 마인크래프트", "레고 배트맨", "레고 스파이더맨", "레고 쥬라기", "레고 젤다",
    "레고 포트나이트", "레고 미니피겨", "레고 꽃", "레고 기차", "레고 자동차",
    "레고 우주", "레고 어벤져스", "레고 테크닉 자동차", "레고 동물", "레고 성", "레고 비행기",
    "레고 헬리콥터", "레고 트럭", "레고 크레인", "레고 부가티", "레고 페라리", "레고 포르쉐",
    "레고 BMW", "레고 F1", "레고 디즈니", "레고 겨울", "레고 크리스마스", "레고 성인",
    # 건프라·프라모델
    "건담", "건프라", "HG 건담", "MG 건담", "RG 건담", "SD 건담", "PG 건담",
    "반다이 건담", "자쿠", "유니콘 건담", "프리덤 건담", "스트라이크 건담", "윙 건담",
    "건담 마커", "메가사이즈", "30MM", "30MS", "코토부키야", "프라모델", "마크로스",
    "에반게리온", "조이드", "피규어라이즈", "프라모델 항공기", "프라모델 전차", "프라모델 배",
    # 피규어·아트토이
    "피규어", "넨도로이드", "피그마", "S.H.Figuarts", "반프레스토", "룩업 피규어",
    "아트토이", "팝마트", "원피스 피규어", "나루토 피규어", "드래곤볼 피규어",
    "주술회전 피규어", "귀멸의칼날 피규어", "체인소맨 피규어", "스파이패밀리 피규어",
    "하이큐 피규어", "블루록 피규어", "세일러문 피규어", "소프비", "1/7 피규어",
    "1/6 피규어", "컬렉션 피규어", "피규어 진열장", "다마고치", "프리미엄 반다이",
    "이치방 피규어", "프라이즈 피규어", "가샤폰 피규어",
    # 가챠·쿠지
    "가챠", "캡슐토이", "가챠폰", "뽑기", "이치방쿠지", "쿠지", "캡슐 장난감",
    "미니 피규어 세트", "랜덤 피규어", "가챠 머신",
    # 트레이딩 카드
    "포켓몬 카드", "유희왕 카드", "원피스 카드", "트레이딩 카드", "매직 더 개더링",
    "파니니 카드", "NBA 카드", "카드 슬리브", "탑로더", "카드 바인더", "포켓몬 151",
    "포켓몬 스칼렛", "TCG", "디지몬 카드", "드래곤볼 카드", "포켓몬 카드 박스",
    "포켓몬 부스터", "유희왕 스트럭처", "원피스 TCG", "카드 프로텍터",
    # 캐릭터·굿즈
    "산리오", "시나모롤", "쿠로미", "마이멜로디", "헬로키티", "포차코", "치이카와",
    "하치와레", "몰랑", "젤리캣", "미피", "스누피", "디즈니", "스티치", "토이스토리",
    "곰돌이푸", "라부부", "실바니안", "시나모롤 인형", "쿠로미 인형", "산리오 굿즈",
    "키티 인형", "쿠키런", "브롤스타즈", "포켓몬 봉제", "피카츄 인형", "이브이 인형",
    "미니언즈", "해리포터 굿즈", "지브리", "토토로",
    # 게임·PC 기어
    "닌텐도 스위치 2", "스위치 게임", "플레이스테이션 5", "PS5 게임", "젤다의 전설",
    "마리오 게임", "포켓몬 게임", "메타퀘스트", "스팀덱", "레트로 게임기", "게임패드",
    "조이콘", "아미보", "기계식 키보드", "게이밍 마우스", "게이밍 헤드셋", "모니터 암",
    "데스크 매트", "키캡", "마우스패드", "게이밍 의자", "웹캠", "PC 스피커", "USB 허브",
    # 취미 기타
    "다이캐스트", "미니카", "RC카", "보드게임", "루빅스 큐브", "직소퍼즐", "나노블록",
    "블록 피규어", "스케일 모델", "미니어처", "디오라마",
    # 2차 보강 — 건프라·피규어·카드·가챠 비중을 올립니다
    "HG 1/144", "MG 1/100", "RG 1/144", "PG 1/60", "기동전사 건담", "데스티니 건담",
    "더블오 건담", "철인 28호", "마징가", "반다이 HG", "반다이 MG", "건담 베이스",
    "포켓몬 피규어", "피규어 세트", "하츠네 미쿠 피규어", "버튜버 피규어",
    "루피 피규어", "조로 피규어", "나루토", "사스케", "이타치", "고죠 사토루",
    "탄지로", "네즈코", "덴지", "마키마", "아스카", "레이 피규어", "아냐",
    "포켓몬 카드 151", "포켓몬 카드 VSTAR", "포켓몬 카드 ex", "포켓몬 TCG",
    "유희왕 25주년", "원피스 카드 부스터", "트레이딩 카드 박스", "더블 마스터즈",
    "가챠 뽑기", "캡슐 토이", "이치방쿠지 원피스", "이치방쿠지 포켓몬", "쿠지 세트",
]

# ── 거르기 ──────────────────────────────────────────────────────────────
# 상품이 아닌 잡화·패션·식품·서비스. 키덜트 상품 페이지에 섞이면 페이지 품질이 떨어집니다.
BAD = re.compile(
    r"맨투맨|스웨트|후드|티셔츠|셔츠|블라우스|팬츠|바지|드레스|자켓|재킷|코트|패딩|니트|가디건|"
    r"속옷|브라|팬티|양말|스타킹|레깅스|신발|스니커즈|슬리퍼|샌들|부츠|워커|모자|비니|"
    r"백팩|크로스백|숄더백|토트백|지갑|벨트|장갑|목도리|스카프|선글라스|안경테|목걸이|귀걸이|반지|팔찌|"
    r"향수|화장품|로션|크림|세럼|쿠션|립스틱|마스카라|샴푸|컨디셔너|비누|치약|칫솔|면도|"
    r"수건|타월|이불|베개|커튼|러그|매트리스|쿠션커버|방석|"
    r"냄비|프라이팬|컵|텀블러|머그|식기|수저|도마|주방칼|우산|양산|우비|"
    r"볼펜|샤프|연필|지우개|다이어리|메모지|테이프|가위|형광펜|"
    r"과자|초콜릿|사탕|음료|커피|맥주|와인|라면|빵|케이크|건강식품|영양제|"
    r"만화책|단행본|소설|잡지|문제집|교재|"
    r"이용권|상품권|쿠폰|구독|렌탈|보험|대출|중고차|"
    r"성인용|콘돔|흡연|전자담배|"
    r"호환|비정품|짝퉁|브릭호환"
)
# 상품은 맞는데 페이지로 만들면 얇은 것들(부품·소모품·단품 카드 1장).
SMALL = re.compile(r"마커|도료|붓|접착제|데칼|스티커|봉지|케이스|커버|보호필름|거치대|받침대|"
                   r"카드\s*1장|낱장|미개봉\s*1|소매|리필|부품|교체용")

GROUPS = [
    ("레고", "lego", re.compile(r"레고|lego|브릭\b|미니피겨|미피\b", re.I)),
    ("카드", "card", re.compile(r"포켓몬\s*카드|포켓몬카드|유희왕|원피스\s*카드|트레이딩\s*카드|"
                                r"TCG|파니니|매직\s*더|디지몬\s*카드|드래곤볼\s*카드|"
                                r"카드\s*(슬리브|바인더|탑로더|케이스|프로텍터)|부스터|스칼렛|"
                                r"하이클래스|확장팩", re.I)),
    ("가챠", "gacha", re.compile(r"가챠|캡슐|뽑기|쿠지", re.I)),
    ("건프라", "gundam", re.compile(r"건담|건프라|프라모델|반다이|자쿠|메가사이즈|30MM|30MS|"
                                    r"코토부키야|에반게리온|마크로스|조이드|피규어라이즈", re.I)),
    ("피규어", "figure", re.compile(r"피규어|넨도로이드|피그마|figuarts|반프레스토|룩업|아트토이|"
                                    r"팝마트|다마고치|소프비|스케일|프라이즈|가샤폰", re.I)),
    ("캐릭터", "char", re.compile(r"산리오|시나모롤|쿠로미|마이멜로디|헬로키티|포차코|치이카와|"
                                  r"하치와레|몰랑|젤리캣|미피|스누피|디즈니|스티치|토이스토리|"
                                  r"곰돌이푸|라부부|실바니안|쿠키런|브롤스타즈|지브리|토토로|"
                                  r"피카츄|이브이|미니언즈|해리포터", re.I)),
    ("게임", "game", re.compile(r"닌텐도|스위치|플레이스테이션|플스|PS5|XBOX|스팀덱|메타퀘스트|"
                                r"게임패드|조이콘|아미보|젤다|마리오|레트로\s*게임", re.I)),
    ("PC 기어", "pc", re.compile(r"키보드|마우스|헤드셋|모니터|데스크|키캡|스피커|웹캠|USB\s*허브", re.I)),
    ("취미", "hobby", re.compile(r"다이캐스트|미니카|RC카|보드게임|큐브|퍼즐|나노블록|디오라마|"
                                 r"미니어처|스케일\s*모델", re.I)),
]


def get_json(url, tries=2, timeout=45):
    last = None
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers={"user-agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1.2 * (n + 1))
    print("  ! fail", url, last)
    return None


def norm_text(s):
    s = unicodedata.normalize("NFKC", str(s or ""))
    s = re.sub(r"\[[^\]]*\]|\([^)]*\)$", "", s)
    return re.sub(r"[\s\.,·\-_/]+", "", s).lower()


def group_of(title):
    for name, en, rx in GROUPS:
        if rx.search(title):
            return name, en
    return None, None


def clean_label(title):
    t = unicodedata.normalize("NFKC", str(title or ""))
    t = re.sub(r"\[(일반구매|무료배송|특가|한정|당일발송|국내배송|정품)\]", "", t)
    t = re.sub(r"\s+", " ", t).strip(" -·")
    if len(t) > 46:
        cut = t[:46].rsplit(" ", 1)[0]
        t = cut if len(cut) > 26 else t[:46]
    return t


def load(path, default):
    if os.path.exists(path):
        try:
            return json.load(open(path, encoding="utf-8"))
        except Exception:  # noqa: BLE001
            pass
    return default


def save(path, obj):
    json.dump(obj, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def harvest():
    cur = load(CUR_FILE, {"deals": {}}).get("deals") or {}
    taken = {str((v.get("product") or {}).get("sku")) for v in cur.values() if v.get("ok")}
    data = load(CAND_FILE, {"queries": {}, "candidates": {}})
    cands = data.get("candidates") or {}
    for n, q in enumerate(QUERIES, 1):
        if q in (data.get("queries") or {}):
            continue
        res = get_json(f"{BASE}/api/search?q={urllib.parse.quote(q)}")
        items = (res or {}).get("items") or []
        added = 0
        for it in items:
            iid = str(it.get("id") or "")
            if not iid.startswith("live-"):
                continue
            sku = iid.replace("live-", "")
            title = str(it.get("title") or "")
            if not sku or sku in taken or sku in cands:
                continue
            if (it.get("offerCount") or 0) < 2 or (it.get("now") or 0) < 2000:
                continue
            if BAD.search(title) or "[해외]" in title:
                continue
            g, gen = group_of(title)
            if not g:
                continue
            cands[sku] = {
                "sku": sku, "title": title, "group": g, "group_en": gen,
                "thumb": it.get("thumbUrl") or "", "now": it.get("now") or 0,
                "low": it.get("low") or 0, "high": it.get("high") or 0,
                "avg": it.get("avg") or 0, "offers": it.get("offerCount") or 0,
                "catLabel": it.get("catLabel") or "", "summary": it.get("summary") or "",
                "q": q, "url": it.get("url") or "",
                "small": bool(SMALL.search(title)),
            }
            added += 1
        data.setdefault("queries", {})[q] = {"items": len(items), "added": added,
                                             "at": time.strftime("%Y-%m-%dT%H:%M:%S+09:00")}
        data["candidates"] = cands
        save(CAND_FILE, data)
        print(f"[{n}/{len(QUERIES)}] {q} → {len(items)}개 중 +{added} (누적 {len(cands)})")
    print("후보", len(cands))


def pick_detail(n_target, groups=None):
    """판매처 수·리뷰가 많은 순으로 상세를 확인해 페이지용 데이터로 바꿉니다."""
    cand = (load(CAND_FILE, {}) or {}).get("candidates") or {}
    out = load(OUT_FILE, {"deals": {}}).get("deals") or {}
    hist = load(HIST_FILE, {"skus": {}})
    have = {k for k, v in out.items() if v.get("ok")}
    seen_names = {norm_text(v.get("label")) for v in out.values() if v.get("ok")}
    todo = [c for s, c in cand.items() if s not in have]
    if groups:
        todo = [c for c in todo if c.get("group") in groups]
    todo.sort(key=lambda c: (-(c.get("offers") or 0), -(c.get("now") or 0)))
    ok_n = len(have)
    tried = 0
    for c in todo:
        if ok_n >= n_target:
            break
        if tried >= n_target * 2:
            break
        tried += 1
        nm = norm_text(c["title"])
        if nm in seen_names:
            continue
        det = get_json(f"{BASE}/api/detail?sku={urllib.parse.quote(c['sku'])}", timeout=70)
        malls = []
        for m in (det or {}).get("malls") or []:
            p = m.get("price")
            if not p or p < 500:
                continue
            malls.append({"name": m.get("name") or "", "price": int(p),
                          "delivery": m.get("delivery") or "", "url": m.get("url") or "",
                          "productUrl": m.get("productUrl") or "", "affiliate": m.get("affiliate") or ""})
        uniq, names = [], set()
        for m in sorted(malls, key=lambda x: x["price"]):
            if m["name"] in names:
                continue
            names.add(m["name"])
            uniq.append(m)
        uniq = uniq[:10]
        if len(uniq) < 2:
            out[c["sku"]] = {**c, "ok": False, "reason": "few_malls"}
            continue
        slug = f"{c['group_en']}-{c['sku']}"
        label = clean_label(c["title"])
        out[slug] = {
            "slug": slug, "ok": True, "q": c["q"], "linkq": c["q"],
            "label": label, "group": c["group"], "note": "",
            "product": {
                "sku": c["sku"], "title": c["title"], "catLabel": c.get("catLabel") or "",
                "summary": c.get("summary") or "", "thumb": c.get("thumb") or "",
                "now": c.get("now"), "low": c.get("low"), "high": c.get("high"),
                "avg": c.get("avg"), "offerCount": c.get("offers") or len(uniq),
                "description": (det or {}).get("description") or "",
                "url": c.get("url") or "",
            },
            "malls": uniq,
        }
        seen_names.add(nm)
        ok_n += 1
        # 오늘 가격을 기록(가격 추이·역대 최저가의 원천)
        prices = sorted(m["price"] for m in uniq)
        med = prices[len(prices) // 2]
        rec = hist.setdefault("skus", {}).setdefault(c["sku"], [])
        if not any(r.get("d") == TODAY for r in rec):
            rec.append({"d": TODAY, "low": prices[0], "med": med, "high": prices[-1], "n": len(uniq)})
        save(HIST_FILE, hist)
        save(OUT_FILE, {"fetched_at": time.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "deals": out})
        if ok_n % 20 == 0:
            print(f"  {ok_n}종 완료 (시도 {tried}) · 마지막 {label[:30]}")
    save(OUT_FILE, {"fetched_at": time.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "deals": out})
    print("페이지용 상품", sum(1 for v in out.values() if v.get("ok")), "/ 시도", tried)


IMG_UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
          "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")


def img_alive(url):
    if not url:
        return False
    try:
        req = urllib.request.Request(url, headers={"user-agent": IMG_UA, "referer": BASE + "/"})
        with urllib.request.urlopen(req, timeout=15) as r:
            ok = r.status == 200 and str(r.headers.get("content-type") or "").lower().startswith("image")
            r.read(64)
            return ok
    except Exception:  # noqa: BLE001
        return False


def fix_thumbs():
    data = load(OUT_FILE, {"deals": {}})
    out = data.get("deals") or {}
    fixed = 0
    for slug, v in out.items():
        if not v.get("ok"):
            continue
        p = v.get("product") or {}
        if p.get("thumb_ok"):
            continue
        if img_alive(p.get("thumb")):
            p["thumb_ok"] = True
            v["product"] = p
            continue
        picked = ""
        for m in v.get("malls") or []:
            u = str(m.get("productUrl") or "")
            if not u:
                continue
            alt = og_img(u)
            if alt and img_alive(alt):
                picked = alt
                break
        if picked:
            p["thumb"] = picked
            p["thumb_ok"] = True
            p["thumb_src"] = "mall og:image"
            v["product"] = p
            fixed += 1
        else:
            v["ok"] = False
            v["reason"] = "dead_thumb"
    save(OUT_FILE, {"fetched_at": time.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "deals": out})
    print("사진 대체", fixed, "· 남은", sum(1 for v in out.values() if v.get("ok")))


def og_img(url):
    try:
        req = urllib.request.Request(url, headers={"user-agent": IMG_UA})
        with urllib.request.urlopen(req, timeout=20) as r:
            html = r.read().decode("utf-8", "ignore")
    except Exception:  # noqa: BLE001
        return ""
    m = (re.search(r'property=["\']og:image["\']\s+content=["\']([^"\']+)', html)
         or re.search(r'content=["\']([^"\']+)["\']\s+property=["\']og:image["\']', html))
    return m.group(1) if m else ""


def main():
    args = sys.argv[1:]
    if "--harvest" in args or not args:
        harvest()
    if "--detail" in args:
        i = args.index("--detail")
        n = int(args[i + 1]) if len(args) > i + 1 and args[i + 1].isdigit() else 600
        groups = None
        if "--groups" in args:
            groups = set(args[args.index("--groups") + 1].split(","))
        pick_detail(n, groups)
    if "--thumbs" in args:
        fix_thumbs()


if __name__ == "__main__":
    main()
