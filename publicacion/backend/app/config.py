from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./dengue_dev.db"
    jwt_secret: str = "solo-desarrollo-cambie-JWT_SECRET-en-el-archivo-env"
    jwt_minutos: int = 480
    cors_origins: str = "http://localhost:4200"
    max_intentos: int = 5
    minutos_bloqueo: int = 15
    clave_min: int = 8
    # Opcional: carpeta del frontend compilado (frontend/dist/frontend/browser) para servirlo desde el backend
    frontend_dir: str = ""
    # Conexiones por proceso: pool + overflow ≥ hilos de FastAPI (40 por defecto)
    db_pool: int = 20
    db_overflow: int = 20
    db_pool_timeout: int = 10
    # 10 = mínimo recomendado por OWASP; ~4 veces más rápido que 12
    bcrypt_rounds: int = 10

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
