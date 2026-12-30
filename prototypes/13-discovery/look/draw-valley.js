const fs = require("node:fs");
const path = require("node:path");

const WIDTH = 1600, HEIGHT = 1000;
const PAINT = {
  cream: "#F6EAD2", sand: "#F0DFBF", path: "#E9D2A8", soil: "#C99B70", furrow: "#BA8A60",
  wheat: "#E8BE6A", wheatLight: "#F3D592", sprout: "#A9B07A", sproutLight: "#BEC48F",
  clay: "#C9785A", clayLight: "#DB9273", wall: "#FFF8EA", door: "#8A5F4A",
  olive: "#93A06A", oliveLight: "#A9B580", pine: "#76875C", pineLight: "#8C9C6F", bark: "#6B4A3C", wood: "#D9AE7C", woodLight: "#EACB9F",
  river: "#86B3AA", riverLight: "#A5CAC0", bank: "#E3CC9F", fish: "#4F7F7B",
  stone: "#B7A794", stoneLight: "#D0C3B1", stoneDark: "#9A8A79", ore: "#B5643C",
  ridge: "#E6C3A1", ridgeLight: "#EDD0B1", cliff: "#B98868", cliffDark: "#A47458",
  foe: "#4A3242", foeLight: "#67495B", eye: "#FFE9C9", face: "#FBE3C4", shadow: "#6B4A3C",
};
const SIGNALS = {
  new: { high: "#A8327D", low: "#1F6FA3", danger: "#D3302F", reaction: "#FFFFFF" },
  old: { high: "#EF8E3B", low: "#5BA4D9", danger: "#EE7564", reaction: "#F4C842" },
};
const HOODS = { teal: ["#2E6B68", "#3F8480"], indigo: ["#46508C", "#5F69A8"], slate: ["#4C5560", "#67717D"], moss: ["#5B6B2F", "#758643"], cocoa: ["#7A4B2A", "#96643F"] };

const RIVER = smooth([[700, -60], [715, 90], [770, 240], [900, 380], [985, 540], [960, 700], [1010, 850], [1090, 1060]]);
const RIVER_HALF = 58;
const RIDGE = smooth([[900, -40], [935, 90], [1050, 200], [1210, 262], [1370, 330], [1500, 440], [1660, 480]]);

function smooth(points, steps = 24) {
  const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  const out = [];
  for (let i = 0; i < points.length - 1; i++)
    for (let s = 0; s < steps; s++) {
      const t = s / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  return [...out, points.at(-1)];
}
function makeRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const n = (value) => Math.round(value * 10) / 10;
const line = (points) => points.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join("");
const poly = (points, fill, extra = "") => `<path d="${line(points)}Z" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
const oval = (x, y, rx, ry, fill, extra = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
const box = (x, y, w, h, r, fill, extra = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}" ${extra}/>`;
const stroke = (points, colour, width, extra = "") => `<path d="${line(points)}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const shadow = (x, y, rx, ry = rx * 0.45) => oval(x + rx * 0.18, y + 2, rx, ry, PAINT.shadow, 'opacity="0.17"');
const distanceTo = (points, x, y) => Math.min(...points.map(([px, py]) => Math.hypot(px - x, py - y)));

const tree = (x, y, size = 1, [dark, light] = [PAINT.olive, PAINT.oliveLight]) => {
  const r = 31 * size;
  return shadow(x, y, r * 0.95) + box(x - 5 * size, y - 22 * size, 10 * size, 24 * size, 4, PAINT.bark)
    + circle(x, y - 42 * size, r, dark) + circle(x - r * 0.24, y - 42 * size - r * 0.26, r * 0.62, light);
};
const pine = (x, y, size = 1) => {
  const w = 27 * size, h = 82 * size, top = y - h - 6 * size, low = y - 10 * size;
  const shape = (left, right) => `M${n(x)} ${n(top)}Q${n(x + right * 1.05)} ${n(y - 34 * size)} ${n(x + right)} ${n(low)}Q${n(x)} ${n(low + 10 * size)} ${n(x + left)} ${n(low)}Q${n(x + left * 1.05)} ${n(y - 34 * size)} ${n(x)} ${n(top)}Z`;
  return shadow(x, y, w * 0.95) + box(x - 5 * size, y - 14 * size, 10 * size, 16 * size, 4, PAINT.bark)
    + `<path d="${shape(-w, w)}" fill="${PAINT.pine}"/><path d="${shape(-w * 0.86, -w * 0.02)}" fill="${PAINT.pineLight}"/>`;
};
const stump = (x, y) => shadow(x, y, 15) + box(x - 12, y - 12, 24, 15, 6, PAINT.bark) + oval(x, y - 12, 12, 6.5, PAINT.woodLight) + oval(x, y - 12, 6, 3, PAINT.wood);
const log = (x, y, length, angle, lift = 0) => {
  const width = 24, turn = `transform="rotate(${angle} ${x} ${y - lift})"`;
  return `<g opacity="${lift ? 0.8 : 1}">${oval(x + 5, y + 8, length * 0.48, 10, PAINT.shadow, `opacity="0.18" transform="rotate(${angle} ${x} ${y})"`)}</g>`
    + `<g ${turn}>${box(x - length / 2, y - lift - width / 2, length, width, 11, PAINT.bark)}${box(x - length / 2 + 8, y - lift - width / 2 + 3, length - 28, 7, 3.5, "#86614F")}${oval(x + length / 2 - 6, y - lift, 7, width / 2, PAINT.woodLight)}${oval(x + length / 2 - 6, y - lift, 3.2, 5.5, PAINT.wood)}</g>`;
};
const rock = (x, y, size = 1, { ore = false, turn = 0 } = {}) => {
  const r = 30 * size, corner = (i, scale, up) => { const a = (i / 6) * Math.PI * 2 + turn; return [x + Math.cos(a) * r * scale, y - up + Math.sin(a) * r * scale * 0.68]; };
  const base = [0, 1, 2, 3, 4, 5].map((i) => corner(i, 1, r * 0.35)), top = [0, 1, 2, 3, 4, 5].map((i) => corner(i, 0.72, r * 0.85));
  const gem = (gx, gy, s) => poly([[gx, gy - 7 * s], [gx + 5 * s, gy], [gx, gy + 7 * s], [gx - 5 * s, gy]], PAINT.ore);
  return shadow(x, y - 2, r * 1.05, r * 0.6) + poly(base, PAINT.stone, `stroke="${PAINT.stone}" stroke-width="6" stroke-linejoin="round"`) + poly(top, PAINT.stoneLight, `stroke="${PAINT.stoneLight}" stroke-width="5" stroke-linejoin="round"`)
    + (ore ? gem(x - r * 0.25, y - r * 0.85, size) + gem(x + r * 0.22, y - r * 0.65, size * 0.8) + gem(x + r * 0.08, y - r * 1.12, size * 0.65) : "");
};
const crop = (x, y, grown) => {
  const h = 9 + 19 * grown, isRipe = grown > 0.8, [dark, light] = isRipe ? [PAINT.wheat, PAINT.wheatLight] : [PAINT.sprout, PAINT.sproutLight];
  return [-6, 0, 6].map((dx, i) => box(x + dx - 3.2, y - h - (i === 1 ? 5 : 0), 6.4, h + (i === 1 ? 5 : 0), 3.2, i === 1 ? light : dark)).join("");
};
const house = (x, y, size = 1) => {
  const w = 92 * size, h = 40 * size, up = 50 * size;
  return oval(x + 10, y + 2, w * 0.62, 15 * size, PAINT.shadow, 'opacity="0.16"') + box(x - w / 2, y - h, w, h, 3, PAINT.wall)
    + box(x - 9 * size, y - 27 * size, 18 * size, 27 * size, 8 * size, PAINT.door) + box(x + 20 * size, y - 27 * size, 13 * size, 13 * size, 3, PAINT.wheat) + box(x - 33 * size, y - 27 * size, 13 * size, 13 * size, 3, PAINT.wheat)
    + poly([[x - w / 2 - 9, y - h + 4], [x - w / 2 + 13, y - h - up], [x + w / 2 - 13, y - h - up], [x + w / 2 + 9, y - h + 4]], PAINT.clay, `stroke="${PAINT.clay}" stroke-width="6" stroke-linejoin="round"`)
    + poly([[x - w / 2 + 6, y - h - up * 0.5], [x - w / 2 + 14, y - h - up], [x + w / 2 - 14, y - h - up], [x + w / 2 - 6, y - h - up * 0.5]], PAINT.clayLight, `stroke="${PAINT.clayLight}" stroke-width="5" stroke-linejoin="round"`);
};
const hero = (x, y, hood, facing = 1, lift = 0) => {
  const [dark, light] = HOODS[hood], top = y - lift;
  return shadow(x, y, 19) + `<path d="M${x - 17} ${top}Q${x - 18} ${top - 34} ${x} ${top - 38}Q${x + 18} ${top - 34} ${x + 17} ${top}Q${x} ${top + 8} ${x - 17} ${top}Z" fill="${dark}"/>`
    + circle(x, top - 40, 16, dark) + circle(x - 3, top - 45, 9, light) + circle(x + 5 * facing, top - 37, 9.5, PAINT.face) + circle(x + 3 * facing, top - 37, 1.7, PAINT.bark) + circle(x + 9 * facing, top - 37, 1.7, PAINT.bark);
};
const hound = (x, y, facing = -1) => {
  const p = (dx, dy) => [x + dx * facing, y + dy];
  return shadow(x, y, 30, 11) + poly([p(-30, -4), p(-38, -30), p(-18, -24), p(8, -28), p(16, -44), p(24, -31), p(42, -20), p(26, -10), p(20, 0), p(12, -8), p(-14, -8), p(-22, 0)], PAINT.foe, `stroke="${PAINT.foe}" stroke-width="3" stroke-linejoin="round"`)
    + poly([p(-24, -20), p(6, -25), p(10, -18), p(-18, -15)], PAINT.foeLight) + circle(...p(25, -22), 2.8, PAINT.eye);
};
const brute = (x, y) => shadow(x, y, 42, 17)
  + poly([[x - 38, y], [x - 46, y - 46], [x - 26, y - 70], [x - 34, y - 92], [x - 10, y - 78], [x + 10, y - 78], [x + 34, y - 92], [x + 26, y - 70], [x + 46, y - 46], [x + 38, y], [x + 12, y - 8], [x - 12, y - 8]], PAINT.foe, `stroke="${PAINT.foe}" stroke-width="5" stroke-linejoin="round"`)
  + poly([[x - 32, y - 46], [x - 18, y - 64], [x + 12, y - 64], [x - 6, y - 44]], PAINT.foeLight) + circle(x - 9, y - 58, 3.4, PAINT.eye) + circle(x + 9, y - 58, 3.4, PAINT.eye);
const fish = (x, y, angle, size = 1, colour = PAINT.fish) => `<path transform="translate(${n(x)} ${n(y)}) rotate(${angle}) scale(${size})" d="M15 0Q4 -9 -8 -2L-16 -8L-14 0L-16 8L-8 2Q4 9 15 0Z" fill="${colour}"/>`;

const ground = (x, y, r, colour) => oval(x, y, r, r * 0.62, colour, 'opacity="0.18"') + oval(x, y, r, r * 0.62, "none", `stroke="${colour}" stroke-width="4"`);
const foot = (x, y, r, colour) => oval(x, y, r, r * 0.5, "none", `stroke="${colour}" stroke-width="4.5"`);
const arrows = (x, y, colour, way) => [0, 10].map((d) => stroke([[x - 7, y + d * way - 5 * way], [x, y + d * way + 2 * way], [x + 7, y + d * way - 5 * way]], colour, 4)).join("");
const sweep = (x, y, r, from, to, colour) => {
  const arc = (radius) => Array.from({ length: 19 }, (_, i) => { const a = ((from + ((to - from) * i) / 18) * Math.PI) / 180; return [x + Math.cos(a) * radius, y + Math.sin(a) * radius * 0.7]; });
  return poly([...arc(r), ...arc(r * 0.72).reverse()], colour, 'opacity="0.55"') + stroke(arc(r), colour, 4);
};

function drawValley(signals) {
  const random = makeRandom(11), things = [], under = [], over = [];
  const put = (y, art) => things.push({ y, art });
  const spread = (area, count, room, fits, act) => {
    const placed = [];
    for (let tries = 0; tries < 3000 && placed.length < count; tries++) {
      const x = area[0] + random() * (area[2] - area[0]), y = area[1] + random() * (area[3] - area[1]);
      if (!fits(x, y) || placed.some(([a, b]) => Math.hypot(a - x, (b - y) * 1.25) < room)) continue;
      placed.push([x, y]);
      act(x, y);
    }
  };
  const dry = (x, y, margin) => distanceTo(RIVER, x, y) > RIVER_HALF + margin;

  const path = smooth([[150, 700], [250, 790], [430, 868], [700, 862], [985, 806], [1140, 730], [1190, 590], [1255, 440], [1310, 320], [1330, 235]]);
  const patches = [[420, 170, 330, 150], [1330, 760, 270, 170], [170, 760, 210, 170]].map(([x, y, rx, ry]) => oval(x, y, rx, ry, PAINT.sand)).join("");
  const river = stroke(RIVER, PAINT.bank, RIVER_HALF * 2 + 22) + stroke(RIVER, PAINT.river, RIVER_HALF * 2)
    + [[-26, 0.08], [18, 0.2], [-10, 0.34], [30, 0.45], [-30, 0.56], [14, 0.88], [-22, 0.95]].map(([shift, t]) => { const i = Math.floor(t * RIVER.length); return stroke(RIVER.slice(i, i + 9).map(([x, y]) => [x + shift, y]), PAINT.riverLight, 6); }).join("");
  const top = [...RIDGE, [1660, -60], [900, -60]];
  const drop = [...RIDGE, ...[...RIDGE].reverse().map(([x, y]) => [x, y + 46])];
  const ridge = stroke(RIDGE.map(([x, y]) => [x + 6, y + 50]), PAINT.shadow, 16, 'opacity="0.12"') + poly(drop, PAINT.cliff) + poly(top, PAINT.ridge)
    + oval(1420, 130, 200, 100, PAINT.ridgeLight)
    + RIDGE.filter((_, i) => i % 11 === 5).map(([x, y]) => stroke([[x, y + 12], [x, y + 32]], PAINT.cliffDark, 5)).join("");
  const ramp = stroke(path.slice(-34), PAINT.path, 40);

  const field = { x: 340, y: 520, w: 480, h: 250 }, glow = { x: 565, y: 640, r: 118 };
  under.push(box(field.x, field.y, field.w, field.h, 18, PAINT.soil));
  for (let row = 0; row < 7; row++) under.push(box(field.x + 14, field.y + 20 + row * 33, field.w - 28, 9, 4.5, PAINT.furrow));
  under.push(ground(glow.x, glow.y, glow.r, signals.high));
  for (let row = 0; row < 7; row++)
    for (let col = 0; col < 17; col++) {
      const x = field.x + 32 + col * 26, y = field.y + 27 + row * 33;
      const inside = Math.hypot(x - glow.x, (y - glow.y) / 0.62) < glow.r;
      if (Math.hypot(x - glow.x, (y - glow.y) * 1.4) < 27) continue;
      put(y, crop(x, y, inside ? 1 : 0.2 + random() * 0.25));
    }
  put(glow.y + 6, hero(glow.x, glow.y + 6, "teal"));

  for (const [x, y, size] of [[110, 590, 1], [255, 655, 0.92], [95, 838, 1.05], [255, 940, 0.95]]) put(y, house(x, y, size));
  for (const [x, y] of [[30, 700], [330, 480], [385, 955], [560, 940], [720, 950], [880, 930], [30, 960]]) put(y, tree(x, y, 0.85 + random() * 0.25));

  const clearing = (x, y) => Math.hypot(x - 425, (y - 325) * 1.15) > 172;
  spread([20, 70, 660, 430], 40, 66, (x, y) => dry(x, y, 58) && clearing(x, y) && !(x > 300 && y > 380), (x, y) => put(y, random() < 0.5 && y < 280 ? pine(x, y, 0.95 + random() * 0.3) : tree(x, y, 0.9 + random() * 0.35)));
  put(270, stump(320, 270));
  put(425, stump(545, 425));
  under.push(foot(445, 318, 66, signals.low));
  put(322, log(445, 318, 128, -9, 62));
  over.push(arrows(445, 218, signals.low, 1));
  put(352, hero(350, 385, "moss"));

  for (const [x, y, a, s] of [[912, 455, 60, 1], [952, 500, 65, 0.85], [905, 415, 40, 0.8]]) under.push(fish(x, y, a, s));
  under.push(...[0, 1, 2].map((i) => oval(985, 600, 24 + i * 17, 13 + i * 9, "none", `stroke="${signals.high}" stroke-width="3.5" opacity="${0.95 - i * 0.28}"`)));
  for (const [x, y, a] of [[952, 575, 35], [1015, 585, 160], [962, 630, -35], [1005, 632, -130]]) under.push(fish(x, y, a, 0.95));
  put(596, hero(882, 590, "indigo"));
  over.push(fish(935, 545, -150, 1.1), stroke(smooth([[985, 588], [962, 548], [925, 545], [900, 562]], 8), signals.high, 3.5, 'stroke-dasharray="1 10"'));

  spread([1150, 560, 1570, 970], 17, 84, (x, y) => dry(x, y, 60) && distanceTo(path, x, y) > 70 && Math.hypot(x - 1370, (y - 790) * 1.05) > 138, (x, y) => put(y, rock(x, y, 0.75 + random() * 0.75, { ore: random() < 0.4, turn: random() })));
  under.push(foot(1405, 770, 46, signals.low));
  put(778, rock(1405, 780, 1.35, { ore: true, turn: 0.3 }));
  over.push(stroke([[1392, 728], [1404, 745], [1396, 757], [1410, 776]], PAINT.bark, 4), arrows(1405, 698, signals.low, 1));
  over.push(...[[1456, 728, 1], [1470, 762, 0.8], [1362, 722, 0.7]].map(([x, y, s]) => poly([[x, y - 8 * s], [x + 9 * s, y], [x, y + 8 * s], [x - 9 * s, y]], PAINT.stoneDark)));
  put(806, hero(1315, 808, "cocoa"));

  under.push(sweep(1210, 150, 112, -48, 42, signals.high));
  put(152, hero(1200, 160, "slate"));
  under.push(foot(1300, 148, 36, signals.high));
  put(148, hound(1300, 148, -1));
  over.push(arrows(1300, 84, signals.high, -1));
  put(262, hound(1400, 262, -1));
  under.push(oval(1455, 175, 82, 50, signals.danger, 'opacity="0.2"') + oval(1455, 175, 82, 50, "none", `stroke="${signals.danger}" stroke-width="5" stroke-dasharray="16 10"`));
  put(140, brute(1500, 118));
  over.push(oval(1200, 132, 50, 50, "none", `stroke="${PAINT.bark}" stroke-width="9"`), oval(1200, 132, 50, 50, "none", `stroke="${signals.reaction}" stroke-width="5"`));
  for (const [x, y, size] of [[1020, 62, 0.8], [1110, 52, 0.7], [1560, 290, 0.9], [1470, 330, 0.7]]) put(y, rock(x, y, size, { turn: x }));
  over.push(...[[1000, 120, 120], [1080, 30, 170], [1360, 40, 150], [1130, 232, 90]].map(([x, y, w]) => stroke(smooth([[x, y], [x + w * 0.4, y - 7], [x + w * 0.75, y + 5], [x + w, y - 3]], 10), PAINT.wall, 4, 'opacity="0.85"')));

  const bridge = `<g transform="rotate(-9 985 812)">${oval(990, 842, 96, 14, PAINT.shadow, 'opacity="0.18"')}${box(888, 778, 196, 62, 6, PAINT.wood)}${Array.from({ length: 9 }, (_, i) => box(894 + i * 21, 778, 17, 62, 3, PAINT.woodLight)).join("")}${box(884, 770, 204, 9, 4, PAINT.bark)}${box(884, 838, 204, 9, 4, PAINT.bark)}</g>`;
  const sorted = things.sort((a, b) => a.y - b.y).map(({ art }) => art).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}">
${box(0, 0, WIDTH, HEIGHT, 0, PAINT.cream)}${patches}${stroke(path, PAINT.path, 40)}${river}${ridge}${ramp}${bridge}
${under.join("\n")}
${sorted}
${over.join("\n")}
</svg>`;
}

for (const [name, signals] of Object.entries(SIGNALS)) fs.writeFileSync(path.join(__dirname, name === "new" ? "valley.svg" : "valley-old-signals.svg"), drawValley(signals));
