const FERRY = { reach: 45, waits: 1.2 };
const WASH = { speed: 420, lands: 50, above: 40 };
const SHELF = { drop: 70, sinks: 90, near: 150 };
const GALE = { speed: 130, carries: 1.5, lands: 90 };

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
    sleepers: new Set(["raft", "chunk", "log", "shell", "fishtrap"]),
    shortcut: { name: "Ferry", ends: [{ x: 2450, y: 6870 }, { x: 7090, y: 9600 }] },
    camp: { x: 6880, y: 9660, art: "frame", name: "A frame strung with reeds", smokes: true },
  },
  highshelf: {
    title: "Cloud-walker",
    arrived: (hero) => MAP.isShelf(hero.x, hero.y) && hero.z <= 1,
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
};

function shelfAir(world) {
  for (const body of world.bodies) if (body.z > 0 && body.vz < -SHELF.sinks && MAP.isShelf(body.x - SHELF.near, body.y - SHELF.near)) body.vz = -SHELF.sinks;
}

function bootsWear(world, dt) {
  for (const hero of world.players) {
    if (hero.down || !hasBoots(hero) || !MAP.isGale(hero.x, hero.y)) continue;
    const most = CRAFT_WEARS.ridgeBoots, before = hero.worn?.ridgeBoots?.[0] ?? 0, wear = before + dt;
    hero.worn = { ...hero.worn, ridgeBoots: wear < most ? [wear] : [] };
    const say = (text) => world.mark({ type: "word", body: hero, text, high: false, life: 2.4 });
    if (wear >= most) {
      craftUse(hero, "ridgeBoots");
      say("My ridge boots fell apart");
    } else if (before < most * CRAFT_WORN && wear >= most * CRAFT_WORN) say("My ridge boots are wearing thin");
  }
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
    if (body.kind === "raft") for (const hero of world.players) {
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
    if (hero.down || hero.dashing || hero.z >= WASH.above || !washes(hero) || world.isCarried(hero)) return;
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
