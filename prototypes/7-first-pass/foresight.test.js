const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
require("./load.js");
vm.runInThisContext(`${fs.readFileSync(path.join(__dirname, "foresight.js"), "utf8")}\nglobalThis.Foresight = Foresight;`, "foresight.js");

const DELAY = 80, TICK = 1000 / 60;
const WOBBLE_COST = 0.03 * 225 * 2;
const still = { x: 0, y: 0, aim: 0, distance: 200, hit: false, dash: false };

function play(powerId, seconds, inputAt, { delay = DELAY, wobble = 0, prepare = () => {} } = {}) {
  const random = makeRandom(3);
  const room = new Room({ random: makeRandom(1), saved: { ann: { powerId, earned: 0 } } });
  const me = room.join("Ann");
  room.hear(me, { type: "go" });
  room.world.stepFight = () => {};
  prepare(room.world);
  const sender = new Sender(), mirror = new Mirror(me), foresight = new Foresight(mirror);
  const up = [], down = [], seen = [], late = () => delay + random() * wobble;
  sender.next(room.world);
  down.push([0, JSON.stringify(sender.whole())]);
  let pressed = {}, sentAt = 0;
  for (let tick = 1; tick * TICK < seconds * 1000; tick++) {
    const now = tick * TICK;
    while (up[0]?.[0] <= now) {
      const message = JSON.parse(up.shift()[1]), { hero } = room.seats.get(me);
      room.hear(me, message);
      Object.assign(hero, { heard: message.turn, heardAt: room.world.time });
    }
    room.step(TICK / 1000);
    if (tick % 2 === 0) down.push([Math.max(now + late(), down.at(-1)?.[0] ?? 0), JSON.stringify(sender.next(room.world))]);
    while (down[0]?.[0] <= now) {
      foresight.before();
      mirror.take(JSON.parse(down.shift()[1]));
      foresight.after();
    }
    mirror.glide(TICK / 1000);
    const input = { ...still, ...inputAt(now / 1000) };
    foresight.step(TICK / 1000, input);
    foresight.show();
    for (const action of ["hit", "dash"]) pressed[action] ||= input[action];
    sentAt += TICK;
    if (sentAt >= 25) {
      sentAt = 0;
      up.push([Math.max(now + late(), up.at(-1)?.[0] ?? 0), JSON.stringify({ type: "input", ...input, ...pressed, turn: foresight.sent() })]);
      pressed = {};
    }
    const { hero } = mirror.world, truth = room.seats.get(me).hero;
    seen.push({ time: now / 1000, x: hero.x, y: hero.y, realX: truth.x, realY: truth.y, slip: Math.hypot(foresight.slip.x, foresight.slip.y), isOwn: Boolean(foresight.own) });
  }
  return seen;
}

const at = (seen, time) => seen.find((one) => one.time >= time);
const jumps = (seen) => seen.slice(1).map((one, i) => Math.hypot(one.x - seen[i].x, one.y - seen[i].y));

test("my hero walks at once, long before the server answers", () => {
  const seen = play("weight-steal", 1.5, (time) => ({ x: time > 0.5 ? 1 : 0 }));
  const start = at(seen, 0.45);
  assert.ok(at(seen, 0.6).x - start.x > 8, "moves within a tenth of a second");
  assert.ok(at(seen, 0.57).realX - start.realX < 0.5, "while the server hasn't heard yet");
});

test("walking about is never corrected by more than a hair, even when the Wi-Fi wobbles", () => {
  const ways = [[1, 0], [0, 1], [-1, 0], [0.7, -0.7], [0, 0]];
  const seen = play("weight-steal", 6, (time) => { const [x, y] = ways[Math.floor(time * 2) % ways.length]; return { x, y }; }, { wobble: 30 });
  const settled = seen.filter(({ time }) => time > 0.5);
  assert.ok(Math.max(...settled.map(({ slip }) => slip)) < WOBBLE_COST, `slipped ${Math.max(...settled.map(({ slip }) => slip))}`);
  assert.ok(Math.max(...jumps(settled)) < 9, `jumped ${Math.max(...jumps(settled))}`);
});

test("standing still again, I'm exactly where the server says", () => {
  const seen = play("weight-steal", 3, (time) => ({ x: time > 0.5 && time < 1.4 ? 1 : 0 }));
  const end = seen.at(-1);
  assert.ok(Math.hypot(end.x - end.realX, end.y - end.realY) < 1);
});

for (const movementId of Object.keys(MOVEMENTS)) test(`${movementId} starts at once and ends where the server says`, () => {
  const seen = play(`weight-steal-cone-none-${movementId}`, 4, (time) => ({ dash: time > 1 && time < 1.02, x: movementId === "kick" ? 0 : time > 1 && time < 1.5 ? 1 : 0, distance: 200, aim: 0 }));
  const start = at(seen, 0.98), end = seen.at(-1);
  assert.ok(Math.hypot(at(seen, 1.13).x - start.x, at(seen, 1.13).y - start.y) > 20, "moves before the server could answer");
  assert.ok(Math.hypot(end.x - end.realX, end.y - end.realY) < 1.5, "ends in the right place");
  assert.ok(Math.max(...jumps(seen.filter(({ time }) => time > 0.5))) < 30, `no sudden jumps: ${Math.max(...jumps(seen.filter(({ time }) => time > 0.5)))}`);
});

test("being thrown by something I couldn't foresee slides instead of snapping", () => {
  const seen = play("weight-steal", 3, () => ({}), { prepare: (world) => { const step = world.step.bind(world); world.step = (dt) => { if (world.time < 1 && world.time + dt >= 1) world.push(world.hero, 0, 500); step(dt); }; } });
  const end = seen.at(-1);
  assert.ok(end.x > 150);
  assert.ok(Math.max(...jumps(seen.filter(({ time }) => time > 0.3))) < 16);
  assert.ok(Math.hypot(end.x - end.realX, end.y - end.realY) < 1);
});

test("looking ahead never changes the copy of the world", () => {
  const room = new Room({ random: makeRandom(1), saved: { ann: { powerId: "pull-bind-cone-none-reel", earned: 200 } } }), me = room.join("Ann");
  room.hear(me, { type: "go" });
  for (let i = 0; i < 200; i++) room.step(1 / 60);
  const sender = new Sender(), mirror = new Mirror(me), foresight = new Foresight(mirror);
  sender.next(room.world);
  mirror.take(JSON.parse(JSON.stringify(sender.whole())));
  const look = () => JSON.stringify(mirror.world.bodies.map((body) => packFields(body)));
  const before = look();
  foresight.after();
  for (let i = 0; i < 30; i++) foresight.step(1 / 60, { ...still, x: 1, hit: true, dash: i === 3 });
  assert.equal(look(), before);
  assert.ok(foresight.own);
});
