const THINGS = {
  storm: {
    name: "Storm", thing: "rod", setName: "Plant",
    set: "Plant your rod where you aim, moving it if it's already out.",
    swing: "A weak blow that charges foes, so your lightning bends through them.",
    meter: "Charge", cost: "Each use of your rule leaves charge in you. The fourth stuns you, unless you touch a rod first.",
  },
  stone: {
    name: "Stone", thing: "boulder", setName: "Heave",
    set: "Heave your boulder where you aim, if you're beside it and it's whole.",
    swing: "A weak blow that sends any rock it touches rolling.",
    meter: "Chain", cost: "You're chained to your boulder and can't walk beyond the chain.",
  },
  wind: {
    name: "Wind", thing: "catch", setName: "Breathe in",
    set: "Breathe in, catching nearby shots and small foes.",
    swing: "A weak blow that hurls one thing you've caught where you aim.",
    meter: "Held", cost: "Shots that reach you are caught, but a seventh bursts everything in your face.",
  },
};

const RULES = {
  returns: {
    name: "returns", press: "Return",
    say: {
      storm: "Lightning leaps from you, home to your rod, through every foe between.",
      stone: "You fly home to your boulder, smashing through every foe between.",
      wind: "Everything you've caught flies home to whoever threw it.",
    },
  },
  splits: {
    name: "splits", press: "Split",
    say: {
      storm: "Your rod splits, with a lightning fence between; split again to close a cage.",
      stone: "Your boulder cracks into five rocks that fly apart.",
      wind: "Everything you've caught splits in three and flies outward.",
    },
  },
};

const REACTIONS = {
  none: { name: "No reaction", short: "none", say: "Nothing happens by itself, but your rule hits half again as hard.", might: 1.5 },
  hit: { name: "When you're hit", short: "when hit", say: "When you're hit, your rule happens by itself.", might: 1 },
  fell: { name: "When a foe falls", short: "on a kill", say: "When a foe falls, your rule happens by itself.", might: 1 },
  crowd: { name: "When crowded", short: "when crowded", say: "When three foes crowd you, your rule happens by itself.", might: 1 },
};

const BUTTONS = { swing: { wait: 0.34 }, set: { wait: 0.45 }, rule: { wait: 0.45 } };

function makePower(thingId, ruleId, reactionId) {
  const thing = THINGS[thingId], rule = RULES[ruleId], reaction = REACTIONS[reactionId];
  return {
    id: `${thingId}-${ruleId}-${reactionId}`, thingId, ruleId, reactionId, thing, rule, reaction,
    name: `${thing.name} that ${rule.name}`,
    labels: { swing: "Swing", set: thing.setName, rule: rule.press },
    text: { swing: thing.swing, set: thing.set, rule: rule.say[thingId], reaction: reaction.say },
  };
}

const POWERS = Object.keys(THINGS).flatMap((thingId) =>
  Object.keys(RULES).flatMap((ruleId) => Object.keys(REACTIONS).map((reactionId) => makePower(thingId, ruleId, reactionId))));

const findPower = (id) => POWERS.find((power) => power.id === id);

function rollPower(random, current, tried = []) {
  const others = POWERS.filter(({ id }) => id !== current);
  const fresh = others.filter(({ id }) => !tried.includes(id));
  return pick(fresh.length ? fresh : others, random);
}
