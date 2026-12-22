# 검수 관문 (검수봇 연결 지점)

자동 관문(G1~G7)을 통과한 페이지만 사람/봇 검수로 넘어간다. 검수 도구는 무엇이든 이 파일 규격만 지키면 꽂힌다
(계산기 저장소의 검수봇, Opus 리뷰, 운영자 수동 검수 모두 같은 형식).

## 흐름

    npm run review:export        → review/queue/{id}.json   (검수 요청)
    [검수봇이 읽고 판단]          → review/verdicts/{id}.json (판정)
    npm run build:prod           → status=approved + 자동 관문 통과 + 판정 pass + 해시 일치 인 것만 공개

## 요청 (review/queue/{id}.json) — `cheonghyo.review.request/v1`

| 칸 | 뜻 |
|---|---|
| id, url_path | 페이지 ID와 공개될 주소 |
| content_hash | 이 내용의 지문. 판정에 그대로 돌려줘야 함 |
| record | 원본 레코드 전체 |
| plain_text | 화면 틀을 뺀 본문 |
| auto_gate | 자동 관문 결과(경고, 본문 글자 수, 가장 비슷한 페이지와 유사도) |
| sources | 쓰인 출처와 라이선스 |
| checklist | 사람이 판단할 항목 |

## 판정 (review/verdicts/{id}.json) — `cheonghyo.review.verdict/v1`

```json
{
  "schema": "cheonghyo.review.verdict/v1",
  "id": "dish-gomtang",
  "content_hash": "요청에서 받은 값 그대로",
  "verdict": "pass | hold | fail",
  "reviewer": "beomi-bot@1.2 | opus | owner",
  "checked_at": "2026-12-08",
  "scores": { "answer_first": 5, "data_accuracy": 5, "uniqueness": 4, "readability": 5 },
  "notes": ["고칠 점이 있으면 한 줄씩"]
}
```

- 내용이 바뀌면 해시가 달라져 기존 판정은 자동으로 무효(stale)가 되고 다시 대기열에 오른다.
- `hold`/`fail`은 공개되지 않는다. `notes`는 다음 수정의 할 일이 된다.
- 계산기 쪽 검수봇이 다른 형식을 내면 `scripts/` 에 변환기 하나만 추가하면 된다(봇 입력: queue JSON, 출력: verdict JSON).
