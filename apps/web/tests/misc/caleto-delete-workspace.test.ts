// Caleto: deleting a workspace without QStash removes its data in-process.
import { describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => [] as string[]);
const links = vi.hoisted(() => ({
  rows: Array.from({ length: 1203 }, (_, i) => ({
    id: `l${i}`,
    domain: "go.caleto.com",
    key: `k${i}`,
  })),
}));

vi.mock("@/lib/api/links/cache", () => ({
  linkCache: {
    deleteMany: vi.fn(async (ls: any[]) => {
      calls.push(`cache:${ls.length}`);
    }),
  },
}));
vi.mock("@/lib/prisma", () => {
  const dm = (name: string) =>
    vi.fn(async () => {
      calls.push(name);
      return { count: 0 };
    });
  return {
    prisma: {
      link: {
        findMany: vi.fn(async ({ take }: any) => links.rows.slice(0, take)),
        deleteMany: vi.fn(async ({ where }: any) => {
          const ids = new Set(where.id.in);
          links.rows = links.rows.filter((l) => !ids.has(l.id));
          calls.push(`links:${ids.size}`);
        }),
      },
      caletoClick: { deleteMany: dm("clicks") },
      folder: { deleteMany: dm("folders") },
      registeredDomain: { deleteMany: dm("registeredDomains") },
      customer: { deleteMany: dm("customers") },
      project: { delete: dm("project") },
    },
  };
});

describe("deleteWorkspaceData", () => {
  it("clears the redirect cache before each link batch, then the rest, workspace last", async () => {
    const { deleteWorkspaceData } = await import(
      "../../lib/caleto/delete-workspace-data"
    );
    await deleteWorkspaceData("ws_x");
    expect(links.rows).toHaveLength(0);
    expect(calls).toEqual([
      "cache:500",
      "links:500",
      "cache:500",
      "links:500",
      "cache:203",
      "links:203",
      "clicks",
      "folders",
      "registeredDomains",
      "customers",
      "project",
    ]);
  });
});
