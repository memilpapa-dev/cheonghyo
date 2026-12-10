// 출처 등록부(data/registry/sources.json)의 주소 목록 사본. 밤 로봇이 일요일에 열어 본다.
// JSON 을 Worker 에 직접 넣지 않으려고 둔 사본: 빠른 시험(scripts/quick-test.mjs)이 등록부와 같은지 확인한다.
export const SOURCE_URLS = [
  "https://www.data.go.kr/data/15060073/openapi.do",
  "https://www.data.go.kr/data/15137344/fileData.do",
  "https://www.data.go.kr/data/15173796/fileData.do",
  "https://www.data.go.kr/data/15115476/openapi.do",
  "https://www.ekape.or.kr",
  "https://www.foodsafetykorea.go.kr"
];
