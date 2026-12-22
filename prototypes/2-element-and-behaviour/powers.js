const ELEMENTS = {
  fire: {
    name: "Fire", thrown: "a burning disc", pieces: "flames", mass: "fire",
    toFoes: "Burns foes, and the burning spreads.",
    meter: "Heat", cost: "Overheat and you catch fire.", backlash: "You're on fire", backlashTime: 3,
    speed: 1, size: 1, damage: 0.8, leap: 1, leapTime: 0.24,
  },
  ice: {
    name: "Ice", thrown: "an ice blade", pieces: "ice shards", mass: "ice",
    toFoes: "Slows foes, then freezes them. Frozen foes shatter.",
    meter: "Frost", cost: "Get too cold and you slow to a crawl.", backlash: "You're slowed", backlashTime: 3,
    speed: 0.85, size: 0.9, damage: 0.95, leap: 1.05, leapTime: 0.3,
  },
  stone: {
    name: "Stone", thrown: "a boulder", pieces: "rocks", mass: "stone",
    toFoes: "Shoves foes back and leaves rocks that block them.",
    meter: "Weight", cost: "Grow too heavy and you're rooted.", backlash: "You're rooted", backlashTime: 2.4,
    speed: 0.62, size: 1.6, damage: 1.5, leap: 0.8, leapTime: 0.36,
  },
  storm: {
    name: "Storm", thrown: "a lightning bolt", pieces: "sparks", mass: "lightning",
    toFoes: "Jumps between foes and stuns them for a moment.",
    meter: "Charge", cost: "Hold too much charge and you're stunned.", backlash: "You're stunned", backlashTime: 2.6,
    speed: 1.7, size: 0.75, damage: 0.8, leap: 1.1, leapTime: 0.07,
  },
  wind: {
    name: "Wind", thrown: "a whirlwind", pieces: "gusts", mass: "wind",
    toFoes: "Throws foes, and they're hurt by whatever they hit.",
    meter: "Gale", cost: "Whip up too much and you lose your footing.", backlash: "You've lost your footing", backlashTime: 3,
    speed: 1.2, size: 1.5, damage: 0.65, leap: 1.4, leapTime: 0.32,
  },
  shadow: {
    name: "Shadow", thrown: "a shadow blade", pieces: "shadows", mass: "darkness",
    toFoes: "Blinds foes so they hit each other. Move and Big one hide you.",
    meter: "Gloom", cost: "Go too dark and your own sight shrinks.", backlash: "You can barely see", backlashTime: 3.5,
    speed: 1, size: 1, damage: 0.95, leap: 1, leapTime: 0.2,
  },
};

const BEHAVIOURS = {
  returns: {
    name: "returns",
    say: ({ thrown, pieces, mass }) => ({
      strike: `Throw ${thrown} that flies back to you, hitting twice.`,
      move: `Leap away, and the ${pieces} you leave behind chase after you.`,
      big: `A ring of ${mass} bursts outward, then collapses back in.`,
    }),
  },
  splits: {
    name: "splits",
    say: ({ thrown, mass }) => ({
      strike: `Throw ${thrown} that splits in three, then splits again.`,
      move: `Dash while two copies of you, made of ${mass}, split off and burst.`,
      big: `Hurl ${thrown} that breaks into six, then into eighteen.`,
    }),
  },
  orbits: {
    name: "orbits",
    say: ({ thrown, pieces }) => ({
      strike: `Send ${thrown} circling you, as wide as you aim.`,
      move: "Swing in a half circle around the spot you aim at, striking all you circle.",
      big: `Two rings of ${pieces} circle you in opposite directions.`,
    }),
  },
  pulls: {
    name: "pulls",
    say: ({ thrown, mass }) => ({
      strike: `Throw ${thrown} that yanks nearby foes to where it lands.`,
      move: "Fly to where you aim, dragging nearby foes along behind you.",
      big: `Open a pit of ${mass} that drags foes in, then crushes them.`,
    }),
  },
};

const BUTTONS = {
  strike: { name: "Strike", strain: 11, wait: 0.3 },
  move: { name: "Move", strain: 17, wait: 0.35 },
  big: { name: "Big one", strain: 42, wait: 0.5 },
};

function makePower(elementId, behaviourId) {
  const element = ELEMENTS[elementId];
  const behaviour = BEHAVIOURS[behaviourId];
  return {
    id: `${elementId}-${behaviourId}`, elementId, behaviourId, element, behaviour,
    name: `${element.name} that ${behaviour.name}`,
    text: behaviour.say(element),
  };
}

const POWERS = Object.keys(ELEMENTS).flatMap((elementId) =>
  Object.keys(BEHAVIOURS).map((behaviourId) => makePower(elementId, behaviourId)));

const findPower = (id) => POWERS.find((power) => power.id === id);

function rollPower(random, current, tried = []) {
  const others = POWERS.filter(({ id }) => id !== current);
  const fresh = others.filter(({ id }) => !tried.includes(id));
  return pick(fresh.length ? fresh : others, random);
}
