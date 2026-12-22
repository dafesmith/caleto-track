import { linkCache } from "@/lib/api/links/cache";
import { prisma } from "@/lib/prisma";

const BATCH = 500;

/**
 * Caleto: remove everything a deleted workspace owned. Dub does this in a
 * QStash job whose route (/api/cron/workspaces/delete) is commercial code
 * we don't ship, so without QStash the workspace's links kept redirecting
 * and its data stayed in the database.
 *
 * Order matters: links leave the redirect cache first, then the database;
 * folders and registered domains don't cascade, so they go before the
 * workspace row (whose delete cascades to domains, tags, tokens, etc.).
 */
export async function deleteWorkspaceData(workspaceId: string) {
  for (;;) {
    const links = await prisma.link.findMany({
      where: { projectId: workspaceId },
      select: { id: true, domain: true, key: true },
      take: BATCH,
    });
    if (links.length === 0) break;
    await linkCache.deleteMany(links);
    await prisma.link.deleteMany({
      where: { id: { in: links.map((l) => l.id) } },
    });
  }

  await prisma.caletoClick.deleteMany({ where: { workspaceId } });
  await prisma.folder.deleteMany({ where: { projectId: workspaceId } });
  await prisma.registeredDomain.deleteMany({
    where: { projectId: workspaceId },
  });
  await prisma.customer.deleteMany({ where: { projectId: workspaceId } });
  await prisma.project.delete({ where: { id: workspaceId } });
}
