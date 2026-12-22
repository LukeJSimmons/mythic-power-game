require("./load.js");

const FIGHTS = 6, SECONDS = 60;
function play(power, grown = 1) {
  const total = { felled: 0, seconds: 0 }, sources = {};
  for (let seed = 1; seed <= FIGHTS; seed++) {
    const world = new World(power, { random: makeRandom(seed), grown });
    while (!world.over && world.time < SECONDS) world.step(1 / 60, playBot(world, world.hero));
    total.felled += world.felled / FIGHTS;
    total.seconds += world.time / FIGHTS;
    const { taken, ...rest } = world.stats;
    for (const [cause, value] of Object.entries(rest)) sources[cause] = (sources[cause] ?? 0) + value;
  }
  const all = Object.values(sources).reduce((sum, value) => sum + value, 0);
  const shares = Object.entries(sources).filter(([, value]) => value / all > 0.05).sort((a, b) => b[1] - a[1])
    .map(([cause, value]) => `${cause} ${Math.round((value / all) * 100)}%`).join(", ");
  console.log((power.name + (grown < 1 ? `, grown ${grown * 100}%` : "")).padEnd(38), `felled ${total.felled.toFixed(1)}`.padEnd(13), `lasted ${Math.round(total.seconds)}s`.padEnd(12), shares);
}

const only = process.argv[2];
for (const power of allPowers({ shapes: ["cone"], reactions: ["none"], movements: ["rush"] })) if (!only || only === power.lawId) play(power);
if (!only || only === "shapes") for (const shape of Object.keys(SHAPES)) for (const pair of ["weight-steal", "pull-bind", "bounce-spread"]) play(findPower(`${pair}-${shape}`));
if (!only || only === "reactions") for (const reaction of Object.keys(REACTIONS)) for (const pair of ["weight-spread", "pull-tide", "bounce-store", "solidity-place"]) play(findPower(`${pair}-ring-${reaction}`));
if (!only || only === "movements") for (const pair of ["weight-steal", "size-tide", "speed-store", "pull-bind", "bounce-spread", "solidity-place"]) for (const movement of Object.keys(MOVEMENTS)) play(findPower(`${pair}-cone-none-${movement}`));
if (["forks", ...Object.keys(LAWS).map((law) => `forks-${law}`)].includes(only)) for (const law of Object.keys(LAWS)) if (only.endsWith(law) || only === "forks")
  for (const bend of Object.keys(BENDS)) for (const fork of ["", ...forksOf(bend)]) play(findPower([law, bend, "cone", "none", "rush", fork].filter(Boolean).join("-")));
if (only === "growth") for (const pair of ["weight-steal", "size-tide", "speed-store", "pull-bind", "bounce-spread", "solidity-place"]) for (const grown of [0, 0.5, 1]) play(findPower(pair), grown);
