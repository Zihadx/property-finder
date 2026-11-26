import os
import sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
JS="""()=>{let total=0,hidden=[];document.querySelectorAll('.will-change-transform').forEach(e=>{const p=e.parentElement;if(!p||getComputedStyle(p).overflow!=='hidden')return;total++;const a=e.getBoundingClientRect(),b=p.getBoundingClientRect();if(a.top>b.bottom-2||a.bottom<b.top+2||parseFloat(getComputedStyle(e).opacity)<0.5)hidden.push((e.textContent||'').slice(0,20))});return {total,hidden}}"""
def scroll_all(page):
    h=page.evaluate("document.body.scrollHeight")
    y=0
    while y<h:
        page.evaluate(f"window.scrollTo(0,{y})"); page.wait_for_timeout(250); y+=500
    page.wait_for_timeout(1800)
with sync_playwright() as p:
    for reduced in (False,True):
        b=p.chromium.launch()
        ctx=b.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce' if reduced else 'no-preference')
        ctx.route(re.compile(r".*(_next/image|images\.unsplash\.com|pravatar\.cc).*"),lambda r:r.fulfill(status=200,content_type='image/png',body=PNG))
        page=ctx.new_page(); errs=[]; watch(page,errs)
        for route in ("/","/match","/properties"):
            page.goto(BASE+route,wait_until="networkidle"); page.wait_for_timeout(1500)
            if not reduced: scroll_all(page)
            r=page.evaluate(JS)
            check(len(r['hidden'])==0,f"[{'reduced' if reduced else 'normal'}] {route}: all {r['total']} masked words visible {r['hidden'][:5]}")
        # marquee: animation stops under reduced motion
        page.goto(BASE+"/",wait_until="networkidle")
        anim=page.evaluate("getComputedStyle(document.querySelector('.marquee-track')).animationName")
        check((anim=='none')==reduced,f"[{'reduced' if reduced else 'normal'}] marquee animation = {anim}")
        # scroll-linked manifesto words end fully lit after scrolling past
        if not reduced:
            el=page.locator("text=The idea").first; el.evaluate("e=>e.scrollIntoView({block:'start'})")
            page.evaluate("window.scrollBy(0,1400)"); page.wait_for_timeout(1200)
            ops=page.evaluate("[...document.querySelectorAll('p:has(> .sr-only) > span[aria-hidden] > span')].slice(0,60).map(e=>parseFloat(getComputedStyle(e).opacity))")
            check(len(ops)>20 and sum(1 for o in ops if o>0.95)>=len(ops)*0.7,f"scroll-linked manifesto lights up ({sum(1 for o in ops if o>0.95)}/{len(ops)} words fully lit after scrolling)")
        check(len(errs)==0,f"[{'reduced' if reduced else 'normal'}] no console errors ({len(errs)})")
        b.close()
fails=[m for ok,m in results if not ok]; print(f"\n{len(results)-len(fails)}/{len(results)} passed"); sys.exit(1 if fails else 0)
