const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
require("./load.js");

globalThis.addEventListener = () => {};
vm.runInThisContext(fs.readFileSync(path.join(__dirname, "controls.js"), "utf8") + "\nglobalThis.Controls = Controls;", "controls.js");

const canvas = { addEventListener() {}, setPointerCapture() {} };

function dashesAfter(pressTimes, seconds) {
  const controls = new Controls(canvas, []);
  const world = new World(findPower("weight-steal"), { random: makeRandom(1), waves: false });
  let dashes = 0;
  const dash = world.dash;
  world.dash = function (...args) { dashes++; return dash.apply(this, args); };
  const waiting = [...pressTimes];
  while (world.time < seconds) {
    if (world.time >= waiting[0]) { waiting.shift(); controls.key({ code: "Space", repeat: false }); }
    world.step(1 / 60, controls.read(world, null));
  }
  return dashes;
}

test("one press is one dash", () => assert.equal(dashesAfter([0.5], 8), 1));
test("pressing again during the recharge never repeats by itself", () => assert.ok(dashesAfter([0.5, 0.8, 1.2, 1.4], 10) <= 2));
test("a press just before the recharge ends still counts", () => assert.equal(dashesAfter([0.5, 1.4], 8), 2));

test("right click dashes once and never hits", () => {
  const controls = new Controls(canvas, []);
  const world = new World(findPower("weight-steal"), { waves: false });
  controls.mouseDown({ button: 2, offsetX: 0, offsetY: 0 });
  const first = controls.read(world, null), second = controls.read(world, null);
  assert.deepEqual([first.dash, first.hit, second.dash], [true, false, false]);
});
test("left click hits and never dashes", () => {
  const controls = new Controls(canvas, []);
  controls.mouseDown({ button: 0, offsetX: 0, offsetY: 0 });
  const { hit, dash } = controls.read(new World(findPower("weight-steal"), { waves: false }), null);
  assert.deepEqual([hit, dash], [true, false]);
});

const touch = (id, clientX, clientY) => ({ pointerType: "touch", pointerId: id, clientX, clientY, type: "pointerup", preventDefault() {} });
const wide = { ...canvas, clientWidth: 800 };
function makeButton(action) {
  const heard = {};
  return { dataset: { action }, addEventListener: (type, act) => { heard[type] = act; }, fire: (type, event) => heard[type]({ ...event, type }) };
}
const worldOf = (powerId) => new World(findPower(powerId), { waves: false });

test("the left thumb walks, further is faster, and a tiny slip does nothing", () => {
  const controls = new Controls(wide, []), world = worldOf("weight-steal");
  controls.down(touch(1, 200, 200));
  controls.move(touch(1, 204, 200));
  assert.equal(controls.read(world, null).x, 0);
  controls.move(touch(1, 226, 200));
  const slow = controls.read(world, null).x;
  controls.move(touch(1, 300, 200));
  assert.ok(slow > 0.2 && slow < 0.6 && controls.read(world, null).x > 0.99);
  controls.up(touch(1, 300, 200));
  assert.equal(controls.read(world, null).x, 0);
});

test("dragging the hit button aims it while the other thumb walks", () => {
  const hit = makeButton("hit"), controls = new Controls(wide, [hit]), world = worldOf("weight-steal");
  controls.down(touch(1, 200, 200));
  controls.move(touch(1, 120, 200));
  hit.fire("pointerdown", touch(2, 700, 300));
  hit.fire("pointermove", touch(2, 700, 240));
  const input = controls.read(world, null);
  assert.ok(input.hit && input.x < -0.9 && Math.abs(input.aim + Math.PI / 2) < 0.01);
  hit.fire("pointerup", touch(2, 700, 240));
  assert.equal(controls.read(world, null).hit, false);
});

test("a dash that aims goes when the button is let go, and others go at once", () => {
  for (const [powerId, atOnce] of [["weight-steal-cone-none-leap", false], ["weight-steal-cone-none-rush", true]]) {
    const dash = makeButton("dash"), controls = new Controls(wide, [dash]), world = worldOf(powerId);
    controls.read(world, null);
    dash.fire("pointerdown", touch(2, 700, 300));
    assert.equal(controls.read(world, null).dash, atOnce);
    dash.fire("pointermove", touch(2, 640, 300));
    assert.equal(controls.read(world, null).dash, false);
    dash.fire("pointerup", touch(2, 640, 300));
    const last = controls.read(world, null);
    assert.equal(last.dash, !atOnce);
    if (!atOnce) assert.ok(Math.abs(Math.abs(last.aim) - Math.PI) < 0.01);
  }
});

test("a controller walks, aims, hits and dashes once a press", () => {
  const controls = new Controls(wide, []), world = worldOf("weight-steal");
  const pad = (axes, ...down) => [{ connected: true, mapping: "standard", axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: down.includes(i), value: 0 })) }];
  assert.deepEqual(controls.poll(pad([1, 0, 0, 1], 0, 7)).sort(), ["a", "rt"]);
  const first = controls.read(world, null);
  assert.ok(first.x > 0.99 && first.hit && first.dash && Math.abs(first.aim - Math.PI / 2) < 0.01);
  controls.poll(pad([0, 0, 0, 0], 0, 7));
  const second = controls.read(world, null);
  assert.deepEqual([second.x, second.hit, second.dash], [0, true, false]);
});
