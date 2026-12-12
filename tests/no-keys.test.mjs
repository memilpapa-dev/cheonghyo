// node --test tests/no-keys.test.mjs — 일부러 키를 넣은 사본은 잡고, 깨끗한 사본은 안 잡는지.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { scan } from '../scripts/check-no-keys.mjs';

const FAKE = 'Zm9vYmFyRkFLRWtleUZPUlRFU1Rvbmx5MTIzNDU2Nzg5MGFiY2RlZmdoaWprbG1ub3BxcnN0dXZ3eHl6QUJDREVGR0g='; // 가짜
const keys = `# 키\n| DATA_GO_KEY | 공공데이터포털 | 12-12 | 경락가격 | ${FAKE} |\n`;
function site(html) {
  const r = mkdtempSync(join(tmpdir(), 'nokeys-'));
  mkdirSync(join(r, 'site'));
  writeFileSync(join(r, 'site', 'index.html'), html);
  return r;
}

test('깨끗한 쪽은 통과(오탐 0)', () => {
  const r = site('<p>serviceKey=*** 로 가림, 한우 1++ 21시간</p><img src="data:image/png;base64,AAAA">');
  assert.deepEqual(scan({ root: r, pub: join(r, 'site'), keysText: keys }).found, []);
});
test('키 값이 들어가면 잡음', () => {
  const r = site(`<script>const k="${encodeURIComponent(FAKE)}"</script>`);
  assert.ok(scan({ root: r, pub: join(r, 'site'), keysText: keys }).found.some((f) => f.includes('키.md')));
});
test('키 파일 없어도 serviceKey 모양은 잡음', () => {
  const r = site('<a href="https://apis.data.go.kr/x?serviceKey=abcDEF123456789xyz">x</a>');
  assert.equal(scan({ root: r, pub: join(r, 'site'), keysText: null }).found.length, 1);
});
