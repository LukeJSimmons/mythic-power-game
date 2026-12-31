const assert = require("node:assert");
require("./load.js");

const CELL = 40;
const still = { x: 0, y: 0, aim: 0, distance: 100 };

function boot(power, { level = 60, seed = 5 } = {}) {
  const world = new Valley(findPower(power), { random: makeRandom(seed) });
  world.hero.earned = growTotal(GROW_COSTS, level - 1);
  world.lookRound();
  return { world, peaceful: true };
}
const hero = (bot) => bot.who ?? bot.world.hero;
function step(bot, input = still, frames = 1) {
  const { world } = bot;
  for (let i = 0; i < frames; i++) {
    if (bot.peaceful) for (const body of world.bodies) if (body.isHostile && !body.isDenFoe) body.gone = true;
    hero(bot).hp = hero(bot).maxHp;
    if (bot.who) Object.assign(bot.who, { input: { ...input }, heardAt: world.time });
    world.step(1 / 60, input);
    world.marks.length = 0;
  }
}
const posted = ({ x, y }) => PLACE.posts.some((post) => gap(post, { x, y }) < post.r + 12);
const passable = (x, y, raft) => !MAP.isWall(x, y) && (raft || !MAP.isDeep(x, y)) && !posted({ x, y });
function reachable(from, to, { raft = false, within = 80 } = {}) {
  const cols = MAP.width / CELL, rows = MAP.height / CELL, seen = new Uint8Array(cols * rows);
  const queue = [[Math.floor(from.x / CELL), Math.floor(from.y / CELL)]];
  seen[queue[0][1] * cols + queue[0][0]] = 1;
  while (queue.length) {
    const [cx, cy] = queue.pop();
    if (gap({ x: (cx + 0.5) * CELL, y: (cy + 0.5) * CELL }, to) <= within) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[ny * cols + nx] || !passable((nx + 0.5) * CELL, (ny + 0.5) * CELL, raft)) continue;
      seen[ny * cols + nx] = 1;
      queue.push([nx, ny]);
    }
  }
  return false;
}
// Long walks are checked for a way through and then skipped; crossings are walked for real.
function hop(bot, x, y, frames = 20) {
  Object.assign(hero(bot), { x, y, z: 0, vx: 0, vy: 0, vz: 0, washing: null });
  bot.world.lookRound();
  step(bot, still, frames);
}
function go(bot, x, y, options) {
  assert.ok(reachable(hero(bot), { x, y }, options), `no way to ${Math.round(x)},${Math.round(y)} from ${Math.round(hero(bot).x)},${Math.round(hero(bot).y)}`);
  hop(bot, x, y);
}
function walk(bot, to, seconds = 8, near = 12) {
  for (let i = 0; i < seconds * 60 && gap(hero(bot), to) > near; i++) {
    const aim = angleTo(hero(bot), to);
    step(bot, { x: Math.cos(aim), y: Math.sin(aim), aim, distance: 100 });
  }
  return gap(hero(bot), to) <= near * 3;
}
function beside(body, far = 80) {
  for (let i = 0; i < 16; i++) {
    const at = ahead(body, Math.PI + (i * Math.PI) / 8, far);
    if (passable(at.x, at.y) && !MAP.isWater(at.x, at.y)) return at;
  }
  return ahead(body, Math.PI, far);
}
function strike(bot, body, frame, dash = false) {
  const h = hero(bot), aim = angleTo(h, body), distance = gap(h, body);
  const far = distance > 90;
  step(bot, { x: far ? Math.cos(aim) : 0, y: far ? Math.sin(aim) : 0, aim, distance, hit: frame % 40 === 0, dash });
}
function smash(bot, body, seconds = 40) {
  const at = beside(body), every = [600, 90, 600, 180][(bot.swings = (bot.swings ?? 0) + 1) % 4];
  hop(bot, at.x, at.y, 1);
  const done = () => body.gone || body.fallAge !== undefined;
  for (let i = 0; i < seconds * 60 && !done(); i++)
    if (body.kind === "crop" && bot.swings % 2) crop(bot, body, i);
    else strike(bot, body, i, i % every === every - 1);
  step(bot, still, 60);
  return done();
}
// Some laws only take hold on a crop when a dash lands between slow hits.
function crop(bot, body, frame) {
  const h = hero(bot), aim = angleTo(h, body), distance = gap(h, body), far = distance > 70;
  step(bot, { x: far ? Math.cos(aim) : 0, y: far ? Math.sin(aim) : 0, aim, distance, hit: frame % 240 === 0, dash: frame % 240 === 60 });
}
const everything = (bot, kind) => [
  ...bot.world.bodies.filter((body) => body.kind === kind && !body.gone),
  ...[...bot.world.areas.values()].flatMap(({ things }) => things.filter((thing) => thing.kind === kind)),
];
function nearestThing(bot, kind, from, isWanted = () => true) {
  return nearestTo(from, everything(bot, kind).filter(isWanted));
}
function wakeAt(bot, thing) {
  if (bot.world.bodies.includes(thing)) return thing;
  const { kind, x, y } = thing, at = beside(thing);
  hop(bot, at.x, at.y, 1);
  return nearestTo({ x, y }, bot.world.bodies.filter((body) => body.kind === kind && !body.gone));
}
function sweep(bot, at, far = 260) {
  step(bot, still, 40);
  for (let round = 0; round < 3; round++) {
    const chunks = bot.world.bodies.filter((body) => body.kind === "chunk" && !body.gone && gap(body, at) < far);
    for (const chunk of chunks) if (!chunk.gone) hop(bot, chunk.x, chunk.y, 6);
  }
}
const held = (bot, item) => goodsCount(hero(bot).pack, item) + goodsCount(hero(bot).stores, item);
const heldAll = (bot) => [...new Set([hero(bot).pack, hero(bot).stores].flatMap(goodsKeys))];
const total = (bot, material) => held(bot, material);

const SOURCE = { wood: "tree", stone: "boulder", ore: "boulder", food: "crop", fish: "fish", reeds: "reed", pearls: "shell", "cloud-wool": "cloudreed", "sky-iron": "ironstone", "glow-shard": "glowrock", hides: "hound", relics: "cairn" };
function harvest(bot, material, from = hero(bot), options) {
  const kind = SOURCE[material], tried = bot.tried ??= new WeakSet();
  const isWanted = (thing) => !tried.has(thing) && (material !== "ore" || thing.ore) && (material !== "food" || (thing.ripe ?? 0) >= 1);
  const found = nearestThing(bot, kind, from, isWanted);
  assert.ok(found, `nothing left to give ${material}`);
  const body = wakeAt(bot, found);
  if (!body) return void tried.add(found);
  tried.add(body);
  const at = { x: body.x, y: body.y };
  if (!smash(bot, body)) return;
  if (kind === "tree") {
    step(bot, still, 90);
    const log = nearestTo(at, bot.world.bodies.filter((one) => one.kind === "log" && !one.gone && gap(one, at) < 260));
    if (log) {
      const spot = { x: log.x, y: log.y };
      smash(bot, log);
      sweep(bot, spot);
    }
  }
  sweep(bot, at);
}
function gather(bot, material, count, { from, tries = 250, options } = {}) {
  const start = { x: hero(bot).x, y: hero(bot).y };
  for (let i = 0; i < tries && total(bot, material) < count; i++) harvest(bot, material, from ?? start, options);
  assert.ok(total(bot, material) >= count, `only ${total(bot, material)} of ${count} ${material} after ${tries} tries: ${heldAll(bot).join(", ")}`);
}

const home = (bot) => go(bot, MAP.start.x, MAP.start.y);
const act = (bot, what) => (bot.who ? bot.world.craft(bot.who, what) : CRAFTING.act(bot.world, hero(bot), what));
function make(bot, id, station) {
  if (station) {
    const at = beside(station, 110);
    hop(bot, at.x, at.y);
  }
  assert.ok(RECIPES.knows(hero(bot), id), `${id} isn't known yet`);
  const answer = act(bot, { do: "make", id });
  assert.ok(answer.ok, `make ${id}: ${answer.why}`);
}
const SPOTS = [[-450, -300], [0, -450], [450, -300], [-600, 100], [600, 100], [-450, 400], [0, 550], [450, 400], [-700, -150], [700, -150], [-700, 350], [700, 350]];
function place(bot, id) {
  const kind = CRAFTS[id].makes.thing, centre = MAP.home;
  const taken = everything(bot, kind).find((body) => body.owner === hero(bot).seller);
  if (taken) return taken;
  const used = bot.used ??= {}, [dx, dy] = SPOTS[used[kind] ??= Object.keys(used).length];
  const at = openSpot(kind, { x: centre.x + dx, y: centre.y + dy }, everything(bot, kind));
  hop(bot, at.x - 90, at.y);
  act(bot, { do: "hold", id });
  const answer = act(bot, { do: "place", x: at.x, y: at.y, angle: 0 });
  assert.ok(answer.ok, `place ${id}: ${answer.why}`);
  return everything(bot, kind).at(-1);
}
module.exports = { boot, hero, step, still, hop, go, walk, beside, strike, smash, sweep, everything, nearestThing, wakeAt, harvest, gather, held, heldAll, total, home, act, make, place, reachable };
