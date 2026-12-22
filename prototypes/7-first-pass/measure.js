const { Worker, isMainThread, parentPort } = require("node:worker_threads");
require("./load.js");

const LISTS = [["law", LAWS], ["bend", BENDS], ["shape", SHAPES], ["reaction", REACTIONS], ["movement", MOVEMENTS]];
const LONGEST = 900, CROWD = 8, TRIAL_SECONDS = 10, TOUGHEST = 110;
const WANTED = { clumsy: [0, 0.49], fair: [0.4, 0.6], skilled: [0.9, 1], third: [0.75, 1], fight: [30, 75], boss: [45, 90], level: 1.25, part: [0.5, 2], party: 0.2 };

const tripIds = () => (typeof TRIPS === "undefined" ? [""] : Object.keys(TRIPS));

class Watched extends Trip {
  think(foe, dt) { this.blame(foe.kind, () => super.think(foe, dt)); }

  fly(shot, dt) { this.blame(shot.owner?.kind ?? "shot", () => super.fly(shot, dt)); }

  blame(kind, act) {
    const before = this.blamed;
    this.blamed = kind;
    act();
    this.blamed = before;
  }

  hurt(body, amount, cause, passed) {
    const before = body.hp;
    super.hurt(body, amount, cause, passed);
    if (body.kind !== "hero" || body === this.ally || !(body.hp < before)) return;
    const from = this.blamed ?? (cause === "pit" ? "falling" : `${cause}`);
    (this.harm ??= {})[from] = (this.harm[from] ?? 0) + before - body.hp;
  }
}

function walkOnce({ powers, skill, seed, trip: tripId, earned }) {
  const [first, ...others] = powers.map((id) => findPower(id));
  const ally = first.reaction.needsAlly && !others.length ? findPower(HELPER) : null;
  const trip = new Watched(first, { ...(tripId ? { trip: tripId } : {}), random: makeRandom(seed), earned, ally });
  for (const power of others) trip.addPlayer(power, { earned });
  const places = [], random = makeRandom(seed + 99);
  let place = null, stage = null;
  while (!trip.over && !trip.done && trip.time < LONGEST) {
    if (trip.stage !== stage) {
      stage = trip.stage;
      place = { name: trip.place.name, isBoss: (trip.place.waves ?? []).some((wave) => Object.keys(wave).some((kind) => KINDS[kind]?.isBoss)), fights: (trip.place.waves ?? []).length > 0, from: trip.time, harm: trip.harm = {} };
      places.push(place);
    }
    if (trip.cleared) place.seconds ??= trip.time - place.from;
    for (const hero of trip.players) {
      const forks = forksOf(hero.power.bendId);
      hero.input = walkTrip(trip, forks.length ? pick(forks, random) : "", skill, hero);
    }
    trip.step(1 / 60);
    if (trip.slowFor) trip.slowFor = 0;
  }
  return { won: trip.won, isStuck: trip.time >= LONGEST, places: places.map(({ name, isBoss, fights, seconds, harm }) => ({ name, isBoss, fights, seconds, harm })), level: trip.rank, earned: trip.earned, stuckWith: trip.time < LONGEST ? "" : [trip.hero, ...trip.foes].map(({ kind, x, y, z, hp }) => `${kind} ${[x, y, z, hp].map(Math.round)}`).join("; "), cliff: trip.stats.pit, all: Object.entries(trip.stats).reduce((sum, [cause, harm]) => (cause === "taken" ? sum : sum + harm), 0) };
}

function walkSeries(job) {
  const trips = [];
  let earned = 0;
  for (let i = 0; i < (job.series ?? 1); i++) {
    trips.push(walkOnce({ ...job, skill: i && job.skill === "fair" ? "practised" : job.skill, seed: job.seed * 10 + i, earned }));
    earned = trips[i].earned;
  }
  return trips;
}

function strengthAt(power, level, seed) {
  const random = makeRandom(seed), trip = new Trip(power, { random, unbeatable: true, earned: costOf(level) + 0.01, ally: power.reaction.needsAlly ? findPower(HELPER) : null });
  Object.assign(trip, { stepFight() {}, earn() {} });
  trip.setPlace(EMPTY_ROOM);
  trip.bodies = trip.heroes;
  for (const hero of trip.heroes) Object.assign(hero, EMPTY_ROOM.start);
  trip.setPower(trip.hero, power);
  const hurt = trip.hurt.bind(trip);
  let total = 0;
  trip.hurt = (body, amount, cause, passed) => {
    const before = body.hp;
    hurt(body, amount, cause, passed);
    if (body.isFoe && body.hp < before) total += before - Math.max(0, body.hp);
  };
  while (trip.time < TRIAL_SECONDS) {
    while (trip.foes.length < CROWD) {
      const angle = random() * Math.PI * 2;
      trip.add("hound", clamp(trip.hero.x + Math.cos(angle) * 190, 30, 1370), clamp(trip.hero.y + Math.sin(angle) * 190, 30, 970), { hp: TOUGHEST, maxHp: TOUGHEST, restsUntil: trip.time + 0.3 });
    }
    trip.step(1 / 60, playBot(trip, trip.hero, "fair"));
  }
  return total / TRIAL_SECONDS;
}

const WORK = {
  walk: walkSeries,
  strength: ({ powers: [id], seed }) => Array.from({ length: GROWTH.full }, (_, i) => strengthAt(findPower(id), i + 1, seed)),
};

function coveringPowers(random) {
  const ids = LISTS.map(([, list]) => Object.keys(list)), open = new Set(), rows = [];
  const pairKey = (i, a, j, b) => (i < j ? `${i}:${a} ${j}:${b}` : `${j}:${b} ${i}:${a}`);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (const a of ids[i]) for (const b of ids[j]) open.add(pairKey(i, a, j, b));
  while (open.size) {
    const row = [];
    const [one, two] = pick([...open], random).split(" ").map((text) => text.split(":"));
    row[one[0]] = one[1];
    row[two[0]] = two[1];
    for (const i of ids.keys()) {
      if (row[i]) continue;
      const fresh = (part) => row.reduce((sum, other, j) => sum + (other && open.has(pairKey(i, part, j, other)) ? 1 : 0), 0);
      const most = Math.max(...ids[i].map(fresh));
      row[i] = pick(ids[i].filter((part) => fresh(part) === most), random);
    }
    for (let i = 0; i < row.length; i++) for (let j = i + 1; j < row.length; j++) open.delete(pairKey(i, row[i], j, row[j]));
    rows.push(row.join("-"));
  }
  return rows;
}

function runAll(jobs, workers, seconds) {
  const until = Date.now() + seconds * 1000, results = [];
  let next = 0;
  return Promise.all(Array.from({ length: Math.min(workers, jobs.length) }, () => new Promise((done, fail) => {
    const worker = new Worker(__filename);
    const give = () => {
      if (next >= jobs.length || Date.now() > until) return void worker.terminate().then(done);
      worker.postMessage(jobs[next++]);
    };
    worker.on("message", ({ job, answer }) => { results.push({ ...job, answer }); give(); });
    worker.on("error", fail);
    give();
  }))).then(() => results);
}

const mean = (list) => list.reduce((sum, one) => sum + one, 0) / (list.length || 1);
const percent = (share) => `${Math.round(share * 100)}%`;
const flags = [];
const flag = (text) => { flags.push(text); return " <"; };
const inRange = (value, [low, high]) => value >= low && value <= high;
const heading = (text) => console.log(`\n${text}`);
const rowOf = (...cells) => console.log(cells.map((cell, i) => (i ? String(cell).padStart(9) : String(cell).padEnd(22))).join(" "));

function reportHits() {
  heading("Plain hits to fell each foe, by level");
  rowOf("", ...Array.from({ length: GROWTH.full }, (_, i) => i + 1));
  for (const kind of Object.keys(WORTH)) {
    const hits = Array.from({ length: GROWTH.full }, (_, i) => {
      const trip = new Trip(findPower("weight-steal"), { random: makeRandom(1), earned: costOf(i + 1) + 0.01 });
      trip.setPlace(EMPTY_ROOM);
      const foe = trip.add(kind, 600, 500);
      const before = foe.hp;
      trip.hurt(foe, HIT.damage, "hit");
      return Math.ceil(before / (before - foe.hp));
    });
    rowOf(kind, ...hits);
    if (kind === "hound" && (hits[0] !== 4 || hits[3] > 2)) flag(`A hound takes ${hits[0]} hits at level 1 and ${hits[3]} at level 4 (wanted 4 and 2)`);
  }
}

function reportTrips(walks, title) {
  if (!walks.length) return;
  heading(title);
  rowOf("", "trips", "1st won", "2nd won", "3rd won", "fell in", "level", "off edge");
  for (const skill of Object.keys(SKILLS)) {
    const mine = walks.filter((job) => job.skill === skill);
    if (!mine.length) continue;
    const won = [0, 1, 2].map((i) => { const some = mine.filter(({ answer }) => answer[i]); return some.length ? mean(some.map(({ answer }) => (answer[i].won ? 1 : 0))) : null; });
    const firsts = mine.map(({ answer }) => answer[0]), lost = firsts.filter((one) => !one.won);
    const fell = [...new Set(lost.map(({ places }) => places.length))].sort().map((n) => `${n}:${lost.filter(({ places }) => places.length === n).length}`).join(" ");
    let mark = inRange(won[0], WANTED[skill]) ? "" : flag(`A ${skill} player wins ${percent(won[0])} of first trips (wanted ${WANTED[skill].map(percent).join(" to ")})`);
    if (skill === "fair" && won[2] !== null && !inRange(won[2], WANTED.third)) mark = flag(`A fair player wins ${percent(won[2])} of third trips (wanted ${percent(WANTED.third[0])} or more)`);
    rowOf(skill + mark, mine.length, ...won.map((one) => (one === null ? "-" : percent(one))), fell || "-", mean(firsts.map(({ level }) => level)).toFixed(1), percent(mean(firsts.map(({ cliff, all }) => cliff / (all || 1)))));
  }
  const stuck = walks.flatMap(({ powers, skill, answer }) => answer.filter(({ isStuck }) => isStuck).map(({ places, stuckWith }) => `${skill} ${powers[0]} in ${places.at(-1).name} (${stuckWith})`));
  if (stuck.length) flag(`${stuck.length} trips never ended: ${stuck.slice(0, 3).join(" / ")}`);
}

function reportPlaces(walks) {
  const places = walks.flatMap(({ answer }) => answer[0].places).filter(({ fights }) => fights);
  if (!places.length) return;
  heading("Each place, for a fair player's first trip");
  rowOf("", "seconds", "harm", "from");
  for (const name of new Set(places.map((place) => place.name))) {
    const mine = places.filter((place) => place.name === name), cleared = mine.filter(({ seconds }) => seconds);
    const seconds = mean(cleared.map((one) => one.seconds)), wanted = mine[0].isBoss ? WANTED.boss : WANTED.fight;
    const harm = {};
    for (const one of mine) for (const [from, much] of Object.entries(one.harm)) harm[from] = (harm[from] ?? 0) + much / mine.length;
    const total = Object.values(harm).reduce((sum, one) => sum + one, 0);
    const mark = inRange(seconds, wanted) ? "" : flag(`${name} takes ${Math.round(seconds)} seconds (wanted ${wanted.join(" to ")})`);
    rowOf(name + mark, Math.round(seconds), Math.round(total), "  " + Object.entries(harm).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([from, much]) => `${from} ${Math.round(much)}`).join(", "));
  }
}

function reportLevels(trials) {
  if (!trials.length) return;
  heading("Strength at each level (harm a second into a crowd of tough foes that never thins)");
  const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
  const levels = Array.from({ length: GROWTH.full }, (_, i) => middle(trials.map(({ answer }) => answer[i])));
  rowOf("", ...levels.map((_, i) => i + 1));
  rowOf("middle power", ...levels.map((one) => Math.round(one)));
  rowOf("times the last", "-", ...levels.slice(1).map((one, i) => {
    const times = one / levels[i];
    if (times < WANTED.level) flag(`Level ${i + 2} (${partAt(i + 2)}) adds ${percent(times - 1)} (wanted ${percent(WANTED.level - 1)} or more)`);
    return times.toFixed(2);
  }));
}

function reportParts(trials, walks) {
  const firsts = walks.map(({ powers: [id], answer }) => ({ parts: id.split("-"), score: answer[0].won ? 1 : 0 }));
  const strengths = trials.map(({ powers: [id], answer }) => ({ parts: id.split("-"), score: Math.log(mean(answer.map((one, i) => one / 1.3 ** i)) + 1) }));
  if (!strengths.length) return;
  const base = mean(strengths.map(({ score }) => score)), offs = LISTS.map(() => ({}));
  for (const [i, [name, list]] of LISTS.entries()) {
    heading(`Every ${name}: first trips won by a fair player, and strength beside the average`);
    const rates = Object.fromEntries(Object.keys(list).map((id) => [id, firsts.filter(({ parts }) => parts[i] === id).map(({ score }) => score)]));
    const usual = mean(Object.values(rates).filter((one) => one.length).map(mean));
    for (const id of Object.keys(list)) {
      const mine = strengths.filter(({ parts }) => parts[i] === id).map(({ score }) => score);
      offs[i][id] = mine.length ? mean(mine) - base : 0;
      const won = mean(rates[id]), many = rates[id].length, times = won / (usual || 1), doubt = Math.sqrt((usual * (1 - usual)) / (many || 1)) / (usual || 1);
      let mark = "";
      if (many && usual && !inRange(times, WANTED.part)) {
        const isSure = Math.abs(times - 1) > doubt * 2;
        mark = isSure ? flag(`${name} ${id} wins ${percent(won)} against ${percent(usual)} (${many} trips)`) : " ?";
      }
      rowOf(`  ${id}${mark}`, many ? percent(won) : "-", `x${times.toFixed(2)}`, `n${many}`, `hits x${Math.exp(offs[i][id]).toFixed(2)}`);
    }
  }
  const pairs = new Map();
  for (const { parts, score } of strengths) {
    const left = score - base - parts.reduce((sum, id, i) => sum + offs[i][id], 0);
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const key = `${parts[i]} + ${parts[j]}`;
      pairs.set(key, [...(pairs.get(key) ?? []), left]);
    }
  }
  const ranked = [...pairs].map(([key, list]) => ({ key, many: list.length, off: mean(list) * Math.sqrt(list.length / (list.length + 1)) })).sort((a, b) => a.off - b.off);
  const possible = LISTS.reduce((sum, [, list], i) => sum + LISTS.slice(i + 1).reduce((more, [, other]) => more + Object.keys(list).length * Object.keys(other).length, 0), 0);
  heading(`Pairs tried: ${pairs.size} of ${possible}`);
  if (pairs.size < possible) flag(`${possible - pairs.size} pairs were not tried in time (give it more --seconds)`);
  heading("Pairs furthest from what their parts suggest (strength)");
  const show = ({ key, off, many }) => `${key} x${Math.exp(off).toFixed(2)} (${many})`;
  console.log("  weak:   " + ranked.slice(0, 5).map(show).join(", "));
  console.log("  strong: " + ranked.slice(-5).reverse().map(show).join(", "));
  const byPower = [...trials].map(({ powers: [id], answer }) => ({ id, felled: mean(answer) })).sort((a, b) => a.felled - b.felled);
  console.log("  weakest powers:   " + byPower.slice(0, 4).map(({ id, felled }) => `${id} ${Math.round(felled)}`).join(", "));
  console.log("  strongest powers: " + byPower.slice(-4).reverse().map(({ id, felled }) => `${id} ${Math.round(felled)}`).join(", "));
}

function reportParty(walks) {
  if (!walks.length) return;
  heading("How many are playing (all fair, first trip)");
  rowOf("players", "trips", "won", "minutes", "seconds in each place");
  let alone = null;
  for (const many of [...new Set(walks.map(({ powers }) => powers.length))].sort()) {
    const mine = walks.filter(({ powers }) => powers.length === many).map(({ answer }) => answer[0]);
    const won = mean(mine.map((one) => (one.won ? 1 : 0)));
    alone ??= { won, many };
    const names = [...new Set(mine.flatMap(({ places }) => places.filter(({ fights }) => fights).map(({ name }) => name)))];
    const seconds = names.map((name) => { const done = mine.flatMap(({ places }) => places.filter((place) => place.name === name && place.seconds)); return done.length ? Math.round(mean(done.map((place) => place.seconds))) : "-"; });
    const doubt = Math.sqrt(0.25 / mine.length);
    const mark = many !== alone.many && Math.abs(won - alone.won) > Math.max(WANTED.party, doubt * 1.5) ? flag(`${many} players win ${percent(won)} against ${percent(alone.won)} alone`) : "";
    rowOf(many + mark, mine.length, percent(won), (seconds.reduce((sum, one) => sum + (Number(one) || 0), 0) / 60).toFixed(1), "  " + seconds.join(" / "));
  }
}

function jobsFor({ what, players, skill, trip, only, seed }) {
  const random = makeRandom(seed), wants = (one) => !what.length || what.includes(one);
  const covering = coveringPowers(random);
  while (covering.length < 90) covering.push(...coveringPowers(random));
  const powers = only ? covering.map((id) => id.split("-")).map((parts) => { const i = LISTS.findIndex(([, list]) => Object.hasOwn(list, only)); parts[i] = only; return parts.join("-"); }) : covering;
  const party = (id, many) => [id, ...Array.from({ length: many - 1 }, () => randomPower(random).id)];
  const queues = [];
  const walk = (list, one) => queues.push(list.map((id, i) => ({ type: "walk", trip, seed: seed * 1000 + i, ...one, powers: party(id, one.many ?? players) })));
  if (wants("trips") || wants("parts")) queues.push(powers.map((id, i) => ({ type: "walk", trip, seed: seed * 1000 + i, skill: skill ?? "fair", series: i % 3 ? 1 : 3, group: "trips", powers: party(id, players) })));
  if (wants("trips") && !skill) for (const other of ["clumsy", "skilled"]) walk(powers.filter((_, i) => i % 2), { skill: other, group: "trips" });
  if (wants("levels") || wants("parts")) queues.push(powers.map((id, i) => ({ type: "strength", powers: [id], seed: seed + i })));
  if (wants("party") && players === 1) for (const many of [1, 2, 3, 4, 6]) walk(powers.slice(0, 20), { skill: "fair", many, group: "party" });
  const jobs = queues.flatMap((queue) => queue.map((job, i) => ({ job, at: (i + 0.5) / queue.length })));
  return jobs.sort((a, b) => a.at - b.at).map(({ job }) => job);
}

function optionsFrom(words) {
  const options = { what: [], players: 1, jobs: 4, seconds: 50, seed: 1, trip: "", only: null, skill: null };
  for (let i = 0; i < words.length; i++) {
    const name = words[i].replace(/^--/, "");
    if (name === words[i]) options.what.push(name);
    else options[name] = ["trip", "only", "skill"].includes(name) ? words[++i] : Number(words[++i]);
  }
  return options;
}

async function main() {
  const options = optionsFrom(process.argv.slice(2)), from = Date.now();
  const trips = options.trip ? [options.trip] : tripIds();
  options.trip = trips[0];
  const jobs = options.what.join() === "hits" ? [] : jobsFor(options);
  const results = await runAll(jobs, options.jobs, options.seconds);
  console.log(`${options.trip || "The fort"}: ${results.length} of ${jobs.length} runs in ${Math.round((Date.now() - from) / 1000)} seconds. These are computer players, not people.`);
  if (trips.length > 1) console.log(`Other trips: ${trips.slice(1).join(", ")} (use --trip)`);
  const walks = results.filter(({ group }) => group === "trips"), trials = results.filter(({ type }) => type === "strength");
  const fair = walks.filter(({ skill }) => skill === (options.skill ?? "fair"));
  reportHits();
  reportTrips(walks, `Trips won, ${options.players} playing`);
  reportPlaces(fair);
  reportParty(results.filter(({ group }) => group === "party"));
  reportLevels(trials);
  reportParts(trials, fair);
  heading(flags.length ? `Out of range (${flags.length})` : "Everything is in range");
  for (const text of flags) console.log(`  ${text}`);
}

if (isMainThread) main();
else parentPort.on("message", (job) => parentPort.postMessage({ job, answer: WORK[job.type](job) }));
