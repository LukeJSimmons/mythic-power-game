const GROUND_DROP = 46, GROUND_PATH = 88;
let groundShapes = null;

const groundSmooth = (points, steps = 10) => {
  const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))], out = [];
  for (let i = 0; i < points.length - 1; i++)
    for (let step = 0; step < steps; step++) {
      const t = step / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  return [...out, at(points.length - 1)];
};
const groundFlat = (points) => (points.length > 60 ? points : groundSmooth(points)).map(([x, y]) => [x, y * PAINT_SQUASH]);

function groundMake() {
  const edge = groundFlat(MAP.ridge?.edge ?? []).map(([x, y]) => [x, y - GROUND_DROP / 2]);
  return {
    map: MAP,
    river: groundFlat(MAP.river.points),
    paths: (MAP.paths ?? []).map(groundFlat),
    edge,
    side: groundSide(MAP.ridge?.edge ?? []),
  };
}

function groundSide(edge) {
  const [x, y] = edge[Math.floor(edge.length / 2)] ?? [0, 0];
  if (!MAP.isRidge || MAP.isRidge(x, y - 300)) return -1;
  return MAP.isRidge(x, y + 300) ? 1 : -1;
}

function groundRuns(points, view, room) {
  const runs = [];
  let run = null;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1];
    const isNear = Math.max(ax, bx) > view.left - room && Math.min(ax, bx) < view.right + room && Math.max(ay, by) > view.top - room && Math.min(ay, by) < view.bottom + room;
    if (!isNear) run = null;
    else if (run) run.push(points[i + 1]);
    else runs.push((run = [points[i], points[i + 1]]));
  }
  return runs;
}

function paintGround(ctx, view, time) {
  if (groundShapes?.map !== MAP) groundShapes = groundMake();
  const { river, paths, edge, side } = groundShapes, isNear = (x, y, room) => x > view.left - room && x < view.right + room && y > view.top - room && y < view.bottom + room;
  groundPatches(ctx, view);
  if (view.left > MAP.width + 500) return groundPlot(ctx, view);
  const home = MAP.home;
  if (home && isNear(home.x, home.y * PAINT_SQUASH, home.r)) paintOval(ctx, home.x, home.y * PAINT_SQUASH, home.r, home.r * PAINT_SQUASH, PAINT.sand);
  if (edge.length) groundRidge(ctx, view, edge, side);
  if (MAP.rim && view.left < 1300) groundShelf(ctx);
  if (MAP.galeEdge && view.right > 11000) groundGap(ctx, view);
  groundWalls(ctx, view);
  for (const { x, y, r } of MAP.ramps ?? []) if (isNear(x, y * PAINT_SQUASH, r + 80)) groundRamp(ctx, x, y * PAINT_SQUASH, r);
  for (const path of paths) for (const run of groundRuns(path, view, GROUND_PATH)) paintLine(ctx, run, PAINT.path, GROUND_PATH);
  groundRiver(ctx, view, river, time);
  if (MAP.lake) groundLake(ctx, view, time);
  for (const field of MAP.fields ?? []) groundField(ctx, view, field);
  for (const bridge of MAP.bridges ?? []) if (isNear(bridge.x, bridge.y * PAINT_SQUASH, bridge.length)) groundBridge(ctx, bridge);
}

function groundPlot(ctx, view) {
  const middle = (view.left + view.right) / 2, { x, y } = MAP.plotCentre(Math.max(0, Math.round((middle - MAP.plotCentre(0).x) / (MAP.plotCentre(1).x - MAP.plotCentre(0).x)))), r = MAP.home.r;
  paintOval(ctx, x, y * PAINT_SQUASH, r, r * PAINT_SQUASH, PAINT.sand);
  paintRing(ctx, x, y * PAINT_SQUASH, r, r * PAINT_SQUASH, PAINT.bark, 9);
}

function groundPatches(ctx, view) {
  const wide = 900, high = 560;
  for (let i = Math.floor(view.left / wide) - 1; i <= view.right / wide + 1; i++)
    for (let j = Math.floor(view.top / high) - 1; j <= view.bottom / high + 1; j++) {
      const chance = paintNoise(i, j);
      if (chance < 0.45) continue;
      const rx = 170 + chance * 190;
      paintOval(ctx, (i + 0.2 + paintNoise(i + 9, j) * 0.6) * wide, (j + 0.2 + paintNoise(i, j + 9) * 0.6) * high, rx, rx * 0.5, PAINT.sand);
    }
}

function groundRiver(ctx, view, river, time) {
  const wide = MAP.river.half * 2, runs = groundRuns(river, view, wide);
  for (const run of runs) paintLine(ctx, run, PAINT.bank, wide * 0.92 + 22);
  for (const run of runs) paintLine(ctx, run, PAINT.river, wide * 0.92);
  ctx.save();
  ctx.setLineDash([46, 210]);
  runs.forEach((run) => [-0.45, 0.1, 0.5].forEach((shift, i) => {
    ctx.lineDashOffset = -(time * 26 + i * 90) + run[0][1];
    paintLine(ctx, run.map(([x, y]) => [x + shift * MAP.river.half, y]), PAINT.riverLight, 5);
  }));
  ctx.restore();
}

function groundRidge(ctx, view, edge, side) {
  const runs = groundRuns(edge, view, 260), far = side < 0 ? view.top - 400 : view.bottom + 400;
  for (const run of runs) {
    ctx.globalAlpha = 0.12;
    paintLine(ctx, run.map(([x, y]) => [x + 6, y + GROUND_DROP + 4]), PAINT.shadow, 16);
    ctx.globalAlpha = 1;
  }
  const inView = edge.filter(([x]) => x > view.left - 400 && x < view.right + 400);
  if (inView.length > 1) paintPoly(ctx, [...inView, [inView.at(-1)[0], far], [inView[0][0], far]], PAINT.ridge);
  else if (MAP.isRidge?.((view.left + view.right) / 2, (view.top + view.bottom) / 2 / PAINT_SQUASH)) {
    ctx.fillStyle = PAINT.ridge;
    ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  }
  for (const run of runs) {
    paintPoly(ctx, [...run, ...run.map(([x, y]) => [x, y + GROUND_DROP]).reverse()], PAINT.cliff, 10);
    for (const [x, y] of run) if (paintNoise(Math.round(x), 3) > 0.45) paintLine(ctx, [[x, y + 12], [x, y + 32]], PAINT.cliffDark, 5);
  }
}

function groundWalls(ctx, view) {
  const { hollow } = MAP;
  if (hollow && view.right > hollow.left) paintBox(ctx, hollow.left, hollow.top * PAINT_SQUASH, hollow.right - hollow.left, (hollow.bottom - hollow.top) * PAINT_SQUASH, 30, PAINT.cliffDark);
  for (const wall of MAP.walls ?? []) {
    const line = wall.map(([x, y]) => [x, y * PAINT_SQUASH]);
    paintLine(ctx, line, PAINT.cliff, 56);
    paintLine(ctx, line.map(([x, y]) => [x, y - 14]), PAINT.cliffDark, 16);
  }
}

function groundGap(ctx, view) {
  const line = [];
  for (let y = 0; y <= 4400; y += 110) {
    const x = MAP.galeEdge(y);
    if (!MAP.isWall(x, y) && MAP.isRidge(x, y)) line.push([x, y * PAINT_SQUASH]);
  }
  paintLine(ctx, line, PAINT.cliff, 64);
  paintLine(ctx, line, PAINT.cliffDark, 34);
  ctx.save();
  ctx.setLineDash([60, 220]);
  ctx.lineDashOffset = performance.now() / 4;
  for (let y = Math.ceil(view.top / 90) * 90; y < view.bottom; y += 90) if (MAP.isGale(11700, y / PAINT_SQUASH)) paintLine(ctx, [[MAP.galeEdge(y / PAINT_SQUASH), y], [12000, y]], PAINT.cream, 3);
  ctx.restore();
}

function groundShelf(ctx) {
  const rim = MAP.rim.map(([x, y]) => [x, y * PAINT_SQUASH]);
  paintPoly(ctx, [[-200, -200], [MAP.shelfEdge(0), -200], ...rim, [-200, rim.at(-1)[1]]], PAINT.ridgeLight);
  paintPoly(ctx, [...rim, ...rim.map(([x, y]) => [x, y + GROUND_DROP]).reverse()], PAINT.cliff, 10);
  for (const [x, y] of rim) if (paintNoise(Math.round(x + y), 3) > 0.45) paintLine(ctx, [[x, y + 12], [x, y + 32]], PAINT.cliffDark, 5);
}

function groundRamp(ctx, x, y, r) {
  const { edge } = groundShapes, i = edge.reduce((best, [ex, ey], at) => (Math.hypot(ex - x, ey - y) < Math.hypot(edge[best][0] - x, edge[best][1] - y) ? at : best), 1);
  const [ax, ay] = edge[Math.max(0, i - 1)], [bx, by] = edge[Math.min(edge.length - 1, i + 1)], turn = Math.atan2(by - ay, bx - ax);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  paintPoly(ctx, [[-r * 0.5, -6], [r * 0.5, -6], [r * 0.62, 26], [-r * 0.62, 26]], PAINT.path, 44);
  ctx.restore();
}

function groundField(ctx, view, { x, y, w, h }) {
  const top = y * PAINT_SQUASH, high = h * PAINT_SQUASH;
  if (x > view.right || x + w < view.left || top > view.bottom || top + high < view.top) return;
  paintBox(ctx, x, top, w, high, 18, PAINT.soil);
  for (let row = top + 32; row < top + high - 20; row += 72 * PAINT_SQUASH) if (row > view.top - 12 && row < view.bottom) paintBox(ctx, x + 14, row, w - 28, 11, 5.5, PAINT.furrow);
}

function groundBridge(ctx, { x, y, length, width, angle = 0 }) {
  const half = width * PAINT_SQUASH / 2, planks = Math.max(3, Math.round(length / 21)), step = length / planks;
  ctx.save();
  ctx.translate(x, y * PAINT_SQUASH);
  ctx.rotate(Math.atan2(Math.sin(angle) * PAINT_SQUASH, Math.cos(angle)));
  ctx.globalAlpha = 0.18;
  paintOval(ctx, 5, half + 8, length / 2, 14, PAINT.shadow);
  ctx.globalAlpha = 1;
  paintBox(ctx, -length / 2, -half, length, half * 2, 6, PAINT.wood);
  for (let i = 0; i < planks; i++) paintBox(ctx, -length / 2 + i * step + 2, -half, step - 4, half * 2, 3, PAINT.woodLight);
  for (const rail of [-half - 6, half - 3]) paintBox(ctx, -length / 2 - 4, rail, length + 8, 9, 4, PAINT.bark);
  ctx.restore();
}

function groundLake(ctx, view, time) {
  if (view.bottom < 8000 * PAINT_SQUASH) return;
  const { island, shallows } = MAP.lake, step = 120, from = Math.floor(view.left / step) * step - step;
  const shoreline = (lower) => Array.from({ length: Math.ceil((view.right - from) / step) + 2 }, (_, i) => [from + i * step, (MAP.shore(from + i * step) + lower) * PAINT_SQUASH]);
  const below = (points) => [...points, [points.at(-1)[0], view.bottom + 60], [points[0][0], view.bottom + 60]];
  const oval = (r, colour) => paintOval(ctx, island.x, island.y * PAINT_SQUASH, r, r * PAINT_SQUASH, colour);
  paintLine(ctx, shoreline(0), PAINT.bank, 22);
  paintPoly(ctx, below(shoreline(0)), PAINT.riverLight);
  paintPoly(ctx, below(shoreline(shallows)), PAINT.river);
  const [mouth] = MAP.river.points.at(-1), wide = MAP.river.half * 0.86;
  paintLine(ctx, [-1, -0.5, 0, 0.5, 1].map((share) => [mouth + share * wide, MAP.shore(mouth + share * wide) * PAINT_SQUASH]), PAINT.riverLight, 26);
  oval(island.r + shallows, PAINT.riverLight);
  ctx.save();
  ctx.setLineDash([46, 190]);
  for (let far = island.r + shallows + 90, i = 0; far < 1500; far += 150, i++) {
    ctx.lineDashOffset = -(time * 70 + i * 90);
    ctx.beginPath();
    ctx.ellipse(island.x, island.y * PAINT_SQUASH, far, far * PAINT_SQUASH, 0, 0, PAINT_FULL);
    ctx.strokeStyle = PAINT.riverLight;
    ctx.lineWidth = 5;
    if (far < island.y - MAP.shore(island.x) - shallows) ctx.stroke();
  }
  ctx.restore();
  oval(island.r + 16, PAINT.bank);
  oval(island.r, PAINT.sand);
}
