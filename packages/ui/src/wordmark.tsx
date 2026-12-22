import { BRAND, cn } from "@dub/utils";

/**
 * Caleto wordmark: mark + BRAND.name. If the name has several words, the
 * first follows the text colour and the rest is shown in Caleto orange.
 */
export function Wordmark({ className }: { className?: string }) {
  const [first, ...rest] = BRAND.name.split(" ");
  return (
    <span
      className={cn(
        "inline-flex h-6 w-auto items-center gap-1.5 whitespace-nowrap text-black dark:text-white",
        className,
      )}
      aria-label={BRAND.name}
    >
      <svg viewBox="0 0 64 64" className="h-full w-auto shrink-0" aria-hidden>
        <rect width="64" height="64" rx="14" fill={BRAND.colors.accent} />
        <path
          d="M41.5 22.6A13 13 0 1 0 41.5 41.4"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <circle cx="45" cy="32" r="4.5" fill="#FFFFFF" />
      </svg>
      <span
        className="font-display text-[1.05em] font-bold leading-none tracking-tight"
        style={{ fontSize: "inherit" }}
      >
        {first}
        {rest.length > 0 && (
          <span style={{ color: BRAND.colors.accent }}> {rest.join(" ")}</span>
        )}
      </span>
    </span>
  );
}
