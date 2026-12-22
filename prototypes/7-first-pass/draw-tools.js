const TILT = 0.72, UP = 0.86;
const INK = "#15121b", STONE = "#ece2cb", STONE_SHADE = "#b9ab90", BRONZE = "#a87a45", BRONZE_SHADE = "#6d4a2b", GOLD = "#ffd05c", GOLD_SHADE = "#b57a1e";
const LOW = "#62c6ff", HIGH = "#ff9a3d", DANGER = "#ff5a48";
const TONES = { foe: DANGER, shock: "#ffe2a0", crash: "#ffffff", power: "#a5e4ff", miss: "#aab2bd", low: LOW, high: HIGH, react: "#ffe14d" };
const TAU = Math.PI * 2;

const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");
const isCalm = () => calmMotion.matches;

const topOf = (body) => body.y * TILT - body.z;
const middle = (body) => topOf(body) - body.r * 0.8;

function chance(text) {
  let seed = 2166136261;
  for (const letter of String(text)) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const kept = new Map();
function keep(key, make) {
  if (!kept.has(key)) kept.set(key, make());
  return kept.get(key);
}

const SHARP = 2.5;
const makeCanvas = (width, height) => Object.assign(document.createElement("canvas"), { width: Math.ceil(width), height: Math.ceil(height) });

function stamp(key, { left, right, top, bottom }, paint) {
  return keep(`stamp ${key}`, () => {
    const canvas = makeCanvas((left + right) * SHARP, (top + bottom) * SHARP), ctx = canvas.getContext("2d");
    ctx.scale(SHARP, SHARP);
    ctx.translate(left, top);
    ctx.lineJoin = ctx.lineCap = "round";
    paint(ctx);
    return { canvas, left, top, width: left + right, height: top + bottom };
  });
}

const putStamp = (ctx, { canvas, left, top, width, height }, x, y, scale = 1) => ctx.drawImage(canvas, x - left * scale, y - top * scale, width * scale, height * scale);

function oval(ctx, x, y, r, fill, edge, width = 3) {
  ctx.beginPath();
  ctx.ellipse(x, y * TILT, Math.max(0, r), Math.max(0, r * TILT), 0, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke(); }
}

function line(ctx, color, width, from, to, dash) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.stroke();
  if (dash) ctx.setLineDash([]);
}

function outline(ctx, points) {
  ctx.beginPath();
  for (const { x, y } of points) ctx.lineTo(x, y * TILT);
  ctx.closePath();
}

function label(ctx, text, x, y, color, size = 15) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = Math.max(3, size * 0.26);
  ctx.strokeStyle = INK;
  ctx.fillStyle = color;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

function polygon(ctx, points) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
}

const star = (points, long, short, turn = -Math.PI / 2) =>
  Array.from({ length: points * 2 }, (_, i) => [Math.cos(turn + (i * Math.PI) / points) * (i % 2 ? short : long), Math.sin(turn + (i * Math.PI) / points) * (i % 2 ? short : long)]);

class Figure {
  constructor(ctx, facing, { rim = null, flash = false, glow = false, line = 0.13 } = {}) {
    Object.assign(this, { ctx, rim, flash, glow, line, forward: { x: Math.cos(facing), y: Math.sin(facing) }, parts: [] });
  }

  at(front, side, up) {
    const { x, y } = this.forward;
    return [x * front - y * side, (y * front + x * side) * TILT - up * UP];
  }

  near(front, side) { return this.forward.y * front + this.forward.x * side; }

  add(depth, paint) { this.parts.push({ depth, paint }); }

  finish() {
    const { ctx, parts } = this;
    ctx.lineJoin = ctx.lineCap = "round";
    parts.sort((a, b) => a.depth - b.depth);
    if (this.rim) {
      this.isRim = true;
      for (const { paint } of parts) paint();
      this.isRim = false;
    }
    for (const { paint } of parts) paint();
  }

  fill(color) {
    const { ctx } = this;
    if (this.isRim) {
      ctx.strokeStyle = this.rim;
      ctx.lineWidth = this.line + 0.34;
      return ctx.stroke();
    }
    ctx.lineWidth = this.line;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = this.flash ? "#fff" : color;
    ctx.fill();
    if (!this.glow) return;
    ctx.fillStyle = "#ffffff70";
    ctx.fill();
  }

  shade(color) {
    if (this.isRim || this.flash) return;
    this.ctx.fillStyle = color;
    this.ctx.fill();
  }

  ball(front, side, up, r, color, light, depth = this.near(front, side)) {
    this.add(depth, () => {
      const [x, y] = this.at(front, side, up), { ctx } = this;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      this.fill(color);
      if (!light || this.isRim) return;
      ctx.beginPath();
      ctx.arc(x - r * 0.24, y - r * 0.26, r * 0.6, 0, TAU);
      this.shade(light);
    });
  }

  limb(from, to, wide, color, depth = this.near((from[0] + to[0]) / 2, (from[1] + to[1]) / 2)) {
    this.add(depth, () => {
      const { ctx } = this;
      ctx.beginPath();
      ctx.moveTo(...this.at(...from));
      ctx.lineTo(...this.at(...to));
      this.rope(wide, color);
    });
  }

  rope(wide, color) {
    const { ctx } = this;
    if (this.isRim) {
      ctx.strokeStyle = this.rim;
      ctx.lineWidth = wide + 0.34;
      return ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = wide + this.line * 1.5;
    ctx.stroke();
    ctx.strokeStyle = this.flash ? "#fff" : color;
    ctx.lineWidth = wide;
    ctx.stroke();
  }

  curve(from, bend, to, wide, color, depth = this.near(bend[0], bend[1])) {
    this.add(depth, () => {
      this.ctx.beginPath();
      this.ctx.moveTo(...this.at(...from));
      this.ctx.quadraticCurveTo(...this.at(...bend), ...this.at(...to));
      this.rope(wide, color);
    });
  }

  plate(points, color, depth = Math.max(...points.map(([front, side]) => this.near(front, side)))) {
    this.add(depth, () => {
      polygon(this.ctx, points.map((point) => this.at(...point)));
      this.fill(color);
    });
  }

  bell(low, high, color, light, { drift = 0, depth = 0, front = 0, side = 0 } = {}) {
    this.add(depth, () => {
      const { ctx } = this, [x, y] = this.at(front + drift, side, low[1]), [topX, topY] = this.at(front, side, high[1]);
      const shape = (share, shift) => {
        ctx.beginPath();
        ctx.ellipse(x + shift * low[0], y, low[0] * share, low[0] * TILT * share, 0, Math.PI, 0, true);
        ctx.ellipse(topX + shift * high[0], topY, high[0] * share, high[0] * TILT * share, 0, 0, Math.PI, true);
        ctx.closePath();
      };
      shape(1, 0);
      this.fill(color);
      if (!light || this.isRim) return;
      shape(0.5, -0.38);
      this.shade(light);
    });
  }

  mark(depth, paint) {
    this.add(depth, () => {
      if (!this.isRim && !this.flash) paint(this.ctx);
    });
  }

  eyes(front, up, apart, size, color, depth = 9) {
    for (const side of [-1, 1]) {
      if (this.near(front, side * apart) < -0.12) continue;
      this.mark(depth, (ctx) => {
        const [x, y] = this.at(front, side * apart, up);
        ctx.beginPath();
        ctx.ellipse(x, y, size, size * 1.25, 0, 0, TAU);
        ctx.fillStyle = color;
        ctx.fill();
      });
    }
  }
}
