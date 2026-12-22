const ELEMENT_RULES = {
  fire: {
    hit(world, foe, damage) {
      world.hurt(foe, damage);
      world.ignite(foe);
    },
    trail: (world, x, y) => world.addPatch(x, y, 20, 1.3),
    patch: (world, foe) => world.ignite(foe),
    backlash(world) {
      world.every("backfire", 0.5, () => world.hurtHero(3));
    },
  },
  ice: {
    hit(world, foe, damage) {
      if (world.has(foe, "frozen")) {
        world.clear(foe, "frozen");
        world.hurt(foe, damage * 2.4);
        world.mark({ type: "shatter", x: foe.x, y: foe.y, r: 46, life: 0.4 });
        return;
      }
      world.hurt(foe, damage);
      world.chill(foe);
    },
    leapTrail: (world, x, y) => world.addPatch(x, y, 34, 2.6),
    patch: (world, foe) => world.set(foe, "slowed", 0.4),
  },
  stone: {
    hit(world, foe, damage, { pulling }) {
      world.hurt(foe, damage);
      world.set(foe, "stunned", 0.25);
      if (!pulling) world.shove(foe, angleTo(world.hero, foe), 95);
    },
    land: (world, x, y, r) => world.addRock(x, y, clamp(r * 1.25, 16, 34)),
    leapStart: (world, x, y) => world.addRock(x, y, 32),
  },
  storm: {
    hit(world, foe, damage) {
      world.hurt(foe, damage);
      world.set(foe, "stunned", 0.3);
      const near = world.foes.filter((other) => other !== foe && gap(other, foe) < 165)
        .sort((a, b) => gap(a, foe) - gap(b, foe)).slice(0, 2);
      for (const other of near) {
        world.mark({ type: "arc", from: { x: foe.x, y: foe.y }, to: { x: other.x, y: other.y }, life: 0.22 });
        world.hurt(other, damage * 0.55);
        world.set(other, "stunned", 0.2);
      }
    },
  },
  wind: {
    hit(world, foe, damage, { angle, pulling }) {
      world.hurt(foe, damage);
      world.throwFoe(foe, pulling ? null : angle, 230);
    },
  },
  shadow: {
    hit(world, foe, damage) {
      world.hurt(foe, damage * (world.has(foe, "blind") ? 1.5 : 1));
      world.blind(foe, 2.4);
    },
    use(world, button) {
      if (button !== "strike") world.set(world.hero, "hidden", button === "big" ? 2.4 : 1.6);
    },
  },
};
