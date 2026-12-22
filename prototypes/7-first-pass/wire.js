const SHARED = ["place", "ally", "goal"];
const PRIVATE = new Set(["bend", "input", "struck", "landing", "stolen", "calmAt", "gone", "answers", "chosen", "walked", "stoodFor", "steppedAt", "hurtAt", "around", "hurled", "turn", "by", "helper", "sore", "soreAt", "heldFor", "count", "prey"]);
const MISSING = Symbol("missing");

const isBody = (value) => value.id !== undefined && value.kind !== undefined;

function pack(value) {
  if (typeof value === "number") return Number.isFinite(value) ? Math.round(value * 100) / 100 : { $: "n", v: String(value) };
  if (value === undefined || typeof value === "function" || value instanceof Set) return null;
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Map) return { $: "m", v: [...value].map(([key, one]) => [pack(key), pack(one)]) };
  if (Array.isArray(value)) return value.map(pack);
  if (isBody(value)) return { $: "b", v: value.id };
  if (value.lawId) return { $: "p", v: value.id };
  return packFields(value);
}

const packFields = (object, skip = PRIVATE) => Object.fromEntries(Object.entries(object).filter(([key, value]) => !skip.has(key) && value !== undefined && typeof value !== "function").map(([key, value]) => [key, key === "dials" ? packDials(value) : pack(value)]));
const QUIET = new Set(["swept", "carried", "crushed", "swollen"]);
const liveTimers = (timers, time) => Object.fromEntries(Object.entries(timers).filter(([name, until]) => until > time && !QUIET.has(name)));
const packDials = (dials) => Object.fromEntries(Object.entries(dials).filter(([, { level, target }]) => level || target).map(([law, { level, target }]) => [law, { level: pack(level), target }]));

function unpack(value, bodies) {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((one) => unpack(one, bodies)).filter((one) => one !== MISSING && one?.body !== MISSING);
  if (value.$ === "n") return Number(value.v);
  if (value.$ === "b") return bodies.get(value.v) ?? MISSING;
  if (value.$ === "p") return findPower(value.v);
  if (value.$ === "m") return new Map(value.v.map(([key, one]) => [unpack(key, bodies), unpack(one, bodies)]).filter(([key]) => key !== MISSING));
  return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, unpack(one, bodies)]));
}

class Sender {
  constructor() { this.forget(); }

  forget() { Object.assign(this, { world: null, fields: {}, bodies: new Map(), marked: new Set() }); }

  changes(before, after) {
    const changed = {};
    for (const [key, value] of Object.entries(after)) {
      const text = JSON.stringify(value);
      if (before[key] === text) continue;
      before[key] = text;
      changed[key] = value;
    }
    for (const key of Object.keys(before)) if (!(key in after)) {
      delete before[key];
      changed[key] = null;
    }
    return changed;
  }

  next(world) {
    if (this.world !== world) this.forget();
    this.world = world;
    const plain = Object.fromEntries(Object.entries(world).filter(([key, value]) => SHARED.includes(key) || ["number", "string", "boolean"].includes(typeof value)));
    const news = { type: "world", world: this.changes(this.fields, packFields(plain)), bodies: [], gone: [], marks: [] };
    const here = new Set();
    for (const body of world.bodies) {
      here.add(body.id);
      if (!this.bodies.has(body.id)) this.bodies.set(body.id, {});
      const changed = this.changes(this.bodies.get(body.id), packFields({ ...body, timers: liveTimers(body.timers, world.time) }));
      if (Object.keys(changed).length) news.bodies.push([body.id, changed]);
    }
    for (const id of this.bodies.keys()) if (!here.has(id)) {
      this.bodies.delete(id);
      news.gone.push(id);
    }
    for (const mark of world.marks) if (!this.marked.has(mark)) news.marks.push(packFields(mark));
    this.marked = new Set(world.marks);
    return news;
  }

  whole() {
    const read = (texts) => Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, JSON.parse(text)]));
    return { type: "world", isWhole: true, world: read(this.fields), bodies: [...this.bodies].map(([id, texts]) => [id, read(texts)]), gone: [], marks: [] };
  }
}

const SENDS = 30;
const GLIDE = ["x", "y", "z"], JUMP = 160;

class Mirror {
  constructor(seat) {
    this.seat = seat;
    this.clear();
  }

  clear() {
    this.bodies = new Map();
    this.world = Object.assign(Object.create(Trip.prototype), { bodies: [], marks: [], later: [], time: 0, slowFor: 0, jolt: 0 });
    Object.assign(this, { since: 0, clock: { from: 0, to: 0 }, isReady: false });
  }

  take({ isWhole, world, bodies, gone, marks }) {
    if (isWhole) this.clear();
    const { world: mine } = this;
    for (const [id] of bodies) if (!this.bodies.has(id)) this.bodies.set(id, { id, isNew: true });
    for (const [id, changed] of bodies) {
      const body = this.bodies.get(id);
      for (const [key, value] of Object.entries(changed)) {
        if (GLIDE.includes(key) && !body.isNew) continue;
        const read = unpack(value, this.bodies);
        body[key] = read === MISSING || read === null ? undefined : read;
      }
      if (body.power) body.bend = body.power.bend;
      body.from = { x: body.x, y: body.y, z: body.z };
      body.to = { ...(body.to ?? body.from) };
      for (const key of GLIDE) if (key in changed) body.to[key] = changed[key];
      if (Math.hypot(body.to.x - body.x, body.to.y - body.y) > JUMP) body.from = { ...body.to };
      delete body.isNew;
    }
    for (const [key, value] of Object.entries(world)) if (key !== "time") {
      const read = unpack(value, this.bodies);
      mine[key] = read === MISSING ? null : read;
    }
    for (const mark of marks) {
      const read = Object.fromEntries(Object.entries(mark).map(([key, value]) => [key, unpack(value, this.bodies)]));
      if (!Object.values(read).includes(MISSING)) mine.marks.push({ ...read, born: Math.min(read.born, mine.time) });
    }
    for (const id of gone) this.bodies.delete(id);
    mine.bodies = [...this.bodies.values()];
    mine.hero = mine.bodies.find((body) => body.seat === this.seat) ?? mine.bodies.find(({ kind }) => kind === "hero");
    if ("time" in world) this.clock = isWhole || !this.isReady ? { from: world.time, to: world.time } : { from: mine.time, to: world.time };
    this.since = 0;
    this.isReady = Boolean(mine.hero && mine.place);
    this.glide(0);
  }

  glide(passed) {
    this.since += passed;
    const share = clamp(this.since * SENDS, 0, 1), { world } = this;
    world.time = this.clock.from + (this.clock.to - this.clock.from) * share;
    for (const body of world.bodies) for (const key of GLIDE) body[key] = body.from[key] + (body.to[key] - body.from[key]) * share;
    world.marks = world.marks.filter((mark) => world.time - mark.born < mark.life);
  }
}
