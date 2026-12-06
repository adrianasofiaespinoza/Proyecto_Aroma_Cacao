# Contexto del proyecto: Aroma Cacao

## 1. Objetivo del proyecto

Desarrollar un sistema web de gestión de inventario para Aroma Cacao, con una arquitectura mantenible, reglas de negocio claras y capacidad de adaptación a otras empresas.

- **Repositorio:** [https://github.com/adrianasofiaespinoza/Proyecto_Aroma_Cacao](https://github.com/adrianasofiaespinoza/Proyecto_Aroma_Cacao)
- **Ruta local:** `~/Documents/Proyecto_aroma_cacao`
- **Sistema operativo:** CachyOS Linux.
- **Terminal:** Fish.
- **Backend:** `backend/`
- **Frontend:** `frontend/`
- **Base de datos:** `database/`

El trabajo se realiza y prueba localmente. No ejecutar `git push` ni publicar cambios sin autorización expresa.

## 2. Stack tecnológico

| Tecnología              | Uso                                   |
| ----------------------- | ------------------------------------- |
| React 19 + TypeScript   | Interfaz de usuario                   |
| React Router 7          | Rutas de la aplicación (una sola página) |
| TanStack Query 5        | Datos del servidor en el frontend     |
| Vite 8                  | Desarrollo y compilación del frontend |
| Tailwind CSS v4         | Estilos y diseño adaptable            |
| Bootstrap Icons         | Iconografía (SVG en línea)            |
| Vitest                  | Pruebas automatizadas del frontend    |
| Python y FastAPI        | Backend y API REST                    |
| PostgreSQL 17 en Docker | Persistencia de datos                 |
| SQLAlchemy              | ORM y acceso a datos                  |
| Pydantic                | Validación de datos                   |
| `python-jose`           | Autenticación mediante JWT            |
| `pwdlib` con Argon2id   | Hashing de contraseñas                |
| pytest                  | Pruebas automatizadas del backend     |
| Ruff 0.9.2              | Linting y análisis estático           |
| GitHub Actions          | Integración continua (CI)             |
| Render                  | Despliegue público de la API          |

- **Contenedor:** aroma-postgres
- **Usuario PostgreSQL:** aroma_user
- **Base de datos:** aroma_inventory

## 3. Estado actual del sistema

### A. Base de datos

**Estado: implementada y verificada localmente.**

PostgreSQL está configurado mediante Docker. La base de datos, las tablas principales y los datos iniciales ya fueron verificados.

No repetir la configuración ni las verificaciones iniciales salvo que aparezca un problema concreto.

### B. Autenticación y seguridad

**Estado: implementación revisada; quedan pendientes algunas verificaciones de integración y casos límite.**

Se han revisado los siguientes aspectos:

- Registro e inicio de sesión mediante correo electrónico y contraseña.
- Hashing de contraseñas con Argon2id.
- JWT con expiración configurable y validación de tokens.
- Refresh tokens almacenados mediante hash, con rotación y revocación.
- Validación de `JWT_SECRET` y configuración de CORS.
- Manejo de conflictos durante el registro y de tokens inválidos.
- Endpoints `POST /auth/login`, `POST /auth/refresh` y `POST /auth/logout` (el registro público `POST /auth/register` se cerró en el Sprint 2).
- Sustitución de endpoints de prueba inseguros por `/health`.

**Verificado con credenciales reales (2026-11-03):** inicio de sesión desde `login.html` con la cuenta `Coordinator` y "Recordarme" (refresh token con vencimiento a 30 días), y cierre de sesión (el refresh token queda revocado en `refresh_tokens`). La usuaria lo confirmó en el navegador y se comprobó en la BD.

Los permisos y las rutas protegidas se verificaron con pruebas automáticas en todos los módulos (ver sección F).

**Resuelto en el Sprint 2 (2026-11-24, ver sección E5):** renovación concurrente de refresh tokens, conservación de `remember_me` al rotar y token de acceso invalidado al cerrar sesión.

**Pendiente:**

- Comprobar la correspondencia entre el usuario del token y el registro persistido.

No se identificó un endpoint de recuperación de contraseña en el archivo de autenticación revisado.

### C. Usuarios y restablecimiento de contraseñas

**Estado: herramienta administrativa local existente.**

Se conserva `backend/app/reset_password.py` para futuros restablecimientos de contraseña.

- No eliminar el archivo automáticamente.
- No convertirlo en un endpoint de la API.
- Mantener su uso restringido al entorno local y a personas autorizadas.
- No guardar ni documentar contraseñas, tokens o secretos.
- Antes de utilizarlo, comprobar que la cuenta y la base de datos de destino sean las correctas.

**Comando de ejecución**, desde la raíz del proyecto, usando Fish:

```fish
cd ~/Documents/Proyecto_aroma_cacao/backend
set -x PYTHONPATH .
python app/reset_password.py
```

El procedimiento anterior de restablecimiento funcionó según lo confirmado por el usuario. No es necesario repetirlo ni modificar cuentas si no existe un problema concreto.

### D. Productos e inventario

**Estado: implementado y verificado.**

- Los esquemas de productos incorporan validaciones numéricas.
- `current_stock` no se modifica directamente mediante `ProductUpdate`.
- Los cambios de existencias deben realizarse mediante movimientos de inventario para conservar la trazabilidad.
- (2026-11-01) Los esquemas validan longitudes y rangos según las columnas de la BD: los datos fuera de rango devuelven `422` en lugar de `500`. Se agregaron `GET /categories` y `GET /units` (`backend/app/routers/catalogs.py`).
- Flujo documentado en `docs/flows/productos.md`.

Archivos principales:

- `backend/app/models/product.py`
- `backend/app/schemas/product.py`
- `backend/app/routers/products.py`

### E. Movimientos de inventario

**Estado: backend implementado y probado (47 pruebas locales); interfaz integrada; falta la prueba manual de escritura desde el navegador.**

**AC-53 (2026-11-12, implementación local pendiente de PR):** `POST /movements` rechaza con `400` los ajustes que repiten la combinación de producto y lote, incluidos productos sin lote. Acepta el mismo producto en lotes distintos y no limita las líneas repetidas en entradas o salidas. Once pruebas nuevas en `test_adjustment_duplicates.py`; suite local completa: **90 aprobadas**, Ruff sin errores. No requiere migración. Emma verificó manualmente el rechazo en `/docs` como Coordinator y confirmó en la web que el stock del producto y el lote siguen en 10 y no se creó una solicitud nueva. El frontend actual solo crea un detalle por solicitud (AC-52 pendiente).

Endpoints revisados:

- `GET /movements`: listado con filtros.
- `GET /movements/{movement_id}`: detalle.
- `POST /movements`: creación de solicitudes pendientes.
- `PATCH /movements/{movement_id}/authorize`: autorización y actualización del inventario.
- `PATCH /movements/{movement_id}/reject`: rechazo (`pending → rejected`), sin efecto en el stock. Agregado el 2026-11-01.

Reglas de negocio acordadas:

| Tipo de movimiento | Efecto al autorizar                       |
| ------------------ | ----------------------------------------- |
| `ENTRY`            | Suma existencias                          |
| `EXIT`             | Resta existencias si hay suficiente disponible (stock − prestado) |
| `ADJUSTMENT`       | Establece el stock en lo contado en bodega + lo prestado |

Decisiones confirmadas por la usuaria el 2026-11-01:

- Una salida que supera el stock **siempre se rechaza** (no hay autorización de emergencia; se descarta lo que planteaba el README).
- El motivo es **obligatorio** en `EXIT` y `ADJUSTMENT`.
- Se permite un `ADJUSTMENT` con cantidad 0.
- Existe un flujo de rechazo (estado `rejected`).

Cambio de esquema aplicado en la BD local: `database/migrations/001_movement_reject_and_zero_adjustment.sql` (`chk_movement_status` incluye `rejected`; `chk_movement_quantity` pasa a `>= 0`). `database/schema.sql` está actualizado. Si existe una BD en Render, hay que aplicarle la migración.

La creación de una solicitud no modifica el stock. La autorización aplica los cambios y actualiza el estado del movimiento.

La implementación revisada incluye validaciones de productos y lotes, bloqueo pesimista de filas y gestión de alertas dentro del flujo transaccional.

**Pendiente:**

- Prueba manual con datos reales de crear → autorizar y crear → rechazar: cubierta por `test_movements_flow.py` y por el navegador en modo sandbox, pero no ejecutada con datos persistentes.
- `EXIT` con lote no descuenta `lot.remaining_quantity`.
- Lotes y máquinas no tienen un campo de estado; no hay nada que validar mientras no exista.

Detalle completo en `docs/flows/movimientos-inventario.md`.

### E2. Usuarios, máquinas y préstamos

**Estado: implementado, probado y publicado en `main` (PR #3, 2026-11-03).**

- Usuarios: `GET/POST /users` y `PUT /users/{id}`, solo para `Coordinator`. Incluye protección contra el autobloqueo y revoca los refresh tokens al desactivar. Sin campo "Cargo". Detalle en `docs/flows/usuarios.md`.
- Máquinas: CRUD sin eliminación y repuestos compatibles (`product_machine`). La máquina destino se puede elegir en las salidas. Detalle en `docs/flows/maquinas.md`.
- Préstamos: `GET/POST /loans`, `PATCH /loans/{id}/return` y `GET /workers`. **No modifican `current_stock`**: disponible = stock − prestado. Los registran y devuelven `Operator` y `Coordinator` sin autorización. El trabajador se crea por nombre. Detalle en `docs/flows/prestamos.md`.
- Sin cambios de esquema: se mapearon las tablas existentes (`ProductMachine`, `Worker`, `Loan`).
- Pruebas: `backend/tests/test_users_machines_loans.py` (fixtures compartidos en `tests/conftest.py`). Total local: 59 pruebas aprobadas.
- **Decisión (2026-11-01):** un `EXIT` se valida contra lo disponible (stock − prestado), no contra `current_stock` (`backend/app/services/stock.py`).
- **Decisión (2026-11-03):** en un `ADJUSTMENT` se registra solo lo contado en bodega; al autorizarlo, `stock = contado + prestado`.

### E3. Proveedores y dashboard

**Estado: implementado, probado y publicado en `main` (PR #5, 2026-11-03).**

- Proveedores: `GET/POST /suppliers`, `PUT /suppliers/{id}` (sin eliminación) y productos por proveedor con precio de referencia (`POST/PATCH/DELETE /suppliers/{id}/products...`). Escritura solo para `Coordinator`. Detalle en `docs/flows/proveedores.md`.
- Dashboard con datos reales: productos activos, stock bajo (alertas activas), movimientos pendientes y herramientas prestadas, más la tabla de alertas y la lista de pendientes. La campana de la cabecera refleja las alertas activas. Se quitó el buscador decorativo de la cabecera del dashboard.
- Sin cambios de esquema (se mapearon `supplier` y `product_supplier`). Pruebas en `backend/tests/test_suppliers.py`. Total local: 64 pruebas aprobadas.
- Nota de publicación: la PR #4 se mergeó por error en `feature/users-machines-loans` (antes de que GitHub cambiara su base a `main`); su contenido llegó a `main` con la PR #5. Conviene evitar PRs apiladas.
- `test_inventory_limits.py` ya no escribe en la BD real (transacción revertida).

### E4. Lotes y vencimientos

**Estado: implementado y probado (2026-11-05); pendiente de publicar.**

- `product.requires_lot` (migración 002, aplicada en la BD local), endpoints `/lots` y `/products/{id}/lots`, movimientos que actualizan el lote, salidas y entradas de lotes vencidos bloqueadas y aviso a 30 días en el dashboard. Los productos con lotes no se prestan. Detalle en `docs/flows/lotes.md`.
- Pruebas en `backend/tests/test_lots.py`. Total local: 74 pruebas aprobadas.
- **Antes de desplegar:** si existe BD en Render, aplicar las migraciones 001 y 002 antes del merge; sin la 002, los endpoints de productos fallarán.

### E5. Sprint 2: Seguridad y Alembic

**Estado (2026-11-25): en `main` (PR #13) y desplegado en Render.**

- **Límite de intentos de login:** 5 fallos por correo en 15 minutos → bloqueo de 15 minutos con `429`; contador en la tabla `login_attempt` (`services/login_limit.py`). Decisión de la usuaria: 5/15 y en la BD.
- **Logout invalida el token de acceso:** tabla `revoked_access_token` (por `jti`), comprobada en `get_current_user`.
- **Renovación concurrente:** reproducida (dos `200` con el mismo refresh token) y corregida con `with_for_update()`; el frontend ya no cierra la sesión si otra pestaña renovó primero.
- **Recordarme:** pruebas de dos rotaciones con y sin la opción; pasaron sin cambios.
- **Registro público cerrado:** se quitó `POST /auth/register`. El primer Coordinator se crea con `backend/app/create_coordinator.py`.
- **Cambio de contraseña propio:** `POST /users/me/password` y sección «Cambiar contraseña» al final de Configuración para Coordinator y soporte; pantalla `/cuenta` para Operator y Read-only. Cierra las demás sesiones (decisión de la usuaria).
- **Al menos un Coordinator activo:** bloqueo de filas en `update_user`.
- **Alembic:** `backend/alembic/` con la revisión `0001` (copia congelada de `schema.sql`, que incluye la 001 y la 002), `0002` (`login_attempt`) y `0003` (`revoked_access_token`). Comprobado: una BD nueva queda igual a `schema.sql`; una existente se marca con `alembic stamp 0001` y sube a `0003`; `downgrade` y nuevo `upgrade` funcionan. `schema.sql` y `database/migrations/` se conservan como referencia (decisión de la usuaria).
- **Pruebas:** backend 97 aprobadas (+18), más `test_refresh_concurrency.py` (opcional, `RUN_CONCURRENCY_TESTS=1`, solo en una BD de pruebas); frontend 31 (+6). Probado en el navegador contra `aroma_test`: bloqueo del login, cambio de contraseña y token rechazado tras el logout.

**Antes de desplegar (obligatorio):** el login usa la tabla `login_attempt`, así que sin las migraciones el login falla con `500`. En cada BD existente (local y Render), una sola vez: `alembic stamp 0001` y luego `alembic upgrade head`. Conviene que el comando de inicio de Render ejecute `alembic upgrade head` antes de `uvicorn`.

### E6. Sprint 3: Configuración por empresa

**Estado (2026-11-25): en `main` (PR #14) y desplegado en Render. Probado contra `aroma_test` y en el navegador con Playwright. Las revisiones `0004`, `0005` y `0006` están aplicadas en la BD local y en la de Render, las dos configuradas como Aroma Cacao (USD, paleta verde y amarilla).**

- **Configuración de la empresa:** tabla `company_settings` de una sola fila (revisión `0004`), endpoints `/settings`, `/settings/public` y `/settings/logo`, y pantalla `/configuracion`.
- **Rol Soporte (revisión `0005`):** la marca, la moneda y los módulos solo los cambia el equipo de desarrollo, con su cuenta `Support`. La empresa no ve esas cuentas en Usuarios ni puede asignar el rol. El Coordinator solo cambia la autoaprobación (`/settings/rules`). Decisión de la usuaria del 2026-11-25. Detalle en `docs/flows/configuracion-empresa.md`.
- **Logo:** se sube como archivo y se guarda en la BD, hasta 200 KB (decisión de la usuaria). Sirve también de favicon (`/favicon.ico` en la API).
- **Colores:** el equipo de desarrollo elige el principal y el de acento; el resto del tema se calcula, también los fondos del tema oscuro, y se rechaza un contraste insuficiente (decisión de la usuaria).
- **Pestaña y etiqueta fiscal:** el título es «Sistema de mantenimiento · Aroma Cacao» y Proveedores usa la etiqueta fiscal configurada (RUC, NIT…).
- **Módulos:** Préstamos, Máquinas y Proveedores. Desactivado → `403` (decisión de la usuaria), oculto en el menú, datos conservados. No se puede desactivar Préstamos con herramientas prestadas.
- **Autoaprobación del Coordinator:** opcional y desactivada por defecto. Reutiliza `apply_authorization`. Si falla una validación, queda pendiente con el motivo.
- **Sin el nombre de Aroma Cacao en el código:** API «Bodega Inventory API», `/public/info` con el nombre configurado, `index.html` genérico, claves de sesión `bodega_*` (las `aroma_*` se migran sin cerrar sesión). Se borró `frontend/src/styles/tenants/`.
- **Contraseña propia (revisión `0006`, decisión de la usuaria del 2026-11-25):** cambio obligatorio de la contraseña inicial al primer ingreso y enlace de un solo uso, generado por el Coordinator, para recuperar una contraseña olvidada. El Coordinator nunca conoce la contraseña final de nadie.
- **Moneda y fecha:** `lib/format.ts` usa la configuración. Se quitó `es-EC` fijo y `USD` en Proveedores.
- **Instalación:** `backend/app/install.py` (migraciones, catálogos, nombre, primer Coordinator y cuenta de soporte), idempotente. Las cuentas de soporte también se crean con `app/create_support.py`; los scripts validan el correo como el login.
- **Pruebas:** backend 145 aprobadas (+48); frontend 51 (+20); build correcto. Flujos comprobados en el navegador con Playwright: configuración, módulos, autoaprobación, vistas de Coordinator y Soporte, primer ingreso y enlace de restablecimiento.

**Decidido (2026-11-27):** soporte es un rol aparte con su propio panel técnico y no ve la bodega (variante de la opción a: además administra usuarios). Ver E8.

**Despliegue en Render (2026-11-25):** el despliegue automático no se lanzaba desde la PR #11 (las PR #12, #13 y #14 no se desplegaron solas). Se desplegó a mano y se revisó la configuración de Auto-Deploy. Si vuelve a pasar, revisar en Render *Settings → Build & Deploy* que Auto-Deploy esté activo y que la rama sea `main`.

**Antes de usar Configuración:** cada integrante del equipo crea su cuenta de soporte con `python app/create_support.py`, en la BD local y en la de Render. Las rutas `/settings` ya están en `vite.config.ts` y `vercel.json`.

### E7. Sprint 4: Infraestructura y despliegue

**Estado (2026-11-25): mergeado en `main` (PR #16).** Los secretos de las copias están configurados y la primera copia manual terminó bien. La elección del hosting está pendiente del equipo, y de ella dependen la BD de producción y publicar el frontend.

- **CORS por variable de entorno:** `CORS_ORIGINS`, separada por comas, con los orígenes locales por defecto. Rechaza `*` y dominios sin `https://`.
- **Registros:** `backend/app/logging_config.py`. Los errores no controlados se registran con su ruta y su traza, y el cliente recibe un `500` genérico. Un filtro tapa contraseñas, tokens y credenciales de URL, también en uvicorn y en las trazas.
- **`/health` comprueba la BD** (decisión de la usuaria): `503` si no responde en 2 segundos. Monitor externo: UptimeRobot gratis (decisión de la usuaria). Ver `docs/operacion/monitoreo.md`.
- **CI:** el mismo trabajo `validate` ahora levanta PostgreSQL 17, crea las tablas con `alembic upgrade head`, ejecuta todo `pytest` y corre las pruebas y el build del frontend (Node 22). No hubo que cambiar la protección de `main`.
- **Copias de seguridad** (decisión de la usuaria: diaria, 30 días): flujo `.github/workflows/backup.yml` con `ops/backup/backup.sh`. El repositorio es público, así que las copias se guardan **cifradas con AES-256**. La restauración (`ops/backup/restore.sh`, solo en una BD vacía) se probó con éxito. Falta configurar los secretos. Ver `docs/operacion/copias-de-seguridad.md`.
- **Guía de instalación:** `docs/instalacion.md`. El instalador se probó desde cero dos veces.
- **El primer Coordinator creado por consola** también debe elegir su propia contraseña al entrar.
- **Hosting:** comparación con precios oficiales en `docs/decisions/002-hosting.md` (propuesta; decide el equipo). **Vercel Hobby no se puede usar con clientes que pagan.**
- **Limpieza:** se borró `docs/contexto_proyecto.md.bak` (aprobado por la usuaria). Los demás archivos de la lista y las ramas viejas ya no existían.
- **Pruebas:** backend 173 aprobadas, también en una BD creada solo con Alembic como en el CI; frontend 51.

### E8. Sprint 5: Datos, pruebas y salida a producción

**Estado (2026-11-25): en curso, en la rama `feature/sprint-5`, sin commit.** Los datos actuales de la BD local se conservan para las presentaciones: la tarea «Limpiar los datos de prueba» queda para cuando lleguen los datos reales (decisión de la usuaria).

- **Índice único de alertas activas:** migración 0007, aplicada en la BD local y en `aroma_test` (copia previa en `~/aroma-cacao-respaldos/`). Ver `docs/flows/alertas-stock.md`.
- **Pruebas de concurrencia:** `test_stock_concurrency.py`, seis casos que fallan sin los bloqueos o sin el índice y pasan con el código actual. En el CI corren siempre. Ver `docs/flows/movimientos-inventario.md`, «Operaciones simultáneas».
- **Importador de inventario** (decisiones de la usuaria): Excel y CSV; el stock inicial se registra como una entrada autorizada «Carga inicial»; los lotes van en la hoja de stock, una fila por lote; si un producto, máquina o proveedor ya existe, la vista previa lo advierte y el usuario decide si actualizarlo o dejarlo como está. Pantalla `/productos/importar` (solo Coordinador), probada en el navegador contra `aroma_test`. Nueva dependencia: `openpyxl`. Ver `docs/flows/importar-inventario.md`.
- **Exportar a Excel o CSV** (pedido y decisiones de la usuaria): el inventario completo (mismo formato que la plantilla de importación) y el historial de movimientos con filtros, desde una sola pantalla `/exportar`, para todos los roles. Ver `docs/flows/exportar.md`.
- **Guía de uso por rol:** `docs/guia-uso.md`, para el personal y en lenguaje sencillo. Cada paso se comprobó en el navegador contra `aroma_test` con los tres roles (2026-11-25).
- **Pruebas:** backend 202 aprobadas (más 7 que solo corren con `RUN_CONCURRENCY_TESTS=1`; en el CI corren todas: 209); frontend 58.

**Ajustes pedidos por el profesor (2026-11-27), rama `feature/sprint-5-ajustes`.** La PR #18 ya está mergeada.
- **Contraseñas sin depender del coordinador:** cada persona recibe un **código de recuperación** de un solo uso y recupera su contraseña sola desde el login. El coordinador conserva **Resetear contraseña** como respaldo, que entrega a la vez una contraseña temporal de un solo ingreso y un enlace. Migración `0008` (aplicada en la BD local, con copia previa `~/aroma-cacao-respaldos/aroma_inventory_antes_0008.sql`, y en `aroma_test`). Ver `docs/flows/usuarios.md`.
- **Soporte como rol aparte con su propia interfaz:** su panel técnico, más Usuarios y Configuración. No ve la bodega (el backend responde `403`). Ver `docs/flows/configuracion-empresa.md`.
- **Ayuda contextual:** ícono (i) junto a los campos difíciles. Al pulsarlo explica el campo, y funciona igual en el celular. Está en el componente `Field` (prop `info`) y en `InfoTip`.
- **Pruebas:** backend 225 (más las de concurrencia); frontend 63. Se comprobó en el navegador contra `aroma_test`, a 1366 y 390 px: soporte, el reseteo del coordinador, el primer ingreso con código, la recuperación desde el login, el código ya usado (rechazado) y la ayuda (i).

**Recuperar la contraseña por correo (2026-12-01), rama `feature/recuperar-por-correo`.** Pedido del profesor: en vez del código de recuperación, «¿Olvidaste la contraseña?» envía una contraseña nueva al correo, que reemplaza a la anterior en ese momento (decisión de la usuaria), y al entrar obliga a elegir una propia con `must_change_password`. El correo sale por un Google Apps Script con el Gmail del proyecto, porque Render gratuito bloquea SMTP y Brevo pedía un plan de pago (decisión de la usuaria; pasos en `docs/operacion/correo-gmail.md`). Migración `0009`: borra `recovery_code_hash` y agrega `password_emailed_at` (un correo cada 2 minutos por cuenta). Ver `docs/flows/usuarios.md`.

### F. Roles y permisos

Las reglas acordadas para los movimientos son:

| Rol           | Crear solicitudes | Autorizar | Consultar        |
| ------------- | ----------------- | --------- | ---------------- |
| `Operator`    | Sí                | No        | Si               |
| `Coordinator` | Sí                | Sí        | Sí               |
| `Read-only`   | No                | No        | Sí, solo lectura |

Un `Coordinator` puede autorizar una solicitud creada por él mismo.

**Importante:** `Read-only` debe tener permisos estrictamente de solo lectura. Las restricciones deben aplicarse en el backend, no únicamente ocultando botones en el frontend.

Verificado el 2026-11-01 en productos, movimientos, catálogos, usuarios, máquinas y préstamos (`test_movements_flow.py`, `test_users_machines_loans.py`): `Read-only` recibe `403` en todas las operaciones de escritura.

| Módulo | Coordinator | Operator | Read-only |
|---|---|---|---|
| Productos, máquinas, proveedores (escritura) | Sí | No | No |
| Usuarios (listar y escribir) | Sí | No | No |
| Préstamos y devoluciones | Sí | Sí | No |
| Consultas (productos, movimientos, máquinas, préstamos, proveedores, dashboard) | Sí | Sí | Sí |

**`Support` (Sprint 3; rol aparte desde el 2026-11-27):** la cuenta del equipo de desarrollo, con su propio **panel técnico**. Cambia la configuración de la instalación (marca, moneda, módulos) y administra usuarios (crear, editar, desactivar, resetear contraseñas). **No ve los datos de la bodega** (`403`). Tampoco crea, autoriza ni presta. La empresa no la ve en Usuarios ni puede asignar ese rol. Ver `docs/flows/configuracion-empresa.md`.

### G. Alertas de stock mínimo

**Estado: implementada y verificada.**

Se ha centralizado la lógica de gestión de alertas en un servicio dedicado (`backend/app/services/alerts.py`), asegurando que las reglas de negocio se apliquen consistentemente en todo el sistema.

**Reglas de negocio implementadas:**
- **Disparo:** Se crea una única alerta `active` cuando un producto activo tiene `current_stock <= minimum_stock`.
- **Consolidación:** Si existen múltiples alertas activas, se conserva la más reciente y las demás se marcan como `resolved`.
- **Resolución:** Todas las alertas activas se marcan como `resolved` si el stock supera el mínimo o si el producto es desactivado.
- **Trazabilidad:** Se conserva el historial de alertas mediante el cambio de estado.

**Integración:**
La lógica está integrada transaccionalmente en:
- `POST /products`: Evaluación del stock inicial al crear el producto.
- `PUT /products/{id}`: Sincronización de alertas al modificar el `minimum_stock`.
- `DELETE /products/{id}`: Resolución de alertas al desactivar el producto.
- `PATCH /movements/{id}/authorize`: Actualización de alertas tras mutar el stock.

**Verificación:**
- Ocho casos funcionales (A-H) aprobados en PostgreSQL 17 (`aroma_inventory`), incluyendo la validación de rollback transaccional.
- Desde la migración 0007 (Sprint 5), un índice único parcial impide dos alertas activas del mismo producto, también con transacciones simultáneas.
- Corrección posterior (Workshop 6): en el modelo `Alert`, `date_generated` usaba `server_default="CURRENT_TIMESTAMP"` como cadena literal; se cambió a `server_default=func.now()` y se eliminó el parche de `Alert.date_generated.default` en `backend/tests/test_alerts.py`. Las 8 pruebas de alertas pasan localmente y en CI.

El flujo detallado se encuentra documentado en `docs/flows/alertas-stock.md`.

### H. Frontend

**Estado (2026-11-10): frontend reescrito con el diseño «Bodega»; compila, pasa 25 pruebas y se revisó en el navegador a 1280 y 390 con datos reales (solo lectura). Pendiente de publicar y de probar las escrituras desde el navegador.**

El frontend anterior (páginas HTML sueltas con JSX) se reemplazó por una aplicación de una sola página en React 19 + TypeScript, con React Router y TanStack Query, construida a partir del kit de diseño de Claude Design (`docs/design/bodega-kit/`). Detalle en `docs/architecture/frontend.md`.

- Rama `feature/frontend-bodega`, creada desde `feature/lots-expiration` porque necesita los lotes. Al unirla, la PR #8 debe ir primero.
- 30 componentes propios (`frontend/src/components/ui/`), sin librerías de componentes. Dos temas (claro y oscuro) y marca por empresa calculada desde la configuración (`src/lib/company.ts`).
- 16 pantallas: inicio, productos (lista, formulario, lotes), movimientos (lista, nueva, revisión/detalle), préstamos, máquinas (lista y detalle), proveedores (lista y detalle), usuarios, «Más» para móvil y `/dev/componentes` en desarrollo.
- Permisos con `RoleGate`/`can()`: lo que el rol no puede hacer no se muestra. Pendiente siempre lleva borde discontinuo y «No aplicado al stock»; autorizar y rechazar confirman con cifras.
- Errores del backend traducidos en `src/lib/errors.ts` (por ejemplo, «La salida supera lo disponible» con código `STOCK_INSUFICIENTE · 400`).
- Pruebas (Vitest): `can()`, Solo lectura sin botones de escritura, Pendiente dice «No aplicado al stock», motivo obligatorio en salidas y ajustes, salida bloqueada por encima de lo disponible y mapa de errores. `npm run build` correcto el 2026-11-10.
- Sin cambios en el backend ni en la base de datos. `vite.config.ts` conserva el proxy; `npm run dev` abre `/login`.

**Pendiente:**

- Probar las escrituras desde el navegador (crear, autorizar, rechazar, prestar, devolver, editar) con el backend real; hasta ahora solo lectura y pruebas unitarias.
- Rechazo con motivo: el diseño lo pide y el backend no lo guarda (`PATCH /movements/{id}/reject` sin cuerpo). Requiere un campo nuevo en `movement`.
- Varios productos por solicitud desde la pantalla (Sprint 1); el detalle ya los muestra.
- Reactivar producto depende de la PR #9 (AC-7).
- Renovación automática del token de acceso observada en uso real.
- El frontend sigue fuera del CI y sin publicar (Sprint 4).

### I. Pruebas automatizadas, CI/CD y despliegue (Workshop 6)

**Estado: implementado, verificado en GitHub Actions y desplegado en Render (solo backend).**

Realizado en la rama `feature/health-endpoint`, integrada en `main` mediante el PR #1 ([enlace](https://github.com/adrianasofiaespinoza/Proyecto_Aroma_Cacao/pull/1)).

**Endpoint de salud:**

- `GET /health` en `backend/app/main.py`, devuelve `{"status": "ok"}`. No depende de la base de datos ni de la autenticación.
- Prueba en `backend/tests/test_health.py`.

**Integración continua** (`.github/workflows/ci.yml`, job `validate`):

- Se ejecuta en pull requests hacia `main` y en pushes a `main`.
- Ubuntu, Python 3.12 con caché de pip, `working-directory: backend`.
- Pasos: instalar `requirements.txt`, instalar `ruff==0.9.2 pytest httpx`, `ruff check .` y `pytest -v tests/test_health.py tests/test_alerts.py` (9 pruebas).
- `DATABASE_URL` y `JWT_SECRET` se definen en el workflow con valores ficticios, solo para CI, porque la aplicación falla al importar si no existen. No se publicaron credenciales reales.
- `backend/ruff.toml`: conjunto mínimo de reglas (`E9`, `F63`, `F7`, `F82`).
- `backend/pytest.ini`: `pythonpath = .` para importar el paquete `app`.

**Verificación realizada:**

- Primer CI en verde (run #6), tras corregir los fallos iniciales de configuración (Ruff sin configurar, `ModuleNotFoundError: app`, variables de entorno faltantes y el `server_default` del modelo `Alert`).
- Fallo intencional de lint (`F821`, run #7) y de prueba (`AssertionError`, run #9), ambos detectados por CI y revertidos (runs #8 y #10 en verde).
- Tras el merge, CI en `main` aprobado (run #11, commit `50df7a9`).

**Protección de la rama `main`:**

- Requiere pull request antes del merge (con una aprobación), el check `validate` en verde y la rama actualizada.
- El repositorio tiene una sola cuenta propietaria, por lo que el PR #1 fue integrado por la propietaria sin un segundo revisor.

**Despliegue en Render** (plan gratuito):

- URL pública: [https://aroma-cacao.onrender.com](https://aroma-cacao.onrender.com) (`/health` responde `{"status":"ok"}`).
- Rama `main`, directorio raíz `backend`, build `pip install -r requirements.txt`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, `PYTHON_VERSION=3.12.8`.
- `JWT_SECRET` y `DATABASE_URL` configurados como variables de entorno en Render, no en el repositorio.
- Auto-Deploy: "After CI Checks Pass".
- El primer despliegue falló porque `JWT_SECRET` tenía menos de 32 caracteres; se corrigió generando un secreto nuevo en Render, sin cambios de código. Un despliegue manual del mismo commit quedó en estado Live.

**Limitaciones y pendientes:**

- `test_inventory_limits.py` no se ejecuta en CI porque requiere PostgreSQL; se podría agregar un servicio PostgreSQL al workflow.
- Ruff usa un conjunto mínimo de reglas; el código existente tiene otros hallazgos (por ejemplo, `E402` y `F401`) sin corregir.
- Pendiente de confirmar: en el informe no se confirmó si se aprovisionó PostgreSQL en Render. Si no existe, solo están garantizados el arranque y `/health`, y los endpoints que dependen de la base de datos no funcionarán en el despliegue público.
- El plan gratuito de Render suspende la instancia por inactividad; la primera solicitud puede tardar cerca de un minuto.
- El frontend no está cubierto por el pipeline de CI.
- Desarrollo local con Python 3.14; CI y Render usan Python 3.12.

**Implicaciones para el trabajo:** los cambios a `main` deben pasar por pull request con el check `validate` en verde. Antes de publicar, ejecutar localmente `ruff check .` y las pruebas incluidas en CI desde `backend/`. Todo merge a `main` se despliega automáticamente en Render tras pasar CI.

## 4. Reglas de trabajo y continuidad

Estas reglas son obligatorias para cualquier IA que continúe el proyecto.

1. **No comenzar desde cero.** Usar este contexto como punto de partida y consultar únicamente los archivos necesarios para la tarea actual.
2. **No repetir verificaciones iniciales** que ya están confirmadas, salvo que exista un problema, un cambio relevante o una duda concreta.
3. **Conservar los cambios locales.** Antes de intervenir, revisar `git status -sb` y los diffs pertinentes. No sobrescribir, descartar ni restaurar cambios locales sin autorización.
4. **Ciclo de implementación y publicación:** seguir este proceso para cada implementación o bloque coherente del sistema:
   1. Implementar la funcionalidad acordada.
   2. Verificar su comportamiento y ejecutar las pruebas pertinentes.
   3. Documentar el flujo y actualizar el estado real del proyecto.
   4. Revisar Git para identificar los archivos que corresponden a esa implementación y evitar incluir cambios ajenos.
   5. Preparar un commit con un mensaje descriptivo, revisando previamente los cambios que contendrá.
   6. Explicar qué archivos y cambios se publicarán, verificar que no se incluyan secretos ni cambios ajenos al bloque y solicitar autorización expresa antes de ejecutar `git push`.
   **Regla de publicación:** el ciclo incluye preparar el avance para publicarlo en GitHub, pero `git push` solo se ejecutará después de revisar su contenido y recibir la autorización expresa del usuario. Nunca publicar automáticamente ni incluir cambios locales pendientes que no correspondan a la implementación acordada.
5. **No confundir estados.** Diferenciar código implementado, comportamiento probado y aspectos pendientes de verificar.
6. **Proteger los datos.** No ejecutar operaciones destructivas sobre archivos o PostgreSQL ni cambiar el esquema sin analizar el impacto y obtener autorización cuando corresponda.
7. **Proponer antes de modificar.** Explicar el problema, la solución propuesta y su justificación antes de realizar cambios importantes.
8. **Trabajar con Fish.** Proporcionar comandos compatibles con CachyOS y la terminal Fish.
9. **Actualizar el contexto.** Al finalizar cada bloque importante, resumir los cambios, pruebas, resultados y tareas pendientes, sin convertir el contexto en un historial completo de Git.
10. **Consultar el repositorio para el historial.** No duplicar en este documento listas extensas de commits o archivos publicados. El repositorio y Git permiten consultar esa información.

## 5. Visión: sistema configurable para distintas empresas

Aroma Cacao es la primera empresa donde se desarrolla y valida el sistema. El objetivo es construir una solución reutilizable, adaptable y mantenible, evitando acoplarla innecesariamente a los nombres, catálogos, procesos o reglas particulares de una sola empresa.

La configurabilidad es un objetivo de diseño, no una afirmación de que todas esas opciones ya estén implementadas.

Se deben evaluar progresivamente opciones como:

- Identidad visual y datos generales de la empresa.
- Categorías, unidades de medida y otros catálogos.
- Umbrales de stock y reglas de alertas.
- Roles y permisos, sin debilitar los controles de seguridad.
- Flujos de aprobación y funciones habilitadas.
- Preferencias de presentación y campos específicos, cuando exista una necesidad real.

No convertir cada regla en una opción configurable sin justificación. Primero hay que entender el negocio, distinguir las reglas comunes de las variables y elegir la solución mínima mantenible.

**Decisión tomada el 2026-11-03:** una instalación por empresa, con configuración por empresa (nombre, marca, moneda, catálogos editables, módulos activables) y un script de instalación. No se usa `company_id`. Detalle en `docs/decisions/001-una-instalacion-por-empresa.md`. El plan hasta producción está en `docs/plan/` (backlog para Jira y guía).

**No asumir que existe una arquitectura multiempresa.** Antes de incorporar `company_id`, tablas nuevas o filtros multi-tenant, decidir si el sistema tendrá instalaciones independientes por empresa o varias empresas aisladas dentro de una misma instalación. Cualquier decisión debe documentarse y considerar el aislamiento de datos, los permisos, las migraciones y las pruebas.

## 6. Documentación obligatoria de los flujos

Los flujos importantes deben documentarse antes o durante su implementación y actualizarse cuando cambie el comportamiento.

Cada documento debe describir, según corresponda:

- Objetivo, alcance y actores.
- Permisos y precondiciones.
- Flujo principal, estados y transiciones.
- Validaciones, errores y alternativas.
- Reglas de negocio y datos afectados.
- Endpoints, solicitudes, respuestas y códigos HTTP.
- Comportamiento de la interfaz.
- Seguridad, trazabilidad y efectos sobre el inventario.
- Opciones configurables y reglas fijas.
- Pruebas y criterios de aceptación.

Flujos prioritarios:

- Autenticación, renovación y revocación de tokens.
- Gestión de usuarios, roles y permisos.
- Creación, edición y desactivación de productos.
- Entradas, salidas, ajustes y autorización de movimientos.
- Alertas de stock mínimo.
- Préstamos y devoluciones.
- Proveedores y relaciones con productos.
- Configuración de una empresa y sus catálogos.

Antes de crear archivos, revisar la documentación existente. Usar `docs/flows/` para los flujos, `docs/architecture/` para la arquitectura, `docs/configuration.md` para la configuración y `docs/decisions/` para las decisiones técnicas, siempre que esa estructura encaje con los archivos ya existentes.

No documentar como implementado algo que solo está propuesto. Distinguir comportamiento observado, regla acordada, prueba ejecutada y mejora pendiente.

## 7. Prioridad inmediata

**Prioridad actual: avanzar con la integración funcional del frontend y el backend.**

El plan de trabajo se establece en el siguiente orden:

> Actualización 2026-11-01: los pasos 1 a 3 están implementados en todas las vistas (productos, movimientos, usuarios, máquinas, préstamos, proveedores y dashboard). Del paso 4, con credenciales reales se verificaron el inicio de sesión, "Recordarme" y el cierre de sesión (2026-11-03); los flujos de escritura están verificados con pruebas automáticas y en el navegador en modo sandbox. Todo está publicado en `main` (PRs #2, #3 y #5).

1. **Productos e inventario (paso D):** revisar las validaciones de productos, la protección de `current_stock`, las reglas de stock mínimo y su coherencia con los movimientos. Identificar los casos pendientes y corregir únicamente los problemas confirmados.
2. **Movimientos de inventario:** verificar entradas, salidas, ajustes, solicitudes pendientes, autorización, persistencia, errores y permisos. Mantener las reglas de negocio acordadas y señalar las decisiones que necesiten confirmación.
3. **Integración frontend-backend:** completar y probar las vistas de productos y movimientos utilizando los endpoints existentes. Después continuar con usuarios, máquinas y préstamos, respetando las prioridades y los requisitos originales.
4. **Validación integral:** probar desde el navegador hasta PostgreSQL los flujos implementados, incluidos autenticación, rutas protegidas, permisos por rol, mensajes de error y actualización del inventario.

**Estado actual y restricciones:**
- Las alertas de stock mínimo están implementadas y cuentan con ocho pruebas funcionales reportadas como aprobadas en PostgreSQL 17.
- La integración del frontend y backend es parcial y todavía necesita pruebas funcionales.
- La autenticación tiene verificaciones de integración y casos límite pendientes, pero no constituye una razón para iniciar ahora una auditoría independiente.
- No se debe repetir la configuración inicial de PostgreSQL ni las verificaciones ya confirmadas, salvo que aparezca un problema concreto.
- El pipeline de CI (GitHub Actions) y el despliegue en Render del Workshop 6 ya están implementados y verificados. Mantenerlos funcionando, pero no ampliarlos salvo que se solicite.
- El objetivo sigue siendo completar el sistema de inventario de Aroma Cacao; no ampliar el alcance hacia DevOps, multiempresa ni nuevas funcionalidades no solicitadas.

## 8. Criterio para dar por terminado un bloque

Para cada funcionalidad importante:

1. Revisar el comportamiento actual.
2. Confirmar las reglas de negocio.
3. Proponer e implementar cambios acotados tras la autorización correspondiente.
4. Ejecutar pruebas pertinentes y documentar sus resultados reales.
5. Actualizar el documento del flujo.
6. Revisar los cambios locales y su estado en Git.
7. Preparar un commit únicamente con autorización.
8. Solicitar autorización expresa antes de publicar en GitHub.

## 9. Revisión del frontend — 2026-11-28

El rediseño local de la rama `codex/login-aroma-cacao` unifica inicio de sesión y pantallas internas con el logo de la empresa y colores naranja, café y beige. El alcance es exclusivamente frontend; no se modificaron el backend ni la base de datos.

La revisión corrigió la prioridad del logo configurado, la conservación del nombre de la empresa, los colores personalizados en ambos temas y diálogos, el menú en ventanas bajas y las acciones de Usuarios en móvil. Se documentó el comportamiento en `docs/flows/identidad-visual.md`.

Validación local: `npm run build` correcto y 57 pruebas aprobadas en nueve archivos. La revisión visual usó datos de ejemplo aislados, sin guardar cambios ni acceder a una base de datos. Queda pendiente comprobar la integración con el servidor y los datos reales.

La comparación con GitHub encontró siete commits recientes en `main`. Una simulación de integración, fuera del repositorio, identificó conflictos en LoginPage y AccountPage. Hay propuestas separadas que conservan la recuperación de contraseña y los componentes recientes del equipo; todavía no se aplicaron ni se probaron integradas. Al actualizar la rama también deben revisarse las nuevas pantallas de importación, exportación y soporte.

Los cambios continúan sin commit ni publicación. Antes de publicar: guardar el avance con autorización, incorporar `main`, resolver los conflictos conservando las funciones nuevas y repetir las verificaciones pertinentes. Por decisión de Emma, Jira queda fuera de esta preparación.

### Actualización local autorizada — 2026-11-29

Emma autorizó guardar el avance e incorporar `main`, sin publicar. El rediseño quedó guardado en el commit `7fc3e58`. Se incorporó `origin/main` en `6c665bd` (siete commits desde la base anterior), resolviendo los conflictos de LoginPage y AccountPage. El inicio de sesión mantiene su diseño y abre `/recuperar`; Mi cuenta y Configuración conservan el nuevo PasswordPanel y la generación de códigos de recuperación. Se mantiene la separación del rol soporte y sus permisos. Exportar también utiliza el tema visual; Importar lo hereda bajo `/productos/importar` y soporte bajo `/`.

La versión combinada compiló y pasó 70 pruebas en 13 archivos, incluida una prueba de navegación desde el login a recuperación. La compilación avisa de un paquete JavaScript mayor de 500 kB; no impide compilar. No se añadieron cambios propios al backend ni a las dependencias; los archivos del equipo se incorporaron desde main sin modificaciones. No se ejecutaron migraciones ni se tocó la base de datos. Quedan pendientes la revisión visual de las funciones recién incorporadas y su prueba real contra la API. No se publicó nada en GitHub.

### Base de pruebas y revisión integrada — actualización 2026-11-30

Tras la autorización posterior de Emma, se localizó y encendió el contenedor existente `aroma-emma-review-pr8` y su volumen `aroma_emma_pr8_data`, en `127.0.0.1:55432`. Se conservó una copia de seguridad y se aplicaron exclusivamente a `aroma_emma_pr8` las migraciones oficiales pendientes, reconociendo primero su esquema inicial sin recrear las tablas. La revisión final es `0008`. Las huellas y conteos de los campos originales confirmaron la conservación de todos los datos anteriores a las migraciones. El servidor y su conexión a la base respondieron correctamente. No se modificaron otras bases ni el código del backend.

Emma confirmó el restablecimiento de su contraseña y el acceso, la carga de Inicio y Productos, la coherencia entre stock y lotes, una entrada autorizada (+1 en producto y lote B, persistente tras recargar), una salida autorizada (-1 en stock), un rechazo sin cambiar cantidades al recargar y un ajuste al conteo existente sin cambiar cantidades. También confirmó Usuarios y Configuración sin errores ni textos cortados, la revisión de la vista móvil y descargas correctas en Excel y CSV.

Los resultados manuales se detallan en `docs/flows/identidad-visual.md` y fueron reportados por Emma. No confundirlos con la suite automatizada del 29 de noviembre (70 pruebas, 13 archivos, compilación correcta), que no se volvió a ejecutar para documentar estos resultados. Quedan sin confirmación manual posterior a la integración los roles Operator/Read-only y Support, importación, rechazo de ajustes duplicados, teléfono físico y despliegue público.

El borrador local de la PR y el resumen de preparación se actualizaron con esta evidencia. Emma autorizó posteriormente guardar el resumen de pruebas y esta documentación en un commit local, sin publicar en GitHub. Jira continúa fuera del alcance por indicación de Emma.

### Comprobación directa de Operator — 2026-11-30

Se verificó la sesión real del operador mediante navegador: consulta Productos/Lotes sin controles de edición, no accede a Usuarios (redirige a Inicio) ni a reglas de Configuración (redirige a su cuenta). Creó la entrada de prueba MOV-0129 de 1 kg para PR8-CACAO, lote A vigente; queda pendiente al recargar, sin botones para autorizar ni rechazar y sin modificar stock (producto 11 kg, lote A 3 kg, lote B 8 kg). El lote B figura vencido. La solicitud sigue pendiente: rechazarla desde Coordinator al cerrar las pruebas. No se autorizó ni borró y no se cambiaron roles. Se guardaron capturas locales, incluida vista móvil de Usuarios a 375 píxeles. Read-only continúa pendiente de acceso. Estos resultados se documentaron sin nuevo commit ni publicación.

### Comprobación directa de Solo lectura — 2026-11-30

Después del acceso realizado por Emma, se verificó Read-only en navegador: consulta Inicio, Productos, Lotes e historial sin controles de creación o edición ni autorización/rechazo en MOV-0129. El acceso directo a Nueva solicitud devuelve a Movimientos; Usuarios devuelve a Inicio y Configuración a su cuenta. Préstamos, Máquinas y Proveedores no presentan acciones de escritura en sus estados vacíos. La gestión de su propia contraseña sigue disponible, sin operar sobre ella. Producto y lotes conservan 11, 3 y 8 kg respectivamente. No se crearon solicitudes ni se modificaron datos o permisos durante esta revisión; se guardaron capturas locales y se dejó Inicio abierto.

Operator y Read-only ya cuentan con evidencia directa de interfaz conectada al servidor. No se probaron escrituras manipuladas fuera de la interfaz. Continúan pendientes Support, importación y las otras comprobaciones declaradas en el flujo visual. MOV-0129 debe rechazarse desde Coordinator al cerrar las pruebas. Las actualizaciones posteriores al commit e37e8d1 siguen locales y sin commit; no se publicó nada.

### Cierre posterior de MOV-0129 — 2026-11-30

Emma volvió a iniciar sesión como Coordinator. Se confirmó el rol y se rechazó MOV-0129 desde la interfaz y su diálogo de confirmación. El rechazo persistió al recargar; el producto conserva 11 kg, el lote A 3 kg y el lote B 8 kg. Inicio muestra cero solicitudes esperando revisión. MOV-0129 queda conservada como rechazada en el historial, sin afectar existencias, y ya no requiere cierre. Se dejó la coordinadora en Inicio y se guardaron capturas locales. El borrador y las evidencias se actualizaron, sin nuevo commit ni publicación en GitHub.

### Preparación final local de la evidencia — 2026-11-30

Se organizó una selección local de diez capturas de la versión integrada, excluyendo las barras y pestañas del navegador y conservando los originales. Se preparó una galería y se revisó el borrador de PR para distinguir resultados confirmados de pendientes. La documentación de los roles y el cierre de MOV-0129 se guarda en un commit local dentro de la continuación autorizada; no se publica ni se abre una PR en GitHub. No se repitieron pruebas automatizadas porque solo se actualizó documentación; las 70 pruebas aprobadas y la compilación siguen correspondiendo al 29 de noviembre.

### Publicación autorizada y comprobación posterior de AC-53 — 2026-11-30

Con autorización posterior de Emma se publicó la rama y se abrió la PR #20 para revisión de adrianasofiaespinoza, sin merge ni auto-merge. La publicación incluyó cuatro capturas de documentación en el commit 28fab19. URL: https://github.com/adrianasofiaespinoza/Proyecto_Aroma_Cacao/pull/20.

Después, Emma autorizó probar AC-53 únicamente en la base local, conservando las cantidades. Se enviaron tres ajustes inválidos mediante HTTP a la API real como Coordinator: mismo producto/lote con cantidades distintas, repetición idéntica y repetición después de incluir otro lote. Todos devolvieron HTTP 400 con el error de duplicado. Conteos, huellas de registros y secuencias de movimientos/detalles no cambiaron después de cada intento: 11 movimientos, 11 detalles, producto 11 kg, lote A 3 kg y lote B 8 kg. No se crearon solicitudes. El flujo visual detalla el alcance y la autenticación temporal de prueba, sin guardar credenciales.

Los casos sin lote y de aceptación de combinaciones distintas no se ejecutaron contra esta base conservada. Support e importación siguen pendientes de comprobación manual. Esta evidencia adicional se guarda localmente en documentación e informe; no se publicó en la PR ni se hizo merge durante la prueba.

### Actualización local con main y archivos antiguos apartados — 2026-12-04

Se respaldaron y verificaron 44 archivos locales: dos documentos modificados de AC-53 y 42 archivos sin seguimiento. Después se apartaron los 42 archivos individualmente a una carpeta externa al proyecto, sin borrarlos y conservando también la copia del respaldo. De ellos, 39 coinciden con el frontend histórico de la PR #8; además se conservaron un archivo de contexto .bak y dos hojas de estilo locales sin referencias desde el frontend actual. El antiguo vite.config.js quedó apartado para que Vite utilice la configuración actual vite.config.ts.

Se actualizó main local y la rama codex/ac53-validacion-local a 10c5be5, que incorpora la PR #23 de recuperación por correo. La documentación pendiente de AC-53 se protegió en un stash adicional y se recuperó sin conflictos; se comprobó su contenido íntegro antes de añadir esta nota. Los respaldos y stashes anteriores se conservaron. La compilación del frontend fue correcta y su suite actual aprobó 76 pruebas en 14 archivos, ejecutadas secuencialmente con threads y la configuración vite.config.ts. No se alteraron código funcional ni comprobaciones para obtener ese resultado.

No se aplicó la migración 0009, no se modificó la base, no se configuró correo y no se publicó nada. La documentación adicional sigue local y sin commit. El siguiente paso es revisar la conexión y el esquema real de aroma_emma_pr8, crear un respaldo fresco y explicar 0009 antes de pedir autorización para aplicarla únicamente allí. La compilación y las pruebas del frontend no validan todavía el envío real de correos ni la compatibilidad del servidor con la base pendiente de actualizar.

### Revisión y respaldo fresco previo a 0009 — 2026-12-04

Se encendió Docker Desktop y el contenedor original aroma-emma-review-pr8, verificando PostgreSQL 17, el puerto local 55432 y el volumen aroma_emma_pr8_data. Mediante consultas de solo lectura se confirmó que aroma_emma_pr8 sigue en 0008, con 3 usuarios, 1 producto, 2 lotes, 11 movimientos y 11 detalles. Producto PR8-CACAO: 11 kg; lote A: 3 kg; lote B: 8 kg. Se generó un respaldo fresco externo al repositorio y se verificó su catálogo mediante pg_restore --list; no se realizó una restauración de prueba.

La migración oficial 0009 elimina recovery_code_hash (los tres usuarios tienen actualmente código guardado) y añade password_emailed_at para limitar envíos a uno cada dos minutos. La migración no cambia password_hash, roles ni inventario. Su aplicación está pendiente de autorización específica; no se ejecutó.

No hay proveedor de correo configurado localmente. El nuevo flujo de recuperación cambia la contraseña y confirma la transacción antes de enviar el correo en segundo plano; por ello no se debe activar una recuperación sobre las cuentas existentes hasta preparar y verificar el envío de prueba. No se enviaron correos ni se restablecieron contraseñas durante esta revisión. La siguiente acción propuesta es aplicar exclusivamente 0009 a aroma_emma_pr8, con el respaldo fresco conservado y comprobación posterior de datos; después configurar y probar el correo por separado.

### Aplicación autorizada de 0009 — 2026-12-04

Tras la autorización expresa de Emma, se verificaron el destino exclusivo y el respaldo fresco y se aplicó únicamente la migración oficial 0009 a aroma_emma_pr8. La revisión pasó de 0008 a 0009: recovery_code_hash ya no está y password_emailed_at existe, vacío para los tres usuarios. Los códigos de recuperación anteriores dejan de utilizarse.

La comparación de huellas confirmó que todos los campos originales de usuarios, salvo el código eliminado por diseño, permanecen iguales, incluidas contraseñas y roles. Las demás tablas y sus cantidades no cambiaron: 3 usuarios, 1 producto, 2 lotes, 11 movimientos y 11 detalles; producto 11 kg, lote A 3 kg y lote B 8 kg. Se conservaron el respaldo y el informe de verificación fuera del repositorio. No se enviaron correos, no se restablecieron contraseñas, no se modificaron otras bases y no se publicó nada. Sigue pendiente preparar y comprobar el envío de correo antes de activar la recuperación sobre cuentas existentes.

### Simulación local de recuperación por correo — 2026-12-04

Se ejecutaron correctamente los 12 casos de tests/test_forgot_password.py contra aroma_emma_pr8 en revisión 0009. Se utilizaron cuentas temporales dentro de transacciones revertidas y mensajes capturados en memoria o llamadas de envío simuladas, sin entregar correos externos. La suite comprueba la contraseña temporal, el cambio obligatorio posterior, la invalidación de credenciales anteriores y sesiones, el límite de frecuencia, las respuestas para cuentas desconocidas o inactivas y el tratamiento de fallos del envío, entre otros casos.

Se compararon antes y después los conteos y las huellas de todas las tablas públicas: sus filas permanecieron exactamente iguales. Los tres usuarios existentes conservaron contraseñas y roles, y el inventario no cambió. Las secuencias de identificadores pueden avanzar al crear cuentas temporales aunque sus filas se reviertan. La evidencia local quedó fuera del repositorio, en revision-frontend/prueba-correo-local-2026-12-04/resultado.json.

Esta prueba utiliza la aplicación mediante TestClient; no acredita la entrega real por Gmail ni una prueba visual con el servidor encendido. El entorno local sigue sin proveedor de correo configurado. Para completar la prueba real falta disponer de la configuración del Gmail/Google Apps Script del proyecto y una cuenta de prueba con bandeja accesible; no activar todavía la recuperación en las tres cuentas existentes. No se modificó código funcional ni configuración persistente, no se creó un commit y no se publicó nada.

### Recuperación real en la web publicada, confirmada por Emma — 2026-12-04

Después de que Adriana configurara el correo, se comprobó mediante consultas públicas que la API publicada respondía con estado y base de datos correctos y exponía POST /auth/forgot-password. Esta comprobación de lectura no validaba por sí sola la entrega del correo ni permitía inspeccionar las variables privadas de Render.

Emma creó en la web publicada una cuenta de prueba con un correo de la empresa y rol Solo lectura. Realizó personalmente la recuperación, confirmó la recepción del mensaje, completó el acceso y el cambio de contraseña, y confirmó un nuevo inicio de sesión con su contraseña elegida. También confirmó que podía consultar Productos y Movimientos sin acciones para crear, editar o autorizar. El flujo manual queda aprobado según su confirmación; no se presenta como observación directa del agente ni como una prueba nueva de escrituras manipuladas contra la API.

No se guardaron contraseñas ni códigos. No se configuró el envío real en la computadora local: este resultado corresponde a la web publicada y complementa la simulación local de 12 pruebas. Esta actualización es solo documentación local, sin commit ni publicación en GitHub.

### Comprobación automática de Support e importación — 2026-12-04

Se ejecutaron tests/test_support_panel.py y tests/test_importer.py: 29 pruebas aprobadas, sin fallos, errores ni casos omitidos. Se comprobó el panel técnico reservado a Support, el rechazo de acceso a datos de bodega, la administración permitida de usuarios y la imposibilidad de crear o editar otras cuentas Support por esos endpoints. Las pruebas de servidor sustituyen la identidad del rol mediante fixtures; este resultado no acredita un inicio de sesión JWT como Support ni una revisión visual del panel.

Importación cubrió plantilla, permisos, previsualización sin guardar, carga completa de productos/stock/lotes/categorías/máquinas/proveedores, trazabilidad del movimiento inicial autorizado, bloqueo de todo el archivo ante errores, decisiones sobre registros existentes, CSV con decimales y módulos desactivados. Los datos temporales se revirtieron al finalizar. Las huellas y conteos de todas las tablas públicas antes y después fueron idénticos: siguen los 3 usuarios, 1 producto, 2 lotes, 11 movimientos y 11 detalles originales. Las secuencias pueden avanzar aunque las filas se reviertan.

En frontend se ejecutaron ImportPage.test.tsx y permissions.test.ts: 10 pruebas aprobadas en 2 archivos. Cubren errores que impiden confirmar, elección de filas existentes, diálogo de confirmación, archivo ilegible, formato no admitido y permisos de los cuatro roles. Las llamadas de importación se simulan en estas pruebas de componentes; no equivalen a una carga manual por navegador contra el servidor.

Los registros y el informe comparativo se conservaron fuera del repositorio en revision-frontend/support-importacion-2026-12-04. Emma confirmó que no dispone de cuenta Support: su revisión visual queda pendiente de un acceso autorizado del equipo. También sigue pendiente la revisión manual actual de la pantalla de importación conectada al servidor, diferenciada de las pruebas automáticas aprobadas. No se creó una cuenta Support persistente ni se cambiaron roles existentes. No se modificó código funcional, no se creó un commit y no se publicó nada.

### Preparación de importación manual local — 2026-12-06

Emma aportó capturas de la vista previa: primero se detectaron una unidad inexistente y un valor No colocado en Stock máximo; después quedó solo el error de unidad y, al usar u, una fila nueva lista para importar. Las capturas no incluyen la dirección del navegador ni demuestran por sí solas el entorno utilizado o el estado del botón de confirmación fuera del área visible. No se confirmó una carga en estos pasos.

Se consultó exclusivamente aroma_emma_pr8 en revisión 0009: PRUEBA-IMPORTACION no existe allí, el único producto original PR8-CACAO conserva stock 11, y siguen las tres cuentas con roles Coordinator, Operator y Read-only, sin Support. La ausencia en esta base no acredita el estado de una posible vista previa realizada en la web publicada. Se guardó un estado previo de tablas, producto y lotes fuera del repositorio, en revision-frontend/importacion-manual-2026-12-06/estado_antes.json, para comparar después de una importación manual pendiente.

Se encendieron la API local en 127.0.0.1:8000 y Vite en 127.0.0.1:5173. El primer proceso de Vite no aceptó conexiones y se reinició únicamente ese proceso del proyecto con acceso de red. Se verificaron HTTP 200 en /productos/importar y estado ok/database ok en /health a través del frontend. Estos son controles HTTP, no una comprobación de sesión de navegador. Sigue pendiente entrar como coordinadora local, preparar y confirmar una importación pequeña de prueba y revisar su persistencia. No se cambió código funcional, no se crearon usuarios ni se confirmó una importación; no se publicó nada.

### Cierre de importación manual confirmado por Emma — 2026-12-06

Emma confirmó que ya completó la carga manual desde la pantalla, la comprobación del producto con stock inicial y su persistencia después de recargar. Se registra como prueba manual completada según su confirmación, sin repetir la carga ni crear más datos de ejemplo. No se realizó una nueva consulta de la base ni una comparación posterior con estado_antes.json en este cierre; no se atribuyen al agente una observación directa, un código de producto o cantidades nuevas no verificados.

La importación manual deja de estar pendiente. Permanecen la revisión visual de Support con un acceso autorizado del equipo y la comprobación en un teléfono físico. No se repitieron pruebas automáticas porque únicamente se actualizó documentación. No se modificó código funcional, no se creó un commit y no se publicó nada.

### Cierre comunicado de Support y celular físico — 2026-12-06

Emma informó que Adriana ya realizó las comprobaciones visuales de Support solicitadas. Se registra como resultado comunicado por Emma sobre la revisión de Adriana, sin atribuir al agente observación directa del panel ni acceso a una cuenta Support. Después de la guía para abrir la web publicada en un teléfono físico con Solo lectura y revisar Inicio, Productos, detalle de producto y Movimientos, Emma confirmó que todo estaba revisado. Se registra completada esa comprobación de navegación, legibilidad y consulta en celular según su confirmación; no se documentaron modelo del teléfono, navegador ni capturas adicionales.

Con estas confirmaciones se cierran los pendientes manuales de importación, panel Support y consulta en celular acordados para esta ronda. No equivalen a certificar todos los flujos en todos los dispositivos ni a repetir las pruebas automáticas contra el despliegue público. Continúa pendiente guardar en commit y preparar la publicación de la documentación local de AC-53 y de estas verificaciones. Solo están modificados docs/contexto_proyecto.md y docs/flows/identidad-visual.md; no se ha creado un commit ni publicado cambios en este cierre.

### Simulación independiente con inventario de la empresa — 2026-12-06

Con autorización de Emma se analizó el Excel suministrado por la empresa, se conservó una copia idéntica por SHA-256 y se prepararon dos archivos externos al repositorio: una copia compatible con el importador y un informe de revisión. Se encontraron 85 filas de productos, aunque las instrucciones del original mencionan 64. Cinco productos se apartaron de la carga: dos sin unidad ni cantidad, dos con vencimiento indicado solo como año (uno además sin lote) y uno con fecha vencida. No se completaron esos datos mediante supuestos. Los 85 productos carecen de mínimos y máximos: en la simulación se usa el mínimo 0 del importador y el máximo vacío, sin considerarlos umbrales aprobados por la empresa. Se conservaron las categorías originales y se normalizaron las unidades reconocidas a u y L.

Se creó aroma_empresa_demo_20261206 en el mismo PostgreSQL local, con las migraciones oficiales hasta 0009. Solo se copiaron las tres cuentas locales conservando sus contraseñas y roles, y la configuración visual, con un nombre que identifica la demostración. No se copiaron productos ni movimientos antiguos. La demostración usa API 127.0.0.1:8001, frontend 127.0.0.1:5174 y su propia clave JWT; no se modificaron backend/.env ni la configuración funcional del repositorio. El envío de correo permanece desactivado en esta base.

Se importaron por HTTP 80 productos con 80 filas de stock y tres lotes. Pasaron 14 comprobaciones del procedimiento: integridad del archivo preparado; vista previa sin escritura; confirmación de carga; persistencia y suma de lotes; entrada por operador y autorización exclusiva de coordinador; salida; ajuste; rechazo; bloqueo de salida superior al disponible; AC-53; permisos de Solo lectura e importación; bloqueo de reimportación del stock existente; exportación Excel conciliada por código y cantidad y descarga CSV; conservación del Excel original y de todas las filas de aroma_emma_pr8 por huellas comparativas. La autenticación utilizó JWT firmados en memoria para las cuentas locales copiadas, sin sustituir los permisos ni guardar tokens. Son comprobaciones HTTP contra un servidor real, no pruebas visuales ejecutadas por empleados de la empresa.

Las existencias finales coinciden con las suministradas para los 80 productos: 125 u y 14 L, expresadas por separado. Quedan seis movimientos de demostración: cuatro autorizados (carga, entrada, salida y ajuste) y dos rechazados; no hay solicitudes pendientes de esta ejecución. Se generó un respaldo de la base de demostración y se verificó su catálogo, sin hacer una restauración de prueba. Archivos, configuración privada, evidencias y resumen para la presentación permanecen fuera del repositorio, en revision-frontend/empresa-2026-12-06. Ambos Excel preparados pasaron verificaciones de formato y fórmulas y se revisaron mediante imágenes de sus hojas; el inventario exportado por la aplicación también se concilió.

Se comprobó HTTP 200 y health ok/database ok a través de la dirección 127.0.0.1:5174. Falta la sesión de navegador para observar y capturar esta demostración concreta. No se cargó inventario en producción, no se alteró el archivo original ni la base anterior, no se cambió código funcional y no se publicó nada. El avance se presenta como pruebas con datos suministrados por la empresa; el conteo físico actual y la validación de los datos por la empresa siguen pendientes.

### Revisión visual directa de la demostración y correcciones — 2026-12-06

Después de que Emma eligiera personalmente una contraseña mediante un enlace local y entrara como Coordinator, se revisó su sesión de navegador en la demostración. Se observaron Inicio con 80 productos activos en cuatro categorías y cero pendientes; búsqueda por código y filtro Repuestos con cuatro resultados; ficha HER-001; los tres lotes; historial con cuatro movimientos autorizados y dos rechazados; detalle de la carga inicial y sus 80 productos; navegación Más y descarga Excel desde Exportar. El archivo descargado desde la pantalla se concilió por código y cantidad con las 80 filas preparadas.

Se revisaron escritorio a 1366×900 y ancho móvil a 390×844. Inicio, nombre largo de producto, lotes y movimientos no provocaron desbordamiento horizontal de página en los controles realizados. El selector de estados de Movimientos conserva su desplazamiento horizontal interno; esto no es una prueba en un teléfono físico. Se restableció el tamaño normal y se dejó Inicio abierto. Se conservaron diez capturas finales y una galería local, excluyendo de la galería las imágenes anteriores a las correcciones.

La revisión detectó y corrigió tres problemas únicamente en frontend: fmtDate interpretaba fechas de calendario como UTC y restaba un día al mostrarlas en Ecuador; StockMeter recibía como cero un máximo ausente; y la insignia de un lote numerado pero sin fecha decía Sin lote. Ahora las fechas sin hora conservan su día local, las marcas de tiempo mantienen su conversión UTC, el máximo ausente se describe como sin definir sin ocultar un cero explícito, y los lotes sin fecha se identifican como Sin vencimiento. No se modificó el backend ni el esquema.

Las pruebas de regresión reprodujeron los fallos antes de corregirlos. La suite completa aprobó 84 casos en 16 archivos con TZ=America/Guayaquil después de corregir fecha y máximo. Después del último ajuste de etiqueta se aprobaron dos pruebas adicionales de ProductLotsPage en un archivo y se repitió correctamente la compilación. Sigue el aviso conocido de paquete JavaScript superior a 500 kB, sin impedir la compilación. Tras la última recarga no aparecieron errores nuevos del navegador; un error transitorio de contexto durante la recarga en caliente anterior no persistió.

Las huellas anteriores y posteriores de productos, lotes, movimientos, detalles, categorías, unidades, usuarios y configuración fueron idénticas durante esta revisión: 80 productos, tres lotes, seis movimientos y 85 detalles. No se crearon nuevas operaciones ni se cambiaron datos desde las pantallas. Evidencias: revision-frontend/empresa-2026-12-06/revision-visual, fuera del repositorio. Se actualizó el resumen para presentar el avance. Las correcciones funcionales de frontend, sus tres archivos nuevos de pruebas y la documentación siguen locales, sin commit ni publicación; no se subieron los datos de empresa a producción. Los cinco registros excluidos y los mínimos/máximos ausentes siguen pendientes de confirmación por la empresa.

### Guardado local autorizado para revisión — 2026-12-06

Emma autorizó guardar el avance y preparar su revisión sin publicarlo. Se reúnen en la rama local codex/frontend-fechas-lotes las tres correcciones visuales, sus pruebas y la documentación acumulada de AC-53 y de las verificaciones posteriores. El alcance funcional sigue limitado al frontend; la evidencia de AC-53 documenta la validación que ya estaba implementada en main.

Los Excel, respaldos, bases, capturas con datos de la empresa, configuración privada y credenciales permanecen fuera del repositorio y del commit. El borrador de PR se prepara como archivo local externo, sin abrir ni actualizar una PR remota. Se conserva el respaldo previo al commit y después se comprueba origin/main para determinar si es necesario integrar cambios del equipo antes de publicar. No se solicita Jira para este paso, conforme a la indicación anterior de Emma de dejarlo pendiente.

### Integración local con main y validación final — 2026-12-06

Se guardaron los once archivos revisados en el commit local f1988cf y se consultó origin/main. La rama remota había avanzado de 10c5be5 a ae5ed47 con cinco commits: corrección de recuperación por correo, manual de usuario ilustrado y pruebas E2E. Se integraron sin conflictos en la rama codex/frontend-fechas-lotes mediante el commit local b9f8528 y se adelantó main local a ae5ed47. No se hizo merge en GitHub ni se publicó la rama.

La corrección de correo incorporada del equipo comprueba que haya proveedor y guarda la nueva contraseña solo si el envío resulta correcto; si falla, revierte y conserva la anterior. Esto sustituye el comportamiento anterior descrito en las notas históricas de recuperación. No añade migraciones: ambas bases permanecen en 0009. Se actualizaron las dependencias de main sin alterar sus archivos de versiones y se reiniciaron exclusivamente los servidores locales del proyecto; /health respondió ok/database ok a través de los frontends 5173 y 5174.

Tras integrar main, la suite completa del frontend aprobó 86 pruebas en 17 archivos con TZ=America/Guayaquil y npm run build fue correcto, con el aviso conocido de paquete mayor de 500 kB. Las 13 pruebas actualizadas de recuperación por correo también pasaron con cuentas temporales, transacciones revertidas y envío simulado; todas las filas de aroma_emma_pr8 conservaron sus huellas. No se enviaron correos ni se cambiaron las contraseñas existentes. Las nuevas E2E de main, la suite completa de pytest y Ruff no se ejecutaron en este cierre y no se presentan como aprobadas aquí.

El diff frente a origin/main contiene solo las correcciones propias del frontend, sus tres archivos de pruebas y los dos documentos revisados: once archivos en total, sin cambios propios al backend, esquema, dependencias o configuración de Vite. El título y el cuerpo del borrador de PR, los registros de validación y la preparación para publicar se conservan fuera del repositorio en revision-frontend/preparacion-pr-2026-12-06. Los resultados de esta integración se guardan en un commit local adicional de documentación; publicar y abrir la PR queda pendiente de autorización posterior.
