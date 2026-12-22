const ARENA = {
  width: 1400, height: 1000,
  pillars: [{ x: 400, y: 300, r: 34 }, { x: 1000, y: 300, r: 34 }, { x: 400, y: 700, r: 34 }, { x: 1000, y: 700, r: 34 }],
};
const FOES = {
  hound: { r: 15, hp: 26, pace: 188, hit: 7, windup: 0.38, rest: 1.1, weight: 1, lunge: 95 },
  harpy: { r: 15, hp: 22, pace: 125, hit: 8, windup: 0.5, rest: 2, weight: 0.8, ranged: true },
  cyclops: { r: 28, hp: 95, pace: 95, hit: 18, windup: 0.7, rest: 1.4, weight: 1.9 },
};
const SWING = { reach: 78, damage: 5, width: 1 };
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
    this.marks = [];
    this.stats = { damage: 0, taken: 0, controlled: 0, moved: 0, reactions: 0, uses: { swing: 0, set: 0, rule: 0 } };
    this.hero = { x: 700, y: 500, r: 16, hp: 100, maxHp: 100, vx: 0, vy: 0, facing: 0, stride: 0, timers: {} };
    this.setPower(power);
  }

  setPower(power) {
    for (const foe of this.foes) foe.held = false;
    this.power = power;
    this.nature = NATURES[power.thingId];
    this.work = RULE_WORK[power.ruleId];
    Object.assign(this, { pieces: [], flights: [], links: [], charge: 0, breathUntil: 0, busyUntil: 0, reactsAt: 0, waiting: null, hint: null });
    this.nature.start(this);
  }

  get meter() { return this.nature.meter(this); }
  get stunned() { return this.has(this.hero, "stunned"); }
  isFlying(body) { return this.flights.some(({ mover }) => mover === body); }

  has(body, timer) { return (body.timers[timer] ?? -1) > this.time; }
  set(body, timer, seconds) { body.timers[timer] = Math.max(body.timers[timer] ?? 0, this.time + seconds); }
  clear(body, timer) { delete body.timers[timer]; }
  mark(mark) { this.marks.push({ ...mark, born: this.time }); }

  addPiece(kind, { x, y }, extra) {
    const piece = { kind, x, y, until: Infinity, ...extra };
    this.pieces.push(piece);
    return piece;
  }

  use(button, aim) {
    if (this.stunned || this.time < this.busyUntil || this.isFlying(this.hero) || this.over) return false;
    this.busyUntil = this.time + BUTTONS[button].wait;
    this.hero.facing = aim.angle;
    this.set(this.hero, "casting", 0.2);
    const worked = button === "set" ? this.nature.set(this, aim) : this[button](aim);
    if (worked) this.stats.uses[button]++;
    else this.hint = { text: this.nature.missing(this), at: this.time };
    return true;
  }

  swing(aim) {
    const { hero } = this;
    this.mark({ type: "swing", x: hero.x, y: hero.y, angle: aim.angle, r: SWING.reach, life: 0.18 });
    const struck = this.foes.filter((foe) => !foe.held && gap(foe, hero) < SWING.reach + foe.r
      && Math.cos(angleTo(hero, foe) - aim.angle) > Math.cos(SWING.width));
    for (const foe of struck) this.strike(foe, SWING.damage, { angle: aim.angle, shove: 22 });
    this.nature.struck(this, aim, struck);
    return true;
  }

  rule(aim) {
    if (!this.work(this, this.nature, aim)) return false;
    this.nature.paid?.(this);
    return true;
  }

  react(moment) {
    if (this.power.reactionId !== moment || this.time < this.reactsAt || this.stunned || this.isFlying(this.hero)) return;
    if (!this.work(this, this.nature, { angle: this.hero.facing, distance: 200 })) return;
    this.reactsAt = this.time + 2;
    this.stats.reactions++;
    this.mark({ type: "react", x: this.hero.x, y: this.hero.y, r: 70, life: 0.5 });
  }

  fly(mover, stops, { speed, r, damage, shove = 0, stun = 0, byRule = false, landed = () => {} }) {
    this.flights = this.flights.filter((flight) => flight.mover !== mover);
    const might = byRule ? this.power.reaction.might : 1;
    this.flights.push({ mover, stops: [...stops], speed, r, damage: damage * might, shove, stun, landed, hits: new Set([mover]), begun: this.time });
  }

  strike(foe, damage, { angle = angleTo(this.hero, foe), shove = 0, stun = 0 } = {}) {
    if (foe.dead) return;
    this.hurt(foe, damage);
    if (stun) this.set(foe, "stunned", stun);
    if (shove) this.shove(foe, angle, shove);
  }

  burst({ x, y }, r, damage, effects) {
    this.mark({ type: "burst", x, y, r, life: 0.35 });
    for (const foe of [...this.foes])
      if (!foe.held && gap(foe, { x, y }) < r + foe.r) this.strike(foe, damage, { angle: angleTo({ x, y }, foe), ...effects });
  }

  stunHero(seconds) {
    this.set(this.hero, "stunned", seconds);
    this.mark({ type: "backlash", x: this.hero.x, y: this.hero.y, r: 80, life: 0.5 });
  }

  shove(foe, angle, distance) {
    const speed = (distance * SLIDE) / foe.weight;
    foe.vx = Math.cos(angle) * speed;
    foe.vy = Math.sin(angle) * speed;
    foe.windup = 0;
  }

  hurt(foe, amount) {
    if (foe.dead) return;
    this.stats.damage += Math.min(amount, foe.hp);
    foe.hp -= amount;
    this.set(foe, "hurt", 0.12);
    if (amount >= 3) this.mark({ type: "number", x: foe.x, y: foe.y - foe.r - 14, text: Math.round(amount), life: 0.6 });
    if (foe.hp > 0) return;
    foe.dead = true;
    foe.held = false;
    this.pieces = this.pieces.filter((piece) => piece.foe !== foe);
    this.felled++;
    this.mark({ type: "fell", x: foe.x, y: foe.y, r: foe.r * 2.2, life: 0.45 });
    this.fallen = true;
  }

  hurtHero(amount) {
    if (this.over || this.isFlying(this.hero)) return;
    this.stats.taken += amount;
    this.set(this.hero, "hurt", 0.15);
    if (!this.unbeatable) this.hero.hp -= amount;
    if (this.hero.hp > 0) {
      this.hitNow = true;
      return;
    }
    this.hero.hp = 0;
    this.over = true;
  }

  addFoe(kind, x, y, extra = {}) {
    const foe = {
      ...FOES[kind], kind, x, y, vx: 0, vy: 0, maxHp: FOES[kind].hp, facing: 0, stride: 0, timers: {},
      held: false, windup: 0, restsUntil: this.time + 0.6 + this.random() * 0.8, dead: false, ...extra,
    };
    this.foes.push(foe);
    return foe;
  }

  startWave() {
    this.wave++;
    const kinds = Array(2 + Math.ceil(this.wave * 1.5)).fill("hound")
      .concat(Array(1 + Math.ceil(this.wave / 2)).fill("harpy"), Array(Math.floor(this.wave / 2)).fill("cyclops"));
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
    this.hitNow = this.fallen = false;
    this.stepHero(dt, input);
    this.nature.step(this, dt);
    this.stepFlights(dt);
    this.stepLinks();
    for (const foe of [...this.foes]) if (!foe.held) this.stepFoe(foe, dt);
    this.spreadOut();
    this.stepFoeShots(dt);
    if (this.fallen) this.react("fell");
    if (this.hitNow) this.react("hit");
    if (this.foes.filter((foe) => !foe.held && gap(foe, this.hero) < 115).length >= 3) this.react("crowd");
    this.foes = this.foes.filter((foe) => !foe.dead);
    this.pieces = this.pieces.filter((piece) => piece.until > this.time);
    this.links = this.links.filter((link) => link.until > this.time);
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

    if (!this.stunned && !this.isFlying(hero)) this.walk(dt, input);
  }

  walk(dt, input) {
    const { hero } = this;
    hero.x += input.x * 225 * dt;
    hero.y += input.y * 225 * dt;
    hero.stride += Math.hypot(input.x, input.y) * 225 * dt;
    if (!this.has(hero, "casting") && (input.x || input.y)) hero.facing = Math.atan2(input.y, input.x);
    Object.assign(hero, insideArena(hero, hero.r));
    for (const pillar of ARENA.pillars) pushOut(hero, pillar);
  }

  stepFlights(dt) {
    for (const flight of [...this.flights]) {
      const { mover, stops } = flight;
      let left = flight.speed * dt;
      while (left > 0 && stops.length) {
        const from = { x: mover.x, y: mover.y }, [stop] = stops;
        const part = Math.min(left, gap(from, stop));
        Object.assign(mover, pointFrom(from, angleTo(from, stop), part));
        left -= part;
        this.mark({ type: mover.kind === "bolt" ? "bolt" : "streak", from, to: { x: mover.x, y: mover.y }, life: mover.kind === "bolt" ? 0.35 : 0.16 });
        for (const foe of [...this.foes]) {
          if (flight.hits.has(foe) || foe.held || foe.dead || gapToLine(foe, from, mover) > foe.r + flight.r) continue;
          flight.hits.add(foe);
          this.strike(foe, flight.damage, { angle: angleTo(from, stop), shove: flight.shove, stun: flight.stun });
        }
        if (gap(mover, stop) < 3) stops.shift();
      }
      if (stops.length && this.time - flight.begun < 3) continue;
      this.flights = this.flights.filter((other) => other !== flight);
      for (const pillar of ARENA.pillars) if (mover === this.hero || mover.solid) pushOut(mover, pillar);
      flight.landed();
    }
  }

  stepLinks() {
    for (const { from, to } of this.links)
      for (const foe of [...this.foes]) {
        if (foe.held || foe.dead || this.has(foe, "zapped") || gapToLine(foe, from, to) > foe.r + 10) continue;
        this.set(foe, "zapped", 0.9);
        this.strike(foe, 16 * this.power.reaction.might, { stun: 0.7 });
      }
  }

  stepFoe(foe, dt) {
    if (foe.dead) return;
    const { hero } = this;
    const speed = Math.hypot(foe.vx, foe.vy);
    foe.x += foe.vx * dt;
    foe.y += foe.vy * dt;
    this.stats.moved += speed * dt;
    foe.vx *= Math.exp(-SLIDE * dt);
    foe.vy *= Math.exp(-SLIDE * dt);

    const helpless = this.has(foe, "stunned") || speed > 90 || this.isFlying(foe);
    if (helpless) this.stats.controlled += dt;
    else if (!foe.dummy) this.foeActs(foe, dt);
    Object.assign(foe, insideArena(foe, foe.r));
    for (const block of this.blocks) pushOut(foe, block);
    if (gap(foe, hero) < foe.r + hero.r && !this.isFlying(hero)) pushOut(foe, hero);
  }

  get blocks() { return [...ARENA.pillars, ...this.pieces.filter((piece) => piece.solid && !this.isFlying(piece))]; }

  foeActs(foe, dt) {
    const { hero } = this;
    const away = gap(foe, hero);
    const reach = foe.r + hero.r + 14 + (foe.lunge ?? 0) * 0.6;
    if (foe.windup > 0) {
      foe.windup -= dt;
      if (foe.windup <= 0) this.foeHits(foe);
      return;
    }
    foe.facing = angleTo(foe, hero);
    if (away > (foe.ranged ? 250 : reach - 6)) this.foeWalks(foe, foe.facing, foe.pace * dt);
    else if (foe.ranged && away < 170) this.foeWalks(foe, foe.facing + Math.PI, foe.pace * dt * 0.7);
    if (this.time >= foe.restsUntil && away < (foe.ranged ? 340 : reach)) foe.windup = foe.windupTime = FOES[foe.kind].windup;
  }

  foeWalks(foe, angle, distance) {
    const ahead = pointFrom(foe, angle, foe.r + 24);
    const block = this.blocks.find((block) => gap(ahead, block) < block.r + foe.r * 0.7);
    const turn = block ? (Math.sin(angleTo(foe, block) - angle) > 0 ? -1.1 : 1.1) : 0;
    Object.assign(foe, pointFrom(foe, angle + turn, distance));
    foe.stride += distance;
  }

  foeHits(foe) {
    const { hero } = this;
    const reach = foe.r + hero.r + 22;
    foe.restsUntil = this.time + foe.rest * (0.85 + this.random() * 0.3);
    if (foe.ranged) {
      this.foeShots.push({ x: foe.x, y: foe.y, angle: angleTo(foe, hero), r: 7, damage: foe.hit, from: foe, until: this.time + 2.4 });
      return;
    }
    if (foe.lunge) Object.assign(foe, pointFrom(foe, foe.facing, Math.min(foe.lunge, Math.max(0, gap(foe, hero) - foe.r - hero.r))));
    this.mark({ type: "slash", x: foe.x, y: foe.y, angle: foe.facing, r: reach, life: 0.18 });
    if (gap(foe, hero) < reach) this.hurtHero(foe.hit);
  }

  spreadOut() {
    for (let i = 0; i < this.foes.length; i++)
      for (let j = i + 1; j < this.foes.length; j++) {
        const a = this.foes[i], b = this.foes[j];
        const overlap = a.r + b.r - gap(a, b);
        if (overlap <= 0 || a.dead || b.dead || a.held || b.held) continue;
        const angle = gap(a, b) > 0.01 ? angleTo(a, b) : i;
        Object.assign(a, pointFrom(a, angle, (-overlap / 2) * 0.6));
        Object.assign(b, pointFrom(b, angle, (overlap / 2) * 0.6));
      }
  }

  stepFoeShots(dt) {
    for (const shot of this.foeShots) {
      Object.assign(shot, pointFrom(shot, shot.angle, 270 * dt));
      if (shot.until < this.time || this.links.some(({ from, to }) => gapToLine(shot, from, to) < 12) || this.blocks.some((block) => gap(block, shot) < block.r + shot.r)) shot.done = true;
      else if (gap(shot, this.hero) < this.hero.r + shot.r && !this.isFlying(this.hero)) {
        shot.done = true;
        if (!this.nature.meets?.(this, shot)) this.hurtHero(shot.damage);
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
