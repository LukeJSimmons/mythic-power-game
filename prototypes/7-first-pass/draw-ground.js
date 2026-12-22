Object.assign(COLORS, { cart: "#9a6b3c", boulder: "#77736c", den: "#5a2f2a" });
const THEMES = { fort: "#3b4a45", town: "#46563f", mine: "#3a3633", pass: "#5b6670" };
const DANGER = "#ff6b57", GOAL = "#ffe14d", READY = "#9be28f";

function drawLand(ctx, world) {
  const { place, goal, time } = world, { ground = [], rails = [], thin = [] } = place;
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = THEMES[place.theme] ?? THEMES.fort;
  ctx.fillRect(0, 0, place.width, place.height * TILT);
  ctx.globalAlpha = 1;
  for (const one of ground) if (one.kind === "ice") drawIce(ctx, one);
  for (const drop of place.drops) drawDrop(ctx, drop, place);
  for (const { x, y, r } of thin) oval(ctx, x, y, r, "#cfe3ea40", "#cfe3ea", 2);
  for (const { points } of rails) drawRail(ctx, points);
  for (const one of ground) if (one.kind === "wind") drawWind(ctx, world, one);
  if (goal && !goal.done && goal.kind !== "break") drawGoal(ctx, goal, time);
  for (const gate of place.gates ?? []) drawTownGate(ctx, world, gate);
  for (const spot of place.spots ?? []) {
    oval(ctx, spot.x, spot.y, spot.r, "#79d7ff18", "#79d7ff", 2);
    label(ctx, spot.name, spot.x, spot.y * TILT + spot.r * TILT + 18, "#cfe9f5", 15);
  }
  for (const body of world.bodies) for (const warn of body.warns ?? []) drawWarning(ctx, warn, time);
}

function drawIce(ctx, { x, y, width, height, r }) {
  if (r) return oval(ctx, x, y, r, "#a9d3e2", "#d8f0f7", 3);
  ctx.beginPath();
  ctx.roundRect(x, y * TILT, width, height * TILT, 40);
  ctx.fillStyle = "#8db6c4";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#cfe9f2";
  ctx.stroke();
}

function drawRail(ctx, points) {
  for (const [i, [x, y]] of points.slice(1).entries()) {
    const [fromX, fromY] = points[i], angle = Math.atan2(y - fromY, x - fromX), long = Math.hypot(x - fromX, y - fromY);
    const at = (along, side) => [fromX + Math.cos(angle) * along - Math.sin(angle) * side, (fromY + Math.sin(angle) * along + Math.cos(angle) * side) * TILT];
    for (let along = 10; along < long; along += 26) line(ctx, "#5b4632", 6, at(along, -17), at(along, 17));
    for (const side of [-11, 11]) line(ctx, "#a8a39a", 3, at(0, side), at(long, side));
  }
}

function drawWind(ctx, world, ground) {
  const { warn, blow } = world.windAt(ground), strong = Math.max(warn * 0.35, blow);
  if (!strong) return;
  const { x, y, width, height, angle } = ground, run = world.time * (blow ? 620 : 160);
  for (let i = 0; i < 70; i++) {
    const across = (i * 397) % 1000 / 1000, along = ((i * 211) % 997) / 997, isDown = Math.abs(Math.sin(angle)) > 0.7;
    const px = x + (isDown ? across * width : (along * width + run) % width), py = y + (isDown ? (along * height + run) % height : across * height), long = 30 + 60 * blow;
    ctx.globalAlpha = 0.55 * strong;
    line(ctx, "#eef8ff", 3, [px, py * TILT], [px + Math.cos(angle) * long, (py + Math.sin(angle) * long) * TILT]);
  }
  ctx.globalAlpha = 1;
}

function drawGoal(ctx, { kind, x, y, r, share, isOn, isBlocked }, time) {
  const tone = isBlocked ? DANGER : isOn ? READY : GOAL;
  oval(ctx, x, y, r + (isOn ? 0 : Math.sin(time * 4) * 4), `${tone}20`, tone, 4);
  if (kind === "hold") oval(ctx, x, y, r * share, `${tone}66`);
}

function drawTownGate(ctx, world, gate) {
  const ready = world.heroes.filter(({ atGate }) => atGate === gate.trip), tone = ready.length || gate.isUnderWay ? READY : GOAL;
  oval(ctx, gate.x, gate.y, gate.r, `${tone}22`, tone, 5);
  label(ctx, gate.name, gate.x, gate.y * TILT - 8, "#f4efe2", 21);
  const says = gate.leavesIn ? `${gate.isUnderWay ? "Joining" : "Setting out"} in ${gate.leavesIn}` : gate.isUnderWay ? "Friends are here. Walk in to join" : "Stand here to set out";
  label(ctx, says, gate.x, gate.y * TILT + 15, tone, 15);
  if (ready.length) label(ctx, `Ready: ${ready.map(({ name }) => name ?? "You").join(", ")}`, gate.x, gate.y * TILT + 36, "#f4efe2", 15);
}

function drawWarning(ctx, { x, y, r, angle, reach, wide, from, at }, time) {
  const share = clamp((time - from) / (at - from), 0, 1);
  if (r) {
    oval(ctx, x, y, r, `${DANGER}22`, DANGER, 3);
    return oval(ctx, x, y, r * share, `${DANGER}55`);
  }
  for (const [long, tone] of [[reach, `${DANGER}2c`], [reach * share, `${DANGER}40`]]) {
    outline(ctx, [ahead({ x, y }, angle, 0, -wide), ahead({ x, y }, angle, long, -wide), ahead({ x, y }, angle, long, wide), ahead({ x, y }, angle, 0, wide)]);
    ctx.fillStyle = tone;
    ctx.fill();
  }
}

function drawCrag(ctx, { x, y, r }) {
  const tall = 34 + r * 0.35;
  ctx.fillStyle = "#4b4640";
  ctx.beginPath();
  ctx.ellipse(x, y * TILT, r, r * TILT, 0, 0, Math.PI);
  ctx.ellipse(x, y * TILT - tall, r, r * TILT, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  oval(ctx, x, y - tall / TILT, r, "#6d665c", "#383430", 2);
}
