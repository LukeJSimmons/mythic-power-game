const GATE = { x: 2900, y: 5750, out: 720 };
const CATCH = { after: 8, left: 200, reach: 45 };
const CHANNEL = { reach: 350, silts: 10, pearls: 3 };

const plotGate = (seller) => ({ x: MAP.plotCentre(seller).x, y: MAP.plotCentre(seller).y + GATE.out });
const channelStones = (world) => world.bodies.filter((body) => body.kind === "springstone" && !body.gone);
const channelEnds = (world, stone) =>
  world.bodies.filter((body) => Object.hasOwn(STATION_MAKES, body.kind) && !body.gone && gap(body, stone) < CHANNEL.reach).sort((a, b) => gap(a, stone) - gap(b, stone)).slice(0, 2);
const channelNear = (world, hero) => nearestTo(hero, channelStones(world).filter((stone) => gap(stone, hero) < CRAFT.take + stone.r));

const catchIsFull = (world, trap) => trap.away && world.time - trap.setAt >= CATCH.after;

function catchTaken(world, hero, trap) {
  if (craftCount(hero.kit, "fishtrap") < CRAFT.most) {
    trap.gone = true;
    hero.kit = { ...hero.kit, fishtrap: craftCount(hero.kit, "fishtrap") + 1 };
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

const CHANNEL_ACTS = {
  lay(world, hero) {
    const sources = craftSources(world, hero), at = { x: hero.x, y: hero.y };
    if (!stationHeld(sources, "spring-stone")) return craftSay(world, hero, false, "I don't have a spring stone");
    const why = craftBlocked("springstone", at.x, at.y, craftNear(world, hero)) || craftCrowds(world, at);
    if (why) return craftSay(world, hero, false, why);
    const ends = channelEnds(world, at);
    if (ends.length < 2) return craftSay(world, hero, false, "I need two stations close by");
    if (channelStones(world).some((stone) => channelEnds(world, stone).some((end) => ends.includes(end)))) return craftSay(world, hero, false, "A channel runs there already");
    goodsSpend(sources, "spring-stone", 1);
    world.add("springstone", at.x, at.y);
    return craftSay(world, hero, true, "The channel runs");
  },

  lift(world, hero) {
    const stone = channelNear(world, hero);
    if (!stone) return craftSay(world, hero, false, "Nothing here to pick up");
    if (stone.silt) return craftSay(world, hero, false, "Silt holds the stone fast");
    stone.gone = true;
    world.give(hero, "spring-stone", 1);
    return craftSay(world, hero, true, "Spring stone picked up");
  },
};

const PLOTS = {
  onMap: (at) => (at.x < MAP.width ? at : GATE),

  moveHome(save) {
    const sellers = Object.values(save.profiles ?? {}).map(({ seller }) => seller).filter(Number.isFinite);
    const owner = sellers.length ? Math.min(...sellers) : save.profiles ? 1 : save.hero.own?.seller ?? 0;
    const by = MAP.plotCentre(owner).x - MAP.home.x;
    save.things = save.things.map((thing) => (THINGS[thing.kind]?.made && thing.kind !== "joiner" && gap(thing, MAP.home) <= MAP.home.r ? { ...thing, x: thing.x + by } : thing));
  },

  step(world, dt) {
    for (const trap of world.bodies) if (trap.kind === "fishtrap" && !trap.gone) catchDrifts(world, trap, dt);
    for (const hero of world.players) outlandRides(world, hero, "gate", [GATE, plotGate(hero.seller)], true, hero.x < MAP.width ? "My own ground" : "Back in town", dt);
  },
};

Object.assign(THINGS, { springstone: craftMade({ r: 16, hp: 60, soft: true, station: true }) });
