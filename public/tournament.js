import {bot, commit, deal, expireTurn, minDecksFor, view} from './game.js'

const TURN_MS = 30000
const EXTRA_MS = 15000
const ROUND_BREAK_MS = 12000
const FINAL_WAIT_MS = 20000
const opponents = [
  ['Oyen', 8, 4], ['Mochi', 1, 1], ['Boba', 4, 3], ['Cimol', 3, 2],
  ['Nala', 5, 3], ['Ucil', 6, 5], ['Kiko', 7, 1]
]

function shuffle(ids) {
  const result = [...ids]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// Participant IDs are roster indexes, independent of names and table seats.
// The tie draw is made once per stage, before any cards are dealt.
function makeTable(id, seats, startsAt) {
  return {
    id, seats, startsAt, limit: id === 'final' ? 3 : 2,
    tieOrder: shuffle(seats), rounds: [], extraUsed: [],
    status: 'scheduled', game: null
  }
}

export function startBotTournament(size, player, now = Date.now(), {id, mode = 'practice', edition = null} = {}) {
  if (size !== 4 && size !== 8) throw new RangeError('Pilih 4 atau 8 pemain')
  const players = [
    {name: player.name, avatar: player.avatar, outfit: player.outfit ?? 0, bot: false},
    ...opponents.slice(0, size - 1).map(([name, avatar, outfit]) => ({name, avatar, outfit, bot: true}))
  ]
  const seats = shuffle(players.map((_, i) => i))
  const startsAt = now + 5000
  const tables = size === 4
    ? [makeTable('final', seats, startsAt)]
    : [makeTable('A', seats.slice(0, 4), startsAt), makeTable('B', seats.slice(4), startsAt)]
  const tid = id || ('cup-' + now.toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36))
  return {id: tid, mode, edition, createdAt: now, finishedAt: null, players, tables, stage: size === 4 ? 'final' : 'semifinal', champion: null}
}

const criteria = ['score', 'closes', 'deductions', 'draw']
function compare(a, b) {
  return b.score - a.score || b.closes - a.closes ||
    a.deductions - b.deductions || a.draw - b.draw
}

export function standings(table) {
  const rows = table.seats.map((id, seat) => {
    const row = {id, score: 0, closes: 0, deductions: 0, draw: table.tieOrder.indexOf(id)}
    for (const round of table.rounds) {
      const p = round.results[seat]
      row.score += p.delta
      row.deductions += p.minus + p.fine
      if (round.closedBy === id) row.closes++
    }
    return row
  }).sort(compare)
  return rows.map((row, i) => {
    const next = rows[i + 1]
    const aheadBy = next && criteria.find(key => row[key] !== next[key])
    return {...row, rank: i + 1, aheadBy: aheadBy ?? null}
  })
}

function beginRound(t, table) {
  const scores = new Map(standings(table).map(p => [p.id, p.score]))
  const seats = table.seats.map(id => ({...t.players[id], score: scores.get(id)}))
  table.game = deal(seats, minDecksFor(4), table.rounds.length + 1)
  table.game.fixedRounds = true
  table.game.deadline = table.startsAt + TURN_MS
  table.status = 'playing'
}

function settle(table, now) {
  const g = table.game
  table.rounds.push({
    round: g.round, opener: table.seats[(g.round - 1) % 4],
    winner: g.winner == null ? null : table.seats[g.winner],
    // A surviving player can win without closing. Card number 0 is valid.
    closedBy: g.closed == null ? null : table.seats[g.winner],
    results: g.players.map(({plus, bonus, minus, fine, delta}) => ({plus, bonus, minus, fine, delta}))
  })
  table.status = table.rounds.length === table.limit ? 'complete' : 'break'
  table.startsAt = table.status === 'complete' ? null : now + ROUND_BREAK_MS
}

function advanceStage(t, now) {
  const final = t.tables.at(-1)
  if (final.id === 'final' && final.status === 'complete' && t.champion == null)
    t.champion = standings(final)[0].id
  if (!t.tables.every(table => table.status === 'complete')) return
  if (t.stage === 'semifinal') {
    const finalists = t.tables.flatMap(table => standings(table).slice(0, 2).map(p => p.id))
    t.tables.push(makeTable('final', shuffle(finalists), now + FINAL_WAIT_MS))
    t.stage = 'final'
  } else {
    t.stage = 'complete'
    if (t.finishedAt == null) t.finishedAt = now
  }
}

export function joinConsolation(t, now = Date.now()) {
  const final = t.tables.at(-1)
  if (t.stage !== 'final' || t.tables.length !== 3 || final.seats.includes(0) ||
      final.status !== 'scheduled' || now >= final.startsAt) return false
  const seats = t.tables.slice(0, 2).flatMap(x => standings(x).slice(2).map(p => p.id))
  t.tables.splice(2, 0, makeTable('hiburan', shuffle(seats), final.startsAt))
  return true
}

// Only skip a bot-only final once the human has no remaining rounds.
export function finishBotFinal(t, now = Date.now()) {
  const final = t.tables.at(-1)
  if (t.stage !== 'final' || t.tables.some(x => x.seats.includes(0) && x.status !== 'complete')) return
  for (let i = 0; i < 3000 && t.stage !== 'complete'; i++) {
    now = Math.max(now, final.startsAt)
    tickTournament(t, now)
  }
}

function afterAction(table, seat, now) {
  if (table.game.phase === 'end') settle(table, now)
  else if (table.game.turn !== seat) table.game.deadline = now + TURN_MS
}

function timedOut(table, now) {
  const g = table.game
  if (now < g.deadline) return false
  const id = table.seats[g.turn]
  if (!table.extraUsed.includes(id)) {
    table.extraUsed.push(id)
    g.deadline += EXTRA_MS
  }
  if (now < g.deadline) return false
  const seat = g.turn
  expireTurn(g, now)
  afterAction(table, seat, now)
  return true
}

// The caller supplies the clock and bot pacing. Each tick advances at most
// one normal bot action per table. No UI, wallet or save-slot side effects.
export function tickTournament(t, now = Date.now()) {
  if (t.stage === 'complete') return
  for (const table of t.tables) {
    if (table.status === 'complete') continue
    if (table.status !== 'playing') {
      if (now < table.startsAt) continue
      beginRound(t, table)
    }
    if (timedOut(table, now)) continue
    const g = table.game
    const seat = g.turn
    if (g.players[seat].bot) {
      bot(g)
      afterAction(table, seat, now)
    }
  }
  advanceStage(t, now)
}

export function playTournament(t, action, payload, now = Date.now()) {
  const table = t.tables.find(x => x.status === 'playing' && x.seats.includes(0))
  if (!table) throw Error('Ronde tidak aktif')
  const seat = table.seats.indexOf(0)
  if (table.game.turn !== seat) throw Error('Di luar giliran')
  if (timedOut(table, now)) {
    advanceStage(t, now)
    throw Error('Waktu habis')
  }
  commit(table.game, seat, action, payload)
  afterAction(table, seat, now)
  advanceStage(t, now)
}

// Keep other tables' hands, live scores and tie draws private until the
// stage is settled. Do not return mutable references to the game state.
export function tournamentView(t) {
  const tables = t.tables.map(table => {
    const seat = table.seats.indexOf(0)
    const visible = seat >= 0 || t.stage === 'complete' ||
      (t.stage === 'final' && table.id !== 'final')
    const summary = {
      id: table.id, seats: table.seats, status: table.status,
      round: table.game?.round ?? 0, limit: table.limit, startsAt: table.startsAt
    }
    if (visible) Object.assign(summary, {
      standings: standings(table), rounds: table.rounds, tieOrder: table.tieOrder
    })
    if (seat >= 0 && table.game) summary.game = view(table.game, seat)
    return summary
  })
  return structuredClone({
    id: t.id, mode: t.mode, edition: t.edition ?? null,
    createdAt: t.createdAt ?? null, finishedAt: t.finishedAt ?? null,
    players: t.players, stage: t.stage, champion: t.champion, tables
  })
}
