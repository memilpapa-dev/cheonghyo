// 출시 빌드: 브랜드 쪽 5쪽 + 정보 쪽(자료실 글). 옛 1,255쪽 생성기(build.mjs)는 건드리지 않는다.
//   node src/build-launch.mjs [--out=dist]   ·  SITE_URL 이 있고 SEARCH_OPEN=1 일 때만 색인 허용(그 전엔 모든 쪽 noindex)
import fs from 'node:fs'; import path from 'node:path';
import { write, esc } from './lib.mjs';
import { shell, brandPages } from './render/brand-site.mjs';
import { renderPage } from './library/render.mjs';
import { PAGES, GROUPS, TYPE_LABEL } from './library/pages.mjs';
import { SITE } from './config.mjs';
import { articleLd, published, dateKo, ORG_NAME } from './seo.mjs';
import { source } from './library/data.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const OUT = path.resolve(ROOT, arg('out') || 'dist');
const NEWS = process.env.NEWS_URL || 'https://cheonghyo.beomihub.com/news/';
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
const open = process.env.SEARCH_OPEN === '1' && !!process.env.SITE_URL;
const ctx = { news: NEWS, mode: open ? 'production' : 'staging', siteUrl: process.env.SITE_URL || null, base };
const put = (p, html) => write(path.join(OUT, p.endsWith('.html') ? p : p + 'index.html'), html);

fs.rmSync(OUT, { recursive: true, force: true });
const lib = GROUPS.filter(([t]) => PAGES.some(p => p.type === t)).map(([t, name, d]) => `<section class="cat-group" id="${t}"><h2>${esc(name)}</h2><p class="d">${esc(d)}</p><ul class="cat">${PAGES.filter(p => p.type === t).map((p, i) => `<li><a href="${base}/library/${p.slug}/"><span class="n">${String(i + 1).padStart(2, '0')}</span><b>${esc(p.title)}</b><small>${esc(p.answer.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1').slice(0, 70))}…</small></a></li>`).join('')}</ul></section>`).join('');
for (const bp of brandPages(ctx, { libraryLinks: lib })) put(bp.path, bp.html);
const plain = t => t.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');
for (const P of PAGES) {
  const p = `/library/${P.slug}/`, description = plain(P.answer);
  const dates = published(p, { record: open }); // 새 쪽은 공개 빌드 때 오늘 날짜가 data/library/published.json 에 남는다
  const ld = dates ? articleLd(ctx, P, { description, dates, typeLabel: TYPE_LABEL[P.type], sourceNames: [...new Set([...P.sources, ...(P.refs || [])])].map(i => source(i).name) }) : [];
  const html = shell(ctx, { title: P.title, description, path: p, nav: 'library', ogType: 'article', jsonld: ld, mainAttrs: `data-page-type="${P.type === 'cmp' ? 'cmp' : P.type}" data-relation="${P.rel}"`, body: renderPage(base, P, dates) });
  put(p, html);
}
// 소식판(/news/, Worker)이 같은 머리·메뉴·바닥을 쓰도록 틀을 내보낸다. Worker 가 @@…@@ 자리를 채운다(직접 열면 404).
write(path.join(OUT, 'assets/brand/news.tpl'), shell(ctx, { title: '@@TITLE@@', description: '@@DESC@@', path: '@@PATH@@', nav: 'news', body: '@@BODY@@' }).replace('</head>', '@@HEAD@@</head>'));
put('/404.html', shell(ctx, { title: '페이지를 찾을 수 없어요', description: '없는 페이지', path: '/404.html', nav: '', body: `<section class="chap shell"><h1 class="qh">페이지를 찾을 수 없어요</h1><p class="prose">주소가 바뀌었거나 아직 없는 자료입니다.</p><div class="cta-row"><a class="btn main" href="${base}/">홈으로<i>→</i></a><a class="btn sub" href="${base}/library/">자료실<i>→</i></a></div></section>` }));
fs.mkdirSync(path.join(OUT, 'assets/brand'), { recursive: true });
for (const f of ['tokens.css', 'brand.css']) fs.copyFileSync(path.join(ROOT, 'theme/brand', f), path.join(OUT, 'assets/brand', f));
fs.copyFileSync(path.join(ROOT, 'static/brand.js'), path.join(OUT, 'assets/brand/brand.js'));
fs.cpSync(path.join(ROOT, 'static/photos'), path.join(OUT, 'assets/photos'), { recursive: true });
fs.cpSync(path.join(ROOT, 'static/media'), path.join(OUT, 'assets/media'), { recursive: true });
write(path.join(OUT, 'robots.txt'), open ? `User-agent: *\nAllow: /\n\nSitemap: ${process.env.SITE_URL.replace(/\/$/, '')}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
if (open) {
  const u = process.env.SITE_URL.replace(/\/$/, '');
  // lastmod = 그 쪽을 처음 올린 때나 내용을 고친 때(published.json). 화면 틀만 바뀐 날은 lastmod 를 올리지 않는다.
  const lm = x => { const d = published(x); return d ? `<lastmod>${d.modified}</lastmod>` : ''; };
  write(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/jiwolli/', '/cheonghyo/', '/story/', '/library/', ...PAGES.map(p => `/library/${p.slug}/`)].map(x => `<url><loc>${esc(u + x)}</loc>${lm(x)}</url>`).join('\n')}\n</urlset>\n`);
  // RSS: 네이버 서치어드바이저에 제출해 새 자료실 쪽을 빨리 알린다. 최근 공개 순.
  const items = PAGES.map(P => ({ P, d: published(`/library/${P.slug}/`) })).sort((a, b) => b.d.published.localeCompare(a.d.published));
  write(path.join(OUT, 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(ORG_NAME)} 자료실</title><link>${esc(u)}/library/</link><description>한우 부위·곰탕·막국수 자료를 공공자료로 정리합니다.</description><language>ko</language>\n${items.map(({ P, d }) => `<item><title>${esc(P.title)}</title><link>${esc(u)}/library/${P.slug}/</link><guid>${esc(u)}/library/${P.slug}/</guid><pubDate>${new Date(d.published).toUTCString()}</pubDate><description>${esc(plain(P.answer))}</description></item>`).join('\n')}\n</channel></rss>\n`);
}
console.log(`완료: ${ctx.mode} · 브랜드 5 + 정보 ${PAGES.length}쪽 → ${path.relative(ROOT, OUT)}/`);
