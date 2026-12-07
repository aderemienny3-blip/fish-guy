import { BUSINESS } from "@/lib/business";

/** Shows only the contact details you filled in on lib/business.ts. Nothing is ever made up. */
export function FooterContact() {
  const wa = BUSINESS.whatsapp.replace(/\D/g, "");
  const bits = [
    BUSINESS.phone && <a key="p" href={`tel:${BUSINESS.phone.replace(/[^\d+]/g, "")}`}>{BUSINESS.phone}</a>,
    wa && <a key="w" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>,
    BUSINESS.email && <a key="e" href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>,
  ].filter(Boolean);
  if (bits.length === 0 && !BUSINESS.address) return null;
  return (
    <p className="footer-contact">
      {BUSINESS.address && <span>{BUSINESS.address}</span>}
      {BUSINESS.address && bits.length > 0 && <span aria-hidden="true"> · </span>}
      {bits.map((b, i) => <span key={i}>{i > 0 && <span aria-hidden="true"> · </span>}{b}</span>)}
    </p>
  );
}
