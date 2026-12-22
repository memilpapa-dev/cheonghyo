# 청효 소식판 (board/)

대표만 글을 쓰는 실시간 게시판. 손님은 읽기만, 댓글·공개 글쓰기 없음. Cloudflare Worker + D1(+ R2 사진, 선택).
계획 문서: 프로젝트 문서 "청효 질문형 페이지 + 실시간 게시판 계획".

- 주소: `/news/`(전체), `/news/<게시판>/`, `/news/<게시판>/<번호>-<제목>/`, `/news/sitemap.xml`, `/news/feed.xml`, `/news/live.json`(고정 페이지에 끼울 최근 3개)
- 관리자: `/admin` — 대표님 폰 즐겨찾기 열쇠 링크(`/admin/login?k=…`, D1 settings 에 해시만 저장) 또는 Cloudflare Access. 둘 다 없으면 닫힘.
- 인증키: Worker 비밀값 DATA_GO_KEY 가 없으면 D1 settings.data_go_key 를 쓴다.
- 배포: 저장소 뿌리의 wrangler.jsonc 사본 덕분에 Cloudflare 에서 이 브랜치만 연결하면 된다.
- 게시판 목록: `src/boards.js` (지금 3개: 오늘의 한우 시세·청효 소식·국물 노트)
- 짧은 글(공백 뺀 200자 미만)은 자동 noindex. 광고법 위험 단어는 저장 전 경고.
- 시세: 축산물품질평가원 경락가격(공공데이터포털 15057912). 첫 실제 응답을 `/admin/probe` 로 본 뒤 `src/prices.js` FIELD 를 확정해야 저장이 시작된다.

## 검색 차단(기본)
`SEARCH_OPEN` 변수가 `1` 이 아니면 소식판 전체가 검색에서 빠진다: 모든 응답 `X-Robots-Tag: noindex, nofollow, noarchive`, 모든 쪽 `<meta name="robots" content="noindex, nofollow">`, `/robots.txt` = `Disallow: /`, 사이트맵 빈 목록, IndexNow·구조화 데이터 없음. 주소(cheonghyo.beomihub.com) 연결과 공개 결정 뒤에만 `SEARCH_OPEN=1`.

## 비밀·변수 (저장소에 쓰지 않음, Cloudflare 설정에서)
DATA_GO_KEY(비밀), ADMIN_EMAIL(비밀), ACCESS_TEAM_DOMAIN, ACCESS_AUD, SITE_URL(도메인 정해지면), INDEXNOW_KEY

## 명령
`npm test` · 로컬: `npx wrangler d1 migrations apply cheonghyo-board-db --local` 후 `npx wrangler dev --local --var DEV_ADMIN:1`
