from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import Actual, auditar, solo_admin
from ..models import CUENTA_ADMIN, ROL_ADMIN, ROL_USUARIO, Usuario, buscar_usuario
from ..schemas import EstadoIn, Mensaje, UsuarioCrearIn, UsuarioOut
from ..security import hash_clave

router = APIRouter(prefix="/api/usuarios", tags=["Administración de cuentas"])


def _out(c: Usuario) -> UsuarioOut:
    return UsuarioOut(usuario=c.Usuario, rol=c.rol.Codigo, activo=c.Activo,
                      debe_cambiar_clave=c.DebeCambiarClave, bloqueado=c.bloqueado,
                      ultimo_acceso=c.UltimoAcceso, fecha_creacion=c.FechaCreacion, creado_por=c.CreadoPor)


def _cuenta_existente(db: Session, usuario: str) -> Usuario:
    c = buscar_usuario(db, usuario)
    if c is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "La cuenta no existe.")
    return c


def _rechazar(mensaje: str) -> HTTPException:
    return HTTPException(status.HTTP_400_BAD_REQUEST, mensaje)


@router.get("", response_model=list[UsuarioOut])
def listar(_: Actual = Depends(solo_admin), db: Session = Depends(get_db)):
    cuentas = db.scalars(select(Usuario).order_by(Usuario.RolId, Usuario.Usuario))
    return [_out(c) for c in cuentas]


@router.post("", response_model=UsuarioOut, status_code=status.HTTP_201_CREATED)
def crear(datos: UsuarioCrearIn, request: Request, a: Actual = Depends(solo_admin), db: Session = Depends(get_db)):
    """Crea y activa la cuenta. Usuario y clave inicial = DNI; debe cambiarla en el primer ingreso."""
    if buscar_usuario(db, datos.dni):
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe una cuenta con ese DNI.")
    c = Usuario(Usuario=datos.dni, RolId=ROL_ADMIN if datos.rol == "ADMIN" else ROL_USUARIO,
                ClaveHash=hash_clave(datos.dni), DebeCambiarClave=True, Activo=True,
                IntentosFallidos=0, CreadoPor=a.cuenta.Usuario)
    db.add(c)
    auditar(db, request, a.cuenta.Usuario, "CREAR_USUARIO", datos.dni, f"Rol {datos.rol}")
    db.commit()
    db.refresh(c)
    return _out(c)


@router.post("/{usuario}/resetear-clave", response_model=Mensaje)
def resetear(usuario: str, request: Request, a: Actual = Depends(solo_admin), db: Session = Depends(get_db)):
    """La clave vuelve a ser el DNI y se exige cambiarla al ingresar. También desbloquea la cuenta."""
    c = _cuenta_existente(db, usuario)
    if c.Usuario == a.cuenta.Usuario:
        raise _rechazar("Use «Cambiar mi clave» para su propia cuenta.")
    if c.Usuario == CUENTA_ADMIN:
        raise _rechazar("La cuenta admin no se resetea desde aquí.")
    c.ClaveHash = hash_clave(c.Usuario)
    c.DebeCambiarClave = True
    c.IntentosFallidos = 0
    c.BloqueadoHasta = None
    auditar(db, request, a.cuenta.Usuario, "RESET_CLAVE", c.Usuario)
    db.commit()
    return Mensaje(mensaje=f"Clave de {c.Usuario} restablecida: usuario y clave son el DNI y deberá cambiarla al ingresar.")


@router.patch("/{usuario}/estado", response_model=UsuarioOut)
def cambiar_estado(usuario: str, datos: EstadoIn, request: Request,
                   a: Actual = Depends(solo_admin), db: Session = Depends(get_db)):
    c = _cuenta_existente(db, usuario)
    if c.Usuario == a.cuenta.Usuario:
        raise _rechazar("No puede desactivar su propia cuenta.")
    if not datos.activo and c.es_admin:
        admins_activos = db.scalar(select(func.count()).select_from(Usuario)
                                   .where(Usuario.RolId == ROL_ADMIN, Usuario.Activo.is_(True)))
        if admins_activos <= 1:
            raise _rechazar("Debe quedar al menos un administrador activo.")
    c.Activo = datos.activo
    auditar(db, request, a.cuenta.Usuario, "ACTIVAR_USUARIO" if datos.activo else "DESACTIVAR_USUARIO", c.Usuario)
    db.commit()
    return _out(c)
