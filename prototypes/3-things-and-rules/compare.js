const { fork } = require("node:child_process");
const os = require("node:os");
require("./load.js");

const SEEDS = 12;
const PAIRS = Object.keys(OWN_STRATEGY);
const CROSS = PAIRS.flatMap((pair) => Object.keys(STRATEGIES).map((strategy) => ({ pair, reaction: "none", strategy })));
const REACT = PAIRS.flatMap((pair) => ["hit", "fell", "crowd"].map((reaction) => ({ pair, reaction, strategy: OWN_STRATEGY[pair] })));

function measure({ pair, reaction, strategy }) {
  const total = { felled: 0, lasted: 0, taken: 0, reactions: 0 };
  for (let seed = 1; seed <= SEEDS; seed++) {
    const world = playOut(findPower(`${pair}-${reaction}`), strategy, seed);
    const numbers = [...world.foes, ...world.pieces, world.hero].flatMap(({ x, y }) => [x, y]);
    if (!numbers.every(Number.isFinite)) throw new Error(`${pair} broke the world`);
    total.felled += world.felled / SEEDS;
    total.lasted += world.time / SEEDS;
    total.taken += world.stats.taken / SEEDS;
    total.reactions += world.stats.reactions / SEEDS;
  }
  return total;
}

function report(results) {
  const strategies = Object.keys(STRATEGIES);
  const find = (pair, reaction, strategy) => results.find((r) => r.pair === pair && r.reaction === reaction && r.strategy === strategy);
  const cell = (value) => String(Math.round(value)).padStart(15);
  console.log("Foes felled by each strategy (own strategy marked *)\n");
  console.log("".padEnd(15) + strategies.map((name) => name.padStart(15)).join(""));
  for (const pair of PAIRS)
    console.log(pair.padEnd(15) + strategies.map((name) => (OWN_STRATEGY[pair] === name ? `${Math.round(find(pair, "none", name).felled)}*`.padStart(15) : cell(find(pair, "none", name).felled))).join(""));

  console.log("\nWith its own strategy: foes felled, seconds lasted, damage taken, reactions fired");
  for (const pair of PAIRS)
    for (const reaction of Object.keys(REACTIONS)) {
      const { felled, lasted, taken, reactions } = find(pair, reaction, OWN_STRATEGY[pair]);
      console.log(`${pair} ${reaction}`.padEnd(22) + [felled, lasted, taken, reactions].map((value) => String(Math.round(value)).padStart(6)).join(""));
    }

  const problems = [];
  const bestFor = {};
  for (const pair of PAIRS) {
    const scores = strategies.map((name) => [name, find(pair, "none", name).felled]).sort((a, b) => b[1] - a[1]);
    bestFor[pair] = scores[0][0];
    if (find(pair, "none", OWN_STRATEGY[pair]).felled < find(pair, "none", "justSwing").felled * 1.5) problems.push(`${pair} barely beats plain swinging`);
  }
  console.log("\nBest strategy for each:", Object.entries(bestFor).map(([pair, name]) => `${pair} ${name}`).join("; "));
  for (const rule of Object.keys(RULES)) {
    const best = PAIRS.filter((pair) => pair.endsWith(rule)).map((pair) => bestFor[pair]);
    if (new Set(best).size < best.length) problems.push(`two powers that share "${rule}" are best played the same way`);
  }
  for (const problem of problems) console.error(`✖ ${problem}`);
  process.exitCode = problems.length ? 1 : 0;
}

if (process.send) {
  process.on("message", (jobs) => {
    process.send(jobs.map((job) => ({ ...job, ...measure(job) })));
    process.disconnect();
  });
} else {
  const jobs = [...CROSS, ...REACT];
  const workers = Math.max(2, Math.min(8, os.cpus().length - 1));
  Promise.all(Array.from({ length: workers }, (_, i) => new Promise((resolve, reject) => {
    const child = fork(__filename);
    child.once("message", resolve);
    child.once("exit", (code) => code && reject(new Error("a bot run crashed")));
    child.send(jobs.filter((_, n) => n % workers === i));
  }))).then((parts) => report(parts.flat()));
}
