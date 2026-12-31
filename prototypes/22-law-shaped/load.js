const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

for (const file of ["random.js", "laws.js", "bends.js", "shapes.js", "reactions.js", "movements.js", "powers.js", "training.js", "world.js", "map.js", "goods.js", "things.js", "crafts.js", "stations.js", "regions.js", "gifts.js", "workshops.js", "trade.js", "items.js", "upgrades.js", "building.js", "keys.js", "handy.js", "food.js", "looks.js", "bag.js", "foes.js", "growth.js", "skills.js", "valley.js"])
  if (fs.existsSync(path.join(__dirname, file))) vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"), file);
globalThis.teachAll = (hero) => vm.runInThisContext("Object.keys(CRAFTS)").forEach((id) => ((hero.firsts ??= {})[`read ${id}`] = true));
