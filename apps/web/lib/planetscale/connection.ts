import { Client } from "@planetscale/database";

// Caleto: a Client opens a fresh connection per query. The previous single
// shared `connect()` connection carries one session, so concurrent queries
// (a burst of clicks) were rejected with "session already in use" by the
// self-hosted HTTP bridge and clicks were lost. `execute` works the same.
export const conn = new Client({
  url: process.env.PLANETSCALE_DATABASE_URL || process.env.DATABASE_URL,
});
