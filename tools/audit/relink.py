"""Copy an Astro build (base '/') into an artifact-ready folder with relative links."""
import os, re, glob, shutil, sys
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
for name in ['index.html', 'favicon.svg']: shutil.copy(os.path.join(src, name), dst)
shutil.copytree(os.path.join(src, 'ch'), os.path.join(dst, 'ch'), dirs_exist_ok=True)
shutil.copytree(os.path.join(src, '_astro'), os.path.join(dst, 'assets'), dirs_exist_ok=True)
os.chdir(dst)
ren = {}
for f in glob.glob('assets/_*'):
    n = 'assets/' + os.path.basename(f).lstrip('_').replace('_', '-', 1)
    os.rename(f, n); ren[os.path.basename(f)] = os.path.basename(n)
def fix(s):
    s = s.replace('/_astro/', '/assets/')
    for a, b in ren.items(): s = s.replace(a, b)
    return s
for f in glob.glob('assets/*.css') + glob.glob('assets/*.js'):
    t = open(f).read(); t = fix(t).replace('url(/assets/', 'url(./'); open(f, 'w').write(t)
def href(m, depth):
    attr, url = m.group(1), m.group(2)
    if url.startswith(('http', '#', 'mailto:', 'data:')): return m.group(0)
    frag = ''
    if '#' in url: url, frag = url.split('#', 1); frag = '#' + frag
    if url.startswith('/'): url = ('../' * depth or './') + url.lstrip('/')
    if url.endswith('/'): url += 'index.html'
    return f'{attr}="{url}{frag}"'
search = '<meta name="claude:search" content="中文的 AI agent 入门到工程实践教程站。首页是流动的丝绸着色器背景，暖橙、深紫配粗宋体；滚动看 agent 跑一圈循环、翻转数字卡、上下文圆点格、skill 文件树、pass^k 模拟和成本计算器；章节页是丝绸封面加纸质内页，后面是 25 章完整指南和术语表。">'
for f in ['index.html'] + glob.glob('ch/*/index.html'):
    d = f.count('/')
    t = fix(open(f).read())
    t = re.sub(r'(href|src)="([^"]*)"', lambda m: href(m, d), t)
    if f == 'index.html': t = t.replace('</title>', '</title>' + search, 1)
    open(f, 'w').write(t)
print(sorted(ren.items()))
