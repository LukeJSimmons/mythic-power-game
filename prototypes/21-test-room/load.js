const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

for (const file of ["random.js", "laws.js", "shapes.js", "reactions.js", "movements.js", "world.js", "items.js"])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, file), "utf8"), file);
