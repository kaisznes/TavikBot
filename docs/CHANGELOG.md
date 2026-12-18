# Changelog

## v3.4.9 (rutas separadas: comandos vs siempre activos)

- **Comandos** (`/s`, `/as`…): siguen pudiendo usar el último medio del chat si no hay respuesta.
- **Siempre activos** (audio↔sticker sin comando): solo si hay gesto *Responder* al mensaje concreto (`stanzaId` / quoted). Nueva función `resolveQuotedMediaStrict` sin fallback a último medio.
- Así no se contradicen: `/s` suelto funciona, y un sticker normal ya no hereda el último audio.
- Versión **3.4.9**.

## v3.4.8 (siempre activos estricto, sin bordes negros, audio links)

- Siempre activos: **solo** combina si respondes un audio con sticker (o al revés). Ya no pega el último audio a stickers normales.
- Pre-proceso de video sin pad negro (bordes negros eliminados en stickers de links).
- Audio de stickers: subida desde archivo OGG temporal + waveform Buffer + reencode Opus más estricto.
- Versión **3.4.8**.

## v3.4.7 (/as real, audio de links, stickers más rápidos)

- `/as`: ahora funciona respondiendo solo con el texto `/as` (usa último sticker + último audio del chat).
- Siempre activos: mejor detección de audio en documentos y fallback al último medio del tipo opuesto.
- Stickers animados: pre-proceso a clip 360p/15fps antes del WebP → mucho más rápido (también con duración alta).
- Audio de stickers: waveform + OGG/Opus validado (cabecera OggS) para que WhatsApp reproduzca el sonido (links Pinterest/TikTok/etc.).
- Versión **3.4.7**.

## v3.4.6 (velocidad, audio reproducible, /as, /s-a recortar)

- `/s` y `/s-a`: encoding mucho más rápido (`-ss` antes de input, compression_level bajo); más FPS (16/14/12).
- Audio de stickers: reencode robusto a Opus/VoIP y **duración real** (antes WhatsApp mostraba bocina pero no reproducía, sobre todo con links).
- `/as` y comandos siempre activos audio↔sticker: detección de respuesta mejorada + mensajes de error visibles.
- `/s-a recortar` (o `crop` / `1:1`): crop cuadrado con audio, igual que `/s recortar`.
- Versión **3.4.6**.

## v3.4.5 (/stmp4 rápido, FPS, /as, siempre activos, /news)

- `/stmp4`: conversión más rápida (varios intentos ffmpeg primero); duración natural del sticker; **sin bucles** y sin truncar a 2–3 s.
- `/s` y `/s-a`: más FPS (14/12/10) para stickers animados más fluidos; 3 pasadas de calidad.
- `/as`: combina sticker + audio. Si el audio es más largo que el sticker, se recorta.
- **Comandos siempre activos**: responder un audio con un sticker (o al revés) los combina sin escribir `/comando`.
- `/news`: lista solo los comandos nuevos de esta versión, por categoría.
- Categoría `/siempre` en el menú.
- Versión **3.4.5**.

## v3.4.4 (admin menu, cooldown visible, stmp4 duración, categorías)

- `/menuadmin`: cada comando con descripción clara de lo que hace.
- Cooldown: al bloquear envía texto con segundos restantes (no solo ⏰); `/ownercd on` + modos 3–4 se notan de verdad.
- `/stmp4`: varios intentos de loop en ffmpeg + repetición de frames para no quedar en ~2 s; duración según `/s-duracion`.
- Vinculación: preferencia QR/código sobrevive al reinicio; si pediste QR y no llega, cae a código numérico; mensaje aclara que el código solo puede verse en Termux mientras no hay sesión.
- Menús de usuario: añadidos `/vd`, `/coquetear`, `/dameadmin`, `/redes` en sus categorías. Admin solo en `/menuadmin`.

## v3.4.1 (menús completos, velocidad, vinculación, settings)

- Menús **admin** y **estado** rediseñados al mismo estilo limpio (sin cajas rotas).
- `/menu-global` lista **todos** los comandos de usuario con descripción (no admin).
- `/stmp4`: prioriza conversión rápida con ffmpeg (`ultrafast`); frames ANMF solo como último recurso.
- Stickers `/s` y `/s-a`: menos pasadas y timeouts más cortos.
- `/ownercd on`: marca cooldown de inmediato y aclara usar `/cooldown 3|4` para notar esperas.
- `/setphone` + `/codigo`: confirmación con */aceptar codigo|qr* o */cancelar* (reinicia y re-vincula).
- `settings.json`: carga más robusta de números; no se sobrescribe al cargar; log al arrancar.
- Versión **3.4.1**.

## v3.4.0 (menús, descargas, terminal, steal, owner-cd)

- Menús rediseñados: más limpios y legibles en WhatsApp.
- Categorías **Stickers** y **Descargas** separadas.
- Descargas por plataforma: `/tk` `/ig` `/fb` `/yt` `/x` `/pin` `/dl`.
- `/steal` usa pack global; `/s recortar` fuerza 1:1.
- `/ownercd`, vinculación código/QR en terminal, stickers más rápidos.

## v3.3.2

- Menús con marco de caja y `/stimg` reparado.

## v3.3.1

- Stickers, `/stmp4`, `/steal` con audio, cooldowns 3–4.
