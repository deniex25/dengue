"""Solo para desarrollo sin SQL Server: crea una base SQLite local con el admin inicial.
En producción use los scripts de la carpeta database/."""
from app.database import Base, SessionLocal, engine
from app.models import CUENTA_ADMIN, ROL_ADMIN, ROL_USUARIO, Rol, Usuario, buscar_usuario
from app.security import hash_clave

Base.metadata.create_all(engine)
with SessionLocal() as db:
    if not db.get(Rol, ROL_ADMIN):
        db.add_all([Rol(RolId=ROL_ADMIN, Codigo="ADMIN", Nombre="Administrador"),
                    Rol(RolId=ROL_USUARIO, Codigo="USUARIO", Nombre="Usuario")])
    if not buscar_usuario(db, CUENTA_ADMIN):
        db.add(Usuario(Usuario=CUENTA_ADMIN, RolId=ROL_ADMIN, ClaveHash=hash_clave("geresa2026"),
                       DebeCambiarClave=False, Activo=True, IntentosFallidos=0, CreadoPor="sistema"))
    db.commit()
print("Base de desarrollo lista (admin / geresa2026).")
