const eased = (share) => 1 - (1 - share) ** 3;
const ageOf = ({ born, life }, time) => clamp((time - born) / life, 0, 1);

const memory = { world: null, place: null, notes: new Map(), bits: [], time: 0 };
const MOST_BITS = 90;

function remember(world) {
  if (memory.world !== world || memory.place !== world.place.name || world.time < memory.time) Object.assign(memory, { world, place: world.place.name, notes: new Map(), bits: [], time: world.time });
  const passed = world.time - memory.time;
  memory.time = world.time;
  const notes = new Map();
  for (const body of world.bodies) {
    const note = memory.notes.get(body.id) ?? { x: body.x, y: body.y, stride: body.id * 1.7, speed: 0, angle: 0, body };
    if (passed > 0) {
      const dx = body.x - note.x, dy = body.y - note.y, moved = Math.hypot(dx, dy), pace = clamp(moved / passed / 200, 0, 1.2);
      if (moved < 90) {
        note.stride += (moved / Math.max(8, body.r)) * 1.15;
        note.speed += (pace - note.speed) * Math.min(1, passed * 14);
      }
    }
    Object.assign(note, { x: body.x, y: body.y, body });
    notes.set(body.id, note);
  }
  if (passed > 0) for (const [id, { body, x, y }] of memory.notes) if (!notes.has(id) && body.isFoe) leaveBits(world, body, x, y);
  memory.notes = notes;
  memory.bits = memory.bits.filter((bit) => world.time - bit.born < bit.life).slice(-MOST_BITS);
}

function leaveBits(world, body, x, y) {
  const fell = world.marks.some((mark) => mark.cause === "pit" && mark.foe && world.time - mark.born < 0.15 && Math.hypot(mark.x - x, mark.y - y) < 190);
  if (fell) {
    memory.bits.push({ type: "falling", kind: body.kind, x, y, z: body.z, r: body.r, facing: body.facing, vx: body.vx * 0.25, vy: body.vy * 0.25, born: world.time, life: 1 });
    return;
  }
  const random = chance(body.id), [main, light, dark] = clayOf(body.kind), many = isCalm() ? 3 : Math.min(12, 5 + Math.round(body.r / 6));
  for (let i = 0; i < many; i++) {
    const angle = random() * TAU, speed = 50 + random() * 150;
    memory.bits.push({ type: "shard", x, y, z: body.z + body.r * random() * 1.6, vx: Math.cos(angle) * speed + body.vx * 0.25, vy: Math.sin(angle) * speed + body.vy * 0.25, vz: 90 + random() * 190, r: body.r * (0.16 + random() * 0.24), turn: random() * 6, color: [main, light, dark, BONE][i % 4], born: world.time, life: 0.55 + random() * 0.35 });
  }
}

function drawBits(ctx, time, isFalling) {
  for (const bit of memory.bits) {
    if ((bit.type === "falling") !== isFalling) continue;
    const age = time - bit.born, share = age / bit.life;
    if (isFalling) {
      const size = bit.r * (1 - share * 0.6);
      ctx.save();
      ctx.globalAlpha = 1 - share ** 2;
      ctx.translate(bit.x + bit.vx * age, (bit.y + bit.vy * age) * TILT - bit.z + 260 * age * age);
      ctx.rotate(isCalm() ? 0 : age * 5);
      ctx.scale(size, size);
      const pen = new Figure(ctx, bit.facing);
      carveFoe(pen, { kind: bit.kind }, { stride: 0, speed: 0, ready: 0, time, isAloft: true });
      pen.finish();
      ctx.restore();
      continue;
    }
    const z = Math.max(0, bit.z + bit.vz * age - 420 * age * age), turn = bit.turn + age * 9, x = bit.x + bit.vx * age, y = (bit.y + bit.vy * age) * TILT - z;
    ctx.globalAlpha = Math.min(1, (1 - share) * 2.5);
    ctx.beginPath();
    for (const corner of [0, 1.9, 3.4, 4.7]) ctx.lineTo(x + Math.cos(turn + corner) * bit.r, y + Math.sin(turn + corner) * bit.r);
    ctx.closePath();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = bit.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const RINGS = {
  shock(ctx, { x, y, r }, age) {
    const wide = r * eased(age), random = chance(Math.round(x + y));
    oval(ctx, x, y, wide, null, TONES.shock, 9 * (1 - age) + 1);
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const angle = (i + random() * 0.6) * (TAU / 9), far = wide * (0.62 + random() * 0.3);
      let turn = angle;
      ctx.moveTo(x + Math.cos(angle) * r * 0.16, (y + Math.sin(angle) * r * 0.16) * TILT);
      for (const share of [0.45, 0.75, 1]) {
        turn += (random() - 0.5) * 0.35;
        ctx.lineTo(x + Math.cos(turn) * far * share, (y + Math.sin(turn) * far * share) * TILT);
      }
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5 * (1 - age);
    ctx.stroke();
  },
  crash(ctx, { x, y, z = 0, r }, age) {
    const wide = r * (0.5 + 0.9 * eased(age)), up = z + 14;
    polygon(ctx, star(8, wide, wide * (0.35 + age * 0.45), x).map(([dx, dy]) => [x + dx, y * TILT - up + dy * 0.85]));
    ctx.lineWidth = 5 * (1 - age) + 1;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "#fffaf0";
    ctx.fill();
  },
  react(ctx, { x, y, r }, age) {
    const wide = r * (0.5 + 1.1 * eased(age));
    oval(ctx, x, y, wide, null, INK, 9 * (1 - age));
    oval(ctx, x, y, wide, null, TONES.react, 6 * (1 - age) + 1);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (i * TAU) / 10;
      ctx.moveTo(x + Math.cos(angle) * wide * 1.12, (y + Math.sin(angle) * wide * 1.12) * TILT);
      ctx.lineTo(x + Math.cos(angle) * wide * 1.5, (y + Math.sin(angle) * wide * 1.5) * TILT);
    }
    ctx.lineWidth = 5 * (1 - age);
    ctx.stroke();
  },
};

function drawPulse(ctx, mark, time) {
  const age = ageOf(mark, time), own = RINGS[mark.tone];
  ctx.globalAlpha = 1 - age ** 2;
  if (own) own(ctx, mark, age);
  else {
    const wide = mark.r * (0.4 + 0.6 * Math.sqrt(age));
    oval(ctx, mark.x, mark.y, wide, null, INK, 8 * (1 - age));
    oval(ctx, mark.x, mark.y, wide, null, TONES[mark.tone] ?? "#fff", 5 * (1 - age) + 1);
  }
  ctx.globalAlpha = 1;
}

function drawArea(ctx, mark, time) {
  const age = ageOf(mark, time), tone = TONES[mark.tone] ?? "#fff";
  outline(ctx, mark.points);
  ctx.fillStyle = tone;
  ctx.globalAlpha = (mark.tone === "miss" ? 0.16 : 0.4) * (1 - age);
  ctx.fill();
  ctx.globalAlpha = (mark.tone === "miss" ? 0.45 : 1) * (1 - age ** 2);
  ctx.lineWidth = 7 * (1 - age) + 1;
  ctx.strokeStyle = tone;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawFan(ctx, { x, y, angle, reach, width = 0.8, tone, ...rest }, time) {
  const age = ageOf(rest, time);
  ctx.beginPath();
  for (const turn of [-1, -0.5, 0, 0.5, 1]) ctx.lineTo(x + Math.cos(angle + turn * width) * reach, (y + Math.sin(angle + turn * width) * reach) * TILT);
  ctx.lineWidth = 8 * (1 - age);
  ctx.strokeStyle = TONES[tone] ?? "#fff";
  ctx.stroke();
}

function drawDust(ctx, mark, time) {
  const age = ageOf(mark, time);
  ctx.globalAlpha = (1 - age) * 0.6;
  oval(ctx, mark.x, mark.y - age * 14, mark.r * (0.6 + age * 1.1), "#c9bfa5");
  ctx.globalAlpha = 1;
}

function drawBurst(ctx, mark, time) {
  const { x, y, r } = mark, age = ageOf(mark, time), wide = r * eased(age);
  ctx.globalAlpha = 1 - age;
  oval(ctx, x, y, wide, `${GOLD}26`, GOLD, 12 * (1 - age) + 2);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i * TAU) / 16, far = wide * (i % 2 ? 0.82 : 1);
    ctx.moveTo(x + Math.cos(angle) * wide * 0.5, (y + Math.sin(angle) * wide * 0.5) * TILT);
    ctx.lineTo(x + Math.cos(angle) * far, (y + Math.sin(angle) * far) * TILT);
  }
  ctx.lineWidth = 6 * (1 - age) + 1;
  ctx.strokeStyle = "#ffe9b0";
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPlainMark(ctx, mark, time) {
  if (mark.points) return drawArea(ctx, mark, time);
  if (mark.r && Number.isFinite(mark.x)) drawPulse(ctx, mark, time);
}

const LOW_MARKS = { burst: drawBurst, pulse: drawPulse, area: drawArea, dust: drawDust, fan: drawFan, together: drawTogether };
const HIGH_MARKS = { number: drawNumber, word: drawWord, flow: drawFlow, lob: drawLob };

function drawTogether(ctx, mark, time) {
  const age = ageOf(mark, time);
  ctx.globalAlpha = 1 - age ** 2;
  for (const share of [1, 0.72]) {
    oval(ctx, mark.x, mark.y, mark.r * share * (0.3 + 0.7 * eased(age)), share === 1 ? `${TONES.react}2c` : null, INK, 11 * (1 - age) + 2);
    oval(ctx, mark.x, mark.y, mark.r * share * (0.3 + 0.7 * eased(age)), null, share === 1 ? TONES.react : "#fff", 6 * (1 - age) + 1);
  }
  ctx.globalAlpha = 1;
}

let settled = [];
function settle(x, y, wide, tall) {
  for (let tries = 0; tries < 7; tries++) {
    const met = settled.find((one) => Math.abs(one.x - x) < (one.wide + wide) / 2 && Math.abs(one.y - y) < (one.tall + tall) / 2);
    if (!met) break;
    y = met.y - (met.tall + tall) / 2 - 1;
  }
  settled.push({ x, y, wide, tall });
  return y;
}

function drawFlow(ctx, mark, time) {
  const { from, to, tone } = mark, age = ageOf(mark, time);
  ctx.fillStyle = TONES[tone] ?? "#fff";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const along = clamp(age * 1.5 - i * 0.08, 0, 1);
    if (along === 0 || along === 1) continue;
    ctx.beginPath();
    ctx.arc(from.x + (to.x - from.x) * along, middle(from) + (middle(to) - middle(from)) * along - Math.sin(along * Math.PI) * 24, 6 - i * 0.6, 0, TAU);
    ctx.stroke();
    ctx.fill();
  }
}

function drawWord(ctx, mark, time) {
  const { body, text, high, tone } = mark, age = ageOf(mark, time), isLaw = !tone;
  const color = tone ? TONES[tone] : high ? HIGH : LOW, size = isLaw ? 15 : 18;
  const wide = text.length * size * 0.58 + (isLaw ? 22 : 0);
  if (isLaw && settled.some((one) => one.text === text && Math.hypot(one.x - body.x, one.y - middle(body)) < 85)) return;
  const wants = topOf(body) - body.r * (body.kind ? tallOf(body.kind) : 2) - (tone ? 26 : 8) - (body.kind === "hero" ? 26 : 0) - (isCalm() ? 0 : eased(age) * 12);
  const y = settle(body.x, wants, wide, size + 2);
  if (isLaw) settled.at(-1).text = text;
  ctx.globalAlpha = 1 - age ** 3;
  if (isLaw) {
    ctx.beginPath();
    const way = high ? -1 : 1, x = body.x - text.length * 4.4 - 8;
    for (const [dx, dy] of [[-6, -way * 4], [6, -way * 4], [0, way * 5]]) ctx.lineTo(x + dx, y - 5 + dy);
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  }
  label(ctx, text, body.x, y, color, size);
  ctx.globalAlpha = 1;
}

const CAUSES = { fall: "fall", crash: "crash", crush: "crushed", swell: "squeezed", merge: "burst", shock: "shockwave", hit: "hit", react: "reaction", tie: "shared", pit: "pit", shot: "arrow", tear: "torn", topple: "toppled", tread: "trodden", cut: "cut", bruise: "bruised", boom: "boom", sneak: "unheard" };

function drawNumber(ctx, mark, time, world) {
  const age = ageOf(mark, time), amount = Number(mark.text) || 0, size = clamp(12 + Math.sqrt(amount) * 1.6, 13, 27);
  ctx.globalAlpha = 1 - age ** 3;
  const text = world.training ? `${mark.text} ${CAUSES[mark.cause] ?? ""}` : String(mark.text);
  const crowd = settled.filter((one) => one.number && Math.abs(one.number.x - mark.x) < 55 && Math.abs(topOf(one.number) - topOf(mark)) < 75).length;
  if (!world.training && crowd > 1) return void (ctx.globalAlpha = 1);
  const y = settle(mark.x, mark.y * TILT - mark.z - 10 - eased(age) * 24, text.length * size * 0.62, size);
  settled.at(-1).number = mark;
  label(ctx, text, mark.x, y, mark.foe ? (mark.cause === "tie" ? TONES.power : "#fff") : "#ff9d8c", world.training ? 17 : size);
  ctx.globalAlpha = 1;
}

function drawLob(ctx, mark, time) {
  const { from, to, tone } = mark, along = ageOf(mark, time), x = from.x + (to.x - from.x) * along, isDanger = tone === "foe";
  const y = (from.y + (to.y - from.y) * along) * TILT - (from.z ?? 0) * (1 - along) - 16 - Math.sin(along * Math.PI) * 90;
  oval(ctx, x, from.y + (to.y - from.y) * along, 8, "#0006");
  if (isDanger) return putStamp(ctx, rockStamp("shot"), x, y, (mark.r ?? 14) / 20);
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, TAU);
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = TONES.power;
  ctx.fill();
}

function dangerRing(ctx, x, y, reach, share) {
  oval(ctx, x, y, reach, `${DANGER}30`);
  oval(ctx, x, y, reach * share, `${DANGER}66`);
  dangerEdge(ctx, () => ctx.ellipse(x, y * TILT, reach, reach * TILT, 0, 0, TAU));
}

function dangerEdge(ctx, trace) {
  ctx.beginPath();
  trace();
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ffd9cf";
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = DANGER;
  ctx.stroke();
}

function dangerLane(ctx, from, angle, long, half, share, isSet = false) {
  const corners = [ahead(from, angle, 0, -half), ahead(from, angle, long, -half), ahead(from, angle, long, half), ahead(from, angle, 0, half)];
  outline(ctx, corners);
  ctx.fillStyle = isSet ? `${DANGER}80` : `${DANGER}38`;
  ctx.fill();
  outline(ctx, [corners[0], ahead(from, angle, long * share, -half), ahead(from, angle, long * share, half), corners[3]]);
  ctx.fillStyle = `${DANGER}50`;
  ctx.fill();
  dangerEdge(ctx, () => {
    for (const { x, y } of corners) ctx.lineTo(x, y * TILT);
    ctx.closePath();
  });
}

const shareOf = ({ from, at }, time) => clamp((time - from) / (at - from || 1), 0, 1);
const readyOf = (foe, time) => {
  if (foe.windupLeft > 0) return clamp(1 - foe.windupLeft / (foe.windup || 1), 0.12, 1);
  if (foe.mood === "lift") return 1;
  return foe.isFoe && foe.warns?.length ? Math.max(0.12, shareOf(foe.warns[0], time)) : 0;
};

const DANGERS = {
  ram(ctx, world, ram) {
    if (ram.mood !== "aim" || world.has(ram, "stunned")) return;
    dangerLane(ctx, ram, ram.facing, RAM.speed * 1.3, ram.r, clamp(1 - (ram.chargesAt - world.time) / 1.1, 0, 1), world.time > ram.chargesAt - 0.3);
  },
  brute(ctx, world, foe) {
    if (!(world instanceof Trip) || foe.dummy) return plainWarning(ctx, world, foe);
    if (foe.windupLeft > 0) dangerRing(ctx, foe.x, foe.y, SLAM.reach * foe.scale + foe.r, readyOf(foe));
  },
  hound(ctx, world, foe) {
    if (foe.windupLeft <= 0) return;
    const long = foe.r + 92, share = readyOf(foe), half = foe.r * 0.85;
    const tip = [ahead(foe, foe.facing, foe.r, -half), ahead(foe, foe.facing, long - 26, -half * 0.8), ahead(foe, foe.facing, long), ahead(foe, foe.facing, long - 26, half * 0.8), ahead(foe, foe.facing, foe.r, half)];
    outline(ctx, tip);
    ctx.fillStyle = `${DANGER}${share > 0.7 ? "90" : "50"}`;
    ctx.fill();
    dangerEdge(ctx, () => {
      for (const { x, y } of tip) ctx.lineTo(x, y * TILT);
      ctx.closePath();
    });
  },
  archer(ctx, world, foe) {
    if (foe.windupLeft <= 0) return;
    const share = readyOf(foe), from = ahead(foe, foe.facing, foe.r + 14), to = ahead(foe, foe.facing, foe.r + 60 + share * 330);
    line(ctx, `${INK}bb`, 7, [from.x, from.y * TILT], [to.x, to.y * TILT]);
    line(ctx, DANGER, 3.5, [from.x, from.y * TILT], [to.x, to.y * TILT], [12, 7]);
  },
};

function plainWarning(ctx, world, foe) {
  if (foe.windupLeft > 0 && !foe.warns?.length) dangerRing(ctx, foe.x, foe.y, foe.r + 12, readyOf(foe));
}

function drawWarned(ctx, { x, y, r, angle, reach, wide, ...rest }, time) {
  if (r) return dangerRing(ctx, x, y, r, shareOf(rest, time));
  dangerLane(ctx, { x, y }, angle, reach, wide, shareOf(rest, time));
}

function drawWarnings(ctx, world) {
  for (const foe of world.foes) (DANGERS[foe.kind] ?? plainWarning)(ctx, world, foe);
  for (const body of world.bodies) if (!body.turned) for (const warn of body.warns ?? []) drawWarned(ctx, warn, world.time);
}

function drawCircle(ctx, { x, y, r, level, until }, law, time) {
  const tone = level > 0 ? HIGH : LOW, way = level > 0 ? 1 : -1;
  ctx.globalAlpha = clamp((until - time) / 2, 0, 1);
  oval(ctx, x, y, r, `${tone}2b`, INK, 6);
  oval(ctx, x, y, r, null, tone, 3.5);
  ctx.beginPath();
  const turn = isCalm() ? 0 : time * 0.4 * way, many = Math.max(8, Math.round(r / 11));
  for (let i = 0; i < many; i++) {
    const angle = turn + (i * TAU) / many, tip = r - 9 - 7 * way;
    ctx.moveTo(x + Math.cos(angle - 0.05) * (r - 9), (y + Math.sin(angle - 0.05) * (r - 9)) * TILT);
    ctx.lineTo(x + Math.cos(angle) * tip, (y + Math.sin(angle) * tip) * TILT);
    ctx.lineTo(x + Math.cos(angle + 0.05) * (r - 9), (y + Math.sin(angle + 0.05) * (r - 9)) * TILT);
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = tone;
  ctx.stroke();
  label(ctx, way > 0 ? law.high : law.low, x, (y + r) * TILT + 16, tone, 14);
  ctx.globalAlpha = 1;
}

function drawField(ctx, { x, y, r, pull, scale }, time) {
  if (!(Math.abs(pull) >= 0.4)) return;
  const reach = FIELD.reach * Math.sqrt(scale) * 0.75, flow = isCalm() ? 0 : time * 0.9;
  for (const offset of [0, 1 / 3, 2 / 3]) {
    const out = (flow + offset) % 1, along = pull > 0 ? 1 - out : out;
    ctx.globalAlpha = Math.sin(out * Math.PI) * 0.5 * Math.min(1, Math.abs(pull));
    oval(ctx, x, y, r + (reach - r) * along, null, pull > 0 ? HIGH : LOW, 3);
  }
  ctx.globalAlpha = 1;
}

function drawTies(ctx, world) {
  for (const one of world.heroes) {
    let from = one.bend.apart ? null : one;
    for (const { body } of one.ties) {
      if (from) {
        const a = [from.x, middle(from)], b = [body.x, middle(body)], sag = 16;
        for (const [color, wide] of [[INK, 6], [TONES.power, 3]]) {
          ctx.beginPath();
          ctx.moveTo(...a);
          ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag, ...b);
          ctx.lineWidth = wide;
          ctx.strokeStyle = color;
          ctx.stroke();
        }
      }
      if (one.bend.apart) from = body;
    }
  }
}

function drawStored(ctx, body, count) {
  const y = topOf(body) - body.r * tallOf(body.kind) * UP - 14;
  if (count > 6) return label(ctx, `${count} marks`, body.x, y + 4, TONES.power, 16);
  for (let i = 0; i < count; i++) {
    const x = body.x + (i - (count - 1) / 2) * 13;
    polygon(ctx, [[x, y - 8], [x + 6, y], [x, y + 8], [x - 6, y]]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = TONES.power;
    ctx.fill();
  }
}

function drawReach(ctx, world) {
  const { hero, aim = hero.facing, distance = 200 } = world;
  outline(ctx, world.areaOf(hero, aim, distance).points);
  ctx.fillStyle = `${TONES.power}12`;
  ctx.fill();
  ctx.strokeStyle = `${TONES.power}80`;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

const SHOWN = {
  spot(ctx, hero, { x, y, r }) {
    ctx.setLineDash(hero.dashing ? [] : [9, 7]);
    oval(ctx, x, y, r, `${HIGH}20`, HIGH, 3);
    ctx.setLineDash([]);
  },
  rope(ctx, hero, { to }) {
    line(ctx, INK, 7, [hero.x, middle(hero)], [to.x, middle(to)]);
    line(ctx, "#e8d3a0", 4, [hero.x, middle(hero)], [to.x, middle(to)]);
  },
  plough(ctx, hero, { angle }) {
    const wide = hero.r + 14, lift = hero.z + hero.r * 0.5;
    const edge = (turn, reach) => [hero.x + Math.cos(angle + turn) * reach, (hero.y + Math.sin(angle + turn) * reach) * TILT - lift];
    ctx.beginPath();
    for (let turn = -1.2; turn <= 1.21; turn += 0.2) ctx.lineTo(...edge(turn, wide + 9 * Math.cos(turn)));
    for (let turn = 1.2; turn >= -1.21; turn -= 0.2) ctx.lineTo(...edge(turn, wide - 6));
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "#fff1d2";
    ctx.fill();
    for (const turn of [2.5, 3.14, 3.78]) line(ctx, "#fff9", 3, edge(turn, hero.r + 8), edge(turn, hero.r + 44));
  },
};

function drawMovement(ctx, world, hero) {
  const { hero: own, aim = hero.facing, distance = 200 } = world;
  const isReady = hero === own && !hero.down && world.time >= (hero.ready.dash ?? 0);
  if (!hero.dashing && !isReady) return;
  ctx.globalAlpha = hero.dashing ? 1 : 0.75;
  for (const shown of hero.power.movement.shows?.(world, hero, aim, distance) ?? []) {
    const draw = SHOWN[shown.type] ?? (Number.isFinite(shown.x) && shown.r ? SHOWN.spot : shown.to ? SHOWN.rope : null);
    draw?.(ctx, hero, shown);
  }
  ctx.globalAlpha = 1;
}

const DONE = "#9be28f";

const GOAL_MARKS = {
  hold(ctx, { x, y, r, share }, tone) { oval(ctx, x, y, r * share, `${tone}50`); },
  escort() {},
  break() {},
};

function drawGoal(ctx, { goal, time }) {
  if (!goal || goal.done || !goal.r) return;
  const { x, y, r, isOn, isBlocked } = goal, tone = isBlocked ? DANGER : isOn ? DONE : TONES.react, turn = isCalm() ? 0 : time * 0.3;
  oval(ctx, x, y, r, `${tone}1c`, INK, 8);
  GOAL_MARKS[goal.kind]?.(ctx, goal, tone);
  oval(ctx, x, y, r, null, tone, 4);
  for (let i = 0; i < 8; i++) {
    const angle = turn + (i * TAU) / 8, near = r - 20, far = r - 7;
    line(ctx, tone, 5, [x + Math.cos(angle) * near, (y + Math.sin(angle) * near) * TILT], [x + Math.cos(angle) * far, (y + Math.sin(angle) * far) * TILT]);
  }
}

function drawWind(ctx, world, ground) {
  const { warn = 0, blow = 0 } = world.windAt?.(ground) ?? {}, strong = Math.max(warn * 0.4, blow);
  if (!strong) return;
  const { x, y, width, height, angle } = ground, run = isCalm() ? 0 : world.time * (blow ? 620 : 160), isDown = Math.abs(Math.sin(angle)) > 0.7, long = 34 + 66 * blow;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y * TILT, width, height * TILT);
  ctx.clip();
  ctx.globalAlpha = 0.6 * strong;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const across = ((i * 397) % 1000) / 1000, along = ((i * 211) % 997) / 997, way = Math.sign(isDown ? Math.sin(angle) : Math.cos(angle)) || 1;
    const wrap = (value, size) => ((value % size) + size) % size;
    const px = x + (isDown ? across * width : wrap(along * width + run * way, width)), py = y + (isDown ? wrap(along * height + run * way, height) : across * height);
    ctx.moveTo(px, py * TILT);
    ctx.quadraticCurveTo(px + Math.cos(angle) * long * 0.5, (py + Math.sin(angle) * long * 0.5) * TILT - 7, px + Math.cos(angle) * long, (py + Math.sin(angle) * long) * TILT);
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#eef6fb";
  ctx.stroke();
  ctx.restore();
}

function drawTownGate(ctx, world, gate) {
  const ready = world.heroes.filter(({ atGate }) => atGate === gate.trip), isLit = ready.length > 0 || gate.isUnderWay, tone = isLit ? DONE : GOLD, { x, y, r } = gate, top = (y - r) * TILT;
  const theme = THEMES[gate.trip] ?? THEMES.fort;
  oval(ctx, x, y, r, `${tone}1f`, INK, 8);
  oval(ctx, x, y, r, null, tone, 4);
  for (const side of [-1, 1]) block(ctx, x + side * 44, top + 12, 20, 66, theme.wall[1], theme.wall[0], 10);
  block(ctx, x, top - 54, 116, 16, theme.wall[1], theme.wall[0], 10);
  ctx.fillStyle = theme.sky[1];
  ctx.fillRect(x - 33, top - 53, 66, 64);
  ctx.fillStyle = `${tone}66`;
  ctx.fillRect(x - 33, top - 53, 66, 64);
  label(ctx, gate.name, x, y * TILT - 6, "#fff8e8", 21);
  const says = gate.count ? `${gate.isUnderWay ? "Joining" : "Setting out"} in ${gate.count}` : gate.isUnderWay ? "Friends are here. Walk in to join" : "Stand here to set out";
  label(ctx, says, x, y * TILT + 16, tone, 15);
  if (ready.length) label(ctx, `Ready: ${ready.map(({ name }) => name ?? "You").join(", ")}`, x, y * TILT + 37, "#fff8e8", 15);
}

function drawSpot(ctx, { name, x, y, r }) {
  oval(ctx, x, y, r, `${TONES.power}18`, INK, 6);
  oval(ctx, x, y, r, null, TONES.power, 3);
  if (name) label(ctx, name, x, (y + r) * TILT + 18, "#dff3ff", 15);
}

function drawGoings(ctx, world) {
  const { place, bodies, time } = world;
  drawGoal(ctx, world);
  for (const gate of place.gates ?? []) drawTownGate(ctx, world, gate);
  for (const spot of place.spots ?? []) if (spot.r) drawSpot(ctx, spot);
  for (const body of bodies) if (body.mood === "drum" && body.beat) {
    const beat = isCalm() ? 1 : 0.9 + 0.1 * Math.abs(Math.sin(time * 6));
    oval(ctx, body.x, body.y, body.beat * beat, "#c2458f12", "#e58fbb99", 3);
  }
}

function drawRescue(ctx, hero, time) {
  const { x, y, helped, losesAt } = hero, reach = HELP.reach, share = losesAt === undefined ? 0 : clamp((losesAt - time) / (typeof RESCUE === "undefined" ? 20 : RESCUE.lasts), 0, 1);
  const arc = (r, part, tone, wide) => {
    ctx.beginPath();
    ctx.ellipse(x, y * TILT, r, r * TILT, 0, -Math.PI / 2, -Math.PI / 2 + TAU * part);
    ctx.lineWidth = wide + 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = wide;
    ctx.strokeStyle = tone;
    ctx.stroke();
  };
  oval(ctx, x, y, reach, helped > 0 ? `${DONE}26` : "#ffc58a14", helped > 0 ? DONE : "#ffc58a", 2.5);
  if (share) arc(reach, share, share < 0.35 ? DANGER : "#ffc58a", 5);
  if (helped > 0) arc(reach * 0.62, clamp(helped / (hero.needs ?? HELP.seconds), 0, 1), DONE, 7);
}

function drawSkin(ctx, { x, r, id, edge = 0, noise = 0, slick = 0, sticky = 0, ...body }, y, time) {
  const beat = isCalm() ? 0 : Math.sin(time * 18 + id);
  if (edge > 0.3) for (let i = 0; i < 9; i++) {
    const turn = (i * TAU) / 9 + 0.2, far = r * 1.15 + 5 + edge * 7;
    polygon(ctx, [[-0.17, r * 1.05], [0, far], [0.17, r * 1.05]].map(([by, reach]) => [x + Math.cos(turn + by) * reach, y + Math.sin(turn + by) * reach]));
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "#eef3f6";
    ctx.fill();
  }
  if (edge < -0.3) for (const [dx, dy] of [[-0.9, -0.5], [0.9, -0.5], [-0.8, 0.6], [0.8, 0.6]]) {
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, r * 0.22 - edge * 2, 0, TAU);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "#e4d3c2";
    ctx.fill();
  }
  if (sticky > 0.3) for (const [dx, long] of [[-0.75, 9], [-0.3, 15], [0.2, 11], [0.7, 17]]) {
    const top = y + r * 0.35, low = top + long * Math.min(1.6, 0.6 + sticky * 0.4);
    line(ctx, INK, 8, [x + dx * r, top], [x + dx * r, low]);
    line(ctx, "#e2952f", 5, [x + dx * r, top], [x + dx * r, low]);
  }
  if (slick > 0.3) for (const [from, to, share] of [[3.5, 4.5, 1.12], [4.75, 5.05, 1.12], [0.4, 1.1, 1.18]]) {
    ctx.beginPath();
    ctx.arc(x, y, r * share, from, to);
    ctx.lineWidth = 2.5 + slick * 1.6;
    ctx.strokeStyle = "#dff6ff";
    ctx.stroke();
  }
  if (noise > 0.3) for (const side of [0, Math.PI]) for (const ring of [0, 1, 2]) {
    ctx.beginPath();
    ctx.arc(x, y, r * 1.15 + 6 + ring * 7 + beat * 2, side - 0.5, side + 0.5);
    ctx.lineWidth = 1.5 + noise * 1.2;
    ctx.strokeStyle = HIGH;
    ctx.stroke();
  }
  if (noise < -0.3) {
    line(ctx, INK, 8, [x - r * 0.55, y - r * 0.35], [x + r * 0.55, y - r * 0.35]);
    line(ctx, LOW, 4.5, [x - r * 0.55, y - r * 0.35], [x + r * 0.55, y - r * 0.35]);
  }
}
