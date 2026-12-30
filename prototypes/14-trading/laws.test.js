const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const SPOT = { x: 7000, y: 5200 };
const still = { x: 0, y: 0, aim: 0, distance: 70 };
const seconds = (world, many, input = still) => { for (let i = 0; i < many * 60; i++) world.step(1 / 60, input); };

function clearing(law = "weight", options = {}) {
  const power = `${law}-store-cone-struck-rush`;
  const save = { at: Date.now(), time: 0, stores: {}, things: [], hero: { power, ...SPOT, own: { pack: {}, earned: 0, skills: {} } }, ...options };
  const world = new Valley(findPower(power), { random: makeRandom(3), save });
  world.foesNextAt = Infinity;
  return world;
}
const beside = (world, kind, away = 70, extra = {}) => world.add(kind, SPOT.x + away, SPOT.y, extra);
const turn = (world, body, law, level) => {
  world.change(body, law, level, 60);
  body.dials[law].level = level;
  world.shape(body);
};
function harmOf(law, onThing, onHero, kind = "tree") {
  const world = clearing(law), thing = beside(world, kind);
  if (onThing) turn(world, thing, law, onThing);
  if (onHero) turn(world, world.hero, law, onHero);
  const before = thing.hp;
  world.hit(world.hero, 0, 70);
  return before - thing.hp;
}
function shoveOf(law, onThing, onHero, kind = "log") {
  const world = clearing(law), thing = beside(world, kind);
  if (onThing) turn(world, thing, law, onThing);
  if (onHero) turn(world, world.hero, law, onHero);
  world.hit(world.hero, 0, 70);
  return thing.vx;
}
const plain = harmOf("weight", 0, 0);

test("a light thing can still be hit, however high it floats", () => {
  for (const level of [-0.8, -1.4]) {
    const world = clearing(), log = beside(world, "log");
    turn(world, log, "weight", level);
    seconds(world, 2);
    const before = log.hp;
    assert.ok(log.z > 40, `floats at ${log.z}`);
    world.hit(world.hero, 0, 70);
    assert.ok(log.hp < before);
  }
});

test("a light hero floats low enough to hit, be hit, and cross water without wading", () => {
  const world = clearing(), log = beside(world, "log");
  turn(world, world.hero, "weight", -1.4);
  seconds(world, 2);
  assert.ok(world.hero.z > 15 && world.hero.z < 40, `floats at ${world.hero.z}`);
  const before = log.hp;
  world.hit(world.hero, 0, 70);
  assert.ok(log.hp < before);
});

test("floating never makes a hero slower than walking", () => {
  const walked = (level) => {
    const world = clearing();
    turn(world, world.hero, "weight", level);
    seconds(world, 1);
    const from = world.hero.x;
    seconds(world, 2, { ...still, x: -1 });
    return from - world.hero.x;
  };
  assert.ok(walked(-1) > walked(0) * 0.9);
});

test("a ghostly hero's hits land, but softly", () => {
  const harm = harmOf("solidity", 0, -1);
  assert.ok(harm > plain * 0.4 && harm < plain, `${harm}`);
  const shove = shoveOf("solidity", 0, -1), usual = shoveOf("weight", 0, 0);
  assert.ok(shove > usual * 0.4 && shove < usual, `${shove}`);
});

test("what can't give way takes more of the blow", () => {
  assert.ok(harmOf("solidity", 1, 0) > plain * 1.2);
  assert.ok(harmOf("speed", -1, 0) > plain * 1.3);
  assert.ok(harmOf("grip", 1, 0) > plain * 1.3);
  assert.ok(harmOf("height", -1, 0) > plain * 1.3);
  assert.ok(harmOf("bounce", -1, 0) > plain * 1.3);
  assert.ok(harmOf("bounce", 0, -1) > plain * 1.3);
});

test("bouncy and blunt heroes shove harder", () => {
  const usual = shoveOf("weight", 0, 0);
  assert.ok(shoveOf("bounce", 0, 1) > usual * 1.3);
  assert.ok(shoveOf("sharpness", 0, -1) > usual * 1.3);
});

test("a blow bruises anything blunt, even a heavy boulder or a rooted tree", () => {
  for (const kind of ["tree", "boulder", "log"]) assert.ok(harmOf("sharpness", -1, 0, kind) > plain * 1.4, kind);
});

test("each thing is shaken by one boom at a time, however many loud things surround it", () => {
  const shaken = (many) => {
    const world = clearing("loudness"), tree = beside(world, "tree", 70);
    const loud = Array.from({ length: many }, (_, i) => beside(world, "boulder", 20 + i * 25));
    for (const one of loud) turn(world, one, "loudness", 1);
    const before = tree.hp;
    for (const one of loud) world.ring(one);
    return before - tree.hp;
  };
  assert.ok(shaken(1) > 1);
  assert.equal(shaken(4), shaken(1));
});

test("a tall hero wades faster and reaches further", () => {
  const water = [];
  for (let x = 3500; x < 6500 && !water.length; x += 20) if ([-120, 0, 120].every((dx) => MAP.isWater(x + dx, 3900))) water.push(x);
  const waded = (level) => {
    const world = clearing("height");
    Object.assign(world.hero, { x: water[0], y: 3900 });
    turn(world, world.hero, "height", level);
    seconds(world, 0.4, { ...still, x: 1 });
    return world.hero.x - water[0];
  };
  assert.ok(waded(1) > waded(0) * 1.3);
  const reaches = (level) => {
    const world = clearing("height");
    turn(world, world.hero, "height", level);
    return Math.max(...world.areaOf(world.hero, 0, 70).points.map(({ x }) => x)) - SPOT.x;
  };
  assert.ok(reaches(1) > reaches(0) * 1.2);
});

test("bouncy and limp boulders crash at speeds that leave plain ones whole", () => {
  const harmed = (level) => {
    const world = clearing("bounce"), one = beside(world, "boulder", 200), other = beside(world, "boulder", 250);
    if (level) turn(world, one, "bounce", level);
    one.vx = 200;
    world.crash(one, other);
    return other.maxHp - other.hp;
  };
  assert.equal(harmed(0), 0);
  assert.ok(harmed(0.8) > 2 && harmed(-0.8) > 2);
});

test("standing beside a still boulder or tree never hurts, whatever my size or height", () => {
  for (const [law, level] of [["weight", 0], ["size", -1], ["size", 1], ["height", -1]]) for (const kind of ["boulder", "tree"]) {
    const world = clearing(law), { hero } = world;
    beside(world, kind, 20, { size: 1.4 });
    turn(world, hero, law, level);
    seconds(world, 2, { ...still, x: 1 });
    assert.ok(hero.hp >= hero.maxHp - 0.01, `${law} ${level} beside a ${kind}: ${hero.hp}`);
  }
});

test("natural boulders don't crush foes that brush past, but huge ones do", () => {
  const harmed = (level) => {
    const world = clearing("size"), boulder = beside(world, "boulder", 400, { size: 1.4 }), hound = beside(world, "hound", 430);
    if (level) turn(world, boulder, "size", level);
    world.crush(boulder, hound);
    return hound.maxHp - hound.hp;
  };
  assert.equal(harmed(0), 0);
  assert.ok(harmed(1) > 5);
});

test("turning solid never hurts a hero", () => {
  const world = clearing("solidity"), { hero } = world;
  beside(world, "tree", 10);
  hero.turnedSolid = true;
  world.meet();
  assert.equal(hero.hp, hero.maxHp);
});

test("something that toppled comes to rest again", () => {
  const world = clearing("height"), log = beside(world, "log");
  world.change(log, "height", 1, 1);
  log.dials.height.level = 1;
  world.shape(log);
  world.topple(log, 0);
  seconds(world, 5);
  assert.ok(world.isResting(log));
});

test("a foe that dies while aiming takes its danger shape with it", () => {
  const world = clearing(), archer = beside(world, "archer", 200);
  foeWarn(world, archer, { type: "fan", reach: 300, width: 0.1 });
  archer.by = world.hero;
  world.hurt(archer, 1000, "hit");
  world.step(1 / 60, still);
  assert.equal(world.marks.filter(({ warning }) => warning).length, 0);
});

test("the giant brute's return time is saved", () => {
  const world = clearing();
  world.giantNextAt = world.time + 500;
  const again = new Valley(world.hero.power, { random: makeRandom(3), save: JSON.parse(JSON.stringify(world.save())) });
  assert.equal(again.giantNextAt, world.giantNextAt);
});

test("an act that fails never leaves its hero credited for what follows", () => {
  const world = clearing(), before = world.acting;
  assert.throws(() => world.as({}, () => { throw new Error("broken act"); }));
  assert.equal(world.acting, before);
});

test("a hero who falls alone goes home in the same step", () => {
  const world = clearing(), { hero } = world;
  world.hurt(hero, 9999, "shot");
  world.step(1 / 60, still);
  assert.ok(!hero.down && MAP.isHome(hero.x, hero.y));
});
