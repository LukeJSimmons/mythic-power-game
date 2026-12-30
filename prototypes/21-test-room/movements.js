const along = (speed, angle) => ({ vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
const turnBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const LEAP_RISE = 480, LEAP_REACH = 340;
const CHARGE_SPEED = 430, CHARGE_TURN = 4.5;
const REEL_SPEED = 600, REEL_REACH = 340, REEL_CATCH = 45;
const KICK = { reach: 175, harm: 14, hop: 0.6 };
const DIVE_SPEED = 460, DIVE_REACH = 320, DIVE_BURST = 80;
const WHIRL_REACH = 95, WHIRL_SPEED = 430;
const BOUNCE_SPEED = 640;
const LEFT_SIDE = { start: { x: 620, y: 520 } };

const MOVEMENTS = {
  rush: {
    name: "Rush", mastered: "You can rush twice in a row", suffix: "", text: "I burst forward and crash into whatever I meet.",
    lesson: { ...LEFT_SIDE, todo: (dash) => `Aim at the nearest foe and ${dash}.`, spots: [["hound", 500, 520], ["hound", 440, 520]], done: ({ stats }) => stats.crash > 0 },
    go(world, hero, angle) {
      world.set(hero, "dash", 0.24);
      Object.assign(hero, along(DASH, angle), { vz: Math.max(hero.vz, 230) });
      return angle;
    },
  },

  leap: {
    name: "Leap", mastered: "You can leap twice in a row", suffix: ", leap", text: "I jump to the circle, and the landing shakes everything inside it.", aims: true, wait: 1.2,
    lesson: { ...LEFT_SIDE, todo: (dash) => `Put the orange circle on the group with your aim, and ${dash}.`, spots: [["hound", 435, 480], ["hound", 435, 560], ["hound", 395, 520]], done: ({ stats }) => stats.shock > 0 },
    spot(world, hero, angle, distance) {
      const away = clamp(distance, 40, LEAP_REACH);
      const spot = { x: clamp(hero.x + Math.cos(angle) * away, hero.r, world.place.width - hero.r), y: clamp(hero.y + Math.sin(angle) * away, hero.r, world.place.height - hero.r), r: hero.r + 4 };
      world.climbOut(spot);
      return spot;
    },
    go(world, hero, angle, distance) {
      const seconds = (2 * LEAP_RISE) / (GRAVITY * hero.gravity);
      world.set(hero, "dash", seconds);
      hero.leaping = { from: { x: hero.x, y: hero.y }, to: this.spot(world, hero, angle, distance), at: world.time, seconds };
      Object.assign(hero, { vx: 0, vy: 0, vz: LEAP_RISE });
      return angle;
    },
    step(world, hero) {
      const { from, to, at, seconds } = hero.leaping;
      const share = Math.min(1, (world.time - at) / seconds);
      Object.assign(hero, { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, vx: 0, vy: 0 });
    },
    shows(world, hero, angle, distance) {
      const { x, y } = hero.dashing && hero.leaping ? hero.leaping.to : this.spot(world, hero, angle, distance);
      return [{ type: "spot", x, y, r: hero.lift > 0 ? hero.r * 1.5 : world.shockReach(LEAP_RISE * hero.mass) }];
    },
  },

  charge: {
    name: "Charge", mastered: "You can charge twice in a row", suffix: ", charge", text: "I put my shoulder down and plough forward for a moment, steering as I go. Loose things are carried along, and rooted ones take the crash.", grounded: true, wait: 1.8,
    lesson: { ...LEFT_SIDE, todo: (dash) => `Aim at the pair and ${dash}. Push them into the posts.`, spots: [["hound", 500, 500], ["hound", 500, 540]], done: ({ stats }) => stats.crash > 0 },
    go(world, hero, angle) {
      world.set(hero, "dash", 0.9);
      Object.assign(hero, along(CHARGE_SPEED, angle));
      return angle;
    },
    step(world, hero, dt) {
      const { x, y } = hero.wish;
      if (x || y) hero.facing += clamp(turnBetween(hero.facing, Math.atan2(y, x)), -CHARGE_TURN * dt, CHARGE_TURN * dt);
      Object.assign(hero, along(CHARGE_SPEED, hero.facing));
      if (world.time > (hero.dustAt ?? 0)) {
        hero.dustAt = world.time + 0.04;
        const side = (world.random() - 0.5) * hero.r * 1.8;
        world.mark({ type: "dust", ...ahead(hero, hero.facing, -hero.r, side), r: hero.r * 0.7, life: 0.5 });
      }
      if (hero.ghost) return;
      for (const body of world.bodies) {
        const isAhead = Math.abs(turnBetween(hero.facing, angleTo(hero, body))) < 1.2;
        if (["hero", "shot"].includes(body.kind) || body.keeper || body.ghost || world.bars(body, hero) || !isAhead || Math.abs(body.z - hero.z) > 40 || gap(hero, body) > hero.r + body.r) continue;
        if (!world.has(body, "carried")) world.jolt = Math.max(world.jolt, 6);
        world.set(body, "carried", 0.2);
        const carried = CHARGE_SPEED * Math.min(1, body.flung) * Math.min(1, Math.sqrt(hero.mass / body.mass)) * (hero.pace / body.pace);
        Object.assign(body, along(carried, hero.facing), { windupLeft: 0 });
        world.set(body, "pushed", 0.25);
      }
    },
    shows: (world, hero) => (hero.dashing ? [{ type: "plough", angle: hero.facing }] : []),
  },

  reel: {
    name: "Reel", mastered: "You can reel twice in a row", suffix: ", reel", text: "I rope whatever I aim at and we're yanked together. The lighter one moves most. Roping bare ground pulls only me.", aims: true, grounded: true, wait: 1.2,
    lesson: { ...LEFT_SIDE, todo: (dash) => `Aim at the far foe until it's ringed, and ${dash}.`, spots: [["hound", 390, 520]], done: ({ stats }) => stats.crash > 0 },
    caught(world, hero, angle, distance) {
      const away = clamp(distance, 60, REEL_REACH);
      const spot = { x: clamp(hero.x + Math.cos(angle) * away, hero.r, world.place.width - hero.r), y: clamp(hero.y + Math.sin(angle) * away, hero.r, world.place.height - hero.r), z: 0, r: 0, isGround: true };
      const near = world.bodies.filter((body) => !["hero", "shot"].includes(body.kind) && !body.keeper && !body.gone && !world.bars(body, hero) && gap(body, spot) < body.r + REEL_CATCH);
      return nearestTo(spot, near) ?? spot;
    },
    go(world, hero, angle, distance) {
      hero.reeled = this.caught(world, hero, angle, distance);
      world.set(hero, "dash", 0.7);
      return angleTo(hero, hero.reeled);
    },
    step(world, hero, dt) {
      const body = hero.reeled;
      const isThere = !body || body.gone || gap(hero, body) < (body.isGround ? 14 : Math.max(hero.r, body.r) * 0.5);
      if (isThere || world.has(hero, "crashed")) {
        hero.reeled = null;
        world.set(hero, "dash", 0);
        if (body?.isGround) Object.assign(hero, { vx: 0, vy: 0 });
        return;
      }
      const angle = angleTo(hero, body);
      if (body.isGround) return Object.assign(hero, along(REEL_SPEED * Math.min(1, hero.flung), angle));
      const ease = Math.min(1, dt * 14);
      const heroShare = body.mass / (hero.mass + body.mass), between = hero.z + (body.z - hero.z) * heroShare;
      for (const [one, share, way] of [[hero, heroShare, angle], [body, 1 - heroShare, angle + Math.PI]]) {
        Object.assign(one, along(REEL_SPEED * share * one.flung, way), { z: one.z + (between - one.z) * ease });
        world.set(one, "pushed", 0.25);
      }
      body.windupLeft = 0;
    },
    shows(world, hero, angle, distance) {
      const body = hero.dashing ? hero.reeled : this.caught(world, hero, angle, distance);
      if (!body) return [];
      return [{ type: "spot", x: body.x, y: body.y, r: body.isGround ? 11 : body.r + 15 }, ...(hero.dashing ? [{ type: "rope", to: body }] : [])];
    },
  },

  kick: {
    name: "Kick off", mastered: "You can kick off twice in a row", suffix: ", kick off", text: "I kick whatever is in front of me, hard, and hop backwards. Loose things are thrown the other way.", aims: true,
    lesson: { ...LEFT_SIDE, todo: (dash) => `Aim at the foe beside you and ${dash}.`, spots: [["hound", 555, 520], ["hound", 470, 520]], done: ({ foes }) => foes.some((foe) => gap(foe, foe.home) > 40) },
    go(world, hero, angle) {
      const away = angle + Math.PI, reach = KICK.reach * Math.max(1, hero.scale), ghostly = hero.ghost ? HIT.ghostly : 1;
      world.mark({ type: "area", points: [-0.9, -0.45, 0, 0.45, 0.9].map((turn) => ahead(hero, angle + turn, reach)).concat({ x: hero.x, y: hero.y }), tone: "power", life: 0.25 });
      for (const body of world.bodies) {
        const inFront = gap(hero, body) < reach + body.r && Math.abs(turnBetween(angle, angleTo(hero, body))) < 0.95;
        if (["hero", "shot"].includes(body.kind) || body.keeper || body.ghost || !inFront || Math.abs(body.z - hero.z) > HIT.height) continue;
        world.push(body, angleTo(hero, body), 460 * Math.sqrt(hero.mass) * Math.max(1, hero.pace) * ghostly);
        world.hurt(body, KICK.harm * Math.sqrt(hero.mass) * ghostly, "hit");
      }
      world.set(hero, "dash", 0.24);
      Object.assign(hero, along((DASH * KICK.hop * hero.flung) / hero.mass ** 0.7, away), { vz: Math.max(hero.vz, 230) });
      return away;
    },
  },

  dive: {
    name: "Dive", mastered: "You can dive twice in a row", suffix: ", dive", text: "I slip under the ground, where nothing can touch me, and burst up where I aimed. Everything there is struck, and loose things are thrown into the air.", aims: true, grounded: true, wait: 1.4,
    lesson: { ...LEFT_SIDE, todo: (dash) => `Aim at the foes and ${dash}. Come up beneath them.`, spots: [["hound", 440, 495], ["hound", 440, 545]], done: ({ foes }) => foes.some(({ z }) => z > 15) },
    go(world, hero, angle, distance) {
      const away = clamp(distance, 70, DIVE_REACH);
      const spot = { x: clamp(hero.x + Math.cos(angle) * away, hero.r, world.place.width - hero.r), y: clamp(hero.y + Math.sin(angle) * away, hero.r, world.place.height - hero.r), r: hero.r + 4 };
      world.climbOut(spot);
      Object.assign(hero, { buried: true, z: 0, vz: 0, divesTo: spot });
      world.set(hero, "dash", Math.max(0.15, gap(hero, spot) / DIVE_SPEED));
      return angleTo(hero, spot);
    },
    step(world, hero, dt) {
      const left = gap(hero, hero.divesTo), speed = Math.min(DIVE_SPEED, left / dt) / hero.pace;
      Object.assign(hero, along(speed, angleTo(hero, hero.divesTo)), { z: 0, vz: 0 });
      if (world.time < (hero.dustAt ?? 0)) return;
      hero.dustAt = world.time + 0.05;
      world.mark({ type: "dust", x: hero.x, y: hero.y, r: hero.r * 0.8, life: 0.6 });
    },
    ends(world, hero) {
      if (!hero.buried) return;
      Object.assign(hero, { buried: false, ghost: false, vx: 0, vy: 0, vz: 200 });
      world.climbOut(hero);
      const reach = DIVE_BURST * Math.sqrt(Math.max(1, hero.scale));
      let burst = false;
      world.mark({ type: "pulse", x: hero.x, y: hero.y, r: reach, tone: "shock" });
      world.jolt = Math.max(world.jolt, 6);
      for (const body of world.bodies) {
        if (["hero", "shot"].includes(body.kind) || body.keeper || body.ghost || world.bars(body, hero) || Math.abs(body.z - hero.z) > HIT.height || gap(hero, body) > reach + body.r) continue;
        world.push(body, angleTo(hero, body), 240 * Math.sqrt(hero.mass));
        burst = true;
        body.vz = Math.max(body.vz, clamp(400 * Math.sqrt(hero.mass / body.mass) * body.flung, 0, 620));
        world.hurt(body, 5 * Math.sqrt(hero.mass), "hit");
      }
      if (burst) world.announceEvent("crashed", hero);
    },
    shows(world, hero, angle, distance) {
      const away = clamp(distance, 70, DIVE_REACH), { x, y } = hero.dashing && hero.buried && hero.divesTo ? hero.divesTo : ahead(hero, angle, away);
      return [{ type: "spot", x, y, r: DIVE_BURST * Math.sqrt(Math.max(1, hero.scale)) }];
    },
  },

  whirl: {
    name: "Whirl", mastered: "You can whirl twice in a row", suffix: ", whirl", text: "I spin and swing loose things close around me, then let go. They all fly where I aimed. Rooted things are struck.", aims: true, wait: 1.5,
    lesson: { ...LEFT_SIDE, todo: (dash) => `Aim at the foe beside you and ${dash}. It's swung round and thrown.`, spots: [["hound", 550, 500], ["hound", 550, 545]], done: ({ foes }) => foes.some((foe) => gap(foe, foe.home) > 90) },
    reach: (hero) => WHIRL_REACH * Math.max(1, Math.sqrt(hero.scale)),
    caught(world, hero) {
      if (hero.ghost) return [];
      return world.bodies.filter((body) => !["hero", "shot"].includes(body.kind) && !body.keeper && !body.gone && !world.bars(body, hero) && Math.abs(body.z - hero.z) < HIT.height && gap(hero, body) < this.reach(hero) + body.r);
    },
    go(world, hero, angle) {
      world.set(hero, "dash", 0.6);
      hero.whirlsTo = angle;
      return angle;
    },
    step(world, hero, dt) {
      const { x, y } = hero.wish ?? { x: 0, y: 0 };
      Object.assign(hero, { vx: x * hero.walkSpeed, vy: y * hero.walkSpeed, facing: hero.facing + dt * 21 });
      for (const body of this.caught(world, hero)) {
        const out = angleTo(hero, body), heft = Math.min(1, Math.sqrt(hero.mass / body.mass)) * Math.min(1.2, body.flung);
        const swing = along(WHIRL_SPEED * heft, out + Math.PI / 2), hold = along((hero.r + body.r + 25 - gap(hero, body)) * 6 * heft, out);
        Object.assign(body, { vx: (swing.vx + hold.vx) / body.pace, vy: (swing.vy + hold.vy) / body.pace, windupLeft: 0 });
        world.set(body, "pushed", 0.2);
        world.set(body, "crashed", 0.05);
      }
    },
    ends(world, hero) {
      if (hero.whirlsTo === undefined || hero.whirlsTo === null) return;
      hero.facing = hero.whirlsTo;
      for (const body of this.caught(world, hero)) {
        Object.assign(body, { vx: 0, vy: 0, vz: Math.max(body.vz, 120) });
        world.set(body, "crashed", 0);
        world.push(body, hero.whirlsTo, 620 * Math.sqrt(hero.mass) * Math.max(1, hero.pace));
        world.hurt(body, 5 * Math.sqrt(hero.mass), "hit");
      }
      hero.whirlsTo = null;
    },
    shows(world, hero) { return [{ type: "spot", x: hero.x, y: hero.y, r: this.reach(hero) }]; },
  },

  ricochet: {
    name: "Ricochet", mastered: "You can ricochet twice in a row", suffix: ", ricochet", text: "I shoot forward and bounce off whatever I hit, leaving at the angle I struck it, up to four times.", grounded: true, wait: 1.5,
    lesson: { ...LEFT_SIDE, todo: (dash) => `Aim at the nearest foe and ${dash}. You bounce on to the next.`, spots: [["hound", 500, 520], ["hound", 430, 420], ["hound", 400, 590]], done: ({ foes }) => foes.filter((foe) => gap(foe, foe.home) > 12).length > 1 },
    go(world, hero, angle) {
      world.set(hero, "dash", 0.45);
      Object.assign(hero, along(BOUNCE_SPEED, angle), { bounces: 4, heading: angle });
      return angle;
    },
    step(world, hero) {
      const { width, height } = world.place, { x, y, r } = hero;
      if ((x <= r + 1 && Math.cos(hero.heading) < 0) || (x >= width - r - 1 && Math.cos(hero.heading) > 0)) hero.heading = Math.PI - hero.heading;
      if ((y <= r + 1 && Math.sin(hero.heading) < 0) || (y >= height - r - 1 && Math.sin(hero.heading) > 0)) hero.heading *= -1;
      if (MAP.isWall(x + Math.cos(hero.heading) * 30, y)) hero.heading = Math.PI - hero.heading;
      if (MAP.isWall(x, y + Math.sin(hero.heading) * 30)) hero.heading *= -1;
      const isOpen = (body) => body.isFoe && !body.soft && !body.gone && !body.ghost && !world.has(body, "bounced");
      const met = hero.ghost ? null : world.foes.find((foe) => isOpen(foe) && Math.abs(foe.z - hero.z) < HIT.height && gap(foe, hero) < foe.r + r + 12);
      if (met) {
        world.set(met, "bounced", 1);
        world.push(met, angleTo(hero, met), 330 * Math.sqrt(hero.mass) * Math.max(1, hero.pace));
        world.hurt(met, 9 * Math.sqrt(hero.mass), "hit");
        world.jolt = Math.max(world.jolt, 5);
        hero.bounces--;
        const away = 2 * angleTo(met, hero) - hero.heading + Math.PI;
        const off = (foe) => Math.abs(Math.atan2(Math.sin(angleTo(hero, foe) - away), Math.cos(angleTo(hero, foe) - away)));
        const next = nearestTo(hero, world.foes.filter((foe) => isOpen(foe) && gap(foe, hero) < 320 && off(foe) < 0.25));
        hero.heading = next ? angleTo(hero, next) : away;
        world.set(hero, "dash", hero.bounces > 0 ? 0.4 : 0.12);
      }
      Object.assign(hero, along(BOUNCE_SPEED, hero.heading), { facing: hero.heading });
    },
  },
};
