const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");
const scripts = [...read("index.html").matchAll(/<script src="([^"]+)">/g)].map(([, name]) => name);

test("no two page scripts declare the same name", () => {
  assert.doesNotThrow(() => new vm.Script(scripts.map(read).join("\n")));
});

test("every element the page looks up exists", () => {
  const ids = new Set([...read("index.html").matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id));
  for (const name of scripts) for (const [, id] of read(name).matchAll(/\bfind\("([^"]+)"\)/g)) assert.ok(ids.has(id), `${name} looks for #${id}`);
});

test("the server loads every rule file the page does", () => {
  const loaded = read("load.js");
  for (const name of scripts.slice(0, scripts.indexOf("wire.js") + 1)) assert.ok(loaded.includes(`"${name}"`), name);
});
