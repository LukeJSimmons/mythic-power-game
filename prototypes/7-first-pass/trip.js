const RAM = { speed: 560, brake: 1700, sees: 130, lasts: 1.7, pillar: 60, helpers: [0, 2, 3] };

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

  get places() { return TRIPS[this.tripId]; }

  addPlayer(power, extra) { return super.addPlayer(power, { earned: 0, news: [], ...extra }); }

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

  steady(foe, impulse) { return foe.kind === "brute" && (impulse * foe.flung) / foe.mass < SLAM.flinch; }

  mastered(part, hero = this.acting ?? this.hero) { return this.rankOf(hero) >= PARTS.indexOf(part) + 2; }

  mightOf(hero) { return GROWTH.might ** (this.rankOf(hero) - 1); }

  strengthOf(cause, hero) { return this.mightOf(hero) * (cause === "hit" ? GROWTH.hit : 1); }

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
    super.step(dt, input);
    if (this.over || this.done) return;
    this.stepPillars();
    this.dropHoverers(dt);
    if (this.won) this.done = this.time > this.homeAt;
    else if (this.cleared) this.stepPause();
    else this.stepFight();
  }

  dropHoverers(dt) {
    for (const body of this.bodies) {
      if (body.kind === "shot" || body.kind === "rock") continue;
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
    for (const hero of this.heroes) Object.assign(hero, { hp: hero.maxHp, down: false });
    if (this.players.some((hero) => this.mayPick(hero))) this.bringDummies();
  }

  manyOf(kind, many) { return KINDS[kind].isBoss ? many : Math.round(many * (1 + PARTY.more * (this.players.length - 1))); }

  arrive(kind, [x, y]) {
    const foe = this.add(kind, x + (this.random() - 0.5) * 50, y + (this.random() - 0.5) * 50, { restsUntil: this.time + 1, facing: Math.PI });
    if (KINDS[kind].isBoss) foe.hp = foe.maxHp *= 1 + PARTY.boss * (this.players.length - 1);
    if (kind === "ram") Object.assign(foe, { ...this.place.lair, mood: "wait", phase: 0 });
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
      Object.assign(hero, { x: start.x, y: start.y + i * 50, z: 0, vx: 0, vy: 0, vz: 0, hp: hero.maxHp, down: false, timers: {} });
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
    if (foe.kind === "ram") return this.thinkRam(foe, dt);
    if (foe.dummy) return super.think(foe, dt);
    foe.wish = { x: 0, y: 0 };
    if (foe.z > 6 || (this.has(foe, "pushed") && !(foe.kind === "brute" && foe.windupLeft > 0))) {
      foe.windupLeft = 0;
      return;
    }
    const target = nearestTo(foe, this.heroes.filter((hero) => !hero.down)) ?? this.hero;
    CUNNING[foe.kind](this, foe, target, dt);
  }

  thinkRam(ram, dt) {
    const target = nearestTo(ram, this.heroes.filter((hero) => !hero.down)) ?? this.hero;
    ram.wish = { x: 0, y: 0 };
    const phase = Math.min(2, Math.floor(3 - (ram.hp / ram.maxHp) * 3 + 0.001));
    if (phase > ram.phase) this.angers(ram, phase);
    if (ram.mood === "charge") return this.ramCharges(ram, dt);
    if (this.has(ram, "stunned")) {
      ram.mood = "wait";
      return;
    }
    if (this.time < ram.restsUntil) return;
    if (ram.mood === "wait") Object.assign(ram, { mood: "aim", chargesAt: this.time + 1.1 - ram.phase * 0.15 });
    if (this.time < ram.chargesAt - 0.3) ram.facing = angleTo(ram, target);
    if (this.time < ram.chargesAt) return;
    Object.assign(ram, { mood: "charge", chargeEnds: this.time + RAM.lasts, struck: new Set() });
  }

  angers(ram, phase) {
    ram.phase = phase;
    this.mark({ type: "word", body: ram, text: "Angry!", tone: "foe", life: 1 });
    const spots = this.place.entries.filter(([x, y]) => gap({ x, y }, this.hero) > 300);
    for (let i = 0; i < RAM.helpers[phase]; i++) this.arrive("hound", spots[i % spots.length]);
  }

  ramCharges(ram, dt) {
    this.set(ram, "dash", 0.05);
    const top = RAM.speed * (1 + ram.phase * 0.1);
    const sees = { x: ram.x + Math.cos(ram.facing) * RAM.sees, y: ram.y + Math.sin(ram.facing) * RAM.sees };
    const speed = Math.hypot(ram.vx, ram.vy);
    if (this.overPit(sees) || this.time > ram.chargeEnds) {
      const grip = RAM.brake * ram.hold * dt * (this.has(ram, "swept") ? 0.35 : 1) * (ram.z > 6 ? 0.1 : 1);
      const share = Math.max(0, 1 - grip / (speed || 1));
      Object.assign(ram, { vx: ram.vx * share, vy: ram.vy * share });
      if (speed < 60 || this.time > ram.chargeEnds + 1.2) this.ramRests(ram, KINDS.ram.rest - ram.phase * 0.55);
    } else {
      const ahead = { x: Math.cos(ram.facing), y: Math.sin(ram.facing) };
      const along = ram.vx * ahead.x + ram.vy * ahead.y, across = ram.vy * ahead.x - ram.vx * ahead.y;
      const forward = along + (top - along) * Math.min(1, dt * 4), aside = across * (1 - dt * (this.has(ram, "swept") ? 0 : 0.8));
      Object.assign(ram, { vx: ahead.x * forward - ahead.y * aside, vy: ahead.y * forward + ahead.x * aside });
      if (this.time > (ram.dustAt ?? 0) && ram.z < 6) {
        ram.dustAt = this.time + 0.05;
        this.mark({ type: "dust", x: ram.x, y: ram.y, r: ram.r * 0.6, life: 0.5 });
      }
    }
    if (ram.ghost) return;
    for (const hero of this.heroes) {
      if (hero.down || hero.ghost || ram.struck.has(hero) || speed < 180 || Math.abs(hero.z - ram.z) > 40 || gap(hero, ram) > hero.r + ram.r + 4) continue;
      ram.struck.add(hero);
      this.set(hero, "crashed", 0.4);
      this.set(ram, "crashed", 0.4);
      this.hurt(hero, ram.hit * ram.scale, "shot");
      this.push(hero, angleTo(ram, hero), 420 * Math.sqrt(hero.mass));
      this.jolt = 12;
    }
  }

  ramRests(ram, seconds) {
    this.set(ram, "dash", 0);
    Object.assign(ram, { mood: "wait", restsUntil: this.time + seconds });
  }

  meetPost(body, post) {
    if (body.kind !== "ram" || body.mood !== "charge" || this.speedOf(body) < 200) return super.meetPost(body, post);
    this.jolt = 14;
    this.mark({ type: "pulse", x: post.x, y: post.y, r: 80, tone: "crash", life: 0.5 });
    if (post.isPillar && body.scale > 0.75) {
      this.place.posts.splice(this.place.posts.indexOf(post), 1);
      (this.broken ??= []).push({ post, at: this.time + 14 });
    }
    Object.assign(body, { vx: -body.vx * (0.25 + body.bounce), vy: -body.vy * (0.25 + body.bounce) });
    this.set(body, "stunned", 2);
    this.ramRests(body, 2.2);
    this.set(body, "crashed", 0.4);
    this.hurt(body, RAM.pillar * body.impact, "crash");
    this.announceEvent("crashed", body);
    this.mark({ type: "word", body, text: "Dazed!", tone: "react", life: 1 });
  }

  stepPillars() {
    if (!this.broken?.length) return;
    const ready = this.broken.filter(({ post, at }) => at <= this.time && this.bodies.every((body) => gap(body, post) > body.r + post.r));
    this.place.posts.push(...ready.map(({ post }) => post));
    this.broken = this.broken.filter((one) => !ready.includes(one));
  }

  goOver(body) {
    if (body.kind !== "ram") return super.goOver(body);
    this.mark({ type: "word", body: { x: body.x, y: body.y, z: 0, r: 40 }, text: "Over the edge!", tone: "crash", life: 1.4 });
    this.jolt = 14;
    for (const law of Object.keys(body.dials)) this.restore(body, law);
    const { x, y } = [{ x: 1120, y: 550 }, { x: 380, y: 550 }].sort((a, b) => gap(b, this.hero) - gap(a, this.hero))[0];
    Object.assign(body, { x, y, vx: 0, vy: 0 });
    this.ramRests(body, 2);
    this.set(body, "stunned", 1);
    this.hurt(body, (body.maxHp / 3) * body.toughness * Math.sqrt(body.scale), "pit");
  }
}
