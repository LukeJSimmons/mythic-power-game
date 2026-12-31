const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const still = { x: 0, y: 0, aim: 0, distance: 100 };
const wood = (id, things = [[90, 0]], kind = "tree") => {
  const at = { ...MAP.start };
  const world = new Valley(findPower(id), { random: makeRandom(3) });
  Object.assign(world.hero, at);
  world.lookRound();
  world.bodies = world.bodies.filter(({ kind: other }) => other === "hero" || other === "stone");
  const found = things.map(([x, y]) => world.add(kind, at.x + x, at.y + y, { size: 1 }));
  return { world, hero: world.hero, found };
};
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
const act = (world, action, input = still) => {
  world.step(1 / 60, { ...still, ...input, [action]: true });
  Object.assign(world.hero, { input: still });
};
const harm = ({ hp, maxHp }) => maxHp - hp;

test("a click aimed at something close lands, for every shape", () => {
  for (const [shape, { area }] of Object.entries(SHAPES)) for (const away of [75, 95, 115, 135]) for (const r of [10, 20]) {
    if (shape === "halo" && away < 90) continue;
    const whole = area({ x: 0, y: 0 }, 0, away, 1, false);
    assert.ok((whole.steps ?? [whole]).some((step) => covers({ ...whole, ...step }, { x: away, y: 0, r })), `${shape} at ${away} misses a thing of ${r}`);
  }
});

test("no shape covers under a sixth of the widest", () => {
  const ground = (shape) => {
    const area = SHAPES[shape].area({ x: 0, y: 0 }, 0, 120, 1, false), steps = (area.steps ?? [area]).map((step) => ({ ...area, ...step }));
    let count = 0;
    for (let x = -400; x <= 400; x += 10) for (let y = -400; y <= 400; y += 10) if (steps.some((step) => covers(step, { x, y, r: 1 }))) count++;
    return count;
  };
  const sizes = Object.fromEntries(Object.keys(SHAPES).map((shape) => [shape, ground(shape)])), most = Math.max(...Object.values(sizes));
  for (const [shape, size] of Object.entries(sizes)) assert.ok(size > most / 6, `${shape} ${size} of ${most}`);
});

test("Kick off strikes hard, and doesn't carry me out of reach", () => {
  const { world, hero, found: [tree] } = wood("weight-steal-cone-none-kick"), { x } = hero;
  act(world, "dash", { distance: 90 });
  assert.ok(harm(tree) >= 10, `${harm(tree)}`);
  run(world, 1);
  assert.ok(x - hero.x > 80 && x - hero.x < 220, `${x - hero.x}`);
});

test("Store's marks strike when they go off, and more marks strike harder", () => {
  const burst = (hits) => {
    const { world, found: [rock] } = wood("weight-store-cone-none-rush", [[110, 0]], "boulder");
    Object.assign(rock, { hp: 500, maxHp: 500 });
    for (let i = 0; i < hits; i++) world.as(world.hero, () => world.hero.bend.hit(world, world.hero, [rock]));
    world.as(world.hero, () => world.hero.bend.dashed(world, world.hero));
    run(world, 1.2);
    return harm(rock);
  };
  assert.ok(burst(1) >= 3, `${burst(1)}`);
  assert.ok(burst(3) > burst(1) * 2);
  assert.equal(burst(5), burst(3));
});

test("hitting inside a circle keeps it going", () => {
  const { world, hero } = wood("weight-place-cone-none-rush");
  act(world, "hit");
  run(world, 10);
  act(world, "hit");
  run(world, 10);
  assert.equal(hero.circles.length, 1);
});

test("one theft is enough to change me", () => {
  const { world, hero } = wood("weight-steal-cone-none-rush");
  act(world, "hit");
  assert.ok(world.level(hero, "weight") > 0.6);
});

test("stealing from something a friend already emptied never costs me", () => {
  const { world, hero, found: [tree] } = wood("weight-steal-cone-none-rush");
  world.change(tree, "weight", -2, 9);
  run(world, 1);
  act(world, "hit");
  assert.ok(world.level(hero, "weight") >= 0);
});

test("Kick off, dive, whirl and ricochet catch what floats, and a ghost's kick still lands", () => {
  const moved = (move, change) => {
    const { world, hero, found: [rock] } = wood(`weight-steal-cone-none-${move}`, [[90, 0]], "boulder");
    change(world, hero, rock);
    act(world, "dash", { distance: 90 });
    run(world, 1.2);
    return harm(rock) > 0;
  };
  const isLight = (world, hero, rock) => { world.change(rock, "weight", -1.4, 9); run(world, 1.5); assert.ok(rock.z > 65, `${rock.z}`); };
  for (const move of ["kick", "dive", "whirl", "ricochet"]) assert.ok(moved(move, isLight), move);
  assert.ok(moved("kick", (world, hero) => { world.change(hero, "solidity", -0.8, 9); run(world, 0.5); assert.ok(hero.ghost); }));
});

test("Spread reaches every neighbour in touch, and nothing further", () => {
  const { world, hero, found } = wood("weight-spread-cone-none-rush", [[70, 0], [110, 0], [150, 0], [400, 0]]);
  act(world, "hit");
  run(world, 1);
  assert.deepEqual(found.map((tree) => hero.carriers.has(tree)), [true, true, true, false]);
});

test("a player alone is never dealt a reaction that needs a friend", () => {
  const random = makeRandom(4), dealt = (options) => Array.from({ length: 400 }, () => randomPower(random, options).reaction);
  assert.ok(dealt({ alone: true }).every(({ needsAlly }) => !needsAlly));
  assert.ok(dealt().some(({ needsAlly }) => needsAlly));
  assert.ok(findPower("weight-steal-cone-ally-rush"));
});

test("no power speaks of foes, forks or allies where anything will do", () => {
  for (const [name, { text }] of [...Object.keys(BENDS).map((bend) => [bend, findPower(`weight-${bend}`)]), ...Object.keys(MOVEMENTS).map((move) => [move, findPower(`weight-steal-cone-none-${move}`)])])
    for (const words of [text.hit, text.dash, text.tip, text.movement]) assert.doesNotMatch(words, /\b(foes?|enem|all(y|ies)|fork|stage|wave|master)/i, name);
});

test("two heroes with different powers and every skill can work one spot", () => {
  const powers = samplePowers({ random: makeRandom(9) });
  for (let i = 0; i + 1 < 24; i += 2) {
    const { world, hero, found } = wood(powers[i].id, [[60, 0], [80, 50], [110, -40]], ["tree", "boulder", "crop"][(i / 2) % 3]);
    const friend = world.addPlayer(powers[i + 1]);
    for (const one of [hero, friend]) Object.assign(one, { earned: 1e6, skills: Object.fromEntries(Object.keys(SKILLS).map((id) => [id, true])) });
    for (let t = 0; t < 240; t++) {
      friend.input = { x: 0, y: -1, aim: angleTo(friend, found[0]), distance: 80, hit: true, dash: t % 80 === 40 };
      world.step(1 / 60, { x: 0, y: 0, aim: 0, distance: 80, hit: true, dash: t % 90 === 0 });
    }
    for (const body of world.bodies) {
      assert.ok([body.x, body.y, body.z, body.vx, body.vy, body.r].every(Number.isFinite), `${powers[i].id} with ${powers[i + 1].id} broke a ${body.kind}`);
      for (const { target } of Object.values(body.dials)) assert.ok(Math.abs(target) <= SKILL_MOST + 0.01, `${powers[i].id} reaches ${target}`);
    }
    assert.ok(world.later.length < 40);
  }
});
