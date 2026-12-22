// 단계 출시 계획: 첫날 공개할 '강한 페이지'와 이후 하루 N개 예약 순서를 정한다.
//   node scripts/plan-launch.mjs [--target=450] [--per-day=7]
// 결과: data/schedule/plan.json (페이지별 계층·공개 순번), reports/launch-plan.md (부족분과 먼저 보강할 후보)
//
// 계층(레코드에 tier 가 있으면 그 값을 쓴다)
//   2 핵심: 손으로 쓴 유형(부위·비교·도움·청효), 국·찌개, 소고기 국물, 15개 이상 요리에 쓰이는 재료
//   3 롱테일: 나머지 레시피·재료 페이지
//   (1층 허브는 섹션·범주 목록 화면이라 레코드가 아니다)
// 순번: 0 = 출시일. 첫날 세트는 자동 관문을 통과한 2층 → 부족하면 통과한 3층 중 점수 높은 순으로 target 까지.
//        나머지 통과 페이지는 점수 순으로 하루 per-day 개씩 1, 2, 3… 관문을 통과하지 못한 페이지는 순번을 받지 않는다.
// 승인(status)은 이 스크립트가 정하지 않는다. 검수 판정(review/verdicts)과 plan.json 의 status 로 따로 정한다.
import path from 'node:path'; import fs from 'node:fs';
import { loadRecords, readJson, write } from '../src/lib.mjs';
import { runGates } from '../src/gates/index.mjs';
import { GATE } from '../src/config.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const TARGET = Number(arg('target', 450)), PER_DAY = Number(arg('per-day', 7));
const BEEF = /(소고기|쇠고기|한우|사골|양지|사태|우족|도가니|꼬리)/;

const records = loadRecords(ROOT);
const sources = readJson(path.join(ROOT, 'data/registry/sources.json')).sources;
const evidence = readJson(path.join(ROOT, 'data/registry/brand_evidence.json')).evidence;
const gates = runGates(records, { sources, evidence, verdictDir: path.join(ROOT, 'review/verdicts') });

const usedBy = r => { const b = (r.blocks || []).find(x => x.kind === 'table' && /들어가는 요리$/.test(x.heading || '')); const m = b && /(\d+)개 중/.exec(b.caption || ''); return m ? Number(m[1]) : 0; };
function tierOf(r) {
  if (r.tier != null) return r.tier;
  if (['cut', 'compare', 'guide', 'brand', 'store'].includes(r.type)) return 2;
  if (r.type === 'dish' && (r.category === '국&찌개' || r.brand_relation !== 'none')) return 2;
  if (r.type === 'ingredient' && (usedBy(r) >= 15 || BEEF.test(r.title_key || r.title))) return 2;
  return 3;
}
const score = g => g.value.unique + 2 * g.value.written + 10 * Math.min(g.inbound, 10);

const rows = records.filter(r => r.status !== 'sample').map(r => { const g = gates.get(r.id); return { r, g, tier: tierOf(r), score: score(g) }; });
const pass = rows.filter(x => x.g.autoPass).sort((a, b) => a.tier - b.tier || b.score - a.score);
const launch = pass.slice(0, TARGET);
const rest = pass.slice(TARGET).sort((a, b) => b.score - a.score);

const prev = fs.existsSync(path.join(ROOT, 'data/schedule/plan.json')) ? readJson(path.join(ROOT, 'data/schedule/plan.json')) : {};
const pages = {};
for (const x of rows) pages[x.r.id] = { tier: x.tier, ...(prev.pages?.[x.r.id]?.status ? { status: prev.pages[x.r.id].status } : {}) };
launch.forEach(x => { pages[x.r.id].day = 0; });
rest.forEach((x, i) => { pages[x.r.id].day = 1 + Math.floor(i / PER_DAY); });
write(path.join(ROOT, 'data/schedule/plan.json'), JSON.stringify({
  _note: '단계 출시 계획. day 0 = 출시일, 이후 숫자는 출시일로부터 며칠째 공개. launch_date(또는 LAUNCH_DATE 환경변수)가 정해지면 날짜로 바뀐다. scripts/plan-launch.mjs 가 다시 만든다. status 만 사람이 넣는다.',
  launch_date: prev.launch_date || null, target: TARGET, per_day: PER_DAY, generated_at: new Date().toISOString().slice(0, 10), pages,
}, null, 1));

// 리포트: 부족분과 보강 우선순위
const t2 = rows.filter(x => x.tier === 2);
const t2fail = t2.filter(x => !x.g.autoPass).sort((a, b) => b.score - a.score);
const gap = Math.max(0, TARGET - launch.length);
const days = rest.length ? 1 + Math.floor((rest.length - 1) / PER_DAY) : 0;
const reason = x => [...new Set(x.g.errors.map(e => e.split(' ')[0]))].join(' ');
const need = x => Math.max(0, GATE.minUniqueChars - x.g.value.unique);
const md = `# 단계 출시 계획

- 목표 첫날 공개: ${TARGET}개 · 이후 하루 ${PER_DAY}개
- 자동 관문 통과: **${pass.length}개** (2층 ${pass.filter(x => x.tier === 2).length} · 3층 ${pass.filter(x => x.tier === 3).length}) / 후보 ${rows.length}개
- 첫날 세트: **${launch.length}개**${gap ? ` · 목표보다 **${gap}개 부족**` : ''}
- 예약 줄: ${rest.length}개 → 하루 ${PER_DAY}개면 ${days}일

## 먼저 보강할 2층 후보 (점수 순, 상위 60)
고유 내용(원천 복사·틀 문장 제외)이 모자란 경우가 대부분입니다. 원천에 없는 직접 쓴 내용(고르는 법, 먹는 법, 실패하기 쉬운 곳, 사진)을 더하면 통과합니다.

| id | 걸린 관문 | 고유 내용 | 더 필요 | 원천 비율 |
|---|---|---|---|---|
${t2fail.slice(0, 60).map(x => `| ${x.r.id} | ${reason(x)} | ${x.g.value.unique}자 | ${need(x)}자 | ${(x.g.value.sourceShare * 100).toFixed(0)}% |`).join('\n')}
`;
write(path.join(ROOT, 'reports/launch-plan.md'), md);
console.log(`관문 통과 ${pass.length} → 첫날 ${launch.length}${gap ? ` (목표 ${TARGET}에 ${gap} 부족)` : ''}, 예약 ${rest.length}개 ${days}일. 2층 보강 후보 ${t2fail.length}개 → reports/launch-plan.md`);
