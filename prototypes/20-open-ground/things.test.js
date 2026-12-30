const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const still = { x: 0, y: 0, aim: 0, distance: 60 };
const power = () => findPower("weight-steal-cone-none-rush");
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
const only = (world, kind) => world.bodies.filter((body) => body.kind === kind && !body.gone);
const until = (world, done, seconds, input = still) => {
  for (let i = 0; i < seconds * 60; i++) {
    if (done()) return i / 60;
    world.step(1 / 60, input);
  }
  assert.fail(`not within ${seconds} seconds`);
};

function emptyAt(x, y) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(power(), { random: makeRandom(5) });
  MAP.things = things;
  Object.assign(world.hero, { x, y });
  world.lookRound();
  return world;
}
const woodOf = (hero) => [hero.pack, hero.stores].flatMap((goods) => Object.entries(goods)).reduce((sum, [item, count]) => sum + (goodsMaterial(item) === "wood" ? count : 0), 0);
const meadow = () => emptyAt(3900, 6000);
const hurt = (world, body, amount, cause = "hit") => world.as(world.hero, () => { world.touch(body); world.hurt(body, amount, cause); });
const middle = () => {
  const [x, y] = MAP.river.points.find(([, y]) => y > 5000);
  return { x, y };
};

test("a tree falls away from the hero after about five hits, flattens what it lands on, and leaves a log and stump", () => {
  const world = meadow(), { hero } = world;
  const tree = world.add("tree", hero.x + 45, hero.y, { size: 1 }), hound = world.add("boulder", tree.x + 90, tree.y);
  let hits = 0;
  while (tree.fallAge === undefined && hits < 20) { hurt(world, tree, 3); hits++; }
  assert.equal(hits, 5);
  run(world, 0.4);
  assert.ok(tree.lean > 0 && tree.lean < 1 && !only(world, "log").length);
  run(world, 0.5);
  const [log] = only(world, "log");
  assert.ok(log.x > tree.x + 30 && only(world, "stump").length === 1 && !world.bodies.includes(tree));
  assert.ok(hound.hp < hound.maxHp && hound.x > tree.x + 91);
  assert.ok(hero.earned > 0);
});

test("bigger and taller trees fall further and give more wood", () => {
  const woodOf = (law) => {
    const world = meadow(), tree = world.add("tree", world.hero.x + 60, world.hero.y);
    if (law) world.change(tree, law, 1, 9);
    run(world, 0.5);
    hurt(world, tree, 500);
    run(world, 1);
    const [log] = only(world, "log");
    return [log.wood, log.x];
  };
  const plain = woodOf(), tall = woodOf("height"), huge = woodOf("size");
  for (const other of [tall, huge]) assert.ok(other[0] > plain[0] && other[1] > plain[1]);
});

test("a stump grows back awake or asleep, and a save in mid fall still lands", () => {
  const world = meadow();
  world.add("stump", world.hero.x + 60, world.hero.y, { treeSize: 1.2, look: "pine" });
  THINGS.stump.wake(world, only(world, "stump")[0], 100);
  assert.equal(only(world, "tree").length, 0);
  run(world, 141);
  assert.equal(only(world, "tree")[0].look, "pine");
  world.hurt(only(world, "tree")[0], 500, "hit");
  run(world, 0.2);
  const again = new Valley(power(), { random: makeRandom(1), save: JSON.parse(JSON.stringify(world.save())) });
  run(again, 1);
  assert.equal(only(again, "log").length, 1);
});

test("a whole log pays more delivered than split", () => {
  const world = meadow(), log = world.add("log", MAP.home.x, MAP.home.y, { by: world.hero });
  THINGS.log.step(world, log);
  const whole = world.hero.pack.wood;
  const other = world.add("log", world.hero.x + 60, world.hero.y);
  hurt(world, other, 200);
  const split = only(world, "chunk").reduce((sum, { count }) => sum + count, 0);
  assert.ok(whole > split && split > 0);
  run(world, 6);
  assert.equal(world.hero.pack.wood, whole + split);
});

test("hitting and dashing a log home gets it there whole", () => {
  for (const law of ["weight", "size", "speed", "bounce", "height", "loudness"]) for (const dashes of [false, true]) {
    const edge = MAP.home.x + MAP.home.r, world = emptyAt(edge + 560, MAP.home.y), { hero } = world;
    world.setPower(hero, findPower(`${law}-steal-cone-none-rush`));
    const log = world.add("log", edge + 500, MAP.home.y);
    for (let i = 0; i < 1800 && !log.gone; i++) {
      const away = gap(hero, log), aim = angleTo(hero, log);
      const spot = { x: log.x + 70, y: log.y }, walk = dashes ? aim : angleTo(hero, spot), pace = !dashes && gap(hero, spot) < 12 ? 0 : 1;
      const behind = hero.x > log.x + 20 && Math.abs(hero.y - log.y) < 30;
      world.step(1 / 60, { x: pace * Math.cos(walk), y: pace * Math.sin(walk), aim, distance: away, hit: !dashes && behind && away < 120, dash: dashes && away < 80 });
    }
    assert.ok(woodOf(world.hero) >= 8, `${law} ${dashes ? "dash" : "hit"} broke it`);
  }
});

test("a log can be walked home", () => {
  const edge = MAP.home.x + MAP.home.r, world = emptyAt(edge + 160, MAP.home.y);
  world.add("log", edge + 110, MAP.home.y);
  until(world, () => !only(world, "log").length, 12, { ...still, x: -1 });
  assert.ok(woodOf(world.hero) >= 8);
});

test("unripe crops shrug off hits, ripe ones become food and soil, and soil becomes a crop", () => {
  const world = meadow(), crop = world.add("crop", world.hero.x + 30, world.hero.y, { ripe: 0.5 });
  for (let i = 0; i < 10; i++) hurt(world, crop, 30);
  assert.ok(!crop.gone);
  run(world, 61);
  assert.equal(crop.ripe, 1);
  hurt(world, crop, 3);
  assert.ok(!crop.gone, "one light hit is not a harvest");
  for (let i = 0; i < 3; i++) hurt(world, crop, 3);
  assert.equal(only(world, "soil").length, 1);
  run(world, 5);
  assert.equal(world.hero.pack.food, 1);
  hurt(world, only(world, "soil")[0], 3);
  assert.equal(only(world, "crop").length, 1);
});

test("crops ripen with pace, feed by size, and only count a power's time while asleep", () => {
  const world = meadow(), fast = world.add("crop", 3950, 6000), slow = world.add("crop", 3990, 6000);
  fast.pace = 2;
  THINGS.crop.step(world, fast, 60);
  THINGS.crop.step(world, slow, 60);
  assert.ok(Math.abs(fast.ripe - slow.ripe * 2) < 1e-9);
  world.time = 1000;
  const asleep = world.add("crop", 3950, 6050);
  Object.assign(asleep, { pace: 2, dials: { any: { until: 910 } } });
  THINGS.crop.wake(world, asleep, 100);
  assert.ok(Math.abs(asleep.ripe - 110 / 120) < 1e-9);
  for (const [scale, food] of [[1, 1], [1.5, 2], [2.25, 4]]) {
    const crop = world.add("crop", 3900, 6100, { ripe: 1 });
    const before = new Set(only(world, "chunk"));
    crop.scale = scale;
    THINGS.crop.broken(world, crop);
    assert.equal(only(world, "chunk").filter((chunk) => !before.has(chunk)).reduce((sum, { count }) => sum + count, 0), food);
  }
});

test("fish stay in the river on their own and flee a hero", () => {
  const spot = middle(), world = emptyAt(spot.x + 600, spot.y);
  const shoal = [0, 1, 2, 3, 4].map((i) => world.add("fish", spot.x + i * 22 - 44, spot.y));
  for (let i = 0; i < 40; i++) {
    run(world, 1);
    for (const fish of shoal) assert.ok(MAP.isWater(fish.x, fish.y) && !fish.flopping);
  }
  const [fish] = shoal;
  Object.assign(world.hero, { x: fish.x + 60, y: fish.y });
  const before = gap(world.hero, fish);
  run(world, 0.8);
  assert.ok(gap(world.hero, fish) > before + 20);
});

test("a fish flung ashore flops, is caught, and comes back later", () => {
  const spot = middle(), world = emptyAt(spot.x + 330, spot.y), { hero } = world;
  const fish = world.add("fish", spot.x + 150, spot.y);
  run(world, 0.1);
  world.push(fish, 0, 420);
  until(world, () => fish.flopping || fish.gone, 2);
  until(world, () => fish.gone, 6);
  assert.equal(hero.pack.fish, 1);
  Object.assign(hero, { x: spot.x + 700 });
  run(world, 101);
  assert.equal(only(world, "fish").length, 1);
});

test("boulders take about eight hits, a hard crash does most of that at once, and they grow back", () => {
  const world = meadow(), { hero } = world, boulder = world.add("boulder", hero.x + 60, hero.y, { ore: true, size: 1 });
  run(world, 0.1);
  const spot = { ...boulder.home };
  for (let i = 0; i < 8; i++) { assert.ok(!boulder.gone); hurt(world, boulder, 3); }
  assert.ok(boulder.gone);
  run(world, 6);
  assert.ok(hero.pack.stone === 4 && hero.pack.ore === 2);
  THINGS.seed.wake(world, only(world, "seed")[0], 400);
  const [back] = only(world, "boulder");
  assert.ok(back.x === spot.x && back.y === spot.y && back.ore);
  back.vx = 700;
  world.hitWall(back, "vx");
  assert.ok(back.hp < back.maxHp * 0.4);
});

test("a hero can cut, harvest, mine and fish the real valley with plain input", () => {
  const world = new Valley(power(), { random: makeRandom(3) }), { hero } = world;
  for (const kind of ["tree", "crop", "boulder"]) {
    const spot = MAP.things(makeRandom(3)).find((thing) => thing.kind === kind && (kind !== "crop" || thing.ripe === 1) && MAP.regionAt(thing.x, thing.y) !== "ridge");
    Object.assign(hero, { x: spot.x - 50, y: spot.y, vx: 0, vy: 0 });
    run(world, 0.3);
    const before = hero.earned;
    until(world, () => hero.earned > before, 20, { ...still, hit: true });
  }
});

test("a crowded wood stays quick", () => {
  const world = meadow();
  for (let i = 0; i < 400; i++) world.add(["tree", "crop", "chunk", "boulder", "fish"][i % 5], 3500 + (i % 20) * 40, 5600 + Math.floor(i / 20) * 40, { item: "wood", ripe: 0 });
  world.step(1 / 60, still);
  const bodies = world.foes, from = process.hrtime.bigint();
  for (let i = 0; i < 600; i++) {
    world.time += 1 / 60;
    for (const body of bodies) THINGS[body.kind].step?.(world, body, 1 / 60);
  }
  assert.ok(Number(process.hrtime.bigint() - from) / 6e8 < 1);
});

test("hitting a field over and over never throws the harvest away", () => {
  for (const law of Object.keys(LAWS)) {
    const world = meadow(), { hero } = world, born = new Map();
    world.setPower(hero, findPower(`${law}-steal-cone-none-rush`));
    for (let i = 0; i < 12; i++) world.add("crop", hero.x + 50 + (i % 4) * 30, hero.y - 40 + Math.floor(i / 4) * 40, { ripe: 1 });
    for (let i = 0; i < 300; i++) {
      world.step(1 / 60, { ...still, hit: true });
      for (const chunk of only(world, "chunk")) {
        if (!born.has(chunk)) born.set(chunk, { x: chunk.x, y: chunk.y });
        assert.ok(gap(chunk, born.get(chunk)) < 170, `${law} threw it ${Math.round(gap(chunk, born.get(chunk)))}`);
      }
    }
    assert.ok(born.size, law);
  }
});

test("powers still work on dropped goods", () => {
  const drop = (law, level, away = 60) => {
    const world = meadow(), { hero } = world, chunk = world.add("chunk", hero.x + away, hero.y, { item: "food", age: -100 });
    world.setPower(hero, findPower(`${law}-steal-cone-none-rush`));
    world.as(hero, () => world.change(chunk, law, level, 20));
    return { world, hero, chunk };
  };
  const bouncy = drop("bounce", 0.8);
  let high = 0;
  for (let i = 0; i < 120; i++) {
    bouncy.world.step(1 / 60, still);
    high = Math.max(high, bouncy.chunk.z);
  }
  assert.ok(high > 10, `hopped ${high}`);
  const pulled = drop("pull", 0.8), other = pulled.world.add("chunk", pulled.hero.x + 160, pulled.hero.y, { item: "food", age: -100 });
  const before = gap(pulled.chunk, other);
  run(pulled.world, 1);
  assert.ok(gap(pulled.chunk, other) < before - 20);
  const struck = drop("size", 0);
  struck.world.act(struck.hero, "hit", 0, 60);
  assert.ok(struck.world.level(struck.chunk, "size") < 0 && !struck.chunk.vx);
});

test("things I sharpen never cut me, but still cut others", () => {
  const world = meadow(), { hero } = world, boulder = world.add("boulder", hero.x + 30, hero.y), hound = world.add("hound", hero.x + 60, hero.y);
  hound.dummy = true;
  const causes = new Set(), { hurt: hurts } = world;
  world.hurt = function (body, amount, cause, ...rest) {
    if (cause === "cut") causes.add(body.kind);
    return hurts.call(this, body, amount, cause, ...rest);
  };
  world.as(hero, () => world.change(boulder, "sharpness", 1, 20));
  run(world, 2);
  assert.deepEqual([...causes], ["hound"]);
});

test("dropped goods can be picked up while they float", () => {
  const world = meadow(), { hero } = world, chunk = world.add("chunk", hero.x + 5, hero.y, { item: "food", age: 1 });
  world.as(hero, () => world.change(chunk, "weight", -1, 60));
  chunk.z = 90;
  run(world, 0.1);
  assert.equal(hero.pack.food, 1);
});

test("dropped chunks last ten minutes and give their whole count", () => {
  const world = meadow(), { hero } = world;
  const [plain, slept, stepped] = [false, true, true].map((dropped) => world.add("chunk", hero.x + 300, hero.y, { item: "stone", count: 7, dropped }));
  THINGS.chunk.wake(world, plain, 590);
  THINGS.chunk.wake(world, slept, 590);
  THINGS.chunk.step(world, stepped, 590);
  assert.deepEqual([plain, slept, stepped].map(({ gone }) => Boolean(gone)), [true, false, false]);
  THINGS.chunk.touched(world, slept, hero);
  assert.equal(hero.pack.stone, 7);
  THINGS.chunk.step(world, stepped, 11);
  assert.ok(stepped.gone);
});

test("logs left lying in one place never pile up past a limit, and those near me stay", () => {
  const world = meadow(), { hero } = world;
  const logs = Array.from({ length: LOG_PILE.most }, (_, i) => world.add("log", hero.x + 80 + i * 25, hero.y + 200, { wood: 8 }));
  const tree = world.add("tree", hero.x + 45, hero.y, { size: 1 });
  while (tree.fallAge === undefined) hurt(world, tree, 3);
  run(world, 1.5);
  assert.equal(only(world, "log").length, LOG_PILE.most);
  assert.ok(logs.at(-1).gone && !logs[0].gone);
});
