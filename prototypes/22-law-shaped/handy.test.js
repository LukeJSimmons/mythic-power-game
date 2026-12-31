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

function at(spot = OPEN) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(power("weight"), { random: makeRandom(3) });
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
  cart: [["wagon", "train"], ["barrow", "runner"]],
  sprinkler: [["rainPost", "stormPost"], ["hose", "waterCannon"]],
  windbreak: [["windWall", "hall"], ["sail", "greatSail"]],
  scarecrow: [["herder", "shepherd"], ["decoy", "effigy"]],
};

test("each handy item has two paths of two tiers that keep its law", () => {
  for (const [base, both] of Object.entries(PATHS))
    for (const [second, third] of both) {
      assert.deepEqual([CRAFTS[second].from, CRAFTS[third].from, itemRoot(third)], [base, second, base]);
      assert.deepEqual([CRAFTS[second].near, CRAFTS[third].near], base === "sprinkler" ? ["kiln", "glassworks"] : ["anvil", "relicTable"]);
      assert.ok(itemIsKnown(`${third}@size:low:3`) && CRAFTS[third].text && THINGS[third]);
      const world = stocked(at());
      for (const id of [base, second, third]) assert.ok(act(world, { do: "make", id, way: "low" }).ok, id);
      assert.deepEqual(world.hero.kit, { [`${third}@weight:low:0`]: 1 });
    }
});

test("a wagon takes a far bigger load, and a train links carts that follow it", () => {
  const world = at(), wagon = world.add("wagon", OPEN.x + 200, OPEN.y);
  for (let i = 0; i < 6; i++) world.add("chunk", wagon.x, wagon.y, { item: "stone", count: 8, age: 9 });
  run(world, 0.5);
  assert.equal(wagon.stone, 48);
  const train = world.add("train", OPEN.x, OPEN.y + 200, { holder: 0 }), cart = world.add("cart", OPEN.x + 90, OPEN.y + 200, { holder: 0 });
  run(world, 0.2);
  for (let i = 0; i < 40; i++) {
    train.x -= 5;
    world.step(1 / 60, still);
  }
  assert.ok(gap(train, cart) <= train.r + cart.r + HANDY_LINK.rope + 1);
});

test("I push a runner ahead, hop in at speed, and climb out when I stop", () => {
  const world = at(), cart = world.add("runner", OPEN.x + 40, OPEN.y), east = { ...still, x: 1 };
  assert.ok(act(world, { do: "grab" }).ok);
  run(world, 0.3, east);
  assert.ok(!cart.boarded && cart.x > world.hero.x + world.hero.r);
  run(world, 1, east);
  assert.ok(cart.boarded && gap(world.hero, cart) < 1 && world.hero.walkSpeed > KINDS.hero.walkSpeed * 1.5);
  run(world, 0.5);
  assert.ok(!cart.boarded && cart.x > world.hero.x + world.hero.r && cart.puller === world.hero.id);
});

test("sprinklers give their law to what gets wet, and the jet only along its aim", () => {
  const world = at(), post = lawed(world, "rainPost", OPEN.x, OPEN.y - 100), rock = world.add("boulder", OPEN.x + 300, OPEN.y - 100);
  run(world, 0.2);
  assert.equal(rock.dials.weight?.target, 1);
  post.gone = true;
  const jetted = at(), crop = jetted.add("crop", OPEN.x + 200, OPEN.y - 100), aside = jetted.add("crop", OPEN.x, OPEN.y - 300);
  lawed(jetted, "hose", OPEN.x, OPEN.y - 100, { angle: 0 });
  crop.ripe = aside.ripe = 0;
  run(jetted, 1);
  assert.equal(crop.dials.weight?.target, 1);
  assert.equal(aside.dials.weight, undefined);
  assert.ok(crop.ripe > aside.ripe);
});

test("a storm post pushes what is in it and a water cannon drives boulders", () => {
  const world = at(), rock = world.add("boulder", OPEN.x + 150, OPEN.y);
  world.add("waterCannon", OPEN.x, OPEN.y - 200, { angle: Math.atan2(200, 150) });
  const from = { x: rock.x, y: rock.y };
  run(world, 1);
  assert.ok(gap(rock, from) > 20);
  const stormy = at(), log = stormy.add("log", OPEN.x + 150, OPEN.y);
  stormy.add("stormPost", OPEN.x, OPEN.y - 100);
  run(stormy, 4.5);
  assert.ok(log.x > OPEN.x + 160);
});

test("a hall keeps things out except through its doorway", () => {
  const world = at(), hall = world.add("hall", OPEN.x + 400, OPEN.y, { angle: 0 });
  const rock = world.add("boulder", hall.x - HANDY_HALL.r, hall.y), log = world.add("log", hall.x + HANDY_HALL.r, hall.y);
  const wasRock = rock.x, wasLog = log.x;
  run(world, 0.1);
  assert.ok(Math.abs(gap(rock, hall) - HANDY_HALL.r) >= rock.r && rock.x !== wasRock);
  assert.ok(Math.abs(log.x - wasLog) < 2);
});

test("a carried sail covers behind its carrier, and a set great sail quickens a raft", () => {
  const world = at(), behind = world.add("boulder", OPEN.x - 60, OPEN.y), front = world.add("boulder", OPEN.x + 70, OPEN.y);
  world.hero.kit = { "sail@weight:high:0": 1 };
  assert.ok(act(world, { do: "carry", id: "sail@weight:high:0" }).ok);
  run(world, 0.2);
  assert.equal(behind.dials.weight?.target, 1);
  assert.equal(front.dials.weight, undefined);
  const water = at(), raft = water.add("raft", OPEN.x + 100, OPEN.y, { holder: 0 }), sail = lawed(water, "greatSail", OPEN.x + 110, OPEN.y);
  run(water, 0.1);
  assert.ok(handyIsSailed(water, raft) && sail.x === raft.x);
  assert.equal(craftBlocked("greatSail", raft.x, raft.y, [raft]), "");
});

test("a herder walks where it is sent, and two shepherds sweep what is between them", () => {
  const world = at(), one = world.add("shepherd", OPEN.x, OPEN.y + 100, { holder: 0 }), two = world.add("shepherd", OPEN.x + 200, OPEN.y + 100, { holder: 0 });
  const hound = world.add("hound", OPEN.x + 100, OPEN.y + 100, { isFoe: true, isHostile: true });
  Object.assign(world.hero, { x: OPEN.x, y: OPEN.y });
  THINGS.shepherd.struck(world, world.hero, one);
  assert.ok(one.toY > one.y && two.toY > two.y);
  Object.assign(world.hero, { x: OPEN.x - 600 });
  const from = hound.y;
  world.hero.unseen = true;
  world.hero.unseenUntil = world.time + 99;
  run(world, 2);
  assert.ok(one.y > OPEN.y + 200 && hound.y > from + 40);
});

test("foes go for a decoy and can break it, and an effigy bursts with its law", () => {
  const world = at(), danger = MAP.dangerAt;
  MAP.dangerAt = () => 1;
  test.after(() => (MAP.dangerAt = danger));
  const decoy = world.add("decoy", OPEN.x + 300, OPEN.y);
  const hound = world.add("hound", OPEN.x + 450, OPEN.y, { isFoe: true, isHostile: true });
  assert.equal(foeTarget(world, hound), decoy);
  world.hurt(decoy, 5, "hit");
  assert.equal(decoy.hp, decoy.maxHp);
  world.hurt(decoy, 10, "shot");
  assert.ok(decoy.hp < decoy.maxHp);
  const effigy = lawed(world, "effigy", OPEN.x - 100, OPEN.y), rock = world.add("boulder", OPEN.x - 100, OPEN.y + 120);
  world.hurt(effigy, 999, "shot");
  assert.ok(effigy.gone);
  assert.equal(rock.dials.weight?.target, 1);
});

test("handy items survive a save", () => {
  const world = at();
  world.hero.kit = { "greatSail@weight:high:0": 1 };
  lawed(world, "shepherd", OPEN.x + 60, OPEN.y);
  const loaded = new Valley(power("weight"), { random: makeRandom(3), save: copy(world.save()) });
  assert.equal(loaded.hero.kit["greatSail@weight:high:0"], 1);
  assert.ok(loaded.bodies.some((body) => body.kind === "shepherd" && body.make === "weight:high:0"));
});
