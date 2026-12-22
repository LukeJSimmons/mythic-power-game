require("./load.js");

const FIGHTS = 4, SECONDS = 40;
const KITS = [["cone", "none", "rush"], ["ring", "fallen", "leap"], ["line", "impact", "charge"], ["throw", "struck", "reel"]];
function strengthOf(power, level) {
  let felled = 0;
  for (let seed = 1; seed <= FIGHTS; seed++) {
    const random = makeRandom(seed), trip = new Trip(power, { random, unbeatable: true });
    Object.assign(trip, { earned: costOf(level) + 0.01, earn() {}, stepFight() {} });
    trip.setPlace({ ...TRIPS.fort[0], isCliff: false, drops: [], posts: TRIPS.fort[0].posts });
    trip.setPower(trip.hero, power);
    while (trip.time < SECONDS) {
      while (trip.foes.length < 10) {
        const angle = random() * Math.PI * 2;
        trip.add("hound", clamp(trip.hero.x + Math.cos(angle) * 330, 30, 1470), clamp(trip.hero.y + Math.sin(angle) * 330, 30, 870), { restsUntil: trip.time + 0.5 });
      }
      trip.step(1 / 60, playBot(trip, trip.hero));
    }
    felled += trip.felled / FIGHTS;
  }
  return felled;
}

const only = process.argv[2];
for (const law of Object.keys(LAWS).filter((one) => !only || one === only)) for (const bend of Object.keys(BENDS)) {
  const kit = KITS[(Object.keys(LAWS).indexOf(law) + Object.keys(BENDS).indexOf(bend)) % KITS.length];
  const power = findPower([law, bend, ...kit].join("-"));
  const felled = Array.from({ length: GROWTH.full }, (_, i) => strengthOf(power, i + 1));
  console.log(power.id.padEnd(38), "felled", felled.map((one) => one.toFixed(0).padStart(3)).join(" "), ` x${(felled.at(-1) / felled[0]).toFixed(1)}`);
}
