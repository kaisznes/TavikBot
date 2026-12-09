"""Generación de menús de texto; no depende de WhatsApp ni de Baileys."""

CATEGORIES = {
    "stickers": """✦ *STICKERS Y MEDIA*
━━━━━━━━━━━━━━━━━━

*/s* — Imagen o video → sticker
   (caption */s* o responde al media)
*/s <link>* — Enlace → sticker
*/vrit <texto>* — Sticker de texto (fondo blanco)
*/qr <texto>* — Código QR como sticker
*/cut* — Recorte cuadrado 1:1
*/stimg* — Sticker → imagen PNG
*/toimg* — A imagen normal
*/tovideo* — Sticker animado → MP4
*/stmp4* — Sticker → MP4 _(beta)_
*/vd <link>* — Descargar media
*/s-a* — Sticker animado con audio
*/tts <texto>* — Texto a voz
*/pin <texto> [n]* — Buscar imágenes _(beta)_
*/vdmp3* — Video → MP3
*/revelar* — Revelar “una sola vista”

_Detalle de un comando:_ */ayuda s*""",
    "utilidad": """✦ *UTILIDAD*
━━━━━━━━━━━━━━━━━━

*/traducir <de> <a> <texto>* — Traducir
*/tr <de> <a> <texto>* — Alias de traducir
*/clima <ciudad>* — Clima actual
*/tts <texto>* — Texto a voz
*/cancel* — Cancelar operación en curso
*/ayuda <comando>* — Guía de un comando
*/creador* — Dueño del bot
*/version* — Versión y changelog
*/menu* — Menú principal
*/menu-global* — Lista completa
*/estado* — Estado ON/OFF del bot

Idiomas: _es en pt fr it de ja ko zh_""",
    "relaciones": """✦ *RELACIONES*
━━━━━━━━━━━━━━━━━━

*/novios @user* — Pareja al instante
*/casarse @user* — Propuesta de matrimonio
*/aceptar* — Aceptar propuesta
*/rechazar* — Rechazar propuesta
*/romper [@user]* — Terminar relación
*/pareja* — Ver pareja actual

_Propuestas expiran en 2 minutos_""",
    "juegos": """✦ *JUEGOS Y DIVERSIÓN*
━━━━━━━━━━━━━━━━━━

*Acciones* (menciona a alguien)
*/suerte* — Acción de suerte
*/beso* — Enviar un beso
*/golpe* — Dar un golpe
*/abrazo* — Abrazar
*/matar* — Acción de matar (juego)
*/bailar* — Bailar
*/patada* — Dar una patada
*/cachetada* — Cachetada
*/nalgada* — Nalgada
*/acariciar* — Acariciar
*/mordida* — Morder
*/mirada* — Mirada intensa
*/grito* — Gritar
*/bañate* — Bañarse
*/duerme* — Dormir
*/estudia* — Estudiar
*/come* — Comer
*/corre* — Correr
*/salta* — Saltar
*/llora* — Llorar
*/rie* — Reír
*/saluda* — Saludar
*/despide* — Despedirse
*/abofetea* — Abofetear
*/empuja* — Empujar
*/apunta* — Apuntar

*Medidores*
*/gay* */simp* */amor* */inteligencia*
*/pendejo* */cringe* */based* */frio*
*/calor* */iq* */rico* */pobre* */feo*
*/bonito* */alto* */bajo* */tonto*
*/crack* */virgen* */ligon*

*Otros*
*/8ball <pregunta>* — Bola 8 mágica
*/ship @u1 @u2* — Compatibilidad
*/dado* — Tirar un dado
*/moneda* — Cara o cruz
*/elegir a | b | c* — Elegir una opción
*/proyectarse* */insultar* */piropear*
*/verdad* */reto*""",
    "grupos": """✦ *GRUPOS*
━━━━━━━━━━━━━━━━━━

*/grupo* — Información del grupo
*/link* — Enlace de invitación
*/admins* — Lista de administradores
*/todos <texto>* — Mencionar a todos
*/abrir* — Abrir el grupo
*/cerrar* — Cerrar el grupo
*/kick @user* — Expulsar miembro
*/limpiar [n]* — Borrar mensajes del bot

_El bot y tú debéis ser administradores_""",
    "mod": """✦ *MODERACIÓN*
━━━━━━━━━━━━━━━━━━

*/mod* — Estado de moderación
*/filtro on|off* — Filtro de groserías
*/spam on|off* — Anti-spam
*/banear on|off* — Expulsión por spam
*/estado* — Resumen general""",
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

*Versión:* 3.2.1
_Ayuda de un comando:_ */ayuda <nombre>*"""
    if kind == "category":
        return CATEGORIES.get(category, "Categoría no encontrada. Usa */menu*.")
    if kind == "global":
        return f"""✦ *{name}* · LISTA GLOBAL
━━━━━━━━━━━━━━━━━━

*STICKERS / MEDIA*
*/s* — Imagen o video → sticker
*/s-a* — Sticker animado con audio
*/vrit <texto>* — Sticker de texto
*/qr <texto>* — Código QR
*/cut* — Recorte 1:1
*/stimg* — Sticker → imagen
*/stmp4* — Sticker → MP4 _(beta)_
*/toimg* — A imagen
*/tovideo* — Sticker animado → MP4
*/vd <link>* — Descargar media
*/vdmp3* — Video → MP3
*/pin <texto>* — Buscar imágenes _(beta)_
*/revelar* — Revelar “una sola vista”
*/tts <texto>* — Texto a voz

*UTILIDAD*
*/traducir* — Traducir texto
*/tr* — Alias de traducir
*/clima <ciudad>* — Clima
*/ayuda <cmd>* — Guía de comando
*/creador* — Dueño del bot
*/version* — Versión
*/menu* — Menú principal
*/menu-global* — Esta lista
*/estado* — Estado ON/OFF
*/cancel* — Cancelar operación

*RELACIONES*
*/novios @user* — Pareja al instante
*/casarse @user* — Propuesta
*/aceptar* — Aceptar propuesta
*/rechazar* — Rechazar propuesta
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
*/8ball <pregunta>* — Bola 8
*/ship @u1 @u2* — Compatibilidad
*/dado* */moneda* */elegir*
*/proyectarse* */insultar* */piropear*
*/verdad* */reto*

*GRUPOS*
*/grupo* — Info del grupo
*/link* — Enlace de invitación
*/admins* — Lista de admins
*/todos <texto>* — Mencionar todos
*/abrir* */cerrar* — Abrir o cerrar
*/kick @user* — Expulsar
*/limpiar [n]* — Borrar mensajes del bot

*MODERACIÓN*
*/mod* — Estado
*/filtro on|off* — Groserías
*/spam on|off* — Anti-spam
*/banear on|off* — Kick por spam
*/estado* — Resumen

*DUEÑO*
*/menu-admin* — Panel de administración
*/name-bot <nombre>* — Nombre visible
*/stname <pack> <author>* — Pack y autor
*/setphone <número>* — Número del bot

━━━━━━━━━━━━━━━━━━
Categorías: */menu*"""
    raise ValueError("Tipo de menú desconocido")
