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

test("a new law, bend, shape and reaction work with everything, with nothing else changed", () => {
  LAWS.glow = { name: "Glow", noun: "glow", low: "dim", high: "bright", shape(body, level) { body.walk *= 1 + level * 0.2; } };
  BENDS.trade = {
    name: "Trade", power: ({ noun }) => `I trade ${noun} with what I hit.`, dash: () => "I just dash.", start() {},
    hit(world, hero, [body]) {
      if (!body) return;
      const [mine, theirs] = [world.level(hero, hero.law), world.level(body, hero.law)];
      world.change(hero, hero.law, theirs, 3);
      world.change(body, hero.law, mine, 3);
    },
  };
  SHAPES.bar = {
    name: "Bar", text: "My hits land in a wide bar.",
    area: (from, angle) => ({ center: ahead(from, angle, 80), origin: from, points: [ahead(from, angle, 60, -120), ahead(from, angle, 100, -120), ahead(from, angle, 100, 120), ahead(from, angle, 60, 120)] }),
  };
  REACTIONS.leap = { name: "Leap", suffix: ", on a leap", text: "Either way.", when: (hero, event) => event === "fell" || event === "crashed" };
  MOVEMENTS.stroll = { name: "Stroll", suffix: ", stroll", text: "I walk.", go(world, hero, angle) { world.set(hero, "dash", 0.2); return angle; } };
  const lists = [LAWS, BENDS, SHAPES, REACTIONS, MOVEMENTS].map((list) => Object.keys(list).length);
  assert.equal(allPowers({ laws: ["glow"] }).length, lists.slice(1).reduce((all, many) => all * many));
  const powers = samplePowers();
  for (const id of ["glow", "trade", "bar", "leap", "stroll"]) assert.ok(powers.some((power) => power.id.split("-").includes(id)), id);
  for (const power of powers) {
    const world = new World(power, { random: makeRandom(2), unbeatable: true, ally: findPower("glow-trade-bar-leap") });
    for (let i = 0; i < 8 * 60; i++) world.step(1 / 60, playBot(world, world.hero));
    for (const body of world.bodies)
      assert.ok([body.x, body.y, body.z, body.r, body.mass].every(Number.isFinite), power.name);
  }
  delete LAWS.glow;
  delete BENDS.trade;
  delete SHAPES.bar;
  delete REACTIONS.leap;
  delete MOVEMENTS.stroll;
});

test("no part names another list's parts, and the world names none of them", () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8");
  const lists = { "laws.js": LAWS, "bends.js": BENDS, "shapes.js": SHAPES, "reactions.js": REACTIONS, "movements.js": MOVEMENTS, "world.js": {} };
  for (const file of Object.keys(lists))
    for (const [home, list] of Object.entries(lists)) {
      if (home === file) continue;
      for (const id of Object.keys(list)) assert.doesNotMatch(read(file), new RegExp(`(LAWS|BENDS|SHAPES|REACTIONS|MOVEMENTS)\\.${id}\\b|["']${id}["']`), `${file} names ${id}`);
    }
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

test("pull drags things in, and its opposite drives them off", () => {
  for (const [level, closer] of [[2, true], [-2, false]]) {
    const world = quiet("pull-steal");
    const [source, other] = [dummy(world, "brute", 300, 0), dummy(world, "hound", 420, 0)];
    world.change(source, "pull", level, 5);
    const before = gap(source, other);
    run(world, 0.6);
    assert.equal(gap(source, other) < before - 10, closer);
    if (!closer) assert.ok(gap(source, other) > before + 10);
  }
});

test("a bouncy body rebounds harder than a limp one", () => {
  const speeds = [2, -2].map((level) => {
    const world = quiet("bounce-steal");
    const foe = dummy(world, "hound", 610, 0);
    world.change(foe, "bounce", level, 5);
    run(world, 0.4);
    world.push(foe, 0, 800);
    let back = 0;
    for (let i = 0; i < 60; i++) { world.step(1 / 60, still); back = Math.min(back, foe.vx); }
    return -back;
  });
  assert.ok(speeds[0] > 400 && speeds[1] < 20, speeds.join());
});

test("a ghost can't be harmed, and turning solid inside something hurts both", () => {
  const world = quiet("solidity-steal");
  const [ghost, other] = [dummy(world, "hound", 100, 0), dummy(world, "hound", 100, 4)];
  world.change(ghost, "solidity", -2, 1);
  run(world, 0.3);
  Object.assign(other, { x: ghost.x, y: ghost.y });
  run(world, 0.4);
  assert.equal(ghost.hp, 500);
  assert.ok(ghost.ghost);
  run(world, 1);
  assert.ok(ghost.hp < 500 && other.hp < 500);
});

test("store waits for the dash, then goes low and high", () => {
  const world = quiet("size-store");
  const foe = dummy(world, "hound", 70, 0);
  press(world, "hit", 0.7);
  press(world, "hit", 0.7);
  assert.equal(foe.scale, 1);
  press(world, "dash", 0.8);
  assert.ok(foe.scale < 0.7);
  run(world, 1);
  assert.ok(foe.scale > 1.4);
});

test("a placed circle changes whoever walks in, and dashing flips it", () => {
  const world = quiet("size-place-throw");
  press(world, "hit", 0.6);
  const foe = dummy(world, "hound", 200, 0);
  run(world, 0.5);
  assert.ok(foe.scale < 0.6);
  press(world, "dash", 0.6);
  assert.ok(foe.scale > 1.8);
});

test("spread passes to a neighbour that wasn't hit", () => {
  const world = quiet("speed-spread");
  const [near, far] = [dummy(world, "hound", 140, 0), dummy(world, "hound", 300, 0)];
  press(world, "hit", 0.2);
  assert.equal(world.level(far, "speed"), 0);
  Object.assign(far, { x: near.x + 40, y: near.y });
  run(world, 0.2);
  assert.ok(world.level(far, "speed") < -1);
});

test("each shape reaches a different place", () => {
  const spots = { near: [80, 0], behind: [-80, 0], distant: [290, 0], beside: [200, 60] };
  const reached = (shape, distance) => {
    const world = quiet(`weight-store-${shape}`);
    const area = world.areaOf(world.hero, 0, distance);
    return Object.keys(spots).filter((spot) => covers(area, { x: world.hero.x + spots[spot][0], y: world.hero.y + spots[spot][1], r: 15 }));
  };
  assert.deepEqual(reached("cone", 200), ["near"]);
  assert.deepEqual(reached("ring", 200), ["near", "behind"]);
  assert.deepEqual(reached("line", 200), ["near", "distant"]);
  assert.deepEqual(reached("throw", 230), ["distant", "beside"]);
});

test("a ghost crosses the pit, and falls in if it turns solid there", () => {
  const world = quiet("solidity-steal");
  const foe = dummy(world, "hound", 0, 0);
  Object.assign(foe, { x: ARENA.pit.x, y: ARENA.pit.y });
  world.change(foe, "solidity", -2, 1);
  world.turnDials(foe, 1);
  run(world, 0.5);
  assert.equal(foe.hp, 500);
  run(world, 1);
  assert.ok(foe.hp < 500);
});

test("changing shape while a throw is in the air cancels it", () => {
  const world = quiet("size-steal-throw");
  const foe = dummy(world, "hound", 200, 0);
  press(world, "hit", 0.1);
  world.setPower(world.hero, findPower("size-steal-cone"));
  run(world, 0.6);
  assert.equal(foe.hp, 500);
});

test("turning solid bursts, hurting what is near without touching it", () => {
  const world = quiet("solidity-steal");
  const [ghost, near] = [dummy(world, "hound", 200, 0), dummy(world, "hound", 270, 0)];
  world.change(ghost, "solidity", -2, 0.5);
  run(world, 1.2);
  assert.ok(ghost.hp < 500 && near.hp < 500);
});

test("shoves pile up in a slowed foe and let go when it speeds up", () => {
  const travelled = (level) => {
    const world = quiet("speed-steal");
    const foe = dummy(world, "hound", 200, 0);
    world.change(foe, "speed", level, 1);
    run(world, 0.4);
    const start = foe.x;
    for (let i = 0; i < 3; i++) { world.push(foe, 0, 170); run(world, 0.15); }
    run(world, 1.2);
    return foe.x - start;
  };
  assert.ok(travelled(-2) > travelled(0) + 40, `${travelled(-2)} ${travelled(0)}`);
});

test("a limp foe is thrown further by the same shove", () => {
  const travelled = (level) => {
    const world = quiet("bounce-steal");
    const foe = dummy(world, "hound", 100, 0);
    world.change(foe, "bounce", level, 3);
    run(world, 0.4);
    const start = foe.x;
    world.push(foe, 0, 170);
    run(world, 0.8);
    return foe.x - start;
  };
  assert.ok(travelled(-2) > travelled(0) * 2);
});

test("stored marks throw the foe when they land", () => {
  const world = quiet("bounce-store");
  const foe = dummy(world, "hound", 100, 0);
  press(world, "hit", 0.7);
  press(world, "hit", 0.7);
  const start = foe.x;
  world.step(1 / 60, { x: -1, y: 0, aim: Math.PI, dash: true });
  run(world, 1);
  assert.ok(Math.abs(foe.x - start) < 20);
  let furthest = foe.x;
  for (let i = 0; i < 60; i++) { world.step(1 / 60, still); furthest = Math.max(furthest, foe.x); }
  assert.ok(furthest > start + 60);
});

test("a fast hero shoves harder", () => {
  const shoved = (level) => {
    const world = quiet("speed-steal");
    const foe = dummy(world, "rock", 80, 0);
    world.change(world.hero, "speed", level, 5);
    run(world, 0.4);
    world.act(world.hero, "hit", 0);
    return foe.vx;
  };
  assert.ok(shoved(2) > shoved(0) * 2);
});

const reacted = (world) => world.stats.react > 0;

test("struck goes off around a hurt hero", () => {
  const world = quiet("size-steal-ring-struck", { unbeatable: true });
  const foe = dummy(world, "hound", 80, 0);
  run(world, 0.2);
  assert.ok(!reacted(world));
  world.hurt(world.hero, 5, "shot");
  run(world, 0.5);
  assert.ok(reacted(world) && foe.scale < 0.7);
});

test("fall goes off where a foe fell", () => {
  const world = quiet("size-steal-ring-fallen");
  const [doomed, near] = [dummy(world, "hound", 300, 0), dummy(world, "hound", 380, 0)];
  world.hurt(doomed, 999, "hit");
  run(world, 0.5);
  assert.ok(near.scale < 0.7);
});

test("impact goes off where something crashed", () => {
  const world = quiet("size-steal-ring-impact");
  const near = dummy(world, "hound", 340, 60);
  world.push(dummy(world, "hound", 250, 0), 0, 800);
  run(world, 0.8);
  assert.ok(reacted(world) && near.hp < 500);
});

test("ally goes off around a hurt ally, not for me", () => {
  const world = quiet("size-steal-ring-ally", { unbeatable: true, ally: findPower("weight-tide") });
  Object.assign(world.ally, { x: world.hero.x + 200, y: world.hero.y });
  world.hurt(world.hero, 5, "shot");
  assert.equal(world.reactions, 0);
  world.hurt(world.ally, 5, "shot");
  assert.equal(world.reactions, 1);
});

test("a reaction can't directly set off another, and must recharge", () => {
  const world = quiet("weight-steal-ring-fallen");
  for (const x of [300, 340, 380]) world.add("hound", world.hero.x + x, world.hero.y, { dummy: true, hp: 1 });
  world.hurt(world.foes[0], 9, "hit");
  run(world, 0.3);
  assert.equal(world.foes.length, 0);
  assert.equal(world.reactions, 1);
});

test("changing power cancels a waiting reaction", () => {
  const world = quiet("size-steal-throw-fallen");
  const near = dummy(world, "hound", 380, 0);
  world.hurt(dummy(world, "hound", 300, 0), 999, "hit");
  world.setPower(world.hero, findPower("size-steal-throw"));
  run(world, 0.8);
  assert.equal(near.hp, 500);
});

test("practice foes fight back only when a reaction needs it", () => {
  for (const [id, fights] of [["weight-steal-cone-struck", true], ["weight-steal-cone-fallen", false]]) {
    const world = new World(findPower(id), { random: makeRandom(1), practice: true, unbeatable: true });
    run(world, 6);
    assert.equal(world.stats.taken > 0, fights, id);
  }
});

const dashAt = (id, level, kind = "hound", away = 240) => {
  const world = quiet(id);
  Object.assign(world.hero, { x: 700, y: 700 });
  const foe = dummy(world, kind, away, 0);
  const [law] = id.split("-");
  world.change(world.hero, law, level, 5);
  run(world, 0.4);
  const start = { hero: world.hero.x, foe: foe.x };
  world.step(1 / 60, { ...still, distance: away, dash: true });
  return { world, foe, start };
};

test("reel moves the lighter one most", () => {
  const moved = (kind) => {
    const { world, foe, start } = dashAt("size-store-cone-none-reel", 0, kind);
    run(world, 0.25);
    return { hero: world.hero.x - start.hero, foe: start.foe - foe.x };
  };
  const [small, big] = [moved("hound"), moved("brute")];
  assert.ok(big.hero > small.hero + 20 && small.foe > big.foe + 20, JSON.stringify([small, big]));
});

test("a heavier leap lands harder, and passes over what's in between", () => {
  const harm = (level) => {
    const { world, foe } = dashAt("weight-store-cone-none-leap", level);
    const between = dummy(world, "hound", 90, 0);
    run(world, 0.2);
    assert.equal(between.hp, 500);
    run(world, 1);
    return 500 - foe.hp;
  };
  assert.ok(harm(2) > harm(0) && harm(0) > 0);
});

test("a light hero kicks off further than a heavy one", () => {
  const travelled = (level) => {
    const { world, start } = dashAt("weight-store-cone-none-kick", level, "hound", 80);
    run(world, 0.5);
    return start.hero - world.hero.x;
  };
  assert.ok(travelled(-2) > travelled(2) * 2);
});

test("a charge carries foes along and stops at the pit's edge", () => {
  const { world, foe, start } = dashAt("size-store-cone-none-charge", 0, "hound", 80);
  run(world, 0.6);
  assert.ok(foe.x > start.foe + 100);
  Object.assign(world.hero, { x: ARENA.pit.x - 200, y: ARENA.pit.y, hp: 100 });
  world.act(world.hero, "dash", 0);
  run(world, 1.2);
  assert.equal(world.hero.hp, 100);
});

test("changing movement in the middle of a dash is safe", () => {
  for (const from of Object.keys(MOVEMENTS)) for (const to of Object.keys(MOVEMENTS)) {
    const { world } = dashAt(`weight-steal-cone-none-${from}`, 0);
    world.setPower(world.hero, findPower(`weight-steal-cone-none-${to}`));
    run(world, 1);
    assert.ok(Number.isFinite(world.hero.x) && !world.hero.dashing);
  }
});

test("a leap lands on its marker however fast or heavy you are, and never in the pit", () => {
  for (const [law, level] of [["speed", -2], ["speed", 2], ["weight", 2], ["size", 2]]) {
    const { world, start } = dashAt(`${law}-store-cone-none-leap`, level, "hound", 240);
    run(world, 1.3);
    assert.ok(Math.abs(world.hero.x - start.hero - 240) < 30, `${law} ${level}: ${world.hero.x - start.hero}`);
  }
  const { world } = dashAt("size-store-cone-none-leap", 0);
  Object.assign(world.hero, { x: ARENA.pit.x - 200, y: ARENA.pit.y, hp: 100 });
  world.act(world.hero, "dash", 0, 200);
  run(world, 1.3);
  assert.equal(world.hero.hp, 100);
});

test("a rope thrown at the ground pulls you to that spot, and leaves far foes alone", () => {
  const world = quiet("size-store-cone-none-reel");
  Object.assign(world.hero, { x: 600, y: 700 });
  const foe = dummy(world, "hound", 200, 150);
  world.step(1 / 60, { ...still, distance: 200, dash: true });
  run(world, 0.8);
  assert.ok(Math.abs(world.hero.x - 800) < 25 && Math.abs(world.hero.y - 700) < 10);
  assert.equal(foe.y, 850);
});

test("a leap shakes floating foes inside its circle too", () => {
  const { world, foe } = dashAt("weight-store-cone-none-leap", 0);
  world.change(foe, "weight", -2, 3);
  run(world, 1.1);
  assert.ok(foe.z > 60 && foe.hp < 500);
});
