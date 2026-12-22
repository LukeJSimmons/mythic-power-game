const THEMES = {
  fort: { ground: "#4b5352", stone: ["#59625f", "#535c5a", "#606863", "#4e5756"], joint: "#3b4241", moss: "#55684c", carve: "#6f7a73", cliff: ["#7d7565", "#5c564e", "#6b6459"], wall: ["#8a8373", "#6b6558", "#4a463f"], sky: ["#1d1b36", "#3a3560", "#6c5f8d"], lip: "#a39c88" },
  mine: { ground: "#443d3c", stone: ["#4c4442", "#483f3f", "#524946", "#403938"], joint: "#332d2e", moss: "#3f5a50", carve: "#66594f", cliff: ["#64534a", "#463a36", "#554640"], wall: ["#6b5a4f", "#4f423b", "#352c2a"], sky: ["#0d0b14", "#1a1524", "#2b2233"], lip: "#8d7868" },
  pass: { ground: "#6b7484", stone: ["#747d8d", "#6f7888", "#7a8393", "#687181"], joint: "#5c6575", moss: "#8a94a3", carve: "#8d97a6", cliff: ["#5f6679", "#474d61", "#545b6e"], wall: ["#a4adba", "#717a8b", "#4d5566"], sky: ["#22304f", "#4a5c82", "#8292b0"], lip: "#c4ccd6" },
  town: { ground: "#5b5a48", stone: ["#69624f", "#645d4b", "#706854", "#5f5946"], joint: "#4b4a3b", moss: "#5e6f48", carve: "#7f7660", cliff: ["#85745c", "#645645", "#746450"], wall: ["#a08c6b", "#7b6a50", "#554937"], sky: ["#2a1f42", "#5b3f63", "#a56f72"], lip: "#b7a582" },
};
const themeOf = (place) => THEMES[place.theme] ?? THEMES.fort;

const BORDER = 170, DEEP = 150;
const at = (list, index) => list[((index % list.length) + list.length) % list.length];

function tracePart(ctx, part, random, rough = 5, isJoined = () => false) {
  ctx.beginPath();
  if (part.r) {
    for (let turn = 0; turn < TAU; turn += 0.22) {
      const r = part.r + (random() - 0.5) * rough;
      ctx.lineTo(part.x + Math.cos(turn) * r, (part.y + Math.sin(turn) * r) * TILT);
    }
    return ctx.closePath();
  }
  const { x, y, width, height } = part, step = 24;
  const corner = (px, py, dx, dy) => {
    const off = isJoined(px + dx * 8, py + dy * 8) ? 3 : (random() - 0.5) * rough;
    ctx.lineTo(px + dx * off, (py + dy * off) * TILT);
  };
  for (let i = 0; i <= width; i += step) corner(x + i, y, 0, -1);
  for (let i = 0; i <= height; i += step) corner(x + width, y + i, 1, 0);
  for (let i = width; i >= 0; i -= step) corner(x + i, y + height, 0, 1);
  for (let i = height; i >= 0; i -= step) corner(x, y + i, -1, 0);
  ctx.closePath();
}

function paintFloor(ctx, place, theme, random) {
  const { width, height } = place, tall = height * TILT;
  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 0, width, tall);
  const deep = 62, slabs = [];
  for (let j = 0; j * deep < height; j++) {
    let x = -random() * 80;
    while (x < width) {
      const long = 58 + random() * 78, isSplit = random() < 0.22;
      for (const half of isSplit ? [0, 1] : [0]) slabs.push([x, (j + half / 2) * deep, long, isSplit ? deep / 2 : deep]);
      x += long;
    }
  }
  const nudge = (reach) => (random() - 0.5) * reach;
  for (const [x, y, long, high] of slabs) {
    if (random() < 0.07) continue;
    const points = [[x + nudge(9), y + nudge(7)], [x + long + nudge(9), y + nudge(7)], [x + long + nudge(9), y + high + nudge(7)], [x + nudge(9), y + high + nudge(7)]].map(([px, py]) => [px, py * TILT]);
    const cx = points.reduce((sum, [x]) => sum + x, 0) / 4, cy = points.reduce((sum, [, y]) => sum + y, 0) / 4;
    polygon(ctx, points.map(([x, y]) => [cx + (x - cx) * 0.95, cy + (y - cy) * 0.93]));
    ctx.fillStyle = theme.stone[Math.floor(random() * theme.stone.length)];
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = theme.joint;
    ctx.stroke();
    if (random() < 0.16) {
      ctx.beginPath();
      let x = cx - 18, y = cy - 8 + random() * 10;
      for (let k = 0; k < 4; k++) ctx.lineTo((x += 6 + random() * 8), (y += (random() - 0.45) * 12));
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < (width * height) / 26000; i++) {
    const x = random() * width, y = random() * tall;
    ctx.fillStyle = theme.moss;
    for (let k = 0; k < 7; k++) {
      ctx.beginPath();
      ctx.ellipse(x + (random() - 0.5) * 54, y + (random() - 0.5) * 30, 5 + random() * 15, 3 + random() * 8, 0, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function paintCarving(ctx, place, theme) {
  const x = place.width * 0.5, y = place.height * 0.47, r = Math.min(place.width, place.height) * 0.27;
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = theme.carve;
  for (const [share, wide] of [[1, 7], [0.9, 2.5], [0.52, 4]]) oval(ctx, x, y, r * share, null, theme.carve, wide);
  ctx.beginPath();
  for (let turn = 0; turn < TAU * 2.6; turn += 0.12) ctx.lineTo(x + Math.cos(turn) * turn * r * 0.028, (y + Math.sin(turn) * turn * r * 0.028) * TILT);
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const turn = (i * TAU) / 12, near = r * 0.6, far = r * (i % 3 ? 0.76 : 0.84);
    line(ctx, theme.carve, i % 3 ? 4 : 8, [x + Math.cos(turn) * near, (y + Math.sin(turn) * near) * TILT], [x + Math.cos(turn) * far, (y + Math.sin(turn) * far) * TILT]);
  }
  ctx.globalAlpha = 1;
}

const WALLS = {
  fort(ctx, width, theme, random) {
    for (let row = 0; row < 4; row++) for (let x = -BORDER - random() * 40; x < width + BORDER; ) {
      const wide = 34 + random() * 40;
      ctx.fillStyle = at(theme.wall, random() > 0.3 ? 1 : 0);
      ctx.fillRect(x, -24 * (row + 1), wide - 2, 22);
      x += wide;
    }
    for (let x = -BORDER; x < width + BORDER; x += 74) {
      ctx.fillStyle = theme.wall[1];
      ctx.fillRect(x, -122, 46, 28);
      ctx.fillStyle = theme.wall[0];
      ctx.fillRect(x, -128, 46, 9);
    }
    ctx.fillStyle = theme.wall[0];
    ctx.fillRect(-BORDER, -101, width + BORDER * 2, 6);
  },
  rough(ctx, width, theme, random) {
    for (const [tall, tone] of [[128, theme.wall[1]], [92, theme.wall[0]], [52, theme.wall[1]]]) {
      ctx.beginPath();
      ctx.moveTo(-BORDER, 0);
      for (let x = -BORDER; x <= width + BORDER; x += 34) ctx.lineTo(x + (random() - 0.5) * 18, -tall * (0.62 + random() * 0.4));
      ctx.lineTo(width + BORDER, 0);
      ctx.closePath();
      ctx.fillStyle = tone;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = theme.wall[2];
      ctx.stroke();
    }
  },
};
WALLS.mine = (ctx, width, theme, random) => {
  WALLS.rough(ctx, width, theme, random);
  for (let x = 90; x < width; x += 330) {
    ctx.fillStyle = "#6f4d30";
    ctx.fillRect(x - 58, -112, 13, 112);
    ctx.fillRect(x + 45, -112, 13, 112);
    ctx.fillStyle = "#8c653f";
    ctx.fillRect(x - 68, -122, 136, 15);
  }
};
WALLS.pass = WALLS.rough;
WALLS.town = (ctx, width, theme, random) => {
  for (let x = -BORDER; x < width + BORDER; ) {
    const wide = 90 + random() * 80, tall = 62 + random() * 34;
    ctx.fillStyle = at(theme.wall, Math.floor(random() * 2));
    ctx.fillRect(x, -tall, wide, tall);
    polygon(ctx, [[x - 8, -tall], [x + wide * 0.5, -tall - 40], [x + wide + 8, -tall]]);
    ctx.fillStyle = at(["#7a4238", "#6b3c40", "#5a4a5c"], Math.floor(random() * 3));
    ctx.fill();
    ctx.fillStyle = "#e9b765";
    if (random() > 0.35) ctx.fillRect(x + wide * 0.42, -tall * 0.62, 13, 17);
    ctx.fillStyle = "#3c3029";
    ctx.fillRect(x + wide * 0.16, -30, 17, 30);
    x += wide + 10;
  }
};

const openings = (place, side) => {
  const { width, height, drops = [] } = place, long = side === "top" || side === "bottom" ? width : height;
  const touches = drops.filter((drop) => !drop.r && { top: drop.y <= 1, bottom: drop.y + drop.height >= height - 1, left: drop.x <= 1, right: drop.x + drop.width >= width - 1 }[side]);
  return { long, spans: touches.map((drop) => (long === width && side !== "left" && side !== "right" ? [drop.x, drop.x + drop.width] : [drop.y, drop.y + drop.height])) };
};

function solidRuns(place, side) {
  const { long, spans } = openings(place, side);
  let runs = [[0, long]];
  for (const [from, to] of spans) runs = runs.flatMap(([a, b]) => [[a, Math.min(b, from)], [Math.max(a, to), b]]).filter(([a, b]) => b - a > 4);
  return runs;
}

function paintBounds(ctx, place, theme, random) {
  const { width, height } = place, tall = height * TILT;
  for (const [from, to] of solidRuns(place, "top")) {
    const isStart = from === 0, isEnd = to === width;
    ctx.save();
    ctx.beginPath();
    ctx.rect(isStart ? -BORDER : from, -BORDER, to - from + (isStart ? BORDER : 0) + (isEnd ? BORDER : 0), BORDER + 1);
    ctx.clip();
    ctx.fillStyle = theme.wall[2];
    ctx.fillRect(-BORDER, -96, width + BORDER * 2, 98);
    (WALLS[place.theme] ?? WALLS.fort)(ctx, width, theme, random);
    ctx.restore();
    const shade = ctx.createLinearGradient(0, 0, 0, 40);
    shade.addColorStop(0, "#0007");
    shade.addColorStop(1, "#0000");
    ctx.fillStyle = shade;
    ctx.fillRect(from, 0, to - from, 40);
  }
  for (const [side, x] of [["left", -BORDER], ["right", width]]) for (const [from, to] of solidRuns(place, side)) {
    ctx.fillStyle = theme.wall[2];
    ctx.fillRect(x, from * TILT, BORDER, (to - from) * TILT + (to === height ? BORDER : 0));
    for (let y = from; y < to; y += 34) {
      ctx.fillStyle = at(theme.wall, Math.floor(random() * 2));
      const wide = 26 + random() * 16;
      ctx.fillRect(side === "left" ? -wide : width, y * TILT, wide, 34 * TILT - 2);
    }
  }
  for (const [from, to] of solidRuns(place, "bottom")) {
    const isStart = from === 0, isEnd = to === width;
    ctx.fillStyle = theme.wall[2];
    ctx.fillRect(isStart ? -BORDER : from, tall, to - from + (isStart ? BORDER : 0) + (isEnd ? BORDER : 0), BORDER);
    for (let x = from; x < to; x += 46) {
      ctx.fillStyle = at(theme.wall, Math.floor(random() * 2));
      ctx.fillRect(x, tall, 44, 18 + random() * 8);
    }
  }
}

const icesOf = (place) => [place.ice, place.ices, (place.ground ?? []).filter(({ kind }) => kind === "ice")].flat().filter((one) => one && typeof one === "object");

function paintRail(ctx, { points }) {
  for (const [i, [x, y]] of points.slice(1).entries()) {
    const [fromX, fromY] = points[i], angle = Math.atan2(y - fromY, x - fromX), long = Math.hypot(x - fromX, y - fromY);
    const spot = (along, side) => [fromX + Math.cos(angle) * along - Math.sin(angle) * side, (fromY + Math.sin(angle) * along + Math.cos(angle) * side) * TILT];
    for (let along = 8; along < long; along += 24) line(ctx, "#5e4129", 7, spot(along, -18), spot(along, 18));
    for (const side of [-11, 11]) {
      line(ctx, "#2b272b", 6, spot(0, side), spot(long, side));
      line(ctx, "#9a989a", 3, spot(0, side), spot(long, side));
    }
  }
}

function paintThin(ctx, { x, y, r }, random) {
  tracePart(ctx, { x, y, r }, random, 8);
  ctx.fillStyle = "#1c1a2266";
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    let turn = (i * TAU) / 9 + random() * 0.4;
    ctx.moveTo(x + Math.cos(turn) * r * 0.12, (y + Math.sin(turn) * r * 0.12) * TILT);
    for (const share of [0.4, 0.7, 0.97]) {
      turn += (random() - 0.5) * 0.4;
      ctx.lineTo(x + Math.cos(turn) * r * share, (y + Math.sin(turn) * r * share) * TILT);
    }
  }
  for (const [color, wide] of [["#14121a", 5], ["#d8d2bd", 1.5]]) {
    ctx.lineWidth = wide;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

function paintIce(ctx, ice, random) {
  tracePart(ctx, ice, random, 14);
  ctx.fillStyle = "#93b3bd";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#c9dde0";
  ctx.stroke();
  ctx.save();
  ctx.clip();
  const box = ice.r ? { x: ice.x - ice.r, y: ice.y - ice.r, width: ice.r * 2, height: ice.r * 2 } : ice;
  for (let i = 0; i < (box.width * box.height) / 5200; i++) {
    const x = box.x + random() * box.width, y = (box.y + random() * box.height) * TILT, long = 14 + random() * 44;
    line(ctx, i % 3 ? "#b5cdd3" : "#7899a5", 1.5 + random() * 3, [x, y], [x + long, y - long * 0.45]);
  }
  ctx.restore();
}

const FLATS = {
  rail(ctx) {
    for (let x = -44; x <= 44; x += 16) line(ctx, "#5e4129", 6, [x, -15], [x, 15]);
    for (const y of [-10, 10]) line(ctx, "#8f8f94", 3.5, [-50, y], [50, y]);
  },
  rug(ctx) {
    ctx.fillStyle = "#7c3f4c";
    ctx.fillRect(-46, -20, 92, 40);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#c9a06a";
    ctx.strokeRect(-40, -15, 80, 30);
  },
  grass(ctx, random) {
    for (let i = 0; i < 16; i++) {
      const x = (random() - 0.5) * 34, y = (random() - 0.5) * 16;
      line(ctx, i % 2 ? "#6f8250" : "#586b41", 2.2, [x, y], [x + (random() - 0.5) * 8, y - 8 - random() * 7]);
    }
  },
  flowers(ctx, random) {
    FLATS.grass(ctx, random);
    for (let i = 0; i < 9; i++) {
      const x = (random() - 0.5) * 40, y = (random() - 0.5) * 22 - 6;
      oval(ctx, x, y / TILT, 3.6, at(["#d8c46a", "#c98aa6", "#d9d2c0"], i), "#4b4a3b", 1.2);
    }
  },
  bones(ctx) {
    for (const [x, y, turn] of [[-10, 0, 0.4], [6, 5, -0.5], [9, -6, 1.2]]) line(ctx, "#cbbf9f", 4, [x - Math.cos(turn) * 9, y - Math.sin(turn) * 6], [x + Math.cos(turn) * 9, y + Math.sin(turn) * 6]);
  },
  puddle(ctx) { oval(ctx, 0, 0, 30, "#39434f", "#6b7683", 2); },
  path(ctx, random) {
    for (let i = 0; i < 7; i++) oval(ctx, (random() - 0.5) * 80, (random() - 0.5) * 60, 9 + random() * 8, "#83795f", "#4b4a3b", 1.5);
  },
  crack(ctx, random) {
    ctx.beginPath();
    let x = -40, y = 0;
    for (let i = 0; i < 8; i++) ctx.lineTo((x += 10), (y += (random() - 0.5) * 16));
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#25232a";
    ctx.stroke();
  },
};
const FLAT_WORDS = [["rail", /rail|track/], ["rug", /rug|mat|carpet/], ["flowers", /flower|bloom/], ["grass", /grass|weed|fern|tuft|reed/], ["bones", /bone|skull/], ["puddle", /puddle|pool/], ["path", /path|cobble|slab|gravel/], ["crack", /crack|scar/]];

const block = (ctx, x, y, wide, tall, face, top, deep = 12) => {
  ctx.fillStyle = face;
  ctx.fillRect(x - wide / 2, y - tall, wide, tall);
  ctx.fillStyle = "#0003";
  ctx.fillRect(x + wide * 0.12, y - tall, wide * 0.38, tall);
  ctx.fillStyle = top;
  ctx.fillRect(x - wide / 2, y - tall - deep, wide, deep);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.strokeRect(x - wide / 2, y - tall - deep, wide, tall + deep);
};
const lump = (ctx, x, y, r, fill, light) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.28, r * 0.6, 0, TAU);
  ctx.fillStyle = light;
  ctx.fill();
};

const STANDS = {
  tree(ctx) {
    block(ctx, 0, 4, 11, 26, "#6b4a31", "#6b4a31", 0);
    for (const [x, y, r] of [[-15, -36, 17], [15, -36, 17], [0, -54, 21]]) lump(ctx, x, y, r, "#50663f", "#6c8452");
  },
  pine(ctx) {
    block(ctx, 0, 4, 9, 16, "#5b4433", "#5b4433", 0);
    for (const [y, wide] of [[-8, 25], [-28, 20], [-47, 14]]) {
      polygon(ctx, [[-wide, y], [0, y - 34], [wide, y]]);
      ctx.fillStyle = "#3f5a58";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      polygon(ctx, [[-wide * 0.6, y - 14], [0, y - 34], [wide * 0.3, y - 20]]);
      ctx.fillStyle = "#c9d3dc";
      ctx.fill();
    }
  },
  bush(ctx) { for (const [x, y, r] of [[-12, -6, 12], [12, -5, 12], [0, -14, 14]]) lump(ctx, x, y, r, "#4d633e", "#698050"); },
  house(ctx) {
    block(ctx, 0, 8, 96, 52, "#a48e6c", "#a48e6c", 0);
    polygon(ctx, [[-58, -42], [-34, -88], [34, -88], [58, -42]]);
    ctx.fillStyle = "#7a4238";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    for (const y of [-54, -66, -78]) line(ctx, "#5f3029", 2, [-50 + (-54 - y) * -0.5, y], [50 - (-54 - y) * -0.5, y]);
    ctx.fillStyle = "#3a2c26";
    ctx.fillRect(-11, -24, 22, 32);
    ctx.fillStyle = "#f0c272";
    ctx.fillRect(-36, -26, 14, 14);
    ctx.fillRect(22, -26, 14, 14);
  },
  tent(ctx) {
    polygon(ctx, [[-40, 6], [0, -54], [40, 6]]);
    ctx.fillStyle = "#94735a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    polygon(ctx, [[-10, 6], [0, -36], [10, 6]]);
    ctx.fillStyle = "#33272a";
    ctx.fill();
  },
  crate(ctx) {
    block(ctx, 0, 6, 32, 24, "#8a6440", "#ad8355", 12);
    line(ctx, "#5e4129", 3, [-14, -16], [14, 4]);
  },
  barrel(ctx) {
    block(ctx, 0, 6, 24, 28, "#85603c", "#a8804f", 9);
    for (const y of [-17, -2]) line(ctx, "#4d4a52", 3, [-12, y], [12, y]);
  },
  fence(ctx) {
    for (const x of [-26, 0, 26]) block(ctx, x, 4, 8, 28, "#7b5a3c", "#9b7650", 4);
    for (const y of [-20, -8]) line(ctx, "#8c6743", 5, [-32, y], [32, y]);
  },
  banner(ctx) {
    block(ctx, 0, 4, 6, 82, BRONZE_SHADE, BRONZE, 4);
    polygon(ctx, [[3, -80], [36, -76], [26, -62], [36, -46], [3, -42]]);
    ctx.fillStyle = "#6d3f56";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(15, -61, 6, 0, TAU);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = BONE;
    ctx.stroke();
  },
  torch(ctx) {
    block(ctx, 0, 4, 7, 40, "#5e432e", "#5e432e", 0);
    lump(ctx, 0, -44, 8, "#c67a2f", "#ffd98a");
  },
  statue(ctx) {
    block(ctx, 0, 8, 40, 16, "#6f6d6c", "#94918b", 10);
    block(ctx, 0, -14, 22, 36, "#7d7a77", "#7d7a77", 0);
    lump(ctx, 0, -60, 13, "#85827d", "#a9a59b");
    line(ctx, INK, 2.5, [-7, -60], [-2, -60]);
    line(ctx, INK, 2.5, [3, -60], [8, -60]);
  },
  well(ctx) {
    oval(ctx, 0, 4, 30, "#5f5c5c", INK, 3);
    oval(ctx, 0, -14, 30, "#8b8880", INK, 3);
    oval(ctx, 0, -14, 20, "#1c202b");
    for (const x of [-26, 26]) block(ctx, x, -8, 6, 48, "#6b4a31", "#6b4a31", 0);
    polygon(ctx, [[-38, -54], [0, -76], [38, -54]]);
    ctx.fillStyle = "#7a4238";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
  },
  stall(ctx) {
    block(ctx, 0, 8, 72, 22, "#80603f", "#a37f55", 12);
    for (const x of [-32, 32]) block(ctx, x, 6, 5, 62, "#5e432e", "#5e432e", 0);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#d9cba8" : "#8b4a4c";
      ctx.fillRect(-40 + i * 16, -72, 16, 20);
    }
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.strokeRect(-40, -72, 80, 20);
  },
  crystal(ctx) {
    for (const [x, tall, lean] of [[-12, 26, -8], [12, 30, 9], [0, 46, 1]]) {
      polygon(ctx, [[x - 8, 4], [x - 7 + lean, -tall + 8], [x + lean, -tall], [x + 7 + lean, -tall + 8], [x + 8, 4]]);
      ctx.fillStyle = "#6f9f86";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      polygon(ctx, [[x - 5, 2], [x - 5 + lean, -tall + 9], [x - 1 + lean, -tall + 4], [x - 1, 2]]);
      ctx.fillStyle = "#a5cdb2";
      ctx.fill();
    }
  },
  timber(ctx) {
    for (const x of [-34, 34]) block(ctx, x, 4, 11, 66, "#6f4d30", "#8c653f", 5);
    block(ctx, 0, -62, 88, 11, "#7d5737", "#9a7048", 5);
  },
  snow(ctx) { for (const [x, y, r] of [[-18, 0, 13], [18, 1, 12], [0, -5, 17]]) lump(ctx, x, y, r, "#a9b4c2", "#d5dce4"); },
  bench(ctx) {
    for (const x of [-22, 22]) block(ctx, x, 5, 7, 12, "#5e432e", "#5e432e", 0);
    block(ctx, 0, -6, 60, 6, "#7b5a3c", "#a37f55", 10);
  },
  barrow(ctx) {
    lump(ctx, -18, 0, 9, "#3b3238", BRONZE);
    line(ctx, INK, 8, [10, -6], [36, -14]);
    line(ctx, "#8c6743", 4, [10, -6], [36, -14]);
    for (const [x, y, r] of [[-10, -24, 8], [6, -23, 9]]) lump(ctx, x, y, r, "#77767c", "#a6a39c");
    polygon(ctx, [[-28, -22], [22, -22], [12, 0], [-16, 0]]);
    ctx.fillStyle = "#8a6440";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  },
  cairn(ctx) { for (const [y, r] of [[0, 17], [-17, 13], [-31, 9], [-41, 6]]) lump(ctx, r % 2 ? 1 : -1, y, r, "#77757a", "#a29f9c"); },
  stone(ctx) {
    polygon(ctx, [[-13, 6], [-15, -30], [-3, -46], [12, -38], [14, 6]]);
    ctx.fillStyle = "#77757a";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-1, -20, 6, 0, TAU);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#a29f9c";
    ctx.stroke();
  },
};
const STAND_WORDS = [
  ["pine", /pine|fir/], ["tree", /tree|oak|willow/], ["bush", /bush|shrub|hedge/], ["house", /house|hut|home|hall|shop|inn|cottage/], ["tent", /tent|camp/], ["crate", /crate|box|chest|sack/], ["barrel", /barrel|keg|pot|urn/],
  ["fence", /fence|rope|paling/], ["banner", /banner|flag/], ["torch", /torch|lamp|lantern|fire|brazier|light/], ["statue", /statue|idol|shrine/], ["well", /well|fountain/], ["stall", /stall|table|anvil/], ["bench", /bench|seat|log/], ["barrow", /barrow/], ["cairn", /cairn|pile/],
  ["crystal", /crystal|ore|gem|vein/], ["timber", /timber|beam|prop|frame|scaffold/], ["snow", /snow|drift/],
];
const wordFor = (words, kind) => words.find(([, test]) => test.test(kind))?.[0];
const flatKind = (kind) => (Object.hasOwn(FLATS, kind) ? kind : wordFor(FLAT_WORDS, kind));
const standKind = (kind) => (Object.hasOwn(STANDS, kind) ? kind : wordFor(STAND_WORDS, kind) ?? "stone");

const standStamp = (kind) => stamp(`stand ${kind}`, { left: 66, right: 66, top: 100, bottom: 34 }, STANDS[kind]);

function drawStand(ctx, { kind, x, y, scale = 1 }) {
  if (/cart|wagon/.test(kind)) return putStamp(ctx, cartStamp(), x, y * TILT, scale);
  if (/rock|boulder/.test(kind)) return putStamp(ctx, rockStamp("rock"), x, y * TILT, scale * 1.2);
  putStamp(ctx, standStamp(standKind(kind)), x, y * TILT, scale);
}

const cragHeight = (r) => 24 + r * 0.34;

function cragStamp(r, theme, name) {
  const tall = cragHeight(r), random = chance(`crag ${r}`);
  return stamp(`crag ${name} ${r}`, { left: r + 12, right: r + 12, top: tall + r * TILT + 16, bottom: r * TILT + 12 }, (ctx) => {
    const ring = (share, up, rough) => Array.from({ length: 14 }, (_, i) => {
      const turn = (i * TAU) / 14, wide = r * share * (1 + (random() - 0.5) * rough);
      return [Math.cos(turn) * wide, Math.sin(turn) * wide * TILT - up];
    });
    const base = ring(1, 0, 0.1), crown = ring(0.72, tall, 0.22), half = 7;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    for (let i = 0; i < 14; i++) {
      const next = (i + 1) % 14;
      polygon(ctx, [base[i], base[next], crown[next], crown[i]]);
      ctx.stroke();
    }
    for (let i = 0; i <= half; i++) {
      const next = (i + 1) % 14;
      polygon(ctx, [base[i], base[next], crown[next], crown[i]]);
      ctx.fillStyle = i < 2 ? theme.cliff[1] : i < 5 ? theme.cliff[2] : theme.cliff[0];
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = theme.cliff[1];
      ctx.stroke();
    }
    polygon(ctx, crown);
    ctx.fillStyle = theme.lip;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    for (let turn = 0; turn < 11; turn += 0.3) ctx.lineTo(Math.cos(turn) * turn * r * 0.036, -tall + Math.sin(turn) * turn * r * 0.026);
    ctx.lineWidth = 3;
    ctx.strokeStyle = theme.cliff[0];
    ctx.stroke();
  });
}

const propStamp = (r) => stamp(`prop ${r}`, { left: r + 34, right: r + 34, top: 124, bottom: r + 8 }, (ctx) => {
  for (const side of [-1, 1]) {
    line(ctx, INK, 13, [0, -64], [side * (r + 18), -100]);
    line(ctx, "#6f4d30", 8, [0, -64], [side * (r + 18), -100]);
  }
  block(ctx, 0, 8, r * 1.5, 100, "#7d5737", "#9a7048", 0);
  block(ctx, 0, -94, r * 2 + 44, 12, "#8c653f", "#a87d50", 8);
  for (const y of [-22, -52]) line(ctx, "#4d4a52", 5, [-r * 0.75, y], [r * 0.75, y]);
});

function drawPost(ctx, post, theme, name) {
  const { r, isPillar } = post;
  if (post.isRock) return putStamp(ctx, cragStamp(r, theme, name), post.x, post.y * TILT);
  if (post.isProp) return putStamp(ctx, propStamp(r), post.x, post.y * TILT);
  const made = stamp(`post ${name} ${isPillar} ${r}`, { left: r + 8, right: r + 8, top: isPillar ? 104 : 60, bottom: r + 6 }, (ctx) => {
    const tall = isPillar ? 76 : 36;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * TILT, 0, 0, Math.PI);
    ctx.lineTo(-r * 0.92, -tall);
    ctx.lineTo(r * 0.92, -tall);
    ctx.closePath();
    ctx.fillStyle = theme.wall[1];
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "#0003";
    ctx.fillRect(r * 0.15, -tall, r * 0.72, tall + r * 0.4);
    if (isPillar) for (const y of [-20, -48]) {
      ctx.beginPath();
      ctx.ellipse(0, y, r * 0.96, r * TILT * 0.96, 0, 0, Math.PI);
      ctx.lineWidth = 4;
      ctx.strokeStyle = theme.wall[2];
      ctx.stroke();
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, -tall, r * (isPillar ? 1.1 : 1), r * TILT * (isPillar ? 1.1 : 1), 0, 0, TAU);
    ctx.fillStyle = theme.lip;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (let turn = 0; turn < 10; turn += 0.3) ctx.lineTo(Math.cos(turn) * turn * r * 0.055, -tall + Math.sin(turn) * turn * r * 0.04);
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.wall[1];
    ctx.stroke();
  });
  putStamp(ctx, made, post.x, post.y * TILT);
}

const placeKey = (place) => JSON.stringify([place.name, place.theme, place.width, place.height, place.drops, place.decor, place.rails, place.thin, icesOf(place)]);
const scene = { place: null, key: "", canvas: null, scale: 1, stands: [] };
const MOST_PIXELS = 9e6;

function buildScene(place) {
  const theme = themeOf(place), random = chance(`${place.name} ${place.theme}`), wide = place.width + BORDER * 2, tall = place.height * TILT + BORDER + DEEP;
  const scale = Math.min(2, Math.sqrt(MOST_PIXELS / (wide * tall)));
  const layer = () => {
    const canvas = makeCanvas(wide * scale, tall * scale), ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.translate(BORDER, BORDER);
    ctx.lineJoin = ctx.lineCap = "round";
    return { canvas, ctx };
  };
  const drops = place.drops ?? [], decor = place.decor ?? [];
  const cut = (ctx) => {
    ctx.globalCompositeOperation = "destination-out";
    for (const [i, drop] of drops.entries()) {
      const spill = drop.r ? drop : {
        x: drop.x <= 1 ? -BORDER * 2 : drop.x, y: drop.y <= 1 ? -BORDER * 3 : drop.y,
        width: drop.width + (drop.x <= 1 ? BORDER * 2 : 0) + (drop.x + drop.width >= place.width - 1 ? BORDER * 2 : 0),
        height: drop.height + (drop.y <= 1 ? BORDER * 3 : 0) + (drop.y + drop.height >= place.height - 1 ? DEEP * 3 : 0),
      };
      const isJoined = (x, y) => drops.some((other) => other !== drop && isOver({ x: clamp(x, 2, place.width - 2), y: clamp(y, 2, place.height - 2) }, other));
      tracePart(ctx, spill, chance(`drop ${i} ${place.name}`), 7, isJoined);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  };

  const top = layer();
  paintFloor(top.ctx, place, theme, random);
  paintCarving(top.ctx, place, theme);
  for (const ice of icesOf(place)) paintIce(top.ctx, ice, random);
  for (const patch of place.thin ?? []) paintThin(top.ctx, patch, chance(`thin ${patch.x} ${patch.y}`));
  for (const rail of place.rails ?? []) paintRail(top.ctx, rail);
  for (const one of decor) {
    const kind = flatKind(one.kind);
    if (!kind) continue;
    top.ctx.save();
    top.ctx.translate(one.x, one.y * TILT);
    if (one.angle) top.ctx.rotate(one.angle);
    FLATS[kind](top.ctx, random);
    top.ctx.restore();
  }
  paintBounds(top.ctx, place, theme, random);
  cut(top.ctx);

  if (drops.length) {
    const flat = (color) => {
      const made = layer();
      made.ctx.fillStyle = color;
      made.ctx.fillRect(-BORDER, -BORDER, wide, place.height * TILT + BORDER + (solidRuns(place, "bottom").length ? DEEP : 0));
      cut(made.ctx);
      return made.canvas;
    };
    const whole = layer(), tones = theme.cliff.map(flat), lip = flat(theme.lip);
    const lay = (canvas, down) => whole.ctx.drawImage(canvas, -BORDER, -BORDER + down, wide, tall);
    for (let down = 108; down > 5; down -= 3) {
      whole.ctx.globalAlpha = clamp((112 - down) / 60, 0.12, 1);
      lay(at(tones, Math.floor(down / 14)), down);
    }
    whole.ctx.globalAlpha = 1;
    lay(lip, 4);
    lay(top.canvas, 0);
    for (const drop of drops) {
      whole.ctx.globalCompositeOperation = "source-atop";
      tracePart(whole.ctx, drop, random, 6);
      whole.ctx.lineWidth = 9;
      whole.ctx.strokeStyle = `${theme.lip}66`;
      if (drop.r) whole.ctx.stroke();
      whole.ctx.globalCompositeOperation = "source-over";
    }
    top.canvas = whole.canvas;
  }
  const stands = decor.filter(({ kind }) => !flatKind(kind)).map((one) => ({ ...one, isDecor: true }));
  Object.assign(scene, { canvas: top.canvas, scale, wide, tall, stands, theme, themeName: place.theme ?? "fort" });
}

function readyScene(place) {
  if (scene.place === place) return scene;
  const key = placeKey(place);
  if (scene.key !== key) buildScene(place);
  Object.assign(scene, { place, key });
  return scene;
}

function cloudStamp(tone, i) {
  return stamp(`cloud ${tone} ${i}`, { left: 190, right: 190, top: 60, bottom: 60 }, (ctx) => {
    const random = chance(`cloud ${i}`);
    for (let k = 0; k < 14; k++) {
      ctx.save();
      ctx.translate((random() - 0.5) * 230, (random() - 0.5) * 40);
      ctx.scale(1, 0.34);
      const r = 40 + random() * 34, puff = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      puff.addColorStop(0, `${tone}88`);
      puff.addColorStop(0.55, `${tone}44`);
      puff.addColorStop(1, `${tone}00`);
      ctx.fillStyle = puff;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
  });
}

function drawSky(ctx, place, camera, width, height, time) {
  const { sky } = themeOf(place), drift = isCalm() ? 0 : time;
  ctx.fillStyle = sky[0];
  ctx.fillRect(0, 0, width, height);
  if (!place.drops?.length) return;
  const wrap = (value, size) => ((value % size) + size) % size;
  for (let i = 0; i < 26; i++) {
    const random = keep(`speck ${i}`, () => { const next = chance(`speck ${i}`); return [next(), next(), next()]; });
    ctx.fillStyle = sky[2];
    ctx.fillRect(wrap(random[0] * width - camera.x * 0.12, width), wrap(random[1] * height - camera.y * 0.1, height), 1.5 + random[2] * 1.5, 1.5 + random[2] * 1.5);
  }
  for (let i = 0; i < 12; i++) {
    const far = 0.25 + (i % 3) * 0.14, wide = width + 560;
    putStamp(ctx, cloudStamp(sky[i % 3 ? 1 : 2], i % 4), wrap(i * 287 + drift * (5 + i) - camera.x * far, wide) - 280, wrap(i * 171 - camera.y * far, height + 200) - 100, 1.1 + (i % 3) * 0.35);
  }
}

function drawGate(ctx, world) {
  const { gate } = world.place;
  if (!gate) return;
  const y = gate.y * TILT, { theme } = scene, isOpen = world.cleared && world.canLeave;
  block(ctx, gate.x + 6, y - 42, 34, 50, theme.wall[1], theme.wall[0], 16);
  if (!isOpen) {
    block(ctx, gate.x + 6, y + 46, 14, 34, "#7b5a3c", "#9b7650", 56);
    for (const up of [0, 26, 52]) line(ctx, "#4d4a52", 4, [gate.x, y + 8 - up], [gate.x + 12, y + 8 - up]);
  }
  block(ctx, gate.x + 6, y + 74, 34, 50, theme.wall[1], theme.wall[0], 16);
  if (!world.cleared) return;
  const sway = isOpen && !isCalm() ? Math.sin(world.time * 5) * 6 : 0;
  for (const back of [0, 26, 52]) {
    const x = gate.x - 34 - back + sway;
    ctx.beginPath();
    for (const [dx, dy] of [[-10, -18], [8, 0], [-10, 18]]) ctx.lineTo(x + dx, y + dy);
    ctx.lineWidth = 12;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.strokeStyle = isOpen ? "#b9f0a8" : "#8b929b";
    ctx.stroke();
  }
  label(ctx, isOpen ? "Walk on" : "Choose first", gate.x - 62, y - 34, isOpen ? "#b9f0a8" : "#d3d7dd", 18);
}
