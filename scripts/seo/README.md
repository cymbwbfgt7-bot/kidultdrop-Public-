# 동네별 성지 · 최저가 · 중고 3사 · 발매 캘린더 · 꿀팁 · 키덜트존 SEO 랜딩

`https://kidultdrop.com` 본섬에 올라가 있습니다(2026-12-09부터 main).

## 2026-12-23 애드센스 보강 2차 — /guide/ 30편 · 실물 사진 · /changelog/ · 자동 생성 페이지 noindex 확대

`가치가 별로 없는 콘텐츠` 반려 대응 3차: 가이드를 25편 → **30편**으로 늘리고, 운영자 실물 사진(E-E-A-T)과 변경 이력 페이지를 붙이고, 사이트맵에 남은 자동 생성형 페이지(`zone`·`deal`·`used`·`cal`·`theme`·동네 허브)를 추가로 색인에서 덜어냈습니다. **feat/adsense-hardening-1223 브랜치 검수용 — main 반영은 현서 님 확인 후.**

| 항목 | 내용 |
|---|---|
| `/guide/` 30편 | `scripts/seo/gen_guides_30_1223.py` — 신규 5편(`avengers-doomsday-lego`·`lego-genuine-vs-compatible`·`used-direct-trade-safety`·`japan-figure-packing-duty`·`year-end-gift-openrun`) + 허브 30편·카테고리(6/4/10/3/3/4)·about/faq/terms/홈 문구·sitemap |
| 실물 사진·E-E-A-T | `scripts/seo/apply_eeat_photos_1223.py` — `img/guide/real-{starwars-case,marvel-shelf,figure-shelf,gacha-display}.jpg`(EXIF 제거, 750~1000px)을 /about/ 과 가이드 7편에 캡션·운영자 실전 메모와 함께 삽입, 전 30편 끝에 `최종 검수일: 2026-12-23` 블록 |
| `/changelog/` | `scripts/seo/gen_changelog_1223.py` — 2026-12-06~12-23 운영 이력(외부 공개 가능한 내용만). terms 껍데기(CSS·헤더·푸터·AdSense) 재사용, about/faq/terms/privacy/가이드 푸터·본문 연결, sitemap 추가 |
| 색인 정책 확대 | `scripts/seo/thin_noindex.py` + `index_policy.json` — /p/·/spot/(동네 허브 14곳+all+매장 2) 외에 /zone/ 카테고리 6·대표 /deal/ 6·/used/ 5·/cal/ 2·/theme/ 3만 index 유지, 나머지 194장 추가 noindex,follow |
| 사이트맵 | 288 → **100 URL**. 오리지널(가이드 30+허브 1·도구 5·소개/정책/changelog/레이더 7) **43장 = 43.0%** |
| 검증 | `verify_adsense_hardening.py`(10,335검사·0문제), `thin_noindex.py --check`, `qa_verify.py`(31/31), 390px 캡처 `scripts/seo/shoot_adsense_1223.py`(가로 넘침 0·깨진 이미지 0) |

- 다시 돌릴 순서: `gen_guides_30_1223.py` → `apply_eeat_photos_1223.py` → `gen_changelog_1223.py` → `thin_noindex.py` → `verify_adsense_hardening.py` → `scripts/qa_verify.py`.
- `gen_guides_1223.py`(25편 빌더)는 30편 빌더의 선행 단계입니다. `gen_guide.py`(12-17)를 돌리면 12-18 UI 패치와 가이드 편집이 되돌아갑니다.
- 사진 원본: `attachments/2026-12-09/IMG_5209·5217·5213·5214`(승인된 홍보용 4장만). 실명·주소가 보이는 사진은 쓰지 않았습니다.
- 페이지 파일은 `<meta name="robots">` 한 줄만 바뀌고, 접근·내부 검색·링크·제휴 `/go` 기능은 그대로입니다.

## 2026-12-23 애드센스 보강 — /guide/ 25편 · /p/·/spot/ noindex 정책

`가치가 별로 없는 콘텐츠` 반려 대응 2차: 가이드를 10편 → **25편**으로 늘리고, 얇은 자동 생성 상품·매장 페이지는 색인에서 덜어냈습니다. **beta 워크트리 검수용 — main 반영은 현서 님 확인 후.**

| 항목 | 내용 |
|---|---|
| `/guide/` 신규 15편 | `scripts/seo/gen_guides_1223.py` — 기존 10편의 12-18 UI 패치된 HTML 껍데기(CSS·헤더·푸터·AdSense·JSON-LD)를 그대로 복제해 생성. 허브 6개 카테고리(사기 전에·매장·동선·중고·가품·보관·해외·직구·팁·예산) |
| /p/ 색인 정책 | 853장 = index 11(카테고리 허브 9 + 실제 유입 상품 2) · **noindex,follow 842** |
| /spot/ 색인 정책 | 1,087장 = index 61(동네 허브 58 + all + 실제 유입 매장 2) · **noindex,follow 1,026** |
| sitemap | 2,138 → **288 URL** (noindex 1,850건 제거, 신규 가이드 15편 반영) |
| 스크립트 | `scripts/seo/thin_noindex.py`(robots meta 1줄 + sitemap 정리, `--check`/`--dry-run`), `scripts/seo/index_policy.json`(유지 목록·근거), `scripts/seo/verify_adsense_hardening.py`(가이드 25편·robots·sitemap·AdSense·내부 링크 전수 검증) |

- 유지 기준: 실제 유입·클릭이 확인된 `/p/lego-137327560/`·`/p/lego-11913840/`·`/spot/kd_8376137f40/`·`/spot/kd_5cd8c2111c/`(일일 분석 노트 12-15~12-19)와 카테고리·동네 허브. 나머지 개별 상품·매장 페이지는 `noindex,follow`(접근·링크·검색·제휴 `/go` 기능은 그대로).
- 페이지 파일은 `<meta name="robots">` 한 줄만 바뀝니다. 다시 돌릴 순서: `gen_guides_1223.py` → `thin_noindex.py` → `verify_adsense_hardening.py` → `scripts/qa_verify.py`.
- `scripts/seo/gen_guide.py`(12-17 생성기)를 그대로 실행하면 12-18 UI 패치와 25편 편집이 되돌아갑니다. 가이드는 `gen_guides_1223.py`로만 증분 수정하세요.

## 2026-12-17 구글봇·애드센스 대응 — /p/·/spot/ 고유 콘텐츠 보강(`story_1217.py`)

서치콘솔에서 매장·상품 페이지가 '크롤링됨-색인 생성 안 됨'으로 대량 남고, 애드센스 심사에서
템플릿형 얇은 콘텐츠·제휴 브리지 페이지로 읽힐 수 있어 실데이터 기반 해설 문단을 붙였습니다.

| 항목 | 내용 |
|---|---|
| `/p/` 상품 853장 | 판매처 수·무료배송 수·최저/중앙/최고가·최저가 폭(%)·공동 최저·같은 상품군 순위·한 단계 위/아래 대안 가격·카탈로그 미확인 몰·가격 기록 — 실데이터만으로 만든 '구매 해설' 4문단(중간 605자, 최소 300자) + 체크리스트 |
| `/spot/` 매장 1,028장 | 주소·시군구·상권, 좌표로 계산한 최근접 매장 3곳 거리, 영업시간 파싱(영업일 수·쉬는 날·최고/최조 시각), 동일 취급 매장 수(상권·지역), 지도 평점, 주차·전화 확인 안내 — '방문 해설' 5문단 + 체크리스트 |
| 빈 매장 noindex | 영업시간·전화·평점·도로명 주소가 모두 없는 18장은 `noindex,follow` + `sitemap.xml` 제외(색인 측정 대상에서 얇은 페이지만 덜어냄) |
| 홈 초기 HTML | `scripts/seo/gen_home_summary.py` 가 `index.html` 하단(푸터 앞)에 '지금 키덜트드롭에서 비교하는 가격과 매장' 정적 요약(카테고리별 상품 수·최저가, 권역별 매장 수, 판매처가 많은 상품) 삽입 — display:none 아님 |
| 사이트맵 | 2,141 → 2,123 URL |

- 문장은 상품군·가격대·판매처 수·해시(slug)로 문형을 돌려 씁니다. 확인되지 않은 사실(단종·정품·주차 가능 여부)은 단정하지 않고 '확인 방법'으로 안내합니다.
- 다시 만들기: `python3 scripts/seo/gen_pages.py` → `python3 scripts/seo/gen_home_summary.py` → `python3 scripts/seo/verify_bulk.py`
- 검수: 정적 문제 0건 · 렌더 표본 45장(390px 가로 넘침 0·콘솔 에러 0)
- 매장 데이터 정리로 빠진 매장 3곳은 `_redirects` 301, 되살아난 동네(dunsan-seogu·samsan-namgu)의 301 줄은 제거.

## 2026-12-10 키덜트존(/zone/) 75페이지 + 제휴 래핑 반영

| 종류 | 수 | URL |
|---|---|---|
| 키덜트존 허브 | 1 | `/zone/` |
| 키덜트존 카테고리 | 12 | `/zone/{figure·gacha·chiikawa·lego·card·doll·goods·book·sylvanian·game·decor·pc}/` |
| 자랑 글 | 62 | `/zone/{글ID}/` (예: `/zone/gal-5214/`) |
| 사이트맵 | 2,038 URL | `/sitemap.xml` |

- 저장소는 화면과 같은 Supabase `site_events`(`gallery_post`·`gallery_photo`·`gallery_like`)입니다.
  `scripts/seo/fetch_zone.py` 가 글·좋아요를 읽어 `seo_preview/seo-zone.json` 으로 저장하고, 글에 연결된 상품의
  지금 최저가는 라이브 `/api/detail`(live-* SKU)·`/api/search`(그 외)로 확인해 같이 적습니다.
  확인 결과는 `.scratch/zone/tagcache.json` 에 남겨 다시 만들 때 새로 부르지 않습니다(`--refresh` 로 갱신).
- 문구: **키덜트 전용 소셜미디어 · 덕질 SNS · 피규어 장식장 자랑 · 레고·가챠 컬렉션 공유** 를 title·description·h1·본문에
  자연스럽게 넣었습니다. 구조화 데이터는 허브 `CollectionPage`+`FAQPage`, 카테고리 `CollectionPage`+`ItemList`,
  글 `SocialMediaPosting`(작성자·사진·좋아요 수)입니다.
- 진입 링크는 본섬 키덜트존 딥링크 `/?gal=1`(글은 `/?gal={글ID}`)입니다. 모든 SEO 페이지 상단 내비·모바일 탭·푸터에 `/zone/` 이 들어갑니다.
- 검수: `python3 scripts/seo/verify_zone.py` (정적 + 390px 렌더·스크린샷 `shots/seo/zone-*`)

### 제휴·외부링크 (2026-12-10)

- `scripts/seo/seo_aff.py` 가 본섭 `api/_affiliate.js` 와 같은 규칙으로 밖으로 나가는 링크를 정리합니다.
  - **11번가 직결 → `lpweb.kr/click.php?m=11st&a=A100711201&…`** (승인 몰인데 직결이면 수수료 0원)
  - **에누리·다나와 링크는 정적 페이지에서 빼고** 판매처 줄에서 제외
- 정적 HTML 재생성 후 확인: `/p/` 853장 중 11번가 직결 0건 · `m=11st` 래핑 695건 · 에누리/다나와 링크 0건.

### 삭제된 페이지 301

매장 데이터가 951곳으로 정리되면서 동네·매장 페이지 22장이 빠졌습니다. `_redirects` 로 상위 페이지에 301 합니다
(`/spot/{동네}/` → `/spot/`, 홍대 매장 2곳 → `/spot/hongdae/`).

## 2026-12-09 확장 (상품 844 · 매장 1,023)

| 종류 | 수 | URL |
|---|---|---|
| 상품 페이지(큐레이션) | 46 | `/deal/{slug}/` |
| 상품 페이지(대량) | 844 | `/p/{상품군}-{SKU}/` |
| 매장 페이지(개별) | 1,023 | `/spot/{매장ID}/` |
| 매장 전체 목록 | 1 | `/spot/all/` |
| 사이트맵 | 2,048 URL | `/sitemap.xml` |

- 대량 상품은 `scripts/seo/fetch_bulk_deals.py` 가 라이브 `/api/search`(검색어 194개)로 후보 2,442종을 모으고,
  `/api/detail` 로 판매처 2곳 이상 실제 가격이 잡히는 것만 골라 만듭니다. 패션·잡화·식품 제목과
  레고 호환품은 뻐집니다(`gen_bulk.SKIP`).
- 매장 페이지는 `data/stores.json` 1,029곳에서 주소·전화가 같은 중복 6건을 합친 1,023곳입니다.
- 가격 추이: 에누리가 과거 가격을 공개하지 않아 `data/seo_price_history.json` 에 날짜별 최저가를 쌓습니다.
  2일치 이상이면 선 그래프가 그려지고, 하루치뿐이면 "기록을 쌓는 중"으로 적습니다(하루치에 '역대 최저가' 표기 안 함).
- 검수: `python3 scripts/seo/verify_bulk.py` (정적 검사 + 390px 표본 렌더, `--all` 이면 전수)

## 만들어진 것 (2026-12-08 4갈래 확장)

| 종류 | 수 | URL |
|---|---|---|
| 동네별 성지 | 76 | `/spot/{slug}/` |
| 동네 허브 | 1 | `/spot/` |
| 인기제품 최저가 | 46 | `/deal/{slug}/` |
| 제품 허브 | 1 | `/deal/` |
| 중고 3사 시세 | 30 | `/used/{slug}/` |
| 중고 허브 | 1 | `/used/` |
| 신제품 캘린더(월별) | 7 | `/cal/{YYYY-MM}/` |
| 신제품 캘린더(시리즈) | 7 | `/cal/{lego·gundam·gacha·kuji·figure·card·game}/` |
| 캘린더 허브 | 1 | `/cal/` |
| 실전 꿀팁 | 8 | `/theme/{slug}/` |
| 꿀팁 허브 | 1 | `/theme/` |
| 사이트맵 | 180 URL | `/sitemap.xml` |

- 매장 데이터: `data/stores.json` 1,029곳 → 같은 매장 중복 6건 합쳐 **1,023곳**. 매장 5곳 이상인
  동네 76곳을 페이지로 만들었습니다(기존 손글 원고 30곳 + 실데이터 자동 원고 46곳).
- 한 매장이 여러 장르를 같이 팔면 `cats` 배열(예: `["figure","gacha","kuji"]`)로 적어 두고,
  지도 장르 필터·동네 페이지 집계·배지·테마 페이지가 모두 이 배열을 읽습니다.
- 가격 데이터: 라이브 `https://kidultdrop.com/api/search` + `/api/detail` 스냅샷(`seo_preview/seo-deals.json`).
  판매처 2곳 이상인 상품만 페이지로 만듭니다(46종).
- 중고 데이터: 라이브 `/api/used`(당근마켓·중고나라·번개장터) 스냅샷(`seo_preview/seo-used.json`).
  검색어에 모델번호가 있으면 제목에 그 번호가 있는 매물만 시세로 쓰고, 정확 매물이 3건 미만이면
  `loose`로 표시해 페이지를 만들지 않습니다. 표본 5건 미만도 제외합니다(30종).
- 캘린더: `data/calendar.json` 485건 + 사전예약 50건. 월별 7개(2026-12~2027-06)와 시리즈 7개.
- 모든 글·표는 정적 HTML(서버사이드 렌더). JS 없이 본문·목록·가격이 그대로 읽힙니다.

## 디자인 (2026-12-08 화이트 커머스 리디자인)

본섭 `index.html`의 실제 CSS(2026.12 화이트 커머스 레이어)에서 값을 그대로 가져옵니다.
`scripts/seo/seo_style.py`가 유일한 스타일 출처이고, 값을 바꿀 때는 **본섭을 먼저 보고 같은 숫자로** 맞춥니다.

| 항목 | 값 (본섭과 동일) |
|---|---|
| 배경/타일/칩 | `#ffffff` / `#f5f6f8` / `#f2f4f6` |
| 라인 | `#f0f1f3` |
| 글자 | 잉크 `#191f28` · 보조 `#3f4a57` · 약한 `#64707d` |
| 포인트 | 세일/최저 `#f04452`, 무료배송 `#15803d`, 평점 `#b45309` |
| 폰트 | `Pretendard Variable` (본섭과 같은 jsdelivr CDN), `letter-spacing -.02em`, tabular-nums |
| 워드마크 | 20px / 900 / -.04em, 점 `#f04452` |
| 제목 | h1 20px·800, h2 16px·800·-.04em |
| 본문 | 13.5px / 500 / 1.78 |
| 카드 | 배경 `#f5f6f8`, radius 14, padding 13px 14px, 무테두리 |
| 가격 | 23px / 800 / -.035em |
| 판매처·플랫폼 줄 | 이름 12.5px·700 / 배송 10.5px / 가격 13px·800, **1위 행은 검정 반전**(`mall-row.best`) |
| 버튼 | 52px, radius 10, 15.5px / 800, 검정(`btn-cta`) |
| 통계 | 3칸 1px 라인 분할, 숫자 15px·800 / 라벨 10px·600 |

- 상단에 줄글을 두지 않습니다: **핵심 숫자 → 1줄 요약 → 바로 매장·판매처·매물·일정 리스트**.
- 가격은 본섭과 같은 **배송비 포함 총액** 기준으로 순위를 매기고, 각 줄에 `상품가 + 배송비`를 나눠 적습니다.
- 상품 사진은 생성 전에 생사(200/이미지)를 확인하고 `scripts/seo/thumb-cache.json`에 캐시합니다.
  대표 사진이 404면 `fetch_deals.py --thumbs`가 같은 상품의 다른 판매처 사진이나 에누리 `og:image`로
  바꿉니다. 캘린더 사진도 같은 캐시를 쓰고, 죽은 URL은 같은 크기의 빈 타일(`.ph`)로 대체합니다.
- 중고 페이지는 매물 사진을 쓰지 않습니다(중고 매물 사진은 수시로 내려가 깨진 이미지가 됩니다).

## 파일

```
seo_preview/
  spot/{slug}/index.html      동네 페이지 76개 + 허브
  deal/{slug}/index.html      제품 페이지 46개 + 허브
  used/{slug}/index.html      중고 시세 30개 + 허브
  cal/{YYYY-MM}/, cal/{시리즈}/index.html  캘린더 14개 + 허브
  theme/{slug}/index.html     꿀팁 8개 + 허브
  zone/{카테고리}/, zone/{글}/index.html  키덜트존 75개(허브·카테고리 12·글 62)
  seo-zone.json               키덜트존 게시물·연결 상품 가격 스냅샷
  sitemap.xml                 배포용 사이트맵(180 URL)
  manifest.json               페이지·매장·가격·중고·캘린더 요약(검증용)
  seo-deals.json              신품 가격 스냅샷
  seo-used.json               중고 3사 스냅샷
scripts/seo/
  keywords.json               최저가 페이지 제품 키워드
  used_keywords.json          중고 시세 페이지 검색어
  zone_content.py             손글 원고 30곳
  zone_auto.py                나머지 동네 자동 원고(실데이터 기반)
  fetch_zone.py               키덜트존 게시물·연결 상품 최저가 수집
  gen_zone.py                 /zone/ 허브·카테고리·글 페이지 생성
  seo_aff.py                  11번가 링크프라이스 래핑·에누리/다나와 차단
  verify_zone.py              키덜트존 정적 검수 + 390px 렌더
  fetch_deals.py              신품 가격 스냅샷 수집
  fetch_used.py               중고 3사 스냅샷 수집
  gen_pages.py                성지·최저가 페이지 + 사이트맵 생성(진입점)
  gen_extra.py                중고·캘린더·꿀팁 생성
  seo_style.py                스타일(본섭 CSS 토큰 그대로)
  verify_pages.py             정적 검수(메타·JSON-LD·링크·데이터 일치)
  local_check.py              로컬 서버 + Chromium 전수 검사(200·390px 넘침·콘솔)
  live_check.py               베타 URL 실접속 검수 + 스크린샷
  shoot390.py                 390px 스크린샷
shots/seo/                    검증 스크린샷(used-*, cal-*, theme-*, spot-*, deal-*)
```

## 다시 만들기

```bash
cd work/brickdrop
python3 scripts/seo/fetch_deals.py     # 신품 가격(하루 한 번 권장)
python3 scripts/seo/fetch_used.py      # 중고 3사(하루 한 번 권장)
python3 scripts/seo/fetch_bulk_deals.py --harvest        # 대량 후보(검색어 194개)
python3 scripts/seo/fetch_bulk_deals.py --detail 900     # 판매처 확인(하루 한 번 권장)
python3 scripts/seo/fetch_zone.py      # 키덜트존 게시물·상품 최저가(하루 한 번 권장)
python3 scripts/seo/gen_pages.py       # 전체 페이지(키덜트존 포함) + sitemap 재생성
python3 scripts/seo/verify_bulk.py     # 정적 검사 + 390px 표본 렌더
python3 scripts/seo/verify_zone.py     # 키덜트존 정적 + 390px 렌더
LD_LIBRARY_PATH=/workspace/.kdlibs/root/usr/lib/x86_64-linux-gnu \
FONTCONFIG_FILE=/workspace/fontsconf/fonts.conf python3 scripts/seo/local_check.py
```

## 배포

```bash
cd work/brickdrop
python3 scripts/seo/gen_pages.py
rm -rf p && cp -r seo_preview/p ./p
rm -rf spot deal used cal theme zone
cp -r seo_preview/spot ./spot && cp -r seo_preview/deal ./deal \
  && cp -r seo_preview/used ./used && cp -r seo_preview/cal ./cal \
  && cp -r seo_preview/theme ./theme && cp -r seo_preview/zone ./zone \
  && cp seo_preview/sitemap.xml ./sitemap.xml
git add p spot deal used cal theme zone sitemap.xml _redirects scripts/seo data/seo_price_history.json data/seo_catalog.json
git commit -m "feat(seo): 상품 844종·매장 1,023곳 개별 페이지 + 사이트맵 2,048 URL"
git pull --rebase origin main && git push origin HEAD:main
```

- `index.html`·`vercel.json` 은 다른 작업이 함께 고치므로 이 파이프라인에서 건드리지 않습니다.
- `seo_preview/` 는 .gitignore 대상(미리보기 폴더)이라 커밋되지 않습니다.
- 배포 후 `https://kidultdrop.com/sitemap.xml` 과 표본 페이지를 직접 확인합니다
  (Cloudflare Pages는 없는 경로도 200+index.html로 돌려주므로 크기·title로 진짜 페이지인지 판별).

## 딥링크

| 페이지 | 버튼 | 링크 |
|---|---|---|
| `/spot/{동네}/` | 검정 CTA `키덜트드롭 {동네} 지도로 보기` | `/?beta=map&tab=map&area={시도}&zone={동네}` |
| `/spot/{동네}/` | 매장 이름 | `/?beta=map&store={storeId}` |
| `/deal/{제품}/` | `실시간 최저가 보기` | `/?q={검색어}&sort=low&sku={skuid}` |
| `/used/{품목}/` | `중고 3사 매물 바로 보기`·매물 줄 | `/?used={매물id}&kw={검색어}` |
| `/cal/{월·시리즈}/` | `일정` | `/?cal={검색어 또는 제목}` |
| `/cal/` | 사전예약 | 제휴 판매처 링크(`rel="nofollow sponsored"`) |
| `/zone/` | 자랑하기 | `/?gal=1` (키덜트존 열기) |
| `/zone/{글}/` | 열기 · 사진 속 상품 | `/?gal={글ID}` · 판매처 제휴 링크(`nofollow sponsored`) |

- `index.html`(beta)이 `tab=map`·`zone`·`area`·`used`·`cal`을 읽어 해당 화면을 엽니다.
- 딥링크 진입(`?q=`·`sort`·`sku`·`beta`·`used`·`cal`)에는 웰컴 안내 모달을 띄우지 않습니다.

## 검증 결과 (2026-12-08)

- 정적 검수: 페이지 **179개**, 사이트맵 180 URL, **문제 0건**
  (title·description·canonical·OG·JSON-LD·Breadcrumb·FAQ·내부링크·매장 수·가격 정렬·중고 플랫폼 정렬·캘린더 건수)
- 로컬 Chromium(390px): URL 181개 200, 내부 링크 1,861개 200, 가로 넘침 0, 콘솔 에러 0, 깨진 이미지 0
- 스크린샷: `shots/seo/used-*.png`, `cal-*.png`, `theme-*.png`, `spot-*.png`, `deal-*.png` 직접 확인

## 남은 것 / 한계

- 가격·중고 시세는 **2026-12-08 스냅샷**입니다. 페이지 상단에 확인 시각을 적었고, 실시간 값은 CTA로 연결했습니다.
- `자석축 키보드`, `MG/PG 건프라`는 라이브 API에서 판매처 2곳 이상이 잡히지 않아 최저가 페이지를 만들지
  않았습니다(얇은 페이지 방지). 아크릴 진열장·실바니안 아기·SD 건담은 추가했습니다.
- `닌텐도 스위치 2`, `플레이스테이션 5`, `아이패드`, `에어팟 프로` 중고 검색은 본체·게임·주변기기가 섞여
  시세로 쓰기 어려워 뺐습니다. `레고 31378`도 정확 매물이 3건 미만이라 제외했습니다.
- `index.html`·`functions/`·`api/`는 손대지 않았습니다(다른 작업이 수정 중). 그래서 앱 홈에서 이 페이지로
  가는 링크는 아직 없습니다.
- 본섭 반영 시에는 `spot/`·`deal/`·`used/`·`cal/`·`theme/`·`sitemap.xml` 복사 + main push +
  서치콘솔·네이버 서치어드바이저 사이트맵 재제출이 필요합니다.

## 2026-12-09 추가 — 공유 미리보기(OG)·구조화 데이터·IndexNow

### 공유 미리보기 (동적 OG)
- `page_shell(og_img=...)` 의 기본 이미지를 `img/og-default.png`(1200×630 브랜드 배너)로 바꿨습니다.
  배너 원본은 `downloads/kidultdrop-flyer-v4-wide.png` (생성: `work/kd_flyer3/make_wide_v4.py`).
- **버그 수정**: 상품 사진처럼 절대 URL 인 값을 `SITE + og_img` 로 이어 붙여
  `https://kidultdrop.comhttps://image.enuri.info/…` 라는 깨진 `og:image` 가 나가던 것을 `abs_url()` 로 고쳤습니다.
- `/p/{상품}/` 은 **상품명 + 최저가 + 실제 상품 사진**(`og:title`·`og:description`·`og:image`),
  `/spot/{매장}/` 은 **매장명 + 동네/품목 + 주소·영업시간**이 OG에 들어갑니다.
- 기본 배너에는 `og:image:width/height`(1200×630)를 함께 넣고, `og:image:alt` 도 붙였습니다.

### 구조화 데이터 (JSON-LD)
- 상품: `Product` + `AggregateOffer`(KRW·lowPrice·highPrice·offerCount·availability) + `sku`·`category`·`url`.
- **2026-12-09 GSC 지적(판매자 목록 192건·제품 스니펫 559건) 대응**:
  - `image` 는 상품 사진이 죽었으면 `img/og-default.png` 로 대체해 **항상** 넣습니다(누락 0건).
  - `description` 은 페이지에 보이는 값(규격·판매처 수·배송비 포함 최저/최고가·가격 확인 시각)으로 만듭니다.
    에누리 안내문('가격비교 사이트 에누리에서…')은 상품 설명이 아니라서 버립니다.
  - `brand` 는 catLabel 앞머리 → `data/seo_catalog.json` → 상품명 앞머리(영문 브랜드) 순으로만 뽑고,
    `mpn` 은 상품명 괄호 안 모델·세트 번호를 씁니다. 표기가 없는 상품은 비워 둡니다(지어내지 않음). 814/890 보강.
  - `AggregateOffer.seller`(키덜트드롭)는 뺐습니다 — 직접 파는 상품이 아니라 판매처 가격을 모은 페이지입니다.
  - **중고(/used/) 매물은 `Product`+`Offer`(판매자 목록)로 표시하지 않습니다.** 개인 간 거래라 반품·배송 조건과
    매물 사진을 보증할 수 없어, GSC가 요구하는 `image`·`hasMerchantReturnPolicy`·`shippingDetails`를
    사실대로 채울 수 없습니다. 대신 매물 목록은 이름·앱 링크만 가진 `ItemList` 로 적습니다.
  - `review`/`aggregateRating` 은 넣지 않습니다. 구글 가이드가 **다른 사이트의 리뷰·평점 집계를 금지**하고
    ('Don't aggregate reviews or ratings from other websites'), 평점이 페이지에 보여야 하는데
    키덜트드롭 자체 리뷰가 아직 없습니다(에누리 리뷰 수만 있음).
- 검수: `python3 scripts/seo/verify_meta.py` — OG·JSON-LD 전수(2,056페이지) 검사,
  모든 `Product`(ItemList 중첩 포함)의 `name`·`image`·`description`·`offers`·판매자 목록 필수값까지 확인. **문제 0건**.
- 매장: `LocalBusiness`(name·address·telephone·geo·`openingHoursSpecification`·areaServed).
  영업시간 글자(`매일 10:00~21:00`, `월 10:00~20:30 · 화 …`)를 요일별 스펙으로 바꾸고,
  `월 휴무`처럼 시간이 없는 값은 넣지 않습니다(1,023곳 중 415곳이 스펙 보유, 나머지는 영업시간 미확인·휴무 표기).
- 검수: `python3 scripts/seo/verify_meta.py` — OG·JSON-LD 전수(2,056페이지) 검사, **문제 0건**.

### IndexNow (네이버·빙 즉시 색인)
- 키 파일: 저장소 루트 `9310b372f7fb69a0dd1710c62e625adf.txt` → `https://kidultdrop.com/9310b372f7fb69a0dd1710c62e625adf.txt`
- 제출: `scripts/ping_indexnow.sh` (sitemap.xml 의 URL 을 500개씩 `https://api.indexnow.org/indexnow` 로 전송)
  - `scripts/ping_indexnow.sh --dry-run` / `--limit 50` / `--url <URL>` (여러 번) / `--endpoint`
