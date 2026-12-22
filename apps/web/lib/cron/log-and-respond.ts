// Caleto Track: small replacement for a helper that upstream keeps in the
// commercial (ee) folder. Logs a message and returns it as a plain response.
export function logAndRespond(
  message: string,
  { status = 200 }: { status?: number } = {},
) {
  if (status >= 400) console.error(message);
  else console.log(message);
  return new Response(message, { status });
}
