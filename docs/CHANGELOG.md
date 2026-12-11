# Changelog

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
