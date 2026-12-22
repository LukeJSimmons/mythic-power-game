const around = (x, y, r) => Array.from({ length: 24 }, (_, i) => ({ x: x + Math.cos((i * Math.PI) / 12) * r, y: y + Math.sin((i * Math.PI) / 12) * r }));
const ahead = ({ x, y }, angle, along, across = 0) => ({
  x: x + Math.cos(angle) * along - Math.sin(angle) * across,
  y: y + Math.sin(angle) * along + Math.cos(angle) * across,
});

const SHAPES = {
  cone: {
    name: "Cone", text: "My hits fan out in front of me.", mastered: "Your cone is far longer and wider",
    lesson: { todo: "Hit all three at once.", start: { x: 300, y: 780 }, spots: [["hound", 390, 735], ["hound", 410, 780], ["hound", 390, 825]] },
    area(from, angle, distance, scale, mastered) {
      const reach = 150 * scale * (mastered ? 1.5 : 1), wide = mastered ? 0.27 : 0.2;
      const edge = Array.from({ length: 9 }, (_, i) => ahead(from, angle + (i - 4) * wide, reach));
      return { center: ahead(from, angle, reach * 0.65), origin: from, points: [ahead(from, angle, -24), ...edge] };
    },
  },
  ring: {
    name: "Ring", text: "My hits strike everything around me.", mastered: "Your ring is far bigger",
    lesson: { todo: "Stand in the middle and hit all three at once.", start: { x: 400, y: 780 }, spots: [["hound", 320, 780], ["hound", 470, 730], ["hound", 440, 850]] },
    area(from, angle, distance, scale, mastered) {
      return { center: from, origin: from, points: around(from.x, from.y, 118 * scale * (mastered ? 1.55 : 1)) };
    },
  },
  line: {
    name: "Line", text: "My hits run far in a narrow line.", mastered: "Your line is far longer and three times as wide",
    lesson: { todo: "Line them up and hit all three at once.", start: { x: 220, y: 780 }, spots: [["hound", 330, 780], ["hound", 420, 780], ["hound", 510, 780]] },
    area(from, angle, distance, scale, mastered) {
      const reach = 330 * scale * (mastered ? 1.4 : 1), half = 20 * scale * (mastered ? 3 : 1);
      return { center: ahead(from, angle, Math.min(distance, reach)), origin: from, points: [ahead(from, angle, 0, -half), ahead(from, angle, reach, -half), ahead(from, angle, reach, half), ahead(from, angle, 0, half)] };
    },
  },
  throw: {
    name: "Throw", text: "My hits land wherever I aim, a moment later.", mastered: "Your throws go further and land far bigger", delay: 0.32,
    lesson: { todo: "Aim at the far pair and hit both at once.", start: { x: 220, y: 780 }, spots: [["hound", 500, 750], ["hound", 500, 810]] },
    area(from, angle, distance, scale, mastered) {
      const center = ahead(from, angle, Math.min(mastered ? 480 : 360, Math.max(40, distance)));
      return { center, origin: center, points: around(center.x, center.y, 78 * scale * (mastered ? 1.65 : 1)) };
    },
  },
};

function covers({ points }, { x, y, r }) {
  let inside = false, nearest = Infinity;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    const long = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
    const along = Math.min(1, Math.max(0, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / long));
    nearest = Math.min(nearest, Math.hypot(x - a.x - (b.x - a.x) * along, y - a.y - (b.y - a.y) * along));
  });
  return inside || nearest < r;
}
