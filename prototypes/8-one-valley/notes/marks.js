const G = require("node:path").join(__dirname, "..");
require(G + "/load.js");
vm = require("node:vm");
const [LAWS, BENDS, MAP, Valley, findPower, makeRandom, CHANGED] = vm.runInThisContext("[LAWS, BENDS, MAP, Valley, findPower, makeRandom, CHANGED]");
const KIND = process.argv[2] || "tree", PROPOSED = process.argv[3] === "proposed";

if (PROPOSED) Object.assign(BENDS.steal, {
  dashed(world, hero) { hero.givingUntil = world.time + 0.6; },
  landed() {},
  step(world, hero) {
    if (!hero.givingUntil) return;
    const level = world.level(hero, hero.law);
    const touched = level > 0 && world.bodies.find((b) => b !== hero && !b.gone && Math.hypot(b.x - hero.x, b.y - hero.y) < b.r + hero.r + 20);
    if (!touched && world.time < hero.givingUntil) return;
    hero.givingUntil = 0;
    for (const body of hero.stolen) if (body !== touched) world.restore(body, hero.law);
    hero.stolen = [];
    world.restore(hero, hero.law);
    if (touched) world.change(touched, hero.law, level, 4.5);
  },
});

function trial(law, bend, seed) {
  const things = MAP.things;
  MAP.things = () => [];
  const world = new Valley(findPower(`${law}-${bend}-cone-none-rush`), { random: makeRandom(seed) });
  MAP.things = things;
  const hero = world.hero, random = makeRandom(seed * 7 + 1);
  Object.assign(hero, { x: 3900, y: 6000 });
  world.lookRound();
  const spots = [[3955, 6000], [3955, 6060], [4100, 6000]];
  const targets = spots.map(([x, y]) => world.add(KIND, x, y, {}));
  const seen = { high: 0, low: 0, plain: 0 };
  const hurt = world.hurt;
  world.hurt = function (body, amount, ...rest) {
    if (targets.includes(body) && amount >= 0.5) {
      const level = this.level(body, law);
      seen[level >= 0.5 ? "high" : level <= -0.5 ? "low" : "plain"]++;
    }
    return hurt.call(this, body, amount, ...rest);
  };
  for (let turn = 0; turn < 300; turn++) {
    targets.forEach((t, i) => { Object.assign(t, { hp: 1e9, gone: false, x: spots[i][0], y: spots[i][1], vx: 0, vy: 0, z: 0, vz: 0 }); delete t.fallAge; });
    hero.hp = hero.maxHp;
    const t = targets[Math.floor(random() * targets.length)];
    const act = ["hit", "hit", "hit", "dash", "walk", "away", "wait"][Math.floor(random() * 7)];
    const frames = act === "wait" ? 20 + random() * 150 : 10 + random() * 40;
    for (let f = 0; f < frames; f++) {
      const dx = t.x - hero.x, dy = t.y - hero.y, aim = Math.atan2(dy, dx), away = Math.hypot(dx, dy);
      const sign = act === "away" ? -1 : 1, moving = act === "away" || (act !== "wait" && away > 55);
      world.step(1 / 60, { x: moving ? sign * Math.cos(aim) : 0, y: moving ? sign * Math.sin(aim) : 0, aim, distance: away, hit: act === "hit" && away < 110, dash: act === "dash" && f === 0 });
    }
    if (Math.hypot(hero.x - 3900, hero.y - 6000) > 500) Object.assign(hero, { x: 3900, y: 6000 });
  }
  return seen;
}

const bends = PROPOSED ? ["steal"] : Object.keys(BENDS);
console.log(`${KIND} ${PROPOSED ? "proposed steal" : "current"}: % of blows landing on high / low`);
console.log("law".padEnd(11) + bends.map((b) => b.padStart(10)).join(""));
for (const law of Object.keys(LAWS)) console.log(law.padEnd(11) + bends.map((bend) => {
  const sum = { high: 0, low: 0, plain: 0 };
  for (const seed of [1, 2, 3]) { const s = trial(law, bend, seed); for (const k in sum) sum[k] += s[k]; }
  const all = sum.high + sum.low + sum.plain || 1;
  return `${Math.round(100 * sum.high / all)}/${Math.round(100 * sum.low / all)}`.padStart(10);
}).join(""));
