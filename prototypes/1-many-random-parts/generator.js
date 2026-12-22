const SLOTS = ["trigger", "verb", "property", "target", "twist", "law", "drawback"];
const MAX_SEED = 999999999;

function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (list, random) => list[Math.floor(random() * list.length)];
const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

function validTargets(verb, trigger) {
  return TARGETS.filter((target) =>
    verb.targets.includes(target.id) && (target.id !== "culprit" || trigger.culprit));
}

function hasClash(blocks) {
  return CLASHES.some((clash) =>
    Object.entries(clash).every(([slot, id]) => blocks[slot]?.id === id));
}

function priceOf(blocks) {
  return SLOTS.reduce((total, slot) => total + blocks[slot].price, 0);
}

function isAffordable(price) {
  return price >= BUDGET.min && price <= BUDGET.max;
}

function describeTarget(target, trigger) {
  return target.id === "culprit" ? trigger.culprit : target;
}

function sayEffect(verb, property, target, trigger) {
  return verb.say(property.noun, describeTarget(target, trigger), property.flip);
}

function sayPlay({ trigger, verb, property, target }) {
  const verbPlay = verb.playWith?.[target.id] ?? verb.play;
  return `You ${trigger.play}, and ${verbPlay(property.noun)}.`;
}

function drawBlocks(random) {
  const trigger = pick(TRIGGERS, random);
  const verb = pick(VERBS, random);
  const property = pick(PROPERTIES, random);
  const law = pick(LAWS, random);
  return {
    trigger,
    verb,
    property,
    target: pick(validTargets(verb, trigger), random),
    twist: pick(TWISTS, random),
    law,
    lawProperty: law.ownProperty ? property : pick(PROPERTIES, random),
    drawback: pick(DRAWBACKS, random),
  };
}

function namePower({ trigger, verb, property, law }, random) {
  const word = pick(property.words, random);
  return pick([
    `The ${word} ${verb.noun}`,
    `${word} ${verb.noun} of the ${trigger.figure}`,
    `${verb.noun} of the ${law.figure}`,
    `${word} ${verb.noun} of the ${law.figure}`,
    `The ${trigger.figure}'s ${verb.noun}`,
  ], random);
}

function forgePower(seed) {
  const random = makeRandom(seed);
  let blocks;
  do {
    blocks = drawBlocks(random);
  } while (hasClash(blocks) || !isAffordable(priceOf(blocks)));

  const { trigger, verb, property, target, twist, law, lawProperty, drawback } = blocks;
  const power = {
    seed,
    blocks,
    key: [...SLOTS.map((slot) => blocks[slot].id), lawProperty.id].join("/"),
    price: priceOf(blocks),
    name: namePower(blocks, random),
    effect: `${trigger.text}, ${sayEffect(verb, property, target, trigger)}.`,
    twist: twist.text,
    drawback: drawback.text(property.noun),
    law: law.text(lawProperty.noun),
    play: sayPlay(blocks),
  };
  power.branches = growTree(power, random);
  return power;
}

const OPERATIONS = {
  widen: ({ verb, property }) => [{
    id: verb.id, name: `Greater ${verb.noun}`, text: verb.wide(property.noun),
    capstone: { id: `break/${verb.id}`, operation: "break", name: verb.limit.name, text: verb.limit.text(property.noun) },
  }],

  convert: ({ property }) => PROPERTIES.filter((other) => other !== property).map((other) => ({
    id: other.id, property: other, name: `${property.words[0]} and ${other.words[0]}`,
    text: `It works on ${other.noun} as well as ${property.noun}. ${other.rule}`,
    capstone: {
      id: `fuse/${other.id}`, operation: "fuse", name: `${other.words[2]} Union`,
      text: `For anyone you touch, ${property.noun} and ${other.noun} become one. Changing either changes both.`,
    },
  })),

  terrain: ({ property }) => property.terrain.map((land) => ({
    id: land.place, name: land.name, text: land.text,
    capstone: {
      id: `carry/${land.place}`, operation: "carry", name: `${land.name} Unbound`,
      text: `You carry the land with you. Wherever you stand counts as ${land.place}.`,
    },
  })),

  wake: ({ trigger }) => TRIGGERS.filter((other) => other !== trigger).map((other) => ({
    id: other.id, trigger: other, name: other.omen, text: `It also wakes ${other.text[0].toLowerCase()}${other.text.slice(1)}.`,
    capstone: {
      id: `omen/${other.id}`, operation: "align", name: `${other.figure} Crowned`,
      text: `If both of its triggers happen within two seconds, it is three times as strong.`,
    },
  })),

  chain: ({ verb, property, trigger }, random) => VERBS.filter((other) => other !== verb).map((other) => {
    const target = pick(validTargets(other, trigger), random);
    return {
      id: other.id, verb: other, target, name: `${property.words[1]} ${other.noun}`,
      text: `Afterwards, ${sayEffect(other, property, target, trigger)}.`,
      capstone: { id: `break/${other.id}`, operation: "break", name: other.limit.name, text: other.limit.text(property.noun) },
    };
  }),

  invert: ({ drawback, property }) => [{
    id: drawback.id, name: drawback.gift, text: `Your drawback becomes a gift. ${drawback.turned(property.noun)}`,
    capstone: {
      id: "share", operation: "share", name: "Gift to the Host",
      text: `Allies near you receive the same gift each time you do.`,
    },
  }],

  lend: ({ law, lawProperty }) => [{
    id: law.id, name: `Law of the ${law.figure}`, text: `Allies within ten paces live under your personal law too.`,
    capstone: { id: `crown/${law.id}`, operation: "crown", name: law.crown.name, text: law.crown.text(lawProperty.noun) },
  }],
};

const TIER_OPERATIONS = {
  1: ["widen", "convert", "terrain", "wake"],
  2: ["convert", "terrain", "wake", "chain", "chain", "invert", "lend"],
};

function growTree(power, random) {
  const used = new Set();

  const learnable = (operation) =>
    OPERATIONS[operation](power.blocks, random)
      .map((skill) => ({ ...skill, operation, id: `${operation}/${skill.id}` }))
      .filter((skill) => !used.has(skill.id) && !used.has(skill.capstone.id));

  const growSkill = (operations) => {
    const available = operations.filter((operation) => learnable(operation).length > 0);
    const skill = pick(learnable(pick(available, random)), random);
    used.add(skill.id).add(skill.capstone.id);
    return skill;
  };

  const openings = [...TIER_OPERATIONS[1]];
  const roots = [1, 2, 3].map(() => {
    const [operation] = openings.splice(Math.floor(random() * openings.length), 1);
    return growSkill([operation]);
  });

  return roots.map((root) => {
    const first = growSkill(TIER_OPERATIONS[2]);
    const second = growSkill(TIER_OPERATIONS[2].filter((operation) => operation !== first.operation));
    return { root, forks: [first, second] };
  });
}

function countPowers() {
  const endings = PROPERTIES.flatMap((property) =>
    LAWS.filter((law) => !hasClash({ law, property })).map((law) => ({
      price: property.price + law.price,
      variants: law.ownProperty ? 1 : PROPERTIES.length,
    })));

  let total = 0;
  for (const trigger of TRIGGERS)
    for (const verb of VERBS)
      for (const target of validTargets(verb, trigger))
        for (const twist of TWISTS)
          for (const drawback of DRAWBACKS) {
            if (hasClash({ trigger, verb, target, twist, drawback })) continue;
            const price = trigger.price + verb.price + target.price + twist.price + drawback.price;
            for (const ending of endings)
              if (isAffordable(price + ending.price)) total += ending.variants;
          }
  return total;
}
