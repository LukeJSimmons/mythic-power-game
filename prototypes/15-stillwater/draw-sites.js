const SITE_ART = {
  bench(ctx) {
    paintLine(ctx, [[-20, 0], [-16, -18]], PAINT.bark, 5);
    paintLine(ctx, [[22, 4], [12, -12]], PAINT.bark, 5);
    paintPoly(ctx, [[-26, -20], [2, -22], [0, -14], [-26, -12]], PAINT.woodLight, 3);
    paintPoly(ctx, [[8, -14], [28, -4], [24, 2], [6, -7]], PAINT.wood, 3);
  },
  fire(ctx) {
    paintOval(ctx, 0, 0, 20, 11, PAINT.stoneDark);
    for (let i = 0; i < 8; i++) paintOval(ctx, Math.cos(i * 0.785) * 20, Math.sin(i * 0.785) * 11, 6, 5, PAINT.stoneLight);
    paintLine(ctx, [[-10, -3], [9, 4]], PAINT.bark, 4);
  },
  deck(ctx) {
    for (let i = -2; i < 3; i++) paintBox(ctx, i * 13 - 6, -14 + Math.abs(i) * 2, 11, 30, 3, i % 2 ? PAINT.cream : PAINT.woodLight);
    for (const y of [-7, 8]) paintLine(ctx, [[-32, y], [-12, y + 5], [4, y - 2], [30, y + 4]], PAINT.sprout, 3);
  },
  board(ctx) {
    paintPoly(ctx, [[-16, 4], [-10, -16], [12, -14], [18, 4]], PAINT.stoneDark, 4);
    paintPoly(ctx, [[-34, -2], [-4, -20], [-2, -13], [-30, 4]], PAINT.woodLight, 2);
    paintPoly(ctx, [[4, -19], [34, -4], [30, 3], [2, -12]], PAINT.wood, 2);
  },
  frame(ctx) {
    paintLine(ctx, [[-20, 6], [-16, -30]], PAINT.bark, 5);
    paintLine(ctx, [[20, 2], [10, -26]], PAINT.bark, 5);
    paintLine(ctx, [[-18, -28], [14, -25]], PAINT.barkLight, 4);
    for (const x of [-10, -2, 6]) paintLine(ctx, [[x, -27], [x + 3, -6]], PAINT.sand, 2);
  },
  sled(ctx) {
    for (const y of [2, 14]) paintLine(ctx, [[-60, y], [-20, y - 2]], PAINT.furrow, 4);
    paintLine(ctx, [[-20, 0], [4, -2], [12, -14]], PAINT.bark, 6);
    paintBox(ctx, 6, -2, 24, 10, 5, PAINT.wood);
    paintBox(ctx, 12, -12, 22, 9, 5, PAINT.woodLight);
  },
  post(ctx) {
    paintLine(ctx, [[0, 4], [-4, -36]], PAINT.bark, 5);
    paintLine(ctx, [[-18, -24], [12, -28]], PAINT.barkLight, 4);
    paintOval(ctx, -5, -40, 9, 9, PAINT.wheat);
    paintBox(ctx, -14, -48, 18, 6, 3, PAINT.bark);
  },
  stones(ctx) {
    for (const [x, y, r] of [[-18, 0, 13], [2, -4, 16], [20, 2, 11]]) paintOval(ctx, x, y - r / 2, r, r * 0.8, PAINT.stone);
    paintOval(ctx, 1, -10, 8, 7, PAINT.shadow);
    paintOval(ctx, 1, -7, 5, 3, PAINT.ore);
  },
};

function paintOutlands(ctx, world, view) {
  for (const [id, { camp, shortcut }] of Object.entries(OUTLANDS)) {
    if (camp.x > view.left - 400 && camp.x < view.right + 400) {
      paintSite(ctx, world, camp);
      paintPlume(ctx, world, camp);
    }
    if (!outlandCrossed(world.hero, id) && !world.hero.title) continue;
    for (const { x, y } of shortcut.ends) {
      paintOval(ctx, x, y * PAINT_SQUASH, FERRY.reach * 0.8, FERRY.reach * 0.5, PAINT.woodLight);
      paintLine(ctx, [[x + 26, y * PAINT_SQUASH], [x + 26, y * PAINT_SQUASH - 46]], PAINT.bark, 6);
      paintText(ctx, shortcut.name, x, y * PAINT_SQUASH + 34, 14, PAINT.bark);
    }
  }
}

function paintPlume(ctx, world, { x, y }) {
  const calm = paintIsCalm() ? 0 : world.time;
  for (let i = 0; i < 14; i++) {
    const age = (calm * 0.05 + i / 14) % 1;
    ctx.globalAlpha = Math.min(age * 8, 1 - age) * 0.7;
    paintOval(ctx, x + Math.sin(age * 9 + i) * 14 + age * 50, y * PAINT_SQUASH - 30 - age * 560, 12 + age * 34, 10 + age * 26, PAINT.stoneDark);
  }
  ctx.globalAlpha = 1;
}

function paintSite(ctx, world, { art, x, y, name }) {
  const at = y * PAINT_SQUASH;
  ctx.save();
  paintShadow(ctx, x, at + 4, 34, 14);
  ctx.translate(x, at);
  SITE_ART[art](ctx);
  ctx.restore();
  if (gap(world.hero, { x, y }) < PAGE_SIGHT.read * 2) paintText(ctx, name, x, at + 34, 14, PAINT.bark);
}
