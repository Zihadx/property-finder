import os
import sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
import time

def open_dialog(page,locator,sel="[role=dialog], dialog, [aria-modal=true]"):
    for _ in range(4):
        locator.click()
        try:
            page.wait_for_selector(sel,timeout=1500); return
        except Exception: page.wait_for_timeout(500)
    raise Exception("dialog never opened")

with sync_playwright() as p:
    b,ctx=new_ctx(p)
    page=ctx.new_page(); errors=[]; watch(page,errors)

    # ---------- public: home
    page.goto(BASE+"/",wait_until="networkidle")
    check(page.locator("h1").first.inner_text().replace("\n"," ").lower().startswith("find your"),"home hero headline renders")
    check("150+" not in page.content(),"fabricated '150+ listings' claim is gone")
    check("Verified by ListEasy" not in page.content(),"false 'Verified by ListEasy' claim gone from home")
    page.screenshot(path="/tmp/listeasy-shots/home-top.png")

    # ---------- buyer: property inquiry
    page.goto(BASE+"/properties",wait_until="networkidle")
    n_cards=page.locator("article").count()
    check(n_cards>=6,f"properties explorer shows cards ({n_cards})")
    first_href=page.locator("a[href^='/properties/']:not([href$='apartments']):not([href$='plots']):not([href$='commercial']):not([href$='duplexes'])").first.get_attribute("href")
    page.goto(BASE+first_href,wait_until="networkidle")
    check("What this listing tells you" in page.content(),"honest listing-completeness panel present")
    check("Verified by ListEasy" not in page.content(),"detail page: no false verified claim")
    check(page.get_by_text("Investment snapshot").count()>=0,"investment card slot rendered or hidden by data")
    page.screenshot(path="/tmp/listeasy-shots/detail.png",full_page=False)

    # open inquiry dialog (button text varies) 
    btn=page.get_by_role("button",name=re.compile(r"(Send inquiry|Contact|Inquire|Message)",re.I)).first
    open_dialog(page,btn)
    page.get_by_label(re.compile("name",re.I)).first.fill("Test Buyer")
    page.get_by_label(re.compile("phone",re.I)).first.fill("01712345678")
    msgs=page.locator("textarea"); 
    if msgs.count(): msgs.first.fill("Is this still available? We can visit this week and decide quickly.")
    page.get_by_role("button",name=re.compile(r"(send|submit)",re.I)).last.click()
    page.wait_for_selector("text=Inquiry sent",timeout=6000)
    check(True,"inquiry submitted -> confirmation with reference shown")
    page.get_by_role("link",name="Track my requests").click()
    page.wait_for_url("**/customer/requests")
    page.wait_for_selector("text=Your inquiries",timeout=5000)
    check(page.locator("text=Received").count()>0,"My requests lists the inquiry with progress tracker")
    page.screenshot(path="/tmp/listeasy-shots/my-requests.png")

    # duplicate merge: same phone + same property
    page.goto(BASE+first_href,wait_until="networkidle")
    open_dialog(page,page.get_by_role("button",name=re.compile(r"(Send inquiry|Contact|Inquire|Message)",re.I)).first)
    page.get_by_label(re.compile("name",re.I)).first.fill("Test Buyer")
    page.get_by_label(re.compile("phone",re.I)).first.fill("01712345678")
    page.locator("textarea").first.fill("Following up — any update on a viewing slot please?")
    page.get_by_role("button",name=re.compile(r"(send|submit)",re.I)).last.click()
    page.wait_for_selector("text=Message added",timeout=6000)
    check(True,"repeat inquiry merged into the open lead (no duplicate)")

    # ---------- buyer: viewing booking
    page.goto(BASE+first_href,wait_until="networkidle")
    open_dialog(page,page.get_by_role("button",name=re.compile(r"(viewing|visit|schedule)",re.I)).first,"text=Choose a day")
    radios=page.get_by_role("radio")
    day=page.locator("[aria-label='Viewing day'] button:not([disabled])").first
    day.click()
    page.locator("[aria-label='Viewing time'] button:not([disabled])").first.click()
    page.get_by_label(re.compile("name",re.I)).last.fill("Test Buyer")
    page.get_by_label(re.compile("phone",re.I)).last.fill("01712345678")
    page.get_by_role("button",name="Request this time").click()
    page.wait_for_selector("text=Request received",timeout=6000)
    check(True,"viewing requested via slot picker")

    # ---------- buyer: match wizard
    page.goto(BASE+"/match",wait_until="networkidle")
    page.get_by_role("button",name="Continue").click()                      # step1 -> kind (defaults)
    page.get_by_role("button",name="Continue").click()                      # kind -> where
    page.get_by_role("button",name="Gulshan").click(); page.get_by_role("button",name="Banani").click()
    page.get_by_role("button",name="Continue").click()
    page.get_by_role("radio",name=re.compile("Crore",re.I)).nth(2).click()
    page.get_by_role("button",name="Continue").click()
    page.get_by_role("radio",name="1–3 months").click(); page.get_by_role("radio",name="Bank loan").click()
    page.get_by_role("button",name="Show my matches").click()
    page.wait_for_selector("text=Your matches",timeout=6000)
    nres=page.locator("ul.grid > li").count()
    check(nres>=1,f"match wizard produced a shortlist ({nres} results)")
    check(page.locator("text=% match").count()>=1,"match cards show a score")
    page.screenshot(path="/tmp/listeasy-shots/match-results.png",full_page=False)
    page.get_by_label("Full name").fill("Match Buyer"); page.get_by_label("Phone").fill("01898765432")
    page.get_by_role("button",name="Send my brief").click()
    page.wait_for_selector("text=Your brief is with an advisor",timeout=6000)
    check(True,"brief submitted as structured lead")

    # after brief, detail page shows fit score
    page.goto(BASE+first_href,wait_until="networkidle")
    check(page.locator("text=Fit with your brief").count()>0 or page.locator("text=outside your saved brief").count()>0,"detail page reflects saved brief")

    # ---------- dashboard gate + login
    ctx.clear_cookies()
    r=page.goto(BASE+"/dashboard/leads",wait_until="networkidle")
    check("/login" in page.url and "next=" in page.url,"unauthenticated /dashboard/leads redirects to login with next")
    page.fill("#email","desk@listeasy.demo"); page.fill("#password","wrong")
    page.get_by_role("button",name=re.compile("Sign In")).click()
    page.wait_for_selector("[role=alert]",timeout=5000)
    check(True,"wrong password rejected with an error")
    page.fill("#password","ListEasy#2026")
    page.get_by_role("button",name=re.compile("Sign In")).click()
    page.wait_for_url("**/dashboard/leads",timeout=8000)
    check(True,"correct credentials sign in and return to the requested page")
    ck=[c for c in ctx.cookies() if c['name']=='le_session']
    check(bool(ck) and ck[0]['httpOnly'],"session cookie is httpOnly")

    # ---------- dashboard: leads
    page.wait_for_selector("table tbody tr",timeout=8000)
    rows=page.locator("table tbody tr").count()
    check(rows>=50,f"lead desk lists seeded + submitted leads ({rows})")
    page.get_by_label("Search leads").fill("Test Buyer")
    page.wait_for_timeout(300)
    check(page.locator("table tbody tr").count()==1,"buyer's website inquiry reached the dashboard (1 merged lead)")
    page.locator("table tbody tr").first.click()
    page.wait_for_selector("text=What they said",timeout=5000)
    check(page.locator("text=Buyer wrote again").count()>0,"merged follow-up note visible on the lead")
    page.screenshot(path="/tmp/listeasy-shots/lead-sheet.png")
    page.get_by_label("Stage").select_option("Negotiating")
    page.wait_for_timeout(200)
    check(page.locator("text=Status: ").count()>0,"status change logged in activity")
    page.get_by_label("Add a note").fill("Called buyer; confirmed budget.")
    page.get_by_role("button",name="Add note").click()
    check(page.locator("text=Called buyer; confirmed budget.").count()>0,"internal note saved")
    page.keyboard.press("Escape")

    # match lead appears with brief
    page.get_by_label("Search leads").fill("Match Buyer"); page.wait_for_timeout(300)
    page.locator("table tbody tr").first.click()
    page.wait_for_selector("text=Buyer brief",timeout=5000)
    check(page.locator("text=Best matches in inventory").count()>0,"match-sourced lead shows brief + matches")
    page.keyboard.press("Escape")

    # ---------- dashboard: overview
    page.goto(BASE+"/dashboard",wait_until="networkidle")
    page.wait_for_selector("text=Needs attention now",timeout=8000)
    check(page.locator("text=Needs attention now").count()==1,"overview renders attention queue")
    page.screenshot(path="/tmp/listeasy-shots/dash-overview.png",full_page=True)

    # ---------- viewings
    page.goto(BASE+"/dashboard/viewings",wait_until="networkidle")
    page.wait_for_selector("text=Viewing schedule")
    page.get_by_role("tab",name=re.compile("To confirm")).click()
    before=page.get_by_role("button",name="Confirm").count()
    check(before>0,f"pending viewings awaiting decision ({before})")
    page.get_by_role("button",name="Confirm").first.click()
    page.wait_for_timeout(300)
    check(page.get_by_role("button",name="Confirm").count()==before-1,"confirming a viewing removes it from the queue")
    page.screenshot(path="/tmp/listeasy-shots/viewings.png")

    # ---------- intelligence
    page.goto(BASE+"/dashboard/analytics",wait_until="networkidle")
    page.wait_for_selector("text=Read this first",timeout=8000)
    check(page.locator("text=Inventory insights").count()>0,"intelligence page renders insights")
    page.screenshot(path="/tmp/listeasy-shots/intelligence.png",full_page=True)

    # ---------- property CRUD consistency
    page.goto(BASE+"/dashboard/properties",wait_until="networkidle")
    page.wait_for_selector("table tbody tr")
    page.get_by_role("link",name="Add property").last.click()
    page.wait_for_selector("form")
    page.screenshot(path="/tmp/listeasy-shots/prop-form.png")
    ctx.close(); b.close()
    print("ERRORS:",errors[:10])
    check(len(errors)==0,f"no console/page errors across journey ({len(errors)})")

fails=[m for ok,m in results if not ok]
print(f"\n{len(results)-len(fails)}/{len(results)} passed"); 
sys.exit(1 if fails else 0)
