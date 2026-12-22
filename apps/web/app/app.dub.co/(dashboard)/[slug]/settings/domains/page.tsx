"use client";

// Caleto: our own simple custom-domains page.
import useDomains from "@/lib/swr/use-domains";
import DomainCard from "@/ui/domains/domain-card";
import DomainCardPlaceholder from "@/ui/domains/domain-card-placeholder";
import { PageContent } from "@/ui/layout/page-content";
import { PageWidthWrapper } from "@/ui/layout/page-width-wrapper";
import { useAddEditDomainModal } from "@/ui/modals/add-edit-domain-modal";
import { SHORT_DOMAIN } from "@dub/utils";

export default function WorkspaceDomainsSettings() {
  const { allWorkspaceDomains, loading } = useDomains({ ignoreParams: true });
  const { AddEditDomainModal, AddDomainButton } = useAddEditDomainModal();

  return (
    <PageContent title="Domains" controls={<AddDomainButton />}>
      <AddEditDomainModal />
      <PageWidthWrapper className="mb-8 grid gap-4">
        <p className="text-sm text-neutral-500">
          Use your own branded short domain (for example{" "}
          <span className="font-medium text-neutral-700">go.yourbrand.com</span>
          ) instead of {SHORT_DOMAIN}. Add it here, then point it at Caleto with
          the DNS record shown on the card.
        </p>
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <DomainCardPlaceholder key={i} />
          ))
        ) : allWorkspaceDomains && allWorkspaceDomains.length > 0 ? (
          allWorkspaceDomains.map((domain) => (
            <DomainCard key={domain.slug} props={domain} />
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-neutral-300 p-10 text-center text-sm text-neutral-500">
            No custom domains yet. Your links use {SHORT_DOMAIN}.
          </div>
        )}
      </PageWidthWrapper>
    </PageContent>
  );
}
