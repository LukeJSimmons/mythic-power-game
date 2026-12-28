const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const FILES = ["random.js", "laws.js", "bends.js", "shapes.js", "reactions.js", "movements.js", "powers.js", "training.js", "world.js", "growth.js", "skills.js"];
const SEES = "globalThis.see = { LAWS, BENDS, KINDS, World, GROW, GROW_COSTS, GROW_PAYS, SKILLS, SKILL_MOST, findPower, skillLearn, skillForget, skillBranches, skillTidy };";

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
const { LAWS, BENDS, GROW, GROW_COSTS, GROW_PAYS, SKILLS, SKILL_MOST, Tiny, findPower } = game;

function world({ power = "weight-store-cone-none-rush", skills = [] } = {}) {
  Object.assign(game.map, { home: true, danger: 0, region: "wood" });
  const made = new Tiny(findPower(power), { random: () => 0.5, waves: false });
  made.bodies = [made.hero];
  Object.assign(made.hero, { earned: 0, skills: Object.fromEntries(skills.map((id) => [id, true])) });
  return made;
}
const lump = (made, x = 60, y = 0) => made.add("lump", made.hero.x + x, made.hero.y + y, { isFoe: true });
const run = (made, seconds) => { for (let i = 0; i < seconds * 60; i++) made.step(1 / 60, { x: 0, y: 0, aim: 0, distance: 60 }); };
const changes = (made, body, target, seconds) => made.as(made.hero, () => made.change(body, made.hero.law, target, seconds));

test("five branches of three or more, each worded by the power", () => {
  assert.deepEqual([...game.skillBranches()], ["Reach", "Hold", "Force", "Self", "Share"]);
  const powers = Object.keys(LAWS).map((law) => findPower(`${law}-store`));
  for (const branch of game.skillBranches()) {
    const skills = Object.values(SKILLS).filter((skill) => skill.branch === branch);
    assert.ok(skills.length >= 3 && skills.filter(({ needs }) => !needs).length === 1 && skills.filter(({ cost }) => cost === 2).length === 1);
    assert.ok(skills.every(({ needs }) => !needs || SKILLS[needs].branch === branch));
  }
  for (const skill of Object.values(SKILLS)) {
    const texts = powers.map((power) => skill.text(power));
    assert.equal(new Set(texts).size, powers.length, skill.name);
    for (const text of texts) assert.match(text, /^[A-Z][^.]*\.$/);
  }
});

test("no skill names a law or a bend", () => {
  const code = fs.readFileSync(path.join(__dirname, "skills.js"), "utf8");
  for (const id of [...Object.keys(LAWS), ...Object.keys(BENDS)]) assert.doesNotMatch(code, new RegExp(`\\b${id}\\b`), id);
});

test("Echo lands once more and no further", () => {
  const made = world({ skills: ["echo"] });
  lump(made);
  made.act(made.hero, "hit", 0, 60);
  run(made, 5);
  assert.equal(made.strikes, 2);
});

test("Echo is weaker than the hit, and never undoes it", () => {
  const harm = (skills) => {
    const made = world({ skills }), body = lump(made);
    made.act(made.hero, "hit", 0, 60);
    run(made, 2);
    return 1000 - body.hp;
  };
  const once = harm([]);
  assert.ok(Math.abs(harm(["echo"]) / once - 1.5) < 0.01);
  const made = world({ power: "weight-tide-cone-none-rush", skills: ["echo"] }), body = lump(made);
  Object.assign(made.hero, { phase: 0.25, heldUntil: Infinity });
  run(made, 0.1);
  made.act(made.hero, "hit", 0, 60);
  run(made, 0.8);
  assert.ok(made.level(body, "weight") > 0.5);
  assert.equal(made.level(body, "weight"), made.level(made.hero, "weight"));
});

test("Ripple's echo reaches what the hit missed, for every shape", () => {
  for (const shape of ["cone", "ring", "line", "throw", "halo", "wall", "wave", "loop"]) {
    const reached = (skills) => {
      const made = world({ power: `weight-store-${shape}-none-rush`, skills }), lumps = [];
      for (let x = -400; x <= 700; x += 50) for (let y = -350; y <= 350; y += 50) lumps.push(lump(made, x, y));
      const struck = new Set(), { hurt } = made;
      made.hurt = function (body, ...rest) { struck.add(body); return hurt.call(this, body, ...rest); };
      made.push = () => {};
      made.act(made.hero, "hit", 0, 120);
      run(made, 3);
      return new Set(lumps.flatMap((body, i) => (struck.has(body) ? [i] : [])));
    };
    const echo = reached(["broad", "echo"]), ripple = reached(["broad", "echo", "ripple"]);
    assert.ok(ripple.size > echo.size * 1.3, `${shape} ${echo.size} to ${ripple.size}`);
    for (const i of echo) assert.ok(ripple.has(i), shape);
  }
});

test("Collection keeps three things, and lets the oldest go", () => {
  const made = world({ skills: ["keepsake", "collection"] }), lumps = [100, 200, 300, 400].map((x) => lump(made, x));
  for (const body of lumps) changes(made, body, 0.8, 1);
  run(made, 10);
  assert.deepEqual(lumps.map((body) => made.level(body, "weight")), [0, 0.8, 0.8, 0.8]);
});

test("Snapback shoves what is near when something swings back", () => {
  const moved = (skills) => {
    const made = world({ skills }), body = lump(made, 300), near = lump(made, 390), { x } = near;
    changes(made, body, 1, 0.5);
    run(made, 1.5);
    return near.x - x;
  };
  assert.ok(moved(["rebound", "snapback"]) > moved(["rebound"]) + 40);
});

test("Second nature changes what I dash through, but only while I'm changed", () => {
  const dashed = (level) => {
    const made = world({ skills: ["secondNature"] }), body = lump(made, 80), off = lump(made, 80, 200);
    if (level) changes(made, made.hero, level, 10);
    run(made, 0.2);
    made.act(made.hero, "dash", 0, 200);
    run(made, 0.6);
    assert.equal(made.level(off, "weight"), 0);
    return made.level(body, "weight");
  };
  assert.equal(dashed(0), 0);
  assert.ok(dashed(0.8) > 0.5);
  assert.ok(dashed(-0.8) < -0.5);
});

test("Linger keeps a change longer", () => {
  const made = world({ skills: ["linger"] }), body = lump(made);
  changes(made, body, 0.8, 2);
  run(made, 2.5);
  assert.equal(made.level(body, "weight"), 0.8);
  run(made, 1.5);
  assert.equal(made.level(body, "weight"), 0);
});

test("Keepsake holds the last thing, and lets go for the next", () => {
  const made = world({ skills: ["keepsake"] }), one = lump(made), two = lump(made, 300);
  changes(made, one, 0.8, 1);
  run(made, 10);
  assert.equal(made.level(one, "weight"), 0.8);
  changes(made, two, 0.8, 1);
  run(made, 10);
  assert.equal(made.level(one, "weight"), 0);
  assert.equal(made.level(two, "weight"), 0.8);
  made.restore(two, "weight");
  run(made, 0.1);
  assert.equal(made.level(two, "weight"), 0);
});

test("Deeper goes further on a second hit, up to a limit", () => {
  const made = world({ skills: ["deeper"] }), body = lump(made), levels = [];
  for (let i = 0; i < 12; i++) {
    changes(made, body, 1, 3);
    levels.push(made.level(body, "weight"));
    SKILLS.deeper.struck(made, made.hero, [body]);
    made.time += 0.5;
  }
  assert.equal(levels[0], 1);
  assert.ok(levels[1] > 1 && levels[2] > levels[1]);
  assert.ok(Math.max(...levels) <= SKILL_MOST);
});

test("Rebound swings back once, then stops", () => {
  const made = world({ skills: ["rebound"] }), body = lump(made);
  changes(made, body, 1, 0.5);
  run(made, 0.7);
  assert.ok(made.level(body, "weight") < 0);
  let swings = 0;
  const { change } = made;
  made.change = function (...rest) { swings++; return change.apply(this, rest); };
  run(made, 10);
  assert.equal(swings, 0);
  assert.equal(made.level(body, "weight"), 0);
});

test("A taste gives me a little, and never overrides what the power does to me", () => {
  const made = world({ skills: ["taste"] }), body = lump(made);
  changes(made, body, 1, 3);
  run(made, 0.1);
  assert.ok(made.level(made.hero, "weight") > 0.5 && made.level(made.hero, "weight") < 0.8);
  changes(made, made.hero, -1, 10);
  changes(made, body, 1, 3);
  run(made, 0.1);
  assert.equal(made.level(made.hero, "weight"), -1);
});

test("A taste of being low never floats, slows or fades me much", () => {
  const made = world({ skills: ["taste"] });
  changes(made, lump(made), -2, 3);
  run(made, 0.1);
  assert.equal(made.level(made.hero, "weight"), -0.45);
});

test("A taste reaches the bends that already change me", () => {
  for (const bend of ["tide", "stride"]) {
    const level = (skills) => {
      const made = world({ power: `weight-${bend}-cone-none-rush`, skills }), { hero } = made;
      Object.assign(hero, { phase: 0.1, heldUntil: Infinity, run: 0.7 });
      run(made, 0.05);
      changes(made, lump(made), 0.8, 3);
      run(made, 0.05);
      return made.level(hero, "weight");
    };
    assert.ok(level(["taste"]) > level([]) * 1.2, bend);
  }
});

test("Wayfarer keeps a taste four times as long", () => {
  for (const [skills, stays] of [[["taste"], false], [["taste", "wayfarer"], true]]) {
    const made = world({ skills });
    changes(made, lump(made), 1, 3);
    run(made, 10);
    assert.equal(made.level(made.hero, "weight") > 0.3, stays);
  }
});

test("Linger outlasts bends that only change things while they hold them", () => {
  for (const [skills, stays] of [[[], false], [["linger"], true]]) {
    const made = world({ skills }), body = lump(made);
    changes(made, body, 0.8, 0.25);
    run(made, 2);
    assert.equal(made.level(body, "weight") > 0.5, stays);
  }
});

test("Wayfarer lasts longer only away from danger", () => {
  const made = world({ skills: ["wayfarer"] });
  assert.equal(SKILLS.wayfarer.seconds(made, made.hero, made.hero, 3), 12);
  made.add("lump", made.hero.x + 100, made.hero.y, { isFoe: true, isHostile: true });
  assert.equal(SKILLS.wayfarer.seconds(made, made.hero, made.hero, 3), 3);
  made.bodies = [made.hero];
  game.map.danger = 0.8;
  assert.equal(SKILLS.wayfarer.seconds(made, made.hero, made.hero, 3), 3);
});

test("Hand on passes the change to the nearest thing", () => {
  const made = world({ skills: ["handOn"] }), body = lump(made), near = lump(made, 150), far = lump(made, 250);
  changes(made, body, -0.8, 3);
  body.gone = true;
  made.each(made.hero, "broke", body);
  assert.equal(made.level(near, "weight"), -0.8);
  assert.equal(made.level(far, "weight"), 0);
});

test("Chain hands on again and further, and Cascade reaches three", () => {
  const breaks = (made, body) => {
    body.gone = true;
    made.each(made.hero, "broke", body);
  };
  const passes = (skills) => {
    const made = world({ skills }), [one, two, three] = [60, 160, 620].map((x) => lump(made, x));
    changes(made, one, 0.8, 3);
    breaks(made, one);
    assert.equal(made.level(two, "weight"), 0.8);
    breaks(made, two);
    return made.level(three, "weight");
  };
  assert.equal(passes(["handOn"]), 0);
  assert.equal(passes(["handOn", "chain"]), 0.8);
  const made = world({ skills: ["handOn", "chain", "cascade"] }), [first, ...rest] = [60, 100, 140, 180, 220].map((x) => lump(made, x));
  changes(made, first, 0.8, 3);
  breaks(made, first);
  assert.deepEqual(rest.map((body) => made.level(body, "weight")), [0.8, 0.8, 0.8, 0]);
});

test("Hand on prefers another of the same kind", () => {
  const made = world({ skills: ["handOn"] }), body = lump(made), alike = lump(made, 250);
  const other = made.add("rock", made.hero.x + 100, made.hero.y, { isFoe: true, hp: 50 });
  changes(made, body, 0.8, 3);
  body.gone = true;
  made.each(made.hero, "broke", body);
  assert.equal(made.level(alike, "weight"), 0.8);
  assert.equal(made.level(other, "weight"), 0);
});

test("Together does more to what a friend has changed", () => {
  const made = world({ skills: ["together"] }), body = lump(made);
  const friend = made.addPlayer(findPower("size-store"));
  changes(made, body, 0.8, 3);
  assert.equal(made.level(body, "weight"), 0.8);
  made.as(friend, () => made.change(body, "size", 0.8, 3));
  changes(made, body, 0.8, 3);
  assert.ok(made.level(body, "weight") > 0.8);
});

test("every law and bend runs with every skill at once", () => {
  for (const law of Object.keys(LAWS)) for (const bend of Object.keys(BENDS)) {
    const made = world({ power: `${law}-${bend}-cone-impact-rush`, skills: Object.keys(SKILLS) });
    const lumps = [lump(made, 50), lump(made, 90, 20), lump(made, 130, -20)];
    for (let i = 0; i < 480; i++) made.step(1 / 60, { x: 0, y: 0, aim: 0, distance: 60, hit: i % 50 === 0, dash: i % 170 === 100 });
    assert.ok(made.later.length < 20, `${law} ${bend} piles up ${made.later.length}`);
    for (const body of [made.hero, ...lumps]) {
      assert.ok([body.x, body.y, body.vx, body.vy, body.hp].every(Number.isFinite), `${law} ${bend}`);
      for (const dial of Object.values(body.dials)) assert.ok(Math.abs(dial.target) <= SKILL_MOST + 0.2, `${law} ${bend} reaches ${dial.target}`);
    }
  }
});

test("Linger wears away what stays changed, and leaves the rest alone", () => {
  const worn = (skills) => {
    const made = world({ skills }), body = lump(made);
    changes(made, body, 0.8, 2);
    run(made, 3);
    return 1000 - body.hp;
  };
  assert.equal(worn([]), 0);
  assert.ok(worn(["linger"]) > 1);
});

test("Second nature's dash strikes what it passes through", () => {
  const made = world({ skills: ["taste", "wayfarer", "secondNature"] }), body = lump(made);
  made.change(made.hero, "weight", -0.8, 9);
  run(made, 0.3);
  const { hp } = body;
  made.act(made.hero, "dash", 0, 60);
  run(made, 0.6);
  assert.ok(hp - body.hp > 8, `${hp - body.hp}`);
});
