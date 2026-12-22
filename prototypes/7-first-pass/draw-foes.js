Object.assign(COLORS, { shield: "#5f7f9c", hurler: "#a3683a", drummer: "#c2458f", burrower: "#8a6d4b", digger: "#6b5140", giant: "#74808c" });

function drawWarn(ctx, { x, y, r, from, at }, time) {
  oval(ctx, x, y, r, "#ff6b5718", "#ff6b57", 3);
  oval(ctx, x, y, r * clamp((time - from) / (at - from), 0, 1), "#ff6b5738");
}

function drawBeneath(ctx, world) {
  for (const { x, y, r } of world.place.thin ?? []) {
    oval(ctx, x, y, r, "#2b3633", "#c9d6d2", 2);
    for (const turn of [0.3, 1.6, 2.9, 4.3, 5.4]) line(ctx, "#c9d6d2", 2, [x, y * TILT], [x + Math.cos(turn) * r * 0.85, (y + Math.sin(turn) * r * 0.85) * TILT]);
  }
  for (const body of world.bodies) {
    if (body.mood === "drum") oval(ctx, body.x, body.y, body.beat * (0.9 + 0.1 * Math.abs(Math.sin(world.time * 6))), "#c2458f10", "#c2458f80", 2);
    if (body.turned) continue;
    for (const warn of body.warns ?? []) if (warn.r) drawWarn(ctx, warn, world.time);
  }
  for (const hero of world.players) if (hero.down && !hero.out) drawDowned(ctx, hero, world.time);
  for (const mark of world.marks) if (mark.type === "together") {
    const age = (world.time - mark.born) / mark.life;
    ctx.globalAlpha = 1 - age;
    for (const wide of [1, 0.7]) oval(ctx, mark.x, mark.y, mark.r * wide * (0.3 + 0.7 * Math.sqrt(age)), "#ffe14d30", "#ffe14d", 6);
    ctx.globalAlpha = 1;
  }
}

function drawDowned(ctx, hero, time) {
  oval(ctx, hero.x, hero.y, HELP.reach, hero.helped > 0 ? "#9be28f26" : "#ffc58a14", hero.helped > 0 ? "#9be28f" : "#ffc58a", 2);
  const share = clamp((hero.losesAt - time) / RESCUE.lasts, 0, 1);
  ctx.beginPath();
  ctx.ellipse(hero.x, hero.y * TILT, HELP.reach, HELP.reach * TILT, 0, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = share < 0.35 ? "#ff6b57" : "#ffc58a";
  ctx.stroke();
}

function drawMound(ctx, body) {
  oval(ctx, body.x, body.y, body.r * 1.25, "#7a654b", "#14171c", 2.5);
  oval(ctx, body.x + body.r * 0.2, body.y - body.r * 0.35, body.r * 0.7, "#9b8361");
}

function drawExtras(ctx, body) {
  if (body.kind === "shield" && body.mood !== "open") {
    const at = (turn) => [body.x + Math.cos(body.facing + turn) * (body.r + 9), middle(body) + Math.sin(body.facing + turn) * (body.r + 9) * TILT];
    for (const [width, color] of [[10, "#14171c"], [6, "#dfe8ef"]]) {
      ctx.beginPath();
      for (let turn = -SHIELD.arc; turn <= SHIELD.arc; turn += 0.2) ctx.lineTo(...at(turn));
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  }
  if (body.drummed) label(ctx, "»", body.x + body.r + 6, middle(body), "#ff8fd0", 20);
}
