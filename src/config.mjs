// 사이트 설정. 섹션(=목록 화면)은 "게시판"이 아니라 데이터 유형별 묶음이다.
export const SITE = {
  name: '청효 한우곰탕',
  tagline: '곰탕 만드는 사람의 국물·한우 자료실',
  lang: 'ko',
  shopUrl: 'https://mkt.shopping.naver.com/link/6ae5aab7948a054a699bdf99', // 기존 index.html 의 쇼핑몰 링크
};

// 브랜드 층: 여기 값은 대표가 확인한 것만. null = 아직 확인 안 됨 → 검수용 화면엔 '자료 필요' 자리, 운영 화면엔 안 보임.
export const BRAND = {
  hanja: '淸孝',
  line: '곰탕을 만드는 사람이 정리한 국물·한우 자료실',
  maker: '곰탕을 직접 끓이는 청효가 공공데이터를 근거로 정리했습니다',
  product: {
    name: '청효 한우곰탕',
    photo: null,        // 실제 제품 사진 (대표 제공)
    label: null,        // 최신 라벨 사진 → 중량·원재료·보관·조리법
    composition: null,  // 구성(국물·고기 양) — 옛 글의 550g·양지 60g은 라벨 확인 전 사용 안 함
    process: null,      // 가마솥·장작 작업 사진/영상 — 옛 글의 21시간·사골 40%는 확인 전 사용 안 함
  },
  store: {
    name: '지월리 메밀향',
    address: '경기 광주시 초월읍 설월길36번길 12',   // 대표 제공 (2026-12-07)
    hours: null, menu: null, phone: null, parking: null, photo: null,
  },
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
};
