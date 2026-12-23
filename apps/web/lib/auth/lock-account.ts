import { prisma } from "@/lib/prisma";
import { User } from "@prisma/client";
import { LOGIN_LOCK_DURATION_MS, MAX_LOGIN_ATTEMPTS } from "./constants";

// Caleto: one atomic UPDATE raises the counter and, when it reaches the
// limit, starts the lock, so parallel wrong passwords can't slip between
// the two steps. (MySQL applies SET left to right, so the second line sees
// the raised counter.)
export const incrementLoginAttempts = async (
  user: Pick<User, "id" | "email">,
) => {
  await prisma.$executeRaw`
    UPDATE User
    SET invalidLoginAttempts = invalidLoginAttempts + 1,
        lockedAt = IF(lockedAt IS NULL AND invalidLoginAttempts >= ${MAX_LOGIN_ATTEMPTS}, NOW(3), lockedAt)
    WHERE id = ${user.id}
  `;
  const row = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { invalidLoginAttempts: true, lockedAt: true },
  });
  // TODO: email the user when their account gets locked.
  return row;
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

// Caleto: once a lock has run out, start counting from zero again. The
// reset only applies if the row still holds the lock we read (compare and
// set), so it can't wipe a lock another request just set. A full counter
// with no lock time (old data) starts a fresh lock instead of unlocking.
export const clearExpiredLoginLock = async (
  user: Pick<User, "id" | "invalidLoginAttempts" | "lockedAt">,
) => {
  if (!user.lockedAt && exceededLoginAttemptsThreshold(user)) {
    const lockedAt = new Date();
    await prisma.user.updateMany({
      where: { id: user.id, lockedAt: null },
      data: { lockedAt },
    });
    return { ...user, lockedAt };
  }
  if (!user.lockedAt || isLoginLocked(user)) return user;
  const { count } = await prisma.user.updateMany({
    where: { id: user.id, lockedAt: user.lockedAt },
    data: { invalidLoginAttempts: 0, lockedAt: null },
  });
  if (count === 0) {
    // Someone else changed it; use what the database holds now.
    const row = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { invalidLoginAttempts: true, lockedAt: true },
    });
    return { ...user, ...row };
  }
  return { ...user, invalidLoginAttempts: 0, lockedAt: null };
};
