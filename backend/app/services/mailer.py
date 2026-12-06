"""Envío de correos. Se elige con EMAIL_BACKEND (ver backend/.env.example):

- gmail_script: un Google Apps Script publicado con la cuenta de Gmail del proyecto
  (docs/operacion/correo-gmail.md). Es la que se usa en Render, porque el plan gratuito
  bloquea los puertos SMTP (25, 465 y 587). Necesita GMAIL_SCRIPT_URL y GMAIL_SCRIPT_SECRET.
- brevo: API HTTP de Brevo. Necesita BREVO_API_KEY y EMAIL_FROM.
- smtp: servidor SMTP (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD). Para un plan pagado
  o un servidor propio.
- console: solo desarrollo. Escribe el correo completo en la terminal en vez de enviarlo.
- Sin configurar: no envía nada y lo deja en el registro, sin el contenido.

Nunca lanza errores: quien lo llama responde igual al usuario. Si falla, queda en el registro.
"""

import json
import logging
import os
import smtplib
import urllib.error
import urllib.request
from email.message import EmailMessage
from email.utils import formataddr, parseaddr

logger = logging.getLogger(__name__)

BREVO_URL = "https://api.brevo.com/v3/smtp/email"
TIMEOUT_SECONDS = 10


def _sender() -> tuple[str, str]:
    """(nombre, correo) de EMAIL_FROM, por ejemplo «Bodega Aroma Cacao <bodega@ejemplo.com>»."""
    name, address = parseaddr(os.getenv("EMAIL_FROM", ""))
    return name or "Bodega de mantenimiento", address


def is_configured() -> bool:
    """Si hay con qué enviar. Sin esto, «¿Olvidaste la contraseña?» no toca ninguna contraseña."""
    backend = os.getenv("EMAIL_BACKEND", "").strip().lower()
    if backend == "gmail_script":
        return bool(os.getenv("GMAIL_SCRIPT_URL") and os.getenv("GMAIL_SCRIPT_SECRET"))
    if backend == "brevo":
        return bool(os.getenv("BREVO_API_KEY") and _sender()[1])
    if backend == "smtp":
        return bool(os.getenv("SMTP_HOST") and _sender()[1])
    return backend == "console"


def send_email(to: str, to_name: str, subject: str, text: str, html: str) -> bool:
    """Envía un correo. Devuelve True si el proveedor lo aceptó."""
    backend = os.getenv("EMAIL_BACKEND", "").strip().lower()
    try:
        if backend == "gmail_script":
            return _send_gmail_script(to, to_name, subject, text, html)
        if backend == "brevo":
            return _send_brevo(to, to_name, subject, text, html)
        if backend == "smtp":
            return _send_smtp(to, to_name, subject, text, html)
        if backend == "console":
            # El texto incluye la contraseña: el filtro de registros la taparía, por eso va a la salida estándar
            print(f"\n--- Correo (EMAIL_BACKEND=console) ---\nPara: {to_name} <{to}>\nAsunto: {subject}\n\n{text}\n---\n", flush=True)
            return True
        logger.warning("EMAIL_BACKEND no está configurado: no se envió el correo «%s»", subject)
        return False
    except Exception:
        logger.exception("No se pudo enviar el correo «%s» con %s", subject, backend)
        return False


def _send_gmail_script(to: str, to_name: str, subject: str, text: str, html: str) -> bool:
    url = os.getenv("GMAIL_SCRIPT_URL")
    secret = os.getenv("GMAIL_SCRIPT_SECRET")
    if not url or not secret:
        logger.error("Faltan GMAIL_SCRIPT_URL o GMAIL_SCRIPT_SECRET: no se envió el correo «%s»", subject)
        return False
    body = {
        "secret": secret,
        "to": to,
        "sender_name": _sender()[0],
        "subject": subject,
        "text": text,
        "html": html,
    }
    request = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    # Google responde con una redirección a la respuesta del script; urllib la sigue sola
    with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
        answer = json.loads(response.read().decode("utf-8") or "{}")
    if answer.get("ok"):
        return True
    logger.error("El script de Gmail no envió el correo «%s»: %s", subject, str(answer.get("error"))[:300])
    return False


def _send_brevo(to: str, to_name: str, subject: str, text: str, html: str) -> bool:
    api_key = os.getenv("BREVO_API_KEY")
    sender_name, sender_email = _sender()
    if not api_key or not sender_email:
        logger.error("Faltan BREVO_API_KEY o EMAIL_FROM: no se envió el correo «%s»", subject)
        return False
    body = {
        "sender": {"name": sender_name, "email": sender_email},
        "to": [{"email": to, "name": to_name}],
        "subject": subject,
        "textContent": text,
        "htmlContent": html,
    }
    request = urllib.request.Request(
        BREVO_URL,
        data=json.dumps(body).encode("utf-8"),
        headers={"api-key": api_key, "Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            return 200 <= response.status < 300
    except urllib.error.HTTPError as error:
        # Brevo explica el motivo en el cuerpo (remitente sin verificar, clave inválida...)
        detail = error.read().decode("utf-8", "replace")[:300]
        logger.error("Brevo rechazó el correo «%s»: %s %s", subject, error.code, detail)
        return False


def _send_smtp(to: str, to_name: str, subject: str, text: str, html: str) -> bool:
    host = os.getenv("SMTP_HOST")
    sender_name, sender_email = _sender()
    if not host or not sender_email:
        logger.error("Faltan SMTP_HOST o EMAIL_FROM: no se envió el correo «%s»", subject)
        return False
    message = EmailMessage()
    message["From"] = formataddr((sender_name, sender_email))
    message["To"] = formataddr((to_name, to))
    message["Subject"] = subject
    message.set_content(text)
    message.add_alternative(html, subtype="html")

    port = int(os.getenv("SMTP_PORT", "587"))
    user = os.getenv("SMTP_USER")
    password = os.getenv("SMTP_PASSWORD")
    if port == 465:
        server = smtplib.SMTP_SSL(host, port, timeout=TIMEOUT_SECONDS)
    else:
        server = smtplib.SMTP(host, port, timeout=TIMEOUT_SECONDS)
    with server:
        if port != 465:
            server.starttls()
        if user and password:
            server.login(user, password)
        server.send_message(message)
    return True
