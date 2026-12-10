// 올리기 전 손 점검 한 묶음 (GitHub Actions 없이). 개발방이 main·배포 브랜치에 올리기 전에 돌리고, 끝줄 "통과"를 보고에 붙인다.
//   npm run precheck
// 하는 일(차례대로, 하나라도 실패면 끝줄이 "실패"이고 종료 코드 1):
//   1) 자료 묶기: 레시피·재료 영양·한우 시세·국찌개 영양 (원천 CSV 는 저장소 밖 HANWOO_DATA, 기본 /mnt/project-files/site-content/data)
//   2) npm run gate 와 같은 관문(옛 생성기 1,255쪽 관문, 종료 코드만 봄)
//   3) scripts/check-numbers.mjs 원본↔화면 숫자 대조 (CONTENT_PRIVATE_DIR 기본 /mnt/project-files/site-content/drafts)
//   4) site/ 가 지금 원본으로 새로 만든 것과 같은지 (build:launch 를 임시 폴더로 돌려 비교)
//   5) 빠른 시험(scripts/quick-test.mjs): 소식판 시험 + site/ 검사(쪽 열림·noindex·금지 표현·이력번호·원산지)
// 결과: reports/precheck.md
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const env = { ...process.env };
env.HANWOO_DATA ||= '/mnt/project-files/site-content/data';
env.NUTRITION_DATA ||= env.HANWOO_DATA;
env.CONTENT_PRIVATE_DIR ||= '/mnt/project-files/site-content/drafts';
const rows = []; const t0 = Date.now();
function run(name, args, { cwd = ROOT, tail = 4 } = {}) {
  const s = Date.now();
  const r = spawnSync(process.execPath, args, { cwd, env, encoding: 'utf8', maxBuffer: 64e6 });
  const out = (r.stdout || '') + (r.stderr || '');
  const ok = r.status === 0;
  rows.push({ name, ok, sec: ((Date.now() - s) / 1000).toFixed(1), note: out.trim().split('\n').filter(l => !/^npm notice/.test(l)).slice(-tail).join(' / ').slice(0, 300) });
  console.log(`${ok ? '✓' : '✗'} ${name} (${rows.at(-1).sec}초)`); if (!ok) console.log(out.trim().split('\n').slice(-15).join('\n'));
  return { ok, out };
}

for (const d of [env.HANWOO_DATA, env.CONTENT_PRIVATE_DIR.split(':')[0]]) if (!fs.existsSync(d)) { console.error(`✗ 폴더 없음: ${d} (프로젝트 파일이 붙은 곳에서 돌리세요)`); process.exit(1); }

for (const c of ['cookrcp01', 'ingredient-nutrition', 'hanwoo', 'nutrition-soup']) run(`자료 묶기 ${c}`, [`src/compose/${c}.mjs`], { tail: 1 });
run('관문 (npm run gate)', ['src/build.mjs', '--mode=staging', '--gate-only'], { tail: 8 });
const num = run('숫자 대조 (check-numbers)', ['scripts/check-numbers.mjs'], { tail: 30 });
rows.at(-1).note = (num.out.match(/확인 \d+건 · 틀림 \d+건/) || [rows.at(-1).note])[0];

// site/ 가 원본과 같은지: 새로 만든 결과를 파일마다 비교
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
const b = run('출시 빌드 다시 만들기', ['src/build-launch.mjs', `--out=${tmp}`], { tail: 1 });
if (b.ok) {
  const list = d => { const o = []; const w = (p) => { for (const e of fs.readdirSync(p, { withFileTypes: true })) e.isDirectory() ? w(path.join(p, e.name)) : o.push(path.relative(d, path.join(p, e.name))); }; w(d); return o.sort(); };
  const a = list(path.join(ROOT, 'site')), n = list(tmp);
  const diff = [...new Set([...a, ...n])].filter(f => !a.includes(f) || !n.includes(f) || !fs.readFileSync(path.join(ROOT, 'site', f)).equals(fs.readFileSync(path.join(tmp, f))));
  rows.push({ name: 'site/ 가 최신', ok: diff.length === 0, sec: '0', note: diff.length ? `다른 파일 ${diff.length}개: ${diff.slice(0, 5).join(', ')} → npm run build:launch 후 커밋` : `${a.length}개 파일 같음` });
  console.log(`${diff.length ? '✗' : '✓'} site/ 가 최신 · ${rows.at(-1).note}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
run('빠른 시험 (쪽 열림·noindex·금지 표현·이력번호·원산지·소식판)', ['scripts/quick-test.mjs'], { tail: 12 });

const ok = rows.every(r => r.ok);
let commit = ''; try { commit = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim(); } catch {}
const kst = new Date(Date.now() + 9 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);
const md = `# 올리기 전 손 점검 ${kst} (KST) · 커밋 ${commit}\n\n| 확인 | 결과 | 초 | 메모 |\n|---|---|---|---|\n${rows.map(r => `| ${r.name} | ${r.ok ? '통과' : '실패'} | ${r.sec} | ${r.note.replace(/\|/g, '/')} |`).join('\n')}\n\n**${ok ? '통과' : '실패'}** (${((Date.now() - t0) / 1000).toFixed(0)}초)\n`;
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'reports/precheck.md'), md);
console.log(`\n손 점검 ${ok ? '통과' : '실패'} · 커밋 ${commit} · ${kst} KST · reports/precheck.md`);
process.exit(ok ? 0 : 1);
