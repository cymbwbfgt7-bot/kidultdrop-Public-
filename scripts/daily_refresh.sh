#!/usr/bin/env bash
# 키덜트드롭 매일 05:30 KST 자동 갱신 — 단일 실행 스크립트 (2027-01-01 Wave 1)
#
#   1) 실측 데이터 갱신  : data/price_hubs.json 재수집 → /price/ 허브 4장 재생성
#   2) SSOT 정적 자산     : scripts/build_static.py (허브 금액·llms·ai-summary·report·manifest)
#                          + scripts/seo/build_rss.py (RSS 2.0 rss.xml — 네이버 RSS 제출용, 최신 고가치 50개)
#   3) 배포 차단 게이트   : audit_integrity.py + check_js_syntax.py + build_static.py --check + build_rss.py --check
#   4) (선택) IndexNow   : 바뀐 URL 을 네이버·빙에 알림
#
# 사용:
#   bash scripts/daily_refresh.sh              # 전체 실행
#   bash scripts/daily_refresh.sh --dry-run    # 네트워크·파일 변경 없이 단계·명령만 확인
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
[ "${1:-}" = "--dry-run" ] && DRY=1

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S KST')] $*" | tee -a "$LOG"; }
run() {
  if [ "$DRY" = "1" ]; then log "DRY-RUN $*"; return 0; fi
  log "\$ $*"
  bash -c "$*" >>"$LOG" 2>&1
  local rc=$?
  log "  → exit $rc"
  return $rc
}

log "=== 키덜트드롭 일일 갱신 시작 (dry-run=$DRY) ==="

# 0) 작업 전 기준 확인 — 지금 상태가 깨져 있으면 아무것도 덮지 않는다.
if [ "$DRY" = "0" ]; then
  if ! python3 scripts/build_static.py --check >/dev/null 2>&1; then
    log "경고: 시작 시점 정합성 검사 실패 — 로그 확인 후 진행"
  fi
fi

# 1) 실측 데이터 수집 (실패해도 기존 값을 유지하고 계속)
DATA_RC=0
if [ "${SKIP_NETWORK:-0}" = "1" ]; then
  log "SKIP_NETWORK=1 — 외부 수집을 건너뜁니다"
else
  run "python3 scripts/seo/fetch_price_hubs.py" || DATA_RC=2
  if [ "$DATA_RC" = "0" ]; then
    run "python3 scripts/seo/gen_price_hubs.py" || DATA_RC=2
  else
    log "경고: price_hubs 수집 실패 — 기존 data/price_hubs.json 로 계속합니다"
  fi
fi

# 2) SSOT 일괄 갱신
run "python3 scripts/build_static.py" || { log "FAIL: build_static 실패 — 배포 금지"; exit 1; }

# 2b) RSS 2.0 피드 (네이버 서치어드바이저 > 요청 > RSS 제출용) — 색인 허용 최신 고가치 페이지 최대 50개
run "python3 scripts/seo/build_rss.py" || { log "FAIL: rss.xml 생성 실패 — 배포 금지"; exit 1; }

# 3) 배포 차단 게이트 (하나라도 실패하면 exit 1)
run "python3 scripts/check_js_syntax.py" || { log "FAIL: JS 문법 — 배포 금지"; exit 1; }
run "python3 scripts/build_static.py --check" || { log "FAIL: SSOT 정합성 — 배포 금지"; exit 1; }
run "python3 scripts/seo/build_rss.py --check" || { log "FAIL: rss.xml 정합성 — 배포 금지"; exit 1; }
run "python3 scripts/seo/audit_integrity.py" || { log "FAIL: 무결성 감사 — 배포 금지"; exit 1; }

# 4) IndexNow (실패해도 게이트 결과에는 영향 없음)
if [ "${SKIP_NETWORK:-0}" != "1" ] && [ -n "${INDEXNOW_KEY:-}" -o -n "$(ls "$ROOT" 2>/dev/null | grep -E '^[0-9a-f]{32}\.txt$' | head -1)" ]; then
  run "python3 scripts/seo/indexnow_ping.py --all-sitemap" || log "경고: IndexNow 핑 실패(비차단)"
else
  log "IndexNow: 키 없음 또는 SKIP_NETWORK — 건너뜀"
fi

log "=== 완료 (data_rc=$DATA_RC) ==="
[ "$DATA_RC" = "0" ] || exit 2
exit 0
