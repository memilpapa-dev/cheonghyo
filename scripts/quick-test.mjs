// 배포 직전 빠른 시험 (Cloudflare Workers Builds 의 "빌드 명령"에 붙인다. 실패하면 배포가 안 된다).
//   루트 폴더가 board 일 때 빌드 명령:  node ../scripts/quick-test.mjs
//   루트 폴더가 저장소 뿌리일 때:       node scripts/quick-test.mjs
// 바깥 설치 없음(npm install 안 함). 목표 10초 안: 빌드 시간은 세 서비스가 월 6,000분을 나눠 쓴다.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { checkSiteFiles, printProblems } from './check/site-files.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// 비상 스위치: 시험이 엉뚱하게 실패해 급한 수정 배포를 막을 때, 저장소에 빈 파일 scripts/QUICK_TEST_OFF 를 커밋하면 시험을 건너뛴다(배포는 그대로).
// 빌드 변수 QUICK_TEST_OFF=1 도 같다. 다시 켜기 = 그 파일을 지우는 커밋.
if (process.env.QUICK_TEST_OFF === '1' || fs.existsSync(path.join(ROOT, 'scripts/QUICK_TEST_OFF'))) { console.log('빠른 시험 꺼짐(scripts/QUICK_TEST_OFF) → 건너뜀. 급한 배포 뒤 바로 지울 것'); process.exit(0); }
const t0 = Date.now(); let failed = 0;
const step = (name, ok, extra = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${extra ? ' · ' + extra : ''}`); if (!ok) failed++; };

// 1) 설정: 두 wrangler 파일이 같은 Worker·같은 정기 실행을 말하는지, 올릴 폴더가 있는지
const cfg = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1'));
try {
  const a = cfg('wrangler.jsonc'), b = cfg('board/wrangler.jsonc');
  step('wrangler 설정 읽힘', a.name === 'cheonghyo' && b.name === 'cheonghyo', `이름 ${a.name}/${b.name}`);
  step('두 설정의 정기 실행 같음', JSON.stringify(a.triggers) === JSON.stringify(b.triggers), JSON.stringify(a.triggers?.crons));
  step('올릴 폴더 site/ 있음', fs.existsSync(path.join(ROOT, 'site/index.html')));
} catch (e) { step('wrangler 설정 읽힘', false, e.message); }

// 1-2) 밤 로봇의 출처 주소 사본이 출처 등록부와 같은지
try {
  const reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/registry/sources.json'), 'utf8'));
  const want = [...new Set(Object.values(reg.sources || {}).map(s => s.url).filter(u => /^https?:\/\//.test(u || '')))];
  const { SOURCE_URLS } = await import('../board/src/source-urls.js');
  step('출처 주소 사본 = 등록부', JSON.stringify(want) === JSON.stringify(SOURCE_URLS), `${SOURCE_URLS.length}개`);
} catch (e) { step('출처 주소 사본 = 등록부', false, e.message); }

// 2) 소식판 Worker 시험(가짜 DB): 검색 차단·/admin 잠금·화면
const r = spawnSync(process.execPath, ['--test', ...fs.readdirSync(path.join(ROOT, 'board/test')).filter(f => f.endsWith('.test.mjs')).map(f => path.join('test', f))], { cwd: path.join(ROOT, 'board'), encoding: 'utf8' });
const pass = (r.stdout.match(/# pass (\d+)/) || [])[1], fail = (r.stdout.match(/# fail (\d+)/) || [])[1];
step('소식판 시험', r.status === 0, `통과 ${pass} · 실패 ${fail}`);
if (r.status !== 0) console.log(r.stdout.split('\n').filter(l => /^not ok|error:/.test(l.trim())).slice(0, 10).join('\n'));

// 3) 결과물 site/ 검사(쪽 열림·noindex·금지 표현·이력번호·원산지)
const { pages, problems } = checkSiteFiles(path.join(ROOT, 'site'), { searchOpen: process.env.SEARCH_OPEN === '1' });
const bad = problems.filter(p => p.level === '실패'), warn = problems.filter(p => p.level === '주의');
step('site/ 검사', bad.length === 0, `${pages}쪽 · 실패 ${bad.length} · 주의 ${warn.length}`);
printProblems(problems);

console.log(`${failed ? '빠른 시험 실패 → 배포 안 함' : '빠른 시험 통과'} (${((Date.now() - t0) / 1000).toFixed(1)}초)`);
process.exit(failed ? 1 : 0);
