const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
require("./load.js");
vm.runInThisContext(fs.readFileSync(path.join(__dirname, "demos.js"), "utf8"), "demos.js");

const run = (power, stepId) => {
  const demo = makeDemo(power, stepId), seen = { acted: false, reacted: false };
  for (let i = 0; i < demo.seconds * 60 - 2; i++) {
    demo.step(1 / 60);
    seen.acted ||= demo.world.seen.hits > 0 || demo.world.foes.some((foe) => foe.home && gap(foe, foe.home) > 15);
    seen.reacted ||= demo.world.reactions > 0;
  }
  return seen;
};
const powers = samplePowers();

for (const stepId of ["law", "hit", "dash"]) {
  test(`every ${stepId} demo shows something happening`, () => {
    const still = powers.filter((power) => !run(power, stepId).acted).map(({ id }) => id);
    assert.deepStrictEqual(still, []);
  });
}

test("every reaction demo sets its reaction off", () => {
  const silent = powers.filter((power) => power.reaction.lesson && !run(power, "reaction").reacted).map(({ id }) => id);
  assert.deepStrictEqual(silent, []);
});

test("a power with no reaction has no reaction step", () => {
  assert.deepStrictEqual(demoSteps(findPower("weight-steal-cone-none-rush")), ["law", "hit", "dash", "tip"]);
});
