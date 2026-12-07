// Fish Guy kit 13: launch check. Safe to run more than once.
import fs from "node:fs";
let failed = false;
const say = (m) => console.log(m);
function edit(file, label, fn) {
  if (!fs.existsSync(file)) { failed = true; return say(`MISSING  ${file}: file not found`); }
  const src = fs.readFileSync(file, "utf8");
  const out = fn(src);
  if (out === "done") return say(`already done  ${file} (${label})`);
  if (out === null) { failed = true; return say(`MISSING  ${file}: ${label}`); }
  fs.writeFileSync(file, out);
  say(`patched  ${file} (${label})`);
}
const addImport = (s, line) => { const i = s.search(/^import /m); return i < 0 ? null : s.slice(0, i) + line + "\n" + s.slice(i); };

edit("prisma/schema.prisma", "scheduler heartbeat field", (s) => {
  const start = s.indexOf("model StoreSettings {");
  if (start < 0) return null;
  const end = s.indexOf("\n}", start);
  if (s.slice(start, end).includes("lastCronAt")) return "done";
  return s.slice(0, end) + "\n  lastCronAt             DateTime? // when the 5-minute scheduler last called the site" + s.slice(end);
});

edit("app/api/cron/tick/route.ts", "record that the scheduler ran", (s) => {
  if (s.includes("lastCronAt")) return "done";
  const a = "  const out: Record<string, unknown> = {};\n";
  if (!s.includes(a)) return null;
  const o = s.replace(a, a + "  try { await db.storeSettings.upsert({ where: { id: 1 }, update: { lastCronAt: new Date() }, create: { id: 1, lastCronAt: new Date() } }); } catch (e) { out.heartbeat = { error: String(e) }; }\n");
  return addImport(o, 'import { db } from "@/lib/db";');
});

edit("app/admin/(panel)/layout.tsx", "menu item", (s) => {
  if (s.includes("/admin/launch")) return "done";
  const m = '  { href: "/admin/orders", label: "Orders", roles: ALL, exact: true },\n';
  if (!s.includes(m)) return null;
  return s.replace(m, '  { href: "/admin/launch", label: "Launch check", roles: MGR },\n' + m);
});

say(failed ? "\nSome steps could not be applied. Send me the MISSING lines." : "\nAll done.");
process.exit(failed ? 1 : 0);
