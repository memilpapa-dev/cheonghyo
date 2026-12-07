// 첫날 공개 쪽수 세기: 자동 관문 통과 → 통합 계획의 '주제 밖'·'거의 같은 쪽' 보류 규칙 적용 → 유형별 실제 개수.
//   CONTENT_PRIVATE_DIR=/mnt/project-files/site-content/drafts node scripts/launch-count.mjs
// 결과: reports/launch-count.md (사람용), reports/launch-count.json (쪽 목록)
// 규칙은 아래 목록이 전부다. 바꾸려면 목록만 고친다.
import path from 'node:path'; import fs from 'node:fs';
import { loadRecords, readJson, write } from '../src/lib.mjs';
import { runGates } from '../src/gates/index.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const records = loadRecords(ROOT).filter(r => r.status !== 'sample');
const sources = readJson(path.join(ROOT, 'data/registry/sources.json')).sources;
const evidence = readJson(path.join(ROOT, 'data/registry/brand_evidence.json')).evidence;
const gates = runGates(records, { sources, evidence, verdictDir: path.join(ROOT, 'review/verdicts') });

const name = r => r.title.replace(/ (영양|만드는 법|들어가는 요리|열량).*$/, '').trim();
const BEEF = /(소고기|쇠고기|소불고기|갈비|사골|양지|사태|꼬리|곰탕|스테이크|육개장|선짓국|해장국|국밥)/;

// 1) 주제 밖: 국물·한우·한식 밥상과 거리가 먼 것
const OFF_FOOD_CAT = new Set(['볶음류', '구이류', '밥류']); // 소고기 들어간 것은 예외로 남김
const OFF_FOOD = new Set(['스파게티', '라멘', '라면', '쌀국수', '짜장면', '자장면', '짜장밥', '짬뽕', '쫄면', '우동', '어묵 우동', '월남쌈', '만두', '김치만두', '고기만두', '감자스프', '땅콩죽', '초밥', '김밥', '삼각김밥', '카레라이스']);
const OFF_ING = new Set(['아보카도', '아몬드', '아스파라거스', '바질', '발사믹식초', '바나나', '베이컨', '버터', '비트', '참외', '치즈', '칠리소스', '캐슈넛', '케일', '키위', '콜라비', '마요네즈', '오레가노', '오렌지', '오렌지주스', '파인애플', '파슬리', '플레인요거트', '포도주스', '레몬', '레몬즙', '로즈마리', '생크림', '스파게티', '소주', '타임', '토마토페이스트', '토마토소스', '올리브유', '두유', '우유', '방울토마토', '토마토', '연어', '라면', '굴소스', '피망', '배즙']);
// 2) 거의 같은 쪽: 대표 쪽 하나로 묶을 것 (묶음 쪽은 출시 후 하나씩)
const DUP = {
  '된장국': ['애호박 감자된장국', '아욱 된장국', '배추 된장국', '얼갈이 된장국', '근대 된장국', '두부 된장국', '해물 된장국', '미소된장국', '무 된장국', '냉이 된장국', '시금치 된장국', '시래기 된장국', '열무 된장국', '배추된장국', '단호박배추된장국'],
  '미역국': ['참치 미역국', '건새우 미역국', '홍합 미역국', '감자미역국'],
  '어묵탕': ['어묵국', '어묵국(어묵탕)'],
  '대구 매운탕': ['대구지리'],
  '두부찌개': ['된장 두부찌개'],
  '청국장찌개': ['두부 청국장찌개'],
  '파프리카': ['빨간파프리카'], '다시마': ['다시마육수'], '멸치': ['멸치육수'], '된장': ['저염된장'],
};
const dupOf = {}; for (const [k, vs] of Object.entries(DUP)) for (const v of vs) dupOf[v] = k;
// 같은 음식의 레시피 쪽과 영양 쪽 → 레시피 쪽에 영양 표를 붙여 하나로 (영양 쪽 보류)
const recipeNames = new Set(records.filter(r => r.type === 'dish' && !r.id.startsWith('dish-nut-') && gates.get(r.id)?.autoPass).map(name));

const TYPE = r => r.type === 'cut' ? '한우 부위' : r.type === 'compare' ? '한우 부위 비교'
  : r.type === 'store' ? '매장 안내' : r.type === 'ingredient' ? '재료' : r.id.startsWith('dish-nut-') ? '국·찌개 등 영양' : r.type === 'dish' ? '음식(레시피)' : r.type;

const rows = [];
for (const r of records) {
  const g = gates.get(r.id); const n = name(r); const t = TYPE(r);
  let hold = null;
  if (!g.autoPass) hold = '관문 불통(내용 얇음·중복 등)';
  else if (r.type === 'ingredient' && OFF_ING.has(n)) hold = '주제 밖';
  else if (r.id.startsWith('dish-nut-') && (OFF_FOOD.has(n) || (OFF_FOOD_CAT.has(r.category) && !BEEF.test(n)))) hold = '주제 밖';
  else if (dupOf[n]) hold = `거의 같은 쪽 → '${dupOf[n]}'에 묶음`;
  else if (r.id.startsWith('dish-nut-') && recipeNames.has(n.replace(/ /g, '')) ) hold = '레시피 쪽과 같은 음식 → 합침';
  else if (r.id.startsWith('dish-nut-') && [...recipeNames].some(x => x === n)) hold = '레시피 쪽과 같은 음식 → 합침';
  rows.push({ id: r.id, type: t, name: n, open: !hold, hold });
}
const by = (f) => rows.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
const open = rows.filter(x => x.open);
const pass = rows.filter(x => x.hold !== '관문 불통(내용 얇음·중복 등)');
const typesOrder = ['매장 안내', '한우 부위', '한우 부위 비교', '국·찌개 등 영양', '음식(레시피)', '재료'];
const openBy = by(x => x.open ? x.type : '_'), passBy = rows.reduce((m, x) => { if (x.hold !== '관문 불통(내용 얇음·중복 등)') m[x.type] = (m[x.type] || 0) + 1; return m; }, {});
const heldPass = pass.filter(x => !x.open);
let md = `# 첫날 공개 쪽수 (실측 ${new Date().toISOString().slice(0, 10)})\n\n원고 ${rows.length}쪽 · 자동 관문 통과 ${pass.length} · 보류 규칙 후 첫날 ${open.length}\n\n| 유형 | 관문 통과 | 첫날 공개 |\n|---|---|---|\n` +
  typesOrder.map(t => `| ${t} | ${passBy[t] || 0} | ${openBy[t] || 0} |`).join('\n') + `\n\n## 관문 통과했지만 보류 (${heldPass.length})\n\n` +
  Object.entries(heldPass.reduce((m, x) => { const k = x.hold.startsWith('거의') ? '거의 같은 쪽' : x.hold; (m[k] ||= []).push(`${x.name}(${x.type})`); return m; }, {}))
    .map(([k, v]) => `### ${k} ${v.length}\n${v.join(', ')}`).join('\n\n') + '\n';
write(path.join(ROOT, 'reports/launch-count.md'), md);
write(path.join(ROOT, 'reports/launch-count.json'), JSON.stringify({ open: open.map(x => x.id), held: heldPass }, null, 1));
console.log(md.split('## 관문')[0]); console.log('보류:', by(x => x.open ? 'open' : x.hold.split(' →')[0]));
