"""Pruebas de la API con SQLite en memoria (no requieren SQL Server)."""
import os

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET"] = "clave-de-prueba-con-longitud-suficiente-para-hs256"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import ROL_ADMIN, ROL_USUARIO, Rol, Usuario
from app.security import hash_clave

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
SesionPrueba = sessionmaker(bind=engine, expire_on_commit=False)


def _db():
    with SesionPrueba() as db:
        yield db


app.dependency_overrides[get_db] = _db
cliente = TestClient(app)


@pytest.fixture(autouse=True)
def base_limpia():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SesionPrueba() as db:
        db.add_all([Rol(RolId=ROL_ADMIN, Codigo="ADMIN", Nombre="Administrador"),
                    Rol(RolId=ROL_USUARIO, Codigo="USUARIO", Nombre="Usuario")])
        db.add(Usuario(Usuario="admin", RolId=ROL_ADMIN, ClaveHash=hash_clave("geresa2026"),
                       DebeCambiarClave=False, Activo=True, IntentosFallidos=0))
        db.commit()


def login(usuario, clave):
    return cliente.post("/api/auth/login", json={"usuario": usuario, "clave": clave})


def cab(token):
    return {"Authorization": f"Bearer {token}"}


def token_admin():
    return login("admin", "geresa2026").json()["token"]


def test_flujo_completo_de_cuenta():
    assert login("admin", "mala").status_code == 401
    r = login("admin", "geresa2026")
    assert r.status_code == 200 and r.json()["rol"] == "ADMIN"
    adm = r.json()["token"]
    assert cliente.post("/api/usuarios", json={"dni": "1234567"}, headers=cab(adm)).status_code == 422
    r = cliente.post("/api/usuarios", json={"dni": "12345678"}, headers=cab(adm))
    assert r.status_code == 201 and r.json()["debe_cambiar_clave"]
    assert cliente.post("/api/usuarios", json={"dni": "12345678"}, headers=cab(adm)).status_code == 409
    # Primer ingreso: usuario y clave = DNI, obligado a cambiar
    r = login("12345678", "12345678")
    assert r.status_code == 200 and r.json()["debe_cambiar_clave"]
    u = r.json()["token"]
    assert cliente.get("/api/usuarios", headers=cab(u)).status_code == 403
    igual = {"clave_actual": "12345678", "clave_nueva": "12345678"}
    assert cliente.post("/api/auth/cambiar-clave", json=igual, headers=cab(u)).status_code == 400
    r = cliente.post("/api/auth/cambiar-clave", json={"clave_actual": "12345678", "clave_nueva": "Dengue2026"}, headers=cab(u))
    assert r.status_code == 200 and not r.json()["debe_cambiar_clave"]
    assert cliente.get("/api/usuarios", headers=cab(r.json()["token"])).status_code == 403  # no es admin
    assert login("12345678", "12345678").status_code == 401
    assert login("12345678", "Dengue2026").status_code == 200
    # Reseteo por el administrador
    assert cliente.post("/api/usuarios/12345678/resetear-clave", headers=cab(adm)).status_code == 200
    r = login("12345678", "12345678")
    assert r.status_code == 200 and r.json()["debe_cambiar_clave"]
    # Desactivación
    assert cliente.patch("/api/usuarios/12345678/estado", json={"activo": False}, headers=cab(adm)).status_code == 200
    assert login("12345678", "12345678").status_code == 403
    assert cliente.patch("/api/usuarios/admin/estado", json={"activo": False}, headers=cab(adm)).status_code == 400


def test_bloqueo_por_intentos():
    for _ in range(5):
        assert login("admin", "x").status_code == 401
    assert login("admin", "geresa2026").status_code == 423


def test_buzon_de_sugerencias():
    anon = cliente.post("/api/sugerencias", json={"texto": "Falta un campo en el plan"})
    assert anon.status_code == 401
    adm = token_admin()
    cliente.post("/api/usuarios", json={"dni": "12345678"}, headers=cab(adm))
    cliente.post("/api/auth/cambiar-clave",
                 json={"clave_actual": "12345678", "clave_nueva": "Dengue2026"},
                 headers=cab(login("12345678", "12345678").json()["token"]))
    usuario = login("12345678", "Dengue2026").json()["token"]
    assert cliente.post("/api/sugerencias", json={"texto": "   corta   ", "vista": "DATOS"}, headers=cab(usuario)).status_code == 422
    assert cliente.post("/api/sugerencias", json={"texto": "Falta un dato en esta pantalla", "vista": "OTRA"}, headers=cab(usuario)).status_code == 422
    r = cliente.post("/api/sugerencias", json={"texto": "  Agregar  el  peso  ideal  en  niños  ", "vista": "MANEJO"}, headers=cab(usuario))
    assert r.status_code == 201
    cuerpo = r.json()
    assert cuerpo["usuario"] == "12345678" and cuerpo["vista"] == "MANEJO"
    assert cuerpo["texto"] == "Agregar el peso ideal en niños" and not cuerpo["leida"]
    assert cliente.get("/api/sugerencias", headers=cab(usuario)).status_code == 403
    lista = cliente.get("/api/sugerencias", headers=cab(adm))
    assert lista.status_code == 200 and len(lista.json()) == 1
    assert cliente.get("/api/sugerencias", params={"desde": "2099-01-01"}, headers=cab(adm)).json() == []
    r = cliente.patch(f"/api/sugerencias/{cuerpo['id']}/lectura", json={"leida": True}, headers=cab(adm))
    assert r.status_code == 200 and r.json()["leida"]
    assert cliente.patch("/api/sugerencias/999/lectura", json={"leida": True}, headers=cab(adm)).status_code == 404


def test_queda_al_menos_un_admin_activo():
    adm = token_admin()
    cliente.post("/api/usuarios", json={"dni": "87654321", "rol": "ADMIN"}, headers=cab(adm))
    # Con dos administradores activos se puede desactivar al segundo…
    assert cliente.patch("/api/usuarios/87654321/estado", json={"activo": False}, headers=cab(adm)).status_code == 200
    lista = cliente.get("/api/usuarios", headers=cab(adm)).json()
    assert {c["usuario"]: c["activo"] for c in lista} == {"admin": True, "87654321": False}
    assert cliente.post("/api/usuarios/99999999/resetear-clave", headers=cab(adm)).status_code == 404
