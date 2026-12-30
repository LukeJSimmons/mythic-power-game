const LAWS = {
  weight: {
    name: "Weight", mastered: "Light foes float far higher, and falls hurt far more", noun: "weight", low: "light", high: "heavy",
    harm: "Falls. Heavy landings shake everything nearby.",
    causes: ["fall", "shock"], spots: [["hound", 890, 480], ["hound", 890, 560], ["hound", 960, 520]],
    shape(body, level) {
      body.mass *= 1.6 ** level;
      body.gravity *= 1 + Math.max(0, level) * 0.8;
      body.walk *= 1 - Math.max(0, level) * 0.13;
      if (level <= -0.5) body.lift += Math.min(100, -level * 59);
    },
  },
  size: {
    name: "Size", mastered: "Tiny is far tinier, huge is far bigger, and crushing hurts far more", noun: "size", low: "tiny", high: "huge",
    harm: "Big things crush small ones, and growing shoves neighbours away.",
    causes: ["crush", "swell"], spots: [["hound", 1000, 500], ["hound", 1034, 500], ["hound", 1017, 530]],
    shape(body, level) {
      body.scale *= 1.5 ** level;
      body.mass *= 1.8 ** level;
      body.walk *= 1 + Math.max(0, -level) * 0.15;
    },
  },
  speed: {
    name: "Speed", mastered: "Slow nearly stops, fast flies, and crashes hurt far more", noun: "speed", low: "slow", high: "fast",
    harm: "Fast crashes. Slow things can't dodge the force of a blow, and shoves pile up in them until they speed up.",
    causes: ["crash"], spots: [["hound", 950, 490], ["hound", 950, 550], ["hound", 1000, 520]],
    shape(body, level) {
      body.pace *= level < 0 ? 1 + level * 0.45 : 1 + level * 0.75;
      body.hold *= level < 0 ? 1 + level * 0.45 : 1 / (1 + level * 0.5);
    },
  },
  pull: {
    name: "Pull", mastered: "Your pull is twice as strong, and crashes hurt far more", noun: "pull", low: "repelling", high: "pulling",
    harm: "Things dragged or driven into each other.",
    causes: ["crash"], spots: [["hound", 890, 520], ["hound", 950, 450], ["hound", 950, 590], ["hound", 1000, 520]],
    shape(body, level) { body.pull += level; },
  },
  bounce: {
    name: "Bounce", mastered: "Foes are flung twice as far, and crashes hurt far more", noun: "bounce", low: "limp", high: "bouncy",
    harm: "Limp things take every blow whole, and break on whatever they hit. Bouncy ones fly off and hit harder.",
    causes: ["crash"], spots: [["hound", 950, 490], ["hound", 950, 550], ["hound", 1000, 520]],
    shape(body, level) {
      body.bounce += level < 0 ? level * 0.2 : level * 0.45;
      body.impact *= 1 + Math.max(0, -level) * 0.8;
      body.flung *= 1 + (level < 0 ? -level * 0.2 : level * 0.65);
      body.hold *= 1 - Math.abs(level) * 0.35;
      body.spring += Math.max(0, level) * 0.9;
    },
  },
  solidity: {
    name: "Solidity", mastered: "Nothing moves a solid thing, and turning solid bursts far harder", noun: "solidity", mustReturn: true, low: "ghostly", high: "immovable",
    harm: "Turning solid again bursts, worst if it's inside something. Immovable things can't give way, so blows break them faster.",
    causes: ["merge"], spots: [["hound", 890, 500], ["hound", 925, 540], ["hound", 890, 570]],
    shape(body, level) {
      if (level <= -0.8) body.ghost = true;
      if (level <= 0) return;
      body.mass *= 1.7 ** level;
      body.flung *= Math.max(0, 1 - level * 0.6);
      body.toughness *= 1 + level * 0.6;
      body.walk *= 1 - level * 0.12;
    },
  },
  grip: {
    name: "Grip", mastered: "Slippery things never stop, sticky ones pull in whoever they touch, and tearing hurts far more", noun: "grip", low: "slippery", high: "sticky",
    harm: "Slippery things slide into each other and tumble. Sticky ones clump together, take blows hard, and hurt when they're torn apart.",
    causes: ["crash", "tear"], spots: [["hound", 890, 500], ["hound", 890, 534], ["hound", 950, 517]],
    shape(body, level) {
      body.slick = Math.max(0, -level);
      body.sticky = Math.max(0, level);
      body.hold *= 1 - body.slick * 0.45;
      body.flung *= 1 + body.slick * 0.35;
      body.walk *= 1 - body.sticky * 0.15 + body.slick * 0.2;
    },
  },
  height: {
    name: "Height", mastered: "Tall things fall twice as far, and falling or being trodden on hurts far more", noun: "height", low: "flat", high: "tall",
    harm: "Tall things topple when shoved, onto everyone in the way. Flat ones are trodden on, and take blows hard.",
    causes: ["topple", "tread"], spots: [["hound", 890, 520], ["hound", 940, 520], ["hound", 990, 520]],
    shape(body, level) {
      body.tall = level;
      body.walk *= 1 - Math.max(0, -level) * 0.15;
    },
  },
  sharpness: {
    name: "Sharpness", mastered: "Sharp things cut twice as deep, and blunt ones bruise far more", noun: "edge", low: "blunt", high: "sharp",
    harm: "Sharp things cut whatever they touch, but never you or a friend. Blunt ones can barely hurt you, and every shove bruises them.",
    causes: ["cut", "bruise"], spots: [["hound", 890, 500], ["hound", 890, 540], ["hound", 935, 520]],
    shape(body, level) {
      body.edge = level;
      body.bite *= level < 0 ? 1 + level * 0.35 : 1 + level * 0.15;
    },
  },
  loudness: {
    name: "Loudness", mastered: "Noise reaches further and shakes far harder, and quiet foes never hear you coming", noun: "noise", low: "quiet", high: "loud",
    harm: "Hurt a loud thing and it booms, shaking everyone near. Foes turn on whatever is loud. Quiet ones lose track of you, and never hear a blow coming.",
    causes: ["boom", "sneak"], spots: [["hound", 890, 500], ["hound", 890, 560], ["hound", 950, 530]],
    shape(body, level) { body.noise = level; },
  },
};

const LIMIT = 2, NEW_LIMIT = 1;
