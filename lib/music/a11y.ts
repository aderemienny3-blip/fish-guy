/** Alt text for cover art: "Cover art for {track title} by {artist}". */
export const coverAlt = (title: string, artist?: string | null) => `Cover art for ${title}${artist ? ` by ${artist}` : ""}`;

/** Spoken value for the track position slider, for example "1:05 of 3:25". */
export const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
