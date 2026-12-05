import asyncio, sys, os
os.makedirs("shots", exist_ok=True)
from playwright.async_api import async_playwright
PAGES = [
  ("following", "/?seed=1#updaboxd", None),
  ("diario", "/?seed=1#updaboxd/diario", None),
  ("home", "/?seed=1", None),
  ("person", "/director/kelly-reichardt/?seed=1", None),
  ("person_follow", "/director/celine-song/", "follow"),
  ("diary_cal", "/pablo/films/diary/", "cal"),
  ("diario_noseed", "/#updaboxd/diario", None),

]
only = sys.argv[1:] 
async def main():
    async with async_playwright() as p:
        try: b = await p.chromium.launch(channel="chrome")
        except Exception: b = await p.chromium.launch()
        for name, path, action in PAGES:
            if only and name not in only: continue
            pg = await b.new_page(viewport={"width":1200,"height":900})
            errs=[]
            pg.on("console", lambda m, e=errs: e.append(f"{m.type}: {m.text}") if m.type in ("error","warning") else None)
            pg.on("pageerror", lambda ex, e=errs: e.append(f"pageerror: {ex}"))
            await pg.goto("http://127.0.0.1:8765"+path)
            await pg.wait_for_timeout(7000)
            if action=="follow":
                await pg.click(".upd-follow"); await pg.wait_for_timeout(1500)
            if action=="cal":
                await pg.click('.upd-switch [data-v="cal"]'); await pg.wait_for_timeout(7000)
            await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f"shots/{name}.png", full_page=True)
            print(name, "errors:", errs[:6])
            if name=="person_follow":
                print(await pg.evaluate("JSON.stringify(Object.keys(__mem))"))
                print((await pg.evaluate("JSON.stringify(__mem['p:director/celine-song'])"))[:500])
            await pg.close()
        await b.close()
asyncio.run(main())
