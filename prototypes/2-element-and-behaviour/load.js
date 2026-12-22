const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

for (const file of ["random.js", "powers.js", "elements.js", "behaviours.js", "world.js", "bots.js"])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"), file);
