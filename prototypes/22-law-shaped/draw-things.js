const DRAW_THING = {
  tree: paintTree, stump: paintStump, log: paintLog, soil: paintSoil, crop: paintCrop, fish: paintFish, boulder: paintBoulder, rock: paintBoulder, reed: paintReed, cloudreed: paintCloudreed, bale: paintBale, ironstone: paintIronstone, shell: paintShell, glowrock: paintGlowrock, cairn: paintCairn, sleeper: paintSleeper, glowheart: paintGlowheart, chunk: paintChunk, stone: paintOrbiter, shot: paintShot,
};
const THING_SHADOW = { glowrock: 16, cairn: 20, sleeper: 44, glowheart: 20, bale: 26, ironstone: 18, shell: 16, tree: 30, stump: 15, boulder: 31, rock: 25, chunk: 10, stone: 13, shot: 7, hero: 19, hound: 30, archer: 21, brute: 42 };

const paintHighFactor = ({ tall = 0, kind }) => (tall > 0 ? 1 + tall * (kind === "hero" ? 0.45 : 0.65) : 1 + Math.max(-2, tall) * 0.36);

function paintReed(ctx) {
  for (const [x, lean, high] of [[-7, -4, 30], [0, 2, 40], [7, 6, 26]]) paintStalk(ctx, x, lean, high);
}

function paintStalk(ctx, x, lean, high) {
  paintLine(ctx, [[x, 0], [x + lean, -high]], PAINT.sprout, 3.5);
  paintLine(ctx, [[x + lean, -high], [x + lean * 1.2, -high - 9]], PAINT.bark, 6);
}

function paintCloudreed(ctx) {
  for (const [x, lean, high] of [[-7, -5, 50], [1, 3, 66], [8, 7, 44]]) {
    paintLine(ctx, [[x, 0], [x + lean, -high]], PAINT.stoneLight, 3);
    paintOval(ctx, x + lean, -high - 7, 9, 7, PAINT.cream);
  }
}

function paintBale(ctx) {
  paintBox(ctx, -22, -34, 44, 34, 10, PAINT.cream);
  for (const x of [-9, 7]) paintLine(ctx, [[x, -34], [x, 0]], PAINT.bark, 3);
}

function paintIronstone(ctx) {
  paintOval(ctx, 0, -9, 17, 13, PAINT.stoneDark);
  paintPoly(ctx, [[-8, -12], [-2, -30], [5, -14]], PAINT.stoneLight, 2);
  paintPoly(ctx, [[3, -10], [12, -24], [14, -8]], PAINT.wall, 2);
  paintOval(ctx, -2, -24, 2.5, 2.5, PAINT.cream);
}

function paintGlowrock(ctx) {
  paintOval(ctx, 0, -6, 16, 10, PAINT.stoneDark);
  for (const [x, high] of [[-7, 22], [2, 32], [9, 18]]) paintPoly(ctx, [[x - 4, -8], [x, -high], [x + 4, -8]], PAINT.riverLight, 2);
}

function paintCairn(ctx) {
  for (const [y, r] of [[-7, 18], [-20, 13], [-31, 8]]) paintOval(ctx, 0, y, r, r * 0.6, PAINT.stone);
  paintBox(ctx, -5, -46, 10, 12, 3, PAINT.wheat);
}

function paintSleeper(ctx, body, world) {
  const isAwake = world.time < (body.wokeUntil ?? 0);
  paintOval(ctx, 0, -18, 42, isAwake ? 30 : 22, PAINT.bark);
  paintOval(ctx, -30, isAwake ? -40 : -14, 18, 15, PAINT.barkLight);
  if (isAwake) for (const x of [-36, -24]) paintOval(ctx, x, -42, 3, 3, PAINT.wheat);
  else paintLine(ctx, [[-38, -15], [-26, -14]], PAINT.bark, 3);
}

function paintGlowheart(ctx, body, world) {
  if (world.time < (body.restsUntil ?? 0)) return void paintOval(ctx, 0, -4, 18, 9, PAINT.stoneDark);
  paintPoly(ctx, [[-16, -10], [-6, -36], [10, -32], [17, -10], [0, 0]], PAINT.riverLight, 4);
  paintOval(ctx, 0, -18, 6, 8, PAINT.cream);
}

function paintShell(ctx) {
  paintOval(ctx, 0, 0, 17, 8, PAINT.oliveLight);
  paintOval(ctx, 0, -5, 11, 8, PAINT.stoneDark);
  paintOval(ctx, 0, -8, 9, 5, PAINT.stoneLight);
  paintOval(ctx, 1, -8, 3.5, 3.5, PAINT.wall);
}

function paintBody(ctx, world, body, isHiding = false, life) {
  const { x, z = 0, scale = 1, tall = 0, lean = 0, leanAngle = 0, kind, made } = body, y = body.y * PAINT_SQUASH, size = scale * (made ? 1 : body.size ?? 1);
  const pose = lifePose(body, life, world), wide = made ? body.r * 1.1 : (THING_SHADOW[kind] ?? 0) * size;
  const isMarked = kind !== "stone" && kind !== "shot" && lawIsMarked(body), foot = y - z * PAINT_SQUASH;
  if (kind !== "soil" && kind !== "fish") paintLifeTell(ctx, body, pose, world, true);
  if (isMarked) paintLawsUnder(ctx, body, world.time, foot, pose.rise);
  ctx.globalAlpha = body.ghost ? 0.42 : isHiding ? 0.5 : body.down ? 0.75 : 1;
  if (wide && !body.wades && !(made && madeIsFlat(kind))) paintShadow(ctx, x, y, wide * Math.max(0.6, 1 - (z + pose.rise * 4) / 500), wide * 0.45);
  else if (kind === "log") {
    const turn = Math.atan2(Math.sin(body.facing) * PAINT_SQUASH, Math.cos(body.facing));
    paintShadow(ctx, x - 6, y + 6, logLength(body) * size * 0.48, 10 * size, turn);
  }
  ctx.save();
  ctx.translate(x + pose.lungeX, y + pose.lungeY - z * PAINT_SQUASH - pose.rise + (body.wades && kind === "hero" ? 9 : 0));
  if (world.has(body, "hurt") && !paintIsCalm()) ctx.translate(Math.sin(world.time * 90) * 2.5, 0);
  const tipX = Math.cos(leanAngle) * lean, tipY = Math.sin(leanAngle) * PAINT_SQUASH * lean - Math.sqrt(Math.max(0, 1 - lean ** 2));
  if (lean) ctx.rotate(Math.atan2(tipX, -tipY));
  if (body.down) ctx.rotate(1.4);
  if (pose.shiver || pose.slump) ctx.transform(1, 0, pose.shiver + pose.slump, 1, 0, 0);
  const press = pose.heft > 0 ? pose.heft * 0.14 : 0;
  ctx.scale(size * (tall < 0 ? 1 - tall * 0.15 : 1 - tall * 0.08) * (1 + press + pose.pop), size * paintHighFactor(body) * (1 - press - pose.pop) * (lean ? Math.max(0.45, Math.hypot(tipX, tipY)) : 1));
  body.paintPhase = pose.phase;
  if (Math.abs(body.edge ?? 0) > 0.12 && !(made && madeIsFlat(kind))) paintEdge(ctx, body);
  (DRAW_THING[kind] ?? DRAW_PERSON[kind] ?? (made ? paintMade : paintUnknown))(ctx, body, world, life);
  ctx.restore();
  if (body.wades && kind === "hero") {
    paintOval(ctx, x, y + 11, 21, 7.5, PAINT.river);
    paintRing(ctx, x, y + 6, 19, 6.5, PAINT.riverLight, 2.5);
  }
  paintLifeTell(ctx, body, pose, world, false);
  if (isMarked) paintLawsOver(ctx, body, world.time, foot - pose.rise);
}

const LAW_TONES = { pull: "#66548A", bounce: "#4F7D64", slab: "#857C73", slabTop: "#A59C92", mist: "#B4CAD2", goo: "#7B8636", gooLight: "#98A24C", ice: "#9CC8D6", loudness: "#8A5F4A", speed: "#5F4F45" };
const LAW_SHOWS = ["pull", "bounce", "solidity", "grip", "loudness", "speed"], LAW_LEAST = 0.12;
const lawLevel = ({ dials }, law) => dials?.[law]?.level ?? 0;
function lawIsMarked(body) {
  for (const law in body.dials) if (LAW_SHOWS.includes(law) && Math.abs(body.dials[law].level) > LAW_LEAST) return true;
  return false;
}
const lawStrong = (level) => Math.min(1, 0.55 + Math.abs(level) * 0.45);
const lawWide = (body) => (body.kind === "log" ? logLength(body) * 0.5 : body.made ? body.r * 1.1 : (THING_SHADOW[body.kind] ?? 13) * (body.size ?? 1)) * (body.scale || 1);

function paintLawsUnder(ctx, body, time, foot, rise) {
  const { x } = body, wide = lawWide(body), pull = lawLevel(body, "pull"), bounce = lawLevel(body, "bounce"), solidity = lawLevel(body, "solidity"), grip = lawLevel(body, "grip");
  if (Math.abs(pull) > LAW_LEAST) paintPull(ctx, x, foot, wide, pull, time);
  if (grip > LAW_LEAST) {
    const r = wide * (0.95 + Math.min(1, grip) * 0.3);
    ctx.fillStyle = LAW_TONES.goo;
    ctx.beginPath();
    ctx.ellipse(x, foot + 2, r, r * 0.42 + 3, 0, 0, PAINT_FULL);
    for (let i = 0; i < 8; i++) {
      const turn = i * 0.785 + 0.3, px = x + Math.cos(turn) * r, py = foot + 3 + Math.sin(turn) * (r * 0.42 + 3), big = Math.max(4, r * (i % 2 ? 0.22 : 0.32));
      ctx.moveTo(px + big, py);
      ctx.ellipse(px, py, big, big * 0.7, 0, 0, PAINT_FULL);
    }
    ctx.fill();
    paintOval(ctx, x - r * 0.35, foot + r * 0.24 + 2, r * 0.3, 2.5, LAW_TONES.gooLight);
  } else if (grip < -LAW_LEAST) {
    const r = wide * (1.05 + Math.min(1, -grip) * 0.35), deep = r * 0.42 + 4;
    paintOval(ctx, x, foot + 2, r, deep, LAW_TONES.ice);
    for (const [from, to, down] of [[-0.75, -0.3, 0.45], [-0.05, 0.55, 0.72], [0.5, 0.8, 0.2]]) paintLine(ctx, [[x + from * r, foot + 2 + down * deep], [x + to * r, foot + 2 + (down - 0.2) * deep]], PAINT.wall, 2.5);
  }
  if (solidity > LAW_LEAST) {
    const r = wide * 1.2, deep = r * 0.38 + 3, high = 4 + 5 * Math.min(1, solidity), corners = [[-0.62, -1], [0.62, -1], [1, 0], [0.62, 1], [-0.62, 1], [-1, 0]].map(([across, down]) => [x + across * r, foot + down * deep]);
    paintPoly(ctx, [corners[5], corners[2], ...[2, 3, 4, 5].map((i) => [corners[i][0], corners[i][1] + high])], LAW_TONES.slab, 2);
    paintPoly(ctx, corners, LAW_TONES.slabTop, 2);
  }
  if (bounce > LAW_LEAST) {
    const isWide = wide > 26, r = clamp(wide * (isWide ? 0.3 : 0.6), 7, 13), low = foot + (isWide ? 8 : 3);
    for (const side of isWide ? [-0.72, 0.72] : [0]) paintLine(ctx, [0, 1, 2, 3, 4, 5].map((i) => [x + side * wide + (i % 2 ? r : -r), low - (rise + 8) * (i / 5)]), LAW_TONES.bounce, 4);
  }
}

function paintPull(ctx, x, y, wide, level, time) {
  const slide = paintIsCalm() ? 0.5 : (time * 0.9) % 1, isIn = level > 0, away = wide + (isIn ? 34 - slide * 20 : 14 + slide * 20), half = 6.5 * lawStrong(level), long = (isIn ? -1 : 1) * half * 1.6;
  ctx.globalAlpha = Math.min(1, 0.25 + Math.sin(slide * Math.PI) * 1.6);
  ctx.fillStyle = LAW_TONES.pull;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const turn = i * (PAINT_FULL / 6), px = x + Math.cos(turn) * away, py = y + Math.sin(turn) * away * 0.62, out = Math.atan2(py - y, px - x), cos = Math.cos(out), sin = Math.sin(out);
    ctx.moveTo(px + cos * long, py + sin * long);
    ctx.lineTo(px - cos * long * 0.5 - sin * half, py - sin * long * 0.5 + cos * half);
    ctx.lineTo(px - cos * long * 0.5 + sin * half, py - sin * long * 0.5 - cos * half);
    ctx.closePath();
  }
  ctx.fill();
  ctx.globalAlpha = 1;
}

function paintLawsOver(ctx, body, time, foot) {
  const { x } = body, wide = lawWide(body), top = paintHighest(body), isCalm = paintIsCalm(), bounce = lawLevel(body, "bounce"), solidity = lawLevel(body, "solidity"), loud = lawLevel(body, "loudness"), speed = lawLevel(body, "speed");
  if (solidity < -LAW_LEAST) {
    ctx.globalAlpha = Math.min(0.9, -solidity);
    for (let i = 0; i < 5; i++) paintOval(ctx, x + (i / 2 - 1) * wide * 0.85 + (isCalm ? 0 : Math.sin(time * 1.4 + i * 2) * 4), foot + (i % 2 ? 4 : 0), Math.max(6, wide * 0.42), Math.max(3.5, wide * 0.17), LAW_TONES.mist);
    ctx.globalAlpha = 1;
  }
  if (bounce < -LAW_LEAST) {
    const reach = Math.max(9, Math.min(wide, 40) * 0.95), drop = clamp(top * 0.4, 8, 30) * lawStrong(bounce), wag = isCalm ? 0 : Math.sin(time * 2.2 + (body.id ?? 0)) * 2;
    ctx.beginPath();
    for (const side of [-1, 1]) for (const share of [1, 0.5]) {
      ctx.moveTo(x, foot - top + 2);
      ctx.bezierCurveTo(x + side * reach * share * 0.5, foot - top - 7, x + side * reach * share, foot - top - 3, x + side * reach * share + wag, foot - top + drop);
    }
    ctx.strokeStyle = LAW_TONES.bounce;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    for (const side of [-1, 1]) for (const share of [1, 0.5]) paintOval(ctx, x + side * reach * share + wag, foot - top + drop, 3.4, 4.6, LAW_TONES.bounce);
  }
  if (Math.abs(loud) > LAW_LEAST) paintLoud(ctx, x, foot - Math.max(10, top * 0.62), wide, loud, time);
  if (speed < -LAW_LEAST) {
    const half = 5.5 * lawStrong(speed), px = x - wide - 7, py = foot - Math.max(14, top * 0.8), turn = isCalm ? 0 : Math.max(0, (time * 0.35) % 1 - 0.75) * 4 * Math.PI;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(turn);
    paintPoly(ctx, [[-half, -half * 1.5], [half, -half * 1.5], [-half, half * 1.5], [half, half * 1.5]], LAW_TONES.speed, 2);
    ctx.restore();
  }
}

function paintLoud(ctx, x, y, wide, level, time) {
  const strong = lawStrong(level), isLoud = level > 0, swell = isLoud && !paintIsCalm() ? (time * 1.6) % 1 : 0, out = wide * (isLoud ? 0.8 : 1) + 3;
  ctx.beginPath();
  for (const side of isLoud ? [0, Math.PI] : [0]) for (const i of [0, 1]) {
    const r = (isLoud ? 8 + i * 9 + swell * 4 : 10 + i * 10) * strong, px = x + (side ? -out : out);
    ctx.moveTo(px + Math.cos(side - 0.75) * r, y + Math.sin(side - 0.75) * r);
    ctx.arc(px, y, r, side - 0.75, side + 0.75);
  }
  paintHalo(ctx, 3.6);
  if (isLoud) return;
  ctx.beginPath();
  ctx.moveTo(x + out + 2 * strong, y - 13 * strong);
  ctx.lineTo(x + out + 26 * strong, y + 13 * strong);
  paintHalo(ctx, 3.6);
}
function paintHalo(ctx, wide) {
  for (const [colour, width] of [[PAINT.wall, wide + 3.4], [LAW_TONES.loudness, wide]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

const EDGE_LOOK = { spikes: 11, pads: 8 };
function paintEdge(ctx, body) {
  const { kind, edge, facing = 0 } = body, isLog = kind === "log", isSharp = edge > 0, strong = Math.min(1, 0.45 + Math.abs(edge) * 0.55);
  const top = body.made ? madeTop(body) : BODY_TOP[kind] ?? 32, wide = isLog ? logLength(body) * 0.46 : body.made ? body.r * 0.9 : (THING_SHADOW[kind] ?? 14) * 0.8;
  const high = isLog ? 9 : top * 0.42, big = clamp(wide * 0.55, 7, 15), many = (isSharp ? EDGE_LOOK.spikes : EDGE_LOOK.pads) + (isLog ? 5 : 0);
  ctx.save();
  ctx.translate(0, isLog ? -8 : -top * 0.5);
  if (isLog) ctx.rotate(Math.atan2(Math.sin(facing) * PAINT_SQUASH, Math.cos(facing)));
  ctx.beginPath();
  for (let i = 0; i < many; i++) {
    const turn = ((i + 0.5) / many) * PAINT_FULL, x = Math.cos(turn) * wide, y = Math.sin(turn) * high, out = Math.atan2(y / high ** 2, x / wide ** 2);
    if (isSharp) {
      const long = big * 1.7 * strong, half = big * 0.42;
      ctx.moveTo(x - Math.sin(out) * half, y + Math.cos(out) * half);
      ctx.lineTo(x + Math.cos(out) * long, y + Math.sin(out) * long);
      ctx.lineTo(x + Math.sin(out) * half, y - Math.cos(out) * half);
      ctx.closePath();
    } else {
      const r = big * 0.72 * strong, px = x + Math.cos(out) * r * 0.3, py = y + Math.sin(out) * r * 0.3;
      ctx.moveTo(px + r, py);
      ctx.arc(px, py, r, 0, PAINT_FULL);
    }
  }
  ctx.fillStyle = isSharp ? "#8C9FAB" : PAINT.clayLight;
  ctx.fill();
  ctx.restore();
}

function paintUnknown(ctx, body) { paintOval(ctx, 0, -(body.baseR ?? 12), body.baseR ?? 12, body.baseR ?? 12, body.isHostile ? PAINT.foe : PAINT.stoneDark); }

function paintTree(ctx, body, world) {
  paintBox(ctx, -5, -22, 10, 24, 4, PAINT.bark);
  const sway = paintIsCalm() ? 0 : Math.sin(body.paintPhase * 1.3) * 2.2;
  if (body.look === "pine") {
    const side = (left, right, colour) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(sway, -88);
      ctx.quadraticCurveTo(right * 1.05, -34, right, -10);
      ctx.quadraticCurveTo(0, 0, left, -10);
      ctx.quadraticCurveTo(left * 1.05, -34, sway, -88);
      ctx.fill();
    };
    side(-27, 27, PAINT.pine);
    side(-23, -0.5, PAINT.pineLight);
  } else {
    paintOval(ctx, sway, -42, 31, 31, PAINT.olive);
    paintOval(ctx, sway - 7.4, -50, 19.2, 19.2, PAINT.oliveLight);
  }
}

function paintStump(ctx) {
  paintBox(ctx, -12, -12, 24, 15, 6, PAINT.bark);
  paintOval(ctx, 0, -12, 12, 6.5, PAINT.woodLight);
  paintOval(ctx, 0, -12, 6, 3, PAINT.wood);
}

function logLength(body) { return body.length ?? Math.max(90, (body.baseR ?? 20) * 5); }
function paintLog(ctx, body) {
  const angle = body.facing || 0, along = Math.hypot(Math.cos(angle), Math.sin(angle) * PAINT_SQUASH), long = logLength(body) * along, wide = 24;
  ctx.translate(0, -8);
  ctx.rotate(Math.atan2(Math.sin(angle) * PAINT_SQUASH, Math.cos(angle)));
  paintBox(ctx, -long / 2, -wide / 2, long, wide, 11, PAINT.bark);
  paintBox(ctx, -long / 2 + 8, -wide / 2 + 3, long - 28, 7, 3.5, PAINT.barkLight);
  paintOval(ctx, long / 2 - 6, 0, 7, wide / 2, PAINT.woodLight);
  paintOval(ctx, long / 2 - 6, 0, 3.2, 5.5, PAINT.wood);
}

function paintSoil(ctx) {
  paintOval(ctx, 0, 0, 11, 5, PAINT.furrow);
  paintOval(ctx, -1, -1, 6, 2.4, PAINT.soil);
}

function cropParts(crop, life) {
  let lean = 0;
  for (const { x, y } of life.movers) {
    const across = crop.x - x, deep = crop.y - y, far = Math.abs(across) + Math.abs(deep);
    if (far < 62) lean -= (across < 0 ? -1 : 1) * (1 - far / 62) * 0.7;
  }
  return lean;
}
function paintCrop(ctx, body, world, life) {
  const ripe = clamp(body.ripe ?? 0, 0, 1), high = 9 + 19 * ripe, isRipe = ripe > 0.8, sway = (paintIsCalm() ? 0 : Math.sin(world.time * 1.8 + body.x * 0.02) * ripe * 0.08) + cropParts(body, life);
  const dark = isRipe ? PAINT.wheat : PAINT.sprout, light = isRipe ? PAINT.wheatLight : PAINT.sproutLight;
  ctx.transform(1.45, 0, sway, 1.45, 0, 0);
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.roundRect(-9.2, -high, 6.4, high, 3.2);
  ctx.roundRect(2.8, -high, 6.4, high, 3.2);
  ctx.fill();
  paintBox(ctx, -3.2, -high - 5, 6.4, high + 5, 3.2, light);
}

function paintFishShape(ctx, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.quadraticCurveTo(4, -9, -8, -2);
  ctx.lineTo(-16, -8);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-16, 8);
  ctx.lineTo(-8, 2);
  ctx.quadraticCurveTo(4, 9, 15, 0);
  ctx.fill();
}
function paintFish(ctx, body, world) {
  const angle = body.facing || 0, isOut = (body.z || 0) > 4 || (MAP.isWater && !MAP.isWater(body.x, body.y));
  ctx.rotate(Math.atan2(Math.sin(angle) * PAINT_SQUASH, Math.cos(angle)) + Math.sin(world.time * (isOut ? 22 : 5) + body.id) * (isOut ? 0.5 : 0.12));
  paintFishShape(ctx, PAINT.fish);
}

const boulderCorners = (turn, scale, up) => [0, 1, 2, 3, 4, 5].map((i) => {
  const angle = (i / 6) * Math.PI * 2 + turn;
  return [Math.cos(angle) * 30 * scale, Math.sin(angle) * 30 * scale * 0.68 - up];
});
const BOULDERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ base: boulderCorners(i / 8, 1, 10.5), top: boulderCorners(i / 8, 0.72, 25.5) }));
const paintGem = (ctx, x, y, size, colour = PAINT.ore) => paintPoly(ctx, [[x, y - 7 * size], [x + 5 * size, y], [x, y + 7 * size], [x - 5 * size, y]], colour);

function paintBoulder(ctx, body) {
  const { base, top } = BOULDERS[(body.id ?? 0) % 8];
  if (body.kind === "rock") ctx.scale(0.75, 0.75);
  paintPoly(ctx, base, PAINT.stone, 6);
  paintPoly(ctx, top, PAINT.stoneLight, 5);
  if (body.ore) {
    paintGem(ctx, -7.5, -25.5, 1);
    paintGem(ctx, 6.6, -19.5, 0.8);
    paintGem(ctx, 2.4, -33.6, 0.65);
  }
  if (Number.isFinite(body.maxHp) && body.hp < body.maxHp * 0.7) paintLine(ctx, [[-10, -38], [0, -26], [-6, -18], [5, -4]], PAINT.bark, 3.5);
}

function paintChunk(ctx, body, world) {
  const item = body.item;
  ctx.translate(0, -5 - Math.abs(Math.sin(world.time * 2.6 + (body.id ?? 0))) * 3);
  if (item === "wood") {
    ctx.rotate(-0.25);
    paintBox(ctx, -13, -5, 26, 10, 5, PAINT.bark);
    paintOval(ctx, 10, 0, 3.6, 5, PAINT.woodLight);
  } else if (item === "food") {
    for (const [x, turn] of [[-4, -0.35], [0, 0], [4, 0.35]]) paintOval(ctx, x, -6, 3.2, 10, turn ? PAINT.wheat : PAINT.wheatLight, turn);
    paintBox(ctx, -5, -3, 10, 3.5, 1.5, PAINT.bark);
  } else if (item === "fish") {
    ctx.rotate(-0.3);
    paintFishShape(ctx, PAINT.fish);
  } else if (item !== "stone" && item !== "ore" && ICONS[item]) {
    ctx.translate(-12, -17);
    for (const [d, ink] of ICONS[item]) {
      ctx.fillStyle = ICON_INKS[ink];
      ctx.fill(new Path2D(d));
    }
  } else {
    paintPoly(ctx, [[-10, 2], [-7, -8], [3, -11], [11, -4], [8, 4]], PAINT.stoneDark, 2);
    paintPoly(ctx, [[-5, -5], [-3, -9], [3, -10], [6, -5]], PAINT.stoneLight, 1);
    if (item === "ore") paintGem(ctx, 1, -4, 0.95);
  }
}

function paintOrbiter(ctx) {
  paintOval(ctx, 0, -7, 14, 13, PAINT.bark);
  paintOval(ctx, 0, -7, 11, 10, PAINT.stoneLight);
  paintOval(ctx, -3, -10, 4.5, 3.5, PAINT.wall);
}

function paintShot(ctx, body) {
  const angle = Math.atan2(body.vy * PAINT_SQUASH, body.vx);
  ctx.rotate(angle);
  paintLine(ctx, [[-15, 0], [6, 0]], PAINT.foe, 4);
  paintPoly(ctx, [[5, -5], [14, 0], [5, 5]], body.bent ? SIGNAL.high : SIGNAL.danger, 1);
}

function paintHouse(ctx, { x, y: deep, size: wide = 110 }, isHiding) {
  const size = wide > 10 ? wide / 110 : wide;
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(x, deep * PAINT_SQUASH);
  ctx.scale(size, size);
  ctx.globalAlpha = 0.16;
  paintOval(ctx, 10, 2, 57, 15, PAINT.shadow);
  ctx.globalAlpha = isHiding ? 0.55 : 1;
  paintBox(ctx, 14, -108, 16, 32, 3, PAINT.door);
  paintBox(ctx, -46, -40, 92, 40, 3, PAINT.wall);
  paintBox(ctx, -9, -27, 18, 27, 8, PAINT.door);
  paintBox(ctx, 20, -27, 13, 13, 3, PAINT.wheat);
  paintBox(ctx, -33, -27, 13, 13, 3, PAINT.wheat);
  paintPoly(ctx, [[-55, -36], [-33, -90], [33, -90], [55, -36]], PAINT.clay, 6);
  paintPoly(ctx, [[-40, -65], [-32, -90], [32, -90], [40, -65]], PAINT.clayLight, 5);
  ctx.restore();
}
