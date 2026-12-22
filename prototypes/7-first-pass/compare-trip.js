require("./load.js");

const LONGEST = 900;
function walk(id, seed, careful) {
  const trip = new Trip(findPower(id), { random: makeRandom(seed) });
  const sources = { cliff: 0 }, ends = [];
  let stage = 0;
  while (!trip.over && !trip.done && trip.time < LONGEST) {
    trip.step(1 / 60, walkTrip(trip, "", careful));
    if (trip.stage !== stage || (trip.won && ends.length === stage)) { ends.push(trip.time); stage = trip.stage; }
  }
  const { taken, ...stats } = trip.stats;
  const all = Object.values(stats).reduce((sum, value) => sum + value, 0);
  return { won: trip.won, stage: trip.stage, level: trip.rank, time: trip.time, taken, cliff: stats.pit / all, ends };
}

const only = process.argv[2], careful = process.argv[3] === "careful", TRIES = 5;
for (const law of Object.keys(LAWS).filter((one) => !only || one === only)) for (const bend of Object.keys(BENDS)) {
  const walks = Array.from({ length: TRIES }, (_, i) => walk(`${law}-${bend}`, i + 1, careful));
  const mean = (read) => walks.reduce((sum, one) => sum + read(one), 0) / TRIES;
  console.log(`${law} ${bend}`.padEnd(17), `won ${walks.filter(({ won }) => won).length}/${TRIES}`, `fell at ${walks.filter(({ won }) => !won).map(({ stage }) => stage + 1).join(",") || "-"}`.padEnd(18),
    `level ${mean((one) => one.level).toFixed(1)}`, `${(mean((one) => one.time) / 60).toFixed(1)} min`, `cliff ${Math.round(mean((one) => one.cliff) * 100)}%`, `stages ${[0, 1, 2, 3].map((i) => { const done = walks.filter(({ ends }) => ends[i]); return done.length ? Math.round(done.reduce((sum, { ends }) => sum + ends[i] - (ends[i - 1] ?? 0), 0) / done.length) : "-"; }).join("/")}s`, `hurt ${Math.round(mean((one) => one.taken))}`);
}
