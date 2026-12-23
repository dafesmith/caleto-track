// Caleto: no images or analytics from outside servers in the user screens.
import { execSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { countryFlagSrc } from "../../../../packages/utils/src/functions/country-flag";

describe("country flags", () => {
  it("are built in, with no outside address", () => {
    const src = countryFlagSrc("us");
    expect(src.startsWith("data:image/svg+xml")).toBe(true);
    expect(decodeURIComponent(src)).toContain("🇺🇸");
    expect(countryFlagSrc("??")).toContain("data:image/svg+xml");
  });
});

describe("source code", () => {
  it("loads no images from Dub, Vercel, GitHub Pages, DiceBear, Gravatar or Google favicons", () => {
    const hits = execSync(
      `grep -rnoE "https://(assets\\.dub\\.co|dubassets\\.com|avatar\\.vercel\\.sh|flag\\.vercel\\.app|[a-z0-9-]+\\.github\\.io|api\\.dicebear\\.com|[0-9]\\.gravatar\\.com|www\\.google\\.com/s2)" app ui lib ../../packages/ui/src ../../packages/utils/src || true`,
      { cwd: `${__dirname}/../..`, encoding: "utf8" },
    )
      .split("\n")
      .filter((l) => l && !/example-data|\.test\.|country-flag\.ts/.test(l));
    expect(hits).toEqual([]);
  });
});
