// Removes "except Ikorodu" from the site wording. Which areas you deliver to is set by the delivery zones in Admin → Delivery.
import fs from "node:fs";
let problems = 0;
function patch(file, steps) {
  if (!fs.existsSync(file)) { console.log(`SKIP ${file} (not found)`); problems++; return; }
  const raw = fs.readFileSync(file, "utf8");
  const crlf = raw.includes("\r\n");
  let src = raw.replace(/\r\n/g, "\n");
  let changed = false;
  for (const { label, from, to } of steps) {
    if (src.includes(to)) { console.log(`ok   ${file}: ${label} (already done)`); continue; }
    if (!src.includes(from)) { console.log(`SKIP ${file}: ${label} (anchor not found)`); problems++; continue; }
    src = src.split(from).join(to); changed = true; console.log(`done ${file}: ${label}`);
  }
  if (changed) fs.writeFileSync(file, crlf ? src.replace(/\n/g, "\r\n") : src);
}
patch("app/(site)/category/[slug]/page.tsx", [{ label: "wording", from: "Delivered cold across Lagos, except Ikorodu.", to: "Delivered cold across Lagos, including Ikorodu." }]);
patch("app/(site)/delivery-refunds/page.tsx", [{ label: "wording", from: "We deliver across Lagos, except Ikorodu and its local council development areas.", to: "We deliver across Lagos, including Ikorodu. Pick your area at checkout to see the delivery fee." }]);
patch("app/(site)/festive/page.tsx", [{ label: "wording", from: "Choose delivery across Lagos (except Ikorodu) or collect from our store.", to: "Choose delivery across Lagos or collect from our store." }]);
patch("app/(site)/shop/[productSlug]/page.tsx", [{ label: "wording", from: "Delivered cold across Lagos, except Ikorodu", to: "Delivered cold across Lagos, including Ikorodu" }]);
patch("app/(site)/shop/page.tsx", [{ label: "wording", from: "Delivery across Lagos, except Ikorodu.", to: "Delivery across Lagos, including Ikorodu." }]);
patch("components/shop/storefront-home.tsx", [
  { label: "steps wording", from: "We deliver across Lagos, except Ikorodu.", to: "We deliver across Lagos, including Ikorodu." },
  { label: "note wording", from: "Delivery across Lagos, except Ikorodu.", to: "Delivery across Lagos, including Ikorodu." },
]);
patch("components/shop/checkout-client.tsx", [{ label: "wording", from: "We deliver across Lagos, except Ikorodu.", to: "We deliver across Lagos, including Ikorodu." }]);
console.log(problems ? `\n${problems} step(s) skipped. Send me the SKIP lines.` : "\nAll done.");
