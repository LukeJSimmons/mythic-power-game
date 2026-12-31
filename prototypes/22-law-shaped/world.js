const SWELL_REACH = 25;
const POSTS = [330, 1070].flatMap((x) => [0, 1, 2, 3, 4].map((i) => ({ x, y: 420 + i * 50, r: 12 })));
const ARENA = {
  width: 1400, height: 1000,
  posts: POSTS,
  pit: { x: 700, y: 330, r: 85 },
  get drops() { return [this.pit]; },
  start: { x: 700, y: 560 },
  rocks: [[520, 640], [880, 640], [480, 230], [930, 220], [700, 820]],
};
const PRACTICE = [
  ["hound", 850, 530], ["hound", 890, 575], ["hound", 850, 615], ["archer", 940, 530], ["brute", 960, 615],
  ["hound", 540, 520], ["archer", 520, 560],
];
const KINDS = {
  hero: { r: 16, hp: 100, mass: 1, walkSpeed: 225, grip: 1500 },
  rock: { r: 21, hp: Infinity, mass: 1.8, walkSpeed: 0, grip: 110 },
  shot: { r: 6, hp: Infinity, mass: 0.2, walkSpeed: 0, grip: 0 },
  stone: { r: 14, hp: Infinity, mass: 1.5, walkSpeed: 0, grip: 0 },
};
const ACTIONS = { hit: 0.6, dash: 1 };
const HIT = { damage: 3, shove: 170, height: 115, ghostly: 0.75, braced: 2.2, blunt: 0.6, stuck: 0.35, flat: 0.4 };
const LAW_HARM = 1.6, AGAIN = 0.35, ECHO = 0.3;
const REACTION = { wait: 1, delay: 0.12 };
const FIELD = { reach: 260, strength: 700, most: 1500, repels: 0.65 };
const FALL = { from: 210, harm: 0.15 };
const BURST = { reach: 95, damage: 11 };
const CHANGED = 0.4;
const TEAR = { speed: 150, harm: 5, wait: 0.5 };
const TOPPLE = { shove: 60, falls: 0.3, lies: 1.3, harm: 9 };
const TREAD = { harm: 6, wait: 0.4 };
const EDGE = { cut: 5, wait: 0.45, bruise: 0.4, from: 25, most: 24 };
const CRUSH = { ratio: 1.85, grown: 1.05, closing: 40, wait: 0.4 };
const NOISE = { reach: 80, harm: 5, itself: 0.35, sneak: 3.2, wait: 0.45, heard: 420, bumped: 80 };
const NOTICE = { still: 0.6, walked: 0.3, crowd: 3, near: 130, strike: 190, later: 0.55 };
const TOP_SPEED = 1100;
const HERO_LIFT = 34;
const GRAVITY = 900;
const CRASH = 300;
const DASH = 560;
const BUFFER = 0.25;
const STILL = { x: 0, y: 0, aim: 0, distance: 200 };
const HELP = { reach: 75, seconds: 2.5, health: 0.4 };

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleTo = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
const nearestTo = (origin, bodies) =>
  bodies.reduce((best, body) => (!best || gap(origin, body) < gap(origin, best) ? body : best), null);

class World {
  constructor(power, { random = Math.random, waves = true, unbeatable = false, practice = false, training = false, ally = null, grown = 1, place = ARENA } = {}) {
    this.setPlace(place);
    Object.assign(this, { random, grown, waves: waves && !practice && !training, practice: practice ? [] : null, spots: PRACTICE, training, actedAt: 0, lesson: null, lessonDone: false, unbeatable, time: 0, wave: 0, felled: 0, nextWaveAt: 0.8, over: false, jolt: 0, reactions: 0, reacting: false, later: [], misses: [], threats: new Map(), falling: [], bonds: new Map(), bodies: [], marks: [] });
    this.seen = { moved: 0, hits: 0, most: 0, dashes: 0, fork: false };
    this.stats = { fall: 0, crash: 0, crush: 0, swell: 0, merge: 0, shock: 0, hit: 0, react: 0, tie: 0, pit: 0, shot: 0, tear: 0, topple: 0, tread: 0, cut: 0, bruise: 0, boom: 0, sneak: 0, taken: 0 };
    this.hero = this.addHero(power, place.start.x, place.start.y);
    this.setAlly(ally);
    if (!training) for (const [x, y] of place.rocks) this.add("rock", x, y, { home: { x, y } });
  }

  get heroes() { return this.bodies.filter(({ kind }) => kind === "hero"); }
  get players() { return this.heroes.filter((hero) => hero !== this.ally); }
  get foes() { return this.bodies.filter(({ isFoe }) => isFoe); }

  add(kind, x, y, extra = {}) {
    const body = {
      id: (this.ids = (this.ids ?? 0) + 1), ...KINDS[kind], kind, x, y, z: 0, vx: 0, vy: 0, vz: 0, facing: 0, dials: {}, timers: {}, maxHp: KINDS[kind].hp,
      baseR: KINDS[kind].r, baseMass: KINDS[kind].mass, isFoe: Boolean(KINDS[kind].hit || KINDS[kind].loose), isHostile: Boolean(KINDS[kind].hit), windupLeft: 0, ...extra,
    };
    this.bodies.push(body);
    this.shape(body);
    return body;
  }

  addHero(power, x, y) {
    const hero = this.add("hero", x, y, { ready: {}, queued: {} });
    this.setPower(hero, power);
    return hero;
  }

  addPlayer(power, extra = {}) {
    const beside = this.players.find(({ down }) => !down) ?? this.hero;
    const hero = this.add("hero", beside.x - 30 * this.players.length, beside.y + 40, { ready: {}, queued: {}, ...extra });
    this.climbOut(hero);
    this.setPower(hero, power);
    return hero;
  }

  dropPlayer(hero) {
    const others = this.players.filter((other) => other !== hero);
    if (!others.length) return;
    hero.gone = true;
    this.bodies = this.bodies.filter((body) => body !== hero && body.keeper !== hero);
    this.later = this.later.filter((due) => due.hero !== hero);
    for (const body of this.bodies) if (body.by === hero) body.by = null;
    if (this.hero === hero) this.hero = others[0];
    if (others.every(({ down }) => down)) this.over = true;
  }

  as(hero, act) {
    const before = this.acting;
    this.acting = hero;
    try { act(); } finally { this.acting = before; }
  }

  touch(body) { if (this.acting && body.isFoe) body.by = this.acting; }

  setAlly(power) {
    if (!power) {
      if (this.ally) this.ally.gone = true;
      this.bodies = this.bodies.filter((body) => !body.gone);
      this.ally = null;
    } else if (this.ally) this.setPower(this.ally, power);
    else {
      const { x, y } = this.lesson?.ally ?? { x: this.hero.x + 60, y: this.hero.y + 30 };
      this.ally = this.addHero(power, x, y);
    }
  }

  grow(grown) {
    this.grown = grown;
    for (const hero of this.heroes) hero.limit = this.limitOf(hero);
  }

  limitOf() { return NEW_LIMIT + (LIMIT - NEW_LIMIT) * this.grown; }

  setPower(hero, power) {
    const isShared = this.players.length > 1;
    for (const body of this.bodies) if (!isShared || body === hero || body.by === hero) for (const law of Object.keys(body.dials)) this.restore(body, law);
    this.bodies = this.bodies.filter((body) => body.keeper !== hero);
    Object.assign(hero, { buried: false, ghost: hero.ghost && !hero.buried, power, limit: this.limitOf(hero), law: power.lawId, bend: power.bend, dashing: false, reeled: null, leaping: null, stolen: [], ties: [], marked: new Map(), landing: [], circles: [], carriers: new Map() });
    this.later = this.later.filter((due) => due.hero !== hero);
    hero.bend.start(hero);
  }

  setLesson(lesson, allyPower) {
    const { hero } = this;
    Object.assign(this, { lesson, lessonDone: false, spots: lesson.spots, practice: [], bodies: [hero], ally: null, marks: [], later: [], misses: [], falling: [], bonds: new Map(), reactions: 0, seen: { moved: 0, hits: 0, most: 0, dashes: 0, fork: false } });
    for (const cause of Object.keys(this.stats)) this.stats[cause] = 0;
    Object.assign(hero, { ...lesson.start, z: 0, vx: 0, vy: 0, vz: 0, facing: 0, dashing: false, dials: {}, timers: {}, ready: {}, queued: {}, hp: hero.maxHp });
    this.actedAt = 0;
    this.setPower(hero, hero.power);
    if (lesson.ally && allyPower) this.setAlly(allyPower);
    this.stepPractice();
  }

  has(body, timer) { return (body.timers[timer] ?? -1) > this.time; }
  set(body, timer, seconds) { body.timers[timer] = this.time + seconds; }
  mark(mark) { this.marks.push({ life: 0.4, ...mark, born: this.time }); }

  level(body, law) { return body.dials[law]?.target ?? 0; }

  change(body, law, target, seconds, passed = false) {
    this.touch(body);
    const dial = (body.dials[law] ??= { level: 0, target: 0, until: 0 });
    const isHeld = LAWS[law].mustReturn && body.isFoe && body.ghost && target < 0 && dial.level < 0;
    if (isHeld && dial.until <= this.time) return;
    Object.assign(dial, { target, until: isHeld ? dial.until : this.time + seconds });
    if (body.kind === "shot") body.bent = true;
    this.announce(body, law, target);
    if (!passed) for (const other of this.tiedTo(body)) this.change(other, law, target, seconds, true);
  }

  announce(body, law, target) {
    const { low, high } = LAWS[law];
    const word = target < -0.6 ? low : target > 0.6 ? high : null;
    const dial = body.dials[law];
    if (word && word !== dial.word && !this.training) this.mark({ type: "word", body, text: word, high: word === high, life: 1 });
    dial.word = word;
  }

  flow(from, to, tone) { this.mark({ type: "flow", from, to, tone, life: 0.45 }); }

  restore(body, law) { if (body.dials[law]) body.dials[law].until = 0; }

  tiedTo(body) {
    const tied = new Set();
    for (const hero of this.heroes) {
      const group = [...(hero.bend.apart ? [] : [hero]), ...hero.ties.map((tie) => tie.body)];
      if (group.includes(body)) for (const other of group) if (other !== body) tied.add(other);
    }
    return tied;
  }

  shape(body) {
    const wasGhost = body.ghost && !body.buried;
    Object.assign(body, { mass: body.baseMass, scale: 1, pace: 1, walk: 1, gravity: 1, lift: 0, pull: 0, bounce: 0.4, impact: 1, flung: 1, hold: 1, spring: 1, ghost: false, toughness: 1, slick: 0, sticky: 0, tall: 0, edge: 0, bite: 1, noise: 0 });
    for (const [law, dial] of Object.entries(body.dials)) LAWS[law].shape(body, dial.level);
    if (wasGhost && !body.ghost) body.turnedSolid = true;
    if (body.buried) body.ghost = true;
    body.pace = Math.max(body.kind === "hero" ? 0.7 : 0.08, body.pace);
    body.walk = Math.max(0.5, body.walk);
    if (body.kind === "hero") body.lift = Math.min(HERO_LIFT, body.lift);
    body.swelling = body.baseR * body.scale - body.r;
    body.r = body.baseR * body.scale;
  }

  turnDials(body, dt) {
    for (const dial of Object.values(body.dials)) {
      if (dial.until <= this.time) {
        if (dial.target) this.fades(body, dial);
        Object.assign(dial, { target: 0, word: null });
      }
      dial.level += clamp(dial.target - dial.level, -9 * dt, 9 * dt);
    }
    this.shape(body);
  }

  hurt(body, amount, cause, passed = false) {
    if (body.gone || body.down || !Number.isFinite(body.hp) || !(amount >= 0.5)) return;
    this.touch(body);
    if (cause === "shot" && this.striker) amount *= this.striker.bite;
    const by = body.by ?? this.hero;
    if (!passed) for (const other of this.tiedTo(body)) {
      if (cause === "pit" && other.kind === "hero") continue;
      const share = other.kind === "hero" ? 0.05 : body.kind === "hero" ? 1.5 : this.mastered("bend", by) ? 1 : 0.35;
      this.hurt(other, amount * share, "tie", true);
    }
    const isMyLaw = body.isFoe && this.mastered("law", by) && by.power.law.causes.includes(cause);
    const guard = Math.max(body.kind === "hero" ? 0.85 : 0, Math.sqrt(body.scale) * body.toughness);
    const harm = (amount * (isMyLaw ? LAW_HARM : 1) * (body.isFoe ? this.strengthOf(cause, by) : 1)) / (body.isFoe && this.mastered("law", by) ? Math.min(1, guard) : guard);
    if (body.isFoe) this.stats[cause] += Math.min(harm, body.hp);
    if (body === this.hero) this.stats.taken += harm;
    if (!(this.unbeatable && body.kind === "hero")) body.hp -= harm;
    this.set(body, "hurt", 0.13);
    if (harm >= 2) this.mark({ type: "number", x: body.x, y: body.y, z: body.z + body.r * 2, text: Math.round(harm), cause, foe: body.isFoe, life: this.training ? 1.4 : 0.7 });
    if (this.training && body.isFoe && !body.weak) body.hp = Math.max(1, body.hp);
    if (harm >= 1 && cause !== "boom") this.ring(body);
    if (body.kind === "hero") {
      body.hurtAt = this.time;
      if (harm >= 2) this.as(body, () => body.bend.hurt?.(this, body));
      this.announceEvent("hurt", body);
    }
    if (body.hp > 0) return;
    if (body.kind === "hero") {
      Object.assign(body, { down: true, hp: 0, upAt: this.time + 5, helped: 0 });
      if (this.players.every(({ down }) => down)) this.over = true;
    }
    else {
      body.gone = true;
      this.felled++;
      this.earn(body, cause);
      this.announceEvent("fell", body);
      this.mark({ type: "pulse", x: body.x, y: body.y, r: body.r * 2, tone: "foe" });
    }
  }

  earn() {}

  fades() {}

  isResting() { return false; }

  mastered() { return false; }

  steady() { return false; }

  bars() { return false; }

  holdsFast() { return false; }

  mightOf() { return 1; }

  strengthOf(cause, hero) { return this.mightOf(hero); }

  push(body, angle, impulse, passed = false) {
    this.touch(body);
    if (!passed) for (const other of this.tiedTo(body)) if (other.kind !== "hero") this.push(other, angle, impulse * 0.7, true);
    const speed = (impulse * body.flung) / body.mass;
    const top = body.top && Math.max(body.top, Math.hypot(body.vx, body.vy));
    body.vx += Math.cos(angle) * speed;
    body.vy += Math.sin(angle) * speed;
    const over = top ? Math.hypot(body.vx, body.vy) / top : 0;
    if (over > 1) {
      body.vx /= over;
      body.vy /= over;
    }
    if (speed > TOPPLE.shove) this.topple(body, angle);
    if (speed > EDGE.from && body.edge < -CHANGED && !this.has(body, "bruised")) {
      this.set(body, "bruised", 0.2);
      this.hurt(body, Math.min(EDGE.most, Math.sqrt(speed) * EDGE.bruise * -body.edge) * (body.kind === "hero" ? 0.3 : 1), "bruise");
    }
    if (body.isFoe && !this.steady(body, impulse)) body.windupLeft = 0;
    this.set(body, "lunging", 0);
    this.set(body, "pushed", 0.25);
  }

  areaOf(hero, angle, distance) {
    return hero.power.shape.area({ x: hero.x, y: hero.y }, angle, distance, Math.max(1, hero.scale), this.mastered("shape", hero));
  }

  waitFor(hero, action) {
    const { reaction, movement } = hero.power;
    const hitWait = this.mastered("reaction", hero) ? reaction.masteredWait ?? reaction.hitWait : reaction.hitWait;
    return ACTIONS[action] * ((action === "hit" ? hitWait : movement.wait) ?? 1);
  }

  act(hero, action, angle, distance = 200) {
    this.actedAt = this.time;
    hero.ready[action] = this.time + this.waitFor(hero, action);
    if (action !== "dash") hero.facing = angle;
    else if (this.mastered("movement", hero) && this.time >= (hero.spareAt ?? 0)) Object.assign(hero, { spareAt: hero.ready.dash + ACTIONS.dash, ready: { ...hero.ready, dash: this.time + AGAIN } });
    this[action](hero, angle, distance);
  }

  hit(hero, angle, distance) {
    const area = this.areaOf(hero, angle, distance);
    const { delay } = hero.power.shape;
    if (!delay && !area.steps) return this.strike({ hero, area, angle });
    if (delay) this.mark({ type: "lob", from: { x: hero.x, y: hero.y, z: hero.z }, to: area.center, life: delay });
    this.launch({ hero, area, angle }, delay);
  }

  launch(blow, wait = 0) {
    const struck = new Set();
    for (const { after = 0, again = false, ...part } of blow.area.steps ?? [{}])
      this.later.push({ ...blow, at: this.time + wait + after, power: blow.hero.power, area: { ...blow.area, ...part }, struck, again });
  }

  reachesGhost() { return false; }

  strike({ hero, area, angle, z = hero.z, reacting = false, struck = new Set(), again = false }) {
    if (again) struck.clear();
    const { center, origin } = area;
    const bodies = this.bodies.filter((body) => body !== hero && !body.keeper && !body.gone && !struck.has(body) && covers(area, body));
    for (const body of bodies) struck.add(body);
    this.reacting = reacting;
    const foes = [...struck].filter(({ isFoe }) => isFoe).length;
    if (hero === this.hero && !reacting && foes) Object.assign(this.seen, { hits: this.seen.hits + 1, most: Math.max(this.seen.most, foes) });
    this.mark({ type: "area", points: area.points, tone: reacting ? "react" : bodies.length ? "power" : "miss", life: reacting ? 0.4 : 0.25 });
    for (const body of bodies) {
      if (["hero", "shot"].includes(body.kind) || (body.ghost && !this.reachesGhost(body)) || hero.buried || (origin !== center && Math.abs(body.z - z) > HIT.height)) continue;
      const heft = Math.sqrt(hero.mass), gives = (body.flung * Math.sqrt(body.pace)) / (1 + body.sticky * HIT.stuck + Math.max(0, -body.tall) * HIT.flat), braced = 1 + Math.max(0, 1 - gives) * HIT.braced;
      const ghostly = hero.ghost ? HIT.ghostly : 1;
      if (!body.ghost) this.push(body, gap(origin, body) > 1 ? angleTo(origin, body) : angle, HIT.shove * heft * Math.sqrt(this.mightOf(hero)) * Math.max(1, hero.pace) * hero.spring * (1 + Math.max(0, -hero.edge) * HIT.blunt) * ghostly);
      this.hurt(body, HIT.damage * heft * (1 + Math.max(0, hero.edge) * 0.5) * hero.impact * body.impact * braced * Math.sqrt(Math.max(1, hero.pace)) * ghostly, reacting ? "react" : "hit");
      if (body.noise < -CHANGED) this.hurt(body, NOISE.sneak * -body.noise, "sneak");
    }
    if (bodies.length) this.ring(hero);
    hero.bend.hit(this, hero, bodies.filter((body) => !body.gone), center);
    this.reacting = false;
  }

  announceEvent(event, body, { x, y, z = 0 } = body) {
    if (this.reacting || (this.training && body.kind !== "hero" && this.time > this.actedAt + 5)) return;
    for (const hero of this.heroes) {
      const { shape, reaction } = hero.power;
      if (hero.down || this.time < (hero.ready.reaction ?? 0) || !reaction.when?.(hero, event, body)) continue;
      hero.ready.reaction = this.time + REACTION.wait;
      const from = { x, y };
      const foe = nearestTo(from, this.foes.filter((other) => other !== body && !other.gone));
      const angle = foe ? angleTo(from, foe) : hero.facing;
      const area = shape.area(from, angle, foe ? gap(from, foe) : 100, Math.max(1, hero.scale), this.mastered("shape", hero));
      this.reactions++;
      this.mark({ type: "pulse", x, y, r: 45, tone: "react" });
      this.mark({ type: "word", body: { x, y, z, r: 16 }, text: `${reaction.name}!`, tone: "react", life: 0.8 });
      if (shape.delay) this.mark({ type: "lob", from: { x, y, z }, to: area.center, life: REACTION.delay + shape.delay });
      for (const wait of this.mastered("reaction", hero) ? [0, ECHO] : [0]) this.launch({ hero, area, angle, z, reacting: true }, wait + REACTION.delay + (shape.delay ?? 0));
    }
  }

  get isAsleep() { return this.training && (!this.actedAt || this.time > this.actedAt + 5); }

  idles(foe) { return foe.dummy && !(!this.training && this.practice && this.heroes.some(({ power }) => power.reaction.provoked)); }

  dash(hero, angle, distance) {
    Object.assign(hero, { dashing: true, facing: angle });
    const heading = hero.power.movement.go(this, hero, angle, distance);
    this.topple(hero, heading);
    for (const body of this.tiedTo(hero)) this.push(body, heading, DASH * 0.8 * body.mass, true);
    if (hero === this.hero && this.seen.hits) this.seen.dashes++;
    hero.bend.dashed?.(this, hero);
  }

  step(dt, input) {
    if (this.over) return;
    this.time += dt;
    this.jolt *= Math.exp(-9 * dt);
    if (input) this.hero.input = input;
    for (const hero of this.players) if (!hero.down) this.as(hero, () => this.command(hero, hero.input ?? STILL));
    if (this.hero.input?.x || this.hero.input?.y) this.seen.moved += dt;
    if (this.ally && !this.ally.down && !this.training) this.as(this.ally, () => this.command(this.ally, playBot(this, this.ally)));
    this.helpUp(dt);
    if (this.ally?.down && this.time > this.ally.upAt) Object.assign(this.ally, { down: false, hp: 60 });
    for (const hero of this.heroes) {
      this.as(hero, () => {
        hero.bend.step?.(this, hero, dt);
        if (hero.dashing && this.has(hero, "dash")) hero.power.movement.step?.(this, hero, dt);
      });
    }
    for (const due of this.later) if (due.at <= this.time && due.power === due.hero.power) this.as(due.hero, () => this.strike(due));
    this.later = this.later.filter(({ at }) => at > this.time);
    this.notice(dt);
    this.sweep(dt);
    this.stepBonds();
    this.stepFalling();
    for (const body of this.bodies) {
      if (this.isResting(body)) continue;
      this.turnDials(body, dt);
      if (body.rooted) {
        Object.assign(body, { vx: 0, vy: 0, vz: 0, z: 0 });
        continue;
      }
      if (body.isHostile) this.thinkAloud(body, dt);
      if (body.leanAt !== undefined) this.lean(body);
      this.walk(body, dt);
      this.rise(body, dt);
      this.travel(body, dt);
    }
    this.meet();
    for (const shot of this.bodies) if (shot.kind === "shot") this.fly(shot, dt);
    this.bodies = this.bodies.filter((body) => !body.gone);
    this.marks = this.marks.filter((mark) => this.time - mark.born < mark.life);
    if (this.waves) this.stepWaves();
    else if (this.practice) this.stepPractice();
    if (this.lesson?.done(this)) this.lessonDone = true;
  }

  thinkAloud(foe, dt) {
    const { restsUntil } = foe, wasReady = foe.windupLeft > 0;
    this.striker = foe;
    this.think(foe, dt);
    this.striker = null;
    if (foe.windupLeft > 0) {
      const near = this.heroes.filter((hero) => !hero.down && gap(hero, foe) < NOTICE.strike);
      return void this.threats.set(foe, new Set([...(wasReady && this.threats.get(foe)) || [], ...near]));
    }
    const threatened = this.threats.get(foe) ?? [];
    this.threats.delete(foe);
    if (wasReady && foe.restsUntil !== restsUntil) this.misses.push(...[...threatened].map((hero) => ({ hero, since: this.time, at: this.time + NOTICE.later })));
  }

  notice(dt) {
    for (const { hero, since, at } of this.misses) if (at <= this.time && !hero.gone && !((hero.hurtAt ?? -1) >= since) && (hero.steppedAt ?? -9) > since - 0.6) this.announceEvent("missed", hero);
    this.misses = this.misses.filter(({ at }) => at > this.time);
    for (const foe of this.threats.keys()) if (foe.gone) this.threats.delete(foe);
    for (const hero of this.heroes) {
      if (hero.down) continue;
      if (hero.wish?.x || hero.wish?.y || hero.dashing) Object.assign(hero, { steppedAt: this.time, walked: (hero.walked ?? 0) + dt, stoodFor: 0 });
      else if (hero.walked > NOTICE.walked && (hero.stoodFor += dt) > NOTICE.still) {
        hero.walked = 0;
        this.announceEvent("stood", hero);
      }
      if (hero.power.reaction.when && this.isCrowded(hero)) this.announceEvent("crowded", hero);
    }
  }

  isCrowded(hero) {
    let near = 0;
    for (const body of this.bodies) if (body.isFoe && !body.gone && Math.abs(body.x - hero.x) < NOTICE.near + body.r && gap(body, hero) < NOTICE.near + body.r && ++near >= NOTICE.crowd) return true;
    return false;
  }

  targetOf(foe) {
    const awake = this.heroes.filter(({ down }) => !down);
    if (!awake.length) return this.hero;
    if (foe.noise < -CHANGED) return null;
    const loud = [...awake, ...this.foes].filter((body) => body !== foe && !body.gone && body.noise > CHANGED && gap(body, foe) < NOISE.heard);
    return nearestTo(foe, loud) ?? nearestTo(foe, awake.filter((hero) => hero.noise > -CHANGED || gap(hero, foe) < NOISE.bumped));
  }

  ring(body) {
    if (body.noise <= CHANGED || this.has(body, "rang")) return;
    this.set(body, "rang", NOISE.wait);
    const r = NOISE.reach + body.noise * 30;
    this.mark({ type: "pulse", x: body.x, y: body.y, r, tone: "high", life: 0.35 });
    if (body.isFoe) this.hurt(body, NOISE.harm * body.noise * NOISE.itself, "boom");
    for (const foe of this.foes) {
      if (foe === body || foe.gone || foe.ghost || this.has(foe, "boomed") || gap(foe, body) > r + foe.r) continue;
      this.set(foe, "boomed", NOISE.wait);
      this.push(foe, angleTo(body, foe), 110);
      this.hurt(foe, NOISE.harm * body.noise, "boom");
    }
  }

  topple(body, angle) {
    if (body.tall <= CHANGED || body.ghost || this.has(body, "toppled")) return;
    this.set(body, "toppled", TOPPLE.lies);
    Object.assign(body, { leanAngle: angle, leanAt: this.time });
    this.falling.push({ body, angle, tall: body.tall, at: this.time + TOPPLE.falls });
  }

  stepFalling() {
    const due = this.falling.filter(({ at }) => at <= this.time);
    this.falling = this.falling.filter(({ at }) => at > this.time);
    for (const { body, angle, tall } of due) {
      if (body.gone || body.down) continue;
      const long = (60 + 55 * tall) * body.scale, half = body.r + 8;
      const area = { points: [ahead(body, angle, 0, -half), ahead(body, angle, long, -half), ahead(body, angle, long, half), ahead(body, angle, 0, half)] };
      this.mark({ type: "area", points: area.points, tone: "shock", life: 0.35 });
      this.jolt = Math.max(this.jolt, 5);
      for (const foe of this.foes) {
        if (foe === body || foe.gone || foe.ghost || foe.z > 60 || !covers(area, foe)) continue;
        this.push(foe, angle, 200);
        this.hurt(foe, TOPPLE.harm * tall * Math.sqrt(Math.min(2, body.mass)), "topple");
      }
      if (!body.isFoe) continue;
      this.set(body, "pushed", 0.6);
      this.hurt(body, TOPPLE.harm * tall * 0.7, "topple");
    }
  }

  lean(body) {
    if (!this.has(body, "toppled")) return void Object.assign(body, { lean: 0, leanAt: undefined });
    const age = this.time - body.leanAt;
    body.lean = Math.min(clamp(age / TOPPLE.falls, 0, 1) ** 2, clamp((TOPPLE.lies - age) / 0.3, 0, 1));
  }

  tread(flat, other) {
    if (flat.tall >= -CHANGED || this.has(flat, "trodden") || (flat.kind === "hero" && other.kind === "hero") || (other.tall < -CHANGED && other.kind !== "hero")) return;
    if (flat.kind === "hero" && !other.isHostile) return;
    this.set(flat, "trodden", TREAD.wait);
    this.hurt(flat, (flat.kind === "hero" ? 1.5 : TREAD.harm) * -flat.tall * Math.sqrt(Math.min(3, other.mass)), "tread");
  }

  cut(sharp, other) {
    if (sharp.edge <= CHANGED || this.has(other, "cut") || other.kind === "hero") return;
    this.set(other, "cut", EDGE.wait);
    const passing = Math.hypot(sharp.vx * sharp.pace - other.vx * other.pace, sharp.vy * sharp.pace - other.vy * other.pace);
    this.hurt(other, EDGE.cut + 4 * sharp.edge + Math.min(10, passing * 0.015), "cut");
  }

  stick(a, b) {
    if (Math.max(a.sticky, b.sticky) <= CHANGED || (a.kind === "hero" && b.kind === "hero") || this.has(a, "torn") || this.has(b, "torn")) return;
    if ((a.rooted && b.kind === "hero") || (b.rooted && a.kind === "hero")) return;
    this.bonds.set(`${a.id}:${b.id}`, [a, b]);
  }

  stepBonds() {
    for (const [key, [a, b]] of this.bonds) {
      const sticky = Math.max(a.sticky, b.sticky), apart = gap(a, b) - a.r - b.r;
      if (a.gone || b.gone || a.ghost || b.ghost || sticky <= CHANGED || Math.abs(a.z - b.z) > 60) {
        this.bonds.delete(key);
        continue;
      }
      const speed = Math.hypot(a.vx * a.pace - b.vx * b.pace, a.vy * a.pace - b.vy * b.pace);
      if (speed > TEAR.speed || apart > 45) {
        this.bonds.delete(key);
        for (const body of [a, b]) this.set(body, "torn", TEAR.wait);
        this.mark({ type: "pulse", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: 32, tone: "crash", life: 0.25 });
        for (const body of [a, b]) if (body.kind !== "hero") this.hurt(body, (TEAR.harm + Math.min(400, speed) * 0.025) * sticky, "tear");
        continue;
      }
      const vx = (a.vx * a.mass + b.vx * b.mass) / (a.mass + b.mass), vy = (a.vy * a.mass + b.vy * b.mass) / (a.mass + b.mass);
      const close = clamp(apart, 0, 30) * 6, angle = angleTo(a, b);
      Object.assign(a, { vx: vx + Math.cos(angle) * close, vy: vy + Math.sin(angle) * close });
      Object.assign(b, { vx: vx - Math.cos(angle) * close, vy: vy - Math.sin(angle) * close });
      for (const body of [a, b]) if (body.isFoe && !KINDS[body.kind].isBoss) body.windupLeft = 0;
    }
  }

  helpUp(dt) {
    for (const hero of this.players) {
      if (!hero.down) continue;
      hero.wish = { x: 0, y: 0 };
      const friend = this.heroes.find((other) => other !== hero && !other.down && gap(other, hero) < HELP.reach);
      hero.helped = clamp((hero.helped ?? 0) + (friend ? dt : -dt), 0, HELP.seconds);
      if (hero.helped >= HELP.seconds) Object.assign(hero, { down: false, helped: 0, hp: hero.maxHp * HELP.health });
    }
  }

  stepPractice() {
    for (const [i, spot] of this.spots.entries()) {
      const slot = (this.practice[i] ??= { foe: null, at: 0 });
      if (slot.foe && !slot.foe.gone) continue;
      if (slot.foe) Object.assign(slot, { foe: null, at: this.time + 2 });
      if (this.time < slot.at) continue;
      const [kind, x, y, extra] = spot;
      const health = this.training ? { hp: extra?.weak ? 1 : 100, maxHp: extra?.weak ? 1 : 100 } : {};
      slot.foe = this.add(kind, x, y, { dummy: true, home: { x, y }, facing: Math.PI, ...health, ...extra });
    }
  }

  sweep(dt) {
    const sources = this.bodies.filter(({ pull, gone }) => Math.abs(pull) > 0.3 && !gone);
    if (!sources.length) return;
    for (const body of this.bodies) {
      let x = 0, y = 0;
      for (const source of sources) {
        const away = gap(source, body), reach = FIELD.reach * Math.sqrt(source.scale);
        if (source === body || source.keeper === body || away > reach || away < 2) continue;
        const force = FIELD.strength * source.pull * (source.pull < 0 ? FIELD.repels : 1) * (1 - away / reach) ** 0.5;
        x += ((source.x - body.x) / away) * force;
        y += ((source.y - body.y) / away) * force;
      }
      const size = Math.hypot(x, y);
      if (size < 1 || body.ghost || this.holdsFast(body)) continue;
      const share = (Math.min(1, FIELD.most / size) * (body.kind === "hero" ? 0.4 : 1) * body.flung * dt) / Math.sqrt(body.mass);
      body.vx += x * share;
      body.vy += y * share;
      this.set(body, "swept", 0.1);
    }
  }

  command(hero, input) {
    hero.wish = { x: input.x, y: input.y };
    if ((input.x || input.y) && this.time > (hero.ready.hit ?? 0) - 0.15) hero.facing = Math.atan2(input.y, input.x);
    for (const action of Object.keys(ACTIONS)) {
      if (input[action]) hero.queued[action] = this.time + BUFFER;
      if (hero.queued[action] === undefined || this.time < (hero.ready[action] ?? 0) || (action === "dash" && hero.dashing && this.mastered("movement", hero))) continue;
      const wanted = hero.queued[action] >= this.time;
      delete hero.queued[action];
      if (wanted) this.act(hero, action, action === "dash" && !hero.power.movement.aims && (input.x || input.y) ? Math.atan2(input.y, input.x) : input.aim, input.distance);
    }
  }

  walk(body, dt) {
    if (this.has(body, "dash")) return;
    const aloft = body.z > 6;
    const floats = aloft && body.kind === "hero" && (body.lift > 0 || body.onTop || body.gliding);
    const speed = body.down ? 0 : body.walkSpeed * body.walk * (aloft && !floats ? 0.5 : 1);
    const wish = body.wish ?? { x: 0, y: 0 };
    const x = wish.x * speed - body.vx, y = wish.y * speed - body.vy;
    const grip = body.grip * dt * (floats ? 0.6 : aloft ? 0.25 : 1) * (body.kind === "hero" ? Math.max(body.slick > CHANGED ? 0.25 : 0.75, body.hold) : body.hold) * (this.has(body, "swept") && body.kind !== "hero" ? 0.35 : 1);
    const share = Math.min(1, grip / (Math.hypot(x, y) || 1));
    body.vx += x * share;
    body.vy += y * share;
  }

  rise(body, dt) {
    if (body.kind === "shot" && !body.lift) {
      body.z += (20 - body.z) * Math.min(1, dt * 6);
      return;
    }
    if (body.lift > 0 && !this.isRunning(body)) {
      const target = body.lift + Math.sin(this.time * 2 + body.x) * 5;
      body.z += (target - body.z) * Math.min(1, dt * 5);
      body.vz = 0;
      return;
    }
    if (body.z <= 0 && body.vz <= 0) return;
    body.vz -= GRAVITY * body.gravity * dt;
    body.z += body.vz * dt;
    if (body.z > 0) return;
    const fallSpeed = -body.vz;
    this.land(body, fallSpeed);
    body.z = 0;
    body.vz = body.bounce > 0.8 && fallSpeed > 180 ? fallSpeed * 0.7 : 0;
  }

  land(body, fallSpeed) {
    if (this.overPit(body) && !body.ghost) {
      this.dropIn(body);
      return;
    }
    if (body.kind !== "hero") this.hurt(body, (fallSpeed - FALL.from) * FALL.harm * body.impact, "fall");
    const force = fallSpeed * body.mass;
    if (force > 380) {
      this.jolt = Math.max(this.jolt, Math.min(16, force / 90));
      const r = this.shockReach(force);
      this.mark({ type: "pulse", x: body.x, y: body.y, r, tone: "shock" });
      for (const foe of this.foes) if (foe !== body && !foe.ghost && foe.z < (body.leaping ? 130 : 30) && gap(foe, body) < r + foe.r) {
        this.push(foe, angleTo(body, foe), 220);
        this.hurt(foe, Math.min(45, (force - 250) * 0.055) * (foe.z < 30 ? 1 : 0.6), "shock");
      }
      if (body.dashing) this.announceEvent("crashed", body);
    }
    if (body.dashing && !this.isRunning(body)) this.endDash(body);
  }

  isRunning(body) { return Boolean(body.dashing && body.power.movement.grounded && this.has(body, "dash")); }

  shockReach(force) { return clamp(45 + force * 0.09, 60, 190); }

  endDash(hero) {
    Object.assign(hero, { dashing: false, leaping: null });
    this.as(hero, () => {
      hero.power.movement.ends?.(this, hero);
      hero.bend.landed?.(this, hero);
    });
    this.announceEvent("dashed", hero);
  }

  speedOf(body) { return Math.hypot(body.vx, body.vy) * body.pace; }

  setPlace(place) {
    const { width, height, posts, drops, rocks, start, isCliff = false } = place;
    this.place = { ...place, width, height, drops, rocks, start, isCliff, posts: [...posts] };
  }

  overPit(body) { return this.place.drops.some((drop) => isOver(body, drop)); }

  climbOut(body) {
    const { width, height, drops } = this.place, r = body.r ?? 0;
    const drop = drops.find((one) => isOver(body, one));
    if (!drop) return;
    if (drop.r) {
      const angle = angleTo(drop, body);
      Object.assign(body, { x: drop.x + Math.cos(angle) * (drop.r + 1), y: drop.y + Math.sin(angle) * (drop.r + 1) });
      return;
    }
    const x = clamp(body.x, r, width - r), y = clamp(body.y, r, height - r);
    const edges = [{ x: drop.x - 1, y }, { x: drop.x + drop.width + 1, y }, { x, y: drop.y - 1 }, { x, y: drop.y + drop.height + 1 }];
    const ground = edges.filter((at) => at.x > 0 && at.y > 0 && at.x < width && at.y < height && !this.overPit(at));
    Object.assign(body, nearestTo(body, ground) ?? this.place.start);
  }

  dropIn(body) {
    if (body.kind === "shot") return;
    body.turnedSolid = false;
    this.mark({ type: "pulse", x: body.x, y: body.y, r: 85, tone: "shock" });
    this.climbOut(body);
    const inward = angleTo(body, this.place.start);
    for (let i = 0; i < 12 && this.place.posts.some((post) => gap(body, post) < body.r + post.r); i++) Object.assign(body, { x: body.x + Math.cos(inward) * 8, y: body.y + Math.sin(inward) * 8 });
    Object.assign(body, { vx: 0, vy: 0, vz: 0, z: 0 });
    if (body.home) Object.assign(body, body.home);
    if (body.dashing) this.endDash(body);
    if (this.place.isCliff && body.isFoe && !body.dummy) this.goOver(body);
    else this.hurt(body, body.kind === "hero" ? 20 : 60, "pit");
  }

  travel(body, dt) {
    const speed = Math.hypot(body.vx, body.vy);
    if (speed > TOP_SPEED) Object.assign(body, { vx: (body.vx * TOP_SPEED) / speed, vy: (body.vy * TOP_SPEED) / speed });
    body.x += body.vx * body.pace * dt;
    body.y += body.vy * body.pace * dt;
    if (body.kind === "shot") return;
    const x = clamp(body.x, body.r, this.place.width - body.r), y = clamp(body.y, body.r, this.place.height - body.r);
    if (x !== body.x || y !== body.y) this.hitWall(body, x !== body.x ? "vx" : "vy");
    Object.assign(body, { x, y });
    if (body.dashing && !this.has(body, "dash") && (body.lift > 0 || body.z <= 0)) this.endDash(body);
    if (body.z > 40 || body.ghost || body.keeper) return;
    for (const post of this.place.posts) if (pushOut(body, post)) this.meetPost(body, post);
    if (body.z > 0 || !this.overPit(body)) return;
    if (body.turnedSolid || (this.speedOf(body) > CRASH && !this.isRunning(body) && !this.minds(body))) this.dropIn(body);
    else {
      if (this.isRunning(body)) {
        this.set(body, "dash", 0);
        Object.assign(body, { vx: 0, vy: 0 });
      }
      this.climbOut(body);
      if (this.has(body, "lunging")) Object.assign(body, { vx: 0, vy: 0 });
    }
  }

  minds(body) { return this.has(body, "lunging") || (body.kind === "hero" && !this.has(body, "pushed") && !this.has(body, "swept")); }

  goOver(body) {
    this.mark({ type: "word", body: { x: body.x, y: body.y, z: 0, r: 16 }, text: "Over the edge!", tone: "crash", life: 0.9 });
    this.hurt(body, body.hp * body.toughness * Math.sqrt(body.scale) + 1, "pit");
  }

  meetPost(body) { this.hitWall(body); }

  hitWall(body, axis) {
    const speed = this.speedOf(body);
    if (speed > CRASH && body.kind !== "hero" && !this.has(body, "crashed")) {
      this.set(body, "crashed", 0.4);
      this.announceEvent("crashed", body);
      this.hurt(body, (speed - 200) * 0.06 * body.impact, "crash");
    }
    if (axis) body[axis] *= -body.bounce;
    else if (speed > CRASH) Object.assign(body, { vx: -body.vx * body.bounce, vy: -body.vy * body.bounce });
  }

  meet() {
    const solid = this.bodies.filter((body) => body.kind !== "shot" && !body.gone && !body.ghost);
    for (const body of solid) if (body.turnedSolid) this.solidify(body, solid);
    solid.sort((a, b) => a.x - b.x);
    const widest = solid.reduce((most, { r }) => Math.max(most, r), 0);
    for (const body of solid) body.rests = this.isResting(body);
    for (let i = 0; i < solid.length; i++)
      for (let j = i + 1; j < solid.length; j++) {
        const a = solid[i], b = solid[j];
        if (b.x - a.x > a.r + widest + SWELL_REACH) break;
        if (a.rests && b.rests) continue;
        if (Math.abs(b.y - a.y) > a.r + b.r + SWELL_REACH) continue;
        if (a.puller === b.id || b.puller === a.id) continue;
        if ((a.keeper && b.kind === "hero") || (b.keeper && a.kind === "hero") || (a.keeper && a.keeper === b.keeper)) continue;
        const overlap = a.r + b.r - gap(a, b);
        if (overlap <= -SWELL_REACH || Math.abs(a.z - b.z) > 40) continue;
        this.swell(a, b);
        this.swell(b, a);
        if (overlap > -6) {
          this.cut(a, b);
          this.cut(b, a);
          this.stick(a, b);
          this.meetThing(a, b);
        }
        if (overlap <= 0 || a.soft || b.soft) continue;
        if (Math.min(a.tall, b.tall) < -CHANGED) {
          this.crash(a, b);
          this.tread(a, b);
          this.tread(b, a);
          continue;
        }
        this.crash(a, b);
        this.crush(a, b);
        if (a.rooted && b.rooted) continue;
        const angle = gap(a, b) > 0.01 ? angleTo(a, b) : i;
        const share = a.rooted ? 0 : b.rooted ? 1 : b.mass / (a.mass + b.mass);
        a.x -= Math.cos(angle) * overlap * share * 0.6;
        a.y -= Math.sin(angle) * overlap * share * 0.6;
        b.x += Math.cos(angle) * overlap * (1 - share) * 0.6;
        b.y += Math.sin(angle) * overlap * (1 - share) * 0.6;
      }
  }

  meetThing() {}

  solidify(body, solid) {
    body.turnedSolid = false;
    if (body.z <= 0 && this.overPit(body)) return this.dropIn(body);
    const near = [...this.place.posts, ...solid].filter((other) => other !== body && !(body.keeper && other.kind === "hero")
      && Math.abs((other.z ?? 0) - body.z) < 40 && gap(body, other) < BURST.reach * Math.sqrt(body.scale) + other.r);
    this.mark({ type: "pulse", x: body.x, y: body.y, r: BURST.reach * Math.sqrt(body.scale), tone: "crash" });
    if (body.kind !== "hero") this.hurt(body, BURST.damage, "merge");
    for (const other of near) {
      const inside = gap(body, other) < Math.max(body.r, other.r) + Math.min(body.r, other.r) * 0.55;
      const angle = gap(body, other) > 0.1 ? angleTo(other, body) : this.random() * 6;
      if (inside) {
        this.push(body, angle, 380);
        if (body.kind !== "hero") this.hurt(body, 24, "merge");
      }
      if (!other.kind) continue;
      this.push(other, angle + Math.PI, 380);
      if (other.kind !== "hero") this.hurt(other, BURST.damage + (inside ? 24 : 0), "merge");
    }
  }

  crash(a, b) {
    const angle = angleTo(a, b);
    const closing = (a.vx * a.pace - b.vx * b.pace) * Math.cos(angle) + (a.vy * a.pace - b.vy * b.pace) * Math.sin(angle);
    const slick = 1 + Math.max(a.slick, b.slick);
    const eager = slick * Math.max(1, a.spring, b.spring, a.impact, b.impact) ** 1.5;
    if (closing < CRASH / eager || (this.has(a, "crashed") && this.has(b, "crashed"))) return;
    for (const [body, other, way] of [[a, b, angle + Math.PI], [b, a, angle]]) {
      const swift = this.speedOf(body) > this.speedOf(other);
      this.set(body, "crashed", 0.35);
      const isHero = body.kind === "hero";
      if (isHero && body.bounce > 0.8) this.push(body, way, closing * body.bounce * body.mass);
      if (isHero && (swift || other.kind === "hero")) continue;
      this.hurt(body, Math.min(60, (closing * (slick > 1 ? 1 + slick * 0.25 : 1) - 180 / eager) * 0.05 * Math.sqrt(other.mass) * other.spring) * body.impact * (isHero ? 0.4 : 1), "crash");
      this.push(body, way, Math.min(700, closing * 0.6) * Math.sqrt(other.mass));
    }
    const spot = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: a.z };
    this.mark({ type: "pulse", ...spot, r: 30, tone: "crash", life: 0.2 });
    this.announceEvent("crashed", a, spot);
  }

  crush(a, b) {
    const [big, small] = a.r > b.r ? [a, b] : [b, a];
    const ratio = big.r / small.r;
    if (ratio < CRUSH.ratio || big.kind === small.kind && big.kind === "hero" || this.has(small, "crushed") || big.down) return;
    if (big.isBoss && big.scale < CRUSH.grown) return;
    const angle = angleTo(big, small), rolls = (big.vx * Math.cos(angle) + big.vy * Math.sin(angle)) * big.pace > CRUSH.closing;
    const isGrown = big.scale > CRUSH.grown || small.scale < 1 / CRUSH.grown;
    if (small.kind === "hero" ? !rolls : !rolls && !isGrown) return;
    this.set(small, "crushed", CRUSH.wait);
    this.hurt(small, Math.min(30, ratio * (small.kind === "hero" ? 2.5 : 6)), "crush");
  }

  swell(body, other) {
    if (body.swelling < 0.4 || this.has(other, "swollen")) return;
    if (other.kind === "hero" && gap(body, other) > body.r + other.r) return;
    this.set(other, "swollen", 0.5);
    this.push(other, angleTo(body, other), 420);
    if (other.kind !== "hero") this.hurt(other, 7 * body.scale, "swell");
  }

  rest(foe, dt) {
    foe.wish = { x: 0, y: 0 };
    const stirred = foe.z > 1 || this.has(foe, "pushed") || (this.has(foe, "swept") && !foe.shootsAt) || Object.values(foe.dials).some(({ target, level }) => target || Math.abs(level) > 0.05);
    if (stirred) Object.assign(foe, { calmAt: this.time + 1.5, windupLeft: 0 });
    if (this.time < (foe.calmAt ?? 0)) return;
    const away = gap(foe, foe.home);
    const isStuck = this.time > (foe.calmAt ?? 0) + 4;
    if (away > 5 && !isStuck) return this.foeWalks(foe, angleTo(foe, foe.home));
    Object.assign(foe, { ...foe.home, vx: 0, vy: 0, hp: foe.maxHp, facing: Math.PI });
    const target = foe.shootsAt?.(this);
    if (!target || (gap(foe, target) > 300 && !(foe.windupLeft > 0))) return Object.assign(foe, { windupLeft: 0 });
    foe.facing = angleTo(foe, target);
    if (foe.windupLeft > 0) {
      foe.windupLeft -= dt;
      if (foe.windupLeft <= 0) this.foeStrikes(foe, target);
    } else if (this.time > (foe.restsUntil ?? 0)) foe.windupLeft = 0.9;
  }

  think(foe, dt) {
    if (this.training) return this.rest(foe, dt);
    const target = this.targetOf(foe);
    foe.wish = { x: 0, y: 0 };
    if (!target) return void (foe.windupLeft = 0);
    const away = gap(foe, target) - target.r - foe.r;
    const idle = this.idles(foe);
    if (idle && foe.home && gap(foe, foe.home) > 30 && !this.has(foe, "pushed") && foe.z <= 6) {
      this.foeWalks(foe, angleTo(foe, foe.home));
      return;
    }
    if (idle || foe.z > 6 || this.has(foe, "pushed")) {
      foe.windupLeft = 0;
      return;
    }
    if (foe.windupLeft > 0) {
      foe.windupLeft -= dt;
      if (foe.windupLeft <= 0) this.foeStrikes(foe, target);
      return;
    }
    foe.facing = angleTo(foe, target);
    if (this.time > (foe.restsUntil ?? 0) && away < foe.reach * foe.scale) {
      foe.windupLeft = foe.windup;
      return;
    }
    const near = foe.ranged ? 210 : foe.kind === "hound" ? 40 : 8;
    if (away > near) this.foeWalks(foe, foe.facing);
    else if (foe.ranged && away < 130) this.foeWalks(foe, foe.facing + Math.PI);
  }

  foeWalks(foe, angle, pace = 1) {
    const at = (turn, away) => ({ x: foe.x + Math.cos(angle + turn) * away, y: foe.y + Math.sin(angle + turn) * away });
    const block = [...this.place.drops, ...this.place.posts].find((one) => one.r && gap(at(0, foe.r + 26), one) < one.r + foe.r);
    let turn = block ? (Math.sin(angleTo(foe, block) - angle) > 0 ? -1.3 : 1.3) : 0;
    if (this.overPit(at(turn, foe.r + 26))) turn = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2].find((other) => !this.overPit(at(other, foe.r + 26))) ?? Math.PI;
    foe.wish = { x: Math.cos(angle + turn) * pace, y: Math.sin(angle + turn) * pace };
  }

  foeStrikes(foe, target) {
    foe.restsUntil = this.time + foe.rest * (0.85 + this.random() * 0.3);
    const angle = angleTo(foe, target);
    if (foe.ranged) {
      const shot = this.add("shot", foe.x, foe.y, { vx: Math.cos(angle) * 270, vy: Math.sin(angle) * 270, z: 20, owner: foe, life: 2.6 });
      shot.baseR *= foe.scale;
      return;
    }
    if (foe.lunge) {
      foe.vx = Math.cos(angle) * foe.lunge;
      foe.vy = Math.sin(angle) * foe.lunge;
      this.set(foe, "lunging", 0.4);
    }
    this.mark({ type: "fan", x: foe.x, y: foe.y, z: 0, angle, reach: foe.reach * foe.scale + foe.r, width: 0.8, tone: "foe", life: 0.16 });
    const reach = foe.r + target.r + foe.reach * foe.scale * foe.pace ** 0.5;
    if (target.z < 40 && !foe.ghost && !target.ghost && gap(foe, target) < reach) this.hurt(target, foe.hit * foe.scale, "shot");
  }

  fly(shot, dt) {
    shot.life -= dt * shot.pace;
    const out = shot.x < 0 || shot.y < 0 || shot.x > this.place.width || shot.y > this.place.height;
    const struck = this.bodies.find((body) => body !== shot && body.kind !== "shot" && body !== shot.owner && !body.down && !body.ghost && !shot.ghost
      && (!body.isFoe || shot.bent || body.noise > CHANGED) && body.tall > -CHANGED && Math.abs(body.z + 15 - shot.z) < 40 && gap(body, shot) < body.r + shot.r);
    if (struck) this.hurt(struck, (shot.hits ? shot.hits / 1.02 : 8) * shot.scale * shot.scale * shot.mass ** 0.2 * 1.4 * Math.max(0.5, shot.pace) * shot.bite, "shot");
    const blocked = shot.z < 40 && !shot.ghost && this.place.posts.some((post) => gap(post, shot) < post.r + shot.r);
    if (struck || out || blocked || shot.life <= 0) shot.gone = true;
  }

  stepWaves() {
    if (!this.foes.length && this.wave && !this.resting) {
      this.resting = true;
      this.nextWaveAt = this.time + 1.5;
      for (const hero of this.heroes) hero.hp = Math.min(100, hero.hp + 30);
    }
    if (this.time < this.nextWaveAt) return;
    this.resting = false;
    this.wave++;
    const count = { hound: 3 + this.wave, archer: Math.ceil(this.wave / 2) + 1, brute: Math.floor(this.wave / 2) };
    for (const [kind, many] of Object.entries(count)) for (let i = 0; i < many; i++) this.enter(kind);
    this.nextWaveAt = this.time + 24;
  }

  enter(kind) {
    let spot;
    do {
      const along = this.random(), edge = Math.floor(this.random() * 4);
      spot = [{ x: along * 1400, y: 30 }, { x: along * 1400, y: 970 }, { x: 30, y: along * 1000 }, { x: 1370, y: along * 1000 }][edge];
    } while (gap(spot, this.hero) < 380);
    this.add(kind, spot.x, spot.y, { restsUntil: this.time + 1 });
  }
}

const isOver = ({ x, y }, drop) => (drop.r ? gap({ x, y }, drop) < drop.r : x > drop.x && y > drop.y && x < drop.x + drop.width && y < drop.y + drop.height);

function pushOut(body, block) {
  const overlap = body.r + block.r - gap(body, block);
  if (overlap <= 0) return false;
  const angle = angleTo(block, body);
  body.x += Math.cos(angle) * overlap;
  body.y += Math.sin(angle) * overlap;
  return true;
}
