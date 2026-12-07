// 사이트 설정. 섹션(=목록 화면)은 "게시판"이 아니라 데이터 유형별 묶음이다.
export const SITE = {
  name: '청효 한우곰탕',
  tagline: '곰탕부터 한식 한 끼까지, 근거 있는 답',
  lang: 'ko',
  shopUrl: 'https://mkt.shopping.naver.com/link/6ae5aab7948a054a699bdf99', // 기존 index.html 의 쇼핑몰 링크
};

export const SECTIONS = {
  food:        { label: '한식 음식', intro: '국·찌개·반찬·밥 요리마다 무엇이 들어가고 어떻게 만드는지 찾아보세요.', types: ['dish'] },
  ingredients: { label: '재료·한우 부위', intro: '재료가 어떤 음식에 쓰이는지, 부위는 어떻게 다른지 봅니다.', types: ['ingredient', 'cut'] },
  choose:      { label: '무엇을 고를까', intro: '비슷한 두 가지 중 언제 무엇을 고르면 되는지 비교합니다.', types: ['compare'] },
  help:        { label: '보관·조리 도움', intro: '보관·해동·데우기에서 막히는 순간의 답입니다.', types: ['guide'] },
  cheonghyo:   { label: '청효·매장', intro: '청효 한우곰탕과 지월리 메밀향의 확인된 정보입니다.', types: ['brand', 'store'] },
  // tools: 계산기 자리. 계산모아 기본 틀을 가져와 /tools/{slug}/ 로 붙인다. 지금은 만들지 않는다.
};

export const GATE = {
  answerMin: 30, answerMax: 220,     // 첫 답 길이(자)
  minBodyChars: 350,                  // 화면 틀 제외 본문 글자 하한 (목표치가 아니라 바닥)
  minDataBlocks: 1,                   // 표/단계/비교 중 실제 데이터 블록 최소 개수
  minDataRows: 3,                     // 데이터 블록 1개의 최소 행 수
  maxSimilarity: 0.5,                 // 다른 페이지와 본문 4글자 조각 겹침(Jaccard) 상한
  maxTitleSimilarity: 0.8,
  // 고유 가치 (src/gates/value.mjs). 글자 수 대신 "이 페이지에만 있는 내용"을 잰다.
  templateMinPages: 5,                // 같은 모양 문장이 이만큼 이상 페이지에 나오면 '틀 문장'
  minUniqueChars: 250,                // G4: 원천 복사·틀 문장을 뺀 고유 내용 하한
  maxSourceShare: 0.6,                // G8: 원천을 그대로 옮긴 비율 상한
  titleShapeMinPages: 20,             // G10: 같은 유형이 이 수 이상일 때만 제목 틀 비율을 본다
  maxTitleShapeShare: 0.3,            // G10: 한 제목 모양이 같은 유형의 30%를 넘으면 경고
  minInbound: 1,                      // G6: 다른 상세 페이지에서 들어오는 링크 하한 (목록 제외)
  goodInbound: 2,                     // 이보다 적으면 경고
};
