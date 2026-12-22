const BLAST = { reach: 280, shove: 520, slow: 0.9 };
const HOVER = { hero: 2.5, foe: 1 };

class Trip extends Land {
  constructor(power, { earned = 0, trip = "fort", place = TRIPS[trip][0], ...options } = {}) {
    super(power, { ...options, waves: false, place });
    Object.assign(this, { tripId: trip, slowFor: 0, stage: 0, wave: 0, cleared: false, won: false, nextWaveAt: 1 });
    this.earned = earned;
    for (const hero of this.heroes) this.setPower(hero, hero.power);
    this.furnish();
  }

  get places() { return this.ownPlaces ?? TRIPS[this.tripId]; }
  set places(places) { this.ownPlaces = places; }

  addPlayer(power, extra) { return super.addPlayer(power, { earned: 0, news: [], picks: [], ...extra }); }

  get nudged() { return (this.nudges ??= new WeakMap()); }
  get words() { return (this.saidAt ??= new WeakMap()); }

  get earned() { return this.hero.earned ?? 0; }
  set earned(earned) { this.hero.earned = earned; }
  get news() { return this.hero.news ?? []; }
  get told() { return this.hero.told; }
  get rank() { return this.rankOf(this.hero); }
  get limitNow() { return this.limitOf(this.hero); }
  get mayChoose() { return this.mayPick(this.hero); }
  get canLeave() { return this.mayGo(this.hero); }

  rankOf(hero) { return Math.floor(levelAt(hero?.earned ?? this.hero?.earned ?? 0) + 1e-9); }
  mayPick(hero) { return this.cleared && !this.won && Boolean(this.fightBonus) && this.rankOf(hero) >= GROWTH.fork; }
  mayGo(hero) { return this.cleared && !this.won && !(this.mayPick(hero) && !hero.power.fork); }

  earn(foe) {
    if (foe.dummy || !WORTH[foe.kind]) return;
    this.gain(WORTH[foe.kind]);
  }

  steady(foe, impulse) { return Boolean(FOES[foe.kind]?.steady?.(foe, impulse)); }

  setPlace(place) {
    super.setPlace(place);
    if (place.thin) this.place.thin = [...place.thin];
    this.broken = [];
  }

  mastered(part, hero = this.acting ?? this.hero) { return this.rankOf(hero) >= PARTS.indexOf(part) + 2; }

  mightOf(hero) { return GROWTH.might ** (this.rankOf(hero) - 1); }

  strengthOf(cause, hero) {
    if (this.isFlat) return 1;
    return choicesOf(hero, "strength").reduce((might, choice) => might * choice.strength(this, hero), this.mightOf(hero) * (cause === "hit" ? GROWTH.hit : 1));
  }

  flatly(act) {
    this.isFlat = true;
    act();
    this.isFlat = false;
  }

  limitOf(hero) { return this.mastered("law", hero) ? LIMIT : NEW_LIMIT; }

  gain(amount) {
    for (const hero of this.players) {
      const before = this.rankOf(hero);
      hero.earned = (hero.earned ?? 0) + amount;
      for (let level = before + 1; level <= this.rankOf(hero); level++) this.levelUp(hero, level);
    }
    if (this.ally) this.ally.limit = this.limitOf(this.ally);
  }

  levelUp(hero, level) {
    const text = gainAt(level, hero.power);
    hero.limit = this.limitOf(hero);
    this.mark({ type: "burst", x: hero.x, y: hero.y, r: BLAST.reach, life: 0.8 });
    this.as(hero, () => {
      for (const foe of this.foes) if (!foe.dummy && !foe.gone && gap(foe, hero) < BLAST.reach) this.push(foe, angleTo(hero, foe), BLAST.shove * Math.sqrt(foe.mass), true);
    });
    this.jolt = 14;
    this.slowFor = BLAST.slow;
    hero.news = [...(hero.news ?? []), text];
    hero.told = { title: `Level ${level}`, text, until: this.time + 3.5 };
  }

  step(dt, input) {
    stepDrums(this, dt);
    super.step(dt, input);
    if (this.over || this.done) return;
    stepRocks(this);
    this.stepPillars();
    this.dropHoverers(dt);
    if (this.won) this.done = this.time > this.homeAt;
    else if (this.cleared) this.stepPause();
    else this.stepFight();
  }

  dropHoverers(dt) {
    for (const body of this.bodies) {
      if (body.kind === "shot" || body.kind === "rock" || body.under) continue;
      body.hovered = this.overPit(body) ? (body.hovered ?? 0) + dt : 0;
      if (body.hovered < (body.isFoe ? HOVER.foe : HOVER.hero)) continue;
      for (const law of Object.keys(body.dials)) this.restore(body, law);
      body.hovered = 0;
      this.dropIn(body);
    }
    this.bodies = this.bodies.filter((body) => !body.gone);
  }

  stepFight() {
    const { waves } = this.place;
    if (!this.mayCome() || this.time < this.nextWaveAt) return;
    if (this.wave < waves.length) {
      const spots = [...this.spotsNow()].sort((a, b) => gap(this.hero, { x: b[0], y: b[1] }) - gap(this.hero, { x: a[0], y: a[1] }));
      let turn = 0;
      for (const [kind, many] of this.waveNow(waves[this.wave])) for (let i = 0; i < this.manyOf(kind, many); i++) this.arrive(kind, spots[turn++ % Math.min(4, spots.length)]);
      this.wave++;
      this.nextWaveAt = this.time + 1.2;
      return;
    }
    if (this.foes.length || !this.goalMet) return;
    this.cleared = true;
    for (const hero of this.players) hero.told = null;
    this.fightBonus = this.stage === this.places.length - 2;
    if (this.place.home) {
      this.won = true;
      this.homeAt = this.time + 2.5;
      this.gain(GROWTH.home);
      return;
    }
    for (const hero of this.heroes) Object.assign(hero, { hp: hero.maxHp, down: false, out: false });
    if (this.players.some((hero) => this.mayPick(hero))) this.bringDummies();
  }

  manyOf(kind, many) { return KINDS[kind].isBoss ? many : Math.round(many * (1 + PARTY.more * (this.players.length - 1))); }

  arrive(kind, [x, y]) {
    const foe = this.add(kind, x + (this.random() - 0.5) * 50, y + (this.random() - 0.5) * 50, { restsUntil: this.time + 1, facing: Math.PI });
    foe.hp = foe.maxHp *= 1 + PARTY[KINDS[kind].isBoss ? "boss" : "tough"] * (this.players.length - 1);
    Object.assign(foe, FOES[kind].arrives?.(this));
    return foe;
  }

  bringDummies() {
    for (const [x, y] of [[640, 400], [700, 460], [760, 380]]) this.add("hound", x, y, { dummy: true, home: { x, y }, facing: Math.PI, hp: 9999, maxHp: 9999 });
  }

  stepPause() {
    const { gate } = this.place;
    const ready = this.players.filter((hero) => this.mayGo(hero) && hero.x > gate.x - 60 - 30 * this.players.length && Math.abs(hero.y - gate.y) < 110);
    if (ready.length * 2 > this.players.length || (ready.length && ready.length * 2 === this.players.length)) this.enterStage(this.stage + 1);
  }

  enterStage(stage) {
    this.setPlace(this.places[stage]);
    const { heroes } = this, { start, rocks } = this.place;
    Object.assign(this, { stage, wave: 0, cleared: false, nextWaveAt: this.time + 1.2, later: [], marks: [], bodies: heroes });
    heroes.forEach((hero, i) => {
      const kept = Object.entries(hero.dials).filter(([, { until }]) => until === Infinity).map(([law, { target }]) => [law, target]);
      const { phase } = hero;
      hero.news = [];
      Object.assign(hero, { x: start.x, y: start.y + i * 50, z: 0, vx: 0, vy: 0, vz: 0, hp: hero.maxHp, down: false, out: false, timers: {} });
      this.setPower(hero, hero.power);
      if (hero.power.bendId === "tide") hero.phase = phase;
      for (const [law, target] of kept) this.change(hero, law, target, Infinity);
    });
    for (const [x, y] of rocks) this.add("rock", x, y, { home: { x, y } });
    this.furnish();
  }

  chooseFork(power, hero = this.hero) {
    if (this.mayPick(hero)) this.setPower(hero, power);
  }

  think(foe, dt) {
    if (foe.dummy) return super.think(foe, dt);
    const { think, steady, watch } = FOES[foe.kind];
    watch?.(this, foe);
    foe.wish = { x: 0, y: 0 };
    if (!foe.isBoss && !foe.under && (foe.z > 6 || (this.has(foe, "pushed") && !(steady && foe.windupLeft > 0)))) {
      foe.windupLeft = 0;
      return;
    }
    const near = () => nearestTo(foe, this.heroes.filter((hero) => !hero.down)) ?? this.hero;
    const target = foe.isBoss ? near() : this.targetOf(foe) ?? (foe.under ? near() : null);
    if (!target) return void (foe.windupLeft = 0);
    think(this, foe, target, dt);
  }

  stepPillars() {
    const ready = this.broken.filter(({ one, at }) => at <= this.time && this.bodies.every((body) => gap(body, one) > body.r + one.r));
    for (const { list, one } of ready) this.place[list].push(one);
    if (ready.length) this.broken = this.broken.filter((broken) => !ready.includes(broken));
  }

  shape(body) {
    if (body.under) body.ghost = false;
    super.shape(body);
    if (body.drummed) body.pace *= DRUM.pace;
    if (body.under) Object.assign(body, { ghost: true, turnedSolid: false });
  }

  announce(body, law, target) {
    const isEarly = this.time < (this.words.get(body) ?? 0), { length } = this.marks;
    super.announce(body, law, target);
    if (this.marks.length === length) return;
    if (isEarly) this.marks.length = length;
    else this.words.set(body, this.time + 0.6);
  }

  touch(body) {
    super.touch(body);
    if (!this.acting || body.kind !== "rock") return;
    body.by = this.acting;
    if (body.thrown) body.turned = true;
  }

  change(body, law, target, seconds, passed) {
    const { acting } = this, isFriend = acting && body.kind === "hero" && body !== acting;
    if (isFriend && body.law === law) return;
    if (isFriend) {
      this.nudged.set(body, this.time + FRIENDLY.after);
      seconds = Math.min(seconds, FRIENDLY.lasts);
    } else if (body.isFoe) for (const { lasts } of choicesOf(acting, "lasts")) seconds *= lasts;
    if (body.shrugsUntil > this.time && target < 0) return;
    joinHands(this, body, friendOn(this, body));
    super.change(body, law, target, seconds, passed);
    if (!acting) return;
    body.dials[law].by = acting.id;
    if (body.under) FOES[body.kind].digOut?.(this, body);
  }

  strike(due) {
    this.blows = new Map();
    super.strike(due);
    this.blows = null;
    for (const choice of choicesOf(due.hero, "struck")) choice.struck(this, due.hero, due);
  }

  push(body, angle, impulse, passed) {
    const { acting } = this;
    if (this.blows && body.isFoe && !passed && !this.blows.has(body)) {
      const isBlocked = Boolean(FOES[body.kind]?.blocks?.(this, body, angle + Math.PI));
      this.blows.set(body, isBlocked);
      if (isBlocked) {
        body.vx += (Math.cos(angle) * impulse * SHIELD.nudge) / body.mass;
        body.vy += (Math.sin(angle) * impulse * SHIELD.nudge) / body.mass;
        return;
      }
    }
    if (acting && body.kind === "hero" && body !== acting) this.nudged.set(body, this.time + FRIENDLY.after);
    joinHands(this, body, friendOn(this, body));
    super.push(body, angle, impulse, passed);
  }

  hurt(body, amount, cause, passed) {
    if (this.blows?.get(body) && ["hit", "react"].includes(cause)) {
      if (!this.has(body, "blocked")) this.mark({ type: "word", body, text: "Blocked", tone: "miss", life: 0.6 });
      return this.set(body, "blocked", 0.6);
    }
    if (body.kind === "hero") return this.hurtHero(body, amount * (this.acting ? 1 : 1 + PARTY.harm * (this.players.length - 1)), cause, passed);
    const { gone: wasGone, hp } = body, hide = FOES[body.kind]?.hasHide && !this.isFlat;
    const share = hide ? thickHide(this, body) : 1;
    super.hurt(body, amount * share * (!passed && body.together > this.time ? TOGETHER.harm : 1), cause, passed);
    if (hide) body.sore += hp - body.hp;
    if (wasGone || !body.gone || !body.isFoe || !body.by) return;
    this.as(body.by, () => { for (const choice of choicesOf(body.by, "felled")) choice.felled(this, body.by, body); });
  }

  hurtHero(hero, amount, cause, passed) {
    if (hero.down || this.has(hero, "safe")) return;
    const { hp } = hero, wasOver = this.over;
    const isFriendly = FRIENDLY.causes.includes(cause) && this.nudged.get(hero) > this.time;
    super.hurt(hero, amount * (isFriendly ? FRIENDLY.harm : 1), cause, passed);
    if (hp - hero.hp >= 2) slip(this, hero);
    if (!hero.down) return;
    wentDown(this, hero);
    if (choicesOf(hero, "falls").some((choice) => choice.falls(this, hero))) this.over = wasOver;
  }

  endDash(hero) {
    super.endDash(hero);
    this.as(hero, () => { for (const choice of choicesOf(hero, "landed")) choice.landed(this, hero); });
  }

  helpUp(dt) { stepRescue(this, dt); }

  walk(body, dt) {
    if (!body.down) return super.walk(body, dt);
    const { x, y } = body.wish ?? { x: 0, y: 0 };
    Object.assign(body, { vx: x * RESCUE.crawl, vy: y * RESCUE.crawl });
  }

  land(body, fallSpeed) {
    if (!body.thrown) return super.land(body, fallSpeed);
    const { by } = body;
    landRock(this, body);
    if (body.turned && !body.gone && by) this.as(by, () => super.land(body, fallSpeed));
  }

  crash(a, b) {
    const [rock, other] = a.kind === "rock" ? [a, b] : [b, a];
    if (rock.kind !== "rock") return super.crash(a, b);
    if (rock.thrown && (!rock.turned || other.kind === "hero")) return;
    const hits = this.speedOf(rock) > 120 && Math.hypot(a.vx * a.pace - b.vx * b.pace, a.vy * a.pace - b.vy * b.pace) > CRASH * 0.7;
    const crash = () => super.crash(a, b);
    if (other.kind === "hero" && rock.by && rock.by !== other) this.nudged.set(other, this.time + 0.2);
    if (!rock.by || !other.isFoe) return crash();
    this.as(rock.by, () => {
      if (hits && rock.together > this.time) joinHands(this, other, rock.helper);
      if (hits) FOES[other.kind]?.rocked?.(this, other);
      crash();
    });
  }

  crush(a, b) { if (![a, b].some(({ thrown }) => thrown)) super.crush(a, b); }

  meetPost(body, post) { FOES[body.kind]?.meetPost ? FOES[body.kind].meetPost(this, body, post) : super.meetPost(body, post); }

  goOver(body) { FOES[body.kind]?.goOver ? FOES[body.kind].goOver(this, body) : super.goOver(body); }
}
