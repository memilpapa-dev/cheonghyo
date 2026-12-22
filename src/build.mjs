// 빌드: content/records/*.json → 품질 관문 → dist/ 정적 HTML
//   node src/build.mjs --mode=staging      검수용. 모든 초안을 그리되 전부 noindex, 사이트맵 없음
//   node src/build.mjs --mode=production   승인+관문 통과+검수 pass 만. SITE_URL 필수. sitemap/robots 생성
import fs from 'node:fs';
import path from 'node:path';
import { loadRecords, readJson, write, esc } from './lib.mjs';
import { SECTIONS } from './config.mjs';
import { runGates, isPublishable } from './gates/index.mjs';
import { brandPages } from './render/brand-site.mjs';
import { detailPage, hubPages, homePage, searchPage, notFound, aboutPage, urlOf } from './render/pages.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const mode = arg('mode') || 'staging';
const gateOnly = process.argv.includes('--gate-only');
const siteUrl = process.env.SITE_URL || null;
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
if (mode === 'production' && !siteUrl) { console.error('운영 빌드는 SITE_URL 이 필요합니다 (도메인 연결 시 설정)'); process.exit(1); }

const records = loadRecords(ROOT);
const sources = readJson(path.join(ROOT, 'data/registry/sources.json')).sources;
const evidence = readJson(path.join(ROOT, 'data/registry/brand_evidence.json')).evidence;
const gates = runGates(records, { sources, evidence, verdictDir: path.join(ROOT, 'review/verdicts') });

// 리포트
const rep = [...gates.values()];
const summary = {
  built_at: new Date().toISOString(), mode, total: records.length,
  auto_pass: rep.filter(g => g.autoPass).length,
  publishable: records.filter(r => isPublishable(r, gates.get(r.id))).length,
  by_status: records.reduce((m, r) => ((m[r.status] = (m[r.status] || 0) + 1), m), {}),
};
write(path.join(ROOT, 'reports/gate-report.json'), JSON.stringify({ summary, pages: rep }, null, 2));
write(path.join(ROOT, 'reports/gate-report.md'),
  `# 품질 관문 리포트\n\n${JSON.stringify(summary)}\n\n| id | 자동 | 본문자 | 최대 유사 | 오류 |\n|---|---|---|---|---|\n` +
  rep.map(g => `| ${g.id} | ${g.autoPass ? '통과' : '불통'} | ${g.chars} | ${g.maxSimilarTo || '-'} ${(g.maxSimilarity * 100).toFixed(0)}% | ${g.errors.join('<br>') || '-'} |`).join('\n') + '\n');
console.log('관문:', summary);
for (const g of rep) if (!g.autoPass) console.log(`  ✗ ${g.id}: ${g.errors.join(' / ')}`);
if (gateOnly) process.exit(0);

// 공개 대상 결정
// LAUNCH_ONLY=reports/launch-count.json → 미리보기를 첫날 세트로만 (scripts/launch-count.mjs 결과)
const launchOnly = process.env.LAUNCH_ONLY ? new Set(readJson(path.resolve(ROOT, process.env.LAUNCH_ONLY)).open) : null;
const pubList = (mode === 'production' ? records.filter(r => isPublishable(r, gates.get(r.id))) : records).filter(r => !launchOnly || launchOnly.has(r.id));
const pub = new Map(pubList.map(r => [r.id, r]));
const ctx = { mode, siteUrl, base, pub, sources };
const OUT = path.join(ROOT, 'dist');
fs.rmSync(OUT, { recursive: true, force: true });
const page = (p, html) => write(path.join(OUT, p.endsWith('.html') ? p : p + 'index.html'), html);

for (const r of pubList) page(urlOf(r), detailPage(ctx, r, gates.get(r.id)));
for (const key of Object.keys(SECTIONS)) for (const h of hubPages(ctx, key, pubList.filter(r => r.section === key && r.list !== false))) page(h.path, h.html);
page('/', homePage(ctx, pubList));
page('/search/', searchPage(ctx));
page('/about/', aboutPage(ctx));
page('/404.html', notFound(ctx));
// 브랜드 쪽은 마지막에 써서 옛 홈(/)과 /cheonghyo/ 를 대신한다
for (const bp of brandPages(ctx)) page(bp.path, bp.html);

// 정적 자원 + 검색 색인(공개 페이지만)
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
for (const f of ['tokens.css', 'site.css']) fs.copyFileSync(path.join(ROOT, 'theme', f), path.join(OUT, 'assets', f));
fs.copyFileSync(path.join(ROOT, 'static/site.js'), path.join(OUT, 'assets/site.js'));
fs.mkdirSync(path.join(OUT, 'assets/brand'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'theme/brand/tokens.css'), path.join(OUT, 'assets/brand/tokens.css'));
fs.copyFileSync(path.join(ROOT, 'theme/brand/brand.css'), path.join(OUT, 'assets/brand/brand.css'));
fs.copyFileSync(path.join(ROOT, 'static/brand.js'), path.join(OUT, 'assets/brand/brand.js'));
fs.cpSync(path.join(ROOT, 'static/photos'), path.join(OUT, 'assets/photos'), { recursive: true });
write(path.join(OUT, 'assets/search-index.json'), JSON.stringify(pubList.map(r => ({ u: base + urlOf(r), t: r.title, q: r.question, a: r.answer, k: (r.keywords || []).join(' '), s: SECTIONS[r.section].label }))));

// robots / sitemap
if (mode === 'production') {
  const u = siteUrl.replace(/\/$/, '');
  const urls = ['/', ...Object.keys(SECTIONS).map(k => `/${k}/`), ...pubList.map(urlOf)];
  write(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(p => { const r = pubList.find(x => urlOf(x) === p); return `<url><loc>${esc(u + p)}</loc>${r?.updated_at || r?.checked_at ? `<lastmod>${r.updated_at || r.checked_at}</lastmod>` : ''}</url>`; }).join('\n') + '\n</urlset>\n');
  write(path.join(OUT, 'robots.txt'), `User-agent: *\nDisallow: /search/\nAllow: /\n\nSitemap: ${u}/sitemap.xml\n`);
} else {
  write(path.join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
}
console.log(`완료: ${mode} · 상세 ${pubList.length}개 → dist/`);
