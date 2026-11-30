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

No se confirmó una nueva prueba manual del rechazo de ajustes duplicados, de importación, del panel Support ni de los roles Operator y Read-only después de integrar main. La revisión visual previa con datos de ejemplo y las pruebas antiguas de la PR de lotes no sustituyen esas comprobaciones. Tampoco se verificó el despliegue público ni el funcionamiento en teléfono físico.

Las capturas y la galería de revisión son artefactos locales; no forman parte del código publicado. Adjuntar las imágenes necesarias a la PR.
