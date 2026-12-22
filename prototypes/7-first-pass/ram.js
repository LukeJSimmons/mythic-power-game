const RAM = { speed: 560, brake: 1700, sees: 130, lasts: 1.7, pillar: 60, helpers: [0, 2, 3] };

addFoe("ram", {
  name: "The Ram", worth: 12,
  body: { r: 38, hp: 5200, mass: 5, walkSpeed: 60, grip: 900, hit: 32, windup: 1, rest: 1.5, reach: 0, isBoss: true },
  arrives: () => ({ x: 1080, y: 550, mood: "wait", phase: 0 }),

  think(world, ram, target, dt) {
    ram.wish = { x: 0, y: 0 };
    const phase = Math.min(2, Math.floor(3 - (ram.hp / ram.maxHp) * 3 + 0.001));
    if (phase > ram.phase) ramAngers(world, ram, phase);
    if (ram.mood === "charge") return ramCharges(world, ram, dt);
    if (world.has(ram, "stunned")) {
      ram.mood = "wait";
      return;
    }
    if (world.time < ram.restsUntil) return;
    if (ram.mood === "wait") Object.assign(ram, { mood: "aim", chargesAt: world.time + 1.1 - ram.phase * 0.15 });
    if (world.time < ram.chargesAt - 0.3) ram.facing = angleTo(ram, target);
    if (world.time < ram.chargesAt) return;
    Object.assign(ram, { mood: "charge", chargeEnds: world.time + RAM.lasts, struck: new Set() });
  },

  meetPost(world, ram, post) {
    if (ram.mood !== "charge" || world.speedOf(ram) < 200) return world.hitWall(ram);
    world.jolt = 14;
    world.mark({ type: "pulse", x: post.x, y: post.y, r: 80, tone: "crash", life: 0.5 });
    if (post.isPillar && ram.scale > 0.75) {
      world.place.posts.splice(world.place.posts.indexOf(post), 1);
      (world.broken ??= []).push({ post, at: world.time + 14 });
    }
    Object.assign(ram, { vx: -ram.vx * (0.25 + ram.bounce), vy: -ram.vy * (0.25 + ram.bounce) });
    world.set(ram, "stunned", 2);
    ramRests(world, ram, 2.2);
    world.set(ram, "crashed", 0.4);
    world.hurt(ram, RAM.pillar * ram.impact, "crash");
    world.announceEvent("crashed", ram);
    world.mark({ type: "word", body: ram, text: "Dazed!", tone: "react", life: 1 });
  },

  goOver(world, ram) {
    world.mark({ type: "word", body: { x: ram.x, y: ram.y, z: 0, r: 40 }, text: "Over the edge!", tone: "crash", life: 1.4 });
    world.jolt = 14;
    for (const law of Object.keys(ram.dials)) world.restore(ram, law);
    const { x, y } = [{ x: 1120, y: 550 }, { x: 380, y: 550 }].sort((a, b) => gap(b, world.hero) - gap(a, world.hero))[0];
    Object.assign(ram, { x, y, vx: 0, vy: 0 });
    ramRests(world, ram, 2);
    world.set(ram, "stunned", 1);
    world.hurt(ram, (ram.maxHp / 3) * ram.toughness * Math.sqrt(ram.scale), "pit");
  },
});

function ramAngers(world, ram, phase) {
  ram.phase = phase;
  world.mark({ type: "word", body: ram, text: "Angry!", tone: "foe", life: 1 });
  const spots = world.place.entries.filter(([x, y]) => gap({ x, y }, world.hero) > 300);
  for (let i = 0; i < RAM.helpers[phase]; i++) world.arrive("hound", spots[i % spots.length]);
}

function ramCharges(world, ram, dt) {
  world.set(ram, "dash", 0.05);
  const top = RAM.speed * (1 + ram.phase * 0.1);
  const sees = { x: ram.x + Math.cos(ram.facing) * RAM.sees, y: ram.y + Math.sin(ram.facing) * RAM.sees };
  const speed = Math.hypot(ram.vx, ram.vy);
  if (world.overPit(sees) || world.time > ram.chargeEnds) {
    const grip = RAM.brake * ram.hold * dt * (world.has(ram, "swept") ? 0.35 : 1) * (ram.z > 6 ? 0.1 : 1);
    const share = Math.max(0, 1 - grip / (speed || 1));
    Object.assign(ram, { vx: ram.vx * share, vy: ram.vy * share });
    if (speed < 60 || world.time > ram.chargeEnds + 1.2) ramRests(world, ram, KINDS.ram.rest - ram.phase * 0.55);
  } else {
    const ahead = { x: Math.cos(ram.facing), y: Math.sin(ram.facing) };
    const along = ram.vx * ahead.x + ram.vy * ahead.y, across = ram.vy * ahead.x - ram.vx * ahead.y;
    const forward = along + (top - along) * Math.min(1, dt * 4), aside = across * (1 - dt * (world.has(ram, "swept") ? 0 : 0.8));
    Object.assign(ram, { vx: ahead.x * forward - ahead.y * aside, vy: ahead.y * forward + ahead.x * aside });
    if (world.time > (ram.dustAt ?? 0) && ram.z < 6) {
      ram.dustAt = world.time + 0.05;
      world.mark({ type: "dust", x: ram.x, y: ram.y, r: ram.r * 0.6, life: 0.5 });
    }
  }
  if (ram.ghost) return;
  for (const hero of world.heroes) {
    if (hero.down || hero.ghost || ram.struck.has(hero) || speed < 180 || Math.abs(hero.z - ram.z) > 40 || gap(hero, ram) > hero.r + ram.r + 4) continue;
    ram.struck.add(hero);
    world.set(hero, "crashed", 0.4);
    world.set(ram, "crashed", 0.4);
    world.hurt(hero, ram.hit * ram.scale, "shot");
    world.push(hero, angleTo(ram, hero), 420 * Math.sqrt(hero.mass));
    world.jolt = 12;
  }
}

function ramRests(world, ram, seconds) {
  world.set(ram, "dash", 0);
  Object.assign(ram, { mood: "wait", restsUntil: world.time + seconds });
}
