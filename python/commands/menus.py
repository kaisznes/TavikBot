"""Generación de menús de texto; no depende de WhatsApp ni de Baileys."""

CATEGORIES = {
    "creacion": """𓆩✦ *CREACIÓN VISUAL* ✦𓆪
━━━━━━━━━━━━━━━━━━

~ .C. */s* · */stk* · */st*
   Imagen o video → sticker
   (caption, reply o /s <link>)

~ .C. */s-a* · */sa*
   Sticker animado *con audio*
   (responde a un video)

~ .C. */steal* · */robar* <nombre>
   Roba un sticker (también con audio)
   Ej: /steal Mi Pack | Autor

~ .C. */vrit* · */texto* <texto>
   Sticker de texto (fondo blanco)

~ .C. */qr* <texto>
   Código QR como sticker

~ .C. */cut*
   Recorte cuadrado 1:1

~ .C. */stimg*
   Sticker → imagen PNG

~ .C. */stmp4* · */st2mp4*
   Sticker → video MP4
   (con o sin audio)

~ .C. */vd* <link>
   Descargar media (YT, TikTok…)

~ .C. */vdmp3* · */mp3*
   Video → MP3

~ .C. */tts* <texto>
   Texto a voz

~ .C. */revelar* · */ver*
   Revelar “una sola vista”

_Detalle:_ */ayuda s*""",

    "herramientas": """𓆩✦ *HERRAMIENTAS* ✦𓆪
━━━━━━━━━━━━━━━━━━

~ .C. */traducir* · */tr* <de> <a> <texto>
   Traducir entre idiomas

~ .C. */clima* · */weather* <ciudad>
   Clima actual

~ .C. */cancel* · */cancelar*
   Cancela una operación en curso

~ .C. */ayuda* <comando>
   Guía detallada de un comando

~ .C. */creador*
   Dueño del bot

~ .C. */version* · */ver*
   Versión y novedades

~ .C. */menu*
   Menú principal por categorías

~ .C. */menu-global* · */menug*
   Lista completa de comandos

~ .C. */estado* · */status*
   Estado ON/OFF del bot

Idiomas: _es en pt fr it de ja ko zh_""",

    "vinculos": """𓆩✦ *VÍNCULOS* ✦𓆪
━━━━━━━━━━━━━━━━━━

~ .C. */novios* @user
   Pareja al instante

~ .C. */casarse* @user
   Propuesta de matrimonio

~ .C. */aceptar*
   Aceptar propuesta

~ .C. */rechazar*
   Rechazar propuesta

~ .C. */romper* [@user]
   Terminar relación

~ .C. */pareja*
   Ver pareja actual

_Propuestas expiran en 2 minutos_""",

    "diversion": """𓆩✦ *DIVERSION* ✦𓆪
━━━━━━━━━━━━━━━━━━

*Acciones* (menciona a alguien)
~ .C. */suerte*  */beso*  */golpe*  */abrazo*
~ .C. */matar*  */bailar*  */patada*  */cachetada*
~ .C. */nalgada*  */acariciar*  */mordida*
~ .C. */mirada*  */grito*  */bañate*  */duerme*
~ .C. */estudia*  */come*  */corre*  */salta*
~ .C. */llora*  */rie*  */saluda*  */despide*
~ .C. */abofetea*  */empuja*  */apunta*

*Medidores*
~ .C. */gay* */simp* */amor* */inteligencia*
~ .C. */pendejo* */cringe* */based* */frio*
~ .C. */calor* */iq* */rico* */pobre* */feo*
~ .C. */bonito* */alto* */bajo* */tonto*
~ .C. */crack* */virgen* */ligon*

*Otros*
~ .C. */8ball* <pregunta> — Bola 8 mágica
~ .C. */ship* @u1 @u2 — Compatibilidad
~ .C. */dado* — Tirar un dado
~ .C. */moneda* — Cara o cruz
~ .C. */elegir* a | b | c — Elegir opción
~ .C. */proyectarse* */insultar* */piropear*
~ .C. */verdad* */reto*""",

    "comunidad": """𓆩✦ *COMUNIDAD* ✦𓆪
━━━━━━━━━━━━━━━━━━

~ .C. */grupo*
   Información del grupo

~ .C. */link*
   Enlace de invitación

~ .C. */admins*
   Lista de administradores

~ .C. */todos* <texto>
   Mencionar a todos

~ .C. */abrir* · */cerrar*
   Abrir o cerrar el grupo

~ .C. */kick* @user
   Expulsar miembro

~ .C. */limpiar* [n]
   Borrar mensajes del bot

_El bot y tú debéis ser administradores_""",

    "seguridad": """𓆩✦ *SEGURIDAD* ✦𓆪
━━━━━━━━━━━━━━━━━━

~ .C. */mod*
   Estado de moderación

~ .C. */filtro* on|off
   Filtro de groserías

~ .C. */spam* on|off
   Anti-spam

~ .C. */banear* on|off
   Expulsión por spam

~ .C. */estado*
   Resumen general""",
}


def get_menu(kind, category="", bot_name="TAVIK BOT"):
    name = (bot_name or "TAVIK BOT").strip() or "TAVIK BOT"
    if kind == "main":
        return f"""𓆩✦ *{name}* ✦𓆪
━━━━━━━━━━━━━━━━━━
📜 *MENÚ PRINCIPAL*

Elige una categoría:

①  */creacion*     — Stickers & Media
②  */herramientas* — Utilidades
③  */vinculos*     — Relaciones
④  */diversion*    — Juegos y acciones
⑤  */comunidad*    — Grupos
⑥  */seguridad*    — Moderación

━━━━━━━━━━━━━━━━━━
📌 */menu-global* · */menug* — Todos los comandos
👑 */menu-admin* — Solo dueño
📊 */estado* — Estado del bot

*Versión:* 3.3.1
_Ayuda de un comando:_ */ayuda <nombre>*"""
    if kind == "category":
        return CATEGORIES.get(category, "Categoría no encontrada. Usa */menu*.")
    if kind == "global":
        return f"""𓆩✦ *{name}* · LISTA GLOBAL ✦𓆪
━━━━━━━━━━━━━━━━━━
Actualmente cuenta con *más de 80 comandos*
ordenados por categorías.

𓆩 *CREACIÓN VISUAL* 𓆪
~ .C. */s* · */stk* — Imagen/video → sticker
~ .C. */s-a* · */sa* — Sticker animado con audio
~ .C. */steal* · */robar* — Robar sticker (+ audio)
~ .C. */vrit* · */texto* — Sticker de texto
~ .C. */qr* — Código QR
~ .C. */cut* — Recorte 1:1
~ .C. */stimg* — Sticker → imagen
~ .C. */stmp4* · */st2mp4* — Sticker → MP4
~ .C. */vd* — Descargar media
~ .C. */vdmp3* · */mp3* — Video → MP3
~ .C. */revelar* · */ver* — Revelar “una sola vista”
~ .C. */tts* — Texto a voz

𓆩 *HERRAMIENTAS* 𓆪
~ .C. */traducir* · */tr* — Traducir texto
~ .C. */clima* · */weather* — Clima
~ .C. */ayuda* <cmd> — Guía de comando
~ .C. */creador* — Dueño del bot
~ .C. */version* · */ver* — Versión
~ .C. */menu* — Menú principal
~ .C. */menu-global* · */menug* — Esta lista
~ .C. */estado* — Estado ON/OFF
~ .C. */cancel* — Cancelar operación

𓆩 *VÍNCULOS* 𓆪
~ .C. */novios* @user — Pareja al instante
~ .C. */casarse* @user — Propuesta
~ .C. */aceptar* · */rechazar*
~ .C. */romper* — Terminar relación
~ .C. */pareja* — Ver pareja

𓆩 *DIVERSION* 𓆪
~ .C. */suerte* */beso* */golpe* */abrazo*
~ .C. */matar* */bailar* */patada* */cachetada*
~ .C. */nalgada* */acariciar* */mordida*
~ .C. */mirada* */grito* */bañate* */duerme*
~ .C. */estudia* */come* */corre* */salta*
~ .C. */llora* */rie* */saluda* */despide*
~ .C. */abofetea* */empuja* */apunta*
~ .C. */gay* */simp* */amor* */inteligencia*
~ .C. */pendejo* */cringe* */based* */frio*
~ .C. */calor* */iq* */rico* */pobre* */feo*
~ .C. */bonito* */alto* */bajo* */tonto*
~ .C. */crack* */virgen* */ligon*
~ .C. */8ball* <pregunta> — Bola 8
~ .C. */ship* @u1 @u2 — Compatibilidad
~ .C. */dado* */moneda* */elegir*
~ .C. */proyectarse* */insultar* */piropear*
~ .C. */verdad* */reto*

𓆩 *COMUNIDAD* 𓆪
~ .C. */grupo* — Info del grupo
~ .C. */link* — Enlace de invitación
~ .C. */admins* — Lista de admins
~ .C. */todos* <texto> — Mencionar todos
~ .C. */abrir* */cerrar* — Abrir o cerrar
~ .C. */kick* @user — Expulsar
~ .C. */limpiar* [n] — Borrar mensajes del bot

𓆩 *SEGURIDAD* 𓆪
~ .C. */mod* — Estado
~ .C. */filtro* on|off — Groserías
~ .C. */spam* on|off — Anti-spam
~ .C. */banear* on|off — Kick por spam
~ .C. */estado* — Resumen

𓆩 *PANEL DUEÑO* 𓆪
~ .C. */menu-admin* — Panel de administración
~ .C. */name-bot* <nombre> — Nombre visible
~ .C. */stname* Nombre | Autor — Pack de stickers
~ .C. */setphone* <número> — Número del bot
~ .C. */bot on* · */bot off* — Activar/desactivar grupo
~ .C. */cbsticker* · */cdmsj* — Cooldown modo 4
~ .C. */s-duracion* <s> — Duración de stickers

━━━━━━━━━━━━━━━━━━
Categorías: */menu*
*Versión:* 3.3.1"""
    raise ValueError("Tipo de menú desconocido")
