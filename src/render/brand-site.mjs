// 브랜드 쪽(홈·지월리·청효·대표 인사·자료실): 시안 3 이식. 문구·구성은 brand/pages/*.html 에 그대로 두고, 여기선 틀(머리·메뉴·바닥)만 만든다.
// 스타일은 theme/brand/*.css (규약서 v1.1 변수만). 쪽 안 링크는 {{b}}(BASE_PATH), 스마트스토어는 {{shop}}.
import fs from 'node:fs';
import path from 'node:path';
import { esc } from '../lib.mjs';
import { SITE, BRAND } from '../config.mjs';
import { brandLd, ldTags } from '../seo.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const frag = name => fs.readFileSync(path.join(ROOT, 'brand/pages', `${name}.html`), 'utf8');
const MAP = a => `https://map.naver.com/p/search/${encodeURIComponent(a)}`;

const NAV = [
  ['홈', '/', 'home'], ['지월리 메밀향', '/jiwolli/', 'jiwolli'], ['청효 한우곰탕', '/cheonghyo/', 'cheonghyo'],
  ['자료실', '/library/', 'library'], ['소식', '@news', 'news'], ['매장 안내', '/jiwolli/#visit', 'visit'], ['온라인 구매', SITE.shopUrl, 'shop'],
];

export function shell(ctx, { title, description, path: p, body, nav, mainAttrs = '', jsonld = [], image = '/assets/photos/cheonghyo-gomtang-visual.webp', ogType = 'website' }) {
  const b = ctx.base;
  // 소식판(/news/)은 Worker 쪽이라 빌드와 같은 주소(ctx.news, 절대 주소)로 건다 — 정적 쪽 관문이 없는 쪽으로 세지 않게
  const href = h => (h === '@news' ? ctx.news || '/news/' : h.startsWith('http') ? h : b + h);
  const canonical = ctx.siteUrl ? ctx.siteUrl.replace(/\/$/, '') + p : null;
  const robots = ctx.mode === 'production' && !ctx.noindexAll ? '' : '<meta name="robots" content="noindex,nofollow">';
  const S = BRAND.store;
  // 소식 링크(data-news)는 소식판에 글·시세가 하나도 없으면 Worker 가 화면에서 뺀다(빈 쪽으로 보내지 않기).
  const nd = k => (k === 'news' ? ' data-news="hide"' : '');
  const desk = NAV.map(([t, h, k]) => `<a class="ul m3" href="${esc(href(h))}"${k === nav ? ' aria-current="page"' : ''}${nd(k)}>${esc(t)}</a>`).join('');
  const over = NAV.map(([t, h, k]) => `<li${nd(k)}><a href="${esc(href(h))}"${k === nav ? ' aria-current="page"' : ''}><small aria-hidden="true"></small>${esc(t)}</a></li>`).join('');
  const full = p === '/' ? `${SITE.brandTitle}` : `${title} | ${SITE.brandTitle}`;
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta name="naver-site-verification" content="8cbe033956013f4c7d4c6f440ab93eeac96e6343">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}${robots}
<meta property="og:type" content="${ogType}"><meta property="og:site_name" content="${esc(SITE.brandTitle)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:locale" content="ko_KR">${canonical ? `<meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(ctx.siteUrl.replace(/\/$/, '') + image)}">` : ''}<meta name="twitter:card" content="summary_large_image">
${ctx.siteUrl ? `<link rel="alternate" type="application/rss+xml" title="${esc(SITE.brandTitle)} 자료실" href="${b}/rss.xml">` : ''}${robots ? '' : ldTags(jsonld)}
<script>document.documentElement.classList.add('js')</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400&family=Noto+Serif+KR:wght@500;600&family=Noto+Sans+KR:wght@400;500;600&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.min.css">
<link rel="stylesheet" href="${b}/assets/brand/tokens.css"><link rel="stylesheet" href="${b}/assets/brand/brand.css">
</head><body>
<a class="skip" href="#main">본문 바로가기</a>
<header><div class="head shell"><a class="wordmark" href="${b}/">Jiwolli<i>&amp;</i>Cheonghyo</a><nav class="desktop" aria-label="주 메뉴">${desk}</nav><button class="burger" aria-label="메뉴 열기" aria-expanded="false" aria-controls="menu"><span></span><span></span></button></div></header>
<div class="overlay" id="menu"><nav aria-label="전체 메뉴"><ol>${over}</ol></nav><p class="foot-note">지월리 메밀향 &amp; 청효 한우곰탕</p></div>
<main id="main"${mainAttrs ? ' ' + mainAttrs : ''}>
${body}
</main>
<footer><div class="foot shell"><div><p class="big">Jiwolli <i>&amp;</i><br>Cheonghyo</p><nav aria-label="하단 메뉴"><a class="ul m3" href="${b}/">홈</a><a class="ul m3" href="${b}/story/">대표 인사</a><a class="ul m3" href="${b}/library/">자료실</a><a class="ul m3" href="${b}/jiwolli/#visit">매장 안내</a><a class="ul m3" href="${SITE.shopUrl}">온라인 구매</a></nav></div><div><details><summary>매장 정보 <span aria-hidden="true">+</span></summary><p>${esc(S.name)} · ${esc(S.address)}<br>${S.hours.map(esc).join('<br>')}<br>${esc(S.closed)}<br>${esc(S.phone)}</p></details><p>© JIWOLLI &amp; CHEONGHYO</p></div></div></footer>
<script src="${b}/assets/brand/brand.js"></script>
</body></html>`;
}

// 메뉴·가격표: config 값 그대로 (가격은 대표 확인 2026-12-22)
const menuTables = () => BRAND.store.menu.map(g => `<div class="tbl"><table><caption>${esc(g.group)}</caption><tbody>${g.items.map(([n, v]) => `<tr><th scope="row">${esc(n)}</th><td class="num">${v.toLocaleString('ko-KR')}원</td></tr>`).join('')}</tbody></table>${g.note ? `<p class="src">${esc(g.note)}</p>` : ''}</div>`).join('');
const labelTable = () => { const P = BRAND.product; return `<div class="tbl"><table><caption>표시사항</caption><tbody>${P.label.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div><ul class="notes">${P.cautions.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`; };
const clips = b => `<div class="photos">${BRAND.product.clips.map(([f, t, d, alt]) => `<figure><video class="sq" muted loop playsinline controls preload="none" poster="${b}/assets/media/gomtang-${f}.webp" src="${b}/assets/media/gomtang-${f}.mp4" aria-label="${esc(alt)}"></video><figcaption>${esc(t)} · ${esc(d)}</figcaption></figure>`).join('')}</div>`;

const fill = (ctx, name) => frag(name).replace('{{menu}}', menuTables).replace('{{label}}', labelTable).replace('{{clips}}', () => clips(ctx.base)).replaceAll('{{b}}', ctx.base).replaceAll('{{shop}}', SITE.shopUrl).replaceAll('{{news}}', ctx.news || '/news/').replaceAll('{{map}}', MAP(BRAND.store.address));

export function brandPages(ctx, { libraryLinks = '' } = {}) {
  const IMG = { '/jiwolli/': '/assets/photos/hwangtae-bibim-makguksu.webp' };
  const P = (p, nav, title, description, name) => ({ path: p, html: shell(ctx, { title, description, path: p, nav, image: IMG[p], jsonld: brandLd(ctx, p, { title, description }), body: fill(ctx, name).replace('{{library}}', libraryLinks) }) });
  return [
    P('/', 'home', '지월리 메밀향 & 청효 한우곰탕', '경기도 광주 지월리 메밀향 막국수와 가정에서 만나는 청효 한우곰탕. 서로 다른 맛, 하나의 기준.', 'index'),
    P('/jiwolli/', 'jiwolli', '지월리 메밀향', '경기도 광주시 초월읍 자가제면 막국수 전문점 지월리 메밀향. 들기름·참기름·황태비빔·비빔·한우 사골 물막국수.', 'jiwolli'),
    P('/cheonghyo/', 'cheonghyo', '청효 한우곰탕', '1++ 한우 사골·꼬리·도가니·모둠뼈를 무쇠 가마솥에서 7시간씩 세 번, 총 21시간 끓인 청효 한우곰탕. 조미료·추출물·분말 무첨가.', 'cheonghyo'),
    P('/story/', 'story', '대표 인사', '2003년 IT 분야에서 일을 시작해 2017년 외식업에 들어선 대표 최근영이, 지월리 메밀향과 청효 한우곰탕을 운영하며 지키는 음식의 기준을 전합니다.', 'story'),
    P('/library/', 'library', '식재료 자료실', '곰탕에 쓰는 한우 부위의 경락가격과 부위 비교, 곰탕·설렁탕·막국수 영양을 공공자료로 정리하고 출처와 확인일을 함께 적은 자료실입니다.', 'library'),
  ];
}
