const MAP = (() => {
  const width = 12000, height = 10800, shoreFrom = 8000, cell = 20;
  const columns = width / cell, rows = height / cell;
  const WATER = 1, WALL = 2, RIDGE = 4, HOME = 8, FIELD = 16, PATH = 32, RAMP = 64, HOUSE = 128, DEEP = 256;
  const REGIONS = ["meadow", "home", "field", "wood", "river", "hill", "ridge", "lake", "shelf", "gale", "hollow", "wild"];
  const pathHalf = 60, wallHalf = 30;
  const plots = { first: width + 3000, pitch: 4000, count: 1000 };

  const clamp = (value) => Math.max(0, Math.min(1, value));

  function curve(knots, gap = 90) {
    const points = [];
    for (let i = 0; i < knots.length - 1; i++) {
      const a = knots[Math.max(0, i - 1)], b = knots[i], c = knots[i + 1], d = knots[Math.min(knots.length - 1, i + 2)];
      const steps = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / gap);
      for (let step = 0; step < steps; step++) {
        const t = step / steps;
        points.push([0, 1].map((k) => Math.round(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))));
      }
    }
    points.push(knots[knots.length - 1]);
    return points;
  }

  function nearest(points, x, y) {
    let best = 0, least = Infinity;
    points.forEach(([px, py], i) => {
      const far = Math.hypot(px - x, py - y);
      if (far < least) { least = far; best = i; }
    });
    return best;
  }

  const lake = { island: { x: 6900, y: 9650, r: 360 }, shallows: 130 };
  const shore = (x) => 8480 + 70 * Math.sin(x / 900) - 180 * Math.exp(-(((x - 6500) / 600) ** 2));
  const fromIsland = (x, y) => Math.hypot(x - lake.island.x, y - lake.island.y) - lake.island.r;
  const shelfEdge = (y) => 850 + 60 * Math.sin(y / 400);
  const shelfFoot = (x) => 2900 + 50 * Math.sin(x / 300);
  const rim = [...Array.from({ length: 30 }, (_, i) => [Math.round(shelfEdge(i * 100)), i * 100]), ...Array.from({ length: 9 }, (_, i) => [800 - i * 100, Math.round(shelfFoot(800 - i * 100))])];
  const isShelf = (x, y) => x < shelfEdge(y) && y < shelfFoot(x);
  const galeEdge = (y) => 11250 + 40 * Math.sin(y / 350);
  const hollow = { left: 10900, right: 11960, top: 6500, bottom: 7900, crack: 7200 };
  const wild = { left: 2700, right: 4900, bottom: 850, way: [3700, 4000] };
  const isHollow = (x, y) => x > hollow.left && x < hollow.right && y > hollow.top && y < hollow.bottom;
  const isWild = (x, y) => x > wild.left && x < wild.right && y < wild.bottom;
  const walls = [
    [[hollow.left, hollow.top], [hollow.right, hollow.top], [hollow.right, hollow.bottom], [hollow.left, hollow.bottom], [hollow.left, hollow.top]],
    [[wild.left, 0], [wild.left, wild.bottom], [wild.way[0], wild.bottom]],
    [[wild.way[1], wild.bottom], [wild.right, wild.bottom], [wild.right, 0]],
  ];
  const home = { x: 2400, y: 6000, r: 950 };
  const start = { x: 3150, y: 5950 };
  const houses = [
    { x: 1850, y: 5500, size: 280 }, { x: 2480, y: 5330, size: 240 }, { x: 1680, y: 6180, size: 260 },
    { x: 2080, y: 6640, size: 250 }, { x: 2720, y: 6620, size: 280 }, { x: 2280, y: 5830, size: 230 },
  ];
  const fields = [
    { x: 1200, y: 3950, w: 2300, h: 900 },
    { x: 1900, y: 7150, w: 1400, h: 600 },
    { x: 350, y: 5250, w: 750, h: 1300 },
  ];
  const river = {
    half: 220,
    points: curve([[5300, -200], [5400, 500], [5650, 1300], [6150, 2150], [6300, 3000], [5750, 3900], [4750, 4700], [4270, 5650], [4650, 6450], [5550, 6950], [6250, 7500], [6500, 8200]]),
  };
  const ridge = {
    edge: curve([[6900, -200], [6980, 700], [7300, 1450], [8000, 2050], [9000, 2450], [9800, 2850], [10500, 3500], [11200, 4100], [12200, 4400]]),
  };

  const bridges = [[5050, 6720], [6080, 2020]].map(([x, y]) => {
    const i = nearest(river.points, x, y), [ax, ay] = river.points[i - 1], [bx, by] = river.points[i + 1];
    let angle = Math.atan2(by - ay, bx - ax) - Math.PI / 2;
    if (Math.cos(angle) < 0) angle += Math.PI;
    return { x: river.points[i][0], y: river.points[i][1], length: river.half * 2 + 160, width: 230, angle };
  });
  const ramps = [[7300, 1450], [9100, 2490], [11000, 3950]].map(([x, y]) => {
    const [rx, ry] = ridge.edge[nearest(ridge.edge, x, y)];
    return { x: rx, y: ry, r: 160 };
  });
  const bridgeEnds = ({ x, y, length, angle }) => [-0.6, 0.6].map((side) => [Math.round(x + Math.cos(angle) * length * side), Math.round(y + Math.sin(angle) * length * side)]);
  const [south, north] = bridges.map(bridgeEnds);
  const rampAt = (i) => [ramps[i].x, ramps[i].y];

  const paths = [
    curve([[2050, 6000], [2550, 6120], [3150, 6150], [3700, 6600], [4250, 7050], south[0], south[1], [6300, 6000], [7500, 5700], [8700, 5900], [9700, 6300]]),
    curve([[2550, 6120], [2900, 5500], [3700, 4950], [3850, 4300], [3650, 3500], [3900, 2800], [4900, 2500], north[0], north[1], [6900, 1720], rampAt(0), [7800, 1150], [8800, 1000]]),
    curve([[7500, 5700], [7800, 4700], [8500, 3500], rampAt(1), [9400, 1800], [8800, 1000]]),
    curve([[9700, 6300], [10300, 5300], [10700, 4600], rampAt(2), [11200, 3200], [10700, 2300], [9400, 1800]]),
    curve([[3900, 2800], [3000, 2000], [1900, 1600], [1100, 900]]),
    curve([[2550, 6120], [2430, 6500], [2450, 7120]]),
  ];

  function hash(x, y) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y, size) {
    x /= size; y /= size;
    const ix = Math.floor(x), iy = Math.floor(y);
    const ease = (t) => t * t * (3 - 2 * t), u = ease(x - ix), v = ease(y - iy);
    const top = hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u;
    const low = hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u;
    return top * (1 - v) + low * v;
  }

  const flags = new Uint16Array(columns * rows), regions = new Uint8Array(columns * rows), dangers = new Float32Array(columns * rows);

  function paint(x0, y0, x1, y1, inside, change) {
    const left = Math.max(0, Math.floor(x0 / cell)), right = Math.min(columns - 1, Math.floor(x1 / cell));
    const top = Math.max(0, Math.floor(y0 / cell)), bottom = Math.min(rows - 1, Math.floor(y1 / cell));
    for (let row = top; row <= bottom; row++)
      for (let column = left; column <= right; column++)
        if (inside((column + 0.5) * cell, (row + 0.5) * cell)) {
          const i = row * columns + column;
          flags[i] = change(flags[i]);
        }
  }
  const set = (flag) => (old) => old | flag;
  const clear = (flag) => (old) => old & ~flag;
  const paintCircle = (x, y, r, change) => paint(x - r, y - r, x + r, y + r, (px, py) => (px - x) ** 2 + (py - y) ** 2 <= r * r, change);
  function paintLine(points, half, change) {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i], dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy || 1;
      paint(Math.min(ax, bx) - half, Math.min(ay, by) - half, Math.max(ax, bx) + half, Math.max(ay, by) + half, (x, y) => {
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / long);
        return (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2 <= half * half;
      }, change);
    }
  }
  function onBridge(x, y, spare = 0) {
    return bridges.some((bridge) => {
      const dx = x - bridge.x, dy = y - bridge.y, c = Math.cos(bridge.angle), s = Math.sin(bridge.angle);
      return Math.abs(dx * c + dy * s) <= bridge.length / 2 + spare && Math.abs(dy * c - dx * s) <= bridge.width / 2 + spare;
    });
  }

  for (let i = 1; i < ridge.edge.length; i++) {
    const [ax, ay] = ridge.edge[i - 1], [bx, by] = ridge.edge[i];
    paint(ax, 0, bx - 0.001, height, (x, y) => x >= ax && x < bx && y < ay + (by - ay) * (x - ax) / (bx - ax), set(RIDGE));
  }
  paintLine(ridge.edge, wallHalf, set(WALL));
  for (const { x, y, r } of ramps) {
    paintCircle(x, y, r, clear(WALL));
    paintCircle(x, y, r, set(RAMP));
  }
  paintLine(rim, wallHalf, set(WALL));
  for (const line of walls) paintLine(line, wallHalf, set(WALL));
  paintLine(river.points, river.half, set(WATER));
  for (const { x, y, length } of bridges) paint(x - length, y - length, x + length, y + length, (px, py) => onBridge(px, py), clear(WATER));
  paint(0, shoreFrom, width, height, (x, y) => y >= shore(x) && fromIsland(x, y) >= 0, set(WATER));
  paint(0, shoreFrom, width, height, (x, y) => y >= shore(x) + lake.shallows && fromIsland(x, y) >= lake.shallows, set(DEEP));
  paintCircle(home.x, home.y, home.r, set(HOME));
  for (const { x, y, w, h } of fields) paint(x, y, x + w - 1, y + h - 1, () => true, set(FIELD));
  for (const path of paths) paintLine(path, pathHalf, set(PATH));
  for (const { x, y, size } of houses) paintCircle(x, y, size * 0.75, set(HOUSE));

  function regionOf(flag, x, y) {
    if (isShelf(x, y)) return 8;
    if (isHollow(x, y)) return 10;
    if (isWild(x, y)) return 11;
    if (flag & RIDGE && !(flag & WALL) && x > galeEdge(y)) return 9;
    if (flag & (RIDGE | WALL)) return 6;
    if (y > shore(x) - 250) return 7;
    if (flag & WATER) return 4;
    if (flag & HOME) return 1;
    if (flag & FIELD) return 2;
    const wobble = (noise(x, y, 500) - 0.5) * 0.5;
    if (((x - 2100) / 3300) ** 2 + ((y - 1300) / 2200) ** 2 < 1 + wobble && x < 5600) return 3;
    if (((x - 9700) / 2300) ** 2 + ((y - 6350) / 1550) ** 2 < 1 + wobble) return 5;
    return 0;
  }
  for (let i = 0; i < flags.length; i++) {
    const x = (i % columns + 0.5) * cell, y = (Math.floor(i / columns) + 0.5) * cell;
    const far = Math.hypot(x - home.x, y - home.y);
    regions[i] = regionOf(flags[i], x, y);
    dangers[i] = regions[i] === 10 ? 0 : regions[i] === 11 ? 0.85 : flags[i] & RIDGE ? clamp(0.7 + (far - 6000) / 14000) : regions[i] === 7 || regions[i] === 8 ? 0 : clamp((far - 1700) / 8500) * 0.75;
  }

  const indexAt = (x, y) => {
    const column = x < 0 ? 0 : x >= width ? columns - 1 : (x / cell) | 0;
    const row = y < 0 ? 0 : y >= height ? rows - 1 : (y / cell) | 0;
    return row * columns + column;
  };
  const plotCentre = (seller) => ({ x: plots.first + seller * plots.pitch, y: home.y });
  const plotAt = (x, y) => {
    if (x < width) return null;
    const seller = Math.max(0, Math.round((x - plots.first) / plots.pitch)), centre = plotCentre(seller);
    return Math.hypot(x - centre.x, y - centre.y) <= home.r ? seller : null;
  };
  const off = { [HOME]: (x, y) => plotAt(x, y) !== null, [WALL]: (x, y) => plotAt(x, y) === null };
  const has = (flag) => (x, y) => (x < width ? (flags[indexAt(x, y)] & flag) !== 0 : Boolean(off[flag]?.(x, y)));
  const regionAt = (x, y) => (x < width ? REGIONS[regions[indexAt(x, y)]] : "plot");
  const dangerAt = (x, y) => (x < width ? dangers[indexAt(x, y)] : 0);
  const isWater = has(WATER);
  const isBlocked = has(WATER | WALL | RAMP | FIELD | PATH | HOUSE);

  function things(random) {
    const list = [], near = new Map(), slot = 150;
    const keyOf = (x, y) => Math.floor(x / slot) * 1000 + Math.floor(y / slot);
    const between = (low, high) => low + (high - low) * random();

    function place(kind, x, y, gap, extra) {
      if (x < 30 || y < 30 || x > width - 30 || y > height - 30) return false;
      for (let dx = -slot; dx <= slot; dx += slot)
        for (let dy = -slot; dy <= slot; dy += slot)
          for (const other of near.get(keyOf(x + dx, y + dy)) || [])
            if (Math.hypot(other.x - x, other.y - y) < Math.max(gap, other.gap)) return false;
      const key = keyOf(x, y);
      if (!near.has(key)) near.set(key, []);
      near.get(key).push({ x, y, gap });
      list.push({ kind, x, y, ...extra });
      return true;
    }
    function isOpen(x, y, spare) {
      if (Math.hypot(x - start.x, y - start.y) < 200 || onBridge(x, y, spare + 40)) return false;
      for (let i = 0; i < 8; i++) if (isBlocked(x + Math.cos(i * Math.PI / 4) * spare, y + Math.sin(i * Math.PI / 4) * spare)) return false;
      return !isBlocked(x, y);
    }
    const tree = (x, y, pines) => isOpen(x, y, 30) && place("tree", x, y, 76 + clamp(noise(x, y, 330) * 1.6 - 0.5) * 45, { size: between(0.8, 1.4), look: random() < pines ? "pine" : "round" });
    const boulder = (x, y) => isOpen(x, y, 50) && place("boulder", x, y, 115, { size: between(0.7, 1.4), ore: random() < 0.05 + dangerAt(x, y) ** 2 * 0.85 });

    function scatter(count, [left, top, right, bottom], chance, make) {
      for (let tries = count * 150; count > 0 && tries > 0; tries--) {
        const x = between(left, right), y = between(top, bottom);
        if (random() < chance(x, y, regionAt(x, y)) && make(x, y)) count--;
      }
    }

    for (let row = 0; row < 4; row++) for (let column = 0; column < 5; column++) tree(3330 + column * 115 + between(-12, 12), 5270 + row * 110 + between(-12, 12), 0);
    for (const [x, y] of [[3650, 6230], [3830, 6330], [3560, 6720], [3750, 6900], [3380, 6700], [6760, 2180], [6950, 2330], [7170, 2150], [7020, 2010], [6900, 1960], [7260, 1960]]) boulder(x, y);

    const all = [0, 0, width, shoreFrom];
    const clump = (x, y, size, low) => clamp((noise(x + 9000, y + 3000, size) - low) / 0.2);
    const pinesAt = (x, y) => clamp((noise(x, y, 900) - 0.35) * 2.5) * (y < 2000 ? 0.9 : 0.4);
    scatter(1850, [0, 0, 5700, 3900], (x, y, region) => (region === "wood" ? clump(x, y, 480, 0.33) : 0), (x, y) => tree(x, y, pinesAt(x, y)));
    scatter(420, all, (x, y, region) => (region === "meadow" ? 0.02 + clump(x, y, 420, 0.62) : 0), (x, y) => tree(x, y, 0.15));
    scatter(70, all, (x, y, region) => (region === "ridge" || region === "gale" ? clump(x, y, 380, 0.6) : 0), (x, y) => tree(x, y, 1));
    scatter(320, [6500, 4000, width, shoreFrom], (x, y, region) => (region === "hill" ? 0.04 + clump(x, y, 420, 0.48) : 0), boulder);
    scatter(150, [6500, 0, width, 4500], (x, y, region) => (region === "ridge" || region === "gale" ? 0.04 + clump(x, y, 350, 0.55) : 0), boulder);
    scatter(70, all, (x, y, region) => (region === "meadow" ? 0.03 + clump(x, y, 350, 0.7) : 0), boulder);

    scatter(45, [0, 0, 950, 2900], (x, y, region) => (region === "shelf" && (x < 150 || y < 420) ? 0.5 : 0), (x, y) => tree(x, y, 1));

    scatter(150, [wild.left, 0, wild.right, wild.bottom], (x, y, region) => (region === "wild" ? 0.4 : 0), (x, y) => tree(x, y, 0.8));

    for (const { x, y, w, h } of fields)
      for (let py = y + 50; py <= y + h - 45; py += 72)
        for (let px = x + 45; px <= x + w - 40; px += 70) {
          if (has(PATH | HOUSE | WATER)(px, py)) continue;
          const bare = random() < 0.04 + clump(px, py, 260, 0.75) * 0.7;
          const ripe = clamp(noise(px + 500, py, 420) * 1.5 - 0.1 + between(-0.12, 0.12));
          list.push(bare ? { kind: "soil", x: px, y: py } : { kind: "crop", x: px + between(-5, 5), y: py + between(-5, 5), ripe });
        }

    function shoal(x, y, count) {
      for (let tries = count * 12; count > 0 && tries > 0; tries--) {
        const angle = random() * Math.PI * 2, far = Math.sqrt(random()) * 170, px = x + Math.cos(angle) * far, py = y + Math.sin(angle) * far;
        const wet = [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]].every(([dx, dy]) => isWater(px + dx, py + dy));
        if (wet && !onBridge(px, py, 40) && place("fish", px, py, 34, {})) count--;
      }
    }
    const bend = river.points[nearest(river.points, start.x, start.y)];
    shoal(bend[0] - 60, bend[1], 12);
    for (let i = 5; i < river.points.length - 3; i += 5) {
      const [x, y] = river.points[i];
      if (random() < 0.8) shoal(x + between(-70, 70), y + between(-70, 70), Math.round(between(7, 12) + dangerAt(x, y) * 14));
    }
    scatter(90, [0, shoreFrom, width, 8450], () => 0.5, (x, y) => tree(x, y, 0.15));
    return list;
  }

  return {
    width, height, start, home, houses, river, bridges, paths, pathHalf, fields, ridge, ramps,
    isWater, isWall: has(WALL), isRidge: has(RIDGE), isHome: has(HOME), isField: has(FIELD), isPath: has(PATH), isHouse: has(HOUSE), isDeep: has(DEEP), onBridge,
    plotCentre, plotAt, plotsEnd: plots.first + plots.count * plots.pitch,
    lake, shore, isIsland: (x, y) => fromIsland(x, y) < 0,
    regionAt, dangerAt, things, isShelf, galeEdge, isGale: (x, y) => x > galeEdge(y) && regionAt(x, y) === "gale", shelfEdge, shelfFoot, rim,
    hollow, wild, walls, isHollow, isWild,
  };
})();
