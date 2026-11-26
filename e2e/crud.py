import os
import sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

def G(page,url,**kw):
    n=len(errors_ref)
    page.goto(url,**kw); page.wait_for_timeout(700)
    if len(errors_ref)>n: print("   >> errors after goto",url,[e[:60] for e in errors_ref[n:]])

errors_ref=[]
with sync_playwright() as p:
    b,ctx=new_ctx(p); page=ctx.new_page(); errors=errors_ref; watch(page,errors)
    r=ctx.request.post(BASE+"/api/auth/login",data=json.dumps({"email":"desk@listeasy.demo","password":"ListEasy#2026"}),headers={"Content-Type":"application/json"})
    check(r.status==200,"API login returns 200 and sets cookie")
    r2=ctx.request.post(BASE+"/api/auth/login",data=json.dumps({"email":"x@y.z","password":"nope"}),headers={"Content-Type":"application/json"})
    check(r2.status==401,"API rejects bad credentials with 401")
    r3=ctx.request.post(BASE+"/api/auth/login",data="not json",headers={"Content-Type":"application/json"})
    check(r3.status==400,"API rejects malformed body with 400")

    G(page,BASE+"/dashboard/properties/new",wait_until="networkidle")
    page.wait_for_selector("form")
    page.wait_for_timeout(800)
    # validation: submit empty
    page.get_by_role("button",name=re.compile("(Create|Save|Add)",re.I)).last.click()
    page.wait_for_timeout(400)
    check(page.locator("[role=alert], .text-danger").count()>0,"empty property form shows validation errors")
    page.get_by_label("Title").fill("Test Residence Lakeshore")
    page.get_by_label("Property type").select_option("Apartment")
    page.get_by_label("Purpose").select_option("Sale")
    page.get_by_label("Status").select_option("Available")
    page.get_by_label("Price (BDT)").fill("12500000")
    page.locator("select").nth(3).select_option(index=1); page.locator("select").nth(4).select_option(index=1)
    page.get_by_label("Full address").fill("House 12, Road 5, Test Lakeshore Avenue")
    page.get_by_label("Bedrooms").fill("3"); page.get_by_label("Bathrooms").fill("2"); page.get_by_label("Area (sqft)").fill("1650")
    page.get_by_label("Amenities (comma-separated)").fill("Lift, Generator, Parking")
    page.get_by_label("Description").fill("A bright corner apartment created in the dashboard to verify end to end consistency across the platform.")
    page.get_by_label("Image links (one per line, first is the cover)").fill("https://example.com/x.jpg")
    page.get_by_role("button",name=re.compile("(Create|Save|Add)",re.I)).last.click()
    page.wait_for_timeout(500)
    check(page.locator("text=images.unsplash.com").count()>0,"non-allowlisted image host is rejected with guidance")
    page.get_by_label("Image links (one per line, first is the cover)").fill("")
    page.get_by_role("button",name=re.compile("(Create|Save|Add)",re.I)).last.click()
    page.wait_for_url("**/dashboard/properties",timeout=8000)
    page.wait_for_selector("text=Test Residence Lakeshore",timeout=5000)
    check(True,"created property appears in dashboard inventory")

    # public site sees it
    G(page,BASE+"/properties?q=Lakeshore",wait_until="networkidle")
    page.wait_for_timeout(600)
    check(page.locator("text=Test Residence Lakeshore").count()>0,"new listing is searchable on the public explorer")
    page.locator("a:has-text('Test Residence Lakeshore')").first.click()
    page.wait_for_selector("h1:has-text('Test Residence Lakeshore')",timeout=8000)
    check(True,"new listing detail page resolves from the store (non-seed slug)")

    # edit price + status
    G(page,BASE+"/dashboard/properties",wait_until="networkidle")
    page.get_by_label("Search properties").fill("Lakeshore")
    page.get_by_role("link",name=re.compile("Edit Test Residence")).click()
    page.wait_for_selector("text=Edit property"); page.wait_for_timeout(500)
    page.get_by_label("Price (BDT)").fill("11000000")
    page.get_by_label("Status").select_option("Under Offer")
    page.get_by_role("button",name=re.compile("(Save|Update)",re.I)).last.click()
    page.wait_for_url("**/dashboard/properties",timeout=8000)
    G(page,BASE+"/properties?q=Lakeshore",wait_until="networkidle"); page.wait_for_timeout(500)
    txt=page.locator("article:has-text('Test Residence Lakeshore')").first.inner_text(); print(repr(txt[:120]))
    check("under offer" in txt.lower(),"status edit reflected on public card")
    page.locator("a:has-text('Test Residence Lakeshore')").first.click()
    page.wait_for_selector("h1:has-text('Test Residence Lakeshore')")
    page.wait_for_timeout(500)
    body=page.inner_text("body")
    check("1.1 Crore" in body or "1.10 Crore" in body or "110 Lakh" in body or "৳1.1" in body,"price edit reflected on detail page")
    check("currently under offer" in body.lower(),"non-available status shows banner on detail")

    # edit a SEED property and see it on its public page
    G(page,BASE+"/dashboard/properties",wait_until="networkidle")
    page.get_by_label("Search properties").fill("Premium Corner Plot, Sector 5")
    page.wait_for_timeout(300)
    sel=page.locator("select[id^='st-']").first
    sel.select_option("Sold")
    page.wait_for_timeout(300)
    G(page,BASE+"/properties/purbachal-sector-5-corner-plot",wait_until="networkidle"); page.wait_for_timeout(500)
    check("currently sold" in page.inner_text("body").lower(),"seed listing status change (Sold) reflected on its public page")

    # archive
    G(page,BASE+"/dashboard/properties",wait_until="networkidle")
    page.get_by_label("Search properties").fill("Lakeshore")
    page.get_by_role("button",name=re.compile("Archive Test Residence")).click()
    page.wait_for_timeout(300)
    G(page,BASE+"/properties?q=Lakeshore",wait_until="networkidle"); page.wait_for_timeout(500)
    check(page.locator("text=Test Residence Lakeshore").count()==0,"archived listing disappears from public search")
    # reset demo data
    G(page,BASE+"/dashboard",wait_until="networkidle"); page.wait_for_selector("text=Reset demo data")
    page.get_by_role("button",name="Reset demo data").click(); page.wait_for_timeout(500)
    G(page,BASE+"/properties?q=Lakeshore",wait_until="networkidle"); page.wait_for_timeout(500)
    check(page.locator("text=Test Residence Lakeshore").count()==0,"reset restores seed inventory")
    G(page,BASE+"/properties/purbachal-sector-5-corner-plot",wait_until="networkidle"); page.wait_for_timeout(500)
    check("currently sold" not in page.inner_text("body").lower(),"reset restored seed status")

    # sign out
    G(page,BASE+"/dashboard",wait_until="networkidle")
    page.get_by_role("button",name="Sign out").click()
    page.wait_for_url("**/login",timeout=8000)
    G(page,BASE+"/dashboard/leads")
    check("/login" in page.url,"after sign-out the dashboard is gated again")
    ctx.close(); b.close()
    print("ERRORS:",errors[:8]); check(len(errors)==0,f"no console/page errors ({len(errors)})")
fails=[m for ok,m in results if not ok]
print(f"\n{len(results)-len(fails)}/{len(results)} passed"); sys.exit(1 if fails else 0)
