# TAVIK BOT

TAVIK es un bot de WhatsApp que reúne comandos de utilidad, juegos, moderación, stickers, herramientas para grupos y algunas funciones adicionales. Esta guía explica cómo instalarlo y ponerlo en marcha desde Termux.

Repositorio: https://github.com/kaisznes/TavikBot

> **Importante:** usa una instalación actual de Termux. No descargues Termux desde Google Play; utiliza una fuente oficial y mantenida, como F-Droid o los lanzamientos oficiales de GitHub.

## 1. Preparar Termux

Abre Termux y actualiza los paquetes:

```bash
pkg update && pkg upgrade -y
```

Instala las herramientas principales:

```bash
pkg install -y git nodejs-lts python ffmpeg
```

¿Para qué sirve cada una?

- **Git:** descarga el proyecto y permite recibir actualizaciones.
- **Node.js y npm:** ejecutan el bot e instalan sus dependencias.
- **Python:** ejecuta algunas funciones auxiliares.
- **FFmpeg:** ayuda con conversiones y procesamiento de medios.

No hace falta instalarlas otra vez si ya están disponibles.

## 2. Descargar TAVIK

Clona el repositorio:

```bash
git clone https://github.com/kaisznes/TavikBot.git
```

Entra en la carpeta:

```bash
cd TavikBot
```

Si ya descargaste el proyecto y estás dentro de su carpeta, no repitas estos dos pasos.

## 3. Instalar las dependencias

Instala las dependencias de Node.js:

```bash
npm install
```

Instala las dependencias de Python:

```bash
pip install -r requirements.txt
```

Si Termux pregunta si quieres continuar con una instalación, revisa el mensaje antes de aceptarlo.

## 4. Configurar el número del propietario

TAVIK utiliza `settings.json` para guardar la configuración local. El archivo de ejemplo no contiene tus datos personales.

Crea tu archivo de configuración:

```bash
cp settings.example.json settings.json
```

Ábrelo para editarlo:

```bash
nano settings.json
```

Busca el campo `PHONE_NUMBER` y coloca tu número con el código del país, solo con números. Por ejemplo, usa el formato `34123456789`, sustituyéndolo por tu propio número.

Revisa también `OWNERS` si quieres que más de un número tenga permisos de propietario. Añade los números en el formato que muestra el archivo de ejemplo.

Guarda en nano con `Ctrl + O`, pulsa Enter y sal con `Ctrl + X`.

**Para cambiar el número más adelante:** vuelve a abrir `nano settings.json`, modifica `PHONE_NUMBER` y el número correspondiente en `OWNERS`, guarda y reinicia TAVIK. No publiques ni compartas tu `settings.json`.

Si el archivo de ejemplo de tu versión no muestra esos campos, no inventes otros: revisa la configuración de esa versión antes de continuar.

## 5. Iniciar el bot

Desde la carpeta `TavikBot`, ejecuta:

```bash
bash start.sh
```

`start.sh` comprueba e instala los requisitos principales que falten, consulta si hay actualizaciones mediante `update.sh`, revisa las dependencias, comprueba la sintaxis de JavaScript y Python e inicia el bot.

La primera vez, sigue las indicaciones que aparezcan en Termux y completa el proceso de vinculación de WhatsApp que solicite TAVIK. Mantén Termux abierto mientras el bot esté funcionando.

Para detenerlo, vuelve a Termux y utiliza `Ctrl + C`.

## 6. Herramientas adicionales

Estas herramientas no son necesarias para todos los usos. Instala solo la que necesites.

### yt-dlp — descargas mediante enlaces

La función `/vd` utiliza `yt-dlp` para intentar descargar videos o imágenes desde enlaces compatibles. Si vas a utilizar esa función, instala:

```bash
pkg install yt-dlp
```

Si ya está instalado y aparece un error de descarga, prueba a actualizarlo:

```bash
pkg upgrade yt-dlp
```

También puedes consultar si está disponible:

```bash
yt-dlp --version
```

La compatibilidad depende de la página y del enlace. No todos los enlaces se pueden descargar.

### FFmpeg — procesamiento multimedia

FFmpeg es un requisito principal de TAVIK y `start.sh` comprueba que esté instalado. Para verificarlo:

```bash
ffmpeg -version
```

## 7. Actualizar TAVIK

Para iniciar normalmente, usa:

```bash
bash start.sh
```

El inicio comprueba las actualizaciones automáticamente mediante `update.sh`.

Si quieres ejecutar solamente el actualizador:

```bash
bash update.sh
```

El actualizador consulta GitHub, muestra las novedades y pide confirmación antes de aplicar una actualización. Si cancelas, conserva la versión instalada.

`sync.sh` es una herramienta auxiliar de sincronización del proyecto. No necesitas ejecutarla para el uso normal del bot.

## 8. Comandos útiles de Termux

Ejecuta estos comandos desde la carpeta del proyecto, salvo que se indique lo contrario.

| Comando | Para qué sirve |
|---|---|
| `pwd` | Muestra la carpeta actual. |
| `ls` | Muestra los archivos de la carpeta. |
| `cd TavikBot` | Entra en la carpeta del proyecto desde su directorio padre. |
| `bash start.sh` | Comprueba e inicia TAVIK. |
| `bash update.sh` | Busca y aplica una actualización tras pedir confirmación. |
| `npm install` | Instala las dependencias de Node.js. |
| `pip install -r requirements.txt` | Instala las dependencias de Python. |
| `node --check index.js` | Comprueba la sintaxis del archivo principal. |
| `python -m py_compile python/main.py python/commands/*.py` | Comprueba la sintaxis de los módulos Python. |
| `ffmpeg -version` | Comprueba FFmpeg. |
| `yt-dlp --version` | Comprueba yt-dlp. |

### Plantillas para adaptar rutas y comandos

Si tu carpeta está en otra ubicación, cambia la ruta por la tuya:

```bash
cd "RUTA/DE/TU/CARPETA/TavikBot"
```

Para ejecutar un script usando su ruta:

```bash
bash "RUTA/DE/TU/CARPETA/TavikBot/start.sh"
```

No copies una plantilla sin sustituir primero el texto de ejemplo.

## 9. Errores frecuentes

### `command not found`

El comando no está instalado o Termux no lo encuentra. Instala únicamente el paquete que falta. Por ejemplo:

```bash
pkg install git
```

Cambia `git` por el paquete que indique el error.

### Error al instalar dependencias de Node.js

Comprueba que estás dentro de la carpeta que contiene `package.json`:

```bash
pwd
ls
```

Después vuelve a intentar:

```bash
npm install
```

### Error con yt-dlp o al descargar un enlace

Comprueba que está instalado:

```bash
yt-dlp --version
```

Si no existe, instala `yt-dlp`. Si ya existe, actualízalo y prueba otro enlace compatible.

### Error de FFmpeg

Comprueba la instalación:

```bash
ffmpeg -version
```

Si no aparece la versión, instala el paquete:

```bash
pkg install ffmpeg
```

### TAVIK indica que ya está ejecutándose

No abras otra instancia. Comprueba si ya tienes una sesión de TAVIK funcionando. Si Termux se cerró inesperadamente, revisa primero que el proceso anterior haya terminado antes de actuar sobre cualquier bloqueo.

### La actualización no puede continuar

Lee el mensaje completo de `update.sh`. Si informa que las ramas divergen o que hay cambios locales en conflicto, no fuerces Git ni borres archivos para intentar arreglarlo. Conserva los datos y pide ayuda compartiendo el mensaje de error, sin incluir números, credenciales ni archivos privados.

## 10. Seguridad y datos personales

- No compartas `settings.json`, carpetas de autenticación ni archivos de sesión.
- No publiques códigos de vinculación, credenciales ni números privados en capturas o mensajes.
- No borres carpetas de autenticación para solucionar errores sin saber qué contienen.
- Descarga TAVIK únicamente desde el repositorio oficial.
- Usa el bot respetando las normas de WhatsApp y las leyes aplicables.

---

**TAVIK BOT** · Proyecto de código abierto  
Repositorio: https://github.com/kaisznes/TavikBot
