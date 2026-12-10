// Interactive widgets for the homepage. Plain DOM, no framework.

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll(sel)) as T[];
const fmtK = (n: number) => `${Math.round(n)}K`;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- radio-like button groups ---------- */
function radioGroup(buttons: HTMLElement[], onPick: (el: HTMLElement) => void) {
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      buttons.forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      onPick(b);
    }),
  );
}

/* ---------- 1. hero loop simulator ---------- */
type Who = 'you' | 'model' | 'tool' | 'pass' | 'fail' | 'verify';
interface Step { who: Who; node: string; label: string; text: string; k: number; code?: boolean }
const steps: Step[] = [
  { who: 'you', node: 'you', label: '你', text: '修好登录页的 bug，npm test 全部通过才算完成。', k: 0.2 },
  { who: 'model', node: 'model', label: '模型', text: '先看看登录相关的代码。', k: 0.3 },
  { who: 'tool', node: 'tool', label: '工具', text: '读取 src/login.js（212 行）', k: 6, code: true },
  { who: 'model', node: 'model', label: '模型', text: '密码为空时没拦住，改一下校验。', k: 0.4 },
  { who: 'tool', node: 'tool', label: '工具', text: '编辑 src/login.js', k: 1.5, code: true },
  { who: 'fail', node: 'tool', label: '工具', text: '运行 npm test：2 个失败', k: 9, code: true },
  { who: 'model', node: 'model', label: '模型', text: '空字符串和 null 的处理不一致，再改。', k: 0.4 },
  { who: 'tool', node: 'tool', label: '工具', text: '编辑 src/login.js，再运行 npm test：全部通过', k: 7, code: true },
  { who: 'verify', node: 'verify', label: '检查', text: '对照完成标准：测试输出 0 failures，通过。检查在另一个上下文里做，只拿结果和标准。', k: 0 },
  { who: 'model', node: 'you', label: '模型', text: '交回给你：改了什么、为什么这么改、怎么验证的。', k: 0.5 },
];
const PREFIX_K = 14; // system prompt + tool definitions + project notes
const WINDOW_K = 200;

function initSim() {
  const root = $('#sim');
  if (!root) return;
  const log = $('#sim-log');
  const bar = $('#sim-ctx-bar');
  const num = $('#sim-ctx-num');
  const next = $<HTMLButtonElement>('#sim-next');
  const auto = $<HTMLButtonElement>('#sim-auto');
  const reset = $<HTMLButtonElement>('#sim-reset');
  let i = 0;
  let timer: number | undefined;

  const seg = (cls: string, k: number, title: string) => {
    const s = document.createElement('span');
    s.className = `ctx-seg ${cls}`;
    s.style.width = `${(k / WINDOW_K) * 100}%`;
    s.title = title;
    return s;
  };

  function render() {
    log.innerHTML = '';
    bar.innerHTML = '';
    bar.append(seg('seg-prefix', PREFIX_K, `系统指令和工具说明 ${PREFIX_K}K`));
    let used = PREFIX_K;
    steps.slice(0, i).forEach((s, idx) => {
      const li = document.createElement('li');
      li.className = `sim-step who-${s.who === 'verify' ? 'pass' : s.who}`;
      if (idx === i - 1 && !reduceMotion) li.classList.add('is-new');
      const tag = document.createElement('span');
      tag.className = 'sim-tag';
      tag.textContent = s.label;
      const body = document.createElement(s.code ? 'code' : 'span');
      body.className = 'sim-text';
      body.textContent = s.text;
      li.append(tag, body);
      log.append(li);
      if (s.k > 0) {
        const cls = s.who === 'fail' ? 'seg-tool' : `seg-${s.who === 'verify' ? 'model' : s.who}`;
        bar.append(seg(cls, s.k, `${s.label} ${s.k}K`));
        used += s.k;
      }
    });
    num.textContent = `${used.toFixed(1)}K / ${WINDOW_K}K`;
    const cur = steps[i - 1];
    $$('.ring-node', root).forEach((n) => n.classList.toggle('is-on', !!cur && n.dataset.node === cur.node));
    next.disabled = i >= steps.length;
    next.textContent = i === 0 ? '开始' : i >= steps.length ? '完成' : '下一步';
    log.scrollTop = log.scrollHeight;
  }

  function stop() {
    window.clearInterval(timer);
    timer = undefined;
    auto.setAttribute('aria-pressed', 'false');
    auto.textContent = '自动播放';
  }
  next.addEventListener('click', () => { if (i < steps.length) { i++; render(); } });
  reset.addEventListener('click', () => { stop(); i = 0; render(); });
  auto.addEventListener('click', () => {
    if (timer) return stop();
    if (i >= steps.length) i = 0;
    auto.setAttribute('aria-pressed', 'true');
    auto.textContent = '暂停';
    i++; render();
    timer = window.setInterval(() => {
      if (i >= steps.length) return stop();
      i++; render();
    }, 1400);
  });
  render();
}

/* ---------- 2. context window ---------- */
type Block = { kind: string; k: number };
const CW_KINDS: Record<string, { name: string; cls: string }> = {
  prefix: { name: '系统指令、工具说明、项目说明（固定）', cls: 'seg-prefix' },
  mcp: { name: 'MCP 工具定义（固定）', cls: 'seg-mcp' },
  chat: { name: '对话', cls: 'seg-you' },
  file: { name: '读过的文件', cls: 'seg-model' },
  test: { name: '命令输出', cls: 'seg-tool' },
  summary: { name: '压缩后的摘要', cls: 'seg-pass' },
};
function initContext() {
  const bar = $('#cw-bar');
  if (!bar) return;
  const used = $('#cw-used');
  const cached = $('#cw-cached');
  const msg = $('#cw-msg');
  const legend = $('#cw-legend');
  const W = 200;
  let blocks: Block[] = [{ kind: 'prefix', k: 15 }];
  const isFixed = (b: Block) => b.kind === 'prefix' || b.kind === 'mcp';

  const total = () => blocks.reduce((a, b) => a + b.k, 0);
  function render() {
    bar.innerHTML = '';
    blocks.forEach((b) => {
      const s = document.createElement('span');
      s.className = `ctx-seg ${CW_KINDS[b.kind].cls}`;
      s.style.width = `${(b.k / W) * 100}%`;
      s.title = `${CW_KINDS[b.kind].name} ${b.k}K`;
      bar.append(s);
    });
    const fixedK = blocks.filter(isFixed).reduce((a, b) => a + b.k, 0);
    const marker = document.createElement('span');
    marker.className = 'cw-marker';
    marker.style.left = `${(fixedK / W) * 100}%`;
    bar.append(marker);
    used.textContent = fmtK(total());
    cached.textContent = fmtK(fixedK);
    bar.classList.toggle('is-full', total() > W * 0.75);
    const kinds = [...new Set(blocks.map((b) => b.kind))];
    legend.innerHTML = kinds.map((k) => `<li><span class="sw ${CW_KINDS[k].cls}"></span>${CW_KINDS[k].name}</li>`).join('');
  }

  const add = (kind: string, k: number) => {
    const room = W - total();
    if (room <= 0) return false;
    const fixedIdx = blocks.filter(isFixed).length;
    const b = { kind, k: Math.min(k, room) };
    if (kind === 'mcp') blocks.splice(fixedIdx, 0, b);
    else blocks.push(b);
    return true;
  };

  const msgs: Record<string, string> = {
    file: '读文件会把全文放进上下文。只需要其中一段时，让它先搜索再读那一段。',
    test: '命令输出常常是最大的一块。只保留失败的部分，或者把完整日志写进文件，上下文里放路径。',
    mcp: '每个 MCP server 的工具说明每一轮都在上下文里，没用上也占地方。会话中途增删工具，还会让缓存前缀失效。',
    chat: '每一轮对话都会留下来，下一轮连同前面的一起重新发送。',
  };
  $$('[data-cw]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const a = btn.dataset.cw!;
      if (a === 'compact') {
        const kept = blocks.filter(isFixed);
        const dropped = total() - kept.reduce((x, b) => x + b.k, 0);
        if (dropped <= 0) { msg.textContent = '没有可压缩的对话。'; return; }
        blocks = [...kept, { kind: 'summary', k: Math.max(3, Math.round(dropped * 0.08)) }];
        msg.textContent = `压缩：把 ${fmtK(dropped)} 的历史换成一段摘要。窗口空出来了，但摘要会丢细节，"不要做 X"这类约束最容易丢。硬约束要写进文件，压缩后重新读进来。`;
      } else if (a === 'clear') {
        blocks = blocks.filter(isFixed);
        msg.textContent = '/clear：只留下固定的部分。换话题时这样做最干净，之前的进展要先写进文件。';
      } else {
        const ok = add(a, a === 'file' ? 20 : a === 'test' ? 30 : a === 'mcp' ? 25 : 5);
        msg.textContent = ok ? msgs[a] : '窗口满了。真实的工具到这一步会自动压缩，或者报错。';
        if (ok && total() > W * 0.75) msg.textContent += ' 现在窗口已经很满，越满越容易忽略前面的细节。';
      }
      render();
    }),
  );
  render();
}

/* ---------- 3. skill progressive disclosure ---------- */
const skills = [
  { id: 'report', name: 'weekly-report', desc: '按团队格式写周报，从 Jira 拉本周完成的任务。用户说"写周报""本周总结"时使用。', body: 3.2, ref: { name: 'references/template.md', k: 1.1 }, script: 'scripts/jira_export.py' },
  { id: 'test', name: 'add-test', desc: '给指定函数补单元测试，跟随项目已有的测试风格，写完跑一遍。', body: 2.4, ref: { name: 'references/conventions.md', k: 0.9 }, script: 'scripts/run_tests.sh' },
  { id: 'deploy', name: 'deploy-check', desc: '上线前检查清单：迁移、开关、回滚方案。用户说"准备上线"时使用。', body: 2.8, ref: { name: 'references/rollback.md', k: 1.4 }, script: null },
  { id: 'pdf', name: 'pdf', desc: '读取、拆分、合并、填写 PDF 文件。', body: 4.5, ref: { name: 'forms.md', k: 2.0 }, script: 'scripts/fill_form.py' },
];
const DESC_K = 0.1;
function initSkill() {
  const list = $('#sk-list');
  if (!list) return;
  const total = $('#sk-total');
  function render(task: string) {
    let sum = 0;
    list.innerHTML = skills
      .map((s) => {
        const on = s.id === task;
        sum += DESC_K + (on ? s.body + s.ref.k : 0);
        return `<div class="sk-item ${on ? 'is-on' : ''}">
          <div class="sk-l1"><span class="sk-level">简介</span><code>${s.name}</code><span class="sk-desc">${s.desc}</span><span class="sk-k">0.1K</span></div>
          ${on ? `<div class="sk-l2"><span class="sk-level">正文</span><code>SKILL.md</code><span class="sk-desc">匹配上了，打开正文</span><span class="sk-k">${s.body}K</span></div>
          <div class="sk-l3"><span class="sk-level">资料</span><code>${s.ref.name}</code><span class="sk-desc">正文说用到时再读</span><span class="sk-k">${s.ref.k}K</span></div>
          ${s.script ? `<div class="sk-l3"><span class="sk-level">脚本</span><code>${s.script}</code><span class="sk-desc">直接运行，只有输出进上下文，代码本身不读</span><span class="sk-k">—</span></div>` : ''}` : ''}
        </div>`;
      })
      .join('');
    const all = skills.reduce((a, s) => a + DESC_K + s.body + s.ref.k, 0);
    total.innerHTML = task === 'none'
      ? `没有匹配的 skill，只有 4 条简介在上下文里，共 <strong>${sum.toFixed(1)}K</strong>。如果把 4 个 skill 全文都塞进去，要 ${all.toFixed(1)}K。`
      : `本轮共 <strong>${sum.toFixed(1)}K</strong>。其余 3 个 skill 只占简介那一行。全部塞进去要 ${all.toFixed(1)}K。（token 数是示意）`;
  }
  radioGroup($$('[data-sk]'), (b) => render(b.dataset.sk!));
  render('none');
}

/* ---------- 4. myths ---------- */
function initMyths() {
  const btns = $$<HTMLButtonElement>('.myth');
  if (!btns.length) return;
  const toggle = (b: HTMLButtonElement, open?: boolean) => {
    const next = open ?? b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(next));
    ($(`#${b.getAttribute('aria-controls')}`) as HTMLElement).hidden = !next;
  };
  btns.forEach((b) => b.addEventListener('click', () => toggle(b)));
  const all = $<HTMLButtonElement>('#myths-all');
  all.addEventListener('click', () => {
    const open = btns.some((b) => b.getAttribute('aria-expanded') !== 'true');
    btns.forEach((b) => toggle(b, open));
    all.textContent = open ? '全部收起' : '全部展开';
  });
}

/* ---------- 5. chat / instructions / skill / agent ---------- */
const levels: Record<number, { title: string; text: string }> = {
  1: { title: '直接在聊天里问', text: '只做一次，或者不需要固定背景的事，聊天就够了。' },
  2: { title: '存成固定指令', text: 'Claude 里用项目（Project）的指令或个人偏好设置；Claude Code 里写 CLAUDE.md。' },
  3: { title: '写成 skill', text: '把步骤、模板和检查脚本放进一个文件夹，用到时才加载。Claude 网页版和 app 也能用，前提是在设置里打开代码执行。' },
  4: { title: '用 agent 工具', text: '让它自己读写文件、跑命令、反复试到通过。比如 Claude Code。' },
  5: { title: '做成自动运行的 agent 或 workflow', text: '定时或由事件触发。会对外产生影响的步骤（发送、部署、付款）前保留人工确认。' },
};
function initChoose() {
  const out = $('#ch-out');
  if (!out) return;
  const boxes = $$<HTMLInputElement>('[data-lvl]');
  const sub = $('#ch-sub');
  const autoBox = $<HTMLInputElement>('#ch-auto');
  function render() {
    const five = boxes.find((b) => b.dataset.lvl === '5')!.checked;
    sub.hidden = !five;
    let lvl = Math.max(1, ...boxes.filter((b) => b.checked).map((b) => Number(b.dataset.lvl)));
    let note = '';
    if (lvl === 5 && !autoBox.checked) {
      lvl = 4;
      note = '结果不能自动检查，就先停在这一级：没人看着的 agent 出了错，没人发现。';
    }
    const L = levels[lvl];
    out.innerHTML = `<p class="ch-lvl">第 ${lvl} 级</p><p class="ch-title">${L.title}</p><p>${L.text}</p>${note ? `<p class="ch-note">${note}</p>` : ''}`;
  }
  [...boxes, autoBox].forEach((b) => b.addEventListener('change', render));
  render();
}

/* ---------- 6. split by role vs context ---------- */
function initSplit() {
  const stage = $('#sp-stage');
  if (!stage) return;
  const note = $('#sp-note');
  function render(mode: string) {
    if (mode === 'role') {
      const roles = ['规划', '编码', '测试', '评审'];
      stage.innerHTML = `<ol class="sp-chain">${roles
        .map((r, i) => {
          const pct = Math.round(100 * 0.8 ** i);
          return `<li><span class="sp-box">${r}</span><span class="sp-keep"><span style="width:${pct}%"></span></span><span class="sp-pct">${pct}%</span></li>`;
        })
        .join('')}</ol>`;
      note.textContent = '示意：假设每次交接保留 80% 的细节，到评审时只剩一半左右。在一个实验中，按角色拆分的 subagent 花在协调上的 token 比干活还多。';
    } else {
      stage.innerHTML = `<div class="sp-ctx">
        <div class="sp-main"><span class="sp-box sp-box-lg">主 agent</span><span class="sp-sub">写代码 + 写测试，同一个上下文，细节不丢</span></div>
        <div class="sp-arrow" aria-hidden="true"></div>
        <div class="sp-ver"><span class="sp-box who-pass">verifier</span><span class="sp-sub">只拿产物和完成标准，不看构建过程，所以上下文小、判断独立</span></div>
      </div>`;
      note.textContent = '拆分的边界放在"需要的上下文不同"的地方，而不是"工种不同"的地方。';
    }
  }
  radioGroup($$('[data-sp]'), (b) => render(b.dataset.sp!));
  render('role');
}

/* ---------- 7. pass@k vs pass^k ---------- */
function initPass() {
  const pIn = $<HTMLInputElement>('#ps-p');
  if (!pIn) return;
  const kIn = $<HTMLInputElement>('#ps-k');
  const chart = $('#ps-chart');
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  function render() {
    const p = Number(pIn.value) / 100;
    const k = Number(kIn.value);
    $('#ps-p-out').textContent = `${pIn.value}%`;
    $('#ps-k-out').textContent = String(k);
    $('#ps-at').textContent = pct(1 - (1 - p) ** k);
    $('#ps-pow').textContent = pct(p ** k);
    const x = (i: number) => 30 + ((i - 1) / 9) * 280;
    const y = (v: number) => 130 - v * 115;
    const line = (f: (i: number) => number) => Array.from({ length: 10 }, (_, j) => `${x(j + 1)},${y(f(j + 1))}`).join(' ');
    chart.innerHTML = `
      <line x1="30" y1="${y(0)}" x2="310" y2="${y(0)}" class="ax" />
      <line x1="30" y1="${y(1)}" x2="310" y2="${y(1)}" class="grid" />
      <line x1="30" y1="${y(0.5)}" x2="310" y2="${y(0.5)}" class="grid" />
      <text x="24" y="${y(1) + 4}" class="lbl" text-anchor="end">100%</text>
      <text x="24" y="${y(0.5) + 4}" class="lbl" text-anchor="end">50%</text>
      <text x="24" y="${y(0) + 4}" class="lbl" text-anchor="end">0</text>
      <text x="${x(1)}" y="146" class="lbl" text-anchor="middle">k=1</text>
      <text x="${x(10)}" y="146" class="lbl" text-anchor="middle">10</text>
      <line x1="${x(k)}" y1="${y(0)}" x2="${x(k)}" y2="${y(1)}" class="cur" />
      <polyline points="${line((i) => 1 - (1 - p) ** i)}" class="l-pass" />
      <polyline points="${line((i) => p ** i)}" class="l-fail" />
      <circle cx="${x(k)}" cy="${y(1 - (1 - p) ** k)}" r="4" class="d-pass" />
      <circle cx="${x(k)}" cy="${y(p ** k)}" r="4" class="d-fail" />`;
  }
  [pIn, kIn].forEach((el) => el.addEventListener('input', render));
  render();
}

/* ---------- 8. cost calculator ---------- */
const prices: Record<string, { name: string; in: number; out: number; read: number; inHi?: number; outHi?: number }> = {
  fable: { name: 'Fable 5.2', in: 8, out: 40, read: 0.025 },
  opus: { name: 'Opus 5.5', in: 4, out: 20, read: 0.05 },
  sonnet: { name: 'Sonnet 5.5', in: 2, out: 10, read: 0.05 },
  haiku: { name: 'Haiku 5.5', in: 0.1, out: 0.5, read: 0.1, inHi: 0.5, outHi: 2.5 },
};
function initCost() {
  const sel = $<HTMLSelectElement>('#co-model');
  if (!sel) return;
  const turns = $<HTMLInputElement>('#co-turns');
  const ctx = $<HTMLInputElement>('#co-ctx');
  const hit = $<HTMLInputElement>('#co-hit');
  const outT = $<HTMLInputElement>('#co-out');
  const money = (v: number) => (v < 0.01 ? '<$0.01' : v < 10 ? `$${v.toFixed(2)}` : `$${v.toFixed(0)}`);
  function render() {
    const P = prices[sel.value];
    const T = Number(turns.value);
    const C = Number(ctx.value) * 1000;
    const H = Number(hit.value) / 100;
    const O = Number(outT.value);
    $('#co-turns-out').textContent = String(T);
    $('#co-ctx-out').textContent = `${ctx.value}K`;
    $('#co-hit-out').textContent = `${hit.value}%`;
    $('#co-out-out').textContent = String(O);
    const hi = !!P.inHi && C > 100_000;
    const pin = hi ? P.inHi! : P.in;
    const pout = hi ? P.outHi! : P.out;
    const M = 1e6;
    const input = T * C;
    const read = (H * input * pin * P.read) / M;
    const write = ((1 - H) * input * pin * 1.25) / M;
    const output = (T * O * pout) / M;
    const sum = read + write + output;
    const noCache = (input * pin) / M + output;
    $('#co-total').textContent = money(sum);
    const parts = [
      ['缓存读取', read, 'seg-pass', `${((H * input) / M).toFixed(2)}M token`],
      ['未命中，写入缓存', write, 'seg-tool', `${(((1 - H) * input) / M).toFixed(2)}M token`],
      ['输出', output, 'seg-model', `${((T * O) / M).toFixed(2)}M token`],
    ] as const;
    $('#co-bars').innerHTML = parts
      .map(([n, v, cls, t]) => `<div class="co-row"><span class="co-name">${n}</span><span class="co-track"><span class="${cls}" style="width:${sum ? (v / sum) * 100 : 0}%"></span></span><span class="co-val">${money(v)}</span><span class="co-tok">${t}</span></div>`)
      .join('');
    $('#co-compare').textContent = `总输入 ${(input / M).toFixed(1)}M token。不用缓存约 ${money(noCache)}。`;
    const warn = $('#co-warn');
    warn.hidden = !hi;
    if (hi) warn.textContent = 'Haiku 5.5 的 prompt 超过 10 万 token 时，整次请求按高价（$0.50 / $2.50）计费。长上下文的 agent 循环很容易越过这条线。';
  }
  [sel, turns, ctx, hit, outT].forEach((el) => el.addEventListener('input', render));
  render();
}

/* ---------- starting-point tabs ---------- */
function initPaths() {
  const tabs = $$<HTMLButtonElement>('.path-tab');
  if (!tabs.length) return;
  const pick = (t: HTMLButtonElement, focus = false) => {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      ($(`#${x.getAttribute('aria-controls')}`) as HTMLElement).hidden = !on;
    });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      pick(tabs[(i + d + tabs.length) % tabs.length], true);
    });
  });
}

initSim();
initPaths();
initContext();
initSkill();
initMyths();
initChoose();
initSplit();
initPass();
initCost();
