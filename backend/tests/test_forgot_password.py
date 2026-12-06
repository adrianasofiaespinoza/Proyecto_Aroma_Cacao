"""Recuperar la contraseña por correo y reseteo del coordinador (pedido del profesor, 2026-12-01).

- «¿Olvidaste la contraseña?»: llega una contraseña nueva al correo, reemplaza a la anterior
  en ese momento y al entrar hay que elegir una propia (must_change_password).
- El coordinador (o soporte) resetea como respaldo: contraseña temporal y enlace, a la vez.
"""

import re
import uuid
from datetime import timedelta

import pytest

from app.models.user import User
from app.services import mailer
from app.services.recovery import EMAIL_COOLDOWN
from tests.test_password_reset import as_coordinator, bearer, login


@pytest.fixture
def outbox(monkeypatch):
    """Los correos que se habrían enviado."""
    sent = []

    def fake_send(to, to_name, subject, text, html):
        sent.append({"to": to, "subject": subject, "text": text, "html": html})
        return True

    monkeypatch.setenv("EMAIL_BACKEND", "console")
    monkeypatch.setattr(mailer, "send_email", fake_send)
    return sent


def forgot(client, email):
    return client.post("/auth/forgot-password", json={"email": email})


def password_in(mail) -> str:
    return re.search(r"\b[A-Z0-9]{5}-[A-Z0-9]{5}\b", mail["text"]).group(0)


def test_forgot_password_emails_a_new_one_that_replaces_the_old(auth_client, make_user, outbox, session):
    user, old = make_user("Operator")
    old_refresh = login(auth_client, user.email, old).json()["refresh_token"]

    res = forgot(auth_client, user.email)
    assert res.status_code == 202
    assert len(outbox) == 1 and outbox[0]["to"] == user.email
    new = password_in(outbox[0])
    assert new in outbox[0]["html"]

    # La anterior deja de servir en ese momento y se cierran las sesiones
    assert login(auth_client, user.email, old).status_code == 401
    assert auth_client.post("/auth/refresh", json={"refresh_token": old_refresh}).status_code == 401
    session.refresh(user)
    assert user.must_change_password is True
    assert new not in user.password_hash


def test_emailed_password_forces_a_change_and_the_flag_loops(auth_client, make_user, outbox):
    user, _ = make_user("Operator")
    forgot(auth_client, user.email)
    emailed = password_in(outbox[0])

    # Entra con la del correo, pero solo puede cambiarla
    h = bearer(login(auth_client, user.email, emailed).json()["access_token"])
    assert auth_client.get("/users/me", headers=h).json()["must_change_password"] is True
    assert auth_client.get("/products", headers=h).json()["detail"] == "Password change required"

    changed = auth_client.post("/users/me/password", headers=h, json={"current_password": emailed, "new_password": "MiPropia12345"})
    assert changed.status_code == 200
    h = bearer(login(auth_client, user.email, "MiPropia12345").json()["access_token"])
    assert auth_client.get("/users/me", headers=h).json()["must_change_password"] is False
    assert auth_client.get("/products", headers=h).status_code == 200
    assert login(auth_client, user.email, emailed).status_code == 401


def test_same_answer_for_unknown_inactive_and_real_email(auth_client, make_user, outbox):
    real, _ = make_user("Operator")
    inactive, inactive_password = make_user("Operator", is_active=False)
    unknown = f"nadie_{uuid.uuid4().hex[:6]}@example.com"

    answers = [forgot(auth_client, email) for email in (real.email, inactive.email, unknown)]
    assert {a.status_code for a in answers} == {202}
    assert answers[0].json() == answers[1].json() == answers[2].json()
    # Solo se envía a la cuenta activa, y la inactiva conserva su contraseña
    assert [m["to"] for m in outbox] == [real.email]
    assert login(auth_client, inactive.email, inactive_password).status_code == 403


def test_one_email_every_two_minutes(auth_client, make_user, outbox, session):
    user, _ = make_user("Operator")
    forgot(auth_client, user.email)
    first = password_in(outbox[0])
    # El segundo pedido no envía nada ni cambia la contraseña
    assert forgot(auth_client, user.email).status_code == 202
    assert len(outbox) == 1
    assert login(auth_client, user.email, first).status_code == 200

    session.refresh(user)
    user.password_emailed_at -= EMAIL_COOLDOWN + timedelta(seconds=1)
    session.commit()
    forgot(auth_client, user.email)
    assert len(outbox) == 2 and password_in(outbox[1]) != first


def test_forgot_password_unlocks_and_cancels_pending_links(auth_client, make_user, outbox):
    _, headers = as_coordinator(auth_client, make_user)
    user, _ = make_user("Operator")
    token = auth_client.post(f"/users/{user.id}/password-reset", headers=headers).json()["token"]
    for _ in range(5):
        login(auth_client, user.email, "mala-clave")
    assert login(auth_client, user.email, "mala-clave").status_code == 429

    forgot(auth_client, user.email)
    assert auth_client.get(f"/auth/password-reset/{token}").status_code == 404
    assert login(auth_client, user.email, password_in(outbox[0])).status_code == 200


def test_without_email_configured_nothing_changes(auth_client, make_user, monkeypatch):
    monkeypatch.delenv("EMAIL_BACKEND", raising=False)
    user, password = make_user("Coordinator")
    res = forgot(auth_client, user.email)
    assert res.status_code == 503
    assert res.json()["detail"] == "Password recovery by email is not available"
    # La contraseña de siempre sigue sirviendo
    assert login(auth_client, user.email, password).status_code == 200


def test_if_the_email_fails_the_old_password_still_works(auth_client, make_user, monkeypatch, session):
    monkeypatch.setenv("EMAIL_BACKEND", "console")
    monkeypatch.setattr(mailer, "send_email", lambda *a: False)
    user, password = make_user("Coordinator")
    assert forgot(auth_client, user.email).status_code == 202
    assert login(auth_client, user.email, password).status_code == 200
    session.refresh(user)
    assert user.must_change_password is False and user.password_emailed_at is None


def test_old_recovery_routes_are_gone(auth_client, make_user):
    user, password = make_user("Operator")
    h = bearer(login(auth_client, user.email, password).json()["access_token"])
    assert auth_client.post("/users/me/recovery-code", headers=h, json={"current_password": password}).status_code in (404, 405)
    assert auth_client.post("/auth/recover", json={"email": user.email}).status_code in (404, 405)
    res = auth_client.post("/users/me/password", headers=h, json={"current_password": password, "new_password": "Cambio123456"})
    assert res.json() == {"message": "Password updated"}


# ------------------------------------------------------------
# Reseteo por el coordinador: temporal de un solo ingreso + enlace
# ------------------------------------------------------------

def test_reset_gives_temporary_password_for_one_login(auth_client, make_user):
    _, headers = as_coordinator(auth_client, make_user)
    user, old = make_user("Operator")
    old_refresh = login(auth_client, user.email, old).json()["refresh_token"]

    res = auth_client.post(f"/users/{user.id}/password-reset", headers=headers)
    assert res.status_code == 201
    temporary = res.json()["temporary_password"]
    assert len(temporary) == 11 and res.json()["token"]

    assert login(auth_client, user.email, old).status_code == 401
    assert auth_client.post("/auth/refresh", json={"refresh_token": old_refresh}).status_code == 401

    h = bearer(login(auth_client, user.email, temporary).json()["access_token"])
    assert auth_client.get("/products", headers=h).json()["detail"] == "Password change required"
    changed = auth_client.post("/users/me/password", headers=h, json={"current_password": temporary, "new_password": "Propia123456"})
    assert changed.status_code == 200
    assert login(auth_client, user.email, temporary).status_code == 401
    assert login(auth_client, user.email, "Propia123456").status_code == 200


def test_link_from_reset_also_works(auth_client, make_user):
    _, headers = as_coordinator(auth_client, make_user)
    user, _ = make_user("Operator")
    res = auth_client.post(f"/users/{user.id}/password-reset", headers=headers).json()
    done = auth_client.post("/auth/password-reset", json={"token": res["token"], "new_password": "PorEnlace1234"})
    assert done.status_code == 200
    assert login(auth_client, user.email, res["temporary_password"]).status_code == 401
    me = auth_client.get("/users/me", headers=bearer(login(auth_client, user.email, "PorEnlace1234").json()["access_token"]))
    assert me.json()["must_change_password"] is False


def test_email_message_escapes_html(monkeypatch):
    from app.services.recovery import emailed_password_message

    monkeypatch.setenv("APP_URL", "https://bodega.example.com/")
    subject, text, html = emailed_password_message("<b>Ana</b>", "Aroma & Cacao", "ABCDE-FGHJK")
    assert "Aroma & Cacao" in subject
    assert "https://bodega.example.com/login" in text and "ABCDE-FGHJK" in text
    assert "&lt;b&gt;Ana&lt;/b&gt;" in html and "Aroma &amp; Cacao" in html


# ------------------------------------------------------------
# Envío por Google Apps Script (docs/operacion/correo-gmail.md)
# ------------------------------------------------------------

class FakeResponse:
    def __init__(self, body):
        self.body = body

    def read(self):
        return self.body

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


def test_gmail_script_sends_with_the_secret(monkeypatch):
    import json

    calls = []

    def fake_urlopen(request, timeout):
        calls.append(json.loads(request.data))
        return FakeResponse(b'{"ok": true}')

    monkeypatch.setenv("EMAIL_BACKEND", "gmail_script")
    monkeypatch.setenv("GMAIL_SCRIPT_URL", "https://script.google.com/macros/s/x/exec")
    monkeypatch.setenv("GMAIL_SCRIPT_SECRET", "clave-de-prueba")
    monkeypatch.setenv("EMAIL_FROM", "Bodega Aroma Cacao <x@example.com>")
    monkeypatch.setattr(mailer.urllib.request, "urlopen", fake_urlopen)

    assert mailer.send_email("ana@example.com", "Ana", "Asunto", "texto", "<p>html</p>") is True
    assert calls[0]["secret"] == "clave-de-prueba"
    assert calls[0]["to"] == "ana@example.com" and calls[0]["sender_name"] == "Bodega Aroma Cacao"


def test_gmail_script_error_returns_false(monkeypatch):
    monkeypatch.setenv("EMAIL_BACKEND", "gmail_script")
    monkeypatch.setenv("GMAIL_SCRIPT_URL", "https://script.google.com/macros/s/x/exec")
    monkeypatch.setenv("GMAIL_SCRIPT_SECRET", "mala")
    monkeypatch.setattr(mailer.urllib.request, "urlopen", lambda request, timeout: FakeResponse(b'{"ok": false, "error": "clave incorrecta"}'))
    assert mailer.send_email("ana@example.com", "Ana", "Asunto", "texto", "<p>html</p>") is False
    monkeypatch.delenv("GMAIL_SCRIPT_SECRET")
    assert mailer.send_email("ana@example.com", "Ana", "Asunto", "texto", "<p>html</p>") is False
