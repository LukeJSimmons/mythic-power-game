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

test("jumping ashore leaves the boat in the water", () => {
  const world = at("speed", water), boat = world.add("raft", water.x, water.y), { hero } = world;
  assert.ok(act(world, { do: "grab" }).ok);
  world.step(1 / 60);
  let shore = water.x;
  while (MAP.isWater(shore, water.y)) shore += 10;
  Object.assign(hero, { x: shore + 30, z: 60 });
  run(world, 1, { ...still, x: 1 });
  assert.ok(!boat.puller && !hero.helm && MAP.isWater(boat.x, boat.y));
  assert.equal(hero.walkSpeed, KINDS.hero.walkSpeed);
});

test("a grabbed boat moves as I do, and stops at the shore", () => {
  for (const kind of ["raft", "skiff", "racer"]) {
    const world = at("speed", water), boat = world.add(kind, water.x, water.y, { make: "speed:high:0", holder: 0 });
    assert.ok(act(world, { do: "grab" }).ok);
    let worst = 0;
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60, { ...still, x: 1 });
      worst = Math.max(worst, gap(world.hero, boat));
      assert.ok(MAP.isWater(world.hero.x, world.hero.y), `${kind} ran aground`);
    }
    assert.ok(worst < 1 && boat.puller === world.hero.id, `${kind} ${worst}`);
  }
});

test("six paths, each one tier further, and none crosses to the other", () => {
  const ends = { campfire: ["greatBeacon", "crucible"], fishtrap: ["trawl", "greatWeir"], raft: ["ferry", "racer"] };
  for (const [base, tops] of Object.entries(ends))
    for (const top of tops) {
      assert.equal(itemRoot(top), base);
      assert.equal(CRAFTS[CRAFTS[top].from].from, base);
    }
  for (const [id, { text, from, near }] of Object.entries(UPGRADES)) assert.ok(text && CRAFTS[from] && WORKSHOPS[near].includes(id) && (CRAFTS[id].makes.look || itemIsKnown(`${id}@size:high:0`)), id);
});

test("an upgrade uses up the old item and keeps its law and maker", () => {
  const world = stocked(at("weight"));
  world.hero.kit = { "campfire@size:low:7": 1, campfire: 1 };
  assert.ok(act(world, { do: "make", id: "beacon", of: "campfire@size:low:7" }).ok);
  assert.deepEqual(world.hero.kit, { campfire: 1, "beacon@size:low:7": 1 });
  assert.ok(act(world, { do: "make", id: "greatBeacon" }).ok);
  assert.deepEqual(world.hero.kit, { campfire: 1, "greatBeacon@size:low:7": 1 });
  assert.ok(!act(world, { do: "make", id: "crucible" }).ok);
  assert.equal(act(world, { do: "make", id: "forge" }).why, "I need to make the campfire with a law for this to work");
});

test("a beacon reaches far, a forge doubles, and neither passes the limit", () => {
  for (const [kind, far, near] of [["beacon", 200, 1], ["forge", 200, 2]]) {
    const world = at("weight");
    const fire = world.add(kind, OPEN.x + 500, OPEN.y, { make: "size:high:0", holder: 0 });
    const close = world.add("boulder", fire.x + 55, fire.y), off = world.add("boulder", fire.x + far, fire.y);
    run(world, 0.5);
    assert.equal(close.dials.size.target, near);
    assert.equal(Boolean(off.dials.size?.target), kind === "beacon");
    assert.equal(fire.dials.size.target, 1);
    world.add(kind, fire.x, fire.y + 50, { make: "size:high:0", holder: 0 });
    run(world, 0.5);
    assert.equal(close.dials.size.target, LIMIT);
  }
});

test("a great beacon's law goes with me for a while after I leave", () => {
  const world = at("size");
  world.add("greatBeacon", OPEN.x + 100, OPEN.y, { make: "weight:high:0", holder: 0 });
  run(world, 0.5);
  Object.assign(world.hero, { x: OPEN.x - 700 });
  run(world, 5);
  assert.equal(world.hero.dials.weight.target, 1);
  run(world, 18);
  assert.equal(world.hero.dials.weight?.target ?? 0, 0);
});

test("a crucible jolts what is in its ring", () => {
  const world = at("size");
  const fire = world.add("crucible", OPEN.x + 400, OPEN.y), rock = world.add("boulder", fire.x + 70, fire.y), off = world.add("boulder", fire.x + 400, fire.y);
  run(world, 4.3);
  assert.ok(rock.x > fire.x + 75);
  assert.equal(off.x, fire.x + 400);
});

test("a trap holds a small foe a while, then it struggles free, and takes debris", () => {
  const world = at("size");
  const trap = world.add("fishtrap", OPEN.x + 500, OPEN.y);
  const hound = world.add("hound", trap.x + 5, trap.y), brute = world.add("brute", trap.x - 10, trap.y);
  world.add("chunk", trap.x, trap.y + 10, { item: "stone", count: 2, age: 1 });
  run(world, 1);
  assert.equal(hound.heldBy, trap.id);
  assert.equal(brute.heldBy, undefined);
  assert.ok(gap(hound, trap) < 1);
  assert.equal(trap.stone, 2);
  run(world, UPGRADE_HELD.lasts);
  assert.equal(hound.heldBy, undefined);
  Object.assign(world.hero, { x: trap.x, y: trap.y });
  run(world, 0.2);
  assert.equal(world.hero.pack.stone, 2);
});

test("a trawl holds three, and big ones", () => {
  const world = at("size");
  const trap = world.add("trawl", OPEN.x + 500, OPEN.y);
  const caught = ["brute", "hound", "archer", "hound"].map((kind, i) => world.add(kind, trap.x + i * 3, trap.y));
  run(world, 0.2);
  assert.equal(caught.filter((foe) => foe.heldBy === trap.id).length, 3);
  assert.equal(caught[0].heldBy, trap.id);
});

test("a net is towed behind its owner until hit, and a friend can't take it in tow", () => {
  const world = at("size");
  world.hero.seller = 0;
  const net = world.add("net", OPEN.x, OPEN.y, { holder: 0 });
  const friend = world.addPlayer(power("weight"), { seller: 7 });
  Object.assign(world.hero, { x: OPEN.x - 900 });
  Object.assign(friend, OPEN);
  run(world, 0.2);
  assert.equal(net.towedBy, undefined);
  Object.assign(friend, { x: OPEN.x - 900 });
  Object.assign(world.hero, OPEN);
  run(world, 0.2);
  assert.equal(net.towedBy, world.hero.id);
  run(world, 2, { ...still, x: -1 });
  assert.ok(gap(net, world.hero) < 80 && net.x < OPEN.x - 100);
  THINGS.net.struck(world, world.hero, net);
  const left = net.x;
  run(world, 1, { ...still, x: -1 });
  assert.equal(net.x, left);
});

test("a weir turns things aside and funnels them to its mouth, and a great weir's arm can be aimed", () => {
  const world = at("size");
  const weir = world.add("weir", OPEN.x + 500, OPEN.y, { angle: 0 });
  const inside = world.add("chunk", weir.x + 70, weir.y + 5, { item: "stone", count: 1, age: 1 });
  const hound = world.add("hound", weir.x + 30, weir.y);
  const stray = world.add("chunk", weir.x + 40, weir.y - 60, { item: "wood", count: 1, age: 1 });
  run(world, 2);
  assert.ok(inside.gone && weir.stone === 1);
  assert.equal(hound.heldBy, weir.id);
  assert.ok(!stray.gone);
  const great = world.add("greatWeir", OPEN.x + 500, OPEN.y + 400, { angle: 0, holder: 0 });
  Object.assign(world.hero, { seller: 0, x: great.x, y: great.y + 60 });
  THINGS.greatWeir.struck(world, world.hero, great);
  assert.equal(great.armB, Math.PI / 2);
});

test("a skiff outpaces a raft and leaves a wake that holds its law", () => {
  const ride = (kind) => {
    const world = at("size", water);
    const boat = world.add(kind, water.x, water.y, { make: "weight:high:0", holder: 0 });
    assert.ok(act(world, { do: "grab" }).ok);
    run(world, 0.7, { ...still, y: 1 });
    return { world, boat };
  };
  const raft = ride("raft"), skiff = ride("skiff");
  assert.ok(skiff.boat.y > raft.boat.y + 20);
  assert.ok(skiff.world.wakes.length && !raft.world.wakes);
  const wake = skiff.world.wakes[0], fish = skiff.world.add("fish", wake.x, wake.y);
  run(skiff.world, 0.1);
  assert.equal(fish.dials.weight.target, 1);
  run(skiff.world, 5);
  assert.equal(skiff.world.wakes.length, 0);
});

test("cutting across a racer's wake jumps the boat and whoever is aboard", () => {
  const world = at("size", water);
  const boat = world.add("racer", water.x, water.y);
  assert.ok(act(world, { do: "grab" }).ok);
  world.wakes = [{ x: water.x + 15, y: water.y, angle: Math.PI / 2, born: -5, until: 99, jumps: true }];
  let high = 0;
  for (let i = 0; i < 30; i++) {
    world.step(1 / 60, { ...still, x: 1 });
    high = Math.max(high, Math.min(boat.z, world.hero.z));
  }
  assert.ok(high > 10, `${high}`);
  run(world, 1);
  assert.ok(boat.z === 0 && !world.hero.washing && gap(world.hero, boat) < boat.r);
});

test("a barge takes on cargo and gives it to its owner when hit from off it", () => {
  const world = at("size", water);
  const barge = world.add("barge", water.x + 10, water.y, { holder: 0 });
  world.hero.seller = 0;
  world.add("chunk", barge.x + 30, barge.y, { item: "ore", count: 3, age: 1 });
  Object.assign(world.hero, { x: water.x - 200 });
  run(world, 0.2);
  assert.equal(barge.ore, 3);
  THINGS.barge.struck(world, world.hero, barge);
  assert.equal(world.hero.pack.ore, 3);
  assert.equal(barge.ore, 0);
});

test("a ferry comes when anyone stands still at the water's edge, even from far off", () => {
  let shore = null;
  for (let far = 0; far < 600 && !shore; far += 5) if (!MAP.isWater(water.x + far, water.y)) shore = { x: water.x + far + 10, y: water.y };
  for (const distance of [0, 6000]) {
    const world = at("size", shore);
    const ferry = { x: water.x, y: water.y + 200 };
    if (distance) world.areaAt(water.x, water.y + distance).things.push({ kind: "ferry", x: water.x, y: water.y + distance, make: "size:high:0", holder: 3 });
    else world.add("ferry", ferry.x, ferry.y, { holder: 3 });
    run(world, 4);
    const came = only(world, "ferry");
    assert.ok(came && gap(came, world.hero) < came.r + 8, `${distance}`);
  }
});

test("upgraded items place, save, reload and reach friends with their law", () => {
  const world = at("size");
  world.hero.seller = 0;
  world.hero.kit = { "forge@weight:high:0": 1 };
  assert.ok(act(world, { do: "hold", id: "forge" }).ok);
  run(world, 0.1);
  const { x, y, angle, ok, why } = world.hero.placing;
  assert.ok(ok, why);
  assert.ok(act(world, { do: "place", x, y, angle }).ok);
  const again = new Valley(power("size"), { save: copy(world.save()) });
  assert.equal(only(again, "forge").make, "weight:high:0");

  const shared = new SharedValley({ random: makeRandom(9) }), reporter = new Reporter(shared), mirror = new Mirror();
  const key = "a".repeat(20), ann = shared.enter(key, "Ann");
  ann.kit = { "campfire@size:high:0": 1 };
  ann.pack = { brick: 20, "cloud-wool": 20 };
  teachAll(ann);
  shared.add("kiln", ann.x + 60, ann.y);
  assert.ok(shared.craft(ann, { do: "make", id: "beacon", of: "campfire@size:high:0" }).ok);
  const weir = shared.add("greatWeir", ann.x + 150, ann.y, { make: "size:high:0", holder: ann.seller, armA: 1 });
  shared.step(1 / 60);
  reporter.look();
  mirror.take(copy(reporter.newsFor({ hero: ann })));
  assert.equal(mirror.bodies.get(weir.id).armA, 1);
  assert.deepEqual(mirror.world.hero.kit, { "beacon@size:high:0": 1 });
  shared.leave(ann);
  const back = new SharedValley({ random: makeRandom(9), save: copy(shared.save()) });
  assert.deepEqual(back.enter(key, "Ann").kit, { "beacon@size:high:0": 1 });
  assert.equal(back.bodies.find((body) => body.kind === "greatWeir").armA, 1);
});

test("an upgraded item goes through the swap chest with its law", () => {
  const world = at("size"), friend = world.addPlayer(power("weight"), { seller: 7 });
  Object.assign(world.hero, { seller: 0, x: MAP.home.x - 350, y: MAP.home.y - 50, kit: { "barge@size:high:0": 1 } });
  Object.assign(friend, { x: world.hero.x, y: world.hero.y, kit: { skiff: 1 } });
  assert.ok(act(world, { do: "offer", give: "barge@size:high:0", count: 1, want: "skiff", wantCount: 1 }).ok);
  assert.ok(act(world, { do: "accept", offer: world.offers[0].id }, friend).ok);
  assert.deepEqual(friend.kit, { "barge@size:high:0": 1 });
  assert.deepEqual(world.hero.kit, { skiff: 1 });
});
