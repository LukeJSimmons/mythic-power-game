const SKILLS = {
  clumsy: { reacts: Infinity, notices: 0, sees: 0, thinks: 0.3, waits: 0.3, wobble: 0.22, near: 0.5 },
  fair: { reacts: 0.25, notices: 0.8, sees: 2, thinks: 0.12, waits: 0.12, wobble: 0.1, practises: true },
  practised: { reacts: 0.22, notices: 0.92, sees: 3, thinks: 0.09, waits: 0.06, wobble: 0.06, practises: true },
  skilled: { reacts: 0.15, notices: 0.98, sees: 5, thinks: 0.06, waits: 0, wobble: 0.02, practises: true },
};
const LOOKS = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);
const HABITS = [0, 1, 3, Infinity].flatMap((hits) => ["at", "away"].flatMap((way) => [0.45, 0.8].map((near) => ({ hits, way, near }))));
const PRACTICE_SECONDS = 4.5, PRACTICE_FOES = [[640, 440], [690, 500], [650, 560], [760, 470]];
const GIVES_UP = 6, HOLDS_OFF = 12, OWN_HARM = 5;
const EMPTY_ROOM = { name: "Empty", width: 1400, height: 1000, start: { x: 500, y: 500 }, posts: [{ x: 900, y: 420, r: 14 }, { x: 900, y: 500, r: 14 }, { x: 900, y: 580, r: 14 }], drops: [], rocks: [], waves: [], entries: [] };
const SLAM_GUESS = 112, RUSH_GUESS = 250, CHARGE_GUESS = 600;
const CELL = 50;

const skillOf = (skill) => SKILLS[skill === true ? "fair" : skill || "clumsy"];
const memories = new WeakMap(), habits = new Map(), journeys = new Map(), fields = new WeakMap();

function memoryOf(world, hero, skill) {
  const known = memories.get(hero);
  if (known && known.world === world && known.time <= world.time && known.skill === skill) return known;
  const fresh = { world, skill, time: world.time, random: makeRandom(hero.id * 7919 + Math.round((hero.x + hero.y + world.time) * 10)), noticed: new Map(), hits: 0, thinksAt: 0, hitsAt: 0, dashesAt: world.time + 1, input: null, heading: null };
  memories.set(hero, fresh);
  return fresh;
}

function reachOf(world, hero) {
  let reach = 40;
  for (let away = 40; away <= 520; away += 20) {
    const spot = { x: hero.x + away, y: hero.y, r: 12 };
    if (covers(world.areaOf(hero, 0, away), spot)) reach = away;
  }
  return reach;
}

function journeyOf(power, distance) {
  const far = Math.round(clamp(distance, 60, 360) / 60) * 60, key = `${power.movementId} ${far}`;
  if (journeys.has(key)) return journeys.get(key);
  const world = new World(power, { waves: false, place: EMPTY_ROOM, random: makeRandom(1) });
  world.setPower(world.hero, power);
  const { hero } = world, from = { x: hero.x, y: hero.y }, path = [];
  world.step(1 / 60, { x: 1, y: 0, aim: 0, distance: far, dash: true });
  while (world.time < 1.6 && (hero.dashing || world.speedOf(hero) > 250)) {
    world.step(1 / 60, { x: 1, y: 0, aim: 0, distance: far });
    if (Math.round(world.time * 60) % 4 === 0) path.push({ x: hero.x - from.x, y: hero.y - from.y });
  }
  path.push({ x: hero.x - from.x, y: hero.y - from.y });
  journeys.set(key, path);
  return path;
}

const endOf = (path) => path[path.length - 1];
const turned = (from, { x, y }, angle) => ({ x: from.x + x * Math.cos(angle) - y * Math.sin(angle), y: from.y + x * Math.sin(angle) + y * Math.cos(angle) });

function habitOf(world, hero) {
  const { power } = hero, level = world.rankOf(hero) < 4 ? 1 : 5, key = `${power.id} ${level}`;
  if (habits.has(key)) return habits.get(key);
  const tried = (list, seconds) => list.map((habit) => ({ ...habit, harm: practise(power, level, habit, seconds) })).sort((a, b) => b.harm - a.harm);
  const [best] = tried(tried(HABITS, PRACTICE_SECONDS / 3).slice(0, 4), PRACTICE_SECONDS);
  habits.set(key, best);
  return best;
}

function practise(power, level, habit, seconds) {
  const trip = new Trip(power, { random: makeRandom(5), unbeatable: true, earned: costOf(level) + 0.01 });
  Object.assign(trip, { stepFight() {}, earn() {} });
  trip.setPlace(EMPTY_ROOM);
  Object.assign(trip.hero, EMPTY_ROOM.start);
  trip.bodies = [trip.hero];
  trip.setPower(trip.hero, power);
  for (const [x, y] of PRACTICE_FOES) trip.add("hound", x, y, { dummy: true, home: { x, y }, hp: 9999, maxHp: 9999 });
  while (trip.time < seconds) trip.step(1 / 60, think(trip, trip.hero, "skilled", habit));
  return Object.entries(trip.stats).reduce((sum, [cause, harm]) => (cause === "taken" ? sum - harm * OWN_HARM : sum + harm), 0);
}

function dangersTo(world, hero) {
  const found = [];
  for (const body of world.bodies) {
    if (body === hero || body.gone) continue;
    if (!body.turned) for (const [i, { at, ...area }] of (body.warns ?? []).entries()) found.push({ key: `${body.id} warns ${i}`, soon: Math.max(0, at - world.time), ...area });
    if (body.kind === "boulder") rushesAt(found, body, hero, 1.2, 14);
    if (body.kind === "shot") {
      if (body.owner?.kind !== "hero" && !body.ghost) rushesAt(found, body, hero, 1.1, 14);
      continue;
    }
    if (!body.isFoe || body.dummy) continue;
    const isRunning = world.has(body, "lunging") || (world.speedOf(body) > 300 && !world.has(body, "pushed") && !world.has(body, "swept"));
    if (body.mood === "charge") found.push({ key: `${body.id} strikes`, x: body.x, y: body.y, angle: body.facing, reach: 900, wide: body.r + 30, speed: CHARGE_GUESS, soon: 0 });
    else if (isRunning) rushesAt(found, body, hero, body.isBoss ? 1.7 : 0.6, 10);
    else if (body.mood === "aim") found.push({ key: `${body.id} strikes`, x: body.x, y: body.y, angle: body.facing, reach: 900, wide: body.r + 30, speed: CHARGE_GUESS, soon: Math.max(0, (body.chargesAt ?? world.time + 0.5) - world.time) });
    else if (body.windupLeft > 0 && !body.ranged && !body.warns?.length) found.push(body.lunge
      ? { key: `${body.id} strikes`, x: body.x, y: body.y, angle: body.facing, reach: RUSH_GUESS, wide: body.r + 14, soon: body.windupLeft }
      : { key: `${body.id} strikes`, x: body.x, y: body.y, r: SLAM_GUESS * body.scale + body.r, soon: body.windupLeft });
  }
  return found;
}

function rushesAt(found, body, hero, within, slack) {
  const vx = body.vx * body.pace, vy = body.vy * body.pace, speed = Math.hypot(vx, vy);
  const x = hero.x - body.x, y = hero.y - body.y, soon = (x * vx + y * vy) / (speed * speed || 1);
  if (speed < 60 || soon < 0 || soon > within) return;
  if (!body.isBoss && Math.abs(x * vy - y * vx) / speed > body.r + hero.r + slack + 40) return;
  found.push({ key: `${body.id} strikes`, x: body.x, y: body.y, angle: Math.atan2(vy, vx), reach: speed * within, wide: body.r + slack, soon });
}

function depthIn({ x, y, r, angle, reach, wide }, spot, size) {
  if (r) return clamp((r + size - Math.hypot(spot.x - x, spot.y - y)) / r, 0, 1);
  const dx = spot.x - x, dy = spot.y - y, along = dx * Math.cos(angle) + dy * Math.sin(angle);
  if (along < -size || along > reach + size) return 0;
  return clamp(1 - Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle)) / (wide + size), 0, 1);
}

function noticedBy(world, hero, memory, { reacts, notices, sees }) {
  if (!sees) return [];
  const now = new Set(), seen = [];
  for (const danger of dangersTo(world, hero)) {
    now.add(danger.key);
    let mind = memory.noticed.get(danger.key);
    if (!mind) memory.noticed.set(danger.key, mind = { at: world.time + reacts * (0.8 + memory.random() * 0.5), sees: memory.random() < notices });
    if (mind.sees && world.time >= mind.at) seen.push(danger);
  }
  for (const key of memory.noticed.keys()) if (!now.has(key)) memory.noticed.delete(key);
  return seen.filter((danger) => gap(danger, hero) < 700).sort((a, b) => a.soon - b.soon).slice(0, sees);
}

const isFoot = (world, { x, y }) => x > 0 && y > 0 && x < world.place.width && y < world.place.height && !world.overPit({ x, y });

function gapToLine(spot, from, to) {
  const x = to.x - from.x, y = to.y - from.y, along = clamp(((spot.x - from.x) * x + (spot.y - from.y) * y) / (x * x + y * y || 1), 0, 1);
  return Math.hypot(spot.x - from.x - x * along, spot.y - from.y - y * along);
}

function isClear(world, from, to, size) {
  const long = gap(from, to), steps = Math.ceil(long / 25);
  for (let i = 1; i <= steps; i++) {
    const at = { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps };
    if (world.overPit(at)) return false;
  }
  return !world.place.posts.some((post) => gapToLine(post, from, to) < Math.min(post.r + size, gap(from, post) - 0.5));
}

function fieldTo(world, goal) {
  const { place } = world, across = Math.ceil(place.width / CELL), down = Math.ceil(place.height / CELL);
  const cellOf = ({ x, y }) => clamp(Math.floor(y / CELL), 0, down - 1) * across + clamp(Math.floor(x / CELL), 0, across - 1);
  const middle = (cell) => ({ x: ((cell % across) + 0.5) * CELL, y: (Math.floor(cell / across) + 0.5) * CELL });
  if (!fields.has(place)) fields.set(place, new Map());
  const known = fields.get(place), start = cellOf(goal), key = `${start} ${place.posts.length}`;
  if (known.has(key)) return { ...known.get(key), cellOf, middle };
  const open = Array.from({ length: across * down }, (_, cell) => {
    const at = middle(cell);
    return [[0, 0], [18, 0], [-18, 0], [0, 18], [0, -18]].every(([x, y]) => isFoot(world, { x: at.x + x, y: at.y + y })) && !place.posts.some((post) => gap(at, post) < post.r + 16);
  });
  const next = new Map([[start, start]]), queue = [start];
  for (const cell of queue) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const other = cell + y * across + x;
    if ((cell % across) + x < 0 || (cell % across) + x >= across || other < 0 || other >= open.length || !open[other] || next.has(other)) continue;
    next.set(other, cell);
    queue.push(other);
  }
  known.set(key, { next });
  return { next, cellOf, middle };
}

const routes = new WeakMap();
function wayTo(world, hero, goal) {
  const kept = routes.get(hero);
  if (kept?.world === world && kept.goal === goal && world.time < kept.until && gap(hero, kept.way) > 15) return kept.way;
  const way = findWay(world, hero, goal);
  if (way !== goal) routes.set(hero, { world, goal, way, until: world.time + 0.4 });
  return way;
}

function driftOf(world, hero) {
  const drift = { x: 0, y: 0, soon: 0, angle: 0 };
  for (const ground of world.place.ground ?? []) {
    if (ground.kind !== "wind" || !isIn(ground, hero) || world.isSheltered(hero, ground.angle)) continue;
    const { blow, warn } = world.windAt(ground);
    if (blow || warn) Object.assign(drift, { soon: 1, angle: ground.angle });
    drift.x += Math.cos(ground.angle) * WIND.speed * blow;
    drift.y += Math.sin(ground.angle) * WIND.speed * blow;
  }
  return drift;
}

function findWay(world, hero, goal) {
  if (isClear(world, hero, goal, hero.r)) return goal;
  const { next, cellOf, middle } = fieldTo(world, goal);
  let cell = cellOf(hero), way = null;
  if (!next.has(cell)) {
    const near = [...next.keys()].map((one) => ({ one, away: gap(middle(one), hero) })).filter(({ away }) => away < CELL * 3).sort((a, b) => a.away - b.away).slice(0, 12);
    const found = near.find(({ one }) => isClear(world, hero, middle(one), hero.r)) ?? near[0];
    if (!found) return goal;
    if (found.away > 12) return middle(found.one);
    cell = found.one;
  }
  for (let i = 0; i < 6 && next.has(cell); i++) {
    cell = next.get(cell);
    if (way && !isClear(world, hero, middle(cell), hero.r)) break;
    way = middle(cell);
  }
  return way ?? goal;
}

function bestAim(world, hero, foes) {
  const delay = hero.power.shape.delay ?? 0;
  const spots = foes.map((foe) => ({ foe, x: foe.x + foe.vx * foe.pace * delay * 0.7, y: foe.y + foe.vy * foe.pace * delay * 0.7, r: foe.r }));
  let best = { worth: 0, foe: foes[0] };
  for (const spot of [...spots].sort((a, b) => gap(a, hero) - gap(b, hero)).slice(0, 5)) {
    const angle = angleTo(hero, spot), distance = gap(hero, spot), area = world.areaOf(hero, angle, distance);
    let worth = 0;
    for (const other of spots) if (covers(area, other)) {
      const isOut = other.foe.under || other.foe.ghost || hero.ghost || (area.origin !== area.center && Math.abs(other.foe.z - hero.z) > 50);
      worth += (isOut ? 0.3 : 1) + (other.foe.isBoss ? 2 : 0) + (other.foe.windupLeft > 0 ? 0.5 : 0);
    }
    if (worth > best.worth + 1e-9) best = { worth, angle, distance, foe: spot.foe };
  }
  return best;
}

function steer(world, hero, memory, skill, { goal, want, dangers, foes }) {
  const speed = hero.walkSpeed * hero.walk * hero.pace, drift = skill.sees ? driftOf(world, hero) : { x: 0, y: 0, soon: 0 };
  let best = { score: -Infinity, x: 0, y: 0, danger: 0 };
  for (const look of [null, ...LOOKS]) {
    const at = (seconds) => ({ x: hero.x + ((look === null ? 0 : Math.cos(look) * speed) + drift.x) * seconds, y: hero.y + ((look === null ? 0 : Math.sin(look) * speed) + drift.y) * seconds });
    const soon = at(0.35);
    let danger = 0;
    for (const one of dangers) danger += depthIn(one, at(clamp(one.soon + (one.speed ? gap(one, hero) / one.speed : 0), 0.12, 1.1)), hero.r) * (one.soon < 0.5 ? 1 : 0.7);
    let score = -Math.abs(gap(at(clamp(Math.abs(gap(hero, goal) - want) / (speed || 1), 0.03, 0.35)), goal) - want) / 60 - danger * 6;
    for (const one of dangers) if (one.speed) score -= clamp(1 - gap(soon, one) / 240, 0, 1) * 3;
    if (look !== null) {
      for (const [away, cost] of [[25, 9], [50, 6], [85, 2]]) {
        const step = { x: hero.x + Math.cos(look) * away, y: hero.y + Math.sin(look) * away };
        if (world.overPit(step)) score -= cost;
        else if (step.x < hero.r || step.y < hero.r || step.x > world.place.width - hero.r || step.y > world.place.height - hero.r) score -= cost / 6;
        if (away < 60 && world.place.posts.some((post) => gap(step, post) < post.r + hero.r)) score -= 1.5;
      }
      if (memory.heading !== null) score += 0.25 * Math.cos(look - memory.heading);
    }
    if (drift.soon) for (const away of [60, 130, 200]) if (world.overPit({ x: soon.x + Math.cos(drift.angle) * away, y: soon.y + Math.sin(drift.angle) * away })) score -= 2;
    if (skill.sees) {
      const isEdge = [[70, 0], [-70, 0], [0, 70], [0, -70]].some(([x, y]) => world.overPit({ x: soon.x + x, y: soon.y + y }));
      if (isEdge && foes.length) score -= 0.8;
      for (const foe of foes) if (!foe.isBoss || foe.mood) score -= clamp((foe.r + hero.r + 45 - gap(foe, soon)) / 60, 0, 1) * 0.5;
    }
    if (score > best.score) best = { score, danger, x: look === null ? 0 : Math.cos(look), y: look === null ? 0 : Math.sin(look), look };
  }
  memory.heading = best.look;
  return best;
}

function safeDash(world, hero, angle, distance) {
  const path = journeyOf(hero.power, distance);
  return !path.some((point) => world.overPit(turned(hero, point, angle))) && isFoot(world, turned(hero, endOf(path), angle));
}

function chooseDash(world, hero, dangers, wanted) {
  let best = null;
  const { aims } = hero.power.movement;
  const tries = wanted ? [[wanted.angle, wanted.distance], [wanted.angle + 0.5, wanted.distance], [wanted.angle - 0.5, wanted.distance]] : LOOKS.map((look) => [look, 260]);
  for (const [angle, distance] of tries) {
    if (!safeDash(world, hero, angle, distance)) continue;
    const path = journeyOf(hero.power, distance), end = turned(hero, endOf(path), angle);
    const along = wanted ? path.slice(0, -1) : [];
    const danger = dangers.reduce((sum, one) => sum + Math.max(depthIn(one, end, hero.r), ...along.map((point) => depthIn(one, turned(hero, point, angle), hero.r))), 0);
    if (!best || danger < best.danger - 0.01) best = { danger, angle, distance, x: aims ? 0 : Math.cos(angle), y: aims ? 0 : Math.sin(angle) };
  }
  return best;
}

const isOpen = (world, foe) => world.has(foe, "stunned") || (foe.restsUntil ?? 0) > world.time + 0.7;

function think(world, hero, skillName, habit = null) {
  const skill = skillOf(skillName), memory = memoryOf(world, hero, skillName);
  memory.time = world.time;
  const foes = world.foes.filter((foe) => !foe.gone);
  const down = world.players.find((friend) => friend !== hero && friend.down && !friend.out);
  const errand = world.errandOf?.(hero);
  if (!foes.length && !down && !errand) return { x: 0, y: 0, aim: hero.facing, distance: 200 };
  if (memory.input && world.time < memory.thinksAt) return { ...memory.input, dash: false };
  memory.thinksAt = world.time + skill.thinks * (0.7 + memory.random() * 0.6);
  const plan = habit ?? (skill.practises ? habitOf(world, hero) : { hits: 0, way: "at", near: skill.near });
  const dangers = noticedBy(world, hero, memory, skill);
  const nearest = nearestTo(hero, foes) ?? down ?? errand;
  const swing = foes.length ? bestAim(world, hero, foes) : { worth: 0 };
  const target = swing.foe && gap(swing.foe, hero) < gap(nearest, hero) + 60 ? swing.foe : nearest;
  if (memory.reachFor !== hero.power || memory.reachAt < world.time - 2) Object.assign(memory, { reachFor: hero.power, reachAt: world.time, reach: reachOf(world, hero) });
  const isHurt = skill.sees && hero.hp < hero.maxHp * 0.4;
  let goal = target, want = Math.max(hero.r + (target.r ?? 0) + 12, memory.reach * (isHurt ? 0.85 : plan.near));
  if (errand && (!foes.length || gap(nearest, hero) > 160)) { goal = errand; want = Math.min(gap(hero, errand), errand.r * 0.5); }
  if (down && gap(down, hero) < 2000) { goal = down; want = 25; }
  const way = wayTo(world, hero, goal);
  if (way !== goal) { goal = way; want = 0; }
  const step = steer(world, hero, memory, skill, { goal, want, dangers, foes });

  if (!(step.x || step.y) || !memory.stood || gap(memory.stood, hero) > 12) memory.stood = { x: hero.x, y: hero.y, at: world.time };
  const isTrapped = world.time - memory.stood.at > 3;
  const canHit = world.time >= (hero.ready.hit ?? 0);
  if (!canHit) memory.hitsAt = Math.max(memory.hitsAt, world.time + skill.waits * memory.random() * 2);
  const health = foes.reduce((sum, foe) => sum + foe.hp, 0);
  if (health !== memory.health || !swing.worth) Object.assign(memory, { health, stuckAt: world.time });
  if (world.time - memory.stuckAt > GIVES_UP) Object.assign(memory, { stuckAt: world.time + HOLDS_OFF, hitsAt: world.time + HOLDS_OFF });
  const hits = swing.worth > 0 && canHit && world.time >= memory.hitsAt;
  if (hits) memory.hits++;
  const aim = (swing.angle ?? angleTo(hero, target)) + (memory.random() - 0.5) * 2 * skill.wobble;
  const input = { x: step.x, y: step.y, aim, distance: swing.distance ?? gap(hero, target), hit: hits, dash: false };

  const canDash = world.time >= (hero.ready.dash ?? 0) && !hero.dashing;
  const isPressed = canDash && dangers.some((one) => one.soon < 0.45 && depthIn(one, hero, hero.r) > 0) && step.danger > 0.15;
  let dash = null;
  if (isTrapped && canDash) {
    const angle = angleTo(hero, world.place.start);
    dash = { angle, distance: 260, x: Math.cos(angle), y: Math.sin(angle) };
  } else if (isPressed) {
    dash = chooseDash(world, hero, dangers, null);
    if (dash && dash.danger > step.danger) dash = null;
  } else if (canDash && foes.length && !skill.practises && !habit) {
    if (world.time > memory.dashesAt && gap(target, hero) < 260) {
      memory.dashesAt = world.time + 1.5 + memory.random() * 3;
      dash = chooseDash(world, hero, [], { angle: angleTo(hero, target) + (memory.random() - 0.5), distance: gap(target, hero) });
    }
  } else if (canDash && foes.length && memory.hits >= Math.max(plan.hits, plan.way === "away" ? 1 : 0) && !(hits && plan.way === "away") && gap(target, hero) < 300) {
    const angle = angleTo(hero, target) + (plan.way === "away" ? Math.PI : 0);
    dash = chooseDash(world, hero, dangers, { angle, distance: gap(target, hero) });
    if (dash?.danger > 0.2 || (dash && target.isBoss && skill.sees > 2 && !isOpen(world, target) && gap(turned(hero, endOf(journeyOf(hero.power, dash.distance)), dash.angle), target) < target.r + 110)) dash = null;
  }
  if (dash) {
    memory.hits = 0;
    Object.assign(input, { dash: true, hit: false, aim: dash.angle, distance: dash.distance }, dash.x || dash.y ? { x: dash.x, y: dash.y } : {});
  }
  memory.input = { ...input, hit: false };
  return input;
}

const playBot = (world, hero, skill = false) => think(world, hero, skill === true ? "fair" : skill || "clumsy");

function walkTrip(trip, forkId = "", skill = false, hero = trip.hero) {
  const down = trip.players.some((friend) => friend.down && !friend.out);
  if (!trip.cleared || down) return playBot(trip, hero, skill);
  if (trip.mayPick(hero) && !hero.power.fork) trip.chooseFork(findPower(`${hero.power.id}-${forkId || forksOf(hero.power.bendId)[0]}`), hero);
  const { gate } = trip.place;
  if (!gate) return { x: 0, y: 0, aim: 0, distance: 200 };
  const way = wayTo(trip, hero, gate), aim = angleTo(hero, way);
  return { x: Math.cos(aim), y: Math.sin(aim), aim, distance: 200 };
}
