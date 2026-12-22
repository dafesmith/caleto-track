import { Wordmark } from "@dub/ui";
import { BRAND, cn } from "@dub/utils";

/**
 * Caleto header + footer for public pages (shared stats dashboards, link
 * placeholder pages). Replaces Dub's marketing-site nav and footer.
 */
export function CaletoPublicHeader({ className }: { className?: string }) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 w-full border-b border-neutral-200 bg-caleto-bg/80 backdrop-blur",
        className,
      )}
    >
      <div className="mx-auto flex h-14 max-w-screen-xl items-center justify-between px-4 lg:px-8">
        <a href={BRAND.websiteUrl} target="_blank" rel="noopener noreferrer">
          <Wordmark className="h-7" />
        </a>
        <span className="text-sm text-neutral-500">{BRAND.tagline}</span>
      </div>
    </header>
  );
}

export function CaletoPublicFooter({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        "mx-auto mt-12 flex w-full max-w-screen-xl flex-col items-center justify-between gap-2 border-t border-neutral-200 px-4 py-6 text-xs text-neutral-500 sm:flex-row lg:px-8",
        className,
      )}
    >
      <span>
        © {new Date().getFullYear()} {BRAND.company} ·{" "}
        <a href={BRAND.websiteUrl} className="hover:text-neutral-800">
          {BRAND.websiteUrl.replace("https://", "")}
        </a>
      </span>
      {/* AGPLv3 §13: tell users where to get the source of this service */}
      <span>
        Built on{" "}
        <a href={BRAND.upstream.url} className="underline hover:text-neutral-800">
          {BRAND.upstream.name}
        </a>{" "}
        ({BRAND.upstream.license}) ·{" "}
        <a href={BRAND.sourceCodeUrl} className="underline hover:text-neutral-800">
          Source code
        </a>
      </span>
    </footer>
  );
}
