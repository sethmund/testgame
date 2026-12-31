// The rules on their own, with no page and no map, for the scripted players.
const fs = require("node:fs"),
  path = require("node:path"),
  dir = path.join(__dirname, "../src/sim"),
  mod = { exports: {} };
new Function("module", fs.readdirSync(dir).sort().map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n"))(mod);
module.exports = mod.exports;
