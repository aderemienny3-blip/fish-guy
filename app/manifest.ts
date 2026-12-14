import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    // The name is what shows under the logo on the phone's opening screen, in the app list and when installing.
    name: "FISH GUY",
    short_name: "FISH GUY",
    description: "Frozen fish, turkey and chicken delivered across Lagos.",
    // The installed app opens on the homepage.
    start_url: "/",
    // The id is what phones use to recognise this app. It was "/shop" while the start address was "/shop",
    // so keeping it means copies that are already installed update instead of being treated as a second app.
    id: "/shop",
    scope: "/",
    display: "standalone",
    background_color: "#0A0A0A",
    theme_color: "#0A0A0A",
    orientation: "portrait",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Shop", url: "/shop" },
      { name: "My orders", url: "/orders" },
      { name: "Fish Guy Sounds", url: "/sounds" },
    ],
  };
}
