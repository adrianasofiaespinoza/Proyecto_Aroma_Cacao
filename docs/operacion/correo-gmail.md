# Correo con Gmail (Google Apps Script)

«¿Olvidaste la contraseña?» envía la contraseña nueva por correo (`docs/flows/usuarios.md`). El plan gratuito de Render bloquea SMTP, así que el backend le pide el envío a un **Google Apps Script** publicado con la cuenta de Gmail del proyecto. Es gratis, sin dominio propio, con un límite de unos **100 correos al día**. Decisión de la usuaria, 2026-12-01.

Los correos salen desde ese Gmail. Conviene usar una cuenta creada para el proyecto, no una personal.

## 1. Crear el script

1. Entra a <https://script.google.com> con el Gmail del proyecto y pulsa **Nuevo proyecto**. Ponle de nombre «Correo bodega».
2. Borra lo que trae `Código.gs` y pega esto:

```javascript
// Envía los correos de la bodega (backend/app/services/mailer.py, EMAIL_BACKEND=gmail_script).
// Solo responde a quien conoce la clave guardada en las propiedades del script.
function doPost(e) {
  var out = function (data) {
    return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
  };
  try {
    var data = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || data.secret !== secret) return out({ ok: false, error: 'clave incorrecta' });
    MailApp.sendEmail({
      to: data.to,
      subject: data.subject,
      body: data.text,
      htmlBody: data.html,
      name: data.sender_name || 'Bodega de mantenimiento'
    });
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

// Ejecútala una vez desde el editor para dar el permiso de enviar correos.
function autorizar() {
  MailApp.getRemainingDailyQuota();
}
```

3. Guarda con el ícono del disquete.

## 2. Guardar la clave

1. Genera una clave en tu computadora:
   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(32))"
   ```
2. En el script, abre **Configuración del proyecto** (el engranaje). En **Propiedades del script**, agrega una con nombre `SECRET` y pega la clave como valor.

La clave nunca se sube a GitHub. Solo va en el script y en Render.

## 3. Dar el permiso y publicar

1. En el editor, elige la función `autorizar` arriba y pulsa **Ejecutar**. Google pide permiso para «Enviar correo electrónico en tu nombre»: acéptalo. Si dice «Google no verificó esta app», pulsa **Configuración avanzada** y luego **Ir a Correo bodega**. Es tu propio script.
2. Pulsa **Implementar → Nueva implementación**. En el engranaje, elige **Aplicación web**. Configura:
   - **Ejecutar como:** Yo.
   - **Quién tiene acceso:** Cualquier usuario.
3. Pulsa **Implementar** y copia la **URL de la aplicación web**. Termina en `/exec`.

«Cualquier usuario» es necesario para que Render pueda llamarlo sin una sesión de Google. Sin la clave, el script no envía nada.

## 4. Variables en Render

En el servicio del backend, abre **Environment** y agrega:

| Variable | Valor |
|---|---|
| `EMAIL_BACKEND` | `gmail_script` |
| `GMAIL_SCRIPT_URL` | la URL que termina en `/exec` |
| `GMAIL_SCRIPT_SECRET` | la misma clave del paso 2 |
| `EMAIL_FROM` | opcional, el nombre que se ve: `Bodega Aroma Cacao <x@x.com>` (el correo se ignora, sale del Gmail) |
| `APP_URL` | opcional, la dirección de Vercel, para el botón «Iniciar sesión» |

Render se reinicia solo al guardar.

## 5. Probar

En el login, pulsa «¿Olvidaste la contraseña?» con un usuario de prueba que tenga un correo real. Si no llega:
- revisa la carpeta de spam;
- en Render, abre **Logs** y busca «El script de Gmail no envió el correo». Ahí sale el motivo (por ejemplo, «clave incorrecta»);
- en script.google.com, abre **Ejecuciones** para ver los errores del script.

Si cambias el código del script, publica con **Implementar → Gestionar implementaciones → Editar → Nueva versión**. Así la URL no cambia.
