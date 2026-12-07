-- 청효 소식판 표. 게시판 종류는 src/boards.js 에 있다(코드로 관리, 표 아님).
CREATE TABLE posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  board TEXT NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,                 -- 글자만(HTML 아님). 빈 줄로 문단을 나눈다
  status TEXT NOT NULL DEFAULT 'published',  -- draft | published | hidden
  noindex INTEGER NOT NULL DEFAULT 0, -- 1 이면 검색 노출 안 함(짧은 공지는 자동)
  publish_at TEXT NOT NULL,           -- ISO 시각(UTC). 미래면 예약
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX posts_board_time ON posts (board, status, publish_at DESC);
CREATE INDEX posts_time ON posts (status, publish_at DESC);
CREATE TABLE media (
  key TEXT PRIMARY KEY,               -- R2 안의 이름
  post_id INTEGER NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  width INTEGER, height INTEGER,
  ord INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX media_post ON media (post_id, ord);
-- 축산물품질평가원 경락가격(소 도체 등급별, 원/kg). 출처: 공공데이터포털 15057912, 이용허락 제한 없음
CREATE TABLE prices (
  survey_date TEXT NOT NULL,          -- YYYY-MM-DD
  series TEXT NOT NULL,               -- 예: hanwoo|1++  (품종|등급)
  label TEXT NOT NULL,                -- 화면 이름: 한우 1++등급
  price INTEGER NOT NULL,             -- 원/kg (경락 평균)
  heads INTEGER,                      -- 거래 두수
  fetched_at TEXT NOT NULL,
  PRIMARY KEY (survey_date, series)
);
CREATE TABLE collect_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL, ok INTEGER NOT NULL, note TEXT NOT NULL
);
