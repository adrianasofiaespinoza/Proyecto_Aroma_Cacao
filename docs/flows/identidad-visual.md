# Identidad visual del frontend

## Alcance

La instalación de Aroma Cacao utiliza el logo transparente proporcionado por la empresa y una fotografía de la cosecha en el inicio de sesión. El tema base combina naranja, café y beige. El inicio de sesión, Inicio, Productos, Movimientos, Préstamos, Máquinas, Proveedores, Usuarios, Configuración, Mi cuenta y el menú móvil Más comparten esta identidad.

Los cambios afectan la presentación. Se conservan las rutas, los formularios, las validaciones, los permisos y las llamadas existentes a la API. No requieren migraciones ni cambios en el backend.

## Marca guardada y valores de respaldo

- `frontend/src/config/identity.ts` resuelve el nombre y el logo para el acceso y el marco de la aplicación. El nombre completo y el logo guardados por soporte tienen prioridad sobre el respaldo local.
- Si todavía no se cargó la configuración y aparece el nombre genérico, esta instalación muestra la identidad de Aroma Cacao. Una empresa configurada con otro nombre no recibe su logo ni fotografía.
- Para los colores originales por defecto (`#0b6e4f` y `#f2a900`), Aroma Cacao muestra el nuevo tema naranja, café y beige. Otras combinaciones guardadas por soporte conservan sus colores principales, de acento y de navegación, calculados con `deriveTheme`, también en los diálogos y en el tema oscuro. Los fondos neutros mantienen el acabado del rediseño.
- El logo incorporado en `frontend/public/brand/` es un recurso estático del frontend. No se sube a la base de datos ni cambia los límites de carga de Configuración.

## Uso por rol

La navegación y las acciones siguen dependiendo de los permisos existentes. El coordinador ve las reglas de autorización en Configuración; soporte conserva la configuración completa de la empresa. Mi cuenta mantiene el formulario de cambio de contraseña y su validación. Revisar la apariencia no requiere cambiar contraseñas ni ejecutar acciones administrativas.

La integración con main del 29 de noviembre conserva el acceso a `/recuperar` desde «¿Olvidaste la contraseña?» y los componentes compartidos de cambio de contraseña y códigos de recuperación. Exportar, Importar y el inicio de soporte utilizan el marco visual común; sus permisos y acciones se conservan. Las pantallas públicas de recuperación y primer cambio de contraseña mantienen los componentes incorporados por el equipo.

## Adaptación y accesibilidad

En computadora se utiliza el menú lateral, con desplazamiento para ventanas de poca altura. En celular se conserva la navegación inferior y el menú Más; las tablas se muestran como tarjetas según las reglas existentes. Las acciones de Usuarios se apilan para evitar que sus textos queden cortados. Los campos de Mi cuenta pasan de tres columnas a una. Se mantienen etiquetas, foco de teclado, mensajes de error y las distinciones de advertencia y peligro.

## Validación y límites

Ejecutar `npm run build` y `npm test` desde `frontend/`. Las comprobaciones de identidad cubren el nombre configurado, el logo personalizado, el respaldo local, otras empresas y los colores personalizados.

Después de integrar main: compilación correcta y 70 pruebas aprobadas en 13 archivos. Una prueba adicional comprueba que el login conserva la fotografía y permite navegar a recuperación. La compilación muestra un aviso de tamaño del paquete JavaScript (más de 500 kB), sin impedir la generación del frontend.

La revisión visual inicial utilizó datos de ejemplo aislados, con las operaciones de guardado desactivadas. Esas capturas no demuestran persistencia ni operaciones contra la API. Posteriormente se realizó la revisión integrada local indicada a continuación.

### Pruebas integradas locales confirmadas por Emma — 2026-11-30

Entorno: frontend local, API local y PostgreSQL 17 en la base exclusiva de pruebas `aroma_emma_pr8`, actualizada mediante las migraciones oficiales hasta `0008`. Se conservó una copia de seguridad anterior. Estas migraciones ya pertenecen a main; el rediseño no añade migraciones propias.

| Pantalla o flujo | Resultado confirmado |
| --- | --- |
| Acceso | Emma eligió una contraseña nueva mediante el enlace de restablecimiento y pudo iniciar sesión. |
| Inicio y Productos | Cargan correctamente; la suma de las cantidades de los lotes coincide con el stock del producto. |
| Entrada autorizada | El stock y el lote B aumentan en 1 y mantienen sus valores al recargar. |
| Salida autorizada | El stock disminuye en 1. |
| Solicitud rechazada | Las cantidades no cambian después de rechazar y recargar. |
| Ajuste autorizado | Al enviar como conteo la cantidad existente, las cantidades se mantienen al recargar. |
| Usuarios y Configuración | Cargan sin errores ni textos cortados según la revisión de Emma. |
| Vista de tamaño móvil | Emma confirmó que completó la revisión guiada. No se confirmó una prueba en teléfono físico. |
| Exportar | Emma confirmó que las descargas de Excel y CSV funcionaron correctamente. |

Las pruebas manuales fueron ejecutadas por Emma en el navegador y sus resultados fueron comunicados en el chat; no constituyen nuevas pruebas automatizadas. El último resultado automatizado sigue siendo el del 29 de noviembre: 70 pruebas aprobadas en 13 archivos y compilación correcta. No se repitió la suite para esta actualización de documentación.

No se confirmó una nueva prueba manual del rechazo de ajustes duplicados, de importación ni del panel Support después de integrar main. La revisión visual previa con datos de ejemplo y las pruebas antiguas de la PR de lotes no sustituyen esas comprobaciones. Tampoco se verificó el despliegue público ni el funcionamiento en teléfono físico.

### Verificación directa de la interfaz del operador — 2026-11-30

Después de que Emma restableciera la contraseña e iniciara sesión con la cuenta de prueba Operator, se comprobó la interfaz conectada a la API local mediante control del navegador:

- Productos y Lotes permiten consultar; no aparecen crear, importar ni editar productos o lotes.
- El operador creó la entrada de prueba `MOV-0129`, de 1 kg para `PR8-CACAO` y el lote vigente `PR8-LOTE-A`, con el motivo «Prueba local de permisos Operator: no autorizar, revisión del frontend».
- La solicitud queda pendiente, persiste al recargar y no presenta botones de autorización o rechazo. No se aplicó al stock: el producto mantiene 11 kg, el lote A 3 kg y el lote B 8 kg. El lote B figura vencido; se utilizó el A vigente.
- La navegación directa a `/usuarios` devuelve a Inicio; `/configuracion` redirige a `/cuenta`, que solo presenta el cambio de contraseña y la gestión de su propio código de recuperación.
- El menú del perfil no ofrece Configuración; sí permite exportar, gestionar la propia contraseña y cerrar sesión.

Al finalizar la comprobación de Operator, la solicitud quedó pendiente; su cierre posterior se detalla al final de este documento. No se borró ni autorizó, no se cambiaron roles y no se ejecutaron acciones de contraseña durante la revisión. Esta evidencia valida la interfaz y las solicitudes realizadas; no demuestra por sí sola el rechazo de llamadas API manipuladas fuera de la interfaz.

Se conservaron capturas locales de escritorio y de Usuarios a 375 píxeles, además de las capturas de la sesión Operator. No se publicaron en GitHub. La verificación posterior de Read-only se detalla a continuación.

### Verificación directa de la interfaz de Solo lectura — 2026-11-30

Emma restableció la contraseña e inició sesión con la cuenta de prueba Read-only. Mediante el navegador se comprobó lo siguiente contra la API local:

- Inicio muestra información sin acciones para pedir entradas, salidas, préstamos o devoluciones.
- Productos y Lotes permiten consultar. No presentan controles para crear, importar, editar productos ni administrar lotes. El producto conserva 11 kg, el lote A 3 kg y el lote B 8 kg.
- Movimientos permite consultar el historial y abrir la solicitud pendiente MOV-0129. No muestra Nueva solicitud ni botones de autorización o rechazo en el detalle pendiente.
- Entrar directamente en `/movimientos/nueva` redirige a `/movimientos`, sin mostrar el formulario de creación. Entrar en `/usuarios` redirige a Inicio; `/configuracion` redirige a `/cuenta`.
- Préstamos, Máquinas y Proveedores cargan sus estados vacíos sin controles de crear, prestar o devolver. Al no existir registros en esos módulos, no se verificaron acciones sobre filas existentes.
- El menú personal ofrece temas, exportación, cambio de la propia contraseña y cierre de sesión, sin Configuración administrativa. Se mantiene la gestión de su propia contraseña y recuperación; no se operó sobre esos formularios durante la revisión.

Se guardaron capturas locales y se dejó la sesión en Inicio. No se crearon solicitudes, no se cambiaron datos ni permisos y no se publicó nada. MOV-0129 aún estaba pendiente al terminar esta revisión; su cierre posterior se detalla a continuación. Las comprobaciones corresponden a la interfaz y la navegación conectadas al servidor; no se intentaron escrituras manipuladas directamente contra la API.

### Cierre de la solicitud de prueba como Coordinator — 2026-11-30

Después de que Emma iniciara sesión como coordinadora, se confirmó su rol y se revisó MOV-0129, identificada por su motivo de prueba de permisos Operator. Se rechazó mediante el diálogo de confirmación de la interfaz. El estado Rechazado persiste al recargar y figura sin efecto en stock.

Se comprobaron Productos y Lotes después del rechazo: producto 11 kg, lote A 3 kg y lote B 8 kg, sin cambios respecto a los valores anteriores. Inicio muestra cero solicitudes esperando revisión. La solicitud se conserva en el historial; no fue borrada ni autorizada. La sesión quedó abierta como Coordinator en Inicio. Se guardaron capturas locales del rechazo y de los lotes, sin publicación en GitHub. El cierre de MOV-0129 ya no es una tarea pendiente.

Las capturas y la galería de revisión son artefactos locales; no forman parte del código publicado. Adjuntar las imágenes necesarias a la PR.

## Ajustes pedidos por la usuaria — 2026-11-30

- **El diseño se aplica en todas las pantallas:**
  - Con sesión iniciada, en todas, ya no solo en una lista fija de rutas (`AppLayout.tsx`).
  - Sin sesión: «¿Olvidaste la contraseña?» (`/recuperar`), «Nueva contraseña» (`/restablecer`) y «Elige tu contraseña» (primer ingreso) usan el mismo marco que el login, `pages/AuthFrame.tsx`.
- **Escribir en las ventanas emergentes:** al escribir una letra, el cursor saltaba al botón «Cerrar», por ejemplo en «Nuevo usuario». El componente `Modal` volvía a poner el foco cada vez que cambiaba `onClose`, que es una función nueva en cada render. Ahora guarda `onClose` en una referencia. Prueba: `components/ui/Modal.test.tsx`.
- **Ayuda contextual para «entrada» y «salida»:**
  - Los botones de Inicio llevan una línea que explica qué hace cada uno.
  - En «Nueva solicitud», un ícono (i) junto a «¿Qué quieres hacer?» explica entrada, salida y ajuste. Debajo del selector, un texto describe el tipo elegido.
- **El login cabe en la pantalla:** mide lo mismo que la ventana y se adapta a su alto. Se probó con zoom del navegador de 100, 125 y 150 % y con ventanas de 600 a 1080 px de alto; en todos los casos se ve completo, con el logo entero.
  - **Ventanas de hasta 820 px:** sin el texto de bienvenida.
  - **Ventanas de hasta 720 px:** logo más chico, sin antetítulos y con campos más compactos.
  - **Recuperar, restablecer y primera contraseña** (`AuthFrame long`): tienen más campos y siempre usan la versión compacta. Solo por debajo de unos 620 px de alto se desplaza el formulario.
- **Verificado en el navegador**, sin desplazamiento horizontal: 1280×720, 1366×768, 1893×937 y 390 px.
