const LOOKS = {
  light: {
    ground: "#dc7a45", mark: "#c4683a", foe: "#1a110c", cut: "#dc7a45", hero: "#fff1dc", heroCut: "#1a110c", edge: "#1a110c", text: "#fff1dc",
    elements: { fire: ["#c4230c", "#ffc93f"], ice: ["#d8f4ff", "#4f9fc4"], stone: ["#5d5049", "#a4968a"], storm: ["#ffe64f", "#ffffff"], wind: ["#1c8a76", "#d6fff2"], shadow: ["#3b1755", "#a86bd6"] },
  },
  dark: {
    ground: "#1a110c", mark: "#33211a", foe: "#e08350", cut: "#1a110c", hero: "#fff1dc", heroCut: "#1a110c", edge: "#0b0705", text: "#fff1dc",
    elements: { fire: ["#ff4b1f", "#ffd75e"], ice: ["#d8f4ff", "#4f9fc4"], stone: ["#8d7e74", "#cbbcae"], storm: ["#ffe64f", "#ffffff"], wind: ["#3cc4a5", "#e2fff7"], shadow: ["#8a4fc0", "#dcb6ff"] },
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
  fire(ctx, r, time, [main, core]) {
    const tongues = Array.from({ length: 14 }, (_, i) => {
      const reach = i % 2 ? r * 0.8 : r * (1.3 + 0.22 * Math.sin(time * 19 + i));
      return [Math.cos((i / 14) * TURN + time * 6) * reach, Math.sin((i / 14) * TURN + time * 6) * reach];
    });
    shape(ctx, main, tongues, look.edge);
    disc(ctx, 0, 0, r * 0.55, core);
  },
  ice(ctx, r, time, [main, core]) {
    shape(ctx, main, [[r * 1.7, 0], [r * 0.2, r * 0.75], [-r * 1.1, 0], [r * 0.2, -r * 0.75]], look.edge);
    shape(ctx, core, [[r * 1.7, 0], [r * 0.2, r * 0.75], [-r * 1.1, 0]]);
  },
  stone(ctx, r, time, [main, core]) {
    ctx.rotate(time * 3);
    shape(ctx, main, [[-r, r * 0.35], [-r * 0.7, -r * 0.7], [r * 0.1, -r], [r * 0.85, -r * 0.55], [r, r * 0.4], [r * 0.35, r * 0.95], [-r * 0.55, r * 0.9]], look.edge);
    shape(ctx, core, [[-r * 0.55, -r * 0.45], [r * 0.1, -r * 0.8], [r * 0.6, -r * 0.4], [0, -r * 0.15]]);
  },
  storm(ctx, r, time, [main, core]) {
    const kink = Math.floor(time * 24) % 2 ? 1 : -1;
    const bolt = [[r * 2, 0], [r * 0.4, r * 0.8 * kink], [r * 0.1, -r * 0.4 * kink], [-r * 2.2, r * 0.5 * kink]];
    stroke(ctx, look.edge, r * 0.9 + 5, bolt);
    stroke(ctx, main, r * 0.9, bolt);
    stroke(ctx, core, r * 0.3, bolt);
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
  shadow(ctx, r, time, [main, core]) {
    ctx.rotate(Math.sin(time * 9) * 0.35);
    for (const [size, color] of [[1.45, look.edge], [1.25, core], [1.02, main]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, r * size, -1.9, 1.9);
      ctx.quadraticCurveTo(r * size * 0.55, 0, Math.cos(-1.9) * r * size, Math.sin(-1.9) * r * size);
      ctx.fill();
    }
  },
};

function drawPiece(ctx, elementId, x, y, r, angle, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  PIECES[elementId](ctx, r, time, look.elements[elementId]);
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
    const flap = Math.sin(foe.stride / 9 + foe.wander) * 11;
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
  const lift = world.has(foe, "thrown") ? 14 : 0;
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
  const { r } = foe, { time } = world, { elements } = look;
  if (world.has(foe, "burning"))
    for (let i = 0; i < 5; i++) {
      const rise = (time * 1.6 + i * 0.37) % 1;
      const x = Math.sin(i * 2.4) * r;
      shape(ctx, elements.fire[i % 2], [[x - 6, 6 - rise * r], [x, -16 - rise * r * 1.8], [x + 6, 6 - rise * r]]);
    }
  if (world.has(foe, "frozen")) {
    ctx.globalAlpha = 0.78;
    shape(ctx, elements.ice[0], [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * 1.047) * (r + 11), Math.sin(i * 1.047) * (r + 11)]), elements.ice[1]);
    ctx.globalAlpha = 1;
  } else for (let i = 0; i < foe.cold; i++) shape(ctx, elements.ice[0], [[i * 11 - 11, r + 3], [i * 11 - 6, r + 13], [i * 11 - 16, r + 13]], look.edge);
  if (world.has(foe, "blind")) {
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 4; i++) disc(ctx, Math.sin(time * 3 + i * 1.6) * r * 0.7, -r * 0.8 + Math.cos(time * 4 + i * 1.6) * 5, r * 0.45, elements.shadow[i % 2 ? 0 : 1]);
    ctx.globalAlpha = 1;
  }
  if (world.has(foe, "stunned")) for (let i = 0; i < 3; i++) disc(ctx, Math.cos(time * 9 + i * 2.1) * 15, -r - 12 + Math.sin(time * 9 + i * 2.1) * 4, 3.5, elements.storm[0]);
}

function drawHero(ctx, world) {
  const { hero, time } = world;
  const colors = look.elements[world.power.elementId];
  ctx.save();
  ctx.translate(hero.x, hero.y);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath(); ctx.ellipse(0, 16, 17, 6, 0, 0, TURN); ctx.fill();
  ctx.globalAlpha = world.has(hero, "hidden") ? 0.35 : 1;
  ctx.save();
  if (Math.cos(hero.facing) < 0) ctx.scale(-1, 1);
  if (world.suffers("wind")) ctx.rotate(Math.sin(time * 9) * 0.45);
  drawPerson(ctx, look.edge, look.edge, Math.sin(hero.stride / 13));
  ctx.scale(0.92, 0.92);
  drawPerson(ctx, look.hero, look.heroCut, Math.sin(hero.stride / 13));
  if (world.has(hero, "hurt")) disc(ctx, 0, -4, 20, "rgba(227,35,26,.6)");
  ctx.restore();
  ctx.globalAlpha = 1;
  if (world.inBacklash) drawBacklash(ctx, world, colors);
  const full = world.strain / 100;
  if (full > 0.01) {
    const warn = full > 0.75 && Math.floor(time * 8) % 2;
    ctx.beginPath(); ctx.arc(0, 0, 33, Math.PI * 0.2, Math.PI * 0.8); ctx.strokeStyle = look.edge; ctx.lineWidth = 9; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 33, Math.PI * (0.8 - 0.6 * full), Math.PI * 0.8); ctx.strokeStyle = world.inBacklash || warn ? "#ff3b2a" : colors[1]; ctx.lineWidth = 5; ctx.stroke();
  }
  ctx.restore();
}

function drawBacklash(ctx, world, [main, core]) {
  const { time } = world;
  const id = world.power.elementId;
  if (id === "fire") for (let i = 0; i < 7; i++) {
    const rise = (time * 1.8 + i * 0.3) % 1, x = Math.sin(i * 2.4) * 17;
    shape(ctx, i % 2 ? main : core, [[x - 7, 8 - rise * 18], [x, -22 - rise * 30], [x + 7, 8 - rise * 18]]);
  }
  if (id === "ice") { ctx.globalAlpha = 0.6; shape(ctx, main, [[-20, 20], [-14, -14], [0, -30], [15, -12], [21, 20]], core); ctx.globalAlpha = 1; }
  if (id === "stone") shape(ctx, main, [[-24, 24], [-20, 4], [-8, 10], [2, 0], [12, 9], [21, 3], [25, 24]], look.edge);
  if (id === "storm") for (let i = 0; i < 3; i++) jagged(ctx, { x: -18, y: -20 + i * 16 }, { x: 18, y: -12 + i * 16 }, main, 3, time + i);
  if (id === "wind") for (const y of [-18, 0, 16]) stroke(ctx, core, 4, [[-34 + Math.sin(time * 9 + y) * 9, y], [34 + Math.sin(time * 9 + y) * 9, y - 5]]);
}

function drawPowers(ctx, world) {
  const { hero, time, power: { elementId } } = world;
  const [main, core] = look.elements[elementId];
  for (const ring of world.rings) {
    circleLine(ctx, hero.x, hero.y, ring.r, look.edge, 17);
    circleLine(ctx, hero.x, hero.y, ring.r, main, 11);
    circleLine(ctx, hero.x, hero.y, ring.r, core, 3);
    const count = Math.max(6, Math.round(ring.r / 15));
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TURN + ring.r / 200;
      const at = pointFrom(hero, angle, ring.r);
      drawPiece(ctx, elementId, at.x, at.y, 10, angle + (ring.back ? Math.PI : 0), time + i);
    }
  }
  for (const radius of new Set(world.shots.filter((shot) => shot.orbit).map((shot) => Math.round(shot.orbit)))) {
    ctx.globalAlpha = 0.6; circleLine(ctx, hero.x, hero.y, radius, core, 2.5); ctx.globalAlpha = 1;
  }
  for (const shot of world.shots) {
    if (shot.boomerang || shot.chaser) {
      ctx.setLineDash([4, 10]);
      stroke(ctx, core, 3, [[hero.x, hero.y], [shot.x, shot.y]]);
      ctx.setLineDash([]);
    }
    if (shot.copy) {
      ctx.save();
      ctx.translate(shot.x, shot.y);
      if (Math.cos(shot.angle) < 0) ctx.scale(-1, 1);
      drawPerson(ctx, main, core, Math.sin(time * 16));
      ctx.restore();
      continue;
    }
    if (shot.hook) circleLine(ctx, shot.x, shot.y, shot.r + 9 + 5 * Math.sin(time * 25), core, 3);
    drawPiece(ctx, elementId, shot.x, shot.y, shot.r, shot.angle, time + shot.born);
  }
}

function drawPits(ctx, world) {
  const { time, power: { elementId } } = world;
  const [main, core] = look.elements[elementId];
  for (const pit of world.pits) {
    const age = time - pit.born;
    ctx.globalAlpha = 0.32; disc(ctx, pit.x, pit.y, pit.r, main); ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i++) circleLine(ctx, pit.x, pit.y, pit.r * (1 - ((age * 0.9 + i / 4) % 1)), i % 2 ? main : core, 5);
    disc(ctx, pit.x, pit.y, 30 + age * 14, look.edge);
    for (let i = 0; i < 6; i++) {
      const at = pointFrom(pit, i * 1.047 + age * 5, 40 + age * 14);
      drawPiece(ctx, elementId, at.x, at.y, 11, i * 1.047 + age * 5 + 2.6, time);
    }
  }
}

function drawGroundEffects(ctx, world) {
  const { time, power: { elementId } } = world;
  const [main, core] = look.elements[elementId];
  for (const patch of world.patches) {
    const left = Math.min(1, (patch.until - time) * 1.4);
    if (elementId === "fire") {
      const lick = 1 + 0.25 * Math.sin(time * 17 + patch.x);
      ctx.globalAlpha = left;
      shape(ctx, main, [[patch.x - 10, patch.y + 8], [patch.x, patch.y - 17 * lick], [patch.x + 10, patch.y + 8]]);
      shape(ctx, core, [[patch.x - 5, patch.y + 8], [patch.x, patch.y - 6 * lick], [patch.x + 5, patch.y + 8]]);
    } else {
      ctx.globalAlpha = left * 0.35;
      disc(ctx, patch.x, patch.y, patch.r, main);
    }
  }
  ctx.globalAlpha = 1;
  for (const rock of world.rocks) {
    const grow = Math.min(1, (time - rock.born) * 8, (rock.until - time) * 5);
    disc(ctx, rock.x + 4, rock.y + 7, rock.r * grow, "rgba(0,0,0,.3)");
    drawPiece(ctx, "stone", rock.x, rock.y, rock.r * grow, rock.born * 7, 0);
  }
}

function drawMark(ctx, world, mark, showNumbers) {
  const age = (world.time - mark.born) / mark.life;
  const [main, core] = look.elements[world.power.elementId];
  ctx.globalAlpha = Math.max(0, 1 - age);
  const draw = {
    number() {
      if (!showNumbers) return;
      ctx.font = "700 19px 'Alegreya Sans', sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 4; ctx.strokeStyle = "#0b0705"; ctx.fillStyle = look.text;
      ctx.strokeText(mark.text, mark.x, mark.y - age * 24); ctx.fillText(mark.text, mark.x, mark.y - age * 24);
    },
    burst() { ctx.globalAlpha *= 0.5; disc(ctx, mark.x, mark.y, mark.r * (0.4 + 0.6 * age), core); ctx.globalAlpha = 1 - age; circleLine(ctx, mark.x, mark.y, mark.r * (0.4 + 0.6 * age), main, 8); },
    implode() {
      for (let i = 0; i < 12; i++) {
        const angle = i * 0.5236, near = mark.r * (1 - age);
        const a = pointFrom(mark, angle, near), b = pointFrom(mark, angle, near + 38 * (1 - age));
        stroke(ctx, look.edge, 8, [[a.x, a.y], [b.x, b.y]]);
        stroke(ctx, i % 2 ? main : core, 5, [[a.x, a.y], [b.x, b.y]]);
      }
      circleLine(ctx, mark.x, mark.y, mark.r * (1 - age), core, 4);
    },
    fork() { for (const angle of mark.angles) { const to = pointFrom(mark, angle, 46); stroke(ctx, core, 5, [[mark.x, mark.y], [to.x, to.y]]); } },
    streak() { stroke(ctx, core, 9 * (1 - age) + 2, [[mark.from.x, mark.from.y], [mark.to.x, mark.to.y]]); },
    tether() { stroke(ctx, core, 4, [[mark.from.x, mark.from.y], [mark.to.x, mark.to.y]]); },
    arc() { jagged(ctx, mark.from, mark.to, main, 4, world.time); },
    slash() { ctx.strokeStyle = "#e3231a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(mark.x, mark.y, mark.r * 0.8, mark.angle - 0.8, mark.angle + 0.8); ctx.stroke(); },
    crash() { for (let i = 0; i < 7; i++) { const a = pointFrom(mark, i * 0.9, 10), b = pointFrom(mark, i * 0.9, mark.r); stroke(ctx, look.text, 4, [[a.x, a.y], [b.x, b.y]]); } },
    shatter() { for (let i = 0; i < 8; i++) { const at = pointFrom(mark, i * 0.785, mark.r * age); drawPiece(ctx, "ice", at.x, at.y, 7, i * 0.785, 0); } },
    fell() { circleLine(ctx, mark.x, mark.y, mark.r * (0.3 + 0.7 * age), look.foe, 6 * (1 - age) + 1); },
    backlash() { circleLine(ctx, mark.x, mark.y, mark.r * (1.6 - age), "#ff3b2a", 9); },
  };
  draw[mark.type]();
}

const SPOTS = {
  returns(ctx, hero, { angle, distance }, button) {
    if (button === "big") return circleLine(ctx, hero.x, hero.y, 310, look.text, 3);
    const reach = button === "move" ? 250 : clamp(distance, 150, 380);
    const out = pointFrom(hero, angle, reach), side = pointFrom(pointFrom(hero, angle, reach * 0.5), angle + 1.57, 45);
    ctx.beginPath(); ctx.moveTo(hero.x, hero.y); ctx.lineTo(out.x, out.y); ctx.quadraticCurveTo(side.x, side.y, hero.x, hero.y); ctx.stroke();
  },
  splits(ctx, hero, { angle, distance }, button) {
    const reach = button === "big" ? clamp(distance, 60, 360) : button === "move" ? 0 : clamp(distance * 0.5, 80, 180);
    const from = pointFrom(hero, angle, reach);
    stroke(ctx, look.text, 3, [[hero.x, hero.y], [from.x, from.y]]);
    const turns = button === "big" ? [0, 1, 2, 3, 4, 5].map((i) => i * 1.047) : button === "move" ? [-0.7, 0, 0.7] : [-0.45, 0, 0.45];
    for (const turn of turns) { const to = pointFrom(from, angle + turn, button === "move" ? 250 : 110); stroke(ctx, look.text, 3, [[from.x, from.y], [to.x, to.y]]); }
  },
  orbits(ctx, hero, { angle, distance }, button) {
    if (button === "big") return [95, 195].forEach((r) => circleLine(ctx, hero.x, hero.y, r, look.text, 3));
    if (button === "strike") return circleLine(ctx, hero.x, hero.y, clamp(distance, 65, 240), look.text, 3);
    const r = clamp(distance, 70, 170), centre = pointFrom(hero, angle, r);
    ctx.beginPath(); ctx.arc(centre.x, centre.y, r, angle + Math.PI, angle + TURN); ctx.stroke();
  },
  pulls(ctx, hero, { angle, distance }, button) {
    const to = pointFrom(hero, angle, button === "move" ? clamp(distance, 120, 330) : clamp(distance, 60, 380));
    stroke(ctx, look.text, 3, [[hero.x, hero.y], [to.x, to.y]]);
    if (button !== "move") circleLine(ctx, to.x, to.y, button === "big" ? 255 : 165, look.text, 3);
  },
};

function drawAim(ctx, world, aim, button, strength) {
  ctx.globalAlpha = strength;
  ctx.setLineDash([9, 8]);
  ctx.strokeStyle = look.text;
  ctx.lineWidth = 3;
  SPOTS[world.power.behaviourId](ctx, world.hero, aim, button);
  ctx.setLineDash([]);
  const at = pointFrom(world.hero, aim.angle, aim.distance);
  circleLine(ctx, at.x, at.y, 9, look.edge, 6);
  circleLine(ctx, at.x, at.y, 9, look.text, 3);
  ctx.globalAlpha = 1;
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
  drawGroundEffects(ctx, world);
  drawPits(ctx, world);
  for (const pillar of ARENA.pillars) drawPillar(ctx, pillar);
  if (aim) drawAim(ctx, world, aim, aim.button, aim.strength);
  for (const foe of [...world.foes].sort((a, b) => a.y - b.y)) drawFoe(ctx, world, foe);
  drawHero(ctx, world);
  drawPowers(ctx, world);
  for (const shot of world.foeShots) { disc(ctx, shot.x, shot.y, 9, "#0b0705"); disc(ctx, shot.x, shot.y, 6, "#ff3b2a"); }
  for (const mark of world.marks) drawMark(ctx, world, mark, showNumbers);
  ctx.globalAlpha = 1;
  if (world.suffers("shadow")) {
    const { x, y } = world.hero;
    const fog = ctx.createRadialGradient(x, y, 70, x, y, 135);
    fog.addColorStop(0, "rgba(14,6,20,0)"); fog.addColorStop(1, "rgba(14,6,20,.97)");
    ctx.fillStyle = fog;
    ctx.fillRect(-900, -900, ARENA.width + 1800, ARENA.height + 1800);
  }
  ctx.restore();
  return camera;
}
