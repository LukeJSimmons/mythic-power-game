const TILT = 0.72;
const COLORS = { hero: "#f4efe2", ally: "#8fd0a5", hound: "#c4574d", archer: "#c98a3c", brute: "#8e4470", rock: "#8b8f94", shot: "#ffd37a", ram: "#7a4b3a", stone: "#5fb6d9" };
const TONES = { foe: "#ff6b57", shock: "#ffe2a0", crash: "#ffffff", power: "#79d7ff", miss: "#aab2bd", low: "#62c6ff", high: "#ff9a3d", react: "#ffe14d" };
const LOW = "#62c6ff", HIGH = "#ff9a3d";

function drawWayTo(ctx, x, y, width, height) {
  const edge = 34, at = { x: clamp(x, edge, width - edge), y: clamp(y, edge, height - edge) };
  if (Math.hypot(x - at.x, y - at.y) < 30) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(Math.atan2(y - at.y, x - at.x));
  ctx.beginPath();
  for (const [dx, dy] of [[20, 0], [-12, -17], [-4, 0], [-12, 17]]) ctx.lineTo(dx, dy);
  ctx.closePath();
  ctx.fillStyle = "#ff6b57";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#14171c";
  ctx.stroke();
  ctx.restore();
}

const view = { world: null, wide: 0, x: 0, y: 0 };

function drawWorld(ctx, world, width, height) {
  const ram = world.bodies.find(({ isBoss }) => isBoss);
  if (view.world !== world || !ram) Object.assign(view, { world, wide: 0, x: 0, y: 0 });
  view.wide += ((ram ? 1 : 0) - view.wide) * 0.06;
  const near = Math.max(0.5, Math.min(1.25, width / 980, height / 620));
  const zoom = near + (Math.max(0.42, Math.min(near, width / 1250, height / 760)) - near) * view.wide;
  const { hero } = world;
  const span = { x: width / 2 / zoom, y: height / 2 / zoom / TILT };
  const center = (at, half, size) => (half * 2 > size + 120 ? size / 2 : clamp(at, half - 60, size - half + 60));
  const lean = (axis) => clamp((ram[axis] - hero[axis]) / 2, -span[axis] * 0.8, span[axis] * 0.8);
  if (ram) for (const axis of ["x", "y"]) view[axis] += (lean(axis) - view[axis]) * 0.06;
  const camera = { x: center(hero.x + view.x, span.x, world.place.width), y: center(hero.y + view.y, span.y, world.place.height) };
  camera.toWorld = ({ x, y }) => ({ x: camera.x + (x - width / 2) / zoom, y: camera.y + (y - height / 2) / zoom / TILT });

  ctx.fillStyle = "#14171c";
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camera.x, -camera.y * TILT);
  if (!calmMotion.matches) ctx.translate(Math.sin(world.time * 90) * world.jolt, Math.cos(world.time * 77) * world.jolt);
  drawGround(ctx, world.place);
  drawLand(ctx, world);
  drawGate(ctx, world);
  drawBeneath(ctx, world);
  for (const body of world.bodies) if (body.kind === "ram") drawLane(ctx, world, body);
  for (const { x, y, text } of world.lesson?.signs ?? []) drawSign(ctx, x, y, text);
  for (const one of world.heroes) for (const circle of one.circles) drawCircle(ctx, circle, one.power.law, world.time);
  for (const body of world.bodies) drawField(ctx, body, world.time);
  if (world instanceof Trip) for (const foe of world.foes) if (foe.kind === "brute" && foe.windupLeft > 0 && !foe.dummy) drawSlam(ctx, foe);
  for (const mark of world.marks) {
    if (mark.type === "burst") drawBurst(ctx, mark, world.time);
    else if (["pulse", "area", "dust"].includes(mark.type)) drawMark(ctx, mark, world.time);
  }
  for (const body of world.bodies) oval(ctx, body.x, body.y, body.r * (1 - Math.min(0.4, body.z / 400)), "#0008");
  for (const body of world.bodies) if (body.z > 12) line(ctx, "#fff4", 1.5, [body.x, body.y * TILT], [body.x, topOf(body)], [3, 5]);
  for (const one of world.heroes) {
    let from = one.bend.apart ? null : one;
    for (const { body } of one.ties) {
      if (from) line(ctx, "#79d7ff", 3, [from.x, middle(from)], [body.x, middle(body)]);
      if (one.bend.apart) from = body;
    }
  }
  const standing = [...world.bodies, ...world.place.posts.map((post) => ({ ...post, post: true }))].sort((a, b) => a.y - b.y);
  for (const body of standing) body.post ? drawPost(ctx, body) : drawBody(ctx, body, world);
  for (const mark of world.marks) {
    if (mark.type === "number") drawNumber(ctx, mark, world.time, world.training);
    if (mark.type === "word") drawWord(ctx, mark, world.time);
    if (mark.type === "flow") drawFlow(ctx, mark, world.time);
    if (mark.type === "lob") drawLob(ctx, mark, world.time);
  }
  for (const one of world.heroes) for (const [body, count] of one.marked) drawMarks(ctx, body, count);
  if (world.training) for (const body of world.bodies) drawState(ctx, body);
  drawReach(ctx, world);
  for (const one of world.heroes) drawMovement(ctx, world, one);
  ctx.restore();
  if (ram) drawWayTo(ctx, width / 2 + (ram.x - camera.x) * zoom, height / 2 + (ram.y - camera.y) * TILT * zoom, width, height);
  return camera;
}

const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");

function drawFlow(ctx, { from, to, tone, born, life }, time) {
  const age = (time - born) / life;
  ctx.fillStyle = TONES[tone];
  for (let i = 0; i < 7; i++) {
    const along = clamp(age * 1.5 - i * 0.08, 0, 1);
    if (along === 0 || along === 1) continue;
    ctx.beginPath();
    ctx.arc(from.x + (to.x - from.x) * along, middle(from) + (middle(to) - middle(from)) * along - Math.sin(along * Math.PI) * 24, 6 - i * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWord(ctx, { body, text, high, tone, born, life }, time) {
  const age = (time - born) / life;
  ctx.globalAlpha = 1 - age ** 3;
  ctx.font = "800 18px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#14171c";
  ctx.fillStyle = tone ? TONES[tone] : high ? HIGH : LOW;
  const y = middle(body) - body.r - (tone ? 36 : 18) - age * 12;
  ctx.strokeText(text, body.x, y);
  ctx.fillText(text, body.x, y);
  ctx.globalAlpha = 1;
}

function outline(ctx, points) {
  ctx.beginPath();
  for (const { x, y } of points) ctx.lineTo(x, y * TILT);
  ctx.closePath();
}

function drawBurst(ctx, { x, y, r, born, life }, time) {
  const age = clamp((time - born) / life, 0, 1), wide = r * (1 - (1 - age) ** 3);
  ctx.globalAlpha = 1 - age;
  oval(ctx, x, y, wide, "#ffb34740", "#ffb347", 10 * (1 - age) + 2);
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6, inner = wide * 0.55;
    line(ctx, "#ffe3a8", 5 * (1 - age) + 1, [x + Math.cos(angle) * inner, (y + Math.sin(angle) * inner) * TILT], [x + Math.cos(angle) * wide, (y + Math.sin(angle) * wide) * TILT]);
  }
  ctx.globalAlpha = 1;
}

function drawSlam(ctx, foe) {
  const reach = SLAM.reach * foe.scale + foe.r;
  oval(ctx, foe.x, foe.y, reach, "#ff6b5718", "#ff6b57", 3);
  oval(ctx, foe.x, foe.y, reach * clamp(1 - foe.windupLeft / foe.windup, 0, 1), "#ff6b5738");
}

function drawReach(ctx, world) {
  const { hero, aim = hero.facing, distance = 200 } = world;
  outline(ctx, world.areaOf(hero, aim, distance).points);
  ctx.strokeStyle = "#79d7ff70";
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawMovement(ctx, world, hero) {
  const { hero: own, aim = hero.facing, distance = 200 } = world;
  const isReady = hero === own && world.time >= (hero.ready.dash ?? 0);
  if (!hero.dashing && !isReady) return;
  for (const shown of hero.power.movement.shows?.(world, hero, aim, distance) ?? []) {
    ctx.globalAlpha = hero.dashing ? 1 : 0.7;
    if (shown.type === "spot") {
      ctx.setLineDash(hero.dashing ? [] : [9, 7]);
      oval(ctx, shown.x, shown.y, shown.r, `${HIGH}22`, HIGH, 3);
      ctx.setLineDash([]);
    }
    if (shown.type === "rope") line(ctx, "#e8d3a0", 4, [hero.x, middle(hero)], [shown.to.x, middle(shown.to)]);
    if (shown.type === "plough") drawPlough(ctx, hero, shown.angle);
  }
  ctx.globalAlpha = 1;
}

function drawPlough(ctx, hero, angle) {
  const wide = hero.r + 14, lift = hero.z + hero.r * 0.5;
  const edge = (turn, reach) => [hero.x + Math.cos(angle + turn) * reach, (hero.y + Math.sin(angle + turn) * reach) * TILT - lift];
  ctx.beginPath();
  for (let turn = -1.2; turn <= 1.21; turn += 0.2) ctx.lineTo(...edge(turn, wide + 9 * Math.cos(turn)));
  for (let turn = 1.2; turn >= -1.21; turn -= 0.2) ctx.lineTo(...edge(turn, wide - 6));
  ctx.closePath();
  ctx.fillStyle = HIGH;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#14171c";
  ctx.stroke();
  for (const turn of [2.5, 3.14, 3.78]) line(ctx, "#fff9", 3, edge(turn, hero.r + 8), edge(turn, hero.r + 44));
}

function drawLob(ctx, { from, to, born, life }, time) {
  const along = clamp((time - born) / life, 0, 1);
  ctx.beginPath();
  ctx.arc(from.x + (to.x - from.x) * along, (from.y + (to.y - from.y) * along) * TILT - from.z * (1 - along) - 16 - Math.sin(along * Math.PI) * 90, 9, 0, Math.PI * 2);
  ctx.fillStyle = TONES.power;
  ctx.fill();
}

function drawCircle(ctx, { x, y, r, level, until }, law, time) {
  const tone = level > 0 ? HIGH : LOW;
  ctx.globalAlpha = Math.min(1, (until - time) / 2);
  oval(ctx, x, y, r, `${tone}30`, tone, 4);
  ctx.font = "800 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = tone;
  ctx.fillText(level > 0 ? law.high : law.low, x, (y + r) * TILT + 18);
  ctx.globalAlpha = 1;
}

function drawField(ctx, { x, y, r, pull, scale }, time) {
  if (Math.abs(pull) < 0.4) return;
  const reach = FIELD.reach * Math.sqrt(scale) * 0.75;
  for (const offset of [0, 1 / 3, 2 / 3]) {
    const out = (time * 0.9 + offset) % 1, along = pull > 0 ? 1 - out : out;
    ctx.globalAlpha = Math.sin(out * Math.PI) * 0.4 * Math.min(1, Math.abs(pull));
    oval(ctx, x, y, r + (reach - r) * along, null, pull > 0 ? HIGH : LOW, 3);
  }
  ctx.globalAlpha = 1;
}

function drawMarks(ctx, body, count) {
  if (count > 4) return label(ctx, `${count} marks`, body.x, topOf(body) + 6, TONES.power, 17);
  for (let i = 0; i < count; i++) {
    ctx.beginPath();
    ctx.arc(body.x + (i - (count - 1) / 2) * 17, topOf(body) + 10, 4 + count * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = TONES.power;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#14171c";
    ctx.stroke();
  }
}

const topOf = (body) => body.y * TILT - body.z;
const middle = (body) => topOf(body) - body.r * 0.8;

function oval(ctx, x, y, r, fill, edge, width = 3) {
  ctx.beginPath();
  ctx.ellipse(x, y * TILT, Math.max(0, r), Math.max(0, r * TILT), 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke(); }
}

function line(ctx, color, width, from, to, dash = []) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawDrop(ctx, drop, place) {
  if (drop.r) return oval(ctx, drop.x, drop.y, drop.r, "#0b0d10", "#26302d", 6);
  const { x, y, width, height } = drop, top = y * TILT;
  ctx.fillStyle = "#0b0d10";
  ctx.fillRect(x, top, width, height * TILT);
  if (y > 0 && !place.drops.some((other) => other !== drop && other.y + other.height >= y && other.x < x + width && other.x + other.width > x && other.y < y && other.width > width)) {
    const face = ctx.createLinearGradient(0, top, 0, top + 70);
    face.addColorStop(0, "#5b5246");
    face.addColorStop(1, "#0b0d10");
    ctx.fillStyle = face;
    ctx.fillRect(x, top, width, 70);
  }
  const edges = [[y > 0, x, y, x + width, y], [y + height < place.height, x, y + height, x + width, y + height], [x > 0, x, y, x, y + height], [x + width < place.width, x + width, y, x + width, y + height]];
  for (const [isInside, x1, y1, x2, y2] of edges) {
    const beyond = [[(x1 + x2) / 2, (y1 + y2) / 2 - 3], [(x1 + x2) / 2, (y1 + y2) / 2 + 3], [(x1 + x2) / 2 - 3, (y1 + y2) / 2], [(x1 + x2) / 2 + 3, (y1 + y2) / 2]];
    if (isInside && beyond.some(([bx, by]) => !place.drops.some((one) => isOver({ x: bx, y: by }, one)))) line(ctx, "#b9ab8d", 5, [x1, y1 * TILT], [x2, y2 * TILT]);
  }
}

function drawGate(ctx, world) {
  const { gate } = world.place;
  if (!gate || !world.cleared) return;
  const isOpen = world.canLeave, sway = Math.sin(world.time * 5) * 6;
  for (const back of [0, 26, 52]) {
    const x = gate.x - 34 - back + (isOpen ? sway : 0), y = gate.y * TILT;
    ctx.beginPath();
    for (const [dx, dy] of [[-10, -18], [8, 0], [-10, 18]]) ctx.lineTo(x + dx, y + dy);
    ctx.lineWidth = 7;
    ctx.strokeStyle = isOpen ? "#9be28f" : "#7c858f";
    ctx.stroke();
  }
  label(ctx, isOpen ? "Walk on" : "Choose first", gate.x - 62, gate.y * TILT - 34, isOpen ? "#9be28f" : "#c9ced6", 18);
}

function drawLane(ctx, world, ram) {
  if (ram.mood !== "aim" || world.has(ram, "stunned")) return;
  const long = RAM.speed * 1.3, side = ram.r;
  outline(ctx, [ahead(ram, ram.facing, 0, -side), ahead(ram, ram.facing, long, -side), ahead(ram, ram.facing, long, side), ahead(ram, ram.facing, 0, side)]);
  const isSet = world.time > ram.chargesAt - 0.3;
  ctx.fillStyle = isSet ? "#ff6b5766" : "#ff6b5730";
  ctx.fill();
}

function drawHorns(ctx, body) {
  const { facing, r } = body, lift = middle(body);
  for (const side of [-1, 1]) {
    const at = (along, across) => [body.x + Math.cos(facing) * along - Math.sin(facing) * across * side, lift + (Math.sin(facing) * along + Math.cos(facing) * across * side) * TILT];
    ctx.beginPath();
    ctx.moveTo(...at(r * 0.5, r * 0.55));
    ctx.quadraticCurveTo(...at(r * 0.9, r * 1.35), ...at(r * 1.55, r * 0.75));
    ctx.lineWidth = Math.max(3, r * 0.22);
    ctx.strokeStyle = "#14171c";
    ctx.stroke();
    ctx.lineWidth = Math.max(1.5, r * 0.13);
    ctx.strokeStyle = "#eadfc4";
    ctx.stroke();
  }
}

function drawGround(ctx, place) {
  ctx.fillStyle = "#3b4a45";
  ctx.fillRect(0, 0, place.width, place.height * TILT);
  for (let x = 100; x < place.width; x += 100) line(ctx, "#43534e", 1, [x, 0], [x, place.height * TILT]);
  for (let y = 100; y < place.height; y += 100) line(ctx, "#43534e", 1, [0, y * TILT], [place.width, y * TILT]);
  for (const drop of place.drops) drawDrop(ctx, drop, place);
}

function drawPost(ctx, post) {
  if (post.isRock) return drawCrag(ctx, post);
  const tall = post.isPillar || post.isProp ? 62 : 38;
  ctx.fillStyle = post.isPillar ? "#7d8076" : "#6b5a45";
  ctx.fillRect(post.x - post.r, post.y * TILT - tall, post.r * 2, tall);
  if (post.isPillar) oval(ctx, post.x, post.y, post.r, "#7d8076");
  oval(ctx, post.x, post.y - tall / TILT, post.r, post.isPillar ? "#a5a89b" : "#8a7559");
}

function drawMark(ctx, mark, time) {
  const age = (time - mark.born) / mark.life;
  ctx.globalAlpha = (1 - age) * 0.75;
  if (mark.type === "pulse") oval(ctx, mark.x, mark.y, mark.r * (0.4 + 0.6 * Math.sqrt(age)), null, TONES[mark.tone], 6);
  if (mark.type === "dust") oval(ctx, mark.x, mark.y, mark.r * (0.6 + age * 1.2), "#c9bfa5");
  if (mark.type === "area") {
    outline(ctx, mark.points);
    ctx.fillStyle = TONES[mark.tone];
    ctx.globalAlpha *= 0.55;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const CAUSES = { fall: "fall", crash: "crash", crush: "crushed", swell: "squeezed", merge: "burst", shock: "shockwave", hit: "hit", react: "reaction", tie: "shared", pit: "pit", shot: "arrow", tear: "torn", topple: "toppled", tread: "trodden", cut: "cut", bruise: "bruised", boom: "boom", sneak: "unheard" };

function label(ctx, text, x, y, color, size = 15) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#14171c";
  ctx.fillStyle = color;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

function drawSign(ctx, x, y, text) { label(ctx, text, x, y * TILT, "#a9bab4", 22); }

function drawState(ctx, body) {
  const [law, dial] = Object.entries(body.dials).find(([, { level }]) => Math.abs(level) > 0.5) ?? [];
  const below = body.y * TILT + body.r * TILT + 16;
  if (dial) label(ctx, dial.level > 0 ? LAWS[law].high : LAWS[law].low, body.x, below, dial.level > 0 ? HIGH : LOW);
  else if (body.weak) label(ctx, "weak", body.x, below, "#f4efe2");
}

function drawNumber(ctx, mark, time, named) {
  const age = (time - mark.born) / mark.life;
  ctx.globalAlpha = 1 - age * age;
  ctx.font = "700 17px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#14171c";
  ctx.fillStyle = mark.foe ? (mark.cause === "tie" ? "#79d7ff" : "#fff") : "#ff8d7a";
  const y = mark.y * TILT - mark.z - 10 - age * 26;
  const text = named ? `${mark.text} ${CAUSES[mark.cause]}` : mark.text;
  ctx.strokeText(text, mark.x, y);
  ctx.fillText(text, mark.x, y);
  ctx.globalAlpha = 1;
}

function drawBody(ctx, body, world) {
  if (body.under) return drawMound(ctx, body);
  const { x, r } = body, y = middle(body);
  const strongest = Object.values(body.dials).reduce((most, { level }) => (Math.abs(level) > Math.abs(most) ? level : most), 0);
  const kick = body.isFoe && body.z > 12 ? Math.sin(world.time * 22 + body.x) * 0.25 : 0;
  const swift = Math.hypot(body.vx, body.vy) * body.pace;
  if (body.pace > 1.3 && swift > 150) for (const back of [0.03, 0.06, 0.09]) {
    ctx.globalAlpha = 0.3 - back * 2;
    ctx.beginPath();
    ctx.arc(x - body.vx * body.pace * back, y - body.vy * body.pace * back * TILT, r, 0, Math.PI * 2);
    ctx.fillStyle = HIGH;
    ctx.fill();
  }
  const heavy = clamp((body.gravity - 1) / 1.6, 0, 1);
  if (heavy > 0.2 && body.z < 6) for (const turn of [0.3, 1.5, 2.6, 3.7, 4.9])
    line(ctx, "#14171c", 4 * heavy, [x + Math.cos(turn) * r, body.y * TILT + Math.sin(turn) * r * TILT],
      [x + Math.cos(turn) * r * (1 + heavy), body.y * TILT + Math.sin(turn) * r * TILT * (1 + heavy)]);
  ctx.save();
  ctx.translate(x, y + heavy * r * 0.25);
  ctx.rotate(kick);
  const springy = clamp((body.bounce - 0.6) / 0.7, 0, 1) * Math.sin(world.time * 16 + body.x) * 0.16;
  const limp = clamp((0.25 - body.bounce) / 0.25, 0, 1) * 0.2;
  drawStature(ctx, body);
  ctx.scale(1 + heavy * 0.22 + springy + limp, 1 - heavy * 0.22 - springy - limp);
  ctx.globalAlpha = body.down || body.ghost ? 0.35 : 1;
  ctx.beginPath();
  if (body.kind === "rock") for (const turn of [0, 1, 2, 3, 4, 5]) ctx.lineTo(Math.cos(turn + 0.3) * r, Math.sin(turn + 0.3) * r);
  else ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = world.has(body, "hurt") ? "#fff" : body.kind === "hero" && body !== world.hero ? COLORS.ally : COLORS[body.kind];
  ctx.fill();
  ctx.lineWidth = Math.abs(strongest) > 0.3 ? 5 : 2.5;
  ctx.strokeStyle = strongest > 0.3 ? HIGH : strongest < -0.3 ? LOW : "#14171c";
  if (body.ghost) ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (body.toughness > 1.3) {
    ctx.beginPath();
    ctx.rect(-r - 6, -r - 6, r * 2 + 12, r * 2 + 12);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#c9ced6";
    ctx.stroke();
  }
  if (body.isFoe || body.kind === "hero") {
    const lookX = Math.cos(body.facing) * r * 0.45, lookY = Math.sin(body.facing) * r * 0.4;
    ctx.fillStyle = "#14171c";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(lookX - Math.sin(body.facing) * side * r * 0.3, lookY + Math.cos(body.facing) * side * r * 0.25, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawSkin(ctx, body, world.time);
  ctx.restore();
  if (body.kind === "ram") drawHorns(ctx, body);
  drawExtras(ctx, body);
  if (body.windupLeft > 0) oval(ctx, x, body.y, r + 9, null, "#ff6b57", 4);
  if (Number.isFinite(body.hp) && body.hp < body.maxHp && !body.down) {
    const wide = body.isBoss ? 110 : 36, tall = body.isBoss ? 9 : 5;
    ctx.fillStyle = "#14171c";
    ctx.fillRect(x - wide / 2, y - r - 6 - tall, wide, tall);
    ctx.fillStyle = body.isFoe ? "#ff6b57" : "#9be28f";
    ctx.fillRect(x - wide / 2, y - r - 6 - tall, wide * (body.hp / body.maxHp), tall);
  }
  if (body.kind === "hero" && body !== world.hero && body.name) label(ctx, body.down ? `${body.name} is down` : body.name, x, y - r - 18, COLORS.ally, 15);
  if (body.down && body.helped > 0) oval(ctx, x, body.y, r + 14 * (1 - body.helped / HELP.seconds) + 6, null, "#9be28f", 5);
  if (body.kind === "hero") drawDial(ctx, x + r + 12, y, body.dials[body.law]?.level ?? 0, body.limit);
}

function drawStature(ctx, { r, tall = 0, lean = 0, leanAngle = 0 }) {
  if (Math.abs(tall) < 0.1) return;
  ctx.translate(0, r * 0.8);
  if (lean) ctx.rotate(Math.cos(leanAngle) * lean * 1.45);
  if (lean) ctx.scale(1, 1 - Math.abs(Math.sin(leanAngle)) * lean * 0.5);
  ctx.scale(tall > 0 ? 1 - tall * 0.12 : 1 - tall * 0.2, tall > 0 ? 1 + tall * 0.75 : 1 + tall * 0.38);
  ctx.translate(0, -r * 0.8);
}

function drawSkin(ctx, { r, x, edge = 0, noise = 0, slick = 0, sticky = 0 }, time) {
  ctx.lineWidth = 2;
  if (edge > 0.3) for (let i = 0; i < 9; i++) {
    const turn = (i * Math.PI * 2) / 9, long = r + 4 + edge * 7;
    ctx.beginPath();
    for (const [by, reach] of [[-0.2, r - 1], [0, long], [0.2, r - 1]]) ctx.lineTo(Math.cos(turn + by) * reach, Math.sin(turn + by) * reach);
    ctx.fillStyle = "#e9eef2";
    ctx.fill();
    ctx.strokeStyle = "#14171c";
    ctx.stroke();
  }
  if (edge < -0.3) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 3 - edge * 2, 0, Math.PI * 2);
    ctx.lineWidth = -edge * 4 + 2;
    ctx.strokeStyle = "#d9c7b8";
    ctx.stroke();
  }
  if (sticky > 0.3) for (let i = 0; i < 7; i++) {
    const turn = (i * Math.PI * 2) / 7 + 0.3;
    ctx.beginPath();
    ctx.arc(Math.cos(turn) * (r + 2), Math.sin(turn) * (r + 2), 3 + sticky * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = "#d98a2b";
    ctx.fill();
  }
  if (slick > 0.3) for (const [from, to] of [[3.5, 4.6], [4.8, 5.1]]) {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, from, to);
    ctx.lineWidth = 2 + slick * 2;
    ctx.strokeStyle = "#dff6ff";
    ctx.stroke();
  }
  if (noise > 0.3) for (const side of [0, Math.PI]) for (const ring of [0, 1, 2]) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 7 + ring * 7 + Math.sin(time * 18 + x + ring) * 2.5, side - 0.5, side + 0.5);
    ctx.lineWidth = 1 + noise * 1.2;
    ctx.strokeStyle = HIGH;
    ctx.stroke();
  }
  if (noise < -0.3) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r * 0.45);
    ctx.lineTo(r * 0.5, r * 0.45);
    ctx.lineWidth = 4;
    ctx.strokeStyle = LOW;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = "#14171c66";
    ctx.fill();
  }
}

function drawDial(ctx, x, y, level, limit = LIMIT) {
  const half = limit * 14;
  ctx.fillStyle = "#14171ccc";
  ctx.fillRect(x - 4, y - half - 1, 8, half * 2 + 2);
  ctx.fillStyle = level > 0 ? HIGH : LOW;
  ctx.fillRect(x - 3, y, 6, clamp(-level, -limit, limit) * 14);
  ctx.fillStyle = "#fff";
  ctx.fillRect(x - 6, y - 1, 12, 2);
}
