"""Generación de menús de texto; no depende de WhatsApp ni de Baileys."""


def _bold(s: str) -> str:
    """Convierte texto a Mathematical Bold (incluye acentos comunes en español)."""
    base = str.maketrans(
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
        "𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵",
    )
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


def _frame_top(title: str, width: int = 22) -> str:
    t = _bold(title)
    pad = max(0, width - len(title) - 2)
    left = pad // 2
    right = pad - left
    return f"┏{'━' * left} {t} {'━' * right}┓"


def _frame_mid(text: str = "", width: int = 22) -> str:
    if not text:
        return f"┣{'━' * (width + 2)}┫"
    return f"┃ {text}"


def _frame_bot(width: int = 22) -> str:
    return f"┗{'━' * (width + 2)}┛"


def _cmd(line: str) -> str:
    """Prefijo > para estilo grisáceo en WhatsApp."""
    return f"> {line}"


CATEGORIES = {
    "creacion": f"""{_frame_top('CREACION VISUAL')}
{_frame_mid()}
{_cmd('*/s* · */stk* · */st*')}
  Imagen o video → sticker
  (caption, reply o /s <link>)

{_cmd('*/s-a* · */sa*')}
  Sticker animado con audio
  (responde a un video)

{_cmd('*/steal* · */robar* <nombre>')}
  Roba un sticker (también con audio)
  Ej: /steal Mi Pack | Autor

{_cmd('*/vrit* · */texto* <texto>')}
  Sticker de texto (fondo blanco)

{_cmd('*/qr* <texto>')}
  Código QR como sticker

{_cmd('*/cut*')}
  Recorte cuadrado 1:1

{_cmd('*/stimg*')}
  Sticker → imagen PNG

{_cmd('*/stmp4* · */st2mp4*')}
  Sticker → video MP4
  (con o sin audio)

{_cmd('*/vd* <link>')}
  Descargar media (YT, TikTok…)

{_cmd('*/vdmp3* · */mp3*')}
  Video → MP3

{_cmd('*/tts* <texto>')}
  Texto a voz

{_cmd('*/revelar* · */ver*')}
  Revelar “una sola vista”

{_frame_bot()}
Detalle: */ayuda s*""",

    "herramientas": f"""{_frame_top('HERRAMIENTAS')}
{_frame_mid()}
{_cmd('*/traducir* · */tr* <de> <a> <texto>')}
  Traducir entre idiomas

{_cmd('*/clima* · */weather* <ciudad>')}
  Clima actual de una ciudad

{_cmd('*/cancel* · */cancelar*')}
  Cancela una operación en curso

{_cmd('*/ayuda* <comando>')}
  Guía detallada de un comando

{_cmd('*/creador*')}
  Información del dueño

{_cmd('*/version* · */ver*')}
  Versión y novedades

{_cmd('*/menu*')}
  Menú principal por categorías

{_cmd('*/menu-global* · */menug*')}
  Lista completa de comandos

{_cmd('*/estado* · */status*')}
  Estado ON/OFF del bot

{_frame_bot()}
Idiomas: es · en · pt · fr · it · de · ja · ko · zh""",

    "vinculos": f"""{_frame_top('VINCULOS')}
{_frame_mid()}
{_cmd('*/novios* @user')}
  Pareja al instante

{_cmd('*/casarse* @user')}
  Propuesta de matrimonio

{_cmd('*/aceptar*')}
  Aceptar propuesta

{_cmd('*/rechazar*')}
  Rechazar propuesta

{_cmd('*/romper* [@user]')}
  Terminar relación

{_cmd('*/pareja*')}
  Ver pareja actual

{_frame_bot()}
Las propuestas expiran en 2 minutos""",

    "diversion": f"""{_frame_top('DIVERSION')}
{_frame_mid()}
*Acciones* (menciona a alguien)

{_cmd('*/suerte*')}      — Buena suerte
{_cmd('*/beso*')}        — Dar un beso
{_cmd('*/golpe*')}       — Golpear
{_cmd('*/abrazo*')}      — Abrazar
{_cmd('*/matar*')}       — Matar (broma)
{_cmd('*/bailar*')}      — Bailar
{_cmd('*/patada*')}      — Dar patada
{_cmd('*/cachetada*')}   — Cacheteada
{_cmd('*/nalgada*')}     — Nalgada
{_cmd('*/acariciar*')}   — Acariciar
{_cmd('*/mordida*')}     — Morder
{_cmd('*/mirada*')}      — Mirada intensa
{_cmd('*/grito*')}       — Gritar
{_cmd('*/bañate*')}      — Mandar a bañarse
{_cmd('*/duerme*')}      — Mandar a dormir
{_cmd('*/estudia*')}     — Mandar a estudiar
{_cmd('*/come*')}        — Mandar a comer
{_cmd('*/corre*')}       — Hacer correr
{_cmd('*/salta*')}       — Hacer saltar
{_cmd('*/llora*')}       — Hacer llorar
{_cmd('*/rie*')}         — Hacer reír
{_cmd('*/saluda*')}      — Saludar
{_cmd('*/despide*')}     — Despedir
{_cmd('*/abofetea*')}    — Abofetear
{_cmd('*/empuja*')}      — Empujar
{_cmd('*/apunta*')}      — Apuntar

*Medidores*

{_cmd('*/gay*')}            — % gay
{_cmd('*/simp*')}           — % simp
{_cmd('*/amor*')}           — % de amor
{_cmd('*/inteligencia*')}   — Nivel de IQ
{_cmd('*/pendejo*')}        — % pendejo
{_cmd('*/cringe*')}         — Nivel cringe
{_cmd('*/based*')}          — Nivel based
{_cmd('*/frio*')}           — Qué tan frío
{_cmd('*/calor*')}          — Qué tan caliente
{_cmd('*/iq*')}             — IQ estimado
{_cmd('*/rico*')}           — % rico
{_cmd('*/pobre*')}          — % pobre
{_cmd('*/feo*')}            — % feo
{_cmd('*/bonito*')}         — % bonito
{_cmd('*/alto*')}           — Estatura alta
{_cmd('*/bajo*')}           — Estatura baja
{_cmd('*/tonto*')}          — % tonto
{_cmd('*/crack*')}          — Nivel crack
{_cmd('*/virgen*')}         — % virgen
{_cmd('*/ligon*')}          — Nivel ligón

*Otros*

{_cmd('*/8ball* <pregunta>')}  — Bola 8 mágica
{_cmd('*/ship* @u1 @u2')}      — Compatibilidad
{_cmd('*/dado*')}              — Tirar dado 1-6
{_cmd('*/moneda*')}            — Cara o cruz
{_cmd('*/elegir* a | b | c')}  — Elegir opción
{_cmd('*/proyectarse*')}       — Proyectarse
{_cmd('*/insultar*')}          — Insulto random
{_cmd('*/piropear*')}          — Piropear
{_cmd('*/verdad*')}            — Verdad
{_cmd('*/reto*')}              — Reto

{_frame_bot()}""",

    "comunidad": f"""{_frame_top('COMUNIDAD')}
{_frame_mid()}
{_cmd('*/grupo*')}
  Información del grupo

{_cmd('*/link*')}
  Enlace de invitación

{_cmd('*/admins*')}
  Lista de administradores

{_cmd('*/todos* <texto>')}
  Mencionar a todos

{_cmd('*/abrir* · */cerrar*')}
  Abrir o cerrar el grupo

{_cmd('*/kick* @user')}
  Expulsar miembro

{_cmd('*/limpiar* [n]')}
  Borrar mensajes del bot

{_frame_bot()}
El bot y tú debéis ser administradores""",

    "seguridad": f"""{_frame_top('SEGURIDAD')}
{_frame_mid()}
{_cmd('*/mod*')}
  Estado de moderación

{_cmd('*/filtro* on|off')}
  Filtro de groserías

{_cmd('*/spam* on|off')}
  Anti-spam

{_cmd('*/banear* on|off')}
  Expulsión por spam

{_cmd('*/estado*')}
  Resumen general del bot

{_frame_bot()}""",
}


def get_menu(kind, category="", bot_name="TAVIK BOT"):
    name = (bot_name or "TAVIK BOT").strip() or "TAVIK BOT"
    name_b = _bold(name)

    if kind == "main":
        return f"""┏━━━━━━━━━━━━━━━━━━━━┓
┃  {name_b}
┣━━━━━━━━━━━━━━━━━━━━┫
┃  {_bold('MENU PRINCIPAL')}
┗━━━━━━━━━━━━━━━━━━━━┛

Elige una categoría:

{_cmd('*/creacion*')}      Stickers y media
{_cmd('*/herramientas*')}  Utilidades
{_cmd('*/vinculos*')}      Relaciones
{_cmd('*/diversion*')}     Juegos y acciones
{_cmd('*/comunidad*')}     Grupos
{_cmd('*/seguridad*')}     Moderación

┏━━━━━━━━━━━━━━━━━━━━┓
{_cmd('*/menu-global* · */menug*')}
  Lista completa
{_cmd('*/menu-admin*')}
  Solo dueño
{_cmd('*/estado*')}
  Estado del bot
┗━━━━━━━━━━━━━━━━━━━━┛

v3.3.2
Ayuda: */ayuda <comando>*"""

    if kind == "category":
        return CATEGORIES.get(category, "Categoría no encontrada. Usa */menu*.")

    if kind == "global":
        return f"""┏━━━━━━━━━━━━━━━━━━━━┓
┃  {name_b}
┣━━━━━━━━━━━━━━━━━━━━┫
┃  {_bold('LISTA GLOBAL')}
┗━━━━━━━━━━━━━━━━━━━━┛

Más de 80 comandos organizados
por categorías.

── {_bold('CREACION VISUAL')} ──

{_cmd('*/s* · */stk* · */st*')}
  Imagen o video → sticker

{_cmd('*/s-a* · */sa*')}
  Sticker animado con audio

{_cmd('*/steal* · */robar* <nombre>')}
  Robar sticker (también con audio)

{_cmd('*/vrit* · */texto* <texto>')}
  Sticker de texto

{_cmd('*/qr* <texto>')}
  Código QR como sticker

{_cmd('*/cut*')}
  Recorte cuadrado 1:1

{_cmd('*/stimg*')}
  Sticker → imagen PNG

{_cmd('*/stmp4* · */st2mp4*')}
  Sticker → video MP4

{_cmd('*/vd* <link>')}
  Descargar media (YT, TikTok…)

{_cmd('*/vdmp3* · */mp3*')}
  Video → MP3

{_cmd('*/tts* <texto>')}
  Texto a voz

{_cmd('*/revelar* · */ver*')}
  Revelar “una sola vista”

── {_bold('HERRAMIENTAS')} ──

{_cmd('*/traducir* · */tr* <de> <a> <texto>')}
  Traducir entre idiomas

{_cmd('*/clima* · */weather* <ciudad>')}
  Clima actual

{_cmd('*/cancel* · */cancelar*')}
  Cancelar operación en curso

{_cmd('*/ayuda* <comando>')}
  Guía de un comando

{_cmd('*/creador*')}
  Dueño del bot

{_cmd('*/version* · */ver*')}
  Versión y novedades

{_cmd('*/menu*')}
  Menú principal

{_cmd('*/menu-global* · */menug*')}
  Esta lista completa

{_cmd('*/estado* · */status*')}
  Estado ON/OFF del bot

── {_bold('VINCULOS')} ──

{_cmd('*/novios* @user')}
  Pareja al instante

{_cmd('*/casarse* @user')}
  Propuesta de matrimonio

{_cmd('*/aceptar*')}
  Aceptar propuesta

{_cmd('*/rechazar*')}
  Rechazar propuesta

{_cmd('*/romper* [@user]')}
  Terminar relación

{_cmd('*/pareja*')}
  Ver pareja actual

── {_bold('DIVERSION')} ──

*Acciones*
{_cmd('*/suerte*')}      — Buena suerte
{_cmd('*/beso*')}        — Dar un beso
{_cmd('*/golpe*')}       — Golpear
{_cmd('*/abrazo*')}      — Abrazar
{_cmd('*/matar*')}       — Matar (broma)
{_cmd('*/bailar*')}      — Bailar
{_cmd('*/patada*')}      — Dar patada
{_cmd('*/cachetada*')}   — Cacheteada
{_cmd('*/nalgada*')}     — Nalgada
{_cmd('*/acariciar*')}   — Acariciar
{_cmd('*/mordida*')}     — Morder
{_cmd('*/mirada*')}      — Mirada intensa
{_cmd('*/grito*')}       — Gritar
{_cmd('*/bañate*')}      — Mandar a bañarse
{_cmd('*/duerme*')}      — Mandar a dormir
{_cmd('*/estudia*')}     — Mandar a estudiar
{_cmd('*/come*')}        — Mandar a comer
{_cmd('*/corre*')}       — Hacer correr
{_cmd('*/salta*')}       — Hacer saltar
{_cmd('*/llora*')}       — Hacer llorar
{_cmd('*/rie*')}         — Hacer reír
{_cmd('*/saluda*')}      — Saludar
{_cmd('*/despide*')}     — Despedir
{_cmd('*/abofetea*')}    — Abofetear
{_cmd('*/empuja*')}      — Empujar
{_cmd('*/apunta*')}      — Apuntar

*Medidores*
{_cmd('*/gay*')}            — % gay
{_cmd('*/simp*')}           — % simp
{_cmd('*/amor*')}           — % de amor
{_cmd('*/inteligencia*')}   — Nivel de IQ
{_cmd('*/pendejo*')}        — % pendejo
{_cmd('*/cringe*')}         — Nivel cringe
{_cmd('*/based*')}          — Nivel based
{_cmd('*/frio*')}           — Qué tan frío
{_cmd('*/calor*')}          — Qué tan caliente
{_cmd('*/iq*')}             — IQ estimado
{_cmd('*/rico*')}           — % rico
{_cmd('*/pobre*')}          — % pobre
{_cmd('*/feo*')}            — % feo
{_cmd('*/bonito*')}         — % bonito
{_cmd('*/alto*')}           — Estatura alta
{_cmd('*/bajo*')}           — Estatura baja
{_cmd('*/tonto*')}          — % tonto
{_cmd('*/crack*')}          — Nivel crack
{_cmd('*/virgen*')}         — % virgen
{_cmd('*/ligon*')}          — Nivel ligón

*Otros*
{_cmd('*/8ball* <pregunta>')}  — Bola 8 mágica
{_cmd('*/ship* @u1 @u2')}      — Compatibilidad
{_cmd('*/dado*')}              — Tirar dado 1-6
{_cmd('*/moneda*')}            — Cara o cruz
{_cmd('*/elegir* a | b | c')}  — Elegir opción
{_cmd('*/proyectarse*')}       — Proyectarse
{_cmd('*/insultar*')}          — Insulto random
{_cmd('*/piropear*')}          — Piropear
{_cmd('*/verdad*')}            — Verdad
{_cmd('*/reto*')}              — Reto

── {_bold('COMUNIDAD')} ──

{_cmd('*/grupo*')}
  Información del grupo

{_cmd('*/link*')}
  Enlace de invitación

{_cmd('*/admins*')}
  Lista de administradores

{_cmd('*/todos* <texto>')}
  Mencionar a todos

{_cmd('*/abrir* · */cerrar*')}
  Abrir o cerrar el grupo

{_cmd('*/kick* @user')}
  Expulsar miembro

{_cmd('*/limpiar* [n]')}
  Borrar mensajes del bot

── {_bold('SEGURIDAD')} ──

{_cmd('*/mod*')}
  Estado de moderación

{_cmd('*/filtro* on|off')}
  Filtro de groserías

{_cmd('*/spam* on|off')}
  Anti-spam

{_cmd('*/banear* on|off')}
  Expulsión por spam

{_cmd('*/estado*')}
  Resumen general

── {_bold('PANEL DUENO')} ──

{_cmd('*/menu-admin*')}
  Panel de administración

{_cmd('*/name-bot* <nombre>')}
  Nombre visible del bot

{_cmd('*/stname* Nombre | Autor')}
  Pack de stickers

{_cmd('*/setphone* <número>')}
  Número del bot

{_cmd('*/bot on* · */bot off*')}
  Activar o desactivar en grupo

{_cmd('*/cbsticker* · */cdmsj*')}
  Cooldown modo 4

{_cmd('*/s-duracion* <s>')}
  Duración de stickers

┏━━━━━━━━━━━━━━━━━━━━┓
Categorías: */menu*
v3.3.2
┗━━━━━━━━━━━━━━━━━━━━┛"""

    raise ValueError("Tipo de menú desconocido")
