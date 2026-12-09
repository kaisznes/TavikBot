# TAVIK Bot

Bot de WhatsApp multitarea basado en [Baileys](https://github.com/WhiskeySockets/Baileys).

**Versión:** 3.1.2


## Estructura del proyecto

```text
Tavik-Bot/
├── index.js                  # Punto de entrada Node.js
├── config.js                 # Configuración y settings.json
├── package.json              # Dependencias y npm start
├── package-lock.json
├── start.sh                  # Arranque y comprobaciones
├── update.sh                 # Actualizador desde GitHub
├── sync.sh                   # Sincronización interactiva
├── settings.example.json     # Plantilla de configuración
├── requirements.txt          # Dependencias Python
├── src/
│   ├── commands/             # Comandos y funciones del bot
│   └── utils/                # Utilidades compartidas
├── python/
│   ├── main.py               # Entrada de las funciones Python
│   └── commands/              # Calculadora, menús y minijuegos
└── docs/
    └── CHANGELOG.md
```

`index.js` permanece en la raíz para conservar el comando de inicio existente. Los módulos internos se cargan desde `src/commands/` y `src/utils/`. Los datos privados y sesiones permanecen en la raíz y están excluidos de Git.

---

## Qué es

TAVIK es un bot para grupos y chats de WhatsApp con:

- Stickers (imagen, video, texto, sound stickers)
- Juegos y medidores
- Sistema de relaciones
- Moderación de grupos
- Menús por categorías y menú global (solo texto)
- Cooldowns y límites configurables
- Comandos VIP / desarrollador
- Configuración persistente en `settings.json`
- Actualización y sincronización segura desde GitHub

No envía ninguna imagen de marca por defecto en los menús.

---

## Requisitos (Termux)

- Node.js (LTS)
- npm
- Python 3
- FFmpeg
- Git

`start.sh` instala lo que falte mediante `pkg` cuando es posible.

---

## Instalación en Termux

```bash
pkg update -y && pkg upgrade -y
pkg install -y git
git clone https://github.com/kaisznes/Tavik-Bot.git ~/Tavik-Bot
cd ~/Tavik-Bot
bash start.sh
```

El repositorio oficial es `kaisznes/Tavik-Bot`.

### Primera configuración

1. Si no existe `settings.json`, `start.sh` lo crea desde `settings.example.json`.
2. Al iniciar, el bot pedirá el número (código de país, sin `+`) y mostrará el código de emparejamiento de WhatsApp.
3. Los dueños, cooldowns, textos personalizados, etc. se guardan en `settings.json` y **no se suben al repositorio**.

---

## Scripts

| Script | Cuándo usarlo |
|--------|----------------|
| `start.sh` | Arranque diario: prepara Termux, dependencias, comprueba sintaxis e inicia el bot. Llama a `update.sh` de forma no destructiva. |
| `update.sh` | Solo comprobar/aplicar actualizaciones fast-forward cuando no hay cambios locales conflictivos. |
| `sync.sh` | Sincronización interactiva cuando hay cambios locales y remotos: pregunta por archivo, protege `settings.json` y sesiones, crea respaldo. |

### Protección

Nunca se sobrescriben automáticamente:

- `settings.json`
- `.env`
- carpetas de sesión (`auth_info`, `baileys_auth_info`, `sessions`, …)

`sync.sh` crea un respaldo en `.tavik_backup_YYYYMMDD_HHMMSS/` antes de modificar nada.

---

## Configuración (`settings.json`)

Formato que escribe el bot (también acepta camelCase al cargar, por compatibilidad):

```json
{
  "PHONE_NUMBER": "",
  "OWNERS": [],
  "STICKER_DURATION": 8,
  "LIMIT_ENABLED": true,
  "packName": "TavikBot",
  "packAuthor": "",
  "ANNOUNCE_JID": "",
  "ANNOUNCE_OFFLINE": true,
  "ANNOUNCE_ONLINE": true,
  "COOLDOWN_MODE": 2,
  "CD_STICKER_SEC": 25,
  "CD_MSG_SEC": 7,
  "PRIVATE_COMMANDS": false,
  "enabledGroups": [],
  "disabledGroups": [],
  "customTexts": {}
}
```

Los textos personalizados (`/m-set`, `/m-reset`, atajos `/m-sticker`, etc.) se guardan en `customTexts` y persisten tras reiniciar.

---

## Comandos principales

- `/menu` — categorías
- `/menuglobal` — lista completa
- `/s` — sticker
- `/help <comando>` — ayuda
- Admin: `/cooldown`, `/botoff`, `/boton`, `/grupos`, `/privado`
- Dev: `/m-list`, `/m-set`, `/m-reset`

---

## Actualizar / sincronizar

```bash
cd ~/Tavik-Bot
bash update.sh    # si no hay cambios locales
# o
bash sync.sh      # si editaste archivos y quieres decidir archivo por archivo
```

---

## Publicar el repositorio (mantenedor)

```bash
git init
git add .
git commit -m "TAVIK Bot v3.1.2"
git branch -M main
git remote add origin https://github.com/kaisznes/Tavik-Bot.git
git push -u origin main
```

`.gitignore` excluye `settings.json`, `node_modules/`, sesiones y respaldos.

---

## Solución de problemas

| Problema | Qué hacer |
|----------|-----------|
| No empareja WhatsApp | Borra la carpeta de sesión y vuelve a ejecutar `start.sh`. |
| Se perdieron textos custom | Deben estar en `settings.json` → `customTexts`. Si restauraste un backup antiguo, cópialo de nuevo. |
| `sync.sh` pregunta por un archivo | Elige 1 (remoto), 2 (local), 3 (diff) o 4 (cancelar). Siempre hay respaldo. |
| Error de sintaxis tras actualizar | Usa el respaldo `.tavik_backup_*` o `git` para volver atrás. |

---

## Notas

- No se incluye ni envía imagen de marca en menús.
- Akinator fue eliminado (servicio inestable).
- No se ha probado una sesión real de WhatsApp en este entorno de corrección; sí se probaron sintaxis, carga/guardado de configuración, persistencia de `customTexts` y escenarios de `sync.sh` en un repositorio de prueba.

## Licencia

Ver `LICENSE`.
