import { StorefrontHome } from "@/components/shop/storefront-home";
import { getSoundsPageData } from "@/lib/music/data";
import { getShopData } from "@/lib/shop/data";
import { getShopPlaylistTracks } from "@/lib/music/playlists";
import { getSiteFlags } from "@/lib/site-flags";
import { liveCampaigns } from "@/lib/ads/data";
import { getHero } from "@/lib/site-hero";
import { getHomeReviews } from "@/lib/reviews";
import { getStudentRules } from "@/lib/student";
import { JsonLd } from "@/components/seo/json-ld";
import { localBusinessJsonLd } from "@/lib/seo";
import { BundleShelf } from "@/components/shop/bundle-shelf";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const sponsored = (await liveCampaigns("FEATURED_STRIP"))[0] ?? null;
  const [hero, heroAds] = await Promise.all([getHero(), liveCampaigns("HERO_BANNER")]);
  const heroAd = heroAds.length ? heroAds[Math.floor(Math.random() * heroAds.length)] : null;
  const [shop, sounds, student, reviews] = await Promise.all([getShopData(), getSoundsPageData(), getStudentRules(), getHomeReviews()]);
  const curated = await getShopPlaylistTracks();
  const freeTracks = !(await getSiteFlags()).music ? [] : curated.length ? curated.slice(0, 6) : sounds.tracks.filter((t) => t.isFreeToStream && t.canPlay).slice(0, 3);
  return <><JsonLd data={localBusinessJsonLd()} /><StorefrontHome hero={hero} heroAd={heroAd} sponsored={sponsored} products={shop.products} categories={shop.categories} freeTracks={freeTracks} studentPercent={student.percent} bundles={<BundleShelf />} reviews={reviews} /></>;
}
