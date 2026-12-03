"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { cleanEmail, requestArtistCode } from "@/lib/artist-auth";
import { emailInUse } from "@/lib/label-data";
import { slugify, str } from "@/lib/admin/format";
import { emailAdmins } from "@/lib/sync";

const enc = encodeURIComponent;

/** An invited artist creates their profile. The code we email proves the address is theirs. */
export async function claimInvite(fd: FormData) {
  const token = str(fd, "token");
  const back = `/artist/join/${enc(token)}`;
  const fail = (m: string): never => redirect(`${back}?error=${enc(m)}`);
  const invite = await db.artistInvite.findUnique({ where: { token } });
  if (!invite || invite.usedAt || invite.expiresAt < new Date()) redirect(back);

  const name = str(fd, "name").slice(0, 80);
  const email = cleanEmail(str(fd, "email"));
  if (name.length < 2) fail("Enter your artist name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) fail("Enter a valid email address.");
  if (fd.get("rights") !== "on") fail("Please confirm you own your music and accept the Artist terms.");
  if (await emailInUse(email)) fail("That email already has an account. Sign in instead.");

  let slug = slugify(name) || "artist";
  for (let i = 2; await db.artist.findUnique({ where: { slug } }); i++) slug = `${slugify(name) || "artist"}-${i}`;

  // The invite is marked used first, so two people cannot both claim the same link.
  const claimed = await db.artistInvite.updateMany({ where: { id: invite!.id, usedAt: null }, data: { usedAt: new Date() } });
  if (claimed.count === 0) redirect(back);
  const artist = await db.artist.create({ data: { slug, name, email } });
  await db.artistInvite.update({ where: { id: invite!.id }, data: { artistId: artist.id } });
  await emailAdmins(`New artist joined: ${name}`, [`${name} (${email}) joined with the invite "${invite!.label}".`]);

  const r = await requestArtistCode(email);
  if (!r.ok) redirect(`/artist/login?error=${enc(r.error ?? "Your profile is ready. Sign in with your email to continue.")}`);
  redirect(`/artist/login?sent=1&email=${enc(email)}`);
}
