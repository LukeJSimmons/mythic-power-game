const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const FILES = ["random.js", "laws.js", "bends.js", "shapes.js", "reactions.js", "movements.js", "powers.js", "training.js", "world.js", "growth.js", "skills.js"];
const SEES = "globalThis.see = { LAWS, BENDS, KINDS, World, GROW, GROW_COSTS, GROW_PAYS, SKILLS, SKILL_MOST, SKILL_TASTE, findPower, skillLearn, skillForget, skillBranches, skillTidy };";

function load() {
  const map = { home: true, danger: 0, region: "wood" };
  const sandbox = vm.createContext({ console, MAP: { isHome: () => map.home, dangerAt: () => map.danger, regionAt: () => map.region } });
  for (const file of FILES) vm.runInContext(fs.readFileSync(path.join(__dirname, file), "utf8"), sandbox, file);
  vm.runInContext(SEES, sandbox);
  vm.runInContext(`
    KINDS.lump = { r: 18, hp: 1000, mass: 1, walkSpeed: 0, grip: 400 };
    see.Tiny = class extends World {
      skillsOf(hero, hook) { return Object.keys(hero?.skills ?? {}).map((id) => SKILLS[id]).filter((skill) => skill[hook]); }
      each(hero, hook, ...rest) { for (const skill of this.skillsOf(hero, hook)) this.as(hero, () => skill[hook](this, hero, ...rest)); }
      by(hero, hook, start, body) { return this.skillsOf(hero, hook).reduce((value, skill) => skill[hook](this, hero, body, value), start); }
      change(body, law, target, seconds, passed) {
        const hero = this.acting;
        super.change(body, law, hero ? this.by(hero, "target", target, body) : target, hero ? this.by(hero, "seconds", seconds, body) : seconds, passed);
        if (hero && body.dials[law]) Object.assign(body.dials[law], { by: hero, law });
      }
      turnDials(body, dt) {
        super.turnDials(body, dt);
        for (const [law, dial] of Object.entries(body.dials)) if (!dial.level && !dial.target) delete body.dials[law];
      }
      fades(body, { by, law, target }) { if (by) this.each(by, "ended", body, law, target); }
      strike(blow) {
        blow.struck ??= new Set();
        const before = new Set(blow.again ? [] : blow.struck);
        this.strikes = (this.strikes ?? 0) + 1;
        super.strike(blow);
        this.each(blow.hero, "struck", [...blow.struck].filter((body) => !before.has(body)), blow.area.center, blow);
      }
      step(dt, input) {
        super.step(dt, input);
        for (const hero of this.players) this.each(hero, "step", dt);
      }
      think() {}
    };`, sandbox);
  return { ...sandbox.see, map };
}

const game = load();
const { GROW, GROW_COSTS, GROW_PAYS, Tiny, findPower } = game;

function world({ power = "weight-store-cone-none-rush", skills = [] } = {}) {
  Object.assign(game.map, { home: true, danger: 0, region: "wood" });
  const made = new Tiny(findPower(power), { random: () => 0.5, waves: false });
  made.bodies = [made.hero];
  Object.assign(made.hero, { earned: 0, skills: Object.fromEntries(skills.map((id) => [id, true])) });
  return made;
}

test("ten levels, each dearer than the last, in six hours of the best work without a pause", () => {
  assert.equal(GROW.most, 10);
  for (let i = 1; i < GROW_COSTS.length; i++) assert.ok(GROW_COSTS[i] > GROW_COSTS[i - 1]);
  const minutes = GROW_COSTS.reduce((sum, cost) => sum + cost, 0) / 250;
  assert.ok(minutes > 300 && minutes < 420, `${minutes} minutes at 250 a minute`);
});

test("danger pays more, and firsts pay once", () => {
  assert.ok(GROW_PAYS.brute > GROW_PAYS.archer && GROW_PAYS.archer > GROW_PAYS.hound && GROW_PAYS.hound > GROW_PAYS.tree);
  const made = world(), { hero } = made;
  const first = GROW.pay(made, hero, "tree"), second = GROW.pay(made, hero, "tree");
  assert.ok(first > second);
  assert.equal(second, GROW_PAYS.tree);
  game.map.region = "ridge";
  assert.ok(GROW.pay(made, hero, "tree") > second);
});

test("growth runs from new to level ten and stops", () => {
  const made = world(), { hero } = made;
  assert.deepEqual([GROW.levelOf(hero), GROW.shareOf(hero), GROW.limitOf(hero), GROW.mightOf(hero), GROW.pointsOf(hero)], [1, 0, 0.8, 1, 0]);
  GROW.pay(made, hero, "tree", 100000);
  assert.deepEqual([GROW.levelOf(hero), GROW.shareOf(hero), GROW.pointsOf(hero)], [10, 1, 9]);
  assert.ok(Math.abs(hero.limit - 1.4) < 1e-9 && Math.abs(GROW.mightOf(hero) - 1.6) < 1e-9);
});

test("a save from before levelling slowed keeps its level", () => {
  const { hero } = world();
  for (const [earned, level, share] of [[0, 1, 0], [100, 2, 0], [100 + 195 + 325 / 2, 3, 0.5], [99999, 10, 1]]) {
    Object.assign(hero, { earned });
    delete hero.paced;
    GROW.repace(hero);
    assert.deepEqual([GROW.levelOf(hero), GROW.shareOf(hero)], [level, share]);
    const { earned: kept } = hero;
    hero.paced = GROW_COSTS[0];
    GROW.repace(hero);
    assert.equal(hero.earned, kept);
  }
});

test("points buy skills, and come back only at home", () => {
  const { hero } = world();
  assert.equal(game.skillLearn(hero, "broad"), false);
  hero.earned = GROW_COSTS[0];
  assert.equal(game.skillLearn(hero, "broad"), true);
  assert.equal(game.skillLearn(hero, "echo"), false);
  game.map.home = false;
  assert.equal(game.skillForget(hero, "broad"), false);
  game.map.home = true;
  assert.equal(game.skillForget(hero, "broad"), true);
  assert.equal(GROW.pointsOf(hero), 1);
});

test("a skill opens the next, the last costs two, and what holds others up can't be taken back", () => {
  const { hero } = world();
  hero.earned = GROW_COSTS.slice(0, 4).reduce((sum, cost) => sum + cost, 0);
  assert.equal(game.skillLearn(hero, "ripple"), false);
  assert.equal(game.skillLearn(hero, "echo"), false);
  assert.ok(["broad", "echo", "ripple"].every((id) => game.skillLearn(hero, id)));
  assert.equal(GROW.pointsOf(hero), 0);
  assert.equal(game.skillForget(hero, "echo"), false);
  assert.ok(["ripple", "echo", "broad"].every((id) => game.skillForget(hero, id)));
  assert.equal(GROW.pointsOf(hero), 4);
});

test("nine points finish two branches with one left over", () => {
  const { hero } = world();
  hero.earned = 1e6;
  for (const id of ["broad", "echo", "ripple", "handOn", "chain", "cascade", "together"]) assert.ok(game.skillLearn(hero, id), id);
  assert.equal(GROW.pointsOf(hero), 0);
});

test("old skills that don't fit the tree come back as points", () => {
  const { hero } = world();
  Object.assign(hero, { earned: GROW_COSTS[0] + GROW_COSTS[1] + GROW_COSTS[2], skills: { broad: true, rebound: true, lost: true } });
  game.skillTidy(hero);
  assert.deepEqual({ ...hero.skills }, { broad: true });
  assert.equal(GROW.pointsOf(hero), 2);
});
