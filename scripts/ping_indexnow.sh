#!/usr/bin/env bash
# IndexNow 제출 — 네이버·빙(그리고 IndexNow 참여 검색엔진)에 바뀐 URL을 알립니다.
#
#   준비: 사이트 루트의 키 파일({key}.txt)이 https://도메인/{key}.txt 로 200 이어야 합니다.
#         이 스크립트는 그 키 파일을 저장소 루트에서 찾아 씁니다.
#
#   쓰임:
#     scripts/ping_indexnow.sh                      # sitemap.xml 전체 URL (500개씩 나눠 제출)
#     scripts/ping_indexnow.sh --limit 50           # 앞 50개만
#     scripts/ping_indexnow.sh --url https://kidultdrop.com/p/lego-51135334/ --url https://kidultdrop.com/
#     scripts/ping_indexnow.sh --dry-run            # 실제 전송 없이 개수·배치만 확인
#     scripts/ping_indexnow.sh --key <key> --endpoint https://api.indexnow.org/indexnow
#
#   결과: 배치마다 HTTP 코드를 찍습니다. 200/202 = 접수, 403 = 키 파일 불일치, 422 = host/URL 불일치.
#   IndexNow 규격상 한 요청에 10,000 URL 까지 가능하지만, 응답을 읽기 쉽게 500개씩 보냅니다.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOST="kidultdrop.com"
ENDPOINT="https://api.indexnow.org/indexnow"
SITEMAP="$ROOT/sitemap.xml"
BATCH=500
LIMIT=0
DRY=0
KEY="${INDEXNOW_KEY:-}"
URLS=()

while [ $# -gt 0 ]; do
  case "$1" in
    --url) URLS+=("$2"); shift 2 ;;
    --key) KEY="$2"; shift 2 ;;
    --host) HOST="$2"; shift 2 ;;
    --sitemap) SITEMAP="$2"; shift 2 ;;
    --endpoint) ENDPOINT="$2"; shift 2 ;;
    --batch) BATCH="$2"; shift 2 ;;
    --limit) LIMIT="$2"; shift 2 ;;
    --dry-run) DRY=1; shift ;;
    -h|--help) sed -n '2,20p' "${BASH_SOURCE[0]}"; exit 0 ;;
    *) echo "알 수 없는 인자: $1" >&2; exit 2 ;;
  esac
done

# 키: 인자 > 환경변수 > 저장소 루트의 32자 hex 키 파일
if [ -z "$KEY" ]; then
  KEY="$(ls "$ROOT" 2>/dev/null | grep -Eo '^[0-9a-f]{32}\.txt$' | head -1 | sed 's/\.txt$//' || true)"
fi
if [ -z "$KEY" ]; then
  echo "IndexNow 키를 찾지 못했습니다. {32자 hex}.txt 를 저장소 루트에 두거나 --key 로 넘기세요." >&2
  exit 1
fi

if [ ${#URLS[@]} -eq 0 ]; then
  if [ ! -f "$SITEMAP" ]; then
    echo "사이트맵이 없습니다: $SITEMAP" >&2
    exit 1
  fi
  mapfile -t URLS < <(grep -oE '<loc>[^<]+</loc>' "$SITEMAP" | sed -E 's#</?loc>##g' | sed '/^$/d')
fi

if [ "$LIMIT" -gt 0 ] && [ "${#URLS[@]}" -gt "$LIMIT" ]; then
  URLS=("${URLS[@]:0:$LIMIT}")
fi

TOTAL=${#URLS[@]}
if [ "$TOTAL" -eq 0 ]; then
  echo "제출할 URL이 없습니다." >&2
  exit 1
fi

echo "IndexNow: host=$HOST key=$KEY urls=$TOTAL batch=$BATCH endpoint=$ENDPOINT"

for ((i = 0; i < TOTAL; i += BATCH)); do
  CHUNK=("${URLS[@]:i:BATCH}")
  N=${#CHUNK[@]}
  PAYLOAD="$(printf '%s\n' "${CHUNK[@]}" | python3 -c '
import json, sys
urls = [u.strip() for u in sys.stdin if u.strip()]
args = sys.argv[1:]
print(json.dumps({"host": args[0], "key": args[1],
                  "keyLocation": f"https://{args[0]}/{args[1]}.txt",
                  "urlList": urls}, ensure_ascii=False))
' "$HOST" "$KEY")"

  if [ "$DRY" = "1" ]; then
    echo "  [dry-run] ${i}-$((i + N - 1)) ${N}개 (${#PAYLOAD} bytes)"
    continue
  fi

  CODE="$(printf '%s' "$PAYLOAD" | curl -sS -o /tmp/indexnow_resp.$$ -w '%{http_code}' \
    -X POST "$ENDPOINT" -H 'Content-Type: application/json; charset=utf-8' --data-binary @- || true)"
  echo "  ${i}-$((i + N - 1)) ${N}개 → HTTP $CODE"
  if [ "$CODE" != "200" ] && [ "$CODE" != "202" ]; then
    echo "    응답: $(head -c 300 /tmp/indexnow_resp.$$ 2>/dev/null || true)" >&2
  fi
  rm -f /tmp/indexnow_resp.$$
done

echo "끝. (200/202 = 접수 완료)"
