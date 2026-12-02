/**
 * A dark background colour taken from cover art. Pass RGBA pixels (as from canvas getImageData).
 * Colourful pixels count for more than grey ones, and the result is kept dark enough to read text on.
 */
export function pickTint(rgba: ArrayLike<number>): string | null {
  let r = 0, g = 0, b = 0, w = 0;
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    const pr = rgba[i], pg = rgba[i + 1], pb = rgba[i + 2];
    const weight = Math.max(pr, pg, pb) - Math.min(pr, pg, pb) + 16;
    r += pr * weight; g += pg * weight; b += pb * weight; w += weight;
  }
  if (w === 0) return null;
  r /= w; g /= w; b /= w;
  const peak = Math.max(r, g, b, 1);
  const k = Math.min(1.6, 150 / peak); // brighten dull covers a little, never wash out bright ones
  const c = (v: number) => Math.max(0, Math.min(150, Math.round(v * k)));
  return `rgb(${c(r)}, ${c(g)}, ${c(b)})`;
}
