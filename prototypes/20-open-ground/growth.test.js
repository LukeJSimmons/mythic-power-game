const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const FILES = ["random.js", "laws.js", "bends.js", "shapes.js", "reactions.js", "movements.js", "powers.js", "training.js", "world.js", "growth.js", "skills.js"];
const SEES = "globalThis.see = { LAWS, BENDS, KINDS, World, GROW, GROW_COSTS, GROW_CURVE, GROW_PACE, GROW_PAYS, SKILLS, SKILL_MOST, SKILL_TASTE, findPower, skillLearn, skillForget, skillCost, skillSaving, skillBranches, skillTidy };";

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
const { GROW, GROW_COSTS, GROW_CURVE, GROW_PACE, GROW_PAYS, Tiny, findPower } = game;

function world({ power = "weight-store-cone-none-rush", skills = [] } = {}) {
  Object.assign(game.map, { home: true, danger: 0, region: "wood" });
  const made = new Tiny(findPower(power), { random: () => 0.5, waves: false });
  made.bodies = [made.hero];
  Object.assign(made.hero, { earned: 0, skills: Object.fromEntries(skills.map((id) => [id, true])) });
  return made;
}

test("the curve matches the plan's table, and each level takes longer than the last", () => {
  assert.equal(GROW.most, 100);
  assert.equal(GROW_COSTS.length, 99);
  for (let i = 1; i < GROW_COSTS.length; i++) assert.ok(GROW_COSTS[i] > GROW_COSTS[i - 1]);
  const minutes = (level) => GROW_COSTS.slice(0, level - 1).reduce((sum, cost) => sum + cost, 0) / GROW_CURVE.pointsAMinute;
  for (const [level, hours] of [[10, 1.5], [30, 10.5], [60, 38], [90, 82], [100, 100]]) assert.ok(Math.abs(minutes(level) / 60 / hours - 1) < 0.07, `level ${level} at ${minutes(level) / 60} hours`);
  for (const [level, spent] of [[2, 6], [10, 15], [30, 37], [60, 70], [90, 104], [100, 115]]) assert.equal(Math.round(GROW_COSTS[level - 2] / GROW_CURVE.pointsAMinute), spent);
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

const total = (level) => GROW_COSTS.slice(0, level - 1).reduce((sum, cost) => sum + cost, 0);

test("growth runs from new to level a hundred and stops, giving a point a level", () => {
  const made = world(), { hero } = made;
  assert.deepEqual([GROW.levelOf(hero), GROW.shareOf(hero), GROW.limitOf(hero), GROW.mightOf(hero), GROW.yieldOf(hero), GROW.pointsOf(hero)], [1, 0, 0.8, 1, 1, 0]);
  GROW.pay(made, hero, "tree", 1e7);
  assert.deepEqual([GROW.levelOf(hero), GROW.shareOf(hero), GROW.pointsOf(hero)], [100, 1, 99]);
  assert.ok(Math.abs(hero.limit - 1.4) < 1e-9 && Math.abs(GROW.mightOf(hero) - 1.6) < 1e-9 && GROW.yieldOf(hero) === 1.25);
});

test("level sets the highest grade, and how hard I pushed sets what I get", () => {
  const { hero } = world();
  for (const [level, best] of [[1, 1], [9, 1], [10, 2], [29, 2], [30, 3], [60, 4], [89, 4], [90, 5], [100, 5]]) {
    hero.earned = total(level);
    assert.equal(GROW.gradeOf(hero, 2), best, `level ${level}`);
    assert.equal(GROW.gradeOf(hero, -GROW.limitOf(hero)), best, `a full push at level ${level}`);
    assert.equal(GROW.gradeOf(hero, 0.5), 1);
  }
  assert.equal(GROW.marksOre(Object.assign(hero, { earned: total(29) })), false);
  assert.equal(GROW.marksOre(Object.assign(hero, { earned: total(30) })), true);
});

test("an older save never loses a level", () => {
  const { hero } = world();
  const ten = [400, 1200, 2500, 4500, 7000, 10500, 15000, 20500, 27000], before = [100, 195, 325];
  for (const [costs, paced] of [[ten, 400], [before, undefined]]) for (const level of [2, 3, 4]) {
    Object.assign(hero, { earned: costs.slice(0, level - 1).reduce((sum, cost) => sum + cost, 0), paced });
    GROW.repace(hero);
    assert.ok(GROW.levelOf(hero) >= level, `${paced} level ${level}`);
  }
  Object.assign(hero, { earned: 1e5, paced: 400 });
  GROW.repace(hero);
  assert.equal(hero.earned, 1e5);
  Object.assign(hero, { earned: 100, paced: GROW_PACE });
  GROW.repace(hero);
  assert.equal(hero.earned, 100);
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

test("a skill opens the next, each costs more the deeper it is, and what holds others up can't be taken back", () => {
  const { hero } = world();
  hero.earned = total(12);
  assert.equal(game.skillLearn(hero, "ripple"), false);
  assert.equal(game.skillLearn(hero, "echo"), false);
  assert.ok(["broad", "echo", "ripple"].every((id) => game.skillLearn(hero, id)));
  assert.equal(GROW.pointsOf(hero), 0);
  assert.equal(game.skillForget(hero, "echo"), false);
  assert.ok(["ripple", "echo", "broad"].every((id) => game.skillForget(hero, id)));
  assert.equal(GROW.pointsOf(hero), 11);
});

test("skills cost 1, 3 and 7 by depth, and the one I'm saving for fills", () => {
  const { hero } = world();
  assert.deepEqual(["handOn", "chain", "cascade", "together", "nonsense"].map(game.skillCost), [1, 3, 7, 3, 0]);
  hero.earned = total(3);
  assert.deepEqual({ ...game.skillSaving(hero, "ripple") }, { id: "ripple", need: 11, have: 2, share: 2 / 11 });
  hero.earned = total(3) + GROW_COSTS[2] / 2;
  assert.equal(game.skillSaving(hero, "ripple").share, 2.5 / 11);
  game.skillLearn(hero, "broad");
  assert.equal(game.skillSaving(hero, "ripple").need, 10);
  assert.equal(game.skillSaving(hero, "broad"), null);
  assert.equal(game.skillSaving(hero, "gone"), null);
});

test("old skills that don't fit the tree come back as points", () => {
  const { hero } = world();
  Object.assign(hero, { earned: total(4), skills: { broad: true, rebound: true, lost: true } });
  game.skillTidy(hero);
  assert.deepEqual({ ...hero.skills }, { broad: true });
  assert.equal(GROW.pointsOf(hero), 2);
});
