"""Base de demostración para grabar el video: una copia de la base local con usuarios de ejemplo.

    cd backend
    set -x DATABASE_URL (string replace /aroma_inventory /aroma_demo (grep ^DATABASE_URL= .env | cut -d= -f2-))
    python ../frontend/e2e/prepare_demo_db.py

1. Copia aroma_inventory en aroma_demo (CREATE DATABASE … TEMPLATE). La original no cambia;
   para copiarla, nada puede estar conectado a ella: detén el backend de desarrollo antes.
2. Aplica las migraciones pendientes en la copia.
3. En la copia, cambia los usuarios por personas de ejemplo (sin nombres ni correos reales)
   y les pone la misma contraseña de demostración. Agrega un operador si no hay.
"""

import os
import subprocess
import sys
from pathlib import Path

from sqlalchemy import create_engine, select, text
from sqlalchemy.engine import make_url

BACKEND = Path(__file__).resolve().parents[2] / "backend"
SOURCE = os.environ.get("DEMO_SOURCE_DB", "aroma_inventory")
PASSWORD = os.environ.get("DEMO_PASSWORD", "Demo-Aroma-2026")
DEMO_USERS = {
    "Coordinator": ("coordinador", "María Torres", "coordinador.demo@example.com"),
    "Operator": ("operador", "Carlos Andrade", "operador.demo@example.com"),
    "Read-only": ("lectura", "Andrés Castro", "lectura.demo@example.com"),
    "Support": ("soporte", "Equipo de soporte", "soporte.demo@example.com"),
}


def copy_database(url: str) -> None:
    target = make_url(url)
    if not (target.database or "").endswith("_demo"):
        sys.exit("La base de demostración debe terminar en _demo: no se tocó nada.")
    admin = create_engine(target.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin.connect() as conn:
        conn.execute(text(f'DROP DATABASE IF EXISTS "{target.database}"'))
        conn.execute(text(f'CREATE DATABASE "{target.database}" TEMPLATE "{SOURCE}"'))
    admin.dispose()


def demo_users() -> None:
    sys.path.insert(0, str(BACKEND))
    from app.database import SessionLocal
    from app.models.login_attempt import LoginAttempt
    from app.models.user import User
    from app.security.password import hash_password

    password_hash = hash_password(PASSWORD)
    with SessionLocal() as db:
        seen = {}
        for user in db.scalars(select(User).order_by(User.id)).all():
            n = seen[user.role] = seen.get(user.role, 0) + 1
            username, full_name, email = DEMO_USERS.get(user.role, ("usuario", "Persona Demo", "usuario.demo@example.com"))
            if n > 1:
                username, email = f"{username}{n}", email.replace(".demo@", f"{n}.demo@")
            user.username, user.full_name, user.email = username, full_name, email
            user.password_hash, user.must_change_password, user.is_active = password_hash, False, True
        if "Operator" not in seen:
            username, full_name, email = DEMO_USERS["Operator"]
            db.add(User(username=username, full_name=full_name, email=email, role="Operator", is_active=True,
                        password_hash=password_hash, must_change_password=False, auth_provider="local"))
        db.execute(LoginAttempt.__table__.delete())
        db.commit()


if __name__ == "__main__":
    url = os.environ["DATABASE_URL"]
    copy_database(url)
    subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=BACKEND, check=True, stdout=subprocess.DEVNULL)
    demo_users()
    print("Base de demostración lista. Usuarios: coordinador.demo@example.com, operador.demo@example.com,")
    print("lectura.demo@example.com y soporte.demo@example.com (contraseña en DEMO_PASSWORD).")
