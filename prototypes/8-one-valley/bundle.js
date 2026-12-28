const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.existsSync(path.join(__dirname, file)) ? fs.readFileSync(path.join(__dirname, file), "utf8") : "";
const page = read("index.html")
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) => `<script>\n${read(file).replaceAll("</script", "<\\/script")}\n</script>`)
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => `<style>\n${read(file)}\n</style>`);
fs.writeFileSync(path.join(__dirname, process.argv[2] ?? "one-valley.html"), page);
