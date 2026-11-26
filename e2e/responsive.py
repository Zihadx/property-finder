import os
import sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
routes=["/","/properties","/properties/purbachal-sector-5-corner-plot","/match","/compare","/customer/saved","/customer/requests","/areas","/agents","/projects","/contact","/how-it-works","/market-insights","/list-your-property","/login","/signup",
"/dashboard","/dashboard/leads","/dashboard/viewings","/dashboard/properties","/dashboard/properties/new","/dashboard/analytics","/dashboard/agents","/dashboard/notifications","/nonexistent-page"]
bad=[]
with sync_playwright() as p:
    for w,h,mob in ((375,740,True),(768,1024,False),(1440,900,False)):
        b,ctx=new_ctx(p,w,h,mob)
        ctx.request.post(BASE+"/api/auth/login",data=json.dumps({"email":"desk@listeasy.demo","password":"ListEasy#2026"}),headers={"Content-Type":"application/json"})
        for r in routes:
            page=ctx.new_page(); errs=[]; watch(page,errs)
            page.goto(BASE+r,wait_until="networkidle"); page.wait_for_timeout(900)
            ov=page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            if ov>1 or errs:
                # find offender
                off=page.evaluate("""()=>{const W=window.innerWidth;const out=[];document.querySelectorAll('body *').forEach(e=>{const r=e.getBoundingClientRect();if(r.right>W+1&&r.width>0&&getComputedStyle(e).position!=='fixed'){out.push((e.tagName+'.'+(e.className&&e.className.toString().slice(0,50))+' right='+Math.round(r.right)))}});return out.slice(0,4)}""")
                bad.append((w,r,ov,errs[:1],off)); print(f"{w:5d} {r:50s} overflow={ov} errs={len(errs)} {off}")
            page.close()
        b.close()
print("\nPROBLEMS:",len(bad))
