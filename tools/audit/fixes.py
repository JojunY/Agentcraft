import os
import asyncio, json
from playwright.async_api import async_playwright
B=os.environ.get('AUDIT_ROOT','http://localhost:4330')+'/agentcraft'
R=[]
def ok(n,c,i=''): R.append(('PASS' if c else 'FAIL',n,str(i)[:140]))
async def main():
    async with async_playwright() as p:
        b=await p.webkit.launch(); ctx=await b.new_context(**p.devices['iPhone 15']); pg=await ctx.new_page()
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        ev=pg.evaluate
        # checklist
        await pg.goto(B+'/ch/ch24/', wait_until='load'); await pg.wait_for_timeout(500)
        n=await ev("document.querySelectorAll('.task-list-item input:not([disabled])').length"); ok('checkboxes enabled', n==32, n)
        await ev("document.querySelectorAll('.task-list-item label')[1].scrollIntoView({block:'center'})")
        await pg.tap('.task-list-item label >> nth=1'); await pg.tap('.task-list-item label >> nth=4'); await pg.wait_for_timeout(200)
        ok('tap ticks', await ev("[...document.querySelectorAll('.task-list-item input')].filter(b=>b.checked).length")==2)
        await pg.reload(wait_until='load'); await pg.wait_for_timeout(300)
        ok('ticks kept', await ev("[...document.querySelectorAll('.task-list-item input')].map((b,i)=>b.checked?i:-1).filter(i=>i>=0).join()")=='1,4')
        ok('reset label', '2 / 32' in await ev("document.querySelector('.check-reset').textContent"), await ev("document.querySelector('.check-reset').textContent"))
        ok('no bullets', await ev("getComputedStyle(document.querySelector('.task-list-item')).listStyleType")=='none')
        await ev("document.querySelector('.check-reset').scrollIntoView({block:'center'})"); await pg.tap('.check-reset'); await pg.wait_for_timeout(200)
        ok('reset clears', await ev("[...document.querySelectorAll('.task-list-item input')].filter(b=>b.checked).length")==0 and await ev("document.querySelector('.check-reset').hidden"))
        await pg.screenshot(path='audit-out/f-check.png')
        # appendix b + pearl tip
        await pg.goto(B+'/ch/appendix-b/', wait_until='load'); await pg.wait_for_timeout(400)
        ok('appendix-b fits', await ev('document.documentElement.scrollWidth-innerWidth')==0)
        await ev("document.querySelector('article a').scrollIntoView({block:'center'})"); await pg.tap('#pearl'); await pg.wait_for_timeout(1800)
        ok('pearl label hidden after tap', await ev("getComputedStyle(document.getElementById('pearl-tip')).opacity")=='0', await ev("getComputedStyle(document.getElementById('pearl-tip')).opacity"))
        await pg.screenshot(path='audit-out/f-appb.png')
        await pg.tap('#pearl'); await pg.wait_for_timeout(1800)
        # context loss on chapter page: silk header + pearl
        await ev("scrollTo(0,0)"); await pg.wait_for_timeout(300)
        r=await ev("""(async()=>{const out=[];for(const id of ['silk','pearl-orb']){const c=document.getElementById(id);const gl=c.getContext('webgl');const ext=gl&&gl.getExtension('WEBGL_lose_context');if(!ext){out.push(id+':noext');continue}ext.loseContext();await new Promise(r=>setTimeout(r,300));const lostNow=gl.isContextLost();ext.restoreContext();await new Promise(r=>setTimeout(r,500));out.push(id+':'+lostNow+'->'+gl.isContextLost())}return out.join(' ')})()""")
        ok('GL lost then restored', 'true->false' in r and 'noext' not in r, r)
        await pg.wait_for_timeout(500); await pg.screenshot(path='audit-out/f-restored.png')
        # home: hero, labels, stairs, drawer inert
        await pg.goto(B+'/', wait_until='load'); await pg.wait_for_timeout(1800)
        ok('sliders named', await ev("['ps-p','ps-k','co-turns','co-ctx','co-hit','co-out'].every(id=>document.getElementById(id).labels.length===1)"))
        ok('drawer inert before story', await ev("document.getElementById('sheet').inert"))
        await ev("(()=>{const el=document.querySelectorAll('.story-step')[1];scrollTo(0,el.getBoundingClientRect().top+scrollY-innerHeight*.4)})()"); await pg.wait_for_timeout(1500)
        ok('drawer usable in story', not await ev("document.getElementById('sheet').inert"))
        await pg.tap('#sheet-grab'); await pg.wait_for_timeout(700); ok('drawer opens', await ev("document.getElementById('sheet').classList.contains('open')"))
        await pg.tap('#sheet-grab'); await pg.wait_for_timeout(700)
        await ev("document.getElementById('stairs').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300)
        st=await ev("[...document.querySelectorAll('.stair-t span')].map(s=>s.textContent+':'+s.getClientRects().length)"); ok('stair words whole', all(x.endswith(':1') for x in st), st)
        await (await pg.query_selector('#stairs')).screenshot(path='audit-out/f-stairs.png')
        ok('no js errors (iphone)', not errs, errs[:2])
        await b.close()
        # 320 wide phone
        b=await p.webkit.launch(); ctx=await b.new_context(**p.devices['iPhone SE']); pg=await ctx.new_page()
        await pg.goto(B+'/', wait_until='load'); await pg.wait_for_timeout(1800)
        ok('320 hero fits', await pg.evaluate('document.documentElement.scrollWidth-innerWidth')==0, await pg.evaluate('document.documentElement.scrollWidth-innerWidth'))
        await b.close()
        # desktop: arrow keys, orb loop count
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1440,'height':900}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(B+'/', wait_until='load')
        await pg.focus('[data-sk="none"]'); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(100)
        ok('arrow keys pick next option', await pg.evaluate("document.querySelector('[data-sk=\"report\"]').getAttribute('aria-checked')")=='true' and await pg.evaluate("document.activeElement.dataset.sk")=='report')
        ok('one tab stop per group', await pg.evaluate("[...document.querySelectorAll('[data-sk]')].filter(b=>b.tabIndex===0).length")==1)
        await pg.add_init_script("window.__raf=0;const o=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{window.__raf++;return o(f)}")
        await pg.goto(B+'/ch/ch05/', wait_until='load'); await pg.wait_for_timeout(800)
        await pg.evaluate("scrollTo(0,2000)"); await pg.wait_for_timeout(500)
        c1=await pg.evaluate("(async()=>{const a=window.__raf;await new Promise(r=>setTimeout(r,1000));return window.__raf-a})()")
        await pg.evaluate("""(async()=>{for(let i=0;i<6;i++){Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,30));Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,30));}})()""")
        c2=await pg.evaluate("(async()=>{const a=window.__raf;await new Promise(r=>setTimeout(r,1000));return window.__raf-a})()")
        ok('pearl loop does not multiply', c2 <= c1*1.3+5, f'{c1} -> {c2} frames/s')
        ok('no js errors (desktop)', not errs, errs[:2])
        await b.close()
    for r in R: print(*r)
asyncio.run(main())
