const LOOKS = {
  light: {
    ground: "#dc7a45", mark: "#c4683a", foe: "#1a110c", cut: "#dc7a45", hero: "#fff1dc", heroCut: "#1a110c", edge: "#1a110c", text: "#fff1dc",
    things: { stone: ["#5d5049", "#a4968a"], storm: ["#ffe64f", "#ffffff"], wind: ["#1c8a76", "#d6fff2"] },
  },
  dark: {
    ground: "#1a110c", mark: "#33211a", foe: "#e08350", cut: "#1a110c", hero: "#fff1dc", heroCut: "#1a110c", edge: "#0b0705", text: "#fff1dc",
    things: { stone: ["#8d7e74", "#cbbcae"], storm: ["#ffe64f", "#ffffff"], wind: ["#3cc4a5", "#e2fff7"] },
  },
};
let look = LOOKS.light;
const useLook = (dark) => { look = dark ? LOOKS.dark : LOOKS.light; };
const TURN = Math.PI * 2;

function disc(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TURN);
  ctx.fillStyle = fill;
  ctx.fill();
}

function circleLine(ctx, x, y, r, color, width) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TURN);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function stroke(ctx, color, width, points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function shape(ctx, color, points, edge) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 4; ctx.stroke(); }
  ctx.fillStyle = color;
  ctx.fill();
}

function jagged(ctx, from, to, color, width, time) {
  const across = angleTo(from, to) + Math.PI / 2;
  const points = [0, 1, 2, 3, 4, 5].map((i) => {
    const off = i % 5 ? Math.sin(i * 12.9 + Math.floor(time * 24) * 7.7) * 13 : 0;
    return [from.x + ((to.x - from.x) * i) / 5 + Math.cos(across) * off, from.y + ((to.y - from.y) * i) / 5 + Math.sin(across) * off];
  });
  stroke(ctx, look.edge, width + 4, points);
  stroke(ctx, color, width, points);
}

const PIECES = {
  stone(ctx, r, time, [main, core]) {
    ctx.rotate(time * 3);
    shape(ctx, main, [[-r, r * 0.35], [-r * 0.7, -r * 0.7], [r * 0.1, -r], [r * 0.85, -r * 0.55], [r, r * 0.4], [r * 0.35, r * 0.95], [-r * 0.55, r * 0.9]], look.edge);
    shape(ctx, core, [[-r * 0.55, -r * 0.45], [r * 0.1, -r * 0.8], [r * 0.6, -r * 0.4], [0, -r * 0.15]]);
  },
  storm(ctx, r, time, [main, core]) {
    const bars = [[[0, r * 1.1], [0, -r * 2.2]], [[-r, -r * 2], [-r * 0.8, -r], [r * 0.8, -r], [r, -r * 2]]];
    for (const bar of bars) stroke(ctx, look.edge, r * 0.4 + 5, bar);
    for (const bar of bars) stroke(ctx, "#b9762b", r * 0.4, bar);
    shape(ctx, main, [[-r * 0.8, -r * 1.9], [0, -r * 3.2], [r * 0.8, -r * 1.9], [0, -r * 1.3]], look.edge);
    if (Math.floor(time * 6) % 3 === 0) stroke(ctx, main, 3, [[r * 0.8, -r * 2.6], [r * 1.5, -r * 2.1], [r * 1.2, -r * 1.7], [r * 1.9, -r * 1.2]]);
  },
  wind(ctx, r, time, [main, core]) {
    ctx.rotate(time * 11);
    for (const [turn, color, width] of [[0, main, 6], [TURN / 3, core, 4], [(TURN * 2) / 3, main, 6]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) ctx.lineTo(Math.cos(turn + i * 0.24) * r * (0.15 + i * 0.075), Math.sin(turn + i * 0.24) * r * (0.15 + i * 0.075));
      ctx.stroke();
    }
  },
};

function drawPiece(ctx, thingId, x, y, r, angle, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  PIECES[thingId](ctx, r, time, look.things[thingId]);
  ctx.restore();
}

function drawPerson(ctx, color, cut, swing) {
  stroke(ctx, color, 5, [[-3, 4], [-3 - swing * 7, 17]]);
  stroke(ctx, color, 5, [[3, 4], [3 + swing * 7, 17]]);
  shape(ctx, color, [[-10, -12], [10, -12], [6, 8], [-6, 8]]);
  shape(ctx, color, [[-8, -10], [-17, 10 + swing * 2], [-4, 6]]);
  disc(ctx, 0, -20, 7.5, color);
  ctx.strokeStyle = color; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(-2, -20, 11, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
  disc(ctx, 3, -20, 1.6, cut);
}

const SPRITES = {
  hound(ctx, foe, swing) {
    const { foe: ink, cut } = look;
    for (const [x, way] of [[-11, 1], [-7, -1], [7, 1], [11, -1]]) stroke(ctx, ink, 4, [[x, 2], [x + swing * way * 7, 14]]);
    ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(0, 0, 16, 7, 0, 0, TURN); ctx.fill();
    shape(ctx, ink, [[10, -4], [14, -16], [19, -10], [27, -6], [18, 0]]);
    stroke(ctx, ink, 3, [[-14, -2], [-23, -12]]);
    disc(ctx, 18, -8, 1.6, cut);
  },
  cyclops(ctx, foe, swing) {
    const { foe: ink, cut, hero } = look;
    stroke(ctx, ink, 10, [[-9, 10], [-9 - swing * 6, 28]]);
    stroke(ctx, ink, 10, [[9, 10], [9 + swing * 6, 28]]);
    shape(ctx, ink, [[-25, -16], [25, -16], [15, 16], [-15, 16]]);
    disc(ctx, 0, -25, 13, ink); disc(ctx, 4, -26, 5.5, hero); disc(ctx, 5, -26, 2.5, "#1a110c");
    stroke(ctx, ink, 8, [[22, -12], [32, 6]]);
    shape(ctx, ink, [[28, 8], [36, 6], [44, -30], [32, -34]]);
    stroke(ctx, cut, 2, [[-15, -4], [15, -4]]);
  },
  harpy(ctx, foe) {
    const { foe: ink, cut } = look;
    const flap = Math.sin(foe.stride / 9 + foe.maxHp) * 11;
    shape(ctx, ink, [[-3, -5], [-32, -16 - flap], [-25, -2 - flap / 2], [-18, 0], [-4, 5]]);
    shape(ctx, ink, [[3, -5], [32, -16 - flap], [25, -2 - flap / 2], [18, 0], [4, 5]]);
    ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(0, 0, 6, 12, 0, 0, TURN); ctx.fill();
    disc(ctx, 0, -15, 6, ink); shape(ctx, ink, [[4, -17], [12, -13], [4, -12]]); disc(ctx, 2, -16, 1.5, cut);
  },
};

function drawGround(ctx) {
  ctx.fillStyle = look.foe === "#1a110c" ? "#1a110c" : "#080504";
  ctx.fillRect(-900, -900, ARENA.width + 1800, ARENA.height + 1800);
  ctx.fillStyle = look.ground;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  for (const r of [120, 250, 380]) circleLine(ctx, 700, 500, r, look.mark, 5);
  for (let i = 0; i < 12; i++) stroke(ctx, look.mark, 5, [120, 250].map((r) => [700 + Math.cos(i * 0.5236) * r, 500 + Math.sin(i * 0.5236) * r]));
  ctx.strokeStyle = look.foe;
  ctx.lineWidth = 3;
  for (let x = 20; x < ARENA.width - 20; x += 40)
    for (const y of [10, ARENA.height - 28]) {
      ctx.beginPath();
      ctx.moveTo(x, y + 18); ctx.lineTo(x, y); ctx.lineTo(x + 28, y); ctx.lineTo(x + 28, y + 12); ctx.lineTo(x + 12, y + 12);
      ctx.stroke();
    }
}

function drawPillar(ctx, { x, y, r }) {
  disc(ctx, x + 6, y + 9, r, "rgba(0,0,0,.3)");
  disc(ctx, x, y, r, look.foe);
  circleLine(ctx, x, y, r - 7, look.cut, 2);
  for (let i = 0; i < 8; i++) disc(ctx, x + Math.cos(i * 0.785) * (r - 14), y + Math.sin(i * 0.785) * (r - 14), 3, look.cut);
}

function drawFoe(ctx, world, foe) {
  const { r } = foe;
  ctx.save();
  ctx.translate(foe.x, foe.y);
  ctx.fillStyle = "rgba(0,0,0,.28)";
  ctx.beginPath(); ctx.ellipse(0, r * 0.95, r * 1.1, r * 0.38, 0, 0, TURN); ctx.fill();
  const lift = foe.held || world.isFlying(foe) ? 14 : 0;
  ctx.save();
  ctx.translate(0, -lift);
  if (lift) ctx.rotate(world.time * 14);
  if (Math.cos(foe.facing) < 0) ctx.scale(-1, 1);
  SPRITES[foe.kind](ctx, foe, Math.sin(foe.stride / 13));
  if (world.has(foe, "hurt")) disc(ctx, 0, 0, r * 0.9, "rgba(255,241,220,.7)");
  ctx.restore();
  drawAilments(ctx, world, foe);
  if (foe.windup > 0) {
    ctx.strokeStyle = "#e3231a"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, r + 12, -Math.PI / 2, -Math.PI / 2 + (1 - foe.windup / foe.windupTime) * TURN); ctx.stroke();
  }
  if (foe.hp < foe.maxHp) {
    ctx.fillStyle = "#0b0705"; ctx.fillRect(-21, -r - 26, 42, 7);
    ctx.fillStyle = "#ff5a3c"; ctx.fillRect(-19, -r - 24, 38 * Math.max(0, foe.hp / foe.maxHp), 3);
  }
  ctx.restore();
}

function drawAilments(ctx, world, foe) {
  const { r } = foe, { time } = world, [main] = look.things.storm;
  if (world.has(foe, "charged")) for (let i = 0; i < 3; i++) {
    const at = pointFrom({ x: 0, y: 0 }, i * 2.1 + Math.floor(time * 8), r + 6);
    stroke(ctx, look.edge, 7, [[at.x - 6, at.y - 5], [at.x + 2, at.y], [at.x - 2, at.y + 2], [at.x + 6, at.y + 7]]);
    stroke(ctx, main, 3, [[at.x - 6, at.y - 5], [at.x + 2, at.y], [at.x - 2, at.y + 2], [at.x + 6, at.y + 7]]);
  }
  if (world.has(foe, "stunned")) drawDaze(ctx, time, r);
}

function drawDaze(ctx, time, r) {
  for (let i = 0; i < 3; i++) disc(ctx, Math.cos(time * 9 + i * 2.1) * 15, -r - 12 + Math.sin(time * 9 + i * 2.1) * 4, 3.5, look.things.storm[0]);
}

function drawHero(ctx, world) {
  const { hero, time, stunned, power: { thingId } } = world;
  const [main, core] = look.things[thingId];
  ctx.save();
  ctx.translate(hero.x, hero.y);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath(); ctx.ellipse(0, 16, 17, 6, 0, 0, TURN); ctx.fill();
  ctx.save();
  if (Math.cos(hero.facing) < 0) ctx.scale(-1, 1);
  if (stunned) ctx.rotate(Math.sin(time * 9) * 0.35);
  drawPerson(ctx, look.edge, look.edge, Math.sin(hero.stride / 13));
  ctx.scale(0.92, 0.92);
  drawPerson(ctx, look.hero, look.heroCut, Math.sin(hero.stride / 13));
  if (world.has(hero, "hurt")) disc(ctx, 0, -4, 20, "rgba(227,35,26,.6)");
  ctx.restore();
  for (let i = 0; i < world.charge; i++) jagged(ctx, { x: -20, y: -22 + i * 16 }, { x: 20, y: -16 + i * 16 }, main, 3, time + i);
  if (stunned) drawDaze(ctx, time, 20);
  const full = world.meter;
  if (full > 0.01) {
    const warn = full >= 0.75 && Math.floor(time * 8) % 2;
    ctx.beginPath(); ctx.arc(0, 0, 33, Math.PI * 0.2, Math.PI * 0.8); ctx.strokeStyle = look.edge; ctx.lineWidth = 9; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 33, Math.PI * (0.8 - 0.6 * full), Math.PI * 0.8); ctx.strokeStyle = warn ? "#ff3b2a" : core; ctx.lineWidth = 5; ctx.stroke();
  }
  ctx.restore();
}

function drawChain(ctx, from, to, taut) {
  const length = gap(from, to), links = Math.max(2, Math.round(length / 13)), across = angleTo(from, to) + Math.PI / 2;
  for (let i = 1; i < links; i++) {
    const sag = Math.sin((i / links) * Math.PI) * (1 - taut) * 34;
    const at = pointFrom({ x: from.x + ((to.x - from.x) * i) / links, y: from.y + ((to.y - from.y) * i) / links }, across, sag * (Math.sin(across) < 0 ? -1 : 1));
    disc(ctx, at.x, at.y, 6, look.edge);
    disc(ctx, at.x, at.y, 3.2, taut > 0.95 ? "#ff3b2a" : look.things.stone[1]);
  }
}

function drawShot(ctx, { x, y, r }, time) {
  drawPiece(ctx, "wind", x, y, r + 8, 0, time);
  disc(ctx, x, y, r, "#0b0705");
  disc(ctx, x, y, r - 3, look.things.wind[1]);
}

function drawPieces(ctx, world) {
  const { hero, time } = world;
  const boulder = world.pieces.find(({ kind }) => kind === "boulder");
  if (boulder) drawChain(ctx, hero, boulder, world.meter);
  for (const { from, to, until } of world.links) {
    ctx.globalAlpha = Math.min(1, (until - time) * 2);
    jagged(ctx, from, to, look.things.storm[0], 5, time);
    jagged(ctx, from, to, look.things.storm[1], 2, time + 3);
    ctx.globalAlpha = 1;
  }
  const loose = world.flights.map(({ mover }) => mover).filter((mover) => mover.kind === "shot" && !world.pieces.includes(mover));
  for (const piece of [...world.pieces, ...loose]) {
    const { kind, x, y, r } = piece;
    if (kind === "shot") drawShot(ctx, piece, time);
    if (kind === "rod") {
      disc(ctx, x, y + 11, r, "rgba(0,0,0,.3)");
      drawPiece(ctx, "storm", x, y, r * [0.65, 0.82, 1][piece.size], 0, time);
    }
    if (kind !== "boulder" && kind !== "rock") continue;
    disc(ctx, x + 4, y + 8, r, "rgba(0,0,0,.3)");
    drawPiece(ctx, "stone", x, y, r * Math.min(1, (piece.until - time) * 3), 0.4, (x + y) / 90);
  }
}

function drawMark(ctx, world, mark, showNumbers) {
  const age = (world.time - mark.born) / mark.life;
  const [main, core] = look.things[world.power.thingId];
  ctx.globalAlpha = Math.max(0, 1 - age);
  const draw = {
    number() {
      if (!showNumbers) return;
      ctx.font = "700 19px 'Alegreya Sans', sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 4; ctx.strokeStyle = "#0b0705"; ctx.fillStyle = look.text;
      ctx.strokeText(mark.text, mark.x, mark.y - age * 24); ctx.fillText(mark.text, mark.x, mark.y - age * 24);
    },
    burst() { ctx.globalAlpha *= 0.5; disc(ctx, mark.x, mark.y, mark.r * (0.4 + 0.6 * age), core); ctx.globalAlpha = 1 - age; circleLine(ctx, mark.x, mark.y, mark.r * (0.4 + 0.6 * age), main, 8); },
    ring() { circleLine(ctx, mark.x, mark.y, mark.r * (1 - age * 0.7), core, 6); },
    react() {
      for (const r of [0.5, 1]) circleLine(ctx, mark.x, mark.y, mark.r * r * (0.4 + age), r === 1 ? look.text : main, 7);
    },
    inhale() {
      ctx.globalAlpha = 0.8;
      for (let i = 0; i < 14; i++) {
        const near = mark.r * (1 - ((age * 2 + i * 0.37) % 1)), angle = i * 0.449;
        const { x, y } = world.hero, a = pointFrom({ x, y }, angle, near), b = pointFrom({ x, y }, angle + 0.25, near + 34);
        stroke(ctx, i % 2 ? main : core, 4, [[a.x, a.y], [b.x, b.y]]);
      }
    },
    swing() {
      ctx.beginPath(); ctx.arc(mark.x, mark.y, mark.r * 0.8, mark.angle - 1, mark.angle - 1 + 2 * Math.min(1, age * 2 + 0.2));
      ctx.strokeStyle = look.edge; ctx.lineWidth = 13; ctx.stroke(); ctx.strokeStyle = look.text; ctx.lineWidth = 7; ctx.stroke();
    },
    bolt() { jagged(ctx, mark.from, mark.to, main, 6, world.time); stroke(ctx, core, 2, [[mark.from.x, mark.from.y], [mark.to.x, mark.to.y]]); },
    streak() { stroke(ctx, core, 9 * (1 - age) + 2, [[mark.from.x, mark.from.y], [mark.to.x, mark.to.y]]); },
    slash() { ctx.strokeStyle = "#e3231a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(mark.x, mark.y, mark.r * 0.8, mark.angle - 0.8, mark.angle + 0.8); ctx.stroke(); },
    fell() { circleLine(ctx, mark.x, mark.y, mark.r * (0.3 + 0.7 * age), look.foe, 6 * (1 - age) + 1); },
    backlash() { circleLine(ctx, mark.x, mark.y, mark.r * (1.6 - age), "#ff3b2a", 9); },
  };
  draw[mark.type]();
}

function drawAim(ctx, world, aim, button, strength) {
  const { hero, power: { thingId, ruleId } } = world;
  const line = (from, to) => stroke(ctx, look.text, 3, [[from.x, from.y], [to.x, to.y]]);
  ctx.globalAlpha = strength;
  ctx.setLineDash([9, 8]);
  ctx.strokeStyle = look.text;
  ctx.lineWidth = 3;
  if (button === "swing") {
    ctx.beginPath(); ctx.moveTo(hero.x, hero.y); ctx.arc(hero.x, hero.y, SWING.reach, aim.angle - SWING.width, aim.angle + SWING.width); ctx.closePath(); ctx.stroke();
  }
  if (button === "set" && thingId === "wind") circleLine(ctx, hero.x, hero.y, 235, look.text, 3);
  if (button === "set" && thingId !== "wind") {
    const spot = pointFrom(hero, aim.angle, thingId === "storm" ? clamp(aim.distance, 130, 400) : clamp(aim.distance, 90, 320));
    line(hero, spot);
    circleLine(ctx, spot.x, spot.y, thingId === "storm" ? 20 : 62, look.text, 3);
  }
  if (button === "rule" && ruleId === "splits")
    for (const piece of world.pieces.slice(0, 1)) line(pointFrom(piece, aim.angle + Math.PI / 2, 125), pointFrom(piece, aim.angle - Math.PI / 2, 125));
  ctx.setLineDash([]);
  const at = pointFrom(hero, aim.angle, aim.distance);
  circleLine(ctx, at.x, at.y, 9, look.edge, 6);
  circleLine(ctx, at.x, at.y, 9, look.text, 3);
  ctx.globalAlpha = 1;
}

function drawWayHome(ctx, world) {
  if (world.power.ruleId !== "returns" || world.power.thingId !== "storm") return;
  ctx.globalAlpha = 0.4;
  ctx.setLineDash([3, 12]);
  for (const { mover, stops } of world.nature.travellers(world)) stroke(ctx, look.things.storm[0], 5, [mover, ...stops].map(({ x, y }) => [x, y]));
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

function drawHint(ctx, { hint, hero, time }) {
  if (!hint || time - hint.at > 1.2) return;
  ctx.font = "700 18px 'Alegreya Sans', sans-serif"; ctx.textAlign = "center";
  ctx.lineWidth = 5; ctx.strokeStyle = "#0b0705"; ctx.fillStyle = look.text;
  ctx.strokeText(hint.text, hero.x, hero.y + 62); ctx.fillText(hint.text, hero.x, hero.y + 62);
}

function followHero(world, width, height) {
  const zoom = clamp(Math.min(width / 860, height / 640), 0.6, 1.5);
  const view = (size, limit, at) => (size / zoom >= limit ? limit / 2 : clamp(at, size / zoom / 2 - 50, limit - size / zoom / 2 + 50));
  return { zoom, x: view(width, ARENA.width, world.hero.x), y: view(height, ARENA.height, world.hero.y) };
}

function drawWorld(ctx, world, width, height, { camera = followHero(world, width, height), aim, showNumbers = true } = {}) {
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  ctx.lineCap = ctx.lineJoin = "round";
  drawGround(ctx);
  for (const pillar of ARENA.pillars) drawPillar(ctx, pillar);
  drawWayHome(ctx, world);
  drawPieces(ctx, world);
  if (aim) drawAim(ctx, world, aim, aim.button, aim.strength);
  for (const foe of [...world.foes].sort((a, b) => a.y - b.y)) drawFoe(ctx, world, foe);
  drawHero(ctx, world);
  for (const shot of world.foeShots) { disc(ctx, shot.x, shot.y, 9, "#0b0705"); disc(ctx, shot.x, shot.y, 6, "#ff3b2a"); }
  for (const mark of world.marks) drawMark(ctx, world, mark, showNumbers);
  ctx.globalAlpha = 1;
  if (showNumbers) drawHint(ctx, world);
  ctx.restore();
  return camera;
}
