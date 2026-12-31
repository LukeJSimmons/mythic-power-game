function showFork(world, hero) { if (hero === world.hero) world.seen.fork = true; }

const BENDS = {
  steal: {
    name: "Steal", mastered: "You steal from everyone near the foe you hit",
    spots: [["hound", 890, 490], ["hound", 890, 560]],
    power: ({ noun }) => `What I hit loses its ${noun}, and I gain it.`,
    dash: () => "The first thing I touch gets everything I stole, for a few seconds.",
    tip: ({ high }) => `Hit a few things until you're ${high}. Then dash into something.`,
    start(hero) { hero.stolen = []; },
    hit(world, hero, struck) {
      const isNear = (foe) => struck.some((body) => body.isFoe && gap(body, foe) < 130);
      const bodies = world.mastered("bend") ? [...new Set([...struck, ...world.foes.filter((foe) => !foe.gone && isNear(foe))])] : struck;
      let taken = 0;
      for (const body of bodies) {
        const before = world.level(body, hero.law);
        const after = Math.min(before, Math.max(-hero.limit, before - 0.85 * hero.limit));
        taken += before - after;
        world.change(body, hero.law, after, 4.5);
        hero.stolen.push(body);
        world.flow(body, hero, "high");
      }
      if (taken) world.change(hero, hero.law, Math.min(hero.limit, world.level(hero, hero.law) + 0.35 * hero.limit + taken * 0.5), Infinity);
    },
    dashed(world, hero) { hero.givingUntil = world.time + 0.6; },
    step(world, hero) {
      if (!hero.givingUntil) return;
      const level = world.level(hero, hero.law);
      const touched = level > 0 && world.bodies.find((body) => body !== hero && body.kind !== "hero" && body.kind !== "shot" && !body.gone && !body.buried && !body.made && !body.keeper && gap(body, hero) < body.r + hero.r + 20 && Math.abs(body.z - hero.z) < 130);
      if (!touched && world.time < hero.givingUntil) return;
      hero.givingUntil = 0;
      for (const body of hero.stolen) if (body !== touched) world.restore(body, hero.law);
      hero.stolen = [];
      world.restore(hero, hero.law);
      if (!touched) return;
      world.change(touched, hero.law, level, 4.5);
      world.flow(hero, touched, "high");
    },
    forks: {
      hoard: {
        name: "Hoard", text: "My dash gives theirs back, but I keep mine. I lose some each time I'm hurt instead.",
        dash: () => "They get theirs back, and I keep everything I gained.",
        lesson: { todo: "Hit a foe, then dash. You keep what you stole." },
        dashed() {},
        step() {},
        landed(world, hero) {
          for (const body of hero.stolen) world.restore(body, hero.law);
          hero.stolen = [];
          if (world.level(hero, hero.law) > 0) showFork(world, hero);
        },
        hurt(world, hero) {
          const left = world.level(hero, hero.law) - hero.limit * 0.35;
          if (left > 0.1) world.change(hero, hero.law, left, Infinity);
          else world.restore(hero, hero.law);
        },
      },
      deliver: {
        name: "Deliver", text: "My dash gives everything I stole to the first foe I touch, and hurls it.",
        dash: ({ high }) => `The first thing I touch gets everything I stole. It's hurled away, ${high}.`,
        lesson: { todo: "Hit one foe a few times, then dash into another." },
        start(hero) { Object.assign(hero, { stolen: [], deliverUntil: 0 }); },
        landed() {},
        dashed(world, hero) { hero.deliverUntil = world.time + 2.5; },
        step(world, hero) {
          const level = world.level(hero, hero.law);
          if (world.time > hero.deliverUntil || level <= 0) return;
          const touched = world.foes.find((foe) => !foe.gone && gap(foe, hero) < foe.r + hero.r + 20 && Math.abs(foe.z - hero.z) < 130);
          if (!touched) return;
          hero.deliverUntil = 0;
          for (const body of hero.stolen) if (body !== touched) world.restore(body, hero.law);
          hero.stolen = [];
          world.restore(hero, hero.law);
          world.push(touched, angleTo(hero, touched), level * 260);
          touched.vz = Math.max(touched.vz, level * 210);
          world.change(touched, hero.law, level, 2.5);
          world.flow(hero, touched, "high");
          showFork(world, hero);
        },
      },
    },
  },

  bind: {
    name: "Bind", mastered: "Foes you tie share all their pain, and you can tie eight",
    spots: [["hound", 890, 490], ["hound", 890, 560]],
    power: () => "What I hit is tied to me. Move, change or hurt one of us, and the rest feel it.",
    dash: ({ low, high }) => `I turn ${low}, and so does everything tied to me. If I'm already ${low}, we all turn ${high}.`,
    tip: () => "Hit two or three things. Dash, then dash again.",
    start(hero) { hero.ties = []; },
    hit(world, hero, bodies) {
      for (const body of bodies) {
        if (world.bars(body, hero)) continue;         hero.ties = hero.ties.filter((tie) => tie.body !== body);
        hero.ties.push({ body, until: world.time + 9 });
        world.flow(hero, body, "power");
      }
      hero.ties = hero.ties.slice(world.mastered("bend") ? -8 : -5);
    },
    dashed(world, hero) {
      world.change(hero, hero.law, world.level(hero, hero.law) < -0.4 ? hero.limit : -hero.limit, 3);
    },
    step(world, hero) {
      hero.ties = hero.ties.filter(({ body, until }) => !body.gone && until > world.time);
    },
    forks: {
      leash: {
        name: "Leash", text: "Whatever is tied to me is dragged along wherever I go.",
        lesson: { todo: "Hit both foes, then walk away and drag them behind you." },
        step(world, hero, dt) {
          hero.ties = hero.ties.filter(({ body, until }) => !body.gone && until > world.time);
          for (const { body } of hero.ties) {
            const slack = gap(hero, body) - hero.r - body.r - 95;
            if (slack <= 0) continue;
            const toMe = angleTo(body, hero);
            const coming = (body.vx * Math.cos(toMe) + body.vy * Math.sin(toMe)) * body.pace;
            if (coming < Math.min(520, 120 + slack * 3)) world.push(body, toMe, 2600 * Math.sqrt(body.mass) * dt, true);
            body.windupLeft = 0;
            if (slack > 8) showFork(world, hero);
          }
        },
      },
      puppets: {
        name: "Puppets", text: "My foes are tied to each other, not to me.", apart: true,
        power: () => "What I hit is tied to the others I hit. Move, change or hurt one, and the rest feel it.",
        dash: ({ low, high }) => `Everything tied turns ${low}. If they already are, they turn ${high}. I stay as I am.`,
        lesson: { todo: "Hit both foes, then dash. They change and you don't." },
        dashed(world, hero) {
          const [first] = hero.ties;
          if (!first) return;
          world.change(first.body, hero.law, world.level(first.body, hero.law) < -0.4 ? hero.limit : -hero.limit, 3);
          if (hero.ties.length > 1) showFork(world, hero);
        },
      },
    },
  },

  tide: {
    name: "Tide", mastered: "What you hit always gets your full tide, and keeps it twice as long",
    spots: [["hound", 890, 520]],
    power: ({ low, high }) => `I keep swinging between ${low} and ${high}. What I hit becomes whatever I am right now.`,
    dash: () => "I stop swinging for two seconds.",
    tip: ({ low, high }) => `Watch the bar beside you. Hit things when it's ${high}, then when it's ${low}.`,
    start(hero) { Object.assign(hero, { phase: 0, heldUntil: 0 }); },
    hit(world, hero, bodies) {
      const level = world.level(hero, hero.law), mastered = world.mastered("bend");
      for (const body of bodies) {
        world.change(body, hero.law, mastered ? (Math.sign(level) || 1) * hero.limit : level, mastered ? 6 : 3);
        world.flow(hero, body, world.level(hero, hero.law) > 0 ? "high" : "low");
      }
    },
    dashed(world, hero) { hero.heldUntil = world.time + 2; },
    step(world, hero, dt) {
      if (world.time > hero.heldUntil) hero.phase += dt / 5.5;
      world.change(hero, hero.law, hero.limit * Math.sin(hero.phase * Math.PI * 2), 1);
    },
    forks: {
      snap: {
        name: "Snap", text: "My dash flips me straight to the other side.",
        dash: ({ low, high }) => `I flip at once, from ${low} to ${high} or back.`,
        lesson: { todo: "Watch the bar beside you, then dash to flip it." },
        dashed(world, hero) {
          hero.phase = Math.sin(hero.phase * Math.PI * 2) >= 0 ? 0.75 : 0.25;
          showFork(world, hero);
        },
      },
      undertow: {
        name: "Undertow", text: "Anyone close to me swings with me.",
        lesson: { todo: "Stand next to the foe and wait. It swings with you." },
        step(world, hero, dt) {
          BENDS.tide.step(world, hero, dt);
          const level = world.level(hero, hero.law);
          hero.circles = [{ x: hero.x, y: hero.y, r: 120, level, until: Infinity }];
          for (const body of world.bodies) {
            if (body === hero || gap(hero, body) > 120 + body.r) continue;
            world.change(body, hero.law, level, 0.4);
            if (body.isFoe && Math.abs(level) > 0.6) showFork(world, hero);
          }
        },
      },
    },
  },

  store: {
    name: "Store", mastered: "Every hit leaves two marks, up to six",
    spots: [["hound", 890, 520]],
    power: () => "What I hit is marked, up to three times. My power waits for my dash.",
    dash: ({ low, high }) => `Every mark goes off at once: things turn ${low}, then are struck, thrown and turned ${high}. More marks, more effect.`,
    tip: () => "Hit things two or three times each. Then dash and watch.",
    start(hero) { Object.assign(hero, { marked: new Map(), landing: [] }); },
    most: 3, waits: 0.7, harm: 4,
    hit(world, hero, bodies) {
      for (const body of bodies) {
        hero.marked.set(body, Math.min(world.mastered("bend") ? this.most * 2 : this.most, (hero.marked.get(body) ?? 0) + (world.mastered("bend") ? 2 : 1)));
        world.flow(hero, body, "power");
      }
    },
    dashed(world, hero) {
      for (const [body, marks] of hero.marked) this.release(world, hero, body, marks);
    },
    release(world, hero, body, marks) {
      const shove = hero.limit * (0.25 + marks * 0.25), strength = Math.min(shove, hero.limit * 1.6);
      world.change(body, hero.law, -strength, 1.6);
      hero.landing.push({ body, marks, strength, shove, at: world.time + BENDS.store.waits });
      hero.marked.delete(body);
    },
    step(world, hero) {
      for (const { body, marks, strength, shove, at } of hero.landing) {
        if (at > world.time || body.gone) continue;
        world.change(body, hero.law, strength, 1.6);
        world.push(body, angleTo(hero, body), shove * 230);
        world.hurt(body, BENDS.store.harm * marks, "hit");
      }
      hero.landing = hero.landing.filter(({ at }) => at > world.time);
      for (const body of hero.marked.keys()) if (body.gone) hero.marked.delete(body);
    },
    forks: {
      patience: {
        name: "Patience", text: "There's no limit to the marks on a foe, but being hurt wipes them all.", most: Infinity,
        power: () => "What I hit is marked, as many times as I like. Nothing else happens yet.",
        lesson: { todo: "Mark the foe five times, then dash." },
        release(world, hero, body, marks) {
          BENDS.store.release(world, hero, body, marks);
          if (marks > 3) showFork(world, hero);
        },
        hurt(world, hero) { hero.marked.clear(); },
      },
      overflow: {
        name: "Overflow", text: "The third mark sets itself off, with no dash needed.",
        lesson: { todo: "Mark the foe three times and stand back." },
        hit(world, hero, bodies) {
          BENDS.store.hit.call(this, world, hero, bodies);
          for (const body of bodies) if (hero.marked.get(body) >= 3) {
            this.release(world, hero, body, hero.marked.get(body));
            showFork(world, hero);
          }
        },
      },
    },
  },

  place: {
    name: "Place", mastered: "Your circles are far bigger, and you can have five",
    spots: [["hound", 890, 520]],
    power: ({ low }) => `I plant a circle where I hit. Everything inside turns ${low}, even me. I can have three.`,
    dash: ({ low, high }) => `My circles flip between ${low} and ${high}.`,
    tip: () => "Hit near things to plant circles under them. Then dash to flip every circle.",
    start(hero) { hero.circles = []; },
    hit(world, hero, bodies, { x, y }) {
      const mastered = world.mastered("bend"), r = mastered ? 155 : 120, near = hero.circles.find((circle) => gap(circle, { x, y }) < r - 5);
      if (near) return void (near.until = world.time + 15);
      hero.circles = [...hero.circles, { x, y, r, level: -hero.limit, until: world.time + 15 }].slice(mastered ? -5 : -3);
    },
    dashed(world, hero) { for (const circle of hero.circles) circle.level *= -1; },
    step(world, hero) {
      hero.circles = hero.circles.filter(({ until }) => until > world.time);
      for (const circle of hero.circles)
        for (const body of world.bodies) if (gap(body, circle) < circle.r) world.change(body, hero.law, circle.level, 0.35);
    },
    forks: {
      shadow: {
        name: "Shadow", text: "I have one big circle, and it follows me.",
        power: ({ low }) => `A big circle follows me. Everything inside turns ${low}, even me. What I hit stays that way for a while.`,
        dash: ({ low, high }) => `My circle flips between ${low} and ${high}.`,
        tip: () => "Walk into things, then dash to flip your circle.",
        lesson: { todo: "Walk up to the foe so your circle covers it." },
        start(hero) { hero.circles = [{ x: hero.x, y: hero.y, r: 150, level: -hero.limit, until: Infinity }]; },
        hit(world, hero, bodies) { for (const body of bodies) world.change(body, hero.law, hero.circles[0].level, 2.5); },
        step(world, hero) {
          const [circle] = hero.circles;
          Object.assign(circle, { x: hero.x, y: hero.y, r: world.mastered("bend") ? 230 : 150, level: Math.sign(circle.level) * hero.limit });
          for (const body of world.bodies) {
            if (gap(body, circle) > circle.r) continue;
            world.change(body, hero.law, circle.level, Math.max(0.35, (body.dials[hero.law]?.until ?? 0) - world.time));
            if (body.isFoe) showFork(world, hero);
          }
        },
      },
      traps: {
        name: "Traps", text: "My circles never run out, and whoever leaves one stays changed for a while.",
        power: ({ low }) => `I plant a circle where I hit. Whatever enters turns ${low}, and stays so after leaving. I can have three.`,
        lesson: { todo: "Plant a circle on the foe, then hit it out of there." },
        hit(world, hero, bodies, center) {
          BENDS.place.hit(world, hero, bodies, center);
          for (const circle of hero.circles) circle.until = Infinity;
        },
        step(world, hero) {
          for (const circle of hero.circles) for (const body of world.bodies) if (gap(body, circle) < circle.r) {
            world.change(body, hero.law, circle.level, 3);
            if (body.isFoe) showFork(world, hero);
          }
        },
      },
    },
  },

  spread: {
    name: "Spread", mastered: "It crosses wide gaps and lasts twice as long",
    spots: [["hound", 890, 520], ["hound", 934, 520], ["hound", 978, 520]],
    power: ({ low }) => `What I hit turns ${low}, and passes it to whatever it touches.`,
    dash: ({ low, high }) => `Everything carrying it flips between ${low} and ${high}.`,
    tip: () => "Hit one thing in a crowd and watch it travel. Then dash.",
    start(hero) { hero.carriers = new Map(); },
    hit(world, hero, bodies) { for (const body of bodies) this.give(world, hero, hero, body, -hero.limit, world.time + (world.mastered("bend") ? 10 : 5)); },
    give(world, hero, from, body, level, until) {
      hero.carriers.set(body, { level, until });
      world.change(body, hero.law, level, until - world.time);
      world.flow(from, body, level > 0 ? "high" : "low");
    },
    dashed(world, hero) {
      for (const [body, { level }] of hero.carriers) this.give(world, hero, hero, body, -level, world.time + 3);
    },
    step(world, hero) {
      for (const [body, { until }] of hero.carriers) if (body.gone || until <= world.time) hero.carriers.delete(body);
      if (!hero.carriers.size) return;
      const room = world.mastered("bend") ? 90 : 16, free = world.bodies.filter((other) => (other !== hero || this.catches) && !hero.carriers.has(other)).sort((a, b) => a.x - b.x);
      const widest = free.reduce((most, { r }) => Math.max(most, r), 0);
      for (const [body, { level, until }] of [...hero.carriers]) {
        const reach = body.r + room;
        let from = 0, to = free.length;
        while (from < to) {
          const middle = (from + to) >> 1;
          if (free[middle].x < body.x - reach - widest) from = middle + 1;
          else to = middle;
        }
        for (let i = from; i < free.length && free[i].x < body.x + reach + widest; i++) {
          const other = free[i];
          if (Math.abs(other.z - body.z) < 60 && gap(other, body) < other.r + reach && !hero.carriers.has(other)) this.give(world, hero, body, other, level, until);
        }
        if (body === hero) showFork(world, hero);
      }
    },
    forks: {
      jump: {
        name: "Jump across", text: "It jumps gaps instead of needing a touch, but whoever passes it on loses it.",
        power: ({ low }) => `What I hit turns ${low}. A moment later it jumps to someone else nearby, and lets go of the first.`,
        lesson: { todo: "Hit one foe, stand back and watch it travel.", spots: [["hound", 890, 520], ["hound", 965, 650], ["hound", 850, 750]] },
        hit(world, hero, bodies) { for (const body of bodies) this.give(world, hero, hero, body, -hero.limit, world.time + 5); },
        give(world, hero, from, body, level, until, jumps = 0) {
          const jumpsAt = hero.carriers.get(body)?.jumpsAt ?? world.time + 0.7;
          BENDS.spread.give(world, hero, from, body, level, until);
          Object.assign(hero.carriers.get(body), { from, jumps, jumpsAt });
        },
        step(world, hero) {
          for (const [body, { level, until, from, jumps, jumpsAt }] of [...hero.carriers]) {
            if (body.gone || until <= world.time) hero.carriers.delete(body);
            if (jumps >= 8 || world.time < jumpsAt || until <= world.time) continue;
            const next = nearestTo(body, world.foes.filter((foe) => foe !== body && foe !== from && !foe.gone && !hero.carriers.has(foe) && gap(foe, body) < (world.mastered("bend") ? 420 : 260)));
            if (!next) continue;
            hero.carriers.delete(body);
            world.restore(body, hero.law);
            world.push(next, angleTo(body, next), 200);
            this.give(world, hero, body, next, level, world.time + 3, jumps + 1);
            showFork(world, hero);
          }
        },
      },
      host: {
        name: "Host", text: "I can catch it too, and pass it on by touch.", catches: true,
        lesson: { todo: "Hit a foe, then walk into it and catch it." },
      },
    },
  },

  distance: {
    name: "Distance", mastered: "Everyone near what you hit answers too, for twice as long",
    spots: [["hound", 890, 490], ["hound", 890, 560]],
    power: ({ low, high }) => `What I hit answers to how far off I am: ${low} close up, ${high} far away.`,
    dash: ({ low, high }) => `I turn that around: ${high} close up, ${low} far away. My next dash turns it back.`,
    tip: () => "Hit things, then dash, or step back and come close again.",
    near: 90, far: 250,
    start(hero) { Object.assign(hero, { answers: [], isTurned: false }); },
    hit(world, hero, bodies) {
      const mastered = world.mastered("bend");
      const heard = mastered ? new Set([...bodies, ...world.foes.filter((foe) => !foe.gone && bodies.some((body) => body.isFoe && gap(body, foe) < 130))]) : bodies;
      for (const body of heard) {
        hero.answers = hero.answers.filter((one) => one.body !== body);
        hero.answers.push({ body, until: world.time + (mastered ? 18 : 9) });
        world.flow(hero, body, "power");
      }
    },
    dashed(world, hero) { hero.isTurned = !hero.isTurned; },
    levelAt(world, hero, away) {
      return hero.limit * clamp(((away - this.near) / (this.far - this.near)) * 2 - 1, -1, 1) * (hero.isTurned ? -1 : 1);
    },
    answer(world, hero, from) {
      for (const { body } of hero.answers) world.change(body, hero.law, this.levelAt(world, hero, gap(from, body)), 0.25);
    },
    step(world, hero) {
      hero.answers = hero.answers.filter(({ body, until }) => !body.gone && until > world.time);
      this.answer(world, hero, hero);
    },
    forks: {
      anchor: {
        name: "Anchor", text: "Distance is counted from where I last dashed, not from me.",
        power: ({ low, high }) => `What I hit answers to how far it is from my anchor: ${low} close by, ${high} far away.`,
        dash: () => "My anchor moves to where I dash from. Nothing turns around.",
        tip: () => "Hit a thing, dash to drop your anchor, then knock the thing away from it.",
        lesson: { todo: "Hit a foe, then dash beside it to drop your anchor." },
        start(hero) { Object.assign(hero, { answers: [], isTurned: false, anchor: { x: hero.x, y: hero.y } }); },
        dashed(world, hero) {
          hero.anchor = { x: hero.x, y: hero.y };
          if (hero.answers.length) showFork(world, hero);
        },
        step(world, hero) {
          hero.answers = hero.answers.filter(({ body, until }) => !body.gone && until > world.time);
          hero.circles = [{ ...hero.anchor, r: (this.near + this.far) / 2, level: -hero.limit, until: Infinity }];
          this.answer(world, hero, hero.anchor);
        },
      },
      crowd: {
        name: "Everyone", text: "Everyone within sight of me answers, hit or not.",
        power: ({ low, high }) => `Everything answers to how far off I am: ${low} close up, ${high} far away.`,
        lesson: { todo: "Walk up to the foes, then back away. No hit needed." },
        step(world, hero) {
          const inSight = world.bodies.filter((body) => (body.isFoe || body.kind === "rock") && !body.gone && gap(body, hero) < (world.mastered("bend") ? 480 : 340));
          hero.answers = inSight.map((body) => ({ body, until: world.time + 0.25 }));
          this.answer(world, hero, hero);
          if (inSight.some((body) => body.isFoe && gap(body, hero) < this.near + 20)) showFork(world, hero);
        },
        hit(world, hero, bodies) { for (const body of bodies) world.flow(hero, body, "power"); },
      },
    },
  },

  contrast: {
    name: "Contrast", mastered: "It reaches far more of them, and lasts twice as long",
    spots: [["hound", 890, 490], ["hound", 890, 550], ["hound", 940, 520]],
    power: ({ low, high }) => `What I hit turns ${high}, and everything near it turns ${low}.`,
    dash: () => "They swap: the one and the many trade places.",
    tip: ({ high }) => `Pick one thing in a crowd to turn ${high}. Then dash to swap them.`,
    start(hero) { Object.assign(hero, { chosen: [], isTurned: false }); },
    choose(world, hero, one, { x, y } = one) {
      const mastered = world.mastered("bend"), many = world.bodies.filter((body) => body !== one && !body.keeper && !["hero", "shot"].includes(body.kind) && !body.gone && gap(body, { x, y }) < (mastered ? 270 : 170));
      hero.isTurned = false;
      for (const { body } of hero.chosen) if (body !== one && !many.includes(body)) world.restore(body, hero.law);
      hero.chosen = [one, ...many].map((body, i) => ({ body, side: i ? -1 : 1, until: world.time + (mastered ? 7 : 3.5) }));
      this.show(world, hero);
      for (const { body, side } of hero.chosen) world.flow(one, body, side > 0 ? "high" : "low");
    },
    show(world, hero) {
      for (const { body, side, until } of hero.chosen) world.change(body, hero.law, side * hero.limit * (hero.isTurned ? -1 : 1), until - world.time);
    },
    hit(world, hero, bodies, center) {
      const now = hero.chosen.find(({ side }) => side > 0)?.body;
      const one = bodies.includes(now) ? now : nearestTo(center, bodies.filter((body) => body.isFoe)) ?? bodies.find((body) => body.kind !== "hero");
      if (one) this.choose(world, hero, one);
    },
    dashed(world, hero) {
      hero.isTurned = !hero.isTurned;
      for (const one of hero.chosen) one.until = Math.max(one.until, world.time + 2);
      this.show(world, hero);
    },
    step(world, hero) { hero.chosen = hero.chosen.filter(({ body, until }) => !body.gone && until > world.time); },
    forks: {
      idol: {
        name: "Idol", text: "The one I hit stays that way until I hit another, and changes whoever comes near it.",
        lesson: { todo: "Hit one foe and watch the ones beside it." },
        choose(world, hero, one) {
          hero.chosen = [{ body: one, side: 1, until: Infinity }];
          hero.isTurned = false;
        },
        step(world, hero) {
          hero.chosen = hero.chosen.filter(({ body }) => !body.gone);
          const [idol] = hero.chosen;
          if (!idol) return;
          const level = hero.limit * (hero.isTurned ? -1 : 1);
          world.change(idol.body, hero.law, level, 0.4);
          for (const foe of world.foes) if (foe !== idol.body && !foe.gone && gap(foe, idol.body) < (world.mastered("bend") ? 270 : 170)) {
            world.change(foe, hero.law, -level, 0.4);
            showFork(world, hero);
          }
        },
      },
      odd: {
        name: "Odd one out", text: "I'm the one, and everyone near me is the many.",
        power: ({ low, high }) => `When I hit, I turn ${high} and everything near me turns ${low}.`,
        tip: ({ high }) => `Hit from the middle of a crowd to turn ${high}. Then dash to swap.`,
        lesson: { todo: "Get close and hit. You change one way, and they change the other." },
        hit(world, hero, bodies) {
          if (!bodies.some((body) => body.kind !== "hero")) return;
          this.choose(world, hero, hero);
          for (const body of bodies) if (body.kind !== "hero" && !hero.chosen.some((one) => one.body === body)) hero.chosen.push({ body, side: -1, until: world.time + 3.5 });
          this.show(world, hero);
          if (hero.chosen.length > 1) showFork(world, hero);
        },
      },
    },
  },

  orbit: {
    name: "Orbit", mastered: "Three stones circle you instead of one",
    spots: [["hound", 890, 490], ["hound", 890, 560]],
    power: ({ high }) => `A ${high} stone circles me. What it touches, or I hit, turns ${high} too.`,
    dash: ({ low, high }) => `My stone flips between ${high} and ${low}.`,
    tip: () => "Stand so your stone sweeps through things.",
    many: 1, grown: 3, reach: 95,
    start(hero) { Object.assign(hero, { stones: [], turn: 0, side: 1, around: null, hurled: null }); },
    hit(world, hero, bodies) {
      for (const body of bodies) world.change(body, hero.law, hero.limit * hero.side, 3);
    },
    dashed(world, hero) { hero.side *= -1; },
    sideOf(hero) { return hero.side; },
    step(world, hero, dt) {
      const many = world.mastered("bend") ? this.grown : this.many;
      hero.stones = hero.stones.filter((stone) => world.bodies.includes(stone));
      while (hero.stones.length < many) hero.stones.push(world.add("stone", hero.x, hero.y, { keeper: hero, z: 12 }));
      if (hero.around?.until < world.time) hero.around = null;
      if (world.isAsleep) hero.turn = hero.facing + Math.PI;
      if (world.isAsleep) return hero.stones.forEach((stone) => Object.assign(stone, { x: hero.x, y: hero.y, vx: 0, vy: 0 }));
      hero.turn += (dt * 3.8 * hero.stones[0].pace) % (Math.PI * 2);
      hero.stones.forEach((stone, i) => {
        const angle = hero.turn + (i * Math.PI * 2) / many, reach = this.reach + stone.r - stone.baseR;
        this.carry(world, hero, stone, ahead(hero.around ?? hero, angle, reach), dt);
        const level = hero.limit * this.sideOf(hero, i);
        world.change(stone, hero.law, level, 0.5);
        for (const body of world.bodies) {
          if (["hero", "shot", "stone"].includes(body.kind) || body.gone || Math.abs(body.z - stone.z) > 110 || gap(body, stone) > body.r + stone.r + 10) continue;
          if (world.level(body, hero.law) !== level) world.flow(stone, body, level > 0 ? "high" : "low");
          world.change(body, hero.law, level, 3);
          if (many > 1) showFork(world, hero);
        }
      });
    },
    carry(world, hero, stone, to, dt) {
      const away = gap(stone, to), speed = Math.min(1000, away / dt) / stone.pace, angle = angleTo(stone, to);
      Object.assign(stone, { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, z: 12, vz: 0 });
    },
    forks: {
      pair: {
        name: "Two stones", text: "I have two stones, always opposites of each other.", many: 2, grown: 4,
        power: ({ low, high }) => `Two stones circle me, one ${high} and one ${low}. What they touch gets the opposite.`,
        dash: () => "My two stones trade places.",
        lesson: { todo: "Walk close, so both stones sweep through the foes." },
        sideOf(hero, i) { return hero.side * (i % 2 ? -1 : 1); },
      },
      sling: {
        name: "Sling", text: "My dash hurls the stone ahead of me, through everyone in its way. Then it comes back.",
        dash: () => "I hurl my stone where I dash. It never flips.",
        tip: () => "Aim your dash at things. The stone gets there first.",
        lesson: { todo: "Dash towards a foe to hurl your stone at it." },
        dashed(world, hero) { hero.hurled = { x: hero.x, y: hero.y, angle: hero.facing, since: world.time }; },
        carry(world, hero, stone, to, dt) {
          const { hurled } = hero;
          if (hurled && world.time > hurled.since + 0.7) hero.hurled = null;
          const goal = hero.hurled ? ahead(hurled, hurled.angle, 60 + (world.time - hurled.since) * 640) : to;
          BENDS.orbit.carry(world, hero, stone, goal, dt);
          if (hero.hurled && world.foes.some((foe) => gap(foe, stone) < foe.r + stone.r + 14)) showFork(world, hero);
        },
      },
    },
  },

  stride: {
    name: "Stride", mastered: "You swing twice as fast, and what you hand over lasts twice as long",
    spots: [["hound", 890, 520]],
    power: ({ low, high }) => `Walking makes me ${high}, and standing still makes me ${low}. What I hit takes it from me, and leaves me the opposite.`,
    dash: ({ high }) => `I'm ${high} at once.`,
    tip: ({ low, high }) => `Run up and hit while you're ${high}. Then stand a moment and hit while you're ${low}.`,
    start(hero) { hero.run = 0; },
    climbs: (hero) => (hero.wish?.x || hero.wish?.y || hero.dashing ? 1 : -1),
    hit(world, hero, bodies) {
      const given = Math.abs(hero.run) < hero.limit * 0.45 ? (Math.sign(hero.run) || 1) * hero.limit * 0.45 : hero.run;
      if (!bodies.length) return;
      for (const body of bodies) {
        world.change(body, hero.law, given, world.mastered("bend") ? 6 : 3);
        world.flow(hero, body, given > 0 ? "high" : "low");
      }
      hero.run = -given;
    },
    dashed(world, hero) { hero.run = hero.limit; },
    step(world, hero, dt) {
      if (world.isAsleep && !hero.wish?.x && !hero.wish?.y) hero.run = 0;
      else hero.run = clamp(hero.run + this.climbs(hero) * hero.limit * dt * (world.mastered("bend") ? 2.4 : 1.2), -hero.limit, hero.limit);
      world.change(hero, hero.law, hero.run, 0.5);
    },
    forks: {
      brush: {
        name: "Brush past", text: "Whoever I run past takes it from me too, with no hit needed.",
        lesson: { todo: "Run right past the foe without hitting it." },
        step(world, hero, dt) {
          BENDS.stride.step.call(this, world, hero, dt);
          if (Math.abs(hero.run) < hero.limit * 0.6 || !hero.wish?.x && !hero.wish?.y && !hero.dashing) return;
          const passed = world.foes.filter((foe) => !foe.gone && gap(foe, hero) < foe.r + hero.r + 34 && Math.abs(world.level(foe, hero.law) - hero.run) > hero.limit * 0.5);
          if (!passed.length) return;
          this.hit(world, hero, passed);
          showFork(world, hero);
        },
      },
      stand: {
        name: "Stand firm", text: "It works the other way round, and standing still builds me up twice as fast.",
        power: ({ low, high }) => `Standing still makes me ${high}, and walking makes me ${low}. What I hit takes it from me, and leaves me the opposite.`,
        dash: ({ low }) => `I'm ${low} at once.`,
        tip: ({ high }) => `Stand your ground until you're ${high}, then hit.`,
        lesson: { todo: "Stand still beside the foe for a moment, then hit it." },
        climbs: (hero) => (hero.wish?.x || hero.wish?.y || hero.dashing ? -1 : 2),
        hit(world, hero, bodies) {
          if (bodies.length && hero.run > hero.limit * 0.5) showFork(world, hero);
          BENDS.stride.hit.call(this, world, hero, bodies);
        },
        dashed(world, hero) { hero.run = -hero.limit; },
      },
    },
  },
};
