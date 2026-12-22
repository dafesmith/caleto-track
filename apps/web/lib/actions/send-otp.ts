"use server";

import { getIP } from "@/lib/api/utils/get-ip";
import { getEmailDomainBlockFlags } from "@/lib/email/get-email-domain-block-flags";
import { isGenericEmail } from "@/lib/email/is-generic-email";
import { prisma } from "@/lib/prisma";
import { assertRateLimit } from "@/lib/upstash/assert-rate-limit";
import { RATELIMIT_POLICIES } from "@/lib/upstash/ratelimit-policies";
import { sendEmail } from "@dub/email";
import VerifyEmail from "@dub/email/templates/verify-email";
import { BRAND } from "@dub/utils";
import { flattenValidationErrors } from "next-safe-action";
import * as z from "zod/v4";
import { generateOTP } from "../auth";
import { EMAIL_OTP_EXPIRY_IN } from "../auth/constants";
import { emailSchema, passwordSchema } from "../zod/schemas/auth";
import { throwIfAuthenticated } from "./auth/throw-if-authenticated";
import { actionClient } from "./safe-action";

const schema = z.object({
  email: emailSchema,
  password: passwordSchema.optional(),
});

// Send OTP to email to verify account
// One key per real inbox: drops "+tags", and for Gmail also the dots and
// the googlemail.com alias, which all reach the same inbox.
function canonicalMailbox(email: string) {
  let [local = "", domain = ""] = email.toLowerCase().trim().split("@");
  local = local.replace(/\+.*$/, "");
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") local = local.replace(/\./g, "");
  return `${local}@${domain}`;
}

export const sendOtpAction = actionClient
  .inputSchema(schema, {
    handleValidationErrorsShape: async (ve) =>
      flattenValidationErrors(ve).fieldErrors,
  })
  .use(throwIfAuthenticated)
  .action(async ({ parsedInput }) => {
    const { email } = parsedInput;

    const ip = await getIP();
    await assertRateLimit({
      policy: RATELIMIT_POLICIES.signupOtpSend,
      identifier: [email, ip],
    });
    await assertRateLimit({
      policy: RATELIMIT_POLICIES.signupOtpSendPerMailbox,
      identifier: canonicalMailbox(email),
    });
    await assertRateLimit({
      policy: RATELIMIT_POLICIES.signupOtpSendPerIp,
      identifier: ip,
    });

    const { isDisposable, matchesBlockedTerms } =
      await getEmailDomainBlockFlags(email);

    const emailDomainBlocked = isDisposable || matchesBlockedTerms;

    // Caleto: personal addresses (Gmail, Outlook…) are welcome: many of our
    // clients are creators and small businesses. Only disposable or blocked
    // domains are refused.
    // "+" aliases on personal providers (name+1@gmail.com) all reach one
    // inbox, so they are refused to stop code-email flooding.
    if (emailDomainBlocked || (email.includes("+") && isGenericEmail(email))) {
      throw new Error(
        `This email address can't be used. If you think this is a mistake, please contact us at ${BRAND.contactUrl}`,
      );
    }

    const isExistingUser = await prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (isExistingUser) {
      throw new Error(
        "User already exists. Please login instead of requesting a new OTP.",
      );
    }

    const code = generateOTP();

    await prisma.emailVerificationToken.deleteMany({
      where: {
        identifier: email,
      },
    });

    await Promise.all([
      prisma.emailVerificationToken.create({
        data: {
          identifier: email,
          token: code,
          expires: new Date(Date.now() + EMAIL_OTP_EXPIRY_IN * 1000),
        },
      }),

      sendEmail({
        subject: "Caleto: OTP to verify your account",
        to: email,
        react: VerifyEmail({
          email,
          code,
        }),
      }),
    ]);
  });
