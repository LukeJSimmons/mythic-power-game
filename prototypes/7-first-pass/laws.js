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
    },
  },
  speed: {
    name: "Speed", mastered: "Slow nearly stops, fast flies, and crashes hurt far more", noun: "speed", low: "slow", high: "fast",
    harm: "Fast crashes. Shoves pile up in slow things until they speed up.",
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
    harm: "Limp things break on whatever they hit. Bouncy ones hit harder.",
    causes: ["crash"], spots: [["hound", 950, 490], ["hound", 950, 550], ["hound", 1000, 520]],
    shape(body, level) {
      body.bounce += level < 0 ? level * 0.2 : level * 0.45;
      body.impact *= level < 0 ? 1 - level * 0.6 : 1 - level * 0.1;
      body.flung *= 1 + Math.abs(level) * 0.65;
      body.hold *= 1 - Math.abs(level) * 0.35;
      body.spring += Math.max(0, level) * 0.6;
    },
  },
  solidity: {
    name: "Solidity", mastered: "Nothing moves a solid thing, and turning solid bursts far harder", noun: "solidity", mustReturn: true, low: "ghostly", high: "immovable",
    harm: "Turning solid again bursts, worst if it's inside something.",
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
};

const LIMIT = 2, NEW_LIMIT = 1;
