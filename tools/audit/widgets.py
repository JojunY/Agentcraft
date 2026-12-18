import os
import asyncio, json, sys
from playwright.async_api import async_playwright
B=os.environ.get('AUDIT_ROOT','http://localhost:4330')+'/agentcraft'
async def run(prof):
    out=[]; ok=lambda name,cond,info='': out.append(('PASS' if cond else 'FAIL', name, info))
    async with async_playwright() as p:
        if prof=='iphone':
            b=await p.webkit.launch(); ctx=await b.new_context(**p.devices['iPhone 15'])
        else:
            b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':1440,'height':900})
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(B+'/', wait_until='load'); await pg.wait_for_timeout(800)
        tap = (lambda sel: pg.tap(sel)) if prof=='iphone' else (lambda sel: pg.click(sel))
        ev=pg.evaluate
        async def shot(sel,name):
            el=await pg.query_selector(sel); await el.scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
            if prof=='iphone': await el.screenshot(path=f'audit-out/w/{name}.png')
        # flips
        await pg.locator('#w-myths').scroll_into_view_if_needed()
        await tap('#w-myths [data-flip] .flip-btn'); await pg.wait_for_timeout(200)
        ok('flip one', await ev("document.querySelector('#w-myths [data-flip]').classList.contains('is-flipped')"))
        await tap('#myths-all'); await pg.wait_for_timeout(900)
        n=await ev("document.querySelectorAll('#w-myths [data-flip].is-flipped').length"); tot=await ev("document.querySelectorAll('#w-myths [data-flip]').length")
        ok('flip all', n==tot, f'{n}/{tot}')
        await shot('#w-myths','myths')
        # paths
        tabs=await ev("[...document.querySelectorAll('.path-tab')].length")
        for i in range(tabs):
            await tap(f'.path-tab >> nth={i}'); await pg.wait_for_timeout(120)
            vis=await ev(f"(()=>{{const t=document.querySelectorAll('.path-tab')[{i}];return !document.getElementById(t.getAttribute('aria-controls')).hidden && t.getAttribute('aria-selected')==='true'}})()")
            ok(f'path tab {i}', vis)
        hov=await ev("getComputedStyle(document.querySelectorAll('.path-tab')[0]).transform")
        ok('no stuck hover after tap', prof!='iphone' or hov in ('none','matrix(1, 0, 0, 1, 0, 0)'), hov)
        await shot('.paths, #cong-na-kaishi','paths')
        # context window
        for a in ['file','test','mcp','chat','test','test','test','test','compact','clear']:
            await tap(f'[data-cw="{a}"]'); await pg.wait_for_timeout(60)
        used=await ev("document.getElementById('cw-used').textContent"); ok('context clear', used in ('15','40'), used)
        await tap('[data-cw="file"]'); await shot('#w-context','context')
        # skills
        for s in await ev("[...document.querySelectorAll('[data-sk]')].map(b=>b.dataset.sk)"):
            await tap(f'[data-sk="{s}"]'); await pg.wait_for_timeout(80)
            openn=await ev("[...document.querySelectorAll('#sk-tree .sk.is-open')].map(e=>e.dataset.skId)")
            ok(f'skill {s}', openn==([] if s=='none' else [s]), str(openn))
        await shot('#w-skill','skill')
        # choose
        lv=await ev("[...document.querySelectorAll('[data-lvl]')].map(b=>b.dataset.lvl)")
        for l in lv:
            await pg.locator(f'[data-lvl="{l}"]').check(force=True)
        t1=await ev("document.querySelector('#ch-out .ch-title').textContent")
        await pg.locator('#ch-auto').check(force=True); t2=await ev("document.querySelector('#ch-out .ch-title').textContent")
        ok('choose 4 then 5', '第 4 级' in t1 and '第 5 级' in t2, t1+' / '+t2)
        await shot('#w-choose','choose')
        # split
        for m in await ev("[...document.querySelectorAll('[data-sp]')].map(b=>b.dataset.sp)"):
            await tap(f'[data-sp="{m}"]'); await pg.wait_for_timeout(100)
        ok('split', await ev("!!document.querySelector('#sp-stage .sp-ctx')"))
        await shot('#w-split','split')
        # pass
        await pg.locator('#ps-p').fill('50'); await pg.locator('#ps-k').fill('8')
        ok('pass math', await ev("document.getElementById('ps-pow').textContent")=='0.4%', await ev("document.getElementById('ps-pow').textContent"))
        await tap('#ps-rerun'); await shot('#w-pass','pass')
        # cost
        for m in await ev("[...document.querySelectorAll('[data-co]')].map(b=>b.dataset.co)"):
            await tap(f'[data-co="{m}"]'); await pg.wait_for_timeout(450)
        await pg.locator('#co-ctx').fill(await ev("document.getElementById('co-ctx').max"))
        await pg.wait_for_timeout(500)
        ok('cost haiku warn', not await ev("document.getElementById('co-warn').hidden"))
        await shot('#w-cost','cost')
        # widths of widgets vs viewport on phone
        wide=await ev("[...document.querySelectorAll('section *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>document.documentElement.clientWidth+1}).slice(0,5).map(e=>e.tagName+'.'+String(e.className).split(' ')[0])")
        ok('nothing wider than screen', not wide, str(wide))
        # chapter: pearl, toc, pager
        await pg.goto(B+'/ch/ch05/', wait_until='load'); await pg.wait_for_timeout(700)
        await tap('#pearl'); await pg.wait_for_timeout(1500)
        night=await ev("document.documentElement.dataset.reading"); ok('night on', night=='night', night)
        await pg.reload(wait_until='load'); await pg.wait_for_timeout(400)
        ok('night persists', await ev("document.documentElement.dataset.reading")=='night', await ev("document.documentElement.dataset.reading"))
        await tap('#pearl'); await pg.wait_for_timeout(1500)
        await ev("scrollTo(0, document.documentElement.scrollHeight*0.5)"); await pg.wait_for_timeout(400)
        ring=await ev("document.getElementById('pearl-ring').style.strokeDasharray"); ok('progress ring ~half', ring and 30<float(ring.replace(',',' ').split()[0].replace('px',''))<70, ring)
        # wide screens (>=1200px) show the side outline instead of the folding list
        side=await ev("(()=>{const o=document.querySelector('.ch-outline');return !!o&&getComputedStyle(o).display!=='none'})()")
        ok('side outline only on wide screens', side==(prof!='iphone'), side)
        if side:
            href=await ev("document.querySelector('.ch-outline li:nth-child(3) a').getAttribute('href')"); await tap('.ch-outline li:nth-child(3) a'); await pg.wait_for_timeout(500)
            cur=await ev("(()=>{const a=document.querySelector('.ch-outline a[aria-current]');return a&&a.getAttribute('href')})()")
            ok('side outline jump marks the section', cur==href, f'{href} -> {cur}')
        det=await pg.query_selector('details')
        if det and not side:
            await ev("document.querySelector('details').scrollIntoView()"); await tap('details > summary'); await pg.wait_for_timeout(200)
            ok('chapter outline opens', await ev("document.querySelector('details').open"))
            href=await ev("document.querySelector('details a').getAttribute('href')"); await tap('details a'); await pg.wait_for_timeout(500)
            ok('outline jump', await ev("location.hash")!='', await ev("location.hash"))
        nxt=await ev("(()=>{const a=document.querySelector('.pager a[rel=next], .pager a:last-child');return a&&a.getAttribute('href')})()")
        if nxt:
            await ev("document.querySelector('.pager').scrollIntoView()"); await tap(f'.pager a[href="{nxt}"]'); await pg.wait_for_timeout(1500)
            ok('pager next', '/ch/ch06/' in pg.url, pg.url)
        ok('no js errors', not errs, str(errs[:3]))
        await b.close()
    for r in out: print(prof, *r)
asyncio.run(run(sys.argv[1]))
