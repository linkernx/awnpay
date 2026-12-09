import nodemailer from "nodemailer";
import { db } from "@/db";
import { emailOutbox, type EmailStatus } from "@/db/schema";

export type EmailProvider = "resend" | "smtp";

/** Configure RESEND_API_KEY, or SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS, plus EMAIL_FROM. */
export function emailProvider(): EmailProvider | null {
  if (process.env.RESEND_API_KEY?.trim()) return "resend";
  if (process.env.SMTP_HOST?.trim()) return "smtp";
  return null;
}

/** Sends a plain-text email and records it (with delivery status) in the outbox. */
export async function sendEmail(input: { to: string; subject: string; text: string; kind: string }): Promise<EmailStatus> {
  const provider = emailProvider();
  const from =
    process.env.EMAIL_FROM?.trim() ||
    (provider === "resend" ? "AwnPay <onboarding@resend.dev>" : process.env.SMTP_USER?.trim() || "AwnPay <no-reply@localhost>");
  let status: EmailStatus = "not_configured";
  let error: string | null = null;

  try {
    if (provider === "resend") {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [input.to], subject: input.subject, text: input.text }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
      status = "sent";
    } else if (provider === "smtp") {
      const port = Number(process.env.SMTP_PORT || 587);
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST?.trim(),
        port,
        secure: port === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER.trim(), pass: process.env.SMTP_PASS ?? "" } : undefined,
      });
      await transport.sendMail({ from, to: input.to, subject: input.subject, text: input.text });
      status = "sent";
    }
  } catch (err) {
    status = "failed";
    error = err instanceof Error ? err.message.slice(0, 300) : "Send failed";
    console.error("[email] delivery failed", err);
  }

  await db.insert(emailOutbox).values({
    toEmail: input.to,
    subject: input.subject,
    body: input.text,
    kind: input.kind,
    status,
    provider,
    error,
  });
  return status;
}
