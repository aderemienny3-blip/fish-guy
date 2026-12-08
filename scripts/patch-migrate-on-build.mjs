// Makes every deploy apply database changes before the new site goes live, so the site can never run
// ahead of its database again. If a migration fails, the deploy fails and the old site stays up.
import fs from "node:fs";
const f = "package.json";
if (!fs.existsSync(f)) { console.log("MISSING  package.json not found. Run this from the project folder."); process.exit(1); }
const pkg = JSON.parse(fs.readFileSync(f, "utf8"));
const build = pkg.scripts?.build;
if (!build) { console.log("MISSING  no build script in package.json"); process.exit(1); }
if (/prisma migrate deploy/.test(build)) { console.log("already done  package.json (build script)"); process.exit(0); }
pkg.scripts.build = `prisma migrate deploy && ${build}`;
fs.writeFileSync(f, JSON.stringify(pkg, null, 2) + "\n");
console.log(`patched  package.json: "build": "${pkg.scripts.build}"\n\nAll done.`);
