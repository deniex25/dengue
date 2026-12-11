"""Prueba de carga de CódigoDENGUE: simula usuarios concurrentes contra nginx + servidor Python.
Uso: python3 carga.py <fase> <usuarios> <concurrencia>
  fase = pagina | sesion | login
"""
import asyncio, json, statistics, sys, time
import httpx

BASE = 'http://127.0.0.1:8080'
fase, N, CONC = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])

def tokens(n):
    sys.path.insert(0, '../backend')
    from app.security import crear_token
    return [crear_token(str(10000000 + i), 'USUARIO', False) for i in range(n)]

async def main():
    lat, codes, errs = [], {}, []
    sem = asyncio.Semaphore(CONC)
    limits = httpx.Limits(max_connections=CONC, max_keepalive_connections=CONC)
    toks = tokens(N) if fase == 'sesion' else None
    async with httpx.AsyncClient(base_url=BASE, limits=limits, timeout=120) as cl:
        async def usuario(i):
            async with sem:
                reqs = []
                if fase == 'pagina':
                    reqs = [('GET', '/index.html', None, {'Accept-Encoding': 'gzip'}), ('GET', '/logo.png', None, {})]
                elif fase == 'sesion':
                    h = {'Authorization': 'Bearer ' + toks[i]}
                    reqs = [('GET', '/api/auth/yo', None, h)] * 3
                else:
                    reqs = [('POST', '/api/auth/login', {'usuario': str(10000000 + i), 'clave': 'Clave2026x'}, {})]
                for m, u, body, h in reqs:
                    t = time.perf_counter()
                    try:
                        r = await cl.request(m, u, json=body, headers=h)
                        codes[r.status_code] = codes.get(r.status_code, 0) + 1
                        if r.status_code >= 400:
                            errs.append(f'{u} {r.status_code}')
                    except Exception as e:
                        errs.append(f'{u} {type(e).__name__}')
                    lat.append((time.perf_counter() - t) * 1000)
        t0 = time.perf_counter()
        await asyncio.gather(*(usuario(i) for i in range(N)))
        dur = time.perf_counter() - t0
    lat.sort()
    q = lambda p: round(lat[min(len(lat) - 1, int(p * len(lat)))])
    res = {'fase': fase, 'usuarios': N, 'concurrencia': CONC, 'peticiones': len(lat), 'duracion_s': round(dur, 1),
           'peticiones_por_s': round(len(lat) / dur, 1), 'lat_mediana_ms': q(.5), 'lat_p95_ms': q(.95), 'lat_max_ms': round(lat[-1]),
           'codigos': codes, 'errores': len(errs), 'ejemplos_error': errs[:5]}
    print(json.dumps(res, ensure_ascii=False))
    open(f'res_{fase}_{N}_{CONC}.json', 'w').write(json.dumps(res, ensure_ascii=False))

asyncio.run(main())
