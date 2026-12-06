# Pruebas End-to-End (Playwright)

Un navegador real (Chromium) usa el frontend, que llama al backend FastAPI, que guarda en PostgreSQL. No se simula ninguna capa. Agregadas el 2026-12-06 para la presentación final.

## Los tres niveles de pruebas del proyecto

| Nivel | Herramienta | Dónde | Qué prueba |
|---|---|---|---|
| **Integración del backend** | pytest + TestClient | `backend/tests/` | Cada endpoint contra una PostgreSQL real: reglas de negocio, permisos, concurrencia. Sin navegador. |
| **Componentes del frontend** | Vitest + Testing Library | `frontend/src/**/*.test.tsx` | Pantallas y componentes en jsdom, con la API simulada. |
| **End-to-End** | Playwright Test | `frontend/e2e/*.spec.ts` | El sistema completo, como lo usa una persona. |

## Cómo se ejecutan

Desde `frontend/`, con el contenedor `aroma-postgres` encendido y `backend/.env` configurado:

```bash
npm run e2e          # sin ventana, ~25 s
npm run e2e:demo     # con el navegador visible, más lento y con video de cada prueba
npm run e2e:report   # abre el informe HTML de la última ejecución
```

`playwright.config.ts` hace todo lo demás:

1. Recrea la base **`aroma_e2e`**, vacía (`e2e/prepare_db.py`): aplica las migraciones y crea un usuario por rol. Nunca toca `aroma_inventory`; el script se niega si el nombre no termina en `_e2e`.
2. Levanta el backend en el puerto **8010** y el frontend en el **5180**, aparte de los de desarrollo (8000 y 5173).
3. Corre las pruebas en orden, una a la vez, porque cuentan una historia sobre la misma base.

Resultados: `frontend/e2e-report/` (informe HTML) y `frontend/e2e-results/` (trazas, capturas y videos). Los dos están en `.gitignore`.

En el CI corren en el trabajo **e2e** de `.github/workflows/ci.yml`, que sube el informe como artefacto. No bloquea el check `validate`.

## Qué cubren (16 pruebas)

| Archivo | Pruebas |
|---|---|
| `01-autenticacion.spec.ts` | Credenciales incorrectas → «Correo o contraseña incorrectos». Sin sesión, una ruta interna lleva al login. El coordinador entra y ve el panel y todos los módulos. |
| `02-productos.spec.ts` | Campos obligatorios. Registro de `DEMO-RD-6206` con categoría, unidad, stock inicial 4 y mínimo 6. Código duplicado rechazado por el backend (409). Búsqueda, «Stock bajo» y edición. Desactivar, filtro de inactivos y reactivar (eliminación lógica). |
| `03-inventario.spec.ts` | El operador pide una entrada de 10: queda Pendiente. Una salida de 50 se bloquea («Máximo disponible: 4»). El coordinador autoriza y el stock sube de 4 a 14. El historial muestra quién la pidió y que está autorizada. |
| `04-permisos.spec.ts` | Solo lectura no ve acciones de edición ni puede abrir `/productos/nuevo`. La API responde 403 a un `POST /products` de solo lectura y 401 sin token. Un operador no puede autorizar (403). |

## Base de demostración para grabar

`e2e/prepare_demo_db.py` copia `aroma_inventory` en `aroma_demo` y cambia los usuarios de la copia por personas de ejemplo. Instrucciones al inicio del archivo.
