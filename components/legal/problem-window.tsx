import Link from "next/link";
import { BUSINESS } from "@/lib/business";

/** Tells the customer how long they have to report a problem. The number comes from lib/business.ts. */
export function ProblemWindow({ className = "field-note" }: { className?: string }) {
  const h = BUSINESS.reportWindowHours;
  return (
    <p className={className}>
      Something wrong with your order? Tell us within {h} hours of delivery, with a photo if you can. <Link href="/delivery-refunds">How refunds work</Link>
    </p>
  );
}
