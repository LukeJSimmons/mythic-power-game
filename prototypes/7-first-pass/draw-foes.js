const BONE = "#efe0bf", SLIP = "#2b1c22";
const CLAY = {
  hound: ["#b4533a", "#d27a55", "#7a3226"], archer: ["#c08a3a", "#dfb064", "#7d5520"], brute: ["#8a4a63", "#b06e86", "#572b3e"], ram: ["#7d5140", "#a5745d", "#4b2c22"],
  shield: ["#8c5b36", "#b3804f", "#573518"], hurler: ["#a0623f", "#c88a62", "#673a22"], drummer: ["#a8425a", "#cc6f80", "#6b2336"], burrower: ["#6f5a52", "#96807a", "#43342f"],
  digger: ["#5f4b4a", "#87706c", "#382a2b"], giant: ["#6d6a5e", "#949079", "#403e38"], den: ["#6e4a3a", "#93674f", "#432a22"],
};
const clayOf = (kind) => CLAY[kind] ?? keep(`clay ${kind}`, () => {
  const hue = Math.floor(chance(kind)() * 70) - 25;
  return [`hsl(${hue} 34% 42%)`, `hsl(${hue} 38% 58%)`, `hsl(${hue} 36% 26%)`];
});

function strideLegs(pen, moves, spots, wide, high, color, reach = 0.4) {
  spots.forEach(([front, side], i) => {
    const step = Math.sin(moves.stride + (i % 2) * Math.PI) * reach * moves.speed + (moves.isAloft ? Math.sin(moves.time * 22 + i * 2) * 0.35 : 0);
    pen.limb([front, side * 0.8, high], [front + step, side, 0.1], wide, color, pen.near(front, side) - 0.2);
  });
}

function boneMask(pen, front, up, wide, tall, eye, depth = 8) {
  if (pen.near(front, 0) < -0.15) return;
  pen.mark(depth, (ctx) => {
    polygon(ctx, [[front, -wide, up + tall], [front + 0.05, 0, up + tall * 1.15], [front, wide, up + tall], [front + 0.05, wide * 0.55, up - tall * 0.7], [front + 0.08, 0, up - tall], [front + 0.05, -wide * 0.55, up - tall * 0.7]].map((point) => pen.at(...point)));
    ctx.fillStyle = BONE;
    ctx.fill();
    ctx.lineWidth = pen.line * 0.7;
    ctx.strokeStyle = INK;
    ctx.stroke();
  });
  pen.eyes(front + 0.06, up + tall * 0.2, wide * 0.5, wide * 0.24, eye, depth + 1);
}

const EYE = (moves) => (moves.ready > 0 ? DANGER : INK);

const CARVED = {
  hound(pen, foe, moves, [main, light, dark]) {
    const crouch = moves.ready * 0.28, leap = moves.isLunging ? 0.35 : 0;
    strideLegs(pen, moves, [[0.55, -0.42], [0.55, 0.42], [-0.7, 0.42], [-0.7, -0.42]], 0.24, 0.65 - crouch, dark, leap ? 0.8 : 0.5);
    pen.curve([-0.85, 0, 0.9 - crouch], [-1.35, 0.1, 1.1], [-1.6 - leap, Math.sin(moves.time * 9) * 0.25, 1.5 - leap], 0.2, dark);
    pen.limb([-0.68, 0, 0.82 - crouch * 0.4], [0.42, 0, 0.88 - crouch], 0.86, main, 0);
    pen.mark(0.1, () => line(pen.ctx, light, 0.24, pen.at(-0.62, 0, 1.12 - crouch * 0.4), pen.at(0.35, 0, 1.18 - crouch)));
    for (const front of [-0.5, -0.15, 0.2]) pen.mark(0.12, () => line(pen.ctx, BONE, 0.1, pen.at(front, -0.3, 1.05 - crouch * 0.7), pen.at(front, 0.3, 1.05 - crouch * 0.7)));
    const head = [0.98 + leap * 0.5, 0, 1.12 - crouch * 1.4];
    for (const side of [-1, 1]) pen.plate([[head[0] - 0.05, side * 0.12, head[2] + 0.2], [head[0] - 0.3, side * 0.42, head[2] + 0.82], [head[0] - 0.12, side * 0.44, head[2] + 0.12]], dark, pen.near(0.85, side * 0.3) - 0.1);
    pen.ball(...head, 0.44, main, light);
    const jaw = moves.ready * 0.22 + leap * 0.5;
    pen.limb([head[0] + 0.25, 0, head[2] - 0.05 - jaw], [head[0] + 0.62, 0, head[2] - 0.18 - jaw], 0.24, dark, pen.near(1.35, 0) + 0.02);
    pen.limb([head[0] + 0.2, 0, head[2] + 0.02], [head[0] + 0.74, 0, head[2] - 0.05], 0.36, BONE, pen.near(1.4, 0) + 0.05);
    pen.eyes(head[0] + 0.3, head[2] + 0.18, 0.2, 0.1, moves.ready > 0 ? DANGER : INK, pen.near(1.4, 0) + 0.2);
  },

  archer(pen, foe, moves, [main, light, dark]) {
    strideLegs(pen, moves, [[0, -0.32], [0, 0.32]], 0.26, 0.5, dark);
    pen.bell([0.72, 0.3], [0.34, 1.65], main, light, { drift: -0.2 * moves.speed });
    pen.ball(0.02, 0, 1.95, 0.46, dark, main, 0.5);
    pen.plate([[-0.1, -0.34, 2.2], [-0.95, 0, 2.75], [-0.1, 0.34, 2.2]], dark, 0.45 - pen.near(0.4, 0));
    boneMask(pen, 0.36, 1.92, 0.3, 0.32, EYE(moves));
    const draw = moves.ready * 0.75, hold = [0.95, 0.1, 1.2];
    pen.add(pen.near(1, 0) + 0.3, () => {
      const { ctx } = pen, top = pen.at(0.62, -1.15, 1.25), low = pen.at(0.62, 1.15, 1.15), grip = pen.at(1.45, 0, 1.2), nock = pen.at(0.62 - draw, 0, 1.2);
      ctx.beginPath();
      ctx.moveTo(...top);
      ctx.quadraticCurveTo(...grip, ...low);
      pen.rope(0.2, BRONZE);
      if (pen.isRim) return;
      line(ctx, BONE, 0.07, top, nock);
      line(ctx, BONE, 0.07, low, nock);
      if (moves.ready) line(ctx, TONES.foe, 0.14, nock, pen.at(1.5, 0, 1.2));
    });
    pen.ball(...hold, 0.2, light);
  },

  brute(pen, foe, moves, [main, light, dark]) {
    const lift = moves.ready;
    strideLegs(pen, moves, [[0, -0.42], [0, 0.42]], 0.46, 0.5, dark, 0.3);
    pen.bell([0.78, 0.3], [0.84, 1.35], main, light);
    pen.mark(0.3, (ctx) => {
      if (pen.forward.y < -0.2) return;
      for (const up of [0.7, 1]) line(ctx, BONE, 0.09, pen.at(0.74, -0.34, up), pen.at(0.74, 0.34, up));
    });
    for (const side of [-1, 1]) {
      const fist = [0.35 + lift * 0.1, side * (1.12 - lift * 0.5), 0.55 + lift * 2.05];
      pen.curve([0, side * 0.85, 1.4], [0.1, side * 1.3, 1 + lift], fist, 0.36, dark, pen.near(0, side * 0.95));
      pen.ball(0, side * 0.82, 1.42, 0.44, main, light, pen.near(0, side * 0.82) + 0.05);
      pen.ball(...fist, 0.4 + lift * 0.1, dark, main, lift > 0.3 ? 3 : pen.near(fist[0], fist[1]) + 0.1);
    }
    pen.ball(0.34, 0, 1.72, 0.36, dark, null, 0.8 + pen.near(0.34, 0));
    boneMask(pen, 0.6, 1.72, 0.27, 0.27, EYE(moves), 2.2);
    for (const side of [-1, 1]) if (pen.forward.y > -0.3) pen.limb([0.62, side * 0.2, 1.52], [0.78, side * 0.34, 1.84], 0.12, BONE, 2.3);
  },

  ram(pen, foe, moves, [main, light, dark]) {
    const isLow = foe.mood === "aim" || foe.mood === "charge", dip = isLow ? 0.4 : 0;
    strideLegs(pen, moves, [[0.6, -0.5], [0.6, 0.5], [-0.75, 0.5], [-0.75, -0.5]], 0.3, 0.7, dark, 0.45);
    pen.limb([-0.62, 0, 1.02], [0.4, 0, 1.1 - dip * 0.3], 1.3, main, 0);
    for (const [front, side, up] of [[-0.95, 0.2, 1.3], [-0.6, -0.4, 1.45], [-0.6, 0.4, 1.4], [-0.2, 0, 1.6], [0.15, -0.42, 1.5], [0.15, 0.42, 1.45], [0.45, 0, 1.6 - dip * 0.4]])
      pen.ball(front, side, up, 0.3, light, null, 0.1 + pen.near(front, side) * 0.2);
    if (foe.phase > 0) pen.mark(0.5, (ctx) => {
      for (const side of [-0.45, 0.45].slice(0, foe.phase)) {
        ctx.beginPath();
        for (const [front, across, up] of [[-0.9, 0.1, 1.2], [-0.5, -0.05, 1.45], [-0.3, 0.14, 1.3], [0.1, -0.02, 1.5]]) ctx.lineTo(...pen.at(front, side + across, up));
        ctx.lineWidth = 0.13;
        ctx.strokeStyle = DANGER;
        ctx.stroke();
      }
    });
    const head = [1.05, 0, 1.25 - dip * 1.3];
    pen.ball(...head, 0.44, dark, main, pen.near(1.05, 0) + 0.2);
    pen.limb([head[0] + 0.15, 0, head[2]], [head[0] + 0.5, 0, head[2] - 0.28], 0.44, BONE, pen.near(1.4, 0) + 0.25);
    pen.eyes(head[0] + 0.32, head[2] + 0.08, 0.24, 0.09, isLow ? DANGER : INK, pen.near(1.4, 0) + 0.5);
    for (const side of [-1, 1]) {
      pen.curve([head[0] - 0.1, side * 0.3, head[2] + 0.3], [head[0] - 0.85, side * 1.15, head[2] + 0.65], [head[0] - 0.05, side * 1.12, head[2] - 0.05], 0.34, BONE, pen.near(0.9, side * 0.8) + 0.3);
      pen.curve([head[0] - 0.05, side * 1.12, head[2] - 0.05], [head[0] + 0.45, side * 1.15, head[2] - 0.3], [head[0] + 0.72, side * 0.78, head[2] + 0.1], 0.25, BONE, pen.near(1, side * 0.8) + 0.31);
    }
  },

  shield(pen, foe, moves, [main, light, dark]) {
    strideLegs(pen, moves, [[-0.1, -0.32], [-0.1, 0.32]], 0.32, 0.5, dark, 0.3);
    pen.bell([0.68, 0.3], [0.46, 1.4], main, light, { front: -0.2 });
    pen.ball(-0.15, 0, 1.75, 0.4, dark, main, 0.2);
    boneMask(pen, 0.2, 1.8, 0.24, 0.22, EYE(moves), pen.near(0.2, 0) + 0.3);
    if (foe.mood === "open") {
      pen.plate([[0.5, 0.75, 0.05], [0.95, 1.35, 0.05], [0.8, 1.55, 0.95], [0.3, 1.3, 1.25], [0.15, 0.85, 0.9]], BONE, pen.near(0.5, 1.1) + 0.2);
      return pen.limb([0, -0.6, 1.2], [0.6, -0.8, 0.8 + moves.ready], 0.26, dark);
    }
    const front = 0.85 + moves.ready * -0.35 + (moves.isLunging ? 0.4 : 0), rim = [[-1.05, 0.15], [-1.12, 1.35], [-0.6, 1.8], [0, 1.95], [0.6, 1.8], [1.12, 1.35], [1.05, 0.15]];
    const depth = pen.near(front, 0) + (pen.forward.y >= 0 ? 0.6 : -0.6);
    pen.plate(rim.map(([side, up]) => [front - 0.18, side, up]), dark, depth - 0.01 * Math.sign(pen.forward.y || 1));
    pen.plate(rim.map(([side, up]) => [front, side, up]), pen.forward.y >= -0.05 ? BONE : dark, depth);
    if (pen.forward.y >= -0.05) pen.mark(depth + 0.01, (ctx) => {
      ctx.lineWidth = 0.16;
      ctx.strokeStyle = moves.ready ? DANGER : main;
      ctx.beginPath();
      for (const [side, up] of [[-0.7, 1], [0, 1.42], [0.7, 1], [0, 0.6]]) ctx.lineTo(...pen.at(front, side, up));
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(...pen.at(front, 0, 1), 0.2, 0, TAU);
      ctx.fillStyle = moves.ready ? DANGER : SLIP;
      ctx.fill();
    });
  },

  hurler(pen, foe, moves, [main, light, dark]) {
    const back = moves.ready;
    strideLegs(pen, moves, [[0, -0.36], [0, 0.36]], 0.32, 0.5, dark, 0.3);
    pen.bell([0.7, 0.3], [0.56, 1.4], main, light);
    pen.ball(0.15, -0.12, 1.78, 0.38, dark, main, 0.4);
    boneMask(pen, 0.46, 1.76, 0.25, 0.25, EYE(moves));
    pen.limb([0, -0.6, 1.25], [0.45, -0.75, 0.75], 0.24, dark);
    const hand = [0.25 - back * 0.95, 0.95, 1.7 + back * 0.9];
    pen.curve([0, 0.55, 1.3], [-0.25, 1.35, 1.2], hand, 0.46, dark, pen.near(0, 0.9) + 0.1);
    pen.ball(...hand, 0.34, main, light, pen.near(0, 0.95) + 0.2);
    if (moves.ready || !moves.isResting) pen.ball(hand[0], hand[1], hand[2] + 0.55, 0.52, "#7c7a78", "#a6a39c", pen.near(0, 0.95) + 0.3);
  },

  drummer(pen, foe, moves, [main, light, dark]) {
    const beat = Math.sin(moves.time * 11);
    strideLegs(pen, moves, [[0, -0.34], [0, 0.34]], 0.28, 0.5, dark, 0.3);
    pen.bell([0.74, 0.3], [0.42, 1.45], main, light);
    pen.limb([-0.5, 0, 0.8], [-0.6, 0, 3.05], 0.14, BRONZE_SHADE, pen.near(-0.6, 0) - 0.2);
    pen.plate([[-0.6, 0, 3.1], [-0.6, 0.95, 2.95], [-0.62, 0.7, 2.55], [-0.6, 0.95, 2.15], [-0.6, 0, 2.05]], BONE, pen.near(-0.6, 0) - 0.15);
    pen.ball(0, 0, 1.8, 0.4, dark, main, 0.4);
    boneMask(pen, 0.32, 1.78, 0.26, 0.26, EYE(moves));
    pen.add(pen.near(0.95, 0) + 0.2, () => {
      const [x, y] = pen.at(0.95, 0, 0.95), { ctx } = pen;
      polygon(ctx, [[x - 0.68, y], [x + 0.68, y], [x + 0.5, y + 0.62], [x - 0.5, y + 0.62]]);
      pen.fill(BRONZE);
      ctx.beginPath();
      ctx.ellipse(x, y, 0.68, 0.36, 0, 0, TAU);
      pen.fill(BONE);
      ctx.beginPath();
      ctx.ellipse(x, y, 0.3, 0.16, 0, 0, TAU);
      pen.shade(main);
    });
    for (const side of [-1, 1]) pen.limb([0.3, side * 0.7, 1.25], [0.85, side * 0.32, 1.3 + side * beat * 0.4], 0.15, BONE, pen.near(0.95, side * 0.3) + 0.4);
  },

  burrower(pen, foe, moves, [main, light, dark]) {
    pen.limb([-0.55, 0, 0.55], [0.35, 0, 0.6], 1.05, main, 0);
    pen.mark(0.1, () => line(pen.ctx, light, 0.3, pen.at(-0.5, 0, 0.95), pen.at(0.25, 0, 1)));
    for (const side of [-1, 1]) for (const i of [-1, 0, 1]) pen.limb([0.62, side * 0.7, 0.35], [1.12 + moves.ready * 0.2, side * (0.72 + i * 0.22), 0.2 + moves.ready * 0.9], 0.16, BONE, pen.near(0.9, side * 0.75) + 0.1);
    pen.ball(0.85, 0, 0.62, 0.4, dark, main);
    pen.add(pen.near(1.25, 0) + 0.1, () => {
      const [x, y] = pen.at(1.2, 0, 0.6);
      polygon(pen.ctx, star(8, 0.36, 0.17).map(([dx, dy]) => [x + dx, y + dy]));
      pen.fill(moves.ready ? DANGER : "#d99a90");
    });
  },

  digger(pen, foe, moves, colors) {
    const [main, light, dark] = colors;
    pen.limb([-0.7, 0, 0.8], [0.3, 0, 0.9], 1.4, main, 0);
    for (const [front, side, up] of [[-0.8, 0, 2.1], [-0.35, -0.35, 2.2], [-0.35, 0.35, 2.15], [0.1, 0, 2.3]])
      pen.plate([[front - 0.2, side - 0.22, 1.25], [front - 0.3, side, up], [front + 0.2, side + 0.22, 1.25]], "#7fae8d", 0.2 + pen.near(front, side) * 0.2);
    pen.mark(0.05, () => line(pen.ctx, light, 0.3, pen.at(-0.6, -0.3, 1.25), pen.at(0.25, -0.3, 1.35)));
    for (const side of [-1, 1]) {
      const raise = moves.ready * 1.1;
      pen.limb([0.3, side * 0.75, 0.75], [0.9, side * 1.05, 0.5 + raise], 0.46, dark, pen.near(0.6, side) + 0.05);
      for (const i of [-1, 0, 1]) pen.limb([0.95, side * (1.05 + i * 0.18), 0.5 + raise], [1.5, side * (1 + i * 0.26), 0.15 + raise * 1.1], 0.17, BONE, pen.near(1.2, side) + 0.1);
    }
    pen.ball(0.95, 0, 0.95, 0.5, dark, main);
    pen.add(pen.near(1.45, 0) + 0.2, () => {
      const [x, y] = pen.at(1.42, 0, 0.9);
      polygon(pen.ctx, star(10, 0.46, 0.2).map(([dx, dy]) => [x + dx, y + dy]));
      pen.fill(moves.ready ? DANGER : "#d99a90");
    });
    pen.eyes(1.25, 1.28, 0.28, 0.07, BONE, pen.near(1.45, 0) + 0.3);
  },

  giant(pen, foe, moves, [main, light, dark]) {
    const lift = moves.ready, throws = /throw|hurl|lob|lift|boulder/i.test(foe.mood ?? foe.plan ?? "");
    for (const side of [-1, 1]) {
      const step = Math.sin(moves.stride + (side > 0 ? 0 : Math.PI)) * 0.3 * moves.speed, up = side > 0 && !throws ? lift * 0.75 : 0;
      pen.limb([0, side * 0.42, 0.9], [step + up * 0.4, side * 0.46, 0.18 + up], 0.56, dark, pen.near(step, side * 0.42));
      pen.limb([step + up * 0.4, side * 0.46, 0.12 + up], [step + 0.3 + up * 0.4, side * 0.46, 0.12 + up], 0.46, main, pen.near(step, side * 0.42) + 0.05);
    }
    pen.bell([0.72, 0.75], [0.92, 1.75], main, light, { depth: 0.2 });
    pen.bell([0.74, 0.72], [0.74, 0.98], "#5d6b45", null, { depth: 0.22 });
    for (const [front, side, up, r] of [[-0.3, -0.5, 2, 0.34], [-0.4, 0.3, 2.05, 0.38], [0.1, 0, 2.05, 0.3]]) pen.ball(front, side, up, r, "#66774a", "#83955f", 0.3 + pen.near(front, side) * 0.1);
    for (const side of [-1, 1]) {
      const raised = throws ? lift : 0, fist = [0.45, side * (1.15 - raised * 0.55), 0.7 + raised * 2.2];
      pen.curve([0, side * 0.9, 1.75], [0.1, side * 1.4, 1.2 + raised], fist, 0.4, dark, pen.near(0.1, side));
      pen.ball(0, side * 0.86, 1.75, 0.4, main, light, pen.near(0, side * 0.86) + 0.1);
      pen.ball(...fist, 0.38, main, light, raised > 0.3 ? 3 : pen.near(0.4, side) + 0.15);
    }
    if (throws && lift) pen.ball(0.4, 0, 3.4, 0.75, "#7c7a78", "#a6a39c", 3.1);
    pen.ball(0.38, 0, 2.05, 0.4, dark, main, 0.9 + pen.near(0.4, 0));
    boneMask(pen, 0.68, 2.05, 0.32, 0.32, EYE(moves), 2.6);
  },
  den(pen, foe, moves, [main, light, dark]) {
    const beat = 1 + Math.sin(moves.time * 3) * 0.03;
    for (const [front, side, up, r] of [[-0.55, 0.1, 0.5, 0.62], [-0.05, -0.6, 0.42, 0.55], [-0.05, 0.62, 0.42, 0.55], [-0.1, 0, 0.95, 0.6]]) pen.ball(front, side, up, r * beat, main, light);
    pen.add(3, () => {
      pen.ctx.beginPath();
      pen.ctx.ellipse(0, -0.42, 0.44, 0.5, 0, 0, TAU);
      pen.fill(SLIP);
      for (const x of [-0.16, 0.16]) {
        pen.ctx.beginPath();
        pen.ctx.arc(x, -0.5, 0.075, 0, TAU);
        pen.shade(DANGER);
      }
    });
    pen.add(3.1, () => {
      for (const [side, tall] of [[-0.85, 1.35], [-0.5, 1.75], [0.5, 1.75], [0.85, 1.35]]) {
        pen.ctx.beginPath();
        pen.ctx.moveTo(side, 0);
        pen.ctx.quadraticCurveTo(side * 1.4, -tall * 0.6, side * 0.75, -tall * 0.86);
        pen.rope(0.17, BONE);
      }
    });
    pen.mark(3.2, (ctx) => line(ctx, dark, 0.1, [-0.3, -1.2], [0.25, -1.35]));
  },
};

function drawMound(pen, moves) {
  for (const [front, side, r] of [[-0.7, 0.1, 0.34], [-0.2, -0.45, 0.4], [-0.15, 0.45, 0.42], [0.3, 0, 0.55]])
    pen.ball(front, side, 0.12 + Math.abs(Math.sin(moves.time * 8 + front * 5)) * 0.12, r, "#6b5846", "#8c755d");
}

function plainFoe(pen, foe, moves, [main, light, dark]) {
  const random = chance(foe.kind), isTall = random() > 0.5, horns = 1 + Math.floor(random() * 3), high = isTall ? 1.65 : 1.25, wide = isTall ? 0.7 : 0.88, hasArms = random() > 0.35, bend = random() * 1.2 - 0.3;
  strideLegs(pen, moves, [[0, -0.36], [0, 0.36]], 0.32, 0.5, dark);
  pen.bell([wide, 0.3], [wide * 0.62, high], main, light);
  if (hasArms) for (const side of [-1, 1]) {
    pen.limb([0, side * wide * 0.7, high - 0.1], [0.45, side * (wide + 0.2), 0.7 + moves.ready * 1.3], 0.26, dark);
    pen.ball(0.45, side * (wide + 0.2), 0.7 + moves.ready * 1.3, 0.22, main);
  }
  pen.ball(0.05, 0, high + 0.4, 0.45, dark, main, 0.5);
  boneMask(pen, 0.4, high + 0.38, 0.3, 0.32, EYE(moves));
  for (let i = 0; i < horns; i++) for (const side of [-1, 1]) pen.curve([-i * 0.18, side * 0.25, high + 0.7], [-i * 0.18, side * (0.8 + i * 0.12), high + 0.8], [bend - i * 0.2, side * 0.75, high + 1.35 - i * 0.2], 0.17, BONE, pen.near(0, side * 0.5) + 0.6);
  if (foe.isBoss) pen.mark(-2, (ctx) => {
    ctx.beginPath();
    ctx.arc(...pen.at(-0.2, 0, high + 0.4), 1.1, 0, TAU);
    ctx.lineWidth = 0.2;
    ctx.strokeStyle = BONE;
    ctx.stroke();
  });
}

const TALLS = { hound: 1.75, archer: 2.6, brute: 2.35, ram: 2.2, shield: 2.3, hurler: 2.9, drummer: 3.1, burrower: 1.4, digger: 2.2, giant: 2.8, den: 2.1 };
const tallOf = (kind) => TALLS[kind] ?? 2.5;
const isUnder = (body) => Boolean(body.under || body.buried);

const carveFoe = (pen, foe, moves) => (moves.isUnder ? drawMound(pen, moves) : (CARVED[foe.kind] ?? plainFoe)(pen, foe, moves, clayOf(foe.kind)));

const rockStamp = (kind) => stamp(`rock ${kind}`, { left: 1.3 * 20, right: 1.3 * 20, top: 1.5 * 20, bottom: 1.1 * 20 }, (ctx) => {
  ctx.scale(20, 20);
  polygon(ctx, [[-0.95, 0.25], [-0.85, -0.5], [-0.3, -1.1], [0.4, -1.05], [0.95, -0.4], [0.98, 0.3], [0.45, 0.72], [-0.45, 0.72]]);
  ctx.fillStyle = "#77767c";
  ctx.fill();
  polygon(ctx, [[-0.85, -0.5], [-0.3, -1.1], [0.4, -1.05], [0.3, -0.45], [-0.35, -0.3]]);
  ctx.fillStyle = "#b3b0ab";
  ctx.fill();
  polygon(ctx, [[0.3, -0.45], [0.4, -1.05], [0.95, -0.4], [0.98, 0.3], [0.45, 0.72]]);
  ctx.fillStyle = "#57555f";
  ctx.fill();
  polygon(ctx, [[-0.95, 0.25], [-0.85, -0.5], [-0.3, -1.1], [0.4, -1.05], [0.95, -0.4], [0.98, 0.3], [0.45, 0.72], [-0.45, 0.72]]);
  ctx.lineWidth = 0.13;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  for (let turn = 0; turn < 9; turn += 0.3) ctx.lineTo(-0.28 + Math.cos(turn) * turn * 0.035, 0.18 + Math.sin(turn) * turn * 0.032);
  ctx.lineWidth = 0.07;
  ctx.strokeStyle = "#4b4952";
  ctx.stroke();
});

const cartStamp = () => stamp("cart", { left: 34, right: 34, top: 44, bottom: 22 }, (ctx) => {
  for (const x of [-17, 17]) {
    ctx.beginPath();
    ctx.arc(x, 8, 9, 0, TAU);
    ctx.fillStyle = "#3b3238";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, 8, 3, 0, TAU);
    ctx.fillStyle = BRONZE;
    ctx.fill();
  }
  ctx.lineWidth = 3;
  ctx.fillStyle = "#4a4650";
  for (const [x, y, r] of [[-14, -24, 8], [0, -28, 10], [14, -24, 8]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = "#8b8a8a";
    ctx.fill();
    ctx.stroke();
  }
  polygon(ctx, [[-30, -22], [30, -22], [23, 6], [-23, 6]]);
  ctx.fillStyle = "#8a6440";
  ctx.fill();
  ctx.stroke();
  polygon(ctx, [[5, -22], [30, -22], [23, 6], [4, 6]]);
  ctx.fillStyle = "#67482c";
  ctx.fill();
  line(ctx, BRONZE_SHADE, 3, [-27, -10], [27, -10]);
  line(ctx, "#c9a06a", 3, [-30, -22], [30, -22]);
});

function drawThing(ctx, body, time) {
  const scale = body.r / 20, y = topOf(body);
  if (body.turned) oval(ctx, body.x, body.y, body.r + 7, `${TONES.power}30`, TONES.power, 4);
  if (body.kind === "boulder" || body.thrown || body.falling) {
    const roll = isCalm() ? 0 : body.kind === "boulder" ? (memory.notes.get(body.id)?.stride ?? 0) : body.id + time * 5;
    ctx.save();
    ctx.translate(body.x, y - body.r * 0.3);
    ctx.rotate(roll);
    putStamp(ctx, rockStamp("rock"), 0, body.r * 0.18, scale * 1.08);
    return ctx.restore();
  }
  if (/cart|wagon|trolley/.test(body.kind)) return putStamp(ctx, cartStamp(), body.x, y, body.r / 24);
  putStamp(ctx, rockStamp("rock"), body.x, y - body.r * 0.15, scale);
}

function drawShot(ctx, shot, time) {
  const y = topOf(shot), isFlat = shot.owner?.kind === "archer" || !shot.owner;
  if (!isFlat || shot.r > 11) {
    oval(ctx, shot.x, shot.y, shot.r + 5, null, DANGER, 3);
    ctx.save();
    ctx.translate(shot.x, y);
    ctx.rotate(isCalm() ? 0 : time * 6);
    putStamp(ctx, rockStamp("shot"), 0, 0, Math.max(0.4, shot.r / 18));
    ctx.restore();
    return;
  }
  const angle = Math.atan2(shot.vy * TILT, shot.vx), size = shot.r / 6;
  ctx.save();
  ctx.translate(shot.x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  line(ctx, `${DANGER}66`, 9, [-34, 0], [4, 0]);
  line(ctx, INK, 7, [-16, 0], [12, 0]);
  line(ctx, "#ffe9cf", 3.5, [-16, 0], [10, 0]);
  polygon(ctx, [[20, 0], [8, -7], [8, 7]]);
  ctx.fillStyle = DANGER;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
}
