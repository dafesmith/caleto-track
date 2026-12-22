"use client";

import { cn } from "@dub/utils";
import { Logo } from "./logo";
import { Wordmark } from "./wordmark";

/**
 * Caleto Track logo for the top nav / sidebar.
 * (Upstream Dub shows a right-click menu here that copies Dub's logo files
 * and links to Dub's brand page; that was removed in the Caleto build.)
 */
export function NavWordmark({
  variant = "full",
  className,
}: {
  variant?: "full" | "symbol";
  isInApp?: boolean;
  className?: string;
}) {
  return (
    <div className="max-w-fit">
      {variant === "full" ? (
        <Wordmark className={className} />
      ) : (
        <Logo
          className={cn(
            "h-8 w-8 transition-all duration-75 active:scale-95",
            className,
          )}
        />
      )}
    </div>
  );
}
