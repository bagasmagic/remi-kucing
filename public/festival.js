import {startBotTournament} from './tournament.js'
import {applyTournamentSettlement, sanitizeTournament} from './tournament-rewards.js'

export const FESTIVAL_RESUME_MS = 24 * 3600 * 1000
const WIB_OFFSET_MS = 7 * 3600 * 1000
const DAY_MS = 24 * 3600 * 1000

export const FESTIVAL_STORY = [
  {
    chapter: 1,
    trigger: 'arrival',
    title: 'Papan berdebu',
    trace: 'Foto pembukaan',
    speaker: 'Boba',
    avatar: 4,
    lines: [
      'Boba mengelap papan juara lama di sudut Pos Ronda. Baris terakhirnya masih kosong.',
      'Oyen menunjuk baris itu. Hujan dulu menghentikan laga saat kartunya tinggal satu.'
    ]
  },
  {
    chapter: 2,
    trigger: 'draw',
    title: 'Skor di balik bon',
    trace: 'Bon ditempel di sudut papan',
    speaker: 'Cimol',
    avatar: 3,
    lines: [
      'Cimol mengeluarkan bon gorengan yang sudah dilipat rapi.',
      'Catatan skor di baliknya menunjukkan Oyen justru tertinggal lima poin saat hujan turun.'
    ]
  },
  {
    chapter: 3,
    trigger: 'after_semi',
    title: 'Satu ronde lagi',
    trace: 'Foto empat warga di bawah payung',
    speaker: 'Mochi',
    avatar: 1,
    lines: [
      'Mochi membalik bon itu dan menemukan janji mereka untuk menuntaskan pertandingan.',
      'Keempat warga dulu bersepakat melanjutkan laga di bawah payung saat malam cerah.'
    ]
  },
  {
    chapter: 4,
    trigger: 'final',
    title: 'Akhirnya tamat',
    trace: 'Foto pemenang dan tanda tangan peserta',
    speaker: 'Oyen',
    avatar: 8,
    lines: [
      'Oyen membawa tikar yang sudah ditambal. Laga Malam Kentongan akhirnya selesai.'
    ]
  }
]

export function festivalClosingQuote(championName, playerWon) {
  if (playerWon) return 'Ya sudah, namamu dulu yang ditulis. Spidolnya sini, biar aku yang nulis.'
  if (championName === 'Oyen') return 'Nah, kali ini ada fotonya!'
  return 'Nama ' + (championName || 'pemenang') + ' resmi masuk papan ronda malam ini.'
}

function firstFridayWindowWib(year, monthIndex) {
  // Compute in UTC shifted by +7h (WIB)
  const firstDayDow = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay()
  // Friday is 5
  const offsetDays = (5 - firstDayDow + 7) % 7
  const fridayDate = 1 + offsetDays
  // Friday 18:00 WIB = UTC 11:00
  const startAt = Date.UTC(year, monthIndex, fridayDate, 18, 0, 0) - WIB_OFFSET_MS
  // Sunday 22:00 WIB = Friday + 2 days at 22:00 WIB
  const endAt = Date.UTC(year, monthIndex, fridayDate + 2, 22, 0, 0) - WIB_OFFSET_MS
  const edition = year + '-' + String(monthIndex + 1).padStart(2, '0')
  return {edition, startAt, endAt}
}

export function formatWibRange(startAt, endAt) {
  const fmt = ms => {
    const d = new Date(ms + WIB_OFFSET_MS)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    const day = d.getUTCDate()
    const mon = months[d.getUTCMonth()]
    const yr = d.getUTCFullYear()
    const hh = String(d.getUTCHours()).padStart(2, '0')
    const mm = String(d.getUTCMinutes()).padStart(2, '0')
    return {day, mon, yr, hh, mm}
  }
  const s = fmt(startAt)
  const e = fmt(endAt)
  if (s.mon === e.mon && s.yr === e.yr) {
    return s.day + '–' + e.day + ' ' + s.mon + ' ' + s.yr + ', ' + s.hh + '.' + s.mm + '–' + e.hh + '.' + e.mm + ' WIB'
  }
  return s.day + ' ' + s.mon + '–' + e.day + ' ' + e.mon + ' ' + e.yr + ', ' + s.hh + '.' + s.mm + '–' + e.hh + '.' + e.mm + ' WIB'
}

export function festivalCalendar(now = Date.now(), override = null) {
  let win
  if (override && override.edition && Number.isFinite(override.startAt) && Number.isFinite(override.endAt)) {
    win = {edition: String(override.edition), startAt: override.startAt, endAt: override.endAt}
  } else {
    const wib = new Date(now + WIB_OFFSET_MS)
    const yr = wib.getUTCFullYear()
    const mo = wib.getUTCMonth()
    const cur = firstFridayWindowWib(yr, mo)
    if (now <= cur.endAt) {
      win = cur
    } else {
      const nextMo = mo === 11 ? 0 : mo + 1
      const nextYr = mo === 11 ? yr + 1 : yr
      win = firstFridayWindowWib(nextYr, nextMo)
    }
  }

  let phase = 'closed'
  if (now >= win.startAt && now <= win.endAt) phase = 'open'
  else if (now >= win.startAt - DAY_MS && now < win.startAt) phase = 'h1'
  else if (now >= win.startAt - 2 * DAY_MS && now < win.startAt - DAY_MS) phase = 'h2'
  else if (now >= win.startAt - 3 * DAY_MS && now < win.startAt - 2 * DAY_MS) phase = 'h3'

  return {
    edition: win.edition,
    title: 'Malam Kentongan',
    subtitle: 'Nama di Papan Ronda',
    phase,
    startAt: win.startAt,
    endAt: win.endAt,
    dateRangeText: formatWibRange(win.startAt, win.endAt),
    now
  }
}

export function defaultFestivalRecord(edition) {
  return {
    edition: String(edition),
    startedAt: 0,
    expiresAt: 0,
    attemptUsed: false,
    completed: false,
    semiCleared: false,
    reachedFinal: false,
    finalExpiredPaid: false,
    storySeen: [],
    kentonganPlayed: false,
    winnerName: '',
    myRank: null,
    myScore: 0,
    recoveryGranted: false,
    sessionCorrupt: false
  }
}

export function getFestivalRecord(user, edition) {
  user.tournament = sanitizeTournament(user.tournament)
  const existing = user.tournament.festival?.[edition]
  return existing ? {...defaultFestivalRecord(edition), ...existing} : defaultFestivalRecord(edition)
}

export function saveFestivalRecord(user, record) {
  user.tournament = sanitizeTournament(user.tournament)
  user.tournament.festival = user.tournament.festival || {}
  user.tournament.festival[record.edition] = {...defaultFestivalRecord(record.edition), ...record}
  return user.tournament.festival[record.edition]
}

export function unlockFestivalChapter(user, edition, chapter) {
  const rec = getFestivalRecord(user, edition)
  if (!rec.storySeen.includes(chapter)) {
    rec.storySeen = [...rec.storySeen, chapter].sort((a, b) => a - b)
    saveFestivalRecord(user, rec)
  }
  return rec
}

export function pauseFestivalSession(cup, now = Date.now()) {
  if (!cup || cup.mode !== 'festival') return null
  const snap = structuredClone(cup)
  for (const tb of snap.tables) {
    if (tb.game && tb.game.deadline) {
      tb.pausedTurnRemaining = Math.max(1000, tb.game.deadline - now)
    }
    if (tb.startsAt && tb.status !== 'playing' && tb.status !== 'complete') {
      tb.pausedStartsRemaining = Math.max(0, tb.startsAt - now)
    }
  }
  snap.pausedAt = now
  return snap
}

export function resumeFestivalSession(snap, now = Date.now()) {
  if (!snap || typeof snap !== 'object' || !Array.isArray(snap.tables) || !Array.isArray(snap.players)) {
    return null
  }
  const cup = structuredClone(snap)
  for (const tb of cup.tables) {
    if (tb.game && Number.isFinite(tb.pausedTurnRemaining)) {
      tb.game.deadline = now + Math.max(1000, tb.pausedTurnRemaining)
      delete tb.pausedTurnRemaining
    }
    if (Number.isFinite(tb.pausedStartsRemaining) && tb.status !== 'playing' && tb.status !== 'complete') {
      tb.startsAt = now + tb.pausedStartsRemaining
      delete tb.pausedStartsRemaining
    }
  }
  delete cup.pausedAt
  return cup
}

export function festivalStatusForUser(user, now = Date.now(), {override = null, savedSession = null} = {}) {
  const cal = festivalCalendar(now, override)
  user.tournament = sanitizeTournament(user.tournament)

  // Check if there is an active unfinished edition (could be previous edition still inside its 24h resume window after Sunday close!)
  let activeEdition = cal.edition
  let rec = getFestivalRecord(user, cal.edition)
  for (const [ed, r] of Object.entries(user.tournament.festival || {})) {
    if (r.attemptUsed && !r.completed && r.expiresAt > now) {
      activeEdition = ed
      rec = getFestivalRecord(user, ed)
      break
    }
  }

  const withinResume = rec.attemptUsed && !rec.completed && rec.expiresAt > now
  const expired = rec.attemptUsed && !rec.completed && rec.expiresAt > 0 && now >= rec.expiresAt
  const expiredFinalPending = expired && rec.reachedFinal && !rec.finalExpiredPaid
  const hasValidSession = !!(savedSession && savedSession.edition === activeEdition && Array.isArray(savedSession.tables))
  const canResume = withinResume && hasValidSession
  const canRecover = withinResume && !hasValidSession
  const canStartRewarded = cal.phase === 'open' && !rec.attemptUsed
  const canReplay = cal.phase === 'open' && rec.attemptUsed && (rec.completed || expired)

  let statusLabel = 'Jadwal berikutnya: ' + cal.dateRangeText
  if (canResume) statusLabel = 'Lanjutkan sesi sebelum batas 24 jam'
  else if (canRecover) statusLabel = 'Akses pengganti tersedia selama 24 jam'
  else if (canStartRewarded) statusLabel = 'Terbuka sampai ' + cal.dateRangeText
  else if (canReplay) statusLabel = 'Kesempatan berhadiah sudah dipakai'
  else if (cal.phase === 'h1') statusLabel = 'Dimulai besok, ' + cal.dateRangeText
  else if (cal.phase === 'h2' || cal.phase === 'h3') statusLabel = 'Segera hadir, ' + cal.dateRangeText

  return {
    cal,
    edition: activeEdition,
    record: rec,
    canStartRewarded,
    canResume,
    canRecover,
    canReplay,
    expired,
    expiredFinalPending,
    statusLabel
  }
}

export function startFestivalRun(user, now = Date.now(), {override = null, replay = false, recovery = false, deferDeal = false} = {}) {
  const status = festivalStatusForUser(user, now, {override})
  const edition = recovery ? status.edition : status.cal.edition
  const rec = getFestivalRecord(user, edition)

  if (!replay && !recovery) {
    if (status.cal.phase !== 'open') throw Error('Malam Kentongan sedang tutup')
    if (rec.attemptUsed) throw Error('Kesempatan berhadiah edisi ini sudah dipakai')
  }
  if (recovery) {
    if (!rec.attemptUsed || rec.completed || now >= rec.expiresAt) {
      throw Error('Akses pemulihan tidak tersedia')
    }
  }

  // Exact same tournament ID per edition guarantees idempotent rewards even on recovery!
  const tid = replay
    ? 'fest-replay-' + edition + '-' + now.toString(36)
    : 'fest-' + edition
  const cup = startBotTournament(8, user, now, {id: tid, mode: 'festival', edition})
  cup.replay = !!replay

  if (replay && !status.canReplay) throw Error('Main ulang belum tersedia')
  if (!replay && !recovery && deferDeal) {
    cup.awaitingDeal = true
    return {cup, record: rec}
  }
  if (!replay) {
    if (!rec.attemptUsed) {
      rec.attemptUsed = true
      rec.startedAt = now
      rec.expiresAt = now + FESTIVAL_RESUME_MS
    }
    if (recovery) rec.recoveryGranted = true
    if (!rec.storySeen.includes(1)) rec.storySeen = [...rec.storySeen, 1]
    if (!rec.storySeen.includes(2)) rec.storySeen = [...rec.storySeen, 2]
    rec.storySeen.sort((a, b) => a - b)
    saveFestivalRecord(user, rec)
  }

  return {cup, record: rec}
}

export function registerFestivalDeal(user, cup, now, override = null) {
  const status = festivalStatusForUser(user, now, {override})
  if (!cup.awaitingDeal || !status.canStartRewarded || cup.edition !== status.edition) return false
  const rec = status.record
  rec.attemptUsed = true
  rec.startedAt = now
  rec.expiresAt = now + FESTIVAL_RESUME_MS
  rec.storySeen = [...new Set([...rec.storySeen,1,2])]
  saveFestivalRecord(user,rec)
  delete cup.awaitingDeal
  return true
}

export function settleExpiredFestivalFinal(user, edition, now = Date.now(), {creditFn = null, confirmed = true} = {}) {
  const rec = getFestivalRecord(user, edition)
  if (!rec.attemptUsed || rec.completed || rec.finalExpiredPaid) return null
  if (!rec.expiresAt || now < rec.expiresAt) return null

  if (!rec.reachedFinal && !rec.semiCleared) {
    rec.completed = true
    saveFestivalRecord(user, rec)
    return {expiredWithoutFinal: true, coinsAdded: 0}
  }

  // T13: Finalist expired before finishing -> 30 coins + photo with finalist frame in album
  const synthetic = {
    id: 'fest-' + edition,
    mode: 'festival',
    size: 8,
    edition,
    stage: 'complete',
    festivalExpiredFinal: rec.reachedFinal,
    festivalExpiredSemi: !rec.reachedFinal,
    champion: null,
    players: [{name: user.name || 'Kamu', avatar: user.avatar || 0, outfit: user.outfit || 0, bot: false}],
    tables: []
  }
  const res = applyTournamentSettlement(user, synthetic, {playerId: 0, now, creditFn, confirmed})
  rec.finalExpiredPaid = true
  rec.completed = true
  saveFestivalRecord(user, rec)
  return res
}
