const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
require("./load.js");

const still = { x: 0, y: 0, aim: 0 };
const quiet = (id, options) => new World(findPower(id), { random: makeRandom(1), waves: false, ...options });
const dummy = (world, kind, x, y) => world.add(kind, world.hero.x + x, world.hero.y + y, { dummy: true, hp: 500, maxHp: 500 });
function run(world, seconds, input = still) {
  for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input);
}
const press = (world, action, wait = 0.5) => {
  world.step(1 / 60, { ...still, [action]: true });
  run(world, wait);
};

test("a new law and a new bend work with everything, with nothing else changed", () => {
  LAWS.grip = { name: "Grip", noun: "grip", low: "slippery", high: "sticky", shape(body, level) { body.walk *= 1 + level * 0.2; } };
  BENDS.trade = {
    name: "Trade", power: ({ noun }) => `I trade ${noun} with what I hit.`, dash: () => "I just dash.", start() {},
    hit(world, hero, [body]) {
      if (!body) return;
      const [mine, theirs] = [world.level(hero, hero.law), world.level(body, hero.law)];
      world.change(hero, hero.law, theirs, 3);
      world.change(body, hero.law, mine, 3);
    },
  };
  assert.equal(allPowers().length, 16);
  for (const power of allPowers()) {
    const world = new World(power, { random: makeRandom(2), unbeatable: true, ally: findPower("grip-trade") });
    for (let i = 0; i < 20 * 60; i++) world.step(1 / 60, playBot(world, world.hero));
    for (const body of world.bodies)
      assert.ok([body.x, body.y, body.z, body.r, body.mass].every(Number.isFinite), power.name);
  }
  delete LAWS.grip;
  delete BENDS.trade;
});

test("no law names a bend, no bend names a law, and the world names neither", () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8");
  const mentions = (file, words) => words.filter((word) => new RegExp(`["'.]${word}\\b`).test(read(file)));
  assert.deepEqual(mentions("laws.js", Object.keys(BENDS)), []);
  assert.deepEqual(mentions("bends.js", Object.keys(LAWS)), []);
  assert.deepEqual(mentions("world.js", [...Object.keys(BENDS), ...Object.keys(LAWS)]), []);
});

test("stolen weight floats a foe, and spending it drops them", () => {
  const world = quiet("weight-steal");
  const foe = dummy(world, "hound", 80, 0);
  press(world, "hit", 1);
  assert.ok(foe.z > 60);
  assert.ok(world.hero.mass > 1);
  world.step(1 / 60, { ...still, aim: Math.PI, dash: true });
  run(world, 1.5);
  assert.equal(foe.z, 0);
  assert.ok(world.stats.fall > 0);
  assert.ok(Math.abs(world.hero.mass - 1) < 0.01);
});

test("stolen speed all but stops an arrow", () => {
  const world = quiet("speed-steal");
  const shot = world.add("shot", world.hero.x + 120, world.hero.y, { vx: -270, z: 20, owner: null, life: 2.6 });
  press(world, "hit", 0.3);
  assert.ok(world.speedOf(shot) < 80);
  assert.ok(world.hero.pace > 1);
});

test("a shrunken foe can be trodden on", () => {
  const world = quiet("size-steal");
  const foe = dummy(world, "hound", 60, 0);
  press(world, "hit", 0.4);
  run(world, 0.6, { ...still, x: 1 });
  assert.ok(foe.r < 10);
  assert.ok(world.stats.crush > 0);
});

test("what is tied rises and falls with you, and shares harm", () => {
  const world = quiet("weight-bind");
  const [one, two] = [dummy(world, "hound", 70, -15), dummy(world, "hound", 70, 20)];
  press(world, "hit");
  world.hurt(one, 40, "hit");
  assert.equal(two.hp, 483);
  assert.ok(world.hero.hp < 100);
  press(world, "dash", 1.2);
  assert.ok(world.hero.z > 60 && one.z > 60 && two.z > 60);
  press(world, "dash", 0.6);
  assert.ok(one.z === 0 && one.hp < 460);
});

test("the tide goes both ways by itself, and dashing holds it", () => {
  const world = quiet("size-tide");
  const sizes = [];
  for (let i = 0; i < 6 * 60; i++) { world.step(1 / 60, still); sizes.push(world.hero.r); }
  assert.ok(Math.min(...sizes) < 9 && Math.max(...sizes) > 30);
  press(world, "dash", 0.4);
  const held = world.hero.r;
  run(world, 1);
  assert.ok(Math.abs(world.hero.r - held) < 0.5);
});

test("tied foes lurch when you dash", () => {
  const world = quiet("speed-bind");
  const foe = dummy(world, "hound", 90, 0);
  press(world, "hit");
  const before = foe.y;
  world.step(1 / 60, { x: 0, y: 1, aim: 0, dash: true });
  run(world, 0.5);
  assert.ok(foe.y > before + 20);
});

test("a body that swells shoves and hurts its neighbour", () => {
  const world = quiet("size-steal");
  const [one, two] = [dummy(world, "hound", 200, 0), dummy(world, "hound", 228, 0)];
  world.change(one, "size", 2, 2);
  const before = two.x;
  run(world, 0.6);
  assert.ok(two.x > before + 10 && two.hp < 500);
});

test("every kind of hit bends the law, for all nine powers", () => {
  for (const power of allPowers()) {
    const world = quiet(power.id);
    const foe = dummy(world, "hound", 60, 0);
    run(world, 1.3);
    press(world, "hit", 0.3);
    const changed = Math.abs(world.level(foe, power.lawId)) > 0.6;
    assert.ok(changed || world.hero.ties.length === 1, power.name);
    assert.ok(foe.hp < 500, power.name);
  }
});
