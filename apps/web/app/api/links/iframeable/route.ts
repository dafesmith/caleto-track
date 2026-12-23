import { handleAndReturnErrorResponse } from "@/lib/api/errors";
import { safeFetchNode as safeFetch } from "@/lib/api/safe-fetch-node"; // Caleto: IP checked at connect time
import { ratelimitOrThrow } from "@/lib/api/utils";
import {
  getDomainQuerySchema,
  getUrlQuerySchema,
} from "@/lib/zod/schemas/links";
import { getSearchParams, isIframeableFromHeaders } from "@dub/utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs"; // Caleto: for safeFetchNode (SSRF-safe)

export async function GET(req: NextRequest) {
  try {
    const { url, domain } = getUrlQuerySchema
      .and(getDomainQuerySchema)
      .parse(getSearchParams(req.url));

    await ratelimitOrThrow(req, "iframeable");

    const res = await safeFetch(url);
    const iframeable = isIframeableFromHeaders({
      headers: res.headers,
      requestDomain: domain,
    });

    return NextResponse.json({ iframeable });
  } catch (error) {
    return handleAndReturnErrorResponse(error);
  }
}
