"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SYNC_USES, emailAdmins } from "@/lib/sync";
import { nairaToKobo, str } from "@/lib/admin/format";
import { allow } from "@/lib/rate-limit";

const enc = encodeURIComponent;

export async function requestSync(fd: FormData) {
  const slug = str(fd, "slug");
  const back = `/sync/${enc(slug)}`;
  const fail = (m: string): never => redirect(`${back}?error=${enc(m)}`);
  if (str(fd, "website")) redirect(`${back}?thanks=1`); // hidden field only bots fill in
  if (!(await allow("sync", 6, 3600))) fail("Too many requests from this connection. Please try again later.");
  const track = await db.track.findFirst({ where: { slug, isPublished: true, syncAvailable: true }, select: { id: true, title: true, artist: { select: { name: true } } } });
  if (!track) redirect("/sync");

  const name = str(fd, "name").slice(0, 80);
  const email = str(fd, "email").toLowerCase().slice(0, 254);
  const company = str(fd, "company").slice(0, 100);
  const useType = str(fd, "useType");
  const details = str(fd, "details").slice(0, 1500);
  const territory = str(fd, "territory").slice(0, 100);
  const duration = str(fd, "duration").slice(0, 100);
  const budgetRaw = str(fd, "budget");
  const budgetKobo = budgetRaw ? nairaToKobo(budgetRaw) : null;
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Enter your name and a valid email.");
  if (!(SYNC_USES as readonly string[]).includes(useType)) fail("Choose how you want to use the track.");
  if (details.length < 10) fail("Tell us a little about the project.");
  if (budgetRaw && budgetKobo === null) fail("Enter the budget in naira, or leave it blank.");

  const recent = await db.syncRequest.count({ where: { email, createdAt: { gte: new Date(Date.now() - 86_400_000) } } });
  if (recent >= 3) fail("You have sent several requests today. We will reply to them first.");

  await db.syncRequest.create({ data: { trackId: track!.id, name, email, company: company || null, useType, details, territory: territory || null, duration: duration || null, budgetKobo } });
  await emailAdmins(`Licence request: ${track!.title}`, [`${name}${company ? ` (${company})` : ""} <${email}> wants to license "${track!.title}" by ${track!.artist.name}.`, `Use: ${useType}. ${details.slice(0, 300)}`, "Open Admin → Licensing requests to reply."]);
  redirect(`${back}?thanks=1`);
}
