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

export function productBlock(ctx, { full = false } = {}) {
  const P = BRAND.product;
  return `<section class="pblock" aria-labelledby="pb-t">
<p class="kicker">상품</p><h2 id="pb-t">${esc(P.name)}</h2>
${P.photo ? `<img src="${esc(P.photo)}" alt="${esc(P.name)} 실제 제품 사진">` : need(ctx, '실제 제품 사진 1~3장 (포장·끓인 모습)', '휴대폰 사진이면 됩니다. AI 사진은 쓰지 않습니다.')}
${P.label ? '' : need(ctx, '최신 라벨 사진', '중량·원재료·보관 방법·데우는 법이 이 사진으로 확인되면 표로 보여 드립니다.')}
${full && !P.process ? need(ctx, '가마솥·장작으로 끓이는 사진이나 영상', '"어떻게 만드나요" 칸에 씁니다. 끓이는 시간·뼈 비율은 대표님 확인 뒤에만 적습니다.') : ''}
<p class="pnote">구성·가격·배송은 판매처에서 최신 정보로 확인하세요.</p>
${shopBtn(ctx)}
${full ? '' : `<a class="more" href="${ctx.base}/cheonghyo/">청효 이야기 더 보기 ›</a>`}
</section>`;
}

const won = n => `${n.toLocaleString('ko-KR')}원`;
function menuBlock(menu) {
  return `<h3>메뉴와 가격</h3>${menu.map(g => `<div class="menu-g"><h4>${esc(g.group)}</h4>
<table class="menu"><tbody>${g.items.map(([n, p, tag]) => `<tr><th scope="row">${esc(n)}${tag ? ` <small>${esc(tag)}</small>` : ''}</th><td>${won(p)}</td></tr>`).join('')}</tbody></table>
${g.note ? `<p class="pnote">${esc(g.note)}</p>` : ''}</div>`).join('')}
<p class="pnote">메뉴와 가격은 매장 사정에 따라 바뀔 수 있습니다.</p>`;
}

export function storeBlock(ctx, { full = false } = {}) {
  const S = BRAND.store;
  const row = (k, v, what) => v ? `<div><dt>${esc(k)}</dt><dd>${[].concat(v).map(esc).join('<br>')}</dd></div>` : (ctx.mode === 'production' ? '' : `<div class="miss"><dt>${esc(k)}</dt><dd>${esc(what)}</dd></div>`);
  return `<section class="sblock" aria-labelledby="sb-t">
<p class="kicker">매장</p><h2 id="sb-t">${esc(S.name)}</h2>
<dl class="info">${row('주소', S.address)}${row('영업시간', S.hours, '대표님 확인 필요')}${row('휴무', S.closed)}${S.phone ? `<div><dt>전화</dt><dd><a href="tel:${S.phone.replace(/[^\d]/g, '')}">${esc(S.phone)}</a></dd></div>` : row('전화', null, '대표님 확인 필요')}${row('주차', S.parking, '대표님 확인 필요')}${full ? row('이용', S.services) : ''}${full && S.tv ? row('방송', S.tv) : ''}</dl>
${full ? (S.menu ? menuBlock(S.menu) : `<h3>메뉴</h3>${need(ctx, '메뉴판 사진', '메뉴와 가격은 사진으로 확인된 것만 싣습니다.')}`) : ''}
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
  return `<p class="crumb"><a href="${ctx.base}/">홈</a></p>
<section class="hero-b sm">${seal('lg')}<p class="kicker">${esc(BRAND.hanja)}</p><h1>청효 한우곰탕</h1><p class="pos">${esc(BRAND.line)}</p></section>
${productBlock(ctx, { full: true })}
<h2>청효가 이 자료실을 만드는 이유</h2>
<p>곰탕과 설렁탕은 무엇이 다른지, 어느 부위가 국물에 맞는지, 한 그릇에 나트륨은 얼마나 되는지. 곰탕을 만드는 사람으로서 이런 답을 식약처·축산물 공공데이터처럼 누구나 확인할 수 있는 자료로 정리해 둡니다. 모든 글 아래에 출처와 확인일을 적습니다.</p>
${need(ctx, '대표님 한마디 (2~3문장)', '왜 곰탕을 시작했는지, 무엇을 지키는지. 받은 그대로 싣습니다.')}
${storeBlock(ctx)}`;
}

// 매장 첫 화면 바로가기: 오늘 영업시간 · 전화 · 길찾기 (폰에서 스크롤 없이 보이게)
export function storeQuick(ctx, { title = true } = {}) {
  const S = BRAND.store;
  return `<section class="squick" aria-label="매장 바로가기">${title ? `<p class="kicker">매장</p><strong>${esc(S.name)}</strong>` : ''}
<p class="meta">${esc(S.address)}<br>${(S.hours || []).map(esc).join('<br>')}<br>${esc(S.closed || '')}</p>
<div class="acts">${S.phone ? `<a class="cta" href="tel:${S.phone.replace(/[^\d]/g, '')}">전화 걸기</a>` : ''}<a class="cta" href="${mapUrl(S.address)}" rel="noopener">길찾기 <span aria-hidden="true">↗</span></a></div></section>`;
}
export function storePage(ctx) {
  return `<p class="crumb"><a href="${ctx.base}/">홈</a> › <a href="${ctx.base}/cheonghyo/">청효</a></p>
<h1>지월리 메밀향 매장 안내</h1>
<p class="lead">청효 한우곰탕을 만드는 사람이 운영하는 매장입니다.</p>
${storeQuick(ctx, { title: false })}
${storeBlock(ctx, { full: true })}
${productBlock(ctx)}`;
}
