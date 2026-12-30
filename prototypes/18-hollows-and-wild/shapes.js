const around = (x, y, r) => Array.from({ length: 24 }, (_, i) => ({ x: x + Math.cos((i * Math.PI) / 12) * r, y: y + Math.sin((i * Math.PI) / 12) * r }));
const ahead = ({ x, y }, angle, along, across = 0) => ({
  x: x + Math.cos(angle) * along - Math.sin(angle) * across,
  y: y + Math.sin(angle) * along + Math.cos(angle) * across,
});
const band = ({ x, y }, outer, inner) => {
  const out = around(x, y, outer), hole = around(x, y, inner);
  return [...out, out[0], hole[0], ...hole.reverse()];
};

const SHAPES = {
  cone: {
    name: "Cone", text: "My hits fan out in front of me.", mastered: "Your cone is far longer and wider",
    lesson: { todo: "Hit all three at once.", start: { x: 300, y: 780 }, spots: [["hound", 390, 735], ["hound", 410, 780], ["hound", 390, 825]] },
    area(from, angle, distance, scale, mastered) {
      const reach = 165 * scale * (mastered ? 1.5 : 1), wide = mastered ? 0.29 : 0.235;
      const edge = Array.from({ length: 9 }, (_, i) => ahead(from, angle + (i - 4) * wide, reach));
      return { center: ahead(from, angle, reach * 0.65), origin: from, points: [ahead(from, angle, -24), ...edge] };
    },
  },
  ring: {
    name: "Ring", text: "My hits strike everything around me.", mastered: "Your ring is far bigger",
    lesson: { todo: "Stand in the middle and hit all three at once.", start: { x: 400, y: 780 }, spots: [["hound", 320, 780], ["hound", 470, 730], ["hound", 440, 850]] },
    area(from, angle, distance, scale, mastered) {
      return { center: from, origin: from, points: around(from.x, from.y, 128 * scale * (mastered ? 1.55 : 1)) };
    },
  },
  line: {
    name: "Line", text: "My hits run far in a narrow line.", mastered: "Your line is far longer and three times as wide",
    lesson: { todo: "Line them up and hit all three at once.", start: { x: 220, y: 780 }, spots: [["hound", 330, 780], ["hound", 420, 780], ["hound", 510, 780]] },
    area(from, angle, distance, scale, mastered) {
      const reach = 345 * scale * (mastered ? 1.4 : 1), half = 29 * scale * (mastered ? 2.5 : 1);
      return { center: ahead(from, angle, Math.min(distance, reach)), origin: from, points: [ahead(from, angle, 0, -half), ahead(from, angle, reach, -half), ahead(from, angle, reach, half), ahead(from, angle, 0, half)] };
    },
  },
  throw: {
    name: "Throw", text: "My hits land wherever I aim, a moment later.", mastered: "Your throws go further and land far bigger", delay: 0.32,
    lesson: { todo: "Aim at the far pair and hit both at once.", start: { x: 220, y: 780 }, spots: [["hound", 500, 750], ["hound", 500, 810]] },
    area(from, angle, distance, scale, mastered) {
      const center = ahead(from, angle, Math.min(mastered ? 480 : 360, Math.max(40, distance)));
      return { center, origin: center, points: around(center.x, center.y, 92 * scale * (mastered ? 1.65 : 1)) };
    },
  },
  halo: {
    name: "Halo", text: "My hits strike a wide band all around me, but miss whatever is right beside me.", mastered: "Your band is far wider, and nearly closes the gap", keeps: 125,
    lesson: { todo: "Stand in the middle and hit all three at once.", start: { x: 400, y: 780 }, spots: [["hound", 270, 780], ["hound", 470, 670], ["hound", 470, 890]] },
    area(from, angle, distance, scale, mastered) {
      return { center: ahead(from, angle, clamp(distance, 90, 180)), origin: from, points: band(from, 190 * scale * (mastered ? 1.5 : 1), mastered ? 62 : 88) };
    },
  },
  wall: {
    name: "Wall", text: "My hits land in a long bar across my aim, a few steps ahead.", mastered: "Your bar is far longer and twice as deep",
    lesson: { todo: "Hit all three at once.", start: { x: 300, y: 780 }, spots: [["hound", 385, 660], ["hound", 385, 780], ["hound", 385, 900]] },
    area(from, angle, distance, scale, mastered) {
      const half = 175 * scale * (mastered ? 1.5 : 1), near = 45, far = 45 + 90 * scale * (mastered ? 2 : 1);
      return { center: ahead(from, angle, (near + far) / 2), origin: from, points: [ahead(from, angle, near, -half), ahead(from, angle, far, -half), ahead(from, angle, far, half), ahead(from, angle, near, half)] };
    },
  },
  wave: {
    name: "Wave", text: "My hits roll away from me, slow and wide, striking each thing it reaches.", mastered: "Your wave rolls far further and twice as wide",
    lesson: { todo: "Send one wave through all three.", start: { x: 220, y: 780 }, spots: [["hound", 310, 780], ["hound", 400, 730], ["hound", 460, 820]] },
    area(from, angle, distance, scale, mastered) {
      const many = mastered ? 8 : 5, deep = 58 * scale, wide = mastered ? 0.95 : 0.48;
      const arc = (reach) => Array.from({ length: 9 }, (_, i) => ahead(from, angle + ((i - 4) / 4) * wide, reach));
      const steps = Array.from({ length: many }, (_, i) => ({ after: i * 0.09, points: [...arc(i * deep), ...arc((i + 1) * deep).reverse()] }));
      return { center: ahead(from, angle, clamp(distance, 60, many * deep * 0.8)), origin: from, points: [from, ...arc(many * deep)], steps };
    },
  },
  loop: {
    name: "Loop", text: "My hits fly out along one side and come back along the other, in one long loop.", mastered: "Your loop is far bigger, and flies round twice",
    lesson: { todo: "Aim between them, and hit all three with one loop.", start: { x: 220, y: 780 }, spots: [["hound", 330, 730], ["hound", 330, 830], ["hound", 470, 780]] },
    area(from, angle, distance, scale, mastered) {
      const size = scale * (mastered ? 1.4 : 1), long = 130 * size, wide = 50 * size, r = 50 * size, many = 10;
      const at = (turn, extra = 0) => ahead(from, angle, long + Math.cos(turn) * (long + extra), Math.sin(turn) * (wide + extra));
      const steps = Array.from({ length: many * (mastered ? 2 : 1) }, (_, i) => {
        const spot = at(Math.PI + (i * Math.PI * 2) / many);
        return { after: i * 0.05, origin: spot, points: around(spot.x, spot.y, r), again: i === many };
      });
      return { center: ahead(from, angle, clamp(distance, 60, long * 2)), origin: from, points: Array.from({ length: 24 }, (_, i) => at((i * Math.PI) / 12, r)), steps };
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
