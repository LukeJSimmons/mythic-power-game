const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

for (const file of ["vocabulary.js", "generator.js", "world.js"])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"), file);

const STEP = 1 / 60;
const SHARDS = Number(process.env.SHARDS ?? 1);
const SHARD = Number(process.env.SHARD ?? 0);
const idle = { x: 0, y: 0 };

function powerWith(wanted) {
  for (let seed = 1; seed < 400000; seed++) {
    const power = forgePower(seed);
    if (Object.entries(wanted).every(([slot, id]) => power.blocks[slot].id === id)) return power;
  }
  throw new Error(`no power with ${JSON.stringify(wanted)}`);
}

function worldWith(wanted) {
  const world = new World(powerWith(wanted), [], makeRandom(1));
  world.nextWaveAt = Infinity;
  return world;
}

function addFoe(world, x, y, base = {}) {
  return world.addBody("hound", "foe", x, y, base);
}

function botInput(world, random) {
  const { hero } = world;
  const foe = nearestTo(hero, world.foes);
  const wander = world.time * 1.3;
  const wantsPond = world.triggers.includes("water") && Math.floor(world.time / 3) % 2 === 0;
  const goal = wantsPond ? ARENA.pond : foe;
  const resting = world.triggers.includes("still") && world.time % 6 < 2.4;
  if (!goal || resting) return { x: resting ? 0 : Math.cos(wander), y: resting ? 0 : Math.sin(wander), strike: true, power: true };
  const angle = Math.atan2(goal.y - hero.y, goal.x - hero.x) + Math.sin(wander * 2) * (world.triggers.includes("path") ? 2.6 : 0.5);
  return { x: Math.cos(angle), y: Math.sin(angle), strike: true, power: true, dash: random() < 0.01, guard: false };
}

function assertHealthy(world) {
  for (const body of world.bodies) {
    const numbers = [body.x, body.y, body.vx, body.vy, ...Object.values(body.levels)];
    assert.ok(numbers.every(Number.isFinite), `${body.kind} has a broken number`);
    assert.ok(body.x >= 0 && body.x <= ARENA.width && body.y >= 0 && body.y <= ARENA.height);
  }
}

test("bots survive 1,500 powers without breaking the world", () => {
  const uses = {}, runs = {};
  for (let seed = 1 + SHARD; seed <= 1500; seed += SHARDS) {
    const random = makeRandom(seed);
    const power = forgePower(seed * 131);
    const skills = power.branches.map(({ root, forks }) => [root, forks[seed % 2]]).flat();
    const world = new World(power, seed % 2 ? skills : [], random);
    for (let i = 0; i < 25 * 60 && !world.over; i++) world.step(STEP, botInput(world, random));
    assertHealthy(world);
    const id = power.blocks.trigger.id;
    uses[id] = (uses[id] ?? 0) + world.uses;
    runs[id] = (runs[id] ?? 0) + 1;
  }
  const average = Object.fromEntries(Object.keys(uses).map((id) => [id, (uses[id] / runs[id]).toFixed(1)]));
  console.log("average uses in up to 25 seconds:", average);
  for (const { id } of TRIGGERS) assert.ok(uses[id] > 0, `${id} never fired`);
});

test("every verb has an action and every drawback has a cost and a gift", () => {
  for (const { id } of VERBS) assert.ok(VERB_ACTIONS[id].act && VERB_ACTIONS[id].tell);
  for (const { id } of DRAWBACKS) assert.strictEqual(DRAWBACK_ACTIONS[id].length, 2);
});

test("trade moves the property from one to the other", () => {
  const world = worldWith({ verb: "trade", property: "weight", target: "near", twist: "third" });
  const foe = addFoe(world, 800, 480);
  world.fire("press", null, true);
  assert.ok(world.felt(foe, "weight") > 1);
  assert.ok(world.felt(world.hero, "weight") < 0);
});

test("a hoard is spent by the next blow", () => {
  const world = worldWith({ verb: "hoard", target: "near", twist: "third" });
  addFoe(world, 790, 480);
  world.fire("press", null, true);
  assert.ok(world.hoard > 0);
  world.readyAt = Infinity;
  world.step(STEP, { ...idle, strike: true });
  assert.strictEqual(world.hoard, 0);
});

test("a buried seed bursts after three seconds, not before", () => {
  const world = worldWith({ verb: "bury", target: "near", twist: "third" });
  const foe = addFoe(world, 1000, 480);
  world.fire("press", null, true);
  world.readyAt = Infinity;
  const before = foe.hp;
  const wait = (seconds) => { for (let i = 0; i < seconds * 60; i++) { world.setTimer(foe, "stunned", 1); world.allies.forEach((ally) => { ally.dead = true; ally.returnsAt = Infinity; }); world.step(STEP, idle); } };
  wait(2.8);
  assert.strictEqual(foe.hp, before);
  wait(0.4);
  assert.ok(foe.hp < before);
});

test("hurl throws away and drag pulls in", () => {
  for (const [verb, direction] of [["hurl", 1], ["drag", -1]]) {
    const world = worldWith({ verb, target: "near", twist: "third" });
    const foe = addFoe(world, 900, 480);
    world.fire("press", null, true);
    assert.ok(foe.vx * direction > 0, verb);
  }
});

test("a sealed property cannot change", () => {
  const world = worldWith({ verb: "seal", property: "heat", target: "near" });
  world.allies.forEach((ally) => { ally.dead = true; });
  const foe = addFoe(world, 900, 480);
  world.fire("press", null, true);
  world.change(foe, "heat", 3, world.hero);
  assert.strictEqual(world.felt(foe, "heat"), 0);
});

test("a bond passes changes from you to them", () => {
  const world = worldWith({ verb: "bind", property: "heat", target: "near", twist: "third", law: "relic" });
  const foe = addFoe(world, 900, 480);
  world.fire("press", null, true);
  const before = foe.levels.heat;
  world.change(world.hero, "heat", 1, null);
  assert.ok(foe.levels.heat > before);
});

test("being alone matters to a lonely power", () => {
  const world = worldWith({ twist: "alone", target: "near" });
  addFoe(world, 900, 480);
  world.allies[0].x = world.hero.x + 40;
  world.allies[0].y = world.hero.y;
  world.fire("press", null, true);
  assert.strictEqual(world.uses, 0);
  world.allies.forEach((ally) => { ally.x = 60; ally.y = 60; });
  world.fire("press", null, true);
  assert.strictEqual(world.uses, 1);
});
