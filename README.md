# TAVIK BOT MULTIFUNCIÓN

TAVIK es un bot de WhatsApp con comandos para grupos, juegos, stickers, herramientas multimedia, diversión y administración. Aquí tienes cómo instalarlo desde cero en Termux y cómo usar sus comandos principales.

**Repositorio oficial:** https://github.com/kaisznes/TavikBot

---

## 1. Instalar Termux y preparar el teléfono

Descarga Termux desde una fuente mantenida, como F-Droid o la página oficial de lanzamientos de GitHub. Evita la versión antigua de Google Play.

Abre Termux y ejecuta estos comandos:

```bash
pkg update && pkg upgrade -y
pkg install -y git nodejs-lts python ffmpeg
```

¿Para qué sirve cada paquete?

- `git`: descargar TAVIK y recibir actualizaciones.
- `nodejs-lts`: ejecutar el bot e instalar sus paquetes de Node.js. También incluye `npm`.
- `python`: ejecutar las funciones auxiliares de Python.
- `ffmpeg`: procesar y convertir archivos multimedia.

Estos son los paquetes principales. `nano` es opcional y solo lo necesitas si vas a editar manualmente `settings.json`. No necesitas instalar `yt-dlp` a menos que vayas a usar la función de descarga que lo requiere.

## 2. Descargar e instalar TAVIK

**Instalación completa para una instalación nueva.** Copia estos comandos en Termux, en el mismo orden:

```bash
git clone https://github.com/kaisznes/TavikBot.git
cd TavikBot
npm install
pip install -r requirements.txt
bash start.sh
```

`git clone` descarga el proyecto, `cd TavikBot` entra en su carpeta y los dos comandos siguientes instalan las dependencias. El último comando inicia TAVIK.

No tienes que crear `settings.json` ni abrir `nano` durante la instalación. En el primer inicio, TAVIK te preguntará directamente en Termux los números que necesita y guardará las respuestas automáticamente.

Si ya tienes una carpeta llamada `TavikBot`, no vuelvas a clonar encima. Entra en la carpeta que ya existe y continúa desde ahí.

## 3. Configurar WhatsApp en el primer inicio

La primera vez que ejecutes `bash start.sh`, si todavía no existe la configuración, TAVIK te preguntará en Termux:

1. **Número del BOT:** escribe el número de WhatsApp que vas a vincular como cuenta del bot.
2. **¿El dueño es el mismo número? (s/n):** escribe `s` si tu número de propietario es el mismo que el del bot. Si es diferente, escribe `n`.
3. Si respondiste `n`, TAVIK te pedirá el **Número de DUEÑO**. Escribe el número que tendrá los permisos de propietario.

Introduce los números con el código del país, pero **sin el signo `+`, espacios ni guiones**. Ejemplo ficticio: `584141908969`.

TAVIK guardará esos datos automáticamente en `settings.json`. Después mostrará el código de vinculación para conectar la cuenta de WhatsApp del bot. Sigue las indicaciones que aparezcan en Termux.

## 4. Cambiar un número más adelante

No existe un comando de WhatsApp para cambiar estos números: se modifica la configuración local desde Termux.

Primero detén TAVIK con `Ctrl + C`. Desde la carpeta `TavikBot`, ejecuta:

```bash
nano settings.json
```

Dentro del archivo encontrarás estos campos:

- `PHONE_NUMBER`: número de WhatsApp que usa el bot.
- `OWNERS`: lista de números que tienen permisos de propietario.

Ejemplo ficticio:

```json
{
  "PHONE_NUMBER": "584141908969",
  "OWNERS": ["584141908969"]
}
```

Cambia únicamente el valor que corresponda:

- **Si cambió el número del dueño, pero la cuenta del bot sigue siendo la misma:** deja `PHONE_NUMBER` como está y cambia el número dentro de `OWNERS`.
- **Si cambió la cuenta de WhatsApp del bot:** cambia `PHONE_NUMBER` por el nuevo número. Si el dueño también cambió, actualiza además `OWNERS`.

Escribe los números con código de país y solo dígitos. No borres las demás opciones del archivo.

Para guardar en nano: pulsa `Ctrl + O`, luego `Enter` y finalmente `Ctrl + X`.

Después puedes volver a iniciar con:

```bash
bash start.sh
```

**Aviso si cambiaste la cuenta del BOT:** `auth_info` conserva la sesión de WhatsApp que ya se vinculó. Cambiar `PHONE_NUMBER` por sí solo no garantiza que se desvincule la cuenta anterior ni que se genere una sesión nueva. No borres `auth_info` a ciegas: contiene la sesión y conviene confirmar primero el procedimiento adecuado para migrar la cuenta. Cambiar solamente el número del dueño no requiere volver a vincular WhatsApp.

No compartas `settings.json` ni la carpeta `auth_info`: contienen datos privados.

## 5. Iniciar TAVIK

Si ya completaste la configuración inicial, inicia el bot desde la carpeta `TavikBot` con:

```bash
bash start.sh
```

El script comprueba los requisitos principales, consulta si hay actualizaciones, instala dependencias cuando hacen falta, revisa la sintaxis de los archivos y arranca el bot.

Mantén Termux abierto mientras quieras que el bot siga funcionando.

Para detenerlo, vuelve a la sesión donde está funcionando y pulsa `Ctrl + C`.

---

## 6. Comandos de Termux

Estos comandos se escriben en la terminal de Termux, no en WhatsApp.

| Comando | Para qué sirve |
|---|---|
| `pkg update && pkg upgrade -y` | Actualiza los paquetes de Termux. |
| `pkg install -y git nodejs-lts python ffmpeg` | Instala los requisitos principales. |
| `git clone https://github.com/kaisznes/TavikBot.git` | Descarga TAVIK desde GitHub. |
| `cd TavikBot` | Entra en la carpeta del bot. |
| `npm install` | Instala las dependencias de Node.js. |
| `pip install -r requirements.txt` | Instala las dependencias de Python. |
| `nano settings.json` | Abre la configuración para cambiar números manualmente; no forma parte de la instalación inicial. |
| `bash start.sh` | Comprueba e inicia TAVIK. |
| `bash update.sh` | Ejecuta el actualizador manualmente. |
| `pwd` | Muestra la ruta de la carpeta actual. |
| `ls` | Muestra los archivos de la carpeta actual. |

### Plantillas para tu propia ruta

Si guardaste el proyecto en otra carpeta, cambia la ruta de ejemplo por la ubicación real:

```bash
cd "RUTA/COMPLETA/DE/TavikBot"
```

Para iniciar desde cualquier ubicación, puedes usar:

```bash
bash "RUTA/COMPLETA/DE/TavikBot/start.sh"
```

No escribas literalmente `RUTA/COMPLETA/DE`: reemplázalo por la ruta real de tu teléfono.

## 7. Comandos de TAVIK en WhatsApp

Estos comandos se envían en el chat de WhatsApp donde está TAVIK. No se escriben en Termux.

Para ver las categorías y la lista de comandos disponibles en tu versión:

- `/menu` — abre el menú por categorías.
- `/menuglobal` — muestra la lista global de comandos.

Algunos comandos que puedes encontrar:

| Comando | Qué hace |
|---|---|
| `/hola` | Comprueba la respuesta del bot. |
| `/estado` o `/status` | Muestra el estado del bot en el chat. |
| `/version` o `/changelog` | Muestra la versión y novedades. |
| `/creador` | Muestra información del creador y del pack. |
| `/traducir` o `/tr` | Traduce un texto. |
| `/novios @usuario` | Crea una relación dentro del bot. |
| `/romper` | Termina la relación registrada. |
| `/casarse @usuario` | Envía una propuesta dentro del bot. |
| `/stimg` | Convierte en imagen un sticker al que respondas. |
| `/stmp4` | Intenta convertir en video un sticker al que respondas (beta). |
| `/cut` | Recorta a formato cuadrado el medio al que respondas. |
| `/pin` | Busca imágenes; consulta el menú para ver su uso y límites. |
| `/vd` | Descarga contenido de enlaces compatibles si `yt-dlp` está instalado. |

Algunos comandos son exclusivos del propietario o de administradores, y otros solo funcionan al responder a una imagen, video o sticker. El menú del propio bot muestra la lista más fiable y la forma de usar cada comando de la versión instalada.

---

## 8. Herramientas opcionales

Instala estas herramientas solo si vas a utilizar la función correspondiente.

### yt-dlp para `/vd`

Si quieres usar `/vd` para descargar contenido desde enlaces compatibles, instala yt-dlp:

```bash
pkg install -y yt-dlp
```

Comprueba que quedó instalado:

```bash
yt-dlp --version
```

Si ya lo tienes y necesitas actualizarlo desde los paquetes de Termux:

```bash
pkg upgrade yt-dlp
```

No todos los sitios ni todos los enlaces son compatibles. La disponibilidad también puede cambiar según la página.

### FFmpeg

FFmpeg es un requisito principal del bot. `start.sh` comprueba que esté instalado. Para revisar su versión:

```bash
ffmpeg -version
```

Si no aparece, instálalo desde Termux:

```bash
pkg install -y ffmpeg
```

---

## 9. Actualizar TAVIK

La forma normal es volver a iniciar el bot:

```bash
bash start.sh
```

Durante el inicio, TAVIK consulta si hay una actualización disponible. El actualizador muestra las novedades y pregunta antes de aplicarlas.

También puedes ejecutar el actualizador directamente:

```bash
bash update.sh
```

Si cancelas la actualización, se conserva la versión instalada. Si el actualizador detecta cambios locales o un problema con Git, no fuerces la actualización ni borres archivos para intentar continuar.

`sync.sh` es una herramienta auxiliar del proyecto; no hace falta ejecutarla para iniciar ni para el uso normal del bot.

## 10. Errores frecuentes

### `command not found`

Falta un programa o Termux no lo encuentra. Instala el paquete que corresponda. Por ejemplo, si falta Git:

```bash
pkg install -y git
```

### `npm install` da error

Comprueba que estás dentro de la carpeta del proyecto:

```bash
pwd
ls
```

Debes ver `package.json`. Después vuelve a intentar:

```bash
npm install
```

### Error al instalar paquetes de Python

Comprueba que estás en la carpeta `TavikBot` y ejecuta:

```bash
pip install -r requirements.txt
```

### Error de FFmpeg

Comprueba si está disponible:

```bash
ffmpeg -version
```

Si no aparece, ejecuta:

```bash
pkg install -y ffmpeg
```

### Error con `/vd`

Comprueba yt-dlp:

```bash
yt-dlp --version
```

Si el comando no existe, instala `yt-dlp`. Si está instalado, actualízalo y comprueba que el enlace sea compatible.

### TAVIK dice que ya está ejecutándose

Comprueba si tienes otra sesión del bot abierta. No inicies varias instancias a la vez. Si Termux se cerró inesperadamente, primero comprueba que el proceso anterior haya terminado; no borres archivos de bloqueo o sesión sin revisar el mensaje.

### El actualizador informa de un conflicto

Lee el mensaje completo. No uses `git reset --hard`, `git clean` ni `git push --force` como solución rápida: podrías perder cambios o archivos. Conserva el mensaje de error y pide ayuda sin compartir números, códigos ni archivos privados.

## 10. Cuida tu configuración

- No publiques `settings.json`.
- No compartas códigos de vinculación ni archivos de autenticación.
- No subas carpetas de sesiones o credenciales.
- Descarga el proyecto desde el repositorio oficial.
- Respeta las normas de WhatsApp y las leyes aplicables.

---

**TAVIK BOT**  
Repositorio: https://github.com/kaisznes/TavikBot
