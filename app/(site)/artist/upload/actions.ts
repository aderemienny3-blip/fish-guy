"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getUploadArtists, okPath, AUDIO_FOLDERS, COVER_FOLDER } from "@/lib/artist-upload";
import { normalizeIsrc } from "@/lib/music/isrc";
import { GENRES } from "@/lib/music/data";
import { nairaToKobo, slugify, str } from "@/lib/admin/format";
import { emailAdmins } from "@/lib/sync";

const enc = encodeURIComponent;
const fail = (m: string): never => redirect(`/artist/upload?error=${enc(m)}`);

/** An artist sends a track in. It is saved as a draft and only goes live after Fish Guy reviews and publishes it. */
export async function submitTrack(fd: FormData) {
  const me = await getUploadArtists();
  if (!me) redirect("/artist/login");
  const artist = me.artists.find((a) => a.id === str(fd, "artistId"));
  if (!artist) fail("Choose which artist this track is for.");
  const a = artist!;

  const title = str(fd, "title").slice(0, 120);
  const genre = str(fd, "genre");
  const isFree = fd.get("isFreeToStream") === "on";
  const priceKobo = nairaToKobo(str(fd, "price") || "0");
  const duration = Math.round(Number(str(fd, "durationSeconds")));
  const mp3Path = str(fd, "mp3Path");
  const previewPath = str(fd, "previewPath");
  const wavPath = str(fd, "wavPath");
  const coverPath = str(fd, "coverPath");

  if (title.length < 1) fail("Enter the track title.");
  if (!GENRES.includes(genre)) fail("Choose a genre.");
  if (fd.get("rightsConfirmed") !== "on") fail("Please confirm you own this music, or have the rights to release it.");
  if (priceKobo === null) fail("Enter a valid price in naira (0 for free).");
  if (!Number.isFinite(duration) || duration <= 0) fail("The track length could not be read. Try the MP3 again.");
  if (!mp3Path || !okPath(mp3Path, AUDIO_FOLDERS)) fail("Upload the full MP3.");
  if (previewPath && !okPath(previewPath, AUDIO_FOLDERS)) fail("The preview file is not valid. Upload it again.");
  if (wavPath && !okPath(wavPath, AUDIO_FOLDERS)) fail("The WAV file is not valid. Upload it again.");
  if (coverPath && !okPath(coverPath, [COVER_FOLDER])) fail("The cover file is not valid. Upload it again.");
  if (!isFree && !previewPath) fail("Add a 30-second preview, or tick 'Free to stream'.");
  if (!isFree && (priceKobo ?? 0) <= 0) fail("Set a price above zero, or tick 'Free to stream'.");
  const isrc = normalizeIsrc(str(fd, "isrc"));
  if (isrc === null) fail("That is not a valid ISRC. It has 12 characters, like NGABC2400001. Leave it blank if you do not have one.");
  if (isrc && (await db.track.findFirst({ where: { isrc }, select: { id: true } }))) fail("That ISRC is already used by another track.");

  // Stop a flood of drafts: at most 10 waiting for review per artist.
  const waiting = await db.track.count({ where: { artistId: a.id, submittedByArtist: true, isPublished: false } });
  if (waiting >= 10) fail("You already have 10 tracks waiting for review. We will go through them first.");

  const yearRaw = Math.round(Number(str(fd, "copyrightYear")));
  const base = slugify(title) || "track";
  await db.track.create({
    data: {
      artistId: a.id,
      title,
      genre,
      mood: str(fd, "mood").slice(0, 60) || null,
      priceKobo: priceKobo ?? 0,
      durationSeconds: duration,
      isFreeToStream: isFree,
      mp3Path,
      previewPath: previewPath || null,
      wavPath: wavPath || null,
      coverPath: coverPath || null,
      rightsConfirmedAt: new Date(),
      rightsConfirmedBy: `artist:${me.email}`,
      copyrightOwner: str(fd, "copyrightOwner").slice(0, 120) || null,
      copyrightYear: yearRaw >= 1900 && yearRaw <= new Date().getFullYear() + 1 ? yearRaw : new Date().getFullYear(),
      isrc: isrc || null,
      syncAvailable: fd.get("syncAvailable") === "on",
      submittedByArtist: true,
      slug: `${["apply", "return"].includes(base) ? `${base}-track` : base}-${Math.random().toString(36).slice(2, 6)}`,
      isPublished: false,
    },
  });
  await emailAdmins(`New track to review: ${title}`, [`${a.name} uploaded "${title}" (${genre}).`, "Open Admin → Music → Artist uploads to listen and publish it."]);
  redirect("/artist/upload?sent=1");
}

/** The artist decides whether a track may be licensed for video, ads and so on. */
export async function setSync(fd: FormData) {
  const me = await getUploadArtists();
  if (!me) redirect("/artist/login");
  const t = await db.track.findUnique({ where: { id: str(fd, "id") }, select: { id: true, artistId: true } });
  if (!t || !me.artists.some((a) => a.id === t.artistId)) redirect("/artist/upload");
  await db.track.update({ where: { id: t!.id }, data: { syncAvailable: fd.get("syncAvailable") === "on" } });
  redirect("/artist/upload?saved=1");
}
