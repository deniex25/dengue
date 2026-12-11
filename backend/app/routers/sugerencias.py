from datetime import date, datetime, time

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import Actual, auditar, solo_admin, usuario_actual
from ..models import Sugerencia, ahora
from ..schemas import LecturaIn, SugerenciaIn, SugerenciaOut

router = APIRouter(prefix="/api/sugerencias", tags=["Buzón de sugerencias"])


def _out(s: Sugerencia) -> SugerenciaOut:
    return SugerenciaOut(id=s.SugerenciaId, fecha=s.Fecha, usuario=s.Usuario,
                         texto=s.Texto, vista=s.Vista, leida=s.Leida)


def _texto(datos: SugerenciaIn) -> str:
    texto = " ".join(datos.texto.split())
    if len(texto) < 10:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "La sugerencia debe tener al menos 10 caracteres.")
    return texto


@router.post("", response_model=SugerenciaOut, status_code=status.HTTP_201_CREATED)
def enviar(datos: SugerenciaIn, request: Request, a: Actual = Depends(usuario_actual), db: Session = Depends(get_db)):
    texto = _texto(datos)
    fila = Sugerencia(Fecha=ahora(), Usuario=a.cuenta.Usuario, Texto=texto, Vista=datos.vista, Leida=False)
    db.add(fila)
    auditar(db, request, a.cuenta.Usuario, "SUGERENCIA", a.cuenta.Usuario, "Sugerencia registrada")
    try:
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        detalle = " ".join(str(getattr(exc, "orig", exc)).split())[:240]
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "No se pudo guardar la sugerencia. "
            "Compruebe que app_dengue pueda insertar en la tabla Sugerencia. "
            + detalle,
        )
    db.refresh(fila)
    return _out(fila)


@router.get("", response_model=list[SugerenciaOut])
def listar(
    desde: date | None = Query(None, description="Fecha inicial inclusive (AAAA-MM-DD)"),
    hasta: date | None = Query(None, description="Fecha final inclusive (AAAA-MM-DD)"),
    _: Actual = Depends(solo_admin),
    db: Session = Depends(get_db),
):
    if desde and hasta and desde > hasta:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La fecha «desde» no puede ser posterior a «hasta».")
    consulta = select(Sugerencia)
    if desde is not None:
        consulta = consulta.where(Sugerencia.Fecha >= datetime.combine(desde, time.min))
    if hasta is not None:
        consulta = consulta.where(Sugerencia.Fecha <= datetime.combine(hasta, time.max))
    consulta = consulta.order_by(Sugerencia.Fecha.desc(), Sugerencia.SugerenciaId.desc())
    filas = db.scalars(consulta)
    return [_out(s) for s in filas]


@router.patch("/{sugerencia_id}/lectura", response_model=SugerenciaOut)
def marcar(sugerencia_id: int, datos: LecturaIn, _: Actual = Depends(solo_admin), db: Session = Depends(get_db)):
    fila = db.get(Sugerencia, sugerencia_id)
    if fila is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "La sugerencia no existe.")
    fila.Leida = datos.leida
    db.commit()
    db.refresh(fila)
    return _out(fila)
