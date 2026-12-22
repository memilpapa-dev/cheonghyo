// 검색·AI 검색용 머리 정보(구조화 데이터·공개일·사이트맵·RSS). 근거와 기준: docs/SEO-GEO-규약.md
// 원칙: 구조화 데이터에는 화면에 보이는 사실만 넣는다(Google 구조화 데이터 일반 가이드라인). 대표 문구는 고치지 않는다.
import fs from 'node:fs'; import path from 'node:path';
import { SITE, BRAND } from './config.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUB_FILE = path.join(ROOT, 'data/library/published.json');
export const ORG_NAME = SITE.brandTitle; // '지월리 메밀향 & 청효 한우곰탕'
export const OWNER = { name: '최근영', job: '대표' }; // 대표 인사 쪽(brand/pages/story.html)에 보이는 이름

// 한국 시각 ISO (예: 2026-12-13T10:15:40+09:00)
export function nowKst() { const t = new Date(Date.now() + 9 * 3600e3); return t.toISOString().slice(0, 19) + '+09:00'; }
export const dateKo = iso => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };

// 쪽마다 처음 공개한 때. 목록에 없는 쪽(새로 올리는 쪽)은 빌드한 날로 채워 파일에 남긴다 → 배포 커밋에 함께 넣을 것.
let PUB = null;
export function published(p, { record = false } = {}) {
  PUB ??= JSON.parse(fs.readFileSync(PUB_FILE, 'utf8'));
  if (!PUB.pages[p] && record) { PUB.pages[p] = { published: nowKst() }; fs.writeFileSync(PUB_FILE, JSON.stringify(PUB, null, 1) + '\n'); }
  const e = PUB.pages[p]; if (!e) return null;
  return { published: e.published, modified: e.modified || e.published };
}

const abs = (ctx, p) => (ctx.siteUrl || '').replace(/\/$/, '') + p;
const org = ctx => ({ '@type': 'Organization', '@id': abs(ctx, '/#org'), name: ORG_NAME, url: abs(ctx, '/') });
const crumbs = (ctx, items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(ctx, p) })) });

// 매장 영업시간: 화면 표기 "동계(10~2월) 11:00~15:00 · 하계(3~9월) 11:00~19:00 · 매주 일요일 정기휴무"를 지금 철과 다음 철로 풀어 쓴다.
function seasons(today = nowKst().slice(0, 10)) {
  const y = +today.slice(0, 4), m = +today.slice(5, 7);
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const lastFeb = yy => `${yy}-02-${new Date(Date.UTC(yy, 2, 0)).getUTCDate()}`;
  const W = (from, to) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens: '11:00', closes: '15:00', validFrom: from, validThrough: to });
  const S = (from, to) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens: '11:00', closes: '19:00', validFrom: from, validThrough: to });
  if (m >= 3 && m <= 9) return [S(`${y}-03-01`, `${y}-09-30`), W(`${y}-10-01`, lastFeb(y + 1))];
  const wy = m >= 10 ? y : y - 1; // 겨울철이 시작한 해
  return [W(`${wy}-10-01`, lastFeb(wy + 1)), S(`${wy + 1}-03-01`, `${wy + 1}-09-30`)];
}

// 브랜드 쪽(5쪽) 구조화 데이터
export function brandLd(ctx, p, { title, description }) {
  const home = ['홈', '/'];
  if (p === '/') return [
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': abs(ctx, '/#site'), name: ORG_NAME, url: abs(ctx, '/'), inLanguage: 'ko-KR', publisher: { '@id': abs(ctx, '/#org') } },
    { '@context': 'https://schema.org', ...org(ctx), description },
  ];
  if (p === '/jiwolli/') { const S = BRAND.store; return [
    { '@context': 'https://schema.org', '@type': 'Restaurant', '@id': abs(ctx, '/jiwolli/#store'), name: S.name, url: abs(ctx, '/jiwolli/'), description, image: [abs(ctx, '/assets/photos/hwangtae-bibim-makguksu.webp'), abs(ctx, '/assets/photos/store-inside.webp')],
      telephone: S.phone, servesCuisine: '막국수', parentOrganization: { '@id': abs(ctx, '/#org') },
      address: { '@type': 'PostalAddress', streetAddress: '초월읍 설월길36번길 12 1층', addressLocality: '광주시', addressRegion: '경기도', addressCountry: 'KR' },
      openingHoursSpecification: seasons() },
    crumbs(ctx, [home, [title, p]]),
  ]; }
  if (p === '/cheonghyo/') return [
    { '@context': 'https://schema.org', '@type': 'Product', '@id': abs(ctx, '/cheonghyo/#product'), name: '청효 한우곰탕', description, image: [abs(ctx, '/assets/photos/cheonghyo-gomtang-visual.webp'), abs(ctx, '/assets/photos/cheonghyo-gomtang-pack.webp')],
      brand: { '@type': 'Brand', name: '청효' }, weight: { '@type': 'QuantitativeValue', value: 550, unitCode: 'GRM' },
      offers: { '@type': 'Offer', price: 13000, priceCurrency: 'KRW', url: SITE.shopUrl, seller: { '@id': abs(ctx, '/#org') } } },
    crumbs(ctx, [home, [title, p]]),
  ];
  if (p === '/story/') return [
    { '@context': 'https://schema.org', '@type': 'AboutPage', name: title, url: abs(ctx, p), inLanguage: 'ko-KR', about: { '@id': abs(ctx, '/#org') },
      author: { '@type': 'Person', name: OWNER.name, jobTitle: OWNER.job, worksFor: { '@id': abs(ctx, '/#org') } } },
    crumbs(ctx, [home, [title, p]]),
  ];
  if (p === '/library/') return [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url: abs(ctx, p), description, inLanguage: 'ko-KR', publisher: { '@id': abs(ctx, '/#org') } },
    crumbs(ctx, [home, ['자료실', p]]),
  ];
  return [];
}

// 자료실 쪽: 기사(Article) + 길잡이(BreadcrumbList). citation = 화면 "자료 출처" 상자에 있는 자료 이름 그대로.
export function articleLd(ctx, P, { description, dates, sourceNames, typeLabel }) {
  const p = `/library/${P.slug}/`;
  return [
    { '@context': 'https://schema.org', '@type': 'Article', headline: P.title, description, inLanguage: 'ko-KR', url: abs(ctx, p), mainEntityOfPage: abs(ctx, p),
      datePublished: dates.published, dateModified: dates.modified,
      author: org(ctx), publisher: org(ctx), citation: sourceNames,
      about: typeLabel, isPartOf: { '@type': 'CollectionPage', name: '식재료 자료실', url: abs(ctx, '/library/') } },
    crumbs(ctx, [['홈', '/'], ['자료실', '/library/'], [P.title, p]]),
  ];
}

export const ldTags = list => list.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
