const along = (speed, angle) => ({ vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
const turnBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const LEAP_RISE = 480, LEAP_REACH = 340;
const CHARGE_SPEED = 430, CHARGE_TURN = 4.5;
const REEL_SPEED = 600, REEL_REACH = 340, REEL_CATCH = 45;
const KICK_REACH = 150;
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
      const { x, y } = hero.dashing ? hero.leaping.to : this.spot(world, hero, angle, distance);
      return [{ type: "spot", x, y, r: hero.lift > 0 ? hero.r * 1.5 : world.shockReach(LEAP_RISE * hero.mass) }];
    },
  },

  charge: {
    name: "Charge", mastered: "You can charge twice in a row", suffix: ", charge", text: "I put my shoulder down and plough forward for a moment, steering as I go. Everyone I meet is carried along.", grounded: true, wait: 1.8,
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
        if (["hero", "shot"].includes(body.kind) || body.ghost || !isAhead || Math.abs(body.z - hero.z) > 40 || gap(hero, body) > hero.r + body.r) continue;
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
    name: "Reel", mastered: "You can reel twice in a row", suffix: ", reel", text: "I rope whoever I aim at and we're yanked together. The lighter one moves most. Roping bare ground pulls only me.", aims: true, grounded: true, wait: 1.2,
    lesson: { ...LEFT_SIDE, todo: (dash) => `Aim at the far foe until it's ringed, and ${dash}.`, spots: [["hound", 390, 520]], done: ({ stats }) => stats.crash > 0 },
    caught(world, hero, angle, distance) {
      const away = clamp(distance, 60, REEL_REACH);
      const spot = { x: clamp(hero.x + Math.cos(angle) * away, hero.r, world.place.width - hero.r), y: clamp(hero.y + Math.sin(angle) * away, hero.r, world.place.height - hero.r), z: 0, r: 0, isGround: true };
      const near = world.bodies.filter((body) => !["hero", "shot"].includes(body.kind) && !body.gone && gap(body, spot) < body.r + REEL_CATCH);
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
    name: "Kick off", mastered: "You can kick off twice in a row", suffix: ", kick off", text: "I'm thrown backwards, and foes in front of me are thrown the other way.", aims: true,
    lesson: { ...LEFT_SIDE, todo: (dash) => `Aim at the foe beside you and ${dash}.`, spots: [["hound", 555, 520], ["hound", 470, 520]], done: ({ foes }) => foes.some((foe) => gap(foe, foe.home) > 40) },
    go(world, hero, angle) {
      const away = angle + Math.PI, reach = KICK_REACH * Math.max(1, hero.scale);
      world.mark({ type: "area", points: [-0.9, -0.45, 0, 0.45, 0.9].map((turn) => ahead(hero, angle + turn, reach)).concat({ x: hero.x, y: hero.y }), tone: "power", life: 0.25 });
      for (const body of world.bodies) {
        const inFront = gap(hero, body) < reach + body.r && Math.abs(turnBetween(angle, angleTo(hero, body))) < 0.95;
        if (["hero", "shot"].includes(body.kind) || body.ghost || hero.ghost || !inFront || Math.abs(body.z - hero.z) > 50) continue;
        world.push(body, angleTo(hero, body), 460 * Math.sqrt(hero.mass) * Math.max(1, hero.pace));
        world.hurt(body, 5 * Math.sqrt(hero.mass), "hit");
      }
      world.set(hero, "dash", 0.24);
      Object.assign(hero, along((DASH * hero.flung) / hero.mass ** 0.7, away), { vz: Math.max(hero.vz, 230) });
      return away;
    },
  },
};
