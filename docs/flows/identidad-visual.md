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

La revisión visual local utiliza datos de ejemplo aislados, con las operaciones de guardado desactivadas. Las capturas no demuestran persistencia, inicio de sesión real, autorizaciones ni cambios de contraseña contra la API. La prueba integrada con el servidor y la base local actualizados queda pendiente y debe realizarse por separado antes de dar por validado el flujo completo.

Las capturas y la galería de revisión son artefactos locales; no forman parte del código publicado. Adjuntar las imágenes necesarias a la PR.
