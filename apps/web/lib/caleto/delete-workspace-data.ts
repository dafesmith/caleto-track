import { bulkDeleteLinks } from "@/lib/api/links/bulk-delete-links";
import { linkCache } from "@/lib/api/links/cache";
import { ExpandedLink } from "@/lib/api/links/utils";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import { R2_URL, sleep } from "@dub/utils";

const BATCH = 500;

/**
 * Caleto: remove everything a deleted workspace owned. Dub does this in a
 * QStash job whose route (/api/cron/workspaces/delete) is commercial code
 * we don't ship, so without QStash the workspace's links kept redirecting
 * and its data stayed in the database.
 *
 * - Links go through Dub's bulkDeleteLinks: database rows first, then the
 *   redirect cache and uploaded link images. The cache is cleared once
 *   more after a short wait, for a redirect that read a link mid-delete.
 * - Uploaded domain logos are removed from storage.
 * - Folders, registered domains and customers don't cascade, so they go
 *   before the workspace row (whose delete cascades to domains, tags,
 *   tokens, etc.).
 */
export async function deleteWorkspaceData(workspaceId: string) {
  const deleted: Pick<ExpandedLink, "domain" | "key">[] = [];
  for (;;) {
    const links = (await prisma.link.findMany({
      where: { projectId: workspaceId },
      take: BATCH,
    })) as unknown as ExpandedLink[];
    if (links.length === 0) break;
    await bulkDeleteLinks(links);
    deleted.push(...links.map(({ domain, key }) => ({ domain, key })));
  }

  const domains = await prisma.domain.findMany({
    where: { projectId: workspaceId, logo: { not: null } },
    select: { logo: true },
  });
  await Promise.allSettled(
    domains
      .filter((d) => d.logo?.startsWith(`${R2_URL}/`))
      .map((d) => storage.delete({ key: d.logo!.replace(`${R2_URL}/`, "") })),
  );

  await prisma.caletoClick.deleteMany({ where: { workspaceId } });
  await prisma.folder.deleteMany({ where: { projectId: workspaceId } });
  await prisma.registeredDomain.deleteMany({
    where: { projectId: workspaceId },
  });
  await prisma.customer.deleteMany({ where: { projectId: workspaceId } });
  await prisma.project.delete({ where: { id: workspaceId } });

  if (deleted.length > 0) {
    await sleep(5000);
    await linkCache.deleteMany(deleted);
  }
}
