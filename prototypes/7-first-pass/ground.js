Object.assign(KINDS, {
  cart: { r: 28, hp: Infinity, mass: 3, walkSpeed: 0, grip: 0 },
  boulder: { r: 34, hp: Infinity, mass: 6, walkSpeed: 0, grip: 0 },
});
const ICE = 0.18, CHEER = 0.25;
const CART = { hit: 4, grip: 45, walked: 170, rams: 170, harm: 0.13, shove: 380 };
const WIND = { warn: 1.6, lasts: 2.2, every: 9, speed: 150, shelter: 100 };
const FALL = { height: 800, r: 66, harm: 20, toFoes: 30, shove: 330, most: 8, warn: 1.35 };
const ROLL = { speed: 400, warn: 1.6, lasts: 7 };
const STAND_INS = { digger: "ram", giant: "ram" };

const tracks = new WeakMap();
function trackOf(rail) {
  if (tracks.has(rail)) return tracks.get(rail);
  let long = 0;
  const parts = rail.points.slice(1).map(([x, y], i) => {
    const [fromX, fromY] = rail.points[i], size = Math.hypot(x - fromX, y - fromY), part = { x: fromX, y: fromY, angle: Math.atan2(y - fromY, x - fromX), from: long, size };
    long += size;
    return part;
  });
  tracks.set(rail, { parts, long });
  return tracks.get(rail);
}
function spotOn(rail, along) {
  const { parts } = trackOf(rail), part = parts.findLast(({ from }) => from <= along) ?? parts[0], on = along - part.from;
  return { x: part.x + Math.cos(part.angle) * on, y: part.y + Math.sin(part.angle) * on, angle: part.angle };
}
function alongOf(rail, at, near) {
  let best = near, least = Infinity;
  for (const { x, y, angle, from, size } of trackOf(rail).parts) {
    const on = clamp((at.x - x) * Math.cos(angle) + (at.y - y) * Math.sin(angle), 0, size);
    const away = Math.hypot(x + Math.cos(angle) * on - at.x, y + Math.sin(angle) * on - at.y);
    if (away < least && Math.abs(from + on - near) < 120) { best = from + on; least = away; }
  }
  return best;
}

const isIn = ({ x, y, width, height, r }, at) => (r ? gap({ x, y }, at) < r : at.x > x && at.y > y && at.x < x + width && at.y < y + height);

class Land extends World {
  setPlace(place) {
    super.setPlace(place);
    Object.assign(this, { cameAt: this.time ?? 0, goal: null, pressAt: Infinity, turnsAt: [], looksAt: 0 });
  }

  furnish() {
    const { goal, rails = [] } = this.place;
    rails.forEach((rail, i) => { for (const share of rail.carts ?? []) this.addCart(i, share); });
    this.goal = goal ? GOALS[goal.kind].start(this, goal) : null;
  }

  get fighters() { return this.foes.filter(({ kind, gone }) => kind !== "den" && !gone); }
  get goalMet() { return !this.goal || Boolean(this.goal.done); }
  get isQuiet() { return !this.fighters.length && this.wave >= (this.place.waves?.length ?? 0); }
  mayCome() { return !this.fighters.length || (!this.goalMet && this.time > this.pressAt && this.fighters.length < 3 + 3 * this.players.length); }
  errandOf(hero) { return this.goalMet || this.cleared ? null : GOALS[this.goal.kind].errand?.(this, this.goal, hero) ?? null; }

  waveNow(wave) {
    this.pressAt = this.time + (this.place.presses ?? 30);
    return Object.entries(wave).map(([kind, many]) => [KINDS[kind] ? kind : STAND_INS[kind], many]).filter(([kind]) => kind);
  }

  spotsNow() {
    const dens = this.foes.filter(({ kind }) => kind === "den").map(({ x, y }) => [x, y]);
    return dens.length ? dens : this.place.entries;
  }

  cheer({ x, y }, text) {
    for (const hero of this.heroes) if (!hero.down) hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * CHEER);
    this.mark({ type: "word", body: { x, y, z: 0, r: 20 }, text, tone: "react", life: 1.1 });
  }

  meetGoal() {
    this.goal.done = true;
    const left = this.place.waves.slice(this.wave).flatMap((wave) => this.waveNow(wave)).reduce((sum, [kind, many]) => sum + (WORTH[kind] ?? 0) * this.manyOf(kind, many), 0);
    this.wave = this.place.waves.length;
    if (left) this.gain(left);
  }

  get ways() {
    if (!this.paths?.fits(this.place)) this.paths = new Ways(this.place);
    return this.paths;
  }

  wayFor(body, to) { return angleTo(body, this.ways.toward(body, to)); }

  foeWalks(foe, angle, pace = 1) {
    const target = nearestTo(foe, this.heroes.filter(({ down }) => !down));
    if (!target || this.ways.isClear(foe, target)) return super.foeWalks(foe, angle, pace);
    const way = this.wayFor(foe, target);
    foe.wish = { x: Math.cos(way) * pace, y: Math.sin(way) * pace };
  }

  step(dt, input) {
    super.step(dt, input);
    if (this.over) return;
    this.freeTheStuck();
    if (this.cleared) return this.clearAir();
    if (!this.wave || this.wave > this.place.waves.length) return;
    for (const [i, ground] of (this.place.ground ?? []).entries()) GROUND[ground.kind]?.(this, ground, dt, i);
    if (!this.goalMet) GOALS[this.goal.kind].step(this, this.goal, dt);
  }

  clearAir() { for (const body of this.bodies) if (body.falling || body.kind === "boulder") this.crumble(body); }

  freeTheStuck() {
    if (this.time < this.looksAt) return;
    this.looksAt = this.time + 0.5;
    for (const body of this.bodies) {
      if ((body.kind !== "hero" && !body.isFoe) || body.z > 0 || body.ghost || body.under || body.dashing || this.overPit(body) || this.ways.isJoined(body)) continue;
      body.lost = (body.lost ?? 0) + 1;
      if (body.lost > 2) Object.assign(body, this.ways.nearestJoined(body), { lost: 0 });
    }
  }

  isTurn(i, every, first) {
    this.turnsAt[i] ??= this.time + first;
    if (this.time < this.turnsAt[i]) return false;
    this.turnsAt[i] = this.time + every * (0.85 + this.random() * 0.3);
    return true;
  }

  isOnIce(body) { return Boolean(this.place.ground?.some((ground) => ground.kind === "ice" && isIn(ground, body))); }

  walk(body, dt) {
    const { grip } = body;
    if (body.z <= 6 && this.isOnIce(body)) body.grip *= ICE;
    super.walk(body, dt);
    body.grip = grip;
  }

  windAt({ every = WIND.every }, time = this.time) {
    const now = (time - this.cameAt) % every, blows = every - WIND.lasts, warns = blows - WIND.warn;
    return { warn: now > warns && now < blows ? (now - warns) / WIND.warn : 0, blow: now >= blows ? Math.min(1, (now - blows) * 4, (every - now) * 4) : 0 };
  }

  isSheltered(body, angle) {
    return this.place.posts.some((post) => {
      const x = body.x - post.x, y = body.y - post.y, along = x * Math.cos(angle) + y * Math.sin(angle);
      return along > 0 && along < post.r + WIND.shelter && Math.abs(y * Math.cos(angle) - x * Math.sin(angle)) < post.r + 4;
    });
  }

  addCart(railId, share, extra = {}) {
    const rail = this.place.rails[railId], along = trackOf(rail).long * share, { x, y, angle } = spotOn(rail, along);
    return this.add("cart", x, y, { railId, along, facing: angle, ...extra });
  }

  push(body, angle, impulse, passed) {
    const isMine = Boolean(this.acting);
    if (body.kind === "cart" && isMine) body.by = this.acting;
    super.push(body, angle, impulse * ((body.kind === "cart" && !body.escorted) || body.kind === "boulder" ? (isMine ? CART.hit : 1) : 1), passed);
  }

  travel(body, dt) {
    if (body.kind === "cart") return this.roll(body, dt);
    if (body.kind === "boulder" && this.time < body.rollsAt) return Object.assign(body, { vx: 0, vy: 0 });
    super.travel(body, dt);
    if (body.kind !== "boulder") return;
    if (!body.rolling) Object.assign(body, { rolling: true, warns: [], vx: Math.cos(body.facing) * ROLL.speed, vy: Math.sin(body.facing) * ROLL.speed });
    else if (this.time > body.rollsAt + ROLL.lasts || Math.hypot(body.vx, body.vy) < 60) this.crumble(body);
  }

  roll(cart, dt) {
    const rail = this.place.rails[cart.railId], { long } = trackOf(rail), { angle } = spotOn(rail, cart.along);
    let speed = cart.vx * Math.cos(angle) + cart.vy * Math.sin(angle);
    if (cart.escorted) speed = clamp(speed + clamp((cart.wants ?? 0) - speed, -160 * dt, 160 * dt), -40, 150);
    else {
      const shoved = alongOf(rail, cart, cart.along) - cart.along;
      if (Math.abs(shoved) > 0.02 && Math.abs(speed) < CART.walked) speed += clamp(shoved * 40, -14, 14);
      speed -= Math.sign(speed) * Math.min(Math.abs(speed), CART.grip * cart.hold * dt);
      speed = clamp(speed, -TOP_SPEED, TOP_SPEED);
    }
    const along = cart.along + speed * cart.pace * dt;
    cart.along = clamp(along, 0, long);
    if (along !== cart.along) {
      if (Math.abs(speed) > 250) this.mark({ type: "pulse", x: cart.x, y: cart.y, r: 50, tone: "crash", life: 0.3 });
      speed *= cart.escorted ? 0 : -0.4;
    }
    const spot = spotOn(rail, cart.along);
    Object.assign(cart, { x: spot.x, y: spot.y, facing: spot.angle, vx: Math.cos(spot.angle) * speed, vy: Math.sin(spot.angle) * speed });
    if (Math.abs(speed) * cart.pace > CART.rams && !cart.ghost) this.ram(cart, speed);
  }

  ram(cart, speed) {
    const swift = Math.abs(speed) * cart.pace, way = cart.facing + (speed < 0 ? Math.PI : 0);
    for (const foe of this.foes) {
      if (foe.gone || foe.ghost || foe.under || this.has(foe, "rammed") || Math.abs(foe.z - cart.z) > 40 || gap(foe, cart) > foe.r + cart.r + 5) continue;
      this.set(foe, "rammed", 0.5);
      this.as(cart.by?.gone ? null : cart.by, () => {
        this.push(foe, way + (Math.sin(angleTo(cart, foe) - way) > 0 ? 0.4 : -0.4), CART.shove * Math.sqrt(foe.mass));
        this.hurt(foe, Math.min(60, swift * CART.harm * Math.sqrt(cart.mass / 3)), "crash");
      });
      this.announceEvent("crashed", foe);
    }
  }

  crush(a, b) {
    const big = a.r > b.r ? a : b;
    if (["cart", "den"].includes(big.kind) && big.scale < 1.05) return;
    super.crush(a, b);
  }

  crumble(body) {
    if (body.gone) return;
    body.gone = true;
    this.mark({ type: "pulse", x: body.x, y: body.y, r: body.r * 1.8, tone: "shock", life: 0.35 });
    this.mark({ type: "dust", x: body.x, y: body.y, r: body.r, life: 0.6 });
  }

  hitWall(body, axis) {
    if (body.kind === "boulder" && body.rolling) return this.crumble(body);
    super.hitWall(body, axis);
  }

  dropIn(body) {
    if (body.kind === "boulder") return this.crumble(body);
    super.dropIn(body);
  }

  dropRock(x, y) {
    const loose = this.bodies.filter((body) => body.loose && !body.gone && !body.falling);
    if (loose.length >= FALL.most) this.crumble(loose[0]);
    const seconds = Math.sqrt((2 * FALL.height) / GRAVITY);
    return this.add("rock", x, y, { z: FALL.height, loose: true, falling: true, warns: [{ x, y, r: FALL.r, from: this.time, at: this.time + seconds }] });
  }

  land(body, fallSpeed) {
    if (!body.falling) return super.land(body, fallSpeed);
    Object.assign(body, { falling: false, warns: [], vx: 0, vy: 0 });
    super.land(body, Math.min(fallSpeed, 200));
    this.jolt = Math.max(this.jolt, 6);
    this.mark({ type: "pulse", x: body.x, y: body.y, r: FALL.r, tone: "shock", life: 0.4 });
    for (const other of this.bodies) {
      if (other === body || other.gone || other.ghost || other.under || other.kind === "shot" || other.z > 60 || gap(other, body) > FALL.r + other.r * 0.6) continue;
      if (other.kind !== "cart") this.push(other, gap(other, body) > 1 ? angleTo(body, other) : this.random() * 6, FALL.shove * Math.sqrt(other.mass));
      if (other.kind === "hero" || (other.isFoe && other.kind !== "den")) this.hurt(other, other.kind === "hero" ? FALL.harm : FALL.toFoes, "crash");
    }
  }
}

const GROUND = {
  wind(world, ground, dt) {
    const { blow } = world.windAt(ground), { angle } = ground;
    if (!blow) return;
    for (const body of world.bodies) {
      if (body.gone || body.ghost || body.under || body.isBoss || ["cart", "boulder", "den"].includes(body.kind) || !isIn(ground, body) || world.isSheltered(body, angle)) continue;
      const share = Math.min(2, (body.flung / body.mass ** 0.8) * (body.z > 6 ? 1.6 : 1)) * (body.kind === "hero" ? 1 : 0.8);
      const { width, height } = world.place;
      body.x = clamp(body.x + Math.cos(angle) * WIND.speed * share * blow * dt, body.r, width - body.r);
      body.y = clamp(body.y + Math.sin(angle) * WIND.speed * share * blow * dt, body.r, height - body.r);
      if (body.z <= 0 && body.kind !== "shot" && !body.dashing && world.overPit(body)) world.dropIn(body);
    }
  },

  fall(world, ground, dt, i) {
    if (!world.isTurn(i, ground.every, 3)) return;
    const { place, random } = world, heroes = world.players.filter(({ down }) => !down);
    for (let many = 0; many < Math.ceil(world.players.length / 2); many++) for (let tries = 0; tries < 8; tries++) {
      const hero = random() < 0.65 && pick(heroes, random), spread = () => (random() - 0.5) * 70;
      const at = hero ? { x: hero.x + spread(), y: hero.y + spread() } : { x: ground.x + random() * ground.width, y: ground.y + random() * ground.height };
      const isFit = isIn(ground, at) && !world.overPit(at) && at.x > 30 && at.y > 30 && at.x < place.width - 30 && at.y < place.height - 30 && place.posts.every((post) => gap(at, post) > post.r + 18);
      if (!isFit) continue;
      world.dropRock(at.x, at.y);
      break;
    }
  },

  boulders(world, ground, dt, i) {
    if (!world.isTurn(i, ground.every, 3)) return;
    const { lanes } = ground, heroes = world.players.filter(({ down }) => !down), { random } = world;
    const isAimed = (lane) => heroes.some((hero) => Math.abs((hero.y - lane.y) * Math.cos(lane.angle) - (hero.x - lane.x) * Math.sin(lane.angle)) < 80);
    const left = [...lanes];
    for (let many = 0; many < Math.min(left.length - 1, Math.ceil(world.players.length / 2)); many++) {
      const near = left.filter(isAimed), lane = pick(near.length && random() < 0.6 ? near : left, random);
      left.splice(left.indexOf(lane), 1);
      const at = world.time + ROLL.warn;
      world.add("boulder", lane.x, lane.y, { facing: lane.angle, rollsAt: at, warns: [{ x: lane.x, y: lane.y, angle: lane.angle, reach: lane.reach, wide: KINDS.boulder.r, from: world.time, at }] });
    }
  },
};
