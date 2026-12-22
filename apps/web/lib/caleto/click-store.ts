// Caleto: our own click store (MySQL), used instead of Tinybird.
// Written from scratch for the Caleto fork; not derived from Dub's commercial code.
//
// Turned on unless CALETO_ANALYTICS=tinybird. Uses the PlanetScale HTTP
// driver so it also runs in the edge middleware where clicks are recorded.

import { tz, TZDate } from "@date-fns/tz";
import {
  addDays,
  addHours,
  addMonths,
  startOfDay,
  startOfHour,
  startOfMonth,
} from "date-fns";
import { conn } from "../planetscale/connection";

export const useCaletoClickStore = () =>
  process.env.CALETO_ANALYTICS !== "tinybird";

export type CaletoClickData = {
  timestamp: string;
  click_id: string;
  workspace_id: string;
  link_id: string;
  domain: string;
  key: string;
  url: string;
  continent: string;
  country: string;
  region: string;
  city: string;
  device: string;
  browser: string;
  os: string;
  referer: string;
  referer_url: string;
  trigger: string;
  qr: boolean;
};

// always UTC (TZDate.toISOString() would print local time with an offset)
const toMysqlDate = (d: Date) =>
  new Date(d.getTime()).toISOString().slice(0, 23).replace("T", " ");

/** Save one click and bump the link's click counter. */
export async function recordCaletoClick(c: CaletoClickData) {
  const ts = toMysqlDate(new Date(c.timestamp));
  // Our own row id, made here: Dub's click id can be reused from a cookie.
  const inserted = await conn.execute(
    `INSERT INTO CaletoClick (id, clickId, timestamp, workspaceId, linkId, domain, \`key\`, url, continent, country, region, city, device, browser, os, referer, refererUrl, \`trigger\`, qr)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      crypto.randomUUID(),
      c.click_id,
      ts,
      c.workspace_id,
      c.link_id,
      c.domain,
      c.key,
      c.url,
      c.continent,
      c.country,
      c.region,
      c.city,
      c.device,
      c.browser,
      c.os,
      c.referer,
      c.referer_url,
      c.trigger,
      c.qr,
    ],
  );
  // only count the click if it was actually saved
  if (inserted.rowsAffected !== 1) return;
  await conn.execute(
    "UPDATE Link SET clicks = clicks + 1, lastClicked = ? WHERE id = ?",
    [ts, c.link_id],
  );
  if (c.workspace_id) {
    await conn.execute(
      "UPDATE Project SET `usage` = `usage` + 1, totalClicks = totalClicks + 1 WHERE id = ?",
      [c.workspace_id],
    );
  }
}

// Analytics fields we can filter or group on -> column name.
const COLUMNS: Record<string, string> = {
  country: "c.country",
  city: "c.city",
  region: "CONCAT(c.country, '-', c.region)", // shown as "GB-ENG", like Tinybird's region_processed
  continent: "c.continent",
  device: "c.device",
  browser: "c.browser",
  os: "c.os",
  referer: "c.referer",
  refererUrl: "c.refererUrl",
  url: "c.url",
  trigger: "c.`trigger`",
};

const GROUP_BY: Record<string, string> = {
  continents: "c.continent",
  regions: "CONCAT(c.country, '-', c.region)",
  countries: "c.country",
  cities: "c.city",
  devices: "c.device",
  browsers: "c.browser",
  os: "c.os",
  referers: "c.referer",
  referer_urls: "c.refererUrl",
  triggers: "c.`trigger`",
  top_links: "c.linkId",
  top_domains: "c.domain",
  top_urls: "c.url",
  top_base_urls: "c.url",
  top_folders: "l.folderId",
};

type Filter = { field: string; operator: string; values: string[] };

export type CaletoAnalyticsQuery = {
  groupBy: string;
  event?: string;
  workspaceId?: string;
  startDate: Date;
  endDate: Date;
  granularity: "hour" | "day" | "month";
  timezone: string;
  linkId?: string[];
  linkIdOperator?: "IN" | "NOT IN";
  domain?: string[];
  domainOperator?: "IN" | "NOT IN";
  folderId?: string[];
  folderIdOperator?: "IN" | "NOT IN";
  tagId?: string[];
  tagIdOperator?: "IN" | "NOT IN";
  filters: Filter[];
};

/**
 * Answers an analytics query from CaletoClick. Returns rows in the same shape
 * as the Tinybird pipes: { groupByField, clicks, leads, sales, saleAmount }.
 * Leads and sales are always 0 (conversion tracking is not part of the fork).
 */
function buildWhere(
  q: Omit<
    CaletoAnalyticsQuery,
    "groupBy" | "granularity" | "timezone" | "event"
  >,
) {
  const where: string[] = ["c.timestamp >= ?", "c.timestamp <= ?"];
  const args: unknown[] = [toMysqlDate(q.startDate), toMysqlDate(q.endDate)];

  if (q.workspaceId) {
    // the link must still belong to this workspace (links can be transferred)
    where.push("c.workspaceId = ?", "l.projectId = ?");
    args.push(q.workspaceId, q.workspaceId);
  }
  const inFilter = (
    col: string,
    values?: string[],
    op: "IN" | "NOT IN" = "IN",
  ) => {
    if (!values?.length) return;
    where.push(`${col} ${op} (${values.map(() => "?").join(",")})`);
    args.push(...values);
  };
  inFilter("c.linkId", q.linkId, q.linkIdOperator);
  inFilter("c.domain", q.domain, q.domainOperator);
  inFilter("l.folderId", q.folderId, q.folderIdOperator);
  if (q.tagId?.length) {
    where.push(
      `c.linkId ${q.tagIdOperator ?? "IN"} (SELECT linkId FROM LinkTag WHERE tagId IN (${q.tagId.map(() => "?").join(",")}))`,
    );
    args.push(...q.tagId);
  }
  for (const f of q.filters) {
    const col = COLUMNS[f.field];
    if (!col || !f.values?.length) continue;
    const op = f.operator === "NOT IN" ? "NOT IN" : "IN";
    inFilter(col, f.values, op);
  }

  return {
    from: `FROM CaletoClick c JOIN Link l ON l.id = c.linkId WHERE ${where.join(" AND ")}`,
    args,
  };
}

export async function queryCaletoAnalytics(q: CaletoAnalyticsQuery) {
  const { from, args } = buildWhere(q);

  const zero = { leads: 0, sales: 0, saleAmount: 0 };

  // Conversion events are not tracked in the fork.
  if (q.event && !["clicks", "composite"].includes(q.event)) {
    if (q.groupBy === "count")
      return [{ groupByField: "", clicks: 0, ...zero }];
    if (q.groupBy !== "timeseries") return [];
  }

  if (q.groupBy === "count") {
    const r = await conn.execute(`SELECT COUNT(*) AS clicks ${from}`, args);
    const row = r.rows[0] as { clicks: string | number } | undefined;
    return [{ groupByField: "", clicks: Number(row?.clicks ?? 0), ...zero }];
  }

  if (q.groupBy === "timeseries") {
    const r = await conn.execute(
      `SELECT DATE_FORMAT(c.timestamp, '%Y-%m-%dT%H:00:00Z') AS hour, COUNT(*) AS clicks ${from} GROUP BY hour`,
      args,
    );
    const zone = tz(q.timezone);
    const bucketStart = (d: Date) =>
      q.granularity === "hour"
        ? startOfHour(d, { in: zone })
        : q.granularity === "day"
          ? startOfDay(d, { in: zone })
          : startOfMonth(d, { in: zone });
    const step = (d: Date) =>
      q.granularity === "hour"
        ? addHours(d, 1, { in: zone })
        : q.granularity === "day"
          ? addDays(d, 1, { in: zone })
          : addMonths(d, 1, { in: zone });

    const counts = new Map<number, number>();
    for (const row of r.rows as { hour: string; clicks: string | number }[]) {
      const key = bucketStart(new Date(row.hour)).getTime();
      counts.set(key, (counts.get(key) ?? 0) + Number(row.clicks));
    }

    const out: { groupByField: string; start: string; clicks: number }[] = [];
    let cur: Date = bucketStart(new TZDate(q.startDate, q.timezone));
    for (let i = 0; cur <= q.endDate && i < 1000; i++) {
      const iso = new Date(cur.getTime()).toISOString();
      out.push({
        groupByField: iso,
        start: iso,
        clicks:
          q.event && !["clicks", "composite"].includes(q.event)
            ? 0
            : counts.get(cur.getTime()) ?? 0,
        ...zero,
      });
      cur = step(cur);
    }
    return out;
  }

  const col = GROUP_BY[q.groupBy];
  if (!col) return []; // e.g. UTM breakdowns, event names: not tracked

  // cities and regions also return their country, as Tinybird does
  const extra =
    q.groupBy === "cities"
      ? ", MAX(c.country) AS country, MAX(CONCAT(c.country, '-', c.region)) AS region"
      : q.groupBy === "regions"
        ? ", MAX(c.country) AS country"
        : "";
  const r = await conn.execute(
    `SELECT ${col} AS groupByField, COUNT(*) AS clicks${extra} ${from} AND ${col} IS NOT NULL GROUP BY ${col} ORDER BY clicks DESC LIMIT 100`,
    args,
  );
  return (r.rows as Record<string, unknown>[]).map((row) => ({
    ...row,
    groupByField: String(row.groupByField),
    clicks: Number(row.clicks),
    ...zero,
  }));
}

/** The click list for "View Events", in the Tinybird v4_events shape. */
export async function queryCaletoClickEvents(
  q: Omit<CaletoAnalyticsQuery, "groupBy" | "granularity" | "timezone"> & {
    sortOrder?: "asc" | "desc";
    offset: number;
    limit: number;
  },
) {
  if (q.event && q.event !== "clicks") return [];
  const { from, args } = buildWhere(q);
  const r = await conn.execute(
    `SELECT c.* ${from} ORDER BY c.timestamp ${q.sortOrder === "asc" ? "ASC" : "DESC"} LIMIT ? OFFSET ?`,
    [...args, q.limit, q.offset],
  );
  return (r.rows as Record<string, any>[]).map((c) => ({
    event: "click" as const,
    timestamp: new Date(
      String(c.timestamp).replace(" ", "T") + "Z",
    ).toISOString(),
    click_id: c.clickId,
    link_id: c.linkId,
    url: c.url,
    country: c.country,
    city: c.city,
    region: c.region,
    region_processed: `${c.country}-${c.region}`,
    continent: c.continent,
    device: c.device,
    browser: c.browser,
    os: c.os,
    trigger: c.trigger,
    referer: c.referer,
    referer_url: c.refererUrl,
    referer_url_processed: c.refererUrl,
    ip: "",
    qr: c.qr ? 1 : 0,
  }));
}
