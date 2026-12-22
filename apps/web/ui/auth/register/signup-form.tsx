"use client";

import { AnimatedSizeContainer } from "@dub/ui";
import { AuthMethodsSeparator } from "../auth-methods-separator";
import { SignUpEmail } from "./signup-email";
import { SignUpOAuth } from "./signup-oauth";

// Caleto Track: email sign-up by default; add google/github to
// NEXT_PUBLIC_CALETO_LOGIN_METHODS once OAuth apps are configured.
type SignUpMethod = "email" | "google" | "github";
const caletoSignUpMethods = (
  process.env.NEXT_PUBLIC_CALETO_LOGIN_METHODS || "email"
)
  .split(",")
  .map((m) => m.trim())
  .filter((m): m is SignUpMethod => ["email", "google", "github"].includes(m));

export const SignUpForm = ({
  methods = caletoSignUpMethods,
}: {
  methods?: ("email" | "google" | "github")[];
}) => {
  return (
    <AnimatedSizeContainer height>
      <div className="flex flex-col gap-3 p-1">
        {methods.includes("email") && <SignUpEmail />}
        {methods.some((m) => m !== "email") && <AuthMethodsSeparator />}
        <SignUpOAuth methods={methods} />
      </div>
    </AnimatedSizeContainer>
  );
};
