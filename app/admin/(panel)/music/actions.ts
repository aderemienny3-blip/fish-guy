"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { normalizeIsrc } from "@/lib/music/isrc";
import { emailInUse } from "@/lib/label-data";
import { bail, isUniqueError, nairaToKobo, slugify, str } from "@/lib/admin/format";
import { GENRES } from "@/lib/music/data";
import { sendEmail } from "@/lib/notify";

const RESERVED = new Set(["apply", "return"]);
const httpsOrEmpty = (v: string) => v === "" || /^https:\/\//i.test(v) || /^\/api\/shop\/photo\?p=products%2F[A-Za-z0-9._-]{1,150}$/.test(v);

async function uniqueArtistSlug(base: string) {
  let slug = slugify(base) || "artist";
  for (let i = 2; await db.artist.findUnique({ where: { slug } }); i++) slug = `${slugify(base) || "artist"}-${i}`;
  return slug;
}

export async function approveApplication(fd: FormData) {
  await requireAdmin(MANAGERS);
  const id = str(fd, "id");
  const app = await db.artistApplication.findUnique({ where: { id } });
  if (!app || app.status !== "PENDING") bail("/admin/music/applications", "That application was already handled.");
  if (app.email && (await emailInUse(app.email))) bail("/admin/music/applications", "That email is already used by another artist or label team.");
  const slug = await uniqueArtistSlug(app.artistName);
  await db.$transaction([
    db.artist.create({ data: { slug, name: app.artistName, email: app.email?.trim().toLowerCase() || null, bio: app.message } }),
    db.artistApplication.update({ where: { id }, data: { status: "APPROVED", reviewedAt: new Date() } }),
  ]);
  if (app.email) {
    const site = process.env.NEXT_PUBLIC_SITE_URL || "";
    await sendEmail(app.email, "Your Fish Guy Sounds application is approved", `<div style="font-family:Arial,sans-serif;max-width:480px"><p>Good news, ${app.artistName.replace(/[^\w .-]/g, "")} is approved on Fish Guy Sounds.</p><p>Sign in with this email address at <a href="${site}/artist/login">${site}/artist/login</a>. We send you a 6-digit code, no password. From your dashboard you can upload tracks for review.</p></div>`);
  }
  redirect("/admin/music/applications?saved=1");
}

export async function rejectApplication(fd: FormData) {
  await requireAdmin(MANAGERS);
  await db.artistApplication.update({
    where: { id: str(fd, "id") },
    data: { status: "REJECTED", reviewedAt: new Date() },
  });
  redirect("/admin/music/applications?saved=1");
}

export async function saveArtist(fd: FormData) {
  await requireAdmin(MANAGERS);
  const id = str(fd, "id");
  const back = id ? `/admin/music/artists/${id}` : "/admin/music/artists/new";
  const name = str(fd, "name");
  const imageUrl = str(fd, "imageUrl");
  const bannerUrl = str(fd, "bannerUrl");
  if (name.length < 2) bail(back, "Enter the artist's name.");
  if (!httpsOrEmpty(imageUrl) || !httpsOrEmpty(bannerUrl)) bail(back, "Image links must start with https://");
  const data = {
    name,
    bio: str(fd, "bio") || null,
    email: str(fd, "email").toLowerCase() || null,
    imageUrl: imageUrl || null,
    bannerUrl: bannerUrl || null,
    isFeatured: fd.get("isFeatured") === "on",
  };
  if (data.email) {
    const current = id ? (await db.artist.findUnique({ where: { id }, select: { email: true } }))?.email : null;
    if (data.email !== current && (await emailInUse(data.email, id || undefined))) bail(back, "That email is already used by another artist or label team. Each artist needs their own email.");
  }
  if (id) await db.artist.update({ where: { id }, data });
  else await db.artist.create({ data: { ...data, slug: await uniqueArtistSlug(name) } });
  // Only one artist is "Artist of the week" at a time.
  if (data.isFeatured) {
    const keep = id || (await db.artist.findFirst({ orderBy: { createdAt: "desc" } }))?.id;
    if (keep) await db.artist.updateMany({ where: { id: { not: keep }, isFeatured: true }, data: { isFeatured: false } });
  }
  redirect("/admin/music?saved=1");
}

export async function createTrack(fd: FormData) {
  const admin = await requireAdmin(MANAGERS);
  const back = "/admin/music/tracks/new";
  const artistId = str(fd, "artistId");
  const title = str(fd, "title");
  const genre = str(fd, "genre");
  const priceKobo = nairaToKobo(str(fd, "price") || "0");
  const duration = Math.round(Number(str(fd, "durationSeconds")));
  const isFree = fd.get("isFreeToStream") === "on";
  const superfanOnly = fd.get("superfanOnly") === "on";
  const mp3Path = str(fd, "mp3Path");
  const previewPath = str(fd, "previewPath");

  if (!(await db.artist.findUnique({ where: { id: artistId } }))) bail(back, "Choose an artist.");
  if (title.length < 1) bail(back, "Enter the track title.");
  if (fd.get("rightsConfirmed") !== "on") bail(back, "Confirm the artist owns or has licensed this music before saving.");
  const yearRaw = Math.round(Number(str(fd, "copyrightYear")));
  const copyrightYear = yearRaw >= 1900 && yearRaw <= new Date().getFullYear() + 1 ? yearRaw : new Date().getFullYear();
  const copyrightOwner = str(fd, "copyrightOwner").slice(0, 120) || null;
  const isrc = normalizeIsrc(str(fd, "isrc"));
  if (isrc === null) bail(back, "That is not a valid ISRC. It has 12 characters, like NGABC2400001.");
  if (isrc && (await db.track.findFirst({ where: { isrc }, select: { id: true } }))) bail(back, "That ISRC is already used by another track.");
  if (!GENRES.includes(genre)) bail(back, "Choose a genre.");
  if (priceKobo === null) bail(back, "Enter a valid price in naira (0 for free).");
  if (!Number.isFinite(duration) || duration <= 0) bail(back, "The track length could not be read. Try the MP3 again.");
  if (!mp3Path) bail(back, "Upload the full MP3.");
  if (!isFree && !superfanOnly && !previewPath) bail(back, "Upload a 30-second preview, or tick 'Free to stream'.");
  if (!isFree && !superfanOnly && priceKobo === 0) bail(back, "Set a price above zero, or tick 'Free to stream'.");

  let slug = slugify(title) || "track";
  if (RESERVED.has(slug)) slug = `${slug}-track`;
  try {
    await db.track.create({
      data: {
        artistId,
        title,
        genre,
        mood: str(fd, "mood") || null,
        priceKobo,
        durationSeconds: duration,
        isFreeToStream: isFree && !superfanOnly,
        isSuperfanOnly: superfanOnly,
        mp3Path,
        previewPath: previewPath || null,
        wavPath: str(fd, "wavPath") || null,
        coverPath: str(fd, "coverPath") || null,
        rightsConfirmedAt: new Date(),
        rightsConfirmedBy: admin.email,
        copyrightOwner,
        copyrightYear,
        isrc: isrc || null,
        slug: `${slug}-${Math.random().toString(36).slice(2, 6)}`,
        isPublished: false,
      },
    });
  } catch (e) {
    if (isUniqueError(e)) bail(back, "Try saving again.");
    throw e;
  }
  redirect("/admin/music?saved=1");
}

export async function togglePublish(fd: FormData) {
  await requireAdmin(MANAGERS);
  const t = await db.track.findUnique({ where: { id: str(fd, "id") } });
  if (!t) redirect("/admin/music");
  if (!t.isPublished && !t.isFreeToStream && !t.isSuperfanOnly && (!t.previewPath || t.priceKobo <= 0)) {
    bail("/admin/music", "A paid track needs a preview file and a price before it can go live.");
  }
  await db.track.update({
    where: { id: t.id },
    data: { isPublished: !t.isPublished, releasedAt: t.isPublished ? t.releasedAt : (t.releasedAt ?? new Date()) },
  });
  redirect("/admin/music?saved=1");
}

export async function setPrice(fd: FormData) {
  await requireAdmin(MANAGERS);
  const kobo = nairaToKobo(str(fd, "price"));
  if (kobo === null) bail("/admin/music", "Enter a valid price in naira.");
  await db.track.update({ where: { id: str(fd, "id") }, data: { priceKobo: kobo } });
  redirect("/admin/music?saved=1");
}
