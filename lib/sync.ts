import { sendEmail } from "@/lib/notify";

export const SYNC_STATUS = ["NEW", "QUOTED", "AGREED", "DECLINED"] as const;
export const SYNC_LABEL: Record<string, string> = { NEW: "New", QUOTED: "Quote sent", AGREED: "Agreed", DECLINED: "Declined" };
export const SYNC_USES = ["Video or film", "Advert or brand content", "Social media content", "TV, radio or streaming show", "Game or app", "Event or live use", "Other"] as const;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Emails the people listed in ADMIN_ALERT_EMAIL. Silent if none are set. */
export async function emailAdmins(subject: string, lines: string[]) {
  const to = (process.env.ADMIN_ALERT_EMAIL ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (to.length === 0) return false;
  return sendEmail(to, subject, `<div style="font-family:Arial,sans-serif;max-width:520px">${lines.map((l) => `<p>${esc(l)}</p>`).join("")}</div>`);
}
