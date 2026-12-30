const PAINT = {
  cream: "#F6EAD2", sand: "#F0DFBF", path: "#E9D2A8", soil: "#C99B70", furrow: "#BA8A60",
  wheat: "#E8BE6A", wheatLight: "#F3D592", sprout: "#A9B07A", sproutLight: "#BEC48F",
  clay: "#C9785A", clayLight: "#DB9273", wall: "#FFF8EA", door: "#8A5F4A",
  olive: "#93A06A", oliveLight: "#A9B580", pine: "#76875C", pineLight: "#8C9C6F",
  bark: "#6B4A3C", barkLight: "#86614F", wood: "#D9AE7C", woodLight: "#EACB9F",
  river: "#86B3AA", riverLight: "#A5CAC0", bank: "#E3CC9F", fish: "#4F7F7B",
  stone: "#B7A794", stoneLight: "#D0C3B1", stoneDark: "#9A8A79", ore: "#B5643C",
  ridge: "#E6C3A1", ridgeLight: "#EDD0B1", cliff: "#B98868", cliffDark: "#A47458",
  foe: "#4A3242", foeLight: "#67495B", eye: "#FFE9C9", face: "#FBE3C4", shadow: "#6B4A3C",
};
const SIGNAL = { high: "#A8327D", low: "#1F6FA3", danger: "#D3302F", reaction: "#FFFFFF" };
const HOODS = [["#2E6B68", "#3F8480"], ["#46508C", "#5F69A8"], ["#4C5560", "#67717D"], ["#5B6B2F", "#758643"], ["#7A4B2A", "#96643F"], ["#B47C1C", "#CF9A3A"]];
const PAINT_SQUASH = 0.72, PAINT_WIDE = 1300, PAINT_TALLEST = 190;
const PAINT_FULL = Math.PI * 2;

const paintNoise = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const paintOval = (ctx, x, y, rx, ry, colour, turn = 0) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, PAINT_FULL);
  ctx.fill();
};
const paintRing = (ctx, x, y, rx, ry, colour, width) => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, PAINT_FULL);
  ctx.stroke();
};
const paintBox = (ctx, x, y, w, h, r, colour) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};
const paintTrace = (ctx, points, closed = true) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (closed) ctx.closePath();
};
const paintPoly = (ctx, points, colour, edge = 0) => {
  paintTrace(ctx, points);
  ctx.fillStyle = colour;
  ctx.fill();
  if (!edge) return;
  ctx.strokeStyle = colour;
  ctx.lineWidth = edge;
  ctx.stroke();
};
const paintLine = (ctx, points, colour, width) => {
  paintTrace(ctx, points, false);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
};
const paintShadow = (ctx, x, y, rx, ry = rx * 0.45, turn = 0) => {
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * 0.17;
  paintOval(ctx, x + rx * 0.18, y + 2, rx, ry, PAINT.shadow, turn);
  ctx.globalAlpha = before;
};

const paintHides = (front, hero, wide, high) => front.y > hero.y && Math.abs(front.x - hero.x) < wide && (front.y - hero.y) * PAINT_SQUASH < high;

class Painter {
  constructor(canvas) {
    Object.assign(this, { canvas, ctx: canvas.getContext("2d"), camera: null, drawnAt: 0, zoom: 1, life: new Life() });
    this.resize();
  }

  resize() {
    const { canvas } = this, ratio = Math.min(2, window.devicePixelRatio || 1);
    const wide = canvas.clientWidth || window.innerWidth, high = canvas.clientHeight || window.innerHeight;
    if (this.wide === wide && this.high === high && this.ratio === ratio) return;
    Object.assign(this, { wide, high, ratio, zoom: Math.max(0.6, wide / PAINT_WIDE) });
    canvas.width = Math.round(wide * ratio);
    canvas.height = Math.round(high * ratio);
  }

  follow(world) {
    const { hero } = world, now = performance.now(), dt = Math.min(0.1, (now - this.drawnAt) / 1000);
    const goal = { x: hero.x, y: hero.y * PAINT_SQUASH - 20 };
    const isFar = !this.camera || Math.hypot(goal.x - this.camera.x, goal.y - this.camera.y) > 900;
    const ease = 1 - Math.exp(-dt * 7);
    this.camera = isFar ? goal : { x: this.camera.x + (goal.x - this.camera.x) * ease, y: this.camera.y + (goal.y - this.camera.y) * ease };
    this.drawnAt = now;
  }

  toWorld(px, py) {
    const camera = this.camera ?? { x: 0, y: 0 };
    return { x: camera.x + (px - this.wide / 2) / this.zoom, y: (camera.y + (py - this.high / 2) / this.zoom) / PAINT_SQUASH };
  }

  view() {
    const halfWide = this.wide / 2 / this.zoom, halfHigh = this.high / 2 / this.zoom, { x, y } = this.camera;
    return { left: x - halfWide, right: x + halfWide, top: y - halfHigh, bottom: y + halfHigh };
  }

  draw(world, { aim, distance = 200 } = {}) {
    this.resize();
    this.follow(world);
    const { ctx } = this, view = this.view(), scale = this.zoom * this.ratio, unit = Math.max(1, 0.85 / this.zoom);
    const shake = paintIsCalm() ? 0 : Math.min(7, world.jolt || 0), jolt = shake * Math.sin(world.time * 70), slip = shake * 0.6 * Math.sin(world.time * 53);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PAINT.cream;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(scale, 0, 0, scale, this.canvas.width / 2 - (this.camera.x + slip) * scale, this.canvas.height / 2 - (this.camera.y + jolt) * scale);
    Object.assign(ctx, { lineCap: "round", lineJoin: "round" });
    paintGround(ctx, view, world.time);
    const seen = this.seen(world, view);
    this.life.look(world, seen, view, this.camera);
    paintClouds(ctx, world, view);
    paintBits(ctx, world, this.life, true);
    const picks = this.picks = paintPick(world, seen, this.life, this.picks, unit);
    paintUnder(ctx, world, seen, view, aim, distance, picks);
    paintOutlands(ctx, world, view);
    for (const site of PAGE_SITES) if (site.x > view.left - 120 && site.x < view.right + 120 && site.y * PAINT_SQUASH > view.top - 120 && site.y * PAINT_SQUASH < view.bottom + 120) paintSite(ctx, world, site);
    for (const one of seen) one.house ? paintHouse(ctx, one, paintHides(one, world.hero, one.size * 0.5, one.size * 0.75)) : paintBody(ctx, world, one, one.kind === "tree" && paintHides(one, world.hero, 34 * one.scale * (one.size ?? 1), 95 * one.scale * (one.size ?? 1)), this.life);
    for (const one of seen) if (one.house) paintSmoke(ctx, world, one);
    paintBits(ctx, world, this.life, false);
    paintBirds(ctx, world, this.life, view);
    paintDark(ctx, world, view);
    paintWind(ctx, world, view);
    const reason = paintPlacing(ctx, world, view, unit);
    paintOver(ctx, world, seen, view, unit, picks, reason);
    paintMarks(ctx, world, seen, unit, { x: world.hero.x + Math.cos(aim) * distance, y: world.hero.y + Math.sin(aim) * distance });
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    paintHurtEdge(ctx, world, this.life, this.wide, this.high);
    ctx.globalAlpha = 1;
  }

  seen(world, view) {
    const isNear = (x, y, room) => x > view.left - room && x < view.right + room && y * PAINT_SQUASH > view.top - room * 0.6 && y * PAINT_SQUASH < view.bottom + room + PAINT_TALLEST * 0.5;
    const list = world.bodies.filter((body) => !body.gone && !body.buried && isNear(body.x, body.y, (MADE_REACHES[body.kind] ? 180 : 80) * Math.max(1, body.scale) + (body.z || 0)));
    for (const house of MAP.houses ?? []) if (isNear(house.x, house.y, 300)) list.push({ ...house, house: true });
    const layer = ({ kind, z }) => (kind === "soil" || (kind === "fish" && !(z > 4)) ? 0 : madeIsFlat(kind) ? 1 : 2);
    return list.sort((a, b) => layer(a) - layer(b) || a.y - b.y);
  }
}

const MARK_COLOURS = { airy: "#6FA8C7", sturdy: "#86614F", clinging: "#C97B3D", swift: "#7F9A4C" };
function paintMarks(ctx, world, seen, unit, point) {
  const aimed = markAimed(seen, point);
  ctx.save();
  ctx.font = `700 ${14 * unit}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const body of seen) {
    const mark = body.house ? "" : markShown(body);
    if (!mark) continue;
    const x = body.x, y = body.y * PAINT_SQUASH + 16 * unit, size = 11 * unit;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
    ctx.fillStyle = MARK_COLOURS[markGroup(mark)];
    ctx.fill();
    ctx.lineWidth = 5 * unit;
    ctx.strokeStyle = "#4A342B";
    ctx.stroke();
    ctx.lineWidth = 2.5 * unit;
    ctx.strokeStyle = PAINT.cream;
    ctx.stroke();
    ctx.fill();
    if (body !== aimed) continue;
    ctx.lineWidth = 3 * unit;
    ctx.strokeText(markName(mark), x, y + 20 * unit);
    ctx.fillStyle = "#4A342B";
    ctx.fillText(markName(mark), x, y + 20 * unit);
  }
  ctx.restore();
}
