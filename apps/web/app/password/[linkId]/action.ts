"use server";

import { shouldApplyRateLimit } from "@/lib/api/environment";
import {
  isLinkPasswordBlocked,
  recordWrongLinkPassword,
} from "@/lib/caleto/link-password-limit";
import { prismaEdge } from "@/lib/prisma/edge";
import { cookies } from "next/headers";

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

  // Caleto: refuse while the per-link cap of wrong guesses is reached,
  // even for the right password, so guessing gains nothing.
  if (shouldApplyRateLimit && (await isLinkPasswordBlocked(link.id))) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }

  const validPassword = !!realPassword && password === realPassword;

  if (validPassword) {
    (await cookies()).set(`dub_password_${link.id}`, password, {
      path: `/${link.key}`,
      httpOnly: true,
      secure: true,
    });
    return true;
  }

  if (shouldApplyRateLimit) {
    await recordWrongLinkPassword(link.id);
  }

  return { error: "Invalid password" };
}
