// qbot 화면 측정(브라우저 안에서 실행). 판단 기준은 숫자뿐 — 주관 없음.
// 돌려주는 것: [{r: 규칙번호, t: 'fix'|'check'|'note', m: 설명, e: 요소 이름}]
(opt) => {
  const W = opt.vw || innerWidth, H = innerHeight, out = [];
  const add = (r, t, m, e) => out.push({ r, t, m, e: e || '' });
  const vis = (e) => {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (e.checkVisibility && !e.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) return false;
    const cd = e.closest('details:not([open])'); if (cd && !(e.tagName === 'SUMMARY' && e.parentElement === cd) && !e.closest('summary')) return false;
    return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0 &&
      !e.closest('[hidden],[aria-hidden="true"],dialog:not([open]),.vh,.sr-only,.visually-hidden,.skip');
  };
  const nm = (e) => {
    const id = e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '');
    const tx = (e.innerText || e.value || e.getAttribute('aria-label') || e.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    return id + (tx ? ' "' + tx + '"' : '');
  };
  // 가로로 스크롤되는 상자 안은 '화면 밖'으로 보지 않음
  const inScroller = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) return true; } return false; };
  const INTER = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link],[role=switch],[tabindex]:not([tabindex="-1"])';
  const inter = [...document.querySelectorAll(INTER)].filter(vis);

  // L1 화면 가로 넘침
  const sw = Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0);
  if (sw > W + 1) {
    const wide = [...document.querySelectorAll('body *')].filter((e) => vis(e) && !inScroller(e) && e.getBoundingClientRect().right > W + 1).slice(-1)[0];
    add('L1', 'fix', `화면이 옆으로 ${sw - W}px 넘침`, wide ? nm(wide) : '');
  }
  // L2 글자 잘림(칸 안에 다 안 들어감) · L5 말줄임(...)으로 숨겨짐
  for (const e of document.querySelectorAll('body *')) {
    if (!vis(e) || !e.childNodes.length) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own && !/^(INPUT|BUTTON|SELECT)$/.test(e.tagName)) continue;
    const s = getComputedStyle(e), hid = (v) => /(hidden|clip)/.test(v);
    if (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') continue;
    if (s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) add('L5', 'check', '글자가 …으로 줄어 다 안 보임', nm(e));
    else if (hid(s.overflowX) && e.scrollWidth > e.clientWidth + 1) add('L2', 'fix', `글자가 옆으로 ${e.scrollWidth - e.clientWidth}px 잘림`, nm(e));
    else if (hid(s.overflowY) && e.scrollHeight > e.clientHeight + 2 && !s.webkitLineClamp?.match(/\d/)) add('L2', 'fix', `글자가 아래로 ${e.scrollHeight - e.clientHeight}px 잘림`, nm(e));
  }
  // L3 누르는 것끼리 겹침 · L4 화면 밖
  const pinned = (e) => { for (let p = e; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === 'fixed' || ps === 'sticky') return true; } return false; };
  // 스크롤 상자에 가려 안 보이는 부분은 잘라 냄(가려진 것끼리 '겹침'이 아님)
  const clip = (e) => { let r = e.getBoundingClientRect(), L = r.left, T = r.top, R = r.right, B = r.bottom;
    for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const q = p.getBoundingClientRect(); if (s.overflowX !== 'visible') { L = Math.max(L, q.left); R = Math.min(R, q.right); } if (s.overflowY !== 'visible') { T = Math.max(T, q.top); B = Math.min(B, q.bottom); } } }
    return { left: L, top: T, right: R, bottom: B, width: R - L, height: B - T }; };
  const rects = inter.map((e) => [e, clip(e), e.getBoundingClientRect()]).filter(([, r]) => r.width > 1 && r.height > 1);
  for (let i = 0; i < rects.length; i++) {
    const [a, ra] = rects[i];
    if ((ra.right > W + 1 || ra.left < -1) && !inScroller(a) && getComputedStyle(a).position !== 'fixed') add('L4', 'fix', '누르는 곳이 화면 밖에 있음', nm(a));
    for (let j = i + 1; j < rects.length; j++) {
      const [b, rb] = rects[j];
      if (a.contains(b) || b.contains(a) || pinned(a) !== pinned(b)) continue;
      const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ox > 4 && oy > 4) add('L3', 'fix', '누르는 곳 두 개가 겹침', nm(a) + ' ↔ ' + nm(b));
    }
  }
  // T1 터치 크기 (문장 속 글자 링크는 제외)
  for (const [e, , r] of rects) {
    if (e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.parentElement && /^(P|LI|SPAN|SMALL|TD|DD|LABEL)$/.test(e.parentElement.tagName)) continue;
    if (/^(INPUT)$/.test(e.tagName) && /^(checkbox|radio)$/.test(e.type) && e.closest('label')) continue;
    const m = Math.min(r.width, r.height);
    if (m < opt.touchFix) add('T1', 'fix', `누르는 곳이 ${Math.round(m)}px (${opt.touchFix} 미만)`, nm(e));
    else if (m < opt.touchCheck) add('T2', 'check', `누르는 곳이 ${Math.round(m)}px (${opt.touchCheck} 권장)`, nm(e));
  }
  // C 글자 대비 · S 작은 글자
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (e) => { for (let p = e; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.backgroundImage !== 'none') return null; const c = rgb(s.backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > 0.9)) return c; } return [255, 255, 255]; };
  let c7 = 0;
  for (const e of document.querySelectorAll('body *')) {
    if (!vis(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const s = getComputedStyle(e), px = parseFloat(s.fontSize);
    if (px < opt.minFont) add('S1', 'fix', `글자 ${px.toFixed(1)}px (${opt.minFont}px 미만)`, nm(e));
    const bg = bgOf(e); if (!bg) continue;
    const fg = rgb(s.color); if (fg[3] !== undefined && fg[3] < 0.9) continue;
    const L1 = lum(fg), L2 = lum(bg), cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const big = px >= 24 || (px >= 18.6 && +s.fontWeight >= 700);
    if (cr < (big ? 3 : 4.5)) add('C1', 'fix', `글자 대비 ${cr.toFixed(2)} (기준 ${big ? 3 : 4.5})`, nm(e));
    else if (cr < 7) c7++;
  }
  if (c7 && opt.senior) add('P1', 'check', `80대 기준 대비 7:1 미만 글자 ${c7}곳`, '');
  // B 화면에 새어 나온 프로그램 글자
  const txt = document.body ? document.body.innerText : '';
  const bad = txt.match(/\bNaN\b|\bInfinity\b|\bundefined\b|\[object Object\]|\{[a-zA-Z_][\w.]*\}|\$\{[^}]*\}|__\w+__/g);
  if (bad) add('B1', 'fix', '화면에 프로그램 글자가 보임: ' + [...new Set(bad)].slice(0, 4).join(' '), '');
  // P 페르소나(숫자 규칙)
  if (opt.jargon && opt.jargon.length) { const hit = opt.jargon.filter((w) => txt.includes(w)); if (hit.length) add('P2', 'note', '80대에게 어려운 말: ' + hit.slice(0, 6).join(', '), ''); }
  if (opt.maxSentence) { const long = txt.split(/(?<=[.!?。！？])\s+|\n+/).filter((s) => s.trim().length > opt.maxSentence); if (long.length > 3) add('P3', 'note', `${opt.maxSentence}자 넘는 긴 문장 ${long.length}개`, long[0].slice(0, 30)); }
  if (opt.firstInput) {
    const f = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea')].filter(vis)[0];
    if (f && f.getBoundingClientRect().top + scrollY > H) add('P4', 'check', '첫 화면에 입력칸이 없음(스크롤해야 보임)', nm(f));
  }
  return out;
}
