import { cn, countryFlagSrc } from "@dub/utils";

export function CountryFlag({
  countryCode,
  className,
}: {
  countryCode: string;
  className?: string;
}) {
  return (
    <img
      alt={`${countryCode} flag`}
      src={countryFlagSrc(countryCode)}
      className={cn("size-4 shrink-0", className)}
    />
  );
}
