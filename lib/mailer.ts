import nodemailer from "nodemailer";

// Sends through the user's own Gmail account via an App Password —
// https://myaccount.google.com/apppasswords — not the regular account password.
function getTransport() {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    throw new Error("GMAIL_USER / GMAIL_APP_PASSWORD are not set");
  }
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

export type EmailOptions = {
  // Plain-text version, shown by clients that don't render HTML.
  text?: string;
  // Adds a List-Unsubscribe header so Gmail shows its own "Unsubscribe" link.
  unsubscribeUrl?: string;
};

export async function sendEmail(to: string, subject: string, html: string, options: EmailOptions = {}): Promise<void> {
  const transport = getTransport();
  await transport.sendMail({
    from: `NovaX <${process.env.GMAIL_USER}>`,
    to,
    subject,
    html,
    text: options.text,
    headers: options.unsubscribeUrl ? { "List-Unsubscribe": `<${options.unsubscribeUrl}>` } : undefined,
  });
}

export const sendDigestEmail = sendEmail;
