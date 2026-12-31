// A made item with a law is kept in the pack as "raft@weight:high:0": kind, law, end, maker.
const ITEM_REACHES = { campfire: 100, fishtrap: 75, raft: 8, fence: 8, planks: 0, lantern: 100 };
const ITEM = { near: 900, lasts: 0.2 };

const itemKind = (key) => String(key).split("@")[0];
const itemMake = (key) => String(key).split("@")[1] ?? "";
const itemKey = (kind, make) => (make ? `${kind}@${make}` : kind);
const itemTakesLaw = (kind) => Object.hasOwn(ITEM_REACHES, kind);

// A combined item holds two people's laws, joined by "+", the latest maker's first.
function itemLaws(make) {
  const laws = String(make ?? "").split("+").map((part) => {
    const [law, end, maker] = part.split(":");
    if (!Object.hasOwn(LAWS, law) || !["low", "high"].includes(end) || !/^\d+$/.test(maker)) return null;
    return { law, end, level: end === "low" ? -1 : 1, word: LAWS[law][end], maker: Number(maker) };
  });
  const [one, two] = laws;
  const isClash = two && (one?.maker === two.maker || (one?.law === two.law && one.end !== two.end));
  return laws.length > 2 || laws.includes(null) || isClash ? [] : laws;
}

const itemLaw = (make) => itemLaws(make)[0] ?? null;
const itemWords = (make, between = " + ") => itemLaws(make).map(({ word }) => word).join(between);

function itemJoin(make, way, hero) {
  if (!["low", "high"].includes(way) || !hero.power?.lawId || itemLaws(make).length > 1) return { make };
  const me = hero.seller ?? 0, others = itemLaws(make).filter(({ maker }) => maker !== me);
  if (others[0]?.law === hero.power.lawId && others[0].end !== way) return { why: "Opposite laws won't join" };
  return { make: [`${hero.power.lawId}:${way}:${me}`, ...others.map(({ law, end, maker }) => `${law}:${end}:${maker}`)].join("+") };
}

function itemIsKnown(key) {
  if (typeof key !== "string") return false;
  const kind = itemKind(key), make = itemMake(key);
  if (!Object.hasOwn(CRAFTS, kind) || !(CRAFTS[kind].makes.thing || CRAFTS[kind].makes.food || CRAFTS[kind].makes.gear)) return false;
  return make ? itemTakesLaw(kind) && Boolean(itemLaw(make)) && key === itemKey(kind, make) : key === kind;
}

const itemName = (key) => {
  const name = CRAFTS[itemKind(key)]?.name ?? String(key), words = itemWords(itemMake(key), ", ");
  return words ? `${name} (${words})` : name;
};
const itemCount = (kit, kind) => Object.keys(kit ?? {}).filter((key) => itemKind(key) === kind).reduce((sum, key) => sum + craftCount(kit, key), 0);
const itemHeld = (kit, id) => (craftCount(kit, id) ? id : Object.keys(kit ?? {}).find((key) => itemKind(key) === id && craftCount(kit, key)));
const itemIsAnothers = (body, hero) => body.holder !== undefined && hero?.seller !== undefined && body.holder !== hero.seller;

const ITEM_STRENGTHS = { forge: 2, crucible: 2 };
const ITEM_WAKE = 30;

const itemAround = (item, other) => gap(item, other) < item.r + other.r + ITEM_REACHES[item.kind] * item.scale;
const ITEM_COVERS = {
  planks: (item, other) => !item.raised && other.z < 40 && gap(item, other) < item.r,
};

function itemLent(make, until) {
  const [{ law, level }, two] = itemLaws(make);
  return { law, level, until, ...(two && { also: { law: two.law, level: two.level } }) };
}

const itemDot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const itemShape = (d) => `<path d="${d}"/>`;
const itemLine = (d, width = 5) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Each law's two ends as SVG, drawn after the marks the world uses.
const ITEM_ICONS = {
  speed: { low: itemShape("M26 14h28L26 46h28z"), high: itemLine("M18 18h38M28 30h34M16 42h30") },
  pull: { low: itemShape("M40 8l8 11H32zM40 54l-8-11h16zM14 31l11-8v16zM66 31l-11 8V23z"), high: itemShape("M40 23l-8-12h16zM40 39l8 12H32zM32 31l-12 8V23zM48 31l12-8v16z") },
  bounce: { low: itemLine("M40 20C36 8 18 12 18 40M40 20c4-13 24-8 22 20") + itemDot(18, 46, 5) + itemDot(62, 46, 5), high: itemLine("M26 48l28-7-28-9 28-9-28-9") },
  solidity: { low: `<g opacity=".55">${itemDot(30, 27, 11)}${itemDot(48, 31, 13)}${itemDot(34, 41, 10)}</g>`, high: itemShape("M14 26l12-12h28l12 12-12 12H26zM14 31l12 12h28l12-12v10L54 53H26L14 41z") },
  grip: { low: `<ellipse cx="40" cy="31" rx="28" ry="15"/><path d="M24 30l14-6M36 38l14-6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`, high: itemShape("M14 14q0-6 8-6h36q8 0 8 6v6q-5 0-6 7t-6 0-7-3-5 12-7-4-4-8-7 2-5-5-5-1z") + itemDot(40, 48, 6) },
  loudness: { low: itemLine("M22 22a13 13 0 0 1 0 20M32 14a24 24 0 0 1 0 36M48 24l14 14M62 24L48 38", 4), high: itemLine("M30 20a15 15 0 0 0 0 24M21 13a26 26 0 0 0 0 38M50 20a15 15 0 0 1 0 24M59 13a26 26 0 0 1 0 38", 4) + itemDot(40, 32, 4) },
  sharpness: { low: itemDot(40, 31, 12) + itemDot(40, 11, 6) + itemDot(40, 51, 6) + itemDot(20, 31, 6) + itemDot(60, 31, 6), high: itemShape("M40 6l6 16 16-8-8 16 14 6-15 4 7 16-15-10-8 14-3-17-18 3 14-11-13-13 18 3z") },
  weight: { low: itemDot(40, 22, 11) + itemLine("M28 42h24M34 50h12", 3), high: itemShape("M29 24h22l9 24H20z") + itemLine("M34 23q0-11 6-11t6 11", 4) },
  size: { low: itemDot(40, 31, 6), high: itemDot(40, 31, 19) },
  height: { low: itemShape("M14 36h52v12H14z"), high: itemShape("M33 10h14v42H33z") },
};

// Nearby items hand their law to themselves and whatever is in reach. A hit's change wins until it wears off.
function itemsGive(world) {
  const items = world.bodies.filter((body) => body.make && !body.gone && itemLaw(body.make) && world.players.some((hero) => gap(hero, body) < ITEM.near));
  const wakes = (world.wakes ?? []).filter((wake) => wake.law && wake.until > world.time && world.players.some((hero) => gap(hero, wake) < ITEM.near));
  const carrying = [...world.players.filter((hero) => !hero.down), ...(world.lofted ?? []).filter((body) => !body.gone)].filter((body) => body.lawCarried?.until > world.time);
  const fed = world.players.filter((hero) => !hero.down && hero.ate?.until > world.time);
  items.push(...world.players.map(itemCarried).filter((one) => one?.make), ...world.players.flatMap(keysGear));
  if (!items.length && !wakes.length && !carrying.length && !fed.length) return;
  const others = world.bodies.filter((body) => !body.made && !body.gone && !body.buried && !body.keeper && !body.goods && body.kind !== "shot");
  const given = new Map();
  const sumsOf = (body) => given.get(body) ?? given.set(body, {}).get(body);
  for (const item of items) {
    const laws = itemLaws(item.make), covers = ITEM_COVERS[item.kind] ?? itemAround;
    for (const body of [...(item.isCarried ? [] : [item]), ...others.filter((other) => covers(item, other))]) {
      const sums = sumsOf(body);
      for (const { law, level } of laws) sums[law] = (sums[law] ?? 0) + level * (body === item ? 1 : ITEM_STRENGTHS[item.kind] ?? 1);
      if (item.kind === "fedLantern") keysFeeds(world, item.hero, body);
      if (item.kind === "greatBeacon" && body.kind === "hero") body.lawCarried = itemLent(item.make, world.time + UPGRADE_CARRY);
    }
  }
  if (wakes.length)
    for (const body of others) {
      const wake = wakes.find((one) => Math.abs(one.x - body.x) < body.r + ITEM_WAKE && gap(one, body) < body.r + ITEM_WAKE);
      if (wake) for (const one of [wake, wake.also]) if (one) sumsOf(body)[one.law] ||= one.level;
    }
  for (const hero of fed) sumsOf(hero)[hero.ate.law] ||= hero.ate.level;
  for (const hero of carrying) for (const one of [hero.lawCarried, hero.lawCarried.also]) if (one) sumsOf(hero)[one.law] ||= one.level;
  world.giving = true;
  for (const [body, sums] of given)
    for (const [law, sum] of Object.entries(sums)) {
      const dial = body.dials[law];
      if (!sum || (dial && !dial.given && dial.target && dial.until > world.time)) continue;
      world.change(body, law, clamp(sum, -LIMIT, LIMIT), ITEM.lasts, true);
      // A ghostly thing's time can't normally be extended; an item's own law has to hold.
      if (body.make && body.dials[law]) body.dials[law].until = world.time + ITEM.lasts;
    }
  world.giving = false;
}
