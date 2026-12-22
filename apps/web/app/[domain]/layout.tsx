import { CaletoPublicFooter, CaletoPublicHeader } from "@/ui/caleto/public-chrome";

// Caleto: public pages use the Caleto header/footer instead of Dub's
// marketing-site nav and footer.
export default function ExternalPagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-neutral-50/80">
      <CaletoPublicHeader />
      {children}
      <CaletoPublicFooter className="max-w-screen-lg" />
    </div>
  );
}
