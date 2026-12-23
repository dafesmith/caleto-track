"use server";

import { shouldApplyRateLimit } from "@/lib/api/environment";
import { checkLinkPassword, clientIp } from "@/lib/caleto/link-password-limit";
import { passwordCookieValue } from "@/lib/caleto/password-cookie";
import { prismaEdge } from "@/lib/prisma/edge";
import { cookies, headers } from "next/headers";

export async function verifyPassword(_prevState: any, data: FormData) {
  const linkId = data.get("linkId") as string;
  const password = data.get("password") as string;

  const link = await prismaEdge.link.findUnique({
    where: {
      id: linkId,
    },
  });
  if (!link) {
    return { error: "Link not found" };
  }

  const { password: realPassword } = link;

  // Caleto: guessing limits (lib/caleto/link-password-limit.ts). While a
  // visitor is capped, even the right password is refused.
  const { ok, blocked } = shouldApplyRateLimit
    ? await checkLinkPassword({
        linkId: link.id,
        ip: clientIp(await headers()),
        given: password,
        real: realPassword,
      })
    : { ok: !!realPassword && password === realPassword, blocked: false };

  if (ok) {
    (await cookies()).set(
      `dub_password_${link.id}`,
      await passwordCookieValue(link.id, password),
      {
        path: `/${link.key}`,
        httpOnly: true,
        secure: true,
      },
    );
    return true;
  }

  if (blocked) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }

  return { error: "Invalid password" };
}
