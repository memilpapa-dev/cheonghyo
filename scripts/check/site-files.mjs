// site/ 폴더(올라갈 결과물)를 파일로 검사: 쪽 열림(빈 쪽·깨진 안쪽 링크), noindex·robots, 금지 표현, 이력번호·원산지 표기.
// 예전 GitHub Actions site-check 가 하던 확인을 결제 없이 손·배포 빌드에서 돌리려고 만든 것.
import fs from 'node:fs'; import path from 'node:path';
import { auditPage, internalLinks } from '../../board/src/audit-rules.js';

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
// 출시 세트에 꼭 있어야 하는 쪽(브랜드 5 + 404). 자료실 글은 목록 쪽 링크로 따라가며 확인한다.
export const MUST = ['/', '/cheonghyo/', '/jiwolli/', '/story/', '/library/', '/404.html'];

export function checkSiteFiles(siteDir, { searchOpen = false } = {}) {
  const problems = []; const add = (level, rule, p, note) => problems.push({ level, rule, path: p, note });
  if (!fs.existsSync(siteDir)) return { pages: 0, problems: [{ level: '실패', rule: '쪽 열림', path: siteDir, note: 'site/ 폴더 없음 (npm run build:launch)' }] };
  const files = walk(siteDir);
  const urlOf = f => '/' + path.relative(siteDir, f).split(path.sep).join('/').replace(/index\.html$/, '');
  const exists = u => { const f = path.join(siteDir, decodeURIComponent(u)); return fs.existsSync(u.endsWith('/') ? path.join(f, 'index.html') : f) || fs.existsSync(path.join(f, 'index.html')); };
  for (const u of MUST) if (!exists(u)) add('실패', '쪽 열림', u, '꼭 있어야 하는 쪽이 없음');
  const htmls = files.filter(f => f.endsWith('.html'));
  for (const f of htmls) {
    const u = urlOf(f); const html = fs.readFileSync(f, 'utf8');
    if (html.length < 500) add('실패', '쪽 열림', u, `쪽이 너무 짧음 (${html.length}바이트)`);
    for (const p of auditPage(u, html, { searchOpen })) problems.push(p);
    for (const l of internalLinks(html)) if (!exists(l)) add('실패', '쪽 열림', u, `깨진 안쪽 링크 ${l}`);
  }
  const robots = fs.existsSync(path.join(siteDir, 'robots.txt')) ? fs.readFileSync(path.join(siteDir, 'robots.txt'), 'utf8') : '';
  if (!searchOpen && !/Disallow:\s*\/\s*$/m.test(robots)) add('실패', 'noindex', '/robots.txt', '검색 닫힘인데 robots.txt 가 전체 차단이 아님');
  if (searchOpen) {
    const sm = path.join(siteDir, 'sitemap.xml');
    if (!fs.existsSync(sm)) add('실패', '사이트맵', '/sitemap.xml', '검색 열림인데 사이트맵 없음');
    else { const locs = [...fs.readFileSync(sm, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname); for (const l of locs) if (!exists(l)) add('실패', '사이트맵', l, '사이트맵에 있는데 파일 없음'); }
  }
  return { pages: htmls.length, problems };
}

export function printProblems(problems, max = 30) {
  for (const p of problems.slice(0, max)) console.log(`  ${p.level === '실패' ? '✗' : '△'} [${p.rule}] ${p.path} ${p.note}`);
  if (problems.length > max) console.log(`  … ${problems.length - max}건 더`);
}
