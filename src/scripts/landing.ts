// Homepage interactions. Plain DOM, no framework.
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll(s)) as T[];
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Single-choice buttons (role=radio): click or tap to pick; arrow keys move the choice. */
function radioGroup(btns: HTMLElement[], onPick: (b: HTMLElement) => void) {
  const pick = (b: HTMLElement, focus: boolean) => {
    btns.forEach((x) => {
      x.setAttribute('aria-checked', String(x === b));
      x.tabIndex = x === b ? 0 : -1;
    });
    if (focus) b.focus();
    onPick(b);
  };
  btns.forEach((b, i) => {
    b.addEventListener('click', () => pick(b, false));
    b.addEventListener('keydown', (e) => {
      const d = ['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      pick(btns[(i + d + btns.length) % btns.length], true);
    });
  });
  const cur = btns.find((b) => b.getAttribute('aria-checked') === 'true') ?? btns[0];
  btns.forEach((x) => { x.tabIndex = x === cur ? 0 : -1; });
}

/** Fill a waffle grid: segments of [className, cells]. */
function makeWaffle(el: HTMLElement, cells: number) {
  el.innerHTML = Array.from({ length: cells }, (_, i) => `<i style="--d:${i % 40}"></i>`).join('');
  const kids = Array.from(el.children) as HTMLElement[];
  return (segs: [string, number][]) => {
    let idx = 0;
    const cls: string[] = new Array(cells).fill('');
    for (const [c, n] of segs) for (let j = 0; j < Math.round(n) && idx < cells; j++) cls[idx++] = c;
    kids.forEach((k, i) => { k.className = cls[i]; });
  };
}

/* ---------- scroll story ---------- */
function initStory() {
  const steps = $$('.story-step');
  if (!steps.length) return;
  const log = $('#term-log');
  const phase = $('#term-phase');
  const kOut = $('#term-k');
  const fill = makeWaffle($('#term-waffle'), 200);
  const PREFIX = 14;
  let current = -2;

  function show(n: number) {
    if (n === current) return;
    current = n;
    steps.forEach((s, i) => s.classList.toggle('is-active', i === n));
    const shown = steps.slice(0, n + 1);
    // every step keeps its row from the start, so the window never changes height;
    // steps not reached yet are faint placeholders with their number
    log.innerHTML = steps.map((st, i) => {
      const d = st.dataset;
      if (i <= n) return `<li class="who-${d.who}${i === n ? ' is-now' : ''}"><span class="t">${esc(d.label!)}</span><span>${esc(d.text!)}</span></li>`;
      // the real text, invisible, keeps the row exactly as tall as it will be; its line boxes become the placeholder bars
      return `<li class="todo"><span class="t">${String(i + 1).padStart(2, '0')}</span><span><span class="ghost">${esc(d.text!)}</span></span></li>`;
    }).join('');
    const segs: [string, number][] = [['k-prefix', PREFIX]];
    let total = PREFIX;
    shown.forEach((s) => {
      const k = Number(s.dataset.k);
      if (!k) return;
      const who = s.dataset.who!;
      const cls = who === 'you' ? 'k-you' : who === 'model' ? 'k-model' : who === 'fail' ? 'k-fail' : 'k-tool';
      segs.push([cls, Math.max(1, k)]);
      total += k;
    });
    fill(segs);
    kOut.textContent = `${total.toFixed(1).replace(/\.0$/, '')}K / 200K`;
    const last = steps[n];
    phase.textContent = n < 0 ? '待命' : last.dataset.label!;
    phase.dataset.who = n < 0 ? '' : last.dataset.who!;
    document.dispatchEvent(new CustomEvent('loop:step', { detail: { n, who: n < 0 ? '' : last.dataset.who, label: n < 0 ? '' : last.dataset.label, text: n < 0 ? '' : last.dataset.text, total } }));
  }
  // a step is current once its top has passed 60% of the screen height; the edge
  // light measures against the same line, so words and light never disagree
  let queued = false;
  const pick = () => {
    queued = false;
    const line = window.innerHeight * 0.6;
    let n = -1;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) n = i; });
    show(n);
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(pick); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  show(-1);
  fill([['k-prefix', PREFIX]]);
  pick();
}

/* ---------- edge light + drawer ----------
   The screen edge is lit like the ambient light in a car cabin. Each step has a
   colour for whoever is acting; between two steps the next colour rises from the
   bottom edge in step with the scroll, so the light is never a hard switch. The
   words live in the window: a side panel on desktop, a drawer on phones. */
function initGlowSheet() {
  const glow = $('#edge-glow');
  const sheet = $('#sheet');
  const story = $('#xunhuan');
  const now = $('#term-now');
  const nowRow = $('#term-nowrow');
  const count = $('#now-count');
  if (!glow || !sheet || !story) return;
  const COL: Record<string, string> = { you: '#fbefe3', model: '#c7a8ff', tool: '#ff8a4c', fail: '#ff6159', pass: '#a8e6bd', verify: '#a8e6bd' };
  const steps = $$('.story-step');
  const col = steps.map((s) => COL[s.dataset.who!] || '#fbefe3');
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a: string, b: string, t: number) => {
    const x = rgb(a), y = rgb(b);
    return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
  };
  const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  // Active from the moment step 1 is more than half on screen until step 10 has
  // been scrolled a little way past. Checked on every scroll frame, not with a
  // section-wide observer, so it reacts as soon as the steps themselves move.
  let active = false, step = -1, ticking = false;
  let arriveT = 0;
  const phone = window.matchMedia('(max-width: 959px)');
  const show = () => {
    glow.classList.toggle('on', active && step >= 0);
    const wasAway = sheet.classList.contains('away');
    sheet.classList.toggle('away', !active);
    // off screen on a phone: keep its buttons out of the tab order and away from VoiceOver
    sheet.inert = !active && phone.matches;
    // coming back in uses its own, softer motion than opening and closing
    if (wasAway && active) {
      sheet.classList.add('arrive');
      clearTimeout(arriveT);
      arriveT = window.setTimeout(() => sheet.classList.remove('arrive'), 800);
    }
  };
  const paint = (tops: number[], vh: number) => {
    const line = vh * 0.6;
    let i = -1;
    tops.forEach((t, k) => { if (t < line) i = k; });
    if (i < 0) i = 0;
    const last = i === steps.length - 1;
    const cur = col[i], nxt = last ? cur : col[i + 1];
    // hold the step's own colour for the first quarter, then let the next one rise
    const t = last ? 0 : ease(((line - tops[i]) / (tops[i + 1] - tops[i]) - 0.25) / 0.75);
    glow.style.setProperty('--gc', cur);
    glow.style.setProperty('--gn', nxt);
    glow.style.setProperty('--gp', `${(-20 + 140 * t).toFixed(1)}%`);
    // desktop: the same progress as an angle round the panel, which the light spreads from
    glow.style.setProperty('--ga', `${(-12 + 216 * t).toFixed(1)}deg`);
    const r = sheet.getBoundingClientRect();
    glow.style.setProperty('--ox', `${Math.round(r.left + r.width / 2)}px`);
    glow.style.setProperty('--oy', `${Math.round(r.top + r.height / 2)}px`);
    // the drawer sits at the bottom, where the new colour arrives first
    sheet.style.setProperty('--gd', mix(cur, nxt, ease(t / 0.35)));
  };
  const measure = () => {
    ticking = false;
    const vh = window.innerHeight;
    const tops = steps.map((s) => s.getBoundingClientRect().top);
    const next = tops[0] < vh * 0.5 && tops[tops.length - 1] > vh * 0.22;
    if (next !== active) {
      active = next;
      // leaving the story closes the drawer, so it comes back as the small peek, not covering the page
      if (!active) set(false);
      show();
      if (active) tease();
    }
    if (active) paint(tops, vh);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(measure); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  document.addEventListener('loop:step', (e) => {
    const d = (e as CustomEvent).detail as { n: number; who: string; label: string; text: string; total: number };
    const changed = d.n !== step;
    step = d.n;
    if (changed && (d.who === 'fail' || d.who === 'verify')) {
      glow.classList.remove('flash');
      void glow.offsetWidth;
      glow.classList.add('flash');
    }
    now.textContent = d.n < 0 ? '往下滑，任务就开始' : `${d.label}：${d.text}`;
    count.textContent = `${Math.max(0, d.n + 1)}/${steps.length}`;
    now.dataset.who = d.who;
    show();
  });

  // The first time the drawer slides up on a phone, it lifts once to show that a
  // second layer sits underneath, then settles back. Once per visit.
  let teased = false;
  try { teased = sessionStorage.getItem('ac-teased') === '1'; } catch { /* storage may be blocked */ }
  function tease() {
    if (teased || !window.matchMedia('(max-width: 959px)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    teased = true;
    try { sessionStorage.setItem('ac-teased', '1'); } catch { /* ignore */ }
    setTimeout(() => {
      if (sheet.classList.contains('open') || !active) return;
      sheet.classList.add('teasing');
      setTimeout(() => sheet.classList.remove('teasing'), 900);
    }, 1450);
  }

  // ---- phone: a drawer with two states, peek and open; one tap switches ----
  const mq = window.matchMedia('(max-width: 959px)');
  const grab = $<HTMLButtonElement>('#sheet-grab');
  const bar = $('.term-bar', sheet);
  let open = false;
  const set = (o: boolean) => {
    open = o;
    sheet.classList.remove('dragging');
    sheet.classList.toggle('open', o);
    sheet.style.removeProperty('--sy');
    grab.setAttribute('aria-expanded', String(o));
    grab.setAttribute('aria-label', o ? '收起 agent 窗口' : '展开 agent 窗口，看完整日志');
  };
  mq.addEventListener('change', () => { set(false); show(); });
  set(false);

  // height of the home-indicator area, which the closed drawer stays above
  const sab = document.createElement('div');
  sab.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none';
  sab.setAttribute('aria-hidden', 'true');
  document.body.append(sab);
  let y0 = 0, t0 = 0, dragging = false, moved = false, h = 0, peek = 0;
  const down = (e: PointerEvent) => {
    if (!mq.matches) return;
    dragging = true; moved = false; y0 = e.clientY; t0 = performance.now();
    h = sheet.offsetHeight;
    peek = h - parseFloat(getComputedStyle(sheet).getPropertyValue('--peek') || '96') - sab.offsetHeight;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    const dy = e.clientY - y0;
    if (Math.abs(dy) > 6) moved = true;
    if (!moved) return;
    sheet.classList.add('dragging');
    const base = open ? 0 : peek;
    sheet.style.setProperty('--sy', `${Math.max(0, Math.min(peek, base + dy))}px`);
  };
  const up = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    if (!moved) { set(!open); return; }
    const dy = e.clientY - y0, v = dy / Math.max(1, performance.now() - t0);
    const pos = (open ? 0 : peek) + dy;
    set(v < -0.5 ? true : v > 0.5 ? false : pos < peek / 2);
  };
  [grab, bar, nowRow].forEach((el) => {
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', () => { dragging = false; set(open); });
  });
  // clicks without a pointer tap behind them: keyboard, screen readers, switch and voice control
  grab.addEventListener('click', (e) => { if (e.detail === 0) set(!open); });

  // first paint last: arriving mid-story (reload, Back) uses the drawer and the
  // tease, so everything above has to exist before measuring
  measure();
  show();
}

/* ---------- flip cards ---------- */
function initFlips() {
  const all = $<HTMLButtonElement>('#myths-all');
  const myths = $$('#w-myths [data-flip]');
  // the button always says what a click will do, also after cards were flipped one by one
  const syncAll = () => {
    if (all) all.textContent = myths.every((c) => c.classList.contains('is-flipped')) ? '全部翻回' : '全部翻面';
  };
  $$('[data-flip]').forEach((card) => {
    const btn = $<HTMLButtonElement>('.flip-btn', card);
    const back = $('.back', card);
    const set = (on: boolean) => {
      card.classList.toggle('is-flipped', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? '翻回' : '翻面';
      // the hidden face's link stays out of the tab order and away from screen readers
      back.inert = !on;
      syncAll();
    };
    card.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('a')) return;
      set(!card.classList.contains('is-flipped'));
    });
    (card as any)._set = set;
    set(false);
  });
  if (all) all.addEventListener('click', () => {
    const on = myths.some((c) => !c.classList.contains('is-flipped'));
    myths.forEach((c, i) => setTimeout(() => (c as any)._set(on), reduce ? 0 : i * 70));
  });
}

/* ---------- start-path tabs ---------- */
function initPaths() {
  const tabs = $$<HTMLButtonElement>('.path-tab');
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
      const d = ['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      pick(tabs[(i + d + tabs.length) % tabs.length], true);
    });
  });
}

/* ---------- context window ---------- */
function initContext() {
  const wEl = $('#cw-waffle');
  if (!wEl) return;
  const fill = makeWaffle(wEl, 200);
  const used = $('#cw-used');
  const cached = $('#cw-cached');
  const msg = $('#cw-msg');
  const W = 200;
  type B = { c: string; k: number; fixed?: boolean };
  let blocks: B[] = [{ c: 'k-prefix', k: 15, fixed: true }];
  const total = () => blocks.reduce((a, b) => a + b.k, 0);
  const render = () => {
    fill(blocks.map((b) => [b.c, b.k]));
    used.textContent = String(Math.round(total()));
    cached.textContent = `${blocks.filter((b) => b.fixed).reduce((a, b) => a + b.k, 0)}K`;
    wEl.classList.toggle('is-full', total() > W * 0.75);
  };
  const tips: Record<string, string> = {
    file: '读文件会把全文放进上下文。只需要其中一段时，让它先搜索，再读那一段。',
    test: '命令输出常常是最大的一块。只保留失败的部分，或者把完整日志写进文件，上下文里只放路径。',
    mcp: '每个 MCP server 的工具说明每一轮都在上下文里，没用上也占地方。会话中途增删工具，还会让缓存前缀失效。',
    chat: '每一轮对话都会留下来，下一轮连同前面的一起重新发送。',
  };
  const size: Record<string, [string, number]> = { file: ['k-model', 20], test: ['k-tool', 30], mcp: ['k-mcp', 25], chat: ['k-you', 5] };
  $$('[data-cw]').forEach((btn) => btn.addEventListener('click', () => {
    const a = btn.dataset.cw!;
    if (a === 'compact') {
      const kept = blocks.filter((b) => b.fixed);
      const dropped = total() - kept.reduce((x, b) => x + b.k, 0);
      if (dropped <= 0) { msg.textContent = '没有可压缩的对话。'; return; }
      blocks = [...kept, { c: 'k-sum', k: Math.max(3, Math.round(dropped * 0.08)) }];
      msg.textContent = `压缩：${Math.round(dropped)}K 的历史换成了一段摘要（亮绿色）。窗口空出来了，但摘要会丢细节，“不要做 X”这类约束最容易丢。硬约束要写进文件，压缩后重新读进来。`;
    } else if (a === 'clear') {
      blocks = blocks.filter((b) => b.fixed);
      msg.textContent = '/clear：只留下固定的部分。换话题时这样做最干净，之前的进展要先写进文件。';
    } else {
      const room = W - total();
      if (room <= 0) { msg.textContent = '窗口满了。真实的工具到这一步会自动压缩，或者报错。'; return; }
      const [c, k] = size[a];
      const b: B = { c, k: Math.min(k, room), fixed: a === 'mcp' };
      if (b.fixed) blocks.splice(blocks.filter((x) => x.fixed).length, 0, b); else blocks.push(b);
      msg.textContent = tips[a] + (total() > W * 0.75 ? ' 现在窗口已经很满，越满越容易忽略前面的细节。' : '');
    }
    render();
  }));
  render();
}

/* ---------- skill tree ---------- */
const skills = [
  { id: 'report', name: 'weekly-report', desc: '按团队格式写周报，从 Jira 拉本周完成的任务。用户说“写周报”时使用。', body: 3.2, ref: ['references/template.md', 1.1], script: 'scripts/jira_export.py' },
  { id: 'test', name: 'add-test', desc: '给指定函数补单元测试，跟随项目已有的测试风格，写完跑一遍。', body: 2.4, ref: ['references/conventions.md', 0.9], script: 'scripts/run_tests.sh' },
  { id: 'deploy', name: 'deploy-check', desc: '上线前检查清单：迁移、开关、回滚方案。用户说“准备上线”时使用。', body: 2.8, ref: ['references/rollback.md', 1.4], script: null },
  { id: 'pdf', name: 'pdf', desc: '读取、拆分、合并、填写 PDF 文件。', body: 4.5, ref: ['forms.md', 2.0], script: 'scripts/fill_form.py' },
] as const;
function initSkill() {
  const tree = $('#sk-tree');
  if (!tree) return;
  tree.innerHTML = `<div class="tree-root">skills/</div>` + skills.map((s) => `
    <div class="sk" data-sk-id="${s.id}">
      <div class="sk-row loaded"><span><span class="sk-name">${s.name}/</span><span class="sk-desc">${esc(s.desc)}</span></span><span class="sk-k">0.1K</span></div>
      <div class="sk-body"><div>
        <div class="sk-row sk-file loaded"><span>SKILL.md<span class="sk-tag">读入正文</span><span class="sk-desc">简介和任务匹配上了，才打开正文</span></span><span class="sk-k">${s.body}K</span></div>
        <div class="sk-row sk-file loaded"><span>${s.ref[0]}<span class="sk-tag">用到时读</span><span class="sk-desc">正文里写着“遇到这种情况读这个文件”</span></span><span class="sk-k">${s.ref[1]}K</span></div>
        ${s.script ? `<div class="sk-row sk-file"><span>${s.script}<span class="sk-tag run">直接运行</span><span class="sk-desc">只有输出进上下文，代码本身不读</span></span><span class="sk-k">0</span></div>` : ''}
      </div></div>
    </div>`).join('');
  const all = skills.reduce((a, s) => a + 0.1 + s.body + Number(s.ref[1]), 0);
  const fillEl = $('#sk-fill');
  const total = $('#sk-total');
  const render = (task: string) => {
    let sum = 0;
    $$('.sk', tree).forEach((el) => {
      const s = skills.find((x) => x.id === el.dataset.skId)!;
      const on = s.id === task;
      el.classList.toggle('is-open', on);
      sum += 0.1 + (on ? s.body + Number(s.ref[1]) : 0);
    });
    fillEl.style.width = `${(sum / all) * 100}%`;
    total.innerHTML = task === 'none'
      ? `没有匹配的 skill，上下文里只有 4 行简介：<strong>${sum.toFixed(1)}K</strong>。4 个 skill 全文都塞进去要 ${all.toFixed(1)}K。（token 数是示意）`
      : `这一轮读入 <strong>${sum.toFixed(1)}K</strong>，其余 3 个 skill 仍然只占简介那一行。全部塞进去要 ${all.toFixed(1)}K。（token 数是示意）`;
  };
  radioGroup($$('[data-sk]'), (b) => render(b.dataset.sk!));
  render('none');
}

/* ---------- staircase chooser ---------- */
const levels: Record<number, [string, string]> = {
  1: ['直接在聊天里问', '只做一次，或者不需要固定背景的事，聊天就够了。'],
  2: ['存成固定指令', 'Claude 里用项目（Project）的指令或个人偏好设置；Claude Code 里写 CLAUDE.md。'],
  3: ['写成 skill', '把步骤、模板和检查脚本放进一个文件夹，用到时才加载。Claude 网页版和 app 也能用，前提是在设置里打开代码执行。'],
  4: ['用 agent 工具', '让它自己读写文件、跑命令、反复试到通过，比如 Claude Code。'],
  5: ['做成自动运行的 agent 或 workflow', '定时或由事件触发。会对外产生影响的步骤（发送、部署、付款）前保留人工确认。'],
};
function initChoose() {
  const out = $('#ch-out');
  if (!out) return;
  const boxes = $$<HTMLInputElement>('[data-lvl]');
  const sub = $('#ch-sub');
  const auto = $<HTMLInputElement>('#ch-auto');
  const stairs = $$('.stair');
  const render = () => {
    const five = boxes.find((b) => b.dataset.lvl === '5')!.checked;
    sub.hidden = !five;
    let lvl = Math.max(1, ...boxes.filter((b) => b.checked).map((b) => Number(b.dataset.lvl)));
    let note = '';
    if (lvl === 5 && !auto.checked) { lvl = 4; note = '结果不能自动检查，就先停在第 4 级：没人看着的 agent 出了错，没人发现。'; }
    stairs.forEach((s) => {
      const n = Number(s.dataset.n);
      s.classList.toggle('is-on', n === lvl);
      s.classList.toggle('is-below', n < lvl);
    });
    const [t, d] = levels[lvl];
    out.innerHTML = `<p class="ch-title">第 ${lvl} 级：${t}</p><p>${d}</p>${note ? `<p class="ch-note">${note}</p>` : ''}`;
  };
  [...boxes, auto].forEach((b) => b.addEventListener('change', render));
  render();
}

/* ---------- split ---------- */
function initSplit() {
  const stage = $('#sp-stage');
  if (!stage) return;
  const note = $('#sp-note');
  const render = (m: string) => {
    if (m === 'role') {
      stage.innerHTML = `<ol class="sp-chain">${['规划', '编码', '测试', '评审'].map((r, i) => {
        const pct = Math.round(100 * 0.8 ** i);
        return `<li style="--i:${i}"><span class="sp-box">${r}</span><span class="sp-keep"><span style="width:${pct}%"></span></span><span class="sp-pct">${pct}%</span></li>`;
      }).join('')}</ol>`;
      note.textContent = '示意：假设每次交接保留 80% 的细节，到评审时只剩一半左右。在一个实验中，按角色拆分的 subagent 花在协调上的 token 比干活还多。';
    } else {
      stage.innerHTML = `<div class="sp-ctx">
        <div class="sp-node"><span class="sp-box">主 agent</span><span class="sp-sub">写代码 + 写测试，同一个上下文，细节不丢</span></div>
        <div class="sp-arrow">只交出产物<br/>和完成标准</div>
        <div class="sp-node"><span class="sp-box verifier">verifier</span><span class="sp-sub">不看构建过程，上下文小，判断独立</span></div>
      </div>`;
      note.textContent = '拆分的边界放在“需要的上下文不同”的地方，而不是“工种不同”的地方。';
    }
  };
  radioGroup($$('[data-sp]'), (b) => render(b.dataset.sp!));
  render('role');
}

/* ---------- pass^k ---------- */
function initPass() {
  const pIn = $<HTMLInputElement>('#ps-p');
  if (!pIn) return;
  const kIn = $<HTMLInputElement>('#ps-k');
  const dots = $('#ps-dots');
  const emp = $('#ps-emp');
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  let seed: number[][] = [];
  const reseed = () => { seed = Array.from({ length: 12 }, () => Array.from({ length: 10 }, () => Math.random())); };
  const render = () => {
    const p = Number(pIn.value) / 100;
    const k = Number(kIn.value);
    $('#ps-p-out').textContent = `${pIn.value}%`;
    $('#ps-k-out').textContent = String(k);
    $('#ps-at').textContent = pct(1 - (1 - p) ** k);
    $('#ps-pow').textContent = pct(p ** k);
    let allOk = 0;
    dots.innerHTML = seed.map((row, r) => {
      const res = row.slice(0, k).map((v) => v < p);
      const ok = res.every(Boolean);
      if (ok) allOk++;
      const fails = res.filter((x) => !x).length;
      return `<div class="dot-row ${ok ? 'all' : ''}"><span class="u">用户 ${r + 1}</span>${res.map((x, j) => `<i class="${x ? '' : 'x'}" style="--d:${r + j}"></i>`).join('')}<span class="ok">${ok ? '每次都对' : `错 ${fails} 次`}</span></div>`;
    }).join('');
    emp.textContent = `这次模拟：12 人里 ${allOk} 人每次都拿到了对的结果。`;
  };
  reseed();
  [pIn, kIn].forEach((el) => el.addEventListener('input', render));
  $('#ps-rerun').addEventListener('click', () => { reseed(); render(); });
  render();
}

/* ---------- cost ---------- */
const prices: Record<string, { in: number; out: number; read: number; inHi?: number; outHi?: number }> = {
  fable: { in: 8, out: 40, read: 0.025 },
  opus: { in: 4, out: 20, read: 0.05 },
  sonnet: { in: 2, out: 10, read: 0.05 },
  haiku: { in: 0.1, out: 0.5, read: 0.1, inHi: 0.5, outHi: 2.5 },
};
function initCost() {
  const turns = $<HTMLInputElement>('#co-turns');
  if (!turns) return;
  const ctx = $<HTMLInputElement>('#co-ctx');
  const hit = $<HTMLInputElement>('#co-hit');
  const outT = $<HTMLInputElement>('#co-out');
  const totalEl = $('#co-total');
  let model = 'sonnet';
  let shown = 1.48;
  let raf = 0;
  const money = (v: number) => (v < 0.01 ? '<$0.01' : v < 100 ? `$${v.toFixed(2)}` : `$${Math.round(v).toLocaleString()}`);
  const tween = (to: number) => {
    cancelAnimationFrame(raf);
    if (reduce) { shown = to; totalEl.textContent = money(to); return; }
    const from = shown; const t0 = performance.now();
    const step = (t: number) => {
      const x = Math.min(1, (t - t0) / 380);
      shown = from + (to - from) * (1 - (1 - x) ** 3);
      totalEl.textContent = money(shown);
      if (x < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const render = () => {
    const P = prices[model];
    const T = Number(turns.value), C = Number(ctx.value) * 1000, H = Number(hit.value) / 100, O = Number(outT.value);
    $('#co-turns-out').textContent = String(T);
    $('#co-ctx-out').textContent = `${ctx.value}K`;
    $('#co-hit-out').textContent = `${hit.value}%`;
    $('#co-out-out').textContent = String(O);
    const hi = !!P.inHi && C > 100_000;
    const pin = hi ? P.inHi! : P.in, pout = hi ? P.outHi! : P.out, M = 1e6;
    const input = T * C;
    const read = (H * input * pin * P.read) / M;
    const write = ((1 - H) * input * pin * 1.25) / M;
    const output = (T * O * pout) / M;
    const sum = read + write + output;
    tween(sum);
    $('#co-compare').textContent = `总输入 ${(input / M).toFixed(1)}M token。不用缓存约 ${money((input * pin) / M + output)}。`;
    const parts: [string, number, string, number][] = [
      ['缓存读取', read, 'c-read', H * input],
      ['未命中，写入缓存', write, 'c-write', (1 - H) * input],
      ['输出（含思考）', output, 'c-out', T * O],
    ];
    $('#co-split').innerHTML = `<div class="co-stack">${parts.map(([, v, c]) => `<span class="${c}" style="width:${sum ? (v / sum) * 100 : 0}%"></span>`).join('')}</div>
      <div class="co-legend">${parts.map(([n, v, c, t]) => `<div><span class="sw ${c}"></span><span>${n}</span><b>${money(v)}</b><small>${(t / M).toFixed(2)}M token</small></div>`).join('')}</div>`;
    const warn = $('#co-warn');
    warn.hidden = !hi;
    if (hi) warn.textContent = 'Haiku 5.5 的 prompt 超过 10 万 token 时，整次请求按高价（$0.50 / $2.50）计费。长上下文的 agent 循环很容易越过这条线。';
  };
  radioGroup($$('[data-co]'), (b) => { model = b.dataset.co!; render(); });
  [turns, ctx, hit, outT].forEach((el) => el.addEventListener('input', render));
  render();
}

initGlowSheet(); // listens for loop:step, so it must be ready before initStory sends the first one
initStory();
initFlips();
initPaths();
initContext();
initSkill();
initChoose();
initSplit();
initPass();
initCost();
