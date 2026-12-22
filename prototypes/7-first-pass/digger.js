const DIGGER = { pace: 4, reach: 122, hit: 30, shove: 460, warns: 0.95, longest: 2.2, roof: 0.08, edge: 0.2, rocks: { seconds: 1.2, r: 64, harm: 18, stays: 3.5 }, helpers: [{}, { burrower: 1, hound: 2 }, { burrower: 2, hound: 1 }] };

const DIGS = {
  wait(world, boss, target) {
    boss.facing = angleTo(boss, target);
    if (world.time < boss.restsUntil) return void (gap(boss, target) > 90 && world.foeWalks(boss, boss.facing));
    if (boss.z > 12 || boss.ghost) return Object.assign(boss, { mood: "roof", until: world.time + 0.6 });
    Object.assign(boss, { mood: "dive", until: world.time + 0.55, bursts: boss.phase === 2 ? 2 : 1 });
  },
  dive(world, boss) {
    if (world.time < boss.until) return;
    if (boss.z > 12) return bossRests(world, boss, 0.4);
    world.mark({ type: "dust", x: boss.x, y: boss.y, r: boss.r * 1.6, life: 0.7 });
    Object.assign(boss, { mood: "hunt", under: true, z: 0, vz: 0, until: world.time + DIGGER.longest });
  },
  hunt(world, boss, target) {
    boss.facing = angleTo(boss, target);
    if (gap(boss, target) > 36 && world.time < boss.until) return world.foeWalks(boss, boss.facing, DIGGER.pace);
    world.climbOut(boss);
    Object.assign(boss, { mood: "rise", vx: 0, vy: 0, warns: [circleAt(world, boss, DIGGER.reach * Math.sqrt(boss.scale), DIGGER.warns - boss.phase * 0.1)] });
  },
  rise(world, boss) {
    const [circle] = boss.warns;
    Object.assign(boss, { x: circle.x, y: circle.y, vx: 0, vy: 0 });
    if (world.time < circle.at) return;
    Object.assign(boss, { under: false, ghost: false, warns: [], bursts: boss.bursts - 1 });
    world.jolt = 13;
    world.mark({ type: "pulse", ...circle, tone: "foe", life: 0.45 });
    strikesCircle(world, circle, DIGGER.hit * boss.scale, DIGGER.shove, (hero) => { hero.vz = Math.max(hero.vz, 300); });
    const prop = nearestTo(circle, world.place.posts.filter((post) => post.isProp && gap(post, circle) < circle.r + post.r));
    if (prop) return roofFalls(world, boss, prop);
    if (boss.bursts > 0) return Object.assign(boss, { mood: "dive", until: world.time + 0.6 });
    if (boss.phase) return Object.assign(boss, { mood: "roof", until: world.time + 0.6 });
    bossRests(world, boss, 2.6);
  },
  roof(world, boss) {
    if (world.time < boss.until) return;
    world.jolt = 9;
    const { width, height } = world.place, some = 2 + boss.phase + world.players.length;
    const near = world.heroes.filter(({ down }) => !down);
    for (let i = 0; i < some; i++) {
      const hero = near[i % near.length] ?? world.hero, isAimed = i < near.length, away = isAimed ? 0 : 130 + world.random() * 130, turn = world.random() * 6.28;
      const spot = { x: clamp(hero.x + Math.cos(turn) * away, 60, width - 60), y: clamp(hero.y + Math.sin(turn) * away, 60, height - 60) };
      if (!world.overPit(spot)) sendRock(world, boss, spot, { ...DIGGER.rocks, isRoof: true });
    }
    bossRests(world, boss, 2.7 - boss.phase * 0.2);
  },
};

function roofFalls(world, boss, prop) {
  breaks(world, "posts", prop);
  world.mark({ type: "pulse", x: prop.x, y: prop.y, r: 130, tone: "crash", life: 0.6 });
  daze(world, boss, BOSS.daze, "The roof fell on it!");
  wound(world, boss, DIGGER.roof, "crash");
}

addFoe("digger", {
  name: "The Digger", worth: 12, hasHide: true,
  body: { r: 36, hp: 6000, mass: 4.5, walkSpeed: 75, grip: 1600, hit: 30, windup: 1, rest: 2.6, reach: 0, isBoss: true },
  arrives: bossStart,
  think(world, boss, target, dt) {
    boss.wish = { x: 0, y: 0 };
    shrugsOff(world, boss, dt);
    bossPhase(world, boss, DIGGER.helpers);
    if (!boss.under && world.has(boss, "stunned")) return;
    DIGS[boss.mood](world, boss, target);
  },
  goOver: (world, boss) => climbsBack(world, boss, DIGGER.edge),
});
