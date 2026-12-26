import { DurableObject } from "cloudflare:workers";
import { deal, commit, view, spectatorView, bot, expireTurn } from "./public/game.js";

const MAX_HOUSE_GUESTS = 8;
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
    });
  }

  save() {
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO kv (k, v) VALUES ('rooms', ?)",
      JSON.stringify([...this.rooms.entries()])
    );
  }

  sweep(now) {
    let changed = false;
    const idle = (x) => now - x.last > 60000;
    for (const [code, r] of this.rooms) {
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
    return changed;
  }

  async alarm() {
    if (this.sweep(Date.now())) this.save();
    if (this.rooms.size > 0) {
      await this.ctx.storage.setAlarm(Date.now() + 1500);
    }
  }

  async handleApi(b) {
    const now = Date.now();
    let dirty = this.sweep(now);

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

    const playerId =
      typeof b.playerId === "string"
        ? b.playerId.replace(/[^A-Z0-9-]/g, "").slice(0, 16)
        : "";
    const member = {
      playerId,
      outfit: [1, 2, 3, 4].includes(b.outfit) ? b.outfit : 0,
      x: 400,
      y: 481,
      dir: -1.57,
      seated: false,
      name:
        String(b.name || "Tamu")
          .replace(/[^\p{L}\d _-]/gu, "")
          .slice(0, 14) || "Tamu",
      avatar: [0, 1, 2, 3, 4].includes(b.avatar) ? b.avatar : 0,
      token: hex(24).toLowerCase(),
      last: now,
    };

    let r = this.rooms.get(b.code);
    let token = b.token;
    let rejoined = false;

    if (b.op === "create") {
      if (![2, 3, 4, 5].includes(b.size) || ![1, 2].includes(b.decks))
        fail("Pengaturan tidak valid");
      const decor = [1, 2, 3, 4, 5].filter(
        (k) => Array.isArray(b.decor) && b.decor.includes(k)
      );
      const style = cleanStyle(b.style);
      const desired =
        b.private &&
        typeof b.houseCode === "string" &&
        /^[A-F0-9]{6}$/.test(b.houseCode)
          ? b.houseCode
          : null;
      if (desired && this.rooms.has(desired)) {
        const existing = this.rooms.get(desired);
        if (existing.private && existing.ownerId && existing.ownerId === playerId) {
          r = existing;
          r.decor = decor;
          r.style = style;
          if (!r.game) {
            r.size = b.size;
            r.decks = b.decks;
          }
          const prev = r.members.find((x) => x.playerId && x.playerId === playerId);
          if (prev) {
            prev.name = member.name;
            prev.avatar = member.avatar;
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
          private: !!b.private,
          ownerId: b.private ? playerId : null,
          decor,
          style,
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
        if (r.game || m.length >= MAX_HOUSE_GUESTS)
          fail("Rumah penuh atau sedang bermain");
      } else if (r.game || m.length >= r.size) {
        fail("Meja penuh atau sudah bermain");
      }
      member.x = 220 + (m.length % 6) * 70;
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

    if (expireTurn(r.game, now)) {
      r.v++;
      dirty = true;
    }

    const hostIdx = m.findIndex((x) => now - x.last < 60000);

    if (!r.game && r.private) {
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
        if (![2, 3, 4, 5].includes(b.size) || ![1, 2].includes(b.decks))
          fail("Pengaturan tidak valid");
        r.size = b.size;
        r.decks = b.decks;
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
      if (
        !m[i].seated &&
        b.op === "poll" &&
        [b.x, b.y, b.dir].every(Number.isFinite)
      ) {
        m[i].x = Math.max(75, Math.min(725, b.x));
        m[i].y = Math.max(200, Math.min(520, b.y));
        m[i].dir = b.dir;
      }
    }

    if (r.private && b.op === "style") {
      if (i !== hostIdx) fail("Hanya tuan rumah yang mengatur rumah");
      r.style = cleanStyle(b.style);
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
          m.forEach((x) => (x.seated = false));
        } else {
          m[i].seated = false;
          if (r.players) {
            const k = r.players.indexOf(token);
            if (k >= 0) r.players[k] = null;
            if (r.players.every((t) => !t)) {
              r.game = null;
              r.players = null;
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

    if (b.op === "start" || b.op === "next") {
      if (i !== hostIdx || (r.game && r.game.phase !== "end"))
        fail("Tunggu semua pemain");
      if (!r.game) {
        if (r.private) {
          const seated = m.filter((x) => x.seated);
          if (seated.length !== r.size)
            fail("Tunggu meja penuh (" + seated.length + "/" + r.size + " duduk)");
          r.players = seated.map((x) => x.token);
          r.game = deal(seated, r.decks);
        } else {
          if (m.length !== r.size) fail("Tunggu semua pemain");
          r.players = m.map((x) => x.token);
          r.game = deal(m, r.decks);
        }
      } else {
        r.game =
          r.game.champ == null
            ? deal(r.game.players, r.decks, r.game.round + 1)
            : deal(
                r.game.players.map((p) => ({ ...p, score: 0 })),
                r.decks,
                1
              );
      }
      r.v++;
      dirty = true;
    }

    const gi = r.players ? r.players.indexOf(token) : i;
    if (b.op === "move") {
      if (!r.game || gi < 0 || b.v !== r.v) fail("Meja berubah");
      commit(r.game, gi, b.a, b.c);
      r.v++;
      dirty = true;
    }

    if (dirty) this.save();
    if (this.rooms.size > 0) {
      const currentAlarm = await this.ctx.storage.getAlarm();
      if (!currentAlarm) await this.ctx.storage.setAlarm(Date.now() + 1500);
    }

    return {
      now: Date.now(),
      private: r.private,
      decor: r.private ? r.decor : [],
      style: r.private ? r.style : undefined,
      host: m.findIndex((x) => now - x.last < 60000),
      ownerName: m[0]?.name,
      code: r.code,
      token,
      me: i,
      size: r.size,
      decks: r.decks,
      v: r.v,
      inGame: !!r.game,
      seatedCount: m.filter((x) => x.seated).length,
      maxGuests: r.private ? MAX_HOUSE_GUESTS : r.size,
      members: m.map((x) => ({
        name: x.name,
        avatar: x.avatar,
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

const ACCOUNT_OPS = new Set(["register", "login", "profile_get", "profile_save", "leaderboard"]);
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
  return {
    name: base.username,
    username: base.username,
    playerId: base.playerId,
    houseCode: base.houseCode,
    registered: true,
    avatar: [0, 1, 2, 3, 4].includes(raw?.avatar) ? raw.avatar : 0,
    outfit: [0, 1, 2, 3, 4].includes(raw?.outfit) ? raw.outfit : 0,
    skin: [0, 1, 2, 3, 4].includes(raw?.skin) ? raw.skin : 0,
    coins: num(raw?.coins, 25),
    fruit: num(raw?.fruit, 0),
    rounds: num(raw?.rounds, 0),
    wins: num(raw?.wins, 0),
    matchWins: num(raw?.matchWins, 0),
    cekiCatches: num(raw?.cekiCatches, 0),
    jokerCloses: num(raw?.jokerCloses, 0),
    questsDone: num(raw?.questsDone, 0),
    houseReward: !!raw?.houseReward,
    houseSize: [2, 3, 4, 5].includes(raw?.houseSize) ? raw.houseSize : 3,
    houseDecks: [1, 2].includes(raw?.houseDecks) ? raw.houseDecks : 2,
    decor: arr(raw?.decor, []),
    outfits: arr(raw?.outfits, []),
    skins: arr(raw?.skins, [0]),
    walls: arr(raw?.walls, [0]),
    floors: arr(raw?.floors, [0]),
    rugs: arr(raw?.rugs, [0]),
    houseStyle: cleanStyle(hs),
    trees: raw?.trees && typeof raw.trees === "object" ? raw.trees : {},
    cool: raw?.cool && typeof raw.cool === "object" ? raw.cool : {},
    quests: raw?.quests && typeof raw.quests === "object" ? raw.quests : {},
  };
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
    const authToken = hex(24).toLowerCase();
    const pinHash = await hashPin(pin);
    const profile = sanitizeProfile(
      { ...(b.profile || {}), avatar: b.avatar ?? b.profile?.avatar },
      { username, playerId, houseCode }
    );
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
    return { authToken: row.auth_token, profile: JSON.parse(row.profile_json) };
  }
  if (b.op === "profile_get") {
    const tok = String(b.authToken || "");
    if (!tok) fail("Sesi akun tidak valid");
    const row = await db
      .prepare("SELECT profile_json FROM users WHERE auth_token = ?")
      .bind(tok)
      .first();
    if (!row) fail("Sesi akun tidak valid");
    return { profile: JSON.parse(row.profile_json) };
  }
  if (b.op === "profile_save") {
    const tok = String(b.authToken || "");
    if (!tok) fail("Sesi akun tidak valid");
    const row = await db
      .prepare("SELECT player_id, username, house_code FROM users WHERE auth_token = ?")
      .bind(tok)
      .first();
    if (!row) fail("Sesi akun tidak valid");
    const profile = sanitizeProfile(b.profile || {}, {
      username: row.username,
      playerId: row.player_id,
      houseCode: row.house_code,
    });
    await db
      .prepare("UPDATE users SET profile_json = ?, updated_at = ? WHERE auth_token = ?")
      .bind(JSON.stringify(profile), now, tok)
      .run();
    return { ok: true, updatedAt: now };
  }
  if (b.op === "leaderboard") {
    const res = await db
      .prepare("SELECT profile_json FROM users ORDER BY updated_at DESC LIMIT 50")
      .all();
    const list = (res.results || [])
      .map((r) => {
        try {
          const p = JSON.parse(r.profile_json);
          return {
            name: p.name,
            avatar: p.avatar || 0,
            wins: p.wins || 0,
            matchWins: p.matchWins || 0,
            coins: p.coins || 0,
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .sort((a, b) => b.matchWins - a.matchWins || b.wins - a.wins || b.coins - a.coins)
      .slice(0, 10);
    return { list };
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
        if (raw.length > 16384) fail("Terlalu besar");
        const body = JSON.parse(raw);
        if (ACCOUNT_OPS.has(body?.op)) {
          return Response.json(await handleAccount(body, env.DB));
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
