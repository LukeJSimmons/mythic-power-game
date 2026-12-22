const BENDS = {
  steal: {
    name: "Steal",
    spots: [["hound", 890, 490], ["hound", 890, 560]],
    power: ({ noun }) => `What I hit loses its ${noun}, and I gain it.`,
    dash: () => "I spend everything I stole, and it all goes back.",
    tip: ({ high }) => `Hit a few foes until you're ${high}. Then dash into something.`,
    start(hero) { hero.stolen = []; },
    hit(world, hero, bodies) {
      let taken = 0;
      for (const body of bodies) {
        const before = world.level(body, hero.law);
        const after = Math.max(-LIMIT, before - 1.7);
        taken += before - after;
        world.change(body, hero.law, after, 4.5);
        hero.stolen.push(body);
        world.flow(body, hero, "high");
      }
      if (taken) world.change(hero, hero.law, Math.min(LIMIT, world.level(hero, hero.law) + 0.4 + taken * 0.4), Infinity);
    },
    landed(world, hero) {
      for (const body of hero.stolen) world.restore(body, hero.law);
      world.restore(hero, hero.law);
      hero.stolen = [];
    },
  },

  bind: {
    name: "Bind",
    spots: [["hound", 890, 490], ["hound", 890, 560]],
    power: () => "What I hit is tied to me. Move, change or hurt one of us, and the rest feel it.",
    dash: ({ low, high }) => `I turn ${low}. If I'm already ${low}, I turn ${high}.`,
    tip: () => "Hit two or three foes. Dash, then dash again.",
    start(hero) { hero.ties = []; },
    hit(world, hero, bodies) {
      for (const body of bodies) {
        hero.ties = hero.ties.filter((tie) => tie.body !== body);
        hero.ties.push({ body, until: world.time + 9 });
        world.flow(hero, body, "power");
      }
      hero.ties = hero.ties.slice(-5);
    },
    dashed(world, hero) {
      world.change(hero, hero.law, world.level(hero, hero.law) < -0.4 ? LIMIT : -LIMIT, 3);
    },
    step(world, hero) {
      hero.ties = hero.ties.filter(({ body, until }) => !body.gone && until > world.time);
    },
  },

  tide: {
    name: "Tide",
    spots: [["hound", 890, 520]],
    power: ({ low, high }) => `I keep swinging between ${low} and ${high}. What I hit becomes whatever I am right now.`,
    dash: () => "I stop swinging for two seconds.",
    tip: ({ low, high }) => `Watch the bar beside you. Hit foes when it's ${high}, then when it's ${low}.`,
    start(hero) { Object.assign(hero, { phase: 0, heldUntil: 0 }); },
    hit(world, hero, bodies) {
      for (const body of bodies) {
        world.change(body, hero.law, world.level(hero, hero.law), 3);
        world.flow(hero, body, world.level(hero, hero.law) > 0 ? "high" : "low");
      }
    },
    dashed(world, hero) { hero.heldUntil = world.time + 2; },
    step(world, hero, dt) {
      if (world.time > hero.heldUntil) hero.phase += dt / 5.5;
      world.change(hero, hero.law, LIMIT * Math.sin(hero.phase * Math.PI * 2), 1);
    },
  },

  store: {
    name: "Store",
    spots: [["hound", 890, 520]],
    power: () => "What I hit is marked, up to three times. Nothing else happens yet.",
    dash: ({ low, high }) => `Every mark lands at once: ${low}, then thrown and ${high}. More marks, more effect.`,
    tip: () => "Hit foes two or three times each. Then dash and watch.",
    start(hero) { Object.assign(hero, { marked: new Map(), landing: [] }); },
    hit(world, hero, bodies) {
      for (const body of bodies) {
        hero.marked.set(body, Math.min(3, (hero.marked.get(body) ?? 0) + 1));
        world.flow(hero, body, "power");
      }
    },
    dashed(world, hero) {
      for (const [body, marks] of hero.marked) {
        const strength = [0, 1, 1.5, LIMIT][marks];
        world.change(body, hero.law, -strength, 1.6);
        hero.landing.push({ body, strength, at: world.time + 1.1 });
      }
      hero.marked.clear();
    },
    step(world, hero) {
      for (const { body, strength, at } of hero.landing) {
        if (at > world.time || body.gone) continue;
        world.push(body, angleTo(hero, body), strength * 230);
        world.change(body, hero.law, strength, 1.6);
      }
      hero.landing = hero.landing.filter(({ at }) => at > world.time);
      for (const body of hero.marked.keys()) if (body.gone) hero.marked.delete(body);
    },
  },

  place: {
    name: "Place",
    spots: [["hound", 890, 520]],
    power: ({ low }) => `I plant a circle where I hit. Everything inside turns ${low}, even me. I can have three.`,
    dash: ({ low, high }) => `My circles flip between ${low} and ${high}.`,
    tip: () => "Plant circles under the foes. Dash to flip them.",
    start(hero) { hero.circles = []; },
    hit(world, hero, bodies, { x, y }) {
      if (hero.circles.some((circle) => gap(circle, { x, y }) < 95)) return;
      hero.circles = [...hero.circles, { x, y, r: 100, level: -LIMIT, until: world.time + 15 }].slice(-3);
    },
    dashed(world, hero) { for (const circle of hero.circles) circle.level *= -1; },
    step(world, hero) {
      hero.circles = hero.circles.filter(({ until }) => until > world.time);
      for (const circle of hero.circles)
        for (const body of world.bodies) if (gap(body, circle) < circle.r) world.change(body, hero.law, circle.level, 0.35);
    },
  },

  spread: {
    name: "Spread",
    spots: [["hound", 890, 520], ["hound", 934, 520], ["hound", 978, 520]],
    power: ({ low }) => `What I hit turns ${low}, and passes it to whatever it touches.`,
    dash: ({ low, high }) => `Everything carrying it flips between ${low} and ${high}.`,
    tip: () => "Hit one foe in a crowd and watch it travel. Then dash.",
    start(hero) { hero.carriers = new Map(); },
    hit(world, hero, bodies) { for (const body of bodies) this.give(world, hero, hero, body, -LIMIT, world.time + 5); },
    give(world, hero, from, body, level, until) {
      hero.carriers.set(body, { level, until });
      world.change(body, hero.law, level, until - world.time);
      world.flow(from, body, level > 0 ? "high" : "low");
    },
    dashed(world, hero) {
      for (const [body, { level }] of hero.carriers) this.give(world, hero, hero, body, -level, world.time + 3);
    },
    step(world, hero) {
      for (const [body, { level, until }] of [...hero.carriers]) {
        if (body.gone || until <= world.time) {
          hero.carriers.delete(body);
          continue;
        }
        for (const other of world.bodies)
          if (other !== hero && other !== body && !hero.carriers.has(other) && Math.abs(other.z - body.z) < 60 && gap(other, body) < other.r + body.r + 16)
            this.give(world, hero, body, other, level, until);
      }
    },
  },
};
