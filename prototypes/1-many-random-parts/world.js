const PACE = 36;
const BLOW_DAMAGE = 9;
const SHOCK_DAMAGE = 16;
const SHOCK_RADIUS = 3 * PACE;

const ARENA = {
  width: 1500, height: 1050,
  pond: { x: 1120, y: 760, rx: 215, ry: 135 },
  hill: { x: 1060, y: 270, r: 165 },
  grove: { x: 330, y: 290, r: 195 },
  walls: [
    { x: 600, y: 180, w: 34, h: 210 },
    { x: 420, y: 640, w: 230, h: 34 },
    { x: 830, y: 590, w: 34, h: 170 },
  ],
  things: [
    ["tree", 230, 220], ["tree", 420, 330], ["tree", 300, 420],
    ["boulder", 700, 700], ["boulder", 930, 440], ["boulder", 540, 480], ["boulder", 250, 830],
  ],
};

const KINDS = {
  hero: { label: "you", r: 17, hp: 100, pace: 215 },
  ally: { label: "an ally", r: 16, hp: 70, pace: 150, hit: 7 },
  hound: { label: "a hound", r: 15, hp: 28, pace: 165, hit: 6 },
  cyclops: { label: "a cyclops", r: 29, hp: 90, pace: 78, hit: 16 },
  harpy: { label: "a harpy", r: 15, hp: 26, pace: 120, hit: 7, ranged: true },
  tree: { label: "a tree", r: 22, hp: Infinity, pace: 0 },
  boulder: { label: "a boulder", r: 24, hp: Infinity, pace: 0 },
  stone: { label: "a standing stone", r: 15, hp: Infinity, pace: 0 },
};

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inPond = ({ x, y }) => ((x - ARENA.pond.x) / ARENA.pond.rx) ** 2 + ((y - ARENA.pond.y) / ARENA.pond.ry) ** 2 < 1;
const inCircle = (body, circle) => gap(body, circle) < circle.r;
const nearestTo = (origin, bodies) =>
  bodies.reduce((best, body) => (!best || gap(origin, body) < gap(origin, best) ? body : best), null);

function wallBetween(a, b) {
  for (let i = 1; i < 24; i++) {
    const x = a.x + ((b.x - a.x) * i) / 24;
    const y = a.y + ((b.y - a.y) * i) / 24;
    if (ARENA.walls.some((wall) => x > wall.x && x < wall.x + wall.w && y > wall.y && y < wall.y + wall.h)) return true;
  }
  return false;
}

const ARENA_SKILLS = ["convert", "wake", "chain", "invert"];

class World {
  constructor(power, skills = [], random = Math.random) {
    const { trigger, verb, target, property, law, lawProperty, twist, drawback } = power.blocks;
    const learned = (operation) => skills.filter((skill) => skill.operation === operation);
    Object.assign(this, { power, random, twist, drawback, law, lawProperty: lawProperty.id });
    this.properties = [property, ...learned("convert").map((skill) => skill.property)].map(({ id }) => id);
    this.triggers = [trigger, ...learned("wake").map((skill) => skill.trigger)].map(({ id }) => id);
    this.effects = [{ verb, target }, ...learned("chain")];
    this.inverted = learned("invert").length > 0;

    this.time = 0;
    this.wave = 0;
    this.felled = 0;
    this.uses = 0;
    this.streak = 0;
    this.lastUse = -99;
    this.readyAt = 0;
    this.hoard = 0;
    this.nextWaveAt = 0.8;
    this.over = false;
    this.caption = null;
    this.bodies = [];
    this.patches = [];
    this.links = [];
    this.seeds = [];
    this.shots = [];
    this.relics = [];
    this.marks = [];
    this.delayed = [];
    this.steps = [];

    this.hero = this.addBody("hero", "hero", 740, 480, this.aspectOf(2));
    this.hero.wasIn = false;
    this.allies = [
      this.addBody("ally", "ally", 640, 560, this.aspectOf(3)),
      this.addBody("ally", "ally", 700, 330, this.aspectOf(3)),
    ];
    for (const [kind, x, y] of ARENA.things) this.addBody(kind, "thing", x, y, this.aspectOf(3));
  }

  aspectOf(level) {
    return Object.fromEntries(this.properties.map((id) => [id, level]));
  }

  addBody(kind, team, x, y, base = {}) {
    const levels = Object.fromEntries(PROPERTIES.map(({ id }) => [id, base[id] ?? 0]));
    const body = {
      ...KINDS[kind], kind, team, x, y, base: { ...levels }, levels,
      maxHp: KINDS[kind].hp, vx: 0, vy: 0, moveX: 0, moveY: 0, facing: 0,
      timers: {}, sealed: {}, lasting: {}, armour: 0, dead: false, age: 0,
    };
    this.bodies.push(body);
    return body;
  }

  get foes() { return this.bodies.filter((body) => body.team === "foe" && !body.dead); }
  get things() { return this.bodies.filter((body) => body.team === "thing"); }
  get livingAllies() { return this.allies.filter((ally) => !ally.dead); }

  has(body, timer) { return (body.timers[timer] ?? -1) > this.time; }
  setTimer(body, timer, seconds) { body.timers[timer] = this.time + seconds; }
  isLaw(id, property = this.lawProperty) { return this.law.id === id && this.lawProperty === property; }
  limitFor(body, id) { return body === this.hero && this.isLaw("endless", id) ? 9 : 3; }

  felt(body, id) {
    const limit = this.limitFor(body, id);
    return clamp(body.levels[id] - body.base[id], -limit, limit);
  }

  radius(body) { return body.r * clamp(1 + 0.24 * this.felt(body, "size"), 0.4, 2.6); }

  paceOf(body) {
    if (this.has(body, "stunned") || this.has(body, "rooted")) return 0;
    const weight = this.felt(body, "weight");
    const cold = Math.min(0, this.felt(body, "heat"));
    let pace = body.pace * Math.max(0.25, 1 + 0.3 * this.felt(body, "speed"));
    pace *= weight > 0 ? Math.max(0.3, 1 - 0.2 * weight) : 1.1;
    pace *= 1 + 0.28 * cold;
    if (this.has(body, "slowed")) pace *= 0.5;
    if (this.has(body, "fleet")) pace *= 2;
    if (this.has(body, "furious")) pace *= 1.35;
    if (body.guarding) pace *= 0.45;
    return pace;
  }

  hitPower(body, amount) {
    return amount * Math.max(0.3, 1 + 0.25 * this.felt(body, "size") + 0.1 * this.felt(body, "weight"));
  }

  change(body, id, amount, source, echoed = false) {
    if (body.dead || Math.abs(amount) < 0.0001) return;
    if (body.ground) {
      this.addPatch(body.x, body.y, 70, id, amount, 6, source);
      return;
    }
    if (this.has({ timers: body.sealed }, id)) return;
    const isHero = body === this.hero;
    if (isHero && source !== this.hero) {
      if (this.isLaw("immovable", id)) return;
      if (this.isLaw("late", id) && !echoed) {
        this.delayed.push({ at: this.time + 5, run: () => this.change(body, id, amount, source, true) });
        return;
      }
    }
    const limit = this.limitFor(body, id);
    body.levels[id] = clamp(body.levels[id] + amount, body.base[id] - limit, body.base[id] + limit);
    if (source === this.hero && !isHero) {
      if (this.isLaw("lasting", id)) body.lasting[id] = true;
      if (this.isLaw("hidden", id) && body.team === "foe") this.setTimer(body, "bewildered", 2.5);
    }
    if (echoed) return;
    for (const link of this.links) {
      if (!link.properties.includes(id)) continue;
      if (link.body === body) this.change(this.hero, id, amount * 0.5, this.hero, true);
      if (isHero) this.change(link.body, id, amount, this.hero, true);
    }
    if (isHero && this.isLaw("kinship", id))
      for (const ally of this.livingAllies) if (gap(ally, body) < 4 * PACE) this.change(ally, id, amount, source, true);
  }

  push(body, angle, force) {
    if (body.ground || this.has(body, "unmovable") || this.has({ timers: body.sealed }, "weight")) return;
    const weight = this.felt(body, "weight");
    const scale = weight > 0 ? 1 / (1 + 0.3 * weight) : 1 - 0.35 * weight;
    body.vx += Math.cos(angle) * force * scale;
    body.vy += Math.sin(angle) * force * scale;
  }

  heal(body, amount) { if (!body.dead) body.hp = Math.min(body.maxHp, body.hp + amount); }

  damage(body, amount, source, isBlow = false) {
    if (body.dead || body.hp === Infinity || this.over) return;
    if (isBlow && this.has(body, "dashing")) return;
    amount *= 1 + 0.18 * Math.max(0, -this.felt(body, "shade"));
    if (body === this.hero && isBlow) {
      if (body.guarding) amount *= 0.3;
      if (body.debt) amount *= 2;
      if (body.blessed) { this.heal(body, amount); amount = 0; }
      body.debt = body.blessed = false;
    }
    const absorbed = Math.min(body.armour, amount);
    body.armour -= absorbed;
    body.hp -= amount - absorbed;
    if (isBlow || amount > 4) {
      this.setTimer(body, "hurt", 0.15);
      this.mark({ type: "number", x: body.x, y: body.y - this.radius(body) - 14, text: Math.round(amount), life: 0.7 });
    }
    if (body.hp <= 0) this.fell(body);
    if (!isBlow || !source || source.dead) return;
    if (body === this.hero) this.fire("struck", source);
    if (body.team === "ally" && source.team === "foe") this.fire("ally", source);
  }

  fell(body) {
    if (body === this.hero && this.riseAgain()) return;
    body.dead = true;
    body.hp = 0;
    this.links = this.links.filter((link) => link.body !== body);
    this.mark({ type: "burst", x: body.x, y: body.y, r: this.radius(body) * 2, life: 0.5 });
    if (body === this.hero) {
      this.over = true;
      return;
    }
    if (body.team === "ally") {
      body.returnsAt = this.time + 8;
      return;
    }
    this.felled++;
    if (this.law.id === "relic")
      this.relics.push({ x: body.x, y: body.y, level: Math.max(1.5, body.levels[this.lawProperty]) });
    if (gap(body, this.hero) < 6 * PACE) this.fire("fall", null);
  }

  riseAgain() {
    if (this.law.id !== "phoenix" || this.hero.rising) return false;
    this.hero.rising = true;
    const before = this.felled;
    const level = Math.max(1.5, this.hero.levels[this.lawProperty]);
    this.mark({ type: "burst", x: this.hero.x, y: this.hero.y, r: 200, property: this.lawProperty, life: 0.8 });
    for (const foe of this.foes) {
      if (gap(foe, this.hero) > 200) continue;
      this.change(foe, this.lawProperty, level, this.hero);
      this.damage(foe, 14 * level, this.hero);
    }
    this.hero.rising = false;
    if (this.felled === before) return false;
    this.hero.hp = this.hero.maxHp / 2;
    this.say("Your law: you rise again");
    return true;
  }

  mark(mark) { this.marks.push({ ...mark, born: this.time }); }
  say(text) { this.caption = { text, at: this.time }; }

  addPatch(x, y, r, id, level, life, maker) {
    this.patches.push({ x, y, r, id, level: clamp(level, -4, 4), born: this.time, until: this.time + life, maker });
    if (this.patches.length > 170) this.patches.shift();
  }

  groundUnderHero() {
    const levels = Object.fromEntries(PROPERTIES.map(({ id }) => [id, 0]));
    for (const patch of this.patches) if (inCircle(this.hero, patch)) levels[patch.id] = patch.level;
    return { ground: true, label: "the ground", x: this.hero.x, y: this.hero.y, levels, base: levels, timers: {}, sealed: {} };
  }

  findTargets(id, culprit) {
    const seesThrough = this.has(this.hero, "farsight") || (this.law.id === "walls" && this.properties.includes(this.lawProperty));
    const inSight = (body) => gap(body, this.hero) < 640 && (seesThrough || !wallBetween(this.hero, body));
    const foes = this.foes.filter(inSight);
    const nearest = nearestTo(this.hero, foes);
    const found = {
      culprit: () => [culprit && !culprit.dead ? culprit : nearest],
      near: () => [nearest],
      far: () => [foes.reduce((best, foe) => (!best || gap(foe, this.hero) > gap(best, this.hero) ? foe : best), null)],
      ring: () => foes.filter((foe) => gap(foe, this.hero) < 5 * PACE + this.radius(foe)),
      friend: () => [nearestTo(this.hero, this.livingAllies)],
      self: () => [this.hero],
      ground: () => [this.groundUnderHero()],
      thing: () => [nearestTo(this.hero, this.things.filter((thing) => thing.kind !== "stone" && inSight(thing)))],
    };
    return found[id]().filter(Boolean);
  }

  twistStrength() {
    const { id } = this.twist;
    const rested = this.time - this.lastUse;
    if (id === "alone" && this.livingAllies.some((ally) => gap(ally, this.hero) < 5 * PACE)) return { refusal: "an ally is too near" };
    if (id === "bare" && this.hero.guarding) return { refusal: "your shield is raised" };
    const strengths = {
      rest: () => 1 + Math.min(2, rested * 0.15),
      crowd: () => 1 + 0.2 * this.foes.filter((foe) => gap(foe, this.hero) < 640).length,
      third: () => ((this.uses + 1) % 3 === 0 ? 3 : 1),
      streak: () => 1 + 0.35 * Math.min(6, rested < 5 ? this.streak + 1 : 0),
      dark: () => (inCircle(this.hero, ARENA.grove) ? 2 : 0.5),
      high: () => (inCircle(this.hero, ARENA.hill) ? 2 : 1),
    };
    return { strength: strengths[id]?.() ?? 1 };
  }

  fire(triggerId, culprit, forced = false) {
    if (this.over || this.hero.dead) return;
    if (!forced && (!this.triggers.includes(triggerId) || this.time < this.readyAt)) return;
    const { strength, refusal } = this.twistStrength();
    this.readyAt = this.time + 0.5;
    if (refusal) {
      this.say(`Nothing happens: ${refusal}`);
      return;
    }
    const outcomes = this.effects.map(({ verb, target }) => ({ verb, bodies: this.findTargets(target.id, culprit) }))
      .filter(({ bodies }) => bodies.length > 0);
    if (outcomes.length === 0) {
      this.say("Nothing happens: no target in sight");
      return;
    }
    this.readyAt = this.time + (triggerId === "press" ? 2.5 : 1);
    this.streak = this.time - this.lastUse < 5 ? this.streak + 1 : 0;
    this.lastUse = this.time;
    this.uses++;
    this.mark({ type: "ring", x: this.hero.x, y: this.hero.y, r: 60, life: 0.7 });

    const sentences = outcomes.map(({ verb, bodies }) => {
      for (const body of bodies) {
        if (body !== this.hero) this.mark({ type: "beam", from: this.hero, to: body, property: this.properties[0], life: 0.8 });
        for (const id of this.properties) VERB_ACTIONS[verb.id].act(this, body, id, strength);
        this.shock(body, strength);
      }
      const who = bodies.length > 1 ? `${bodies.length} foes` : bodies[0] === this.hero ? "yourself" : bodies[0].label;
      return VERB_ACTIONS[verb.id].tell(this.propertyNames(), who);
    });
    this.payDrawback();
    const times = Math.abs(strength - 1) > 0.05 ? ` (${strength.toFixed(1)} times strength)` : "";
    this.say(sentences.join(", then ") + times);
  }

  shock(origin, strength) {
    this.mark({ type: "burst", x: origin.x, y: origin.y, r: SHOCK_RADIUS, property: this.properties[0], life: 0.5 });
    for (const foe of this.foes)
      if (gap(foe, origin) < SHOCK_RADIUS + this.radius(foe)) this.damage(foe, SHOCK_DAMAGE * Math.min(3, strength), this.hero);
  }

  propertyNames() {
    return this.properties.map((id) => PROPERTIES.find((property) => property.id === id).noun).join(" and ");
  }

  payDrawback() {
    const [cost, gift] = DRAWBACK_ACTIONS[this.drawback.id];
    (this.inverted ? gift : cost)(this, this.hero);
  }

  step(dt, input) {
    if (this.over) return;
    this.time += dt;
    this.moveHero(dt, input);
    for (const body of this.bodies) {
      body.age += dt;
      if (body.team === "foe" && !body.dead) this.think(body, dt);
      if (body.team === "ally") this.thinkAlly(body, dt);
    }
    this.moveBodies(dt);
    this.collide();
    for (const body of this.bodies) if (!body.dead) this.sufferElements(body, dt);
    this.runGround(dt);
    this.runTimed();
    this.runShots(dt);
    this.runLaw(dt);
    this.watchHero();
    this.runWaves();
    this.marks = this.marks.filter((mark) => this.time - mark.born < mark.life);
    this.bodies = this.bodies.filter((body) => !(body.dead && body.team === "foe") && !(body.expires < this.time));
  }

  moveHero(dt, input) {
    const { hero } = this;
    const length = Math.hypot(input.x, input.y);
    hero.guarding = Boolean(input.guard) && !this.has(hero, "dashing");
    hero.moveX = length > 0.1 ? input.x / Math.max(1, length) : 0;
    hero.moveY = length > 0.1 ? input.y / Math.max(1, length) : 0;
    if (length > 0.1) hero.facing = Math.atan2(input.y, input.x);

    if (input.dash && !this.has(hero, "dashWait") && !this.has(hero, "nodash") && this.paceOf(hero) > 0) {
      this.setTimer(hero, "dashing", 0.18);
      this.setTimer(hero, "dashWait", 0.9);
      if (hero.ghostly) this.setTimer(hero, "ghost", 0.35);
      hero.ghostly = false;
      this.fire("dash", null);
    }
    if (input.power) this.fire("press", null);
    if (input.show) this.fire("press", nearestTo(hero, this.foes), true);
    if (input.strike && !this.has(hero, "strikeWait") && !hero.guarding) this.strike();
  }

  strike() {
    const { hero } = this;
    if (this.has(hero, "disarmed")) return;
    this.setTimer(hero, "strikeWait", 0.36);
    this.setTimer(hero, "striking", 0.16);
    const reach = this.radius(hero) + 58;
    const close = nearestTo(hero, this.foes);
    if (close && gap(close, hero) < reach + this.radius(close) + 50) hero.facing = Math.atan2(close.y - hero.y, close.x - hero.x);
    if (hero.relic) {
      this.shots.push({ x: hero.x, y: hero.y, vx: Math.cos(hero.facing) * 520, vy: Math.sin(hero.facing) * 520, by: hero, relic: hero.relic, until: this.time + 1.3 });
      hero.relic = null;
      return;
    }
    const struck = this.foes.filter((foe) => {
      const turn = Math.atan2(foe.y - hero.y, foe.x - hero.x) - hero.facing;
      return gap(foe, hero) < reach + this.radius(foe) && Math.cos(turn) > 0.3;
    });
    for (const foe of struck) {
      for (const { id } of PROPERTIES) if (this.felt(hero, id) >= 1) this.change(foe, id, 1, hero);
      this.push(foe, hero.facing, 150);
      this.damage(foe, this.hitPower(hero, BLOW_DAMAGE), hero, true);
    }
    if (struck.length === 0) return;
    if (this.hoard > 0) this.spendHoard(struck[0]);
    this.fire("blow", struck[0]);
  }

  spendHoard(foe) {
    const amount = this.hoard;
    this.hoard = 0;
    for (const id of this.properties) this.change(foe, id, amount, this.hero);
    this.push(foe, this.hero.facing, 160 * amount);
    this.mark({ type: "burst", x: foe.x, y: foe.y, r: 50 + 14 * amount, property: this.properties[0], life: 0.6 });
    this.damage(foe, 8 * amount, this.hero);
    this.say(`You let go of all the ${this.propertyNames()} you hoarded`);
  }

  canSee(watcher, prey) {
    const sight = this.felt(watcher, "shade") >= 1 ? 90 : 800;
    const hidden = this.felt(prey, "shade") >= 1;
    return gap(watcher, prey) < (hidden ? 75 : sight);
  }

  choosePrey(foe) {
    if (this.has(foe, "bewildered")) {
      const other = nearestTo(foe, this.foes.filter((candidate) => candidate !== foe));
      if (other) return other;
    }
    if (this.has(foe, "furious")) return this.hero;
    const prey = [this.hero, ...this.livingAllies]
      .filter((body) => this.canSee(foe, body) && !(body === this.hero && this.has(foe, "forgetful")));
    const lure = (body) => gap(foe, body) + 160 * Math.min(0, this.felt(body, "shade"));
    return prey.reduce((best, body) => (!best || lure(body) < lure(best) ? body : best), null);
  }

  think(foe, dt) {
    if (this.has(foe, "stunned")) { foe.windup = 0; foe.moveX = foe.moveY = 0; return; }
    if (this.has({ timers: foe.sealed }, "speed")) return;
    const prey = this.choosePrey(foe);
    if (!prey) {
      foe.moveX = Math.cos(foe.age * 0.9 + foe.r) * 0.4;
      foe.moveY = Math.sin(foe.age * 0.9 + foe.r) * 0.4;
      foe.windup = 0;
      return;
    }
    this.fight(foe, prey, dt, foe.ranged ? 250 : this.radius(foe) + this.radius(prey) + 12, foe.ranged ? 1.6 : 0.8);
  }

  thinkAlly(ally, dt) {
    if (ally.dead) {
      if (this.time > ally.returnsAt) Object.assign(ally, { dead: false, hp: ally.maxHp, x: 740, y: 480, levels: { ...ally.base }, timers: {} });
      return;
    }
    const foe = nearestTo(ally, this.foes);
    if (foe) this.fight(ally, foe, dt, this.radius(ally) + this.radius(foe) + 14, 0.9);
    else ally.moveX = ally.moveY = 0;
  }

  fight(body, prey, dt, range, rest) {
    const distance = gap(body, prey);
    body.facing = Math.atan2(prey.y - body.y, prey.x - body.x);
    if (body.windup > 0) {
      body.moveX = body.moveY = 0;
      body.windup -= dt * (1 + 0.15 * this.felt(body, "speed"));
      if (body.windup <= 0) this.landHit(body, prey, distance, range);
      return;
    }
    const inRange = distance < range && (!body.ranged || !wallBetween(body, prey));
    if (inRange) {
      body.moveX = body.moveY = 0;
      if (!this.has(body, "resting")) {
        body.windup = 0.45;
        this.setTimer(body, "resting", 0.45 + rest);
      }
      return;
    }
    const heading = body.facing + (this.has(body, "blocked") ? 1.25 * (body.r % 2 ? 1 : -1) : 0);
    body.moveX = Math.cos(heading);
    body.moveY = Math.sin(heading);
  }

  landHit(body, prey, distance, range) {
    if (body.ranged) {
      this.shots.push({ x: body.x, y: body.y, vx: Math.cos(body.facing) * 290, vy: Math.sin(body.facing) * 290, by: body, until: this.time + 2 });
      return;
    }
    this.setTimer(body, "striking", 0.15);
    if (distance < range + 22) this.wound(body, prey);
  }

  wound(attacker, prey) {
    if (this.has(prey, "dashing")) return;
    if (attacker.aspect && !this.has({ timers: attacker.sealed }, attacker.aspect)) this.change(prey, attacker.aspect, 1.2, attacker);
    this.push(prey, attacker.facing, 90);
    this.damage(prey, this.hitPower(attacker, attacker.hit), attacker, true);
  }

  moveBodies(dt) {
    const calm = Math.exp(-3.6 * dt);
    for (const body of this.bodies) {
      if (body.dead || body.kind === "stone") continue;
      const dashing = this.has(body, "dashing");
      const pace = dashing ? 720 : this.paceOf(body);
      const moveX = dashing ? Math.cos(body.facing) : body.moveX;
      const moveY = dashing ? Math.sin(body.facing) : body.moveY;
      body.x += (moveX * pace + body.vx) * dt;
      body.y += (moveY * pace + body.vy) * dt;
      body.stride = (body.stride ?? 0) + Math.hypot(moveX, moveY) * pace * dt;
      body.vx = clamp(body.vx * calm, -1300, 1300);
      body.vy = clamp(body.vy * calm, -1300, 1300);
    }
  }

  crash(body) {
    const force = Math.hypot(body.vx, body.vy);
    if (force > 260 && !this.has(body, "bumped")) {
      this.setTimer(body, "bumped", 0.4);
      if (body !== this.hero) this.damage(body, (force - 200) * 0.045, this.hero);
    }
  }

  collide() {
    const bodies = this.bodies.filter((body) => !body.dead);
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) this.bump(bodies[i], bodies[j]);
    for (const body of bodies) {
      const r = this.radius(body);
      if (body.x < r || body.x > ARENA.width - r) { this.crash(body); body.vx *= -0.4; }
      if (body.y < r || body.y > ARENA.height - r) { this.crash(body); body.vy *= -0.4; }
      body.x = clamp(body.x, r, ARENA.width - r);
      body.y = clamp(body.y, r, ARENA.height - r);
      if (this.has(body, "ghost")) continue;
      for (const wall of ARENA.walls) this.leaveWall(body, r, wall);
    }
  }

  leaveWall(body, r, wall) {
    const nearX = clamp(body.x, wall.x, wall.x + wall.w);
    const nearY = clamp(body.y, wall.y, wall.y + wall.h);
    const distance = Math.hypot(body.x - nearX, body.y - nearY);
    if (distance >= r) return;
    this.crash(body);
    this.setTimer(body, "blocked", 0.5);
    if (distance < 0.01) {
      if (wall.w < wall.h) body.x = body.x < wall.x + wall.w / 2 ? wall.x - r : wall.x + wall.w + r;
      else body.y = body.y < wall.y + wall.h / 2 ? wall.y - r : wall.y + wall.h + r;
      return;
    }
    body.x = nearX + ((body.x - nearX) / distance) * r;
    body.y = nearY + ((body.y - nearY) / distance) * r;
    body.vx *= 0.5;
    body.vy *= 0.5;
  }

  bump(a, b) {
    const reach = this.radius(a) + this.radius(b);
    const distance = gap(a, b) || 0.01;
    if (distance >= reach || (a === this.hero && this.has(a, "dashing"))) return;
    const share = a.pace === 0 ? 0 : b.pace === 0 ? 1 : 0.5;
    const overlap = reach - distance;
    const x = (a.x - b.x) / distance;
    const y = (a.y - b.y) / distance;
    a.x += x * overlap * share; a.y += y * overlap * share;
    b.x -= x * overlap * (1 - share); b.y -= y * overlap * (1 - share);

    for (const [mover, other] of [[a, b], [b, a]]) {
      const rush = this.felt(mover, "speed") >= 1 ? 110 * this.felt(mover, "speed") : 0;
      const force = Math.hypot(mover.vx, mover.vy) + rush;
      if (force < 220 || mover.team === other.team || this.has(other, "bumped") || other === this.hero) continue;
      if (mover.team !== "foe" && other.team === "ally") continue;
      this.setTimer(other, "bumped", 0.5);
      this.push(other, Math.atan2(other.y - mover.y, other.x - mover.x), force * 0.5);
      this.damage(other, force * 0.04, this.hero);
    }
  }

  sufferElements(body, dt) {
    const feasting = body === this.hero && this.law.id === "feast" && this.felt(body, this.lawProperty) > 0.3;
    if (feasting) this.heal(body, 3 * this.felt(body, this.lawProperty) * dt);
    const spared = (id) => feasting && this.lawProperty === id;
    const wet = inPond(body);
    const heat = this.felt(body, "heat");
    const weight = this.felt(body, "weight");
    if (heat > 0.4 && !spared("heat")) this.damage(body, heat * (body === this.hero ? 1.2 : 4) * dt, null);
    if (wet && weight >= 1 && !spared("weight")) this.damage(body, weight * 5 * dt, null);
    if (this.felt(body, "charge") >= 0.9 && !this.has(body, "arcWait")) this.arc(body, wet);
    if (body === this.hero) this.heal(body, 1.6 * dt);

    for (const { id } of PROPERTIES) {
      if (this.has({ timers: body.sealed }, id) || body.lasting[id] || this.has(body, `held-${id}`)) continue;
      const rate = (id === "heat" && wet ? 2 : 0.35) * dt;
      const off = body.levels[id] - body.base[id];
      body.levels[id] -= clamp(off, -rate, rate);
    }
  }

  arc(body, wet) {
    this.setTimer(body, "arcWait", 0.9);
    const charge = this.felt(body, "charge");
    const taker = nearestTo(body, this.bodies.filter((other) =>
      other !== body && !other.dead && other.team !== "thing" && other !== this.hero && other.team !== "ally" &&
      this.felt(other, "charge") < charge && gap(body, other) < (wet ? 300 : 150)));
    if (body.team === "foe") {
      this.setTimer(body, "stunned", 0.35);
      this.damage(body, 3 * charge, null);
    }
    if (!taker) return;
    this.mark({ type: "beam", from: body, to: taker, property: "charge", life: 0.3 });
    this.setTimer(taker, "stunned", 0.4);
    this.change(taker, "charge", 1, null);
    this.change(body, "charge", -1, null);
    this.damage(taker, 4 * charge, null);
  }

  runGround(dt) {
    this.patches = this.patches.filter((patch) => patch.until > this.time);
    for (const body of this.bodies) {
      if (body.dead || body.team === "thing") continue;
      const strongest = {};
      for (const patch of this.patches) {
        if (body === this.hero && patch.maker === body && this.time - patch.born < 0.8) continue;
        if (!inCircle(body, patch)) continue;
        if (Math.abs(patch.level) > Math.abs(strongest[patch.id]?.level ?? 0)) strongest[patch.id] = patch;
      }
      for (const patch of Object.values(strongest)) {
        const already = this.felt(body, patch.id) * Math.sign(patch.level);
        if (already >= Math.abs(patch.level)) continue;
        this.change(body, patch.id, Math.sign(patch.level) * (body === this.hero ? 1.2 : 2.6) * dt, patch.maker);
      }
    }
    for (const stone of this.bodies) {
      if (stone.kind !== "stone" || this.has(stone, "pourWait")) continue;
      this.setTimer(stone, "pourWait", 0.8);
      this.mark({ type: "burst", x: stone.x, y: stone.y, r: 4 * PACE, property: stone.pours, life: 0.6 });
      for (const body of this.bodies) {
        if (body.team === "thing" || gap(body, stone) > 4 * PACE + this.radius(body)) continue;
        this.change(body, stone.pours, stone.level * (body === this.hero ? 0.15 : 0.45), this.hero);
      }
    }
    for (const body of [...this.bodies]) {
      if (!this.has(body, "trailing") || body.dead || this.has(body, "stepWait")) continue;
      this.setTimer(body, "stepWait", 0.13);
      for (const id of this.properties) this.addPatch(body.x, body.y, 24, id, body.trailLevel, 6, this.hero);
    }
  }

  runTimed() {
    const due = (list) => list.filter((item) => item.at <= this.time);
    const delayed = due(this.delayed);
    this.delayed = this.delayed.filter((item) => item.at > this.time);
    for (const item of delayed) item.run();

    const ripe = due(this.seeds);
    this.seeds = this.seeds.filter((seed) => seed.at > this.time);
    for (const seed of ripe) this.burst(seed);
    this.links = this.links.filter((link) => link.until > this.time);
  }

  burst({ body, id, level }) {
    this.mark({ type: "burst", x: body.x, y: body.y, r: 120, property: id, life: 0.6 });
    for (const other of this.bodies) {
      if (other.dead || other.team === "hero" || other.team === "ally" || gap(other, body) > 120 + this.radius(other)) continue;
      this.change(other, id, level, this.hero);
      if (other !== body) this.push(other, Math.atan2(other.y - body.y, other.x - body.x), 130 * level);
      this.damage(other, 6 * level, this.hero);
    }
  }

  runShots(dt) {
    this.shots = this.shots.filter((shot) => {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      if (shot.until < this.time || wallBetween({ x: shot.x - 1, y: shot.y - 1 }, { x: shot.x + 1, y: shot.y + 1 })) return false;
      const prey = this.bodies.find((body) => !body.dead && body !== shot.by && gap(body, shot) < this.radius(body) + 7 &&
        (shot.relic ? body.team === "foe" : body.team !== "foe" || this.has(shot.by, "bewildered")));
      if (!prey) return true;
      if (shot.relic) {
        this.change(prey, this.lawProperty, shot.relic, this.hero);
        this.damage(prey, 9 * shot.relic, this.hero);
        this.say("Your law: the relic strikes");
      } else if (prey.team !== "thing") {
        shot.by.facing = Math.atan2(shot.vy, shot.vx);
        this.wound(shot.by, prey);
      }
      return false;
    });
  }

  runLaw() {
    const { hero, lawProperty } = this;
    if (this.has(hero, "lawWait")) return;
    this.setTimer(hero, "lawWait", 0.35);
    if (this.law.id === "soil") this.addPatch(hero.x, hero.y, 34, lawProperty, Math.max(1, hero.levels[lawProperty] * 0.7), 4, hero);
    if (this.law.id === "relic" && !hero.relic) {
      const found = this.relics.find((relic) => gap(relic, hero) < 34);
      if (found) {
        hero.relic = found.level;
        this.relics.splice(this.relics.indexOf(found), 1);
        this.say("Your law: you hold a relic. Strike to throw it");
      }
    }
    if (this.law.id === "backward") {
      const near = this.foes.filter((foe) => gap(foe, hero) < 6 * PACE).sort((a, b) => a.levels[lawProperty] - b.levels[lawProperty]);
      if (near.length < 2) return;
      this.change(near[0], lawProperty, -0.5, hero);
      this.change(near.at(-1), lawProperty, 0.5, hero);
      this.mark({ type: "beam", from: near[0], to: near.at(-1), property: lawProperty, life: 0.3 });
    }
  }

  watchHero() {
    const { hero } = this;
    const moving = Math.hypot(hero.moveX, hero.moveY) > 0.1 || this.has(hero, "dashing");
    if (moving) this.stillSince = this.time;
    this.stillFor = this.time - (this.stillSince ?? 0);
    if (this.stillFor >= 2) {
      this.fire("still", null);
      this.stillSince = this.time;
    }
    const wet = inPond(hero);
    if (wet && !hero.wasIn) this.fire("water", null);
    hero.wasIn = wet;

    const weak = hero.hp < hero.maxHp / 2;
    if (weak && !hero.wasWeak) this.fire("low", null);
    hero.wasWeak = weak;

    if (!this.triggers.includes("path")) return;
    if (moving && this.steps.some((step) => this.time - step.at > 1.2 && gap(step, hero) < 13) && this.time >= this.readyAt) {
      this.fire("path", null);
      this.steps = [];
    }
    if (moving && this.time - (this.steps.at(-1)?.at ?? -1) > 0.05) this.steps.push({ x: hero.x, y: hero.y, at: this.time });
    this.steps = this.steps.filter((step) => this.time - step.at < 7);
  }

  runWaves() {
    if (this.foes.length > 0) {
      this.nextWaveAt = this.time + 1.8;
      return;
    }
    if (this.time < this.nextWaveAt) return;
    this.wave++;
    const opening = ["hound", "hound", "cyclops", "harpy"];
    const count = Math.min(9, 3 + this.wave);
    for (let i = 0; i < count; i++) {
      const kind = this.wave === 1 ? opening[i] : pick(["hound", "hound", "hound", "harpy", "harpy", "cyclops"], this.random);
      const angle = this.random() * Math.PI * 2;
      const x = clamp(750 + Math.cos(angle) * 900, 40, ARENA.width - 40);
      const y = clamp(525 + Math.sin(angle) * 700, 40, ARENA.height - 40);
      const aspect = this.random() < 0.75 ? this.properties[0] : pick(PROPERTIES, this.random).id;
      const foe = this.addBody(kind, "foe", x, y, { [aspect]: 3 });
      foe.aspect = aspect;
    }
  }
}

const VERB_ACTIONS = {
  trade: {
    tell: (p, who) => `You trade ${p} with ${who}`,
    act(world, body, id, strength) {
      const difference = body.levels[id] - world.hero.levels[id];
      world.change(world.hero, id, difference * 0.6, world.hero, true);
      world.change(body, id, -difference * strength, world.hero, true);
    },
  },
  hoard: {
    tell: (p, who) => `You draw ${p} out of ${who}. Your next blow lets it go`,
    act(world, body, id, strength) {
      world.change(body, id, -2 * strength, world.hero);
      world.hoard = Math.min(10, world.hoard + (2 * strength) / world.properties.length);
    },
  },
  bind: {
    tell: (p, who) => `You bind yourself to ${who}. Changes in ${p} hit you both`,
    act(world, body, id, strength) {
      world.links = world.links.filter((link) => link.body !== body || !link.properties.includes(id));
      world.links.push({ body, properties: [id], until: world.time + 6 });
      world.change(body, id, strength, world.hero);
    },
  },
  hurl: {
    tell: (p, who) => `You hurl ${who}. More ${p} means farther`,
    act(world, body, id, strength) {
      const angle = body === world.hero ? body.facing : Math.atan2(body.y - world.hero.y, body.x - world.hero.x);
      world.push(body, angle, (420 + 170 * Math.max(0, body.levels[id])) * strength);
    },
  },
  drag: {
    tell: (p, who) => `You drag ${who} in. Less ${p} means harder`,
    act(world, body, id, strength) {
      const pull = 1.6 + 0.6 * clamp(3 - body.levels[id], 0, 5);
      const distance = Math.max(0, gap(body, world.hero) - 50);
      world.push(body, Math.atan2(world.hero.y - body.y, world.hero.x - body.x), Math.min(1200, distance * pull * strength));
    },
  },
  mirror: {
    tell: (p, who) => `You take on the ${p} of ${who}`,
    act(world, body, id, strength) {
      const { hero } = world;
      const difference = Math.max(-1, body.levels[id] - hero.base[id]) * strength;
      world.change(hero, id, hero.base[id] + difference - hero.levels[id], hero);
      world.setTimer(hero, `held-${id}`, 8);
    },
  },
  bury: {
    tell: (p, who) => `You bury ${p} in ${who}. It bursts in three seconds`,
    act: (world, body, id, strength) => world.seeds.push({ body, id, level: 2 * strength, at: world.time + 3 }),
  },
  leap: {
    tell: (p, who) => `Your ${p} leaps from ${who} to everything close by`,
    act(world, body, id, strength) {
      const origin = body.team === "foe" ? [body] : [];
      const reached = [...world.foes, ...world.things].filter((other) => other !== body && gap(other, body) < 4 * PACE + world.radius(other));
      for (const other of [...origin, ...reached]) {
        world.change(other, id, 2 * strength, world.hero);
        world.damage(other, 4 * strength, world.hero);
        if (other !== body) world.mark({ type: "beam", from: body, to: other, property: id, life: 0.6 });
      }
      world.mark({ type: "burst", x: body.x, y: body.y, r: 4 * PACE, property: id, life: 0.6 });
    },
  },
  raise: {
    tell: (p, who) => `You raise a stone by ${who}. It pours out ${p}`,
    act(world, body, id, strength) {
      const stones = world.things.filter((thing) => thing.kind === "stone");
      if (stones.length > 3) stones[0].expires = 0;
      const side = body.ground ? 0 : world.radius(body) + 24;
      const stone = world.addBody("stone", "thing", clamp(body.x + side, 20, ARENA.width - 20), body.y - 6);
      Object.assign(stone, { pours: id, level: 2 * strength, expires: world.time + 10 });
    },
  },
  reverse: {
    tell: (p, who) => `You turn the ${p} of ${who} upside down`,
    act(world, body, id, strength) {
      const { hero } = world;
      if (body.team === "hero" || body.team === "ally") {
        const felt = world.felt(body, id);
        world.change(body, id, Math.abs(felt) < 0.5 ? strength : -2 * felt, hero, true);
        return;
      }
      const level = body.levels[id];
      if (body.ground) for (const patch of world.patches) if (patch.id === id && inCircle(hero, patch)) patch.level *= -1;
      world.change(body, id, Math.abs(level) < 0.5 ? -2 * strength : -2 * level * strength, hero);
    },
  },
  seal: {
    tell: (p, who) => `You seal the ${p} of ${who} for five seconds`,
    act(world, body, id) {
      if (body.ground) for (const patch of world.patches) if (patch.id === id && inCircle(world.hero, patch)) patch.until += 5;
      body.sealed[id] = world.time + 5;
    },
  },
  trail: {
    tell: (p, who) => (who === "yourself" ? `You leave a trail of ${p}` : `You make ${who} leave a trail of ${p}`),
    act(world, body, id, strength) {
      world.setTimer(body, "trailing", 6);
      body.trailLevel = 2 * strength;
    },
  },
};

const DRAWBACK_ACTIONS = {
  slow: [(world, hero) => world.setTimer(hero, "slowed", 3), (world, hero) => world.setTimer(hero, "fleet", 3)],
  blood: [(world, hero) => { hero.hp = Math.max(1, hero.hp - 10); }, (world, hero) => world.heal(hero, 10)],
  nodash: [(world, hero) => world.setTimer(hero, "nodash", 4), (world, hero) => { hero.ghostly = true; }],
  brand: [
    (world) => world.foes.forEach((foe) => world.setTimer(foe, "furious", 4)),
    (world) => world.foes.forEach((foe) => world.setTimer(foe, "forgetful", 2.5)),
  ],
  spill: [
    (world, hero) => world.properties.forEach((id) => world.change(hero, id, 1, hero)),
    (world, hero) => { hero.armour = Math.min(40, hero.armour + 10); },
  ],
  kin: [
    (world, hero) => { const ally = nearestTo(hero, world.livingAllies); if (ally) world.damage(ally, 8, null); },
    (world, hero) => { const ally = nearestTo(hero, world.livingAllies); if (ally) world.heal(ally, 8); },
  ],
  disarm: [
    (world, hero) => world.setTimer(hero, "disarmed", 2.5),
    (world, hero) => {
      world.mark({ type: "burst", x: hero.x, y: hero.y, r: 160, life: 0.5 });
      world.foes.filter((foe) => gap(foe, hero) < 160).forEach((foe) => world.damage(foe, 12, hero));
    },
  ],
  blind: [(world, hero) => world.setTimer(hero, "blinded", 5), (world, hero) => world.setTimer(hero, "farsight", 5)],
  root: [(world, hero) => world.setTimer(hero, "rooted", 1), (world, hero) => world.setTimer(hero, "unmovable", 1)],
  debt: [(world, hero) => { hero.debt = true; }, (world, hero) => { hero.blessed = true; }],
};
