# Changelog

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
