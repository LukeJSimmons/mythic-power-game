const DEN = { r: 30, hp: 70, mass: 6, walkSpeed: 0, grip: 2600 };
if (typeof addFoe === "function") addFoe("den", { name: "Den", worth: 0, body: DEN, think() {} });
else {
  KINDS.den = DEN;
  CUNNING.den = () => {};
}
const ESCORT = { speed: 62, quiet: 150, r: 135 };

const isHere = (world, spot) => world.players.some((hero) => !hero.down && gap(hero, spot) < spot.r);

const GOALS = {
  hold: {
    start: (world, { spots, seconds = 12 }) => ({ kind: "hold", spots, seconds, at: 1, of: spots.length, ...spots[0], share: 0, isOn: false }),
    step(world, goal, dt) {
      goal.isOn = isHere(world, goal);
      if (goal.isOn) goal.share = Math.min(1, goal.share + (dt / goal.seconds) * (world.isQuiet ? 4 : 1));
      if (goal.share < 1) return;
      world.mark({ type: "pulse", x: goal.x, y: goal.y, r: goal.r * 1.4, tone: "react", life: 0.6 });
      world.cheer(goal, "Held!");
      if (goal.at === goal.of) return world.meetGoal();
      Object.assign(goal, goal.spots[goal.at], { at: goal.at + 1, share: 0, isOn: false });
    },
    errand: (world, { x, y, r }) => ({ x, y, r }),
  },

  break: {
    start: (world, { dens, open = 2 }) => ({ kind: "break", dens, open, next: 0, left: dens.length, of: dens.length }),
    step(world, goal) {
      let standing = world.foes.filter(({ kind, gone }) => kind === "den" && !gone).length;
      while (standing < goal.open && goal.next < goal.of) {
        const [x, y] = goal.dens[goal.next++];
        const den = world.add("den", x, y, { isFoe: true, facing: Math.PI });
        den.hp = den.maxHp *= 1 + PARTY.more * (world.players.length - 1);
        world.mark({ type: "burst", x, y, r: 90, life: 0.6 });
        standing++;
        if (goal.next > goal.open) Object.assign(world, { nextWaveAt: world.time + 0.6, pressAt: 0 });
      }
      const left = standing + goal.of - goal.next;
      if (left < goal.left) world.cheer(world.hero, "Den smashed!");
      goal.left = left;
      if (!goal.left) world.meetGoal();
    },
    errand(world, goal, hero) {
      const den = nearestTo(hero, world.foes.filter(({ kind }) => kind === "den"));
      return den && !world.fighters.length ? { x: den.x, y: den.y, r: 60 } : null;
    },
  },

  escort: {
    start(world, { railId = 0 }) {
      const cart = world.addCart(railId, 0, { escorted: true });
      return { kind: "escort", x: cart.x, y: cart.y, r: ESCORT.r, share: 0, isOn: false, isBlocked: false };
    },
    step(world, goal) {
      const cart = world.bodies.find(({ escorted }) => escorted), { long } = trackOf(world.place.rails[cart.railId]);
      Object.assign(goal, { x: cart.x, y: cart.y, share: cart.along / long });
      goal.isOn = isHere(world, goal);
      goal.isBlocked = goal.isOn && world.fighters.some((foe) => gap(foe, goal) < goal.r * 0.8);
      cart.wants = goal.isOn && !goal.isBlocked ? (world.isQuiet ? ESCORT.quiet : ESCORT.speed) : 0;
      if (cart.along < long - 4) return;
      cart.wants = 0;
      world.mark({ type: "burst", x: cart.x, y: cart.y, r: 160, life: 0.8 });
      world.meetGoal();
    },
    errand: (world, { x, y, r }) => ({ x, y, r }),
  },
};

const goalWords = ({ goal, goalMet }) => (!goal || goalMet ? "" : { hold: `hold the circle, ${goal.at} of ${goal.of}`, break: `smash the dens, ${goal.left} left`, escort: goal.isBlocked ? "clear the way for the cart" : "stay by the cart" }[goal.kind]);
