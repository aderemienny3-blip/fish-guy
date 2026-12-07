// Delivery wording: "across Lagos", with no separate mention of Ikorodu. Which areas you deliver to is set by the delivery zones in Admin → Delivery.
import fs from "node:fs";
import path from "node:path";
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "node_modules" ? [] : walk(path.join(d, e.name))) : /\.(tsx?|md)$/.test(e.name) ? [path.join(d, e.name)] : [])) : []);
const RULES = [
  [/,\s*including Ikorodu/g, ""],
  [/\s*\(including Ikorodu\)/g, ""],
  [/\s+including Ikorodu/g, ""],
];
let changed = 0;
for (const f of ["app", "components", "lib"].flatMap(walk)) {
  const raw = fs.readFileSync(f, "utf8");
  if (!/Ikorodu/i.test(raw)) continue;
  let out = raw;
  for (const [re, to] of RULES) out = out.replace(re, to);
  if (out !== raw) { fs.writeFileSync(f, out); changed++; console.log(`patched  ${f}`); }
}
const left = ["app", "components", "lib"].flatMap(walk).filter((f) => /Ikorodu/i.test(fs.readFileSync(f, "utf8")));
for (const f of left) console.log(`SKIP ${f}: still mentions Ikorodu in a form I did not expect`);
console.log(changed === 0 && left.length === 0 ? "already done" : "\nAll done.");
