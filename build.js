// Joins src/ into what the page loads: index.html and engine.js. No dependencies.
// The files in src/sim and src/ui are joined in the order of their numbers, into one script.
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm"),
  { createHash } = require("node:crypto");

process.chdir(__dirname);
const read = (f) => fs.readFileSync(f, "utf8"),
  join = (dir) =>
    fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".js"))
      .sort()
      .map((f) => `/* ${path.basename(dir)}/${f} */\n${read(path.join(dir, f)).trim()}\n`)
      .join("\n");

const raw = `${join("src/sim")}\n${join("src/ui")}`,
  style = read("src/style.css").trim(),
  shell = read("src/page.html"),
  engine = read("src/map/engine.js"),
  hash = createHash("sha1").update(raw + style + shell + engine);
for (const f of fs.readdirSync("map").sort()) hash.update(fs.readFileSync(path.join("map", f)));
// a short number that changes whenever the game does
const id = hash.digest("hex").slice(0, 7),
  stamp = (s, what) => {
    if (!s.includes("0000000")) throw new Error(`nowhere to put the version number in ${what}`);
    return s.replaceAll("0000000", id);
  },
  js = stamp(raw, "src/ui");
new vm.Script(js, { filename: "index.html" }); // catches a name used twice. It only reads the code, it does not run it
if (js.includes("</script")) throw new Error("a closing script tag inside the code would end the page early");
fs.writeFileSync("index.html", stamp(shell, "src/page.html").replace("/*STYLE*/", () => style).replace("/*GAME*/", () => js.trimEnd()));
fs.writeFileSync("engine.js", stamp(engine, "src/map/engine.js"));
fs.writeFileSync("version.txt", id + "\n");
console.log(`version ${id}`);
