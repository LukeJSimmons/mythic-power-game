const FERRY = { reach: 45, waits: 1.2 };
const WASH = { speed: 420, lands: 50, above: 40 };
const SHELF = { drop: 70, sinks: 90, near: 150 };
const GALE = { speed: 130, carries: 1.5, lands: 90 };
const HOLLOW = { hears: 420, hushed: 0.3, carries: 1.8, brushes: 80, sleeps: 20, returns: 240 };
const CRACK = [{ x: 10800, y: 7200 }, { x: 11040, y: 7200 }];
const DEN = { at: { x: 3900, y: 300 }, waves: [0, 12, 24], ring: 380, holds: 36, fails: 150, near: 700, rests: 180, post: 450, packs: 700 };

const gyre = ({ x, y }, speed) => (at) => {
  const away = Math.hypot(at.x - x, at.y - y) || 1;
  return { x: (-(at.y - y) / away) * speed, y: ((at.x - x) / away) * speed };
};
const ringOf = ({ x, y }, far, count, kind, turned = 0) =>
  Array.from({ length: count }, (_, i) => ({ kind, x: Math.round(x + Math.cos(turned + (i / count) * Math.PI * 2) * far), y: Math.round(y + Math.sin(turned + (i / count) * Math.PI * 2) * far) }));

// A further region is one more entry here, with its ground drawn in map.js.
const OUTLANDS = {
  stillwater: {
    title: "Lake-crosser",
    arrived: (hero) => MAP.isIsland(hero.x, hero.y),
    things: () => [...ringOf(MAP.lake.island, MAP.lake.island.r + 70, 16, "reed"), ...ringOf(MAP.lake.island, 640, 4, "shell", 0.4), ...ringOf(MAP.lake.island, 850, 4, "shell", 1.2)],
    flow: gyre(MAP.lake.island, 70),
    isAdrift: (x, y) => MAP.isDeep(x, y),
    washesTo: (hero) => ({ x: hero.x, y: MAP.shore(hero.x) + WASH.lands }),
    washSays: "The current is too strong to swim",
    canDrift: (x, y) => MAP.isWater(x, y),
    drifts: () => true,
    sleepers: new Set(["raft", "chunk", "log", "shell", "fishtrap", "barge", "ferry", "skiff", "racer"]),
    shortcut: { name: "Ferry", ends: [{ x: 2450, y: 6870 }, { x: 7090, y: 9600 }] },
    camp: { x: 6880, y: 9660, art: "frame", name: "A frame strung with reeds", smokes: true },
  },
  highshelf: {
    title: "Cloud-walker",
    arrived: (hero) => MAP.isShelf(hero.x, hero.y) && hero.z <= hero.lift + 1,
    things: () => [
      ...Array.from({ length: 18 }, (_, i) => ({ kind: "cloudreed", x: 560 - (i % 3) * 170, y: 500 + Math.floor(i / 3) * 420 + (i % 3) * 70 })),
      { kind: "bale", x: 620, y: 1500 },
    ],
    step: shelfAir,
    shortcut: { name: "Rope lift", ends: [{ x: 1030, y: 2300 }, { x: 640, y: 2300 }] },
    camp: { x: 600, y: 1150, art: "frame", name: "A beam with a frayed rope" },
  },
  galeridge: {
    title: "Gale-walker",
    arrived: (hero) => hasBoots(hero) && MAP.isGale(hero.x - 120, hero.y),
    things: () => [
      ...Array.from({ length: 10 }, (_, i) => ({ kind: "ironstone", x: 11520 + (i % 2) * 260, y: 700 + i * 250 })),
      { kind: "stuckvane", x: 11880, y: 1700 },
    ],
    flow: () => ({ x: -GALE.speed, y: 0 }),
    isAdrift: (x, y) => MAP.isGale(x, y),
    washes: (hero) => !hasBoots(hero) && MAP.isGale(hero.x, hero.y),
    washesTo: (hero) => ({ x: MAP.galeEdge(hero.y) - GALE.lands, y: hero.y }),
    washSays: "The wind sweeps me back",
    canDrift: (x, y) => !MAP.isWall(x, y),
    drifts: (body) => body.mass < GALE.carries,
    step: bootsWear,
    shortcut: { name: "Beacon", ends: [{ x: 10950, y: 2500 }, { x: 11560, y: 2650 }] },
    camp: { x: 11620, y: 1150, art: "post", name: "A bent beacon post" },
  },
  hollows: {
    title: "Deep-delver",
    arrived: (hero) => hasLantern(hero) && MAP.isHollow(hero.x - 60, hero.y),
    things: () => [
      ...Array.from({ length: 8 }, (_, i) => ({ kind: "glowrock", x: 11100 + (i % 4) * 110, y: i < 4 ? 6660 : 7740 })),
      { kind: "sleeper", x: 11620, y: 7040 },
      { kind: "sleeper", x: 11620, y: 7460 },
      { kind: "glowheart", x: 11800, y: 7250 },
    ],
    step: hollowStirs,
    shortcut: { name: "Cart track", ends: [{ x: 3500, y: 6900 }, { x: 10500, y: 7050 }] },
    camp: { x: 10780, y: 7200, art: "stones", name: "A humming crack", hums: true },
  },
  deepwild: {
    title: "Wild-warden",
    arrived: (hero) => MAP.isWild(hero.x, hero.y + 200),
    things: () => [
      { kind: "den", ...DEN.at },
      { kind: "cairn", x: 2900, y: 200 },
      { kind: "cairn", x: 4700, y: 260 },
      { kind: "cairn", x: 4550, y: 660 },
    ],
    step: wildStirs,
    shortcut: { name: "Hunters' trail", ends: [{ x: 3000, y: 5100 }, { x: 3600, y: 1100 }] },
    camp: { x: 3850, y: 920, art: "tracks", name: "Tracks too large to explain" },
  },
};

function shelfAir(world) {
  for (const body of world.bodies) if (body.z > 0 && body.vz < -SHELF.sinks && MAP.isShelf(body.x - SHELF.near, body.y - SHELF.near)) body.vz = -SHELF.sinks;
}

function gearWears(world, dt, id, isWorking, low, broke) {
  for (const hero of world.players) {
    const key = keysActive(hero, id);
    if (hero.down || !key || !isWorking(hero)) continue;
    const most = CRAFT_WEARS[itemKind(key)], before = hero.worn?.[key]?.[0] ?? 0, wear = before + dt;
    hero.worn = { ...hero.worn, [key]: wear < most ? [wear] : [] };
    const say = (text) => world.mark({ type: "word", body: hero, text, high: false, life: 2.4 });
    if (wear >= most) {
      craftUse(hero, key);
      say(broke);
    } else if (before < most * CRAFT_WORN && wear >= most * CRAFT_WORN) say(low);
  }
}

function bootsWear(world, dt) {
  gearWears(world, dt, "ridgeBoots", (hero) => MAP.isGale(hero.x, hero.y), "My ridge boots are wearing thin", "My ridge boots fell apart");
}

function hollowLeaves(world, hero, text) {
  Object.assign(hero, { x: CRACK[0].x, y: CRACK[0].y, z: 0, vx: 0, vy: 0, bearing: false, crack: { isDone: true } });
  world.mark({ type: "word", body: hero, text, high: false, life: 2.4 });
}

function hollowStirs(world, dt) {
  gearWears(world, dt, "seamLantern", (hero) => MAP.isHollow(hero.x, hero.y), "My lantern is burning low", "My seam lantern burned out");
  for (const hero of world.players) {
    outlandRides(world, hero, "crack", CRACK, hasLantern(hero) || MAP.isHollow(hero.x, hero.y), "Through the crack", dt);
    if (hero.down) hero.bearing = false;
    else if (MAP.isHollow(hero.x, hero.y)) {
      if (!hasLantern(hero) && !keysIsVisiting(world, hero)) hollowLeaves(world, hero, "Without a light I feel my way back out");
    } else if (hero.bearing) {
      hero.bearing = false;
      (hero.firsts ??= {})["carried glowstone"] = true;
      world.give(hero, "glowstone", 1, "carried out without waking anything");
    }
  }
}

function hollowHears(world, sleeper, hero) {
  if (hero.down || !MAP.isHollow(hero.x, hero.y)) return false;
  if (gap(hero, sleeper) < HOLLOW.brushes) return true;
  const isLoud = hero.dashing || (hero.ready?.hit ?? 0) > world.time;
  return isLoud && gap(hero, sleeper) < HOLLOW.hears * keysHush(hero) * (hero.noise < -CHANGED ? HOLLOW.hushed : hero.noise > CHANGED ? HOLLOW.carries : 1);
}

function sleeperListens(world, sleeper) {
  if (world.time < (sleeper.wokeUntil ?? 0) || !world.players.some((hero) => hollowHears(world, sleeper, hero))) return;
  for (const body of world.bodies) if (body.kind === "sleeper") body.wokeUntil = world.time + HOLLOW.sleeps;
  for (const hero of world.players) if (!hero.down && MAP.isHollow(hero.x, hero.y)) hollowLeaves(world, hero, "Something woke. I ran for the crack");
}

function glowTaken(world, stone, hero) {
  if (hero.bearing || world.time < (stone.restsUntil ?? 0)) return;
  stone.restsUntil = world.time + HOLLOW.returns;
  hero.bearing = true;
  world.mark({ type: "word", body: hero, text: "I have it. Quietly, now", high: true, life: 2.4 });
}

const denFoes = (world) => world.bodies.filter((body) => body.isDenFoe && !body.gone);

function denHeld(world, hero, den) {
  if (den.attackUntil > world.time) return { why: "They're coming" };
  if (world.time < (den.restsUntil ?? 0)) return { why: "The den is empty for now" };
  if (world.bodies.some((body) => itemRoot(body.kind) === "wardPost" && !body.gone && gap(body, den) < DEN.post)) return { why: "The young one hides from the burning post" };
  return {
    name: "The den is mine to hold",
    finish() {
      Object.assign(den, { attackFrom: world.time, attackUntil: world.time + DEN.fails, waves: 0 });
      world.mark({ type: "word", body: den, text: "Night falls, and something howls", high: false, life: 3 });
    },
  };
}

function denWave(world, den, prey) {
  const kinds = den.waves === DEN.waves.length - 1 ? ["hound", "hound", "brute"] : ["hound", "hound", "hound"];
  for (const [i, kind] of kinds.entries()) {
    const angle = den.waves * 2.1 + (i * Math.PI * 2) / kinds.length;
    world.add(kind, den.x + Math.cos(angle) * DEN.ring, Math.max(40, den.y + Math.sin(angle) * DEN.ring), { isDenFoe: true, isWild: true, prey, home: { x: den.x, y: den.y } });
  }
  den.waves++;
}

function denEnds(world, den) {
  for (const foe of denFoes(world)) foe.gone = true;
  Object.assign(den, { attackUntil: 0, restsUntil: world.time + DEN.rests });
}

function denNight(world, den) {
  const holders = world.players.filter((hero) => !hero.down && gap(hero, den) < DEN.near);
  const elapsed = world.time - den.attackFrom;
  if (!holders.length || world.time >= den.attackUntil) {
    world.mark({ type: "word", body: den, text: "The den is overrun", high: false, life: 3 });
    return denEnds(world, den);
  }
  if (den.waves < DEN.waves.length && elapsed >= DEN.waves[den.waves]) denWave(world, den, nearestTo(den, holders));
  if (elapsed < DEN.holds || den.waves < DEN.waves.length || denFoes(world).length) return;
  for (const hero of holders) {
    (hero.firsts ??= {})["held den"] = true;
    world.give(hero, "young-creature", 1, "from a den held through the night");
  }
  denEnds(world, den);
}

// Wild foes near one that has found someone go for them too.
function wildStirs(world) {
  const wild = world.foes.filter((foe) => foe.isHostile && !foe.gone && MAP.isWild(foe.x, foe.y));
  for (const foe of wild) if (foe.prey && !foe.backSince) for (const other of wild) if (!other.prey && !other.backSince && gap(foe, other) < DEN.packs) other.prey = foe.prey;
  for (const den of world.bodies) if (den.kind === "den" && den.attackUntil) denNight(world, den);
}

const outlandCrossed = (hero, id) => Boolean(hero.firsts?.[`crossed ${id}`]);

function outlandArrives(world, hero, id, { title, arrived }) {
  if (hero.down || hero.washing || outlandCrossed(hero, id) || !arrived(hero)) return;
  (hero.firsts ??= {})[`crossed ${id}`] = true;
  world.mark({ type: "word", body: hero, text: `I'm a ${title} now`, high: true, life: 3 });
}

function outlandDrifts(world, { flow, isAdrift, canDrift, drifts }, dt) {
  const aboard = new Set();
  for (const body of world.bodies) {
    if (body.gone || body.rooted || body.keeper || body.z >= WASH.above || body.kind === "hero" || body.kind === "shot" || !isAdrift(body.x, body.y) || !drifts(body)) continue;
    const { x, y } = flow(body);
    if (!canDrift(body.x + x * dt, body.y + y * dt)) continue;
    if (itemRoot(body.kind) === "raft") for (const hero of world.players) {
      if (hero.down || hero.washing || aboard.has(hero) || gap(hero, body) >= body.r + 6) continue;
      aboard.add(hero);
      Object.assign(hero, { x: hero.x + x * dt, y: hero.y + y * dt });
    }
    body.x += x * dt;
    body.y += y * dt;
  }
}

function outlandWashes(world, hero, { isAdrift, washes = (one) => isAdrift(one.x, one.y), washesTo, washSays }, dt) {
  if (!hero.washing) {
    if (hero.down || hero.dashing || hero.z >= WASH.above || !washes(hero) || world.isCarried(hero) || keysIsVisiting(world, hero) || world.holdsFast(hero)) return;
    const to = washesTo(hero);
    hero.washing = { from: { x: hero.x, y: hero.y }, to, share: 0, takes: gap(hero, to) / WASH.speed };
    world.mark({ type: "word", body: hero, text: washSays, high: false, life: 2 });
  }
  const { from, to, takes } = hero.washing;
  const share = hero.washing.share = Math.min(1, hero.washing.share + dt / (takes || dt));
  Object.assign(hero, { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, vx: 0, vy: 0 });
  if (share >= 1 || hero.down) hero.washing = null;
}

function outlandRides(world, hero, key, ends, canRide, words, dt) {
  const at = ends.findIndex((end) => gap(hero, end) < FERRY.reach);
  if (at < 0) return void (hero[key] = null);
  const isStill = !hero.wish?.x && !hero.wish?.y && !hero.dashing && !hero.down;
  if (!canRide || hero[key]?.isDone) return;
  const waited = isStill ? (hero[key]?.waited ?? 0) + dt : 0;
  hero[key] = { waited };
  if (waited < FERRY.waits) return;
  const to = ends[1 - at];
  hero[key] = { isDone: true };
  Object.assign(hero, { x: to.x, y: to.y, vx: 0, vy: 0 });
  world.mark({ type: "pulse", x: to.x, y: to.y, r: 60, tone: "power" });
  world.mark({ type: "word", body: hero, text: words, high: true, life: 1.6 });
}

const OUTLAND = {
  drifted(kind, at, seconds) {
    const region = Object.values(OUTLANDS).find(({ isAdrift, sleepers }) => sleepers?.has(kind) && isAdrift(at.x, at.y));
    if (!region) return at;
    let { x, y } = at;
    for (let left = seconds % 600; left > 0; left -= 0.5) {
      const way = region.flow({ x, y }), dt = Math.min(0.5, left);
      if (!region.isAdrift(x + way.x * dt, y + way.y * dt)) break;
      x += way.x * dt;
      y += way.y * dt;
    }
    return { x, y };
  },

  step(world, dt) {
    for (const [id, region] of Object.entries(OUTLANDS)) {
      if (region.flow) outlandDrifts(world, region, dt);
      region.step?.(world, dt);
      for (const hero of world.players) {
        if (region.flow) outlandWashes(world, hero, region, dt);
        outlandArrives(world, hero, id, region);
        outlandRides(world, hero, `rides ${id}`, region.shortcut.ends, outlandCrossed(hero, id), `The ${region.shortcut.name.toLowerCase()} brought me`, dt);
        if (outlandCrossed(hero, id)) hero.title = region.title;
      }
    }
  },
};
