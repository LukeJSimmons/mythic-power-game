const { fork } = require("node:child_process");
const os = require("node:os");
require("./load.js");

const SEEDS = 8;
const FEATURES = ["felled", "taken", "controlled", "moved"];

function measure(power, bot) {
  const total = { felled: 0, lasted: 0, taken: 0, controlled: 0, moved: 0 };
  for (let seed = 1; seed <= SEEDS; seed++) {
    const world = playOut(power, bot, seed);
    const numbers = [...world.foes, ...world.shots, world.hero].flatMap(({ x, y }) => [x, y]);
    if (!numbers.every(Number.isFinite)) throw new Error(`${power.id} broke the world`);
    const { taken, controlled, moved } = world.stats;
    for (const [key, value] of Object.entries({ felled: world.felled, lasted: world.time, taken, controlled, moved })) total[key] += value / SEEDS;
  }
  return total;
}

function mostAlike(rows) {
  const spread = Object.fromEntries(FEATURES.map((key) => {
    const values = rows.map(({ careful }) => careful[key]);
    return [key, Math.max(...values) - Math.min(...values)];
  }));
  const pairs = rows.flatMap((a, i) => rows.slice(i + 1).map((b) => ({
    names: `${a.id} and ${b.id}`,
    apart: Math.hypot(...FEATURES.map((key) => (a.careful[key] - b.careful[key]) / spread[key])),
  })));
  return pairs.sort((a, b) => a.apart - b.apart).slice(0, 5);
}

function report(rows) {
  const cell = (value) => String(Math.round(value)).padStart(9);
  console.log(`${"".padEnd(16)}   felled   lasted    taken  control    moved | masher | no power`);
  for (const { id, careful, masher, runner } of rows)
    console.log(id.padEnd(16) + Object.values(careful).map(cell).join("") + ` |${cell(masher.felled).slice(2)} |${cell(runner.felled)}`);

  const mean = (bot) => rows.reduce((sum, row) => sum + row[bot].felled, 0) / rows.length;
  const felled = rows.map(({ careful }) => careful.felled);
  console.log(`\nFelled on average: careful ${mean("careful").toFixed(1)}, masher ${mean("masher").toFixed(1)}, no power ${mean("runner").toFixed(1)}`);
  console.log("Closest by the numbers:", mostAlike(rows).map(({ names }) => names).join("; "));

  const problems = [];
  for (const { id, careful, runner } of rows) if (careful.felled < runner.felled + 20) problems.push(`${id} barely beats having no power`);
  if (mean("masher") > mean("careful")) problems.push("mashing beats careful play");
  if (Math.max(...felled) > Math.min(...felled) * 3) problems.push("the strongest power fells over three times what the weakest does");
  for (const problem of problems) console.error(`✖ ${problem}`);
  process.exitCode = problems.length ? 1 : 0;
}

if (process.send) {
  process.on("message", (ids) => {
    process.send(ids.map((id) => ({ id, ...Object.fromEntries(Object.keys(BOTS).map((bot) => [bot, measure(findPower(id), bot)])) })));
    process.disconnect();
  });
} else {
  const workers = Math.max(2, Math.min(8, os.cpus().length - 1));
  const shares = Array.from({ length: workers }, (_, i) => POWERS.filter((_, n) => n % workers === i).map(({ id }) => id));
  Promise.all(shares.map((ids) => new Promise((resolve, reject) => {
    const child = fork(__filename);
    child.once("message", resolve);
    child.once("exit", (code) => code && reject(new Error("a bot run crashed")));
    child.send(ids);
  }))).then((parts) => report(parts.flat().sort((a, b) => POWERS.findIndex(({ id }) => id === a.id) - POWERS.findIndex(({ id }) => id === b.id))));
}
