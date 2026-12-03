// Artist tools kit: artists upload their own tracks, invite links, licensing requests.
// Safe to re-run. Needs a database migration afterwards.
import fs from "node:fs";
for (const f of ["lib/audit.ts", "lib/notify.ts", "lib/label-data.ts", "lib/bulk.ts", "components/admin/ui.tsx"]) {
  if (!fs.existsSync(f)) { console.log(`Stop: ${f} is missing. Install the earlier zips first (checkout, ops, catalogue), then run this again.`); process.exit(1); }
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

patch("prisma/schema.prisma", [
  { label: "track fields", done: "  submittedByArtist Boolean", from: "  takedownReports   TakedownReport[]\n", to: "  takedownReports   TakedownReport[]\n  submittedByArtist Boolean          @default(false)\n  syncAvailable     Boolean          @default(false)\n  syncRequests      SyncRequest[]\n" },
  { label: "artist invites link", done: "  invites    ArtistInvite[]", from: "  tracks     Track[]\n", to: "  tracks     Track[]\n  invites    ArtistInvite[]\n" },
  {
    label: "new models", done: "model ArtistInvite {",
    from: "model FunnelEvent {",
    to: `model ArtistInvite {
  id        String   @id @default(cuid())
  token     String   @unique
  label     String
  expiresAt DateTime
  usedAt    DateTime?
  artistId  String?
  artist    Artist?  @relation(fields: [artistId], references: [id], onDelete: SetNull)
  createdAt DateTime @default(now())
}

model SyncRequest {
  id        String   @id @default(cuid())
  trackId   String
  track     Track    @relation(fields: [trackId], references: [id], onDelete: Cascade)
  name      String
  email     String
  company   String?
  useType   String
  details   String
  territory String?
  duration  String?
  budgetKobo Int?
  status    String   @default("NEW")
  quoteKobo Int?
  note      String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([status, createdAt])
  @@index([email, createdAt])
}

model FunnelEvent {`,
  },
]);

patch("app/admin/(panel)/layout.tsx", [
  {
    label: "menu", done: "/admin/music/submissions",
    from: '  { href: "/admin/music/reports", label: "Copyright reports", roles: MGR },\n',
    to: '  { href: "/admin/music/submissions", label: "Artist uploads", roles: MGR },\n  { href: "/admin/music/invites", label: "Artist invite links", roles: MGR },\n  { href: "/admin/sync", label: "Licensing requests", roles: MGR },\n  { href: "/admin/music/reports", label: "Copyright reports", roles: MGR },\n',
  },
]);

patch("app/admin/(panel)/music/actions.ts", [
  { label: "import sendEmail", done: 'import { sendEmail } from "@/lib/notify";', from: 'import { GENRES } from "@/lib/music/data";\n', to: 'import { GENRES } from "@/lib/music/data";\nimport { sendEmail } from "@/lib/notify";\n' },
  {
    label: "approval email", done: "Your Fish Guy Sounds application is approved",
    from: '  ]);\n  redirect("/admin/music/applications?saved=1");\n}\n\nexport async function rejectApplication',
    to: '  ]);\n  if (app.email) {\n    const site = process.env.NEXT_PUBLIC_SITE_URL || "";\n    await sendEmail(app.email, "Your Fish Guy Sounds application is approved", `<div style="font-family:Arial,sans-serif;max-width:480px"><p>Good news, ${app.artistName.replace(/[^\\w .-]/g, "")} is approved on Fish Guy Sounds.</p><p>Sign in with this email address at <a href="${site}/artist/login">${site}/artist/login</a>. We send you a 6-digit code, no password. From your dashboard you can upload tracks for review.</p></div>`);\n  }\n  redirect("/admin/music/applications?saved=1");\n}\n\nexport async function rejectApplication',
  },
]);

patch("app/(site)/artist/page.tsx", [
  {
    label: "upload link", done: 'href="/artist/upload"',
    from: "        <h1>{artist.name}</h1>\n        <form action={artistLogout}>",
    to: '        <h1>{artist.name}</h1>\n        {access.via === "artist" && <Link href="/artist/upload" className="button button-gold">Upload a track</Link>}\n        <form action={artistLogout}>',
  },
]);

patch("app/(site)/artist/login/page.tsx", [
  { label: "join link", done: 'href="/artist/join"', from: '<Link href="/sounds/apply">Apply here</Link>', to: '<Link href="/artist/join">See how to join</Link>' },
]);

patch("app/(site)/sounds/[trackSlug]/page.tsx", [
  { label: "import db", done: "import { db } from '@/lib/db'", from: "import { formatDuration } from '@/lib/music/format'\n", to: "import { formatDuration } from '@/lib/music/format'\nimport { db } from '@/lib/db'\n" },
  { label: "sync lookup", done: "const syncOpen =", from: "  const sale = await getSaleInfo(track.id)\n", to: "  const sale = await getSaleInfo(track.id)\n  const syncOpen = Boolean((await db.track.findUnique({ where: { id: track.id }, select: { syncAvailable: true } }))?.syncAvailable)\n" },
  { label: "sync link", done: "License this track", from: "          <p className=\"library-note\"><Link href={`/report-track?track=${track.slug}`}>Report this track</Link></p>\n", to: "          {syncOpen && <p className=\"library-note\"><Link href={`/sync/${track.slug}`}>License this track</Link> for a video, advert or show.</p>}\n          <p className=\"library-note\"><Link href={`/report-track?track=${track.slug}`}>Report this track</Link></p>\n" },
]);

console.log(problems ? `\n${problems} step(s) skipped. Send me the SKIP lines.` : "\nAll done.");
