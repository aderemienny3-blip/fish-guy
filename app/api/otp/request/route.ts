import { NextResponse } from "next/server";
import { requestOtp } from "@/lib/otp";
import { allow } from "@/lib/rate-limit";

export async function POST(req: Request) {
  // Limit per visitor, so one person cannot run up SMS and WhatsApp costs by trying many numbers.
  if (!(await allow("otp", 6, 10 * 60))) return NextResponse.json({ error: "Too many codes requested. Try again in a few minutes." }, { status: 429 });
  const { phone } = await req.json().catch(() => ({}));
  const result = await requestOtp(String(phone ?? ""));
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
