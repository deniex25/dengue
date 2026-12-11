from datetime import datetime

from sqlalchemy import BigInteger, Boolean, DateTime, ForeignKey, Integer, SmallInteger, String, Unicode, func, select
from sqlalchemy.dialects.mssql import TINYINT
from sqlalchemy.orm import Mapped, Session, mapped_column, relationship

from .database import Base

ROL_ADMIN = 1
ROL_USUARIO = 2
CUENTA_ADMIN = "admin"

# Mismos tipos que database/01_crear_base_datos.sql; SQLite usa equivalentes para desarrollo y pruebas
Pequeno = SmallInteger().with_variant(TINYINT(), "mssql")
IdGrande = BigInteger().with_variant(Integer(), "sqlite")


def ahora() -> datetime:
    """Hora local sin microsegundos (las columnas son DATETIME2(0))."""
    return datetime.now().replace(microsecond=0)


class Rol(Base):
    __tablename__ = "Rol"
    RolId: Mapped[int] = mapped_column(Pequeno, primary_key=True)
    Codigo: Mapped[str] = mapped_column(String(20), unique=True)
    Nombre: Mapped[str] = mapped_column(Unicode(50))


class Usuario(Base):
    __tablename__ = "Usuario"
    UsuarioId: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    Usuario: Mapped[str] = mapped_column(String(20), unique=True)
    RolId: Mapped[int] = mapped_column(Pequeno, ForeignKey("Rol.RolId"))
    ClaveHash: Mapped[str] = mapped_column(String(100))
    DebeCambiarClave: Mapped[bool] = mapped_column(Boolean, default=True)
    Activo: Mapped[bool] = mapped_column(Boolean, default=True)
    IntentosFallidos: Mapped[int] = mapped_column(Pequeno, default=0)
    BloqueadoHasta: Mapped[datetime | None] = mapped_column(DateTime)
    UltimoAcceso: Mapped[datetime | None] = mapped_column(DateTime)
    FechaCambioClave: Mapped[datetime | None] = mapped_column(DateTime)
    FechaCreacion: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    CreadoPor: Mapped[str | None] = mapped_column(String(20))

    rol: Mapped[Rol] = relationship(lazy="joined")

    @property
    def es_admin(self) -> bool:
        return self.RolId == ROL_ADMIN

    @property
    def bloqueado(self) -> bool:
        return bool(self.BloqueadoHasta and self.BloqueadoHasta > ahora())


class Sugerencia(Base):
    __tablename__ = "Sugerencia"
    SugerenciaId: Mapped[int] = mapped_column(IdGrande, primary_key=True, autoincrement=True)
    Fecha: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    Usuario: Mapped[str] = mapped_column(String(20))
    Texto: Mapped[str] = mapped_column(Unicode(2000))
    Vista: Mapped[str] = mapped_column(String(20))
    Leida: Mapped[bool] = mapped_column(Boolean, default=False)


class Auditoria(Base):
    __tablename__ = "Auditoria"
    AuditoriaId: Mapped[int] = mapped_column(IdGrande, primary_key=True, autoincrement=True)
    Fecha: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    Usuario: Mapped[str | None] = mapped_column(String(20))
    Accion: Mapped[str] = mapped_column(String(40))
    Objetivo: Mapped[str | None] = mapped_column(String(20))
    Detalle: Mapped[str | None] = mapped_column(Unicode(400))
    Ip: Mapped[str | None] = mapped_column(String(45))


def buscar_usuario(db: Session, usuario: str | None) -> Usuario | None:
    return db.scalar(select(Usuario).where(Usuario.Usuario == usuario))
