# Changelog — TAVIK Bot

## v3.2.1 (corrección /s-a, terminal y versión)

### Stickers con audio (`/s-a`)
- Resolución de video citado más robusta: respuesta a video, documento de video, view-once y chat "Tú".
- Reintento con caché por `stanzaId` y último medio del chat cuando WhatsApp no envía `quotedMessage` completo.
- La barra de progreso ya no se detiene en 90 %; avanza hasta completar o usar el fallback (sticker + nota de voz).
- Tiempo de envío nativo ampliado y mensajes de error más claros.

### Terminal (Termux)
- Al conectar no se limpia toda la pantalla; el bloque "Conectado a WhatsApp" permanece legible.
- `start.sh` activa `termux-wake-lock` si está disponible y recuerda la configuración de batería sin restricciones.
- Comprobación de archivos JS/Python ordenada y con resumen.

### Versión y menús
- Versión del paquete y textos visibles actualizados a **3.2.1**.
- `/version`, menús Python y banner de conexión muestran la versión y las novedades.

---

## v3.1.2 (reorganización interna)

### Estructura
- Módulos de comandos agrupados en `src/commands/`.
- Utilidades compartidas agrupadas en `src/utils/`.
- `index.js`, `config.js`, los scripts de Termux, `package.json`, `python/` y los datos de configuración permanecen en la raíz para conservar los puntos de entrada y las rutas de instalación.

### Compatibilidad y mantenimiento
- Actualizadas las importaciones CommonJS y las rutas a los módulos Python y a `soundStickers.json`.
- `start.sh` valida recursivamente todos los archivos JavaScript del proyecto.
- `update.sh` describe los módulos reubicados y muestra el número de versión del paquete en lugar del hash del commit.
- Actualizados los textos de versión visibles a `3.1.2`.

---

## v3.1.0 (corrección integral)

### Configuración
- `loadSettings` acepta claves UPPER_SNAKE y camelCase (migración segura).
- `saveSettings` escribe un formato unificado e incluye `customTexts`.
- `settings.example.json` alineado con el formato real de guardado.
- `/m-set`, `/m-reset`, atajos y `/m-add` llaman a `saveSettings()` (persistencia tras reinicio).

### Scripts
- `sync.sh` reescrito: opciones 1–4 reales, stash seguro, restauración de versiones locales, protección de `settings.json`, sin `git reset --hard` como solución general.
- `update.sh` y `start.sh` coordinados; resolución correcta de `origin/main`.

### Marca / limpiezas
- Sin imagen predeterminada de menú (código muerto eliminado).
- Sin Akinator ni restos funcionales de Freezer en código ejecutable.
- `package-lock.json` versión alineada a 3.1.0.

### Pruebas realizadas en el entorno de corrección
- `node --check` en todos los `.js`
- `bash -n` en start/sync/update
- JSON válidos
- Carga camelCase → guardado UPPER + `customTexts` persistente
- sync: conservar local, sobrescribir remoto, settings protegido, cancelación
