// 브랜드 층: 청효가 이 사이트의 주인임을 모든 화면에서 같은 모양으로 보여 준다.
// 사실은 config.mjs BRAND 에 대표가 확인한 값만. 비어 있는 값은 검수용 화면에만 '자료 필요' 자리로 보이고 운영 화면에선 빠진다.
import { esc } from '../lib.mjs';
import { SITE, BRAND, SECTIONS } from '../config.mjs';

export const seal = (size = 'sm') => `<span class="seal ${size}" aria-hidden="true"><span>淸</span><span>孝</span></span>`;
const mapUrl = a => `https://map.naver.com/p/search/${encodeURIComponent(a)}`;

// 확인 안 된 자리
export const need = (ctx, what, from) => ctx.mode === 'production' ? '' :
  `<div class="need" role="note"><b>대표님 자료 필요</b>${esc(what)}<small>${esc(from)}</small></div>`;

const shopBtn = (ctx, label = '스마트스토어에서 보기') => `<a class="cta" href="${SITE.shopUrl}" rel="noopener" data-ev="product_view">${esc(label)} <span aria-hidden="true">↗</span></a>`;

export function heroBlock(ctx) {
  return `<section class="hero-b" aria-labelledby="hero-t">
${seal('lg')}
<p class="kicker">${esc(BRAND.hanja)} · 한우곰탕</p>
<h1 id="hero-t">${esc(SITE.name)}</h1>
<p class="pos">${esc(BRAND.line)}</p>
<div class="acts">${shopBtn(ctx, '청효 곰탕 사러 가기')}<a class="cta2" href="${ctx.base}/cheonghyo/store/">지월리 메밀향 매장</a></div>
</section>`;
}

const keyChips = P => `<ul class="keys">${P.keys.map(k => `<li>${esc(k)}</li>`).join('')}</ul>`;

// 짧은 상품 카드 (홈·매장 페이지)
export function productBlock(ctx, { full = false } = {}) {
  const P = BRAND.product;
  return `<section class="pblock" aria-labelledby="pb-t">
<p class="kicker">상품</p><h2 id="pb-t">${esc(P.name)}</h2>
${keyChips(P)}
${P.photo ? img(ctx, P.photo.src, P.photo.alt, 'pimg') : need(ctx, '실제 제품 사진', '')}
${shopBtn(ctx)}
<a class="more" href="${ctx.base}/cheonghyo/">청효 이야기·표시사항 보기 ›</a>
</section>`;
}

// 영상 탭: 하나만 보이고, 고른 것만 불러온다. 움직임 줄이기 설정이면 정지 사진 + 재생 버튼.
function clipTabs(ctx, P) {
  const m = `${ctx.base}/assets/media/gomtang-`;
  return `<section class="clips" aria-labelledby="cl-t"><h2 id="cl-t">곰탕이 되기까지</h2>
<div class="ctabs" role="tablist">${P.clips.map(([id, label], i) => `<button type="button" role="tab" id="ct-${id}" aria-controls="cp-${id}" aria-selected="${i === 0}">${i + 1}. ${esc(label)}</button>`).join('')}</div>
${P.clips.map(([id, label, text, alt], i) => `<figure class="cpanel" role="tabpanel" id="cp-${id}" aria-labelledby="ct-${id}"${i ? ' hidden' : ''}>
<video muted loop playsinline preload="${i ? 'none' : 'metadata'}" poster="${m}${id}.webp" aria-label="${esc(alt)}"><source src="${m}${id}.mp4" type="video/mp4"></video>
<figcaption><span class="step">${i + 1} / ${P.clips.length}</span><strong>${esc(label)}</strong><span>${esc(text)}</span></figcaption></figure>`).join('')}
</section>`;
}

function labelBox(P) {
  return `<details class="labelbox"><summary>표시사항 전체 보기 <small>포장 뒷면 그대로</small></summary>
<table class="menu label"><tbody>${P.label.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
<h4>주의사항</h4><ol>${P.cautions.map(c => `<li>${esc(c)}</li>`).join('')}</ol>
<ul>${P.notices.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
</details>`;
}

const img = (ctx, src, alt, cls = '') => `<img class="${cls}" src="${ctx.base}/assets/photos/${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
const won = n => `${n.toLocaleString('ko-KR')}원`;
function menuBlock(ctx, menu) {
  return `<h3>메뉴와 가격</h3>${menu.map(g => `<div class="menu-g"><h4>${esc(g.group)}</h4>
${g.photos ? `<div class="mph n${g.photos.length}">${g.photos.map(([src, alt]) => `<figure>${img(ctx, src, alt)}<figcaption>${esc(alt.split(':')[0])}</figcaption></figure>`).join('')}</div>` : ''}
<table class="menu"><tbody>${g.items.map(([n, p, tag]) => `<tr><th scope="row">${esc(n)}${tag ? ` <small>${esc(tag)}</small>` : ''}</th><td>${won(p)}</td></tr>`).join('')}</tbody></table>
${g.note ? `<p class="pnote">${esc(g.note)}</p>` : ''}</div>`).join('')}
<p class="pnote">메뉴와 가격은 매장 사정에 따라 바뀔 수 있습니다.</p>`;
}

export function storeBlock(ctx, { full = false } = {}) {
  const S = BRAND.store;
  const row = (k, v, what) => v ? `<div><dt>${esc(k)}</dt><dd>${[].concat(v).map(esc).join('<br>')}</dd></div>` : (ctx.mode === 'production' ? '' : `<div class="miss"><dt>${esc(k)}</dt><dd>${esc(what)}</dd></div>`);
  return `<section class="sblock" aria-labelledby="sb-t">
<p class="kicker">매장</p><h2 id="sb-t">${esc(S.name)}</h2>
${full && S.photo ? img(ctx, S.photo.src, S.photo.alt, 'pimg') : ''}
<dl class="info">${row('주소', S.address)}${row('영업시간', S.hours, '대표님 확인 필요')}${row('휴무', S.closed)}${row('전화', S.phone ? S.phone : null, '대표님 확인 필요')}${row('주차', S.parking, '대표님 확인 필요')}${full ? row('이용', S.services) : ''}${full && S.tv ? row('방송', S.tv) : ''}</dl>
${full ? (S.menu ? menuBlock(ctx, S.menu) : `<h3>메뉴</h3>${need(ctx, '메뉴판 사진', '메뉴와 가격은 사진으로 확인된 것만 싣습니다.')}`) : ''}
${SECTIONS.noodle ? `<a class="more" href="${ctx.base}/noodle/">막국수·메밀 자료 보기 ›</a>` : ''}
${full && !S.photo ? need(ctx, '매장 바깥·안 사진 1~2장', '찾아오는 길 안내에 씁니다.') : ''}
<div class="acts"><a class="cta" href="${mapUrl(S.address)}" rel="noopener">네이버 지도에서 길찾기 <span aria-hidden="true">↗</span></a>${full ? '' : `<a class="cta2" href="${ctx.base}/cheonghyo/store/">매장 안내</a>`}</div>
</section>`;
}

// 자료 글 끝 서명: 누가 왜 정리했는지 + 관련 있을 때만 상품 링크
export function signature(ctx, r) {
  const related = r.brand_relation && r.brand_relation !== 'none' && r.type !== 'brand' && r.type !== 'store';
  return `<aside class="sig" aria-label="청효 자료실">
<div class="sig-h">${seal()}<div><strong>청효 자료실</strong><small>${esc(BRAND.maker)}</small></div></div>
${related ? `<a class="sig-p" href="${ctx.base}/cheonghyo/" data-ev="brand_click"><span><small>${esc(r.cta?.why || '이 글과 관련된 청효 상품')}</small><strong>${esc(r.cta?.label || '청효 한우곰탕 보기')}</strong></span><span aria-hidden="true">›</span></a>` : ''}
</aside>`;
}

export function brandFooter(ctx) {
  const S = BRAND.store;
  return `<div class="bf">${seal()}<div><strong>${esc(SITE.name)}</strong><span>${esc(BRAND.line)}</span>
<span>매장 ${esc(S.name)} · ${esc(S.address)}</span>
<span><a href="${SITE.shopUrl}" rel="noopener">스마트스토어</a> · <a href="${ctx.base}/cheonghyo/store/">매장 안내</a> · <a href="${ctx.base}/about/">운영자·출처 기준</a></span></div></div>`;
}

// /cheonghyo/ 첫 쪽: 청효 소개 = 상품 페이지
export function brandHub(ctx) {
  const P = BRAND.product;
  return `<p class="crumb"><a href="${ctx.base}/">홈</a></p>
<section class="phero">
<p class="kicker">${seal()} 한우곰탕</p>
<h1>청효 한우곰탕</h1>
${keyChips(P)}
<p class="bones">${esc(P.bones)}</p>
${img(ctx, P.photo.src, P.photo.alt, 'pimg')}
${shopBtn(ctx, '스마트스토어에서 사기')}
</section>
<section class="story"><h2>가족에게 끓여 주던 곰탕</h2>${P.story.map(t => `<p>${esc(t)}</p>`).join('')}</section>
${clipTabs(ctx, P)}
${P.photo2 ? `<figure class="solo">${img(ctx, P.photo2.src, P.photo2.alt, 'pimg')}<figcaption>뚝배기에 담은 청효 한우곰탕</figcaption></figure>` : ''}
<section class="pblock"><h2>표시사항</h2>
<table class="menu label short"><tbody>${P.label.filter(([k]) => ['식품유형', '원재료명 및 함량', '소비기한', '보관방법'].includes(k)).map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
${labelBox(P)}
</section>
<h2>청효가 이 자료실을 만드는 이유</h2>
<p>곰탕과 설렁탕은 무엇이 다른지, 어느 부위가 국물에 맞는지, 한 그릇에 나트륨은 얼마나 되는지. 곰탕을 만드는 사람으로서 이런 답을 식약처·축산물 공공데이터처럼 누구나 확인할 수 있는 자료로 정리해 둡니다. 모든 글 아래에 출처와 확인일을 적습니다.</p>
${storeBlock(ctx)}`;
}

export function storePage(ctx) {
  return `<p class="crumb"><a href="${ctx.base}/">홈</a> › <a href="${ctx.base}/cheonghyo/">청효</a></p>
<h1>지월리 메밀향 매장 안내</h1>
<p class="lead">청효 한우곰탕을 만드는 사람이 운영하는 매장입니다.</p>
${storeBlock(ctx, { full: true })}
${productBlock(ctx)}`;
}
