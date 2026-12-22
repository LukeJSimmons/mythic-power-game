const BOSS = { returns: 14, daze: 2.6, hide: 0.05, heals: 0.7, bears: 3, shrugs: 4.5 };

function bossPhase(world, boss, helpers) {
  const phase = Math.min(2, Math.floor(3 - (boss.hp / boss.maxHp) * 3 + 0.001));
  if (phase <= boss.phase) return;
  boss.phase = phase;
  world.mark({ type: "word", body: boss, text: "Angry!", tone: "foe", life: 1 });
  const spots = world.place.entries.filter(([x, y]) => gap({ x, y }, world.hero) > 300);
  let turn = 0;
  for (const [kind, many] of Object.entries(helpers[phase])) for (let i = 0; i < many; i++) world.arrive(kind, spots[turn++ % spots.length]);
  bringBack(world);
}

function bossStart(world) {
  if (world.place.lair) return { ...world.place.lair, mood: "wait", phase: 0, warns: [] };
  const [x, y] = [...world.place.entries].sort((a, b) => gap(world.hero, { x: b[0], y: b[1] }) - gap(world.hero, { x: a[0], y: a[1] }))[0];
  return { x, y, mood: "wait", phase: 0, warns: [] };
}

function bossRests(world, boss, seconds) {
  world.set(boss, "dash", 0);
  Object.assign(boss, { mood: "wait", warns: [], restsUntil: world.time + seconds });
}

function wound(world, boss, whole, cause) {
  const share = whole / (1 + PARTY.wound * (world.players.length - 1));
  world.flatly(() => world.hurt(boss, boss.maxHp * share * boss.toughness * Math.sqrt(boss.scale), cause));
}

function daze(world, boss, seconds, text) {
  bossRests(world, boss, seconds);
  world.set(boss, "stunned", seconds);
  world.jolt = 14;
  world.mark({ type: "word", body: boss, text, tone: "react", life: 1.2 });
}

function breaks(world, list, one) {
  const all = world.place[list];
  all.splice(all.indexOf(one), 1);
  world.broken.push({ list, one, at: world.time + BOSS.returns });
}

function climbsBack(world, boss, share) {
  world.mark({ type: "word", body: { x: boss.x, y: boss.y, z: 0, r: 40 }, text: "Over the edge!", tone: "crash", life: 1.4 });
  for (const law of Object.keys(boss.dials)) world.restore(boss, law);
  const spots = [world.place.lair, ...world.place.entries.map(([x, y]) => ({ x, y }))].filter((spot) => spot && !world.overPit(spot));
  const { x, y } = spots.sort((a, b) => gap(b, world.hero) - gap(a, world.hero))[0];
  Object.assign(boss, { x, y, z: 0, vx: 0, vy: 0, vz: 0, under: false });
  daze(world, boss, 1.4, "Climbs back");
  wound(world, boss, share, "pit");
}

function thickHide(world, boss) {
  boss.sore = (boss.sore ?? 0) * Math.exp(-BOSS.heals * (world.time - (boss.soreAt ?? world.time)));
  boss.soreAt = world.time;
  return 1 / (1 + boss.sore / (boss.maxHp * BOSS.hide));
}

function shrugsOff(world, boss, dt) {
  const isHeld = !boss.under && (boss.z > 12 || boss.ghost);
  boss.heldFor = Math.max(0, (boss.heldFor ?? 0) + (isHeld ? dt : -dt * 0.5));
  if (boss.heldFor < BOSS.bears) return;
  Object.assign(boss, { heldFor: 0, shrugsUntil: world.time + BOSS.shrugs });
  for (const [law, { target }] of Object.entries(boss.dials)) if (target < 0) world.restore(boss, law);
  world.mark({ type: "word", body: boss, text: "Shrugs it off!", tone: "foe", life: 1 });
}
