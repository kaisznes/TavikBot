"""Generación de menús de texto optimizados para WhatsApp.
Estilo limpio con conectores de árbol y emojis de categoría.
No depende de WhatsApp ni de Baileys.
"""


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


def _h(title: str) -> str:
    """Cabecera de sección con línea simple."""
    return f"━━ {_bold(title)} ━━"


def _cmd(line: str) -> str:
    """Prefijo ligero legible en WhatsApp."""
    return f"▸ {line}"


def _sub(text: str) -> str:
    return f"  {text}"


CATEGORIES = {
    "stickers": f"""{_h('STICKERS')}

{_cmd('*/s* · */stk* · */st*')}
{_sub('Imagen o video → sticker')}
{_sub('(caption, reply o /s <link>)')}
{_sub('Usa */s recortar* para forzar 1:1')}

{_cmd('*/s-a* · */sa*')}
{_sub('Sticker animado con audio')}
{_sub('(responde a un video)')}

{_cmd('*/steal* · */robar*')}
{_sub('Roba un sticker (también con audio)')}
{_sub('Usa el pack actual del bot')}

{_cmd('*/vrit* · */texto* <texto>')}
{_sub('Sticker de texto (fondo blanco)')}

{_cmd('*/qr* <texto>')}
{_sub('Código QR como sticker')}

{_cmd('*/cut*')}
{_sub('Recorte cuadrado 1:1')}

{_cmd('*/stimg* · */toimg*')}
{_sub('Sticker → imagen PNG')}

{_cmd('*/stmp4* · */st2mp4*')}
{_sub('Sticker → video MP4')}
{_sub('(con o sin audio)')}

Detalle: */ayuda s*""",

    "descargas": f"""{_h('DESCARGAS')}

{_cmd('*/tk* <link>')}
{_sub('TikTok')}

{_cmd('*/ig* <link>')}
{_sub('Instagram')}

{_cmd('*/fb* <link>')}
{_sub('Facebook')}

{_cmd('*/yt* <link>')}
{_sub('YouTube')}

{_cmd('*/x* · */tw* <link>')}
{_sub('X / Twitter')}

{_cmd('*/pin* <link>')}
{_sub('Pinterest')}

{_cmd('*/dl* <link>')}
{_sub('Descarga genérica (cualquier plataforma)')}

{_cmd('*/vdmp3* · */mp3*')}
{_sub('Video → MP3')}

{_cmd('*/tts* <texto>')}
{_sub('Texto a voz')}

{_cmd('*/revelar* · */ver*')}
{_sub('Revelar “una sola vista”')}""",

    "herramientas": f"""{_h('HERRAMIENTAS')}

{_cmd('*/traducir* · */tr* <de> <a> <texto>')}
{_sub('Traducir entre idiomas')}

{_cmd('*/clima* · */weather* <ciudad>')}
{_sub('Clima actual de una ciudad')}

{_cmd('*/cancel* · */cancelar*')}
{_sub('Cancela una operación en curso')}

{_cmd('*/ayuda* <comando>')}
{_sub('Guía detallada de un comando')}

{_cmd('*/creador*')}
{_sub('Información del dueño')}

{_cmd('*/version* · */ver*')}
{_sub('Versión y novedades')}

{_cmd('*/menu*')}
{_sub('Menú principal por categorías')}

{_cmd('*/menu-global* · */menug*')}
{_sub('Lista completa de comandos')}

{_cmd('*/estado* · */status*')}
{_sub('Estado ON/OFF del bot')}

Idiomas: es · en · pt · fr · it · de · ja · ko · zh""",

    "vinculos": f"""{_h('VÍNCULOS')}

{_cmd('*/novios* @user')}
{_sub('Pareja al instante')}

{_cmd('*/casarse* @user')}
{_sub('Propuesta de matrimonio')}

{_cmd('*/aceptar*')}
{_sub('Aceptar propuesta')}

{_cmd('*/rechazar*')}
{_sub('Rechazar propuesta')}

{_cmd('*/romper* [@user]')}
{_sub('Terminar relación')}

{_cmd('*/pareja*')}
{_sub('Ver pareja actual')}

Las propuestas expiran en 2 minutos""",

    "diversion": f"""{_h('DIVERSION')}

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

*Juegos y preguntas*
{_cmd('*/8ball* <pregunta>')}  — Bola 8 mágica
{_cmd('*/ship* @u1 @u2')}      — Compatibilidad
{_cmd('*/dado*')}              — Tirar dado 1-6
{_cmd('*/moneda*')}            — Cara o cruz
{_cmd('*/elegir* a | b | c')}  — Elegir opción
{_cmd('*/proyectarse*')}       — Proyectarse
{_cmd('*/insultar*')}          — Insulto random
{_cmd('*/piropear*')}          — Piropear
{_cmd('*/verdad*')}            — Verdad
{_cmd('*/reto*')}              — Reto""",

    "comunidad": f"""{_h('COMUNIDAD')}

{_cmd('*/grupo*')}
{_sub('Información del grupo')}

{_cmd('*/link*')}
{_sub('Enlace de invitación')}

{_cmd('*/admins*')}
{_sub('Lista de administradores')}

{_cmd('*/todos* <texto>')}
{_sub('Mencionar a todos')}

{_cmd('*/abrir* · */cerrar*')}
{_sub('Abrir o cerrar el grupo')}

{_cmd('*/kick* @user')}
{_sub('Expulsar miembro')}

{_cmd('*/limpiar* [n]')}
{_sub('Borrar mensajes del bot')}

El bot y tú debéis ser administradores""",

    "seguridad": f"""{_h('SEGURIDAD')}

{_cmd('*/mod*')}
{_sub('Estado de moderación')}

{_cmd('*/filtro* on|off')}
{_sub('Filtro de groserías')}

{_cmd('*/spam* on|off')}
{_sub('Anti-spam')}

{_cmd('*/banear* on|off')}
{_sub('Expulsión por spam')}

{_cmd('*/estado*')}
{_sub('Resumen general del bot')}""",
}


def get_menu(kind, category="", bot_name="TAVIK BOT"):
    name = (bot_name or "TAVIK BOT").strip() or "TAVIK BOT"
    name_b = _bold(name)

    if kind == "main":
        return f"""*{name_b}*
{_bold('MENU PRINCIPAL')}

Elige una categoría:

{_cmd('*/stickers*')}     Stickers y media
{_cmd('*/descargas*')}    Descargar videos
{_cmd('*/herramientas*')} Utilidades
{_cmd('*/vinculos*')}     Relaciones
{_cmd('*/diversion*')}    Juegos y acciones
{_cmd('*/comunidad*')}    Grupos
{_cmd('*/seguridad*')}    Moderación

──────────────
{_cmd('*/menu-global* · */menug*')}
{_sub('Lista completa')}
{_cmd('*/menu-admin*')}
{_sub('Solo dueño')}
{_cmd('*/estado*')}
{_sub('Estado del bot')}

v3.4.1
Ayuda: */ayuda <comando>*"""

    if kind == "category":
        # Compatibilidad con nombres antiguos
        aliases = {
            "creacion": "stickers",
            "creación": "stickers",
            "downloads": "descargas",
            "download": "descargas",
        }
        cat = aliases.get(category, category)
        return CATEGORIES.get(cat, "Categoría no encontrada. Usa */menu*.")

    if kind == "global":
        return f"""*{name_b}*
{_bold('LISTA GLOBAL')}
Todos los comandos (sin admin)

{_h('STICKERS')}
{_cmd('*/s* · */stk* · */st*')}
{_sub('Imagen o video → sticker')}
{_cmd('*/s recortar*')}
{_sub('Sticker forzado 1:1')}
{_cmd('*/s-a* · */sa*')}
{_sub('Sticker animado con audio')}
{_cmd('*/steal* · */robar*')}
{_sub('Roba sticker (pack del bot)')}
{_cmd('*/vrit* · */texto* <texto>')}
{_sub('Sticker de texto')}
{_cmd('*/qr* <texto>')}
{_sub('Código QR como sticker')}
{_cmd('*/cut*')}
{_sub('Recorte cuadrado 1:1')}
{_cmd('*/stimg* · */toimg*')}
{_sub('Sticker → imagen PNG')}
{_cmd('*/stmp4* · */st2mp4*')}
{_sub('Sticker → video MP4')}

{_h('DESCARGAS')}
{_cmd('*/tk* <link>')}
{_sub('TikTok')}
{_cmd('*/ig* <link>')}
{_sub('Instagram')}
{_cmd('*/fb* <link>')}
{_sub('Facebook')}
{_cmd('*/yt* <link>')}
{_sub('YouTube')}
{_cmd('*/x* · */tw* <link>')}
{_sub('X / Twitter')}
{_cmd('*/pin* <link>')}
{_sub('Pinterest')}
{_cmd('*/dl* <link>')}
{_sub('Descarga genérica')}
{_cmd('*/vdmp3* · */mp3*')}
{_sub('Video → MP3')}
{_cmd('*/tts* <texto>')}
{_sub('Texto a voz')}
{_cmd('*/revelar* · */ver*')}
{_sub('Revelar una sola vista')}

{_h('HERRAMIENTAS')}
{_cmd('*/traducir* · */tr* <de> <a> <texto>')}
{_sub('Traducir idiomas')}
{_cmd('*/clima* · */weather* <ciudad>')}
{_sub('Clima actual')}
{_cmd('*/cancel* · */cancelar*')}
{_sub('Cancelar operación')}
{_cmd('*/ayuda* <comando>')}
{_sub('Guía de un comando')}
{_cmd('*/creador*')}
{_sub('Info del dueño')}
{_cmd('*/version* · */ver*')}
{_sub('Versión y novedades')}
{_cmd('*/menu*')}
{_sub('Menú por categorías')}
{_cmd('*/menu-global* · */menug*')}
{_sub('Esta lista completa')}
{_cmd('*/estado* · */status*')}
{_sub('Estado del bot')}

{_h('VÍNCULOS')}
{_cmd('*/novios* @user')}
{_sub('Pareja al instante')}
{_cmd('*/casarse* @user')}
{_sub('Propuesta de matrimonio')}
{_cmd('*/aceptar*')}
{_sub('Aceptar propuesta')}
{_cmd('*/rechazar*')}
{_sub('Rechazar propuesta')}
{_cmd('*/romper* [@user]')}
{_sub('Terminar relación')}
{_cmd('*/pareja*')}
{_sub('Ver pareja actual')}

{_h('DIVERSION — ACCIONES')}
{_cmd('*/suerte*')} · {_cmd('*/beso*')} · {_cmd('*/golpe*')}
{_cmd('*/abrazo*')} · {_cmd('*/matar*')} · {_cmd('*/bailar*')}
{_cmd('*/patada*')} · {_cmd('*/cachetada*')} · {_cmd('*/nalgada*')}
{_cmd('*/acariciar*')} · {_cmd('*/mordida*')} · {_cmd('*/mirada*')}
{_cmd('*/grito*')} · {_cmd('*/bañate*')} · {_cmd('*/duerme*')}
{_cmd('*/estudia*')} · {_cmd('*/come*')} · {_cmd('*/corre*')}
{_cmd('*/salta*')} · {_cmd('*/llora*')} · {_cmd('*/rie*')}
{_cmd('*/saluda*')} · {_cmd('*/despide*')} · {_cmd('*/abofetea*')}
{_cmd('*/empuja*')} · {_cmd('*/apunta*')}

{_h('DIVERSION — MEDIDORES')}
{_cmd('*/gay*')} · {_cmd('*/simp*')} · {_cmd('*/amor*')}
{_cmd('*/inteligencia*')} · {_cmd('*/pendejo*')} · {_cmd('*/cringe*')}
{_cmd('*/based*')} · {_cmd('*/frio*')} · {_cmd('*/calor*')}
{_cmd('*/iq*')} · {_cmd('*/rico*')} · {_cmd('*/pobre*')}
{_cmd('*/feo*')} · {_cmd('*/bonito*')} · {_cmd('*/alto*')}
{_cmd('*/bajo*')} · {_cmd('*/tonto*')} · {_cmd('*/crack*')}
{_cmd('*/virgen*')} · {_cmd('*/ligon*')}

{_h('DIVERSION — JUEGOS')}
{_cmd('*/8ball* <pregunta>')}
{_sub('Bola 8 mágica')}
{_cmd('*/ship* @u1 @u2')}
{_sub('Compatibilidad')}
{_cmd('*/dado*')}
{_sub('Tirar dado 1-6')}
{_cmd('*/moneda*')}
{_sub('Cara o cruz')}
{_cmd('*/elegir* a | b | c')}
{_sub('Elegir opción')}
{_cmd('*/proyectarse*')}
{_sub('Proyectarse')}
{_cmd('*/insultar*')}
{_sub('Insulto random')}
{_cmd('*/piropear*')}
{_sub('Piropear')}
{_cmd('*/verdad*')}
{_sub('Verdad')}
{_cmd('*/reto*')}
{_sub('Reto')}

{_h('COMUNIDAD')}
{_cmd('*/grupo*')}
{_sub('Info del grupo')}
{_cmd('*/link*')}
{_sub('Enlace de invitación')}
{_cmd('*/admins*')}
{_sub('Lista de admins')}
{_cmd('*/todos* <texto>')}
{_sub('Mencionar a todos')}
{_cmd('*/abrir* · */cerrar*')}
{_sub('Abrir o cerrar grupo')}
{_cmd('*/kick* @user')}
{_sub('Expulsar miembro')}
{_cmd('*/limpiar* [n]')}
{_sub('Borrar mensajes del bot')}

{_h('SEGURIDAD')}
{_cmd('*/mod*')}
{_sub('Estado de moderación')}
{_cmd('*/filtro* on|off')}
{_sub('Filtro de groserías')}
{_cmd('*/spam* on|off')}
{_sub('Anti-spam')}
{_cmd('*/banear* on|off')}
{_sub('Expulsión por spam')}
{_cmd('*/estado*')}
{_sub('Resumen del bot')}

v3.4.1 · */ayuda <comando>*
(comandos de admin: */menu-admin*)"""

    return "Usa */menu*."
