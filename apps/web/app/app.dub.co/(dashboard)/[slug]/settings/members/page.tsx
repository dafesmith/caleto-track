"use client";

// Caleto: our own simple page for workspace members and invites.
import useWorkspace from "@/lib/swr/use-workspace";
import useWorkspaceUsers from "@/lib/swr/use-workspace-users";
import { UserProps, WorkspaceUserProps } from "@/lib/types";
import { PageContent } from "@/ui/layout/page-content";
import { PageWidthWrapper } from "@/ui/layout/page-width-wrapper";
import { useInviteWorkspaceUserModal } from "@/ui/modals/invite-workspace-user-modal";
import { useRemoveWorkspaceUserModal } from "@/ui/modals/remove-workspace-user-modal";
import { Avatar, Button, LoadingSpinner, ToggleGroup } from "@dub/ui";
import { capitalize, timeAgo } from "@dub/utils";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function WorkspacePeopleSettings() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"members" | "invites">(
    searchParams.get("status") === "invited" ? "invites" : "members",
  );
  useEffect(() => {
    if (searchParams.get("status") === "invited") setTab("invites");
  }, [searchParams]);
  const { role } = useWorkspace();
  const { users, loading } = useWorkspaceUsers({
    invites: tab === "invites",
  });
  const { InviteWorkspaceUserModal, setShowInviteWorkspaceUserModal } =
    useInviteWorkspaceUserModal();

  return (
    <PageContent
      title="People"
      controls={
        <Button
          text="Invite"
          className="h-9 px-3"
          onClick={() => setShowInviteWorkspaceUserModal(true)}
          disabledTooltip={
            role !== "owner"
              ? "Only workspace owners can invite people."
              : undefined
          }
        />
      }
    >
      <InviteWorkspaceUserModal />
      <PageWidthWrapper className="mb-8 grid gap-4">
        <p className="text-sm text-neutral-500">
          Invite teammates or clients. Owners can manage everything; members can
          create links and see analytics.
        </p>
        <ToggleGroup
          options={[
            { value: "members", label: "Members" },
            { value: "invites", label: "Pending invites" },
          ]}
          selected={tab}
          selectAction={(v) => setTab(v as "members" | "invites")}
          className="w-fit"
        />
        <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
          {loading ? (
            <div className="flex justify-center py-10">
              <LoadingSpinner />
            </div>
          ) : users && users.length > 0 ? (
            users.map((user) => (
              <PersonRow
                key={user.id + (user.email ?? "")}
                user={user}
                invite={tab === "invites"}
              />
            ))
          ) : (
            <p className="py-10 text-center text-sm text-neutral-500">
              {tab === "invites" ? "No pending invites." : "No members yet."}
            </p>
          )}
        </div>
      </PageWidthWrapper>
    </PageContent>
  );
}

function PersonRow({
  user,
  invite,
}: {
  user: WorkspaceUserProps;
  invite: boolean;
}) {
  const { role } = useWorkspace();
  const { data: session } = useSession();
  const isSelf = user.email === session?.user?.email;
  const { RemoveWorkspaceUserModal, setShowRemoveWorkspaceUserModal } =
    useRemoveWorkspaceUserModal({ user: user as unknown as UserProps });

  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3">
      <RemoveWorkspaceUserModal />
      <div className="flex min-w-0 items-center gap-3">
        <Avatar
          imageUrl={user.image}
          identifier={user.email || user.id}
          className="size-8"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-neutral-800">
            {user.name || user.email}
            {isSelf && <span className="text-neutral-400"> (you)</span>}
          </p>
          <p className="truncate text-xs text-neutral-500">
            {user.email} ·{" "}
            {invite
              ? `invited ${timeAgo(user.createdAt, { withAgo: true })}`
              : capitalize(user.role)}
          </p>
        </div>
      </div>
      {(role === "owner" || isSelf) && (
        <Button
          variant="secondary"
          text={invite ? "Revoke" : isSelf ? "Leave" : "Remove"}
          className="h-8 w-fit px-3"
          onClick={() => setShowRemoveWorkspaceUserModal(true)}
        />
      )}
    </div>
  );
}
