require("./load.js");

for (const power of allPowers()) {
  const total = { felled: 0, seconds: 0 };
  for (let seed = 1; seed <= 12; seed++) {
    const world = new World(power, { random: makeRandom(seed) });
    while (!world.over && world.time < 75) world.step(1 / 60, playBot(world, world.hero));
    total.felled += world.felled;
    total.seconds += world.time;
    for (const [key, value] of Object.entries(world.stats)) total[key] = (total[key] ?? 0) + value;
  }
  const { felled, seconds, taken, ...sources } = total;
  const all = Object.values(sources).reduce((sum, value) => sum + value, 0);
  const shares = Object.entries(sources).filter(([, value]) => value / all > 0.03).sort((a, b) => b[1] - a[1])
    .map(([cause, value]) => `${cause} ${Math.round((value / all) * 100)}%`).join(", ");
  console.log(power.name.padEnd(13), `felled ${(felled / 12).toFixed(1)}`.padEnd(13), `lasted ${Math.round(seconds / 12)}s`.padEnd(12), shares);
}
