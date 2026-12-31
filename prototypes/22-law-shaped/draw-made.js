function madeHoist(ctx, body) {
  paintBox(ctx, -14, -58, 7, 60, 2, PAINT.bark);
  paintBox(ctx, -16, -62, 38, 7, 2, PAINT.wood);
  paintLine(ctx, [[16, -56], [16, (body.frays ?? 0) >= HOIST.frays ? -42 : -18]], PAINT.cream, 3);
  paintBox(ctx, 8, -18, 16, 14, 4, PAINT.woodLight);
}

function madeVane(ctx, body, world) {
  paintBox(ctx, -3, -52, 6, 54, 2, PAINT.bark);
  const bent = body.bent >= VANE.bends, turn = bent ? 0.4 : madeTime(world) * 2;
  for (let i = 0; i < 4; i++) {
    const angle = turn + (i * Math.PI) / 2;
    paintLine(ctx, [[0, -52], [Math.cos(angle) * 20, -52 + Math.sin(angle) * (bent ? 8 : 20)]], PAINT.stoneDark, 6);
  }
}

function madeWard(ctx, body, world) {
  madeGlow(ctx, body, 0, 60, 30, 0.22);
  paintBox(ctx, -4, -66, 8, 68, 3, PAINT.bark);
  paintOval(ctx, 0, -70, 10, 10, PAINT.stoneDark);
  madeFlame(ctx, 0, -76, 0.7, PAINT.clay, madeSway({ time: madeTime(world) * 3 }, body, 2));
}

function madeGlowlamp(ctx, body) {
  if ((body.dim ?? 0) < GARDEN.dims) madeGlow(ctx, body, -14, 70, 42, 0.35 * (1 - (body.dim ?? 0) / GARDEN.dims) + 0.1);
  paintPoly(ctx, [[-14, -6], [-6, -32], [9, -28], [15, -6], [0, 2]], (body.dim ?? 0) < GARDEN.dims ? PAINT.riverLight : PAINT.stone, 4);
}

function madeHauler(ctx, body) {
  const isTired = (body.tired ?? 0) >= HAUL.trips, up = isTired ? 0 : 8;
  if (!isTired) for (const x of [-14, -4, 8, 16]) paintLine(ctx, [[x, -10], [x, 0]], PAINT.bark, 5);
  paintOval(ctx, 0, -10 - up, 24, 15, PAINT.barkLight);
  paintOval(ctx, 20, -18 - up, 11, 10, PAINT.barkLight);
  for (const x of [15, 25]) paintPoly(ctx, [[x - 4, -24 - up], [x, -38 - up], [x + 4, -24 - up]], PAINT.bark, 2);
  if (haulerLoad(body)) paintBox(ctx, -18, -34 - up, 24, 14, 4, PAINT.cream);
}

function madeDen(ctx) {
  paintOval(ctx, 0, -8, 42, 24, PAINT.stoneDark);
  paintOval(ctx, 0, -2, 22, 15, PAINT.bark);
  for (const x of [-6, 6]) paintOval(ctx, x, -6, 3, 3, PAINT.wheat);
}

function madeSpring_(ctx) {
  paintPoly(ctx, [[-14, 0], [-10, -16], [4, -20], [14, -8], [12, 2]], PAINT.stone, 3);
  paintOval(ctx, 1, -10, 6, 4, PAINT.riverLight);
}

function madeBeacon(ctx, body, world) {
  const great = body.kind === "greatBeacon", top = great ? -74 : -52, time = madeTime(world), lean = madeSway({ time: time * 3 }, body, 3);
  madeGlow(ctx, body, top, great ? 58 : 40, great ? 36 : 25, 0.34);
  paintPoly(ctx, [[-17, 2], [-9, top + 6], [9, top + 6], [17, 2]], PAINT.stone, 4);
  for (let up = -10; up > top + 12; up -= 14) paintLine(ctx, [[-11, up], [11, up]], PAINT.stoneDark, 3);
  paintBox(ctx, -15, top - 1, 30, 9, 3, PAINT.bark);
  madeFlame(ctx, 0, top - 2, great ? 1.5 : 1.1, PAINT.clay, lean);
  madeFlame(ctx, 0, top - 1, great ? 0.9 : 0.65, PAINT.wheat, lean * 0.6);
  if (!great) return;
  for (const side of [-1, 1]) {
    paintLine(ctx, [[side * 22, 2], [side * 22, -48]], PAINT.bark, 4);
    paintPoly(ctx, [[side * 23, -48], [side * 40, -42], [side * 23, -34]], PAINT.clayLight, 2);
  }
}
function madeForge(ctx, body, world) {
  const lean = madeSway({ time: madeTime(world) * 4 }, body, 2);
  madeGlow(ctx, body, -8, 36, 22, 0.3);
  paintBox(ctx, -24, -26, 48, 30, 6, PAINT.clay);
  for (const [x, y] of [[-24, -14], [0, -26], [2, -2]]) paintLine(ctx, [[x, y], [x + 20, y]], PAINT.clayLight, 2.5);
  paintBox(ctx, -13, -18, 26, 20, 9, PAINT.bark);
  madeFlame(ctx, 0, 0, 0.7, PAINT.wheat, lean);
  paintBox(ctx, 8, -46, 13, 22, 3, PAINT.stoneDark);
  paintBox(ctx, -22, -34, 22, 8, 2, PAINT.stoneDark);
}
function madeCrucible(ctx, body, world) {
  const time = madeTime(world), swell = 1 + madeSway({ time: time * 3 }, body, 0.12);
  madeGlow(ctx, body, -22, 48 * swell, 30 * swell, 0.3);
  for (const x of [-20, 0, 20]) paintLine(ctx, [[x, 4], [x * 0.6, -14]], PAINT.bark, 6);
  madeFlame(ctx, -8, 3, 0.55, PAINT.clay, madeSway({ time: time * 5 }, body, 2));
  madeFlame(ctx, 9, 3, 0.55, PAINT.wheat, madeSway({ time: time * 4 }, body, 2));
  paintPoly(ctx, [[-25, -40], [25, -40], [17, -10], [-17, -10]], PAINT.stoneDark, 6);
  paintOval(ctx, 0, -41, 26, 10, PAINT.bark);
  paintOval(ctx, 0, -42, 20, 7, PAINT.wheat);
  paintOval(ctx, -5, -43, 6 * swell, 3, PAINT.eye);
}
function madeCorks(ctx, points) {
  for (const [x, y] of points) {
    paintOval(ctx, x, y, 5, 5, PAINT.clay);
    paintOval(ctx, x, y - 1.5, 3, 2, PAINT.wall);
  }
}
function madeRope(ctx, body, world) {
  const hero = body.towedBy !== undefined && world?.players?.find((one) => one.id === body.towedBy);
  if (hero) paintLine(ctx, [[0, -8], [(hero.x - body.x) / madeSize(body), ((hero.y - body.y) * PAINT_SQUASH - 16) / madeSize(body)]], PAINT.barkLight, 2.5);
}
function madeNet(ctx, body, world) {
  const wide = body.kind === "trawl" ? 36 : 22, deep = wide * 0.55;
  madeRope(ctx, body, world);
  paintOval(ctx, 0, -4, wide, deep, PAINT.river);
  for (let i = -3; i <= 3; i++) {
    const x = (i / 4) * wide, half = Math.sqrt(1 - (i / 4) ** 2) * deep;
    paintLine(ctx, [[x, -4 - half], [x + 5, -4 + half]], PAINT.cream, 1.6);
    paintLine(ctx, [[x + 5, -4 - half], [x - 3, -4 + half]], PAINT.cream, 1.6);
  }
  paintRing(ctx, 0, -4, wide, deep, PAINT.bark, 3);
  madeCorks(ctx, [[-wide, -4], [0, -4 - deep], [wide, -4]]);
  if (body.kind === "trawl") {
    for (const x of [-wide, wide]) paintLine(ctx, [[x, -4], [x, -28]], PAINT.bark, 5);
    paintLine(ctx, [[-wide, -28], [wide, -28]], PAINT.wood, 5);
    madeCorks(ctx, [[-wide / 2, -28], [wide / 2, -28]]);
  }
  if (upgradeLoad(body)) paintBox(ctx, -9, -12, 18, 10, 4, PAINT.woodLight);
}
function madeWeir(ctx, body) {
  const great = body.kind === "greatWeir", size = madeSize(body);
  for (const { from, to } of weirArms({ ...body, x: body.x ?? 0, y: body.y ?? 0 })) {
    const on = (share) => [(from.x + (to.x - from.x) * share - (body.x ?? 0)) / size, ((from.y + (to.y - from.y) * share - (body.y ?? 0)) * PAINT_SQUASH) / size];
    const stake = (share, high) => {
      const [x, y] = on(share);
      paintLine(ctx, [[x, y], [x, y - high]], PAINT.bark, 5);
    };
    for (const up of great ? [6, 14] : [7]) paintLine(ctx, [on(0), on(1)].map(([x, y]) => [x, y - up]), PAINT.wood, 4);
    for (let i = 0; i <= (great ? 7 : 5); i++) stake(i / (great ? 7 : 5), great ? 22 : 14);
    if (great) {
      const [x, y] = on(1);
      paintPoly(ctx, [[x, y - 30], [x + 13, y - 25], [x, y - 20]], PAINT.clay, 2);
      stake(1, 30);
    }
  }
  paintOval(ctx, 0, -4, great ? 26 : 17, great ? 16 : 11, PAINT.bark);
  paintOval(ctx, 0, -7, great ? 20 : 13, great ? 12 : 8, PAINT.woodLight);
  paintOval(ctx, 0, -7, great ? 13 : 8, great ? 8 : 5, PAINT.river);
  if (upgradeLoad(body)) paintBox(ctx, -7, -13, 14, 9, 3, PAINT.wheat);
}
function madeDeck(ctx, angle, outline, side, top) {
  for (const [up, colour] of [[-7, side], [0, top]]) paintPoly(ctx, outline.map(([along, across]) => madeSpot(angle, along, across, up)), colour, 5);
}
function madeBarge(ctx, body) {
  const angle = madeTurn(body), ferry = body.kind === "ferry";
  madeDeck(ctx, angle, [[62, -30], [62, 30], [46, 46], [-58, 46], [-58, -46], [46, -46]], PAINT.bark, ferry ? PAINT.woodLight : PAINT.wood);
  for (const across of [-28, -10, 10, 28]) paintLine(ctx, [madeSpot(angle, -52, across), madeSpot(angle, 50, across)], PAINT.barkLight, 2);
  for (const across of [-43, 43]) {
    for (const along of [-52, -18, 16, 46]) paintLine(ctx, [madeSpot(angle, along, across), madeSpot(angle, along, across, 15)], PAINT.bark, 4);
    paintLine(ctx, [madeSpot(angle, -52, across, 15), madeSpot(angle, 46, across, 15)], ferry ? PAINT.clay : PAINT.barkLight, 4);
  }
  const crates = ferry ? [] : [[-34, -20], [-34, 16]];
  for (let i = 0; i < Math.min(4, Math.ceil(upgradeLoad(body) / 8)); i++) crates.push([28, -24 + i * 16]);
  for (const [along, across] of crates) {
    const [x, y] = madeSpot(angle, along, across);
    paintBox(ctx, x - 8, y - 14, 16, 14, 3, PAINT.wheat);
    paintLine(ctx, [[x - 8, y - 7], [x + 8, y - 7]], PAINT.bark, 2);
  }
  if (!ferry) return;
  const [x, y] = madeSpot(angle, -40, 0);
  for (const side of [-18, 18]) paintLine(ctx, [[x + side, y], [x + side, y - 34]], PAINT.bark, 4);
  paintPoly(ctx, [[x - 26, y - 32], [x, y - 50], [x + 26, y - 32]], PAINT.clay, 4);
  const [bow, low] = madeSpot(angle, 48, 0);
  paintLine(ctx, [[bow, low], [bow, low - 40]], PAINT.bark, 4);
  paintOval(ctx, bow, low - 42, 8, 8, PAINT.wheat);
}
function madeSkiff(ctx, body) {
  const angle = madeTurn(body), racer = body.kind === "racer", long = racer ? 46 : 32;
  madeDeck(ctx, angle, [[long, 0], [long * 0.35, 16], [-long * 0.8, 13], [-long * 0.8, -13], [long * 0.35, -16]], PAINT.bark, racer ? PAINT.clayLight : PAINT.woodLight);
  paintLine(ctx, [madeSpot(angle, -long * 0.7, 0, 1), madeSpot(angle, long * 0.8, 0, 1)], racer ? PAINT.wall : PAINT.barkLight, 3);
  // Sailing toward me, the mast is nearer than whoever holds it, so it is drawn after them.
  if (body.puller == null || Math.sin(angle) <= 0) madeRig(ctx, body);
}
function madeRig(ctx, body) {
  const angle = madeTurn(body), racer = body.kind === "racer", ridden = body.puller != null, way = ridden && Math.cos(angle) < 0 ? -1 : 1;
  const [x, y] = madeSpot(angle, ridden ? (racer ? 24 : 18) : 6, 0), high = racer ? 54 : 38;
  paintLine(ctx, [[x, y], [x, y - high]], PAINT.bark, 3.5);
  paintPoly(ctx, [[x + 2 * way, y - high + 2], [x + (racer ? 26 : 20) * way, y - 14], [x + 2 * way, y - 14]], racer ? PAINT.clay : PAINT.wall, 2);
  if (racer) paintPoly(ctx, [[x - 2 * way, y - high], [x - 22 * way, y - high + 6], [x - 2 * way, y - high + 11]], PAINT.wheat, 2);
}

// Where the rider stands on each boat, back from the middle.
const MADE_STERN = { raft: 20, skiff: 24, racer: 32, barge: 38, ferry: -8 };
function madeRides(ctx, ride, hero, paintRider) {
  const angle = madeTurn(ride), cart = ride.kind === "runner", size = madeSize(ride);
  const [dx, dy] = cart ? [0, -10] : madeSpot(angle, -(MADE_STERN[ride.kind] ?? 0) * size, 0, 2);
  const x = hero.x, y = hero.y * PAINT_SQUASH;
  ctx.save();
  ctx.translate(x + dx, y + dy);
  if (cart) ctx.scale(0.85, 0.85);
  else ctx.transform(1, 0, -Math.cos(angle) * 0.18, 1, 0, 0);
  ctx.translate(-x, -y);
  paintRider();
  ctx.restore();
  ctx.save();
  ctx.translate(ride.x, (ride.y - (ride.z || 0)) * PAINT_SQUASH);
  ctx.scale(size, size);
  if (cart) {
    ctx.scale(0.85, 0.85);
    madeCartFront(ctx, ride);
  } else if (ride.kind === "skiff" || ride.kind === "racer") {
    paintLine(ctx, [[dx / size, dy / size - 24], madeSpot(angle, ride.kind === "racer" ? 24 : 18, 0, 30)], PAINT.barkLight, 2);
    if (Math.sin(angle) > 0) madeRig(ctx, ride);
  }
  ctx.restore();
}
function madeCartFront(ctx, body) {
  const angle = madeTurn(body), roll = ((body.x ?? 0) + (body.y ?? 0)) * 0.07, near = Math.cos(angle) >= 0 ? 17 : -17;
  const corners = [[24, 13], [-24, 13], [-24, -13], [24, -13]], turns = [Math.PI / 2, Math.PI, -Math.PI / 2, 0];
  corners.forEach(([along, across], i) => {
    if (Math.sin(angle + turns[i]) <= 0.01) return;
    const [x, y] = corners[(i + 1) % 4];
    paintPoly(ctx, [madeSpot(angle, along, across, 12), madeSpot(angle, along, across, 30), madeSpot(angle, x, y, 30), madeSpot(angle, x, y, 12)], PAINT.wood, 3);
    paintLine(ctx, [madeSpot(angle, along, across, 30), madeSpot(angle, x, y, 30)], PAINT.woodLight, 4.5);
  });
  madeWheel(ctx, madeSpot(angle, 0, near, 13), angle, roll);
}

function madeStakes(ctx, angle, half, { high, wide, colour, rails }) {
  const count = Math.round(half / 8);
  for (const up of rails) paintLine(ctx, [madeSpot(angle, -half, 0, up), madeSpot(angle, half, 0, up)], PAINT.barkLight, 5);
  const stakes = Array.from({ length: count + 1 }, (_, i) => -half + (i * half * 2) / count);
  for (const along of Math.sin(angle) > 0 ? stakes : stakes.reverse()) {
    const [x, y] = madeSpot(angle, along, 0);
    paintLine(ctx, [[x, y], [x, y - high]], colour, wide);
    paintPoly(ctx, [[x - wide / 2, y - high], [x, y - high - 8], [x + wide / 2, y - high]], colour, 2);
  }
}
function madePalisade(ctx, body) {
  madeStakes(ctx, madeTurn(body), 36, { high: 42, wide: 9, colour: PAINT.bark, rails: [14, 30] });
}
function madeRampart(ctx, body) {
  const angle = madeTurn(body);
  madeBlock(ctx, angle, 74, 26, 0, 36, PAINT.stoneDark, PAINT.stone);
  for (const along of [-28, 0, 28]) for (const across of [-10, 10]) {
    const [x, y] = madeSpot(angle, along, across, 36);
    paintBox(ctx, x - 5, y - 9, 10, 11, 2, PAINT.stoneLight);
  }
}
function madeDoorway(ctx, angle, high) {
  for (const along of [-24, 24]) paintLine(ctx, [madeSpot(angle, along, 0), madeSpot(angle, along, 0, high)], PAINT.bark, 8);
}
function madeGate(ctx, body, world) {
  const angle = madeTurn(body), isOpen = world?.players?.some((hero) => gap(hero, body) < BUILDING_GATE.opens);
  madeDoorway(ctx, angle, 40);
  for (const side of [-1, 1]) {
    const hinge = side * 24, tip = isOpen ? [hinge, 20] : [side * 2, 0];
    for (const up of [10, 24]) paintLine(ctx, [madeSpot(angle, hinge, 0, up), madeSpot(angle, ...tip, up)], PAINT.wood, 6);
    paintLine(ctx, [madeSpot(angle, ...tip, 4), madeSpot(angle, ...tip, 30)], PAINT.woodLight, 4);
  }
}
const SLUICE_SIGNS = { friends: "clay", goods: "wheat", foes: "foe", water: "river" };
function madeSluice(ctx, body) {
  const angle = madeTurn(body);
  madeDoorway(ctx, angle, 52);
  paintLine(ctx, [madeSpot(angle, -26, 0, 52), madeSpot(angle, 26, 0, 52)], PAINT.bark, 7);
  for (const along of [-15, -5, 5, 15]) paintLine(ctx, [madeSpot(angle, along, 0, 14), madeSpot(angle, along, 0, 40)], PAINT.stoneDark, 4);
  paintLine(ctx, [madeSpot(angle, -20, 0, 14), madeSpot(angle, 20, 0, 14)], PAINT.stoneDark, 5);
  const [x, y] = madeSpot(angle, 0, 0, 52);
  paintOval(ctx, x, y - 6, 8, 8, PAINT[SLUICE_SIGNS[body.passes ?? "friends"]]);
}
function madeSlats(ctx, angle, long, wide, colours, edge = PAINT.bark) {
  ctx.save();
  madeLay(ctx, angle);
  paintBox(ctx, -long - 3, -wide - 3, long * 2 + 6, wide * 2 + 6, 5, edge);
  const count = Math.round(long / 7), step = (long * 2) / count;
  for (let i = 0; i < count; i++) paintBox(ctx, -long + i * step, -wide, step - 1.6, wide * 2, 2.5, colours[i % colours.length]);
  ctx.restore();
}
function madeCauseway(ctx, body) {
  const angle = madeTurn(body);
  madeSlats(ctx, angle, 82, 54, [PAINT.stone, PAINT.stoneLight], PAINT.stoneDark);
  for (const across of [-18, 18]) paintLine(ctx, [madeSpot(angle, -76, across), madeSpot(angle, 76, across)], PAINT.stoneDark, 4);
  for (const across of [-52, 52]) for (const along of [-72, -24, 24, 72]) {
    const [x, y] = madeSpot(angle, along, across);
    paintBox(ctx, x - 4, y - 11, 8, 12, 3, PAINT.stoneDark);
  }
}
function madeSpan(ctx, body) {
  const angle = madeTurn(body);
  madeSlats(ctx, angle, 72, 28, [PAINT.wood, PAINT.door]);
  for (const across of [-30, 30]) {
    for (const along of [-70, 70]) paintLine(ctx, [madeSpot(angle, along, across), madeSpot(angle, along, across, 32)], PAINT.bark, 6);
    paintLine(ctx, [madeSpot(angle, -70, across, 32), madeSpot(angle, 0, across, 10), madeSpot(angle, 70, across, 32)], PAINT.cream, 3);
    for (const along of [-42, -18, 18, 42]) paintLine(ctx, [madeSpot(angle, along, across), madeSpot(angle, along, across, 10 + (Math.abs(along) / 70) * 20)], PAINT.cream, 1.5);
  }
}
function madeDrawbridge(ctx, body) {
  const angle = madeTurn(body), up = body.raised;
  for (const across of [-34, 34]) for (const along of [-62, 62]) paintLine(ctx, [madeSpot(angle, along, across), madeSpot(angle, along, across, 30)], PAINT.bark, 7);
  if (!up) madeSlats(ctx, angle, 62, 30, [PAINT.wood, PAINT.woodLight]);
  for (const side of [-1, 1]) {
    const tip = madeSpot(angle, side * (up ? 46 : 4), 0, up ? 56 : 2);
    if (up) paintPoly(ctx, [madeSpot(angle, side * 62, -30), madeSpot(angle, side * 62, 30), madeSpot(angle, side * 46, 30, 56), madeSpot(angle, side * 46, -30, 56)], PAINT.wood, 4);
    for (const across of [-34, 34]) paintLine(ctx, [madeSpot(angle, side * 62, across, 30), tip], PAINT.stoneDark, 2);
  }
}
function madeTurning(ctx, body, world) {
  const since = body.swungAt === undefined ? 1 : clamp((madeTime(world) - body.swungAt) / BUILDING_SWING.takes, 0, 1);
  const angle = madeTurn(body) - (1 - since) * (Math.PI / 2);
  madeSlats(ctx, angle, 62, 28, [PAINT.clayLight, PAINT.woodLight]);
  paintOval(ctx, 0, 0, 16, 16 * PAINT_SQUASH, PAINT.stoneDark);
  paintOval(ctx, 0, -3, 9, 9 * PAINT_SQUASH, PAINT.wheat);
  for (const [along, across] of [[52, 36], [-52, -36]]) paintLine(ctx, [madeSpot(angle, along, across), madeSpot(angle, along + (along > 0 ? -16 : 16), across, 0)], PAINT.cream, 3);
}
function madeLighthouse(ctx, body, world) {
  madeGlow(ctx, body, -98, 52, 34, 0.35);
  paintPoly(ctx, [[-17, 2], [-10, -88], [10, -88], [17, 2]], PAINT.wall, 4);
  for (const up of [-22, -58]) paintPoly(ctx, [[-15, up], [-13, up - 16], [13, up - 16], [15, up]], PAINT.clay, 2);
  paintBox(ctx, -13, -106, 26, 20, 4, PAINT.bark);
  paintBox(ctx, -8, -102, 16, 12, 3, PAINT.wheat);
  paintPoly(ctx, [[-15, -106], [0, -120], [15, -106]], PAINT.clay, 3);
  paintLine(ctx, [[0, -96], [34 * Math.cos(madeTime(world)), -96 + 8 * Math.sin(madeTime(world))]], PAINT.eye, 4);
}
function madeStar(ctx, body, world) {
  const turn = madeSway(world, body, 0.25);
  madeGlow(ctx, body, -76, 70, 48, 0.4);
  paintBox(ctx, -4, -62, 8, 64, 3, PAINT.stoneDark);
  paintPoly(ctx, Array.from({ length: 16 }, (_, i) => {
    const angle = turn + (i * Math.PI) / 8, far = i % 2 ? 9 : i % 4 ? 17 : 26;
    return [Math.cos(angle) * far, -76 + Math.sin(angle) * far];
  }), PAINT.wheat, 3);
  paintOval(ctx, 0, -76, 8, 8, PAINT.eye);
}
function madeHandLantern(ctx, body, world) {
  madeGlow(ctx, body, -14, 20, 20, 0.35);
  paintBox(ctx, -9, -24, 18, 24, 6, PAINT.stoneDark);
  paintBox(ctx, -6, -20, 12, 15, 4, PAINT.wheat);
  paintOval(ctx, madeSway(world, body, 0.7), -13, 3, 4, PAINT.eye);
  paintRing(ctx, 0, -28, 6, 6, PAINT.bark, 2.5);
}
function madeSpotlight(ctx, body) {
  const angle = madeTurn(body);
  for (const x of [-11, 11]) paintLine(ctx, [[x, 3], [0, -18]], PAINT.bark, 4);
  paintLine(ctx, [madeSpot(angle, -12, 0, 24), madeSpot(angle, 14, 0, 24)], PAINT.stoneDark, 17);
  const [x, y] = madeSpot(angle, 17, 0, 24);
  paintOval(ctx, x, y, 8, 9, PAINT.bark);
  paintOval(ctx, x, y, 5, 6, PAINT.eye);
}
function paintCarriedLight(ctx, hero, world) {
  const light = itemCarried(hero);
  if (!light) return;
  ctx.save();
  ctx.translate(hero.x + 16, hero.y * PAINT_SQUASH - (hero.z || 0) * PAINT_SQUASH - 14);
  ctx.scale(0.7, 0.7);
  DRAW_MADE[light.kind][2](ctx, { ...light, x: 0, y: 0 }, world);
  ctx.restore();
}

const DRAW_MADE = {
  beacon: [20, 80, madeBeacon], greatBeacon: [24, 110, madeBeacon], forge: [24, 48, madeForge], crucible: [26, 52, madeCrucible], net: [20, 18, madeNet], trawl: [34, 34, madeNet], weir: [20, 24, madeWeir], greatWeir: [28, 34, madeWeir],
  barge: [62, 24, madeBarge], ferry: [66, 52, madeBarge], skiff: [28, 40, madeSkiff], racer: [30, 56, madeSkiff],
  bench: [24, 40, madeBench], campfire: [18, 38, madeFire], fence: [22, 34, madeFence], palisade: [34, 56, madePalisade], rampart: [34, 52, madeRampart], gate: [26, 48, madeGate], sluice: [26, 56, madeSluice], planks: [60, 18, madePlanks], causeway: [82, 18, madeCauseway], span: [72, 34, madeSpan], drawbridge: [62, 44, madeDrawbridge], turningBridge: [62, 30, madeTurning], lantern: [10, 58, madeLamp], lighthouse: [14, 120, madeLighthouse], star: [16, 100, madeStar], handLantern: [9, 34, madeHandLantern], spotlight: [14, 40, madeSpotlight], springboard: [22, 32, madeSpring], catapult: [26, 30, madeCatapult], greatCatapult: [32, 44, madeCatapult], springPad: [22, 32, madePad], springRoad: [24, 34, madePad], bastion: [18, 66, madeBastion], keep: [20, 72, madeKeep], snarePost: [14, 80, madeSnare], echoPost: [16, 90, madeEcho], flareLight: [8, 24, madeFlare],
  wagon: [30, 56, madeHauls], train: [30, 62, madeHauls], barrow: [18, 34, madeHauls], runner: [20, 38, madeHauls], rainPost: [14, 70, madePost], stormPost: [16, 86, madePost], hose: [14, 40, madeNozzle], waterCannon: [20, 44, madeNozzle], windWall: [44, 56, madeWall], hall: [20, 60, madeHall], sail: [14, 80, madeSail], greatSail: [18, 100, madeSail], herder: [14, 70, madeFigure], shepherd: [14, 72, madeFigure], decoy: [14, 70, madeFigure], effigy: [14, 76, madeFigure],
  thrownBait: [10, 18, madeBait], chumCloud: [14, 30, madeBait], scentPile: [10, 40, madeBait], banquetPile: [16, 44, madeBait],
  cart: [24, 44, madeCart], raft: [40, 16, madeRaft], sprinkler: [14, 44, madeSprinkler], fishtrap: [18, 28, madeTrap], windbreak: [26, 48, madeWindbreak], scarecrow: [14, 70, madeScarecrow],
  sawbench: [24, 40, madeSawbench], loom: [22, 48, madeLoom], kiln: [24, 46, madeKiln], rack: [22, 46, madeRack], anvil: [20, 36, madeAnvil], glassworks: [24, 52, madeGlassworks], relicTable: [24, 40, madeRelicTable], springstone: [16, 22, madeSpring_], hoist: [20, 64, madeHoist], windvane: [16, 72, madeVane], stuckvane: [18, 72, madeVane], wardPost: [14, 80, madeWard], glowlamp: [20, 40, madeGlowlamp], hauler: [24, 40, madeHauler], den: [40, 36, madeDen],
};
function madeCatapult(ctx, body, world) {
  const angle = madeTurn(body), r = body.kind === "greatCatapult" ? 30 : 24, kick = madeSince(body, world, "pulse", "power") < 0.35;
  paintOval(ctx, 0, 2, r, r * PAINT_SQUASH, PAINT.stoneDark);
  const tip = [Math.cos(angle) * r, Math.sin(angle) * r * PAINT_SQUASH - (kick ? r * 1.6 : 8)];
  paintLine(ctx, [[-tip[0], -Math.sin(angle) * r * PAINT_SQUASH], tip], PAINT.bark, 7);
  paintOval(ctx, tip[0], tip[1], r * 0.4, r * 0.3, PAINT.clay);
  for (const x of [-9, 9]) paintLine(ctx, [[x, 3], [0, -14]], PAINT.wood, 5);
  if (body.kind === "greatCatapult") paintPoly(ctx, [[-4, -14], [-4, -42], [16, -36], [-4, -30]], PAINT.clayLight, 2.5);
}
function madePad(ctx, body, world) {
  madeSpring(ctx, body, world);
  const isRoad = body.kind === "springRoad";
  paintRing(ctx, 0, -22, 13, 6, PAINT.fish, 3);
  if (isRoad) for (const x of [-8, 4]) paintLine(ctx, [[x, -28], [x + 7, -22], [x, -16]], PAINT.wheat, 3);
  else paintOval(ctx, 0, -22, 5, 2.5, PAINT.fish);
}
function madeBastion(ctx, body, world) {
  madeGlow(ctx, body, 0, 66, 34, 0.22);
  paintPoly(ctx, [[-17, 2], [-12, -40], [12, -40], [17, 2]], PAINT.stone, 4);
  for (const x of [-13, -3, 7]) paintBox(ctx, x, -49, 7, 11, 1.5, PAINT.stoneDark);
  madeFlame(ctx, 0, -56, 0.9, PAINT.clay, madeSway({ time: madeTime(world) * 3 }, body, 2));
}
function madeKeep(ctx, body, world) {
  const posts = (world?.bodies ?? []).filter((one) => one.kind === "keep" && !one.gone), other = keysPairs(posts, KEYS_WALL.reach).get(body);
  if (other && body.id < other.id) {
    ctx.setLineDash([14, 8]);
    paintLine(ctx, [[0, -20], [other.x - body.x, (other.y - body.y) * PAINT_SQUASH - 20]], PAINT.wheat, 5);
    ctx.setLineDash([]);
  }
  paintBox(ctx, -15, -52, 30, 54, 5, PAINT.stoneLight);
  paintPoly(ctx, [[-20, -50], [0, -70], [20, -50]], PAINT.clay, 3);
  paintBox(ctx, -5, -36, 10, 14, 4, PAINT.wheat);
}
function madeSnare(ctx, body, world) {
  madeWard(ctx, body, world);
  paintRing(ctx, 0, 0, 26, 26 * PAINT_SQUASH, PAINT.bark, 3);
  for (let i = 0; i < 6; i++) paintLine(ctx, [[Math.cos(i) * 26, Math.sin(i) * 26 * PAINT_SQUASH], [0, -30]], PAINT.barkLight, 2);
}
function madeEcho(ctx, body, world) {
  madeSnare(ctx, body, world);
  for (const r of [14, 22]) paintRing(ctx, 0, -76, r, r * 0.6, PAINT.fish, 2.5);
}
function madeFlare(ctx, body, world) {
  madeGlow(ctx, body, -8, 40, 24, 0.4);
  paintOval(ctx, 0, 0, 8, 4, PAINT.stoneDark);
  madeFlame(ctx, 0, -8, 0.8, PAINT.wheat, madeSway({ time: madeTime(world) * 3 }, body, 2));
}
const MADE_PLAIN = [18, 30, madePlain], MADE_FLAT = new Set(["planks", "causeway", "span", "drawbridge", "turningBridge", "raft", "barge", "ferry", "skiff", "racer", "net", "trawl"]), MADE_FRONTS = new Set(["hose", "waterCannon", "wagon", "train", "barrow", "runner", "catapult", "greatCatapult", "cart", "raft", "barge", "ferry", "skiff", "racer", "weir", "greatWeir"]);
const MADE_REST = { wagon: 0.35, train: 0.35, barrow: 0.35, runner: 0.35, hose: -0.4, waterCannon: -0.4, windWall: -0.25, bench: Math.PI / 2, cart: 0.35, fence: -0.25, windbreak: -0.25, raft: -0.2, planks: -0.2, palisade: -0.25, rampart: -0.25, gate: -0.25, sluice: -0.25, causeway: -0.2, span: -0.2, drawbridge: -0.2, turningBridge: -0.2, spotlight: -0.5, barge: -0.2, ferry: -0.2, skiff: -0.2, racer: -0.2, weir: -0.5, greatWeir: -0.5 };
const madeDrawing = (kind) => DRAW_MADE[kind] ?? MADE_PLAIN;
const madeR = (body) => body.baseR ?? body.r ?? KINDS[body.kind]?.r ?? 18;
const madeSize = (body) => clamp(madeR(body) / madeDrawing(body.kind)[0], 0.5, 3);
const madeIsFlat = (kind) => MADE_FLAT.has(kind);
const madeTop = (body) => madeDrawing(body.kind)[1] * madeSize(body);
const madeTime = (world) => world?.time ?? 0;
const madeTurn = (body) => (Number.isFinite(body.angle) ? body.angle : MADE_REST[body.kind] ?? 0);
const madeSway = (world, body, much) => (paintIsCalm() ? 0 : Math.sin(madeTime(world) * 2 + (body.id ?? 0)) * much);

function madeSince(body, world, type, tone) {
  let since = 9;
  for (const mark of world?.marks ?? []) if (mark.type === type && mark.tone === tone && Math.abs(mark.x - body.x) < 1 && Math.abs(mark.y - body.y) < 1) since = Math.min(since, world.time - mark.born);
  return since;
}
function madeLands(body, world) {
  const age = paintIsCalm() ? 9 : madeSince(body, world, "made");
  return age > 0.42 ? 0 : Math.sin(age * 21) * (0.42 - age) * 0.55;
}

function paintMade(ctx, body, world) {
  const size = madeSize(body), squash = madeLands(body, world);
  ctx.lineCap = ctx.lineJoin = "round";
  const struck = madeTime(world) - (body.struckAt ?? -9);
  if (struck >= 0 && struck < WORK.shake && !paintIsCalm()) ctx.translate(Math.sin(struck * 80) * 5 * (1 - struck / WORK.shake), 0);
  const grown = madeShare(body, world) === null ? size : size * WORK.grows;
  ctx.scale(grown * (1 + squash), grown * (1 - squash));
  madeDrawing(body.kind)[2](ctx, body, world);
}

const madeSpot = (angle, along, across, up = 0) => [Math.cos(angle) * along - Math.sin(angle) * across, (Math.sin(angle) * along + Math.cos(angle) * across) * PAINT_SQUASH - up];

function madeBlock(ctx, angle, long, wide, low, high, side, top) {
  const corners = [[long, wide], [-long, wide], [-long, -wide], [long, -wide]], turns = [Math.PI / 2, Math.PI, -Math.PI / 2, 0];
  corners.forEach(([along, across], i) => {
    if (Math.sin(angle + turns[i]) <= 0.01) return;
    const [x, y] = corners[(i + 1) % 4];
    paintPoly(ctx, [madeSpot(angle, along, across, low), madeSpot(angle, along, across, high), madeSpot(angle, x, y, high), madeSpot(angle, x, y, low)], side, 3);
  });
  paintPoly(ctx, corners.map(([along, across]) => madeSpot(angle, along, across, high)), top, 3);
}
function madeLay(ctx, angle, up = 0) {
  ctx.translate(0, -up);
  ctx.scale(1, PAINT_SQUASH);
  ctx.rotate(angle);
}

function madePlain(ctx) {
  paintBox(ctx, -18, -26, 36, 28, 8, PAINT.wood);
  paintBox(ctx, -14, -23, 28, 9, 4, PAINT.woodLight);
  paintOval(ctx, 0, -8, 4, 4, PAINT.clay);
}
function madeFence(ctx, body) {
  const angle = madeTurn(body), back = Math.cos(angle) > 0 ? -8 : 8;
  for (const up of [11, 22]) {
    paintLine(ctx, [madeSpot(angle, -25, back, up), madeSpot(angle, 25, back, up)], PAINT.wood, 6);
    paintLine(ctx, [madeSpot(angle, -25, back, up + 1.6), madeSpot(angle, 25, back, up + 1.6)], PAINT.woodLight, 2);
  }
  for (const along of Math.sin(angle) > 0 ? [-20, 0, 20] : [20, 0, -20]) {
    const [x, y] = madeSpot(angle, along, 0);
    paintBox(ctx, x - 4, y - 31, 8, 33, 3.5, PAINT.bark);
    paintOval(ctx, x, y - 29.5, 4, 2.6, PAINT.woodLight);
  }
}
function madeSpring(ctx, body, world) {
  const age = madeSince(body, world, "pulse", "power"), kick = age < 0.35 ? Math.cos(age * 22) * (0.35 - age) * 26 : 0;
  const high = 18 + clamp((body.bounce ?? 0.4) - 0.4, -0.3, 1) * 6 + kick;
  paintOval(ctx, 0, 1, 21, 10, PAINT.stoneDark);
  for (const [x, y] of [[-13, 0], [13, 0], [0, 4]]) paintLine(ctx, [0, 1, 2, 3, 4].map((i) => [x + (i % 2 ? 4 : -4), y - (high * i) / 4]), y ? PAINT.stoneLight : PAINT.bark, 3);
  paintOval(ctx, 0, -high - 1, 25, 11.5, PAINT.door);
  paintOval(ctx, 0, -high - 4, 25, 11.5, PAINT.clay);
  paintOval(ctx, 0, -high - 4.5, 18, 8, PAINT.clayLight);
  for (const up of [0.5, 6]) paintLine(ctx, [[-6, -high - up], [0, -high - up - 3.5], [6, -high - up]], PAINT.wall, 2.6);
}

const CART_SLOTS = [[-11, -6, 0], [11, 6, 0], [-11, 6, 0], [11, -6, 0], [0, 6, 0], [0, -6, 0], [-7, 0, 9], [7, 0, 9], [0, 0, 17]];
const cartGoods = ["wood", "food", "fish", "stone", "ore"];
function cartLoad(body) {
  const keys = goodsKeys(body), sum = (item) => keys.filter((key) => key === item).reduce((total, key) => total + body[key], 0);
  const goods = cartGoods.filter((item) => sum(item) > 0), held = goods.reduce((total, item) => total + sum(item), 0);
  const many = Math.min(CART_SLOTS.length, Math.ceil((held / CRAFT_CART.holds) * CART_SLOTS.length));
  return goods.flatMap((item) => Array(Math.max(1, Math.round((sum(item) / held) * many))).fill(item)).slice(0, CART_SLOTS.length);
}
function madeWheel(ctx, [x, y], angle, roll) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.max(0.3, Math.abs(Math.cos(angle))), 1);
  paintOval(ctx, 0, 0, 14, 14, PAINT.bark);
  paintOval(ctx, 0, 0, 10, 10, PAINT.wood);
  for (const turn of [roll, roll + Math.PI / 2]) paintLine(ctx, [[-Math.cos(turn) * 10, -Math.sin(turn) * 10], [Math.cos(turn) * 10, Math.sin(turn) * 10]], PAINT.bark, 2.6);
  paintOval(ctx, 0, 0, 3.4, 3.4, PAINT.bark);
  ctx.restore();
}
function madeCart(ctx, body) {
  const angle = madeTurn(body), roll = ((body.x ?? 0) + (body.y ?? 0)) * 0.07, near = Math.cos(angle) >= 0 ? 17 : -17, isAway = Math.sin(angle) < 0;
  const handles = () => {
    for (const across of [-9, 9]) paintLine(ctx, [madeSpot(angle, -18, across, 19), madeSpot(angle, -42, across, 26)], PAINT.bark, 4.5);
    paintLine(ctx, [madeSpot(angle, -42, -9, 26), madeSpot(angle, -42, 9, 26)], PAINT.barkLight, 4.5);
  };
  if (!isAway) handles();
  madeWheel(ctx, madeSpot(angle, 0, -near, 13), angle, roll);
  madeBlock(ctx, angle, 24, 13, 12, 29, PAINT.wood, PAINT.door);
  const rim = [[24, 13], [-24, 13], [-24, -13], [24, -13], [24, 13]].map(([along, across]) => madeSpot(angle, along, across, 30));
  paintLine(ctx, rim, PAINT.woodLight, 4.5);
  cartLoad(body).map((item, i) => ({ item, up: CART_SLOTS[i][2], at: madeSpot(angle, CART_SLOTS[i][0], CART_SLOTS[i][1], 30 + CART_SLOTS[i][2]) })).sort((a, b) => a.up - b.up || a.at[1] - b.at[1]).forEach(({ item, at }) => {
    ctx.save();
    ctx.translate(at[0], at[1] + 4);
    ctx.scale(0.95, 0.95);
    paintChunk(ctx, { item, id: 0 }, { time: 0 });
    ctx.restore();
  });
  madeWheel(ctx, madeSpot(angle, 0, near, 13), angle, roll);
  if (isAway) handles();
}

function madeFlame(ctx, x, y, size, colour, lean) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x + lean, y - 27 * size);
  ctx.quadraticCurveTo(x + 13 * size, y - 9 * size, x + 7 * size, y);
  ctx.quadraticCurveTo(x, y + 4 * size, x - 7 * size, y);
  ctx.quadraticCurveTo(x - 13 * size, y - 9 * size, x + lean, y - 27 * size);
  ctx.fill();
}
function madeGlow(ctx, body, y, wide, high, strength) {
  if (body.isPreview) return;
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * strength;
  paintOval(ctx, 0, y, wide, high, PAINT.wheat);
  ctx.globalAlpha = before;
}
function madeFire(ctx, body, world) {
  const time = madeTime(world), lean = madeSway({ time: time * 3 }, body, 3), grow = 1 + madeSway({ time: time * 4.3 }, body, 0.08);
  madeGlow(ctx, body, -2, 34 * grow, 21 * grow, 0.32);
  for (let i = 0; i < 7; i++) paintOval(ctx, Math.cos(i * 0.9) * 17, Math.sin(i * 0.9) * 9, 5.5, 4.5, i % 2 ? PAINT.stone : PAINT.stoneDark);
  paintLine(ctx, [[-11, 2], [10, -5]], PAINT.bark, 6);
  paintLine(ctx, [[11, 2], [-10, -5]], PAINT.barkLight, 6);
  madeFlame(ctx, 0, -3, 1.2 * grow, PAINT.clay, lean);
  madeFlame(ctx, 0, -2, 0.8 * grow, PAINT.wheat, lean * 0.7);
  madeFlame(ctx, 0, -1, 0.42 * grow, PAINT.eye, lean * 0.4);
}
function madeBench(ctx, body) {
  const angle = (Number.isFinite(body.angle) ? body.angle : MADE_REST.bench) - Math.PI / 2;
  for (const [along, across] of [[-22, -8], [22, -8], [-22, 8], [22, 8]]) paintLine(ctx, [madeSpot(angle, along, across, 1), madeSpot(angle, along, across, 20)], PAINT.bark, 5.5);
  madeBlock(ctx, angle, 27, 12, 20, 26, PAINT.wood, PAINT.woodLight);
  paintLine(ctx, [madeSpot(angle, 5, -4, 28), madeSpot(angle, 20, -4, 28)], PAINT.stoneDark, 5);
  paintLine(ctx, [madeSpot(angle, 1, -4, 28), madeSpot(angle, 5, -4, 28)], PAINT.clay, 5);
  const [x, y] = madeSpot(angle, -11, 2, 26);
  paintLine(ctx, [[x, y], [x + 4, y - 12]], PAINT.bark, 3.5);
  paintBox(ctx, x - 5, y - 6, 12, 8, 2, PAINT.stoneDark);
}
const WORK = { shake: 0.28, shown: 1.1, grows: 1.4 };

function madeShare(body, world) {
  return body.doneAt && madeTime(world) - body.doneAt < WORK.shown ? 1 : null;
}
const madeTurned = (share) => Math.floor(share * STATION.work + 0.01);

function madeSawing(ctx, share) {
  const long = 34 * (1 - share);
  if (long > 1) {
    paintBox(ctx, 4 - long, -36, long, 12, 5, PAINT.bark);
    paintOval(ctx, 4, -30, 3.5, 6, PAINT.woodLight);
  }
  for (let i = 0; i < madeTurned(share); i++) paintBox(ctx, 11, -30 - i * 7, 24, 6, 1, PAINT.woodLight);
}
function madeFiring(ctx, share) {
  ctx.save();
  ctx.globalAlpha *= 0.3 + share * 0.5;
  paintOval(ctx, 0, -9, 24 + share * 8, 17 + share * 5, SIGNAL.high);
  ctx.restore();
  paintBox(ctx, -23, -19, 46, 22, 8, PAINT.bark);
  [-14, 0, 14].forEach((x, i) => {
    if (i >= madeTurned(share)) return paintOval(ctx, x, -8, 6.5, 6, PAINT.stoneDark);
    paintBox(ctx, x - 6.5, -14, 13, 12, 1, PAINT.clayLight);
    paintLine(ctx, [[x - 6, -8], [x + 6, -8]], PAINT.bark, 1.5);
    paintLine(ctx, [[x, -14], [x, -8]], PAINT.bark, 1.5);
  });
}
function madeWeaving(ctx, share) {
  const high = 34 * share;
  if (high > 0) paintBox(ctx, -15, -6 - high, 31, high, 2, PAINT.cream);
  for (let y = -10; y > -6 - high; y -= 6) paintLine(ctx, [[-14, y], [15, y]], PAINT.clay, 2);
  for (let i = 0; i < 3 * (STATION.work - madeTurned(share)); i++) paintLine(ctx, [[22 + (i % 3) * 4, -2 - Math.floor(i / 3) * 5], [30 + (i % 3) * 4, -10 - Math.floor(i / 3) * 5]], PAINT.wheatLight, 2.5);
}
function madeDrying(ctx, share, item) {
  [-13, 1, 15].forEach((x, i) => {
    const isDry = i < madeTurned(share), wide = isDry ? 3.5 : 6.5, long = isDry ? 9 : 12;
    paintLine(ctx, [[x, -42], [x, -30]], PAINT.bark, 1.5);
    paintOval(ctx, x, -22, wide, long, isDry ? PAINT.clay : PAINT.wheatLight);
    if (item === "fish") paintPoly(ctx, [[x, -22 + long - 2], [x - wide, -18 + long + 3], [x + wide, -18 + long + 3]], isDry ? PAINT.clay : PAINT.wheatLight, 2);
    if (isDry) for (const y of [-25, -21, -17]) paintLine(ctx, [[x - 2.5, y], [x + 2.5, y - 1]], PAINT.bark, 1.2);
  });
}
function madeProduct(ctx, body, world) {
  ctx.save();
  ctx.translate(0, -46);
  ctx.scale(1.5, 1.5);
  paintChunk(ctx, { item: body.making, id: 0 }, { time: 0 });
  ctx.restore();
}

function madeSawbench(ctx, body, world) {
  madeBench(ctx, body);
  const share = madeShare(body, world);
  if (share !== null) madeSawing(ctx, share);
  paintOval(ctx, 7, -30, 9, 13, PAINT.stoneDark);
  paintOval(ctx, 7, -30, 3, 3, PAINT.wheat);
}
function madeLoom(ctx, body, world) {
  const share = madeShare(body, world);
  for (const x of [-20, 16]) paintBox(ctx, x, -44, 5, 46, 2, PAINT.bark);
  paintBox(ctx, -22, -48, 45, 6, 2, PAINT.wood);
  for (let x = -12; x <= 12; x += 6) paintLine(ctx, [[x, -42], [x, -6]], PAINT.wheat, 2);
  if (share === null) paintBox(ctx, -16, -18, 33, 14, 3, PAINT.clay);
  else madeWeaving(ctx, share);
}
function madeKiln(ctx, body, world) {
  const share = madeShare(body, world);
  paintBox(ctx, -26, -34, 52, 37, 16, PAINT.clay);
  paintBox(ctx, -6, -48, 12, 16, 3, PAINT.stoneDark);
  if (share !== null) return madeFiring(ctx, share);
  paintBox(ctx, -9, -14, 18, 16, 8, PAINT.bark);
  paintOval(ctx, 0, -5, 5, 5, PAINT.wheat);
}
function madeRack(ctx, body, world) {
  const share = madeShare(body, world);
  for (const x of [-23, 21]) paintBox(ctx, x, -40, 4, 42, 2, PAINT.bark);
  paintBox(ctx, -25, -44, 50, 5, 2, PAINT.wood);
  if (share === null) for (const x of [-12, 0, 12]) paintOval(ctx, x, -27, 4, 11, PAINT.wheat);
  else madeDrying(ctx, share, body.from);
}
function madeAnvil(ctx) {
  paintBox(ctx, -13, -12, 26, 14, 3, PAINT.bark);
  paintBox(ctx, -6, -22, 12, 12, 2, PAINT.stoneDark);
  paintPoly(ctx, [[-20, -34], [12, -34], [24, -29], [12, -24], [6, -20], [-12, -20], [-20, -26]], PAINT.stone, 3);
  paintLine(ctx, [[-15, -32], [10, -32]], PAINT.stoneLight, 2.5);
}
function madeGlassworks(ctx) {
  paintBox(ctx, -24, -28, 48, 31, 14, PAINT.stone);
  paintBox(ctx, 6, -50, 11, 26, 3, PAINT.stoneDark);
  paintOval(ctx, -5, -10, 9, 8, PAINT.bark);
  paintOval(ctx, -5, -9, 5, 5, PAINT.wheat);
  paintOval(ctx, -13, -35, 7, 8, PAINT.riverLight);
  paintBox(ctx, -15.5, -46, 5, 6, 2, PAINT.riverLight);
}
function madeRelicTable(ctx) {
  for (const x of [-21, 17]) paintBox(ctx, x, -20, 5, 22, 2, PAINT.bark);
  paintBox(ctx, -26, -28, 52, 10, 3, PAINT.stoneDark);
  paintPoly(ctx, [[-17, -28], [-13, -40], [-8, -28]], PAINT.cream, 2.5);
  paintOval(ctx, 2, -33, 6, 6, PAINT.wheat);
  paintOval(ctx, 2, -33, 2, 2, PAINT.bark);
  paintBox(ctx, 12, -36, 8, 9, 2, PAINT.clayLight);
}
function madeLamp(ctx, body, world) {
  madeGlow(ctx, body, -42, 24, 24, 0.3);
  paintOval(ctx, 0, 0, 8, 4.5, PAINT.stoneDark);
  paintBox(ctx, -3, -34, 6, 35, 3, PAINT.bark);
  paintBox(ctx, -9, -54, 18, 22, 5, PAINT.bark);
  paintBox(ctx, -6, -50, 12, 14, 3.5, PAINT.wheat);
  paintOval(ctx, madeSway(world, body, 0.7), -42, 3, 4.6, PAINT.eye);
  paintLine(ctx, [[-6, -55], [0, -59], [6, -55]], PAINT.bark, 3);
}
function madeScarecrow(ctx, body, world) {
  ctx.rotate(madeSway(world, body, 0.03));
  paintBox(ctx, -3, -44, 6, 46, 3, PAINT.bark);
  for (const side of [-1, 1]) for (const up of [-30, -34, -38]) paintLine(ctx, [[side * 20, -34], [side * 28, up]], PAINT.wheat, 2.5);
  paintLine(ctx, [[-20, -34], [20, -34]], PAINT.clay, 8);
  paintPoly(ctx, [[-12, -38], [12, -38], [15, -14], [-15, -14]], PAINT.clay, 3);
  paintBox(ctx, 1, -28, 9, 9, 2, PAINT.clayLight);
  paintOval(ctx, 0, -48, 10, 10, PAINT.woodLight);
  for (const x of [-4, 4]) paintOval(ctx, x, -46.5, 1.7, 1.7, PAINT.bark);
  lookStraw(ctx, -57);
}

function madePlanks(ctx, body) {
  const angle = madeTurn(body);
  ctx.save();
  madeLay(ctx, angle, -5);
  paintBox(ctx, -60, -33, 120, 66, 5, PAINT.bark);
  ctx.restore();
  ctx.save();
  madeLay(ctx, angle);
  paintBox(ctx, -60, -33, 120, 66, 5, PAINT.door);
  for (let i = 0; i < 9; i++) paintBox(ctx, -60 + i * 13.4, -34, 11.8, 68, 2.5, i % 2 ? PAINT.wood : PAINT.woodLight);
  ctx.restore();
  for (const across of [-31, 31]) {
    const [from, to, [x, y]] = [madeSpot(angle, -55, across, 15), madeSpot(angle, 55, across, 15), madeSpot(angle, 0, across, 3)];
    ctx.strokeStyle = PAINT.barkLight;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.quadraticCurveTo(x, y, ...to);
    ctx.stroke();
    for (const along of [-55, 55]) paintLine(ctx, [madeSpot(angle, along, across), madeSpot(angle, along, across, 16)], PAINT.bark, 5);
  }
}
function madeRaft(ctx, body) {
  const angle = madeTurn(body);
  for (const [up, isTop] of [[-6, false], [0, true]]) {
    ctx.save();
    madeLay(ctx, angle, up);
    for (let i = 0; i < 5; i++) {
      const long = i % 2 ? 38 : 42;
      paintBox(ctx, -long, -33 + i * 13.2, long * 2, 13, 6.5, isTop ? PAINT.barkLight : PAINT.bark);
      if (isTop) paintBox(ctx, -long + 8, -31 + i * 13.2, long * 2 - 16, 4, 2, PAINT.wood);
    }
    if (isTop) for (const x of [-26, 20]) paintBox(ctx, x, -34, 6, 68, 3, PAINT.woodLight);
    ctx.restore();
  }
}
function madeSprinkler(ctx, body, world) {
  const time = paintIsCalm() ? 0 : madeTime(world), before = ctx.globalAlpha, turn = time * 2.2;
  paintOval(ctx, 0, -1, 15, 9, PAINT.stoneDark);
  paintOval(ctx, 0, -3, 11, 6, PAINT.stoneLight);
  paintBox(ctx, -4, -32, 8, 31, 3, PAINT.stone);
  if (!body.isPreview) {
    ctx.fillStyle = PAINT.river;
    for (const arm of [0, Math.PI]) for (let i = 0; i < 5; i++) {
      const age = (time * 1.1 + i / 5) % 1, way = turn + arm - age * 0.9, far = 13 + age * 36;
      ctx.globalAlpha = before * Math.min(1, (1 - age) * 2.5);
      paintOval(ctx, Math.cos(way) * far, -35 + Math.sin(way) * far * PAINT_SQUASH - Math.sin(age * 2.4) * 15 + age * 32, 1.8 + age * 1.4, 2.6 + age * 1.2, i % 2 ? PAINT.river : PAINT.fish);
    }
    ctx.globalAlpha = before;
  }
  const x = Math.cos(turn) * 13, y = Math.sin(turn) * 6;
  paintLine(ctx, [[-x, -34 - y], [x, -34 + y]], PAINT.clay, 5);
  paintOval(ctx, 0, -35, 6, 5, PAINT.stoneLight);
}
function madeTrap(ctx, body) {
  paintOval(ctx, 0, 1, 25, 13, PAINT.river);
  paintOval(ctx, 0, -6, 21, 14, PAINT.bark);
  paintOval(ctx, 0, -8, 18.5, 12, PAINT.wood);
  for (const x of [-12, -4, 4, 12]) paintLine(ctx, [[x, -12], [x * 1.1, 4 - Math.abs(x) * 0.3]], PAINT.bark, 2.4);
  paintLine(ctx, [[-19, -5], [-8, -1], [8, -1], [19, -5]], PAINT.bark, 2.4);
  paintOval(ctx, 0, -14, 16, 8, PAINT.woodLight);
  paintOval(ctx, 0, -14, 12, 5.5, PAINT.bark);
  const held = Math.min(4, Math.floor(body.fish ?? 0));
  for (let i = 0; i < held; i++) {
    ctx.save();
    ctx.translate((i - (held - 1) / 2) * 7, -19 - (i % 2) * 4);
    ctx.rotate(-Math.PI / 2 + (i - (held - 1) / 2) * 0.4);
    ctx.scale(0.72, 0.72);
    paintFishShape(ctx, PAINT.fish);
    ctx.restore();
  }
  paintOval(ctx, 21, -2, 5.5, 5.5, PAINT.clay);
  paintBox(ctx, 15.8, -3.4, 10.4, 2.8, 1, PAINT.wall);
}
function madeWindbreak(ctx, body) {
  const angle = madeTurn(body);
  for (const along of [-26, 26]) paintOval(ctx, ...madeSpot(angle, along, 0), 9, 6, PAINT.stoneDark);
  const back = Math.cos(angle) > 0 ? -1 : 1, cloth = (share, up) => madeSpot(angle, share * 26, back * (4 + (1 - Math.abs(share) ** 2) * 6), up);
  for (const i of Math.sin(angle) > 0 ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0]) {
    const from = i / 3 - 1, to = from + 1 / 3;
    paintPoly(ctx, [cloth(from, 7), cloth(from, 40), cloth(to, 40), cloth(to, 7)], i % 2 ? PAINT.clayLight : PAINT.woodLight, 2.5);
  }
  for (const along of Math.sin(angle) > 0 ? [-26, 0, 26] : [26, 0, -26]) paintLine(ctx, [madeSpot(angle, along, 0), madeSpot(angle, along, 0, 45)], PAINT.bark, 5.5);
}

function paintBeam(ctx, body, law) {
  const beam = BUILDING_BEAMS[body.kind], long = beam.long * (body.scale || 1), angle = body.angle ?? 0;
  const points = [[body.x, body.y], ...[-1, 0, 1].map((side) => [body.x + Math.cos(angle + side * beam.half) * long, body.y + Math.sin(angle + side * beam.half) * long])].map(([x, y]) => [x, y * PAINT_SQUASH]);
  ctx.globalAlpha = 0.22;
  paintPoly(ctx, points, PAINT.wheatLight);
  ctx.globalAlpha = 1;
  if (law) paintText(ctx, itemWords(body.make), points[2][0], points[2][1], 15, PAINT.cream, PAINT.bark);
}
function paintCarriedGround(ctx, hero) {
  for (const gear of keysGear(hero)) paintItemRing(ctx, gear);
  const light = itemCarried(hero);
  if (!light) return;
  if (light.kind === "spotlight") return paintBeam(ctx, light, itemLaw(light.make));
  if (light.make) paintItemRing(ctx, light);
}
function paintItemRing(ctx, body) {
  const law = itemLaw(body.make);
  if (BUILDING_BEAMS[body.kind] && !body.isCarried) return paintBeam(ctx, body, law);
  if (!law) return;
  const r = body.r + ITEM_REACHES[body.kind] * (body.scale || 1), y = body.y * PAINT_SQUASH;
  ctx.setLineDash([10, 9]);
  paintRing(ctx, body.x, y, r, r * PAINT_SQUASH, PAINT.cream, 3);
  ctx.setLineDash([]);
  paintText(ctx, itemWords(body.make), body.x, y + r * PAINT_SQUASH, 15, PAINT.cream, PAINT.bark);
}

const MADE_REACHES = { rainPost: ["river", 0.07], stormPost: ["river", 0.06], campfire: ["wheat", 0.15], beacon: ["wheat", 0.1], greatBeacon: ["wheat", 0.08], forge: ["clay", 0.16], crucible: ["clay", 0.14], sprinkler: ["river", 0.09], planks: ["wood", 0] };
function paintMadeReach(ctx, body, strength = 1) {
  const look = MADE_REACHES[body.kind];
  if (!look) return;
  const r = CRAFTING.reachOf(body), y = body.y * PAINT_SQUASH;
  if (!(r > 0)) return;
  ctx.globalAlpha = look[1] * strength;
  paintOval(ctx, body.x, y, r, r * PAINT_SQUASH, PAINT[look[0]]);
  if (itemRoot(body.kind) === "campfire") paintOval(ctx, body.x, y, r * 0.6, r * 0.6 * PAINT_SQUASH, PAINT.wheat);
  ctx.globalAlpha = 0.5 * strength;
  ctx.setLineDash([2, 10]);
  paintRing(ctx, body.x, y, r, r * PAINT_SQUASH, itemRoot(body.kind) === "campfire" ? PAINT.clay : PAINT.fish, 2.5);
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

const PREVIEW = { half: 135, base: 150, key: "", body: null, rim: null };
function madePreview(kind, angle, scale) {
  const key = `${kind}:${angle.toFixed(2)}:${scale}`;
  if (PREVIEW.key === key) return PREVIEW;
  PREVIEW.key = key;
  for (const part of ["body", "rim"]) {
    const canvas = PREVIEW[part] ??= document.createElement("canvas"), ctx = canvas.getContext("2d");
    canvas.width = canvas.height = Math.ceil(PREVIEW.half * 2 * scale);
    ctx.setTransform(scale, 0, 0, scale, PREVIEW.half * scale, PREVIEW.base * scale);
    if (part === "body") paintMade(ctx, { kind, angle, x: 0, y: 0, isPreview: true }, null);
    else {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(PREVIEW.body, 0, 0);
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }
  return PREVIEW;
}
function previewTint(tone) {
  const ctx = PREVIEW.rim.getContext("2d");
  if (PREVIEW.tone === tone && PREVIEW.toneKey === PREVIEW.key) return;
  Object.assign(PREVIEW, { tone, toneKey: PREVIEW.key });
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, PREVIEW.rim.width, PREVIEW.rim.height);
}

const LIGHT_SIGNS = { most: 3, across: 0.43, down: 0.36, size: 17 };
function paintLights(ctx, { hero }, view, unit) {
  const wide = view.right - view.left, high = view.bottom - view.top, middle = { x: view.left + wide / 2, y: view.top + high / 2 };
  const hidden = (hero.lights ?? []).map(({ x, y, far }) => ({ x, y: y * PAINT_SQUASH, far })).filter(({ x, y }) => x < view.left || x > view.right || y < view.top || y > view.bottom);
  hidden.slice(0, LIGHT_SIGNS.most).forEach((light) => {
    const angle = angleTo(middle, light), x = middle.x + Math.cos(angle) * wide * LIGHT_SIGNS.across, y = middle.y + Math.sin(angle) * high * LIGHT_SIGNS.down, size = LIGHT_SIGNS.size * unit * (light.far ? 1.4 : 1);
    const tip = (turn, far) => [x + Math.cos(angle + turn) * size * far, y + Math.sin(angle + turn) * size * far];
    ctx.globalAlpha = 0.9;
    paintPoly(ctx, [tip(-0.5, 1.05), tip(0, 1.6), tip(0.5, 1.05)], PAINT.bark, 2 * unit);
    paintOval(ctx, x, y, size, size, PAINT.bark);
    paintOval(ctx, x, y, size * 0.84, size * 0.84, PAINT.wall);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.5 * unit, 0.5 * unit);
    ctx.translate(0, 29);
    madeLamp(ctx, { kind: "lantern", isPreview: true }, null);
    ctx.restore();
  });
  ctx.globalAlpha = 1;
}

function paintPlacing(ctx, world, view, unit = 1) {
  let reason = null;
  if (view) paintLights(ctx, world, view, unit);
  for (const hero of world.players) {
    const { placing } = hero;
    if (!placing || (!placing.ok && world.marks.some((mark) => mark.type === "made" && gap(mark, placing) < 70))) continue;
    const { x, ok, kind, angle = 0, why } = placing, y = placing.y * PAINT_SQUASH, r = KINDS[kind]?.r ?? 18, deep = r * PAINT_SQUASH;
    if (ok) paintMadeReach(ctx, { kind, x, y: placing.y, r, tall: 0, noise: 0 });
    ctx.globalAlpha = ok ? 0.6 : 0.24;
    paintOval(ctx, x, y, r, deep, ok ? PAINT.wall : SIGNAL.danger);
    ctx.globalAlpha = 1;
    if (!ok) paintBarred(ctx, x, y, r, deep);
    ctx.setLineDash(ok ? [] : [8, 8]);
    paintRing(ctx, x, y, r, deep, ok ? PAINT.bark : SIGNAL.danger, 3);
    ctx.setLineDash([]);
    if (MADE_FRONTS.has(kind)) {
      const tip = (along, across) => madeSpot(angle, r + along, across).map((value, i) => value + (i ? y : x));
      paintPoly(ctx, [tip(7, -8), tip(18, 0), tip(7, 8)], ok ? PAINT.bark : SIGNAL.danger, 2);
    }
    const { half, base, body, rim } = madePreview(kind, angle, ctx.getTransform().a), size = half * 2;
    previewTint(ok ? PAINT.wall : SIGNAL.danger);
    if (ok) for (let i = 0; i < 8; i++) ctx.drawImage(rim, x - half + Math.cos(i * 0.785) * 3, y - base + Math.sin(i * 0.785) * 3, size, size);
    ctx.globalAlpha = ok ? 0.88 : 0.4;
    ctx.drawImage(body, x - half, y - base, size, size);
    ctx.globalAlpha = 1;
    if (!ok && why && hero === world.hero && view) reason = paintReason(ctx, why, x, y, deep, view, unit);
  }
  return reason;
}
function paintBarred(ctx, x, y, r, deep) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r, deep, 0, 0, PAINT_FULL);
  ctx.clip();
  ctx.beginPath();
  for (let at = -r * 2; at < r * 2; at += 12) {
    ctx.moveTo(x + at, y + deep);
    ctx.lineTo(x + at + deep * 2, y - deep);
  }
  ctx.strokeStyle = SIGNAL.danger;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.6;
  ctx.stroke();
  ctx.restore();
}
function paintReason(ctx, why, x, y, deep, view, unit) {
  const size = 14 * unit, wide = paintWide(ctx, why, size) + 46 * unit, high = 30 * unit, room = 10 * unit;
  const left = clamp(x - wide / 2, view.left + room, Math.max(view.left + room, view.right - wide - room));
  const below = y + deep + 12 * unit, top = below + high > view.bottom - 120 * unit ? y - deep - 60 - high : below, middle = top + high / 2, at = left + 19 * unit, arm = 3.6 * unit;
  paintBox(ctx, left, top, wide, high, high / 2, SIGNAL.danger);
  paintBox(ctx, left + 2 * unit, top + 2 * unit, wide - 4 * unit, high - 4 * unit, high / 2, PAINT.wall);
  paintOval(ctx, at, middle, 9 * unit, 9 * unit, SIGNAL.danger);
  for (const way of [-1, 1]) paintLine(ctx, [[at - arm, middle - arm * way], [at + arm, middle + arm * way]], PAINT.wall, 2.6 * unit);
  ctx.textAlign = "left";
  ctx.fillStyle = PAINT.bark;
  ctx.fillText(why, left + 34 * unit, middle + size * 0.35);
  return { x: left + wide / 2, y: middle, w: wide, h: high };
}

function paintMadeMark(ctx, world, { x, y, r = 30 }, age) {
  const deep = y * PAINT_SQUASH, out = 1 - (1 - age) ** 3;
  if (paintIsCalm()) {
    ctx.globalAlpha = 1 - age;
    return paintRing(ctx, x, deep, r, r * PAINT_SQUASH, PAINT.clay, 4);
  }
  const puff = Math.min(1, age * 1.7);
  ctx.globalAlpha = (1 - puff) * 0.75;
  for (let i = 0; i < 8; i++) {
    const turn = i * 0.785 + 0.3, far = r * (0.6 + puff * 0.55);
    paintOval(ctx, x + Math.cos(turn) * far, deep + Math.sin(turn) * far * PAINT_SQUASH - puff * 5, 7 + puff * 6, 5 + puff * 5, i % 2 ? PAINT.bank : PAINT.wall);
  }
  ctx.globalAlpha = 1 - age;
  paintRing(ctx, x, deep, r * (0.5 + out * 0.8), r * (0.5 + out * 0.8) * PAINT_SQUASH, PAINT.clay, 5 * (1 - age) + 0.5);
  for (let i = 0; i < 6; i++) {
    const turn = i * 1.047 + 0.5, far = r * (0.35 + out * 0.8);
    paintGem(ctx, x + Math.cos(turn) * far, deep + Math.sin(turn) * far * PAINT_SQUASH - Math.sin(Math.min(1, age * 1.25) * Math.PI) * 34, 1 - age * 0.7, i % 2 ? PAINT.wheat : PAINT.bark);
  }
}

const lookWorn = (body, slot) => {
  const looks = body.looks;
  return looks && typeof looks[slot] === "string" ? looks[slot] : null;
};
const CLOAKS = { mossCloak: ["#5B6B2F", "#758643"], emberCloak: ["#A3472F", "#C9663F"] }, SCARF_RED = "#B5483A";
const lookCloak = (body) => (lookWorn(body, "cloak") ? CLOAKS[itemRoot(lookWorn(body, "cloak"))] ?? ["#7F5A6E", "#A07C90"] : null);

function lookStraw(ctx, y) {
  paintOval(ctx, 0, y, 21, 6.5, PAINT.wheat);
  ctx.fillStyle = PAINT.wheatLight;
  ctx.beginPath();
  ctx.ellipse(0, y - 1, 12, 13, 0, Math.PI, PAINT_FULL);
  ctx.fill();
  paintBox(ctx, -12, y - 4, 24, 4, 1.5, PAINT.clay);
}
function paintHat(ctx, body, world) {
  const id = lookWorn(body, "head");
  if (id) lookBehaves(ctx, body, world, id, -50, () => (LOOK_HATS[id] ?? LOOK_HATS.strawHat)(ctx));
}
function paintBack(ctx, body, world) {
  const id = lookWorn(body, "back"), cloak = lookWorn(body, "cloak");
  const side = Math.cos(body.facing || 0) < 0 ? 1 : -1, speed = Math.min(1, Math.hypot(body.vx || 0, body.vy || 0) / 200);
  for (const worn of [cloak, id]) if (LOOK_BACKS[worn]) lookBehaves(ctx, body, world, worn, worn === id ? -29 : -12, (still) => LOOK_BACKS[worn](ctx, body, world, side, speed, still));
  if (id && !LOOK_BACKS[id]) paintBox(ctx, side * 16 - 10, -33, 20, 25, 6, PAINT.wood);
}
function paintScarf(ctx, body) { if (["scarf", "longScarf", "twinTails", "hoodScarf", "mantle"].includes(lookWorn(body, "back"))) paintBox(ctx, -12, -31, 24, 7, 3.5, SCARF_RED); }

function madePennant(ctx, angle, size) {
  const [x, y] = madeSpot(angle, -22, Math.cos(angle) >= 0 ? -13 : 13, 29).map((value) => value * size);
  paintLine(ctx, [[x, y], [x, y - 24]], PAINT.bark, 2.5);
  paintPoly(ctx, [[x, y - 24], [x + 14, y - 19], [x, y - 14]], PAINT.clayLight, 2.5);
}
function madeHauls(ctx, body) {
  ctx.save();
  const size = { wagon: 1.3, train: 1.3, barrow: 0.75, runner: 0.85 }[body.kind];
  ctx.scale(size, size);
  madeCart(ctx, body);
  ctx.restore();
  if (body.kind === "train") paintBox(ctx, -6, -52, 12, 20, 3, PAINT.stoneDark);
  if (body.kind === "runner") madePennant(ctx, madeTurn(body), size);
}
function madePost(ctx, body, world) {
  madeSprinkler(ctx, body, world);
  const top = body.kind === "stormPost" ? -74 : -58;
  paintBox(ctx, -3, top, 6, -top - 30, 2, PAINT.bark);
  paintOval(ctx, 0, top, 14, 6, PAINT.riverLight);
  if (body.kind === "stormPost") paintOval(ctx, 0, top - 11, 18, 8, PAINT.stoneDark);
}
function madeNozzle(ctx, body) {
  const angle = madeTurn(body), long = body.kind === "waterCannon" ? 30 : 22;
  paintOval(ctx, 0, 0, long * 0.7, long * 0.35, PAINT.stoneDark);
  paintBox(ctx, -4, -24, 8, 24, 3, PAINT.bark);
  paintLine(ctx, [[0, -24], [Math.cos(angle) * long, Math.sin(angle) * long * PAINT_SQUASH - 26]], PAINT.river, body.kind === "waterCannon" ? 13 : 8);
}
function madeWall(ctx, body) {
  for (const x of [-42, -14, 14]) paintBox(ctx, x, -48, 28, 50, 4, PAINT.wood);
  paintLine(ctx, [[-42, -40], [42, -40]], PAINT.bark, 4);
}
function madeHall(ctx, body) {
  const door = body.angle ?? Math.PI / 2;
  for (let i = 0; i < 24; i++) {
    const turn = (i / 24) * Math.PI * 2;
    if (Math.abs(upgradeTurn(turn - door)) >= HANDY_HALL.door) paintBox(ctx, Math.cos(turn) * HANDY_HALL.r - 9, Math.sin(turn) * HANDY_HALL.r * PAINT_SQUASH - 26, 18, 28, 3, PAINT.wood);
  }
  paintBox(ctx, -4, -52, 8, 54, 3, PAINT.bark);
  paintPoly(ctx, [[-22, -46], [0, -62], [22, -46]], PAINT.clay, 3);
}
function madeSail(ctx, body, world) {
  const high = body.kind === "greatSail" ? 96 : 76, belly = 20 + madeSway(world, body, 3);
  paintBox(ctx, -3, -high, 6, high + 2, 2, PAINT.bark);
  paintPoly(ctx, [[3, -high + 4], [belly + 8, -high / 2], [3, -14]], PAINT.cream, 3);
  if (body.kind === "greatSail") paintPoly(ctx, [[-3, -high + 10], [-belly, -high / 2], [-3, -22]], PAINT.clayLight, 3);
}
function madeFigure(ctx, body, world) {
  madeScarecrow(ctx, body, world);
  if (body.kind === "herder" || body.kind === "shepherd") paintLine(ctx, [[20, -62], [24, -60], [24, -2]], PAINT.bark, 4);
  if (body.kind === "shepherd") paintOval(ctx, -20, -34, 6, 6, PAINT.cream);
  if (body.kind === "decoy" || body.kind === "effigy") paintRing(ctx, 0, -28, 8, 8, PAINT.cream, 3);
  if (body.kind === "effigy") madeFlame(ctx, 0, -64, 0.6, PAINT.clay, madeSway({ time: madeTime(world) * 3 }, body, 2));
}
function madeBait(ctx, body, world) {
  const big = body.kind === "banquetPile" ? 1.5 : 1;
  if (body.kind === "chumCloud") for (let i = 0; i < 9; i++) paintOval(ctx, Math.cos(i * 2.4) * (10 + i * 7), Math.sin(i * 2.4) * (10 + i * 7) * PAINT_SQUASH, 4, 3, PAINT.clayLight);
  paintOval(ctx, 0, -4, 10 * big, 6 * big, body.kind === "thrownBait" || body.kind === "chumCloud" ? PAINT.clay : PAINT.cream);
  if (body.kind === "scentPile" || body.kind === "banquetPile") for (const x of [-7, 7]) paintLine(ctx, [[x, -14 * big], [x + madeSway(world, body, 4), -24 * big], [x, -34 * big]], PAINT.olive, 3);
}
