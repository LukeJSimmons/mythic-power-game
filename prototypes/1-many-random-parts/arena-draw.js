const INK = "#1a110c";
const CLAY = "#dc7a45";
const BONE = "#fff1dc";

const TINTS = {
  heat: ["#b3200e", "#cdeaf2"], weight: ["#4a3527", "#f3d9b4"], charge: ["#ffe45c", "#8a6a4a"],
  speed: ["#fff1dc", "#7a5138"], size: ["#7a1f3d", "#e9b9a0"], shade: ["#1a110c", "#fffbe8"],
};
const FEELINGS = {
  heat: ["burning", "freezing"], weight: ["heavy", "floating"], charge: ["charged", "grounded"],
  speed: ["swift", "slowed"], size: ["huge", "tiny"], shade: ["hidden", "shining"],
};
const tintOf = (id, level = 1) => TINTS[id]?.[level < 0 ? 1 : 0] ?? BONE;

function disc(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function stroke(ctx, color, width, points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function shape(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.fill();
}

function drawGround(ctx, world) {
  const { pond, hill, grove, walls } = ARENA;
  ctx.fillStyle = "#1a110c";
  ctx.fillRect(-900, -900, ARENA.width + 1800, ARENA.height + 1800);
  ctx.fillStyle = CLAY;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (let x = 20; x < ARENA.width - 20; x += 40)
    for (const y of [12, ARENA.height - 30]) {
      ctx.beginPath();
      ctx.moveTo(x, y + 18); ctx.lineTo(x, y); ctx.lineTo(x + 28, y); ctx.lineTo(x + 28, y + 12); ctx.lineTo(x + 12, y + 12);
      ctx.stroke();
    }

  disc(ctx, grove.x, grove.y, grove.r, "#8f4522");
  disc(ctx, hill.x, hill.y, hill.r, "#e8935f");
  disc(ctx, hill.x, hill.y, hill.r * 0.72, "#f0a877");
  ctx.fillStyle = "#3f5f66";
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const y = pond.y - 80 + i * 40;
    const drift = Math.sin(world.time + i) * 14;
    ctx.strokeStyle = "#7fa3a8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = -60; x <= 60; x += 6) ctx.lineTo(pond.x + x + drift + (i % 2) * 40 - 20, y + Math.sin(x / 9) * 4);
    ctx.stroke();
  }
  ctx.font = "500 17px 'Alegreya Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#f3d9b4"; ctx.fillText("Dark grove", grove.x, grove.y + grove.r - 18);
  ctx.fillStyle = INK; ctx.fillText("High ground", hill.x, hill.y + hill.r - 14);
  ctx.fillStyle = "#d9eaec"; ctx.fillText("Water", pond.x, pond.y + pond.ry - 14);

  const spot = world.triggers.includes("water") ? { ...pond, r: pond.ry }
    : world.twist.id === "dark" ? grove : world.twist.id === "high" ? hill : null;
  if (spot) {
    ctx.strokeStyle = BONE;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y, (spot.rx ?? spot.r) + 10 + 4 * Math.sin(world.time * 3), spot.r + 10 + 4 * Math.sin(world.time * 3), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const patch of world.patches) {
    ctx.globalAlpha = Math.min(0.5, (patch.until - world.time) * 0.4);
    disc(ctx, patch.x, patch.y, patch.r, tintOf(patch.id, patch.level));
  }
  ctx.globalAlpha = 1;
  for (const { x, y, w, h } of walls) {
    ctx.fillStyle = "#7a3a1c"; ctx.fillRect(x + 6, y + 8, w, h);
    ctx.fillStyle = INK; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = CLAY; ctx.lineWidth = 2; ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  }
}

function drawPerson(ctx, body, color, cut, swing) {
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
  ally: (ctx, body, swing) => { drawPerson(ctx, body, "#5a1526", CLAY, swing); disc(ctx, 9, -2, 8, "#5a1526"); disc(ctx, 9, -2, 5, CLAY); disc(ctx, 9, -2, 2.5, "#5a1526"); },
  hero: (ctx, body, swing) => {
    drawPerson(ctx, body, BONE, INK, swing);
    const size = body.guarding ? 14 : 10;
    disc(ctx, 9, -2, size, INK); disc(ctx, 9, -2, size - 2, BONE); disc(ctx, 9, -2, size - 5, INK);
  },
  hound: (ctx, body, swing) => {
    for (const [x, way] of [[-11, 1], [-7, -1], [7, 1], [11, -1]]) stroke(ctx, INK, 4, [[x, 2], [x + swing * way * 7, 14]]);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
    shape(ctx, INK, [[10, -4], [14, -16], [19, -10], [27, -6], [18, 0]]);
    stroke(ctx, INK, 3, [[-14, -2], [-23, -12]]);
    disc(ctx, 18, -8, 1.6, CLAY);
  },
  cyclops: (ctx, body, swing) => {
    stroke(ctx, INK, 10, [[-9, 10], [-9 - swing * 6, 28]]);
    stroke(ctx, INK, 10, [[9, 10], [9 + swing * 6, 28]]);
    shape(ctx, INK, [[-25, -16], [25, -16], [15, 16], [-15, 16]]);
    disc(ctx, 0, -25, 13, INK); disc(ctx, 4, -26, 5.5, BONE); disc(ctx, 5, -26, 2.5, INK);
    stroke(ctx, INK, 8, [[22, -12], [32, 6]]);
    shape(ctx, INK, [[28, 8], [36, 6], [44, -30], [32, -34]]);
  },
  harpy: (ctx, body) => {
    const flap = Math.sin(body.age * 11) * 11;
    shape(ctx, INK, [[-3, -5], [-32, -16 - flap], [-25, -2 - flap / 2], [-18, 0], [-4, 5]]);
    shape(ctx, INK, [[3, -5], [32, -16 - flap], [25, -2 - flap / 2], [18, 0], [4, 5]]);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, 6, 12, 0, 0, Math.PI * 2); ctx.fill();
    disc(ctx, 0, -15, 6, INK); shape(ctx, INK, [[4, -17], [12, -13], [4, -12]]); disc(ctx, 2, -16, 1.5, CLAY);
  },
  tree: (ctx) => {
    ctx.fillStyle = INK; ctx.fillRect(-4, 0, 8, 22);
    for (const [x, y, r] of [[-13, -6, 13], [13, -6, 13], [0, -20, 15], [0, -4, 12]]) disc(ctx, x, y, r, "#3d4a22");
    for (const [x, y] of [[-12, -8], [11, -9], [1, -22], [2, -5]]) disc(ctx, x, y, 2.5, CLAY);
  },
  boulder: (ctx) => {
    shape(ctx, "#3a2a20", [[-23, 8], [-17, -14], [2, -23], [19, -13], [24, 9], [9, 21], [-13, 20]]);
    shape(ctx, "#6b4f3d", [[-14, -11], [2, -20], [15, -11], [1, -6]]);
  },
  stone: (ctx, body) => {
    shape(ctx, INK, [[-12, 16], [-9, -28], [0, -36], [9, -28], [12, 16]]);
    disc(ctx, 0, -10, 6, tintOf(body.pours));
  },
};

function drawAura(ctx, world, body, r) {
  const { time } = world;
  const felt = (id) => world.felt(body, id);
  const heat = felt("heat"), charge = felt("charge"), weight = felt("weight"), speed = felt("speed"), shade = felt("shade");
  if (heat > 0.4)
    for (let i = 0; i < 6; i++) {
      const rise = (time * 1.6 + i * 0.37) % 1;
      const x = Math.sin(i * 2.4) * r;
      shape(ctx, i % 2 ? "#b3200e" : "#ffb02e", [[x - 5, 6 - rise * r], [x, -12 - rise * r * 1.8 - heat * 3], [x + 5, 6 - rise * r]]);
    }
  if (heat < -0.4) {
    ctx.globalAlpha = Math.min(0.75, -heat * 0.28);
    shape(ctx, "#cdeaf2", [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * 1.047) * (r + 9), Math.sin(i * 1.047) * (r + 9)]));
    ctx.globalAlpha = 1;
  }
  if (charge > 0.4)
    for (let i = 0; i < 2 + charge; i++) {
      const angle = i * 1.9 + Math.floor(time * 12) * 1.3;
      const at = (d, off) => [Math.cos(angle + off) * d, Math.sin(angle + off) * d];
      stroke(ctx, "#ffe45c", 3, [at(r * 0.6, 0), at(r, 0.35), at(r * 1.2, -0.1), at(r * 1.65, 0.2)]);
    }
  if (weight > 0.4) for (let i = 1; i <= Math.ceil(weight); i++) { ctx.beginPath(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.ellipse(0, r, r + i * 6, (r + i * 6) * 0.4, 0, 0, Math.PI * 2); ctx.stroke(); }
  if (Math.abs(speed) > 0.4 && speed > 0)
    for (let i = -1; i <= 1; i++) stroke(ctx, BONE, 3, [[-Math.cos(body.facing) * r * 1.1, i * 9], [-Math.cos(body.facing) * (r * 1.4 + speed * 11), i * 9]]);
  if (shade < -0.4) for (let i = 0; i < 10; i++) { const a = i * 0.628 + time; stroke(ctx, "#fffbe8", 3, [[Math.cos(a) * (r + 7), Math.sin(a) * (r + 7)], [Math.cos(a) * (r + 13 - shade * 4), Math.sin(a) * (r + 13 - shade * 4)]]); }
}

function drawBody(ctx, world, body) {
  if (body.dead) return;
  const r = world.radius(body);
  const lift = Math.max(0, -world.felt(body, "weight")) * 9;
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(0, r * 0.95, r * 1.05, r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = world.felt(body, "shade") >= 1 ? 0.38 : 1;
  ctx.translate(0, -lift);
  ctx.save();
  const scale = r / body.r;
  ctx.scale(scale * (Math.cos(body.facing) < 0 ? -1 : 1), scale);
  SPRITES[body.kind](ctx, body, Math.sin((body.stride ?? 0) / 13));
  if (world.has(body, "hurt")) disc(ctx, 0, 0, body.r * 0.9, "rgba(255,241,220,.65)");
  ctx.restore();
  if (body.team !== "thing" && (body.kind === "hero" || body.kind === "ally")) {
    const jab = world.has(body, "striking") ? 24 : 0;
    const x = Math.cos(body.facing), y = Math.sin(body.facing);
    if (!world.has(body, "disarmed")) {
      const color = body.kind === "hero" ? BONE : "#5a1526";
      stroke(ctx, color, 3.5, [[x * (jab - 14), y * (jab - 14)], [x * (jab + 36), y * (jab + 36)]]);
      shape(ctx, color, [[x * (jab + 46), y * (jab + 46)], [x * (jab + 34) - y * 5, y * (jab + 34) + x * 5], [x * (jab + 34) + y * 5, y * (jab + 34) - x * 5]]);
    }
  }
  drawAura(ctx, world, body, r);
  ctx.globalAlpha = 1;
  if (body.windup > 0) { ctx.strokeStyle = "#b3200e"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r + 12, -Math.PI / 2, -Math.PI / 2 + (1 - body.windup / 0.45) * Math.PI * 2); ctx.stroke(); }
  if (Object.keys(body.sealed).some((id) => body.sealed[id] > world.time)) { ctx.strokeStyle = BONE; ctx.lineWidth = 4; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.arc(0, 0, r + 16, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
  if (world.has(body, "stunned")) for (let i = 0; i < 3; i++) disc(ctx, Math.cos(world.time * 6 + i * 2.1) * 13, -r - 16 + Math.sin(world.time * 6 + i * 2.1) * 4, 3, "#ffe45c");
  drawLabels(ctx, world, body, r);
  ctx.restore();
}

function drawLabels(ctx, world, body, r) {
  const top = -r - 24;
  if (body.hp !== Infinity) {
    ctx.fillStyle = INK; ctx.fillRect(-21, top, 42, 7);
    ctx.fillStyle = body.team === "foe" ? "#b3200e" : BONE;
    ctx.fillRect(-19, top + 2, 38 * Math.max(0, body.hp / body.maxHp), 3);
  }
  const strongest = PROPERTIES.map(({ id }) => [id, world.felt(body, id)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  if (body.kind === "stone" || Math.abs(strongest[1]) < 0.6) return;
  ctx.font = "700 15px 'Alegreya Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.fillStyle = BONE;
  const word = FEELINGS[strongest[0]][strongest[1] < 0 ? 1 : 0];
  ctx.strokeText(word, 0, top - 6);
  ctx.fillText(word, 0, top - 6);
}

function drawMarks(ctx, world) {
  for (const { body, properties } of world.links) {
    ctx.setLineDash([10, 6]);
    stroke(ctx, "#7a1f3d", 4, [[world.hero.x, world.hero.y], [body.x, body.y]]);
    ctx.setLineDash([]);
  }
  for (const { body, at, id } of world.seeds) {
    const left = at - world.time;
    disc(ctx, body.x, body.y - 4, 9 + (3 - left) * 3, tintOf(id));
    ctx.font = "700 18px 'Alegreya Sans', sans-serif"; ctx.textAlign = "center";
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.fillStyle = BONE;
    ctx.strokeText(Math.ceil(left), body.x, body.y + 2); ctx.fillText(Math.ceil(left), body.x, body.y + 2);
  }
  for (const relic of world.relics) { disc(ctx, relic.x, relic.y, 11, INK); disc(ctx, relic.x, relic.y, 7, tintOf(world.lawProperty)); }
  for (const shot of world.shots) { disc(ctx, shot.x, shot.y, 8, INK); disc(ctx, shot.x, shot.y, 5, tintOf(shot.relic ? world.lawProperty : shot.by.aspect)); }

  const { hero } = world;
  for (let i = 0; i < Math.ceil(world.hoard); i++) {
    const angle = world.time * 2.4 + (i / Math.ceil(world.hoard)) * Math.PI * 2;
    disc(ctx, hero.x + Math.cos(angle) * 36, hero.y + Math.sin(angle) * 36, 7, INK);
    disc(ctx, hero.x + Math.cos(angle) * 36, hero.y + Math.sin(angle) * 36, 5, tintOf(world.properties[0]));
  }
  if (world.triggers.includes("still") && world.stillFor > 0.25) {
    ctx.strokeStyle = BONE; ctx.lineWidth = 5; ctx.beginPath();
    ctx.arc(hero.x, hero.y, 42, -Math.PI / 2, -Math.PI / 2 + (world.stillFor / 2) * Math.PI * 2); ctx.stroke();
  }

  for (const mark of world.marks) {
    const age = (world.time - mark.born) / mark.life;
    ctx.globalAlpha = 1 - age;
    if (mark.type === "beam") {
      const { from, to } = mark;
      stroke(ctx, INK, 11, [[from.x, from.y], [to.x, to.y]]);
      stroke(ctx, tintOf(mark.property), 6, [[from.x, from.y], [to.x, to.y]]);
      const along = Math.min(1, age * 1.6);
      disc(ctx, from.x + (to.x - from.x) * along, from.y + (to.y - from.y) * along, 11, BONE);
    } else if (mark.type === "number") {
      ctx.font = "700 19px 'Alegreya Sans', sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.fillStyle = BONE;
      ctx.strokeText(mark.text, mark.x, mark.y - age * 24); ctx.fillText(mark.text, mark.x, mark.y - age * 24);
    } else {
      ctx.strokeStyle = mark.property ? tintOf(mark.property) : BONE;
      ctx.lineWidth = 7 * (1 - age) + 2;
      ctx.beginPath(); ctx.arc(mark.x, mark.y, mark.r * (0.3 + 0.7 * age), 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawWorld(ctx, world, width, height) {
  const zoom = clamp(Math.min(width / 900, height / 640), 0.62, 1.5);
  const view = (size, limit, at) => (size / zoom >= limit ? limit / 2 : clamp(at, size / zoom / 2 - 30, limit - size / zoom / 2 + 30));
  const x = view(width, ARENA.width, world.hero.x);
  const y = view(height, ARENA.height, world.hero.y);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-x, -y);
  ctx.lineCap = ctx.lineJoin = "round";
  drawGround(ctx, world);
  if (world.triggers.includes("path"))
    for (const step of world.steps) { ctx.globalAlpha = 1 - (world.time - step.at) / 7; disc(ctx, step.x, step.y + 12, 4, BONE); }
  ctx.globalAlpha = 1;
  for (const body of [...world.bodies].sort((a, b) => a.y - b.y)) drawBody(ctx, world, body);
  drawMarks(ctx, world);
  if (world.has(world.hero, "blinded")) {
    const { hero } = world;
    const fog = ctx.createRadialGradient(hero.x, hero.y, 5 * PACE, hero.x, hero.y, 7 * PACE);
    fog.addColorStop(0, "rgba(26,17,12,0)"); fog.addColorStop(1, "rgba(26,17,12,.88)");
    ctx.fillStyle = fog;
    ctx.fillRect(-900, -900, ARENA.width + 1800, ARENA.height + 1800);
  }
  ctx.restore();
}
