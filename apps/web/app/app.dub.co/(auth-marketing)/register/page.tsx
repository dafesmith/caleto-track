import { getEnabledLoginMethods } from "@/lib/caleto/login-methods";
import { AuthLayout } from "@/ui/layout/auth-layout";
import { APP_DOMAIN, constructMetadata } from "@dub/utils";
import RegisterPageClient from "./page-client";

export const metadata = constructMetadata({
  title: "Create your Caleto account",
  canonicalUrl: `${APP_DOMAIN}/register`,
});

export const dynamic = "force-dynamic";

export default function RegisterPage() {
  return (
    <AuthLayout showTerms="app">
      <RegisterPageClient
        methods={getEnabledLoginMethods().filter(
          (m): m is "google" | "github" | "email" => m !== "password",
        )}
      />
    </AuthLayout>
  );
}
