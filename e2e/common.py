import os
import zlib, struct, re, json, sys
from playwright.sync_api import sync_playwright

def png(w=8,h=6,c=(196,188,176)):
    raw=b''.join(b'\x00'+bytes(c)*w for _ in range(h))
    def chunk(t,d): 
        x=struct.pack('>I',len(d))+t+d
        return x+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw))+chunk(b'IEND',b'')
PNG=png()
BASE=os.environ.get("BASE_URL","http://localhost:3100")
results=[]
def check(ok,msg):
    results.append((ok,msg)); print(("PASS  " if ok else "FAIL  ")+msg); sys.stdout.flush()

def new_ctx(p,width=1440,height=900,mobile=False):
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':width,'height':height},is_mobile=mobile,has_touch=mobile,device_scale_factor=1)
    # external images can't load in this sandbox: serve neutral placeholders so layout is realistic
    ctx.route(re.compile(r".*(_next/image|images\.unsplash\.com|pravatar\.cc|picsum\.photos).*"),lambda r:r.fulfill(status=200,content_type='image/png',body=PNG))
    ctx.route(re.compile(r".*(tile\.openstreetmap|openstreetmap\.org|googleapis|gstatic).*"),lambda r:r.abort())
    return b,ctx

def watch(page,errors):
    page.on('pageerror',lambda e:errors.append(f"pageerror: {e}"))
    def on_console(m):
        if m.type=='error':
            t=m.text
            if any(x in t for x in ['ERR_FAILED','Failed to load resource','net::','tile','openstreetmap']): return
            errors.append("console: "+t[:300])
    page.on('console',on_console)
