import { BRAND } from "@dub/utils";

// Caleto: all emails come from our own sender (brand.ts or EMAIL_FROM).
const CALETO_FROM =
  process.env.EMAIL_FROM || `${BRAND.name} <${BRAND.senderEmail}>`;

export const VARIANT_TO_FROM_MAP = {
  primary: CALETO_FROM,
  notifications: CALETO_FROM,
  marketing: CALETO_FROM,
};
