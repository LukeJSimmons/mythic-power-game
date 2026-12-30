const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = vm.createContext({ console });
const run = (code) => vm.runInContext(code, context);
for (const file of ["random.js", "laws.js", "bends.js", "shapes.js", "reactions.js", "movements.js", "powers.js", "training.js", "world.js"]) run(fs.readFileSync(path.join(__dirname, file), "utf8"));
run(`const MAP = {
  width: 12000, height: 8000, start: { x: 1000, y: 4000 }, home: { x: 1000, y: 4000, r: 600 },
  isHome: (x, y) => Math.hypot(x - 1000, y - 4000) < 600, isWater: () => false, isWall: () => false,
  isRidge: (x) => x > 9000, dangerAt: (x) => Math.max(0, Math.min(1, (x - 2000) / 8000)),
};`);
run(fs.readFileSync(path.join(__dirname, "foes.js"), "utf8"));
run(`
  for (const [kind, body] of Object.entries(FOES)) KINDS[kind] = body;
  KINDS.tree = { r: 20, hp: 15, mass: 2.6, walkSpeed: 0, grip: 900, rooted: true, loose: true };
  KINDS.boulder = { r: 24, hp: 24, mass: 3, walkSpeed: 0, grip: 100, loose: true };
  KINDS.chunk = { r: 8, hp: Infinity, mass: 0.4, walkSpeed: 0, grip: 400 };
  class TestValley extends World {
    constructor() {
      let seed = 7;
      const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const power = { lawId: "weight", law: LAWS.weight, bend: { start() {}, hit() {} }, shape: {}, reaction: {}, movement: {} };
      super(power, { random, waves: false, place: { width: 12000, height: 8000, posts: [], drops: [], rocks: [], start: MAP.start } });
    }
    pay(hero, what, amount) { hero.paid = (hero.paid ?? 0) + amount; }
    earn(body, cause) { FOES[body.kind]?.broken?.(this, body, cause); }
    think(foe, dt) { FOES[foe.kind]?.think(this, foe, dt); }
    steady(foe, impulse) { return FOES[foe.kind]?.steady?.(foe, impulse) ?? false; }
    step(dt, input) { super.step(dt, input); DANGER.step(this, dt); }
    hurt(body, ...rest) { super.hurt(body, ...rest); if (body.kind === "hero" && body.down) { this.over = false; DANGER.fall(this, body); } }
  }`);
const { TestValley, FOES, DANGER, MAP } = run("({ TestValley, FOES, DANGER, MAP })");

const valley = (x = 1000, y = 4000) => {
  const world = new TestValley();
  Object.assign(world.hero, { x, y });
  return world;
};
const steps = (world, seconds, each = () => {}) => { for (let i = 0; i < seconds * 60; i++) { world.step(1 / 60, { x: 0, y: 0, aim: 0, distance: 100 }); each(world); } };
const hostiles = (world) => world.bodies.filter(({ isHostile }) => isHostile);
const quiet = (world) => { world.foesNextAt = Infinity; world.gustNextAt = Infinity; return world; };

test("nothing appears near home", () => {
  const world = valley(2500);
  steps(world, 20);
  assert.equal(hostiles(world).length, 0);
});

test("the wood has one to three hounds, never appearing close", () => {
  const world = valley(5000);
  world.step(1 / 60);
  const found = hostiles(world);
  assert.ok(found.length >= 1 && found.length <= 3);
  for (const foe of found) {
    assert.equal(foe.kind, "hound");
    assert.ok(Math.hypot(foe.x - 5000, foe.y - 4000) > 699);
  }
});

test("the ridge has mixed groups under the cap", () => {
  const world = valley(10500);
  steps(world, 90, () => { world.hero.hp = 100; assert.ok(hostiles(world).length <= 12); });
  assert.ok(new Set(hostiles(world).map(({ kind }) => kind)).size > 1);
});

test("beaten foes are slow to return", () => {
  const world = valley(5000);
  world.step(1 / 60);
  for (const foe of hostiles(world)) foe.gone = true;
  steps(world, 24);
  assert.equal(hostiles(world).length, 0);
  steps(world, 10);
  assert.ok(hostiles(world).length > 0);
});

for (const kind of ["hound", "archer", "brute"]) test(`a ${kind} wanders, notices, warns, then hurts`, () => {
  const world = quiet(valley(5000)), foe = world.add(kind, 5900, 4000);
  steps(world, 6);
  assert.ok(!foe.prey && Math.hypot(foe.x - 5900, foe.y - 4000) < 200);
  Object.assign(world.hero, { x: foe.x - 300, y: foe.y });
  let warned = 0, hurtAfter = null;
  steps(world, 12, () => {
    if (foe.windupLeft > 0 && hurtAfter === null) warned += 1 / 60;
    if (world.hero.hp < 100) hurtAfter ??= warned;
  });
  assert.ok(hurtAfter >= FOES[kind].windup - 0.05, `warned ${hurtAfter}`);
});

test("a foe gives up far from its den and walks back", () => {
  const world = quiet(valley(6000)), foe = world.add("hound", 6200, 4000);
  let farthest = 0, gaveUp = false;
  steps(world, 25, () => {
    gaveUp ||= Boolean(foe.backSince);
    world.hero.x = gaveUp ? 9000 : foe.x + 250;
    world.hero.hp = 100;
    farthest = Math.max(farthest, Math.abs(foe.x - 6200));
  });
  assert.ok(farthest > 850 && farthest < 980, `went ${farthest}`);
  assert.ok(Math.abs(foe.x - 6200) < 300);
});

test("a foe gives up when the hero is safe, and never enters home", () => {
  const world = quiet(valley(2900)), foe = world.add("hound", 3100, 4000);
  steps(world, 1);
  assert.ok(foe.prey);
  world.hero.x = 2300;
  steps(world, 0.5);
  assert.ok(!foe.prey);
  Object.assign(foe, { x: 1610, y: 4000, vx: -900, home: { x: 1700, y: 4000 } });
  steps(world, 2, () => assert.ok(!MAP.isHome(foe.x, foe.y)));
});

test("wind warns first, then moves light and big things more than heavy ones", () => {
  const world = valley(10500);
  world.foesNextAt = Infinity;
  while (!world.gust) world.step(1 / 60);
  assert.ok(world.gust.from - world.time > 1.4);
  const bodies = [[1, 1, 0], [0.5, 1, 0], [1.8, 1.5, 0], [1, 1, 1], [4, 1, 0]].map(([mass, scale, tall], i) => ({ mass, scale, tall, flung: 1, sticky: 0, z: 0, r: 5, x: 10500, y: 1000 + i * 500 }));
  world.bodies.push(...bodies);
  const from = bodies.map(({ x, y }) => ({ x, y }));
  const moved = () => bodies.map((body, i) => Math.hypot(body.x - from[i].x, body.y - from[i].y));
  world.time = world.gust.from - 0.5;
  DANGER.step(world, 1 / 60);
  assert.equal(moved()[0], 0);
  world.time = world.gust.from + 1;
  for (let i = 0; i < 30; i++) DANGER.step(world, 1 / 60);
  const [plain, light, big, tall, heavy] = moved();
  assert.ok(plain > 0 && light > plain && big > plain && tall > plain && heavy < plain * 0.2);
});

test("a light hero can still walk against the wind", () => {
  const world = quiet(valley(10500)), { hero } = world;
  world.change(hero, "weight", -1, 99);
  world.gust = { angle: 0, strength: 1.2, from: world.time, until: world.time + 5 };
  steps(world, 0.5);
  const from = hero.x;
  for (let i = 0; i < 60; i++) world.step(1 / 60, { x: -1, y: 0, aim: Math.PI, distance: 60 });
  assert.ok(hero.x < from - 20, `moved ${hero.x - from}`);
});

test("falling drops the pack, wakes at home, and keeps growth", () => {
  const world = quiet(valley(6000)), { hero } = world;
  Object.assign(hero, { pack: { wood: 50, ore: 1 }, earned: { tree: 9 }, skills: { any: true } });
  world.hurt(hero, 999, "shot");
  const chunks = world.bodies.filter(({ kind }) => kind === "chunk");
  const total = (item) => chunks.filter((chunk) => chunk.item === item).reduce((sum, { count }) => sum + count, 0);
  assert.deepEqual([total("wood"), total("ore"), chunks.length], [50, 1, 7]);
  assert.ok(chunks.every((chunk) => chunk.dropped && Math.abs(chunk.x - 6000) < 100));
  assert.deepEqual([hero.x, hero.hp, hero.down, Object.keys(hero.pack).length, hero.earned.tree, hero.skills.any], [1000, 100, false, 0, 9, true]);
  world.time += 601;
  steps(world, 0.1);
  assert.ok(chunks.every(({ gone }) => gone));
});

test("heroes heal slowly in the wild and faster at home", () => {
  const healed = (x) => {
    const world = quiet(valley(x));
    world.hero.hp = 20;
    steps(world, 3);
    return world.hero.hp - 20;
  };
  assert.ok(healed(5000) > 3 && healed(1000) > healed(5000) * 3);
});

test("foes come to a hero who stands still, more often on the ridge", () => {
  const met = (x) => {
    const world = valley(x), seen = new Set();
    world.gustNextAt = Infinity;
    let came = false;
    steps(world, 40, () => {
      world.hero.hp = 100;
      for (const foe of hostiles(world)) {
        if (!seen.has(foe)) assert.ok(Math.hypot(foe.x - world.hero.x, foe.y - world.hero.y) > 690, "appeared in view");
        seen.add(foe);
        came ||= Boolean(foe.prey);
      }
    });
    assert.ok(came);
    return seen.size;
  };
  assert.ok(met(10500) > met(5000));
});

test("a brute keeps winding up through light hits but not a heavy push", () => {
  const world = quiet(valley(5000)), brute = world.add("brute", 5090, 4000);
  while (!(brute.windupLeft > 0)) world.step(1 / 60);
  world.push(brute, 0, 170);
  steps(world, 0.1);
  assert.ok(brute.windupLeft > 0);
  world.push(brute, 0, 900);
  assert.equal(brute.windupLeft, 0);
});

test("a hound can be interrupted once, then holds firm for a while", () => {
  const world = quiet(valley(5000)), hound = world.add("hound", 5100, 4000);
  const waits = () => { for (let i = 0; i < 600 && !(hound.windupLeft > 0); i++) world.step(1 / 60); assert.ok(hound.windupLeft > 0); };
  waits();
  world.push(hound, 0, 170);
  assert.equal(hound.windupLeft, 0);
  hound.windupLeft = 0.4;
  world.push(hound, 0, 170);
  assert.equal(hound.windupLeft, 0.4);
  world.push(hound, 0, 400);
  assert.equal(hound.windupLeft, 0);
});

test("a brute breaks a tree in its way, and nobody is paid for it", () => {
  const world = quiet(valley(5000)), brute = world.add("brute", 5300, 4000), tree = world.add("tree", 5200, 4000, { by: world.hero });
  steps(world, 3);
  assert.ok(brute.prey && tree.gone && !tree.by && !world.hero.paid);
});

test("hounds go to look at a falling tree", () => {
  const world = quiet(valley(5000)), hound = world.add("hound", 6200, 4000), tree = world.add("tree", 5700, 4000);
  tree.fallAge = 0;
  steps(world, 3);
  assert.ok(Math.hypot(hound.x - 5700, hound.y - 4000) < 250);
});

test("a rolling rock hurts a foe and credits whoever rolled it", () => {
  const world = quiet(valley(5000)), brute = world.add("brute", 7000, 4000), rock = world.add("boulder", 6930, 4000, { by: world.hero });
  rock.vx = 200;
  steps(world, 0.3);
  assert.ok(brute.hp < brute.maxHp);
  assert.equal(brute.by, world.hero);
});

test("the old brute warns from afar, does not hurt by touch, and pays well once", () => {
  const world = valley(8800);
  world.foesNextAt = world.gustNextAt = Infinity;
  const giants = () => hostiles(world).filter(({ isGiant }) => isGiant);
  for (let x = 9000; x < 12000 && !giants().length; x += 100) for (let y = 300; y < 7800 && !giants().length; y += 300) {
    Object.assign(world.hero, { x, y });
    world.step(1 / 60);
  }
  const [giant] = giants(), { hero } = world;
  assert.ok(giant && Math.hypot(giant.x - hero.x, giant.y - hero.y) > 700);
  assert.ok(world.marks.some(({ text }) => text?.startsWith("The ground shakes")));
  Object.assign(hero, { x: giant.x - 60, y: giant.y });
  steps(world, 0.4);
  assert.equal(hero.hp, 100);
  world.as(hero, () => world.hurt(giant, 9999, "hit"));
  assert.equal(world.bodies.filter(({ item }) => item === "ore").reduce((sum, { count }) => sum + count, 0), 10);
  assert.ok(hero.paid >= 4);
  Object.assign(hero, { x: giant.x - 900, y: giant.y });
  steps(world, 5);
  assert.equal(giants().length, 0);
});

test("a foe beaten while aiming takes its warning with it", () => {
  const world = quiet(valley(5000)), brute = world.add("brute", 5090, 4000);
  while (!(brute.windupLeft > 0)) world.step(1 / 60);
  const { warning } = brute;
  world.as(world.hero, () => world.hurt(brute, 9999, "hit"));
  world.step(1 / 60);
  assert.ok(warning && !world.marks.includes(warning));
});

const withFriend = (world, x, y) => Object.assign(world.addPlayer(world.hero.power), { x, y });

test("friends together meet bigger groups, and friends apart don't", () => {
  const met = (friends, away) => {
    const world = valley(10500);
    world.gustNextAt = Infinity;
    for (let i = 0; i < friends; i++) withFriend(world, 10500 + away, 4000 + i * 40);
    world.step(1 / 60);
    return hostiles(world).filter((foe) => Math.hypot(foe.x - 10500, foe.y - 4000) < 1100).length;
  };
  assert.ok(met(5, 30) >= met(0, 0) * 2);
  assert.ok(met(5, 30) <= 18);
  assert.ok(met(1, -7000) <= 5);
});

test("the old brute is tougher against friends, and pays everyone who came", () => {
  const spot = { x: 11100, y: 4000 }, health = (friends) => {
    const world = quiet(valley(spot.x, spot.y));
    let giant;
    for (let x = 9200; x < 12000 && !giant; x += 100) for (let y = 300; y < 7800 && !giant; y += 300) {
      world.players.forEach((hero, i) => Object.assign(hero, { x, y: y + i * 20 }));
      while (world.players.length <= friends) withFriend(world, x, y + world.players.length * 20);
      world.step(1 / 60);
      giant = hostiles(world).find(({ isGiant }) => isGiant);
    }
    return { world, giant };
  };
  const { giant: alone } = health(0), { world, giant } = health(2);
  assert.ok(giant.maxHp > alone.maxHp * 1.5);
  const [near, beside, far] = world.players;
  for (const hero of [near, beside]) Object.assign(hero, { x: giant.x - 300, y: giant.y });
  Object.assign(far, { x: giant.x - 3000, y: giant.y });
  world.as(near, () => world.hurt(giant, 99999, "hit"));
  assert.ok(near.paid >= 5 && beside.paid >= 5 && !far.paid);
});
