const THING_SECONDS = { glowrock: 200, cairn: 300, cloudreed: 150, ironstone: 200, reed: 120, shell: 150, tree: 180, crop: 120, fish: 80, boulder: 180, chunk: 200, dropped: 600 };
const TREE_FALL = { seconds: 0.75, long: 105, harm: 13, shove: 260 };
const FISH = { senses: 135, hears: 320, thinks: 0.2, near: 95, dries: 2.5, gives: 9, swims: 0.35 };
const CHUNK = { near: 125, speed: 210, waits: 0.35, most: 150, hop: 200 };
const LOG_WOOD = 8, CROP_HEALTH = 12;
const LOG_PILE = { most: 24, within: 700 };
const thingSenses = { world: null, time: -1, heroes: [], loud: [] };

const thingRound = (value) => Math.max(1, Math.round(value));
const thingBulk = (body) => Math.max(0.35, (body.r / THINGS[body.kind].r) * (1 + clamp(body.tall, -0.8, 3) * 0.45));

function thingAround(world) {
  if (thingSenses.world === world && thingSenses.time === world.time) return thingSenses;
  const heroes = world.bodies.filter((body) => body.kind === "hero" && !body.down && !body.gone);
  const loud = world.bodies.filter((body) => body.noise > CHANGED && !body.gone);
  return Object.assign(thingSenses, { world, time: world.time, heroes, loud });
}

function thingSlept(world, body, seconds) {
  const fellAsleep = world.time - seconds;
  const changedUntil = Math.max(fellAsleep, ...Object.values(body.dials ?? {}).map(({ until }) => until));
  const changed = Math.min(seconds, changedUntil - fellAsleep);
  return changed * body.pace + seconds - changed;
}

function thingScatter(world, body, item, total, heading = 0) {
  const pieces = Math.min(4, total);
  for (let i = 0; i < pieces; i++) {
    const angle = heading + ((i + 0.5) / pieces) * Math.PI * 2 + world.random() * 0.6, speed = 90 + world.random() * 70;
    world.add("chunk", body.x + Math.cos(angle) * 8, body.y + Math.sin(angle) * 8, {
      item, count: Math.floor(total / pieces) + (i < total % pieces ? 1 : 0), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, vz: 170, z: 4, by: body.by,
    });
  }
}

const thingPays = (world, body, what, amount) => { if (body.by && !body.by.gone) world.pay(body.by, what, amount); };
const thingDials = (body) => Object.fromEntries(Object.entries(body.dials ?? {}).map(([law, dial]) => [law, { ...dial }]));

function thingRegrows(world, body) {
  const { x, y } = body.home ?? body;
  world.add("seed", x, y, { buried: true, ghost: true, grows: body.kind, growsSize: body.size ?? 1, growsOre: Boolean(body.ore), wait: THING_SECONDS[body.kind] });
}

function seedGrows(world, seed, seconds) {
  seed.wait -= seconds;
  if (seed.wait > 0 || seed.gone) return;
  seed.gone = true;
  world.add(seed.grows, seed.x, seed.y, { size: seed.growsSize, ...(seed.grows === "boulder" && { ore: seed.growsOre }) });
}

function logsThin(world, at) {
  const logs = world.bodies.filter((body) => body.kind === "log" && !body.gone && gap(body, at) < LOG_PILE.within);
  if (logs.length <= LOG_PILE.most) return;
  const lonely = (log) => Math.min(...world.players.map((hero) => gap(hero, log)));
  THINGS.log.broken(world, logs.reduce((far, log) => (lonely(log) > lonely(far) ? log : far)));
}

function treeFalls(world, tree, seconds) {
  tree.fallAge += seconds;
  tree.lean = clamp(tree.fallAge / TREE_FALL.seconds, 0, 1) ** 2;
  if (tree.fallAge < TREE_FALL.seconds || tree.gone) return;
  tree.gone = true;
  const { by, bulk, heft, leanAngle: angle } = tree, long = TREE_FALL.long * bulk, half = 15 * Math.min(2.5, bulk);
  const land = () => {
    const area = { points: [ahead(tree, angle, 0, -half), ahead(tree, angle, long, -half), ahead(tree, angle, long, half), ahead(tree, angle, 0, half)] };
    world.mark({ type: "area", points: area.points, tone: "shock", life: 0.35 });
    world.jolt = Math.max(world.jolt ?? 0, Math.min(14, 5 * bulk));
    for (const body of world.foes) {
      if (body === tree || body.gone || body.ghost || body.z > 60 || !covers(area, body)) continue;
      world.push(body, angle, TREE_FALL.shove * Math.sqrt(bulk));
      world.hurt(body, TREE_FALL.harm * bulk * Math.sqrt(heft), "topple");
    }
    const at = ahead(tree, angle, long * 0.55, 0);
    world.add("stump", tree.x, tree.y, { treeSize: tree.size ?? 1, look: tree.look });
    world.add("log", at.x, at.y, { stamp: tree.stamp, size: clamp(Math.sqrt(bulk), 0.6, 1.6), wood: world.harvest(by, Math.max(2, thingRound(LOG_WOOD * bulk))), look: tree.look, facing: angle, dials: tree.trunkDials ?? {}, by });
    logsThin(world, at);
  };
  if (by && !by.gone) world.as(by, land);
  else land();
}

function stumpGrows(world, stump, seconds) {
  stump.grown = (stump.grown ?? 0) + seconds / THING_SECONDS.tree;
  if (stump.grown < 1 || stump.gone) return;
  stump.gone = true;
  world.add("tree", stump.x, stump.y, { size: stump.treeSize ?? 1, look: stump.look });
}

function cropRipens(crop, seconds) {
  crop.ripe = Math.min(1, (crop.ripe ?? 0) + seconds / THING_SECONDS.crop);
  if (crop.ripe < 1) crop.hp = Infinity;
  else if (!Number.isFinite(crop.hp) || crop.hp === null) Object.assign(crop, { hp: CROP_HEALTH, maxHp: CROP_HEALTH });
}

function fishCaught(world, fish, hero) {
  if (fish.gone) return;
  Object.assign(fish, { gone: true, by: hero });
  world.give(hero, goodsKey(stampOf(fish), "fish"), world.harvest(hero, thingRound((fish.size ?? 1) * fish.scale ** 1.5)));
  world.pay(hero, "fish", 1);
  world.mark({ type: "pulse", x: fish.x, y: fish.y, r: 26, tone: "power" });
  thingRegrows(world, fish);
}

function fishSwims(world, fish) {
  const { heroes, loud } = thingAround(world);
  let x = 0, y = 0, fright = 0;
  const flee = (from, reach) => {
    const away = gap(fish, from);
    if (from === fish || away > reach) return;
    const share = 1.2 - away / reach;
    x += ((fish.x - from.x) / (away || 1)) * share;
    y += ((fish.y - from.y) / (away || 1)) * share;
    fright = 1;
  };
  if (fish.noise >= -CHANGED) {
    for (const hero of heroes) flee(hero, FISH.senses * clamp(1 + hero.noise * 0.6, 0.15, 2));
    for (const body of loud) flee(body, FISH.hears);
  }
  if (!fright) {
    const turn = world.time * 0.25 + Math.floor(fish.home.x / 400), own = fish.id * 2.4;
    const away = gap(fish, fish.home) || 1, inward = Math.min(1.5, away / 130) / away;
    x = Math.cos(turn) + (fish.home.x - fish.x) * inward + Math.cos(own) * 0.35;
    y = Math.sin(turn) + (fish.home.y - fish.y) * inward + Math.sin(own) * 0.35;
  }
  const heading = Math.atan2(y, x), look = fish.r + 22;
  const open = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6].find((turn) => MAP.isWater(fish.x + Math.cos(heading + turn) * look, fish.y + Math.sin(heading + turn) * look));
  const pace = open === undefined ? 0 : fright ? 1 : FISH.swims;
  fish.facing = heading + (open ?? 0);
  fish.wish = { x: Math.cos(fish.facing) * pace, y: Math.sin(fish.facing) * pace };
}

function fishFlops(world, fish, dt) {
  fish.wish = { x: 0, y: 0 };
  if (!fish.flopping) Object.assign(fish, { flopping: true, dry: 0, watched: 0 });
  fish.dry += dt;
  const hero = nearestTo(fish, thingAround(world).heroes);
  if (hero && gap(hero, fish) < FISH.near + fish.r) fish.watched += dt;
  if (fish.watched > FISH.dries) return fishCaught(world, fish, hero);
  if (fish.dry < FISH.gives) return;
  const wet = fish.swamX === undefined ? fish.home : { x: fish.swamX, y: fish.swamY };
  fish.facing = angleTo(fish, wet);
  fish.wish = { x: Math.cos(fish.facing) * 0.4, y: Math.sin(fish.facing) * 0.4 };
}

const THINGS = {
  tree: {
    r: 20, hp: 15, mass: 2.6, grip: 900, rooted: true, walkSpeed: 0,
    step(world, tree, dt) { if (tree.fallAge !== undefined) treeFalls(world, tree, dt); },
    wake(world, tree) { if (tree.fallAge !== undefined) treeFalls(world, tree, TREE_FALL.seconds); },
    broken(world, tree) {
      const { by } = tree, bulk = thingBulk(tree);
      Object.assign(tree, {
        gone: false, hp: Infinity, fallAge: 0, stamp: stampOf(tree), bulk, heft: clamp(tree.mass / tree.baseMass, 0.4, 3), trunkDials: thingDials(tree),
        leanAt: undefined, leanAngle: by ? angleTo(by, tree) : world.random() * Math.PI * 2,
      });
      world.set(tree, "toppled", TREE_FALL.seconds * 2);
      thingPays(world, tree, "tree", bulk);
    },
  },
  stump: {
    r: 13, hp: Infinity, mass: 4, grip: 900, rooted: true, soft: true, walkSpeed: 0,
    step(world, stump, dt) { stumpGrows(world, stump, dt * stump.pace); },
    wake(world, stump, seconds) { stumpGrows(world, stump, thingSlept(world, stump, seconds)); },
  },
  log: {
    r: 17, hp: 160, mass: 2, grip: 160, top: 150, rooted: false, walkSpeed: 0,
    step(world, log) {
      if (log.gone || !MAP.isHome(log.x, log.y)) return;
      const hero = log.by && !log.by.gone ? log.by : nearestTo(log, thingAround(world).heroes);
      if (!hero) return;
      log.gone = true;
      const wood = log.wood ?? LOG_WOOD;
      const item = goodsKey(stampOf(log) || log.stamp, "wood");
      world.give(hero, item, wood);
      world.pay(hero, "log", wood / LOG_WOOD);
      world.mark({ type: "pulse", x: log.x, y: log.y, r: 60, tone: "power" });
      world.mark({ type: "word", body: { x: log.x, y: log.y, z: 0, r: 16 }, text: `+${wood} ${goodsName(item)}`, life: 1 });
    },
    touched(world, log, hero) { log.by = hero; },
    broken(world, log) {
      log.gone = true;
      thingScatter(world, log, goodsKey(stampOf(log) || log.stamp, "wood"), thingRound((log.wood ?? LOG_WOOD) * 0.4));
    },
  },
  crop: {
    r: 13, hp: Infinity, mass: 1, grip: 900, rooted: true, soft: true, walkSpeed: 0,
    step(world, crop, dt) { cropRipens(crop, dt * crop.pace); },
    wake(world, crop, seconds) { cropRipens(crop, thingSlept(world, crop, seconds)); },
    broken(world, crop) {
      if ((crop.ripe ?? 0) < 1) return void Object.assign(crop, { gone: false, hp: Infinity });
      crop.gone = true;
      const share = crop.scale ** 1.7, food = world.harvest(crop.by, thingRound(share));
      thingScatter(world, crop, goodsKey(stampOf(crop), "food"), food);
      world.add("soil", crop.x, crop.y, {});
      thingPays(world, crop, "crop", share);
    },
  },
  soil: {
    r: 13, hp: 1, mass: 1, grip: 900, rooted: true, soft: true, walkSpeed: 0,
    broken(world, soil) {
      soil.gone = true;
      world.add("crop", soil.x, soil.y, { ripe: 0, by: soil.by });
      world.mark({ type: "pulse", x: soil.x, y: soil.y, r: 22, tone: "power" });
    },
  },
  fish: {
    r: 10, hp: 12, mass: 0.5, grip: 330, rooted: false, walkSpeed: 130,
    step(world, fish, dt) {
      fish.home ??= { x: fish.x, y: fish.y };
      const aloft = fish.z > 6;
      if (aloft || world.has(fish, "pushed") || world.has(fish, "swept") || world.speedOf(fish) > 190) fish.forcedUntil = world.time + 0.3;
      if (!MAP.isWater(fish.x, fish.y)) {
        const strayed = !fish.flopping && fish.swamX !== undefined && !(fish.forcedUntil > world.time);
        if (strayed) return void Object.assign(fish, { x: fish.swamX, y: fish.swamY, vx: 0, vy: 0 });
        if (aloft) return void (fish.wish = { x: 0, y: 0 });
        return fishFlops(world, fish, dt);
      }
      fish.swamX = fish.x;
      fish.swamY = fish.y;
      fish.flopping = false;
      if (aloft) return void (fish.wish = { x: 0, y: 0 });
      if (world.time < (fish.thinksAt ?? 0)) return;
      fish.thinksAt = world.time + FISH.thinks * (0.7 + world.random() * 0.6);
      fishSwims(world, fish);
    },
    touched(world, fish, hero) {
      const isHelpless = fish.pace < 0.7 || fish.noise < -CHANGED || Math.max(fish.sticky, hero.sticky) > CHANGED;
      if (fish.flopping || isHelpless) fishCaught(world, fish, hero);
    },
    broken(world, fish) {
      fish.gone = true;
      thingScatter(world, fish, goodsKey(stampOf(fish), "fish"), world.harvest(fish.by, thingRound((fish.size ?? 1) * fish.scale ** 1.5)));
      thingPays(world, fish, "fish", 1);
      thingRegrows(world, fish);
    },
  },
  boulder: {
    r: 24, hp: 24, mass: 3, grip: 100, rooted: false, walkSpeed: 0,
    step(world, boulder) { boulder.home ??= { x: boulder.x, y: boulder.y }; },
    broken(world, boulder) {
      boulder.gone = true;
      const bulk = thingBulk(boulder);
      thingScatter(world, boulder, goodsKey(stampOf(boulder), "stone"), world.harvest(boulder.by, thingRound(4 * bulk)));
      if (boulder.ore) thingScatter(world, boulder, goodsKey(GROW.marksOre(boulder.by) ? stampOf(boulder) : "", "ore"), world.harvest(boulder.by, thingRound(2 * bulk)), 0.8);
      thingPays(world, boulder, boulder.ore ? "ore" : "boulder", bulk);
      thingRegrows(world, boulder);
    },
  },
  reed: {
    r: 12, hp: 6, mass: 1, grip: 900, rooted: true, soft: true, walkSpeed: 0,
    broken(world, reed) {
      reed.gone = true;
      thingScatter(world, reed, "reeds", world.harvest(reed.by, 3));
      thingRegrows(world, reed);
    },
  },
  cloudreed: {
    r: 12, hp: 6, mass: 1, grip: 900, rooted: true, soft: true, walkSpeed: 0,
    broken(world, reed) {
      reed.gone = true;
      thingScatter(world, reed, "cloud-wool", world.harvest(reed.by, 2));
      thingRegrows(world, reed);
    },
  },
  ironstone: {
    r: 16, hp: 24, mass: 4, grip: 900, rooted: true, walkSpeed: 0,
    broken(world, rock) {
      rock.gone = true;
      thingScatter(world, rock, "sky-iron", world.harvest(rock.by, 2));
      thingRegrows(world, rock);
    },
  },
  glowrock: {
    r: 15, hp: 18, mass: 4, grip: 900, rooted: true, walkSpeed: 0,
    broken(world, rock) {
      rock.gone = true;
      thingScatter(world, rock, "glow-shard", world.harvest(rock.by, 2));
      thingRegrows(world, rock);
    },
  },
  cairn: {
    r: 18, hp: 30, mass: 4, grip: 900, rooted: true, walkSpeed: 0,
    broken(world, cairn) {
      cairn.gone = true;
      thingScatter(world, cairn, "relics", world.harvest(cairn.by, 1));
      thingRegrows(world, cairn);
    },
  },
  sleeper: { r: 38, hp: Infinity, mass: 8, grip: 900, rooted: true, soft: true, walkSpeed: 0, step: (world, body) => sleeperListens(world, body) },
  glowheart: { r: 20, hp: Infinity, mass: 4, grip: 900, rooted: true, soft: true, walkSpeed: 0, touched: (world, body, hero) => glowTaken(world, body, hero) },
  shell: {
    r: 14, hp: 6, mass: 1, grip: 300, rooted: false, walkSpeed: 0,
    step(world, shell) { shell.home ??= { x: shell.x, y: shell.y }; },
    broken(world, shell) {
      shell.gone = true;
      thingScatter(world, shell, "pearls", world.harvest(shell.by, 1));
      thingRegrows(world, shell);
    },
  },
  chunk: {
    r: 8, hp: Infinity, mass: 0.2, grip: 320, rooted: false, soft: true, goods: true, walkSpeed: 0,
    step(world, chunk, dt) {
      chunk.age = (chunk.age ?? 0) + dt;
      if (chunk.age > THING_SECONDS[chunk.dropped ? "dropped" : "chunk"]) chunk.gone = true;
      const speeding = Math.hypot(chunk.vx, chunk.vy) / CHUNK.most;
      if (speeding > 1) Object.assign(chunk, { vx: chunk.vx / speeding, vy: chunk.vy / speeding });
      if (chunk.bounce > 0.6 && chunk.z <= 0) chunk.vz = CHUNK.hop;
      if (chunk.age < CHUNK.waits) return;
      const hero = nearestTo(chunk, thingAround(world).heroes);
      const away = hero ? gap(hero, chunk) : Infinity;
      if (away < hero?.r + chunk.r) return THINGS.chunk.touched(world, chunk, hero);
      if (away > CHUNK.near) return;
      const speed = CHUNK.speed * (1.2 - away / CHUNK.near);
      Object.assign(chunk, { vx: ((hero.x - chunk.x) / away) * speed, vy: ((hero.y - chunk.y) / away) * speed });
    },
    wake(world, chunk, seconds) {
      chunk.age = (chunk.age ?? 0) + seconds;
      if (chunk.age > THING_SECONDS[chunk.dropped ? "dropped" : "chunk"]) chunk.gone = true;
    },
    touched(world, chunk, hero) {
      if (chunk.gone || (chunk.age ?? 0) < CHUNK.waits) return;
      chunk.gone = true;
      world.give(hero, chunk.item, chunk.count ?? 1);
    },
  },
  seed: {
    r: 1, hp: Infinity, mass: 1, grip: 900, rooted: true, soft: true, walkSpeed: 0,
    step(world, seed, dt) { seedGrows(world, seed, dt); },
    wake(world, seed, seconds) { seedGrows(world, seed, seconds); },
  },
};
