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
