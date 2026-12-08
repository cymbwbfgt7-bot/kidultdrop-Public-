# 공유 · 딥링크 · 미리보기(og) — 베타 반영본

`beta` 브랜치(= `https://beta.kidultdrop.pages.dev`)에만 올라간 상태입니다. **`main`(본섭)에는 아직 올리지 않았습니다.**
(원본 시안: `work/brickdrop-share-preview/` · 병합 메모: 그 폴더의 `PATCH-NOTES.md`)

## 무엇이 들어왔나

| # | 내용 | 위치 |
|---|---|---|
| 1 | 상품 상세(신품)·중고 3사 시세 모달 **헤더 공유 아이콘** | `index.html` — `.modal-head-actions` |
| 2 | 지도 **매장 상세 카드 공유 아이콘** | `index.html` — `detailHtml()` 의 `.kdmd-share` |
| 3 | 발매 캘린더 **카드 공유 아이콘 + 카드 탭 → 발매 일정 시트** | `index.html` — `kdCalCardHtml()`, `kdCalSheetOpen()` |
| 4 | 모바일 `navigator.share` / PC·미지원 브라우저는 **공유 시트** | `kdShare()` · `#kdShareSheet` |
| 5 | 딥링크 `?q=` `?used=` `?store=` `?cal=` — 그 상품/매물/매장/일정이 **바로 열림** | `kdOpenSharedProduct/Used/Store/Cal` |
| 6 | 공유 링크마다 `og:title`·`og:description`·`og:image` 를 그 대상으로 바꿔 내려주는 서버 로직 | `functions/_og.js` · `functions/_middleware.js` |
| 7 | og 색인 | `scripts/build_og_index.py` → `data/og-index.json` |

## 공유 문구 원칙 (2026-12-08 사용자 지시)

카톡에 공유할 때 긴 `text` 를 함께 넘기면 노란 말풍선이 길게 따로 붙는다.
그래서 `navigator.share({ title, url })` 만 넘기고, **문구는 링크 카드(og) 안에만** 넣는다.

- 카드 한 줄 설명은 `지금 최저가 256,410원 · 온라인·중고 3사 비교` 처럼 짧게(60자 상한) 유지한다.
- OS 공유 시트는 **휴대폰(터치 기기)에서만** 띄운다. PC 브라우저는 `navigator.share` 가 있어도
  창이 안 뜨거나 거절되는 경우가 많아 항상 우리 공유 시트를 보여 준다(같은 카드 모양 + 링크 복사).
- 상품 사진은 실제 원본 썸네일만 쓴다. 사진이 404(에누리 등 죽은 사진)면 같은 상품의 다른 판매처 사진을
  한 번 더 찾고, 그래도 없으면 브랜드 기본 이미지(`assets/icon-512.png`)로 대체한다.
- PC·인앱 브라우저의 공유 시트도 **사진 먼저 + 짧은 제목·가격·링크** 순서다. '링크 복사'는 링크만 복사한다.

## 딥링크와 SEO 페이지 링크는 서로를 덮지 않는다

| 진입 | 처리 |
|---|---|
| `/?q=상품ID·상품명` | 공유 스크립트가 그 상품 상세를 연다(못 찾으면 1.4초 뒤 검색 결과) |
| `/?q=…&sort=low&sku=…` (최저가 페이지 CTA) | 예전과 같이 낮은가격순 + `sku` 상품 상세 (`kdOpenSkuSoon`) |
| `/?beta=map&tab=map&area=…&zone=…` (성지 페이지 CTA) | 지도 탭 + 그 동네 필터(`applyDeepZone`) |
| `?modal` 계열 진입 | 웰컴 안내 모달을 띄우지 않음(`deep` 정규식에 `used·cal·q·sort·sku·tab·zone·area` 포함) |

## 색인 다시 만들기

상품(`ITEMS`)·매장(`data/stores.json`)·발매 일정(`data/calendar.json`)이 바뀌면 색인을 다시 만든다.

```bash
cd work/brickdrop
python3 scripts/build_og_index.py            # data/og-index.json
python3 scripts/build_og_index.py --with-used   # 중고 매물 표본까지(라이브 API 호출)
```

## 검증

```bash
# 1) 로컬 미리보기 서버 + 390px 스크린샷·딥링크·og (shots/*.png, shots/report.json)
LD_LIBRARY_PATH=/workspace/.kdlibs/root/usr/lib/x86_64-linux-gnu \
FONTCONFIG_FILE=/workspace/fontsconf/fonts.conf python3 scripts/verify_share.py

# 2) python 미리보기와 배포용 _og.js 가 같은 미리보기를 만드는지
python3 preview/og_parity_test.py

# 3) SEO 딥링크 회귀(지도 zone · sort/sku · 공유 q · 일반 홈)
LD_LIBRARY_PATH=/workspace/.kdlibs/root/usr/lib/x86_64-linux-gnu \
FONTCONFIG_FILE=/workspace/fontsconf/fonts.conf python3 scripts/check_beta_deeplinks.py

# 4) 배포 뒤 실제 og (카톡 크롤러 UA)
curl -s -A "kakaotalk-scrap/1.0" "https://beta.kidultdrop.pages.dev/?q=75453" \
  | grep -E 'og:title|og:description|og:image'
```

`preview/` 는 로컬 확인용이라 `.gitignore` 에 넣었습니다(배포되지 않음).
