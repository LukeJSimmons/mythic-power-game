const LAWS = {
  weight: {
    name: "Weight", noun: "weight", low: "light", high: "heavy",
    shape(body, level) {
      body.mass *= 1.6 ** level;
      body.gravity *= 1 + Math.max(0, level) * 0.8;
      body.walk *= 1 - Math.max(0, level) * 0.13;
      if (level <= -0.5) body.lift += 100;
    },
  },
  size: {
    name: "Size", noun: "size", low: "tiny", high: "huge",
    shape(body, level) {
      body.scale *= 1.5 ** level;
      body.mass *= 1.8 ** level;
    },
  },
  speed: {
    name: "Speed", noun: "speed", low: "slow", high: "fast",
    shape(body, level) {
      body.pace *= level < 0 ? 1 + level * 0.45 : 1 + level * 0.75;
    },
  },
};

const LIMIT = 2;
