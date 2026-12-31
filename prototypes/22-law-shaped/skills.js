const SKILL_MOST = 2;
const skillNotes = new WeakMap();
const skillEchoes = new WeakSet();
const SKILL_ECHO = { wait: 0.45, strength: 0.5, ripple: 1.5 };
const SKILL_LINGER = { least: 3, times: 1.8, wears: 1.3 };
const SKILL_PASS = { harm: 12, seconds: 3, aloft: 115 };
const SKILL_TASTE = { share: 0.6, high: 0.75, low: 0.45, seconds: 4, further: 1.35 };
const SKILL_BURST = { reach: 170, shove: 2.4 };
const SKILL_HEIRS = { reach: 300, chained: 600 };
let skillBusy = false, skillEchoing = false;

function skillNote(hero) {
  if (!skillNotes.has(hero)) skillNotes.set(hero, { hits: new WeakMap(), swings: new WeakMap(), ends: [], echoes: new WeakMap(), due: [], kept: [], handed: new WeakSet(), passed: new Set(), given: null, taste: 0, tasteUntil: 0 });
  return skillNotes.get(hero);
}

function skillChange(world, body, law, target, seconds) {
  const before = skillBusy;
  skillBusy = true;
  try { world.change(body, law, target, seconds, true); }
  finally { skillBusy = before; }
}

function skillEcho(world, hero, blow) {
  const { mass } = hero;
  hero.mass = mass * SKILL_ECHO.strength ** 2;
  skillEchoing = true;
  try { world.strike(blow); }
  finally {
    hero.mass = mass;
    skillEchoing = false;
  }
}

const skillHas = (hero, id) => Boolean(hero.skills?.[id]);

function skillRipple({ points, center, ...area }) {
  const hole = points.indexOf(points[0], 1), edge = hole > 0 ? points.slice(0, hole) : points;
  return { ...area, center, points: edge.map(({ x, y }) => ({ x: center.x + (x - center.x) * SKILL_ECHO.ripple, y: center.y + (y - center.y) * SKILL_ECHO.ripple })) };
}

function skillBurst(world, hero, body) {
  world.mark({ type: "pulse", x: body.x, y: body.y, r: SKILL_BURST.reach, tone: "shock" });
  for (const other of world.bodies) {
    const away = gap(other, body);
    if (other === body || other.gone || other.keeper || other.ghost || other.made || ["hero", "shot"].includes(other.kind) || away > SKILL_BURST.reach + other.r) continue;
    world.push(other, away > 1 ? angleTo(body, other) : hero.facing, HIT.shove * SKILL_BURST.shove * Math.sqrt(world.mightOf(hero)));
  }
}

function skillHeirs(world, body, reach, count) {
  const near = world.bodies.filter((other) => other !== body && other.isFoe && !other.gone && !other.made && other.fallAge === undefined && gap(other, body) < reach);
  const lively = near.filter(({ hp }) => hp > 1 && Number.isFinite(hp)), isAlike = ({ kind }) => kind === body.kind;
  const byGap = (list) => list.sort((a, b) => gap(a, body) - gap(b, body));
  return [...new Set([lively.filter(isAlike), near.filter(isAlike), lively].flatMap(byGap))].slice(0, count);
}

const skillFurther = (target, factor) => {
  const strength = Math.abs(target);
  return Math.sign(target) * Math.max(strength, Math.min(SKILL_MOST, strength * factor));
};

const skillIsSafe = (world, hero) =>
  (typeof MAP === "undefined" || MAP.dangerAt(hero.x, hero.y) < 0.2) && !world.bodies.some((body) => body.isHostile && !body.gone && gap(body, hero) < 450);

const SKILLS = {
  broad: {
    branch: "Reach", name: "Broad",
    text: ({ law }) => `My hits cover half as much ground again, so more things change ${law.noun} at once.`,
    area: () => 1.22,
  },

  echo: {
    branch: "Reach", name: "Echo", needs: "broad",
    text: ({ law }) => `My hit lands again in the same spot a moment later, with a weaker push on ${law.noun}.`,
    struck(world, hero, bodies, center, blow) {
      if (!blow?.area || blow.reacting || skillEchoes.has(blow.area)) return;
      const { echoes } = skillNote(hero), key = blow.struck ?? blow;
      if (!echoes.has(key)) echoes.set(key, new Set());
      const area = { ...(skillHas(hero, "ripple") ? skillRipple(blow.area) : blow.area), steps: undefined };
      skillEchoes.add(area);
      skillNote(hero).due.push({ hero, area, angle: blow.angle, again: blow.again, struck: echoes.get(key), power: hero.power, at: world.time + SKILL_ECHO.wait });
    },
    target(world, hero, body, target) {
      if (!skillEchoing || skillBusy || body === hero) return target;
      const before = world.level(body, hero.law);
      return before + (target - before) * SKILL_ECHO.strength;
    },
    step(world, hero) {
      const note = skillNote(hero), ready = note.due.filter(({ at }) => at <= world.time);
      note.due = note.due.filter(({ at }) => at > world.time);
      for (const blow of ready) if (blow.power === hero.power && !hero.down) skillEcho(world, hero, blow);
    },
  },

  ripple: {
    branch: "Reach", name: "Ripple", needs: "echo",
    text: ({ law }) => `My echo reaches far wider than the hit that made it, and changes ${law.noun} all the way out.`,
  },

  linger: {
    branch: "Hold", name: "Linger",
    text: ({ law }) => `Things I make ${law.low} or ${law.high} stay that way much longer, and slowly wear away while they do.`,
    seconds: (world, hero, body, seconds) => (body === hero || skillBusy ? seconds : Math.max(SKILL_LINGER.least, seconds * SKILL_LINGER.times)),
    step(world, hero) {
      const note = skillNote(hero);
      if (world.time < (note.wearsAt ?? 0)) return;
      note.wearsAt = world.time + 1;
      for (const body of [...world.bodies]) {
        const dial = body.dials?.[hero.law];
        if (body.gone || body.keeper || ["hero", "shot"].includes(body.kind) || dial?.by !== hero || dial.until <= world.time || Math.abs(dial.level) < 0.2) continue;
        world.hurt(body, SKILL_LINGER.wears, "hit");
      }
    },
  },

  keepsake: {
    branch: "Hold", name: "Keepsake", needs: "linger",
    text: ({ law }) => `The last thing I made ${law.mustReturn ? "" : `${law.low} or `}${law.high} stays that way until I change another.`,
    target(world, hero, body, target) {
      const returns = LAWS[hero.law].mustReturn && target < 0;
      if (body !== hero && !skillBusy && !returns && Math.abs(target) > 0.2) {
        const note = skillNote(hero), others = note.kept.filter((one) => one.body !== body && !one.body.gone);
        note.kept = [...others, { body, law: hero.law }].slice(skillHas(hero, "collection") ? -3 : -1);
      }
      return target;
    },
    step(world, hero) {
      for (const { body, law } of skillNote(hero).kept) {
        const dial = body.dials[law];
        if (dial?.target && !body.gone && dial.until > 0 && dial.until < world.time + 1) dial.until = world.time + 1;
      }
    },
  },

  collection: {
    branch: "Hold", name: "Collection", needs: "keepsake",
    text: ({ law }) => `The last three things I made ${law.mustReturn ? "" : `${law.low} or `}${law.high} stay that way, not only the last one.`,
  },

  deeper: {
    branch: "Force", name: "Deeper",
    text: ({ law }) => `Each time I hit the same thing again, it turns even more ${law.low} or ${law.high}.`,
    struck(world, hero, bodies) {
      const { hits } = skillNote(hero);
      for (const body of bodies) {
        const last = hits.get(body);
        hits.set(body, { times: last && world.time - last.at < 8 ? last.times + 1 : 1, at: world.time });
      }
    },
    target(world, hero, body, target) {
      const last = skillNote(hero).hits.get(body);
      if (body === hero || skillBusy || !last || world.time - last.at > 8) return target;
      return skillFurther(target, 1 + 0.2 * Math.min(3, last.at === world.time ? last.times - 1 : last.times));
    },
  },

  rebound: {
    branch: "Force", name: "Rebound", needs: "deeper",
    text: ({ law }) => `When something stops being ${law.high}, it turns ${law.low} for a moment, and the other way round.`,
    ended(world, hero, body, law, target) {
      const { swings } = skillNote(hero), swing = swings.get(body);
      swings.delete(body);
      if (body === hero || body.gone || Math.abs(target) < 0.3 || (swing?.law === law && swing.target === target)) return;
      skillNote(hero).ends.push({ body, law, target: -target * 0.7 });
    },
    step(world, hero) {
      const { ends, swings } = skillNote(hero);
      for (const { body, law, target } of ends.splice(0)) {
        if (body.gone || world.level(body, law)) continue;
        skillChange(world, body, law, target, 1.2);
        swings.set(body, { law, target: world.level(body, law) });
        if (skillHas(hero, "snapback")) skillBurst(world, hero, body);
      }
    },
  },

  snapback: {
    branch: "Force", name: "Snapback", needs: "rebound",
    text: ({ law }) => `When something swings back from ${law.high} or ${law.low}, it bursts and shoves everything near it.`,
  },

  taste: {
    branch: "Self", name: "A taste",
    text: ({ law }) => `When I make something ${law.high} or ${law.low}, I turn a little that way too, or further if I already am.`,
    target(world, hero, body, target) {
      if (skillBusy) return target;
      const note = skillNote(hero);
      if (body !== hero) {
        if (Math.abs(target) > 0.2) note.given = target;
        return target;
      }
      return note.tasteUntil > world.time && target * note.taste > 0 ? skillFurther(target, SKILL_TASTE.further) : target;
    },
    step(world, hero) {
      const note = skillNote(hero), { given } = note;
      if (!given) return;
      note.given = null;
      const level = world.level(hero, hero.law), isMine = !level || level === note.taste;
      const seconds = skillHas(hero, "wayfarer") ? SKILLS.wayfarer.seconds(world, hero, hero, SKILL_TASTE.seconds) : SKILL_TASTE.seconds;
      if (!isMine && level * given < 0) return;
      note.taste = clamp(given * SKILL_TASTE.share, -SKILL_TASTE.low, SKILL_TASTE.high);
      note.tasteUntil = world.time + seconds;
      if (isMine) skillChange(world, hero, hero.law, note.taste, SKILL_TASTE.seconds);
    },
  },

  wayfarer: {
    branch: "Self", name: "Wayfarer", needs: "taste",
    text: ({ law }) => `Away from danger, I stay ${law.low} or ${law.high} four times as long.`,
    seconds: (world, hero, body, seconds) => (body === hero && Number.isFinite(seconds) && skillIsSafe(world, hero) ? seconds * 4 : seconds),
  },

  secondNature: {
    branch: "Self", name: "Second nature", needs: "wayfarer",
    text: ({ law }) => `While I'm ${law.low} or ${law.high}, my dash strikes whatever I pass through, and turns it that way too.`,
    step(world, hero) {
      const { passed } = skillNote(hero), level = world.level(hero, hero.law);
      if (!hero.dashing) return passed.clear();
      if (Math.abs(level) < 0.2) return;
      for (const body of world.bodies) {
        if (passed.has(body) || body.gone || body.keeper || ["hero", "shot"].includes(body.kind) || Math.abs(body.z - hero.z) > SKILL_PASS.aloft || gap(body, hero) > body.r + hero.r + 12) continue;
        passed.add(body);
        world.change(body, hero.law, Math.sign(level) * hero.limit, SKILL_PASS.seconds);
        world.hurt(body, SKILL_PASS.harm, "hit");
        world.flow(hero, body, level > 0 ? "high" : "low");
      }
    },
  },

  handOn: {
    branch: "Share", name: "Hand on",
    text: ({ law }) => `When something I made ${law.low} or ${law.high} breaks, falls or is picked, another like it nearby turns that way instead.`,
    target(world, hero, body, target) {
      if (!skillBusy) skillNote(hero).handed.delete(body);
      return target;
    },
    broke(world, hero, body) {
      const target = world.level(body, hero.law), { handed } = skillNote(hero), chained = skillHas(hero, "chain");
      if (Math.abs(target) < 0.2 || (handed.has(body) && !chained)) return;
      for (const next of skillHeirs(world, body, chained ? SKILL_HEIRS.chained : SKILL_HEIRS.reach, skillHas(hero, "cascade") ? 3 : 1)) {
        skillChange(world, next, hero.law, target, 5);
        handed.add(next);
        world.flow(body, next, target > 0 ? "high" : "low");
      }
    },
  },

  chain: {
    branch: "Share", name: "Chain", needs: "handOn",
    text: ({ law }) => `What I hand on can be handed on again, and it finds things twice as far away to turn ${law.low} or ${law.high}.`,
  },

  cascade: {
    branch: "Share", name: "Cascade", needs: "chain",
    text: ({ law }) => `When I hand on being ${law.low} or ${law.high}, it jumps to three things at once.`,
  },

  together: {
    branch: "Share", name: "Together", needs: "handOn",
    text: ({ law }) => `Things a friend has changed turn far more ${law.low} or ${law.high} when I change them.`,
    target(world, hero, body, target) {
      if (body === hero || skillBusy) return target;
      const isShared = Object.values(body.dials).some((dial) => dial.by && dial.by !== hero && Math.abs(dial.target) > 0.2);
      return isShared ? skillFurther(target, 1.5) : target;
    },
  },
};

const skillBranches = () => [...new Set(Object.values(SKILLS).map(({ branch }) => branch))];

const SKILL_COSTS = [1, 3, 7, 13, 20];
const skillPath = (id) => (SKILLS[id].needs ? [...skillPath(SKILLS[id].needs), id] : [id]);
const skillCost = (id) => (Object.hasOwn(SKILLS, id) ? SKILL_COSTS[skillPath(id).length - 1] : 0);

const skillCanLearn = (hero) => Object.keys(SKILLS).some((id) => !skillHas(hero, id) && skillIsReached(hero, id) && GROW.pointsOf(hero) >= skillCost(id));

function skillSaving(hero, id) {
  if (!Object.hasOwn(SKILLS, id ?? "") || skillHas(hero, id)) return null;
  const need = skillPath(id).filter((one) => !skillHas(hero, one)).reduce((sum, one) => sum + skillCost(one), 0), points = GROW.pointsOf(hero);
  const { left, cost } = GROW.standing(hero);
  return { id, need, have: Math.min(need, points), share: Math.min(1, (points + (cost ? left / cost : 0)) / need) };
}
const skillIsReached = (hero, id) => !SKILLS[id].needs || skillHas(hero, SKILLS[id].needs);
const skillLeaning = (hero, id) => Object.keys(SKILLS).filter((other) => SKILLS[other].needs === id && skillHas(hero, other));

function skillLearn(hero, id) {
  if (!Object.hasOwn(SKILLS, id) || skillHas(hero, id) || !skillIsReached(hero, id) || GROW.pointsOf(hero) < skillCost(id)) return false;
  (hero.skills ??= {})[id] = true;
  return true;
}

function skillForget(hero, id) {
  if (!skillHas(hero, id) || skillLeaning(hero, id).length || !MAP.isHome(hero.x, hero.y)) return false;
  delete hero.skills[id];
  return true;
}

function skillTidy(hero) {
  const had = hero.skills ?? {};
  hero.skills = {};
  for (const id of Object.keys(SKILLS)) if (had[id]) skillLearn(hero, id);
}
