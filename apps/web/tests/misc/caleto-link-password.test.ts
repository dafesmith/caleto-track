// Caleto: signed password cookies and guessing limits for protected links.
import { beforeEach, describe, expect, it, vi } from "vitest";

const counts = vi.hoisted(() => new Map<string, number>());
vi.mock("@/lib/upstash", () => ({
  ratelimit: (max: number) => ({
    getRemaining: async (k: string) => ({
      remaining: max - (counts.get(k) || 0),
    }),
    limit: async (k: string) => {
      const n = (counts.get(k) || 0) + 1;
      counts.set(k, n);
      return { success: n <= max };
    },
  }),
}));

process.env.NEXTAUTH_SECRET = "test-secret";

const cookie = () => import("../../lib/caleto/password-cookie");
const limit = () => import("../../lib/caleto/link-password-limit");

describe("password cookie", () => {
  it("accepts the signed value, not the raw password or a guess", async () => {
    const { passwordCookieValue, isPasswordCookieValid } = await cookie();
    const v = await passwordCookieValue("link_1", "hunter2");
    expect(v).not.toContain("hunter2");
    expect(await isPasswordCookieValid("link_1", "hunter2", v)).toBe(true);
    expect(await isPasswordCookieValid("link_1", "hunter2", "hunter2")).toBe(
      false,
    );
    expect(await isPasswordCookieValid("link_2", "hunter2", v)).toBe(false);
    expect(await isPasswordCookieValid("link_1", "changed", v)).toBe(false);
    expect(await isPasswordCookieValid("link_1", null, v)).toBe(false);
  });
});

describe("link password limits", () => {
  beforeEach(() => counts.clear());

  it("lets the right password through and counts wrong ones", async () => {
    const { checkLinkPassword } = await limit();
    const base = { linkId: "l1", ip: "1.1.1.1", real: "pw" };
    expect(await checkLinkPassword({ ...base, given: "pw" })).toEqual({
      ok: true,
      blocked: false,
    });
    expect(await checkLinkPassword({ ...base, given: "x" })).toEqual({
      ok: false,
      blocked: false,
    });
  });

  it("caps one visitor after 30 wrong guesses, even with the right password", async () => {
    const { checkLinkPassword } = await limit();
    const base = { linkId: "l1", ip: "1.1.1.1", real: "pw" };
    for (let i = 0; i < 30; i++)
      await checkLinkPassword({ ...base, given: `g${i}` });
    expect((await checkLinkPassword({ ...base, given: "g31" })).blocked).toBe(
      true,
    );
    expect(await checkLinkPassword({ ...base, given: "pw" })).toEqual({
      ok: false,
      blocked: true,
    });
    // another visitor is not affected
    expect(
      (await checkLinkPassword({ ...base, ip: "2.2.2.2", given: "pw" })).ok,
    ).toBe(true);
  });

  it("refuses everyone once 300 wrong guesses come from many addresses", async () => {
    const { checkLinkPassword } = await limit();
    for (let i = 0; i < 300; i++)
      await checkLinkPassword({
        linkId: "l2",
        ip: `10.0.${i >> 8}.${i & 255}`,
        real: "pw",
        given: "x",
      });
    expect(
      (
        await checkLinkPassword({
          linkId: "l2",
          ip: "9.9.9.9",
          real: "pw",
          given: "pw",
        })
      ).ok,
    ).toBe(false);
  });

  it("one address guessing a lot can't lock the link for others", async () => {
    const { checkLinkPassword } = await limit();
    for (let i = 0; i < 400; i++)
      await checkLinkPassword({
        linkId: "l3",
        ip: "6.6.6.6",
        real: "pw",
        given: "x",
      });
    expect(
      (
        await checkLinkPassword({
          linkId: "l3",
          ip: "7.7.7.7",
          real: "pw",
          given: "pw",
        })
      ).ok,
    ).toBe(true);
  });

  it("reads the visitor IP from X-Forwarded-For", async () => {
    const { clientIp } = await limit();
    expect(
      clientIp(new Headers({ "x-forwarded-for": "3.3.3.3, 10.0.0.1" })),
    ).toBe("3.3.3.3");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
