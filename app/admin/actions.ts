"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/admin/password";
import { COOKIE, SESSION_SECONDS, signSession } from "@/lib/admin/session";
import { PENDING_COOKIE, PENDING_SECONDS, signPending, verifyPending } from "@/lib/admin/pending";
import { verifyTotp } from "@/lib/admin/totp";
import { allow } from "@/lib/rate-limit";

const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;
const secure = process.env.NODE_ENV === "production";

async function failure(userId: string, failed: number) {
  await db.adminUser.update({
    where: { id: userId },
    data: failed >= MAX_FAILURES ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } : { failedLogins: failed },
  });
}

async function startSession(userId: string) {
  await db.adminUser.update({ where: { id: userId }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  const jar = await cookies();
  jar.delete(PENDING_COOKIE);
  jar.set(COOKIE, signSession(userId), { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: SESSION_SECONDS });
  redirect("/admin");
}

export async function login(formData: FormData) {
  if (!(await allow("admin-login", 20, 15 * 60))) redirect("/admin/login?error=locked");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = email ? await db.adminUser.findUnique({ where: { email } }) : null;
  if (user?.lockedUntil && user.lockedUntil > new Date()) redirect("/admin/login?error=locked");

  // Always run the hash check so a missing account takes as long as a real one.
  const valid = verifyPassword(password, user?.passwordHash);
  if (!user || !user.active || !valid) {
    if (user) await failure(user.id, user.failedLogins + 1);
    redirect("/admin/login?error=invalid");
  }

  // Two-step sign-in: password is right, now ask for the authenticator code.
  if (user.totpEnabledAt && user.totpSecret) {
    (await cookies()).set(PENDING_COOKIE, signPending(user.id), { httpOnly: true, secure, sameSite: "lax", path: "/admin", maxAge: PENDING_SECONDS });
    redirect("/admin/login?step=code");
  }
  await startSession(user.id);
}

export async function verifyLoginCode(formData: FormData) {
  if (!(await allow("admin-login", 20, 15 * 60))) redirect("/admin/login?error=locked");
  const pending = (await cookies()).get(PENDING_COOKIE)?.value;
  const uid = pending ? verifyPending(pending) : null;
  if (!uid) redirect("/admin/login?error=expired");
  const user = await db.adminUser.findUnique({ where: { id: uid! } });
  if (!user || !user.active || !user.totpSecret || !user.totpEnabledAt) redirect("/admin/login");
  if (user!.lockedUntil && user!.lockedUntil > new Date()) redirect("/admin/login?error=locked");

  const step = verifyTotp(user!.totpSecret!, String(formData.get("code") ?? ""), user!.totpLastStep);
  if (step === null) {
    await failure(user!.id, user!.failedLogins + 1);
    redirect("/admin/login?step=code&error=code");
  }
  await db.adminUser.update({ where: { id: user!.id }, data: { totpLastStep: step } });
  await startSession(user!.id);
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/admin/login");
}
