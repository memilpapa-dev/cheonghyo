// 자료 확인일 만료 검사. 공개 쪽이 쓰는 자료마다 다음 확인일(확인일 + 30일, 근거 문서는 recheck_days)을 따진다.
//   node scripts/check-expiry.mjs [--today=YYYY-MM-DD] [--warn=14]
// 지난 자료가 있으면 종료 코드 1, 14일 안에 지나면 알림만. 급한 고침을 올려야 할 때만 ALLOW_STALE=1 로 지나간다(목록은 그대로 찍는다).
import { PAGES } from '../src/library/pages.mjs';
import { source } from '../src/library/data.mjs';

const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3).trim() || d;
const today = arg('today', new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)); // 한국 날짜
const warn = Number(arg('warn', 14));
const badArg = process.argv.slice(2).some(a => !/^--(today|warn)=./.test(a));
const real = /^\d{4}-\d{2}-\d{2}$/.test(today) && !Number.isNaN(Date.parse(today)) && new Date(today).toISOString().slice(0, 10) === today;
if (badArg || !real || !(warn >= 0)) { console.error('날짜는 --today=YYYY-MM-DD, 알림 날수는 --warn=숫자 로 적습니다.'); process.exit(2); }
const day = 86400e3;

// 자료 → 쓰는 쪽. 매장 정보와 대표 확인 사실은 브랜드 쪽에도 쓰인다.
const used = new Map([['store-info', ['모든 쪽(매장 정보)']], ['cheonghyo-owner', ['브랜드 쪽']]]);
for (const p of PAGES) for (const id of new Set([...p.sources, ...(p.refs || [])])) used.set(id, [...(used.get(id) || []), p.slug]);

const rows = [...used].map(([id, pages]) => {
  const s = source(id), t = Date.parse(s?.checked_at || '');
  if (Number.isNaN(t)) return { id, pages, name: s?.name || id, left: -Infinity, next: '확인일 없음' };
  const next = t + (s.recheck_days || 30) * day;
  return { id, pages, name: s.name, checked: s.checked_at, next: new Date(next).toISOString().slice(0, 10), left: Math.round((next - Date.parse(today)) / day) };
}).sort((a, b) => a.left - b.left);

const stale = rows.filter(r => r.left < 0), soon = rows.filter(r => r.left >= 0 && r.left <= warn);
const line = r => `  ${r.next} (${r.checked ? (r.left < 0 ? `${-r.left}일 지남` : `${r.left}일 남음`) : '날짜 없음'}) ${r.name} · ${r.pages.length > 4 ? `${r.pages.slice(0, 3).join(', ')} 등 ${r.pages.length}곳` : r.pages.join(', ')}`;
if (stale.length) console.log(`만료된 자료 ${stale.length}개 — 원본과 대조한 뒤 checked_at 을 고치세요\n${stale.map(line).join('\n')}`);
if (soon.length) console.log(`${warn}일 안에 만료되는 자료 ${soon.length}개\n${soon.map(line).join('\n')}`);
console.log(`자료 확인일 검사(${today}): 자료 ${rows.length}개 · 만료 ${stale.length} · 곧 만료 ${soon.length}`);
if (stale.length && process.env.ALLOW_STALE !== '1') process.exit(1);
