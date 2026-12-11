# Changelog

## v3.3.2 (menús + /stimg)

- Menús rediseñados con marco de caja (`┏ ┓ ┗ ┛ ┃`) y prefijo `>` en comandos (estilo grisáceo legible en WhatsApp).
- `/stimg` reparado para stickers estáticos y animados: más fallbacks (dwebp → ffmpeg → extracción de frames ANMF).
- Aliases nuevos: `/toimg` · `/st2img`.
- Mensajes de error más claros si falta `dwebp`/`ffmpeg` o el sticker no se descarga.
- Versión del paquete y textos visibles actualizados a **3.3.2**.

## v3.3.1 (stickers, menús, renombres)

- `/s` y `/s-a` ya no se quedan en 90 %: menos pasadas ffmpeg, progreso real y tiempos estimados más altos.
- `/stmp4` reparado (video normal y sin audio) + aliases `/st2mp4`, `/stickervideo`.
- `/steal` (y `/robar`) también roba stickers **con audio**.
- Eliminados comandos repetidos: `/toimg`, `/tovideo`, `/setpack`, `/pin` y aliases extra de setphone.
- Renombres: `/cdmsj`, `/cbsticker`, `/bot on` · `/bot off`, `/s-duracion`.
- Cooldown 3–4: mensajes y stickers al mismo ritmo de respuesta del bot.
- Menús rediseñados, ordenados y con descripciones claras.
- Muchas abreviaciones nuevas de comandos.
- Versión del paquete y textos visibles actualizados a **3.3.1**.

## v3.2.1 (corrección /s-a, terminal y versión)

- `/s-a` corregido: responde a video (incl. documento/view-once) y termina el sticker con audio.
- Barra de progreso de `/s-a` llega al 100 %.
- Resolución de media citado más robusta.
- Terminal y arranque más estables.
- Versión del paquete y textos visibles actualizados a **3.2.1**.
