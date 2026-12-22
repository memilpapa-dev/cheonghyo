// 손님이 보는 소식판 쪽을 브랜드 사이트와 같은 틀(머리·메뉴·바닥·글꼴·색)로 그린다.
// 틀은 브랜드 빌드가 만든 site/assets/brand/news.tpl 하나뿐이다(src/build-launch.mjs). 여기서는 @@…@@ 자리만 채운다.
// 관리자 화면(/admin)은 손님이 보지 않으므로 예전 틀(render.js)을 그대로 쓴다.
import { esc } from './lib.js';
import { page as plainPage } from './render.js';

export const TPL_PATH = '/assets/brand/news.tpl';
let tplCache = null; let tplAt = 0;

/** 틀 읽기(ASSETS). 1분 동안 Worker 메모리에 둔다. 못 읽으면 null → 예전 틀로 대신 그린다. */
export async function loadTemplate(env) {
  if (tplCache && Date.now() - tplAt < 60e3) return tplCache;
  if (!env.ASSETS) return null;
  try {
    const r = await env.ASSETS.fetch(new Request('https://assets.local' + TPL_PATH));
    if (!r.ok) return null;
    const t = await r.text();
    if (!t.includes('@@BODY@@')) return null;
    tplCache = t; tplAt = Date.now();
    return t;
  } catch { return null; }
}

/** 틀에 쪽 내용 채우기. 시험에서 바로 부를 수 있게 틀 글자를 받는다. */
export function fillTemplate(tpl, { title, description = '', path = '/news/', canonical = '', noindex = false, body, jsonld = null }) {
  const head = [
    noindex ? '<meta name="robots" content="noindex,nofollow">' : '',
    '<link rel="alternate" type="application/rss+xml" title="브랜드 소식" href="/news/feed.xml">',
    jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : '',
  ].join('');
  let out = tpl.split('@@TITLE@@').join(esc(title)).split('@@DESC@@').join(esc(description)).split('@@PATH@@').join(esc(path));
  // 빌드가 넣은 canonical 은 SITE_URL+경로. 검색 닫힘이거나 noindex 쪽이면 canonical 을 빼고, 쪽이 따로 준 값이 있으면 그것을 쓴다.
  out = out.replace(/<link rel="canonical" href="[^"]*">/, noindex ? '' : canonical ? `<link rel="canonical" href="${esc(canonical)}">` : '$&');
  return out.replace('@@HEAD@@', head).replace('@@BODY@@', () => body);
}

/** 손님 쪽 한 장. 틀이 없으면(로컬 시험 등) 예전 틀. */
export async function brandPage(env, o) {
  const tpl = await loadTemplate(env);
  if (!tpl) return plainPage({ ...o, body: o.body });
  return fillTemplate(tpl, o);
}

/* ---------- 부품(브랜드 CSS 의 기존 부품만 씀: lib-head·cat·cat-group·tbl·journal·crumb·qh·btn) ---------- */
export const head = (micro, h1, lead) => `<section class="lib-head shell m1"><span class="micro">${esc(micro)}</span><h1>${esc(h1)}<span class="dot y" aria-hidden="true"></span></h1>${lead ? `<p>${esc(lead)}</p>` : ''}</section>`;

/** 글이 아직 없을 때: "준비 중" 빈 칸 대신 짧은 인사와 갈 곳 두 개 */
export const emptyNote = (text = '첫 소식을 정리하고 있습니다. 그동안 브랜드 이야기와 자료실을 먼저 둘러보세요.') =>
  `<section class="journal shell"><p>${esc(text)}</p><div class="cta-row"><a class="btn sub" href="/story/">대표 인사<i>→</i></a><a class="btn sub" href="/library/">식재료 자료실<i>→</i></a></div></section>`;

/** 게시판 고르기: 내용이 있는 게시판만 글자 링크로 */
export const boardTabs = (boards, current) => boards.length < 2 ? '' :
  `<nav class="crumb shell" aria-label="소식 분류"><a href="/news/"${!current ? ' aria-current="page"' : ''}>전체</a>${boards.map((b) => ` · <a href="/news/${b.id}/"${current === b.id ? ' aria-current="page"' : ''}>${esc(b.name)}</a>`).join('')}</nav>`;

/** 소식이 없을 때 브랜드 쪽 HTML 에서 소식 링크 빼기(빌드가 붙인 data-news 표시만 본다. 같은 태그가 안에 겹치지 않는 자리들). */
export function hideNewsLinks(html) {
  return html
    .replace(/<(a|li|section)\b[^>]*\bdata-news="hide"[^>]*>[\s\S]*?<\/\1>/g, '')
    .replace(/<a href="[^"]*" data-news="swap">[\s\S]*?<\/a>/g, () => `<a href="/story/"><span><small>STORY</small><span class="t">대표 인사</span></span><i aria-hidden="true">→</i></a>`);
}
