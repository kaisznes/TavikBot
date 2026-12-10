"""Generación de menús de texto; no depende de WhatsApp ni de Baileys."""

CATEGORIES = {
    "stickers": """✦ *STICKERS Y MEDIA*
━━━━━━━━━━━━━━━━━━

*/s* · */stk* · */st*
   Imagen o video → sticker
   (caption, reply o /s <link>)

*/s-a* · */sa*
   Sticker *animado con audio*
   (responde a un video)

*/steal* · */robar* <nombre>
   Roba un sticker (también con audio)
   Ej: /steal Mi Pack | Autor

*/vrit* · */texto* <texto>
   Sticker de texto (fondo blanco)

*/qr* <texto>
   Código QR como sticker

*/cut*
   Recorte cuadrado 1:1

*/stimg*
   Sticker → imagen PNG

*/stmp4* · */st2mp4*
   Sticker → video MP4
   (con o sin audio)

*/vd* <link>
   Descargar media (YT, TikTok…)

*/vdmp3* · */mp3*
   Video → MP3

*/tts* <texto>
   Texto a voz

*/revelar* · */ver*
   Revelar “una sola vista”

_Detalle:_ */ayuda s*""",

    "utilidad": """✦ *UTILIDAD*
━━━━━━━━━━━━━━━━━━

*/traducir* · */tr* <de> <a> <texto>
   Traducir entre idiomas

*/clima* · */weather* <ciudad>
   Clima actual

*/cancel* · */cancelar*
   Cancela una operación en curso

*/ayuda* <comando>
   Guía detallada de un comando

*/creador*
   Dueño del bot

*/version* · */ver*
   Versión y novedades

*/menu*
   Menú principal por categorías

*/menu-global* · */menug*
   Lista completa de comandos

*/estado* · */status*
   Estado ON/OFF del bot

Idiomas: _es en pt fr it de ja ko zh_""",

    "relaciones": """✦ *RELACIONES*
━━━━━━━━━━━━━━━━━━

*/novios* @user
   Pareja al instante

*/casarse* @user
   Propuesta de matrimonio

*/aceptar*
   Aceptar propuesta

*/rechazar*
   Rechazar propuesta

*/romper* [@user]
   Terminar relación

*/pareja*
   Ver pareja actual

_Propuestas expiran en 2 minutos_""",

    "juegos": """✦ *JUEGOS Y DIVERSIÓN*
━━━━━━━━━━━━━━━━━━

*Acciones* (menciona a alguien)
*/suerte*  */beso*  */golpe*  */abrazo*
*/matar*  */bailar*  */patada*  */cachetada*
*/nalgada*  */acariciar*  */mordida*
*/mirada*  */grito*  */bañate*  */duerme*
*/estudia*  */come*  */corre*  */salta*
*/llora*  */rie*  */saluda*  */despide*
*/abofetea*  */empuja*  */apunta*

*Medidores*
*/gay* */simp* */amor* */inteligencia*
*/pendejo* */cringe* */based* */frio*
*/calor* */iq* */rico* */pobre* */feo*
*/bonito* */alto* */bajo* */tonto*
*/crack* */virgen* */ligon*

*Otros*
*/8ball* <pregunta> — Bola 8 mágica
*/ship* @u1 @u2 — Compatibilidad
*/dado* — Tirar un dado
*/moneda* — Cara o cruz
*/elegir* a | b | c — Elegir opción
*/proyectarse* */insultar* */piropear*
*/verdad* */reto*""",

    "grupos": """✦ *GRUPOS*
━━━━━━━━━━━━━━━━━━

*/grupo*
   Información del grupo

*/link*
   Enlace de invitación

*/admins*
   Lista de administradores

*/todos* <texto>
   Mencionar a todos

*/abrir* · */cerrar*
   Abrir o cerrar el grupo

*/kick* @user
   Expulsar miembro

*/limpiar* [n]
   Borrar mensajes del bot

_El bot y tú debéis ser administradores_""",

    "mod": """✦ *MODERACIÓN*
━━━━━━━━━━━━━━━━━━

*/mod*
   Estado de moderación

*/filtro* on|off
   Filtro de groserías

*/spam* on|off
   Anti-spam

*/banear* on|off
   Expulsión por spam

*/estado*
   Resumen general""",
}


def get_menu(kind, category="", bot_name="TAVIK BOT"):
    name = (bot_name or "TAVIK BOT").strip() or "TAVIK BOT"
    if kind == "main":
        return f"""✦ *{name}*
━━━━━━━━━━━━━━━━━━
📋 *MENÚ PRINCIPAL*

Elige una categoría:

①  */stickers*  — Stickers y media
②  */utilidad*  — Herramientas
③  */relaciones* — Parejas
④  */juegos*  — Diversión
⑤  */grupo*  — Administración de grupo
⑥  */moderacion*  — Filtros y anti-spam

━━━━━━━━━━━━━━━━━━
📌 */menu-global* — Todos los comandos
👑 */menu-admin* — Solo dueño
📊 */estado* — Estado del bot

*Versión:* 3.3.1
_Ayuda de un comando:_ */ayuda <nombre>*"""
    if kind == "category":
        return CATEGORIES.get(category, "Categoría no encontrada. Usa */menu*.")
    if kind == "global":
        return f"""✦ *{name}* · LISTA GLOBAL
━━━━━━━━━━━━━━━━━━

*STICKERS / MEDIA*
*/s* · */stk* — Imagen/video → sticker
*/s-a* · */sa* — Sticker animado con audio
*/steal* · */robar* — Robar sticker (+ audio)
*/vrit* · */texto* — Sticker de texto
*/qr* — Código QR
*/cut* — Recorte 1:1
*/stimg* — Sticker → imagen
*/stmp4* · */st2mp4* — Sticker → MP4
*/vd* — Descargar media
*/vdmp3* · */mp3* — Video → MP3
*/revelar* · */ver* — Revelar “una sola vista”
*/tts* — Texto a voz

*UTILIDAD*
*/traducir* · */tr* — Traducir texto
*/clima* · */weather* — Clima
*/ayuda* <cmd> — Guía de comando
*/creador* — Dueño del bot
*/version* · */ver* — Versión
*/menu* — Menú principal
*/menu-global* · */menug* — Esta lista
*/estado* — Estado ON/OFF
*/cancel* — Cancelar operación

*RELACIONES*
*/novios* @user — Pareja al instante
*/casarse* @user — Propuesta
*/aceptar* · */rechazar*
*/romper* — Terminar relación
*/pareja* — Ver pareja

*JUEGOS*
*/suerte* */beso* */golpe* */abrazo*
*/matar* */bailar* */patada* */cachetada*
*/nalgada* */acariciar* */mordida*
*/mirada* */grito* */bañate* */duerme*
*/estudia* */come* */corre* */salta*
*/llora* */rie* */saluda* */despide*
*/abofetea* */empuja* */apunta*
*/gay* */simp* */amor* */inteligencia*
*/pendejo* */cringe* */based* */frio*
*/calor* */iq* */rico* */pobre* */feo*
*/bonito* */alto* */bajo* */tonto*
*/crack* */virgen* */ligon*
*/8ball* <pregunta> — Bola 8
*/ship* @u1 @u2 — Compatibilidad
*/dado* */moneda* */elegir*
*/proyectarse* */insultar* */piropear*
*/verdad* */reto*

*GRUPOS*
*/grupo* — Info del grupo
*/link* — Enlace de invitación
*/admins* — Lista de admins
*/todos* <texto> — Mencionar todos
*/abrir* */cerrar* — Abrir o cerrar
*/kick* @user — Expulsar
*/limpiar* [n] — Borrar mensajes del bot

*MODERACIÓN*
*/mod* — Estado
*/filtro* on|off — Groserías
*/spam* on|off — Anti-spam
*/banear* on|off — Kick por spam
*/estado* — Resumen

*DUEÑO*
*/menu-admin* — Panel de administración
*/name-bot* <nombre> — Nombre visible
*/stname* Nombre | Autor — Pack de stickers
*/setphone* <número> — Número del bot
*/bot on* · */bot off* — Activar/desactivar grupo
*/cbsticker* · */cdmsj* — Cooldown modo 4
*/s-duracion* <s> — Duración de stickers

━━━━━━━━━━━━━━━━━━
Categorías: */menu*
*Versión:* 3.3.1"""
    raise ValueError("Tipo de menú desconocido")
