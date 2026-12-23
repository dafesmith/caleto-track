// Caleto: the favicon proxy only passes plain picture formats.
import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/safe-fetch-node", () => ({ safeFetchNode: fetchMock }));
vi.mock("@/lib/upstash", () => ({
  ratelimit: () => ({ limit: async () => ({ success: true }) }),
}));

const call = async (type: string) => {
  fetchMock.mockResolvedValueOnce(
    new Response(new Uint8Array([1, 2, 3]), {
      headers: { "content-type": type },
    }),
  );
  const { GET } = await import("../../app/api/caleto/favicon/route");
  const { NextRequest } = await import("next/server");
  return GET(
    new NextRequest(
      "https://track.caleto.ai/api/caleto/favicon?domain=example.com",
    ),
  );
};

describe("favicon proxy", () => {
  beforeEach(() => fetchMock.mockReset());

  it("passes a PNG through with a normalized type and a locked-down policy", async () => {
    const res = await call("Image/PNG; charset=binary");
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("content-security-policy")).toContain("sandbox");
  });

  it.each([
    "Image/SVG+xml",
    "image/svg+xml",
    "text/html",
    "image/svg",
    "application/octet-stream",
  ])("replaces %s with the built-in globe", async (type) => {
    const res = await call(type);
    expect(res.headers.get("content-type")).toBe("image/svg+xml");
    expect(await res.text()).toContain("<circle");
  });
});
