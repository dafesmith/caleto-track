import { Tinybird } from "@chronark/zod-bird";

const realTb = new Tinybird({
  token: process.env.TINYBIRD_API_KEY as string,
  baseUrl: process.env.TINYBIRD_API_URL as string,
});

// Caleto: unless CALETO_ANALYTICS=tinybird we keep clicks in our own MySQL
// store, so Tinybird is not used. Sends become no-ops and reads return no
// rows, instead of failing with "fetch failed" inside jobs and requests.
const caletoStore = process.env.CALETO_ANALYTICS !== "tinybird";

export const tb: Pick<Tinybird, "buildIngestEndpoint" | "buildPipe"> =
  caletoStore
    ? {
        buildIngestEndpoint: (() => async () => ({
          successful_rows: 0,
          quarantined_rows: 0,
        })) as unknown as Tinybird["buildIngestEndpoint"],
        buildPipe: (() => async () => ({
          meta: [],
          data: [],
        })) as unknown as Tinybird["buildPipe"],
      }
    : realTb;
