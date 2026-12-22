const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const STEP = 1 / 60;
const ahead = { angle: 0, distance: 200 };
const still = { x: 0, y: 0, aim: ahead };

function quietWorld(powerId, spots = [], kind = "hound") {
  const world = new World(findPower(powerId), { random: makeRandom(1), waves: false });
  for (const [x, y] of spots) world.addFoe(kind, 700 + x, 500 + y, { dummy: true, hp: 500, maxHp: 500 });
  return world;
}

function run(world, seconds, watch = () => {}, input = still) {
  for (let i = 0; i < seconds * 60; i++) { world.step(STEP, input); watch(world); }
  return world;
}

function press(world, button, aim = ahead) {
  world.step(STEP, { ...still, aim, [button]: true });
  return world;
}

const eachElement = (check) => { for (const id of Object.keys(ELEMENTS)) check(id); };

test("there are 24 powers, each with one short sentence per button", () => {
  assert.equal(new Set(POWERS.map(({ id }) => id)).size, 24);
  for (const { name, text } of POWERS)
    for (const button of Object.keys(BUTTONS)) {
      assert.match(text[button], /^[A-Z][^.]*\.$/, `${name} ${button}`);
      assert.ok(text[button].length < 90, `${name} ${button} is too long`);
    }
});

test("every button of every power hurts, moves or controls foes", () => {
  for (const { id } of POWERS)
    for (const button of Object.keys(BUTTONS)) {
      const world = quietWorld(id, [[130, 0], [200, 30], [170, -50], [90, 60]]);
      run(press(world, button), 3);
      const { damage, moved, controlled } = world.stats;
      assert.ok(damage > 5 || moved > 40 || controlled > 0.5, `${id} ${button} does nothing`);
    }
});

test("returns: a strike flies out, comes home and hits twice on the way", () => {
  eachElement((element) => {
    const world = quietWorld(`${element}-returns`);
    press(world, "strike");
    const distances = [];
    run(world, 3, () => world.shots[0] && distances.push(gap(world.shots[0], world.hero)));
    const farthest = Math.max(...distances);
    assert.ok(farthest > 150 && distances.at(-1) < 60, `${element} went ${farthest}, ended at ${distances.at(-1)}`);
  });
  const world = quietWorld("ice-returns", [[120, 0]]);
  let hits = 0, before = 500;
  press(world, "strike");
  run(world, 3, () => { const { hp } = world.foes[0]; if (hp < before) hits++; before = hp; });
  assert.equal(hits, 2);
});

test("splits: one shot becomes three, then six", () => {
  eachElement((element) => {
    const world = quietWorld(`${element}-splits`);
    const counts = new Set();
    press(world, "strike");
    run(world, 2, () => counts.add(world.shots.length));
    for (const count of [1, 3, 6]) assert.ok(counts.has(count), `${element} never had ${count}`);
  });
});

test("orbits: a strike circles you at the distance you aimed", () => {
  eachElement((element) => {
    const world = quietWorld(`${element}-orbits`);
    let turned = 0, last = null;
    press(world, "strike");
    run(world, 2.8, () => {
      const [shot] = world.shots;
      if (!shot || world.time - shot.born < 0.4) return;
      assert.ok(Math.abs(gap(shot, world.hero) - 200) < 15);
      if (last !== null) turned += Math.abs(shot.bearing - last);
      last = shot.bearing;
    });
    assert.ok(turned > Math.PI * 1.5, `${element} only turned ${turned}`);
  });
});

test("pulls: a strike gathers scattered foes into one spot", () => {
  const spots = [[200, 120], [200, -120], [320, 0]];
  eachElement((element) => {
    const world = quietWorld(`${element}-pulls`, spots);
    const spread = () => world.foes.reduce((sum, foe) => sum + gap(foe, { x: 900, y: 500 }), 0);
    const before = spread();
    press(world, "strike");
    run(world, 1.2);
    assert.ok(spread() < before * 0.45, `${element}: ${before} to ${spread()}`);
  });
});

test("each element leaves its own mark on foes", () => {
  const after = (element, spots, seconds, uses = 1) => {
    const world = quietWorld(`${element}-pulls`, spots);
    for (let i = 0; i < uses; i++) { press(world, "strike"); run(world, seconds); }
    return world;
  };
  assert.ok(after("fire", [[200, 0]], 0.6).has(after("fire", [[200, 0]], 0.6).foes[0], "burning"));
  const frozen = after("ice", [[200, 0]], 0.6, 3);
  assert.ok(frozen.has(frozen.foes[0], "frozen"));
  assert.ok(after("stone", [[200, 0]], 0.6).rocks.length > 0);
  const dark = after("shadow", [[200, 0]], 0.6);
  assert.ok(dark.has(dark.foes[0], "blind"));

  const storm = quietWorld("storm-returns", [[150, 0], [150, 110]]);
  run(press(storm, "strike"), 0.5);
  assert.ok(storm.foes[1].hp < 500, "storm did not jump");
  const wind = quietWorld("wind-returns", [[120, 0], [210, 0]]);
  let crashed = false;
  run(press(wind, "strike"), 1, () => { crashed ||= wind.marks.some(({ type }) => type === "crash"); });
  assert.ok(crashed, "wind threw nobody into anybody");
});

test("overusing an element turns it on you, then lets go", () => {
  const walk = { x: 1, y: 0, aim: ahead };
  const distanceWhile = (element) => {
    const world = quietWorld(`${element}-returns`);
    while (!world.inBacklash) { press(world, "strike"); run(world, 0.31); }
    assert.equal(world.use("strike", ahead), false);
    const from = { x: world.hero.x, y: world.hero.y };
    run(world, 1, undefined, walk);
    const moved = gap(from, world.hero);
    run(world, 4);
    assert.equal(world.inBacklash, false);
    assert.ok(world.use("strike", ahead));
    return { moved, hp: world.hero.hp };
  };
  assert.ok(distanceWhile("fire").hp < 95);
  assert.ok(distanceWhile("ice").moved < 100);
  assert.ok(distanceWhile("stone").moved < 1);
  assert.ok(distanceWhile("storm").moved < 1);
  assert.ok(distanceWhile("shadow").moved > 200);
  const slipping = quietWorld("wind-returns");
  while (!slipping.inBacklash) { press(slipping, "strike"); run(slipping, 0.31); }
  const from = { x: slipping.hero.x, y: slipping.hero.y };
  run(slipping, 1);
  assert.ok(gap(from, slipping.hero) > 20, "wind did not carry you");
});

test("resting drains the meter", () => {
  const world = quietWorld("fire-splits");
  press(world, "big");
  assert.ok(world.strain > 40);
  run(world, 3);
  assert.equal(world.strain, 0);
});

test("switching power mid-fight keeps the fight and clears the old power", () => {
  const world = quietWorld("fire-orbits", [[300, 0]]);
  press(world, "big");
  world.setPower(findPower("ice-pulls"));
  assert.equal(world.shots.length + world.strain, 0);
  assert.equal(world.foes.length, 1);
});

test("rolling deals untried powers first", () => {
  const random = makeRandom(5);
  const tried = [];
  for (let i = 0; i < 24; i++) tried.push(rollPower(random, tried.at(-1), tried).id);
  assert.equal(new Set(tried).size, 24);
});
