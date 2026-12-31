const test = require("node:test");
const assert = require("node:assert");
require("./load.js");
require("./server.js");

const still = { x: 0, y: 0, aim: 0, distance: 60 };
const east = { ...still, x: 1 };
const OPEN = { x: 3900, y: 5200 };
const power = (law) => findPower(`${law}-steal-cone-none-rush`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
const act = (world, action, hero = world.hero) => CRAFTING.act(world, hero, action);

function at(law = "size", spot = OPEN) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(power(law), { random: makeRandom(3) });
  MAP.things = things;
  Object.assign(world.hero, spot);
  teachAll(world.hero);
  world.lookRound();
  Object.assign(world, { foesNextAt: Infinity, gustNextAt: Infinity });
  return world;
}
const lawed = (world, kind, x, y, more = {}) => world.add(kind, x, y, { make: "weight:high:0", holder: 0, ...more });
const stocked = (world) => {
  Object.keys(WORKSHOPS).forEach((kind, i) => world.add(kind, world.hero.x + 90 + (i % 4) * 20, world.hero.y - 90 + i * 20));
  world.hero.pack = Object.fromEntries(CRAFT_GOODS.map((item) => [item, 99]));
  return world;
};
const PATHS = {
  springboard: [["catapult", "greatCatapult"], ["springPad", "springRoad"]],
  ridgeBoots: [["anchorBoots", "mountainBoots"], ["windBoots", "skyBoots"]],
  seamLantern: [["flare", "flareBundle"], ["hoodedLantern", "fedLantern"]],
  wardPost: [["bastion", "keep"], ["snarePost", "echoPost"]],
};

test("each key has two paths of two tiers that build on the old one and keep its law", () => {
  const places = { springboard: ["kiln", "glassworks"], ridgeBoots: ["anvil", "relicTable"], seamLantern: ["glassworks", "relicTable"], wardPost: ["relicTable", "relicTable"] };
  for (const [base, both] of Object.entries(PATHS))
    for (const [second, third] of both) {
      assert.deepEqual([CRAFTS[second].from, CRAFTS[third].from, itemRoot(third)], [base, second, base]);
      assert.deepEqual([CRAFTS[second].near, CRAFTS[third].near], places[base]);
      assert.ok(itemIsKnown(`${third}@size:low:3`) && CRAFTS[third].text);
      const world = stocked(at("weight"));
      for (const id of [base, second, third]) assert.ok(act(world, { do: "make", id, way: "low" }).ok, id);
      assert.deepEqual(world.hero.kit, { [`${third}@weight:low:0`]: 1 });
    }
});

test("every path still opens its region", () => {
  const world = at();
  for (const kind of [...PATHS.ridgeBoots.flat()]) {
    world.hero.kit = { [kind]: 1 };
    assert.ok(hasBoots(world.hero), kind);
  }
  for (const kind of [...PATHS.seamLantern.flat()]) {
    world.hero.kit = { [kind]: 1 };
    assert.ok(hasLantern(world.hero), kind);
  }
});

test("boots and lanterns give their law around whoever carries them", () => {
  for (const [kind, away] of [["ridgeBoots", 20], ["seamLantern", 80]]) {
    const world = at(), rock = world.add("boulder", OPEN.x + away + 20, OPEN.y);
    world.hero.kit = { [`${kind}@weight:high:0`]: 1 };
    run(world, 0.2);
    assert.equal(rock.dials.weight?.target, 1, kind);
  }
});

test("gear made last or chosen is the one in use", () => {
  const world = at();
  world.hero.kit = { "anchorBoots": 1, "windBoots": 1 };
  assert.equal(keysActive(world.hero, "ridgeBoots"), "windBoots");
  assert.ok(act(world, { do: "carry", id: "anchorBoots" }).ok);
  assert.equal(keysActive(world.hero, "ridgeBoots"), "anchorBoots");
});

test("anchor boots stop shoves, mountain boots hold friends close by too", () => {
  const world = at(), friend = world.addPlayer(power("size"));
  Object.assign(friend, { x: OPEN.x + 60, y: OPEN.y });
  world.hero.kit = { anchorBoots: 1 };
  world.push(world.hero, 0, 500);
  world.push(friend, 0, 500);
  assert.ok(!world.hero.vx && friend.vx);
  friend.vx = 0;
  world.hero.kit = { mountainBoots: 1 };
  world.push(friend, 0, 500);
  assert.ok(!friend.vx);
});

test("a catapult flings rocks the way it faces", () => {
  const world = at(), board = lawed(world, "catapult", OPEN.x + 300, OPEN.y, { angle: 0 });
  const rock = world.add("boulder", board.x, board.y);
  run(world, 1.3);
  assert.ok(rock.x > board.x + 400, `${rock.x - board.x}`);
});

test("a great catapult throws me far, and carries me home if I'm stranded", () => {
  const world = at(), board = world.add("greatCatapult", OPEN.x - 40, OPEN.y, { angle: Math.PI });
  run(world, 0.5, { ...still, x: -1 });
  run(world, 2);
  assert.ok(world.hero.x < board.x - 1200, `${world.hero.x}`);
  const gale = { x: MAP.galeEdge(1500) + 300, y: 1500 };
  Object.assign(world.hero, gale, { strandedUntil: world.time + 1 });
  run(world, 1.3);
  assert.ok(gap(world.hero, MAP.start) < 50);
});

test("two spring pads hop me between them", () => {
  const world = at(), from = world.add("springPad", OPEN.x + 40, OPEN.y, { holder: 0 }), to = world.add("springPad", OPEN.x + 40, OPEN.y + 400, { holder: 0 });
  run(world, 0.3, east);
  run(world, 1);
  assert.ok(gap(world.hero, to) < 80 && gap(world.hero, from) > 300);
});

test("a spring road passes me along and leaves me quick", () => {
  const world = at();
  const pads = [40, 340, 640].map((x) => world.add("springRoad", OPEN.x + x, OPEN.y, { holder: 0 }));
  run(world, 1.8, east);
  assert.ok(world.hero.x > pads[2].x - 20, `${world.hero.x - OPEN.x}`);
  assert.ok(world.hero.walkSpeed > KINDS.hero.walkSpeed);
});

test("a thrown flare stays, gives the lantern's law and burns out", () => {
  const world = at();
  world.hero.kit = { "flareBundle@weight:high:0": 1 };
  assert.ok(act(world, { do: "throw" }).ok);
  const lights = world.bodies.filter((body) => body.kind === "flareLight");
  assert.equal(lights.length, 3);
  const rock = world.add("boulder", lights[1].x + 40, lights[1].y);
  run(world, 0.2);
  assert.equal(rock.dials.weight?.target, 1);
  assert.ok(!act(world, { do: "throw" }).ok);
  run(world, 31);
  assert.ok(!world.bodies.some((body) => body.kind === "flareLight"));
});

test("a hooded lantern hushes me, and a fed one gains time once for each thing", () => {
  const world = at();
  world.hero.kit = { hoodedLantern: 1 };
  assert.ok(keysHush(world.hero) < 1);
  Object.assign(world.hero, { x: 11300, y: 7000, kit: { "fedLantern@weight:high:0": 1 }, worn: { "fedLantern@weight:high:0": [100] } });
  const rock = { id: -1 };
  keysFeeds(world, world.hero, rock);
  keysFeeds(world, world.hero, rock);
  assert.equal(world.hero.worn["fedLantern@weight:high:0"][0], 94);
});

test("ward posts keep foes off, a keep walls between two, and a snare holds and echoes", () => {
  const world = at(), post = world.add("bastion", OPEN.x + 700, OPEN.y), foe = world.add("hound", post.x + 100, post.y);
  run(world, 0.1);
  assert.ok(gap(foe, post) > 360);
  post.gone = foe.gone = true;
  const keeps = [-280, 280].map((dy) => world.add("keep", OPEN.x + 400, OPEN.y + dy, { holder: 0 }));
  const walled = world.add("hound", keeps[0].x + 5, OPEN.y);
  keysWalls(world, keeps[0]);
  assert.ok(Math.abs(walled.x - keeps[0].x) >= walled.r);
  for (const body of [...keeps, walled]) body.gone = true;
  const snare = world.add("echoPost", OPEN.x, OPEN.y - 500), held = world.add("hound", snare.x + 30, snare.y), other = world.add("hound", snare.x + 180, snare.y);
  run(world, 0.1);
  assert.equal(held.heldBy, snare.id);
  const hp = other.hp;
  world.hurt(held, 10, "hit");
  run(world, 0.1);
  assert.ok(other.hp < hp);
});

test("old gear still loads, and friends see flares and throws", () => {
  const shared = new SharedValley({ random: makeRandom(9) }), reporter = new Reporter(shared), mirror = new Mirror();
  const key = "a".repeat(20), ann = shared.enter(key, "Ann");
  ann.kit = { ridgeBoots: 1, "flare@size:high:0": 1 };
  assert.ok(shared.craft(ann, { do: "throw" }).ok);
  shared.step(1 / 60);
  reporter.look();
  mirror.take(copy(reporter.newsFor({ hero: ann })));
  assert.ok(mirror.world.bodies.some((body) => body.kind === "flareLight" && body.make));
  shared.leave(ann);
  const back = new SharedValley({ random: makeRandom(9), save: copy(shared.save()) }).enter(key, "Ann");
  assert.deepEqual(back.kit, { ridgeBoots: 1, "flare@size:high:0": 1 });
  assert.ok(hasBoots(back) && back.worn["flare@size:high:0"][0] > 0);
});
