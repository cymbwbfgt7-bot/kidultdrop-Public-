# 동네별 성지 · 인기제품 최저가 SEO 랜딩 (승인 대기본)

`https://kidultdrop.com` 본섭에는 **아직 올리지 않았습니다.** 사용자 승인 전까지는 이 폴더
(`work/brickdrop/seo_preview/`, `.gitignore`에 등록됨)에만 있습니다.

## 만들어진 것

| 종류 | 수 | URL |
|---|---|---|
| 동네별 성지 | 30 | `/spot/{slug}/` |
| 동네 허브 | 1 | `/spot/` |
| 인기제품 최저가 | 42 | `/deal/{slug}/` |
| 제품 허브 | 1 | `/deal/` |
| 사이트맵 | 75 URL | `seo_preview/sitemap.xml` |

- 매장 데이터: `data/stores.json` 1,014곳 → 같은 매장 중복 등록 6건을 합쳐 **1,008곳**.
  이 중 30개 동네 **485곳**을 페이지에 실었습니다(동네당 6~40곳).
- 가격 데이터: 라이브 `https://kidultdrop.com/api/search` + `/api/detail`에서 2026-12-08 13:01에 받은
  실제 판매처 가격(`seo_preview/seo-deals.json`). 판매처가 2곳 이상인 상품만 페이지로 만들었습니다.
- 모든 글·표는 정적 HTML(서버사이드 렌더)입니다. JS 없이도 본문·표·가격이 그대로 읽힙니다.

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
  zone_content.py             동네별 원고(지역 성격·동선·주의점·FAQ)
  fetch_deals.py              가격 스냅샷 수집(라이브 API)
  gen_pages.py                페이지·사이트맵 생성
  verify_pages.py             정적 검수(메타·JSON-LD·링크·매장 매칭·가격 정렬)
  local_check.py              로컬 서버 + Chromium 전수 검사(200·390px 넘침·콘솔)
  preview_env.py              미리보기 환경(seo_preview를 사이트 루트로 서빙)
  shoot_preview.py            스크린샷
shots/seo/                    검증 스크린샷
```

## 다시 만들기

```bash
cd work/brickdrop
python3 scripts/seo/fetch_deals.py     # 가격 새로 받기(라이브 API, 하루 한 번 권장)
python3 scripts/seo/gen_pages.py       # 페이지 + sitemap 재생성
python3 scripts/seo/verify_pages.py    # 정적 검수
LD_LIBRARY_PATH=/workspace/.kdlibs/root/usr/lib/x86_64-linux-gnu \
FONTCONFIG_FILE=/workspace/fontsconf/fonts.conf python3 scripts/seo/local_check.py
```

## 배포 (사용자 승인 후에만)

```bash
cd work/brickdrop
# 1) 페이지 복사
cp -r seo_preview/spot seo_preview/deal .
# 2) 사이트맵 교체(기존 "/" 항목 포함 75 URL 버전)
cp seo_preview/sitemap.xml sitemap.xml
# 3) 배포
git add spot deal sitemap.xml && git commit -m "feat(seo): 동네별 성지 30곳·인기제품 최저가 42종 정적 랜딩 + sitemap 75 URL"
git pull --rebase && git push     # Cloudflare Pages 자동 배포
```

배포 후 확인: `https://kidultdrop.com/spot/hongdae/`, `/deal/lego-42213/`, `/sitemap.xml`,
그리고 서치콘솔·네이버 서치어드바이저에서 sitemap 재제출.

## 검증 결과(2026-12-08, 로컬 127.0.0.1)

- 정적 검수: 페이지 74개, **문제 0건** (title·description·canonical·OG·JSON-LD·내부링크·매장 수·가격 정렬)
- 브라우저 검수: URL 75개 HTTP 200, 내부 링크 602개 200, 390px 가로 넘침 0, 콘솔 에러 0, 깨진 이미지 0
- 스크린샷: `shots/seo/*.png`

## 남은 것 / 한계

- 가격은 **2026-12-08 13:01 스냅샷**입니다. 페이지 상단에 확인 시각을 적어 두었고, 실시간 값은 CTA(`/?q=`)로 연결했습니다. 주기적으로 `fetch_deals.py`를 다시 돌리면 갱신됩니다.
- 팝마트·스컬판다·크라이베이비·히로노·몰리·가나디·탑로더 등은 라이브 API에서 **판매처가 1곳 이하**로만 잡혀 페이지를 만들지 않았습니다(얇은 페이지 방지). 판매처가 늘면 `keywords.json`에 그대로 다시 넣으면 됩니다.
- `index.html`·`api/search.js`·`api/detail.js`는 손대지 않았습니다(다른 작업과 충돌 방지). 그래서 앱 홈에서 이 페이지로 가는 링크는 아직 없고, 검색 유입은 사이트맵 기준으로만 잡힙니다. 승인 후 홈 하단에 링크 한 줄을 넣으면 색인·내부 링크가 더 좋아집니다.
