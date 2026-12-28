const { Worker, isMainThread, parentPort, workerData } = require("node:worker_threads");
require("./load.js");

const option = (name, otherwise) => process.argv.find((word) => word.startsWith(`--${name}=`))?.split("=")[1] ?? otherwise;
const SECONDS = Number(option("seconds", 20)), HELPERS = Math.min(3, Number(option("workers", 3))), PATIENCE = 4000, DEADLINE = Number(option("within", 60));
const LEVEL = Number(option("level", 1)), LEARNT = option("skills", ""), PAIRS = Number(option("pairs", 1));
const LOST = { hunt: 15, ridge: 45 };
const JOBS = {
  wood: { kinds: ["tree"], good: "wood" },
  haul: { kinds: ["log"], good: "wood" },
  timber: { kinds: ["tree", "log"], good: "wood" },
  farm: { kinds: ["crop"], good: "food" },
  fish: { kinds: ["fish"], good: "fish" },
  mine: { kinds: ["boulder"], good: "stone" },
  hunt: { kinds: ["hound", "archer", "brute"], good: null },
  ridge: { kinds: ["boulder", "hound", "archer", "brute"], good: "ore" },
};
const USUAL = "wood,haul,farm,fish,mine,hunt";
const STAND = { cone: 105, ring: 85, line: 210, throw: 220, halo: 140, wall: 85, wave: 160, loop: 150 };
const PREY = ["hound", "hound", "archer", "hound", "brute"];
const middle = (list) => { const sorted = [...list].sort((a, b) => a - b), half = sorted.length / 2; return (sorted[Math.floor(half)] + sorted[Math.ceil(half) - 1 + (sorted.length % 2)]) / 2; };
const mean = (list) => list.reduce((sum, value) => sum + value, 0) / (list.length || 1);

function busiest(things, kind, fits = () => true) {
  const found = things.filter((thing) => thing.kind === kind && fits(thing));
  const crowd = (at) => found.filter((other) => gap(at, other) < 600).length;
  return found.reduce((best, at) => { const many = crowd(at); return many > best.many ? { x: at.x, y: at.y, many } : best; }, { many: -1 });
}

function spotsFor(things) {
  return { wood: busiest(things, "tree", ({ x, y }) => MAP.dangerAt(x, y) < 0.15), haul: { x: 3800, y: 6050 }, farm: { x: 2600, y: 7430 }, fish: busiest(things, "fish"), mine: busiest(things, "boulder", ({ x, y }) => !MAP.isRidge(x, y)), hunt: { x: 3750, y: 6250 }, timber: { x: 3560, y: 5430 }, ridge: busiest(things, "boulder", ({ x, y }) => MAP.isRidge(x, y)) };
}

function isWanted(job, body) {
  return JOBS[job].kinds.includes(body.kind) && !body.gone && body.fallAge === undefined && (body.kind !== "crop" || body.ripe >= 1);
}

function playJob(powerId, job, things, spot, seed) {
  const random = makeRandom(seed);
  MAP.dangerAt = job === "ridge" ? realDanger : () => 0;
  const near = things.filter((thing) => gap(thing, spot) < 750).map((thing) => ({ ...thing, ...(thing.kind === "crop" && { ripe: 1 }) }));
  const world = new Valley(findPower(powerId), { random, save: { at: Date.now(), time: 0, stores: {}, things: near, hero: { power: powerId, x: spot.x, y: spot.y, own: { pack: {}, earned: earnedBefore, paced: GROW_COSTS[0], skills: Object.fromEntries(LEARNT.split(",").filter(Boolean).map((id) => [id, true])) } } } });
  const { hero } = world, falls = fallen.length, stand = STAND[hero.power.shapeId];
  hero.firsts = Object.fromEntries([...Object.keys(GROW_PAYS), "at meadow", "at field", "at wood", "at river", "at hill", "at ridge"].map((name) => [name, true]));
  if (job === "haul") for (let i = 0; i < 8; i++) world.add("log", 3620 + (i % 4) * 70, 5850 + Math.floor(i / 4) * 330, { size: 1, wood: 8, facing: 0 });
  const tried = new Map();
  let target = null, looksAt = 0, preyed = 0, wasAt = { ...spot }, aside = 0, input = { x: 0, y: 0, aim: 0, distance: 100 };
  const began = performance.now();
  let tick = 0, most = 0;
  for (; tick < SECONDS * 60; tick++) {
    if (tick % 30 === 0) {
      most = Math.max(most, world.bodies.length);
      if (performance.now() - began > PATIENCE) break;
    }
    if (job === "hunt" && tick % 90 === 0 && world.bodies.filter((body) => body.isHostile).length < 3) {
      const angle = random() * Math.PI * 2, at = ahead(spot, angle, 260);
      world.add(PREY[preyed++ % PREY.length], at.x, at.y, { home: at });
    }
    if (gap(hero, MAP.start) < 5 && fallen.at(-1) === world.time) Object.assign(hero, { x: spot.x, y: spot.y });
    if (world.time >= looksAt) {
      looksAt = world.time + 0.1;
      const lost = !target || target.gone || !isWanted(job, target) || (tried.get(target.id) ?? 0) > (job === "haul" ? 200 : 100);
      if (lost || tick % 60 === 0) {
        const score = (body) => gap(hero, body) + ((tried.get(body.id) ?? 0) > 100 ? 1500 : 0) - (body.flopping || body.hp < body.maxHp ? 120 : 0) - (body === target ? 60 : 0) - (body.isHostile && gap(hero, body) < 400 ? 500 : 0) - (job === "timber" && body.kind === "log" ? 400 : 0);
        target = world.bodies.filter((body) => isWanted(job, body)).sort((a, b) => score(a) - score(b))[0] ?? null;
      }
      if (target && gap(hero, target) < 320) tried.set(target.id, (tried.get(target.id) ?? 0) + 1);
      const chunk = world.bodies.filter((body) => body.kind === "chunk" && !body.gone && body.age > 0.4 && gap(body, hero) < 260).sort((a, b) => gap(a, hero) - gap(b, hero))[0];
      const goal = target ?? chunk ?? spot, away = gap(hero, goal);
      let aim = angleTo(hero, goal), want = away > stand ? aim : null;
      if (target && hero.power.shapeId === "halo" && away < 105) want = aim + Math.PI;
      if (target?.kind === "fish") {
        const helpless = target.flopping || target.pace < 0.7 || target.noise < -CHANGED || Math.max(target.sticky, hero.sticky) > CHANGED;
        if (helpless) want = aim;
      }
      if (target?.kind === "log") {
        const home = angleTo(target, MAP.home), behind = ahead(target, home, -Math.min(stand, 100)), off = Math.cos(angleTo(hero, target) - home);
        const side = Math.sin(angleTo(hero, target) - home) > 0 ? -1 : 1;
        want = off > 0.85 ? (away > stand ? aim : home) : angleTo(hero, off < 0 ? ahead(behind, home + Math.PI / 2, side * 90) : behind);
        input.lined = off > 0.7;
      }
      if (chunk && (!target || gap(chunk, hero) < 200) && !(target?.isHostile && away < 200)) want = angleTo(hero, chunk);
      if (tick % 60 < 6) {
        if (want !== null && gap(hero, wasAt) < 25 && away > stand + 20) aside = world.time + 0.5;
        wasAt = { x: hero.x, y: hero.y };
      }
      if (want !== null && world.time < aside) want += 1.3;
      const inReach = target && away < stand + 45 + target.r && (target.kind !== "log" || input.lined);
      const dashes = target && (target.kind !== "log" || input.lined) && away < 260 && random() < 0.06;
      input = { x: want === null ? 0 : Math.cos(want), y: want === null ? 0 : Math.sin(want), aim, distance: away, hit: Boolean(inReach), dash: Boolean(dashes || (away > 500 && random() < 0.1)), lined: input.lined };
    }
    world.step(1 / 60, input);
  }
  world.unpack(hero);
  const fell = fallen.length - falls, minutes = (tick / 60 + fell * (LOST[job] ?? 0)) / 60;
  return { powerId, job, earned: (hero.earned - earnedBefore) / minutes, goods: (world.stores[JOBS[job].good] ?? 0) / minutes, falls: fell, most, stoppedAt: tick < SECONDS * 60 ? tick / 60 : 0, kinds: tick < SECONDS * 60 ? Object.entries(Object.groupBy(world.bodies, ({ kind }) => kind)).map(([kind, list]) => `${list.length} ${kind}`).join(" ") : "" };
}

const realDanger = MAP.dangerAt, earnedBefore = GROW_COSTS.slice(0, LEVEL - 1).reduce((sum, cost) => sum + cost, 0), fallen = [];
const reallyFalls = DANGER.fall;
DANGER.fall = (world, hero) => { fallen.push(world.time); reallyFalls(world, hero); };

if (!isMainThread) {
  const things = MAP.things(makeRandom(3)), spots = spotsFor(things);
  parentPort.on("message", ({ power, job, seed }) => {
    try { parentPort.postMessage(playJob(power, job, things, spots[job], seed)); }
    catch (error) { parentPort.postMessage({ powerId: power, job, earned: 0, goods: 0, falls: 0, error: error.stack.split("\n").slice(0, 3).join(" ") }); }
  });
} else main();

async function main() {
  const from = performance.now(), jobs = option("jobs", USUAL).split(",");
  const laws = Object.keys(LAWS), bends = Object.keys(BENDS), shapes = Object.keys(SHAPES), movements = Object.keys(MOVEMENTS);
  const kits = Array.from({ length: PAIRS }, (_, pair) => bends.map((bend, i) => ({ bend, shape: shapes[(i + (i >> 3) * 3 + pair * 3) % shapes.length], movement: movements[(i * 3 + 1 + (i >> 3) * 2 + pair * 5) % movements.length] }))).flat();
  const shuffle = makeRandom(9);
  const queue = kits.flatMap(({ bend, shape, movement }, i) => jobs.flatMap((job) => laws.map((law) => ({ job, seed: i + 1, power: `${law}-${bend}-${shape}-none-${movement}`, turn: shuffle() })))).sort((a, b) => a.turn - b.turn);
  const results = [];
  await Promise.all(Array.from({ length: HELPERS }, () => new Promise((done) => {
    const worker = new Worker(__filename, { argv: process.argv.slice(2) });
    const next = () => { const task = performance.now() - from < DEADLINE * 1000 && queue.shift(); if (task) worker.postMessage(task); else { worker.terminate(); done(); } };
    worker.on("message", (result) => { results.push(result); next(); });
    worker.on("error", (error) => { console.error(error); done(); });
    next();
  })));
  const parts = (result) => result.powerId.split("-");
  for (const [title, all, index] of [["law", laws, 0], ["bend", bends, 1]]) {
    const names = all.filter((name) => results.some((result) => parts(result)[index] === name));
    for (const what of ["earned", "goods"]) {
      const scores = Object.fromEntries(names.map((name) => [name, jobs.map((job) => mean(results.filter((result) => result.job === job && parts(result)[index] === name).map((result) => result[what])))]));
      const middles = jobs.map((job, i) => middle(names.map((name) => scores[name][i])));
      console.log(`\n${what} a minute by ${title}: value (times the middle), * = best three`);
      console.log(["".padEnd(10), ...jobs.map((job) => job.padStart(13))].join(""));
      for (const name of names) console.log([name.padEnd(10), ...jobs.map((job, i) => {
        const value = scores[name][i], isTop = value > 0 && names.filter((other) => scores[other][i] > value).length < 3;
        return `${value.toFixed(1)} (${(value / (middles[i] || 1)).toFixed(2)})${isTop ? "*" : " "}`.padStart(13);
      })].join(""));
      console.log(["middle".padEnd(10), ...middles.map((value) => `${value.toFixed(1)}       `.padStart(13))].join(""));
    }
  }
  console.log(`\nMiddle run of each job at level ${LEVEL}, growth a minute (lowest tenth to highest tenth), goods a minute, falls a run`);
  for (const job of jobs) {
    const mine = results.filter((result) => result.job === job), sorted = mine.map(({ earned }) => earned).sort((a, b) => a - b), at = (share) => sorted[Math.floor((sorted.length - 1) * share)] ?? 0;
    console.log(`  ${job.padEnd(7)}${at(0.5).toFixed(0).padStart(5)} (${at(0.1).toFixed(0)} to ${at(0.9).toFixed(0)})  goods ${middle(mine.map(({ goods }) => goods)).toFixed(0)}  falls ${mean(mine.map(({ falls }) => falls)).toFixed(2)}`);
  }
  const zeros = results.filter(({ earned }) => !earned);
  console.log(`\nEarned nothing: ${zeros.length} of ${results.length}`);
  for (const job of jobs) console.log(`  ${job}: ${zeros.filter((result) => result.job === job).map(({ powerId }) => powerId.replace("-none", "")).join(", ") || "none"}`);
  console.log("\nWildly better (over 3 times the middle run of that job)");
  for (const job of jobs) {
    const mine = results.filter((result) => result.job === job), usual = middle(mine.map(({ earned }) => earned));
    console.log(`  ${job} (middle ${usual.toFixed(1)}): ${mine.filter(({ earned }) => earned > Math.max(usual, 2) * 3).sort((a, b) => b.earned - a.earned).slice(0, 6).map(({ powerId, earned }) => `${powerId.replace("-none", "")} ${earned.toFixed(0)}`).join(", ") || "none"}`);
  }
  const slow = results.filter(({ stoppedAt }) => stoppedAt);
  console.log(`\nCut short after ${PATIENCE} ms of real time, so scored on less than a full run: ${slow.length}`);
  for (const { powerId, job, stoppedAt, kinds } of slow.slice(0, 12)) console.log(`  ${job} ${powerId.replace("-none", "")} after ${stoppedAt.toFixed(0)} s: ${kinds}`);
  for (const { powerId, error } of results.filter(({ error }) => error).slice(0, 5)) console.log("ERROR", powerId, error);
  console.log(`\n${results.length} runs of ${SECONDS} game seconds in ${((performance.now() - from) / 1000).toFixed(0)} s${queue.length ? `. Ran out of time with ${queue.length} left: try --within=200` : ""}`);
}
