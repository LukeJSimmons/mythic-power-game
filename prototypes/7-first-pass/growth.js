const PARTS = ["shape", "movement", "law", "bend", "reaction"];
const GROWTH = { first: 10, times: 1.5, full: PARTS.length + 1, fork: 5, home: 25, might: 1.3, hit: 2.4 };
const PARTY = { more: 0.6, boss: 0.8 };
const WORTH = { hound: 1, archer: 1, brute: 3, ram: 12 };

const levelAt = (earned) => Math.min(GROWTH.full, 1 + Math.log(1 + (earned * (GROWTH.times - 1)) / GROWTH.first) / Math.log(GROWTH.times));
const costOf = (level) => (GROWTH.first * (GROWTH.times ** (level - 1) - 1)) / (GROWTH.times - 1);
const partAt = (level) => PARTS[level - 2];
const gainAt = (level, power) => power[partAt(level)].mastered;
