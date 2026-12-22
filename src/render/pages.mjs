import { esc } from '../lib.mjs';
import { SITE, SECTIONS, BRAND } from '../config.mjs';
import { storeQuick, seal, heroBlock, productBlock, storeBlock, signature, brandHub, storePage } from './brand.mjs';
import { layout, crumbLd } from './layout.mjs';
import { roleOf, nameIndex, facts, plainTable, nutritionBars, countBars, coMap, flow } from './visual.mjs';

// 쪽의 자료 확인일 = 쓴 자료들 중 가장 오래된 확인일 (범이 규약 §2.3·§2.6: 기준일과 다음 확인일)
export const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const dateKo = d => { const [y, m, dd] = String(d).split('-').map(Number); return `${y}년 ${m}월 ${dd}일`; };
export function checkedOf(ctx, r) {
  const ds = [...new Set((r.blocks || []).filter(b => b.source).map(b => b.source.split(':')[0]))].map(id => (ctx.sources[id] || {}).checked_at).filter(Boolean).sort();
  return r.checked_at || ds[0] || null;
}
export const urlOf = r => `/${r.section}/${r.slug}/`;

// 긴 목록은 5개만 펼치고 나머지는 접는다 (폰 스크롤 줄이기)
const fold = (items, n = 5) => `<div class="list">${items.slice(0, items.length <= n + 1 ? items.length : n).join('')}</div>` + (items.length <= n + 1 ? '' : `<details class="more-rows"><summary>${items.length - n}개 더 보기</summary><div class="list">${items.slice(n).join('')}</div></details>`);
function block(ctx, b, st) {
  const h = (t, extra = '') => { if (!t) return ''; const id = `s${++st.n}`; st.toc.push([id, t]); return `<h2 id="${id}">${esc(t)}${extra}</h2>`; };
  const link = id => { const t = id && ctx.pub.get(id); return t ? `${ctx.base}${urlOf(t)}` : null; };
  const { dish, ing } = nameIndex(ctx);
  const dl = name => { const t = dish.get(name); return t ? `${ctx.base}${urlOf(t)}` : null; };
  const role = roleOf(b);
  switch (role) {
    case 'text': {
      const html = h(b.heading) + b.paras.map(p => `<p>${esc(p)}</p>`).join('');
      // 검수용 빌드에서만: 직접 쓴(AI 초안 포함) 문단을 표시해 검수자가 원천과 구분하게 한다
      return ctx.mode !== 'production' && b.origin === 'written' ? `<div class="slot written"><small class="meta">검수용 표시 · 직접 쓴 글 (AI 초안)</small>${html}</div>` : html;
    }
    case 'ingredients': return h(b.heading, `<small>${b.rows.length}가지</small>`) + `<ul class="shop">${b.rows.map(([n, a]) => { const t = ing.get(n); const nm = t ? `<a class="nm" href="${ctx.base}${urlOf(t)}">${esc(n)}</a>` : `<span class="nm">${esc(n)}</span>`; return `<li>${nm}<span class="dots" aria-hidden="true"></span><span class="am">${esc(a || '')}</span></li>`; }).join('')}</ul>${b.caption ? `<p class="note">${esc(b.caption)}</p>` : ''}`;
    case 'nutrition': return h(b.heading) + nutritionBars(b);
    case 'by_type': return h(b.heading) + countBars(b);
    case 'co': return h(b.heading) + coMap(ctx, b, st.me);
    case 'dishes': return h(b.heading) + `${fold(b.rows.map(([n, k, a]) => { const u = dl(n); const inner = `<div><strong>${esc(n)}</strong><small>${esc(k)} · 이 요리에 ${esc(a)}</small></div>`; return u ? `<a class="li" href="${u}">${inner}<span aria-hidden="true">›</span></a>` : `<span class="li">${inner}</span>`; }))}${b.caption ? `<p class="note">${esc(b.caption)}</p>` : ''}`;
    case 'similar': return h(b.heading) + `${fold(b.rows.map(([n, x]) => { const u = dl(n); const inner = `<div><strong>${esc(n)}</strong><span class="chips">${x.split(/,\s*/).map(c => `<i>${esc(c)}</i>`).join('')}</span></div>`; return u ? `<a class="li" href="${u}">${inner}<span aria-hidden="true">›</span></a>` : `<span class="li">${inner}</span>`; }))}${b.caption ? `<p class="note">${esc(b.caption)}</p>` : ''}`;
    case 'table': return h(b.heading) + plainTable(b);
    case 'compare': {
      const col = (name, i) => `<div class="col"><strong>${esc(name)}</strong><dl>${b.rows.map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[i])}</dd>`).join('')}</dl></div>`;
      return h(b.heading) + `<div class="vs">${col(b.left, 1)}${col(b.right, 2)}</div>${b.caption ? `<p class="note">${esc(b.caption)}</p>` : ''}`;
    }
    case 'steps': return h(b.heading, `<small>${b.items.length}단계</small>`) + `<ol class="rail">${b.items.map(i => `<li>${esc(i)}</li>`).join('')}</ol>`;
    case 'relation': return h(b.heading || '한눈에 보는 관계') + flow(ctx, b, link);
    default: return '';
  }
}

function recipeLd(r) {
  const ing = r.blocks.find(b => b.kind === 'table' && b.role === 'ingredients');
  const steps = r.blocks.find(b => b.kind === 'steps');
  if (!ing || !steps) return null;
  return { '@context': 'https://schema.org', '@type': 'Recipe', name: r.title.replace(/\s*[—-].*$/, ''), description: r.answer,
    recipeIngredient: ing.rows.map(x => x.filter(Boolean).join(' ')), recipeInstructions: steps.items.map(t => ({ '@type': 'HowToStep', text: t })) };
}

export function detailPage(ctx, r, gate) {
  const sec = SECTIONS[r.section];
  if (r.type === 'store') return layout(ctx, { title: r.title, description: `${BRAND.store.name} 매장 주소와 길찾기, 청효 한우곰탕 안내`, path: urlOf(r), body: storePage(ctx), nav: 'store',
    jsonld: [{ '@context': 'https://schema.org', '@type': 'Restaurant', name: BRAND.store.name, address: { '@type': 'PostalAddress', streetAddress: BRAND.store.address, addressCountry: 'KR' }, ...(BRAND.store.phone ? { telephone: BRAND.store.phone } : {}), servesCuisine: ['한우곰탕', '막국수'] }] });
  const next = r.next_question && ctx.pub.get(r.next_question);
  const related = (r.related || []).map(id => ctx.pub.get(id)).filter(Boolean).filter(x => x.id !== r.next_question).slice(0, 3);
  const st = { n: 0, toc: [], me: r.keywords?.[0] || r.title_key || r.title };
  const parts = [];
  let nextPlaced = false;
  // 다음 궁금증은 한 번만: 만드는 순서 뒤(없으면 첫 데이터 블록 뒤)
  // 재료 페이지: 궁합 지도를 맨 위 그림으로. 위쪽 관계 흐름(요리 3개)은 아래 목록과 겹쳐 그리지 않는다(JSON은 그대로)
  let blocks = r.blocks;
  if (r.type === 'ingredient' && blocks.some(b => roleOf(b) === 'co')) {
    const co = blocks.find(b => roleOf(b) === 'co');
    blocks = [co, ...blocks.filter(b => b !== co && b.kind !== 'relation')];
  }
  let at = blocks.findIndex(b => b.kind === 'steps');
  if (at < 0) at = blocks.findIndex((b, i) => i > 0 && ['table', 'compare'].includes(b.kind));
  if (at < 0) at = blocks.findIndex(b => ['table', 'compare'].includes(b.kind));
  blocks.forEach((b, i) => {
    parts.push(block(ctx, b, st));
    if (!nextPlaced && next && i === at) { parts.push(nextLink(ctx, next)); nextPlaced = true; }
  });
  if (next && !nextPlaced) parts.push(nextLink(ctx, next));

  const srcList = [...new Set(r.blocks.filter(b => b.source).map(b => b.source))].map(s => {
    const [sid, ref] = s.split(':');
    const S = ctx.sources[sid] || { name: sid };
    const refTxt = ref === 'derived' ? ' (이 사이트가 원천 레시피를 모아 계산)' : ref ? ` (원천 번호 ${esc(ref)})` : '';
    const when = [S.as_of ? `자료 시점 ${esc(S.as_of)}` : '', S.checked_at ? `${esc(dateKo(S.checked_at))} 확인` : ''].filter(Boolean).join(' · ');
    return `<li>${/^https?:/.test(S.url || '') ? `<a href="${esc(S.url)}" rel="nofollow noopener">${esc(S.name)}</a>` : esc(S.name)}${refTxt}${when ? `<br><small>${when}</small>` : ''}</li>`;
  }).join('');
  const checked = checkedOf(ctx, r);

  const relHtml = related.length ? `<h2>이어서 보기</h2><div class="list">${related.map(x => row(ctx, x)).join('')}</div>` : '';
  const stageNote = ctx.mode !== 'production' && (!gate.autoPass || r.status !== 'approved')
    ? `<div class="slot" style="margin-top:12px;font-size:13px"><b>검수 상태: ${esc(r.status)}</b>${gate.errors.length ? '<ul>' + gate.errors.map(e => `<li>${esc(e)}</li>`).join('') + '</ul>' : ' · 자동 관문 통과'}</div>` : '';
  const toc = st.toc.length >= 3 ? `<nav class="toc" aria-label="이 글의 차례">${st.toc.map(([id, t]) => `<a href="#${id}">${esc(t.replace(/\s*\(.*\)$/, '').replace(/^영양: .*/, '영양 비교'))}</a>`).join('')}</nav>` : '';

  const body = `<p class="crumb"><span class="by">${seal('xs')}청효 자료실</span><a href="${ctx.base}/${r.section}/">${esc(sec.label)}</a>${r.category ? ` · ${esc(r.category.replace('&', '·'))}` : ''}</p>
<h1>${esc(r.title)}</h1>
<section class="answer" aria-label="한눈에 답"><b>한눈에 답</b>${esc(r.answer)}${facts(r)}</section>
${toc}
${stageNote}
${parts.join('\n')}
${relHtml}
${signature(ctx, r)}
<div class="src"><b>자료 출처</b><ul>${srcList || '<li>운영자 작성</li>'}</ul>${checked ? `자료 확인 ${esc(dateKo(checked))} · 다음 확인 ${esc(dateKo(addDays(checked, 30)))}` : '자료 확인일 없음'}${r.reviewer ? ` · 검수 ${esc(r.reviewer)}` : ''}${r.type === 'dish' ? '<br>영양 수치는 식약처 레시피 기준 일반값이며 청효 제품을 잰 값이 아닙니다.' : ''}</div>`;
  const ld = [crumbLd(ctx, [{ name: '홈', path: '/' }, { name: sec.label, path: `/${r.section}/` }, { name: r.title, path: urlOf(r) }])];
  if (r.type === 'dish') { const rl = recipeLd(r); if (rl) ld.push(rl); }
  return layout(ctx, { title: r.title, description: r.description || r.answer, path: urlOf(r), body, jsonld: ld,
    nav: r.section === 'cheonghyo' ? (r.type === 'store' ? 'store' : 'brand') : 'find', banner: r.status === 'approved' ? '' : `상태 ${r.status}` });
}

const nextLink = (ctx, n) => `<a class="next" href="${ctx.base}${urlOf(n)}" data-ev="next_question_click"><div><small>다음 궁금증</small><strong>${esc(n.question)}</strong></div><span aria-hidden="true">→</span></a>`;
const row = (ctx, r) => `<a class="li" href="${ctx.base}${urlOf(r)}"><div><strong>${esc(r.question)}</strong><small>${esc(r.answer.slice(0, 46))}${r.answer.length > 46 ? '…' : ''}</small></div><span aria-hidden="true">›</span></a>`;
export const card = (ctx, r) => `<a class="card" href="${ctx.base}${urlOf(r)}">${r.category ? `<em>${esc(r.category.replace('&', '·'))}</em>` : ''}<strong>${esc(r.question)}</strong><p>${esc(r.answer.slice(0, 60))}${r.answer.length > 60 ? '…' : ''}</p></a>`;

export function hubPages(ctx, key, list) {
  const sec = SECTIONS[key];
  const per = 20, pages = Math.max(1, Math.ceil(list.length / per)), out = [];
  for (let p = 1; p <= pages; p++) {
    const slice = list.slice((p - 1) * per, p * per);
    const path = p === 1 ? `/${key}/` : `/${key}/page/${p}/`;
    const pager = pages > 1 ? `<nav class="pager" aria-label="쪽 이동">${p > 1 ? `<a href="${ctx.base}/${key}/${p === 2 ? '' : `page/${p - 1}/`}">← 이전</a>` : '<span></span>'}<span class="meta">${p} / ${pages}</span>${p < pages ? `<a href="${ctx.base}/${key}/page/${p + 1}/">다음 →</a>` : '<span></span>'}</nav>` : '';
    const extra = '';
    const body = key === 'cheonghyo' && p === 1 ? brandHub(ctx) + (slice.length ? `<h2>청효·매장 글</h2><div class="cards">${slice.map(r => card(ctx, r)).join('')}</div>` : '') : `<p class="crumb"><a href="${ctx.base}/">홈</a></p><h1>${esc(sec.label)}</h1><p class="meta">${esc(sec.intro)} · 자료 ${list.length}개</p>${extra}
<div class="cards grid">${slice.map(r => card(ctx, r)).join('') || '<p>아직 등록된 자료가 없어요. <a href="' + ctx.base + '/">다른 분류 보기</a></p>'}</div>${pager}`;
    out.push({ path, html: layout(ctx, { title: p === 1 ? sec.label : `${sec.label} ${p}쪽`, description: `${sec.intro} (${list.length}개 자료)`, path, body,
      jsonld: [crumbLd(ctx, [{ name: '홈', path: '/' }, { name: sec.label, path: `/${key}/` }])], nav: key === 'cheonghyo' ? 'brand' : 'find' }) });
  }
  return out;
}

export function homePage(ctx, all) {
  const cnt = k => all.filter(r => r.section === k && r.list !== false).length;
  const secCards = Object.entries(SECTIONS).filter(([k]) => k !== 'cheonghyo' && cnt(k) > 0).map(([k, s]) => `<a href="${ctx.base}/${k}/"><strong>${esc(s.label)}</strong><span>${cnt(k) ? `자료 ${cnt(k).toLocaleString('ko-KR')}개` : '준비 중'}</span></a>`).join('');
  // 자주 쓰는 재료: 들어가는 요리 수가 많은 순 (재료 페이지의 실제 수)
  const ingN = r => { const b = r.blocks.find(x => x.heading === '요리 종류별로 보면'); return b ? b.rows.reduce((t, x) => t + Number(x[1] || 0), 0) : 0; };
  const topIng = all.filter(r => r.type === 'ingredient').sort((a, b) => ingN(b) - ingN(a)).slice(0, 10);
  const featured = all.filter(r => r.featured).slice(0, 3);
  const latest = all.filter(r => r.section !== 'cheonghyo').sort((a, b) => (b.published_at || '').localeCompare(a.published_at || '')).slice(0, 5);
  // 정보가 주인공(총괄 12-08): 첫 화면은 자료 찾기. 판매·매장은 아래 작은 상자 하나 + 소개·매장 2쪽으로만
  const body = `<section class="lib" aria-labelledby="lib-t"><p class="kicker">청효 자료실</p><h1 id="lib-t">국물·한우·재료 자료실</h1>
<p class="meta">국물 음식·한우 부위·재료를 식약처·축산물 공공데이터로 정리했어요. 글마다 출처와 확인일이 있어요.</p>
<form class="search" action="${ctx.base}/search/" role="search"><input name="q" placeholder="음식·재료·부위 이름으로 찾기" aria-label="자료 검색어"><button>찾기</button></form>
${topIng.length ? `<div class="hchips" aria-label="많이 쓰는 재료">${topIng.map(r => `<a href="${ctx.base}${urlOf(r)}">${esc(r.keywords[0])}</a>`).join('')}</div>` : ''}
<div class="sec" style="margin-top:12px">${secCards}</div></section>
<div class="recent" id="recent"></div>
${featured.length ? `<h2>많이 찾는 질문</h2><div class="list">${featured.map(r => row(ctx, r)).join('')}</div>` : ''}
${latest.length ? `<h2>새로 올라온 자료</h2><div class="list">${latest.map(r => row(ctx, r)).join('')}</div>` : ''}
<h2>이 자료실을 만드는 곳</h2>${storeQuick(ctx)}<p><a class="more" href="${ctx.base}/cheonghyo/">청효 한우곰탕 소개 ›</a></p>`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, ...(ctx.siteUrl ? { url: ctx.siteUrl } : {}) }, { '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, alternateName: BRAND.hanja, ...(ctx.siteUrl ? { url: ctx.siteUrl } : {}) }];
  return layout(ctx, { title: SITE.name, description: '곰탕·국물 음식·한우 부위·재료를 공공데이터 근거로 쉽게 찾는 청효 한우곰탕 자료실', path: '/', body, jsonld: ld, nav: 'home' });
}

export function searchPage(ctx) {
  const body = `<h1>검색</h1><form class="search" role="search" id="sf"><input name="q" id="q" placeholder="음식·재료·먹는 법" aria-label="검색어"><button>찾기</button></form>
<div id="results" class="cards" style="margin-top:16px" aria-live="polite"></div>`;
  return layout(ctx, { title: '검색', description: '사이트 안 검색', path: '/search/', body, noindex: true });
}
export function notFound(ctx) {
  return layout(ctx, { title: '페이지를 찾을 수 없어요', description: '없는 페이지', path: '/404.html', noindex: true,
    body: `<h1>페이지를 찾을 수 없어요</h1><p>주소가 바뀌었거나 아직 없는 자료입니다.</p><p><a class="cta" href="${ctx.base}/search/">검색하기</a></p><p><a href="${ctx.base}/">홈으로</a></p>` });
}
export function aboutPage(ctx) {
  return layout(ctx, { title: '운영자·출처 기준', description: '이 사이트의 자료 출처와 검수 기준', path: '/about/',
    body: `<h1>운영자·출처 기준</h1><p>이 사이트는 청효 한우곰탕 운영자가 만듭니다. 음식·재료 자료는 상업 이용이 허락된 공공데이터를 근거로 하며, 각 글 아래에 출처 이름·원천 번호·확인일을 적습니다.</p><p>청효 상품의 중량·원재료·조리법 같은 수치는 최신 표시사항(라벨)으로 확인된 것만 싣습니다. 공공데이터의 영양 수치는 일반 식품 기준이며 청효 제품을 측정한 값이 아닙니다.</p><p>모든 글은 자동 품질 검사와 사람(또는 검수 도구)의 검수를 거친 뒤 공개됩니다.</p>` });
}
