"""Base de datos de las pruebas End-to-End: se recrea vacía antes de cada ejecución.

Lo llama playwright.config.ts antes de levantar el backend. Usa DATABASE_URL, que el
config ya apunta a una base terminada en «_e2e»: nunca toca la base de trabajo.

1. Borra y crea la base (la anterior se descarta: cada ejecución empieza igual).
2. Aplica todas las migraciones (alembic upgrade head), igual que en Render.
3. Crea los usuarios de demostración, uno por rol, sin cambio de contraseña pendiente.
"""

import os
import subprocess
import sys
from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

BACKEND = Path(__file__).resolve().parents[2] / "backend"
PASSWORD = os.environ.get("E2E_PASSWORD", "E2e-Demo-2026")
USERS = [
    ("coordinador", "Coordinadora Demo", "coordinador.demo@example.com", "Coordinator"),
    ("operador", "Operador Demo", "operador.demo@example.com", "Operator"),
    ("lectura", "Consulta Demo", "lectura.demo@example.com", "Read-only"),
]


def recreate_database(url: str) -> None:
    target = make_url(url)
    if not (target.database or "").endswith("_e2e"):
        sys.exit("La base de las pruebas E2E debe terminar en _e2e: no se tocó nada.")
    admin = create_engine(target.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin.connect() as conn:
        conn.execute(
            text("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = :db AND pid <> pg_backend_pid()"),
            {"db": target.database},
        )
        conn.execute(text(f'DROP DATABASE IF EXISTS "{target.database}"'))
        conn.execute(text(f'CREATE DATABASE "{target.database}"'))
    admin.dispose()


def migrate() -> None:
    subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=BACKEND, check=True,
                   stdout=subprocess.DEVNULL)


def seed() -> None:
    sys.path.insert(0, str(BACKEND))
    from app.database import SessionLocal
    from app.models.user import User
    from app.security.password import hash_password

    with SessionLocal() as db:
        password_hash = hash_password(PASSWORD)
        for username, full_name, email, role in USERS:
            db.add(User(username=username, full_name=full_name, email=email, role=role, is_active=True,
                        password_hash=password_hash, must_change_password=False, auth_provider="local"))
        db.commit()


if __name__ == "__main__":
    url = os.environ["DATABASE_URL"]
    recreate_database(url)
    migrate()
    seed()
    print("Base E2E lista: migraciones aplicadas y 3 usuarios de demostración.")
