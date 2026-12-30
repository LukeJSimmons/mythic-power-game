const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const room = (laws = {}, options) => {
  const world = new RoomWorld({ random: makeRandom(1), beasts: 0, fish: 0, ...options });
  for (const [kind, list] of Object.entries(laws)) world.setLaws(kind, list);
  return world;
};
const still = { x: 0, y: 0, aim: 0, distance: 60 };
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
const standAt = (world, spot) => Object.assign(world.hero, { x: spot.x, y: spot.y, vx: 0, vy: 0 });

test("an item passes its law to me while I touch it, and it fades after", () => {
  const world = room({ campfire: [["size", 1]] });
  standAt(world, { x: world.item("campfire").x + 50, y: world.item("campfire").y });
  run(world, 0.5);
  assert.ok(world.hero.scale > 1.3);
  standAt(world, { x: 100, y: 750 });
  run(world, 1);
  assert.strictEqual(world.hero.scale, 1);
});

test("the item takes the law on its own body", () => {
  const world = room({ campfire: [["size", 1]] });
  run(world, 0.5);
  assert.ok(world.item("campfire").r > KINDS.campfire.r * 1.3);
});

test("every law in both directions runs on every item", () => {
  for (const law of Object.keys(LAWS))
    for (const way of [-1, 1]) {
      const world = room({ campfire: [[law, way]], trap: [[law, way]], raft: [[law, way]] }, { beasts: 2, fish: 4 });
      standAt(world, world.item("campfire"));
      run(world, 2);
      for (const body of world.bodies) assert.ok(Number.isFinite(body.x + body.y + body.vx + body.vy), `${law} ${way} ${body.kind}`);
    }
});

test("two of the same law stack, and opposites cancel", () => {
  const doubled = room({ campfire: [["weight", 1], ["weight", 1]] });
  run(doubled, 0.5);
  assert.ok(doubled.item("campfire").dials.weight.level > 1.9);
  const cancelled = room({ campfire: [["weight", 1], ["weight", -1]] });
  run(cancelled, 0.5);
  assert.strictEqual(cancelled.item("campfire").mass, KINDS.campfire.mass);
});

test("the campfire mends me", () => {
  const world = room();
  world.hero.hp = 40;
  standAt(world, { x: world.item("campfire").x + 45, y: world.item("campfire").y });
  run(world, 2);
  assert.ok(world.hero.hp > 45);
});

test("the trap catches a fish that drifts into its mouth", () => {
  const world = room({}, { fish: 1 });
  const fish = world.bodies.find(({ kind }) => kind === "fish");
  Object.assign(fish, { x: world.item("trap").x, y: world.item("trap").y });
  run(world, 0.2);
  assert.strictEqual(world.caught, 1);
});

test("the raft carries me, and a heavy one gets going more slowly", () => {
  const sail = (laws) => {
    const world = room({ raft: laws });
    const raft = world.item("raft");
    standAt(world, raft);
    const from = raft.x;
    run(world, 1, { ...still, x: 1 });
    assert.ok(Math.abs(world.hero.x - raft.x) < 1);
    return raft.x - from;
  };
  const plain = sail([]), heavy = sail([["weight", 1]]);
  assert.ok(plain > 40);
  assert.ok(heavy < plain);
});

test("foes lose track of me when I am quiet", () => {
  const chase = (laws) => {
    const world = room({ campfire: laws }, { beasts: 1 });
    const fire = world.item("campfire"), beast = world.bodies.find(({ kind }) => kind === "beast");
    standAt(world, { x: fire.x + 50, y: fire.y });
    Object.assign(beast, { x: fire.x + 260, y: fire.y });
    run(world, 1);
    return fire.x + 260 - beast.x;
  };
  assert.ok(chase([]) > 40);
  assert.ok(chase([["loudness", -1]]) < 20);
});

test("the room stays stocked after a fish is caught", () => {
  const world = room({}, { fish: 3 });
  Object.assign(world.bodies.find(({ kind }) => kind === "fish"), { x: world.item("trap").x, y: world.item("trap").y });
  run(world, 0.2);
  assert.strictEqual(world.bodies.filter(({ kind }) => kind === "fish").length, 3);
});

test("things that float stay on the water, however hard they're pulled", () => {
  const world = room({ campfire: [["pull", 1]], trap: [["pull", 1]] });
  world.moveItem("campfire", 500, 400);
  world.moveItem("trap", 660, 400);
  run(world, 3);
  for (const kind of ["raft", "trap"]) assert.ok(world.item(kind).x >= ROOM.pond.x + world.item(kind).r - 1, kind);
});

test("I can ride a ghostly raft", () => {
  const world = room({ raft: [["solidity", -1]] });
  const raft = world.item("raft"), from = raft.x;
  standAt(world, raft);
  run(world, 1, { ...still, x: 1 });
  assert.ok(world.hero.ghost && raft.ghost);
  assert.ok(raft.x - from > 40);
  assert.ok(Math.abs(world.hero.x - raft.x) < 1);
});

const ram = (laws) => {
  const world = room({ raft: laws });
  run(world, 0.5);
  const raft = world.item("raft"), post = ROOM.posts[0];
  Object.assign(raft, { x: post.x - post.r - raft.r - 4, y: post.y, vx: 200 });
  run(world, 0.1);
  return { raft, post };
};

test("the raft bounces off a post, a bouncy one hardest and a limp one least", () => {
  const limp = ram([["bounce", -1]]).raft.vx, plain = ram([]).raft.vx, bouncy = ram([["bounce", 1]]).raft.vx;
  assert.ok(plain < 0);
  assert.ok(bouncy < plain && limp > plain, `${bouncy} ${plain} ${limp}`);
});

test("a ghostly raft passes through posts", () => {
  assert.ok(ram([["solidity", -1]]).raft.vx > 0);
});

test("the raft shoves debris, a heavy one further", () => {
  const shove = (laws) => {
    const world = room({ raft: laws }, { debris: 1 });
    const raft = world.item("raft"), piece = world.bodies.find(({ kind }) => kind === "debris");
    Object.assign(piece, { x: raft.x - 62, y: raft.y, vx: 0, vy: 0 });
    Object.assign(raft, { vx: -150 });
    run(world, 0.3);
    return raft.x - 62 - piece.x;
  };
  assert.ok(shove([]) > 0);
  assert.ok(shove([["weight", 1]]) > shove([["weight", -1]]));
});

test("debris stays on the water", () => {
  const world = room({}, { debris: 4 });
  const piece = world.bodies.find(({ kind }) => kind === "debris");
  Object.assign(piece, { x: ROOM.pond.x + 20, vx: -600 });
  run(world, 1);
  assert.ok(piece.x >= ROOM.pond.x + piece.r - 1);
});
