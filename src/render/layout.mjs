import { esc } from '../lib.mjs';
import { SITE } from '../config.mjs';
import { seal, brandFooter } from './brand.mjs';

export function layout(ctx, { title, description, path, body, jsonld = [], noindex = false, nav = 'find', banner = '' }) {
  const prod = ctx.mode === 'production';
  const canonical = ctx.siteUrl ? ctx.siteUrl.replace(/\/$/, '') + path : null;
  const robots = (!prod || noindex) ? '<meta name="robots" content="noindex,nofollow">' : '';
  const fullTitle = path === '/' ? `${SITE.name} | ${SITE.tagline}` : `${title} | ${SITE.name}`;
  const ld = jsonld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('');
  const stageBanner = prod ? '' : `<div class="banner">검수용 미리보기 — 검색엔진 색인 안 함${banner ? ' · ' + esc(banner) : ''}</div>`;
  const cur = k => (nav === k ? ' aria-current="page"' : '');
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#F4F6F9">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}${robots}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:locale" content="ko_KR">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ''}
<link rel="stylesheet" href="${ctx.base}/assets/tokens.css"><link rel="stylesheet" href="${ctx.base}/assets/site.css">
${ld}
</head><body>
${stageBanner}
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="top"><div class="wrap"><a class="logo" href="${ctx.base}/">${seal()}<span><b>${esc(SITE.name)}</b><small>${esc(SITE.tagline)}</small></span></a><a class="ib" href="${ctx.base}/search/" aria-label="검색"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></a></div></header>
<main class="wrap" id="main">${body}
<footer>${brandFooter(ctx)}<p>공공데이터는 출처와 확인일을 각 글 아래에 적습니다. 청효 상품 정보는 최신 표시사항으로 확인된 것만 싣습니다.</p></footer>
</main>
<nav class="botnav" aria-label="주요 메뉴"><a href="${ctx.base}/"${cur('home')}><span class="pl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4Z"/></svg></span>홈</a><a href="${ctx.base}/search/"${cur('find')}><span class="pl"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>자료 찾기</a><a href="${ctx.base}/cheonghyo/"${cur('brand')}><span class="pl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M9 4c0 2 2 2 2 4M13 4c0 2 2 2 2 4"/></svg></span>청효 곰탕</a><a href="${ctx.base}/cheonghyo/store/"${cur('store')}><span class="pl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg></span>매장</a></nav>
<script src="${ctx.base}/assets/site.js" defer></script>
</body></html>`;
}

export const crumbLd = (ctx, items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, ...(ctx.siteUrl ? { item: ctx.siteUrl.replace(/\/$/, '') + it.path } : {}) })),
});
