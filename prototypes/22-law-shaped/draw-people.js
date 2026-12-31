const DRAW_PERSON = { hero: paintHero, hound: paintHound, archer: paintArcher, brute: paintBrute };
const paintIsLeft = (body) => Math.cos(body.facing || 0) < 0;

function paintHero(ctx, body, world) {
  const look = body.hood ?? Math.max(0, world.players.indexOf(body)), [dark, light] = lookCloak(body) ?? HOODS[look % HOODS.length];
  const speed = Math.hypot(body.vx, body.vy), step = speed > 30 && body.z < 4 ? Math.abs(Math.sin(world.time * 11)) * 3.5 : 0;
  const side = Math.cos(body.facing || 0) * 5, isAway = Math.sin(body.facing || 0) < -0.75;
  paintBack(ctx, body, world);
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-17, 0);
  ctx.quadraticCurveTo(-18, -34 - step, 0, -38 - step);
  ctx.quadraticCurveTo(18, -34 - step, 17, 0);
  ctx.quadraticCurveTo(0, 8, -17, 0);
  ctx.fill();
  ctx.translate(0, -step);
  paintOval(ctx, 0, -40, 16, 16, dark);
  paintOval(ctx, -3, -45, 9, 9, light);
  paintScarf(ctx, body);
  if (isAway) return paintHat(ctx, body, world);
  paintOval(ctx, side, -37, 9.5, 9.5, PAINT.face);
  paintOval(ctx, side * 1.4 - 3, -37, 1.7, 1.7, PAINT.bark);
  paintOval(ctx, side * 1.4 + 3, -37, 1.7, 1.7, PAINT.bark);
  paintHat(ctx, body, world);
}

function paintHound(ctx, body, world) {
  if (paintIsLeft(body)) ctx.scale(-1, 1);
  const run = Math.hypot(body.vx, body.vy) > 30 ? Math.sin(world.time * 14 + body.id) * 4 : 0;
  if (body.windupLeft > 0) ctx.transform(1.06, 0, 0, 0.86, -4, 0);
  paintPoly(ctx, [[-30, -4 + run * 0.4], [-38, -30 + run], [-18, -24], [8, -28], [16, -44], [24, -31], [42, -20], [26, -10], [20 + run, 0], [12, -8], [-14, -8], [-22 - run, 0]], PAINT.foe, 3);
  paintPoly(ctx, [[-24, -20], [6, -25], [10, -18], [-18, -15]], PAINT.foeLight);
  paintOval(ctx, 25, -22, 2.8, 2.8, PAINT.eye);
}

function paintArcher(ctx, body) {
  if (paintIsLeft(body)) ctx.scale(-1, 1);
  const drawn = body.windupLeft > 0 ? 9 : 2;
  paintPoly(ctx, [[-15, 0], [-17, -30], [-8, -44], [-12, -62], [2, -52], [13, -58], [12, -36], [15, 0], [4, -5], [-5, -5]], PAINT.foe, 4);
  paintPoly(ctx, [[-11, -28], [-5, -40], [5, -40], [-2, -26]], PAINT.foeLight);
  paintOval(ctx, 3, -43, 2.4, 2.4, PAINT.eye);
  paintOval(ctx, 10, -43, 2.4, 2.4, PAINT.eye);
  ctx.strokeStyle = PAINT.door;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(14, -25, 19, -1.25, 1.25);
  ctx.stroke();
  paintLine(ctx, [[20, -43], [20 - drawn, -25], [20, -7]], PAINT.eye, 1.6);
}

function paintBrute(ctx, body) {
  const heave = body.windupLeft > 0 ? 7 : 0, look = Math.cos(body.facing || 0) * 5;
  paintPoly(ctx, [[-38, 0], [-46, -46 - heave], [-26, -70 - heave], [-34, -92 - heave], [-10, -78 - heave], [10, -78 - heave], [34, -92 - heave], [26, -70 - heave], [46, -46 - heave], [38, 0], [12, -8], [-12, -8]], PAINT.foe, 5);
  paintPoly(ctx, [[-32, -46], [-18, -64 - heave], [12, -64 - heave], [-6, -44]], PAINT.foeLight);
  paintOval(ctx, look - 9, -58 - heave, 3.4, 3.4, PAINT.eye);
  paintOval(ctx, look + 9, -58 - heave, 3.4, 3.4, PAINT.eye);
}

const BEND_SHOWS = { ending: 3, faint: 0.45, circleLasts: 15, orbit: 95, idol: 170, gems: 6, waits: 0.3 };
const bendTone = (level) => (level > 0 ? SIGNAL.high : SIGNAL.low);
const bendLeft = (world, until, last = BEND_SHOWS.ending) => (Number.isFinite(until) ? clamp((until - world.time) / last, 0, 1) : 1);
const bendTrust = (world, hero) => (hero === world.hero ? 1 : BEND_SHOWS.faint);
const bendList = (list) => (Array.isArray(list) ? list.filter((one) => one && !(one.body ?? one).gone) : []);

function paintPart(ctx, x, y, rx, ry, share, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + PAINT_FULL * share);
  ctx.stroke();
}

function paintStar(ctx, x, y, r, colour) {
  const points = Array.from({ length: 10 }, (_, i) => [x + Math.sin(i * Math.PI / 5) * r * (i % 2 ? 0.48 : 1), y - Math.cos(i * Math.PI / 5) * r * (i % 2 ? 0.48 : 1)]);
  paintPoly(ctx, points, PAINT.wall, 6);
  paintPoly(ctx, points, colour, 2);
}

function paintBendGround(ctx, world, hero) {
  const { bendId, forkId } = hero.power ?? {}, isOwn = hero === world.hero;
  for (const { x, y, r, level, until } of hero.circles ?? []) {
    const tone = bendTone(level), deep = y * PAINT_SQUASH, left = bendLeft(world, until, BEND_SHOWS.circleLasts);
    ctx.globalAlpha = 0.16;
    paintOval(ctx, x, deep, r, r * PAINT_SQUASH, tone);
    ctx.globalAlpha = 0.3;
    if (left < 1) paintRing(ctx, x, deep, r, r * PAINT_SQUASH, tone, 3);
    ctx.globalAlpha = 0.9;
    paintPart(ctx, x, deep, r, r * PAINT_SQUASH, left, tone, 4);
  }
  ctx.globalAlpha = 1;
  if (hero.anchor) {
    const x = hero.anchor.x, y = hero.anchor.y * PAINT_SQUASH;
    paintShadow(ctx, x, y, 11);
    paintLine(ctx, [[x, y], [x, y - 20]], PAINT.bark, 6);
    paintOval(ctx, x, y - 23, 7, 7, PAINT.wheat);
  }
  if (!isOwn || hero.down) return;
  if (bendId === "distance" && !hero.anchor) {
    const near = bendTone(hero.isTurned ? 1 : -1), far = bendTone(hero.isTurned ? -1 : 1), r = (hero.bend.near + hero.bend.far) / 2, y = hero.y * PAINT_SQUASH;
    ctx.globalAlpha = bendList(hero.answers).length ? 0.6 : 0.25;
    paintRing(ctx, hero.x, y, r - 3, (r - 3) * PAINT_SQUASH, near, 3);
    paintRing(ctx, hero.x, y, r + 3, (r + 3) * PAINT_SQUASH, far, 3);
  }
  if (bendId === "distance" && forkId !== "crowd") {
    ctx.globalAlpha = 0.4;
    ctx.setLineDash([2, 11]);
    const from = hero.anchor ?? hero;
    for (const { body } of bendList(hero.answers)) paintLine(ctx, [[from.x, from.y * PAINT_SQUASH], [body.x, body.y * PAINT_SQUASH]], PAINT.bark, 4);
    ctx.setLineDash([]);
  }
  if (forkId === "idol") for (const { body } of bendList(hero.chosen)) {
    ctx.globalAlpha = 0.55;
    paintRing(ctx, body.x, body.y * PAINT_SQUASH, BEND_SHOWS.idol, BEND_SHOWS.idol * PAINT_SQUASH, bendTone(hero.isTurned ? 1 : -1), 3);
  }
  if (bendId === "orbit" && !hero.around && !hero.hurled) {
    ctx.globalAlpha = 0.22;
    paintRing(ctx, hero.x, hero.y * PAINT_SQUASH, BEND_SHOWS.orbit, BEND_SHOWS.orbit * PAINT_SQUASH, PAINT.bark, 2.5);
  }
  const { due } = skillNotes.get(hero) ?? {};
  for (const { area, at } of due ?? []) {
    paintTrace(ctx, paintFlatten(area.points));
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = SIGNAL.high;
    ctx.lineWidth = 2 + 2 * bendLeft(world, at, 0.45);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  paintReady(ctx, world, hero);
  ctx.globalAlpha = 1;
}

function paintReady(ctx, world, hero) {
  const { dash = 0, reaction = 0 } = hero.ready ?? {}, y = hero.y * PAINT_SQUASH, left = dash - world.time, r = hero.r * 1.7;
  if (left > 0) {
    ctx.globalAlpha = 0.55;
    paintPart(ctx, hero.x, y, r, r * 0.55, clamp(1 - left / world.waitFor(hero, "dash"), 0, 1), PAINT.bark, 3);
  }
  if ((hero.power?.reactionId ?? "none") === "none") return;
  const share = clamp(1 - (reaction - world.time) / REACTION.wait, 0, 1), x = hero.x - hero.r * 1.7 - 5, isFull = share >= 1, big = isFull ? 7 : 5.5, low = y + 7;
  const gem = (size) => [[x, low - size * 1.25], [x + size, low], [x, low + size * 1.25], [x - size, low]];
  ctx.globalAlpha = 1;
  paintPoly(ctx, gem(big), PAINT.bark, 4);
  ctx.globalAlpha = isFull ? 1 : 0.35;
  paintPoly(ctx, gem(big * (isFull ? 1 : share)), SIGNAL.reaction);
}

function paintBendLinks(ctx, world) {
  const high = (one) => [one.x, (one.y - (one.z || 0)) * PAINT_SQUASH - (one.kind === "hero" ? 24 : one.r)];
  for (const hero of world.players) {
    const ties = bendList(hero.ties), trust = bendTrust(world, hero), isApart = hero.power?.bend?.apart;
    ties.forEach(({ body, until }, i) => {
      const other = isApart ? ties[(i + 1) % ties.length].body : hero;
      if (other === body || (isApart && ties.length === 2 && i)) return;
      ctx.globalAlpha = trust * (0.25 + 0.6 * bendLeft(world, until));
      paintLine(ctx, [high(other), high(body)], PAINT.wood, 3.5);
    });
    if (isApart) for (const { body, until } of ties) {
      ctx.globalAlpha = trust * (0.25 + 0.6 * bendLeft(world, until));
      paintOval(ctx, ...high(body), 5, 5, PAINT.wood);
    }
    for (const [body, { level }] of hero.carriers ?? []) if (!body.gone) {
      const turn = paintIsCalm() ? 0.6 : world.time * 3 + (body.id ?? 0), wide = lawWide(body) + 9, y = (body.y - (body.z || 0)) * PAINT_SQUASH - Math.min(22, paintHighest(body) * 0.4);
      ctx.globalAlpha = trust;
      for (const half of [0, Math.PI]) {
        const x = body.x + Math.cos(turn + half) * wide, up = y + Math.sin(turn + half) * wide * 0.35;
        paintOval(ctx, x, up, 6, 6, PAINT.wall);
        paintOval(ctx, x, up, 4, 4, bendTone(level));
      }
    }
  }
  ctx.globalAlpha = 1;
}

function paintBendHeads(ctx, world, rise, size) {
  for (const hero of world.players) {
    ctx.globalAlpha = bendTrust(world, hero);
    for (const [body, marked] of hero.marked ?? []) if (marked && !body.gone) {
      const isMany = marked > BEND_SHOWS.gems, many = isMany ? 1 : marked, y = rise(body, 17 * size) - 7 * size;
      for (let i = 0; i < many; i++) paintGem(ctx, body.x + (i - (many - 1) / 2) * 12 * size - (isMany ? 10 * size : 0), y, 0.95 * size, SIGNAL.high);
      if (isMany) paintText(ctx, String(marked), body.x + 7 * size, y + 5 * size, 15 * size, SIGNAL.high);
    }
    for (const { body, at } of bendList(hero.landing)) {
      const left = bendLeft(world, at, 1.1), r = Math.max(14, body.r * 1.3) + left * 34;
      paintRing(ctx, body.x, body.y * PAINT_SQUASH, r, r * PAINT_SQUASH, SIGNAL.high, 2 + (1 - left) * 3);
    }
  }
  ctx.globalAlpha = 1;
  const { hero } = world;
  if (hero.down) return;
  if (hero.power?.bendId === "contrast") {
    const one = bendList(hero.chosen).find(({ side }) => side > 0);
    if (one) paintStar(ctx, one.body.x, rise(one.body, 22 * size) - 9 * size, 8.5 * size, bendTone(hero.isTurned ? -1 : 1));
  }
  for (const body of new Set(bendList(hero.stolen))) {
    const y = rise(body, 16 * size) - 7 * size;
    paintGem(ctx, body.x, y, 1.25 * size, PAINT.wall);
    paintGem(ctx, body.x, y, 1 * size, SIGNAL.high);
    paintGem(ctx, body.x, y, 0.5 * size, PAINT.wall);
  }
  for (const { body, law } of skillNotes.get(hero)?.kept ?? []) if (!body.gone && Math.abs(lawLevel(body, law)) > LAW_LEAST) {
    const x = body.x + lawWide(body) * 0.8 + 4, y = body.y * PAINT_SQUASH;
    paintLine(ctx, [[x, y + 3], [x + 4, y - 9]], PAINT.bark, 2.5);
    paintOval(ctx, x + 5, y - 13, 5.5, 5.5, PAINT.clay);
    paintOval(ctx, x + 3.5, y - 14.5, 1.8, 1.8, PAINT.wall);
  }
  paintGauge(ctx, world, hero, size);
}

const GAUGE = { away: 40, high: 62, wide: 11 };
const GAUGE_BENDS = {
  tide: (world, hero) => ({ isHeld: hero.heldUntil > world.time, way: Math.cos((hero.phase ?? 0) * PAINT_FULL) > 0 ? 1 : -1 }),
  stride(world, hero) {
    const isMoving = hero.wish ? Boolean(hero.wish.x || hero.wish.y) : Math.hypot(hero.vx, hero.vy) > 40;
    return { way: Math.sign(hero.bend.climbs({ dashing: hero.dashing, wish: { x: isMoving ? 1 : 0, y: 0 } })) };
  },
  steal: (world, hero) => ({ isGain: true, isHeld: hero.deliverUntil > world.time, way: 0 }),
};
function paintGauge(ctx, world, hero, size) {
  const { law, bendId } = hero.power ?? {}, level = clamp(lawLevel(hero, hero.law) / (hero.limit || 1), -1, 1);
  if (!GAUGE_BENDS[bendId] || !law || (bendId === "steal" && level < 0.05)) return;
  const { isHeld, way, isGain } = GAUGE_BENDS[bendId](world, hero), isHigh = level > 0, tone = bendTone(level);
  const half = (GAUGE.high / 2) * size, wide = GAUGE.wide * size, x = hero.x + GAUGE.away * size, y = (hero.y - (hero.z || 0)) * PAINT_SQUASH - 26, zero = isGain ? y + half : y, at = zero - level * half * (isGain ? 2 : 1);
  paintBox(ctx, x - wide / 2 - 2.5 * size, y - half - 2.5 * size, wide + 5 * size, half * 2 + 5 * size, wide, PAINT.bark);
  paintBox(ctx, x - wide / 2, y - half, wide, half * 2, wide / 2, PAINT.wall);
  paintBox(ctx, x - wide / 2, Math.min(zero, at), wide, Math.abs(at - zero), 2, tone);
  if (!isGain) paintLine(ctx, [[x - wide * 0.8, y], [x + wide * 0.8, y]], PAINT.bark, 2.5 * size);
  paintOval(ctx, x, at, wide * 0.85, wide * 0.85, PAINT.bark);
  paintOval(ctx, x, at, wide * 0.62, wide * 0.62, isHeld ? PAINT.wheatLight : tone);
  const side = x + wide * 1.5;
  if (isHeld) for (const dx of [-2.5, 2.5]) paintLine(ctx, [[side + dx * size, at - 5 * size], [side + dx * size, at + 5 * size]], PAINT.bark, 3 * size);
  else if (way) paintPoly(ctx, [[side - 5 * size, at + 3 * way * size], [side + 5 * size, at + 3 * way * size], [side, at - 5 * way * size]], PAINT.bark, 2);
  for (const [word, end, colour, isOn] of [[law.high, y - half - 9 * size, SIGNAL.high, isHigh], [law.low, y + half + 19 * size, SIGNAL.low, !isHigh]]) {
    if (isGain && !isOn) continue;
    ctx.globalAlpha = isOn ? 1 : 0.5;
    paintText(ctx, word, x, end, (isOn ? 15 : 12) * size, colour);
  }
  ctx.globalAlpha = 1;
}
