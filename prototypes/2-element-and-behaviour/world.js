const ARENA = {
  width: 1400, height: 1000,
  pillars: [{ x: 400, y: 300, r: 34 }, { x: 1000, y: 300, r: 34 }, { x: 400, y: 700, r: 34 }, { x: 1000, y: 700, r: 34 }],
};
const FOES = {
  hound: { r: 15, hp: 26, pace: 188, hit: 7, windup: 0.38, rest: 1.1, weight: 1, lunge: 95 },
  harpy: { r: 15, hp: 22, pace: 125, hit: 8, windup: 0.5, rest: 2, weight: 0.8, ranged: true },
  cyclops: { r: 28, hp: 95, pace: 95, hit: 18, windup: 0.7, rest: 1.4, weight: 1.9 },
};
const FULL_STRAIN = 100;
const STRAIN_DRAIN = 30;
const STRAIN_AFTER_BACKLASH = 45;
const SLIDE = 6;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleTo = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
const pointFrom = ({ x, y }, angle, distance) => ({ x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance });
const insideArena = ({ x, y }, r) => ({ x: clamp(x, r, ARENA.width - r), y: clamp(y, r, ARENA.height - r) });
const nearestTo = (origin, bodies) =>
  bodies.reduce((best, body) => (!best || gap(origin, body) < gap(origin, best) ? body : best), null);

function gapToLine(point, a, b) {
  const length = gap(a, b) || 1;
  const along = clamp(((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / length ** 2, 0, 1);
  return gap(point, { x: a.x + (b.x - a.x) * along, y: a.y + (b.y - a.y) * along });
}

class World {
  constructor(power, { random = Math.random, waves = true, unbeatable = false } = {}) {
    Object.assign(this, { random, waves, unbeatable });
    this.time = 0;
    this.wave = 0;
    this.felled = 0;
    this.nextWaveAt = 0.7;
    this.over = false;
    this.foes = [];
    this.foeShots = [];
    this.rocks = [];
    this.marks = [];
    this.stats = { damage: 0, taken: 0, controlled: 0, moved: 0, backlashes: 0, uses: { strike: 0, move: 0, big: 0 } };
    this.hero = { x: 700, y: 500, r: 16, hp: 100, maxHp: 100, vx: 0, vy: 0, facing: 0, stride: 0, timers: {}, leap: null };
    this.lastSeen = { x: 700, y: 500 };
    this.setPower(power);
  }

  setPower(power) {
    this.power = power;
    this.element = power.element;
    this.rules = ELEMENT_RULES[power.elementId];
    this.buttons = BEHAVIOUR_RULES[power.behaviourId];
    this.shots = [];
    this.rings = [];
    this.pits = [];
    this.patches = [];
    this.clocks = {};
    this.strain = 0;
    this.strainRestsAt = 0;
    this.backlashUntil = 0;
    this.busyUntil = 0;
    this.waiting = null;
    this.clear(this.hero, "hidden");
  }

  get inBacklash() { return this.time < this.backlashUntil; }
  suffers(elementId) { return this.inBacklash && this.power.elementId === elementId; }

  has(body, timer) { return (body.timers[timer] ?? -1) > this.time; }
  set(body, timer, seconds) { body.timers[timer] = Math.max(body.timers[timer] ?? 0, this.time + seconds); }
  clear(body, timer) { delete body.timers[timer]; }
  mark(mark) { this.marks.push({ ...mark, born: this.time }); }

  every(name, seconds, act) {
    if ((this.clocks[name] ?? 0) > this.time) return;
    this.clocks[name] = this.time + seconds;
    act();
  }

  use(button, aim) {
    if (this.inBacklash || this.time < this.busyUntil || this.hero.leap || this.over) return false;
    const { strain, wait } = BUTTONS[button];
    this.busyUntil = this.time + wait;
    this.hero.facing = aim.angle;
    this.rules.use?.(this, button);
    this.buttons[button](this, aim);
    this.set(this.hero, "casting", 0.2);
    this.stats.uses[button]++;
    this.strain += strain;
    this.strainRestsAt = this.time + 0.45;
    if (this.strain >= FULL_STRAIN) this.startBacklash();
    return true;
  }

  startBacklash() {
    this.strain = FULL_STRAIN;
    this.backlashUntil = this.time + this.element.backlashTime;
    this.stats.backlashes++;
    this.mark({ type: "backlash", x: this.hero.x, y: this.hero.y, r: 80, life: 0.5 });
  }

  addShot(shot) {
    const speed = shot.speed * this.element.speed;
    const { x, y } = shot;
    const made = {
      rehit: Infinity, range: Infinity, hits: new Map(), ...shot,
      x, y, speed, fullSpeed: speed, r: shot.r * this.element.size, gone: 0, trailAt: 0, born: this.time, done: false,
    };
    this.shots.push(made);
    return made;
  }

  addPatch(x, y, r, seconds) {
    this.patches.push({ x, y, r, born: this.time, until: this.time + seconds });
    if (this.patches.length > 140) this.patches.shift();
  }

  addRock(x, y, r) {
    this.rocks.push({ ...insideArena({ x, y }, r), r, born: this.time, until: this.time + 3.2 });
    if (this.rocks.length > 12) this.rocks.shift();
  }

  leap(path, slowness = 1, damage = 9, landed = () => {}) {
    this.rules.leapStart?.(this, this.hero.x, this.hero.y);
    this.hero.leap = { path, damage, time: this.element.leapTime * slowness, begun: this.time, hits: new Set(), landed };
  }

  strikeFoe(foe, damage, { angle = angleTo(this.hero, foe), pulling = false } = {}) {
    if (foe.dead) return;
    this.rules.hit(this, foe, damage * this.element.damage, { angle, pulling });
  }

  burst(x, y, r, damage) {
    this.mark({ type: "burst", x, y, r, life: 0.35 });
    for (const foe of [...this.foes])
      if (gap(foe, { x, y }) < r + foe.r) this.strikeFoe(foe, damage, { angle: angleTo({ x, y }, foe) });
  }

  yankTo({ x, y }, r, damage) {
    this.mark({ type: "implode", x, y, r, life: 0.4 });
    for (const foe of this.foes.filter((foe) => gap(foe, { x, y }) < r + foe.r)) {
      this.strikeFoe(foe, damage, { pulling: true });
      this.yank(foe, { x, y });
    }
  }

  yank(foe, to) {
    const distance = Math.max(0, gap(foe, to) - 8);
    this.shove(foe, angleTo(foe, to), distance, true);
  }

  shove(foe, angle, distance, ignoresWeight = false) {
    const speed = (distance * SLIDE) / (ignoresWeight ? 1 : foe.weight);
    foe.vx = Math.cos(angle) * speed;
    foe.vy = Math.sin(angle) * speed;
    foe.windup = 0;
  }

  throwFoe(foe, angle, distance) {
    if (angle !== null) this.shove(foe, angle, distance);
    this.set(foe, "thrown", 0.65);
    foe.crashed = new Set();
  }

  crash(foe, into) {
    if (!this.has(foe, "thrown") || foe.crashed.has(into) || Math.hypot(foe.vx, foe.vy) < 130) return;
    foe.crashed.add(into);
    this.mark({ type: "crash", x: foe.x, y: foe.y, r: 34, life: 0.25 });
    this.hurt(foe, 15);
    this.set(foe, "stunned", 0.5);
    if (!into?.hp) return;
    this.hurt(into, 15);
    this.set(into, "stunned", 0.5);
  }

  ignite(foe) { this.set(foe, "burning", 2.6); }

  chill(foe) {
    foe.cold++;
    this.set(foe, "slowed", 2.5);
    if (foe.cold < 3) return;
    foe.cold = 0;
    foe.windup = 0;
    this.set(foe, "frozen", 2.2);
  }

  blind(foe, seconds) {
    this.set(foe, "blind", seconds);
    foe.wander = this.random() * Math.PI * 2;
  }

  hurt(foe, amount) {
    if (foe.dead) return;
    this.stats.damage += Math.min(amount, foe.hp);
    foe.hp -= amount;
    this.set(foe, "hurt", 0.12);
    if (amount >= 3) this.mark({ type: "number", x: foe.x, y: foe.y - foe.r - 14, text: Math.round(amount), life: 0.6 });
    if (foe.hp > 0) return;
    foe.dead = true;
    this.felled++;
    this.mark({ type: "fell", x: foe.x, y: foe.y, r: foe.r * 2.2, life: 0.45 });
  }

  hurtHero(amount) {
    if (this.over || this.hero.leap) return;
    this.stats.taken += amount;
    this.set(this.hero, "hurt", 0.15);
    if (this.unbeatable) return;
    this.hero.hp -= amount;
    if (this.hero.hp > 0) return;
    this.hero.hp = 0;
    this.over = true;
  }

  addFoe(kind, x, y, extra = {}) {
    const foe = {
      ...FOES[kind], kind, x, y, vx: 0, vy: 0, maxHp: FOES[kind].hp, facing: 0, stride: 0, timers: {},
      cold: 0, windup: 0, restsUntil: this.time + 0.6 + this.random() * 0.8, wander: 0, crashed: new Set(), dead: false, ...extra,
    };
    this.foes.push(foe);
    return foe;
  }

  startWave() {
    this.wave++;
    const kinds = Array(3 + this.wave * 2).fill("hound")
      .concat(Array(Math.floor((this.wave + 1) / 2)).fill("harpy"), Array(Math.floor(this.wave / 2)).fill("cyclops"));
    for (const kind of kinds) {
      let spot;
      do {
        const along = this.random();
        spot = pick([
          { x: along * ARENA.width, y: 20 }, { x: along * ARENA.width, y: ARENA.height - 20 },
          { x: 20, y: along * ARENA.height }, { x: ARENA.width - 20, y: along * ARENA.height },
        ], this.random);
      } while (gap(spot, this.hero) < 360);
      this.addFoe(kind, spot.x, spot.y);
    }
    this.nextWaveAt = this.time + 20;
  }

  step(dt, input) {
    if (this.over) return;
    this.time += dt;
    this.stepHero(dt, input);
    this.stepShots(dt);
    this.stepRings(dt);
    this.stepPits(dt);
    this.stepPatches();
    for (const foe of this.foes) this.stepFoe(foe, dt);
    this.spreadOut();
    this.stepFoeShots(dt);
    this.foes = this.foes.filter((foe) => !foe.dead);
    this.rocks = this.rocks.filter((rock) => rock.until > this.time);
    this.marks = this.marks.filter((mark) => this.time - mark.born < mark.life);
    if (this.waves) this.stepWaves();
  }

  stepWaves() {
    if (!this.foes.length && this.wave && !this.resting) {
      this.resting = true;
      this.nextWaveAt = this.time + 1.4;
      this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + 25);
    }
    if (this.time < this.nextWaveAt) return;
    this.resting = false;
    this.startWave();
  }

  stepHero(dt, input) {
    const { hero } = this;
    for (const button of Object.keys(BUTTONS)) if (input[button]) this.waiting = { button, aim: input.aim, until: this.time + 0.3 };
    if (this.waiting && (this.waiting.until < this.time || this.use(this.waiting.button, this.waiting.aim))) this.waiting = null;

    if (this.inBacklash) {
      const left = (this.backlashUntil - this.time) / this.element.backlashTime;
      this.strain = STRAIN_AFTER_BACKLASH + (FULL_STRAIN - STRAIN_AFTER_BACKLASH) * left;
      this.rules.backlash?.(this);
    } else if (this.time > this.strainRestsAt) this.strain = Math.max(0, this.strain - STRAIN_DRAIN * dt);

    if (hero.leap) this.stepLeap();
    else this.walk(dt, input);
    if (!this.has(hero, "hidden")) this.lastSeen = { x: hero.x, y: hero.y };
  }

  walk(dt, input) {
    const { hero } = this;
    const stuck = this.suffers("stone") || this.suffers("storm");
    const pace = stuck ? 0 : this.suffers("ice") ? 85 : 225;
    const wanted = { x: input.x * pace, y: input.y * pace };
    if (this.suffers("wind")) {
      const gust = this.time * 2.3;
      const grip = 1 - Math.exp(-1.6 * dt);
      hero.vx += (wanted.x * 1.3 + Math.cos(gust) * 190 - hero.vx) * grip;
      hero.vy += (wanted.y * 1.3 + Math.sin(gust * 1.4) * 190 - hero.vy) * grip;
    } else Object.assign(hero, { vx: wanted.x, vy: wanted.y });
    hero.x += hero.vx * dt;
    hero.y += hero.vy * dt;
    hero.stride += Math.hypot(hero.vx, hero.vy) * dt;
    if (!this.has(hero, "casting") && (input.x || input.y)) hero.facing = Math.atan2(input.y, input.x);
    Object.assign(hero, insideArena(hero, hero.r));
    for (const pillar of ARENA.pillars) pushOut(hero, pillar);
  }

  stepLeap() {
    const { hero } = this;
    const { path, damage, time, begun, hits, landed } = hero.leap;
    const part = Math.min(1, (this.time - begun) / time);
    const from = { x: hero.x, y: hero.y };
    Object.assign(hero, path(part));
    const trail = this.rules.leapTrail ?? this.rules.trail;
    if (trail) for (let d = 0; d < gap(from, hero); d += 26) trail(this, ...Object.values(pointFrom(from, angleTo(from, hero), d)));
    this.mark({ type: "streak", from, to: { x: hero.x, y: hero.y }, life: 0.3 });
    for (const foe of this.foes) {
      if (hits.has(foe) || gapToLine(foe, from, hero) > foe.r + 28) continue;
      hits.add(foe);
      this.strikeFoe(foe, damage, { angle: angleTo(from, hero), pulling: this.power.behaviourId === "pulls" });
    }
    if (part < 1) return;
    hero.leap = null;
    landed();
    for (const pillar of ARENA.pillars) pushOut(hero, pillar);
    this.set(hero, "casting", 0.12);
  }

  stepShots(dt) {
    for (const shot of [...this.shots]) {
      shot.travel?.(shot, dt);
      const far = shot.speed * dt;
      shot.x += Math.cos(shot.angle) * far;
      shot.y += Math.sin(shot.angle) * far;
      shot.gone += far;
      if (this.rules.trail && this.time > shot.trailAt) {
        shot.trailAt = this.time + 0.07;
        this.rules.trail(this, shot.x, shot.y);
      }
      for (const foe of [...this.foes]) {
        if (foe.dead || gap(foe, shot) > foe.r + shot.r || this.time - (shot.hits.get(foe) ?? -Infinity) < shot.rehit) continue;
        shot.hits.set(foe, this.time);
        if (shot.damage) this.strikeFoe(foe, shot.damage, { angle: shot.angle });
        if (shot.stopsOnHit || shot.hook) shot.done = true;
      }
      if (shot.gone >= shot.range) shot.done = true;
      if (this.time - shot.born > 6) shot.done = true;
      if (!shot.done) continue;
      const spot = insideArena(shot, 10);
      Object.assign(shot, spot);
      shot.finish?.(shot);
      if (!shot.boomerang && !shot.chaser) this.rules.land?.(this, shot.x, shot.y, shot.r);
    }
    this.shots = this.shots.filter((shot) => !shot.done);
  }

  stepRings(dt) {
    for (const ring of this.rings) {
      const before = ring.r;
      ring.r += (ring.back ? -1 : 1) * ring.speed * dt;
      const low = Math.min(before, ring.r) - 14, high = Math.max(before, ring.r) + 14;
      if (this.rules.trail) this.every("ringTrail", 0.08, () => {
        for (let i = 0; i < 10; i++) this.rules.trail(this, ...Object.values(pointFrom(this.hero, i * 0.628 + ring.r, ring.r)));
      });
      for (const foe of [...this.foes]) {
        const away = gap(foe, this.hero);
        if (ring.hits.has(foe) || away + foe.r < low || away - foe.r > high) continue;
        ring.hits.add(foe);
        this.strikeFoe(foe, ring.damage, { angle: angleTo(this.hero, foe) + (ring.back ? Math.PI : 0) });
      }
      if (ring.back || ring.r < ring.widest) continue;
      ring.back = true;
      ring.hits.clear();
      if (this.rules.land) for (let i = 0; i < 9; i++) this.rules.land(this, ...Object.values(pointFrom(this.hero, i * 0.698, ring.r)), 24);
    }
    this.rings = this.rings.filter((ring) => !ring.back || ring.r > 10);
  }

  stepPits(dt) {
    for (const pit of this.pits) {
      for (const foe of this.foes) {
        const away = gap(foe, pit);
        if (away > pit.r + foe.r) continue;
        const pull = Math.min(away, (240 * dt) / Math.sqrt(foe.weight));
        Object.assign(foe, pointFrom(foe, angleTo(foe, pit), pull));
        this.stats.moved += pull;
      }
      if (this.rules.trail) this.every("pitTrail", 0.1, () => this.rules.trail(this, ...Object.values(pointFrom(pit, this.time * 9, 60))));
      if (this.time < pit.until) continue;
      pit.done = true;
      this.mark({ type: "burst", x: pit.x, y: pit.y, r: 125, life: 0.45 });
      for (const foe of this.foes.filter((foe) => gap(foe, pit) < 125 + foe.r)) {
        this.strikeFoe(foe, pit.damage, { angle: this.random() * Math.PI * 2 });
        this.rules.hit === ELEMENT_RULES.ice.hit && this.set(foe, "frozen", 1.6);
      }
      this.rules.land?.(this, pit.x, pit.y, 30);
    }
    this.pits = this.pits.filter((pit) => !pit.done);
  }

  stepPatches() {
    this.patches = this.patches.filter((patch) => patch.until > this.time);
    for (const patch of this.patches)
      for (const foe of this.foes) if (gap(foe, patch) < foe.r + patch.r) this.rules.patch?.(this, foe);
  }

  stepFoe(foe, dt) {
    if (foe.dead) return;
    const { hero } = this;
    if (this.has(foe, "burning")) {
      foe.scorch = (foe.scorch ?? 0) + dt;
      if (foe.scorch > 0.5) {
        foe.scorch = 0;
        this.hurt(foe, 3);
        const next = nearestTo(foe, this.foes.filter((other) => !other.dead && !this.has(other, "burning")));
        if (next && gap(next, foe) < 80) this.ignite(next);
      }
    }
    const speed = Math.hypot(foe.vx, foe.vy);
    foe.x += foe.vx * dt;
    foe.y += foe.vy * dt;
    this.stats.moved += speed * dt;
    foe.vx *= Math.exp(-SLIDE * dt);
    foe.vy *= Math.exp(-SLIDE * dt);

    const helpless = this.has(foe, "frozen") || this.has(foe, "stunned") || speed > 90;
    if (helpless || this.has(foe, "blind")) this.stats.controlled += dt;
    else if (this.has(foe, "slowed")) this.stats.controlled += dt * 0.5;
    if (!helpless && !foe.dummy) this.foeActs(foe, dt);

    const kept = insideArena(foe, foe.r);
    if (kept.x !== foe.x || kept.y !== foe.y) this.crash(foe, "edge");
    Object.assign(foe, kept);
    for (const block of [...ARENA.pillars, ...this.rocks]) if (pushOut(foe, block)) this.crash(foe, block);
    if (gap(foe, hero) < foe.r + hero.r && !hero.leap) pushOut(foe, hero);
  }

  foeActs(foe, dt) {
    const blind = this.has(foe, "blind");
    const prey = blind ? pointFrom(foe, foe.wander, 200) : this.lastSeen;
    const away = gap(foe, prey);
    const reach = foe.r + this.hero.r + 14 + (foe.lunge ?? 0) * 0.6;
    if (foe.windup > 0) {
      foe.windup -= dt;
      if (foe.windup <= 0) this.foeHits(foe, blind);
      return;
    }
    foe.facing = angleTo(foe, prey);
    const pace = foe.pace * (this.has(foe, "slowed") ? 0.45 : 1) * (blind ? 0.6 : 1);
    const wanted = foe.ranged && !blind ? 250 : reach - 6;
    if (away > wanted || blind) this.foeWalks(foe, foe.facing, pace * dt);
    else if (foe.ranged && away < 170) this.foeWalks(foe, foe.facing + Math.PI, pace * dt * 0.7);
    if (this.time < foe.restsUntil) return;
    const close = blind
      ? this.foes.some((other) => other !== foe && !other.dead && gap(other, foe) < reach + other.r)
      : away < (foe.ranged ? 330 : reach) && !(this.has(this.hero, "hidden") && gap(foe, this.hero) > reach);
    if (close || (blind && foe.ranged)) foe.windup = foe.windupTime = FOES[foe.kind].windup;
  }

  foeWalks(foe, angle, distance) {
    const ahead = pointFrom(foe, angle, foe.r + 24);
    const block = [...ARENA.pillars, ...this.rocks].find((block) => gap(ahead, block) < block.r + foe.r * 0.7);
    const turn = block ? (Math.sin(angleTo(foe, block) - angle) > 0 ? -1.1 : 1.1) : 0;
    Object.assign(foe, pointFrom(foe, angle + turn, distance));
    foe.stride += distance;
  }

  foeHits(foe, blind) {
    const reach = foe.r + this.hero.r + 22;
    foe.restsUntil = this.time + foe.rest * (0.85 + this.random() * 0.3);
    if (foe.ranged) {
      this.foeShots.push({ x: foe.x, y: foe.y, angle: foe.facing, r: 7, damage: foe.hit, from: foe, blind, until: this.time + 2.4 });
      return;
    }
    if (foe.lunge) {
      const landing = pointFrom(foe, foe.facing, Math.min(foe.lunge, Math.max(0, gap(foe, blind ? foe : this.hero) - foe.r - this.hero.r)));
      this.mark({ type: "streak", from: { x: foe.x, y: foe.y }, to: landing, life: 0.15 });
      Object.assign(foe, landing);
    }
    this.mark({ type: "slash", x: foe.x, y: foe.y, angle: foe.facing, r: reach, life: 0.18 });
    if (gap(foe, this.hero) < reach) this.hurtHero(foe.hit);
    if (blind) for (const other of this.foes) if (other !== foe && gap(foe, other) < reach + other.r) this.hurt(other, foe.hit * 1.4);
  }

  spreadOut() {
    for (let i = 0; i < this.foes.length; i++)
      for (let j = i + 1; j < this.foes.length; j++) {
        const a = this.foes[i], b = this.foes[j];
        const overlap = a.r + b.r - gap(a, b);
        if (overlap <= 0 || a.dead || b.dead) continue;
        this.crash(a, b);
        this.crash(b, a);
        const angle = gap(a, b) > 0.01 ? angleTo(a, b) : i;
        Object.assign(a, pointFrom(a, angle, (-overlap / 2) * 0.6));
        Object.assign(b, pointFrom(b, angle, (overlap / 2) * 0.6));
      }
  }

  stepFoeShots(dt) {
    for (const shot of this.foeShots) {
      Object.assign(shot, pointFrom(shot, shot.angle, 270 * dt));
      const blocked = [...ARENA.pillars, ...this.rocks].some((block) => gap(block, shot) < block.r + shot.r);
      if (blocked || shot.until < this.time) shot.done = true;
      else if (gap(shot, this.hero) < this.hero.r + shot.r) {
        this.hurtHero(shot.damage);
        shot.done = true;
      } else if (shot.blind) {
        const struck = this.foes.find((foe) => foe !== shot.from && gap(foe, shot) < foe.r + shot.r);
        if (struck) { this.hurt(struck, shot.damage * 1.4); shot.done = true; }
      }
    }
    this.foeShots = this.foeShots.filter((shot) => !shot.done);
  }
}

function pushOut(body, block) {
  const overlap = body.r + block.r - gap(body, block);
  if (overlap <= 0) return false;
  Object.assign(body, pointFrom(body, angleTo(block, body), overlap));
  return true;
}
