# CódigoDENGUE · Calculadora Clínica para la atención del Dengue
NTS N.° 211-MINSA/DGIESP-2024 · Gerencia Regional de Salud La Libertad · Fase 1 con acceso por cuentas

| Capa | Tecnología | Carpeta |
|---|---|---|
| Base de datos | SQL Server 2017 o superior | `database/` |
| Backend (API) | Python 3.11+ · FastAPI · SQLAlchemy · pyodbc | `backend/` |
| Frontend | Angular 22 (componentes standalone) | `frontend/` |
| Calculadora clínica | HTML, CSS y JavaScript sin dependencias | `guia/` |

## Qué hace
- **Ingreso** con usuario (DNI) y clave. Tras 5 intentos fallidos, la cuenta se bloquea 15 minutos.
- **Tuerca** en la esquina del encabezado: cambiar mi clave, administrar cuentas (solo administrador) y cerrar sesión.
- **Dos roles:** Administrador y Usuario.
- **Crear cuenta:** el administrador ingresa el DNI, confirma el dato y la cuenta queda activa. Usuario y clave iniciales = DNI.
- **Primer ingreso:** el usuario debe cambiar la clave (mínimo 8 caracteres, letras y números, distinta del DNI). El backend bloquea cualquier otra acción hasta que lo haga.
- **Clave olvidada:** el administrador la resetea desde el aplicativo; vuelve a ser el DNI y se exige cambiarla. El reseteo también desbloquea la cuenta.
- **Activar o desactivar** cuentas. Siempre queda al menos un administrador activo.
- **Auditoría:** ingresos, intentos fallidos, creación, reseteo y cambios de estado quedan en la tabla `Auditoria`.
- **Administrador por defecto:** `admin` / `geresa2026` (cámbiela en el primer ingreso desde la tuerca).
- **Calculadora clínica:** Manejo Dengue, Vademécum, Calculador de Enfermería, Planificador de Frascos, Verificador Tap-to-Drop y Norma Técnica. Dentro de la aplicación usa la sesión de Angular (no pide un segundo ingreso) y su engranaje abre las pantallas de cuenta. Los datos del paciente no se envían ni se guardan en el servidor.

## 1. Base de datos (SQL Server)
1. Abra SQL Server Management Studio con un usuario con permisos de administrador.
2. Edite en `01_crear_base_datos.sql` la clave del login `app_dengue` (`CambieEstaClave#2026`).
3. Ejecute en orden:
   - `database/01_crear_base_datos.sql` (base `DengueNTS211`, tablas `Rol`, `Usuario`, `Auditoria` y login de la aplicación)
   - `database/02_datos_iniciales.sql` (roles y cuenta `admin`)

Las claves se guardan solo como hash **bcrypt**; nunca en texto plano.

## 2. Backend (Python)
Requisitos: Python 3.11+ y **ODBC Driver 18 for SQL Server**.
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows   (Linux/macOS: source .venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env          # Linux/macOS: cp .env.example .env
```
Edite `.env`:
- `DATABASE_URL`: servidor, usuario `app_dengue` y su clave (el `#` se escribe `%23`).
- `JWT_SECRET`: genere una con `python -c "import secrets; print(secrets.token_urlsafe(48))"`.

Ejecutar:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Documentación interactiva del API: http://localhost:8000/docs

Pruebas automáticas (usan SQLite en memoria, no necesitan SQL Server):
```bash
pytest -q
```

### Endpoints
| Método | Ruta | Quién | Para qué |
|---|---|---|---|
| POST | `/api/auth/login` | todos | Ingreso; devuelve token y si debe cambiar la clave |
| GET | `/api/auth/yo` | con sesión | Datos de la sesión |
| POST | `/api/auth/cambiar-clave` | con sesión | Cambio de clave (obligatorio en el primer ingreso) |
| GET | `/api/usuarios` | administrador | Lista de cuentas |
| POST | `/api/usuarios` | administrador | Crear y activar cuenta con DNI |
| POST | `/api/usuarios/{dni}/resetear-clave` | administrador | Clave vuelve a ser el DNI |
| PATCH | `/api/usuarios/{dni}/estado` | administrador | Activar o desactivar |

## 3. Calculadora clínica (`guia/`)
El código fuente está separado por módulos y se compila en un solo `index.html`:
```bash
cd guia
python build.py     # genera guia/dist/ (versión independiente) y frontend/public/guia/
```
- `src/index.html`: estructura de la página · `src/css/estilos.css` + `src/css/vidrio.css` (efecto de vidrio; se desactiva solo si el equipo pide menos transparencia) · `src/js/` (comun, manejo, menu, vademecum, norma, enfermeria, cuentas).
- `norma/`: texto de la NTS en HTML (`contenido.html`, `indice.json`, `img/`). Si cambia la norma: `python norma/convertir_norma.py <PDF>`.
- Edite siempre `guia/src/` y vuelva a compilar; no edite `frontend/public/guia/index.html` (se sobrescribe).

## 4. Frontend (Angular)
Requisitos: Node.js 22 LTS o superior.
```bash
cd frontend
npm install
npm start            # http://localhost:4200 (usa proxy.conf.json hacia el backend en :8000)
```
Compilar para producción:
```bash
npm run build        # genera frontend/dist/frontend/browser
```

## 5. Despliegue
**Opción A · un solo servidor (simple):** compile el frontend y ponga en `backend/.env`
`FRONTEND_DIR=<ruta>/frontend/dist/frontend/browser`. El backend sirve la aplicación y el API en el mismo puerto.

**Opción B · IIS o Nginx:** publique `dist/frontend/browser` como sitio estático y redirija `/api` al backend (uvicorn como servicio). En IIS use URL Rewrite + ARR; para que las rutas de Angular funcionen, redirija las rutas desconocidas a `index.html`.

En producción use **HTTPS** obligatoriamente: el usuario y la clave viajan en cada ingreso.

## Estructura
```
database/   01_crear_base_datos.sql · 02_datos_iniciales.sql
backend/    app/ (main, config, database, models, schemas, security, deps, routers/auth, routers/usuarios)
            tests/test_api.py · crear_tablas_dev.py (SQLite solo para desarrollo)
guia/       build.py · src/ (index.html, css/, js/, logo.png) · norma/ (contenido, índice, imágenes, conversor)
frontend/   src/app/core (modelos, sesión, interceptor, errores, guardas, servicio de cuentas)
            src/app/pages (login, cambiar-clave, admin-usuarios, guia)
            public/guia/ (calculadora compilada por guia/build.py)
```

## Pendiente para la fase 2
- Migrar la lógica clínica de `guia/src/js/` a servicios Angular con pruebas unitarias (hoy se muestra dentro de la aplicación tal como fue validada).
- Si se decide guardar atenciones: tablas de paciente y atención, con consentimiento y las reglas de confidencialidad de la historia clínica.
- Validar los puntos clínicos pendientes del flujograma (hematocrito, peso ideal en gestantes y niños, etc.).
