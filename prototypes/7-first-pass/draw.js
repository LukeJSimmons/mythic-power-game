const view = { world: null, wide: 0, x: 0, y: 0 };

function lookFrom(world, width, height) {
  const boss = world.bodies.find(({ isBoss }) => isBoss), { hero, place } = world;
  if (view.world !== world || !boss) Object.assign(view, { world, wide: view.world === world ? view.wide : 0, x: 0, y: 0 });
  view.wide += ((boss ? 1 : 0) - view.wide) * 0.06;
  const near = Math.max(0.5, Math.min(1.25, width / 980, height / 620));
  const zoom = near + (Math.max(0.42, Math.min(near, width / 1250, height / 760)) - near) * view.wide;
  const span = { x: width / 2 / zoom, y: height / 2 / zoom / TILT };
  const center = (at, half, size, before = 60) => (half * 2 > size + 60 + before ? size / 2 : clamp(at, half - before, size - half + 60));
  if (boss) for (const axis of ["x", "y"]) view[axis] += (clamp((boss[axis] - hero[axis]) / 2, -span[axis] * 0.8, span[axis] * 0.8) - view[axis]) * 0.06;
  const camera = { x: center(hero.x + view.x, span.x, place.width), y: center(hero.y + view.y, span.y, place.height, 130), zoom, boss };
  camera.toWorld = ({ x, y }) => ({ x: camera.x + (x - width / 2) / zoom, y: camera.y + (y - height / 2) / zoom / TILT });
  camera.toScreen = ({ x, y }) => ({ x: width / 2 + (x - camera.x) * zoom, y: height / 2 + (y - camera.y) * TILT * zoom });
  camera.sees = ({ x, y }, room = 160) => Math.abs(x - camera.x) < span.x + room && Math.abs(y - camera.y) < span.y + room / TILT;
  return camera;
}

function drawWorld(ctx, world, width, height) {
  const camera = lookFrom(world, width, height), { hero, place, time } = world, { zoom } = camera;
  const { canvas, wide, tall, theme, themeName, stands } = readyScene(place);
  remember(world);
  settled = [];
  const dyes = dyesOf(world), heroes = world.heroes;

  ctx.lineJoin = ctx.lineCap = "round";
  drawSky(ctx, place, camera, width, height, time);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camera.x, -camera.y * TILT);
  if (!isCalm()) ctx.translate(Math.sin(time * 90) * world.jolt * 0.7, Math.cos(time * 77) * world.jolt * 0.7);
  drawBits(ctx, time, true);
  ctx.drawImage(canvas, -BORDER, -BORDER, wide, tall);
  drawGate(ctx, world);
  for (const { x, y, text } of world.lesson?.signs ?? []) label(ctx, text, x, y * TILT, "#c4ccc2", 22);
  for (const one of heroes) for (const circle of one.circles) drawCircle(ctx, circle, one.power.law, time);
  for (const body of world.bodies) drawField(ctx, body, time);
  for (const ground of place.ground ?? []) if (ground.kind === "wind") drawWind(ctx, world, ground);
  drawGoings(ctx, world);
  drawReach(ctx, world);
  drawWarnings(ctx, world);
  for (const mark of world.marks) if (!HIGH_MARKS[mark.type]) (LOW_MARKS[mark.type] ?? drawPlainMark)(ctx, mark, time);

  for (const body of world.bodies) drawShade(ctx, body);
  for (const one of heroes) drawSeat(ctx, one, dyes.get(one), one === hero, time);
  drawTies(ctx, world);

  const standing = [...world.bodies, ...place.posts.map(({ x, y, r, isPillar, isRock, isProp }) => ({ x, y, r, isPillar, isRock, isProp, isPost: true })), ...stands].filter((one) => camera.sees(one, 200)).sort((a, b) => a.y - b.y);
  for (const one of standing) {
    if (one.isPost) {
      ctx.globalAlpha = isHiding(one, world.bodies) ? 0.45 : 1;
      drawPost(ctx, one, theme, themeName);
      ctx.globalAlpha = 1;
    }
    else if (one.isDecor) drawStand(ctx, one);
    else drawBody(ctx, one, world, dyes.get(one));
  }
  drawBits(ctx, time, false);
  for (const one of heroes) drawMovement(ctx, world, one);
  for (const body of world.bodies) if (camera.sees(body)) drawOver(ctx, body, world, dyes.get(body));
  for (const one of heroes) for (const [body, count] of one.marked) drawStored(ctx, body, count);
  if (world.training) for (const body of world.bodies) drawState(ctx, body);
  const lastWords = new Map(world.marks.filter(({ type }) => type === "word").map((mark) => [mark.body, mark]));
  const loudness = ({ type, text }) => (type === "number" ? Number(text) || 0 : Infinity);
  const shown = [...world.marks].sort((a, b) => (loudness(a) === loudness(b) ? 0 : loudness(b) - loudness(a)));
  for (const mark of shown) if (mark.type !== "word" || lastWords.get(mark.body) === mark) HIGH_MARKS[mark.type]?.(ctx, mark, time, world);
  ctx.restore();

  drawAlarm(ctx, hero, width, height, time);
  if (camera.boss) drawWayTo(ctx, camera.toScreen(camera.boss), width, height);
  return camera;
}

function isHiding({ x, y, r, isPillar, isRock, isProp }, bodies) {
  if (!isPillar && !isRock && !isProp) return false;
  const tall = isRock ? cragHeight(r) : isProp ? 100 : 76;
  return bodies.some((body) => (body.isFoe || body.kind === "hero") && body.y < y && Math.abs(body.x - x) < r + body.r * 0.4 && middle(body) > (y - r * (isRock ? 0.7 : 1)) * TILT - tall);
}

function drawShade(ctx, body) {
  if (isUnder(body)) return;
  const small = 1 - Math.min(0.45, body.z / 380);
  oval(ctx, body.x + 3, body.y + 3, body.r * 1.08 * small, "#0b0a1266");
  if (body.z > 12) line(ctx, "#fff6", 1.5, [body.x, body.y * TILT], [body.x, topOf(body)], [3, 5]);
}

function drawSeat(ctx, hero, dye, isOwn, time) {
  if (hero.down) return;
  const r = hero.r + 7;
  oval(ctx, hero.x, hero.y, r, null, INK, isOwn ? 7 : 5);
  oval(ctx, hero.x, hero.y, r, null, dye.cloak, isOwn ? 4 : 2.5);
  if (!isOwn) return;
  const tip = ahead(hero, hero.facing, r + 13);
  ctx.beginPath();
  for (const { x, y } of [tip, ahead(hero, hero.facing, r + 2, -8), ahead(hero, hero.facing, r + 2, 8)]) ctx.lineTo(x, y * TILT);
  ctx.closePath();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = dye.cloak;
  ctx.fill();
}

const toneOf = (body) => {
  let most = 0;
  for (const { level } of Object.values(body.dials)) if (Math.abs(level) > Math.abs(most)) most = level;
  return Math.abs(most) > 0.3 ? (most > 0 ? HIGH : LOW) : null;
};

function movesOf(world, body) {
  const note = memory.notes.get(body.id), wait = body.kind === "hero" ? world.waitFor(body, "hit") : 0;
  const since = body.kind === "hero" ? 1 - ((body.ready.hit ?? -9) - world.time) / wait : 1;
  return {
    stride: note?.stride ?? 0, speed: note?.speed ?? 0, time: isCalm() ? 0 : world.time + body.id * 0.37, ready: readyOf(body, world.time), isAloft: body.z > 12,
    isLunging: world.has(body, "lunging"), isResting: world.time < (body.restsUntil ?? 0) - 0.6, isUnder: isUnder(body),
    swing: since > 0 && since * wait < 0.24 ? (since * wait) / 0.1 : 0,
  };
}

function drawBody(ctx, body, world, dye) {
  if (body.kind === "shot") return drawShot(ctx, body, world.time);
  const { x, y, r, z } = body, calm = isCalm(), tone = toneOf(body), isHero = body.kind === "hero";
  if (!isHero && !body.isFoe) {
    if (tone) oval(ctx, x, y, r + 6, null, tone, 5);
    return drawThing(ctx, body, world.time);
  }
  if (isHero && isUnder(body)) return drawBurrow(ctx, body, dye, world.time);
  const swift = Math.hypot(body.vx, body.vy) * body.pace;
  if (body.pace > 1.3 && swift > 150) for (const side of [-0.5, 0, 0.5]) {
    const angle = Math.atan2(body.vy, body.vx), from = ahead(body, angle, -r, side * r * 1.3), to = ahead(body, angle, -r - swift * 0.11, side * r * 1.3);
    line(ctx, `${HIGH}aa`, 4, [from.x, from.y * TILT - z - r * 0.7], [to.x, to.y * TILT - z - r * 0.7]);
  }
  const heavy = clamp((body.gravity - 1) / 1.6, 0, 1);
  if (heavy > 0.2 && z < 6) for (const turn of [0.3, 1.5, 2.6, 3.7, 4.9])
    line(ctx, INK, 4 * heavy, [x + Math.cos(turn) * r, (y + Math.sin(turn) * r) * TILT], [x + Math.cos(turn) * r * (1 + heavy), (y + Math.sin(turn) * r * (1 + heavy)) * TILT]);

  const moves = movesOf(world, body), dazed = world.has(body, "stunned");
  const kick = body.isFoe && z > 12 && !calm ? Math.sin(world.time * 18 + body.id) * 0.3 : 0;
  const lean = z > 12 || calm ? 0 : clamp(body.vx * body.pace / 2600, -0.16, 0.16), crashed = world.has(body, "crashed") && !calm ? Math.sin(world.time * 60) * 0.12 : 0;
  const springy = calm ? 0 : clamp((body.bounce - 0.6) / 0.7, 0, 1) * Math.sin(world.time * 16 + body.id) * 0.13;
  const squat = heavy * 0.2 + springy + clamp((0.25 - body.bounce) / 0.25, 0, 1) * 0.2;
  ctx.save();
  ctx.translate(x, y * TILT - z + r * 0.12);
  ctx.rotate(kick + lean + crashed + (body.down ? 1.45 : 0) + (dazed && !calm ? Math.sin(world.time * 5) * 0.09 : 0));
  const { tall = 0, lean: fallen = 0, leanAngle = 0 } = body;
  if (fallen) ctx.rotate(Math.cos(leanAngle) * fallen * 1.45);
  ctx.scale(r * (1 + squat) * (tall > 0 ? 1 - tall * 0.08 : 1 - tall * 0.18), r * (1 - squat) * (tall > 0 ? 1 + tall * 0.45 : 1 + tall * 0.33) * (1 - Math.abs(Math.sin(leanAngle)) * fallen * 0.5));
  if (body.ghost) ctx.globalAlpha = 0.42;
  if (body.down) ctx.globalAlpha = 0.6;
  const pen = new Figure(ctx, body.facing, { rim: tone, flash: world.has(body, "hurt") && !body.isBoss, glow: world.has(body, "hurt") && body.isBoss, line: clamp(2.3 / r, 0.05, 0.16) });
  if (isHero) carveHero(pen, world, body, dye, moves);
  else carveFoe(pen, body, moves);
  pen.finish();
  ctx.restore();
  drawSkin(ctx, body, middle(body), world.time);
  if (body.drummed) for (const back of [0, 8]) {
    ctx.beginPath();
    for (const [dx, dy] of [[-7, 0], [0, -7], [7, 0]]) ctx.lineTo(x + r + 9 + dx, middle(body) + dy - back);
    for (const [wide, color] of [[7, INK], [4, "#ff9bd0"]]) {
      ctx.lineWidth = wide;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  }
  if (body.toughness > 1.3) drawStoneSkin(ctx, body);
  if (dazed) drawDaze(ctx, body, world.time);
}

function drawBurrow(ctx, { x, y, r, id }, dye, time) {
  for (const [dx, dy, size] of [[-0.7, 0.1, 0.4], [0.7, 0.15, 0.4], [0, 0.35, 0.5], [0, -0.1, 0.6]]) lump(ctx, x + dx * r, y * TILT + dy * r - (isCalm() ? 0 : Math.abs(Math.sin(time * 9 + dx * 5 + id)) * 3), size * r, "#6b5846", "#8c755d");
  drawSignOf(ctx, dye, x, y * TILT - r * 1.5, 8);
}

function drawStoneSkin(ctx, { x, y, r, z }) {
  const wide = r * 1.25, base = y * TILT - z;
  for (const side of [-1, 1]) for (const [top, way] of [[base - r * 2, 1], [base + r * 0.6, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x + side * wide, top + way * r * 0.6);
    ctx.lineTo(x + side * wide, top);
    ctx.lineTo(x + side * wide * 0.5, top);
    ctx.lineWidth = 7;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#dfe2e6";
    ctx.stroke();
  }
}

function drawDaze(ctx, body, time) {
  const y = topOf(body) - body.r * tallOf(body.kind) * UP - 4, turn = isCalm() ? 0 : time * 4;
  for (const i of [0, 1, 2]) {
    const angle = turn + (i * TAU) / 3, sx = body.x + Math.cos(angle) * body.r * 0.8, sy = y + Math.sin(angle) * body.r * 0.25;
    polygon(ctx, star(5, 8, 3.6).map(([dx, dy]) => [sx + dx, sy + dy]));
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = TONES.react;
    ctx.fill();
  }
}

function drawHealth(ctx, x, y, wide, tall, share, color) {
  ctx.fillStyle = INK;
  ctx.fillRect(x - wide / 2 - 1.5, y - 1.5, wide + 3, tall + 3);
  ctx.fillStyle = color;
  ctx.fillRect(x - wide / 2, y, wide * clamp(share, 0, 1), tall);
}

function drawOver(ctx, body, world, dye) {
  const { x, r } = body, isHero = body.kind === "hero", isOwn = body === world.hero;
  if (isUnder(body)) return;
  const high = topOf(body) - (isHero ? heightOf(body, rankFor(world, body)) : r * tallOf(body.kind)) * UP * (1 + (body.tall ?? 0) * 0.4);
  if (Number.isFinite(body.hp) && body.hp < body.maxHp && !body.down && !body.dummy) {
    if (body.isBoss) drawHealth(ctx, x, high - 16, 120, 9, body.hp / body.maxHp, DANGER);
    else if (body.isFoe) drawHealth(ctx, x, high - 5, clamp(r * 1.9, 26, 60), 3.5, body.hp / body.maxHp, "#ff8a72");
    else drawHealth(ctx, x, high - 8, 40, 5, body.hp / body.maxHp, "#9be28f");
  }
  if (!isHero) return;
  if (!isOwn && body.name) {
    label(ctx, body.down ? `${body.name} is down` : body.name, x, high - 15, "#fff8e8", 14);
    drawSignOf(ctx, dye, x - ctx.measureText(body.down ? `${body.name} is down` : body.name).width / 2 - 11, high - 20, 6);
  }
  if (body.down) {
    if (!body.out) drawRescue(ctx, body, world.time);
    return;
  }
  drawDial(ctx, x + r + (isOwn ? 17 : 13), topOf(body) - r, body, isOwn);
}

function drawDial(ctx, x, y, hero, isOwn) {
  const level = hero.dials[hero.law]?.level ?? 0, limit = hero.limit ?? LIMIT, unit = isOwn ? 14 : 9, half = limit * unit, wide = isOwn ? 7 : 4, isUp = level > 0;
  ctx.fillStyle = INK;
  ctx.fillRect(x - wide / 2 - 2, y - half - 2, wide + 4, half * 2 + 4);
  if (isOwn) for (const [way, tone] of [[-1, HIGH], [1, LOW]]) {
    const tip = y + way * (half + 12), isFull = way < 0 === isUp && Math.abs(level) > limit * 0.85;
    polygon(ctx, [[x, tip], [x - 6, tip - way * 8], [x + 6, tip - way * 8]]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = isFull ? "#fff" : tone;
    ctx.fill();
  }
  ctx.fillStyle = isUp ? HIGH : LOW;
  ctx.fillRect(x - wide / 2, y, wide, clamp(-level, -limit, limit) * unit);
  ctx.fillStyle = "#fff";
  ctx.fillRect(x - wide / 2 - 2, y - 1, wide + 4, 2);
}

function drawState(ctx, body) {
  const [law, dial] = Object.entries(body.dials).find(([, { level }]) => Math.abs(level) > 0.5) ?? [];
  const below = (body.y + body.r) * TILT + 18;
  if (dial) label(ctx, dial.level > 0 ? LAWS[law].high : LAWS[law].low, body.x, below, dial.level > 0 ? HIGH : LOW);
  else if (body.weak) label(ctx, "weak", body.x, below, "#f4efe2");
}

function drawAlarm(ctx, hero, width, height, time) {
  const share = hero.down ? 1 : clamp(1 - hero.hp / (hero.maxHp * 0.35), 0, 1);
  if (share <= 0) return;
  const key = `alarm ${Math.round(width)} ${Math.round(height)}`;
  const glow = keep(key, () => {
    const made = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.45, width / 2, height / 2, Math.hypot(width, height) * 0.55);
    made.addColorStop(0, "#8c152000");
    made.addColorStop(1, "#8c1520");
    return made;
  });
  ctx.globalAlpha = share * (isCalm() ? 0.5 : 0.45 + Math.sin(time * 5) * 0.1);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 1;
}

function drawWayTo(ctx, { x, y }, width, height) {
  const edge = 34, spot = { x: clamp(x, edge, width - edge), y: clamp(y, edge, height - edge) };
  if (Math.hypot(x - spot.x, y - spot.y) < 30) return;
  ctx.save();
  ctx.translate(spot.x, spot.y);
  ctx.rotate(Math.atan2(y - spot.y, x - spot.x));
  polygon(ctx, [[20, 0], [-12, -17], [-4, 0], [-12, 17]]);
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = DANGER;
  ctx.fill();
  ctx.restore();
}
