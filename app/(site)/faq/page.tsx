import Link from "next/link";
import type { Metadata } from "next";
import { LegalPage, Section } from "@/components/legal/legal-page";
import { JsonLd } from "@/components/seo/json-ld";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = {
  title: "Questions and answers | Fish Guy",
  description: "Delivery, payment, frozen food care, weight and what to do if something is wrong with your order.",
  openGraph: { title: "Questions and answers | Fish Guy", description: "Delivery, payment, frozen food care and refunds, answered." },
};

export default function Faq() {
  const h = BUSINESS.reportWindowHours;
  const qa: { q: string; a: string }[] = [
    { q: "Where do you deliver?", a: "We deliver across Lagos. Delivery fees depend on your area and are shown before you pay. Some areas get free delivery above a set order value, shown at checkout when it applies." },
    { q: "How do I choose a delivery time?", a: "Pick a day and a time slot at checkout. An order needs at least 2 hours to pack, so slots that are too soon are not offered." },
    { q: "How do I pay?", a: "Securely with Paystack at checkout. An order that is not paid within 30 minutes is released and the items go back to stock." },
    { q: "What if I am not at home when the rider arrives?", a: "Our rider calls you on arrival. If nobody can be reached we will contact you to agree a new time. Frozen food cannot wait long, so please answer the phone during your slot." },
    { q: "How should I store my order?", a: "Put it in the freezer as soon as it arrives. Do not refreeze food that has fully thawed." },
    { q: "Is the weight exact?", a: "Products are sold by weight or by pack, as shown on each product page. Natural variation can make the actual weight slightly different from the stated one." },
    { q: "What if something is missing, wrong, damaged or thawed?", a: `Tell us within ${h} hours of delivery. Send your order number and a photo if you can through the contact page. If the problem is confirmed we replace the item or refund it, to your original payment method.` },
    { q: "Can I cancel an order?", a: "Contact us as early as possible, before the order is packed. If you paid and we could not fill your order, for example because stock ran out, we refund you in full." },
  ];
  return (
    <LegalPage eyebrow="QUESTIONS" title="Questions and answers" intro="The things customers ask us most.">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) }} />
      {qa.map((x) => (<Section key={x.q} title={x.q}><p>{x.a}</p></Section>))}
      <p>More detail: <Link href="/delivery-refunds">delivery, cold chain and refunds</Link>. Still stuck? <Link href="/contact">Contact us</Link>.</p>
    </LegalPage>
  );
}
