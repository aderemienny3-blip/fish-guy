"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { OWNER_ONLY, requireAdmin } from "@/lib/admin/auth";
import { newTotpSecret, verifyTotp } from "@/lib/admin/totp";
import { audit } from "@/lib/audit";

const BACK = "/admin/security";
const val = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/** Makes a fresh secret for the signed-in person. Two-step sign-in is not on until they confirm a code. */
export async function beginTwoStep() {
  const me = await requireAdmin();
  if (me.totpEnabledAt) redirect(BACK);
  await db.adminUser.update({ where: { id: me.id }, data: { totpSecret: newTotpSecret(), totpLastStep: null } });
  redirect(BACK);
}

export async function confirmTwoStep(fd: FormData) {
  const me = await requireAdmin();
  if (me.totpEnabledAt || !me.totpSecret) redirect(BACK);
  const step = verifyTotp(me.totpSecret!, val(fd, "code"), null);
  if (step === null) redirect(`${BACK}?error=${encodeURIComponent("That code is not right. Check the key in your app and try again.")}`);
  await db.adminUser.update({ where: { id: me.id }, data: { totpEnabledAt: new Date(), totpLastStep: step } });
  await audit(me, "Turned on two-step sign-in", me.email);
  redirect(`${BACK}?saved=1`);
}

/** Turning it off needs a current code, so a stolen open session cannot remove the protection. */
export async function disableTwoStep(fd: FormData) {
  const me = await requireAdmin();
  if (!me.totpEnabledAt || !me.totpSecret) redirect(BACK);
  const step = verifyTotp(me.totpSecret!, val(fd, "code"), me.totpLastStep);
  if (step === null) redirect(`${BACK}?error=${encodeURIComponent("Enter a current code from your app to turn it off.")}`);
  await db.adminUser.update({ where: { id: me.id }, data: { totpEnabledAt: null, totpSecret: null, totpLastStep: null } });
  await audit(me, "Turned off two-step sign-in", me.email);
  redirect(`${BACK}?saved=1`);
}

/** For a team member who lost their phone. Only the owner can do this. */
export async function resetStaffTwoStep(fd: FormData) {
  const me = await requireAdmin(OWNER_ONLY);
  const id = val(fd, "id");
  const u = await db.adminUser.findUnique({ where: { id }, select: { id: true, email: true } });
  if (!u) redirect(BACK);
  await db.adminUser.update({ where: { id: u!.id }, data: { totpEnabledAt: null, totpSecret: null, totpLastStep: null } });
  await audit(me, "Reset two-step sign-in", u!.email);
  redirect(`${BACK}?saved=1`);
}
