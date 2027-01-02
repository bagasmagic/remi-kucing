import {standings} from './tournament.js'

export const TOURNAMENT_MODES = ['practice', 'public', 'public_mixed', 'private', 'festival']
export const ROUND_PLAY_COIN = 12
export const ROUND_WIN_COIN = 32
export const PUBLIC_4_COINS = {1: 90, 2: 65, 3: 50, 4: 35}
export const PUBLIC_8_COINS = {1: 160, 2: 115, 3: 85, 4: 60, semifinal_exit: 30, hiburan_done: 15}
export const FESTIVAL_COINS = {1: 120, 2: 90, 3: 75, 4: 60, semifinal_exit: 30}

export const TROPHIES = {
  'ikan-emas': {id: 'ikan-emas', name: 'Piala Ikan Emas ★', desc: 'Juara turnamen publik 4 pemain', tier: 'gold4', size: 4},
  'mahkota-jawara': {id: 'mahkota-jawara', name: 'Piala Mahkota Jawara ★★', desc: 'Juara turnamen publik 8 pemain', tier: 'gold8', size: 8, shinyAt: 10},
  'laga-sahabat': {id: 'laga-sahabat', name: 'Piala Laga Sahabat', desc: 'Juara ruang undangan atau publik campuran', tier: 'wood', size: null},
  'kentongan': {id: 'kentongan', name: 'Piala Kentongan', desc: 'Juara festival kampung', tier: 'festival', size: 8}
}

export const MEDALS = {
  'perak-4': {id: 'perak-4', name: 'Medali Perak 4 Pemain', place: 2, size: 4},
  'perunggu-4': {id: 'perunggu-4', name: 'Medali Perunggu 4 Pemain', place: 3, size: 4},
  'perak-8': {id: 'perak-8', name: 'Medali Perak 8 Pemain', place: 2, size: 8},
  'perunggu-8': {id: 'perunggu-8', name: 'Medali Perunggu 8 Pemain', place: 3, size: 8}
}

export const PINS = {
  'pelatih-4': {id: 'pelatih-4', name: 'Pin Pelatih Kucing (4 Pemain)', desc: 'Kemenangan pertama latihan 4 pemain', practice: true, size: 4},
  'pelatih-8': {id: 'pelatih-8', name: 'Pin Pelatih Kucing (8 Pemain)', desc: 'Kemenangan pertama latihan 8 pemain', practice: true, size: 8},
  'juara-festival': {id: 'juara-festival', name: 'Pin Juara Festival', desc: 'Juara festival berhadiah', practice: false, size: 8}
}

export const TITLES = {
  'jago-pos-ronda': {id: 'jago-pos-ronda', name: 'Jago Pos Ronda', desc: 'Juara turnamen publik 4 pemain'},
  'jawara-kampung': {id: 'jawara-kampung', name: 'Jawara Kampung', desc: 'Juara turnamen publik 8 pemain'}
}

export const FRAMES = {
  'emas-kucing': {id: 'emas-kucing', name: 'Bingkai Emas Telinga Kucing', desc: 'Juara turnamen publik 8 pemain'}
}

export const TOURNAMENT_SKINS = {
  6: {id: 6, name: 'Arus Emas', req: 'Juara turnamen publik 4 pemain'},
  7: {id: 7, name: 'Mahkota Jawara', req: 'Juara turnamen publik 8 pemain'},
  8: {id: 8, name: 'Malam Kentongan', req: 'Juara festival kampung'}
}

export const SHELF_SLOTS = ['Kiri', 'Tengah', 'Kanan']

const VALID_TROPHY_IDS = new Set(Object.keys(TROPHIES))
const VALID_MEDAL_IDS = new Set(Object.keys(MEDALS))
const VALID_PIN_IDS = new Set(Object.keys(PINS))
const VALID_TITLE_IDS = new Set(Object.keys(TITLES))
const VALID_FRAME_IDS = new Set(Object.keys(FRAMES))

export function defaultTournamentState() {
  return {
    trophies: {},
    medals: [],
    pins: [],
    titles: [],
    frames: [],
    album: [],
    shelf: [null, null, null],
    activeTitle: null,
    activeFrame: null,
    activeMedal: null,
    history: [],
    festival: {},
    grants: [],
    paidKeys: []
  }
}

function cleanStr(v, max = 64) {
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

function cleanInt(v, fallback = 0) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.trunc(n) : fallback
}

function cleanShelf(rawShelf, trophies) {
  const seen = new Set()
  const out = [null, null, null]
  if (!Array.isArray(rawShelf)) return out
  for (let i = 0; i < 3; i++) {
    const id = rawShelf[i]
    if (typeof id === 'string' && VALID_TROPHY_IDS.has(id) && trophies[id] && !seen.has(id)) {
      out[i] = id
      seen.add(id)
    }
  }
  return out
}

function cleanHistoryEntry(h) {
  if (!h || typeof h !== 'object') return null
  const id = cleanStr(h.id, 64)
  if (!id) return null
  const mode = TOURNAMENT_MODES.includes(h.mode) ? h.mode : 'practice'
  const size = h.size === 8 ? 8 : 4
  return {
    id,
    name: cleanStr(h.name, 64) || defaultTournamentName(mode, size),
    mode,
    size,
    edition: cleanStr(h.edition, 32) || null,
    finishedAt: Math.max(0, cleanInt(h.finishedAt, 0)),
    champion: !!h.champion,
    championName: cleanStr(h.championName, 24),
    rank: Number.isInteger(h.rank) && h.rank >= 1 && h.rank <= 8 ? h.rank : null,
    stageLabel: cleanStr(h.stageLabel, 40),
    finalScore: cleanInt(h.finalScore, 0),
    coins: Math.max(0, cleanInt(h.coins, 0)),
    coinNote: cleanStr(h.coinNote, 80),
    rewards: Array.isArray(h.rewards) ? h.rewards.slice(0, 12).map(r => ({
      kind: cleanStr(r?.kind, 20),
      id: cleanStr(String(r?.id ?? ''), 32),
      label: cleanStr(r?.label, 48),
      dest: cleanStr(r?.dest, 24)
    })).filter(r => r.label) : [],
    tieNotes: Array.isArray(h.tieNotes) ? h.tieNotes.slice(0, 8).map(s => cleanStr(s, 80)).filter(Boolean) : [],
    finalRows: Array.isArray(h.finalRows) ? h.finalRows.slice(0, 4).map(r => ({
      name: cleanStr(r?.name, 24),
      score: cleanInt(r?.score, 0),
      rank: cleanInt(r?.rank, 0),
      self: !!r?.self
    })) : [],
    semiTables: Array.isArray(h.semiTables) ? h.semiTables.slice(0, 3).map(tb => ({
      id: cleanStr(tb?.id, 16),
      rows: Array.isArray(tb?.rows) ? tb.rows.slice(0, 4).map(r => ({
        name: cleanStr(r?.name, 24),
        score: cleanInt(r?.score, 0),
        rank: cleanInt(r?.rank, 0),
        self: !!r?.self
      })) : []
    })) : [],
    confirmed: !!h.confirmed,
    seen: !!h.seen
  }
}

export function sanitizeTournament(raw) {
  const base = defaultTournamentState()
  if (!raw || typeof raw !== 'object') return base

  const trophies = {}
  if (raw.trophies && typeof raw.trophies === 'object') {
    for (const [id, info] of Object.entries(raw.trophies)) {
      if (!VALID_TROPHY_IDS.has(id) || !info || typeof info !== 'object') continue
      const wins = Math.max(1, cleanInt(info.wins, 1))
      const shiny = !!info.shiny || (TROPHIES[id].shinyAt != null && wins >= TROPHIES[id].shinyAt)
      trophies[id] = {
        id,
        wins,
        firstAt: Math.max(0, cleanInt(info.firstAt, 0)),
        lastAt: Math.max(0, cleanInt(info.lastAt, 0)),
        bestScore: cleanInt(info.bestScore, 0),
        lastScore: cleanInt(info.lastScore, 0),
        lastWinner: cleanStr(info.lastWinner, 24),
        lastSize: info.lastSize === 8 ? 8 : 4,
        shiny
      }
    }
  }

  const filterList = (list, valid) => Array.isArray(list)
    ? [...new Set(list.filter(x => typeof x === 'string' && valid.has(x)))]
    : []

  const medals = filterList(raw.medals, VALID_MEDAL_IDS)
  const pins = filterList(raw.pins, VALID_PIN_IDS)
  const titles = filterList(raw.titles, VALID_TITLE_IDS)
  const frames = filterList(raw.frames, VALID_FRAME_IDS)

  const albumMap = new Map()
  if (Array.isArray(raw.album)) {
    for (const item of raw.album) {
      if (!item || typeof item !== 'object') continue
      const id = cleanStr(item.id, 64)
      if (!id || albumMap.has(id)) continue
      albumMap.set(id, {
        id,
        title: cleanStr(item.title, 48) || 'Kenangan turnamen',
        mode: TOURNAMENT_MODES.includes(item.mode) ? item.mode : 'private',
        size: item.size === 8 ? 8 : 4,
        date: Math.max(0, cleanInt(item.date, 0)),
        winner: cleanStr(item.winner, 24),
        edition: cleanStr(item.edition, 32) || null,
        framed: !!item.framed
      })
    }
  }

  const historyMap = new Map()
  if (Array.isArray(raw.history)) {
    for (const h of raw.history) {
      const clean = cleanHistoryEntry(h)
      if (clean && !historyMap.has(clean.id)) historyMap.set(clean.id, clean)
    }
  }
  const history = [...historyMap.values()]
    .sort((a, b) => (b.finishedAt - a.finishedAt) || b.id.localeCompare(a.id))
    .slice(0, 50)

  const grants = Array.isArray(raw.grants)
    ? [...new Set(raw.grants.filter(x => typeof x === 'string' && x.length > 0 && x.length <= 100))].slice(-256)
    : []
  const paidKeys = Array.isArray(raw.paidKeys)
    ? [...new Set(raw.paidKeys.filter(x => typeof x === 'string' && x.length > 0 && x.length <= 100))].slice(-256)
    : []

  const shelf = cleanShelf(raw.shelf, trophies)
  const activeTitle = typeof raw.activeTitle === 'string' && titles.includes(raw.activeTitle) ? raw.activeTitle : null
  const activeFrame = typeof raw.activeFrame === 'string' && frames.includes(raw.activeFrame) ? raw.activeFrame : null
  const activeMedal = typeof raw.activeMedal === 'string' && medals.includes(raw.activeMedal) ? raw.activeMedal : null

  const festival = {}
  if (raw.festival && typeof raw.festival === 'object') {
    for (const [ed, r] of Object.entries(raw.festival).slice(0, 24)) {
      const edition = cleanStr(ed, 32)
      if (!edition || !r || typeof r !== 'object') continue
      festival[edition] = {
        edition,
        startedAt: Math.max(0, cleanInt(r.startedAt, 0)),
        expiresAt: Math.max(0, cleanInt(r.expiresAt, 0)),
        attemptUsed: !!r.attemptUsed,
        completed: !!r.completed,
        semiCleared: !!r.semiCleared,
        reachedFinal: !!r.reachedFinal,
        finalExpiredPaid: !!r.finalExpiredPaid,
        storySeen: Array.isArray(r.storySeen) ? [...new Set(r.storySeen.filter(n => Number.isInteger(n) && n >= 1 && n <= 4))].sort((a, b) => a - b) : [],
        kentonganPlayed: !!r.kentonganPlayed,
        winnerName: cleanStr(r.winnerName, 24),
        myRank: Number.isInteger(r.myRank) && r.myRank >= 1 && r.myRank <= 8 ? r.myRank : null,
        myScore: cleanInt(r.myScore, 0),
        recoveryGranted: !!r.recoveryGranted
      }
    }
  }

  return {
    trophies,
    medals,
    pins,
    titles,
    frames,
    album: [...albumMap.values()].sort((a, b) => b.date - a.date).slice(0, 40),
    shelf,
    activeTitle,
    activeFrame,
    activeMedal,
    history,
    festival,
    grants,
    paidKeys
  }
}

export function defaultTournamentName(mode, size) {
  if (mode === 'festival') return 'Festival Kampung ' + size + ' Pemain'
  if (mode === 'public') return 'Turnamen Publik ' + size + ' Pemain'
  if (mode === 'public_mixed') return 'Turnamen Campuran ' + size + ' Pemain'
  if (mode === 'private') return 'Turnamen Undangan ' + size + ' Pemain'
  return 'Turnamen Latihan ' + size + ' Pemain'
}

export function validateTournamentCredit(amount, meta) {
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 160) return false
  if (!meta || typeof meta !== 'object') return false
  const {mode, size, stage} = meta
  if (!TOURNAMENT_MODES.includes(mode) || (size !== 4 && size !== 8)) return false
  if (mode === 'public') {
    if (size === 4) return amount === PUBLIC_4_COINS[stage]
    if (stage === 'participation') return amount === 30
    return amount === PUBLIC_8_COINS[stage]
  }
  if (mode === 'festival') {
    return amount === FESTIVAL_COINS[stage]
  }
  if (stage === 'round') {
    return amount === ROUND_PLAY_COIN || amount === ROUND_WIN_COIN
  }
  return false
}

export function calculateTournamentPlan(t, playerId = 0) {
  const mode = TOURNAMENT_MODES.includes(t.mode) ? t.mode : 'practice'
  const size = t.size === 8 || t.tables.some(x => x.id === 'A') || t.players.length === 8 ? 8 : 4
  // A completed table can still be private from this participant.
  const rows = tb => tb.hidden ? [] : tb.standings ?? standings(tb)
  const edition = t.edition || null
  const tid = String(t.id || 'cup-legacy')
  const suffix = edition ? ':' + edition : ''
  const final = t.tables.find(x => x.id === 'final')
  const semis = t.tables.filter(x => x.id === 'A' || x.id === 'B')
  const hiburan = t.tables.find(x => x.id === 'hiburan')
  const finalRows = final && final.status === 'complete' ? rows(final) : []
  const finalRow = finalRows.find(r => r.id === playerId) || null
  const mySemi = semis.find(x => x.seats.includes(playerId)) || null
  const mySemiRows = mySemi && mySemi.status === 'complete' ? rows(mySemi) : []
  const mySemiRow = mySemiRows.find(r => r.id === playerId) || null
  const hiburanRows = hiburan && hiburan.status === 'complete' ? rows(hiburan) : []
  const hiburanRow = hiburanRows.find(r => r.id === playerId) || null

  const coinGrants = []
  const itemGrants = []
  let coinNote = ''

  const addCoin = (stageKey, amount, metaStage) => {
    if (!(amount > 0)) return
    coinGrants.push({
      key: 'tcoin:' + tid + suffix + ':' + stageKey,
      amount,
      meta: {mode, size, stage: metaStage}
    })
  }
  const addItem = (kind, id, label, dest, extra = {}) => {
    itemGrants.push({
      key: 'tgrant:' + tid + suffix + ':' + kind + ':' + id,
      kind,
      id,
      label,
      dest,
      ...extra
    })
  }

  if (t.replay) {
    return {coinGrants: [], itemGrants: [], totalCoins: 0, skipHistory: true, snapshot: null}
  }

  const mePlayer = t.players?.[playerId] || null
  const isForfeited = !!mePlayer?.forfeited
  const isRoundRate = mode === 'practice' || mode === 'private' || mode === 'public_mixed'

  if (isForfeited) {
    if (mode === 'public' && mySemiRow?.rank > 2 && hiburan?.seats.includes(playerId))
      addCoin('semi:exit', PUBLIC_8_COINS.semifinal_exit, 'semifinal_exit')
    coinNote = 'Terputus dari turnamen'
  } else if (isRoundRate) {
    let played = 0
    let won = 0
    for (const tb of t.tables) {
      if (!tb.seats.includes(playerId)) continue
      for (const r of tb.rounds || []) {
        played++
        const isWin = r.winner === playerId
        if (isWin) won++
        addCoin(tb.id + ':r' + r.round, isWin ? ROUND_WIN_COIN : ROUND_PLAY_COIN, 'round')
      }
    }
    if (played > 0) {
      coinNote = won > 0
        ? played + ' ronde (' + won + ' menang)'
        : played + ' ronde selesai'
    }
  } else if (mode === 'public') {
    if (size === 4 && finalRow) {
      addCoin('final:rank' + finalRow.rank, PUBLIC_4_COINS[finalRow.rank], finalRow.rank)
      coinNote = 'Peringkat ' + finalRow.rank + ' publik 4 pemain'
    } else if (size === 8) {
      if (t.shortParticipation && (!final || final.seats.includes(playerId))) {
        addCoin('final:participation', 30, 'participation')
        coinNote = 'Koin partisipasi publik 8 pemain'
      } else if (finalRow) {
        addCoin('final:rank' + finalRow.rank, PUBLIC_8_COINS[finalRow.rank], finalRow.rank)
        coinNote = t.downgraded
          ? 'Peringkat ' + finalRow.rank + ' final publik (tanpa hadiah eksklusif)'
          : 'Peringkat ' + finalRow.rank + ' publik 8 pemain'
      } else if (mySemiRow && final && !final.seats.includes(playerId)) {
        addCoin('semi:exit', PUBLIC_8_COINS.semifinal_exit, 'semifinal_exit')
        if (hiburanRow) {
          addCoin('hiburan:done', PUBLIC_8_COINS.hiburan_done, 'hiburan_done')
          coinNote = 'Tersisih semifinal + selesai meja hiburan'
        } else {
          coinNote = 'Tersisih semifinal'
        }
      }
    }
  } else if (mode === 'festival') {
    if (t.festivalExpiredFinal || t.festivalExpiredSemi) {
      addCoin('semi:exit', FESTIVAL_COINS.semifinal_exit, 'semifinal_exit')
      coinNote = t.festivalExpiredFinal ? 'Batas waktu final berakhir' : 'Tersisih semifinal'
    } else if (finalRow) {
      addCoin('final:rank' + finalRow.rank, FESTIVAL_COINS[finalRow.rank], finalRow.rank)
      coinNote = 'Peringkat ' + finalRow.rank + ' festival'
    } else if (mySemiRow && final && !final.seats.includes(playerId)) {
      addCoin('semi:exit', FESTIVAL_COINS.semifinal_exit, 'semifinal_exit')
      coinNote = 'Tersisih semifinal festival'
    }
  }

  const isChampion = !isForfeited && t.stage === 'complete' && t.champion === playerId && finalRow?.rank === 1
  const championName = t.champion != null ? (t.players[t.champion]?.name || '') : ''
  const finalScore = finalRow ? finalRow.score : hiburanRow ? hiburanRow.score : mySemiRow ? mySemiRow.score : 0

  if ((t.stage === 'complete' || t.leftAfterSemi) && !isForfeited && !t.shortParticipation) {
    if (mode === 'public' && size === 4) {
      if (isChampion) {
        addItem('trophy', 'ikan-emas', TROPHIES['ikan-emas'].name, 'shelf', {score: finalScore, winner: championName, size: 4})
        addItem('title', 'jago-pos-ronda', 'Gelar Jago Pos Ronda', 'profile')
        addItem('skin', 6, 'Motif Arus Emas', 'cards')
      } else if (finalRow?.rank === 2) {
        addItem('medal', 'perak-4', MEDALS['perak-4'].name, 'profile')
      } else if (finalRow?.rank === 3) {
        addItem('medal', 'perunggu-4', MEDALS['perunggu-4'].name, 'profile')
      }
    } else if (mode === 'public' && size === 8) {
      if (t.downgraded) {
        if (isChampion) {
          addItem('trophy', 'laga-sahabat', TROPHIES['laga-sahabat'].name, 'shelf', {score: finalScore, winner: championName, size: 8})
        }
      } else if (isChampion) {
        addItem('trophy', 'mahkota-jawara', TROPHIES['mahkota-jawara'].name, 'shelf', {score: finalScore, winner: championName, size: 8})
        addItem('title', 'jawara-kampung', 'Gelar Jawara Kampung', 'profile')
        addItem('frame', 'emas-kucing', FRAMES['emas-kucing'].name, 'profile')
        addItem('skin', 7, 'Motif Mahkota Jawara', 'cards')
      } else if (finalRow?.rank === 2) {
        addItem('medal', 'perak-8', MEDALS['perak-8'].name, 'profile')
      } else if (finalRow?.rank === 3) {
        addItem('medal', 'perunggu-8', MEDALS['perunggu-8'].name, 'profile')
      }
    } else if (mode === 'private' || mode === 'public_mixed') {
      if (isChampion) {
        addItem('trophy', 'laga-sahabat', TROPHIES['laga-sahabat'].name, 'shelf', {score: finalScore, winner: championName, size})
      }
      if (mode === 'private' && (finalRow || mySemiRow)) {
        addItem('album', tid, 'Foto Kenangan Laga', 'album', {title: defaultTournamentName(mode, size), mode, size, winner: championName})
      }
    } else if (mode === 'practice') {
      if (isChampion) {
        const pinId = size === 8 ? 'pelatih-8' : 'pelatih-4'
        addItem('pin', pinId, PINS[pinId].name, 'shelf')
      }
    } else if (mode === 'festival') {
      if (isChampion) {
        addItem('trophy', 'kentongan', TROPHIES['kentongan'].name, 'shelf', {score: finalScore, winner: championName, size})
        addItem('pin', 'juara-festival', PINS['juara-festival'].name, 'shelf')
        addItem('skin', 8, 'Motif Malam Kentongan', 'cards')
      }
      if (t.festivalExpiredFinal || finalRow) {
        addItem('album', tid, 'Foto Berbingkai Finalis', 'album', {title: 'Malam Kentongan ' + (edition || ''), mode, size, winner: championName, edition, framed: true})
      } else if (mySemiRow || t.festivalExpiredSemi) {
        addItem('album', tid, 'Foto Bersama Festival', 'album', {title: 'Malam Kentongan ' + (edition || ''), mode, size, winner: championName, edition, framed: false})
      }
    }
  }

  let rank = null
  let stageLabel = ''
  if (finalRow) {
    rank = finalRow.rank
    stageLabel = rank === 1 ? 'Juara 1' : 'Peringkat ' + rank
  } else if (hiburanRow) {
    rank = hiburanRow.rank + 4
    stageLabel = 'Peringkat ' + rank + ' (Hiburan)'
  } else if (mySemiRow) {
    rank = null
    stageLabel = 'Tersisih semifinal'
  }

  const reasonText = {closes: 'Lebih banyak tutup', deductions: 'Pengurang lebih kecil', draw: 'Menang undian'}
  const tieNotes = []
  for (const tb of t.tables) {
    if (tb.status !== 'complete') continue
    for (const r of rows(tb)) {
      if (reasonText[r.aheadBy]) {
        const pName = r.id === playerId ? 'Kamu' : (t.players[r.id]?.name || 'Pemain')
        tieNotes.push((tb.id === 'final' ? 'Final' : tb.id === 'hiburan' ? 'Hiburan' : 'Semifinal ' + tb.id) + ': ' + pName + ', ' + reasonText[r.aheadBy])
      }
    }
  }

  const totalCoins = coinGrants.reduce((sum, g) => sum + g.amount, 0)
  const snapshot = {
    id: tid,
    name: t.name || defaultTournamentName(mode, size),
    mode,
    size,
    edition,
    finishedAt: t.finishedAt || Date.now(),
    champion: isChampion,
    championName,
    rank,
    stageLabel,
    finalScore,
    coins: totalCoins,
    coinNote,
    rewards: itemGrants.map(g => ({kind: g.kind, id: String(g.id), label: g.label, dest: g.dest})),
    tieNotes,
    finalRows: finalRows.map(r => ({
      name: r.id === playerId ? 'Kamu' : (t.players[r.id]?.name || 'Pemain'),
      score: r.score,
      rank: r.rank,
      self: r.id === playerId
    })),
    semiTables: [...semis, ...(hiburan ? [hiburan] : [])]
      .filter(tb => tb.status === 'complete' && !tb.hidden)
      .map(tb => ({
        id: tb.id,
        rows: rows(tb).map(r => ({
          name: r.id === playerId ? 'Kamu' : (t.players[r.id]?.name || 'Pemain'),
          score: r.score,
          rank: tb.id === 'hiburan' ? r.rank + 4 : r.rank,
          self: r.id === playerId
        }))
      })),
    confirmed: false,
    seen: false
  }

  return {coinGrants, itemGrants, totalCoins, snapshot}
}

export function applyTournamentSettlement(user, t, {now = Date.now(), creditFn, confirmed = true, playerId = 0} = {}) {
  user.tournament = sanitizeTournament(user.tournament)
  const ts = user.tournament
  const plan = calculateTournamentPlan(t, playerId)
  if (plan.skipHistory) return {entry: null, plan, coinsAdded: 0, itemsAdded: [], replay: true}
  const paid = new Set([...(ts.paidKeys || []), ...(user._receipts || [])])
  const pendingCredits = new Set((user._credits || []).map(x => x[0] + ':' + x[2]))
  const granted = new Set(ts.grants || [])

  // 1. Save settled history entry BEFORE writing rewards (only when complete).
  let entry = null
  if (t.stage === 'complete' || t.leftAfterSemi) {
    const existing = ts.history.find(h => h.id === plan.snapshot.id)
    if (existing) {
      entry = existing
      if (confirmed) entry.confirmed = true
    } else {
      entry = {...plan.snapshot, finishedAt: t.finishedAt || now, confirmed: !!confirmed}
      ts.history = [entry, ...ts.history].slice(0, 50)
    }
  }

  // 2. Apply coin grants idempotently per deterministic grant key.
  let coinsAdded = 0
  for (const g of plan.coinGrants) {
    const receiptKey = 'tournament:' + g.key
    if (paid.has(g.key) || paid.has(receiptKey) || pendingCredits.has(receiptKey)) continue
    if (creditFn) creditFn(user, 'tournament', g.amount, g.key, g.meta)
    else user.coins = (user.coins || 0) + g.amount
    ts.paidKeys.push(g.key)
    paid.add(g.key)
    coinsAdded += g.amount
  }
  ts.paidKeys = [...new Set(ts.paidKeys)].slice(-256)

  // 3. Apply item/trophy/medal/pin/title/frame/skin/album grants idempotently.
  // Never auto-equip motifs, titles, frames, medals, or shelf slots.
  const itemsAdded = []
  for (const g of plan.itemGrants) {
    if (granted.has(g.key)) continue
    if (g.kind === 'trophy') {
      const prev = ts.trophies[g.id]
      const wins = (prev?.wins || 0) + 1
      const shiny = !!(prev?.shiny) || (TROPHIES[g.id]?.shinyAt != null && wins >= TROPHIES[g.id].shinyAt)
      ts.trophies[g.id] = {
        id: g.id,
        wins,
        firstAt: prev?.firstAt || now,
        lastAt: now,
        bestScore: prev ? Math.max(prev.bestScore, g.score || 0) : (g.score || 0),
        lastScore: g.score || 0,
        lastWinner: g.winner || user.name || 'Kamu',
        lastSize: g.size || TROPHIES[g.id]?.size || 4,
        shiny
      }
      if (shiny && !prev?.shiny) {
        itemsAdded.push({kind: 'trophy_shiny', id: g.id, label: TROPHIES[g.id].name + ' (Berkilau)', dest: 'shelf'})
      }
      itemsAdded.push(g)
    } else if (g.kind === 'medal') {
      if (!ts.medals.includes(g.id)) {
        ts.medals.push(g.id)
        itemsAdded.push(g)
      }
    } else if (g.kind === 'pin') {
      if (!ts.pins.includes(g.id)) {
        ts.pins.push(g.id)
        itemsAdded.push(g)
      }
    } else if (g.kind === 'title') {
      if (!ts.titles.includes(g.id)) {
        ts.titles.push(g.id)
        itemsAdded.push(g)
      }
    } else if (g.kind === 'frame') {
      if (!ts.frames.includes(g.id)) {
        ts.frames.push(g.id)
        itemsAdded.push(g)
      }
    } else if (g.kind === 'skin') {
      if (!Array.isArray(user.skins)) user.skins = [0]
      if (!user.skins.includes(g.id)) {
        user.skins.push(g.id)
        itemsAdded.push(g)
      }
    } else if (g.kind === 'album') {
      const prevAlb = ts.album.find(a => a.id === g.id)
      if (!prevAlb) {
        ts.album.unshift({
          id: g.id,
          title: g.title || g.label,
          mode: g.mode || 'private',
          size: g.size || 4,
          date: now,
          winner: g.winner || '',
          edition: g.edition || null,
          framed: !!g.framed
        })
        ts.album = ts.album.slice(0, 40)
        itemsAdded.push(g)
      } else if (g.framed && !prevAlb.framed) {
        prevAlb.framed = true
        itemsAdded.push(g)
      }
    }
    ts.grants.push(g.key)
    granted.add(g.key)
  }
  ts.grants = [...new Set(ts.grants)].slice(-256)

  return {entry, plan, coinsAdded, itemsAdded}
}

export function setShelfSlot(user, slotIndex, trophyId) {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex > 2) return false
  user.tournament = sanitizeTournament(user.tournament)
  const ts = user.tournament
  if (trophyId == null || trophyId === '') {
    ts.shelf[slotIndex] = null
    return true
  }
  if (!VALID_TROPHY_IDS.has(trophyId) || !ts.trophies[trophyId]) return false
  // Guarantee a trophy appears at most once across the 3 shelf slots.
  for (let i = 0; i < 3; i++) {
    if (ts.shelf[i] === trophyId) ts.shelf[i] = null
  }
  ts.shelf[slotIndex] = trophyId
  return true
}

export function hostShelfPayload(user) {
  const ts = sanitizeTournament(user?.tournament)
  const details = {}
  for (const id of ts.shelf) {
    if (id && ts.trophies[id]) {
      const info = ts.trophies[id]
      details[id] = {
        id,
        name: TROPHIES[id].name,
        wins: info.wins,
        lastAt: info.lastAt,
        lastScore: info.lastScore,
        lastWinner: info.lastWinner || user?.name || 'Pemain',
        lastSize: info.lastSize,
        shiny: !!info.shiny
      }
    }
  }
  return {shelf: [...ts.shelf], details}
}

export function reconcileTournament(localRaw, cloudRaw) {
  const a = sanitizeTournament(localRaw)
  const b = sanitizeTournament(cloudRaw)

  const trophies = {}
  for (const id of new Set([...Object.keys(a.trophies), ...Object.keys(b.trophies)])) {
    const x = a.trophies[id], y = b.trophies[id]
    if (x && !y) trophies[id] = {...x}
    else if (y && !x) trophies[id] = {...y}
    else {
      const wins = Math.max(x.wins, y.wins)
      const latest = x.lastAt >= y.lastAt ? x : y
      trophies[id] = {
        id,
        wins,
        firstAt: x.firstAt && y.firstAt ? Math.min(x.firstAt, y.firstAt) : (x.firstAt || y.firstAt),
        lastAt: Math.max(x.lastAt, y.lastAt),
        bestScore: Math.max(x.bestScore, y.bestScore),
        lastScore: latest.lastScore,
        lastWinner: latest.lastWinner,
        lastSize: latest.lastSize,
        shiny: x.shiny || y.shiny || (TROPHIES[id]?.shinyAt != null && wins >= TROPHIES[id].shinyAt)
      }
    }
  }

  const historyMap = new Map()
  for (const h of [...b.history, ...a.history]) {
    const prev = historyMap.get(h.id)
    if (!prev) historyMap.set(h.id, {...h})
    else {
      historyMap.set(h.id, {
        ...prev,
        ...h,
        confirmed: prev.confirmed || h.confirmed,
        seen: prev.seen || h.seen
      })
    }
  }

  const albumMap = new Map()
  for (const item of [...b.album, ...a.album]) {
    const prev = albumMap.get(item.id)
    if (!prev) albumMap.set(item.id, {...item})
    else albumMap.set(item.id, {...prev, ...item, framed: !!(prev.framed || item.framed)})
  }

  const festival = {}
  for (const ed of new Set([...Object.keys(b.festival || {}), ...Object.keys(a.festival || {})])) {
    const x = a.festival?.[ed], y = b.festival?.[ed]
    if (x && !y) festival[ed] = {...x}
    else if (y && !x) festival[ed] = {...y}
    else {
      festival[ed] = {
        edition: ed,
        startedAt: x.startedAt && y.startedAt ? Math.min(x.startedAt, y.startedAt) : (x.startedAt || y.startedAt || 0),
        expiresAt: Math.max(x.expiresAt || 0, y.expiresAt || 0),
        attemptUsed: !!(x.attemptUsed || y.attemptUsed),
        completed: !!(x.completed || y.completed),
        semiCleared: !!(x.semiCleared || y.semiCleared),
        reachedFinal: !!(x.reachedFinal || y.reachedFinal),
        finalExpiredPaid: !!(x.finalExpiredPaid || y.finalExpiredPaid),
        storySeen: [...new Set([...(y.storySeen || []), ...(x.storySeen || [])])].sort((m, n) => m - n),
        kentonganPlayed: !!(x.kentonganPlayed || y.kentonganPlayed),
        winnerName: x.winnerName || y.winnerName || '',
        myRank: x.myRank ?? y.myRank ?? null,
        myScore: Math.max(x.myScore || 0, y.myScore || 0),
        recoveryGranted: !!(x.recoveryGranted || y.recoveryGranted)
      }
    }
  }

  const medals = [...new Set([...b.medals, ...a.medals])]
  const pins = [...new Set([...b.pins, ...a.pins])]
  const titles = [...new Set([...b.titles, ...a.titles])]
  const frames = [...new Set([...b.frames, ...a.frames])]

  const shelfSource = a.shelf.some(Boolean) ? a.shelf : b.shelf
  return sanitizeTournament({
    trophies,
    medals,
    pins,
    titles,
    frames,
    album: [...albumMap.values()],
    shelf: cleanShelf(shelfSource, trophies),
    activeTitle: a.activeTitle || b.activeTitle,
    activeFrame: a.activeFrame || b.activeFrame,
    activeMedal: a.activeMedal || b.activeMedal,
    history: [...historyMap.values()],
    grants: [...new Set([...b.grants, ...a.grants])],
    paidKeys: [...new Set([...b.paidKeys, ...a.paidKeys])],
    festival
  })
}
