// Tune the pace here: level n takes (first + longer * (n - 1)) minutes at this many growth points a minute.
const GROW_CURVE = { most: 100, pointsAMinute: 150, first: 5, longer: 1.11 };
const GROW_COSTS = Array.from({ length: GROW_CURVE.most - 1 }, (_, i) => Math.round((GROW_CURVE.first + GROW_CURVE.longer * (i + 1)) * GROW_CURVE.pointsAMinute));
const GROW_PACE = 3;
const GROW_COSTS_TEN = [400, 1200, 2500, 4500, 7000, 10500, 15000, 20500, 27000];
const GROW_COSTS_BEFORE = [100, 195, 325, 520, 715, 975, 1300, 1625, 2015];
const GRADES = [{ level: 1, push: 0 }, { level: 10, push: 0.8 }, { level: 30, push: 0.95 }, { level: 60, push: 1.1 }, { level: 90, push: 1.3 }];
const GROW_ORE_LEVEL = 30, GROW_YIELD = 0.25;
const GROW_UNLOCKS = { 10: "Grade 2", 30: "Grade 3, and marked ore", 60: "Grade 4", 90: "Grade 5" };
const growTotal = (costs, levels) => costs.slice(0, levels).reduce((sum, one) => sum + one, 0);
const GROW_PAYS = { tree: 1.8, log: 18, crop: 1.2, fish: 3.7, boulder: 5, ore: 6.5, hound: 8, archer: 10, brute: 18 };
const GROW_FIRSTS = { kind: 25, region: 20 };
const GROW_UNKNOWN = 4;

const GROW = {
  most: GROW_COSTS.length + 1,

  standing(hero, costs = GROW_COSTS) {
    let left = hero.earned ?? 0, level = 1;
    for (const cost of costs) {
      if (left < cost) return { level, left, cost };
      left -= cost;
      level++;
    }
    return { level, left: 0, cost: 0 };
  },

  repace(hero) {
    if (hero.earned && hero.paced !== GROW_PACE) {
      if (hero.paced !== GROW_COSTS_TEN[0]) {
        const { level, left, cost } = GROW.standing(hero, GROW_COSTS_BEFORE);
        hero.earned = growTotal(GROW_COSTS_TEN, level - 1) + (cost ? left / cost : 0) * (GROW_COSTS_TEN[level - 1] ?? 0);
      }
      const { level, left, cost } = GROW.standing(hero, GROW_COSTS_TEN);
      hero.earned = Math.max(hero.earned, growTotal(GROW_COSTS, level - 1) + (cost ? left / cost : 0) * (GROW_COSTS[level - 1] ?? 0));
    }
    delete hero.paced;
  },

  levelOf(hero) { return GROW.standing(hero).level; },

  shareOf(hero) {
    const { left, cost } = GROW.standing(hero);
    return cost ? left / cost : 1;
  },

  progressOf(hero) { return (GROW.levelOf(hero) - 1) / (GROW.most - 1); },
  limitOf(hero) { return 0.8 + 0.6 * GROW.progressOf(hero); },
  mightOf(hero) { return 1 + 0.6 * GROW.progressOf(hero); },
  yieldOf(hero) { return 1 + GROW_YIELD * GROW.progressOf(hero); },
  marksOre(hero) { return hero?.earned !== undefined && GROW.levelOf(hero) >= GROW_ORE_LEVEL; },
  gradeOf(hero, push) {
    if (hero?.earned === undefined) return 1;
    const level = GROW.levelOf(hero);
    return Math.max(1, GRADES.filter((grade) => level >= grade.level && Math.abs(push) >= grade.push).length);
  },
  pointsOf(hero) { return GROW.levelOf(hero) - 1 - Object.keys(hero.skills ?? {}).reduce((spent, id) => spent + (hero.skills[id] ? skillCost(id) : 0), 0); },

  pay(world, hero, what, amount = 1) {
    if (!hero || !(amount > 0)) return 0;
    const before = GROW.levelOf(hero);
    let paid = (GROW_PAYS[what] ?? GROW_UNKNOWN) * amount;
    paid += GROW.first(world, hero, what, GROW_FIRSTS.kind, `First ${what}!`);
    const region = typeof MAP === "undefined" ? "" : MAP.regionAt(hero.x, hero.y);
    if (region && region !== "home") paid += GROW.first(world, hero, `at ${region}`, GROW_FIRSTS.region);
    hero.earned = (hero.earned ?? 0) + paid;
    const level = GROW.levelOf(hero);
    if (level > before) GROW.rise(world, hero, level, before);
    return paid;
  },

  first(world, hero, name, bonus, words) {
    hero.firsts ??= {};
    if (hero.firsts[name]) return 0;
    hero.firsts[name] = true;
    if (words) world.mark({ type: "word", body: hero, text: words, tone: "react", life: 1.2 });
    return bonus;
  },

  rise(world, hero, level, before = level - 1) {
    hero.limit = GROW.limitOf(hero);
    const unlocked = Object.entries(GROW_UNLOCKS).findLast(([at]) => at > before && at <= level)?.[1];
    world.mark({ type: "word", body: hero, text: unlocked ? `Level ${level}! ${unlocked}` : `Level ${level}!`, high: true, life: 2 });
    world.mark({ type: "pulse", x: hero.x, y: hero.y, r: 110, tone: "high", life: 0.8 });
  },
};
