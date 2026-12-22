const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

for (const file of ["random.js", "laws.js", "bends.js", "shapes.js", "reactions.js", "movements.js", "powers.js", "training.js", "world.js", "growth.js", "places.js", "rocks.js", "coop.js", "choices.js", "foes.js", "bosses.js", "ram.js", "digger.js", "giant.js", "trip.js", "bot.js", "room.js", "wire.js"])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"), file);
