"use server";

import { redirect } from "next/navigation";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { allow } from "@/lib/rate-limit";
import { normalizeNgPhone } from "@/lib/phone";
import { sendTemplateMessage, whatsappConfigured } from "@/lib/whatsapp";
import { testTermii } from "@/lib/launch-check";

const BACK = "/admin/launch";
const go = (k: "ok" | "error", m: string): never => redirect(`${BACK}?${k}=${encodeURIComponent(m)}`);

/** Sends a real login-code message to a number you type, so you can see if WhatsApp login codes work. */
export async function testWhatsAppCode(fd: FormData) {
  await requireAdmin(MANAGERS);
  if (!(await allow("launch-test", 10, 3600))) go("error", "Too many tests. Try again in an hour.");
  const phone = normalizeNgPhone(String(fd.get("phone") ?? ""));
  if (!phone) go("error", "Enter a valid Nigerian phone number.");
  if (!whatsappConfigured()) go("error", "WhatsApp is not set up yet (WHATSAPP_TOKEN and WHATSAPP_PHONE_ID).");
  const withButton = process.env.WHATSAPP_OTP_BUTTON !== "false";
  const code = "123456";
  const r = await sendTemplateMessage(phone!.replace(/\D/g, ""), process.env.WHATSAPP_OTP_TEMPLATE || "fish_guy_login_code", [code], withButton ? code : undefined);
  r.ok ? go("ok", "WhatsApp accepted the test login code. Check the phone (the code 123456 is only a test).") : go("error", `WhatsApp refused it: ${(r.error ?? "unknown reason").slice(0, 250)}`);
}

export async function testSms(fd: FormData) {
  await requireAdmin(MANAGERS);
  if (!(await allow("launch-test", 10, 3600))) go("error", "Too many tests. Try again in an hour.");
  const phone = normalizeNgPhone(String(fd.get("phone") ?? ""));
  if (!phone) go("error", "Enter a valid Nigerian phone number.");
  const r = await testTermii(phone!.replace(/\D/g, ""));
  r.ok ? go("ok", `Termii accepted the test SMS (${r.detail}).`) : go("error", `Termii refused it: ${r.detail}`);
}
