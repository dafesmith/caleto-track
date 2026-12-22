import { pretty, render } from "@react-email/render";
import nodemailer from "nodemailer";
import { CreateEmailOptions } from "resend";
import { VARIANT_TO_FROM_MAP } from "./resend/constants";

// Send email using NodeMailer (Recommended for local development)
export const sendViaNodeMailer = async ({
  to,
  subject,
  text,
  react,
}: Pick<CreateEmailOptions, "subject" | "text" | "react"> & {
  to: string;
}) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
    // Caleto: SMTP_SECURE=true for port 465; certificates are checked unless
    // SMTP_ALLOW_SELF_SIGNED=true (local Mailhog only)
    secure: process.env.SMTP_SECURE === "true",
    tls: {
      rejectUnauthorized: process.env.SMTP_ALLOW_SELF_SIGNED !== "true",
    },
  });

  return await transporter.sendMail({
    from: VARIANT_TO_FROM_MAP.primary,
    to,
    subject,
    text,
    html: await pretty(await render(react)),
  });
};
