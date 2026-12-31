const BAG_MATERIALS = (a, b) => CRAFT_GOODS.indexOf(a.item) - CRAFT_GOODS.indexOf(b.item);
const BAG_SORTS = {
  material: BAG_MATERIALS,
  count: (a, b) => b.count - a.count,
};

function bagList(pack, kit, { sort = "material", recipe = null } = {}) {
  const needs = recipe ? Object.keys(CRAFTS[recipe].cost) : null;
  const goods = goodsKeys(pack)
    .map((item) => ({ item, count: pack[item], type: "goods" }))
    .filter((row) => !needs || needs.includes(row.item))
    .sort(BAG_SORTS[sort]);
  if (recipe) return goods;
  const order = Object.keys(CRAFTS);
  const made = Object.keys(kit ?? {})
    .filter((key) => Object.hasOwn(CRAFTS, itemKind(key)) && craftCount(kit, key))
    .sort((a, b) => order.indexOf(itemKind(a)) - order.indexOf(itemKind(b)) || a.localeCompare(b))
    .map((key) => ({ item: key, count: kit[key], type: CRAFTS[itemKind(key)].makes.thing ? "thing" : CRAFTS[itemKind(key)].makes.gear ? "gear" : "food" }));
  return [...goods, ...(sort === "count" ? made.sort(BAG_SORTS.count) : made)];
}

const BAG_GROUPS = { goods: "Resources", gear: "Gear", thing: "Placeable", food: "Food" };
const bagGroup = ({ type }) => (type === "look" ? "gear" : type);
const bagGroups = (rows, only = "all") => Object.keys(BAG_GROUPS)
  .filter((kind) => only === "all" || only === kind)
  .map((kind) => ({ kind, label: BAG_GROUPS[kind], rows: rows.filter((row) => bagGroup(row) === kind) }))
  .filter((group) => group.rows.length);

// One tile for each kind of item, however many laws it comes in.
function bagStack(rows) {
  const stacks = new Map();
  for (const row of rows) {
    const id = row.type === "goods" ? row.item : String(row.item).split("@")[0];
    const stack = stacks.get(id) ?? stacks.set(id, { ...row, item: id, count: 0, variants: [] }).get(id);
    stack.count += row.count;
    stack.variants.push({ item: row.item, count: row.count });
  }
  return [...stacks.values()];
}

const bagPinned = (id) => (Object.hasOwn(CRAFTS, id ?? "") ? id : null);
const bagPin = (pinned, id) => (pinned === id ? null : bagPinned(id));
const bagRepeat = (last, kit) => (last && itemHeld(kit, last) ? last : null);

function bagArrange(items, order, keepsAll = false) {
  const known = keepsAll ? order : order.filter((item) => items.includes(item));
  return [...known, ...items.filter((item) => !order.includes(item))];
}

function bagMove(order, from, to) {
  const at = order.indexOf(to);
  if (at < 0 || !order.includes(from)) return order;
  const moved = order.filter((item) => item !== from);
  moved.splice(at, 0, from);
  return moved;
}
