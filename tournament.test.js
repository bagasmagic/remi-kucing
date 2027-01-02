import test from 'node:test'
import assert from 'node:assert/strict'
import {deal, step, TURN_MS, DEFAULT_RULES} from './public/game.js'
import {
  startBotTournament, tickTournament, playTournament, standings, tournamentView,
  finishBotFinal, joinConsolation
} from './public/tournament.js'

const user = Object.freeze({name:'Oyen', avatar:0, outfit:2, coins:900, score:800, bot:true})
const start = size => startBotTournament(size, user, 0)

function eliminated(){
  const t=start(8)
  for(const [i,x] of t.tables.entries()){
    x.seats=i?[4,5,6,7]:[2,1,0,3]
    x.status='complete'
    x.rounds=[1,2].map(round=>({round,results:x.seats.map((_,k)=>({delta:-k,minus:k,fine:0}))}))
  }
  tickTournament(t,1000)
  return t
}

test('Consolation uses only eliminated players and shares the final countdown',()=>{
  const t=eliminated()
  assert.equal(joinConsolation(t,20999),true)
  assert.equal(joinConsolation(t,20999),false)
  const [,,side,final]=t.tables
  assert.deepEqual(side.seats.slice().sort(),[0,3,6,7])
  assert.deepEqual(final.seats.slice().sort(),[1,2,4,5])
  assert.equal(side.startsAt,final.startsAt)
  finishBotFinal(t,20999)
  assert.equal(final.game,null)
  tickTournament(t,21000)
  assert.equal(final.game.round,1)
  assert.equal(side.game.round,1)
  assert.equal(side.limit,2)
  assert.equal(tournamentView(t).tables.at(-1).standings,undefined)
  // Give the final a head start and keep the player on the side table.
  side.status='break';side.startsAt=1e8
  for(let i=1;i<3000&&t.champion==null;i++)tickTournament(t,21000+i*1000)
  assert.equal(final.status,'complete')
  assert.equal(t.champion,standings(final)[0].id)
  const champion=t.champion
  for(let i=0;i<3000&&t.stage!=='complete';i++)tickTournament(t,1e8+i*50000)
  assert.equal(side.rounds.length,2)
  assert.equal(t.stage,'complete')
  assert.equal(t.champion,champion)
})

test('Expired choice and skipped final never create a consolation result',()=>{
  const t=eliminated()
  assert.equal(joinConsolation(t,21000),false)
  finishBotFinal(t,21000)
  assert.equal(t.stage,'complete')
  assert.equal(t.tables.length,3)
  assert.equal(t.tables[2].rounds.length,3)
  assert.ok(!standings(t.tables[2]).some(r=>r.id===0))
  const direct=start(4)
  assert.equal(joinConsolation(direct,0),false)
  finishBotFinal(direct,0)
  assert.equal(direct.tables[0].game,null)
})

test('Only 4 or 8 seats, one human, no inherited match or wallet state', () => {
  for (const n of [2,3,5,6,7,9,'4',null]) assert.throws(() => start(n), RangeError)
  for (const n of [4,8]) {
    const t = start(n)
    assert.deepEqual(t.players[0], {name:'Oyen', avatar:0, outfit:2, bot:false})
    assert.equal(t.players.filter(p => p.bot).length,n-1)
    assert.deepEqual(t.tables.flatMap(x => x.seats).sort(),t.players.map((_,i)=>i))
    for (const x of t.tables) {
      assert.deepEqual([...x.tieOrder].sort(),[...x.seats].sort())
      assert.equal(x.startsAt,5000)
    }
    tickTournament(t,4999)
    assert.ok(t.tables.every(x=>!x.game))
    assert.throws(()=>playTournament(t,'draw',null,4999))
    tickTournament(t,5000)
    for(const x of t.tables) {
      assert.equal(x.game.round,1)
      assert.deepEqual(x.game.rules,DEFAULT_RULES)
      assert.equal(x.game.deadline,35000)
      assert.ok(x.game.players.every(p=>p.score===0))
    }
  }
})

test('Human actions keep the turn deadline, extension only once per stage',()=>{
  const t=start(4), table=t.tables[0]
  table.seats=[0,1,2,3]
  tickTournament(t,5000)
  const g=table.game
  playTournament(t,'draw',null,34000)
  assert.equal(g.phase,'discard')
  assert.equal(g.deadline,35000)
  tickTournament(t,35000)
  assert.equal(g.deadline,50000)
  tickTournament(t,49999)
  assert.equal(g.turn,0)
  assert.throws(()=>playTournament(t,'discard',g.drawn,50000),/Waktu habis/)
  assert.equal(g.turn,1)
  assert.equal(g.deadline,80000)
  assert.throws(()=>playTournament(t,'draw',null,50001),/Di luar giliran/)
  assert.deepEqual(table.extraUsed,[0])
  // Finish this round, then bring the human back on turn in round 2.
  g.deck=[]
  g.pile=[]
  delete g.offer
  tickTournament(t,51000)
  assert.equal(table.status,'break')
  tickTournament(t,63000)
  assert.equal(table.game.round,2)
  table.game.turn=0
  table.game.phase='draw'
  delete table.game.drawn
  tickTournament(t,table.game.deadline)
  assert.equal(table.game.turn,1)
  assert.deepEqual(table.extraUsed,[0])
})

test('Ordinary matches keep both score limits, fixed rounds ignore both',()=>{
  for (const score of [1000,-1000]) {
    const normal=deal(start(4).players)
    assert.equal(TURN_MS,75000)
    assert.ok(normal.deadline>Date.now()+70000)
    normal.players[0].score=score
    normal.deck=[]
    const fixed=structuredClone(normal)
    fixed.fixedRounds=true
    for (const g of [normal,fixed]) step(g,0,'draw')
    assert.ok(Number.isInteger(normal.champ))
    assert.equal(fixed.phase,'end')
    assert.ok(!('champ' in fixed))
    assert.deepEqual(fixed.players,normal.players)
  }
})

test('Ties use total, actual closes, deductions including fines, then saved draw',()=>{
  const table={seats:[0,1,2,3],tieOrder:[3,2,1,0],rounds:[]}
  const results=[0,1,2,3].map(id=>({delta:-20,minus:20,fine:id===1?10:0}))
  table.rounds.push({winner:3,closedBy:0,results})
  const rows=standings(table)
  assert.deepEqual(rows.map(r=>r.id),[0,3,2,1])
  assert.deepEqual(rows.map(r=>r.aheadBy),['closes','draw','deductions',null])
  table.rounds.push({winner:1,closedBy:null,results:results.map((r,i)=>({...r,delta:i===1?25:0}))})
  assert.equal(standings(table)[0].score,5)
  assert.equal(standings(table)[0].closes,0)
  assert.equal(standings(table)[0].aheadBy,'score')
})

test('Independent tables, no early final, no leaks, final stage starts at zero',()=>{
  const t=start(8)
  const [a,b]=t.tables
  a.seats=[0,1,2,3];b.seats=[4,5,6,7]
  a.tieOrder=[2,1,0,3];b.tieOrder=[7,6,5,4]
  tickTournament(t,5000)
  const v=tournamentView(t)
  assert.equal(typeof v.tables[0].game.players[1].hand,'number')
  assert.equal(typeof v.tables[0].game.deck,'number')
  assert.equal(v.tables[1].game,undefined)
  v.tables[0].game.players[0].hand.length=0
  assert.equal(a.game.players[0].hand.length,7)
  // Force B to finish two rounds while A is still awaiting a draw.
  function exhaust(table,now) {
    const g=table.game
    g.phase='draw';g.deck=[];g.offer=null;g.pile=[]
    g.players.forEach((p,i)=>{p.hand=[];p.groups=[];p.fine=i*600})
    if(g.players[g.turn].bot)tickTournament(t,now)
    else playTournament(t,'draw',null,now)
    assert.equal(g.phase,'end')
    assert.equal(g.champ,undefined)
  }
  exhaust(b,5100)
  tickTournament(t,17099)
  assert.equal(b.status,'break')
  tickTournament(t,17100)
  assert.equal(b.game.round,2)
  assert.equal(b.game.players[1].score,-600)
  exhaust(b,17200)
  assert.equal(b.status,'complete')
  assert.equal(t.stage,'semifinal')
  assert.equal(tournamentView(t).tables[1].standings,undefined)
  exhaust(a,17300)
  tickTournament(t,29300)
  exhaust(a,29400)
  assert.equal(t.stage,'final')
  const final=t.tables[2]
  assert.deepEqual([...final.seats].sort(),[0,1,4,5])
  assert.equal(tournamentView(t).tables[1].standings[1].score,-1200)
  tickTournament(t,49399)
  assert.equal(final.game,null)
  tickTournament(t,49400)
  assert.ok(final.game.players.every(p=>p.score===0))
  assert.deepEqual(final.extraUsed,[])
})

for (const size of [4,8]) test('Full bot simulation, '+size+' seats, JSON resume and stable results',()=>{
  let t=start(size)
  for(let i=0;i<5000 && t.stage!=='complete';i++){
    tickTournament(t,i*1000)
    // Simulate a player using only information available on their own turn.
    const active=t.tables.find(x=>x.status==='playing' && x.seats[x.game.turn]===0)
    if(active){
      const g=tournamentView(t).tables.find(x=>x.id===active.id).game
      const action=g.phase==='ceki'?'ceki':g.phase
      playTournament(t,action,g.drawn,i*1000)
    }
    if(i%100===0)t=JSON.parse(JSON.stringify(t))
  }
  assert.equal(t.stage,'complete')
  assert.deepEqual(t.tables.map(x=>x.rounds.length),size===4?[3]:[2,2,3])
  for(const x of t.tables){
    const points=[0,0,0,0]
    x.rounds.forEach((r,i)=>{
      assert.equal(r.opener,x.seats[i])
      r.results.forEach((p,k)=>{
        assert.equal(p.delta,p.plus+p.bonus-p.minus-p.fine)
        points[k]+=p.delta
      })
    })
    assert.deepEqual(x.game.players.map(p=>p.score),points)
    assert.equal(x.game.champ,undefined)
    assert.equal(x.status,'complete')
  }
  const final=t.tables.at(-1)
  if(size===8){
    const qualified=t.tables.slice(0,2).flatMap(x=>standings(x).slice(0,2).map(r=>r.id))
    assert.deepEqual([...final.seats].sort(),qualified.sort())
  }
  assert.equal(t.champion,standings(final)[0].id)
  const saved=structuredClone(t)
  tickTournament(t,1e8)
  assert.throws(()=>playTournament(t,'draw',null,1e8))
  assert.deepEqual(t,saved)
})

import {
  applyTournamentSettlement, calculateTournamentPlan, setShelfSlot,
  hostShelfPayload, sanitizeTournament, validateTournamentCredit
} from './public/tournament-rewards.js'
import {credit, reconcile} from './public/wallet.js'
import {settle} from './economy.js'
import {cupUI, cupRewardsDialog, cupHistoryList, cupHistoryDetail, trophyShelfDialog, trophyGuestInspectDialog} from './public/tournament-ui.js'

function settledCup({id = 'cup-1', mode = 'public', size = 4, edition = null, humanRank = 1, humanWinsRounds = 1, withHiburan = false} = {}) {
  const t = startBotTournament(size, {name: 'Bagas', avatar: 0, outfit: 1}, 1000, {id, mode, edition})
  if (size === 4) {
    const final = t.tables[0]
    const others = [1, 2, 3]
    const ordered = [...others]
    ordered.splice(humanRank - 1, 0, 0)
    final.seats = ordered
    final.tieOrder = [...ordered]
    final.status = 'complete'
    final.rounds = [1, 2, 3].map(r => ({
      round: r,
      opener: ordered[r - 1],
      winner: r <= humanWinsRounds ? 0 : others[0],
      closedBy: r <= humanWinsRounds ? 0 : others[0],
      results: ordered.map((pid, idx) => ({
        plus: (4 - idx) * 20, bonus: 0, minus: idx * 5, fine: 0,
        delta: (4 - idx) * 20 - idx * 5
      }))
    }))
    t.stage = 'complete'
    t.champion = ordered[0]
    t.finishedAt = 9000
    return t
  }
  const [semiA, semiB] = t.tables
  const eliminated = humanRank > 4
  semiA.seats = eliminated ? [1, 2, 0, 3] : [0, 1, 2, 3]
  semiA.tieOrder = [...semiA.seats]
  semiA.status = 'complete'
  semiA.rounds = [1, 2].map(r => ({
    round: r, opener: semiA.seats[r - 1],
    winner: r <= humanWinsRounds ? 0 : 1,
    closedBy: r <= humanWinsRounds ? 0 : 1,
    results: semiA.seats.map((_, idx) => ({plus: (4 - idx) * 15, bonus: 0, minus: 0, fine: 0, delta: (4 - idx) * 15}))
  }))
  semiB.seats = [4, 5, 6, 7]
  semiB.tieOrder = [4, 5, 6, 7]
  semiB.status = 'complete'
  semiB.rounds = [1, 2].map(r => ({
    round: r, opener: semiB.seats[r - 1], winner: 4, closedBy: 4,
    results: semiB.seats.map((_, idx) => ({plus: (4 - idx) * 15, bonus: 0, minus: 0, fine: 0, delta: (4 - idx) * 15}))
  }))
  if (eliminated && withHiburan) {
    t.tables.push({
      id: 'hiburan', seats: [0, 3, 6, 7], tieOrder: [0, 3, 6, 7], limit: 2,
      status: 'complete', startsAt: null, extraUsed: [], game: null,
      rounds: [1, 2].map(r => ({
        round: r, opener: [0, 3, 6, 7][r - 1], winner: r === 1 ? 0 : 3, closedBy: r === 1 ? 0 : 3,
        results: [0, 1, 2, 3].map(idx => ({plus: (4 - idx) * 10, bonus: 0, minus: 0, fine: 0, delta: (4 - idx) * 10}))
      }))
    })
  }
  const finalSeats = eliminated ? [1, 2, 4, 5] : (() => {
    const others = [1, 4, 5]
    others.splice(humanRank - 1, 0, 0)
    return others
  })()
  t.tables.push({
    id: 'final', seats: finalSeats, tieOrder: [...finalSeats], limit: 3,
    status: 'complete', startsAt: null, extraUsed: [], game: null,
    rounds: [1, 2, 3].map(r => ({
      round: r, opener: finalSeats[r - 1],
      winner: !eliminated && r <= humanWinsRounds ? 0 : finalSeats[0],
      closedBy: !eliminated && r <= humanWinsRounds ? 0 : finalSeats[0],
      results: finalSeats.map((_, idx) => ({plus: (4 - idx) * 20, bonus: 0, minus: 0, fine: 0, delta: (4 - idx) * 20}))
    }))
  })
  t.stage = 'complete'
  t.champion = finalSeats[0]
  t.finishedAt = 9000
  return t
}

test('T09: Payout tables, practice round rate, idempotent settlement & duplicate delivery', () => {
  // Public 4: 90 / 65 / 50 / 35
  for (const [rank, expected] of [[1, 90], [2, 65], [3, 50], [4, 35]]) {
    const t = settledCup({id: 'pub4-' + rank, mode: 'public', size: 4, humanRank: rank})
    assert.equal(calculateTournamentPlan(t).totalCoins, expected)
  }
  // Public 8: 160 / 115 / 85 / 60, semifinal exit 30, +15 with hiburan = 45
  for (const [rank, expected] of [[1, 160], [2, 115], [3, 85], [4, 60]]) {
    const t = settledCup({id: 'pub8-' + rank, mode: 'public', size: 8, humanRank: rank})
    assert.equal(calculateTournamentPlan(t).totalCoins, expected)
  }
  assert.equal(calculateTournamentPlan(settledCup({id: 'pub8-ex', mode: 'public', size: 8, humanRank: 5, withHiburan: false})).totalCoins, 30)
  assert.equal(calculateTournamentPlan(settledCup({id: 'pub8-hib', mode: 'public', size: 8, humanRank: 5, withHiburan: true})).totalCoins, 45)
  // Festival: 120 / 90 / 75 / 60, semifinal exit 30 (no hiburan bonus)
  assert.equal(calculateTournamentPlan(settledCup({id: 'fest-1', mode: 'festival', size: 8, edition: '2027-01', humanRank: 1})).totalCoins, 120)
  assert.equal(calculateTournamentPlan(settledCup({id: 'fest-ex', mode: 'festival', size: 8, edition: '2027-01', humanRank: 5, withHiburan: true})).totalCoins, 30)
  // Practice: 12 per played round, 32 per won round; simulated bot-only final pays 0
  const prac = settledCup({id: 'prac-8-ex', mode: 'practice', size: 8, humanRank: 5, humanWinsRounds: 1, withHiburan: false})
  assert.equal(calculateTournamentPlan(prac).totalCoins, 32 + 12)
  const pracHib = settledCup({id: 'prac-8-hib', mode: 'practice', size: 8, humanRank: 5, humanWinsRounds: 1, withHiburan: true})
  assert.equal(calculateTournamentPlan(pracHib).totalCoins, (32 + 12) + (32 + 12))

  // Idempotent settlement: repeated delivery never doubles coins, wins, or items
  const u = {name: 'Bagas', registered: true, coins: 100, skin: 0, skins: [0], _rev: 0, _receipts: [], _credits: []}
  const pub8Win = settledCup({id: 'pub8-win-1', mode: 'public', size: 8, humanRank: 1})
  const r1 = applyTournamentSettlement(u, pub8Win, {now: 5000, creditFn: credit})
  assert.equal(r1.coinsAdded, 160)
  assert.equal(u.coins, 260)
  assert.equal(u.tournament.trophies['mahkota-jawara'].wins, 1)
  assert.ok(u.skins.includes(7))
  assert.equal(u.skin, 0) // never auto-equipped
  assert.equal(u.tournament.activeTitle, null) // never auto-equipped
  assert.equal(u.tournament.activeFrame, null) // never auto-equipped

  // Repeat exact same tournament settlement
  const r2 = applyTournamentSettlement(u, pub8Win, {now: 6000, creditFn: credit})
  assert.equal(r2.coinsAdded, 0)
  assert.equal(r2.itemsAdded.length, 0)
  assert.equal(u.coins, 260)
  assert.equal(u.tournament.trophies['mahkota-jawara'].wins, 1)
  assert.equal(u.tournament.history.length, 1)

  // Economy server-side settle accepts valid tournament credit & rejects duplicate/forged
  const cloud0 = {coins: 100, _rev: 0, _receipts: [], skins: [0], decor: [], outfits: [], walls: [0], floors: [0], rugs: [0], bag: 0, rounds: 0, questsDone: 0, league: {paidLevel: 0}, tournament: sanitizeTournament(null)}
  const settled = settle(cloud0, {...cloud0, coins: u.coins, skins: [...u.skins], tournament: u.tournament}, u)
  assert.equal(settled.coins, 260)
  assert.throws(() => settle(settled, {...settled, coins: 420}, {...u, _credits: u._credits}), /Transaksi tidak cocok/)
  assert.equal(validateTournamentCredit(999, {mode: 'public', size: 8, stage: 1}), false)

  // 10th official public 8 win unlocks shiny trophy
  for (let k = 2; k <= 10; k++) {
    applyTournamentSettlement(u, settledCup({id: 'pub8-win-' + k, mode: 'public', size: 8, humanRank: 1}), {now: 5000 + k})
  }
  assert.equal(u.tournament.trophies['mahkota-jawara'].wins, 10)
  assert.equal(u.tournament.trophies['mahkota-jawara'].shiny, true)

  // Practice pins separate per size (4 & 8) and separate from public trophies
  const uPrac = {name: 'Bagas', coins: 25, skin: 0, skins: [0]}
  applyTournamentSettlement(uPrac, settledCup({id: 'p4', mode: 'practice', size: 4, humanRank: 1}))
  applyTournamentSettlement(uPrac, settledCup({id: 'p8', mode: 'practice', size: 8, humanRank: 1}))
  assert.deepEqual(uPrac.tournament.pins.sort(), ['pelatih-4', 'pelatih-8'])
  assert.deepEqual(Object.keys(uPrac.tournament.trophies), [])
})

test('T09: Account recovery & multi-device reconcile never doubles or loses tournament rewards', () => {
  const cloud = {
    coins: 260, _rev: 3, _receipts: ['tournament:tcoin:pub8-1:final:rank1'],
    skins: [0, 7], decor: [1], outfits: [0], walls: [0], floors: [0], rugs: [0],
    bag: 0, rounds: 5, wins: 2, matchWins: 1, cekiCatches: 0, jokerCloses: 0, questsDone: 1,
    houseReward: false, league: {paidLevel: 1},
    tournament: sanitizeTournament({
      trophies: {'mahkota-jawara': {id: 'mahkota-jawara', wins: 1, firstAt: 1000, lastAt: 1000, bestScore: 180, lastScore: 180, lastWinner: 'Bagas', lastSize: 8}},
      titles: ['jawara-kampung'], frames: ['emas-kucing'],
      paidKeys: ['tcoin:pub8-1:final:rank1'],
      grants: ['tgrant:pub8-1:trophy:mahkota-jawara'],
      history: [{id: 'pub8-1', name: 'Turnamen Publik 8 Pemain', mode: 'public', size: 8, finishedAt: 1000, champion: true, rank: 1, stageLabel: 'Juara 1', coins: 160, confirmed: true}]
    })
  }
  // Device A tries to sync both an already-paid credit (pub8-1) and a brand-new offline practice credit (prac-2)
  const local = {
    ...structuredClone(cloud),
    _rev: 2,
    coins: 260 + 160 + 32,
    _credits: [
      ['tournament', 160, 'tcoin:pub8-1:final:rank1', {mode: 'public', size: 8, stage: 1}],
      ['tournament', 32, 'tcoin:prac-2:final:r1', {mode: 'practice', size: 4, stage: 'round'}]
    ]
  }
  local.tournament.pins.push('pelatih-4')
  const merged = reconcile(local, cloud)
  assert.equal(merged.coins, 292) // 260 cloud + 32 new only; duplicate 160 dropped!
  assert.equal(merged._credits.length, 1)
  assert.equal(merged._credits[0][2], 'tcoin:prac-2:final:r1')
  assert.ok(merged.tournament.trophies['mahkota-jawara'])
  assert.ok(merged.tournament.pins.includes('pelatih-4'))
  assert.ok(merged.skins.includes(7))
})

test('T10 & T14: Legacy account compatibility, 3-slot shelf uniqueness, guest read-only & no floating dots', async () => {
  globalThis.Image ??= class {}
  const {items, motif, bagUsed} = await import('./public/market.js')
  // Legacy 6 skins 0..5 untouched, new 6..8 added
  assert.deepEqual(items.skin.slice(0, 6).map(x => x[0]), ['Telapak laut', 'Hati kopi', 'Wajik giok', 'Raja (Terbatas)', 'Surya (Terbatas)', 'Jawara Oyen'])
  assert.deepEqual(items.skin.slice(6).map(x => x[0]), ['Arus Emas', 'Mahkota Jawara', 'Malam Kentongan'])
  assert.ok(motif(6).includes('/arus-emas.svg'))
  assert.ok(motif(7).includes('/mahkota-jawara.svg'))
  assert.ok(motif(8).includes('/malam-kentongan.svg'))

  // Legacy account starts with empty 3-slot shelf and zero bag slot cost
  const legacy = {name: 'Bagas', coins: 500, skin: 2, skins: [0, 1, 2], decor: [1, 3], bag: 0, fruit: 0, fish: [], bagItems: []}
  legacy.tournament = sanitizeTournament(legacy.tournament)
  assert.deepEqual(legacy.tournament.shelf, [null, null, null])
  assert.equal(bagUsed(legacy), 0)

  // Win public 4 & public 8, place trophies on shelf, ensure no duplicate trophy across slots
  applyTournamentSettlement(legacy, settledCup({id: 'l4', mode: 'public', size: 4, humanRank: 1}))
  applyTournamentSettlement(legacy, settledCup({id: 'l8', mode: 'public', size: 8, humanRank: 1}))
  assert.equal(legacy.skin, 2) // old active card back preserved!
  assert.equal(bagUsed(legacy), 0) // shelf & trophies do not take bag slots
  assert.equal(setShelfSlot(legacy, 0, 'ikan-emas'), true)
  assert.equal(setShelfSlot(legacy, 2, 'ikan-emas'), true) // moves from 0 to 2, no duplicate!
  assert.deepEqual(legacy.tournament.shelf, [null, null, 'ikan-emas'])
  assert.equal(setShelfSlot(legacy, 1, 'mahkota-jawara'), true)
  assert.deepEqual(legacy.tournament.shelf, [null, 'mahkota-jawara', 'ikan-emas'])
  assert.equal(setShelfSlot(legacy, 0, 'kentongan'), false) // cannot place unowned trophy

  // Guest read-only payload & UI
  const payload = hostShelfPayload(legacy)
  assert.deepEqual(payload.shelf, [null, 'mahkota-jawara', 'ikan-emas'])
  assert.equal(payload.details['ikan-emas'].wins, 1)
  const btn = (a, t) => '<button data-a="' + a + '">' + t + '</button>'
  const guestHtml = trophyShelfDialog({shelf: payload.shelf}, btn, String, {readOnly: true, ownerName: 'Bagas', guestDetails: payload.details})
  assert.ok(!guestHtml.includes('shelfSlot:'))
  assert.ok(guestHtml.includes('shelfGuest:ikan-emas'))
  const inspectHtml = trophyGuestInspectDialog(payload.details['ikan-emas'], btn, String)
  assert.ok(inspectHtml.includes('Bagas') && inspectHtml.includes('4 pemain'))

  // Microcopy & no floating dots across all Tahap 3 UI strings
  const histHtml = cupHistoryList(legacy.tournament.history, btn, String)
  const detHtml = cupHistoryDetail(legacy.tournament.history[0], btn, String)
  const rewHtml = cupRewardsDialog(legacy.tournament.history[0], false, btn, String)
  const emptyHtml = cupHistoryList([], btn, String)
  assert.ok(emptyHtml.includes('Belum ada turnamen'))
  assert.ok(rewHtml.includes('Hadiah sudah masuk') && rewHtml.includes('Lihat podium'))
  for (const html of [guestHtml, inspectHtml, histHtml, detHtml, rewHtml, emptyHtml]) {
    assert.ok(!html.includes('·'), 'No floating dot allowed in tournament UI')
  }
})

import {
  handleTournamentApi,
  tickAllTournaments,
  setTableReady,
  listPublicTournaments,
  getPublicPromo,
  LOBBY_WAIT_CHOICE_MS,
  VOTE_MS,
  CONFIRM_MS,
  LOCK_COUNTDOWN_MS,
  LOBBY_DISCONNECT_MS,
  MATCH_DISCONNECT_MS,
  FINAL_TRANSITION_MS,
} from './tournament-online.js'
import {cupOnlineLobby, cupConfirmModal, cupLobbyRibbonHtml, cupSetup, publicRoomsDialog, cupSuggestDialog, cupQuickDialog, cupPromoBannerHtml} from './public/tournament-ui.js'

test('Tahap 4 T03: Lobby 90s wait choices, unanimous 30s vote, cancel on no/leave/timeout & host transfer', () => {
  const store = new Map()
  let now = 100000
  const p1 = {playerId: 'PLR-AA0001', name: 'Bagas', avatar: 0, outfit: 0}
  const p2 = {playerId: 'PLR-AA0002', name: 'Raka', avatar: 1, outfit: 1}
  const p3 = {playerId: 'PLR-AA0003', name: 'Sinta', avatar: 2, outfit: 2}

  const r1 = handleTournamentApi(store, {op: 't_create', access: 'private', size: 8, ...p1}, now)
  assert.equal(r1.status, 'open')
  assert.equal(r1.canPropose, false)
  assert.equal(r1.isHost, true)

  const r2 = handleTournamentApi(store, {op: 't_join', code: r1.code, ...p2}, now + 1000)
  const r3 = handleTournamentApi(store, {op: 't_join', code: r1.code, ...p3}, now + 2000)
  assert.equal(r3.seats.length, 3)

  // Cannot propose before 90s
  assert.throws(() => handleTournamentApi(store, {op: 't_propose', code: r1.code, token: r1.myToken, type: 'shrink4'}, now + 50000), /90 detik/)
  // Keep players alive before 90s (lobby disconnect is 60s)
  for (const tok of [r1.myToken, r2.myToken, r3.myToken]) {
    handleTournamentApi(store, {op: 't_poll', code: r1.code, token: tok}, now + 50000)
  }
  // Non-host cannot propose even after 90s
  now += LOBBY_WAIT_CHOICE_MS + 100
  assert.throws(() => handleTournamentApi(store, {op: 't_propose', code: r1.code, token: r2.myToken, type: 'shrink4'}, now), /tuan rumah/)

  // Host proposes shrink4 -> voting starts, host auto-votes yes
  const v1 = handleTournamentApi(store, {op: 't_propose', code: r1.code, token: r1.myToken, type: 'shrink4'}, now)
  assert.equal(v1.status, 'voting')
  assert.equal(v1.vote.yesCount, 1)

  // If p2 votes 'no', vote cancels immediately and returns to open
  const vNo = handleTournamentApi(store, {op: 't_vote', code: r1.code, token: r2.myToken, voteId: v1.vote.id, choice: 'no'}, now + 2000)
  assert.equal(vNo.status, 'open')
  assert.equal(vNo.vote, null)
  assert.equal(vNo.size, 8)

  // Host proposes shrink4 again -> timeout cancels vote
  handleTournamentApi(store, {op: 't_poll', code: r1.code, token: r3.myToken}, now + 2500)
  const v2 = handleTournamentApi(store, {op: 't_propose', code: r1.code, token: r1.myToken, type: 'shrink4'}, now + 3000)
  tickAllTournaments(store, now + 3000 + VOTE_MS + 1)
  const afterTimeout = handleTournamentApi(store, {op: 't_poll', code: r1.code, token: r1.myToken}, now + 3000 + VOTE_MS + 10)
  assert.equal(afterTimeout.status, 'open')
  assert.equal(afterTimeout.vote, null)

  // Host leaves -> host transfers to next human (p2)
  handleTournamentApi(store, {op: 't_poll', code: r1.code, token: r2.myToken}, now + 35000)
  handleTournamentApi(store, {op: 't_poll', code: r1.code, token: r3.myToken}, now + 35000)
  handleTournamentApi(store, {op: 't_leave', code: r1.code, token: r1.myToken}, now + 40000)
  const afterLeave = handleTournamentApi(store, {op: 't_poll', code: r1.code, token: r2.myToken}, now + 40010)
  assert.equal(afterLeave.isHost, true)
  assert.equal(afterLeave.seats.length, 2)

  // New host (p2) proposes shrink4 and p3 agrees -> unanimous! size becomes 4
  const v3 = handleTournamentApi(store, {op: 't_propose', code: r1.code, token: r2.myToken, type: 'shrink4'}, now + 41000)
  const v3Done = handleTournamentApi(store, {op: 't_vote', code: r1.code, token: r3.myToken, voteId: v3.vote.id, choice: 'yes'}, now + 42000)
  assert.equal(v3Done.status, 'open')
  assert.equal(v3Done.size, 4)

  // New host proposes add_bots -> p3 agrees -> fills 2 bots & enters confirming!
  const v4 = handleTournamentApi(store, {op: 't_propose', code: r1.code, token: r2.myToken, type: 'add_bots'}, now + 43000)
  const v4Done = handleTournamentApi(store, {op: 't_vote', code: r1.code, token: r3.myToken, voteId: v4.vote.id, choice: 'yes'}, now + 44000)
  assert.equal(v4Done.status, 'confirming')
  assert.equal(v4Done.seats.length, 4)
  assert.equal(v4Done.seats.filter(s => s.role === 'bot_fill').length, 2)
})

test('Tahap 4 T04: Single 30s confirm deadline, stale confirmId ignored & failed mixed confirm clears bot_fill', () => {
  const store = new Map()
  let now = 200000
  const p1 = {playerId: 'PLR-BB0001', name: 'Bagas', avatar: 0}
  const p2 = {playerId: 'PLR-BB0002', name: 'Raka', avatar: 1}
  const r1 = handleTournamentApi(store, {op: 't_create', access: 'public', size: 4, ...p1}, now)
  const r2 = handleTournamentApi(store, {op: 't_join', code: r1.code, ...p2}, now + 1000)

  // Keep both players alive past 60s before reaching 90s wait threshold
  handleTournamentApi(store, {op: 't_poll', code: r1.code, token: r1.myToken}, now + 50000)
  handleTournamentApi(store, {op: 't_poll', code: r1.code, token: r2.myToken}, now + 50000)

  now += LOBBY_WAIT_CHOICE_MS + 100
  const v = handleTournamentApi(store, {op: 't_propose', code: r1.code, token: r1.myToken, type: 'add_bots'}, now)
  const conf = handleTournamentApi(store, {op: 't_vote', code: r1.code, token: r2.myToken, voteId: v.vote.id, choice: 'yes'}, now + 1000)
  assert.equal(conf.status, 'confirming')
  assert.equal(conf.mode, 'public_mixed')
  const firstConfirmId = conf.confirm.id

  // Stale confirmId is ignored cleanly without error or state corruption
  const stale = handleTournamentApi(store, {op: 't_ready', code: r1.code, token: r1.myToken, confirmId: 'old-id'}, now + 2000)
  assert.equal(stale.confirm.myReady, false)

  // Only p1 confirms; p2 times out -> p2 removed AND all bot_fill bots removed!
  const ready1 = handleTournamentApi(store, {op: 't_ready', code: r1.code, token: r1.myToken, confirmId: firstConfirmId}, now + 3000)
  assert.equal(ready1.confirm.myReady, true)

  tickAllTournaments(store, now + 1000 + CONFIRM_MS + 5)
  const afterFail = handleTournamentApi(store, {op: 't_poll', code: r1.code, token: r1.myToken}, now + 1000 + CONFIRM_MS + 10)
  assert.equal(afterFail.status, 'open')
  assert.equal(afterFail.confirm, null)
  assert.equal(afterFail.seats.length, 1) // only p1 remains; p2 & all bot_fill cleared!
  assert.equal(afterFail.seats.filter(s => s.role === 'bot_fill').length, 0)
  assert.equal(afterFail.mode, 'public')
})

test('Tahap 4 T05: 8-player synchronized start, table readiness hold, zero cross-table leaks & simultaneous final/hiburan', () => {
  const store = new Map()
  let now = 300000
  const players = Array.from({length: 8}, (_, i) => ({
    playerId: 'PLR-CC000' + (i + 1),
    name: 'Pemain' + (i + 1),
    avatar: i % 8,
    outfit: 0
  }))

  const r0 = handleTournamentApi(store, {op: 't_create', access: 'private', size: 8, ...players[0]}, now)
  const tokens = [r0.myToken]
  let lastView = r0
  for (let i = 1; i < 8; i++) {
    lastView = handleTournamentApi(store, {op: 't_join', code: r0.code, ...players[i]}, now + i * 100)
    tokens.push(lastView.myToken)
  }
  assert.equal(lastView.status, 'confirming')
  const confirmId = lastView.confirm.id

  // All 8 confirm
  let lockedView = null
  for (let i = 0; i < 8; i++) {
    lockedView = handleTournamentApi(store, {op: 't_ready', code: r0.code, token: tokens[i], confirmId}, now + 2000 + i * 50)
  }
  assert.equal(lockedView.status, 'locked')
  const rawRoom = store.get(r0.id)
  const [tableA, tableB] = rawRoom.match.tables
  assert.equal(tableA.startsAt, tableB.startsAt)
  assert.equal(tableA.seats.length, 4)
  assert.equal(tableB.seats.length, 4)

  // Table readiness hold: if Table B is not ready, neither table starts even after lock countdown
  tableB.ready = false
  tickAllTournaments(store, tableA.startsAt + 100)
  assert.equal(tableA.status, 'scheduled')
  assert.equal(tableB.status, 'scheduled')

  // Mark Table B ready -> both start simultaneously!
  setTableReady(rawRoom, 'B', tableA.startsAt + 200)
  tickAllTournaments(store, tableA.startsAt + 300)
  assert.equal(tableA.status, 'playing')
  assert.equal(tableB.status, 'playing')
  assert.equal(rawRoom.status, 'playing')

  // Zero cross-table leaks: player in Table A cannot see Table B cards, live scores, or tieOrder
  const seatA0 = rawRoom.match.players[tableA.seats[0]]
  const viewA = handleTournamentApi(store, {op: 't_poll', code: r0.code, token: seatA0.token}, tableA.startsAt + 400)
  const otherT = viewA.match.tables.find(tb => tb.id === 'B')
  assert.equal(otherT.hidden, true)
  assert.equal(otherT.game, undefined)
  assert.equal(otherT.tieOrder, undefined)
  assert.equal(otherT.rounds, undefined)
})

test('Tahap 4 T08 & T15: Disconnect/forfeit, 1-seat-per-account, public-8 downgraded/short rewards & JSON recovery', () => {
  const store = new Map()
  const invites = new Map()
  let now = 400000

  // Create 4-player private room & test friend invite + 1 active seat per account
  const p1 = {playerId: 'PLR-DD0001', name: 'Bagas', avatar: 0}
  const p2 = {playerId: 'PLR-DD0002', name: 'Raka', avatar: 1}
  const r1 = handleTournamentApi(store, {op: 't_create', access: 'private', size: 4, ...p1}, now, {invites})
  handleTournamentApi(store, {op: 't_invite', code: r1.code, token: r1.myToken, playerId: p1.playerId, toPlayerId: p2.playerId}, now + 100, {invites})
  assert.equal(invites.get(p2.playerId)?.length, 1)
  assert.equal(invites.get(p2.playerId)[0].isTournament, true)

  // p1 cannot create a second room without leavePrevious
  assert.throws(() => handleTournamentApi(store, {op: 't_create', access: 'private', size: 4, ...p1}, now + 200), /masih duduk/)
  // t_active finds p1's active room
  const act = handleTournamentApi(store, {op: 't_active', playerId: p1.playerId}, now + 300)
  assert.equal(act.active.code, r1.code)
  assert.equal(act.active.locked, false)

  // Lobby 60s disconnect removes idle player
  const r2 = handleTournamentApi(store, {op: 't_join', code: r1.code, ...p2}, now + 400)
  assert.equal(r2.seats.length, 2)
  // Keep p1 alive at +40s, let p2 expire at +61s
  handleTournamentApi(store, {op: 't_poll', code: r1.code, token: r1.myToken}, now + 40000)
  tickAllTournaments(store, now + 400 + LOBBY_DISCONNECT_MS + 100)
  const afterEvict = handleTournamentApi(store, {op: 't_poll', code: r1.code, token: r1.myToken}, now + 400 + LOBBY_DISCONNECT_MS + 200)
  assert.equal(afterEvict.seats.length, 1)

  // JSON round-trip persistence (simulating Cloudflare LobbyDO SQLite save/restore)
  const serialized = JSON.stringify([...store.entries()])
  const restored = new Map(JSON.parse(serialized))
  const polledAfterRestore = handleTournamentApi(restored, {op: 't_poll', code: r1.code, token: r1.myToken}, now + 400 + LOBBY_DISCONNECT_MS + 500)
  assert.equal(polledAfterRestore.code, r1.code)
  assert.equal(polledAfterRestore.seats.length, 1)

  // Public 8 downgraded & shortParticipation reward rules
  const downgradedCup = {
    id: 'pub8-down-1',
    mode: 'public',
    size: 8,
    stage: 'complete',
    downgraded: true,
    champion: 0,
    players: [
      {id: 0, name: 'Bagas', avatar: 0, role: 'human'},
      {id: 1, name: 'Raka', avatar: 1, role: 'human'},
      {id: 2, name: 'Bot1', avatar: 2, role: 'bot_sub'},
      {id: 3, name: 'Bot2', avatar: 3, role: 'bot_sub'},
      {id: 4, name: 'P5', avatar: 4, role: 'human'},
      {id: 5, name: 'P6', avatar: 5, role: 'human'},
      {id: 6, name: 'P7', avatar: 6, role: 'human'},
      {id: 7, name: 'P8', avatar: 7, role: 'human'}
    ],
    tables: [{
      id: 'final', status: 'complete', seats: [0, 1, 2, 3], limit: 3, tieOrder: [0, 1, 2, 3],
      rounds: [{round: 1, winner: 0, results: [{plus: 100, bonus: 50, minus: 0, fine: 0, delta: 150}, {plus: 60, bonus: 0, minus: 0, fine: 0, delta: 60}, {plus: 40, bonus: 0, minus: 0, fine: 0, delta: 40}, {plus: 20, bonus: 0, minus: 0, fine: 0, delta: 20}]}]
    }]
  }
  const planDown = calculateTournamentPlan(downgradedCup, 0)
  assert.equal(planDown.totalCoins, 160) // public coins by human rank
  assert.deepEqual(planDown.itemGrants.map(g => g.id), ['laga-sahabat']) // wood trophy, NOT mahkota-jawara/title/frame/skin

  // Bot champion does NOT drop champion trophy to 2nd place human
  const botWonCup = {...downgradedCup, id: 'pub8-botwin', champion: 2, tables: [{
    id: 'final', status: 'complete', seats: [0, 1, 2, 3], limit: 3, tieOrder: [0, 1, 2, 3],
    rounds: [{round: 1, winner: 2, results: [{plus: 60, bonus: 0, minus: 0, fine: 0, delta: 60}, {plus: 40, bonus: 0, minus: 0, fine: 0, delta: 40}, {plus: 120, bonus: 50, minus: 0, fine: 0, delta: 170}, {plus: 20, bonus: 0, minus: 0, fine: 0, delta: 20}]}]
  }]}
  const planSecond = calculateTournamentPlan(botWonCup, 0)
  assert.equal(planSecond.totalCoins, 115) // 2nd place coins only
  assert.equal(planSecond.itemGrants.length, 0) // no champion trophy dropped to 2nd place!

  // Short participation (1 human remaining) -> 30 coins, no title/trophy
  const shortCup = {...downgradedCup, id: 'pub8-short', shortParticipation: true, champion: null}
  const planShort = calculateTournamentPlan(shortCup, 0)
  assert.equal(planShort.totalCoins, 30)
  assert.equal(planShort.itemGrants.length, 0)
  assert.equal(validateTournamentCredit(30, {mode: 'public', size: 8, stage: 'participation'}), true)

  // Online UI microcopy & zero floating dots check
  const prevDoc = globalThis.document
  const prevPath2D = globalThis.Path2D
  globalThis.document ??= {createElement: () => ({getContext: () => new Proxy({}, {get: () => () => {}}), toDataURL: () => 'data:image/png;base64,'})}
  globalThis.Path2D ??= class { constructor() { return new Proxy({}, {get: () => () => {}}) } }
  try {
    const btn = (a, t) => '<button data-a="' + a + '">' + t + '</button>'
    const setupHtml = cupSetup(btn, {name: 'Piala Bagas', locked: true}, String)
    const lobbyHtml = cupOnlineLobby(r1, btn, String)
    const ribbonHtml = cupLobbyRibbonHtml(r1, String)
    const confirmHtml = cupConfirmModal({...r1, status: 'confirming', confirm: {id: 'c1', deadline: now + 30000, readyCount: 1, totalSeats: 4, myReady: false}}, btn, String, true)
    assert.ok(setupHtml.includes('Undang teman') && !setupHtml.includes('Privat'))
    assert.ok(setupHtml.includes('Kembali ke turnamen'))
    assert.ok(confirmHtml.includes('Siap dan kembali'))
    for (const html of [setupHtml, lobbyHtml, ribbonHtml, confirmHtml]) {
      assert.ok(!html.includes('·'), 'No floating dot allowed in Tahap 4 UI')
    }
  } finally {
    if (prevDoc === undefined) delete globalThis.document
    if (prevPath2D === undefined) delete globalThis.Path2D
  }
})

test('Tahap 5 T01: Public 8 visible from seat 1, private hidden, retains full public rewards & locked disappears', () => {
  const store = new Map()
  const invites = new Map()
  let now = 500000

  // Private room must NEVER appear in public list, quick-join, or promo
  const priv = handleTournamentApi(store, {op: 't_create', access: 'private', size: 8, playerId: 'PLR-EE0099', name: 'PrivatHost', avatar: 0}, now)
  assert.equal(listPublicTournaments(store, now).length, 0)
  assert.equal(getPublicPromo(store, now), null)
  assert.throws(() => handleTournamentApi(store, {op: 't_inspect', code: priv.code}, now), /tidak tersedia/)

  // Public 8 room visible immediately from seat 1
  const pub = handleTournamentApi(store, {op: 't_create', access: 'public', size: 8, playerId: 'PLR-EE0001', name: 'Nala', avatar: 1}, now + 100)
  const list1 = handleTournamentApi(store, {op: 't_list'}, now + 200)
  assert.equal(list1.list.length, 1)
  assert.equal(list1.list[0].code, pub.code)
  assert.equal(list1.list[0].count, 1)
  assert.equal(list1.list[0].remaining, 7)
  assert.equal(list1.list[0].canJoin, true)

  // 4 friends join via invite + 3 join from public list
  const tokens = [pub.myToken]
  for (let i = 2; i <= 5; i++) {
    const pid = 'PLR-EE000' + i
    handleTournamentApi(store, {op: 't_invite', code: pub.code, token: pub.myToken, playerId: 'PLR-EE0001', toPlayerId: pid}, now + i * 100, {invites})
    const joined = handleTournamentApi(store, {op: 't_join', code: pub.code, playerId: pid, name: 'Teman' + i, avatar: i % 8}, now + i * 100 + 50)
    tokens.push(joined.myToken)
  }
  for (let i = 6; i <= 8; i++) {
    const joined = handleTournamentApi(store, {op: 't_join', code: pub.code, playerId: 'PLR-EE000' + i, name: 'Pub' + i, avatar: i % 8}, now + i * 100)
    tokens.push(joined.myToken)
  }

  // While confirming (8/8), room is still visible in public list with canJoin=false ('Lihat'), inspect works
  const listFull = handleTournamentApi(store, {op: 't_list'}, now + 1000)
  assert.equal(listFull.list.length, 1)
  assert.equal(listFull.list[0].canJoin, false)
  assert.equal(listFull.list[0].status, 'confirming')
  const inspected = handleTournamentApi(store, {op: 't_inspect', code: pub.code}, now + 1050)
  assert.equal(inspected.readOnly, true)
  assert.equal(inspected.seats.length, 8)

  // All 8 confirm -> locked, full public mode retained, disappears from list, old code rejected
  const confirmId = inspected.confirm.id
  let locked = null
  for (let i = 0; i < 8; i++) {
    locked = handleTournamentApi(store, {op: 't_ready', code: pub.code, token: tokens[i], confirmId}, now + 1100 + i * 10)
  }
  assert.equal(locked.status, 'locked')
  assert.equal(locked.mode, 'public')
  assert.equal(listPublicTournaments(store, now + 1200).length, 0)
  assert.throws(() => handleTournamentApi(store, {op: 't_join', code: pub.code, playerId: 'PLR-EE0098', name: 'Telat', avatar: 0}, now + 1250), /terkunci/)
})

test('Tahap 5 T02: Quick join empty/5-of-8/7-of-8 priority, tie oldest, last-seat race & UI microcopy', () => {
  const store = new Map()
  let now = 600000

  // Empty list -> quick join returns null room (UI offers create)
  const qEmpty = handleTournamentApi(store, {op: 't_quick', size: 8}, now)
  assert.equal(qEmpty.room, null)

  // Room A (5/8, older) and Room B (7/8, newer)
  const rA = handleTournamentApi(store, {op: 't_create', access: 'public', size: 8, playerId: 'PLR-FF0001', name: 'Boba', avatar: 0}, now)
  for (let i = 2; i <= 5; i++) {
    handleTournamentApi(store, {op: 't_join', code: rA.code, playerId: 'PLR-FF000' + i, name: 'A' + i, avatar: 1}, now + i * 10)
  }
  const rB = handleTournamentApi(store, {op: 't_create', access: 'public', size: 8, playerId: 'PLR-FF0011', name: 'Mochi', avatar: 2}, now + 1000)
  for (let i = 12; i <= 17; i++) {
    handleTournamentApi(store, {op: 't_join', code: rB.code, playerId: 'PLR-FF00' + i, name: 'B' + i, avatar: 3}, now + 1000 + i * 10)
  }

  // Quick join & suggest prioritize 7/8 over 5/8
  const q1 = handleTournamentApi(store, {op: 't_quick', size: 8}, now + 2000)
  assert.equal(q1.room.code, rB.code)
  assert.equal(q1.room.remaining, 1)
  const sug = handleTournamentApi(store, {op: 't_suggest', size: 8}, now + 2010)
  assert.equal(sug.suggestion.code, rB.code)

  // Promo prioritizes urgent 7/8 room
  const promo = getPublicPromo(store, now + 2020)
  assert.equal(promo.code, rB.code)
  assert.equal(promo.urgent, true)

  // Last-seat race: 2 players compete for 8th seat of Room B
  const winner = handleTournamentApi(store, {op: 't_join', code: rB.code, playerId: 'PLR-FF0091', name: 'Cepat', avatar: 4}, now + 2100)
  assert.equal(winner.status, 'confirming')
  assert.throws(() => handleTournamentApi(store, {op: 't_join', code: rB.code, playerId: 'PLR-FF0092', name: 'Kalah', avatar: 5}, now + 2105), /penuh/)

  // Quick join now immediately returns Room A as alternative!
  const q2 = handleTournamentApi(store, {op: 't_quick', size: 8}, now + 2200)
  assert.equal(q2.room.code, rA.code)

  // Tie on seat count -> oldest createdAt wins
  const rC = handleTournamentApi(store, {op: 't_create', access: 'public', size: 8, playerId: 'PLR-FF0051', name: 'Baru', avatar: 6}, now + 3000)
  for (let i = 52; i <= 55; i++) {
    handleTournamentApi(store, {op: 't_join', code: rC.code, playerId: 'PLR-FF00' + i, name: 'C' + i, avatar: 1}, now + 3000 + i * 10)
  }
  const qTie = handleTournamentApi(store, {op: 't_quick', size: 8}, now + 4000)
  assert.equal(qTie.room.code, rA.code) // rA (created at 600000) beats rC (created at 603000)

  // Tahap 5 UI microcopy & zero floating dots
  const prevDoc = globalThis.document
  const prevPath2D = globalThis.Path2D
  globalThis.document ??= {createElement: () => ({getContext: () => new Proxy({}, {get: () => () => {}}), toDataURL: () => 'data:image/png;base64,'})}
  globalThis.Path2D ??= class { constructor() { return new Proxy({}, {get: () => () => {}}) } }
  try {
    const btn = (a, t) => '<button data-a="' + a + '">' + t + '</button>'
    const listHtml = publicRoomsDialog({regular: [{code: 'AAA111', name: 'Oyen', size: 4, n: 2}], tournaments: listPublicTournaments(store, now + 4100), filter: 'all', btn, esc: String})
    const sugHtml = cupSuggestDialog(q2.room, 8, btn, String)
    const quickHtml = cupQuickDialog({size: 8, room: q2.room, alternatives: q2.alternatives, btn, esc: String})
    const promoHtml = cupPromoBannerHtml(promo, String)
    assert.ok(listHtml.includes('Semua') && listHtml.includes('Biasa') && listHtml.includes('Turnamen'))
    assert.ok(sugHtml.includes('Tetap buat ruang') && sugHtml.includes('Gabung ke'))
    assert.ok(promoHtml.includes('Sisa 1 dari 8 kursi'))
    for (const html of [listHtml, sugHtml, quickHtml, promoHtml]) {
      assert.ok(!html.includes('·'), 'No floating dot allowed in Tahap 5 UI')
    }
  } finally {
    if (prevDoc === undefined) delete globalThis.document
    if (prevPath2D === undefined) delete globalThis.Path2D
  }
})

test('Tahap 5 HTTP server.js E2E: public list, suggest, quick join, share & online promo', async () => {
  const {server} = await import('./server.js')
  const srv = server.listen(0, '127.0.0.1')
  await new Promise(r => srv.once('listening', r))
  const port = srv.address().port
  const post = async body => {
    const res = await fetch('http://127.0.0.1:' + port + '/api', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body)
    })
    return {status: res.status, data: await res.json()}
  }
  try {
    const c1 = await post({op: 't_create', access: 'public', size: 4, playerId: 'PLR-AA1001', name: 'Bagas', avatar: 0})
    assert.equal(c1.status, 200)
    assert.equal(c1.data.access, 'public')

    const sh = await post({op: 't_share', code: c1.data.code, token: c1.data.myToken, playerId: 'PLR-AA1001'})
    assert.equal(sh.status, 200)
    assert.equal(sh.data.ok, true)

    const onl = await post({op: 'online', playerId: 'PLR-AA1002', name: 'Tamu'})
    assert.equal(onl.status, 200)
    assert.equal(onl.data.promo.code, c1.data.code)
    assert.ok(onl.data.festival && typeof onl.data.festival.edition === 'string')
    assert.ok(['closed', 'h3', 'h2', 'h1', 'open'].includes(onl.data.festival.phase))

    const sug = await post({op: 't_suggest', size: 4})
    assert.equal(sug.data.suggestion.code, c1.data.code)

    // Clean up room
    await post({op: 't_leave', code: c1.data.code, token: c1.data.myToken, playerId: 'PLR-AA1001'})
  } finally {
    await new Promise(r => srv.close(r))
  }
})

import {
  FESTIVAL_STORY, FESTIVAL_RESUME_MS, festivalCalendar, festivalClosingQuote,
  festivalStatusForUser, getFestivalRecord, saveFestivalRecord, unlockFestivalChapter,
  pauseFestivalSession, resumeFestivalSession, startFestivalRun, settleExpiredFestivalFinal
} from './public/festival.js'
import {reconcileTournament} from './public/tournament-rewards.js'
import {festivalHubDialog, festivalStoryDialog, festivalMemoriesBoardDialog, cupAlbumDialog} from './public/tournament-ui.js'

test('Tahap 6 T11: Monthly WIB calendar, short override, attempt-on-deal, 24h pause/resume & recovery without double pay', () => {
  // May 2026: May 1 2026 is Friday. Open: May 1 18:00 WIB (11:00 UTC) to May 3 22:00 WIB (15:00 UTC).
  const friOpen = Date.UTC(2026, 4, 1, 11, 0, 0)
  const sunClose = Date.UTC(2026, 4, 3, 15, 0, 0)
  assert.equal(festivalCalendar(friOpen - 3 * 86400000 + 1000).phase, 'h3')
  assert.equal(festivalCalendar(friOpen - 2 * 86400000 + 1000).phase, 'h2')
  assert.equal(festivalCalendar(friOpen - 1 * 86400000 + 1000).phase, 'h1')
  const openCal = festivalCalendar(friOpen + 60000)
  assert.equal(openCal.edition, '2026-05')
  assert.equal(openCal.phase, 'open')
  // Monday morning after close -> moves to next month (closed)
  const monMorning = sunClose + 10 * 3600000
  const afterCal = festivalCalendar(monMorning)
  assert.equal(afterCal.phase, 'closed')
  assert.equal(afterCal.edition, '2026-06')

  // Short-calendar internal override for testing
  const ov = {edition: '2026-test', startAt: 1000000, endAt: 1060000}
  const cal = festivalCalendar(1010000, ov)
  assert.equal(cal.phase, 'open')
  assert.equal(cal.edition, '2026-test')

  // Viewing story/format does NOT consume rewarded attempt
  const u = {name: 'Bagas', avatar: 0, outfit: 0, coins: 100, skins: [0], tournament: sanitizeTournament()}
  unlockFestivalChapter(u, cal.edition, 1)
  const stBefore = festivalStatusForUser(u, 1010000, {override: ov})
  assert.equal(stBefore.canStartRewarded, true)
  assert.equal(stBefore.record.attemptUsed, false)

  // Start rewarded run -> records attemptUsed & 24h expiresAt; 7 fixed kampung bots
  const started = startFestivalRun(u, 1010000, {override: ov})
  assert.ok(started.cup)
  assert.equal(started.cup.mode, 'festival')
  assert.equal(started.cup.players.length, 8)
  const botNames = started.cup.players.slice(1).map(p => p.name).sort()
  assert.deepEqual(botNames, ['Boba', 'Cimol', 'Kiko', 'Mochi', 'Nala', 'Oyen', 'Ucil'])
  const attemptId = started.cup.id

  // Advance past initial ready countdown so table 0 deals first hand
  tickTournament(started.cup, 1016000)
  assert.ok(started.cup.tables[0].game)
  // Pause & resume after festival Sunday close (still within 24h): turn clock must NOT lose time
  const origDeadline = started.cup.tables[0].game.deadline
  const paused = pauseFestivalSession(started.cup, 1020000)
  const afterClose = 1090000 // past endAt 1060000, still < 1010000 + 24h
  const closedCal = festivalCalendar(afterClose, ov)
  assert.equal(closedCal.phase, 'closed')
  const stResume = festivalStatusForUser(u, afterClose, {override: ov, savedSession: paused})
  assert.equal(stResume.canResume, true)
  const resumed = resumeFestivalSession(paused, afterClose)
  assert.equal(resumed.tables[0].game.deadline - afterClose, origDeadline - 1020000)

  // If saved session is unrecoverable within 24h -> canRecover true, replacement reuses SAME attemptId
  const stRecover = festivalStatusForUser(u, afterClose, {override: ov, savedSession: null})
  assert.equal(stRecover.canResume, false)
  assert.equal(stRecover.canRecover, true)
  const recovered = startFestivalRun(u, afterClose, {override: ov, recovery: true})
  assert.equal(recovered.cup.id, attemptId)
})

test('Tahap 6 T12: Festival champion exact scores -> 120 coins + 4 collections (trophy, pin, skin 8, framed photo)', () => {
  const u = {name: 'Kamu', avatar: 0, outfit: 0, coins: 100, skins: [0], tournament: sanitizeTournament()}
  const t = {
    id: 'fest-2026-05',
    mode: 'festival',
    edition: '2026-05',
    stage: 'complete',
    champion: 0,
    players: [
      {id: 0, name: 'Kamu', avatar: 0, outfit: 0, bot: false},
      {id: 1, name: 'Oyen', avatar: 8, outfit: 0, bot: true},
      {id: 2, name: 'Mochi', avatar: 1, outfit: 0, bot: true},
      {id: 3, name: 'Cimol', avatar: 3, outfit: 0, bot: true},
      {id: 4, name: 'Nala', avatar: 2, outfit: 0, bot: true},
      {id: 5, name: 'Boba', avatar: 4, outfit: 0, bot: true},
      {id: 6, name: 'Ucil', avatar: 5, outfit: 0, bot: true},
      {id: 7, name: 'Kiko', avatar: 6, outfit: 0, bot: true}
    ],
    tables: [
      {
        id: 'A', status: 'complete', seats: [1, 0, 2, 3], tieOrder: [1, 0, 2, 3],
        rounds: [{round: 1, results: [{delta: 210, minus: 0, fine: 0}, {delta: 185, minus: 0, fine: 0}, {delta: 120, minus: 0, fine: 0}, {delta: 70, minus: 0, fine: 0}]}]
      },
      {
        id: 'B', status: 'complete', seats: [4, 5, 6, 7], tieOrder: [4, 5, 6, 7],
        rounds: [{round: 1, results: [{delta: 195, minus: 0, fine: 0}, {delta: 140, minus: 0, fine: 0}, {delta: 115, minus: 0, fine: 0}, {delta: 80, minus: 0, fine: 0}]}]
      },
      {
        id: 'final', status: 'complete', seats: [0, 4, 1, 5], tieOrder: [0, 4, 1, 5],
        rounds: [{round: 1, results: [{delta: 325, minus: 0, fine: 0}, {delta: 270, minus: 0, fine: 0}, {delta: 215, minus: 0, fine: 0}, {delta: 145, minus: 0, fine: 0}]}]
      }
    ]
  }
  const r1 = applyTournamentSettlement(u, t, {confirmed: true})
  assert.equal(r1.coinsAdded, 120)
  assert.equal(u.coins, 220)
  assert.ok(u.tournament.trophies['kentongan'])
  assert.ok(u.tournament.pins.includes('juara-festival'))
  assert.ok(u.skins.includes(8))
  const photo = u.tournament.album.find(a => a.edition === '2026-05' || a.id.includes('2026-05'))
  assert.ok(photo && photo.framed === true)

  // Re-applying with same attempt ID must NEVER double-pay
  const r2 = applyTournamentSettlement(u, t, {confirmed: true})
  assert.equal(r2.coinsAdded, 0)
  assert.equal(u.coins, 220)

  // Closing quotes
  assert.ok(festivalClosingQuote('Kamu', true).includes('namamu dulu'))
  assert.equal(festivalClosingQuote('Oyen', false), 'Nah, kali ini ada fotonya!')
})

test('Tahap 6 T13: Eliminated payout+group photo, expired finalist 30+framed, replay 0/0/0, reconcile & UI microcopy', () => {
  // 1) Eliminated in semifinal (even if playing hiburan): 30 coins + unframed group photo
  const u1 = {name: 'Kamu', avatar: 0, outfit: 0, coins: 50, skins: [0], tournament: sanitizeTournament()}
  const tElim = {
    id: 'fest-2026-05',
    mode: 'festival',
    edition: '2026-05',
    stage: 'complete',
    champion: 1,
    players: [
      {id: 0, name: 'Kamu', avatar: 0, outfit: 0, bot: false},
      {id: 1, name: 'Oyen', avatar: 8, outfit: 0, bot: true},
      {id: 2, name: 'Mochi', avatar: 1, outfit: 0, bot: true},
      {id: 3, name: 'Cimol', avatar: 3, outfit: 0, bot: true},
      {id: 4, name: 'Nala', avatar: 2, outfit: 0, bot: true},
      {id: 5, name: 'Boba', avatar: 4, outfit: 0, bot: true},
      {id: 6, name: 'Ucil', avatar: 5, outfit: 0, bot: true},
      {id: 7, name: 'Kiko', avatar: 6, outfit: 0, bot: true}
    ],
    tables: [
      {id: 'A', status: 'complete', seats: [1, 2, 0, 3], tieOrder: [1, 2, 0, 3], rounds: [{round: 1, results: [{delta: 200, minus: 0, fine: 0}, {delta: 150, minus: 0, fine: 0}, {delta: 90, minus: 0, fine: 0}, {delta: 60, minus: 0, fine: 0}]}]},
      {id: 'B', status: 'complete', seats: [4, 5, 6, 7], tieOrder: [4, 5, 6, 7], rounds: [{round: 1, results: [{delta: 190, minus: 0, fine: 0}, {delta: 130, minus: 0, fine: 0}, {delta: 100, minus: 0, fine: 0}, {delta: 70, minus: 0, fine: 0}]}]},
      {id: 'hiburan', status: 'complete', seats: [0, 3, 6, 7], tieOrder: [0, 3, 6, 7], rounds: [{round: 1, results: [{delta: 180, minus: 0, fine: 0}, {delta: 120, minus: 0, fine: 0}, {delta: 90, minus: 0, fine: 0}, {delta: 50, minus: 0, fine: 0}]}]},
      {id: 'final', status: 'complete', seats: [1, 2, 4, 5], tieOrder: [1, 2, 4, 5], rounds: [{round: 1, results: [{delta: 310, minus: 0, fine: 0}, {delta: 260, minus: 0, fine: 0}, {delta: 200, minus: 0, fine: 0}, {delta: 140, minus: 0, fine: 0}]}]}
    ]
  }
  const rElim = applyTournamentSettlement(u1, tElim, {confirmed: true})
  assert.equal(rElim.coinsAdded, 30)
  assert.equal(u1.coins, 80)
  assert.equal(u1.tournament.trophies['kentongan'], undefined)
  const elimPhoto = u1.tournament.album.find(a => a.edition === '2026-05' || a.id.includes('2026-05'))
  assert.ok(elimPhoto && elimPhoto.framed === false)

  // 2) Expired finalist (>24h): 30 coins + framed finalist photo, idempotent
  const u2 = {name: 'Kamu', avatar: 0, outfit: 0, coins: 50, skins: [0], tournament: sanitizeTournament()}
  const ov = {edition: '2026-05', startAt: 1000000, endAt: 1060000}
  const run = startFestivalRun(u2, 1010000, {override: ov})
  const rec2 = getFestivalRecord(u2, '2026-05')
  rec2.reachedFinal = true
  saveFestivalRecord(u2, rec2)
  const exp1 = settleExpiredFestivalFinal(u2, '2026-05', 1010000 + FESTIVAL_RESUME_MS + 5000, {confirmed: true})
  assert.ok(exp1 && exp1.coinsAdded === 30)
  assert.equal(u2.coins, 80)
  const expPhoto = u2.tournament.album.find(a => a.edition === '2026-05' || a.id.includes('2026-05'))
  assert.ok(expPhoto && expPhoto.framed === true)
  const exp2 = settleExpiredFestivalFinal(u2, '2026-05', 1010000 + FESTIVAL_RESUME_MS + 9000, {confirmed: true})
  assert.equal(exp2, null)
  assert.equal(u2.coins, 80)

  // 3) Replay ('Main lagi tanpa hadiah'): 0 coins, 0 items, 0 history
  const histBefore = u2.tournament.history.length
  const rep = startFestivalRun(u2, 1020000, {override: ov, replay: true})
  assert.equal(rep.cup.replay, true)
  rep.cup.stage = 'complete'
  rep.cup.champion = 0
  rep.cup.tables.push({id: 'final', status: 'complete', seats: [0, 1, 2, 4], tieOrder: [0, 1, 2, 4], rounds: [{round: 1, results: [{delta: 300, minus: 0, fine: 0}, {delta: 200, minus: 0, fine: 0}, {delta: 150, minus: 0, fine: 0}, {delta: 100, minus: 0, fine: 0}]}]})
  const rRep = applyTournamentSettlement(u2, rep.cup, {confirmed: true})
  assert.equal(rRep.coinsAdded, 0)
  assert.equal(rRep.itemsAdded.length, 0)
  assert.equal(u2.tournament.history.length, histBefore)
  assert.equal(u2.tournament.trophies['kentongan'], undefined)

  // 4) Reconcile across 2 devices merges festival chapters & upgrades album.framed
  const devA = sanitizeTournament({
    album: [{id: 'fest-2026-05', mode: 'festival', title: 'Foto Festival', date: 1000, winner: 'Oyen', edition: '2026-05', framed: false}],
    festival: {'2026-05': {edition: '2026-05', attemptUsed: true, completed: false, storySeen: [1, 2]}}
  })
  const devB = sanitizeTournament({
    album: [{id: 'fest-2026-05', mode: 'festival', title: 'Foto Finalis', date: 2000, winner: 'Kamu', edition: '2026-05', framed: true}],
    festival: {'2026-05': {edition: '2026-05', attemptUsed: true, completed: true, myRank: 1, storySeen: [2, 3, 4]}}
  })
  const merged = reconcileTournament(devA, devB)
  assert.equal(merged.album.length, 1)
  assert.equal(merged.album[0].framed, true)
  assert.equal(merged.festival['2026-05'].completed, true)
  assert.deepEqual(merged.festival['2026-05'].storySeen, [1, 2, 3, 4])

  // 5) Microcopy & zero floating dots check on Festival UI
  const prevDoc = globalThis.document
  const prevPath2D = globalThis.Path2D
  globalThis.document ??= {createElement: () => ({getContext: () => new Proxy({}, {get: () => () => {}}), toDataURL: () => 'data:image/png;base64,'})}
  globalThis.Path2D ??= class { constructor() { return new Proxy({}, {get: () => () => {}}) } }
  try {
    const btn = (a, t) => '<button data-a="' + a + '">' + t + '</button>'
    const hubHtml = festivalHubDialog(festivalStatusForUser(u2, 1020000, {override: ov}), btn, String)
    const storyHtml = festivalStoryDialog(FESTIVAL_STORY[0], {quote: 'Nah, kali ini ada fotonya!', btn, esc: String})
    const boardHtml = festivalMemoriesBoardDialog(merged.festival['2026-05'], btn, String)
    const albumHtml = cupAlbumDialog(merged, btn, String)
    assert.ok(hubHtml.includes('Festival Malam Kentongan'))
    assert.ok(hubHtml.includes('Main lagi tanpa hadiah'))
    assert.ok(storyHtml.includes('Papan berdebu'))
    assert.ok(boardHtml.includes('Foto pembukaan'))
    assert.ok(albumHtml.includes('Foto finalis berbingkai'))
    for (const html of [hubHtml, storyHtml, boardHtml, albumHtml]) {
      assert.ok(!html.includes('·'), 'No floating dot allowed in Tahap 6 UI')
    }
  } finally {
    if (prevDoc === undefined) delete globalThis.document
    if (prevPath2D === undefined) delete globalThis.Path2D
  }
})
