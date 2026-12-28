// Joins src/ into one playable file: index.html. No dependencies.
// Works because every top-level name in src/ is unique. It stops and says so if one is not.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const order = [];
const seen = new Set();
const names = new Map();

function visit(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const code = fs.readFileSync(file, "utf8");
  for (const m of code.matchAll(/^import [^;]*? from "([^"]+)";$/gm)) visit(path.join(path.dirname(file), m[1]));
  for (const m of code.matchAll(/^(?:export )?(?:const|let|function) ([\w$]+)/gm)) {
    if (names.has(m[1])) throw new Error(`"${m[1]}" is in both ${names.get(m[1])} and ${file}. Rename one.`);
    names.set(m[1], file);
  }
  const body = code
    .replace(/^import [^;]*? from "[^"]+";\n/gm, "")
    .replace(/^export (?=const|let|function)/gm, "");
  order.push(`/* ${path.relative("src", file)} */\n${body.trim()}`);
}

process.chdir(import.meta.dirname);
visit("src/ui/main.js");
const raw = order.join("\n\n"),
  // a short number that changes whenever the game does
  id = createHash("sha1")
    .update(raw + fs.readFileSync("src/style.css", "utf8") + fs.readFileSync("src/page.html", "utf8"))
    .digest("hex")
    .slice(0, 7),
  js = raw.replace('BUILD = "0000000"', `BUILD = "${id}"`);
if (js === raw) throw new Error("nowhere to put the version number");
// catches a name used twice that the check above could not see. It only reads the code, it does not run it
new vm.Script(`{\n${js}\n}`, { filename: "index.html" });
if (js.includes("</script")) throw new Error("a closing script tag inside the code would end the page early");
const page = fs
  .readFileSync("src/page.html", "utf8")
  .replace("/*STYLE*/", () => fs.readFileSync("src/style.css", "utf8").trim())
  .replace("/*GAME*/", () => `{\n${js}\n}`);
fs.writeFileSync("index.html", page);
fs.writeFileSync("version.txt", id + "\n");
console.log(`index.html, version ${id}: ${order.length} modules, ${Math.round(page.length / 1024)} KB`);
