"""Ingresos que llegan a ritmo constante (usuarios/segundo) durante un tiempo: mide la demora que percibe cada persona."""
import asyncio, json, sys, time
import httpx

RATE, SEG, OFFSET = float(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])

async def main():
    lat, codes = [], {}
    async with httpx.AsyncClient(base_url='http://127.0.0.1:8080', timeout=60, limits=httpx.Limits(max_connections=500)) as cl:
        async def uno(i):
            t = time.perf_counter()
            r = await cl.post('/api/auth/login', json={'usuario': str(10000000 + (OFFSET + i) % 5000), 'clave': 'Clave2026x'})
            codes[r.status_code] = codes.get(r.status_code, 0) + 1
            lat.append((time.perf_counter() - t) * 1000)
        tareas, t0, n = [], time.perf_counter(), int(RATE * SEG)
        for i in range(n):
            await asyncio.sleep(max(0, t0 + i / RATE - time.perf_counter()))
            tareas.append(asyncio.create_task(uno(i)))
        await asyncio.gather(*tareas)
    lat.sort()
    q = lambda p: round(lat[min(len(lat) - 1, int(p * len(lat)))])
    print(json.dumps({'ingresos_por_s': RATE, 'equivale_5000_en_min': round(5000 / RATE / 60, 1), 'ingresos': n,
                      'mediana_ms': q(.5), 'p95_ms': q(.95), 'max_ms': round(lat[-1]), 'codigos': codes}, ensure_ascii=False))

asyncio.run(main())
