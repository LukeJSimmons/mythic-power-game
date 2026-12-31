const test = require("node:test");
const assert = require("node:assert");
require("./load.js");
require("./server.js");

const still = { x: 0, y: 0, aim: 0, distance: 60 };
const OPEN = { x: 3900, y: 5200 };
const power = (law) => findPower(`${law}-steal-cone-none-rush`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
const act = (world, action, hero = world.hero) => CRAFTING.act(world, hero, action);
const only = (world, kind) => world.bodies.find((body) => body.kind === kind && !body.gone);

function at(law = "size", spot = OPEN) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(power(law), { random: makeRandom(3) });
  MAP.things = things;
  Object.assign(world.hero, spot);
  teachAll(world.hero);
  world.lookRound();
  return world;
}
const water = (() => {
  for (const [x, y] of MAP.river.points) {
    const wide = [[0, 0], [150, 0], [-150, 0], [0, 150], [0, -150]];
    if (x > 300 && y > 300 && wide.every(([dx, dy]) => MAP.isWater(x + dx, y + dy))) return { x, y };
  }
  return null;
})();
const stocked = (world) => {
  Object.keys(WORKSHOPS).forEach((kind, i) => world.add(kind, world.hero.x + 90 + (i % 4) * 20, world.hero.y - 90 + i * 20));
  world.hero.pack = Object.fromEntries(CRAFT_GOODS.map((item) => [item, 99]));
  return world;
};

const cliff = (() => {
  for (let y = 300; y < 2500; y += 20) for (let x = 600; x < 1100; x += 5) if (MAP.isWall(x, y) && MAP.isWall(x - 15, y) && MAP.isWall(x + 15, y)) return { x, y };
  return null;
})();
const lawed = (world, kind, x, y, more = {}) => world.add(kind, x, y, { make: "weight:high:0", holder: 0, ...more });

test("fences, bridges and lanterns each have two paths of two tiers, at the ladder's workshops", () => {
  const paths = { fence: [["palisade", "rampart"], ["gate", "sluice"]], planks: [["causeway", "span"], ["drawbridge", "turningBridge"]], lantern: [["lighthouse", "star"], ["handLantern", "spotlight"]] };
  const places = { fence: ["loom", "anvil"], planks: ["anvil", "relicTable"], lantern: ["kiln", "glassworks"] };
  for (const [base, both] of Object.entries(paths))
    for (const [second, third] of both) {
      assert.deepEqual([CRAFTS[second].from, CRAFTS[third].from, itemRoot(third)], [base, second, base]);
      assert.deepEqual([CRAFTS[second].near, CRAFTS[third].near], places[base]);
      assert.ok(itemIsKnown(`${third}@size:low:3`) && CRAFTS[third].text);
    }
  const world = stocked(at("weight"));
  assert.ok(act(world, { do: "make", id: "fence", way: "low" }).ok);
  assert.ok(act(world, { do: "make", id: "gate" }).ok);
  assert.ok(act(world, { do: "make", id: "sluice" }).ok);
  assert.deepEqual(world.hero.kit, { "sluice@weight:low:0": 1 });
  assert.ok(!act(world, { do: "make", id: "rampart" }).ok);
});

test("a fence gives its law to what touches it, a bridge to what stands on it, a lantern to what its light reaches", () => {
  for (const [kind, on, off] of [["fence", 36, 90], ["planks", 60, 130], ["lantern", 90, 200]]) {
    const world = at("size");
    lawed(world, kind, OPEN.x + 500, OPEN.y);
    const near = world.add("boulder", OPEN.x + 500 + on, OPEN.y), far = world.add("boulder", OPEN.x + 500 - off, OPEN.y);
    run(world, 0.2);
    assert.equal(near.dials.weight?.target, 1, kind);
    assert.equal(far.dials.weight?.target ?? 0, 0, kind);
  }
});

test("a palisade stops what would hop a fence", () => {
  for (const [kind, stopped] of [["fence", false], ["palisade", true]]) {
    const world = at("size"), wall = world.add(kind, OPEN.x + 500, OPEN.y);
    const rock = world.add("boulder", wall.x - 5, wall.y, { z: 70 });
    world.step(1 / 60, still);
    assert.equal(gap(rock, wall) >= wall.r + rock.r - 1, stopped, kind);
  }
});

test("I climb a rampart by walking into it, walk along it, and drop off the side", () => {
  const world = at("size"), first = world.add("rampart", OPEN.x + 80, OPEN.y, { angle: 0 });
  world.add("rampart", first.x + 68, OPEN.y, { angle: 0 });
  run(world, 1, { ...still, x: 1 });
  assert.ok(world.hero.onTop && world.hero.z > 40);
  assert.ok(world.hero.x > first.x + 45, `${world.hero.x}`);
  run(world, 1, { ...still, y: 1 });
  assert.ok(!world.hero.onTop && world.hero.z === 0);
});

test("a gate opens for players and nothing else", () => {
  const world = at("size"), gate = world.add("gate", OPEN.x + 100, OPEN.y);
  const friend = world.addPlayer(power("weight"), { seller: 7 });
  const rock = world.add("boulder", gate.x + 5, gate.y);
  Object.assign(world.hero, { x: gate.x, y: gate.y });
  Object.assign(friend, { x: gate.x + 300, y: gate.y });
  world.step(1 / 60, still);
  assert.ok(gap(world.hero, gate) < 20);
  assert.ok(gap(rock, gate) >= gate.r + rock.r - 1); Object.assign(world.hero, { x: gate.x - 300 }); Object.assign(friend, { x: gate.x, y: gate.y }); world.step(1 / 60, still); assert.ok(gap(friend, gate) < 20);
});

test("a sluice lets through only what its owner chooses by hitting it", () => {
  const world = at("size"), sluice = world.add("sluice", OPEN.x + 500, OPEN.y, { holder: 0 });
  Object.assign(world.hero, { seller: 0 });
  const friend = world.addPlayer(power("weight"), { seller: 7 });
  const stopped = (body) => {
    Object.assign(body, { x: sluice.x + 3, y: sluice.y });
    world.step(1 / 60, still);
    return gap(body, sluice) > 30;
  };
  const chunk = world.add("chunk", sluice.x, sluice.y, { item: "stone", count: 1, age: 0 });
  assert.deepEqual([stopped(chunk), stopped(friend)], [true, false]);
  THINGS.sluice.struck(world, friend, sluice);
  assert.equal(sluice.passes, undefined);
  THINGS.sluice.struck(world, world.hero, sluice);
  assert.equal(sluice.passes, "goods");
  Object.assign(friend, { x: sluice.x - 300 });
  assert.equal(stopped(chunk), false);
  assert.equal(stopped(friend), true);
  assert.equal(craftBlocked("sluice", water.x, water.y, []), "");
  assert.equal(craftBlocked("gate", water.x, water.y, []), "Not in the water");
});

test("a span goes over a cliff and carries me across it, where a plank bridge can't", () => {
  assert.equal(craftBlocked("planks", cliff.x, cliff.y, []), "This needs water");
  assert.equal(craftBlocked("span", cliff.x, cliff.y, []), "");
  const crosses = (kind) => {
    const world = at("size", { x: cliff.x + 110, y: cliff.y });
    if (kind) world.add(kind, cliff.x, cliff.y);
    run(world, 1, { ...still, x: -1 });
    return world.hero.x < cliff.x - 30;
  };
  assert.deepEqual([crosses(null), crosses("span")], [false, true]);
});

test("a causeway rolls a cart faster", () => {
  const world = at("size");
  const causeway = world.add("causeway", water.x, water.y), cart = world.add("cart", water.x, water.y);
  assert.equal(buildingCartPace(world, cart), BUILDING_PAVED);
  cart.x = causeway.x + 400;
  assert.equal(buildingCartPace(world, cart), 1);
});

test("a drawbridge is lifted and dropped by a hit from the bank", () => {
  const world = at("size", water), bridge = lawed(world, "drawbridge", water.x, water.y);
  THINGS.drawbridge.struck(world, world.hero, bridge);
  assert.ok(!bridge.raised);
  world.hero.x += 200;
  THINGS.drawbridge.struck(world, world.hero, bridge);
  assert.ok(bridge.raised);
  Object.assign(world.hero, water);
  assert.ok(!world.isCarried(world.hero));
  const rock = world.add("boulder", water.x + 40, water.y);
  run(world, 0.2);
  assert.equal(rock.dials.weight?.target ?? 0, 0);
  const again = new Valley(power("size"), { save: copy(world.save()) });
  assert.equal(only(again, "drawbridge").raised, true);
});

test("a turning bridge swings and flings what is aboard", () => {
  const world = at("size", water), bridge = world.add("turningBridge", water.x, water.y, { angle: 0 });
  const rock = world.add("boulder", water.x + 50, water.y);
  world.hero.x += 200;
  THINGS.turningBridge.struck(world, world.hero, bridge);
  assert.ok(rock.vy > 100 && rock.vz > 0);
  assert.ok(Math.abs(bridge.angle - Math.PI / 2) < 0.01);
});

test("a lighthouse and a star point me back ahead of nearer lanterns, and a star lights wide", () => {
  const world = at("size");
  for (let i = 0; i < 3; i++) world.add("lantern", OPEN.x + 60 + i * 60, OPEN.y + 200);
  world.areaAt(OPEN.x + 5000, OPEN.y).things.push({ kind: "lighthouse", x: OPEN.x + 5000, y: OPEN.y });
  run(world, 1.2);
  assert.deepEqual(world.hero.lights[0], { x: OPEN.x + 5000, y: OPEN.y, far: true });
  const star = lawed(world, "star", OPEN.x, OPEN.y - 300), rock = world.add("boulder", star.x + 290, star.y);
  run(world, 0.2);
  assert.equal(rock.dials.weight.target, 1);
});

test("a hand lantern's ring moves with whoever carries it, and only while carried", () => {
  const world = at("size");
  world.hero.kit = { "handLantern@weight:high:0": 1 };
  const rock = world.add("boulder", OPEN.x + 60, OPEN.y);
  run(world, 0.3);
  assert.equal(rock.dials.weight?.target ?? 0, 0);
  assert.ok(act(world, { do: "carry", id: "handLantern@weight:high:0" }).ok);
  run(world, 0.2);
  assert.equal(rock.dials.weight.target, 1);
  assert.equal(world.hero.dials.weight.target, 1);
  const again = new Valley(power("size"), { save: copy(world.save()) });
  assert.equal(again.hero.carried, "handLantern@weight:high:0");
  act(world, { do: "carry", id: null });
  run(world, 1);
  assert.equal(rock.dials.weight?.target ?? 0, 0);
  assert.ok(!act(world, { do: "carry", id: "lantern" }).ok);
});

test("a spotlight reaches far along one line, carried or set down", () => {
  const world = at("size");
  world.hero.kit = { "spotlight@weight:high:0": 1 };
  const far = world.add("boulder", OPEN.x + 350, OPEN.y), side = world.add("boulder", OPEN.x, OPEN.y + 150);
  act(world, { do: "carry", id: "spotlight@weight:high:0" });
  run(world, 0.2);
  assert.equal(far.dials.weight.target, 1);
  assert.equal(side.dials.weight?.target ?? 0, 0);
  act(world, { do: "carry", id: null });
  const lamp = lawed(world, "spotlight", OPEN.x, OPEN.y - 100, { angle: 0 });
  world.hero.seller = 0;
  Object.assign(world.hero, { x: lamp.x, y: lamp.y - 60 });
  THINGS.spotlight.struck(world, world.hero, lamp);
  const below = world.add("boulder", lamp.x, lamp.y + 250);
  run(world, 0.2);
  assert.equal(below.dials.weight.target, 1);
});

test("friends see carried lights and choices, and they stay through leaving", () => {
  const shared = new SharedValley({ random: makeRandom(9) }), reporter = new Reporter(shared), mirror = new Mirror();
  const key = "a".repeat(20), ann = shared.enter(key, "Ann");
  ann.kit = { "handLantern@size:high:0": 1, "palisade@size:high:0": 1 };
  assert.ok(shared.craft(ann, { do: "carry", id: "handLantern@size:high:0" }).ok);
  const sluice = shared.add("sluice", ann.x + 150, ann.y, { holder: ann.seller, passes: "water" });
  shared.step(1 / 60);
  reporter.look();
  mirror.take(copy(reporter.newsFor({ hero: ann })));
  assert.equal(mirror.world.hero.carried, "handLantern@size:high:0");
  assert.equal(mirror.bodies.get(sluice.id).passes, "water");
  shared.leave(ann);
  const back = new SharedValley({ random: makeRandom(9), save: copy(shared.save()) });
  assert.equal(back.enter(key, "Ann").carried, "handLantern@size:high:0");
});
