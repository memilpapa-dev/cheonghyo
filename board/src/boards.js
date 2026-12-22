// 게시판 목록. 대표님 결정(2026-12-08): 3개로 시작. 5개까지 이 배열에 한 줄씩 더하면 된다.
// shortNoindex: 본문이 이 글자 수보다 짧으면 검색 노출 안 함(짧은 공지가 얇은 쪽으로 쌓이지 않게).
export const BOARDS = [
  { id: 'price', name: '오늘의 한우 시세', lead: '축산물품질평가원 경락가격을 매일 받아 보여 줍니다. 한 주에 한 번 대표가 짧은 메모를 남깁니다.', auto: true, shortNoindex: 200 },
  { id: 'notice', name: '청효 소식', lead: '오늘 끓인 양, 품절과 입고, 휴무, 새 제품 소식입니다.', shortNoindex: 200 },
  { id: 'note', name: '국물 노트', lead: '들어온 고기, 끓이는 과정, 손님이 물어본 것에 대한 답을 적습니다.', shortNoindex: 200 },
];
export const boardById = (id) => BOARDS.find((b) => b.id === id) || null;

// 식품 표시·광고법에 걸리기 쉬운 말. 막지는 않고 저장 전에 경고한다(대표님이 "그래도 올리기"를 눌러야 저장).
export const RISKY_WORDS = ['면역', '치료', '예방', '특효', '완치', '항암', '디톡스', '해독', '보약', '최저가', '100%', '무조건', '기적', '살 빠', '다이어트 효과', '혈압을 낮', '당뇨'];

export function riskyWords(text) {
  const t = String(text || '');
  return RISKY_WORDS.filter((w) => t.includes(w));
}
