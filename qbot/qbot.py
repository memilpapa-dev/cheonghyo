#!/usr/bin/env python3
"""qbot — 만능 검수봇 (토큰 0). 어떤 프로젝트든 뿌리에 qbot.json 하나만 두면 같은 봇이 검사한다.

사용(프로젝트 뿌리에서):
  python3 qbot/qbot.py              고칠 때: 바뀐 파일에 해당하는 화면만 (빠름)
  python3 qbot/qbot.py --gate       올리기 전 관문: 표본 화면 + 접근성 + 탐험 3단계
  python3 qbot/qbot.py --nightly    매일 밤: 전체 화면 × 전체 크기 + 탐험 10단계 + 멍키 + 중복
  --only /a/,/b/    지정 화면만      --baseline   지금 결과로 기준선 낮추기(올리기는 안 됨)
  --selftest        봇이 일부러 넣은 오류를 잡는지 확인
  --ui [--shard 1/4]  화면 틀 규칙 4개(U1~U4)만 전체 화면 × 360px 로 빠르게(예시를 눌러 결과를 띄운 뒤 잼). 걸린 '화면 수'를 셈
결과: .qbot/out/숙제.md(사람용), report.json(전체), shots/(걸린 화면 사진 최대 30장), ai_eye.md(AI가 볼 사진 목록)
     매번 덮어씀 — 쓰레기가 쌓이지 않음. 저장소에 남는 건 기준선 파일 하나.
종료 코드: 기준선보다 '고쳐야 함'이 늘면 1.
"""
import fnmatch, glob, hashlib, json, os, random, re, shutil, subprocess, sys, threading, time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
ARGS = sys.argv[1:]
MODE = 'ui' if '--ui' in ARGS else 'nightly' if '--nightly' in ARGS else 'gate' if '--gate' in ARGS else 'changed'
SELF = '--selftest' in ARGS
ROOT = os.path.join(HERE, 'selftest') if SELF else os.getcwd()
CFG = json.load(open(os.path.join(ROOT, 'qbot.json'), encoding='utf8'))
_SH = next((ARGS[i + 1] for i, x in enumerate(ARGS) if x == '--shard'), '')
PQ = CFG.get('pageQuery', {})   # 화면 경로 → 덧붙일 주소(?id=…). 품목처럼 번호가 있어야 열리는 화면(식재료원가)
OUT = os.path.join(ROOT, '.qbot', 'out' + ('_' + _SH.replace('/', 'of') if _SH else ''))   # --shard 로 여러 개를 동시에 돌릴 때 결과 폴더가 겹치지 않게
TIER_KO = {'fix': '고쳐야 함', 'check': '확인 필요', 'note': '참고'}
RULE_KO = {
    'L1': '화면 가로 넘침', 'L2': '글자 잘림', 'L3': '버튼 겹침', 'L4': '화면 밖 버튼', 'L5': '말줄임 숨김',
    'T1': '터치 너무 작음', 'T2': '터치 권장 미만', 'C1': '글자 대비 부족', 'S1': '너무 작은 글자',
    'B1': '프로그램 글자 노출', 'P1': '80대 대비', 'P2': '어려운 말', 'P3': '긴 문장', 'P4': '첫 화면 입력칸',
    'V1': '화면 밀림(CLS)', 'E1': '프로그램 오류', 'N1': '외부 전송', 'W1': '페이지 무게', 'A1': '접근성(국제기준)',
    'X1': '깨진 링크', 'X2': '뒤로 가기 이상', 'X3': '반응 없는 버튼', 'X4': '막다른 화면', 'X5': '닿지 않는 화면',
    'D1': '같은 화면 중복', 'D2': '검색 설명 중복', 'I1': '같은 원문 다른 번역', 'I2': '낡은 번역', 'I3': '빠진 번역',
    'I4': '자리표시 다름', 'K1': '비밀 노출', 'M1': '멍키 중 오류',
    'U1': '표·상자 가로 스크롤', 'U2': '결과 숫자 두 번', 'U3': '자주 묻는 질문 접기 아님', 'U4': '결과 버튼 높이 다름',
}
items = []          # 모든 결과
T = {}              # 단계별 걸린 시간
seen = set()


def add(rule, tier, msg, where='', el='', shot=None):
    fp = hashlib.sha1(f'{rule}|{where}|{el}|{re.sub(r"[0-9.]+", "#", msg)}'.encode()).hexdigest()[:12]
    if fp in seen: return
    seen.add(fp); items.append({'r': rule, 't': tier, 'm': msg, 'w': where, 'e': el, 'fp': fp, 'shot': shot})


def git(*a):
    try: return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, timeout=60).stdout
    except Exception: return ''


# ───────── 대상 화면 ─────────
def all_pages():
    pg = CFG.get('pages', 'auto')
    if pg != 'auto': return list(pg)
    base = os.path.join(ROOT, CFG['serve']); out = []
    for dp, _, fs in os.walk(base):
        if 'index.html' in fs:
            rel = os.path.relpath(dp, base).replace(os.sep, '/')
            out.append('/' if rel == '.' else f'/{rel}/')
    skip = [re.compile(s) for s in CFG.get('skip', [])]
    out += CFG.get('workerPages', [])   # 로컬 Worker 가 그리는 화면(운영 주소 아님)
    return sorted(p for p in out if not any(s.search(p) for s in skip))


def pick_pages():
    pages = all_pages()
    only = next((a.split('=', 1)[1] if '=' in a else ARGS[ARGS.index(a) + 1] for a in ARGS if a.startswith('--only')), '')
    if only: return [p for p in only.split(',') if p]
    if MODE == 'ui':   # 전체 화면. --shard 2/4 면 4등분 중 2번째만(여러 개를 동시에 돌릴 때)
        sh = next((ARGS[i + 1] for i, a in enumerate(ARGS) if a == '--shard'), '')
        if sh: k, n = (int(x) for x in sh.split('/')); pages = pages[k - 1::n]
        return pages
    if MODE == 'nightly' or SELF: return pages
    if MODE == 'gate':
        n = CFG.get('gateSample', 40); step = max(1, len(pages) // n)
        must = [p for p in CFG.get('always', []) + CFG.get('workerPages', []) if p in pages]
        return sorted(set(must + pages[::step]))
    changed = [f for f in (git('diff', '--name-only', 'HEAD') + git('ls-files', '-o', '--exclude-standard')).split('\n') if f]
    hit = set()
    for f in changed:
        for rule in CFG.get('changed', []):
            m = re.search(rule['files'], f)
            if not m: continue
            tgt = rule['pages']
            if tgt == '*all': hit.update(pages[::max(1, len(pages) // CFG.get('gateSample', 40))])
            else:
                t = m.expand(tgt.replace('$', '\\'))
                hit.update(p for p in pages if fnmatch.fnmatch(p.lower(), t.lower()))
    return sorted(hit)


# ───────── 정적 검사(브라우저 없이, 몇 초) ─────────
def static_links(pages):
    if not CFG.get('staticLinks'): return
    base = os.path.join(ROOT, CFG['serve']); known = set(all_pages()); graph = {}
    for p in all_pages():
        f = os.path.join(base, p.strip('/'), 'index.html') if p != '/' else os.path.join(base, 'index.html')
        if not os.path.exists(f): continue   # 로컬 Worker 가 그리는 화면은 파일이 없다(브라우저 검사에서 봄)
        html = open(f, encoding='utf8', errors='ignore').read()
        hrefs = set(re.findall(r'href="(/[^"#?]*)', html)); graph[p] = hrefs
        for h in hrefs:
            if h.endswith('/') and h not in known and not os.path.exists(os.path.join(base, h.strip('/'))):
                add('X1', 'fix', f'없는 화면으로 가는 링크 {h}', p)
    # 닿지 않는 화면: 첫 화면들에서 링크로 갈 수 없는 화면
    start = CFG.get('explore', {}).get('start', ['/']); seenp, q = set(start), list(start)
    while q:
        for h in graph.get(q.pop(), ()):
            if h in known and h not in seenp: seenp.add(h); q.append(h)
    lost = [p for p in known if p not in seenp]
    if lost: add('X5', 'note', f'링크로 닿지 않는 화면 {len(lost)}개 (예: {", ".join(lost[:3])})', '')
    if MODE == 'nightly' or SELF:  # 검색 설명 중복
        desc = {}
        for p in known:
            f = os.path.join(base, p.strip('/'), 'index.html') if p != '/' else os.path.join(base, 'index.html')
            m = re.search(r'<meta name="description" content="([^"]*)"', open(f, encoding='utf8', errors='ignore').read())
            if m and 'noindex' not in open(f, encoding='utf8', errors='ignore').read()[:3000]: desc.setdefault(m.group(1), []).append(p)
        for d, ps in desc.items():
            if len(ps) > 1: add('D2', 'fix', f'검색 설명이 {len(ps)}개 화면에서 같음', ', '.join(sorted(ps)[:3]))


def flat(d, pre=''):
    for k, v in d.items():
        if isinstance(v, dict): yield from flat(v, pre + k + '.')
        else: yield pre + k, v


def i18n_checks():
    ph = re.compile(r'\{[a-zA-Z_][\w.]*\}')
    for spec in CFG.get('i18n', []):
        if spec.get('mode') == 'self':     # 열쇠 자체가 원문(앱 화면 사전)
            files = sorted(glob.glob(os.path.join(ROOT, spec['targets'])))
            ref = set(json.load(open(os.path.join(ROOT, spec['source']), encoding='utf8')))
            for f in files:
                lang = os.path.basename(f).split('.')[0]; t = json.load(open(f, encoding='utf8'))
                miss = [k for k in ref if k not in t]
                if miss: add('I3', 'check', f'{lang}: 빠진 번역 {len(miss)}개 (예: {miss[0][:20]})', os.path.relpath(f, ROOT))
                for k, v in t.items():
                    if isinstance(v, str) and set(ph.findall(k)) != set(ph.findall(v)): add('I4', 'fix', f'{lang}: 자리표시 다름 "{k[:20]}"', os.path.relpath(f, ROOT))
                groups = {}
            continue
        src = json.load(open(os.path.join(ROOT, spec['source']), encoding='utf8'))
        for part in spec.get('sourcePath', '').split('.'):
            if part: src = src[part]
        for f in sorted(glob.glob(os.path.join(ROOT, spec['targets']))):
            lang = os.path.basename(f).split('.')[0]; t = json.load(open(f, encoding='utf8'))
            groups, stale, miss = {}, [], 0
            for k, s in src.items():
                st = s.get(spec.get('sourceField', 'en')) if isinstance(s, dict) else s
                tv = t.get(k)
                if tv is None: miss += 1; continue
                tt = tv.get(spec.get('targetField', 't')) if isinstance(tv, dict) else tv
                if not isinstance(st, str) or not isinstance(tt, str): continue
                if isinstance(tv, dict) and isinstance(s, dict) and tv.get('h') and s.get('h') and tv['h'] != s['h']: stale.append(k)
                if set(ph.findall(st)) != set(ph.findall(tt)): add('I4', 'fix', f'{lang}: 자리표시 다름 {k}', os.path.relpath(f, ROOT))
                groups.setdefault(st.strip(), set()).add(tt.strip())
            if miss: add('I3', 'note', f'{lang}: 아직 번역 안 된 문장 {miss}개', os.path.relpath(f, ROOT))
            if stale: add('I2', 'check', f'{lang}: 원문이 바뀐 낡은 번역 {len(stale)}개 (예: {stale[0]})', os.path.relpath(f, ROOT))
            for st, ts in groups.items():
                if len(ts) > 1 and len(st) <= 60:
                    add('I1', 'check', f'{lang}: 같은 원문 "{st[:30]}" → {len(ts)}가지 번역: ' + ' / '.join(sorted(ts))[:90], os.path.relpath(f, ROOT))


SECRET = re.compile(r'AKIA[0-9A-Z]{16}|-----BEGIN (?:RSA |EC |OPENSSH |)PRIVATE KEY-----|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}|xox[bpas]-[A-Za-z0-9-]{10,}|sk_live_[A-Za-z0-9]{20,}|sk-ant-[A-Za-z0-9-]{20,}|sk-[A-Za-z0-9]{40,}')


def secrets():
    allow = [re.compile(a) for a in CFG.get('secretAllow', [])]
    for f in git('ls-files').split('\n'):
        p = os.path.join(ROOT, f)
        if not f or not os.path.isfile(p) or os.path.getsize(p) > 1_500_000 or re.search(r'\.(png|jpe?g|webp|gif|ico|woff2?|ttf|apk|aab|keystore|jks|zip|pdf)$', f): continue
        try: s = open(p, encoding='utf8', errors='ignore').read()
        except Exception: continue
        for m in SECRET.finditer(s):
            if not any(a.search(m.group(0)) for a in allow): add('K1', 'fix', f'비밀 열쇠 모양 글자 발견 ({m.group(0)[:6]}…)', f)


# ───────── 브라우저 검사 ─────────
WORKER = {'proc': None, 'url': None}
def start_worker():
    # 이 컴퓨터 안에서만 도는 로컬 Worker(고정 시험 자료). 운영 주소는 절대 부르지 않는다. qbot.json workerPages·worker 가 있을 때만
    if not CFG.get('workerPages') or WORKER['url']: return
    import subprocess
    p = subprocess.Popen(['node', CFG.get('worker', {}).get('script', 'scripts/qa/worker_local.mjs'), '--serve'], cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    WORKER['proc'] = p
    t0 = time.time()
    while time.time() - t0 < 240:
        line = p.stdout.readline()
        if line.startswith('WORKER_URL='): WORKER['url'] = line.strip().split('=', 1)[1]; return
        if not line and p.poll() is not None: break
    raise SystemExit('로컬 Worker 를 못 띄웠어요(qbot.json worker.script)')
def stop_worker():
    if WORKER['proc']: WORKER['proc'].terminate()


def serve():
    d = os.path.join(ROOT, CFG['serve'])
    start_worker()
    class Q(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_GET(self):
            wr = CFG.get('worker', {}).get('route')   # 이 정규식에 맞는 주소는 로컬 Worker 가 대신 답한다
            if WORKER['url'] and wr and re.match(wr, self.path.split('?')[0]):
                import urllib.request
                try:
                    with urllib.request.urlopen(WORKER['url'] + self.path, timeout=20) as r: body = r.read(); code = r.status; hd = r.headers
                except Exception:
                    body = b'worker down'; code = 502; hd = {}
                self.send_response(code)
                for k in ('content-type', 'x-robots-tag'):
                    if hasattr(hd, 'get') and hd.get(k): self.send_header(k, hd.get(k))
                self.send_header('content-length', str(len(body))); self.end_headers(); self.wfile.write(body); return
            return super().do_GET()
        def translate_path(self, path):
            al = CFG.get('pathAlias', {})   # 검사 서버에 없는 API 주소를 같은 모양의 표본 파일로 대신 답한다
            q = path.split('?')[0]
            if q in al: path = al[q]
            return super().translate_path(path)
        def handle(self):
            try: super().handle()
            except (BrokenPipeError, ConnectionResetError): pass   # 봇이 끊은 외부 요청 — 잡음
    srv = ThreadingHTTPServer(('127.0.0.1', 0), partial(Q, directory=d))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}'


FONT_JS = """(k)=>{ if(k===1) return; const els=[...document.querySelectorAll('body, body *')];
 const px=els.map(e=>parseFloat(getComputedStyle(e).fontSize)); els.forEach((e,i)=>{ e.style.setProperty('font-size', (px[i]*k)+'px','important'); }); }"""
SNAP_JS = "()=>{window.__pos=new Map();for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.height>0&&r.top<innerHeight&&r.bottom>0&&!e.children.length)window.__pos.set(e,r.top)}}"
MOVED_JS = "()=>{let a=0,n=0;for(const [e,t] of window.__pos){if(!e.isConnected)continue;const d=Math.abs(e.getBoundingClientRect().top-t);n++;if(d>3)a+=Math.min(d/innerHeight,1)}return n?Math.min(a/n*3,1):0}"
CLS_INIT = "window.__cls=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) window.__cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch(e){};(function(){let s=42;Math.random=function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}})()"


def combos():
    v = CFG.get('viewports', [[360, 780]]); fs = CFG.get('fontScales', [1, 2]); sts = CFG.get('states', [{'name': '', 'q': ''}])
    if MODE == 'ui': return [(v[0][0], v[0][1], 1, False)], [{'name': '', 'q': ''}]
    if MODE == 'nightly' or SELF:
        c = [(w, h, 1, False) for w, h in v] + [(v[0][0], v[0][1], s, False) for s in fs if s != 1]
        if CFG.get('dark'): c.append((v[1 % len(v)][0], v[1 % len(v)][1], 1, True))
    else:
        c = [(v[0][0], v[0][1], 1, False), (v[0][0], v[0][1], max(fs), False)]
        if CFG.get('dark') and MODE == 'gate': c.append((v[0][0], v[0][1], 1, True))
    return c, sts


def where_in_code(e):
    m = re.search(r'/([\w.-]+\.js):(\d+):\d+', getattr(e, 'stack', '') or '')
    return f' ({m.group(1)} {m.group(2)}번째 줄)' if m else ''


def run_browser(pages):
    from playwright.sync_api import sync_playwright
    probe = open(os.path.join(HERE, 'probe.js'), encoding='utf8').read()
    axe = open(os.path.join(HERE, 'vendor', 'axe.min.js'), encoding='utf8').read()
    allow = set(CFG.get('allowHosts', [])) | {'127.0.0.1', 'localhost'}
    per = CFG.get('persona', {}); jargon = []
    if per.get('jargon') and os.path.exists(os.path.join(ROOT, per['jargon'])): jargon = json.load(open(os.path.join(ROOT, per['jargon']), encoding='utf8'))
    opt = {'touchFix': CFG.get('touchFix', 44), 'touchCheck': CFG.get('touchCheck', 48), 'minFont': CFG.get('minFont', 12),
           'jargon': jargon, 'maxSentence': per.get('maxSentence', 0), 'firstInput': per.get('firstInput', True), 'senior': True, 'vw': 0}
    uprobe = open(os.path.join(HERE, 'probe_ui.js'), encoding='utf8').read() if CFG.get('ui') else ''
    srv, base = serve(); shots = [0]; T0 = time.time()
    os.makedirs(os.path.join(OUT, 'shots'), exist_ok=True)
    cmb, sts = combos()
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        def ctx(w, h, dark):
            c = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=w < CFG.get('mobileBelow', 10**6), has_touch=w < CFG.get('mobileBelow', 10**6),   # mobileBelow: 이 너비 미만만 폰으로(768·1440 은 폰이 아님). 없으면 모두 폰
                               color_scheme='dark' if dark else 'light', locale=CFG.get('locale', 'ko-KR'))
            c.add_init_script(CLS_INIT)
            c.route('**/*', lambda rt: rt.continue_() if (urlparse(rt.request.url).hostname or '') in ('127.0.0.1', 'localhost') or not rt.request.url.startswith('http') else rt.abort())
            return c
        def watch(pg, where, bucket):
            pg.on('pageerror', lambda e: bucket.append(('E1', 'fix', f'프로그램 오류: {str(e)[:90]}{where_in_code(e)} @ {urlparse(pg.url).path}')))
            pg.on('console', lambda m: m.type == 'error' and not re.search(CFG.get('consoleIgnore', '^$') + '|Failed to load resource', m.text) and bucket.append(('E1', 'fix', f'콘솔 오류: {m.text[:90]} @ {urlparse(pg.url).path}')))
            pg.on('response', lambda r: r.status >= 400 and urlparse(r.url).hostname in ('127.0.0.1', 'localhost') and not re.search(CFG.get('ignorePaths', '^$'), urlparse(r.url).path) and bucket.append(('X1', 'fix', f'파일을 못 불러옴 {r.status} {urlparse(r.url).path[:60]} @ {urlparse(pg.url).path}')))
            pg.on('request', lambda r: (urlparse(r.url).hostname or '') not in allow and r.url.startswith('http') and bucket.append(('N1', 'fix', f'허락 안 된 외부 주소로 요청: {urlparse(r.url).hostname} @ {urlparse(pg.url).path}')))
        def shoot(pg, tag):
            if shots[0] >= 30: return None
            shots[0] += 1; p = os.path.join(OUT, 'shots', f'{shots[0]:02d}_{re.sub(r"[^a-zA-Z0-9]+", "_", tag)[:60]}.png')
            try: pg.screenshot(path=p, full_page=False); return os.path.relpath(p, ROOT)
            except Exception: return None
        # 1) 화면 측정: 화면 × 크기 × 글자 × 밤 × 언어 상태
        first = True
        for w, h, k, dark in cmb:
            c = ctx(w, h, dark); pg = c.new_page()
            for st in sts:
                for path in pages:
                    bucket = []; watch(pg, path, bucket); size = [0]
                    pg.on('response', lambda r: size.__setitem__(0, size[0] + int(r.headers.get('content-length') or 0)))
                    tag = f'{path}{st.get("q", "")} {w}px{" 글자" + str(int(k * 100)) + "%" if k != 1 else ""}{" 밤" if dark else ""}{" " + st["name"] if st.get("name") else ""}'
                    try:
                        resp = pg.goto(base + path + PQ.get(path, '') + st.get('q', ''), wait_until='load', timeout=20000)
                        if resp and resp.status >= 400: add('X1', 'fix', f'화면 열기 실패 {resp.status}', tag); continue
                        if MODE == 'ui': pg.wait_for_timeout(120); moved = 0
                        elif k == 1: pg.evaluate(SNAP_JS); pg.wait_for_timeout(700); moved = pg.evaluate(MOVED_JS)
                        else: pg.wait_for_timeout(150); moved = 0
                        if k != 1: pg.evaluate(FONT_JS, k); pg.wait_for_timeout(80)
                        opt['vw'] = w; found = [] if MODE == 'ui' else pg.evaluate(probe, opt)
                        cls = max(pg.evaluate('window.__cls||0'), moved)
                        if uprobe and k == 1 and not dark and w <= CFG['ui'].get('maxW', 400):   # 화면 틀 규칙 U1~U4: 예시를 눌러 결과를 띄운 뒤 잼
                            try:
                                eb = pg.locator(CFG['ui'].get('example', '#exampleBtn')).first
                                if eb.count() and eb.is_visible(): eb.click(timeout=800); pg.wait_for_timeout(180)
                            except Exception: pass
                            found += pg.evaluate(uprobe, CFG['ui'])
                        if k == 1 and cls > 0.1: found.append({'r': 'V1', 't': 'fix', 'm': f'화면이 다 그려진 뒤 밀림 {cls:.2f} (기준 0.1)', 'e': ''})
                        elif k == 1 and cls > 0.05: found.append({'r': 'V1', 't': 'check', 'm': f'화면 밀림 {cls:.2f} (0.05 넘음)', 'e': ''})
                        if first and size[0] > CFG.get('persona', {}).get('weightKB', 800) * 1024:
                            found.append({'r': 'W1', 't': 'check', 'm': f'페이지 무게 {size[0] // 1024}KB (느린 인터넷 기준 {per.get("weightKB", 800)}KB)', 'e': ''})
                        if first and MODE != 'ui' and (MODE != 'changed' or SELF):   # 접근성 국제기준은 기본 크기에서 한 번
                            pg.evaluate("window.scrollTo({top:0,left:0,behavior:'instant'})"); pg.wait_for_timeout(120)   # 12-06: 예시 누르며 내려간 화면을 맨 위로(고정 머리말에 가린 칸이 오탐으로 잡히는 것 방지)
                            pg.evaluate(axe)
                            res = pg.evaluate("async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},rules:{'color-contrast':{enabled:false}}});return r.violations.map(v=>({id:v.id,imp:v.impact,n:v.nodes.length,help:v.help,t:(v.nodes[0]||{}).target}))}")
                            for v in res:
                                tier = 'fix' if v['imp'] in ('critical', 'serious') else 'check' if v['imp'] == 'moderate' else 'note'
                                found.append({'r': 'A1', 't': tier, 'm': f'{v["id"]}: {v["help"]} ({v["n"]}곳)', 'e': str(v['t'])[:40]})
                    except Exception as e:
                        found = [{'r': 'E1', 't': 'fix', 'm': f'화면 검사 중 멈춤: {str(e)[:80]}', 'e': ''}]
                    for r, t, m in bucket: found.append({'r': r, 't': t, 'm': m, 'e': ''})
                    sh = shoot(pg, tag) if any(f['t'] == 'fix' for f in found) else None
                    for f in found: add(f['r'], f['t'], f['m'], tag, f['e'], sh)
                    pg.close(); pg = c.new_page()
            c.close(); first = False
        T['측정'] = time.time() - T0; T1 = time.time()
        if MODE == 'ui': br.close(); srv.shutdown(); stop_worker(); return
        # 2) 탐험 봇: 사람처럼 눌러 보기
        ex = CFG.get('explore', {}); depth = {'changed': 2, 'gate': 3, 'nightly': ex.get('depth', 10)}[MODE] if not SELF else 3
        budget = [{'changed': 40, 'gate': 120, 'nightly': ex.get('maxActions', 1500)}[MODE] if not SELF else 200]
        starts = (pages[:3] if MODE == 'changed' else ex.get('start', ['/'])) if not SELF else ex.get('start', ['/'])
        w, h = CFG.get('viewports', [[360, 780]])[0]
        for st in sts[: (len(sts) if MODE == 'nightly' else 1)]:
            for sp in starts:
                explore(br, ctx, w, h, base + sp + PQ.get(sp, '') + st.get('q', ''), sp + st.get('q', ''), depth, budget, shoot, watch)
        T['탐험'] = time.time() - T1; T1 = time.time()
        # 3) 멍키: 아무렇게나 마구 누르고 이상한 값 넣기
        steps = {'changed': 30, 'gate': 120, 'nightly': CFG.get('monkey', 400)}[MODE] if not SELF else 60
        for sp in (pages[:2] if MODE == 'changed' else starts):
            monkey(br, ctx, w, h, base + sp + PQ.get(sp, '') + sts[0].get('q', ''), sp, steps, shoot, watch)
        T['멍키'] = time.time() - T1
        br.close()
    srv.shutdown(); stop_worker()


CLICK = 'a[href],button,summary,[role=button],[role=tab],[role=switch],input[type=checkbox],input[type=radio],select'
LIST_JS = """(sel)=>{const v=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.display!=='none'&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'&&!e.closest('[hidden],[aria-hidden="true"],dialog:not([open])')};
 return [...document.querySelectorAll(sel)].filter(v).map((e,i)=>({i,tag:e.tagName,href:e.getAttribute('href')||'',label:((e.innerText||e.value||e.getAttribute('aria-label')||e.title||'').trim().replace(/\\s+/g,' ').slice(0,30)),ext:e.target==='_blank'||/^(mailto|tel|sms|intent|https?:)/.test(e.getAttribute('href')||'')}))}"""
STATE_JS = "()=>location.pathname+location.search+location.hash+'|'+(document.querySelector('dialog[open],[role=dialog]:not([hidden]),.sheet.on,.open')?'D':'')+'|'+((document.body&&document.body.innerText)||'').length"


def explore(br, ctx, w, h, url, name, depth, budget, shoot, watch):
    c = ctx(w, h, False); seen_states = set(); pg = c.new_page(); bucket = []; watch(pg, name, bucket)
    BADTXT = re.compile(r'\bNaN\b|\bInfinity\b|\bundefined\b|\[object Object\]|\{[a-zA-Z_][\w.]*\}')
    cur = [None]   # 지금 화면이 어느 경로 상태인지 — 같으면 다시 열지 않음(빠름)
    def open_path(path):
        if cur[0] == path and pg.url.split('#')[0] == url.split('#')[0]: return
        pg.goto(url, wait_until='domcontentloaded', timeout=20000); pg.wait_for_timeout(120)
        for lab, idx in path:
            lst = pg.evaluate(LIST_JS, CLICK); cand = [x for x in lst if x['label'] == lab] or lst
            pick = min(cand, key=lambda x: abs(x['i'] - idx)) if cand else None
            if not pick: break
            pg.locator(CLICK).filter(visible=True).nth(pick['i']).click(timeout=700, no_wait_after=True); pg.wait_for_timeout(120)
        cur[0] = list(path)
    def walk(path, d):
        if budget[0] <= 0: return
        try: open_path(path)
        except Exception: return
        st0 = pg.evaluate(STATE_JS); seen_states.add(st0)
        lst = [x for x in pg.evaluate(LIST_JS, CLICK) if not x['ext']]
        trail = ' › '.join(l for l, _ in path) or '처음'
        for x in lst:
            if budget[0] <= 0: return
            budget[0] -= 1; where = f'{name} › {trail} › "{x["label"]}"'
            try:
                open_path(path); bucket.clear(); before = pg.evaluate(STATE_JS); u0 = pg.url
                loc = pg.locator(CLICK).filter(visible=True).nth(x['i'])
                if x['tag'] == 'SELECT':
                    opts = loc.locator('option').all_inner_texts()
                    if len(opts) > 1: loc.select_option(index=len(opts) - 1)
                else: loc.click(timeout=700, no_wait_after=True)
                pg.wait_for_timeout(220); cur[0] = None
                after = pg.evaluate(STATE_JS)
                m = BADTXT.findall(pg.evaluate('()=>document.body?document.body.innerText:""'))
                if m: add('B1', 'fix', '누른 뒤 프로그램 글자가 보임: ' + ' '.join(sorted(set(m))[:3]), where, shot=shoot(pg, where))
                for r, t, msg in list(bucket): add(r, t, msg, where)
                if after == before and pg.url == u0:
                    if x['tag'] not in ('SELECT', 'INPUT', 'SUMMARY') and not (x['tag'] == 'A' and urlparse(x['href']).path in ('', urlparse(u0).path)):
                        add('X3', 'check', '눌러도 화면이 바뀌지 않음', where)
                    cur[0] = list(path)    # 그대로이니 다시 열 필요 없음
                elif pg.url.split('#')[0] != u0.split('#')[0]:      # 다른 화면으로 이동 → 뒤로 가기 확인
                    try:
                        pg.go_back(wait_until='domcontentloaded', timeout=8000); pg.wait_for_timeout(150)
                        if pg.url.split('#')[0] != u0.split('#')[0]: add('X2', 'fix', f'뒤로 가기가 원래 화면으로 안 돌아옴 ({urlparse(pg.url).path})', where)
                    except Exception: add('X2', 'fix', '뒤로 가기가 안 됨', where)
                elif after not in seen_states and d < depth:
                    # 새 상태(창·시트·탭) → 닫을 수 있는지(Esc·닫기) 확인 후 더 깊이
                    if 'D' in after.split('|')[1]:
                        pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
                        if pg.evaluate(STATE_JS) == after and not [y for y in pg.evaluate(LIST_JS, CLICK) if re.search(CFG.get('closeWords', '닫기|취소|뒤로|확인|×|✕|close|back|cancel|ok'), y['label'], re.I)]:
                            add('X4', 'check', '열린 창을 닫을 방법이 안 보임(Esc·닫기 버튼 없음)', where, shot=shoot(pg, where))
                    seen_states.add(after); walk(path + [(x['label'], x['i'])], d + 1)
            except Exception as e:
                cur[0] = None
                if 'Timeout' not in str(e): add('E1', 'check', f'누르다 멈춤: {str(e)[:70]}', where)
    walk([], 1); c.close()


def monkey(br, ctx, w, h, url, name, steps, shoot, watch):
    rnd = random.Random(42); c = ctx(w, h, False); pg = c.new_page(); bucket = []; watch(pg, name, bucket)
    vals = ['0', '-1', '999999999999', '0.0001', '1e9', 'abc', '١٢٣', '😀', '', '  ', '1,000', '50%', '12/31']
    try: pg.goto(url, wait_until='load', timeout=20000)
    except Exception: c.close(); return
    BADTXT = re.compile(r'\bNaN\b|\bInfinity\b|\bundefined\b|\[object Object\]')
    for i in range(steps):
        try:
            if not pg.url.startswith(url.split('?')[0].rsplit('/', 1)[0]): pg.goto(url, wait_until='domcontentloaded', timeout=20000)
            ins = pg.locator('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]),textarea').filter(visible=True)
            cl = pg.locator(CLICK).filter(visible=True)
            if ins.count() and rnd.random() < 0.5: ins.nth(rnd.randrange(ins.count())).fill(rnd.choice(vals), timeout=800)
            elif cl.count():
                el = cl.nth(rnd.randrange(cl.count()))
                if (el.get_attribute('target') or '') == '_blank' or re.match(r'^(mailto|tel|sms|https?:)', el.get_attribute('href') or ''): continue
                el.click(timeout=800, no_wait_after=True)
            pg.wait_for_timeout(60)
            body = pg.evaluate('()=>document.body?document.body.innerText:""')
            m = BADTXT.findall(body)
            if m: add('M1', 'fix', '이상한 값을 넣었더니 프로그램 글자가 보임: ' + ' '.join(sorted(set(m))[:3]), f'{name} 멍키 {i}번째', shot=shoot(pg, name + ' monkey'))
        except Exception: pass
    for r, t, msg in bucket:
        if f'@ {name}' in msg or '@ ' not in msg: add('M1' if r == 'E1' else r, t, msg, f'{name} 멍키')
    c.close()


# ───────── 결과·기준선·헛경보 ─────────
def finish():
    mute_p = os.path.join(ROOT, CFG.get('mute', 'docs/qa/qbot_mute.json'))
    mute = json.load(open(mute_p, encoding='utf8')) if os.path.exists(mute_p) else {}
    demoted = {r for r in RULE_KO if sum(1 for v in mute.values() if v.get('r') == r) >= 3}
    live = []
    for it in items:
        if it['fp'] in mute: continue
        if it['r'] in demoted and it['t'] == 'fix': it['t'] = 'check'; it['m'] += ' (헛경보 3번 → 강등)'
        live.append(it)
    grp = {}
    for it in live:
        k = (it['r'], it['t'], re.sub(r' @ .*', '', it['m']), it['e'])
        if k in grp: g = grp[k]; g['n'] += 1; g.setdefault('more', []).append(it['w'])
        else: it['n'] = 1; grp[k] = it
    for g in grp.values():
        if g['n'] > 1: g['w'] = f"{g['w']} 외 {g['n'] - 1}곳"
    live = list(grp.values())
    cnt = {}
    for it in live:
        if it['t'] == 'fix': cnt[it['r']] = cnt.get(it['r'], 0) + 1
    bp = os.path.join(ROOT, CFG.get('baseline', 'docs/qa/qbot_baseline.json'))
    base = json.load(open(bp, encoding='utf8')) if os.path.exists(bp) else None
    key = MODE
    if '--baseline' in ARGS and not SELF:
        b = base or {}; old = b.get(key)
        b[key] = cnt if old is None else {r: min(cnt.get(r, 0), old.get(r, 0)) for r in set(cnt) | set(old) if min(cnt.get(r, 0), old.get(r, 0)) or r in old}
        os.makedirs(os.path.dirname(bp), exist_ok=True); json.dump(b, open(bp, 'w', encoding='utf8'), ensure_ascii=False, indent=1, sort_keys=True)
        base = b
    ref = (base or {}).get(key)
    if ref is None and MODE == 'ui': ref = {}      # 화면 틀 규칙은 기준선 없이 0 이어야 함
    if ref is None and MODE == 'changed': ref = (base or {}).get('gate')
    if ref is None:   # 이 방식의 기준선이 아직 없음 → 이번 결과를 기준으로 보고(막지 않음)
        worse = {}; print(f'  ({MODE} 기준선 없음 — 이번 결과가 첫 기준. 저장하려면 --baseline)')
    else: worse = {r: n - ref.get(r, 0) for r, n in cnt.items() if n > ref.get(r, 0)}
    tiers = {t: sum(1 for i in live if i['t'] == t) for t in TIER_KO}
    # 화면 틀 규칙(U)은 '걸린 화면 수'로도 센다(같은 화면이 여러 칸에서 걸려도 1)
    upages = {r: len({i['w'].split(' ')[0] for i in items if i['r'] == r and i['fp'] not in mute}) for r in ('U1', 'U2', 'U3', 'U4')}
    kinds = {t: len({i['r'] for i in live if i['t'] == t}) for t in TIER_KO}   # 같은 규칙(유형)끼리 묶은 개수
    KD = f'건({kinds["check"]}유형)' if CFG.get('showKinds') else ''   # 식재료원가는 qbot.json showKinds:true
    json.dump({'mode': MODE, 'items': live, 'count': cnt, 'worse': worse, 'tiers': tiers, 'kinds': kinds, 'uPages': upages}, open(os.path.join(OUT, 'report.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    lines = [f'# 검수봇 숙제 — {CFG.get("name", "")} · {MODE} · {time.strftime("%Y-%m-%d %H:%M")}', '',
             f'고쳐야 함 {tiers["fix"]} · 확인 필요 {tiers["check"]}{KD} · 참고 {tiers["note"]}' + (f' · **기준선보다 늘어남: {", ".join(f"{RULE_KO[r]} +{n}" for r, n in worse.items())}**' if worse else ' · 기준선 이내'), '']
    for t in TIER_KO:
        grp = [i for i in live if i['t'] == t]
        if not grp: continue
        lines.append(f'## {TIER_KO[t]} ({len(grp)})')
        byr = {}
        for i in grp: byr.setdefault(i['r'], []).append(i)
        for r, lst in sorted(byr.items(), key=lambda x: -len(x[1])):
            lines.append(f'### {r} {RULE_KO.get(r, r)} — {len(lst)}건')
            for i in lst[: (20 if t == 'fix' else 8)]:
                lines.append(f'- {i["m"]} · {i["w"]}{" · " + i["e"] if i["e"] else ""}{" · 사진 " + i["shot"] if i.get("shot") else ""} `{i["fp"]}`')
            if len(lst) > (20 if t == 'fix' else 8): lines.append(f'- …외 {len(lst) - (20 if t == "fix" else 8)}건 (report.json)')
        lines.append('')
    lines += ['---', '헛경보면: 맨 끝 `번호`를 docs/qa/qbot_mute.json 에 {"번호":{"r":"규칙","why":"이유"}} 로 추가. 같은 규칙 3번이면 자동 강등.']
    open(os.path.join(OUT, '숙제.md'), 'w', encoding='utf8').write('\n'.join(lines))
    eye = [i for i in live if i.get('shot') and i['t'] == 'fix']
    open(os.path.join(OUT, 'ai_eye.md'), 'w', encoding='utf8').write('# AI 눈 — 걸린 화면만 (필요할 때만 읽기)\n페르소나: 10대(빠름)·40대(바쁨)·80대(글자 큼, 어려운 말 모름)·색약·한 손 사용. 각 사진에서 이 사람들이 막히는 곳만 한 줄씩.\n\n' + '\n'.join(sorted({f'- {i["shot"]} — {RULE_KO[i["r"]]}: {i["m"]}' for i in eye})))
    # 사람·AI가 읽는 요약(10줄 안쪽)
    print(f'검수봇[{CFG.get("name", "")} {MODE}] 고쳐야 함 {tiers["fix"]} · 확인 필요 {tiers["check"]}{KD} · 참고 {tiers["note"]}')
    if CFG.get('ui'): print('  화면 틀 규칙 걸린 화면 수: ' + ' · '.join(f'{RULE_KO[r]}({r}) {n}' for r, n in upages.items()))
    if worse: print('  기준선보다 늘어남: ' + ', '.join(f'{RULE_KO[r]} +{n}' for r, n in worse.items()))
    for i in [i for i in live if i['t'] == 'fix' and i['r'] in worse][:6]: print(f'  - [{RULE_KO[i["r"]]}] {i["m"][:70]} · {i["w"][:50]}' + (f' · {i["e"][:40]}' if i['e'] else ''))
    print(f'  자세히: {os.path.relpath(os.path.join(OUT, "숙제.md"), ROOT)}')
    return 1 if worse else 0


def selftest():
    run_browser(pick_pages()); static_links(None); i18n_checks()
    exp = json.load(open(os.path.join(ROOT, 'expect.json'), encoding='utf8'))
    got = {i['r'] for i in items}; miss = [r for r in exp['must'] if r not in got]
    extra = sorted({f"{i['r']}:{i['m'][:40]}" for i in items if i['t'] == 'fix' and i['w'].startswith(tuple(exp.get('cleanPages', [])))})
    print(f'봇 자체 검사: 잡아야 할 {len(exp["must"])}종 중 {len(exp["must"]) - len(miss)}종 잡음' + (f' · 못 잡음 {miss}' if miss else '') + (f' · 헛경보 {extra}' if extra else ''))
    return 1 if miss or extra else 0


def main():
    shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT, exist_ok=True)   # 매번 지우고 새로 — 쓰레기 없음
    if SELF: sys.exit(selftest())
    t0 = time.time(); pages = pick_pages()
    if not os.path.isdir(os.path.join(ROOT, CFG['serve'])) and not SELF:   # public/ 처럼 빌드가 만드는 폴더가 없으면
        print(f'검사할 화면 폴더({CFG["serve"]}/)가 없어요 — 먼저 npm run build'); sys.exit(2)
    if MODE != 'ui': static_links(pages); i18n_checks()
    if MODE != 'changed' and MODE != 'ui' or CFG.get('secretsAlways'): secrets()
    if pages: run_browser(pages)
    else: print('바뀐 화면 없음 → 화면 검사 건너뜀(정적 검사만)')
    code = finish(); print(f'  화면 {len(pages)}개 · {int(time.time() - t0)}초 (' + ' · '.join(f'{k} {int(v)}초' for k, v in T.items()) + ')'); sys.exit(code)


if __name__ == '__main__':
    main()
