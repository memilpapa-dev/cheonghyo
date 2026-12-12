#!/usr/bin/env node
// 키 글자 0 검사 (총괄 지시 H-지25, 12-12).
// ① 값 대조: beomi-hq 비밀/키.md 에 적힌 키 값이 공개 폴더(site/)와 이 저장소의 추적 파일 어디에도 없어야 한다.
// ② 모양 검사: 공개 폴더에 serviceKey= 값, 공공데이터포털 키 모양(긴 base64·URL 인코딩), 64자리 16진수가 없어야 한다.
// 키 값은 이 파일에도, 출력에도 넣지 않는다(어디서 몇 번 나왔는지만 찍음).
// 사용: node scripts/check-no-keys.mjs [--keys=../beomi-hq/비밀/키.md] [--public=site] [--root=.]
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=').slice(1).join('=') || d;
const root = resolve(arg('root', '.'));
const pub = resolve(root, arg('public', 'site'));
const keysFile = resolve(arg('keys', process.env.BEOMI_KEYS_FILE || join(root, '..', 'beomi-hq', '비밀', '키.md')));

// 키.md 에서 값처럼 보이는 글자(20자 이상, 키에 쓰이는 문자만)를 뽑는다. 줄 번호만 기억한다.
export function keyValues(text) {
  const out = [];
  text.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/[A-Za-z0-9+/=%_\-]{20,}/g)) {
      const v = m[0];
      if (/^[a-z_\-]+$/.test(v) || /^https?/.test(v)) continue; // 이름·주소 조각은 키가 아님
      out.push({ v, line: i + 1 });
      try { const d = decodeURIComponent(v); if (d !== v) out.push({ v: d, line: i + 1 }); } catch {}
      const e = encodeURIComponent(v); if (e !== v) out.push({ v: e, line: i + 1 });
    }
  });
  return out;
}

const SHAPES = [
  ['serviceKey= 값', /serviceKey=(?!\*\*\*)[^&\s"'<>]{8,}/gi],
  ['긴 base64(공공데이터 키 모양)', /(?<![A-Za-z0-9+/])[A-Za-z0-9+/]{60,}={1,2}/g],
  ['URL 인코딩 키 모양', /[A-Za-z0-9]{10,}%2[BbFf][A-Za-z0-9%]{40,}/g],
  ['64자리 16진수', /\b[0-9a-f]{64}\b/g],
];
const TEXT = /\.(html?|js|mjs|css|json|txt|xml|svg|md|webmanifest)$/i;

function walk(dir) {
  const out = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p)); else if (TEXT.test(n)) out.push(p);
  }
  return out;
}

export function scan({ root, pub, keysText }) {
  const found = [];
  const pubFiles = existsSync(pub) ? walk(pub) : [];
  for (const f of pubFiles) {
    const t = readFileSync(f, 'utf8');
    for (const [name, re] of SHAPES) for (const _ of t.matchAll(re)) found.push(`${relative(root, f)}: ${name}`);
  }
  let tracked = [];
  if (keysText != null) {
    const vals = keyValues(keysText);
    try { tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root }).toString().split('\0').filter(Boolean).map((p) => join(root, p)); } catch { tracked = []; }
    const files = [...new Set([...pubFiles, ...tracked])];
    for (const f of files) {
      let t; try { t = readFileSync(f, 'utf8'); } catch { continue; }
      for (const { v, line } of vals) if (t.includes(v)) found.push(`${relative(root, f)}: 키.md ${line}줄의 값`);
    }
    return { found, pubFiles: pubFiles.length, checked: files.length, values: vals.length };
  }
  return { found, pubFiles: pubFiles.length, checked: 0, values: 0 };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const keysText = existsSync(keysFile) ? readFileSync(keysFile, 'utf8') : null;
  const r = scan({ root, pub, keysText });
  console.log(`본 것: 공개 폴더 ${relative(root, pub) || '.'} ${r.pubFiles}개 파일 모양 검사` + (keysText != null ? `, 키 값 ${r.values}개를 파일 ${r.checked}개와 대조` : ''));
  console.log(`안 본 것: ${keysText != null ? 'git 이력(지난 커밋), 운영 화면' : `키 파일 없음(${keysFile}) → 값 대조 안 함, git 이력, 운영 화면`}`);
  if (r.found.length) { console.log(`실패: 키 글자 ${r.found.length}건`); for (const f of r.found) console.log(`  ✗ ${f}`); process.exit(1); }
  console.log('통과: 키 글자 0');
}
