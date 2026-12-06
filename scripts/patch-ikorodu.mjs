// Removes "except Ikorodu" from every piece of site wording. Which areas you deliver to is set by the delivery zones in Admin → Delivery.
// It searches all the app, components and lib folders, so it also finds wording you have edited yourself. Safe to re-run.
import fs from "node:fs";
import path from "node:path";

const rules = [
  [/ \(except Ikorodu\)/g, " (including Ikorodu)"],
  [/(,?) except Ikorodu and its local council development areas/g, (_m, comma) => `${comma} including Ikorodu`],
  [/(,?) except Ikorodu/g, (_m, comma) => `${comma} including Ikorodu`],
];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules" && e.name !== ".next") walk(p, out); }
    else if (/\.(tsx?|jsx?)$/.test(e.name)) out.push(p);
  }
  return out;
}

let changedFiles = 0;
for (const f of ["app", "components", "lib"].flatMap((d) => walk(d))) {
  const raw = fs.readFileSync(f, "utf8");
  if (!/except Ikorodu/i.test(raw)) continue;
  let src = raw;
  for (const [re, to] of rules) src = src.replace(re, to);
  if (src !== raw) { fs.writeFileSync(f, src); changedFiles++; console.log(`done ${f}`); }
}

const left = ["app", "components", "lib"].flatMap((d) => walk(d)).filter((f) => /except Ikorodu/i.test(fs.readFileSync(f, "utf8")));
for (const f of left) console.log(`SKIP ${f}: still says "except Ikorodu" in a form I did not expect`);
console.log(left.length ? "\nSend me the SKIP lines." : changedFiles ? "\nAll done." : "\nAll done. (nothing left to change)");
