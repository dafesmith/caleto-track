"use client";

// Caleto: our own simple workspace settings page (General).
import useWorkspace from "@/lib/swr/use-workspace";
import { PageContent } from "@/ui/layout/page-content";
import { PageWidthWrapper } from "@/ui/layout/page-width-wrapper";
import DeleteWorkspace from "@/ui/workspaces/delete-workspace";
import UploadLogo from "@/ui/workspaces/upload-logo";
import { Form } from "@dub/ui";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { mutate } from "swr";

export default function WorkspaceGeneralSettings() {
  const { id, name, slug, loading } = useWorkspace();
  const router = useRouter();

  const update = async (body: Record<string, string>) => {
    const res = await fetch(`/api/workspaces/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const { error } = await res.json();
      toast.error(error?.message || "Something went wrong");
      return null;
    }
    return res.json();
  };

  return (
    <PageContent title="General">
      <PageWidthWrapper className="mb-8 grid gap-8">
        <Form
          title="Workspace name"
          description="The name your team and clients see."
          inputAttrs={{
            name: "name",
            defaultValue: loading ? undefined : name,
            placeholder: "My agency",
            maxLength: 32,
          }}
          helpText="Max 32 characters."
          handleSubmit={async (data) => {
            if (await update(data)) {
              await mutate("/api/workspaces");
              await mutate(`/api/workspaces/${id}`);
              toast.success("Workspace name updated");
            }
          }}
        />
        <Form
          title="Workspace address"
          description="Used in this dashboard's web address."
          inputAttrs={{
            name: "slug",
            defaultValue: loading ? undefined : slug,
            placeholder: "my-agency",
            pattern: "^[a-z0-9-]+$",
            maxLength: 48,
          }}
          helpText="Lowercase letters, numbers and dashes only."
          handleSubmit={async (data) => {
            const res = await update(data);
            if (res) {
              await mutate("/api/workspaces");
              toast.success("Workspace address updated");
              router.push(`/${res.slug}/settings`);
            }
          }}
        />
        <UploadLogo />
        <DeleteWorkspace />
      </PageWidthWrapper>
    </PageContent>
  );
}
