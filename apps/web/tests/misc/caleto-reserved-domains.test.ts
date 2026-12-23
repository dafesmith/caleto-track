// Caleto: no workspace may add our own domains as a custom domain.
import { describe, expect, it } from "vitest";
import { isReservedCaletoDomain } from "../../lib/caleto/reserved-domains";

describe("isReservedCaletoDomain", () => {
  it.each([
    "go.caleto.com",
    "GO.CALETO.COM",
    "track.caleto.ai",
    "api.track.caleto.ai",
    "caleto.com",
    "caleto.ai",
    "crm.caleto.ai",
    "anything.caleto.com",
  ])("refuses %s", (d) => expect(isReservedCaletoDomain(d)).toBe(true));

  it.each([
    "go.client.com",
    "notcaleto.com",
    "caleto.com.evil.io",
    "links.brand.co",
  ])("allows %s", (d) => expect(isReservedCaletoDomain(d)).toBe(false));
});
