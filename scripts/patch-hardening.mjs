// Hardening kit: security headers, rate limits, admin two-step sign-in, 404 and error pages.
// Safe to re-run. Needs a database migration afterwards. Install the artist-tools zip first.
import fs from "node:fs";
for (const f of ["lib/audit.ts", "lib/notify.ts", "components/admin/ui.tsx", "app/(site)/sync/actions.ts"]) {
  if (!fs.existsSync(f)) { console.log(`Stop: ${f} is missing. Install the earlier zips first (including artist-tools), then run this again.`); process.exit(1); }
}
let problems = 0;
function patch(file, steps) {
  if (!fs.existsSync(file)) { console.log(`SKIP ${file} (not found)`); problems++; return; }
  const raw = fs.readFileSync(file, "utf8");
  const crlf = raw.includes("\r\n");
  let src = raw.replace(/\r\n/g, "\n");
  let changed = false;
  for (const { label, done, from, to } of steps) {
    if (src.includes(done)) { console.log(`ok   ${file}: ${label} (already done)`); continue; }
    if (!src.includes(from)) { console.log(`SKIP ${file}: ${label} (anchor not found)`); problems++; continue; }
    src = src.replace(from, () => to); changed = true; console.log(`done ${file}: ${label}`);
  }
  if (changed) fs.writeFileSync(file, crlf ? src.replace(/\n/g, "\r\n") : src);
}
const imp = "import { allow } from \"@/lib/rate-limit\";\n";

patch("prisma/schema.prisma", [
  { label: "admin two-step fields", done: "  totpSecret", from: "  lockedUntil  DateTime?\n  lastLoginAt  DateTime?\n", to: "  lockedUntil  DateTime?\n  lastLoginAt  DateTime?\n  totpSecret   String?\n  totpEnabledAt DateTime?\n  totpLastStep Int?\n" },
  { label: "rate limit table", done: "model RateHit {", from: "model FunnelEvent {", to: "model RateHit {\n  id        String   @id @default(cuid())\n  key       String\n  createdAt DateTime @default(now())\n\n  @@index([key, createdAt])\n  @@index([createdAt])\n}\n\nmodel FunnelEvent {" },
]);

patch("app/api/checkout/route.ts", [
  { label: "import", done: imp, from: 'import { creditBalance, findCode, getReferralSettings } from "@/lib/referrals";\n', to: 'import { creditBalance, findCode, getReferralSettings } from "@/lib/referrals";\n' + imp },
  { label: "limit", done: 'allow("checkout"', from: "export async function POST(req: Request) {\n  const parsed = Body.safeParse(", to: 'export async function POST(req: Request) {\n  if (!(await allow("checkout", 30, 3600))) return NextResponse.json({ error: "Too many orders from this connection. Please wait a little and try again." }, { status: 429 });\n  const parsed = Body.safeParse(' },
]);

patch("app/(site)/bulk/actions.ts", [
  { label: "import", done: imp, from: 'import { sendEmail } from "@/lib/notify";\n', to: 'import { sendEmail } from "@/lib/notify";\n' + imp },
  { label: "limit", done: 'allow("bulk"', from: '  const fail = (m: string): never => redirect(`/bulk?error=${encodeURIComponent(m)}`);\n', to: '  const fail = (m: string): never => redirect(`/bulk?error=${encodeURIComponent(m)}`);\n  if (!(await allow("bulk", 6, 3600))) fail("Too many requests from this connection. Please try again later.");\n' },
]);

patch("app/(site)/problem/[reference]/actions.ts", [
  { label: "import", done: imp, from: 'import { COMPLAINT_KINDS } from "@/lib/complaints";\n', to: 'import { COMPLAINT_KINDS } from "@/lib/complaints";\n' + imp },
  { label: "limit", done: 'allow("problem"', from: '  const kind = String(fd.get("kind") ?? "");\n', to: '  if (!(await allow("problem", 10, 3600))) fail("Too many reports from this connection. Please try again later.");\n  const kind = String(fd.get("kind") ?? "");\n' },
]);

patch("app/(site)/sync/actions.ts", [
  { label: "import", done: imp, from: 'import { nairaToKobo, str } from "@/lib/admin/format";\n', to: 'import { nairaToKobo, str } from "@/lib/admin/format";\n' + imp },
  { label: "limit", done: 'allow("sync"', from: '  const track = await db.track.findFirst({ where: { slug, isPublished: true, syncAvailable: true }', to: '  if (!(await allow("sync", 6, 3600))) fail("Too many requests from this connection. Please try again later.");\n  const track = await db.track.findFirst({ where: { slug, isPublished: true, syncAvailable: true }' },
]);

patch("app/(site)/artist/actions.ts", [
  { label: "import", done: imp, from: 'import { cleanEmail, endArtistSession, requestArtistCode, verifyArtistCode } from "@/lib/artist-auth";\n', to: 'import { cleanEmail, endArtistSession, requestArtistCode, verifyArtistCode } from "@/lib/artist-auth";\n' + imp },
  { label: "limit", done: 'allow("artist-code"', from: "  const email = cleanEmail(String(fd.get(\"email\") ?? \"\"));\n  const r = await requestArtistCode(email);\n", to: "  const email = cleanEmail(String(fd.get(\"email\") ?? \"\"));\n  if (!(await allow(\"artist-code\", 10, 600))) redirect(`/artist/login?error=${enc(\"Too many attempts. Try again in a few minutes.\")}`);\n  const r = await requestArtistCode(email);\n" },
]);

patch("app/api/cron/tick/route.ts", [
  { label: "import", done: 'import { purgeRateHits } from "@/lib/rate-limit";', from: 'import { runReorderReminders, runUnpaidReminders } from "@/lib/reminders";\n', to: 'import { runReorderReminders, runUnpaidReminders } from "@/lib/reminders";\nimport { purgeRateHits } from "@/lib/rate-limit";\n' },
  { label: "purge", done: "out.rateHits", from: "  try { out.reorder = await runReorderReminders(); } catch (e) { out.reorder = { error: String(e) }; }\n", to: "  try { out.reorder = await runReorderReminders(); } catch (e) { out.reorder = { error: String(e) }; }\n  try { out.rateHits = await purgeRateHits(); } catch (e) { out.rateHits = { error: String(e) }; }\n" },
]);

patch("app/admin/(panel)/layout.tsx", [
  { label: "menu", done: "/admin/security", from: '  { href: "/admin/orders/manifest", label: "Delivery manifest", roles: ALL },\n', to: '  { href: "/admin/orders/manifest", label: "Delivery manifest", roles: ALL },\n  { href: "/admin/security", label: "Two-step sign-in", roles: ALL },\n' },
]);

patch("next.config.ts", [
  {
    label: "security headers", done: "async headers()",
    from: "const nextConfig: NextConfig = { cacheComponents: false };",
    to: `const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  cacheComponents: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};`,
  },
]);

console.log(problems ? `\n${problems} step(s) skipped. Send me the SKIP lines.` : "\nAll done.");
