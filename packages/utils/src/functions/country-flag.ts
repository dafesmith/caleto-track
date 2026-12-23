/**
 * Caleto: a country flag as an image address, drawn from the flag emoji
 * inside a tiny built-in SVG. No outside service (Dub used flag.vercel.app,
 * which saw every viewer's IP).
 */
export function countryFlagSrc(countryCode: string | null | undefined) {
  const code = (countryCode || "").trim().toUpperCase();
  const emoji = /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(
        ...code.split("").map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
      )
    : "🏳️";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24"><text x="16" y="20" font-size="22" text-anchor="middle">${emoji}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
