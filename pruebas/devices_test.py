"""Prueba funcional de CódigoDENGUE en varios dispositivos y orientaciones (motor Chromium = Chrome y Edge)."""
import asyncio, json, sys
from playwright.async_api import async_playwright

URL = 'http://localhost:8765/index.html'
OUT = 'capturas'

def dev(p, name, w, h, mobile, touch, dpr=2, ua=None):
    d = {'viewport': {'width': w, 'height': h}, 'is_mobile': mobile, 'has_touch': touch, 'device_scale_factor': dpr}
    if ua:
        d['user_agent'] = ua
    return name, d

async def overflow(pg):
    return await pg.evaluate("""() => {
      const W = document.documentElement.clientWidth;
      const sw = document.documentElement.scrollWidth;
      const bad = [];
      document.querySelectorAll('body *').forEach(e => {
        const st = getComputedStyle(e);
        if (st.display === 'none' || st.visibility === 'hidden' || e.closest('.hidden') || e.closest('#drawer') || e.closest('.tw,.ntw,#lb,#toc')) return;
        const r = e.getBoundingClientRect();
        if (r.width > 0 && r.right > W + 2) bad.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + (e.className || '')).slice(0, 60) + ' →' + Math.round(r.right));
      });
      return {pageWider: sw > W + 2, sw, W, bad: bad.slice(0, 6)};
    }""")

async def run_device(browser, name, ctxopts, results):
    ctx = await browser.new_context(**ctxopts)
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
    r = {'device': name, 'checks': {}, 'overflow': {}, 'errors': errs}
    async def tap(sel):
        await pg.click(sel)
    try:
        await pg.goto(URL)
        await pg.wait_for_function("!document.getElementById('lgBtn').disabled")
        r['overflow']['login'] = await overflow(pg)
        await pg.screenshot(path=f'{OUT}/{name}_1login.png')
        await pg.fill('#lgUser', 'admin'); await pg.fill('#lgPass', 'geresa2026'); await tap('#lgBtn')
        await pg.wait_for_selector('#appMain:not(.hidden)')
        # Manejo: adulto con signos de alarma → plan B2
        await pg.fill('#edad', '30'); await pg.fill('#peso', '70'); await pg.fill('#fis', '2026-11-29')
        await tap('#to2'); await pg.select_option('#grupoSel', 'B2'); await tap('#to3')
        await pg.wait_for_timeout(200)
        plan = await pg.inner_text('#plan')
        r['checks']['plan_B2'] = 'Carga (reto)' in plan and '700' in plan
        await pg.fill('#fuDiu', '140'); await pg.fill('#fuH', '2')
        r['checks']['flujo_urinario'] = '1' in await pg.inner_text('#fuRes')
        r['overflow']['manejo_plan'] = await overflow(pg)
        await pg.screenshot(path=f'{OUT}/{name}_2plan.png')
        # Menú lateral: abre y se cierra con el mismo botón
        await tap('#menuBtn'); await pg.wait_for_timeout(300)
        r['checks']['menu_abre'] = await pg.eval_on_selector('#drawer', 'e=>e.classList.contains("open")')
        last = await pg.eval_on_selector('#drawer nav button[data-v=normaView]', 'e=>{const r=e.getBoundingClientRect();return r.bottom<=innerHeight+1}')
        r['checks']['menu_ultima_opcion_visible'] = last
        await pg.screenshot(path=f'{OUT}/{name}_3menu.png')
        await tap('#menuBtn'); await pg.wait_for_timeout(300)
        r['checks']['menu_cierra'] = not await pg.eval_on_selector('#drawer', 'e=>e.classList.contains("open")')
        async def go(v):
            await tap('#menuBtn'); await pg.wait_for_timeout(250)
            await pg.locator(f'#drawer button[data-v={v}]').scroll_into_view_if_needed()
            await tap(f'#drawer button[data-v={v}]'); await pg.wait_for_timeout(250)
        # Vademécum
        await go('vadeView')
        await pg.fill('#vdPeso', '20'); await pg.select_option('#vdTipo', 'nino')
        await tap('details[data-id=para] summary')
        r['checks']['vademecum'] = '200' in await pg.inner_text('details[data-id=para] .calc')
        r['overflow']['vademecum'] = await overflow(pg)
        # Calculador de enfermería
        await go('gotaView')
        await pg.fill('#gVol', '1000'); await pg.fill('#gTie', '8')
        r['checks']['goteo'] = '42' in await pg.inner_text('#gRes .res')
        r['overflow']['calculador'] = await overflow(pg)
        await pg.screenshot(path=f'{OUT}/{name}_4goteo.png')
        # Planificador vía botón
        await tap('#gToF'); await pg.wait_for_timeout(200)
        await pg.fill('#fFec', '2026-12-07'); await pg.fill('#fIni', '08:00')
        r['checks']['planificador'] = '16:00' in await pg.inner_text('#fOut')
        r['overflow']['planificador'] = await overflow(pg)
        # Verificador
        await go('tapView'); await pg.fill('#tMeta', '40')
        for _ in range(6):
            await tap('#tapBtn'); await pg.wait_for_timeout(250)
        r['checks']['tap_to_drop'] = 'gotas/min' in await pg.inner_text('#tOut')
        r['overflow']['verificador'] = await overflow(pg)
        await pg.screenshot(path=f'{OUT}/{name}_5tap.png')
        # Norma
        await go('normaView'); await pg.wait_for_timeout(400)
        await pg.fill('#nBus', 'plaquetas'); await pg.wait_for_timeout(700)
        r['checks']['norma_busqueda'] = 'resultados' in (await pg.inner_text('#nCnt')) or ' de ' in (await pg.inner_text('#nCnt'))
        await tap('#nTocBtn'); await pg.wait_for_timeout(200)
        await tap('#toc a:has-text("ANEXO N.° 28")'); await pg.wait_for_timeout(900)
        r['checks']['norma_anexo_img'] = await pg.evaluate("[...document.querySelectorAll('figure.pimg img')].some(i=>{const b=i.getBoundingClientRect();return b.top<innerHeight&&b.bottom>0&&i.complete&&i.naturalWidth>0})")
        r['overflow']['norma'] = await overflow(pg)
        await pg.screenshot(path=f'{OUT}/{name}_6norma.png')
        # Cerrar sesión
        await go('appMain'); await tap('#gear'); await tap('#gOut')
        await pg.wait_for_selector('#authView:not(.hidden)')
        r['checks']['logout'] = True
    except Exception as e:
        r['errors'].append('test: ' + str(e).split('\n')[0][:200])
    await ctx.close()
    results.append(r)

async def main():
    ua_iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    ua_android = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'
    ua_ipad = 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    devices = [
        dev(None, 'pc_1920x1080', 1920, 1080, False, False, 1),
        dev(None, 'laptop_1366x768', 1366, 768, False, False, 1),
        dev(None, 'tablet_ipad_vertical', 820, 1180, True, True, 2, ua_ipad),
        dev(None, 'tablet_ipad_horizontal', 1180, 820, True, True, 2, ua_ipad),
        dev(None, 'tablet_android_vertical', 800, 1280, True, True, 2, ua_android),
        dev(None, 'cel_iphoneSE_vertical', 375, 667, True, True, 2, ua_iphone),
        dev(None, 'cel_iphoneSE_horizontal', 667, 375, True, True, 2, ua_iphone),
        dev(None, 'cel_iphone14_vertical', 390, 844, True, True, 3, ua_iphone),
        dev(None, 'cel_iphone14_horizontal', 844, 390, True, True, 3, ua_iphone),
        dev(None, 'cel_android_vertical', 412, 915, True, True, 2.6, ua_android),
        dev(None, 'cel_android_horizontal', 915, 412, True, True, 2.6, ua_android),
        dev(None, 'cel_pequeno_vertical', 360, 640, True, True, 2, ua_android),
        dev(None, 'cel_pequeno_horizontal', 640, 360, True, True, 2, ua_android),
    ]
    results = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, opts in devices:
            await run_device(b, name, opts, results)
        await b.close()
    json.dump(results, open('resultado_dispositivos.json', 'w'), ensure_ascii=False, indent=1)
    for r in results:
        failed = [k for k, v in r['checks'].items() if not v]
        ov = {k: v['bad'] for k, v in r['overflow'].items() if v['pageWider'] or v['bad']}
        print(f"{r['device']:28s} checks {sum(r['checks'].values())}/{len(r['checks'])}", 'FALLAS:' + str(failed) if failed else '', 'DESBORDE:' + json.dumps(ov, ensure_ascii=False) if ov else '', 'ERRORES:' + str(r['errors']) if r['errors'] else '')

asyncio.run(main())
