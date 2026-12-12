import asyncio, json, sys, os
from playwright.async_api import async_playwright
ROOT=os.environ.get('AUDIT_ROOT','http://localhost:4330')
BASE=ROOT+'/agentcraft'
PAGES=['/']+[f'/ch/{s}/' for s in sorted(os.listdir(os.environ.get('AUDIT_SITE','dist-audit/agentcraft')+'/ch'))]
PROBE=r'''(()=>{
 const vw=document.documentElement.clientWidth;
 const clipped=e=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);if(/(auto|scroll|hidden|clip)/.test(s.overflowX))return true;if(s.position==='fixed')return true}return false};
 const wide=[];
 for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.width&&r.right>vw+1&&getComputedStyle(e).position!=='fixed'&&!clipped(e)){wide.push(e.tagName+'.'+String(e.className).split(' ')[0]+' r='+Math.round(r.right));if(wide.length>5)break}}
 const scrollers=[...document.querySelectorAll('pre,table,.table-wrap,.prose-wrap')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.tagName+'.'+String(e.className).split(' ')[0]+' '+getComputedStyle(e).overflowX).slice(0,6);
 const links=[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'));
 const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
 const imgs=[...document.querySelectorAll('img')].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src);
 const dupIds=ids.filter((x,i)=>ids.indexOf(x)!==i);
 const noName=[...document.querySelectorAll('button,a[href],input,select')].filter(e=>!(e.innerText||'').trim()&&!e.getAttribute('aria-label')&&!e.getAttribute('title')&&!e.querySelector('img[alt]')&&!(e.labels&&e.labels.length)).map(e=>e.tagName+'#'+e.id+'.'+String(e.className).split(' ')[0]).slice(0,5);
 const small=[...document.querySelectorAll('button,a[href]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&(r.height<24||r.width<24)&&getComputedStyle(e).display!=='inline'}).map(e=>e.tagName+'.'+String(e.className).split(' ')[0]+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)).slice(0,6);
 return {ovf:document.documentElement.scrollWidth-innerWidth,wide,scrollers,links,ids,imgs,dupIds,noName,small,title:document.title,h1:document.querySelectorAll('h1').length,lang:document.documentElement.lang}
})()'''
async def run(prof):
    async with async_playwright() as p:
        if prof.startswith('webkit'):
            bt=p.webkit
        else: bt=p.chromium
        b=await bt.launch()
        if prof=='webkit-iphone': opts=dict(p.devices['iPhone 15'])
        elif prof=='webkit-se': opts=dict(p.devices['iPhone SE'])
        else: opts=dict(viewport={'width':1440,'height':900})
        ctx=await b.new_context(**opts)
        res={}
        for path in PAGES:
            pg=await ctx.new_page(); errs=[]; bad=[]
            pg.on('pageerror', lambda e: errs.append('pageerror: '+str(e)[:200]))
            pg.on('console', lambda m: errs.append('console.'+m.type+': '+m.text[:200]) if m.type in ('error','warning') else None)
            pg.on('response', lambda r: bad.append(f'{r.status} {r.url}') if r.status>=400 and r.url.startswith(ROOT) else None)
            pg.on('requestfailed', lambda r: bad.append(f'FAILED {r.url} {r.failure}') if r.url.startswith(ROOT) else None)
            try:
                await pg.goto(BASE+path, wait_until='load', timeout=30000)
            except Exception as e: errs.append('goto: '+str(e)[:120])
            await pg.wait_for_timeout(700)
            await pg.evaluate('scrollTo(0, document.documentElement.scrollHeight/2)'); await pg.wait_for_timeout(250)
            d=await pg.evaluate(PROBE)
            d['errs']=errs; d['bad']=bad
            res[path]=d
            await pg.close()
        json.dump(res, open(f'audit-out/{prof}.json','w'), ensure_ascii=False)
        await b.close()
        print(prof,'done')
asyncio.run(run(sys.argv[1]))
