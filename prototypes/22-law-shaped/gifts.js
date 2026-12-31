const PLOT = { first: 15000, pitch: 4000, step: 30, far: 1500 };
const CATCH = { after: 8, left: 200, reach: 45 };
const CHANNEL = { reach: 350, silts: 10, pearls: 3 };
const BALE = { gentle: 150, again: 4 };
const VANE = { bends: 12, iron: 3, every: 30, reach: 350, rests: 120, near: 900 };
const GARDEN = { reach: 130, crops: 6, spread: 75, quickens: 2, dims: 24, shards: 3 };
const HAUL = { trips: 8, hides: 2, food: 10, speed: 210, keeps: 70, sees: 600, lost: 1000 };
const HOIST = { frays: 12, wool: 5, reach: 90, loads: ["cart", "log", "chunk", "bale"] };

const OWNED = new Set(["bench", "sawbench", "loom", "kiln", "rack", "anvil", "glassworks", "relicTable", "springstone", "hoist", "windvane", "glowlamp", "hauler"]);
const ownedName = (kind) => (CRAFTS[kind] ?? GIFTS[kind]).name.toLowerCase();
const ownedRefusal = (body) => `That's someone else's ${ownedName(body.kind)}`;
const channelStones = (world) => world.bodies.filter((body) => body.kind === "springstone" && !body.gone);
const channelEnds = (world, stone) =>
  world.bodies.filter((body) => Object.hasOwn(STATION_MAKES, body.kind) && !body.gone && !world.bars(body, { seller: stone.owner }) && gap(body, stone) < CHANNEL.reach).sort((a, b) => gap(a, stone) - gap(b, stone)).slice(0, 2);
const channelNear = (world, hero) => nearestTo(hero, channelStones(world).filter((stone) => gap(stone, hero) < CRAFT.take + stone.r));

const catchIsFull = (world, trap) => trap.away && world.time - trap.setAt >= CATCH.after;

function catchTaken(world, hero, trap) {
  const key = itemKey("fishtrap", trap.make);
  if (itemCount(hero.kit, "fishtrap") < CRAFT.most && !itemIsAnothers(trap, hero)) {
    trap.gone = true;
    hero.kit = { ...hero.kit, [key]: craftCount(hero.kit, key) + 1 };
  } else trap.away = false;
  (hero.firsts ??= {})["caught stone"] = true;
  world.give(hero, "spring-stone", 1, "from a catch in the current");
}

function catchDrifts(world, trap, dt) {
  if (trap.setAt === undefined && !MAP.isDeep(trap.x, trap.y)) return;
  trap.setAt ??= world.time;
  const { x, y } = OUTLANDS.stillwater.flow(trap);
  if (MAP.isWater(trap.x + x * dt, trap.y + y * dt)) Object.assign(trap, { x: trap.x + x * dt, y: trap.y + y * dt });
  const heroes = world.players.filter((hero) => !hero.down && !hero.washing);
  if (heroes.every((hero) => gap(hero, trap) > CATCH.left)) trap.away = true;
  const hero = nearestTo(trap, heroes);
  if (hero && catchIsFull(world, trap) && gap(hero, trap) < hero.r + trap.r + CATCH.reach) catchTaken(world, hero, trap);
}

function channelFloats(world, hero, from) {
  for (const stone of channelStones(world)) {
    const ends = channelEnds(world, stone), to = ends.find((end) => end !== from);
    if (ends.length < 2 || !ends.includes(from)) continue;
    if (stone.silt >= CHANNEL.silts) return world.mark({ type: "word", body: stone, text: "The channel has silted up", high: false, life: 2 });
    const job = stationRefines(world, hero, to);
    if (job.why) return;
    job.finish();
    stationPops(world, to, job.makes, job.from);
    stone.silt = (stone.silt ?? 0) + 1;
    world.mark({ type: "pulse", x: to.x, y: to.y, r: 50, tone: "power" });
    return;
  }
}

function channelClears(world, hero, stone) {
  const sources = craftSources(world, hero);
  if (!stone.silt) return { why: "The channel runs clear" };
  if (stationHeld(sources, "pearls") < CHANNEL.pearls) return { why: `I need ${CHANNEL.pearls} pearls` };
  return {
    name: "Channel cleared",
    finish() {
      goodsSpend(sources, "pearls", CHANNEL.pearls);
      stone.silt = 0;
    },
  };
}

const giftsOf = (world, kind) => world.bodies.filter((body) => body.kind === kind && !body.gone);
const giftNear = (world, hero) => {
  const near = Object.keys(GIFTS).flatMap((kind) => giftsOf(world, kind)).filter((gift) => gap(gift, hero) < CRAFT.take + gift.r);
  return nearestTo(hero, near.filter((gift) => !world.bars(gift, hero))) ?? nearestTo(hero, near);
};

function baleDrops(world, bale, dt) {
  bale.home ??= { x: bale.x, y: bale.y };
  const reset = () => Object.assign(bale, { ...bale.home, vx: 0, vy: 0, vz: 0, z: 0, falling: false });
  // Whoever pushes it loses touch at the brink, so a bale on the wall is already over.
  if (MAP.isShelf(bale.x, bale.y) && !MAP.isWall(bale.x, bale.y)) return void (bale.falling = false);
  if (!bale.falling) {
    if (world.speedOf(bale) > BALE.gentle) {
      world.mark({ type: "word", body: { x: bale.x, y: bale.y, z: 0, r: bale.r }, text: "It came down too hard and burst", high: false, life: 2.4 });
      return void reset();
    }
    Object.assign(bale, { falling: true, z: SHELF.drop, vz: 0 });
  } else if (bale.z <= 0) {
    const hero = nearestTo(bale, world.players.filter((one) => !one.down && gap(one, bale) < CRAFT.peace));
    if (hero) {
      (hero.firsts ??= {})["lowered bale"] = true;
      world.give(hero, "cloud-hoist", 1, "from a bale lowered whole");
    }
    reset();
  }
}

// The other side of the cliff I'm standing by, if there is one.
function cliffAcross({ x, y }) {
  const high = (px, py) => MAP.isShelf(px, py) || MAP.isRidge(px, py);
  for (let far = 40; far <= 160; far += 20)
    for (let i = 0; i < 8; i++) {
      const at = { x: Math.round(x + Math.cos((i * Math.PI) / 4) * far), y: Math.round(y + Math.sin((i * Math.PI) / 4) * far) };
      if (at.x > 40 && at.y > 40 && !MAP.isWall(at.x, at.y) && !MAP.isWater(at.x, at.y) && high(at.x, at.y) !== high(x, y)) return at;
    }
  return null;
}

function hoistLifts(world, hero, dt) {
  const hoists = giftsOf(world, "hoist").filter((hoist) => (hoist.frays ?? 0) < HOIST.frays && !world.bars(hoist, hero));
  const endsOf = (hoist) => [{ x: hoist.x, y: hoist.y }, { x: hoist.toX, y: hoist.toY }];
  const hoist = nearestTo(hero, hoists.filter((one) => endsOf(one).some((end) => gap(end, hero) < FERRY.reach)));
  if (!hoist) return void (hero.hoisted = null);
  const from = { x: hero.x, y: hero.y };
  outlandRides(world, hero, "hoisted", endsOf(hoist), true, "Up and over on the rope", dt);
  if (gap(from, hero) < FERRY.reach * 2) return;
  for (const body of world.bodies) if (HOIST.loads.includes(itemRoot(body.kind)) && !body.gone && gap(body, from) < HOIST.reach) Object.assign(body, { x: hero.x + (body.x - from.x) * 0.4, y: hero.y + (body.y - from.y) * 0.4, vx: 0, vy: 0 });
  hoist.frays = (hoist.frays ?? 0) + 1;
  if (hoist.frays >= HOIST.frays) world.mark({ type: "word", body: hoist, text: "The rope has frayed through", high: false, life: 2.4 });
}

function giftMends(world, hero, gift, { worn, item, count, sound, done }) {
  const sources = craftSources(world, hero);
  if (!gift[worn]) return { why: sound };
  if (stationHeld(sources, item) < count) return { why: `I need ${count} ${goodsWords(item)}` };
  return {
    name: done,
    finish() {
      goodsSpend(sources, item, count);
      gift[worn] = 0;
    },
  };
}

const hoistMends = (world, hero, hoist) => giftMends(world, hero, hoist, { worn: "frays", item: "cloud-wool", count: HOIST.wool, sound: "The rope is sound", done: "Rope renewed" });

const vaneMends = (world, hero, vane) => giftMends(world, hero, vane, { worn: "bent", item: "sky-iron", count: VANE.iron, sound: "The blades turn freely", done: "Blades mended" });

function vanePried(world, hero, stuck) {
  if (!world.gust || world.time < world.gust.from) return { why: "It only gives in a storm" };
  if (world.time < (stuck.restsUntil ?? 0)) return { why: "Nothing left to pry yet" };
  return {
    name: "Vane pried loose",
    finish() {
      stuck.restsUntil = world.time + VANE.rests;
      (hero.firsts ??= {})["pried vane"] = true;
      world.give(hero, "wind-vane", 1, "pried loose in a storm");
    },
  };
}

const lampCrops = (world, at) => world.bodies.filter((body) => (body.kind === "crop" || body.kind === "soil") && !body.gone && gap(body, at) < GARDEN.reach);

function lampGrows(world, lamp, dt) {
  for (const crop of lampCrops(world, lamp)) {
    if ((lamp.dim ?? 0) >= GARDEN.dims || crop.kind !== "crop" || crop.ripe >= 1) continue;
    cropRipens(crop, dt * GARDEN.quickens);
    if (crop.ripe >= 1) lamp.dim = (lamp.dim ?? 0) + 1;
  }
}

const lampMends = (world, hero, lamp) => giftMends(world, hero, lamp, { worn: "dim", item: "glow-shard", count: GARDEN.shards, sound: "It shines brightly", done: "Glowstone brightened" });

function haulerFed(world, hero, hauler) {
  const sources = craftSources(world, hero);
  if ((hauler.tired ?? 0) < HAUL.trips) return { why: "It isn't hungry" };
  if (stationHeld(sources, "hides") < HAUL.hides || stationHeld(sources, "food") < HAUL.food) return { why: `I need ${HAUL.hides} hides and ${HAUL.food} food` };
  return {
    name: "Young one fed",
    finish() {
      goodsSpend(sources, "hides", HAUL.hides);
      goodsSpend(sources, "food", HAUL.food);
      hauler.tired = 0;
    },
  };
}

const haulerLoad = (hauler) => goodsKeys(hauler).reduce((sum, item) => sum + hauler[item], 0);

function haulerFollows(world, hauler) {
  if ((hauler.tired ?? 0) >= HAUL.trips) return;
  const owner = world.players.find((hero) => hero.seller === hauler.seller && !hero.down);
  if (owner) {
    hauler.by = owner;
    const far = gap(owner, hauler);
    if (far < HAUL.sees) hauler.seenAt = world.time;
    if (far > HAUL.lost && world.time - hauler.seenAt < 1 && !MAP.isHollow(owner.x, owner.y)) Object.assign(hauler, { x: owner.x + 40, y: owner.y, vx: 0, vy: 0 });
    else if (far > HAUL.keeps && far < HAUL.sees) {
      const angle = angleTo(hauler, owner);
      Object.assign(hauler, { vx: Math.cos(angle) * HAUL.speed, vy: Math.sin(angle) * HAUL.speed });
    }
  }
  const held = haulerLoad(hauler);
  craftLoads(world, hauler);
  if (held && !haulerLoad(hauler)) {
    hauler.tired = (hauler.tired ?? 0) + 1;
    if (hauler.tired >= HAUL.trips) world.mark({ type: "word", body: hauler, text: "The young one is worn out", high: false, life: 2.4 });
  }
}

// While its owner is away the vane only counts the time, and works it off when they're back.
function vaneRuns(world, vane) {
  const hero = world.players.find((one) => !one.down && !world.bars(vane, one) && gap(one, vane) < VANE.near);
  if (!hero) return;
  const loads = Math.floor((world.time - (vane.since ?? world.time)) / VANE.every);
  vane.since = world.time;
  const station = channelEnds(world, vane)[0];
  for (let i = 0; station && i < loads && (vane.bent ?? 0) < VANE.bends; i++) {
    const job = stationRefines(world, hero, station);
    if (job.why) break;
    job.finish();
    stationPops(world, station, job.makes, job.from);
    vane.bent = (vane.bent ?? 0) + 1;
  }
}

const CHANNEL_ACTS = {
  mount(world, hero) {
    const sources = craftSources(world, hero), at = { x: hero.x, y: hero.y };
    if (!stationHeld(sources, "wind-vane")) return craftSay(world, hero, false, "I don't have a wind vane");
    if (!channelEnds(world, { ...at, owner: hero.seller }).length) return craftSay(world, hero, false, "I need a station of mine close by");
    if (giftsOf(world, "windvane").some((vane) => gap(vane, at) < VANE.reach)) return craftSay(world, hero, false, "A vane turns here already");
    const why = craftCrowds(world, at);
    if (why) return craftSay(world, hero, false, why);
    goodsSpend(sources, "wind-vane", 1);
    world.add("windvane", Math.round(at.x), Math.round(at.y), { since: world.time, owner: hero.seller });
    return craftSay(world, hero, true, "The vane is up");
  },

  rig(world, hero) {
    // Cliffs are never at home, and coming home stores the hoist, so it's drawn from storage too.
    const sources = [hero.pack, (hero.stores ??= {})], to = cliffAcross(hero);
    if (!stationHeld(sources, "cloud-hoist")) return craftSay(world, hero, false, "I don't have a hoist");
    if (!to) return craftSay(world, hero, false, "I need a cliff beside me");
    if (giftsOf(world, "hoist").some((hoist) => gap(hoist, hero) < CRAFT.take)) return craftSay(world, hero, false, "A hoist hangs here already");
    const why = craftCrowds(world, hero);
    if (why) return craftSay(world, hero, false, why);
    goodsSpend(sources, "cloud-hoist", 1);
    world.add("hoist", Math.round(hero.x), Math.round(hero.y), { toX: to.x, toY: to.y, owner: hero.seller });
    hero.hoisted = { isDone: true };
    return craftSay(world, hero, true, "The hoist is up");
  },

  lay(world, hero) {
    const sources = craftSources(world, hero), at = { x: hero.x, y: hero.y };
    if (!stationHeld(sources, "spring-stone")) return craftSay(world, hero, false, "I don't have a spring stone");
    const why = craftBlocked("springstone", at.x, at.y, craftNear(world, hero)) || craftCrowds(world, at);
    if (why) return craftSay(world, hero, false, why);
    const ends = channelEnds(world, { ...at, owner: hero.seller });
    if (ends.length < 2) return craftSay(world, hero, false, "I need two stations of mine close by");
    if (channelStones(world).some((stone) => channelEnds(world, stone).some((end) => ends.includes(end)))) return craftSay(world, hero, false, "A channel runs there already");
    goodsSpend(sources, "spring-stone", 1);
    world.add("springstone", at.x, at.y, { owner: hero.seller });
    return craftSay(world, hero, true, "The channel runs");
  },

  glow(world, hero) {
    const sources = craftSources(world, hero), at = { x: Math.round(hero.x), y: Math.round(hero.y) };
    if (!stationHeld(sources, "glowstone")) return craftSay(world, hero, false, "I don't have a glowstone");
    if (MAP.isWater(at.x, at.y) || MAP.isWall(at.x, at.y) || MAP.isHouse(at.x, at.y)) return craftSay(world, hero, false, "It can't stand here");
    if (giftsOf(world, "glowlamp").some((lamp) => gap(lamp, at) < GARDEN.reach * 2)) return craftSay(world, hero, false, "A glowstone shines here already");
    const why = craftCrowds(world, at);
    if (why) return craftSay(world, hero, false, why);
    goodsSpend(sources, "glowstone", 1);
    world.add("glowlamp", at.x, at.y, { owner: hero.seller });
    const there = lampCrops(world, at).length;
    for (let i = there; i < GARDEN.crops; i++) {
      const angle = (i / GARDEN.crops) * Math.PI * 2;
      const x = at.x + Math.cos(angle) * GARDEN.spread, y = at.y + Math.sin(angle) * GARDEN.spread;
      if (!MAP.isWater(x, y) && !MAP.isWall(x, y) && !MAP.isHouse(x, y)) world.add("crop", x, y, { ripe: 0, sown: true });
    }
    return craftSay(world, hero, true, "The garden wakes");
  },

  settle(world, hero) {
    const sources = craftSources(world, hero);
    if (!stationHeld(sources, "young-creature")) return craftSay(world, hero, false, "I don't have a young one");
    if (MAP.isHollow(hero.x, hero.y)) return craftSay(world, hero, false, "It won't stay in the dark");
    if (giftsOf(world, "hauler").some((one) => one.seller === hero.seller)) return craftSay(world, hero, false, "One follows me already");
    const why = craftCrowds(world, hero);
    if (why) return craftSay(world, hero, false, why);
    goodsSpend(sources, "young-creature", 1);
    world.add("hauler", Math.round(hero.x) + 30, Math.round(hero.y), { seller: hero.seller, owner: hero.seller });
    return craftSay(world, hero, true, "It follows me");
  },

  lift(world, hero) {
    const gift = giftNear(world, hero);
    if (!gift) return craftSay(world, hero, false, "Nothing here to pick up");
    const { item, worn, stuck, name } = GIFTS[gift.kind];
    if (world.bars(gift, hero)) return craftSay(world, hero, false, ownedRefusal(gift));
    if (gift[worn]) return craftSay(world, hero, false, stuck);
    gift.gone = true;
    if (gift.kind === "glowlamp") for (const crop of lampCrops(world, gift)) if (crop.sown) crop.gone = true;
    for (const load of goodsKeys(gift)) world.give(hero, load, gift[load]);
    world.give(hero, item, 1);
    return craftSay(world, hero, true, `${name} picked up`);
  },
};

const GIFTS = {
  springstone: { item: "spring-stone", worn: "silt", stuck: "Silt holds the stone fast", name: "Spring stone" },
  windvane: { item: "wind-vane", worn: "bent", stuck: "The blades need mending first", name: "Wind vane" },
  hoist: { item: "cloud-hoist", worn: "frays", stuck: "The rope needs renewing first", name: "Hoist" },
  glowlamp: { item: "glowstone", worn: "dim", stuck: "It needs brightening first", name: "Glowstone" },
  hauler: { item: "young-creature", worn: "tired", stuck: "It's too tired to move", name: "Young one" },
};

function openSpot(kind, from, near) {
  for (let far = 0; far <= PLOT.far; far += PLOT.step)
    for (let i = 0; i < (far ? 16 : 1); i++) {
      const at = ahead(from, (i * Math.PI) / 8, far);
      if (!craftBlocked(kind, at.x, at.y, near)) return at;
    }
  return from;
}

// Saves from before version 20 keep each player's things on a plot far off the map.
function comeHome(save) {
  const lost = save.things.filter((thing) => thing.x > MAP.width);
  if (!lost.length) return;
  const sellers = Object.values(save.profiles ?? {}).map(({ seller }) => seller).filter(Number.isFinite);
  const ownerOf = (seller) => (!save.profiles || sellers.includes(seller) ? seller : sellers.length ? Math.min(...sellers) : undefined);
  const near = save.things.filter((thing) => thing.x <= MAP.width && gap(thing, MAP.home) < MAP.home.r + PLOT.far).map(({ kind, x, y }) => ({ kind, x, y, r: KINDS[kind]?.r ?? 0 }));
  const moved = new Map();
  const rank = (kind) => (THINGS[kind]?.workshop ? 0 : THINGS[kind]?.made ? 1 : 2);
  for (const thing of [...lost].sort((a, b) => rank(a.kind) - rank(b.kind))) {
    const seller = Math.max(0, Math.round((thing.x - PLOT.first) / PLOT.pitch));
    const from = { x: MAP.home.x + thing.x - PLOT.first - seller * PLOT.pitch, y: thing.y };
    const leads = [...moved].filter(([one]) => gap(one, thing) < (rank(thing.kind) === 1 ? CHANNEL.reach : GARDEN.reach) && (rank(thing.kind) === 1 ? rank(one.kind) === 0 : one.kind === "glowlamp"));
    const lead = rank(thing.kind) ? nearestTo(thing, leads.map(([one]) => one)) : null;
    const by = lead ? moved.get(lead) : { x: 0, y: 0 };
    let to = { x: from.x + by.x, y: from.y + by.y };
    if (THINGS[thing.kind]?.made) {
      to = openSpot(thing.kind, to, near);
      near.push({ kind: thing.kind, ...to, r: KINDS[thing.kind].r });
    } else if (lead?.kind === "glowlamp") thing.sown = true;
    moved.set({ ...thing }, { x: to.x - from.x, y: to.y - from.y });
    Object.assign(thing, { x: Math.round(to.x), y: Math.round(to.y), ...(OWNED.has(thing.kind) && ownerOf(seller) !== undefined && { owner: ownerOf(seller) }) });
    if (thing.kind === "hoist" || thing.seller !== undefined) thing.owner ??= ownerOf(seller);
  }
}

const GIFTING = {
  comeHome,

  step(world, dt) {
    for (const trap of world.bodies) if (trap.kind === "fishtrap" && !trap.gone) catchDrifts(world, trap, dt);
    for (const bale of giftsOf(world, "bale")) baleDrops(world, bale, dt);
    for (const vane of giftsOf(world, "windvane")) vaneRuns(world, vane);
    for (const hero of world.players) hoistLifts(world, hero, dt);
    for (const lamp of giftsOf(world, "glowlamp")) lampGrows(world, lamp, dt);
    for (const hauler of giftsOf(world, "hauler")) haulerFollows(world, hauler);
  },
};

Object.assign(THINGS, {
  springstone: craftMade({ r: 16, hp: 60, soft: true, station: true }),
  hoist: craftMade({ r: 20, hp: 60, soft: true, station: true }),
  windvane: craftMade({ r: 16, hp: 60, soft: true, station: true }),
  stuckvane: craftMade({ r: 18, hp: 60, station: true }),
  glowlamp: craftMade({ r: 18, hp: 60, soft: true, station: true }),
  hauler: craftMade({ r: 18, hp: Infinity, mass: 1.6, grip: 900, rooted: false, soft: true, station: true }),
  den: craftMade({ r: 34, hp: 60, soft: true, station: true }),
  bale: { r: 24, hp: Infinity, mass: 3, grip: 500, rooted: false, walkSpeed: 0 },
});
