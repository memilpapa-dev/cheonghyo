// 검수봇·Opus·운영자에게 넘길 검수 대기열을 만든다.
// 자동 관문을 통과했지만 아직 유효한 판정이 없는 페이지만 review/queue/{id}.json 으로 내보낸다.
import path from 'node:path'; import fs from 'node:fs';
import { loadDir, readJson, write, bodyText } from '../src/lib.mjs';
import { runGates } from '../src/gates/index.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const records = [...loadDir(path.join(ROOT, 'content/records')), ...loadDir(path.join(ROOT, 'content/generated'))].filter(r => r.status !== 'rejected');
const sources = readJson(path.join(ROOT, 'data/registry/sources.json')).sources;
const evidence = readJson(path.join(ROOT, 'data/registry/brand_evidence.json')).evidence;
const gates = runGates(records, { sources, evidence, verdictDir: path.join(ROOT, 'review/verdicts') });
const qdir = path.join(ROOT, 'review/queue');
for (const f of fs.readdirSync(qdir)) if (f.endsWith('.json')) fs.unlinkSync(path.join(qdir, f));
let n = 0;
for (const r of records) {
  const g = gates.get(r.id);
  if (!g.autoPass) continue;
  if (g.verdict && !g.verdict.stale) continue;
  const { _file, ...record } = r;
  write(path.join(qdir, `${r.id}.json`), JSON.stringify({
    schema: 'cheonghyo.review.request/v1', id: r.id, content_hash: g.contentHash,
    url_path: `/${r.section}/${r.slug}/`, record, plain_text: bodyText(r),
    auto_gate: { errors: g.errors, warnings: g.warnings, chars: g.chars, max_similar_to: g.maxSimilarTo, max_similarity: g.maxSimilarity },
    sources: [...new Set(r.blocks.filter(b => b.source).map(b => b.source.split(':')[0]))].map(s => ({ id: s, ...sources[s] })),
    checklist: ['첫 두 문장에 답이 있는가', '표·단계 수치가 원천과 같은가', '다른 페이지와 답이 겹치지 않는가', '청효 주장에 증빙이 있는가', '다음 질문이 실제로 이어지는 질문인가', '초등학생도 읽을 수 있는가'],
  }, null, 2));
  n++;
}
console.log(`검수 대기 ${n}건 → review/queue/`);
