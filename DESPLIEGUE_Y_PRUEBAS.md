# CódigoDENGUE · Despliegue en producción y resultados de pruebas

Pruebas realizadas el 2 de diciembre de 2026 sobre la versión 1.

## 1. Configuración recomendada para producción

- **Servidor web:** nginx (o IIS) sirve el frontend y reenvía `/api/` al backend Python.
  - Servir la página **precomprimida** (`gzip_static on`, generar `index.html.gz`) y con caché para imágenes.
  - Comprimir en cada petición satura el procesador con muchos usuarios.
- **Backend:** `uvicorn app.main:app --workers N`, con N igual al número de núcleos del servidor.
- **Base de datos:** SQL Server. SQLite es solo para desarrollo, porque se bloquea con escrituras simultáneas.
- **Variables del archivo `.env`:**
  - `BCRYPT_ROUNDS=10`: mínimo recomendado por OWASP, unas 4 veces más rápido que 12. Las claves guardadas con otro costo se actualizan solas cuando el usuario ingresa.
  - `DB_POOL=20` y `DB_OVERFLOW=20`: conexiones por proceso, iguales a los 40 hilos de FastAPI.
  - `JWT_SECRET` con 32 caracteres o más.
- **Capacidad estimada para los ingresos:** cada núcleo atiende unos 11 ingresos por segundo.
  - Con 4 núcleos, 5000 personas pueden ingresar en menos de 2 minutos sin demoras.
  - La sesión dura 8 horas, así que cada usuario ingresa normalmente una vez por turno.

Ejemplo de nginx:

```nginx
upstream api { server 127.0.0.1:8000; keepalive 64; }
server {
  listen 443 ssl;
  root /ruta/frontend;
  gzip on; gzip_static on; gzip_types text/html text/css application/javascript application/json;
  location ~* \.(png|jpg)$ { expires 30d; add_header Cache-Control "public"; }
  location /api/ { proxy_pass http://api; proxy_http_version 1.1; proxy_set_header Connection ""; proxy_set_header X-Forwarded-For $remote_addr; }
}
```

## 2. Correcciones hechas a raíz de las pruebas

1. **Conexiones de base de datos agotadas:** con muchos usuarios a la vez el servidor se trababa. Se amplió el pool, que ahora es configurable, y la conexión se devuelve apenas termina cada consulta.
2. **Conexión retenida durante el ingreso:** el servidor retenía la conexión mientras verificaba la clave, unos 0,3 s por ingreso. Ahora la libera antes de verificar.
3. **Costo de bcrypt configurable:** 10 por defecto, con actualización automática de las claves guardadas con otro costo.
4. **Opción exclusiva de SQL Server:** `fast_executemany` solo se aplica a SQL Server; antes impedía usar otra base.
5. **SQLite para desarrollo:** usa modo WAL y espera hasta 30 s cuando la base está ocupada.

## 3. Resultados de la prueba de carga

Equipo de prueba: 2 núcleos y 7 GB de RAM, compartidos entre nginx, el backend con 2 procesos, PostgreSQL y el generador de carga. Se usó PostgreSQL en lugar de SQL Server porque SQL Server no estaba disponible en el entorno de prueba; los resultados son conservadores.

| Prueba | Resultado |
| --- | --- |
| 5000 usuarios distintos ingresan, 100 a la vez | 5000 de 5000 ingresos correctos, 0 errores; 22 ingresos/s; 4,6 s por ingreso con 100 simultáneos en 2 núcleos |
| Ingresos a ritmo constante de 5 a 20 por segundo (5000 en 4 a 17 min) | 0 errores; 0,09 s de mediana; 0,16 s en el 95 % de los casos |
| 5000 usuarios con sesión abierta, 15 000 consultas | 15 000 de 15 000 correctas, 0 errores |
| Página: 1000 conexiones simultáneas durante 30 s | 43 000 páginas/s; 99 % en menos de 36 ms; 0 errores |
| Celular modesto (procesador 4 veces más lento) con 4G lenta | Carga inicial 1,1 s; plan del grupo C en 0,1 s; búsqueda en la norma en 1,1 s; 10 MB de memoria |

Los cálculos clínicos se hacen en el equipo de cada usuario. Por eso el servidor solo atiende el ingreso y la consulta de sesión, y el número de usuarios casi no afecta la velocidad de los cálculos.

## 4. Compatibilidad de navegadores y dispositivos

- **Motor de Chrome y Edge:** 13 dispositivos y orientaciones, 12 verificaciones cada uno, 156 de 156 correctas.
  - Computadora: 1920×1080 y 1366×768.
  - iPad: vertical y horizontal.
  - Tablet Android: vertical.
  - iPhone SE e iPhone 14: vertical y horizontal.
  - Android grande y pequeño: vertical y horizontal.
- **Firefox y Safari:** el entorno de prueba no permitió instalarlos. Se hizo un análisis automático del código para Firefox 100+, Safari 15+ (iOS 15+), Edge, Chrome y Samsung Internet: no hay funciones de JavaScript sin soporte. Los únicos avisos de estilo son inofensivos (forma del cursor en pantallas táctiles).
- **Ajustes hechos:**
  - El menú se puede desplazar en celulares en horizontal.
  - Se mejoró el contraste del equipo de goteo seleccionado.
  - El botón del Verificador se ajusta a la altura de la pantalla.
  - El encabezado es más compacto en horizontal.
- **Pendiente antes de la masificación:** una prueba manual en Firefox, en Safari de iPhone y en Edge reales.

## 5. Cómo repetir las pruebas

Los scripts están en `pruebas/`:

- `devices_test.py`: prueba los dispositivos y las orientaciones.
- `carga.py` y `ritmo.py`: generan carga con usuarios simulados.
- `login.lua` y `yo.lua`: scripts para `wrk`.
- `movil_lento.py`: simula un celular modesto con red lenta.
- `regresion_guia/`: verifica que la calculadora dé exactamente los mismos resultados tras un cambio de código (857 casos: pacientes, grupos, planes, vademécum, herramientas de enfermería, norma y cuentas). Sirva `guia/dist/` (por ejemplo `python -m http.server 8790`) y ejecute `python regresion.py http://localhost:8790/index.html nueva.json` y luego `python comparar.py referencia.json nueva.json`. Debe responder «diferencias: 0».

Requieren Python con `playwright` y `httpx`, y `wrk`.
