import { ensureArtistLink, linkResults } from "@/lib/link-stats";
import { rewardTotals } from "@/lib/artist-reward";
import { getSettings } from "@/lib/admin/settings";
import { siteUrl } from "@/lib/seo";
import { formatNaira } from "@/lib/money";
import { ShareButtons } from "./share-buttons";

/** The artist's own link, share buttons, and what the link has brought in. */
export async function ArtistLinkCard({ artist }: { artist: { id: string; slug: string; name: string } }) {
  const link = await ensureArtistLink(artist).catch(() => null);
  if (!link) return null;
  const [r, settings, rewards] = await Promise.all([linkResults(link.code), getSettings().catch(() => null), rewardTotals(artist.id).catch(() => null)]);
  const url = `${siteUrl()}/go/${link.code}`;
  const caption = `New music on Fish Guy Sounds. Listen and buy direct from me:`;
  const rewardOn = (settings?.artistRewardKobo ?? 0) > 0;
  return (
    <section className="ad-block" id="my-link">
      <h2>Your link</h2>
      <p>This is your own link. Put it in your bio and posts. We count every tap, every track sale and every food order that comes from it, for 30 days after someone taps it.</p>
      <p className="share-url"><strong>{url}</strong></p>
      <ShareButtons url={url} caption={caption} />
      <section className="ad-cards" aria-label="Link results">
        <div><span>Clicks</span><b>{r.clicks.toLocaleString("en-NG")}</b><small>{r.lastClick ? "last " + r.lastClick.toLocaleDateString("en-NG") : "none yet"}</small></div>
        <div><span>Visitors</span><b>{r.visitors.toLocaleString("en-NG")}</b><small>different people a day</small></div>
        <div><span>Track sales</span><b>{r.musicOrders}</b><small>{formatNaira(r.musicKobo)}</small></div>
        <div><span>Food orders</span><b>{r.shopOrders}</b><small>{formatNaira(r.shopKobo)} paid through your link</small></div>
      </section>
      {r.clicks === 0 && <p className="account-note">No clicks yet. Results appear here as people use your link.</p>}
      {rewardOn ? (
        <p className="ad-note">Reward: when a food order from your link is delivered, you earn {formatNaira(settings!.artistRewardKobo)}. Earned so far: {formatNaira((rewards?.owedKobo ?? 0) + (rewards?.paidKobo ?? 0))} ({formatNaira(rewards?.paidKobo ?? 0)} paid, {formatNaira(rewards?.owedKobo ?? 0)} waiting). We pay rewards by bank transfer to the account on your dashboard.</p>
      ) : (
        <p className="ad-note">Food orders from your link are counted above.</p>
      )}
    </section>
  );
}
