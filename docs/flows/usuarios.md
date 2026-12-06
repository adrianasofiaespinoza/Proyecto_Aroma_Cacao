# Flujo de gestión de usuarios

## 1. Propósito y alcance

Permitir al `Coordinator` administrar las cuentas del sistema: listarlas, crearlas con un rol y una contraseña inicial, editar sus datos y rol, y activarlas o desactivarlas. El registro público se cerró en el Sprint 2: los usuarios solo los crea un `Coordinator`, y el primero de una base nueva se crea con `backend/app/create_coordinator.py`.

No existe un endpoint para restablecer contraseñas: se mantiene la herramienta local `backend/app/reset_password.py` (ver `contexto_proyecto.md`, sección C).

## 2. Permisos

| Operación | Endpoint | Roles |
|---|---|---|
| Usuario actual | `GET /users/me` | Cualquier usuario autenticado |
| Listar | `GET /users` | `Coordinator` (otros: `403`) |
| Crear | `POST /users` | `Coordinator` |
| Editar / activar / desactivar | `PUT /users/{id}` | `Coordinator` |

## 3. Reglas y validaciones

`POST /users` recibe `username` (1–50), `full_name` (1–100), `email` (formato válido, máximo 100), `password` (8–128), `role` (`Coordinator | Operator | Read-only`, por defecto `Operator`) y `is_active`.

- La contraseña se guarda solo como hash Argon2id y nunca aparece en la respuesta.
- `username` o `email` duplicados → `409`.
- `PUT /users/{id}` modifica `full_name`, `email`, `role` e `is_active`. El `username` no se puede editar.
- **Protección contra bloqueo:** un `Coordinator` no puede desactivarse ni quitarse el rol `Coordinator` a sí mismo (`400`).
- **Siempre al menos un `Coordinator` activo (Sprint 2):** antes de quitarle el rol o desactivar a un `Coordinator`, se bloquean las filas de los `Coordinators` activos (`SELECT ... FOR UPDATE`, en orden de id) y se responde `400` («At least one active Coordinator is required») si no quedaría ninguno. Así, si dos `Coordinators` intentan quitarse el rol el uno al otro al mismo tiempo, los cambios se aplican de uno en uno y el segundo se rechaza.
- **Cambio de contraseña propio (Sprint 2):** `POST /users/me/password`, para todos los roles. Ver `docs/authentication.md`, sección 7b.
- **Al desactivar** a un usuario se revocan todos sus refresh tokens activos. Sus tokens de acceso dejan de funcionar en la siguiente petición, porque `get_current_user` comprueba `is_active` (`403 Inactive user`).
- **Nadie conoce la contraseña de otra persona (2026-11-25, decisión de la usuaria):**
  - Un usuario creado por el `Coordinator`, el primer Coordinator creado por consola (`create_coordinator.py` o `install.py`) y uno restablecido con `reset_password.py` quedan con `must_change_password = true`. Las cuentas de soporte no, porque las crea su propia dueña. Hasta elegir la suya, el backend responde `403 Password change required` a todo excepto `/users/me` y `/users/me/password`. En la app ve solo la pantalla «Elige tu contraseña».
  - **Si alguien olvida su contraseña, la recupera por correo** (pedido del profesor, 2026-12-01; reemplaza al código de recuperación de la revisión `0008`):
    - En el login, **«¿Olvidaste la contraseña?»** (`/recuperar`) pide solo el correo (`POST /auth/forgot-password`, sin sesión, responde `202`).
    - El sistema genera una contraseña nueva (`ABCDE-FGHJK`, sin caracteres confusos) y **reemplaza a la anterior en ese momento** (decisión de la usuaria: quien la olvidó entra con la que llega al correo). Además, pone `must_change_password = true`, cierra sus sesiones, anula los enlaces pendientes y borra su bloqueo por intentos.
    - Le llega por correo (`services/mailer.py`, ver «Correo» abajo). Al entrar con ella ve solo «Elige tu contraseña»; al elegir la suya, `must_change_password` vuelve a `false`. Si la vuelve a olvidar, se repite el ciclo.
    - Responde lo mismo si el correo no existe o la cuenta está inactiva, y en esos casos no envía nada.
    - **La contraseña nueva se guarda solo si el correo salió** (2026-12-02: en Render el coordinador quedó sin poder entrar porque el correo todavía no estaba configurado). Si el envío falla, la anterior sigue sirviendo. Si el correo no está configurado (`EMAIL_BACKEND` vacío o incompleto), responde `503 Password recovery by email is not available` sin tocar nada, y la pantalla dice que la contraseña de siempre sigue sirviendo.
    - Como máximo **un correo cada 2 minutos por cuenta** (`users.password_emailed_at`, revisión `0009`): nadie puede llenar la bandeja de otro ni cambiarle la contraseña una y otra vez.
  - **Correo:** se elige con `EMAIL_BACKEND` en `backend/.env` (ver `backend/.env.example`):
    - `gmail_script` en Render: el plan gratuito de Render bloquea los puertos SMTP, así que el backend le pide el envío a un Google Apps Script publicado con el Gmail del proyecto (gratis, unos 100 correos al día, sin dominio propio). Necesita `GMAIL_SCRIPT_URL` y `GMAIL_SCRIPT_SECRET`. Pasos en `docs/operacion/correo-gmail.md` (decisión de la usuaria, 2026-12-01: Brevo pedía elegir un plan de pago).
    - `brevo`, con `BREVO_API_KEY` y `EMAIL_FROM` (remitente verificado), por si más adelante tienen cuenta.
    - `smtp` para un plan pagado o un servidor propio; `console` en desarrollo (muestra el correo en la terminal).
    - `APP_URL` (opcional) agrega al correo el botón «Iniciar sesión».
    - Sin configurar, no se envía nada y queda un aviso en el registro.
  - **Respaldo del coordinador:** si no puede recuperarla por correo, el `Coordinator` (o soporte) pulsa **Resetear contraseña** en **Usuarios** (`POST /users/{id}/password-reset`). La contraseña actual de la persona deja de servir, se cierran sus sesiones y se borra su bloqueo por intentos. El sistema entrega **a la vez** (decisión de la usuaria: el coordinador no elige):
    - una **contraseña temporal** de un solo ingreso, generada por el sistema: al entrar con ella debe elegir la suya (`must_change_password`);
    - un **enlace de un solo uso** (`/restablecer?token=…`, 24 horas) para elegirla sin escribir la temporal. Generar otro anula el anterior y se registra quién lo creó.

    La persona usa cualquiera de los dos. El `Coordinator` nunca conoce la contraseña final. Solo se guardan hashes.
  - No se resetean usuarios inactivos (`400`) ni cuentas de soporte (`404`).
  - Revisiones `0006` y `0009` (la `0009` borra `recovery_code_hash` de la `0008`); pruebas en `backend/tests/test_password_reset.py` y `backend/tests/test_forgot_password.py`.
- El campo "Cargo" de la maqueta se omitió por decisión de la usuaria: no existe en la tabla `users`.

## 4. Interfaz (`frontend/usuarios.html`)

`frontend/src/components/UsersPage.jsx`:

- Solo para `Coordinator`. Los demás roles ven un mensaje explicativo y no se llama a `GET /users`.
- Tabla con búsqueda (nombre, usuario, correo) y filtros por rol y estado. El usuario actual aparece marcado como "(usted)".
- Formulario de creación y edición. Al editarse a sí mismo, el rol y el estado aparecen deshabilitados. Antes de desactivar a alguien se advierte que se cerrarán sus sesiones.

## 5. Pruebas

- `backend/tests/test_users_machines_loans.py`: permisos por rol, hash de la contraseña, validaciones (`422`), duplicados (`409`), edición, revocación de tokens al desactivar, protección contra bloqueo y `404`.
- Navegador (2026-11-01, backend en modo sandbox con transacción revertida): crear un Operator, rechazo nativo de contraseña corta, correo duplicado (`409`), controles deshabilitados al editarse a sí mismo y mensaje para los roles que no son `Coordinator`.

## 6. Pendiente

- Nada de lo que estaba aquí: el cambio de contraseña propio y la regla de al menos un `Coordinator` activo se hicieron en el Sprint 2 (pruebas en `backend/tests/test_user_password_and_coordinators.py`).
