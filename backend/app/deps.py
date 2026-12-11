from dataclasses import dataclass

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .database import get_db
from .models import Auditoria, Usuario, buscar_usuario
from .security import leer_token

bearer = HTTPBearer(auto_error=False)


@dataclass
class Actual:
    cuenta: Usuario
    debe_cambiar: bool


def _no_autorizado(mensaje: str) -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, mensaje)


def _cuenta_del_token(cred: HTTPAuthorizationCredentials | None, db: Session) -> Actual:
    if cred is None:
        raise _no_autorizado("Sesión no iniciada.")
    try:
        datos = leer_token(cred.credentials)
    except jwt.ExpiredSignatureError:
        raise _no_autorizado("La sesión expiró. Ingrese de nuevo.")
    except jwt.PyJWTError:
        raise _no_autorizado("Sesión no válida.")
    cuenta = buscar_usuario(db, datos.get("sub"))
    db.commit()  # devuelve la conexión al pool apenas termina la consulta
    if cuenta is None or not cuenta.Activo:
        raise _no_autorizado("La cuenta no existe o está desactivada.")
    # Manda la base de datos: si el admin resetea la clave, la sesión vuelve a exigir el cambio
    return Actual(cuenta=cuenta, debe_cambiar=cuenta.DebeCambiarClave)


def sesion_para_cambio(cred=Depends(bearer), db: Session = Depends(get_db)) -> Actual:
    """Admite cuentas que aún deben cambiar su clave."""
    return _cuenta_del_token(cred, db)


def usuario_actual(a: Actual = Depends(sesion_para_cambio)) -> Actual:
    if a.debe_cambiar:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Debe cambiar su clave antes de continuar.")
    return a


def solo_admin(a: Actual = Depends(usuario_actual)) -> Actual:
    if not a.cuenta.es_admin:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Solo el administrador puede realizar esta acción.")
    return a


def auditar(db: Session, request: Request | None, usuario: str | None, accion: str,
            objetivo: str | None = None, detalle: str | None = None) -> None:
    ip = request.client.host if request and request.client else None
    db.add(Auditoria(Usuario=usuario, Accion=accion, Objetivo=objetivo, Detalle=detalle, Ip=ip))
