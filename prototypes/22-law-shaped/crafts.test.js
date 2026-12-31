const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const still = { x: 0, y: 0, aim: 0, distance: 100 };
const power = () => findPower("weight-steal-cone-none-rush");
const run = (world, seconds, input = still) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60, input); };
const only = (world, kind) => world.bodies.filter((body) => body.kind === kind && !body.gone);
const made = Object.keys(THINGS).filter((kind) => THINGS[kind].made && CRAFTS[kind]);
const OPEN = { x: 3900, y: 5200 };

function emptyAt({ x, y }) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(power(), { random: makeRandom(5) });
  MAP.things = things;
  Object.assign(world.hero, { x, y });
  world.lookRound();
  teachAll(world.hero);
  return world;
}

const workshops = (world) => Object.keys(WORKSHOPS).forEach((kind, i) => world.add(kind, world.hero.x + 90 + (i % 4) * 20, world.hero.y - 90 + i * 20));
const meadow = () => emptyAt(OPEN);
const water = (() => {
  for (const [x, y] of MAP.river.points) {
    const wide = [[0, 0], [150, 0], [-150, 0], [0, 150], [0, -150]];
    if (x > 300 && y > 300 && wide.every(([dx, dy]) => MAP.isWater(x + dx, y + dy))) return { x, y };
  }
  return null;
})();
const act = (world, action) => CRAFTING.act(world, world.hero, action);
const rich = (world) => { world.hero.pack = Object.fromEntries(CRAFT_GOODS.map((item) => [item, 999])); };
const reloaded = (world) => new Valley(power(), { random: makeRandom(1), save: JSON.parse(JSON.stringify(world.save())) });

test("the table is whole and speaks only of real things", () => {
  assert.ok(MAP.regionAt(OPEN.x, OPEN.y) !== "home" && water);
  for (const [id, { name, group, cost, near, makes, text }] of Object.entries(CRAFTS)) {
    assert.ok(name && text && ["build", "handy", "food", "looks", "refine"].includes(group), id);
    assert.ok(Object.keys(cost).every((item) => CRAFT_GOODS.includes(item)));
    assert.ok(near === undefined || THINGS[near].made);
    if (makes.thing) assert.ok(THINGS[makes.thing].made && KINDS[makes.thing].made && makes.thing === id);
  }
});

test("a first tree pays for a bench, and everything can be made and placed", () => {
  const world = meadow();
  world.hero.pack = { wood: 8 };
  assert.equal(act(world, { do: "make", id: "cart" }).ok, false);
  assert.ok(act(world, { do: "make", id: "bench" }).ok);
  assert.equal(world.hero.pack.wood, 2);
  assert.ok(act(world, { do: "hold", id: "bench" }).ok);
  run(world, 0.1);
  const { x, y, angle, ok, why } = world.hero.placing;
  assert.ok(ok, why);
  assert.ok(act(world, { do: "place", x, y, angle }).ok);
  assert.equal(world.hero.holding, null);
  world.add("campfire", world.hero.x, world.hero.y + 60);
  workshops(world);
  rich(world);
  for (const id of Object.keys(CRAFTS)) {
    const { from } = CRAFTS[id];
    if (from && !craftBases(craftStock(world.hero), from).length) assert.ok(act(world, { do: "make", id: from, way: "high" }).ok, from);
    assert.ok(act(world, { do: "make", id, way: "high" }).ok, id);
  }
  assert.ok(act(world, { do: "make", id: "scarf" }).ok);
  assert.equal(act(world, { do: "make", id: "scarf" }).ok, false);
  assert.equal(world.hero.looks.back, "scarf");
  act(world, { do: "wear", id: "scarf" });
  assert.equal(world.hero.looks.back, null);
});

test("costs use the pack first, then the stores only when home", () => {
  const world = emptyAt({ x: 2900, y: 6000 });
  world.hero.stores = { wood: 5 };
  world.hero.pack = { wood: 2 };
  assert.ok(act(world, { do: "make", id: "bench" }).ok);
  assert.deepEqual([world.hero.stores.wood, world.hero.pack.wood], [1, undefined]);
  const away = meadow();
  away.hero.stores = { wood: 50 };
  assert.deepEqual(CRAFTING.check(away, away.hero, "bench").lacks, { wood: 6 });
});

test("nonsense from another browser changes nothing", () => {
  const world = meadow();
  world.hero.kit = { fence: 1 };
  act(world, { do: "hold", id: "fence" });
  const before = JSON.stringify([world.hero.kit, world.hero.pack, world.hero.looks, world.bodies.length]);
  const { x, y } = world.hero;
  const bad = [null, 3, "make", {}, [], { do: "constructor" }, { do: "__proto__" }, { do: "make", id: "toString" }, { do: "make", id: ["bench"] }, { do: "hold", id: "stew" }, { do: "eat", id: "fence" },
    { do: "wear", id: "hasOwnProperty" }, { do: "place" }, { do: "place", x: NaN, y, angle: 0 }, { do: "place", x: x + 60, y, angle: Infinity }, { do: "place", x: x + 400, y, angle: 0 }, { do: "place", x, y, angle: 0 },
    { do: "place", x: "3", y, angle: 0 }, Object.create({ do: "make", id: "bench" })];
  for (const action of bad) assert.equal(act(world, action).ok, false, JSON.stringify(action));
  assert.equal(JSON.stringify([world.hero.kit, world.hero.pack, world.hero.looks, world.bodies.length]), before);
});

test("nothing is placed in water, houses, walls or on others, and areas fill up", () => {
  const world = emptyAt(water);
  Object.assign(world.hero, { kit: { fence: 99, raft: 1 }, holding: "fence" });
  assert.equal(act(world, { do: "place", x: water.x + 60, y: water.y, angle: 0 }).ok, false);
  world.hero.holding = "raft";
  assert.ok(act(world, { do: "place", x: water.x + 60, y: water.y, angle: 0 }).ok);
  const land = meadow();
  Object.assign(land.hero, { kit: { fence: 99 }, holding: "fence" });
  const spot = { do: "place", x: OPEN.x + 80, y: OPEN.y, angle: 0 };
  assert.ok(act(land, spot).ok);
  assert.equal(act(land, spot).ok, false);
  for (let i = 0; i < 45; i++) land.add("fence", OPEN.x - 200 + (i % 9) * 50, OPEN.y - 350 + Math.floor(i / 9) * 50);
  assert.match(act(land, { ...spot, x: OPEN.x, y: OPEN.y + 90 }).why, /enough/);
});

test("a bouncier springboard throws higher, and landing hurts nobody", () => {
  const thrown = (law, target, kind) => {
    const world = meadow(), board = world.add("springboard", OPEN.x + 60, OPEN.y);
    const foe = world.add("hound", OPEN.x + 230, OPEN.y + 40, { hp: 500, maxHp: 500 });
    foe.walkSpeed = 0;
    foe.restsUntil = Infinity;
    if (law) world.change(board, law, target, 9);
    const body = kind ? world.add(kind, OPEN.x + 25, OPEN.y, { vx: 200 }) : world.hero;
    let top = 0;
    for (let i = 0; i < 240; i++) {
      world.step(1 / 60, kind ? still : { ...still, x: i < 60 ? 1 : 0 });
      top = Math.max(top, body.z);
    }
    assert.equal(world.hero.hp, world.hero.maxHp);
    assert.equal(foe.hp, 500, `${law} ${kind}`);
    assert.equal(body.hp, body.maxHp);
    return top;
  };
  const plain = thrown(), bouncy = thrown("bounce", 2), limp = thrown("bounce", -1);
  assert.ok(limp > 5 && plain > limp && bouncy > plain * 1.5, [limp, plain, bouncy].join());
  assert.ok(thrown("bounce", 2, "log") > 20);
});

test("a cart holds a log and pays out at home, and a light one is easier to push", () => {
  const pushed = (target) => {
    const world = meadow(), cart = world.add("cart", OPEN.x + 45, OPEN.y);
    if (target) world.change(cart, "weight", target, 9);
    assert.ok(act(world, { do: "grab" }).ok);
    run(world, 0.5);
    run(world, 2, { ...still, x: 1 });
    return cart.x;
  };
  const heavy = pushed(2), plain = pushed(), light = pushed(-2);
  assert.ok(light > plain && plain > heavy && plain > OPEN.x + 250, [heavy, plain, light].join());
  const world = meadow(), cart = world.add("cart", OPEN.x + 100, OPEN.y);
  world.add("log", OPEN.x + 60, OPEN.y, { wood: 8, vx: 60 });
  run(world, 1);
  assert.equal(cart.wood, 8);
  const again = reloaded(world);
  assert.equal(only(again, "cart")[0].wood, 8);
  Object.assign(cart, { x: 3100, y: 6000, by: world.hero });
  Object.assign(world.hero, { x: 3000, y: 6000 });
  run(world, 0.2);
  assert.deepEqual([world.hero.stores.wood, cart.wood], [8, 0]);
  assert.ok(world.hero.earned > 0);
});

test("planks and a raft keep heroes dry, and the raft follows its rider", () => {
  const walked = (kind) => {
    const world = emptyAt(water), raft = kind && world.add(kind, water.x, water.y);
    if (kind === "raft") assert.ok(act(world, { do: "grab" }).ok);
    run(world, 0.6, { ...still, y: 1 });
    return { far: world.hero.y - water.y, wades: world.hero.wades, raft };
  };
  const wet = walked(), planks = walked("planks"), raft = walked("raft");
  assert.ok(wet.wades && !raft.wades && raft.far > wet.far * 1.5 && planks.far > wet.far);
  assert.ok(raft.raft.y > water.y + 40);
});

test("a sprinkler quickens crops, a big one reaches further, and both work asleep", () => {
  const world = meadow(), sprinkler = world.add("sprinkler", OPEN.x + 60, OPEN.y);
  const near = world.add("crop", OPEN.x + 160, OPEN.y, { ripe: 0 }), far = world.add("crop", OPEN.x + 285, OPEN.y, { ripe: 0 });
  run(world, 10);
  assert.ok(near.ripe > far.ripe * 2);
  world.change(sprinkler, "size", 2, 30);
  const before = far.ripe;
  run(world, 10);
  assert.ok(far.ripe > before * 2.5);
  THINGS.sprinkler.wake(world, sprinkler, 120);
  run(world, 1);
  assert.equal(near.ripe, 1);
});

test("a fish trap fills awake or asleep, quicker when quick", () => {
  const caught = (law) => {
    const world = emptyAt({ x: water.x, y: water.y + 140 }), trap = world.add("fishtrap", water.x, water.y);
    if (law) world.change(trap, "speed", 2, 99);
    for (let i = 0; i < 60 * 40; i++) world.step(1 / 60, still);
    return { world, trap };
  };
  const plain = caught(), quick = caught(true);
  assert.ok((quick.trap.fish ?? 0) + quick.trap.grown > (plain.trap.fish ?? 0) + plain.trap.grown);
  THINGS.fishtrap.wake(plain.world, plain.trap, 9999);
  assert.equal(plain.trap.fish, CRAFT_TRAP.holds);
  Object.assign(plain.world.hero, water);
  run(plain.world, 0.1);
  assert.equal(plain.world.hero.pack.fish, CRAFT_TRAP.holds);
});

test("a windbreak calms the gust behind it", () => {
  let x = 0, y = 0;
  for (let i = 0; i < 4000 && !x; i++) {
    const at = [7500 + (i % 80) * 50, 300 + Math.floor(i / 80) * 50];
    if ([[0, 0], [200, 0], [-200, 0], [0, 200]].every(([dx, dy]) => MAP.isRidge(at[0] + dx, at[1] + dy) && !MAP.isWall(at[0] + dx, at[1] + dy))) [x, y] = at;
  }
  const blown = (isSheltered) => {
    const world = emptyAt({ x, y });
    world.hero.foesMetAt = { x, y };
    world.hero.foesSeenAt = Infinity;
    if (isSheltered) world.add("windbreak", x - 60, y);
    world.gust = { angle: 0, strength: 1, from: world.time, until: world.time + 1 };
    run(world, 0.9);
    return world.hero.x - x;
  };
  assert.ok(blown(false) > 3 && blown(true) < blown(false) * 0.3, [blown(false), blown(true)].join());
});

test("a louder scarecrow keeps fish further off", () => {
  const fled = (noise) => {
    const world = emptyAt({ x: water.x, y: water.y + 600 }), figure = world.add("scarecrow", water.x, water.y);
    if (noise) world.change(figure, "loudness", noise, 99);
    const fish = world.add("fish", water.x + 40, water.y);
    run(world, 1.5);
    return gap(fish, figure);
  };
  assert.ok(fled(1) > fled(0) && fled(0) > fled(-1), [fled(1), fled(0), fled(-1)].join());
});

test("food mends only in peace and never past full, and bread quickens only the walk", () => {
  const world = meadow(), { hero } = world;
  Object.assign(hero, { kit: { stew: 1, trailBread: 1 }, hp: 30, hurtAt: world.time });
  assert.ok(act(world, { do: "eat", id: "stew" }).ok);
  run(world, 2);
  assert.equal(Math.round(hero.hp), 30);
  run(world, 60);
  assert.ok(hero.hp <= hero.maxHp && hero.hp > 80);
  assert.ok(act(world, { do: "eat", id: "trailBread" }).ok);
  run(world, 0.1);
  assert.ok(hero.walkSpeed > 225);
  const foe = world.add("hound", hero.x + 300, hero.y);
  run(world, 0.1);
  assert.equal(hero.walkSpeed, 225);
  foe.gone = true;
  run(world, 121);
  assert.equal(hero.walkSpeed, 225);
});

test("made things survive saving, sleep and rest, and can be taken", () => {
  const world = meadow();
  made.forEach((kind, i) => world.add(kind, OPEN.x + 150 + (i % 8) * 130, OPEN.y - 200 + Math.floor(i / 8) * 140, { angle: 1 }));
  run(world, 1);
  for (const body of world.bodies.filter((one) => one.made)) assert.ok(world.isResting(body), body.kind);
  const again = reloaded(world);
  for (const kind of made) assert.equal(only(again, kind)[0]?.angle, 1, kind);
  Object.assign(world.hero, { x: OPEN.x - 2500, y: OPEN.y });
  run(world, 0.5);
  assert.equal(world.bodies.filter((body) => body.made && CRAFTS[body.kind]).length, 0);
  Object.assign(world.hero, OPEN);
  run(world, 0.5);
  assert.equal(world.bodies.filter((body) => body.made && CRAFTS[body.kind]).length, made.length);
  const other = meadow();
  other.add("fence", OPEN.x + 50, OPEN.y);
  assert.ok(act(other, { do: "take" }).ok);
  assert.equal(other.hero.kit.fence, 1);
});

test("no power breaks a made thing", () => {
  const tries = [...Object.keys(BENDS).map((bend) => `weight-${bend}-cone-none-rush`), ...Object.keys(LAWS).map((law) => `${law}-steal-cone-none-rush`), ...Object.keys(SHAPES).map((shape) => `weight-orbit-${shape}-none-rush`), ...Object.keys(MOVEMENTS).map((movement) => `weight-orbit-cone-none-${movement}`)];
  for (const id of tries) {
    const world = meadow(), bench = world.add("bench", OPEN.x + 60, OPEN.y), fence = world.add("fence", OPEN.x + 20, OPEN.y + 60), cart = world.add("cart", OPEN.x + 40, OPEN.y - 60);
    world.setPower(world.hero, findPower(id));
    for (let i = 0; i < 480; i++) world.step(1 / 60, { ...still, x: Math.sin(i / 20), hit: true, dash: i % 60 === 0 });
    for (const body of [bench, fence, cart]) assert.ok(!body.gone && body.hp === body.maxHp, `${id} hurt the ${body.kind}`);
  }
});

test("every law on every made kind keeps numbers whole", () => {
  for (const law of Object.keys(LAWS)) for (const target of [-2, 2]) {
    const world = emptyAt(OPEN);
    const bodies = made.map((kind, i) => world.add(kind, OPEN.x - 200 + (i % 4) * 120, OPEN.y - 120 + Math.floor(i / 4) * 120));
    world.add("log", OPEN.x + 20, OPEN.y + 30, { vx: 120 });
    for (const body of bodies) world.change(body, law, target, 1);
    run(world, 0.7, { ...still, x: 1, y: 0.3, hit: true });
    run(world, 0.8, { ...still, x: -1, dash: true });
    for (const body of world.bodies) for (const [key, value] of Object.entries(body)) if (typeof value === "number" && !["hp", "maxHp"].includes(key)) assert.ok(Number.isFinite(value), `${law} ${body.kind} ${key}`);
    assert.ok(Number.isFinite(world.hero.hp));
  }
});

test("a hero fenced in can always get out, and crafted things leave strength alone", () => {
  const world = meadow(), { hero } = world;
  for (let i = 0; i < 8; i++) world.add("fence", OPEN.x + Math.cos(i * 0.785) * 56, OPEN.y + Math.sin(i * 0.785) * 56);
  for (let i = 0; i < 3; i++) assert.ok(act(world, { do: "take" }).ok);
  const strength = () => [hero.maxHp, hero.limit, hero.mass, hero.bite, hero.scale, hero.earned, world.mightOf(hero)];
  const before = strength();
  world.add("campfire", OPEN.x, OPEN.y + 150);
  workshops(world);
  rich(world);
  for (const id of Object.keys(CRAFTS)) {
    const { from } = CRAFTS[id];
    if (from && !craftBases(craftStock(world.hero), from).length) assert.ok(act(world, { do: "make", id: from, way: "high" }).ok, from);
    assert.ok(act(world, { do: "make", id, way: "high" }).ok, id);
  }
  hero.hp = 50;
  for (const id of Object.keys(CRAFT_MEALS)) act(world, { do: "eat", id });
  Object.assign(hero, { kit: {}, ate: null, crumbs: null });
  world.wakes = [];
  run(world, 1);
  assert.deepEqual(strength(), before);
});

test("a full camp at rest costs next to nothing", () => {
  const world = meadow();
  for (let i = 0; i < 40; i++) world.add(made[i % made.length], OPEN.x - 400 + (i % 8) * 125, OPEN.y - 300 + Math.floor(i / 8) * 125);
  run(world, 1);
  const from = performance.now();
  run(world, 10);
  assert.ok((performance.now() - from) / 600 < 1);
});

test("a cart loads what it is pushed into at once, whether or not the thing is moving", () => {
  for (const [thing, extra, item, count] of [["log", { wood: 8 }, "wood", 8], ["chunk", { item: "stone", count: 2, age: 9 }, "stone", 2]]) {
    const world = meadow(), cart = world.add("cart", OPEN.x + 45, OPEN.y), goods = world.add(thing, OPEN.x + 200, OPEN.y + 15, extra);
    for (let i = 0; i < 180 && !goods.gone; i++) world.step(1 / 60, { ...still, x: 1 });
    assert.ok(goods.gone && cart[item] === count, `${thing} was not loaded`);
  }
});

test("a pushed cart stays in front through every turn, and stops when its pusher does", () => {
  for (const slowness of [0, -2]) {
    const world = meadow(), cart = world.add("cart", OPEN.x + 45, OPEN.y);
    if (slowness) world.change(cart, "speed", slowness, 9);
    assert.ok(act(world, { do: "grab" }).ok);
    let far = 0, lead = 1;
    for (let i = 0; i < 360; i++) {
      const way = Math.sin(i / 60) * 1.2;
      world.step(1 / 60, { ...still, x: Math.cos(way), y: Math.sin(way) });
      if (i > 30) [far, lead] = [Math.max(far, gap(cart, world.hero)), Math.min(lead, Math.cos(angleTo(world.hero, cart) - way))];
    }
    assert.ok(far < 80 && lead > 0.6, `it got ${far} away and ${lead} ahead`);
    const at = { x: cart.x, y: cart.y };
    run(world, 1.5);
    assert.ok(gap(cart, at) < 60, `it rolled on ${gap(cart, at)}`);
  }
});

test("a cart is held only between grabbing and letting go", () => {
  const world = meadow(), cart = world.add("cart", OPEN.x + 45, OPEN.y);
  assert.equal(act(world, { do: "grab" }).why, "Got it");
  run(world, 1, { ...still, x: -1 });
  assert.ok(cart.puller === world.hero.id && cart.x < world.hero.x, "it swings to wherever I head");
  assert.equal(act(world, { do: "grab" }).why, "Let go");
  const at = { x: cart.x, y: cart.y };
  run(world, 1.5, { ...still, x: 1 });
  assert.ok(cart.puller === null && gap(cart, at) < 60);
  assert.equal(act(world, { do: "grab" }).ok, false);
});

test("picking up a loaded cart tips the logs out, neither lost nor doubled", () => {
  const world = meadow(), cart = world.add("cart", OPEN.x + 60, OPEN.y, { wood: 24, logged: 16, stone: 3 });
  assert.ok(act(world, { do: "take" }).ok);
  assert.ok(cart.gone);
  assert.equal(only(world, "log").reduce((sum, { wood }) => sum + wood, 0), 16);
  assert.deepEqual([world.hero.pack.wood, world.hero.pack.stone, world.hero.kit.cart], [8, 3, 1]);
});

test("a raft outpaces walking, and its speed ends with the ride", () => {
  const world = emptyAt(water), { hero } = world;
  world.add("raft", water.x, water.y);
  assert.ok(act(world, { do: "grab" }).ok);
  run(world, 0.4, { ...still, y: 1 });
  assert.ok(hero.walkSpeed > KINDS.hero.walkSpeed);
  Object.assign(hero, OPEN);
  run(world, 0.2);
  assert.equal(hero.walkSpeed, KINDS.hero.walkSpeed);
});

test("fish chased into a trap teach as much as fish caught by hand, and fish it fills with alone teach nothing", () => {
  const earned = (extra) => {
    const world = emptyAt({ x: water.x, y: water.y + 5 }), trap = world.add("fishtrap", water.x, water.y, extra);
    run(world, 0.1);
    assert.equal(world.hero.pack.fish, 3);
    assert.equal(trap.fish, 0);
    return world.hero.earned;
  };
  assert.equal(earned({ fish: 3 }), 0);
  assert.ok(earned({ fish: 3, netted: 2 }) > 0);
});

test("fences line up end to end, and a blocked spot slides to a free one beside it", () => {
  const world = meadow(), { hero } = world, first = world.add("fence", OPEN.x + 90, OPEN.y, { angle: Math.PI / 2 });
  Object.assign(hero, { kit: { fence: 5 }, holding: "fence" });
  const spot = CRAFTING.spot(world, hero, { aim: 0.45, distance: 105 });
  assert.ok(spot.ok, spot.why);
  assert.ok(Math.abs(gap(spot, first) - 44) < 2, `joined ${gap(spot, first)} apart`);
  hero.kit = { bench: 1 };
  hero.holding = "bench";
  const bench = CRAFTING.spot(world, hero, { aim: 0, distance: 90 });
  assert.ok(bench.ok && gap(bench, first) > 40, bench.why);
  assert.ok(act(world, { do: "place", ...bench }).ok);
});

test("nothing solid blocks a ramp, and nothing at all is put where people arrive", () => {
  const near = [];
  const ramp = MAP.ramps[0];
  assert.match(craftBlocked("bench", ramp.x, ramp.y, near), /way/);
  for (const kind of made.filter((one) => !THINGS[one].floats)) assert.notEqual(craftBlocked(kind, MAP.start.x + 20, MAP.start.y, near), "", kind);
});

test("placing works in a friend's browser, which knows nothing of sleeping areas", () => {
  const world = meadow(), { hero } = world;
  Object.assign(hero, { kit: { bench: 1 }, holding: "bench" });
  world.areas = undefined;
  assert.ok(CRAFTING.spot(world, hero, { aim: 0, distance: 90 }).ok);
});

test("picking up takes the one I face", () => {
  const world = meadow(), { hero } = world, right = world.add("fence", OPEN.x + 60, OPEN.y), left = world.add("bench", OPEN.x - 60, OPEN.y);
  hero.facing = 0;
  assert.equal(CRAFTING.nearby(world, hero), right);
  hero.facing = Math.PI;
  assert.equal(CRAFTING.nearby(world, hero), left);
});

test("a hero knows where the lanterns are, near or asleep far off", () => {
  const world = meadow(), { hero } = world;
  world.add("lantern", OPEN.x + 60, OPEN.y);
  run(world, 1.1);
  assert.deepEqual(hero.lights, [{ x: OPEN.x + 60, y: OPEN.y }]);
  hero.x -= 2500;
  run(world, 1.6);
  assert.equal(only(world, "lantern").length, 0);
  assert.deepEqual(hero.lights, [{ x: OPEN.x + 60, y: OPEN.y }]);
});

test("a loud scarecrow draws foes away from me", () => {
  const spots = Array.from({ length: 9000 }, (_, i) => ({ x: 4200 + (i % 90) * 50, y: 1000 + Math.floor(i / 90) * 50 }));
  const wild = spots.find(({ x, y }) => MAP.dangerAt(x, y) >= FOE_SIGHT.safe && [[0, 0], [250, 0], [-250, 0], [0, 250], [0, -250]].every(([dx, dy]) => !MAP.isWall(x + dx, y + dy) && !MAP.isWater(x + dx, y + dy)));
  const world = emptyAt(wild), crow = world.add("scarecrow", wild.x + 160, wild.y), hound = world.add("hound", wild.x + 260, wild.y);
  assert.equal(foeTarget(world, hound), world.hero);
  world.change(crow, "loudness", 2, 9);
  run(world, 0.1);
  assert.equal(foeTarget(world, hound), crow);
});

test("no order of actions, repeated or mangled, makes or loses a single thing", () => {
  const kinds = Object.keys(CRAFTS).filter((id) => CRAFTS[id].makes.thing);
  for (let seed = 1; seed <= 12; seed++) {
    const world = emptyAt(seed % 3 ? OPEN : water), { hero } = world, random = makeRandom(seed), pick = (list) => list[Math.floor(random() * list.length)];
    rich(world);
    let last = null;
    const goods = () => {
      const sum = {};
      const add = (list, share = 1) => { for (const item of CRAFT_GOODS) sum[item] = (sum[item] ?? 0) + craftCount(list, item) * share; };
      const paid = (id, count) => {
        add(CRAFTS[id].cost, count);
        if (CRAFTS[id].from) paid(CRAFTS[id].from, count);
      };
      add(hero.pack);
      add(hero.stores);
      for (const [id, count] of Object.entries(hero.kit)) paid(itemKind(id), count);
      for (const id of Object.keys(hero.looks?.owned ?? {})) paid(id, 1);
      for (const body of world.bodies) if (body.made && CRAFTS[body.kind] && !body.gone) paid(body.kind, 1);
      return CRAFT_GOODS.map((item) => sum[item]);
    };
    for (let i = 0; i < 250; i++) {
      const id = pick([...Object.keys(CRAFTS).filter((one) => !CRAFTS[one].makes.goods), null, undefined, "", "constructor", 7]), junk = pick([NaN, Infinity, "5", null, undefined, {}, -1e9]);
      const spot = CRAFTING.spot(world, hero, { aim: random() * 7, distance: random() * 300 });
      const action = pick([
        { do: "make", id }, { do: "make", id: pick(kinds) }, { do: "hold", id }, { do: "hold", id: pick(Object.keys(hero.kit).concat(null)) }, { do: "wear", id }, { do: "take" }, last,
        { do: "place", ...spot }, { do: "place", ...spot }, { do: "place", x: junk, y: hero.y, angle: junk }, { do: junk, id },
      ]);
      const before = goods(), kitBefore = JSON.stringify(hero.kit), answer = act(world, action);
      assert.deepEqual(goods(), before, `${seed}: ${JSON.stringify(action)}`);
      if (!answer.ok) assert.equal(JSON.stringify(hero.kit), kitBefore);
      assert.ok(Object.entries(hero.kit).every(([one, count]) => CRAFTS[itemKind(one)] && Number.isInteger(count) && count > 0));
      last = action;
    }
  }
});

test("a carted log pays once, the same as one brought home by hand, and a netted fish pays as a fish", () => {
  const home = { x: 3000, y: 6100 }, paid = (bring) => {
    const world = emptyAt(home), { hero } = world;
    bring(world, hero);
    run(world, 2);
    assert.equal(only(world, "log").length, 0);
    return { earned: hero.earned, wood: (hero.stores.wood ?? 0) + (hero.pack.wood ?? 0) };
  };
  const byHand = paid((world, hero) => world.add("log", home.x + 90, home.y, { wood: LOG_WOOD, by: hero, vx: 40 }));
  const carted = paid((world, hero) => {
    const cart = world.add("cart", OPEN.x, OPEN.y, { by: hero });
    world.add("log", OPEN.x + 20, OPEN.y, { wood: LOG_WOOD, by: hero });
    Object.assign(hero, OPEN);
    run(world, 0.3);
    assert.equal(cart.wood, LOG_WOOD);
    Object.assign(hero, home);
    Object.assign(cart, { x: home.x + 90, y: home.y });
  });
  assert.ok(byHand.earned > 0);
  assert.deepEqual(carted, byHand);
  const world = emptyAt({ x: water.x, y: water.y + 5 });
  world.hero.firsts = { fish: true, [`at ${MAP.regionAt(water.x, water.y)}`]: true };
  run(world, 0.1);
  const before = world.hero.earned;
  world.add("fishtrap", water.x, water.y, { fish: 1, netted: 1 });
  run(world, 0.1);
  assert.equal(+(world.hero.earned - before).toFixed(6), GROW_PAYS.fish);
});
