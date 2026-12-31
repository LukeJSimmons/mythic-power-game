const markTone = (tone) => ({ power: SIGNAL.high, high: SIGNAL.high, low: SIGNAL.low, foe: SIGNAL.danger, react: SIGNAL.reaction, shock: PAINT.bark, crash: PAINT.clay, miss: PAINT.stoneDark })[tone];
function paintWake(ctx, world, { x, y, angle, life }, age) {
  const fade = 1 - age, wide = 9 + Math.min(1, age * life) * 8, before = ctx.globalAlpha;
  ctx.globalAlpha = 0.25 + fade * 0.6;
  for (const side of [-1, 1]) {
    const out = angle + (side * Math.PI) / 2, at = (far, back) => [x + Math.cos(out) * far - Math.cos(angle) * back, (y + Math.sin(out) * far - Math.sin(angle) * back) * PAINT_SQUASH];
    paintLine(ctx, [at(wide, 0), at(wide + 3, 16)], PAINT.wall, 3);
  }
  ctx.globalAlpha = before;
}
const MARK_FLAT = { area: paintArea, pulse: paintPulse, dust: paintDust, fan: paintFan, made: (...all) => paintMadeMark(...all), wake: (...all) => paintWake(...all) };
const MARK_HIGH = { flow: paintFlow, lob: paintLob, chips: (...all) => paintChips(...all), yield: (...all) => paintYield(...all) };
const BODY_TOP = { tree: 86, stump: 22, log: 32, crop: 50, fish: 14, boulder: 50, reed: 52, cloudreed: 80, bale: 40, ironstone: 34, shell: 20, rock: 38, chunk: 22, hero: 60, hound: 48, archer: 66, brute: 96, soil: 8, stone: 24, shot: 12 };

const paintFlatten = (points) => points.map(({ x, y }) => [x, y * PAINT_SQUASH]);
const paintHighest = (body) => (body.made ? madeTop(body) : (BODY_TOP[body.kind] ?? (body.r || 16) * 2) * (body.size ?? 1)) * (body.scale || 1) * paintHighFactor(body);
const paintTop = (body) => (body.y - (body.z || 0)) * PAINT_SQUASH - paintHighest(body);
const paintAge = (world, mark) => clamp((world.time - mark.born) / mark.life, 0, 1);

function paintChange(body) {
  let strongest = null;
  for (const law in body.dials) if (Math.abs(body.dials[law].level) > Math.abs(strongest?.level ?? 0.12)) strongest = body.dials[law];
  return strongest;
}

const SIGNS = { most: 16, mostSmall: 10, room: 46, fresh: 1.5, wounds: 10, lingers: 4 };
function signLeft(world, sign, until, old) {
  sign.until = until ?? (old?.until > world.time ? old.until : Infinity);
  sign.setAt = old && sign.until <= old.until + 0.001 ? old.setAt : world.time;
  sign.left = world.time - sign.setAt < BEND_SHOWS.waits ? 1 : bendLeft(world, sign.until);
}
const signRank = (world, sign, old, time) => {
  const { body, level } = sign, isOwn = body === world.hero;
  sign.at = old && Math.abs(old.level - level) < 0.01 ? old.at : time;
  return (isOwn ? 2 : 0) + (body.kind === "hero" ? 0.6 : 0) + (body.isHostile ? 0.6 : 0) + Math.abs(level) * 0.3 + Math.max(0, 1 - gap(body, world.hero) / 700) + Math.max(0, 1 - (time - sign.at) / SIGNS.fresh) * 0.5 + (old?.isPicked ? 0.2 : 0);
};

function paintPick(world, seen, life, before, unit) {
  const signs = new Map(), list = [], picked = [], most = unit > 1.1 ? SIGNS.mostSmall : SIGNS.most;
  for (const body of seen) {
    const dial = paintChange(body), old = before?.signs.get(body.id);
    if (!dial) continue;
    const sign = { body, level: dial.level, at: world.time, isPicked: false };
    signLeft(world, sign, dial.until, old);
    sign.rank = signRank(world, sign, old, world.time);
    signs.set(body.id, sign);
    list.push(sign);
  }
  for (const sign of list.sort((a, b) => b.rank - a.rank)) {
    const { body, level } = sign, isDanger = body.isHostile || body.kind === "hero";
    if (!isDanger && picked.length >= most) continue;
    const isCrowded = !isDanger && picked.some((one) => {
      const room = SIGNS.room * unit * (one.level > 0 === level > 0 ? 1 : 0.55);
      return Math.abs(one.body.x - body.x) < room && Math.hypot(one.body.x - body.x, (one.body.y - body.y) * PAINT_SQUASH) < room;
    });
    if (isCrowded) continue;
    sign.isPicked = true;
    picked.push(sign);
  }
  const wounds = [];
  for (const body of seen) {
    if (body.house || body.made || !(body.hp > 0) || !Number.isFinite(body.maxHp) || body.hp > body.maxHp - 0.01 || body.down) continue;
    const since = world.time - (life.known.get(body.id)?.struckAt ?? -9), far = gap(body, world.hero), isOwn = body === world.hero;
    const fresh = clamp((SIGNS.lingers - since) * 2, 0, 1), near = isOwn ? 0 : clamp((170 - far) / 40, 0, 1) * 0.75;
    const shown = body.isHostile || (body.kind === "hero" && !isOwn) ? 1 : Math.max(fresh, near);
    if (shown > 0) wounds.push({ body, shown, rank: far - (body.isHostile || body.kind === "hero" ? 2000 : 0) - fresh * 400 });
  }
  const calm = wounds.sort((a, b) => a.rank - b.rank).filter(({ body }, i) => i < SIGNS.wounds || body.isHostile || body.kind === "hero");
  return { signs, list, picked, wounds: new Map(calm.map(({ body, shown }) => [body, shown])) };
}

function paintUnder(ctx, world, seen, view, aim, distance, picks) {
  for (const body of seen) if (body.made) paintMadeReach(ctx, body);
  for (const body of seen) if (body.make) paintItemRing(ctx, body);
  for (const hero of world.players) paintCarriedGround(ctx, hero);
  for (const hero of world.players) paintBendGround(ctx, world, hero);
  if (Number.isFinite(aim) && !world.hero.down && !world.hero.placing) paintAim(ctx, world.areaOf(world.hero, aim, distance));
  for (const hero of world.players) if (hero === world.hero || hero.dashing) paintMovement(ctx, world, hero, hero === world.hero ? aim ?? 0 : hero.facing, distance);
  paintSigns(ctx, picks);
  for (const mark of world.marks) if (MARK_FLAT[mark.type] && !paintIsWarning(mark)) {
    ctx.globalAlpha = 1;
    MARK_FLAT[mark.type](ctx, world, mark, paintAge(world, mark));
  }
  paintDangers(ctx, world, seen);
  ctx.globalAlpha = 1;
}

function paintSigns(ctx, { list, picked }) {
  for (const isHigh of [true, false]) {
    const quiet = list.filter((sign) => !sign.isPicked && sign.level > 0 === isHigh);
    if (!quiet.length) continue;
    ctx.beginPath();
    for (const { body } of quiet) {
      const r = Math.max(9, body.r), y = body.y * PAINT_SQUASH;
      ctx.moveTo(body.x + r, y);
      ctx.ellipse(body.x, y, r, r * 0.55, 0, 0, PAINT_FULL);
    }
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = isHigh ? SIGNAL.high : SIGNAL.low;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  for (const { body, level, left } of picked) {
    const r = Math.max(11, body.r * 1.25), tone = bendTone(level), y = body.y * PAINT_SQUASH, wide = body.kind === "crop" ? 2.5 : 4;
    if (left < 1) {
      ctx.globalAlpha = 0.25;
      paintRing(ctx, body.x, y, r, r * 0.55, tone, wide * 0.6);
    }
    ctx.globalAlpha = Math.min(1, 0.4 + Math.abs(level) * 0.6);
    paintPart(ctx, body.x, y, r, r * 0.55, left, tone, wide);
  }
  ctx.globalAlpha = 1;
}

const paintIsWarning = (mark) => mark.type === "ring" || (mark.type === "fan" && mark.warning);
function paintDangers(ctx, world, seen) {
  for (const body of seen) if (body.windupLeft > 0 && !body.warning) {
    ctx.beginPath();
    traceWindup(ctx, body);
    paintDanger(ctx, clamp(1 - body.windupLeft / (body.windup || 0.5), 0, 1));
  }
  for (const mark of world.marks) if (paintIsWarning(mark)) {
    ctx.beginPath();
    traceWarning(ctx, mark);
    paintDanger(ctx, paintAge(world, mark));
  }
}
function paintDangerRims(ctx, world, seen) {
  ctx.beginPath();
  for (const body of seen) if (body.windupLeft > 0 && !body.warning) traceWindup(ctx, body);
  for (const mark of world.marks) if (paintIsWarning(mark)) traceWarning(ctx, mark);
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = SIGNAL.danger;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function movementShows(world, hero, aim, distance) {
  const needs = { leap: "leaping", dive: "divesTo" }[hero.power?.movementId];
  if (hero.dashing && needs && !hero[needs]) return [];
  return hero.power?.movement?.shows?.(world, hero, aim, distance) ?? [];
}
function paintMovement(ctx, world, hero, aim, distance) {
  if (hero.down) return;
  const isWaiting = !hero.dashing && (hero.ready?.dash ?? 0) > world.time;
  for (const { type, x, y, r, to, angle } of movementShows(world, hero, aim, distance)) {
    ctx.globalAlpha = isWaiting ? 0.2 : 0.55;
    if (type === "spot") paintRing(ctx, x, y * PAINT_SQUASH, r, r * PAINT_SQUASH, PAINT.bark, 2.5);
    else if (type === "rope") paintLine(ctx, [[hero.x, (hero.y - hero.z) * PAINT_SQUASH - 20], [to.x, (to.y - (to.z || 0)) * PAINT_SQUASH - 10]], PAINT.bark, 4);
    else if (type === "plough") {
      const nose = ahead(hero, angle, hero.r * 2.4), left = ahead(hero, angle, hero.r * 0.4, -hero.r * 1.5), right = ahead(hero, angle, hero.r * 0.4, hero.r * 1.5);
      paintLine(ctx, paintFlatten([left, nose, right]), PAINT.bark, 6);
    }
  }
  ctx.globalAlpha = 1;
}

function paintAim(ctx, { points }) {
  paintTrace(ctx, paintFlatten(points));
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = PAINT.bark;
  ctx.fill("evenodd");
  ctx.globalAlpha = 0.32;
  ctx.setLineDash([3, 9]);
  ctx.strokeStyle = PAINT.bark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

function traceWindup(ctx, foe) {
  const y = foe.y * PAINT_SQUASH, angle = foe.facing || 0;
  if (foe.ranged) {
    const tip = ahead(foe, angle, 330);
    ctx.moveTo(foe.x, y);
    ctx.lineTo(tip.x, tip.y * PAINT_SQUASH);
  } else {
    const reach = (foe.reach || 40) * (foe.scale || 1) + (foe.r || 20) + 14, center = ahead(foe, angle, reach * 0.62);
    ctx.moveTo(center.x + reach * 0.72, center.y * PAINT_SQUASH);
    ctx.ellipse(center.x, center.y * PAINT_SQUASH, reach * 0.72, reach * 0.72 * 0.62, 0, 0, PAINT_FULL);
  }
}

function paintArea(ctx, world, mark, age) {
  if (!mark.points?.length) return;
  paintTrace(ctx, paintFlatten(mark.points));
  const tone = markTone(mark.tone) ?? SIGNAL.high, fade = 1 - age;
  ctx.globalAlpha = fade * (mark.tone === "miss" ? 0.15 : 0.45);
  ctx.fillStyle = tone;
  ctx.fill("evenodd");
  ctx.globalAlpha = fade;
  paintRim(ctx, mark.tone, tone, mark.tone === "miss" ? 2.5 : 4);
}

function paintRim(ctx, name, tone, width) {
  if (name === "react") {
    ctx.strokeStyle = PAINT.bark;
    ctx.lineWidth = width + 4;
    ctx.stroke();
  }
  ctx.strokeStyle = tone;
  ctx.lineWidth = width;
  ctx.stroke();
}

function paintPulse(ctx, world, mark, age) {
  const r = (mark.r || 40) * (0.35 + 0.65 * (1 - (1 - age) ** 3)), tone = markTone(mark.tone) ?? mark.tone ?? SIGNAL.high;
  ctx.beginPath();
  ctx.ellipse(mark.x, mark.y * PAINT_SQUASH, r, r * PAINT_SQUASH, 0, 0, PAINT_FULL);
  ctx.globalAlpha = (1 - age) * 0.15;
  ctx.fillStyle = tone;
  ctx.fill();
  ctx.globalAlpha = 1 - age;
  paintRim(ctx, mark.tone, tone, 5 - age * 3);
}

function paintDust(ctx, world, mark, age) {
  ctx.globalAlpha = (1 - age) * 0.6;
  const r = (mark.r || 10) * (0.7 + age * 0.7);
  for (const side of [-0.6, 0, 0.6]) paintOval(ctx, mark.x + side * r, mark.y * PAINT_SQUASH - age * 14 - Math.abs(side) * 3, r * 0.55, r * 0.45, PAINT.stoneLight);
}

function paintDanger(ctx, age) {
  ctx.globalAlpha = 0.12 + age * 0.2;
  ctx.fillStyle = SIGNAL.danger;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = SIGNAL.danger;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.setLineDash([]);
}

const fanPoints = ({ x, y, angle, reach, width }) => [{ x, y }, ...Array.from({ length: 9 }, (_, i) => ahead({ x, y }, angle + ((i - 4) / 4) * width, reach))];
function traceWarning(ctx, mark) {
  if (mark.type === "fan") {
    paintFlatten(fanPoints(mark)).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    return ctx.closePath();
  }
  ctx.moveTo(mark.x + mark.r, mark.y * PAINT_SQUASH);
  ctx.ellipse(mark.x, mark.y * PAINT_SQUASH, mark.r, mark.r * PAINT_SQUASH, 0, 0, PAINT_FULL);
}

function paintFan(ctx, world, mark, age) { paintArea(ctx, world, { points: fanPoints(mark), tone: mark.tone }, age * 0.7); }

const CHIPS = {
  sawbench: (ctx, size) => paintBox(ctx, -size, -size / 3, size * 2, size * 0.7, 1, PAINT.woodLight),
  kiln: (ctx, size) => paintPoly(ctx, [[0, -size], [size * 0.8, size * 0.6], [-size * 0.8, size * 0.6]], SIGNAL.high, 2),
  loom: (ctx, size) => paintLine(ctx, [[-size, 0], [-size / 3, -size / 2], [size / 3, size / 2], [size, 0]], PAINT.cream, 3),
  rack: (ctx, size) => paintPoly(ctx, [[0, -size * 1.2], [size * 0.6, size * 0.3], [0, size * 0.8], [-size * 0.6, size * 0.3]], PAINT.water, 2),
};

function paintChips(ctx, world, mark, age) {
  const away = paintIsCalm() ? 0.4 : age;
  ctx.globalAlpha = 1 - age * age;
  for (let i = 0; i < 9; i++) {
    const angle = -Math.PI * (0.05 + (i * 0.9) / 8), far = 16 + away * (38 + (i % 3) * 12);
    ctx.save();
    ctx.translate(mark.x + Math.cos(angle) * far, mark.y * PAINT_SQUASH - 30 + Math.sin(angle) * far + away * away * 50);
    ctx.rotate(i + away * 6);
    (CHIPS[mark.kind] ?? CHIPS.sawbench)(ctx, 5.5);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function paintYield(ctx, world, mark, age) {
  const y = mark.y * PAINT_SQUASH - 70 - (paintIsCalm() ? 30 : Math.min(1, age * 2.5) * 44);
  ctx.globalAlpha = Math.min(1, (1 - age) * 3);
  if (mark.item) {
    ctx.save();
    ctx.translate(mark.x, y);
    ctx.scale(2, 2);
    paintChunk(ctx, { item: mark.item, id: 0 }, { time: 0 });
    ctx.restore();
  }
  paintText(ctx, mark.text, mark.x, y - 34, 22, PAINT.wheatLight, PAINT.bark);
  ctx.globalAlpha = 1;
}

// Solid against hollow, so progress reads without colour.
function paintProgress(ctx, world, seen, size) {
  for (const body of seen) {
    if (!(body.worked > 0) || body.gone) continue;
    const wide = 20 * size, high = 11 * size, y = body.y * PAINT_SQUASH + 16;
    for (let i = 0; i < STATION.work; i++) {
      const x = body.x + (i - STATION.work / 2) * (wide + 3 * size), full = clamp(body.worked - i, 0, 1);
      paintBox(ctx, x, y, wide, high, 2, PAINT.bark);
      paintBox(ctx, x + 2 * size, y + 2 * size, wide - 4 * size, high - 4 * size, 1, PAINT.cream);
      if (full > 0) paintBox(ctx, x, y, wide * full, high, 2, PAINT.bark);
    }
    if (body.making) paintText(ctx, goodsWords(body.making), body.x, y + high + 15 * size, 14 * size, PAINT.cream, PAINT.bark);
  }
}

function paintOver(ctx, world, seen, view, unit, picks, reason) {
  paintBendLinks(ctx, world);
  paintDangerRims(ctx, world, seen);
  ctx.globalAlpha = 1;
  const arrows = [], size = Math.sqrt(unit), heads = new Map();
  const rise = (body, room) => {
    const top = heads.get(body) ?? paintTop(body) - 5;
    heads.set(body, top - room);
    return top;
  };
  paintWounds(ctx, [...picks.wounds].map(([body, shown]) => ({ body, shown, y: rise(body, 9 * size) - 2 })), size);
  for (const { body, level } of picks.picked) arrows.push({ x: body.x, y: rise(body, (Math.abs(level) > 0.9 ? 24 : 15) * size) - 4, level, size: size * (body.kind === "crop" ? 0.65 : 1) });
  paintArrows(ctx, arrows);
  paintProgress(ctx, world, seen, size);
  paintBendHeads(ctx, world, rise, size);
  paintAlerts(ctx, seen.filter((body) => body.windupLeft > 0).map((body) => [body.x, rise(body, 26 * size)]), size);
  for (const mark of world.marks) if (MARK_HIGH[mark.type]) {
    ctx.globalAlpha = 1;
    MARK_HIGH[mark.type](ctx, world, mark, paintAge(world, mark));
  }
  paintWords(ctx, world, view, unit, heads, reason);
  ctx.globalAlpha = 1;
}

function paintAlerts(ctx, spots, size) {
  if (!spots.length) return;
  ctx.beginPath();
  for (const [x, y] of spots) {
    ctx.moveTo(x, y - 21 * size);
    ctx.lineTo(x + 10.5 * size, y - 3 * size);
    ctx.lineTo(x - 10.5 * size, y - 3 * size);
    ctx.closePath();
  }
  for (const [colour, width] of [[PAINT.wall, 9], [SIGNAL.danger, 3]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * size;
    ctx.stroke();
  }
  ctx.fillStyle = SIGNAL.danger;
  ctx.fill();
  ctx.beginPath();
  for (const [x, y] of spots) {
    ctx.moveTo(x, y - 15.5 * size);
    ctx.lineTo(x, y - 10 * size);
    ctx.moveTo(x, y - 5 * size);
    ctx.lineTo(x, y - 4.9 * size);
  }
  ctx.strokeStyle = PAINT.wall;
  ctx.stroke();
}

function paintArrows(ctx, arrows) {
  for (const isHigh of [true, false]) {
    const some = arrows.filter(({ level }) => level > 0 === isHigh), way = isHigh ? -1 : 1;
    if (!some.length) continue;
    ctx.beginPath();
    for (const { x, y, level, size } of some) for (let i = 0; i < (Math.abs(level) > 0.9 ? 2 : 1); i++) {
      const at = y - (i * 10 + 3) * size;
      ctx.moveTo(x - 7 * size, at - 3.5 * way * size);
      ctx.lineTo(x, at + 3.5 * way * size);
      ctx.lineTo(x + 7 * size, at - 3.5 * way * size);
    }
    for (const [colour, width] of [[PAINT.wall, 8], [isHigh ? SIGNAL.high : SIGNAL.low, 4]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
}

const woundTone = (body) => (body.isHostile ? SIGNAL.danger : body.kind === "hero" ? HOODS[3][0] : PAINT.clay);
const woundWide = (body, size) => clamp((body.r || 16) * 1.9, 26, 76) * size;
function paintWounds(ctx, wounds, size) {
  const high = 5 * size, groups = new Map();
  for (const wound of wounds) {
    const key = `${woundTone(wound.body)}${wound.shown.toFixed(1)}`;
    groups.has(key) ? groups.get(key).push(wound) : groups.set(key, [wound]);
  }
  const fill = (colour, group, grow, share) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (const { body, y } of group) {
      const wide = woundWide(body, size);
      ctx.roundRect(body.x - wide / 2 - grow, y - high / 2 - grow, (share ? Math.max(high, wide * clamp(body.hp / body.maxHp, 0, 1)) : wide) + grow * 2, high + grow * 2, high / 2 + grow);
    }
    ctx.fill();
  };
  for (const group of groups.values()) {
    ctx.globalAlpha = group[0].shown;
    fill(PAINT.bark, group, 1.5, false);
    fill(PAINT.wall, group, 0, false);
    fill(woundTone(group[0].body), group, 0, true);
  }
  ctx.globalAlpha = 1;
}

const WORDS = { font: 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif', most: 14, few: 8, same: 3, numbers: 8, tries: 8, lifts: new WeakMap(), wide: new Map() };
const wordFont = (size) => `800 ${Math.round(size * 10) / 10}px ${WORDS.font}`;
let lawWords;
const isLawWord = (text) => (lawWords ??= new Set(Object.values(LAWS).flatMap(({ low, high }) => [low, high]))).has(text);

function paintWide(ctx, text, size) {
  ctx.font = wordFont(size);
  const key = `${ctx.font}|${text}`;
  if (WORDS.wide.size > 400) WORDS.wide.clear();
  if (!WORDS.wide.has(key)) WORDS.wide.set(key, ctx.measureText(text).width);
  return WORDS.wide.get(key);
}

function paintText(ctx, text, x, y, size, colour, rim = PAINT.wall) {
  ctx.font = wordFont(size);
  ctx.textAlign = "center";
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(5, size * 0.32);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function wordLook({ type, text, high, tone, life, foe, z = 0, x, y, body }, world, age, heads) {
  if (type === "number") return { x: x + 16, y: (y - z) * PAINT_SQUASH - 16 - age * 24, size: 15 + Math.min(12, Number(text) / 4 || 0), colour: foe ? PAINT.bark : SIGNAL.danger, rank: foe ? 0 : 2 };
  const isOwn = body === world.hero, at = { x: body.x, y: (heads.get(body) ?? paintTop(body)) - 16 - age * 16, rank: isOwn ? 3 : 1 };
  if (tone === "react") return { ...at, size: 20, colour: SIGNAL.reaction, rim: PAINT.bark, rank: at.rank + 0.6 };
  if (tone) return { ...at, size: 17, colour: markTone(tone) ?? PAINT.bark, rank: at.rank + 1 };
  if (isLawWord(text)) return { ...at, size: 16, colour: high ? SIGNAL.high : SIGNAL.low };
  if (high && life >= 2) return { ...at, size: 23, colour: PAINT.wheatLight, rim: PAINT.bark, rank: 4 };
  return { ...at, size: 16, colour: PAINT.bark };
}

function wordLines(ctx, text, size, most) {
  const wide = paintWide(ctx, text, size);
  if (wide <= most || !text.includes(" ")) return { lines: [text], wide };
  const breaks = [...text].flatMap((letter, i) => (letter === " " ? [i] : [])), at = breaks.reduce((best, one) => (Math.abs(one - text.length / 2) < Math.abs(best - text.length / 2) ? one : best));
  const lines = [text.slice(0, at), text.slice(at + 1)];
  return { lines, wide: Math.max(...lines.map((line) => paintWide(ctx, line, size))) };
}

function chooseWords(world, view, unit, heads) {
  const words = [], seen = new Map(), { hero } = world;
  let numbers = 0;
  for (const mark of world.marks) {
    if (mark.type !== "word" && mark.type !== "number") continue;
    if (mark.body === hero && hero.placing && !hero.placing.ok && mark.text === hero.placing.why) continue;
    const age = paintAge(world, mark), look = wordLook(mark, world, age, heads);
    if (mark.body !== hero && (look.x < view.left - 40 || look.x > view.right + 40 || look.y < view.top - 40 || look.y > view.bottom + 60)) continue;
    words.push({ ...look, mark, age, size: look.size * unit, order: look.rank - Math.hypot(look.x - hero.x, look.y - hero.y * PAINT_SQUASH) / 600 });
  }
  return words.sort((a, b) => b.order - a.order).filter(({ mark: { type, text, body }, rank }) => {
    if (type === "number" && rank < 2) return ++numbers <= WORDS.numbers;
    if (rank >= 2 || body === hero) return true;
    seen.set(text, (seen.get(text) ?? 0) + 1);
    return seen.get(text) <= WORDS.same;
  }).slice(0, unit > 1 ? WORDS.few : WORDS.most).sort((a, b) => a.mark.born - b.mark.born);
}

function paintWords(ctx, world, view, unit, heads, reason) {
  const taken = reason ? [reason] : [], room = 8 * unit, most = Math.min((view.right - view.left) * 0.72, 330 * unit);
  for (const hero of world.players) if (hero !== world.hero && hero.name) taken.push({ x: hero.x, y: paintTop(hero) - 40, w: paintWide(ctx, hero.name, 15 * unit), h: 20 * unit });
  for (const { x, y, size, colour, rim, mark, age, rank } of chooseWords(world, view, unit, heads)) {
    const text = String(mark.text), { lines, wide } = wordLines(ctx, text, size, most), tall = size * 1.1 * lines.length;
    const at = { x: clamp(x, view.left + wide / 2 + room, Math.max(view.left + wide / 2 + room, view.right - wide / 2 - room)), w: wide + 6, h: tall };
    const fits = (lift) => clamp(y - tall / 2 - lift, view.top + tall / 2 + room, view.bottom - tall / 2 - room);
    let lift = WORDS.lifts.get(mark) ?? 0, tries = 0, way = 1;
    for (at.y = fits(lift); tries < WORDS.tries; tries++) {
      const other = taken.find((one) => Math.abs(one.x - at.x) < (one.w + at.w) / 2 && Math.abs(one.y - at.y) < (one.h + at.h) / 2 - 0.5);
      if (!other) break;
      const goal = other.y - way * (other.h + at.h) / 2;
      if (way > 0 && goal < view.top + tall / 2 + room) {
        way = -1;
        continue;
      }
      lift = y - tall / 2 - goal;
      at.y = goal;
    }
    if (tries === WORDS.tries && rank < 2) continue;
    WORDS.lifts.set(mark, lift);
    taken.push(at);
    ctx.globalAlpha = Math.min(1, (1 - age) * 2.5);
    lines.forEach((line, i) => paintText(ctx, line, at.x, at.y - tall / 2 + size * (0.85 + i * 1.1), size, colour, rim));
  }
}

function paintFlow(ctx, world, { from, to, tone }, age) {
  const lift = (one) => (one.y - (one.z || 0)) * PAINT_SQUASH - 18, colour = markTone(tone) ?? tone ?? SIGNAL.high;
  const [ax, ay, bx, by] = [from.x, lift(from), to.x, lift(to)];
  ctx.globalAlpha = 1 - age * 0.6;
  for (let i = 0; i < 6; i++) {
    const along = clamp(age * 1.4 - i * 0.07, 0, 1);
    paintOval(ctx, ax + (bx - ax) * along, ay + (by - ay) * along - Math.sin(along * Math.PI) * 22, 5 - i * 0.6, 5 - i * 0.6, colour);
  }
}

function paintLob(ctx, world, { from, to }, age) {
  const x = from.x + (to.x - from.x) * age, y = (from.y + (to.y - from.y) * age) * PAINT_SQUASH;
  paintShadow(ctx, x, y, 9);
  paintOval(ctx, x, y - 26 - Math.sin(age * Math.PI) * 80 - (from.z || 0) * PAINT_SQUASH * (1 - age), 9, 9, SIGNAL.high);
}

function paintWind(ctx, world, view) {
  const { gust, time } = world;
  if (!gust) return;
  const isComing = time < gust.from, strong = isComing ? 0.4 : clamp((gust.until - time) * 3, 0, 1), pace = isComing ? 130 : 620;
  const x = Math.cos(gust.angle), y = Math.sin(gust.angle) * PAINT_SQUASH, wide = view.right - view.left + 300, high = view.bottom - view.top + 300;
  const wrap = (value, size) => ((value % size) + size) % size;
  ctx.globalAlpha = strong * 0.85;
  for (let i = 0; i < 26; i++) {
    const left = view.left - 150 + wrap(paintNoise(i, 1) * wide + x * time * pace - view.left, wide), top = view.top - 150 + wrap(paintNoise(i, 2) * high + y * time * pace - view.top, high);
    if (!MAP.isRidge(left, top / PAINT_SQUASH)) continue;
    const long = 70 + paintNoise(i, 3) * 90;
    paintLine(ctx, [0, 1, 2, 3, 4, 5, 6].map((step) => {
      const along = (step / 6) * long, side = Math.sin(step * 1.1 + i + time * 3) * 5;
      return [left + x * along - y * side, top + y * along + x * side];
    }), PAINT.wall, 4);
  }
  ctx.globalAlpha = 1;
}
