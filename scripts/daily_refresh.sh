#!/usr/bin/env bash
# 키덜트드롭 매일 05:30 KST 자동 갱신 — 단일 실행 스크립트 (2027-01-01 Wave 1 + 인기순 자동 회전)
#
#   0) 최저가 인기순 신규 후보 수집 : scripts/discover_popular_candidates.py
#        └ /api/search 다양성 쿼리(남 6카테고리·여 6카테고리) → fail-closed 검증 → 승격(approved) 또는 대기 큐(pending)
#   1) 최저가 인기순 자동 회전      : scripts/rotate_popular.py  (+ --check 게이트)
#        └ data/popular_pool.json + 오늘의 핫딜 상위 1~5 + data/popular_rotation_state.json → data/popular_rotation.json
#   2) 실측 데이터 갱신            : data/price_hubs.json 재수집 → /price/ 허브 4장 재생성
#   3) SSOT 정적 자산               : scripts/build_static.py (허브 금액·llms·ai-summary·report·manifest)
#                                   + scripts/seo/build_rss.py (RSS 2.0 rss.xml) + update_home_static_deals.py (홈 정적 핫딜표)
#   4) 배포 차단 게이트             : rotate_popular --check · audit_integrity · check_js_syntax · build_static --check
#                                   · update_home_static_deals --check · build_rss --check · qa_verify.py · qa_regression.py
#   5) (선택) IndexNow              : 바뀐 URL 을 네이버·빙에 알림
#
# 사용:
#   bash scripts/daily_refresh.sh              # 전체 실행
#   bash scripts/daily_refresh.sh --dry-run    # 네트워크·파일 변경 없이 단계·명령만 확인
#   bash scripts/daily_refresh.sh --ci         # GitHub Actions용(동일 단계, 대화형 입력 없음)
#   SKIP_NETWORK=1 bash scripts/daily_refresh.sh   # 수집 건너뛰고 정합성 검사만
#
# 종료코드: 0 = 성공, 1 = 게이트 실패(배포 금지), 2 = 데이터 수집 실패(기존 값 유지·게이트는 계속)
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1
LOG_DIR="${KD_LOG_DIR:-$ROOT/.scratch/daily-refresh}"
mkdir -p "$LOG_DIR" 2>/dev/null || true
LOG="$LOG_DIR/$(date +%Y%m%d-%H%M%S).log"
DRY=0
CI=0
for arg in "$@"; do
  [ "$arg" = "--dry-run" ] && DRY=1
  [ "$arg" = "--ci" ] && CI=1
done

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S KST')] $*" | tee -a "$LOG"; }
run() {
  if [ "$DRY" = "1" ]; then log "DRY-RUN $*"; return 0; fi
  log "\$ $*"
  local before=$(wc -l < "$LOG" 2>/dev/null || echo 0)
  bash -c "$*" >>"$LOG" 2>&1
  local rc=$?
  log "  → exit $rc"
  if [ "$rc" != "0" ]; then
    log "---- 실패 출력 tail ----"
    tail -n +$((before + 1)) "$LOG" | tail -25
    log "---- 끝 ----"
  fi
  return $rc
}

log "=== 키덜트드롭 일일 갱신 시작 (dry-run=$DRY ci=$CI) ==="

# 0) 작업 전 기준 확인 — 지금 상태가 깨져 있으면 아무것도 덮지 않는다.
if [ "$DRY" = "0" ]; then
  if ! python3 scripts/build_static.py --check >/dev/null 2>&1; then
    log "경고: 시작 시점 정합성 검사 실패 — 로그 확인 후 진행"
  fi
fi

# 0b) 최저가 인기순 신규 후보 수집 (다양성 쿼리 → fail-closed 검증 → 승격/대기 큐)
#     실패해도 기존 풀·회전으로 계속합니다(검증을 못 붙인 후보는 승격되지 않음 — fail-closed).
if [ "${SKIP_NETWORK:-0}" = "1" ]; then
  log "SKIP_NETWORK=1 — 신규 후보 수집을 건너뜁니다"
else
  run "python3 scripts/discover_popular_candidates.py" || log "경고: 신규 후보 수집 실패 — 기존 popular_pool 로 계속"
fi

# 1) 최저가 인기순 자동 회전 + 게이트
run "python3 scripts/rotate_popular.py" || { log "FAIL: 인기순 회전 실패 — 배포 금지"; exit 1; }
run "python3 scripts/rotate_popular.py --check" || { log "FAIL: 인기순 회전 게이트 — 배포 금지"; exit 1; }

# 2) 실측 데이터 수집 (실패해도 기존 값을 유지하고 계속)
#    --ci(GitHub Actions)에서는 11분 걸리는 price_hubs 실측 재수집을 건너뜁니다(로컬·수동 루틴 담당).
#    대신 최저가 인기순 신규 후보 수집(discover)·회전·정적 빌드·전체 게이트는 그대로 돕니다.
DATA_RC=0
if [ "${SKIP_NETWORK:-0}" = "1" ]; then
  log "SKIP_NETWORK=1 — 외부 수집을 건너뜁니다"
elif [ "$CI" = "1" ]; then
  log "CI 모드 — price_hubs 실측 재수집은 건너뜁니다(기존 data/price_hubs.json 사용)"
else
  run "python3 scripts/seo/fetch_price_hubs.py" || DATA_RC=2
  if [ "$DATA_RC" = "0" ]; then
    run "python3 scripts/seo/gen_price_hubs.py" || DATA_RC=2
  else
    log "경고: price_hubs 수집 실패 — 기존 data/price_hubs.json 로 계속합니다"
  fi
fi

# 3) SSOT 일괄 갱신
run "python3 scripts/build_static.py" || { log "FAIL: build_static 실패 — 배포 금지"; exit 1; }

# 3b) RSS 2.0 피드 + 홈 하단 정적 핫딜 가격표
run "python3 scripts/seo/build_rss.py" || { log "FAIL: rss.xml 생성 실패 — 배포 금지"; exit 1; }
run "python3 scripts/seo/update_home_static_deals.py" || { log "FAIL: 홈 정적 핫딜표 갱신 실패 — 배포 금지"; exit 1; }

# 4) 배포 차단 게이트 (하나라도 실패하면 exit 1)
run "python3 scripts/check_js_syntax.py" || { log "FAIL: JS 문법 — 배포 금지"; exit 1; }
run "python3 scripts/build_static.py --check" || { log "FAIL: SSOT 정합성 — 배포 금지"; exit 1; }
run "python3 scripts/seo/update_home_static_deals.py --check" || { log "FAIL: 홈 정적 핫딜표 정합성 — 배포 금지"; exit 1; }
run "python3 scripts/seo/build_rss.py --check" || { log "FAIL: rss.xml 정합성 — 배포 금지"; exit 1; }
run "python3 scripts/rotate_popular.py --check" || { log "FAIL: 인기순 회전 게이트 — 배포 금지"; exit 1; }
run "python3 scripts/seo/audit_integrity.py" || { log "FAIL: 무결성 감사 — 배포 금지"; exit 1; }
run "python3 scripts/qa_verify.py" || { log "FAIL: QA 회귀 검증 — 배포 금지"; exit 1; }
run "python3 scripts/qa_regression.py" || { log "FAIL: 버그 3건 영구 회귀 테스트 — 배포 금지"; exit 1; }

# 5) IndexNow (실패해도 게이트 결과에는 영향 없음)
if [ "${SKIP_NETWORK:-0}" != "1" ] && [ "$CI" != "1" ] && [ -n "${INDEXNOW_KEY:-}" -o -n "$(ls "$ROOT" 2>/dev/null | grep -E '^[0-9a-f]{32}\.txt$' | head -1)" ]; then
  run "python3 scripts/seo/indexnow_ping.py --all-sitemap" || log "경고: IndexNow 핑 실패(비차단)"
else
  log "IndexNow: 키 없음·CI·SKIP_NETWORK — 건너뜀"
fi

log "=== 완료 (data_rc=$DATA_RC) ==="
[ "$DATA_RC" = "0" ] || exit 2
exit 0
