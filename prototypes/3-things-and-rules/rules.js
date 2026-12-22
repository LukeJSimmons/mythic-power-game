const RULE_WORK = {
  returns(world, nature) {
    const travellers = nature.travellers(world);
    for (const { mover, stops, ...flight } of travellers) world.fly(mover, stops, { byRule: true, ...flight });
    return travellers.length > 0;
  },

  splits(world, nature, aim) {
    const whole = nature.splittable(world);
    for (const piece of whole) {
      const { into, spread, ...flight } = nature.split;
      for (let i = 0; i < into; i++) {
        const angle = (piece.nextAngle ?? aim.angle + Math.PI / 2) + (i / into) * Math.PI * 2;
        const child = nature.child(world, piece, i);
        child.nextAngle = angle + Math.PI / 2;
        world.fly(child, [insideArena(pointFrom(piece, angle, spread), 14)], { byRule: true, ...flight, landed: () => nature.settle?.(world, child) });
      }
    }
    const alsoWorked = nature.afterSplit?.(world) ?? false;
    return whole.length > 0 || alsoWorked;
  },
};
