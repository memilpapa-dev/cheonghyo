// 관리자 확인. Cloudflare Access 가 앞에서 막아 주지만, workers.dev 주소처럼 Access 를 거치지 않는 길이 있을 수 있어
// Worker 가 Access 서명(JWT)을 직접 검증한다. 설정이 없으면 관리자 화면은 아예 열리지 않는다(실패 시 닫힘).
const certCache = { at: 0, keys: null };

function b64urlToBytes(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
const json = (s) => JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));

async function accessKeys(team) {
  if (certCache.keys && Date.now() - certCache.at < 3600e3) return certCache.keys;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('certs ' + r.status);
  certCache.keys = (await r.json()).keys || [];
  certCache.at = Date.now();
  return certCache.keys;
}

async function sha256hex(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export async function setting(env, k) {
  try { return (await env.DB.prepare('SELECT v FROM settings WHERE k = ?').bind(k).first())?.v ?? null; } catch { return null; }
}
const cookieToken = (req) => (String(req.headers.get('Cookie') || '').match(/(?:^|;\s*)adm=([A-Za-z0-9_-]{32,})/) || [])[1] || null;

/** 대표님 폰 즐겨찾기 열쇠: D1 settings 의 admin_token_hash 와 맞으면 관리자. 열쇠 원문은 어디에도 저장하지 않는다. */
export async function tokenOk(env, token) {
  const want = await setting(env, 'admin_token_hash');
  return !!(token && want && (await sha256hex(token)) === want);
}
export async function cookieAdmin(req, env) {
  return (await tokenOk(env, cookieToken(req))) ? 'owner' : null;
}

/** 관리자면 이메일, 아니면 null. env: ACCESS_TEAM_DOMAIN(예: xxx.cloudflareaccess.com), ACCESS_AUD, ADMIN_EMAIL */
export async function adminEmail(request, env) {
  const url = new URL(request.url);
  // 내 컴퓨터 시험용(wrangler dev --local). 실제 주소에서는 절대 열리지 않는다.
  if (env.DEV_ADMIN === '1' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')) return 'dev@localhost';
  const byCookie = await cookieAdmin(request, env);
  if (byCookie) return byCookie;
  const team = env.ACCESS_TEAM_DOMAIN, aud = env.ACCESS_AUD, allowed = String(env.ADMIN_EMAIL || '').toLowerCase().trim();
  if (!team || !aud || !allowed) return null;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return null;
  try {
    const [h64, p64, s64] = token.split('.');
    const header = json(h64), payload = json(p64);
    const jwk = (await accessKeys(team)).find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(s64), new TextEncoder().encode(`${h64}.${p64}`));
    if (!ok) return null;
    const now = Date.now() / 1000;
    const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!auds.includes(aud) || (payload.exp && payload.exp < now) || payload.iss !== `https://${team}`) return null;
    const email = String(payload.email || '').toLowerCase();
    return email === allowed ? email : null;
  } catch {
    return null;
  }
}

/** 다른 사이트에서 몰래 보내는 저장 요청 막기(같은 주소에서 온 것만) */
export function sameOrigin(request) {
  const o = request.headers.get('Origin');
  return !!o && o === new URL(request.url).origin;
}
