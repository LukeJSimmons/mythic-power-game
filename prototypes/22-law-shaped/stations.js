const STATION = { work: 3, load: 5 };
// Fittings from saves made before stations became workshops, handed back on load.
const STATION_OLD_FITS = { loom: { item: "reeds", count: 10 }, rack: { item: "cloud-wool", count: 6 }, sawbench: { item: "sky-iron", count: 4 }, kiln: { item: "glow-shard", count: 4 } };
const STATION_MAKES = {};
for (const { near, cost, makes } of Object.values(CRAFTS)) if (makes.goods) (STATION_MAKES[near] ??= {})[Object.keys(cost)[0]] = makes.goods;
const stationHeld = (sources, item) => sources.reduce((sum, goods) => sum + goodsCount(goods, item), 0);

function stationRefines(world, hero, station) {
  const makes = STATION_MAKES[station.kind], sources = craftSources(world, hero);
  const [item] = Object.keys(makes).filter((one) => stationHeld(sources, one)).sort((a, b) => stationHeld(sources, b) - stationHeld(sources, a));
  if (!item) return { why: `No ${Object.keys(makes).join(" or ")} to work` };
  const made = makes[item];
  return {
    name: goodsWords(made), from: item, makes: made,
    finish() {
      const count = Math.min(STATION.load, stationHeld(sources, item));
      goodsSpend(sources, item, count);
      world.give(hero, made, count, `at the ${CRAFTS[station.kind].name.toLowerCase()}`);
    },
  };
}

function stationPops(world, station, makes, from = "") {
  Object.assign(station, { from, making: makes, doneAt: world.time, struckAt: world.time });
  world.mark({ type: "chips", x: station.x, y: station.y, kind: station.kind, life: 0.55 });
  world.mark({ type: "yield", x: station.x, y: station.y, item: makes, text: goodsWords(makes), life: 1.4 });
}

function stationStruck(world, hero, station) {
  if (station.ghost) return world.mark({ type: "word", body: station, text: "Ghostly, so my hit passes through", high: false, life: 1.2 });
  const job = { springstone: channelClears, hoist: hoistMends, windvane: vaneMends, stuckvane: vanePried, den: denHeld, glowlamp: lampMends, hauler: haulerFed }[station.kind](world, hero, station);
  if (job.why) return world.mark({ type: "word", body: station, text: job.why, high: false, life: 1.2 });
  Object.assign(station, { worked: (station.worked ?? 0) + clamp(station.pace, 0.5, 1.5), making: "", struckAt: world.time, doneAt: 0 });
  world.mark({ type: "chips", x: station.x, y: station.y, kind: station.kind, life: 0.55 });
  if (station.worked < STATION.work - 0.01) return;
  station.worked = 0;
  job.finish();
  Object.assign(station, { doneAt: world.time });
  world.mark({ type: "yield", x: station.x, y: station.y, item: "", text: job.name, life: 1.4 });
}

const stationKind = (kind) => craftMade({ workshop: true, ...kind });
Object.assign(THINGS, {
  sawbench: stationKind({ r: 24, hp: 45 }),
  loom: stationKind({ r: 22, hp: 40 }),
  kiln: stationKind({ r: 24, hp: 60 }),
  rack: stationKind({ r: 22, hp: 30 }),
  anvil: stationKind({ r: 20, hp: 60 }),
  glassworks: stationKind({ r: 24, hp: 60 }),
  relicTable: stationKind({ r: 24, hp: 45 }),
});
