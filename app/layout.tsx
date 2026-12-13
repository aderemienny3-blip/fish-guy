import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Fonts are files in this project (app/fonts), so the site never waits on Google and works the same everywhere.
// Display: Fraunces, an editorial serif for headings and the wordmark. Body: Inter, a clean sans for everything else.
const display = localFont({
  src: "./fonts/fraunces-latin-wght-normal.woff2",
  variable: "--font-display-loaded",
  weight: "100 900",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});

const body = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-body-loaded",
  weight: "100 900",
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  title: "Fish Guy | Frozen food delivered across Lagos",
  description: "Frozen fish, turkey and chicken delivered across Lagos, with independent music from Fish Guy Sounds.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
