"""Contraseñas que escribe el sistema y no la persona (pedido del profesor, 2026-12-01).

- «¿Olvidaste la contraseña?»: la persona escribe su correo y el sistema le envía una
  contraseña nueva. Reemplaza a la anterior en ese momento.
- Reseteo del coordinador (o soporte), como respaldo: contraseña temporal y enlace.

En los dos casos must_change_password queda en True y, al entrar, el sistema obliga a
elegir una propia, que la deja en False. Se guarda solo el hash Argon2id.
"""

import html
import os
import secrets
from datetime import datetime, timedelta

from sqlalchemy import update
from sqlalchemy.orm import Session

from app.models.password_reset_token import PasswordResetToken
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.security.password import hash_password
from app.services.login_limit import clear_attempts

# Sin 0/O, 1/I/L ni 5/S: se copia a mano sin confundirse
ALPHABET = "ABCDEFGHJKMNPQRTUVWXYZ2346789"

# Como máximo un correo cada 2 minutos por cuenta: nadie puede llenar la bandeja de otro
EMAIL_COOLDOWN = timedelta(minutes=2)


def _random(n: int) -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(n))


def temporary_password() -> str:
    """10 caracteres legibles, con un guion para dictarla en dos partes."""
    return f"{_random(5)}-{_random(5)}"


def set_own_password(user: User, password: str) -> None:
    """La persona eligió su contraseña: deja de estar obligada a cambiarla. No hace commit."""
    user.password_hash = hash_password(password)
    user.must_change_password = False


def can_email_password(user: User, now: datetime) -> bool:
    return user.password_emailed_at is None or user.password_emailed_at + EMAIL_COOLDOWN <= now


def replace_with_emailed_password(db: Session, user: User, now: datetime) -> str:
    """Fija una contraseña nueva que se enviará por correo. Devuelve el texto en claro. No hace commit.

    La anterior deja de servir, se cierran sus sesiones y se anulan los enlaces pendientes.
    """
    password = temporary_password()
    user.password_hash = hash_password(password)
    user.must_change_password = True
    user.password_emailed_at = now
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    db.execute(
        update(PasswordResetToken)
        .where(PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None))
        .values(used_at=now)
    )
    # Si estaba bloqueado por intentos fallidos, puede entrar de inmediato con la nueva
    clear_attempts(db, user.email)
    return password


def emailed_password_message(full_name: str, company: str, password: str) -> tuple[str, str, str]:
    """(asunto, texto, html) del correo con la contraseña nueva."""
    app_url = os.getenv("APP_URL", "").rstrip("/")
    login_url = f"{app_url}/login" if app_url else ""
    subject = f"Tu contraseña nueva de la bodega de {company}"

    text = (
        f"Hola, {full_name}:\n\n"
        f"Pediste recuperar tu contraseña de la bodega de {company.rstrip('.')}. Tu contraseña nueva es:\n\n"
        f"    {password}\n\n"
        "La anterior ya no sirve. Entra con esta y el sistema te pedirá que elijas una propia.\n"
        + (f"\nInicia sesión aquí: {login_url}\n" if login_url else "")
        + "\nSi no lo pediste tú, entra con esta contraseña y cámbiala, y avísale al coordinador.\n"
    )

    name, place, secret = html.escape(full_name), html.escape(company), html.escape(password)
    button = (
        f'<p><a href="{html.escape(login_url)}" style="display:inline-block;padding:10px 18px;'
        'background:#5a3e2b;color:#fff;border-radius:6px;text-decoration:none">Iniciar sesión</a></p>'
        if login_url else ""
    )
    body = (
        '<div style="font-family:Arial,sans-serif;font-size:15px;color:#2b211a;max-width:520px">'
        f"<p>Hola, {name}:</p>"
        f"<p>Pediste recuperar tu contraseña de la bodega de {place.rstrip('.')}. Tu contraseña nueva es:</p>"
        # Los clientes de correo quitan el JavaScript, así que no puede haber un botón «Copiar».
        # user-select:all hace que un clic o toque seleccione la contraseña entera (con el guion).
        f'<p style="font-family:monospace;font-size:22px;letter-spacing:2px;background:#f4ede6;'
        'padding:12px 16px;border-radius:6px;display:inline-block;'
        f'user-select:all;-webkit-user-select:all">{secret}</p>'
        '<p style="color:#6b5a4d;font-size:13px;margin-top:0">Para copiarla, toca o haz clic sobre '
        "ella (queda seleccionada completa) y elige «Copiar».</p>"
        "<p>La anterior ya no sirve. Entra con esta y el sistema te pedirá que elijas una propia.</p>"
        f"{button}"
        '<p style="color:#6b5a4d;font-size:13px">Si no lo pediste tú, entra con esta contraseña y '
        "cámbiala, y avísale al coordinador.</p></div>"
    )
    return subject, text, body
