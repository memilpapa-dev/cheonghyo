// 검색·AI 검색 관문(S1~S14). 기준과 근거: docs/SEO-GEO-규약.md
//   node scripts/check-seo.mjs [site] [--report]   · 하나라도 막히면 종료 코드 1
// 공개 빌드(site/sitemap.xml 있음)에서만 canonical·구조화 데이터·사이트맵·RSS를 따진다. 미리보기 빌드(noindex)는 S1~S6·S12만.
import fs from 'node:fs'; import path from 'node:path';

const DIR = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--')) || 'site');
const REPORT = process.argv.includes('--report');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== 'assets') walk(p); } else if (f.name === 'index.html') files.push(p); } })(DIR);
const OPEN = fs.existsSync(path.join(DIR, 'sitemap.xml'));
const SM = OPEN ? fs.readFileSync(path.join(DIR, 'sitemap.xml'), 'utf8') : '';
const RSS = fs.existsSync(path.join(DIR, 'rss.xml')) ? fs.readFileSync(path.join(DIR, 'rss.xml'), 'utf8') : '';
const SITE_URL = (SM.match(/<loc>(https?:\/\/[^/<]+)/) || [])[1] || '';

const text = h => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const attr = (h, re) => (h.match(re) || [])[1];
const len = s => [...(s || '')].length;
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

const rows = []; const titles = new Map(), descs = new Map();
let fails = 0;
for (const f of files) {
  const rel = '/' + path.relative(DIR, path.dirname(f)).replace(/\\/g, '/');
  const p = rel === '/' ? '/' : rel + '/';
  const h = fs.readFileSync(f, 'utf8');
  const head = h.slice(0, h.indexOf('</head>'));
  const main = (h.match(/<main[\s\S]*?<\/main>/) || [''])[0];
  const vis = text(main);
  const isLib = p.startsWith('/library/') && p !== '/library/';
  const noindex = /<meta name="robots" content="noindex/.test(head);
  const E = [];
  const title = attr(head, /<title>([^<]*)<\/title>/), desc = attr(head, /<meta name="description" content="([^"]*)"/);
  // S1 제목: 있고, 사이트 안에서 겹치지 않음
  if (!title) E.push('S1 제목 없음'); else { if (titles.has(title)) E.push(`S1 제목 겹침(${titles.get(title)})`); titles.set(title, p); }
  // S2 설명: 40~160자, 겹치지 않음
  if (!desc || len(desc) < 40 || len(desc) > 160) E.push(`S2 설명 길이 ${len(desc)}자(40~160)`);
  else { if (descs.has(desc)) E.push(`S2 설명 겹침(${descs.get(desc)})`); descs.set(desc, p); }
  // S3 h1 하나
  const h1s = main.match(/<h1[\s>]/g) || []; if (h1s.length !== 1) E.push(`S3 h1 ${h1s.length}개`);
  // S4 그림 대체글
  const noAlt = (main.match(/<img(?![^>]*alt="[^"]+")[^>]*>/g) || []).length; if (noAlt) E.push(`S4 alt 없는 그림 ${noAlt}`);
  // S5 화면 맞춤(viewport)·언어
  if (!/name="viewport"/.test(head) || !/<html lang="ko"/.test(h)) E.push('S5 viewport·lang');
  // S6 자료실 쪽 본문 구조: 질문형 제목, 제목 바로 다음 직접 답(40~220자), 출처·확인일이 붙은 표나 그래프, 자료실 안 링크 3개 이상
  if (isLib) {
    const h1 = text(attr(main, /<h1[^>]*>([\s\S]*?)<\/h1>/) || '');
    if (!/[?？]$/.test(h1)) E.push('S6 제목이 질문형 아님');
    const after = main.slice(main.indexOf('</h1>') + 5).trimStart();
    const ans = after.startsWith('<p class="ans" data-answer>') ? text(after.slice(0, after.indexOf('</p>'))) : '';
    if (!ans) E.push('S6 제목 바로 뒤 직접 답 없음'); else if (len(ans) < 40 || len(ans) > 220) E.push(`S6 직접 답 ${len(ans)}자(40~220)`);
    if (!/<(table|figure)[^>]*data-source="[^"]+"[^>]*data-checked="\d{4}-\d{2}-\d{2}"/.test(main)) E.push('S6 출처·확인일 붙은 표·그래프 없음');
    const inLinks = new Set((main.match(/href="\/library\/[^"#]+\/"/g) || []).filter(x => !x.includes(`"${p}"`)));
    if (inLinks.size < 3) E.push(`S6 자료실 안 링크 ${inLinks.size}개(3 이상)`);
  }
  if (OPEN) {
    // S7 색인 열림·정식 주소
    if (noindex && !p.startsWith('/404')) E.push('S7 noindex');
    const can = attr(head, /<link rel="canonical" href="([^"]*)"/);
    if (can !== SITE_URL + p) E.push(`S7 canonical ${can || '없음'}`);
    // S8 공유 카드(og)
    for (const k of ['og:title', 'og:description', 'og:url', 'og:image', 'og:site_name']) if (!head.includes(`property="${k}"`)) E.push(`S8 ${k} 없음`);
    // S9 구조화 데이터: 읽히고, 쪽 종류에 맞는 형식이 있고, 화면 내용과 맞음
    const ld = [...head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => { try { return JSON.parse(m[1]); } catch { E.push('S9 구조화 데이터 JSON 오류'); return {}; } });
    const types = ld.map(o => o['@type']);
    const need = isLib ? ['Article', 'BreadcrumbList'] : { '/': ['WebSite', 'Organization'], '/jiwolli/': ['Restaurant'], '/cheonghyo/': ['Product'], '/story/': ['AboutPage'], '/library/': ['CollectionPage'] }[p] || [];
    for (const t of need) if (!types.includes(t)) E.push(`S9 ${t} 없음`);
    for (const o of ld) {
      if (o['@type'] === 'Article') {
        const h1 = text(attr(main, /<h1[^>]*>([\s\S]*?)<\/h1>/) || '');
        if (o.headline !== h1) E.push('S9 Article 제목 ≠ 화면 제목');
        if (!main.includes(`datetime="${o.datePublished}"`)) E.push('S9 공개일이 화면에 없음');
        if (o.dateModified < o.datePublished) E.push('S9 고친 날이 공개일보다 앞');
        for (const c of o.citation || []) if (!vis.includes(c)) E.push(`S9 출처 '${c}' 화면에 없음`);
        if (!/data-byline/.test(main)) E.push('S10 펴낸 곳·날짜 줄 없음');
      }
      if (o['@type'] === 'Restaurant') {
        if (!vis.includes(o.telephone)) E.push('S9 매장 전화가 화면에 없음');
        if (!vis.includes('설월길36번길 12')) E.push('S9 매장 주소가 화면에 없음');
        const cur = (o.openingHoursSpecification || []).find(s => s.validFrom <= today && today <= s.validThrough);
        if (!cur) E.push('S9 오늘이 든 영업시간 철 없음');
        else if (!vis.includes(`${cur.opens}~${cur.closes}`)) E.push('S9 영업시간이 화면과 다름');
      }
      if (o['@type'] === 'Product') { const pr = Number(o.offers?.price).toLocaleString('ko-KR'); if (!vis.includes(pr)) E.push(`S9 값 ${pr}원이 화면에 없음`); if (!vis.includes(o.name)) E.push('S9 제품 이름이 화면에 없음'); }
      if (o['@type'] === 'AboutPage' && !vis.includes(o.author?.name)) E.push('S9 대표 이름이 화면에 없음');
      if (o['@type'] === 'FAQPage' && !(o.mainEntity || []).every(q => vis.includes(q.name))) E.push('S9 FAQ 질문이 화면에 없음');
    }
    // S11 사이트맵·RSS
    if (!p.startsWith('/404')) {
      const m = SM.match(new RegExp(`<loc>${(SITE_URL + p).replace(/[.?*+^$()[\]{}|\\]/g, '\\$&')}</loc>(<lastmod>[^<]+</lastmod>)?`));
      if (!m) E.push('S11 사이트맵에 없음'); else if (!m[1]) E.push('S11 사이트맵 lastmod 없음');
      if (isLib && !RSS.includes(`<link>${SITE_URL + p}</link>`)) E.push('S11 RSS에 없음');
    }
  }
  // S12 겉치레 금지: 화면에 안 보이는 키워드 숨김
  if (/display:\s*none[^"]*"[^>]*>[^<]{30,}/.test(main) || /<meta name="keywords"/.test(head)) E.push('S12 숨긴 키워드');
  fails += E.length;
  rows.push({ p, ok: E.length === 0, E });
}
// S13 robots.txt(정적 사본): 공개면 모든 검색 로봇 허용 + 사이트맵
if (OPEN) { const rb = fs.readFileSync(path.join(DIR, 'robots.txt'), 'utf8'); if (!/User-agent: \*\s*\nAllow: \//.test(rb) || !/Sitemap:/.test(rb)) { fails++; rows.push({ p: '/robots.txt', ok: false, E: ['S13 robots 허용·사이트맵'] }); } }
// S14 llms.txt 는 두지 않는다(Google 검색은 쓰지 않음, 2026-12-02 문서). 있으면 알림만.
if (fs.existsSync(path.join(DIR, 'llms.txt'))) console.log('알림: llms.txt 있음 — 규약상 두지 않음(S14)');

for (const r of rows) if (!r.ok || REPORT) console.log(`${r.ok ? '통과' : '막힘'} ${r.p}${r.E.length ? '  ' + r.E.join(' / ') : ''}`);
console.log(`검색·AI 관문: ${rows.filter(r => r.ok).length}/${rows.length}쪽 통과 · 막힘 ${fails}건 (${OPEN ? '공개 빌드' : '미리보기 빌드'})`);
process.exit(fails ? 1 : 0);
