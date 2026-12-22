const test = require("node:test");
const assert = require("node:assert/strict");
require("./load.js");

const still = { x: 0, y: 0, aim: 0, distance: 200 };
const quiet = (id, options) => new World(findPower(id), { random: makeRandom(1), waves: false, ...options });
const dummy = (world, x, y = 0, kind = "hound") => world.add(kind, world.hero.x + x, world.hero.y + y, { dummy: true, hp: 500, maxHp: 500 });
function run(world, seconds, input = still) {
  for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input);
}
const press = (world, action, wait = 0.3, input = still) => {
  world.step(1 / 60, { ...input, [action]: true });
  run(world, wait, input);
};
const changed = (world, law, level, bodies) => {
  for (const body of bodies) world.change(body, law, level, 9);
  run(world, 0.4);
};
const lost = (body) => 500 - body.hp;
const reactionsAfter = (id, act, options) => {
  const world = quiet(id, options);
  act(world);
  return world.reactions;
};

test("there are over fifty thousand powers", () => {
  const sizes = [LAWS, BENDS, SHAPES, REACTIONS, MOVEMENTS].map((list) => Object.keys(list).length);
  assert.ok(sizes.reduce((all, many) => all * many) > 50000, sizes.join());
});

test("a sample covers every pair of parts, and stays small", () => {
  const powers = samplePowers({ random: makeRandom(4) }), seen = new Set(), lists = [LAWS, BENDS, SHAPES, REACTIONS, MOVEMENTS].map(Object.keys);
  for (const { id } of powers) for (const a of id.split("-")) for (const b of id.split("-")) seen.add(`${a} ${b}`);
  lists.forEach((one, i) => lists.slice(i + 1).forEach((two) => one.forEach((a) => two.forEach((b) => assert.ok(seen.has(`${a} ${b}`), `${a} ${b}`)))));
  assert.ok(powers.length < 200, powers.length);
});

test("every part has its words, its upgrade and its lesson, and every bend has two choices", () => {
  for (const [id, law] of Object.entries(LAWS)) {
    assert.ok(law.low && law.high && law.noun && law.harm && law.mastered && law.spots.length, id);
    for (const cause of law.causes) assert.ok(cause in quiet("size-steal").stats, cause);
  }
  for (const [id, bend] of Object.entries(BENDS)) {
    assert.ok(bend.mastered && bend.tip && bend.spots.length, id);
    assert.equal(forksOf(id).length, 2, id);
    for (const fork of Object.values(bend.forks)) assert.ok(fork.name && fork.text && fork.lesson.todo, id);
  }
  for (const list of [SHAPES, MOVEMENTS]) for (const [id, part] of Object.entries(list)) assert.ok(part.mastered && part.text && part.lesson.spots.length, id);
  for (const [id, part] of Object.entries(REACTIONS)) assert.ok(part.mastered && part.text && (id === "none" || part.lesson), id);
});

for (const [half, isMine] of [["first", (i) => i % 2 === 0], ["second", (i) => i % 2 === 1]]) test(`every law and bend can finish a fight alone when new, ${half} half`, () => {
  const slow = [];
  Object.keys(LAWS).flatMap((law) => Object.keys(BENDS).map((bend) => `${law}-${bend}`)).filter((_, i) => isMine(i)).forEach((id) => {
    const trip = new Trip(findPower(id), { random: makeRandom(2), unbeatable: true });
    trip.nextWaveAt = Infinity;
    for (const [kind, x, y] of [["hound", 900, 420], ["hound", 900, 600], ["archer", 1000, 450], ["brute", 980, 560]]) trip.add(kind, x, y);
    while (trip.foes.length && trip.time < 120) trip.step(1 / 60, playBot(trip, trip.hero));
    if (trip.foes.length) slow.push(id);
  });
  assert.deepEqual(slow, []);
});

test("a slippery foe slides on after a shove, and a sticky one doesn't", () => {
  const slid = [-2, 2].map((level) => {
    const world = quiet("size-steal"), foe = dummy(world, 200);
    changed(world, "grip", level, [foe]);
    const from = foe.x;
    world.push(foe, 0, 170);
    run(world, 0.8);
    return foe.x - from;
  });
  assert.ok(slid[0] > slid[1] * 3, slid.join());
});

test("sticky foes move as one, and tearing them apart hurts both", () => {
  const world = quiet("size-steal"), one = dummy(world, 200), two = dummy(world, 229);
  changed(world, "grip", 2, [one]);
  world.push(two, 0, 100);
  run(world, 0.3);
  assert.ok(gap(one, two) < 45 && lost(one) === 0);
  world.push(two, 0, 400);
  run(world, 0.1);
  assert.ok(lost(one) > 0 && lost(two) > 0 && world.stats.tear > 0);
});

test("a tall foe topples onto the one behind it, which topples too", () => {
  const world = quiet("size-steal"), [one, two, three] = [200, 270, 340].map((x) => dummy(world, x));
  changed(world, "height", 2, [one, two]);
  world.push(one, 0, 170);
  run(world, 1);
  assert.ok(lost(one) > 0 && lost(two) > 0 && lost(three) > 0);
});

test("walking on a flat foe hurts it, and arrows pass over", () => {
  const world = quiet("size-steal"), foe = dummy(world, 60);
  changed(world, "height", -2, [foe, world.hero]);
  run(world, 0.4, { ...still, x: 1 });
  assert.ok(world.stats.tread > 0);
  world.add("shot", world.hero.x + 60, world.hero.y, { vx: -270, z: 20, owner: null, life: 1 });
  run(world, 0.5);
  assert.equal(world.stats.taken, 0);
});

test("a sharp foe cuts its neighbour, and a blunt one bruises when shoved", () => {
  const world = quiet("size-steal"), one = dummy(world, 200), two = dummy(world, 231), blunt = dummy(world, 200, 200), plain = dummy(world, 200, 300);
  changed(world, "sharpness", 2, [one]);
  assert.ok(lost(two) > 0);
  changed(world, "sharpness", -2, [blunt]);
  for (const foe of [blunt, plain]) world.push(foe, 0, 170);
  run(world, 0.1);
  assert.ok(lost(blunt) > 0 && lost(plain) === 0);
});

test("blunt foes bite softly, and sharp ones hard", () => {
  const taken = [-2, 0, 2].map((level) => {
    const world = quiet("size-steal", { unbeatable: true }), foe = dummy(world, 60);
    foe.edge = level;
    LAWS.sharpness.shape(foe, level);
    world.striker = foe;
    world.hurt(world.hero, 10, "shot");
    return world.stats.taken;
  });
  assert.ok(taken[0] < taken[1] * 0.5 && taken[2] > taken[1], taken.join());
});

test("hurting a loud foe shakes the ones near it", () => {
  const world = quiet("size-steal"), loud = dummy(world, 200), near = dummy(world, 280);
  changed(world, "loudness", 2, [loud]);
  world.hurt(loud, 5, "hit");
  assert.ok(lost(near) > 0 && world.stats.boom > 0);
});

test("foes go for whatever is loud, forget you when quiet, and don't notice a quiet hero", () => {
  const world = quiet("size-steal"), [foe, other] = [dummy(world, 300), dummy(world, 400)];
  assert.equal(world.targetOf(foe), world.hero);
  changed(world, "loudness", 2, [other]);
  assert.equal(world.targetOf(foe), other);
  changed(world, "loudness", -2, [foe]);
  assert.equal(world.targetOf(foe), null);
  world.restore(foe, "loudness");
  world.restore(other, "loudness");
  changed(world, "loudness", -2, [world.hero]);
  assert.equal(world.targetOf(foe), null);
  Object.assign(foe, { x: world.hero.x + 40 });
  assert.equal(world.targetOf(foe), world.hero);
});

test("Distance: low close up, high far off, and a dash turns it around", () => {
  const world = quiet("size-distance"), foe = dummy(world, 80);
  world.hero.bend.hit(world, world.hero, [foe]);
  run(world, 0.1);
  assert.ok(world.level(foe, "size") < -1.5);
  foe.x = world.hero.x + 300;
  run(world, 0.1);
  assert.ok(world.level(foe, "size") > 1.5);
  world.hero.bend.dashed(world, world.hero);
  run(world, 0.1);
  assert.ok(world.level(foe, "size") < -1.5);
});

test("Anchor counts from where I dashed, and Everyone needs no hit", () => {
  const anchored = quiet("size-distance-cone-none-rush-anchor"), foe = dummy(anchored, 80);
  anchored.hero.bend.hit(anchored, anchored.hero, [foe]);
  anchored.hero.x -= 300;
  run(anchored, 0.1);
  assert.ok(anchored.level(foe, "size") < -1.5);
  const crowded = quiet("size-distance-cone-none-rush-crowd"), near = dummy(crowded, 80), far = dummy(crowded, 300);
  run(crowded, 0.1);
  assert.ok(crowded.level(near, "size") < -1.5 && crowded.level(far, "size") > 1.5);
});

test("Contrast sets one against its neighbours, and a dash swaps them", () => {
  const world = quiet("height-contrast"), one = dummy(world, 80), two = dummy(world, 170), far = dummy(world, 500);
  world.hero.bend.hit(world, world.hero, [one], one);
  assert.deepEqual([one, two, far].map((foe) => world.level(foe, "height")), [2, -2, 0]);
  world.hero.bend.dashed(world, world.hero);
  assert.deepEqual([one, two, far].map((foe) => world.level(foe, "height")), [-2, 2, 0]);
});

test("Idol changes whoever comes near later, and Odd one out makes it me", () => {
  const idol = quiet("height-contrast-cone-none-rush-idol"), one = dummy(idol, 80), late = dummy(idol, 500);
  idol.hero.bend.hit(idol, idol.hero, [one], one);
  run(idol, 6);
  late.x = one.x + 90;
  run(idol, 0.1);
  assert.deepEqual([one, late].map((foe) => idol.level(foe, "height")), [2, -2]);
  const odd = quiet("height-contrast-cone-none-rush-odd"), foe = dummy(odd, 80);
  odd.hero.bend.hit(odd, odd.hero, [foe], foe);
  assert.deepEqual([odd.hero, foe].map((body) => odd.level(body, "height")), [2, -2]);
});

test("Orbit's stone changes what it sweeps, and leaves with its power or its player", () => {
  const world = quiet("height-orbit"), foe = dummy(world, 95);
  run(world, 1.8);
  assert.equal(world.level(foe, "height"), -2);
  const friend = world.addPlayer(findPower("size-orbit"));
  run(world, 0.1);
  assert.equal(world.bodies.filter(({ kind }) => kind === "stone").length, 2);
  world.setPower(world.hero, findPower("height-steal"));
  assert.equal(world.bodies.filter(({ kind }) => kind === "stone").length, 1);
  world.dropPlayer(friend);
  run(world, 0.1);
  assert.equal(world.bodies.filter(({ kind }) => kind === "stone").length, 0);
});

test("a stone never hurts or moves a friend", () => {
  for (const law of Object.keys(LAWS)) {
    const world = quiet(`${law}-orbit`), friend = world.addPlayer(findPower("size-steal"));
    Object.assign(friend, { x: world.hero.x + 95, y: world.hero.y });
    run(world, 3);
    assert.equal(friend.hp, 100, law);
    if (law !== "pull") assert.ok(Math.abs(friend.x - world.hero.x - 95) < 5, law);
  }
});

test("Two stones are opposites, and Sling throws the stone far ahead", () => {
  const pair = quiet("size-orbit-cone-none-rush-pair");
  run(pair, 0.2);
  assert.deepEqual(pair.hero.stones.map((stone) => pair.level(stone, "size")), [2, -2]);
  const sling = quiet("size-orbit-cone-none-rush-sling"), foe = dummy(sling, 330);
  press(sling, "dash", 0.7);
  assert.equal(sling.level(foe, "size"), -2);
});

test("Stride builds while walking, sinks while standing, and a hit hands it over", () => {
  const world = quiet("size-stride");
  run(world, 1.5, { ...still, x: 0.01 });
  assert.equal(world.hero.run, 2);
  const foe = dummy(world, 80);
  world.hero.bend.hit(world, world.hero, [foe]);
  assert.equal(world.level(foe, "size"), 2);
  assert.equal(world.hero.run, -2);
  world.hero.run = 0;
  run(world, 1.5);
  assert.equal(world.hero.run, -2);
});

test("Brush past needs no hit, and Stand firm builds by standing", () => {
  const brush = quiet("height-stride-cone-none-rush-brush"), foe = dummy(brush, 150, 40);
  brush.hero.run = 2;
  run(brush, 0.6, { ...still, x: 1 });
  assert.ok(brush.level(foe, "height") > 1.5);
  const stand = quiet("height-stride-cone-none-rush-stand");
  run(stand, 1.2);
  assert.equal(stand.hero.run, 2);
});

test("each new shape reaches a different place", () => {
  const spots = { touching: [35, 0], near: [90, 0], wide: [85, 150], behind: [-140, 0], distant: [270, 0] };
  const reached = (shape) => {
    const world = quiet(`size-store-${shape}`), foes = Object.entries(spots).map(([name, [x, y]]) => ({ name, foe: dummy(world, x, y) }));
    for (const { foe } of foes) foe.mass = 1e6;
    const { hero } = world, area = world.areaOf(hero, 0, 100);
    return foes.filter(({ foe }) => (area.steps ?? [area]).some((step) => covers(step, foe))).map(({ name }) => name);
  };
  assert.deepEqual(reached("halo"), ["near", "wide", "behind"]);
  assert.deepEqual(reached("wall"), ["near", "wide"]);
  assert.deepEqual(reached("wave"), ["touching", "near", "distant"]);
  assert.deepEqual(reached("loop"), ["touching", "near", "distant"]);
});

test("a wave reaches near foes first, and strikes each only once", () => {
  const world = quiet("size-store-wave"), near = dummy(world, 60), far = dummy(world, 260);
  press(world, "hit", 0.05);
  assert.ok(lost(near) > 0 && lost(far) === 0);
  run(world, 0.6);
  assert.equal(world.hero.marked.get(near), 1);
  assert.equal(world.hero.marked.get(far), 1);
});

test("a mastered loop strikes twice", () => {
  const world = quiet("size-store-loop"), foe = dummy(world, 90);
  world.mastered = (part) => part === "shape";
  press(world, "hit", 1.4);
  assert.equal(world.hero.marked.get(foe), 2);
});

test("Stillness goes off once each time I stop", () => {
  const id = "size-steal-ring-still";
  assert.equal(reactionsAfter(id, (world) => run(world, 3)), 0);
  assert.equal(reactionsAfter(id, (world) => { run(world, 0.5, { ...still, x: 1 }); run(world, 3); }), 1);
});

test("Landing goes off when a dash ends, for every movement", () => {
  for (const movement of Object.keys(MOVEMENTS)) assert.equal(reactionsAfter(`size-steal-ring-landing-${movement}`, (world) => press(world, "dash", 2)), 1, movement);
});

test("Crowd needs three foes close by", () => {
  const with_ = (many) => reactionsAfter("size-store-ring-crowd", (world) => {
    for (let i = 0; i < many; i++) dummy(world, 70, -50 + i * 50);
    run(world, 0.5);
  });
  assert.deepEqual([2, 3].map(with_), [0, 1]);
});

test("Dodge goes off only when a strike misses me and I moved", () => {
  const strikes = (moves, isHurt) => reactionsAfter("size-steal-ring-dodge", (world) => {
    const foe = world.add("hound", world.hero.x + 80, world.hero.y, { windupLeft: 0.2, restsUntil: 0 });
    for (let i = 0; i < 80; i++) {
      world.step(1 / 60, moves && i < 30 ? { ...still, x: -1 } : still);
      if (i === 15 && isHurt) world.hurt(world.hero, 5, "shot");
      foe.hp = 28;
    }
  }, { unbeatable: true });
  assert.equal(strikes(true, false), 1);
  assert.equal(strikes(true, true), 0);
  assert.equal(strikes(false, false), 0);
});

test("a dive can't be touched, comes up where I aimed and throws foes up", () => {
  const world = quiet("size-store-cone-none-dive"), foe = dummy(world, 250);
  world.step(1 / 60, { ...still, distance: 250, dash: true });
  run(world, 0.2);
  assert.ok(world.hero.ghost && world.hero.buried);
  const from = foe.x - 250;
  let highest = 0;
  for (let i = 0; i < 40; i++) { world.step(1 / 60, still); highest = Math.max(highest, foe.z); }
  assert.ok(highest > 40 && !world.hero.ghost && Math.abs(world.hero.x - from - 250) < 40, `${highest} ${world.hero.x - from}`);
});

test("a whirl swings foes from behind me to where I aimed", () => {
  const world = quiet("size-store-cone-none-whirl"), foe = dummy(world, -55);
  press(world, "dash", 1.4);
  assert.ok(foe.x > world.hero.x + 100, foe.x - world.hero.x);
});

test("a ricochet goes on from foe to foe", () => {
  const world = quiet("size-store-cone-none-ricochet"), foes = [[120, 0], [180, 170], [20, 230]].map(([x, y]) => dummy(world, x, y));
  press(world, "dash", 1.5);
  assert.ok(foes.every((foe) => lost(foe) > 0), foes.map(lost).join());
});

test("changing power in the middle of any dash leaves nothing behind", () => {
  for (const from of Object.keys(MOVEMENTS)) {
    const world = quiet(`size-orbit-cone-none-${from}`);
    dummy(world, 60);
    press(world, "dash", 0.1);
    world.setPower(world.hero, findPower("size-steal"));
    run(world, 1);
    assert.ok(!world.hero.ghost && !world.hero.buried && !world.hero.dashing && world.bodies.every(({ kind }) => kind !== "stone"), from);
  }
});

test("four different new powers share one fight without a broken number", () => {
  const random = makeRandom(8), powers = samplePowers({ random });
  for (let i = 0; i + 4 <= powers.length; i += 4) {
    const world = new World(powers[i], { random: makeRandom(i + 1), unbeatable: true });
    for (const power of powers.slice(i + 1, i + 4)) world.addPlayer(power);
    for (let frame = 0; frame < 15 * 60; frame++) {
      for (const hero of world.players) hero.input = playBot(world, hero);
      world.step(1 / 60);
    }
    for (const body of world.bodies) assert.ok([body.x, body.y, body.z, body.r, body.mass, body.vx, body.vy].every(Number.isFinite), powers.slice(i, i + 4).map(({ id }) => id).join(" "));
  }
});
