from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from ..config import get_settings
from ..database import get_db
from ..deps import Actual, auditar, sesion_para_cambio
from ..models import Usuario, ahora, buscar_usuario
from ..schemas import CambioClaveIn, LoginIn, SesionOut
from ..security import crear_token, hash_clave, requiere_rehash, validar_clave_nueva, verificar_clave

router = APIRouter(prefix="/api/auth", tags=["Autenticación"])
CREDENCIALES_INCORRECTAS = "Usuario o clave incorrectos."


def _sesion(c: Usuario) -> SesionOut:
    rol = c.rol.Codigo
    return SesionOut(token=crear_token(c.Usuario, rol, c.DebeCambiarClave),
                     usuario=c.Usuario, rol=rol, debe_cambiar_clave=c.DebeCambiarClave)


@router.post("/login", response_model=SesionOut)
def login(datos: LoginIn, request: Request, db: Session = Depends(get_db)):
    s = get_settings()
    usuario = datos.usuario.strip().lower()
    c = buscar_usuario(db, usuario)
    # Libera la conexión antes de bcrypt (~0,1 s) para no agotar el pool con muchos ingresos a la vez
    db.commit()
    if c is None:
        auditar(db, request, usuario, "LOGIN_FALLIDO", usuario, "Usuario inexistente")
        db.commit()
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, CREDENCIALES_INCORRECTAS)
    if c.bloqueado:
        raise HTTPException(status.HTTP_423_LOCKED, "Cuenta bloqueada temporalmente por intentos fallidos. "
                     "Intente más tarde o pida al administrador que resetee su clave.")
    if not verificar_clave(datos.clave, c.ClaveHash):
        c.IntentosFallidos = (c.IntentosFallidos or 0) + 1
        if c.IntentosFallidos >= s.max_intentos:
            c.BloqueadoHasta = ahora() + timedelta(minutes=s.minutos_bloqueo)
            c.IntentosFallidos = 0
        auditar(db, request, usuario, "LOGIN_FALLIDO", usuario)
        db.commit()
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, CREDENCIALES_INCORRECTAS)
    if not c.Activo:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "La cuenta está desactivada. Comuníquese con el administrador.")
    if requiere_rehash(c.ClaveHash):
        c.ClaveHash = hash_clave(datos.clave)
    c.IntentosFallidos = 0
    c.BloqueadoHasta = None
    c.UltimoAcceso = ahora()
    auditar(db, request, usuario, "LOGIN_OK", usuario)
    db.commit()
    return _sesion(c)


@router.get("/yo", response_model=SesionOut)
def yo(a: Actual = Depends(sesion_para_cambio)):
    return _sesion(a.cuenta)


@router.post("/cambiar-clave", response_model=SesionOut)
def cambiar_clave(datos: CambioClaveIn, request: Request,
                  a: Actual = Depends(sesion_para_cambio), db: Session = Depends(get_db)):
    c = db.merge(a.cuenta)
    if not verificar_clave(datos.clave_actual, c.ClaveHash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La clave actual no es correcta.")
    motivo = validar_clave_nueva(datos.clave_nueva, c.Usuario)
    if motivo:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, motivo)
    if verificar_clave(datos.clave_nueva, c.ClaveHash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La nueva clave debe ser distinta de la actual.")
    c.ClaveHash = hash_clave(datos.clave_nueva)
    c.DebeCambiarClave = False
    c.FechaCambioClave = ahora()
    auditar(db, request, c.Usuario, "CAMBIO_CLAVE", c.Usuario)
    db.commit()
    return _sesion(c)
