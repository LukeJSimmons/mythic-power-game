const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const ahead = { angle: 0, distance: 200 };
const still = { x: 0, y: 0, aim: ahead };

function quietWorld(powerId, spots = [], kind = "hound") {
  const world = new World(findPower(powerId), { random: makeRandom(1), waves: false });
  for (const [x, y] of spots) world.addFoe(kind, 700 + x, 500 + y, { dummy: true, hp: 500, maxHp: 500 });
  return world;
}

function run(world, seconds, input = still) {
  for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input);
  return world;
}

const press = (world, button, aim = ahead, wait = 0.6) => {
  world.step(1 / 60, { ...still, aim, [button]: true });
  return run(world, wait);
};
const isHurt = ({ hp }) => hp < 500;

test("there are 24 powers, each described in short sentences", () => {
  assert.equal(new Set(POWERS.map(({ id }) => id)).size, 24);
  for (const { id, text } of POWERS)
    for (const [part, sentence] of Object.entries(text)) {
      assert.match(sentence, /^[A-Z][^.]*\.$/, `${id} ${part}`);
      assert.ok(sentence.length < 90, `${id} ${part} is too long`);
    }
});

test("the rule hurts foes in every power", () => {
  for (const { id } of POWERS) {
    const world = quietWorld(id, [[130, 0], [230, 30], [170, -50], [90, 60], [-90, 20]]);
    press(world, "set");
    const before = world.stats.damage;
    press(world, "rule", ahead, 2);
    assert.ok(world.stats.damage > before || world.stats.reactions > 0, id);
  }
});

test("storm returns: lightning flies home through what's between, bending through charged foes", () => {
  const world = quietWorld("storm-returns-none", [[150, 0], [60, 40], [150, 150]]);
  const [between, charged, aside] = world.foes;
  press(world, "set", { angle: 0, distance: 300 });
  world.set(charged, "charged", 5);
  press(world, "rule");
  assert.deepEqual([between, charged, aside].map(isHurt), [true, true, false]);
});

test("stone returns: you fly home through foes", () => {
  const world = quietWorld("stone-returns-none", [[150, 0]]);
  press(world, "set", { angle: 0, distance: 300 });
  const before = world.foes[0].hp;
  press(world, "rule");
  assert.ok(gap(world.hero, world.pieces[0]) < 5);
  assert.ok(world.foes[0].hp < before);
});

test("wind returns: a caught shot goes to whoever threw it, not the nearest foe", () => {
  const world = quietWorld("wind-returns-none", [[0, 90], [300, 0]]);
  const [near, thrower] = world.foes;
  world.pieces = [];
  world.foeShots.push({ x: 720, y: 500, angle: Math.PI, r: 7, damage: 9, from: thrower, until: 9 });
  run(world, 0.2);
  assert.equal(world.pieces.length, 1);
  assert.equal(world.hero.hp, 100);
  press(world, "rule");
  assert.deepEqual([near, thrower].map(isHurt), [false, true]);
});

test("splits: two then four rods with fences, five rocks, three times what you caught", () => {
  const storm = quietWorld("storm-splits-none", [[60, 0]]);
  press(storm, "rule");
  assert.deepEqual([storm.pieces.length, storm.links.length], [2, 1]);
  press(storm, "rule");
  assert.deepEqual([storm.pieces.length, storm.links.length], [4, 4]);
  for (const { from, to } of storm.links) assert.ok(Math.abs(gap(from, to) - 250) < 1, "the fences should close into a square");
  assert.ok(isHurt(storm.foes[0]));

  assert.equal(press(quietWorld("stone-splits-none"), "rule").pieces.length, 5);

  const wind = quietWorld("wind-splits-none");
  press(wind, "rule", ahead, 0);
  assert.equal(wind.flights.length, 9);
});

test("a storm fence stops foes' shots", () => {
  const world = quietWorld("storm-splits-none");
  press(world, "rule");
  const [a, b] = world.pieces;
  const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  world.foeShots.push({ x: middle.x + 40, y: middle.y, angle: Math.PI, r: 7, damage: 9, until: 99 });
  run(world, 1);
  assert.equal(world.hero.hp, 100);
});

test("the plain swing does something special to each thing", () => {
  const storm = press(quietWorld("storm-returns-none", [[50, 0]]), "swing");
  assert.ok(storm.has(storm.foes[0], "charged"));
  const stone = quietWorld("stone-returns-none");
  press(stone, "swing");
  assert.ok(gap(stone.pieces[0], stone.hero) > 200);
  const wind = quietWorld("wind-returns-none", [[250, 0]]);
  press(wind, "swing");
  assert.equal(wind.pieces.length, 2);
  assert.ok(isHurt(wind.foes[0]));
});

test("storm costs charge: the fourth use stuns you unless you touch a rod", () => {
  const world = quietWorld("storm-returns-none");
  for (let i = 0; i < 3; i++) press(world, "rule");
  assert.equal(world.stunned, false);
  run(world, 0.5, { ...still, x: 1 });
  assert.equal(world.meter, 0);
  for (let i = 0; i < 4; i++) press(world, "rule");
  assert.equal(world.stunned, true);
  run(world, 1.6);
  assert.equal(world.stunned, false);
});

test("stone costs freedom: you can't walk past the chain", () => {
  const world = quietWorld("stone-returns-none");
  run(world, 3, { ...still, x: -1 });
  assert.ok(gap(world.hero, world.pieces[0]) <= 361);
});

test("wind costs risk: a seventh shot bursts and hurts you", () => {
  const world = quietWorld("wind-returns-none");
  const shoot = () => { world.foeShots.push({ x: 720, y: 500, angle: Math.PI, r: 7, damage: 9, until: 99 }); run(world, 0.2); };
  for (let i = 0; i < 3; i++) shoot();
  assert.deepEqual([world.pieces.length, world.hero.hp], [6, 100]);
  shoot();
  assert.equal(world.pieces.length, 0);
  assert.ok(world.hero.hp < 100 && world.stunned);
});

test("each reaction answers only its own moment", () => {
  const moments = {
    hit: (world) => { const foe = world.addFoe("hound", 740, 500); foe.windup = 0.05; foe.windupTime = 0.38; },
    fell: (world) => { world.addFoe("hound", 760, 500, { dummy: true, hp: 1 }); world.waiting = { button: "swing", aim: ahead, until: 9 }; },
    crowd: (world) => { for (const y of [-60, 0, 60]) world.addFoe("hound", 620, 500 + y, { dummy: true }); },
  };
  for (const reaction of Object.keys(REACTIONS))
    for (const [moment, cause] of Object.entries(moments)) {
      const world = quietWorld(`storm-returns-${reaction}`);
      cause(world);
      run(world, 0.3);
      assert.equal(world.stats.reactions > 0, reaction === moment, `${reaction} during ${moment}`);
    }
});

test("switching power lets go of held foes and keeps the fight", () => {
  const world = quietWorld("wind-returns-none", [[80, 0]]);
  press(world, "set");
  assert.equal(world.foes[0].held, true);
  world.setPower(findPower("stone-splits-hit"));
  assert.deepEqual([world.foes.length, world.foes[0].held], [1, false]);
});

test("rolling deals untried powers first", () => {
  const random = makeRandom(5), tried = [];
  for (let i = 0; i < 24; i++) tried.push(rollPower(random, tried.at(-1), tried).id);
  assert.equal(new Set(tried).size, 24);
});
