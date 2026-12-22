"use client";

// Caleto: our own simple page for workspace API keys.
import useWorkspace from "@/lib/swr/use-workspace";
import { TokenProps } from "@/lib/types";
import { PageContent } from "@/ui/layout/page-content";
import { PageWidthWrapper } from "@/ui/layout/page-width-wrapper";
import { useAddEditTokenModal } from "@/ui/modals/add-edit-token-modal";
import { useDeleteTokenModal } from "@/ui/modals/delete-token-modal";
import { useTokenCreatedModal } from "@/ui/modals/token-created-modal";
import { TokenAvatar } from "@/ui/token-avatar";
import { Button, LoadingSpinner } from "@dub/ui";
import { fetcher, timeAgo } from "@dub/utils";
import { useEffect, useState } from "react";
import useSWR from "swr";

export default function WorkspaceTokensSettings() {
  const { id: workspaceId } = useWorkspace();
  const { data: tokens, isLoading } = useSWR<TokenProps[]>(
    workspaceId && `/api/tokens?workspaceId=${workspaceId}`,
    fetcher,
  );

  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [, setSelectedToken] = useState(null);
  const { TokenCreatedModal, setShowTokenCreatedModal } = useTokenCreatedModal({
    token: createdToken || "",
  });
  const { AddEditTokenModal, AddTokenButton } = useAddEditTokenModal({
    onTokenCreated: (t) => setCreatedToken(t),
    setSelectedToken,
  });

  useEffect(() => {
    if (createdToken) setShowTokenCreatedModal(true);
  }, [createdToken]);

  return (
    <PageContent title="API keys" controls={<AddTokenButton />}>
      <AddEditTokenModal />
      <TokenCreatedModal />
      <PageWidthWrapper className="mb-8 grid gap-4">
        <p className="text-sm text-neutral-500">
          API keys let other tools (scripts, the Caleto studio, automations)
          create links and read analytics for this workspace. Keep them secret.
        </p>
        <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
          {isLoading || !tokens ? (
            <div className="flex justify-center py-10">
              <LoadingSpinner />
            </div>
          ) : tokens.length > 0 ? (
            tokens.map((token) => <TokenRow key={token.id} token={token} />)
          ) : (
            <p className="py-10 text-center text-sm text-neutral-500">
              No API keys yet.
            </p>
          )}
        </div>
      </PageWidthWrapper>
    </PageContent>
  );
}

function TokenRow({ token }: { token: TokenProps }) {
  const { DeleteTokenModal, setShowDeleteTokenModal } = useDeleteTokenModal({
    token,
  });
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3">
      <DeleteTokenModal />
      <div className="flex min-w-0 items-center gap-3">
        <TokenAvatar id={token.id} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-neutral-800">
            {token.name}
          </p>
          <p className="truncate text-xs text-neutral-500">
            <span className="font-mono">{token.partialKey}</span> · last used{" "}
            {token.lastUsed
              ? timeAgo(token.lastUsed, { withAgo: true })
              : "never"}
          </p>
        </div>
      </div>
      <Button
        variant="secondary"
        text="Delete"
        className="h-8 w-fit px-3"
        onClick={() => setShowDeleteTokenModal(true)}
      />
    </div>
  );
}
