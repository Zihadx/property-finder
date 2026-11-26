import os
import sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
routes=["/","/properties","/properties/purbachal-sector-5-corner-plot","/match","/compare","/customer/saved","/customer/requests","/areas","/agents","/projects","/contact","/how-it-works","/market-insights","/list-your-property","/login","/signup",
"/dashboard","/dashboard/leads","/dashboard/viewings","/dashboard/properties","/dashboard/properties/new","/dashboard/analytics","/dashboard/agents","/dashboard/notifications","/nonexistent-page"]
with sync_playwright() as p:
    b,ctx=new_ctx(p)
    ctx.request.post(BASE+"/api/auth/login",data=json.dumps({"email":"desk@listeasy.demo","password":"ListEasy#2026"}),headers={"Content-Type":"application/json"})
    bad=0
    for r in routes:
        page=ctx.new_page(); errs=[]; watch(page,errs)
        page.goto(BASE+r,wait_until="networkidle"); page.wait_for_timeout(1200)
        ov=page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        h=[e for e in errs if "418" in e or "ydrat" in e]
        print(f"{r:55s} errors={len(errs)} hydration={len(h)} overflowX={ov}")
        if errs: print("    ",errs[0][:160])
        page.close()
    b.close()
