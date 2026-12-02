import type { MusicTrack } from "@/lib/music/data";

export type HomeArtist = { id: string; slug: string; name: string; imageUrl: string | null; verified: boolean; trackCount: number; plays: number };
export type QuickPick = { key: string; href: string; title: string; subtitle: string; coverUrl: string | null; track: MusicTrack | null };
export type PlaylistLite = { id: string; slug: string; title: string; trackCount: number; coverImageUrl: string | null };

/** Artists who have at least one published track, busiest first. Only real artists and real counts. */
export function artistsFrom(tracks: MusicTrack[]): HomeArtist[] {
  const m = new Map<string, HomeArtist>();
  for (const t of tracks) {
    const a = m.get(t.artistId) ?? { id: t.artistId, slug: t.artistSlug, name: t.artistName, imageUrl: t.artistImageUrl, verified: t.artistVerified, trackCount: 0, plays: 0 };
    a.trackCount += 1;
    a.plays += t.playCount;
    m.set(t.artistId, a);
  }
  return [...m.values()].sort((a, b) => b.plays - a.plays || b.trackCount - a.trackCount || a.name.localeCompare(b.name));
}

/** The first-screen tiles: playlists, then what is trending, then the newest. No repeats. Hidden entirely when there are too few to look good. */
export function quickPicksFrom(input: { playlists: PlaylistLite[]; trending: MusicTrack[]; newest: MusicTrack[]; limit?: number; minimum?: number }): QuickPick[] {
  const limit = input.limit ?? 8;
  const out: QuickPick[] = [];
  const seen = new Set<string>();
  const add = (p: QuickPick) => { if (out.length < limit && !seen.has(p.key)) { seen.add(p.key); out.push(p); } };
  for (const p of input.playlists.slice(0, 3)) add({ key: `pl:${p.id}`, href: `/playlists/${p.slug}`, title: p.title, subtitle: `${p.trackCount} track${p.trackCount === 1 ? "" : "s"}`, coverUrl: p.coverImageUrl, track: null });
  for (const t of [...input.trending, ...input.newest]) add({ key: `tr:${t.id}`, href: `/sounds/${t.slug}`, title: t.title, subtitle: t.artistName, coverUrl: t.coverImageUrl, track: t });
  return out.length >= (input.minimum ?? 4) ? out : [];
}

/** One shelf per genre that has enough tracks to be worth a row. */
export function genreShelves(tracks: MusicTrack[], genres: string[], minimum = 2, cap = 10): { genre: string; tracks: MusicTrack[] }[] {
  return genres
    .map((g) => ({ genre: g, tracks: tracks.filter((t) => t.genre.toLowerCase() === g.toLowerCase()).slice(0, cap) }))
    .filter((s) => s.tracks.length >= minimum);
}

/** Orders tracks by how many times they were bought. Tracks never bought are left out. */
export function bySales(tracks: MusicTrack[], sales: Map<string, number>, cap = 10): MusicTrack[] {
  return tracks.filter((t) => (sales.get(t.id) ?? 0) > 0).sort((a, b) => (sales.get(b.id) ?? 0) - (sales.get(a.id) ?? 0)).slice(0, cap);
}
