"""Generacion de menus de texto optimizados para WhatsApp.
Descripcion al lado del comando. Global: un comando por linea.
"""


def _bold(s: str) -> str:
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
    return f"━━ {_bold(title)} ━━"


def _line(cmd: str, desc: str) -> str:
    """Un comando por linea: comando + descripcion al lado."""
    return f"▸ {cmd} — {desc}"


CATEGORIES = {
    "stickers": f"""{_h('STICKERS')}

{_line('*/s* · */stk* · */st*', 'imagen/video → sticker')}
{_line('*/s recortar*', 'sticker forzado 1:1')}
{_line('*/s-a* · */sa*', 'sticker animado con audio')}
{_line('*/s-a recortar*', 'sticker con audio 1:1')}
{_line('*/as*', 'combina sticker + audio')}
{_line('*/steal* · */robar*', 'roba sticker (pack del bot)')}
{_line('*/vrit* · */texto* <texto>', 'sticker de texto')}
{_line('*/qr* <texto>', 'codigo QR como sticker')}
{_line('*/cut*', 'recorte cuadrado 1:1')}
{_line('*/stimg* · */toimg*', 'sticker → imagen PNG')}
{_line('*/stmp4* · */st2mp4*', 'sticker → video MP4')}

Detalle: */ayuda s* · Novedades: */news*""",

    "descargas": f"""{_h('DESCARGAS')}

{_line('*/tk* <link>', 'TikTok')}
{_line('*/ig* <link>', 'Instagram')}
{_line('*/fb* <link>', 'Facebook')}
{_line('*/yt* <link>', 'YouTube')}
{_line('*/x* · */tw* <link>', 'X / Twitter')}
{_line('*/pin* <link>', 'Pinterest')}
{_line('*/dl* · */vd* <link>', 'descarga generica (multi-plataforma)')}
{_line('*/vdmp3* · */mp3*', 'video → MP3')}
{_line('*/tts* <texto>', 'texto a voz')}
{_line('*/revelar* · */ver*', 'revelar una sola vista')}""",

    "herramientas": f"""{_h('HERRAMIENTAS')}

{_line('*/traducir* · */tr* <de> <a> <texto>', 'traducir idiomas')}
{_line('*/clima* · */weather* <ciudad>', 'clima actual')}
{_line('*/cancel* · */cancelar*', 'cancelar operacion')}
{_line('*/ayuda* <comando>', 'guia de un comando')}
{_line('*/creador*', 'info del dueno')}
{_line('*/version* · */ver*', 'version y novedades')}
{_line('*/news*', 'comandos nuevos de esta version')}
{_line('*/menu*', 'menu por categorias')}
{_line('*/menu-global* · */menug*', 'lista completa')}
{_line('*/estado* · */status*', 'estado del bot')}

Idiomas: es · en · pt · fr · it · de · ja · ko · zh""",

    "siempre": f"""{_h('SIEMPRE ACTIVOS')}

Comandos que funcionan *sin escribir* /comando:

{_line('Audio ↔ Sticker', 'responde un audio con un sticker')}
{_line('(o al reves)', 'responde un sticker con un audio')}

Se combinan en un sticker con sonido.
Si el audio dura mas que el sticker, se recorta.

Tambien puedes usar */as* de forma explicita.""",

    "vinculos": f"""{_h('VINCULOS')}

{_line('*/novios* @user', 'pareja al instante')}
{_line('*/casarse* @user', 'propuesta de matrimonio')}
{_line('*/aceptar*', 'aceptar propuesta')}
{_line('*/rechazar*', 'rechazar propuesta')}
{_line('*/romper* [@user]', 'terminar relacion')}
{_line('*/pareja*', 'ver pareja actual')}

Las propuestas expiran en 2 minutos""",

    "diversion": f"""{_h('DIVERSION')}

*Acciones*
{_line('*/suerte*', 'buena suerte')}
{_line('*/beso*', 'dar un beso')}
{_line('*/golpe*', 'golpear')}
{_line('*/abrazo*', 'abrazar')}
{_line('*/matar*', 'matar (broma)')}
{_line('*/bailar*', 'bailar')}
{_line('*/patada*', 'dar patada')}
{_line('*/cachetada*', 'cacheteada')}
{_line('*/nalgada*', 'nalgada')}
{_line('*/acariciar*', 'acariciar')}
{_line('*/mordida*', 'morder')}
{_line('*/mirada*', 'mirada intensa')}
{_line('*/grito*', 'gritar')}
{_line('*/banate*', 'mandar a banarse')}
{_line('*/duerme*', 'mandar a dormir')}
{_line('*/estudia*', 'mandar a estudiar')}
{_line('*/come*', 'mandar a comer')}
{_line('*/corre*', 'hacer correr')}
{_line('*/salta*', 'hacer saltar')}
{_line('*/llora*', 'hacer llorar')}
{_line('*/rie*', 'hacer reir')}
{_line('*/saluda*', 'saludar')}
{_line('*/despide*', 'despedir')}
{_line('*/abofetea*', 'abofetear')}
{_line('*/empuja*', 'empujar')}
{_line('*/apunta*', 'apuntar')}

*Medidores*
{_line('*/gay*', '% gay')}
{_line('*/simp*', '% simp')}
{_line('*/amor*', '% de amor')}
{_line('*/inteligencia*', 'nivel de IQ')}
{_line('*/pendejo*', '% pendejo')}
{_line('*/cringe*', 'nivel cringe')}
{_line('*/based*', 'nivel based')}
{_line('*/frio*', 'que tan frio')}
{_line('*/calor*', 'que tan caliente')}
{_line('*/iq*', 'IQ estimado')}
{_line('*/rico*', '% rico')}
{_line('*/pobre*', '% pobre')}
{_line('*/feo*', '% feo')}
{_line('*/bonito*', '% bonito')}
{_line('*/alto*', 'estatura alta')}
{_line('*/bajo*', 'estatura baja')}
{_line('*/tonto*', '% tonto')}
{_line('*/crack*', 'nivel crack')}
{_line('*/virgen*', '% virgen')}
{_line('*/ligon*', 'nivel ligon')}

*Juegos*
{_line('*/8ball* <pregunta>', 'bola 8 magica')}
{_line('*/ship* @u1 @u2', 'compatibilidad')}
{_line('*/dado*', 'tirar dado 1-6')}
{_line('*/moneda*', 'cara o cruz')}
{_line('*/elegir* a | b | c', 'elegir opcion')}
{_line('*/proyectarse*', 'proyectarse')}
{_line('*/insultar*', 'insulto random')}
{_line('*/piropear*', 'piropear')}
{_line('*/coquetear*', 'coquetear')}
{_line('*/verdad*', 'verdad')}
{_line('*/reto*', 'reto')}""",

    "comunidad": f"""{_h('COMUNIDAD')}

{_line('*/grupo*', 'info del grupo')}
{_line('*/link*', 'enlace de invitacion')}
{_line('*/admins*', 'lista de administradores')}
{_line('*/todos* <texto>', 'mencionar a todos')}
{_line('*/abrir* · */cerrar*', 'abrir o cerrar el grupo')}
{_line('*/kick* @user', 'expulsar miembro')}
{_line('*/limpiar* [n]', 'borrar mensajes del bot')}
{_line('*/dameadmin*', 'pedir admin (si el bot es admin)')}
{_line('*/redes* · */social*', 'redes del bot / grupo')}

El bot y tu debeis ser administradores""",

    "seguridad": f"""{_h('SEGURIDAD')}

{_line('*/mod*', 'estado de moderacion')}
{_line('*/filtro* on|off', 'filtro de groserias')}
{_line('*/spam* on|off', 'anti-spam')}
{_line('*/banear* on|off', 'expulsion por spam')}
{_line('*/estado*', 'resumen general del bot')}""",
}


def get_menu(kind, category="", bot_name="TAVIK BOT"):
    name = (bot_name or "TAVIK BOT").strip() or "TAVIK BOT"
    name_b = _bold(name)

    if kind == "main":
        return f"""*{name_b}*
{_bold('MENU PRINCIPAL')}

{_line('*/stickers*', 'stickers y media')}
{_line('*/descargas*', 'descargar videos')}
{_line('*/herramientas*', 'utilidades')}
{_line('*/vinculos*', 'relaciones')}
{_line('*/diversion*', 'juegos y acciones')}
{_line('*/comunidad*', 'grupos')}
{_line('*/seguridad*', 'moderacion')}
{_line('*/siempre*', 'comandos siempre activos')}

──────────────
{_line('*/menu-global* · */menug*', 'lista completa')}
{_line('*/menu-admin*', 'solo dueno')}
{_line('*/estado*', 'estado del bot')}
{_line('*/news*', 'novedades de esta version')}

v3.4.6
Ayuda: */ayuda <comando>*"""

    if kind == "category":
        aliases = {
            "creacion": "stickers",
            "creación": "stickers",
            "downloads": "descargas",
            "download": "descargas",
            "siempreactivos": "siempre",
            "activos": "siempre",
            "always": "siempre",
        }
        cat = aliases.get(category, category)
        return CATEGORIES.get(cat, "Categoria no encontrada. Usa */menu*.")

    if kind == "global":
        return f"""*{name_b}*
{_bold('LISTA GLOBAL')}
(todos los comandos de usuario)

{_h('STICKERS')}
{_line('*/s* · */stk* · */st*', 'imagen/video → sticker')}
{_line('*/s recortar*', 'sticker forzado 1:1')}
{_line('*/s-a* · */sa*', 'sticker animado con audio')}
{_line('*/s-a recortar*', 'sticker con audio 1:1')}
{_line('*/as*', 'combina sticker + audio')}
{_line('*/steal* · */robar*', 'roba sticker (pack del bot)')}
{_line('*/vrit* · */texto* <texto>', 'sticker de texto')}
{_line('*/qr* <texto>', 'codigo QR como sticker')}
{_line('*/cut*', 'recorte cuadrado 1:1')}
{_line('*/stimg* · */toimg*', 'sticker → imagen PNG')}
{_line('*/stmp4* · */st2mp4*', 'sticker → video MP4')}

{_h('SIEMPRE ACTIVOS')}
{_line('Audio ↔ Sticker', 'responde audio con sticker (o al revés) sin /comando')}

{_h('DESCARGAS')}
{_line('*/tk* <link>', 'TikTok')}
{_line('*/ig* <link>', 'Instagram')}
{_line('*/fb* <link>', 'Facebook')}
{_line('*/yt* <link>', 'YouTube')}
{_line('*/x* · */tw* <link>', 'X / Twitter')}
{_line('*/pin* <link>', 'Pinterest')}
{_line('*/dl* · */vd* <link>', 'descarga generica (multi-plataforma)')}
{_line('*/vdmp3* · */mp3*', 'video → MP3')}
{_line('*/tts* <texto>', 'texto a voz')}
{_line('*/revelar* · */ver*', 'revelar una sola vista')}

{_h('HERRAMIENTAS')}
{_line('*/traducir* · */tr* <de> <a> <texto>', 'traducir idiomas')}
{_line('*/clima* · */weather* <ciudad>', 'clima actual')}
{_line('*/cancel* · */cancelar*', 'cancelar operacion')}
{_line('*/ayuda* <comando>', 'guia de un comando')}
{_line('*/creador*', 'info del dueno')}
{_line('*/version* · */ver*', 'version y novedades')}
{_line('*/news*', 'comandos nuevos de esta version')}
{_line('*/menu*', 'menu por categorias')}
{_line('*/menu-global* · */menug*', 'esta lista completa')}
{_line('*/estado* · */status*', 'estado del bot')}

{_h('VINCULOS')}
{_line('*/novios* @user', 'pareja al instante')}
{_line('*/casarse* @user', 'propuesta de matrimonio')}
{_line('*/aceptar*', 'aceptar propuesta')}
{_line('*/rechazar*', 'rechazar propuesta')}
{_line('*/romper* [@user]', 'terminar relacion')}
{_line('*/pareja*', 'ver pareja actual')}

{_h('DIVERSION — ACCIONES')}
{_line('*/suerte*', 'buena suerte')}
{_line('*/beso*', 'dar un beso')}
{_line('*/golpe*', 'golpear')}
{_line('*/abrazo*', 'abrazar')}
{_line('*/matar*', 'matar (broma)')}
{_line('*/bailar*', 'bailar')}
{_line('*/patada*', 'dar patada')}
{_line('*/cachetada*', 'cacheteada')}
{_line('*/nalgada*', 'nalgada')}
{_line('*/acariciar*', 'acariciar')}
{_line('*/mordida*', 'morder')}
{_line('*/mirada*', 'mirada intensa')}
{_line('*/grito*', 'gritar')}
{_line('*/banate*', 'mandar a banarse')}
{_line('*/duerme*', 'mandar a dormir')}
{_line('*/estudia*', 'mandar a estudiar')}
{_line('*/come*', 'mandar a comer')}
{_line('*/corre*', 'hacer correr')}
{_line('*/salta*', 'hacer saltar')}
{_line('*/llora*', 'hacer llorar')}
{_line('*/rie*', 'hacer reir')}
{_line('*/saluda*', 'saludar')}
{_line('*/despide*', 'despedir')}
{_line('*/abofetea*', 'abofetear')}
{_line('*/empuja*', 'empujar')}
{_line('*/apunta*', 'apuntar')}

{_h('DIVERSION — MEDIDORES')}
{_line('*/gay*', '% gay')}
{_line('*/simp*', '% simp')}
{_line('*/amor*', '% de amor')}
{_line('*/inteligencia*', 'nivel de IQ')}
{_line('*/pendejo*', '% pendejo')}
{_line('*/cringe*', 'nivel cringe')}
{_line('*/based*', 'nivel based')}
{_line('*/frio*', 'que tan frio')}
{_line('*/calor*', 'que tan caliente')}
{_line('*/iq*', 'IQ estimado')}
{_line('*/rico*', '% rico')}
{_line('*/pobre*', '% pobre')}
{_line('*/feo*', '% feo')}
{_line('*/bonito*', '% bonito')}
{_line('*/alto*', 'estatura alta')}
{_line('*/bajo*', 'estatura baja')}
{_line('*/tonto*', '% tonto')}
{_line('*/crack*', 'nivel crack')}
{_line('*/virgen*', '% virgen')}
{_line('*/ligon*', 'nivel ligon')}

{_h('DIVERSION — JUEGOS')}
{_line('*/8ball* <pregunta>', 'bola 8 magica')}
{_line('*/ship* @u1 @u2', 'compatibilidad')}
{_line('*/dado*', 'tirar dado 1-6')}
{_line('*/moneda*', 'cara o cruz')}
{_line('*/elegir* a | b | c', 'elegir opcion')}
{_line('*/proyectarse*', 'proyectarse')}
{_line('*/insultar*', 'insulto random')}
{_line('*/piropear*', 'piropear')}
{_line('*/coquetear*', 'coquetear')}
{_line('*/verdad*', 'verdad')}
{_line('*/reto*', 'reto')}

{_h('COMUNIDAD')}
{_line('*/grupo*', 'info del grupo')}
{_line('*/link*', 'enlace de invitacion')}
{_line('*/admins*', 'lista de admins')}
{_line('*/todos* <texto>', 'mencionar a todos')}
{_line('*/abrir* · */cerrar*', 'abrir o cerrar grupo')}
{_line('*/kick* @user', 'expulsar miembro')}
{_line('*/limpiar* [n]', 'borrar mensajes del bot')}
{_line('*/dameadmin*', 'pedir admin (si el bot es admin)')}
{_line('*/redes* · */social*', 'redes del bot / grupo')}

{_h('SEGURIDAD')}
{_line('*/mod*', 'estado de moderacion')}
{_line('*/filtro* on|off', 'filtro de groserias')}
{_line('*/spam* on|off', 'anti-spam')}
{_line('*/banear* on|off', 'expulsion por spam')}
{_line('*/estado*', 'resumen del bot')}

v3.4.4 · */ayuda <comando>*
Admin: */menu-admin* (solo dueño)"""

    return "Usa */menu*."
