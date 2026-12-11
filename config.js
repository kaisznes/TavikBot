'use strict'

const fs = require('fs')
const path = require('path')

const SETTINGS_FILE = path.join(__dirname, 'settings.json')

// Valores por defecto (se sobrescriben con settings.json y/o input de Termux)
let PHONE_NUMBER = ''
let OWNERS = []

let STICKER_DURATION = 8
const STICKER_DURATION_MAX = 30
let LIMIT_ENABLED = true
const MAX_STICKERS = 25
const WINDOW_MS = 2 * 60 * 1000

let packName = 'TavikBot'
let packAuthor = ''
/** Nombre visible en menús y mensajes de WhatsApp (no en terminal interna). */
let botDisplayName = 'TAVIK BOT'

let ANNOUNCE_JID = ''
let ANNOUNCE_OFFLINE = true
let ANNOUNCE_ONLINE = true

let COOLDOWN_MODE = 2
let CD_STICKER_SEC = 25
let CD_MSG_SEC = 7

const disabledGroups = new Set() // legacy
const enabledGroups = new Set() // grupos donde el bot SÍ responde (por defecto vacío = apagado en todos)
let PRIVATE_COMMANDS = false


const customTexts = {
  sticker_ok: '✅ Sticker creado',
  sticker_fail: 'No pude crear el sticker.',
  novios_ok: '💕 ¡Ahora son novios! Que dure mucho.',
  novios_already: 'Ya tienes una relación activa. Usa /romper primero si quieres cambiar.',
  novios_self: 'No puedes ser novio de ti mismo 😅',
  romper_ok: '💔 Relación terminada. A veces es lo mejor.',
  romper_none: 'No tienes ninguna relación con esa persona.',
  casarse_propose: '💍 {from} te ha pedido matrimonio.\nResponde */aceptar* o */rechazar* (tienes 2 minutos).',
  casarse_accepted: '💒 ¡Felicitaciones!\n{a} y {b} ahora están casados. 🥂',
  casarse_rejected: '😢 {b} rechazó la propuesta de {a}.',
  casarse_expired: 'La propuesta de matrimonio expiró.',
  casarse_pending: 'Esa persona ya tiene una propuesta pendiente.',
  vd_ok: '✅ Archivo descargado',
  vd_fail: 'Error al descargar el enlace.',
  limit_reached: '⏳ Límite alcanzado. Espera {left}s o pide a un admin /limite off',
  text_sticker_empty: 'Escribe el texto después del comando.\nEjemplo: /brat hola mundo',
  vip_only: 'Este comando es solo para el dueño del bot (VIP).',
  dev_only: 'Solo el desarrollador puede usar este comando.',
  cooldown_wait: '⏳ Espera *{left}s* antes de usar otro comando ({tipo}).',
  bot_off_group: 'Bot desactivado en este grupo.',
  private_off: 'Los comandos en privado están desactivados.'
}

function t(key, vars = {}) {
  let text = customTexts[key] || key
  for (const [k, v] of Object.entries(vars)) {
    text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v)
  }
  return text
}

function isOwnerNumber(jidOrNumber) {
  if (!jidOrNumber) return false
  const num = String(jidOrNumber).replace(/\D/g, '')
  if (!num) return false
  return OWNERS.some(o => {
    const oo = String(o).replace(/\D/g, '')
    return num.includes(oo) || oo.includes(num)
  })
}

function getCooldownConfig() {
  switch (COOLDOWN_MODE) {
    case 1:
      return { stickerMs: 3000, msgMs: 0, sequential: false, label: '1 · Rápido' }
    case 2:
      return { stickerMs: 8000, msgMs: 0, sequential: false, label: '2 · Normal' }
    case 3: {
      // En modo estricto, mensajes y stickers comparten el mismo ritmo (lo que tarda el bot)
      const ms = Math.max(8000, (STICKER_DURATION || 8) * 1000)
      return { stickerMs: ms, msgMs: ms, sequential: true, label: '3 · Estricto' }
    }
    case 4: {
      // En máximo, ambos usan la duración configurada (cbsticker / cdmsj)
      const stk = Math.max(5000, CD_STICKER_SEC * 1000)
      const msg = Math.max(2000, CD_MSG_SEC * 1000)
      return {
        stickerMs: stk,
        msgMs: msg,
        sequential: true,
        label: `4 · Máximo (${CD_STICKER_SEC}s stk / ${CD_MSG_SEC}s msg)`
      }
    }
    default:
      return { stickerMs: 8000, msgMs: 0, sequential: false, label: '2 · Normal' }
  }
}

function pick(data, ...keys) {
  for (const k of keys) {
    if (data[k] !== undefined && data[k] !== null) return data[k]
  }
  return undefined
}

function loadSettings() {
  try {
    if (!fs.existsSync(SETTINGS_FILE)) return
    const data = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'))

    // Acepta tanto UPPER_SNAKE (formato actual de guardado) como camelCase (ejemplo / migraciones)
    const phone = pick(data, 'PHONE_NUMBER', 'phoneNumber')
    if (phone) PHONE_NUMBER = String(phone).replace(/\D/g, '')

    const owners = pick(data, 'OWNERS', 'owners')
    if (Array.isArray(owners) && owners.length) {
      OWNERS = owners.map(o => String(o).replace(/\D/g, '')).filter(Boolean)
    } else if (PHONE_NUMBER && !OWNERS.length) {
      OWNERS = [PHONE_NUMBER]
    }

    const sd = pick(data, 'STICKER_DURATION', 'stickerDuration')
    if (sd !== undefined && sd !== null && !Number.isNaN(Number(sd))) {
      STICKER_DURATION = Math.max(1, Math.min(STICKER_DURATION_MAX, Number(sd)))
    }

    const lim = pick(data, 'LIMIT_ENABLED', 'limitEnabled')
    if (typeof lim === 'boolean') LIMIT_ENABLED = lim

    const pn = pick(data, 'packName')
    if (typeof pn === 'string') packName = pn
    const pa = pick(data, 'packAuthor')
    if (typeof pa === 'string') packAuthor = pa
    const bdn = pick(data, 'botDisplayName', 'BOT_DISPLAY_NAME')
    if (typeof bdn === 'string' && bdn.trim()) botDisplayName = bdn.trim().slice(0, 48)

    const aj = pick(data, 'ANNOUNCE_JID', 'announceJid')
    if (typeof aj === 'string') ANNOUNCE_JID = aj
    const aoff = pick(data, 'ANNOUNCE_OFFLINE', 'announceOffline')
    if (typeof aoff === 'boolean') ANNOUNCE_OFFLINE = aoff
    const aon = pick(data, 'ANNOUNCE_ONLINE', 'announceOnline')
    if (typeof aon === 'boolean') ANNOUNCE_ONLINE = aon

    const cm = pick(data, 'COOLDOWN_MODE', 'cooldownMode')
    if (cm !== undefined && cm !== null && !Number.isNaN(Number(cm))) COOLDOWN_MODE = Number(cm)
    const cds = pick(data, 'CD_STICKER_SEC', 'cdStickerSec')
    if (cds !== undefined && cds !== null && !Number.isNaN(Number(cds))) CD_STICKER_SEC = Number(cds)
    const cdm = pick(data, 'CD_MSG_SEC', 'cdMsgSec')
    if (cdm !== undefined && cdm !== null && !Number.isNaN(Number(cdm))) CD_MSG_SEC = Number(cdm)

    const priv = pick(data, 'PRIVATE_COMMANDS', 'privateCommands')
    if (typeof priv === 'boolean') PRIVATE_COMMANDS = priv

    const eg = pick(data, 'enabledGroups')
    if (Array.isArray(eg)) {
      enabledGroups.clear()
      for (const g of eg) enabledGroups.add(g)
    }
    const dg = pick(data, 'disabledGroups')
    if (Array.isArray(dg)) {
      disabledGroups.clear()
      for (const g of dg) disabledGroups.add(g)
    }

    // Textos personalizados: se fusionan sobre los defaults (no se pierde clave nueva del código)
    const ct = pick(data, 'customTexts')
    if (ct && typeof ct === 'object' && !Array.isArray(ct)) {
      for (const [k, v] of Object.entries(ct)) {
        if (typeof v === 'string') customTexts[k] = v
      }
    }
    // No se sobrescribe el archivo al cargar: solo se leen valores.
    // Si falta una clave nueva, se usa el default en memoria hasta el próximo saveSettings().
    try {
      console.log('[settings] Cargado settings.json · duración=' + STICKER_DURATION + 's · cooldown=' + COOLDOWN_MODE + ' · pack=' + packName)
    } catch (_) {}
  } catch (e) {
    console.error('No se pudo cargar settings.json:', e.message)
  }
}

function saveSettings() {
  try {
    const data = {
      PHONE_NUMBER,
      OWNERS: [...OWNERS],
      STICKER_DURATION,
      LIMIT_ENABLED,
      packName,
      packAuthor,
      botDisplayName,
      ANNOUNCE_JID,
      ANNOUNCE_OFFLINE,
      ANNOUNCE_ONLINE,
      COOLDOWN_MODE,
      CD_STICKER_SEC,
      CD_MSG_SEC,
      PRIVATE_COMMANDS,
      disabledGroups: [...disabledGroups],
      enabledGroups: [...enabledGroups],
      customTexts: { ...customTexts }
    }
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(data, null, 2), 'utf8')
  } catch (e) {
    console.error('No se pudo guardar settings.json:', e.message)
  }
}

loadSettings()

module.exports = {
  get PHONE_NUMBER() { return PHONE_NUMBER },
  set PHONE_NUMBER(v) { PHONE_NUMBER = String(v || '').replace(/\D/g, '') },
  get OWNERS() { return OWNERS },
  set OWNERS(v) { OWNERS = Array.isArray(v) ? v.map(x => String(x).replace(/\D/g, '')).filter(Boolean) : [] },
  get STICKER_DURATION() { return STICKER_DURATION },
  set STICKER_DURATION(v) { STICKER_DURATION = v },
  STICKER_DURATION_MAX,
  get LIMIT_ENABLED() { return LIMIT_ENABLED },
  set LIMIT_ENABLED(v) { LIMIT_ENABLED = v },
  MAX_STICKERS,
  WINDOW_MS,
  get packName() { return packName },
  set packName(v) { packName = v },
  get packAuthor() { return packAuthor },
  set packAuthor(v) { packAuthor = v },
  get botDisplayName() { return botDisplayName },
  set botDisplayName(v) { botDisplayName = String(v || 'TAVIK BOT').trim().slice(0, 48) || 'TAVIK BOT' },
  get ANNOUNCE_JID() { return ANNOUNCE_JID },
  set ANNOUNCE_JID(v) { ANNOUNCE_JID = v },
  get ANNOUNCE_OFFLINE() { return ANNOUNCE_OFFLINE },
  set ANNOUNCE_OFFLINE(v) { ANNOUNCE_OFFLINE = v },
  get ANNOUNCE_ONLINE() { return ANNOUNCE_ONLINE },
  set ANNOUNCE_ONLINE(v) { ANNOUNCE_ONLINE = v },
  get COOLDOWN_MODE() { return COOLDOWN_MODE },
  set COOLDOWN_MODE(v) { COOLDOWN_MODE = v },
  get CD_STICKER_SEC() { return CD_STICKER_SEC },
  set CD_STICKER_SEC(v) { CD_STICKER_SEC = v },
  get CD_MSG_SEC() { return CD_MSG_SEC },
  set CD_MSG_SEC(v) { CD_MSG_SEC = v },
  disabledGroups,
  enabledGroups,
  get PRIVATE_COMMANDS() { return PRIVATE_COMMANDS },
  set PRIVATE_COMMANDS(v) { PRIVATE_COMMANDS = v },
  customTexts,
  t,
  isOwnerNumber,
  getCooldownConfig,
  loadSettings,
  saveSettings,
  SETTINGS_FILE
}
