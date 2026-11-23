"""Run against an explicitly paired iPhone with Safari remote automation enabled."""
import asyncio
import json
import sys
from pathlib import Path
from pymobiledevice3.lockdown import create_using_usbmux
from pymobiledevice3.cli.webinspector import webinspector_service
from pymobiledevice3.services.webinspector import SAFARI
from pymobiledevice3.services.web_protocol.driver import WebDriver
sys.stdout.reconfigure(encoding="utf-8")

async def tap(driver, selector):
    point=await driver.execute_script("const e=document.querySelector(arguments[0]);e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}",selector)
    source="vcraft-test-finger"
    await driver.session.perform_interaction_sequence(
        [{"sourceId":source,"sourceType":"Touch"}],
        [{"states":[{"sourceId":source,"pressedButton":"Left","location":point}]},
         {"states":[{"sourceId":source,"location":point}]}])
    await asyncio.sleep(.4)

async def main():
    origin=sys.argv[1].rstrip("/")
    folder=Path(".tools/iphone-verification")
    folder.mkdir(parents=True,exist_ok=True)
    lockdown=await create_using_usbmux()
    result={"device":"iPhone","model":lockdown.all_values.get("ProductType"),"ios":lockdown.all_values.get("ProductVersion"),"origin":origin,"screens":[]}
    async with webinspector_service(lockdown) as inspector:
        safari=await inspector.open_app(SAFARI,10)
        session=await inspector.automation_session(safari)
        driver=WebDriver(session)
        try:
            await driver.start_session()
            session.page_load_timeout=30000
            for name,route in [("home","/"),("catalog","/san-pham"),("provenance","/truy-xuat/bat-trang-demo-1"),("map","/ban-do"),("login","/dang-nhap")]:
                print("Opening",name,flush=True)
                await asyncio.wait_for(driver.get(origin+route),timeout=40)
                await asyncio.sleep(2)
                metrics=await driver.execute_script("return {title:document.title,heading:document.querySelector('h1')?.innerText,width:innerWidth,scrollWidth:document.documentElement.scrollWidth,body:document.body.innerText.slice(0,120),inputFonts:[...document.querySelectorAll('input')].map(e=>getComputedStyle(e).fontSize)}")
                if not metrics.get("heading"): raise RuntimeError("No app heading on "+route)
                if metrics["scrollWidth"]>metrics["width"]: raise RuntimeError("Horizontal overflow on "+route)
                if name=="home":
                    await tap(driver,".menu-toggle")
                    metrics["menuOpened"]=await driver.execute_script("return document.querySelector('.menu-toggle').getAttribute('aria-expanded')==='true'")
                    if not metrics["menuOpened"]: raise RuntimeError("Native touch did not open navigation")
                    await tap(driver,".menu-toggle")
                if name=="login":
                    await tap(driver,'input[type="email"]')
                    metrics["focusedEmail"]=await driver.execute_script("return document.activeElement.type==='email'")
                    if not metrics["focusedEmail"]: raise RuntimeError("Native touch did not focus the email input")
                await driver.save_screenshot(str(folder/(name+".png")))
                result["screens"].append({"name":name,**metrics})
                print(name,metrics,flush=True)
            result["physicalDevice"]=True
            (folder/"results.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
        finally:
            await session.stop_session()

asyncio.run(main())
