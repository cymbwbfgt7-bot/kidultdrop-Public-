# 동네별 성지 · 인기제품 최저가 SEO 랜딩 (베타 프리뷰 배포본)

`https://kidultdrop.com` **본섭(main)에는 아직 올리지 않았습니다.** 지금은 베타 프리뷰
(`beta` 브랜치 → `https://beta.kidultdrop.pages.dev`)에만 올라가 있습니다.

## 만들어진 것

| 종류 | 수 | URL |
|---|---|---|
| 동네별 성지 | 30 | `/spot/{slug}/` |
| 동네 허브 | 1 | `/spot/` |
| 인기제품 최저가 | 42 | `/deal/{slug}/` |
| 제품 허브 | 1 | `/deal/` |
| 사이트맵 | 75 URL | `/sitemap.xml` |

- 매장 데이터: `data/stores.json` 1,029곳 → 같은 매장 중복 6건 합쳐 **1,023곳**, 그중 30개 동네 **500곳**.
- 한 매장이 여러 장르를 같이 팔면 `cats` 배열(예: `["figure","gacha","kuji"]`)로 적어 두고, 지도 장르 필터·동네 페이지 집계·배지가 모두 이 배열을 읽습니다(2026-12-08 추가).
- 가격 데이터: 라이브 `https://kidultdrop.com/api/search` + `/api/detail`에서 2026-12-08 13:01에 받은
  실제 판매처 가격(`seo_preview/seo-deals.json`). 판매처 2곳 이상인 상품만 페이지로 만듭니다.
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
| 카드 | 배경 `#f5f6f8`, radius 14, padding 13px 14px, 무테두리 (`mall-row`·`kdc-title` 톤) |
| 가격 | 23px / 800 / -.035em (상세 `detail-price`) |
| 판매처 줄 | 이름 12.5px·700 / 배송 10.5px / 가격 13px·800, **1위 행은 검정 반전**(`mall-row.best`) |
| 버튼 | 52px, radius 10, 15.5px / 800, 검정(`btn-cta`) |
| 통계 | 3칸 1px 라인 분할(`adp-metrics`), 숫자 15px·800 / 라벨 10px·600 |

- 상단에 줄글을 두지 않습니다: **핵심 숫자 → 1줄 요약 → 바로 매장/판매처 리스트**.
- 가격은 본섭과 같은 **배송비 포함 총액** 기준으로 순위를 매기고, 각 줄에 `상품가 + 배송비`를 나눠 적습니다.
- 상품 사진은 생성 전에 생사(200/이미지)를 확인하고 `scripts/seo/thumb-cache.json`에 캐시합니다.
  대표 사진이 404면 `fetch_deals.py --thumbs`가 같은 상품의 다른 판매처 사진(11번가·G마켓·쿠팡)이나
  에누리 카탈로그 `og:image`로 바꿔 **42종 전부 사진 100%**를 유지합니다(2026-12-08 76345·31378·HG에어리얼 등 6종).
  그래도 사진이 없으면 같은 크기의 빈 타일(`.ph`)을 넣어 줄맞춤이 틀어지지 않습니다.

## 파일

```
seo_preview/
  spot/{slug}/index.html      동네 페이지 30개
  spot/index.html             동네 허브
  deal/{slug}/index.html      제품 페이지 42개
  deal/index.html             제품 허브
  sitemap.xml                 배포용 사이트맵(75 URL)
  manifest.json               페이지·매장·가격 요약(검증용)
  seo-deals.json              가격 스냅샷
scripts/seo/
  keywords.json               제품 키워드 정의
  zone_content.py             동네별 원고
  fetch_deals.py              가격 스냅샷 수집(라이브 API)
  gen_pages.py                페이지·사이트맵 생성
  seo_style.py                스타일(본섭 CSS 토큰 그대로)
  verify_pages.py             정적 검수(메타·JSON-LD·링크·매장 매칭·가격 정렬)
  local_check.py              로컬 서버 + Chromium 전수 검사(200·390px 넘침·콘솔)
  beta_check.py               베타 URL 실접속 검수 + 스크린샷
  shoot390.py                 390px 스크린샷
  preview_env.py              미리보기 환경(seo_preview를 사이트 루트로 서빙)
shots/seo/                    검증 스크린샷(beta-*.png = 베타 실접속)
```

## 다시 만들기

```bash
cd work/brickdrop
python3 scripts/seo/fetch_deals.py     # 가격 새로 받기(라이브 API, 하루 한 번 권장)
python3 scripts/seo/fetch_deals.py --thumbs   # 대표 사진이 404인 상품만 다른 판매처 사진으로 교체
python3 scripts/seo/gen_pages.py       # 페이지 + sitemap 재생성
python3 scripts/seo/verify_pages.py    # 정적 검수
LD_LIBRARY_PATH=/workspace/.kdlibs/root/usr/lib/x86_64-linux-gnu \
FONTCONFIG_FILE=/workspace/fontsconf/fonts.conf python3 scripts/seo/local_check.py
LD_LIBRARY_PATH=/workspace/.kdlibs/root/usr/lib/x86_64-linux-gnu \
FONTCONFIG_FILE=/workspace/fontsconf/fonts.conf python3 scripts/seo/live_check.py   # 베타 실접속
python3 scripts/seo/shoot390.py        # 390px 스크린샷
```

## 배포 — 베타 프리뷰 (main 금지)

```bash
cd work/brickdrop
git checkout -B beta origin/main          # beta 브랜치는 main에서 따로 관리
cp -r seo_preview/spot ./spot             # 없으면 새로 복사
cp -r seo_preview/deal ./deal
cp seo_preview/sitemap.xml ./sitemap.xml
git add spot deal sitemap.xml scripts/seo && git commit -m "feat(seo/beta): …"
git push origin beta                      # Cloudflare Pages 프리뷰 빌드
```

- 프리뷰 주소: `https://beta.kidultdrop.pages.dev/spot/hongdae/` (브랜치 이름이 서브도메인이 됩니다)
- 확인: `python3 scripts/seo/beta_check.py`
- **`main`에는 push하지 않습니다.** 본섭 반영은 사용자가 베타를 보고 승인한 뒤에만.

## 지도 · 최저가 딥링크 (2026-12-08 추가)

| 페이지 | 버튼 | 링크 |
|---|---|---|
| `/spot/{동네}/` | 요약 카드 아래 **검정 CTA** `키덜트드롭 {동네} 지도로 보기` + 상단 헤더 `{동네} 지도` | `/?beta=map&tab=map&area={시도}&zone={동네}` |
| `/spot/` | **검정 CTA** `키덜트드롭 전체 지도로 보기` | `/?beta=map&tab=map` |
| `/deal/{제품}/` | `실시간 최저가 보기` | `/?q={검색어}&sort=low&sku={skuid}` |

- `index.html`(beta)이 `tab=map`·`zone`·`area`를 읽어 지도 탭을 열고 그 동네만 골라 줌인합니다(기존 `?beta=map`은 그대로).
- `?sort=low`는 낮은가격순, `?sku=`는 검색 결과가 도착하는 대로 그 상품 상세 모달을 엽니다(없으면 정렬된 목록).
- 딥링크 진입(`?q=`·`sort`·`sku`·`beta` 등)에는 웰컴 안내 모달을 띄우지 않습니다.

## 검증 결과 (2026-12-08)

- 정적 검수: 페이지 74개, **문제 0건** (title·description·canonical·OG·JSON-LD·내부링크·매장 수·가격 정렬)
- 지도 딥링크: `/spot/hongdae/` CTA 클릭 → 지도 탭 + `서울`·`홍대·연남·합정` 필터, 그 동네 매장만 표시(베타 실접속 확인)
- 최저가 CTA: `/deal/lego-76345/` → 낮은가격순 + 그 상품 상세(59,580원·9곳)가 바로 열림
- 허브: `/deal/` 42장 사진 100%, 1열 리스트(빈칸 0) / `/spot/` 2열 마지막 홀수 카드는 한 줄로 펼침
- 로컬 Chromium: URL 75개 200, 내부 링크 603개 200, 390px 가로 넘침 0, 콘솔 에러 0, 깨진 이미지 0
- 베타 실접속: `/spot/hongdae/`·`/deal/lego-42213/`·`/spot/`·`/deal/` 200, 이미지 정상, 넘침 0, 4xx 리소스 0
- 스크린샷: `shots/seo/beta-*.png`(베타), `shots/seo/spot-hongdae-390.png` 등(로컬)

## 남은 것 / 한계

- 가격은 **2026-12-08 13:01 스냅샷**입니다. 페이지 상단에 확인 시각을 적었고, 실시간 값은 CTA(`/?q=`)로 연결했습니다.
- 팝마트·스컬판다·크라이베이비 등은 라이브 API에서 판매처가 1곳 이하로만 잡혀 페이지를 만들지 않았습니다(얇은 페이지 방지).
- `index.html`·`api/*.js`는 손대지 않았습니다. 그래서 앱 홈에서 이 페이지로 가는 링크는 아직 없습니다.
- 본섭 반영 시에는 `spot/`·`deal/`·`sitemap.xml` 복사 + main push + 서치콘솔·네이버 서치어드바이저 사이트맵 재제출이 필요합니다.
