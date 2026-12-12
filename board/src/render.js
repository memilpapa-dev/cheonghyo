// 서버에서 HTML 을 만든다(검색엔진이 그대로 읽음). 색·크기는 범이 공통 토큰(theme/tokens.css)과 같은 값.
import { esc } from './lib.js';
import { BOARDS } from './boards.js';

const CSS = `:root{color-scheme:light;--fg:#25283A;--acc:#25283A;--accfg:#fff;--hl:#FFE24D;--bg:#F4F6F9;--card:#fff;--cardline:#E3E7ED;--sub:#626879;--line:#DCE1E8;--up:#B42318;--down:#175CD3;--fs-title:24px;--fs-card:18px;--fs-body:16px;--fs-small:14px;--fs-min:13px;--r-card:14px;--r-ctl:12px;--maxw:520px;--font:"Pretendard Variable",Pretendard,system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:var(--fs-body)/1.6 var(--font)}
.wrap{max-width:var(--maxw);margin:0 auto;padding:16px}
header.top{display:flex;align-items:center;gap:12px;padding:12px 16px;max-width:var(--maxw);margin:0 auto}
header.top a.home{font-weight:700;color:var(--fg);text-decoration:none}
nav.tabs{display:flex;gap:8px;overflow-x:auto;max-width:var(--maxw);margin:0 auto;padding:0 16px 8px}
nav.tabs a{flex:none;padding:8px 14px;border:1px solid var(--cardline);border-radius:999px;background:var(--card);color:var(--fg);text-decoration:none;font-size:var(--fs-small)}
nav.tabs a[aria-current]{background:var(--acc);color:var(--accfg);border-color:var(--acc)}
h1{font-size:var(--fs-title);line-height:1.3;margin:8px 0 4px}h2{font-size:var(--fs-card);margin:24px 0 8px}
.lead,.meta{color:var(--sub);font-size:var(--fs-small)}
.card{background:var(--card);border:1px solid var(--cardline);border-radius:var(--r-card);padding:16px;margin:12px 0}
.list a.item{display:block;color:var(--fg);text-decoration:none}.list a.item b{display:block;font-size:var(--fs-card)}
.key{background:var(--hl);color:var(--fg);padding:0 4px;border-radius:4px;font-variant-numeric:tabular-nums}
.up{color:var(--up)}.down{color:var(--down)}.flat{color:var(--sub)}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}th:first-child,td:first-child{text-align:left}
figure{margin:12px 0}figure img{width:100%;height:auto;border-radius:var(--r-ctl)}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border-radius:var(--r-ctl);background:var(--acc);color:var(--accfg);border:0;font:inherit;text-decoration:none}
footer{max-width:var(--maxw);margin:32px auto;padding:16px;color:var(--sub);font-size:var(--fs-min)}
label{display:block;margin:12px 0 4px;font-weight:600}input,select,textarea{width:100%;min-height:48px;padding:10px 12px;border:1px solid var(--cardline);border-radius:var(--r-ctl);font:inherit;background:var(--card);color:var(--fg)}
textarea{min-height:200px}.warn{color:var(--up);font-weight:600}.row{display:flex;gap:8px;align-items:center}.row input[type=checkbox]{width:auto;min-height:0}`;

/** 한 장 전체 */
export function page({ title, description = '', canonical = '', noindex = false, current = '', body, jsonld = null, extraHead = '' }) {
  const tabs = BOARDS.map((b) => `<a href="/news/${b.id}/"${current === b.id ? ' aria-current="page"' : ''}>${esc(b.name)}</a>`).join('');
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>${description ? `<meta name="description" content="${esc(description)}">` : ''}
<meta name="naver-site-verification" content="8cbe033956013f4c7d4c6f440ab93eeac96e6343">${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}${noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
<link rel="alternate" type="application/rss+xml" title="청효 소식" href="/news/feed.xml">
<style>${CSS}</style>${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}${extraHead}</head>
<body><header class="top"><a class="home" href="/">청효</a><a href="/news/" style="color:var(--sub);text-decoration:none">소식판</a></header>
<nav class="tabs" aria-label="게시판">${tabs}</nav>
<main class="wrap">${body}</main>
<footer>청효 소식판은 청효 대표가 직접 올립니다. 문의는 <a href="/contact/">문의 양식</a>으로 보내 주세요.</footer></body></html>`;
}

export const html = (s, status = 200, headers = {}) => new Response(s, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...headers } });
