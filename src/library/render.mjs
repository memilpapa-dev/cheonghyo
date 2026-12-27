// 출시 정보 쪽 틀: 글 조각(block) 목록을 규약서 v1.1 부품(G1~G5·표·관점 단락)으로 그린다.
// 얇은 쪽 관문(thin-gate.mjs)이 읽는 표시: data-page-type·data-relation·data-voice·data-tpl·data-public·data-source·data-checked
import { esc } from '../lib.mjs';
import { source } from './data.mjs';
import { SITE, BRAND } from '../config.mjs';

const MAP = `https://map.naver.com/p/search/${encodeURIComponent(BRAND.store.address)}`;

export const TYPE_LABEL = { cut: '한우 부위', cmp: '부위 비교', nutrition: '국·탕 영양', recipe: '레시피', ingredient: '재료', buckwheat: '메밀·막국수' };
const dateKo = d => { const [y, m, dd] = d.slice(0, 10).split('-').map(Number); return `${y}년 ${m}월 ${dd}일`; };
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

// 글 안 링크: [[slug|글자]] → 자료실 쪽, [[@cheonghyo|글자]] → 청효, [[@jiwolli|글자]] → 지월리, [[@store|글자]] → 스마트스토어
const inline = (b, s) => esc(s).replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (_, k, t) => {
  const href = k === '@cheonghyo' ? `${b}/cheonghyo/` : k === '@jiwolli' ? `${b}/jiwolli/` : k === '@visit' ? `${b}/jiwolli/#visit` : k === '@story' ? `${b}/story/` : `${b}/library/${k}/`;
  return `<a href="${href}">${t}</a>`;
});

function checkedOf(ids) { const ds = ids.map(i => source(i)?.checked_at).filter(Boolean).sort(); return ds[0]; }
const srcAttr = (id) => `data-source="${esc(source(id).name)}" data-checked="${source(id).checked_at}"`;

const ZONES = ['앞쪽(머리 쪽)', '몸통', '뒤쪽(꼬리 쪽)'];
function cutMap(b, c) { // 쇠고기 몸을 앞·가운데·뒤 세 칸으로 나눈 위치 표시 (대분할 부위의 일반적 위치)
  return `<figure class="zones" data-part="cut-map" aria-label="${esc(c.label)}"><div class="zrow">${ZONES.map((z, i) => `<div class="${c.on.includes(i) ? 'on' : ''}"><small>${esc(z)}</small><span>${esc((c.names[i] || []).join(' · ') || '—')}</span></div>`).join('')}</div><figcaption class="src">${esc(c.cap)}</figcaption></figure>`;
}

const block = {
  h2: (b, x) => `<h2>${esc(x.h2)}</h2>`,
  p: (b, x) => [].concat(x.p).map(t => `<p>${inline(b, t)}</p>`).join(''),
  map: cutMap,
  usage: (b, x) => `<section data-block="usage"><h2>${esc(x.h || '이 부위는 이렇게 쓰입니다')}</h2><ul class="uses">${x.usage.map(u => `<li>${inline(b, u)}</li>`).join('')}</ul></section>`,
  verdict: (b, x) => `<section data-block="verdict" class="verdict"><h2>${esc(x.h || '결론')}</h2><p>${inline(b, x.verdict)}</p></section>`,
  steps: (b, x) => `<section${x.public ? ' data-public' : ''}><h2>${esc(x.h || '만드는 순서')}</h2><ol data-block="steps" class="steps2">${x.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></section>`,
  table: (b, x) => `<div class="tbl"><table ${srcAttr(x.source)}><caption>${esc(x.caption)}</caption><thead><tr>${x.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${x.rows.map(r => `<tr>${r.map((c, i) => i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td${/^[\d.,]+\s*(kcal|mg|g|두|배|%)?$/.test(String(c)) ? ' class="num"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="src">출처: ${esc(source(x.source).name)} · 확인일 ${source(x.source).checked_at}${x.note ? ' · ' + esc(x.note) : ''}</p></div>`,
  // G5 줄 막대: 값이 큰 순서로 길이를 비교
  g5: (b, x) => { const max = Math.max(...x.rows.map(r => r[1])); return `<figure class="g5 m1" ${srcAttr(x.source)} aria-label="${esc(x.label)}"><figcaption>${esc(x.label)}</figcaption>${x.rows.map(r => `<div class="r${r[3] ? ' hi' : ''}"><span class="n">${esc(r[0])}</span><span class="l"><i style="width:${Math.max(1, Math.round(r[1] / max * 100))}%"></i></span><b>${esc(r[2])}</b></div>`).join('')}<p class="src">출처: ${esc(source(x.source).name)} · 확인일 ${source(x.source).checked_at}${x.note ? ' · ' + esc(x.note) : ''}</p></figure>`; },
  // G4 짝 막대: 두 가지를 같은 항목끼리 나란히
  // 막대 길이는 그래프 전체에서 같은 자(축)를 쓴다. 단위가 다른 줄(원/kg과 두, kcal과 g)은 단위끼리만 견준다.
  g4: (b, x) => { const unitOf = n => (n.match(/\(([^)]+)\)\s*$/)?.[1] || '').replace(/^원\/kg$/, '원'); const unitMax = {}; for (const r of x.rows) unitMax[unitOf(r[0])] = Math.max(unitMax[unitOf(r[0])] || 0, r[1], r[2]); return `<figure class="g4 m1" ${srcAttr(x.source)} aria-label="${esc(x.label)}"><figcaption>${esc(x.label)}</figcaption><div class="key"><span class="a">${esc(x.a)}</span><span class="b">${esc(x.b)}</span></div>${x.rows.map(r => { const m = unitMax[unitOf(r[0])] || 1; return `<div class="r"><span class="n">${esc(r[0])}</span><div class="pair"><div class="bar a"><i style="width:${Math.max(1, Math.round(r[1] / m * 100))}%"></i><b>${esc(r[3])}</b></div><div class="bar b"><i style="width:${Math.max(1, Math.round(r[2] / m * 100))}%"></i><b>${esc(r[4])}</b></div></div></div>`; }).join('')}<p class="src">출처: ${esc(source(x.source).name)} · 확인일 ${source(x.source).checked_at}${x.note ? ' · ' + esc(x.note) : ''}</p></figure>`; },
  // G3 달별 줄: 같은 부위의 달별 값 (SVG 한 줄 + 숫자)
  g3: (b, x) => { const all = x.series.flatMap(s => s.v), lo = Math.min(...all), hi = Math.max(...all), W = 300, H = 96, n = x.months.length;
    const pt = (v, i) => `${Math.round(i * W / (n - 1))},${Math.round(H - 8 - (v - lo) / ((hi - lo) || 1) * (H - 16))}`;
    return `<figure class="g3 m1" ${srcAttr(x.source)} aria-label="${esc(x.label)}"><figcaption>${esc(x.label)}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">${x.series.map((s, k) => `<polyline class="s${k}" fill="none" stroke="currentColor" stroke-width="1.5" points="${s.v.map(pt).join(' ')}"/>`).join('')}</svg><div class="months">${x.months.map(m => `<span>${esc(m.replace('2026-', '') + '월')}</span>`).join('')}</div>${x.series.map((s, k) => `<div class="srow s${k}"><b>${esc(s.name)}</b>${s.v.map(v => `<span>${v.toLocaleString('ko-KR')}</span>`).join('')}</div>`).join('')}<p class="src">출처: ${esc(source(x.source).name)} · 확인일 ${source(x.source).checked_at} · 단위 ${esc(x.unit)}</p></figure>`; },
  // G1 비율 막대 (청효 원재료 비율, 대표 확인)
  ratio: (b, x) => `<figure class="g1 m1" data-source="청효 대표 확인 사실" data-checked="2026-12-10" aria-label="${esc(x.label)}"><div class="bar">${x.rows.map((r, i) => `<div class="seg" style="width:${r[1]}%;background:var(${['--y', '--ink', '--mud', '--gray'][i]})"></div>`).join('')}</div><div class="legend">${x.rows.map(r => `<div><b>${r[1]}</b><span>${esc(r[0])} %</span></div>`).join('')}</div><figcaption class="src">청효 한우곰탕 국물에 쓰는 뼈의 비율 · 대표 확인 2026-12-10</figcaption></figure>`,
  raw: (b, x) => x.raw,
  // 공공 원문(레시피 단계 등): 글자 수에서 뺀다
  public: (b, x) => `<section data-public><h2>${esc(x.h)}</h2>${x.html}</section>`,
};

// 첫 답 바로 아래 버튼 하나: 막국수·메밀·재료 쪽은 매장 길찾기, 나머지는 스마트스토어. 글자는 브랜드 쪽에서 쓰는 그대로.
const go = P => { const store = !['satae-vs-yangji', 'galbi-vs-yangji'].includes(P.slug) && (P.voiceBrand === 'jiwolli' || P.type === 'buckwheat' || P.type === 'ingredient'); const [href, label] = store ? [MAP, '지월리 메밀향 길찾기'] : [SITE.shopUrl, '공식 스마트스토어']; return `<p class="go" data-tpl><a class="btn sub" href="${esc(href)}">${label}<i>↗</i></a></p>`; };

export function renderPage(b, P, dates = null) {
  const body = P.blocks.map(x => { const k = Object.keys(x).find(k => block[k]); if (!k) throw new Error(`알 수 없는 조각 ${JSON.stringify(Object.keys(x))} in ${P.slug}`); return block[k](b, x); }).join('\n');
  const ids = [...new Set(P.sources)];
  const refs = P.refs || []; // 부위 위치·쓰임·정의 문장의 근거 자료(원문 링크)
  const checked = checkedOf(ids);
  const voiceHead = P.voiceBrand === 'jiwolli' ? '지월리 메밀향에서는' : '청효에서는';
  const rel = (P.related || []).map(s => P._all.find(x => x.slug === s)).filter(Boolean);
  return `<article>
<p class="crumb" data-tpl><a href="${b}/">홈</a> · <a href="${b}/library/">자료실</a> · ${esc(TYPE_LABEL[P.type])}</p>
<h1 class="qh">${esc(P.title)}</h1>
<p class="ans" data-answer>${inline(b, P.answer)}</p>
${go(P)}
${body}
<section data-voice class="voice"><h2>${voiceHead}</h2><p>${inline(b, P.voice)}</p></section>
<section class="more2"><h2>함께 보면 좋은 쪽</h2><ul>${rel.map(r => `<li><a href="${b}/library/${r.slug}/">${esc(r.title)}</a></li>`).join('')}<li><a href="${P.voiceBrand === 'jiwolli' ? b + '/jiwolli/' : b + '/cheonghyo/'}">${P.voiceBrand === 'jiwolli' ? '지월리 메밀향 소개' : '청효 한우곰탕 소개'}</a></li></ul></section>
<aside class="srcbox" data-tpl>${dates ? `<p class="byline" data-byline>펴낸 곳 ${esc('지월리 메밀향 & 청효 한우곰탕')} · <a href="${b}/story/">대표 최근영</a><br>처음 올린 날 <time datetime="${esc(dates.published)}">${esc(dateKo(dates.published))}</time>${dates.modified !== dates.published ? ` · 고친 날 <time datetime="${esc(dates.modified)}">${esc(dateKo(dates.modified))}</time>` : ''}</p>` : ''}<b>자료 출처</b><ul>${ids.map(i => `<li>${/^https:/.test(source(i).url || '') ? `<a href="${esc(source(i).url)}" rel="noopener">${esc(source(i).name)}</a>` : esc(source(i).name)}${source(i).as_of ? ` · ${esc(source(i).as_of)}` : ''} · 확인 ${esc(dateKo(source(i).checked_at))}</li>`).join('')}${refs.map(i => `<li><a href="${esc(source(i).url)}" rel="noopener">${esc(source(i).name)}</a>${source(i).as_of ? ` · ${esc(source(i).as_of)}` : ''} · 확인 ${esc(dateKo(source(i).checked_at))}</li>`).join('')}</ul><p>자료 확인일 ${esc(dateKo(checked))} · 다음 확인 ${esc(dateKo(addDays(checked, 30)))}${P.note ? '<br>' + esc(P.note) : ''}</p></aside>
</article>`;
}
