const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const OPEN = { x: 2400, y: 6000 };

const still = { x: 0, y: 0, aim: 0, distance: 100 };
const west = { ...still, x: -1 }, east = { ...still, x: 1 };
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
function at(x, y) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(findPower("weight-steal-cone-none-rush"), { random: makeRandom(3) });
  MAP.things = things;
  Object.assign(world.hero, { x, y });
  world.lookRound();
  return world;
}
const act = (world, what) => CRAFTING.act(world, world.hero, { do: what });
const find = (world, kind) => world.bodies.find((body) => body.kind === kind && !body.gone);
const EDGE = MAP.shelfEdge(2000);

test("the cliff stops me from below, and lets me drop off the top", () => {
  const world = at(EDGE + 150, 2000);
  run(world, 3, west);
  assert.ok(!MAP.isShelf(world.hero.x, world.hero.y));
  at(EDGE - 100, 2000);
  const above = at(EDGE - 100, 2000);
  run(above, 2, east);
  assert.ok(above.hero.x > EDGE + 50);
  assert.ok(!above.hero.down);
});

test("climbing the shelf earns a title and the rope lift", () => {
  const [foot, top] = OUTLANDS.highshelf.shortcut.ends;
  const world = at(EDGE - 200, 2000);
  run(world, 0.2);
  assert.equal(world.hero.title, "Cloud-walker");
  Object.assign(world.hero, foot);
  run(world, 2);
  assert.ok(gap(world.hero, top) < 5);
});

test("cloud wool grows only on the shelf and takes no mark", () => {
  const reeds = OUTLANDS.highshelf.things().filter(({ kind }) => kind === "cloudreed");
  assert.ok(reeds.every(({ x, y }) => MAP.isShelf(x, y)));
  const world = at(300, 1000), reed = world.add("cloudreed", 300, 1000);
  world.change(reed, "weight", -2, 5);
  world.as(world.hero, () => world.hurt(reed, 999, "hit"));
  assert.equal(find(world, "chunk").item, "cloud-wool");
  assert.ok(!MARKABLE.includes("cloud-wool"));
});

test("a bale eased over the edge lands whole and gives the hoist, but a flung one bursts", () => {
  const world = at(EDGE + 200, 2000), bale = world.add("bale", EDGE - 200, 2000);
  run(world, 0.1);
  Object.assign(bale, { x: EDGE + 60, vx: 600 });
  run(world, 0.1);
  assert.ok(gap(bale, { x: EDGE - 200, y: 2000 }) < 20 && !world.hero.pack["cloud-hoist"]);
  Object.assign(bale, { x: EDGE + 60, vx: 0 });
  run(world, 4);
  assert.equal(world.hero.pack["cloud-hoist"], 1);
  assert.ok(MAP.isShelf(bale.x, bale.y));
});

test("a hoist carries me and my load both ways, frays with use and takes cloud wool", () => {
  const world = at(EDGE + 80, 2000);
  world.hero.pack = { "cloud-hoist": 1, "cloud-wool": HOIST.wool };
  assert.ok(act(world, "rig").ok);
  const hoist = find(world, "hoist");
  assert.ok(MAP.isShelf(hoist.toX, hoist.toY));
  const foot = { x: hoist.x, y: hoist.y };
  Object.assign(world.hero, { x: foot.x + 200 });
  run(world, 0.2);
  Object.assign(world.hero, foot);
  const cart = world.add("cart", foot.x + 50, foot.y);
  run(world, 2);
  assert.ok(MAP.isShelf(world.hero.x, world.hero.y) && MAP.isShelf(cart.x, cart.y));
  assert.equal(hoist.frays, 1);
  hoist.frays = HOIST.frays;
  Object.assign(world.hero, { x: foot.x + 200, y: foot.y });
  run(world, 0.2);
  Object.assign(world.hero, foot);
  run(world, 2);
  assert.ok(gap(world.hero, foot) < 5);
  assert.match(act(world, "lift").why, /renewing/);
  for (let i = 0; i < STATION.work; i++) stationStruck(world, world.hero, hoist);
  assert.equal(hoist.frays, 0);
  assert.ok(act(world, "lift").ok);
});

test("cloud wool hung in a rack dries more at a time, and comes back when I pick it up", () => {
  const world = at(OPEN.x, OPEN.y), { hero } = world, rack = world.add("rack", hero.x + 60, hero.y);
  const strike = () => { for (let i = 0; i < STATION.work; i++) stationStruck(world, hero, rack); };
  Object.assign(hero, { pack: { "cloud-wool": 6, fish: 20 }, loading: ["cloud-wool"] });
  strike();
  assert.ok(rack.reeded);
  strike();
  assert.equal(hero.pack["dried-fish"], 8);
  act(world, "take");
  assert.equal(hero.pack["cloud-wool"], 6);
});

test("a springboard hops me up onto the shelf", () => {
  const world = at(EDGE + 130, 2000);
  world.add("springboard", EDGE + 70, 2000);
  run(world, 1.5, west);
  assert.ok(MAP.isShelf(world.hero.x, world.hero.y), `${world.hero.x}`);
});

test("walking the bale to the edge is enough to lower it", () => {
  const world = at(EDGE + 200, 2000), bale = world.add("bale", EDGE - 70, 2000);
  Object.assign(world.hero, { x: bale.x - 45, y: 2000 });
  run(world, 5, east);
  assert.equal(world.hero.pack["cloud-hoist"], 1);
});

test("a floating hero springs onto the shelf and is counted as arrived", () => {
  const world = at(EDGE + 160, 2000);
  world.add("springboard", EDGE + 75, 2000);
  world.change(world.hero, "weight", -2, 30);
  run(world, 1);
  assert.ok(world.hero.lift > 0);
  run(world, 2.5, west);
  assert.ok(MAP.isShelf(world.hero.x, world.hero.y), `${world.hero.x}`);
  run(world, 1);
  assert.ok(world.hero.firsts["crossed highshelf"]);
});

test("a hoist that went into storage at home still goes up at a cliff", () => {
  const world = at(EDGE + 80, 2000);
  world.hero.stores = { "cloud-hoist": 1 };
  assert.ok(act(world, "rig").ok);
  assert.equal(goodsCount(world.hero.stores, "cloud-hoist"), 0);
});
