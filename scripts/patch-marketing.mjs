// Fish Guy kit 10: music as a marketing engine. Safe to run more than once.
import fs from "node:fs";
let failed = false;
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null);
const write = (f, s) => fs.writeFileSync(f, s);
const say = (m) => console.log(m);
const miss = (f, what) => { failed = true; say(`MISSING  ${f}: ${what}`); };

function edit(file, label, fn) {
  const src = read(file);
  if (src === null) return miss(file, "file not found");
  const out = fn(src);
  if (out === "done") return say(`already done  ${file} (${label})`);
  if (out === null) return miss(file, label);
  write(file, out);
  say(`patched  ${file} (${label})`);
}
const addImport = (src, line) => {
  const i = src.search(/^import /m);
  return i < 0 ? null : src.slice(0, i) + line + "\n" + src.slice(i);
};
const addToModel = (src, model, marker, text) => {
  const start = src.indexOf(`model ${model} {`);
  if (start < 0) return null;
  const end = src.indexOf("\n}", start);
  if (end < 0) return null;
  if (src.slice(start, end).includes(marker)) return "done";
  return src.slice(0, end) + "\n" + text + src.slice(end);
};

// ---- database ----
edit("prisma/schema.prisma", "settings, order, track, artist fields and new models", (s) => {
  let o = s, changed = false;
  for (const [model, marker, text] of [
    ["StoreSettings", "artistRewardKobo", "  artistRewardKobo       Int      @default(0) // 0 = artist rewards off"],
    ["Order", "reviewRequestedAt", "  reviewRequestedAt      DateTime?"],
    ["Track", "announcedAt", "  announcedAt     DateTime?\n  likes           TrackLike[]"],
    ["Artist", "rewards ", "  rewards       ArtistReward[]"],
  ]) {
    const r = addToModel(o, model, marker, text);
    if (r === null) return null;
    if (r !== "done") { o = r; changed = true; }
  }
  if (!o.includes("model ArtistReward")) {
    o += `
model ArtistReward {
  id         String    @id @default(cuid())
  artistId   String
  orderId    String    @unique
  amountKobo Int
  paidAt     DateTime?
  createdAt  DateTime  @default(now())
  artist     Artist    @relation(fields: [artistId], references: [id], onDelete: Restrict)

  @@index([artistId, paidAt])
}

model TrackLike {
  id          String   @id @default(cuid())
  trackId     String
  sessionHash String
  createdAt   DateTime @default(now())
  track       Track    @relation(fields: [trackId], references: [id], onDelete: Cascade)

  @@unique([trackId, sessionHash])
  @@index([trackId])
}
`;
    changed = true;
  }
  return changed ? o : "done";
});

// ---- reward when a food order is delivered ----
for (const f of ["app/admin/(panel)/orders/actions.ts", "app/admin/(panel)/orders/delivery-actions.ts"]) {
  edit(f, "credit the artist on delivery", (s) => {
    if (s.includes("grantArtistReward")) return "done";
    const re = /^([ \t]*)(if \(to === "DELIVERED"\) )?await grantReferralReward\(order\.id\);$/m;
    if (!re.test(s)) return null;
    const o = s.replace(re, (m, ind, cond) => `${m}\n${ind}${cond ?? ""}await grantArtistReward(order.id);`);
    return addImport(o, 'import { grantArtistReward } from "@/lib/artist-reward";');
  });
}

// ---- review requests in the 5-minute job ----
edit("app/api/cron/tick/route.ts", "review requests", (s) => {
  if (s.includes("runReviewRequests")) return "done";
  const marker = "  try { out.rateHits";
  if (!s.includes(marker)) return null;
  const o = s.replace(marker, `  try { out.reviews = await runReviewRequests(); } catch (e) { out.reviews = { error: String(e) }; }\n${marker}`);
  return addImport(o, 'import { runReviewRequests } from "@/lib/review-requests";');
});

// ---- Sounds home: Most loved ----
edit("app/(site)/sounds/page.tsx", "Most loved shelf", (s) => {
  if (s.includes("mostLovedIds")) return "done";
  const a = "  const topSellers = bySales(data.tracks, sales)\n";
  const b = "      {chart.length > 0 && (\n";
  if (!s.includes(a) || !s.includes(b)) return null;
  let o = s.replace(a, a + "  const lovedIds = filtered ? [] : await mostLovedIds(12)\n  const loved = lovedIds.map((id) => data.allTracks.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => Boolean(t && t.canPlay)).slice(0, 12)\n");
  o = o.replace(b, `      {loved.length > 0 && (
        <Shelf eyebrow="LISTENERS' PICKS" title="Most loved" note="Liked by listeners">
          {loved.map((t) => <ShelfItem key={t.id}><TrackCard track={t} queue={loved} /></ShelfItem>)}
        </Shelf>
      )}

` + b);
  return addImport(o, "import { mostLovedIds } from '@/lib/music/likes'");
});

// ---- track page: like button and food nudge ----
edit("app/(site)/sounds/[trackSlug]/page.tsx", "like button and food nudge", (s) => {
  if (s.includes("LikeButton")) return "done";
  const a = "  const owned = track.isSuperfanOnly";
  const b = '<Link className="button button-outline" href="/library">My Library</Link>';
  const c = "<p className=\"library-note\"><Link href={`/report-track?track=${track.slug}`}>Report this track</Link></p>";
  if (!s.includes(a) || !s.includes(b) || !s.includes(c)) return null;
  let o = s.replace(a, "  const like = await likeState(track.id, await getSessionHash())\n" + a);
  o = o.replace(b, b + "\n            <LikeButton trackId={track.id} title={track.title} initialLiked={like.liked} initialCount={like.count} />");
  o = o.replace(c, c + "\n          <FoodNudge />");
  o = addImport(o, "import { LikeButton } from '@/components/music/like-button'");
  o = addImport(o, "import { FoodNudge } from '@/components/music/food-nudge'");
  return addImport(o, "import { likeState } from '@/lib/music/likes'");
});

// ---- artist page: food nudge ----
edit("app/(site)/artists/[artistSlug]/page.tsx", "food nudge", (s) => {
  if (s.includes("FoodNudge")) return "done";
  const i = s.lastIndexOf("    </main>");
  if (i < 0) return null;
  const o = s.slice(0, i) + "      <FoodNudge />\n" + s.slice(i);
  return addImport(o, "import { FoodNudge } from '@/components/music/food-nudge'");
});

// ---- admin menu ----
edit("app/admin/(panel)/layout.tsx", "menu items", (s) => {
  if (s.includes("/admin/music/rewards")) return "done";
  const m = '  { href: "/admin/music/announcements", label: "Fan announcements", roles: MGR },\n';
  if (!s.includes(m)) return null;
  return s.replace(m, m + '  { href: "/admin/music/announce", label: "Announce a track", roles: MGR },\n  { href: "/admin/music/rewards", label: "Artist rewards", roles: MGR },\n');
});

say(failed ? "\nSome steps could not be applied. Send me the MISSING lines." : "\nAll done.");
process.exit(failed ? 1 : 0);
