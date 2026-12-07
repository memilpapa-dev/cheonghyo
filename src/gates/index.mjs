// 품질 관문. 자동 관문(G1~G7)을 모두 통과하고, 외부 검수(검수봇/Opus/운영자) 판정이 pass 이며
// 판정 당시 내용 해시가 지금과 같을 때만 운영 빌드에 들어간다.
import fs from 'node:fs';
import path from 'node:path';
import { GATE, SECTIONS } from '../config.mjs';
import { bodyText, shingles, jaccard, hash, readJson } from '../lib.mjs';

// worst 유사도 쌍은 둘 중 우선순위가 낮은 쪽만 걸린다 (원본까지 같이 떨어지지 않게)
const DATA_KINDS = new Set(['table', 'steps', 'compare']);
const REQUIRED = ['id', 'type', 'section', 'slug', 'title', 'question', 'answer', 'blocks', 'status'];

export function contentHash(r) {
  const { _file, status, reviewer, checked_at, published_at, updated_at, ...rest } = r; // 예약일을 바꿔도 검수 판정이 무효가 되지 않게
  return hash(rest);
}

export function runGates(records, { sources, evidence, verdictDir }) {
  const results = new Map();
  const byId = new Map(records.map(r => [r.id, r]));
  const sh = new Map(records.map(r => [r.id, shingles(bodyText(r))]));
  // title_key: 템플릿 문구(예: '만드는 법과 재료')를 뺀 고유 이름. 없으면 제목 전체로 비교
  const titleSh = new Map(records.map(r => [r.id, shingles(r.title_key || r.title || '', 2)]));
  // 원천 키·제목이 겹치면 '주인'은 상태가 높은 쪽(approved>reviewed>sample>draft), 같으면 먼저 발행된 쪽. 나머지가 걸린다.
  const rank = r => ({ approved: 4, reviewed: 3, sample: 2, draft: 1 }[r.status] || 0);
  const order = [...records].sort((a, b) => rank(b) - rank(a) || (a.published_at || '9').localeCompare(b.published_at || '9') || a.id.localeCompare(b.id));
  const priority = new Map(order.map((r, i) => [r.id, i]));
  const keyOwner = new Map();
  const urlOwner = new Map();
  for (const r of order) { const u = `/${r.section}/${r.slug}/`; if (!urlOwner.has(u)) urlOwner.set(u, r.id); }
  for (const r of order) for (const k of r.unique_keys || []) if (!keyOwner.has(k)) keyOwner.set(k, r.id);

  for (const r of records) {
    const errors = [], warnings = [];
    const err = (g, m) => errors.push(`${g} ${m}`);

    // G1 형식: 필수 칸, 섹션-유형 일치, 첫 답 길이
    for (const k of REQUIRED) if (r[k] == null || r[k] === '') err('G1', `필수 칸 없음: ${k}`);
    const sec = SECTIONS[r.section];
    if (!sec) err('G1', `없는 섹션: ${r.section}`);
    else if (!sec.types.includes(r.type)) err('G1', `${r.section} 섹션에 ${r.type} 유형은 못 들어감`);
    if (r.slug && !/^[a-z0-9-]+$/.test(r.slug)) err('G1', `slug 형식 오류: ${r.slug}`);
    const url = `/${r.section}/${r.slug}/`;
    if (urlOwner.get(url) !== r.id) err('G1', `주소 ${url} 를 ${urlOwner.get(url)} 가 이미 씀`);
    const al = (r.answer || '').length;
    if (al < GATE.answerMin || al > GATE.answerMax) err('G1', `첫 답 길이 ${al}자 (기준 ${GATE.answerMin}~${GATE.answerMax})`);

    // G2 출처·라이선스: 데이터 블록마다 출처, 출처는 상업 이용 가능해야
    const usedSources = new Set();
    for (const b of r.blocks || []) {
      if (!DATA_KINDS.has(b.kind)) continue;
      if (!b.source) { err('G2', `데이터 블록 "${b.caption || b.kind}"에 출처 없음`); continue; }
      const [sid] = b.source.split(':');
      usedSources.add(sid);
      const s = sources[sid];
      if (!s) err('G2', `등록되지 않은 출처: ${sid}`);
      else if (s.commercial_ok !== true && !errors.some(e => e.includes(`출처: ${sid} `))) err('G2', `상업 이용 확인 안 된 출처: ${sid} (${s.license})`);
    }

    // G3 고유 데이터: 원천 키 중복 금지 + 실제 데이터 블록 최소량
    for (const k of r.unique_keys || []) {
      if (keyOwner.get(k) !== r.id) err('G3', `원천 키 ${k} 가 이미 ${keyOwner.get(k)} 페이지의 주 데이터`);
    }
    if (!(r.unique_keys || []).length) err('G3', '고유 데이터 키(unique_keys) 없음');
    const dataBlocks = (r.blocks || []).filter(b => DATA_KINDS.has(b.kind) && ((b.rows || b.items || []).length >= GATE.minDataRows));
    if (dataBlocks.length < GATE.minDataBlocks) err('G3', `데이터 블록(표·단계·비교 ${GATE.minDataRows}행 이상) ${dataBlocks.length}개`);

    // G4 얇음: 본문 글자 바닥선
    const chars = bodyText(r).replace(/\s/g, '').length;
    if (chars < GATE.minBodyChars) err('G4', `본문 ${chars}자 (바닥 ${GATE.minBodyChars}자)`);

    // G5 중복: 다른 모든 페이지와 본문 유사도, 제목 유사도
    let worst = { id: null, sim: 0 };
    for (const o of records) {
      if (o.id === r.id) continue;
      const s = jaccard(sh.get(r.id), sh.get(o.id));
      if (s > worst.sim) worst = { id: o.id, sim: s };
      const ts = jaccard(titleSh.get(r.id), titleSh.get(o.id));
      if (ts > GATE.maxTitleSimilarity && priority.get(r.id) > priority.get(o.id)) err('G5', `제목이 ${o.id} 와 ${(ts * 100).toFixed(0)}% 비슷`);
    }
    if (worst.sim > GATE.maxSimilarity && priority.get(r.id) > priority.get(worst.id)) err('G5', `본문이 ${worst.id} 와 ${(worst.sim * 100).toFixed(0)}% 겹침 (상한 ${GATE.maxSimilarity * 100}%)`);

    // G6 연결: 다음 질문·관련 글이 실제 페이지인지, 자기 자신/같은 답으로 보내지 않는지
    if (r.next_question) {
      if (!byId.has(r.next_question)) err('G6', `다음 질문 ${r.next_question} 페이지 없음`);
      if (r.next_question === r.id) err('G6', '다음 질문이 자기 자신');
    } else warnings.push('G6 다음 질문 없음');
    for (const id of r.related || []) if (!byId.has(id)) warnings.push(`G6 관련 글 ${id} 없음 (빌드 때 빠짐)`);

    // G7 브랜드 주장: 청효 수치·주장은 증빙 ID 필수, 무관한 글에 상품 버튼 금지
    for (const c of r.claims || []) {
      if (!c.evidence || !evidence[c.evidence]) err('G7', `증빙 없는 청효 주장: "${c.text}"`);
    }
    if (r.brand_relation === 'none' && r.cta) err('G7', '청효와 관계없는 글에 상품 버튼');
    if (usedSources.has('sample')) warnings.push('샘플 문구 포함 — 운영 빌드 제외');

    // 외부 검수 판정 (검수봇/Opus/운영자)
    const h = contentHash(r);
    let verdict = null;
    const vf = path.join(verdictDir, `${r.id}.json`);
    if (fs.existsSync(vf)) {
      const v = readJson(vf);
      verdict = { ...v, stale: v.content_hash !== h };
    }

    results.set(r.id, {
      id: r.id, autoPass: errors.length === 0, errors, warnings, chars,
      maxSimilarTo: worst.id, maxSimilarity: Number(worst.sim.toFixed(3)), contentHash: h, verdict,
    });
  }
  return results;
}

// published_at 이 오늘 이후인 승인 페이지는 '예약'이다. 매일 빌드하면 그날 몫(예: 5개)이 자동 공개된다.
export function isPublishable(r, g, today = new Date().toISOString().slice(0, 10)) {
  return r.status === 'approved' && (r.published_at || '9999') <= today && g.autoPass && g.verdict && g.verdict.verdict === 'pass' && !g.verdict.stale;
}
