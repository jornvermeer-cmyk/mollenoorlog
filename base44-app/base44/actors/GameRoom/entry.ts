// Mollenoorlog online room: one instance per match (the room id is the invite code).
// The room decides who plays, whose turn it is, the wind and who won. The player whose turn it is
// runs the physics in their own browser and streams it to the other player; at the end of the turn
// they report the result, which the room checks and stores.
import { Actor } from 'base44:runtime/actors';

const NAMES = ['Bram', 'Fenna', 'Joep', 'Sanne', 'Kees', 'Mila', 'Daan', 'Noor', 'Pim', 'Lotte', 'Teun', 'Iris'];
const AMMO = { bazooka: -1, grenade: -1, cluster: 3, homing: 2, shotgun: -1, bat: -1, dynamite: 2, mine: 3, air: 1, tele: 2 };
const TURN_LIMIT_MS = 100000;
const W = 2400, H = 1200;

const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);

export default class GameRoom extends Actor {
  players = [];   // [{ userId, name, seat }]
  status = 'lobby'; // lobby | playing | over
  game = null;

  async handleStart() {
    const s = await this.storage.get('room');
    if (s) { this.players = s.players || []; this.status = s.status || 'lobby'; this.game = s.game || null; }
  }

  save() { return this.storage.put('room', { players: this.players, status: this.status, game: this.game }); }

  seatOf(conn) {
    const id = conn.identity && conn.identity.type === 'authenticated' ? conn.identity.userId : null;
    const p = id && this.players.find((x) => x.userId === id);
    return p ? p.seat : -1;
  }

  lobbyMsg() {
    const online = new Set(this.getConnections().map((c) => (c.identity && c.identity.userId) || ''));
    return { type: 'lobby', status: this.status, n: this.game ? this.game.n : 3,
      players: this.players.map((p) => ({ seat: p.seat, name: p.name, online: online.has(p.userId) })) };
  }

  async handleConnect(conn) {
    if (!conn.identity || conn.identity.type !== 'authenticated') { conn.reject(4001, 'Log eerst in'); return; }
    const userId = conn.identity.userId;
    let p = this.players.find((x) => x.userId === userId);
    if (!p) {
      if (this.players.length >= 2) { conn.reject(4003, 'Dit spel is al vol'); return; }
      const seat = this.players.some((x) => x.seat === 0) ? 1 : 0;
      p = { userId, name: seat ? 'Speler 2' : 'Speler 1', seat };
      this.players.push(p);
      await this.save();
    }
    conn.send({ type: 'you', seat: p.seat });
    this.broadcast(this.lobbyMsg());
    if (this.game) conn.send({ type: 'game', game: this.publicGame() });
  }

  async handleClose() {
    this.broadcast(this.lobbyMsg());
  }

  publicGame() { return { ...this.game, status: this.status }; }

  async handleMessage(conn, msg) {
    if (typeof msg !== 'object' || msg === null || typeof msg.type !== 'string') return;
    const seat = this.seatOf(conn);
    if (seat < 0) return;

    if (msg.type === 'hello') {
      const p = this.players.find((x) => x.seat === seat);
      const name = cleanName(msg.name);
      if (p && name && p.name !== name) { p.name = name; await this.save(); }
      this.broadcast(this.lobbyMsg());
      return;
    }

    if (msg.type === 'start') {
      if (seat !== 0 || this.players.length < 2 || this.status === 'playing') return;
      const n = [2, 3, 4].includes(msg.n) ? msg.n : 3;
      const names = [...NAMES].sort(() => Math.random() - 0.5);
      const critters = [];
      for (let i = 0; i < n; i++) for (let t = 0; t < 2; t++) critters.push({ team: t, name: names[critters.length], hp: 100, dead: false, drowned: false, x: null, y: null, dir: 1 });
      const first = Math.random() < 0.5 ? 0 : 1;
      this.game = {
        seed: 1 + Math.floor(Math.random() * 1e9), n, critters, craters: [], mines: [],
        ammo: [{ ...AMMO }, { ...AMMO }], w: [0, 0], idx: [0, 0], winner: null,
        turn: { no: 1, team: first, c: critters.findIndex((c) => c.team === first), wind: this.newWind() },
      };
      this.game.idx[first] = 1;
      this.status = 'playing';
      await this.save();
      this.scheduleTurn();
      this.broadcast(this.lobbyMsg());
      this.broadcast({ type: 'game', game: this.publicGame() });
      return;
    }

    if (msg.type === 'live') {
      // the active player's moves, passed on to the other player as-is (not stored)
      if (this.status !== 'playing' || !this.game || seat !== this.game.turn.team || msg.no !== this.game.turn.no) return;
      if (typeof msg.d !== 'object' || msg.d === null) return;
      this.broadcast({ type: 'live', no: msg.no, d: msg.d });
      return;
    }

    if (msg.type === 'turnEnd') {
      const g = this.game;
      if (this.status !== 'playing' || !g || seat !== g.turn.team || msg.no !== g.turn.no) return;
      if (!Array.isArray(msg.critters) || msg.critters.length !== g.critters.length) return;
      const next = msg.critters.map((c, i) => {
        const old = g.critters[i];
        if (typeof c !== 'object' || c === null) return old;
        const hp = Math.round(num(c.hp, 0, 100) ?? old.hp);
        const dead = old.dead || !!c.dead || hp <= 0;
        return { team: old.team, name: old.name, hp: dead ? 0 : Math.min(old.hp, hp), dead, drowned: old.drowned || !!c.drowned,
          x: num(c.x, -400, W + 400) ?? old.x, y: num(c.y, -2000, H + 200) ?? old.y, dir: c.dir < 0 ? -1 : 1 };
      });
      const newCraters = (Array.isArray(msg.craters) ? msg.craters : []).slice(0, 400)
        .map((c) => (Array.isArray(c) ? [num(c[0], -100, W + 100), num(c[1], -100, H + 100), num(c[2], 1, 90)] : null))
        .filter((c) => c && c.every((v) => v !== null)).map((c) => c.map(Math.round));
      g.craters = g.craters.concat(newCraters).slice(-4000);
      g.mines = (Array.isArray(msg.mines) ? msg.mines : []).slice(0, 30)
        .map((m) => (Array.isArray(m) ? [num(m[0], 0, W), num(m[1], 0, H), num(m[2], 0, 5) ?? 0] : null))
        .filter((m) => m && m[0] !== null && m[1] !== null);
      // ammo can only go down
      const a = msg.ammo && typeof msg.ammo === 'object' ? msg.ammo : {};
      for (const k of Object.keys(AMMO)) {
        const old = g.ammo[seat][k], v = num(a[k], -1, 99);
        if (v === null || old === -1) continue;
        g.ammo[seat][k] = Math.max(0, Math.min(old, v));
      }
      if (Number.isInteger(msg.w) && msg.w >= 0 && msg.w < 10) g.w[seat] = msg.w;
      g.critters = next;
      await this.advance();
      return;
    }

    if (msg.type === 'rematch') {
      if (this.status !== 'over') return;
      this.status = 'lobby';
      this.game = null;
      await this.save();
      this.broadcast(this.lobbyMsg());
      this.broadcast({ type: 'reset' });
    }
  }

  newWind() { return Math.round((Math.random() * 2 - 1) * 10) / 10; }

  async advance() {
    const g = this.game;
    const alive = [0, 1].filter((t) => g.critters.some((c) => c.team === t && !c.dead));
    if (alive.length <= 1) {
      this.status = 'over';
      g.winner = alive.length === 1 ? alive[0] : null;
      this.cancelSchedule('turn');
    } else {
      const team = g.turn.team === 0 ? 1 : 0;
      const list = g.critters.map((c, i) => ({ c, i })).filter((x) => x.c.team === team && !x.c.dead);
      const pick = list[g.idx[team] % list.length];
      g.idx[team]++;
      g.turn = { no: g.turn.no + 1, team, c: pick.i, wind: this.newWind() };
      this.scheduleTurn();
    }
    await this.save();
    this.broadcast(this.lobbyMsg());
    this.broadcast({ type: 'game', game: this.publicGame() });
  }

  scheduleTurn() {
    this.turnDeadlineNo = this.game.turn.no;
    this.storage.put('deadlineNo', this.game.turn.no);
    this.schedule('turn', Date.now() + TURN_LIMIT_MS);
  }

  async handleWake(key) {
    if (key !== 'turn' || this.status !== 'playing' || !this.game) return;
    const no = await this.storage.get('deadlineNo');
    if (no !== this.game.turn.no) return;
    // the active player went quiet (closed the app): skip their turn
    await this.advance();
  }
}
