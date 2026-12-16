import { pagesA } from './pages-a.mjs';
import { pagesB } from './pages-b.mjs';
import { pagesC } from './pages-c.mjs';
import { pagesD } from './pages-d.mjs';
import { pagesE } from './pages-e.mjs';
import { pagesF } from './pages-f.mjs';
import { pagesG } from './pages-g.mjs';
import { pagesH } from './pages-h.mjs';
import { TYPE_LABEL } from './render.mjs';
// 첫 공개에서 뺀 쪽(미게시). 레시피 3쪽: 식약처 표기 나트륨이 재료 계산과 맞지 않음(0단계 Z-01, 12-12 결정). 원고는 지우지 않는다.
export const HOLD = new Set(['insam-galbitang', 'yangji-haejangguk', 'malgeun-yukgaejang']);
export const PAGES = [...pagesA, ...pagesB, ...pagesC, ...pagesD, ...pagesE, ...pagesF, ...pagesG, ...pagesH].filter(p => !HOLD.has(p.slug)).map((p, _, all) => ({ ...p, _all: all }));
export const GROUPS = [
  ['cut', '한우 부위', '곰탕에 쓰는 사골·꼬리·양지부터 구이용 부위까지, 경락가격으로 보는 부위 이야기'],
  ['cmp', '부위 비교', '두 가지씩 나란히 놓고 값과 쓰임을 견줍니다'],
  ['nutrition', '국·탕 영양', '곰탕·설렁탕·꼬리곰탕의 영양 일반 자료 (청효·지월리 제품 수치 아님)'],
  ['recipe', '레시피', '식약처 공개 레시피와 곰탕 국물로 바꿔 끓일 때의 차이'],
  ['ingredient', '재료', '막국수와 곰탕에 곁들이는 재료'],
  ['buckwheat', '메밀·막국수', '메밀과 막국수의 일반 영양 자료 (지월리 제품 수치 아님)'],
];
export { TYPE_LABEL };
