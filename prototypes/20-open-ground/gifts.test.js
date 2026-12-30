const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const power = () => findPower("weight-steal-cone-none-rush");
const still = { x: 0, y: 0, aim: 0, distance: 100 };
const run = (world, seconds) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, still); };
const act = (world, what) => CRAFTING.act(world, world.hero, { do: what });
const all = (world, kind) => [...world.bodies.filter((body) => body.kind === kind && !body.gone), ...[...world.areas.values()].flatMap(({ things }) => things).filter((thing) => thing.kind === kind)];

function empty(at, options = {}) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(power(), { random: makeRandom(5), ...options });
  MAP.things = things;
  Object.assign(world.hero, at);
  world.lookRound();
  return world;
}

const OPEN = { x: 5200, y: 5200 };
function workshop() {
  const world = empty(OPEN);
  const saw = world.add("sawbench", OPEN.x - 100, OPEN.y), kiln = world.add("kiln", OPEN.x + 100, OPEN.y);
  world.hero.pack = { wood: 100, stone: 100, "spring-stone": 1 };
  return { world, saw, kiln };
}
const work = (world, station) => { for (let i = 0; i < STATION.work; i++) stationStruck(world, world.hero, station); };
const oldPlot = (seller, dx, dy) => ({ x: 15000 + seller * 4000 + dx, y: 6000 + dy });

test("a version 19 plot comes back beside home with nothing lost", () => {
  const save = {
    things: [
      { kind: "sawbench", ...oldPlot(0, 100, 0) }, { kind: "kiln", ...oldPlot(0, -100, 0), reeded: true },
      { kind: "springstone", ...oldPlot(0, 0, 0), silt: 3 }, { kind: "glowlamp", ...oldPlot(0, 0, 400), dim: 2 },
      { kind: "crop", ...oldPlot(0, 55, 400), ripe: 1 }, { kind: "hauler", ...oldPlot(0, 200, 200), seller: 0, wood: 4 },
      { kind: "lantern", x: 5000, y: 5000 },
    ],
    hero: {},
  };
  const count = save.things.length;
  GIFTING.comeHome(save);
  assert.equal(save.things.length, count);
  assert.ok(save.things.every(({ x }) => x <= MAP.width));
  const of = (kind) => save.things.find((thing) => thing.kind === kind);
  for (const kind of ["sawbench", "kiln", "springstone", "glowlamp", "hauler"]) assert.equal(of(kind).owner, 0);
  for (const kind of ["sawbench", "kiln"]) assert.ok(gap(of(kind), MAP.home) < MAP.home.r + 1500);
  assert.ok(gap(of("springstone"), of("sawbench")) < CHANNEL.reach && gap(of("springstone"), of("kiln")) < CHANNEL.reach);
  assert.ok(gap(of("crop"), of("glowlamp")) < GARDEN.reach && of("crop").sown);
  assert.deepEqual([of("kiln").reeded, of("springstone").silt, of("hauler").wood, of("lantern").x], [true, 3, 4, 5000]);
});

test("each player's plot comes back as their own", () => {
  const save = { things: [{ kind: "kiln", ...oldPlot(2, 0, 0) }, { kind: "kiln", ...oldPlot(4, 0, 0) }], profiles: { a: { seller: 4 }, b: { seller: 2 } }, hero: {} };
  GIFTING.comeHome(save);
  assert.deepEqual(save.things.map(({ owner }) => owner), [2, 4]);
  assert.ok(gap(save.things[0], save.things[1]) >= 30);
});

test("lifting a lamp leaves the wild crops growing", () => {
  const world = empty(OPEN);
  world.hero.pack = { glowstone: 1 };
  assert.ok(act(world, "glow").ok);
  world.add("crop", OPEN.x + GARDEN.spread, OPEN.y + 20, { ripe: 1 });
  assert.ok(act(world, "lift").ok);
  run(world, 0.1);
  assert.equal(all(world, "crop").length, 1);
});

test("a catch set in the current must drift away and come back to give a spring stone", () => {
  const { island } = MAP.lake, at = { x: island.x + 500, y: island.y };
  const world = empty({ x: island.x + 440, y: island.y });
  const trap = world.add("fishtrap", at.x, at.y);
  run(world, 1);
  assert.ok(!world.hero.pack["spring-stone"]);
  const far = { x: island.x - 440, y: island.y };
  for (let i = 0; i < 60 * 60 && !world.hero.pack["spring-stone"]; i++) {
    Object.assign(world.hero, far);
    world.step(1 / 60, still);
  }
  assert.equal(world.hero.pack["spring-stone"], 1);
  assert.equal(world.hero.kit.fishtrap, 1);
  assert.ok(trap.gone);
});

test("a catch that stays beside me catches nothing", () => {
  const { island } = MAP.lake, world = empty({ x: island.x + 500, y: island.y });
  const trap = world.add("fishtrap", island.x + 560, island.y);
  for (let i = 0; i < 60 * 20; i++) {
    Object.assign(world.hero, { x: trap.x - 60, y: trap.y });
    world.step(1 / 60, still);
  }
  assert.ok(!trap.gone && !world.hero.pack["spring-stone"]);
});

test("a channel works a load at the other end", () => {
  const { world, saw } = workshop();
  assert.ok(act(world, "lay").ok);
  assert.ok(!world.hero.pack["spring-stone"]);
  work(world, saw);
  assert.equal(world.hero.pack.planks, STATION.load);
  assert.equal(world.hero.pack.brick, STATION.load);
});

test("a channel silts up with use only, and pearls clear it", () => {
  const { world, saw } = workshop();
  act(world, "lay");
  const [stone] = all(world, "springstone");
  world.time += 1e6;
  assert.ok(!stone.silt);
  for (let i = 0; i < CHANNEL.silts + 2; i++) work(world, saw);
  assert.equal(stone.silt, CHANNEL.silts);
  assert.equal(world.hero.pack.brick, CHANNEL.silts * STATION.load);
  assert.ok(!act(world, "lift").ok);
  work(world, stone);
  assert.equal(stone.silt, CHANNEL.silts);
  world.hero.pack.pearls = CHANNEL.pearls;
  work(world, stone);
  assert.equal(stone.silt, 0);
  assert.ok(act(world, "lift").ok);
  assert.equal(world.hero.pack["spring-stone"], 1);
});

test("a channel needs two stations of mine", () => {
  const bare = empty(OPEN);
  bare.hero.pack = { "spring-stone": 1 };
  assert.equal(act(bare, "lay").why, "I need two stations of mine close by");
  assert.equal(bare.hero.pack["spring-stone"], 1);
});

test("a spring stone can go through the swap chest", () => {
  const world = empty(MAP.start);
  world.hero.pack = { "spring-stone": 1 };
  assert.ok(CRAFTING.act(world, world.hero, { do: "offer", give: "spring-stone", count: 1, want: "pearls", wantCount: 5 }).ok);
});

test("each blow keeps what's being made on the station, and a finished load flies out by name", () => {
  const { world, saw } = workshop();
  stationStruck(world, world.hero, saw);
  assert.deepEqual([saw.worked, saw.from, saw.making], [1, "wood", "planks"]);
  stationStruck(world, world.hero, saw);
  stationStruck(world, world.hero, saw);
  assert.ok(!saw.worked && saw.doneAt === world.time);
  assert.equal(world.marks.filter(({ type }) => type === "chips").length, 3);
  assert.deepEqual(world.marks.filter(({ type }) => type === "yield").map(({ item }) => item), ["planks"]);
  assert.ok(!world.marks.some(({ type, text }) => type === "word" && / of /.test(text)));
});
