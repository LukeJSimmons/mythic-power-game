const POSTS = [330, 1070].flatMap((x) => [0, 1, 2, 3, 4].map((i) => ({ x, y: 420 + i * 50, r: 12 })));
const ARENA = {
  width: 1400, height: 1000,
  posts: POSTS,
  pit: { x: 700, y: 330, r: 85 },
  rocks: [[520, 640], [880, 640], [480, 230], [930, 220], [700, 820]],
};
const PRACTICE = [
  ["hound", 850, 530], ["hound", 890, 575], ["hound", 850, 615], ["archer", 940, 530], ["brute", 960, 615],
  ["hound", 540, 520], ["archer", 520, 560],
];
const KINDS = {
  hero: { r: 16, hp: 100, mass: 1, walkSpeed: 225, grip: 1500 },
  hound: { r: 15, hp: 28, mass: 1, walkSpeed: 165, grip: 700, hit: 7, windup: 0.4, rest: 1.2, reach: 60, lunge: 430 },
  archer: { r: 15, hp: 22, mass: 0.8, walkSpeed: 115, grip: 700, hit: 8, windup: 0.6, rest: 2.1, reach: 330, ranged: true },
  brute: { r: 27, hp: 110, mass: 2.4, walkSpeed: 90, grip: 500, hit: 18, windup: 0.75, rest: 1.5, reach: 34 },
  rock: { r: 21, hp: Infinity, mass: 1.8, walkSpeed: 0, grip: 110 },
  shot: { r: 6, hp: Infinity, mass: 0.2, walkSpeed: 0, grip: 0 },
};
const ACTIONS = { hit: 0.6, dash: 1 };
const HIT = { reach: 150, width: 0.8, damage: 3, shove: 170 };
const GRAVITY = 900;
const CRASH = 300;
const DASH = 560;
const BUFFER = 0.25;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleTo = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
const nearestTo = (origin, bodies) =>
  bodies.reduce((best, body) => (!best || gap(origin, body) < gap(origin, best) ? body : best), null);

class World {
  constructor(power, { random = Math.random, waves = true, unbeatable = false, practice = false, ally = null } = {}) {
    Object.assign(this, { random, waves: waves && !practice, practice: practice ? [] : null, unbeatable, time: 0, wave: 0, felled: 0, nextWaveAt: 0.8, over: false, jolt: 0, bodies: [], marks: [] });
    this.stats = { fall: 0, crash: 0, crush: 0, swell: 0, shock: 0, hit: 0, tie: 0, pit: 0, shot: 0, taken: 0 };
    this.hero = this.addHero(power, 700, 560);
    this.setAlly(ally);
    for (const [x, y] of ARENA.rocks) this.add("rock", x, y, { home: { x, y } });
  }

  get heroes() { return this.bodies.filter(({ kind }) => kind === "hero"); }
  get foes() { return this.bodies.filter(({ isFoe }) => isFoe); }

  add(kind, x, y, extra = {}) {
    const body = {
      ...KINDS[kind], kind, x, y, z: 0, vx: 0, vy: 0, vz: 0, facing: 0, dials: {}, timers: {}, maxHp: KINDS[kind].hp,
      baseR: KINDS[kind].r, baseMass: KINDS[kind].mass, isFoe: Boolean(KINDS[kind].hit), windupLeft: 0, ...extra,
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

  setAlly(power) {
    if (!power) {
      if (this.ally) this.ally.gone = true;
      this.bodies = this.bodies.filter((body) => !body.gone);
      this.ally = null;
    } else if (this.ally) this.setPower(this.ally, power);
    else this.ally = this.addHero(power, this.hero.x + 60, this.hero.y + 30);
  }

  setPower(hero, power) {
    for (const body of this.bodies) for (const law of Object.keys(body.dials)) this.restore(body, law);
    Object.assign(hero, { power, law: power.lawId, bend: power.bend, stolen: [], ties: [] });
    hero.bend.start(hero);
  }

  has(body, timer) { return (body.timers[timer] ?? -1) > this.time; }
  set(body, timer, seconds) { body.timers[timer] = this.time + seconds; }
  mark(mark) { this.marks.push({ life: 0.4, ...mark, born: this.time }); }

  level(body, law) { return body.dials[law]?.target ?? 0; }

  change(body, law, target, seconds, passed = false) {
    const dial = (body.dials[law] ??= { level: 0, target: 0, until: 0 });
    Object.assign(dial, { target, until: this.time + seconds });
    if (body.kind === "shot") body.bent = true;
    this.announce(body, law, target);
    if (!passed) for (const other of this.tiedTo(body)) this.change(other, law, target, seconds, true);
  }

  announce(body, law, target) {
    const { low, high } = LAWS[law];
    const word = target < -0.6 ? low : target > 0.6 ? high : null;
    const dial = body.dials[law];
    if (word && word !== dial.word) this.mark({ type: "word", body, text: word, high: word === high, life: 1 });
    dial.word = word;
  }

  flow(from, to, tone) { this.mark({ type: "flow", from, to, tone, life: 0.45 }); }

  restore(body, law) { if (body.dials[law]) body.dials[law].until = 0; }

  tiedTo(body) {
    const tied = new Set();
    for (const hero of this.heroes) {
      const group = [hero, ...hero.ties.map((tie) => tie.body)];
      if (group.includes(body)) for (const other of group) if (other !== body) tied.add(other);
    }
    return tied;
  }

  shape(body) {
    Object.assign(body, { mass: body.baseMass, scale: 1, pace: 1, walk: 1, gravity: 1, lift: 0 });
    for (const [law, dial] of Object.entries(body.dials)) LAWS[law].shape(body, dial.level);
    body.pace = Math.max(0.08, body.pace);
    body.walk = Math.max(0.5, body.walk);
    body.swelling = body.baseR * body.scale - body.r;
    body.r = body.baseR * body.scale;
  }

  turnDials(body, dt) {
    for (const dial of Object.values(body.dials)) {
      if (dial.until <= this.time) Object.assign(dial, { target: 0, word: null });
      dial.level += clamp(dial.target - dial.level, -9 * dt, 9 * dt);
    }
    this.shape(body);
  }

  hurt(body, amount, cause, passed = false) {
    if (body.gone || body.down || !Number.isFinite(body.hp) || amount < 0.5) return;
    if (!passed) for (const other of this.tiedTo(body)) {
      const share = other.kind === "hero" ? 0.12 : body.kind === "hero" ? 1.5 : 0.35;
      this.hurt(other, amount * share, "tie", true);
    }
    const harm = amount / Math.sqrt(body.scale);
    if (body.isFoe) this.stats[cause] += Math.min(harm, body.hp);
    if (body === this.hero) this.stats.taken += harm;
    if (!(this.unbeatable && body.kind === "hero")) body.hp -= harm;
    this.set(body, "hurt", 0.13);
    if (harm >= 2) this.mark({ type: "number", x: body.x, y: body.y, z: body.z + body.r * 2, text: Math.round(harm), cause, foe: body.isFoe, life: 0.7 });
    if (body.hp > 0) return;
    if (body === this.hero) this.over = true;
    else if (body.kind === "hero") Object.assign(body, { down: true, hp: 0, upAt: this.time + 5 });
    else {
      body.gone = true;
      this.felled++;
      this.mark({ type: "ring", x: body.x, y: body.y, r: body.r * 2, tone: "foe" });
    }
  }

  push(body, angle, impulse, passed = false) {
    if (!passed) for (const other of this.tiedTo(body)) if (other.kind !== "hero") this.push(other, angle, impulse * 0.7, true);
    body.vx += (Math.cos(angle) * impulse) / body.mass;
    body.vy += (Math.sin(angle) * impulse) / body.mass;
    if (body.isFoe) body.windupLeft = 0;
    this.set(body, "pushed", 0.25);
  }

  inFront(hero, angle, { reach, width }) {
    const far = reach * Math.max(1, hero.scale);
    return this.bodies.filter((body) => body !== hero && !body.gone && gap(body, hero) < far + body.r
      && (gap(body, hero) < hero.r + body.r + 8 || Math.cos(angleTo(hero, body) - angle) > Math.cos(width)));
  }

  act(hero, action, angle) {
    hero.ready[action] = this.time + ACTIONS[action];
    if (action !== "dash") hero.facing = angle;
    this[action](hero, angle);
  }

  hit(hero, angle) {
    const bodies = this.inFront(hero, angle, HIT);
    this.mark({ type: "fan", x: hero.x, y: hero.y, z: hero.z, angle, width: HIT.width, reach: HIT.reach * Math.max(1, hero.scale), tone: bodies.length ? "power" : "miss", life: 0.25 });
    for (const body of bodies) {
      if (["hero", "shot"].includes(body.kind) || Math.abs(body.z - hero.z) > 50) continue;
      this.push(body, angle, HIT.shove * Math.sqrt(hero.mass));
      this.hurt(body, HIT.damage * Math.sqrt(hero.mass), "hit");
    }
    hero.bend.hit(this, hero, bodies.filter((body) => !body.gone));
  }

  dash(hero, angle) {
    Object.assign(hero, { vx: Math.cos(angle) * DASH, vy: Math.sin(angle) * DASH, vz: Math.max(hero.vz, 230), dashing: true, facing: angle });
    this.set(hero, "dash", 0.24);
    for (const body of this.tiedTo(hero)) this.push(body, angle, DASH * 0.8 * body.mass, true);
    hero.bend.dashed?.(this, hero);
  }

  step(dt, input) {
    if (this.over) return;
    this.time += dt;
    this.jolt *= Math.exp(-9 * dt);
    this.command(this.hero, input);
    if (this.ally && !this.ally.down) this.command(this.ally, playBot(this, this.ally));
    if (this.ally?.down && this.time > this.ally.upAt) Object.assign(this.ally, { down: false, hp: 60 });
    for (const hero of this.heroes) hero.bend.step?.(this, hero, dt);
    for (const body of this.bodies) {
      this.turnDials(body, dt);
      if (body.isFoe) this.think(body, dt);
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
  }

  stepPractice() {
    for (const [i, spot] of PRACTICE.entries()) {
      const slot = (this.practice[i] ??= { foe: null, at: 0 });
      if (slot.foe && !slot.foe.gone) continue;
      if (slot.foe) Object.assign(slot, { foe: null, at: this.time + 2 });
      if (this.time < slot.at) continue;
      const [kind, x, y] = spot;
      slot.foe = this.add(kind, x, y, { dummy: true, home: { x, y }, facing: Math.PI });
    }
  }

  command(hero, input) {
    hero.wish = { x: input.x, y: input.y };
    if ((input.x || input.y) && this.time > (hero.ready.hit ?? 0) - 0.15) hero.facing = Math.atan2(input.y, input.x);
    for (const action of Object.keys(ACTIONS)) {
      if (input[action]) hero.queued[action] = this.time + BUFFER;
      if (hero.queued[action] === undefined || this.time < (hero.ready[action] ?? 0)) continue;
      const wanted = hero.queued[action] >= this.time;
      delete hero.queued[action];
      if (wanted) this.act(hero, action, action === "dash" && (input.x || input.y) ? Math.atan2(input.y, input.x) : input.aim);
    }
  }

  walk(body, dt) {
    if (this.has(body, "dash")) return;
    const aloft = body.z > 6;
    const speed = body.down ? 0 : body.walkSpeed * body.walk * (aloft ? 0.5 : 1);
    const wish = body.wish ?? { x: 0, y: 0 };
    const x = wish.x * speed - body.vx, y = wish.y * speed - body.vy;
    const grip = body.grip * dt * (aloft ? 0.25 : 1);
    const share = Math.min(1, grip / (Math.hypot(x, y) || 1));
    body.vx += x * share;
    body.vy += y * share;
  }

  rise(body, dt) {
    if (body.kind === "shot" && !body.lift) {
      body.z += (20 - body.z) * Math.min(1, dt * 6);
      return;
    }
    if (body.lift > 0) {
      const target = body.lift + Math.sin(this.time * 2 + body.x) * 5;
      body.z += (target - body.z) * Math.min(1, dt * 5);
      body.vz = 0;
      return;
    }
    if (body.z <= 0 && body.vz <= 0) return;
    body.vz -= GRAVITY * body.gravity * dt;
    body.z += body.vz * dt;
    if (body.z > 0) return;
    this.land(body, -body.vz);
    body.z = body.vz = 0;
  }

  land(body, fallSpeed) {
    if (this.overPit(body)) {
      this.dropIn(body);
      return;
    }
    if (body.kind !== "hero") this.hurt(body, (fallSpeed - 250) * 0.15, "fall");
    const force = fallSpeed * body.mass;
    if (force > 380) {
      this.jolt = Math.max(this.jolt, Math.min(16, force / 90));
      const r = clamp(45 + force * 0.09, 60, 190);
      this.mark({ type: "ring", x: body.x, y: body.y, r, tone: "shock" });
      for (const foe of this.foes) if (foe !== body && foe.z < 30 && gap(foe, body) < r + foe.r) {
        this.push(foe, angleTo(body, foe), 160);
        this.hurt(foe, Math.min(45, (force - 250) * 0.055), "shock");
      }
    }
    if (body.dashing) this.endDash(body);
  }

  endDash(hero) {
    hero.dashing = false;
    hero.bend.landed?.(this, hero);
  }

  speedOf(body) { return Math.hypot(body.vx, body.vy) * body.pace; }
  overPit(body) { return gap(body, ARENA.pit) < ARENA.pit.r; }

  dropIn(body) {
    if (body.kind === "shot") return;
    this.mark({ type: "ring", ...ARENA.pit, tone: "shock" });
    const angle = angleTo(ARENA.pit, body);
    const out = ARENA.pit.r + body.r + 6;
    Object.assign(body, { x: ARENA.pit.x + Math.cos(angle) * out, y: ARENA.pit.y + Math.sin(angle) * out, vx: 0, vy: 0, vz: 0, z: 0 });
    if (body.home) Object.assign(body, body.home);
    if (body.dashing) this.endDash(body);
    this.hurt(body, body.kind === "hero" ? 20 : 60, "pit");
  }

  travel(body, dt) {
    body.x += body.vx * body.pace * dt;
    body.y += body.vy * body.pace * dt;
    if (body.kind === "shot") return;
    const x = clamp(body.x, body.r, ARENA.width - body.r), y = clamp(body.y, body.r, ARENA.height - body.r);
    if (x !== body.x || y !== body.y) this.hitWall(body, x !== body.x ? "vx" : "vy");
    Object.assign(body, { x, y });
    if (body.dashing && !this.has(body, "dash") && body.lift > 0) this.endDash(body);
    if (body.z > 40) return;
    for (const post of ARENA.posts) if (pushOut(body, post)) this.hitWall(body);
    if (body.z > 0 || !this.overPit(body)) return;
    if (this.speedOf(body) > CRASH) this.dropIn(body);
    else pushOut(body, ARENA.pit);
  }

  hitWall(body, axis) {
    const speed = this.speedOf(body);
    if (speed > CRASH && body.kind !== "hero" && !this.has(body, "crashed")) {
      this.set(body, "crashed", 0.4);
      this.hurt(body, (speed - 200) * 0.06, "crash");
    }
    if (axis) body[axis] *= -0.4;
    else if (speed > CRASH) Object.assign(body, { vx: body.vx * -0.4, vy: body.vy * -0.4 });
  }

  meet() {
    const solid = this.bodies.filter((body) => body.kind !== "shot" && !body.gone);
    for (let i = 0; i < solid.length; i++)
      for (let j = i + 1; j < solid.length; j++) {
        const a = solid[i], b = solid[j];
        const overlap = a.r + b.r - gap(a, b);
        if (overlap <= 0 || Math.abs(a.z - b.z) > 40) continue;
        this.crash(a, b);
        this.crush(a, b);
        this.swell(a, b);
        this.swell(b, a);
        const angle = gap(a, b) > 0.01 ? angleTo(a, b) : i;
        const share = b.mass / (a.mass + b.mass);
        a.x -= Math.cos(angle) * overlap * share * 0.6;
        a.y -= Math.sin(angle) * overlap * share * 0.6;
        b.x += Math.cos(angle) * overlap * (1 - share) * 0.6;
        b.y += Math.sin(angle) * overlap * (1 - share) * 0.6;
      }
  }

  crash(a, b) {
    const angle = angleTo(a, b);
    const closing = (a.vx * a.pace - b.vx * b.pace) * Math.cos(angle) + (a.vy * a.pace - b.vy * b.pace) * Math.sin(angle);
    if (closing < CRASH || (this.has(a, "crashed") && this.has(b, "crashed"))) return;
    for (const [body, other, way] of [[a, b, angle + Math.PI], [b, a, angle]]) {
      const swift = this.speedOf(body) > this.speedOf(other);
      this.set(body, "crashed", 0.35);
      if (body.kind === "hero" && (swift || other.kind === "hero")) continue;
      this.hurt(body, Math.min(60, (closing - 180) * 0.05 * Math.sqrt(other.mass)), "crash");
      this.push(body, way, Math.min(700, closing * 0.6) * Math.sqrt(other.mass));
    }
    this.mark({ type: "ring", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: 30, tone: "crash", life: 0.2 });
  }

  crush(a, b) {
    const [big, small] = a.r > b.r ? [a, b] : [b, a];
    const ratio = big.r / small.r;
    if (ratio < 1.85 || big.kind === small.kind && big.kind === "hero" || this.has(small, "crushed") || big.down) return;
    if (big.kind === "rock" && this.speedOf(big) < 40) return;
    this.set(small, "crushed", 0.4);
    this.hurt(small, Math.min(30, ratio * (small.kind === "hero" ? 2.5 : 6)), "crush");
  }

  swell(body, other) {
    if (body.swelling < 0.4 || this.has(other, "swollen")) return;
    this.set(other, "swollen", 0.5);
    this.push(other, angleTo(body, other), 420);
    if (other.kind !== "hero") this.hurt(other, 7 * body.scale, "swell");
  }

  think(foe, dt) {
    const target = nearestTo(foe, this.heroes.filter((hero) => !hero.down)) ?? this.hero;
    const away = gap(foe, target) - target.r - foe.r;
    foe.wish = { x: 0, y: 0 };
    if (foe.dummy && foe.home && gap(foe, foe.home) > 30 && !this.has(foe, "pushed") && foe.z <= 6) {
      this.foeWalks(foe, angleTo(foe, foe.home));
      return;
    }
    if (foe.dummy || foe.z > 6 || this.has(foe, "pushed")) {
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

  foeWalks(foe, angle) {
    const ahead = { x: foe.x + Math.cos(angle) * (foe.r + 26), y: foe.y + Math.sin(angle) * (foe.r + 26) };
    const block = [ARENA.pit, ...ARENA.posts].find((block) => gap(ahead, block) < block.r + foe.r);
    const turn = block ? (Math.sin(angleTo(foe, block) - angle) > 0 ? -1.3 : 1.3) : 0;
    foe.wish = { x: Math.cos(angle + turn), y: Math.sin(angle + turn) };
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
    }
    this.mark({ type: "fan", x: foe.x, y: foe.y, z: 0, angle, reach: foe.reach * foe.scale + foe.r, width: 0.8, tone: "foe", life: 0.16 });
    const reach = foe.r + target.r + foe.reach * foe.scale * foe.pace ** 0.5;
    if (target.z < 40 && gap(foe, target) < reach) this.hurt(target, foe.hit * foe.scale, "shot");
  }

  fly(shot, dt) {
    shot.life -= dt * shot.pace;
    const out = shot.x < 0 || shot.y < 0 || shot.x > ARENA.width || shot.y > ARENA.height;
    const struck = this.bodies.find((body) => body !== shot && body.kind !== "shot" && body !== shot.owner && !body.down
      && (!body.isFoe || shot.bent) && Math.abs(body.z + 15 - shot.z) < 40 && gap(body, shot) < body.r + shot.r);
    if (struck) this.hurt(struck, 8 * shot.scale * shot.scale * shot.mass ** 0.2 * 1.4 * Math.max(0.5, shot.pace), "shot");
    const blocked = shot.z < 40 && ARENA.posts.some((post) => gap(post, shot) < post.r + shot.r);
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

function pushOut(body, block) {
  const overlap = body.r + block.r - gap(body, block);
  if (overlap <= 0) return false;
  const angle = angleTo(block, body);
  body.x += Math.cos(angle) * overlap;
  body.y += Math.sin(angle) * overlap;
  return true;
}
