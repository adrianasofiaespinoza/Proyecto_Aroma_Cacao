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

Al cierre del 30 de noviembre, Importación y el panel Support seguían sin confirmación manual posterior a integrar main. El rechazo de ajustes duplicados con producto y lote se comprobó posteriormente contra la API local, como se detalla al final de este documento. La revisión visual previa con datos de ejemplo y las pruebas antiguas de la PR de lotes no sustituyen las comprobaciones pendientes. El alcance adicional del 4 de diciembre se registra al final; el funcionamiento en teléfono físico sigue sin comprobarse.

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

### AC-53: ajustes duplicados contra la API local — 2026-11-30

Con autorización de Emma se realizaron tres peticiones HTTP reales a `POST http://127.0.0.1:8000/movements` con `type: ADJUSTMENT`, el producto PR8-CACAO (41) y los lotes A (14) y B (15). Se confirmó primero el destino exclusivo `aroma_emma_pr8` y la autorización automática desactivada. La pantalla actual solo permite una línea; estos casos se enviaron directamente a la API, sin modificar el frontend.

| Caso | Líneas enviadas | Respuesta |
| --- | --- | --- |
| Conteos contradictorios | A: 4; A: 7 | HTTP 400, duplicado de producto y lote |
| Conteo idéntico repetido | A: 3; A: 3 | HTTP 400, duplicado de producto y lote |
| Rechazo completo después de otro lote | A: 3; B: 8; A: 7 | HTTP 400, duplicado de producto y lote |

Los tres devolvieron `Duplicate product and lot in ADJUSTMENT movement`. Después de cada intento se compararon conteos y huellas de todos los registros de product, lot, movement, movement_detail y alert, además de las secuencias de movimientos/detalles. No hubo cambios. Permanecen 1 producto, 2 lotes, 11 movimientos, 11 detalles y 1 alerta. El producto mantiene 11 kg; A 3 kg y B 8 kg. Ninguna de estas peticiones creó una solicitud ni autorizó movimientos.

La API se autenticó como la coordinadora local existente mediante un token de prueba de dos minutos generado en memoria con la función de la aplicación, sin guardarlo o imprimirlo y sin crear refresh tokens ni cambiar contraseñas/roles. Esto no prueba el flujo de login ni la protección ante escrituras de roles sin permiso. Los casos sin lote y la aceptación de combinaciones distintas no se ejercitaron en esta prueba HTTP, para no crear productos o movimientos adicionales en la base conservada.

Se conservó un informe local con las peticiones, respuestas y huellas antes/después, sin credenciales. No se modificó el código funcional, no se publicaron estos resultados adicionales en GitHub y no se hizo merge.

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

## Comprobaciones adicionales — 2026-12-04

- **Recuperación en la web publicada:** Emma confirmó personalmente recepción del correo en una cuenta de prueba de la empresa, cambio de contraseña, nuevo acceso y permisos de Solo lectura. No se guardaron credenciales. Esta confirmación no constituye una revisión del resto del despliegue.
- **Support e importación, servidor local:** 29 pruebas aprobadas entre test_support_panel.py y test_importer.py, con identidades de rol sustituidas y transacciones revertidas. Se verificaron permisos, plantilla, previsualización, importaciones válidas, bloqueo por errores y actualización opcional de registros existentes. Todas las tablas públicas conservaron las mismas filas y huellas al terminar; las secuencias pueden avanzar.
- **Frontend:** 10 pruebas aprobadas entre ImportPage.test.tsx y permissions.test.ts. Las llamadas del importador se simulan en las pruebas de componentes. No se repitió la compilación ni la suite completa en este paso, porque no se cambió código funcional.
- **Pendientes manuales:** revisión actual por navegador de Importación conectada al servidor y panel Support. Emma no tiene acceso Support; no se creó una cuenta persistente ni se cambiaron roles para esta revisión. El teléfono físico sigue sin comprobarse.

Informes y registros locales: revision-frontend/support-importacion-2026-12-04, fuera del repositorio. La documentación queda local, sin commit ni publicación nueva en GitHub.

## Cierre de importación manual — 2026-12-06

Emma confirmó que completó la importación desde la pantalla, comprobó el producto y su stock inicial, y verificó que persistieran al recargar. La carga manual se considera completada según su confirmación. No se repitió la importación ni se añadieron datos de prueba durante esta actualización; tampoco se hizo una verificación adicional directa del estado posterior de la base.

Quedan pendientes la revisión visual del panel Support, para la que Emma no dispone de un acceso autorizado, y la prueba en teléfono físico. Las pruebas automáticas de Support e importación ya aprobadas conservan el alcance descrito arriba. Esta actualización es solo documentación local, sin commit ni publicación.

## Cierre de Support y celular físico — 2026-12-06

Emma informó que Adriana completó la revisión visual de Support y confirmó que finalizó la revisión guiada en teléfono físico de la web publicada: Inicio, Productos, detalle de producto, Movimientos y navegación con Solo lectura. Son resultados comunicados por Emma; el agente no observó directamente estas sesiones. No se registraron modelo, navegador ni capturas adicionales del teléfono.

Los pendientes manuales acordados para esta ronda quedan cerrados según esas confirmaciones y la importación manual anterior. Se conserva el alcance específico de cada prueba: no se certifican todos los dispositivos ni se presentan las pruebas automáticas locales como pruebas ejecutadas contra producción. La documentación de cierre sigue local, pendiente de commit y publicación autorizados.

## Demostración con datos suministrados por la empresa — 2026-12-06

Se preparó una instalación local independiente en 127.0.0.1:5174, con la base aroma_empresa_demo_20261206 y API en el puerto 8001. Contiene 80 productos y tres lotes procedentes del Excel recibido; cinco registros se apartaron por información incompleta o vencida. No se modificó el frontend para esta demostración ni se mezclaron los productos con aroma_emma_pr8.

El procedimiento aprobó 14 comprobaciones HTTP de carga, movimientos, permisos, AC-53, exportación y conservación de los datos originales. Las cantidades finales coinciden con las suministradas para las filas cargadas. Los mínimos ausentes se representan con el 0 predeterminado del importador y los máximos permanecen vacíos; las alertas no equivalen a reglas de stock bajo validadas por la empresa. Se conservan fuera del repositorio la revisión de datos, el respaldo y un resumen para presentar el avance.

La dirección responde y su conexión a la API está comprobada. Aún no se observó una sesión de navegador de esta demostración concreta ni se guardaron capturas de ella. Las pruebas y la revisión visual anteriores mantienen su alcance: no se atribuye a la empresa una validación que todavía no ha realizado.

### Revisión directa posterior con sesión de coordinadora — 2026-12-06

Se completó la revisión por navegador de Inicio, búsqueda/filtro de productos, ficha HER-001, los tres lotes, historial, detalle de carga inicial, menú móvil y exportación Excel. El archivo descargado coincide por código y cantidad con las 80 filas del inventario preparado. Se guardaron diez capturas finales y una galería local en revision-frontend/empresa-2026-12-06/revision-visual. Los tamaños comprobados fueron 1366×900 y 390×844; el tamaño normal se restableció al finalizar. Las páginas comprobadas a 390 px no desbordaron horizontalmente; el grupo de filtros de estado tiene desplazamiento interno.

Se corrigieron solo en frontend la fecha de calendario que aparecía un día antes en Ecuador, el máximo ausente convertido en cero en la descripción de stock, y la etiqueta Sin lote de un lote numerado sin vencimiento. Las fechas de hora del servidor mantienen la interpretación UTC. La suite completa posterior a las dos primeras correcciones aprobó 84 pruebas; las dos pruebas adicionales de lotes y la compilación final también fueron correctas después del último ajuste. El aviso conocido de tamaño de paquete sigue sin bloquear el resultado.

Productos, lotes, movimientos, detalles, categorías, unidades, usuarios y configuración conservaron exactamente las mismas filas durante la revisión, comprobado por huellas. Las correcciones y la documentación siguen locales y sin commit; no se publicó ni se cargó inventario en producción. Esta sesión de prueba fue operada por el agente con autorización de Emma y no equivale a validación de los datos por la empresa.

### Guardado e integración local para revisión — 2026-12-06

Con autorización de Emma se guardaron las correcciones y su evidencia en la rama local codex/frontend-fechas-lotes, se integró origin/main en ae5ed47 sin conflictos y se preparó un borrador de PR externo al repositorio. Después de integrar se aprobaron las 86 pruebas del frontend en 17 archivos y la compilación completa. También pasaron las 13 pruebas actualizadas de recuperación por correo del equipo, sin cambiar las filas de la base de pruebas ni enviar correos. Las nuevas E2E incorporadas por main no se ejecutaron en este cierre. No se publicó nada ni se hizo merge en GitHub; los archivos de empresa y las credenciales permanecen fuera del commit.
