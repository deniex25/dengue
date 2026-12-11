import asyncio, time
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=3)
    pg=await ctx.new_page(); cdp=await ctx.new_cdp_session(pg)
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,'downloadThroughput':1.6*1024*1024/8,'uploadThroughput':750*1024/8})
    await cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
    t=time.perf_counter(); await pg.goto('http://127.0.0.1:8080/index.html'); await pg.wait_for_function("!document.getElementById('lgBtn').disabled")
    print('carga inicial (4G lenta, celular modesto):',round(time.perf_counter()-t,2),'s')
    await pg.reload(); t=time.perf_counter(); await pg.wait_for_function("!document.getElementById('lgBtn').disabled"); print('segunda carga (con caché):',round(time.perf_counter()-t,2),'s')
    await pg.fill('#lgUser','admin'); await pg.fill('#lgPass','geresa2026'); await pg.click('#lgBtn'); await pg.wait_for_selector('#appMain:not(.hidden)')
    await pg.fill('#edad','30'); await pg.fill('#peso','70'); await pg.fill('#fis','2026-11-29')
    await pg.click('#to2'); await pg.select_option('#grupoSel','C')
    t=time.perf_counter(); await pg.click('#to3'); await pg.wait_for_function("document.getElementById('plan').innerText.includes('Mantenimiento')"); print('calcular y mostrar plan grupo C:',round((time.perf_counter()-t)*1000),'ms')
    await pg.click('#menuBtn'); t=time.perf_counter(); await pg.click('#drawer button[data-v=normaView]'); await pg.wait_for_selector('#normaBody h2'); print('abrir la norma completa:',round((time.perf_counter()-t)*1000),'ms')
    t=time.perf_counter(); await pg.fill('#nBus','hidratación'); await pg.wait_for_function("document.getElementById('nCnt').textContent.length>0"); print('buscar en la norma:',round((time.perf_counter()-t)*1000),'ms')
    m=await pg.evaluate("performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null"); print('memoria JS usada:',m,'MB')
    await b.close()
asyncio.run(main())
