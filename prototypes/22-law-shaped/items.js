// A made item with a law is kept in the pack as "raft@weight:high:0": kind, law, end, maker.
const ITEM_REACHES = { campfire: 100, fishtrap: 75, raft: 8 };
const ITEM = { near: 900, lasts: 0.2 };

const itemKind = (key) => String(key).split("@")[0];
const itemMake = (key) => String(key).split("@")[1] ?? "";
const itemKey = (kind, make) => (make ? `${kind}@${make}` : kind);
const itemTakesLaw = (kind) => Object.hasOwn(ITEM_REACHES, kind);

function itemLaw(make) {
  const [law, end, maker] = String(make ?? "").split(":");
  if (!Object.hasOwn(LAWS, law) || !["low", "high"].includes(end) || !/^\d+$/.test(maker)) return null;
  return { law, end, level: end === "low" ? -1 : 1, word: LAWS[law][end], maker: Number(maker) };
}

function itemIsKnown(key) {
  if (typeof key !== "string") return false;
  const kind = itemKind(key), make = itemMake(key);
  if (!Object.hasOwn(CRAFTS, kind) || !(CRAFTS[kind].makes.thing || CRAFTS[kind].makes.food)) return false;
  return make ? itemTakesLaw(kind) && Boolean(itemLaw(make)) && key === itemKey(kind, make) : key === kind;
}

const itemName = (key) => {
  const name = CRAFTS[itemKind(key)]?.name ?? String(key), law = itemLaw(itemMake(key));
  return law ? `${name} (${law.word})` : name;
};
const itemCount = (kit, kind) => Object.keys(kit ?? {}).filter((key) => itemKind(key) === kind).reduce((sum, key) => sum + craftCount(kit, key), 0);
const itemHeld = (kit, id) => (craftCount(kit, id) ? id : Object.keys(kit ?? {}).find((key) => itemKind(key) === id && craftCount(kit, key)));
const itemIsAnothers = (body, hero) => body.holder !== undefined && hero?.seller !== undefined && body.holder !== hero.seller;

// Nearby items hand their law to themselves and whatever is in reach. A hit's change wins until it wears off.
function itemsGive(world) {
  const items = world.bodies.filter((body) => body.make && !body.gone && itemLaw(body.make) && world.players.some((hero) => gap(hero, body) < ITEM.near));
  if (!items.length) return;
  const others = world.bodies.filter((body) => !body.made && !body.gone && !body.buried && !body.keeper && !body.goods && body.kind !== "shot");
  const given = new Map();
  for (const item of items) {
    const { law, level } = itemLaw(item.make), reach = ITEM_REACHES[item.kind] * item.scale;
    for (const body of [item, ...others.filter((other) => gap(item, other) < item.r + other.r + reach)]) {
      const sums = given.get(body) ?? given.set(body, {}).get(body);
      sums[law] = (sums[law] ?? 0) + level;
    }
  }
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
