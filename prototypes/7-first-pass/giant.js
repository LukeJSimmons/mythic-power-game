const GIANT = { near: 250, step: 120, reach: 175, hit: 30, shove: 560, jams: 0.8, warns: 1.05, sinks: 0.09, edge: 0.2, struck: 0.03, boulder: { seconds: 1.3, r: 84, harm: 26, size: 27, isBoulder: true }, helpers: [{}, { hound: 3 }, { shield: 2, hound: 1 }] };

const STRIDES = {
  wait(world, boss, target) {
    boss.facing = angleTo(boss, target);
    if (world.time < boss.restsUntil) return void (gap(boss, target) > 120 && world.foeWalks(boss, boss.facing));
    const canStomp = boss.z <= 12 && !boss.ghost, isNear = gap(boss, target) < GIANT.near;
    if (canStomp && isNear) return raisesFoot(world, boss, target, 1 + boss.phase);
    Object.assign(boss, { mood: "lift", until: world.time + 0.75 });
  },
  stomp(world, boss, target) {
    const [circle] = boss.warns, left = circle.at - world.time;
    if (left > 0) {
      world.set(boss, "dash", 0.05);
      return void Object.assign(boss, { vx: (circle.x - boss.x) / Math.max(left, 0.1) / boss.pace, vy: (circle.y - boss.y) / Math.max(left, 0.1) / boss.pace });
    }
    Object.assign(boss, { vx: 0, vy: 0, warns: [] });
    if (boss.z > 12 || boss.ghost) return bossRests(world, boss, 1);
    world.jolt = 14;
    const landed = { ...circle, x: boss.x, y: boss.y };
    world.mark({ type: "pulse", ...landed, tone: "foe", life: 0.5 });
    strikesCircle(world, landed, GIANT.hit * boss.scale, GIANT.shove, (hero) => {
      for (const action of ["hit", "dash"]) hero.ready[action] = Math.max(hero.ready[action] ?? 0, world.time + GIANT.jams);
    });
    const patch = world.place.thin?.find((one) => gap(one, boss) < one.r);
    if (patch) return fallsThrough(world, boss, patch);
    if (--boss.stomps > 0) return raisesFoot(world, boss, target, boss.stomps);
    bossRests(world, boss, 2.3 - boss.phase * 0.2);
  },
  lift(world, boss, target) {
    boss.facing = angleTo(boss, target);
    if (world.time < boss.until) return;
    const near = world.heroes.filter(({ down }) => !down).sort((a, b) => gap(a, boss) - gap(b, boss));
    const many = Math.max(1 + boss.phase, Math.ceil(near.length / 2));
    for (let i = 0; i < many; i++) {
      const hero = near[i % near.length] ?? world.hero, away = i < near.length ? 0 : 150, turn = world.random() * 6.28;
      const spot = { x: hero.x + hero.vx * 0.4 + Math.cos(turn) * away, y: hero.y + hero.vy * 0.4 + Math.sin(turn) * away };
      sendRock(world, boss, spot, GIANT.boulder);
    }
    bossRests(world, boss, 1.9 - boss.phase * 0.2);
  },
};

function raisesFoot(world, boss, target, stomps) {
  const away = Math.min(GIANT.step, gap(boss, target)), angle = angleTo(boss, target);
  const spot = { x: boss.x + Math.cos(angle) * away, y: boss.y + Math.sin(angle) * away, r: boss.r };
  world.climbOut(spot);
  Object.assign(boss, { mood: "stomp", stomps, facing: angle, warns: [circleAt(world, spot, GIANT.reach * Math.sqrt(boss.scale), GIANT.warns - boss.phase * 0.08)] });
}

function fallsThrough(world, boss, patch) {
  breaks(world, "thin", patch);
  world.mark({ type: "pulse", x: patch.x, y: patch.y, r: patch.r, tone: "crash", life: 0.6 });
  daze(world, boss, BOSS.daze + 0.4, "Fell through!");
  boss.sunkUntil = world.time + BOSS.daze + 0.4;
  wound(world, boss, GIANT.sinks, "crash");
}

addFoe("giant", {
  name: "The Giant", worth: 12, hasHide: true,
  body: { r: 46, hp: 5600, mass: 7, walkSpeed: 80, grip: 1100, hit: 30, windup: 1, rest: 2, reach: 0, isBoss: true },
  arrives: bossStart,
  think(world, boss, target, dt) {
    boss.wish = { x: 0, y: 0 };
    shrugsOff(world, boss, dt);
    bossPhase(world, boss, GIANT.helpers);
    if (world.has(boss, "stunned")) return;
    STRIDES[boss.mood](world, boss, target);
  },
  rocked(world, boss) {
    if (world.has(boss, "rocked")) return;
    world.set(boss, "rocked", 1);
    world.mark({ type: "word", body: boss, text: "Cracked!", tone: "react", life: 0.9 });
    wound(world, boss, GIANT.struck, "crash");
  },
  goOver: (world, boss) => climbsBack(world, boss, GIANT.edge),
});
