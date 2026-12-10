# GitHub 결제 없이 도는 검사 체계 (2026-12-10)

GitHub Actions(site-check·data-inventory·fetch-cookrcp01·build-blog-apk)는 결제를 안 해서 멈춘 상태로 둔다.
대신 아래 세 겹으로 같은 확인을 한다. 검사 규칙은 한 파일(`board/src/audit-rules.js`)에 있고 세 겹이 같이 쓴다.

| 언제 | 무엇 | 명령·위치 | 시간 |
|---|---|---|---|
| 1. 올리기 전(개발방, 손으로) | 자료 묶기 → 관문 → 숫자 대조 → site/ 최신 여부 → 빠른 시험 | `npm run precheck` → 끝줄 "손 점검 통과", `reports/precheck.md` | 약 50초 |
| 2. 배포 직전(Cloudflare 빌드) | 설정·소식판 시험·site/ 검사. 실패하면 배포 안 됨 | 빌드 명령 `node ../scripts/quick-test.mjs` | 1초 안 |
| 3. 매일 03:23(공개일부터) | 쪽 열림·금지 표현·이력번호/원산지·noindex·/admin 403·사이트맵·(일) 출처 주소 | Worker 정기 실행 `board/src/nightly.js` | 몇 초 |

## 1. 올리기 전 손 점검

```
npm run precheck
```

- 프로젝트 파일(`/mnt/project-files/site-content/data`, `.../drafts`)이 붙은 곳에서 돌린다. 다른 곳이면 `HANWOO_DATA`, `CONTENT_PRIVATE_DIR` 로 폴더를 준다.
- 하는 일: 자료 묶기 4개(레시피·재료 영양·한우 시세·국찌개 영양) → `npm run gate` 와 같은 관문 → `scripts/check-numbers.mjs` →
  `build:launch` 를 임시 폴더로 다시 돌려 `site/` 와 파일마다 비교 → `scripts/quick-test.mjs`.
- 보고에는 끝줄(`손 점검 통과 · 커밋 … · 시각`)을 그대로 붙인다. "통과"가 없으면 main·배포 브랜치에 올리지 않는다.
- 주의(△)는 실패가 아니다. 지금 주의 1건: `/cheonghyo/` 쪽에 원산지(국내산 등) 글이 없음 → 넣을지는 대표 확인.
- 레시피·자료 목록 갱신(fetch-cookrcp01·data-inventory)은 필요할 때 개발방이 `node scripts/fetch-cookrcp01.mjs`·`npm run inventory` 로 직접.

## 2. 배포 직전 빠른 시험 (Workers Builds)

Cloudflare 대시보드 → Workers & Pages → `cheonghyo` → 설정 → 빌드(Build):

- 루트 폴더가 `board` 이면 빌드 명령: `node ../scripts/quick-test.mjs`
- 루트 폴더가 비어 있으면(저장소 뿌리): `node scripts/quick-test.mjs`
- 배포 명령(`npx wrangler deploy`)은 그대로.

설치 없이 Node 만 쓴다. 실패하면 종료 코드 1 → 빌드 실패 → 배포 안 됨. 빌드 분은 세 서비스가 월 6,000분을 나눠 쓰니 짧게 유지한다(지금 0.3초, 빌드 전체는 저장소 받기·wrangler 가 대부분).

**되돌리기 한 줄(시험만 끄기)**: 시험이 엉뚱하게 실패해 급한 수정 배포를 막으면, 개발방이
`touch scripts/QUICK_TEST_OFF && git add scripts/QUICK_TEST_OFF && git commit -m "quick-test off"` 를 배포 브랜치에 올린다.
시험만 건너뛰고 배포는 된다(대시보드 손 작업 없음). 급한 배포가 끝나면 그 파일을 지우는 커밋으로 다시 켠다.

**Workers Builds 방식인지 폰으로 확인**: 위 화면의 설정 → 빌드에 "Git 저장소: memilpapa-dev/cheonghyo"와 빌드·배포 명령 칸이 보이면 Workers Builds 다. 배포(Deployments) 목록에 커밋 번호가 붙어 있어도 같은 뜻.

## 3. 밤 검사 로봇 "청효 브랜드 밤 검사 로봇"

- 때: 매일 03:23(한국) = `23 18 * * *`(UTC). 지금 정기 실행 `15 22 * * *`(07:15 한국, 시세·날씨)과 같은 Worker 에서 `event.cron` 으로 나눈다.
- 보는 것: 브랜드 쪽부터 안쪽 링크를 따라 모든 쪽 상태 200 · 쪽마다 금지 표현(효능·질병)·이력번호 12자리·원산지(제품 쪽)·noindex ·
  소식판 X-Robots-Tag · `/admin`·`/admin/`·`/admin/probe` 403 · robots.txt · 사이트맵(검색 닫힘이면 비어 있어야, 열리면 모든 주소 열림) ·
  일요일엔 출처 등록부(`data/registry/sources.json`, P-01 장부의 출처) 주소 열림. 진짜 주소 한 번은 바깥에서 따로 연다(주의 단계).
- 알림: 실패가 어제보다 **새로 생겼을 때** 또는 **로봇이 죽었을 때**만, 폰 알림 3줄. 전체 목록은 `/admin/night`(관리자만).
- 알림 받는 곳: Worker 비밀값 `NOTIFY_URL`. 무료 ntfy 앱을 폰에 깔고 길고 아무도 못 맞힐 주제 이름을 구독 → `https://ntfy.sh/<주제>` 를 넣는다.
- 결과 보관: D1 `settings` 표의 `nightly_last` 한 줄(새 표·마이그레이션 없음).

### 지금 상태: 꺼 둠 (2026-12-10)

코드만 있고 정기 실행(`23 18 * * *`)·`NIGHTLY_ON` 둘 다 없음 → 돌지 않음. 공개일에 켠다(총괄 동의 12-10).

### 켜는 날 할 일 (공개일, 대표 확인 뒤)

1. 이 브랜치를 배포 브랜치에 합친다.
2. `wrangler.jsonc` 와 `board/wrangler.jsonc` 둘 다 `"triggers": { "crons": ["15 22 * * *", "23 18 * * *"] }` 로 바꾼다(빠른 시험이 두 파일이 같은지 본다).
3. Cloudflare → cheonghyo → 설정 → 변수와 비밀: `NIGHTLY_ON` = `1`, `NOTIFY_URL` = ntfy 주소. **둘 다 "비밀(Secret)" 형식**으로 넣는다
   (wrangler 배포가 대시보드의 일반 변수를 지울 수 있어서).
4. 개발방이 Cloudflare 배포 목록에서 직전 정상 버전(Version ID)을 적어 둔다(되돌릴 곳). 대표 손 작업 없음.
5. 다음 날 03:23 뒤 `/admin/night` 에 결과가 보이는지 확인.

`NIGHTLY_ON` 이 없으면 정기 실행이 와도 아무것도 안 한다. 끄기 = 그 값을 지우거나 crons 에서 `23 18 * * *` 를 뺀다.

## 알려진 것

- 소식판 아래쪽 "문의 양식" 링크(`/contact/`, `board/src/render.js`)가 없는 쪽을 가리킨다. 밤 로봇 첫날 이것 1건을 알린다. 배포된 소식판이라 이번엔 고치지 않음.
- 검색을 여는 날: Worker 의 robots.txt 는 소식판 사이트맵만 적고 브랜드 사이트맵(`/sitemap.xml`)은 안 적는다. 밤 로봇이 실패로 잡는다 → 여는 날 같이 고칠 것.

## Cloudflare PR 미리보기 빌드 실패 (12-10 조사)

- PR #2 커밋 f1f7fd8·26f7a25 의 "Workers Builds: cheonghyo" 실패. 로그는 대시보드 로그인이 있어야 보여 여기선 원인 줄을 못 봄.
- 같은 Worker 빌드 기록(GitHub 체크): 781184c(CSS 두 파일만 바꿈) **실패** → 다음 CSS 커밋 b2b6627 **성공**. 코드가 그대로여도 실패한 적이 있음.
- 배포 브랜치 3f7yis 최근 성공 빌드: b2b6627(12-10 02:25Z, 버전 e1e01219), 8b901e4(02:03Z, b64a66e4), 70b0dd3(01:40Z, 0d26578e), 285c7a8(12-09 09:40Z, b922c067).
- 로컬 재현: 이 브랜치에서 `wrangler deploy --dry-run`·`wrangler versions upload --dry-run`(4.172) 성공, 소식판 시험 38개 통과.
- 결정적 시험(12-10): 이 브랜치에 배포 브랜치 b2b6627 과 **파일이 똑같은** 커밋(a21cca7)을 올려도 미리보기 빌드 실패. b2b6627 자체는 운영 빌드 성공(버전 e1e01219). 소식판 코드를 원래대로 돌린 커밋(6953d5f)도 실패. → 실패 원인은 코드가 아니라 이 PR 미리보기 빌드 쪽.
- 미리보기 빌드는 미리보기 버전만 만들고 운영 배포를 바꾸지 않는다. 운영 배포는 배포 브랜치 빌드만.
