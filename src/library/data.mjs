// 출시 정보 쪽 자료 접근. 글 속 숫자는 모두 여기서 읽어 문장에 끼운다(범이 규약 §2.2: 숫자는 자료 칸에 묶는다).
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const J = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/library', n), 'utf8'));
const A = J('auction.json'), C = J('consumer.json'), K = J('kfic.json'), M = J('mfds.json'), R = J('recipes.json');
const SRC = J('../registry/sources.json').sources;
SRC['cheonghyo-owner'] = { name: '청효 대표 확인 사실 (브랜드 글 3편·제품 용량과 가격·매장 메뉴)', checked_at: '2026-12-10', as_of: '대표 직접 확인' };
export const won = n => `${Math.round(n).toLocaleString('ko-KR')}원`;
export const num = (n, d = 0) => Number(n).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const source = id => SRC[id];
export function auc(part, grade = '전체') {
  const r = A.rows.find(x => x.part === part && x.grade === grade);
  if (!r) throw new Error(`경락 자료 없음: ${part} ${grade}`);
  const [heads, avg, carcass, max, min, amount, weight] = r.v; return { heads, avg, carcass, max, min, amount, weight };
}
export const AUC_MONTH = '2026년 10월';
const AS = J('auction-sex.json');
export function aucSex(part, sex, grade = '전체') {
  const r = AS.rows.find(x => x.part === part && x.sex === sex && x.grade === grade);
  if (!r) throw new Error(`성별 경락 자료 없음: ${part} ${sex} ${grade}`);
  const [heads, avg, carcass, max, min, amount, weight] = r.v; return { heads, avg, carcass, max, min, amount, weight };
}
export function cons(part, grade) {
  const r = C.rows.find(x => x.part === part && x.grade === grade); if (!r) throw new Error(`소비자가격 없음: ${part} ${grade}`);
  return { months: C.months, v: r.v };
}
export function kfic(name) { const r = K.rows.find(x => x.name === name); if (!r) throw new Error(`영양 자료 없음: ${name}`); return r; }
export function mfds(name, basis) { return M.rows.filter(x => x.name === name && (!basis || x.basis === basis)); }
// 자료에 적힌 '식품중량'을 모두 먹는다고 보고 곱한 값(100g·100mL 기준값 × 중량)
export const bowl = r => ({ weight: r.weight, unit: r.basis.replace('100', '').replace('ml', 'mL'), kcal: r.kcal * r.weight / 100, sodium: r.sodium * r.weight / 100 });
// 식당 음식 1인분 (2012년 외식 영양성분 자료집). 식약처 통합자료의 '식품중량'과 달리 1인분이라고 적힌 값이다
const S = J('serving.json');
export const serving = name => { const r = S.rows.find(x => x.name === name); if (!r) throw new Error(`1인분 자료 없음: ${name}`); return r; };
export const recipe = name => { const r = R.rows.find(x => x.name === name); if (!r) throw new Error(`레시피 없음: ${name}`); return r; };
export const SHOP = 'https://mkt.shopping.naver.com/link/6ae5aab7948a054a699bdf99';
