from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

RolCodigo = Literal["ADMIN", "USUARIO"]
Clave = Field(min_length=1, max_length=128)


class LoginIn(BaseModel):
    usuario: str = Field(min_length=1, max_length=20)
    clave: str = Clave


class SesionOut(BaseModel):
    token: str
    usuario: str
    rol: RolCodigo
    debe_cambiar_clave: bool


class CambioClaveIn(BaseModel):
    clave_actual: str = Clave
    clave_nueva: str = Clave


class UsuarioCrearIn(BaseModel):
    dni: str = Field(pattern=r"^\d{8}$", description="DNI de 8 dígitos")
    rol: RolCodigo = "USUARIO"


class UsuarioOut(BaseModel):
    usuario: str
    rol: RolCodigo
    activo: bool
    debe_cambiar_clave: bool
    bloqueado: bool
    ultimo_acceso: datetime | None
    fecha_creacion: datetime | None
    creado_por: str | None


class EstadoIn(BaseModel):
    activo: bool


class Mensaje(BaseModel):
    mensaje: str


VISTAS_SUGERENCIA = frozenset({
    "MANEJO", "VADEMECUM", "ENFERMERIA", "FRASCOS", "TAP", "NORMA",
    "DATOS", "CLASIFICACION", "PLAN",  # registros anteriores
})


class SugerenciaIn(BaseModel):
    texto: str = Field(min_length=10, max_length=2000)
    vista: str = Field(min_length=1, max_length=20)

    @field_validator("vista")
    @classmethod
    def vista_valida(cls, valor: str) -> str:
        if valor not in VISTAS_SUGERENCIA:
            raise ValueError("Indique una opción del menú principal del aplicativo.")
        return valor


class SugerenciaOut(BaseModel):
    id: int
    fecha: datetime
    usuario: str
    texto: str
    vista: str
    leida: bool


class LecturaIn(BaseModel):
    leida: bool
