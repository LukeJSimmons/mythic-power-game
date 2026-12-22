const BENDS = {
  steal: {
    name: "Steal",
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
};
