// Upgraded worn things. Style only: a law changes how one moves and sounds, never what its wearer can do.
upgradeRegister({
  wideBrim: { name: "Wide brim", from: "strawHat", near: "loom", look: true, cost: { cloth: 2, food: 20 }, reach: 0, text: "A straw hat with a very wide brim. Only for looks." },
  parasolHat: { name: "Parasol hat", from: "wideBrim", near: "glassworks", look: true, cost: { cloth: 4, "glow-shard": 2 }, reach: 0, text: "A hat like a parasol. Only for looks." },
  featheredHat: { name: "Feathered hat", from: "strawHat", near: "loom", look: true, cost: { cloth: 3, food: 20 }, reach: 0, text: "A straw hat with a feather in it. Only for looks." },
  plumedHat: { name: "Plumed hat", from: "featheredHat", near: "glassworks", look: true, cost: { cloth: 6, "glow-shard": 2 }, reach: 0, text: "A tall spray of plumes. Only for looks." },
  fullBlooms: { name: "Full blooms", from: "flowerCrown", near: "loom", look: true, cost: { cloth: 2, food: 30 }, reach: 0, text: "A crown thick with blooms. Only for looks." },
  garland: { name: "Garland", from: "fullBlooms", near: "glassworks", look: true, cost: { food: 40, "glow-shard": 2 }, reach: 0, text: "Flowers that hang down past my shoulders. Only for looks." },
  wovenLeaves: { name: "Woven leaves", from: "flowerCrown", near: "loom", look: true, cost: { cloth: 2, wood: 20 }, reach: 0, text: "A crown of woven leaves. Only for looks." },
  leafAntlers: { name: "Antlers of leaf", from: "wovenLeaves", near: "glassworks", look: true, cost: { wood: 30, "glow-shard": 2 }, reach: 0, text: "Two leafy antlers. Only for looks." },
  longScarf: { name: "Long scarf", from: "scarf", near: "loom", look: true, cost: { cloth: 4 }, reach: 0, text: "A scarf that trails far behind. Only for looks." },
  twinTails: { name: "Twin tails", from: "longScarf", near: "glassworks", look: true, cost: { cloth: 6, "glow-shard": 2 }, reach: 0, text: "Two long tails of red. Only for looks." },
  hoodScarf: { name: "Scarf hood", from: "scarf", near: "loom", look: true, cost: { cloth: 4 }, reach: 0, text: "My scarf drawn up as a hood. Only for looks." },
  mantle: { name: "Mantle", from: "hoodScarf", near: "glassworks", look: true, cost: { cloth: 6, "glow-shard": 2 }, reach: 0, text: "A deep red mantle over my shoulders. Only for looks." },
  deepMoss: { name: "Deep moss", from: "mossCloak", near: "glassworks", look: true, cost: { cloth: 4, "glow-shard": 2 }, reach: 0, text: "Thick moss on my cloak. Only for looks." },
  bloomingCloak: { name: "Blooming cloak", from: "deepMoss", near: "relicTable", look: true, cost: { cloth: 6, relics: 2 }, reach: 0, text: "The moss comes into flower. Only for looks." },
  leafCape: { name: "Leaf cape", from: "mossCloak", near: "glassworks", look: true, cost: { wood: 30, "glow-shard": 2 }, reach: 0, text: "A cape of broad leaves. Only for looks." },
  leafWings: { name: "Wings of leaf", from: "leafCape", near: "relicTable", look: true, cost: { wood: 40, relics: 2 }, reach: 0, text: "Two great leaves spread like wings. Only for looks." },
  glowingHem: { name: "Glowing hem", from: "emberCloak", near: "glassworks", look: true, cost: { ore: 10, "glow-shard": 2 }, reach: 0, text: "The hem of my cloak glows. Only for looks." },
  cinderTrail: { name: "Cinder trail", from: "glowingHem", near: "relicTable", look: true, cost: { ore: 20, relics: 2 }, reach: 0, text: "Cinders drop behind me. Only for looks." },
  ashCape: { name: "Ash cape", from: "emberCloak", near: "glassworks", look: true, cost: { cloth: 4, "glow-shard": 2 }, reach: 0, text: "A grey cape of ash. Only for looks." },
  smokePlume: { name: "Smoke plume", from: "ashCape", near: "relicTable", look: true, cost: { cloth: 6, relics: 2 }, reach: 0, text: "Smoke rises from my shoulders. Only for looks." },
});
Object.assign(ITEM_REACHES, { strawHat: 0, flowerCrown: 0, scarf: 0, mossCloak: 0, emberCloak: 0 });

// Owned looks count as things to upgrade, though they live apart from the kit.
function craftStock(hero) {
  const owned = Object.keys(hero.looks?.owned ?? {}).filter((id) => Object.hasOwn(CRAFTS, id));
  return { ...hero.kit, ...Object.fromEntries(owned.map((id) => [itemKey(id, hero.looks.laws?.[id]), 1])) };
}
const lookIsOwned = (hero, id) => Boolean(hero.looks?.owned?.[id]);
const lookCanRemake = (hero, id) => Boolean(!CRAFTS[id].from && lookIsOwned(hero, id) && !hero.looks.laws?.[id] && hero.power?.lawId);

function lookGains(hero, id, make) {
  const laws = { ...hero.looks.laws };
  if (make) laws[id] = make;
  hero.looks = { ...hero.looks, laws };
}

function lookLoses(hero, id) {
  const owned = { ...hero.looks.owned }, laws = { ...hero.looks.laws };
  delete owned[id];
  delete laws[id];
  hero.looks = { ...hero.looks, owned, laws };
}

const lookLaw = (body, id) => itemLaw(body.looks?.laws?.[id]);

function lookMotion(law, time) {
  const move = { x: 0, y: 0, wide: 1, high: 1, turn: 0, alpha: 1, still: false, jagged: false, round: false, jingles: false };
  if (!law) return move;
  const up = law.end === "high";
  if (law.law === "weight") Object.assign(move, up ? { y: 4, high: 0.88 } : { y: -5 + Math.sin(time * 2) * 2.5 });
  if (law.law === "size") move.wide = move.high = up ? 1.3 : 0.75;
  if (law.law === "speed") move.turn = up ? Math.sin(time * 14) * 0.12 : Math.sin(time * 1.2) * 0.07;
  if (law.law === "pull") move.wide = up ? 0.8 : 1.25;
  if (law.law === "bounce") Object.assign(move, up ? { y: -Math.abs(Math.sin(time * 8)) * 4 } : { turn: 0.18, y: 3 });
  if (law.law === "solidity") Object.assign(move, up ? { still: true } : { alpha: 0.5 });
  if (law.law === "grip") Object.assign(move, up ? { wide: 0.9, y: 3 } : { x: Math.sin(time * 1.3) * 5 });
  if (law.law === "height") move.high = up ? 1.4 : 0.65;
  if (law.law === "sharpness") move[up ? "jagged" : "round"] = true;
  if (law.law === "loudness") Object.assign(move, up ? { jingles: true, x: Math.sin(time * 26) * 1.4 } : { still: true });
  return move;
}

function lookBehaves(ctx, body, world, id, y, paint) {
  const move = lookMotion(lookLaw(body, id), world.time ?? 0);
  ctx.save();
  ctx.globalAlpha *= move.alpha;
  ctx.translate(move.x, y + move.y);
  ctx.rotate(move.turn);
  ctx.scale(move.wide, move.high);
  ctx.translate(0, -y);
  paint(move.still);
  for (const x of [-15, -5, 5, 15]) {
    if (move.jagged) paintPoly(ctx, [[x - 4, y - 2], [x, y - 10], [x + 4, y - 2]], PAINT.cream);
    if (move.round) paintOval(ctx, x, y - 2, 4, 4, PAINT.cream);
  }
  if (move.jingles) for (const x of [-14, 0, 14]) paintOval(ctx, x, y + 5 + Math.sin((world.time ?? 0) * 20 + x) * 2, 3, 3, PAINT.wheatLight);
  ctx.restore();
}

const lookLeaf = (ctx, x, y, turn, size, colour) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, size, size * 0.45, turn, 0, PAINT_FULL);
  ctx.fill();
};
const lookBloom = (ctx, x, y, i, r = 4.2) => paintOval(ctx, x, y, r, r, [PAINT.wheat, PAINT.clayLight, PAINT.cream][i % 3]);
const lookFeather = (ctx, x, y, turn, size, colour) => lookLeaf(ctx, x, y, turn, size, colour);

const LOOK_HATS = {
  strawHat: (ctx) => lookStraw(ctx, -50),
  wideBrim: (ctx) => (paintOval(ctx, 0, -50, 30, 9, PAINT.wheat), lookStraw(ctx, -50)),
  parasolHat: (ctx) => {
    paintLine(ctx, [[0, -52], [0, -68]], PAINT.bark, 3);
    paintOval(ctx, 0, -68, 34, 11, PAINT.cream);
    paintPoly(ctx, [[-22, -70], [0, -82], [22, -70]], PAINT.clayLight, 2.5);
  },
  featheredHat: (ctx) => (lookStraw(ctx, -50), lookFeather(ctx, 14, -64, -1, 13, PAINT.clay)),
  plumedHat: (ctx) => {
    lookStraw(ctx, -50);
    [[-10, -68, -2], [2, -74, -1.5], [13, -68, -1]].forEach(([x, y, turn], i) => lookFeather(ctx, x, y, turn, 16, i % 2 ? PAINT.cream : PAINT.clay));
  },
  flowerCrown: (ctx) => {
    paintLine(ctx, [[-14, -48], [-6, -52], [6, -52], [14, -48]], PAINT.olive, 5);
    [[-13, -49], [-5, -53], [5, -53], [13, -49]].forEach(([x, y], i) => paintOval(ctx, x, y, 4.2, 4.2, i % 2 ? PAINT.wheat : PAINT.clayLight));
  },
  fullBlooms: (ctx) => [[-15, -49], [-9, -54], [-2, -57], [5, -56], [11, -53], [16, -48]].forEach(([x, y], i) => lookBloom(ctx, x, y, i, 6)),
  garland: (ctx) => [[-18, -26], [-18, -34], [-17, -42], [-14, -50], [-7, -56], [0, -58], [7, -56], [14, -50], [17, -42], [18, -34], [18, -26]].forEach(([x, y], i) => lookBloom(ctx, x, y, i, 5)),
  wovenLeaves: (ctx) => [[-14, -49], [-8, -53], [0, -55], [8, -53], [14, -49]].forEach(([x, y], i) => lookLeaf(ctx, x, y, i - 2, 7, i % 2 ? PAINT.sprout : PAINT.olive)),
  leafAntlers: (ctx) => {
    for (const side of [-1, 1]) {
      paintLine(ctx, [[side * 8, -52], [side * 16, -68], [side * 26, -76]], PAINT.bark, 3);
      for (const [x, y] of [[16, -68], [26, -76], [22, -64], [15, -78]]) lookLeaf(ctx, side * x, y, side, 6, PAINT.sprout);
    }
  },
};

function lookScarfTail(ctx, body, world, side, speed, still, long, lift, wide) {
  const wave = still ? 0 : madeSway({ time: world.time * 4 }, body, 3 + speed * 3);
  paintLine(ctx, [[0, -29], [side * (12 + speed * 8) * long, -26 + lift + (1 - speed) * 8 + wave * 0.4], [side * (17 + speed * 22) * long, -24 + lift + (1 - speed) * 18 - wave]], SCARF_RED, wide);
}

const LOOK_BACKS = {
  scarf: (ctx, body, world, side, speed, still) => lookScarfTail(ctx, body, world, side, speed, still, 1, 0, 8),
  longScarf: (ctx, body, world, side, speed, still) => lookScarfTail(ctx, body, world, side, speed, still, 1.9, 0, 8),
  twinTails: (ctx, body, world, side, speed, still) => [-7, 7].forEach((lift) => lookScarfTail(ctx, body, world, side, speed, still, 1.8, lift, 6)),
  hoodScarf: (ctx) => paintOval(ctx, 0, -41, 20, 20, SCARF_RED),
  mantle: (ctx) => (paintPoly(ctx, [[-23, -8], [-19, -34], [0, -42], [19, -34], [23, -8]], SCARF_RED, 4), paintOval(ctx, 0, -41, 20, 20, SCARF_RED)),
  mossCloak: (ctx) => [-12, 0, 12].forEach((x) => paintOval(ctx, x, -6, 8, 6, PAINT.olive)),
  emberCloak: (ctx) => paintPoly(ctx, [[-18, -2], [0, -14], [18, -2]], PAINT.clay, 3),
  deepMoss: (ctx) => [[-18, -5], [-9, -1], [0, 1], [9, -1], [18, -5], [-15, -18], [15, -18]].forEach(([x, y]) => paintOval(ctx, x, y, 7, 6, PAINT.olive)),
  bloomingCloak: (ctx) => [[-20, -5], [-10, 0], [0, 3], [10, 0], [20, -5], [-18, -20], [18, -20]].forEach(([x, y], i) => (paintOval(ctx, x, y, 7, 6, PAINT.olive), lookBloom(ctx, x, y - 2, i, 3.5))),
  leafCape: (ctx) => [[-20, -14, 2], [0, -2, 1.57], [20, -14, 1.1]].forEach(([x, y, turn]) => lookLeaf(ctx, x, y, turn, 19, PAINT.sprout)),
  leafWings: (ctx) => [-1, 1].forEach((side) => (lookLeaf(ctx, side * 27, -34, side * -0.6, 24, PAINT.sprout), paintLine(ctx, [[side * 8, -22], [side * 42, -44]], PAINT.olive, 2))),
  glowingHem: (ctx) => paintLine(ctx, [[-20, -1], [-8, 5], [8, 5], [20, -1]], PAINT.wheatLight, 5),
  cinderTrail: (ctx, body, world, side) => {
    paintLine(ctx, [[-20, -1], [-8, 5], [8, 5], [20, -1]], PAINT.wheatLight, 5);
    for (let i = 0; i < 5; i++) paintOval(ctx, side * (22 + i * 9), -2 - ((world.time * 14 + i * 7) % 16), 3 - i * 0.4, 3 - i * 0.4, i % 2 ? PAINT.wheat : PAINT.clay);
  },
  ashCape: (ctx) => paintPoly(ctx, [[-22, 2], [-15, -30], [15, -30], [22, 2], [8, -4], [0, 4], [-8, -4]], PAINT.stoneDark, 3),
  smokePlume: (ctx, body, world, side) => {
    for (let i = 0; i < 5; i++) paintOval(ctx, side * (10 + i * 6) + Math.sin(world.time * 2 + i) * 3, -36 - i * 11, 5 + i * 1.5, 5 + i * 1.2, i % 2 ? PAINT.stoneDark : PAINT.clayLight);
  },
};
