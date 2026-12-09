# Changelog — TAVIK Bot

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
