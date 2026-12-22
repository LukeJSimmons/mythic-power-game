const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
require("./load.js");
const files = ["controls.js", "events.js", "music.js", "sound.js", "feel.js", "coach.js", "qr.js"].map((name) => fs.readFileSync(path.join(__dirname, name), "utf8"));
globalThis.addEventListener ??= () => {};
vm.runInThisContext(`${files.join("\n")}\nObject.assign(globalThis, { Watcher, SOUNDS, LAW_SOUNDS, Ear, Feel, Coach, makeQr, heatOf });`);

function fight(powerId = "weight-steal", seconds = 12, look = () => {}) {
  const trip = new Trip(findPower(powerId), { random: makeRandom(4) }), watcher = new Watcher(), all = [];
  watcher.read(trip);
  while (trip.time < seconds && !trip.over) {
    trip.step(1 / 60, playBot(trip, trip.hero, true));
    const events = watcher.read(trip);
    all.push(...events);
    look(events, trip);
  }
  return { all, trip };
}

test("a fight tells of swings, hurts, warnings, law changes and falls", () => {
  const types = new Set(fight().all.map(({ type }) => type));
  for (const type of ["swing", "hurt", "warn", "law", "fell"]) assert.ok(types.has(type), type);
});

test("the copy sent to friends tells of the same things", () => {
  const trip = new Trip(findPower("weight-steal"), { random: makeRandom(4) });
  trip.hero.seat = 1;
  const sender = new Sender(), mirror = new Mirror(1), here = new Watcher(), there = new Watcher(), counts = { here: {}, there: {} };
  const count = (where, events) => events.forEach(({ type }) => { counts[where][type] = (counts[where][type] ?? 0) + 1; });
  sender.next(trip);
  mirror.take(JSON.parse(JSON.stringify(sender.whole())));
  for (let i = 0; i < 900 && !trip.over; i++) {
    trip.step(1 / 60, playBot(trip, trip.hero, true));
    if (i % 2) {
      mirror.take(JSON.parse(JSON.stringify(sender.next(trip))));
      count("here", here.read(trip));
      count("there", there.read(mirror.world));
    }
    mirror.glide(1 / 60);
  }
  assert.ok(counts.here.swing > 5);
  for (const [type, many] of Object.entries(counts.here)) assert.ok(Math.abs(many - (counts.there[type] ?? 0)) <= 1 + many * 0.1, `${type}: ${many} here, ${counts.there[type]} there`);
});

test("every law has its own low and high sound, and everything told has a sound", () => {
  for (const law of Object.keys(LAWS)) assert.ok(LAW_SOUNDS[law]?.low && LAW_SOUNDS[law]?.high, `${law} uses the plain sound`);
  for (const { type } of fight().all) assert.ok(SOUNDS[type], type);
});

test("a crowd of six stays quieter than its noise, and my own hits always come through", () => {
  const ear = new Ear(), hero = { x: 0, y: 0 };
  let others = 0, mine = 0;
  for (let now = 0; now < 10; now += 1 / 30) {
    for (let i = 0; i < 6; i++) if (ear.loudness({ type: "hurt", x: 60 * i, y: 50, size: 10 }, hero, now)) others++;
    if (Math.round(now * 30) % 18 === 0 && ear.loudness({ type: "swing", x: 0, y: 0, mine: true }, hero, now) === 1) mine++;
  }
  assert.ok(others / 10 < 16, `${others / 10} sounds a second`);
  assert.equal(mine, 17);
});

test("freezes are short and never run together", () => {
  const feel = new Feel({ isCalm: false }), hero = { x: 0, y: 0, facing: 0 };
  let frozen = 0;
  for (let now = 0; now < 5000; now += 10) {
    feel.take([{ type: "ouch", mine: true, size: 30, x: 0, y: 0 }], hero, now);
    if (feel.isFrozen(now)) frozen += 10;
  }
  assert.ok(frozen / 5000 < 0.2, `${frozen} ms of 5000`);
  const calm = new Feel({ isCalm: true });
  calm.take([{ type: "ouch", mine: true, size: 30, x: 0, y: 0 }], hero, 0);
  assert.ok(!calm.isFrozen(1) && calm.settle(0) === "");
});

test("the coach moves on as soon as each thing is done, and is quiet the next time", () => {
  let kept = null;
  const coach = new Coach({ learned: ({ knowsMoving, known }) => { kept = { knowsMoving, known: [...known] }; } });
  const said = new Set();
  fight("weight-steal", 40, (events, trip) => {
    coach.take(events, trip, { x: 1, y: 0 }, 1 / 60);
    said.add(coach.says(trip, "keys")?.title);
  });
  for (const title of ["Move with W A S D", "Click to hit", "Space or right click to dash", "Now try this"]) assert.ok(said.has(title), title);
  assert.deepEqual(kept, { knowsMoving: true, known: ["weight-steal-cone-none-rush"] });
  const later = new Coach(kept);
  later.take([], fight("weight-steal", 1).trip, null, 0.1);
  assert.equal(later.step, null);
});

const QR_PRINTS = ["859d44de27d0", "22daa0680f06", "33f408eecac8"];
test("the code to scan is the one a real reader read back", () => {
  const print = (text) => crypto.createHash("sha1").update(makeQr(text).map((row) => row.map(Number).join("")).join("\n")).digest("hex").slice(0, 12);
  assert.deepEqual(["http://10.0.0.5:4747", "http://192.168.100.100:4747", "https://some-long-words-here.trycloudflare.com/?x=12345"].map(print), QR_PRINTS);
  assert.equal(makeQr("x".repeat(200)), null);
});
