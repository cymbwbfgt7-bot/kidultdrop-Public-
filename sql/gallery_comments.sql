-- 키덜트존(갤러리) 댓글 저장소 — 2026-12-31 베타 초안
-- 대상: Cloudflare Pages Functions D1 바인딩 SNAPSHOTS
-- 주의: 이 파일은 베타 검토용 초안입니다. 운영 D1에는 현서 님 "오케이" 후에만 적용하세요.
-- 적용 예: wrangler d1 execute <D1_DB_NAME> --remote --file=sql/gallery_comments.sql

CREATE TABLE IF NOT EXISTS gallery_comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  nick TEXT NOT NULL,
  body TEXT NOT NULL,
  delete_hash TEXT NOT NULL,        -- 작성 토큰의 SHA-256 (원문은 브라우저에만 보관)
  created_at TEXT NOT NULL,
  ip TEXT NOT NULL DEFAULT '',
  is_seed INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_gallery_comments_post
  ON gallery_comments (post_id, created_at);

CREATE INDEX IF NOT EXISTS idx_gallery_comments_ip
  ON gallery_comments (ip, created_at);

-- 신고 기록(선택) — 신고 버튼을 누르면 한 줄씩 쌓입니다.
CREATE TABLE IF NOT EXISTS gallery_comment_reports (
  id TEXT PRIMARY KEY,
  comment_id TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  ip TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_gallery_comment_reports_comment
  ON gallery_comment_reports (comment_id, created_at);

-- 참고: 베타 API(functions/api/gallery.js)는 위 표를 자동 생성하지 않습니다.
-- 표가 없을 때 GET ?comments=<post_id> 는 {ok:true, comments:[], fallback:true} 로,
-- 쓰기/삭제/신고 POST 는 503 {comments_unavailable:true} 로 답해 기존 화면이 깨지지 않습니다.
