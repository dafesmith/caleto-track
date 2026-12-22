import { cn } from "@dub/utils";

/** Caleto Track mark (square). Colours come from BRAND in @dub/utils. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      width="64"
      height="64"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-10 w-10", className)}
      aria-label="Caleto Track"
    >
      <rect width="64" height="64" rx="14" fill="#FF4D18" />
      <path
        d="M41.5 22.6A13 13 0 1 0 41.5 41.4"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="45" cy="32" r="4.5" fill="#FFFFFF" />
    </svg>
  );
}
