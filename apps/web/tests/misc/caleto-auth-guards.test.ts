// Caleto: login locks end by themselves; AI actions need a signed-in user.
import { beforeEach, describe, expect, it, vi } from "vitest";

const updates = vi.hoisted(() => [] as any[]);
const session = vi.hoisted(() => ({ value: null as any }));
const limitOk = vi.hoisted(() => ({ value: true }));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      updateMany: vi.fn(async (args: any) => {
        updates.push(args);
        return { count: 1 };
      }),
    },
  },
}));
vi.mock("@/lib/auth/utils", () => ({
  getSession: vi.fn(async () => session.value),
}));
vi.mock("@/lib/upstash", () => ({
  ratelimit: () => ({ limit: async () => ({ success: limitOk.value }) }),
}));

const lockModule = () => import("../../lib/auth/lock-account");
const aiActionGuardModule = () => import("../../lib/caleto/ai-action-guard");

const MIN = 60 * 1000;

describe("login lock", () => {
  beforeEach(() => {
    updates.length = 0;
  });

  it("is locked for 15 minutes, then not", async () => {
    const { isLoginLocked } = await lockModule();
    expect(isLoginLocked({ lockedAt: new Date(Date.now() - 5 * MIN) })).toBe(
      true,
    );
    expect(isLoginLocked({ lockedAt: new Date(Date.now() - 16 * MIN) })).toBe(
      false,
    );
    expect(isLoginLocked({ lockedAt: null })).toBe(false);
  });

  it("clears an expired lock and the counter, only if unchanged", async () => {
    const { clearExpiredLoginLock } = await lockModule();
    const lockedAt = new Date(Date.now() - 20 * MIN);
    const res = await clearExpiredLoginLock({
      id: "u1",
      invalidLoginAttempts: 10,
      lockedAt,
    });
    expect(res.invalidLoginAttempts).toBe(0);
    expect(res.lockedAt).toBeNull();
    expect(updates[0]).toEqual({
      where: { id: "u1", lockedAt },
      data: { invalidLoginAttempts: 0, lockedAt: null },
    });
  });

  it("keeps a running lock", async () => {
    const { clearExpiredLoginLock } = await lockModule();
    const user = {
      id: "u1",
      invalidLoginAttempts: 10,
      lockedAt: new Date(Date.now() - 2 * MIN),
    };
    expect(await clearExpiredLoginLock(user)).toBe(user);
    expect(updates).toHaveLength(0);
  });

  it("locks a full counter with no lock time instead of clearing it", async () => {
    const { clearExpiredLoginLock, isLoginLocked } = await lockModule();
    const res = await clearExpiredLoginLock({
      id: "u1",
      invalidLoginAttempts: 12,
      lockedAt: null,
    });
    expect(res.invalidLoginAttempts).toBe(12);
    expect(isLoginLocked(res)).toBe(true);
    expect(updates[0].where).toEqual({ id: "u1", lockedAt: null });
  });
});

describe("AI action guard", () => {
  it("refuses without a session", async () => {
    session.value = null;
    const { assertAiActionAllowed } = await aiActionGuardModule();
    await expect(assertAiActionAllowed("x")).rejects.toThrow("Unauthorized");
  });

  it("refuses over the rate limit", async () => {
    session.value = { user: { id: "u1" } };
    limitOk.value = false;
    const { assertAiActionAllowed } = await aiActionGuardModule();
    await expect(assertAiActionAllowed("x")).rejects.toThrow("Too many");
  });

  it("allows a signed-in user under the limit", async () => {
    session.value = { user: { id: "u1" } };
    limitOk.value = true;
    const { assertAiActionAllowed } = await aiActionGuardModule();
    await expect(assertAiActionAllowed("x")).resolves.toBeUndefined();
  });
});
