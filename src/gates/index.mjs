// 품질 관문. 자동 관문(G1~G7)을 모두 통과하고, 외부 검수(검수봇/Opus/운영자) 판정이 pass 이며
// 판정 당시 내용 해시가 지금과 같을 때만 운영 빌드에 들어간다.
import { rawNumbers } from '../numbers.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { GATE, SECTIONS } from '../config.mjs';
import { bodyText, shingles, jaccard, hash, readJson } from '../lib.mjs';
import { measureValue, inboundLinks } from './value.mjs';

// worst 유사도 쌍은 둘 중 우선순위가 낮은 쪽만 걸린다 (원본까지 같이 떨어지지 않게)
const DATA_KINDS = new Set(['table', 'steps', 'compare']);
const REQUIRED = ['id', 'type', 'section', 'slug', 'title', 'question', 'answer', 'blocks', 'status'];

export function contentHash(r) {
  const { _file, status, reviewer, checked_at, published_at, updated_at, tier, launch_day, ...rest } = r; // 예약일을 바꿔도 검수 판정이 무효가 되지 않게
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
  const value = measureValue(records);      // 고유 가치 (원천 복사·틀 문장 제외)
  const inbound = inboundLinks(records);    // 다른 상세 페이지에서 들어오는 링크 수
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

    // G4 얇음: 전체 글자 바닥선 + 원천 복사·틀 문장을 뺀 '고유 내용' 하한
    const chars = bodyText(r).replace(/\s/g, '').length;
    const v = value.get(r.id);
    // 매장·브랜드 쪽 본문은 대표가 확인한 config BRAND 값으로 그린다 → 글자 수 하한 대신 G7 증빙으로 막는다
    const thinExempt = ['brand', 'store'].includes(r.type);
    if (!thinExempt && chars < GATE.minBodyChars) err('G4', `본문 ${chars}자 (바닥 ${GATE.minBodyChars}자)`);
    if (!thinExempt && v.unique < GATE.minUniqueChars) err('G4', `고유 내용 ${v.unique}자 (하한 ${GATE.minUniqueChars}자 · 원천 그대로 ${v.source}자, 틀 문장 ${v.template}자 제외)`);

    // G8 원천 그대로: 공공데이터 문장·표를 옮긴 비율. 다른 사이트에도 같은 글이 있으므로 페이지의 주인공이 되면 안 된다
    if (v.sourceShare > GATE.maxSourceShare) err('G8', `원천을 그대로 옮긴 비율 ${(v.sourceShare * 100).toFixed(0)}% (상한 ${GATE.maxSourceShare * 100}%)`);

    // G10 제목 틀: 같은 유형 제목의 대부분이 한 모양이면 템플릿 흔적 (경고)
    if (v.titleShapeShare > GATE.maxTitleShapeShare) warnings.push(`G10 제목 모양 "${v.titleShape}"이 같은 유형의 ${(v.titleShapeShare * 100).toFixed(0)}%`);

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
    const inb = inbound.get(r.id) || 0;
    if (!['brand', 'store'].includes(r.type)) {
      if (inb < GATE.minInbound) err('G6', `다른 상세 페이지에서 들어오는 링크 ${inb}개 (목록에서만 닿는 고아 페이지)`);
      else if (inb < GATE.goodInbound) warnings.push(`G6 들어오는 링크 ${inb}개 (권장 ${GATE.goodInbound}개 이상)`);
    }

    // G11 손으로 적은 숫자(범이 규약 §2.2): 직접 쓴 글의 숫자는 자료 칸에 묶인 자리표시여야 한다
    for (const b of r.blocks || []) {
      if (b.origin !== 'written') continue;
      const src = b.tmpl || b;
      const raw = [src.heading, ...(src.paras || [])].flatMap(rawNumbers);
      if (raw.length) err('G11', `직접 쓴 글에 자료로 확인 안 된 숫자 ${raw.length}개 (${raw.slice(0, 3).join(', ')})`);
      if (b.bind_missing) err('G11', `자리표시 ${b.bind_missing}개가 자료 칸을 못 찾음 (자료가 바뀜)`);
    }

    // G12 기준일(범이 규약 §2.6·§7-5): 쓴 공공자료마다 확인일이 있고, 다음 확인일(확인 후 30일)이 지나지 않았어야 한다
    if (!['brand', 'store'].includes(r.type)) {
      const ids = [...new Set((r.blocks || []).filter(b => b.source && b.origin !== 'written').map(b => b.source.split(':')[0]))].filter(id => id !== 'cheonghyo-owner');
      const noDate = ids.filter(id => !(sources[id] || {}).checked_at);
      if (noDate.length) err('G12', `확인일 없는 자료: ${noDate.join(', ')}`);
      const today = process.env.TODAY || new Date().toISOString().slice(0, 10);
      const stale = ids.filter(id => { const c = (sources[id] || {}).checked_at; if (!c) return false; const t = new Date(c + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + 30); return t.toISOString().slice(0, 10) < today; });
      if (stale.length) err('G12', `다음 확인일 지난 자료: ${stale.join(', ')}`);
    }

    // G13 건강 단정(범이 검사목록 I-05): 효능·예방·치료·"몸에 좋다·안전하다" 같은 말은 직접 쓴 글에 쓰지 않는다
    const HEALTH = /(몸에\s?좋|건강에\s?좋|효능|면역|예방|치료|해독|피로\s?회복|다이어트에\s?좋|살\s?안\s?찌|속이\s?편|먹어도\s?안전|안전한\s?음식)/;
    for (const b of r.blocks || []) if (b.origin === 'written') for (const t of [b.heading, ...(b.paras || [])]) { const m = HEALTH.exec(t || ''); if (m) err('G13', `건강 단정 표현 "${m[1]}"`); }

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
      value: { unique: v.unique, written: v.written, source: v.source, template: v.template, sourceShare: Number(v.sourceShare.toFixed(3)) }, inbound: inb,
      maxSimilarTo: worst.id, maxSimilarity: Number(worst.sim.toFixed(3)), contentHash: h, verdict,
    });
  }
  return results;
}

// published_at 이 오늘 이후인 승인 페이지는 '예약'이다. 매일 빌드하면 그날 몫(예: 5개)이 자동 공개된다.
export function isPublishable(r, g, today = new Date().toISOString().slice(0, 10)) {
  return r.status === 'approved' && (r.published_at || '9999') <= today && g.autoPass && g.verdict && g.verdict.verdict === 'pass' && !g.verdict.stale;
}
