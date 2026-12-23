/**
 * Caleto: the "already entered the password" cookie for protected links and
 * share dashboards. Dub stored the raw password in it, so anyone could put
 * guesses in the cookie and test them with no limit. We store a signature
 * of `id:password` made with the server secret instead: a guessed password
 * in a cookie matches nothing, and the cookie no longer reveals the
 * password. Works in the Edge and Node runtimes (Web Crypto).
 */
const enc = new TextEncoder();

async function hmacHex(message: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function passwordCookieValue(id: string, password: string) {
  return hmacHex(`caleto-pw:${id}:${password}`);
}

export async function isPasswordCookieValid(
  id: string,
  password: string | null | undefined,
  cookie: string | null | undefined,
) {
  if (!password || !cookie) return false;
  const expected = await passwordCookieValue(id, password);
  if (expected.length !== cookie.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ cookie.charCodeAt(i);
  }
  return diff === 0;
}
