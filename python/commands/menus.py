"""Generación de menús de texto; no depende de WhatsApp ni de Baileys."""

def _bold(s: str) -> str:
    """Convierte texto a Mathematical Bold (incluye acentos comunes en español)."""
    base = str.maketrans(
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
        "𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵",
    )
    # Acentos y ñ (aproximación visual limpia)
    accents = {
        "Á": "𝗔", "É": "𝗘", "Í": "𝗜", "Ó": "𝗢", "Ú": "𝗨", "Ñ": "𝗡",
        "á": "𝗮", "é": "𝗲", "í": "𝗶", "ó": "𝗼", "ú": "𝘂", "ñ": "𝗻",
        "Ü": "𝗨", "ü": "𝘂",
    }
    out = []
    for ch in s:
        if ch in accents:
            out.append(accents[ch])
        else:
            out.append(ch.translate(base))
    return "".join(out)


CATEGORIES = {
    "creacion": f"""{_bold("CREACION VISUAL")}
────────────────────

› */s* · */stk* · */st*
  Imagen o video → sticker
  (caption, reply o /s <link>)

› */s-a* · */sa*
  Sticker animado con audio
  (responde a un video)

› */steal* · */robar* <nombre>
  Roba un sticker (también con audio)
  Ej: /steal Mi Pack | Autor

› */vrit* · */texto* <texto>
  Sticker de texto (fondo blanco)

› */qr* <texto>
  Código QR como sticker

› */cut*
  Recorte cuadrado 1:1

› */stimg*
  Sticker → imagen PNG

› */stmp4* · */st2mp4*
  Sticker → video MP4
  (con o sin audio)

› */vd* <link>
  Descargar media (YT, TikTok…)

› */vdmp3* · */mp3*
  Video → MP3

› */tts* <texto>
  Texto a voz

› */revelar* · */ver*
  Revelar “una sola vista”

────────────────────
Detalle: */ayuda s*""",

    "herramientas": f"""{_bold("HERRAMIENTAS")}
────────────────────

› */traducir* · */tr* <de> <a> <texto>
  Traducir entre idiomas

› */clima* · */weather* <ciudad>
  Clima actual de una ciudad

› */cancel* · */cancelar*
  Cancela una operación en curso

› */ayuda* <comando>
  Guía detallada de un comando

› */creador*
  Información del dueño

› */version* · */ver*
  Versión y novedades

› */menu*
  Menú principal por categorías

› */menu-global* · */menug*
  Lista completa de comandos

› */estado* · */status*
  Estado ON/OFF del bot

────────────────────
Idiomas: es · en · pt · fr · it · de · ja · ko · zh""",

    "vinculos": f"""{_bold("VINCULOS")}
────────────────────

› */novios* @user
  Pareja al instante

› */casarse* @user
  Propuesta de matrimonio

› */aceptar*
  Aceptar propuesta

› */rechazar*
  Rechazar propuesta

› */romper* [@user]
  Terminar relación

› */pareja*
  Ver pareja actual

────────────────────
Las propuestas expiran en 2 minutos""",

    "diversion": f"""{_bold("DIVERSION")}
────────────────────

*Acciones* (menciona a alguien)

› */suerte*     —  Buena suerte
› */beso*       —  Dar un beso
› */golpe*      —  Golpear
› */abrazo*     —  Abrazar
› */matar*      —  Matar (broma)
› */bailar*     —  Bailar
› */patada*     —  Dar patada
› */cachetada*  —  Cacheteada
› */nalgada*    —  Nalgada
› */acariciar*  —  Acariciar
› */mordida*    —  Morder
› */mirada*     —  Mirada intensa
› */grito*      —  Gritar
› */bañate*     —  Mandar a bañarse
› */duerme*     —  Mandar a dormir
› */estudia*    —  Mandar a estudiar
› */come*       —  Mandar a comer
› */corre*      —  Hacer correr
› */salta*      —  Hacer saltar
› */llora*      —  Hacer llorar
› */rie*        —  Hacer reír
› */saluda*     —  Saludar
› */despide*    —  Despedir
› */abofetea*   —  Abofetear
› */empuja*     —  Empujar
› */apunta*     —  Apuntar

*Medidores*

› */gay*           —  % gay
› */simp*          —  % simp
› */amor*          —  % de amor
› */inteligencia*  —  Nivel de IQ
› */pendejo*       —  % pendejo
› */cringe*        —  Nivel cringe
› */based*         —  Nivel based
› */frio*          —  Qué tan frío
› */calor*         —  Qué tan caliente
› */iq*            —  IQ estimado
› */rico*          —  % rico
› */pobre*         —  % pobre
› */feo*           —  % feo
› */bonito*        —  % bonito
› */alto*          —  Estatura alta
› */bajo*          —  Estatura baja
› */tonto*         —  % tonto
› */crack*         —  Nivel crack
› */virgen*        —  % virgen
› */ligon*         —  Nivel ligón

*Otros*

› */8ball* <pregunta>  —  Bola 8 mágica
› */ship* @u1 @u2      —  Compatibilidad
› */dado*              —  Tirar dado 1-6
› */moneda*            —  Cara o cruz
› */elegir* a | b | c  —  Elegir opción
› */proyectarse*       —  Proyectarse
› */insultar*          —  Insulto random
› */piropear*          —  Piropear
› */verdad*            —  Verdad
› */reto*              —  Reto""",

    "comunidad": f"""{_bold("COMUNIDAD")}
────────────────────

› */grupo*
  Información del grupo

› */link*
  Enlace de invitación

› */admins*
  Lista de administradores

› */todos* <texto>
  Mencionar a todos

› */abrir* · */cerrar*
  Abrir o cerrar el grupo

› */kick* @user
  Expulsar miembro

› */limpiar* [n]
  Borrar mensajes del bot

────────────────────
El bot y tú debéis ser administradores""",

    "seguridad": f"""{_bold("SEGURIDAD")}
────────────────────

› */mod*
  Estado de moderación

› */filtro* on|off
  Filtro de groserías

› */spam* on|off
  Anti-spam

› */banear* on|off
  Expulsión por spam

› */estado*
  Resumen general del bot""",
}


def get_menu(kind, category="", bot_name="TAVIK BOT"):
    name = (bot_name or "TAVIK BOT").strip() or "TAVIK BOT"
    name_b = _bold(name)

    if kind == "main":
        return f"""{name_b}
────────────────────
{_bold("MENU PRINCIPAL")}

Elige una categoría:

› */creacion*      Stickers y media
› */herramientas*  Utilidades
› */vinculos*      Relaciones
› */diversion*     Juegos y acciones
› */comunidad*     Grupos
› */seguridad*     Moderación

────────────────────
*/menu-global* · */menug*  — Lista completa
*/menu-admin*              — Solo dueño
*/estado*                  — Estado del bot

v3.3.1
Ayuda: */ayuda <comando>*"""

    if kind == "category":
        return CATEGORIES.get(category, "Categoría no encontrada. Usa */menu*.")

    if kind == "global":
        return f"""{name_b}
────────────────────
{_bold("LISTA GLOBAL DE COMANDOS")}

Más de 80 comandos organizados
por categorías.

── {_bold("CREACION VISUAL")} ──

› */s* · */stk* · */st*
  Imagen o video → sticker

› */s-a* · */sa*
  Sticker animado con audio

› */steal* · */robar* <nombre>
  Robar sticker (también con audio)

› */vrit* · */texto* <texto>
  Sticker de texto

› */qr* <texto>
  Código QR como sticker

› */cut*
  Recorte cuadrado 1:1

› */stimg*
  Sticker → imagen PNG

› */stmp4* · */st2mp4*
  Sticker → video MP4

› */vd* <link>
  Descargar media (YT, TikTok…)

› */vdmp3* · */mp3*
  Video → MP3

› */tts* <texto>
  Texto a voz

› */revelar* · */ver*
  Revelar “una sola vista”

── {_bold("HERRAMIENTAS")} ──

› */traducir* · */tr* <de> <a> <texto>
  Traducir entre idiomas

› */clima* · */weather* <ciudad>
  Clima actual

› */cancel* · */cancelar*
  Cancelar operación en curso

› */ayuda* <comando>
  Guía de un comando

› */creador*
  Dueño del bot

› */version* · */ver*
  Versión y novedades

› */menu*
  Menú principal

› */menu-global* · */menug*
  Esta lista completa

› */estado* · */status*
  Estado ON/OFF del bot

── {_bold("VINCULOS")} ──

› */novios* @user
  Pareja al instante

› */casarse* @user
  Propuesta de matrimonio

› */aceptar*
  Aceptar propuesta

› */rechazar*
  Rechazar propuesta

› */romper* [@user]
  Terminar relación

› */pareja*
  Ver pareja actual

── {_bold("DIVERSION")} ──

*Acciones*
› */suerte*     — Buena suerte
› */beso*       — Dar un beso
› */golpe*      — Golpear
› */abrazo*     — Abrazar
› */matar*      — Matar (broma)
› */bailar*     — Bailar
› */patada*     — Dar patada
› */cachetada*  — Cacheteada
› */nalgada*    — Nalgada
› */acariciar*  — Acariciar
› */mordida*    — Morder
› */mirada*     — Mirada intensa
› */grito*      — Gritar
› */bañate*     — Mandar a bañarse
› */duerme*     — Mandar a dormir
› */estudia*    — Mandar a estudiar
› */come*       — Mandar a comer
› */corre*      — Hacer correr
› */salta*      — Hacer saltar
› */llora*      — Hacer llorar
› */rie*        — Hacer reír
› */saluda*     — Saludar
› */despide*    — Despedir
› */abofetea*   — Abofetear
› */empuja*     — Empujar
› */apunta*     — Apuntar

*Medidores*
› */gay*           — % gay
› */simp*          — % simp
› */amor*          — % de amor
› */inteligencia*  — Nivel de IQ
› */pendejo*       — % pendejo
› */cringe*        — Nivel cringe
› */based*         — Nivel based
› */frio*          — Qué tan frío
› */calor*         — Qué tan caliente
› */iq*            — IQ estimado
› */rico*          — % rico
› */pobre*         — % pobre
› */feo*           — % feo
› */bonito*        — % bonito
› */alto*          — Estatura alta
› */bajo*          — Estatura baja
› */tonto*         — % tonto
› */crack*         — Nivel crack
› */virgen*        — % virgen
› */ligon*         — Nivel ligón

*Otros*
› */8ball* <pregunta>  — Bola 8 mágica
› */ship* @u1 @u2      — Compatibilidad
› */dado*              — Tirar dado 1-6
› */moneda*            — Cara o cruz
› */elegir* a | b | c  — Elegir opción
› */proyectarse*       — Proyectarse
› */insultar*          — Insulto random
› */piropear*          — Piropear
› */verdad*            — Verdad
› */reto*              — Reto

── {_bold("COMUNIDAD")} ──

› */grupo*
  Información del grupo

› */link*
  Enlace de invitación

› */admins*
  Lista de administradores

› */todos* <texto>
  Mencionar a todos

› */abrir* · */cerrar*
  Abrir o cerrar el grupo

› */kick* @user
  Expulsar miembro

› */limpiar* [n]
  Borrar mensajes del bot

── {_bold("SEGURIDAD")} ──

› */mod*
  Estado de moderación

› */filtro* on|off
  Filtro de groserías

› */spam* on|off
  Anti-spam

› */banear* on|off
  Expulsión por spam

› */estado*
  Resumen general

── {_bold("PANEL DUENO")} ──

› */menu-admin*
  Panel de administración

› */name-bot* <nombre>
  Nombre visible del bot

› */stname* Nombre | Autor
  Pack de stickers

› */setphone* <número>
  Número del bot

› */bot on* · */bot off*
  Activar o desactivar en grupo

› */cbsticker* · */cdmsj*
  Cooldown modo 4

› */s-duracion* <s>
  Duración de stickers

────────────────────
Categorías: */menu*
v3.3.1"""

    raise ValueError("Tipo de menú desconocido")
