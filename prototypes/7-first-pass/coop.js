const RESCUE = { lasts: 20, crawl: 48, safe: 1.5, heals: 15, slip: 0.6, extra: 0.6, burst: 170, shove: 420 };
const TOGETHER = { lasts: 2.5, rest: 2, harm: 1.5, heals: 5, r: 90 };
const FRIENDLY = { lasts: 1.5, harm: 0.25, after: 2.5, causes: ["merge", "pit", "crash", "crush", "fall", "swell", "tear", "topple", "tread", "cut", "bruise", "boom", "sneak"] };

const heal = (hero, amount) => { if (!hero.down) hero.hp = Math.min(hero.maxHp, hero.hp + amount); };

function wentDown(world, hero) {
  Object.assign(hero, { helped: 0, needs: HELP.seconds, out: false, losesAt: world.time + RESCUE.lasts });
}

function stepRescue(world, dt) {
  for (const hero of world.players) {
    if (!hero.down) continue;
    const { x = 0, y = 0 } = hero.input ?? {};
    hero.wish = hero.out ? { x: 0, y: 0 } : { x, y };
    if (hero.out) continue;
    const friends = world.heroes.filter((other) => other !== hero && !other.down && gap(other, hero) < HELP.reach);
    hero.helped = clamp((hero.helped ?? 0) + dt * (friends.length ? 1 + RESCUE.extra * (friends.length - 1) : -0.5), 0, HELP.seconds);
    if (friends.length) hero.losesAt += dt;
    if (hero.helped >= HELP.seconds) helpedUp(world, hero, friends);
    else if (world.time > hero.losesAt) {
      Object.assign(hero, { out: true, helped: 0 });
      world.mark({ type: "word", body: hero, text: "Out of the fight", tone: "foe", life: 1.6 });
    }
  }
}

function helpedUp(world, hero, friends) {
  getUp(world, hero, HELP.health);
  for (const friend of friends) {
    heal(friend, RESCUE.heals);
    world.set(friend, "safe", RESCUE.safe);
  }
}

function getUp(world, hero, health) {
  Object.assign(hero, { down: false, out: false, helped: 0, losesAt: 0, hp: hero.maxHp * health });
  world.set(hero, "safe", RESCUE.safe);
  world.mark({ type: "burst", x: hero.x, y: hero.y, r: RESCUE.burst, life: 0.6 });
  world.as(hero, () => { for (const foe of world.foes) if (!foe.isBoss && !foe.ghost && gap(foe, hero) < RESCUE.burst) world.push(foe, angleTo(hero, foe), RESCUE.shove * Math.sqrt(foe.mass), true); });
}

function slip(world, helper) {
  for (const hero of world.players) if (hero.down && !hero.out && hero !== helper && gap(hero, helper) < HELP.reach) hero.helped = Math.max(0, (hero.helped ?? 0) - RESCUE.slip);
}

function bringBack(world) {
  for (const hero of world.players) if (hero.out) getUp(world, hero, HELP.health);
}

function friendOn(world, body) {
  const { acting } = world;
  if (!acting || body === acting) return null;
  const dial = Object.values(body.dials).find(({ by, target, until }) => by && by !== acting.id && Math.abs(target) > 0.5 && until > world.time);
  return dial ? world.heroes.find(({ id }) => id === dial.by) : null;
}

function joinHands(world, body, friend) {
  if (!friend || body.dummy) return;
  if ((body.together ?? 0) > world.time + TOGETHER.lasts - 0.5) return;
  if (body.kind === "rock") return void Object.assign(body, { together: world.time + TOGETHER.lasts, helper: friend });
  if (!body.isFoe) return;
  const { acting } = world, pair = [acting, friend];
  body.together = world.time + TOGETHER.lasts;
  if (pair.some((hero) => world.has(hero, "together"))) return;
  for (const hero of pair) {
    world.set(hero, "together", TOGETHER.rest);
    heal(hero, TOGETHER.heals);
  }
  world.mark({ type: "together", x: body.x, y: body.y, r: TOGETHER.r + body.r, from: acting.id, to: friend.id, life: 0.7 });
  world.mark({ type: "word", body, text: "Together!", tone: "react", life: 1 });
}
