const NEWS = { each: 20, wide: 900, high: 1100, extra: 120, jump: 200, spare: 0.006, most: 0.25, window: 60, points: 12, ending: 1.1 };
const NEWS_NEUTRAL = {
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, facing: 0, windupLeft: 0, scale: 1, pace: 1, walk: 1, gravity: 1, lift: 0, pull: 0, bounce: 0.4, impact: 1, flung: 1, hold: 1, spring: 1,
  ghost: false, toughness: 1, slick: 0, sticky: 0, tall: 0, edge: 0, bite: 1, noise: 0, dials: {}, timers: {},
};
const NEWS_SKIPPED = new Set(["id", "kind", "bend", "input", "struck", "gone", "walked", "stoodFor", "steppedAt", "hurtAt", "turn", "by", "sore", "soreAt", "heldFor", "count", "heard", "heardAt", "firsts", "calmAt", "restsUntil", "swelling", "rests", "age", "wait", "grown", "thinksAt", "forcedUntil", "swamX", "swamY", "dry", "watched", "goneAt", "foesMetAt", "foesSeenAt", "wish", "fellAt", "upAt", "hail", "lawCarried", "flying", "seatedAt", "helmedAt"]);
const NEWS_FINE = new Set(["x", "y", "z", "vx", "vy", "vz"]);
const NEWS_WORLD = ["gust", "offers", "board", "folk"];
const NEWS_QUIET = new Set(["swept", "carried", "crushed", "swollen"]);
const NEWS_MISSING = Symbol("missing");
const NEWS_OWN = new Set(["pack", "stores", "seller", "kit", "holding", "placing", "queued", "worn"]);
const NEWS_WATCHED = ["x", "y", "hp", "lean", "ghost", "facing", "angle", "struckAt"];
const NEWS_GLIDES = ["x", "y", "z"];

const newsBodies = (...kept) => (list) => (list ?? []).map((one) => newsPick(one, ([key]) => key === "body" || kept.includes(key), (part) => part));
const NEWS_DRAWN = {
  answers: newsBodies(), chosen: newsBodies("side"), landing: newsBodies("at"),
  hurled: Boolean, around: Boolean, fallAge: () => 1,
  carriers: (carriers) => {
    const levels = new Map();
    for (const [body, { level }] of carriers ?? []) levels.set(newsRound(level), [...(levels.get(newsRound(level)) ?? []), body.id]);
    return { $: "c", v: [...levels] };
  },
};
const newsNotes = (hero) => {
  const { due = [], kept = [] } = skillNotes.get(hero) ?? {};
  return { due: due.map(({ area: { points }, at }) => ({ area: { points }, at })), kept };
};

const newsRound = (value, parts = 100) => (Number.isFinite(value) ? Math.round(value * parts) / parts : { $: "n", v: String(value) });
const newsText = (value) => (value !== null && typeof value === "object" ? JSON.stringify(value) : value);
const newsPick = (object, isWanted, act) => Object.fromEntries(Object.entries(object).filter(isWanted).map(act));

function newsPack(value) {
  if (typeof value === "number") return newsRound(value);
  if (value === undefined || value === null || typeof value === "function" || typeof value === "symbol" || value instanceof Set) return null;
  if (typeof value !== "object") return value;
  if (value instanceof Map) return { $: "m", v: [...value].map(([key, one]) => [newsPack(key), newsPack(one)]) };
  if (Array.isArray(value)) return value.map(newsPack);
  if (value.dials && value.id !== undefined) return { $: "b", v: value.id };
  if (value.lawId) return { $: "p", v: value.id };
  return newsPick(value, ([, one]) => one !== undefined && typeof one !== "function", ([key, one]) => [key, newsPack(one)]);
}

function newsUnpack(value, bodies) {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((one) => newsUnpack(one, bodies)).filter((one) => one !== NEWS_MISSING && one?.body !== NEWS_MISSING);
  if (value.$ === "n") return Number(value.v);
  if (value.$ === "b") return bodies.get(value.v) ?? NEWS_MISSING;
  if (value.$ === "p") return findPower(value.v);
  if (value.$ === "c") return new Map(value.v.flatMap(([level, ids]) => ids.filter((id) => bodies.has(id)).map((id) => [bodies.get(id), { level }])));
  if (value.$ === "m") return new Map(value.v.map(([key, one]) => [newsUnpack(key, bodies), newsUnpack(one, bodies)]).filter(([key]) => key !== NEWS_MISSING));
  return newsPick(value, () => true, ([key, one]) => [key, newsUnpack(one, bodies)]);
}

const newsDefaults = {};
function newsDefaultOf(kind) {
  const known = KINDS[kind] ?? {};
  return (newsDefaults[kind] ??= { ...NEWS_NEUTRAL, ...known, maxHp: known.hp, baseR: known.r, baseMass: known.mass, isFoe: Boolean(known.hit || known.loose), isHostile: Boolean(known.hit) });
}

function newsField(world, body, key, value) {
  if (key === "dials") return newsPick(value, ([, { level, target }]) => level || target, ([law, { level, target, until }]) => [law, { level: newsRound(level), target: newsRound(target), ...(Number.isFinite(until) && until > world.time + NEWS.ending && { until: newsRound(until, 10) }) }]);
  if (key === "timers") return newsPick(value, ([name, until]) => until > world.time && !NEWS_QUIET.has(name), ([name, until]) => [name, newsRound(until)]);
  if (NEWS_FINE.has(key)) return newsRound(value, 10);
  if (key === "carriers") return NEWS_DRAWN.carriers(value);
  if (Object.hasOwn(NEWS_DRAWN, key)) return newsPack(NEWS_DRAWN[key](value));
  return newsPack(value);
}

const newsPlaceOf = (mark) => (mark.x !== undefined ? mark : mark.body ?? mark.from ?? mark.center ?? mark.points?.[0] ?? null);
const newsIsNear = (hero, { x, y }, extra = 0) => Math.abs(x - hero.x) < NEWS.wide + extra && Math.abs(y - hero.y) < NEWS.high + extra;

class Reporter {
  constructor(world) { Object.assign(this, { world, tick: 0, seen: new Map(), markedAt: new WeakMap() }); }

  look() {
    const { world, seen } = this, tick = ++this.tick, here = new Set();
    for (const body of world.bodies) {
      if (body.kind === "seed" || body.gone) continue;
      here.add(body.id);
      let record = seen.get(body.id);
      if (!record) seen.set(body.id, record = { body, values: newsPick(newsDefaultOf(body.kind), () => true, ([key, value]) => [key, newsText(newsPack(value))]), sends: {}, at: {} });
      if (!this.isSame(record, body, tick)) this.compare(record, body, tick);
    }
    for (const id of seen.keys()) if (!here.has(id)) seen.delete(id);
    for (const mark of world.marks) if (!this.markedAt.has(mark)) this.markedAt.set(mark, tick);
  }

  // A thing at rest is only looked over fully twice a second.
  isSame(record, body, tick) {
    const { last } = record, isResting = this.world.isResting(body);
    const same = last && isResting && last.isResting && NEWS_WATCHED.every((key) => last[key] === body[key]) && (tick + body.id) % 10;
    if (!same) record.last = { isResting, ...Object.fromEntries(NEWS_WATCHED.map((key) => [key, body[key]])) };
    return Boolean(same);
  }

  compare(record, body, tick) {
    const { values, sends, at } = record, isHero = body.kind === "hero";
    for (const key in body) {
      const value = body[key];
      if (NEWS_SKIPPED.has(key) || value === undefined || typeof value === "function") continue;
      if (!isHero && value !== null && typeof value === "object" && key !== "dials" && key !== "timers") continue;
      const sent = newsField(this.world, body, key, value), text = newsText(sent);
      if (values[key] === text) continue;
      values[key] = text;
      sends[key] = sent;
      at[key] = tick;
    }
    for (const key in at) if (body[key] === undefined && sends[key] !== null) Object.assign(record, { values: { ...values, [key]: null }, sends: { ...sends, [key]: null }, at: { ...record.at, [key]: tick } });
  }

  newsFor(viewer) {
    const { world, seen, tick } = this, { hero } = viewer, isWhole = !viewer.known;
    if (isWhole) Object.assign(viewer, { known: new Set(), tick: 0, texts: {} });
    const news = { type: "news", me: hero.id, time: newsRound(world.time, 10000), heard: hero.heard, heardAt: newsRound(hero.heardAt, 10000), bodies: [], gone: [], marks: [], world: {} };
    if (isWhole) news.isWhole = true;
    const near = new Set();
    for (const [id, { body, sends, at }] of seen) {
      const isKnown = viewer.known.has(id);
      if (body !== hero && !newsIsNear(hero, body, isKnown ? NEWS.extra : 0)) continue;
      near.add(id);
      let changed = null;
      for (const key in at) if ((!isKnown || at[key] > viewer.tick) && (body === hero || !NEWS_OWN.has(key))) (changed ??= {})[key] = sends[key];
      if (!isKnown) news.bodies.push([id, changed ?? {}, body.kind]);
      else if (changed) news.bodies.push([id, changed]);
    }
    for (const id of viewer.known) if (!near.has(id)) news.gone.push(id);
    for (const mark of world.marks) {
      const place = newsPlaceOf(mark);
      if (this.markedAt.get(mark) > viewer.tick && place && newsIsNear(hero, place, NEWS.extra)) news.marks.push(newsPack(mark));
    }
    const notes = newsPack(newsNotes(hero)), noted = JSON.stringify(notes);
    if (viewer.texts.notes !== noted) news.notes = notes;
    viewer.texts.notes = noted;
    for (const key of NEWS_WORLD) {
      const sent = newsPack(world[key]), text = JSON.stringify(sent);
      if (viewer.texts[key] === text) continue;
      viewer.texts[key] = text;
      news.world[key] = sent;
    }
    Object.assign(viewer, { known: near, tick });
    return news;
  }
}

class Mirror {
  constructor() {
    this.world = Object.assign(Object.create(Valley.prototype), { place: PLACE, offers: [], board: [], seen: {}, ally: null, training: false, random: Math.random });
    this.clear();
  }

  clear() {
    this.bodies = new Map();
    Object.assign(this.world, { bodies: [], marks: [], later: [], time: 0, jolt: 0, gust: null });
    Object.assign(this, { now: 0, plays: 0, late: [], clock: { before: 0, to: 0 }, heard: 0, heardAt: 0, isReady: false });
  }

  take({ isWhole, me, time, heard, heardAt, world, bodies, gone, marks, notes }) {
    if (isWhole) this.clear();
    const { world: mine } = this;
    this.clock = { before: this.isReady ? this.clock.to : time, to: time };
    for (const [id, , kind] of bodies) if (kind && !this.bodies.has(id)) this.bodies.set(id, { ...newsDefaultOf(kind), dials: {}, timers: {}, id, kind, isNew: true });
    for (const [id, changed] of bodies) this.change(this.bodies.get(id), changed);
    for (const [key, value] of Object.entries(world)) mine[key] = newsUnpack(value, this.bodies);
    for (const id of gone) {
      const body = this.bodies.get(id);
      if (body) body.gone = true;
      this.bodies.delete(id);
    }
    for (const mark of marks) this.mark(newsPick(mark, () => true, ([key, value]) => [key, newsUnpack(value, this.bodies)]));
    mine.bodies = [...this.bodies.values()];
    mine.hero = this.bodies.get(me) ?? mine.hero;
    if (notes && mine.hero) Object.assign(skillNote(mine.hero), newsUnpack(notes, this.bodies));
    this.late.push(this.now - time);
    if (this.late.length > NEWS.window) this.late.shift();
    if (!this.isReady) this.plays = time;
    Object.assign(this, { me, heard, heardAt, isReady: Boolean(mine.hero) });
    this.glide(0);
  }

  change(body, changed) {
    if (!body) return;
    for (const [key, value] of Object.entries(changed)) {
      if (NEWS_GLIDES.includes(key) && !body.isNew) continue;
      const read = newsUnpack(value, this.bodies);
      body[key] = read === NEWS_MISSING || read === null ? undefined : read;
    }
    if (body.power) body.bend = body.power.bend;
    const { before, to } = this.clock, place = { x: body.x, y: body.y, z: body.z }, was = body.to ?? place;
    if (body.isNew) Object.assign(body, { to: place, track: [{ at: to, ...place }] });
    else if (NEWS_GLIDES.some((key) => key in changed)) {
      body.to = { ...was, ...newsPick(changed, ([key]) => NEWS_GLIDES.includes(key), (one) => one) };
      if (Math.hypot(body.to.x - was.x, body.to.y - was.y) > NEWS.jump) body.track = [];
      else if (body.track.at(-1).at < before) body.track.push({ at: before, ...was });
      body.track.push({ at: to, ...body.to });
      if (body.track.length > NEWS.points) body.track.splice(0, body.track.length - NEWS.points);
    }
    delete body.isNew;
  }

  mark(mark) {
    if (Object.values(mark).includes(NEWS_MISSING)) return;
    this.world.marks.push({ ...mark, born: Math.min(mark.born, this.world.time) });
    if (mark.tone === "shock") this.world.jolt = Math.max(this.world.jolt, 5);
  }

  // Shows others a moment late, by as much as this line's news is uneven, so they don't stop and jump.
  behind() {
    const late = [...this.late].sort((a, b) => a - b), most = late[Math.floor(late.length * 0.95)] ?? 0;
    return Math.min(most, (late[0] ?? 0) + NEWS.most) + 1 / NEWS.each + NEWS.spare;
  }

  glide(passed) {
    this.now += passed;
    const { world } = this, aim = this.now - this.behind() - this.plays - passed;
    this.plays = Math.abs(aim) > 0.6 ? this.plays + passed + aim : this.plays + passed * (1 + clamp(aim * 3, -0.15, 0.15));
    this.plays = Math.min(this.plays, this.clock.to);
    world.jolt *= Math.exp(-9 * passed);
    world.time = Math.max(world.time, this.plays);
    for (const body of this.bodies.values()) {
      const { track } = body;
      while (track.length > 1 && track[1].at <= this.plays) track.shift();
      const [from, to] = track, share = to ? clamp((this.plays - from.at) / (to.at - from.at || 1), 0, 1) : 0;
      for (const key of NEWS_GLIDES) body[key] = to ? from[key] + (to[key] - from[key]) * share : from[key];
    }
    world.marks = world.marks.filter((mark) => world.time - mark.born < mark.life);
  }
}

const GUESS = { eases: 12, snaps: 160, longest: 90, step: 1 / 60, near: 220 };
const GUESS_OWN = ["vx", "vy", "facing", "ready"];
const guessNothing = () => {};
const GUESS_CALM = { hit: guessNothing, start: guessNothing };

// Runs your own hero ahead of the server, through the real rules, on throwaway copies.
class Foresight {
  constructor(mirror) { Object.assign(this, { mirror, turn: 0, clock: 0, sentAt: new Map(), past: [], truth: null, own: null, world: null, slip: { x: 0, y: 0, z: 0 }, acts: [] }); }

  before() { if (this.truth) Object.assign(this.truth.hero, this.truth.fields); }

  after() {
    const { hero } = this.mirror.world, was = this.own;
    if (!hero?.to || !hero.power) return this.stop();
    this.truth = { hero, fields: Object.fromEntries(GUESS_OWN.map((key) => [key, hero[key]])) };
    try { this.replay(hero); } catch { return this.stop(); }
    if (!was) return;
    for (const key of NEWS_GLIDES) this.slip[key] += was[key] - this.own[key];
    if (Math.hypot(this.slip.x, this.slip.y) > GUESS.snaps) this.slip = { x: 0, y: 0, z: 0 };
  }

  stop() { Object.assign(this, { truth: null, own: null, world: null, slip: { x: 0, y: 0, z: 0 } }); }

  replay(hero) {
    const { heard, heardAt, clock: { to: now } } = this.mirror;
    const from = (this.sentAt.get(heard) ?? this.clock) + Math.max(0, now - heardAt);
    let hit = false, dash = false;
    this.past = this.past.filter((one) => {
      if (one.clock > from) return true;
      if (one.turn > heard) {
        hit ||= one.input.hit;
        dash ||= one.input.dash;
      }
      return false;
    });
    const [first] = this.past;
    if (first) Object.assign(first, { turn: Math.max(first.turn, heard + 1), input: { ...first.input, hit: first.input.hit || hit, dash: first.input.dash || dash } });
    for (const turn of this.sentAt.keys()) if (turn < heard) this.sentAt.delete(turn);
    this.copy(hero, now);
    for (const { input, passed } of this.past) this.run(passed, input);
    this.world.acts = this.acts;
  }

  copy(hero, time) {
    const { world: seen } = this.mirror, copies = new Map();
    for (const body of seen.bodies) copies.set(body, { ...body, ...body.to, timers: { ...body.timers } });
    const own = copies.get(hero);
    for (const [key, value] of Object.entries(own)) if (copies.has(value)) own[key] = copies.get(value);
    Object.assign(own, { ready: { ...hero.ready }, queued: { ...hero.queued }, leaping: hero.leaping && { ...hero.leaping } });
    own.bend = own.power.bend.apart ? { ...GUESS_CALM, apart: true } : GUESS_CALM;
    own.power = { ...own.power, bend: own.bend };
    this.own = own;
    this.solid = [...copies.values()].filter((body) => body !== own && body.puller !== own.id && body.isFoe && !body.soft && !body.ghost && gap(body, own) < GUESS.near + body.r);
    this.world = Object.assign(Object.create(seen), {
      time, hero: own, bodies: [...copies.values()], marks: [], later: [], seen: {}, acts: [], jolt: 0,
      mark: guessNothing, hurt: guessNothing, push: guessNothing, change: guessNothing, announceEvent: guessNothing, strike: guessNothing, tiedTo: () => [],
      act(body, action, angle, distance) {
        this.acts.push({ action, angle, distance });
        Valley.prototype.act.call(this, body, action, angle, distance);
      },
    });
  }

  run(passed, input) {
    const { world, own } = this;
    for (let left = Math.min(passed, 0.1); left > 1e-6; left -= GUESS.step) {
      const dt = Math.min(left, GUESS.step);
      world.time += dt;
      if (!own.down) world.command(own, input);
      if (own.dashing && world.has(own, "dash")) own.power.movement.step?.(world, own, dt);
      world.walk(own, dt);
      world.rise(own, dt);
      world.travel(own, dt);
      this.bump(own);
      input = { ...input, hit: false, dash: false };
    }
  }

  bump(own) {
    if (own.ghost) return;
    for (const body of this.solid) {
      const overlap = own.r + body.r - gap(own, body);
      if (overlap <= 0 || Math.abs(own.z - body.z) > 40) continue;
      const angle = angleTo(body, own), share = 0.6 * overlap * (body.rooted ? 1 : body.mass / (body.mass + own.mass));
      Object.assign(own, { x: own.x + Math.cos(angle) * share, y: own.y + Math.sin(angle) * share });
    }
  }

  step(passed, input) {
    this.clock += passed;
    const ease = Math.exp(-GUESS.eases * passed);
    for (const key of NEWS_GLIDES) this.slip[key] *= ease;
    this.past.push({ clock: this.clock, turn: this.turn + 1, passed, input });
    if (this.past.length > GUESS.longest) this.past.shift();
    if (!this.own) return;
    try { this.run(passed, input); } catch { this.stop(); }
  }

  sent() {
    this.sentAt.set(++this.turn, this.clock);
    return this.turn;
  }

  show() {
    const { own, slip, truth } = this;
    if (!own || own.down) return;
    for (const key of NEWS_GLIDES) truth.hero[key] = own[key] + slip[key];
    for (const key of GUESS_OWN) truth.hero[key] = own[key];
    this.ride(truth.hero);
    this.pull(truth.hero);
  }

  // What I pull is drawn from where I'm drawn, or it would trail my own guess.
  pull(hero) {
    const { to } = hero;
    if (!to) return;
    for (const cart of this.mirror.world.bodies) if (cart.puller === hero.id && cart.to) for (const key of NEWS_GLIDES) cart[key] = hero[key] + cart.to[key] - to[key];
  }

  // A seat moves in ways the guess can't walk, so it is drawn with the vehicle.
  ride(hero) {
    const { seat, to } = hero;
    if (seat?.to && to) for (const key of NEWS_GLIDES) hero[key] = seat[key] + to[key] - seat.to[key];
  }

  takeActs() { return this.acts.splice(0); }
}
