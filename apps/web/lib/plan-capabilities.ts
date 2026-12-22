import { WorkspaceProps } from "@/lib/types";

// Get the capabilities of a workspace based on the plan
export const getPlanCapabilities = (
  plan: WorkspaceProps["plan"] | undefined | string,
) => {
  return {
    canAddFolder: !!plan && !["free"].includes(plan),
    canManageFolderPermissions: !!plan && !["free", "pro"].includes(plan), // default access level is write
    // Caleto: conversion tracking and customers are Dub commercial features
    canManageCustomers: false,
    canCreateWebhooks: !!plan && !["free", "pro"].includes(plan),
    canTrackConversions: false,
    canInstallAdvancedIntegrations:
      !!plan && ["enterprise", "advanced"].includes(plan),
    canRequestSlackSupportInvite: !!plan && ["enterprise"].includes(plan),
  };
};
