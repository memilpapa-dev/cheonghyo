import test from 'node:test';
import assert from 'node:assert/strict';
import { slugify, paragraphs, shouldNoindex, kst, change, esc } from '../src/lib.js';
import { riskyWords } from '../src/boards.js';
import { parseXml, explain, redact, buildUrl } from '../src/prices.js';

test('slug keeps Korean, drops symbols', () => {
  assert.equal(slugify('오늘 양지 30kg 들어왔어요!'), '오늘-양지-30kg-들어왔어요');
  assert.equal(slugify('!!!'), 'post');
});
test('body is escaped, never raw HTML', () => {
  assert.equal(paragraphs('<b>a</b>\n줄\n\n둘째'), '<p>&lt;b&gt;a&lt;/b&gt;<br>줄</p>\n<p>둘째</p>');
  assert.equal(esc('"\'&'), '&quot;&#39;&amp;');
});
test('short notice is noindex, long note is indexed, drafts never', () => {
  assert.equal(shouldNoindex({ board: 'notice', status: 'published', noindex: 0, body: '오늘 휴무' }), true);
  assert.equal(shouldNoindex({ board: 'note', status: 'published', noindex: 0, body: '가'.repeat(250) }), false);
  assert.equal(shouldNoindex({ board: 'note', status: 'draft', noindex: 0, body: '가'.repeat(250) }), true);
  assert.equal(shouldNoindex({ board: 'note', status: 'published', noindex: 1, body: '가'.repeat(250) }), true);
});
test('KST formatting', () => {
  assert.equal(kst('2026-12-07T22:15:00Z'), '2026년 12월 8일 오전 7:15');
});
test('change arrows follow beomi rule', () => {
  assert.deepEqual(change(110, 100), { cls: 'up', text: '▲ 10원 (10.0%)' });
  assert.equal(change(90, 100).cls, 'down');
  assert.equal(change(100, null).text, '–');
});
test('risky ad words are caught', () => {
  assert.deepEqual(riskyWords('면역력에 좋은 최저가 곰탕'), ['면역', '최저가']);
});
test('XML parse and auth error message', () => {
  const ok = parseXml('<response><header><resultCode>00</resultCode><resultMsg>OK</resultMsg></header><body><items><item><a>1</a><b>x</b></item></items><totalCount>1</totalCount></body></response>');
  assert.equal(ok.items.length, 1); assert.deepEqual(ok.items[0], { a: '1', b: 'x' });
  const bad = parseXml('<OpenAPI_ServiceResponse><cmmMsgHeader><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg><returnReasonCode>30</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>');
  assert.match(explain(bad, 200), /활용신청/);
});
test('key never leaks in logs', () => {
  const k = 'abc%2Bdef%3D%3Dxyz123';
  const u = buildUrl(k, '20261207');
  assert.doesNotMatch(redact('fail ' + u, k), /abc/);
});

test('출처 줄은 이름만 보이는 바깥 링크가 되고, 그 밖의 바깥 주소와 위험한 주소는 글자로 남는다', () => {
  assert.equal(paragraphs('출처: 가 & 나 <https://a.kr/x?b=1&c=2>'), '<p><a href="https://a.kr/x?b=1&amp;c=2" target="_blank" rel="noopener">가 &amp; 나</a></p>');
  assert.ok(!paragraphs('출처: 나쁨 <javascript:alert(1)>').includes('<a'));
  assert.ok(!paragraphs('https://a.kr/x').includes('<a'));
});
