import { db } from "@/lib/db";
import { getArtistEmail } from "@/lib/artist-auth";

/** The artist profiles the signed-in artist may upload for (their own email only; labels do not upload here). */
export async function getUploadArtists() {
  const email = await getArtistEmail();
  if (!email) return null;
  const artists = await db.artist.findMany({ where: { email: { equals: email, mode: "insensitive" } }, orderBy: { name: "asc" }, select: { id: true, name: true, slug: true } });
  return { email, artists };
}

/** Blob paths an artist upload may point at. Files are uploaded under these folders by the upload form. */
export const AUDIO_FOLDERS = ["music/full/", "music/preview/", "music/wav/"] as const;
export const COVER_FOLDER = "music/cover/";
export const okPath = (p: string, folders: readonly string[]) => p.length < 300 && !p.includes("..") && folders.some((f) => p.startsWith(f));
