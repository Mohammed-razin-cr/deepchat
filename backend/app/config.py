import os
import secrets
from pathlib import Path
from pydantic_settings import BaseSettings


BASE_DIR = Path(__file__).resolve().parent.parent
STORAGE_DIR = BASE_DIR / "storage"
UPLOADS_DIR = STORAGE_DIR / "uploads"
AVATARS_DIR = STORAGE_DIR / "avatars"
LOGOS_DIR = STORAGE_DIR / "logos"
DB_PATH = STORAGE_DIR / "deepchat.db"
SECRET_KEY_FILE = STORAGE_DIR / "secret_key.txt"
VAPID_FILE = STORAGE_DIR / "vapid.json"

for d in (STORAGE_DIR, UPLOADS_DIR, AVATARS_DIR, LOGOS_DIR):
    d.mkdir(parents=True, exist_ok=True)


def _load_or_create_secret() -> str:
    env_secret = os.environ.get("SECRET_KEY_BASE", "").strip()
    if env_secret:
        return env_secret
    if SECRET_KEY_FILE.exists():
        stored = SECRET_KEY_FILE.read_text(encoding="utf-8").strip()
        if stored:
            return stored
    generated = secrets.token_urlsafe(48)
    SECRET_KEY_FILE.write_text(generated, encoding="utf-8")
    try:
        os.chmod(SECRET_KEY_FILE, 0o600)
    except OSError:
        pass
    return generated


def normalize_database_url(raw_url: str | None) -> str:
    url = (raw_url or "").strip()
    if not url:
        return f"sqlite:///{DB_PATH.as_posix()}"
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


class Settings(BaseSettings):
    app_name: str = "DeepChat"
    secret_key: str = _load_or_create_secret()
    database_url: str = normalize_database_url(os.environ.get("DATABASE_URL"))
    session_cookie_name: str = "deepchat_session"
    session_max_age: int = 60 * 60 * 24 * 30  # 30 days


settings = Settings()
