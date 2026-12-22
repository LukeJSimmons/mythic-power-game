const BLAST = { reach: 280, shove: 520, slow: 0.9 };
const HOVER = { hero: 2.5, foe: 1 };

class Trip extends World {
  constructor(power, { earned = 0, ...options } = {}) {
    super(power, { ...options, waves: false, place: FORT[0] });
    Object.assign(this, { slowFor: 0, stage: 0, wave: 0, cleared: false, won: false, nextWaveAt: 1 });
    this.earned = earned;
    for (const hero of this.heroes) this.setPower(hero, hero.power);
  }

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

  steady(foe, impulse) { return Boolean(FOES[foe.kind]?.steady?.(foe, impulse)); }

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
    if (this.foes.length || this.time < this.nextWaveAt) return;
    if (this.wave < waves.length) {
      const spots = [...this.place.entries].sort((a, b) => gap(this.hero, { x: b[0], y: b[1] }) - gap(this.hero, { x: a[0], y: a[1] }));
      let turn = 0;
      for (const [kind, many] of Object.entries(waves[this.wave])) for (let i = 0; i < this.manyOf(kind, many); i++) this.arrive(kind, spots[turn++ % Math.min(4, spots.length)]);
      this.wave++;
      this.nextWaveAt = this.time + 1.2;
      return;
    }
    this.cleared = true;
    for (const hero of this.players) hero.told = null;
    this.fightBonus = this.stage === FORT.length - 2;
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
    this.setPlace(FORT[stage]);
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
  }

  chooseFork(power, hero = this.hero) {
    if (this.mayPick(hero)) this.setPower(hero, power);
  }

  think(foe, dt) {
    if (foe.dummy) return super.think(foe, dt);
    const { think, steady } = FOES[foe.kind];
    foe.wish = { x: 0, y: 0 };
    if (!foe.isBoss && (foe.z > 6 || (this.has(foe, "pushed") && !(steady && foe.windupLeft > 0)))) {
      foe.windupLeft = 0;
      return;
    }
    const target = nearestTo(foe, this.heroes.filter((hero) => !hero.down)) ?? this.hero;
    think(this, foe, target, dt);
  }

  stepPillars() {
    if (!this.broken?.length) return;
    const ready = this.broken.filter(({ post, at }) => at <= this.time && this.bodies.every((body) => gap(body, post) > body.r + post.r));
    this.place.posts.push(...ready.map(({ post }) => post));
    this.broken = this.broken.filter((one) => !ready.includes(one));
  }

  meetPost(body, post) { FOES[body.kind]?.meetPost ? FOES[body.kind].meetPost(this, body, post) : super.meetPost(body, post); }

  goOver(body) { FOES[body.kind]?.goOver ? FOES[body.kind].goOver(this, body) : super.goOver(body); }
}
