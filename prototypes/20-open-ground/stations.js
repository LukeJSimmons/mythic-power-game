const STATION = { work: 3, load: 5, most: 12, reeds: 10, reeded: 1.6 };
// "reeded" marks any fitted station, so saves made before the other fittings still load.
const STATION_FITS = {
  loom: { item: "reeds", count: STATION.reeds, name: "Reeds threaded in" },
  rack: { item: "cloud-wool", count: 6, name: "Cloud wool hung in" },
  sawbench: { item: "sky-iron", count: 4, name: "Sky iron fitted" },
  kiln: { item: "glow-shard", count: 4, name: "Glowstone set in" },
  joiner: { item: "relics", count: 3, name: "Relics set in" },
};
const STATION_MAKES = { sawbench: { wood: "planks" }, loom: { wood: "cloth" }, kiln: { stone: "brick" }, rack: { fish: "dried-fish", food: "dried-food" } };
const JOINER_AT = { x: 2750, y: 5950 };

const stationLoad = (station) => clamp(Math.round(STATION.load * craftBulk(station) ** 1.5 * (station.reeded ? STATION.reeded : 1)), 1, STATION.most);
const STATION_JOINS = 3;
const stationHeld = (sources, item) => sources.reduce((sum, goods) => sum + goodsCount(goods, item), 0);

function stationFits(world, hero, station) {
  const sources = craftSources(world, hero), { item, count, name } = STATION_FITS[station.kind];
  if (stationHeld(sources, item) < count) return { why: `I need ${count} ${goodsWords(item)}` };
  return {
    name,
    finish() {
      goodsSpend(sources, item, count);
      station.reeded = true;
    },
  };
}

function stationRefines(world, hero, station) {
  const makes = STATION_MAKES[station.kind], sources = craftSources(world, hero);
  const fitting = [...new Set(sources.flatMap(goodsKeys))].filter((item) => Object.hasOwn(makes, goodsMaterial(item)));
  const chosen = [...(hero.loading ?? [])].reverse().find((item) => fitting.includes(item));
  const item = chosen ?? fitting.sort((a, b) => Number(Boolean(goodsMark(b))) - Number(Boolean(goodsMark(a))) || stationHeld(sources, b) - stationHeld(sources, a))[0];
  if (!item) return { why: `No ${Object.keys(makes).join(" or ")} to work` };
  const made = goodsKey(goodsStamp(item), makes[goodsMaterial(item)]);
  return {
    name: goodsName(made), from: item, makes: made,
    finish() {
      const count = Math.min(stationLoad(station), stationHeld(sources, item));
      goodsSpend(sources, item, count);
      world.give(hero, made, count, `at the ${CRAFTS[station.kind].name.toLowerCase()}`);
    },
  };
}

function stationJoinable(a, b) {
  const [one, other] = [...goodsMarks(a), ...goodsMarks(b)];
  return goodsMaterial(a) === goodsMaterial(b) && goodsMarks(a).length === 1 && goodsMarks(b).length === 1 && markLaw(one) !== markLaw(other);
}

function stationJoins(world, hero, station) {
  const sources = craftSources(world, hero), [a, b] = (hero.loading ?? []).filter((item) => stationHeld(sources, item) > 0);
  if (!b) return { why: "Two marked materials need choosing" };
  if (!stationJoinable(a, b)) return { why: goodsMaterial(a) !== goodsMaterial(b) ? "These are different materials" : "These can't be joined" };
  const grade = Math.min(goodsGrade(a), goodsGrade(b));
  const made = goodsKey(`${goodsMark(a)}+${goodsMark(b)}${grade > 1 ? `:${grade}` : ""}`, goodsMaterial(a));
  return {
    name: goodsName(made), from: a, makes: made,
    finish() {
      const count = Math.max(1, Math.min(station.reeded ? STATION_JOINS : 1, stationHeld(sources, a), stationHeld(sources, b)));
      for (const item of [a, b]) goodsSpend(sources, item, count);
      world.give(hero, made, count, "at the joining table");
    },
  };
}

function stationPops(world, station, { name, makes = "" }) {
  Object.assign(station, { making: makes, doneAt: world.time, struckAt: world.time });
  world.mark({ type: "yield", x: station.x, y: station.y, item: makes, text: name, life: 1.4 });
}

function stationStruck(world, hero, station) {
  if (station.ghost) return world.mark({ type: "word", body: station, text: "Ghostly, so my hit passes through", high: false, life: 1.2 });
  const fit = !station.reeded && STATION_FITS[station.kind]?.item;
  const isFitting = fit && hero.loading?.includes(fit) && stationHeld(craftSources(world, hero), fit) > 0;
  const own = { joiner: stationJoins, springstone: channelClears, hoist: hoistMends, windvane: vaneMends, stuckvane: vanePried, den: denHeld, glowlamp: lampMends, hauler: haulerFed }[station.kind];
  const job = (isFitting ? stationFits : own ?? stationRefines)(world, hero, station);
  if (job.why) return world.mark({ type: "word", body: station, text: job.why, high: false, life: 1.2 });
  Object.assign(station, { worked: (station.worked ?? 0) + clamp(station.pace, 0.5, 1.5), from: job.from ?? "", making: job.makes ?? "", struckAt: world.time, doneAt: 0 });
  world.mark({ type: "chips", x: station.x, y: station.y, kind: station.kind, life: 0.55 });
  if (station.worked < STATION.work - 0.01) return;
  station.worked = 0;
  job.finish();
  stationPops(world, station, job);
  if (Object.hasOwn(STATION_MAKES, station.kind) && !isFitting) channelFloats(world, hero, station);
}

const stationKind = (kind) => craftMade({ station: true, ...kind });
Object.assign(THINGS, {
  sawbench: stationKind({ r: 24, hp: 45 }),
  loom: stationKind({ r: 22, hp: 40 }),
  kiln: stationKind({ r: 24, hp: 60 }),
  rack: stationKind({ r: 22, hp: 30 }),
  joiner: craftMade({ r: 28, hp: 60 }),
});
