import type { Metadata, Viewport } from "next";
import { MiniPlayer, MusicPlayerProvider } from "@/components/music/music-player";
import { SiteBottomNav, SiteFooter, SiteHeader } from "@/components/music/site-shell";
import { CartProvider } from "@/components/shop/cart";
import { CartToast } from "@/components/shop/cart-toast";
import { CartBar } from "@/components/shop/cart-bar";
import { FestivePopup, FestiveRibbon } from "@/components/shop/festive-popup";
import { AdPopup } from "@/components/ads/ad-popup";
import "./tokens.css";
import "./ads.css";
import "./hero.css";
import { PwaBoot } from "@/components/shop/pwa";
import "./site.css";
import "./account.css";
import "./payments.css";
import "./festive.css";
import "./festive-edit.css";
import "./artist-page.css";
import "./addons.css";
import "./music-play.css";
import "./playlists.css";
import "./artist-dashboard.css";
import "./fans.css";
import "./protect.css";
import "./polish.css";
import "./label.css";
import "./mobile-player.css";
import "./growth.css";
import { siteUrl } from "@/lib/seo";
import "./trust.css";
import "./track.css";
import "./messages.css";
import "./player-layout.css";
import "./nav.css";
import "./discovery.css";
import "./cart.css";
import { SourceCapture } from "@/components/track/source-capture";
import { MetaPixel } from "@/components/track/meta-pixel";
import { ConsentBanner } from "@/components/track/consent-banner";
import { WhatsAppFloat } from "@/components/shop/whatsapp-chat";

export const metadata: Metadata = {
  title: "Fish Guy | Frozen Food Delivery in Lagos",
  description: "Frozen fish, turkey and chicken delivered across Lagos. Listen to independent music from Fish Guy Sounds while you shop.",
  applicationName: "FISH GUY",
  metadataBase: new URL(siteUrl()),
  openGraph: { siteName: "Fish Guy", type: "website", locale: "en_NG", title: "Fish Guy | Frozen Food Delivery in Lagos", description: "Frozen fish, turkey and chicken delivered across Lagos.", images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Fish Guy: frozen food delivered across Lagos" }] },
  twitter: { card: "summary_large_image", images: ["/og-image.png"] },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "FISH GUY", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { colorScheme: "dark", themeColor: "#0A0A0A" };

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-root">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <CartProvider>
        <MusicPlayerProvider>
          <div className="site-shell">
            <FestiveRibbon />
            <SiteHeader />
            <span id="main-content" tabIndex={-1} />
            {children}
            <SiteFooter />
          </div>
          <MiniPlayer />
          <CartBar />
          <SiteBottomNav />
          <CartToast />
          <WhatsAppFloat />
          <FestivePopup />
          <AdPopup />
          <PwaBoot />
          <SourceCapture />
          <MetaPixel />
          <ConsentBanner />
        </MusicPlayerProvider>
      </CartProvider>
    </div>
  );
}
