"use client";

import { AnimatedSizeContainer } from "@dub/ui";
import { AuthMethodsSeparator } from "../auth-methods-separator";
import { SignUpEmail } from "./signup-email";
import { SignUpOAuth } from "./signup-oauth";

// Caleto: the register page passes the enabled methods (see
// lib/caleto/login-methods.ts). Email sign-up is the fallback.
type SignUpMethod = "email" | "google" | "github";
const caletoSignUpMethods: SignUpMethod[] = ["email"];

export const SignUpForm = ({
  methods = caletoSignUpMethods,
}: {
  methods?: SignUpMethod[];
}) => {
  return (
    <AnimatedSizeContainer height>
      <div className="flex flex-col gap-3 p-1">
        {/* Caleto: Google (if enabled) is the main option, email the backup */}
        <SignUpOAuth methods={methods} />
        {methods.some((m) => m !== "email") && methods.includes("email") && (
          <AuthMethodsSeparator />
        )}
        {methods.includes("email") && <SignUpEmail />}
      </div>
    </AnimatedSizeContainer>
  );
};
