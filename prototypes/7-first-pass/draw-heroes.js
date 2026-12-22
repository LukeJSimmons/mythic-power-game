const DYES = [
  { cloak: "#fbf6e6", shade: "#c4b999", sign: "circle" },
  { cloak: "#dbb00f", shade: "#96730a", sign: "triangle" },
  { cloak: "#4f86f7", shade: "#2c53ab", sign: "square" },
  { cloak: "#f3a3cf", shade: "#b86795", sign: "cross" },
  { cloak: "#0c7d62", shade: "#07503f", sign: "moon" },
  { cloak: "#7a35ad", shade: "#4c1d70", sign: "star" },
];

const SIGNS = {
  circle(ctx, r) { ctx.arc(0, 0, r * 0.85, 0, TAU); },
  triangle(ctx, r) { for (const [x, y] of [[0, -1], [0.95, 0.75], [-0.95, 0.75]]) ctx.lineTo(x * r, y * r); },
  square(ctx, r) { ctx.rect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56); },
  cross(ctx, r) { for (const [x, y] of [[-0.32, -1], [0.32, -1], [0.32, -0.32], [1, -0.32], [1, 0.32], [0.32, 0.32], [0.32, 1], [-0.32, 1], [-0.32, 0.32], [-1, 0.32], [-1, -0.32], [-0.32, -0.32]]) ctx.lineTo(x * r, y * r); },
  moon(ctx, r) {
    ctx.arc(0, 0, r, 0.9, TAU - 0.9);
    ctx.arc(r * 0.5, 0, r * 0.8, TAU - 1.35, 1.35, true);
  },
  star(ctx, r) { for (const [x, y] of star(5, r * 1.1, r * 0.48)) ctx.lineTo(x, y); },
};

function dyesOf(world) {
  const taken = new Set(), dyes = new Map();
  const heroes = [...world.heroes].sort((a, b) => (a.seat ?? 99) - (b.seat ?? 99) || a.id - b.id);
  for (const [i, hero] of heroes.entries()) {
    let at = ((hero.seat ?? i + 1) - 1) % DYES.length;
    for (let tries = 0; taken.has(at) && tries < DYES.length; tries++) at = (at + 1) % DYES.length;
    taken.add(at);
    dyes.set(hero, DYES[at]);
  }
  return dyes;
}

function drawSignOf(ctx, dye, x, y, r, width = 2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  SIGNS[dye.sign](ctx, r);
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = width * 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = dye.cloak;
  ctx.fill();
  ctx.restore();
}

const rankFor = (world, hero) => (world.rankOf ? world.rankOf(hero) : 1 + Math.round((world.grown ?? 1) * PARTS.length));
const hasGrown = (rank, part) => rank >= PARTS.indexOf(part) + 2;
const metal = (isGrown) => (isGrown ? GOLD : BRONZE);
const metalShade = (isGrown) => (isGrown ? GOLD_SHADE : BRONZE_SHADE);

const CROWNS = {
  weight(pen, top, size, color, shade) {
    pen.add(1.2, () => {
      const [x, y] = pen.at(0, 0, top), { ctx } = pen;
      ctx.beginPath();
      ctx.arc(x, y - size * 0.98, size * 0.24, 0, TAU);
      pen.rope(0.2, color);
      polygon(ctx, [[-0.78, 0], [0.78, 0], [0.5, -0.82], [-0.5, -0.82]].map(([dx, dy]) => [x + dx * size, y + dy * size]));
      pen.fill(color);
      polygon(ctx, [[0.2, 0], [0.78, 0], [0.5, -0.82], [0.12, -0.82]].map(([dx, dy]) => [x + dx * size, y + dy * size]));
      pen.shade(shade);
    });
  },
  size(pen, top, size, color, shade) {
    pen.add(-0.3, () => {
      const [x, y] = pen.at(-0.15, 0, top - 0.1);
      for (const [r, tone] of [[1.15, color], [0.8, shade], [0.45, color]]) {
        pen.ctx.beginPath();
        pen.ctx.arc(x, y, r * size, Math.PI, 0);
        pen.ctx.closePath();
        pen.fill(tone);
      }
    });
  },
  speed(pen, top, size, color, shade) {
    for (const side of [-1, 0, 1])
      pen.plate([[0.25, side * 0.25, top - 0.2], [-0.45, side * 0.5 - 0.26, top + 0.42 * size], [-1.55 * size, side * 0.95, top + (side ? 0.4 : 0.85) * size], [-0.45, side * 0.5 + 0.26, top - 0.05]], side ? color : shade, pen.near(-0.4, side * 0.6) + 0.4);
  },
  pull(pen, top, size, color) {
    for (const side of [-1, 1]) pen.add(pen.near(0, side * 0.6) + 0.5, () => {
      const [x, y] = pen.at(0, side * 0.42, top - 0.15), [outX, outY] = pen.at(0, side * 1.45 * size, top + 0.4 * size), [endX, endY] = pen.at(0, side * 0.42 * size, top + 1.25 * size);
      pen.ctx.beginPath();
      pen.ctx.moveTo(x, y);
      pen.ctx.quadraticCurveTo(outX, outY, endX, endY);
      pen.rope(0.36 * size, color);
      pen.ctx.beginPath();
      pen.ctx.arc(endX, endY, 0.2 * size, 0, TAU);
      pen.fill("#f7f1e2");
    });
  },
  bounce(pen, top, size, color, shade) {
    pen.add(1.2, () => {
      const [x, y] = pen.at(0, 0, top);
      for (const i of [0, 1, 2]) {
        pen.ctx.beginPath();
        pen.ctx.ellipse(x, y - i * 0.3 * size, (0.52 - i * 0.08) * size, 0.2 * size, 0, 0, TAU);
        pen.rope(0.2, i % 2 ? shade : color);
      }
      pen.ctx.beginPath();
      pen.ctx.arc(x, y - 1.12 * size, 0.3 * size, 0, TAU);
      pen.fill(color);
    });
  },
  solidity(pen, top, size, color, shade) {
    pen.add(1.2, () => {
      const [x, y] = pen.at(0, 0, top + 0.15), wide = 0.62 * size, tall = 0.66 * size, lean = 0.3 * size;
      polygon(pen.ctx, [[x - wide, y - tall], [x, y - tall - lean], [x + wide, y - tall], [x + wide, y], [x, y + lean], [x - wide, y]]);
      pen.fill(color);
      polygon(pen.ctx, [[x, y - tall + lean], [x + wide, y - tall], [x + wide, y], [x, y + lean]]);
      pen.shade(shade);
      polygon(pen.ctx, [[x - wide, y - tall], [x, y - tall - lean], [x + wide, y - tall], [x, y - tall + lean]]);
      pen.shade("#f7efd9");
    });
  },
  grip(pen, top, size, color, shade) {
    for (const side of [-1, 0, 1]) pen.curve([-0.35, side * 0.42, top - 0.2], [-0.5, side * 1.1 * size, top + 1.15 * size], [0.62 * size, side * 0.4, top + 0.7 * size], 0.27 * size, side ? color : shade, 0.8 + pen.near(0, side * 0.3));
    pen.ball(0.1, 0, top + 0.12, 0.28 * size, "#d98a2b", "#ffc777", 0.9);
  },
  height(pen, top, size, color, shade) {
    pen.add(1.2, () => {
      const [x, y] = pen.at(0, 0, top - 0.05);
      for (const [i, wide] of [0.5, 0.38, 0.27, 0.16].entries()) {
        const low = y - i * 0.46 * size, high = low - 0.46 * size;
        polygon(pen.ctx, [[x - wide * size, low], [x + wide * size, low], [x + (wide - 0.05) * size, high], [x - (wide - 0.05) * size, high]]);
        pen.fill(i % 2 ? shade : color);
      }
    });
  },
  sharpness(pen, top, size, color, shade) {
    pen.add(1.2, () => {
      const [x, y] = pen.at(0, 0, top - 0.1);
      for (const [dx, tall, wide] of [[-0.62, 0.8, 0.2], [0.62, 0.8, 0.2], [0, 1.5, 0.3]]) {
        const tip = [x + dx * 1.35 * size, y - tall * size], foot = x + dx * 0.55;
        polygon(pen.ctx, [[foot - wide * 0.5, y], [foot - wide * size + dx * 0.3, y - tall * 0.55 * size], tip, [foot + wide * size + dx * 0.3, y - tall * 0.55 * size], [foot + wide * 0.5, y]]);
        pen.fill("#e9eef2");
        polygon(pen.ctx, [[foot, y], tip, [foot + wide * size + dx * 0.3, y - tall * 0.55 * size], [foot + wide * 0.5, y]]);
        pen.shade(dx ? shade : color);
      }
    });
  },
  loudness(pen, top, size, color, shade) {
    for (const side of [-1, 1]) pen.add(pen.near(0, side * 0.7) + 0.7, () => {
      const [x, y] = pen.at(0, side * 0.3, top - 0.15), [farX, farY] = pen.at(0.1, side * 1.25 * size, top + 0.35 * size), turn = Math.atan2(farY - y, farX - x), wide = 0.46 * size;
      const across = [Math.cos(turn + Math.PI / 2), Math.sin(turn + Math.PI / 2)];
      polygon(pen.ctx, [[x + across[0] * 0.12, y + across[1] * 0.12], [farX + across[0] * wide, farY + across[1] * wide], [farX - across[0] * wide, farY - across[1] * wide], [x - across[0] * 0.12, y - across[1] * 0.12]]);
      pen.fill(color);
      pen.ctx.beginPath();
      pen.ctx.ellipse(farX, farY, wide * 0.42, wide, turn, 0, TAU);
      pen.fill(shade);
    });
  },
};

function plainCrown(pen, top, size, color, shade, id) {
  const random = chance(id), points = 3 + Math.floor(random() * 4), tall = 0.6 + random() * 0.7, spread = 0.9 + random() * 0.9, hasBeads = random() > 0.5;
  for (let i = 0; i < points; i++) {
    const side = points === 1 ? 0 : (i / (points - 1)) * 2 - 1, high = top + tall * size * (random() > 0.4 ? 1 : 0.6);
    pen.plate([[0, side * 0.5 - 0.16, top - 0.15], [0, side * spread * size, high], [0, side * 0.5 + 0.16, top - 0.15]], i % 2 ? shade : color, 0.5);
    if (hasBeads) pen.ball(0, side * spread * size, high, 0.16 * size, color, null, 0.6);
  }
}

const TOOLS = {
  cone(pen, turn, size, color, shade) {
    const at = (reach, side) => [0.35 + Math.cos(turn) * reach - Math.sin(turn) * side, 0.72 + Math.sin(turn) * reach + Math.cos(turn) * side];
    const edge = [-0.95, -0.5, 0, 0.5, 0.95].map((side) => [...at((1.5 - side * side * 0.35) * size, side * size), 1.15 + 0.35 * size]);
    pen.plate([[...at(0.1, 0), 0.9], ...edge], color);
    for (const point of [edge[1], edge[2], edge[3]]) pen.mark(Math.max(...edge.map(([f, s]) => pen.near(f, s))) + 0.01, () => line(pen.ctx, shade, 0.1, pen.at(...at(0.25, 0), 0.95), pen.at(...point)));
  },
  ring(pen, turn, size, color, shade) {
    const swell = 1.3 * size * (1 + Math.sin(clamp(turn / 2.4, 0, 1) * Math.PI) * 0.45);
    for (const [from, to, depth] of [[Math.PI, TAU, -1.5], [0, Math.PI, 1.5]]) pen.add(depth, () => {
      const [x, y] = pen.at(0, 0, 0.95);
      pen.ctx.beginPath();
      pen.ctx.ellipse(x, y, swell, swell * TILT * 0.8, 0, from, to);
      pen.rope(0.26 * Math.sqrt(size), depth > 0 ? color : shade);
    });
  },
  line(pen, turn, size, color, shade) {
    const thrust = Math.sin(clamp(turn / 2.4, 0, 1) * Math.PI) * 1.1;
    pen.limb([-1 + thrust, 0.78, 0.85], [1.7 * size + thrust, 0.78, 1.15], 0.24, shade, pen.near(0.5, 0.78) + 0.1);
    pen.plate([[1.5 * size + thrust, 0.55, 1.15], [2.5 * size + thrust, 0.78, 1.2], [1.5 * size + thrust, 1.01, 1.15], [1.3 * size + thrust, 0.78, 1.15]], color, pen.near(1.6, 0.78) + 0.1);
  },
  throw(pen, turn, size, color, shade) {
    const lift = Math.sin(clamp(turn / 2.4, 0, 1) * Math.PI) * 0.9;
    pen.curve([0.2, 0.8, 0.2], [0.5, 1.1, 1.1], [0.15, 0.95, 1.85], 0.22, shade);
    pen.ball(0.35, 0.95, 2.1 + lift, 0.42 * size, color, "#fff6d8", pen.near(0.35, 0.95) + 0.1);
  },
  halo(pen, turn, size, color, shade) {
    const swell = 1.45 * size * (1 + Math.sin(clamp(turn / 2.4, 0, 1) * Math.PI) * 0.35);
    for (const [from, to, depth] of [[Math.PI, TAU, -1.6], [0, Math.PI, 1.6]]) pen.add(depth, () => {
      const [x, y] = pen.at(0, 0, 0.85);
      for (const [share, tone] of [[1, color], [0.74, shade]]) {
        pen.ctx.beginPath();
        pen.ctx.ellipse(x, y, swell * share, swell * share * TILT * 0.8, 0, from, to);
        pen.rope(0.15, tone);
      }
      for (let i = 0; i < 4; i++) {
        const angle = from + ((i + 0.5) * Math.PI) / 4, [dx, dy] = [Math.cos(angle) * swell * 0.87, Math.sin(angle) * swell * 0.87 * TILT * 0.8];
        pen.ctx.beginPath();
        pen.ctx.arc(x + dx, y + dy, 0.17, 0, TAU);
        pen.fill(color);
      }
    });
  },
  wall(pen, turn, size, color, shade) {
    const push = 0.95 + Math.sin(clamp(turn / 2.4, 0, 1) * Math.PI) * 0.8, long = 1.35 * size;
    pen.plate([[push, -long, 0.55], [push, long, 0.55], [push, long, 1.25], [push, -long, 1.25]], color, pen.near(push, 0) + (pen.forward.y > 0 ? 0.3 : -0.3));
    for (const side of [-0.65, 0, 0.65]) pen.mark(pen.near(push, 0) + (pen.forward.y > 0 ? 0.31 : -0.29), () => line(pen.ctx, shade, 0.12, pen.at(push, side * long, 0.6), pen.at(push, side * long, 1.2)));
  },
  wave(pen, turn, size, color, shade) {
    const roll = Math.sin(clamp(turn / 2.4, 0, 1) * Math.PI) * 0.8;
    for (const [i, reach] of [0.95, 1.4, 1.85].entries()) pen.add(pen.near(reach, 0) + 0.2, () => {
      pen.ctx.beginPath();
      for (let side = -1; side <= 1.01; side += 0.2) pen.ctx.lineTo(...pen.at((reach + roll) * size - side * side * 0.35, side * (0.45 + i * 0.22) * size, 0.7 + i * 0.12));
      pen.rope(0.2 * size, i % 2 ? shade : color);
    });
  },
  loop(pen, turn, size, color, shade) {
    const swing = clamp(turn / 2.4, 0, 1) * TAU;
    pen.add(pen.near(1.3, 0.4) + 0.2, () => {
      pen.ctx.beginPath();
      for (let angle = 0; angle < TAU; angle += 0.3) pen.ctx.lineTo(...pen.at(1.3 * size + Math.cos(angle) * 0.95 * size, 0.55 + Math.sin(angle) * 0.5 * size, 0.95));
      pen.ctx.closePath();
      pen.rope(0.17, shade);
    });
    pen.ball(1.3 * size + Math.cos(swing) * 0.95 * size, 0.55 + Math.sin(swing) * 0.5 * size, 0.95, 0.3 * size, color, "#fff6d8", pen.near(2, 0.5) + 0.3);
  },
};

const smallArea = (id) => keep(`area ${id}`, () => {
  const { points } = SHAPES[id].area({ x: 0, y: 0 }, 0, 200, 1, false);
  const xs = points.map(({ x }) => x), ys = points.map(({ y }) => y), left = Math.min(...xs), top = Math.min(...ys);
  const size = Math.max(Math.max(...xs) - left, Math.max(...ys) - top) || 1;
  return points.map(({ x, y }) => [(x - left) / size - (Math.max(...xs) - left) / size / 2, (y - top) / size - (Math.max(...ys) - top) / size / 2]);
});

function plainTool(pen, turn, size, color, shade, id) {
  pen.limb([0.3, 0.85, 0.1], [0.3, 0.85, 2], 0.22, shade);
  pen.plate(smallArea(id).map(([x, y]) => [0.3 + x * 1.5 * size, 0.85, 2.2 + y * 1.5 * size]), color, pen.near(0.3, 0.85) + 0.1);
}

const CHARMS = {
  steal(pen, { color, size, sway }) {
    for (const side of [-1, 1]) {
      const front = 1.2 + sway * 0.12, across = side * 0.85;
      for (const finger of [-0.3, 0, 0.3]) pen.limb([front, across + finger * 0.5, 0.95], [front + 0.5 * size, across + finger * size - side * 0.12, 1.25], 0.17, color);
      pen.ball(front, across, 0.9, 0.23 * size, color, null, pen.near(front + 0.3, across) + 0.1);
    }
  },
  bind(pen, { color, shade, size }) {
    for (const up of [0.72, 1.12]) pen.add(0.75, () => {
      const [x, y] = pen.at(0, 0, up), wide = 0.96 - up * 0.26;
      pen.ctx.beginPath();
      pen.ctx.ellipse(x, y, wide, wide * TILT, 0, 0.15, Math.PI - 0.15);
      pen.rope(0.18 * size, color);
    });
    for (const side of [-0.35, 0.35]) pen.curve([0.7, side, 0.9], [1.2, side * 1.5, 0.7], [1.15, side * 2, 0.1], 0.17 * size, shade);
  },
  tide(pen, { color, size, time, body }) {
    const turn = (body.phase ?? time / 5.5) * TAU;
    for (const [way, isFull] of [[0, true], [Math.PI, false]]) {
      const x = Math.cos(turn + way) * 1.55, y = Math.sin(turn + way) * 1.55;
      pen.add(y, () => {
        const { ctx } = pen, cx = x, cy = y * TILT - 1.25;
        ctx.beginPath();
        if (isFull) ctx.arc(cx, cy, 0.3 * size, 0, TAU);
        else {
          ctx.arc(cx, cy, 0.34 * size, 0.9, TAU - 0.9);
          ctx.arc(cx + 0.17 * size, cy, 0.27 * size, TAU - 1.35, 1.35, true);
        }
        ctx.closePath();
        pen.fill(isFull ? color : "#f7f1e2");
      });
    }
  },
  store(pen, { color, size, body }) {
    const isFull = body.marked?.size > 0;
    for (const side of [-2, -1, 0, 1, 2]) pen.ball(0.62 - Math.abs(side) * 0.16, side * 0.32, 1.32 - (2 - Math.abs(side)) * 0.13, 0.2 * size, isFull ? TONES.power : color, null, pen.near(0.62, side * 0.32) + 0.5);
  },
  place(pen, { color, shade, size }) {
    for (const side of [-0.5, 0, 0.5]) {
      pen.limb([-0.7, side * 0.7, 0.9], [-0.95, side * 1.8 * size, 2.35 * size], 0.17, shade);
      pen.ball(-0.95, side * 1.8 * size, 2.35 * size, 0.2 * size, color, null, pen.near(-0.95, side) + 0.05);
    }
  },
  spread(pen, { color, size, time }) {
    for (let i = 0; i < 6; i++) {
      const turn = time * 1.1 + i * 0.5, r = 1.2 + i * 0.09;
      const x = Math.cos(turn) * r, y = Math.sin(turn) * r;
      pen.add(y, () => {
        pen.ctx.beginPath();
        pen.ctx.arc(x, y * TILT - 0.7 - i * 0.16, (0.08 + i * 0.03) * size, 0, TAU);
        pen.fill(color);
      });
    }
  },
  distance(pen, { color, shade, size }) {
    pen.limb([-0.6, 0, 0.75], [-2.05 * size, 0, 0.55], 0.12, shade);
    for (const [back, r] of [[0.95, 0.14], [1.4, 0.2], [2.05, 0.31]]) pen.ball(-back * size, 0, 0.75 - back * 0.1, r * size, color, null, pen.near(-back, 0) + 0.05);
  },
  contrast(pen, { color, size }) {
    for (const [side, tone, light] of [[-1, "#f7f1e2", "#ffffff"], [1, "#352b3c", color]]) {
      pen.ball(-0.05, side * 0.95, 1.5, 0.44 * size, tone, null, pen.near(0, side * 0.95) + 0.4);
      pen.ball(-0.05, side * 0.95, 1.5, 0.19 * size, light, null, pen.near(0, side * 0.95) + 0.41);
    }
  },
  orbit(pen, { color, shade, size, time }) {
    for (const [from, to, depth] of [[Math.PI, TAU, -1.4], [0, Math.PI, 1.4]]) pen.add(depth, () => {
      const [x, y] = pen.at(0, 0, 1.05);
      pen.ctx.beginPath();
      pen.ctx.ellipse(x, y, 1.35 * size, 0.55 * size, -0.35, from, to);
      pen.rope(0.1, shade);
    });
    for (const i of [0, 1, 2]) {
      const turn = time * 1.6 + (i * TAU) / 3, dx = Math.cos(turn) * 1.35 * size, dy = Math.sin(turn) * 0.55 * size;
      pen.add(Math.sin(turn) * 1.5, () => {
        const [x, y] = pen.at(0, 0, 1.05);
        pen.ctx.beginPath();
        pen.ctx.arc(x + dx * Math.cos(-0.35) - dy * Math.sin(-0.35), y + dx * Math.sin(-0.35) + dy * Math.cos(-0.35), 0.21 * size, 0, TAU);
        pen.fill(color);
      });
    }
  },
  stride(pen, { color, shade, size }) {
    for (const [back, side] of [[1.15, -0.36], [1.6, 0.36], [2.1, -0.36]]) pen.add(-3, () => {
      const [x, y] = pen.at(-back * size, side, 0);
      pen.ctx.beginPath();
      pen.ctx.ellipse(x, y, 0.27 * size, 0.18 * size, 0, 0, TAU);
      pen.fill(side > 0 ? shade : color);
    });
    for (const side of [-1, 1]) pen.plate([[-0.3, side * 0.62, 1.1], [-0.95 * size, side * 1.05, 1.35], [-0.75 * size, side * 0.8, 0.8]], color);
  },
};

function plainCharms(pen, { color, size, time, id }) {
  const random = chance(id), many = 2 + Math.floor(random() * 4), sides = 3 + Math.floor(random() * 4), up = 0.6 + random(), way = random() > 0.5 ? 1 : -1;
  for (let i = 0; i < many; i++) {
    const turn = time * 0.9 * way + (i * TAU) / many, x = Math.cos(turn) * 1.45, y = Math.sin(turn) * 1.45;
    pen.add(y, () => {
      polygon(pen.ctx, Array.from({ length: sides }, (_, n) => [x + Math.cos((n * TAU) / sides + turn) * 0.26 * size, y * TILT - up + Math.sin((n * TAU) / sides + turn) * 0.26 * size]));
      pen.fill(color);
    });
  }
}

const FLAGS = {
  none: null,
  struck: star(6, 0.42, 0.17),
  fallen: [[-0.17, -0.42], [0.17, -0.42], [0.17, 0], [0.42, 0], [0, 0.46], [-0.42, 0], [-0.17, 0]],
  impact: star(4, 0.48, 0.15, Math.PI / 4),
  ally: [[0, 0.42], [-0.42, -0.02], [-0.36, -0.34], [-0.12, -0.38], [0, -0.2], [0.12, -0.38], [0.36, -0.34], [0.42, -0.02]],
  dodge: [[0.12, -0.48], [-0.34, 0.06], [-0.04, 0.06], [-0.14, 0.48], [0.34, -0.1], [0.04, -0.1]],
  still: [[-0.36, -0.44], [0.36, -0.44], [0.07, 0], [0.36, 0.44], [-0.36, 0.44], [-0.07, 0]],
  landing: [[-0.44, 0.44], [0.44, 0.44], [0.44, 0.26], [0.08, 0.26], [0.36, -0.08], [0.14, -0.08], [0.14, -0.46], [-0.14, -0.46], [-0.14, -0.08], [-0.36, -0.08], [-0.08, 0.26], [-0.44, 0.26]],
  crowd: star(3, 0.52, 0.12),
};
const plainFlag = (id) => keep(`flag ${id}`, () => {
  const random = chance(id);
  return star(3 + Math.floor(random() * 5), 0.44, 0.14 + random() * 0.24, random() * TAU);
});

function drawFlag(pen, points, isReady, isGrown, tall) {
  const x = -1.3, y = -2.35 * tall, r = isGrown ? 0.74 : 0.56;
  pen.add(-2, () => {
    pen.ctx.beginPath();
    pen.ctx.moveTo(-0.35, -1.1);
    pen.ctx.quadraticCurveTo(x, -1.2, x, y);
    pen.rope(0.14, metalShade(isGrown));
    pen.ctx.beginPath();
    pen.ctx.arc(x, y, r, 0, TAU);
    pen.fill(isGrown ? GOLD_SHADE : "#3a3440");
    polygon(pen.ctx, points.map(([dx, dy]) => [x + dx * r * 1.55, y + dy * r * 1.55]));
    pen.shade(isReady ? TONES.react : "#8b8593");
  });
}

const foot = (pen, side, stride, lift, size, color, tall = 0) => {
  const front = Math.sin(stride + (side > 0 ? 0 : Math.PI)) * 0.42 * lift.speed, up = Math.max(0, Math.cos(stride + (side > 0 ? 0 : Math.PI))) * 0.3 * lift.speed - lift.hang;
  if (tall) pen.limb([0, side * 0.36, 0.95], [front, side * 0.4, up + 0.15], 0.3 * size, color);
  pen.limb([front - 0.05, side * 0.4, up + 0.08], [front + 0.28 * size, side * 0.42, up + 0.08], 0.36 * size, color);
  return { front, up };
};

const BOOTS = {
  rush(pen, { stride, lift, color, size, dye }) {
    for (const side of [-1, 1]) {
      foot(pen, side, stride, lift, 1, color);
      const sway = Math.sin(stride * 0.8 + side) * 0.12;
      pen.plate([[-0.55, side * 0.2, 0.85], [-0.6, side * 0.7, 0.75], [-1.75 * size - lift.speed * 0.5, side * 0.75 + sway, 0.25 + lift.speed * 0.4]], dye.shade, pen.near(-1, side * 0.5) - 0.2);
    }
  },
  leap(pen, { stride, lift, color, size }) {
    for (const side of [-1, 1]) {
      const { front, up } = foot(pen, side, stride, lift, 1.05, color, 1);
      pen.curve([front, side * 0.45, up + 0.15], [front - 1.1 * size, side * 0.75, up + 0.4], [front - 0.2, side * 0.55, up + 0.95], 0.17 * size, color);
    }
    return 0.85;
  },
  charge(pen, { stride, lift, color, shade, size }) {
    for (const side of [-1, 1]) foot(pen, side, stride, lift, 1.05, shade);
    pen.plate([[0.8, -0.85 * size, 0.25], [1.25 * size, 0, 0.05], [0.8, 0.85 * size, 0.25], [0.75, 0.8 * size, 0.7 * size], [1.15 * size, 0, 0.6 * size], [0.75, -0.8 * size, 0.7 * size]], color, pen.near(1.1, 0) + 0.3);
  },
  reel(pen, { stride, lift, color, shade, size }) {
    for (const side of [-1, 1]) foot(pen, side, stride, lift, 0.95, shade);
    pen.add(pen.near(-0.1, -0.9) + 0.4, () => {
      const [x, y] = pen.at(0, -0.92, 0.75);
      for (const r of [0.44, 0.22]) {
        pen.ctx.beginPath();
        pen.ctx.arc(x, y, r * size, 0, TAU);
        pen.rope(0.18 * size, "#e8d3a0");
      }
      pen.ctx.beginPath();
      pen.ctx.arc(x + 0.35 * size, y + 0.62 * size, 0.24 * size, -1.6, 2.2);
      pen.rope(0.17 * size, color);
    });
  },
  kick(pen, { stride, lift, color, shade, size }) {
    for (const side of [-1, 1]) {
      const { front, up } = foot(pen, side, stride, lift, 1.5 * size, color, 1);
      pen.limb([front - 0.2, side * 0.42, up], [front + 0.6 * size, side * 0.42, up], 0.16, shade, pen.near(front, side * 0.42) + 0.2);
    }
    return 0.75;
  },
  dive(pen, { stride, lift, color, shade, size }) {
    for (const side of [-1, 1]) {
      const { front, up } = foot(pen, side, stride, lift, 1, shade);
      for (const i of [-1, 0, 1]) pen.limb([front + 0.2, side * 0.45, up + 0.1], [front + 0.8 * size, side * 0.45 + i * 0.24 * size, up + 0.02], 0.13, color, pen.near(front + 0.4, side * 0.45) + 0.2);
    }
  },
  whirl(pen, { stride, lift, color, size, dye, time }) {
    for (const side of [-1, 1]) foot(pen, side, stride, lift, 1, color);
    for (let i = 0; i < 5; i++) {
      const turn = time * 1.4 + (i * TAU) / 5, x = Math.cos(turn), y = Math.sin(turn), tip = turn - 0.75;
      pen.add(y - 0.1, () => {
        polygon(pen.ctx, [[x * 0.85, y * 0.85 * TILT - 0.55], [Math.cos(turn - 0.4) * 1.1, Math.sin(turn - 0.4) * 1.1 * TILT - 0.5], [Math.cos(tip) * 1.5 * size, Math.sin(tip) * 1.5 * size * TILT - 0.25]]);
        pen.fill(i % 2 ? color : dye.shade);
      });
    }
  },
  ricochet(pen, { stride, lift, color, shade, size }) {
    for (const side of [-1, 1]) {
      const { front, up } = foot(pen, side, stride, lift, 0.9, shade, 1);
      pen.add(pen.near(front, side * 0.5) + 0.25, () => {
        const [x, y] = pen.at(front + 0.05, side * 0.55, up + 0.3);
        polygon(pen.ctx, star(6, 0.46 * size, 0.27 * size, stride).map(([dx, dy]) => [x + dx, y + dy]));
        pen.fill(color);
      });
    }
    return 0.62;
  },
};

function plainBoots(pen, { stride, lift, color, shade, size, id }) {
  const random = chance(id), wide = 0.9 + random() * 0.6, tall = random() > 0.5 ? 1 : 0, points = 1 + Math.floor(random() * 3), long = 0.5 + random() * 0.6;
  for (const side of [-1, 1]) {
    const { front, up } = foot(pen, side, stride, lift, wide, color, tall);
    for (let i = 0; i < points; i++) pen.limb([front - 0.1, side * 0.45, up + 0.15 + i * 0.2], [front - long * size, side * (0.6 + i * 0.1), up + 0.3 + i * 0.28], 0.14, shade);
  }
}

function drawNimbus(pen, rank, tall, time) {
  if (rank < 4) return;
  const isFull = rank >= GROWTH.full;
  pen.mark(-3, (ctx) => {
    const [x, y] = pen.at(-0.2, 0, 2.05 * tall), r = isFull ? 1.35 : rank >= 5 ? 1.12 : 0.95;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = INK;
    ctx.lineWidth = isFull ? 0.36 : 0.26;
    ctx.stroke();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = isFull ? 0.2 : 0.11;
    ctx.stroke();
    if (rank < 5) return;
    const rays = isFull ? 16 : 8, turn = isCalm() ? 0 : time * 0.25;
    ctx.beginPath();
    for (let i = 0; i < rays; i++) {
      const angle = turn + (i * TAU) / rays, long = isFull ? (i % 2 ? 0.3 : 0.56) : 0.24;
      ctx.moveTo(x + Math.cos(angle) * (r + 0.16), y + Math.sin(angle) * (r + 0.16));
      ctx.lineTo(x + Math.cos(angle) * (r + 0.16 + long), y + Math.sin(angle) * (r + 0.16 + long));
    }
    ctx.lineWidth = 0.3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 0.15;
    ctx.strokeStyle = GOLD;
    ctx.stroke();
  });
}

function carveHero(pen, world, hero, dye, moves) {
  const { power } = hero, rank = rankFor(world, hero), share = clamp((rank - 1) / (GROWTH.full - 1), 0, 1);
  const tall = 1 + share * 0.32, wide = 1 + share * 0.2, time = isCalm() ? 0 : world.time;
  const grew = (part) => hasGrown(rank, part), size = (part) => (grew(part) ? 1.32 : 1);
  const tones = (part) => ({ color: metal(grew(part)), shade: metalShade(grew(part)), size: size(part) });
  const lift = { speed: moves.speed, hang: hero.z > 8 ? 0.22 + Math.sin(time * 9) * 0.06 : 0 };
  const boots = BOOTS[power.movementId] ?? plainBoots;
  const hemUp = boots(pen, { stride: hero.z > 8 ? time * 5 : moves.stride, lift, dye, time, id: power.movementId, ...tones("movement") }) ?? 0.32;

  const drift = -0.34 * moves.speed, hem = rank >= 3 ? 0.98 : 0.9;
  pen.bell([hem * wide, hemUp], [0.52 * wide, 1.52 * tall], dye.shade, null, { drift, depth: -0.01 });
  pen.bell([hem * wide * 0.98, hemUp + 0.2], [0.52 * wide, 1.53 * tall], dye.cloak, null, { drift });
  if (rank >= 3) pen.mark(0.02, (ctx) => {
    const [x, y] = pen.at(drift, 0, hemUp + 0.22);
    ctx.beginPath();
    ctx.ellipse(x, y, hem * wide * 0.88, hem * wide * 0.88 * TILT, 0, 0.1, Math.PI - 0.1);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 0.12;
    ctx.stroke();
  });
  if (pen.near(1, 0) > -0.25) pen.plate([[0.42, -0.24, 1.5 * tall], [0.86 + drift, -0.36, hemUp + 0.02], [0.86 + drift, 0.36, hemUp + 0.02], [0.42, 0.24, 1.5 * tall]], STONE_SHADE, 0.3);
  if (pen.near(1, 0) < 0.3) pen.add(0.4, () => {
    const { ctx } = pen, [x, y] = pen.at(-0.62 + drift * 0.5, 0, 0.95 * tall);
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    SIGNS[dye.sign](ctx, 0.34);
    ctx.closePath();
    pen.shade(dye.shade);
    ctx.restore();
  });
  for (const side of [-1, 1]) {
    if (rank >= 2) pen.ball(0, side * 0.62 * wide, 1.4 * tall, 0.3 + share * 0.12, dye.shade, dye.cloak, pen.near(0, side * 0.7) + 0.2);
    pen.ball(0.42, side * 0.72 * wide, 0.98, 0.21, STONE);
  }

  const head = 2 * tall;
  pen.ball(-0.12, 0, head, 0.62, dye.shade, dye.cloak, -pen.forward.y * 0.4 + 0.6);
  pen.ball(0.14, 0, head - 0.02, 0.53, STONE, "#fbf5e6", pen.forward.y * 0.4 + 0.6);
  const level = hero.dials[hero.law]?.level ?? 0;
  if (pen.forward.y > -0.45) {
    pen.eyes(0.5, head + 0.1, 0.25, 0.12, Math.abs(level) > 0.4 ? (level > 0 ? "#c4500a" : "#0a6fb0") : INK);
    pen.mark(9, (ctx) => line(ctx, STONE_SHADE, 0.1, pen.at(0.56, 0, head + 0.36), pen.at(0.66, 0, head - 0.06)));
  }

  const crown = tones("law");
  (CROWNS[power.lawId] ?? plainCrown)(pen, head + 0.52, crown.size, crown.color, crown.shade, power.lawId);
  const tool = tones("shape");
  (TOOLS[power.shapeId] ?? plainTool)(pen, moves.swing, tool.size, tool.color, tool.shade, power.shapeId);
  (CHARMS[power.bendId] ?? plainCharms)(pen, { ...tones("bend"), time, body: hero, sway: Math.sin(time * 3), id: power.bendId });
  const flag = power.reactionId in FLAGS ? FLAGS[power.reactionId] : plainFlag(power.reactionId);
  if (flag) drawFlag(pen, flag, world.time >= (hero.ready.reaction ?? 0), grew("reaction"), tall);
  else if (grew("reaction")) for (const side of [-1, 1]) pen.ball(0.42, side * 0.72 * wide, 0.98, 0.29, GOLD);
  drawNimbus(pen, rank, tall, world.time);
}

const heightOf = (hero, rank) => hero.r * (2.9 + clamp((rank - 1) / (GROWTH.full - 1), 0, 1) * 0.9);
