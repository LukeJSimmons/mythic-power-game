const MARK_GROUPS = {
  airy: ["light", "bouncy", "ghostly", "quiet", "tiny"],
  sturdy: ["heavy", "immovable", "huge", "tall", "limp"],
  clinging: ["sticky", "pulling", "sharp", "slow", "flat"],
  swift: ["slippery", "fast", "repelling", "blunt", "loud"],
};
const MARKS = Object.values(MARK_GROUPS).flat();
const MARKABLE = ["wood", "food", "fish", "stone"];

const goodsMaterial = (item) => item.slice(item.lastIndexOf(" ") + 1);
const goodsMark = (item) => item.slice(0, Math.max(0, item.lastIndexOf(" ")));
const goodsKey = (mark, material) => (mark && MARKABLE.includes(material) ? `${mark} ${material}` : material);
const goodsIsKnown = (item) => typeof item === "string" && CRAFT_GOODS.includes(goodsMaterial(item)) && (!item.includes(" ") || (MARKS.includes(goodsMark(item)) && MARKABLE.includes(goodsMaterial(item))));
const goodsKeys = (goods) => Object.keys(goods ?? {}).filter((item) => goodsIsKnown(item) && Number.isFinite(goods[item]) && goods[item] > 0);
const goodsCount = (goods, item) => (goods && Object.hasOwn(goods, item) && Number.isFinite(goods[item]) ? Math.max(0, goods[item]) : 0);
const goodsLaw = (item) => Object.keys(LAWS).find((law) => [LAWS[law].low, LAWS[law].high].includes(goodsMark(item)));

function goodsFits(item, need) {
  const group = goodsMark(need);
  return goodsMaterial(item) === goodsMaterial(need) && (!group || Boolean(MARK_GROUPS[group]?.includes(goodsMark(item))));
}

function stampOf(body) {
  let stamp = "", most = CHANGED;
  for (const [law, { target }] of Object.entries(body.dials ?? {})) {
    if (Math.abs(target) <= most) continue;
    most = Math.abs(target);
    stamp = LAWS[law][target < 0 ? "low" : "high"];
  }
  return stamp;
}

function goodsAdd(goods, item, count) {
  const left = goodsCount(goods, item) + count;
  if (left > 0) goods[item] = left;
  else delete goods[item];
}

function goodsSpend(sources, item, count) {
  for (const goods of sources) {
    const used = Math.min(count, goodsCount(goods, item));
    if (used) goodsAdd(goods, item, -used);
    count -= used;
  }
}

// A marked slot is filled by one mark alone, and two marked slots by marks from two different laws.
function goodsPlan(sources, cost) {
  const total = (item) => sources.reduce((sum, goods) => sum + goodsCount(goods, item), 0);
  const held = [...new Set(sources.flatMap(goodsKeys))];
  const take = [], lacks = {}, slots = [];
  for (const [need, count] of Object.entries(cost)) {
    const fits = held.filter((item) => goodsFits(item, need)).sort((a, b) => Number(a.includes(" ")) - Number(b.includes(" ")) || total(a) - total(b));
    if (goodsMark(need)) {
      const enough = fits.filter((item) => total(item) >= count);
      if (!enough.length) lacks[need] = count - Math.max(0, ...fits.map(total));
      slots.push({ count, enough });
      continue;
    }
    let left = count;
    for (const item of fits) {
      const used = Math.min(left, total(item));
      if (used) take.push([item, used]);
      left -= used;
    }
    if (left) lacks[need] = left;
  }
  let isAlike = false;
  if (slots.length && slots.every(({ enough }) => enough.length)) {
    const pick = (i, laws) => {
      if (i === slots.length) return [];
      for (const item of slots[i].enough) {
        if (laws.includes(goodsLaw(item))) continue;
        const rest = pick(i + 1, [...laws, goodsLaw(item)]);
        if (rest) return [[item, slots[i].count], ...rest];
      }
      return null;
    };
    const picked = pick(0, []);
    if (picked) take.push(...picked);
    else isAlike = true;
  }
  return { take, lacks, isAlike, ok: !isAlike && !Object.keys(lacks).length };
}

const MARK_SOURCES = new Set(["tree", "log", "crop", "fish", "boulder"]);
const markShown = (body) => (MARK_SOURCES.has(body.kind) && !body.gone ? stampOf(body) || (body.kind === "log" && body.stamp) || "" : "");
const markGroup = (mark) => Object.keys(MARK_GROUPS).find((group) => MARK_GROUPS[group].includes(mark));

const MARK_AIM = 50;

function markAimed(bodies, point) {
  let best = null, least = Infinity;
  for (const body of bodies) {
    if (body.house || !markShown(body)) continue;
    const away = Math.hypot(body.x - point.x, body.y - point.y);
    if (away < least && away <= MARK_AIM + (body.r ?? 0)) [best, least] = [body, away];
  }
  return best;
}

const markSaysAlready = ({ body, text }) => Boolean(body && MARK_SOURCES.has(body.kind) && MARKS.includes(text));
