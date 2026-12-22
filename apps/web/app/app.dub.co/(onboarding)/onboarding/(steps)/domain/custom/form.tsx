"use client";

import { testIds } from "@/lib/e2e/test-ids";
import { AddEditDomainForm } from "@/ui/domains/add-edit-domain-form";
import { useSearchParams } from "next/navigation";
import { useOnboardingProgress } from "../../../use-onboarding-progress";

export function Form() {
  const searchParams = useSearchParams();
  const workspaceSlug = searchParams.get("workspace") ?? "company";
  const { continueTo } = useOnboardingProgress();

  return (
    <AddEditDomainForm
      onSuccess={() => {
        continueTo("success")  /* Caleto: no paid-plan step */;
      }}
      enableDomainConfig={false}
      initialDomain={`${workspaceSlug}.com`}
      submitTestId={testIds.onboarding.addDomain}
      domainInputTestId={testIds.onboarding.domainInput}
    />
  );
}
