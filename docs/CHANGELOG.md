# Changelog

## v3.4.0 (menús, descargas, terminal, steal, owner-cd)

- Menús rediseñados: más limpios y legibles en WhatsApp (sin cajas pesadas que se rompen).
- Categorías nuevas/renombradas: **Stickers** y **Descargas** separadas de “creación”.
- Comando `/vd` deprecado. Descargas por plataforma:
  - `/tk` TikTok · `/ig` Instagram · `/fb` Facebook
  - `/yt` YouTube · `/x` `/tw` X/Twitter · `/pin` Pinterest
  - `/dl` genérico (cualquier enlace soportado por yt-dlp)
- `/steal` / `/robar`: ya no exige nombre; usa el pack global del bot (`/stname` / pack actual).
- `/s recortar` (o `crop` / `cuadrado`): fuerza recorte 1:1 antes de crear el sticker. `/cut` sigue aparte.
- `/ownercd on|off`: el dueño puede activar cooldowns sobre sí mismo para probar tiempos reales de usuarios.
- Terminal: pantalla limpia al conectar (“CONECTADO A WHATSAPP”); al pedir número se ofrece 1) código o 2) QR.
- Stickers: menos pasadas ffmpeg y timeouts más cortos para reducir esperas de varios minutos.
- Versión del paquete y textos visibles actualizados a **3.4.0**.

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
