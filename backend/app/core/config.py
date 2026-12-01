import os
from pydantic_settings import BaseSettings
from datetime import timedelta

BACKEND_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

class Settings(BaseSettings):
    # App
    APP_NAME: str = "Toneleros API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    
    # Database & Storage
    DATABASE_URL: str = "sqlite:///./toneleros.db"
    UPLOAD_DIR: str = ""
    APP_TIMEZONE: str = "Europe/Madrid"

    # Web Push (VAPID) - opcional; si se dejan vacías se autogeneran y persisten en /data/vapid_keys.json
    VAPID_PUBLIC_KEY: str = ""
    VAPID_PRIVATE_KEY: str = ""
    VAPID_CLAIM_EMAIL: str = "mailto:admin@toneleros.in"
    
    # Security
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 43200  # 30 días para mantener sesión en móvil/PWA
    
    # CORS
    ALLOWED_ORIGINS: list = ["*"] # En producción en Hostinger, puedes restringirlo en el .env
    
    class Config:
        env_file = ".env"

settings = Settings()


def get_upload_dir(subdir: str = "") -> str:
    """Devuelve la ruta absoluta persistente de uploads y garantiza que exista."""
    base = settings.UPLOAD_DIR.strip() if settings.UPLOAD_DIR else os.path.join(BACKEND_ROOT, "uploads")
    target = os.path.join(base, subdir) if subdir else base
    os.makedirs(target, exist_ok=True)
    return target


def get_data_dir() -> str:
    """Devuelve el directorio persistente de datos (donde vive SQLite /data en Docker o backend/ en local)."""
    db_url = settings.DATABASE_URL
    if db_url.startswith("sqlite:///"):
        db_path = db_url[len("sqlite:///"):]
        parent = os.path.dirname(os.path.abspath(db_path))
        if parent:
            os.makedirs(parent, exist_ok=True)
            return parent
    return BACKEND_ROOT
