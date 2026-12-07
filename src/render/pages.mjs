import { esc } from '../lib.mjs';
import { SITE, SECTIONS } from '../config.mjs';
import { layout, crumbLd } from './layout.mjs';

export const urlOf = r => `/${r.section}/${r.slug}/`;

function block(ctx, b) {
  switch (b.kind) {
    case 'text': {
      const html = (b.heading ? `<h2>${esc(b.heading)}</h2>` : '') + b.paras.map(p => `<p>${esc(p)}</p>`).join('');
      // 검수용 빌드에서만: 직접 쓴(AI 초안 포함) 문단을 표시해 검수자가 원천과 구분하게 한다
      return ctx.mode !== 'production' && b.origin === 'written' ? `<div class="slot" style="border-style:dashed"><small class="meta">검수용 표시 · 직접 쓴 글 (AI 초안)</small>${html}</div>` : html;
    }
    case 'table': return `${b.heading ? `<h2>${esc(b.heading)}</h2>` : ''}<div class="tscroll"><table>${b.caption ? `<caption>${esc(b.caption)}</caption>` : ''}<thead><tr>${b.columns.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    case 'compare': return `${b.heading ? `<h2>${esc(b.heading)}</h2>` : ''}<div class="tscroll"><table>${b.caption ? `<caption>${esc(b.caption)}</caption>` : ''}<thead><tr><th scope="col">기준</th><th scope="col">${esc(b.left)}</th><th scope="col">${esc(b.right)}</th></tr></thead><tbody>${b.rows.map(r => `<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>`;
    case 'steps': return `${b.heading ? `<h2>${esc(b.heading)}</h2>` : ''}<ol class="steps">${b.items.map(i => `<li>${esc(i)}</li>`).join('')}</ol>`;
    case 'relation': {
      // from(묶음) → nodes(줄) → to(묶음). 묶음 안은 '+'/'·'로, 단계 사이만 화살표.
      const node = n => {
        if (n.me) return `<span class="node me">${esc(n.label)}</span>`;
        const t = n.id && ctx.pub.get(n.id);
        return t ? `<a class="node" href="${ctx.base}${urlOf(t)}">${esc(n.label)}</a>` : `<span class="node">${esc(n.label)}</span>`;
      };
      const group = (arr, sep) => `<span class="grp">${arr.map(node).join(`<span class="arrow" aria-hidden="true">${sep}</span>`)}</span>`;
      const stages = [];
      if (b.from && b.from.length) stages.push(group(b.from, '+'));
      for (const n of b.nodes || []) stages.push(node(n));
      if (b.to && b.to.length) stages.push(group(b.to, '·'));
      return `<h2>${esc(b.heading || '한눈에 보는 관계')}</h2><div class="rel">${stages.join('<span class="arrow" aria-hidden="true">→</span>')}</div>`;
    }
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
  const next = r.next_question && ctx.pub.get(r.next_question);
  const related = (r.related || []).map(id => ctx.pub.get(id)).filter(Boolean).filter(x => x.id !== r.next_question).slice(0, 2);
  const parts = [];
  let nextPlaced = false;
  const firstDataIdx = r.blocks.findIndex(b => ['table', 'compare', 'steps', 'relation'].includes(b.kind));
  r.blocks.forEach((b, i) => {
    parts.push(block(ctx, b));
    if (!nextPlaced && next && i === firstDataIdx) { parts.push(nextLink(ctx, next)); nextPlaced = true; }
  });
  if (next && !nextPlaced) parts.push(nextLink(ctx, next));

  const srcList = [...new Set(r.blocks.filter(b => b.source).map(b => b.source))].map(s => {
    const [sid, ref] = s.split(':');
    const S = ctx.sources[sid] || { name: sid };
    return `<li>${S.url ? `<a href="${esc(S.url)}" rel="nofollow noopener">${esc(S.name)}</a>` : esc(S.name)}${ref ? ` (원천 번호 ${esc(ref)})` : ''}</li>`;
  }).join('');

  const cta = r.brand_relation && r.brand_relation !== 'none' && r.type !== 'brand'
    ? `<a class="card" href="${ctx.base}/cheonghyo/"><strong>${esc(r.cta?.label || '청효 한우곰탕 알아보기')}</strong><p>${esc(r.cta?.why || '이 글과 관련된 청효 상품의 확인된 정보')}</p></a>` : '';
  const relHtml = related.length || cta ? `<h2>이어서 보기</h2><div class="cards">${related.map(x => card(ctx, x)).join('')}${cta}</div>` : '';
  const stageNote = ctx.mode !== 'production' && (!gate.autoPass || r.status !== 'approved')
    ? `<div class="slot" style="border-color:var(--err);margin-top:16px"><b>검수 상태: ${esc(r.status)}</b>${gate.errors.length ? '<ul>' + gate.errors.map(e => `<li>${esc(e)}</li>`).join('') + '</ul>' : ' · 자동 관문 통과'}</div>` : '';

  const body = `<p class="crumb"><a href="${ctx.base}/">홈</a> › <a href="${ctx.base}/${r.section}/">${esc(sec.label)}</a></p>
<h1>${esc(r.title)}</h1>
<div class="answer"><b>한눈에 답</b>${esc(r.answer)}</div>
${stageNote}
${parts.join('\n')}
${relHtml}
<div class="src"><b>자료 출처</b><ul>${srcList || '<li>운영자 작성</li>'}</ul>확인일 ${esc(r.checked_at || '미검수')}${r.reviewer ? ` · 검수 ${esc(r.reviewer)}` : ''}</div>`;
  const ld = [crumbLd(ctx, [{ name: '홈', path: '/' }, { name: sec.label, path: `/${r.section}/` }, { name: r.title, path: urlOf(r) }])];
  if (r.type === 'dish') { const rl = recipeLd(r); if (rl) ld.push(rl); }
  return layout(ctx, { title: r.title, description: r.description || r.answer, path: urlOf(r), body, jsonld: ld,
    nav: r.section === 'cheonghyo' ? (r.type === 'store' ? 'store' : 'brand') : 'find', banner: r.status === 'approved' ? '' : `상태 ${r.status}` });
}

const nextLink = (ctx, n) => `<a class="next" href="${ctx.base}${urlOf(n)}" data-ev="next_question_click"><div><small class="meta">이 다음 궁금증</small><br><strong>${esc(n.question)}</strong></div><span aria-hidden="true">→</span></a>`;
export const card = (ctx, r) => `<a class="card" href="${ctx.base}${urlOf(r)}"><strong>${esc(r.question)}</strong><p>${esc(r.answer.slice(0, 60))}${r.answer.length > 60 ? '…' : ''}</p></a>`;

export function hubPages(ctx, key, list) {
  const sec = SECTIONS[key];
  const per = 20, pages = Math.max(1, Math.ceil(list.length / per)), out = [];
  for (let p = 1; p <= pages; p++) {
    const slice = list.slice((p - 1) * per, p * per);
    const path = p === 1 ? `/${key}/` : `/${key}/page/${p}/`;
    const pager = pages > 1 ? `<p class="meta">${p > 1 ? `<a href="${ctx.base}/${key}/${p === 2 ? '' : `page/${p - 1}/`}">← 이전</a> ` : ''}${p} / ${pages}${p < pages ? ` <a href="${ctx.base}/${key}/page/${p + 1}/">다음 →</a>` : ''}</p>` : '';
    const extra = key === 'cheonghyo' && p === 1 ? `<h2>청효 한우곰탕</h2><div class="slot">상품 정보(구성·중량·원재료·보관·조리)는 <b>최신 라벨 증빙</b>이 등록되면 이 자리에 표시됩니다. 지금은 쇼핑몰에서 확인하세요.</div><p><a class="cta" href="${SITE.shopUrl}" rel="noopener" data-ev="product_view">스마트스토어에서 확인</a></p>` : '';
    const body = `<p class="crumb"><a href="${ctx.base}/">홈</a></p><h1>${esc(sec.label)}</h1><p class="meta">${esc(sec.intro)} · 자료 ${list.length}개</p>${extra}
<div class="cards grid">${slice.map(r => card(ctx, r)).join('') || '<p>아직 등록된 자료가 없어요. <a href="' + ctx.base + '/">다른 분류 보기</a></p>'}</div>${pager}`;
    out.push({ path, html: layout(ctx, { title: p === 1 ? sec.label : `${sec.label} ${p}쪽`, description: `${sec.intro} (${list.length}개 자료)`, path, body,
      jsonld: [crumbLd(ctx, [{ name: '홈', path: '/' }, { name: sec.label, path: `/${key}/` }])], nav: key === 'cheonghyo' ? 'brand' : 'find' }) });
  }
  return out;
}

export function homePage(ctx, all) {
  const secCards = Object.entries(SECTIONS).map(([k, s]) => `<a class="card" href="${ctx.base}/${k}/"><strong>${esc(s.label)}</strong><p>${esc(s.intro)}</p></a>`).join('');
  const featured = all.filter(r => r.featured).slice(0, 3);
  const latest = [...all].sort((a, b) => (b.published_at || '').localeCompare(a.published_at || '')).slice(0, 5);
  const body = `<section class="hero"><p class="meta" style="margin-top:24px">${esc(SITE.tagline)}</p><h1>오늘, 어떤 한 끼가 궁금하세요?</h1>
<form class="search" action="${ctx.base}/search/" role="search"><input name="q" placeholder="음식·재료·먹는 법 검색" aria-label="검색어"><button>찾기</button></form></section>
<h2>무엇을 찾으세요?</h2><div class="cards grid">${secCards}</div>
<div class="recent" id="recent"></div>
${featured.length ? `<h2>많이 찾는 질문</h2><div class="cards">${featured.map(r => card(ctx, r)).join('')}</div>` : ''}
${latest.length ? `<h2>새로 올라온 자료</h2><div class="cards">${latest.map(r => card(ctx, r)).join('')}</div>` : ''}
<h2>청효 한우곰탕</h2><a class="card" href="${ctx.base}/cheonghyo/"><strong>상품 정보와 구매처</strong><p>확인된 구성과 조리 방법, 스마트스토어 연결</p></a>`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, ...(ctx.siteUrl ? { url: ctx.siteUrl } : {}) }];
  return layout(ctx, { title: SITE.name, description: '곰탕·국물 음식·한우 부위·재료를 공공데이터 근거로 쉽게 찾는 청효 한우곰탕 자료실', path: '/', body, jsonld: ld });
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
