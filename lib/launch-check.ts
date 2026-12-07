import { db } from "@/lib/db";
import { BUSINESS } from "@/lib/business";

export type State = "ok" | "warn" | "fail";
export type Check = { group: string; label: string; state: State; fix?: string };

const has = (n: string) => !!(process.env[n] ?? "").trim();
const mk = (group: string, label: string, state: State, fix?: string): Check => ({ group, label, state, fix });
const need = (group: string, label: string, name: string, fix: string): Check => mk(group, label, has(name) ? "ok" : "fail", has(name) ? undefined : `${fix} (Vercel setting: ${name})`);

/** A short human wording for how long ago something happened. */
export function ago(d: Date, now = new Date()): string {
  const m = Math.max(0, Math.round((now.getTime() - d.getTime()) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} hours ago` : `${Math.round(h / 24)} days ago`;
}

/** Everything the site can honestly check about itself. It never shows a secret value, only whether it is set. */
export async function runChecks(now = new Date()): Promise<Check[]> {
  const out: Check[] = [];
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  out.push(mk("Site", "Public address", /^https:\/\/(?!localhost)/.test(url) ? "ok" : "fail", /^https:\/\/(?!localhost)/.test(url) ? undefined : "Set NEXT_PUBLIC_SITE_URL to your live address, starting with https:// (for example https://fish-guy-kappa.vercel.app)."));
  const sec = process.env.AUTH_SECRET ?? "";
  out.push(mk("Site", "Sign-in secret", sec.length >= 32 ? "ok" : "fail", sec.length >= 32 ? undefined : "Set AUTH_SECRET to a long random text (32 or more characters). Customers and admins cannot sign in safely without it."));
  out.push(need("Site", "Database direct link", "DATABASE_URL_UNPOOLED", "Add the Neon direct (non-pooled) connection string"));
  out.push(need("Site", "File storage (photos, music)", "BLOB_READ_WRITE_TOKEN", "In Vercel open Storage, create a Blob store and connect it to this project"));

  const pk = process.env.PAYSTACK_SECRET_KEY ?? "";
  out.push(mk("Payments", "Paystack key", pk.startsWith("sk_live_") ? "ok" : pk.startsWith("sk_test_") ? "warn" : "fail",
    pk.startsWith("sk_live_") ? undefined : pk.startsWith("sk_test_") ? "This is a TEST key: no real money is taken. Replace it with the sk_live_ key from Paystack when you are ready to sell." : "Add your Paystack secret key (PAYSTACK_SECRET_KEY) from the Paystack dashboard, under Settings, API keys."));

  out.push(need("Email", "Email sending (Resend)", "RESEND_API_KEY", "Create a free account at resend.com, verify your sending domain, and paste the API key"));
  out.push(need("Email", "Email sender address", "NOTIFY_FROM", "Set it to an address on your verified domain, like \"Fish Guy <orders@yourdomain.com>\""));
  out.push(need("Email", "Where error alerts go", "ADMIN_ALERT_EMAIL", "Set it to your own email so you hear when something breaks"));

  out.push(need("Scheduler", "Scheduler password", "CRON_SECRET", "Make up a long random text and set it, then use the same text in your scheduler"));
  let last: Date | null = null;
  try { last = (await db.storeSettings.findUnique({ where: { id: 1 }, select: { lastCronAt: true } }))?.lastCronAt ?? null; } catch { /* table not migrated yet */ }
  if (!last) out.push(mk("Scheduler", "Scheduler is calling the site", "fail", "It has never run. Create a job at cron-job.org that opens https://YOUR-SITE/api/cron/tick every 5 minutes, with the header Authorization: Bearer YOUR_CRON_SECRET. Until then unpaid orders never expire, and payment reminders, reorder nudges and review requests never go out."));
  else {
    const mins = (now.getTime() - last.getTime()) / 60000;
    out.push(mk("Scheduler", `Scheduler is calling the site (last: ${ago(last, now)})`, mins <= 15 ? "ok" : "fail", mins <= 15 ? undefined : "It has stopped. Check the job at cron-job.org is on and the password matches CRON_SECRET."));
  }

  out.push(need("WhatsApp", "WhatsApp connection (token)", "WHATSAPP_TOKEN", "In Meta Business, WhatsApp, API setup, create a permanent token for a system user"));
  out.push(need("WhatsApp", "WhatsApp phone number ID", "WHATSAPP_PHONE_ID", "Copy the Phone number ID from Meta, WhatsApp, API setup"));
  out.push(need("WhatsApp", "Number that gets new-order alerts", "WHATSAPP_ALERT_TO", "Your own WhatsApp number with country code, like 2348012345678"));
  out.push(mk("WhatsApp", "Replies and STOP requests (webhook)", has("WHATSAPP_VERIFY_TOKEN") && has("WHATSAPP_APP_SECRET") ? "ok" : "warn", has("WHATSAPP_VERIFY_TOKEN") && has("WHATSAPP_APP_SECRET") ? undefined : "Without this, customers who reply STOP are not recorded. Set WHATSAPP_VERIFY_TOKEN and WHATSAPP_APP_SECRET and point the Meta webhook at /api/whatsapp/webhook."));

  const wa = has("WHATSAPP_TOKEN") && has("WHATSAPP_PHONE_ID");
  const sms = has("TERMII_API_KEY") && has("TERMII_SENDER_ID");
  out.push(mk("Login codes", "Customer sign-in code delivery", wa || sms ? "ok" : "fail", wa || sms ? (wa && !sms ? "Works by WhatsApp. Add Termii as a backup for people without WhatsApp." : undefined) : "Customers cannot sign in. Set up WhatsApp (and its login-code template fish_guy_login_code, an Authentication template) or Termii SMS (TERMII_API_KEY and TERMII_SENDER_ID, with the sender name approved by Termii)."));
  if (wa && !sms) out[out.length - 1].state = "warn";
  out.push(mk("Login codes", "Sign in with Google", has("AUTH_GOOGLE_ID") && has("AUTH_GOOGLE_SECRET") ? "ok" : "warn", has("AUTH_GOOGLE_ID") && has("AUTH_GOOGLE_SECRET") ? undefined : "Optional. Set AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET from Google Cloud to show the Google button."));

  out.push(mk("Business details", "Contact phone or WhatsApp", BUSINESS.phone || BUSINESS.whatsapp ? "ok" : "warn", BUSINESS.phone || BUSINESS.whatsapp ? undefined : "Fill phone and whatsapp in lib/business.ts, then push. Customers need a number to reach you."));
  out.push(mk("Business details", "Address", BUSINESS.address ? "ok" : "warn", BUSINESS.address ? undefined : "Fill address in lib/business.ts. Pickup and trust both need it."));
  out.push(mk("Business details", "Support email", BUSINESS.email ? "ok" : "warn", BUSINESS.email ? undefined : "Fill email in lib/business.ts."));
  out.push(mk("Business details", "Floating WhatsApp button number", has("NEXT_PUBLIC_WHATSAPP") ? "ok" : "warn", has("NEXT_PUBLIC_WHATSAPP") ? undefined : "Set NEXT_PUBLIC_WHATSAPP (digits with country code) for the WhatsApp chat button."));

  try {
    const [zones, slots, products, noPhoto, noDesc, noSize] = await Promise.all([
      db.deliveryZone.findMany({ where: { active: true, isPickup: false }, select: { name: true, feeKobo: true } }),
      db.deliverySlot.count({ where: { active: true } }),
      db.product.count({ where: { active: true, isAddOn: false } }),
      db.product.count({ where: { active: true, imageUrl: null } }),
      db.product.count({ where: { active: true, OR: [{ description: null }, { description: "" }] } }),
      db.product.count({ where: { active: true, isAddOn: false, OR: [{ sizeGuide: null }, { sizeGuide: "" }] } }),
    ]);
    out.push(mk("Delivery and shop", "Delivery areas", zones.length > 0 ? "ok" : "fail", zones.length > 0 ? undefined : "Add at least one delivery area with a fee in Admin, Delivery. Without one nobody can check out for delivery."));
    out.push(mk("Delivery and shop", "Ikorodu delivery area", zones.some((z) => /ikorodu/i.test(z.name)) ? "ok" : "warn", zones.some((z) => /ikorodu/i.test(z.name)) ? undefined : "You say you deliver to Ikorodu, but there is no active area named Ikorodu. Add it in Admin, Delivery, with a fee."));
    out.push(mk("Delivery and shop", "Delivery time slots", slots > 0 ? "ok" : "fail", slots > 0 ? undefined : "Add at least one time slot in Admin, Delivery."));
    out.push(mk("Delivery and shop", "Products on sale", products > 0 ? "ok" : "fail", products > 0 ? undefined : "Add your products in Admin, Products."));
    out.push(mk("Delivery and shop", `Products with a photo (${Math.max(0, products - noPhoto)} of ${products})`, noPhoto === 0 ? "ok" : "warn", noPhoto === 0 ? undefined : `${noPhoto} product(s) show "photo coming soon". Upload photos in Admin, Products.`));
    out.push(mk("Delivery and shop", "Products with a description", noDesc === 0 ? "ok" : "warn", noDesc === 0 ? undefined : `${noDesc} product(s) have no description. Say what the fish is and how people cook it.`));
    out.push(mk("Delivery and shop", "Products with a size guide", noSize === 0 ? "ok" : "warn", noSize === 0 ? undefined : `${noSize} product(s) have no size guide (what a customer gets per kg or pack).`));
  } catch {
    out.push(mk("Delivery and shop", "Database check", "fail", "The site could not read the database. Check DATABASE_URL and run the migrations."));
  }

  try {
    const since = new Date(now.getTime() - 7 * 86_400_000);
    const bad = await db.messageLog.groupBy({ by: ["kind", "channel"], where: { ok: false, createdAt: { gte: since } }, _count: { _all: true }, orderBy: { _count: { kind: "desc" } }, take: 6 });
    for (const b of bad) {
      const e = await db.messageLog.findFirst({ where: { ok: false, kind: b.kind, createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, select: { error: true } });
      out.push(mk("Messages that failed this week", `${b.channel === "EMAIL" ? "Email" : "WhatsApp"}: ${b.kind} (${b._count._all} failed)`, "fail", `Latest reason: ${e?.error ?? "no reason recorded"}`));
    }
  } catch { /* message log not available */ }
  return out;
}

/** Sends one SMS through Termii and says what Termii answered. Used only by the test button. */
export async function testTermii(to: string): Promise<{ ok: boolean; detail: string }> {
  if (!has("TERMII_API_KEY") || !has("TERMII_SENDER_ID")) return { ok: false, detail: "TERMII_API_KEY or TERMII_SENDER_ID is not set." };
  try {
    const res = await fetch("https://api.ng.termii.com/api/sms/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, from: process.env.TERMII_SENDER_ID, sms: "Fish Guy test: SMS sending works.", type: "plain", channel: process.env.TERMII_CHANNEL ?? "dnd", api_key: process.env.TERMII_API_KEY }),
    });
    const j = (await res.json().catch(() => ({}))) as { message?: string };
    return { ok: res.ok, detail: (j.message ?? `HTTP ${res.status}`).slice(0, 200) };
  } catch (e) {
    return { ok: false, detail: String(e instanceof Error ? e.message : e).slice(0, 200) };
  }
}
