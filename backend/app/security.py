from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from .config import get_settings

ALG = "HS256"


def hash_clave(clave: str) -> str:
    return bcrypt.hashpw(clave.encode(), bcrypt.gensalt(get_settings().bcrypt_rounds)).decode("ascii")


def requiere_rehash(hashed: str) -> bool:
    """True si la clave guardada usa un costo distinto del configurado (se actualiza al ingresar)."""
    try:
        return int(hashed.split("$")[2]) != get_settings().bcrypt_rounds
    except (IndexError, ValueError):
        return False


def verificar_clave(clave: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(clave.encode(), hashed.encode("ascii"))
    except ValueError:
        return False


def crear_token(usuario: str, rol: str, debe_cambiar: bool) -> str:
    s = get_settings()
    emitido = datetime.now(timezone.utc)
    payload = {
        "sub": usuario,
        "rol": rol,
        "chg": debe_cambiar,
        "iat": emitido,
        "exp": emitido + timedelta(minutes=s.jwt_minutos),
    }
    return jwt.encode(payload, s.jwt_secret, algorithm=ALG)


def leer_token(token: str) -> dict:
    return jwt.decode(token, get_settings().jwt_secret, algorithms=[ALG])


def validar_clave_nueva(clave: str, usuario: str) -> str | None:
    """Devuelve el motivo del rechazo o None si la clave es aceptable."""
    minimo = get_settings().clave_min
    if len(clave) < minimo:
        return f"La nueva clave debe tener al menos {minimo} caracteres."
    if clave == usuario:
        return "La nueva clave no puede ser igual al usuario (DNI)."
    if not any(c.isdigit() for c in clave) or not any(c.isalpha() for c in clave):
        return "La nueva clave debe combinar letras y números."
    return None
