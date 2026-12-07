// Fish Guy kit 12: site review fixes. Safe to run more than once.
import fs from "node:fs";
let failed = false;
const say = (m) => console.log(m);
function edit(file, label, fn) {
  if (!fs.existsSync(file)) { failed = true; return say(`MISSING  ${file}: file not found`); }
  const src = fs.readFileSync(file, "utf8");
  const out = fn(src);
  if (out === "done") return say(`already done  ${file} (${label})`);
  if (out === null) { failed = true; return say(`MISSING  ${file}: ${label}`); }
  fs.writeFileSync(file, out);
  say(`patched  ${file} (${label})`);
}
const addImport = (s, line) => { const i = s.search(/^import /m); return i < 0 ? null : s.slice(0, i) + line + "\n" + s.slice(i); };

edit("components/music/site-shell.tsx", "nav, footer contact, FAQ link", (s) => {
  if (s.includes("FooterContact")) return "done";
  const nav = '        <Link href="/" className="nav-link">Shop</Link>\n        <Link href="/shop?category=fish" className="nav-link">Frozen Fish</Link>\n';
  const p = '      <p>{music ? "Frozen food for Lagos. Independent sounds for the kitchen." : "Frozen food for Lagos."}</p>\n';
  const link = '            <Link href="/delivery-refunds">Delivery &amp; refunds</Link>\n';
  if (!s.includes(nav) || !s.includes(p) || !s.includes(link)) return null;
  let o = s.replace(nav, '        <Link href="/shop" className="nav-link">Shop</Link>\n');
  o = o.replace(p, p + "      <FooterContact />\n");
  o = o.replace(link, link + '            <Link href="/faq">Questions</Link>\n');
  o = addImport(o, "import { FooterContact } from '@/components/legal/footer-contact'");
  return addImport(o, "import '@/components/shop/shop-extras.css'");
});

edit("components/shop/product-card.tsx", "short description on the card", (s) => {
  if (s.includes("product-blurb")) return "done";
  const a = '        <p className="product-price">';
  if (!s.includes(a)) return null;
  const o = s.replace(a, '        {(product.sizeGuide || product.description) && <p className="product-blurb">{(product.sizeGuide || product.description || "").slice(0, 140)}</p>}\n' + a);
  return addImport(o, 'import "@/components/shop/shop-extras.css";');
});

edit("app/(site)/sounds/page.tsx", "hide thin chart and trending rows", (s) => {
  if (s.includes("chart.length >= 5") && s.includes("data.trending.length >= 5")) return "done";
  const a = "{chart.length > 0 && (", b = "{data.trending.length > 0 && (";
  if (!s.includes(a) && !s.includes("chart.length >= 5")) return null;
  if (!s.includes(b) && !s.includes("data.trending.length >= 5")) return null;
  return s.replace(a, "{chart.length >= 5 && (").replace(b, "{data.trending.length >= 5 && (");
});

edit("app/(site)/layout.tsx", "share image, twitter card, drop keywords", (s) => {
  if (s.includes("og-image.png")) return "done";
  if (!s.includes('images: ["/icons/icon-512.png"]')) return null;
  let o = s.replace('images: ["/icons/icon-512.png"]', 'images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Fish Guy: frozen food delivered across Lagos" }]');
  o = o.replace(/^\s*keywords: \[.*\],\n/m, "");
  o = o.replace("  icons: {", '  twitter: { card: "summary_large_image", images: ["/og-image.png"] },\n  icons: {');
  return o;
});

edit("app/(site)/delivery-refunds/page.tsx", "page description", (s) => {
  if (s.includes("description:")) return "done";
  const a = 'export const metadata = { title: "Delivery, cold chain and refunds | Fish Guy" };';
  if (!s.includes(a)) return null;
  return s.replace(a, 'export const metadata = {\n  title: "Delivery, cold chain and refunds | Fish Guy",\n  description: "Where and when Fish Guy delivers, how frozen food stays cold, and how refunds work if something is wrong.",\n  openGraph: { title: "Delivery, cold chain and refunds | Fish Guy", description: "Where and when Fish Guy delivers, how frozen food stays cold, and how refunds work." },\n};');
});

edit("app/(site)/contact/page.tsx", "page description", (s) => {
  if (s.includes("description:")) return "done";
  const a = 'export const metadata = { title: "Contact | Fish Guy" };';
  if (!s.includes(a)) return null;
  return s.replace(a, 'export const metadata = { title: "Contact | Fish Guy", description: "Contact Fish Guy about an order, delivery in Lagos, or bulk and business orders." };');
});

edit("components/shop/checkout-client.tsx", "problem window note", (s) => {
  if (s.includes("ProblemWindow")) return "done";
  const a = /(<p className="field-note span-2">\{isPickup \? "Slots need at least 2 hours to pack your order\." : "We deliver across Lagos\. Slots need at least 2 hours to pack your order\."\}<\/p>\n)/;
  if (!a.test(s)) return null;
  const o = s.replace(a, '$1          <ProblemWindow className="field-note span-2" />\n');
  return addImport(o, 'import { ProblemWindow } from "@/components/legal/problem-window";');
});

edit("app/(site)/order/[reference]/page.tsx", "problem window note", (s) => {
  if (s.includes("ProblemWindow")) return "done";
  const a = "      <h1>{LABEL[order.status] ?? order.status}</h1>\n";
  if (!s.includes(a)) return null;
  const o = s.replace(a, a + "      {PAID_STATES.has(order.status) && <ProblemWindow className=\"utility-intro\" />}\n");
  return addImport(o, 'import { ProblemWindow } from "@/components/legal/problem-window";');
});

edit("app/sitemap.ts", "FAQ in sitemap", (s) => {
  if (s.includes('"/faq"')) return "done";
  if (!s.includes('"/delivery-refunds",')) return null;
  return s.replace('"/delivery-refunds",', '"/delivery-refunds", "/faq",');
});

say(failed ? "\nSome steps could not be applied. Send me the MISSING lines." : "\nAll done.");
process.exit(failed ? 1 : 0);
