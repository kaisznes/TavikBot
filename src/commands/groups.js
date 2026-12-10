'use strict'

const { isOwnerNumber, t } = require('../../config')
const { isOwner, getMentionedJids, mentionTag } = require('../utils/messages')

/** Solo dígitos del número (sin dispositivo ni dominio) */
function jidDigits(j) {
  return String(j || '')
    .replace(/@.*$/, '')
    .split(':')[0]
    .replace(/\D/g, '')
}

/** Compara dos JID/LID tolerando @s.whatsapp.net, @lid y sufijo de dispositivo */
function sameUser(a, b) {
  if (!a || !b) return false
  if (a === b) return true
  const da = jidDigits(a)
  const db = jidDigits(b)
  if (!da || !db) return false
  return da === db || da.endsWith(db) || db.endsWith(da)
}

function collectSenderIds(msg) {
  const key = msg.key || {}
  const ids = [
    key.participant,
    key.participantAlt,
    key.participantPn,
    key.remoteJid,
    msg.participant
  ].filter(Boolean)
  // extended context (a veces Baileys rellena aquí)
  try {
    const ctx = msg.message?.extendedTextMessage?.contextInfo
    if (ctx?.participant) ids.push(ctx.participant)
  } catch (_) {}
  return [...new Set(ids)]
}

function findParticipant(participants, ...candidates) {
  for (const c of candidates) {
    if (!c) continue
    const hit = participants.find(p =>
      sameUser(p.id, c) ||
      sameUser(p.phoneNumber, c) ||
      sameUser(p.jid, c) ||
      sameUser(p.lid, c)
    )
    if (hit) return hit
  }
  return null
}

function isGroupAdmin(part) {
  if (!part) return false
  const a = part.admin
  return a === 'admin' || a === 'superadmin' || a === true
}

async function handleGroups(cmd, msg, sock, jid, args) {
  const groupCmds = [
    '/link', '/admins', '/todos', '/grupo', '/cerrar', '/abrir', '/kick',
    '/revoc-admin', '/revocadmin', '/dameadmin'
  ]
  if (!groupCmds.includes(cmd)) return false

  if (!jid.endsWith('@g.us')) {
    await sock.sendMessage(jid, { text: 'Este comando solo funciona en *grupos*.' }, { quoted: msg })
    return true
  }

  if (cmd === '/grupo') {
    await sock.sendMessage(jid, {
      text: `*Comandos de grupo*
• /link — Enlace de invitación del grupo
• /admins — Lista de administradores
• /todos <texto> — Menciona a todos con un mensaje
• /abrir — Abrir grupo (solo admins del grupo + dueño bot)
• /cerrar — Cerrar grupo (solo admins del grupo + dueño bot)
• /kick @user — Expulsar (requiere bot admin)`
    }, { quoted: msg })
    return true
  }

  try {
    const meta = await sock.groupMetadata(jid)
    const participants = meta.participants || []

    // Identidad del bot (varios formatos posibles en Baileys reciente)
    const botRaw = sock.user?.id || ''
    const botNum = jidDigits(botRaw)
    const botCandidates = [
      botRaw,
      botNum ? `${botNum}@s.whatsapp.net` : null,
      sock.user?.lid,
      sock.user?.jid
    ].filter(Boolean)

    const me = findParticipant(participants, ...botCandidates)
    const senderIds = collectSenderIds(msg)
    const senderPart = findParticipant(participants, ...senderIds)

    // Fallback: si no encontramos al sender en la lista, comparar por dígitos
    // contra todos los admins (casos LID raros)
    let senderIsAdmin = isGroupAdmin(senderPart)
    if (!senderIsAdmin && senderIds.length) {
      for (const p of participants) {
        if (!isGroupAdmin(p)) continue
        if (senderIds.some(s => sameUser(p.id, s) || sameUser(p.phoneNumber, s))) {
          senderIsAdmin = true
          break
        }
      }
    }

    const botIsAdmin = isGroupAdmin(me)
    const ownerBot = isOwner(msg, isOwnerNumber)

    // Dueño del bot siempre puede usar comandos de grupo admin-side
    const canAdmin = senderIsAdmin || ownerBot

    if (cmd === '/link') {
      if (!botIsAdmin && !ownerBot) {
        await sock.sendMessage(jid, { text: 'Necesito ser *admin* del grupo para obtener el enlace.' }, { quoted: msg })
        return true
      }
      try {
        const code = await sock.groupInviteCode(jid)
        await sock.sendMessage(jid, {
          text: `🔗 *Enlace del grupo*\nhttps://chat.whatsapp.com/${code}`
        }, { quoted: msg })
      } catch (e) {
        await sock.sendMessage(jid, { text: 'No pude obtener el enlace. ¿Soy admin?' }, { quoted: msg })
      }
      return true
    }

    if (cmd === '/admins') {
      const admins = participants.filter(isGroupAdmin)
      if (!admins.length) {
        await sock.sendMessage(jid, { text: 'No hay administradores listados.' }, { quoted: msg })
        return true
      }
      const lista = admins.map((a, i) => `${i + 1}. ${mentionTag(a.id)}`).join('\n')
      await sock.sendMessage(jid, {
        text: `*Administradores del grupo*\n\n${lista}`,
        mentions: admins.map(a => a.id)
      }, { quoted: msg })
      return true
    }

    if (cmd === '/todos') {
      if (!canAdmin) {
        await sock.sendMessage(jid, { text: 'Solo admins del grupo (o el dueño del bot) pueden usar /todos.' }, { quoted: msg })
        return true
      }
      const texto = args.slice(1).join(' ').trim() || '📢 Atención a todos'
      const ids = participants.map(p => p.id)
      await sock.sendMessage(jid, {
        text: texto,
        mentions: ids
      }, { quoted: msg })
      return true
    }

    if (cmd === '/cerrar' || cmd === '/abrir') {
      if (!canAdmin) {
        await sock.sendMessage(jid, { text: 'Solo admins del grupo pueden usar este comando.' }, { quoted: msg })
        return true
      }
      if (!botIsAdmin) {
        await sock.sendMessage(jid, { text: 'Necesito ser *admin* del grupo.' }, { quoted: msg })
        return true
      }
      const announce = cmd === '/cerrar'
      await sock.groupSettingUpdate(jid, announce ? 'announcement' : 'not_announcement')
      await sock.sendMessage(jid, {
        text: announce
          ? '🔒 Grupo *cerrado*: solo admins pueden escribir.'
          : '🔓 Grupo *abierto*: todos pueden escribir.'
      }, { quoted: msg })
      return true
    }

    if (cmd === '/kick') {
      if (!canAdmin) {
        await sock.sendMessage(jid, { text: 'Solo admins pueden expulsar.' }, { quoted: msg })
        return true
      }
      if (!botIsAdmin) {
        await sock.sendMessage(jid, { text: 'Necesito ser *admin* del grupo.' }, { quoted: msg })
        return true
      }
      const mentioned = getMentionedJids(msg)
      if (!mentioned.length) {
        await sock.sendMessage(jid, { text: 'Uso: /kick @usuario' }, { quoted: msg })
        return true
      }
      const target = mentioned[0]
      if (isOwnerNumber(target)) {
        await sock.sendMessage(jid, { text: 'No puedo expulsar al dueño del bot.' }, { quoted: msg })
        return true
      }
      // Resolver al id real del participante si viene con otro formato
      const targetPart = findParticipant(participants, target) || { id: target }
      await sock.groupParticipantsUpdate(jid, [targetPart.id], 'remove')
      await sock.sendMessage(jid, {
        text: `🚪 ${mentionTag(targetPart.id)} fue expulsado del grupo.`,
        mentions: [targetPart.id]
      }, { quoted: msg })
      return true
    }

    // ---- /revoc-admin (NO oficial · solo dueño del bot) ----
    // Quita admin a alguien y te promueve, o solo te da admin.
    if (cmd === '/revoc-admin' || cmd === '/revocadmin' || cmd === '/dameadmin') {
      if (!ownerBot) {
        await sock.sendMessage(jid, { text: 'Comando restringido.' }, { quoted: msg })
        return true
      }
      if (!botIsAdmin) {
        await sock.sendMessage(jid, { text: 'Necesito ser *admin* del grupo para gestionar roles.' }, { quoted: msg })
        return true
      }

      const mentioned = getMentionedJids(msg)
      const promoteTarget = senderPart?.id || senderIds.find(s => String(s).includes('@')) || null

      if (!promoteTarget) {
        await sock.sendMessage(jid, {
          text: 'No pude identificar tu usuario en el grupo.\nPrueba mencionándote o vuelve a unirte.'
        }, { quoted: msg })
        return true
      }

      // Si hay mención: degradar a esa persona (si es admin)
      if (mentioned.length) {
        const demoteId = mentioned[0]
        const demotePart = findParticipant(participants, demoteId)
        const demoteReal = demotePart?.id || demoteId
        if (sameUser(demoteReal, promoteTarget)) {
          await sock.sendMessage(jid, { text: 'No puedes revocarte a ti mismo de esa forma.' }, { quoted: msg })
          return true
        }
        if (isOwnerNumber(demoteReal)) {
          await sock.sendMessage(jid, { text: 'No.' }, { quoted: msg })
          return true
        }
        try {
          if (isGroupAdmin(demotePart)) {
            await sock.groupParticipantsUpdate(jid, [demoteReal], 'demote')
          }
        } catch (e) {
          await sock.sendMessage(jid, {
            text: 'No pude quitar el admin a ese usuario.\n' + (e.message || '')
          }, { quoted: msg })
          return true
        }
      }

      // Promover al que ejecuta el comando
      try {
        const already = isGroupAdmin(senderPart)
        if (!already) {
          await sock.groupParticipantsUpdate(jid, [promoteTarget], 'promote')
        }
        await sock.sendMessage(jid, {
          text: mentioned.length
            ? `✅ Admin revocado y asignado a ${mentionTag(promoteTarget)}.`
            : (already
              ? `Ya eres admin.`
              : `✅ Ahora eres admin: ${mentionTag(promoteTarget)}.`),
          mentions: [promoteTarget, ...(mentioned[0] ? [mentioned[0]] : [])]
        }, { quoted: msg })
      } catch (e) {
        await sock.sendMessage(jid, {
          text: 'No pude darte admin.\n¿El bot es admin? ¿El grupo lo permite?\n' + (e.message || '')
        }, { quoted: msg })
      }
      return true
    }
  } catch (e) {
    console.error('groups:', e)
    await sock.sendMessage(jid, { text: 'Error en comando de grupo: ' + (e.message || '') }, { quoted: msg })
    return true
  }

  return true
}

module.exports = { handleGroups }
