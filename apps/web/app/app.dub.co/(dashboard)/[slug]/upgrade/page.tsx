import { redirect } from "next/navigation";

// Caleto: Dub's upgrade page isn't part of this build; plans live on the
// Plan & billing settings page.
export default async function UpgradeRedirect(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  redirect(`/${slug}/settings/billing`);
}
