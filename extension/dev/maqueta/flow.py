import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome")
        pg = await b.new_page()
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8765/director/celine-song/"); await pg.wait_for_timeout(1500)
        await pg.click(".upd-follow"); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("""(async()=>{
          window.__extraFilms={'director/celine-song':[['new-song-film','New Song Film',2027],['old-short','Old Short',2004]]};
          const res = await chrome.runtime.sendMessage({type:'checkNow'});
          return {res, news: __mem.news, films:Object.keys(__mem['p:director/celine-song'].films)};
        })()""")
        print(r); print("errores:", errs)
        await b.close()
asyncio.run(main())
