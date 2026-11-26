import os
import sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
AXE=open('node_modules/axe-core/axe.min.js').read()
routes=["/","/properties","/properties/purbachal-sector-5-corner-plot","/match","/compare","/customer/requests","/login","/contact","/dashboard","/dashboard/leads","/dashboard/viewings","/dashboard/properties","/dashboard/analytics","/dashboard/agents","/dashboard/properties/new"]
with sync_playwright() as p:
    b,ctx=new_ctx(p)
    ctx.request.post(BASE+"/api/auth/login",data=json.dumps({"email":"desk@listeasy.demo","password":"ListEasy#2026"}),headers={"Content-Type":"application/json"})
    summary={}
    for r in routes:
        page=ctx.new_page(); page.goto(BASE+r,wait_until="networkidle"); page.wait_for_timeout(1800)
        page.evaluate(AXE)
        res=page.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','best-practice']}}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,sample:v.nodes[0].target.join(' ').slice(0,90)})))")
        serious=[v for v in res if v['impact'] in ('serious','critical')]
        print(f"{r:45s} total={len(res)} serious/critical={len(serious)}")
        for v in res:
            if v['impact'] in ('serious','critical','moderate'): print("   -",v['impact'],v['id'],f"x{v['n']}",v['sample'])
        page.close()
