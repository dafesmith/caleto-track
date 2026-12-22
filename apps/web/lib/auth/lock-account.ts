import { prisma } from "@/lib/prisma";
import { User } from "@prisma/client";
import { LOGIN_LOCK_DURATION_MS, MAX_LOGIN_ATTEMPTS } from "./constants";

export const incrementLoginAttempts = async (
  user: Pick<User, "id" | "email">,
) => {
  const { invalidLoginAttempts, lockedAt } = await prisma.user.update({
    where: { id: user.id },
    data: {
      invalidLoginAttempts: {
        increment: 1,
      },
    },
    select: {
      lockedAt: true,
      invalidLoginAttempts: true,
    },
  });

  if (!lockedAt && invalidLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        lockedAt: new Date(),
      },
    });

    // TODO:
    // Send email to user that their account has been locked
  }

  return {
    invalidLoginAttempts,
    lockedAt,
  };
};

export const exceededLoginAttemptsThreshold = (
  user: Pick<User, "invalidLoginAttempts">,
) => {
  return user.invalidLoginAttempts >= MAX_LOGIN_ATTEMPTS;
};

// Caleto: true while a lock is still running (set less than
// LOGIN_LOCK_DURATION_MS ago).
export const isLoginLocked = (user: { lockedAt?: Date | null }) =>
  !!user.lockedAt &&
  Date.now() - new Date(user.lockedAt).getTime() < LOGIN_LOCK_DURATION_MS;

// Caleto: once a lock has run out (or the counter is full with no lock
// time, e.g. data from before this fix), start counting from zero again.
export const clearExpiredLoginLock = async (
  user: Pick<User, "id" | "invalidLoginAttempts" | "lockedAt">,
) => {
  const stale =
    (user.lockedAt && !isLoginLocked(user)) ||
    (!user.lockedAt && exceededLoginAttemptsThreshold(user));
  if (!stale) return user;
  await prisma.user.update({
    where: { id: user.id },
    data: { invalidLoginAttempts: 0, lockedAt: null },
  });
  return { ...user, invalidLoginAttempts: 0, lockedAt: null };
};
