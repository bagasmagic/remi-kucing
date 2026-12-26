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
        const seatToken = r.players?.[r.game.turn];
        const seatMember = seatToken
          ? r.members.find((x) => x.token === seatToken)
          : r.members[r.game.turn];
        if (seatMember && idle(seatMember)) {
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

    if (dirty || b.op === "poll") this.save();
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" && request.method === "POST") {
      try {
        const ct = request.headers.get("content-type") || "";
        if (!ct.includes("application/json")) fail("Format salah");
        const raw = await request.text();
        if (raw.length > 4096) fail("Terlalu besar");
        const result = await env.LOBBY.getByName("main").handleApi(JSON.parse(raw));
        return Response.json(result);
      } catch (e) {
        return Response.json({ error: e.message }, { status: 400 });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
