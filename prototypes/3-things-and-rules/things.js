const MOST_CHARGE = 4;
const CHAIN = 360;
const MOST_HELD = 6;
const vanish = (world, piece) => { world.pieces = world.pieces.filter((other) => other !== piece); };

const NATURES = {
  storm: {
    start: (world) => world.addPiece("rod", pointFrom(world.hero, 0, 60), { r: 13, size: 2 }),
    set(world, aim) {
      const spot = insideArena(pointFrom(world.hero, aim.angle, clamp(aim.distance, 130, 400)), 20);
      world.pieces = [];
      world.links = [];
      world.addPiece("rod", spot, { r: 13, size: 2 });
      world.mark({ type: "ring", ...spot, r: 45, life: 0.3 });
      return true;
    },
    struck: (world, aim, foes) => foes.forEach((foe) => world.set(foe, "charged", 6)),

    travellers(world) {
      const { hero } = world;
      const charged = world.foes.filter((foe) => world.has(foe, "charged") && gap(foe, hero) < 380)
        .sort((a, b) => gap(a, hero) - gap(b, hero)).slice(0, 5);
      return world.pieces.map((rod) => ({
        mover: { x: hero.x, y: hero.y, kind: "bolt" }, stops: [...charged, rod], speed: 1700, r: 20, damage: 27, stun: 0.6,
      }));
    },

    split: { into: 2, spread: 125, speed: 700, r: 16, damage: 8, stun: 0.3 },
    splittable: (world) => world.pieces.filter((rod) => rod.size > 0),
    child(world, rod, i) {
      if (i === 0) vanish(world, rod);
      return world.addPiece("rod", rod, { r: 13, size: rod.size - 1 });
    },
    afterSplit(world) {
      const goal = (rod) => world.flights.find(({ mover }) => mover === rod)?.stops[0] ?? rod;
      const goals = world.pieces.map(goal);
      const middle = { x: goals.reduce((sum, { x }) => sum + x, 0) / goals.length, y: goals.reduce((sum, { y }) => sum + y, 0) / goals.length };
      const rods = [...world.pieces].sort((a, b) => angleTo(middle, goal(a)) - angleTo(middle, goal(b)));
      const fences = rods.length > 2 ? rods.length : rods.length - 1;
      world.links = rods.slice(0, fences).map((from, i) => ({ from, to: rods[(i + 1) % rods.length], until: world.time + 5 }));
      return world.links.length > 0;
    },

    paid(world) {
      if (++world.charge < MOST_CHARGE) return;
      world.charge = 0;
      world.stunHero(1.6);
    },
    step(world) {
      if (!world.charge || !world.pieces.some((rod) => gap(rod, world.hero) < 40)) return;
      world.charge = 0;
      world.mark({ type: "ring", x: world.hero.x, y: world.hero.y, r: 50, life: 0.35 });
    },
    meter: (world) => world.charge / MOST_CHARGE,
    missing: () => "Plant a rod first",
  },

  stone: {
    start: (world) => world.addPiece("boulder", pointFrom(world.hero, 0, 45), { r: 27, solid: true }),
    boulder: (world) => world.pieces.find(({ kind }) => kind === "boulder"),
    set(world, aim) {
      const { hero } = world;
      if (!this.boulder(world) && world.pieces.length) return false;
      const boulder = this.boulder(world) ?? world.addPiece("boulder", hero, { r: 27, solid: true });
      if (gap(boulder, hero) > 95) return false;
      Object.assign(boulder, { x: hero.x, y: hero.y });
      const spot = insideArena(pointFrom(hero, aim.angle, clamp(aim.distance, 90, 320)), 27);
      world.fly(boulder, [spot], { speed: 620, r: 34, damage: 17, shove: 60, landed: () => world.burst(boulder, 62, 6, { stun: 0.3 }) });
      return true;
    },
    struck(world, aim) {
      const rocks = world.pieces.filter((rock) => gap(rock, world.hero) < 88 + rock.r && !world.isFlying(rock));
      for (const rock of rocks) {
        const far = rock.kind === "boulder" ? 210 : 330;
        world.fly(rock, [insideArena(pointFrom(rock, aim.angle, far), rock.r)], { speed: 560, r: rock.r + 5, damage: rock.kind === "boulder" ? 16 : 12, shove: 45 });
      }
    },

    travellers(world) {
      const { hero } = world;
      const boulder = this.boulder(world);
      if (!boulder || gap(boulder, hero) < 60) return [];
      return [{
        mover: hero, stops: [boulder], speed: 1050, r: 38, damage: 12, shove: 55,
        landed: () => world.burst(hero, 90, 6, { shove: 110, stun: 0.3 }),
      }];
    },

    split: { into: 5, spread: 165, speed: 620, r: 19, damage: 20, shove: 40 },
    splittable: (world) => world.pieces.filter(({ kind }) => kind === "boulder"),
    child(world, boulder, i) {
      if (i === 0) vanish(world, boulder);
      return world.addPiece("rock", boulder, { r: 14, solid: true, until: world.time + 6 });
    },

    step(world) {
      const { hero } = world;
      const boulder = this.boulder(world);
      if (boulder && !world.isFlying(boulder) && !world.isFlying(hero) && gap(boulder, hero) > CHAIN)
        Object.assign(hero, pointFrom(boulder, angleTo(boulder, hero), CHAIN));
    },
    meter(world) {
      const boulder = this.boulder(world);
      return boulder ? Math.min(1, gap(boulder, world.hero) / CHAIN) : 0;
    },
    missing(world) {
      if (!this.boulder(world)) return "Your boulder is in pieces. Swing at the rocks";
      return gap(this.boulder(world), world.hero) > 95 ? "Go to your boulder first" : "Heave your boulder first";
    },
  },

  wind: {
    start: (world) => { for (let i = 0; i < 3; i++) world.addPiece("shot", world.hero, { r: 8 }); },
    set(world) {
      world.breathUntil = world.time + 0.8;
      world.mark({ type: "inhale", x: world.hero.x, y: world.hero.y, r: 250, life: 0.8 });
      return true;
    },
    struck(world, aim) {
      const [piece] = this.held(world);
      if (piece) this.release(world, piece, [insideArena(pointFrom(world.hero, aim.angle, 420), 10)], { speed: 780, damage: 16 });
    },
    held: (world) => world.pieces.filter((piece) => !world.isFlying(piece.foe ?? piece)),
    release(world, piece, stops, flight) {
      const { hero } = world;
      const mover = piece.foe ?? piece;
      vanish(world, piece);
      Object.assign(mover, { x: hero.x, y: hero.y });
      world.fly(mover, stops, { r: 17, shove: 35, ...flight, landed: () => this.letGo(world, piece) });
    },
    letGo(world, { foe }) {
      if (!foe) return;
      foe.held = false;
      world.hurt(foe, 16);
      world.set(foe, "stunned", 0.8);
    },
    hold(world, foe, thrower) {
      const piece = world.addPiece(foe ? "foe" : "shot", world.hero, { r: foe ? foe.r : 8, foe, thrower });
      if (foe) foe.held = true;
      return piece;
    },

    travellers(world) {
      const { hero } = world;
      const free = world.foes.filter((foe) => !foe.held);
      if (!free.length) return [];
      return this.held(world).map((piece, i) => {
        const near = [...free].sort((a, b) => gap(a, hero) - gap(b, hero));
        const home = piece.thrower && !piece.thrower.dead && !piece.thrower.held ? piece.thrower : near[i % Math.min(near.length, 4)];
        vanish(world, piece);
        const mover = piece.foe ?? piece;
        return { mover, stops: [home], speed: 760, r: 17, damage: 19, shove: 40, landed: () => this.letGo(world, piece) };
      });
    },

    split: { into: 3, spread: 260, speed: 640, r: 15, damage: 11, shove: 40 },
    splittable(world) {
      const held = this.held(world);
      held.forEach((piece, i) => { Object.assign(piece, pointFrom(world.hero, i * 1.05, 26)); vanish(world, piece); });
      return held;
    },
    child: (world, piece, i) => (i === 0 && piece.foe) || { kind: "shot", x: piece.x, y: piece.y, r: 8 },
    settle: (world, child) => { if (child.held) NATURES.wind.letGo(world, { foe: child }); },

    step(world, dt) {
      const { hero } = world;
      const held = this.held(world);
      held.forEach((piece, i) => {
        const spot = pointFrom(hero, world.time * 3 + (i / held.length) * Math.PI * 2, 42);
        Object.assign(piece, spot);
        if (piece.foe) Object.assign(piece.foe, spot);
      });
      if (world.time > world.breathUntil) return;
      for (const shot of world.foeShots) if (gap(shot, hero) < 280) shot.angle = angleTo(shot, hero);
      for (const foe of world.foes) {
        if (foe.held || foe.dead || foe.weight > 1 || gap(foe, hero) > 235 || world.isFlying(foe)) continue;
        Object.assign(foe, pointFrom(foe, angleTo(foe, hero), 400 * dt));
        foe.windup = 0;
        if (gap(foe, hero) < foe.r + hero.r + 12 && this.held(world).length < MOST_HELD) this.hold(world, foe);
      }
    },
    meets(world, shot) {
      this.hold(world, null, shot.from);
      const held = this.held(world);
      if (held.length <= MOST_HELD) return true;
      held.forEach((piece, i) => this.release(world, piece, [insideArena(pointFrom(world.hero, i * 0.9, 200), 10)], { speed: 600, damage: 8 }));
      world.hurtHero(14);
      world.stunHero(1);
      return true;
    },
    meter: (world) => NATURES.wind.held(world).length / MOST_HELD,
    missing: () => "You haven't caught anything",
  },
};
