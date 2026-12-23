"use server";

import { checkLinkPassword, clientIp } from "@/lib/caleto/link-password-limit";
import { passwordCookieValue } from "@/lib/caleto/password-cookie";
import { prisma } from "@/lib/prisma";
import { cookies, headers } from "next/headers";

export async function verifyPassword(_prevState: any, data: FormData) {
  const dashboardId = data.get("dashboardId") as string;
  const password = data.get("password") as string;

  const dashboard = await prisma.dashboard.findUnique({
    where: { id: dashboardId },
  });

  if (!dashboard) {
    return { error: "Dashboard not found" };
  }

  // Caleto: same guessing limits as protected links, and the cookie holds a
  // server signature, not the password.
  const { ok, blocked } = await checkLinkPassword({
    linkId: `dash_${dashboard.id}`,
    ip: clientIp(await headers()),
    given: password,
    real: dashboard.password,
  });
  if (!ok) {
    return {
      error: blocked
        ? "Too many attempts. Please try again in a few minutes."
        : "Invalid password",
    };
  }

  (await cookies()).set(
    `dub_password_${dashboardId}`,
    await passwordCookieValue(dashboard.id, password),
    {
      path: "/",
      httpOnly: true,
      secure: true,
    },
  );

  return true;
}
