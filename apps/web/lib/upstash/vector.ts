import { Index } from "@upstash/vector";

// Caleto: created on first use, not at import, so the app builds and runs
// without Upstash Vector (it only powers the docs search in the help chat).
let index: Index | undefined;

export function isVectorConfigured() {
  return Boolean(
    process.env.UPSTASH_VECTOR_REST_URL &&
      process.env.UPSTASH_VECTOR_REST_TOKEN,
  );
}

export function getVectorIndex() {
  if (!index) {
    index = new Index({
      url: process.env.UPSTASH_VECTOR_REST_URL ?? "",
      token: process.env.UPSTASH_VECTOR_REST_TOKEN ?? "",
    });
  }
  return index;
}
