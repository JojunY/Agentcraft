// Split content/guide.md into chapter files for the site.
import fs from 'node:fs';
import path from 'node:path';

const src = fs.readFileSync('content/guide.md', 'utf8').split('\n');
const outDir = 'src/content/chapters';
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const parts = {
  '第一部分：基础概念': '基础概念',
  '第二部分：用好 agent 工具（以 Claude Code 为例）': '用好 agent 工具',
  '第三部分：构建 agent 系统': '构建 agent 系统',
  '附录': '附录',
};

let inFence = false;
let part = null;
let cur = null;
let order = 0;
const chapters = [];
const preface = [];

function flush() {
  if (cur) chapters.push(cur);
  cur = null;
}

for (const line of src) {
  if (/^```/.test(line)) inFence = !inFence;
  if (!inFence) {
    const h1 = line.match(/^# (.+)$/);
    if (h1 && parts[h1[1].trim()]) {
      flush();
      part = parts[h1[1].trim()];
      continue;
    }
    const h2 = line.match(/^## (.+)$/);
    if (h2 && part) {
      flush();
      const title = h2[1].trim();
      let num = null, name = title, slug;
      let m = title.match(/^(\d+)\. (.+)$/);
      if (m) { num = m[1]; name = m[2]; slug = 'ch' + m[1].padStart(2, '0'); }
      else if ((m = title.match(/^([A-C])\. (.+)$/))) { num = m[1]; name = m[2]; slug = 'appendix-' + m[1].toLowerCase(); }
      else { slug = 'principles'; name = title; }
      cur = { slug, num, title: name, part, order: ++order, body: [] };
      continue;
    }
  }
  if (cur) cur.body.push(line);
  else if (!part) preface.push(line);
}
flush();

// Link "第 N 章" mentions to chapter pages (outside code).
const linkify = (text, selfSlug) => {
  let fence = false;
  return text.split('\n').map(l => {
    if (/^```/.test(l)) { fence = !fence; return l; }
    if (fence) return l;
    return l.replace(/(?<!\[)第 (\d{1,2}) 章(?!\])/g, (all, n) => {
      const s = 'ch' + n.padStart(2, '0');
      if (s === selfSlug || +n > 25) return all;
      return `[${all}](../${s}/)`;
    });
  }).join('\n');
};

for (const c of chapters) {
  const body = linkify(c.body.join('\n').replace(/\n---\s*$/m, '').trim(), c.slug)
    .replace(/\n+---\s*$/,'');
  const fm = [
    '---',
    `title: ${JSON.stringify(c.title)}`,
    `num: ${JSON.stringify(c.num)}`,
    `part: ${JSON.stringify(c.part)}`,
    `order: ${c.order}`,
    '---',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(outDir, `${c.slug}.md`), fm + body + '\n');
}
fs.writeFileSync('src/content/preface.md', preface.join('\n'));
console.log(chapters.map(c => `${c.order} ${c.slug} ${c.part} ${c.title}`).join('\n'));
