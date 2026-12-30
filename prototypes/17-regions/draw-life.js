const LIFE_MOST = 260, LIFE_CELL = 1300;
const FEEL = { harm: 14, least: 0.35, most: 1.6, punch: 0.16, lunge: 0.14, land: 0.16, edge: 0.45 };
const lifeQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
const paintIsCalm = () => Boolean(lifeQuery?.matches);
const lifeBreaks = (kind, body) => ({
  tree: [24, [PAINT.olive, PAINT.oliveLight, PAINT.bark], "leaf", 55], crop: [body.ripe >= 1 ? 9 : 0, [PAINT.wheat, PAINT.wheatLight], "leaf", 14], log: [14, [PAINT.bark, PAINT.woodLight], "chip", 10],
  ironstone: [8, [PAINT.stoneDark, PAINT.stoneLight], "chip", 6], cloudreed: [6, [PAINT.cream, PAINT.stoneLight], "chip", 6], reed: [6, [PAINT.sprout, PAINT.sproutLight], "chip", 6], shell: [8, [PAINT.stoneLight, PAINT.wall], "chip", 6],
  boulder: [16, [PAINT.stone, PAINT.stoneLight, body.ore ? PAINT.ore : PAINT.stoneDark], "chip", 16], fish: [8, [PAINT.riverLight, PAINT.wall], "drop", 4],
})[kind] ?? (body.made ? [12, [PAINT.wood, PAINT.bark], "chip", 14] : body.isHostile ? [14, [PAINT.foe, PAINT.foeLight], "chip", 24] : null);

class Life {
  constructor() { Object.assign(this, { bits: [], known: new Map(), flocks: new Map(), pops: new Map(), time: 0, dt: 0, movers: [], roll: 0, camera: null }); }

  chance() { return paintNoise(++this.roll % 9973, 17); }

  look(world, seen, view, camera) {
    const dt = world.time - this.time, jumped = !this.camera || Math.hypot(camera.x - this.camera.x, camera.y - this.camera.y) > 300;
    Object.assign(this, { time: world.time, dt: clamp(dt, 0, 0.1), camera: { ...camera } });
    if (dt < 0 || dt > 1 || jumped) {
      this.known.clear();
      this.bits.length = 0;
    }
    this.movers = seen.filter(({ kind, isHostile, z }) => (kind === "hero" || isHostile) && !(z > 20));
    const isCalm = paintIsCalm(), now = new Map();
    for (const body of seen) if (!body.house && body.kind !== "shot") {
      const old = this.known.get(body.id) ?? { hp: body.hp, phase: paintNoise(body.id ?? 0, 4) * 6, struckAt: -9, struckBy: 0, swungAt: -9, landedAt: -9, dustAt: 0, level: GROW.levelOf?.(body), hit: body.ready?.hit ?? 0, isDashing: Boolean(body.dashing) };
      const fells = Number.isFinite(old.hp) && body.hp === Infinity && body.kind === "tree";
      if (fells || body.hp < old.hp - 0.01) this.strikes(body, old, isCalm, fells);
      old.phase += this.dt * (body.pace ?? 1) ** 2;
      Object.assign(old, { body, hp: body.hp, x: body.x, y: body.y });
      now.set(body.id, old);
      if (body.kind === "hero") {
        this.acts(body, old, isCalm);
        if (!isCalm) this.treads(world, body, old);
      }
    }
    for (const [id, old] of this.known) if (!now.has(id)) this.leaves(world, old, view, isCalm);
    this.known = now;
    this.bits = this.bits.filter((bit) => world.time - bit.born < bit.life);
    if (!isCalm) this.birds(world, view);
  }

  strikes(body, old, isCalm, fells) {
    const harm = fells ? FEEL.harm : old.hp - body.hp, strong = clamp(harm / FEEL.harm, FEEL.least, FEEL.most), isFresh = this.time - old.struckAt > 0.12;
    if (harm < 0.5) return;
    Object.assign(old, { struckAt: this.time, struckBy: strong });
    const made = lifeBreaks(body.kind, body);
    if (!isCalm && made) this.burst(body, Math.ceil(made[0] * (fells ? 0.6 : 0.3 * strong)), made[1], made[2], made[3] * (body.scale || 1));
    if (isFresh) this.add({ shape: "spark", x: body.x, y: body.y + 1, z: (body.z || 0) + (paintHighest(body) * 0.45) / PAINT_SQUASH, vx: 0, vy: 0, vz: 0, fall: 0, size: (10 + strong * 14) * Math.sqrt(body.scale || 1), spin: this.chance(), life: isCalm ? 0.3 : 0.18, colour: body.kind === "hero" ? SIGNAL.danger : PAINT.clay });
  }

  acts(hero, old, isCalm) {
    const level = GROW.levelOf(hero), hit = hero.ready?.hit ?? 0, isDashing = Boolean(hero.dashing);
    if (hit > old.hit + 0.05) Object.assign(old, { swungAt: this.time, swungTo: hero.facing || 0 });
    if (level > old.level) for (let i = 0; i < 16; i++) {
      const turn = (i / 16) * PAINT_FULL, wide = isCalm ? 46 : 20;
      this.add({ shape: "chip", x: hero.x + Math.cos(turn) * wide, y: hero.y + Math.sin(turn) * wide, z: 20, vx: isCalm ? 0 : Math.cos(turn) * 60, vy: isCalm ? 0 : Math.sin(turn) * 60, vz: isCalm ? 0 : 150 + (i % 4) * 30, fall: isCalm ? 0 : 230, size: 8, spin: turn, colour: i % 2 ? PAINT.wheat : SIGNAL.high, life: 1.3 });
    }
    if (isDashing !== old.isDashing && !hero.ghost && !isCalm) {
      const many = isDashing ? 7 : 5, away = Math.atan2(hero.vy, hero.vx) + Math.PI;
      for (let i = 0; i < many; i++) {
        const turn = isDashing ? away + (i / (many - 1) - 0.5) * 1.6 : (i / many) * PAINT_FULL, speed = 45 + this.chance() * 45;
        this.add({ shape: "puff", x: hero.x + Math.cos(turn) * 10, y: hero.y + Math.sin(turn) * 10, z: 3, vx: Math.cos(turn) * speed, vy: Math.sin(turn) * speed, vz: 16, fall: 0, size: 8, life: 0.45, colour: PAINT.bank });
      }
      if (!isDashing) old.landedAt = this.time;
    }
    Object.assign(old, { level, hit, isDashing });
  }

  leaves(world, { body, x, y }, view, isCalm) {
    const deep = y * PAINT_SQUASH;
    if (isCalm || x < view.left || x > view.right || deep < view.top || deep > view.bottom) return;
    if (body.kind === "chunk") {
      const hero = this.movers.find((one) => one.kind === "hero" && gap(one, body) < 60);
      if (!hero) return;
      this.pops.set(hero.id, this.time);
      return this.burst({ x: hero.x, y: hero.y, z: 30 }, 4, [PAINT.wheat, PAINT.wall], "chip", 20);
    }
    const made = lifeBreaks(body.kind, body);
    if (body.lean > 0.5) [x, y] = [x + Math.cos(body.leanAngle) * 70, y + Math.sin(body.leanAngle) * 70];
    if (made && body.gone !== false) this.burst({ ...body, x, y }, Math.round(made[0] * clamp(body.scale || 1, 0.6, 2)), made[1], made[2], made[3] * (body.scale || 1));
  }

  burst({ x, y, z = 0 }, many, colours, shape, up) {
    for (let i = 0; i < many; i++) {
      const turn = this.chance() * PAINT_FULL, speed = 30 + this.chance() * 110, isLeaf = shape === "leaf";
      this.add({ shape, x: x + Math.cos(turn) * up * 0.4, y: y + 1, z: z + up * (0.4 + this.chance()), vx: Math.cos(turn) * speed, vy: Math.sin(turn) * speed, vz: 60 + this.chance() * 130, fall: isLeaf ? 190 : 480, size: 3 + this.chance() * 3.5, spin: turn, colour: colours[i % colours.length], life: isLeaf ? 1.3 : 0.8 });
    }
  }

  add(bit) {
    if (this.bits.length >= LIFE_MOST) this.bits.shift();
    this.bits.push({ born: this.time, ...bit });
  }

  treads(world, hero, old) {
    const speed = Math.hypot(hero.vx, hero.vy);
    if (hero.wades) {
      if (this.time > old.dustAt) {
        old.dustAt = this.time + (speed > 30 ? 0.28 : 0.8);
        this.add({ shape: "ripple", x: hero.x, y: hero.y, z: 0, vx: 0, vy: 0, vz: 0, fall: 0, size: 14, life: 1.1, colour: PAINT.riverLight });
      }
      return;
    }
    if (speed < 90 || hero.z > 5 || hero.ghost || this.time < old.dustAt || (MAP.isWater(hero.x, hero.y))) return;
    old.dustAt = this.time + (hero.dashing ? 0.035 : 0.17);
    const back = Math.atan2(hero.vy, hero.vx) + Math.PI, side = (this.chance() - 0.5) * 16;
    this.add({ shape: "puff", x: hero.x + Math.cos(back) * 12 + side, y: hero.y + Math.sin(back) * 12, z: 2, vx: Math.cos(back) * 25, vy: Math.sin(back) * 25, vz: 14, fall: 0, size: hero.dashing ? 9 : 5, life: 0.55, colour: PAINT.bank });
  }

  birds(world, view) {
    for (let i = Math.floor(view.left / LIFE_CELL); i <= Math.floor(view.right / LIFE_CELL); i++)
      for (let j = Math.floor(view.top / LIFE_CELL); j <= Math.floor(view.bottom / LIFE_CELL); j++) {
        const key = `${i}:${j}`;
        if (!this.flocks.has(key)) this.flocks.set(key, lifeFlock(i, j));
        const flock = this.flocks.get(key);
        if (!flock.many) continue;
        const near = this.movers.find((one) => gap(one, flock) < 190);
        if (flock.flewAt < 0 && (near || world.jolt > 6)) Object.assign(flock, { flewAt: this.time, away: near ? angleTo(near, flock) : flock.away });
        else if (flock.flewAt >= 0 && !near && this.time - flock.flewAt > 30) flock.flewAt = -1;
      }
  }
}

function lifeFlock(i, j) {
  const x = (i + 0.15 + paintNoise(i, j + 40) * 0.7) * LIFE_CELL, y = ((j + 0.15 + paintNoise(i + 40, j) * 0.7) * LIFE_CELL) / PAINT_SQUASH;
  const fits = ["meadow", "home", "field", "wood"].includes(MAP.regionAt(x, y)) && x > 0 && y > 0 && x < MAP.width && y < MAP.height && MAP.houses.every((house) => gap(house, { x, y }) > house.size);
  return { x, y, flewAt: -1, away: -0.8, many: fits ? 3 + Math.floor(paintNoise(i, j) * 4) : 0 };
}

function paintBirds(ctx, world, life, view) {
  if (paintIsCalm()) return;
  for (const [key, { x, y, flewAt, away, many }] of life.flocks) {
    if (!many || x < view.left - 700 || x > view.right + 700 || y * PAINT_SQUASH < view.top - 700 || y * PAINT_SQUASH > view.bottom + 700) continue;
    const age = flewAt < 0 ? 0 : world.time - flewAt;
    if (age > 4) continue;
    for (let i = 0; i < many; i++) {
      const own = paintNoise(i, key.length + many), turn = away + (own - 0.5) * 0.9, far = Math.max(0, age - own * 0.15) * (230 + own * 90);
      const px = x + Math.cos(i * 2.4) * (14 + i * 9) + Math.cos(turn) * far, py = (y + Math.sin(i * 2.4) * (14 + i * 9) + Math.sin(turn) * far) * PAINT_SQUASH, up = far * 0.55;
      paintBird(ctx, px, py, up, Math.cos(turn) < 0 ? -1 : 1, age ? Math.sin(world.time * 24 + i) : 0, Math.sin(world.time * 2.2 + i * 4) > 0.75);
    }
  }
  ctx.globalAlpha = 1;
}
function paintBird(ctx, x, y, up, side, flap, pecks) {
  ctx.globalAlpha = 0.15;
  paintOval(ctx, x, y + 1, 6, 2.5, PAINT.shadow);
  ctx.globalAlpha = 1;
  const top = y - up - 6, dips = pecks && !up ? 5 : 0;
  paintPoly(ctx, [[x - side * 6, top - 1], [x - side * 13, top - 4], [x - side * 12, top + 1]], PAINT.door, 1);
  paintOval(ctx, x, top, 7.5, 5, PAINT.door);
  paintPoly(ctx, [[x + side * 9, top - 7 + dips], [x + side * 14, top - 4 + dips], [x + side * 9, top - 3 + dips]], PAINT.wheat);
  paintOval(ctx, x + side * 6, top - 5 + dips, 4, 4, PAINT.door);
  paintOval(ctx, x + side * 1.5, top + 1.5, 4, 2.8, PAINT.woodLight);
  if (up) paintPoly(ctx, [[x - 5, top], [x + 4, top], [x - side * 3, top - flap * 13]], PAINT.stoneLight, 2);
}

function paintBits(ctx, world, life, isFlat) {
  for (const bit of life.bits) {
    if ((bit.shape === "ripple") !== isFlat) continue;
    const age = world.time - bit.born, share = age / bit.life, slow = bit.shape === "leaf" ? (1 - Math.exp(-age * 2.5)) / 2.5 : age;
    const z = Math.max(0, bit.z + bit.vz * age - (bit.fall * age * age) / 2), x = bit.x + bit.vx * slow + (bit.shape === "leaf" ? Math.sin(age * 7 + bit.spin) * 6 : 0), y = (bit.y + bit.vy * slow - z) * PAINT_SQUASH;
    ctx.globalAlpha = Math.min(1, (1 - share) * 2.2) * (bit.shape === "puff" ? 0.6 : 1);
    if (bit.shape === "ripple") paintRing(ctx, x, y, bit.size * (1 + share * 2.2), bit.size * (1 + share * 2.2) * 0.5, bit.colour, 3 * (1 - share) + 0.5);
    else if (bit.shape === "puff") paintOval(ctx, x, y, bit.size * (0.7 + share), bit.size * (0.6 + share * 0.8), bit.colour);
    else if (bit.shape === "spark") paintSpark(ctx, x, y, bit, share);
    else if (bit.shape === "leaf") paintOval(ctx, x, y, bit.size * 1.2, bit.size * 0.6, bit.colour, bit.spin + age * 4);
    else if (bit.shape === "drop") paintOval(ctx, x, y, bit.size * 0.55, bit.size * 0.75, bit.colour);
    else paintGem(ctx, x, y, bit.size / 6, bit.colour);
  }
  ctx.globalAlpha = 1;
}

function paintSpark(ctx, x, y, { size, spin, colour }, share) {
  const far = size * (0.7 + share * 0.6), near = far * (0.22 + share * 0.5);
  ctx.globalAlpha = Math.min(1, (1 - share) * 2);
  paintOval(ctx, x, y, near * 0.8, near * 0.8, PAINT.wall);
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const turn = spin * 6 + (i / 7) * PAINT_FULL, cos = Math.cos(turn), sin = Math.sin(turn), half = size * 0.15;
    ctx.moveTo(x + cos * near - sin * half, y + sin * near + cos * half);
    ctx.lineTo(x + cos * far * (i % 2 ? 1 : 1.35), y + sin * far * (i % 2 ? 1 : 1.35));
    ctx.lineTo(x + cos * near + sin * half, y + sin * near - cos * half);
    ctx.closePath();
  }
  ctx.fillStyle = colour;
  ctx.fill();
}

function paintHurtEdge(ctx, world, life, wide, high) {
  const { struckAt = -9, struckBy = 0 } = life.known.get(world.hero?.id) ?? {}, age = (world.time - struckAt) / FEEL.edge;
  if (age < 0 || age >= 1 || world.hero.down) return;
  const thick = (7 + 13 * Math.min(1.2, struckBy)) * Math.min(1, wide / 700 + 0.3);
  ctx.strokeStyle = SIGNAL.danger;
  for (const share of [1, 0.55]) {
    ctx.globalAlpha = (1 - age) * 0.24;
    ctx.lineWidth = thick * 2 * share;
    ctx.strokeRect(0, 0, wide, high);
  }
  ctx.globalAlpha = 1;
}

function paintClouds(ctx, world, view) {
  if (paintIsCalm()) return;
  const wide = 1900, high = 1200, drift = world.time * 14;
  ctx.globalAlpha = 0.045;
  ctx.fillStyle = PAINT.shadow;
  for (let i = Math.floor((view.left - drift - 400) / wide); i <= (view.right - drift + 400) / wide; i++)
    for (let j = Math.floor((view.top - 300) / high); j <= (view.bottom + 300) / high; j++) {
      const x = (i + paintNoise(i, j + 70) * 0.7) * wide + drift, y = (j + paintNoise(i + 70, j) * 0.7) * high;
      ctx.beginPath();
      for (const [dx, dy, r] of [[0, 0, 210], [170, 30, 160], [-180, 40, 150], [60, -55, 150]]) {
        ctx.moveTo(x + dx + r, y + dy);
        ctx.ellipse(x + dx, y + dy, r, r * 0.45, 0, 0, PAINT_FULL);
      }
      ctx.fill();
    }
  ctx.globalAlpha = 1;
}

function paintSmoke(ctx, world, { x, y, size }) {
  if (paintIsCalm()) return;
  const unit = size / 110;
  for (let i = 0; i < 4; i++) {
    const age = (world.time * 0.22 + i / 4 + x * 0.013) % 1;
    ctx.globalAlpha = Math.min(age * 5, 1 - age) * 0.5;
    paintOval(ctx, x + (22 + Math.sin(age * 5 + i) * 5 + age * 16) * unit, y * PAINT_SQUASH - (106 + age * 62) * unit, (5 + age * 10) * unit, (4 + age * 8) * unit, PAINT.wall);
  }
  ctx.globalAlpha = 1;
}

const lifeHeft = (body) => clamp(lawLevel(body, "weight") * 0.5, -1, 1);

function lifePose(body, life, world) {
  const known = life.known.get(body.id), isLively = body.kind === "hero" || body.isHostile, dent = lifeHeft(body), heft = isLively ? 0 : dent, isCalm = paintIsCalm();
  const age = known ? world.time - known.struckAt : 9, phase = known?.phase ?? world.time, bounce = lawLevel(body, "bounce");
  const strong = known?.struckBy ?? 0, shiver = isCalm || age > 0.5 ? 0 : Math.sin(age * 46) * (0.5 - age) * 0.24 * Math.min(1.2, strong);
  const punch = isCalm || age > FEEL.punch ? 0 : (1 - age / FEEL.punch) * 0.13 * strong;
  const swung = isCalm ? 9 : world.time - (known?.swungAt ?? -9), reach = swung > FEEL.lunge ? 0 : Math.sin((swung / FEEL.lunge) * Math.PI) * 7;
  const landed = world.time - (known?.landedAt ?? -9), land = isCalm || landed > FEEL.land ? 0 : Math.sin((landed / FEEL.land) * Math.PI) * 0.12;
  const popped = body.kind === "hero" ? world.time - (life.pops.get(body.id) ?? -9) : 9, pop = isCalm || popped > 0.28 ? 0 : Math.sin((popped / 0.28) * Math.PI) * 0.1;
  const spring = bounce > LAW_LEAST ? (7 + (isCalm ? 2 : Math.abs(Math.sin(world.time * 4.5 + (body.id ?? 0))) * 6)) * lawStrong(bounce) : 0;
  const slump = bounce < -LAW_LEAST ? (isCalm ? 0.12 : Math.sin(world.time * 2.2 + (body.id ?? 0)) * 0.14) * lawStrong(bounce) : 0;
  return { phase, heft, dent, shiver, pop: pop + punch + land - (known?.isDashing && !isCalm ? 0.06 : 0), slump, lungeX: Math.cos(known?.swungTo ?? 0) * reach, lungeY: Math.sin(known?.swungTo ?? 0) * reach * PAINT_SQUASH, rise: spring + (heft < -0.15 ? -heft * (isCalm ? 7 : 7 + Math.sin(phase * 1.8) * 4) : 0) };
}

function paintLifeTell(ctx, body, pose, world, isUnder) {
  const { x } = body, y = body.y * PAINT_SQUASH, r = Math.max(10, body.r || 14);
  if (isUnder) {
    if (pose.dent < 0.1 || body.z > 6) return;
    const deep = Math.min(1, pose.dent * 2);
    ctx.globalAlpha = 0.18 + deep * 0.24;
    paintOval(ctx, x, y + 1, r * 1.4, r * 0.66, PAINT.bark);
    ctx.globalAlpha = 1;
    for (const turn of [0.35, 1.3, 2.5, 3.6, 5.2]) paintLine(ctx, [[x + Math.cos(turn) * r * 1.2, y + Math.sin(turn) * r * 0.55], [x + Math.cos(turn + 0.12) * r * (1.5 + deep * 0.3), y + Math.sin(turn + 0.12) * r * (0.7 + deep * 0.14)]], PAINT.barkLight, 2.5);
    return;
  }
  const level = lawLevel(body, "speed"), pace = body.pace ?? 1;
  if (level <= LAW_LEAST) return;
  ctx.globalAlpha = Math.min(0.85, 0.3 + level * 0.6);
  const foot = y - (body.z || 0) * PAINT_SQUASH;
  for (let i = 0; i < 3; i++) {
    const slide = paintIsCalm() ? 0.5 : (pose.phase * 1.3 + i * 0.33) % 1, up = 6 + i * 11 * (body.scale || 1), side = lawWide(body) * 0.9 + 4 + slide * 10;
    paintLine(ctx, [[x - side, foot - up], [x - side - 9 * pace, foot - up]], LAW_TONES.speed, 2.6);
    paintLine(ctx, [[x + side, foot - up - 5], [x + side + 9 * pace, foot - up - 5]], LAW_TONES.speed, 2.6);
  }
  ctx.globalAlpha = 1;
}
