const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

for (const file of ["vocabulary.js", "generator.js"])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"), file);

const powers = Array.from({ length: 20000 }, (_, index) => forgePower(index * 7919 + 1));
const skillsOf = (power) => power.branches.flatMap(({ root, forks }) =>
  [root, ...forks, ...forks.map((fork) => fork.capstone)]);

test("the same seed always forges the same power", () => {
  assert.deepStrictEqual(JSON.stringify(forgePower(48213)), JSON.stringify(forgePower(48213)));
});

test("every power stays inside the budget", () => {
  for (const power of powers) assert.ok(power.price >= BUDGET.min && power.price <= BUDGET.max);
});

test("no power contains clashing blocks or an impossible target", () => {
  for (const { blocks } of powers) {
    assert.ok(!hasClash(blocks));
    assert.ok(validTargets(blocks.verb, blocks.trigger).includes(blocks.target));
  }
});

test("every block in the vocabulary actually appears", () => {
  const lists = { trigger: TRIGGERS, verb: VERBS, property: PROPERTIES, target: TARGETS, twist: TWISTS, law: LAWS, drawback: DRAWBACKS };
  for (const [slot, list] of Object.entries(lists))
    for (const block of list)
      assert.ok(powers.some((power) => power.blocks[slot] === block), `${slot} ${block.id} never appears`);
});

test("laws that shape your own power use its property", () => {
  for (const { blocks } of powers)
    if (blocks.law.ownProperty) assert.strictEqual(blocks.lawProperty, blocks.property);
});

test("every tree has 15 different skills", () => {
  for (const power of powers) {
    assert.strictEqual(new Set(skillsOf(power).map((skill) => skill.id)).size, 15);
  }
});

test("no text has holes in it", () => {
  for (const power of powers) {
    const text = [power.name, power.effect, power.twist, power.drawback, power.law, power.play,
      ...skillsOf(power).flatMap((skill) => [skill.name, skill.text])].join(" ");
    assert.doesNotMatch(text, /undefined|null|NaN|\[object|=>/);
  }
});

test("duplicates are rare and there are millions of powers", () => {
  const repeats = powers.length - new Set(powers.map((power) => power.key)).size;
  console.log(`${countPowers().toLocaleString("en")} possible powers, ${repeats} repeats in ${powers.length} seeds`);
  assert.ok(repeats < powers.length * 0.02);
  assert.ok(countPowers() > 1_000_000);
});

if (process.argv.includes("--samples"))
  for (const power of powers.slice(0, 14)) {
    console.log(`\n${power.name} [${power.price}]\n${power.effect} ${power.twist}\nCost: ${power.drawback}\nLaw: ${power.law}\n${power.play}`);
    for (const skill of skillsOf(power).slice(0, 5)) console.log(`  - ${skill.operation}: ${skill.name}: ${skill.text}`);
  }
