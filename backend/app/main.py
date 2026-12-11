from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .config import get_settings
from .routers import auth, sugerencias, usuarios

settings = get_settings()

app = FastAPI(
    title="API · CódigoDENGUE",
    description="Calculadora Clínica para la atención del Dengue (NTS N.° 211-MINSA/DGIESP-2024). "
                "Gerencia Regional de Salud La Libertad: autenticación y administración de cuentas.",
    version="1.1.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(auth.router)
app.include_router(usuarios.router)
app.include_router(sugerencias.router)


@app.get("/api/salud", tags=["Sistema"])
def salud():
    return {"estado": "ok"}


# Opcional: servir el frontend compilado desde el mismo servidor (FRONTEND_DIR en .env)
if settings.frontend_dir and (Path(settings.frontend_dir) / "index.html").exists():
    _front = Path(settings.frontend_dir).resolve()

    @app.get("/{ruta:path}", include_in_schema=False)
    def spa(ruta: str):
        archivo = (_front / ruta).resolve()
        if ruta and archivo.is_file() and _front in archivo.parents:
            return FileResponse(archivo)
        return FileResponse(_front / "index.html")
