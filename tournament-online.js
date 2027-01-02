import {bot, commit, deal, expireTurn, minDecksFor, view} from './public/game.js'
import {standings} from './public/tournament.js'
import {playerAvatars} from './public/rivals.js'

export const LOBBY_WAIT_CHOICE_MS = 90000
export const VOTE_MS = 30000
export const CONFIRM_MS = 30000
export const LOCK_COUNTDOWN_MS = 5000
export const LOBBY_DISCONNECT_MS = 60000
export const MATCH_DISCONNECT_MS = 90000
export const TURN_MS = 30000
export const EXTRA_MS = 15000
export const ROUND_BREAK_MS = 12000
export const FINAL_TRANSITION_MS = 20000
export const MAX_AUTO_TURNS = 3

const BOT_POOL = [
  ['Oyen', 8, 4], ['Mochi', 1, 1], ['Boba', 4, 3], ['Cimol', 3, 2],
  ['Nala', 5, 3], ['Ucil', 6, 5], ['Kiko', 7, 1]
]

const fail = m => { throw Error(m) }

function hex(bytes) {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('').toUpperCase()
}

function cleanName(n) {
  return String(n || 'Tamu').replace(/[^\p{L}\d _-]/gu, '').slice(0, 14) || 'Tamu'
}

function shuffle(ids) {
  const out = [...ids]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function isHuman(seat) {
  return seat && seat.role === 'human'
}

function isBotFill(seat) {
  return seat && seat.role === 'bot_fill'
}

function isSub(seat) {
  return seat && seat.role === 'bot_sub'
}

function humansOf(room) {
  return room.seats.filter(isHuman)
}

function activeHumansOf(room) {
  return room.seats.filter(s => isHuman(s) && !s.forfeited)
}

function pickBotProfile(usedNames, idx) {
  const lower = new Set(usedNames.map(n => n.toLowerCase()))
  for (const [name, avatar, outfit] of BOT_POOL) {
    if (!lower.has(name.toLowerCase())) return {name, avatar, outfit}
  }
  const [name, avatar, outfit] = BOT_POOL[idx % BOT_POOL.length]
  return {name: name + ' ' + (idx + 1), avatar, outfit}
}

function makeTable(id, seats, startsAt, ready = true) {
  return {
    id,
    seats,
    startsAt,
    limit: id === 'final' ? 3 : 2,
    tieOrder: shuffle(seats),
    rounds: [],
    extraUsed: [],
    status: 'scheduled',
    ready,
    game: null
  }
}

export function previewRewardMode(room) {
  if (room.access === 'private') return 'private'
  return room.seats.some(isBotFill) ? 'public_mixed' : 'public'
}

function syncHost(room) {
  const humans = humansOf(room)
  if (!humans.length) {
    room.hostToken = null
    return false
  }
  if (humans.some(h => h.token === room.hostToken)) return false
  humans.sort((a, b) => a.joinedAt - b.joinedAt)
  room.hostToken = humans[0].token
  room.hostName = humans[0].name
  return true
}

function startConfirm(room, now) {
  room.status = 'confirming'
  room.vote = null
  const ready = {}
  for (const s of room.seats) {
    if (s.role !== 'human') ready[s.token] = true
  }
  room.confirm = {
    id: 'cfm-' + hex(4).toLowerCase(),
    createdAt: now,
    deadline: now + CONFIRM_MS,
    ready
  }
  room.v++
}

function abortConfirm(room, dropTokens, now) {
  const dropSet = new Set(dropTokens || [])
  const hadBotFill = room.seats.some(isBotFill)
  room.seats = room.seats.filter(s => {
    if (dropSet.has(s.token)) return false
    // Section 3 & T04: if mixed confirmation fails, clear all filler bots
    if (hadBotFill && isBotFill(s)) return false
    return true
  })
  room.confirm = null
  room.vote = null
  syncHost(room)
  if (!humansOf(room).length) {
    room.status = 'cancelled'
    room.finishedAt = now
  } else {
    room.status = 'open'
    if (room.seats.length === room.size) startConfirm(room, now)
  }
  room.v++
}

function cancelVote(room, now) {
  room.vote = null
  syncHost(room)
  if (!humansOf(room).length) {
    room.status = 'cancelled'
    room.finishedAt = now
  } else {
    room.status = 'open'
  }
  room.v++
}

function lockTournament(room, now, {holdTable = null} = {}) {
  room.status = 'locked'
  room.confirm = null
  room.vote = null
  room.lockedAt = now
  const hasBotFill = room.seats.some(isBotFill)
  room.mode = room.access === 'private' ? 'private' : hasBotFill ? 'public_mixed' : 'public'

  const players = room.seats.map((s, idx) => ({
    rosterId: idx,
    token: s.token,
    playerId: s.playerId || null,
    account: s.account || null,
    name: s.name,
    avatar: s.avatar,
    outfit: s.outfit,
    accessory: s.accessory || 0,
    role: s.role,
    bot: s.role !== 'human',
    lastSeen: s.lastSeen ?? now,
    disconnectedAt: null,
    autoTurns: 0,
    forfeited: false,
    forfeitedStage: null,
    hiburanChoice: null
  }))

  const order = shuffle(players.map((_, i) => i))
  const allReady = !holdTable
  const startsAt = allReady ? now + LOCK_COUNTDOWN_MS : null
  const tables = room.size === 4
    ? [makeTable('final', order, startsAt, holdTable !== 'final')]
    : [
        makeTable('A', order.slice(0, 4), startsAt, holdTable !== 'A'),
        makeTable('B', order.slice(4), startsAt, holdTable !== 'B')
      ]

  room.match = {
    id: room.id,
    name: room.name,
    mode: room.mode,
    edition: null,
    createdAt: room.createdAt,
    lockedAt: now,
    finishedAt: null,
    downgraded: false,
    shortParticipation: false,
    notice: '',
    players,
    tables,
    stage: room.size === 4 ? 'final' : 'semifinal',
    champion: null,
    hiburanOpenUntil: null
  }
  room.v++
}

export function setTableReady(room, tableId, now = Date.now()) {
  if (!room?.match) return false
  const tbl = room.match.tables.find(t => t.id === tableId)
  if (!tbl || tbl.ready) return false
  tbl.ready = true
  const stageTables = room.match.tables.filter(t => t.status === 'scheduled')
  if (stageTables.length && stageTables.every(t => t.ready)) {
    const startsAt = now + LOCK_COUNTDOWN_MS
    for (const t of stageTables) t.startsAt = startsAt
  }
  room.v++
  return true
}

function beginRound(match, table, now) {
  const scores = new Map(standings(table).map(p => [p.id, p.score]))
  const seats = table.seats.map(id => {
    const p = match.players[id]
    return {
      name: p.name,
      avatar: p.avatar,
      outfit: p.outfit,
      bot: p.role !== 'human' || p.forfeited,
      score: scores.get(id) ?? 0
    }
  })
  table.game = deal(seats, minDecksFor(4), table.rounds.length + 1)
  table.game.fixedRounds = true
  table.game.deadline = Math.max(now, table.startsAt || now) + TURN_MS
  table.status = 'playing'
}

function settleRound(table, now) {
  const g = table.game
  table.rounds.push({
    round: g.round,
    opener: table.seats[(g.round - 1) % 4],
    winner: g.winner == null ? null : table.seats[g.winner],
    closedBy: g.closed == null ? null : table.seats[g.winner],
    results: g.players.map(({plus, bonus, minus, fine, delta}) => ({plus, bonus, minus, fine, delta}))
  })
  table.status = table.rounds.length === table.limit ? 'complete' : 'break'
  table.startsAt = table.status === 'complete' ? null : now + ROUND_BREAK_MS
}

function afterAction(table, seat, now) {
  table.revision = (table.revision || 0) + 1
  if (table.game.phase === 'end') settleRound(table, now)
  else if (table.game.turn !== seat) table.game.deadline = now + TURN_MS
}

function forfeitPlayer(room, rosterId, now, reason = 'forfeit') {
  const match = room.match
  if (!match) return false
  const p = match.players[rosterId]
  if (!p || p.role !== 'human' || p.forfeited) return false
  p.forfeited = true
  p.forfeitedStage = match.stage
  p.forfeitReason = reason
  p.role = 'bot_sub'
  p.bot = true
  // Update active game seat bot flag if currently playing
  for (const tb of match.tables) {
    if (tb.game && tb.status === 'playing') {
      const seatIdx = tb.seats.indexOf(rosterId)
      if (seatIdx >= 0 && tb.game.players[seatIdx]) {
        tb.game.players[seatIdx].bot = true
      }
    }
  }
  room.v++
  return true
}

function rankedEligible(match, table) {
  // Exclude unranked bot_sub / forfeited seats from qualification & ranking
  return standings(table).filter(r => {
    const p = match.players[r.id]
    return p && !p.forfeited && p.role !== 'bot_sub'
  })
}

function selectFinalists(match) {
  const tableA = match.tables.find(t => t.id === 'A')
  const tableB = match.tables.find(t => t.id === 'B')
  const eligA = rankedEligible(match, tableA)
  const eligB = rankedEligible(match, tableB)
  const picked = []
  const pickedSet = new Set()

  // Prioritize up to 2 eligible per table from their own table first
  for (const r of eligA.slice(0, 2)) { picked.push(r.id); pickedSet.add(r.id) }
  for (const r of eligB.slice(0, 2)) { picked.push(r.id); pickedSet.add(r.id) }

  // If a table had < 2 eligible, fill from remaining eligible of the other table in rank order
  const leftovers = [...eligA.slice(2), ...eligB.slice(2)]
  for (const r of leftovers) {
    if (picked.length >= 4) break
    if (!pickedSet.has(r.id)) {
      picked.push(r.id)
      pickedSet.add(r.id)
    }
  }
  return picked
}

function addSubBot(match, idx) {
  const used = match.players.map(p => p.name)
  const prof = pickBotProfile(used, idx)
  const rosterId = match.players.length
  match.players.push({
    rosterId,
    token: 'sub-' + hex(4).toLowerCase(),
    playerId: null,
    account: null,
    name: prof.name,
    avatar: prof.avatar,
    outfit: prof.outfit,
    accessory: 0,
    role: 'bot_sub',
    bot: true,
    lastSeen: Date.now(),
    disconnectedAt: null,
    autoTurns: 0,
    forfeited: false,
    forfeitedStage: null,
    hiburanChoice: null
  })
  return rosterId
}

function prepareFinalAndHiburan(room, now) {
  const match = room.match
  const finalists = selectFinalists(match)
  const humanFinalists = finalists.filter(id => match.players[id]?.role === 'human' && !match.players[id]?.forfeited)

  // Section 6 table for public 8-player tournaments when humans drop out before final
  if (match.mode === 'public' && room.size === 8) {
    if (humanFinalists.length === 0) {
      match.stage = 'complete'
      match.finishedAt = now
      room.status = 'cancelled'
      room.finishedAt = now
      room.v++
      return
    }
    if (humanFinalists.length === 1) {
      match.stage = 'complete'
      match.finishedAt = now
      match.shortParticipation = true
      match.champion = null
      match.notice = 'Calon finalis tidak cukup. Peserta tersisa menerima 30 koin partisipasi tanpa gelar.'
      room.status = 'complete'
      room.finishedAt = now
      room.v++
      return
    }
    if (humanFinalists.length < 4) {
      match.downgraded = true
      match.notice = 'Final dilengkapi pengganti tanpa peringkat. Hadiah publik eksklusif tidak berlaku; juara manusia mendapat piala kayu.'
    }
  }

  // Fill any missing final seats with unranked bot_sub
  const finalSeats = [...finalists]
  let subIdx = 0
  while (finalSeats.length < 4) {
    finalSeats.push(addSubBot(match, subIdx++))
  }

  const startsAt = now + FINAL_TRANSITION_MS
  match.tables.push(makeTable('final', shuffle(finalSeats), startsAt, true))
  match.stage = 'final'
  match.hiburanOpenUntil = startsAt
  room.v++
}

function finalizeHiburanSeats(room, now) {
  const match = room.match
  if (!match || match.stage !== 'final' || match.hiburanResolved) return
  const finalTbl = match.tables.find(t => t.id === 'final')
  if (!finalTbl || now < finalTbl.startsAt) return
  match.hiburanResolved = true

  // Re-check if any finalist forfeited during the 20s transition before final started!
  if (match.mode === 'public' && room.size === 8 && finalTbl.status === 'scheduled') {
    const activeHumans = finalTbl.seats.filter(id => match.players[id]?.role === 'human' && !match.players[id]?.forfeited)
    if (activeHumans.length < 2) {
      // Keep the consolation offer and original start time even if the final is cancelled.
      match.shortParticipation = true
      match.notice = 'Final dibatalkan karena peserta kurang.'
      finalTbl.status = 'complete'
      finalTbl.cancelled = true
      room.v++
    } else if (activeHumans.length < 4 && !match.downgraded) {
      match.downgraded = true
      match.notice = 'Final dilengkapi pengganti tanpa peringkat. Hadiah publik eksklusif tidak berlaku; juara manusia mendapat piala kayu.'
    }
  }

  const finalSet = new Set(finalTbl.seats)
  const joinedHumans = match.players
    .filter(p => !finalSet.has(p.rosterId) && p.role === 'human' && !p.forfeited && p.hiburanChoice === 'join')
    .map(p => p.rosterId)

  // Default undecided eliminated humans to 'leave' (Tidak ikut hiburan)
  for (const p of match.players) {
    if (!finalSet.has(p.rosterId) && p.role === 'human' && !p.hiburanChoice) {
      p.hiburanChoice = 'leave'
      p.left = true
    }
  }

  if (joinedHumans.length > 0) {
    const seats = [...joinedHumans]
    let subIdx = 4
    while (seats.length < 4) seats.push(addSubBot(match, subIdx++))
    // Insert hiburan table right before final with exact same startsAt
    const finalIdx = match.tables.indexOf(finalTbl)
    match.tables.splice(finalIdx, 0, makeTable('hiburan', shuffle(seats), finalTbl.startsAt, true))
    room.v++
  }
}

function advanceMatchStage(room, now) {
  const match = room.match
  if (!match || match.stage === 'complete') return false
  let changed = false

  if (match.stage === 'semifinal') {
    const semis = match.tables.filter(t => t.id === 'A' || t.id === 'B')
    if (semis.length === 2 && semis.every(t => t.status === 'complete')) {
      prepareFinalAndHiburan(room, now)
      changed = true
    }
    return changed
  }

  if (match.stage === 'final') {
    finalizeHiburanSeats(room, now)
    if (match.stage === 'complete') return true

    const finalTbl = match.tables.find(t => t.id === 'final')
    if (finalTbl && !finalTbl.cancelled && finalTbl.status === 'complete' && match.champion == null) {
      // Champion is top-ranked non-sub player (bot_fill IS a valid champion; bot_sub is NOT)
      const ranked = rankedEligible(match, finalTbl)
      match.champion = ranked[0]?.id ?? null
      changed = true
    }
    // Podium does NOT wait for hiburan; complete once final is done (hiburan can still finish independently)
    if (finalTbl && finalTbl.status === 'complete' && !match.tables.some(t => t.id === 'hiburan' && t.status !== 'complete')) {
      match.stage = 'complete'
      match.finishedAt = match.finishedAt || now
      room.status = 'complete'
      room.finishedAt = room.finishedAt || now
      room.v++
      changed = true
    }
  }
  return changed
}

function checkTurnTimeout(room, table, now) {
  const g = table.game
  if (!g || g.phase === 'end' || now < g.deadline) return false
  const rosterId = table.seats[g.turn]
  if (!table.extraUsed.includes(rosterId)) {
    table.extraUsed.push(rosterId)
    g.deadline += EXTRA_MS
    room.v++
  }
  if (now < g.deadline) return false

  const seat = g.turn
  const p = room.match.players[rosterId]
  expireTurn(g, now)
  afterAction(table, seat, now)
  if (p && p.role === 'human' && !p.forfeited) {
    p.autoTurns = (p.autoTurns || 0) + 1
    if (p.autoTurns >= MAX_AUTO_TURNS) {
      forfeitPlayer(room, rosterId, now, 'auto_turns')
    }
  }
  room.v++
  return true
}

export function tickTournamentRoom(room, now = Date.now()) {
  if (!room || room.status === 'complete' || room.status === 'cancelled') return false
  let changed = false

  // Unlocked lobby states: check 60s disconnect timeout, vote deadline, confirm deadline
  if (room.status === 'open' || room.status === 'voting' || room.status === 'confirming') {
    const expiredTokens = room.seats
      .filter(s => isHuman(s) && now - (s.lastSeen || room.createdAt) >= LOBBY_DISCONNECT_MS)
      .map(s => s.token)

    if (expiredTokens.length) {
      if (room.status === 'confirming') {
        abortConfirm(room, expiredTokens, now)
        return true
      }
      const drop = new Set(expiredTokens)
      room.seats = room.seats.filter(s => !drop.has(s.token))
      if (room.status === 'voting') {
        cancelVote(room, now)
      } else {
        syncHost(room)
        if (!humansOf(room).length) {
          room.status = 'cancelled'
          room.finishedAt = now
        }
        room.v++
      }
      return true
    }

    if (room.status === 'voting' && room.vote && now >= room.vote.deadline) {
      cancelVote(room, now)
      return true
    }

    if (room.status === 'confirming' && room.confirm && now >= room.confirm.deadline) {
      const unready = room.seats
        .filter(s => isHuman(s) && !room.confirm.ready[s.token])
        .map(s => s.token)
      if (unready.length) {
        abortConfirm(room, unready, now)
        return true
      }
    }
    return changed
  }

  // Locked or Playing match
  const match = room.match
  if (!match) return false

  // Check 90s disconnect timeout for humans in active match
  for (const p of match.players) {
    if (p.role === 'human' && !p.forfeited && !p.left) {
      if (match.stage === 'final' && !match.tables.some(t => (t.id === 'final' || t.id === 'hiburan') && t.seats.includes(p.rosterId) && t.status !== 'complete')) continue
      const since = p.disconnectedAt ?? p.lastSeen ?? match.lockedAt
      if (now - since >= MATCH_DISCONNECT_MS) {
        forfeitPlayer(room, p.rosterId, now, 'disconnect_timeout')
        changed = true
      }
    }
  }

  // If all humans have left/forfeited, close shared session cleanly
  const remainingHumans = match.players.filter(p => p.role === 'human' && !p.forfeited)
  if (!remainingHumans.length && match.stage !== 'complete') {
    // Allow bot-only final simulation ONLY in non-official modes if desired; otherwise close cleanly
    match.stage = 'complete'
    match.finishedAt = now
    room.status = 'cancelled'
    room.finishedAt = now
    room.v++
    return true
  }

  // Finalize hiburan seats when transition countdown ends
  if (match.stage === 'final' && !match.hiburanResolved) {
    finalizeHiburanSeats(room, now)
    if (match.stage === 'complete') return true
  }

  // Ensure all tables in current stage are ready before starting any
  const scheduled = match.tables.filter(t => t.status === 'scheduled')
  const stageHold = scheduled.some(t => !t.ready)

  for (const table of match.tables) {
    if (table.status === 'complete') continue
    if (table.status !== 'playing') {
      if (table.status === 'scheduled' && stageHold) continue
      if (table.startsAt == null || now < table.startsAt) continue
      beginRound(match, table, now)
      table.revision = (table.revision || 0) + 1
      if (room.status === 'locked') room.status = 'playing'
      room.v++
      changed = true
    }
    if (checkTurnTimeout(room, table, now)) {
      changed = true
      continue
    }
    const g = table.game
    if (g && g.phase !== 'end') {
      const seat = g.turn
      const p = match.players[table.seats[seat]]
      if (p && (p.role !== 'human' || p.forfeited)) {
        bot(g)
        afterAction(table, seat, now)
        room.v++
        changed = true
      }
    }
  }

  if (advanceMatchStage(room, now)) changed = true
  return changed
}

export function tickAllTournaments(store, now = Date.now()) {
  let changed = false
  for (const [id, room] of store) {
    if (tickTournamentRoom(room, now)) changed = true
    // Clean up old finished/cancelled rooms after 30 minutes
    if ((room.status === 'complete' || room.status === 'cancelled') && room.finishedAt && now - room.finishedAt > 1800000) {
      store.delete(id)
      changed = true
    }
  }
  return changed
}

function findActiveSeatForAccount(store, {playerId, account, excludeId = null}) {
  if (!playerId && !account) return null
  for (const room of store.values()) {
    if (room.id === excludeId) continue
    if (room.status === 'complete' || room.status === 'cancelled') continue
    if (room.match) {
      const p = room.match.players.find(x =>
        x.role === 'human' && !x.forfeited && !x.left &&
        ((account && x.account === account) || (playerId && x.playerId === playerId))
      )
      if (p && !room.match.tables.some(t => t.id==='final' && t.status==='complete' && t.seats.includes(p.rosterId)))
        return {room, token: p.token, locked: true}
    } else {
      const s = room.seats.find(x =>
        isHuman(x) && ((account && x.account === account) || (playerId && x.playerId === playerId))
      )
      if (s) return {room, token: s.token, locked: false}
    }
  }
  return null
}

function findRoomByCode(store, code) {
  const target = String(code || '').trim().toUpperCase()
  if (!target) return null
  for (const room of store.values()) {
    if (room.code === target || room.id === code) return room
  }
  return null
}

function publicRoomSummary(room) {
  const host = room.seats.find(s => s.token === room.hostToken) || room.seats[0]
  const botCount = room.seats.filter(s => s.role !== 'human').length
  const count = room.seats.length
  return {
    id: room.id,
    code: room.code,
    name: room.name,
    hostName: host?.name || room.hostName || 'Tuan rumah',
    hostAvatar: host?.avatar ?? 0,
    size: room.size,
    count,
    remaining: Math.max(0, room.size - count),
    botCount,
    mode: previewRewardMode(room),
    status: room.status,
    canJoin: room.status === 'open' && count < room.size,
    createdAt: room.createdAt,
    sharedAt: room.sharedAt || 0
  }
}

export function listPublicTournaments(store, now = Date.now()) {
  tickAllTournaments(store, now)
  const visible = [...store.values()].filter(r =>
    r.access === 'public' &&
    (r.status === 'open' || r.status === 'voting' || r.status === 'confirming') &&
    r.seats.length > 0
  )
  visible.sort((a, b) => {
    const aOpen = a.status === 'open' && a.seats.length < a.size ? 1 : 0
    const bOpen = b.status === 'open' && b.seats.length < b.size ? 1 : 0
    if (aOpen !== bOpen) return bOpen - aOpen
    const aUrg = a.size === 4 ? (a.size - a.seats.length === 1 ? 1 : 0) : (a.size - a.seats.length <= 2 ? 1 : 0)
    const bUrg = b.size === 4 ? (b.size - b.seats.length === 1 ? 1 : 0) : (b.size - b.seats.length <= 2 ? 1 : 0)
    if (aUrg !== bUrg) return bUrg - aUrg
    if (b.seats.length !== a.seats.length) return b.seats.length - a.seats.length
    return a.createdAt - b.createdAt
  })
  return visible.map(publicRoomSummary)
}

function findQuickCandidate(store, size, now) {
  tickAllTournaments(store, now)
  const eligible = [...store.values()].filter(r =>
    r.access === 'public' &&
    r.size === size &&
    r.status === 'open' &&
    r.seats.length < r.size &&
    r.seats.every(s => s.role === 'human')
  )
  eligible.sort((a, b) => (b.seats.length - a.seats.length) || (a.createdAt - b.createdAt))
  const mapped = eligible.map(publicRoomSummary)
  return {room: mapped[0] || null, alternatives: mapped.slice(0, 5)}
}

export function getPublicPromo(store, now = Date.now()) {
  tickAllTournaments(store, now)
  const eligible = [...store.values()].filter(r =>
    r.access === 'public' &&
    r.status === 'open' &&
    r.seats.length > 0 &&
    r.seats.length < r.size &&
    r.seats.every(s => s.role === 'human')
  )
  if (!eligible.length) return null
  const isUrgent = r => r.size === 4 ? (r.size - r.seats.length === 1) : (r.size - r.seats.length <= 2)
  eligible.sort((a, b) => {
    const au = isUrgent(a) ? 1 : 0
    const bu = isUrgent(b) ? 1 : 0
    if (au !== bu) return bu - au
    const as = a.sharedAt && now - a.sharedAt < 120000 ? 1 : 0
    const bs = b.sharedAt && now - b.sharedAt < 120000 ? 1 : 0
    if (as !== bs) return bs - as
    const ar = a.size - a.seats.length
    const br = b.size - b.seats.length
    if (ar !== br) return ar - br
    return a.createdAt - b.createdAt
  })
  const best = eligible[0]
  return {...publicRoomSummary(best), urgent: isUrgent(best)}
}

export function tournamentOnlineView(room, viewerToken, now = Date.now()) {
  const base = {
    now,
    id: room.id,
    code: room.code,
    name: room.name,
    access: room.access,
    size: room.size,
    mode: room.match ? room.match.mode : previewRewardMode(room),
    status: room.status,
    v: room.v,
    createdAt: room.createdAt,
    waitChoiceAt: room.waitChoiceAt,
    canPropose: room.status === 'open' && now >= room.waitChoiceAt,
    isHost: viewerToken != null && room.hostToken === viewerToken,
    myToken: viewerToken || null,
    seats: room.seats.map(s => ({
      name: s.name,
      avatar: s.avatar,
      outfit: s.outfit,
      accessory: s.accessory || 0,
      role: s.role,
      isMe: s.token === viewerToken,
      isHost: s.token === room.hostToken,
      ready: room.confirm ? !!room.confirm.ready[s.token] : false,
      vote: room.vote ? (room.vote.votes[s.token] || null) : null
    })),
    vote: room.vote ? {
      id: room.vote.id,
      type: room.vote.type,
      deadline: room.vote.deadline,
      yesCount: Object.values(room.vote.votes).filter(v => v === 'yes').length,
      totalHumans: humansOf(room).length,
      myVote: room.vote.votes[viewerToken] || null
    } : null,
    confirm: room.confirm ? {
      id: room.confirm.id,
      deadline: room.confirm.deadline,
      readyCount: room.seats.filter(s => room.confirm.ready[s.token]).length,
      totalSeats: room.seats.length,
      myReady: !!room.confirm.ready[viewerToken]
    } : null
  }

  if (!room.match) return base

  const match = room.match
  const mePlayer = match.players.find(p => p.token === viewerToken) || null
  const myRosterId = mePlayer ? mePlayer.rosterId : -1

  // Finalists can see the podium while consolation continues.
  const finalDone = match.tables.some(t => t.id === 'final' && t.status === 'complete')
  const stillPlaying = match.tables.some(t => t.id === 'hiburan' && t.seats.includes(myRosterId) && t.status !== 'complete')
  const showPodium = finalDone && !stillPlaying
  // Build privacy-safe tables (Section 5 & T05: hide other table's cards, live scores & tieOrder until settled)
  const tables = match.tables.map(table => {
    const seatIdx = myRosterId >= 0 ? table.seats.indexOf(myRosterId) : -1
    const stageSettled = match.stage === 'complete' || (match.stage === 'final' && (table.id === 'A' || table.id === 'B'))
    const visible = seatIdx >= 0 || stageSettled || (showPodium && table.id === 'final')
    const summary = {
      id: table.id,
      seats: table.seats,
      status: table.status,
      ready: table.ready,
      revision: table.revision || 0,
      round: table.game?.round ?? table.rounds.length,
      limit: table.limit,
      startsAt: table.startsAt
    }
    if (visible) {
      summary.cancelled = !!table.cancelled
      summary.standings = table.cancelled ? [] : table.status === 'complete'
        ? rankedEligible(match, table).map((r,i) => ({...r, rank:i+1}))
        : standings(table)
      summary.rounds = table.rounds
      summary.tieOrder = table.tieOrder
    } else {
      summary.hidden = true
    }
    if (seatIdx >= 0 && table.game) {
      summary.game = view(table.game, seatIdx)
    }
    return summary
  })

  return {
    ...base,
    match: structuredClone({
      id: match.id,
      name: match.name,
      mode: match.mode,
      edition: match.edition,
      createdAt: match.createdAt,
      lockedAt: match.lockedAt,
      finishedAt: match.finishedAt,
      downgraded: match.downgraded,
      shortParticipation: match.shortParticipation,
      notice: match.notice,
      size: room.size,
      stage: showPodium ? 'complete' : match.stage,
      hiburanResolved: !!match.hiburanResolved,
      champion: match.champion,
      myId: myRosterId,
      myForfeited: !!mePlayer?.forfeited,
      myAutoTurns: mePlayer?.autoTurns || 0,
      myHiburanChoice: mePlayer?.hiburanChoice || null,
      players: match.players.map(p => ({
        id: p.rosterId,
        name: p.name,
        avatar: p.avatar,
        outfit: p.outfit,
        accessory: p.accessory,
        role: p.role,
        bot: p.bot,
        forfeited: p.forfeited,
        isMe: p.rosterId === myRosterId
      })),
      tables
    })
  }
}

export function handleTournamentApi(store, b, now = Date.now(), {verified = null, regularRooms = null, invites = null} = {}) {
  tickAllTournaments(store, now)

  const playerId = typeof b.playerId === 'string' ? b.playerId.replace(/[^A-Z0-9-]/g, '').slice(0, 16) : ''
  const account = verified?.playerId || verified?.player_id || null
  const name = cleanName(b.name)
  const avatar = playerAvatars.includes(b.avatar) ? b.avatar : 0
  const outfit = Number.isInteger(b.outfit) && b.outfit >= 0 && b.outfit <= 8 ? b.outfit : 0
  const accessory = [1, 2, 3, 4, 5].includes(b.accessory) ? b.accessory : 0

  if (b.op === 't_list') {
    return {list: listPublicTournaments(store, now), promo: getPublicPromo(store, now)}
  }

  if (b.op === 't_quick') {
    const size = b.size === 8 ? 8 : b.size === 4 ? 4 : fail('Pilih 4 atau 8 pemain')
    return findQuickCandidate(store, size, now)
  }

  if (b.op === 't_suggest') {
    const size = b.size === 8 ? 8 : b.size === 4 ? 4 : fail('Pilih 4 atau 8 pemain')
    const {room} = findQuickCandidate(store, size, now)
    return {suggestion: room}
  }

  if (b.op === 't_inspect') {
    const room = findRoomByCode(store, b.code)
    if (!room || room.access !== 'public' || room.match || room.status === 'complete' || room.status === 'cancelled') {
      fail('Ruang publik tidak tersedia')
    }
    return {...tournamentOnlineView(room, null, now), readOnly: true}
  }

  if (b.op === 't_active') {
    const active = findActiveSeatForAccount(store, {playerId, account})
    if (!active) return {active: null}
    return {
      active: {
        id: active.room.id,
        code: active.room.code,
        name: active.room.name,
        status: active.room.status,
        size: active.room.size,
        count: active.room.seats.length,
        locked: active.locked,
        token: active.token,
        confirming: active.room.status === 'confirming' ? {
          id: active.room.confirm.id,
          deadline: active.room.confirm.deadline,
          myReady: !!active.room.confirm.ready[active.token]
        } : null
      }
    }
  }

  if (b.op === 't_create') {
    const size = b.size === 8 ? 8 : b.size === 4 ? 4 : fail('Pilih 4 atau 8 pemain')
    const access = b.access === 'public' ? 'public' : 'private'

    // Enforce one active seat per account (Section 1 & T15)
    const existing = findActiveSeatForAccount(store, {playerId, account})
    if (existing) {
      if (existing.locked) fail('Kamu masih punya turnamen aktif')
      if (!b.leavePrevious) fail('Kamu masih duduk di lobi ' + existing.room.name)
      handleTournamentApi(store, {op: 't_leave', code: existing.room.code, token: existing.token, playerId}, now, {verified})
    }

    let code = hex(3)
    while (findRoomByCode(store, code) || regularRooms?.has(code)) code = hex(3)
    const id = 't-' + now.toString(36) + '-' + hex(2).toLowerCase()
    const token = hex(24).toLowerCase()
    const seat = {
      token,
      playerId,
      account,
      name,
      avatar,
      outfit,
      accessory,
      role: 'human',
      joinedAt: now,
      lastSeen: now
    }
    const room = {
      id,
      code,
      name: 'Piala ' + name,
      access,
      size,
      rulesVersion: 1,
      rewardVersion: 1,
      createdAt: now,
      waitChoiceAt: now + LOBBY_WAIT_CHOICE_MS,
      lockedAt: null,
      finishedAt: null,
      hostToken: token,
      hostName: name,
      status: 'open',
      v: 1,
      seats: [seat],
      vote: null,
      confirm: null,
      match: null
    }
    store.set(id, room)
    return tournamentOnlineView(room, token, now)
  }

  if (b.op === 't_join') {
    const room = findRoomByCode(store, b.code)
    if (!room) fail('Turnamen tidak ditemukan atau tautan sudah kedaluwarsa')
    if (room.status === 'complete' || room.status === 'cancelled') fail('Turnamen sudah berakhir')

    // Check if already in this room (reconnect!)
    if (room.match) {
      const existingP = room.match.players.find(p =>
        (b.token && p.token === b.token) ||
        (account && p.account === account) ||
        (playerId && p.playerId === playerId)
      )
      if (existingP?.left || existingP?.forfeited) fail('Kursi sudah dilepas')
      if (existingP) {
        existingP.lastSeen = now
        existingP.disconnectedAt = null
        return tournamentOnlineView(room, existingP.token, now)
      }
      fail('Turnamen sudah terkunci dan sedang berlangsung')
    }

    const existingSeat = room.seats.find(s =>
      isHuman(s) && (
        (b.token && s.token === b.token) ||
        (account && s.account === account) ||
        (playerId && s.playerId === playerId)
      )
    )
    if (existingSeat) {
      existingSeat.lastSeen = now
      existingSeat.name = name
      existingSeat.avatar = avatar
      existingSeat.outfit = outfit
      existingSeat.accessory = accessory
      return tournamentOnlineView(room, existingSeat.token, now)
    }

    if (room.status === 'voting') fail('Ruang sedang voting, tunggu sebentar')
    if (room.status === 'confirming' || room.seats.length >= room.size) fail('Kursi turnamen sudah penuh')

    // Enforce one active seat per account
    const other = findActiveSeatForAccount(store, {playerId, account, excludeId: room.id})
    if (other) {
      if (other.locked) fail('Kamu masih punya turnamen aktif')
      if (!b.leavePrevious) fail('Kamu masih duduk di lobi ' + other.room.name)
      handleTournamentApi(store, {op: 't_leave', code: other.room.code, token: other.token, playerId}, now, {verified})
    }

    const token = hex(24).toLowerCase()
    room.seats.push({
      token,
      playerId,
      account,
      name,
      avatar,
      outfit,
      accessory,
      role: 'human',
      joinedAt: now,
      lastSeen: now
    })
    room.v++

    // When room becomes full, start 30s readiness confirmation immediately
    if (room.seats.length === room.size) {
      startConfirm(room, now)
    }
    return tournamentOnlineView(room, token, now)
  }

  if (b.op === 't_invite') {
    if (!invites) fail('Undangan tidak tersedia')
    const toId = String(b.toPlayerId || '').trim().toUpperCase()
    if (!/^PLR-[A-F0-9]{6}$/.test(playerId) || !/^PLR-[A-F0-9]{6}$/.test(toId)) fail('ID Pemain tidak valid')
    if (toId === playerId) fail('Tidak bisa mengundang diri sendiri')
    const room = findRoomByCode(store, b.code)
    if (!room || room.status !== 'open') fail('Turnamen tidak bisa menerima undangan saat ini')
    const cur = (invites.get(toId) || []).filter(inv => !(inv.fromId === playerId && inv.code === room.code))
    cur.unshift({
      id: hex(6).toLowerCase(),
      fromId: playerId,
      fromName: name,
      fromAvatar: avatar,
      code: room.code,
      isPrivate: room.access === 'private',
      isTournament: true,
      tName: room.name,
      tSize: room.size,
      at: now
    })
    invites.set(toId, cur.slice(0, 5))
    return {ok: true}
  }

  const room = findRoomByCode(store, b.code || b.id)
  if (!room) fail('Turnamen tidak ditemukan')

  let token = b.token
  // Resolve seat or player
  const seat = room.seats.find(s => s.token === token)
  const player = room.match?.players.find(p => p.token === token) || null
  if (!seat && !player) fail('Sesi turnamen berakhir')

  if (seat) seat.lastSeen = now
  if (player) {
    player.lastSeen = now
    player.disconnectedAt = null
  }

  if (b.op === 't_poll') {
    return tournamentOnlineView(room, token, now)
  }

  if (b.op === 't_leave') {
    if (!room.match) {
      if (room.status === 'confirming') {
        abortConfirm(room, [token], now)
      } else {
        room.seats = room.seats.filter(s => s.token !== token)
        if (room.status === 'voting') {
          cancelVote(room, now)
        } else {
          syncHost(room)
          if (!humansOf(room).length) {
            room.status = 'cancelled'
            room.finishedAt = now
          }
          room.v++
        }
      }
      return {ok: true, left: true}
    }
    // In active match: if already eliminated in semifinal & leaving before final/hiburan, not a forfeit!
    const match = room.match
    const finalTbl = match.tables.find(t => t.id === 'final')
    if (match.stage === 'final' && finalTbl && !finalTbl.seats.includes(player.rosterId)) {
      const hibTbl = match.tables.find(t => t.id === 'hiburan')
      if (!hibTbl || !hibTbl.seats.includes(player.rosterId) || hibTbl.status === 'scheduled' || hibTbl.status === 'complete') {
        player.hiburanChoice = 'leave'
        player.left = true
        room.v++
        return {ok: true, left: true}
      }
    }
    forfeitPlayer(room, player.rosterId, now, 'leave')
    tickTournamentRoom(room, now)
    return {ok: true, left: true, forfeited: true}
  }

  if (b.op === 't_propose') {
    if (room.status !== 'open') fail('Usulan hanya bisa dikirim saat lobi terbuka')
    if (room.hostToken !== token) fail('Hanya tuan rumah yang bisa mengirim usulan')
    if (now < room.waitChoiceAt) fail('Pilihan tersedia setelah 90 detik menunggu')

    const proposal = b.proposal || b.type
    const humans = humansOf(room)
    if (proposal === 'practice') {
      if (humans.length !== 1) fail('Pindah ke latihan hanya saat kamu sendirian')
      room.seats = []
      room.status = 'cancelled'
      room.finishedAt = now
      room.v++
      return {ok: true, switchToPractice: true, size: room.size}
    }

    if (proposal === 'shrink4') {
      if (room.size !== 8 || humans.length > 4) fail('Ubah ke 4 pemain hanya untuk ruang 8 dengan maksimal 4 manusia')
    } else if (proposal === 'add_bots') {
      if (humans.length < 2 || room.seats.length >= room.size) fail('Tambah bot butuh minimal 2 manusia dan masih ada kursi kosong')
    } else {
      fail('Usulan tidak dikenal')
    }

    room.status = 'voting'
    room.vote = {
      id: 'vot-' + hex(4).toLowerCase(),
      type: proposal,
      proposerToken: token,
      createdAt: now,
      deadline: now + VOTE_MS,
      votes: {[token]: 'yes'}
    }
    room.v++

    // Single human case: proposer's yes suffices immediately
    if (humans.every(h => room.vote.votes[h.token] === 'yes')) {
      applyApprovedVote(room, now)
    }
    return tournamentOnlineView(room, token, now)
  }

  if (b.op === 't_vote') {
    if (room.status !== 'voting' || !room.vote) return tournamentOnlineView(room, token, now)
    if (b.voteId && b.voteId !== room.vote.id) return tournamentOnlineView(room, token, now)
    const choice = b.choice === 'yes' ? 'yes' : 'no'
    room.vote.votes[token] = choice
    room.v++

    if (choice === 'no') {
      cancelVote(room, now)
      return tournamentOnlineView(room, token, now)
    }
    const humans = humansOf(room)
    if (humans.every(h => room.vote.votes[h.token] === 'yes')) {
      applyApprovedVote(room, now)
    }
    return tournamentOnlineView(room, token, now)
  }

  if (b.op === 't_share') {
    if (room.access !== 'public' || room.status !== 'open') fail('Hanya ruang publik terbuka yang bisa dibagikan ke kampung')
    room.sharedAt = now
    room.v++
    return {ok: true, sharedAt: now}
  }

  if (b.op === 't_ready') {
    if (room.status !== 'confirming' || !room.confirm) return tournamentOnlineView(room, token, now)
    // Section 3 & T04: ignore responses from stale confirmation sessions
    if (b.confirmId && b.confirmId !== room.confirm.id) return tournamentOnlineView(room, token, now)
    if (b.ready === false) {
      abortConfirm(room, [token], now)
      return {ok: true, left: true}
    }
    room.confirm.ready[token] = true
    room.v++
    if (room.seats.every(s => room.confirm.ready[s.token])) {
      lockTournament(room, now, {holdTable: b._holdTable || null})
    }
    return tournamentOnlineView(room, token, now)
  }

  if (b.op === 't_hiburan') {
    const match = room.match
    if (!match || match.stage !== 'final' || match.hiburanResolved) {
      return tournamentOnlineView(room, token, now)
    }
    const finalTbl = match.tables.find(t => t.id === 'final')
    if (!finalTbl || finalTbl.seats.includes(player.rosterId)) fail('Kamu berada di meja final')
    if (player.left || player.forfeited) fail('Kursi sudah dilepas')
    player.hiburanChoice = b.join ? 'join' : 'leave'
    room.v++
    return tournamentOnlineView(room, token, now)
  }

  if (b.op === 't_move') {
    const match = room.match
    if (!match || !player) fail('Pertandingan belum aktif')
    if (player.forfeited) fail('Kursimu sudah diambil alih pengganti')
    const table = match.tables.find(t => t.seats.includes(player.rosterId) && t.status === 'playing')
    if (!table || !table.game) fail('Ronde belum dimulai')
    if (table.startsAt && now < table.startsAt) fail('Pertandingan belum dimulai')
    if (b.tableId != null) {
      if (b.tableId !== table.id || b.revision !== (table.revision || 0)) fail('Meja berubah')
    } else if (b.v != null && b.v !== room.v) fail('Meja berubah')
    const seatIdx = table.seats.indexOf(player.rosterId)
    if (table.game.turn !== seatIdx) fail('Di luar giliran')
    if (checkTurnTimeout(room, table, now)) {
      advanceMatchStage(room, now)
      fail('Waktu giliran habis')
    }
    commit(table.game, seatIdx, b.a, b.c)
    player.autoTurns = 0
    player.disconnectedAt = null
    afterAction(table, seatIdx, now)
    room.v++
    advanceMatchStage(room, now)
    return tournamentOnlineView(room, token, now)
  }

  fail('Perintah turnamen tidak dikenal')
}

function applyApprovedVote(room, now) {
  const type = room.vote.type
  room.vote = null
  if (type === 'shrink4') {
    room.size = 4
    room.status = 'open'
    room.v++
    if (room.seats.length === 4) {
      startConfirm(room, now)
    }
  } else if (type === 'add_bots') {
    const used = room.seats.map(s => s.name)
    let idx = 0
    while (room.seats.length < room.size) {
      const prof = pickBotProfile(used, idx++)
      used.push(prof.name)
      room.seats.push({
        token: 'bot-' + hex(4).toLowerCase(),
        playerId: null,
        account: null,
        name: prof.name,
        avatar: prof.avatar,
        outfit: prof.outfit,
        accessory: 0,
        role: 'bot_fill',
        joinedAt: now,
        lastSeen: now
      })
    }
    // Section 3: approving vote does NOT replace readiness confirmation
    startConfirm(room, now)
  }
}
