const test = require("node:test");
const assert = require("node:assert");
require("./load.js");

const valley = (id) => new Valley(findPower(id), { random: makeRandom(3) });

module.exports = (share, shares) => test(`powers work in the wood, share ${share + 1} of ${shares}`, () => {
  for (const power of samplePowers({ random: makeRandom(5) }).filter((_, i) => i % shares === share)) {
    const world = valley(power.id), tree = MAP.things(makeRandom(3)).find(({ kind }) => kind === "tree");
    Object.assign(world.hero, { x: tree.x + 60, y: tree.y });
    world.lookRound();
    for (let i = 0; i < 240; i++) world.step(1 / 60, { x: 0, y: 0, aim: Math.PI, distance: 60, hit: true, dash: i % 90 === 0 });
    for (const body of world.bodies) {
      assert.ok(Number.isFinite(body.x + body.y + body.z + body.vx + body.vy + body.r + body.mass) && !Number.isNaN(body.hp), `${power.id} broke a ${body.kind}`);
      assert.ok(body.kind === "shot" || (body.x >= 0 && body.y >= 0 && body.x <= MAP.width && body.y <= MAP.height), `${power.id} threw a ${body.kind} off the map`);
    }
  }
});
