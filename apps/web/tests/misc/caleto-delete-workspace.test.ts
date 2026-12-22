// Caleto: deleting a workspace without QStash removes its data in-process.
import { describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => [] as string[]);
const links = vi.hoisted(() => ({
  rows: Array.from({ length: 1203 }, (_, i) => ({
    id: `l${i}`,
    projectId: "ws_x",
    domain: "go.caleto.com",
    key: `k${i}`,
  })),
}));

vi.mock("@dub/utils", async (orig) => ({
  ...(await orig<any>()),
  sleep: vi.fn(async () => calls.push("wait")),
  R2_URL: "https://files.example",
}));
vi.mock("@/lib/storage", () => ({
  storage: {
    delete: vi.fn(async ({ key }: any) => calls.push(`storage:${key}`)),
  },
}));
vi.mock("@/lib/api/links/cache", () => ({
  linkCache: {
    deleteMany: vi.fn(async (ls: any[]) => calls.push(`cache:${ls.length}`)),
  },
}));
vi.mock("@/lib/api/links/bulk-delete-links", () => ({
  bulkDeleteLinks: vi.fn(async (ls: any[]) => {
    const ids = new Set(ls.map((l) => l.id));
    links.rows = links.rows.filter((l) => !ids.has(l.id));
    calls.push(`links:${ids.size}`);
  }),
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
      },
      domain: {
        findMany: vi.fn(async () => [
          { logo: "https://files.example/domains/d1/logo_a" },
          { logo: "https://elsewhere.example/x.png" }, // not ours: left alone
        ]),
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
  it("deletes links in batches, files, the rest, the workspace, then clears the cache again", async () => {
    const { deleteWorkspaceData } = await import(
      "../../lib/caleto/delete-workspace-data"
    );
    await deleteWorkspaceData("ws_x");
    expect(links.rows).toHaveLength(0);
    expect(calls).toEqual([
      "links:500",
      "links:500",
      "links:203",
      "storage:domains/d1/logo_a",
      "clicks",
      "folders",
      "registeredDomains",
      "customers",
      "project",
      "wait",
      "cache:1203",
    ]);
  });
});
