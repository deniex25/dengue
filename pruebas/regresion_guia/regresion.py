"""Prueba de regresión de la guía CódigoDENGUE: captura todo lo que calcula y muestra para muchos casos.
Uso: python3 regresion.py <url> <salida.json>"""
import asyncio, json, re, sys
from playwright.async_api import async_playwright

URL, OUT = sys.argv[1], sys.argv[2]

PACIENTES = [
    # edad, unidad, sexo, peso, talla, gestante, extras
    dict(n='adulto70', edad='30', u='a', sexo='M', peso='70', talla='170'),
    dict(n='adulta_obesa', edad='45', u='a', sexo='F', peso='98', talla='155'),
    dict(n='adulto_mayor', edad='72', u='a', sexo='M', peso='64', talla='165'),
    dict(n='gestante24', edad='28', u='a', sexo='F', peso='72', talla='158', gest=True, fur_dias=168, pesopre='66'),
    dict(n='gestante8', edad='22', u='a', sexo='F', peso='60', talla='150', gest=True, fur_dias=56, pesopre='59'),
    dict(n='lactante_8m', edad='8', u='m', sexo='F', peso='8', talla='70'),
    dict(n='nino3', edad='3', u='a', sexo='M', peso='15', talla='95'),
    dict(n='nino8_obeso', edad='8', u='a', sexo='M', peso='40', talla='128'),
    dict(n='adolescente15', edad='15', u='a', sexo='F', peso='52', talla='158'),
    dict(n='neonato20d', edad='20', u='d', sexo='M', peso='3.6', talla='52'),
]
VITALES = [dict(), dict(pas='85', pad='55', fc='125', fr='24', temp='38.5', llen='3')]

async def llenar(pg, p, v):
    await pg.evaluate("document.getElementById('newBtn').click()")
    await pg.fill('#edad', p['edad']); await pg.select_option('#edadU', p['u']); await pg.select_option('#sexo', p['sexo'])
    await pg.fill('#peso', p['peso']); await pg.fill('#talla', p['talla']); await pg.fill('#fis', '2026-11-28')
    if p.get('gest'):
        await pg.check('#gest')
        fur = await pg.evaluate(f"(()=>{{const d=new Date(Date.now()-{p['fur_dias']}*864e5);return d.toISOString().slice(0,10)}})()")
        await pg.fill('#fur', fur); await pg.fill('#pesoPre', p['pesopre'])
    for k, val in v.items():
        await pg.fill('#' + k, val)
    await pg.wait_for_timeout(30)

def norm(h):
    return re.sub(r'\s+', ' ', h or '').strip()

async def main():
    out = {}
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
        await ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL)
        await pg.wait_for_function("!document.getElementById('lgBtn').disabled")
        await pg.fill('#lgUser', 'admin'); await pg.fill('#lgPass', 'geresa2026'); await pg.click('#lgBtn')
        await pg.wait_for_selector('#appMain:not(.hidden)')
        # ---------- Manejo Dengue ----------
        for p in PACIENTES:
            for vi, v in enumerate(VITALES):
                await llenar(pg, p, v)
                base = f"{p['n']}|v{vi}"
                out[base + '|calc'] = norm(await pg.inner_html('#calcOut'))
                await pg.click('#to2')
                # grupo conocido
                for g in ['A', 'B1', 'B2', 'C']:
                    await pg.click('#knowSeg label:has(input[value=si])')
                    await pg.select_option('#grupoSel', g)
                    await pg.wait_for_timeout(20)
                    out[f'{base}|si|{g}|resume'] = norm(await pg.inner_html('#resumeGrupo'))
                    if await pg.is_enabled('#to3'):
                        await pg.click('#to3'); await pg.wait_for_timeout(30)
                        out[f'{base}|si|{g}|plan'] = norm(await pg.inner_html('#plan'))
                        await pg.click('#copyBtn'); await pg.wait_for_timeout(30)
                        out[f'{base}|si|{g}|resumen'] = norm(await pg.evaluate("document.getElementById('copyTxt')?document.getElementById('copyTxt').value||document.getElementById('copyTxt').textContent:''"))
                        await pg.click('#back2')
                # grupo desconocido: estado inicial (premarcado por signos vitales) y luego marcando opciones
                await pg.click('#knowSeg label:has(input[value=no])'); await pg.wait_for_timeout(20)
                out[f'{base}|no|inicial'] = norm(await pg.inner_html('#unknownBox'))
                for lista in ['listB1', 'listB2', 'listC']:
                    n = await pg.locator(f'#{lista} input').count()
                    for i in range(n):
                        await pg.click('#knowSeg label:has(input[value=no])')
                        cb = pg.locator(f'#{lista} input').nth(i)
                        if await cb.is_disabled():
                            continue
                        await cb.click(); await pg.wait_for_timeout(15)
                        out[f'{base}|no|{lista}{i}|resume'] = norm(await pg.inner_html('#resumeGrupo'))
                        if await pg.is_enabled('#to3') and i == 0:
                            await pg.click('#to3'); await pg.wait_for_timeout(30)
                            out[f'{base}|no|{lista}{i}|plan'] = norm(await pg.inner_html('#plan'))
                            await pg.click('#back2')
                        cb = pg.locator(f'#{lista} input').nth(i)
                        if await cb.is_checked():
                            await cb.click(); await pg.wait_for_timeout(10)
                await pg.click('#back1')
        # flujo urinario y concentración de paracetamol en un caso
        await llenar(pg, PACIENTES[6], {}); await pg.click('#to2'); await pg.click('#knowSeg label:has(input[value=si])')
        await pg.select_option('#grupoSel', 'C'); await pg.click('#to3')
        for d, h in [('140', '2'), ('30', '4'), ('400', '3')]:
            await pg.fill('#fuDiu', d); await pg.fill('#fuH', h); await pg.wait_for_timeout(20)
            out[f'flujo|{d}|{h}'] = norm(await pg.inner_html('#fuRes'))
        await pg.click('#back2'); await pg.select_option('#grupoSel', 'A'); await pg.click('#to3')
        if await pg.locator('#conc').count():
            for o in await pg.eval_on_selector_all('#conc option', 'e=>e.map(x=>x.value)'):
                await pg.select_option('#conc', o); out[f'conc|{o}'] = norm(await pg.inner_text('#concOut'))
        async def go(v):
            await pg.click('#menuBtn'); await pg.wait_for_timeout(250); await pg.click(f'#drawer button[data-v={v}]'); await pg.wait_for_timeout(150)
        # ---------- Vademécum ----------
        await go('vadeView')
        for tipo in ['adulto', 'nino', 'gest', 'am']:
            for peso in ['', '4', '8', '25', '45', '70']:
                await pg.select_option('#vdTipo', tipo); await pg.fill('#vdPeso', peso); await pg.wait_for_timeout(20)
                out[f'vade|{tipo}|{peso}'] = norm(await pg.inner_html('#vdList'))
        await pg.fill('#vdBus', 'para'); out['vade|busqueda'] = norm(await pg.inner_html('#vdList')); await pg.fill('#vdBus', '')
        await go('appMain'); await llenar(pg, PACIENTES[3], {}); await go('vadeView')
        await pg.click('#vdUsar'); out['vade|usar_manejo'] = [await pg.input_value('#vdPeso'), await pg.input_value('#vdTipo'), await pg.inner_text('#vdNota')]
        # ---------- Calculador de enfermería ----------
        await go('gotaView')
        for vol, t, u, eq in [('1000', '8', 'h', '20'), ('500', '30', 'm', '20'), ('250', '2', 'h', '60'), ('1000', '1', 'h', '60'), ('100', '0', 'h', '20')]:
            await pg.fill('#gVol', vol); await pg.fill('#gTie', t); await pg.select_option('#gTieU', u)
            await pg.click(f'#gEq label:has(input[value="{eq}"])'); await pg.wait_for_timeout(20)
            out[f'gota|{vol}|{t}{u}|{eq}'] = norm(await pg.inner_html('#gRes'))
        await pg.fill('#gVol', '1000'); await pg.fill('#gTie', '8'); await pg.select_option('#gTieU', 'h'); await pg.click('#gEq label:has(input[value="20"])')
        await pg.click('#gMetro'); await pg.wait_for_timeout(300); out['metro'] = [await pg.inner_text('#mBtn'), await pg.inner_text('#mTxt')]
        await pg.click('#mBtn')
        await pg.click('#gToF'); await pg.wait_for_timeout(50)
        out['planif|desde_calc'] = [await pg.input_value('#fFlu'), await pg.input_value('#fFluU'), await pg.input_value('#fEq')]
        # ---------- Planificador ----------
        for flu, uu, eq, fra, tur, ini in [('125', 'mlh', '20', '1000', '6', '08:00'), ('42', 'gtt', '20', '500', '12', '22:30'), ('30', 'gtt', '60', '1000', '6', '13:15'), ('250', 'mlh', '20', '500', '12', '23:50')]:
            await pg.fill('#fFlu', flu); await pg.select_option('#fFluU', uu); await pg.select_option('#fEq', eq); await pg.select_option('#fFra', fra)
            await pg.select_option('#fTur', tur); await pg.fill('#fFec', '2026-12-07'); await pg.fill('#fIni', ini); await pg.wait_for_timeout(20)
            out[f'planif|{flu}|{uu}|{eq}|{fra}|{tur}|{ini}'] = norm(await pg.inner_html('#fOut'))
        # ---------- Verificador ----------
        await go('tapView'); await pg.fill('#tMeta', '40')
        for i in range(3):
            await pg.click('#tapBtn'); await pg.wait_for_timeout(100)
        out['tap|3toques'] = norm(await pg.inner_html('#tOut'))
        for i in range(4):
            await pg.click('#tapBtn'); await pg.wait_for_timeout(1500)
        t = await pg.inner_text('#tOut')
        out['tap|estructura'] = re.sub(r'[\d,.+−-]+', '#', t)
        await go('gotaView'); await pg.fill('#gVol', '1000'); await pg.fill('#gTie', '8'); await pg.click('#gToT')
        out['tap|desde_calc'] = [await pg.input_value('#tMeta'), await pg.input_value('#tEq')]
        # ---------- Norma ----------
        await go('normaView'); await pg.wait_for_timeout(400)
        out['norma|toc'] = await pg.eval_on_selector_all('#toc a', 'e=>e.map(x=>x.textContent)')
        out['norma|texto_len'] = len(await pg.inner_text('#normaBody'))
        out['norma|hash'] = await pg.evaluate("(()=>{let h=0;const t=document.getElementById('normaBody').innerText;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h})()")
        for q in ['plaquetas', 'hidratación', 'Anexo N.° 18']:
            await pg.fill('#nBus', q); await pg.wait_for_timeout(600); out[f'norma|buscar|{q}'] = await pg.inner_text('#nCnt')
        # ---------- Limpieza al cambiar de opción ----------
        await go('gotaView'); await pg.fill('#gVol', '900'); await go('vadeView'); await go('gotaView')
        out['limpieza|gota'] = await pg.input_value('#gVol')
        # ---------- Cuentas ----------
        await pg.click('#gear'); await pg.click('#gAdm'); await pg.wait_for_timeout(200)
        await pg.fill('#adDni', '45678912'); await pg.click('#adGo'); await pg.wait_for_timeout(100)
        await pg.click('#adConfirm .btn >> nth=0'); await pg.wait_for_timeout(400)
        out['admin|lista'] = norm(re.sub(r'\d{2}/\d{2}/\d{4}[^<]*', 'FECHA', await pg.inner_text('#adminView')))
        await pg.click('#gear'); await pg.click('#gOut'); await pg.wait_for_selector('#authView:not(.hidden)')
        await pg.fill('#lgUser', '45678912'); await pg.fill('#lgPass', '45678912'); await pg.click('#lgBtn'); await pg.wait_for_timeout(500)
        out['auth|primer_ingreso_vista'] = await pg.evaluate("[...document.querySelectorAll('.wrap,#authView,#pwView,#adminView,#appMain')].filter(e=>!e.classList.contains('hidden')).map(e=>e.id).join()")
        out['errores'] = errs
        await b.close()
    json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=0)
    print(len(out), 'capturas;', len(errs), 'errores de página')

asyncio.run(main())
