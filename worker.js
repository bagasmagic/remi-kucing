import {playerAvatars} from './public/rivals.js'
import {settle} from './economy.js'
import {sanitizeTournament,TROPHIES} from './public/tournament-rewards.js'
import {festivalCalendar} from './public/festival.js'
import {handleTournamentApi,tickAllTournaments,getPublicPromo} from './tournament-online.js'
const cleanShelfPayload=raw=>{
 const shelf=[null,null,null],details={},seen=new Set()
 if(Array.isArray(raw?.shelf))for(let i=0;i<3;i++){
  const id=raw.shelf[i]
  if(typeof id==='string'&&Object.hasOwn(TROPHIES,id)&&!seen.has(id)){
   shelf[i]=id;seen.add(id)
   const d=raw.details?.[id]
   if(d&&typeof d==='object')details[id]={id,name:TROPHIES[id].name,wins:Math.max(1,Math.floor(Number(d.wins)||1)),lastAt:Math.max(0,Math.floor(Number(d.lastAt)||0)),lastScore:Math.trunc(Number(d.lastScore)||0),lastWinner:String(d.lastWinner||'').slice(0,24),lastSize:d.lastSize===8?8:4,shiny:!!d.shiny}
  }
 }
 return {shelf,details}
}
import {results} from './ranking.js'
import {cleanLeague} from './public/rivals.js'
import { DurableObject } from "cloudflare:workers";
import { deal, commit, view, spectatorView, bot, expireTurn, normalizeRules, minDecksFor } from "./public/game.js";

const MAX_HOUSE_GUESTS = 8;
const ONLINE_TTL_MS = 45000;
const INVITE_TTL_MS = 60000;
const ROUND_REVIEW_MS = 25000;
const isPlayerId = (x) => typeof x === "string" && /^PLR-[A-F0-9]{6}$/.test(x);
const cleanName = (n) =>
  String(n || "Tamu")
    .replace(/[^\p{L}\d _-]/gu, "")
    .slice(0, 14) || "Tamu";
const activeSeatedTokens = (r, now) => {
  const tokens = r.players || r.members.map((x) => x.token);
  return tokens.filter((t) => {
    if (!t) return false;
    const mem = r.members.find((x) => x.token === t);
    return mem && now - mem.last < 60000;
  });
};
const startNextRound = (r) => {
  const rules = normalizeRules(r.rules);
  r.game =
    r.game.champ == null
      ? deal(r.game.players, r.decks, r.game.round + 1, rules)
      : deal(
          r.game.players.map((p) => ({ ...p, score: 0 })),
          r.decks,
          1,
          rules
        );
  r.ready = [];
  r.nextAt = 0;
  r.v++;
};
const checkEndCountdown = (r, now) => {
  if (!r.game || r.game.phase !== "end") return false;
  if (!r.nextAt) {
    r.nextAt = now + ROUND_REVIEW_MS;
    r.ready = [];
    r.v++;
    return true;
  }
  const active = activeSeatedTokens(r, now);
  if (now >= r.nextAt || (active.length > 0 && active.every((t) => (r.ready || []).includes(t)))) {
    startNextRound(r);
    return true;
  }
  return false;
};
const cleanTank=(decor,fish)=>decor.includes(5)&&Array.isArray(fish)?fish.filter(id=>Number.isInteger(id)&&id>=0&&id<5).slice(0,2):[]
const cleanStyle = (st) => ({
  wall: Number.isInteger(st?.wall) && st.wall >= 0 && st.wall <= 4 ? st.wall : 0,
  floor: Number.isInteger(st?.floor) && st.floor >= 0 && st.floor <= 4 ? st.floor : 0,
  rug: Number.isInteger(st?.rug) && st.rug >= 0 && st.rug <= 4 ? st.rug : 0,
});
const fail = (m) => {
  throw Error(m);
};
const hex = (bytes) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) =>
    b.toString(16).padStart(2, "0")
  )
    .join("")
    .toUpperCase();

export class LobbyDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rooms = new Map();
    this.tournaments = new Map();
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS scores (round TEXT, id TEXT, name TEXT, wins INTEGER, matchWins INTEGER, PRIMARY KEY(round,id))')
    this.presence = new Map();
    this.invites = new Map();
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS kv (
          k TEXT PRIMARY KEY,
          v TEXT NOT NULL
        )
      `);
      const rows = this.ctx.storage.sql.exec("SELECT v FROM kv WHERE k = 'rooms'").toArray();
      if (rows.length) {
        try {
          const parsed = JSON.parse(rows[0].v);
          if (Array.isArray(parsed)) this.rooms = new Map(parsed);
        } catch {}
      }
      const tRows = this.ctx.storage.sql.exec("SELECT v FROM kv WHERE k = 'tournaments'").toArray();
      if (tRows.length) {
        try {
          const parsed = JSON.parse(tRows[0].v);
          if (Array.isArray(parsed)) this.tournaments = new Map(parsed);
        } catch {}
      }
    });
  }

  save() {
    for(const room of this.rooms.values()){
      const rows=results(room)
      for(const p of rows)this.ctx.storage.sql.exec('INSERT OR IGNORE INTO scores VALUES(?,?,?,?,?)',p.round,p.id,p.name,p.wins,p.matchWins)
      if(rows.length)room.scored=rows[0].round
    }
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO kv (k, v) VALUES ('rooms', ?)",
      JSON.stringify([...this.rooms.entries()])
    );
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO kv (k, v) VALUES ('tournaments', ?)",
      JSON.stringify([...this.tournaments.entries()])
    );
  }

  sweep(now) {
    let changed = false;
    const idle = (x) => now - x.last > 60000;
    for (const [code, r] of this.rooms) {
      if(r.game&&r.members.every(idle)&&r.members.some(x=>now-x.last<300000))continue
      if (r.members.every(idle)) {
        this.rooms.delete(code);
        changed = true;
        continue;
      }
      if (!r.game) {
        const before = r.members.length;
        r.members = r.members.filter((x) => !idle(x));
        if (r.members.length !== before) {
          r.v++;
          changed = true;
        }
        continue;
      }
      if (expireTurn(r.game, now)) {
        r.v++;
        changed = true;
      } else if (r.game.phase === "end") {
        if (checkEndCountdown(r, now)) changed = true;
      } else if (r.game.phase !== "end") {
        const seatToken = r.players ? r.players[r.game.turn] : r.members[r.game.turn]?.token;
        const seatMember = seatToken
          ? r.members.find((x) => x.token === seatToken)
          : null;
        if (seatToken === null || (seatMember && idle(seatMember))) {
          bot(r.game, true);
          r.v++;
          changed = true;
        }
      }
    }
    if (tickAllTournaments(this.tournaments, now)) changed = true;
    return changed;
  }

  async alarm() {
    if (this.sweep(Date.now())) this.save();
    if (this.rooms.size > 0 || this.tournaments.size > 0) {
      await this.ctx.storage.setAlarm(Date.now() + 1500);
    }
  }

  cleanInvites(targetId, now) {
    if (!targetId) return [];
    const list = (this.invites.get(targetId) || []).filter((inv) => {
      if (now - inv.at > INVITE_TTL_MS) return false;
      if (inv.isTournament) {
        return [...this.tournaments.values()].some((t) => t.code === inv.code && t.status === "open");
      }
      const rm = this.rooms.get(inv.code);
      return !!rm && !rm.game;
    });
    if (list.length) this.invites.set(targetId, list);
    else this.invites.delete(targetId);
    return list;
  }

  activeOnlineMap(now) {
    for (const [id, info] of this.presence) {
      if (now - info.last > ONLINE_TTL_MS) this.presence.delete(id);
    }
    const active = new Map();
    for (const [id, info] of this.presence) {
      active.set(id, { playerId: id, name: info.name, avatar: info.avatar });
    }
    for (const r of this.rooms.values()) {
      for (const m of r.members) {
        if (now - m.last < 60000) {
          const key = m.playerId || m.token;
          active.set(key, { playerId: m.playerId || key, name: m.name, avatar: m.avatar });
        }
      }
    }
    for (const t of this.tournaments.values()) {
      const list = t.match ? t.match.players : t.seats;
      for (const s of list || []) {
        if (s.role === "human" && now - (s.lastSeen || 0) < 60000) {
          const key = s.playerId || s.token;
          active.set(key, { playerId: s.playerId || key, name: s.name, avatar: s.avatar });
        }
      }
    }
    return active;
  }

  countOnline(now) {
    return this.activeOnlineMap(now).size;
  }

  async handleApi(b) {
    if(b.op==='leaderboard')return {list:this.ctx.storage.sql.exec('SELECT name, SUM(wins) wins, SUM(matchWins) matchWins FROM scores GROUP BY id ORDER BY matchWins DESC,wins DESC,name ASC LIMIT 10').toArray()}
    const now = Date.now();
    const playerId =
      typeof b.playerId === "string"
        ? b.playerId.replace(/[^A-Z0-9-]/g, "").slice(0, 16)
        : "";
    const senderName = cleanName(b.name);
    const senderAvatar = playerAvatars.includes(b.avatar) ? b.avatar : 0;
    if (playerId) this.presence.set(playerId, { last: now, name: senderName, avatar: senderAvatar });
    if (b.op === "online") {
      return { serverTime: now, online: this.countOnline(now), invites: this.cleanInvites(playerId, now), promo: getPublicPromo(this.tournaments, now), festival: festivalCalendar(now) };
    }
    if (b.op === "friend_find") {
      const q = String(b.query || "").trim().toLowerCase();
      if (!q) fail("Masukkan username atau ID Pemain");
      const active = this.activeOnlineMap(now);
      const reg = b.registered && isPlayerId(b.registered.playerId) ? b.registered : null;
      let found = reg
        ? { playerId: reg.playerId, name: reg.name, avatar: reg.avatar || 0, online: active.has(reg.playerId) }
        : null;
      if (!found) {
        for (const [id, info] of active) {
          if (isPlayerId(id) && (id.toLowerCase() === q || info.name.toLowerCase() === q)) {
            found = { playerId: id, name: info.name, avatar: info.avatar || 0, online: true };
            break;
          }
        }
      }
      if (!found) fail("Pemain tidak ditemukan");
      if (found.playerId === playerId) fail("Tidak bisa menambahkan diri sendiri");
      return found;
    }
    if (b.op === "friends_list") {
      const ids = Array.isArray(b.ids) ? [...new Set(b.ids.filter(isPlayerId))].slice(0, 50) : [];
      const active = this.activeOnlineMap(now);
      const regList = Array.isArray(b.registered) ? b.registered : [];
      const byId = new Map(regList.map((u) => [u.playerId, u]));
      const list = ids
        .map((id) => {
          const prof = byId.get(id);
          const act = active.get(id);
          return {
            playerId: id,
            name: act?.name || prof?.name || id,
            avatar: act?.avatar ?? prof?.avatar ?? 0,
            online: !!act,
          };
        })
        .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
      return { list };
    }
    if (b.op === "invite_send") {
      const toId = String(b.toPlayerId || "").trim().toUpperCase();
      if (!isPlayerId(playerId) || !isPlayerId(toId)) fail("ID Pemain tidak valid");
      if (toId === playerId) fail("Tidak bisa mengundang diri sendiri");
      const rm = this.rooms.get(String(b.code || "").trim().toUpperCase());
      if (!rm || rm.game) fail("Meja tidak tersedia atau sudah bermain");
      const cur = this.cleanInvites(toId, now).filter(
        (inv) => !(inv.fromId === playerId && inv.code === rm.code)
      );
      cur.unshift({
        id: hex(6).toLowerCase(),
        fromId: playerId,
        fromName: senderName,
        fromAvatar: senderAvatar,
        code: rm.code,
        isPrivate: !!rm.private,
        at: now,
      });
      this.invites.set(toId, cur.slice(0, 5));
      return { ok: true };
    }
    if (b.op === "invite_dismiss") {
      const invId = String(b.inviteId || "");
      if (playerId && invId) {
        const cur = this.cleanInvites(playerId, now).filter((inv) => inv.id !== invId);
        if (cur.length) this.invites.set(playerId, cur);
        else this.invites.delete(playerId);
      }
      return { ok: true };
    }
    let dirty = this.sweep(now);

    if (typeof b.op === "string" && b.op.startsWith("t_")) {
      const verified = b.verified
        ? { playerId: b.verified.player_id, username: b.verified.username }
        : null;
      const res = handleTournamentApi(this.tournaments, b, now, {
        verified,
        regularRooms: this.rooms,
        invites: this.invites,
      });
      this.save();
      if (this.rooms.size > 0 || this.tournaments.size > 0) {
        await this.ctx.storage.setAlarm(Date.now() + 1500);
      }
      return res;
    }

    if (b.op === "list") {
      if (dirty) this.save();
      return [...this.rooms.values()]
        .filter((r) => !r.private && !r.game && r.members.length < r.size)
        .map((r) => ({
          code: r.code,
          name: r.members[0].name,
          size: r.size,
          n: r.members.length,
        }));
    }
    const member = {
      playerId,
      outfit: Number.isInteger(b.outfit) && b.outfit >= 0 && b.outfit <= 8 ? b.outfit : 0,
      x: 400,
      y: 481,
      dir: -1.57,
      seated: false,
      name:
        String(b.name || "Tamu")
          .replace(/[^\p{L}\d _-]/gu, "")
          .slice(0, 14) || "Tamu",
      accessory:[1,2,3,4,5].includes(b.accessory)?b.accessory:0,avatar:playerAvatars.includes(b.avatar) ? b.avatar : 0,
      token: hex(24).toLowerCase(),
      last: now,
    };

    let r = this.rooms.get(b.code);
    let token = b.token;
    let rejoined = false;

    if (b.op === "create") {
      if (
        !Number.isInteger(b.size) ||
        b.size < 2 ||
        b.size > 8 ||
        !Number.isInteger(b.decks) ||
        b.decks < 1 ||
        b.decks > 4 ||
        b.decks < minDecksFor(b.size)
      )
        fail("Pengaturan tidak valid");
      const rules = normalizeRules(b.rules);
      const decor = [1, 2, 3, 4, 5].filter(
        (k) => Array.isArray(b.decor) && b.decor.includes(k)
      );
      const style = cleanStyle(b.style);
      const shelf = cleanShelfPayload(b.shelf);
      const desired =
        b.private &&
        typeof b.houseCode === "string" &&
        /^[A-F0-9]{6}$/.test(b.houseCode)
          ? b.houseCode
          : null;
      if (desired && this.rooms.has(desired)) {
        const existing = this.rooms.get(desired);
        const ownerAccount=existing.ownerToken?existing.ownerAccount:existing.members[0]?.account
        if(existing.private && existing.ownerId && existing.ownerId === playerId && (!ownerAccount||ownerAccount===b.verified?.player_id)) {
          r = existing;
          r.decor = decor;
          r.tank = cleanTank(decor,b.tank);
          r.style = style;
          r.shelf = shelf;
          if (!r.game) {
            r.size = b.size;
            r.decks = b.decks;
            if (b.rules) r.rules = rules;
          }
          const prev = r.members.find((x) => x.playerId && x.playerId === playerId);
          if (prev) {
            prev.name = member.name;
            prev.accessory=member.accessory;prev.avatar = member.avatar;
            prev.outfit = member.outfit;
            prev.last = now;
            token = prev.token;
            rejoined = true;
          }
          r.v++;
          dirty = true;
        }
      }
      if (!r) {
        let code = desired && !this.rooms.has(desired) ? desired : null;
        while (!code || this.rooms.has(code)) code = hex(3);
        r = {
          code,
          size: b.size,
          decks: b.decks,
          rules,
          private: !!b.private,
          ownerId: b.private ? playerId : null,
          decor,
          tank: cleanTank(decor,b.tank),
          style,
          shelf,
          members: [],
          players: null,
          v: 0,
        };
        this.rooms.set(code, r);
        dirty = true;
      }
    }

    if (!r) {
      if (dirty) this.save();
      fail("Meja tidak ditemukan");
    }

    const m = r.members;
    if (["join", "create"].includes(b.op) && !rejoined) {
      if (r.private) {
        if (m.length >= MAX_HOUSE_GUESTS) fail("Rumah penuh");
      } else if (r.game || m.length >= r.size) {
        fail("Meja penuh atau sudah bermain");
      }
      member.x = 220 + (m.length % 6) * 70;
      if(b.verified){
        if(m.some(x=>x.account===b.verified.player_id))fail('Akun sudah di meja ini')
        member.account=b.verified.player_id
        member.accountName=b.verified.username
      }
      m.push(member);
      token = member.token;
      r.v++;
      dirty = true;
    }

    const i = m.findIndex((x) => x.token === token);
    if (i < 0) {
      if (dirty) this.save();
      fail("Sesi berakhir");
    }
    m[i].last = now;
    if (b.op === "poll" && r.private) {
      if (Number.isInteger(b.outfit) && b.outfit >= 0 && b.outfit <= 8 && m[i].outfit !== b.outfit) {
        m[i].outfit = b.outfit;
        dirty = true;
      }
      if ([0, 1, 2, 3, 4, 5].includes(b.accessory) && m[i].accessory !== b.accessory) {
        m[i].accessory = b.accessory;
        dirty = true;
      }
    }

    if (expireTurn(r.game, now)) {
      r.v++;
      dirty = true;
    }
    if (checkEndCountdown(r, now)) {
      dirty = true;
    }

    if(r.private&&(b.op==='create'||!r.ownerToken)){
     const owner=b.op==='create'?m[i]:m[0]
     r.ownerToken=owner.token
     r.ownerName=owner.name
     r.ownerAccount=owner.account||null
    }
    const hostIdx=r.private?m.findIndex(x=>x.token===r.ownerToken&&now-x.last<60000):m.findIndex((x) => now - x.last < 60000)

    if (!r.game && r.private) {
      if (
        !m[i].seated &&
        (b.op === "poll" || b.op === "sit") &&
        [b.x, b.y, b.dir].every(Number.isFinite)
      ) {
        m[i].x = Math.max(75, Math.min(725, b.x));
        m[i].y = Math.max(200, Math.min(520, b.y));
        m[i].dir = b.dir;
      }
      if (b.op === "sit") {
        if (!m[i].seated && m.filter((x) => x.seated).length >= r.size)
          fail("Meja sudah penuh (" + r.size + "/" + r.size + ")");
        m[i].seated = true;
        r.v++;
        dirty = true;
      }
      if (b.op === "stand") {
        m[i].seated = false;
        r.v++;
        dirty = true;
      }
      if (b.op === "config") {
        if (i !== hostIdx) fail("Hanya tuan rumah yang mengatur meja");
        if (
          !Number.isInteger(b.size) ||
          b.size < 2 ||
          b.size > 8 ||
          !Number.isInteger(b.decks) ||
          b.decks < 1 ||
          b.decks > 4 ||
          b.decks < minDecksFor(b.size)
        )
          fail("Pengaturan tidak valid");
        r.size = b.size;
        r.decks = b.decks;
        if (b.rules) r.rules = normalizeRules(b.rules);
        let seatedCount = m.filter((x) => x.seated).length;
        for (let k = m.length - 1; k >= 0 && seatedCount > r.size; k--) {
          if (m[k].seated) {
            m[k].seated = false;
            seatedCount--;
          }
        }
        r.v++;
        dirty = true;
      }
    }

    if (r.private && b.op === "style") {
      if (i !== hostIdx) fail("Hanya tuan rumah yang mengatur rumah");
      r.style = cleanStyle(b.style);
      if (Array.isArray(b.decor)) {
        r.tank = cleanTank(b.decor,b.tank);
        r.decor = [1, 2, 3, 4, 5].filter((k) => b.decor.includes(k));
      }
      if (b.shelf) r.shelf = cleanShelfPayload(b.shelf);
      r.v++;
      dirty = true;
    }

    if (b.op === "emote") {
      const text = String(b.text || "").trim().slice(0, 24);
      if (text) {
        m[i].emote = { text, at: now };
        r.v++;
        dirty = true;
      }
    }

    if (r.private && b.op === "backHouse") {
      if (r.game) {
        if (r.game.phase === "end") {
          r.game = null;
          r.players = null;
          r.ready = [];
          r.nextAt = 0;
          m.forEach((x) => (x.seated = false));
        } else {
          m[i].seated = false;
          if (r.players) {
            const k = r.players.indexOf(token);
            if (k >= 0) r.players[k] = null;
            if (r.players.every((t) => !t)) {
              r.game = null;
              r.players = null;
              r.ready = [];
              r.nextAt = 0;
            }
          }
        }
        r.v++;
        dirty = true;
      }
    }

    if (b.op === "leave") {
      if (!r.game) m.splice(i, 1);
      else m[i].last = 0;
      if (!m.some((x) => x.last)) this.rooms.delete(r.code);
      r.v++;
      this.save();
      if (this.rooms.size > 0) await this.ctx.storage.setAlarm(Date.now() + 1500);
      return {};
    }

    if (b.op === "start") {
      if (i !== hostIdx || r.game) fail("Tunggu semua pemain");
      const rules = normalizeRules(r.rules);
      if (r.private) {
        const seated = m.filter((x) => x.seated);
        if (seated.length !== r.size)
          fail("Tunggu meja penuh (" + seated.length + "/" + r.size + " duduk)");
        r.players = seated.map((x) => x.token);
        r.game = deal(seated, r.decks, 1, rules);
      } else {
        if (m.length !== r.size) fail("Tunggu semua pemain");
        r.players = m.map((x) => x.token);
        r.game = deal(m, r.decks, 1, rules);
      }
      r.ready = [];
      r.nextAt = 0;
      r.v++;
      dirty = true;
    }

    const gi = r.players ? r.players.indexOf(token) : i;
    if (b.op === "next") {
      if (!r.game || r.game.phase !== "end" || gi < 0) fail("Tunggu semua pemain");
      if (!Array.isArray(r.ready)) r.ready = [];
      if (!r.ready.includes(token)) r.ready.push(token);
      r.v++;
      checkEndCountdown(r, now);
      dirty = true;
    }
    if (b.op === "move") {
      if (!r.game || gi < 0 || b.v !== r.v) fail("Meja berubah");
      commit(r.game, gi, b.a, b.c);
      r.v++;
      checkEndCountdown(r, now);
      dirty = true;
    }

    if (dirty) this.save();
    if (this.rooms.size > 0) {
      const currentAlarm = await this.ctx.storage.getAlarm();
      if (!currentAlarm) await this.ctx.storage.setAlarm(Date.now() + 1500);
    }

    const active = r.game?.phase === "end" ? activeSeatedTokens(r, now) : [];
    return {
      now: Date.now(),
      private: r.private,
      decor: r.private ? r.decor : [],
      tank: r.private ? r.tank : [],
      style: r.private ? r.style : undefined,
      shelf: r.private ? r.shelf : undefined,
      host:hostIdx,othersPresent:m.some((x,k)=>k!==i&&now-x.last<60000),
      ownerName:r.ownerName??m[0]?.name,
      code: r.code,
      token,
      me: i,
      size: r.size,
      decks: r.decks,
      rules: normalizeRules(r.rules),
      v: r.v,
      inGame: !!r.game,
      seatedCount: m.filter((x) => x.seated).length,
      maxGuests: r.private ? MAX_HOUSE_GUESTS : r.size,
      nextAt: r.game?.phase === "end" ? (r.nextAt || 0) : 0,
      readyCount: r.game?.phase === "end" ? active.filter((t) => (r.ready || []).includes(t)).length : 0,
      readyTotal: r.game?.phase === "end" ? active.length : 0,
      iAmReady: r.game?.phase === "end" ? (r.ready || []).includes(token) : false,
      members: m.map((x) => ({
        name: x.name,
        accessory:x.accessory,avatar:x.avatar,
        outfit: x.outfit,
        x: x.x,
        y: x.y,
        dir: x.dir,
        seated: x.seated,
        emote: x.emote && now - x.emote.at < 5000 ? x.emote.text : "",
      })),
      game: r.game && gi >= 0 ? view(r.game, gi) : undefined,
      spectate: r.game && gi < 0 ? spectatorView(r.game) : undefined,
    };
  }
}

const ACCOUNT_OPS = new Set(["register", "login", "logout", "profile_get", "profile_save", "leaderboard"]);
const toHex = (buf) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (h) =>
  new Uint8Array((h.match(/.{2}/g) || []).map((b) => parseInt(b, 16)));
async function pbkdf2(pin, saltBytes) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  return toHex(bits);
}
async function hashPin(pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return toHex(salt) + ":" + (await pbkdf2(pin, salt));
}
async function verifyPin(pin, stored) {
  const [saltHex, expected] = String(stored || "").split(":");
  if (!saltHex || !expected) return false;
  const got = await pbkdf2(pin, fromHex(saltHex));
  if (got.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
function sanitizeProfile(raw, base) {
  const num = (v, d = 0) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : d);
  const arr = (v, def = []) => (Array.isArray(v) ? v.filter((x) => Number.isInteger(x)).slice(0, 20) : def);
  const hs = raw?.houseStyle || {};
  const decor = arr(raw?.decor, []);
  const hiddenDecor = arr(raw?.hiddenDecor, []).filter((k) => decor.includes(k));
  const bagItems = Array.isArray(raw?.bagItems)
    ? raw.bagItems
        .filter((it) => it && typeof it === "object")
        .slice(0, 20)
        .map((it) => ({
          id: String(it.id || "item").slice(0, 32),
          name: String(it.name || "Barang").slice(0, 32),
          qty: Math.max(1, num(it.qty, 1)),
          stackable: !!it.stackable,
          ...(Number.isInteger(it.maxStack) && it.maxStack > 0 ? { maxStack: it.maxStack } : {}),
        }))
    : [];
  return {
    name: base.username,
    username: base.username,
    playerId: base.playerId,
    houseCode: base.houseCode,
    registered: true,
    accessory:raw?.accessory===5&&!(cleanLeague(raw?.league)?.stats?.[3]?.win>0)?0:[1,2,3,4,5].includes(raw?.accessory)?raw.accessory:0,avatar:playerAvatars.includes(raw?.avatar) ? raw.avatar : 0,
    outfit: Number.isInteger(raw?.outfit) && raw.outfit >= 0 && raw.outfit <= 8 ? raw.outfit : 0,
    metOyen:!!raw?.metOyen,league:cleanLeague(raw?.league), skin:[0,1,2,3,4,5,6,7,8].includes(raw?.skin) ? raw.skin : 0,
    tournament: sanitizeTournament(raw?.tournament),
    coins: num(raw?.coins, 25),
    fruit: num(raw?.fruit, 0),
    fish: arr(raw?.fish).filter(i=>i>=0&&i<5).slice(0,12),
    tank: cleanTank(decor,raw?.tank),
    bag: [0, 1, 2].includes(raw?.bag) ? raw.bag : 0,
    bagItems,
    rounds: num(raw?.rounds, 0),
    wins: num(raw?.wins, 0),
    matchWins: num(raw?.matchWins, 0),
    cekiCatches: num(raw?.cekiCatches, 0),
    jokerCloses: num(raw?.jokerCloses, 0),
    questsDone: num(raw?.questsDone, 0),
    houseReward: !!raw?.houseReward,
    houseSize: Number.isInteger(raw?.houseSize) && raw.houseSize >= 2 && raw.houseSize <= 8 ? raw.houseSize : 3,
    houseDecks: Number.isInteger(raw?.houseDecks) && raw.houseDecks >= 1 && raw.houseDecks <= 4 ? raw.houseDecks : 2,
    houseRules: normalizeRules(raw?.houseRules),
    decor,
    hiddenDecor,
    outfits: arr(raw?.outfits, []),
    skins: arr(raw?.skins, [0]),
    walls: arr(raw?.walls, [0]),
    floors: arr(raw?.floors, [0]),
    rugs: arr(raw?.rugs, [0]),
    houseStyle: cleanStyle(hs),
    friends: Array.isArray(raw?.friends)
      ? [...new Set(raw.friends.filter(isPlayerId))].slice(0, 50)
      : [],
    trees: raw?.trees && typeof raw.trees === "object" ? raw.trees : {},
    cool: raw?.cool && typeof raw.cool === "object" ? raw.cool : {},
    quests: raw?.quests && typeof raw.quests === "object" ? raw.quests : {},
  };
}
const lifetime=30*86400000
const newSession=()=>Date.now()+'.'+hex(24)
function sessionCookie(token){
 return '__Host-remi='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(token?lifetime/1000:0)
}
async function throttle(db,key){
 await db.prepare('CREATE TABLE IF NOT EXISTS login_limits (id TEXT PRIMARY KEY, until_ms INTEGER, attempts INTEGER)').run()
 const now=Date.now()
 await db.prepare('DELETE FROM login_limits WHERE until_ms<=?').bind(now).run()
 const r=await db.prepare('INSERT INTO login_limits VALUES(?,?,1) ON CONFLICT(id) DO UPDATE SET attempts=attempts+1 RETURNING attempts').bind(key,now+300000).first()
 if(r.attempts>12)fail('Terlalu banyak percobaan. Coba lagi dalam 5 menit.')
}
async function handleAccount(b, db) {
  const now = Date.now();
  if (b.op === "register") {
    const username = String(b.username || "").trim().replace(/\s+/g, " ");
    const pin = String(b.pin || "");
    if (username.length < 3 || username.length > 14 || !/^[a-zA-Z0-9_ -]+$/.test(username))
      fail("Username 3–14 karakter (huruf, angka, _, -)");
    if (pin.length < 4 || pin.length > 32) fail("PIN/Password minimal 4 karakter");
    const lower = username.toLowerCase();
    const exists = await db
      .prepare("SELECT player_id FROM users WHERE username_lower = ?")
      .bind(lower)
      .first();
    if (exists) fail("Username sudah dipakai");
    const playerId = "PLR-" + hex(3);
    const houseCode = hex(3);
    const authToken = newSession();
    const pinHash = await hashPin(pin);
    const profile = sanitizeProfile(
      { ...(b.profile?.registered===true ? b.profile : {}), avatar: b.avatar ?? b.profile?.avatar },
      { username, playerId, houseCode }
    );
    profile._rev=0
    await db
      .prepare(
        "INSERT INTO users (player_id, username, username_lower, pin_hash, house_code, profile_json, auth_token, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(playerId, username, lower, pinHash, houseCode, JSON.stringify(profile), authToken, now)
      .run();
    return { authToken, profile };
  }
  if (b.op === "login") {
    const key = String(b.username || "").trim().toLowerCase();
    const pin = String(b.pin || "");
    if (!key || !pin) fail("Masukkan username/ID dan PIN");
    const row = await db
      .prepare(
        "SELECT player_id, pin_hash, profile_json, auth_token FROM users WHERE username_lower = ? OR LOWER(player_id) = ?"
      )
      .bind(key, key)
      .first();
    if (!row || !(await verifyPin(pin, row.pin_hash))) fail("Username/ID atau PIN salah");
    const authToken=newSession()
    await db.prepare('UPDATE users SET auth_token=? WHERE player_id=?').bind(authToken,row.player_id).run()
    return {authToken,profile:JSON.parse(row.profile_json)};
  }
  if(b.op==='logout'){
    await db.prepare('UPDATE users SET auth_token=? WHERE auth_token=?').bind('closed-'+hex(24),b.authToken).run()
    return {ok:true}
  }
  if (b.op === "profile_get") {
    const tok = String(b.authToken || "");
    if (!tok) fail("Sesi akun tidak valid");
    const row = await db
      .prepare("SELECT profile_json FROM users WHERE auth_token = ?")
      .bind(tok)
      .first();
    if (!row) fail("Sesi akun tidak valid");
    if(b.legacy){
      const authToken=newSession()
      const change=await db.prepare('UPDATE users SET auth_token=? WHERE auth_token=?').bind(authToken,tok).run()
      if(!(change.meta?.changes??change.changes))fail('Sesi akun tidak valid')
      return {authToken,profile:JSON.parse(row.profile_json)}
    }
    return { profile: JSON.parse(row.profile_json) };
  }
  if (b.op === "profile_save") {
    const tok = String(b.authToken || "");
    if (!tok) fail("Sesi akun tidak valid");
    const row = await db
      .prepare("SELECT player_id, username, house_code, profile_json FROM users WHERE auth_token = ?")
      .bind(tok)
      .first();
    if (!row) fail("Sesi akun tidak valid");
    const prior=JSON.parse(row.profile_json)
    if(b.writeId && b.writeId===prior._write)return {ok:true,rev:prior._rev}
    if((b.profile?._rev??0)!==(prior._rev??0)||b.profile?.playerId!==row.player_id)return {conflict:true,profile:prior}
    const profile = sanitizeProfile(b.profile || {}, {
      username: row.username,
      playerId: row.player_id,
      houseCode: row.house_code,
    });
    settle(prior,profile,b.profile)
    profile._rev=(prior._rev||0)+1
    profile._write=String(b.writeId||'').slice(0,64)
    const result=await db.prepare("UPDATE users SET profile_json = ?, updated_at = ? WHERE auth_token = ? AND profile_json = ?")
      .bind(JSON.stringify({...prior,...profile}), now, tok,row.profile_json).run()
    if(!(result.meta?.changes??result.changes))return {retry:true}
    return {ok:true,rev:profile._rev,updatedAt:now}
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" && request.method === "POST") {
      try {
        const ct = request.headers.get("content-type") || "";
        if (!ct.includes("application/json")) fail("Format salah");
        const raw = await request.text();
        if (raw.length > 65536) fail("Terlalu besar");
        const body = JSON.parse(raw);
        delete body.verified
        if(['create','join','t_create','t_join','t_active','t_invite'].includes(body.op)){
          const tok=request.headers.get('cookie')?.match(/(?:^|; *)__Host-remi=([^;]+)/)?.[1]
          if(tok&&Number(tok.split('.')[0])+lifetime>Date.now()){
            body.verified=await env.DB.prepare('SELECT player_id, username FROM users WHERE auth_token=?').bind(tok).first()
            if(body.verified)body.playerId=body.verified.player_id
          }
        }
        if (ACCOUNT_OPS.has(body?.op)&&body.op!=='leaderboard') {
          const origin=request.headers.get('origin')
          if(origin&&origin!==url.origin)fail('Asal permintaan tidak sesuai')
          const cookie=request.headers.get('cookie')?.match(/(?:^|; *)__Host-remi=([^;]+)/)?.[1]
          body.legacy=!cookie&&body.op==='profile_get'&&/^[a-f0-9]{48}$/i.test(body.authToken)
          body.authToken=body.legacy?body.authToken:cookie||''
          if(['profile_get','profile_save'].includes(body.op)&&!body.legacy&&
            (!/^\d+\.[a-f0-9]{48}$/i.test(body.authToken)||Number(body.authToken.split('.')[0])+lifetime<Date.now()))fail('Sesi akun tidak valid')
          if(['register','login'].includes(body.op)){
            const ip=request.headers.get('cf-connecting-ip')||'local'
            await throttle(env.DB,body.op+':'+ip)
            if(body.op==='login')await throttle(env.DB,'user:'+String(body.username).trim().toLowerCase().slice(0,64))
          }
          const result=await handleAccount(body,env.DB)
          const headers={'Cache-Control':'no-store'}
          if(result.authToken){
            headers['Set-Cookie']=sessionCookie(result.authToken)
            result.authToken='cookie'
          }else if(body.op==='logout')headers['Set-Cookie']=sessionCookie('')
          return Response.json(result,{headers});
        }
        if (body?.op === "friend_find") {
          const q = String(body.query || "").trim().toLowerCase();
          if (q) {
            const row = await env.DB
              .prepare(
                "SELECT player_id, username, profile_json FROM users WHERE username_lower = ? OR LOWER(player_id) = ?"
              )
              .bind(q, q)
              .first();
            if (row) {
              try {
                const prof = JSON.parse(row.profile_json);
                body.registered = {
                  playerId: row.player_id,
                  name: prof.name || row.username,
                  avatar: prof.avatar || 0,
                };
              } catch {}
            }
          }
        }
        if (body?.op === "friends_list") {
          const ids = Array.isArray(body.ids)
            ? [...new Set(body.ids.filter(isPlayerId))].slice(0, 50)
            : [];
          if (ids.length) {
            const placeholders = ids.map(() => "?").join(",");
            const res = await env.DB
              .prepare(
                `SELECT player_id, username, profile_json FROM users WHERE player_id IN (${placeholders})`
              )
              .bind(...ids)
              .all();
            body.registered = (res.results || []).map((row) => {
              let prof = {};
              try {
                prof = JSON.parse(row.profile_json);
              } catch {}
              return {
                playerId: row.player_id,
                name: prof.name || row.username,
                avatar: prof.avatar || 0,
              };
            });
          }
        }
        const result = await env.LOBBY.getByName("main").handleApi(body);
        return Response.json(result);
      } catch (e) {
        return Response.json({ error: e.message }, { status: 400 });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
