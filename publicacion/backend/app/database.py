from sqlalchemy import create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import get_settings


def _crear_motor():
    s = get_settings()
    url = make_url(s.database_url)
    opciones: dict = {"pool_pre_ping": True}
    en_memoria = url.drivername.startswith("sqlite") and url.database in (None, "", ":memory:")
    if not en_memoria:
        opciones.update(pool_size=s.db_pool, max_overflow=s.db_overflow, pool_timeout=s.db_pool_timeout)
    if url.drivername.startswith("sqlite"):
        # Solo desarrollo: espera hasta 30 s si otra escritura tiene la base tomada
        opciones["connect_args"] = {"check_same_thread": False, "timeout": 30}
    elif url.drivername.startswith("mssql"):
        opciones["fast_executemany"] = True
        # El controlador antiguo "SQL Server" responde HY104 (precisión 0)
        # al enlazar DATETIME2 y BIT. Sin setinputsizes el INSERT sí graba.
        opciones["use_setinputsizes"] = False

    motor = create_engine(url, **opciones)
    if url.drivername.startswith("sqlite") and not en_memoria:
        @event.listens_for(motor, "connect")
        def _modo_wal(conexion, _):
            conexion.execute("PRAGMA journal_mode=WAL")
    return motor


engine = _crear_motor()
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
