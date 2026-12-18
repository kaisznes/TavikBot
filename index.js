'use strict'

/**
 * TAVIK Bot — v3.4.9
 * Modular: stickers, juegos, relaciones, grupos, moderación, cooldown, ayuda, VIP, developer
 * Menú reestructurado: /menu (categorías) + /menu-global · /menuglobal
 * Categorías: /stickers · /descargas · /herramientas · /vinculos · /diversion · /comunidad · /seguridad
 * v3.4.9: stickers más rápidos, audio reproducible, /as arreglado, /s-a recortar
 */

const http = require('http')
const fs = require('fs')
const path = require('path')
const os = require('os')
const crypto = require('crypto')
const { execFile } = require('child_process')
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  downloadMediaMessage,
  downloadContentFromMessage,
  getContentType,
  proto
} = require('@whiskeysockets/baileys')
const pino = require('pino')
const webpmux = require('node-webpmux')

const config = require('./config')
const msgUtils = require('./src/utils/messages')
// El módulo vive en src/utils/soundSticker.js; no duplicar su código aquí.

let installSoundStickerSupport, sendSoundStickerNative, rememberSoundSticker, findSoundStickerAudio
try {
  const ss = require('./src/utils/soundSticker')
  installSoundStickerSupport = ss.installSoundStickerSupport
  sendSoundStickerNative = ss.sendSoundSticker
  rememberSoundSticker = ss.rememberSoundSticker
  findSoundStickerAudio = ss.findSoundStickerAudio
} catch (e) {
  console.warn('[soundSticker] Módulo no disponible:', e.message)
  installSoundStickerSupport = () => {}
  sendSoundStickerNative = async (sock, jid, { sticker }, options) => sock.sendMessage(jid, { sticker }, options)
  rememberSoundSticker = () => {}
  findSoundStickerAudio = () => null
}

// Parche del proto de Baileys para stickers con audio (campo 134 / audioStickerMessage)
try {
  installSoundStickerSupport(proto, console)
} catch (e) {
  console.warn('[soundSticker] No se pudo instalar soporte:', e.message)
}
const {
  extractText, extractMediaTarget, checkLimit, react, isOwner, unwrapMessage
} = msgUtils
const isViewOncePayload = typeof msgUtils.isViewOncePayload === 'function'
  ? msgUtils.isViewOncePayload
  : null

// ========================================
// SISTEMA DE COLORES PARA TERMUX
// ========================================

const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
}

function colorText(text, color) {
  return `${colors[color] || colors.reset}${text}${colors.reset}`
}



/** Imprime QR visual en terminal (no el string crudo de Baileys). */
function printQrTerminal(qrString) {
  try {
    const qrcode = require('qrcode-terminal')
    console.log('')
    console.log(colorText('========================================', 'green'))
    console.log(colorText('  ESCANEA ESTE CODIGO QR', 'green'))
    console.log(colorText('========================================', 'green'))
    console.log('WhatsApp → Dispositivos vinculados → Vincular dispositivo')
    console.log('')
    qrcode.generate(String(qrString), { small: true })
    console.log('')
    return true
  } catch (e) {
    console.log(colorText('Instala el generador de QR: npm install qrcode-terminal', 'yellow'))
    console.log(colorText('Mientras tanto, usa el metodo CODIGO (opcion 1).', 'yellow'))
    return false
  }
}

function printPairingCodeTerminal(code) {
  const pretty = String(code || '').replace(/(.{4})/g, '$1-').replace(/-$/, '')
  console.log('')
  console.log(colorText('========================================', 'green'))
  console.log(colorText('  CODIGO DE VINCULACION', 'green'))
  console.log(colorText('========================================', 'green'))
  console.log(colorText('  ' + (pretty || code), 'green'))
  console.log(colorText('========================================', 'green'))
  console.log('WhatsApp → Dispositivos vinculados')
  console.log('→ Vincular con numero de telefono')
  console.log('Introduce el codigo de arriba.')
  console.log('')
}


function senderJid(msg) {
  if (typeof msgUtils.senderJid === 'function') return msgUtils.senderJid(msg)
  return msg.key.participant || msg.key.remoteJid
}
function checkCooldown(user, type) {
  if (typeof msgUtils.checkCooldown === 'function') return msgUtils.checkCooldown(user, type)
  return { ok: true }
}
function markCooldown(user, type) {
  if (typeof msgUtils.markCooldown === 'function') return msgUtils.markCooldown(user, type)
}
function beginProcess(user) {
  if (typeof msgUtils.beginProcess === 'function') return msgUtils.beginProcess(user)
}
function endProcess(user) {
  if (typeof msgUtils.endProcess === 'function') return msgUtils.endProcess(user)
}

/** Cola por chat (modo 3+): un comando a la vez; el resto ve ⏳ */
const chatBusyMap = new Map() // jid -> user
const chatQueueMap = new Map() // jid -> [{msg,user,cmd,...}]

function isChatBusy(jid) {
  return chatBusyMap.has(jid)
}
function isCurrentJobUser(jid, user) {
  const u = chatBusyMap.get(jid)
  if (!u || !user) return false
  return String(u).split('@')[0] === String(user).split('@')[0]
}
function setChatBusy(jid, user) {
  if (jid) chatBusyMap.set(jid, user || true)
}
function clearChatBusy(jid) {
  chatBusyMap.delete(jid)
}
function enqueueChatJob(jid, job) {
  if (!jid) return
  const q = chatQueueMap.get(jid) || []
  // evitar duplicar el mismo mensaje
  if (job?.msg?.key?.id && q.some(j => j?.msg?.key?.id === job.msg.key.id)) return
  q.push(job)
  chatQueueMap.set(jid, q)
}
function shiftChatJob(jid) {
  const q = chatQueueMap.get(jid) || []
  const next = q.shift()
  if (!q.length) chatQueueMap.delete(jid)
  else chatQueueMap.set(jid, q)
  return next || null
}

const { runFfmpeg, tempPath, safeUnlink } = require('./src/utils/ffmpeg')
const { handleGames } = require('./src/commands/games')
const { handleRelationships } = require('./src/commands/relationships')
const { handleDeveloper } = require('./src/commands/developer')
const { handleVip } = require('./src/commands/vip')
const { handleGroups } = require('./src/commands/groups')
const { handleHelp } = require('./src/commands/help')
const { handleFun } = require('./src/commands/fun')
const { createWhiteTextSticker } = require('./src/commands/stickers-text')
const { processModeration, handleModerationCommands } = require('./src/commands/moderation')
const { normalizeCmd, fuzzyCommands } = msgUtils

const { spawn } = require('child_process')

// Los menús de texto se generan en Python; JS conserva el envío por Baileys.
function runPythonTask(payload) {
  return new Promise((resolve, reject) => {
    const python = process.env.PYTHON || 'python3'
    const script = path.join(__dirname, 'python', 'main.py')
    const child = spawn(python, [script], { stdio: ['pipe', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk })
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk })
    child.on('error', reject)
    child.on('close', code => {
      if (code !== 0) return reject(new Error(stderr.trim() || 'No se pudo ejecutar Python.'))
      try {
        const result = JSON.parse(stdout)
        if (!result.ok) return reject(new Error(result.error || 'Error del módulo Python.'))
        resolve(result.result)
      } catch (_) { reject(new Error('Respuesta inválida del módulo Python.')) }
    })
    child.stdin.end(JSON.stringify(payload))
  })
}

async function pythonMenu(kind, category = '') {
  return runPythonTask({
    command: 'menu',
    kind,
    category,
    bot_name: config.botDisplayName || 'TAVIK BOT'
  })
}

let isStarting = false
let wasConnected = false
let pairingAttempts = 0
/** Acción pendiente de vinculación desde chat: { type, phone, method, owner, expires } */
let pendingPhoneAction = null
let reconnectTimer = null
let reconnectAttempts = 0
const soundStickerAudios = new Map()
/** URLs de /pin y /b-img ya enviadas (evitar repetir en la misma sesión) */
const recentImageUrls = new Map() // url -> timestamp
const RECENT_IMG_TTL_MS = 30 * 60 * 1000

// ---- Trabajos cancelables (/cancel) ----
/** jobId (id del mensaje de progreso o del mensaje original) → job */
const activeJobs = new Map()

class CancelError extends Error {
  constructor(msg = 'Operación cancelada') {
    super(msg)
    this.name = 'CancelError'
    this.cancelled = true
  }
}

function registerJob(ids, meta) {
  const job = {
    user: meta.user,
    jid: meta.jid,
    label: meta.label || 'Operación',
    cancelled: false,
    createdAt: Date.now()
  }
  for (const id of ids) {
    if (id) activeJobs.set(id, job)
  }
  // Limpieza de jobs viejos
  if (activeJobs.size > 80) {
    const now = Date.now()
    for (const [k, j] of activeJobs) {
      if (now - j.createdAt > 10 * 60 * 1000) activeJobs.delete(k)
    }
  }
  return job
}

function unregisterJob(ids) {
  for (const id of ids || []) {
    if (id) activeJobs.delete(id)
  }
}

function cancelJobsForUser(user, jid) {
  let n = 0
  for (const [, job] of activeJobs) {
    if (job.user === user && (!jid || job.jid === jid) && !job.cancelled) {
      job.cancelled = true
      n++
    }
  }
  return n
}

function findJobByMessageId(id) {
  if (!id) return null
  return activeJobs.get(id) || null
}

function markImageUrlSent(u) {
  recentImageUrls.set(u, Date.now())
  if (recentImageUrls.size > 400) {
    const now = Date.now()
    for (const [k, t] of recentImageUrls) {
      if (now - t > RECENT_IMG_TTL_MS) recentImageUrls.delete(k)
    }
    while (recentImageUrls.size > 300) {
      recentImageUrls.delete(recentImageUrls.keys().next().value)
    }
  }
}
function wasImageUrlSent(u) {
  const t = recentImageUrls.get(u)
  if (!t) return false
  if (Date.now() - t > RECENT_IMG_TTL_MS) {
    recentImageUrls.delete(u)
    return false
  }
  return true
}
function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
/** Caché por id + último medio por chat (fallback para /s al responder) */
const mediaMsgCache = new Map()
const lastMediaByChat = new Map()
const lastStickerByChat = new Map()
const lastAudioByChat = new Map()
const MEDIA_CACHE_MAX = 300
const MEDIA_CACHE_TTL_MS = 45 * 60 * 1000

function isAudioInner(inner) {
  if (!inner || typeof inner !== 'object') return false
  if (inner.audioMessage) return true
  const doc = inner.documentMessage
  if (doc) {
    const mt = String(doc.mimetype || doc.mimeType || '')
    if (/audio|ogg|opus|mp3|m4a|mpeg|aac|wav|mp4a/i.test(mt)) return true
    if (/\.(ogg|opus|mp3|m4a|wav|aac)$/i.test(String(doc.fileName || doc.title || ''))) return true
  }
  return false
}

function isStickerInner(inner) {
  return !!(inner && inner.stickerMessage)
}

function getLastOfType(map, jid) {
  const entry = map.get(jid)
  if (!entry) return null
  if (Date.now() - entry.at > MEDIA_CACHE_TTL_MS) {
    map.delete(jid)
    return null
  }
  return entry.msg
}

/** Límites de /pin y /b-img */
const IMG_DAILY_USER = 30
const IMG_DAILY_OWNER = 50
const IMG_PER_MSG_USER = 3
const IMG_PER_MSG_OWNER = 5
const imgDailyUsage = new Map() 

function todayKey() {
  const d = new Date()
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0')
}

function nextUtcMidnightMs() {
  const d = new Date()
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0, 0)
}

function hoursUntilReset() {
  const ms = Math.max(0, nextUtcMidnightMs() - Date.now())
  const h = Math.ceil(ms / (60 * 60 * 1000))
  return Math.max(1, h)
}

function imgUsageKey(msg, jid) {
  try {
    const s = (msg.key?.participant || msg.key?.remoteJid || jid || '').split('@')[0]
    return s || jid || 'unknown'
  } catch (_) {
    return jid || 'unknown'
  }
}

function getImgDaily(userKey) {
  const day = todayKey()
  let data = imgDailyUsage.get(userKey)
  if (!data || data.day !== day) {
    data = { day, count: 0, resetAt: nextUtcMidnightMs() }
    imgDailyUsage.set(userKey, data)
  }
  return data
}

function imgLimitsFor(isOwnerUser) {
  return {
    daily: isOwnerUser ? IMG_DAILY_OWNER : IMG_DAILY_USER,
    perMsg: isOwnerUser ? IMG_PER_MSG_OWNER : IMG_PER_MSG_USER
  }
}

function reserveImgQuota(userKey, want, isOwnerUser) {
  const lim = imgLimitsFor(isOwnerUser)
  const data = getImgDaily(userKey)
  const left = Math.max(0, lim.daily - data.count)
  if (left <= 0) {
    return { ok: false, allowed: 0, left: 0, used: data.count, daily: lim.daily, hours: hoursUntilReset() }
  }
  const allowed = Math.min(want, left, lim.perMsg)
  return { ok: true, allowed, left, used: data.count, daily: lim.daily, hours: hoursUntilReset() }
}

function commitImgQuota(userKey, n) {
  if (!n) return
  const data = getImgDaily(userKey)
  data.count += n
}

function cacheMediaMessage(msg) {
  try {
    if (!msg?.key?.id || !msg?.message) return
    const jid = msg.key.remoteJid
    const inner = unwrapMessage(msg.message) || msg.message
    const has =
      inner?.imageMessage || inner?.videoMessage || inner?.stickerMessage ||
      inner?.audioMessage || inner?.documentMessage ||
      inner?.documentWithCaptionMessage ||
      msg.message?.viewOnceMessage ||
      msg.message?.viewOnceMessageV2 ||
      msg.message?.viewOnceMessageV2Extension ||
      msg.message?.documentMessage ||
      msg.message?.documentWithCaptionMessage
    if (!has) return

    // Guardar el mensaje COMPLETO (necesario para re-descargar al responder)
    mediaMsgCache.set(`${jid}|${msg.key.id}`, { msg, at: Date.now() })
    mediaMsgCache.set(`id|${msg.key.id}`, { msg, at: Date.now() })

    // Último medio del chat: imprescindible para responder en chat "Tú"
    // donde contextInfo.quotedMessage a menudo llega vacío.
    lastMediaByChat.set(jid, { msg, at: Date.now() })
    if (isStickerInner(inner)) lastStickerByChat.set(jid, { msg, at: Date.now() })
    if (isAudioInner(inner)) lastAudioByChat.set(jid, { msg, at: Date.now() })

    while (mediaMsgCache.size > MEDIA_CACHE_MAX) {
      mediaMsgCache.delete(mediaMsgCache.keys().next().value)
    }
  } catch (_) {}
}

function getCachedMedia(jid, id) {
  if (!id) return null
  for (const key of [`${jid}|${id}`, `id|${id}`]) {
    const entry = mediaMsgCache.get(key)
    if (!entry) continue
    if (Date.now() - entry.at > MEDIA_CACHE_TTL_MS) {
      mediaMsgCache.delete(key)
      continue
    }
    return entry.msg
  }
  return null
}

function getLastMedia(jid) {
  const entry = lastMediaByChat.get(jid)
  if (!entry) return null
  if (Date.now() - entry.at > MEDIA_CACHE_TTL_MS) {
    lastMediaByChat.delete(jid)
    return null
  }
  return entry.msg
}

function getReplyContext(msg) {
  if (!msg?.message) return null

  const roots = [msg.message]
  try {
    const unwrapped = unwrapMessage(msg.message)
    if (unwrapped && unwrapped !== msg.message) roots.push(unwrapped)
  } catch (_) {}

  for (const m of roots) {
    const direct =
      m.extendedTextMessage?.contextInfo ||
      m.imageMessage?.contextInfo ||
      m.videoMessage?.contextInfo ||
      m.documentMessage?.contextInfo ||
      m.stickerMessage?.contextInfo ||
      m.audioMessage?.contextInfo ||
      m.buttonsResponseMessage?.contextInfo ||
      m.templateButtonReplyMessage?.contextInfo ||
      m.listResponseMessage?.contextInfo ||
      null
    // Cualquier contextInfo no vacío = gesto Responder
    if (direct && typeof direct === 'object' && Object.keys(direct).length > 0) return direct
  }

  const queue = [...roots]
  const seen = new Set()
  while (queue.length) {
    const cur = queue.shift()
    if (!cur || typeof cur !== 'object' || seen.has(cur)) continue
    seen.add(cur)
    if (cur.contextInfo && typeof cur.contextInfo === 'object' && Object.keys(cur.contextInfo).length > 0) {
      return cur.contextInfo
    }
    for (const k of Object.keys(cur)) {
      const v = cur[k]
      if (v && typeof v === 'object') queue.push(v)
    }
  }
  return null
}

function findStanzaIdDeep(msg) {
  try {
    const s = JSON.stringify(msg?.message || {})
    const m = s.match(/"stanzaId"\s*:\s*"([^"]+)"/)
    if (m) return m[1]
  } catch (_) {}
  return null
}

/**
 * /s suelto  → false (no contextInfo en el JSON del mensaje)
 * Responder → true  (WhatsApp siempre incluye "contextInfo" al responder)
 */
function isReplyMessage(msg) {
  try {
    const s = JSON.stringify(msg?.message || {})
    // Discriminador principal: el gesto "Responder" de WhatsApp
    // siempre adjunta contextInfo; escribir /s solo, no.
    if (s.includes('"contextInfo"')) return true
    if (s.includes('"stanzaId"')) return true
  } catch (_) {}

  const ctx = getReplyContext(msg)
  if (ctx && (ctx.stanzaId || ctx.quotedMessage)) return true

  const m = unwrapMessage(msg?.message) || msg?.message
  const candidates = [
    m?.extendedTextMessage?.contextInfo,
    msg?.message?.extendedTextMessage?.contextInfo,
    m?.imageMessage?.contextInfo,
    m?.videoMessage?.contextInfo,
    m?.documentMessage?.contextInfo,
    m?.stickerMessage?.contextInfo,
    m?.audioMessage?.contextInfo,
    msg?.message?.stickerMessage?.contextInfo,
    msg?.message?.audioMessage?.contextInfo
  ]
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'object') continue
    if (Object.keys(raw).length > 0) return true
  }
  return false
}

/** Resuelve media citado: contextInfo + caché por stanzaId + último medio SOLO si hay respuesta */
function resolveQuotedMedia(msg, jid) {
  let extracted = extractMediaTarget(msg)
  let target = extracted.target
  let quotedInner = extracted.quotedInner
  const ctx = getReplyContext(msg) || extracted.ctx || null
  const sid = ctx?.stanzaId || extracted.stanzaId || findStanzaIdDeep(msg) || null
  const replied = isReplyMessage(msg) || Boolean(sid) || Boolean(ctx?.quotedMessage)

  // 1) Caché por stanzaId
  if ((!target || !quotedInner) && sid) {
    const cached = getCachedMedia(jid, sid)
    if (cached) {
      quotedInner = unwrapMessage(cached.message) || cached.message
      target = cached
    }
  }

  // 2) quotedMessage crudo
  if ((!target || !quotedInner) && ctx?.quotedMessage) {
    let qi = unwrapMessage(ctx.quotedMessage) || ctx.quotedMessage
    for (let i = 0; i < 6; i++) {
      if (qi?.viewOnceMessage?.message) qi = qi.viewOnceMessage.message
      else if (qi?.viewOnceMessageV2?.message) qi = qi.viewOnceMessageV2.message
      else if (qi?.viewOnceMessageV2Extension?.message) qi = qi.viewOnceMessageV2Extension.message
      else if (qi?.ephemeralMessage?.message) qi = qi.ephemeralMessage.message
      else if (qi?.documentWithCaptionMessage?.message) qi = qi.documentWithCaptionMessage.message
      else break
    }
    if (qi && (qi.imageMessage || qi.videoMessage || qi.stickerMessage ||
               qi.audioMessage || qi.documentMessage)) {
      quotedInner = qi
      target = {
        key: {
          remoteJid: jid,
          id: sid || msg.key.id,
          fromMe: msg.key.fromMe,
          participant: ctx.participant
        },
        message: qi
      }
      if (sid) {
        const cached = getCachedMedia(jid, sid)
        if (cached) {
          target = cached
          quotedInner = unwrapMessage(cached.message) || cached.message || qi
        }
      }
    }
  }

  // 3) Fallback último medio del chat (reply o comando suelto)
  if ((!target || !quotedInner)) {
    if (sid) {
      const cached = getCachedMedia(jid, sid)
      if (cached) {
        target = cached
        quotedInner = unwrapMessage(cached.message) || cached.message
      }
    }
    if ((!target || !quotedInner)) {
      const last = getLastMedia(jid)
      if (last) {
        const li = unwrapMessage(last.message) || last.message
        if (li && (li.imageMessage || li.videoMessage || li.stickerMessage ||
                   li.audioMessage || li.documentMessage || li.documentWithCaptionMessage)) {
          target = last
          quotedInner = li
        }
      }
    }
  }

  return { target, quotedInner, ctx, sid, replied }
}

/**
 * Igual que resolveQuotedMedia pero SIN fallback al último medio del chat.
 * Para siempre-activos (audio↔sticker): solo el mensaje al que se respondió de verdad.
 * Los comandos (/s, /as…) siguen usando resolveQuotedMedia con último medio.
 */
function resolveQuotedMediaStrict(msg, jid) {
  const ctx = getReplyContext(msg)
  const sid = ctx?.stanzaId || findStanzaIdDeep(msg) || null
  let target = null
  let quotedInner = null

  // 1) Caché por stanzaId (lo más fiable en chat "Tú")
  if (sid) {
    const cached = getCachedMedia(jid, sid)
    if (cached) {
      target = cached
      quotedInner = unwrapMessage(cached.message) || cached.message
    }
  }

  // 2) quotedMessage embebido
  if ((!target || !quotedInner) && ctx?.quotedMessage) {
    let qi = unwrapMessage(ctx.quotedMessage) || ctx.quotedMessage
    for (let i = 0; i < 6; i++) {
      if (qi?.viewOnceMessage?.message) qi = qi.viewOnceMessage.message
      else if (qi?.viewOnceMessageV2?.message) qi = qi.viewOnceMessageV2.message
      else if (qi?.viewOnceMessageV2Extension?.message) qi = qi.viewOnceMessageV2Extension.message
      else if (qi?.ephemeralMessage?.message) qi = qi.ephemeralMessage.message
      else if (qi?.documentWithCaptionMessage?.message) qi = qi.documentWithCaptionMessage.message
      else break
    }
    if (qi && (qi.imageMessage || qi.videoMessage || qi.stickerMessage ||
               qi.audioMessage || qi.documentMessage)) {
      quotedInner = qi
      target = {
        key: {
          remoteJid: jid,
          id: sid || msg.key?.id,
          fromMe: false,
          participant: ctx.participant
        },
        message: qi
      }
      if (sid) {
        const cached = getCachedMedia(jid, sid)
        if (cached) {
          target = cached
          quotedInner = unwrapMessage(cached.message) || cached.message || qi
        }
      }
    }
  }

  return { target, quotedInner, ctx, sid, replied: Boolean(sid || ctx?.quotedMessage) }
}

function isDocVideo(doc) {
  if (!doc) return false
  const blob = `${doc.mimetype || ''} ${doc.fileName || ''} ${doc.title || ''}`
  return /video|mp4|webm|mkv|mov|3gp|m4v|gif/i.test(blob)
}
function isDocImage(doc) {
  if (!doc) return false
  const blob = `${doc.mimetype || ''} ${doc.fileName || ''} ${doc.title || ''}`
  return /image|jpg|jpeg|png|webp|bmp|heic/i.test(blob)
}


const port = process.env.PORT || 10000
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('Bot activo')
}).listen(port, '0.0.0.0', () => console.log(`==> Servidor en puerto ${port}`))

// ================== STICKER / MEDIA HELPERS ==================

/**
 * Descarga robusta de medio (mensaje propio, citado o desde caché).
 */
async function downloadMediaSafe(sock, target, quotedInner) {
  const opts = {
    logger: pino({ level: 'silent' }),
    reuploadRequest: sock.updateMediaMessage
  }

  // 0) Si hay id, intentar el mensaje completo de la caché (mejor para view-once)
  const cacheId = target?.key?.id
  const cacheJid = target?.key?.remoteJid
  if (cacheId && cacheJid) {
    const cached = getCachedMedia(cacheJid, cacheId)
    if (cached) {
      try {
        const buf = await downloadMediaMessage(cached, 'buffer', {}, opts)
        if (buf && buf.length > 50) return buf
      } catch (_) {}
      try {
        const cInner = unwrapMessage(cached.message) || cached.message
        const node =
          cInner?.imageMessage || cInner?.videoMessage ||
          cInner?.stickerMessage || cInner?.audioMessage
        if (node) {
          let type = 'image'
          if (cInner.videoMessage) type = 'video'
          else if (cInner.stickerMessage) type = 'sticker'
          else if (cInner.audioMessage) type = 'audio'
          const stream = await downloadContentFromMessage(node, type)
          const chunks = []
          for await (const chunk of stream) chunks.push(chunk)
          const buf = Buffer.concat(chunks)
          if (buf && buf.length > 50) return buf
        }
      } catch (_) {}
    }
  }

  // 1) downloadMediaMessage con el target reconstruido
  try {
    const buf = await downloadMediaMessage(target, 'buffer', {}, opts)
    if (buf && buf.length > 50) return buf
  } catch (_) {}

  // 2) downloadContentFromMessage sobre el nodo
  const mediaNode =
    quotedInner?.imageMessage ||
    quotedInner?.videoMessage ||
    quotedInner?.stickerMessage ||
    quotedInner?.audioMessage ||
    quotedInner?.documentMessage ||
    null

  if (mediaNode) {
    try {
      let type = 'image'
      if (quotedInner.videoMessage) type = 'video'
      else if (quotedInner.stickerMessage) type = 'sticker'
      else if (quotedInner.audioMessage) type = 'audio'
      else if (quotedInner.documentMessage) type = 'document'

      const stream = await downloadContentFromMessage(mediaNode, type)
      const chunks = []
      for await (const chunk of stream) chunks.push(chunk)
      const buf = Buffer.concat(chunks)
      if (buf && buf.length > 50) return buf
    } catch (_) {}
  }

  throw new Error(
    'No se pudo descargar el medio.\n' +
    '• Para stickers: envía la imagen con /s en el *caption*, o responde a una imagen *recién enviada*.\n' +
    '• Para una sola vista: responde con /revelar *sin abrir* la foto antes (el bot debe haberla recibido).'
  )
}

function limpiarEncabezadoWebp(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return buffer
  const idx = buffer.indexOf('RIFF')
  if (idx > 0 && buffer.slice(idx + 8, idx + 12).toString() === 'WEBP') return buffer.slice(idx)
  return buffer
}

const EXIF_HEADER = Buffer.from([
  0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
  0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00
])

let _webpmuxReady = null
async function getWebpmuxImage(buffer) {
  if (!_webpmuxReady) _webpmuxReady = webpmux.Image.initLib()
  await _webpmuxReady
  const img = new webpmux.Image()
  await img.load(buffer)
  return img
}

async function agregarExif(webpBuffer, isSound = false) {
  try {
    const img = await getWebpmuxImage(limpiarEncabezadoWebp(webpBuffer))
    const json = Buffer.from(JSON.stringify({
      'sticker-pack-id': isSound ? 'Tavik-sound' : 'Tavik-sticker',
      'sticker-pack-name': config.packName,
      'sticker-pack-publisher': config.packAuthor,
      emojis: isSound ? ['🔊'] : ['🎭']
    }), 'utf8')
    const exif = Buffer.concat([EXIF_HEADER, json])
    exif.writeUInt32LE(json.length, 14)
    img.exif = exif
    return await img.save(null)
  } catch (_) {
    return webpBuffer
  }
}

/** EXIF para /wy-st: pack-id único (evita auto-guardar) + marca Tavik */
async function agregarExifText(webpBuffer) {
  try {
    const img = await getWebpmuxImage(limpiarEncabezadoWebp(webpBuffer))
    const uid = Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
    const json = Buffer.from(JSON.stringify({
      'sticker-pack-id': 'Tavik-text-' + uid,
      'sticker-pack-name': config.packName || 'Tavik',
      'sticker-pack-publisher': config.packAuthor || 'Tavik Bot',
      emojis: ['✏️']
    }), 'utf8')
    const exif = Buffer.concat([EXIF_HEADER, json])
    exif.writeUInt32LE(json.length, 14)
    img.exif = exif
    return await img.save(null)
  } catch (_) {
    return webpBuffer
  }
}

/**
 * Crea un sticker WebP respetando el límite de ~1 MB de WhatsApp.
 * Si el archivo supera MAX_STICKER_BYTES, reduce calidad y/o resolución
 * de forma automática (varias pasadas) hasta quedar por debajo del límite.
 */
const MAX_STICKER_BYTES = 950 * 1024 // ~950 KB para dejar margen bajo 1 MB

/**
 * Pre-recorta y escala el video a un MP4 pequeño (ultrafast).
 * Así el paso a WebP tarda ~igual con o sin /recortar y con duración alta.
 */
async function prepareVideoForSticker(buffer, maxDur) {
  const entrada = tempPath('prep_in', '.mp4')
  const salida = tempPath('prep_out', '.mp4')
  fs.writeFileSync(entrada, buffer)
  const t = Math.max(1, Math.min(Number(maxDur) || 8, 30))
  try {
    await runFfmpeg([
      '-y', '-hide_banner', '-loglevel', 'error',
      '-ss', '0', '-t', String(t),
      '-i', entrada,
      // Sin pad negro: solo escala. El WebP final hace pad transparente.
      '-vf', 'fps=15,scale=360:360:force_original_aspect_ratio=decrease',
      '-an',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      salida
    ], 20000)
    if (fs.existsSync(salida) && fs.statSync(salida).size > 500) {
      const out = fs.readFileSync(salida)
      safeUnlink(entrada, salida)
      return out
    }
  } catch (_) {}
  safeUnlink(entrada, salida)
  return buffer
}

function crearSticker(buffer, isAnimated = false, onProgress) {
  return new Promise(async (resolve, reject) => {
    const entrada = tempPath('in', isAnimated ? '.mp4' : '.img')
    const salida = tempPath('out', '.webp')
    try {
      let work = buffer
      const maxDur = Math.max(1, Math.min(Number(config.STICKER_DURATION) || 8, 30))

      // v3.4.9: pre-procesar video → clip corto 360p (como hace /recortar, pero siempre).
      // Esto iguala la velocidad de /s-a y /s-a recortar y evita los ~15s de espera.
      if (isAnimated && buffer && buffer.length > 80 * 1024) {
        if (typeof onProgress === 'function') {
          try { onProgress(40) } catch (_) {}
        }
        try {
          work = await prepareVideoForSticker(buffer, maxDur)
        } catch (_) {
          work = buffer
        }
      }

      fs.writeFileSync(entrada, work)

      // Una pasada rápida primero; solo si no cabe en 1MB baja calidad.
      const passes = isAnimated
        ? [
            { size: 360, q: 42, fps: 15 },
            { size: 320, q: 30, fps: 12 },
            { size: 280, q: 22, fps: 10 }
          ]
        : [
            { size: 512, q: 50 },
            { size: 360, q: 30 }
          ]

      let lastBuffer = null
      let lastError = null
      const total = passes.length

      for (let i = 0; i < passes.length; i++) {
        const pass = passes[i]
        if (typeof onProgress === 'function') {
          try { onProgress(55 + Math.round((i / total) * 25)) } catch (_) {}
        }
        const filtro =
          `scale=${pass.size}:${pass.size}:force_original_aspect_ratio=decrease,` +
          `pad=${pass.size}:${pass.size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000,format=rgba`

        const args = isAnimated
          ? [
              '-y', '-hide_banner', '-loglevel', 'error',
              '-ss', '0',
              '-t', String(maxDur),
              '-i', entrada,
              '-vf', `fps=${pass.fps},${filtro}`,
              '-vcodec', 'libwebp',
              '-lossless', '0',
              '-compression_level', '0',
              '-q:v', String(pass.q),
              '-loop', '0',
              '-an',
              '-vsync', '0',
              '-threads', '2',
              salida
            ]
          : [
              '-y', '-hide_banner', '-loglevel', 'error',
              '-i', entrada,
              '-vf', filtro,
              '-vcodec', 'libwebp',
              '-lossless', '0',
              '-compression_level', '2',
              '-q:v', String(pass.q),
              '-an',
              '-frames:v', '1',
              salida
            ]

        try {
          await runFfmpeg(args, isAnimated ? 12000 : 10000)
          if (!fs.existsSync(salida) || fs.statSync(salida).size < 80) {
            lastError = new Error('WebP vacío')
            continue
          }
          lastBuffer = fs.readFileSync(salida)
          if (lastBuffer.length <= MAX_STICKER_BYTES) {
            safeUnlink(entrada, salida)
            return resolve(lastBuffer)
          }
        } catch (e) {
          lastError = e
        }
      }

      safeUnlink(entrada, salida)

      if (lastBuffer && lastBuffer.length >= 80) {
        console.warn(
          `[sticker] No se pudo bajar de ${MAX_STICKER_BYTES} bytes ` +
          `(quedó en ${(lastBuffer.length / 1024).toFixed(1)} KB). Se envía de todos modos.`
        )
        return resolve(lastBuffer)
      }

      reject(lastError || new Error('WebP vacío o no se pudo comprimir el sticker'))
    } catch (e) {
      safeUnlink(entrada, salida)
      reject(e)
    }
  })
}

async function recortarCuadrado(buffer, isVideo) {
  const entrada = tempPath('cut', isVideo ? '.mp4' : '.img')
  const salida = tempPath('cutout', isVideo ? '.mp4' : '.jpg')
  fs.writeFileSync(entrada, buffer)
  const vf = 'crop=min(iw\\,ih):min(iw\\,ih)'
  try {
    if (isVideo) {
      // Conservar audio al recortar
      try {
        await runFfmpeg([
          '-y', '-i', entrada,
          '-t', String(config.STICKER_DURATION),
          '-vf', vf,
          '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
          '-c:a', 'aac', '-b:a', '128k',
          '-movflags', '+faststart',
          salida
        ], 90000)
      } catch (_) {
        // Sin pista de audio: solo video
        await runFfmpeg([
          '-y', '-i', entrada,
          '-t', String(config.STICKER_DURATION),
          '-vf', vf,
          '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
          '-an',
          '-movflags', '+faststart',
          salida
        ], 90000)
      }
    } else {
      await runFfmpeg(['-y', '-i', entrada, '-vf', vf, '-frames:v', '1', salida])
    }
    const out = fs.readFileSync(salida)
    safeUnlink(entrada, salida)
    return out
  } catch (e) {
    safeUnlink(entrada, salida)
    throw e
  }
}

async function stickerToImage(webpBuffer) {
  const { execFile } = require('child_process')
  const entrada = tempPath('sti', '.webp')
  const salida = tempPath('sto', '.png')
  const clean = limpiarEncabezadoWebp(webpBuffer)
  if (!clean || clean.length < 20) {
    throw new Error('Sticker vacío o inválido. Responde al sticker original.')
  }
  fs.writeFileSync(entrada, clean)
  const tryRead = () => {
    if (fs.existsSync(salida) && fs.statSync(salida).size > 40) {
      const out = fs.readFileSync(salida)
      safeUnlink(entrada, salida)
      return out
    }
    return null
  }
  // 1) dwebp (mejor para stickers WA estáticos)
  try {
    await new Promise((resolve, reject) => {
      execFile('dwebp', [entrada, '-o', salida], { timeout: 20000 }, (err) => err ? reject(err) : resolve())
    })
    const o = tryRead()
    if (o) return o
  } catch (_) {}
  // 2) ffmpeg — primer frame (funciona en animados y estáticos)
  try {
    await runFfmpeg([
      '-y', '-i', entrada,
      '-vf', 'scale=iw:ih',
      '-frames:v', '1',
      '-update', '1',
      '-f', 'image2',
      salida
    ], 30000)
    const o = tryRead()
    if (o) return o
  } catch (_) {}
  // 3) ffmpeg con demuxer explícito
  try {
    await runFfmpeg([
      '-y', '-c:v', 'libwebp', '-i', entrada,
      '-frames:v', '1', '-f', 'image2', salida
    ], 30000)
    const o = tryRead()
    if (o) return o
  } catch (_) {}
  // 4) Extraer primer frame de WebP animado a mano → dwebp / ffmpeg
  try {
    const anim = extractAnimatedWebpFrames(clean)
    if (anim && anim.frames && anim.frames.length > 0) {
      const frameWebp = anim.frames[0].webp
      const framePath = tempPath('stiframe', '.webp')
      fs.writeFileSync(framePath, frameWebp)
      try {
        await new Promise((resolve, reject) => {
          execFile('dwebp', [framePath, '-o', salida], { timeout: 15000 }, (err) => err ? reject(err) : resolve())
        })
        const o = tryRead()
        if (o) {
          safeUnlink(framePath)
          return o
        }
      } catch (_) {}
      try {
        await runFfmpeg(['-y', '-i', framePath, '-frames:v', '1', '-f', 'image2', salida], 15000)
        const o = tryRead()
        if (o) {
          safeUnlink(framePath)
          return o
        }
      } catch (_) {}
      safeUnlink(framePath)
    }
  } catch (_) {}
  safeUnlink(entrada, salida)
  throw new Error(
    'No se pudo convertir el sticker a imagen.\n' +
    '• Responde al *sticker original* (no a un reenvío viejo).\n' +
    '• Comprueba en Termux: `dwebp -version` y `ffmpeg -version`.'
  )
}

/**
 * Separa un WebP animado en frames individuales (ANMF → WebP estáticos).
 * FFmpeg en muchas builds NO decodifica ANIM/ANMF; extraemos a mano.
 */
function extractAnimatedWebpFrames(webpBuffer) {
  const buf = limpiarEncabezadoWebp(webpBuffer)
  if (!buf || buf.length < 20) return null
  if (buf.subarray(0, 4).toString() !== 'RIFF' || buf.subarray(8, 12).toString() !== 'WEBP') return null

  const frames = []
  let offset = 12
  let canvasW = 0
  let canvasH = 0
  let loopCount = 0

  while (offset + 8 <= buf.length) {
    const fourcc = buf.subarray(offset, offset + 4).toString('ascii')
    const size = buf.readUInt32LE(offset + 4)
    const dataStart = offset + 8
    const dataEnd = dataStart + size
    if (dataEnd > buf.length) break

    if (fourcc === 'VP8X' && size >= 10) {
      canvasW = 1 + (buf[dataStart + 4] | (buf[dataStart + 5] << 8) | (buf[dataStart + 6] << 16))
      canvasH = 1 + (buf[dataStart + 7] | (buf[dataStart + 8] << 8) | (buf[dataStart + 9] << 16))
    } else if (fourcc === 'ANIM' && size >= 6) {
      loopCount = buf.readUInt16LE(dataStart + 4)
    } else if (fourcc === 'ANMF' && size >= 16) {
      const frameX = 2 * (buf[dataStart] | (buf[dataStart + 1] << 8) | (buf[dataStart + 2] << 16))
      const frameY = 2 * (buf[dataStart + 3] | (buf[dataStart + 4] << 8) | (buf[dataStart + 5] << 16))
      const frameW = 1 + (buf[dataStart + 6] | (buf[dataStart + 7] << 8) | (buf[dataStart + 8] << 16))
      const frameH = 1 + (buf[dataStart + 9] | (buf[dataStart + 10] << 8) | (buf[dataStart + 11] << 16))
      const duration = buf[dataStart + 12] | (buf[dataStart + 13] << 8) | (buf[dataStart + 14] << 16)
      const frameFlags = buf[dataStart + 15]
      // Tamaño real del payload sin el padding del chunk RIFF
      const payloadSize = size - 16
      let payload = buf.subarray(dataStart + 16, dataStart + 16 + payloadSize)

      // Detectar alpha en los sub-chunks del frame
      let hasAlpha = false
      let po = 0
      while (po + 8 <= payload.length) {
        const fcc = payload.subarray(po, po + 4).toString('ascii')
        const psz = payload.readUInt32LE(po + 4)
        if (fcc === 'ALPH') hasAlpha = true
        po += 8 + psz + (psz % 2)
      }

      const vp8x = Buffer.alloc(10)
      vp8x[0] = hasAlpha ? 0x10 : 0x00
      const w1 = frameW - 1
      const h1 = frameH - 1
      vp8x[4] = w1 & 0xff; vp8x[5] = (w1 >> 8) & 0xff; vp8x[6] = (w1 >> 16) & 0xff
      vp8x[7] = h1 & 0xff; vp8x[8] = (h1 >> 8) & 0xff; vp8x[9] = (h1 >> 16) & 0xff

      const vp8xSize = Buffer.alloc(4)
      vp8xSize.writeUInt32LE(10, 0)
      // payload ya viene con padding interno de sub-chunks; alinear a par
      let pay = Buffer.from(payload)
      if (pay.length % 2 === 1) pay = Buffer.concat([pay, Buffer.alloc(1)])

      const body = Buffer.concat([
        Buffer.from('VP8X'), vp8xSize, vp8x,
        pay
      ])
      const header = Buffer.alloc(12)
      header.write('RIFF', 0)
      header.writeUInt32LE(4 + body.length, 4)
      header.write('WEBP', 8)
      frames.push({
        webp: Buffer.concat([header, body]),
        durationMs: Math.max(20, duration || 100),
        x: frameX,
        y: frameY,
        w: frameW,
        h: frameH,
        dispose: !!(frameFlags & 1), // 1 = dispose to background after draw
        blend: !(frameFlags & 2)     // 0 = alpha-blend, 1 = replace
      })
    }

    offset = dataEnd + (size % 2)
  }

  if (!frames.length) return null
  return {
    frames,
    canvasW: canvasW || frames[0].w,
    canvasH: canvasH || frames[0].h,
    loopCount,
    isAnim: true
  }
}

async function stickerToMp4(webpBuffer, audioBuffer) {
  const { execFile } = require('child_process')
  const runBin = (bin, args, timeout = 60000) => new Promise((resolve, reject) => {
    execFile(bin, args, { timeout, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(String(stderr || err.message || 'Error ejecutando ' + bin).slice(0, 280)))
      resolve(stdout)
    })
  })

  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const entrada = tempPath(`stmp4_${id}`, '.webp')
  const entradaClean = tempPath(`stmp4c_${id}`, '.webp')
  const salida = tempPath(`stmp4_${id}`, '.mp4')
  const audioPath = audioBuffer && audioBuffer.length > 50 ? tempPath(`stmp4_audio_${id}`, '.ogg') : null
  const pngPath = tempPath(`stmp4_frame_${id}`, '.png')
  const framesDir = path.join(require('os').tmpdir(), `stmp4_frames_${id}`)
  const clean = limpiarEncabezadoWebp(webpBuffer)
  if (!clean || clean.length < 20 || clean.subarray(0, 4).toString() !== 'RIFF') {
    throw new Error('El sticker descargado no es un WebP válido. Prueba responder directamente al sticker original.')
  }
  fs.writeFileSync(entrada, clean)
  if (audioPath) fs.writeFileSync(audioPath, audioBuffer)

  // Quitar EXIF de WhatsApp
  let inputWebp = entrada
  try {
    const img = await getWebpmuxImage(clean)
    img.exif = undefined
    const stripped = await img.save(null)
    if (stripped && stripped.length > 20) {
      fs.writeFileSync(entradaClean, stripped)
      inputWebp = entradaClean
    }
  } catch (_) {}

  const cleanup = () => {
    safeUnlink(entrada, entradaClean, salida, audioPath, pngPath)
    try {
      if (fs.existsSync(framesDir)) {
        for (const f of fs.readdirSync(framesDir)) {
          try { fs.unlinkSync(path.join(framesDir, f)) } catch (_) {}
        }
        fs.rmdirSync(framesDir)
      }
    } catch (_) {}
  }
  const validOutput = () => fs.existsSync(salida) && fs.statSync(salida).size > 500
  const readOutput = () => {
    if (!validOutput()) throw new Error('FFmpeg no generó un MP4 válido.')
    const result = fs.readFileSync(salida)
    cleanup()
    return result
  }
  let lastError = ''
  // /stmp4 conserva la duración original del WebP; STICKER_DURATION solo
  // controla la creación de stickers animados (/s), no la conversión a MP4.
  // Límite defensivo independiente para metadatos dañados o archivos anómalos.
  const maxDur = 120

  // Duración real = suma de todos los frames ANMF (del buffer limpio, no recortado a 24)
  let naturalDur = 0
  let parsedAnim = null
  try {
    parsedAnim = extractAnimatedWebpFrames(clean)
    if ((!parsedAnim || !parsedAnim.frames.length) && inputWebp !== entrada) {
      parsedAnim = extractAnimatedWebpFrames(fs.readFileSync(inputWebp))
    }
    if (parsedAnim && parsedAnim.frames && parsedAnim.frames.length) {
      naturalDur = parsedAnim.frames.reduce((acc, fr) => acc + Math.max(20, Number(fr.durationMs) || 100), 0) / 1000
    }
  } catch (_) {}

  // Intentar ffprobe si no se pudo leer ANMF
  if (naturalDur < 0.2) {
    try {
      const probe = await runBin('ffprobe', [
        '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1', inputWebp
      ], 12000)
      const d = parseFloat(String(probe || '').trim())
      if (Number.isFinite(d) && d > 0.2 && d < 120) naturalDur = d
    } catch (_) {}
  }

  const isAnimated = !!(parsedAnim && parsedAnim.frames && parsedAnim.frames.length > 1)
  // Una sola reproducción completa; sin bucles. Estático: 2s (o con audio un poco más).
  let targetDur = naturalDur > 0.2 ? naturalDur : (isAnimated ? maxDur : 2)
  if (audioPath && targetDur < 0.8) targetDur = Math.min(maxDur, Math.max(targetDur, 2))
  targetDur = Math.min(maxDur, Math.max(0.4, targetDur))

  const even = (n) => Math.max(2, n - (n % 2))

  try {
    // === 1) ffmpeg directo (rápido): duración natural, UNA sola reproducción, sin loop ===
    // Varias variantes de flags para maximizar éxito con WebP de WhatsApp.
    if (isAnimated || naturalDur > 0.2) {
      const attempts = [
        // A) ignore_loop + fps filter
        {
          pre: ['-ignore_loop', '1'],
          vf: 'fps=15,scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=fast_bilinear,format=yuv420p',
          extra: []
        },
        // B) sin ignore_loop, con -loop 1 en input (algunos WebP lo necesitan)
        {
          pre: ['-loop', '1'],
          vf: 'fps=12,scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=fast_bilinear,format=yuv420p',
          extra: []
        },
        // C) mínimo: confiar en la duración del contenedor
        {
          pre: [],
          vf: 'scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=fast_bilinear,format=yuv420p',
          extra: ['-r', '12']
        }
      ]
      for (const att of attempts) {
        try {
          const args = [
            '-y', '-hide_banner', '-loglevel', 'error',
            ...att.pre,
            '-i', inputWebp
          ]
          if (audioPath) args.push('-i', audioPath)
          args.push('-map', '0:v:0')
          if (audioPath) args.push('-map', '1:a:0?')
          else args.push('-an')
          args.push(
            '-t', String(targetDur),
            '-vf', att.vf,
            ...att.extra,
            '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '26', '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart'
          )
          if (audioPath) args.push('-c:a', 'aac', '-b:a', '96k', '-shortest')
          args.push(salida)
          await runFfmpeg(args, 22000)
          if (validOutput()) return readOutput()
        } catch (e) {
          lastError = e.message || String(e)
          safeUnlink(salida)
        }
      }
    }

    // === 2) ANMF rápido: frames completos, sin overlay pesado cuando no hace falta ===
    // Máx 80 frames para velocidad; duración natural (1 reproducción).
    try {
      const parsed = parsedAnim || extractAnimatedWebpFrames(fs.readFileSync(inputWebp))
      if (parsed && parsed.frames.length > 1) {
        fs.mkdirSync(framesDir, { recursive: true })
        const cw = even(parsed.canvasW || parsed.frames[0].w || 512)
        const ch = even(parsed.canvasH || parsed.frames[0].h || 512)
        const needsOverlay = parsed.frames.some(fr =>
          (fr.x | 0) !== 0 || (fr.y | 0) !== 0 ||
          (fr.w && fr.w < (parsed.canvasW || cw) - 2) ||
          (fr.h && fr.h < (parsed.canvasH || ch) - 2)
        )
        const maxFrames = Math.min(parsed.frames.length, 80)
        const composed = []
        let totalMs = 0
        let canvasPath = null
        const canvas0 = path.join(framesDir, 'canvas.png')

        if (needsOverlay) {
          await runFfmpeg([
            '-y', '-hide_banner', '-loglevel', 'error',
            '-f', 'lavfi', '-i', `color=c=black@0.0:s=${cw}x${ch}:d=0.04`,
            '-frames:v', '1', canvas0
          ], 8000)
          canvasPath = canvas0
        }

        for (let i = 0; i < maxFrames; i++) {
          const fr = parsed.frames[i]
          const wPath = path.join(framesDir, `p_${String(i).padStart(3, '0')}.webp`)
          const patchPng = path.join(framesDir, `p_${String(i).padStart(3, '0')}.png`)
          const outPng = path.join(framesDir, `c_${String(i).padStart(3, '0')}.png`)
          fs.writeFileSync(wPath, fr.webp)
          try {
            await runBin('dwebp', [wPath, '-o', patchPng], 6000)
          } catch (_) {
            try {
              await runFfmpeg(['-y', '-hide_banner', '-loglevel', 'error', '-i', wPath, '-frames:v', '1', '-update', '1', patchPng], 8000)
            } catch (__) { continue }
          }
          if (!fs.existsSync(patchPng) || fs.statSync(patchPng).size < 40) continue

          if (!needsOverlay) {
            // Frame a pantalla completa: usar directo (mucho más rápido)
            composed.push({ path: patchPng, dur: Math.max(20, Math.min(Number(fr.durationMs) || 100, 2000)) })
            totalMs += composed[composed.length - 1].dur
            continue
          }

          const x = Math.max(0, fr.x | 0)
          const y = Math.max(0, fr.y | 0)
          try {
            await runFfmpeg([
              '-y', '-hide_banner', '-loglevel', 'error',
              '-i', canvasPath, '-i', patchPng,
              '-filter_complex', `[0:v][1:v]overlay=${x}:${y}:format=auto[v]`,
              '-map', '[v]', '-frames:v', '1', outPng
            ], 10000)
          } catch (_) {
            try {
              await runFfmpeg([
                '-y', '-hide_banner', '-loglevel', 'error',
                '-i', patchPng,
                '-vf', `scale=${cw}:${ch}:force_original_aspect_ratio=decrease,pad=${cw}:${ch}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`,
                '-frames:v', '1', outPng
              ], 8000)
            } catch (__) { continue }
          }
          if (!fs.existsSync(outPng) || fs.statSync(outPng).size < 40) continue
          const dur = Math.max(20, Math.min(Number(fr.durationMs) || 100, 2000))
          totalMs += dur
          composed.push({ path: outPng, dur })
          if (fr.dispose === 1) canvasPath = canvas0
          else canvasPath = outPng
        }

        if (composed.length) {
          const naturalSec = Math.max(0.2, totalMs / 1000)
          const durSec = Math.min(maxDur, Math.max(0.4, naturalSec))
          const listFile = path.join(framesDir, 'list.txt')
          const lines = []
          for (const c of composed) {
            lines.push(`file '${c.path}'`)
            lines.push(`duration ${c.dur / 1000}`)
          }
          lines.push(`file '${composed[composed.length - 1].path}'`)
          fs.writeFileSync(listFile, lines.join('\n'))
          const args = [
            '-y', '-hide_banner', '-loglevel', 'error',
            '-f', 'concat', '-safe', '0', '-i', listFile
          ]
          if (audioPath) args.push('-i', audioPath)
          args.push('-map', '0:v:0')
          if (audioPath) args.push('-map', '1:a:0?')
          else args.push('-an')
          args.push(
            '-t', String(durSec),
            '-vf', `scale=${cw}:${ch}:flags=fast_bilinear,format=yuv420p`,
            '-r', '15',
            '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28', '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart'
          )
          if (audioPath) args.push('-c:a', 'aac', '-b:a', '96k', '-shortest')
          args.push(salida)
          await runFfmpeg(args, 60000)
          if (validOutput()) return readOutput()
        }
      }
    } catch (e) {
      lastError = e.message || String(e)
      safeUnlink(salida)
    }

    // === 3) estático → video corto ===
    try {
      let gotPng = false
      try {
        await runBin('dwebp', [inputWebp, '-o', pngPath], 10000)
        gotPng = fs.existsSync(pngPath) && fs.statSync(pngPath).size > 40
      } catch (_) {}
      if (!gotPng) {
        await runFfmpeg([
          '-y', '-hide_banner', '-loglevel', 'error',
          '-i', inputWebp, '-frames:v', '1', '-update', '1', pngPath
        ], 10000)
        gotPng = fs.existsSync(pngPath) && fs.statSync(pngPath).size > 40
      }
      if (gotPng) {
        const stillDur = audioPath ? Math.min(maxDur, Math.max(2, targetDur)) : 2
        const args = ['-y', '-hide_banner', '-loglevel', 'error', '-loop', '1', '-i', pngPath]
        if (audioPath) args.push('-i', audioPath)
        args.push('-map', '0:v:0')
        if (audioPath) args.push('-map', '1:a:0?')
        else args.push('-an')
        args.push(
          '-t', String(stillDur),
          '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=fast_bilinear,format=yuv420p',
          '-r', '12', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28', '-pix_fmt', 'yuv420p',
          '-movflags', '+faststart'
        )
        if (audioPath) args.push('-c:a', 'aac', '-b:a', '96k', '-shortest')
        args.push(salida)
        await runFfmpeg(args, 20000)
        if (validOutput()) return readOutput()
      }
    } catch (e) {
      lastError = e.message || String(e)
      safeUnlink(salida)
    }

    throw new Error(
      'No se pudo convertir el sticker a MP4. ' +
      (lastError ? `Detalle: ${lastError.slice(0, 150)}. ` : '') +
      'Comprueba: pkg install ffmpeg'
    )
  } catch (e) {
    cleanup()
    throw e
  }
}

/** Lee duración real de un archivo de audio/video con ffprobe (segundos). */
async function probeDurationSec(filePath, fallback = 1) {
  try {
    const { execFile } = require('child_process')
    const out = await new Promise((resolve, reject) => {
      execFile('ffprobe', [
        '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1', filePath
      ], { timeout: 10000, maxBuffer: 1024 * 1024 }, (err, stdout) => {
        if (err) return reject(err)
        resolve(String(stdout || '').trim())
      })
    })
    const d = parseFloat(out)
    if (Number.isFinite(d) && d > 0.15 && d < 600) return d
  } catch (_) {}
  return fallback
}

/**
 * Extrae audio de un video → ogg/opus válido para stickers con sonido de WhatsApp.
 * Devuelve la duración REAL del audio (no el tope pedido): si seconds queda
 * inflado, WhatsApp muestra bocina pero no reproduce.
 */
async function extractAudioFromVideo(videoBuffer, maxSeconds) {
  // Extensión neutra: yt-dlp puede devolver webm/mkv/mp4
  const entrada = tempPath('saud_in', '.bin')
  const salida = tempPath('saud_out', '.ogg')
  fs.writeFileSync(entrada, videoBuffer)
  const t = Math.max(1, Math.min(Number(maxSeconds) || config.STICKER_DURATION, 30))

  // Varias estrategias: Pinterest/TikTok a veces traen pistas raras.
  const attempts = [
    // 1) Opus "audio" (más compatible con reproducción de stickers WA)
    [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-ss', '0', '-t', String(t), '-i', entrada,
      '-vn', '-map', '0:a:0?',
      '-c:a', 'libopus', '-b:a', '96k',
      '-vbr', 'on', '-compression_level', '10',
      '-ac', '1', '-ar', '48000',
      '-application', 'audio',
      '-frame_duration', '20',
      '-map_metadata', '-1',
      '-f', 'ogg', salida
    ],
    // 2) Opus voip
    [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-ss', '0', '-t', String(t), '-i', entrada,
      '-vn',
      '-c:a', 'libopus', '-b:a', '64k',
      '-ac', '1', '-ar', '48000',
      '-application', 'voip',
      '-map_metadata', '-1',
      '-f', 'ogg', salida
    ],
    // 3) Via PCM intermedio
    null
  ]

  try {
    for (const args of attempts) {
      if (args === null) {
        // PCM path
        const pcm = tempPath('saud_pcm', '.wav')
        try {
          await runFfmpeg([
            '-y', '-hide_banner', '-loglevel', 'error',
            '-ss', '0', '-t', String(t), '-i', entrada,
            '-vn', '-ac', '1', '-ar', '48000', '-f', 'wav', pcm
          ], 25000)
          if (!fs.existsSync(pcm) || fs.statSync(pcm).size < 1000) {
            safeUnlink(pcm)
            continue
          }
          await runFfmpeg([
            '-y', '-hide_banner', '-loglevel', 'error',
            '-i', pcm,
            '-c:a', 'libopus', '-b:a', '64k',
            '-ac', '1', '-ar', '48000',
            '-application', 'voip',
            '-map_metadata', '-1',
            '-f', 'ogg', salida
          ], 20000)
          safeUnlink(pcm)
        } catch (_) {
          safeUnlink(pcm)
          continue
        }
      } else {
        try {
          await runFfmpeg(args, 25000)
        } catch (_) {
          safeUnlink(salida)
          continue
        }
      }

      if (!fs.existsSync(salida) || fs.statSync(salida).size < 400) {
        safeUnlink(salida)
        continue
      }
      const audio = fs.readFileSync(salida)
      // Duración real del ogg generado (clave para que WhatsApp reproduzca)
      // WhatsApp exige OGG real (cabecera OggS). Si no, reintentar siguiente método.
      if (audio.length < 400 || audio.subarray(0, 4).toString() !== 'OggS') {
        safeUnlink(salida)
        continue
      }
      const realDur = await probeDurationSec(salida, Math.min(t, 8))
      const seconds = Math.max(1, Math.min(30, Math.ceil(realDur)))
      safeUnlink(entrada, salida)
      return { audio, seconds }
    }
    safeUnlink(entrada, salida)
    return null
  } catch (e) {
    safeUnlink(entrada, salida)
    return null
  }
}

/** Duración aproximada de un WebP animado (segundos). Estático → 1s. */
function stickerDurationSec(webpBuffer) {
  try {
    const clean = limpiarEncabezadoWebp(webpBuffer)
    const parsed = extractAnimatedWebpFrames(clean)
    if (parsed && parsed.frames && parsed.frames.length > 1) {
      const ms = parsed.frames.reduce((acc, fr) => acc + Math.max(20, Number(fr.durationMs) || 100), 0)
      return Math.max(0.5, Math.min(30, ms / 1000))
    }
  } catch (_) {}
  return 1
}

/** Recorta audio (cualquier formato) a maxSeconds → ogg/opus reproducible en WhatsApp. */
async function trimAudioToSeconds(audioBuffer, maxSeconds) {
  const t = Math.max(0.5, Math.min(Number(maxSeconds) || 8, 30))
  const entrada = tempPath('atrim_in', '.bin')
  const salida = tempPath('atrim_out', '.ogg')
  fs.writeFileSync(entrada, audioBuffer)
  try {
    await runFfmpeg([
      '-y', '-hide_banner', '-loglevel', 'error',
      '-ss', '0', '-t', String(t), '-i', entrada,
      '-vn',
      '-c:a', 'libopus', '-b:a', '64k',
      '-ac', '1', '-ar', '48000',
      '-application', 'voip',
      '-frame_duration', '20',
      '-map_metadata', '-1',
      '-f', 'ogg', salida
    ], 25000)
    if (!fs.existsSync(salida) || fs.statSync(salida).size < 200) {
      safeUnlink(entrada, salida)
      return { audio: audioBuffer, seconds: Math.max(1, Math.ceil(t)) }
    }
    const realDur = await probeDurationSec(salida, t)
    const audio = fs.readFileSync(salida)
    safeUnlink(entrada, salida)
    return { audio, seconds: Math.max(1, Math.min(30, Math.ceil(realDur))) }
  } catch (_) {
    safeUnlink(entrada, salida)
    return { audio: audioBuffer, seconds: Math.max(1, Math.ceil(t)) }
  }
}

/**
 * Combina sticker + audio en un sound-sticker.
 * Si el audio dura más que el sticker, se recorta al largo del sticker.
 */
async function combineStickerAndAudio(sock, jid, stickerBuf, audioBuf, options = {}) {
  const dur = stickerDurationSec(stickerBuf)
  const trimmed = await trimAudioToSeconds(audioBuf, dur)
  const sticker = await agregarExif(stickerBuf, true)
  return sendSoundSticker(sock, jid, {
    sticker,
    audio: trimmed.audio,
    seconds: trimmed.seconds
  }, options)
}

/** Convierte video → mp3 */
async function videoToMp3(videoBuffer) {
  const entrada = tempPath('vmp3_in', '.mp4')
  const salida = tempPath('vmp3_out', '.mp3')
  fs.writeFileSync(entrada, videoBuffer)
  try {
    await runFfmpeg([
      '-y', '-i', entrada,
      '-vn', '-map', '0:a:0?',
      '-c:a', 'libmp3lame', '-b:a', '192k',
      '-ar', '44100', '-ac', '2',
      salida
    ], 120000)
    if (!fs.existsSync(salida)) throw new Error('No se generó el MP3 (¿el video tiene audio?)')
    const out = fs.readFileSync(salida)
    safeUnlink(entrada, salida)
    if (!out || out.length < 256) throw new Error('MP3 vacío')
    return out
  } catch (e) {
    safeUnlink(entrada, salida)
    throw e
  }
}

// ================== TTS / CLIMA HELPERS ==================

/**
 * Texto a voz (Google TTS no oficial, sin API key).
 * Devuelve buffer de audio MPEG.
 */
/**
 * Texto a voz → OGG/Opus (compatible con notas de voz de WhatsApp).
 */
async function textToSpeech(text, lang = 'es') {
  const q = String(text || '').trim().slice(0, 200)
  if (!q) throw new Error('Texto vacío')
  const url =
    'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&q=' +
    encodeURIComponent(q) +
    '&tl=' + encodeURIComponent(lang)
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Referer': 'https://translate.google.com/'
    },
    signal: AbortSignal.timeout(20000)
  })
  if (!res.ok) throw new Error('No se pudo generar el audio (TTS).')
  const mp3 = Buffer.from(await res.arrayBuffer())
  if (!mp3 || mp3.length < 500) throw new Error('Audio vacío o bloqueado.')

  // Convertir a OGG/Opus para que WhatsApp lo reproduzca como nota de voz
  const entrada = tempPath('tts_in', '.mp3')
  const salida = tempPath('tts_out', '.ogg')
  try {
    fs.writeFileSync(entrada, mp3)
    await runFfmpeg([
      '-y', '-i', entrada,
      '-c:a', 'libopus',
      '-b:a', '48k',
      '-ac', '1',
      '-ar', '48000',
      '-application', 'voip',
      '-vbr', 'on',
      salida
    ], 30000)
    if (!fs.existsSync(salida) || fs.statSync(salida).size < 200) {
      // Fallback: devolver mp3 si la conversión falla
      safeUnlink(entrada, salida)
      return { buffer: mp3, mimetype: 'audio/mpeg', ptt: false }
    }
    const ogg = fs.readFileSync(salida)
    safeUnlink(entrada, salida)
    return { buffer: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true }
  } catch (_) {
    safeUnlink(entrada, salida)
    return { buffer: mp3, mimetype: 'audio/mpeg', ptt: false }
  }
}

/**
 * Clima actual con Open-Meteo (sin API key).
 */
async function getWeather(cityQuery) {
  const q = String(cityQuery || '').trim()
  if (!q) throw new Error('Indica una ciudad.\nEjemplo: /clima Caracas')

  const geoUrl =
    'https://geocoding-api.open-meteo.com/v1/search?name=' +
    encodeURIComponent(q) +
    '&count=1&language=es&format=json'
  const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(12000) })
  if (!geoRes.ok) throw new Error('No se pudo buscar la ciudad.')
  const geo = await geoRes.json()
  const place = geo?.results?.[0]
  if (!place) throw new Error(`No encontré la ciudad: *${q}*`)

  const { latitude, longitude, name, country, admin1 } = place
  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
    '&timezone=auto'

  const wRes = await fetch(weatherUrl, { signal: AbortSignal.timeout(12000) })
  if (!wRes.ok) throw new Error('No se pudo obtener el clima.')
  const w = await wRes.json()
  const cur = w?.current
  if (!cur) throw new Error('Datos de clima incompletos.')

  const codes = {
    0: 'Despejado', 1: 'Principalmente despejado', 2: 'Parcialmente nublado', 3: 'Nublado',
    45: 'Niebla', 48: 'Niebla con escarcha',
    51: 'Llovizna ligera', 53: 'Llovizna', 55: 'Llovizna intensa',
    61: 'Lluvia ligera', 63: 'Lluvia', 65: 'Lluvia intensa',
    71: 'Nieve ligera', 73: 'Nieve', 75: 'Nieve intensa',
    80: 'Chubascos ligeros', 81: 'Chubascos', 82: 'Chubascos fuertes',
    95: 'Tormenta', 96: 'Tormenta con granizo', 99: 'Tormenta fuerte con granizo'
  }
  const desc = codes[cur.weather_code] || `Código ${cur.weather_code}`
  const loc = [name, admin1, country].filter(Boolean).join(', ')

  return (
    `🌤️ *Clima en ${loc}*\n` +
    `━━━━━━━━━━━━━━━━\n` +
    `🌡️ Temperatura: *${cur.temperature_2m}°C*\n` +
    `🤚 Sensación: *${cur.apparent_temperature}°C*\n` +
    `💧 Humedad: *${cur.relative_humidity_2m}%*\n` +
    `💨 Viento: *${cur.wind_speed_10m} km/h*\n` +
    `☁️ Condición: *${desc}*`
  )
}


/**
 * Sticker con audio nativo (mismo enfoque que BotStickers / audioStickerMessage).
 * Un solo mensaje: sticker + audio embebido vía parche del proto.
 */
async function sendSoundSticker(sock, jid, { sticker, audio, seconds, waveform }, options = {}) {
  if (!audio) {
    return sock.sendMessage(jid, { sticker }, options)
  }
  try {
    const built = await sendSoundStickerNative(sock, jid, {
      sticker,
      audio,
      seconds,
      waveform
    }, options)
    const id = built?.key?.id
    if (id) {
      soundStickerAudios.set(id, { buffer: audio, seconds: seconds || 1, at: Date.now() })
      if (soundStickerAudios.size > 80) {
        const first = soundStickerAudios.keys().next().value
        soundStickerAudios.delete(first)
      }
    }
    return built
  } catch (e) {
    console.error('[sendSoundSticker] nativo falló, fallback sticker+audio:', e.message || e)
    // Fallback: sticker + nota de voz por separado
    const stickerMsg = await sock.sendMessage(jid, { sticker }, options)
    try {
      await sock.sendMessage(jid, {
        audio,
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true,
        seconds: Math.max(1, Math.round(seconds || 1))
      }, options)
    } catch (_) {}
    return stickerMsg
  }
}


/** Busca URLs de imágenes relacionadas (Pinterest HTML + fallbacks). */
async function searchPinImages(query, limit = 5) {
  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'
  }
  const found = []
  const seen = new Set()

  const push = (u, score = 50) => {
    if (!u || typeof u !== 'string') return
    let x = String(u).replace(/\\u002F/g, '/').replace(/\\\//g, '/').trim()
    if (x.startsWith('//')) x = 'https:' + x
    x = x.split('?')[0]
    if (!/^https?:\/\//i.test(x)) return
    x = x.replace(/\/(75x|170x|236x|474x|564x)\//i, '/1200x/')
    x = x.replace(/\/736x\//i, '/1200x/')
    if (seen.has(x)) return
    if (/\.svg(\?|$)/i.test(x)) return
    if (/favicon|sprite|1x1|pixel\.|logo\.png/i.test(x)) return
    // evitar data-uris y tracking
    if (x.length > 500) return
    seen.add(x)
    found.push({ u: x, score })
  }

  // ---- 1) Bing Images (estable y relevante) ----
  try {
    const bingUrl = `https://www.bing.com/images/search?q=${encodeURIComponent(query)}&form=HDRSC2&first=1&tsc=ImageHoverTitle`
    const res = await fetch(bingUrl, {
      headers: { ...headers, Referer: 'https://www.xvideos.com/' },
      signal: AbortSignal.timeout(14000)
    })
    const html = await res.text()
    // murl = URL original de la imagen
    const reMurl = /"?murl"?\s*:\s*"([^"]+)"/gi
    let m
    while ((m = reMurl.exec(html)) !== null) {
      try { push(decodeURIComponent(m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/')), 92) } catch (_) { push(m[1], 90) }
    }
    const reImgurl = /"?imgurl"?\s*:\s*"([^"]+)"/gi
    while ((m = reImgurl.exec(html)) !== null) {
      try { push(m[1].replace(/\\\//g, '/'), 88) } catch (_) {}
    }
    // mediaurl en atributos
    const reMedia = /mediaurl&quot;:&quot;([^&]+)&quot;/gi
    while ((m = reMedia.exec(html)) !== null) {
      try { push(decodeURIComponent(m[1]), 85) } catch (_) {}
    }
  } catch (_) {}

  // ---- 2) DuckDuckGo Images ----
  if (found.length < limit) {
    try {
      const page = await fetch(`https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images`, {
        headers,
        signal: AbortSignal.timeout(10000)
      })
      const html = await page.text()
      let vqd = null
      const m1 = html.match(/vqd=["']([^"']+)["']/) || html.match(/vqd=([\d-]+)/)
      vqd = m1 && m1[1]
      if (vqd) {
        const api =
          `https://duckduckgo.com/i.js?l=wt-wt&o=json&q=${encodeURIComponent(query)}` +
          `&vqd=${encodeURIComponent(vqd)}&f=,,,,,&p=1`
        const res = await fetch(api, {
          headers: {
            ...headers,
            Accept: 'application/json, text/javascript, */*; q=0.01',
            Referer: 'https://duckduckgo.com/'
          },
          signal: AbortSignal.timeout(10000)
        })
        const data = await res.json()
        for (const r of data?.results || []) {
          if (r.image) push(r.image, 87)
          else if (r.thumbnail) push(r.thumbnail, 60)
        }
      }
    } catch (_) {}
  }

  // ---- 3) Pinterest ----
  if (found.length < limit) {
    try {
      const url = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(query)}&rs=typed`
      const res = await fetch(url, {
        headers: { ...headers, Referer: 'https://www.pinterest.com/' },
        signal: AbortSignal.timeout(12000)
      })
      const html = await res.text()
      const re = /https:\/\/i\.pinimg\.com\/[^"'\s<>\\]+/gi
      let m
      while ((m = re.exec(html)) !== null) push(m[0], 80)
      const re2 = /"url":"(https:\\\/\\\/i\.pinimg\.com[^"]+)"/g
      while ((m = re2.exec(html)) !== null) push(m[1], 82)
    } catch (_) {}
  }

  // Pinterest resource API
  if (found.length < limit) {
    try {
      const url =
        `https://www.pinterest.com/resource/BaseSearchResource/get/?source_url=` +
        encodeURIComponent(`/search/pins/?q=${query}`) +
        `&data=` +
        encodeURIComponent(JSON.stringify({
          options: { query, scope: 'pins', page_size: Math.max(limit, 15) },
          context: {}
        }))
      const res = await fetch(url, {
        headers: {
          ...headers,
          'X-Requested-With': 'XMLHttpRequest',
          Accept: 'application/json, text/javascript, */*',
          Referer: 'https://www.pinterest.com/'
        },
        signal: AbortSignal.timeout(10000)
      })
      const body = await res.text()
      const re = /https:\/\/i\.pinimg\.com\/[^"'\s<>\\]+/gi
      let m
      while ((m = re.exec(body)) !== null) push(m[0], 78)
    } catch (_) {}
  }

  // ---- 4) Wikimedia (último recurso) ----
  if (found.length < 2) {
    try {
      const api =
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}` +
        `&gsrlimit=${Math.max(limit, 8)}&gsrnamespace=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=1280&format=json`
      const res = await fetch(api, { headers, signal: AbortSignal.timeout(10000) })
      const data = await res.json()
      for (const pg of Object.values(data?.query?.pages || {})) {
        const info = pg?.imageinfo?.[0]
        if (info?.mime && !/^image\//.test(info.mime)) continue
        if (info?.url) push(info.url, 35)
      }
    } catch (_) {}
  }

  found.sort((a, b) => b.score - a.score)
  let list = found.map(x => x.u)
  const fresh = list.filter(u => !wasImageUrlSent(u))
  if (fresh.length >= limit) list = fresh
  shuffleInPlace(list)
  return list.slice(0, Math.max(limit * 3, 15))
}



function downloadFromUrl(inputUrl) {
  return new Promise((resolve, reject) => {
    let parsed
    try {
      if (typeof inputUrl !== 'string' || inputUrl.length > 4096) {
        throw new Error('El enlace no es válido.')
      }
      parsed = new URL(inputUrl)
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
        throw new Error('Solo se permiten enlaces HTTP o HTTPS válidos.')
      }
      const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '')
      if (host === 'localhost' || host.endsWith('.localhost') || host === '::1' ||
          /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) ||
          /^169\.254\./.test(host) ||
          /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
          host === '0.0.0.0' || host === '::' || host.startsWith('::ffff:') ||
          /^(fc|fd|fe[89ab])/i.test(host)) {
        throw new Error('No se permiten direcciones locales o privadas.')
      }
    } catch (error) {
      return reject(error instanceof Error ? error : new Error('El enlace no es válido.'))
    }

    const id = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}`
    const outTemplate = path.join(os.tmpdir(), `dl_${id}.%(ext)s`)
    const attempts = [
      ['--no-playlist', '-o', outTemplate, '--no-warnings', '-f', 'b/bv*+ba/best', '--merge-output-format', 'mp4', '--', parsed.href],
      ['--no-playlist', '-o', outTemplate, '--no-warnings', '-f', 'best', '--', parsed.href],
      ['--no-playlist', '-o', outTemplate, '--no-warnings', '--', parsed.href],
      ['--no-playlist', '-o', outTemplate, '--no-warnings', '--write-thumbnail', '--skip-download', '--convert-thumbnails', 'jpg', '--', parsed.href]
    ]

    function findOutputFiles() {
      return fs.readdirSync(os.tmpdir()).filter(name => name.startsWith(`dl_${id}.`))
    }

    function runAttempt(index) {
      if (index >= attempts.length) {
        return reject(new Error(
          'Error de descarga: no hay formato disponible.\n' +
          'Prueba otro enlace o actualiza yt-dlp:\n' +
          'pkg install yt-dlp  o  pip install -U yt-dlp'
        ))
      }

      execFile('yt-dlp', attempts[index], {
        timeout: 180000,
        maxBuffer: 40 * 1024 * 1024,
        windowsHide: true
      }, (error, _stdout, stderr) => {
        if (error) {
          const message = `${stderr || ''} ${error.message || ''}`
          if (/yt-dlp.*not found|spawn yt-dlp ENOENT|command not found/i.test(message)) {
            return reject(new Error('yt-dlp no está instalado.\nEn Termux: pkg install yt-dlp'))
          }
          const files = findOutputFiles()
          if (files.length) return finish(files)
          return runAttempt(index + 1)
        }
        const files = findOutputFiles()
        if (!files.length) return runAttempt(index + 1)
        finish(files)
      })
    }

    function finish(files) {
      const videoFile = files.find(name => /\.(mp4|webm|mkv|mov|m4v)$/i.test(name))
      const imageFile = files.find(name => /\.(jpg|jpeg|png|webp|gif)$/i.test(name))
      const chosen = videoFile || imageFile || files[0]
      const filePath = path.join(os.tmpdir(), chosen)
      try {
        const buffer = fs.readFileSync(filePath)
        for (const name of findOutputFiles()) {
          try { fs.unlinkSync(path.join(os.tmpdir(), name)) } catch (_) {}
        }
        resolve({
          buffer,
          isVideo: /\.(mp4|webm|mkv|mov|m4v)$/i.test(chosen),
          isImage: /\.(jpg|jpeg|png|webp|gif)$/i.test(chosen),
          filename: chosen
        })
      } catch (error) {
        reject(error)
      }
    }

    runAttempt(0)
  })
}

async function announce(sock, text) {
  const jid = config.ANNOUNCE_JID
  if (!jid) return
  try {
    await sock.sendMessage(jid, { text })
  } catch (e) {
    console.error('Announce falló:', e.message)
  }
}

// ================== PROGRESO ==================
function makeBar(pct) {
  // legacy no-op (ya no se muestran barras)
  return ''
}

/**
 * Sin barras de carga: solo reacción ⏰ mientras trabaja.
 * workFn(setProgress, isCancelled) se mantiene por compatibilidad.
 */
async function withProgress(sock, jid, msg, label, workFn, estimatedMs = 5000) {
  try { await react(sock, msg, '⏰') } catch (_) {}
  const user = senderJid(msg)
  const jobIds = [msg?.key?.id].filter(Boolean)
  const job = registerJob(jobIds, { user, jid, label: label || '' })
  const isCancelled = () => !!(job && job.cancelled)
  const setProgress = () => {
    if (isCancelled()) throw new CancelError()
  }
  try {
    beginProcess(user)
    setChatBusy(jid, user)
    const result = await workFn(setProgress, isCancelled)
    if (isCancelled()) throw new CancelError()
    unregisterJob(jobIds)
    endProcess(user)
    clearChatBusy(jid)
    // Siguiente en cola del chat (modo 3+)
    try { process.nextTick(() => drainChatQueue(sock, jid)) } catch (_) {}
    return result
  } catch (e) {
    unregisterJob(jobIds)
    endProcess(user)
    clearChatBusy(jid)
    try { process.nextTick(() => drainChatQueue(sock, jid)) } catch (_) {}
    const cancelled = e?.cancelled || e?.name === 'CancelError' || isCancelled()
    if (cancelled) {
      try { await react(sock, msg, '🛑') } catch (_) {}
      return null
    }
    throw e
  }
}

/** Procesa el siguiente comando encolado del chat (solo modo sequential). */
async function drainChatQueue(sock, jid) {
  if (!jid || isChatBusy(jid)) return
  const next = shiftChatJob(jid)
  if (!next || !next.msg) return
  try {
    // Re-inyecta el mensaje al pipeline: reacciona ⏰ y deja que el handler lo procese
    // vía simulación simple: emitir como si acabara de llegar
    const fake = { messages: [next.msg], type: 'notify' }
    sock.ev.emit('messages.upsert', fake)
  } catch (e) {
    console.error('[queue] drain error:', e?.message || e)
  }
}

// ================== MENÚ (reestructurado) ==================
function buildAdminMenu() {
  const cd = config.getCooldownConfig()
  const ownerCd = global.__tavikOwnerCooldown ? 'ON' : 'OFF'
  return `*${config.botDisplayName}* · *ADMIN*
_Solo el dueño del bot_

━━ CONTROL ━━
▸ */cooldown* 1|2|3|4 — ritmos de espera entre comandos
   1 rápido · 2 normal · 3 estricto (1 a 1) · 4 máximo
▸ */cbsticker* <seg> — segundos entre stickers (solo modo 4)
▸ */cdmsj* <seg> — segundos entre comandos normales (modo 4)
▸ */ownercd* on|off — aplicar cooldown también al dueño: *${ownerCd}*
▸ */bot* on|off — activar o apagar el bot en este grupo
▸ */grupos* — lista grupos donde el bot está apagado
▸ */privado* on|off — permitir o bloquear comandos en chat privado
▸ */name-bot* <nombre> — cambia el nombre visible del bot en menús
▸ */setphone* <número> — cambia el número del bot (pide re-vincular)
▸ */codigo* — pide código/QR de vinculación del número actual

━━ STICKERS ━━
▸ */s-duracion* <s> — duración máx. de stickers animados: *${config.STICKER_DURATION}s*
▸ */limite* on|off — límite de stickers por usuario (anti-abuso)
▸ */stname* "Pack" "Autor" — nombre y autor del pack (con comillas)
▸ */setaviso* <jid> — chat donde avisar online/offline del bot

━━ MODERACIÓN ━━
▸ */mod* — muestra filtro, anti-spam y ban de este grupo
▸ */filtro* on|off — filtro de groserías (borra y avisa)
▸ */spam* on|off — anti-spam de textos/stickers repetidos
▸ */banear* on|off — expulsar al llegar al límite de spam
▸ */estado* — resumen global (cooldown, límites, privado, etc.)

━━ DEV / VIP ━━
▸ */m-list* · */m-set* · */m-reset* · */m-dump* — memoria/ajustes internos
▸ */vip* — herramientas VIP del dueño
▸ */ping* · */uptime* · */botinfo* — latencia, tiempo activo e info
▸ */say* <texto> — el bot escribe un mensaje
▸ */hidetag* <texto> — menciona a todos de forma oculta
▸ */calc* <expresión> — calculadora
▸ */owner* — muestra datos del dueño

──────────────
Cooldown: *${cd.label}* · Stickers: *${config.STICKER_DURATION}s*
Tel: *${config.PHONE_NUMBER || '—'}* · Límite: *${config.LIMIT_ENABLED ? 'ON' : 'OFF'}*
Owner-CD: *${ownerCd}*`
}

function buildStatusMenu(jid) {
  const cd = config.getCooldownConfig()
  let filtro = 'OFF', spam = 'OFF', banear = 'OFF'
  try {
    const { getSettings } = require('./src/commands/moderation')
    if (jid && jid.endsWith('@g.us')) {
      const s = getSettings(jid)
      filtro = s.filter ? 'ON' : 'OFF'
      spam = s.spam ? 'ON' : 'OFF'
      banear = s.ban ? 'ON' : 'OFF'
    }
  } catch (_) {}
  return `📊 *Estado del bot*

▸ Cooldown — *${cd.label}*
▸ Stickers — *${config.STICKER_DURATION}s*
▸ Límite — *${config.LIMIT_ENABLED ? 'ON' : 'OFF'}*
▸ Privado — *${config.PRIVATE_COMMANDS ? 'ON' : 'OFF'}*
▸ Filtro — *${filtro}* · Spam — *${spam}* · Ban — *${banear}*
▸ Grupo bot — *${jid.endsWith('@g.us') ? (config.enabledGroups.has(jid) ? 'ON' : 'OFF') : 'DM'}*
▸ Owner-CD — *${global.__tavikOwnerCooldown ? 'ON' : 'OFF'}*`
}



// ================== BOT ==================

const readline = require('readline')

function askTermux(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise(resolve => {
    rl.question(question, (ans) => {
      rl.close()
      resolve(String(ans || '').trim())
    })
  })
}

/** Pide números en Termux si no están en settings.json */
async function ensurePhoneConfig() {
  let phone = (config.PHONE_NUMBER || '').replace(/\D/g, '')
  let owners = (config.OWNERS || []).map(o => String(o).replace(/\D/g, '')).filter(Boolean)

  if (!phone || !owners.length) {
    console.log('')
    console.log(colorText('========================================', 'cyan'))
    console.log(colorText('  Configuración inicial del bot', 'cyan'))
    console.log(colorText('========================================', 'cyan'))
    console.log('Los números se guardan solo en settings.json (local).')
    console.log('Formato: código de país + número, sin + ni espacios.')
    console.log(colorText('Ejemplo ficticio: 19995550123', 'yellow'))
    console.log('')
  }

  if (!phone) {
    try { process.stdout.write('\x1Bc') } catch (_) {}
    console.log('')
    console.log(colorText('========================================', 'cyan'))
    console.log(colorText('  Configuración del número del bot', 'cyan'))
    console.log(colorText('========================================', 'cyan'))
    phone = (await askTermux('Número del BOT (código país + número, sin +): ')).replace(/\D/g, '')
    if (!phone || phone.length < 8) {
      console.error('Número de bot inválido.')
      process.exit(1)
    }
    config.PHONE_NUMBER = phone
    console.log('')
    console.log('Método de vinculación:')
    console.log('  1) Código de emparejamiento (recomendado)')
    console.log('  2) Código QR')
    const method = (await askTermux('Elige 1 o 2 [1]: ')).trim() || '1'
    global.__tavikPreferQr = (method === '2')
    if (global.__tavikPreferQr) {
      console.log(colorText('==> Se usará QR cuando Baileys lo emita.', 'yellow'))
    } else {
      console.log(colorText('==> Se solicitará código de vinculación numérico.', 'yellow'))
    }
  }

  if (!owners.length) {
    const same = (await askTermux('¿El dueño es el mismo número? (s/n): ')).toLowerCase()
    if (same === 's' || same === 'si' || same === 'y' || same === 'yes' || same === '') {
      owners = [phone]
    } else {
      const ow = (await askTermux('Número del DUEÑO: ')).replace(/\D/g, '')
      if (!ow || ow.length < 8) {
        console.error('Número de dueño inválido.')
        process.exit(1)
      }
      owners = [ow]
    }
    config.OWNERS = owners
  }

  config.saveSettings()
  console.log(colorText('==> Bot configurado', 'cyan'))
  console.log(colorText('==> Dueño(s) registrados', 'cyan'))
}


function loadPreferQrFlag() {
  try {
    const flagPath = path.join(__dirname, 'auth_prefer_qr.flag')
    if (fs.existsSync(flagPath)) {
      const v = fs.readFileSync(flagPath, 'utf8').trim()
      return v === '1' || v === 'true' || v === 'qr'
    }
  } catch (_) {}
  return false
}

function savePreferQrFlag(preferQr) {
  try {
    const flagPath = path.join(__dirname, 'auth_prefer_qr.flag')
    fs.writeFileSync(flagPath, preferQr ? '1' : '0', 'utf8')
  } catch (_) {}
}

function clearPreferQrFlag() {
  try {
    const flagPath = path.join(__dirname, 'auth_prefer_qr.flag')
    if (fs.existsSync(flagPath)) fs.unlinkSync(flagPath)
  } catch (_) {}
}

async function startBot() {
  if (isStarting) return
  isStarting = true
  // Preferencia QR/código sobrevive al process.exit del /aceptar
  if (global.__tavikPreferQr === undefined) {
    global.__tavikPreferQr = loadPreferQrFlag()
  }

  const { state, saveCreds } = await useMultiFileAuthState('auth_info')
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    auth: state,
    browser: ['Mac OS', 'Chrome', '124.0.0'],
    connectTimeoutMs: 60000,
    defaultQueryTimeoutMs: 60000
  })

  // Control automático del código de vinculación
  let pairingTimer = null
  let pairingInFlight = false
  let pairingStopped = false

  const MAX_PAIRING_ATTEMPTS = 4
  const PAIRING_RETRY_MS = 180000

  const stopPairingCode = () => {
    pairingStopped = true
    if (pairingTimer) {
      clearTimeout(pairingTimer)
      pairingTimer = null
    }
  }

  const schedulePairingCode = (delay = 8000) => {
    if (
      pairingStopped ||
      pairingTimer ||
      pairingInFlight ||
      sock.authState.creds.registered ||
      pairingAttempts >= MAX_PAIRING_ATTEMPTS
    ) return

    pairingTimer = setTimeout(async () => {
      pairingTimer = null

      if (pairingStopped || sock.authState.creds.registered) return
      if (pairingInFlight) return

      pairingInFlight = true
      pairingAttempts++

      try {
        const phone = String(config.PHONE_NUMBER || '').replace(/\D/g, '')
        if (!phone) {
          console.error('==> PHONE_NUMBER vacío. No se puede pedir código de vinculación.')
          return
        }
        // Solo codigo numerico si NO se eligio QR (salvo fallback forzado)
        if (global.__tavikPreferQr && !global.__tavikForcePairingCode) return
        const code = await sock.requestPairingCode(phone)
        if (!pairingStopped && !sock.authState.creds.registered) {
          printPairingCodeTerminal(code)
          console.log(colorText(
            `Intentos restantes: ${MAX_PAIRING_ATTEMPTS - pairingAttempts}`,
            'cyan'
          ))
          global.__tavikLastPairingCode = String(code || '')
          try {
            fs.writeFileSync(
              path.join(__dirname, 'last_pairing_code.txt'),
              String(code || ''),
              'utf8'
            )
          } catch (_) {}
        }
      } catch (err) {
        console.log(colorText('Error pidiendo código: ' + (err?.message || err), 'red'))
      } finally {
        pairingInFlight = false

        if (
          !pairingStopped &&
          !sock.authState.creds.registered &&
          pairingAttempts < MAX_PAIRING_ATTEMPTS
        ) {
          // No reintentar en bucle corto: el usuario ve un código cada 3 min como máximo
          console.log(colorText('==> Próximo intento de vinculación en 3 minutos...', 'yellow'))
          schedulePairingCode(PAIRING_RETRY_MS)
        } else if (pairingAttempts >= MAX_PAIRING_ATTEMPTS) {
          console.log(colorText('==> Límite de intentos automáticos alcanzado.', 'yellow'))
        }
      }
    }, delay)
  }

  // Si no hay sesion: solo el metodo elegido
  if (!sock.authState?.creds?.registered) {
    global.__tavikQrPrinted = false
    global.__tavikForcePairingCode = false
    if (global.__tavikPreferQr) {
      console.log(colorText('==> Esperando codigo QR (escanear en WhatsApp)...', 'yellow'))
      // Si en ~12s no llega QR, WhatsApp puede estar forzando código numérico
      setTimeout(() => {
        if (pairingStopped || sock.authState?.creds?.registered || global.__tavikQrPrinted) return
        console.log(colorText('==> No llegó QR. Solicitando código numérico de vinculación...', 'yellow'))
        global.__tavikForcePairingCode = true
        schedulePairingCode(500)
      }, 12000)
    } else {
      console.log(colorText('==> Solicitando codigo de vinculacion...', 'yellow'))
      schedulePairingCode(2500)
    }
  }

  sock.ev.on('creds.update', saveCreds)

  // Mensaje cuando alguien sale del grupo
  sock.ev.on('group-participants.update', async (update) => {
    try {
      if (!update || update.action !== 'remove') return
      const groupJid = update.id
      if (!groupJid || !groupJid.endsWith('@g.us')) return
      // Solo si el bot está activado en ese grupo
      if (!config.enabledGroups.has(groupJid)) return
      const left = update.participants || []
      for (const p of left) {
        // No anunciar si el que sale es el propio bot
        if (p === sock.user?.id || (sock.user?.id && p.startsWith(sock.user.id.split(':')[0]))) continue
        await sock.sendMessage(groupJid, {
          text: 'Un gay se ha ido por tener 0 iq 🥀'
        })
      }
    } catch (e) {
      console.error('group-participants.update:', e?.message || e)
    }
  })

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update

    // Vinculacion: SOLO el metodo elegido (QR o codigo), nunca los dos
    if (!sock.authState?.creds?.registered) {
      if (qr && global.__tavikPreferQr) {
        // Solo QR visual en terminal (nunca el string crudo)
        if (!global.__tavikQrPrinted) {
          global.__tavikQrPrinted = true
          try { process.stdout.write('\x1Bc') } catch (_) {}
          printQrTerminal(qr)
        } else {
          // Nuevo QR (renovacion): reimprimir limpio
          try { process.stdout.write('\x1Bc') } catch (_) {}
          printQrTerminal(qr)
        }
      } else if ((qr || connection === 'connecting') && !global.__tavikPreferQr) {
        // Solo codigo numerico
        schedulePairingCode(1500)
      }
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode
      stopPairingCode()
      // Log corto; no alarmar en desconexiones normales de vinculacion
      if (statusCode && statusCode !== DisconnectReason.loggedOut && statusCode !== 401) {
        console.log(colorText(`==> Reconectando... (${statusCode})`, 'yellow'))
      }

      if (wasConnected && config.ANNOUNCE_OFFLINE && config.ANNOUNCE_JID) {
        try {
          await announce(sock, '🔴 *Bot desconectado / apagado*\nEl bot no está disponible por ahora.')
        } catch (_) {}
      }

      wasConnected = false
      isStarting = false

      // 401 / loggedOut = sesión inválida o cerrada en el teléfono.
      // Borrar auth_info y reiniciar para mostrar un código de vinculación nuevo.
      if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
        // Sesion cerrada: preparar vinculacion nueva (mensaje corto, sin stack feo)
        try {
          const authDir = path.join(__dirname, 'auth_info')
          if (fs.existsSync(authDir)) {
            fs.rmSync(authDir, { recursive: true, force: true })
          }
        } catch (_) {}
        pairingAttempts = 0
        global.__tavikQrPrinted = false
        if (!reconnectTimer) {
          console.log(colorText('==> Sesion cerrada. Preparando vinculacion...', 'cyan'))
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null
            startBot()
          }, 2000)
        }
        return
      }

      if (!reconnectTimer) {
        const delays = [5000, 10000, 15000]
        const delay = delays[Math.min(reconnectAttempts, delays.length - 1)]

        reconnectAttempts++

        console.log(colorText(`==> Reconectando en ${delay / 1000} segundos...`, 'yellow'))

        reconnectTimer = setTimeout(() => {
          reconnectTimer = null
          startBot()
        }, delay)
      }

    } else if (connection === 'open') {
      isStarting = false
      reconnectAttempts = 0
      pairingAttempts = 0
      stopPairingCode()
      clearPreferQrFlag()
      global.__tavikForcePairingCode = false
      try {
        const p = path.join(__dirname, 'auth_notify_jid.txt')
        if (fs.existsSync(p)) fs.unlinkSync(p)
      } catch (_) {}
      try { process.stdout.write('\x1Bc') } catch (_) {}
      console.log('')
      console.log(colorText('========================================', 'green'))
      console.log(colorText('  ==> CONECTADO A WHATSAPP', 'green'))
      console.log(colorText('========================================', 'green'))
      console.log(colorText(`  Nombre visible: ${config.botDisplayName}`, 'cyan'))
      console.log(colorText(`  Versión: 3.4.9`, 'cyan'))
      console.log(colorText('  Estado: listo', 'cyan'))
      console.log('')
      if (config.ANNOUNCE_ONLINE && config.ANNOUNCE_JID) {
        const msg = wasConnected
          ? '🟢 *Bot de nuevo en línea*'
          : '🟢 *Bot conectado y listo*'
        setTimeout(() => announce(sock, msg), 1500)
      }

      wasConnected = true
    }
  })

    
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      // Cachear medios e identificar stickers con audio de TODOS los mensajes del lote.
      // El registro persistente permite recuperar el audio aunque TAVIK se reinicie.
      for (const m of messages || []) {
        if (m?.message && m?.key?.remoteJid) {
          cacheMediaMessage(m)
          try { rememberSoundSticker(m) } catch (error) {
            console.warn('[soundSticker] No se pudo registrar el sticker recibido:', error.message || error)
          }
        }
      }

      const msg = messages?.[0]
      if (!msg?.message || !msg.key?.remoteJid) return

      const jid = msg.key.remoteJid
      const texto = extractText(msg.message)
      const args = texto.trim().split(/\s+/)
      const rawCmd = args[0] || ''
      // Tildes / mayúsculas → forma canónica (/casarse, /menu…)
      const cmd = rawCmd.startsWith('/')
        ? '/' + normalizeCmd(rawCmd.slice(1))
        : normalizeCmd(rawCmd)
      const user = senderJid(msg)

      const ownerHere = isOwner(msg, config.isOwnerNumber)

      // Privado desactivado
      if (!jid.endsWith('@g.us') && !config.PRIVATE_COMMANDS && !ownerHere) {
        return
      }


      // Grupos: por defecto APAGADO. Solo responde si está en enabledGroups.
      // El dueño siempre puede usar comandos (p. ej. /boton).
      // Nadie más recibe ni siquiera un aviso — silencio total.
      if (jid.endsWith('@g.us') && !config.enabledGroups.has(jid) && !ownerHere) {
        return
      }

      // Moderación (filtro + anti-spam) — antes de comandos
      if (jid.endsWith('@g.us') && !ownerHere) {
        const consumed = await processModeration(msg, sock, jid)
        if (consumed) return
      }

      // Comandos de moderación
      if (await handleModerationCommands(cmd, msg, sock, jid, args)) return

      // ---- Siempre activos (audio↔sticker) vs comandos (/s, /as) ----
      //
      // DOS RUTAS SEPARADAS (no se contradicen):
      //  • Comandos escritos (/s, /s-a, /as…): pueden usar ÚLTIMO medio del chat.
      //  • Siempre activos (sin /comando): SOLO si hay gesto Responder al mensaje
      //    concreto (stanzaId / quotedMessage). Nunca "último audio del chat".
      //
      if (!cmd.startsWith('/')) {
        try {
          const inner = unwrapMessage(msg.message) || msg.message
          const isStickerMsg = isStickerInner(inner)
          const isAudioMsg = isAudioInner(inner)
          // Hace falta el gesto Responder (contextInfo / stanzaId)
          if ((isStickerMsg || isAudioMsg) && isReplyMessage(msg)) {
            // Strict: sin fallback a lastMedia
            const { target, quotedInner, sid } = resolveQuotedMediaStrict(msg, jid)
            if (target && quotedInner) {
              const qi = quotedInner
              const quotedIsSticker = isStickerInner(qi)
              const quotedIsAudio = isAudioInner(qi)
              if ((isStickerMsg && quotedIsAudio) || (isAudioMsg && quotedIsSticker)) {
                const limit = checkLimit(jid)
                if (!limit.ok) {
                  await sock.sendMessage(jid, { text: config.t('limit_reached', { left: limit.left }) }, { quoted: msg })
                  return
                }
                try {
                  await withProgress(sock, jid, msg, 'Combinando sticker + audio…', async (setProgress) => {
                    setProgress(15)
                    let stickerBuf, audioBuf
                    if (isStickerMsg && quotedIsAudio) {
                      stickerBuf = await downloadMediaSafe(sock, msg, inner)
                      setProgress(45)
                      audioBuf = await downloadMediaSafe(sock, target, qi)
                    } else {
                      audioBuf = await downloadMediaSafe(sock, msg, inner)
                      setProgress(45)
                      stickerBuf = await downloadMediaSafe(sock, target, qi)
                    }
                    setProgress(65)
                    if (!stickerBuf || stickerBuf.length < 50) throw new Error('No se pudo obtener el sticker.')
                    if (!audioBuf || audioBuf.length < 50) throw new Error('No se pudo obtener el audio.')
                    setProgress(80)
                    await combineStickerAndAudio(sock, jid, stickerBuf, audioBuf, { quoted: msg })
                    setProgress(99)
                  }, 22000)
                  markCooldown(user, 'sticker')
                  await react(sock, msg, '✅')
                } catch (asErr) {
                  console.error('[as-auto]', asErr?.message || asErr, 'sid=', sid)
                  await react(sock, msg, '❌')
                  await sock.sendMessage(jid, {
                    text: 'No pude combinar sticker + audio.\n' +
                      (asErr?.message || '') +
                      '\n\nAsegúrate de *Responder* al audio/sticker original, o usa */as*.'
                  }, { quoted: msg })
                }
                return
              }
            }
          }
        } catch (asErr) {
          console.warn('[as-auto outer]', asErr?.message || asErr)
        }
      }

      // Cooldown: owner exento salvo /ownercd on.
      // En modo 3-4 también bloquea si el chat está ocupado (procesando otro comando).
      const isStickerCmd = ['/s', '/sticker', '/stk', '/st', '/vrit', '/texto', '/wy-st', '/wyst', '/s-a', '/sa', '/s-audio', '/stickeraudio', '/steal', '/robar', '/stimg', '/stmp4', '/st2mp4', '/toimg', '/cut', '/qr', '/as'].includes(cmd)
      const forceOwnerCd = Boolean(global.__tavikOwnerCooldown)
      const subjectToCd = !ownerHere || forceOwnerCd
      if (cmd.startsWith('/') && subjectToCd) {
        const cdType = isStickerCmd ? 'sticker' : 'msg'
        const cd = checkCooldown(user, cdType)
        if (!cd.ok) {
          try { await react(sock, msg, '⏰') } catch (_) {}
          // Aviso con texto para que se note (antes solo emoji y parecía que no hacía nada)
          try {
            const waitText = config.t('cooldown_wait', {
              left: String(cd.left || 1),
              tipo: cd.tipo === 'procesando' ? 'procesando' : (cd.tipo || cdType)
            })
            await sock.sendMessage(jid, { text: waitText }, { quoted: msg })
          } catch (_) {}
          return
        }
        // Marcar YA al aceptar el comando (así el tiempo sí se respeta)
        markCooldown(user, cdType)
      }

      // Modo 3+: bot ocupado en este chat → ⏳ y encolar turno
      // Aplica a todos (incluido dueño) para no solapar trabajos pesados
      if (cmd.startsWith('/') && config.getCooldownConfig().sequential) {
        if (typeof isChatBusy === 'function' && isChatBusy(jid) && !isCurrentJobUser(jid, user)) {
          try { await react(sock, msg, '⏳') } catch (_) {}
          try {
            await sock.sendMessage(jid, {
              text: '⏳ Hay otro comando en proceso en este chat. Espera un momento…'
            }, { quoted: msg })
          } catch (_) {}
          enqueueChatJob(jid, { msg, user, cmd, texto, args, ownerHere })
          return
        }
      }

      // ---- Menús reestructurados ----
      if (cmd === '/menu' || cmd === '/help' || cmd === '/comandos' || cmd === '/menú') {
        await sock.sendMessage(jid, { text: await pythonMenu('main') }, { quoted: msg })
        return
      }

      if (cmd === '/menuglobal' || cmd === '/menu-global' || cmd === '/menúglobal' || cmd === '/globalmenu' || cmd === '/menug') {
        await sock.sendMessage(jid, { text: await pythonMenu('global') }, { quoted: msg })
        return
      }

      // Categorías nuevas + alias antiguos
      if (cmd === '/creacion' || cmd === '/creación' || cmd === '/stickers' || cmd === '/m-stickers' || cmd === '/m-sticker' || cmd === '/m-media') {
        await sock.sendMessage(jid, { text: await pythonMenu('category', 'stickers') }, { quoted: msg })
        return
      }
      if (cmd === '/descargas' || cmd === '/downloads' || cmd === '/download' || cmd === '/m-descargas' || cmd === '/m-dl') {
        await sock.sendMessage(jid, { text: await pythonMenu('category', 'descargas') }, { quoted: msg })
        return
      }
      if (cmd === '/herramientas' || cmd === '/utilidad' || cmd === '/m-utilidad' || cmd === '/m-util' || cmd === '/m-ayuda') {
        await sock.sendMessage(jid, { text: await pythonMenu('category', 'herramientas') }, { quoted: msg })
        return
      }
      if (cmd === '/vinculos' || cmd === '/vínculos' || cmd === '/relaciones' || cmd === '/m-relaciones' || cmd === '/m-relacion' || cmd === '/m-pareja') {
        await sock.sendMessage(jid, { text: await pythonMenu('category', 'vinculos') }, { quoted: msg })
        return
      }
      if (cmd === '/diversion' || cmd === '/diversión' || cmd === '/juegos' || cmd === '/m-juegos' || cmd === '/m-juego' || cmd === '/m-games') {
        await sock.sendMessage(jid, { text: await pythonMenu('category', 'diversion') }, { quoted: msg })
        return
      }
      if (cmd === '/comunidad' || cmd === '/grupo' || cmd === '/m-grupos' || cmd === '/m-grupo' || cmd === '/m-group') {
        await sock.sendMessage(jid, { text: await pythonMenu('category', 'comunidad') }, { quoted: msg })
        return
      }
      if (cmd === '/seguridad' || cmd === '/moderacion' || cmd === '/m-mod' || cmd === '/m-moderacion' || cmd === '/m-moderation') {
        await sock.sendMessage(jid, { text: await pythonMenu('category', 'seguridad') }, { quoted: msg })
        return
      }
      if (cmd === '/siempre' || cmd === '/siempreactivos' || cmd === '/activos' || cmd === '/always') {
        await sock.sendMessage(jid, { text: await pythonMenu('category', 'siempre') }, { quoted: msg })
        return
      }

      if (cmd === '/menuadmin' || cmd === '/menu-admin' || cmd === '/menúadmin' || cmd === '/adminmenu' || cmd === '/menua') {
        if (!isOwner(msg, config.isOwnerNumber)) {
          await sock.sendMessage(jid, { text: config.t('vip_only') }, { quoted: msg })
          return
        }
        await sock.sendMessage(jid, { text: buildAdminMenu() }, { quoted: msg })
        return
      }

      if (cmd === '/estado' || cmd === '/status' || cmd === '/onoff') {
        // Estado lo puede ver cualquiera (info pública del grupo)
        await sock.sendMessage(jid, { text: buildStatusMenu(jid) }, { quoted: msg })
        return
      }

      if (cmd === '/hola') {
        await sock.sendMessage(jid, {
          text: '¡Hola! 👋\nUsa */menu* para ver categorías o */menu-global* para la lista completa de comandos.'
        }, { quoted: msg })
        return
      }

      // Easter egg
      if (cmd === '/grok' || texto.toLowerCase() === 'gracias grok') {
        await sock.sendMessage(jid, {
          text: '✨ *Grok was here*\nConstruido con ayuda de Grok (xAI).\nSigue creando, cracks. 🚀'
        }, { quoted: msg })
        return
      }

      if (cmd === '/creador') {
        await sock.sendMessage(jid, {
          text: `👑 *Creador del bot*\nPack: ${config.packName}\nAutor pack: ${config.packAuthor || '—'}\n\n*${config.botDisplayName}* · v3.4.9`
        }, { quoted: msg })
        return
      }

      if (cmd === '/version' || cmd === '/ver' || cmd === '/changelog') {
        await sock.sendMessage(jid, {
          text: '📦 *' + config.botDisplayName + ' · v3.4.9*\n\n' +
            '🔔 *v3.4.9*\n' +
            '• /s y /s-a mucho más rápidos (seek + compression rápida)\n' +
            '• Más FPS (16/14/12) y audio de stickers reproducible\n' +
            '• Audio desde links (Pinterest, TikTok…) corregido\n' +
            '• /as y siempre activos audio↔sticker funcionando\n' +
            '• /s-a recortar — crop 1:1 con audio\n' +
            '• /news — novedades de esta versión\n\n' +
            'Ayuda: */ayuda <comando>* · */menu* · */news*'
        }, { quoted: msg })
        return
      }

      if (cmd === '/social' || cmd === '/red' || cmd === '/redes') {
        await sock.sendMessage(jid, {
          text: `📱*Red social*

• 𝙶𝚒𝚝𝚑𝚞𝚋: https://github.com/kaisznes
*𝚁𝚎𝚙𝚘𝚜𝚒𝚝𝚘𝚛𝚒𝚘:* github.com/kaisznes/Tavik-Bot`
        }, { quoted: msg })
        return
      }

      // Mini bot de ayuda
      if (await handleHelp(cmd, msg, sock, jid, args, texto)) return
      if (await handleFun(cmd, msg, sock, jid, args, texto)) return

      // ---- Traductor ----
      if (cmd === '/traducir' || cmd === '/tr') {
        const from = (args[1] || '').toLowerCase()
        const to = (args[2] || '').toLowerCase()
        const phrase = args.slice(3).join(' ').trim()
        if (!from || !to || !phrase) {
          await sock.sendMessage(jid, {
            text: 'Uso: /traducir <de> <a> <texto>\nEj: /traducir es en hola mundo\nEj: /tr en es hello'
          }, { quoted: msg })
          return
        }
        await react(sock, msg, '⏰')
        try {
          const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(phrase)}&langpair=${from}|${to}`
          const res = await fetch(url)
          const data = await res.json()
          const out = data?.responseData?.translatedText
          if (!out) throw new Error('Sin respuesta')
          await sock.sendMessage(jid, {
            text: `🌐 *${from} → ${to}*\n${phrase}\n\n→ *${out}*`
          }, { quoted: msg })
          await react(sock, msg, '✅')
        } catch (e) {
          await react(sock, msg, '❌')
          await sock.sendMessage(jid, { text: 'No pude traducir. Revisa códigos (es, en, pt, fr…).' }, { quoted: msg })
        }
        markCooldown(user, 'msg')
        return
      }

      // ---- Cooldown admin ----
      if (cmd === '/cooldown') {
        if (!ownerHere) {
          await sock.sendMessage(jid, { text: 'Solo el dueño.' }, { quoted: msg })
          return
        }
        const n = parseInt(args[1], 10)
        if (![1, 2, 3, 4].includes(n)) {
          const cd = config.getCooldownConfig()
          await sock.sendMessage(jid, {
            text: `*Cooldown actual:* ${cd.label}\n\nNiveles:\n1 · Rápido (casi sin espera)\n2 · Normal\n3 · Estricto (1 en 1)\n4 · Máximo (tiempos altos, configurables)\n\nUso: /cooldown 1|2|3|4\nEn modo 4: /cbsticker 25  /cdmsj 7`
          }, { quoted: msg })
          return
        }
        config.COOLDOWN_MODE = n
          config.saveSettings()
        const cd = config.getCooldownConfig()
        await sock.sendMessage(jid, { text: `Cooldown → *${cd.label}*` }, { quoted: msg })
        return
      }

      
      if (cmd === '/ownercd' || cmd === '/owner-cd' || cmd === '/testcd') {
        if (!isOwner(msg, config.isOwnerNumber)) {
          await sock.sendMessage(jid, { text: config.t('vip_only') }, { quoted: msg })
          return
        }
        const sub = (args[1] || '').toLowerCase()
        if (sub === 'on' || sub === '1' || sub === 'si' || sub === 'sí') {
          global.__tavikOwnerCooldown = true
          // Marcar cooldown ya para que el siguiente comando espere
          try { markCooldown(user, 'sticker'); markCooldown(user, 'msg') } catch (_) {}
          const cd = config.getCooldownConfig()
          await sock.sendMessage(jid, {
            text: '🧪 *Owner cooldown ON*\n' +
              'Ahora te aplican las mismas esperas que a los usuarios.\n' +
              'Modo actual: *' + cd.label + '*\n' +
              'Si no notas espera, sube a */cooldown 3* o */cooldown 4* (y /cbsticker 20).\n' +
              'El siguiente comando de sticker tendrá que esperar.'
          }, { quoted: msg })
        } else if (sub === 'off' || sub === '0' || sub === 'no') {
          global.__tavikOwnerCooldown = false
          await sock.sendMessage(jid, { text: '✅ *Owner cooldown OFF*\nVuelves a estar exento de cooldowns.' }, { quoted: msg })
        } else {
          const state = global.__tavikOwnerCooldown ? 'ON' : 'OFF'
          const cd = config.getCooldownConfig()
          await sock.sendMessage(jid, {
            text: 'Owner cooldown: *' + state + '*\n' +
              'Cooldown del bot: *' + cd.label + '*\n' +
              'Uso: /ownercd on | off\n' +
              'Con ON + /cooldown 3 o 4 notarás las esperas al crear stickers.'
          }, { quoted: msg })
        }
        return
      }

if (cmd === '/cbsticker' || cmd === '/cdsticker' || cmd === '/cdstickers') {
        if (!ownerHere) return
        const s = parseInt(args[1], 10)
        if (!s || s < 5 || s > 120) {
          await sock.sendMessage(jid, { text: `Actual: ${config.CD_STICKER_SEC}s\nUso: /cbsticker <5-120>` }, { quoted: msg })
          return
        }
        config.CD_STICKER_SEC = s
        config.COOLDOWN_MODE = 4
          config.saveSettings()
        await sock.sendMessage(jid, { text: `Cooldown stickers: *${s}s* (modo 4)` }, { quoted: msg })
        return
      }

      if (cmd === '/cdmsj' || cmd === '/cdmsg') {
        if (!ownerHere) return
        const s = parseInt(args[1], 10)
        if (!s || s < 2 || s > 60) {
          await sock.sendMessage(jid, { text: `Actual: ${config.CD_MSG_SEC}s\nUso: /cdmsj <2-60>` }, { quoted: msg })
          return
        }
        config.CD_MSG_SEC = s
        config.COOLDOWN_MODE = 4
          config.saveSettings()
        await sock.sendMessage(jid, { text: `Cooldown mensajes: *${s}s* (modo 4)` }, { quoted: msg })
        return
      }

      // ---- /steal — robar sticker (incluye audio). Usa pack global por defecto ----
      if (cmd === '/steal' || cmd === '/robar') {
        await react(sock, msg, '⏰')
        try {
          const { target, quotedInner } = resolveQuotedMedia(msg, jid)
          if (!target || !quotedInner?.stickerMessage) {
            await react(sock, msg, '❌')
            await sock.sendMessage(jid, {
              text: 'Responde a un *sticker* con `/steal`\n(Opcional: `/steal Nombre` o `/steal Nombre | Autor`)\nSi no pones nombre usa el pack actual del bot.'
            }, { quoted: msg })
            return
          }

          const rawName = texto.replace(/^\/(steal|robar)\s*/i, '').trim()
          let packName = config.packName || 'TavikBot'
          let packAuthor = config.packAuthor || ''

          if (rawName) {
            if (rawName.includes('|')) {
              const parts = rawName.split('|').map(p => p.trim())
              if (parts[0]) packName = parts[0].slice(0, 32)
              if (parts[1]) packAuthor = parts[1].slice(0, 32)
            } else {
              packName = rawName.slice(0, 32)
            }
          }

          const buffer = await downloadMediaSafe(sock, target, quotedInner)
          const img = await getWebpmuxImage(limpiarEncabezadoWebp(buffer))
          const isAnim = Boolean(quotedInner.stickerMessage.isAnimated || img.anim)

          // Recuperar audio si es sticker con sonido
          let audioBuffer = null
          let audioSeconds = 1
          const msgId = target.key?.id
          if (msgId && soundStickerAudios.has(msgId)) {
            const cached = soundStickerAudios.get(msgId)
            audioBuffer = cached.buffer
            audioSeconds = cached.seconds || 1
          }
          if (!audioBuffer && msgId) {
            const remembered = findSoundStickerAudio(msgId)
            if (remembered?.mediaKey) {
              try {
                const stream = await downloadContentFromMessage(remembered, 'audio')
                const chunks = []
                for await (const chunk of stream) chunks.push(chunk)
                const recovered = Buffer.concat(chunks)
                if (recovered.length > 50) {
                  audioBuffer = recovered
                  audioSeconds = remembered.seconds || 1
                }
              } catch (err) {
                console.warn('[steal] No se pudo recuperar audio:', err.message || err)
              }
            }
          }

          const json = Buffer.from(JSON.stringify({
            'sticker-pack-id': 'Tavik-steal-' + Date.now().toString(36),
            'sticker-pack-name': packName,
            'sticker-pack-publisher': packAuthor,
            emojis: audioBuffer ? ['🔊'] : (isAnim ? ['🎞️'] : ['🎭'])
          }), 'utf8')

          const exif = Buffer.concat([EXIF_HEADER, json])
          exif.writeUInt32LE(json.length, 14)
          img.exif = exif

          const stolenSticker = await img.save(null)

          if (audioBuffer) {
            try {
              await sendSoundSticker(sock, jid, {
                sticker: stolenSticker,
                audio: audioBuffer,
                seconds: audioSeconds
              }, { quoted: msg })
            } catch (sendErr) {
              console.error('[steal] sound falló, fallback:', sendErr?.message || sendErr)
              await sock.sendMessage(jid, { sticker: stolenSticker }, { quoted: msg })
              await sock.sendMessage(jid, {
                audio: audioBuffer,
                mimetype: 'audio/ogg; codecs=opus',
                ptt: true,
                seconds: Math.max(1, Math.round(audioSeconds))
              }, { quoted: msg })
            }
          } else {
            await sock.sendMessage(jid, { sticker: stolenSticker }, { quoted: msg })
          }
          markCooldown(user, 'sticker')
          await react(sock, msg, '✅')
        } catch (e) {
          await react(sock, msg, '❌')
          await sock.sendMessage(jid, {
            text: 'Error /steal: ' + (e.message || '')
          }, { quoted: msg })
        }
        return
      }


      // /bot on | /bot off  (también acepta /boton y /botoff por compatibilidad)
      if (cmd === '/bot' || cmd === '/boton' || cmd === '/botoff') {
        if (!ownerHere) {
          await sock.sendMessage(jid, { text: 'Solo el dueño.' }, { quoted: msg })
          return
        }
        if (!jid.endsWith('@g.us')) {
          await sock.sendMessage(jid, { text: 'Usa este comando *dentro del grupo*.' }, { quoted: msg })
          return
        }
        const sub = (cmd === '/botoff') ? 'off'
          : (cmd === '/boton') ? 'on'
          : String(args[1] || '').toLowerCase()
        if (sub === 'off' || sub === 'apagado' || sub === '0') {
          config.enabledGroups.delete(jid)
          config.saveSettings()
          await sock.sendMessage(jid, { text: '🔴 Bot *desactivado* en este grupo.\n(`/bot on` para reactivar)' }, { quoted: msg })
          return
        }
        if (sub === 'on' || sub === 'activado' || sub === '1') {
          config.enabledGroups.add(jid)
          config.saveSettings()
          await sock.sendMessage(jid, { text: '🟢 Bot *activado* en este grupo.\n_En grupos nuevos el bot viene apagado por defecto._' }, { quoted: msg })
          return
        }
        await sock.sendMessage(jid, {
          text: 'Uso:\n• `/bot on` — activar en este grupo\n• `/bot off` — desactivar en este grupo'
        }, { quoted: msg })
        return
      }

      if (cmd === '/grupos') {
        if (!ownerHere) {
          await sock.sendMessage(jid, { text: 'Solo el dueño.' }, { quoted: msg })
          return
        }
        const list = [...config.enabledGroups]
        if (!list.length) {
          await sock.sendMessage(jid, {
            text: '📭 No hay grupos *activados*.\nEl bot está apagado en todos por defecto.\nEntra a un grupo y usa */bot on*.'
          }, { quoted: msg })
          return
        }
        const lines = []
        for (let i = 0; i < list.length; i++) {
          const g = list[i]
          let name = g
          try {
            const meta = await sock.groupMetadata(g)
            name = meta?.subject || g
          } catch (_) {}
          lines.push(`${i + 1}. *${name}*`)
        }
        await sock.sendMessage(jid, {
          text: `*Grupos con bot ON (${list.length})*\n` + lines.join('\n')
        }, { quoted: msg })
        return
      }

      if (cmd === '/privado') {
        if (!ownerHere) {
          return
        }
        
        const modo = (args[1] || '').toLowerCase()
        if (modo === 'on') {
          config.PRIVATE_COMMANDS = true
          config.saveSettings()
          await sock.sendMessage(jid, { text: 'Privado: *ON* (comandos permitidos)' }, { quoted: msg })
        } else if (modo === 'off') {
          config.PRIVATE_COMMANDS = false
          config.saveSettings()
          await sock.sendMessage(jid, { text: 'Privado: *OFF* (solo el dueño en DM)' }, { quoted: msg })
        } else {
          await sock.sendMessage(jid, {
            text: `Privado ahora: *${config.PRIVATE_COMMANDS ? 'ON' : 'OFF'}*\nUso: /privado on|off`
          }, { quoted: msg })
        }
        return
      }

      // Módulos
      if (await handleDeveloper(cmd, msg, sock, jid, args, texto)) return
      if (await handleVip(cmd, msg, sock, jid, args, texto)) return
      if (await handleGroups(cmd, msg, sock, jid, args)) return
      // ---- Confirmación de vinculación / cambio de número (antes de relaciones) ----
      if (pendingPhoneAction && (cmd === '/aceptar' || cmd === '/cancelar' || cmd === '/rechazar')) {
        const act = pendingPhoneAction
        if (Date.now() > (act.expires || 0)) {
          pendingPhoneAction = null
          await sock.sendMessage(jid, { text: 'La solicitud de vinculación expiró. Usa /setphone o /codigo de nuevo.' }, { quoted: msg })
          return
        }
        if (act.owner && user && String(act.owner).split('@')[0] !== String(user).split('@')[0] && !ownerHere) {
          return
        }
        if (cmd === '/cancelar' || cmd === '/rechazar') {
          pendingPhoneAction = null
          await sock.sendMessage(jid, { text: '❌ Vinculación cancelada. No se cambió nada.' }, { quoted: msg })
          return
        }
        // /aceptar [codigo|qr]
        const methodArg = (args[1] || act.method || 'codigo').toLowerCase()
        const preferQr = methodArg === 'qr' || methodArg === '2'
        global.__tavikPreferQr = preferQr
        savePreferQrFlag(preferQr)
        config.PHONE_NUMBER = act.phone
        config.saveSettings()
        pendingPhoneAction = null
        // Guardar chat del dueño por si más adelante se puede notificar el código
        try {
          fs.writeFileSync(
            path.join(__dirname, 'auth_notify_jid.txt'),
            String(jid || ''),
            'utf8'
          )
        } catch (_) {}
        await sock.sendMessage(jid, {
          text: '✅ *Vinculación aceptada*\n' +
            'Número: *' + act.phone + '*\n' +
            'Método: *' + (preferQr ? 'QR en Termux' : 'código numérico') + '*\n\n' +
            'El bot se reiniciará ahora.\n' +
            'Abre *Termux* y espera el ' + (preferQr ? 'QR' : 'código de 8 dígitos') + '.\n' +
            'Luego: WhatsApp → Dispositivos vinculados → ' +
            (preferQr ? 'vincular dispositivo (escanear QR)' : 'vincular con número de teléfono') + '.\n\n' +
            '⚠️ *Importante:* mientras no esté vinculado, el bot *no puede* mandar el código/QR por WhatsApp (no hay sesión). Míralo en Termux.\n' +
            'Si pediste QR y en Termux sale un *código numérico*, úsalo igual (WhatsApp a veces fuerza ese método).'
        }, { quoted: msg })
        setTimeout(() => {
          try {
            const authDir = path.join(__dirname, 'auth_info')
            if (fs.existsSync(authDir)) fs.rmSync(authDir, { recursive: true, force: true })
          } catch (_) {}
          try { process.stdout.write('\x1Bc') } catch (_) {}
          console.log(colorText('==> Reiniciando para vinculacion...', 'cyan'))
          process.exit(0)
        }, 1500)
        return
      }

      if (await handleRelationships(cmd, msg, sock, jid)) return
      if (await handleGames(cmd, msg, sock, jid, args, texto)) return

      // ---- Admin ----
      if (cmd === '/stname') {
        if (!isOwner(msg, config.isOwnerNumber)) {
          await sock.sendMessage(jid, { text: config.t('vip_only') }, { quoted: msg })
          return
        }
        // /stname "Pack" "Autor"  ·  /stname Pack | Autor  ·  /stname Pack Autor
        let resto = texto.replace(/^\/stname\s*/i, '').trim()

        if (!resto) {
          await sock.sendMessage(jid, {
            text: `Pack: *${config.packName}*\nAutor: *${config.packAuthor || '—'}*\n\n` +
              'Uso (recomendado con comillas):\n' +
              '• `/stname "Tavik Bot" "Stickers"`\n' +
              '• `/stname Tavik Bot | Stickers`\n' +
              '• `/stname Nombre | Autor`'
          }, { quoted: msg })
          return
        }
        let packPart = ''
        let authorPart = ''

        // 1) Comillas: /stname "Pack name" "Author name"
        const quoted = []
        const reQuote = /"([^"]*)"|'([^']*)'/g
        let m
        while ((m = reQuote.exec(resto)) !== null) {
          quoted.push((m[1] !== undefined ? m[1] : m[2]).trim())
        }
        if (quoted.length >= 2) {
          packPart = quoted[0]
          authorPart = quoted[1]
        } else if (quoted.length === 1) {
          packPart = quoted[0]
          // resto sin la comilla como posible autor
          const without = resto.replace(/"([^"]*)"|'([^']*)'/, '').trim()
          if (without) authorPart = without.replace(/^[|]+|[|]+$/g, '').trim()
        } else if (resto.includes('|')) {
          // 2) Separador |
          const partes = resto.split('|').map(p => p.trim())
          packPart = partes[0] || ''
          authorPart = partes.slice(1).join(' | ').trim()
        } else {
          // 3) Primer palabra = pack, resto = autor (legacy)
          const sp = resto.split(/\s+/)
          if (sp.length >= 2) {
            packPart = sp[0]
            authorPart = sp.slice(1).join(' ')
          } else {
            packPart = resto
          }
        }

        // Quitar comillas residuales
        packPart = String(packPart || '').replace(/^["']|["']$/g, '').trim()
        authorPart = String(authorPart || '').replace(/^["']|["']$/g, '').trim()

        if (packPart) config.packName = packPart.slice(0, 64)
        if (authorPart) config.packAuthor = authorPart.slice(0, 64)
        config.saveSettings()
        await sock.sendMessage(jid, {
          text: `Pack actualizado\n*${config.packName}* · ${config.packAuthor || '(sin autor)'}`
        }, { quoted: msg })
        return
      }

      // Cambiar nombre visible del bot en menús y mensajes (WhatsApp)
      if (cmd === '/name-bot' || cmd === '/namebot' || cmd === '/botname') {
        if (!isOwner(msg, config.isOwnerNumber)) {
          await sock.sendMessage(jid, { text: config.t('vip_only') }, { quoted: msg })
          return
        }
        const nuevo = texto.replace(/^\/(name-bot|namebot|botname)\s*/i, '').trim()
        if (!nuevo) {
          await sock.sendMessage(jid, {
            text: `Nombre visible actual: *${config.botDisplayName}*\n\nUso: /name-bot <nuevo nombre>\nEjemplo: /name-bot SAC stickers`
          }, { quoted: msg })
          return
        }
        config.botDisplayName = nuevo
        config.saveSettings()
        await sock.sendMessage(jid, {
          text: `Nombre visible actualizado a:\n*${config.botDisplayName}*\n\nAparecerá en menús y mensajes del bot.`
        }, { quoted: msg })
        return
      }

      // Cambiar número del bot (solo dueño; requiere re-vincular sesión después)
      if (cmd === '/setphone') {
        if (!isOwner(msg, config.isOwnerNumber)) {
          await sock.sendMessage(jid, { text: config.t('vip_only') }, { quoted: msg })
          return
        }
        const num = texto.replace(/^\/setphone\s*/i, '').replace(/\D/g, '')
        if (!num || num.length < 8) {
          await sock.sendMessage(jid, {
            text: 'Uso: */setphone* <código+número>\nEj: /setphone 19995550123\n\nActual: *' + (config.PHONE_NUMBER || '—') + '*\nTambién: */codigo* para pedir código del número actual.'
          }, { quoted: msg })
          return
        }
        pendingPhoneAction = {
          type: 'change',
          phone: num,
          method: null,
          owner: user,
          expires: Date.now() + 120000
        }
        await sock.sendMessage(jid, {
          text: '📱 *Cambiar número del bot*\n\n' +
            'Nuevo número: *' + num + '*\n' +
            'Número actual: *' + (config.PHONE_NUMBER || '—') + '*\n\n' +
            '⚠️ Al aceptar, el bot se desvinculará de este WhatsApp y pedirá vincular el *nuevo* número.\n' +
            'Si es una broma, tendrás que volver a vincular el número anterior desde Termux.\n\n' +
            'Elige método:\n' +
            '• */aceptar codigo* — código de emparejamiento\n' +
            '• */aceptar qr* — código QR\n' +
            '• */cancelar* — no cambiar nada\n\n' +
            '_Expira en 2 minutos._'
        }, { quoted: msg })
        return
      }

      // ---- /codigo — pedir vinculación del número actual ----
      if (cmd === '/codigo' || cmd === '/pairing' || cmd === '/vincular') {
        if (!isOwner(msg, config.isOwnerNumber)) {
          await sock.sendMessage(jid, { text: config.t('vip_only') }, { quoted: msg })
          return
        }
        const phone = String(config.PHONE_NUMBER || '').replace(/\D/g, '')
        if (!phone) {
          await sock.sendMessage(jid, { text: 'No hay número configurado. Usa */setphone <número>* primero.' }, { quoted: msg })
          return
        }
        pendingPhoneAction = {
          type: 'recode',
          phone,
          method: null,
          owner: user,
          expires: Date.now() + 120000
        }
        await sock.sendMessage(jid, {
          text: '🔐 *Código de vinculación*\n\n' +
            'Número vinculado: *' + phone + '*\n\n' +
            '¿Deseas pedir un código nuevo para este número?\n' +
            'El bot se reiniciará y mostrará el código/QR en Termux.\n\n' +
            '• */aceptar codigo* — código numérico\n' +
            '• */aceptar qr* — código QR\n' +
            '• */cancelar* — no hacer nada\n\n' +
            '_Expira en 2 minutos._'
        }, { quoted: msg })
        return
      }

      if (cmd === '/duracion' || cmd === '/s-duracion' || cmd === '/cmb-dur') {
        if (cmd === '/duracion' && !args[1]) {
          await sock.sendMessage(jid, {
            text: `Duración actual: *${config.STICKER_DURATION}s* (máx ${config.STICKER_DURATION_MAX})\n\nPara cambiar: /s-duracion <segundos>`
          }, { quoted: msg })
          return
        }
        if (!isOwner(msg, config.isOwnerNumber)) {
          await sock.sendMessage(jid, { text: 'Solo admin.' }, { quoted: msg })
          return
        }
        const seg = parseFloat(args[1])
        if (isNaN(seg) || seg < 1 || seg > config.STICKER_DURATION_MAX) {
          await sock.sendMessage(jid, {
            text: `Uso: /s-duracion <segundos>\nRango: 1–${config.STICKER_DURATION_MAX}\nActual: *${config.STICKER_DURATION}s*`
          }, { quoted: msg })
          return
        }
        config.STICKER_DURATION = Math.min(config.STICKER_DURATION_MAX, Math.max(1, seg))
        config.saveSettings()
        await sock.sendMessage(jid, { text: `Duración de stickers: *${config.STICKER_DURATION}s*` }, { quoted: msg })
        return
      }

      if (cmd === '/limite') {
        if (!isOwner(msg, config.isOwnerNumber)) {
          await sock.sendMessage(jid, { text: 'Solo admin.' }, { quoted: msg })
          return
        }
        const modo = (args[1] || '').toLowerCase()
        if (modo === 'on') {
          config.LIMIT_ENABLED = true
          config.saveSettings()
          await sock.sendMessage(jid, { text: 'Límite *activado*.' }, { quoted: msg })
        } else if (modo === 'off') {
          config.LIMIT_ENABLED = false
          config.saveSettings()
          await sock.sendMessage(jid, { text: 'Límite *desactivado*.' }, { quoted: msg })
        } else {
          await sock.sendMessage(jid, {
            text: `Límite: *${config.LIMIT_ENABLED ? 'ON' : 'OFF'}*\nUso: /limite on | off`
          }, { quoted: msg })
        }
        return
      }

      if (cmd === '/setaviso') {
        if (!isOwner(msg, config.isOwnerNumber)) {
          await sock.sendMessage(jid, { text: 'Solo el dueño.' }, { quoted: msg })
          return
        }
        const dest = (args[1] || '').trim()
        if (!dest) {
          await sock.sendMessage(jid, {
            text: `Aviso actual: *${config.ANNOUNCE_JID || '(desactivado)'}*\n\nUso:\n/setaviso ${jid}\n/setaviso off`
          }, { quoted: msg })
          return
        }
        if (dest === 'off' || dest === '0') {
          config.ANNOUNCE_JID = ''
          config.saveSettings()
          await sock.sendMessage(jid, { text: 'Avisos desactivados.' }, { quoted: msg })
        } else {
          config.ANNOUNCE_JID = dest.includes('@') ? dest : `${dest}@s.whatsapp.net`
          config.saveSettings()
          await sock.sendMessage(jid, {
            text: `Avisos activados en:\n*${config.ANNOUNCE_JID}*\n\nTip: en este chat use:\n/setaviso ${jid}`
          }, { quoted: msg })
        }
        return
      }

      // ---- Stickers de texto: /wy-st (Write Your Sticker) ----
      if (cmd === '/vrit' || cmd === '/texto') {
        const content = args.slice(1).join(' ').trim()
        if (!content) {
          await sock.sendMessage(jid, {
            text: 'Escribe el texto después del comando.\nEjemplo: */vrit Hola mundo*\n\nFondo blanco · texto negro (estilo 67:0 / DejaVu Mono).'
          }, { quoted: msg })
          return
        }
        try {
          await withProgress(sock, jid, msg, 'Creando sticker…', async (setProgress, isCancelled) => {
            setProgress(20)
            const raw = await createWhiteTextSticker(content)
            if (isCancelled()) throw new CancelError()
            setProgress(70)
            // Pack-id único para que no se auto-agregue tan fácil al paquete de stickers
            const sticker = await agregarExifText(raw)
            if (isCancelled()) throw new CancelError()
            setProgress(90)
            await sock.sendMessage(jid, { sticker }, { quoted: msg })
          }, 2500)
          await react(sock, msg, '✅')
        } catch (e) {
          if (e?.cancelled || e?.name === 'CancelError') {
            await react(sock, msg, '🛑')
            return
          }
          await react(sock, msg, '❌')
          await sock.sendMessage(jid, { text: 'Error sticker texto: ' + (e.message || '') }, { quoted: msg })
        }
        return
      }

      // ---- /qr — código QR útil (WiFi, enlaces, texto) ----
      if (cmd === '/qr') {
        const content = args.slice(1).join(' ').trim()
        if (!content) {
          await sock.sendMessage(jid, {
            text: 'Uso: */qr <texto o enlace>*\n\nEjemplos:\n• /qr https://wa.me/\n• /qr WIFI:S:MiRed;T:WPA;P:clave123;;\n• /qr Hola, soy un QR'
          }, { quoted: msg })
          return
        }
        try {
          await withProgress(sock, jid, msg, 'Generando QR…', async (setProgress) => {
            setProgress(15)
            const encoded = encodeURIComponent(content.slice(0, 800))
            const url = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&margin=12&data=${encoded}`
            setProgress(35)
            const res = await new Promise((resolve, reject) => {
              const https = require('https')
              https.get(url, (r) => {
                const chunks = []
                r.on('data', c => chunks.push(c))
                r.on('end', () => resolve(Buffer.concat(chunks)))
                r.on('error', reject)
              }).on('error', reject)
            })
            if (!res || res.length < 100) throw new Error('No se pudo generar el QR')
            setProgress(60)
            const stickerBuffer = await crearSticker(res, false)
            setProgress(85)
            const finalSticker = await agregarExif(stickerBuffer, false)
            setProgress(95)
            await sock.sendMessage(jid, { sticker: finalSticker }, { quoted: msg })
            markCooldown(user, 'sticker')
          }, 4000)
          await react(sock, msg, '✅')
        } catch (e) {
          await react(sock, msg, '❌')
          await sock.sendMessage(jid, { text: 'Error /qr: ' + (e.message || '') }, { quoted: msg })
        }
        return
      }

      // ---- /revelar — abrir imagen/audio de una sola vista ----
      if (cmd === '/revelar' || cmd === '/reveal' || cmd === '/ver') {
        await react(sock, msg, '⏰')
        try {
          const checkViewOnce = (raw) => {
            if (!raw) return false
            const m = raw.message || raw
            return !!(
              m.viewOnceMessage ||
              m.viewOnceMessageV2 ||
              m.viewOnceMessageV2Extension ||
              m.ephemeralMessage?.message?.viewOnceMessage ||
              m.ephemeralMessage?.message?.viewOnceMessageV2
            )
          }

          const peel = (raw) => {
            let curr = raw
            for (let i = 0; i < 10 && curr; i++) {
              if (curr.ephemeralMessage?.message) curr = curr.ephemeralMessage.message
              else if (curr.viewOnceMessage?.message) curr = curr.viewOnceMessage.message
              else if (curr.viewOnceMessageV2?.message) curr = curr.viewOnceMessageV2.message
              else if (curr.viewOnceMessageV2Extension?.message) curr = curr.viewOnceMessageV2Extension.message
              else if (curr.documentWithCaptionMessage?.message) curr = curr.documentWithCaptionMessage.message
              else break
            }
            return curr
          }

          const ctx =
            msg.message?.extendedTextMessage?.contextInfo ||
            msg.message?.imageMessage?.contextInfo ||
            msg.message?.videoMessage?.contextInfo ||
            null

          let quotedRaw = ctx?.quotedMessage || null
          let quotedInner = null
          let target = null
          let wasViewOnce = false

          if (quotedRaw) {
            wasViewOnce = checkViewOnce(quotedRaw)
            quotedInner = peel(quotedRaw)
            target = {
              key: {
                remoteJid: msg.key.remoteJid,
                id: ctx.stanzaId,
                fromMe: false,
                participant: ctx.participant || msg.key.participant
              },
              message: quotedInner
            }
          } else {
            const extracted = extractMediaTarget(msg)
            if (extracted.target && extracted.quotedInner) {
              target = extracted.target
              quotedInner = extracted.quotedInner
              wasViewOnce = true
            }
          }

          // Preferir el mensaje original de la caché (tiene mediaKey completo)
          const sid = ctx?.stanzaId || target?.key?.id
          if (sid) {
            const cached = getCachedMedia(jid, sid)
            if (cached) {
              wasViewOnce = wasViewOnce || checkViewOnce(cached.message)
              quotedInner = peel(cached.message) || unwrapMessage(cached.message) || cached.message
              target = cached
            }
          }

          if (!target || !quotedInner) {
            await react(sock, msg, '❌')
            await sock.sendMessage(jid, {
              text: 'Responde a una *imagen, video o audio de una sola vista* con /revelar\nEl bot intenta revelarla aunque ya la hayas abierto (mejor si responde antes de abrir).'
            }, { quoted: msg })
            return
          }

          const isImage = Boolean(quotedInner.imageMessage)
          const isVideo = Boolean(quotedInner.videoMessage)
          const isAudio = Boolean(quotedInner.audioMessage)

          if (!isImage && !isVideo && !isAudio) {
            await react(sock, msg, '❌')
            await sock.sendMessage(jid, {
              text: 'El mensaje citado no es imagen, video ni audio.\nResponde a uno de *una sola vista* con /revelar'
            }, { quoted: msg })
            return
          }

          const buffer = await downloadMediaSafe(sock, target, quotedInner)
          if (!buffer || buffer.length < 50) {
            throw new Error('No se pudo descargar el contenido (puede haber expirado).')
          }

          if (isImage) {
            await sock.sendMessage(jid, {
              image: buffer,
              caption: wasViewOnce ? '🔓 Imagen de una sola vista revelada' : 'Imagen revelada'
            }, { quoted: msg })
          } else if (isVideo) {
            await sock.sendMessage(jid, {
              video: buffer,
              caption: wasViewOnce ? '🔓 Video de una sola vista revelado' : 'Video revelado'
            }, { quoted: msg })
          } else if (isAudio) {
            await sock.sendMessage(jid, {
              audio: buffer,
              mimetype: quotedInner.audioMessage?.mimetype || 'audio/ogg; codecs=opus',
              ptt: Boolean(quotedInner.audioMessage?.ptt)
            }, { quoted: msg })
            await sock.sendMessage(jid, {
              text: wasViewOnce ? '🔓 Audio de una sola vista revelado' : 'Audio revelado'
            }, { quoted: msg })
          }

          markCooldown(user, 'msg')
          await react(sock, msg, '✅')
        } catch (e) {
          console.error('Error /revelar:', e)
          await react(sock, msg, '❌')
          await sock.sendMessage(jid, {
            text: 'No pude revelar ese mensaje.\n' + (e.message || '') +
              '\nAsegúrate de *responder* al mensaje de una sola vista antes de que expire.'
          }, { quoted: msg })
        }
        return
      }

      // ---- /cut ---- 
      if (cmd === '/cut') {
        try {
          let { target, quotedInner } = resolveQuotedMedia(msg, jid)
          if (!target || !quotedInner) {
            await react(sock, msg, '❌')
            await sock.sendMessage(jid, {
              text: 'Responde a una *imagen*, *video* o *archivo* (documento) con /cut\n' +
                    'También puedes enviar el media con `/cut` en el caption.'
            }, { quoted: msg })
            return
          }

          const doc = quotedInner.documentMessage
          const isVideo = Boolean(
            quotedInner.videoMessage ||
            isDocVideo(doc)
          )
          const isImage = Boolean(
            quotedInner.imageMessage ||
            quotedInner.stickerMessage ||
            isDocImage(doc)
          )
          if (!isVideo && !isImage) {
            await react(sock, msg, '❌')
            await sock.sendMessage(jid, {
              text: 'Ese archivo no parece imagen o video.\nUsa una imagen, video o documento de imagen/video.'
            }, { quoted: msg })
            return
          }

          await withProgress(sock, jid, msg, 'Creando recorte 1:1…', async (setProgress) => {
            setProgress(20)
            const buffer = await downloadMediaSafe(sock, target, quotedInner)
            setProgress(50)

            const out = await recortarCuadrado(buffer, isVideo)
            setProgress(85)

            if (isVideo) {
              await sock.sendMessage(jid, { video: out, caption: 'Recorte 1:1' }, { quoted: msg })
            } else {
              await sock.sendMessage(jid, { image: out, caption: 'Recorte 1:1' }, { quoted: msg })
            }
          }, isVideo ? 7000 : 3500)

          markCooldown(user, 'msg')
          await react(sock, msg, '✅')
        } catch (e) {
          await react(sock, msg, '❌')
          await sock.sendMessage(jid, { text: 'Error /cut: ' + (e.message || '') }, { quoted: msg })
        }
        return
      }


      // ---- /stimg ----
      if (cmd === '/stimg' || cmd === '/toimg' || cmd === '/st2img') {
        await react(sock, msg, '⏰')
        try {
          let { target, quotedInner } = resolveQuotedMedia(msg, jid)
          if (!target || !quotedInner?.stickerMessage) {
            // Fallback: último medio del chat si es sticker
            const last = getLastMedia(jid)
            if (last) {
              const li = unwrapMessage(last.message) || last.message
              if (li?.stickerMessage) {
                target = last
                quotedInner = li
              }
            }
          }
          if (!target || !quotedInner?.stickerMessage) {
            await react(sock, msg, '❌')
            await sock.sendMessage(jid, {
              text: 'Responde a un *sticker* con /stimg\n(También: /toimg · /st2img)'
            }, { quoted: msg })
            return
          }
          const buffer = await downloadMediaSafe(sock, target, quotedInner)
          if (!buffer || buffer.length < 50) {
            throw new Error('No se pudo descargar el sticker (vacío o expirado).')
          }
          const png = await stickerToImage(buffer)
          await sock.sendMessage(jid, { image: png, caption: '🖼️ Sticker → imagen PNG' }, { quoted: msg })
          await react(sock, msg, '✅')
        } catch (e) {
          await react(sock, msg, '❌')
          await sock.sendMessage(jid, {
            text: '❌ Error /stimg: ' + (e.message || 'No se pudo convertir el sticker.') +
                  '\n\nPrueba responder al sticker original o revisa dwebp/ffmpeg en Termux.'
          }, { quoted: msg })
        }
        return
      }

      // ---- /stmp4 ----
      if (cmd === '/stmp4' || cmd === '/st2mp4' || cmd === '/stickervideo') {
        try {
          let { target, quotedInner } = resolveQuotedMedia(msg, jid)
          if (!target || !quotedInner?.stickerMessage) {
            // Intentar último medio si es sticker
            const last = getLastMedia(jid)
            if (last) {
              const li = unwrapMessage(last.message) || last.message
              if (li?.stickerMessage) {
                target = last
                quotedInner = li
              }
            }
          }
          if (!target || !quotedInner?.stickerMessage) {
            await sock.sendMessage(jid, {
              text: 'Responde a un *sticker* con /stmp4\n' +
                    '(También: /st2mp4 · /stickervideo)'
            }, { quoted: msg })
            return
          }
          await withProgress(sock, jid, msg, 'Convirtiendo sticker → MP4…', async (setProgress) => {
            setProgress(12)
            const buffer = await downloadMediaSafe(sock, target, quotedInner)
            if (!buffer || buffer.length < 50) throw new Error('No se pudo descargar el sticker.')
            setProgress(30)
            let audioBuffer = null
            const msgId = target.key?.id
            if (msgId && soundStickerAudios.has(msgId)) {
              audioBuffer = soundStickerAudios.get(msgId).buffer
            }
            if (!audioBuffer && msgId) {
              const rememberedAudio = findSoundStickerAudio(msgId)
              if (rememberedAudio?.mediaKey) {
                try {
                  const stream = await downloadContentFromMessage(rememberedAudio, 'audio')
                  const chunks = []
                  for await (const chunk of stream) chunks.push(chunk)
                  const recovered = Buffer.concat(chunks)
                  if (recovered.length > 50) audioBuffer = recovered
                } catch (error) {
                  console.warn('[stmp4] No se pudo recuperar el audio del sticker:', error.message || error)
                }
              }
            }
            setProgress(45)
            let mp4 = null
            let usedFallback = false
            try {
              mp4 = await stickerToMp4(buffer, audioBuffer)
            } catch (e1) {
              usedFallback = true
              setProgress(55)
              const png = await stickerToImage(buffer)
              const entrada = tempPath('stf', '.png')
              const salida = tempPath('stfo', '.mp4')
              fs.writeFileSync(entrada, png)
              try {
                const args = [
                  '-y', '-hide_banner', '-loglevel', 'error',
                  '-loop', '1', '-i', entrada, '-t', audioBuffer ? '4' : '2'
                ]
                if (audioBuffer) {
                  const audioPath = tempPath('stfa', '.ogg')
                  fs.writeFileSync(audioPath, audioBuffer)
                  args.push('-i', audioPath)
                }
                args.push(
                  '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p',
                  '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
                  '-r', '10'
                )
                if (audioBuffer) {
                  args.push('-c:a', 'aac', '-b:a', '96k', '-shortest')
                } else {
                  args.push('-an')
                }
                args.push('-movflags', '+faststart', salida)
                await runFfmpeg(args, 45000)
                if (!fs.existsSync(salida) || fs.statSync(salida).size < 500) {
                  throw e1
                }
                mp4 = fs.readFileSync(salida)
              } finally {
                safeUnlink(entrada, salida)
              }
            }
            setProgress(90)
            await sock.sendMessage(jid, {
              video: mp4,
              caption: audioBuffer
                ? 'Sticker → MP4 (con audio)'
                : (usedFallback ? 'Sticker → MP4 (frame estático)' : 'Sticker → MP4'),
              mimetype: 'video/mp4'
            }, { quoted: msg })
            setProgress(99)
          }, 28000)
        } catch (e) {
          await sock.sendMessage(jid, { text: '❌ Error /stmp4: ' + (e.message || 'No se pudo convertir el sticker.') + '\n\nComprueba en Termux: ffmpeg -version' }, { quoted: msg })
        }
        return
      }

      // ---- Descargas por plataforma (reemplaza /vd) ----
      const dlPlatforms = {
        '/tk': { name: 'TikTok', hosts: ['tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'] },
        '/ig': { name: 'Instagram', hosts: ['instagram.com', 'instagr.am'] },
        '/fb': { name: 'Facebook', hosts: ['facebook.com', 'fb.watch', 'fb.com', 'fb.me'] },
        '/yt': { name: 'YouTube', hosts: ['youtube.com', 'youtu.be', 'youtube-nocookie.com'] },
        '/x':  { name: 'X/Twitter', hosts: ['x.com', 'twitter.com', 't.co'] },
        '/tw': { name: 'X/Twitter', hosts: ['x.com', 'twitter.com', 't.co'] },
        '/pin':{ name: 'Pinterest', hosts: ['pinterest.com', 'pin.it'] },
        '/dl': { name: 'genérico', hosts: null }
      }
      if (dlPlatforms[cmd]) {
        const plat = dlPlatforms[cmd]
        const urlMatch = texto.match(/https?:\/\/[^\s]+/i)
        if (!urlMatch) {
          await sock.sendMessage(jid, {
            text: `Uso: *${cmd}* <link>\nDescarga de ${plat.name}.\nTambién: /tk /ig /fb /yt /x /pin /dl`
          }, { quoted: msg })
          return
        }
        const url = urlMatch[0]
        if (plat.hosts) {
          try {
            const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '')
            const ok = plat.hosts.some(h => host === h || host.endsWith('.' + h))
            if (!ok) {
              await sock.sendMessage(jid, {
                text: `Este enlace no parece de *${plat.name}*.\nUsa el comando correcto (/tk /ig /fb /yt /x /pin) o */dl* para cualquier plataforma.`
              }, { quoted: msg })
              return
            }
          } catch (_) {}
        }
        try {
          await withProgress(sock, jid, msg, `Descargando ${plat.name}…`, async (setProgress) => {
            setProgress(10)
            const dl = await downloadFromUrl(url)
            setProgress(75)
            if (dl.buffer.length > 16 * 1024 * 1024) {
              throw new Error('Archivo >16MB.')
            }
            if (dl.isVideo) {
              await sock.sendMessage(jid, { video: dl.buffer, caption: config.t('vd_ok') }, { quoted: msg })
            } else {
              await sock.sendMessage(jid, { image: dl.buffer, caption: config.t('vd_ok') }, { quoted: msg })
            }
            setProgress(100)
          }, 20000)
        } catch (e) {
          await sock.sendMessage(jid, { text: e.message || config.t('vd_fail') }, { quoted: msg })
        }
        return
      }
      // Compatibilidad: /vd sigue funcionando como /dl
      if (cmd === '/vd') {
        const urlMatch = texto.match(/https?:\/\/[^\s]+/i)
        if (!urlMatch) {
          await sock.sendMessage(jid, {
            text: 'El comando */vd* se reemplazó.\nUsa:\n• /tk · /ig · /fb · /yt · /x · /pin\n• o */dl* <link> (genérico)'
          }, { quoted: msg })
          return
        }
        try {
          await withProgress(sock, jid, msg, 'Descargando…', async (setProgress) => {
            setProgress(10)
            const dl = await downloadFromUrl(urlMatch[0])
            setProgress(75)
            if (dl.buffer.length > 16 * 1024 * 1024) throw new Error('Archivo >16MB.')
            if (dl.isVideo) {
              await sock.sendMessage(jid, { video: dl.buffer, caption: config.t('vd_ok') }, { quoted: msg })
            } else {
              await sock.sendMessage(jid, { image: dl.buffer, caption: config.t('vd_ok') }, { quoted: msg })
            }
            setProgress(100)
          }, 20000)
        } catch (e) {
          await sock.sendMessage(jid, { text: e.message || config.t('vd_fail') }, { quoted: msg })
        }
        return
      }

      // ---- /s ----
      if (cmd === '/s' || cmd === '/sticker' || cmd === '/stk' || cmd === '/st') {
        const urlMatch = texto.match(/https?:\/\/[^\s]+/i)
        const limit = checkLimit(jid)
        if (!limit.ok) {
          await sock.sendMessage(jid, { text: config.t('limit_reached', { left: limit.left }) }, { quoted: msg })
          return
        }
        try {
          let estimatedMs = 6000
          let preAnimated = false
          if (urlMatch) {
            estimatedMs = 18000
          } else {
            const { target, quotedInner } = extractMediaTarget(msg)
            if (target && quotedInner) {
              preAnimated = Boolean(quotedInner.videoMessage || quotedInner.gifPlayback || isDocVideo(quotedInner.documentMessage))
              estimatedMs = preAnimated ? 22000 : 5000
            }
          }

          await withProgress(sock, jid, msg, 'Creando sticker…', async (setProgress, isCancelled) => {
            let buffer, isAnimated = false
            setProgress(8)
            if (urlMatch) {
              setProgress(15)
              const dl = await downloadFromUrl(urlMatch[0])
              if (isCancelled()) throw new CancelError()
              buffer = dl.buffer
              isAnimated = dl.isVideo
              setProgress(40)
            } else {
              let { target, quotedInner, replied, sid } = resolveQuotedMedia(msg, jid)

              // Si no hay media en el mensaje/respuesta, usar el último medio del chat
              if (!target || !quotedInner) {
                const last = getLastMedia(jid)
                if (last) {
                  target = last
                  quotedInner = unwrapMessage(last.message) || last.message
                }
              }

              if (!target || !quotedInner) {
                try {
                  console.error('[ /s ] sin medio. keys=', Object.keys(msg.message || {}))
                  console.error('[ /s ] replied=', replied, 'sid=', sid)
                } catch (_) {}
                throw new Error(
                  'No hay imagen/video.\n' +
                  '• *Responde* a una imagen/video con `/s`\n' +
                  '• O envía el media con `/s` en el caption\n' +
                  '• O usa `/s <link>`'
                )
              }
              const doc = quotedInner.documentMessage
              const docIsVideo = isDocVideo(doc)
              const docIsImage = isDocImage(doc)
              isAnimated = Boolean(
                quotedInner.videoMessage ||
                quotedInner.gifPlayback ||
                docIsVideo
              )
              if (!quotedInner.imageMessage && !quotedInner.videoMessage &&
                  !quotedInner.stickerMessage && !docIsVideo && !docIsImage) {
                throw new Error(
                  'Ese archivo no parece imagen o video.\n' +
                  'Envía un archivo de imagen/video o usa /s <link>.'
                )
              }
              setProgress(18)
              buffer = await downloadMediaSafe(sock, target, quotedInner)
              if (isCancelled()) throw new CancelError()
              setProgress(42)
            }
            if (!buffer || buffer.length < 100) {
              throw new Error('Archivo vacío o no se pudo descargar el medio.')
            }
            // Variante /s recortar | /s crop → fuerza cuadrado 1:1 antes de sticker
            const forceCrop = /\b(recortar|crop|cuadrado|1:1)\b/i.test(texto)
            if (forceCrop) {
              setProgress(48)
              try {
                buffer = await recortarCuadrado(buffer, isAnimated)
              } catch (cropErr) {
                console.warn('[ /s ] crop falló, se continúa sin recortar:', cropErr.message || cropErr)
              }
            }
            setProgress(55)
            const stickerBuffer = await crearSticker(buffer, isAnimated, setProgress)
            if (isCancelled()) throw new CancelError()
            setProgress(85)
            const finalSticker = await agregarExif(stickerBuffer, false)
            if (isCancelled()) throw new CancelError()
            setProgress(93)
            await sock.sendMessage(jid, { sticker: finalSticker }, { quoted: msg })
            markCooldown(user, 'sticker')
            setProgress(99)
          }, estimatedMs)
          await react(sock, msg, '✅')
        } catch (e) {
          if (e?.cancelled || e?.name === 'CancelError') {
            await react(sock, msg, '🛑')
            return
          }
          console.error('Error /s:', e)
          await react(sock, msg, '❌')
          await sock.sendMessage(jid, {
            text: config.t('sticker_fail') + '\n' + (e.message || '')
          }, { quoted: msg })
        }
        return
      }

      



      

      // ---- /s-a  sticker animado CON audio (video o link) ----
      if (cmd === '/s-a' || cmd === '/sa' || cmd === '/s-audio' || cmd === '/stickeraudio') {
        const limit = checkLimit(jid)
        if (!limit.ok) {
          await sock.sendMessage(jid, { text: config.t('limit_reached', { left: limit.left }) }, { quoted: msg })
          return
        }
        const urlMatch = texto.match(/https?:\/\/[^\s]+/i)

        const isVideoInner = (inner) => {
          if (!inner || typeof inner !== 'object') return false
          if (inner.videoMessage) return true
          if (isDocVideo(inner.documentMessage)) return true
          const cap = inner.documentWithCaptionMessage?.message
          if (cap?.videoMessage) return true
          if (isDocVideo(cap?.documentMessage)) return true
          return false
        }

        try {
          await withProgress(sock, jid, msg, 'Creando sticker con audio…', async (setProgress, isCancelled) => {
            setProgress(8)
            let buffer = null

            if (urlMatch) {
              setProgress(15)
              const dl = await downloadFromUrl(urlMatch[0])
              if (isCancelled()) throw new CancelError()
              if (!dl.isVideo) {
                throw new Error('El enlace no devolvió un video. Prueba TikTok, Facebook o un video directo.')
              }
              buffer = dl.buffer
              setProgress(40)
            } else {
              let { target, quotedInner, replied, sid } = resolveQuotedMedia(msg, jid)
              const isReply = !!(replied || isReplyMessage(msg) || sid || findStanzaIdDeep(msg))

              // Si falta media o no es video, usar caché por stanzaId y luego último medio del chat
              if ((!target || !quotedInner || !isVideoInner(quotedInner)) && isReply) {
                if (sid) {
                  const cached = getCachedMedia(jid, sid)
                  if (cached) {
                    target = cached
                    quotedInner = unwrapMessage(cached.message) || cached.message
                  }
                }
              }
              if ((!target || !quotedInner || !isVideoInner(quotedInner))) {
                const last = getLastMedia(jid)
                if (last) {
                  const li = unwrapMessage(last.message) || last.message
                  if (isVideoInner(li) || isReply) {
                    target = last
                    quotedInner = li
                  }
                }
              }

              if (!target || !quotedInner || !isVideoInner(quotedInner)) {
                try {
                  console.error('[ /s-a ] replied=', replied, 'sid=', sid, 'deepSid=', findStanzaIdDeep(msg))
                } catch (_) {}
                throw new Error(
                  '*/s-a* necesita un *video* con audio.\n' +
                  '• *Mantén presionado* el video → *Responder* → `/s-a`\n' +
                  '• `/s-a <link>` (TikTok, Facebook…)\n' +
                  '• O envía el video con `/s-a` en el caption\n' +
                  '_Escribir solo /s-a (sin responder) no usa el último video._'
                )
              }
              setProgress(25)
              buffer = await downloadMediaSafe(sock, target, quotedInner)
              if (isCancelled()) throw new CancelError()
              setProgress(40)
            }

            if (!buffer || buffer.length < 100) throw new Error('No pude obtener el video.')

            // /s-a recortar | crop → fuerza cuadrado 1:1 (igual que /s recortar)
            const forceCropA = /\b(recortar|crop|cuadrado|1:1)\b/i.test(texto)
            if (forceCropA) {
              setProgress(44)
              try {
                buffer = await recortarCuadrado(buffer, true)
              } catch (cropErr) {
                console.warn('[ /s-a ] crop falló, se continúa sin recortar:', cropErr.message || cropErr)
              }
            }

            const maxSec = config.STICKER_DURATION
            setProgress(48)
            // Audio y sticker en paralelo; progreso intermedio vía crearSticker
            const soundPromise = extractAudioFromVideo(buffer, maxSec)
            const webpRaw = await crearSticker(buffer, true, setProgress)
            if (isCancelled()) throw new CancelError()
            setProgress(78)
            const sound = await soundPromise
            if (isCancelled()) throw new CancelError()
            setProgress(82)
            const sticker = await agregarExif(webpRaw, true)
            if (isCancelled()) throw new CancelError()
            setProgress(88)

            if (sound && sound.audio) {
              // Tiempo límite para la subida nativa; si cuelga en Termux, cae al fallback
              const SEND_TIMEOUT_MS = 28000
              let sent = false
              try {
                setProgress(90)
                await Promise.race([
                  (async () => {
                    await sendSoundSticker(sock, jid, {
                      sticker,
                      audio: sound.audio,
                      seconds: sound.seconds
                    }, { quoted: msg })
                    sent = true
                  })(),
                  new Promise((_, reject) => {
                    const t = setTimeout(() => reject(new Error('TIMEOUT_SOUND_STICKER')), SEND_TIMEOUT_MS)
                    t.unref?.()
                  })
                ])
                setProgress(97)
              } catch (sendErr) {
                if (sendErr && sendErr.message === 'TIMEOUT_SOUND_STICKER') {
                  console.error('[ /s-a ] Timeout al enviar sticker con audio; usando fallback')
                } else {
                  console.error('[ /s-a ] Error nativo:', sendErr?.message || sendErr)
                }
                // Fallback explícito: sticker + nota de voz por separado
                try {
                  setProgress(92)
                  await sock.sendMessage(jid, { sticker }, { quoted: msg })
                  await sock.sendMessage(jid, {
                    audio: sound.audio,
                    mimetype: 'audio/ogg; codecs=opus',
                    ptt: true,
                    seconds: Math.max(1, Math.round(sound.seconds || 1))
                  }, { quoted: msg })
                  sent = true
                  setProgress(97)
                } catch (fbErr) {
                  console.error('[ /s-a ] Fallback falló:', fbErr?.message || fbErr)
                  await sock.sendMessage(jid, { sticker }, { quoted: msg })
                  await sock.sendMessage(jid, {
                    text: 'ⓘ No se pudo embeber el audio. Se envió el sticker animado.'
                  }, { quoted: msg })
                }
              }
              if (!sent) {
                await sock.sendMessage(jid, { sticker }, { quoted: msg })
              }
            } else {
              await sock.sendMessage(jid, { sticker }, { quoted: msg })
              await sock.sendMessage(jid, {
                text: 'ⓘ Sin pista de audio usable. Sticker animado normal.'
              }, { quoted: msg })
            }
            markCooldown(user, 'sticker')
            setProgress(99)
          }, urlMatch ? 28000 : 22000)
        } catch (e) {
          if (e?.cancelled || e?.name === 'CancelError') return
          await sock.sendMessage(jid, { text: 'Error /s-a: ' + (e.message || '') }, { quoted: msg })
        }
        return
      }

      // ---- /as  combinar sticker + audio (explícito) ----
      // Acepta:
      //  1) sticker respondiendo a audio  /  audio respondiendo a sticker
      //  2) /as como texto respondiendo a sticker o audio → busca el otro en el chat
      //  3) /as suelto → último sticker + último audio del chat
      if (cmd === '/as' || cmd === '/audio-sticker' || cmd === '/stickeraudio2') {
        const limit = checkLimit(jid)
        if (!limit.ok) {
          await sock.sendMessage(jid, { text: config.t('limit_reached', { left: limit.left }) }, { quoted: msg })
          return
        }
        try {
          await withProgress(sock, jid, msg, 'Combinando sticker + audio…', async (setProgress) => {
            setProgress(10)
            const inner = unwrapMessage(msg.message) || msg.message
            let { target, quotedInner } = resolveQuotedMedia(msg, jid)

            const isStickerMsg = isStickerInner(inner)
            const isAudioMsg = isAudioInner(inner)
            let quotedIsSticker = isStickerInner(quotedInner)
            let quotedIsAudio = isAudioInner(quotedInner)

            // Candidatos por caché
            const lastStickerMsg = getLastOfType(lastStickerByChat, jid)
            const lastAudioMsg = getLastOfType(lastAudioByChat, jid)

            let stickerTarget = null
            let stickerInner = null
            let audioTarget = null
            let audioInner = null

            // Caso A: el mensaje actual trae sticker o audio
            if (isStickerMsg && quotedIsAudio) {
              stickerTarget = msg; stickerInner = inner
              audioTarget = target; audioInner = quotedInner
            } else if (isAudioMsg && quotedIsSticker) {
              audioTarget = msg; audioInner = inner
              stickerTarget = target; stickerInner = quotedInner
            } else if (isStickerMsg && lastAudioMsg) {
              stickerTarget = msg; stickerInner = inner
              audioTarget = lastAudioMsg
              audioInner = unwrapMessage(lastAudioMsg.message) || lastAudioMsg.message
            } else if (isAudioMsg && lastStickerMsg) {
              audioTarget = msg; audioInner = inner
              stickerTarget = lastStickerMsg
              stickerInner = unwrapMessage(lastStickerMsg.message) || lastStickerMsg.message
            } else if (quotedIsSticker && lastAudioMsg) {
              // /as texto respondiendo a un sticker
              stickerTarget = target; stickerInner = quotedInner
              audioTarget = lastAudioMsg
              audioInner = unwrapMessage(lastAudioMsg.message) || lastAudioMsg.message
            } else if (quotedIsAudio && lastStickerMsg) {
              // /as texto respondiendo a un audio
              audioTarget = target; audioInner = quotedInner
              stickerTarget = lastStickerMsg
              stickerInner = unwrapMessage(lastStickerMsg.message) || lastStickerMsg.message
            } else if (lastStickerMsg && lastAudioMsg) {
              // /as suelto: usa los últimos de cada tipo
              stickerTarget = lastStickerMsg
              stickerInner = unwrapMessage(lastStickerMsg.message) || lastStickerMsg.message
              audioTarget = lastAudioMsg
              audioInner = unwrapMessage(lastAudioMsg.message) || lastAudioMsg.message
            } else {
              throw new Error(
                '*/as* combina sticker + audio.\n\n' +
                'Formas de usarlo:\n' +
                '1. Responde a un *audio* con un *sticker*\n' +
                '2. Responde a un *sticker* con un *audio*\n' +
                '3. Envía sticker y audio, luego escribe */as*\n' +
                '4. Responde a uno de ellos con */as*\n\n' +
                '_También funciona sin escribir /as (siempre activo)._'
              )
            }

            setProgress(30)
            const stickerBuf = await downloadMediaSafe(sock, stickerTarget, stickerInner)
            setProgress(55)
            const audioBuf = await downloadMediaSafe(sock, audioTarget, audioInner)
            setProgress(70)
            if (!stickerBuf || stickerBuf.length < 50) throw new Error('No se pudo obtener el sticker.')
            if (!audioBuf || audioBuf.length < 50) throw new Error('No se pudo obtener el audio.')
            setProgress(85)
            await combineStickerAndAudio(sock, jid, stickerBuf, audioBuf, { quoted: msg })
            setProgress(99)
          }, 22000)
          markCooldown(user, 'sticker')
          await react(sock, msg, '✅')
        } catch (e) {
          if (e?.cancelled || e?.name === 'CancelError') {
            await react(sock, msg, '🛑')
            return
          }
          console.error('Error /as:', e)
          await react(sock, msg, '❌')
          await sock.sendMessage(jid, { text: 'Error /as: ' + (e.message || '') }, { quoted: msg })
        }
        return
      }

      // ---- /news  comandos nuevos de esta versión ----
      if (cmd === '/news' || cmd === '/novedades' || cmd === '/nuevo') {
        await sock.sendMessage(jid, {
          text:
            `📰 *Novedades · v3.4.9*\n` +
            `━━━━━━━━━━━━━━━━\n\n` +
            `*Stickers*\n` +
            `▸ */as* — combina sticker + audio\n` +
            `▸ */s-a recortar* — sticker con audio en 1:1\n\n` +
            `*Siempre activos*\n` +
            `▸ *Audio ↔ Sticker* — responde audio con sticker (o al revés)\n\n` +
            `*Correcciones*\n` +
            `▸ */s* y */s-a* más rápidos + más FPS\n` +
            `▸ Audio reproducible (links Pinterest/TikTok/etc.)\n` +
            `▸ /as y siempre activos funcionando\n\n` +
            `_Usa /menu o /stickers para la lista completa._`
        }, { quoted: msg })
        return
      }

      // ---- /vdmp3  video → mp3 ----
      if (cmd === '/vdmp3' || cmd === '/tomp3' || cmd === '/mp3') {
        try {
          await withProgress(sock, jid, msg, 'Extrayendo audio…', async (setProgress) => {
            setProgress(10)
            let { target, quotedInner } = extractMediaTarget(msg)
            if (!target || !quotedInner) {
              const ctx = getReplyContext(msg)
              const sid = ctx?.stanzaId
              if (sid) {
                const cached = getCachedMedia(jid, sid)
                if (cached) {
                  quotedInner = unwrapMessage(cached.message) || cached.message
                  target = cached
                }
              }
            }
            if (!target || !quotedInner) {
              const last = getLastMedia(jid)
              if (last) {
                quotedInner = unwrapMessage(last.message) || last.message
                target = last
              }
            }
            if (!target || !quotedInner || !(quotedInner.videoMessage || quotedInner.audioMessage || quotedInner.documentMessage)) {
              throw new Error(
                '*/vdmp3* convierte video (o audio) a MP3.\n' +
                'Responde a un *video* con `/vdmp3`.'
              )
            }
            setProgress(30)
            const buffer = await downloadMediaMessage(target, 'buffer', {}, {
              logger: pino({ level: 'silent' }),
              reuploadRequest: sock.updateMediaMessage
            })
            if (!buffer || buffer.length < 100) throw new Error('No pude descargar el archivo.')
            setProgress(55)
            const mp3 = await videoToMp3(buffer)
            setProgress(85)
            await sock.sendMessage(jid, {
              audio: mp3,
              mimetype: 'audio/mpeg',
              fileName: 'audio.mp3',
              ptt: false
            }, { quoted: msg })
            setProgress(100)
          })
        } catch (e) {
          await sock.sendMessage(jid, { text: 'Error /vdmp3: ' + (e.message || '') }, { quoted: msg })
        }
        return
      }

      // ---- /limpiar (borrar mensajes del bot / chat) ----
      if (cmd === '/limpiar') {
        if (!ownerHere && jid.endsWith('@g.us')) {
          // en grupo: solo dueño o admin del grupo (match tolerante a @lid / dispositivo)
          try {
            const meta = await sock.groupMetadata(jid)
            const dig = (j) => String(j || '').replace(/@.*$/, '').split(':')[0].replace(/\D/g, '')
            const candidates = [user, msg.key.participant, msg.key.participantAlt, msg.key.participantPn].filter(Boolean)
            const candDigits = candidates.map(dig).filter(Boolean)
            const p = (meta.participants || []).find(x => {
              const xd = dig(x.id)
              return candidates.includes(x.id) || candDigits.some(d => d && xd && (d === xd || d.endsWith(xd) || xd.endsWith(d)))
            })
            if (!p || (p.admin !== 'admin' && p.admin !== 'superadmin')) {
              await sock.sendMessage(jid, { text: 'Solo admins pueden usar /limpiar.' }, { quoted: msg })
              return
            }
          } catch (_) {
            await sock.sendMessage(jid, { text: 'No pude verificar permisos.' }, { quoted: msg })
            return
          }
        }
        try {
          // Borrar mensaje citado si existe
          const ctx = getReplyContext(msg)
          if (ctx?.stanzaId) {
            await sock.sendMessage(jid, {
              delete: {
                remoteJid: jid,
                fromMe: true,
                id: ctx.stanzaId,
                participant: ctx.participant
              }
            })
            await sock.sendMessage(jid, { text: '🧹 Mensaje citado eliminado (si era mío / tenía permiso).' }, { quoted: msg })
          } else {
            // Vaciar chat para el bot (solo su vista)
            await sock.chatModify({ clear: true }, jid)
            await sock.sendMessage(jid, { text: '🧹 Chat limpiado *en la sesión del bot*.' }, { quoted: msg })
          }
        } catch (e) {
          await sock.sendMessage(jid, { text: 'No pude limpiar: ' + (e.message || '') }, { quoted: msg })
        }
        return
      }

      // ---- /cancel — cancela una operación en curso ----
      if (cmd === '/cancel' || cmd === '/cancelar') {
        let done = false

        // 1) Si responde a un mensaje de progreso, cancela ese job
        const ctx = getReplyContext(msg)
        const repliedId = ctx?.stanzaId || null
        if (repliedId) {
          const job = findJobByMessageId(repliedId)
          if (job && job.user === user && !job.cancelled) {
            job.cancelled = true
            done = true
            await sock.sendMessage(jid, {
              text: `🛑 Cancelando: *${job.label}*`
            }, { quoted: msg })
          }
        }

        // 2) Cancelar jobs activos del usuario en este chat
        if (!done) {
          const n = cancelJobsForUser(user, jid)
          if (n > 0) {
            done = true
            await sock.sendMessage(jid, {
              text: `🛑 Se canceló${n > 1 ? 'ron ' + n + ' operaciones' : ' la operación en curso'}.`
            }, { quoted: msg })
          }
        }


        if (!done) {
          await sock.sendMessage(jid, {
            text:
              'No hay nada que cancelar.\n\n' +
              '• Responde al mensaje de progreso con */cancel*\n' +
              '• O escribe */cancel* para detener tu operación'
          }, { quoted: msg })
        }
        return
      }

      // ---- /tts — texto a voz ----
      if (cmd === '/tts') {
        const content = args.slice(1).join(' ').trim()
        if (!content) {
          await sock.sendMessage(jid, {
            text: 'Uso: */tts <texto>*\nEjemplo: /tts Hola, ¿cómo están?'
          }, { quoted: msg })
          return
        }
        try {
          await withProgress(sock, jid, msg, 'Generando audio…', async (setProgress, isCancelled) => {
            setProgress(30)
            const tts = await textToSpeech(content, 'es')
            if (isCancelled()) throw new CancelError()
            setProgress(80)
            await sock.sendMessage(jid, {
              audio: tts.buffer,
              mimetype: tts.mimetype,
              ptt: tts.ptt
            }, { quoted: msg })
          }, 10000)
          await react(sock, msg, '✅')
        } catch (e) {
          if (e?.cancelled || e?.name === 'CancelError') {
            await react(sock, msg, '🛑')
            return
          }
          await react(sock, msg, '❌')
          await sock.sendMessage(jid, { text: 'Error TTS: ' + (e.message || '') }, { quoted: msg })
        }
        return
      }

      // ---- /clima ----
      if (cmd === '/clima' || cmd === '/weather') {
        const city = args.slice(1).join(' ').trim()
        if (!city) {
          await sock.sendMessage(jid, {
            text: 'Uso: */clima <ciudad>*\nEjemplo: /clima Caracas'
          }, { quoted: msg })
          return
        }
        try {
          await withProgress(sock, jid, msg, 'Consultando clima…', async (setProgress) => {
            setProgress(40)
            const text = await getWeather(city)
            setProgress(90)
            await sock.sendMessage(jid, { text }, { quoted: msg })
          }, 10000)
        } catch (e) {
          await sock.sendMessage(jid, { text: e.message || 'Error al obtener el clima.' }, { quoted: msg })
        }
        return
      }

      // ---- Comando desconocido: sugerencias por cercanía ----
      if (rawCmd.startsWith('/') && cmd.length > 2) {
        const catalog = [
          'menu', 'menuglobal', 'menu-global', 'menuadmin', 'estado',
          'stickers', 'creacion', 'descargas', 'herramientas', 'vinculos', 'diversion', 'comunidad', 'seguridad', 'siempre',
          'm-stickers', 'm-utilidad', 'm-relaciones', 'm-juegos', 'm-grupos', 'm-mod',
          's', 'sticker', 'stk', 'st', 'vrit', 'texto', 'qr', 'revelar', 'reveal', 'ver', 'cut', 'stimg', 'toimg', 'st2img', 'stmp4', 'st2mp4', 'stickervideo', 'vd', 'vdmp3', 'tomp3', 'mp3', 's-a', 'sa', 's-audio', 'stickeraudio', 'as', 'audio-sticker', 'tts', 'steal', 'robar',
          'novios', 'casarse', 'aceptar', 'rechazar', 'romper', 'pareja',
          '8ball', 'suerte', 'beso', 'golpe', 'abrazo', 'matar', 'bailar', 'patada',
          'cachetada', 'nalgada', 'acariciar', 'mordida', 'mirada', 'grito',
          'gay', 'simp', 'amor', 'ship', 'inteligencia', 'pendejo', 'cringe', 'based', 'frio', 'calor', 'iq', 'proyectarse',
          'dado', 'moneda', 'elegir', 'insultar', 'piropear', 'verdad', 'reto',
          'link', 'admins', 'todos', 'abrir', 'cerrar', 'kick', 'grupo',
          'filtro', 'spam', 'banear', 'mod',
          'traducir', 'tr', 'clima', 'weather', 'cancel', 'cancelar', 'ayuda', 'creador', 'news', 'novedades', 'nuevo', 'cooldown', 'cbsticker', 'cdsticker', 'cdmsj', 'cdmsg',
          'bot', 'botoff', 'boton', 'grupos', 'privado', 'duracion', 's-duracion', 'cmb-dur', 'limite', 'setaviso',
          'stname', 'name-bot', 'namebot', 'botname', 'setphone',
          'ping', 'uptime', 'botinfo', 'vip', 'say', 'hidetag', 'calc', 'owner', 'grok'
        ]
        const hits = fuzzyCommands(cmd, catalog)
        if (hits.length) {
          const lines = hits.map(h => `• ${h.cmd}  (~${h.score}%)`).join('\n')
          await sock.sendMessage(jid, {
            text: `❓ No reconocí *${rawCmd}*.\n¿Quisiste decir?\n${lines}`
          }, { quoted: msg })
        }
      }

    } catch (err) {
      console.error('Error general:', err)
    }
  })
}


ensurePhoneConfig().then(() => startBot()).catch(e => {
  console.error(e)
  process.exit(1)
})
