-- 설정 값(관리자 열쇠의 해시, 인증키 등). Worker 비밀값을 대표님이 직접 넣지 않아도 되게 D1 에 둔다.
CREATE TABLE settings (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated_at TEXT NOT NULL);
